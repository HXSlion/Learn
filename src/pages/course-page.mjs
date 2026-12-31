import { IC } from "../core/icons.mjs";
import { siteTopbar, SITE_FAVICON } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { PLUGINS_REGISTRY } from "../core/store.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { NODE_MASTERY_JS } from "../core/node-mastery.mjs";
import { SKILL_MAP_CSS, SKILL_MAP_JS } from "../core/skill-map.mjs";

const REL = "../../";

// build.mjs 先生成各课程页，再生成首页和设置页。按本次构建的对象共享已校验的
// graph.json 投影，保留题库和卡库的完整证据键，不依赖生成的 HTML 或浏览器请求。
const progressNodes = new WeakMap();
export function courseProgressNodes(course) {
  return progressNodes.get(course) || [];
}

const COURSE_PAGE_CSS = `
@media screen{
  html,body{overflow:hidden;height:100%;scrollbar-gutter:auto}
}
@media print{
  html,body{overflow:visible;height:auto}
  #pane-ledger{position:static!important;inset:auto!important;overflow:visible!important;height:auto!important}
  .cp-head{position:static!important}
}
body.has-topbar{--nav-h:var(--topbar-h,56px);--cp-gutter:clamp(12px,2.5vw,42px)}
body.has-topbar .site-bar-in{max-width:none;padding-inline:var(--cp-gutter)}
.cp-topbar-slot{display:none;align-items:center;justify-content:center;min-width:0}
@media(min-width:1024px){
  .cp-topbar-slot{display:flex}
}
.cp-view-switch{
  display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;
  border:1px solid var(--lab-border-soft);background:color-mix(in srgb,var(--lab-surface) 94%,transparent);
  --thumb-bg:var(--action);--thumb-r:999px;white-space:nowrap;pointer-events:auto;
}
.cp-view-switch > button{
  appearance:none;border:0;background:none;color:var(--ink2);cursor:pointer;
  position:relative;min-height:32px;padding:0 12px;border-radius:999px;
  font:700 12.5px/1 var(--sans);white-space:nowrap;
}
.cp-view-switch > button:not(.is-on,[aria-pressed="true"]):hover{
  background:color-mix(in srgb,var(--accent) 10%,var(--lab-surface));color:color-mix(in srgb,var(--accent) 70%,var(--ink));
}
.cp-view-switch > button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
body.has-topbar main.cp-wrap{
  --gutter:var(--cp-gutter);--tint:color-mix(in srgb,var(--accent) 10%,var(--lab-surface));
  --hud-top:calc(var(--nav-h) + var(--head-h,110px));--hud-bottom:90px;
  --hud-ink:color-mix(in srgb,var(--accent) 70%,var(--ink));
  --hair:color-mix(in srgb,var(--ink) 14%,transparent);
  --paper:color-mix(in srgb,var(--lab-surface) 94%,transparent);
  --action:var(--night-pill-bg,var(--accent));--lift:0 4px 16px color-mix(in srgb,var(--ink) 6%,transparent);
  padding:0;position:relative;
}
.cp-wrap [hidden]{display:none!important}
.cp-head,.cp-title,.cp-dock,.cp-line,.cp-controls,.cp-meta,.cp-row,.cp-switch,.cp-menu :is(a,button){
  display:flex;align-items:center;gap:10px;
}
.cp-head{
  position:fixed;top:var(--nav-h);left:0;right:0;z-index:6;justify-content:space-between;align-items:start;
  padding:12px var(--gutter);pointer-events:none;
}
.cp-head a,.cp-catalog a{text-decoration:none;color:inherit}
.cp-head button{appearance:none;border:0;padding:0;background:none;cursor:pointer;font:inherit;color:inherit}
.cp-head :is(a,button,.cp-panel,.cp-dock,.cp-title){pointer-events:auto}
.cp-head :focus-visible{outline:2px solid var(--hud-ink);outline-offset:-2px}
.cp-title{
  align-items:start;flex-direction:column;gap:6px;padding:12px 18px;border-radius:16px;
  border:1px solid transparent;white-space:nowrap;
}
.cp-line{width:100%;justify-content:space-between;gap:14px}
.cp-line b{font:750 11.5px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.08em;color:var(--hud-ink)}
.cp-prog-inline{
  display:inline-flex;align-items:center;gap:6px;margin-left:auto;
  font:650 12px/1.3 var(--sans);color:color-mix(in srgb,var(--ink2) 78%,var(--ink));
  font-variant-numeric:tabular-nums;background:none;border:0;padding:0;
}
.cp-prog-inline::before{content:"";width:5px;height:5px;border-radius:50%;background:var(--accent);flex:none}
.cp-title-body{display:flex;flex-direction:column;align-items:start;gap:8px;min-width:0}
.cp-title h1{margin:0;font:750 clamp(17px,1.35vw,20px)/1.28 var(--round);letter-spacing:-.02em;color:var(--ink)}
.cp-title-sep{display:inline-block;margin:0 .32em;font-weight:400;font-size:.82em;color:var(--ink2);opacity:.55}
.cp-controls{font:650 12.5px/1.3 var(--sans)}
.cp-controls a,.cp-state,.cp-chip,.cp-tier{
  display:inline-flex;gap:6px;align-items:center;color:var(--accent);font-weight:700;background:var(--tint);padding:6px 13px;border-radius:999px;
}
.cp-state::before{content:"";width:6px;height:6px;background:currentColor;border-radius:50%}
.cp-controls a,.cp-controls a:hover{color:var(--on-accent);background:var(--action)}
.cp-controls a:hover{box-shadow:var(--lift)}
.cp-dock{position:relative;font:700 13px/1.3 var(--sans);white-space:nowrap;gap:6px}
.cp-dock,.cp-wrap .sm-actions,[data-course-view="map"] .cp-title{
  border:1px solid var(--hair);border-radius:999px;padding:5px;background:var(--paper);box-shadow:var(--lift);
}
.cp-dock .lab-slider-thumb,.cp-topbar-slot .lab-slider-thumb{will-change:auto;transition-property:transform,opacity}
[data-course-view="map"] :is(.cp-title,.cp-dock,.sm-actions,.sm-mini){box-shadow:none}
[data-course-view="map"] .cp-title{border-radius:16px;padding:12px 18px;border-color:var(--hair);background:var(--paper)}
.cp-dock .cp-view-switch{
  border:0;background:var(--lab-surface-2);padding:0;gap:2px;
}
.cp-dock .cp-view-switch > button,.cp-dock .cp-trigger{
  position:relative;min-height:36px;padding:0 12px;border-radius:99px;font-size:13px;
}
.cp-dock button:not(.is-on,[aria-pressed="true"]):enabled:hover,.cp-trigger[aria-expanded="true"],.cp-menu a:hover{background:var(--tint);color:var(--hud-ink)}
.cp-trigger{position:relative}
.cp-trigger::after{content:"▾";display:inline-block;margin-left:5px;transition:transform 160ms var(--ease-apple)}
.cp-trigger[aria-expanded="true"]::after{transform:rotate(180deg)}
.cp-trigger[data-mark]::before{
  content:"";position:absolute;top:3px;right:4px;width:6px;height:6px;border-radius:50%;background:#b47c1d;
}
.xa-night .cp-trigger[data-mark]::before{background:#e6c27a}
.cp-panel{
  position:absolute;top:calc(100% + 10px);right:0;width:min(378px,calc(100vw - 2 * var(--gutter) - 18px));
  max-height:calc(100vh - var(--hud-top) - 14px);max-height:calc(100dvh - var(--hud-top) - 14px);
  border:1px solid var(--hair);border-radius:20px;padding:14px;overflow:auto;overscroll-behavior:contain;
  color:var(--ink);background:color-mix(in srgb,var(--lab-surface) 97%,transparent);box-shadow:0 16px 48px #0b17252e;
  white-space:normal;transform-origin:top right;scrollbar-width:thin;
}
@media(prefers-reduced-motion:reduce){
  .cp-head *,.cp-head *::after,.sm-actions *,.sm-actions *::after{transition:none!important;animation:none!important}
}
[data-course-view="map"] .cp-panel{max-height:calc(100dvh - var(--hud-top) - var(--hud-bottom))}
.cp-menu{width:min(330px,calc(100vw - 2 * var(--gutter) - 18px));padding:9px}
.cp-menu :is(a,button),.cp-panel .sm-tools button{width:100%;min-height:42px;padding:8px 12px;border-radius:12px;text-align:left}
.cp-menu small,.cp-panel .sm-find kbd{margin-left:auto}
.cp-menu svg,.cp-row svg,.cp-panel .sm-icon{width:16px;height:16px;flex:none}
.cp-panel .sm-icon{fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.cp-panel .sm-tools,.cp-panel .sm-find{display:flex;gap:8px;align-items:center}
.cp-panel .sm-tools{flex-direction:column;gap:2px;margin:0}
.cp-panel .sm-filters{margin:0 0 10px;padding:4px;border-radius:99px;background:var(--lab-surface-2)}
.cp-panel .sm-filter{min-height:34px;flex:1;border-radius:99px;white-space:nowrap}
.cp-tree-exams{display:none}
.sm-map[data-layout="tree"] #cp-filter .cp-tree-exams{display:block}
.cp-tree-exams a{display:flex;align-items:center;gap:8px;padding:10px 12px;min-height:42px;border-radius:12px;color:var(--primary-ink);text-decoration:none}
.cp-tree-exams a:is(:hover,:focus-visible){background:var(--lab-surface-2)}
.cp-tree-exams a::after{content:"↗";margin-left:auto}
.cp-tree-exams svg{width:16px;height:16px}
#cp-exams:not(:empty){margin-block:4px;padding-block:4px;border-block:1px solid var(--hair)}
#cp-exams a{font-weight:600}
.cp-panel .cp-back{color:var(--hud-ink);margin-bottom:10px;padding:6px}
.cp-row a:hover{text-decoration:underline}
.cp-row{justify-content:space-between;line-height:1.5}
.cp-row h2{font:800 18px/1.4 var(--round);margin:0 0 2px}
.cp-row>a,.cp-row>button{color:var(--hud-ink);padding:6px}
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
.cp-switch:disabled .cp-tier,.cp-switch .cp-chip{background:var(--lab-surface-2)}
.cp-panel :is(.cp-tier,.cp-chip,.cp-base,small),.site-actions .site-kbd{color:color-mix(in srgb,var(--ink2) 70%,var(--ink))}
.cp-panel .cp-switch:enabled .cp-tier{color:var(--hud-ink)}
.cp-switch i{flex:none;width:36px;height:21px;background:var(--ink2);padding:3px;border-radius:99px}
.cp-switch i::before{content:"";display:block;width:15px;height:15px;border-radius:50%;background:var(--lab-surface);transition:transform 160ms}
.cp-switch[aria-checked="true"] i{background:var(--action)}
.cp-switch[aria-checked="true"] i::before{background:var(--on-accent);transform:translateX(15px)}
#cp-error:not(:empty){position:sticky;bottom:0;background:var(--tint);padding:10px;border-radius:10px}

/* 固定的舞台与浮层互不裁剪。搜索、筛选与节点预览使用与相机相同的安全区。 */
#pane-atlas{position:fixed;inset:0;z-index:0}
#skill-map-host{height:100%;--skill-map-height:100%}
#skill-map-host .sm-map{border:none;border-radius:0;box-shadow:none;background:var(--bg)}
#skill-map-host .sm-hud{position:absolute;inset:0;pointer-events:none;padding:0;background:none;box-shadow:none;border:none;z-index:6}
#skill-map-host .sm-actions{position:absolute;bottom:18px;left:var(--gutter);width:auto;pointer-events:auto;gap:2px}
#skill-map-host .sm-actions .cp-trigger{position:relative;min-height:36px;padding:0 11px;border-radius:999px;font:700 13px/1 var(--sans)}
#skill-map-host .sm-actions .cp-trigger:hover,
#skill-map-host .sm-actions .cp-trigger[aria-expanded="true"]{background:var(--tint);color:var(--hud-ink)}
#skill-map-host #cp-filter{
  --panel-offset:6px;position:absolute;top:auto;bottom:calc(100% + 10px);left:0;right:auto;
  transform-origin:bottom left;width:min(302px,calc(100vw - 2 * var(--gutter)));padding:10px;
  max-height:calc(100dvh - var(--hud-top) - 96px);z-index:8;
}
#skill-map-host #cp-filter .sm-filter{min-height:34px;flex:1;border-radius:99px;padding:0 8px;white-space:nowrap}
#skill-map-host #cp-filter .sm-tools button{width:100%;min-height:42px;padding:8px 12px;border-radius:12px;text-align:left;justify-content:flex-start}
#skill-map-host .sm-mini{bottom:16px;width:106px;right:var(--gutter)}
#skill-map-host :is(.sm-preview,.sm-search){
  top:var(--hud-top);max-height:calc(100% - var(--hud-top) - var(--hud-bottom));
}
#skill-map-host .sm-search{right:var(--gutter);z-index:7}
#skill-map-host .sm-fit{gap:4px}

/* 独立全视口内层滚动目录容器：顶栏与星图零水平跳变。 */
[data-course-view="catalog"] .cp-head{background:var(--bg)}
#pane-ledger{
  position:fixed;inset:var(--nav-h) 0 0 0;z-index:1;
  overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;background:var(--bg);
}
#pane-ledger:focus{outline:none}
.cp-catalog-in{
  position:relative;max-width:1150px;margin:0 auto;
  display:grid;grid-template-columns:246px minmax(0,780px);gap:clamp(30px,5vw,72px);
  align-items:start;justify-content:space-between;
  padding:calc(var(--head-h,110px) + 16px) var(--gutter) 12vh;
}
.cp-index-rail{display:contents}
.vmap-jumps[data-slide-group]{position:sticky;overflow:auto}
.vmap-jumps{
  --thumb-bg:var(--action);--thumb-r:999px;
  top:calc(var(--head-h,110px) + 16px);max-height:calc(100dvh - var(--hud-top) - 36px);
  padding:6px;display:flex;flex-direction:column;gap:6px;overflow:auto;scrollbar-width:thin;
}
.cp-index{display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 8px;padding:12px 22px;border-radius:999px;font:700 13px/1.6 var(--sans)}
.cp-index span{grid-column:1/-1;color:var(--ink2);font-weight:500}
.cp-index small{font:700 12px/1.4 ui-monospace,monospace}
.cp-index:hover{background:var(--tint);color:var(--accent)}
.cp-index[aria-current] span{color:inherit}
@media(min-width:861px){
  .vmap-jumps{
    --thumb-r:12px;--index-ink:color-mix(in srgb,var(--accent) 40%,var(--ink));
  }
  .cp-index{border-radius:var(--thumb-r);gap:5px 8px;padding:12px 16px}
  .cp-index small{padding:1px 7px;border:1px solid transparent;border-radius:6px;color:var(--ink2);font-weight:600}
  .cp-index.is-on{font-weight:800}
  .cp-index.is-on small{
    background:color-mix(in srgb,var(--accent) 16%,transparent);color:var(--index-ink);
    border-color:color-mix(in srgb,var(--accent) 26%,transparent);
  }
  .cp-index.is-on span{color:var(--ink)}
}
.cp-flow{min-width:0;overflow-wrap:anywhere}
.cp-chapter{display:grid;gap:20px;scroll-margin-top:calc(var(--head-h,110px) + 16px)}
.cp-chapter+.cp-chapter{margin-top:64px}
.cp-chapter h2{margin:0 0 6px;font:800 clamp(22px,2vw,28px)/1.48 var(--round);text-wrap:balance}
.cp-chapter h2 span{display:flex;align-items:center;gap:16px;font:750 13px/1.8 var(--sans);color:var(--accent);margin-bottom:8px;letter-spacing:.12em}
.cp-chapter h2 span::after{content:"";height:1px;flex:1;background:var(--hair)}
.cp-card{display:grid;position:relative}
.cp-card:has(.cp-relearn:not([hidden])) .cp-meta{padding-right:76px}
.cp-relearn,.sm-preview .sm-relearn{color:var(--ink2);font:650 12px/1.5 var(--sans);padding:7px;border:0;background:none;cursor:pointer}
.cp-relearn{position:absolute;right:16px;bottom:18px}
.cp-relearn:hover,.sm-preview .sm-relearn:hover{color:var(--accent);text-decoration:underline}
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

@media(max-width:1023px){
  .cp-dock{gap:4px;font-size:12.5px}
  .cp-dock .cp-long{display:none}
  .cp-dock .cp-view-switch > button,.cp-dock .cp-trigger{padding-inline:10px}
}
@media(max-width:860px){
  body.has-topbar main.cp-wrap[data-course-view="catalog"]{--hud-top:var(--nav-h)}
  [data-course-view="catalog"] .cp-head{position:relative;top:auto;left:auto;right:auto}
  .cp-catalog-in{grid-template-columns:minmax(0,1fr);gap:24px;padding-top:0}
  /* 分隔线独立于内层轨道的左右遮罩。 */
  .cp-index-rail{
    display:block;position:sticky;z-index:4;top:0;margin-inline:calc(-1 * var(--gutter));
    min-width:0;background:var(--bg);border-bottom:1px solid var(--hair);
  }
  .vmap-jumps[data-slide-group]{
    top:0;flex-direction:row;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;
    padding-block:3px;padding-inline:var(--gutter);scroll-padding-inline:var(--gutter);
  }
  .cp-index{flex:none;display:flex;gap:8px;padding:8px 14px;min-height:40px;border-radius:30px}
  .cp-index span{display:none}
  .cp-dock .cp-view-switch > button,.cp-dock .cp-trigger{min-height:40px}
  .cp-chapter{scroll-margin-top:60px}
}
@media(max-width:780px){
  body.has-topbar{--cp-gutter:12px}
  .cp-wrap .cp-head{flex-direction:column;gap:8px;padding:6px var(--gutter) 10px;align-items:start}
  .cp-head .cp-title{padding:9px 14px;gap:5px}
  .cp-title h1{font-size:clamp(16px,4.2vw,19px)}
  .cp-dock{align-self:end}
  .cp-wrap .cp-panel{font-size:13px}
  .cp-controls a{font-size:12px;padding:5px 10px}
  #skill-map-host .sm-actions{bottom:14px;gap:1px;padding:4px}
  #skill-map-host .sm-mini{bottom:14px;width:min(24vw,106px)}
  #skill-map-host .sm-actions button{min-width:28px;min-height:34px;padding-inline:5px}
  #skill-map-host .sm-fit .sm-icon{display:none}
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
@media(max-width:720px){
  body.has-topbar main.cp-wrap{--hud-bottom:84px}
  #pane-ledger{scrollbar-width:none}
  #pane-ledger::-webkit-scrollbar{display:none}
  .cp-dock{width:100%;gap:4px;padding:4px}
  .cp-dock #cp-more{margin-left:auto}
  .cp-dock .cp-view-switch > button{padding-inline:11px;min-height:38px;font-size:12.5px}
  .cp-dock #cp-more{padding-inline:10px;min-height:38px;font-size:12.5px}
  #skill-map-host .sm-actions{bottom:14px;gap:1px;padding:3px 4px;max-width:calc(100vw - 2 * var(--gutter) - min(21vw,90px) - 8px)}
  #skill-map-host .sm-actions button{min-width:26px;min-height:34px;padding-inline:4px;font-size:12px;gap:3px}
  #skill-map-host .sm-actions .cp-trigger{padding-inline:7px;font-size:12px}
  #skill-map-host .sm-actions .sm-long{display:none}
  #skill-map-host .sm-actions .sm-scale{width:4.4ch;font-size:11.5px}
  #skill-map-host .sm-mini{bottom:14px;width:min(21vw,90px)}
  #skill-map-host .sm-preview,#skill-map-host .sm-preview.sm-left{
    top:auto;bottom:12px;left:var(--gutter);right:var(--gutter);width:auto;
    max-height:min(52dvh,calc(100% - var(--hud-top) - 24px));
  }
  #skill-map-host :is(.sm-mini,.sm-actions){
    transition:opacity 150ms,translate 180ms var(--ease-out),visibility 0s;
  }
  .cp-wrap:has(#skill-map-host .sm-preview.sm-visible:not(.sm-folded)) :is(.sm-mini,.sm-actions){
    opacity:0;visibility:hidden;translate:0 var(--hud-bottom);pointer-events:none;transition-delay:0s,0s,150ms;
  }
}
@media(max-width:550px){
  .cp-title{width:100%;padding:4px 10px;gap:2px;border-radius:14px}
  .cp-line{gap:8px}
  .cp-line b,.cp-prog-inline{font-size:11px;line-height:1.2}
  .cp-title-body{flex-direction:row;align-items:center;justify-content:space-between;gap:8px;width:100%}
  .cp-title h1{font-size:15px;line-height:1.22;min-width:0;overflow:hidden;text-overflow:ellipsis}
  .cp-controls{flex:none}
  .cp-controls a{font-size:11.5px;padding:3px 9px}
  .cp-wrap[data-course-view="map"] .cp-head{gap:3px;padding:0 var(--gutter) 0}
  .cp-wrap[data-course-view="map"] .cp-title{gap:2px;padding:4px 10px}
  .cp-wrap[data-course-view="map"] .cp-dock{padding:1px 3px}
  .cp-wrap[data-course-view="map"] .cp-dock :is(.cp-view-switch > button,#cp-more){min-height:34px}
  .cp-trigger::after{margin-left:3px}
  .cp-meta{gap:6px 8px;font-size:12px}
  .cp-chip{font-size:12px}
}
@media(max-width:370px){
  #skill-map-host .sm-actions .sm-switch{display:none}
  #skill-map-host .sm-actions .sm-fog[aria-checked="true"]{
    background:var(--selection-bg,var(--tint));color:var(--ink);
    box-shadow:inset 0 0 0 1px var(--selection-line,var(--accent));
  }
}
`;

// 这段函数直接内联到 file:// 页面，课程数据与画布状态各有一个来源。
function installCoursePage(COURSE, graphData, courseBridges) {
  const store = window.LearnStore;
  const byId = id => document.getElementById(id);
  const root = document.querySelector(".cp-wrap");
  const viewSwitch = byId("cp-view-switch");
  const topbarSlot = byId("cp-topbar-slot");
  const siteBar = document.querySelector(".site-bar");
  const host = byId("skill-map-host");
  const atlas = byId("pane-atlas");
  const head = root.querySelector(".cp-head");
  const dock = head.querySelector(".cp-dock");
  const more = byId("cp-more");
  const filter = byId("cp-filter-btn");
  const pluginsButton = root.querySelector('[aria-controls="cp-plugins"]');
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const desktopNav = matchMedia("(min-width: 1024px)");
  const narrowCatalog = matchMedia("(max-width: 860px)");
  const catalog = byId("pane-ledger");
  const mobile = matchMedia("(max-width: 719px)");
  const rail = catalog.querySelector(".vmap-jumps");
  const chapters = [...catalog.querySelectorAll(".cp-chapter")];
  const links = [...rail.querySelectorAll(".cp-index")];
  const entries = [...catalog.querySelectorAll(".cp-entry")];
  const published = entries.filter(a => a.dataset.published === "true");
  const stateKey = "learn.skillmap.state." + COURSE.id + ".v" + graphData?.schemaVersion;
  const litKey = "learn.skillmap.justLit." + COURSE.id;
  const drafts = new Map();
  let state = {}, map, saveTimer, panelTrigger, activeChapter, catalogFocus, resumeId;

  function placeViewSwitch() {
    if (!viewSwitch) return;
    if (desktopNav.matches) {
      if (topbarSlot && viewSwitch.parentElement !== topbarSlot) topbarSlot.append(viewSwitch);
    } else if (dock && viewSwitch.parentElement !== dock) {
      dock.prepend(viewSwitch);
    }
    window.__labSyncSlider?.(viewSwitch, true);
  }
  function placeHead(isMap) {
    if (!isMap && narrowCatalog.matches) {
      if (head.parentElement !== catalog) catalog.prepend(head);
    } else if (head.parentElement !== root) {
      root.prepend(head);
    }
    measureHead();
  }
  function syncViewSwitch(mode, animate = false) {
    if (!viewSwitch) return;
    const isMap = root.dataset.courseView === "map";
    const active = isMap ? (mode || state.layoutMode || currentOverlay().layoutMode || "week") : "catalog";
    for (const button of viewSwitch.querySelectorAll("button[data-cp-view]")) {
      const selected = button.dataset.cpView === active;
      button.classList.toggle("is-on", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    if (animate) requestAnimationFrame(() => window.__labSyncSlider?.(viewSwitch));
    else window.__labSyncSlider?.(viewSwitch, true);
  }
  function syncTopbarShadow() {
    if (!siteBar) return;
    const scrolled = !catalog.hidden && !catalog.inert && catalog.scrollTop > 8;
    siteBar.classList.toggle("is-scrolled", scrolled);
  }

  function resume() {
    // 本地书签只作精确匹配，链接、节号均取自构建时发布的目录。
    let last;
    try { last = JSON.parse(localStorage.getItem("learn.lastSection")); } catch {}
    const previous = last?.courseId === COURSE.id && published.find(a =>
      a.dataset.sec === last.sec && a.getAttribute("href") === last.courseRelHref);
    const link = byId("cp-resume");
    const entry = previous || published[0];
    resumeId = entry?.dataset.lesson;
    link.hidden = !entry;
    if (!entry) return;
    link.href = entry.getAttribute("href");
    link.textContent = (previous ? "继续上次 §" + entry.dataset.sec : "从 §" + entry.dataset.sec + " 开始") + " →";
  }

  const byLesson = new Map(graphData?.nodes.map(node => [node.id, node]));
  store.registerProgressNodes(byLesson.values());
  function relearn(node) {
    if (!node || !confirm("重学 §" + node.secId + "？本节进度和关联练习记录将重置，记忆卡与笔记保留。")) return;
    const result = store.resetLessonProgress(COURSE.id, node.nodeId, node.storageKey);
    window.__labToast(result.ok ? "已重置本节进度和练习记录" : "重置失败，请检查本地存储");
  }
  catalog.addEventListener("click", event => {
    const button = event.target.closest(".cp-relearn");
    if (button) relearn(byLesson.get(button.dataset.resetLesson));
  });

  function mastery() {
    const nodesMap = store.getNodeMap(), ledgerMap = store.getLedger();
    const data = window.__labNodeMastery.compute(graphData, {
      nodesMap, ledgerMap, memoryMap: store.getMemoryMap(), notesMap: store.getNotesMap(), now: Date.now(),
    });
    // 仅有记忆卡或疑难批注时，重学不会改变状态，不显示无效操作。
    for (const node of byLesson.values()) {
      const progress = nodesMap[node.storageKey];
      data.byId[node.id].canRelearn = !!(progress && progress.deletedAt == null ||
        node.evidence.ledgerKeys.some(key => ledgerMap[key]));
    }
    return data;
  }
  function refresh() {
    const data = mastery();
    map?.updateMastery(data);
    const labels = { mastered: "已掌握", learning: "学习中", review: "待复盘", unvisited: "未学习" };
    const { mastered, total } = data.summary;
    byId("cp-progress").textContent = "已掌握 " + mastered + "/" + total;
    const { dueNow } = store.getLedgerStats(COURSE.id);
    byId("cp-rev-badge").textContent = dueNow ? dueNow + " 到期" : "";
    more.toggleAttribute("data-mark", dueNow > 0);
    for (const entry of entries) {
      const badge = entry.querySelector(".cp-state");
      const status = data.byId[entry.dataset.lesson]?.state || "unvisited";
      const reset = entry.nextElementSibling;
      if (reset) reset.hidden = !data.byId[entry.dataset.lesson]?.canRelearn;
      badge.dataset.state = status;
      badge.textContent = labels[status];
    }
    chapters.forEach((chapter, i) => {
      const count = chapter.querySelectorAll('[data-state="mastered"]').length;
      const total = chapter.querySelectorAll(".cp-entry").length;
      links[i].querySelector("small").textContent = total ? count + "/" + total : "尚待沉淀";
    });
  }

  // 非模态披露面板。Tab 可以自然离开，Esc 优先于画布预览，并归还焦点。
  function closePanel(returnFocus = false) {
    if (!panelTrigger) return;
    const trigger = panelTrigger;
    panelTrigger = null;
    window.__labPanel(byId(trigger.getAttribute("aria-controls")), false);
    trigger.setAttribute("aria-expanded", "false");
    more.setAttribute("aria-expanded", "false");
    if (returnFocus) (trigger === pluginsButton ? more : trigger).focus({ preventScroll: true });
  }
  function openPanel(trigger) {
    closePanel();
    map?.dismissSearch();
    if (trigger === filter && matchMedia("(max-width:720px)").matches) map?.foldPreview();
    panelTrigger = trigger;
    if (trigger === pluginsButton) more.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-expanded", "true");
    const panel = byId(trigger.getAttribute("aria-controls"));
    window.__labPanel(panel, true);
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
  }
  for (const trigger of [filter, more, pluginsButton]) {
    trigger.addEventListener("click", () => {
      if (trigger.getAttribute("aria-expanded") === "true") closePanel(true);
      else openPanel(trigger);
    });
  }
  byId("cp-back").addEventListener("click", () => {
    openPanel(more);
    pluginsButton.focus({ preventScroll: true });
  });
  function dismissOutside(event) {
    if (!panelTrigger || panelTrigger.contains(event.target) ||
        (panelTrigger === pluginsButton && more.contains(event.target))) return;
    if (byId(panelTrigger.getAttribute("aria-controls")).contains(event.target)) return;
    // 空白画布不抢回焦点。点击其他可聚焦控件则保留它的原生行为。
    const blank = event.type === "pointerdown" && !event.target.closest("a,button,input,textarea,select,[contenteditable]");
    if (blank) event.preventDefault();
    closePanel(blank);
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

  // 目录使用原生锚点地址，滚动迁移至独立内层容器 #pane-ledger。
  catalog.addEventListener("focusin", event => { catalogFocus = event.target; });
  let jumping = false;
  function markChapter() {
    syncTopbarShadow();
    if (jumping || catalog.hidden || catalog.inert || !chapters.length) return;
    const catalogTop = catalog.getBoundingClientRect().top;
    const top = catalogTop + parseFloat(getComputedStyle(chapters[0]).scrollMarginTop) + 3;
    let index = 0;
    for (let i = 1; i < chapters.length; i++) {
      if (chapters[i].getBoundingClientRect().top > top) break;
      index = i;
    }
    if (catalog.scrollTop + catalog.clientHeight >= catalog.scrollHeight - 1) index = links.length - 1;
    selectChapter(links[index]);
  }
  function selectChapter(current, explicit = false) {
    if (!explicit && current === activeChapter) return;
    const instant = !activeChapter;
    activeChapter?.removeAttribute("aria-current");
    activeChapter?.classList.remove("is-on");
    activeChapter = current;
    current.setAttribute("aria-current", "location");
    current.classList.add("is-on");
    window.__labSyncSlider(rail, instant);
    const box = current.getBoundingClientRect(), bounds = rail.getBoundingClientRect();
    if (rail.scrollWidth > rail.clientWidth) {
      const pad = parseFloat(getComputedStyle(rail).scrollPaddingInlineStart) || 0;
      const index = links.indexOf(current);
      if (index === 0 || index === links.length - 1 || box.left < bounds.left + 22 || box.right > bounds.right - 22)
        window.__labScrollLeft(rail, index === 0 ? 0 : current.offsetLeft - pad, instant ? 0 : 300);
    }
    if (box.top < bounds.top || box.bottom > bounds.bottom) rail.scrollTop += box.top - bounds.top - 6;
  }
  function jump(i, instant = false) {
    const target = chapters[i];
    const top = target.getBoundingClientRect().top - catalog.getBoundingClientRect().top + catalog.scrollTop - parseFloat(getComputedStyle(target).scrollMarginTop);
    if (instant) {
      catalog.scrollTop = Math.max(0, top);
      markChapter();
    } else {
      // 先取消上一次跳转，再锁定本次目标，避免滑块沿途逐章停靠。
      jumping = !!window.__labScrollTo(top, { container: catalog });
      selectChapter(links[i], true);
      if (!jumping) markChapter();
    }
  }
  window.addEventListener("learn:scroll-end", () => {
    if (!jumping) return;
    jumping = false;
    markChapter();
  });
  links.forEach((link, i) => link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(history.state, "", link.hash);
    jump(i);
  }));
  catalog.addEventListener("scroll", markChapter, { passive: true });
  window.addEventListener("keydown", event => {
    if (catalog.hidden || catalog.inert || panelTrigger || event.defaultPrevented || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey || document.querySelector("dialog[open]")) return;
    const t = event.target;
    if (t && t.closest && t.closest("input,textarea,select,[contenteditable]")) return;
    const key = event.key;
    const isSpace = key === " ";
    if (isSpace) {
      if (t !== document.body && t !== document.documentElement && t !== catalog) return;
    } else if (!["PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      return;
    }
    const pageStep = Math.max(120, Math.round(catalog.clientHeight * 0.85));
    const dest = key === "Home" ? 0
      : key === "End" ? catalog.scrollHeight - catalog.clientHeight
      : catalog.scrollTop + (key === "PageDown" || (isSpace && !event.shiftKey) ? pageStep
        : key === "PageUp" || (isSpace && event.shiftKey) ? -pageStep
        : key === "ArrowDown" ? 64 : -64);
    event.preventDefault();
    catalog.scrollTop = Math.max(0, Math.min(catalog.scrollHeight - catalog.clientHeight, dest));
    markChapter();
  });
  window.addEventListener("resize", () => {
    placeViewSwitch();
    placeHead(root.dataset.courseView === "map");
    markChapter();
    if (!catalog.hidden) window.__labSyncSlider(rail, true);
  });
  desktopNav.addEventListener("change", placeViewSwitch);
  narrowCatalog.addEventListener("change", () => placeHead(root.dataset.courseView === "map"));

  function save() {
    clearTimeout(saveTimer);
    if (map) state.camera = { ...map.getCameraState(), resumeId };
    if (!catalog.hidden && !catalog.inert) state.catalogY = catalog.scrollTop;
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
    const saved = state.camera;
    const narrow = (host.clientWidth || innerWidth) < 720;
    const changedEntry = narrow && saved && saved.resumeId !== resumeId;
    if (changedEntry) delete state.activeId;
    const camera = !justLitId && saved && saved.scale >= .02 && saved.scale <= 2.8 &&
      [saved.scale, saved.tx, saved.ty].every(Number.isFinite) &&
      (!state.layoutMode || state.layoutMode === overlay.layoutMode) &&
      !changedEntry && !!saved.narrow === narrow ? saved : null;
    state.layoutMode = overlay.layoutMode;
    map = window.__labSkillMap.mount(host, graphData, {
      hud: { filter: byId("cp-filter"), trigger: filter, head, onSearch: closePanel, onModeSync: syncViewSwitch },
      masteryMap: mastery(), fog: state.fog, examFilter: state.examFilter, activeId: justLitId || state.activeId, justLitId,
      resumeId: () => resumeId, camera,
      overlay, drafts, layoutMode: overlay.layoutMode, bridges: courseBridges, showBridges: bridgesOn,
      onOverlayChange(patch) {
        if (patch?.layoutMode) state.layoutMode = patch.layoutMode;
        const result = store.saveCourseOverlay(COURSE.id, patch);
        if (!result.ok) window.__labToast(result.error?.name === "QuotaExceededError"
          ? "画布布局或便签未保存，存储空间不足。请先复制便签，清理空间后重试"
          : "画布布局或便签未保存。请先复制便签，检查本地数据格式和存储权限");
        else save();
        return result;
      },
      onRelearn: relearn,
      onSelectNode(node) { state.activeId = node.id; save(); },
      onToggleFog(fog) { state.fog = fog; save(); },
      onExamFilterChange(filter) { state.examFilter = filter; save(); },
      onCameraChange() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 160); },
    });
  }

  // 目录在独立内层容器 #pane-ledger 滚动，星图以全视口固定坐标系绘制，切换零水平跳变。
  let generation = 0, animations = [];
  function measureHead() {
    root.style.setProperty("--head-h", head.offsetHeight + "px");
  }
  if (window.ResizeObserver) new ResizeObserver(measureHead).observe(head);
  else window.addEventListener("resize", measureHead);

  function showView(view, lit, trigger, requestedMode) {
    const token = ++generation;
    const isMap = !!graphData && view === "map";
    const incoming = isMap ? atlas : catalog;
    const outgoing = isMap ? catalog : atlas;
    const animate = trigger && incoming.animate && !reduceMotion.matches && document.documentElement.dataset.motion !== "off";
    // 快速反向时从屏幕上正在呈现的位置接手。正常切换无需读取合成样式。
    const start = animations.map(a => {
      const { opacity, transform } = getComputedStyle(a.effect.target);
      return { opacity, transform };
    });
    animations.forEach(a => a.cancel());
    animations = [];
    closePanel();
    if (isMap && !catalog.hidden && !catalog.inert) {
      state.catalogY = catalog.scrollTop;
      window.__labScrollTo(catalog.scrollTop, { container: catalog }); // 取消未完成的章节跳转。
    }
    root.dataset.courseView = isMap ? "map" : "catalog";
    if (isMap) document.body.dataset.cpAtlas = "1";
    else delete document.body.dataset.cpAtlas;
    placeHead(isMap);
    outgoing.inert = true;
    incoming.hidden = incoming.inert = false;
    outgoing.classList.remove("is-on");
    incoming.classList.add("is-on");
    const mounted = !!map;
    if (isMap && !map) {
      if (requestedMode) state.layoutMode = requestedMode;
      mount(lit);
    } else if (map) {
      map.pause(!isMap);
      if (isMap && requestedMode && window.__learnSkillMap?.mode !== requestedMode) {
        map.setLayoutMode(requestedMode);
      }
    }
    syncViewSwitch(requestedMode || (isMap ? window.__learnSkillMap?.mode : null), !!animate);
    measureHead();
    if (lit) {
      state.activeId = lit;
      if (mounted) map.focusNode(lit, false);
      try { sessionStorage.removeItem(litKey); } catch {}
    }
    // 先定位再淡入，避免目录显示第一章后才突然跳回阅读处。
    const restoreY = !isMap && Number.isFinite(state.catalogY) ? state.catalogY : null;
    if (restoreY !== null) catalog.scrollTop = restoreY;
    syncTopbarShadow();
    function finish() {
      if (token !== generation) return;
      animations.forEach(a => a.cancel());
      animations = [];
      outgoing.hidden = true;
      // 动画中若已转往其他控件，不能把焦点抢回来。
      if (trigger && (document.activeElement === trigger || document.activeElement === document.body)) {
        const box = !isMap && catalogFocus?.getBoundingClientRect();
        const cRect = catalog.getBoundingClientRect();
        const topBound = narrowCatalog.matches ? cRect.top : head.getBoundingClientRect().bottom;
        const visible = box && box.top >= topBound && box.bottom <= cRect.bottom;
        (visible ? catalogFocus : trigger).focus({ preventScroll: true });
      }
      markChapter();
    }
    if (!animate) return finish();
    const shown = { opacity: 1, transform: "none" };
    const away = { opacity: 0, transform: isMap ? "scale(.985)" : "scale(.982)" };
    const down = { opacity: 0, transform: "translateY(10px)" };
    const timing = { duration: 220, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" };
    animations = [
      atlas.animate([start[0] || (isMap ? away : shown), isMap ? shown : away], timing),
      catalog.animate([start[1] || (isMap ? shown : down), isMap ? down : shown], timing),
    ];
    Promise.all(animations.map(a => a.finished)).then(finish, finish);
  }
  function finishIfReduced() {
    if (reduceMotion.matches || document.documentElement.dataset.motion === "off") {
      animations.forEach(a => a.finish());
    }
  }
  reduceMotion.addEventListener("change", finishIfReduced);
  new MutationObserver(finishIfReduced).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-motion"],
  });
  function restore() {
    let lit;
    try {
      const saved = JSON.parse(sessionStorage.getItem(stateKey));
      if (saved && typeof saved === "object") state = saved;
      lit = sessionStorage.getItem(litKey);
    } catch {}
    placeViewSwitch();
    resume();
    refresh();
    const node = lit && graphData?.nodes.find(n => n.id === lit || n.nodeId === lit || n.storageKey === lit);
    const index = links.findIndex(a => a.hash === location.hash);
    const view = index >= 0 ? "catalog" : state.view || (mobile.matches ? "catalog" : "map");
    showView(node ? "map" : view, node?.id);
    if (!node && index >= 0) jump(index, true);
  }

  viewSwitch?.addEventListener("click", event => {
    const button = event.target.closest("button[data-cp-view]");
    if (!button || button.hidden || button.classList.contains("is-on")) return;
    const target = button.dataset.cpView;
    if (links.some(a => a.hash === location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
    if (target === "catalog") {
      state.view = "catalog";
      showView("catalog", null, button);
      save();
      return;
    }
    const wasMap = root.dataset.courseView === "map";
    state.view = "map";
    state.layoutMode = target;
    if (wasMap && map) {
      map.setLayoutMode(target);
      syncViewSwitch(target, true);
      save();
    } else {
      if (!map) store.saveCourseOverlay(COURSE.id, { layoutMode: target });
      showView("map", null, button, target);
      save();
    }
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
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
  window.addEventListener("pageshow", event => {
    if (event.persisted) { restore(); syncOverlay(); }
  });
  function openLinkedPlugins() {
    if (!["#r-pl-list", "#plugins"].includes(location.hash)) return;
    openPanel(pluginsButton);
    // 消费一次性入口，避免浏览器原生锚点滚动抢走面板焦点。
    history.replaceState(history.state, "", location.pathname + location.search);
  }
  restore();
  openLinkedPlugins();
  window.addEventListener("hashchange", () => {
    const index = links.findIndex(a => a.hash === location.hash);
    if (index < 0) return openLinkedPlugins();
    showView("catalog");
    jump(index, true);
  });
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
    <button type="button" class="cp-back" id="cp-back">← 更多工具</button>
    <div class="cp-row"><div><h2 id="cp-pl-heading">本课插件开关</h2><small>配备 ${count}/${PLUGINS_REGISTRY.length}，仅影响本课程</small></div>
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
    const no = ch.title.match(/^第\s*\d+\s*[周章步]/)?.[0] || ch.id;
    const title = ch.title.replace(/^第\s*\d+\s*[周章步]\s*/, "");
    index.push(`<a class="cp-index" href="#${esc(anchor)}" aria-label="${esc(ch.title)}">
      ${esc(no)}<small>${ch.sections.length ? "0/" + ch.sections.length : "尚待沉淀"}</small><span>${esc(title)}</span></a>`);
    const cards = ch.sections.map(s => {
      const rel = ch.id + "/" + s.id;
      const id = course.id + "/" + rel;
      const node = nodes.get(id);
      const scope = (node?.examScope || []).map(key =>
        ({ midterm: "期中", final: "期末" })[key] || scopes.get(key) || key);
      return `<div class="cp-card"><a class="cp-entry" href="${esc(rel)}/index.html" data-sec="${esc(s.id)}" data-lesson="${esc(id)}" data-published="${s.status === "published"}">
        <h3><span>§${esc(s.id)}</span>${esc(s.title)}</h3>
        <p>${esc(node?.summary || s.titleEn)}</p>
        <div class="cp-meta">
          <span class="cp-state"></span>
          ${node ? `<span>${node.blocks.length} 个概念块</span>` : ""}
          ${s.minutes ? `<span>约 ${esc(s.minutes)} 分钟</span>` : ""}
          ${node?.kind === "lab" ? '<span class="cp-chip">Lab</span>' : ""}
          ${scope.length ? `<span class="cp-chip">${esc(scope.join("、"))}</span>` : ""}
          ${targets.has(id) ? '<span class="cp-chip cp-bridge">跨课桥</span>' : ""}
        </div>
      </a>
      ${node ? `<button type="button" class="cp-relearn" data-reset-lesson="${esc(id)}" hidden>重学本节</button>` : ""}
      </div>`;
    });
    for (const ex of exams.filter(ex => ex.afterChapter === ch.id)) {
      cards.push(`<a class="l-exam-row" href="${esc(ex.file)}">${IC("zap")} ${esc(ex.shortTitle)}</a>`);
    }
    sections.push(`<section class="cp-chapter" id="${esc(anchor)}">
      <h2><span>${esc(no)}</span>${esc(title)}</h2>${cards.length ? cards.join("\n") : "<p>尚待沉淀</p>"}
    </section>`);
  }
  return `<div class="cp-catalog" id="pane-ledger" tabindex="-1" hidden>
    <div class="cp-catalog-in">
      <div class="cp-index-rail">
        <nav class="vmap-jumps" aria-label="章节索引" data-drag-scroll data-scroll-fade data-slide-group data-slide-clip>${index.join("\n")}</nav>
      </div>
      <div class="cp-flow" id="ledger-groups">${sections.join("\n")}</div>
    </div>
  </div>`;
}

function formatCourseTitle(title) {
  return String(title ?? "").split(/\s*·\s*/).map(esc).join('<span class="cp-title-sep" aria-hidden="true">/</span>');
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
  const nodes = (graphData?.nodes || []).map(({ id, nodeId, storageKey, blocks, evidence }) => ({
    id, nodeId, storageKey, blocks: blocks.map(({ id, blockIndices }) => ({ id, blockIndices })), evidence,
  }));
  progressNodes.set(course, nodes);
  progressNodes.set(courseCap, nodes);
  const mapBridges = courseBridges.map(bridge => {
    const target = allCourses?.find(c => c.id === bridge.targetCourseId);
    const targetCourseTitle = target ? [target.code, target.title].filter(Boolean).join(" ") : bridge.targetCourseTitle;
    return { ...bridge, targetCourseTitle };
  });
  const weekGroups = graphData?.layouts?.week?.groups || [];
  const isStages = weekGroups.length > 0 && weekGroups.every(g => /^stage\d+-/.test(g.id));
  const mapUnit = isStages ? "环节" : weekGroups.length > 0 && weekGroups.every(g => g.id.startsWith("ch")) ? "章节" : "周次";
  const topbarViewSwitch = `<div class="cp-topbar-slot" id="cp-topbar-slot">
      <div class="cp-view-switch" id="cp-view-switch" role="group" data-slide-group data-slide-clip aria-label="课程视图"${graphData ? "" : " hidden"}>
        <button type="button" class="sm-mode" data-cp-view="week" data-mode="week" data-am="atlas" aria-label="${mapUnit}流图" aria-controls="pane-atlas" aria-pressed="false"${graphData ? "" : " hidden"}>${mapUnit}<span class="cp-long">流图</span></button>
        <button type="button" class="sm-mode" data-cp-view="tree" data-mode="tree" aria-label="知识树" aria-controls="pane-atlas" aria-pressed="false"${graphData ? "" : " hidden"}>知识树</button>
        <button type="button" data-cp-view="catalog" data-am="compact" aria-label="章节目录" aria-controls="pane-ledger" aria-pressed="false"><span class="cp-long">章节</span>目录</button>
      </div>
    </div>`;
  const isPrivateCourse = course.visibility === "local_private";
  const privateCourseCss = isPrivateCourse
    ? `.cp-private-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;border:1px solid color-mix(in srgb,var(--accent) 34%,var(--hair));background:var(--tint);color:var(--hud-ink);font:700 11px/1.3 var(--sans);white-space:nowrap}`
    : "";
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(course.title)} 课程主页 Learn</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${SKILL_MAP_CSS}${COURSE_PAGE_CSS}${privateCourseCss}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, homeLabel: "← 学习空间", middle: topbarViewSwitch })}
<main class="cp-wrap" id="main-content">
  <header class="cp-head">
    <div class="cp-title">
      <div class="cp-line">
        <b>${esc(code)}</b>
        <span class="cp-prog-inline" id="cp-progress" aria-live="polite"></span>${isPrivateCourse ? '<span class="cp-private-badge">仅本地可见</span>' : ""}
      </div>
      <div class="cp-title-body">
        <h1 style="view-transition-name:vt-ct-${String(course.id).replace(/[^a-zA-Z0-9_-]/g, "-")}">${formatCourseTitle(course.title)}</h1>
        <div class="cp-controls"><a class="ah-resume-card" id="cp-resume" hidden></a></div>
      </div>
    </div>
    <div class="cp-dock">
      <button type="button" class="cp-trigger" id="cp-more" aria-label="更多工具" aria-controls="cp-tools" aria-expanded="false">更多<span class="cp-long">工具</span></button>
      <nav class="cp-panel cp-menu cp-links" id="cp-tools" aria-label="课程工具" hidden tabindex="-1">
        ${glossaryMeta ? `<a href="${esc(glossaryMeta.file)}">${IC("book")}双语术语词典</a>` : ""}
        <a href="${REL}review.html?course=${esc(course.id)}">${IC("target")}分课复盘<small id="cp-rev-badge"></small></a>
        <div id="cp-exams">${exams.map(e => `<a href="${esc(e.file)}">${IC("zap")}${esc(e.shortTitle)}</a>`).join("")}</div>
        <button type="button" aria-expanded="false" aria-controls="cp-plugins">${IC("puzzle")}本课插件<small id="r-pl-cnt"></small> →</button>
      </nav>
      ${pluginPanel(courseCap)}
    </div>
  </header>
  <div id="pane-atlas" hidden>
    <div id="skill-map-host"></div>
    <button type="button" class="cp-trigger" id="cp-filter-btn" aria-controls="cp-filter" aria-expanded="false">筛选</button>
    <section class="cp-panel" id="cp-filter" aria-label="筛选与画布操作" tabindex="-1" hidden>
      <nav class="cp-tree-exams" aria-label="考前冲刺">${(graphData?.exams || []).map(e =>
        `<a href="${esc(e.href)}">${IC("zap")}${esc(e.title)}</a>`).join("")}</nav>
    </section>
  </div>
  ${renderCatalog(course, graphData, exams, courseBridges)}
</main>
${siteSearchMount(REL)}
${probesHtml}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${NODE_MASTERY_JS}</script>
<script>${SKILL_MAP_JS}</script>
<script>(${installCoursePage.toString()})(${json({ id: course.id })}, ${json(graphData)}, ${json(mapBridges)});</script>
</body></html>`.replace(/^[ \t]+$/gm, "");
}
