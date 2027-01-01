import { createMapRenderer } from "../core/skill-map.mjs";
import { observatory, mountReadingSky, READING_SKY_JS } from "../core/observatory.mjs";
/* ============================================================
   Learn · 学案正文页渲染器（Section Page）
   - 按学案数据挂载阅读功能和可选插件
     1. 显性折页纸耳 + @container 自适应页边批注（替代旧 reveal.css/js）
     2. 三步防剧透例题适配器
     3. 无阴影无限拖动方格草稿纸
     4. 节内星图、单节点精读、整节顺读与节点航图
     5. 红板撕膜盲背
     6. 自测三态印章 + FLIP 筛选
     7. 1:1 物理拖拽闪卡叠页 + A4 双栏省墨打印
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { autoGlossary } from "../core/auto-glossary.mjs";
import { siteTopbar, courseSubnav, SITE_FAVICON } from "../core/chrome.mjs";
import { inferArchetype } from "../core/archetypes.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { EDGE_EAR_CSS, EDGE_EAR_JS, wrapWithEdgeEar } from "../plugins/edge-ear.mjs";
import { SCAFFOLD_CSS, SCAFFOLD_JS, renderScaffoldExample } from "../plugins/scaffold-example.mjs";
import { SCRATCHPAD_CSS, SCRATCHPAD_JS } from "../plugins/scratchpad.mjs";
import { DRILL_STAMPS_CSS, DRILL_STAMPS_JS, renderDrillBlock } from "../plugins/drill-stamps.mjs";
import {
  READING_FLOW_CSS,
  READING_FLOW_JS,
  deriveStages,
  renderStageListItems,
} from "../plugins/reading-flow.mjs";
import { RED_SHEET_CSS, RED_SHEET_JS } from "../plugins/red-sheet.mjs";
import {
  MULTIVIEW_CSS,
  MULTIVIEW_JS,
  extractFlashcards,
  renderA4Sheet,
  normalizeStep,
} from "../plugins/multiview-print.mjs";
import {
  FORMULA_ANATOMY_CSS,
  FORMULA_ANATOMY_JS,
  renderFormulaAnatomy,
  renderLiateLab,
} from "../plugins/formula-anatomy.mjs";
import {
  LIVING_FIGURES_CSS,
  LIVING_FIGURES_JS,
  BINARY_HEAP_JS,
  renderLivingFigure,
} from "../plugins/living-figures.mjs";
import {
  AI_COMPANION_CSS,
  AI_COMPANION_JS,
  renderAiCompanionDrawer,
} from "../plugins/ai-companion.mjs";
import { CODE_BLOCK_CSS, CODE_BLOCK_JS, renderCodeBlock } from "../plugins/code-block.mjs";
import { TRACE_STEPPER_CSS, TRACE_STEPPER_JS, renderTraceStepper } from "../plugins/trace-stepper.mjs";
import { DIAGRAM_CSS, DIAGRAM_JS, renderDiagramBlock } from "../plugins/diagram.mjs";
import { BIO_VISUALS_CSS, BIO_VISUALS_JS, renderBioVisualBlock } from "../plugins/bio-visuals.mjs";
import { PAN_ZOOM_CSS, PAN_ZOOM_JS } from "../core/pan-zoom.mjs";
import {
  OPEN_NARRATIVE_CSS,
  OPEN_NARRATIVE_JS,
  renderNarrativeBlock,
  renderCodeDissectBlock,
  renderPremiseTestBlock,
  renderProofStepsBlock,
  renderRedPenBlock,
  renderLabControlBlock,
  renderBioOutputBlock, renderTableBlock, HISTORY_CSS, HISTORY_JS,
} from "../plugins/open-narrative.mjs";

const REL = "../../../../";
const LONG_CARD_CHARS = 620;
const FOOT_MAX_CHIPS = 3;

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const flattenAsks = (list) => {
  const out = [];
  for (const a of list) {
    a.titles.forEach((tt, i) => out.push({ slug: a.slug, sessIdx: i, href: a.href + (i > 0 ? "#s" + (i + 1) : ""), title: tt }));
  }
  return out;
};

const askFoot = (rawList) => {
  const list = flattenAsks(rawList);
  if (!list.length) return "";
  let chips;
  if (list.length <= FOOT_MAX_CHIPS) {
    chips = list.map((a) => `<a class="afb-chip" href="${a.href}" data-ask-slug="${esc(a.slug)}" data-ask-sess="${a.sessIdx}">${esc(a.title)}</a>`).join("");
  } else {
    const head = list.slice(0, 2).map((a) => `<a class="afb-chip" href="${a.href}" data-ask-slug="${esc(a.slug)}" data-ask-sess="${a.sessIdx}">${esc(a.title)}</a>`).join("");
    chips = `${head}<a class="afb-chip afb-more-chip" href="${list[0].href}" data-ask-slug="${esc(list[0].slug)}" data-ask-sess="0">+${list.length - 2}</a>`;
  }
  return `<div class="ask-foot-bar"><span class="afb-ico">↳</span><span class="afb-txt">AI 伴读</span><span class="afb-chips">${chips}</span><span class="afb-n">${list.length}</span></div>`;
};

const askBadge = (rawList) => {
  const flat = flattenAsks(rawList);
  const n = flat.length;
  return `<a class="ask-badge" href="${flat[0].href}" data-ask-slug="${esc(flat[0].slug)}" data-ask-sess="0" aria-label="追问会话 ${n} 个"><b>${n > 99 ? "99+" : n}</b><span>追问</span></a>`;
};

function sidebar(course, curId, examsList = [], hasGlossary = false) {
  const groups = course.chapters
    .map((ch) => {
      const items = ch.sections
        .map((s) => {
          const cur = s.id === curId ? ' class="cur"' : "";
          return `<li${cur}><a href="${REL}courses/${course.id}/${ch.id}/${s.id}/index.html">${s.id} ${esc(s.title)}</a></li>`;
        })
        .join("\n        ");
      return `<div class="grp">${ch.title}</div>
      <ul class="tree">
        ${items}
      </ul>`;
    })
    .join("\n      ");

  return `<aside class="side" id="course-side-drawer">
    <div class="side-sheet-grab" id="side-sheet-grab" aria-hidden="true"><i></i></div>
    <div class="side-drawer-hd"><span>课程目录</span><button type="button" class="side-drawer-close ui-close-btn" id="btn-side-close" aria-label="关闭课程目录" data-press><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
    <div class="grp" style="margin-top:0"><a href="../../index.html" style="color:inherit;text-decoration:none">${esc(course.title)} ↗</a></div>
    ${courseSubnav({ rel: "../../", hasGlossary, exams: examsList, drawer: true })}
    ${groups}
  </aside>`;
}

function rail(course, prev, next, stages, totalDrills) {
  const link = sec => sec ? `<button type="button" class="read-map" data-href="${REL}${esc(sec.href)}">§${esc(sec.id)}</button>` : "暂无";
  const stageBox = stages.length
    ? `<div class="box">
      <h2 class="rail-hd">认知阶段航图</h2>
      <ul class="stage-list" id="stage-list-desk" data-slide-group>${renderStageListItems(stages)}</ul>
    </div>`
    : "";

  const drillBox = totalDrills > 0
    ? `<div class="box">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px">
        <h2 class="rail-hd" style="margin:0">本节自测</h2>
        <button type="button" data-href="${REL}review.html?course=${course.id}" style="border:0;background:none;padding:0;cursor:pointer;font:800 11.5px var(--sans);color:var(--accent-ink,var(--accent))">复盘台 →</button>
      </div>
      <div class="row"><span>✓ 已掌握</span><b id="rail-drill-ok" style="color:var(--accent)">0 / ${totalDrills}</b></div>
      <div class="row"><span>! 踩坑待复盘</span><b id="rail-drill-pit" style="color:var(--xa-mark)">0</b></div>
    </div>`
    : "";

  return `<aside class="rail" aria-label="本节导航与进度">
    <div class="box">
      <h2 class="rail-hd">本节阅读进度</h2>
      <div class="rail-pct">
        <strong id="rail-pct-num">0%</strong>
        <span id="rail-rem">开始阅读</span>
      </div>
      <div class="xa-prog"><i id="rail-bar"></i><i class="rest"></i></div>
    </div>
    ${stageBox}
    ${drillBox}
    <div class="box"><h2 class="rail-hd">章节跳转</h2>
      <div class="row"><span>上一节</span><b>${link(prev)}</b></div>
      <div class="row"><span>下一节</span><b>${link(next)}</b></div></div>
    ${next ? `<button type="button" class="nextbtn" data-href="${REL}${next.href}">进入下一节 →</button>` : `<span class="nextbtn" style="opacity:.45;cursor:default">已是最后一节</span>`}
  </aside>`;
}

const LESSON_HUB_CSS = `
.lesson-neighbors{display:none}
.mv-alt-bar{display:none}
body.mv-alt .mv-alt-bar{
  display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;flex-wrap:wrap;
}
.mv-alt-l,.mv-alt-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mv-alt-title{font:800 14px/1.3 var(--round);color:var(--ink)}
body.mv-alt .lesson-dock-l,
body.mv-alt .read-head{display:none!important}
body.mv-alt .app > main > .lesson-dock{
  display:flex!important;position:sticky;top:calc(var(--topbar-h,56px) + 8px);z-index:20;
  padding:9px 14px;margin-bottom:18px;
}
@media screen and (min-width:1024px){
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="scroll"]) > .lesson-dock,
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="starmap"]) > .lesson-dock{display:none!important}
}
@media screen and (max-width:1023px){
  .sec-long{display:none}
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="scroll"]) > .lesson-dock:not(:has(#sec-view-switch)){display:none!important}
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="scroll"]) > .lesson-dock{
    background:none;border:0;border-radius:0;box-shadow:none;padding:0;margin-bottom:12px;
  }
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="scroll"]) > .lesson-dock .cp-view-switch{
    padding:2px;
  }
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="scroll"]) > .lesson-dock .cp-view-switch > button{
    min-height:40px;padding:0 12px;
  }
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="node"]) > .lesson-dock .cp-view-switch > [data-read-to="starmap"],
  body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="node"]) > .lesson-dock .cp-view-switch > .lab-slider-thumb{display:none!important}
}
@media screen and (max-width:1180px){
  [data-read-mode="scroll"] .lesson-neighbors{display:flex;justify-content:space-between;gap:10px;margin-top:24px}
  .lesson-neighbors > *{font:700 14px/1.6 var(--sans);padding:10px 0;color:var(--ink2)}
  .lesson-neighbors :is(a,button){border:0;background:none;cursor:pointer;color:var(--accent)}
}
@media screen and (max-width:720px){
  body.xa.has-topbar.has-side-drawer .app main{padding-top:4px}
  body.xa .app main > .crumb{margin-bottom:8px;gap:4px;line-height:1.4}
  body.xa .app main > h1{margin-block:4px 6px;line-height:1.24}
  body.xa .app main > .en{margin-bottom:6px;line-height:1.3;font-size:14px}
  body.xa .app main > .dek{margin-bottom:8px;line-height:1.5;font-size:15px}
  body.xa .app main > .mob-stage-bar{margin-bottom:10px}
  body.xa .app main > .meta{gap:4px 14px;margin-bottom:10px}
  body.xa .app main > .meta .pill{padding:0;font-size:13px;background:none;border:0;box-shadow:none;color:var(--ink2)}
  .lesson-dock-l{display:flex;align-items:center;gap:6px}
}

/* ── 右下悬浮阅读工具舱（Proposal A）与红板伴生迷你条 ── */
.lesson-hub-dock{
  position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:45;
  display:flex;align-items:flex-end;gap:10px;pointer-events:none;
}
.lesson-hub-dock [hidden]{display:none!important}
.lesson-hub-wrap{position:relative;pointer-events:auto}
.lesson-hub-btn{
  display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 15px;
  border-radius:999px;border:1.5px solid var(--lab-border-soft);
  background:color-mix(in srgb,var(--lab-surface) 94%,transparent);color:var(--ink);
  font:750 13px/1 var(--sans);cursor:pointer;white-space:nowrap;
  box-shadow:0 6px 20px rgba(18,16,32,.11);
  -webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
}
.xa-night .lesson-hub-btn{box-shadow:0 8px 24px rgba(0,0,0,.4)}
[data-palette="astrolabe"] :is(.lesson-hub-btn,.lesson-hub-panel,.cloze-mini-bar){
  background:var(--astro-glass);border-color:var(--astro-grid);
}
.lesson-hub-btn:hover,
.lesson-hub-btn[aria-expanded="true"],
[data-palette="astrolabe"] .lesson-hub-btn:hover,
[data-palette="astrolabe"] .lesson-hub-btn[aria-expanded="true"]{
  border-color:color-mix(in srgb,var(--accent) 48%,var(--lab-border-soft));
  background:var(--lab-surface);
}
.lhub-badge{
  display:inline-flex;align-items:center;justify-content:center;
  min-width:18px;height:18px;padding:0 5px;border-radius:999px;
  background:var(--selection-bg,var(--accent-soft));
  border:1px solid var(--selection-line,var(--accent));
  color:var(--ink);font:800 11px/1 ui-monospace,monospace;font-variant-numeric:tabular-nums;
}
.lesson-hub-panel{
  position:absolute;right:0;bottom:calc(100% + 10px);
  width:min(272px,calc(100vw - 24px));
  max-height:min(70dvh,calc(100dvh - var(--topbar-h,56px) - 96px));
  overflow:auto;overscroll-behavior:contain;
  padding:8px;border-radius:16px;border:1.5px solid var(--lab-border-soft);
  background:color-mix(in srgb,var(--lab-surface) 97%,transparent);color:var(--ink);
  box-shadow:0 16px 42px rgba(12,16,32,.2);
  -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);
  transform-origin:bottom right;--panel-offset:6px;scrollbar-width:thin;
}
.xa-night .lesson-hub-panel{box-shadow:0 18px 46px rgba(0,0,0,.52)}
.lhub-group{display:flex;flex-direction:column;gap:6px}
.lhub-group + .lhub-group{margin-top:8px;padding-top:8px;border-top:1px solid var(--lab-border-soft)}
.lhub-group-hd{padding:3px 10px 2px;font:750 11.5px/1.3 var(--sans);color:var(--ink2);letter-spacing:.04em}
.lhub-item{
  width:100%;min-height:38px;padding:7px 10px;border-radius:10px;
  border:1px solid transparent;background:transparent;color:var(--ink);
  font:700 13px/1.35 var(--sans);cursor:pointer;
  display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;
}
.lhub-item:hover{background:var(--lab-surface-2)}
.lhub-item:disabled{opacity:.48;cursor:default}
.lhub-item-l{display:inline-flex;align-items:center;gap:8px;min-width:0}
.lhub-state,
.lhub-item[data-gl-toggle]::after{font:700 11.5px/1 var(--sans);color:var(--ink2);flex:none}
.lhub-item[aria-pressed="true"] .lhub-state,
.lhub-item[data-gl-toggle][aria-pressed="true"]::after{color:var(--accent-ink,var(--accent))}
.lhub-arrow{color:var(--ink2);font:700 13px/1 var(--sans);flex:none}
.lhub-item.is-danger{color:color-mix(in srgb,var(--xa-mark) 82%,var(--ink))}
.lhub-item.is-danger:hover{
  background:color-mix(in srgb,var(--xa-mark) 10%,var(--lab-surface));
  border-color:color-mix(in srgb,var(--xa-mark) 28%,transparent);
}
body:has(#mv-scroll.is-on[data-read-mode="starmap"]) .lhub-reading-group,
body.mv-alt .lhub-reading-group{display:none!important}
body:has(#mv-scroll.is-on[data-read-mode="starmap"]) .lhub-reading-group + .lhub-group,
body.mv-alt .lhub-reading-group + .lhub-group{margin-top:0;padding-top:0;border-top:0}

.cloze-mini-bar{
  pointer-events:auto;display:inline-flex;align-items:center;gap:6px;
  min-height:40px;padding:3px 6px 3px 12px;border-radius:999px;
  border:1.5px solid var(--lab-border-soft);
  background:color-mix(in srgb,var(--lab-surface) 95%,transparent);color:var(--ink);
  box-shadow:0 6px 20px rgba(18,16,32,.11);
  -webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);white-space:nowrap;
}
.xa-night .cloze-mini-bar{box-shadow:0 8px 24px rgba(0,0,0,.4)}
.cloze-mini-btn{
  appearance:none;border:1px solid var(--lab-border-soft);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink);
  font:750 12px/1 var(--sans);padding:6px 10px;min-height:30px;cursor:pointer;
}
.cloze-mini-btn:hover{border-color:color-mix(in srgb,var(--accent) 44%,var(--lab-border-soft));background:var(--selection-bg,var(--accent-soft))}
@media screen and (max-width:520px){
  .lesson-hub-dock{
    right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));
    flex-direction:column;align-items:flex-end;gap:8px;max-width:calc(100vw - 24px);
  }
  .lesson-hub-btn{min-height:40px;padding:0 13px;font-size:12.5px}
  .cloze-mini-bar{max-width:100%;padding:2px 4px 2px 10px;gap:4px}
  .cloze-mini-bar .cloze-counter{font-size:11.5px}
  .cloze-mini-btn{padding:5px 8px;font-size:11.5px}
  .lhub-item{min-height:40px}
  body:has(#lesson-hub) .lab-toast{bottom:calc(68px + env(safe-area-inset-bottom,0px))}
  body:has(#cloze-mini-bar:not([hidden])) .lab-toast{bottom:calc(124px + env(safe-area-inset-bottom,0px))}
}
body:has(#lesson-hub-panel:not([hidden])) .lab-toast{
  bottom:auto;top:calc(var(--topbar-h,56px) + 14px);
}
body.mv-alt #mv-print{padding-bottom:76px}
@media print{
  #lesson-hub,.lesson-hub-dock,#cloze-mini-bar{display:none!important}
}
`;

// 悬浮阅读工具舱控制器：全站学案共用，支持分组开关、实时激活计数、Esc 与点击外部收起。
function installLessonHub() {
  const hub = document.getElementById("lesson-hub");
  const trigger = document.getElementById("btn-lesson-hub");
  const panel = document.getElementById("lesson-hub-panel");
  const badge = document.getElementById("lesson-hub-badge");
  if (!hub || !trigger || !panel) return;
  const pane = document.getElementById("mv-scroll");
  const expanded = () => trigger.getAttribute("aria-expanded") === "true";

  function setOpen(open, returnFocus = false) {
    if (open === expanded()) return;
    trigger.setAttribute("aria-expanded", String(open));
    window.__labPanel(panel, open);
    if (open) {
      panel.scrollTop = 0;
      panel.focus({ preventScroll: true });
    } else if (returnFocus) {
      trigger.focus({ preventScroll: true });
    }
  }
  function syncBadge() {
    if (!badge) return;
    const mode = pane?.dataset.readMode || "scroll";
    const readingVisible = !document.body.classList.contains("mv-alt") && mode !== "starmap";
    let count = 0;
    if (readingVisible) {
      const cloze = document.getElementById("btn-cloze");
      if (cloze && !cloze.disabled && !document.body.classList.contains("pl-no-redsheet") && cloze.getAttribute("aria-pressed") === "true") count++;
      const gl = panel.querySelector("[data-gl-toggle]");
      if (gl && gl.getAttribute("aria-pressed") === "true") count++;
      const focus = document.getElementById("btn-focus");
      if (focus && mode === "scroll" && window.innerWidth > 1180 && focus.getAttribute("aria-pressed") === "true") count++;
    }
    badge.hidden = count === 0;
    badge.textContent = String(count);
  }

  trigger.addEventListener("click", () => setOpen(!expanded()));
  panel.addEventListener("click", event => {
    const item = event.target.closest("button");
    if (!item || item.disabled) return;
    if (item.matches('[data-mv-view],[data-open-ask],[data-reset-lesson]')) {
      setOpen(false);
    } else {
      requestAnimationFrame(syncBadge);
    }
  });
  function closeOutside(event) {
    if (!expanded()) return;
    if (hub.contains(event.target)) return;
    setOpen(false);
  }
  document.addEventListener("pointerdown", closeOutside, true);
  document.addEventListener("click", closeOutside, true);
  document.addEventListener("focusin", closeOutside);
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !expanded()) return;
    event.preventDefault();
    event.stopPropagation();
    setOpen(false, true);
  }, true);

  document.addEventListener("learn:hub-sync", syncBadge);
  document.addEventListener("learn:view", () => { setOpen(false); syncBadge(); });
  document.addEventListener("learn:hints-off", syncBadge);
  window.addEventListener("learn:plugins", syncBadge);
  window.addEventListener("storage", syncBadge);
  window.addEventListener("resize", syncBadge, { passive: true });
  pane?.addEventListener("learn:read-mode", () => { setOpen(false); syncBadge(); });
  syncBadge();
}

const SECTION_PLUGINS_CSS = [
  EDGE_EAR_CSS,
  SCAFFOLD_CSS,
  SCRATCHPAD_CSS,
  DRILL_STAMPS_CSS,
  READING_FLOW_CSS,
  RED_SHEET_CSS,
  MULTIVIEW_CSS,
  LESSON_HUB_CSS,
].join("\n");

const SECTION_PLUGINS_JS = [
  EDGE_EAR_JS,
  SCAFFOLD_JS,
  SCRATCHPAD_JS,
  DRILL_STAMPS_JS,
  READING_FLOW_JS,
  RED_SHEET_JS,
  MULTIVIEW_JS,
].join("\n");

const AUTHORITY_CSS = `
.lesson-authority{margin:8px 0 30px;padding:16px 0 18px;border-block:1px solid var(--line-soft);
  font:500 14px/1.75 var(--sans);color:var(--ink);background:var(--bg);overflow-wrap:anywhere}
.lesson-authority h2{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:0 0 12px;
  font:800 17px/1.5 var(--round);color:inherit}
.lesson-authority .authority-tier{padding:3px 10px;border-radius:12px;font:700 13px/1.6 var(--sans);
  background:color-mix(in srgb,var(--accent) 12%,var(--bg));color:inherit}
.lesson-authority dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:7px 18px;margin:0}
.lesson-authority dt{font-weight:700}
.lesson-authority dd{margin:0}
.lesson-authority dd:last-child{font-weight:650}
@media(max-width:600px){
  .lesson-authority dl{display:block}
  .lesson-authority dt:not(:first-child){margin-top:10px}
}
@media print{
  .lesson-authority{break-inside:avoid;color:var(--ink);background:transparent}
}
`;

function renderAuthority(a) {
  return `<section class="lesson-authority" data-host-idx="0" data-tier="${esc(a.tier)}">
    <h2>概念权威性校验<span class="authority-tier">${esc(a.tierLabel)}</span></h2>
    <dl>
      <dt>出处</dt><dd>${esc(a.origin)}</dd>
      <dt>标准检索词</dt><dd>${a.standardTerms.map(esc).join("、")}</dd>
      <dt>适用期限</dt><dd>${esc(a.shelfLife)}</dd>
      <dt>对外与简历使用</dt><dd>${esc(a.externalUse)}</dd>
    </dl>
  </section>`;
}

const LESSON_GRAPH_CSS = `
/* 导航和搜索会立即测量正文，转场不改变内容坐标。 */
@keyframes read-appear{from{opacity:.32}to{opacity:1}}
#mv-scroll[data-read-mode].is-on{animation-name:read-appear}
.read-map{border:0;background:none;cursor:pointer;padding:2px 0;display:inline-flex;align-items:center;min-height:24px;color:var(--accent-ink,var(--accent));font:800 13px/1.4 var(--sans);text-decoration:none}
.crumb .read-map{font-size:inherit}
.read-map:hover{text-decoration:underline}
.lesson-progress{display:flex;gap:6px 12px;align-items:center;flex-wrap:wrap}
.lesson-progress button{background:none;border:0;padding:4px 0;color:var(--accent);cursor:pointer;font:700 13px/1.5 var(--sans);text-align:left;text-decoration:underline}
.lesson-progress button[hidden],[data-read-mode="node"] .lesson-progress{display:none}
.read-sheet > .lesson-progress{margin-bottom:16px}
.read-count,.read-position,.read-exits small{
  font:700 12px/1.5 var(--sans);color:var(--ink2);font-variant-numeric:tabular-nums;
}
.read-step,.read-head,.read-exit-head{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
}
.read-head,.read-step,#lesson-starmap-stage,[data-crossbridge-box][hidden]{display:none}
.read-head-title{font:800 19px/1.4 var(--round);letter-spacing:0;margin:0;outline:none}
.read-position{margin-right:8px;white-space:nowrap;color:var(--accent)}
.read-step{margin-top:40px;padding:28px 0;border-top:1px solid var(--lab-border-soft);overflow-anchor:none}
.read-step .lab-btn{min-height:50px;padding:12px 18px;white-space:normal;line-height:1.55}
.read-step [data-read-next]{flex:1 1 260px}
.read-step [data-read-next][hidden]{display:none}
.read-exits{margin-top:20px;color:var(--ink)}
.read-exit-head strong{font:800 18px/1.4 var(--round)}
.read-exits small{display:block;margin:16px 0 7px}
.read-links{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr))}
.read-hop{
  width:100%;text-align:left;cursor:pointer;font:inherit;
  display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;align-items:center;
  padding:11px 14px;border:1px solid var(--lab-border-soft);border-radius:12px;
  background:var(--lab-surface);color:var(--ink);text-decoration:none;overflow-wrap:anywhere;
}
.read-hop span{font:700 12px/1.45 var(--sans);color:var(--accent)}
.read-hop b{font:800 15px/1.4 var(--round)}
.read-hop .bridge-reason{grid-column:1/-1;color:var(--ink2);font:400 14px/1.7 var(--sans)}
.read-hop::after{content:"→";grid-column:2;grid-row:1/3;color:var(--accent)}
.read-hop:hover{border-color:var(--accent)}
@media screen{
  /* 星图全宽且顶栏通过 --sbw 补齐滚动条差值，三态切换零水平跳变。 */
  html:has(#mv-scroll.is-on[data-read-mode="starmap"]){scrollbar-gutter:auto}
  body:has(#mv-scroll.is-on[data-read-mode="starmap"]) .site-bar{padding-right:var(--sbw,0px)}
  body.has-side-drawer .app:has(#mv-scroll.is-on:not([data-read-mode="scroll"])){
    max-width:none;padding:0;grid-template-columns:minmax(0,1fr)!important;
  }
  main:has(#mv-scroll.is-on:not([data-read-mode="scroll"])){
    padding:0!important;
  }
  main:has(#mv-scroll.is-on:not([data-read-mode="scroll"])) > :is(.crumb,h1,.en,.dek,.meta){display:none}
  body.mv-alt .app:has(#mv-scroll){grid-template-columns:minmax(0,var(--read-max,760px))}
  .read-guide button:not(.is-on):hover{color:var(--ink);background:var(--accent-soft)}
  [data-read-mode="starmap"] .read-sheet,
  #lesson-blocks > .is-read-hidden{display:none!important}

  #lesson-starmap-stage.read-leaving,.read-sheet.read-leaving{
    display:block;position:fixed!important;inset:var(--topbar-h,56px) 0 0;z-index:2;
    overflow:clip;pointer-events:none;background:var(--bg);
  }
  [data-read-mode="starmap"] .read-sheet.read-leaving{display:block;margin:0 auto;top:var(--sheet-top);width:var(--sheet-width)}
  [data-read-mode="starmap"] #lesson-starmap-stage,#lesson-starmap-stage.read-leaving{
    --orbit:var(--accent);--trace:color-mix(in srgb,var(--orbit) 42%,var(--lab-border-soft));
    --paper:var(--lab-surface);
    --glow:color-mix(in srgb,var(--orbit) 8%,transparent);
    position:relative;isolation:isolate;overflow:clip;overflow-anchor:none;
    display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(160px,1fr);
    height:calc(100vh - var(--topbar-h,56px));height:calc(100dvh - var(--topbar-h,56px));
    min-height:min-content;
    background:var(--bg);
  }
  .read-banner{
    padding:12px 3% 0;display:flex;justify-content:space-between;align-items:center;
    gap:18px;pointer-events:none;
  }
  .read-banner > div:first-child{
    display:flex;align-items:center;gap:12px;min-width:0;padding:0 12px;position:relative;
    background:color-mix(in srgb,var(--paper) 88%,transparent);border-radius:15px;
    -webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);pointer-events:auto;
  }
  .read-banner .read-map{flex:none;font:700 13px var(--sans)}
  .read-banner h1{min-width:0;margin:0;font-size:clamp(16px,1.45vw,22px);letter-spacing:-.02em}
  [data-map-title]{
    display:block;width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;
    color:inherit;border:0;background:none;font:inherit;text-align:left;cursor:pointer;padding:8px 0;min-height:40px;
  }
  [data-map-title][aria-expanded="true"]{white-space:normal;overflow-wrap:anywhere}
  .read-count{color:var(--ink);font:700 14px/1.4 var(--sans);font-variant-numeric:tabular-nums}
  .read-banner .lesson-progress{flex:none}
  .read-banner [data-light-all]{font-size:12px;white-space:nowrap}
  .read-banner .lesson-progress:has([data-light-all]:not([hidden])) .read-count{display:none}
  .read-sheet .lesson-progress:has(button[hidden]){display:none}
  main:has(#mv-scroll.is-on[data-read-mode="starmap"]) > .lesson-dock{display:none}
  .read-banner .lesson-dock-l{flex:none;max-width:100%;align-items:flex-start}
  #lesson-starmap-stage .mv-seg{background:var(--paper)}
  @media(min-width:721px){#lesson-starmap-stage .mv-seg button{min-height:32px}}
  .lsm-canvas{
    position:absolute;inset:0;width:100%;height:100%;z-index:-1;
    touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;cursor:grab;
  }
  .lsm-canvas:active{cursor:grabbing}
  .lsm-canvas:focus-visible{outline:2px solid var(--orbit);outline-offset:-3px}
  .lsm-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .read-banner :is(a,button,.lesson-dock-l){pointer-events:auto}
  .lsm-controls{
    position:absolute;bottom:0;left:0;display:flex;align-items:center;gap:2px;padding:0;margin:0 3% max(8px,env(safe-area-inset-bottom));
    background:var(--paper);border:1px solid var(--trace);border-radius:14px;box-shadow:0 3px 12px #13253e12;
    color:var(--ink);font:700 13px/1 var(--sans);font-variant-numeric:tabular-nums;
  }
  .lsm-controls output{min-width:5ch;text-align:center}
  .lsm-controls button{
    min-width:40px;min-height:34px;padding:0 9px;border:0;border-radius:10px;background:transparent;
    color:inherit;cursor:pointer;font:inherit;touch-action:manipulation;
  }
  .lsm-controls button:not([data-lsm="fit"]){font-size:20px}
  .lsm-controls button:is(:hover,:focus-visible){color:var(--orbit);background:var(--glow)}
  @media(pointer:coarse){
    .lsm-controls button{min-width:44px;min-height:36px}
  }
  [data-read-mode="starmap"] .read-exits{display:none}
  /* 精读节点头部随文滚走，全局顶栏保持固定，顶部切换胶囊始终原地可见。 */
  body:has(#mv-scroll.is-on[data-read-mode="node"])::before{display:none}
  main:has(#mv-scroll.is-on[data-read-mode="node"]) > .lesson-dock{
    padding:12px 4%;margin:0;border:0;border-bottom:1px solid var(--lab-border-soft);
    border-radius:0;background:var(--bg);box-shadow:none;gap:12px;
  }
  main:has(#mv-scroll.is-on[data-read-mode="node"]) .read-head{display:flex;justify-content:flex-start;margin-right:auto}
  main:has(#mv-scroll.is-on[data-read-mode="node"]) .lesson-dock-l{order:2}
  [data-read-mode="node"]{background:var(--bg);padding:clamp(28px,5vh,52px) max(18px,4%) 56px;overflow-anchor:none}
  [data-read-mode="node"] :is(.read-sheet,.read-exits){width:min(100%,760px);margin-inline:auto}
  [data-read-mode="node"] .read-step{display:flex}
  [data-read-mode="node"] .read-exits[hidden]{display:none}
  [data-read-mode="node"] :is(.edge-unit,[data-host-idx],h2,.fx){scroll-margin-top:calc(var(--topbar-h,56px) + 24px)}
  html[data-style="brutalist"] .read-hop{
    border:2px solid var(--line);box-shadow:3px 3px 0 var(--line);border-radius:8px;
  }
  [data-palette="astrolabe"] [data-read-mode="starmap"] #lesson-starmap-stage{
    --paper:var(--astro-glass);--orbit:var(--astro-gold);--trace:var(--astro-grid);
    background:var(--astro-sky);
  }
  @media(prefers-reduced-motion:no-preference){
    html:not([data-motion="off"]) [data-read-mode="node"] .read-sheet{animation:read-appear var(--dur-mid) var(--ease-out)}
  }
  @media(max-width:1000px){
    .read-banner{gap:16px}
  }
  @media(max-width:720px){
    .read-banner{gap:6px;flex-direction:column;padding:6px 3% 0;align-items:stretch}
    .read-banner > div:first-child{gap:10px;justify-content:space-between}
    .read-banner .read-map{display:none}
    .read-banner h1{font-size:16px}
    .read-banner #sec-view-switch{align-self:flex-start}
    .read-banner .read-guide button{min-width:60px;min-height:36px}
    .read-head{gap:8px;flex-basis:auto}
    .read-head-title{font-size:17px}
    .read-step .lab-btn{width:100%}
  }
}
/* 精读是单栏布局。沿用顺读的固定星光与遮罩，去掉右栏占位和整页不透明底色。 */
@media screen and (min-width:1020px){
  @supports (mask-image:linear-gradient(#000,transparent)) or (-webkit-mask-image:linear-gradient(#000,transparent)){
    body.xa.xa-night[data-palette="astrolabe"]:has(#mv-scroll.is-on[data-read-mode="node"]) > .reading-sky{
      display:block;--rail-half:0px;
    }
    body[data-palette="astrolabe"] > .reading-sky ~ .app > main:has(#mv-scroll.is-on[data-read-mode="node"]){z-index:1}
    body[data-palette="astrolabe"] #mv-scroll[data-read-mode="node"]{background:transparent}
  }
}
@media(prefers-reduced-motion:reduce){
  #lesson-starmap-stage *,#lesson-starmap-stage{animation:none!important;transition:none!important}
}
html[data-motion="off"] :is(#lesson-starmap-stage,#lesson-starmap-stage *){animation:none!important;transition:none!important}
@media print{
  /* 浏览器直接打印学案时展开全部原块，显式 A4 视图仍打印双栏速记单。 */
  #mv-scroll.is-on[data-read-mode]{
    display:block!important;animation:none!important;background:white;color:#111;
    --bg:#fff;--card:#fff;--ink:#111;--ink2:#333;--line:#444;--line-soft:#aaa;--line-hair:#ccc;
    --xa-paper-2:#fff;--xa-paper-3:#fff;--lab-surface:#fff;--lab-surface-2:#fff;--lab-surface-3:#fff;
    --lab-border-soft:#aaa;--accent:#222;--accent-deep:#111;--accent-soft:#fff;--on-accent:#fff;
    --primary:#333;--primary-bg:#fff;--primary-ink:#111;--primary-ink-2:#111;--on-primary:#fff;
    --xa-mark:#333;--shadow:none;
  }
  #mv-scroll.is-on[data-read-mode] ~ #mv-print,
  .read-guide,#lesson-starmap-stage,.read-head,.read-step,.read-exits,.lesson-progress,
  #lesson-blocks.is-cloze strong[data-cloze]::after,#lesson-blocks.is-cloze .fx[data-cloze]::before{display:none!important}
  #lesson-blocks.is-cloze strong[data-cloze]{display:inline;background:none;border:0;color:inherit;padding:0}
  #lesson-blocks :is(.ear-host,.fx,[data-plugin-slot]){box-shadow:none!important}
  #mv-scroll .read-sheet{transform:none!important;opacity:1!important;animation:none!important}
  #lesson-blocks > .is-read-hidden:not(.is-plugin-off){display:block!important}
}
`;

function renderLessonGraph({ chapterId, blocks, courseMapHref, nextHops = [], crossBridges = [] }, lessonBlocks, title, trail) {
  const unit = chapterId.startsWith("w") ? "周" : "章";
  const lightAll = `<button type="button" data-light-all hidden aria-label="本节自测已全部通过，点亮全部内容块">全部点亮</button>`;
  const group = (title, hops) => hops.length ? `
        <div><small>${title}</small>
        <div class="read-links">${hops.map((hop) =>
          `<button type="button" class="read-hop" data-exit-group="${esc(title)}" data-href="${esc(hop.href)}" data-press><span>§${esc(hop.secId)} ${esc(hop.edgeLabel || (hop.kind === "lab" ? "Lab 支线" : "延伸学习"))}</span><b>${esc(hop.shortTitle)}</b></button>`
        ).join("")}</div></div>` : "";
  const lessons = nextHops.filter(hop => hop.kind !== "lab");
  const links = group(`同${unit}下一节`, lessons.filter(hop => hop.sameChapter)) +
    group(`跨${unit}延伸`, lessons.filter(hop => !hop.sameChapter)) +
    group("Lab 支线", nextHops.filter(hop => hop.kind === "lab"));
  const bridges = crossBridges.filter(b => b?.targetShortTitle && /^(?:\.\.\/)+[\w./-]+\.html(?:[?#].*)?$/.test(b.targetHref));
  const bridgeBox = bridges.length ? `
        <div data-crossbridge-box hidden>
          <small>跨课知识桥</small>
          <div class="read-links">${bridges.map(b => `
            <button type="button" class="read-hop" data-exit-group="跨课知识桥" data-bridge-id="${esc(b.id)}" data-href="${esc(b.targetHref)}" data-press>
              <span>${esc(b.targetCourseTitle)} ${esc(b.targetShortTitle)}</span>
              <b>${esc(b.label)}</b>
              <span class="bridge-reason">${esc(b.reason)}</span>
            </button>`).join("")}</div>
        </div>` : "";
  return `<section id="lesson-starmap-stage" aria-label="节内概念星图">
        <canvas class="lsm-canvas" tabindex="0" role="application" aria-controls="lesson-blocks"
          aria-label="节内星图，方向键切换节点和出口，回车进入，加减号缩放，0 回中"></canvas>
        <span class="lsm-live" aria-live="polite"></span>
        <header class="read-banner">
          <div>
            <button type="button" class="read-map" data-href="${esc(courseMapHref)}" aria-label="返回课程星图">← 课程星图</button>
            <h1><button type="button" aria-expanded="false" data-map-title>${esc(trail)} ${esc(title)}</button></h1>
            <div class="lesson-progress">
              <span class="read-count" aria-live="polite">0/${blocks.length}</span>
              ${lightAll}
            </div>
          </div>
        </header>
        <div class="lsm-controls" data-pz-ignore role="group" aria-label="星图缩放">
          <button type="button" data-lsm="out" aria-label="缩小" aria-keyshortcuts="-" data-press>−</button>
          <output aria-label="缩放比例">100%</output>
          <button type="button" data-lsm="in" aria-label="放大" aria-keyshortcuts="+" data-press>+</button>
          <button type="button" data-lsm="fit" aria-keyshortcuts="0" data-press>回中</button>
        </div>
      </section>
      <div class="read-sheet">
        <div class="lesson-progress">${lightAll}</div>
        ${lessonBlocks}
        <div class="read-step">
          <button type="button" class="lab-btn is-ghost" data-read-return data-press>✓ 点亮并退回本节星图</button>
          <button type="button" class="lab-btn is-accent" data-read-next data-press></button>
        </div>
      </div>
      <nav class="read-exits" aria-label="知识出口">
        <div class="read-exit-head"><strong>${nextHops.length ? "后续解锁章节" : "本节学习结束"}</strong>
          ${links ? `<button type="button" class="lab-btn is-accent" data-href="${esc(courseMapHref)}" data-press>返回课程星图 →</button>` : ""}
        </div>
        ${links || `<button type="button" class="read-hop" data-exit-group="本节终点" data-href="${esc(courseMapHref)}"><span>本节终点</span><b>返回课程星图</b></button>`}${bridgeBox}
      </nav>`;
}

// 只投影概念块与当前启用的出口。正文和原生链接留在顺读/精读的原位置。
function installLessonCanvas(stage, blocks, exits, open, createRenderer, observatory, mountReadingSky, lessonEdges) {
  const index = new Map(blocks.map((b, i) => [b.id, i]));
  const transitions = lessonEdges?.map(e => ({ from: index.get(e.from), to: index.get(e.to), label: e.label }));
  const pane = stage.closest("#mv-scroll");
  const canvas = stage.querySelector(".lsm-canvas");
  const banner = stage.querySelector(".read-banner");
  const titleButton = banner.querySelector("[data-map-title]");
  titleButton.addEventListener("click", () => {
    window.__labSwap(titleButton, () => {
      titleButton.setAttribute("aria-expanded", String(titleButton.getAttribute("aria-expanded") !== "true"));
    }, { height: true, fade: false });
  });
  const controls = stage.querySelector(".lsm-controls");
  const percent = controls.querySelector("output").firstChild;
  const live = stage.querySelector(".lsm-live");
  const renderer = createRenderer(canvas, true);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const print = matchMedia("print");
  const kinds = { concept: "概念", visual: "图解", lab: "实验", practice: "自测", review: "复习", interaction: "互动", code: "代码" };
  const scene = { nodes: [], edges: [], groups: [], branches: [], exams: [] };
  const view = { scale: 1, tx: 0, ty: 0, w: 0, h: 0 };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const pointers = new Map();
  let palette, margins, ambient, reduced, gesture, tween, timer, raf;
  let selected = -1, hovered = -1, lit = new Set();
  let top = 0, bottom = 0, width, height, active = false, ready = false, pendingFocus;
  const camera = () => ({ scale: view.scale, tx: view.tx, ty: view.ty });
  function invalidate() {
    if (active && ready && !raf) raf = requestAnimationFrame(paint);
  }
  function highlight() {
    const target = hovered >= 0 ? hovered : selected;
    for (const [i, item] of scene.nodes.entries()) {
      item.current = i === target;
      item.lit = lit.has(item.n.id);
    }
    for (const e of scene.edges) {
      e.upstream = e.to === target;
      e.hot = e.upstream || e.from === target;
      e.lit = scene.nodes[e.from].lit;
      e.opacity = e.hot ? 1 : e.lit ? .86 : .52;
    }
    invalidate();
  }
  function hover(i) {
    if (hovered === i) return;
    hovered = i;
    canvas.style.cursor = i >= 0 ? "pointer" : "";
    highlight();
  }
  function layout() {
    const compact = view.w < 720;
    const hops = [...exits.querySelectorAll(".read-hop")].filter(a => !a.closest("[data-crossbridge-box][hidden]"));
    const count = blocks.length;
    const staircase = transitions && !compact && count === 4;
    const cols = compact ? 1 : Math.min(3, count);
    const positions = count === 4 ? [[0, 0], [1, -1], [1, 1], [2, 0]] :
      count === 5 ? [[0, -1], [0, 1], [1, 0], [2, -1], [2, 1]] : null;
    width = cols * 306 + 228;
    height = 110 + Math.max(compact ? (count - 1) * 164 : 204, (hops.length - 1) * 146);
    // 四节点采用阶梯布局，给过渡文字留出两行。窄屏收成单列。
    if (transitions) {
      width = (staircase ? 2 * 462 : 0) + 306 + 228;
      height = 110 + Math.max(staircase ? 222 : (count - 1) * 204, (hops.length - 1) * 146);
    }
    scene.edges = [];
    scene.nodes = [];
    function add(x, y, id, code, shortTitle, subtitle, link, resolvedHref) {
      const n = { id, x, y, w: 228, h: 110, shortTitle, subtitle };
      const item = { n, code, href: resolvedHref || link?.href, bridge: link?.hasAttribute("data-bridge-id") };
      renderer.prepare(item);
      scene.nodes.push(item);
    }
    blocks.forEach((block, i) => {
      const [column, row] = compact ? [0, (i - (count - 1) / 2) * 164] :
        positions ? [positions[i][0], positions[i][1] * 102] : [Math.floor(i * cols / count), i % 2 ? -102 : 102];
      const x = !transitions ? column * 306 : staircase ? Math.ceil(i / 2) * 462 : 0;
      const offset = !transitions ? row : staircase ? (i < 2 ? -111 : 111) : (i - (count - 1) / 2) * 204;
      add(x, (height - 110) / 2 + offset, block.id,
        String(i + 1).padStart(2, "0") + "   " + (kinds[block.kind] || "概念"), block.title, block.blockIndices.length + " 个内容块");
    });
    hops.forEach((a, i) => {
      const title = a.querySelector("b").textContent;
      const label = a.querySelector("span")?.textContent?.trim();
      const code = (a.dataset.exitGroup || label || "本节终点").slice(0, 28);
      const rawHref = a.getAttribute("href") || a.getAttribute("data-href") || "";
      const resolvedHref = a.href || (rawHref ? new URL(rawHref, document.baseURI).href : "");
      add(width - 228, (height - 110) / 2 + (i - (hops.length - 1) / 2) * 146, resolvedHref,
        code, title, label, a, resolvedHref);
    });
    const links = transitions ? [...transitions] : [];
    for (let to = transitions ? count : 1; to < scene.nodes.length; to++) {
      links.push({ from: Math.min(to, count) - 1, to });
    }
    for (const { from, to, label } of links) {
      const a = scene.nodes[from].n, b = scene.nodes[to].n;
      if (label) {
        const horizontal = a.x !== b.x;
        const dx = horizontal ? Math.sign(b.x - a.x) * 114 : 0;
        const dy = horizontal ? 0 : Math.sign(b.y - a.y) * 55;
        const x = a.x + 114 + dx, y = a.y + 55 + dy, u = b.x + 114 - dx, v = b.y + 55 - dy;
        const cx = (x + u) / 2, cy = (y + v) / 2;
        const chars = [...label];
        const perLine = Math.ceil(chars.length / Math.ceil(chars.length / 13));
        const lines = [];
        for (let i = 0; i < chars.length; i += perLine) lines.push(chars.slice(i, i + perLine).join(""));
        const h = 20 * lines.length + 10;
        const d = `M${x} ${y} L${u} ${v}`;
        scene.edges.push({ from, to, d, path: new Path2D(d), edge: { type: "prereq", label, lines, labelPos: { x: cx, y: cy } },
          tag: renderer.box(cx - 106, cy - h / 2, 212, h, 10),
          x: Math.min(x, u, cx - 106), y: Math.min(y, v, cy - h / 2),
          w: Math.max(212, Math.abs(x - u)), h: Math.max(h, Math.abs(y - v)) });
        continue;
      }
      const x = a.x + a.w, y = a.y + 55, u = b.x, v = b.y + 55;
      const mid = u > x ? (x + u) / 2 : (y + v) / 2;
      const d = `M${x} ${y} ` + (u > x
        ? `C${mid} ${y} ${mid} ${v} ${u} ${v}`
        : `C${x + 40} ${y} ${x + 40} ${mid} ${x} ${mid} H${u} C${u - 40} ${mid} ${u - 40} ${v} ${u} ${v}`);
      scene.edges.push({ from, to, d, path: new Path2D(d), edge: { type: "prereq" },
        x: Math.min(x, u) - 40, y: Math.min(y, v) - 5, w: Math.abs(x - u) + 80, h: Math.abs(y - v) + 10 });
    }
    if (selected >= count) selected = -1;
    hover(-1);
    highlight();
    if (ready) fit(false);
  }
  function move(next, smooth = false) {
    const { scale } = next;
    next.tx = clamp(next.tx, 48 - width * scale, view.w - 48);
    next.ty = clamp(next.ty, top + 32 - height * scale, view.h - bottom - 32);
    tween = smooth && !reduced ? { start: performance.now(), from: camera(), next } : null;
    if (!tween) Object.assign(view, next);
    invalidate();
  }
  function fit(smooth) {
    const space = view.h - top - bottom;
    // 窄屏单列的回折线最多向外延伸 40 个逻辑像素，出口右侧无需预留折线。
    const compact = view.w < 720;
    const scale = clamp(Math.min((view.w - (compact ? 16 : 32)) / (width + (compact ? 40 : 64)),
      (space - (compact ? 8 : 28)) / height), .45, 1.15);
    move({ scale, tx: (view.w - scale * (width - (compact ? 40 : 0))) / 2, ty: top + (space - height * scale) / 2 }, smooth);
  }
  function zoom(x, y, factor, smooth = false) {
    const from = smooth && tween ? tween.next : view;
    const scale = clamp(from.scale * factor, .45, 2.2);
    move({ scale, tx: x - (x - from.tx) * scale / from.scale, ty: y - (y - from.ty) * scale / from.scale }, smooth);
  }
  function control(action) {
    if (action === "fit") fit(true);
    else zoom(view.w / 2, (top + view.h - bottom) / 2, action === "in" ? 1.3 : 1 / 1.3, true);
  }
  function paint(time) {
    raf = null;
    if (!active || !ready) return;
    if (tween) {
      const t = clamp((time - tween.start) / 200, 0, 1);
      for (const k of ["scale", "tx", "ty"])
        view[k] = tween.next[k] + (tween.from[k] - tween.next[k]) * (1 - t) ** 3;
      if (t === 1) tween = null;
    }
    renderer.draw(view, scene, ambient, time);
    const value = Math.round(view.scale * 100) + "%";
    if (percent.data !== value) percent.data = value;
    if (tween) invalidate();
    else if (ambient && !timer) timer = renderer.nextAmbient(time => {
      timer = null;
      if (!raf && active) {
        paint(time);
      }
    });
  }
  function measure() {
    if (!active) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const head = banner.offsetHeight + 8, foot = canvas.clientHeight - controls.offsetTop + 6;
    const changed = !ready || w !== view.w || h !== view.h || top !== head || bottom !== foot;
    const rebuild = !ready || (w < 720) !== (view.w < 720);
    view.w = w; view.h = h; top = head; bottom = foot;
    renderer.resize(w, h);
    ready = true;
    if (rebuild) layout();
    else if (changed) fit(false);
    if (pendingFocus != null) {
      reveal(pendingFocus);
      pendingFocus = null;
    }
    cancelAnimationFrame(raf);
    paint(performance.now());
  }
  function sync() {
    const reading = pane.classList.contains("is-on") && !document.hidden && !print.matches;
    const wasActive = active;
    active = reading && pane.dataset.readMode === "starmap";
    if (active && !wasActive) {
      // Hidden tabs can miss the initial size callback, or rotate offscreen.
      resize.unobserve(canvas);
      resize.observe(canvas);
    }
    if (reading && !active) margins?.resume();
    else margins?.pause();
    if (active) invalidate();
    else {
      cancelAnimationFrame(raf);
      timer?.();
      raf = timer = tween = null;
      pointers.clear();
      hover(-1);
    }
  }
  function preferences() {
    const root = document.documentElement.dataset, body = document.body.dataset;
    reduced = reduce.matches || root.motion === "off";
    const astro = body.palette === "astrolabe";
    ambient = astro && !reduced && root.ambient !== "off" && body.ambient !== "off";
    if (!ambient) { timer?.(); timer = null; }
    if (reduced && tween) move(tween.next);
    if (palette !== body.palette + "/" + root.style) {
      palette = body.palette + "/" + root.style;
      renderer.theme();
      for (const item of scene.nodes) renderer.prepare(item);
      if (astro && !margins) margins = mountReadingSky(document.body, observatory);
      if (!astro && margins) { margins.destroy(); margins = null; }
    }
    sync();
  }
  const resize = new ResizeObserver(measure);
  for (const el of [canvas, banner, controls]) resize.observe(el);
  const prefs = new MutationObserver(preferences);
  prefs.observe(document.body, { attributeFilter: ["data-palette", "data-ambient"] });
  prefs.observe(document.documentElement, { attributeFilter: ["data-style", "data-motion", "data-ambient"] });
  reduce.addEventListener("change", preferences);
  print.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("contextrestored", invalidate);
  preferences();
  document.fonts.ready.then(() => {
    for (const item of scene.nodes) renderer.prepare(item);
    invalidate();
  });

  const local = e => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  function hit(point) {
    const x = (point.x - view.tx) / view.scale, y = (point.y - view.ty) / view.scale;
    return scene.nodes.findIndex(({ n }) => x >= n.x && x <= n.x + n.w && y >= n.y && y <= n.y + n.h);
  }
  function project(i) {
    const n = scene.nodes[i]?.n;
    if (!n) return null;
    const r = canvas.getBoundingClientRect();
    const x = r.x + view.tx + n.x * view.scale, y = r.y + view.ty + n.y * view.scale;
    const width = n.w * view.scale, height = n.h * view.scale;
    return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height };
  }
  function activate(i) {
    if (i < 0) return;
    selected = i;
    if (i < blocks.length) open(i);
    else location.assign(scene.nodes[i].href);
  }
  function centroid() {
    const [a, b] = pointers.values();
    if (!b) return a;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  function rebase(drag) {
    gesture = { ...camera(), ...centroid(), drag };
  }
  canvas.addEventListener("pointerdown", e => {
    if (e.button !== 0 || pointers.size >= 2) return;
    tween = null;
    hover(-1);
    if (e.isTrusted) canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, local(e));
    rebase(pointers.size === 2);
  });
  canvas.addEventListener("pointermove", e => {
    const point = local(e);
    if (!pointers.has(e.pointerId)) {
      if (!pointers.size && !e.buttons && e.pointerType !== "touch") hover(hit(point));
      return;
    }
    pointers.set(e.pointerId, point);
    const { x, y, distance } = centroid();
    const g = gesture;
    if (distance) {
      const scale = clamp(g.scale * distance / g.distance, .45, 2.2);
      move({ scale, tx: x - (g.x - g.tx) * scale / g.scale, ty: y - (g.y - g.ty) * scale / g.scale });
    } else if (g.drag || Math.hypot(x - g.x, y - g.y) > 6) {
      g.drag = true;
      move({ scale: g.scale, tx: g.tx + x - g.x, ty: g.ty + y - g.y });
    }
  });
  canvas.addEventListener("pointerleave", () => hover(-1));
  function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) return rebase(true);
    const point = local(e);
    if (e.type === "pointerup" && !gesture.drag && Math.hypot(point.x - gesture.x, point.y - gesture.y) <= 6 &&
        hit(gesture) === hit(point)) activate(hit(point));
  }
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, release);
  canvas.addEventListener("wheel", e => {
    e.preventDefault();
    const { x, y } = local(e);
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.h : 1);
    zoom(x, y, Math.exp(-delta * (e.ctrlKey ? .008 : .0016)));
  }, { passive: false });
  canvas.addEventListener("dblclick", e => {
    const { x, y } = local(e);
    zoom(x, y, 1.6, true);
  });
  controls.addEventListener("click", e => {
    if (e.target.dataset.lsm) control(e.target.dataset.lsm);
  });
  function reveal(i) {
    // Direct ?node= links can enter reading before the first visible map.
    if (!ready) { pendingFocus = i; return; }
    const item = scene.nodes[i];
    if (!item) return;
    selected = i;
    hovered = -1;
    highlight();
    canvas.focus({ preventScroll: true });
    live.textContent = [item.code, item.n.shortTitle, item.href ? item.sub : item.lit ? "已点亮" : "未学"].join("，");
    const { x, y, w, h } = item.n;
    const { tx, ty, scale } = view;
    if (tx + x * scale < 12 || tx + (x + w) * scale > view.w - 12 ||
        ty + y * scale < top || ty + (y + h) * scale > view.h - bottom) {
      move({ scale, tx: view.w / 2 - (x + w / 2) * scale, ty: (view.h + top - bottom) / 2 - (y + h / 2) * scale }, true);
    }
  }
  canvas.addEventListener("focus", () => {
    if (canvas.matches(":focus-visible") && selected < 0 && !pointers.size) reveal(0);
  });
  window.addEventListener("keydown", e => {
    if (!active || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        e.target.closest?.("input,textarea,select,[contenteditable]") ||
        document.querySelector("dialog[open],.ask-drawer.is-open,body.is-side-open")) return;
    const action = { "+": "in", "=": "in", "-": "out", "0": "fit" }[e.key];
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (action) control(action);
    else if (e.target !== canvas) return;
    else if (step) reveal(clamp(selected + step, 0, scene.nodes.length - 1));
    else if (e.key === "Enter" || e.key === " ") activate(Math.max(0, selected));
    else return;
    e.preventDefault();
  });
  window.__learnLessonMap = Object.freeze({
    get scale() { return view.scale; }, get tx() { return view.tx; }, get ty() { return view.ty; },
    get camera() { return camera(); },
    getNodeRect: i => i >= 0 && i < blocks.length ? project(i) : null,
    getExitRect: i => i >= 0 ? project(blocks.length + i) : null,
    get nodes() { return blocks.map(({ id, title }) => ({ id, title, lit: lit.has(id) })); },
    get edges() { return scene.edges.map(({ from, to, d, hot, upstream, edge }) => ({ from, to, d, hot, upstream, label: edge.label })); },
    get exits() { return scene.nodes.slice(blocks.length).map(({ href, code, bridge }) => ({ href, code, bridge })); },
    stats: () => ({ ...renderer.stats(), selected, hovered, ambient, paused: !active, pending: !!raf,
      timer: !!timer, animating: !!tween, edges: scene.edges.length, hot: scene.edges.filter(e => e.hot).length }),
  });
  return { sync, layout, reveal, progress(done) { lit = done; highlight(); } };
}

// 只在有图学案中内联。概念块使用稳定 id，正文、搜索和纸耳始终使用原始下标。
function initLessonGraph({ courseId, id, nodeId, storageKey, blocks, ledgerKeys, lessonEdges }, installCanvas, createRenderer, observatory, mountReadingSky) {
  const pane = document.getElementById("mv-scroll");
  const content = document.getElementById("lesson-blocks");
  const dock = document.querySelector(".lesson-dock");
  const dockLeft = dock.querySelector(".lesson-dock-l");
  const topbarSlot = document.getElementById("sec-topbar-slot");
  const viewSwitch = document.getElementById("sec-view-switch");
  const desktopNav = matchMedia("(min-width: 1024px)");
  const heading = dock.querySelector(".read-head-title");
  const stage = pane.querySelector("#lesson-starmap-stage");
  const exits = pane.querySelector(".read-exits");
  const mapView = installCanvas(stage, blocks, exits, openNode, createRenderer, observatory, mountReadingSky, lessonEdges);
  const modes = viewSwitch ? viewSwitch.querySelectorAll("[data-read-to]") : [];
  const sheet = pane.querySelector(".read-sheet");
  const next = sheet.querySelector("[data-read-next]");
  const store = window.LearnStore;
  const siteBar = document.querySelector(".site-bar");
  let current = 0;
  function syncScrollbarGutter() {
    if (!siteBar || pane.dataset.readMode === "starmap") return;
    const sbw = Math.max(0, window.innerWidth - siteBar.getBoundingClientRect().width);
    document.documentElement.style.setProperty("--sbw", sbw + "px");
  }
  syncScrollbarGutter();
  window.addEventListener("resize", syncScrollbarGutter, { passive: true });
  const bridgeBox = exits.querySelector("[data-crossbridge-box]");
  if (bridgeBox) {
    const syncBridges = plugins => {
      if (plugins.crossbridge === false) {
        if (!bridgeBox.isConnected) return;
        bridgeBox.remove();
      } else if (!bridgeBox.isConnected || bridgeBox.hidden) {
        bridgeBox.hidden = false;
        exits.append(bridgeBox);
      } else return;
      mapView.layout();
    };
    store.watchPlugins(courseId, syncBridges);
    syncBridges(store.getPlugins(courseId));
  }
  function currentProgress() {
    const record = store.getNode(storageKey);
    return record?.deletedAt == null ? record : null;
  }
  const drillKeys = [...content.querySelectorAll("[data-drill]")].map(el => id + "::" + el.dataset.drill);
  store.registerProgressNodes([{ id, courseId, nodeId, storageKey, evidence: { ledgerKeys } }]);
  function refreshProgress() {
    const done = new Set(currentProgress()?.completedBlocks);
    const count = blocks.filter(block => done.has(block.id)).length;
    const ledger = store.getLedger();
    const ok = drillKeys.filter(key => ledger[key]?.state === "ok").length;
    const fraction = count + "/" + blocks.length;
    const tests = drillKeys.length ? "，自测掌握 " + ok + "/" + drillKeys.length : "";
    for (const el of document.querySelectorAll(".read-count,[data-read-progress]")) {
      el.textContent = (stage.contains(el) ? "" : "已点亮 ") + fraction;
      el.setAttribute("aria-label", "已点亮 " + fraction + tests);
    }
    const canLight = drillKeys.length > 0 && ok === drillKeys.length && count < blocks.length;
    pane.querySelectorAll("[data-light-all]").forEach(btn => { btn.hidden = !canLight; });
    mapView.progress(done);
    return canLight;
  }
  pane.querySelectorAll("[data-light-all]").forEach(btn => btn.addEventListener("click", () => {
    if (refreshProgress()) finish(false, true);
  }));
  document.addEventListener("learn:ledger", refreshProgress);
  document.querySelector("[data-reset-lesson]")?.addEventListener("click", () => {
    if (!confirm("重学本节？本节进度和关联练习记录将重置，记忆卡与笔记保留。")) return;
    const result = store.resetLessonProgress(courseId, nodeId, storageKey);
    if (result.ok) return location.reload();
    window.__labToast("重置失败，请检查本地存储");
  });

  function syncScratchpads() {
    // 活图自行监听 learn:read-mode 和打印布局，草稿纸只调整可见的实例。
    content.querySelectorAll(".scratch-wrap").forEach(pad => {
      if (pad._inited && pad._resize && pad.getClientRects().length) pad._resize();
    });
  }

  // 桌面 >=1024px 统一驻留顶栏中央；窄屏 <1024px 在星图 banner 与顺读/精读头间搬移单一控件。
  function placeTools() {
    if (!viewSwitch) return;
    if (desktopNav.matches) {
      if (topbarSlot && viewSwitch.parentElement !== topbarSlot) topbarSlot.append(viewSwitch);
    } else {
      const onMap = pane.classList.contains("is-on") && pane.dataset.readMode === "starmap";
      const target = onMap ? stage.querySelector(".read-banner") : dockLeft;
      if (target && viewSwitch.parentElement !== target) target.append(viewSwitch);
    }
    window.__labSyncSlider?.(viewSwitch, true);
  }
  desktopNav.addEventListener("change", placeTools);

  // 红板只维护可见的遮罩。收起原块前记下已掀开的项，在宿主重新显示时还给插件。
  const revealed = new Set();
  function filterContent(indices) {
    const cloze = content.classList.contains("is-cloze");
    if (!cloze) revealed.clear();
    for (const el of content.children) {
      const idx = Number(el.dataset.hostIdx ?? el.dataset.idx);
      const hide = indices != null && !indices.includes(idx);
      if (hide === el.hidden) continue;
      if (hide) {
        el.querySelector('.ear-trigger[aria-expanded="true"]')?.click();
        if (cloze) el.querySelectorAll("[data-cloze].is-peek").forEach(item => revealed.add(item));
      }
      el.classList.toggle("is-read-hidden", hide);
      el.hidden = hide;
      el.toggleAttribute("inert", hide);
    }
    for (const item of revealed) {
      if (!item.closest(".is-read-hidden")) {
        item.classList.add("is-peek");
        revealed.delete(item);
      }
    }
  }
  document.getElementById("btn-cloze")?.addEventListener("click", () => revealed.clear());

  const ordinal = n => String(n).padStart(2, "0");
  const nodeTitle = index => blocks[index].title;

  // 搜索在返回后立刻测量正文，显隐必须同步完成，滚动由调用者决定。
  let swap, scrollPosition = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function finishSwap() {
    if (!swap) return;
    for (const animation of swap) animation.cancel();
    swap = null;
    stage.classList.remove("read-leaving");
    sheet.classList.remove("read-leaving");
    if (pane.dataset.readMode === "starmap") filterContent([]);
  }
  reduce.addEventListener("change", finishSwap);
  document.addEventListener("lab:motion", finishSwap);
  function show(mode, index = -1, instant = false) {
    finishSwap();
    const previous = pane.dataset.readMode;
    const crossfade = !instant && previous !== mode && ![previous, mode].includes("node") &&
      !reduce.matches && document.documentElement.dataset.motion !== "off" && pane.classList.contains("is-on");
    const leaving = mode === "starmap" ? sheet : stage;
    if (crossfade) {
      const rect = leaving.getBoundingClientRect();
      leaving.style.setProperty("--sheet-width", rect.width + "px");
      leaving.style.setProperty("--sheet-top", rect.top + "px");
      leaving.classList.add("read-leaving");
    }
    const map = mode === "starmap";
    const open = mode === "node";
    if (open) current = index;
    pane.dataset.readMode = mode;
    if (open) pane.dataset.readBlock = blocks[current].id;
    else delete pane.dataset.readBlock;
    placeTools();
    // Reparenting cancels CSS transitions. Seed the old stop in the new
    // coordinate system before toggling either button.
    if (crossfade) window.__labSyncSlider(modes[0], true);
    stage.toggleAttribute("inert", !map);
    sheet.toggleAttribute("inert", map);
    exits.hidden = map || (open && current < blocks.length - 1);
    if (!map || !crossfade) filterContent(open ? blocks[current].blockIndices : map ? [] : null);
    if (open) {
      heading.querySelector(".read-position").textContent = ordinal(current + 1) + "/" + ordinal(blocks.length);
      heading.querySelector(".read-title").textContent = nodeTitle(current);
      next.hidden = !blocks[current + 1];
      if (!next.hidden) next.textContent = "点亮并继续下一节点 " + ordinal(current + 2) + " " + nodeTitle(current + 1) + " →";
    }
    modes.forEach(button => {
      const on = button.dataset.readTo === (open ? "starmap" : mode);
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", String(on));
    });
    if (modes[0]) window.__labSyncSlider(modes[0], instant);
    mapView.sync();
    if (crossfade) {
      const options = { duration: 220, easing: "cubic-bezier(.22,1,.36,1)" };
      const solid = { opacity: 1, transform: "none" };
      const faded = { opacity: 0, transform: "scale(.988)" };
      const out = leaving.animate([solid, faded], options);
      const into = (map ? stage : sheet).animate([faded, solid], options);
      swap = [out, into];
      out.onfinish = () => { if (swap?.[0] === out) finishSwap(); };
    }
    pane.dispatchEvent(new CustomEvent("learn:read-mode"));
    if (!instant && !map) requestAnimationFrame(syncScratchpads);
  }

  window.__labSetReadMode = function(mode) {
    if (mode === "focus") mode = "starmap";
    if (mode !== "scroll" && mode !== "starmap") return;
    try { localStorage.setItem("learn-read-mode", mode); } catch {}
    show(mode);
  };
  window.__labRevealBlock = function(blockIdx) {
    if (!pane.classList.contains("is-on")) document.querySelector('[data-mv-view="scroll"]').click();
    if (pane.dataset.readMode !== "scroll" && content.querySelector('.edge-unit[data-idx="' + Number(blockIdx) + '"]')) {
      show("scroll");
    }
  };

  function goTop() {
    window.__labScrollTo(0, { duration: 260 });
  }
  function findNodeAnchor(nodeIndex) {
    const blk = blocks[nodeIndex];
    if (!blk) return null;
    const byStage = document.getElementById("st-node-" + (nodeIndex + 1));
    if (byStage) return byStage;
    const firstIdx = blk.blockIndices?.[0];
    if (firstIdx == null) return null;
    return content.querySelector('.edge-unit[data-idx="' + firstIdx + '"], [data-host-idx="' + firstIdx + '"]');
  }
  function scrollToNodeHeading(nodeIndex) {
    const target = findNodeAnchor(nodeIndex);
    if (!target) return goTop();
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const bar = document.querySelector(".site-bar");
    const mobBar = document.querySelector(".mob-stage-bar");
    const barBottom = bar ? bar.getBoundingClientRect().bottom : 56;
    const safeTop = barBottom + (mobBar && mobBar.offsetHeight ? mobBar.offsetHeight : 0);
    const offset = Math.max(margin, safeTop + 16);
    const dest = Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset);
    window.scrollTo({ top: dest, behavior: "instant" });
  }
  function openNode(index) {
    show("node", index);
    heading.focus({ preventScroll: true });
    goTop();
  }
  function closeNode() {
    show("starmap");
    mapView.reveal(current);
    goTop();
  }
  modes.forEach(button => button.addEventListener("click", () => {
    const mode = button.dataset.readTo;
    if (document.body.classList.contains("mv-alt")) {
      document.querySelector('[data-mv-view="scroll"]')?.click();
    }
    const prevMode = pane.dataset.readMode;
    if (mode === prevMode) return;
    if (prevMode === "node" && mode === "starmap") {
      closeNode();
      return;
    }
    if (prevMode === "node" && mode === "scroll") {
      window.__labSetReadMode("scroll");
      button.focus({ preventScroll: true });
      scrollToNodeHeading(current);
      return;
    }
    if (prevMode === "scroll") scrollPosition = scrollY;
    const restore = mode === "scroll" && prevMode === "starmap";
    window.__labSetReadMode(mode);
    button.focus({ preventScroll: true });
    if (restore) window.scrollTo({ top: scrollPosition, behavior: "instant" });
    else goTop();
  }));
  dock.querySelector("[data-read-close]").addEventListener("click", () => closeNode());
  window.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || pane.dataset.readMode !== "node" || !pane.classList.contains("is-on")) return;
    if (document.querySelector("dialog[open],.ear-popover.is-open,.ask-drawer.is-open,body.is-side-open,#lesson-hub-panel:not([hidden])") ||
        event.target.closest?.("input,textarea,[contenteditable]")) return;
    closeNode();
  }, true);

  function finish(advance, all = false) {
    const record = currentProgress();
    const done = new Set(record?.completedBlocks);
    if (all) blocks.forEach(block => done.add(block.id));
    else done.add(blocks[current].id);
    const complete = blocks.every(block => done.has(block.id));
    const mastered = complete || record?.status === "mastered";
    const saved = store.upsertNode(storageKey, {
      courseId, nodeId, completedBlocks: [...done], status: mastered ? "mastered" : "learning", visitedAt: Date.now(),
    });
    if (!saved || saved.ok === false) {
      window.__learnToast?.("进度暂时无法保存，请检查浏览器存储");
      refreshProgress();
      return;
    }
    if (complete) {
      try { sessionStorage.setItem("learn.skillmap.justLit." + courseId, id); } catch {}
      window.__learnToast?.("本节已点亮");
    }
    refreshProgress();
    if (all) return;
    if (advance && current + 1 < blocks.length) openNode(current + 1);
    else closeNode();
  }
  sheet.querySelector("[data-read-return]").addEventListener("click", () => finish(false));
  next.addEventListener("click", () => finish(true));
  window.addEventListener("learn:nodes", event => {
    if (event.detail?.keys?.includes(storageKey)) refreshProgress();
  });
  window.addEventListener("storage", event => {
    if (event.key === "learn.nodes.v1" || event.key === "learn.ledger.v1" || event.key === null) refreshProgress();
  });
  window.addEventListener("pageshow", event => { if (event.persisted) refreshProgress(); });
  document.addEventListener("learn:view", event => {
    finishSwap();
    placeTools();
    mapView.sync();
    if (event.detail === "scroll") {
      window.__labSyncSlider(modes[0], true);
      if (pane.dataset.readMode !== "starmap") requestAnimationFrame(syncScratchpads);
    }
  });

  const requested = new URLSearchParams(location.search).get("node");
  const index = blocks.findIndex(block => block.id === requested);
  let scroll = matchMedia("(max-width:720px)").matches;
  try { scroll ||= localStorage.getItem("learn-read-mode") === "scroll"; } catch {}
  refreshProgress();
  if (/^#card-\d+/.test(location.hash)) show("scroll", -1, true);
  else if (index >= 0) openNode(index);
  else show(scroll ? "scroll" : "starmap", -1, true);
  store.upsertNode(storageKey, { visitedAt: Date.now() });
}

export function renderSectionPage({
  course,
  chapter,
  section,
  content,
  prev,
  next,
  askFor,
  sectionAsks = [],
  examsList = [],
  hasGlossary = false,
  glossaryItems = [],
  lessonGraph = null,
  math,
  katexCss,
  baseCss,
  probesHtml,
}) {
  const { K, rich, hrich, paras, blockText } = math;
  const m = content.meta;
  const { stages, anchorByBlockIdx } = deriveStages(content.blocks || [], inferArchetype(course), lessonGraph?.blocks);
  const trail = `§${section.id}`;

  const hasAnatomy = Boolean(content.formulaAnatomy || content.liateLab);
  const hasFigure = Boolean(content.livingFigure && content.livingFigure.preset);
  const hasAsk = Array.isArray(sectionAsks) && sectionAsks.length > 0;
  const blocksArr = content.blocks || [];
  const hasCode = blocksArr.some((b) =>
    b.type === "code" ||
    (b.type === "example" && (b.code || (b.answer || []).some((a) => String(a.text || "").includes("```"))))
  );
  const hasTrace = blocksArr.some((b) => b.type === "trace");
  const hasDiagram = blocksArr.some((b) => b.type === "diagram");
  const hasBioVisual = blocksArr.some((b) => b.type === "bioVisual");
  const isOpenLayout = Boolean(m && m.layout === "open");
  const hasOpenNarrative = isOpenLayout || blocksArr.some((b) =>
    b.type === "narrative" || b.type === "codeDissect" || b.type === "premiseTest" || b.type === "proofSteps" || b.type === "redPen" || b.type === "labControl" || b.type === "bioOutput"
  );

  const afterSlot = new Map();
  const pushAfter = (idx, html) => {
    if (!html) return;
    if (!afterSlot.has(idx)) afterSlot.set(idx, []);
    afterSlot.get(idx).push(lessonGraph ? html.replace(/^<section /, `<section data-host-idx="${idx}" `) : html);
  };
  if (content.formulaAnatomy) {
    const at = Number.isInteger(content.formulaAnatomy.insertAfterBlock) ? content.formulaAnatomy.insertAfterBlock : 2;
    pushAfter(at, renderFormulaAnatomy(content.formulaAnatomy, { K, rich }));
  }
  if (content.liateLab) {
    const at = Number.isInteger(content.liateLab.insertAfterBlock) ? content.liateLab.insertAfterBlock : 5;
    pushAfter(at, renderLiateLab(content.liateLab, { K, rich }));
  }
  if (hasFigure) {
    const at = Number.isInteger(content.livingFigure.insertAfterBlock) ? content.livingFigure.insertAfterBlock : 3;
    pushAfter(at, renderLivingFigure(content.livingFigure, { K, rich }));
  }

  let exCounter = 0;
  let drillCounter = 0;
  let traceCounter = 0;
  let diagramCounter = 0;
  let totalDrills = 0;

  const RENDER = {
    tip: (b) => `<div class="tip"><div class="lbl">${rich(b.label || "一句话")}</div>${paras(rich(b.text))}</div>`,

    formula: (b) => {
      const split = (tex) => {
        const s = String(tex);
        const out = [];
        let buf = "";
        let envDepth = 0;
        for (let i = 0; i < s.length; ) {
          if (s.startsWith("\\begin{", i)) {
            envDepth++;
            buf += "\\begin{";
            i += 7;
            continue;
          }
          if (s.startsWith("\\end{", i)) {
            envDepth = Math.max(0, envDepth - 1);
            buf += "\\end{";
            i += 5;
            continue;
          }
          if (envDepth === 0) {
            if (s.startsWith("\\qquad", i) && !/[a-zA-Z]/.test(s[i + 6] || "")) {
              out.push(buf);
              buf = "";
              i += 6;
              continue;
            }
            if (s.startsWith("\\quad", i) && !/[a-zA-Z]/.test(s[i + 5] || "")) {
              out.push(buf);
              buf = "";
              i += 5;
              continue;
            }
          }
          buf += s[i++];
        }
        out.push(buf);
        return out.map((x) => x.replace(/^[\s,]+|[\s,]+$/g, "")).filter(Boolean);
      };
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
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      ${paras(rich(b.text))}
      ${b.sub ? paras(rich(b.sub), "sub") : ""}
    </section>`,

    goals: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "本节目标")}</div>
      <ul class="goals">${b.items.map((i) => `<li>${rich(i)}</li>`).join("")}</ul>
    </section>`,

    steps: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "手把手")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      <ol class="steps">${b.steps.map(normalizeStep).map(s => `<li><b>${rich(s.b)}</b>${rich(s.text)}</li>`).join("")}</ol>
    </section>`,

    example: (b) => renderScaffoldExample(b, ++exCounter, { K, rich }),

    pit: (b) => `<section class="card pitcard">
      <div class="lbl">${rich(b.label || "坑")}</div>
      <h2>${hrich(b.title)}</h2>
      <p>${rich(b.text)}</p>
      ${b.sub ? `<p class="sub">${rich(b.sub)}</p>` : ""}
    </section>`,

    pitlist: (b) => `<section class="card pitcard">
      <div class="lbl">${rich(b.label || "坑")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      ${b.items
        .map(
          (it, i) => `<div style="margin:14px 0${i === 0 ? ";margin-top:6px" : ""}">
        <p style="margin:0 0 2px"><b>${i + 1}. ${hrich(it.title)}</b></p>
        <p class="sub">${rich(it.text)}</p>
      </div>`
        )
        .join("")}
    </section>`,

    drill: (b) => {
      totalDrills += (b.items || []).length;
      return renderDrillBlock(b, ++drillCounter, { rich, hrich });
    },

    table: (b, i) => renderTableBlock(b, i, { rich, hrich }),

    recap: (b) => `<section class="card recap">
      <div class="lbl">${rich(b.label || "一页速记")}</div>
      ${b.title ? `<h2 style="color:var(--on-accent)">${hrich(b.title)}</h2>` : ""}
      <ul>${b.items.map((it) => `<li>${rich(it)}</li>`).join("")}</ul>
    </section>`,

    glossary: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "核心术语与前提")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:8px">
        ${(b.items || [])
          .map(
            (it) => `<div style="padding:11px 13px;border:1.5px solid var(--lab-border-soft);border-radius:12px;background:var(--lab-surface-2)">
          <div style="font:800 14px/1.35 var(--round);color:var(--ink);margin-bottom:4px">${hrich(it.term)}</div>
          <div style="font-size:.92em;line-height:1.7;color:var(--ink2)">${rich(it.def)}</div>
          ${it.warn ? `<div style="margin-top:5px;font:700 12px/1.5 var(--sans);color:var(--xa-mark)">前提/易坑：${rich(it.warn)}</div>` : ""}
        </div>`
          )
          .join("")}
      </div>
    </section>`,

    code: (b) => renderCodeBlock(b, { rich, hrich }),
    trace: (b) => renderTraceStepper(b, ++traceCounter, { rich, hrich }),
    diagram: (b) => renderDiagramBlock(b, ++diagramCounter, { rich, hrich }),
    narrative: (b, idx) => renderNarrativeBlock(b, idx, { rich, hrich, railGlosses: course.id === "learn-with-ai" && hasGlossary }),
    codeDissect: (b) => renderCodeDissectBlock(b, { rich, hrich }),
    premiseTest: (b) => renderPremiseTestBlock(b, { K, rich, hrich }),
    proofSteps: (b) => renderProofStepsBlock(b, { rich, hrich }),
    redPen: (b) => renderRedPenBlock(b, { rich, hrich }),
    labControl: (b) => renderLabControlBlock(b, { rich, hrich }),
    bioVisual: (b) => renderBioVisualBlock(b, { rich, hrich }),
    bioOutput: (b) => renderBioOutputBlock(b, { rich, hrich, glossaryHref: hasGlossary ? "../../glossary.html" : "", blocks: content.blocks || [] }),
  };

  const body = (content.blocks || [])
    .map((b, i) => {
      let html = (RENDER[b.type] || (() => ""))(b, i);
      if (!html) return "";
      const asks = askFor(course.id, chapter.id, section.id, i);
      if (asks.length) {
        const isLong = html.length > LONG_CARD_CHARS;
        const badge = isLong ? askBadge(asks) : "";
        html = html.replace(/<section class="([^"]*)">/, '<section class="$1 ask-card">');
        if (badge) {
          const firstClose = html.indexOf(">");
          html = html.slice(0, firstClose + 1) + badge + html.slice(firstClose + 1);
        }
        const foot = askFoot(asks);
        const last = html.lastIndexOf("</section>");
        html = last >= 0 ? html.slice(0, last) + foot + html.slice(last) : html + foot;
      }
      const stId = anchorByBlockIdx.get(i);
      const stageAttr = stId ? ` id="${stId}" data-stage-anchor="${stId}"` : "";
      const wrapped = wrapWithEdgeEar(html, i, stageAttr, { quiet: isOpenLayout });
      const extras = afterSlot.get(i);
      return extras ? wrapped + "\n" + extras.join("\n") : wrapped;
    })
    .filter(Boolean)
    .join("\n");

  // 工程学案常用中文叙述。只为本节词汇匹配中文全称，跳过既有夹注与代码。
  const inlineItems = course.id === "learn-with-ai"
    ? glossaryItems.filter(it => it.appearances.some(a => a.secId === section.id && a.chId === chapter.id))
        .map(it => ({ ...it, inlineZh: it.zhRaw.split("（")[0] }))
    : glossaryItems;
  const annotated = autoGlossary(body, inlineItems);
  const l3CssParts = [];
  const l3JsParts = [];
  if (content.authority) l3CssParts.push(AUTHORITY_CSS);
  if (content.blocks.some(b => b.type === "table" && b.collapsible && b.rows.length > (b.initialRows ?? 2))) {
    l3CssParts.push(HISTORY_CSS);
    l3JsParts.push(HISTORY_JS);
  }
  if (hasAnatomy) {
    l3CssParts.push(FORMULA_ANATOMY_CSS);
    l3JsParts.push(FORMULA_ANATOMY_JS);
  }
  if (hasFigure) {
    l3CssParts.push(LIVING_FIGURES_CSS);
    if (content.livingFigure.preset === "binaryHeap") l3JsParts.push(BINARY_HEAP_JS);
    l3JsParts.push(LIVING_FIGURES_JS);
  }
  if (hasAsk) {
    l3CssParts.push(AI_COMPANION_CSS);
    l3JsParts.push(AI_COMPANION_JS);
  }
  if (hasCode || hasTrace || hasOpenNarrative) {
    l3CssParts.push(CODE_BLOCK_CSS);
  }
  if (hasCode) {
    l3JsParts.push(CODE_BLOCK_JS);
  }
  if (hasTrace) {
    l3CssParts.push(TRACE_STEPPER_CSS);
    l3JsParts.push(TRACE_STEPPER_JS);
  }
  if (hasDiagram || hasBioVisual) {
    l3CssParts.push(PAN_ZOOM_CSS);
    l3JsParts.push(PAN_ZOOM_JS);
  }
  if (hasDiagram) {
    l3CssParts.push(DIAGRAM_CSS);
    l3JsParts.push(DIAGRAM_JS);
  }
  if (hasBioVisual) {
    l3CssParts.push(BIO_VISUALS_CSS);
    l3JsParts.push(BIO_VISUALS_JS);
  }
  if (hasOpenNarrative || annotated.terms.length) {
    l3CssParts.push(OPEN_NARRATIVE_CSS);
    l3JsParts.push(OPEN_NARRATIVE_JS);
  }
  let mapData = "";
  // 等插图、画布等插件按正常宽度完成初始化，再按概念块收起正文。
  if (lessonGraph) {
    const { courseId, id, nodeId, storageKey, blocks } = lessonGraph;
    const data = { courseId, id, nodeId, storageKey, ledgerKeys: lessonGraph.ledgerKeys, blocks: blocks.map(({ id, blockIndices, kind, title }) => ({ id, blockIndices, kind, title })) };
    if (content.lessonEdges) data.lessonEdges = content.lessonEdges;
    mapData = `<script type="application/json" id="lesson-map-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
    l3CssParts.push(LESSON_GRAPH_CSS);
    l3JsParts.push(`(${initLessonGraph.toString()})(JSON.parse(document.getElementById("lesson-map-data").textContent), ${installLessonCanvas.toString()}, ${createMapRenderer.toString()}, ${observatory.toString()}, ${mountReadingSky.toString()});`);
  } else {
    l3JsParts.push(READING_SKY_JS);
  }
  l3JsParts.push(`(${installLessonHub.toString()})();`);
  const askDrawerHtml = hasAsk ? renderAiCompanionDrawer(sectionAsks, { K }) : "";
  const lastVisitJs = `(function(){try{localStorage.setItem("learn.lastSection",JSON.stringify({courseId:${JSON.stringify(course.id)},sec:${JSON.stringify(section.id)},label:${JSON.stringify("§" + section.id + " " + section.title)},href:${JSON.stringify(`courses/${course.id}/${chapter.id}/${section.id}/index.html`)},courseRelHref:${JSON.stringify(`${chapter.id}/${section.id}/index.html`)}}));}catch(e){}})();`;

  const flashcards = extractFlashcards(content, { K, rich, hrich });
  const a4Html = renderA4Sheet(course, chapter, section, content, { K, rich, hrich });
  const copySrc = JSON.stringify((content.blocks || []).map((b) => blockText(b)));
  const metaSrc = JSON.stringify({
    lessonId: `${course.id}/${chapter.id}/${section.id}`,
    courseId: course.id,
    secId: section.id,
    href: `courses/${course.id}/${chapter.id}/${section.id}/index.html`,
    head:
      "我在自学" +
      course.title +
      (course.titleEn ? "（" + course.titleEn + "）" : "") +
      (course.textbook ? "，教材 " + course.textbook : "") +
      "。\n" +
      "当前是" +
      chapter.title +
      "，" +
      section.id +
      " " +
      section.title +
      (section.titleEn ? "（" + section.titleEn + "）" : "") +
      "。",
    course: course.title,
    section: section.id + " " + section.title,
    minutes: Number(m.minutes || 30),
  });

  const mobStageBar = stages.length
    ? `<nav class="mob-stage-bar${lessonGraph ? " is-node-track" : ""}" aria-label="本节阶段航图">
      <span class="mob-stage-pct" id="mob-pct-num">0%</span>
      <ul class="mob-stage-track" id="stage-list-mob" data-drag-scroll data-scroll-fade>${renderStageListItems(stages)}</ul>
    </nav>`
    : "";

  const neighbors = `<nav class="lesson-neighbors" aria-label="按课程顺序阅读">
    ${prev ? `<button type="button" data-href="${REL}${esc(prev.href)}">← 上一节 §${esc(prev.id)}</button>` : "<span>已是第一节</span>"}
    ${next ? `<button type="button" data-href="${REL}${esc(next.href)}">下一节 §${esc(next.id)} →</button>` : "<span>已是最后一节</span>"}
  </nav>`;
  const lessonBlocks = `<div id="lesson-blocks">\n${content.authority ? renderAuthority(content.authority) : ""}${annotated.html}\n      </div>${neighbors}`;
  const topbarViewSwitch = lessonGraph
    ? `<div class="cp-topbar-slot" id="sec-topbar-slot">
      <div class="cp-view-switch read-guide" id="sec-view-switch" role="group" data-slide-group data-slide-clip aria-label="本节阅读模式">
        <button type="button" data-read-to="starmap" aria-pressed="false"><span class="sec-long">节内</span>星图</button>
        <button type="button" class="is-on" data-read-to="scroll" aria-pressed="true"><span class="sec-long">整节</span>顺读</button>
      </div>
    </div>`
    : "";
  const lessonDock = `<div class="lesson-dock">
      ${lessonGraph ? `<div class="read-head">
        <button type="button" class="lab-btn is-ghost" data-read-close data-press>← 返回本节星图</button>
        <h2 class="read-head-title" tabindex="-1"><span class="read-position"></span><span class="read-title"></span></h2>
      </div>` : ""}
      <div class="lesson-dock-l"></div>
      <div class="mv-alt-bar">
        <div class="mv-alt-l">
          <button type="button" class="lab-btn is-ghost" data-mv-view="scroll">← 返回学案</button>
          <span class="mv-alt-title" id="mv-alt-title"></span>
        </div>
        <div class="mv-alt-r">
          <button type="button" class="lab-btn" id="btn-do-print" style="display:none">${IC("printer")} 立即打印 A4</button>
          <button type="button" class="lab-btn is-accent" id="btn-do-export-img" style="display:none" data-h2c-src="${REL}styleguide/vendor/html2canvas.min.js" data-a4-file="${esc(`${course.title}-§${section.id}-${content.meta.title}-A4速记单.png`)}">${IC("image")} 导出高清图片</button>
        </div>
      </div>
    </div>`;
  const lessonHubHtml = `<div class="lesson-hub-dock" id="lesson-hub">
  <div class="cloze-mini-bar" id="cloze-mini-bar" role="region" aria-label="红板盲背控制" hidden>
    <span class="cloze-counter" id="cloze-counter"></span>
    <button type="button" class="cloze-mini-btn" id="btn-peek-all">全看</button>
    <button type="button" class="cloze-mini-btn" id="btn-hide-all">全遮</button>
    <button type="button" class="ui-close-btn cloze-mini-close" id="btn-cloze-exit" aria-label="退出红板盲背"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button>
  </div>
  <div class="lesson-hub-wrap">
    <button type="button" class="lesson-hub-btn" id="btn-lesson-hub" aria-expanded="false" aria-controls="lesson-hub-panel">
      ${IC("sliders")}<span class="lhub-lbl">阅读工具</span><span class="lhub-badge" id="lesson-hub-badge" hidden>0</span>
    </button>
    <div class="lesson-hub-panel" id="lesson-hub-panel" role="region" aria-label="阅读工具面板" hidden tabindex="-1">
      <div class="lhub-group lhub-reading-group" data-hub-group="reading">
        <div class="lhub-group-hd">阅读辅助</div>
        <button type="button" class="lhub-item redsheet-ctrl" id="btn-cloze" aria-pressed="false">
          <span class="lhub-item-l">${IC("eyeOff")}<span>红板盲背</span></span>
          <span class="lhub-state" aria-hidden="true">已关闭</span>
        </button>
        ${hasGlossary ? `<button type="button" class="lhub-item" data-gl-toggle aria-pressed="true">
          <span class="lhub-item-l">${IC("book")}<span>双语术语提示</span></span>
        </button>` : ""}
        <button type="button" class="lhub-item is-focus-btn" id="btn-focus" aria-pressed="false">
          <span class="lhub-item-l">${IC("sliders")}<span>专注居中</span></span>
          <span class="lhub-state" aria-hidden="true">已关闭</span>
        </button>
      </div>
      <div class="lhub-group" data-hub-group="practice">
        <div class="lhub-group-hd">练习与输出</div>
        ${flashcards.length ? `<button type="button" class="lhub-item" data-mv-view="deck">
          <span class="lhub-item-l">${IC("layers")}<span>闪卡练习 (${flashcards.length})</span></span>
          <span class="lhub-arrow" aria-hidden="true">→</span>
        </button>` : ""}
        <button type="button" class="lhub-item" data-mv-view="print">
          <span class="lhub-item-l">${IC("printer")}<span>A4 打印排版</span></span>
          <span class="lhub-arrow" aria-hidden="true">→</span>
        </button>
        ${hasAsk ? `<button type="button" class="lhub-item" data-open-ask data-ask-slug="${esc(sectionAsks[0].slug)}">
          <span class="lhub-item-l">${IC("message")}<span>AI 伴读</span></span>
          <span class="lhub-arrow" aria-hidden="true">→</span>
        </button>` : ""}
      </div>
      ${lessonGraph ? `<div class="lhub-group lhub-danger-group" data-hub-group="danger">
        <button type="button" class="lhub-item is-danger" data-reset-lesson>
          <span class="lhub-item-l">${IC("refresh")}<span>重学本节</span></span>
        </button>
      </div>` : ""}
    </div>
  </div>
</div>`;

  const deckPane = flashcards.length
    ? `<section class="mv-pane" id="mv-deck">
      <div class="deck-stage">
        <div class="deck-tip">${IC("lightbulb")} 左右拖拽卡片即可刷卡（右滑记住了，左滑放回重练），轻拉松手弹性回正</div>
        <div class="fc-stack" id="fc-stack"></div>
        <div class="fc-meta">
          <span id="fc-progress">待复习 ${flashcards.length} 张，已掌握 0 张</span>
          <button type="button" class="lab-btn is-ghost" id="fc-reset" style="padding:5px 11px">重洗牌堆</button>
        </div>
      </div>
    </section>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(m.title)} ${esc(course.title)}</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${SECTION_PLUGINS_CSS}</style>
${l3CssParts.length ? `<style>${l3CssParts.join("\n")}</style>` : ""}
</head><body class="xa has-topbar has-side-drawer${isOpenLayout ? " is-open-layout" : ""}" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
<div class="scroll-ribbon-wrap" aria-hidden="true"><div class="scroll-ribbon" id="scroll-ribbon"></div></div>
${siteTopbar({ rel: REL, ctx: `${course.title} §${section.id} 目录`, ctxShort: `§${section.id} 目录`, ctxButton: true, middle: topbarViewSwitch })}
<div class="side-edge-zone" id="side-edge-zone">
  <button type="button" class="side-handle" id="btn-side-handle" aria-label="展开课程目录" aria-expanded="false" aria-controls="course-side-drawer">
    <span class="side-handle-bar" aria-hidden="true"></span>
    <span class="side-handle-lbl">目录</span>
    <span class="side-handle-ico" aria-hidden="true">›</span>
  </button>
</div>
<div class="side-drawer-bd" id="side-drawer-bd" aria-hidden="true"></div>
<div class="app">
  ${sidebar(course, section.id, examsList, hasGlossary)}
  <main id="main-content">
    <div class="crumb">${lessonGraph ? `<a class="read-map" href="${esc(lessonGraph.courseMapHref)}">← 课程星图</a><span>/</span>` : ""}<a href="../../index.html" style="color:var(--accent-ink,var(--accent));text-decoration:none;font-weight:800">${esc(course.title)}</a><span>/</span><span>${esc(chapter.title)}</span><span>/</span><b>${section.id}</b></div>
    <h1>${esc(m.title)}</h1>
    <div class="en xa-latin">${section.id} ${m.titleEn}</div>
    <p class="dek">${rich(m.dek)}</p>
    <div class="meta">
      <span class="pill">${m.minutes ?? section.minutes ?? 60} 分钟</span>
      <span class="pill">${m.drills ?? section.drills ?? totalDrills} 道自测</span>
      ${lessonGraph ? `<span class="pill" data-read-progress aria-live="polite">已点亮 0/${lessonGraph.blocks.length}</span>` : ""}
      ${m.prereq ? `<span class="pill">前置：${esc(m.prereq)}</span>` : ""}
    </div>
    ${lessonDock}
    ${mobStageBar}
    <section class="mv-pane is-on" id="mv-scroll" data-read-mode="scroll">
      ${lessonGraph ? renderLessonGraph(lessonGraph, lessonBlocks, m.title, trail) : lessonBlocks}
    </section>
    ${deckPane}
    <section class="mv-pane" id="mv-print">${a4Html}</section>
  </main>
  ${rail(course, prev, next, stages, totalDrills)}
</div>
${lessonHubHtml}
${askDrawerHtml}
${siteSearchMount(REL)}
${probesHtml}
<script>window.__LEARN_COPY=${copySrc};window.__LEARN_META=${metaSrc};window.__LEARN_FLASHCARDS=${JSON.stringify(flashcards)};${lastVisitJs}</script>
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${SECTION_PLUGINS_JS}</script>
${mapData}
${annotated.terms.length ? `<script type="application/json" id="learn-auto-gloss-data">${JSON.stringify(annotated.terms).replace(/</g, "\\u003c")}</script>` : ""}
${l3JsParts.length ? `<script>${l3JsParts.join("\n")}</script>` : ""}
</body></html>`;
}

export function renderPlaceholderPage({ course, chapter, section, prev, next, examsList = [], hasGlossary = false, katexCss, baseCss, probesHtml }) {
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(section.title)} ${esc(course.title)}</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: `${course.title} §${section.id}` })}
<div class="app">
  ${sidebar(course, section.id, examsList, hasGlossary)}
  <main id="main-content">
    <div class="crumb"><a href="../../index.html" style="color:var(--accent-ink,var(--accent));text-decoration:none;font-weight:800">${esc(course.title)}</a><span>/</span><span>${esc(chapter.title)}</span><span>/</span><b>${section.id}</b></div>
    <h1>${esc(section.title)}</h1>
    <div class="en">${section.id} ${section.titleEn || ""}</div>
    <p class="dek">这一节还在制作中。</p>
    <div class="tip"><div class="lbl">状态</div><p>结构已就位，补上 content.json 后重新构建即可。</p></div>
  </main>
  ${rail(course, prev, next, [], 0)}
</div>
${siteSearchMount(REL)}
${probesHtml}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
</body></html>`;
}
