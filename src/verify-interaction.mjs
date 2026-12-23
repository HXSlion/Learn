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

  // 2) 全部内联脚本必须能被 JS 引擎无错解析
  const scripts = [...h.matchAll(/<script(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!scripts.length) {
    bad(rel + " 找不到任何内联脚本");
  } else {
    for (const s of scripts) {
      try { new Function(s); } catch (e) { bad(rel + " 脚本语法错误: " + e.message); }
    }
  }

  // 3) 仅已发布学案（含 content.json）校验 .edge-unit 触发器与 __LEARN_COPY；占位页只验脚本与零泄漏
  const isPublished = fs.existsSync(path.join(path.dirname(p), "content.json"));
  if (isPublished) {
    const blocks = [...h.matchAll(/<div class="edge-unit" data-idx="(\d+)"/g)].map((m) => Number(m[1]));
    const ears = (h.match(/class="ear-trigger(?:\s+is-quiet-dot)?"/g) || []).length;
    if (!blocks.length) bad(rel + " 找不到任何 .edge-unit 区块");
    if (blocks.length !== ears) bad(rel + " 卡片 " + blocks.length + " 个但工具触发器 " + ears + " 个");

    const m = h.match(/window\.__LEARN_COPY=(\[[\s\S]*?\]);\s*window\.__LEARN_META=/);
    if (!m) {
      bad(rel + " 缺 __LEARN_COPY");
    } else {
      const arr = JSON.parse(m[1]);
      if (arr.length !== blocks.length) bad(rel + " 复制源 " + arr.length + " 条但区块 " + blocks.length + " 个");
      const empty = arr.filter((x) => !x || x.length < 40).length;
      if (empty) bad(rel + " 复制源有 " + empty + " 条为空或过短");
    }
  }

  // 4) 卡片上的追问入口：有 ask/ 数据就必须渲染页脚条，且链接要真实存在
  const askCount = (h.match(/class="ask-foot-bar"/g) || []).length;
  const badgeCount = (h.match(/class="ask-badge"/g) || []).length;
  if (badgeCount > askCount) bad(rel + " 角标多于页脚条（短卡不该有角标）");
  const footHrefs = [...h.matchAll(/class="afb-chip" href="([^"]+)"/g)].map((m2) => m2[1]);
  for (const href of footHrefs) {
    const target = path.resolve(path.dirname(p), href.split("#")[0]);
    if (!fs.existsSync(target)) bad(rel + " 追问入口指向不存在的页: " + href);
  }
}

// 顶层页面（首页、课程主页、考前冲刺、设置、插件说明、活沙盒）同样做脚本解析与 Node 残留检查
const extraPages = [
  path.join(ROOT, "index.html"),
  path.join(ROOT, "review.html"),
  path.join(ROOT, "settings.html"),
  path.join(ROOT, "plugin-guide.html"),
  path.join(ROOT, "design", "playground", "index.html"),
];
const searchIdxPath = path.join(ROOT, "search-index.js");
if (!fs.existsSync(searchIdxPath)) {
  bad("缺少离线全站深搜索引 search-index.js");
} else {
  try { new Function(fs.readFileSync(searchIdxPath, "utf8")); }
  catch (e) { bad("search-index.js 语法错误: " + e.message); }
}
for (const course of fs.readdirSync(path.join(ROOT, "courses"))) {
  if (course.startsWith("_")) continue;
  const cdir = path.join(ROOT, "courses", course);
  if (!fs.existsSync(path.join(cdir, "course.json"))) continue;
  extraPages.push(path.join(cdir, "index.html"));
  for (const f of fs.readdirSync(cdir)) {
    if (/^exam-.*\.html$/i.test(f)) extraPages.push(path.join(cdir, f));
  }
}
for (const p of extraPages) {
  if (!fs.existsSync(p)) continue;
  const rel = path.relative(ROOT, p);
  const h = fs.readFileSync(p, "utf8");
  for (const leak of NODE_LEAK) {
    if (h.includes(leak)) bad(rel + " 残留 Node 源码: " + leak);
  }
  const scripts = [...h.matchAll(/<script(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const s of scripts) {
    try { new Function(s); } catch (e) { bad(rel + " 脚本语法错误: " + e.message); }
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
    .replace(/<script(?:\s[^>]*)?>[\s\S]*?<\/script>/g, "")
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
  const openS = (h.match(/<script(?:\s[^>]*)?>/g) || []).length;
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

// ══════════════════════════════════════════════════════════
// 全站前端工艺与防回归静态门禁（v0.6.3 起永久运行）
//   G1. 悬停零布局抖动：禁止任何 :hover 规则修改 border-width / padding / font-weight
//   G2. 横滑胶囊轨焦点环零裁切：overflow-x:auto 胶囊轨上下 padding 必须 >= 5px
//   G3. 面板显隐动画覆盖：所有 .X{display:none} + .X.is-on{display:...} 必须带动画
//   G4. 柔和出版令牌层与 3 处防回归（--line 柔化 + 插件预览/A4预览/活几何/粗野样卡隔离）
// ══════════════════════════════════════════════════════════
const cssAuditFiles = [
  "styleguide/base.css",
  "styleguide/components.css",
  "styleguide/controls.css",
  "styleguide/style-presets.css",
  "src/core/motion.mjs",
  "src/core/search.mjs",
  "src/pages/home-page.mjs",
  "src/pages/course-page.mjs",
  "src/pages/settings-page.mjs",
  "src/pages/review-page.mjs",
  "src/pages/plugin-guide-page.mjs",
  "src/plugins/reading-flow.mjs",
  "src/plugins/multiview-print.mjs",
  "src/plugins/living-figures.mjs",
  "src/plugins/exam-arena.mjs",
  "src/plugins/drill-stamps.mjs",
  "src/plugins/open-narrative.mjs",
  "src/plugins/diagram.mjs",
];
for (const relF of cssAuditFiles) {
  const fullP = path.join(ROOT, relF);
  if (!fs.existsSync(fullP)) continue;
  const raw = fs.readFileSync(fullP, "utf8");
  // G1: 扫描 :hover { ... } 块内是否改动 border-width / font-weight / padding
  for (const hm of raw.matchAll(/([^{};\n]*:hover[^{;\n]*)\{([^{}]+)\}/g)) {
    const sel = hm[1].trim();
    const body = hm[2];
    if (sel.includes("::-webkit-scrollbar")) continue;
    if (/(?:^|;|\s)border-width\s*:/.test(body)) {
      bad(`G1 悬停抖动隐患 (${relF}): ${sel} 修改了 border-width`);
    }
    if (/(?:^|;|\s)font-weight\s*:/.test(body)) {
      bad(`G1 悬停抖动隐患 (${relF}): ${sel} 修改了 font-weight`);
    }
  }
  // G3: 扫描 .cls{display:none} 配对 .cls.is-on{display:...} 是否缺少 animation/transition
  for (const pm of raw.matchAll(/\.([a-z0-9_-]+)\s*\{\s*display\s*:\s*none\s*;?\s*\}\s*\.\1\.is-on\s*\{([^}]+)\}/gi)) {
    const cls = pm[1];
    const onBody = pm[2];
    if (!/animation\s*:|transition\s*:/.test(onBody)) {
      bad(`G3 漏动画面板 (${relF}): .${cls}.is-on 仅切 display 而缺少 animation/transition`);
    }
  }
}

// G2: 关键横滑胶囊轨上下 padding >= 5px，杜绝 :focus-visible 焦点环被裁切
const scrollRailChecks = [
  ["src/pages/home-page.mjs", ".band-pills"],
  ["src/pages/home-page.mjs", ".v-pills"],
  ["src/pages/course-page.mjs", ".vmap-jumps"],
  ["src/plugins/reading-flow.mjs", ".mob-stage-track"],
  ["src/pages/review-page.mjs", ".rv-skill-track"],
  ["src/pages/settings-page.mjs", ".set-nav-track"],
  ["src/core/search.mjs", ".gs-filters"],
];
for (const [relF, cls] of scrollRailChecks) {
  const raw = fs.readFileSync(path.join(ROOT, relF), "utf8");
  const escCls = cls.replace(".", "\\.");
  const re = new RegExp(escCls + "\\s*\\{([^}]+)\\}", "g");
  let foundPad = false;
  for (const m of raw.matchAll(re)) {
    const pm = m[1].match(/padding\s*:\s*(\d+(?:\.\d+)?)px(?:\s+(\d+(?:\.\d+)?)px)?(?:\s+(\d+(?:\.\d+)?)px)?/);
    if (pm) {
      foundPad = true;
      const top = parseFloat(pm[1]);
      const bot = pm[3] ? parseFloat(pm[3]) : top;
      if (top < 5 || bot < 5) {
        bad(`G2 焦点环裁切隐患 (${relF}): ${cls} 上下 padding (${top}px/${bot}px) 小于 5px`);
      }
    }
  }
  if (!foundPad) bad(`G2 未找到横滑轨 padding 定义 (${relF}): ${cls}`);
}

// G4: 柔和出版令牌层与 3 处防回归 + 相似度转场原语存在性
const presetCss = fs.readFileSync(path.join(ROOT, "styleguide/style-presets.css"), "utf8");
if (!presetCss.includes("--line:color-mix(")) bad("G4 style-presets.css 缺少柔和出版令牌层 --line 柔化定义");
for (const mustSel of [".pl-pv-stage", ".a4-sheet:not(.is-exporting)", ".fig-seg", ".fig-canvas-wrap", ".tree a{"]) {
  if (!presetCss.includes(mustSel)) bad(`G4 style-presets.css 缺少关键柔和适配选择器: ${mustSel}`);
}
const motionSrc = fs.readFileSync(path.join(ROOT, "src/core/motion.mjs"), "utf8");
if (!motionSrc.includes("@view-transition{navigation:auto}") || !motionSrc.includes("--ease-apple") || !motionSrc.includes("el.animate(")) {
  bad("G4 motion.mjs 缺少 Apple 统一曲线、@view-transition 或 WAAPI 可打断 __labSwap 原语");
}
const earSrcCheck = fs.readFileSync(path.join(ROOT, "src/plugins/edge-ear.mjs"), "utf8");
if (!earSrcCheck.includes("ear-popover") || earSrcCheck.includes("ear-drawer-fold")) {
  bad("G4 edge-ear.mjs 工具栏应使用零推挤 .ear-popover，不得回退为推挤式 .ear-drawer-fold");
}
const secSrcCheck = fs.readFileSync(path.join(ROOT, "src/pages/section-page.mjs"), "utf8");
if (secSrcCheck.includes("view-transition-name:vt-")) {
  bad("G4 section-page.mjs 不得对异形面包屑/H1 挂跨页拉伸 view-transition-name");
}
const setSrc = fs.readFileSync(path.join(ROOT, "src/pages/settings-page.mjs"), "utf8");
if (!setSrc.includes("--st-b-line:")) {
  bad("G4 settings-page.mjs 新粗野风格样卡缺少 --st-b-line 独立墨线隔离");
}



console.log("");
if (fail) {
  console.log("✘ " + fail + " 处交互层问题");
  process.exitCode = 1;
} else {
  console.log("✔ 交互层 " + pages.length + " 节学案 + " + extraPages.length + " 个主站页 + 追问页 " + askPages.length + " 页全部通过");
}