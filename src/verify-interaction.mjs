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
import { EARLY_MOTION_JS } from "./core/motion.mjs";
import { verifyMemory } from "./verify-memory.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

const pages = [], graphNodes = new Map();
for (const course of fs.readdirSync(path.join(ROOT, "courses"))) {
  if (course.startsWith("_")) continue;
  const cdir = path.join(ROOT, "courses", course);
  if (!fs.existsSync(path.join(cdir, "course.json"))) continue;
  const graph = path.join(cdir, "graph.json");
  if (fs.existsSync(graph)) {
    for (const n of JSON.parse(fs.readFileSync(graph, "utf8")).nodes)
      graphNodes.set(path.join(ROOT, "courses", n.id, "index.html"), n);
  }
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

verifyMemory(ROOT);

// 沿用旧偏好时 ambient 缺省开启。手感与氛围独立，系统减动拥有最终优先级。
for (const reduced of [true, false]) for (const mode of ["off", "gentle", "snappy"]) {
  for (const ambient of [undefined, true, false]) {
    const attrs = {}, prefs = { "learn-motion": mode, "learn-motion-prefs": JSON.stringify({ ambient, radial: false }) };
    new Function("window", "document", "localStorage", EARLY_MOTION_JS)(
      { matchMedia: () => ({ matches: reduced }) },
      { documentElement: { setAttribute(k, v) { attrs[k] = v; } } }, { getItem: k => prefs[k] });
    if (attrs["data-motion"] !== mode || attrs["data-radial"] !== "off" ||
        attrs["data-ambient"] !== (reduced || ambient === false ? "off" : "on")) bad("首屏手感、氛围与系统减动耦合");
  }
}
const built = name => fs.readFileSync(path.join(ROOT, name), "utf8").replace(/\r\n?/g, "\n");
const settingsPage = built("settings.html");
const scenarios = JSON.parse(built("plugin-guide.html").match(/var SCENARIOS=(.+);/)[1]);
for (const [id, count] of Object.entries({ biol110: 5, cs201: 6, math206: 7, math105: 8 })) {
  const page = built("courses/" + id + "/index.html");
  if (!/<nav class="vmap-jumps"[^>]*data-slide-group/.test(page)) bad(id + " 目录缺周次滑块");
  if (!page.includes("sm-canvas") || !page.includes("new Path2D(edge.path)") ||
      /sm-(?:world|arrange|reset|overview)|dataset\.lod\b/.test(page)) bad(id + " 课程星图单视口契约失效");
  const rows = [...page.matchAll(/<button [^>]*class="cp-switch" data-pl="(\w+)"[^>]*>/g)];
  const caps = scenarios.find(c => c.courseId === id)?.coverage;
  const summary = settingsPage.split('class="pl-course" data-course-id="' + id + '"')[1]?.split("</div>")[0];
  if (rows.length !== 8 || rows.filter(([row]) => !row.includes("disabled")).length !== count ||
      rows.some(([row, key]) => caps?.[key]?.supported !== !row.includes("disabled")) ||
      !summary?.includes("配备 " + count + "/8") || !page.includes("配备 " + count + "/8，仅影响本课程") ||
      !page.includes("store.watchPlugins(COURSE.id, syncPlugins)"))
    bad(id + " 课程、设置、说明页插件清单不一致");
}

// 星图的旧科技青也不能藏在未激活的样式、模板或首屏配色中。
for (const file of ["src/core/skill-map.mjs", "src/core/skill-map-renderer.mjs", "src/pages/section-page.mjs", "src/core/observatory.mjs",
  "styleguide/tokens.css", "styleguide/base.css", "src/core/store.mjs"]) {
  if (/#(?:81e2e3|205866)|rgba?\(\s*(?:129[,\s]+226[,\s]+227|32[,\s]+88[,\s]+102)\b/i.test(fs.readFileSync(path.join(ROOT, file), "utf8"))) {
    bad(file + " 残留旧版天文星盘青色");
  }
}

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

  // 节内横轨已由视口画布替代。检查构建结果中的真实控件、数据与焦点边界。
  const expected = graphNodes.get(p);
  if (expected || h.includes('id="lesson-starmap-stage"')) {
    const hops = [...h.matchAll(/<(?:a|button)[^>]*class="read-hop"([^>]*)>/g)];
    if (!hops.length || hops.some(([, attrs]) => !/data-exit-group="[^"]{1,28}"/.test(attrs)) ||
        h.includes("a.parentElement.previousElementSibling"))
      bad(rel + " 节内出口缺少独立短标签");
    const stage = h.match(/<section id="lesson-starmap-stage"[^>]*>([\s\S]*?)<\/section>/)?.[1] || "";
    const model = h.match(/<script type="application\/json" id="lesson-map-data">([\s\S]*?)<\/script>/)?.[1];
    if ((stage.match(/<canvas\b/g) || []).length !== 1 || !stage.includes('class="lsm-canvas" tabindex="0"') ||
        /lsm-world|read-track|read-chip|read-wires|sm-sky/.test(stage) ||
        (h.match(/id="lesson-blocks"/g) || []).length !== 1 || !h.includes("window.__learnLessonMap = Object.freeze") ||
        !/\.lsm-canvas:focus-visible\{[^}]*outline-offset:-[3-9]px/.test(h) ||
        !/\.lsm-canvas\{[^}]*touch-action:none;[^}]*-webkit-touch-callout:none/.test(h) ||
        !["out", "in", "fit"].every(action => stage.includes('data-lsm="' + action + '"')))
      bad(rel + " 节内单画布、键盘焦点或缩放控件契约失效");
    try {
      const { blocks } = JSON.parse(model);
      if (!expected || !blocks.length || blocks.length !== expected.blocks.length ||
          blocks.some(({ id, title, kind, blockIndices }, i) => {
            const b = expected.blocks[i];
            return id !== b.id || title !== b.title || kind !== b.kind || JSON.stringify(blockIndices) !== JSON.stringify(b.blockIndices);
          })) bad(rel + " 节内节点数据与图谱不一致");
    } catch { bad(rel + " 节内画布数据解析失败"); }
  }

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
let indexed = new Set();
if (!fs.existsSync(searchIdxPath)) {
  bad("缺少离线全站深搜索引 search-index.js");
} else {
  try {
    const target = {};
    new Function("window", fs.readFileSync(searchIdxPath, "utf8"))(target);
    indexed = new Set(target.__LEARN_SEARCH_INDEX.map(e => e.h));
    for (const href of indexed) {
      if (!fs.existsSync(path.join(ROOT, href.split("#")[0]))) bad("深搜链接缺失 " + href);
    }
  }
  catch (e) { bad("search-index.js 语法错误: " + e.message); }
}
for (const course of fs.readdirSync(path.join(ROOT, "courses"))) {
  if (course.startsWith("_")) continue;
  const cdir = path.join(ROOT, "courses", course);
  if (!fs.existsSync(path.join(cdir, "course.json"))) continue;
  extraPages.push(path.join(cdir, "index.html"));
  const glPage = path.join(cdir, "glossary.html");
  const glData = path.join(cdir, "glossary-data.js");
  if ((course === "biol110" || fs.existsSync(path.join(cdir, "glossary-terms.json"))) &&
      !fs.existsSync(glPage)) bad(course + " 未生成词典页");
  if (fs.existsSync(glPage)) {
    extraPages.push(glPage);
    if (!fs.existsSync(glData)) {
      bad(`courses/${course}/glossary.html 缺少离线词典数据 glossary-data.js`);
    } else {
      try {
        const target = {};
        new Function("window", fs.readFileSync(glData, "utf8"))(target);
        const terms = target.__LEARN_GLOSSARY_DATA;
        if (course === "biol110" && terms.length !== 733) bad("BIOL 110 词典应有 733 词");
        if (!/(?:data-)?href="glossary\.html"/.test(fs.readFileSync(path.join(cdir, "index.html"), "utf8")))
          bad(course + " 主页词典入口缺失");
        for (const term of terms) {
          const href = `courses/${course}/glossary.html#term-${term.slug}`;
          if (!indexed.has(href)) bad("词典深搜未收录 " + href);
        }
      }
      catch (e) { bad(`courses/${course}/glossary-data.js 语法错误: ` + e.message); }
    }
  }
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
// 全站前端工艺与防回归静态门禁（自动扫描全目录，未来新插件零配置接入）
//   G1. 悬停零布局抖动：禁止任何 :hover 规则修改 border-width / font-weight
//   G2. 横滑胶囊轨焦点环零裁切：overflow-x:auto 胶囊轨上下 padding 必须 >= 5px
//   G3. 面板显隐动画覆盖：禁止 .X{...display:none} 配 .X.(is-on|is-show|on){display:...} 裸硬切
//   G4. 柔和出版令牌层与关键防回归 + 相似度转场原语存在性
//   G5. Opt-out 全局默认压感与 role="tablist" 滑动胶囊契约
// ══════════════════════════════════════════════════════════
const listDirRel = (dir, ext) =>
  fs.existsSync(path.join(ROOT, dir))
    ? fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith(ext)).map((f) => `${dir}/${f}`)
    : [];
const cssAuditFiles = [
  ...listDirRel("styleguide", ".css"),
  ...listDirRel("src/core", ".mjs"),
  ...listDirRel("src/pages", ".mjs"),
  ...listDirRel("src/plugins", ".mjs"),
];
for (const relF of cssAuditFiles) {
  const fullP = path.join(ROOT, relF);
  if (!fs.existsSync(fullP)) continue;
  const raw = fs.readFileSync(fullP, "utf8");
  // G1: 扫描 :hover { ... } 块内是否改动 border-width / font-weight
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
  // G3: 扫描 .cls{...display:none...} 配对 .cls.(is-on|is-show|on){display:...} 是否缺少 animation/transition
  const hiddenCls = new Set();
  for (const hm of raw.matchAll(/\.([a-z0-9_-]+)\s*\{([^{}]*display\s*:\s*none\b[^{}]*)\}/gi)) {
    if (!/print/.test(hm[2])) hiddenCls.add(hm[1]);
  }
  for (const pm of raw.matchAll(/\.([a-z0-9_-]+)\.(is-on|is-show|on)\s*\{([^{}]+)\}/gi)) {
    const cls = pm[1];
    const st = pm[2];
    const onBody = pm[3];
    if (!hiddenCls.has(cls)) continue;
    if (/\bdisplay\s*:\s*(block|flex|grid|inline-flex)\b/i.test(onBody) && !/animation\s*:|transition\s*:/.test(onBody)) {
      bad(`G3 漏动画面板 (${relF}): .${cls}.${st} 仅硬切 display 而缺少 animation/transition（请改用 .smooth-fold 或 lab-swap-in）`);
    }
  }
  // G5: 扫描所有 role="tablist"（排除横滑滚动条）是否接入 data-slide-group 滑动胶囊
  if (relF.endsWith(".mjs") && !relF.includes("ask.mjs")) {
    for (const tm of raw.matchAll(/<div\b([^>]*\brole="tablist"[^>]*)>/g)) {
      const attrs = tm[1];
      if (/data-drag-scroll|data-slide-group/.test(attrs)) continue;
      bad(`G5 漏滑动指示胶囊 (${relF}): role="tablist" 未接入 data-slide-group`);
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
if (!motionSrc.includes("@view-transition{navigation:auto}") || !motionSrc.includes("--ease-apple") || !motionSrc.includes("el.animate(") || !motionSrc.includes("scale:.972") || !motionSrc.includes("_labHeightAnim") || !motionSrc.includes("__labFocusSmooth")) {
  bad("G4/G5 motion.mjs 缺少 Apple 统一曲线、@view-transition、WAAPI __labSwap 高度补间、Opt-out 压感或 __labFocusSmooth 聚焦防硬跳原语");
}
const earSrcCheck = fs.readFileSync(path.join(ROOT, "src/plugins/edge-ear.mjs"), "utf8");
if (!earSrcCheck.includes("__labFocusSmooth") || /setTimeout\(function\(\)\{\s*(?:ta|eta)\.focus\(\)/.test(earSrcCheck)) {
  bad("G4/G5 edge-ear.mjs 记批注与行内编辑必须走 __labFocusSmooth（禁用裸 .focus() 导致视口外 0ms 瞬跳）");
}
if (!earSrcCheck.includes("ear-popover") || earSrcCheck.includes("ear-drawer-fold")) {
  bad("G4 edge-ear.mjs 工具栏应使用零推挤 .ear-popover，不得回退为推挤式 .ear-drawer-fold");
}
if (!earSrcCheck.includes("--ear-safe-r") || /grid-template-columns\s*:\s*minmax\(0,1fr\)\s+232px/.test(earSrcCheck)) {
  bad("G4/G5 edge-ear.mjs 必须通过 --ear-safe-r 托管全站卡片头右上安全区，且严禁回退为挤压主卡宽度的双列 .edge-grid");
}
if (/\.ear-star-pill\s*\{[^}]*display\s*:\s*none/.test(earSrcCheck)) {
  bad("G3/G4 edge-ear.mjs 的 .ear-star-pill 不得用 display:none 流内硬插导致卡片纵向闪跳");
}
const dgSrcCheck = fs.readFileSync(path.join(ROOT, "src/plugins/diagram.mjs"), "utf8");
const bvSrcCheck = fs.readFileSync(path.join(ROOT, "src/plugins/bio-visuals.mjs"), "utf8");
const pzSrcCheck = fs.readFileSync(path.join(ROOT, "src/core/pan-zoom.mjs"), "utf8");
if (!/\.dg-modal-panel\{[^}]*height:min\(/.test(dgSrcCheck) || !/\.bv-modal-panel\{[^}]*height:min\(/.test(bvSrcCheck)) {
  bad("G4 diagram.mjs / bio-visuals.mjs 全屏放大弹窗必须锁定稳态高度 height:min(...)，防止切节点时上下沿瞬跳");
}
if (!dgSrcCheck.includes("__labPanZoom") || !dgSrcCheck.includes("pz.destroy()") || !bvSrcCheck.includes("__labPanZoom") || !bvSrcCheck.includes("pz.destroy()") || !dgSrcCheck.includes("preventScroll:true") || !bvSrcCheck.includes("preventScroll:true")) {
  bad("G4 diagram.mjs / bio-visuals.mjs 必须共用 __labPanZoom、在 close() 调 pz.destroy() 且归还焦点使用 preventScroll:true");
}
if (bvSrcCheck.includes("function wireDragPan") || !bvSrcCheck.includes("bv-modal-hud")) {
  bad("G4 bio-visuals.mjs 不得残留未解绑的 wireDragPan，且必须将 3D 剖面模式切换拆离到独立 .bv-modal-hud");
}
if (!pzSrcCheck.includes("overflow:hidden") || !pzSrcCheck.includes("touch-action:none") || !pzSrcCheck.includes("is-interacting")) {
  bad("G4 pan-zoom.mjs 缺少 overflow:hidden 零滚动条、touch-action:none 或停稳释放 will-change 防发糊护栏");
}
if (/\.ear-star-pill\s*\{[^}]*border(?:-color)?\s*:\s*(?:1\.5px\s+solid\s+)?var\(--lab-surface\)/.test(earSrcCheck) || /\.ear-star-pill\s*\{[^}]*border-color\s*:\s*var\(--lab-surface\)/.test(presetCss)) {
  bad("G4 柔和出版风 .ear-star-pill 不得再使用 var(--lab-surface) 白边描边");
}
if (!/\.m-composer\s*\{[^}]*border\s*:\s*0/.test(earSrcCheck) || !/\.m-composer\s+textarea\s*\{[^}]*border\s*:\s*0/.test(earSrcCheck)) {
  bad("G4 edge-ear.mjs 批注输入区必须保持单层容器扁平化（.m-composer 与 textarea 均 border:0），杜绝双层/三层套框");
}
if (/\.bv-head\{padding-right:0\}/.test(bvSrcCheck)) {
  bad("G4 bio-visuals.mjs 移动端不得清零 .bv-head padding-right（会与右上 ⋯ 按钮重叠）");
}
const secSrcCheck = fs.readFileSync(path.join(ROOT, "src/pages/section-page.mjs"), "utf8");
if (secSrcCheck.includes("view-transition-name:vt-")) {
  bad("G4 section-page.mjs 不得对异形面包屑/H1 挂跨页拉伸 view-transition-name");
}
const setSrc = fs.readFileSync(path.join(ROOT, "src/pages/settings-page.mjs"), "utf8");
if (!setSrc.includes("--st-b-line:")) {
  bad("G4 settings-page.mjs 新粗野风格样卡缺少 --st-b-line 独立墨线隔离");
}
const searchSrc = fs.readFileSync(path.join(ROOT, "src/core/search.mjs"), "utf8");
if (!searchSrc.includes("window.__learnJumpToAnchor") || searchSrc.includes("__labScrollTo(el)") || /scrollIntoView\(\{behavior:/.test(searchSrc)) {
  bad("G4/G5 search.mjs 必须通过 __learnJumpToAnchor 计算像素 targetY 调用 __labScrollTo（严禁传 DOM 元素或平滑 scrollIntoView）");
}
if (!searchSrc.includes('addEventListener("DOMContentLoaded",runInitialHash')) {
  bad("G4 search.mjs 首次加载锚点自动展开必须等待 DOMContentLoaded（避免早于 open-narrative / diagram / bio-visuals 注册监听）");
}
const glPageSrc = fs.readFileSync(path.join(ROOT, "src/pages/glossary-page.mjs"), "utf8");
if (!glPageSrc.includes("learn.glossary.state.")) {
  bad("G4 glossary-page.mjs 缺少 sessionStorage 返回态恢复，跨页查看正文回退会丢失筛选与滚动位置");
}
const baseCssSrc = fs.readFileSync(path.join(ROOT, "styleguide/base.css"), "utf8");
if (!baseCssSrc.includes("-webkit-tap-highlight-color:transparent")) {
  bad("G4 styleguide/base.css 缺少全局 -webkit-tap-highlight-color:transparent（会导致安卓端点击按钮闪青蓝背景）");
}
const onSrcCheck = fs.readFileSync(path.join(ROOT, "src/plugins/open-narrative.mjs"), "utf8");
if (/\.gl-fold\.is-ping\{[^}]*--cf-bg\s*:\s*var\(--accent-soft\)/.test(onSrcCheck)) {
  bad("G4 open-narrative.mjs .gl-fold.is-ping 禁止将展开框底色染成 --accent-soft 选中蓝");
}
if (/\.dg-detail\.is-search-hit[\s\S]{0,120}0 0 0 6px/.test(searchSrc)) {
  bad("G4 search.mjs .dg-detail.is-search-hit 必须使用 inset 内描边，禁止外扩阴影被 .smooth-fold-in 裁切漏底");
}



console.log("");
if (fail) {
  console.log("✘ " + fail + " 处交互层问题");
  process.exitCode = 1;
} else {
  console.log("✔ 交互层 " + pages.length + " 节学案 + " + extraPages.length + " 个主站页 + 追问页 " + askPages.length + " 页全部通过");
}
