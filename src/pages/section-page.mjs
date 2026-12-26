/* ============================================================
   Learn · 学案正文页渲染器（Section Page）
   - 零改存量 22 节 content.json，自动挂载全部 7 款 L1/L2 核心插件：
     1. 显性折页纸耳 + @container 自适应页边批注（替代旧 reveal.css/js）
     2. 三步防剧透例题适配器
     3. 无阴影无限拖动方格草稿纸
     4. 顶部进度丝带 + 桌面右栏 / 移动 53px 吸顶阶段航图 + 专注居中模式
     5. 红板撕膜盲背
     6. 自测三态印章 + FLIP 筛选
     7. 1:1 物理拖拽闪卡叠页 + A4 双栏省墨打印
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { siteTopbar } from "../core/chrome.mjs";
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
  renderBioOutputBlock,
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
  const lastChId = course.chapters[course.chapters.length - 1]?.id || "";
  const examsByAfter = new Map();
  for (const ex of examsList || []) {
    const anchor = ex.afterChapter && course.chapters.some((c) => c.id === ex.afterChapter) ? ex.afterChapter : lastChId;
    if (!examsByAfter.has(anchor)) examsByAfter.set(anchor, []);
    examsByAfter.get(anchor).push(ex);
  }
  const groups = course.chapters
    .map((ch) => {
      const items = ch.sections
        .map((s) => {
          const cur = s.id === curId ? ' class="cur"' : "";
          return `<li${cur}><a href="${REL}courses/${course.id}/${ch.id}/${s.id}/index.html">${s.id} ${esc(s.title)}</a></li>`;
        })
        .join("\n        ");
      const chExams = examsByAfter.get(ch.id) || [];
      const examHtml = chExams.length
        ? `\n      <ul class="tree tree-exams">\n        ${chExams
            .map(
              (ex) =>
                `<li class="tree-exam"><a href="${REL}courses/${course.id}/${esc(ex.file)}">${IC("zap")}<span>${esc(ex.shortTitle)}</span></a></li>`
            )
            .join("\n        ")}\n      </ul>`
        : "";
      return `<div class="grp">${ch.title}</div>
      <ul class="tree">
        ${items}
      </ul>${examHtml}`;
    })
    .join("\n      ");

  const glossaryItem = hasGlossary
    ? `\n    <ul class="tree tree-exams" style="margin-bottom:10px">\n      <li class="tree-exam"><a href="${REL}courses/${course.id}/glossary.html">${IC("book")}<span>本课双语术语词典</span></a></li>\n    </ul>`
    : "";

  return `<aside class="side" id="course-side-drawer">
    <div class="side-sheet-grab" id="side-sheet-grab" aria-hidden="true"><i></i></div>
    <div class="side-drawer-hd"><span>课程目录</span><button type="button" class="side-drawer-close" id="btn-side-close" data-press>收起 ×</button></div>
    <div class="grp" style="margin-top:0"><a href="../../index.html" style="color:inherit;text-decoration:none">${esc(course.title)} ↗</a></div>${glossaryItem}
    ${groups}
  </aside>`;
}

function rail(course, prev, next, stages, totalDrills) {
  const stageBox = stages.length
    ? `<div class="box">
      <h4>认知阶段航图</h4>
      <ul class="stage-list" id="stage-list-desk" data-slide-group>${renderStageListItems(stages)}</ul>
    </div>`
    : "";

  const drillBox = totalDrills > 0
    ? `<div class="box">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px">
        <h4 style="margin:0">本节自测</h4>
        <a href="${REL}review.html?course=${course.id}" style="font:800 11.5px var(--sans);color:var(--accent);text-decoration:none">复盘台 →</a>
      </div>
      <div class="row"><span>✓ 已掌握</span><b id="rail-drill-ok" style="color:var(--accent)">0 / ${totalDrills}</b></div>
      <div class="row"><span>! 踩坑待复盘</span><b id="rail-drill-pit" style="color:var(--xa-mark)">0</b></div>
    </div>`
    : "";

  return `<aside class="rail" aria-label="本节导航与进度">
    <div class="box">
      <h4>本节阅读进度</h4>
      <div class="rail-pct">
        <strong id="rail-pct-num">0%</strong>
        <span id="rail-rem">开始阅读</span>
      </div>
      <div class="xa-prog"><i id="rail-bar" style="width:0%"></i><i class="rest"></i></div>
    </div>
    ${stageBox}
    ${drillBox}
    <div class="box"><h4>章节跳转</h4>
      <div class="row"><span>上一节</span><b>${prev ? prev.id : "—"}</b></div>
      <div class="row"><span>下一节</span><b>${next ? next.id : "—"}</b></div></div>
    ${next ? `<a class="nextbtn" href="${REL}${next.href}">进入下一节 →</a>` : `<span class="nextbtn" style="opacity:.45;cursor:default">已是最后一节</span>`}
  </aside>`;
}

const SECTION_PLUGINS_CSS = [
  EDGE_EAR_CSS,
  SCAFFOLD_CSS,
  SCRATCHPAD_CSS,
  DRILL_STAMPS_CSS,
  READING_FLOW_CSS,
  RED_SHEET_CSS,
  MULTIVIEW_CSS,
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

const LESSON_GRAPH_CSS = `
/* 搜索从闪卡或打印视图切回时，入场动画不能改变锚点的测量坐标。 */
@keyframes read-appear{from{opacity:0}to{opacity:1}}
#mv-scroll[data-read-mode].is-on{animation-name:read-appear}
.read-guide,.read-exits{
  padding:14px 16px;background:var(--lab-surface);color:var(--ink);
  border:1.5px solid var(--lab-border-soft);border-radius:16px;
}
html[data-style="brutalist"] :is(.read-guide,.read-exits,.read-hop,.read-chip){
  border:2px solid var(--line);box-shadow:3px 3px 0 var(--line);
}
.read-guide{
  display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;
  gap:12px;margin-bottom:24px;scroll-margin-top:calc(var(--topbar-h,56px) + 22px);
}
.read-map{color:var(--accent);font:800 13px/1.5 var(--sans);text-decoration:none}
.read-map:hover{text-decoration:underline}
.read-count,.read-position,.read-exits small{
  display:block;font:700 12px/1.5 var(--sans);color:var(--ink2);font-variant-numeric:tabular-nums;
}
.read-track{
  display:flex;align-items:center;position:relative;overflow-x:auto;scrollbar-width:none;
  padding:8px 12px;min-width:0;
}
.read-track::-webkit-scrollbar{display:none}
.read-chip{
  position:relative;flex:none;display:inline-flex;align-items:center;gap:7px;padding:6px 12px 6px 7px;
  border:1.5px solid var(--lab-border-soft);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink2);cursor:pointer;font:700 13px/1.35 var(--sans);white-space:nowrap;
  transition:background-color var(--dur-fast),color var(--dur-fast),border-color var(--dur-fast);
}
.read-chip + .read-chip{margin-left:18px}
.read-chip + .read-chip::before{
  content:"";position:absolute;right:100%;width:19px;height:2px;background:var(--lab-border-soft);
}
.read-chip b{
  display:grid;place-items:center;width:22px;height:22px;border-radius:50%;
  font:800 12px/1 var(--round);background:var(--lab-surface);color:var(--ink2);
}
.read-chip.is-lit b{background:var(--night-pill-bg,var(--accent));color:var(--on-accent)}
.read-chip:hover,.read-chip[aria-current="step"],.read-hop:hover{
  border-color:var(--accent);color:var(--accent);background:var(--accent-soft);
}
.read-step,.read-exit-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px}
.read-step{padding:16px 0;border-top:1px solid var(--lab-border-soft);overflow-anchor:none}
.read-step .lab-btn,.read-exits .lab-btn{min-height:38px}
.read-step button:disabled{opacity:.55;cursor:default;transform:none}
.read-exits{margin-top:20px;padding:20px}
.read-exit-head strong{font:800 19px/1.4 var(--round)}
.read-exits small{margin:16px 0 7px}
.read-links{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr))}
.read-hop{
  display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;
  padding:13px 15px;border:1.5px solid var(--lab-border-soft);border-radius:12px;
  background:var(--lab-surface-2);color:var(--ink);text-decoration:none;overflow-wrap:anywhere;
  transition:background-color var(--dur-fast),border-color var(--dur-fast),transform var(--dur-fast) var(--ease-out);
}
.read-hop span{font:700 12px/1.5 var(--sans);color:var(--accent)}
.read-hop b{font:800 15px/1.45 var(--round)}
.read-hop .bridge-reason{grid-column:1/-1;color:var(--ink2);font:400 14px/1.7 var(--sans)}
.read-hop::after{content:"→";grid-column:2;grid-row:1/3;color:var(--accent)}
.read-hop:hover{transform:translateY(-2px)}
@media(max-width:1180px){
  .read-guide{scroll-margin-top:calc(var(--topbar-h,56px) + 72px)}
}
@media(max-width:680px){
  .read-guide{grid-template-columns:1fr auto;padding:12px;gap:6px}
  .read-track{grid-column:1/-1;grid-row:2;padding:8px}
  .read-guide .mv-seg button{padding:7px 8px}
  .read-position{display:none}
  .read-step{gap:6px}
  .read-step .lab-btn{padding:8px}
  .read-exits{padding:14px}
}
.read-step[hidden],.read-exits[hidden]{display:none!important}
@media screen{
  #mv-scroll[data-read-mode="focus"] #lesson-blocks > .is-read-hidden{display:none!important}
}
@media print{
  .read-guide,.read-step,.read-exits{display:none!important}
  #lesson-blocks > .is-read-hidden:not(.is-plugin-off){display:block!important}
}
`;

function renderReadGuide({ blocks, courseMapHref }) {
  const chips = blocks.map((block, i) =>
    `<button type="button" class="read-chip" data-read-block="${esc(block.id)}" data-press><b aria-hidden="true">${i + 1}</b>${esc(block.title)}</button>`
  ).join("");
  return `<nav class="read-guide" aria-label="本节技能树">
        <div><a class="read-map" href="${esc(courseMapHref)}">← 课程星图</a>
          <span class="read-count" aria-live="polite">0/${blocks.length} 块已点亮</span></div>
        <div class="read-track" data-drag-scroll data-scroll-fade>${chips}</div>
        <div class="mv-seg" data-slide-group data-slide-clip role="group" aria-label="本节阅读模式">
          <button type="button" class="is-on" data-read-to="scroll" aria-pressed="true">顺读整节</button>
          <button type="button" data-read-to="focus" aria-pressed="false">聚焦节点</button>
        </div>
      </nav>`;
}

function renderReadFooter({ nextHops = [], courseMapHref, crossBridges = [] }) {
  const sameWeek = (hop) => hop.sameChapter && hop.edgeType !== "lab";
  const group = (title, hops) => hops.length ? `
        <small>${title}</small>
        <div class="read-links">${hops.map((hop) =>
          `<a class="read-hop" href="${esc(hop.href)}" data-press><span>§${esc(hop.secId)} · ${esc(hop.edgeLabel || (hop.edgeType === "lab" ? "Lab 支线" : "延伸学习"))}</span><b>${esc(hop.shortTitle)}</b></a>`
        ).join("")}</div>` : "";
  const links = group("同周下一节", nextHops.filter(sameWeek)) +
    group("跨周因果延伸 / Lab 支线", nextHops.filter(hop => !sameWeek(hop)));
  const bridges = crossBridges.filter(b => b?.targetShortTitle && /^(?:\.\.\/)+[\w./-]+\.html(?:[?#].*)?$/.test(b.targetHref));
  const bridgeBox = bridges.length ? `
        <div data-crossbridge-box hidden>
          <small>跨课知识桥</small>
          <div class="read-links">${bridges.map(b => `
            <a class="read-hop" data-bridge-id="${esc(b.id)}" href="${esc(b.targetHref)}" data-press>
              <span>${esc(b.targetCourseTitle)} · ${esc(b.targetShortTitle)}</span>
              <b>${esc(b.label)}</b>
              <span class="bridge-reason">${esc(b.reason)}</span>
            </a>`).join("")}</div>
        </div>` : "";
  return `<div class="read-step" hidden>
        <button type="button" class="lab-btn is-ghost" data-read-prev data-press>← 上一块</button>
        <button type="button" class="lab-btn is-accent" data-read-next data-press>点亮本块并进入下一块 →</button>
        <span class="read-position"></span>
      </div>
      <nav class="read-exits" aria-label="知识出口">
        <div class="read-exit-head"><strong>${nextHops.length ? "后续解锁节点" : "本节学习结束"}</strong>
          <a class="lab-btn is-accent" href="${esc(courseMapHref)}" data-press>返回课程星图 →</a></div>${links}${bridgeBox}
      </nav>`;
}

// 只在有图学案中内联。概念块使用稳定 id，正文、搜索和纸耳始终使用原始下标。
function initLessonGraph({ courseId, id, nodeId, storageKey, blocks }) {
  const pane = document.getElementById("mv-scroll");
  const content = document.getElementById("lesson-blocks");
  const guide = pane.querySelector(".read-guide");
  const track = guide.querySelector(".read-track");
  const chips = [...track.querySelectorAll("[data-read-block]")];
  const modes = guide.querySelectorAll("[data-read-to]");
  const step = pane.querySelector(".read-step");
  const prev = step.querySelector("[data-read-prev]");
  const next = step.querySelector("[data-read-next]");
  const exits = pane.querySelector(".read-exits");
  let current = 0;
  const store = window.LearnStore;
  const bridgeBox = exits.querySelector("[data-crossbridge-box]");
  if (bridgeBox) {
    const syncBridges = () => { bridgeBox.hidden = store.getPlugins().crossbridge === false; };
    window.addEventListener("learn:plugins", syncBridges);
    window.addEventListener("storage", event => {
      if (!event.key || event.key === store.KEYS.plugins) syncBridges();
    });
    window.addEventListener("pageshow", syncBridges);
    syncBridges();
  }
  function currentProgress() {
    const record = store.getNode(storageKey);
    return record?.deletedAt == null ? record : null;
  }
  let done = new Set(currentProgress()?.completedBlocks);

  // shared 正文可能属于多个概念块，已可见时优先留在当前块。
  function ownerOf(idx) {
    return blocks[current].blockIndices.includes(idx) ? current : blocks.findIndex(b => b.blockIndices.includes(idx));
  }

  function paintProgress() {
    let count = 0;
    chips.forEach((chip, i) => {
      const lit = done.has(blocks[i].id);
      if (lit) count++;
      chip.classList.toggle("is-lit", lit);
      chip.querySelector("b").textContent = lit ? "✓" : i + 1;
      chip.setAttribute("aria-label", (i + 1) + ". " + chip.lastChild.textContent + (lit ? "，已点亮" : ""));
    });
    guide.querySelector(".read-count").textContent = count + "/" + blocks.length + " 块已点亮";
  }
  function refreshProgress() {
    done = new Set(currentProgress()?.completedBlocks);
    paintProgress();
  }

  function syncCanvases() {
    // 活模型通过 resize 重绘（静态或减弱动效时没有连续绘制帧），该事件也会同步草稿纸。
    if (content.querySelector('[data-fig-preset]:not([hidden]):not(.is-plugin-off)')) {
      window.dispatchEvent(new Event("resize"));
      return;
    }
    content.querySelectorAll(".scratch-wrap").forEach(pad => {
      if (pad._inited && pad._resize && pad.getClientRects().length) pad._resize();
    });
  }
  function centerChip(instant) {
    const chip = chips[current];
    window.__labScrollLeft(track, chip.offsetLeft - (track.clientWidth - chip.offsetWidth) / 2, instant ? 0 : 260);
  }

  // 搜索与阶段导航在本次调用返回后立刻量坐标，禁止延后显隐或主动纵向滚动。
  function show(mode, index, instant = false) {
    const focus = mode === "focus";
    current = index;
    pane.dataset.readMode = mode;
    const last = current === blocks.length - 1;
    const active = document.activeElement;
    if ((step.contains(active) && (!focus || index === 0 && active === prev)) ||
        (exits.contains(active) && focus && !last)) {
      (focus ? chips[current] : modes[0]).focus({ preventScroll: true });
    }
    for (const el of content.children) {
      const idx = Number(el.dataset.hostIdx ?? el.dataset.idx);
      const hide = focus && !blocks[current].blockIndices.includes(idx);
      if (hide === el.classList.contains("is-read-hidden")) continue;
      if (hide) {
        if (el.contains(active)) chips[current].focus({ preventScroll: true });
        el.querySelector('.ear-trigger[aria-expanded="true"]')?.click();
      }
      el.classList.toggle("is-read-hidden", hide);
      el.hidden = hide;
      el.toggleAttribute("inert", hide);
    }
    step.hidden = !focus;
    exits.hidden = focus && !last;
    prev.disabled = current === 0;
    next.textContent = last ? "点亮本节完成 ✓" : "点亮本块并进入下一块 →";
    step.querySelector(".read-position").textContent = (current + 1) + " / " + blocks.length;
    chips.forEach((chip, i) => {
      if (focus && i === current) chip.setAttribute("aria-current", "step");
      else chip.removeAttribute("aria-current");
    });
    modes.forEach(button => {
      const on = button.dataset.readTo === mode;
      button.classList.toggle("is-on", on);
      button.setAttribute("aria-pressed", String(on));
    });
    window.__labSyncSlider(modes[0], instant);
    if (focus) centerChip(instant);
    pane.dispatchEvent(new CustomEvent("learn:read-mode"));
    if (!instant) requestAnimationFrame(syncCanvases);
  }

  function remember(mode) {
    try { localStorage.setItem("learn-read-mode", mode); } catch {}
  }
  window.__labSetReadMode = function(mode) {
    if (mode !== "scroll" && mode !== "focus") return;
    remember(mode);
    show(mode, current);
  };
  window.__labRevealBlock = function(blockIdx) {
    if (!pane.classList.contains("is-on")) document.querySelector('[data-mv-view="scroll"]').click();
    const index = ownerOf(Number(blockIdx));
    if (index < 0) show("scroll", current);
    else if (index !== current) show(pane.dataset.readMode, index);
  };

  function scrollToGuide() {
    const offset = parseFloat(getComputedStyle(guide).scrollMarginTop);
    return window.__labScrollTo(window.scrollY + guide.getBoundingClientRect().top - offset, { duration: 480 });
  }
  let releaseHeight;
  function goTo(index) {
    if (!blocks[index]) return;
    // 从长块底部切到短块时保留滚动空间，避免浏览器先把 scrollY 硬截到新页底。
    clearTimeout(releaseHeight);
    const top = guide.getBoundingClientRect().top;
    pane.style.minHeight = Math.max(0, window.innerHeight - top) + "px";
    remember("focus");
    show("focus", index);
    chips[index].focus({ preventScroll: true });
    window.__labSwap(content, null, { dy: 0 });
    const duration = scrollToGuide();
    releaseHeight = setTimeout(() => { pane.style.minHeight = ""; }, duration + 50);
  }
  modes.forEach(button => button.addEventListener("click", () => {
    const mode = button.dataset.readTo;
    if (mode === "focus") goTo(current);
    else {
      window.__labSetReadMode("scroll");
      window.__labSwap(content, null, { dy: 0 });
    }
  }));
  chips.forEach((chip, i) => chip.addEventListener("click", () => goTo(i)));
  prev.addEventListener("click", () => goTo(current - 1));
  next.addEventListener("click", () => {
    const record = currentProgress();
    done = new Set(record?.completedBlocks);
    done.add(blocks[current].id);
    const missing = blocks.findIndex(block => !done.has(block.id));
    const mastered = missing < 0 || record?.status === "mastered";
    const saved = store.upsertNode(storageKey, {
      courseId, nodeId, completedBlocks: [...done], status: mastered ? "mastered" : "learning", visitedAt: Date.now(),
    });
    if (!saved || saved.ok === false) {
      window.__learnToast?.("进度暂时无法保存，请检查浏览器存储");
      refreshProgress();
      return;
    }
    if (missing < 0) {
      try { sessionStorage.setItem("learn.skillmap.justLit." + courseId, id); } catch {}
      window.__learnToast?.("本节已点亮");
    }
    paintProgress();
    if (current + 1 < blocks.length) goTo(current + 1);
    else if (missing >= 0) goTo(missing);
  });
  window.addEventListener("learn:nodes", event => {
    if (event.detail?.keys?.includes(storageKey)) refreshProgress();
  });
  window.addEventListener("storage", event => {
    if (event.key === "learn.nodes.v1" || event.key === null) refreshProgress();
  });
  window.addEventListener("pageshow", event => { if (event.persisted) refreshProgress(); });
  document.addEventListener("learn:view", event => {
    if (event.detail !== "scroll") return;
    if (pane.dataset.readMode === "focus") centerChip(true);
    requestAnimationFrame(syncCanvases);
  });

  const requested = new URLSearchParams(location.search).get("node");
  let focus = false;
  if (requested !== null) {
    current = blocks.findIndex(block => block.id === requested);
    focus = current >= 0;
    if (!focus) current = 0;
  } else {
    try { focus = localStorage.getItem("learn-read-mode") === "focus"; } catch {}
  }
  const card = location.hash.match(/^#card-(\d+)(?:~(?:p|gl|node|pin)-.+)?$/);
  if (card) {
    const index = ownerOf(Number(card[1]));
    if (index < 0) focus = false;
    else current = index;
  }
  paintProgress();
  show(focus ? "focus" : "scroll", current, true);
  if (focus && requested !== null && !card) scrollToGuide();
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
  lessonGraph = null,
  math,
  katexCss,
  baseCss,
  probesHtml,
}) {
  const { K, inline, rich, hrich, paras, blockText } = math;
  const m = content.meta;
  const { stages, anchorByBlockIdx } = deriveStages(content.blocks || [], inferArchetype(course));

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
  const hasDeepNotes = blocksArr.some(
    (b) =>
      b.type === "narrative" &&
      ((b.curiosities || []).length > 0 || (b.paragraphs || []).some((p) => (p.glosses || []).length > 0))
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
      <ol class="steps">${b.steps.map((s) => `<li><b>${inline(s.b)}</b>${rich(s.text)}</li>`).join("")}</ol>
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

    table: (b) => `<section class="card">
      <div class="lbl">${rich(b.label || "对照表")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      ${b.text ? `<p class="sub" style="margin-bottom:14px">${rich(b.text)}</p>` : ""}
      <div class="tablewrap">
        <table>
          <thead><tr>${b.head.map((h) => `<th>${hrich(h)}</th>`).join("")}</tr></thead>
          <tbody>${b.rows
            .map(
              (r) =>
                `<tr>${r
                  .map((c, ci) => {
                    const rawLabel = String(b.head[ci] || "").replace(/\$([^$]*)\$/g, "$1");
                    return `<td data-label="${rawLabel}">${rich(c)}</td>`;
                  })
                  .join("")}</tr>`
            )
            .join("")}</tbody>
        </table>
      </div>
      ${b.note ? `<p class="sub" style="margin-top:12px">${rich(b.note)}</p>` : ""}
    </section>`,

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
    narrative: (b, idx) => renderNarrativeBlock(b, idx, { rich, hrich }),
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

  const l3CssParts = [];
  const l3JsParts = [];
  if (hasAnatomy) {
    l3CssParts.push(FORMULA_ANATOMY_CSS);
    l3JsParts.push(FORMULA_ANATOMY_JS);
  }
  if (hasFigure) {
    l3CssParts.push(LIVING_FIGURES_CSS);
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
  if (hasOpenNarrative) {
    l3CssParts.push(OPEN_NARRATIVE_CSS);
    l3JsParts.push(OPEN_NARRATIVE_JS);
  }
  // 等插图、画布等插件按正常宽度完成初始化，再按概念块收起正文。
  if (lessonGraph) {
    const { courseId, id, nodeId, storageKey, blocks } = lessonGraph;
    const data = { courseId, id, nodeId, storageKey, blocks: blocks.map(({ id, blockIndices }) => ({ id, blockIndices })) };
    l3CssParts.push(LESSON_GRAPH_CSS);
    l3JsParts.push(`(${initLessonGraph.toString()})(${JSON.stringify(data).replace(/</g, "\\u003c")});`);
  }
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
    ? `<nav class="mob-stage-bar" aria-label="本节阶段航图">
      <span class="mob-stage-pct" id="mob-pct-num">0%</span>
      <ul class="mob-stage-track" id="stage-list-mob" data-drag-scroll data-scroll-fade>${renderStageListItems(stages)}</ul>
    </nav>`
    : "";

  const lessonDock = `<div class="lesson-dock">
      <div class="lesson-dock-l">
        <div class="mv-seg" data-slide-group role="group" aria-label="切换学习视图">
          <button type="button" class="is-on" data-mv-view="scroll">精读长卷</button>
          ${flashcards.length ? `<button type="button" data-mv-view="deck">闪卡 (${flashcards.length})</button>` : ""}
          <button type="button" data-mv-view="print">A4 打印</button>
        </div>
        <button type="button" class="lab-btn" id="btn-do-print" style="display:none">${IC("printer")} 立即打印 A4</button>
        <button type="button" class="lab-btn is-accent" id="btn-do-export-img" style="display:none" data-h2c-src="${REL}styleguide/vendor/html2canvas.min.js" data-a4-file="${esc(`${course.title}-§${section.id}-${content.meta.title}-A4速记单.png`)}">${IC("image")} 导出高清图片</button>
      </div>
      <div class="lesson-dock-r">
        ${hasDeepNotes ? `<button type="button" class="switch-pill" id="btn-open-all-notes" aria-pressed="false" data-press>展开全部补充</button>` : ""}
        <button type="button" class="switch-pill redsheet-ctrl" id="btn-cloze" aria-pressed="false">${IC("eyeOff")} 红板盲背</button>
        <button type="button" class="lab-btn is-ghost redsheet-ctrl" id="btn-peek-all" style="display:none;padding:6px 9px">全部掀开</button>
        <button type="button" class="lab-btn is-ghost redsheet-ctrl" id="btn-hide-all" style="display:none;padding:6px 9px">重盖</button>
        <span class="cloze-counter redsheet-ctrl" id="cloze-counter" style="display:none"></span>
        ${hasAsk ? `<button type="button" class="lab-btn is-accent" data-open-ask data-ask-slug="${esc(sectionAsks[0].slug)}" style="padding:6px 11px;font-size:12.5px">↳ AI 伴读</button>` : ""}
        <button type="button" class="switch-pill is-focus-btn" id="btn-focus" aria-pressed="false">◎ 专注居中</button>
      </div>
    </div>`;

  const deckPane = flashcards.length
    ? `<section class="mv-pane" id="mv-deck">
      <div class="deck-stage">
        <div class="deck-tip">${IC("lightbulb")} 左右拖拽卡片即可刷卡（右滑记住了，左滑放回重练），轻拉松手弹性回正</div>
        <div class="fc-stack" id="fc-stack"></div>
        <div class="fc-meta">
          <span id="fc-progress">待复习 ${flashcards.length} 张 · 已掌握 0 张</span>
          <button type="button" class="lab-btn is-ghost" id="fc-reset" style="padding:5px 11px">重洗牌堆</button>
        </div>
      </div>
    </section>`
    : "";

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(m.title)} · ${esc(course.title)}</title>
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${SECTION_PLUGINS_CSS}</style>
${l3CssParts.length ? `<style>${l3CssParts.join("\n")}</style>` : ""}
</head><body class="xa has-topbar has-side-drawer${isOpenLayout ? " is-open-layout" : ""}" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
<div class="scroll-ribbon-wrap" aria-hidden="true"><div class="scroll-ribbon" id="scroll-ribbon"></div></div>
${siteTopbar({ rel: REL, ctx: `${course.title} · §${section.id}`, ctxShort: `§${section.id} 目录`, ctxButton: true })}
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
  <main>
    <div class="crumb">${lessonGraph ? `<a class="read-map" href="${esc(lessonGraph.courseMapHref)}">← 课程星图</a><span>/</span>` : ""}<a href="../../index.html" style="color:var(--accent);text-decoration:none;font-weight:800">${esc(course.title)}</a><span>/</span><span>${esc(chapter.title)}</span><span>/</span><b>${section.id}</b></div>
    <h1>${esc(m.title)}</h1>
    <div class="en xa-latin">${section.id} · ${m.titleEn}</div>
    <p class="dek">${rich(m.dek)}</p>
    <div class="meta">
      <span class="pill hi">${m.minutes ?? section.minutes ?? 60} 分钟</span>
      <span class="pill">${m.drills ?? section.drills ?? totalDrills} 道自测</span>
      ${m.prereq ? `<span class="pill">前置：${m.prereq.replace("§", "")}</span>` : ""}
    </div>
    ${mobStageBar}
    ${lessonDock}
    <section class="mv-pane is-on" id="mv-scroll"${lessonGraph ? ' data-read-mode="scroll"' : ""}>${lessonGraph ? "\n      " + renderReadGuide(lessonGraph) : ""}
      <div id="lesson-blocks">
${body}
      </div>${lessonGraph ? "\n      " + renderReadFooter(lessonGraph) : ""}
    </section>
    ${deckPane}
    <section class="mv-pane" id="mv-print">${a4Html}</section>
  </main>
  ${rail(course, prev, next, stages, totalDrills)}
</div>
${askDrawerHtml}
${siteSearchMount(REL)}
${probesHtml}
<script>window.__LEARN_COPY=${copySrc};window.__LEARN_META=${metaSrc};window.__LEARN_FLASHCARDS=${JSON.stringify(flashcards)};${lastVisitJs}</script>
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${SECTION_PLUGINS_JS}</script>
${l3JsParts.length ? `<script>${l3JsParts.join("\n")}</script>` : ""}
</body></html>`;
}

export function renderPlaceholderPage({ course, chapter, section, prev, next, examsList = [], hasGlossary = false, katexCss, baseCss, probesHtml }) {
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(section.title)} · ${esc(course.title)}</title>
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: `${course.title} · §${section.id}` })}
<div class="app">
  ${sidebar(course, section.id, examsList, hasGlossary)}
  <main>
    <div class="crumb"><a href="../../index.html" style="color:var(--accent);text-decoration:none;font-weight:800">${esc(course.title)}</a><span>/</span><span>${esc(chapter.title)}</span><span>/</span><b>${section.id}</b></div>
    <h1>${esc(section.title)}</h1>
    <div class="en">${section.id} · ${section.titleEn || ""}</div>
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
