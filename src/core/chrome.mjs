/* ============================================================
   Learn · 全局简洁中性顶栏（Site Chrome）
   - 所有主站页面共享同一套顶部栏结构与相对路径规则（100% 离线 file:// 兼容）
   - 顶栏仅放全局操作，课程内的目录、词典和考试共用一条导航
   ============================================================ */

import { IC } from "./icons.mjs";

export const SITE_FAVICON = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%23FFF7E8'/%3E%3Ccircle cx='16' cy='16' r='9' fill='%2315776F' stroke='%231D1B3A' stroke-width='2.5'/%3E%3Ccircle cx='21' cy='11' r='3.5' fill='%23C8461E'/%3E%3C/svg%3E">`;

export function siteTopbar({ rel = "", ctx = "", ctxShort = "", ctxButton = false, active = "", showSearch = true, homeLabel = "", middle = "" } = {}) {
  const isReview = active === "review";
  const isSettings = active === "settings";
  const searchBtn = showSearch
    ? `<button type="button" class="lab-btn is-ghost site-search-btn" data-open-search aria-label="全局搜索">${IC("search")}<span class="site-search-lbl">搜索</span><kbd class="site-kbd">⌘K</kbd></button>`
    : "";
  const ctxHtml = ctx
    ? ctxButton
      ? `<button type="button" class="site-ctx-btn" id="btn-topbar-toc" aria-expanded="false" aria-controls="course-side-drawer" aria-label="打开课程目录" data-press><span class="site-ctx-full">${ctx}</span><span class="site-ctx-short">${ctxShort || ctx}</span><span class="site-ctx-chev" aria-hidden="true">▾</span></button>`
      : `<span class="site-ctx">${ctx}</span>`
    : "";
  return `<a class="skip-link" href="#main-content">跳到正文</a>
<header class="site-bar">
  <div class="site-bar-in">
    <div class="site-bar-l">
      <button type="button" class="site-brand" data-href="${rel}index.html" aria-label="Learn 首页"><span class="dot"></span><span>Learn</span>${homeLabel ? `<span class="site-home">${homeLabel}</span>` : ""}</button>
${ctxHtml ? "      " + ctxHtml : ""}
    </div>
${middle}
    <div class="site-actions">
      ${searchBtn}
      <button type="button" class="lab-btn is-ghost site-rev-btn${isReview ? " is-cur-set" : ""}" data-href="${rel}review.html" data-open-review${isReview ? ' aria-current="page"' : ""} aria-label="复盘台">${IC("target")}<span class="site-rev-lbl">复盘</span></button>
      <button type="button" class="lab-btn" data-lab-theme aria-pressed="false">${IC("moon")}<span>夜读</span></button>
      <button type="button" class="lab-btn is-ghost${isSettings ? " is-cur-set" : ""}" data-href="${rel}settings.html" data-open-settings aria-label="设置">${IC("settings")}<span class="site-set-lbl">设置</span></button>
    </div>
  </div>
</header>`;
}

function examLabel({ shortTitle }) {
  if (shortTitle.includes("期中")) return "期中冲刺";
  if (shortTitle.includes("期末")) return "期末冲刺";
  if (shortTitle.includes("闭卷")) return shortTitle.split("复习")[0];
  return shortTitle.replace(/第 (.+) 章考前复习/, (_, chapters) => "Ch" + chapters.replaceAll(" ", "") + " 冲刺");
}

export function courseSubnav({ rel = "", active, hasGlossary, exams = [], pill = false, drawer = false }) {
  const links = [["course", "index.html", "星图与目录"]];
  if (hasGlossary) links.push(["glossary", "glossary.html", "双语词典"]);
  for (const ex of exams) links.push([ex.id, ex.file, examLabel(ex)]);
  const slot = drawer ? 'class="course-shortcuts"' :
    `class="course-subnav${pill ? " cp-subnav-pill" : ""}" data-drag-scroll data-scroll-fade`;
  return `<nav ${slot} aria-label="课程导航">
    ${links.map(([id, file, label]) => {
      const text = label.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
      const cur = active === id ? ' aria-current="page"' : "";
      return drawer
        ? `<a href="${rel}${file}"${cur}>${text}</a>`
        : `<button type="button" data-href="${rel}${file}"${cur}>${text}</button>`;
    }).join("")}
  </nav>`;
}

// 同一组筛选控件跨断点搬移，保留事件、选项、滑块与横向滚动位置。
export const FILTER_SHEET = `<button type="button" class="lab-btn filter-trigger" aria-haspopup="dialog" aria-controls="filter-sheet">筛选 ▾</button>
  <dialog class="filter-sheet" id="filter-sheet" aria-label="筛选">
    <div class="filter-heading">
      <strong>筛选</strong>
      <button type="button" class="lab-btn is-ghost" data-filter-reset>重置</button>
      <button type="button" class="lab-btn" data-filter-done>完成</button>
    </div>
  </dialog>`;

export function installFilterSheet() {
  const sheet = document.getElementById("filter-sheet");
  const filters = document.querySelector("[data-filters]");
  const home = document.createComment("inline filters");
  filters.before(home);
  const trigger = document.querySelector(".filter-trigger");
  const narrow = matchMedia("(max-width:1023px)");
  function place() {
    if (narrow.matches) sheet.append(filters);
    else {
      if (sheet.open) sheet.close();
      home.after(filters);
    }
  }
  narrow.addEventListener("change", place);
  place();
  trigger.addEventListener("click", () => {
    window.__labOpenDialog(sheet);
    window.__labSyncScrollFades(sheet);
    filters.querySelectorAll("[data-slide-group]").forEach(group => window.__labSyncSlider(group, true));
  });
  sheet.addEventListener("close", () => {
    if (narrow.matches) trigger.focus({ preventScroll: true });
  });
  sheet.addEventListener("click", event => {
    const rect = sheet.getBoundingClientRect();
    const backdrop = event.target === sheet && (event.clientY < rect.top || event.clientX < rect.left || event.clientX > rect.right);
    if (backdrop || event.target.closest("[data-filter-done]")) window.__labCloseDialog(sheet);
  });
}
