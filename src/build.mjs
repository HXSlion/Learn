/**
 * Learn · 全站构建器
 *
 * courses/<id>/course.json  +  <ch>/<sec>/content.json   →  全部静态 HTML
 *
 * 用法：
 *   node src/build.mjs            构建全部
 *   node src/build.mjs math105    只构建某一门课
 *
 * 产物：
 *   /index.html                              首页（今天学什么）
 *   /courses/<id>/<ch>/<sec>/index.html      每节（有 content.json 才生成详细页，否则占位）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";

/**
 * 项目根 = 本文件所在目录的上一级。
 *
 * 不能写死绝对路径：本地是 D:/dku/projects/Learn，GitHub Actions 上是
 * /home/runner/work/Learn/Learn。写死的话 CI 上会 ENOENT 直接失败。
 */
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SG = path.join(ROOT, "styleguide");
const ONLY = process.argv[2] || null;

// ── 四层 CSS + 内联字体 ──
// 顺序不能变：令牌 → 基础 → 组件 → 交互。
// 交互层要覆盖 .card 的定位和过渡，必须排在组件层之后。
const CSS = ["tokens.css", "base.css", "components.css", "reveal.css"]
  .map((f) => fs.readFileSync(path.join(SG, f), "utf8"))
  .join("\n");

/**
 * 页面自检脚本：构建时注入到每个页面末尾。
 *
 * 为什么需要它：overflow-x:auto 让超宽公式「能滑动」，但在手机上用户根本
 * 不知道右边还有内容——等于没显示，而截图只截可视区，人工发现不了。
 * 让页面自己量：横向需要滑动的元素标上 data-overflow-x，验收时一次查全。
 */
const OVERFLOW_PROBE = "<script>\ndocument.addEventListener(\"DOMContentLoaded\",function(){\n  window.__overflowX=[];\n  var els=document.querySelectorAll(\".fx,.fxblock,.tablewrap\");\n  for(var i=0;i<els.length;i++){\n    var e=els[i];\n    var inner=e.querySelector(\".katex\");\n    var need=inner?inner.scrollWidth:e.scrollWidth;\n    var have=e.clientWidth;\n    if(need-have>2){\n      e.setAttribute(\"data-overflow-x\",need-have);\n      window.__overflowX.push({cls:e.className,over:need-have,have:have,\n        tex:(e.textContent||\"\").trim().slice(0,40)});\n    }\n  }\n});\n</script>";

/**
 * 超宽公式自动缩放。
 *
 * overflow-x:auto 让公式「能滑动」，但手机上没有任何视觉提示，
 * 用户不会知道右边还有内容——等于没显示。所以这里直接按容器宽度
 * 把整条公式缩到放得下（用 zoom，缩放后参与布局，不留空白）。
 *
 * 只在 88% 以内做轻微缩放：再小就看不清了，那种情况应该改内容（拆公式）。
 */
const OVERFLOW_FIT = [
  '<script>',
  'document.addEventListener("DOMContentLoaded",function(){',
  '  var els=document.querySelectorAll(".fx,.fxblock");',
  '  for(var i=0;i<els.length;i++){',
  '    var e=els[i];',
  '    var inner=e.querySelector(".katex");',
  '    if(!inner) continue;',
  '    var need=inner.scrollWidth, have=e.clientWidth;',
  '    if(need-have<=2) continue;',
  '    var k=have/need;',
  '    if(k>=0.88){',
  '      inner.style.zoom=k.toFixed(3);',
  '      e.setAttribute("data-scaled",Math.round(k*100));',
  '    }',
  '  }',
  '});',
  '</script>',
].join("\n");

/**
 * 全页横向溢出探针（verify.py 第七项）。
 *
 * 原来的探针只查 .fx / .fxblock / .tablewrap，动作底板探出卡片外它查不到。
 * 页面真出了横向滚动条，六项仍然全绿——所以在文档级再量一次。
 */
const DOC_OVERFLOW = "<script>\ndocument.addEventListener(\"DOMContentLoaded\",function(){\n  var d=document.documentElement.scrollWidth-window.innerWidth;\n  if(d>1)document.body.setAttribute(\"data-doc-overflow\",d);\n});\n</script>";

/**
 * 卡片动作：复制 / 去问 / 移动拖拽。
 *
 * 为什么全写在一个脚本里、不引任何库：这个站的主要用法是双击 file:// 打开，
 * 不能假设有构建链、有网络、有模块加载器。原生 DOM + 事件委托就够。
 */
const REVEAL_JS = [
  "<script>",
  "(function(){",
  "  var COPY = window.__LEARN_COPY || [];",
  "  var META = window.__LEARN_META || {};",
  "  var CFG = loadCfg();",
  "",
  "  // ── 设置：存 localStorage。默认全部为空，不预设任何提示语 ──",
  "  // includeHead 默认开：教材和章节是复制的上下文，多数时候要带。",
  "  // prompt 默认空：『请先指出我可能卡住的地方』这类话属于用户偏好，不该内置。",
  "  function loadCfg(){",
  "    var d={includeHead:true,intro:\"\",footer:\"我的问题\"};",
  "    try{ var s=localStorage.getItem(\"learn.copyCfg\"); if(s){ var o=JSON.parse(s); if(o&&typeof o===\"object\"){ for(var k in d){ if(typeof o[k]===typeof d[k]) d[k]=o[k]; } } } }catch(e){}",
  "    return d;",
  "  }",
  "  window.__learnSaveCfg=function(o){ try{ localStorage.setItem(\"learn.copyCfg\", JSON.stringify(o)); }catch(e){} CFG=o; flash(\"已保存\"); };",
  "  window.__learnCfg=function(){ return CFG; };",
  "  window.__learnMeta=function(){ return META; };",
  "",
  "  // 拼接：抬头（可选）+ 提示语（可选）+ 正文 + 结尾（可选）",
  "  function compose(idx){",
  "    var body = COPY[idx] || \"\";",
  "    var parts = [];",
  "    if(CFG.includeHead && META.head) parts.push(META.head);",
  "    if(CFG.intro){ parts.push(\"\"); parts.push(CFG.intro); }",
  "    if(parts.length) parts.push(\"\");",
  "    parts.push(body);",
  "    if(CFG.footer){ parts.push(\"\"); parts.push(CFG.footer); }",
  "    return parts.join(String.fromCharCode(10));",
  "  }",
  "",
  "  function flash(msg){",
  "    var t=document.querySelector(\".toast\");",
  "    if(!t){ t=document.createElement(\"div\"); t.className=\"toast\"; document.body.appendChild(t); }",
  "    t.textContent=msg; t.classList.add(\"on\");",
  "    clearTimeout(t._h); t._h=setTimeout(function(){ t.classList.remove(\"on\"); },1800);",
  "  }",
  "",
  "  function fallbackBox(text){",
  "    var d=document.createElement(\"div\"); d.className=\"copybox\";",
  "    d.innerHTML=\"<p>浏览器不允许直接写剪贴板。已全选，按 Ctrl+C 复制。</p>\";",
  "    var ta=document.createElement(\"textarea\"); ta.value=text; ta.rows=10;",
  "    var btn=document.createElement(\"button\"); btn.textContent=\"关闭\";",
  "    btn.onclick=function(){ d.remove(); };",
  "    d.appendChild(ta); d.appendChild(btn); document.body.appendChild(d);",
  "    ta.focus(); ta.select();",
  "  }",
  "",
  "  function copyToClipboard(text, okText){",
  "    if(!text) return;",
  "    if(navigator.clipboard && window.isSecureContext){",
  "      navigator.clipboard.writeText(text).then(function(){ flash(okText); })",
  "        .catch(function(){ legacy(text, okText); });",
  "      return;",
  "    }",
  "    legacy(text, okText);",
  "  }",
  "",
  "  function legacy(text, okText){",
  "    var ta=document.createElement(\"textarea\");",
  "    ta.value=text;",
  "    ta.style.cssText=\"position:fixed;top:-9999px;left:0;opacity:0\";",
  "    document.body.appendChild(ta); ta.focus(); ta.select();",
  "    var ok=false;",
  "    try{ ok=document.execCommand(\"copy\"); }catch(e){ ok=false; }",
  "    ta.remove();",
  "    if(ok){ flash(okText); } else { fallbackBox(text); }",
  "  }",
  "",
  "  function closeAll(except){",
  "    var bs=document.querySelectorAll(\".block.is-open\");",
  "    for(var i=0;i<bs.length;i++){ if(bs[i]!==except) bs[i].classList.remove(\"is-open\"); }",
  "  }",
  "",
  "  // 动作按钮：事件委托",
  "  document.addEventListener(\"click\", function(e){",
  "    var btn=e.target.closest && e.target.closest(\".tray button\");",
  "    if(!btn) return;",
  "    var wrap=btn.closest(\".block\");",
  "    if(!wrap) return;",
  "    var idx=Number(wrap.getAttribute(\"data-idx\"));",
  "    var act=btn.getAttribute(\"data-act\");",
  "    if(act===\"copy\") copyToClipboard(compose(idx), \"已复制\");",
  "    else if(act===\"ask\") copyToClipboard(compose(idx), \"已复制，去粘贴给 AI\");",
  "    wrap.classList.remove(\"is-open\");",
  "  });",
  "",
  "  // 点块外关闭",
  "  document.addEventListener(\"pointerdown\", function(e){",
  "    if(e.target.closest && e.target.closest(\".block\")) return;",
  "    closeAll(null);",
  "  }, true);",
  "",
  "  // ── 开启：桌面靠右缘窄带悬停（纯 CSS），手机靠轻点右缘 ──",
  "  function isMobile(){ return window.matchMedia(\"(max-width:860px)\").matches; }",
  "",
  "  // 手机没有 hover：点右缘那条窄带开合（再点一次关）",
  "  document.addEventListener(\"click\", function(e){",
  "    var edge=e.target.closest && e.target.closest(\".edge\");",
  "    if(!edge){",
  "      // 点到块外才关；点块内其他地方不动",
  "      if(!(e.target.closest && e.target.closest(\".block\"))) closeAll(null);",
  "      return;",
  "    }",
  "    if(!isMobile()) return;   // 桌面交给 CSS 的 :hover",
  "    var wrap=edge.closest(\".block\");",
  "    var was=wrap.classList.contains(\"is-open\");",
  "    closeAll(null);",
  "    if(!was) wrap.classList.add(\"is-open\");",
  "  });",
  "",
  "  // 滚动超过 160px 自动关（基线取打开那一刻，否则慢滚时增量永远不够）",
  "  var openY=0;",
  "  document.addEventListener(\"click\", function(e){",
  "    if(e.target.closest && e.target.closest(\".edge\")) openY=window.scrollY;",
  "  }, true);",
  "  window.addEventListener(\"scroll\", function(){",
  "    if(document.querySelector(\".block.is-open\") && Math.abs(window.scrollY-openY)>160) closeAll(null);",
  "  }, {passive:true});",
  "",
  "  // 键盘：Tab 进卡片时靠 :focus-visible 展开（见 reveal.css）。",
  "  // 这里补一条：Esc 关闭。",
  "  document.addEventListener(\"keydown\", function(e){ if(e.key===\"Escape\") closeAll(null); });",
  "",
  "  // ── 键盘态：只有 Tab 走查才展开抽屉 ──",
  "  // 鼠标点击 <summary>「看答案」会让它拿到焦点，如果直接对 :focus 展开，",
  "  // 点一次答案按钮就会自己弹出来。所以用一个显式状态：",
  "  // 按 Tab → <html> 加 .kb-nav；任何鼠标按下 → 移除。",
  "  document.addEventListener(\"keydown\", function(e){",
  "    if(e.key===\"Tab\") document.documentElement.classList.add(\"kb-nav\");",
  "  }, true);",
  "  [\"pointerdown\",\"mousedown\",\"touchstart\"].forEach(function(t){",
  "    document.addEventListener(t, function(){ document.documentElement.classList.remove(\"kb-nav\"); }, true);",
  "  });",
  "",
  "  window.addEventListener(\"resize\", function(){ closeAll(null); });",
  "})();",
  "</script>",
].join(String.fromCharCode(10));

const KATEX_INLINE = path.join(SG, "katex-inline.css");
const KATEX_CSS = fs.existsSync(KATEX_INLINE)
  ? fs.readFileSync(KATEX_INLINE, "utf8")
  : fs.readFileSync(path.join(SG, "katex.css"), "utf8");

// ── LaTeX ──
// ── 构建期公式校验 ──
// 两类错误都必须在构建时炸出来，不能等用户看到：
//   1. KaTeX 解析失败（括号不匹配、命令拼错）
//   2. 内容里出现双反斜杠（JSON 转义写错，KaTeX 会当成换行，公式从中间断开）
const badTex = [];
const doubleBs = [];
const K = (s, display) => {
  if (/\\\\/.test(String(s))) doubleBs.push(String(s).slice(0, 60));
  try {
    return katex.renderToString(s, { displayMode: !!display, throwOnError: true, output: "html", strict: false });
  } catch (e) {
    badTex.push(String(s).slice(0, 80));
    return `<span style="color:#A32D2D;font-weight:700">[公式错误: ${String(s).slice(0, 40)}]</span>`;
  }
};

/**
 * 行内公式渲染。
 * 长度超过 40 字符的公式在窄屏必然断成几截（移动端极难读），
 * 所以自动升级成独立的居中块——这是 MathJax / Notion / GitHub 都在用的策略：
 * 「短的留在行内，长的独占一行」。
 */
const INLINE_MAX = 42;

/**
 * 行内公式。
 *
 * 为什么超过 42 字符要单独成行：窄屏（390px）一行只能放约 30 字符的公式，
 * 更长的会被浏览器在任意位置折断，读起来是灾难。
 *
 * 为什么用 <span> 而不是 <div>：HTML 解析规则里 <div> 不能出现在 <p> 内部，
 * 浏览器会自动闭合 <p>，把整张卡片的结构打乱。而 <span> 合法，
 * 配合 CSS 的 display:block 就能达到同样的视觉效果。
 */
/**
 * 公式分三级渲染：
 *
 *   $短公式$          → 行内 KaTeX（< 42 字符，一行放得下）
 *   ⟦D:长公式⟧        → 独立块（内容层显式标记，不是自动升级——自动升级会误伤表格/列表）
 *   latex / latex2 字段 → 独立块
 *
 * 用 ⟦⟧ 显式标记而不是按长度自动判断，是因为：
 * 自动判断无法区分「表格单元格里的公式」和「散文里的公式」，
 * 前者不能变成块（会破坏表格结构），后者必须变成块（否则断行）。
 */
const inline = (t = "") => {
  let out = String(t);
  // 先把显式标记的块公式替换成占位符（避免被行内替换逻辑破坏）
  const blocks = [];
  // 先处理 $$...$$ 显示公式：内容里写 $$ 是块级公式，会变成独立成行的 fxblock。
  // 必须在行内规则之前处理，否则 $$ 会被当成两个 $...$ 吃掉，留下裸 $。
  out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_, tex) => {
    blocks.push(`<span class="fxblock">${K(String(tex).trim(), false)}</span>`);
    return `\u0000B${blocks.length - 1}\u0000`;
  });
  out = out.replace(/⟦D:([\s\S]*?)⟧/g, (_, tex) => {
    blocks.push(`<span class="fxblock">${K(String(tex).trim(), false)}</span>`);
    return `\u0000B${blocks.length - 1}\u0000`;
  });
  // 再处理剩余的短行内公式
  out = out.replace(/\$([^$]+)\$/g, (_, tex) => K(String(tex).trim(), false));
  // 最后把占位符换回公式块
  out = out.replace(/\u0000B(\d+)\u0000/g, (_, i) => blocks[Number(i)]);
  return out;
};
const bold = (h) => h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
/** 内容里如果误写了字面量 \n（反斜杠+n），当成真换行处理 */
/**
 * 内容里的 \n\n 表示分段：渲染成多个 <p>，不是 <br>。
 * 用 <br> 会让一段话变成"一整块硬折行"，行距和段距分不开。
 */
const paragraphs = (html) =>
  html.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
const rich = (t) => bold(inline(t));
/** 段落级渲染：把 \n\n 拆成多个 <p> */
/** 标题里的公式：用真 KaTeX 渲染（h2 的行高已在 CSS 里放宽） */
const hrich = (t) => bold(inline(String(t || "")));

// ── 区块渲染 ──
const RENDER = {
  tip: (b) => `<div class="tip"><div class="lbl">${rich(b.label || "一句话")}</div>${paragraphs(rich(b.text)).map((p) => `<p>${p}</p>`).join("")}</div>`,

  formula: (b) => {
    // 一个 latex 字段里用 \qquad / \quad 并排写多个公式，在 390px 屏上必然
    // 被挤到要横向滑动才看得全。滑动的公式等于没显示——用户不知道右边还有。
    // 拆成每块一个公式：纵排，宽度只剩一个，不用横滚。
    const split = (tex) =>
      String(tex)
        .split(/\\qquad|\\quad/)
        .map((s) => s.replace(/^[\s,]+|[\s,]+$/g, ""))
        .filter(Boolean);
    const block = (tex) =>
      split(tex)
        .map((one) => `<div class="fx">${K(one, true)}</div>`)
        .join("");
    return `<section class="card">
      <div class="lbl">${rich(b.label || "核心公式")}</div>
      <h2>${hrich(b.title)}</h2>
      ${b.latex ? block(b.latex) : ""}
      ${b.text ? `<p class="sub">${rich(b.text)}</p>` : ""}
      ${b.latex2 ? block(b.latex2) : ""}
      ${b.warn ? `<p class="warnline">${rich(b.warn)}</p>` : ""}
    </section>`;
  },

  why: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "为什么要它")}</div>
      ${paragraphs(rich(b.text)).map((p) => `<p>${p}</p>`).join("")}
      ${b.sub ? paragraphs(rich(b.sub)).map((p) => `<p class="sub">${p}</p>`).join("") : ""}
    </section>`,

  goals: (b) => `<section class="card">
      <div class="lbl">${b.label || "本节目标"}</div>
      <ul class="goals">${b.items.map((i) => `<li>${rich(i)}</li>`).join("")}</ul>
    </section>`,

  steps: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "手把手")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      <ol class="steps">${b.steps.map((s) => `<li><b>${inline(s.b)}</b>${rich(s.text)}</li>`).join("")}</ol>
    </section>`,

  example: (b) => `<section class="card">
      <div class="lbl">${b.label || "例题"}</div>
      <div class="q">
        <div class="stem">${rich(b.stem)}</div>
        <details><summary>看答案</summary><div class="sol">
          ${b.answer.map((a) => `<p><b>${rich(a.b)}</b>${rich(a.text)}</p>`).join("")}
          ${(b.answerLatex || []).map((l) => `<div class="fx sm">${K(l, true)}</div>`).join("")}
          ${b.verify ? `<p>${rich(b.verify)}</p>` : ""}
        </div></details>
      </div>
    </section>`,

  pit: (b) => `<section class="card pitcard">
      <div class="lbl">${b.label || "坑"}</div>
      <h2>${hrich(b.title)}</h2>
      <p>${rich(b.text)}</p>
      ${b.sub ? `<p class="sub">${rich(b.sub)}</p>` : ""}
    </section>`,

  /** 多个坑并列：每个坑一条，标题加粗 */
  pitlist: (b) => `<section class="card pitcard">
      <div class="lbl">${b.label || "坑"}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      ${b.items.map((it, i) => `<div style="margin:14px 0${i === 0 ? ";margin-top:6px" : ""}">
        <p style="margin:0 0 2px"><b>${i + 1}. ${hrich(it.title)}</b></p>
        <p class="sub">${rich(it.text)}</p>
      </div>`).join("")}
    </section>`,

  /** 自测：题目 + 折叠答案 */
  drill: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "自测")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      ${b.text ? `<p class="sub" style="margin-bottom:10px">${rich(b.text)}</p>` : ""}
      ${b.items.map((it, i) => `<div class="q" style="margin:12px 0">
        <div class="stem"><b>${i + 1}.</b> ${rich(it.q)}</div>
        <details><summary>看答案</summary><div class="sol">${rich(it.a)}</div></details>
      </div>`).join("")}
    </section>`,

  /** 对照表：用于"因子/求导后/该当"这类比较 */
  table: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "对照表")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      ${b.text ? `<p class="sub" style="margin-bottom:14px">${rich(b.text)}</p>` : ""}
      <div class="tablewrap">
        <table>
          <thead><tr>${b.head.map((h) => `<th>${hrich(h)}</th>`).join("")}</tr></thead>
          <tbody>${b.rows.map((r) => `<tr>${r.map((c, ci) => {
            // data-label 只放纯文字：先剥掉 $...$ 的定界符，只留里面的内容
            const rawLabel = String(b.head[ci] || "").replace(/\$([^$]*)\$/g, "$1");
            return `<td data-label="${rawLabel}">${rich(c)}</td>`;
          }).join("")}</tr>`).join("")}</tbody>
        </table>
      </div>
      ${b.note ? `<p class="sub" style="margin-top:12px">${rich(b.note)}</p>` : ""}
    </section>`,

  /** 一页速记：清单式回顾 */
  recap: (b) => `<section class="card" style="background:var(--accent);border-color:var(--line)">
      <div class="lbl" style="color:var(--accent-soft)">${b.label || "一页速记"}</div>
      <ul style="list-style:none;margin:0;padding:0">
        ${b.items.map((it) => `<li style="color:#fff;font-size:15px;line-height:1.9;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.18)">${rich(it)}</li>`).join("")}
      </ul>
    </section>`,
};

// ══════════════════════════════════════════════
// 复制源：把每个区块转成一段可以直接粘给外部 AI 的纯文本
//
// 为什么不用 innerText：KaTeX 每个公式生成 MathML + HTML 两份，
// <details> 关闭时 innerText 为空，手机端表格被 display:block 打散。
// 复制源只能是原文，不能是渲染结果。
// ══════════════════════════════════════════════
const plain = (s) =>
  String(s || "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    // 表格单元格里的 <br> 是排版用的换行标记，粘给 AI 时要变成空格，
    // 不能原样带过去——那会打断 Markdown 表格的行结构
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "");

function blockText(b) {
  switch (b.type) {
    case "tip":
      return "【一句话】\n" + plain(b.text);
    case "why":
      return "【为什么】\n" + plain(b.text) + (b.sub ? "\n\n" + plain(b.sub) : "");
    case "formula":
      return [
        "【核心公式】" + plain(b.title || ""),
        b.latex ? "$$" + b.latex + "$$" : "",
        b.text ? plain(b.text) : "",
        b.latex2 ? "$$" + b.latex2 + "$$" : "",
        b.warn ? "注意  " + plain(b.warn) : "",
      ].filter(Boolean).join("\n");
    case "goals":
      return "【本节目标】\n" + b.items.map((s, i) => (i + 1) + ". " + plain(s)).join("\n");
    case "steps":
      return "【步骤】\n" + b.steps.map((s, i) => (i + 1) + ". " + plain(s.b) + "  " + plain(s.text)).join("\n");
    case "example":
      return [
        "【例题】" + plain(b.label || ""),
        "题干\n" + plain(b.stem),
        "解答\n" + b.answer.map((a, i) => (i + 1) + ". " + plain(a.b) + "  " + plain(a.text)).join("\n"),
        (b.answerLatex || []).map((l) => "$$" + l + "$$").join("\n"),
        b.verify ? "验算\n" + plain(b.verify) : "",
      ].filter(Boolean).join("\n\n");
    case "pit":
    case "pitlist": {
      const items = b.items || [{ title: b.title, text: b.text }];
      return "【坑】" + plain(b.title || "") + "\n" +
        items.map((it, i) => (i + 1) + ". " + plain(it.title) + "\n   " + plain(it.text)).join("\n");
    }
    case "drill":
      return "【自测】\n" + b.items.map((it, i) =>
        (i + 1) + ". " + plain(it.q) + "\n   答  " + plain(it.a)).join("\n");
    case "recap":
      return "【一页速记】\n" + b.items.map((s, i) => (i + 1) + ". " + plain(s)).join("\n");
    case "table":
      return [
        "【对照表】" + plain(b.title || ""),
        "| " + b.head.map(plain).join(" | ") + " |",
        "| " + b.head.map(() => "---").join(" | ") + " |",
        ...b.rows.map((r) => "| " + r.map(plain).join(" | ") + " |"),
        b.note ? plain(b.note) : "",
      ].filter(Boolean).join("\n");
    default:
      return "";
  }
}

/**
 * 逐字复制出去的内容 = 卡片正文的纯文本。
 *
 * **只出正文**，不出抬头和提示语。为什么：
 * 抬头（教材、章节）和「请先指出我可能卡住的地方」这类提示语是**用户的偏好**，
 * 不该由构建器写死——用户会在设置页里自己写。所以那两段由浏览器端拼接，
 * 构建期只负责把不可变的正文准备好。好处是改设置立即生效，不用重新构建。
 */
function copyText(course, chapter, section, content, b) {
  return blockText(b);
}

// ── 相对路径 ──
// 页面位于 courses/<course>/<ch>/<sec>/index.html，到项目根是 3 级
const REL = "../../../../";  // 节页面：7.1/ → ch7/ → math105/ → courses/ → 根，共 4 级
const HOME_REL = "";        // 首页在根目录，无需前缀

// ── 页面外壳 ──
const head = (title) => `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${KATEX_CSS}</style>
<style>${CSS}</style>
</head><body>`;

/** 左栏：整门课的章节目录 */
function sidebar(course, curId) {
  const groups = course.chapters.map((ch) => {
    const items = ch.sections.map((s) => {
      const cur = s.id === curId ? ' class="cur"' : "";
      return `<li${cur}><a href="${REL}courses/${course.id}/${ch.id}/${s.id}/index.html">${s.id} ${s.title}</a></li>`;
    }).join("\n        ");
    return `<div class="grp">${ch.title}</div>
      <ul class="tree">
        ${items}
      </ul>`;
  }).join("\n      ");

  return `<aside class="side">
    <a class="brand" href="${REL}index.html" style="text-decoration:none;color:inherit"><span class="dot"></span>Learn</a>
    <div class="grp" style="margin-top:18px">${course.title}</div>
    <a class="mobset" href="${REL}settings.html">设置</a>
    ${groups}
  </aside>`;
}

/** 右栏：进度 + 跳转 */
function rail(prev, next) {
  return `<aside class="rail">
    <div class="box"><h4>进度</h4><div class="prog"><i></i></div>
      <div class="row"><span>本节</span><b>未开始</b></div></div>
    <div class="box"><h4>跳转</h4>
      <div class="row"><span>上一节</span><b>${prev ? prev.id : "—"}</b></div>
      <div class="row"><span>下一节</span><b>${next ? next.id : "—"}</b></div></div>
    ${next ? `<a class="nextbtn" href="${REL}${next.href}">进入下一节 →</a>` : `<span class="nextbtn" style="opacity:.45;cursor:default">已是最后一节</span>`}
    <a class="railset" href="${REL}settings.html">设置</a>
  </aside>`;
}

/**
 * 动作底板。
 *
 * 桌面：从卡片右边缘探出 22px（卡片让位，动作层显现）。
 * 移动：卡片左移 44px，底板从卡片底下露出一条暖橙窄带。
 * 两种都是「卡片让位」，不是「按钮浮在页面上」。
 */
const tray = (idx, actions) => `<span class="edge" aria-hidden="true"></span>
    <div class="tray" data-for="${idx}">
      ${(actions || []).filter((a) => a.enabled !== false).map((a) =>
        `<button type="button" data-act="${a.id}">${a.label}</button>`).join("")}
    </div>`;

/** 一节的完整页面 */
function sectionPage(course, chapter, section, content, prev, next) {
  const m = content.meta;
  // 每个渲染出来的卡片包一层 .block：外层管间距和定位上下文，
  // 卡片自己的 margin 在 reveal.css 里归零——一个间距只留一个来源。
  // data-idx 必须和 __LEARN_COPY 的下标一致，两边都用 content.blocks 的序号。
  const body = content.blocks.map((b, i) => {
    const html = (RENDER[b.type] || (() => ""))(b);
    if (!html) return "";
    return `<div class="block" data-idx="${i}">${html}${tray(i, course.cardActions)}</div>`;
  }).filter(Boolean).join("\n");

  // 复制源：构建期内嵌，浏览器端零格式化逻辑
  const copySrc = JSON.stringify(content.blocks.map((b) => copyText(course, chapter, section, content, b)));
  // 抬头信息：教材 + 章节。放到浏览器端是为了让「要不要带抬头」变成设置项，
  // 而不是构建期写死——用户可能只想复制正文。
  const metaSrc = JSON.stringify({
    head: "我在自学" + course.title + "（" + course.titleEn + "），教材 Stewart, Early Transcendentals 9e。\n" +
          "当前是" + chapter.title + "，" + section.id + " " + section.title + "（" + (section.titleEn || "") + "）。",
    course: course.title,
    section: section.id + " " + section.title,
  });

  return `${head(`${m.title} · ${course.title}`)}
<div class="app">
  ${sidebar(course, section.id)}
  <main>
    <div class="crumb"><b>${course.title}</b><span>/</span><span>${chapter.title}</span><span>/</span><b>${section.id}</b></div>
    <h1>${m.title}</h1>
    <div class="en">${section.id} · ${m.titleEn}</div>
    <p class="dek">${rich(m.dek)}</p>
    <div class="meta">
      <span class="pill hi">${m.minutes} 分钟</span>
      <span class="pill">${m.drills} 道自测</span>
      ${m.prereq ? `<span class="pill">前置：${m.prereq.replace("§", "")}</span>` : ""}
    </div>
${body}
  </main>
  ${rail(prev, next)}
</div>
${OVERFLOW_PROBE}
${OVERFLOW_FIT}
${DOC_OVERFLOW}
<script>window.__LEARN_COPY=${copySrc};window.__LEARN_META=${metaSrc};</script>
${REVEAL_JS}
</body></html>`;
}

/** 占位页（还没写内容） */
function placeholderPage(course, chapter, section, prev, next) {
  return `${head(`${section.title} · ${course.title}`)}
<div class="app">
  ${sidebar(course, section.id)}
  <main>
    <div class="crumb"><b>${course.title}</b><span>/</span><span>${chapter.title}</span><span>/</span><b>${section.id}</b></div>
    <h1>${section.title}</h1>
    <div class="en">${section.id} · ${section.titleEn || ""}</div>
    <p class="dek">这一节还在制作中。</p>
    <div class="tip"><div class="lbl">状态</div><p>结构已就位，补上 content.json 后重新构建即可。</p></div>
  </main>
  ${rail(prev, next)}
</div>
${OVERFLOW_PROBE}
${OVERFLOW_FIT}
${DOC_OVERFLOW}
</body></html>`;
}

/** 首页：今天学什么 */
function homePage(courses, all) {
  const totalSections = all.length;
  const doneSections = all.filter((s) => s.hasContent).length;
  const pct = Math.round((doneSections / totalSections) * 100);

  // 推荐顺序：第一个已发布但没读过的 → 第一个已发布的 → 第一个
  // （目前没有阅读状态，所以"继续学习"= 第一个可学的节）
  const nextUp =
    all.find((s) => s.hasContent) ||
    all.find((s) => s.section.status === "published") ||
    all[0];

  const courseCards = courses.map((c) => {
    const secs = all.filter((s) => s.courseId === c.id);
    const done = secs.filter((s) => s.hasContent).length;
    const chapters = c.chapters.map((ch) => {
      const items = ch.sections.map((s) => {
        const ok = s.status === "published";
        return `<li style="display:flex;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px dashed var(--line-soft);font-size:14.5px">
          <a href="${HOME_REL}courses/${c.id}/${ch.id}/${s.id}/index.html" style="color:var(--ink);text-decoration:none">${s.id} ${s.title}</a>
          <span style="color:${ok ? "var(--accent)" : "var(--ink2)"};font-size:12.5px;font-weight:700;white-space:nowrap">${ok ? "可学" : "待写"}</span>
        </li>`;
      }).join("");
      return `<div class="grp" style="padding-left:0;margin:18px 0 6px">${ch.title}</div><ul style="list-style:none;margin:0;padding:0">${items}</ul>`;
    }).join("");

    return `<section class="card">
      <div class="lbl">${c.term}</div>
      <h2 style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap">${c.title}<span style="font:600 13px var(--sans);color:var(--ink2)">${c.titleEn}</span></h2>
      <p class="sub" style="margin-bottom:8px">${done} / ${secs.length} 节已就绪</p>
      ${chapters}
    </section>`;
  }).join("\n");

  return `${head("Learn · 我的学习")}
<style>
/* 首页专用：单列居中，不继承三栏网格 */
.home{max-width:780px;margin:0 auto;padding:64px 28px 96px}
.home .brand{font-size:24px;margin-bottom:36px}
.home .card{display:block;text-decoration:none;color:inherit}
.home .card.cont{background:var(--accent);border-color:var(--line);transition:transform .12s,box-shadow .12s}
.home .card.cont:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}
@media (max-width:600px){.home{padding:40px 18px 72px}}
</style>
<div class="home">
  <main>
    <div class="brand" style="margin-bottom:34px;font-size:23px"><span class="dot"></span>Learn</div>
    <h1>今天学什么</h1>
    <div class="en">${doneSections} / ${totalSections} 节已就绪 · ${pct}%</div>
    <p class="dek">不用想从哪开始。点下面这一节就行。</p>

    <a class="card cont" href="${nextUp.href}">
      <div class="lbl" style="color:var(--accent-soft)">继续学习</div>
      <h2 style="color:#fff;margin-bottom:6px">${nextUp.section.id} ${nextUp.section.title}</h2>
      <p style="margin:0;color:var(--accent-soft);font-size:14.5px">${nextUp.course.title} · ${nextUp.chapter.title}</p>
    </a>

    <div class="grp" style="padding-left:0;margin:34px 0 12px;font-size:13px">课程</div>
    ${courseCards}
  </main>
</div>
${OVERFLOW_PROBE}
${OVERFLOW_FIT}
${DOC_OVERFLOW}
</body></html>`;
}

// ── 主流程 ──
const coursesDir = path.join(ROOT, "courses");
const courseIds = fs.readdirSync(coursesDir).filter((d) => {
  if (d.startsWith("_")) return false;
  if (ONLY && d !== ONLY) return false;
  return fs.existsSync(path.join(coursesDir, d, "course.json"));
});

const courses = [];
const flat = [];
let built = 0, placeholders = 0;

for (const cid of courseIds) {
  const course = JSON.parse(fs.readFileSync(path.join(coursesDir, cid, "course.json"), "utf8"));
  courses.push(course);

  for (const ch of course.chapters) {
    ch.sections.forEach((sec, i) => {
      flat.push({
        courseId: course.id, course, chapter: ch, section: sec,
        href: `courses/${course.id}/${ch.id}/${sec.id}/index.html`,
        hasContent: false,
      });
    });
  }
}

// 逐节渲染
for (const course of courses) {
  for (const ch of course.chapters) {
    ch.sections.forEach((sec, i) => {
      const dir = path.join(coursesDir, course.id, ch.id, sec.id);
      const cPath = path.join(dir, "content.json");
      const prev = i > 0 ? { id: ch.sections[i - 1].id, href: `courses/${course.id}/${ch.id}/${ch.sections[i - 1].id}/index.html` } : null;
      const next = i < ch.sections.length - 1 ? { id: ch.sections[i + 1].id, href: `courses/${course.id}/${ch.id}/${ch.sections[i + 1].id}/index.html` } : null;

      fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(cPath)) {
        const content = JSON.parse(fs.readFileSync(cPath, "utf8"));
        fs.writeFileSync(path.join(dir, "index.html"), sectionPage(course, ch, sec, content, prev, next));
        const f = flat.find((x) => x.courseId === course.id && x.section.id === sec.id);
        if (f) f.hasContent = true;
        built++;
      } else {
        fs.writeFileSync(path.join(dir, "index.html"), placeholderPage(course, ch, sec, prev, next));
        placeholders++;
      }
    });
  }
}

// 首页
fs.writeFileSync(path.join(ROOT, "index.html"), homePage(courses, flat));

// 公式校验结果
if (doubleBs.length) {
  console.error(`\n✘ ${doubleBs.length} 个公式含双反斜杠（JSON 转义写错，公式会断裂）：`);
  [...new Set(doubleBs)].slice(0, 8).forEach((t) => console.error("   " + t));
  process.exitCode = 1;
}
if (badTex.length) {
  console.error(`\n✘ ${badTex.length} 个公式解析失败：`);
  [...new Set(badTex)].slice(0, 10).forEach((t) => console.error("   " + t));
  process.exitCode = 1;
}
if (!badTex.length && !doubleBs.length) {
  console.log("✔ 全部公式解析通过（无解析失败、无双反斜杠）");
}

console.log(`✔ 详细页 ${built} 个`);
console.log(`✔ 占位页 ${placeholders} 个`);
console.log(`✔ 首页 index.html`);
