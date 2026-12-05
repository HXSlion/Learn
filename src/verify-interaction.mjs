/**
 * 交互层静态验收
 *
 * 检查那些「构建成功但页面跑不起来」的问题。
 * 全部是静态检查，不需要浏览器 —— 所以能放进 CI，每次构建后跑。
 *
 * 为什么需要它：alpha 0.7 那版构建日志一切正常（✔ 详细页 12 个），
 * 但页面里的交互脚本是 Node 源码文本，浏览器一行没执行。
 * 构建成功 ≠ 产物可运行。
 *
 * 用法：node src/verify-interaction.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

const pages = [];
for (const course of fs.readdirSync(path.join(ROOT, "courses"))) {
  if (course.startsWith("_")) continue;
  const cdir = path.join(ROOT, "courses", course);
  if (!fs.existsSync(path.join(cdir, "course.json"))) continue;
  for (const ch of fs.readdirSync(cdir)) {
    const chdir = path.join(cdir, ch);
    if (!fs.statSync(chdir).isDirectory()) continue;
    for (const sec of fs.readdirSync(chdir)) {
      const f = path.join(chdir, sec, "index.html");
      if (fs.existsSync(f)) pages.push(f);
    }
  }
}

let fail = 0;
const bad = (msg) => { console.log("FAIL " + msg); fail++; };

if (!pages.length) bad("没有找到任何课程页");

const NODE_LEAK = [
  "fs.readFileSync",
  "path.join(SG",
  "import.meta.url",
  "process.argv",
];

for (const p of pages) {
  const rel = path.relative(ROOT, p);
  const h = fs.readFileSync(p, "utf8");

  // 1) 页面里不能残留 Node 源码
  for (const leak of NODE_LEAK) {
    if (h.includes(leak)) bad(rel + " 残留 Node 源码: " + leak);
  }

  // 2) 交互脚本必须真的存在且能解析
  const scripts = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const inline = scripts.filter((s) => s.includes("__LEARN_COPY") || s.includes("is-open"));
  if (!inline.length) {
    bad(rel + " 找不到交互脚本");
  } else {
    for (const s of inline) {
      try { new Function(s); } catch (e) { bad(rel + " 脚本语法错误: " + e.message); }
    }
  }

  // 剥掉 CSS 注释后再做规则级检查（注释里也写着 :has(...:hover) 等片段）
  const cssOnly2 = h.replace(/\/\*[\s\S]*?\*\//g, "");

  // 3) 每张卡片都要有可用的书签按钮，且 data-idx 与复制源下标一一对应
  const blocks = [...h.matchAll(/<div class="block" data-idx="(\d+)">/g)].map((m) => Number(m[1]));
  const trays = (h.match(/class="tray" data-for="/g) || []).length;
  if (blocks.length !== trays) bad(rel + " 卡片 " + blocks.length + " 个但书签 " + trays + " 个");

  const m = h.match(/window\.__LEARN_COPY=(\[[\s\S]*?\]);/);
  if (!m) {
    bad(rel + " 缺 __LEARN_COPY");
  } else {
    const arr = JSON.parse(m[1]);
    if (arr.length !== blocks.length) bad(rel + " 复制源 " + arr.length + " 条但卡片 " + blocks.length + " 个");
    const empty = arr.filter((x) => !x || x.length < 40).length;
    if (empty) bad(rel + " 复制源有 " + empty + " 条为空或过短");
  }

  // 4) 书签顶部必须让开卡片圆角，否则会被「切一刀」
  const pad = h.match(/\.tray\{[\s\S]*?padding-top:(\d+)px/);
  const radius = h.match(/\.card\{[\s\S]*?border-radius:var\(--r-lg\)/);
  if (pad && radius) {
    const tokens = fs.readFileSync(path.join(ROOT, "styleguide", "tokens.css"), "utf8");
    const r = tokens.match(/--r-lg:(\d+)px/);
    if (r && Number(pad[1]) < Number(r[1]) + 2) {
      bad(rel + " 书签 padding-top=" + pad[1] + " < 圆角 " + r[1] + "+2，会被切角");
    }
  }

  // 4b) 用了 clip-path 的元素不能再有 border-radius —— 两者相乘会缺角
  const clipRules = [...cssOnly2.matchAll(/\.tray button\{([^}]*)\}/g)].map((x) => x[1]);
  for (const body of clipRules) {
    const hasClip = /clip-path:\s*polygon/.test(body);
    const radius = body.match(/border-radius:\s*([^;]+);/);
    if (hasClip && radius && radius[1].trim() !== "0") {
      bad(rel + " 书签同时有 clip-path 和 border-radius:" + radius[1].trim() + "（会缺角）");
    }
  }

  // 4c) 热区右边界必须覆盖「书签滑出后所在的整条带」，
  //     否则指针从右侧靠近时会有一段死区（不触发）。
  const hzRule = cssOnly2.match(/\.hotzone\{([^}]*)\}/);
  if (hzRule) {
    const body = hzRule[1];
    // 要求 right 是负值（伸到卡片外），宽度里含 --reveal-shift
    const right = body.match(/right:\s*calc\(var\(--reveal-shift\)\s*\*\s*-1\)/);
    const width = body.match(/width:\s*calc\([^)]*var\(--reveal-shift\)[^)]*\)/);
    if (!right || !width) {
      bad(rel + " 热区没有覆盖书签带（right/width 未按 --reveal-shift 外扩）");
    }
  }

  // 4d) 书签的 z-index 不能高于卡片 —— 高于就会盖在卡片内容上
  for (const body of [...cssOnly2.matchAll(/\.block\.is-open > \.tray\{([^}]*)\}/g)].map((x) => x[1])) {
    const z = body.match(/z-index:\s*(\d+)/);
    if (!z) bad(rel + " .block.is-open > .tray 没有显式 z-index");
    else if (Number(z[1]) > 2) bad(rel + " 书签 z-index=" + z[1] + " > 卡片 2，会盖住卡片");
  }

  // 4e) 矮卡片（.tip）必须有独立的书签尺寸，否则会被裁
  //     判据：默认书签所需高度是 paddingTop + 两个按钮 + gap + paddingBottom；
  //     .tip 只有 123px（窄屏），所以必须有一条针对 .tip 的压缩规则。
  const hasTipOverride = /\.block > \.tip ~ \.tray/.test(cssOnly2);
  if (h.includes('class="tip"') && !hasTipOverride) {
    bad(rel + " 有 tip 卡片但没有对应的书签压缩规则（会被裁）");
  }

  // 4f) 卡片上的追问入口：有 ask/ 数据就必须渲染页脚条，且链接要真实存在
  const askCount = (h.match(/class="ask-foot-bar"/g) || []).length;
  const badgeCount = (h.match(/class="ask-badge"/g) || []).length;
  if (badgeCount > askCount) bad(rel + " 角标多于页脚条（短卡不该有角标）");
  const footHrefs = [...h.matchAll(/class="ask-foot-bar" href="([^"]+)"/g)].map((m) => m[1]);
  for (const href of footHrefs) {
    const target = path.resolve(path.dirname(p), href);
    if (!fs.existsSync(target)) bad(rel + " 追问入口指向不存在的页: " + href);
  }

  // 5) 任何「点击后应离开」的 hover 规则都必须受 just-closed 抑制
  //    先剥掉 CSS 注释 —— 注释里也写着 ":has(.hotzone:hover)"，会被误匹配
  const cssOnly = h.replace(/\/\*[\s\S]*?\*\//g, "");
  const hoverRules = [...cssOnly.matchAll(/:has\([^)]*:hover\)[^{]*\{/g)].map((x) => x[0]);
  for (const rule of hoverRules) {
    if (!rule.includes("just-closed") && !rule.includes("kb-nav")) {
      bad(rel + " 未被抑制的 hover 展开规则: " + rule.trim().slice(0, 60));
    }
  }
}

// ══════════════════════════════════════════════════════════
// 追问页（courses/*/*/*/ask/*.html）静态验收
//
// 这些页由 src/ask.mjs 生成，和课程页共用样式但走不同的渲染管线，
// 所以上面的检查覆盖不到。这里补三类以前真出过的问题：
//   1. 公式 / 加粗没渲染，页面里留着一堆 $...$ 和 **
//   2. CSS 规则被插进别的规则块里，整条失效（链接退回默认蓝）
//   3. 卡片编号脱离卡片（.kno 找不到定位祖先，飞到页面右上角）
// ══════════════════════════════════════════════════════════
const askPages = [];
for (const course of fs.readdirSync(path.join(ROOT, "courses"))) {
  if (course.startsWith("_")) continue;
  const cdir = path.join(ROOT, "courses", course);
  if (!fs.existsSync(path.join(cdir, "course.json"))) continue;
  for (const ch of fs.readdirSync(cdir)) {
    const chdir = path.join(cdir, ch);
    if (!fs.statSync(chdir).isDirectory()) continue;
    for (const sec of fs.readdirSync(chdir)) {
      const adir = path.join(chdir, sec, "ask");
      if (!fs.existsSync(adir)) continue;
      for (const f of fs.readdirSync(adir)) {
        if (f.endsWith(".html")) askPages.push(path.join(adir, f));
      }
    }
  }
}

for (const p of askPages) {
  const rel = path.relative(ROOT, p);
  const h = fs.readFileSync(p, "utf8");

  // 1) 公式必须真的渲染成 KaTeX，不能留裸 $
  const katexCount = (h.match(/class="katex"/g) || []).length;
  if (!katexCount) bad(rel + " 没有任何 KaTeX 公式");
  if (h.includes("[公式错误]")) bad(rel + " 有公式渲染失败");
  // 正文段落里的裸 $（排除已经渲染的 KaTeX 内部）
  // 先剥掉 <style>/<script>（CSS 注释里也有星号），再剥渲染好的 KaTeX，
  // 剩下的才是「用户可见文本」。
  const bodyOnly = h
    .replace(/<style>[\s\S]*?<\/style>/g, "")
    .replace(/<script>[\s\S]*?<\/script>/g, "")
    .replace(/<span class="katex-display"[\s\S]*?<\/span><\/span><\/span>/g, "")
    .replace(/<span class="katex"[\s\S]*?<\/span><\/span>/g, "");
  const bareDollar = bodyOnly.match(/<p[^>]*>[^<]*\$[^<]*<\/p>/g) || [];
  if (bareDollar.length) bad(rel + " 有 " + bareDollar.length + " 段裸 $ 未渲染");

  // 2) 加粗必须渲染，不能留 **
  // 只看文本节点：title="..." 等属性里保留原文的 ** 是正常的（那是给 hover 看的提问原文）
  const textOnly = bodyOnly.replace(/<[^>]+>/g, " ");
  if (/\*\*[^*\n]{1,40}\*\*/.test(textOnly)) bad(rel + " 有未渲染的 **加粗**");

  // 3) CSS 规则完整性：每条规则的 { 与 } 必须配对，且规则之间不能嵌套
  const styleBlocks = [...h.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  for (const css of styleBlocks) {
    const noComment = css.replace(/\/\*[\s\S]*?\*\//g, "");
    let depth = 0, ok = true;
    for (const ch2 of noComment) {
      if (ch2 === "{") depth++;
      else if (ch2 === "}") { depth--; if (depth < 0) { ok = false; break; } }
    }
    if (!ok || depth !== 0) bad(rel + " CSS 花括号不平衡（规则被插进别的块里？）");
  }
  // 链接色规则必须存在且完整（曾被塞进别的规则导致失效）
  if (h.includes('class="pill-link"') && !/\.pill-link\{[^}]*color:/.test(h)) {
    bad(rel + " .pill-link 缺少完整的 color 规则（会退回默认蓝）");
  }

  // 4) 卡片编号必须有定位祖先：#k1 含 .kno，且有 .kcard/.kcard-quote{position:relative}
  const knoCount = (h.match(/class="kno"/g) || []).length;
  if (knoCount && !/\.kcard,\s*\.kcard-quote\{position:relative\}/.test(h)) {
    bad(rel + " .kno 缺少定位祖先（编号会飞到页面右上角）");
  }

  // 5) 轮次计数：索引里的「第 N 轮回答」条数 == meta 里的 N 轮对话
  const metaRound = h.match(/<span class="pill">(\d+) 轮对话<\/span>/);
  const idxRounds = (h.match(/第 \d+ 轮回答/g) || []).length;
  if (metaRound && Number(metaRound[1]) !== idxRounds) {
    bad(rel + " 轮次不一致：meta 说 " + metaRound[1] + " 轮，索引有 " + idxRounds + " 条");
  }

  // 6) 索引跳转脚本必须在，且 script 标签闭合配对
  if (!h.includes("glideTo")) bad(rel + " 缺少索引平滑滚动脚本");
  const openS = (h.match(/<script>/g) || []).length;
  const closeS = (h.match(/<\/script>/g) || []).length;
  if (openS !== closeS) bad(rel + " script 标签未配对（" + openS + "/" + closeS + "）");

  // 7) 会话结构：面板数 = 数据里的会话数；多会话时切换器与面板要一一对应
  const panelCount = (h.match(/class="conv-panel/g) || []).length;
  const tabCount = (h.match(/class="cs-tab(?: is-on)?"/g) || []).length;
  if (panelCount === 0) bad(rel + " 没有会话面板");
  if (panelCount > 1 && tabCount !== panelCount) {
    bad(rel + " 会话切换器 " + tabCount + " 个标签 vs " + panelCount + " 个面板，对不上");
  }
  if (panelCount === 1 && tabCount > 0) bad(rel + " 单会话不该显示切换器");
  if (panelCount > 1 && h.indexOf("cs-new") < 0) bad(rel + " 多会话缺少「新会话」入口");

  // 8) 红笔划线组件不能在 CSS 里缺 clone（跨行会硬断裂）
  if (h.includes("xa-under-d") && !h.includes("box-decoration-break:clone")) {
    bad(rel + " .xa-under-d 缺 box-decoration-break:clone（跨行会断）");
  }
}



console.log("");
if (fail) {
  console.log("✘ " + fail + " 处交互层问题");
  process.exitCode = 1;
} else {
  console.log("✔ 交互层 " + pages.length + " 页 + 追问页 " + askPages.length + " 页全部通过（无 Node 残留、脚本可解析、书签与卡片一一对应）");
}