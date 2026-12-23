/* ============================================================
   Learn Plugin · 开放叙事与学科交互引擎（Open Narrative · L1/L2）
   - 遵循《Learn 写作宪法、命名规范与防坑档案》：
     1. 无厚框开放叙事 + 克制行内原词夹注（每段 ≤ 2 处）+ 「多问一句」跨内核折展
     2. 全部折展卡片采用外框随动折展（.smooth-fold.is-card-fold），彻底消除展开中途底边被裁切
     3. 朴素直白人话命名（批改找错 / 拆解代码 / 去掉前提试试 / 英文证明依据 / 展开全部补充）
     4. 数学卷面采用洁净纸面排版 + 真实 KaTeX 公式，严禁用代码块排版数学证明
   ============================================================ */

import { highlightLine, highlightCodeBlock } from "./code-block.mjs";

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const OPEN_NARRATIVE_CSS = `
/* ── 开放叙事页面级编排：零左轨幽灵占位 + 居中舒展主栏（740–780px）+ 右栏协调配对 + 左缘小提手 / 移动底抽屉 ── */
body.is-open-layout .app{
  grid-template-columns:minmax(0,var(--read-max,760px)) var(--w-rail);
  justify-content:center;
  max-width:1260px;gap:40px;padding:0 28px;
}
body.is-open-layout .app > main{
  grid-column:1;
  max-width:100%;width:100%;
  margin:0;padding:34px 0 88px;
  background:transparent;border:0;border-radius:0;
}
body.is-open-layout .app > .rail{
  grid-column:2;justify-self:start;width:var(--w-rail);
}
body.is-open-layout.is-focus .app{
  grid-template-columns:minmax(0,var(--read-max,760px))!important;
  justify-content:center;
}
body.is-open-layout.is-focus .app > main{grid-column:1}
body.is-open-layout main > h1{
  font-size:clamp(28px,3.6vw,40px);line-height:1.28;letter-spacing:-.025em;
  margin-bottom:8px;
}
body.is-open-layout main > .en{font-size:13.5px;opacity:.88;margin-bottom:14px}
body.is-open-layout main > .dek{
  max-width:none;font-size:1.03em;line-height:1.85;margin-bottom:20px;
  color:color-mix(in srgb,var(--ink) 74%,var(--bg));
}
body.is-open-layout main > .meta{margin-bottom:24px}
body.is-open-layout main > .meta .pill{
  border-width:1.5px;border-color:var(--lab-border-soft);background:var(--lab-surface);
  font-size:12.5px;padding:4px 12px;
}
body.is-open-layout main > .meta .pill.hi{
  background:var(--accent);border-color:var(--accent);color:var(--on-accent);
}
body.is-open-layout.xa-night main > .meta .pill.hi{
  background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);
}

/* 桌面端：左缘隐形热区 + 鼠标靠近滑出纤细小提手（纯 Flex 居中，严禁 translateY(-50%) 与按压冲突） */
.side-edge-zone{
  position:fixed;left:0;top:var(--topbar-h,56px);bottom:0;width:48px;z-index:90;
  display:flex;align-items:center;pointer-events:none;
}
.side-handle{
  position:relative;margin-top:-4vh;
  display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;
  padding:14px 9px 13px 7px;
  border:1.5px solid var(--lab-border-soft);border-left:0;border-radius:0 13px 13px 0;
  background:var(--lab-surface);color:var(--ink2);
  box-shadow:3px 6px 20px rgba(0,0,0,.1);
  cursor:pointer;pointer-events:none;
  transform:translate3d(-104%,0,0);opacity:0;
  transition:transform 240ms var(--ease-fold),opacity 180ms var(--ease-out),color var(--dur-fast),border-color var(--dur-fast),background-color var(--dur-fast);
}
.side-edge-zone.is-peek .side-handle,
.side-handle:focus-visible{
  transform:translate3d(0,0,0);opacity:1;pointer-events:auto;
}
body.is-open-layout.is-side-open .side-handle{
  transform:translate3d(-104%,0,0);opacity:0;pointer-events:none;
}
.side-handle:hover{color:var(--accent);border-color:var(--accent);background:var(--lab-surface)}
.side-handle:active{background:var(--accent-soft);color:var(--accent)}
.side-handle-bar{
  width:3px;height:16px;border-radius:999px;background:currentColor;opacity:.45;
}
.side-handle-lbl{
  font:800 11px/1.15 var(--sans);writing-mode:vertical-rl;letter-spacing:.12em;
}
.side-handle-ico{font:800 13px/1 var(--sans);opacity:.75}

/* 桌面端：轻悬浮圆角课程目录面板（Notion / Craft 风格） */
body.is-open-layout .side{
  position:fixed;left:12px;top:calc(var(--topbar-h,56px) + 12px);bottom:12px;z-index:96;
  align-self:stretch;
  width:min(296px,82vw);
  height:calc(100vh - var(--topbar-h,56px) - 24px);
  max-height:calc(100vh - var(--topbar-h,56px) - 24px);
  padding:14px 14px 24px;
  background:var(--lab-surface);
  border:1.5px solid var(--lab-border-soft);border-radius:16px;
  box-shadow:0 14px 38px rgba(0,0,0,.14);
  transform:translate3d(calc(-100% - 28px),0,0);
  transition:transform 300ms var(--ease-fold);
}
body.is-open-layout.xa-night .side{box-shadow:0 16px 42px rgba(0,0,0,.44)}
body.is-open-layout.is-side-open .side{transform:translate3d(0,0,0)}
.side-sheet-grab{display:none;justify-content:center;padding:4px 0 10px;cursor:grab}
.side-sheet-grab i{width:38px;height:4px;border-radius:999px;background:var(--line-hair);display:block}
.side-drawer-hd{
  display:none;align-items:center;justify-content:space-between;gap:8px;
  padding:2px 4px 11px;margin-bottom:8px;border-bottom:1px solid var(--lab-border-soft);
}
body.is-open-layout .side-drawer-hd{display:flex}
.side-drawer-hd span{font:800 13.5px var(--round);color:var(--ink)}
.side-drawer-close{
  border:1px solid var(--lab-border-soft);border-radius:8px;background:var(--lab-surface-2);
  color:var(--ink2);font:700 12px var(--sans);padding:4px 9px;cursor:pointer;
}
.side-drawer-close:hover{border-color:var(--line);color:var(--ink)}
.side-drawer-bd{
  position:fixed;inset:var(--topbar-h,56px) 0 0 0;z-index:95;
  background:rgba(16,18,28,.28);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);
  opacity:0;pointer-events:none;
  transition:opacity 240ms var(--ease-out);
}
body.is-open-layout.is-side-open .side-drawer-bd{opacity:1;pointer-events:auto}

/* 开放叙事页：克制的交互舞台质感与顶栏/右栏协调（去厚黑硬投影，改为柔和浮层） */
body.is-open-layout .on-w-head,
body.is-open-layout .cl-hd-top,
body.is-open-layout .dg-head,
body.is-open-layout .tr-head{padding-right:34px}
body.is-open-layout .card > .lbl,
body.is-open-layout .card > h2,
body.is-open-layout .ex-card > .lbl,
body.is-open-layout .drill > .lbl{padding-right:34px}
body.is-open-layout .lesson-dock{
  border:1.5px solid var(--lab-border-soft);box-shadow:none;
  background:color-mix(in srgb,var(--lab-surface) 76%,transparent);
  border-radius:14px;padding:8px 12px;margin-bottom:32px;
}
body.is-open-layout .rail .box{
  border-width:1.5px;border-color:var(--lab-border-soft);
  box-shadow:0 3px 14px rgba(0,0,0,.04);border-radius:15px;
}
body.is-open-layout.xa-night .rail .box{box-shadow:0 6px 18px rgba(0,0,0,.22)}
body.is-open-layout .on-widget,
body.is-open-layout .cl-paper,
body.is-open-layout .dg-card,
body.is-open-layout .tr-card,
body.is-open-layout .card:not(.recap),
body.is-open-layout .ex-card,
body.is-open-layout .drill{
  border-width:1.5px;border-color:var(--lab-border-soft);
  box-shadow:0 4px 18px rgba(0,0,0,.045);
}
body.is-open-layout.xa-night .on-widget,
body.is-open-layout.xa-night .cl-paper,
body.is-open-layout.xa-night .dg-card,
body.is-open-layout.xa-night .tr-card,
body.is-open-layout.xa-night .card:not(.recap),
body.is-open-layout.xa-night .ex-card,
body.is-open-layout.xa-night .drill{
  box-shadow:0 8px 24px rgba(0,0,0,.24);
}
/* 统一节奏层：消除子卡片残留 margin-top 叠加，按「卡↔卡(22) / 文→卡(26) / 任意→新小节(38)」分层留白（零嵌套 :has()） */
body.is-open-layout .edge-unit .ear-host{margin-top:0!important;margin-bottom:0!important}
body.is-open-layout .edge-unit{margin-bottom:22px}
body.is-open-layout .edge-unit:has(.on-sec){margin-bottom:26px}
body.is-open-layout .edge-unit:has(+ .edge-unit .on-sec){margin-bottom:38px}
body.is-open-layout .edge-unit:last-of-type{margin-bottom:24px}
body.is-open-layout .card:not(.recap) > .lbl,
body.is-open-layout .dg-head .lbl,
body.is-open-layout .ex-card > .lbl{color:var(--ui-eyebrow,var(--accent))}
body.is-open-layout .card.recap .lbl,
body.is-open-layout .tip .lbl{color:var(--on-accent)!important;opacity:.88}

@media (max-width:1180px){
  body.is-open-layout .app{grid-template-columns:minmax(0,var(--read-max,760px));justify-content:center;padding:0 24px}
  body.is-open-layout .app > main{grid-column:1}
}
@media (max-width:860px){
  .side-edge-zone{display:none!important}
  body.is-open-layout .app{padding:0 18px}
  body.is-open-layout .app > main{padding:18px 0 64px}
  body.is-open-layout .edge-unit{margin-bottom:18px}
  body.is-open-layout .edge-unit:has(.on-sec){margin-bottom:22px}
  body.is-open-layout .edge-unit:has(+ .edge-unit .on-sec){margin-bottom:30px}
  /* 移动端 / 触屏：Apple Books 式底部圆角目录面板，绝不与 iOS 左缘返回冲突 */
  body.is-open-layout .side{
    display:block!important;
    left:0;right:0;top:auto;bottom:0;width:100%;height:auto;max-height:76vh;
    padding:8px 16px calc(22px + env(safe-area-inset-bottom,0px));
    border:0;border-top:1.5px solid var(--lab-border-soft);
    border-radius:22px 22px 0 0;margin:0;
    box-shadow:0 -12px 36px rgba(0,0,0,.2);
    transform:translate3d(0,105%,0);
  }
  body.is-open-layout.is-side-open .side{transform:translate3d(0,0,0)}
  body.is-open-layout .side-sheet-grab{display:flex}
  body.is-open-layout .side .tree,
  body.is-open-layout .side .grp{display:block!important}
}
@media (hover:none){
  .side-edge-zone{display:none!important}
}

/* ── Stripe Docs × Craft 开放叙事正文排版（零外框直铺 + 舒展栏宽 + 清晰亲疏节奏） ── */
.on-sec{
  max-width:100%;margin:0;padding:0;
}
.on-sec-top{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:14px;padding-right:36px;
}
.on-sec-no{
  font:800 11.5px var(--sans);letter-spacing:.09em;color:var(--ui-eyebrow,var(--accent));
  text-transform:uppercase;margin-bottom:5px;opacity:.95;
}
.on-sec h2{
  margin:0!important;font:800 clamp(20px,2.4vw,24px)/1.36 var(--round)!important;color:var(--ink);
  letter-spacing:-.018em;
}
.on-p{
  margin:0 0 15px;font-size:var(--read-fs,16px);line-height:1.88;letter-spacing:.012em;
  color:color-mix(in srgb,var(--ink) 86%,var(--bg));
}
.on-p:last-child,
.on-p:has(+ .gl-stack:last-child){margin-bottom:0}
.on-sec strong{font-weight:700;color:var(--ink)}
.on-sec code.ic{
  background:color-mix(in srgb,var(--ink) 6%,transparent);
  border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);
  border-radius:5px;padding:1px 5.5px;
  font-weight:600;font-size:.88em;letter-spacing:0;
  color:var(--ink);
}
.xa-night .on-sec code.ic{
  background:color-mix(in srgb,var(--ink) 10%,transparent);
  border-color:color-mix(in srgb,var(--ink) 15%,transparent);
  color:var(--ink);
}

/* 无框清爽编号要点（直接落在画布上，以序号圆徽与留白分层，杜绝框套框） */
.on-list,.on-ulist{
  list-style:none;margin:14px 0 16px;padding:0;
  display:flex;flex-direction:column;gap:10px;
}
.on-list:last-child,.on-ulist:last-child{margin-bottom:0}
.on-list li{
  display:grid;grid-template-columns:24px minmax(0,1fr);gap:12px;align-items:baseline;
  padding:2px 0;
  font-size:calc(var(--read-fs,16px) - .3px);line-height:1.9;letter-spacing:.012em;
  color:color-mix(in srgb,var(--ink) 87%,var(--bg));
}
.on-list-num{
  display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;
  background:color-mix(in srgb,var(--ui-badge-ink,var(--accent)) 14%,transparent);
  color:var(--ui-badge-ink,var(--accent));
  font:800 12px/1 ui-monospace,monospace;
}
.xa-night .on-list-num{
  background:color-mix(in srgb,var(--ui-badge-ink,var(--accent)) 20%,transparent);
  color:var(--ui-badge-ink,var(--accent));
}
.on-ulist li{
  position:relative;padding-left:18px;
  font-size:calc(var(--read-fs,16px) - .3px);line-height:1.9;letter-spacing:.012em;
  color:color-mix(in srgb,var(--ink) 87%,var(--bg));
}
.on-ulist li::before{
  content:"";position:absolute;left:3px;top:.74em;width:6px;height:6px;border-radius:50%;
  background:var(--ui-badge-ink,var(--accent));opacity:.85;
}

/* ── 克制行内原词夹注（每段 ≤ 2 处，单层独立样式，禁嵌套在 code 内） ── */
.gl-anchor{
  display:inline-flex;align-items:baseline;gap:4px;
  padding:0 5px 1px;margin:0 1px;border:0;border-radius:6px;
  background:color-mix(in srgb,var(--accent) 8%,transparent);
  color:var(--accent);font:800 .95em/1.5 var(--sans);cursor:pointer;
  border-bottom:1.5px dotted color-mix(in srgb,var(--accent) 72%,transparent);
  vertical-align:baseline;
}
.gl-anchor.is-code{
  font:700 .88em/1.46 ui-monospace,SFMono-Regular,Menlo,monospace;
  padding:1px 7px;border:1px dashed color-mix(in srgb,var(--accent) 52%,transparent);
  background:color-mix(in srgb,var(--accent) 8%,var(--lab-surface));
}
.gl-anchor:hover{background:color-mix(in srgb,var(--accent) 16%,transparent)}
.gl-anchor.is-open{background:var(--accent-soft);border-bottom-style:solid}
.gl-anchor.is-code.is-open{border-style:solid;border-color:var(--accent)}
.gl-plus{display:inline-block;position:relative;width:8px;height:8px;flex:0 0 auto;transform:translateY(-1px)}
.gl-plus::before,.gl-plus::after{
  content:"";position:absolute;left:0;top:3.5px;width:8px;height:1.5px;
  background:currentColor;border-radius:2px;
  transition:transform var(--dur-spring) var(--ease-spring),opacity var(--dur-fast) var(--ease-out);
}
.gl-plus::after{transform:rotate(90deg)}
.gl-anchor.is-open .gl-plus::after{transform:rotate(0deg);opacity:0}

/* 外框随动折展夹注（无底边腰斩，收起态严格 0px 占位避免撑出大空白） */
.gl-stack{margin:0;display:flex;flex-direction:column}
.gl-fold{--cf-bg:var(--lab-surface-2);--cf-border:var(--lab-border-soft);--cf-r:13px}
.gl-fold.is-open{margin:6px 0 12px}
.gl-fold.is-ping{--cf-bg:var(--accent-soft);--cf-border:var(--accent)}
.gl-card-inner{padding:12px 16px}
.gl-card-hd{display:flex;align-items:center;gap:8px;margin-bottom:5px}
.gl-dot{width:7px;height:7px;border-radius:50%;background:var(--accent);flex:0 0 auto}
.gl-card-hd strong{font:800 13.5px var(--sans);color:var(--ink)}
.gl-close{
  margin-left:auto;border:0;background:transparent;color:var(--ink2);
  font:700 12px var(--sans);cursor:pointer;padding:2px 6px;border-radius:6px;
}
.gl-close:hover{color:var(--ink);background:var(--lab-surface)}
.gl-card-inner p{margin:0;font-size:14.5px;line-height:1.88;color:var(--ink)}

/* ── 多问一句（直接复用关键术语展开栏 .gl-fold 的柔面、圆点与外框随动折展语法） ── */
.on-curios{margin-top:18px;display:flex;flex-direction:column;gap:10px}
.on-fold{
  margin:0;border-radius:var(--cf-r,13px);
  background:var(--lab-surface-2);
  box-shadow:inset 0 0 0 1.5px var(--lab-border-soft);
  transition:box-shadow var(--dur-mid) var(--ease-out),background-color var(--dur-mid) var(--ease-out);
}
.on-fold:hover{
  box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 44%,var(--lab-border-soft));
}
.on-fold.is-open{
  background:var(--lab-surface-2);
  box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 36%,var(--lab-border-soft));
}
.on-fold-btn{
  width:100%;text-align:left;border:0;background:transparent;cursor:pointer;
  display:flex;align-items:center;gap:10px;padding:11px 16px;min-height:44px;
  font:700 14px/1.55 var(--sans);color:var(--ink);
}
.on-fold-btn .gl-dot{
  opacity:.78;
  transition:opacity var(--dur-fast) var(--ease-out),transform var(--dur-spring) var(--ease-spring);
}
.on-fold.is-open > .on-fold-btn .gl-dot{opacity:1;transform:scale(1.18)}
.on-fold-q{flex:1;min-width:0}
.on-fold-state{
  flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;
  font:700 12px/1 var(--sans);color:var(--ink2);
  padding:2px 6px;border-radius:6px;
  transition:color var(--dur-fast) var(--ease-out),background-color var(--dur-fast) var(--ease-out);
}
.on-fold:hover > .on-fold-btn .on-fold-state{color:var(--ink);background:var(--lab-surface)}
.on-fold.is-open > .on-fold-btn .on-fold-state{color:var(--ink2);background:transparent}
.on-fold.is-open:hover > .on-fold-btn .on-fold-state{color:var(--ink);background:var(--lab-surface)}
.on-fold.is-open > .on-fold-btn .gl-plus::after{transform:rotate(0deg);opacity:0}
.on-fold-body > .smooth-fold-in{padding:0}
.on-fold-pad{
  padding:2px 16px 14px 33px;
  opacity:0;transform:translate3d(0,-4px,0);
  transition:opacity 200ms var(--ease-out),transform var(--dur-mid) var(--ease-fold);
}
.on-fold.is-open > .on-fold-body > .smooth-fold-in > .on-fold-pad{
  opacity:1;transform:translate3d(0,0,0);
  transition:opacity 240ms var(--ease-out) 45ms,transform var(--dur-fold) var(--ease-fold) 20ms;
}
.on-fold-pad p{margin:0;font-size:14.5px;line-height:1.88;color:var(--ink)}

/* ── 交互舞台通用壳（只给真正可交互的模块用纸面舞台） ── */
.on-widget{
  margin:22px 0 26px;padding:20px 22px;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:4px 4px 0 var(--line);
}
.on-w-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.on-kicker{font:800 11.5px ui-monospace,monospace;color:var(--ui-eyebrow,var(--accent));margin-bottom:4px}
.on-w-head h3{margin:0 0 4px;font:800 18px/1.35 var(--round);color:var(--ink)}
.on-hint{margin:0;font-size:13.5px;color:var(--ink2);line-height:1.65}

.on-mini-seg{
  display:inline-flex;padding:3px;gap:3px;background:var(--lab-surface-2);
  border:1.5px solid var(--line);border-radius:10px;--thumb-r:7px;
}
.on-mini-seg button{
  border:0;background:transparent;color:var(--ink2);font:700 12px var(--sans);
  padding:5px 11px;border-radius:7px;cursor:pointer;white-space:nowrap;
}
.on-mini-seg button.is-on{color:var(--on-accent);font-weight:800}
.on-mini-seg:not(.has-thumb) button.is-on{background:var(--accent)}
.on-view{display:none}
.on-view.is-on{display:block;animation:lab-swap-in 280ms var(--ease-fold) both}

/* ── 拆解代码（逐词拆解 / 对照 Python / 删词看报错） ── */
.on-code-stage{
  padding:15px 18px;border-radius:13px;border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface-2);font:600 14px/2.25 ui-monospace,SFMono-Regular,Menlo,monospace;
  overflow-x:auto;
}
.on-cline{white-space:pre}
.on-lno{display:inline-block;width:22px;color:var(--ink2);opacity:.65;-webkit-user-select:none;user-select:none}
.on-punc{color:var(--ink2)}
.on-tok{
  display:inline-block;padding:1px 8px;margin:1px 0;
  border:1.5px solid var(--lab-border-soft);border-radius:8px;
  background:var(--lab-surface);color:var(--ink);
  font:700 13.5px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;cursor:pointer;
}
.on-tok:hover{border-color:var(--accent);transform:translateY(-1px)}
.on-tok.is-on{background:var(--accent);color:var(--on-accent);border-color:var(--line);box-shadow:2px 2px 0 var(--line)}
.xa-night .on-tok.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}

.on-tok-panel{
  margin-top:14px;padding:16px 18px;border-radius:13px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
}
.on-tp-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.on-tp-code{font:800 16.5px ui-monospace,monospace;color:var(--accent)}
.on-tp-role{font:700 12px var(--sans);color:var(--ink2)}
.on-tp-short{margin:0 0 10px;font:700 15px/1.75 var(--sans);color:var(--ink)}
.on-tp-row{margin:8px 0;font-size:14.5px;line-height:1.85;color:var(--ink)}
.on-tp-row b{color:var(--accent)}

.on-cmp-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px}
.on-cmp-box{background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);border-radius:12px;overflow:hidden}
.on-cmp-lbl{padding:7px 12px;font:800 12px var(--sans);color:var(--ink2);border-bottom:1px solid var(--lab-border-soft)}
.on-cmp-box pre{margin:0;padding:12px 13px;font:600 12.5px/1.7 ui-monospace,SFMono-Regular,Menlo,monospace;overflow-x:auto;color:var(--ink)}
.on-cmp-note{margin:12px 0 0;font-size:14.5px;line-height:1.85;color:var(--ink)}

.on-breaker-bar{
  padding:15px 16px;border-radius:12px;background:var(--lab-surface-2);
  border:1.5px solid var(--lab-border-soft);font:600 14px/2.3 ui-monospace,monospace;overflow-x:auto;
}
.on-del-btn{
  display:inline-flex;align-items:center;gap:5px;padding:2px 9px;margin:2px 0;
  border-radius:8px;border:1.5px solid var(--line);background:var(--lab-surface);
  color:var(--ink);font:700 13.5px ui-monospace,monospace;cursor:pointer;
}
.on-del-btn em{font:700 10.5px var(--sans);color:var(--primary-ink);font-style:normal;opacity:.85}
.on-del-btn.is-struck{text-decoration:line-through;opacity:.6;border-style:dashed;background:var(--primary-bg)}
.on-term{
  margin-top:12px;padding:13px 15px;border-radius:12px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
  font-size:14px;line-height:1.8;color:var(--ink);
}
.on-term-idle{color:var(--ink2)}
.on-err-line{
  margin:6px 0 8px;padding:8px 10px;border-radius:8px;
  background:var(--primary-bg);color:var(--primary-ink);font:700 12.5px/1.55 ui-monospace,monospace;overflow-x:auto;
}

/* ── 去掉前提试试（三公理/核心法则 + 外框随动折展结果） ── */
.on-ax-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0 0 16px}
.on-ax-card{padding:15px 16px;border-radius:14px;background:var(--lab-surface);border:1.5px solid var(--lab-border-soft)}
.on-ax-en{font:800 12px ui-monospace,monospace;color:var(--accent)}
.on-ax-zh{font:800 16px var(--round);color:var(--ink);margin:3px 0 8px}
.on-ax-math{padding:8px 6px;text-align:center;background:var(--lab-surface-2);border-radius:9px;margin-bottom:8px;overflow-x:auto}
.on-ax-card p{margin:0;font-size:13.5px;line-height:1.68;color:var(--ink2)}

.on-nv-card{margin:0;padding:16px 18px;border-radius:16px;background:var(--lab-surface);border:1.5px solid var(--lab-border-soft)}
.on-nv-btns{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.on-nv-btn{
  display:flex;align-items:center;justify-content:space-between;gap:12px;text-align:left;
  padding:11px 14px;border-radius:12px;border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface-2);color:var(--ink);font:700 14px/1.55 var(--sans);cursor:pointer;
}
.on-nv-btn em{font:800 12px var(--sans);font-style:normal;color:var(--accent);white-space:nowrap}
.on-nv-btn:hover{border-color:var(--line)}
.on-nv-btn.is-on{border-color:var(--primary);background:var(--primary-bg)}
.on-nv-btn.is-on em{color:var(--primary-ink)}
.on-nv-fold{--cf-bg:var(--lab-surface-2);--cf-border:var(--primary);--cf-r:12px}
.on-nv-fold.is-open{margin-top:12px}
.on-nv-inner{padding:13px 16px}
.on-nv-crash{font:700 14px/1.8 var(--sans);color:var(--primary-ink);margin-bottom:7px}
.on-nv-lesson{font:600 14px/1.85 var(--sans);color:var(--ink)}

/* ── 英文证明依据交互 ── */
.on-pf-lines{display:flex;flex-direction:column;gap:8px}
.on-pf-row{
  display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:10px;align-items:center;
  padding:10px 12px;border-radius:11px;background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);
}
.on-pf-step{font:800 11.5px ui-monospace,monospace;color:var(--ink2)}
.on-pf-txt{font-size:14.5px;line-height:1.78;color:var(--ink)}
.on-pf-tag{
  border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface);
  color:var(--accent);font:800 12px ui-monospace,monospace;padding:5px 11px;cursor:pointer;white-space:nowrap;
}
.on-pf-tag.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .on-pf-tag.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.on-pf-note{
  margin-top:12px;padding:13px 16px;border-radius:12px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
  font-size:14.5px;line-height:1.85;color:var(--ink);
}

/* ── 批改找错（洁净手批卷面 + 原地错改对照 + 外框随动折展） ── */
.cl-paper{
  margin:22px 0 26px;border-radius:18px;background:var(--lab-surface);
  border:2px solid var(--line);box-shadow:4px 4px 0 var(--line);
}
.cl-paper > .ear-drawer-fold.is-open{margin:10px 18px 10px}
.cl-paper.is-quiet-host > .ear-drawer-fold{
  margin:0!important;padding:0 48px 0 18px;
  background:var(--lab-surface-2);border-radius:16px 16px 0 0;
}
.cl-paper.is-quiet-host > .ear-drawer-fold.is-open{
  margin:0!important;padding:10px 48px 6px 18px;
  border-bottom:1px dashed var(--lab-border-soft);
}
.cl-paper.is-quiet-host > .ear-drawer-fold.is-open + .cl-paper-hd{border-radius:0}
.cl-paper.is-quiet-host .ear-drawer .ear-act{background:var(--lab-surface)}
.cl-paper-hd{
  display:flex;flex-direction:column;gap:12px;border-radius:16px 16px 0 0;
  padding:16px 20px;background:var(--lab-surface-2);border-bottom:1.5px solid var(--lab-border-soft);
}
.cl-hd-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.cl-hd-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cl-hd-acts{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.cl-doc-title{font:800 15.5px ui-monospace,monospace;color:var(--ink)}
.cl-paper.is-math .cl-doc-title{font:800 16.5px var(--round);letter-spacing:.01em}
.cl-doc-meta{font:600 12.5px var(--sans);color:var(--ink2);margin-top:3px}
.cl-act-btn{
  border:1.5px solid var(--lab-border-soft);border-radius:999px;background:var(--lab-surface);
  color:var(--ink2);font:700 12px var(--sans);padding:5px 12px;cursor:pointer;
}
.cl-act-btn:hover{border-color:var(--line);color:var(--ink);background:var(--lab-surface-3)}
.cl-score{
  display:inline-flex;align-items:center;padding:4px 12px;border-radius:999px;
  background:var(--primary-bg);color:var(--primary-ink);border:1px solid color-mix(in srgb,var(--primary) 55%,transparent);
  font:800 12.5px var(--sans);transition:transform var(--dur-spring) var(--ease-spring),background var(--dur-fast) var(--ease-out);
}
.cl-score.is-done{background:var(--accent-soft);color:var(--accent);border-color:var(--accent)}
.cl-score.is-bump{transform:scale(1.09)}

.cl-pane{display:none}
.cl-pane.is-on{display:block;animation:lab-swap-in 280ms var(--ease-fold) both}

.cl-lines{display:flex;flex-direction:column}
.cl-row{border-bottom:1px dashed color-mix(in srgb,var(--lab-border-soft) 72%,transparent)}
.cl-row:last-child{border-bottom:0}
.cl-line-btn{
  width:100%;border:0;background:transparent;text-align:left;cursor:pointer;
  display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:baseline;padding:0;color:var(--ink);
  transition:background-color var(--dur-fast) var(--ease-out);
}
.cl-line-btn:hover{background:color-mix(in srgb,var(--accent) 5%,transparent)}
.cl-lno{
  padding:14px 12px 14px 14px;text-align:right;
  font:700 12.5px ui-monospace,monospace;color:var(--ink2);opacity:.65;-webkit-user-select:none;user-select:none;
  border-right:1.5px solid var(--lab-border-soft);
}
.cl-paper.is-math .cl-lno{border-right-color:color-mix(in srgb,var(--primary) 30%,var(--lab-border-soft))}
.cl-text{padding:13px 16px;min-width:0}
.cl-paper.is-code .cl-text{font:600 14px/1.8 ui-monospace,SFMono-Regular,Menlo,monospace;overflow-x:auto}
.cl-paper.is-code .cl-text code{border:0;background:transparent;padding:0;font:inherit;color:inherit;white-space:pre-wrap;word-break:break-word}
.cl-paper.is-math .cl-text{font:600 15.5px/1.9 var(--sans);color:var(--ink)}
.cl-text-inner{position:relative;display:inline}
.cl-row.is-caught .cl-text-inner{
  color:var(--ink2);
  background-image:linear-gradient(var(--primary),var(--primary));
  background-repeat:no-repeat;background-position:0 54%;background-size:100% 2px;
  animation:cl-strike 420ms var(--ease-fold) both;
}
@keyframes cl-strike{from{background-size:0% 2px}to{background-size:100% 2px}}
.cl-mark{
  margin:0 16px 0 6px;padding:2px 9px;border-radius:999px;white-space:nowrap;
  font:700 11.5px var(--sans);color:var(--ink2);opacity:0;transform:translateX(-4px);
  transition:opacity var(--dur-fast) var(--ease-out),transform var(--dur-fast) var(--ease-out),background var(--dur-fast) var(--ease-out);
}
.cl-line-btn:hover .cl-mark,.cl-line-btn:focus-visible .cl-mark{opacity:.78;transform:translateX(0);background:var(--lab-surface-2)}
.cl-row.is-checked-ok .cl-mark{opacity:1;transform:translateX(0);background:var(--accent-soft);color:var(--accent)}
.cl-row.is-caught .cl-mark{opacity:1;transform:translateX(0);background:var(--primary-bg);color:var(--primary-ink);border:1px solid color-mix(in srgb,var(--primary) 50%,transparent)}

.cl-inline-fix{
  margin:0 18px 0 62px;
  --cf-bg:var(--accent-soft);--cf-border:color-mix(in srgb,var(--accent) 45%,transparent);--cf-r:11px;
}
.cl-inline-fix.is-open{margin-bottom:12px}
.cl-diff-inner{padding:10px 14px}
.cl-diff-code{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;font:700 14px/1.7 ui-monospace,monospace;color:var(--ink)}
.cl-paper.is-math .cl-diff-code{font:700 14.5px/1.8 var(--sans)}
.cl-diff-code code{border:0;background:transparent;padding:0;font:inherit;color:inherit}
.cl-diff-k{flex:0 0 auto;font:800 11px var(--sans);padding:1px 7px;border-radius:999px;background:var(--accent);color:var(--on-accent)}
.xa-night .cl-diff-k{background:var(--night-pill-bg,var(--accent-deep))}
.cl-diff-note{margin:5px 0 0;font-size:13px;line-height:1.75;color:var(--ink2)}

.cl-drawer{
  margin:0 18px 0 62px;
  --cf-bg:var(--lab-surface-2);--cf-border:var(--lab-border-soft);--cf-r:13px;
}
.cl-drawer.is-clean-drawer{--cf-bg:var(--accent-soft);--cf-border:color-mix(in srgb,var(--accent) 42%,transparent)}
.cl-drawer.is-open{margin-bottom:14px}
.cl-diag-inner,.cl-ok-inner{padding:13px 16px}
.cl-ok-inner{font-size:14px;line-height:1.8;color:var(--ink)}
.cl-diag-q{font-size:14.5px;line-height:1.75;color:var(--ink);margin-bottom:10px}
.cl-diag-q strong{color:var(--primary-ink)}
.cl-diag-opts{display:flex;flex-direction:column;gap:7px}
.cl-diag-fb{margin-top:9px;font-size:14px;line-height:1.75;color:var(--ink);min-height:4px}
.cl-opt{
  display:flex;align-items:flex-start;gap:10px;text-align:left;
  padding:10px 13px;border-radius:11px;border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface);color:var(--ink);font:600 14px/1.65 var(--sans);cursor:pointer;
}
.cl-opt:hover{border-color:var(--line);background:var(--lab-surface-2)}
.cl-opt-k{
  flex:0 0 auto;width:22px;height:22px;border-radius:50%;
  display:grid;place-items:center;font:800 12px ui-monospace,monospace;
  background:var(--lab-surface-2);border:1.5px solid var(--line);color:var(--ink);
}
.cl-opt.is-right{border-color:var(--accent);background:var(--accent-soft)}
.cl-opt.is-wrong{border-color:var(--primary);background:var(--primary-bg)}

.cl-clean-wrap{padding:18px 22px 22px}
.cl-clean-k{font:800 13px var(--sans);color:var(--accent);margin-bottom:10px}
.cl-gold-pre{
  margin:0;padding:16px 18px;border-radius:13px;background:var(--lab-surface-2);
  border:1.5px solid var(--lab-border-soft);overflow-x:auto;
  font:600 14px/1.85 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);
}
.cl-gold-pre.is-math-pre{font:600 15px/1.95 var(--sans);white-space:pre-wrap}

@media (max-width:860px){
  .on-cmp-grid,.on-ax-grid{grid-template-columns:minmax(0,1fr)}
  .on-pf-row{grid-template-columns:minmax(0,1fr);gap:6px}
  .on-pf-tag{justify-self:start}
  .cl-line-btn{grid-template-columns:36px minmax(0,1fr)}
  .cl-lno{padding:13px 8px 13px 6px}
  .cl-text{padding:12px}
  .cl-mark{grid-column:2;justify-self:start;margin:0 0 10px 12px}
  .cl-inline-fix,.cl-drawer{margin-left:12px;margin-right:12px}
  .on-sec-tools{opacity:.85}
}
`;

export function renderNarrativeBlock(b, blockIdx, { rich, hrich }) {
  const parasHtml = (b.paragraphs || [])
    .map((p, pi) => {
      const gMap = {};
      (p.glosses || []).forEach((g) => {
        gMap[g.key] = g;
      });
      const tokens = [];
      const tokenize = (str) =>
        String(str || "").replace(/\{\{(\w+)\}\}/g, (_, key) => {
          const idx = tokens.length;
          tokens.push(key);
          return `⟦GL:${idx}⟧`;
        });
      const hydrateTokens = (htmlStr) => {
        let out = htmlStr;
        tokens.forEach((key, idx) => {
          const g = gMap[key];
          const uid = `b${blockIdx}-p${pi}-${key}`;
          const label = g ? g.inline || g.label : key;
          const isCode = !!(g && g.isCode);
          const btn = `<button type="button" class="gl-anchor${isCode ? " is-code" : ""}" data-gl-key="${esc(uid)}" data-press aria-expanded="false"><span>${isCode ? esc(label) : hrich(label)}</span><i class="gl-plus" aria-hidden="true"></i></button>`;
          out = out.replace(`⟦GL:${idx}⟧`, btn);
        });
        return out;
      };

      const rawText = String(p.text || "");
      const lines = rawText.split("\n").map((s) => s.trim()).filter(Boolean);
      const hasStructuredList = lines.length > 1 && lines.some((ln) => /^\d+\.\s+/.test(ln) || /^[-•]\s+/.test(ln));
      let bodyHtml = "";
      if (hasStructuredList) {
        const chunks = [];
        let curType = null;
        let curItems = [];
        const flush = () => {
          if (!curItems.length) return;
          if (curType === "ol") {
            chunks.push(`<ol class="on-list">${curItems.map((it) => `<li><span class="on-list-num">${it.num}</span><div>${hydrateTokens(rich(tokenize(it.txt)))}</div></li>`).join("")}</ol>`);
          } else if (curType === "ul") {
            chunks.push(`<ul class="on-ulist">${curItems.map((it) => `<li>${hydrateTokens(rich(tokenize(it.txt)))}</li>`).join("")}</ul>`);
          }
          curType = null;
          curItems = [];
        };
        for (const ln of lines) {
          const mNum = ln.match(/^(\d+)\.\s+([\s\S]+)$/);
          const mBul = ln.match(/^[-•]\s+([\s\S]+)$/);
          if (mNum) {
            if (curType && curType !== "ol") flush();
            curType = "ol";
            curItems.push({ num: mNum[1], txt: mNum[2] });
          } else if (mBul) {
            if (curType && curType !== "ul") flush();
            curType = "ul";
            curItems.push({ txt: mBul[1] });
          } else {
            flush();
            chunks.push(`<p class="on-p">${hydrateTokens(rich(tokenize(ln)))}</p>`);
          }
        }
        flush();
        bodyHtml = chunks.join("");
      } else {
        bodyHtml = `<p class="on-p">${hydrateTokens(rich(tokenize(rawText)))}</p>`;
      }

      const glossStack = (p.glosses || []).length
        ? `<div class="gl-stack">${p.glosses
            .map((g) => {
              const uid = `b${blockIdx}-p${pi}-${g.key}`;
              return `
              <div class="smooth-fold is-card-fold gl-fold" data-gl-box="${esc(uid)}">
                <div class="smooth-fold-in">
                  <div class="gl-card-inner">
                    <div class="gl-card-hd">
                      <span class="gl-dot" aria-hidden="true"></span>
                      <strong>${hrich(g.label)}</strong>
                      <button type="button" class="gl-close" data-gl-close="${esc(uid)}" data-press aria-label="收起补充">收起</button>
                    </div>
                    <p>${rich(g.body)}</p>
                  </div>
                </div>
              </div>`;
            })
            .join("")}</div>`
        : "";

      return `${bodyHtml}${glossStack}`;
    })
    .join("");

  const curiosHtml = (b.curiosities || []).length
    ? `<div class="on-curios">${b.curiosities
        .map(
          (c) => `
          <div class="on-fold" data-on-fold data-deep-fold>
            <button type="button" class="on-fold-btn" data-on-fold-btn aria-expanded="false">
              <span class="gl-dot" aria-hidden="true"></span>
              <span class="on-fold-q">${hrich(c.q)}</span>
              <span class="on-fold-state"><span data-on-fold-lbl>展开</span><i class="gl-plus" aria-hidden="true"></i></span>
            </button>
            <div class="smooth-fold on-fold-body" data-on-fold-body>
              <div class="smooth-fold-in">
                <div class="on-fold-pad"><p>${rich(c.a)}</p></div>
              </div>
            </div>
          </div>`
        )
        .join("")}</div>`
    : "";

  return `<section class="on-sec" data-on-sec="${blockIdx}">
    <div class="on-sec-top">
      <div>
        ${b.label ? `<div class="on-sec-no">${esc(b.label)}</div>` : ""}
        ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      </div>
    </div>
    ${parasHtml}
    ${curiosHtml}
  </section>`;
}

export function renderCodeDissectBlock(b, { rich, hrich }) {
  const defaultTok = (b.tokens || []).find((t) => t.defaultOn) || (b.tokens || [])[0];
  const tokMap = new Map((b.tokens || []).map((t) => [t.id, t]));

  const linesHtml = (b.lines || [])
    .map((ln, idx) => {
      const rendered = String(ln).replace(/\{\{([\w-]+)\}\}/g, (_, id) => {
        const t = tokMap.get(id);
        if (!t) return esc(id);
        const on = defaultTok && t.id === defaultTok.id ? " is-on" : "";
        return `<button type="button" class="on-tok${on}" data-on-tok="${esc(t.id)}" data-press>${esc(t.code)}</button>`;
      });
      return `<div class="on-cline"><span class="on-lno">${idx + 1}</span>${rendered}</div>`;
    })
    .join("");

  const renderedTokens = (b.tokens || []).map((t) => ({
    id: t.id,
    code: t.code,
    role: t.role || "",
    short: rich(t.short || ""),
    why: rich(t.why || ""),
    python: t.python ? rich(t.python) : "",
    depth: t.depth ? rich(t.depth) : "",
  }));

  const hasCompare = Boolean(b.compare && b.compare.py && b.compare.java);
  const hasBreaker = Array.isArray(b.breaker) && b.breaker.length > 0;
  const showSeg = hasCompare || hasBreaker;

  return `
  <section class="on-widget" data-on-dissect data-default-tok="${esc(defaultTok ? defaultTok.id : "")}">
    <div class="on-w-head">
      <div>
        <div class="on-kicker">${esc(b.label || "拆解这段代码")}</div>
        <h3>${hrich(b.title || "点击代码里的任意一个词，看它为什么存在")}</h3>
        ${b.hint ? `<p class="on-hint">${rich(b.hint)}</p>` : ""}
      </div>
      ${
        showSeg
          ? `<div class="on-mini-seg" data-on-wb-seg data-slide-group data-slide-clip role="tablist" aria-label="切换代码视图">
        <button type="button" class="is-on" data-on-view="dissect" data-press role="tab" aria-selected="true">逐词拆解</button>
        ${hasCompare ? `<button type="button" data-on-view="compare" data-press role="tab" aria-selected="false">对照 Python</button>` : ""}
        ${hasBreaker ? `<button type="button" data-on-view="breaker" data-press role="tab" aria-selected="false">删词看报错</button>` : ""}
      </div>`
          : ""
      }
    </div>

    <div class="on-view is-on" data-on-pane="dissect">
      <div class="on-code-stage" role="group" aria-label="可点击代码词块">${linesHtml}</div>
      <div class="on-tok-panel" data-on-panel aria-live="polite"></div>
      <script type="application/json" data-on-tokens>${JSON.stringify(renderedTokens).replace(/</g, "\\u003c")}</script>
    </div>

    ${
      hasCompare
        ? `<div class="on-view" data-on-pane="compare">
      <div class="on-cmp-grid">
        <div class="on-cmp-box">
          <div class="on-cmp-lbl">${esc(b.compare.pyLabel || "Python（平时藏起来的等价结构）")}</div>
          <pre><code>${highlightCodeBlock(b.compare.py, "python")}</code></pre>
        </div>
        <div class="on-cmp-box">
          <div class="on-cmp-lbl">${esc(b.compare.javaLabel || "Java（全部显式写出）")}</div>
          <pre><code>${highlightCodeBlock(b.compare.java, "java")}</code></pre>
        </div>
      </div>
      ${b.compare.bridge ? `<p class="on-cmp-note">${rich(b.compare.bridge)}</p>` : ""}
    </div>`
        : ""
    }

    ${
      hasBreaker
        ? `<div class="on-view" data-on-pane="breaker">
      <div data-on-breaker>
        <div class="on-breaker-bar">
          ${b.breakerLead ? `<span class="on-punc">${esc(b.breakerLead)}</span><br>` : ""}
          ${b.breaker
            .map(
              (p) =>
                `<button type="button" class="on-del-btn" data-press data-b-stage="${esc(p.stage)}" data-b-err="${esc(p.err)}" data-b-exp="${esc(rich(p.explain))}"><span>${esc(p.code)}</span><em>× 删掉试试</em></button>`
            )
            .join(" ")}
          ${b.breakerTail ? ` <span class="on-punc">${esc(b.breakerTail)}</span>` : ""}
        </div>
        <div class="on-term" data-on-breaker-out aria-live="polite">
          <span class="on-term-idle">点上面任意一个词，假装把它删掉，看看编译期或运行期会报什么错。</span>
        </div>
      </div>
    </div>`
        : ""
    }
  </section>`;
}

export function renderPremiseTestBlock(b, { K, rich, hrich }) {
  const axiomsHtml = Array.isArray(b.axioms) && b.axioms.length
    ? `<div class="on-ax-grid">${b.axioms
        .map(
          (ax) => `
        <div class="on-ax-card">
          <div class="on-ax-en">${esc(ax.en)}</div>
          <div class="on-ax-zh">${esc(ax.zh)}</div>
          ${ax.math ? `<div class="on-ax-math">${K(ax.math, false)}</div>` : ""}
          <p>${rich(ax.desc || "")}</p>
        </div>`
        )
        .join("")}</div>`
    : "";

  const trialsHtml = Array.isArray(b.trials) && b.trials.length
    ? `<div class="on-nv-card" data-on-naive>
      <div class="on-kicker">${esc(b.label || "去掉前提试试")}</div>
      ${b.title ? `<div style="font:800 15.5px/1.4 var(--round);color:var(--ink);margin-bottom:4px">${hrich(b.title)}</div>` : ""}
      <div class="on-nv-btns">
        ${b.trials
          .map(
            (tr, ti) => `
          <button type="button" class="on-nv-btn" data-on-nv="${ti}" data-press>
            <span>${hrich(tr.label)}</span>
            <em>试试 →</em>
          </button>`
          )
          .join("")}
      </div>
      <div class="smooth-fold is-card-fold on-nv-fold" data-on-nv-fold>
        <div class="smooth-fold-in">
          <div class="on-nv-inner" data-on-nv-out aria-live="polite"></div>
        </div>
      </div>
      <script type="application/json" data-on-nv-data>${JSON.stringify(
        b.trials.map((t) => ({ crash: rich(t.crash), lesson: rich(t.lesson) }))
      ).replace(/</g, "\\u003c")}</script>
    </div>`
    : "";

  return `<section class="on-premise-wrap">${axiomsHtml}${trialsHtml}</section>`;
}

export function renderProofStepsBlock(b, { rich, hrich }) {
  const noteMap = {};
  (b.steps || []).forEach((st) => {
    noteMap[st.key] = rich(st.note || "");
  });
  const firstKey = b.steps && b.steps[0] ? b.steps[0].key : "";

  return `
  <section class="on-widget" data-on-proof data-first-pf="${esc(firstKey)}">
    <div class="on-w-head">
      <div>
        <div class="on-kicker">${esc(b.label || "英文证明依据")}</div>
        <h3>${hrich(b.title || "点击每一步的英文依据标签，看它为什么能拿满分")}</h3>
        ${b.problem ? `<p class="on-hint">${rich(b.problem)}</p>` : ""}
      </div>
    </div>
    <div class="on-pf-lines">
      ${(b.steps || [])
        .map(
          (st, idx) => `
        <div class="on-pf-row">
          <span class="on-pf-step">${esc(st.step)}</span>
          <div class="on-pf-txt">${rich(st.text)}</div>
          <button type="button" class="on-pf-tag${idx === 0 ? " is-on" : ""}" data-on-pf="${esc(st.key)}" data-press>${esc(st.tag)}</button>
        </div>`
        )
        .join("")}
    </div>
    <div class="on-pf-note" data-on-pf-note aria-live="polite"></div>
    <script type="application/json" data-on-pf-data>${JSON.stringify(noteMap).replace(/</g, "\\u003c")}</script>
  </section>`;
}

export function renderRedPenBlock(b, { rich, hrich }) {
  const inlineFmt = hrich || rich;
  const totalBugs = (b.lines || []).filter((l) => l.bug).length;
  const isMath = b.paperKind === "math";

  const rowsHtml = (b.lines || [])
    .map((l, idx) => {
      const hasBug = !!l.bug;
      const lineBody = isMath ? rich(l.code) : `<code>${highlightLine(l.code, "java")}</code>`;
      const inlineFixHtml = hasBug
        ? `
        <div class="smooth-fold is-card-fold cl-inline-fix" data-cl-inline-fix>
          <div class="smooth-fold-in">
            <div class="cl-diff-inner">
              <div class="cl-diff-code"><span class="cl-diff-k">订正</span><span>${isMath ? rich(l.bug.fix) : `<code>${highlightLine(l.bug.fix, "java")}</code>`}</span></div>
              <p class="cl-diff-note">${rich(l.bug.note || "")}</p>
            </div>
          </div>
        </div>`
        : "";

      const diagHtml = hasBug
        ? `
          <div class="cl-diag-inner">
            <div class="cl-diag-q"><strong>找错判断：</strong>${rich(l.bug.prompt)}</div>
            <div class="cl-diag-opts">
              ${(l.bug.opts || [])
                .map(
                  (o, oi) => `
                <button type="button" class="cl-opt" data-ok="${o.ok ? "1" : "0"}" data-why="${esc(rich(o.why))}" data-press>
                  <span class="cl-opt-k">${String.fromCharCode(65 + oi)}</span>
                  <span>${isMath ? inlineFmt(o.text) : esc(o.text)}</span>
                </button>`
                )
                .join("")}
            </div>
            <div class="cl-diag-fb" data-cl-fb aria-live="polite"></div>
          </div>`
        : `<div class="cl-ok-inner"><strong>✓ 这一${isMath ? "步" : "行"}没有问题：</strong>${rich(l.okNote || "")}</div>`;

      return `
      <div class="cl-row${hasBug ? " has-bug" : " is-clean"}" data-cl-row="${idx}" data-has-bug="${hasBug ? "1" : "0"}">
        <button type="button" class="cl-line-btn" data-cl-trigger data-press aria-expanded="false">
          <span class="cl-lno">${isMath ? `${l.no}.` : l.no}</span>
          <span class="cl-text"><span class="cl-text-inner">${lineBody}</span></span>
          <span class="cl-mark" data-cl-mark aria-hidden="true">批改</span>
        </button>
        ${inlineFixHtml}
        <div class="smooth-fold is-card-fold cl-drawer${hasBug ? "" : " is-clean-drawer"}" data-cl-drawer>
          <div class="smooth-fold-in">${diagHtml}</div>
        </div>
      </div>`;
    })
    .join("");

  return `
  <section class="cl-paper ${isMath ? "is-math" : "is-code"}" data-clinic-root data-total-bugs="${totalBugs}">
    <header class="cl-paper-hd">
      <div class="cl-hd-top">
        <div>
          <div class="cl-doc-title">${esc(b.docTitle || "批改找错")}</div>
          <div class="cl-doc-meta">${esc(b.docMeta || "")} · 点击下方任意一${isMath ? "步" : "行"}开始批改</div>
        </div>
        <span class="cl-score" data-cl-score>已找出 0 / ${totalBugs} 处</span>
      </div>
      <div class="cl-hd-bar">
        <div class="on-mini-seg" data-cl-view-seg data-slide-group data-slide-clip role="tablist" aria-label="切换卷面视图">
          <button type="button" class="is-on" data-cl-view="diff" data-press role="tab" aria-selected="true">红笔对照</button>
          <button type="button" data-cl-view="clean" data-press role="tab" aria-selected="false">纯净满分版</button>
        </div>
        <div class="cl-hd-acts">
          <button type="button" class="cl-act-btn" data-cl-reveal-all data-press>全部标出</button>
          <button type="button" class="cl-act-btn" data-cl-reset data-press>重置批改</button>
        </div>
      </div>
    </header>

    <div class="cl-pane is-on" data-cl-pane="diff">
      <div class="cl-lines">${rowsHtml}</div>
    </div>

    <div class="cl-pane" data-cl-pane="clean">
      <div class="cl-clean-wrap">
        <div class="cl-clean-k">${esc(b.goldTitle || "订正后的完整写法")}</div>
        <pre class="cl-gold-pre${isMath ? " is-math-pre" : ""}"><code>${isMath ? esc(b.goldCode || "") : highlightCodeBlock(b.goldCode || "", "java")}</code></pre>
      </div>
    </div>
  </section>`;
}

export const OPEN_NARRATIVE_JS = `
(function(){
  function replaySwap(el){
    if(!el) return;
    el.classList.remove("lab-swap-in");
    void el.offsetWidth;
    el.classList.add("lab-swap-in");
  }
  function shakeEl(el){
    if(!el) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth;
    el.classList.add("is-shaking");
  }

  /* ── 1. 多问一句折叠代理 ── */
  function syncOnFold(wrap, open){
    var body = wrap.querySelector(":scope > [data-on-fold-body]");
    var btn = wrap.querySelector(":scope > [data-on-fold-btn]");
    var lbl = wrap.querySelector(":scope > [data-on-fold-btn] [data-on-fold-lbl]");
    wrap.classList.toggle("is-open", open);
    if(body) body.classList.toggle("is-open", open);
    if(btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    if(lbl) lbl.textContent = open ? "收起" : "展开";
  }
  document.addEventListener("click", function(e){
    var btn = e.target.closest && e.target.closest("[data-on-fold-btn]");
    if(!btn) return;
    var wrap = btn.closest("[data-on-fold]");
    if(!wrap) return;
    syncOnFold(wrap, !wrap.classList.contains("is-open"));
  });

  /* ── 2. 行内克制原词夹注开关（外框随动折展） ── */
  function setGloss(key, open, ping){
    var box = document.querySelector('[data-gl-box="'+key+'"]');
    var anc = document.querySelector('[data-gl-key="'+key+'"]');
    if(box) box.classList.toggle("is-open", open);
    if(anc){
      anc.classList.toggle("is-open", open);
      anc.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if(open && ping && box){
      box.classList.add("is-ping");
      setTimeout(function(){ box.classList.remove("is-ping"); }, 480);
    }
  }
  document.addEventListener("click", function(e){
    var anc = e.target.closest && e.target.closest("[data-gl-key]");
    if(anc){
      var key = anc.getAttribute("data-gl-key");
      setGloss(key, !anc.classList.contains("is-open"), true);
      return;
    }
    var cls = e.target.closest && e.target.closest("[data-gl-close]");
    if(cls){
      setGloss(cls.getAttribute("data-gl-close"), false, false);
    }
  });

  /* ── 3. 页首轻按钮：展开全部补充 / 收起全部补充 ── */
  var allBtn = document.getElementById("btn-open-all-notes");
  var allOpen = false;
  if(allBtn){
    allBtn.addEventListener("click", function(){
      allOpen = !allOpen;
      allBtn.setAttribute("aria-pressed", allOpen ? "true" : "false");
      allBtn.textContent = allOpen ? "收起全部补充" : "展开全部补充";
      document.querySelectorAll("[data-gl-key]").forEach(function(a){
        setGloss(a.getAttribute("data-gl-key"), allOpen, false);
      });
      document.querySelectorAll("[data-deep-fold]").forEach(function(f){
        syncOnFold(f, allOpen);
      });
    });
  }

  /* ── 4. 课程目录呼出：桌面贴左缘出小提手 + 顶栏按钮 + 移动端底部圆角面板（支持下滑关闭） ── */
  var topTocBtn = document.getElementById("btn-topbar-toc");
  var edgeZone = document.getElementById("side-edge-zone");
  var handleBtn = document.getElementById("btn-side-handle");
  var sideEl = document.getElementById("course-side-drawer");
  var sideBd = document.getElementById("side-drawer-bd");
  var sideClose = document.getElementById("btn-side-close");
  var sheetGrab = document.getElementById("side-sheet-grab");

  function setSideDrawer(open){
    document.body.classList.toggle("is-side-open", open);
    if(edgeZone) edgeZone.classList.remove("is-peek");
    if(handleBtn && document.activeElement === handleBtn) handleBtn.blur();
    if(topTocBtn) topTocBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if(handleBtn) handleBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if(window.__labLockScroll) window.__labLockScroll(open);
    if(open && sideEl){
      var cur = sideEl.querySelector(".tree .cur");
      if(cur && cur.scrollIntoView) setTimeout(function(){ cur.scrollIntoView({ block:"center", behavior:"instant" }); }, 60);
    }
  }
  function toggleSideDrawer(){
    setSideDrawer(!document.body.classList.contains("is-side-open"));
  }
  if(topTocBtn) topTocBtn.addEventListener("click", toggleSideDrawer);
  if(handleBtn) handleBtn.addEventListener("click", function(){ setSideDrawer(true); });
  if(sideBd) sideBd.addEventListener("click", function(){ setSideDrawer(false); });
  if(sideClose) sideClose.addEventListener("click", function(){ setSideDrawer(false); });
  document.addEventListener("keydown", function(e){
    if(e.key === "Escape" && document.body.classList.contains("is-side-open")) setSideDrawer(false);
  });

  /* 桌面鼠标贴左缘 <= 46px 自动呼出小提手（带防抖延迟收起，离窗立即收起） */
  if(edgeZone && window.matchMedia && window.matchMedia("(hover: hover)").matches){
    var peekTimer = null;
    document.addEventListener("mousemove", function(e){
      if(window.innerWidth <= 860 || document.body.classList.contains("is-side-open")) return;
      if(e.clientX <= 46 && e.clientY > 56){
        clearTimeout(peekTimer);
        edgeZone.classList.add("is-peek");
      }else if(e.clientX > 96 && edgeZone.classList.contains("is-peek")){
        clearTimeout(peekTimer);
        peekTimer = setTimeout(function(){ edgeZone.classList.remove("is-peek"); }, 180);
      }
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", function(){
      clearTimeout(peekTimer);
      edgeZone.classList.remove("is-peek");
    });
  }

  /* 移动端底抽屉手柄下拉关闭 */
  if(sheetGrab && sideEl){
    var dragY0 = 0;
    sheetGrab.addEventListener("touchstart", function(e){
      if(e.touches && e.touches[0]) dragY0 = e.touches[0].clientY;
    }, { passive: true });
    sheetGrab.addEventListener("touchend", function(e){
      var y1 = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientY : dragY0;
      if(y1 - dragY0 > 46) setSideDrawer(false);
    }, { passive: true });
  }

  /* ── 5. 拆解代码三视角 ── */
  document.querySelectorAll("[data-on-dissect]").forEach(function(box){
    var dataEl = box.querySelector("[data-on-tokens]");
    var panel = box.querySelector("[data-on-panel]");
    if(dataEl && panel){
      var tokens = [];
      try { tokens = JSON.parse(dataEl.textContent || "[]"); } catch(e){}
      var map = {};
      tokens.forEach(function(t){ map[t.id] = t; });
      function showTok(id, animate){
        var t = map[id];
        if(!t) return;
        box.querySelectorAll("[data-on-tok]").forEach(function(b){
          b.classList.toggle("is-on", b.getAttribute("data-on-tok") === id);
        });
        panel.innerHTML =
          '<div class="on-tp-top"><span class="on-tp-code">'+t.code.replace(/</g,"&lt;")+'</span><span class="on-tp-role">'+t.role+'</span></div>'+
          '<p class="on-tp-short">'+t.short+'</p>'+
          '<div class="on-tp-row"><b>为什么这样写：</b>'+t.why+'</div>'+
          (t.python ? '<div class="on-tp-row"><b>对照 Python：</b>'+t.python+'</div>' : '')+
          (t.depth ? '<div class="on-tp-row"><b>进度提示：</b>'+t.depth+'</div>' : '');
        if(animate) replaySwap(panel);
      }
      box.querySelectorAll("[data-on-tok]").forEach(function(b){
        b.addEventListener("click", function(){ showTok(b.getAttribute("data-on-tok"), true); });
      });
      var defId = box.getAttribute("data-default-tok") || (tokens[0] && tokens[0].id);
      if(defId) showTok(defId, false);
    }

    var seg = box.querySelector("[data-on-wb-seg]");
    if(seg){
      seg.addEventListener("click", function(e){
        var b = e.target.closest("button[data-on-view]");
        if(!b) return;
        var v = b.getAttribute("data-on-view");
        seg.querySelectorAll("button").forEach(function(x){
          var on = x === b;
          x.classList.toggle("is-on", on);
          x.setAttribute("aria-selected", on ? "true" : "false");
        });
        if(window.__labSyncSlider) window.__labSyncSlider(seg);
        box.querySelectorAll("[data-on-pane]").forEach(function(p){
          p.classList.toggle("is-on", p.getAttribute("data-on-pane") === v);
        });
      });
    }

    var br = box.querySelector("[data-on-breaker]");
    if(br){
      var out = br.querySelector("[data-on-breaker-out]");
      br.querySelectorAll(".on-del-btn").forEach(function(btn){
        btn.addEventListener("click", function(){
          br.querySelectorAll(".on-del-btn").forEach(function(x){ x.classList.remove("is-struck"); });
          btn.classList.add("is-struck");
          out.innerHTML =
            '<div><strong>触发阶段：</strong>'+btn.getAttribute("data-b-stage")+'</div>'+
            '<div class="on-err-line">'+btn.getAttribute("data-b-err")+'</div>'+
            '<div>'+btn.getAttribute("data-b-exp")+'</div>';
          replaySwap(out);
        });
      });
    }
  });

  /* ── 6. 去掉前提试试 ── */
  document.querySelectorAll("[data-on-naive]").forEach(function(lab){
    var dataEl = lab.querySelector("[data-on-nv-data]");
    var fold = lab.querySelector("[data-on-nv-fold]");
    var out = lab.querySelector("[data-on-nv-out]");
    if(!dataEl || !out) return;
    var trials = [];
    try { trials = JSON.parse(dataEl.textContent || "[]"); } catch(e){}
    lab.querySelectorAll("[data-on-nv]").forEach(function(btn){
      btn.addEventListener("click", function(){
        var tr = trials[Number(btn.getAttribute("data-on-nv"))];
        if(!tr) return;
        lab.querySelectorAll("[data-on-nv]").forEach(function(x){ x.classList.toggle("is-on", x === btn); });
        out.innerHTML = '<div class="on-nv-crash">'+tr.crash+'</div><div class="on-nv-lesson"><strong>为什么必须留着这条前提：</strong>'+tr.lesson+'</div>';
        if(fold) fold.classList.add("is-open");
        replaySwap(out);
      });
    });
  });

  /* ── 7. 英文证明依据交互 ── */
  document.querySelectorAll("[data-on-proof]").forEach(function(lab){
    var dataEl = lab.querySelector("[data-on-pf-data]");
    var note = lab.querySelector("[data-on-pf-note]");
    if(!dataEl || !note) return;
    var info = {};
    try { info = JSON.parse(dataEl.textContent || "{}"); } catch(e){}
    function showPf(k, animate){
      lab.querySelectorAll("[data-on-pf]").forEach(function(b){ b.classList.toggle("is-on", b.getAttribute("data-on-pf") === k); });
      note.innerHTML = info[k] || "";
      if(animate) replaySwap(note);
    }
    lab.querySelectorAll("[data-on-pf]").forEach(function(b){
      b.addEventListener("click", function(){ showPf(b.getAttribute("data-on-pf"), true); });
    });
    var first = lab.getAttribute("data-first-pf");
    if(first) showPf(first, false);
  });

  /* ── 8. 批改找错（原地对照 / 纯净满分版 / 重置） ── */
  document.querySelectorAll("[data-clinic-root]").forEach(function(root){
    var total = Number(root.getAttribute("data-total-bugs") || 3);
    var scoreEl = root.querySelector("[data-cl-score]");
    var rows = [].slice.call(root.querySelectorAll("[data-cl-row]"));
    var viewSeg = root.querySelector("[data-cl-view-seg]");

    function setView(v){
      if(viewSeg){
        viewSeg.querySelectorAll("button[data-cl-view]").forEach(function(b){
          var on = b.getAttribute("data-cl-view") === v;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        if(window.__labSyncSlider) window.__labSyncSlider(viewSeg);
      }
      root.querySelectorAll("[data-cl-pane]").forEach(function(p){
        p.classList.toggle("is-on", p.getAttribute("data-cl-pane") === v);
      });
    }
    if(viewSeg){
      viewSeg.addEventListener("click", function(e){
        var b = e.target.closest("button[data-cl-view]");
        if(!b) return;
        setView(b.getAttribute("data-cl-view"));
      });
    }
    function updateScore(bump){
      var caught = rows.filter(function(r){ return r.classList.contains("is-caught"); }).length;
      if(scoreEl){
        scoreEl.textContent = caught >= total ? "✓ 全部找出 " + caught + " / " + total + " 处" : "已找出 " + caught + " / " + total + " 处";
        scoreEl.classList.toggle("is-done", caught >= total);
        if(bump){
          scoreEl.classList.add("is-bump");
          setTimeout(function(){ scoreEl.classList.remove("is-bump"); }, 260);
        }
      }
    }
    rows.forEach(function(row){
      var trig = row.querySelector("[data-cl-trigger]");
      var drawer = row.querySelector("[data-cl-drawer]");
      var inlineFix = row.querySelector("[data-cl-inline-fix]");
      var mark = row.querySelector("[data-cl-mark]");
      var hasBug = row.getAttribute("data-has-bug") === "1";

      if(trig && drawer){
        trig.addEventListener("click", function(){
          var next = !drawer.classList.contains("is-open");
          drawer.classList.toggle("is-open", next);
          trig.setAttribute("aria-expanded", next ? "true" : "false");
          if(!hasBug && next){
            row.classList.add("is-checked-ok");
            if(mark) mark.textContent = "✓ 正确";
          }
        });
      }
      if(hasBug){
        var fb = row.querySelector("[data-cl-fb]");
        row.querySelectorAll(".cl-opt").forEach(function(opt){
          opt.addEventListener("click", function(){
            row.querySelectorAll(".cl-opt").forEach(function(x){ x.classList.remove("is-right","is-wrong"); });
            var ok = opt.getAttribute("data-ok") === "1";
            opt.classList.add(ok ? "is-right" : "is-wrong");
            if(fb){
              fb.innerHTML = (ok ? "<strong>✓ 判断准确：</strong>" : "<strong>再细看一下：</strong>") + opt.getAttribute("data-why");
              replaySwap(fb);
            }
            if(ok){
              if(!row.classList.contains("is-caught")){
                row.classList.add("is-caught");
                if(mark) mark.textContent = "已订正";
                if(window.__labBurst) window.__labBurst(opt, 7);
                updateScore(true);
              }
              if(inlineFix) inlineFix.classList.add("is-open");
            } else {
              shakeEl(opt);
            }
          });
        });
      }
    });

    var revBtn = root.querySelector("[data-cl-reveal-all]");
    if(revBtn){
      revBtn.addEventListener("click", function(){
        setView("diff");
        rows.forEach(function(row){
          if(row.getAttribute("data-has-bug") === "1"){
            row.classList.add("is-caught");
            var mark = row.querySelector("[data-cl-mark]");
            var inlineFix = row.querySelector("[data-cl-inline-fix]");
            var drawer = row.querySelector("[data-cl-drawer]");
            var trig = row.querySelector("[data-cl-trigger]");
            if(mark) mark.textContent = "已订正";
            if(inlineFix) inlineFix.classList.add("is-open");
            if(drawer) drawer.classList.remove("is-open");
            if(trig) trig.setAttribute("aria-expanded", "false");
            var rightOpt = row.querySelector('.cl-opt[data-ok="1"]');
            if(rightOpt) rightOpt.classList.add("is-right");
          }
        });
        updateScore(true);
      });
    }

    var resetBtn = root.querySelector("[data-cl-reset]");
    if(resetBtn){
      resetBtn.addEventListener("click", function(){
        setView("diff");
        rows.forEach(function(row){
          row.classList.remove("is-caught","is-checked-ok");
          var drawer = row.querySelector("[data-cl-drawer]");
          var inlineFix = row.querySelector("[data-cl-inline-fix]");
          var trig = row.querySelector("[data-cl-trigger]");
          var mark = row.querySelector("[data-cl-mark]");
          var fb = row.querySelector("[data-cl-fb]");
          if(drawer) drawer.classList.remove("is-open");
          if(inlineFix) inlineFix.classList.remove("is-open");
          if(trig) trig.setAttribute("aria-expanded", "false");
          if(mark) mark.textContent = "批改";
          if(fb) fb.innerHTML = "";
          row.querySelectorAll(".cl-opt").forEach(function(x){ x.classList.remove("is-right","is-wrong"); });
        });
        updateScore(false);
        if(window.__labToast) window.__labToast("已重置为未批改状态");
      });
    }
  });
})();
`;
