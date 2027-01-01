/* ============================================================
   Learn · 统一设置中心（settings.html）
   6 大分区：主题配色 · 阅读排版 · 动效手感 · 插件管理 · AI 模板 · 数据备份
   - 100% 兼容主站既有 localStorage 键（learn.copyCfg / learn-theme 等）
   - 严格离线 file:// 相对路径，自动记录并回到来源学案页
   ============================================================ */

import { courseProgressNodes } from "./course-page.mjs";
import { IC } from "../core/icons.mjs";
import { EYE_PALETTES, STYLE_PRESETS, PLUGINS_REGISTRY, AI_BYOK_PRESETS } from "../core/store.mjs";
import { siteTopbar, SITE_FAVICON } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { AI_CLIENT_RUNTIME_JS } from "../core/ai-client.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";

function pluginCourseRow(course) {
  const id = course.courseId || course.id;
  if (!id || !/^[a-z0-9_-]{1,40}$/.test(id)) return "";
  const code = String(course.code || id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const caps = course.plugins;
  const count = PLUGINS_REGISTRY.filter(p => caps[p.id].supported).length;
  return `<div class="pl-course" data-course-id="${id}">
    <div class="pl-course-info">
      <b>${code}</b><span>配备 ${count}/${PLUGINS_REGISTRY.length}</span>
      <span class="pl-source"></span>
    </div>
    <div class="pl-actions">
      <button type="button" class="opt-pill" data-pl-reset="${id}" aria-label="${code} 恢复默认预设" disabled>恢复默认</button>
      <a href="courses/${id}/index.html#r-pl-list" aria-label="前往 ${code} 星图配置插件">去星图配置 →</a>
    </div>
    <details class="pl-course-matrix">
      <summary>配置插件</summary>
      <div class="pl-cells">
        ${PLUGINS_REGISTRY.map(p => `<div class="pl-cell">
          <button type="button" role="switch" aria-checked="false" data-course-plugin="${p.id}" ${caps[p.id].supported ? "" : "disabled"}>
            ${p.name}<small>${caps[p.id].supported ? "" : "未配备"}</small>
          </button>
          <button type="button" data-pl-inherit="${p.id}" aria-label="${code} ${p.name} 恢复默认" hidden>跟随默认</button>
        </div>`).join("")}
      </div>
    </details>
  </div>`;
}

export function buildSettingsPage({ katexCss, baseCss, K, rich, docOverflowScript, courseCapabilities, hasPrivateCourses = false }) {
  const recommended = PLUGINS_REGISTRY.map(p => p.id).filter(id => id !== "ask");
  const dayReadPals = EYE_PALETTES.filter((p) => p.mode === "day" && p.cat === "reading");
  const dayCodePals = EYE_PALETTES.filter((p) => p.mode === "day" && p.cat === "code");
  const nightReadPals = EYE_PALETTES.filter((p) => p.mode === "night" && p.cat === "reading");
  const nightCodePals = EYE_PALETTES.filter((p) => p.mode === "night" && p.cat === "code");
  const nightSpecialPals = EYE_PALETTES.filter((p) => p.mode === "night" && p.cat === "special");
  const dayPals = [...dayReadPals, ...dayCodePals];
  const nightPals = [...nightReadPals, ...nightCodePals, ...nightSpecialPals];

  const pageCss = `
.set-wrap{max-width:1160px;margin:0 auto;padding:30px 24px 88px}
.set-top{
  display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:20px;padding-bottom:16px;border-bottom:2px dashed var(--line-hair);
}
.set-top-l{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.set-top h1{margin:0;font:800 clamp(22px,3vw,30px)/1.2 var(--round);letter-spacing:-.02em;color:var(--ink)}
.set-pair-pill{
  display:inline-flex;align-items:center;gap:8px;padding:6px 13px;
  border:2px solid var(--line);border-radius:999px;background:var(--lab-surface);
  font:800 12.5px/1.2 var(--sans);color:var(--ink);
}
.set-pair-pill i{width:10px;height:10px;border-radius:50%;border:1.5px solid var(--line);display:inline-block}

.set-shell{
  display:grid;grid-template-columns:216px minmax(0,1fr);gap:22px;align-items:start;
}
.set-nav{
  position:sticky;top:calc(var(--topbar-h,56px) + 18px);
  background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:var(--shadow);padding:8px;
}
.set-nav-track{display:flex;flex-direction:column;gap:4px}
.set-nav-btn{
  display:flex;align-items:center;gap:9px;width:100%;padding:9px 11px;
  border:2px solid transparent;border-radius:11px;background:transparent;
  color:var(--ink2);font:800 13.5px/1.2 var(--sans);cursor:pointer;text-align:left;
  transition:background var(--dur-fast),color var(--dur-fast),border-color var(--dur-fast);
}
.set-nav-btn:hover{background:var(--lab-surface-2);color:var(--ink)}
.set-nav-btn.is-on{
  background:var(--lab-surface-2);border-color:var(--ink);color:var(--ink);
  box-shadow:2px 2px 0 var(--ink);
}
.set-nav-ico{width:20px;display:inline-flex;justify-content:center;flex:0 0 auto}
.set-nav-sub{margin-left:auto;font:700 12px ui-monospace,monospace;color:var(--ink2)}

.set-main{display:flex;flex-direction:column;gap:16px;min-width:0;padding-top:0;max-width:none}
.set-pane{display:none;flex-direction:column;gap:16px}
.set-pane.is-on{display:flex;animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}

.set-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:20px;
  box-shadow:var(--shadow);padding:20px 22px;display:flex;flex-direction:column;gap:14px;
}
.set-card-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.set-card-hd h2{margin:0 0 3px;font:800 18px/1.3 var(--round);color:var(--ink)}
.set-card-hd p{margin:0;font-size:13.5px;line-height:1.65;color:var(--ink2)}

/* ── 1. 主题配色：独立真色小画窗 ── */
.mode-seg{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .mode-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.mode-seg button{
  border:0;border-radius:8px;background:transparent;color:var(--ink2);
  font:800 12.5px var(--sans);padding:6px 13px;cursor:pointer;
}
.mode-seg button.is-on{color:var(--on-accent)}

.theme-pair-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.theme-col{display:flex;flex-direction:column;gap:10px}
.theme-col-hd{display:flex;align-items:center;justify-content:space-between;font:800 13.5px var(--round);color:var(--ink)}
.theme-col-hd small{font:700 11.5px var(--sans);color:var(--ink2)}
.theme-sub-lbl{
  display:flex;align-items:center;justify-content:space-between;
  margin-top:6px;padding:3px 2px;border-bottom:1px dashed var(--lab-border-soft);
  font:800 11.5px var(--sans);letter-spacing:.05em;color:var(--ink2);
}
.theme-sub-lbl.is-code{color:var(--accent)}
.theme-sub-lbl.is-special{color:var(--primary-ink)}
@media screen{
  .pal-astro{width:78px;height:32px;pointer-events:none}
}
@media print{.pal-astro{display:none}}
.pal-mini-code{
  display:flex;align-items:center;gap:6px;font:700 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}

.pal-card{
  display:flex;flex-direction:column;gap:6px;padding:10px 12px;
  border:2px solid var(--p-ink);border-radius:14px;
  background:var(--p-bg);color:var(--p-ink);cursor:pointer;text-align:left;
  transition:transform var(--dur-fast),box-shadow var(--dur-fast);
  position:relative;
}
.pal-card:hover{transform:translateY(-2px);box-shadow:3px 4px 0 var(--p-ink)}
.pal-card.is-bound{
  box-shadow:0 0 0 2px var(--lab-surface), 0 0 0 4.5px var(--p-ac), 4px 4px 0 var(--p-ink);
}
.pal-mini-win{
  background:var(--p-card);border:1.5px solid var(--p-ink);border-radius:10px;
  padding:8px 10px;display:flex;align-items:center;justify-content:space-between;gap:8px;
}
.pal-mini-txt{font:800 12px/1.3 var(--round);color:var(--p-ink)}
.pal-mini-bar{width:34px;height:9px;border-radius:999px;background:var(--p-ac);flex:0 0 auto}
.pal-meta-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.pal-meta-row b{font:800 14px var(--round);color:var(--p-ink)}
.pal-badge{
  font:800 11px/1 var(--sans);padding:4px 8px;border-radius:999px;
  border:1.5px solid var(--p-ink);background:var(--p-card);color:var(--p-ink);
}
.pal-card.is-bound .pal-badge{
  background:var(--p-pill,var(--p-ac));border-color:var(--p-ink);color:#fff;
}

/* ── 1.0 界面风格选择卡（各自保留真实质感微缩窗，不随全局切换丢失辨识度） ── */
.style-pair-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.style-card{
  display:flex;flex-direction:column;gap:10px;padding:14px 16px;
  border-radius:16px;background:var(--bg);color:var(--ink);
  cursor:pointer;text-align:left;
  transition:transform var(--dur-fast),box-shadow var(--dur-fast),border-color var(--dur-fast);
}
.style-card.is-editorial{
  border:1.5px solid var(--lab-border-soft);
  box-shadow:0 4px 16px rgba(18,16,32,.06);
}
.xa-night .style-card.is-editorial{box-shadow:0 8px 22px rgba(0,0,0,.32)}
.style-card.is-editorial:hover{transform:translateY(-2px);border-color:var(--accent)}
.style-card.is-brutalist{
  --st-b-line:#1D1B3A;
  border:2px solid var(--st-b-line);
  box-shadow:4px 4px 0 var(--st-b-line);
}
.xa-night .style-card.is-brutalist{--st-b-line:#625B78}
.style-card.is-brutalist:hover{transform:translate(-1px,-2px);box-shadow:5px 6px 0 var(--st-b-line)}
.style-card.is-on{
  border-color:var(--accent)!important;
  box-shadow:0 0 0 2px var(--lab-surface),0 0 0 4px var(--accent)!important;
}
.style-card.is-brutalist.is-on{
  box-shadow:0 0 0 2px var(--lab-surface),0 0 0 4px var(--accent),5px 5px 0 var(--st-b-line)!important;
}
.st-mini{
  padding:11px 12px;border-radius:12px;background:var(--lab-surface);
  display:flex;align-items:center;justify-content:space-between;gap:10px;
}
.style-card.is-editorial .st-mini{
  border:1.5px solid var(--lab-border-soft);
  box-shadow:0 3px 12px rgba(18,16,32,.05);
}
.style-card.is-brutalist .st-mini{
  border:2px solid var(--st-b-line);
  box-shadow:3px 3px 0 var(--st-b-line);
}
.st-mini-l{display:flex;flex-direction:column;gap:4px;min-width:0}
.st-mini-l b{font:800 12.5px/1.2 var(--round);color:var(--ink)}
.st-mini-l span{font:600 11px/1.3 var(--sans);color:var(--ink2)}
.st-mini-btn{
  flex:0 0 auto;padding:5px 10px;border-radius:8px;
  background:var(--accent);color:var(--on-accent);font:800 11px/1 var(--sans);
}
.xa-night .st-mini-btn{background:var(--night-pill-bg,var(--accent-deep))}
.style-card.is-editorial .st-mini-btn{
  border:1px solid transparent;box-shadow:0 2px 8px color-mix(in srgb,var(--accent) 24%,transparent);
}
.style-card.is-brutalist .st-mini-btn{
  border:2px solid var(--st-b-line);box-shadow:2px 2px 0 var(--st-b-line);
}
.st-meta{display:flex;align-items:center;justify-content:space-between;gap:8px}
.st-meta b{font:800 15px var(--round);color:var(--ink)}
.st-badge{
  font:800 11px/1 var(--sans);padding:4px 9px;border-radius:999px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface);color:var(--ink2);
}
.style-card.is-on .st-badge{
  background:var(--accent);border-color:var(--accent);color:var(--on-accent);
}
.xa-night .style-card.is-on .st-badge{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.st-desc{font-size:12.5px;line-height:1.55;color:var(--ink2)}
.pal-desc{font-size:12px;line-height:1.5;color:var(--p-ink);opacity:.88}

/* ── 2. 阅读排版 ── */
.ctrl-rows{display:flex;flex-direction:column;gap:10px}
.ctrl-row{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:11px 14px;border:1.5px solid var(--lab-border-soft);border-radius:13px;background:var(--lab-surface-2);
}
.ctrl-row-l b{display:block;font:800 13.5px var(--round);color:var(--ink)}
.pill-group{display:flex;gap:6px;flex-wrap:wrap}
.opt-pill{
  padding:6px 12px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 12px var(--sans);cursor:pointer;
  transition:all var(--dur-fast);
}
.opt-pill:hover{background:var(--lab-surface-3);color:var(--ink)}
.opt-pill.is-on{background:var(--accent);color:var(--on-accent);box-shadow:2px 2px 0 var(--line)}
.xa-night .opt-pill.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}

.read-pv-stage{
  border:2px dashed var(--line-hair);border-radius:16px;padding:16px;background:var(--bg);
  overflow-x:auto;
}
.read-pv-card{
  margin:0 auto;max-width:var(--read-max,780px);
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:18px 20px;box-shadow:3px 3px 0 var(--line);
  font-size:var(--read-fs,16px);line-height:var(--read-lh,1.85);
  transition:max-width 280ms var(--ease-fold),font-size 180ms var(--ease-out);
}
.read-pv-card h3{margin:0 0 8px;font:800 1.2em/1.35 var(--round);color:var(--ink)}
.read-pv-card p{margin:0 0 10px;color:var(--ink)}
.read-pv-card .fx{margin:8px 0 0;padding:10px 14px;overflow-x:auto}
.read-pv-meta{margin-top:8px;font:700 11.5px ui-monospace,monospace;color:var(--ink2)}

/* ── 3. 动效手感 ── */
.motion-tier-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.motion-tier{
  display:flex;flex-direction:column;gap:6px;padding:14px;
  border:2px solid var(--lab-border-soft);border-radius:14px;background:var(--lab-surface-2);
  color:var(--ink);cursor:pointer;text-align:left;
  transition:background-color var(--dur-fast),border-color var(--dur-fast),box-shadow var(--dur-fast);
}
.motion-tier:hover{border-color:var(--line)}
.motion-tier.is-on{border-color:var(--ink);background:var(--lab-surface);box-shadow:3px 3px 0 var(--ink)}
.motion-tier b{display:flex;align-items:center;justify-content:space-between;width:100%;font:800 15px var(--round)}
.motion-tier b::after{
  content:"";width:14px;height:14px;box-sizing:border-box;border-radius:50%;
  border:1.5px solid var(--line-hair);background:var(--lab-surface);
}
.motion-tier.is-on b::after{border:4px solid var(--accent)}
.motion-tier small,#pane-motion .sw-row small,#pane-plugins .sw-row small{
  display:block;font-size:12.5px;line-height:1.6;color:var(--ink2);
}
#pane-motion .sw-row small,#pane-plugins .sw-row small{margin-top:4px}
.set-feedback{font:700 13px/1.6 var(--sans);color:var(--ink);overflow-wrap:anywhere}
.set-feedback:empty{display:none}
.set-feedback.is-error{
  padding:10px 14px;border-radius:11px;
  background:color-mix(in srgb,#B5322A 9%,var(--lab-surface));
  border:1.5px solid color-mix(in srgb,#B5322A 44%,var(--lab-border-soft));
  color:color-mix(in srgb,#991B1B 82%,var(--ink));
}
.xa-night .set-feedback.is-error{
  background:color-mix(in srgb,#EB6F92 14%,var(--lab-surface));
  border-color:color-mix(in srgb,#EB6F92 52%,var(--lab-border-soft));
  color:#FFD6DF;
}

.sw-row{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:10px 14px;border:1.5px solid var(--lab-border-soft);border-radius:13px;background:var(--lab-surface-2);
}
.sw-row b{display:block;font:800 13.5px var(--round);color:var(--ink)}
.sw-row small{font-size:12px;color:var(--ink2)}
.sw-btn{
  position:relative;flex:0 0 auto;width:42px;height:24px;border-radius:999px;
  border:2px solid var(--line);background:var(--lab-surface-3);cursor:pointer;
  transition:background 180ms;padding:0;
}
.sw-btn::after{
  content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;
  background:var(--lab-surface);border:1.5px solid var(--line);
  transition:transform 220ms var(--ease-fold);
}
.sw-btn[aria-checked="true"]{background:var(--accent)}
.xa-night .sw-btn[aria-checked="true"]{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.sw-btn[aria-checked="true"]::after{transform:translateX(18px);background:var(--on-accent)}
:is(#pane-motion,#pane-plugins) .sw-btn::before{content:"";position:absolute;inset:-12px -4px}
:is(#pane-motion,#pane-plugins) .sw-btn[aria-checked="false"]::after{background:var(--ink2);border-color:transparent}

/* ── 4. 插件管理（左精简列表 + 右实时交互预览） ── */
.pl-purity{background:var(--primary-bg);border-color:var(--primary)}
.pl-purity b{display:flex;align-items:center;gap:6px;font-size:15px}
.pl-course,.pl-actions,.pl-course-info,.pl-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.pl-toolbar,.pl-course{justify-content:space-between}
.pl-course{padding:10px 0;border-bottom:1px solid var(--lab-border-soft);font:700 12.5px var(--sans);color:var(--ink2)}
.pl-course:first-child{padding-top:0}
.pl-course-matrix{flex-basis:100%;min-width:0}
.pl-course-matrix summary{cursor:pointer;color:var(--accent);padding:4px 0}
.pl-cells{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(144px,100%),1fr));gap:8px;margin-top:8px}
.pl-cell{border:1px solid var(--lab-border-soft);border-radius:12px;display:grid;align-content:start}
.pl-cell button{background:none;border:0;color:var(--ink);font:700 12px var(--sans);padding:9px;cursor:pointer;border-radius:11px}
.pl-cell small{display:block;margin-top:5px;color:var(--ink2);font-size:11px}
.pl-cell button[aria-checked="true"]{background:var(--primary-bg);color:var(--accent)}
.pl-cell button:disabled{cursor:default;opacity:.55}
.pl-cell [data-pl-inherit]{font-size:11px;color:var(--accent);text-decoration:underline}
.pl-cell button:enabled:hover{box-shadow:inset 0 0 0 1px var(--accent)}
.pl-course b{min-width:85px;font:800 14px var(--round);color:var(--ink)}
.pl-source{padding:4px 9px;border-radius:999px;background:var(--lab-surface-2);font-size:11.5px}
.pl-source.is-custom{background:var(--primary-bg);color:var(--primary-ink)}
.pl-actions a{padding:6px 0;color:var(--ink);text-underline-offset:3px}
.pl-actions button:disabled{opacity:.55;cursor:default;background:var(--lab-surface-2);border-color:var(--lab-border-soft)}
.pl-sync-note{font-size:13px;color:var(--ink2)}
@media (max-width:620px){
  .motion-tier{padding:10px 12px;gap:3px}
  .pl-actions{width:100%;justify-content:space-between}
  #pane-plugins .set-card,#pane-motion .set-card{padding:16px}
  #set-pl-sync{width:100%;justify-content:center}
}
.pl-search{
  flex:1;min-width:170px;padding:7px 11px;border:2px solid var(--line);border-radius:10px;
  background:var(--bg);color:var(--ink);font:700 13px var(--sans);
}
.pl-split{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}
.pl-list{display:flex;flex-direction:column;gap:8px}
.pl-item{
  border:2px solid var(--lab-border-soft);border-radius:14px;background:var(--lab-surface-2);
  transition:border-color var(--dur-fast),background var(--dur-fast),box-shadow var(--dur-fast);
  overflow:hidden;
}
.pl-item:hover{border-color:var(--line)}
.pl-item.is-sel{border-color:var(--ink);background:var(--lab-surface);box-shadow:3px 3px 0 var(--ink)}
.pl-row{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:11px 13px;cursor:pointer;
}
.pl-row-info{display:flex;flex-direction:column;gap:3px;min-width:0}
.pl-row-top{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.pl-row-top b{font:800 14.5px var(--round);color:var(--ink)}
.pl-ltag{
  font:800 11px/1 ui-monospace,monospace;padding:3px 6px;border-radius:6px;
  border:1.5px solid var(--line);background:var(--lab-surface);color:var(--ink);
}
.pl-ltag.t-l1{background:var(--lab-surface-3);color:var(--ink2)}
.pl-ltag.t-l2{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-deep)}
.xa-night .pl-ltag.t-l2{background:var(--accent-deep);color:var(--on-accent)}
.pl-ltag.t-l3{background:var(--primary-bg);border-color:var(--primary);color:var(--primary-ink)}
.pl-ltag.t-l4{background:var(--lab-surface-3);border-color:var(--line);color:var(--ink)}
.pl-row-info small{font-size:12px;line-height:1.45;color:var(--ink2)}
.pl-core-pill{
  font:800 11px/1 var(--sans);padding:5px 9px;border-radius:999px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-3);color:var(--ink2);white-space:nowrap;
}

.pl-pv-stage{
  position:sticky;top:calc(var(--topbar-h,56px) + 18px);
  border:2px solid var(--line);border-radius:16px;background:var(--bg);
  box-shadow:3px 3px 0 var(--line);padding:15px 16px;
  display:flex;flex-direction:column;gap:11px;
}
.pl-pv-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.pl-pv-hd h3{margin:0;font:800 16px var(--round);color:var(--ink);display:inline-flex;align-items:center;gap:7px}
.pl-pv-desc{margin:0;font-size:12.5px;line-height:1.6;color:var(--ink2)}
.pl-pv-box{
  border:1.5px solid var(--line);border-radius:12px;background:var(--lab-surface);
  padding:12px;display:flex;flex-direction:column;gap:8px;
}
.pl-pv-note{
  font-size:11.5px;line-height:1.55;color:var(--ink2);
  padding-top:8px;border-top:1.5px dashed var(--lab-border-soft);
}
.pl-mob-pv{display:none;padding:0 13px 13px}
.pl-item.is-sel .pl-mob-pv{animation:lab-swap-in 220ms var(--ease-fold) both}

.mp-pills{display:flex;gap:6px;flex-wrap:wrap}
.mp-pill{
  padding:5px 9px;border:1.5px solid var(--line);border-radius:9px;background:var(--lab-surface-2);
  font:800 11.5px var(--sans);color:var(--ink);cursor:pointer;transition:opacity 160ms,transform 160ms;
}
.mp-pill.is-hi{transform:translateY(-1px);box-shadow:2px 2px 0 var(--line)}
.mp-pill.is-dim{opacity:.38}
.mp-pill[data-r="in"]{border-bottom:3.5px solid #15776F}
.mp-pill[data-r="op"]{border-bottom:3.5px solid #D97706}
.mp-pill[data-r="out"]{border-bottom:3.5px solid #6D55B8}
.mp-cloze{
  display:inline-block;padding:0 6px;border-radius:5px;font-weight:800;cursor:pointer;
  background:#B5322A;color:transparent;-webkit-user-select:none;user-select:none;transition:all 160ms;
}
.xa-night .mp-cloze{background:#C9705C}
.mp-cloze.is-open{background:var(--primary-bg);color:var(--primary-ink)}
.mp-det{border:1.5px solid var(--lab-border-soft);border-radius:8px;padding:6px 9px;background:var(--lab-surface-2);font-size:12px}
.mp-det summary{cursor:pointer;font-weight:800;color:var(--ink);min-height:auto}
.mp-det summary::before,.mp-det summary::after{display:none}
.mp-det p{margin:4px 0 0;color:var(--ink2)}
.mp-det[open] p{animation:lab-swap-in 200ms var(--ease-out) both}
.mp-grid-pad{
  height:76px;border:1.5px dashed var(--line);border-radius:9px;position:relative;cursor:pointer;
  background-color:var(--lab-surface-2);
  background-image:repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 16px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 16px);
  display:grid;place-items:center;
}
.mp-mini-seg{display:inline-flex;gap:4px}
.mp-mini-seg button{
  padding:3px 9px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink2);font:800 11px var(--sans);cursor:pointer;
}
.mp-mini-seg button.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .mp-mini-seg button.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}

/* ── 5. AI 模板 ── */
.ai-field{display:flex;flex-direction:column;gap:5px}
.ai-field label{font:800 13px var(--round);color:var(--ink)}
.ai-field input[type="text"],.ai-field textarea{
  width:100%;padding:9px 11px;border:2px solid var(--lab-border-soft);border-radius:10px;
  background:var(--bg);color:var(--ink);font:13.5px/1.65 var(--sans);resize:vertical;
}
.ai-field input:focus,.ai-field textarea:focus{outline:none;border-color:var(--ink)}
.ai-pv-box{
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);border-radius:12px;
  padding:11px 14px;font:12.5px/1.75 ui-monospace,Menlo,Consolas,monospace;color:var(--ink2);
  white-space:pre-wrap;word-break:break-word;max-height:200px;overflow:auto;
}

/* ── 6. 数据备份 ── */
.data-kv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.data-kv{padding:10px 12px;border:1.5px solid var(--lab-border-soft);border-radius:11px;background:var(--lab-surface-2)}
.data-kv span{display:block;font:700 11.5px var(--sans);color:var(--ink2);margin-bottom:2px}
.data-kv b{font:800 13px var(--round);color:var(--ink)}
.json-box{
  width:100%;min-height:106px;padding:9px 11px;border:2px solid var(--lab-border-soft);border-radius:11px;
  background:var(--bg);color:var(--ink);font:12px/1.6 ui-monospace,monospace;resize:vertical;
}

@media (max-width:900px){
  .pl-split{grid-template-columns:minmax(0,1fr)}
  .pl-pv-stage{display:none}
  .pl-item.is-sel .pl-mob-pv{display:block}
}
@media (max-width:860px){
  .set-wrap{padding:22px 14px 72px}
  .set-shell{grid-template-columns:minmax(0,1fr);gap:14px}
  .set-nav{position:static;padding:4px 6px}
  .set-nav-track{flex-direction:row;overflow-x:auto;scrollbar-width:none;padding:6px 10px 7px 6px}
  .set-nav-track::-webkit-scrollbar{display:none}
  .set-nav-btn{width:auto;min-height:40px;flex:0 0 auto;white-space:nowrap;padding:7px 11px}
  .set-nav-sub{display:none}
  .theme-pair-grid,.style-pair-grid,.motion-tier-grid,.data-kv-grid{grid-template-columns:minmax(0,1fr)}
}
`;

  const renderPalCard = (p, role) => {
    const attr = role === "day" ? `data-bind-day="${p.id}"` : `data-bind-night="${p.id}"`;
    const isCode = p.cat === "code" && Array.isArray(p.syn);
    const miniInner = isCode
      ? `<span class="pal-mini-code"><i style="font-style:normal;color:${p.syn[0]}">static</i> <i style="font-style:normal;color:${p.syn[1]}">int</i> <i style="font-style:normal;color:${p.syn[3]}">sum</i>(<i style="font-style:normal;color:${p.syn[2]}">"ok"</i>)</span><span class="pal-mini-bar"></span>`
      : p.id === "astrolabe"
      ? `<span class="pal-mini-txt">暖金星图</span>
         <svg class="pal-astro" viewBox="0 0 78 32" aria-hidden="true" fill="${p.ink}">
           <path d="M6 9 19 6 31 11 43 18 60 26 72 13 48 8 43 18" fill="none" stroke="${p.primary}" stroke-opacity=".6"/>
           <path d="M6 9h.1M19 6h.1M31 11h.1M43 18h.1M60 26h.1M72 13h.1M48 8h.1" stroke="${p.ink}" stroke-width="3" stroke-linecap="round"/>
           <path d="M19 1l1 4 4 1-4 1-1 4-1-4-4-1 4-1ZM72 7l1 5 4 1-4 1-1 5-1-5-4-1 4-1Z" fill="${p.primary}"/>
         </svg>`
      : `<span class="pal-mini-txt">§7.1 分部积分</span><span class="pal-mini-bar"></span>`;
    return `<button type="button" class="pal-card" ${attr} style="--p-bg:${p.bg};--p-card:${p.card};--p-ac:${p.accent};--p-pill:${p.pillBg || p.accent};--p-ink:${p.ink}">
      <div class="pal-mini-win">
        ${miniInner}
      </div>
      <div class="pal-meta-row">
        <b>${p.name}</b>
        <span class="pal-badge">${role === "day" ? "设为白昼" : "设为夜读"}</span>
      </div>
      <span class="pal-desc">${p.desc}</span>
    </button>`;
  };

  const body = `
<div class="set-wrap">
  <section class="set-top m-reveal">
    <div class="set-top-l">
      <button type="button" class="lab-btn" data-href="index.html" id="set-back-btn">← 返回</button>
      <h1>设置</h1>
    </div>
    <div class="set-pair-pill" id="set-pair-pill"></div>
  </section>

  <div class="set-shell">
    <aside class="set-nav" aria-label="设置分组">
      <div class="set-nav-track" id="set-nav" data-drag-scroll data-scroll-fade role="tablist">
        <button type="button" class="set-nav-btn is-on" data-tab="theme" role="tab" aria-selected="true"><span class="set-nav-ico">${IC("palette")}</span><span>主题与风格</span></button>
        <button type="button" class="set-nav-btn" data-tab="reading" role="tab" aria-selected="false"><span class="set-nav-ico">${IC("type")}</span><span>阅读排版</span></button>
        <button type="button" class="set-nav-btn" data-tab="motion" role="tab" aria-selected="false"><span class="set-nav-ico">${IC("sparkles")}</span><span>动效手感</span></button>
        <button type="button" class="set-nav-btn" data-tab="plugins" role="tab" aria-selected="false"><span class="set-nav-ico">${IC("puzzle")}</span><span>插件管理</span><span class="set-nav-sub" id="nav-pl-cnt">0/${PLUGINS_REGISTRY.length}</span></button>
        <button type="button" class="set-nav-btn" data-tab="ai" role="tab" aria-selected="false"><span class="set-nav-ico">${IC("message")}</span><span>AI 模板</span></button>
        <button type="button" class="set-nav-btn" data-tab="data" role="tab" aria-selected="false"><span class="set-nav-ico">${IC("database")}</span><span>数据备份</span></button>
      </div>
    </aside>

    <main class="set-main" id="main-content">
      <!-- 1. 主题与风格 -->
      <section class="set-pane is-on" id="pane-theme">
        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>界面风格</h2>
              <p>全站外观质感独立于 ${EYE_PALETTES.length} 套主题色盘，可与任意白昼或夜读配色自由组合。</p>
            </div>
          </div>

          <div class="style-pair-grid" id="style-pair-grid" role="group" aria-label="选择界面风格">
            ${STYLE_PRESETS.map(
              (st) => `<button type="button" class="style-card is-${st.id}" data-set-style="${st.id}" aria-pressed="false">
                <div class="st-mini" aria-hidden="true">
                  <div class="st-mini-l"><b>${st.id === "editorial" ? "§1.1 柔和书卷" : "§1.1 印刷手账"}</b><span>${st.id === "editorial" ? "1.5px 柔边，轻弥散影" : "2px 实墨线，实体硬投影"}</span></div>
                  <span class="st-mini-btn">继续学 →</span>
                </div>
                <div class="st-meta">
                  <b>${st.name}</b>
                  <span class="st-badge" data-style-badge>切换</span>
                </div>
                <span class="st-desc">${st.desc}</span>
              </button>`
            ).join("")}
          </div>
        </article>

        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>白昼与夜读默认主题</h2>
              <p>各选一套即可，平时用顶栏的「白昼 / 夜读」按钮一键切换。</p>
            </div>
            <div class="mode-seg" id="set-mode-seg" data-slide-group>
              <button type="button" data-sm="day">${IC("sun")} 白昼</button>
              <button type="button" data-sm="night">${IC("moon")} 夜读</button>
            </div>
          </div>

          <div class="theme-pair-grid">
            <div class="theme-col">
              <div class="theme-col-hd"><span>${IC("sun")} 白昼默认</span><small>${dayPals.length} 套浅色</small></div>
              <div class="theme-sub-lbl"><span>纸面护眼</span><span>${dayReadPals.length} 套</span></div>
              ${dayReadPals.map((p) => renderPalCard(p, "day")).join("")}
              <div class="theme-sub-lbl is-code"><span>编程代码 IDE 风格</span><span>${dayCodePals.length} 套</span></div>
              ${dayCodePals.map((p) => renderPalCard(p, "day")).join("")}
            </div>
            <div class="theme-col">
              <div class="theme-col-hd"><span>${IC("moon")} 夜读默认</span><small>${nightPals.length} 套暗色</small></div>
              <div class="theme-sub-lbl"><span>纸面护眼</span><span>${nightReadPals.length} 套</span></div>
              ${nightReadPals.map((p) => renderPalCard(p, "night")).join("")}
              <div class="theme-sub-lbl is-code"><span>编程代码 IDE 风格</span><span>${nightCodePals.length} 套</span></div>
              ${nightCodePals.map((p) => renderPalCard(p, "night")).join("")}
              <div class="theme-sub-lbl is-special"><span>限定主题</span><span>${nightSpecialPals.length} 套</span></div>
              ${nightSpecialPals.map((p) => renderPalCard(p, "night")).join("")}
            </div>
          </div>
        </article>
      </section>

      <!-- 2. 阅读排版 -->
      <section class="set-pane" id="pane-reading">
        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>阅读排版</h2>
              <p>调整字号、栏宽与行距，下方实时预览并自动同步至所有学案页。</p>
            </div>
            <button type="button" class="lab-btn is-ghost" id="btn-read-reset">恢复默认</button>
          </div>

          <div class="ctrl-rows">
            <div class="ctrl-row">
              <div class="ctrl-row-l"><b>双语术语提示</b><p>在正文和自测题干中点按英文术语，查看译名和释义。</p></div>
              <button type="button" class="lab-btn" data-gl-toggle aria-label="双语术语提示" aria-pressed="true">双语术语提示</button>
            </div>
            <div class="ctrl-row">
              <div class="ctrl-row-l"><b>字号</b></div>
              <div class="pill-group" id="rg-fs">
                <button type="button" class="opt-pill" data-fs="14.5px">14.5px 紧凑</button>
                <button type="button" class="opt-pill" data-fs="16px">16px 标准</button>
                <button type="button" class="opt-pill" data-fs="17.5px">17.5px 舒目</button>
                <button type="button" class="opt-pill" data-fs="19px">19px 大字</button>
              </div>
            </div>

            <div class="ctrl-row">
              <div class="ctrl-row-l"><b>栏宽</b></div>
              <div class="pill-group" id="rg-w">
                <button type="button" class="opt-pill" data-w="640px">640px 窄栏</button>
                <button type="button" class="opt-pill" data-w="780px">780px 标准</button>
                <button type="button" class="opt-pill" data-w="940px">940px 宽幅</button>
              </div>
            </div>

            <div class="ctrl-row">
              <div class="ctrl-row-l"><b>行距</b></div>
              <div class="pill-group" id="rg-lh">
                <button type="button" class="opt-pill" data-lh="1.65">1.65 紧凑</button>
                <button type="button" class="opt-pill" data-lh="1.85">1.85 标准</button>
                <button type="button" class="opt-pill" data-lh="2.05">2.05 舒展</button>
              </div>
            </div>
          </div>

          <div class="read-pv-stage">
            <div class="read-pv-card" id="read-pv-card">
              <h3>分部积分的直觉</h3>
              <p>${rich("遇到 $\\int x e^x\\,dx$ 或 $\\int \\ln x\\,dx$ 时，把求导后会变简单的一项选作 $u$，剩余部分吸收为 $dv$，积分难度就会立刻降低。")}</p>
              <div class="fx">${K("\\int u\\,dv = uv - \\int v\\,du", true)}</div>
              <div class="read-pv-meta" id="read-pv-meta"></div>
            </div>
          </div>
        </article>
      </section>

      <!-- 3. 动效手感 -->
      <section class="set-pane" id="pane-motion">
        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>动效手感</h2>
              <p>选择界面响应方式，切换后立即生效。</p>
            </div>
          </div>

          <div class="motion-tier-grid" id="motion-tiers" role="group" aria-label="界面动效">
            <button type="button" class="motion-tier" data-mt="snappy">
              <b>灵动</b>
              <small>轻快的弹性反馈，过渡顺滑。</small>
            </button>
            <button type="button" class="motion-tier" data-mt="gentle">
              <b>柔和</b>
              <small>过渡时间更短，缓动更平稳。</small>
            </button>
            <button type="button" class="motion-tier" data-mt="off">
              <b>无动效</b>
              <small>减少界面弹跳与过渡动画，响应更利落。可在下方单独保留星光。</small>
            </button>
          </div>

          <div class="ctrl-rows">
            <div class="sw-row">
              <div>
                <b id="ambient-label">主题星空氛围微动效</b>
                <small id="ambient-desc">让暖金星图和阅读页边的星光缓慢微烁。选「无动效」也可开启，系统启用「减少动态效果」时自动关闭。</small>
              </div>
              <button type="button" class="sw-btn" role="switch" data-mp="ambient" aria-checked="true" aria-labelledby="ambient-label" aria-describedby="ambient-desc"></button>
            </div>
            <div class="sw-row">
              <div>
                <b id="radial-label">昼夜切换幕布过渡</b>
                <small id="radial-desc">切换昼夜时，幕布从上方柔和铺开。关闭后改为平滑淡变。选了无动效时直接切换。</small>
              </div>
              <button type="button" class="sw-btn" role="switch" data-mp="radial" aria-checked="true" aria-labelledby="radial-label" aria-describedby="radial-desc"></button>
            </div>
          </div>
          <div class="set-feedback" role="status" id="motion-result"></div>
        </article>
      </section>

      <!-- 4. 插件管理 -->
      <section class="set-pane" id="pane-plugins">
        <article class="set-card">
          <div class="sw-row pl-purity">
            <div>
              <b id="purity-label">${IC("shield")} 全局纯净模式</b>
              <small id="purity-desc">暂停全站可选插件，保留基础阅读（L1）。关闭后，各课自动恢复原配置。</small>
            </div>
            <button type="button" class="sw-btn" id="set-pl-purity" role="switch" aria-checked="false" aria-labelledby="purity-label" aria-describedby="purity-desc"></button>
          </div>
          <div class="set-card-hd">
            <div>
              <h2>各课程插件</h2>
              <p>展开课程可单独开关插件，也可以恢复为跟随默认预设。</p>
            </div>
          </div>
          <div id="set-pl-courses">${courseCapabilities.map(pluginCourseRow).join("")}</div>
          <div class="pl-toolbar">
            <span class="pl-sync-note" id="pl-sync-note">同步会清除所有课程的独立设置，统一采用下方预设。</span>
            <button type="button" class="lab-btn is-accent" id="set-pl-sync" aria-describedby="pl-sync-note">${IC("layers")} 一键同步到全部课程</button>
          </div>
          <div class="set-feedback" id="pl-result" role="status"></div>
        </article>

        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>新课默认插件预设</h2>
              <p>新课和未单独设置的插件会跟随这里的选择。已有的单课设置会保留。</p>
              <p id="pl-paused" hidden>纯净模式已开启。下方显示保存的预设，关闭纯净模式后生效。</p>
            </div>
            <button type="button" class="lab-btn is-ghost" data-href="plugin-guide.html">${IC("info")} 插件说明 →</button>
          </div>

          <div class="pl-toolbar">
            <input type="search" class="pl-search" id="set-pl-q" aria-label="搜索插件或层级" placeholder="搜索插件或层级">
            <div class="pill-group" id="set-pl-presets">
              <button type="button" class="opt-pill" data-pp="study">推荐方案 (${recommended.length})</button>
              <button type="button" class="opt-pill" data-pp="full">全开方案 (${PLUGINS_REGISTRY.length})</button>
            </div>
          </div>

          <div class="pl-split">
            <div class="pl-list" id="set-pl-list">
              <div class="pl-item" data-pid="core">
                <div class="pl-row">
                  <div class="pl-row-info">
                    <div class="pl-row-top">
                      <b>基础阅读</b>
                      <span class="pl-ltag t-l1">L1</span>
                    </div>
                    <small>正文、公式、主题与阅读进度，始终开启。</small>
                  </div>
                  <span class="pl-core-pill">${IC("lock")} 常驻</span>
                </div>
                <div class="pl-mob-pv"></div>
              </div>
              ${PLUGINS_REGISTRY.map(
                (p) => `<div class="pl-item" data-pid="${p.id}">
                  <div class="pl-row">
                    <div class="pl-row-info">
                      <div class="pl-row-top">
                        <b>${p.name}</b>
                        <span class="pl-ltag t-${p.layer.toLowerCase()}">${p.layer}</span>
                      </div>
                      <small>${p.desc}</small>
                    </div>
                    <button type="button" class="sw-btn" role="switch" data-pl-toggle="${p.id}" aria-checked="false" aria-label="切换 ${p.name}"></button>
                  </div>
                  <div class="pl-mob-pv"></div>
                </div>`
              ).join("")}
            </div>

            <aside class="pl-pv-stage" id="pl-pv-stage" aria-label="插件效果预览"></aside>
          </div>
        </article>
      </section>

      <!-- 5. AI 模板 -->
      <section class="set-pane" id="pane-ai">
        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>AI 伴读与复制模板</h2>
              <p>设定默认追问模型，以及「复制卡片给 AI」时附带的文字。</p>
            </div>
            <button type="button" class="lab-btn is-ghost" id="btn-ai-reset">恢复默认</button>
          </div>

          <div class="ctrl-row">
            <div class="ctrl-row-l"><b>默认模型</b></div>
            <div class="pill-group" id="ai-model-pills">
              <button type="button" class="opt-pill" data-am="Gemini 2.5 Pro">Gemini 2.5 Pro</button>
              <button type="button" class="opt-pill" data-am="DeepSeek-R1">DeepSeek-R1</button>
              <button type="button" class="opt-pill" data-am="Claude 3.7 Sonnet">Claude 3.7 Sonnet</button>
            </div>
          </div>

          <div class="sw-row">
            <div><b>复制时带上教材与章节</b><small>让外部 AI 知道你在用哪本书、哪一节</small></div>
            <button type="button" class="sw-btn" role="switch" id="ai-inc-head" aria-checked="true"></button>
          </div>

          <div class="ai-field">
            <label for="ai-intro">粘在正文前面的话（留空不加）</label>
            <textarea id="ai-intro" rows="2" placeholder="例如：请先提示思路，不要直接给答案。"></textarea>
          </div>

          <div class="ai-field">
            <label for="ai-footer">粘在正文后面的引导词（留空不加）</label>
            <input type="text" id="ai-footer" placeholder="我的问题">
          </div>

          <div class="ai-pv-box" id="ai-pv-box"></div>
        </article>

        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>${IC("key")} 本地直连模型（BYOK，可选）</h2>
              <p>供未来 CS 代码走查、推导批改与实时变式题使用；不填也能 100% 离线使用全部基础功能。</p>
            </div>
            <button type="button" class="lab-btn is-accent" id="btn-byok-test">${IC("zap")} 测试连通性</button>
          </div>

          <div class="sw-row">
            <div><b>启用本地直连 AI</b><small>关闭时全部判题与伴读自动走离线自检与复制模式</small></div>
            <button type="button" class="sw-btn" role="switch" id="byok-enabled" aria-checked="false"></button>
          </div>

          <div class="ctrl-row">
            <div class="ctrl-row-l"><b>服务商预设</b></div>
            <div class="pill-group" id="byok-presets">
              ${AI_BYOK_PRESETS.map((p) => `<button type="button" class="opt-pill" data-bp="${p.id}">${p.name}</button>`).join("")}
            </div>
          </div>

          <div class="ai-field">
            <label for="byok-url">接口地址（OpenAI 兼容 Base URL）</label>
            <input type="url" id="byok-url" placeholder="https://api.deepseek.com/v1" autocomplete="off">
          </div>

          <div class="ai-field">
            <label for="byok-model">模型名称</label>
            <input type="text" id="byok-model" placeholder="deepseek-chat" autocomplete="off">
          </div>

          <div class="ai-field">
            <label for="byok-key">API Key（仅存本机浏览器 localStorage，绝不上传，备份时自动脱敏）</label>
            <div style="display:flex;gap:8px;align-items:center">
              <input type="password" id="byok-key" style="flex:1" placeholder="sk-..." autocomplete="off">
              <button type="button" class="lab-btn is-ghost" id="btn-byok-eye" style="padding:7px 11px;font-size:12px">显示</button>
            </div>
          </div>

          <div id="byok-status" style="font:700 12.5px var(--sans);color:var(--ink2)">状态：未测试（未启用时保持纯离线）</div>
        </article>
      </section>

      <!-- 6. 数据备份 -->
      <section class="set-pane" id="pane-data">
        <article class="set-card">
          <div class="set-card-hd">
            <div>
              <h2>数据备份</h2>
              <p>备份偏好、插件预设与各课设置，以及练习账本、记忆卡、节点进度、画布布局和便签。导入时只恢复备份中列出的课程插件设置，布局和便签按更新时间合并。恢复出厂默认会清除所有课程的插件设置，保留学习记录。</p>
            </div>
          </div>

          <div class="data-kv-grid" id="data-kv-grid"></div>

          <div style="display:flex;gap:9px;flex-wrap:wrap">
            <button type="button" class="lab-btn is-accent" id="btn-json-download">${IC("download")} 下载 .json 备份文件</button>
            <button type="button" class="lab-btn" id="btn-json-file">${IC("upload")} 选择 .json 文件恢复</button>
            <input type="file" id="set-json-file" accept=".json,application/json" hidden>
            <button type="button" class="lab-btn" id="btn-json-export">${IC("download")} 生成并复制 JSON</button>
            <button type="button" class="lab-btn" id="btn-json-import">${IC("upload")} 从下方 JSON 恢复</button>
            <button type="button" class="lab-btn is-ghost" id="btn-factory-reset">↺ 恢复出厂默认</button>
          </div>
          <div id="import-result" class="set-feedback" role="status"></div>
          <textarea class="json-box" id="set-json-io" placeholder="点击「生成并复制 JSON」导出配置，或粘贴备份后点击恢复…"></textarea>
        </article>
        <article class="set-card">
          <h2>按课程重置进度</h2>
          <p>重置所选课程的节点进度和练习账本。保留记忆卡、笔记、画布和偏好设置。</p>
          <div style="display:flex;gap:9px;flex-wrap:wrap">
            <select class="lab-btn" id="reset-course" aria-label="选择要重置的课程"></select>
            <button type="button" class="lab-btn" id="btn-reset-course">重置所选课程</button>
          </div>
          <div class="set-feedback" role="status" id="reset-course-result"></div>
        </article>
      </section>
    </main>
  </div>
</div>`;

  const pageJs = `
(function(){
  var api=window.__learnThemeApi;
  var store=window.LearnStore;
  var SAMPLE_CARD="【例题】例题 1 净面积（有正有负）\\n题干：求定积分 int_0^3 (x^3 - 6x) dx。\\n…";
  var FORMULA_HTML=${JSON.stringify(K("\\int u\\,dv = uv - \\int v\\,du", false))};
  var TRIAGE_Q=${JSON.stringify(K("\\int x e^x\\,dx", false))};

  var backBtn=document.getElementById("set-back-btn");
  try{
    var ret=sessionStorage.getItem("learn-settings-return");
    if(ret && !/settings\.html$/i.test(ret) && !/plugin-guide\.html$/i.test(ret)) backBtn.setAttribute("data-href",ret);
  }catch(e){}

  var nav=document.getElementById("set-nav");
  function switchTab(tabId,animate){
    nav.querySelectorAll(".set-nav-btn").forEach(function(b){
      var on=b.getAttribute("data-tab")===tabId;
      b.classList.toggle("is-on",on);
      b.setAttribute("aria-selected",on?"true":"false");
    });
    if(nav.scrollWidth>nav.clientWidth){
      var active=nav.querySelector(".is-on").getBoundingClientRect();
      var rail=nav.getBoundingClientRect();
      window.__labScrollLeft(nav,nav.scrollLeft+active.left-rail.left+(active.width-rail.width)/2,animate?180:0);
    }
    document.querySelectorAll(".set-pane").forEach(function(p){
      p.classList.toggle("is-on",p.id==="pane-"+tabId);
    });
    if(tabId==="theme"){
      requestAnimationFrame(function(){
        var pane=document.getElementById("pane-"+tabId);
        if(pane && window.__labInitSliders) window.__labInitSliders(pane);
        pane.querySelectorAll("[data-slide-group]").forEach(function(g){
          if(g.__syncSlider) g.__syncSlider(true);
        });
      });
    }
    if(tabId==="data") renderDataSnapshot();
  }
  nav.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest(".set-nav-btn");
    if(b){
      var t=b.getAttribute("data-tab");
      switchTab(t,true);
      try{history.replaceState(null,"","#"+t);}catch(err){}
    }
  });
  var initHash=(location.hash||"").replace("#","");
  if(["theme","reading","motion","plugins","ai","data"].indexOf(initHash)>=0){
    switchTab(initHash);
  }

  /* 1. 主题与风格 */
  var themeInited=false;
  function renderStyleUI(){
    var cur=api.getStyle?api.getStyle():"editorial";
    document.querySelectorAll("[data-set-style]").forEach(function(card){
      var on=card.getAttribute("data-set-style")===cur;
      card.classList.toggle("is-on",on);
      card.setAttribute("aria-pressed",on?"true":"false");
      var bd=card.querySelector("[data-style-badge]");
      if(bd) bd.textContent=on?"✓ 当前使用":"切换";
    });
  }
  function renderThemeUI(){
    var mode=api.getMode();
    var dayP=api.find(api.getDayDefault());
    var nightP=api.find(api.getNightDefault());
    var curSt=api.findStyle?api.findStyle(api.getStyle()):{name:"柔和出版"};

    document.getElementById("set-pair-pill").innerHTML=
      '<span>'+curSt.name+'</span>'+
      '<i style="background:'+dayP.bg+'"></i><span>'+window.__learnIcon("sun")+' '+dayP.name+'</span>'+
      '<span style="opacity:.4">/</span>'+
      '<i style="background:'+nightP.bg+'"></i><span>'+window.__learnIcon("moon")+' '+nightP.name+'</span>';

    renderStyleUI();

    document.querySelectorAll("#set-mode-seg button").forEach(function(b){
      b.classList.toggle("is-on",b.getAttribute("data-sm")===mode);
    });
    var segEl=document.getElementById("set-mode-seg");
    if(segEl && segEl.__syncSlider) segEl.__syncSlider(!themeInited);
    themeInited=true;

    document.querySelectorAll("[data-bind-day]").forEach(function(card){
      var isB=card.getAttribute("data-bind-day")===dayP.id;
      card.classList.toggle("is-bound",isB);
      var b=card.querySelector(".pal-badge");
      if(b) b.textContent=isB?"✓ 白昼默认":"设为白昼";
    });
    document.querySelectorAll("[data-bind-night]").forEach(function(card){
      var isB=card.getAttribute("data-bind-night")===nightP.id;
      card.classList.toggle("is-bound",isB);
      var b=card.querySelector(".pal-badge");
      if(b) b.textContent=isB?"✓ 夜读默认":"设为夜读";
    });
  }
  document.getElementById("set-mode-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-sm]");
    if(b) api.setMode(b.getAttribute("data-sm"),b,e);
  });
  document.getElementById("pane-theme").addEventListener("click",function(e){
    var d=e.target.closest&&e.target.closest("[data-bind-day]");
    if(d){
      var id=d.getAttribute("data-bind-day");
      api.setDayDefault(id,d,e);
      if(window.__learnToast) window.__learnToast("白昼默认已设为："+api.find(id).name);
      return;
    }
    var n=e.target.closest&&e.target.closest("[data-bind-night]");
    if(n){
      var nid=n.getAttribute("data-bind-night");
      api.setNightDefault(nid,n,e);
      if(window.__learnToast) window.__learnToast("夜读默认已设为："+api.find(nid).name);
    }
  });
  document.addEventListener("lab:theme",renderThemeUI);
  document.addEventListener("lab:style",renderThemeUI);

  /* 2. 阅读排版 */
  function renderReadingUI(){
    var r=api.getReading();
    document.querySelectorAll("#rg-fs button").forEach(function(b){b.classList.toggle("is-on",b.getAttribute("data-fs")===r.fs);});
    document.querySelectorAll("#rg-w button").forEach(function(b){b.classList.toggle("is-on",b.getAttribute("data-w")===r.w);});
    document.querySelectorAll("#rg-lh button").forEach(function(b){b.classList.toggle("is-on",b.getAttribute("data-lh")===r.lh);});
    document.getElementById("read-pv-meta").textContent="当前："+r.fs+"，栏宽 "+r.w+"，行距 "+r.lh;
  }
  document.getElementById("rg-fs").addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-fs]");if(b){api.setReading({fs:b.getAttribute("data-fs")});renderReadingUI();}});
  document.getElementById("rg-w").addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-w]");if(b){api.setReading({w:b.getAttribute("data-w")});renderReadingUI();}});
  document.getElementById("rg-lh").addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-lh]");if(b){api.setReading({lh:b.getAttribute("data-lh")});renderReadingUI();}});
  document.getElementById("btn-read-reset").addEventListener("click",function(){
    api.setReading({fs:"16px",w:"780px",lh:"1.85"});renderReadingUI();
    if(window.__learnToast) window.__learnToast("已恢复默认排版");
  });

  /* 3. 动效手感 */
  function renderMotionUI(){
    var mode=window.__labMotionMode(), prefs=window.__labMotionPrefs();
    document.querySelectorAll("#motion-tiers button").forEach(function(b){
      var on=b.dataset.mt===mode;
      b.classList.toggle("is-on",on);
      b.setAttribute("aria-pressed",String(on));
    });
    document.querySelectorAll("#pane-motion [data-mp]").forEach(function(sw){
      sw.setAttribute("aria-checked",String(prefs[sw.dataset.mp]));
    });
  }
  // 保留旧版备份里的阅读进度条与入场偏好。写入失败时继续尝试其余项。
  function saveMotion(motion){
    var ok=true;
    if(motion.mode && !window.__labSetMotion(motion.mode).ok) ok=false;
    ["ambient","radial","reveal","ribbon"].forEach(function(k){
      if(typeof motion.prefs?.[k]==="boolean" && !window.__labSetMotionPref(k,motion.prefs[k]).ok) ok=false;
    });
    return ok;
  }
  document.getElementById("pane-motion").addEventListener("click",function(e){
    var b=e.target.closest("[data-mt],[data-mp]");
    if(!b) return;
    var key=b.dataset.mp;
    var ok=saveMotion(key ? {prefs:{[key]:!window.__labMotionPrefs()[key]}} : {mode:b.dataset.mt});
    document.getElementById("motion-result").textContent=ok?"":"动效设置未保存，请检查浏览器存储空间或权限。";
  });


  /* 4. 插件管理 */
  var selPlugin;
  var courseRows=Array.from(document.querySelectorAll("#set-pl-courses [data-course-id]"));
  var courseIds=courseRows.map(function(row){return row.dataset.courseId;});
  store.registerProgressNodes(${JSON.stringify(courseCapabilities.flatMap(c => courseProgressNodes(c).map(({ id, storageKey }) => ({ id, storageKey }))))});
  var recommended=${JSON.stringify(recommended)};
  var purityButton=document.getElementById("set-pl-purity");
  var pluginStatus=document.getElementById("pl-result");
  var PV_META={
    core:{
      name:"基础阅读",layer:"L1",badge:"始终开启",
      desc:"包含清晰纸感排版、离线公式渲染、昼夜主题与章节阅读进度，关闭全部插件也能顺畅学习。",
      note:"L1 为核心阅读功能，无需配置且不可关闭。",
      demo:function(){
        return '<div style="font:800 13px var(--round);margin-bottom:4px">§7.1 分部积分</div>'+
          '<div style="font-size:12.5px;color:var(--ink2)">选好求导的因子作 u，化繁为简：</div>'+
          '<div style="padding:6px 8px;border-radius:8px;background:var(--lab-surface-2);text-align:center;margin-top:4px">'+FORMULA_HTML+'</div>';
      }
    },
    anatomy:{
      name:"公式解剖",layer:"L3",badge:"需学案生成",
      desc:"把长公式按「输入 / 运算 / 结果」拆成色块，点击任意一块即可聚焦查看含义。",
      note:"L3 内容生成类：若某节学案未生成公式拆解，该节会自动跳过，不影响其他节。",
      demo:function(){
        return '<div style="font-size:11.5px;color:var(--ink2);margin-bottom:4px">点击下方部件试看聚焦：</div>'+
          '<div class="mp-pills" data-mp-anat>'+
            '<button type="button" class="mp-pill" data-r="in">① 选作 u</button>'+
            '<button type="button" class="mp-pill" data-r="op">② 吸收为 dv</button>'+
            '<button type="button" class="mp-pill" data-r="out">③ 余项 ∫v du</button>'+
          '</div>';
      }
    },
    figure:{
      name:"交互模型图",layer:"L3",badge:"需学案生成",
      desc:"在学案里调节参数，观察数学曲线、概率分布或生物过程的动态变化。",
      note:"仅在提供模型数据的学案中显示。",
      demo:function(){
        return '<svg viewBox="0 0 220 76" style="width:100%;height:72px;border-radius:8px;background:var(--lab-surface-2);border:1px solid var(--lab-border-soft)">'+
          '<path d="M10 64 Q110 -36 210 64" fill="none" stroke="var(--accent)" stroke-width="2.5"/>'+
          '<g transform="translate(110 14)"><path d="M-28 0H28" stroke="var(--primary)" stroke-width="1.8" stroke-dasharray="4 3"/>'+
          '<circle r="5" fill="var(--primary)" stroke="var(--lab-surface)" stroke-width="2"/></g>'+
        '</svg>'+
        '<label style="font-size:12px;color:var(--ink2)">移动切点，观察斜率 <input type="range" min="-75" max="75" value="0" data-mp-tangent></label>';
      }
    },
    scaffold:{
      name:"分步例题",layer:"L3",badge:"需学案生成",
      desc:"将例题解答拆成「方向提示 → 核心步骤 → 完整解答」三层，保护独立思考过程。",
      note:"L3 内容生成类：若旧学案未分步，会自动退回普通折叠解析，不会报错。",
      demo:function(){
        return '<details class="mp-det"><summary>第 1 步 思路提示</summary><p>把 ln x 看成 (ln x)·1，令 u = ln x。</p></details>'+
          '<details class="mp-det"><summary>第 2 步 核心推导</summary><p>x ln x − ∫ x·(1/x) dx = x ln x − x + C。</p></details>';
      }
    },
    redsheet:{
      name:"红板盲背",layer:"L2",badge:"随时可用",
      desc:"一键盖上红膜挡住关键词，点击单条即可揭开检验记忆，适合考前速背。",
      note:"L2 纯前端工具：不依赖学案生成数据，全站新旧学案随时可用。",
      demo:function(){
        return '<div style="font-size:12.5px;line-height:1.85;color:var(--ink)">点击红块试看撕膜：分部积分口诀为 <span class="mp-cloze" data-mp-cloze>反对幂指三</span>，越靠前越适合选作 <span class="mp-cloze" data-mp-cloze>u</span>。</div>';
      }
    },
    scratch:{
      name:"全局手写草稿纸",layer:"L2",badge:"随时可用",
      desc:"在学案、复盘与考试页打开方格画布，手写演算、画图或擦除笔迹。",
      note:"笔迹保存在本机，离线也能用。",
      demo:function(){
        return '<div class="mp-grid-pad"><svg viewBox="0 0 200 60" style="width:92%;height:56px"><path d="M18 42 Q 48 12, 78 36 T 138 22 T 182 34" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linecap="round" opacity=".82"/></svg></div>'+
          '<div style="font-size:11.5px;color:var(--ink2)">手写示意，学案、复盘和考试中的笔迹随昼夜配色切换。</div>';
      }
    },
    ask:{
      name:"AI 伴读",layer:"L4",badge:"同步记录",
      desc:"在当前卡片侧边打开 AI 伴读，支持「省流卡」快速复习与「完整对话」原标注回看。",
      note:"L4 同步记录类：历史卡片离线可读，联网后支持继续追问与云端同步。",
      demo:function(){
        return '<div class="mp-mini-seg" data-mp-ask><button type="button" class="is-on" data-t="c">省流卡</button><button type="button" data-t="t">完整对话</button></div>'+
          '<div class="mp-ask-out" style="font-size:12px;line-height:1.65;color:var(--ink)"><b>递推型积分：</b>做两次分部后原式重现，移项合并即可求解。</div>';
      }
    },
    crossbridge:{
      name:"跨课知识桥",layer:"L3",badge:"需跨课数据",
      desc:"从技能树画布边缘或学案页尾跳到另一门课，看看同一个方法还能解什么问题。",
      note:"没有关联小节或未安装目标课程时自动隐藏。关闭后，画布和学案里的入口会一同消失。",
      demo:function(){
        return '<b>二项分布 → 孟德尔遗传</b><p>每只后代表现隐性性状的概率是 1/4。四只后代中恰好两只表现隐性性状，有几种排列？</p>';
      }
    },
    triage:{
      name:"限时判型（考试页）",layer:"L3",badge:"需试卷生成",
      desc:"按试卷设定的时限选择解题方法，错题自动归入薄弱清单。",
      note:"试卷没有判型题时自动隐藏入口。这里的试答不计时、不记分。",
      demo:function(){
        return '<div style="font-size:12.5px;color:var(--ink);margin-bottom:5px">考试判型试答 遇到 '+TRIAGE_Q+' 选哪种方法？</div>'+
          '<div style="display:flex;gap:6px;flex-wrap:wrap" data-mp-quiz>'+
            '<button type="button" class="opt-pill" data-ok="1" style="padding:4px 10px">分部积分</button>'+
            '<button type="button" class="opt-pill" data-ok="0" style="padding:4px 10px">直接换元</button>'+
          '</div>'+
          '<div class="mp-q-fb" style="font-size:11.5px;color:var(--ink2);margin-top:4px"></div>';
      }
    }
  };
  function buildPreviewHtml(pid){
    var m=PV_META[pid]||PV_META.anatomy;
    return '<div class="pl-pv-hd"><h3>'+m.name+' <span class="pl-ltag t-'+m.layer.toLowerCase()+'">'+m.layer+'</span></h3><span style="font:700 11.5px var(--sans);color:var(--ink2)">'+m.badge+'</span></div>'+
      '<p class="pl-pv-desc">'+m.desc+'</p>'+
      '<div class="pl-pv-box">'+m.demo()+'</div>'+
      '<div class="pl-pv-note">'+m.note+'</div>';
  }
  function preset(p){
    var st={};
    Object.keys(store.DEFAULTS.plugins).forEach(function(id){
      st[id]=p==="full" || recommended.includes(id);
    });
    return st;
  }
  function renderPluginsUI(){
    // 纯净模式只暂停运行，列表始终显示保存的预设。
    var st=store.getGlobalPlugins(), pure=store.getGlobalPurity();
    purityButton.setAttribute("aria-checked",String(pure));
    document.getElementById("pl-paused").hidden=!pure;
    document.getElementById("nav-pl-cnt").textContent=pure?"纯净":Object.values(st).filter(Boolean).length+"/"+Object.keys(st).length;
    document.querySelectorAll("#set-pl-list [data-pl-toggle]").forEach(function(sw){
      sw.setAttribute("aria-checked",String(st[sw.dataset.plToggle]));
    });
    document.querySelectorAll("#set-pl-presets [data-pp]").forEach(function(b){
      var plan=preset(b.dataset.pp);
      var active=Object.keys(plan).every(function(id){return plan[id]===st[id];});
      b.classList.toggle("is-on",active);
      b.setAttribute("aria-pressed",String(active));
    });
    courseRows.forEach(function(row){
      var overrides=store.getCoursePluginOverrides(row.dataset.courseId);
      var custom=Object.keys(overrides).length>0;
      row.querySelectorAll("[data-course-plugin]").forEach(function(button){
        var id=button.dataset.coursePlugin;
        var inherited=!Object.hasOwn(overrides,id);
        var on=!button.disabled && (overrides[id]??st[id]);
        button.setAttribute("aria-checked",String(on));
        if(!button.disabled) button.querySelector("small").textContent=(on?"开启":"关闭")+(inherited?" · 默认":" · 独立");
        button.nextElementSibling.hidden=inherited || button.disabled;
      });
      var badge=row.querySelector(".pl-source");
      badge.textContent=custom?"独立设置":"跟随默认";
      badge.classList.toggle("is-custom",custom);
      row.querySelector("[data-pl-reset]").disabled=!custom;
    });
  }
  function selectPlugin(pid){
    if(pid===selPlugin) return;
    selPlugin=pid;
    document.querySelectorAll("#set-pl-list .pl-item").forEach(function(item){
      var selected=item.dataset.pid===pid;
      item.classList.toggle("is-sel",selected);
      var mob=item.querySelector(".pl-mob-pv");
      if(selected && !mob.hasChildNodes()) mob.innerHTML=buildPreviewHtml(pid);
    });
    var pvStage=document.getElementById("pl-pv-stage");
    var setPv=function(){pvStage.innerHTML=buildPreviewHtml(pid);};
    if(pvStage.hasChildNodes() && window.__labSwap) window.__labSwap(pvStage,setPv);
    else setPv();
  }
  function wirePreviewInteractions(root){
    root.addEventListener("input",function(e){
      if(!e.target.matches("[data-mp-tangent]")) return;
      var x=Number(e.target.value);
      var tangent=e.target.closest(".pl-pv-box").querySelector("svg g");
      tangent.setAttribute("transform","translate("+(110+x)+" "+(14+x*x/200)+") rotate("+(Math.atan(x/100)*180/Math.PI)+")");
    });
    root.addEventListener("click",function(e){
      var ap=e.target.closest&&e.target.closest("[data-mp-anat] .mp-pill");
      if(ap){
        var wrap=ap.closest("[data-mp-anat]");
        var was=ap.classList.contains("is-hi");
        wrap.querySelectorAll(".mp-pill").forEach(function(x){
          x.classList.toggle("is-hi",!was && x===ap);
          x.classList.toggle("is-dim",!was && x!==ap);
        });
        return;
      }
      var cl=e.target.closest&&e.target.closest("[data-mp-cloze]");
      if(cl){cl.classList.toggle("is-open");return;}
      var ab=e.target.closest&&e.target.closest("[data-mp-ask] button");
      if(ab){
        var seg=ab.closest("[data-mp-ask]");
        seg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===ab);});
        var out=seg.nextElementSibling;
        if(out) out.innerHTML=ab.getAttribute("data-t")==="c"
          ? "<b>递推型积分：</b>做两次分部后原式重现，移项合并即可求解。"
          : 'AI：<span class="xa-hi">遇到 e^x·sin x 时</span>，<span class="xa-under-d">两次分部会把积分变回自己</span>，解方程就行。';
        return;
      }
      var qb=e.target.closest&&e.target.closest("[data-mp-quiz] button");
      if(qb){
        var ok=qb.getAttribute("data-ok")==="1";
        var fb=qb.closest(".pl-pv-box").querySelector(".mp-q-fb");
        if(fb) fb.innerHTML=ok?'<b style="color:var(--accent)">✓ 正确！</b> 幂函数 × 指数函数首选分部积分。':'<b style="color:var(--xa-mark)">✕ 选分部积分</b>：令 u = x 一次即可降幂消掉。';
      }
    });
  }
  wirePreviewInteractions(document.getElementById("pl-pv-stage"));
  wirePreviewInteractions(document.getElementById("set-pl-list"));

  selectPlugin("anatomy");
  function pluginError(result){
    if(!result.failed) return "插件备份无效，请检查版本、课程编号和插件开关值。";
    var keys=store.KEYS;
    var failed=result.failed.map(function(item){
      if(item.key===keys.plugins) return "默认预设";
      if(item.key===keys.pluginPurity) return "全局纯净模式";
      var id=item.key.slice(keys.coursePluginsPrefix.length);
      var row=courseRows.find(function(r){return r.dataset.courseId===id;});
      return row?row.querySelector("b").textContent:(id||"课程列表");
    });
    return (result.changed.length?"已部分更新。":"")+"未能更新"+failed.join("、")+"，请检查本地数据、存储空间或权限。";
  }
  function reportPlugin(message){
    pluginStatus.textContent=message;
    window.__learnToast(message);
  }
  function savePlugins(patch){
    var result=store.setGlobalPlugins(patch);
    if(result.ok===false){
      reportPlugin("插件预设未保存，请检查本地数据、存储空间或权限。");
      return false;
    }
    return true;
  }
  purityButton.addEventListener("click",function(){
    var on=!store.getGlobalPurity();
    if(!store.setGlobalPurity(on).ok) reportPlugin("纯净模式未保存，请检查存储空间或权限。");
    else reportPlugin(on?"已暂停可选插件，保留各课设置。":"已按各课设置恢复插件。");
  });
  document.getElementById("set-pl-sync").addEventListener("click",function(){
    var result=store.applyPluginsToAllCourses(store.getGlobalPlugins(),courseIds);
    reportPlugin(result.ok?"全部课程已同步，今后将跟随默认预设。":pluginError(result));
  });
  document.getElementById("set-pl-courses").addEventListener("click",function(e){
    var b=e.target.closest("[data-pl-reset],[data-course-plugin],[data-pl-inherit]");
    if(!b || b.disabled) return;
    var row=b.closest(".pl-course"), cid=row.dataset.courseId, id=b.dataset.coursePlugin;
    var result=id ? store.setPlugins({[id]:b.getAttribute("aria-checked")!=="true"},cid)
      : store.clearPluginOverride(cid,b.dataset.plInherit);
    if(result.ok===false) reportPlugin("未能更新，请检查存储空间或权限。");
    else if(!id) reportPlugin(row.querySelector("b").textContent+" 已恢复默认预设。");
  });
  document.getElementById("set-pl-list").addEventListener("click",function(e){
    var row=e.target.closest(".pl-row");
    if(!row) return;
    var id=row.closest(".pl-item").dataset.pid;
    if(e.target.closest("[data-pl-toggle]") && !savePlugins({[id]:!store.getGlobalPlugins()[id]})) return;
    selectPlugin(id);
  });
  document.getElementById("set-pl-presets").addEventListener("click",function(e){
    var b=e.target.closest("[data-pp]");
    if(b && savePlugins(preset(b.dataset.pp))) window.__learnToast("已更新默认预设，保留单课设置");
  });
  document.getElementById("set-pl-q").addEventListener("input",function(e){
    var q=(e.target.value||"").trim().toLowerCase();
    document.querySelectorAll("#set-pl-list .pl-item").forEach(function(r){
      r.style.display=(!q || r.textContent.toLowerCase().indexOf(q)>=0)?"":"none";
    });
  });

  /* 5. AI 模板（兼容主站 learn.copyCfg） */
  function renderAiPreview(c){
    var parts=[];
    if(c.includeHead) parts.push("我在自学微积分 II（Calculus II），教材 Stewart, Early Transcendentals 9e。\\n当前是第 5 章 积分，5.2 定积分（The Definite Integral）。");
    if(c.intro){parts.push("");parts.push(c.intro);}
    if(parts.length) parts.push("");
    parts.push(SAMPLE_CARD);
    if(c.footer){parts.push("");parts.push(c.footer);}
    document.getElementById("ai-pv-box").textContent=parts.join("\\n");
  }
  function renderAiUI(){
    var m=store.getAiModel();
    document.querySelectorAll("#ai-model-pills button").forEach(function(b){b.classList.toggle("is-on",b.getAttribute("data-am")===m);});
    var c=store.getCopyCfg();
    document.getElementById("ai-inc-head").setAttribute("aria-checked",c.includeHead?"true":"false");
    document.getElementById("ai-intro").value=c.intro;
    document.getElementById("ai-footer").value=c.footer;
    renderAiPreview(c);
  }
  document.getElementById("ai-model-pills").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-am]");
    if(!b) return;
    store.setAiModel(b.getAttribute("data-am"));
    renderAiUI();
    if(window.__learnToast) window.__learnToast("默认模型："+b.getAttribute("data-am"));
  });
  document.getElementById("ai-inc-head").addEventListener("click",function(){
    var c=store.getCopyCfg();c.includeHead=!c.includeHead;store.setCopyCfg(c);renderAiUI();
  });
  ["ai-intro","ai-footer"].forEach(function(id){
    document.getElementById(id).addEventListener("input",function(){
      var c=store.getCopyCfg();
      c.intro=document.getElementById("ai-intro").value;
      c.footer=document.getElementById("ai-footer").value;
      store.setCopyCfg(c);
      renderAiPreview(c);
    });
  });
  document.getElementById("btn-ai-reset").addEventListener("click",function(){
    store.setCopyCfg(store.DEFAULTS.copyCfg);
    store.setAiModel(store.DEFAULTS.aiModel);
    renderAiUI();
    if(window.__learnToast) window.__learnToast("已恢复默认模板");
  });

  var BYOK_PRESETS=${JSON.stringify(AI_BYOK_PRESETS)};
  function renderByokUI(){
    var b=store.getAiByok();
    var enBtn=document.getElementById("byok-enabled");
    if(enBtn) enBtn.setAttribute("aria-checked",b.enabled?"true":"false");
    document.querySelectorAll("#byok-presets [data-bp]").forEach(function(btn){
      btn.classList.toggle("is-on",btn.getAttribute("data-bp")===b.provider);
    });
    var u=document.getElementById("byok-url"), m=document.getElementById("byok-model"), k=document.getElementById("byok-key");
    if(u && document.activeElement!==u) u.value=b.baseUrl||"";
    if(m && document.activeElement!==m) m.value=b.model||"";
    if(k && document.activeElement!==k) k.value=b.apiKey||"";
  }
  document.getElementById("byok-enabled").addEventListener("click",function(){
    var b=store.getAiByok();
    store.setAiByok({enabled:!b.enabled});
    renderByokUI();
  });
  document.getElementById("byok-presets").addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-bp]");
    if(!btn) return;
    var pid=btn.getAttribute("data-bp");
    var p=BYOK_PRESETS.find(function(x){return x.id===pid;});
    if(!p) return;
    var patch={provider:pid};
    if(p.baseUrl) patch.baseUrl=p.baseUrl;
    if(p.model) patch.model=p.model;
    store.setAiByok(patch);
    renderByokUI();
    if(window.__learnToast) window.__learnToast("已切换接口预设："+p.name);
  });
  ["byok-url","byok-model","byok-key"].forEach(function(id){
    document.getElementById(id).addEventListener("input",function(){
      store.setAiByok({
        baseUrl:document.getElementById("byok-url").value.trim(),
        model:document.getElementById("byok-model").value.trim(),
        apiKey:document.getElementById("byok-key").value.trim()
      });
    });
  });
  document.getElementById("btn-byok-eye").addEventListener("click",function(e){
    var k=document.getElementById("byok-key");
    var isPw=k.type==="password";
    k.type=isPw?"text":"password";
    e.currentTarget.textContent=isPw?"隐藏":"显示";
  });
  document.getElementById("btn-byok-test").addEventListener("click",function(){
    var stEl=document.getElementById("byok-status");
    if(!window.LearnAI){stEl.textContent="状态：客户端模块未加载";return;}
    var cfg={
      baseUrl:document.getElementById("byok-url").value.trim(),
      model:document.getElementById("byok-model").value.trim(),
      apiKey:document.getElementById("byok-key").value.trim()
    };
    stEl.textContent="状态：正在向 "+cfg.model+" 发送连通测试…";
    stEl.style.color="var(--ink2)";
    window.LearnAI.testConnection(cfg).then(function(r){
      stEl.textContent="状态：连通成功（"+r.model+" "+r.ms+" ms）";
      stEl.style.color="var(--accent)";
      if(window.__learnToast) window.__learnToast("BYOK 接口连通成功");
    }).catch(function(err){
      stEl.textContent="状态：连接失败（"+(err&&err.message?err.message:"请检查网络、CORS 或 Key")+"）";
      stEl.style.color="var(--xa-mark)";
    });
  });

  /* 6. 数据备份 */
  var resetCourse=document.getElementById("reset-course");
  courseRows.forEach(function(row){resetCourse.add(new Option(row.querySelector("b").textContent,row.dataset.courseId));});
  document.getElementById("btn-reset-course").addEventListener("click",function(){
    var label=resetCourse.selectedOptions[0].text;
    if(!confirm("确认重置 "+label+" 的全部节点进度和练习账本？重置后，合并旧备份不会恢复这些记录。")) return;
    var result=store.resetCourseProgress(resetCourse.value);
    document.getElementById("reset-course-result").textContent=result.ok?label+" 已重置":"重置失败，请检查本地存储";
    renderDataSnapshot();
  });
  function recordBackup(){
    try{localStorage.setItem("learn.lastBackupAt",new Date().toISOString());}catch(err){return;}
    renderDataSnapshot();
  }
  function buildSnapshot(){
    var ledger=store.getLedgerResult();
    if(!ledger.ok) throw ledger.error;
    var allowAllCourses=${hasPrivateCourses ? "true" : "false"};
    var allowCourse=function(cid){return allowAllCourses || !cid || courseIds.indexOf(cid)>=0;};
    var filterMap=function(map, getCid){
      var out={};
      Object.keys(map||{}).forEach(function(k){
        var v=map[k];
        if(allowCourse(getCid(k,v))) out[k]=v;
      });
      return out;
    };
    var snap={
      schema:"learn.preferences.v2",
      exportedAt:new Date().toISOString(),
      theme:{mode:api.getMode(),dayDefault:api.getDayDefault(),nightDefault:api.getNightDefault(),style:api.getStyle?api.getStyle():"editorial"},
      reading:api.getReading(),
      motion:{mode:window.__labMotionMode(),prefs:window.__labMotionPrefs()},
      ...store.exportPluginsSnapshot(courseIds),
      ai:{model:store.getAiModel(),copyCfg:store.getCopyCfg(),byok:store.getAiByokSafe()},
      ledger:ledger.map,
      reviewPrefs:store.getReviewPrefs(),
      memory:store.getMemoryMap?store.getMemoryMap():{},
      nodes:store.getNodeMap?store.getNodeMap():{},
      notes:store.getNotesMap(),
      overlays:store.getOverlayMap(),
      examDates:store.getExamDates?store.getExamDates():{}
    };
    if(!allowAllCourses){
      snap.courses=filterMap(snap.courses,function(k){return k;});
      snap.ledger=filterMap(snap.ledger,function(k,v){return (v&&v.courseId)||String(k).split("/")[0];});
      snap.memory=filterMap(snap.memory,function(k,v){return (v&&v.courseId)||String(k).split("/")[0];});
      snap.nodes=filterMap(snap.nodes,function(k,v){return (v&&v.courseId)||String(k).split("::")[0];});
      snap.notes=filterMap(snap.notes,function(k){return String(k).split("/")[0];});
      snap.overlays=filterMap(snap.overlays,function(k){return k;});
      snap.examDates=filterMap(snap.examDates,function(k){return k;});
      var intro={};
      Object.keys(snap.reviewPrefs.introducedByDate||{}).forEach(function(d){
        intro[d]=(snap.reviewPrefs.introducedByDate[d]||[]).filter(function(k){return allowCourse(String(k).split("/")[0]);});
      });
      snap.reviewPrefs={dailyNewLimit:snap.reviewPrefs.dailyNewLimit,introducedByDate:intro};
    }
    return snap;
  }
  function renderDataSnapshot(){
    // 摘要只读需要的字段。损坏的单课键不应中断设置页初始化。
    var reading=api.getReading(), mode=window.__labMotionMode();
    var plugins=Object.values(store.getGlobalPlugins());
    var ls=store.getLedgerStats(), last;
    try{last=Date.parse(localStorage.getItem("learn.lastBackupAt"));}catch(e){}
    var items=[
      ["上次备份时间",last?new Date(last).toLocaleString("zh-CN"):"暂无"],
      ["界面风格",api.findStyle(api.getStyle()).name],
      ["白昼主题",api.find(api.getDayDefault()).name],
      ["夜读主题",api.find(api.getNightDefault()).name],
      ["阅读排版",reading.fs+" / "+reading.w+" / "+reading.lh],
      ["动效强度",mode==="snappy"?"灵动":(mode==="gentle"?"柔和":"无动效")],
      ["默认插件",plugins.filter(Boolean).length+" / "+plugins.length+" 款"+(store.getGlobalPurity()?"，纯净模式":"")],
      ["薄弱点账本",ls.total+" 题（到期 "+ls.dueNow+"）"],
      ["节点进度",Object.values(store.getNodeMap()).filter(function(n){return n.deletedAt===undefined;}).length+" 个节点"],
      ["画布布局与便签",Object.keys(store.getOverlayMap()).length+" 门课"]
    ];
    document.getElementById("data-kv-grid").replaceChildren(...items.map(function(kv){
      var row=document.createElement("div"), label=document.createElement("span"), value=document.createElement("b");
      row.className="data-kv";
      label.textContent=kv[0];
      value.textContent=kv[1];
      row.append(label,value);
      return row;
    }));
  }
  var statusEl=document.getElementById("import-result");
  function setImportFeedback(msg, isError, toast){
    statusEl.textContent=msg;
    statusEl.classList.toggle("is-error",!!isError);
    statusEl.setAttribute("role",isError?"alert":"status");
    if(toast) window.__learnToast(msg,isError?"error":undefined);
  }
  async function exportBackup(download){
    var txt;
    try{
      txt=JSON.stringify(buildSnapshot(),null,2);
    }catch(err){
      setImportFeedback("未能生成完整备份，请检查本地插件数据和存储权限。",true,true);
      return;
    }
    document.getElementById("set-json-io").value=txt;
    setImportFeedback("",false,false);
    if(download){
      var url;
      try{
        var a=document.createElement("a");
        url=URL.createObjectURL(new Blob([txt],{type:"application/json"}));
        a.href=url;
        a.download="learn-backup-"+new Date().toLocaleDateString("sv-SE")+".json";
        a.click();
        recordBackup();
        setImportFeedback("已生成 "+a.download,false,false);
      }catch(err){setImportFeedback("无法下载，请复制下方 JSON。",true,true);}
      finally{if(url) setTimeout(function(){URL.revokeObjectURL(url);},1000);}
      return;
    }
    recordBackup();
    try{
      await navigator.clipboard.writeText(txt);
      window.__learnToast("已生成并复制 JSON");
    }catch(err){
      window.__learnToast("已生成 JSON，请从下方手动复制");
    }
  }
  document.getElementById("btn-json-export").addEventListener("click",function(){exportBackup(false);});
  document.getElementById("btn-json-download").addEventListener("click",function(){exportBackup(true);});
  var fileInput=document.getElementById("set-json-file");
  var backupText=document.getElementById("set-json-io");
  var importButton=document.getElementById("btn-json-import");
  var backupButtons=importButton.parentElement.querySelectorAll("button");
  var importId=0;
  document.getElementById("btn-json-file").addEventListener("click",function(){fileInput.click();});
  fileInput.addEventListener("change",function(){
    var file=fileInput.files[0];
    fileInput.value="";
    if(file) restoreBackup(file);
  });
  importButton.addEventListener("click",function(){restoreBackup();});

  // 文件读取和批注写入共用一次恢复操作。相同备份的反馈可能完全相同，完成序号只在收尾时递增。
  async function restoreBackup(file){
    if(importButton.disabled) return;
    backupButtons.forEach(function(button){button.disabled=true;});
    backupText.readOnly=true;
    statusEl.setAttribute("aria-busy","true");
    setImportFeedback("正在恢复备份",false,false);
    try{
      if(file){
        try{backupText.value=await file.text();}
        catch(err){setImportFeedback("读取文件失败，请重新选择备份文件。",true,true);return;}
      }
      await applyBackup(backupText.value.trim());
    }finally{
      backupText.readOnly=false;
      backupButtons.forEach(function(button){button.disabled=false;});
      statusEl.setAttribute("aria-busy","false");
      statusEl.dataset.importId=String(++importId);
    }
  }

  async function applyBackup(rawText){
    var o;
    if(!rawText){
      setImportFeedback("JSON 语法格式错误：输入框为空，请先粘贴完整备份内容或选择备份文件。",true,true);
      return;
    }
    try{
      o=JSON.parse(rawText);
    }catch(err){
      setImportFeedback("JSON 语法格式错误，请检查引号、括号与逗号是否成对完整，再重新粘贴。",true,true);
      return;
    }
    var fields=["plugins","global","courses","theme","reading","motion","ai","ledger","memory","reviewPrefs","nodes","notes","overlays","examDates"];
    if(!o || typeof o!=="object" || Array.isArray(o) || !fields.some(k=>o[k]) || fields.some(k=>k in o && (!o[k] || typeof o[k]!=="object" || Array.isArray(o[k])))){
      setImportFeedback("未识别到有效备份字段，请确认内容是从本站导出的 Learn 备份文件。",true,true);
      return;
    }
    try{
      var report=[];
      // 旧版只有 plugins，v2 同时带有真实默认值、纯净状态和逐课稀疏表。
      if(o.plugins!==undefined || o.version!==undefined || o.courses!==undefined){
        var pluginsResult=store.importPluginsSnapshot(o);
        if(!pluginsResult.ok) report.push(pluginError(pluginsResult));
        else report.push(o.version===2?"已恢复预设、纯净模式和备份中的课程设置":"已恢复默认插件预设");
      }
      if(o.theme){if(o.theme.style && api.setStyle) api.setStyle(o.theme.style);if(o.theme.dayDefault) api.setDayDefault(o.theme.dayDefault);if(o.theme.nightDefault) api.setNightDefault(o.theme.nightDefault);if(o.theme.mode) api.setMode(o.theme.mode);}
      if(o.reading) api.setReading(o.reading);
      var motionFailed=o.motion && !saveMotion(o.motion);
      if(motionFailed) report.push("部分动效设置未恢复，请检查备份和本地存储");
      if(o.ai){
        if(o.ai.model) store.setAiModel(o.ai.model);
        if(o.ai.copyCfg) store.setCopyCfg(o.ai.copyCfg);
        if(o.ai.byok) store.setAiByok({enabled:!!o.ai.byok.enabled,provider:o.ai.byok.provider||"deepseek",baseUrl:o.ai.byok.baseUrl||"",model:o.ai.byok.model||""});
      }
      var ledgerResult=o.ledger && store.importLedger ? store.importLedger(o.ledger) : null;
      var prefsResult=o.reviewPrefs && store.setReviewPrefs(o.reviewPrefs);
      if(prefsResult && !prefsResult.ok) report.push("每日新卡配额未恢复");
      var memoryResult=o.memory && store.importMemory(o.memory);
      if(memoryResult && !memoryResult.ok) report.push("记忆卡未恢复，请检查本地存储");
      var nodesResult=o.nodes!==undefined && store.importNodes ? store.importNodes(o.nodes) : null;
      var overlaysResult=o.overlays!==undefined ? store.importOverlays(o.overlays) : null;
      var datesFailed=false;
      if(o.examDates && store.setExamDate){
        datesFailed=Object.keys(o.examDates).map(function(cid){return store.setExamDate(cid,o.examDates[cid]);})
          .some(function(result){return !result?.ok;});
        if(datesFailed) report.push("部分考试日期未恢复，请检查本地存储");
      }
      // 独立字段先完成同步写入。锁只保护批注，全部处理结束后再刷新界面和备份时间。
      var notesResult=null;
      if(o.notes!==undefined){
        try{notesResult=await store.withNotesLock(function(){return store.importNotes(o.notes);});}
        catch(err){notesResult={ok:false};}
      }
      renderAll();
      if(ledgerResult && !ledgerResult.ok) report.push("账本未恢复，请检查原数据和本地存储");
      if(nodesResult){
        if(!nodesResult.ok) report.push("节点进度未恢复，请检查备份格式和本地存储");
        else report.push("节点更新 "+nodesResult.changed+"，跳过相同或无效记录 "+nodesResult.skipped+"，冲突保留本地进度 "+nodesResult.conflicts);
      }
      if(notesResult) report.push(notesResult.ok ? "纸耳批注更新 "+notesResult.changed+" 节，跳过 "+notesResult.skipped+" 节" : "纸耳批注未恢复，请检查备份和存储");
      if(overlaysResult){
        if(!overlaysResult.ok) report.push("画布布局与便签未恢复，请检查备份格式和本地存储");
        else report.push("画布布局与便签更新 "+overlaysResult.changed+" 门课，跳过 "+overlaysResult.skipped+" 门课");
      }
      var hasFail=!!(motionFailed || datesFailed || [pluginsResult,prefsResult,memoryResult,ledgerResult,nodesResult,notesResult,overlaysResult].some(r=>r && !r.ok));
      if(!hasFail) recordBackup();
      setImportFeedback(report.join("，") || "已导入配置",hasFail,true);
    }catch(err){
      var isQuota=err && (err.name==="QuotaExceededError" || err.name==="NS_ERROR_DOM_QUOTA_REACHED" || /quota|storage/i.test(String(err.message||"")));
      setImportFeedback(isQuota?"浏览器存储空间不足，请清理部分站点数据后重试。":"导入失败，请检查浏览器存储权限并重试。",true,true);
    }
  }
  var resetArmed=false, resetTimer=null;
  document.getElementById("btn-factory-reset").addEventListener("click",function(e){
    var b=e.currentTarget;
    if(!resetArmed){
      resetArmed=true;
      b.innerHTML=window.__learnIcon("alert")+" 再次点击确认恢复";
      clearTimeout(resetTimer);
      resetTimer=setTimeout(function(){resetArmed=false;b.textContent="↺ 恢复出厂默认";},3200);
      return;
    }
    resetArmed=false;b.textContent="↺ 恢复出厂默认";
    api.setDayDefault("paper");api.setNightDefault("rose");api.setMode("day");
    if(api.setStyle) api.setStyle("editorial");
    api.setReading(store.DEFAULTS.reading);
    var report=[];
    var pluginsResult=store.resetAllPlugins(courseIds);
    if(!pluginsResult.ok) report.push(pluginError(pluginsResult));
    if(!saveMotion({mode:"snappy",prefs:{ambient:true,radial:true,reveal:true,ribbon:true}})){
      report.push("部分动效设置未重置，请检查存储空间或权限");
    }
    store.setCopyCfg(store.DEFAULTS.copyCfg);
    store.setAiModel(store.DEFAULTS.aiModel);
    try{localStorage.removeItem("learn-custom-folders-v1");}catch(err){}
    renderAll();
    statusEl.textContent=report.join("，") || "已恢复出厂默认";
    window.__learnToast(statusEl.textContent);
  });

  function renderAll(){
    renderThemeUI();renderReadingUI();renderMotionUI();renderPluginsUI();renderAiUI();renderByokUI();renderDataSnapshot();
  }
  function refreshData(){
    if(document.getElementById("pane-data").classList.contains("is-on")) renderDataSnapshot();
  }
  function refreshPlugins(){
    pluginStatus.textContent="";
    renderPluginsUI();
    refreshData();
  }
  // motion 运行时对 storage、pageshow 和系统减少动态偏好的变化统一派发 lab:motion。
  document.addEventListener("lab:motion",function(){
    document.getElementById("motion-result").textContent="";
    renderMotionUI();
    refreshData();
  });
  window.addEventListener("learn:plugins",refreshPlugins);
  window.addEventListener("storage",function(e){
    var keys=store.KEYS;
    if(!e.key || e.key===keys.plugins || e.key===keys.pluginPurity || e.key.startsWith(keys.coursePluginsPrefix)) refreshPlugins();
    else if([keys.overlay,keys.ledger,keys.nodes,"learn.lastBackupAt"].includes(e.key)) refreshData();
  });
  window.addEventListener("pageshow",refreshPlugins);
  renderAll();
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>设置 Learn</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${pageCss}</style>
</head>
<body class="xa has-topbar" data-rel="">
${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: "", ctx: "设置中心", active: "settings" })}
${body}
${siteSearchMount("")}
${docOverflowScript}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${AI_CLIENT_RUNTIME_JS}</script>
<script>${pageJs}</script>
</body>
</html>`;
}
