/* ============================================================
   Learn · 全局简洁中性顶栏（Site Chrome）
   - 所有主站页面共享同一套顶部栏结构与相对路径规则（100% 离线 file:// 兼容）
   - 仅保留日常高频功能：回首页 + 当前页位置 + 白昼/夜读切换 + 设置入口
   ============================================================ */

import { IC } from "./icons.mjs";

export function siteTopbar({ rel = "", ctx = "", ctxShort = "", ctxButton = false, active = "", showSearch = true, homeLabel = "" } = {}) {
  const isSettings = active === "settings";
  const searchBtn = showSearch
    ? `<button type="button" class="lab-btn is-ghost site-search-btn" data-open-search aria-label="全局搜索">${IC("search")}<span class="site-search-lbl">搜索</span><kbd class="site-kbd">⌘K</kbd></button>`
    : "";
  const ctxHtml = ctx
    ? ctxButton
      ? `<button type="button" class="site-ctx-btn" id="btn-topbar-toc" aria-expanded="false" aria-controls="course-side-drawer" aria-label="打开课程目录" data-press><span class="site-ctx-full">${ctx}</span><span class="site-ctx-short">${ctxShort || ctx}</span><span class="site-ctx-chev" aria-hidden="true">▾</span></button>`
      : `<span class="site-ctx">${ctx}</span>`
    : "";
  return `<header class="site-bar">
  <div class="site-bar-in">
    <div class="site-bar-l">
      <a class="site-brand" href="${rel}index.html"><span class="dot"></span><span>Learn</span>${homeLabel ? `<span class="site-home">${homeLabel}</span>` : ""}</a>
      ${ctxHtml}
    </div>
    <div class="site-actions">
      ${searchBtn}
      <button type="button" class="lab-btn" data-lab-theme aria-pressed="false">${IC("moon")}<span>夜读</span></button>
      <a class="lab-btn is-ghost${isSettings ? " is-cur-set" : ""}" href="${rel}settings.html" data-open-settings aria-label="设置">${IC("settings")}<span class="site-set-lbl">设置</span></a>
    </div>
  </div>
</header>`;
}
