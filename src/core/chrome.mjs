/* ============================================================
   Learn · 全局简洁中性顶栏（Site Chrome）
   - 所有主站页面共享同一套顶部栏结构与相对路径规则（100% 离线 file:// 兼容）
   - 仅保留日常高频功能：回首页 + 当前页位置 + 白昼/夜读切换 + 设置入口
   ============================================================ */

import { IC } from "./icons.mjs";

export function siteTopbar({ rel = "", ctx = "", active = "", showSearch = true } = {}) {
  const isSettings = active === "settings";
  const searchBtn = showSearch
    ? `<button type="button" class="lab-btn is-ghost site-search-btn" data-open-search aria-label="全局搜索">${IC("search")}<span class="site-search-lbl">搜索</span><kbd class="site-kbd">⌘K</kbd></button>`
    : "";
  return `<header class="site-bar">
  <div class="site-bar-in">
    <div class="site-bar-l">
      <a class="site-brand" href="${rel}index.html"><span class="dot"></span><span>Learn</span></a>
      ${ctx ? `<span class="site-ctx">${ctx}</span>` : ""}
    </div>
    <div class="site-actions">
      ${searchBtn}
      <button type="button" class="lab-btn" data-lab-theme aria-pressed="false">${IC("moon")}<span>夜读</span></button>
      <a class="lab-btn is-ghost${isSettings ? " is-cur-set" : ""}" href="${rel}settings.html" data-open-settings aria-label="设置">${IC("settings")}<span class="site-set-lbl">设置</span></a>
    </div>
  </div>
</header>`;
}
