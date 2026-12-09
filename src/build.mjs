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
// 交互脚本单独成文件，构建时整段内嵌。
// 之前写成 JS 字符串数组，改一行要处理三层转义，维护成本太高。
const REVEAL_JS = `<script>\n${fs.readFileSync(path.join(SG, "reveal.js"), "utf8")}\n</script>`;

// ── 夜读切换 ──
// 类名挂在 body 上，不是 html：夜间令牌定义在 .xa-night 上，
// 而 .xa 又把纸色写回白昼值，两层必须同处一个元素，夜间块写在后面才能生效。
// 防闪白靠 body 开头的内联脚本在首次绘制前把类加上，这里只负责切换与持久化。
const THEME_JS = `<script>
(function(){
  var KEY="learn-theme";
  function paint(){
    var on=document.body.classList.contains("xa-night");
    [].forEach.call(document.querySelectorAll("[data-theme-toggle]"),function(b){
      b.setAttribute("aria-pressed",on?"true":"false");
      b.textContent=on?"白昼":"夜读";
    });
  }
  // 切走动用浏览器原生「视图过渡」：整页做一次合成层交叉淡入。
  // 之前是给所有元素挂 transition，一页 KaTeX 几万个 span 全部重算，
  // 于是切换卡住半秒。视图过渡只截两张图，代价和元素数量无关。
  function setTheme(on){
    var apply=function(){document.body.classList.toggle("xa-night",on)};
    if(document.startViewTransition){
      try{document.startViewTransition(apply)}catch(e){apply()}
    }else{
      apply();
    }
    try{localStorage.setItem(KEY,on?"night":"day")}catch(err){}
    paint();
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest?e.target.closest("[data-theme-toggle]"):null;
    if(!b)return;
    setTheme(!document.body.classList.contains("xa-night"));
  });
  paint();
})();
</script>`;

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
// 【为什么不能一律拦 \\】
// LaTeX 里 \\ 是合法的「换行」，分段函数 `\begin{cases}...\\ ...\end{cases}` 就靠它。
// 真正写错的是「本意是 \命令，多打了一个反斜杠」——表现是 \\ 后面紧跟英文字母
// （\\right、\\frac 这类）。所以只拦「\\ + 字母」，不拦 \\ + 空格 / 符号 / 矩阵分隔符。
const K = (s, display) => {
  if (/\\\\[a-zA-Z]/.test(String(s))) doubleBs.push(String(s).slice(0, 60));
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

/**
 * 内容体检：两类「静默损坏」，页面不报错、只是难看，肉眼也容易漏。
 *
 * 【1. 被 JSON 吃掉的反斜杠】
 * JSON 里 `\right` 少了反斜杠就退化成 `\r` + "ight"，
 * 解析时 \r 变成回车符，KaTeX 拿到的是 `\rightight` 这种残骸。
 * 表现是「公式解析失败」或更糟——悄悄渲染错。
 *
 * 【2. 单星号斜体】
 * 渲染器只认 `**加粗**`，不认 `*斜体*`。
 * 写成 `*一条*` 会原样显示星号。这类错误散落在长文里极难用眼睛找。
 */
const auditText = (course, chapter, section, content) => {
  const problems = [];
  const CTRL = /[\x00-\x08\x0b\x0c\x0e-\x1f]/;
  const walk = (v, where) => {
    if (typeof v === "string") {
      // 纯数学字段整个都是公式，星号是合法的（$x_i^{*}$）
      if (/\b(latex|latex2|answerLatex)$/.test(where)) return;
      if (CTRL.test(v)) {
        const m = v.match(/[\x00-\x08\x0b\x0c\x0e-\x1f]/);
        const i = v.search(CTRL);
        problems.push(`${where} 含控制字符 ${JSON.stringify(m[0])}（多半是 \\r/\\t 被当成转义吃掉了）: ...${v.slice(Math.max(0, i - 14), i + 14)}...`);
      }
      // 单星号：先剥掉 $...$ 数学段（$x_i^{*}$ 里的星号是合法的），
      // 再剥掉 ** 加粗，还剩下 * 才是漏写的斜体。
      const prose = v.replace(/\$\$[\s\S]*?\$\$/g, "").replace(/\$[^$]*\$/g, "").replace(/\*\*/g, "");
      if (prose.includes("*")) {
        const i = prose.indexOf("*");
        problems.push(`${where} 里有单星号（渲染器只认 **加粗**）: ...${prose.slice(Math.max(0, i - 14), i + 14)}...`);
      }
      return;
    }
    if (Array.isArray(v)) return v.forEach((x, j) => walk(x, `${where}[${j}]`));
    if (v && typeof v === "object") return Object.keys(v).forEach((k) => walk(v[k], `${where}.${k}`));
  };
  walk(content.blocks, "blocks");
  if (problems.length) {
    console.error(`✘ ${course.id}/${chapter.id}/${section.id} 内容体检失败：`);
    problems.slice(0, 8).forEach((p) => console.error("   " + p));
    process.exitCode = 1;
  }
  return problems.length;
};

/**
 * 段内的 markdown 列表。
 *
 * 【为什么必须支持】内容里写 `- 条目` / `1. 条目` 是很自然的事，
 * 但 paragraphs() 只按空行分段——一整组列表会挤进同一个 <p>，
 * 渲染出来是「1. 图形方法：… 2. 数值方法：…」连成一行的一坨文字。
 * 7.3 / 7.5 / 7.8 三页都有这个问题，只是没人报。
 *
 * 【为什么在渲染器修，而不是逐条改内容】同一类写法会反复出现。
 * 在渲染器修一次，以后所有内容都受益；改内容只是这一次。
 */
const LIST_ITEM = /^\s{0,3}(?:[-*+]|(\d+)[.)])\s+(.+)$/;
/**
 * 把一段拆成「引导句 + 列表」。
 *
 * 【为什么不能只认「整段都是列表项」】
 * 内容里最自然的写法是：
 *
 *   这条定理适用于绝大多数组合：
 *
 *   - 多项式：…
 *   - 有理式：…
 *
 * 但写成连续行时（中间没有空行），整段就成了「一句引导 + 三行条目」。
 * 上一版要求「每一行都是列表项」，于是引导句一出现就整段放弃，
 * 三个条目被空格连成一长条文字——**列表完全失效，而且不报错**。
 *
 * 现在改成：**从第一行列表项开始，把后面连续的同类列表项收成列表**，
 * 前面的行作为普通段落保留。
 */
const asList = (para) => {
  const lines = para.split("\n").filter((l) => l.trim() !== "");
  const firstItem = lines.findIndex((l) => LIST_ITEM.test(l));
  if (firstItem < 0) {
    return { lead: para.replace(/\n/g, " "), list: null };
  }
  const items = [];
  let ordered = null;
  let end = firstItem;
  for (let i = firstItem; i < lines.length; i++) {
    const m = lines[i].match(LIST_ITEM);
    if (!m) break;                                   // 列表到此为止
    const isOrdered = m[1] !== undefined;
    if (ordered === null) ordered = isOrdered;
    else if (ordered !== isOrdered) break;           // 有序/无序混用 → 切分
    items.push(m[2]);
    end = i;
  }
  const tag = ordered ? "ol" : "ul";
  const lead = lines.slice(0, firstItem).join(" ").trim();
  const rest = lines.slice(end + 1).join(" ").trim();
  return {
    lead,
    list: `<${tag} class="mlist">${items.map((t) => `<li>${t}</li>`).join("")}</${tag}>${rest ? " " + rest : ""}`,
  };
};
/** 段落化：引导句（如有）+ 列表（如有） */
const blockify = (para) => {
  const { lead, list } = asList(para);
  if (!list) return lead;                            // 整段没有列表项
  return lead ? `${lead} ${list}` : list;
};
/** 区块里的正文：分段 + 识别列表。cls 给普通段落加类名（如 sub） */
const paras = (html, cls) =>
  paragraphs(html)
    .map((p) => {
      const c = blockify(p);
      if (c.startsWith("<ul") || c.startsWith("<ol")) return c;
      return `<p${cls ? ` class="${cls}"` : ""}>${c}</p>`;
    })
    .join("");
const rich = (t) => bold(inline(t));
/** 段落级渲染：把 \n\n 拆成多个 <p> */
/** 标题里的公式：用真 KaTeX 渲染（h2 的行高已在 CSS 里放宽） */
const hrich = (t) => bold(inline(String(t || "")));

// ── 区块渲染 ──
const RENDER = {
  tip: (b) => `<div class="tip"><div class="lbl">${rich(b.label || "一句话")}</div>${paras(rich(b.text))}</div>`,

  formula: (b) => {
    // 一个 latex 字段里用 \qquad / \quad 并排写多个公式，在 390px 屏上必然
    // 被挤到要横向滑动才看得全。滑动的公式等于没显示——用户不知道右边还有。
    // 拆成每块一个公式：纵排，宽度只剩一个，不用横滚。
    const split = (tex) =>
      String(tex)
        .split(/\\qquad|\\quad/)
        .map((s) => s.replace(/^[\s,]+|[\s,]+$/g, ""))
        .filter(Boolean);
    // 「定理 / 定义 / 记号 / 结论」这类要单独记住，用定理条立住；
    // 普通推导仍走卡片。两种都补编号，正文里才能写「见式 (2)」。
    const label = String(b.label || "核心公式");
    const isTheorem = /定理|定义|记号|结论|必须背/.test(label) && !/第 \d+ 步|推导/.test(label);
    let eqNo = 0;
    const block = (tex) =>
      split(tex)
        .map((one) => `<div class="fx xa-eq" data-no="(${++eqNo})">${K(one, true)}</div>`)
        .join("");
    return `<section class="${isTheorem ? "xa-theorem" : "card"}">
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
      ${paras(rich(b.text))}
      ${b.sub ? paras(rich(b.sub), "sub") : ""}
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

  // 例题不再套多层纸（.xa-sheets）：那层堆叠阴影会盖住右侧书签区，
  // 且例题本来就是单张内容，堆叠只是装饰，反而挡了动作入口。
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
  recap: (b) => `<section class="card recap">
      <div class="lbl">${b.label || "一页速记"}</div>
      <ul>${b.items.map((it) => `<li>${rich(it)}</li>`).join("")}</ul>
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
</head><body class="xa"><script>try{if(localStorage.getItem("learn-theme")==="night")document.body.classList.add("xa-night")}catch(e){}</script>`;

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
    <div class="box"><h4>进度</h4><div class="xa-prog"><i style="width:0%"></i><i class="rest"></i></div>
      <div class="row"><span>本节</span><b>未开始</b></div></div>
    <div class="box"><h4>跳转</h4>
      <div class="row"><span>上一节</span><b>${prev ? prev.id : "—"}</b></div>
      <div class="row"><span>下一节</span><b>${next ? next.id : "—"}</b></div></div>
    ${next ? `<a class="nextbtn" href="${REL}${next.href}">进入下一节 →</a>` : `<span class="nextbtn" style="opacity:.45;cursor:default">已是最后一节</span>`}
    <button type="button" class="themetoggle" data-theme-toggle aria-pressed="false">夜读</button>
    <a class="railset" href="${REL}settings.html">设置</a>
  </aside>`;
}

/**
 * 卡片书签。
 *
 * 贴在卡片右缘靠上处，z-index 低于卡片，被卡片压住一半。
 * 收起时露 12px，展开时滑出到 36px —— 是「从卡片底下滑出来」，
 * 不是「从右往左渐显」（后者是 clip-path 的问题）。
 */
/**
 * 卡片里的两个附加件：
 *   hotzone —— 桌面鼠标的命中区（贴在卡片右缘内侧）
 *   tray    —— 书签（常驻右下，被卡片盖住）
 *
 * hotzone 必须在 .tray **外面**。放进 tray 里会被 tray 的
 * `pointer-events:none` 和 `overflow:hidden` 一起废掉——
 * 既收不到 hover，宽出来的 2px 也会被裁掉。
 */
const tray = (idx, actions) => `<span class="hotzone" aria-hidden="true"></span>
    <div class="tray" data-for="${idx}">
      ${(actions || []).filter((a) => a.enabled !== false).map((a) =>
        `<button type="button" data-act="${a.id}"><span>${a.label}</span></button>`).join("")}
    </div>`;

// ── 追问会话索引 ──
// 扫 ask/*.json，按 anchor（course/chapter/section/block）归组。
// 一个卡片可能对应多个会话，所以值是数组。
const ASK_DIR = path.join(ROOT, "ask");
const ASK_INDEX = new Map();
if (fs.existsSync(ASK_DIR)) {
  for (const f of fs.readdirSync(ASK_DIR)) {
    if (!f.endsWith(".json")) continue;
    let d;
    try { d = JSON.parse(fs.readFileSync(path.join(ASK_DIR, f), "utf8")); } catch (e) { continue; }
    const a = d.anchor || {};
    if (!a.course || !a.chapter || !a.section) continue;
    const slug = f.replace(/\.json$/, "");
    const sessions = Array.isArray(d.sessions) && d.sessions.length
      ? d.sessions
      : [{ title: d.title || slug }];
    const key = a.course + "/" + a.chapter + "/" + a.section + "#" + (a.block == null ? "" : a.block);
    if (!ASK_INDEX.has(key)) ASK_INDEX.set(key, []);
    ASK_INDEX.get(key).push({
      slug,
      href: "ask/" + slug + ".html",
      count: sessions.length,
      titles: sessions.map((s, i) => s.title || ("会话 " + (i + 1))),
    });
  }
}
const askFor = (courseId, chId, secId, blockIdx) =>
  ASK_INDEX.get(courseId + "/" + chId + "/" + secId + "#" + blockIdx) || [];

// ── 卡片上的追问入口（BC 组合）──
// B：页脚条，列出每个会话，可直接点具体那个。
// C：右上角徽标，只在「卡片很长」时追加——保证不用滚到底也能够到。
// 长卡判定用渲染后 HTML 的字符数，超过阈值才加角标，避免短卡重复出现两个入口。
const LONG_CARD_CHARS = 620;

// ASK_INDEX 里一项 = 一个 JSON 文件（可能含多个会话）。
// 入口要按「会话」呈现，所以先展平。多会话共用一个 href
// （跳到该页后由页面内的会话切换器选择），所以 chip 都指向同一个文件。
const flattenAsks = (list) => {
  const out = [];
  for (const a of list) {
    a.titles.forEach((tt, i) => out.push({ href: a.href + (i > 0 ? "#s" + (i + 1) : ""), title: tt }));
  }
  return out;
};

// 页脚条。会话可能很多，所以：
//   ≤3 个 → 全部列名
//   >3 个 → 只列前 2 个，其余折叠成「+N」，整条仍是一个链接（进第一个会话）
// 这样无论用户开多少会话，页脚条永远只有一行，不会把卡片撑爆。
const FOOT_MAX_CHIPS = 3;
const askFoot = (rawList) => {
  const list = flattenAsks(rawList);
  if (!list.length) return "";
  // 外层必须是 div：chip 本身是 <a>，HTML 不允许 a 嵌 a，
  // 之前外层写成 <a> 导致浏览器把内层锚点撕开，点击和折叠都不可靠。
  let chips;
  if (list.length <= FOOT_MAX_CHIPS) {
    chips = list.map((a) => '<a class="afb-chip" href="' + a.href + '">' + esc(a.title) + "</a>").join("");
  } else {
    const head = list.slice(0, 2).map((a) => '<a class="afb-chip" href="' + a.href + '">' + esc(a.title) + "</a>").join("");
    chips = head + '<a class="afb-chip afb-more-chip" href="' + list[0].href + '">+' + (list.length - 2) + "</a>";
  }
  return '<div class="ask-foot-bar">' +
    '<span class="afb-ico">↳</span>' +
    '<span class="afb-txt">追问会话</span>' +
    '<span class="afb-chips">' + chips + "</span>" +
    '<span class="afb-n">' + list.length + "</span>" +
    "</div>";
};
const askBadge = (rawList) => {
  const n = flattenAsks(rawList).length;
  const href = flattenAsks(rawList)[0].href;
  return '<a class="ask-badge" href="' + href + '" aria-label="追问会话 ' + n + ' 个">' +
    "<b>" + (n > 99 ? "99+" : n) + "</b><span>追问</span></a>";
};
const esc = (s) => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** 一节的完整页面 */
function sectionPage(course, chapter, section, content, prev, next) {
  const m = content.meta;
  // 每个渲染出来的卡片包一层 .block：外层管间距和定位上下文，
  // 卡片自己的 margin 在 reveal.css 里归零——一个间距只留一个来源。
  // data-idx 必须和 __LEARN_COPY 的下标一致，两边都用 content.blocks 的序号。
  const body = content.blocks.map((b, i) => {
    let html = (RENDER[b.type] || (() => ""))(b);
    if (!html) return "";
    const asks = askFor(course.id, chapter.id, section.id, i);
    if (asks.length) {
      // 页脚条塞进卡内末尾：包住卡片最后一层 section 的闭合标签前
      // 这里用简单插入：把 </section> 前插入入口条，且只为最后一张卡做
      const isLong = html.length > LONG_CARD_CHARS;
      const badge = isLong ? askBadge(asks) : "";
      html = html.replace(/<section class="([^"]*)">/, '<section class="$1 ask-card">');
      html = badge ? badge + html : html;
      const foot = askFoot(asks);
      const last = html.lastIndexOf("</section>");
      html = last >= 0 ? html.slice(0, last) + foot + html.slice(last) : html + foot;
    }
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
    <div class="en xa-latin">${section.id} · ${m.titleEn}</div>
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
${THEME_JS}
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
${THEME_JS}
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

  // 按章成卡：一章一张，章号做成右缘页签，进度条说「这一章写到哪了」。
  // 以前三章挤在一张卡里的一串列表，扫读时找不到「我现在在哪一章」。
  const chapterCards = courses.map((c) =>
    c.chapters.map((ch) => {
      const chSecs = all.filter((s) => s.courseId === c.id && s.chapter.id === ch.id);
      const chDone = chSecs.filter((s) => s.hasContent).length;
      const p = chSecs.length ? Math.round((chDone / chSecs.length) * 100) : 0;
      const items = chSecs.map((s) => {
        const ok = s.section.status === "published";
        return `<li style="display:flex;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px dashed var(--line-soft);font-size:14.5px">
          <a href="${HOME_REL}courses/${c.id}/${ch.id}/${s.section.id}/index.html" style="color:var(--ink);text-decoration:none">${s.section.id} ${s.section.title}</a>
          <span style="color:${ok ? "var(--accent)" : "var(--ink2)"};font-size:12.5px;font-weight:700;white-space:nowrap">${ok ? "可学" : "待写"}</span>
        </li>`;
      }).join("");
      return `<section class="card xa-tabbed" style="margin-top:26px">
        <div class="xa-tab"><b>${String(ch.id).toUpperCase()}</b></div>
        <div class="lbl">${c.title} · ${ch.title}</div>
        <div class="xa-prog" style="margin:10px 0 4px"><i style="width:${p}%"></i><i class="rest"></i></div>
        <p class="sub" style="margin:0 0 6px">${chDone} / ${chSecs.length} 节已就绪</p>
        <ul style="list-style:none;margin:0;padding:0">${items}</ul>
      </section>`;
    }).join("\n")
  ).join("\n");

  return `${head("Learn · 我的学习")}
<style>
/* 首页专用：单列居中，不继承三栏网格 */
.home{max-width:780px;margin:0 auto;padding:64px 28px 96px}
.home .brand{font-size:24px;margin-bottom:36px}
.home .card{display:block;text-decoration:none;color:inherit}
.home .card.cont{background:var(--accent);border-color:var(--line);transition:transform .12s,box-shadow .12s}
.home .card.cont .lbl{color:var(--accent-soft)}
.home .card.cont h2{color:#fff;margin-bottom:6px}
.home .card.cont p{margin:0;color:var(--accent-soft);font-size:14.5px}
.home .card.cont:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}
.home-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.home-links .card{padding:16px 18px}
.home-links .card h3{margin:2px 0 6px;font:800 15.5px var(--round)}
.home-links .card p{margin:0;font-size:13px;line-height:1.7;color:var(--ink2)}
.home-links .arr{float:right;font-weight:800;color:var(--accent);font-size:15px}
.home-links .sws{display:flex;gap:5px;margin-top:10px}
.home-links .sws i{width:18px;height:18px;border:2px solid var(--line);border-radius:5px;display:block}
@media (max-width:600px){.home-links{grid-template-columns:minmax(0,1fr)}}
@media (max-width:600px){.home{padding:40px 18px 72px}}
</style>
<div class="home">
  <main>
    <div class="brand" style="margin-bottom:34px;font-size:23px"><span class="dot"></span>Learn</div>
    <h1>今天学什么</h1>
    <div class="en xa-latin">${doneSections} / ${totalSections} 节已就绪 · ${pct}%</div>
    <div class="xa-prog" style="max-width:300px;margin:14px 0 18px"><i style="width:${pct}%"></i><i class="rest"></i></div>
    <p class="dek">不用想从哪开始。点下面这一节就行。</p>
    <button type="button" class="themetoggle" data-theme-toggle aria-pressed="false">夜读</button>

    <a class="card cont" href="${nextUp.href}" style="margin-top:18px">
      <div class="lbl">继续学习</div>
      <h2>${nextUp.section.id} ${nextUp.section.title}</h2>
      <p>${nextUp.course.title} · ${nextUp.chapter.title}</p>
    </a>

    <div class="grp" style="padding-left:0;margin:40px 0 4px;font-size:13px">课程 · ${courses.map((c) => c.title).join(" / ")}</div>
    ${chapterCards}

    <div class="grp" style="padding-left:0;margin:46px 0 4px;font-size:13px">设计拓样 · 二级页面</div>
    <div class="home-links">
      <a class="card" href="design/xa/index.html#palette">
        <span class="arr">→</span>
        <div class="lbl">色卡 · 令牌</div>
        <h3>两套颜色对照</h3>
        <p>白昼与暗夜逐条映射：底色、墨色、强调色，附对比度依据。</p>
        <span class="sws"><i style="background:#FFF7E8"></i><i style="background:#1D1B3A"></i><i style="background:#15776F"></i><i style="background:#FF6A3D"></i><i style="background:#B5322A"></i><i style="background:#191724"></i></span>
      </a>
      <a class="card" href="design/xa/index.html#directions">
        <span class="arr">→</span>
        <div class="lbl">方向</div>
        <h3>六个延展方向</h3>
        <p>纸层、批改、方格、活页、便签、夜读，每个方向的实际样式。</p>
      </a>
      <a class="card" href="design/xa/index.html#components">
        <span class="arr">→</span>
        <div class="lbl">组件</div>
        <h3>零件装成组件</h3>
        <p>公式条、定理条、页签、进度、钢印这些部件的成品样子。</p>
      </a>
      <a class="card" href="design/xa/chapters.html">
        <span class="arr">→</span>
        <div class="lbl">工程页</div>
        <h3>二级页样例</h3>
        <p>章节选择器与逐节状态，带昼夜切换的完整页面实现。</p>
      </a>
    </div>
  </main>
</div>
${OVERFLOW_PROBE}
${OVERFLOW_FIT}
${DOC_OVERFLOW}
${THEME_JS}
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
        auditText(course, ch, sec, content);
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
