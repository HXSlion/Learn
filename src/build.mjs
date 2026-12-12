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
import { MOTION_CSS, MOTION_JS } from "./core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "./core/theme.mjs";
import { siteTopbar } from "./core/chrome.mjs";
import { renderSectionPage, renderPlaceholderPage } from "./pages/section-page.mjs";
import { buildHomePage } from "./pages/home-page.mjs";
import { buildCoursePage } from "./pages/course-page.mjs";
import { buildSettingsPage } from "./pages/settings-page.mjs";
import { buildPluginGuidePage } from "./pages/plugin-guide-page.mjs";
import { buildExamArenaPage } from "./plugins/exam-arena.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SG = path.join(ROOT, "styleguide");
const ONLY = process.argv[2] || null;

// ── 样式分层 + 内联字体（已移除旧版 reveal.css，由显性折页纸耳接管） ──
const BASE_CSS = ["tokens.css", "base.css", "components.css", "controls.css"]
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
  var els=document.querySelectorAll(".fx,.fxblock,.tablewrap");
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
const courseIds = fs.readdirSync(coursesDir).filter((d) => {
  if (d.startsWith("_")) return false;
  if (ONLY && d !== ONLY) return false;
  return fs.existsSync(path.join(coursesDir, d, "course.json"));
});

const courses = [];
const flat = [];
let built = 0;
let placeholders = 0;

for (const cid of courseIds) {
  const course = JSON.parse(fs.readFileSync(path.join(coursesDir, cid, "course.json"), "utf8"));
  courses.push(course);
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

const sectionMetaByCourse = new Map();
const examByCourse = new Map();
let examCount = 0;

for (const course of courses) {
  const secMeta = new Map();
  sectionMetaByCourse.set(course.id, secMeta);

  for (const ch of course.chapters) {
    ch.sections.forEach((sec, i) => {
      const dir = path.join(coursesDir, course.id, ch.id, sec.id);
      const cPath = path.join(dir, "content.json");
      const prev = i > 0 ? { id: ch.sections[i - 1].id, href: `courses/${course.id}/${ch.id}/${ch.sections[i - 1].id}/index.html` } : null;
      const next = i < ch.sections.length - 1 ? { id: ch.sections[i + 1].id, href: `courses/${course.id}/${ch.id}/${ch.sections[i + 1].id}/index.html` } : null;
      const sectionAsks = asksForSection(course.id, ch.id, sec.id);

      fs.mkdirSync(dir, { recursive: true });

      if (fs.existsSync(cPath)) {
        const content = JSON.parse(fs.readFileSync(cPath, "utf8"));
        math.auditText(course, ch, sec, content);
        const badges = [];
        if (content.formulaAnatomy || content.liateLab) badges.push("公式解剖");
        if (content.livingFigure) badges.push("活几何图");
        if (sectionAsks.length) badges.push("AI 伴读");
        const kwParts = [
          content.meta?.dek || "",
          content.formulaAnatomy?.heading || "",
          content.livingFigure?.label || "",
          content.livingFigure?.title || "",
          ...(content.blocks || []).flatMap((b) => [b.label || "", b.title || ""]),
          ...sectionAsks.map((a) => a.data?.title || ""),
        ];
        const kw = [...new Set(kwParts.map((x) => String(x).replace(/\$[^$]*\$/g, " ").trim()).filter(Boolean))].join(" ");
        secMeta.set(sec.id, { badge: badges.slice(0, 2).join("·"), kw });

        const html = renderSectionPage({
          course,
          chapter: ch,
          section: sec,
          content,
          prev,
          next,
          askFor,
          sectionAsks,
          math,
          katexCss: KATEX_CSS,
          baseCss: BASE_CSS,
          probesHtml: PROBES_HTML,
        });
        fs.writeFileSync(path.join(dir, "index.html"), html);
        const f = flat.find((x) => x.courseId === course.id && x.section.id === sec.id);
        if (f) {
          f.hasContent = true;
          f.kw = kw;
        }
        built++;
      } else {
        const html = renderPlaceholderPage({
          course,
          chapter: ch,
          section: sec,
          prev,
          next,
          katexCss: KATEX_CSS,
          baseCss: BASE_CSS,
          probesHtml: PROBES_HTML,
        });
        fs.writeFileSync(path.join(dir, "index.html"), html);
        placeholders++;
      }
    });
  }

  /* 构建本课程下全部考前冲刺页（courses/<id>/exam-*.json -> exam-*.html） */
  const cDir = path.join(coursesDir, course.id);
  const examFiles = fs.readdirSync(cDir).filter((f) => /^exam-.*\.json$/i.test(f));
  let firstExamFile = "";
  for (const ef of examFiles) {
    const outName = ef.replace(/\.json$/i, ".html");
    if (!firstExamFile) firstExamFile = outName;
    const examData = JSON.parse(fs.readFileSync(path.join(cDir, ef), "utf8"));
    const html = buildExamArenaPage({
      course,
      examData,
      math,
      katexCss: KATEX_CSS,
      baseCss: BASE_CSS,
      probesHtml: PROBES_HTML,
    });
    fs.writeFileSync(path.join(cDir, outName), html);
    examCount++;
  }
  if (firstExamFile) examByCourse.set(course.id, `courses/${course.id}/${firstExamFile}`);

  /* 构建静态课程主页（courses/<id>/index.html） */
  fs.writeFileSync(
    path.join(cDir, "index.html"),
    buildCoursePage({
      course,
      allCourses: courses,
      sectionMetaById: secMeta,
      examFilename: firstExamFile,
      katexCss: KATEX_CSS,
      baseCss: BASE_CSS,
      probesHtml: PROBES_HTML,
    })
  );
}

const sampleHref =
  (flat.find((s) => s.section.id === "7.1" && s.hasContent) || flat.find((s) => s.hasContent) || flat[0])?.href ||
  "index.html";

fs.writeFileSync(
  path.join(ROOT, "index.html"),
  buildHomePage({ courses, flat, examByCourse, katexCss: KATEX_CSS, baseCss: BASE_CSS, probesHtml: PROBES_HTML })
);
fs.writeFileSync(
  path.join(ROOT, "settings.html"),
  buildSettingsPage({ katexCss: KATEX_CSS, baseCss: BASE_CSS, K: math.K, rich: math.rich, docOverflowScript: DOC_OVERFLOW })
);
fs.writeFileSync(
  path.join(ROOT, "plugin-guide.html"),
  buildPluginGuidePage({ baseCss: BASE_CSS, docOverflowScript: DOC_OVERFLOW, sampleLessonHref: sampleHref })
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
console.log(`✔ 设置中心 settings.html`);
console.log(`✔ 插件说明 plugin-guide.html`);
