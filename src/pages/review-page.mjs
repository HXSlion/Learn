/* ============================================================
   Learn · 双轨复盘台（review.html · v0.2.4）
   架构铁律：
     - 全量复用 motion.mjs 物理底座（data-press / data-slide-group / .smooth-fold / __labFlip / lab-swap-in）
     - 草稿纸走 scratchpad.mjs 单一事实来源 window.__learnMountScratch，绝不复制 DOM
     - 局部交互（折展解析、切文字/草稿纸、翻面、打错因、生成变式）全部原地非破坏切换，零画布清空
     - 文案极简：删去重复统计、说教小字与 0 题诊断废话，保留空态引导与排程反馈
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { ERROR_TAGS } from "../core/archetypes.mjs";
import { FILTER_SHEET, installFilterSheet, siteTopbar, SITE_FAVICON } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { AI_CLIENT_RUNTIME_JS } from "../core/ai-client.mjs";
import { SCRATCHPAD_CSS, SCRATCHPAD_JS } from "../plugins/scratchpad.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";

const REVIEW_CSS = `
.rv-wrap{max-width:1120px;margin:0 auto;padding:28px 24px 88px}
.rv-head{
  display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:18px;padding-bottom:16px;border-bottom:2px dashed var(--line-hair);
}
.rv-head-l h1{margin:0 0 6px;font:800 clamp(24px,3.2vw,34px)/1.18 var(--round);color:var(--ink)}
.rv-head-l p{margin:0;font-size:14px;line-height:1.65;color:var(--ink2);max-width:46em}
.rv-head-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.rv-kpis{
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px;
}
.rv-kpi{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:3px 3px 0 var(--line);padding:13px 16px;display:flex;flex-direction:column;gap:4px;
}
.rv-kpi small{font:800 12px var(--sans);color:var(--ink2)}
.rv-kpi b{font:800 26px/1.15 var(--round);color:var(--ink);font-variant-numeric:tabular-nums}
.rv-kpi-sub{font:700 11.5px/1.35 var(--sans);color:var(--accent-ink,var(--accent))}
.rv-kpi-sub:empty{display:none}
.rv-kpi.is-due b{color:var(--primary)}
.rv-kpi.is-pit b{color:var(--xa-mark)}
.rv-kpi.is-ok b{color:var(--accent)}

.rv-bar{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:var(--shadow);padding:10px 14px;margin-bottom:14px;
}
.rv-seg{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface-2);--thumb-bg:var(--accent);--thumb-r:8px;flex-wrap:wrap;
}
.rv-seg.is-sm{
  border-width:1.5px;border-radius:10px;background:var(--lab-surface);--thumb-r:7px;
}
.xa-night .rv-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.rv-seg button{
  border:0;border-radius:8px;background:transparent;color:var(--ink2);
  font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;white-space:nowrap;
  -webkit-user-select:none;user-select:none;
  transition:color var(--dur-fast) var(--ease-out);
}
.rv-seg.is-sm button{font-size:12px;padding:5px 10px;min-height:28px;border-radius:7px}
.rv-seg button:hover{color:var(--ink)}
.rv-seg button.is-on{color:var(--on-accent)}

.rv-rand-pill{
  display:none;align-items:center;gap:8px;
  padding:4px 10px 4px 12px;border:1.5px solid var(--accent);border-radius:999px;
  background:var(--accent-soft);color:var(--accent-deep);font:800 12px var(--sans);
}
.xa-night .rv-rand-pill{background:var(--night-pill-bg,var(--accent-deep));color:var(--on-accent)}
.rv-rand-pill.is-show{display:inline-flex;animation:lab-pop-in 220ms var(--ease-out) both}
.rv-rand-exit{
  border:0;background:transparent;color:inherit;font:800 11.5px var(--sans);
  cursor:pointer;padding:2px 6px;border-radius:999px;opacity:.85;
}
.rv-rand-exit:hover{opacity:1;text-decoration:underline}

.rv-filters{
  display:flex;flex-direction:column;gap:9px;margin-bottom:16px;
  padding:12px 15px;border:1.5px dashed var(--lab-border-soft);border-radius:15px;
  background:var(--lab-surface-2);
}
.rv-frow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rv-flbl{font:800 12px var(--sans);color:var(--ink2);white-space:nowrap}
.rv-chip{
  display:inline-flex;align-items:center;gap:5px;
  padding:5px 11px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 12px/1.15 var(--sans);
  cursor:pointer;-webkit-user-select:none;user-select:none;
}
.rv-chip:hover{background:var(--primary-bg);color:var(--ink);transform:translateY(-1px)}
.rv-pane{display:none}
.rv-pane.is-on{display:block;animation:lab-swap-in 240ms var(--ease-fold) both}

/* ── 考点技能预警带（无边框内轨横滑 + 双向羽化 + 硬阴影留白） ── */
.rv-skill-bar{
  display:flex;align-items:center;gap:8px;margin-bottom:14px;
}
.rv-skill-track{
  display:flex;align-items:center;gap:7px;flex:1;min-width:0;
  overflow-x:auto;scrollbar-width:none;padding:6px 8px 7px 6px;margin:-3px 0 -1px -4px;
}
.rv-skill-track::-webkit-scrollbar{display:none}
.rv-sk-pill{
  display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;padding:5px 10px;
  border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface);
  color:var(--ink);font:800 12px var(--sans);cursor:pointer;white-space:nowrap;
  -webkit-user-select:none;user-select:none;
}
.rv-sk-pill:hover{background:var(--primary-bg);transform:translateY(-1px)}
.rv-sk-pill.is-repeat{border-color:var(--xa-mark);background:var(--primary-bg)}
.rv-sk-pill em{font-style:normal;font:800 11px ui-monospace,monospace;opacity:.85}

/* ── 1. 考点重测台 ── */
.rv-stage{
  max-width:820px;margin:0 auto;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:20px;
  box-shadow:5px 5px 0 var(--line);padding:20px 24px;
}
.rv-card-top{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding-bottom:12px;margin-bottom:14px;border-bottom:1.5px dashed var(--lab-border-soft);
}
.rv-card-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.rv-badge{
  font:800 11.5px/1 var(--sans);padding:4px 9px;border-radius:999px;
  border:1.5px solid var(--line);background:var(--lab-surface-2);color:var(--ink);
  transition:background var(--dur-fast),border-color var(--dur-fast),color var(--dur-fast);
}
.rv-badge.is-pit{background:var(--primary-bg);border-color:var(--xa-mark);color:var(--xa-mark)}
.rv-badge.is-due{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-deep)}
.xa-night .rv-badge.is-due{background:var(--night-pill-bg,var(--accent-deep));color:var(--on-accent)}
.rv-src-link{transition:opacity var(--dur-fast) var(--ease-out)}
.rv-src-link.is-hide{opacity:0;pointer-events:none;visibility:hidden}
.rv-q{font-size:1.06em;line-height:2.1;color:var(--ink);margin-bottom:14px}

.rv-work-area{
  margin-bottom:14px;padding:11px 13px;border:1.5px dashed var(--lab-border-soft);
  border-radius:14px;background:var(--lab-surface-2);
}
.rv-work-hd{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  margin-bottom:6px;
}
.rv-work-hd label{margin:0;font:800 12px var(--sans);color:var(--ink2)}
.rv-work-sw{
  display:inline-flex;padding:2px;gap:2px;border:1.5px solid var(--line);border-radius:9px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:6px;
}
.xa-night .rv-work-sw{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.rv-work-sw button{
  display:inline-flex;align-items:center;gap:4px;
  border:0;border-radius:6px;background:transparent;color:var(--ink2);
  font:800 11.5px/1.2 var(--sans);padding:4px 9px;cursor:pointer;white-space:nowrap;
  -webkit-user-select:none;user-select:none;
  transition:color var(--dur-fast) var(--ease-out);
}
.rv-work-sw button:hover{color:var(--ink)}
.rv-work-sw button.is-on{color:var(--on-accent)}
.rv-wfold{margin-top:0}
.rv-wfold.is-open{margin-top:4px}
.rv-work-area textarea{
  width:100%;box-sizing:border-box;min-height:66px;resize:vertical;display:block;
  padding:8px 10px;border:1.5px solid var(--line);border-radius:9px;
  background:var(--bg);color:var(--ink);font:600 13.5px/1.6 var(--sans);
}
.rv-work-area textarea:focus{outline:none;border-color:var(--accent)}

.rv-act-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rv-fold{margin-top:0}
.rv-fold.is-open{margin-top:14px}
.rv-ans-box{
  border:2px dashed var(--lab-border-soft);border-radius:14px;
  background:var(--lab-surface-2);padding:14px 16px;
  font-size:.96em;line-height:2;color:var(--ink);
}
.rv-source-bar{
  margin-top:10px;padding-top:8px;border-top:1px dashed var(--lab-border-soft);
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  font:700 12px var(--sans);color:var(--ink2);
}
.rv-variant-box{
  padding:14px 16px;border:2px solid var(--accent);border-radius:14px;
  background:var(--bg);font-size:.95em;line-height:1.85;color:var(--ink);
}
.rv-variant-box h2,.rv-variant-box h4{margin:0 0 8px;display:flex;align-items:center;gap:6px;font:800 13.5px var(--round);color:var(--accent)}

.rv-diag-strip{
  display:flex;flex-direction:column;gap:9px;margin-top:14px;
  padding-top:12px;border-top:1.5px dashed var(--lab-border-soft);
}
.rv-tags-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.rv-tbtn{
  padding:4px 10px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink2);font:800 11.5px var(--sans);cursor:pointer;
  -webkit-user-select:none;user-select:none;
}
.rv-tbtn:hover{background:var(--primary-bg);color:var(--ink);transform:translateY(-1px)}

.rv-takeaway-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.rv-takeaway-row input{
  flex:1;min-width:200px;padding:7px 11px;border:1.5px solid var(--line);border-radius:9px;
  background:var(--bg);color:var(--ink);font:600 13px var(--sans);
}
.rv-takeaway-row input:focus{outline:none;border-color:var(--accent)}

.rv-grade-row{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px;
}
.rv-gbtn{
  display:flex;flex-direction:column;align-items:center;gap:3px;
  padding:11px 10px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface-2);color:var(--ink);cursor:pointer;
  box-shadow:2px 2px 0 var(--line);-webkit-user-select:none;user-select:none;
}
.rv-gbtn:hover{transform:translateY(-2px);background:var(--primary-bg);box-shadow:3px 4px 0 var(--line)}
.rv-gbtn b{font:800 13.5px var(--round)}
.rv-gbtn small{font:700 11px var(--sans);color:var(--ink2);text-align:center}
.rv-gbtn.g-pit{border-color:var(--xa-mark)}
.rv-gbtn.g-ok{background:var(--accent);color:var(--on-accent)}
.rv-gbtn.g-ok:hover{background:var(--accent-deep);color:var(--on-accent)}
.rv-gbtn.g-ok small{color:var(--on-accent);opacity:.88}
.xa-night .rv-gbtn.g-ok{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}

.rv-empty{
  text-align:center;padding:34px 20px;border:2px dashed var(--lab-border-soft);
  border-radius:18px;background:var(--lab-surface);
}
.rv-empty h2,.rv-empty h3{margin:0 0 8px;font:800 18px var(--round);color:var(--ink)}
.rv-empty p{margin:0 auto 16px;max-width:460px;font-size:13.5px;line-height:1.7;color:var(--ink2)}

/* ── 2. 错因诊断与微教训清单 ── */
.rv-diag-grid{display:grid;grid-template-columns:300px minmax(0,1fr);gap:18px;align-items:start}
.rv-diag-box{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:var(--shadow);padding:16px 18px;display:flex;flex-direction:column;gap:12px;
}
.rv-diag-box h2,.rv-diag-box h3{margin:0;font:800 15px var(--round);color:var(--ink)}
.rv-dbar-row{display:flex;flex-direction:column;gap:5px}
.rv-dbar-top{display:flex;justify-content:space-between;font:700 12.5px var(--sans);color:var(--ink)}
.rv-dbar-top b{font-family:ui-monospace,monospace;color:var(--xa-mark)}
.rv-dbar-track{height:8px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);overflow:hidden}
.rv-dbar-track i{
  display:block;height:100%;background:var(--xa-mark);border-radius:999px;
  transition:width var(--dur-spring) var(--ease-spring);
}
.rv-diag-tip{
  margin-top:4px;padding:9px 11px;border-radius:10px;
  background:var(--primary-bg);border:1.5px dashed var(--lab-border-soft);
  font:700 12px/1.6 var(--sans);color:var(--ink);
}

.rv-list{display:flex;flex-direction:column;gap:10px}
.rv-item{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:15px;
  padding:14px 16px;box-shadow:2px 2px 0 var(--line);
}
.rv-item.st-pit{border-color:var(--xa-mark)}
.rv-item.st-ok{border-color:var(--accent)}
.rv-item-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.rv-item-q{font-size:.96em;line-height:1.9;color:var(--ink)}
.rv-item-rule{
  margin-top:8px;padding:7px 11px;border-radius:9px;
  background:var(--primary-bg);border:1.5px solid var(--lab-border-soft);
  font:700 12.5px/1.55 var(--sans);color:var(--ink);
}
.rv-item-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px;font:700 12px var(--sans);color:var(--ink2)}

/* ── 3. A4 错题急救单 ── */
.rv-a4-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.rv-a4-sheet{
  background:#fff;color:#111;border:2px solid var(--line);border-radius:14px;
  box-shadow:var(--shadow);padding:22px 24px;
}
.rv-a4-hd{
  display:flex;justify-content:space-between;align-items:baseline;gap:12px;
  padding-bottom:10px;margin-bottom:14px;border-bottom:2px solid #1D1B3A;
}
.rv-a4-hd h2{margin:0;font:800 19px var(--round);color:#1D1B3A}
.rv-a4-hd span{font:700 12px var(--sans);color:#555}
.rv-a4-cols{column-count:2;column-gap:20px}
.rv-a4-card{
  break-inside:avoid;border:1.5px solid #2C2A4A;border-radius:10px;
  padding:10px 12px;margin-bottom:12px;background:#fff;color:#111;font-size:12.5px;line-height:1.7;
}
.rv-a4-card .a4-m{font:800 11px var(--sans);color:#555;margin-bottom:4px;display:flex;justify-content:space-between;gap:6px}
.rv-a4-card .a4-rule{
  margin:5px 0 6px;padding:4px 8px;border:1px solid #1D1B3A;border-radius:6px;
  background:#f7f7f7;font:700 11.5px/1.5 var(--sans);color:#111;
}
.rv-a4-card .a4-a{margin-top:6px;padding-top:5px;border-top:1px dashed #bbb;color:#222}
.rv-a4-sheet pre{background:#F5F2EC!important;color:#1A1714!important;border-color:#CFC9BD!important}
.rv-a4-sheet code{background:#EFECE4!important;color:#1A1714!important;border-color:#CFC9BD!important}
.rv-a4-sheet pre code{background:transparent!important;border:0!important;padding:0!important}

/* ── 4. 术语与定理快闪（独立记忆轨 FSRS） ── */
.rv-wrap [hidden]{display:none!important}
.mem-toolbar,.mem-vault-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 0}
.mem-toolbar{color:var(--ink2);font:700 13px var(--sans);margin-bottom:6px}
.mem-toolbar select{background:var(--lab-surface);color:var(--ink);font:inherit;padding:6px;border:1px solid var(--lab-border-soft);border-radius:8px}
.mem-vault-row{border-bottom:1px solid var(--lab-border-soft);font:600 15px/1.65 var(--sans)}
.mem-vault-row>div{min-width:0;max-width:100%;overflow-wrap:anywhere}
.mem-vault-row small{color:var(--ink2)}
.mem-stage{
  max-width:740px;margin:0 auto;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:20px;
  box-shadow:5px 5px 0 var(--line);padding:24px 26px;
}
.mem-front-title{font:800 22px/1.38 var(--round);color:var(--ink);margin:8px 0 18px}
.mem-back{
  padding:16px 18px;border:2px dashed var(--accent);border-radius:14px;
  background:var(--lab-surface-2);
}
.mem-back-warn{
  margin-top:10px;padding:8px 11px;border-radius:9px;background:var(--primary-bg);
  font:700 13px/1.6 var(--sans);color:var(--ink);
}
@keyframes rv-card-out-right{
  to{opacity:0;transform:translate3d(44px,-4px,0) rotate(1.4deg) scale(.97)}
}
@keyframes rv-card-out-left{
  to{opacity:0;transform:translate3d(-44px,-4px,0) rotate(-1.4deg) scale(.97)}
}
@keyframes rv-card-enter{
  from{opacity:0;transform:translate3d(28px,6px,0) scale(.975)}
  to{opacity:1;transform:translate3d(0,0,0) scale(1)}
}
.rv-card-exit-right{animation:rv-card-out-right 185ms var(--ease-out) forwards;pointer-events:none}
.rv-card-exit-left{animation:rv-card-out-left 185ms var(--ease-out) forwards;pointer-events:none}
.rv-card-enter{animation:rv-card-enter 290ms var(--ease-fold) both}

@media (max-width:860px){
  .rv-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .rv-diag-grid{grid-template-columns:minmax(0,1fr)}
  .rv-a4-cols{column-count:1}
}
#rv-mem-total{display:inline-block;font-size:12px;margin-left:4px}
@media screen and (max-width:1023px){
  .rv-head{align-items:center;margin-bottom:10px;gap:6px;padding:0;border:0}
  .rv-head h1{font-size:22px;margin:0}
  .rv-head p,.rv-head-acts a{display:none}
  .rv-head .lab-btn{min-height:40px}
  .rv-kpis{gap:4px 12px;margin-bottom:10px;padding-block:7px;border-block:1px solid var(--lab-border-soft)}
  body.xa .rv-wrap :is(.rv-kpi,.rv-bar,.rv-filters){
    background:none;padding:0;border:0;box-shadow:none;border-radius:0;
  }
  .rv-wrap .rv-kpi{display:flex;flex-direction:row;align-items:baseline;gap:4px;flex-wrap:wrap}
  .rv-wrap .rv-kpi b{font-size:17px;color:var(--ink)}
  .rv-kpi-sub{font-size:12px}
  .rv-seg.is-sm{max-width:100%;gap:4px;padding:4px}
  .rv-seg.is-sm button,.rv-chip{min-height:40px;padding:6px 10px;font-size:12px;white-space:normal}
  #rv-mode-seg{display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;width:100%;border-radius:99px;--thumb-r:99px}
  #rv-mode-seg button{flex:none;min-height:40px;padding:7px 12px;font-size:13px;border-radius:99px}
  .rv-wrap .rv-bar{margin-bottom:6px}
  .rv-wrap .filter-trigger{width:100%;margin-bottom:12px}
  .rv-frow{flex-direction:column;align-items:start}
  .rv-wrap .rv-filters{gap:16px;margin-bottom:0}
}
@media (max-width:560px){
  .rv-wrap{padding:16px 14px 72px}
  .rv-stage,.mem-stage{padding:16px 14px}
  .rv-grade-row{grid-template-columns:1fr}
}
@media print{
  .site-bar,.rv-head,.rv-kpis,.rv-bar,.rv-filters,.rv-a4-bar,#rv-pane-queue,#rv-pane-list,#rv-pane-memory{display:none!important}
  #rv-pane-a4{display:block!important}
  .rv-wrap{max-width:none;padding:0;margin:0}
  .rv-a4-sheet{border:0;box-shadow:none;padding:0;border-radius:0}
  .rv-a4-cols{column-count:2!important;column-gap:16px}
}
`;

export function buildReviewPage({ courses, practiceBank, memoryBank, katexCss, baseCss, docOverflowScript, hasPrivateCourses = false }) {
  const courseList = courses.map((c) => ({
    id: c.id,
    code: String(c.code || c.id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2"),
    title: c.title,
    ...(c.visibility === "local_private" ? { isPrivate: true } : {}),
  }));
  const privateReviewCss = hasPrivateCourses
    ? `.rv-private-badge{display:inline-flex;align-items:center;margin-left:5px;padding:1px 7px;border-radius:999px;border:1px solid color-mix(in srgb,var(--accent) 34%,var(--line-hair));background:color-mix(in srgb,var(--accent) 11%,var(--lab-surface));color:var(--accent-ink,var(--accent));font:700 11px/1.3 var(--sans);white-space:nowrap}
.rv-seg button.is-on .rv-private-badge{background:color-mix(in srgb,var(--on-accent) 16%,transparent);border-color:color-mix(in srgb,var(--on-accent) 42%,transparent);color:var(--on-accent)}`
    : "";
  const privateReviewBadge = hasPrivateCourses ? '<span class="rv-private-badge">仅本地可见</span>' : "";

  const body = `<main class="rv-wrap" id="main-content">
  <header class="rv-head">
    <div class="rv-head-l">
      <h1>复盘台</h1>
      <p>错题按考点变式重测，公式与定理独立做间隔快闪。</p>
    </div>
    <div class="rv-head-acts">
      <button type="button" class="lab-btn" id="rv-random-5">随机抽取 5 题</button>
      <button type="button" class="lab-btn is-ghost" data-href="index.html">← 返回首页</button>
    </div>
  </header>

  <section class="rv-kpis" aria-label="双轨复盘概览">
    <div class="rv-kpi is-due"><small>待重测错题</small><b id="kpi-due">0</b></div>
    <div class="rv-kpi is-pit"><small>重复出错考点</small><b id="kpi-repeat">0</b></div>
    <div class="rv-kpi is-ok"><small>已独立做通</small><b id="kpi-ok">0</b></div>
    <div class="rv-kpi"><small>到期快闪</small><b id="kpi-mem">0</b><span class="rv-kpi-sub" id="kpi-mem-sub"></span></div>
  </section>

  <div class="rv-bar">
    <div class="rv-seg" id="rv-mode-seg" data-drag-scroll data-scroll-fade data-slide-group data-slide-clip role="tablist" aria-label="切换复盘轨道">
      <button type="button" class="is-on" data-rv-mode="queue">考点重测台</button>
      <button type="button" data-rv-mode="list">错因与微教训</button>
      <button type="button" data-rv-mode="a4">A4 错题急救单</button>
      <button type="button" data-rv-mode="memory">快闪 <span id="rv-mem-total">到期 0　新卡 0</span></button>
    </div>
    <div class="rv-rand-pill" id="rv-rand-pill">
      <span id="rv-rand-txt"></span>
      <button type="button" class="rv-rand-exit" id="rv-rand-exit">退出</button>
    </div>
  </div>

  ${FILTER_SHEET}
  <div class="rv-filters" data-filters>
    <div class="rv-frow" id="rv-course-filters">
      <span class="rv-flbl">课程</span>
      <div class="rv-seg is-sm" id="rv-course-seg" data-slide-group data-slide-clip role="group" aria-label="按课程筛选">
        <button type="button" class="is-on" data-rv-course="all">全部课程</button>
        ${courseList.map((c) => `<button type="button" data-rv-course="${c.id}">${c.code} ${c.title}${c.isPrivate ? privateReviewBadge : ""}</button>`).join("")}
      </div>
      <button type="button" class="rv-chip is-on" id="rv-blind-toggle" data-press aria-pressed="true" data-tip="遮住章节标题，模拟考场独立判型" style="margin-left:auto">${IC("eyeOff")} 隐藏章节名</button>
    </div>
    <div class="rv-frow" id="rv-tag-filters">
      <span class="rv-flbl">根因</span>
      <div class="rv-seg is-sm" id="rv-tag-seg" data-slide-group data-slide-clip role="group" aria-label="按错因筛选">
        <button type="button" class="is-on" data-rv-tag="all">全部</button>
        ${ERROR_TAGS.map((tg) => `<button type="button" data-rv-tag="${tg.id}">${tg.label}</button>`).join("")}
      </div>
    </div>
  </div>

  <section class="rv-pane is-on" id="rv-pane-queue">
    <div id="rv-skill-host"></div>
    <div id="rv-stage-host"></div>
  </section>
  <section class="rv-pane" id="rv-pane-list"></section>
  <section class="rv-pane" id="rv-pane-a4"></section>
  <section class="rv-pane" id="rv-pane-memory">
    <div class="mem-toolbar">
      <div class="rv-seg is-sm" data-slide-group role="group" aria-label="快闪范围">
        <button type="button" data-mem-view="today" class="is-on">今日队列</button>
        <button type="button" data-mem-view="vault">全站词库 (<span id="mem-vault-count"></span>)</button>
      </div>
      <span id="mem-backlog"></span>
      <label>每日新卡 <select id="mem-limit"><option>10</option><option selected>15</option><option>25</option><option value="0">不限</option></select></label>
    </div>
    <div id="mem-content"></div>
  </section>
</main>`;

  const pageJs = `
(function(){
  var BANK=${JSON.stringify(practiceBank).replace(/</g, "\\u003c")};
  var MEM_BANK=${JSON.stringify(memoryBank).replace(/</g, "\\u003c")};
  var COURSES=${JSON.stringify(courseList)};
  var TAGS=${JSON.stringify(ERROR_TAGS)};
  var BANK_BY_KEY={};
  BANK.forEach(function(b){BANK_BY_KEY[b.key]=b;});
  var TAG_MAP={};
  TAGS.forEach(function(t){TAG_MAP[t.id]=t;});

  var mode="queue";
  var courseFilter="all";
  var tagFilter="all";
  var skillFilter="all";
  var blindMode=true;
  var randomPool=null;
  var curSlotKey=null;
  var siblingSwaps={};
  var ansOpen=false;
  var preferredWorkMode="text";
  try{if(localStorage.getItem("learn.review.workMode")==="pad") preferredWorkMode="pad";}catch(e){}
  var workDraft="";
  var variantState={key:"",loading:false,text:"",err:""};
  var renderedQueueKey="";
  var renderedMemKey="";
  var memKey=null;
  var memFlipped=false;
  var memDeferOrder={};
  var memDeferSeq=0;
  var queueDeferOrder={};
  var queueDeferSeq=0;
  var nextStageAnim="lab-swap-in";
  var nextMemAnim="lab-swap-in";

  function animateCardExit(cardEl, dir, done){
    var noMotion=(window.__labMotionMode && window.__labMotionMode()==="off") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches);
    if(!cardEl || noMotion){
      done();
      return;
    }
    cardEl.classList.remove("lab-swap-in","rv-card-enter");
    cardEl.classList.add(dir==="left"?"rv-card-exit-left":"rv-card-exit-right");
    setTimeout(done,185);
  }

  try{
    var sp=new URLSearchParams(location.search);
    var qc=sp.get("course");
    if(qc) courseFilter=qc;
  }catch(e){}

  function escHtml(s){
    return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  /* 兼容旧版 learn.drills.v1，自动将未入账盖章补录进统一账本 */
  function hydrateFromDrills(){
    if(!window.LearnStore || !window.LearnStore.getLedger) return;
    var drills={};
    try{drills=JSON.parse(localStorage.getItem("learn.drills.v1")||"{}")||{};}catch(e){}
    var ledger=window.LearnStore.getLedger();
    Object.keys(drills).forEach(function(lessonId){
      var secMap=drills[lessonId];
      if(!secMap || typeof secMap!=="object") return;
      Object.keys(secMap).forEach(function(drillId){
        var st=secMap[drillId];
        if(!st || st==="none") return;
        var k=lessonId+"::"+drillId;
        if(!ledger[k] && BANK_BY_KEY[k]){
          var b=BANK_BY_KEY[k];
          window.LearnStore.upsertLedger({
            key:k,courseId:b.courseId,courseTitle:b.courseTitle,lessonId:lessonId,
            drillId:drillId,secId:b.secId,secTitle:b.secTitle,skillId:b.skillId,skillTitle:b.skillTitle,
            href:b.href,kind:b.kind||"drill",qPlain:b.qPlain,state:st,errorTag:"",keepSchedule:true
          });
        }
      });
    });
  }

  function syncLegacyDrill(lessonId, drillId, st){
    if(!lessonId || !drillId) return;
    try{
      var all=JSON.parse(localStorage.getItem("learn.drills.v1")||"{}")||{};
      if(!all[lessonId]) all[lessonId]={};
      all[lessonId][drillId]=st;
      localStorage.setItem("learn.drills.v1",JSON.stringify(all));
    }catch(e){}
  }

  function getTrackedRecords(ignoreSkill){
    var map=(window.LearnStore&&window.LearnStore.getLedger)?window.LearnStore.getLedger():{};
    var out=[];
    Object.keys(map).forEach(function(k){
      var r=map[k];
      if(!r || !r.state || r.state==="none") return;
      if(courseFilter!=="all" && r.courseId!==courseFilter) return;
      if(tagFilter!=="all" && r.errorTag!==tagFilter) return;
      var merged=Object.assign({},BANK_BY_KEY[k]||{},r);
      if(!ignoreSkill && skillFilter!=="all" && merged.skillId!==skillFilter) return;
      out.push(merged);
    });
    return out;
  }

  function getWeakSkills(){
    var recs=getTrackedRecords(true).filter(function(r){
      return r.state!=="ok" || (Number(r.missCount||0)>=2 && Number(r.cleanStreak||0)<2);
    });
    var bySk={};
    recs.forEach(function(r){
      var sk=r.skillId||"general";
      if(!bySk[sk]) bySk[sk]={id:sk,title:r.skillTitle||sk,count:0,misses:0};
      bySk[sk].count++;
      bySk[sk].misses+=Math.max(1,Number(r.missCount||1));
    });
    return Object.keys(bySk).map(function(k){return bySk[k];}).sort(function(a,b){return b.misses-a.misses;});
  }

  function buildQueue(){
    if(Array.isArray(randomPool) && randomPool.length){
      return randomPool.map(function(k){
        var map=(window.LearnStore&&window.LearnStore.getLedger)?window.LearnStore.getLedger():{};
        return Object.assign({},BANK_BY_KEY[k]||{},map[k]||{key:k,state:"none",errorTag:""});
      });
    }
    var now=Date.now();
    var recs=getTrackedRecords(false).filter(function(r){
      return r.state==="pit" || r.state==="fuzzy" || (r.dueAt && r.dueAt<=now) || (Number(r.missCount||0)>=2 && Number(r.cleanStreak||0)<2);
    });
    recs.sort(function(a,b){
      var da=queueDeferOrder[a.key]||0;
      var db=queueDeferOrder[b.key]||0;
      if(da!==db) return da-db;
      var ra=Number(a.missCount||0)>=2?0:1;
      var rb=Number(b.missCount||0)>=2?0:1;
      if(ra!==rb) return ra-rb;
      var pa=a.state==="pit"?0:(a.state==="fuzzy"?1:2);
      var pb=b.state==="pit"?0:(b.state==="fuzzy"?1:2);
      if(pa!==pb) return pa-pb;
      return Number(a.dueAt||0)-Number(b.dueAt||0);
    });
    return recs;
  }

  var memoryView="today";
  function getMemoryBuckets(){
    const store=window.LearnStore, map=store.getMemoryMap(), nodes=store.getNodeMap();
    const prefs=store.getReviewPrefs(), date=store.reviewDate();
    const introduced=new Set(prefs.introducedByDate[date]||[]);
    let weak={};
    try{weak=JSON.parse(localStorage.getItem(store.KEYS.glossary))||{};}catch{}
    const now=Date.now(), due=[], unlockedNew=[], vault=[];
    let unlockedBacklog=0;
    const room=prefs.dailyNewLimit ? Math.max(0,prefs.dailyNewLimit-introduced.size) : Infinity;
    for(const card of MEM_BANK){
      const rec=map[card.key];
      if((card.legacyOnly && !rec) || (courseFilter!=="all" && card.courseId!==courseFilter)) continue;
      const marked=slug=>!!weak[card.courseId+"::"+slug];
      if(rec ? (!rec.dueAt || rec.dueAt<=now || rec.grade==="again") :
        (card.termSlug && (marked(card.termSlug) || card.relatedSlugs?.some(marked)))){
        due.push(card);
        continue;
      }
      // 浏览索引覆盖所有非到期卡。排队时只从中选出点亮节点下的未学卡。
      vault.push(card);
      const node=nodes[card.nodeKey];
      if(rec || introduced.has(card.key) || !node || node.deletedAt!=null || node.status==="unvisited") continue;
      if(unlockedNew.length<room) unlockedNew.push(card);
      else unlockedBacklog++;
    }
    const queue=due.concat(unlockedNew);
    queue.sort((a,b)=>(memDeferOrder[a.key]||0)-(memDeferOrder[b.key]||0));
    return {due,unlockedNew,unlockedBacklog,vault,queue,map,prefs,date};
  }

  function fmtDue(r){
    if(r.state==="pit") return "待立即重测";
    if(Number(r.missCount||0)>=2 && Number(r.cleanStreak||0)<2) return "惯犯考点，还需通过 1 次";
    if(!r.dueAt) return "待安排";
    var diff=r.dueAt-Date.now();
    if(diff<=0) return "已到期";
    return Math.ceil(diff/86400000)+" 天后复测";
  }

  function stateLabel(st){
    if(st==="pit") return "卡死/错解";
    if(st==="fuzzy") return "看提示/卡步";
    if(st==="ok") return "独立做通";
    return "摸底盲测";
  }

  function updateKPIs(){
    var st=window.LearnStore&&window.LearnStore.getLedgerStats
      ? window.LearnStore.getLedgerStats(courseFilter==="all"?"":courseFilter)
      : {total:0,dueNow:0,pit:0,fuzzy:0,ok:0,repeatSkills:0};
    var memInfo=getMemoryBuckets();
    document.getElementById("kpi-due").textContent=String(st.dueNow);
    document.getElementById("kpi-repeat").textContent=String(st.repeatSkills||0);
    document.getElementById("kpi-ok").textContent=String(st.ok);
    document.getElementById("kpi-mem").textContent=String(memInfo.due.length);
    var memSub=document.getElementById("kpi-mem-sub");
    if(memSub) memSub.textContent=memInfo.unlockedNew.length>0?("今日另有 "+memInfo.unlockedNew.length+" 张新卡可学"):"";
    document.getElementById("rv-mem-total").textContent="到期 "+memInfo.due.length+"　新卡 "+memInfo.unlockedNew.length;
    var rp=document.getElementById("rv-rand-pill");
    var rt=document.getElementById("rv-rand-txt");
    if(rp && rt){
      if(Array.isArray(randomPool) && randomPool.length){
        rt.textContent="盲抽摸底，剩 "+randomPool.length+" 题";
        rp.classList.add("is-show");
      }else{
        rp.classList.remove("is-show");
      }
    }
  }

  function findSiblingFor(item, excludeKey){
    if(!item || !item.skillId) return null;
    var sibs=BANK.filter(function(b){return b.skillId===item.skillId && b.key!==item.key && b.key!==excludeKey;});
    if(!sibs.length) sibs=BANK.filter(function(b){return b.skillId===item.skillId && b.key!==item.key;});
    if(!sibs.length) return null;
    var map=(window.LearnStore&&window.LearnStore.getLedger)?window.LearnStore.getLedger():{};
    var unseen=sibs.filter(function(b){return !map[b.key];});
    var pick=unseen.length?unseen:sibs;
    return pick[Math.floor(Math.random()*pick.length)];
  }

  function buildVariantPrompt(item){
    var tg=TAG_MAP[item.errorTag];
    return [
      "请为我出一道「同考点、换壳变形」的大学练习题，用于检验我是否真正掌握方法而非背原题数字：",
      "- 课程与考点：" + (item.courseTitle||"") + " " + (item.skillTitle||item.secTitle||""),
      "- 原题参考：" + (item.qPlain||""),
      tg ? ("- 我的易错根因：" + tg.label + "（请针对这个薄弱点设计适度陷阱或边界条件）") : "",
      item.takeaway ? ("- 我的历史教训：" + item.takeaway) : "",
      "输出要求：先只给新题干与 1 条方向提示，最后折叠/分段给出完整标准步骤与关键易错点。"
    ].filter(Boolean).join("\\n");
  }

  function renderSkillStrip(){
    var host=document.getElementById("rv-skill-host");
    if(!host) return;
    var skills=getWeakSkills();
    if(!skills.length){
      host.innerHTML="";
      return;
    }
    host.innerHTML='<div class="rv-skill-bar"><span class="rv-flbl">薄弱考点</span>'+
      '<div class="rv-skill-track" data-drag-scroll data-scroll-fade>'+
        '<button type="button" class="rv-sk-pill'+(skillFilter==="all"?" is-on":"")+'" data-press data-rv-skill="all">全部</button>'+
        skills.slice(0,10).map(function(sk,index){
          var rep=sk.misses>=2;
          return '<button type="button" class="rv-sk-pill'+(rep?" is-repeat":"")+(skillFilter===sk.id?" is-on":"")+'" data-press data-rv-skill="'+escHtml(sk.id)+'">'+
            (blindMode?"薄弱考点 "+(index+1)+"　"+sk.count+" 题":(rep?"! ":"")+escHtml(sk.title)+' <em>'+sk.count+'</em>')+
          '</button>';
        }).join("")+
      '</div></div>';
    var tr=host.querySelector(".rv-skill-track");
    if(tr && window.__labDragScroll) window.__labDragScroll(tr);
    if(window.__labSyncScrollFades) window.__labSyncScrollFades(host);
  }

  function getActiveQueueCtx(){
    var q=buildQueue();
    if(!q.length) return {q:q,slotItem:null,item:null,isSwapped:false,isRepeat:false,padId:""};
    var slotItem=q.find(function(x){return x.key===curSlotKey;})||q[0];
    if(curSlotKey!==slotItem.key){
      curSlotKey=slotItem.key;
      ansOpen=false;
      workDraft="";
    }
    var swappedKey=siblingSwaps[slotItem.key]||"";
    var isSwapped=!!(swappedKey && BANK_BY_KEY[swappedKey]);
    var ledgerMap=(window.LearnStore&&window.LearnStore.getLedger)?window.LearnStore.getLedger():{};
    var item=isSwapped
      ? Object.assign({},BANK_BY_KEY[swappedKey],ledgerMap[swappedKey]||{state:slotItem.state,errorTag:slotItem.errorTag,takeaway:slotItem.takeaway,missCount:slotItem.missCount,cleanStreak:slotItem.cleanStreak})
      : slotItem;
    if(variantState.key!==item.key) variantState={key:item.key,loading:false,text:"",err:""};
    var isRepeat=Number(slotItem.missCount||0)>=2 && Number(slotItem.cleanStreak||0)<2;
    var padId="rv-pad-"+item.key.replace(/[^a-zA-Z0-9_-]/g,"_");
    return {q:q,slotItem:slotItem,item:item,isSwapped:isSwapped,isRepeat:isRepeat,padId:padId,renderKey:slotItem.key+"::"+(isSwapped?swappedKey:"")};
  }

  // 以实际显示的题目为准，混排、兄弟题和筛选都不能用筛选值替代课程。
  function activeCourse(){return getActiveQueueCtx().item?.courseId;}
  function effectiveWorkMode(item){
    return window.__learnScratchEnabled(item.courseId)?preferredWorkMode:"text";
  }

  /* 原地非破坏同步当前题卡内的所有交互状态（绝不重建 DOM 或清空草稿纸） */
  function syncQueueCardInPlace(ctx){
    var stage=document.querySelector("#rv-stage-host .rv-stage");
    if(!stage || !ctx || !ctx.item) return;
    var item=ctx.item, slotItem=ctx.slotItem;

    var ctxBadge=document.getElementById("rv-ctx-badge");
    if(ctxBadge){
      ctxBadge.textContent=(blindMode && !ansOpen)
        ? "章节已隐藏"
        : ((item.courseTitle||"")+" "+(item.skillTitle||("§"+(item.secId||""))));
    }
    var topLink=document.getElementById("rv-top-src-link");
    if(topLink) topLink.classList.toggle("is-hide",blindMode && !ansOpen);

    var remEl=document.getElementById("rv-q-rem");
    if(remEl) remEl.textContent="剩余 "+ctx.q.length+" 题";

    /* 1. 核对解析平滑折展 */
    var ansFold=document.getElementById("rv-ans-fold");
    if(ansFold) ansFold.classList.toggle("is-open",ansOpen);
    var ansBtn=document.getElementById("rv-ans-btn");
    if(ansBtn) ansBtn.textContent=ansOpen?"收起解析":"核对标准解析";

    /* 2. 文字思路 ↔ 草稿纸 滑动胶囊 + 折展切换（懒挂载、零清空） */
    var workMode=effectiveWorkMode(item);
    var sw=stage.querySelector(".rv-work-sw");
    if(sw){
      var activeBtn=null;
      sw.querySelectorAll("[data-rv-wmode]").forEach(function(b){
        var on=b.getAttribute("data-rv-wmode")===workMode;
        b.classList.toggle("is-on",on);
        if(on) activeBtn=b;
      });
      if(activeBtn && window.__labSyncSlider) window.__labSyncSlider(activeBtn);
    }
    var tf=document.getElementById("rv-work-text-fold");
    var pf=document.getElementById("rv-work-pad-fold");
    if(tf) tf.classList.toggle("is-open",workMode==="text");
    if(pf) pf.classList.toggle("is-open",workMode==="pad");
    if(workMode==="pad" && window.__learnMountScratch){
      var host=document.getElementById("rv-pad-host");
      if(host) window.__learnMountScratch(host,ctx.padId,item.courseId);
    }

    /* 3. BYOK 变式题平滑折展 */
    var vf=document.getElementById("rv-var-fold");
    var vb=document.getElementById("rv-var-body");
    var showVar=variantState.key===item.key && (variantState.loading || variantState.text || variantState.err);
    if(vb){
      if(variantState.loading) vb.innerHTML='<p style="margin:0;color:var(--ink2)">正在按错因生成同考点换壳题…</p>';
      else if(variantState.err) vb.innerHTML='<p style="margin:0;color:var(--xa-mark)">生成失败：'+escHtml(variantState.err)+'</p>';
      else if(variantState.text) vb.innerHTML='<div style="white-space:pre-wrap">'+escHtml(variantState.text)+'</div>';
    }
    if(vf) vf.classList.toggle("is-open",!!showVar);

    /* 4. 错因标签原地亮灭 */
    stage.querySelectorAll("[data-rv-set-tag]").forEach(function(tb){
      tb.classList.toggle("is-on",tb.getAttribute("data-rv-set-tag")===slotItem.errorTag);
    });
  }

  function renderQueuePane(forceRebuild){
    renderSkillStrip();
    var host=document.getElementById("rv-stage-host");
    if(!host) return;
    var ctx=getActiveQueueCtx();
    if(forceRebuild || renderedQueueKey!==ctx.renderKey) host.querySelector(".scratch-wrap")?._disposeScratch?.();
    window.__learnSyncScratch(ctx.item?.courseId);
    if(!ctx.q.length){
      curSlotKey=null;
      if(renderedQueueKey!=="__EMPTY__" || forceRebuild){
        renderedQueueKey="__EMPTY__";
        host.innerHTML='<div class="rv-empty lab-swap-in">'+
          '<h2>当前没有待重测错题</h2>'+
          '<p>你在学案自测或考前判型里标为「卡死/卡步」的题会自动汇总到这里。也可以立刻盲抽 5 题做一次不看章节名的摸底。</p>'+
          '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">'+
            '<button type="button" class="lab-btn is-accent" data-rv-start-rand>'+window.__learnIcon("zap")+' 盲抽 5 题综合摸底</button>'+
            '<button type="button" class="lab-btn is-ghost" data-href="index.html">返回首页</button>'+
          '</div>'+
        '</div>';
      }
      return;
    }

    if(!forceRebuild && renderedQueueKey===ctx.renderKey && host.querySelector(".rv-stage")){
      syncQueueCardInPlace(ctx);
      return;
    }

    renderedQueueKey=ctx.renderKey;
    var item=ctx.item, slotItem=ctx.slotItem, isSwapped=ctx.isSwapped, isRepeat=ctx.isRepeat;
    var workMode=effectiveWorkMode(item);
    var sib=findSiblingFor(item,slotItem.key);
    var srcLabel=item.kind==="triage"?"考前判型":(item.kind==="problem"?"后训练题":"学案自测");
    var byokReady=!!(window.LearnAI && window.LearnAI.isReady && window.LearnAI.isReady());

    var qAnim=nextStageAnim||"lab-swap-in";
    nextStageAnim="lab-swap-in";
    host.innerHTML='<article class="rv-stage '+qAnim+'">'+
      '<div class="rv-card-top">'+
        '<div class="rv-card-meta">'+
          '<span class="rv-badge '+(isRepeat||slotItem.state==="pit"?"is-pit":"is-due")+'">'+(isRepeat?"惯犯考点":stateLabel(slotItem.state))+'</span>'+
          (isSwapped?'<span class="rv-badge is-due">同考点兄弟题</span>':'<span class="rv-badge">'+srcLabel+'</span>')+
          '<span class="rv-badge" id="rv-ctx-badge"></span>'+
          '<span style="font:700 12px var(--sans);color:var(--ink2)" id="rv-q-rem">剩余 '+ctx.q.length+' 题</span>'+
        '</div>'+
        (item.href?'<button type="button" class="lab-btn is-ghost rv-src-link" id="rv-top-src-link" data-href="'+item.href+'" style="padding:5px 10px;font-size:12px">原学案 →</button>':'')+
      '</div>'+
      '<div class="rv-q">'+(item.qHtml||escHtml(item.qPlain)||"（题干缺失）")+'</div>'+
      '<div class="rv-work-area">'+
        '<div class="rv-work-hd">'+
          '<label for="rv-work-in">先写一步</label>'+
          '<div class="rv-work-sw" data-slide-group data-slide-clip role="group" aria-label="切换文字思路或草稿纸">'+
            '<button type="button" class="'+(workMode==="text"?"is-on":"")+'" data-rv-wmode="text">✎ 文字思路</button>'+
            '<button type="button" class="'+(workMode==="pad"?"is-on":"")+'" data-rv-wmode="pad">'+window.__learnIcon("pen")+' 草稿纸</button>'+
          '</div>'+
        '</div>'+
        '<div class="smooth-fold rv-wfold'+(workMode==="text"?" is-open":"")+'" id="rv-work-text-fold">'+
          '<div class="smooth-fold-in">'+
            '<textarea id="rv-work-in" placeholder="先写下第一步思路或关键中间步…">'+escHtml(workDraft)+'</textarea>'+
          '</div>'+
        '</div>'+
        '<div class="smooth-fold scratch-fold rv-wfold'+(workMode==="pad"?" is-open":"")+'" id="rv-work-pad-fold">'+
          '<div class="smooth-fold-in"><div id="rv-pad-host"></div></div>'+
        '</div>'+
      '</div>'+
      '<div class="rv-act-row">'+
        '<button type="button" class="lab-btn is-accent" id="rv-ans-btn" data-rv-toggle-ans>核对标准解析</button>'+
        (sib?'<button type="button" class="lab-btn is-ghost" data-rv-sibling="'+escHtml(sib.key)+'">'+window.__learnIcon("refresh")+' 换一道同考点兄弟题</button>':'')+
        (isSwapped?'<button type="button" class="lab-btn is-ghost" data-rv-unswap>↩ 切回原错题</button>':'')+
        '<button type="button" class="lab-btn is-ghost" data-rv-gen-variant>'+window.__learnIcon("sparkles")+(byokReady?' 生成换壳变式题':' 复制变式提示词')+'</button>'+
      '</div>'+
      '<div class="smooth-fold rv-fold" id="rv-ans-fold">'+
        '<div class="smooth-fold-in">'+
          '<div class="rv-ans-box">'+
            '<div>'+(item.aHtml||"请点击下方链接回到原学案查看完整解析。")+'</div>'+
            '<div class="rv-source-bar">'+
              '<span>出处：'+escHtml((item.courseTitle||"")+" "+(item.skillTitle||item.secTitle||""))+'</span>'+
              (item.href?'<a href="'+item.href+'" style="color:var(--accent);font-weight:800;text-decoration:none">回原学案 →</a>':'')+
            '</div>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div class="smooth-fold rv-fold" id="rv-var-fold">'+
        '<div class="smooth-fold-in">'+
          '<div class="rv-variant-box">'+
            '<h2>'+window.__learnIcon("sparkles")+' 同考点换壳变式题</h2>'+
            '<div id="rv-var-body"></div>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div class="rv-diag-strip">'+
        '<div class="rv-tags-row">'+
          '<span class="rv-flbl">错因</span>'+
          TAGS.map(function(tg){
            return '<button type="button" class="rv-tbtn'+(slotItem.errorTag===tg.id?" is-on":"")+'" data-press data-rv-set-tag="'+tg.id+'">'+tg.label+'</button>';
          }).join("")+
        '</div>'+
        '<div class="rv-takeaway-row">'+
          '<span class="rv-flbl">微教训</span>'+
          '<input type="text" id="rv-takeaway-in" value="'+escHtml(slotItem.takeaway||"")+'" placeholder="记一条下次避坑规则（失焦自动保存）" maxlength="140">'+
        '</div>'+
      '</div>'+
      '<div class="rv-grade-row">'+
        '<button type="button" class="rv-gbtn g-pit" data-press data-rv-grade="pit"><b>✕ 卡死 / 思路错</b><small>留在本轮</small></button>'+
        '<button type="button" class="rv-gbtn" data-press data-rv-grade="fuzzy"><b>△ 看提示 / 过程卡壳</b><small>近期重测</small></button>'+
        '<button type="button" class="rv-gbtn g-ok" data-press data-rv-grade="ok"><b>✓ 独立做通</b><small>'+(isRepeat?"再对 1 次消红":"拉长间隔")+'</small></button>'+
      '</div>'+
    '</article>';

    if(window.__labInitSliders) window.__labInitSliders(host);
    syncQueueCardInPlace(ctx);
  }

  function renderListPane(){
    var el=document.getElementById("rv-pane-list");
    var st=(window.LearnStore&&window.LearnStore.getLedgerStats)
      ? window.LearnStore.getLedgerStats(courseFilter==="all"?"":courseFilter)
      : {byTag:{gap:0,logic:0,slip:0}};
    var maxTag=0, topTagId="";
    TAGS.forEach(function(tg){
      var n=st.byTag[tg.id]||0;
      if(n>maxTag){maxTag=n;topTagId=tg.id;}
    });
    var denom=Math.max(1,maxTag);
    var advice={
      gap:"近期高发「套路缺口」：优先用盲测隐藏章节练第一步判型。",
      logic:"近期高发「推理/边界」：每道错题补 1 条「落笔前必查前提」微教训。",
      slip:"近期高发「手滑/审题」：交卷前强制做 10 秒边界值或特值验算。"
    };
    var diagHtml='<aside class="rv-diag-box"><h2>错因分布</h2>'+
      TAGS.map(function(tg){
        var n=st.byTag[tg.id]||0;
        var pct=Math.round(n/denom*100);
        return '<div class="rv-dbar-row" data-diag-tag="'+tg.id+'">'+
          '<div class="rv-dbar-top"><span>'+tg.label+'</span><b>'+n+'</b></div>'+
          '<div class="rv-dbar-track"><i style="width:'+pct+'%"></i></div>'+
        '</div>';
      }).join("")+
      (maxTag>0 && advice[topTagId]?'<div class="rv-diag-tip">'+advice[topTagId]+'</div>':'')+
    '</aside>';

    var recs=getTrackedRecords(false);
    recs.sort(function(a,b){return Number(b.updatedAt||0)-Number(a.updatedAt||0);});
    var listHtml=recs.length
      ? '<div class="rv-list">'+recs.map(function(r){
          var tg=TAG_MAP[r.errorTag];
          var isRep=Number(r.missCount||0)>=2 && Number(r.cleanStreak||0)<2;
          return '<article class="rv-item st-'+r.state+'" data-rv-item="'+escHtml(r.key)+'">'+
            '<div class="rv-item-hd">'+
              '<div class="rv-card-meta">'+
                '<span class="rv-badge'+(r.state==="pit"||isRep?" is-pit":"")+'">'+(isRep?"惯犯 ":"")+stateLabel(r.state)+'</span>'+
                '<span class="rv-badge">'+(r.courseTitle||"")+' '+escHtml(r.skillTitle||("§"+(r.secId||"")))+'</span>'+
                (tg?'<span class="rv-badge is-pit">'+tg.label+'</span>':'')+
              '</div>'+
              (r.href?'<button type="button" class="lab-btn is-ghost" data-href="'+r.href+'" style="padding:4px 9px;font-size:12px">原学案 →</button>':'')+
            '</div>'+
            '<div class="rv-item-q">'+(r.qHtml||escHtml(r.qPlain)||"")+'</div>'+
            (r.takeaway?'<div class="rv-item-rule">教训：'+escHtml(r.takeaway)+'</div>':'')+
            '<div class="rv-item-foot">'+
              '<span>'+fmtDue(r)+'，错 '+(r.missCount||0)+' 次，连对 '+(r.cleanStreak||0)+' 次</span>'+
              '<button type="button" class="lab-btn is-ghost" data-rv-remove="'+escHtml(r.key)+'" style="padding:3px 8px;font-size:11.5px">移出记录</button>'+
            '</div>'+
          '</article>';
        }).join("")+'</div>'
      : '<div class="rv-empty lab-swap-in"><h2>暂无解题记录</h2><p>在学案自测或考前判型里标过状态后，这里会按考点和错因自动汇总。</p></div>';

    el.innerHTML='<div class="rv-diag-grid">'+diagHtml+listHtml+'</div>';
  }

  function renderA4Pane(){
    var el=document.getElementById("rv-pane-a4");
    var weak=getTrackedRecords(false).filter(function(r){
      return r.state!=="ok" || (Number(r.missCount||0)>=2 && Number(r.cleanStreak||0)<2);
    });
    if(!weak.length){
      el.innerHTML='<div class="rv-empty lab-swap-in"><h2>当前没有未通关错题</h2><p>标为「卡死/错解」「看提示/卡步」以及尚未消红的惯犯题，会自动排入双栏 A4 考前急救单。</p></div>';
      return;
    }
    var today=new Date().toISOString().slice(0,10);
    el.innerHTML='<div class="rv-a4-bar">'+
      '<span style="font:700 13px var(--sans);color:var(--ink2)">共 '+weak.length+' 道未通关错题，自动双栏打印</span>'+
      '<button type="button" class="lab-btn is-accent" id="rv-do-print">'+window.__learnIcon("printer")+' 立即打印 A4 急救单</button>'+
    '</div>'+
    '<div class="rv-a4-sheet">'+
      '<div class="rv-a4-hd"><h2>Learn 考前错题急救单</h2><span>共 '+weak.length+' 题 '+today+'</span></div>'+
      '<div class="rv-a4-cols">'+weak.map(function(r,idx){
        var tg=TAG_MAP[r.errorTag];
        return '<div class="rv-a4-card">'+
          '<div class="a4-m"><span>#'+(idx+1)+' '+escHtml((r.courseTitle||"")+" "+(r.skillTitle||("§"+(r.secId||""))))+'</span><span>'+(tg?tg.short:stateLabel(r.state))+'</span></div>'+
          (r.takeaway?'<div class="a4-rule">教训：'+escHtml(r.takeaway)+'</div>':'')+
          '<div>'+(r.qHtml||escHtml(r.qPlain)||"")+'</div>'+
          (r.aHtml?'<div class="a4-a"><b>解析：</b>'+r.aHtml+'</div>':'')+
        '</div>';
      }).join("")+'</div>'+
    '</div>';
  }

  function syncMemFlipInPlace(){
    var fold=document.getElementById("mem-back-fold");
    var btn=document.getElementById("mem-flip-btn");
    if(fold){fold.inert=!memFlipped;fold.classList.toggle("is-open",memFlipped);}
    if(btn) btn.textContent=memFlipped?"收起背面":"翻看公式与前提";
  }

  function renderMemoryPane(forceRebuild){
    const el=document.getElementById("mem-content"), info=getMemoryBuckets();
    const browsing=memoryView==="vault";
    document.getElementById("mem-vault-count").textContent=info.vault.length;
    document.getElementById("mem-limit").value=info.prefs.dailyNewLimit;
    document.getElementById("mem-backlog").textContent=info.unlockedBacklog ? "另有 "+info.unlockedBacklog+" 张待安排" : "";
    document.querySelectorAll("[data-mem-view]").forEach(b=>{
      const on=b.dataset.memView===memoryView;
      b.setAttribute("aria-pressed",String(on));
      b.classList.toggle("is-on",on);
    });
    window.__labSyncSlider?.(document.querySelector(".mem-toolbar .rv-seg"));
    if(browsing || !info.queue.length){
      memKey=null; memFlipped=false; renderedMemKey="";
      if(browsing){
        el.innerHTML=info.vault.map(card=>'<div class="mem-vault-row"><div><small>'+escHtml(card.courseTitle+" §"+card.secId)+'</small><div>'+card.titleHtml+'</div></div>'+
          '<button type="button" class="lab-btn" data-mem-add="'+escHtml(card.key)+'">加入今日复习</button></div>').join("") ||
          '<div class="rv-empty">本课暂无可添加的卡片</div>';
      }else{
        el.innerHTML='<div class="rv-empty lab-swap-in"><h2>今天没有待复习的卡片</h2>'+
          '<p>完成任意小节即可解锁新卡，也可以从全站词库挑选术语。</p>'+
          '<button type="button" class="lab-btn is-accent" data-browse-vault>浏览全站词库</button></div>';
      }
      return;
    }
    var card=info.queue.find(x=>x.key===memKey)||info.queue[0];
    if(memKey!==card.key){memKey=card.key;memFlipped=false;}
    var queueLabel="本轮队列 "+info.queue.length+" 张（到期 "+info.due.length+"　新卡 "+info.unlockedNew.length+"）";
    if(!forceRebuild && renderedMemKey===card.key && el.querySelector(".mem-stage")){
      el.querySelector(".mem-remaining").textContent=queueLabel;
      syncMemFlipInPlace();
      return;
    }
    renderedMemKey=card.key;
    var rec=info.map[card.key];
    function nextReview(grade){
      var days=window.LearnStore.previewMemoryInterval(rec,grade);
      return days===0?"本轮重现":days+" 天后";
    }
    var mAnim=nextMemAnim||"lab-swap-in";
    nextMemAnim="lab-swap-in";
    el.innerHTML='<article class="mem-stage '+mAnim+'">'+
      '<div class="rv-card-top">'+
        '<div class="rv-card-meta">'+
          '<span class="rv-badge is-due">'+(info.unlockedNew.includes(card)?"今日新卡":"到期复习")+'</span>'+
          '<span class="rv-badge">'+escHtml(card.courseTitle+" §"+card.secId)+'</span>'+
          '<span class="mem-remaining" style="font:700 12px var(--sans);color:var(--ink2)">'+queueLabel+'</span>'+
        '</div>'+
        '<button type="button" class="lab-btn is-ghost" data-href="'+card.href+'" style="padding:5px 10px;font-size:12px">原学案 →</button>'+
      '</div>'+
      '<div class="lbl" style="margin-bottom:2px">'+escHtml(card.label||"定理与前提")+'</div>'+
      '<h2 class="mem-front-title">'+card.titleHtml+'</h2>'+
      '<div><button type="button" class="lab-btn is-accent" id="mem-flip-btn">翻看公式与前提</button></div>'+
      '<div class="smooth-fold rv-fold" id="mem-back-fold" inert>'+
        '<div class="smooth-fold-in">'+
          '<div class="mem-back">'+
            (card.formulaHtml?'<div style="overflow-x:auto">'+card.formulaHtml+'</div>':'')+
            (card.bodyHtml?'<div style="margin-top:8px;font-size:.95em;line-height:1.85">'+card.bodyHtml+'</div>':'')+
            (card.warnHtml?'<div class="mem-back-warn">前提 / 易坑：'+card.warnHtml+'</div>':'')+
          '</div>'+
          '<div class="rv-grade-row">'+
            '<button type="button" class="rv-gbtn g-pit" data-press data-mem-grade="again"><b>重来</b><small>'+nextReview("again")+'</small></button>'+
            '<button type="button" class="rv-gbtn" data-press data-mem-grade="hard"><b>模糊</b><small>'+nextReview("hard")+'</small></button>'+
            '<button type="button" class="rv-gbtn g-ok" data-press data-mem-grade="good"><b>脱口而出</b><small>'+nextReview("good")+'</small></button>'+
          '</div>'+
        '</div>'+
      '</div>'+
    '</article>';
    syncMemFlipInPlace();
  }

  function syncTopSliders(instant){
    ["rv-mode-seg","rv-course-seg","rv-tag-seg"].forEach(function(id){
      var g=document.getElementById(id);
      if(g && g.__syncSlider) g.__syncSlider(!!instant);
    });
  }

  document.querySelector("[data-filter-reset]").addEventListener("click",function(){
    tagFilter="all";
    blindMode=true;
    document.querySelector('[data-rv-course="all"]').click();
  });
  function renderAll(opts){
    var o=opts||{};
    updateKPIs();
    const count=Number(courseFilter!=="all")+Number(mode!=="memory" && tagFilter!=="all");
    document.querySelector(".filter-trigger").textContent="筛选"+(count?" "+count:"")+" ▾";
    document.getElementById("rv-tag-filters").hidden=mode==="memory";
    document.getElementById("rv-blind-toggle").hidden=mode==="memory";
    document.querySelectorAll("#rv-course-seg [data-rv-course]").forEach(function(b){
      b.classList.toggle("is-on",b.getAttribute("data-rv-course")===courseFilter);
    });
    document.querySelectorAll("#rv-tag-seg [data-rv-tag]").forEach(function(b){
      b.classList.toggle("is-on",b.getAttribute("data-rv-tag")===tagFilter);
    });
    var bBtn=document.getElementById("rv-blind-toggle");
    if(bBtn){
      bBtn.setAttribute("aria-pressed",blindMode?"true":"false");
      bBtn.classList.toggle("is-on",blindMode);
    }
    document.querySelectorAll("#rv-mode-seg [data-rv-mode]").forEach(function(b){
      b.classList.toggle("is-on",b.getAttribute("data-rv-mode")===mode);
    });
    ["queue","list","a4","memory"].forEach(function(m){
      var p=document.getElementById("rv-pane-"+m);
      if(p) p.classList.toggle("is-on",m===mode);
    });
    syncTopSliders(!!o.instantSliders);
    if(mode==="queue") renderQueuePane(!!o.forceRebuild);
    else if(mode==="list") renderListPane();
    else if(mode==="a4") renderA4Pane();
    else renderMemoryPane(!!o.forceRebuild);
  }

  function startRandom5(){
    var pool=BANK.filter(function(b){return courseFilter==="all" || b.courseId===courseFilter;});
    if(!pool.length){
      if(window.__learnToast) window.__learnToast("当前筛选下暂无可抽取题目");
      return;
    }
    var copy=pool.slice();
    for(var i=copy.length-1;i>0;i--){
      var j=Math.floor(Math.random()*(i+1));
      var tmp=copy[i];copy[i]=copy[j];copy[j]=tmp;
    }
    randomPool=copy.slice(0,5).map(function(x){return x.key;});
    siblingSwaps={};
    mode="queue";
    skillFilter="all";
    curSlotKey=randomPool[0];
    ansOpen=false;
    workDraft="";
    renderedQueueKey="";
    renderAll({forceRebuild:true});
    if(window.__learnToast) window.__learnToast("已盲抽 "+randomPool.length+" 题进入综合摸底");
  }

  document.getElementById("rv-random-5").addEventListener("click",startRandom5);
  document.getElementById("rv-rand-exit").addEventListener("click",function(){
    randomPool=null;siblingSwaps={};curSlotKey=null;ansOpen=false;workDraft="";renderedQueueKey="";
    renderAll({forceRebuild:true});
  });
  document.getElementById("rv-blind-toggle").addEventListener("click",function(){
    blindMode=!blindMode;
    renderSkillStrip();
    var bBtn=document.getElementById("rv-blind-toggle");
    if(bBtn){
      bBtn.setAttribute("aria-pressed",blindMode?"true":"false");
      bBtn.classList.toggle("is-on",blindMode);
    }
    if(mode==="queue") syncQueueCardInPlace(getActiveQueueCtx());
  });
  document.getElementById("rv-mode-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-rv-mode]");
    if(!b) return;
    mode=b.getAttribute("data-rv-mode");
    renderAll();
  });
  document.getElementById("rv-course-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-rv-course]");
    if(!b) return;
    courseFilter=b.getAttribute("data-rv-course");
    skillFilter="all";randomPool=null;siblingSwaps={};curSlotKey=null;ansOpen=false;renderedQueueKey="";renderedMemKey="";
    renderAll({forceRebuild:true});
  });
  document.getElementById("rv-tag-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-rv-tag]");
    if(!b) return;
    tagFilter=b.getAttribute("data-rv-tag");
    randomPool=null;siblingSwaps={};curSlotKey=null;ansOpen=false;renderedQueueKey="";
    renderAll({forceRebuild:true});
  });

  document.addEventListener("input",function(e){
    if(e.target && e.target.id==="rv-work-in") workDraft=e.target.value;
  });
  document.addEventListener("change",function(e){
    if(e.target && e.target.id==="rv-takeaway-in" && curSlotKey && window.LearnStore){
      var map=window.LearnStore.getLedger();
      var prev=map[curSlotKey];
      var b=BANK_BY_KEY[curSlotKey]||{};
      window.LearnStore.upsertLedger(Object.assign({},b,{
        key:curSlotKey,
        state:(prev&&prev.state&&prev.state!=="none")?prev.state:"fuzzy",
        takeaway:e.target.value.trim(),
        keepSchedule:true
      }));
      if(window.__learnToast) window.__learnToast("已保存一句话教训");
    }
  });

  document.addEventListener("click",function(e){
    if(e.target.closest&&e.target.closest("[data-rv-start-rand]")){startRandom5();return;}
    if(e.target.closest&&e.target.closest("#rv-do-print")){window.print();return;}

    var wmBtn=e.target.closest&&e.target.closest("[data-rv-wmode]");
    if(wmBtn){
      var nextWm=wmBtn.getAttribute("data-rv-wmode")==="pad"?"pad":"text";
      var ctx=getActiveQueueCtx();
      if(!ctx.item || !window.__learnScratchEnabled(ctx.item.courseId)) return;
      if(nextWm!==preferredWorkMode){
        preferredWorkMode=nextWm;
        try{localStorage.setItem("learn.review.workMode",preferredWorkMode);}catch(err){}
        syncQueueCardInPlace(ctx);
      }
      return;
    }

    var skBtn=e.target.closest&&e.target.closest("[data-rv-skill]");
    if(skBtn){
      skillFilter=skBtn.getAttribute("data-rv-skill")||"all";
      randomPool=null;siblingSwaps={};curSlotKey=null;ansOpen=false;renderedQueueKey="";
      renderAll({forceRebuild:true});
      return;
    }

    var ta=e.target.closest&&e.target.closest("[data-rv-toggle-ans]");
    if(ta){
      ansOpen=!ansOpen;
      syncQueueCardInPlace(getActiveQueueCtx());
      return;
    }

    var sibBtn=e.target.closest&&e.target.closest("[data-rv-sibling]");
    if(sibBtn && curSlotKey){
      var sk=sibBtn.getAttribute("data-rv-sibling");
      if(sk && BANK_BY_KEY[sk]){
        siblingSwaps[curSlotKey]=sk;
        ansOpen=false;workDraft="";
        renderQueuePane(true);
        if(window.__learnToast) window.__learnToast("已切至同考点兄弟题");
      }
      return;
    }
    if(e.target.closest&&e.target.closest("[data-rv-unswap]") && curSlotKey){
      delete siblingSwaps[curSlotKey];
      ansOpen=false;workDraft="";
      renderQueuePane(true);
      return;
    }

    var varBtn=e.target.closest&&e.target.closest("[data-rv-gen-variant]");
    if(varBtn && curSlotKey){
      var activeKey=siblingSwaps[curSlotKey]||curSlotKey;
      var map=(window.LearnStore&&window.LearnStore.getLedger)?window.LearnStore.getLedger():{};
      var item=Object.assign({},BANK_BY_KEY[activeKey]||{},map[curSlotKey]||{});
      var promptTxt=buildVariantPrompt(item);
      if(window.LearnAI && window.LearnAI.isReady && window.LearnAI.isReady()){
        variantState={key:activeKey,loading:true,text:"",err:""};
        syncQueueCardInPlace(getActiveQueueCtx());
        window.LearnAI.chat([
          {role:"system",content:"你是严谨的大学理科与编程助教，擅长根据学生的错因出同考点换壳变式题。"},
          {role:"user",content:promptTxt}
        ],{maxTokens:720,temperature:0.35}).then(function(r){
          variantState={key:activeKey,loading:false,text:r.text,err:""};
          syncQueueCardInPlace(getActiveQueueCtx());
        }).catch(function(err){
          variantState={key:activeKey,loading:false,text:"",err:(err&&err.message)||"请求失败"};
          syncQueueCardInPlace(getActiveQueueCtx());
        });
      }else{
        if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(promptTxt).catch(function(){});
        if(window.__learnToast) window.__learnToast("已复制变式出题提示词（配置 BYOK 可站内直出）");
      }
      return;
    }

    var stBtn=e.target.closest&&e.target.closest("[data-rv-set-tag]");
    if(stBtn && curSlotKey && window.LearnStore){
      var tg=stBtn.getAttribute("data-rv-set-tag");
      var map=window.LearnStore.getLedger();
      var prev=map[curSlotKey];
      var b=BANK_BY_KEY[curSlotKey]||{};
      var nextTag=(prev && prev.errorTag===tg)?"":tg;
      window.LearnStore.upsertLedger(Object.assign({},b,{
        key:curSlotKey,
        state:(prev&&prev.state&&prev.state!=="none")?prev.state:"pit",
        errorTag:nextTag,
        keepSchedule:true
      }));
      updateKPIs();
      renderQueuePane(false);
      return;
    }

    var gb=e.target.closest&&e.target.closest("[data-rv-grade]");
    if(gb && curSlotKey && window.LearnStore){
      var v=gb.getAttribute("data-rv-grade");
      var rect=gb.getBoundingClientRect();
      var b=BANK_BY_KEY[curSlotKey]||{};
      var tkEl=document.getElementById("rv-takeaway-in");
      window.LearnStore.upsertLedger(Object.assign({},b,{
        key:curSlotKey,
        state:v,
        takeaway:tkEl?tkEl.value.trim():undefined,
        keepSchedule:false
      }));
      syncLegacyDrill(b.lessonId,b.drillId,v);
      delete siblingSwaps[curSlotKey];
      if(v==="ok" && window.__labBurst) window.__labBurst(rect.left+rect.width/2,rect.top+rect.height/2);
      var curCard=document.querySelector("#rv-stage-host .rv-stage");
      var gradedKey=curSlotKey;
      if(v==="pit" || v==="fuzzy") queueDeferOrder[gradedKey]=++queueDeferSeq;
      else delete queueDeferOrder[gradedKey];
      if(Array.isArray(randomPool)){
        randomPool=randomPool.filter(function(k){return k!==gradedKey;});
        if(v==="pit") randomPool.push(gradedKey);
        if(!randomPool.length){
          randomPool=null;
          if(window.__learnToast) window.__learnToast("本轮盲测已完成！");
        }
      }
      curSlotKey=null;ansOpen=false;workDraft="";renderedQueueKey="";
      animateCardExit(curCard,v==="pit"?"left":"right",function(){
        nextStageAnim="rv-card-enter";
        renderAll({forceRebuild:true});
      });
      return;
    }

    var rm=e.target.closest&&e.target.closest("[data-rv-remove]");
    if(rm && window.LearnStore){
      var k=rm.getAttribute("data-rv-remove");
      var b=BANK_BY_KEY[k];
      window.LearnStore.removeLedger(k);
      if(b) syncLegacyDrill(b.lessonId,b.drillId,"none");
      if(curSlotKey===k){curSlotKey=null;renderedQueueKey="";}
      updateKPIs();
      var cardNode=rm.closest(".rv-item");
      var listEl=document.querySelector("#rv-pane-list .rv-list");
      var siblings=listEl?[].slice.call(listEl.querySelectorAll(".rv-item")).filter(function(n){return n!==cardNode;}):[];
      if(cardNode && siblings.length && window.__labFlip){
        window.__labFlip(siblings,function(){cardNode.remove();});
        var st=(window.LearnStore&&window.LearnStore.getLedgerStats)?window.LearnStore.getLedgerStats(courseFilter==="all"?"":courseFilter):{byTag:{}};
        var maxT=1;
        TAGS.forEach(function(tg){maxT=Math.max(maxT,st.byTag[tg.id]||0);});
        TAGS.forEach(function(tg){
          var row=document.querySelector('#rv-pane-list [data-diag-tag="'+tg.id+'"]');
          if(!row) return;
          var n=st.byTag[tg.id]||0;
          var bEl=row.querySelector("b");if(bEl) bEl.textContent=String(n);
          var bar=row.querySelector("i");if(bar) bar.style.width=Math.round(n/maxT*100)+"%";
        });
      }else{
        renderListPane();
      }
      if(window.__learnToast) window.__learnToast("已移出解题记录");
      return;
    }

    if(e.target.closest&&e.target.closest("#mem-flip-btn")){
      memFlipped=!memFlipped;
      syncMemFlipInPlace();
      return;
    }
    const view=e.target.closest("[data-mem-view],[data-browse-vault]");
    if(view){
      memoryView=view.dataset.memView||"vault";
      renderMemoryPane();
      return;
    }
    const add=e.target.closest("[data-mem-add]");
    if(add){
      const pick=getMemoryBuckets().vault.find(card=>card.key===add.dataset.memAdd);
      if(!pick || !window.LearnStore.gradeMemory(pick,"again")) return window.__learnToast?.("未能加入，请检查本地存储");
      memoryView="today"; memKey=pick.key; memFlipped=false;
      renderAll({forceRebuild:true});
      return;
    }
    var mg=e.target.closest&&e.target.closest("[data-mem-grade]");
    if(mg && memFlipped && memKey && window.LearnStore && window.LearnStore.gradeMemory){
      var g=mg.getAttribute("data-mem-grade");
      var mCard=MEM_BANK.find(function(x){return x.key===memKey;});
      var rect=mg.getBoundingClientRect();
      var curMemEl=document.querySelector("#rv-pane-memory .mem-stage");
      const info=getMemoryBuckets();
      if(!mCard || !window.LearnStore.gradeMemory(mCard,g)) return window.__learnToast?.("评分未保存，请检查本地存储");
      if(info.unlockedNew.includes(mCard)){
        (info.prefs.introducedByDate[info.date]??=[]).push(memKey);
        if(!window.LearnStore.setReviewPrefs(info.prefs).ok) window.__learnToast?.("新卡配额未保存");
      }
      if(g==="again"){
        memDeferOrder[memKey]=++memDeferSeq;
      }else{
        delete memDeferOrder[memKey];
      }
      if(g==="good" && window.__labBurst) window.__labBurst(rect.left+rect.width/2,rect.top+rect.height/2);
      var prevMemKey=memKey;
      memKey=null;memFlipped=false;renderedMemKey="";
      animateCardExit(curMemEl,g==="again"?"left":"right",function(){
        nextMemAnim="rv-card-enter";
        renderAll({forceRebuild:true});
        var afterInfo=getMemoryBuckets();
        if(g==="again" && afterInfo.queue.length===1 && afterInfo.queue[0].key===prevMemKey && window.__learnToast){
          window.__learnToast("仅剩最后 1 张未记牢，再巩固一遍");
        }else if(g==="again" && window.__learnToast){
          window.__learnToast("已排到本轮队尾，稍后重现");
        }
      });
    }
  });

  document.getElementById("mem-limit").addEventListener("change",function(){
    const prefs=window.LearnStore.getReviewPrefs();
    prefs.dailyNewLimit=Number(this.value);
    if(!window.LearnStore.setReviewPrefs(prefs).ok) window.__learnToast?.("新卡配额未保存");
    renderAll();
  });
  window.addEventListener("storage",function(event){
    const k=window.LearnStore.KEYS;
    if(!event.key || [k.memory,k.nodes,k.reviewPrefs,k.glossary].includes(event.key)){
      updateKPIs();
      if(mode==="memory") renderMemoryPane(true);
    }
  });
  hydrateFromDrills();
  window.__learnWatchScratch(activeCourse,function(){
    if(mode==="queue") syncQueueCardInPlace(getActiveQueueCtx());
  });
  renderAll({instantSliders:true,forceRebuild:true});
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>复盘台 Learn</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}
/* 窄屏 WebKit 从首页进入复盘时，跨文档快照可能导致页面崩溃。 */
@view-transition{navigation:none}
</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${SCRATCHPAD_CSS}</style>
<style>${REVIEW_CSS}${privateReviewCss}</style>
</head>
<body class="xa has-topbar" data-rel="">
${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: "", ctx: "双轨复盘台", active: "review" })}
${body}
${siteSearchMount("")}
${docOverflowScript}
<script>${MOTION_JS}</script>
<script>(${installFilterSheet})();</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${AI_CLIENT_RUNTIME_JS}</script>
<script>${SCRATCHPAD_JS}</script>
<script>${pageJs}</script>
</body>
</html>`;
}
