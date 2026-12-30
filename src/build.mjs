/**
 * Learn · 全站构建器（模块化编排层）
 *
 * courses/<id>/course.json + <ch>/<sec>/content.json → 全部静态 HTML
 *
 * 用法：
 *   node src/build.mjs            构建全部
 *   node src/build.mjs math105    只构建某一门课
 *
 * 产物：
 *   /index.html                              首页
 *   /settings.html                           统一设置中心
 *   /plugin-guide.html                       插件分类与注意事项
 *   /courses/<id>/<ch>/<sec>/index.html      每节学案（自动挂载 L1/L2 插件）
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMathRenderer } from "./core/render-math.mjs";
import { EYE_PALETTES } from "./core/store.mjs";
import { layoutBothModes } from "./core/graph-layout.mjs";
import { validateGraph, verifyCourseGraph } from "./verify-graph.mjs";
import { loadPrivateCourseFromHub, validateOpenNarrativeLesson } from "./mcp/curated-adapter.mjs";
import { resolveHubRoot } from "./mcp/hub-core.mjs";
import { MOTION_CSS, MOTION_JS } from "./core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "./core/theme.mjs";
import { siteTopbar } from "./core/chrome.mjs";
import { renderSectionPage, renderPlaceholderPage } from "./pages/section-page.mjs";
import { buildHomePage } from "./pages/home-page.mjs";
import { buildCoursePage } from "./pages/course-page.mjs";
import { buildSettingsPage } from "./pages/settings-page.mjs";
import { buildPluginGuidePage } from "./pages/plugin-guide-page.mjs";
import { buildReviewPage } from "./pages/review-page.mjs";
import { buildCourseGlossaryPage } from "./pages/glossary-page.mjs";
import { buildExamArenaPage } from "./plugins/exam-arena.mjs";
import { glossHash, aggregateCourseGlossary, collectGlossarySource, glossaryRecord, isCoreVocab, resolveTermAnchor, slugifyTerm } from "./core/vocab-utils.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SG = path.join(ROOT, "styleguide");

function parseCliArgs(argv) {
  let only = null;
  let includePrivate = false;
  let outDir = "";
  let hubDir = "";
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--include-private") {
      includePrivate = true;
    } else if (a === "--out-dir" && argv[i + 1]) {
      outDir = argv[++i];
    } else if (a.startsWith("--out-dir=")) {
      outDir = a.slice("--out-dir=".length);
    } else if (a === "--hub" && argv[i + 1]) {
      hubDir = argv[++i];
    } else if (a.startsWith("--hub=")) {
      hubDir = a.slice("--hub=".length);
    } else if (!a.startsWith("-") && !only) {
      only = a;
    }
  }
  if (includePrivate && !outDir) {
    outDir = "_local_private";
  }
  const outRoot = outDir ? path.resolve(ROOT, outDir) : ROOT;
  if (includePrivate && outRoot === ROOT) {
    throw new Error("禁止在 --include-private 模式下直接覆盖仓库根目录，请指定独立的 --out-dir（例如 _local_private）");
  }
  return { only, includePrivate, outRoot, hubDir };
}

const { only: ONLY, includePrivate: INCLUDE_PRIVATE, outRoot: OUT_ROOT, hubDir: HUB_ARG } = parseCliArgs(process.argv.slice(2));
const ISOLATED_OUT = OUT_ROOT !== ROOT;

function copyDirRecursive(src, dst, filterFn = null) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (filterFn && !filterFn(srcPath, entry)) continue;
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, dstPath, filterFn);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

if (ISOLATED_OUT && INCLUDE_PRIVATE) {
  fs.rmSync(OUT_ROOT, { recursive: true, force: true });
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  copyDirRecursive(SG, path.join(OUT_ROOT, "styleguide"), (_, entry) => entry.name !== "page-settings.json");
}

// ── 样式分层 + 内联字体（含全站双风格预设引擎 style-presets.css） ──
const BASE_CSS = ["tokens.css", "base.css", "components.css", "controls.css", "style-presets.css"]
  .map((f) => fs.readFileSync(path.join(SG, f), "utf8"))
  .join("\n");

const KATEX_INLINE = path.join(SG, "katex-inline.css");
const KATEX_CSS = fs.existsSync(KATEX_INLINE)
  ? fs.readFileSync(KATEX_INLINE, "utf8")
  : fs.readFileSync(path.join(SG, "katex.css"), "utf8");

// ── 页面自检探针 ──
const OVERFLOW_PROBE = `<script>
document.addEventListener("DOMContentLoaded",function(){
  window.__overflowX=[];
  var els=document.querySelectorAll(".fx,.fxblock,.tablewrap,.wall-fx,.buster-fx");
  for(var i=0;i<els.length;i++){
    var e=els[i];
    var inner=e.querySelector(".katex");
    var need=inner?inner.scrollWidth:e.scrollWidth;
    var have=e.clientWidth;
    if(need-have>2){
      e.setAttribute("data-overflow-x",need-have);
      window.__overflowX.push({cls:e.className,over:need-have,have:have,tex:(e.textContent||"").trim().slice(0,40)});
    }
  }
});
</script>`;

const OVERFLOW_FIT = `<script>
document.addEventListener("DOMContentLoaded",function(){
  var els=document.querySelectorAll(".fx,.fxblock");
  for(var i=0;i<els.length;i++){
    var e=els[i];
    var inner=e.querySelector(".katex");
    if(!inner) continue;
    var need=inner.scrollWidth, have=e.clientWidth;
    if(need-have<=2) continue;
    var k=have/need;
    if(k>=0.88){
      inner.style.zoom=k.toFixed(3);
      e.setAttribute("data-scaled",Math.round(k*100));
    }
  }
});
</script>`;

const DOC_OVERFLOW = `<script>
document.addEventListener("DOMContentLoaded",function(){
  var d=document.documentElement.scrollWidth-window.innerWidth;
  if(d>1)document.body.setAttribute("data-doc-overflow",d);
});
</script>`;

const PROBES_HTML = [OVERFLOW_PROBE, OVERFLOW_FIT, DOC_OVERFLOW].join("\n");

// ── 追问会话索引（扫描 ask/*.json） ──
const ASK_DIR = path.join(ROOT, "ask");
const ASK_INDEX = new Map();
const ASK_BY_SECTION = new Map();
if (fs.existsSync(ASK_DIR)) {
  for (const f of fs.readdirSync(ASK_DIR)) {
    if (!f.endsWith(".json")) continue;
    let d;
    try {
      d = JSON.parse(fs.readFileSync(path.join(ASK_DIR, f), "utf8"));
    } catch (e) {
      continue;
    }
    const a = d.anchor || {};
    if (!a.course || !a.chapter || !a.section) continue;
    const slug = f.replace(/\.json$/, "");
    const sessions = Array.isArray(d.sessions) && d.sessions.length ? d.sessions : [{ title: d.title || slug }];
    const key = `${a.course}/${a.chapter}/${a.section}#${a.block == null ? "" : a.block}`;
    if (!ASK_INDEX.has(key)) ASK_INDEX.set(key, []);
    ASK_INDEX.get(key).push({
      slug,
      href: `ask/${slug}.html`,
      count: sessions.length,
      titles: sessions.map((s, i) => s.title || `会话 ${i + 1}`),
    });
    const secKey = `${a.course}/${a.chapter}/${a.section}`;
    if (!ASK_BY_SECTION.has(secKey)) ASK_BY_SECTION.set(secKey, []);
    ASK_BY_SECTION.get(secKey).push({ slug, href: `ask/${slug}.html`, data: d });
  }
}
const askFor = (courseId, chId, secId, blockIdx) =>
  ASK_INDEX.get(`${courseId}/${chId}/${secId}#${blockIdx}`) || [];
const asksForSection = (courseId, chId, secId) =>
  ASK_BY_SECTION.get(`${courseId}/${chId}/${secId}`) || [];

// ── 主流程 ──
const math = createMathRenderer();
const coursesDir = path.join(ROOT, "courses");
const outCoursesDir = path.join(OUT_ROOT, "courses");
const courseIds = fs.readdirSync(coursesDir).filter((d) => {
  if (d.startsWith("_")) return false;
  if (ONLY && d !== ONLY) return false;
  return fs.existsSync(path.join(coursesDir, d, "course.json"));
});

const courses = [];
const virtualCourses = new Map();
const flat = [];
let built = 0;
let placeholders = 0;

for (const cid of courseIds) {
  const course = JSON.parse(fs.readFileSync(path.join(coursesDir, cid, "course.json"), "utf8"));
  // 公开构建硬过滤任何非公开课程，防止误放进 courses/ 的私有课程进入公开产物。
  if (!INCLUDE_PRIVATE && course.visibility && course.visibility !== "public") {
    continue;
  }
  courses.push(course);
}

if (INCLUDE_PRIVATE && (!ONLY || ONLY === "learn-with-ai")) {
  const resolvedHub = resolveHubRoot({ hubDir: HUB_ARG });
  const synthetic = loadPrivateCourseFromHub(resolvedHub);
  if (synthetic) {
    for (const node of synthetic.graph.nodes) {
      const errors = validateOpenNarrativeLesson(node.id, synthetic.contentsMap.get(node.id), node.nodeId);
      if (errors.length) throw new Error(errors.join("\n"));
    }
    courses.push(synthetic.course);
    virtualCourses.set(synthetic.course.id, synthetic);
  } else {
    console.warn(`⚠ 未在本地黑板发现可构建概念（${resolvedHub}），跳过 Learn with AI`);
  }
}

for (const course of courses) {
  for (const ch of course.chapters) {
    ch.sections.forEach((sec) => {
      flat.push({
        courseId: course.id,
        course,
        chapter: ch,
        section: sec,
        href: `courses/${course.id}/${ch.id}/${sec.id}/index.html`,
        hasContent: false,
      });
    });
  }
}

// 两端都在本次构建的发布清单中才生成入口。用站内相对路径兼容 file: 和 Pages 子目录。
const publishedById = new Map(flat.filter(r => r.section.status === "published").map(r =>
  [`${r.courseId}/${r.chapter.id}/${r.section.id}`, r]));
const bridgeFile = path.join(coursesDir, "bridges.json");
const bridgeIndex = new Map();
if (fs.existsSync(bridgeFile)) {
  const { bridges } = JSON.parse(fs.readFileSync(bridgeFile, "utf8").replace(/^\uFEFF/, ""));
  for (const bridge of bridges) {
    for (const [localId, targetId] of [[bridge.from, bridge.to], [bridge.to, bridge.from]]) {
      const local = publishedById.get(localId), target = publishedById.get(targetId);
      if (!local || !target) continue;
      if (!bridgeIndex.has(localId)) bridgeIndex.set(localId, []);
      bridgeIndex.get(localId).push({
        ...bridge, localId, targetCourseId: target.courseId,
        targetCourseTitle: target.course.code || target.course.title,
        targetShortTitle: target.section.id + " " + target.section.title,
        targetHref: path.posix.relative(path.posix.dirname(local.href), target.href),
      });
    }
  }
}

const examByCourse = new Map();
const searchIndex = [];
const practiceBank = [];
const memoryBank = [];
const courseCapabilities = [];
const coursePages = [];
let examCount = 0;

// 只检查顺读正文的最终标记。未命中插入点的插件、未知模型预设和打印副本不计入覆盖。
function lessonCapabilities(page, lesson, graph) {
  const start = page.indexOf('<div id="lesson-blocks">');
  const end = page.indexOf(graph ? '<div class="read-step">' : '<section class="mv-pane"', start);
  const body = start < 0 ? "" : page.slice(start, end < 0 ? page.indexOf("</main>", start) : end);
  // section-page 的核心公式是 .card / .xa-theorem 内标题之后的 .fx.xa-eq。
  // 关闭的例题解答、控件中的加粗文本不属于顺读可遮目标。
  const reading = body.replace(/<(details|button)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  return {
    anatomy: body.includes('data-plugin-slot="anatomy"'),
    figure: body.includes('data-plugin-slot="figure"'),
    scaffold: body.includes('data-scaf="'),
    redsheet: /<strong\b|class="fx xa-eq"/.test(reading),
    scratch: body.includes('class="scratch-wrap"') && body.includes("data-scratch-toggle="),
    ask: lesson.sectionAsks.length > 0,
    crossbridge: !!graph?.crossBridges.length,
  };
}

function summarizeCapabilities(course, code, slots, exams, scratchExams) {
  const coverage = (id, description, missing) => {
    const count = slots.filter(row => row[id]).length;
    return { supported: count > 0, count, note: count ? `${count} 节${description}` : missing };
  };
  const sprint = exams.filter(ex => ex.sprintCount > 0);
  const questions = sprint.reduce((total, ex) => total + ex.sprintCount, 0);
  const scratchLessons = slots.filter(row => row.scratch).length;
  const review = practiceBank.some(q => q.courseId === course.id);
  const hosts = [
    scratchLessons && `${scratchLessons} 节学案`,
    scratchExams && `${scratchExams} 套考卷`,
    review && "复盘有题时可用",
  ].filter(Boolean);
  return {
    courseId: course.id, code, title: course.title, href: `courses/${course.id}/index.html`,
    plugins: {
      anatomy: coverage("anatomy", "含公式解剖或 LIATE 练习", "暂无公式拆解或 LIATE 练习"),
      figure: coverage("figure", "含交互模型", "暂无可调参数的交互模型"),
      scaffold: coverage("scaffold", "含例题解析", "学案中暂无例题"),
      redsheet: coverage("redsheet", "可遮盖重点", "暂无可遮盖的重点"),
      // count 优先按节，只有试卷时按卷，复盘动态可用性在说明中单列。
      scratch: { supported: hosts.length > 0, count: scratchLessons || scratchExams, note: hosts.join("、") || "暂无手写练习" },
      ask: coverage("ask", "有追问记录", "暂无与学案关联的追问记录"),
      triage: { supported: sprint.length > 0, count: sprint.length, note: questions ? `${sprint.length} 套考卷 ${questions} 道判型题` : "暂无限时判型题" },
      crossbridge: coverage("crossbridge", "可跨课跳转", "暂无两端均已发布的知识桥"),
    },
  };
}

const cleanSnippet = (s, max = 96) =>
  String(s || "")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/<\/?(?:br|b|i|em|strong|span|code|pre|div|p|ul|ol|li|a|mark|small|sub|sup|svg|path|circle|rect|text|g|defs|marker|line|polyline|polygon)\b[^>]*>/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

// 只投影已生成的实际题键与卡键。章节号、标题和题目的 sec 提示都不能代替证据归属。
function projectCourseGraph(cDir, course, lessons, examRecords, inMemoryGraph = null) {
  const file = path.join(cDir, "graph.json");
  if (!inMemoryGraph && !fs.existsSync(file)) return { graphData: null, lessonGraphMap: null };
  const contents = new Map(lessons.map(({ lessonId, content }) => [lessonId, content]));
  const exams = new Map(examRecords.map(({ examId, examData }) => [examId, examData]));
  let graphJson;
  if (inMemoryGraph) {
    const shortContents = new Map(
      lessons.map(({ chapter, section, content }) => [`${chapter.id}/${section.id}`, content])
    );
    const errors = validateGraph(inMemoryGraph, { course, contents: shortContents, exams }, `${course.id}/graph.json`);
    if (errors.length) throw new Error(errors.join("\n"));
    graphJson = inMemoryGraph;
  } else {
    const errors = verifyCourseGraph(cDir, course, contents, exams);
    if (errors.length) throw new Error(errors.join("\n"));
    graphJson = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  }
  const { schemaVersion, courseId, title } = graphJson;
  const layouts = layoutBothModes(graphJson);
  const { groups, nodes, edges, exams: markers, width, height } = layouts.week;
  const courseBridges = [];
  const examKeys = new Map();
  const evidenceByLesson = new Map(lessons.map(({ lessonId }) => [lessonId, { drillKeys: [], memoryKeys: [] }]));
  for (const { key, courseId: cid, kind, lessonId } of practiceBank) {
    if (cid !== courseId) continue;
    if (kind === "drill") {
      evidenceByLesson.get(lessonId).drillKeys.push(key);
      continue;
    }
    const qId = key.slice(key.indexOf("::") + 2);
    examKeys.set(qId, examKeys.has(qId) ? null : key);
  }
  for (const { key, courseId: cid, legacyOnly } of memoryBank) {
    if (cid !== courseId || legacyOnly) continue;
    const lessonId = key.slice(0, key.indexOf("::"));
    evidenceByLesson.get(lessonId).memoryKeys.push(key);
  }

  const lessonGraphMap = new Map();
  const projected = nodes.map((node) => {
    const { id, nodeId, chapterId, secId, shortTitle, summary, kind, examScope = [], subtitle, groupId, x, y, w, h } = node;
    const lessonId = id; // verifyCourseGraph 已校验 courseId/chapterId/secId 完整地址
    const blocks = (node.blocks || []).map(({ id, title, blockIndices, kind }) => ({ id, title, blockIndices, kind }));
    const base = {
      id, nodeId, storageKey: `${courseId}::node-${nodeId}`, secId, chapterId, shortTitle, summary, kind, tags: node.tags || [], examScope, blocks,
    };
    const published = kind === "lesson" || kind === "lab";
    if (published) {
      const crossBridges = bridgeIndex.get(lessonId) || [];
      for (const bridge of crossBridges) {
        courseBridges.push({ ...bridge, targetHref: path.posix.join(chapterId, secId, bridge.targetHref) });
      }
      lessonGraphMap.set(lessonId, {
        crossBridges,
        courseId, ...base, courseMapHref: "../../index.html", prereqs: [], nextHops: [],
      });
    }
    const { drillKeys = [], memoryKeys = [] } = evidenceByLesson.get(lessonId) || {};
    const examRefs = (node.evidence?.examRefs || []).map((ref) => {
      const key = examKeys.get(ref);
      if (!key) throw new Error(`${file} ${id}.evidence.examRefs: 题号 ${ref} 不存在或对应多场考试`);
      return key;
    });
    const ledgerKeys = [...drillKeys, ...examRefs];
    if (published) lessonGraphMap.get(lessonId).ledgerKeys = ledgerKeys;
    return {
      ...base, subtitle, groupId, x, y, w, h, lessonId,
      href: published ? `${chapterId}/${secId}/index.html` : undefined,
      blockIndices: blocks.flatMap(b => b.blockIndices),
      evidence: {
        ledgerKeys, memoryKeys,
        requiredKeys: node.evidence?.requiredDrill ? drillKeys : [], examRefs,
      },
    };
  });

  // 学案仅携带与本节直接相连的已发布入口；保留每条边的方向、类型和标签。
  function hop({ id, nodeId, secId, shortTitle, chapterId, kind }, edge) {
    return { id, nodeId, secId, shortTitle, kind, href: `../../${chapterId}/${secId}/index.html`, edgeLabel: edge.label, edgeType: edge.type };
  }
  for (const edge of edges) {
    const from = lessonGraphMap.get(edge.from), to = lessonGraphMap.get(edge.to);
    if (!from || !to) continue;
    to.prereqs.push(hop(from, edge));
    from.nextHops.push({ ...hop(to, edge), sameChapter: from.chapterId === to.chapterId });
  }
  // 两个布局只携带几何，防止源 evidence 覆盖精确的题键和卡键。
  for (const layout of Object.values(layouts)) {
    layout.nodes = layout.nodes.map(({ id, x, y, w, h, ports }) => ({ id, x, y, w, h, ports }));
  }
  const graphData = { layouts, schemaVersion, courseId, title, groups, nodes: projected, edges, exams: markers, width, height };
  return { graphData, lessonGraphMap, courseBridges };
}

for (const course of courses) {
  const courseCode = String(course.code || course.id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2");
  searchIndex.push({
    t: `${courseCode} ${course.title}（课程主页）`,
    sub: course.titleEn || "",
    kw: course.textbook || "",
    c: courseCode,
    k: "课程",
    cat: "section",
    h: `courses/${course.id}/index.html`,
  });
  /* 学案侧边目录与课程页共用考卷元数据。 */
  const syntheticCourse = virtualCourses.get(course.id) || null;
  const cDir = path.join(coursesDir, course.id);
  const outCDir = path.join(outCoursesDir, course.id);
  fs.mkdirSync(outCDir, { recursive: true });
  if (ISOLATED_OUT && !syntheticCourse) {
    const srcAssets = path.join(cDir, "assets");
    if (fs.existsSync(srcAssets)) {
      copyDirRecursive(srcAssets, path.join(outCDir, "assets"));
    }
  }
  const lastChapterId = course.chapters[course.chapters.length - 1]?.id || "";
  const examRank = (f) => (/final/i.test(f) ? 1 : 0);
  const examFiles = !syntheticCourse && fs.existsSync(cDir)
    ? fs
        .readdirSync(cDir)
        .filter((f) => /^exam-.*\.json$/i.test(f))
        .sort((a, b) => examRank(a) - examRank(b) || a.localeCompare(b))
    : [];
  const examRecords = examFiles.map((ef) => {
    const outName = ef.replace(/\.json$/i, ".html");
    const examData = JSON.parse(fs.readFileSync(path.join(cDir, ef), "utf8"));
    const gradedCount = Array.isArray(examData.graded) ? examData.graded.length : 0;
    const codingCount = Array.isArray(examData.coding) ? examData.coding.length : 0;
    const sprintCount = Array.isArray(examData.sprint) ? examData.sprint.length : 0;
    const examId = examData.id || outName.replace(/^exam-|\.html$/gi, "");
    const afterChapter =
      examData.afterChapter && course.chapters.some((c) => c.id === examData.afterChapter)
        ? examData.afterChapter
        : lastChapterId;
    return {
      ef,
      outName,
      examId,
      examData,
      meta: {
        id: examId,
        file: outName,
        href: `courses/${course.id}/${outName}`,
        title: examData.title || "考前冲刺中心",
        shortTitle: examData.shortTitle || examData.title || "考前冲刺",
        afterChapter,
        sprintSec: Number(examData.sprintSec || 5),
        sprintCount,
        hasGraded: gradedCount > 0,
        gradedCount,
        hasCoding: codingCount > 0,
        codingCount,
      },
    };
  });
  const examsList = examRecords.map((r) => r.meta);
  let scratchExams = 0;
  const lessons = [];
  const pendingPlaceholders = [];
  let builtCourseGlossary = null;
  const courseRawVocab = [];
  const glossCards = new Map();
  const courseFlat = course.chapters.flatMap(ch => ch.sections.map(({ id }) => ({
    id, href: `courses/${course.id}/${ch.id}/${id}/index.html`,
  })));
  let sectionIndex = 0;

  for (const ch of course.chapters) {
    ch.sections.forEach((sec) => {
      const lessonId = `${course.id}/${ch.id}/${sec.id}`;
      const srcDir = path.join(coursesDir, course.id, ch.id, sec.id);
      const outDir = path.join(outCoursesDir, course.id, ch.id, sec.id);
      const cPath = path.join(srcDir, "content.json");
      const prev = courseFlat[sectionIndex - 1] ?? null;
      const next = courseFlat[sectionIndex + 1] ?? null;
      sectionIndex++;
      const sectionAsks = asksForSection(course.id, ch.id, sec.id);

      fs.mkdirSync(outDir, { recursive: true });
      if (ISOLATED_OUT && !syntheticCourse) {
        const srcAskDir = path.join(srcDir, "ask");
        if (fs.existsSync(srcAskDir)) {
          copyDirRecursive(srcAskDir, path.join(outDir, "ask"));
        }
      }

      const content = syntheticCourse
        ? syntheticCourse.contentsMap.get(lessonId) || null
        : fs.existsSync(cPath)
          ? JSON.parse(fs.readFileSync(cPath, "utf8"))
          : null;

      if (content) {
        math.auditText(course, ch, sec, content);
        const kwParts = [
          content.meta?.dek || "",
          content.formulaAnatomy?.heading || "",
          content.livingFigure?.label || "",
          content.livingFigure?.title || "",
          ...(content.blocks || []).flatMap((b) => [b.label || "", b.title || ""]),
          ...sectionAsks.map((a) => a.data?.title || ""),
        ];
        const kw = [...new Set(kwParts.map((x) => String(x).replace(/\$[^$]*\$/g, " ").trim()).filter(Boolean))].join(" ");

        const secHref = `courses/${course.id}/${ch.id}/${sec.id}/index.html`;
        searchIndex.push({
          t: `§${sec.id} ${sec.title}`,
          sub: `${ch.title} ${sec.titleEn || ""}`,
          kw: cleanSnippet(kw, 240),
          c: courseCode,
          k: "学案",
          cat: "section",
          h: secHref,
        });

        let dBlkIdx = 0;
        let mCardIdx = 0;
        const memoryPrefix = `${course.id}/${ch.id}/${sec.id}::`;
        // 其他课程的既有顺序键保持不变。BIOL 110 与 Learn with AI 启用基于内容身份的稳定键。
        const cardKey = (kind, id, explicitKey = "") => {
          if (explicitKey) return `${memoryPrefix}${explicitKey}`;
          if (course.id === "learn-with-ai") return `${memoryPrefix}${kind}-${id}`;
          if (course.id === "biol110" || (course.id === "math105" && kind === "gloss")) {
            return `${memoryPrefix}${kind}-${id}`;
          }
          return `${memoryPrefix}mem-${++mCardIdx}`;
        };
        if (Array.isArray(content.memory)) {
          content.memory.forEach((mc) => {
            if (!mc || typeof mc.prompt !== "string" || mc.prompt.trim().length < 6) return;
            const bRefIdx = Number.isInteger(mc.blockIndex) ? mc.blockIndex : 0;
            memoryBank.push({
              key: cardKey("concept", mc.id || slugifyTerm(mc.prompt), mc.key || ""),
              courseId: course.id,
              courseTitle: course.title,
              secId: sec.id,
              label: cleanSnippet(mc.tag || "核心概念", 28),
              titleHtml: math.rich(mc.prompt.trim()),
              formulaHtml: mc.latex ? math.K(mc.latex, true) : "",
              bodyHtml: mc.answer ? math.rich(mc.answer) : "",
              warnHtml: mc.warn ? math.rich(mc.warn) : "",
              href: `${secHref}#card-${bRefIdx}`,
            });
          });
        }
        (content.blocks || []).forEach((b, bIdx) => {
          const cardHref = `${secHref}#card-${bIdx}`;
          /* 单一真相源记忆接口：通道 1 — 任意块显式声明 memory.prompt */
          if (b.memory && typeof b.memory.prompt === "string" && b.memory.prompt.trim().length >= 6) {
            const fHtml = [b.latex ? math.K(b.latex, true) : "", b.latex2 ? math.K(b.latex2, true) : ""].filter(Boolean).join("");
            const bodyParts = [
              b.memory.answer ? math.rich(b.memory.answer) : "",
              !b.memory.answer && b.text ? math.rich(b.text) : "",
            ].filter(Boolean).join("");
            memoryBank.push({
              key: cardKey("prompt", slugifyTerm(b.memory.prompt), b.memory.key || ""),
              courseId: course.id,
              courseTitle: course.title,
              secId: sec.id,
              label: cleanSnippet(b.memory.tag || b.label || "定理与必背前提", 28),
              titleHtml: math.rich(b.memory.prompt.trim()),
              formulaHtml: fHtml,
              bodyHtml: bodyParts,
              warnHtml: b.memory.warn ? math.rich(b.memory.warn) : (b.warn ? math.rich(b.warn) : ""),
              href: cardHref,
            });
          }
          /* 单一真相源记忆接口：通道 2 — 专类术语块 type: "glossary" */
          if (b.type === "glossary" && Array.isArray(b.items)) {
            b.items.forEach((it) => {
              if (!it || !it.term || !it.def) return;
              memoryBank.push({
                key: cardKey("term", slugifyTerm(it.term)),
                termSlug: slugifyTerm(it.term),
                courseId: course.id,
                courseTitle: course.title,
                secId: sec.id,
                label: cleanSnippet(b.label || "核心术语与定义", 28),
                titleHtml: math.rich(it.prompt || `术语「${it.term}」的准确定义与适用前提是什么？`),
                formulaHtml: it.latex ? math.K(it.latex, true) : "",
                bodyHtml: math.rich(it.def),
                warnHtml: it.warn ? math.rich(it.warn) : "",
                href: cardHref,
              });
              searchIndex.push({
                t: cleanSnippet(it.term, 72),
                sub: `${course.title} §${sec.id} ${sec.title}`,
                kw: cleanSnippet(it.def, 120),
                c: courseCode,
                k: "术语",
                cat: "concept",
                h: cardHref,
              });
            });
          }
          if (b.type === "narrative" && Array.isArray(b.paragraphs)) {
            const nTitle = cleanSnippet(b.title || b.label || "", 72);
            if (nTitle) {
              searchIndex.push({
                t: nTitle,
                sub: `${course.title} §${sec.id} ${sec.title}`,
                kw: cleanSnippet(b.paragraphs.map((p) => p.text || "").join(" "), 140),
                c: courseCode,
                k: "精讲",
                cat: "concept",
                h: cardHref,
              });
            }
            b.paragraphs.forEach((p, pi) => {
              (p.glosses || []).forEach((g) => {
                if (!g || !g.label || !g.body) return;
                const isExtra = g.scope === "extra";
                if (!isExtra) {
                  memoryBank.push({
                    key: cardKey("gloss", g.key),
                    courseId: course.id,
                    courseTitle: course.title,
                    secId: sec.id,
                    label: "关键术语与概念",
                    titleHtml: math.rich(g.prompt || `解释「${g.label}」的核心含义与适用前提`),
                    formulaHtml: "",
                    bodyHtml: math.rich(g.body),
                    warnHtml: g.warn ? math.rich(g.warn) : "",
                    href: cardHref,
                  });
                  glossCards.set(`${ch.id}/${sec.id}/index.html${glossHash(bIdx, pi, g.key)}`, memoryBank.at(-1));
                }
                searchIndex.push({
                  t: cleanSnippet(g.label, 72),
                  sub: `${course.title} §${sec.id} ${sec.title}`,
                  kw: cleanSnippet(g.body, 120),
                  c: courseCode,
                  k: isExtra ? "了解" : "术语",
                  cat: "concept",
                  h: cardHref,
                });
              });
            });
          } else if (b.type === "redPen" && Array.isArray(b.lines)) {
            b.lines.forEach((ln) => {
              if (!ln || !ln.bug) return;
              searchIndex.push({
                t: cleanSnippet(ln.bug.prompt || ln.code, 72),
                sub: `${course.title} §${sec.id} 批改找错`,
                kw: cleanSnippet((ln.bug.fix || "") + " " + (ln.bug.note || ""), 130),
                c: courseCode,
                k: "避坑",
                cat: "pit",
                h: cardHref,
              });
            });
          } else if (b.type === "bioOutput") {
            const biology = course.id === "biol110";
            const termLabel = biology ? "生物核心术语精讲" : "核心工程英语术语";
            const termPrompt = word => biology
              ? `术语「${word}」的准确定义与考场要点是什么？`
              : `工程术语「${word}」的准确含义与适用场景是什么？`;
            const title = cleanSnippet(b.title || b.label || "术语精讲与全英表达训练", 72);
            searchIndex.push({
              t: title,
              sub: `${course.title} §${sec.id} ${sec.title}`,
              kw: cleanSnippet([...(b.vocab || []).map((v) => v.en), ...(b.chunks || []).map((c) => c.en)].join(" "), 160),
              c: courseCode,
              k: "表达",
              cat: "concept",
              h: cardHref,
            });
            (b.vocab || []).forEach((v) => {
              if (!v || !v.en) return;
              const anc = resolveTermAnchor(v, content.blocks || []);
              const anchorHash = anc && anc.hash ? anc.hash : "";
              courseRawVocab.push(glossaryRecord(v, ch, sec, anc));
              if (!isCoreVocab(v) || !v.def) return;
              memoryBank.push({
                key: cardKey("term", slugifyTerm(v.en)),
                termSlug: slugifyTerm(v.en),
                courseId: course.id,
                courseTitle: course.title,
                secId: sec.id,
                label: termLabel,
                titleHtml: math.rich(termPrompt(v.en + (v.zh ? `（${v.zh}）` : ""))),
                formulaHtml: "",
                bodyHtml: math.rich(v.def),
                warnHtml: v.warn ? math.rich(v.warn) : "",
                href: anchorHash ? `${secHref}${anchorHash}` : cardHref,
              });
            });
            // 拆词前的多概念题保留原题面和独立进度，答案复用当前各词释义。
            for (const group of b.legacyTermGroups || []) {
              const members = group.terms.map((en) => {
                const member = b.vocab.find((v) => v.en === en);
                if (!member?.def) throw new Error(`${cPath}: 旧复盘题缺少释义 ${en}`);
                return member;
              });
              const anchor = resolveTermAnchor(members[0], content.blocks);
              memoryBank.push({
                key: cardKey("term", slugifyTerm(group.en)),
                termSlug: slugifyTerm(group.en),
                legacyOnly: true,
                courseId: course.id,
                courseTitle: course.title,
                secId: sec.id,
                label: termLabel,
                titleHtml: math.rich(termPrompt(`${group.en}（${group.zh}）`)),
                formulaHtml: "",
                bodyHtml: members.map((v) => math.rich(`**${v.en}** · ${v.def}`)).join("<br>"),
                warnHtml: "",
                href: anchor?.hash ? secHref + anchor.hash : cardHref,
              });
            }
            (b.chunks || []).slice(0, 6).forEach((ck) => {
              if (!ck || !ck.en || !ck.zh) return;
              memoryBank.push({
                key: cardKey("chunk", slugifyTerm(ck.en)),
                courseId: course.id,
                courseTitle: course.title,
                secId: sec.id,
                label: biology ? "英文生物学术词块" : "工程英语高频词块",
                titleHtml: math.rich(biology ? `用英文生物表达写出：${ck.zh}` : `用英文工程表达写出：${ck.zh}`),
                formulaHtml: "",
                bodyHtml: math.rich(`**${ck.en}**` + (ck.ex ? `：${ck.ex}` : "") + (ck.exZh ? `（${ck.exZh}）` : "")),
                warnHtml: "",
                href: cardHref,
              });
            });
          } else if (b.type === "formula" || b.type === "steps" || b.type === "table" || b.type === "recap" || b.type === "code" || b.type === "trace" || b.type === "diagram" || b.type === "codeDissect" || b.type === "premiseTest" || b.type === "proofSteps" || b.type === "labControl" || b.type === "bioVisual") {
            const title = cleanSnippet(b.title || b.label || "", 72);
            if (title) {
              const kindMap = { formula: "公式", table: "对照表", recap: "速记", steps: "步骤", code: "代码", trace: "推演", diagram: "结构图", labControl: "实验", bioVisual: "图解" };
              searchIndex.push({
                t: title,
                sub: `${course.title} §${sec.id} ${sec.title}`,
                kw: cleanSnippet(b.text || b.scenario || b.caption || b.warn || b.note || (Array.isArray(b.items) ? b.items.join(" ") : ""), 140),
                c: courseCode,
                k: kindMap[b.type] || "概念",
                cat: "concept",
                h: cardHref,
              });
            }
          } else if (b.type === "pit" || b.type === "pitlist") {
            const pits = Array.isArray(b.items) ? b.items : [{ title: b.title, text: b.text }];
            pits.forEach((pit) => {
              const pt = cleanSnippet(pit.title || "", 72);
              if (pt) {
                searchIndex.push({
                  t: pt,
                  sub: `${course.title} §${sec.id} ${sec.title}`,
                  kw: cleanSnippet(pit.text || "", 120),
                  c: courseCode,
                  k: "避坑",
                  cat: "pit",
                  h: cardHref,
                });
              }
            });
          } else if (b.type === "example") {
            const exT = cleanSnippet(b.label || b.stem || "", 72);
            if (exT) {
              searchIndex.push({
                t: exT,
                sub: `${course.title} §${sec.id} ${sec.title}`,
                kw: cleanSnippet(b.stem || "", 130),
                c: courseCode,
                k: "例题",
                cat: "practice",
                h: cardHref,
              });
            }
          } else if (b.type === "drill") {
            dBlkIdx++;
            (b.items || []).forEach((it, di) => {
              const qPlain = cleanSnippet(it.q || "", 100);
              const lessonId = `${course.id}/${ch.id}/${sec.id}`;
              const drillId = `d-${dBlkIdx}-${di}`;
              practiceBank.push({
                key: `${lessonId}::${drillId}`,
                courseId: course.id,
                courseTitle: course.title,
                lessonId,
                drillId,
                secId: sec.id,
                secTitle: `${sec.id} ${sec.title}`,
                skillId: `${course.id}/${sec.id}`,
                skillTitle: `§${sec.id} ${sec.title}`,
                kind: "drill",
                href: cardHref,
                qPlain,
                qHtml: math.rich(it.q || ""),
                aHtml: math.rich(it.a || ""),
              });
              if (qPlain) {
                searchIndex.push({
                  t: qPlain,
                  sub: `${course.title} §${sec.id} ${sec.title}`,
                  kw: cleanSnippet(it.a || "", 90),
                  c: courseCode,
                  k: "自测",
                  cat: "practice",
                  h: cardHref,
                });
              }
            });
          }
        });

        lessons.push({ dir: outDir, lessonId, chapter: ch, section: sec, content, prev, next, sectionAsks });
        const f = flat.find((x) => x.courseId === course.id && x.section.id === sec.id);
        if (f) {
          f.hasContent = true;
          f.kw = kw;
        }
        built++;
      } else {
        pendingPlaceholders.push({ dir: outDir, chapter: ch, section: sec, prev, next });
        placeholders++;
      }
    });
  }

  // 词典仅关联已有卡，不新增卡或更改旧顺序键。
  const sourcePath = path.join(cDir, "glossary-terms.json");
  if (!syntheticCourse && fs.existsSync(sourcePath)) {
    const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
    if (source.schemaVersion !== 1 || source.courseId !== course.id || !Array.isArray(source.entries) || !source.entries.length) {
      throw new Error(`${sourcePath}: 需要 schemaVersion 1、匹配的 courseId 和非空 entries[]`);
    }
    courseRawVocab.push(...collectGlossarySource(source.entries, lessons));
  }
  const glossaryItems = aggregateCourseGlossary(courseRawVocab, math);
  const hasGlossary = glossaryItems.length > 0;
  // 独立词典的多个词头可能共用一张手工解释卡。按原文精确锚点关联，避免猜译中文标题。
  if (fs.existsSync(sourcePath)) {
    for (const { slug, appearances } of glossaryItems) {
      for (const { href } of appearances) {
        const card = glossCards.get(href);
        if (!card) continue;
        if (!card.termSlug) card.termSlug = slug;
        else if (card.termSlug !== slug) (card.relatedSlugs ??= []).push(slug);
      }
    }
  }

  /* 构建本课程下全部考前冲刺页（courses/<id>/exam-*.json -> exam-*.html） */
  for (const rec of examRecords) {
    const { outName, examId, examData } = rec;
    (examData.sprint || []).forEach((sp, si) => {
      const qid = sp.id || `sp-${si + 1}`;
      const secNum = String(sp.sec || "").replace(/^§/, "").trim() || examId;
      const safeCode = sp.code ? String(sp.code).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : "";
      const qBody = sp.code
        ? `<pre style="margin:8px 0 0;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface-2);font:600 13px/1.6 ui-monospace,monospace;overflow-x:auto">${safeCode}</pre>`
        : (sp.tex || sp.latex ? math.K(sp.tex || sp.latex, true) : math.rich(sp.stem || ""));
      const ansText = sp.ans || ((sp.opts || [])[sp.ansIdx] || "");
      practiceBank.push({
        key: `${course.id}/exam-${examId}::${qid}`,
        courseId: course.id,
        courseTitle: course.title,
        lessonId: "",
        drillId: "",
        secId: secNum,
        secTitle: `${sp.sec || examId} 闪电判型`,
        skillId: `${course.id}/${secNum}`,
        skillTitle: `${sp.sec || examId} · 考场判型`,
        kind: "triage",
        href: `courses/${course.id}/${outName}`,
        qPlain: `快速判型：${cleanSnippet(sp.code || sp.tex || sp.latex || sp.stem || "", 80)}`,
        qHtml: `<div><b>【考场判型】${math.rich(sp.prompt || "看到下面题目，第一步或结论是什么？")}</b></div>${qBody}`,
        aHtml: `<div><b>正解：</b>${math.rich(ansText)}</div><div style="margin-top:6px">${math.rich(sp.exp || "")}</div>`,
      });
    });
    (examData.coding || []).forEach((cp, ci) => {
      const cid2 = cp.id || `code-${ci + 1}`;
      const secNum = String(cp.sec || "").replace(/^§/, "").trim() || examId;
      const safeSol = String(cp.solution || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      practiceBank.push({
        key: `${course.id}/exam-${examId}::${cid2}`,
        courseId: course.id,
        courseTitle: course.title,
        lessonId: "",
        drillId: "",
        secId: secNum,
        secTitle: `${cp.sec || examId} 写码实战`,
        skillId: `${course.id}/${secNum}`,
        skillTitle: `${cp.sec || examId} · ${cp.title || "手写代码"}`,
        kind: "problem",
        href: `courses/${course.id}/${outName}#p-coding`,
        qPlain: cleanSnippet(`${cp.title || ""}：${cp.prompt || ""}`, 100),
        qHtml: `<div><b>【写码实战】${math.hrich(cp.title || "")}</b></div><div style="margin-top:6px">${math.rich(cp.prompt || "")}</div>`,
        aHtml: `<pre style="margin:0;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--bg);font:600 12.5px/1.6 ui-monospace,monospace;overflow-x:auto">${safeSol}</pre>${cp.complexity ? `<div style="margin-top:6px"><b>复杂度：</b>${math.rich(cp.complexity)}</div>` : ""}`,
      });
    });
    (examData.graded || []).forEach((gp, gi) => {
      const gid = gp.id || `grd-${gi + 1}`;
      const secNum = String(gp.sec || "").replace(/^§/, "").trim() || examId;
      const safeCode = gp.code ? String(gp.code).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : "";
      const codeHtml = safeCode
        ? `<pre style="margin:8px 0 0;padding:10px 12px;border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface-2);font:600 12.5px/1.6 ui-monospace,monospace;overflow-x:auto">${safeCode}</pre>`
        : "";
      practiceBank.push({
        key: `${course.id}/exam-${examId}::${gid}`,
        courseId: course.id,
        courseTitle: course.title,
        lessonId: "",
        drillId: "",
        secId: secNum,
        secTitle: `${gp.sec || gp.level || examId} 分级实战`,
        skillId: `${course.id}/${secNum}`,
        skillTitle: `${gp.sec || gp.level || examId} · ${gp.skill || gp.title || "综合实战"}`,
        kind: "problem",
        href: `courses/${course.id}/${outName}#p-graded`,
        qPlain: cleanSnippet(`[${gp.level || "L1"}] ${gp.title || ""}：${gp.stem || ""}`, 100),
        qHtml: `<div><b>【${gp.level || "L1"} 盲测实战】${math.hrich(gp.title || "")}</b></div><div style="margin-top:6px">${math.rich(gp.stem || "")}</div>${codeHtml}`,
        aHtml: `<div><b>完整解析：</b>${math.rich(gp.ans || "")}</div>${gp.pit ? `<div style="margin-top:6px;color:var(--xa-mark)"><b>防坑叮嘱：</b>${math.rich(gp.pit)}</div>` : ""}`,
      });
    });
    const html = buildExamArenaPage({
      course, examsList, hasGlossary, examId,
      examData,
      math,
      katexCss: KATEX_CSS,
      baseCss: BASE_CSS,
      probesHtml: PROBES_HTML,
    });
    if (rec.meta.hasGraded && html.includes('class="grd-scratch-host"')) scratchExams++;
    fs.writeFileSync(path.join(outCDir, outName), html);
    examCount++;
  }

  const firstExamMeta = examsList[0] || null;
  if (firstExamMeta) {
    examByCourse.set(course.id, firstExamMeta);
  }
  for (const exMeta of examsList) {
    searchIndex.push({
      t: `${course.title} ${exMeta.shortTitle}`,
      sub: `${courseCode} ${exMeta.hasGraded && exMeta.hasCoding ? "站内写码、L1–L3 分级盲测与考前冲刺" : exMeta.hasGraded ? "L1–L3 分级盲测与考前冲刺" : exMeta.hasCoding ? "站内写码与判型冲刺" : "限时判型与考前自检"}`,
      kw: "考前 冲刺 判型 错题 决策树 分级 盲测 L1 L2 L3 期末 期中",
      c: courseCode,
      k: "备考",
      cat: "practice",
      h: exMeta.href,
    });
  }

  if (hasGlossary) {
    // 词卡由离线 JS 动态插入，静态 HTML 检查无法看到其中未配对的公式分隔符。
    for (const it of glossaryItems) {
      const visible = [it.en, ...it.aka, it.ph, it.zhHtml, it.defHtml, it.warnHtml].join(" ")
        .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, "").replace(/<[^>]+>/g, "");
      if (/\$|\\[a-zA-Z]{2,}/.test(visible)) throw new Error(`${courseCode} ${it.en} 词条含未排版公式`);
    }
    const anchors = courseRawVocab.filter((r) => r.lessonRelHref.includes("#card-")).length;
    console.log(`✔ ${courseCode} 双语词典 · ${glossaryItems.length} 词 · 正文锚点 ${anchors}/${courseRawVocab.length}`);
    const glossaryDataPayload = glossaryItems.map((it) => ({
      slug: it.slug,
      en: it.en,
      aka: it.aka,
      ph: it.ph,
      zhHtml: it.zhHtml,
      tier: it.tier,
      defHtml: it.defHtml,
      warnHtml: it.warnHtml,
      firstChId: it.firstChId,
      appearances: it.appearances.map((ap) => ({
        secId: ap.secId,
        chId: ap.chId,
        href: ap.href,
        anchorLabel: ap.anchorLabel || "",
        anchorKind: ap.anchorKind || "",
        tier: ap.tier,
      })),
      searchBlob: it.searchBlob,
    }));
    fs.writeFileSync(
      path.join(outCDir, "glossary-data.js"),
      `window.__LEARN_GLOSSARY_DATA=${JSON.stringify(glossaryDataPayload).replace(/</g, "\\u003c")};\n`
    );
    fs.writeFileSync(
      path.join(outCDir, "glossary.html"),
      buildCourseGlossaryPage({
        course, examsList,
        glossaryItems,
        katexCss: KATEX_CSS,
        baseCss: BASE_CSS,
        docOverflowScript: DOC_OVERFLOW,
      })
    );
    const coreCnt = glossaryItems.filter((x) => x.tier === "core").length;
    builtCourseGlossary = {
      file: "glossary.html",
      total: glossaryItems.length,
      coreCount: coreCnt,
      bridgeCount: glossaryItems.length - coreCnt,
    };
    searchIndex.push({
      t: `${course.title} 双语术语词典（${glossaryItems.length} 词）`,
      sub: `${courseCode} 核心精讲 ${coreCnt} 词 英汉衔接 ${glossaryItems.length - coreCnt} 词 同义检索与快刷`,
      kw: "词典 术语 词汇 双语 glossary 英汉 核心精讲 衔接 生疏词",
      c: courseCode,
      k: "词典",
      cat: "concept",
      h: `courses/${course.id}/glossary.html`,
    });
    for (const it of glossaryItems) {
      const trail = it.appearances.map((a) => `§${a.secId}`).join(" → ");
      searchIndex.push({
        t: cleanSnippet(`${it.en}${it.zhPlain ? ` ${it.zhPlain}` : ""}`, 72),
        sub: `${course.title} 词典 ${trail}`,
        kw: cleanSnippet(it.keywords, 140),
        c: courseCode,
        k: it.tier === "core" ? "核心术语" : "英汉衔接",
        cat: "concept",
        h: `courses/${course.id}/glossary.html#term-${it.slug}`,
      });
    }
  }

  // 侧栏沿用 hasGlossary 接口，和课程主页共用实际构建结果。
  const pageOptions = {
    course, examsList, hasGlossary, glossaryItems,
    katexCss: KATEX_CSS, baseCss: BASE_CSS, probesHtml: PROBES_HTML,
  };
  const { graphData, lessonGraphMap, courseBridges } = projectCourseGraph(
    cDir,
    course,
    lessons,
    examRecords,
    syntheticCourse?.graph || null
  );
  for (const card of memoryBank) {
    if (card.courseId !== course.id) continue;
    card.lessonId = card.key.split("::")[0];
    card.nodeKey = lessonGraphMap?.get(card.lessonId)?.storageKey;
  }
  const slots = [];
  for (const { dir, lessonId, ...lesson } of lessons) {
    const lessonGraph = lessonGraphMap?.get(lessonId) ?? null;
    const html = renderSectionPage({
      ...pageOptions, ...lesson, askFor, math, lessonGraph,
    });
    slots.push(lessonCapabilities(html, lesson, lessonGraph));
    // 清理模板行末空白。保留预格式文本、编辑器和内联脚本的原文。
    const page = html.replace(/<(pre|textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>|[ \t]+$/gim,
      (match, tag) => tag ? match : "");
    fs.writeFileSync(path.join(dir, "index.html"), page);
  }
  for (const { dir, ...lesson } of pendingPlaceholders) {
    fs.writeFileSync(path.join(dir, "index.html"), renderPlaceholderPage({ ...pageOptions, ...lesson }));
  }

  /* 构建静态课程主页（courses/<id>/index.html） */
  courseCapabilities.push(summarizeCapabilities(course, courseCode, slots, examsList, scratchExams));
  coursePages.push({ cDir: outCDir, course, examMeta: firstExamMeta, examsList, glossaryMeta: builtCourseGlossary, graphData, courseBridges });
}

// 三个入口共用完整清单，避免课程遍历顺序影响可见能力。
for (const { cDir, ...page } of coursePages) {
  fs.writeFileSync(path.join(cDir, "index.html"), buildCoursePage({
    ...page, allCourses: courses, courseCapabilities,
    katexCss: KATEX_CSS, baseCss: BASE_CSS, probesHtml: PROBES_HTML,
  }));
}

const sampleHref =
  (flat.find((s) => s.course.id === "math105" && s.section.id === "7.1" && s.hasContent) || flat.find((s) => s.hasContent) || flat[0])?.href ||
  "index.html";

searchIndex.push(
  { t: "薄弱点与间隔复盘台（错因诊断、A4 急救单）", sub: "跨课汇总踩坑与到期重刷队列", kw: "错题 复盘 间隔重复 FSRS 薄弱点 急救单", c: "系统", k: "复盘", cat: "system", h: "review.html" },
  { t: "统一设置中心（主题、排版、动效、插件、BYOK）", sub: `${EYE_PALETTES.length} 套护眼色盘、直连模型配置与 JSON 备份`, kw: "主题 夜读 护眼 动效 插件 BYOK DeepSeek API 备份", c: "系统", k: "设置", cat: "system", h: "settings.html" },
  { t: "插件分类与注意事项（L1–L4 说明）", sub: "查看各层插件能力边界与离线降级规则", kw: "插件 L1 L2 L3 L4 离线 协议", c: "系统", k: "指南", cat: "system", h: "plugin-guide.html" }
);

// 不按数组位置给同名卡片加后缀，否则插词或排序会使旧进度错位。
const memoryKeys = new Set();
for (const { key } of memoryBank) {
  if (memoryKeys.has(key)) throw new Error(`复盘卡片键冲突: ${key}`);
  if ((key.startsWith("biol110/") || key.startsWith("learn-with-ai/")) && key.includes("::mem-")) {
    throw new Error(`禁止复用旧顺序键: ${key}`);
  }
  memoryKeys.add(key);
}

const hasPrivateCourses = courses.some((c) => c.visibility === "local_private");

fs.writeFileSync(
  path.join(OUT_ROOT, "search-index.js"),
  `window.__LEARN_SEARCH_INDEX=${JSON.stringify(searchIndex)};try{document.dispatchEvent(new CustomEvent("learn:search-ready"));}catch(e){}\n`
);
fs.writeFileSync(
  path.join(OUT_ROOT, "review.html"),
  buildReviewPage({ courses, practiceBank, memoryBank, katexCss: KATEX_CSS, baseCss: BASE_CSS, docOverflowScript: DOC_OVERFLOW, hasPrivateCourses })
);
fs.writeFileSync(
  path.join(OUT_ROOT, "index.html"),
  buildHomePage({ courses, flat, examByCourse, katexCss: KATEX_CSS, baseCss: BASE_CSS, probesHtml: PROBES_HTML, hasPrivateCourses })
);
fs.writeFileSync(
  path.join(OUT_ROOT, "settings.html"),
  buildSettingsPage({ katexCss: KATEX_CSS, baseCss: BASE_CSS, K: math.K, rich: math.rich, docOverflowScript: DOC_OVERFLOW, courseCapabilities, hasPrivateCourses })
);
fs.writeFileSync(
  path.join(OUT_ROOT, "plugin-guide.html"),
  buildPluginGuidePage({ baseCss: BASE_CSS, docOverflowScript: DOC_OVERFLOW, sampleLessonHref: sampleHref, courseCapabilities })
);

if (math.doubleBs.length) {
  console.error(`\n✘ ${math.doubleBs.length} 个公式含双反斜杠（JSON 转义写错，公式会断裂）：`);
  [...new Set(math.doubleBs)].slice(0, 8).forEach((t) => console.error("   " + t));
  process.exitCode = 1;
}
if (math.badTex.length) {
  console.error(`\n✘ ${math.badTex.length} 个公式解析失败：`);
  [...new Set(math.badTex)].slice(0, 10).forEach((t) => console.error("   " + t));
  process.exitCode = 1;
}
if (!math.badTex.length && !math.doubleBs.length) {
  console.log("✔ 全部公式解析通过（无解析失败、无双反斜杠）");
}

console.log(`✔ 详细页 ${built} 个`);
console.log(`✔ 占位页 ${placeholders} 个`);
console.log(`✔ 课程主页 ${courses.length} 个`);
console.log(`✔ 考前冲刺页 ${examCount} 个`);
console.log(`✔ 首页 index.html`);
console.log(`✔ 复盘台 review.html（解题库 ${practiceBank.length} 题 · 记忆卡 ${memoryBank.length} 张）`);
console.log(`✔ 全站深搜索引 search-index.js（${searchIndex.length} 条）`);
console.log(`✔ 设置中心 settings.html`);
console.log(`✔ 插件说明 plugin-guide.html`);
