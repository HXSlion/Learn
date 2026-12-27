import { IC } from "../core/icons.mjs";
import { siteTopbar } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { PLUGINS_REGISTRY } from "../core/store.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { PAN_ZOOM_CSS, PAN_ZOOM_JS } from "../core/pan-zoom.mjs";
import { NODE_MASTERY_JS } from "../core/node-mastery.mjs";
import { SKILL_MAP_CSS, SKILL_MAP_JS } from "../core/skill-map.mjs";

const REL = "../../";

const COURSE_PAGE_CSS = `
html:has([data-course-view="map"]){scrollbar-gutter:auto}
body.has-topbar{--nav-h:var(--topbar-h,56px)}
body.has-topbar main.cp-wrap{
  --gutter:clamp(16px,2.5vw,42px);--tint:color-mix(in srgb,var(--accent) 10%,var(--lab-surface));
  --hair:color-mix(in srgb,var(--ink) 14%,transparent);
  --paper:color-mix(in srgb,var(--lab-surface) 94%,transparent);
  --action:var(--night-pill-bg,var(--accent));--lift:0 4px 16px color-mix(in srgb,var(--ink) 6%,transparent);
  padding:0;position:relative;
}
.cp-wrap [hidden]{display:none!important}
.cp-head,.cp-title,.cp-dock,.cp-line,.cp-links,.atlas-mode,.cp-links>a,.cp-links>button,.cp-tag,.cp-controls,.cp-meta,.cp-row,.cp-switch{
  display:flex;align-items:center;gap:10px;
}
.cp-head{position:relative;z-index:6;justify-content:space-between;align-items:start;padding:18px var(--gutter) 12px}
.cp-head a,.cp-catalog a{text-decoration:none;color:inherit}
.cp-head button{border:0;background:none;cursor:pointer;font:inherit;color:inherit}
.cp-title{align-items:start;flex-direction:column;gap:7px}
.cp-line,.cp-controls{color:var(--ink2);font:650 13px/1.4 var(--sans)}
.cp-line a:hover,.cp-row a:hover{color:var(--accent);text-decoration:underline}
.cp-line b{font:750 12px/1.4 ui-monospace,monospace;letter-spacing:.08em;color:var(--accent);padding-left:12px;border-left:1px solid var(--hair)}
.cp-title h1{margin:0;font:800 clamp(23px,2.1vw,34px)/1.2 var(--round);letter-spacing:-.025em}
.cp-tag,.cp-controls a,.cp-state,.cp-chip,.cp-tier{
  display:inline-flex;gap:6px;align-items:center;color:var(--accent);font-weight:700;background:var(--tint);padding:6px 11px;border-radius:99px;
}
.cp-tag::before,.cp-state::before{content:"";width:6px;height:6px;background:currentColor;border-radius:50%}
.cp-controls a,.cp-controls a:hover{color:var(--on-accent);background:var(--action)}
.cp-controls a:hover{box-shadow:var(--lift);filter:brightness(1.08)}
.cp-dock{position:relative;font:700 13px/1.3 var(--sans);white-space:nowrap}
.atlas-mode,.cp-links,.cp-wrap .sm-hud>:is(.sm-modes,.sm-tools,.sm-filters,.sm-actions){
  border:1px solid var(--hair);border-radius:999px;padding:5px;background:var(--paper);box-shadow:var(--lift);gap:2px;
  --thumb-bg:var(--action);--thumb-r:999px;
}
.atlas-mode button,.cp-links>a,.cp-links>button{border-radius:99px;min-height:34px;padding:0 12px;gap:6px}
.atlas-mode button.is-on{color:var(--on-accent);background:var(--action)}
.cp-links>:is(a,button):hover,.cp-links>[aria-expanded="true"],.atlas-mode button:not(.is-on):hover{background:var(--tint);color:var(--accent)}
.cp-links svg,.cp-row svg{width:16px;height:16px}
.cp-links small{font:750 12px/1.35 var(--round);color:var(--accent);font-variant-numeric:tabular-nums}
.cp-links small:empty{display:none}
.cp-panel{
  position:absolute;top:calc(100% + 10px);right:0;width:min(378px,calc(100vw - 2 * var(--gutter)));
  max-height:calc(100vh - var(--nav-h) - 94px);max-height:calc(100dvh - var(--nav-h) - 94px);
  border:1px solid var(--hair);border-radius:20px;padding:16px;overflow:auto;overscroll-behavior:contain;
  color:var(--ink);background:var(--lab-surface);box-shadow:0 16px 48px #0b17252e;white-space:normal;
  animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both;
}
#cp-exams{width:min(270px,100%);padding:8px}
#cp-exams a{display:block;padding:14px;border-radius:12px}
#cp-exams a:hover,.cp-switch:enabled:hover{background:var(--tint)}
.cp-row{justify-content:space-between;line-height:1.5}
.cp-row h2{font:800 18px/1.4 var(--round);margin:0 0 2px}
.cp-row>a,.cp-row>button{color:var(--accent);padding:6px}
.cp-panel small{font:550 12px/1.5 var(--sans);color:var(--ink2);display:block}
.cp-base,#cp-pure{border-radius:12px;padding:10px;margin-top:12px;background:var(--lab-surface-2)}
#cp-pure{background:var(--tint)}
#cp-pure button{flex:none;text-decoration:underline}
.cp-base{justify-content:start;color:var(--ink2)}
.cp-base span{margin-left:auto;font-size:12px}
.cp-panel .cp-switch{width:100%;padding:10px 8px;text-align:left;border-radius:12px;line-height:1.55}
.cp-switch>span{flex:1}
.cp-tier,.cp-chip{font-size:11px;border-radius:6px;padding:2px 6px;white-space:nowrap}
.cp-switch:disabled{cursor:default;color:var(--ink2)}
.cp-switch:disabled .cp-tier,.cp-switch .cp-chip{background:var(--lab-surface-2);color:var(--ink2)}
.cp-switch i{flex:none;width:36px;height:21px;background:var(--ink2);padding:3px;border-radius:99px}
.cp-switch i::before{content:"";display:block;width:15px;height:15px;border-radius:50%;background:var(--lab-surface);transition:transform 160ms}
.cp-switch[aria-checked="true"] i{background:var(--action)}
.cp-switch[aria-checked="true"] i::before{background:var(--on-accent);transform:translateX(15px)}
#cp-error:not(:empty){position:sticky;bottom:0;background:var(--tint);padding:10px;border-radius:10px}

/* 标题和工具坞与 HUD 共用顶部净空。相机只量取两端控件之间的可用区域。 */
[data-course-view="map"] .cp-head{position:absolute;inset:0 0 auto;pointer-events:none}
[data-course-view="map"] :is(.cp-title,.cp-dock){pointer-events:auto}
#skill-map-host{--skill-map-height:calc(100vh - var(--nav-h));--skill-map-height:calc(100dvh - var(--nav-h))}
#skill-map-host .sm-map{border:none;border-radius:0;box-shadow:none;background:var(--bg);padding-bottom:80px}
body[data-palette="astrolabe"] #skill-map-host .sm-map{background:var(--astro-sky)}
body[data-palette="astrolabe"] #skill-map-host .sm-stage{background:none}
#skill-map-host .sm-hud{
  justify-content:end;gap:8px;padding:74px var(--gutter) 16px 320px;min-height:138px;flex:none;
  background:none;box-shadow:none;border:none;backdrop-filter:none;-webkit-backdrop-filter:none;z-index:auto;
}
#skill-map-host .sm-hud>*{z-index:3}
#skill-map-host .sm-hud button{min-height:32px}
#skill-map-host .sm-actions{position:absolute;bottom:18px;left:var(--gutter)}
#skill-map-host .sm-frame{overflow:visible}
#skill-map-host .sm-mini{bottom:-70px;width:106px;right:var(--gutter)}
#skill-map-host .sm-find::after{content:"/";font:700 13px ui-monospace,monospace;color:var(--ink2)}
#skill-map-host .sm-find{gap:8px}

/* 目录版心与周次索引。 */
[data-course-view="catalog"] .cp-head,.cp-catalog{max-width:1150px;margin:auto}
[data-course-view="catalog"] .cp-head{padding-block:32px;align-items:center}
.cp-catalog{
  display:grid;grid-template-columns:246px minmax(0,780px);gap:clamp(30px,5vw,72px);
  align-items:start;justify-content:space-between;padding:16px var(--gutter) 12vh;
}
.vmap-jumps{
  position:sticky;top:calc(var(--nav-h) + 20px);max-height:calc(100vh - var(--nav-h) - 40px);
  padding:6px;display:flex;flex-direction:column;gap:6px;overflow:auto;scrollbar-width:thin;
}
.cp-index{display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 8px;padding:12px 14px;border-radius:14px;font:700 13px/1.6 var(--sans)}
.cp-index span{grid-column:1/-1;color:var(--ink2);font-weight:500}
.cp-index small{font:700 12px/1.4 ui-monospace,monospace}
.cp-index:hover,.cp-index[aria-current]{background:var(--tint);color:var(--accent)}
.cp-index[aria-current] span{color:inherit}
.cp-flow{min-width:0;overflow-wrap:anywhere}
.cp-chapter{display:grid;gap:20px;scroll-margin-top:calc(var(--nav-h) + 20px)}
.cp-chapter+.cp-chapter{margin-top:64px}
.cp-chapter h2{margin:0 0 6px;font:800 clamp(22px,2vw,28px)/1.48 var(--round);text-wrap:balance}
.cp-chapter h2 span{display:flex;align-items:center;gap:16px;font:750 13px/1.8 var(--sans);color:var(--accent);margin-bottom:8px;letter-spacing:.12em}
.cp-chapter h2 span::after{content:"";height:1px;flex:1;background:var(--hair)}
.cp-entry,.l-exam-row{
  padding:26px clamp(22px,3vw,36px);border:1px solid var(--hair);border-radius:18px;background:var(--paper);box-shadow:var(--lift);
  transition:border-color 180ms,box-shadow 180ms;
}
.cp-entry:hover,.l-exam-row:hover{border-color:var(--accent);box-shadow:0 6px 20px color-mix(in srgb,var(--accent) 10%,transparent)}
.cp-entry h3,.l-exam-row{display:flex;align-items:baseline;gap:14px;margin:0;font:750 clamp(18px,1.55vw,22px)/1.55 var(--round)}
.cp-entry h3 span{font:700 .82em/1.4 ui-monospace,monospace;color:var(--accent);white-space:nowrap}
.cp-entry h3::after,.l-exam-row::after{content:"↗";color:var(--ink2);margin-left:auto;font-size:16px}
.cp-entry p{margin:12px 0 18px;font:500 15px/1.9 var(--sans);color:var(--ink2)}
.cp-meta{flex-wrap:wrap;gap:8px 14px;color:var(--ink2);font:600 12.5px/1.5 var(--sans)}
.cp-state{padding:3px 9px}
.cp-state[data-state="unvisited"]{color:var(--ink2);background:var(--lab-surface-2)}
.cp-state[data-state="review"]{color:var(--primary);background:var(--primary-bg)}
.cp-chip{font-size:12px}
.cp-chapter .l-exam-row{font-size:16px;color:var(--accent);align-items:center;background:var(--tint)}
.l-exam-row svg{flex:none;width:18px}

@media(max-width:1000px){
  .cp-dock{gap:6px;font-size:12px}
  .atlas-mode button,.cp-links>a,.cp-links>button{padding-inline:9px;gap:4px}
  .cp-links svg{display:none}
  #skill-map-host .sm-hud{padding-left:292px;font-size:12px;gap:5px}
  #skill-map-host .sm-hud button{padding-inline:7px;min-width:30px}
  .cp-title h1{font-size:22px}
  .cp-controls{font-size:12px;gap:6px}
  .cp-controls>*{padding-inline:9px}
}
@media(max-width:860px){
  .cp-catalog{grid-template-columns:minmax(0,1fr);gap:24px;padding-top:0}
  .vmap-jumps{
    flex-direction:row;z-index:4;top:var(--nav-h);background:var(--bg);padding:8px 6px;
    scrollbar-width:none;border-bottom:1px solid var(--hair);
  }
  .cp-index{flex:none;display:flex;gap:8px;padding:9px 14px;border-radius:30px}
  .cp-index span{display:none}
  .cp-chapter{scroll-margin-top:calc(var(--nav-h) + 76px)}
}
@media(max-width:780px){
  #skill-map-host .sm-hud button{padding-inline:5px}
  #skill-map-host .sm-hud{padding-left:268px}
  .cp-title h1{font-size:20px}
}
@media(max-width:720px){
  body.has-topbar main.cp-wrap{--gutter:12px}
  .cp-wrap .cp-head{display:block;padding:10px var(--gutter)}
  .cp-title{display:grid;grid-template-columns:1fr auto;gap:4px 6px;align-items:center}
  .cp-controls{display:contents}
  .cp-tag,.cp-controls a{font-size:11px;justify-self:end;padding:5px 8px}
  .cp-tag{grid-column:2;grid-row:1}
  .cp-title h1{font-size:clamp(16px,4.5vw,21px)}
  .cp-line,.cp-line b{font-size:11px;gap:6px}
  .cp-line b{padding-left:7px}
  .cp-dock{justify-content:space-between;margin-top:9px}
  .cp-links>a,.cp-links>button,.atlas-mode button{padding-inline:6px;min-height:32px;gap:3px}
  .cp-links small{font-size:11px}
  .cp-links,.atlas-mode{gap:0}
  .cp-panel{max-height:calc(100dvh - var(--nav-h) - 146px);padding:12px}
  #skill-map-host .sm-hud{padding:128px var(--gutter) 10px;justify-content:space-between;gap:6px}
  #skill-map-host .sm-actions{width:auto;bottom:16px}
  #skill-map-host .sm-mini{bottom:-64px;width:min(24vw,106px)}
  #skill-map-host .sm-map{padding-bottom:74px}
  #skill-map-host .sm-hud button{min-height:32px;padding-inline:7px}
  #skill-map-host .sm-tools{margin-left:0}
  #skill-map-host .sm-filters{width:auto}
  .cp-chapter{gap:14px}
  .cp-chapter+.cp-chapter{margin-top:44px}
  .cp-chapter h2{font-size:20px}
  .cp-entry,.l-exam-row{padding:20px}
  .cp-entry h3{display:block;font-size:18px}
  .cp-entry h3 span{display:block;margin-bottom:4px}
  .cp-entry h3::after{display:none}
  .cp-entry p{font-size:14px;margin:10px 0 15px}
  .cp-meta{font-size:12px;gap:6px 10px}
}
@media(max-width:590px){
  #skill-map-host .sm-filters{width:100%}
  #skill-map-host .sm-filters button{flex:1}
}
@media(max-width:430px){
  .atlas-mode,.cp-links{flex:none}
  .cp-dock{gap:4px}
  #r-pl-cnt[data-pure] .cp-long{display:none}
  .cp-links>a,.cp-links>button,.atlas-mode button{padding-inline:4px}
  #cp-rev-badge{display:none}
  .cp-meta{gap:6px 8px;font-size:11.5px}
  .cp-chip{font-size:11px}
}
@media(max-width:375px){
  .cp-dock{font-size:11px}
  .cp-links>a,.cp-links>button,.atlas-mode button{padding-inline:3px}
  .cp-links .cp-plugin-label{font-size:0}
  .cp-links .cp-plugin-label::after{content:"插件";font-size:11px}
  #skill-map-host .sm-actions button{padding-inline:4px}
  #skill-map-host .sm-actions .sm-switch{display:none}
}
`;

// 这段函数直接内联到 file:// 页面，课程数据与画布状态各有一个来源。
function installCoursePage(COURSE, graphData, courseBridges) {
  const store = window.LearnStore;
  const byId = id => document.getElementById(id);
  const root = document.querySelector(".cp-wrap");
  const tabs = byId("atlas-mode");
  const host = byId("skill-map-host");
  const atlas = byId("pane-atlas");
  const catalog = byId("pane-ledger");
  const mobile = matchMedia("(max-width: 720px)");
  const rail = catalog.querySelector(".vmap-jumps");
  const chapters = [...catalog.querySelectorAll(".cp-chapter")];
  const links = [...rail.querySelectorAll(".cp-index")];
  const entries = [...catalog.querySelectorAll(".cp-entry")];
  const published = entries.filter(a => a.dataset.published === "true");
  const stateKey = "learn.skillmap.state." + COURSE.id + ".v" + graphData?.schemaVersion;
  const litKey = "learn.skillmap.justLit." + COURSE.id;
  const drafts = new Map();
  let state = {}, map, saveTimer, panelTrigger, activeChapter;

  function resume() {
    // 本地书签只作精确匹配，链接、节号均取自构建时发布的目录。
    let last;
    try { last = JSON.parse(localStorage.getItem("learn.lastSection")); } catch {}
    const previous = last?.courseId === COURSE.id && published.find(a =>
      a.dataset.sec === last.sec && a.getAttribute("href") === last.courseRelHref);
    const link = byId("cp-resume");
    const entry = previous || published[0];
    link.hidden = !entry;
    if (!entry) return;
    link.href = entry.getAttribute("href");
    link.textContent = (previous ? "继续上次：§" + entry.dataset.sec : "从 §" + entry.dataset.sec + " 开始") + " →";
  }

  function mastery() {
    return window.__labNodeMastery.compute(graphData, {
      nodesMap: store.getNodeMap(), ledgerMap: store.getLedger(), memoryMap: store.getMemoryMap(),
      notesMap: store.getNotesMap(), now: Date.now(),
    });
  }
  function refresh() {
    const data = mastery();
    map?.updateMastery(data);
    const labels = { mastered: "已掌握", learning: "学习中", review: "待复盘", unvisited: "未学习" };
    const { mastered, total } = data.summary;
    byId("cp-progress").textContent = "已掌握 " + mastered + "/" + total;
    const { dueNow } = store.getLedgerStats(COURSE.id);
    byId("cp-rev-badge").textContent = dueNow ? dueNow + " 到期" : "";
    for (const entry of entries) {
      const badge = entry.querySelector(".cp-state");
      const status = data.byId[entry.dataset.lesson]?.state || "unvisited";
      badge.dataset.state = status;
      badge.textContent = labels[status];
    }
    chapters.forEach((chapter, i) => {
      const count = chapter.querySelectorAll('[data-state="mastered"]').length;
      links[i].querySelector("small").textContent = count + "/" + chapter.querySelectorAll(".cp-entry").length;
    });
  }

  // 非模态披露面板。Tab 可以自然离开，Esc 优先于画布预览，并归还焦点。
  function closePanel(returnFocus = false) {
    if (!panelTrigger) return;
    const trigger = panelTrigger;
    panelTrigger = null;
    byId(trigger.getAttribute("aria-controls")).hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (returnFocus) trigger.focus({ preventScroll: true });
  }
  for (const trigger of root.querySelectorAll(".cp-links button[aria-controls]")) {
    const panel = byId(trigger.getAttribute("aria-controls"));
    trigger.addEventListener("click", () => {
      const opening = trigger !== panelTrigger;
      closePanel();
      if (!opening) return;
      panelTrigger = trigger;
      trigger.setAttribute("aria-expanded", "true");
      panel.hidden = false;
      panel.focus({ preventScroll: true });
    });
  }
  function dismissOutside(event) {
    if (!panelTrigger || panelTrigger.contains(event.target)) return;
    if (!byId(panelTrigger.getAttribute("aria-controls")).contains(event.target)) closePanel();
  }
  document.addEventListener("pointerdown", dismissOutside, true);
  document.addEventListener("focusin", dismissOutside);
  window.addEventListener("keydown", event => {
    if (!panelTrigger || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    closePanel(true);
  }, true);

  // 只记录构建时已配备的开关，退出纯净模式也不会启用缺少内容的条目。
  const switches = [...byId("r-pl-list").querySelectorAll("button[data-pl]:enabled")];
  let bridgesOn;
  function syncPlugins(plugins) {
    const pure = store.getGlobalPurity();
    let count = 0;
    for (const button of switches) {
      const enabled = plugins[button.dataset.pl];
      button.disabled = pure;
      button.setAttribute("aria-checked", String(enabled));
      if (enabled) count++;
    }
    byId("cp-pure").hidden = !pure;
    const counter = byId("r-pl-cnt");
    counter.textContent = pure ? "纯净" : count + "/" + switches.length;
    counter.toggleAttribute("data-pure", pure);
    if (pure) {
      const suffix = document.createElement("span");
      suffix.className = "cp-long";
      suffix.textContent = "模式";
      counter.append(suffix);
    }
    counter.closest("button").setAttribute("aria-label", pure
      ? "本课插件，纯净模式" : "本课插件，已开启 " + count + " 项，共配备 " + switches.length + " 项");
    if (bridgesOn === plugins.crossbridge) return;
    bridgesOn = plugins.crossbridge;
    map?.setBridges(courseBridges, bridgesOn);
    for (const badge of catalog.querySelectorAll(".cp-bridge")) badge.hidden = !bridgesOn;
  }
  function report(result) {
    byId("cp-error").textContent = result.ok === false
      ? "设置未保存，请检查浏览器存储空间或权限后重试。" : "";
  }
  byId("r-pl-list").addEventListener("click", event => {
    const button = event.target.closest("button[data-pl]:enabled");
    if (!button || store.getGlobalPurity()) return;
    const id = button.dataset.pl;
    const next = !store.getPlugins(COURSE.id)[id];
    report(store.setPlugins({ [id]: next }, COURSE.id));
  });
  byId("cp-unmute").addEventListener("click", () => {
    const result = store.setGlobalPurity(false);
    report(result);
    if (result.ok) switches[0]?.focus({ preventScroll: true });
  });
  store.watchPlugins(COURSE.id, syncPlugins);
  syncPlugins(store.getPlugins(COURSE.id));

  // 目录使用原生锚点地址。滚动只读章节位置，切章时才更新索引和滚动条。
  function markChapter() {
    if (catalog.hidden || !chapters.length) return;
    const top = parseFloat(getComputedStyle(chapters[0]).scrollMarginTop) + 3;
    let index = 0;
    for (let i = 1; i < chapters.length; i++) {
      if (chapters[i].getBoundingClientRect().top > top) break;
      index = i;
    }
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 1) index = links.length - 1;
    const current = links[index];
    if (current === activeChapter) return;
    activeChapter?.removeAttribute("aria-current");
    activeChapter = current;
    current.setAttribute("aria-current", "location");
    const box = current.getBoundingClientRect(), bounds = rail.getBoundingClientRect();
    if (box.left < bounds.left || box.right > bounds.right) rail.scrollLeft += box.left - bounds.left - 6;
    if (box.top < bounds.top || box.bottom > bounds.bottom) rail.scrollTop += box.top - bounds.top - 6;
  }
  function jump(i) {
    const target = chapters[i];
    window.__labScrollTo(target.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(target).scrollMarginTop));
  }
  links.forEach((link, i) => link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(history.state, "", link.hash);
    jump(i);
  }));
  window.addEventListener("scroll", markChapter, { passive: true });
  window.addEventListener("resize", () => { activeChapter?.removeAttribute("aria-current"); activeChapter = null; markChapter(); });

  function save() {
    clearTimeout(saveTimer);
    if (map) state.camera = map.getCameraState();
    try { sessionStorage.setItem(stateKey, JSON.stringify(state)); } catch {}
  }
  function currentOverlay() {
    const overlay = store.getCourseOverlay(COURSE.id);
    if (!overlay.updatedAt && state.layoutMode === "tree") overlay.layoutMode = "tree";
    return overlay;
  }
  function syncOverlay(event) {
    if (!map || (event?.detail?.courseIds && !event.detail.courseIds.includes(COURSE.id))) return;
    const overlay = currentOverlay();
    state.layoutMode = overlay.layoutMode;
    map.setOverlay(overlay);
  }
  function mount(justLitId) {
    const overlay = currentOverlay();
    map = window.__labSkillMap.mount(host, graphData, {
      masteryMap: mastery(), fog: state.fog, examFilter: state.examFilter, activeId: state.activeId, justLitId,
      overlay, drafts, layoutMode: overlay.layoutMode, bridges: courseBridges, showBridges: bridgesOn,
      onOverlayChange(patch) {
        const result = store.saveCourseOverlay(COURSE.id, patch);
        if (!result.ok) window.__labToast(result.error?.name === "QuotaExceededError"
          ? "画布布局或便签未保存，存储空间不足。请先复制便签，清理空间后重试"
          : "画布布局或便签未保存。请先复制便签，检查本地数据格式和存储权限");
        else save();
        return result;
      },
      onSelectNode(node) { state.activeId = node.id; save(); },
      onToggleFog(fog) { state.fog = fog; save(); },
      onExamFilterChange(filter) { state.examFilter = filter; save(); },
      onCameraChange() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 160); },
    });
    // 延展原有星野到标题和底部工具下方，节点仍在相机裁剪区内。
    const canvas = host.querySelector(".sm-map");
    canvas.prepend(canvas.querySelector(".sm-dots"), canvas.querySelector(".sm-sky"));
    if (state.camera) map.restoreCameraState(state.camera);
    else if (!state.activeId && !mobile.matches && host.clientWidth <= 1000 && overlay.layoutMode !== "tree") {
      // 竖屏平板整图字号过小。让开头两章完整入镜，保留一键全图居中。
      const [first, second] = graphData.groups;
      const stage = canvas.querySelector(".sm-stage");
      if (first && second) {
        const w = second.x + second.w - first.x;
        const h = Math.max(first.h, second.h);
        const scale = Math.min((stage.clientWidth - 48) / w, (stage.clientHeight - 48) / h, 1.18);
        if (scale > map.getCameraState().scale) map.restoreCameraState({
          scale, tx: (stage.clientWidth - w * scale) / 2 - first.x * scale,
          ty: (stage.clientHeight - h * scale) / 2 - first.y * scale,
        });
      }
    }
  }
  function showView(view, lit) {
    const isMap = !!graphData && view === "map";
    if (!isMap && map) {
      save();
      map.destroy();
      map = null;
    }
    root.dataset.courseView = isMap ? "map" : "catalog";
    atlas.hidden = !isMap;
    atlas.classList.toggle("is-on", isMap);
    catalog.hidden = isMap;
    catalog.classList.toggle("is-on", !isMap);
    for (const button of tabs.querySelectorAll("button")) {
      const selected = (button.dataset.am === "atlas") === isMap;
      button.classList.toggle("is-on", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    window.__labSyncSlider(tabs);
    if (isMap && !map) mount(lit);
    if (lit) {
      state.activeId = lit;
      map.focusNode(lit, true);
      try { sessionStorage.removeItem(litKey); } catch {}
    }
    markChapter();
  }
  function restore() {
    let lit;
    try {
      const saved = JSON.parse(sessionStorage.getItem(stateKey));
      if (saved && typeof saved === "object") state = saved;
      lit = sessionStorage.getItem(litKey);
    } catch {}
    resume();
    refresh();
    const node = lit && graphData?.nodes.find(n => n.id === lit || n.nodeId === lit || n.storageKey === lit);
    const index = links.findIndex(a => a.hash === location.hash);
    const view = index >= 0 ? "catalog" : state.view || (mobile.matches ? "catalog" : "map");
    showView(node ? "map" : view, node?.id);
    if (!node && index >= 0) jump(index);
  }

  tabs.addEventListener("click", event => {
    const button = event.target.closest("button[data-am]");
    if (!button || button.classList.contains("is-on")) return;
    state.view = button.dataset.am === "atlas" ? "map" : "catalog";
    if (links.some(a => a.hash === location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
    showView(state.view);
    save();
  });
  mobile.addEventListener("change", () => {
    if (!state.view) showView(mobile.matches ? "catalog" : "map");
  });
  host.addEventListener("click", event => {
    if (event.target.closest(".sm-open,.sm-link,.sm-bridge")) save();
  }, true);
  for (const type of ["learn:nodes", "learn:ledger", "learn:memory", "learn:notes"]) {
    window.addEventListener(type, refresh, true);
  }
  window.addEventListener("learn:overlay", syncOverlay);
  window.addEventListener("storage", event => {
    if (!event.key || event.key === "learn.lastSection") resume();
    if (!event.key || event.key === store.KEYS.overlay) syncOverlay();
    const { ledger, memory, notes, nodes } = store.KEYS;
    if (!event.key || [ledger, memory, notes, nodes].includes(event.key)) refresh();
  });
  window.addEventListener("pagehide", save);
  window.addEventListener("pageshow", event => {
    if (event.persisted) { restore(); syncOverlay(); }
  });
  function openLinkedPlugins() {
    if (!["#r-pl-list", "#plugins"].includes(location.hash)) return;
    const trigger = root.querySelector('[aria-controls="cp-plugins"]');
    if (panelTrigger !== trigger) trigger.click();
    else byId("cp-plugins").focus({ preventScroll: true });
    // 消费一次性入口，避免浏览器原生锚点滚动抢走面板焦点。
    history.replaceState(history.state, "", location.pathname + location.search);
  }
  restore();
  openLinkedPlugins();
  window.addEventListener("hashchange", openLinkedPlugins);
}

const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const json = value => JSON.stringify(value).replaceAll("<", "\\u003c");

function pluginPanel(courseCap) {
  const count = PLUGINS_REGISTRY.filter(p => courseCap.plugins[p.id].supported).length;
  const rows = PLUGINS_REGISTRY.map(({ id, name, layer }) => {
    const cap = courseCap.plugins[id];
    return `<button type="button" class="cp-switch" data-pl="${id}" role="switch" aria-checked="false" ${cap.supported ? "" : "disabled"}>
      <b class="cp-tier">${layer}</b><span>${esc(name)}<small>${esc(cap.note)}</small></span>
      ${cap.supported ? '<i aria-hidden="true"></i>' : '<b class="cp-chip">本课未配备</b>'}
    </button>`;
  });
  return `<section class="cp-panel" id="cp-plugins" aria-labelledby="cp-pl-heading" tabindex="-1" hidden>
    <div class="cp-row"><div><h2 id="cp-pl-heading">本课插件开关</h2><small>配备 ${count}/${PLUGINS_REGISTRY.length} · 仅影响本课程</small></div>
      <a href="${REL}settings.html">全局设置 →</a>
    </div>
    <div class="cp-row" id="cp-pure" hidden>全局纯净模式已暂停所有插件<button type="button" id="cp-unmute">关闭全局纯净模式</button></div>
    <div class="cp-row cp-base">${IC("lock")} L1 基础阅读<span>常开锁定</span></div>
    <div id="r-pl-list">${rows.join("\n")}</div>
    <div id="cp-error" role="alert"></div>
    <div class="cp-row"><a href="${REL}plugin-guide.html">插件分级说明 →</a></div>
  </section>`;
}

function renderCatalog(course, graph, exams, bridges) {
  const nodes = new Map(graph?.nodes.map(node => [node.id, node]));
  const targets = new Set(bridges.map(b => b.localId));
  const scopes = new Map(graph?.exams.map(e => [e.scope, e.title]));
  const index = [], sections = [];
  for (const ch of course.chapters) {
    const anchor = "chapter-" + ch.id;
    const no = ch.title.match(/^第\s*\d+\s*[周章]/)?.[0] || ch.id;
    const title = ch.title.replace(/^第\s*\d+\s*[周章]\s*/, "");
    index.push(`<a class="cp-index" href="#${esc(anchor)}" aria-label="${esc(ch.title)}">
      ${esc(no)}<small>0/${ch.sections.length}</small><span>${esc(title)}</span></a>`);
    const cards = ch.sections.map(s => {
      const rel = ch.id + "/" + s.id;
      const id = course.id + "/" + rel;
      const node = nodes.get(id);
      const scope = (node?.examScope || []).map(key =>
        ({ midterm: "期中", final: "期末" })[key] || scopes.get(key) || key);
      return `<a class="cp-entry" href="${esc(rel)}/index.html" data-sec="${esc(s.id)}" data-lesson="${esc(id)}" data-published="${s.status === "published"}">
        <h3><span>§${esc(s.id)}</span>${esc(s.title)}</h3>
        <p>${esc(node?.summary || s.titleEn)}</p>
        <div class="cp-meta">
          <span class="cp-state"></span>
          ${node ? `<span>${node.blocks.length} 个概念块</span>` : ""}
          ${s.minutes ? `<span>约 ${esc(s.minutes)} 分钟</span>` : ""}
          ${node?.kind === "lab" ? '<span class="cp-chip">Lab</span>' : ""}
          ${scope.length ? `<span class="cp-chip">${esc(scope.join(" · "))}</span>` : ""}
          ${targets.has(id) ? '<span class="cp-chip cp-bridge">跨课桥</span>' : ""}
        </div>
      </a>`;
    });
    for (const ex of exams.filter(ex => ex.afterChapter === ch.id)) {
      cards.push(`<a class="l-exam-row" href="${esc(ex.file)}">${IC("zap")} ${esc(ex.shortTitle)}</a>`);
    }
    sections.push(`<section class="cp-chapter" id="${esc(anchor)}">
      <h2><span>${esc(no)}</span>${esc(title)}</h2>${cards.join("\n")}
    </section>`);
  }
  return `<div class="cp-catalog" id="pane-ledger" hidden>
    <nav class="vmap-jumps" aria-label="章节索引" data-drag-scroll>${index.join("\n")}</nav>
    <div class="cp-flow" id="ledger-groups">${sections.join("\n")}</div>
  </div>`;
}

export function buildCoursePage({
  course, allCourses, courseCapabilities, examFilename, examMeta, examsList, glossaryMeta,
  graphData = null, courseBridges = [], katexCss, baseCss, probesHtml,
}) {
  const ex = examMeta || (examFilename && { file: examFilename, shortTitle: "考前冲刺" });
  const exams = examsList?.length ? examsList : ex ? [ex] : [];
  const courseCap = courseCapabilities.find(c => c.courseId === course.id);
  if (!courseCap) throw new Error("缺少课程插件清单 " + course.id);
  const code = courseCap.code;
  const mapBridges = courseBridges.map(bridge => {
    const target = allCourses?.find(c => c.id === bridge.targetCourseId);
    const targetCourseTitle = target ? [target.code, target.title].filter(Boolean).join(" · ") : bridge.targetCourseTitle;
    return { ...bridge, targetCourseTitle };
  });
  const examTrigger = exams.length > 1
    ? `<button type="button" aria-expanded="false" aria-controls="cp-exams">${IC("zap")}实战 ▾</button>`
    : exams.length ? `<a href="${esc(exams[0].file)}">${IC("zap")}实战</a>` : "";

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(course.title)} · 课程主页 · Learn</title>
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${PAN_ZOOM_CSS}${SKILL_MAP_CSS}${COURSE_PAGE_CSS}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: esc(code) })}
<main class="cp-wrap">
  <header class="cp-head">
    <div class="cp-title">
      <div class="cp-line"><a href="${REL}index.html">← 学习空间</a><b>${esc(code)}</b></div>
      <h1 style="view-transition-name:vt-ct-${String(course.id).replace(/[^a-zA-Z0-9_-]/g, "-")}">${esc(course.title)}</h1>
      <div class="cp-controls"><span class="cp-tag" id="cp-progress" aria-live="polite"></span><a class="ah-resume-card" id="cp-resume" hidden></a></div>
    </div>
    <div class="cp-dock">
      <div class="atlas-mode" id="atlas-mode" role="group" data-slide-group aria-label="课程视图" ${graphData ? "" : "hidden"}>
        <button type="button" data-am="atlas" aria-controls="pane-atlas">星图画布</button>
        <button type="button" data-am="compact" aria-controls="pane-ledger">章节目录</button>
      </div>
      <nav class="cp-links" aria-label="课程工具">
        ${glossaryMeta ? `<a href="${esc(glossaryMeta.file)}">${IC("book")}词典</a>` : ""}
        <a href="${REL}review.html?course=${esc(course.id)}">${IC("target")}复盘<small id="cp-rev-badge"></small></a>
        ${examTrigger}
        <button type="button" aria-expanded="false" aria-controls="cp-plugins">${IC("puzzle")}<span class="cp-plugin-label">本课插件</span><small id="r-pl-cnt"></small> ▾</button>
      </nav>
      ${exams.length > 1 ? `<nav class="cp-panel" id="cp-exams" aria-label="本课实战" hidden tabindex="-1">
        ${exams.map(e => `<a href="${esc(e.file)}">${esc(e.shortTitle)} →</a>`).join("\n")}
      </nav>` : ""}
      ${pluginPanel(courseCap)}
    </div>
  </header>
  <div id="pane-atlas" hidden><div id="skill-map-host"></div></div>
  ${renderCatalog(course, graphData, exams, courseBridges)}
</main>
${siteSearchMount(REL)}
${probesHtml}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${PAN_ZOOM_JS}</script>
<script>${NODE_MASTERY_JS}</script>
<script>${SKILL_MAP_JS}</script>
<script>(${installCoursePage.toString()})(${json({ id: course.id })}, ${json(graphData)}, ${json(mapBridges)});</script>
</body></html>`.replace(/^[ \t]+$/gm, "");
}
