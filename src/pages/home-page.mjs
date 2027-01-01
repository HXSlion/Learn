/* ============================================================
   Learn · 学习空间首页生成器（Root Home Page -> index.html）
   - 严禁虚构占位课程：只扫描真实 courses/*\/course.json（跳过 _template）
   - N = 1 单课自然舒展，N > 1 自动启用游标刻度与左右切课轨
   - 视图 A（动态学科展台）↔ 视图 C（文件夹档案墙），支持自定义文件夹 + ⌘K 全局搜索
   - 100% 离线相对路径，兼容 file:// 与任意子目录静态托管
   ============================================================ */

import { courseProgressNodes } from "./course-page.mjs";
import { NODE_MASTERY_JS } from "../core/node-mastery.mjs";
import { IC } from "../core/icons.mjs";
import { siteTopbar, SITE_FAVICON } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { LIVING_CANVAS_JS } from "../core/living-canvas.mjs";
const SVG_MOTIFS = {
  calculus: `<svg viewBox="0 0 64 52" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 42h52M12 46V8"/><path d="M14 38c10-2 14-26 24-26s12 18 20 14"/><rect x="20" y="24" width="6" height="18" fill="currentColor" opacity=".16" stroke-width="1.4"/><rect x="27" y="16" width="6" height="26" fill="currentColor" opacity=".16" stroke-width="1.4"/><rect x="34" y="13" width="6" height="29" fill="currentColor" opacity=".16" stroke-width="1.4"/></svg>`,
  linalg: `<svg viewBox="0 0 64 52" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 42L26 12h26L38 42H12z" fill="currentColor" opacity=".1"/><path d="M12 42l22-18M12 42l26-6"/><circle cx="34" cy="24" r="2.8" fill="currentColor"/><circle cx="38" cy="36" r="2.8" fill="currentColor"/></svg>`,
  prob: `<svg viewBox="0 0 64 52" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 42h52"/><path d="M8 42c10 0 14-30 24-30s14 30 24 30" fill="currentColor" opacity=".14"/></svg>`,
  algo: `<svg viewBox="0 0 64 52" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M32 10L16 26l16 16 16-16-16-16zM16 26h32"/><circle cx="32" cy="10" r="3.5" fill="var(--bg)"/><circle cx="16" cy="26" r="3.5" fill="var(--bg)"/><circle cx="48" cy="26" r="3.5" fill="var(--bg)"/><circle cx="32" cy="42" r="3.5" fill="var(--bg)"/></svg>`,
  bio: `<svg viewBox="0 0 64 52" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14c10 0 12 24 22 24s12-24 22-24"/><path d="M10 38c10 0 12-24 22-24s12 24 22 24" opacity=".62"/><path d="M17 17v18M25 22v8M39 22v8M47 17v18" stroke-width="1.7" opacity=".7"/></svg>`,
};

function inferCanvasMode(course) {
  if (course.canvasMode) return course.canvasMode;
  const s = `${course.id} ${course.title} ${course.titleEn || ""}`.toLowerCase();
  if (/linalg|linear|202|矩阵|线代/.test(s)) return "linalg";
  if (/stat|prob|概率|统计/.test(s)) return "prob";
  if (/\bcs\d*\b|\balgo|\bdata\b|计算机|算法/.test(s)) return "algo";
  if (/bio|biol|生物/.test(s)) return "bio";
  return "calculus";
}

function inferFolder(course) {
  if (course.folder && course.folder.id) return course.folder;
  if (course.archetype === "math") {
    return { id: "math", name: "数学核心", en: "MATHEMATICS", color: "#15776F", nightColor: "#3D325D", desc: "微积分、概率统计与核心数学课程" };
  }
  const s = `${course.id} ${course.title} ${course.titleEn || ""}`.toLowerCase();
  if (course.archetype === "cs" || /\b(cs\d*|compsci|computer|algo|algorithm|java)\b|计算机|数据结构/.test(s)) {
    return { id: "cs", name: "计算机科学", en: "COMPUTER SCIENCE", color: "#5E439F", nightColor: "#54417A", desc: "编程、数据结构与系统底层课程" };
  }
  if (course.archetype === "bio" || /\b(phys|physics|chem|chemistry|bio|biol\d*|biology)\b|物理|化学|生物/.test(s)) {
    return { id: "sci", name: "自然科学", en: "NATURAL SCIENCE", color: "#1F7A5A", nightColor: "#356150", desc: "生命科学、化学、物理与实验科学" };
  }
  return { id: "math", name: "数学核心", en: "MATHEMATICS", color: "#15776F", nightColor: "#3D325D", desc: "微积分、概率统计与核心数学课程" };
}

function buildCourseModel(courses, flat, examByCourse) {
  const folderMap = new Map();
  const courseList = courses.map((c, idx) => {
    const secs = flat.filter((s) => s.courseId === c.id);
    const readySecs = secs.filter((s) => s.hasContent);
    const totalCount = secs.length;
    const readyCount = readySecs.length;
    const defaultResume =
      (c.id === "math105" && readySecs.find((s) => s.section.id === "7.1")) ||
      readySecs[0] ||
      secs[0];
    const mode = inferCanvasMode(c);
    const fld = inferFolder(c);
    if (!folderMap.has(fld.id)) folderMap.set(fld.id, fld);

    const chapNames = c.chapters
      .map((ch) => String(ch.title || "").replace(/^第\s*\d+\s*章\s*/, "").replace(/（.*?）/g, "").trim())
      .filter(Boolean);

    const exam = examByCourse.get(c.id);
    return {
      id: c.id,
      nodes: courseProgressNodes(c),
      idx: String(idx + 1).padStart(2, "0"),
      code: String(c.code || c.id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2"),
      name: c.title,
      en: String(c.titleEn || "").toUpperCase(),
      color: c.color || "#15776F",
      nightColor: c.nightColor || "#3D325D",
      canvasMode: mode,
      svgMotif: SVG_MOTIFS[mode] || SVG_MOTIFS.calculus,
      folderId: fld.id,
      tagline: c.tagline?.replace(/\s+·\s+/g, "、") || chapNames.join("、"),
      courseHref: `courses/${c.id}/index.html`,
      examHref: typeof exam === "string" ? exam : exam?.href || "",
      defaultLastSec: defaultResume ? `§${defaultResume.section.id} ${defaultResume.section.title}` : "开始学习",
      defaultLastHref: defaultResume ? defaultResume.href : `courses/${c.id}/index.html`,
      totalCount,
      readyCount,
      chapterCount: c.chapters.length,
      ...(c.visibility === "local_private" ? { isPrivate: true } : {}),
    };
  });

  const searchPool = [];
  for (const c of courseList) {
    searchPool.push({
      t: `${c.code} ${c.name}（课程主页）`,
      course: c.code,
      kind: "课程",
      href: c.courseHref,
    });
    if (c.examHref) {
      searchPool.push({
        t: `${c.name} 考前冲刺与限时判型`,
        course: c.code,
        kind: "备考",
        href: c.examHref,
      });
    }
  }
  for (const s of flat) {
    const code = String(s.course.code || s.courseId).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2");
    searchPool.push({
      t: `§${s.section.id} ${s.section.title}`,
      sub: `${s.chapter.title} ${s.section.titleEn || ""}`,
      kw: s.kw || "",
      course: code,
      kind: "学案",
      href: s.href,
    });
  }
  searchPool.push(
    { t: "统一设置中心（主题、排版、动效、插件）", course: "系统", kind: "设置", href: "settings.html" },
    { t: "插件分类与注意事项（L1–L4 说明）", course: "系统", kind: "指南", href: "plugin-guide.html" }
  );

  return {
    courseList,
    defaultFolders: [...folderMap.values()],
    searchPool,
  };
}

const HOME_CSS = `
.home-wrap{max-width:1160px;margin:0 auto;padding:24px 24px 88px}
.home-frame{
  background:var(--bg);border:2px solid var(--line);border-radius:24px;
  box-shadow:var(--shadow);overflow:hidden;
}
.hf-top{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:14px 22px;border-bottom:2px solid var(--line);
  background:var(--lab-surface);
}
.hf-brand-group{display:flex;align-items:center;gap:12px;margin-right:auto}
.hf-title{font:800 17.5px/1 var(--round);color:var(--ink)}

.view-switch{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .view-switch{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.view-switch button{
  border:0;border-radius:8px;background:transparent;color:var(--ink2);
  font:800 12.5px/1.2 var(--sans);padding:6px 12px;cursor:pointer;white-space:nowrap;
  transition:color var(--dur-fast);
}
.view-switch button.is-on{color:var(--on-accent)}

.hf-view{display:none}
.hf-view.is-on{display:block;animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}

/* ── 视图 A：动态学科展台 ── */
.stage-exhibit{position:relative;background:var(--bg)}
.ex-canvas-stage{
  position:relative;min-height:430px;overflow:hidden;
  display:flex;flex-direction:column;justify-content:space-between;
  padding:24px 32px 26px;
  background:radial-gradient(ellipse 48% 78% at 76% 50%,color-mix(in srgb,var(--accent) 8%,transparent),transparent),var(--bg);
}
.ex-illustration{position:relative;width:min(100%,430px);aspect-ratio:15/8;justify-self:center}
.ex-illustration canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.ex-hud-top{
  position:relative;z-index:2;
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  font:800 11px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;color:var(--ink2);
}
.ex-live-dot{
  display:inline-flex;align-items:center;gap:7px;padding:4px 10px;
  border-radius:999px;border:1.5px solid var(--line);background:var(--lab-surface);color:var(--ink);
}
.ex-live-dot i{width:7px;height:7px;border-radius:50%;background:var(--accent);display:inline-block}

.ex-main{
  position:relative;z-index:2;
  display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:12px 24px;align-items:end;
  margin:18px 0 8px;
}
.ex-copy{grid-area:1/1/3/2;display:flex;flex-direction:column;gap:9px;max-width:540px}
.ex-meta-row{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font:800 12px ui-monospace,monospace;color:var(--accent-ink,var(--accent));letter-spacing:.08em}
.ex-folder-tag{
  display:inline-flex;align-items:center;gap:5px;
  padding:2px 8px;border-radius:999px;border:1.5px solid var(--line);
  background:var(--lab-surface);color:var(--ink);font:800 11px var(--sans);
}
.ex-title-wrap{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;min-width:0}
.ex-title{margin:0;font:800 clamp(32px,4.3vw,50px)/1.12 var(--round);letter-spacing:-.035em;color:var(--ink)}
.ex-en{font:800 12.5px/1.2 ui-monospace,monospace;letter-spacing:.15em;color:var(--ink2)}
.ex-tagline{
  margin:0;font-size:15px;line-height:1.72;color:var(--ink2);max-width:36em;
  display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  min-height:calc(1.72em * 2);
}
.ex-last-pill{
  display:inline-flex;align-items:center;gap:8px;align-self:flex-start;max-width:100%;
  padding:6px 12px;border-radius:10px;border:1.5px dashed var(--line);
  background:var(--lab-surface);font:700 13px/1.35 var(--sans);color:var(--ink2);
}
.ex-last-pill span{flex:0 0 auto;white-space:nowrap}
.ex-last-pill b{color:var(--ink);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ex-cta-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px}
.ex-cta-primary{
  cursor:pointer;
  display:inline-flex;align-items:center;gap:10px;padding:12px 21px;
  border:2px solid var(--line);border-radius:14px;
  background:var(--accent);color:var(--on-accent);
  font:800 14.5px/1 var(--round);text-decoration:none;box-shadow:4px 4px 0 var(--line);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.xa-night .ex-cta-primary{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.ex-cta-primary:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}

.ex-dial-card{
  justify-self:end;background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:4px 4px 0 var(--line);padding:14px 16px;
  display:flex;align-items:center;gap:14px;
}
.ex-ring-wrap{position:relative;width:72px;height:72px;flex:0 0 auto}
.ex-ring-wrap svg{width:72px;height:72px;transform:rotate(-90deg)}
.ex-ring-bg{fill:none;stroke:var(--lab-border-soft);stroke-width:6}
.ex-ring-fg{fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round;transition:stroke-dashoffset 320ms var(--ease-apple)}
.ex-ring-val{position:absolute;inset:0;display:grid;place-items:center;font:800 15px/1 ui-monospace,monospace;color:var(--ink)}
.ex-dial-meta small{display:block;font:800 11px ui-monospace,monospace;letter-spacing:.08em;color:var(--ink2);margin-bottom:3px}
.ex-dial-meta b{display:block;font:800 15px/1.3 var(--round);color:var(--ink)}
.ex-dial-meta span{font:700 12px var(--sans);color:var(--accent)}

/* ── 底部调谐舱 ── */
.vernier-bay{
  border-top:2px solid var(--line);
  background:var(--lab-surface-2);
  padding:12px 20px 18px;
}
.band-bar{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  margin-bottom:10px;padding-bottom:10px;border-bottom:1.5px dashed var(--lab-border-soft);
}
.band-pills-wrap{position:relative;flex:1;min-width:0}
.band-pills{
  display:flex;align-items:center;gap:6px;flex-wrap:nowrap;
  overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;
  padding:6px 14px 7px 6px;margin:-3px 0 -1px -2px;
}
.band-pills::-webkit-scrollbar{display:none}
.band-pill{
  flex:0 0 auto;white-space:nowrap;
  display:inline-flex;align-items:center;gap:6px;padding:5px 11px;
  border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 12px var(--sans);cursor:pointer;
  transition:background-color var(--dur-fast),color var(--dur-fast),border-color var(--dur-fast);
}
.band-actions{display:flex;align-items:center;gap:8px;flex:0 0 auto}
.band-pill i{width:8px;height:8px;border-radius:50%;display:inline-block;background:var(--band)}
.band-pill:hover{background:var(--primary-bg);color:var(--ink)}
.band-pill.is-new{border-style:dashed;background:transparent}
.band-pill.is-new:hover{border-style:solid;background:var(--primary-bg);color:var(--primary-ink)}

.vernier-scale{
  position:relative;height:28px;margin:0 44px 8px;cursor:pointer;
  touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
  background:repeating-linear-gradient(90deg,var(--lab-border-soft) 0 1.5px,transparent 1.5px 12px);
  background-size:100% 8px;background-repeat:no-repeat;background-position:bottom;
  border-bottom:1.5px solid var(--lab-border-soft);
}
.vernier-scale.is-hidden{display:none}
.vernier-scale:hover .vernier-needle::after,
.vernier-scale.is-scrubbing .vernier-needle::after{
  transform:translateX(-50%) scale(1.22);
  box-shadow:0 0 0 4px rgba(255,106,61,.24);
}
.vernier-scale.is-scrubbing{cursor:grabbing}
.vernier-needle{
  position:absolute;bottom:-1px;left:50%;transform:translateX(-50%);
  width:24px;height:24px;cursor:grab;
  transition:left 320ms var(--ease-fold);
}
.vernier-scale.is-scrubbing .vernier-needle{transition:none;cursor:grabbing}
.vernier-needle::before{content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:2.5px;height:15px;background:var(--primary);border-radius:2px}
.vernier-needle::after{
  content:"";position:absolute;left:50%;top:2px;transform:translateX(-50%);
  width:11px;height:11px;border-radius:50%;background:var(--primary);border:2px solid var(--line);
  transition:transform 160ms var(--ease-out),box-shadow 160ms var(--ease-out);
}

.vernier-strip{display:flex;align-items:stretch;gap:9px}
.v-step{
  flex:0 0 36px;margin-block:8px;border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface);color:var(--ink);font:800 16px/1 var(--round);
  cursor:pointer;display:grid;place-items:center;box-shadow:2px 2px 0 var(--line);
}
.v-step:hover{background:var(--primary-bg)}
.v-step.is-hidden{display:none}

.v-pills-wrap{position:relative;flex:1;min-width:0}
.v-pills{
  display:flex;align-items:stretch;gap:9px;min-width:0;
  overflow-x:auto;overscroll-behavior-x:contain;
  -webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;
  scroll-snap-type:x proximity;scroll-behavior:smooth;
  scrollbar-width:none;padding:8px 10px 8px 6px;
}
.v-pills::-webkit-scrollbar{display:none}
.v-pill{
  flex:1 0 auto;min-width:184px;text-align:left;scroll-snap-align:center;
  padding:9px 11px;border:2px solid var(--lab-border-soft);border-radius:14px;
  background:var(--lab-surface);color:var(--ink2);cursor:pointer;
  display:flex;align-items:center;gap:8px;text-decoration:none;
  transition:border-color 200ms,background 200ms,box-shadow 200ms,transform 220ms var(--ease-spring);
}
.v-pill:hover{border-color:var(--line);color:var(--ink);transform:translateY(-2px)}
.v-pill.is-on{
  border-color:var(--line);background:var(--bg);color:var(--ink);
  box-shadow:3px 3px 0 var(--line);transform:translateY(-2px);
}
.v-pill.is-enter{animation:binder-enter-card 300ms var(--ease-fold) both;animation-delay:calc(var(--vi,0) * 36ms)}
.v-pill.is-slot{
  flex:0 1 auto;min-width:0;
  border-style:dashed;background:transparent;color:var(--ink2);cursor:default;
}
.v-pill.is-slot .v-pill-name{white-space:normal;overflow:visible;text-overflow:clip;font-weight:700;color:var(--ink2)}
.v-pill.is-slot:hover{transform:none;border-color:var(--lab-border-soft);color:var(--ink2)}
.v-mini-ring{position:relative;width:32px;height:32px;flex:0 0 auto}
.v-mini-ring svg{width:32px;height:32px;transform:rotate(-90deg)}
.v-mini-ring circle.bg{fill:none;stroke:var(--lab-border-soft);stroke-width:3}
.v-mini-ring circle.fg{fill:none;stroke:var(--tc,var(--accent));stroke-width:3;stroke-linecap:round}
[data-palette="astrolabe"] .v-mini-ring circle.fg{stroke:var(--astro-mist)}
[data-palette="astrolabe"] .v-pill.is-on circle.fg{stroke:var(--astro-gold)}
[data-palette="astrolabe"] .band-pill i{background:var(--astro-mist)}
[data-palette="astrolabe"] :is(.folder-box:not(.is-new),.dossier)::before{background:var(--night-pill-bg)}
.v-mini-ring span{position:absolute;inset:0;display:grid;place-items:center;font:800 11px/1 ui-monospace,monospace;color:var(--ink)}
.v-mastery{display:none}
.v-pill-txt{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.v-pill-code{font:800 11px/1 ui-monospace,monospace;letter-spacing:.06em;color:var(--ink2)}
.v-pill.is-on .v-pill-code{color:var(--accent-ink,var(--accent))}
.v-pill-name{font:800 13px/1.2 var(--round);color:var(--ink);white-space:nowrap}
.v-pill-extra{
  display:inline-flex;flex:0 0 auto;font:800 11px ui-monospace,monospace;color:var(--accent-ink,var(--accent));
  padding:2px 7px;border-radius:999px;background:var(--lab-surface-2);border:1.5px solid var(--line);
}

/* ── 视图 C：文件夹墙 ── */
.stage-binder{padding:26px 26px 36px;background:var(--bg)}
.binder-head{
  display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:18px;
}
.binder-head h2{margin:0 0 3px;font:800 22px/1.2 var(--round);color:var(--ink)}
.binder-head p{margin:0;font-size:13.5px;color:var(--ink2)}
.binder-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.c-mode-seg{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .c-mode-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.c-mode-seg button{border:0;border-radius:7px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:5px 10px;cursor:pointer}
.c-mode-seg button.is-on{color:var(--on-accent)}

.folder-crumb{
  display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  margin-bottom:14px;padding:9px 14px;border-radius:12px;
  background:var(--lab-surface);border:1.5px dashed var(--line);
  font:800 13px var(--sans);color:var(--ink);
}
@keyframes binder-enter-crumb{
  from{opacity:0;transform:translateY(-8px)}
  to{opacity:1;transform:translateY(0)}
}
@keyframes binder-enter-card{
  from{opacity:0;transform:translateY(14px) scale(.985)}
  to{opacity:1;transform:translateY(0) scale(1)}
}
@keyframes binder-back-grid{
  from{opacity:0;transform:translateY(-10px) scale(.99)}
  to{opacity:1;transform:translateY(0) scale(1)}
}
.binder-anim-enter .folder-crumb{animation:binder-enter-crumb var(--dur-swap,200ms) var(--ease-apple) both}
.binder-anim-enter .dossier{animation:binder-enter-card 240ms var(--ease-apple) both;animation-delay:calc(var(--bi,0) * 32ms + 24ms)}
.binder-anim-back .folder-box{animation:binder-back-grid 220ms var(--ease-apple) both;animation-delay:calc(var(--bi,0) * 26ms)}
.folder-grid{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(286px,1fr));
  column-gap:22px;row-gap:38px;padding-top:22px;
}
.folder-box{
  --fc:#15776F;
  position:relative;text-align:left;cursor:pointer;
  background:var(--lab-surface);border:2px solid var(--line);
  border-radius:4px 18px 18px 18px;
  box-shadow:5px 5px 0 var(--line);padding:20px 20px 16px;
  display:flex;flex-direction:column;gap:12px;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.folder-box::before{
  content:attr(data-ftab);
  position:absolute;left:-2px;top:-24px;height:23px;padding:0 14px;
  border:2px solid var(--line);border-bottom:0;border-radius:9px 9px 0 0;
  background:var(--fc);color:#FFFDF8;
  font:800 11px/21px ui-monospace,monospace;letter-spacing:.08em;
}
.folder-box::after{
  content:"";position:absolute;left:10px;right:10px;top:-9px;height:8px;z-index:-1;
  border:2px solid var(--line);border-bottom:0;border-radius:8px 8px 0 0;
  background:var(--lab-surface-3);
}
.folder-box:hover{transform:translate(-2px,-4px);box-shadow:7px 9px 0 var(--line)}
.fb-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.fb-top h3{margin:0 0 4px;font:800 20px/1.2 var(--round);color:var(--ink)}
.fb-top p{margin:0;font-size:13px;line-height:1.6;color:var(--ink2)}
.fb-cnt{
  flex:0 0 auto;padding:4px 9px;border-radius:999px;border:1.5px solid var(--line);
  background:var(--lab-surface-2);font:800 11.5px ui-monospace,monospace;color:var(--accent);
}
.fb-chips{display:flex;gap:6px;flex-wrap:wrap}
.fb-chip{
  font:700 11.5px var(--sans);padding:3px 8px;border-radius:7px;
  background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);color:var(--ink);
}
.fb-foot{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding-top:10px;border-top:1.5px solid var(--line-hair);
  font:800 12.5px var(--sans);color:var(--accent);
}
.folder-box.is-new{
  border-style:dashed;box-shadow:none;background:var(--lab-surface-2);
  justify-content:center;align-items:center;text-align:center;min-height:192px;
}
.folder-box.is-new::before{background:var(--lab-surface-3);color:var(--ink2);border-style:dashed}
.folder-box.is-new::after{display:none}
.folder-box.is-new:hover{border-style:solid;background:var(--primary-bg);box-shadow:4px 5px 0 var(--line)}

.binder-grid{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(286px,1fr));
  column-gap:22px;row-gap:52px;padding-top:32px;
}
.dossier{
  --fc:#15776F;cursor:pointer;
  position:relative;display:flex;flex-direction:column;gap:12px;
  text-decoration:none;color:inherit;
  background:var(--lab-surface);border:2px solid var(--line);
  border-radius:0 16px 16px 16px;box-shadow:4px 4px 0 var(--line);
  padding:19px 20px 16px;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.dossier::before{
  content:attr(data-tab);
  position:absolute;left:-2px;top:-25px;height:24px;padding:0 13px;
  border:2px solid var(--line);border-bottom:0;border-radius:9px 9px 0 0;
  background:var(--fc);color:#FFFDF8;
  font:800 11px/22px ui-monospace,monospace;letter-spacing:.08em;
}
.dossier::after{
  content:"";position:absolute;right:14px;top:14px;width:9px;height:9px;border-radius:50%;
  border:1.5px solid var(--line);background:var(--lab-surface-3);
}
.dossier:hover{transform:translate(-1px,-3px);box-shadow:6px 7px 0 var(--line)}
.dos-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding-right:18px}
.dos-en{font:800 11px/1 ui-monospace,monospace;letter-spacing:.12em;color:var(--ink2);margin-bottom:4px}
.dos-name{margin:0;font:800 21px/1.2 var(--round);color:var(--ink)}
.dos-motif{
  width:62px;height:50px;flex:0 0 auto;border-radius:10px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);
  color:var(--fc);display:grid;place-items:center;padding:4px;
}
.xa-night .dos-motif{color:var(--accent)}
.dos-motif svg{width:100%;height:100%}
.dos-last{
  padding:8px 11px;border-radius:10px;background:var(--lab-surface-2);
  border:1.5px dashed var(--lab-border-soft);font:700 12.5px/1.45 var(--sans);color:var(--ink2);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.dos-last b{color:var(--ink)}
.dos-prog-row{display:flex;align-items:center;gap:10px}
.dos-bar{flex:1;height:8px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);overflow:hidden}
.dos-bar i{display:block;height:100%;background:var(--fc);border-radius:999px}
.xa-night .dos-bar i{background:var(--accent)}
.dos-pct{font:800 12px ui-monospace,monospace;color:var(--ink)}
.dos-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:1.5px solid var(--line-hair);font:800 12.5px var(--sans);color:var(--accent)}
.dos-foot small{font-weight:700;color:var(--ink2)}

/* ── 跨课到期复盘条 ── */
.home-review-bar{
  display:none;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-top:18px;padding:13px 18px;border:2px solid var(--line);border-radius:16px;
  background:var(--lab-surface);box-shadow:3px 3px 0 var(--line);
}
.home-review-bar.is-show{display:flex;animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}
.hrb-l{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font:700 13.5px var(--sans);color:var(--ink)}
.hrb-badge{
  font:800 11.5px/1 var(--sans);padding:5px 9px;border-radius:999px;
  background:var(--primary);color:var(--on-primary,#fff);border:1.5px solid var(--line);
}
#ex-hud-code{display:inline-flex;gap:12px}
#ex-hud-code span+span{color:var(--ink2)}

/* ── ⌘K 全局搜索 & 新建文件夹弹层 ── */
dialog.cmd-dlg, dialog.fld-dlg{
  width:min(540px,92vw);padding:0;margin:11vh auto auto;
  border:2px solid var(--line);border-radius:18px;
  background:var(--lab-surface);color:var(--ink);box-shadow:6px 6px 0 var(--line);overflow:hidden;
}
dialog.cmd-dlg::backdrop, dialog.fld-dlg::backdrop{background:rgba(18,16,26,.46)}
.cmd-in{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:2px solid var(--line);background:var(--lab-surface-2)}
.cmd-in input{flex:1;border:0;background:transparent;color:var(--ink);font:700 15px var(--sans);outline:none}
.cmd-list{max-height:54vh;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:8px}
.cmd-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:10px;text-decoration:none;color:var(--ink);font:700 13.5px var(--sans)}
.cmd-row:hover{background:var(--primary-bg)}
.cmd-row-l{min-width:0;display:flex;flex-direction:column;gap:2px}
.cmd-row-l span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmd-row-l em{font-style:normal;font-size:11.5px;color:var(--ink2);font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cmd-row small{font:800 11.5px var(--sans);color:var(--accent);flex:0 0 auto}

.fld-hd{padding:14px 18px;border-bottom:2px solid var(--line);background:var(--lab-surface-2);display:flex;align-items:center;justify-content:space-between}
.fld-hd h2,.fld-hd h3{margin:0;font:800 17px var(--round);display:inline-flex;align-items:center;gap:7px}
.fld-body{padding:16px 18px;display:flex;flex-direction:column;gap:13px}
.fld-input{width:100%;padding:9px 12px;border:2px solid var(--line);border-radius:11px;background:var(--bg);color:var(--ink);font:700 14px var(--sans)}
.fld-cks{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fld-ck{display:flex;align-items:center;gap:7px;padding:7px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface-2);font:700 12.5px var(--sans);cursor:pointer}
.fld-ck input{accent-color:var(--accent);width:15px;height:15px}

@media (max-width:860px){
  .ex-main{grid-template-columns:minmax(0,1fr);gap:16px}
  .ex-copy{grid-area:auto;max-width:100%}
  .ex-dial-card{justify-self:start}
  .v-step{display:none}
  .vernier-bay{--v-inset:6px;padding:12px 12px 14px}
  .vernier-scale{margin:0 var(--v-inset) 8px}
  .v-pills{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:6px var(--v-inset) 8px var(--v-inset);gap:8px}
  .v-pill{flex:initial;min-width:0;gap:7px;padding:10px 8px}
  .v-pill-extra{display:none}
  .v-pill-code,.v-mastery,.v-mini-ring span{font-size:12px}
  .v-pill-name span{display:inline-block;max-width:100%}
  .v-mastery{display:block;font-weight:500;color:var(--ink2)}
  .band-pill,.view-switch button{min-height:40px}
  .v-pill-name{white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere;text-wrap:balance;font-size:13px}
  .band-pills.has-r{
    -webkit-mask-image:linear-gradient(to right,#000 calc(100% - 54px),rgba(0,0,0,.35) calc(100% - 18px),transparent);
    mask-image:linear-gradient(to right,#000 calc(100% - 54px),rgba(0,0,0,.35) calc(100% - 18px),transparent);
  }
  .band-pills.has-l.has-r{
    -webkit-mask-image:linear-gradient(to right,transparent,#000 18px,#000 calc(100% - 54px),rgba(0,0,0,.35) calc(100% - 18px),transparent);
    mask-image:linear-gradient(to right,transparent,#000 18px,#000 calc(100% - 54px),rgba(0,0,0,.35) calc(100% - 18px),transparent);
  }
}
@media (max-width:640px){
  .home-wrap{padding:14px 14px 72px}
  .v-pills{grid-template-columns:repeat(2,minmax(0,1fr))}
  .hf-top{padding:12px 14px;gap:10px}
  .hf-brand-group{order:1;margin-right:auto}
  .view-switch{order:2;width:100%;display:grid;grid-template-columns:1fr 1fr}
  .view-switch button{padding:7px 9px;font-size:12.5px;text-align:center}
  #band-stat{display:none}
  .band-bar{flex-wrap:wrap;gap:7px}
  .band-pills-wrap{flex:1 0 100%}
  /* 延续早期展台的三段透光率。背景只在右上方显影，不占文流，也不截获操作。 */
  .ex-canvas-stage{padding:18px 16px 22px;min-height:0}
  .ex-main{display:contents}
  .ex-illustration{
    position:absolute;inset:0;width:100%;height:214px;aspect-ratio:auto;pointer-events:none;
    mask-image:linear-gradient(180deg,rgba(0,0,0,.07),rgba(0,0,0,.20) 65%,rgba(0,0,0,.45));
  }
  .ex-illustration canvas{inset:50% 0 auto auto;width:68%;height:auto;aspect-ratio:15/8;transform:translateY(-50%)}
  .ex-copy{position:relative;isolation:isolate;min-width:0;margin-top:18px}
  .ex-dial-card{display:none}
  .ex-meta-row{flex-wrap:nowrap;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:100%}
  .ex-title-wrap{flex-direction:column;align-items:flex-start;gap:4px;width:100%}
  .ex-title{font-size:clamp(24px,6.4vw,30px);line-height:1.18;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ex-en{font-size:12px;letter-spacing:.12em;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ex-tagline{font-size:14px;line-height:1.68;min-height:calc(1.68em * 2)}
  .ex-cta-row{flex-wrap:nowrap;gap:8px}
  .ex-cta-primary{padding:11px 15px;font-size:13.5px;white-space:nowrap}
  .ex-cta-row .lab-btn{padding:10px 13px!important;font-size:13px!important;white-space:nowrap}
  .stage-binder{padding:18px 14px 28px}
  .fld-cks{grid-template-columns:1fr}
}
`;

export function buildHomePage({ courses, flat, examByCourse, katexCss, baseCss, probesHtml, hasPrivateCourses = false }) {
  const { courseList, defaultFolders, searchPool } = buildCourseModel(courses, flat, examByCourse);
  const privateBadgeCss = hasPrivateCourses
    ? `
.private-pill{
  display:inline-flex;align-items:center;align-self:flex-start;flex:0 0 auto;
  padding:2px 8px;border-radius:999px;
  border:1px solid color-mix(in srgb,var(--accent) 34%,var(--line-hair));
  background:color-mix(in srgb,var(--accent) 11%,var(--lab-surface));
  color:var(--accent-ink,var(--accent));
  font:700 11px/1.35 var(--sans);white-space:nowrap;
}
.v-pill-txt .private-pill{margin-top:2px}
.dos-meta-badges{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}
`
    : "";
  const privateBadgeHtml = hasPrivateCourses ? '<span class="private-pill">仅本地可见</span>' : "";
  const homeJs = `
(function(){
  ${NODE_MASTERY_JS}
  ${LIVING_CANVAS_JS}
  var BASE_COURSES=${JSON.stringify(courseList).replaceAll("<","\\u003c")};
  var BASE_FOLDERS=${JSON.stringify(defaultFolders)};
  var SEARCH=${JSON.stringify(searchPool)};
  var PRIVATE_BADGE=${JSON.stringify(privateBadgeHtml)};
  var VIEW_KEY="learn-home-view-ac";
  var FLD_KEY="learn-custom-folders-v1";

  var customFolders=[];
  try{
    var s=JSON.parse(localStorage.getItem(FLD_KEY)||"[]");
    if(Array.isArray(s)) customFolders=s;
  }catch(e){}

  function allFolders(){return BASE_FOLDERS.concat(customFolders);}
  function coursesInFolder(fid){
    if(fid==="all") return BASE_COURSES;
    var cf=customFolders.find(function(f){return f.id===fid;});
    if(cf && Array.isArray(cf.courseIds)){
      return BASE_COURSES.filter(function(c){return cf.courseIds.indexOf(c.id)>=0;});
    }
    return BASE_COURSES.filter(function(c){return c.folderId===fid;});
  }
  function escH(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
  function folderOf(c){
    return BASE_FOLDERS.find(function(f){return f.id===c.folderId;}) || {name:"未分组",color:c.color,nightColor:c.nightColor};
  }

  // 一批课程共用同一个快照与时间戳。游标拖动时只读计算结果。
  var progress=new Map();
  function refreshProgress(){
    var store=window.LearnStore, last;
    var snapshots={
      nodesMap:store.getNodeMap(),ledgerMap:store.getLedger(),memoryMap:store.getMemoryMap(),
      notesMap:store.getNotesMap(),now:Date.now()
    };
    try{last=JSON.parse(localStorage.getItem("learn.lastSection"));}catch(e){}
    BASE_COURSES.forEach(function(c){
      var summary=window.__labNodeMastery.compute(c,snapshots).summary;
      var resume=last?.courseId===c.id && last.label && c.nodes.some(function(n){
        return last.href==="courses/"+n.id+"/index.html";
      });
      progress.set(c.id,{
        doneCount:summary.mastered,total:summary.total,
        fraction:summary.total?summary.mastered/summary.total:0,
        pct:summary.total?Math.round(summary.mastered/summary.total*100):0,
        prefix:resume?"上次停在：":"推荐起点：",action:resume?"直接续读本节":"开始学习本节",
        lastSec:resume?last.label:c.defaultLastSec,
        lastHref:resume?last.href:c.defaultLastHref
      });
    });
    renderAll();
    syncHomeReviewBar();
  }

  var activeBand="all";
  var activeCourseId=BASE_COURSES[0]?BASE_COURSES[0].id:"";
  var cMode="folders";
  var openFolderId=null;
  var canvasCtrl=null;
  var scrubbing=false;
  var lastBandKey="";
  var lastRailKey="";
  var CIRC=2*Math.PI*29;

  function isNight(){return document.body.classList.contains("xa-night");}
  function cMain(c){return isNight()?c.nightColor:c.color;}
  function fCol(f){return isNight()?(f.nightColor||"#3D325D"):(f.color||"#15776F");}
  function currentList(){
    var list=coursesInFolder(activeBand);
    return list.length?list:BASE_COURSES;
  }
  function currentCourse(){
    var list=currentList();
    return list.find(function(c){return c.id===activeCourseId;}) || list[0];
  }

  /* ── A ↔ C 视图切换（纯局部 100% 可打断轻量过渡，零整页冻结） ── */
  var sw=document.getElementById("view-switch");
  function setView(v, save){
    var activeBtn=null;
    sw.querySelectorAll("button").forEach(function(b){
      var on=b.getAttribute("data-view")===v;
      b.classList.toggle("is-on",on);
      b.setAttribute("aria-selected",on?"true":"false");
      if(on) activeBtn=b;
    });
    if(activeBtn && window.__labSyncSlider) window.__labSyncSlider(activeBtn);
    document.getElementById("view-a").classList.toggle("is-on",v==="a");
    document.getElementById("view-c").classList.toggle("is-on",v==="c");
    if(v==="a" && canvasCtrl) setTimeout(function(){canvasCtrl.redraw();},40);
    if(v==="c"){
      requestAnimationFrame(function(){
        var cm=document.querySelector("#c-mode-seg button.is-on");
        if(cm && window.__labSyncSlider) window.__labSyncSlider(cm);
      });
    }
    if(save){try{localStorage.setItem(VIEW_KEY,v);}catch(e){}}
  }
  sw.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-view]");
    if(b){
      var targetV=b.getAttribute("data-view");
      var curIsA=document.getElementById("view-a").classList.contains("is-on");
      if((targetV==="a" && curIsA) || (targetV==="c" && !curIsA)) return;
      setView(targetV,true);
    }
  });

  function pulseSwap(el){
    if(!el) return;
    if(window.__labSwap) window.__labSwap(el);
  }

  function renderExhibit(preserveBay, animateSwap){
    var bayEl=preserveBay?document.querySelector(".vernier-bay"):null;
    var bayTopBefore=bayEl?bayEl.getBoundingClientRect().top:null;
    var folders=allFolders();
    var list=currentList();
    var c=currentCourse();
    if(!c) return;
    activeCourseId=c.id;
    var activeIdx=list.findIndex(function(x){return x.id===c.id;});
    var fld=folderOf(c);
    var prog=progress.get(c.id);

    var bandName=activeBand==="all"?"全部课程":((folders.find(function(f){return f.id===activeBand;})||{}).name||"分组");
    document.getElementById("ex-hud-code").innerHTML="<span>"+escH(bandName)+"</span><span>"+(activeIdx+1)+" / "+list.length+"</span><span>"+escH(c.code)+"</span>";
    document.getElementById("band-stat").textContent=bandName+" "+list.length+" 门课";

    var copyEl=document.getElementById("ex-copy");
    var vtId=String(c.id||"").replace(/[^a-zA-Z0-9_-]/g,"-");
    copyEl.innerHTML=
      '<div class="ex-title-wrap"><h1 class="ex-title" style="view-transition-name:vt-ct-'+vtId+'">'+c.name+'</h1><span class="ex-en">'+c.en+'</span></div>'+
      '<div class="ex-meta-row"><span class="ex-folder-tag">'+window.__labIcon("folder")+' '+escH(fld.name)+'</span><span>'+c.code+'</span>'+(c.isPrivate&&PRIVATE_BADGE?PRIVATE_BADGE:'')+'</div>'+
      '<p class="ex-tagline">'+c.tagline+'</p>'+
      '<div class="ex-last-pill"><span>'+prog.prefix+'</span><b>'+escH(prog.lastSec)+'</b></div>'+
      '<div class="ex-cta-row">'+
        '<button type="button" class="ex-cta-primary" data-href="'+c.courseHref+'">进入学习 →</button>'+
        '<button type="button" class="lab-btn" data-href="'+prog.lastHref+'" style="padding:11px 16px;font-size:13.5px">'+prog.action+'</button>'+
      '</div>';

    var offset=CIRC*(1-prog.fraction);
    var dialEl=document.getElementById("ex-dial");
    var ringValTxt=prog.pct+"%";
    var metaSmall="MASTERY PROGRESS";
    var metaBold="已掌握 "+prog.doneCount+" / "+prog.total+" 节";
    var metaSpan="共 "+c.chapterCount+" 章";
    var fgCircle=dialEl.querySelector(".ex-ring-fg");
    if(!fgCircle){
      dialEl.innerHTML=
        '<div class="ex-ring-wrap">'+
          '<svg viewBox="0 0 72 72" aria-hidden="true">'+
            '<circle class="ex-ring-bg" cx="36" cy="36" r="29"></circle>'+
            '<circle class="ex-ring-fg" cx="36" cy="36" r="29" stroke-dasharray="'+CIRC.toFixed(1)+'" stroke-dashoffset="'+offset.toFixed(1)+'"></circle>'+
          '</svg>'+
          '<div class="ex-ring-val">'+ringValTxt+'</div>'+
        '</div>'+
        '<div class="ex-dial-meta">'+
          '<small>'+metaSmall+'</small>'+
          '<b>'+metaBold+'</b>'+
          '<span>'+metaSpan+'</span>'+
        '</div>';
    }else{
      fgCircle.setAttribute("stroke-dashoffset",offset.toFixed(1));
      var rv=dialEl.querySelector(".ex-ring-val"); if(rv) rv.textContent=ringValTxt;
      var dm=dialEl.querySelector(".ex-dial-meta");
      if(dm){
        var sm=dm.querySelector("small"), bd=dm.querySelector("b"), sp=dm.querySelector("span");
        if(sm) sm.textContent=metaSmall;
        if(bd) bd.textContent=metaBold;
        if(sp) sp.textContent=metaSpan;
      }
    }
    if(animateSwap && !scrubbing){
      pulseSwap(copyEl);
    }

    var bandEl=document.getElementById("band-pills");
    var nextBandKey=folders.map(function(f){return f.id+":"+f.name+":"+coursesInFolder(f.id).length;}).join("|")+"|"+(isNight()?"n":"d");
    if(nextBandKey!==lastBandKey){
      lastBandKey=nextBandKey;
      bandEl.innerHTML=
        '<button type="button" class="band-pill'+(activeBand==="all"?" is-on":"")+'" data-band="all">全部课程 ('+BASE_COURSES.length+')</button>'+
        folders.map(function(f){
          var cnt=coursesInFolder(f.id).length;
          return '<button type="button" class="band-pill'+(activeBand===f.id?" is-on":"")+'" data-band="'+f.id+'"><i style="--band:'+fCol(f)+'"></i>'+escH(f.name)+' ('+cnt+')</button>';
        }).join("");
      if(bandEl.__syncScrollFade) bandEl.__syncScrollFade();
    }else{
      bandEl.querySelectorAll("[data-band]").forEach(function(b){
        b.classList.toggle("is-on",b.getAttribute("data-band")===activeBand);
      });
    }

    var multi=list.length>1;
    var scale=document.getElementById("vernier-scale");
    var prevB=document.getElementById("v-prev");
    var nextB=document.getElementById("v-next");
    if(scale) scale.classList.toggle("is-hidden",!multi);
    if(prevB) prevB.classList.toggle("is-hidden",!multi);
    if(nextB) nextB.classList.toggle("is-hidden",!multi);

    var MINI_C=2*Math.PI*13;
    var railEl=document.getElementById("ex-rail");
    var nextRailKey=list.map(function(item){return item.id+":"+progress.get(item.id).doneCount;}).join("|")+"|"+(isNight()?"n":"d");
    if(nextRailKey!==lastRailKey){
      var railChanged=!!lastRailKey;
      lastRailKey=nextRailKey;
      var pillsHtml=list.map(function(item,ii){
        var on=item.id===c.id;
        var ip=progress.get(item.id);
        var mOff=MINI_C*(1-ip.fraction);
        return '<button type="button" class="v-pill'+(on?" is-on":"")+(railChanged && animateSwap?" is-enter":"")+'" role="tab" aria-selected="'+(on?"true":"false")+'" aria-label="'+escH(item.code+" "+item.name+" 已掌握 "+ip.doneCount+"/"+ip.total)+'" data-cid="'+item.id+'" style="--tc:'+cMain(item)+';--vi:'+ii+'">'+
          '<div class="v-mini-ring">'+
            '<svg viewBox="0 0 32 32" aria-hidden="true"><circle class="bg" cx="16" cy="16" r="13"></circle><circle class="fg" cx="16" cy="16" r="13" stroke-dasharray="'+MINI_C.toFixed(1)+'" stroke-dashoffset="'+mOff.toFixed(1)+'"></circle></svg>'+
            '<span>'+item.idx+'</span>'+
          '</div>'+
          '<div class="v-pill-txt">'+
            '<span class="v-pill-code">'+item.code+'</span>'+
            '<span class="v-pill-name">'+escH(item.name).split(/\\s*·\\s*/).map(phrase=>"<span>"+phrase+"</span>").join(" ")+'</span>'+
            '<span class="v-mastery">已掌握 '+ip.doneCount+'/'+ip.total+'</span>'+
            (item.isPrivate&&PRIVATE_BADGE?PRIVATE_BADGE:'')+
          '</div>'+
          '<span class="v-pill-extra">'+ip.pct+"%"+'</span>'+
        '</button>';
      }).join("");
      if(!multi){
        pillsHtml+='<div class="v-pill is-slot" aria-label="多课程拓展位">'+
          '<div class="v-pill-txt"><span class="v-pill-code">更多课程</span><span class="v-pill-name">新课程将在这里显示</span></div>'+
        '</div>';
      }
      railEl.innerHTML=pillsHtml;
      if(railEl.__syncScrollFade) railEl.__syncScrollFade();
    }else{
      railEl.querySelectorAll("[data-cid]").forEach(function(btn){
        var on=btn.getAttribute("data-cid")===c.id;
        btn.classList.toggle("is-on",on);
        btn.setAttribute("aria-selected",on?"true":"false");
      });
    }

    if(bayEl && bayTopBefore!==null){
      var dy=bayEl.getBoundingClientRect().top-bayTopBefore;
      if(Math.abs(dy)>0.5 && window.scrollY>0){
        window.scrollBy(0,dy);
      }
    }

    if(multi){
      var activePill=railEl.querySelector(".v-pill.is-on");
      if(activePill){
        var destL=Math.max(0,activePill.offsetLeft-(railEl.clientWidth-activePill.offsetWidth)/2);
        if(window.__labScrollLeft) window.__labScrollLeft(railEl,destL,scrubbing?0:320);
        else railEl.scrollLeft=destL;
      }
      var needle=document.getElementById("vernier-needle");
      if(scale){
        scale.setAttribute("aria-valuemax",String(list.length));
        scale.setAttribute("aria-valuenow",String(activeIdx+1));
        scale.setAttribute("aria-valuetext",c.code+" "+c.name);
      }
      if(needle && !scrubbing){
        var pctPos=((activeIdx+0.5)/Math.max(1,list.length))*100;
        needle.style.left=pctPos.toFixed(2)+"%";
      }
    }
    if(canvasCtrl) canvasCtrl.redraw();
  }

  function renderDossierCards(list){
    return '<div class="binder-grid">'+list.map(function(c,ci){
      var fld=folderOf(c);
      var prog=progress.get(c.id);
      return '<article class="dossier" role="link" tabindex="0" data-cid="'+c.id+'" data-href="'+c.courseHref+'" data-tab="'+c.code+' '+escH(fld.name)+'" style="--fc:'+cMain(c)+';--bi:'+ci+'">'+
        '<div class="dos-top">'+
          '<div>'+(c.isPrivate&&PRIVATE_BADGE?'<div class="dos-meta-badges"><div class="dos-en" style="margin-bottom:0">'+c.en+'</div>'+PRIVATE_BADGE+'</div>':'<div class="dos-en">'+c.en+'</div>')+'<h3 class="dos-name">'+c.name+'</h3></div>'+
          '<div class="dos-motif">'+c.svgMotif+'</div>'+
        '</div>'+
        '<div class="dos-last">'+prog.prefix+'<b>'+escH(prog.lastSec)+'</b></div>'+
        '<div class="dos-prog-row"><div class="dos-bar"><i style="width:'+prog.pct+'%"></i></div><span class="dos-pct">'+prog.pct+"%"+'</span></div>'+
        '<div class="dos-foot"><small>'+c.readyCount+' / '+c.totalCount+' 节，'+c.chapterCount+' 章</small><span>进入课程主页 →</span></div>'+
      '</article>';
    }).join("")+'</div>';
  }

  function renderBinderStage(animDir){
    var stEl=document.getElementById("binder-stage");
    stEl.classList.remove("binder-anim-enter","binder-anim-back");
    if(animDir==="enter" || animDir==="back"){
      void stEl.offsetWidth;
      stEl.classList.add(animDir==="enter"?"binder-anim-enter":"binder-anim-back");
    }
    var folders=allFolders();
    if(cMode==="flat"){
      stEl.innerHTML=renderDossierCards(BASE_COURSES);
      return;
    }
    if(openFolderId){
      var f=folders.find(function(x){return x.id===openFolderId;});
      if(!f){openFolderId=null;}
      else{
        var list=coursesInFolder(f.id);
        var isCustom=f.id.indexOf("usr-")===0;
        stEl.innerHTML=
          '<div class="folder-crumb">'+
            '<button type="button" class="lab-btn" id="btn-back-folders" style="padding:4px 10px">← 全部文件夹</button>'+
            '<span>/</span><span class="fc-title" data-fld-hd="'+f.id+'">'+window.__labIcon("folder")+' '+escH(f.name)+'（'+list.length+' 门课）</span>'+
            (isCustom?'<button type="button" class="lab-btn is-ghost" data-edit-folder="'+f.id+'" style="margin-left:auto;padding:4px 10px;font-size:12px">编辑</button><button type="button" class="lab-btn is-ghost" data-del-folder="'+f.id+'" style="padding:4px 10px;font-size:12px">删除此文件夹</button>':'')+
          '</div>'+
          (list.length ? renderDossierCards(list) : '<div style="padding:28px;text-align:center;color:var(--ink2)">这个文件夹暂时还没有课程。</div>');
        return;
      }
    }
    stEl.innerHTML='<div class="folder-grid">'+
      folders.map(function(f,idx){
        var list=coursesInFolder(f.id);
        return '<button type="button" class="folder-box" data-open-folder="'+f.id+'" data-ftab="'+escH(f.name)+'" style="--fc:'+fCol(f)+';--bi:'+idx+'">'+
          '<div class="fb-top">'+
            '<div><h3>'+window.__labIcon("folder")+' '+escH(f.name)+'</h3><p>'+(f.desc||"自定义课程分组文件夹")+'</p></div>'+
            '<span class="fb-cnt">'+list.length+' 门课</span>'+
          '</div>'+
          (f.isPrivate&&PRIVATE_BADGE?'<div class="dos-meta-badges">'+PRIVATE_BADGE+'</div>':'')+
          '<div class="fb-chips">'+list.map(function(c){return '<span class="fb-chip">'+c.code+' '+c.name+'</span>';}).join("")+'</div>'+
          '<div class="fb-foot"><small style="color:var(--ink2)">共 '+list.reduce(function(a,c){return a+c.totalCount;},0)+' 节学案</small><span>打开档案盒 →</span></div>'+
        '</button>';
      }).join("")+
      '<button type="button" class="folder-box is-new" id="btn-new-folder-box" data-ftab="新建分组">'+
        '<b style="font:800 18px var(--round);color:var(--ink)">＋ 新建课程文件夹</b>'+
        '<span style="font-size:13px;color:var(--ink2)">按学科、学期或考试目标自由分组</span>'+
      '</button>'+
    '</div>';
  }

  /* ── 新建自定义文件夹 ── */
  var fldDlg=document.getElementById("fld-dlg");
  var editingFolder;
  function openNewFolderModal(id){
    editingFolder=customFolders.find(function(f){return f.id===id;});
    document.getElementById("fld-title").textContent=editingFolder?"编辑课程文件夹":"新建课程文件夹";
    fldDlg.querySelector("[type=submit]").textContent=editingFolder?"保存修改":"创建并切换 ✓";
    document.getElementById("fld-name").value=editingFolder?.name||"";
    document.getElementById("fld-cks").innerHTML=BASE_COURSES.map(function(c){
      var checked=editingFolder?.courseIds.includes(c.id)?" checked":"";
      return '<label class="fld-ck"><input type="checkbox" value="'+c.id+'"'+checked+'>'+escH(c.code+" "+c.name)+'</label>';
    }).join("");
    if(window.__labOpenDialog) window.__labOpenDialog(fldDlg);
    else fldDlg.showModal();
    setTimeout(function(){document.getElementById("fld-name").focus();},60);
  }
  fldDlg.querySelectorAll("[data-fld-select]").forEach(function(button){
    button.addEventListener("click",function(){
      fldDlg.querySelectorAll("#fld-cks input").forEach(function(input){input.checked=button.dataset.fldSelect==="all";});
    });
  });
  function closeFld(){if(window.__labCloseDialog) window.__labCloseDialog(fldDlg); else fldDlg.close();}
  document.getElementById("close-fld").addEventListener("click",closeFld);
  document.getElementById("cancel-fld").addEventListener("click",closeFld);
  fldDlg.addEventListener("click",function(e){if(e.target===fldDlg) closeFld();});
  document.getElementById("fld-form").addEventListener("submit",function(e){
    e.preventDefault();
    var name=document.getElementById("fld-name").value.trim();
    if(!name) return;
    var ids=[].slice.call(document.querySelectorAll("#fld-cks input:checked")).map(function(i){return i.value;});
    var nf={id:editingFolder?.id||"usr-"+Date.now(),name:name,en:"CUSTOM",color:"#B5322A",nightColor:"#6B3A4E",desc:"自定义归组，"+ids.length+" 门课程",courseIds:ids};
    var next=editingFolder?customFolders.map(function(f){return f===editingFolder?nf:f;}):customFolders.concat(nf);
    try{localStorage.setItem(FLD_KEY,JSON.stringify(next));}catch(err){window.__labToast("保存失败，请检查本地存储");return;}
    customFolders=next;
    activeBand=ids.length?nf.id:"all";
    if(ids[0]) activeCourseId=ids[0];
    closeFld();
    setBinderMode("folders",nf.id);
    renderExhibit();
    if(!ids.length) setView("c",true);
    if(window.__labToast) window.__labToast((editingFolder?"已更新":"已创建")+"文件夹「"+name+"」");
  });

  /* ── 游标拖拽（多课时激活） ── */
  var scaleEl=document.getElementById("vernier-scale");
  var needleEl=document.getElementById("vernier-needle");
  function scrubVernier(clientX){
    var list=currentList();
    if(list.length<=1) return;
    var r=scaleEl.getBoundingClientRect();
    var frac=Math.max(0,Math.min(1,(clientX-r.left)/Math.max(1,r.width)));
    if(needleEl) needleEl.style.left=(frac*100).toFixed(2)+"%";
    var idx=Math.min(list.length-1,Math.floor(frac*list.length));
    if(list[idx] && list[idx].id!==activeCourseId){
      activeCourseId=list[idx].id;
      renderExhibit(true);
    }
  }
  scaleEl.addEventListener("touchstart",function(e){e.preventDefault();},{passive:false});
  scaleEl.addEventListener("touchmove",function(e){e.preventDefault();},{passive:false});
  scaleEl.addEventListener("selectstart",function(e){e.preventDefault();});
  scaleEl.addEventListener("pointerdown",function(e){
    if(e.button!==0 && e.pointerType==="mouse") return;
    scrubbing=true;
    scaleEl.classList.add("is-scrubbing");
    if(scaleEl.setPointerCapture) try{scaleEl.setPointerCapture(e.pointerId);}catch(err){}
    scrubVernier(e.clientX);
    e.preventDefault();
  });
  scaleEl.addEventListener("pointermove",function(e){
    if(!scrubbing) return;
    scrubVernier(e.clientX);
    e.preventDefault();
  });
  function stopScrub(){
    if(!scrubbing) return;
    scrubbing=false;
    scaleEl.classList.remove("is-scrubbing");
    var list=currentList();
    var idx=Math.max(0,list.findIndex(function(c){return c.id===activeCourseId;}));
    if(needleEl) needleEl.style.left=(((idx+0.5)/Math.max(1,list.length))*100).toFixed(2)+"%";
  }
  scaleEl.addEventListener("pointerup",stopScrub);
  scaleEl.addEventListener("pointercancel",stopScrub);

  document.getElementById("btn-new-folder-a").addEventListener("click",function(){openNewFolderModal();});
  document.getElementById("band-pills").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-band]");
    if(!b) return;
    var nextBand=b.getAttribute("data-band");
    if(!coursesInFolder(nextBand).length){
      openNewFolderModal(nextBand);
      return;
    }
    if(nextBand===activeBand) return;
    activeBand=nextBand;
    var list=currentList();
    if(list.length && !list.some(function(c){return c.id===activeCourseId;})) activeCourseId=list[0].id;
    renderExhibit(true,true);
  });
  document.getElementById("ex-rail").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-cid]");
    if(!b) return;
    var nextCid=b.getAttribute("data-cid");
    if(nextCid===activeCourseId) return;
    activeCourseId=nextCid;
    renderExhibit(true,true);
  });
  document.getElementById("v-prev").addEventListener("click",function(){
    var list=currentList();
    var idx=list.findIndex(function(c){return c.id===activeCourseId;});
    activeCourseId=list[(idx-1+list.length)%list.length].id;
    renderExhibit(true,true);
  });
  document.getElementById("v-next").addEventListener("click",function(){
    var list=currentList();
    var idx=list.findIndex(function(c){return c.id===activeCourseId;});
    activeCourseId=list[(idx+1)%list.length].id;
    renderExhibit(true,true);
  });
  function setBinderMode(nextMode,folderId){
    cMode=nextMode;
    openFolderId=folderId;
    document.querySelectorAll("#c-mode-seg button").forEach(function(b){
      var active=b.dataset.cm===cMode;
      b.classList.toggle("is-on",active);
      if(active && window.__labSyncSlider) window.__labSyncSlider(b);
    });
    renderBinderStage(cMode==="flat" || folderId?"enter":"back");
  }
  document.getElementById("c-mode-seg").addEventListener("click",function(e){
    var b=e.target.closest("[data-cm]");
    if(b && (b.dataset.cm!==cMode || openFolderId)) setBinderMode(b.dataset.cm,null);
  });
  document.getElementById("btn-new-folder-c").addEventListener("click",function(){openNewFolderModal();});
  document.getElementById("binder-stage").addEventListener("click",function(e){
    if(e.target.closest && e.target.closest("#btn-new-folder-box")){openNewFolderModal();return;}
    if(e.target.closest && e.target.closest("#btn-back-folders")){
      openFolderId=null;
      renderBinderStage("back");
      return;
    }
    var edit=e.target.closest("[data-edit-folder]");
    if(edit){openNewFolderModal(edit.dataset.editFolder);return;}
    var del=e.target.closest&&e.target.closest("[data-del-folder]");
    if(del){
      var did=del.getAttribute("data-del-folder");
      customFolders=customFolders.filter(function(x){return x.id!==did;});
      try{localStorage.setItem(FLD_KEY,JSON.stringify(customFolders));}catch(err){}
      if(activeBand===did) activeBand="all";
      if(openFolderId===did) openFolderId=null;
      renderAll();
      if(window.__labToast) window.__labToast("已删除自定义文件夹");
      return;
    }
    var fb=e.target.closest&&e.target.closest("[data-open-folder]");
    if(fb){
      openFolderId=fb.getAttribute("data-open-folder");
      renderBinderStage("enter");
    }
  });

  function renderAll(){renderExhibit();renderBinderStage();}
  canvasCtrl=createLivingMathCanvas(document.getElementById("ex-canvas"),function(){return {course:currentCourse()};});
  refreshProgress();
  document.addEventListener("lab:theme",renderAll);
  try{if(localStorage.getItem(VIEW_KEY)==="c") setView("c",false);}catch(e){}

  /* ── 跨课 FSRS 到期复盘提醒条 ── */
  function syncHomeReviewBar(){
    var bar=document.getElementById("home-review-bar");
    var txt=document.getElementById("hrb-txt");
    var badge=document.getElementById("hrb-badge");
    if(!bar || !window.LearnStore || !window.LearnStore.getLedgerStats) return;
    var st=window.LearnStore.getLedgerStats();
    if(st.dueNow>0 || st.pit>0 || st.fuzzy>0){
      bar.classList.add("is-show");
      if(badge) badge.textContent=st.dueNow>0?("待重测 "+st.dueNow+" 题"):("未通关 "+(st.pit+st.fuzzy)+" 题");
      if(txt) txt.textContent="解题错题账本：卡死 "+st.pit+" 题，卡步 "+st.fuzzy+" 题，惯犯考点 "+(st.repeatSkills||0)+" 个";
    }else{
      bar.classList.remove("is-show");
    }
  }
  window.addEventListener("pageshow",refreshProgress);
  window.addEventListener("storage",function(event){
    var keys=window.LearnStore.KEYS;
    if(!event.key || [keys.nodes,keys.ledger,keys.memory,keys.notes,"learn.lastSection"].includes(event.key)) refreshProgress();
  });
  ["learn:nodes","learn:ledger","learn:memory","learn:notes"].forEach(function(type){
    window.addEventListener(type,refreshProgress,true);
  });
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Learn 我的学习空间</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${HOME_CSS}${privateBadgeCss}</style>
</head><body class="xa has-topbar" data-rel="">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: "", ctx: "学习空间" })}
<main class="home-wrap" id="main-content">
  <div class="home-frame">
    <div class="hf-top">
      <div class="hf-brand-group">
        <span class="hf-title">学习空间</span>
      </div>
      <div class="view-switch" id="view-switch" data-slide-group role="tablist" aria-label="切换主页视图模式">
        <button type="button" class="is-on" data-view="a" role="tab" aria-selected="true">✦ 学科展台</button>
        <button type="button" data-view="c" role="tab" aria-selected="false">▤ 文件夹墙</button>
      </div>
    </div>

    <!-- 视图 A：动态学科展台 -->
    <section class="hf-view stage-exhibit is-on" id="view-a">
      <div class="ex-canvas-stage">
        <div class="ex-hud-top">
          <span class="ex-live-dot"><i></i><span id="ex-hud-code">ALL</span></span>
        </div>
        <div class="ex-main">
          <div class="ex-illustration" aria-hidden="true"><canvas id="ex-canvas"></canvas></div>
          <div class="ex-copy" id="ex-copy"></div>
          <div class="ex-dial-card" id="ex-dial"></div>
        </div>
      </div>

      <div class="vernier-bay" aria-label="文件夹与课程切换">
        <div class="band-bar">
          <div class="band-pills-wrap">
            <div class="band-pills" id="band-pills" data-drag-scroll data-scroll-fade role="tablist" aria-label="课程文件夹"></div>
          </div>
          <div class="band-actions">
            <button type="button" class="band-pill is-new" id="btn-new-folder-a">＋ 新建文件夹</button>
            <span style="font:700 11.5px ui-monospace,monospace;color:var(--ink2)" id="band-stat"></span>
          </div>
        </div>
        <div class="vernier-scale is-hidden" id="vernier-scale" role="slider" tabindex="0" aria-label="拖动刻度游标切换课程" aria-valuemin="1" aria-valuemax="1" aria-valuenow="1"><div class="vernier-needle" id="vernier-needle"></div></div>
        <div class="vernier-strip">
          <button type="button" class="v-step is-hidden" id="v-prev" aria-label="上一门课程">‹</button>
          <div class="v-pills-wrap">
            <div class="v-pills" id="ex-rail" data-drag-scroll data-scroll-fade role="tablist" aria-label="当前文件夹内课程"></div>
          </div>
          <button type="button" class="v-step is-hidden" id="v-next" aria-label="下一门课程">›</button>
        </div>
      </div>
    </section>

    <!-- 视图 C：文件夹墙 -->
    <section class="hf-view stage-binder" id="view-c">
      <div class="binder-head">
        <div>
          <h2>课程文件夹与活页档案墙</h2>
          <p>与「学科展台」共享同一套文件夹分组；点击叠放档案盒即可打开该组课程。</p>
        </div>
        <div class="binder-tools">
          <div class="c-mode-seg" id="c-mode-seg" data-slide-group>
            <button type="button" class="is-on" data-cm="folders">${IC("folder")} 按文件夹</button>
            <button type="button" data-cm="flat">▤ 全部平铺</button>
          </div>
          <button type="button" class="lab-btn is-accent" id="btn-new-folder-c">＋ 新建文件夹</button>
        </div>
      </div>
      <div id="binder-stage"></div>
    </section>
  </div>

  <!-- 到期复盘提醒条（有待复盘题时自动显示） -->
  <div class="home-review-bar" id="home-review-bar" role="region" aria-label="今日到期复盘提醒">
    <div class="hrb-l">
      <span class="hrb-badge" id="hrb-badge">到期 0 题</span>
      <span id="hrb-txt">跨课薄弱点账本已同步</span>
    </div>
    <button type="button" class="lab-btn is-accent" data-href="review.html" style="padding:6px 13px;font-size:12.5px">立即进入复盘台 →</button>
  </div>
</main>

<!-- 新建自定义文件夹 -->
<dialog class="fld-dlg lab-dlg" id="fld-dlg" aria-labelledby="fld-title">
  <div class="fld-hd">
    <h2>${IC("folder")} <span id="fld-title">新建课程文件夹</span></h2>
    <button type="button" class="ui-close-btn" id="close-fld" aria-label="关闭弹窗"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button>
  </div>
  <form class="fld-body" id="fld-form">
    <div>
      <label for="fld-name" style="display:block;font:800 12.5px var(--sans);margin-bottom:6px">文件夹名称</label>
      <input class="fld-input" id="fld-name" placeholder="例如：期末突击组 / 2026 秋季必修" required maxlength="18">
    </div>
    <div>
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;font:800 12.5px var(--sans)">
        <span style="margin-right:auto">选择课程</span>
        <button type="button" class="lab-btn is-ghost" data-fld-select="all">全选</button>
        <button type="button" class="lab-btn is-ghost" data-fld-select="none">清空</button>
      </div>
      <div class="fld-cks" id="fld-cks"></div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="lab-btn is-ghost" id="cancel-fld">取消</button>
      <button type="submit" class="lab-btn is-accent">创建并切换 ✓</button>
    </div>
  </form>
</dialog>

${siteSearchMount("")}
${probesHtml}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${homeJs}</script>
</body></html>`;
}
