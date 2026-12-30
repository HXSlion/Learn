/* ============================================================
   Learn Plugin · 开放叙事与学科交互引擎（Open Narrative · L1/L2）
   - 遵循《Learn 写作宪法、命名规范与防坑档案》：
     1. 无厚框开放叙事 + 克制行内原词夹注（每段 ≤ 2 处）+ 「多问一句」跨内核折展
     2. 全部折展卡片采用外框随动折展（.smooth-fold.is-card-fold），彻底消除展开中途底边被裁切
     3. 朴素直白人话命名（批改找错 / 拆解代码 / 去掉前提试试 / 英文证明依据 / 展开全部补充）
     4. 数学卷面采用洁净纸面排版 + 真实 KaTeX 公式，严禁用代码块排版数学证明
   ============================================================ */

import { highlightLine, highlightCodeBlock } from "./code-block.mjs";
import { IC } from "../core/icons.mjs";
import { getVocabTier, isCoreVocab, resolveTermAnchor, slugifyTerm } from "../core/vocab-utils.mjs";

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const OPEN_NARRATIVE_CSS = `
/* ── 开放叙事正文级编排（抽屉与居中双列骨架已提升至 reading-flow.mjs 全站学案共享） ── */
body.is-open-layout .app > main{
  padding:34px 0 88px;
  background:transparent;border:0;border-radius:0;
}
body.is-open-layout main > h1{
  font-size:clamp(28px,3.6vw,40px);line-height:1.28;letter-spacing:-.025em;
  margin-bottom:8px;
}
body.is-open-layout main > .en{font-size:13.5px;color:var(--accent-ink,var(--accent));margin-bottom:14px}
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

/* 开放叙事页：克制的交互舞台质感与顶栏/右栏协调（去厚黑硬投影，改为柔和浮层；顶栏右上避让已统一由 edge-ear.mjs --ear-safe-r 托管） */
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
body.is-open-layout .lc-card,
body.is-open-layout .bo-card,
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
body.is-open-layout.xa-night .lc-card,
body.is-open-layout.xa-night .bo-card,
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

@media (max-width:860px){
  body.is-open-layout .app > main{padding:18px 0 64px}
  body.is-open-layout .edge-unit{margin-bottom:18px}
  body.is-open-layout .edge-unit:has(.on-sec){margin-bottom:22px}
  body.is-open-layout .edge-unit:has(+ .edge-unit .on-sec){margin-bottom:30px}
}

/* ── Stripe Docs × Craft 开放叙事正文排版（零外框直铺 + 舒展栏宽 + 清晰亲疏节奏） ── */
.on-sec{
  max-width:100%;margin:0;padding:0;
}
.on-sec-top{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:14px;padding-right:36px;
}
.on-sec-sub{
  font:700 12.5px/1.45 var(--sans);color:var(--ink2);margin-top:4px;
}
.on-sec h2{
  margin:0!important;font:800 clamp(20px,2.4vw,24px)/1.36 var(--round)!important;color:var(--ink);
  letter-spacing:-.018em;
}
.on-para{position:relative;margin:0 0 15px}
.on-para:last-child,
.on-para:has(+ .gl-stack:last-child){margin-bottom:0}
.on-p{
  margin:0 0 15px;font-size:var(--read-fs,16px);line-height:1.88;letter-spacing:.012em;
  color:color-mix(in srgb,var(--ink) 86%,var(--bg));
}
.on-p:last-child{margin-bottom:0}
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
  padding:2px 6px;margin:0 1px;border:0;border-radius:6px;
  background:color-mix(in srgb,var(--accent) 8%,transparent);
  color:var(--accent-ink,var(--accent));font:800 .95em/1.55 var(--sans);cursor:pointer;
  border-bottom:1.5px dotted color-mix(in srgb,var(--accent) 72%,transparent);
  vertical-align:baseline;
}
.gl-anchor.is-auto{
  display:inline;padding:2px 0;margin:0;border-radius:2px;background:none;font:inherit;
  letter-spacing:inherit;white-space:normal;text-align:inherit;border-bottom:1px dashed currentColor;
}
html[data-gl-hints="off"] .gl-anchor.is-auto{
  appearance:none;pointer-events:none;color:inherit!important;-webkit-text-fill-color:currentColor;
  background:none;border:0;opacity:1;cursor:text;
}
@media print{.gl-anchor.is-auto{color:inherit!important;border:none!important;background:none!important}}
.gl-anchor.is-code{
  font:700 .88em/1.46 ui-monospace,SFMono-Regular,Menlo,monospace;
  padding:1px 7px;border:1px dashed color-mix(in srgb,var(--accent) 52%,transparent);
  background:color-mix(in srgb,var(--accent) 8%,var(--lab-surface));
}
.gl-anchor:hover{background:color-mix(in srgb,var(--accent) 16%,transparent)}
.gl-anchor.is-open{background:var(--accent-soft);border-bottom-style:solid}
.gl-anchor.is-code.is-open{border-style:solid;border-color:var(--accent)}
/* 课外辅助理解词：柔和中性色弱化视觉压力，一眼区分非考纲 */
.gl-anchor.is-extra{
  background:color-mix(in srgb,var(--ink) 5.5%,transparent);
  color:color-mix(in srgb,var(--ink) 74%,var(--bg));
  border-bottom:1.5px dashed color-mix(in srgb,var(--ink2) 48%,transparent);
}
.gl-anchor.is-extra:hover{background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink)}
.gl-anchor.is-extra.is-open{
  background:color-mix(in srgb,var(--ink) 11%,transparent);
  color:var(--ink);
  border-bottom-style:solid;
  border-bottom-color:color-mix(in srgb,var(--ink2) 72%,transparent);
}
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
.gl-stack .gl-fold.is-open{margin:6px 0 12px}
.gl-card-inner{padding:12px 16px}
.gl-card-hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:5px}
.gl-dot{width:7px;height:7px;border-radius:50%;background:var(--accent);flex:0 0 auto}
.gl-fold.is-extra .gl-dot{background:color-mix(in srgb,var(--ink2) 64%,transparent)}
.gl-card-hd strong{font:800 13.5px var(--sans);color:var(--ink)}
.gl-scope{
  flex:0 0 auto;display:inline-flex;align-items:center;
  padding:1.5px 7px;border-radius:999px;font:800 11px/1.35 var(--sans);letter-spacing:.02em;
}
.gl-scope.is-exam{
  background:color-mix(in srgb,var(--accent) 13%,transparent);
  color:var(--accent-ink,var(--accent));
}
.gl-scope.is-extra{
  background:color-mix(in srgb,var(--ink) 7.5%,transparent);
  color:var(--ink2);
}
.xa-night .gl-scope.is-exam{background:color-mix(in srgb,var(--accent) 22%,transparent);color:var(--accent)}
.xa-night .gl-scope.is-extra{background:color-mix(in srgb,var(--ink) 12%,transparent)}
.gl-close{
  margin-left:auto;border:0;background:transparent;color:var(--ink2);
  font:700 12px var(--sans);cursor:pointer;min-height:28px;min-width:44px;padding:4px 10px;border-radius:8px;
  display:inline-flex;align-items:center;justify-content:center;
}
.gl-close:hover{color:var(--ink);background:var(--lab-surface)}
.gl-card-inner p{margin:0;font-size:14.5px;line-height:1.88;color:var(--ink)}

/* ── 多问一句（直接复用关键术语展开栏 .gl-fold 的柔面、圆点与外框随动折展语法） ── */
.on-curios{margin-top:18px;display:flex;flex-direction:column;gap:10px}
.on-fold{
  margin:0;border-radius:var(--cf-r,13px);
  background:var(--lab-surface-2);
  contain:layout style;
  border:1.5px solid var(--lab-border-soft);
  transition:border-color var(--dur-mid) var(--ease-out),background-color var(--dur-mid) var(--ease-out);
}
.on-fold:hover{border-color:color-mix(in srgb,var(--accent) 44%,var(--lab-border-soft))}
.on-fold.is-open{border-color:color-mix(in srgb,var(--accent) 36%,var(--lab-border-soft))}
/* 粗野风沿用 style-presets 的内描边和外投影。 */
html[data-style="brutalist"] body.is-open-layout .on-fold{border:0}
@media print{.on-fold{contain:none}}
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
.on-sub-tag{font:700 12.5px/1.5 var(--sans);color:var(--ink2);margin:2px 0 4px}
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
.on-lno{display:inline-block;width:22px;color:var(--ink2);-webkit-user-select:none;user-select:none}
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
.on-del-btn em{font:700 11px var(--sans);color:var(--primary-ink);font-style:normal}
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
  font:700 12.5px ui-monospace,monospace;color:var(--ink2);-webkit-user-select:none;user-select:none;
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

/* ── 实验对照组与异常排错板（labControl） ── */
.lc-card{
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  border-radius:18px;padding:20px 22px;margin:20px 0;
}
html[data-style="brutalist"] .lc-card{
  border:2px solid var(--line)!important;box-shadow:var(--shadow)!important;
}
.lc-head{margin-bottom:14px}
.lc-head h3{margin:0 0 6px;font:800 18.5px/1.35 var(--round);color:var(--ink)}
.lc-scenario{margin:0;font-size:14px;line-height:1.8;color:var(--ink2)}
.lc-grid{
  display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));
  gap:10px;margin:14px 0 12px;
}
.lc-grp{
  text-align:left;padding:12px 13px;border-radius:13px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);
  color:var(--ink);cursor:pointer;display:flex;flex-direction:column;gap:6px;
  transition:border-color var(--dur-fast),background var(--dur-fast),transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.lc-grp:hover{border-color:var(--accent);background:color-mix(in srgb,var(--accent-soft) 55%,var(--lab-surface-2))}
.lc-grp.is-on{
  border-color:var(--accent);background:var(--accent-soft);
  box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 45%,transparent);
}
html[data-style="brutalist"] .lc-grp{border-color:var(--line)}
html[data-style="brutalist"] .lc-grp.is-on{box-shadow:3px 3px 0 var(--line)}
.lc-grp-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.lc-grp-name{font:800 14.5px/1.3 var(--round);color:var(--ink)}
.lc-role{
  font:800 11px/1.2 var(--sans);padding:2px 7px;border-radius:999px;
  border:1px solid color-mix(in srgb,var(--accent) 32%,var(--lab-border-soft));
  background:var(--lab-surface);color:var(--accent);white-space:nowrap;
}
.lc-role.is-neg{
  border-color:color-mix(in srgb,var(--primary) 38%,var(--lab-border-soft));
  color:var(--primary-ink);background:var(--primary-bg);
}
.xa-night .lc-role.is-neg{background:rgba(246,193,119,.12);color:#F6C177}
.lc-grp-reag{font:600 12.5px/1.5 var(--sans);color:var(--ink2)}
.lc-grp-exp{
  margin-top:auto;padding-top:6px;border-top:1px dashed var(--lab-border-soft);
  font:700 12.5px/1.45 var(--sans);color:var(--ink);
}
.lc-detail{
  padding:15px 17px;border-radius:13px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);
}
html[data-style="brutalist"] .lc-detail{border:2px solid var(--line)}
.lc-detail-hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}
.lc-detail-hd strong{font:800 15.5px/1.35 var(--round);color:var(--ink)}
.lc-kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:10px}
.lc-kv-box{
  padding:9px 11px;border-radius:10px;background:var(--lab-surface);
  border:1px solid var(--lab-border-soft);
}
.lc-kv-box small{display:block;font:800 11px var(--sans);color:var(--ink2);margin-bottom:3px;letter-spacing:.04em}
.lc-kv-box div{font:700 13.5px/1.6 var(--sans);color:var(--ink)}
.lc-why{margin:0;font-size:14px;line-height:1.82;color:var(--ink)}
.lc-ts-wrap{margin-top:16px;padding-top:14px;border-top:1.5px dashed var(--lab-border-soft)}
.lc-ts-title{font:800 12.5px var(--sans);color:var(--ui-eyebrow,var(--accent));letter-spacing:.04em;margin-bottom:8px}
.lc-ts-list{display:flex;flex-direction:column;gap:8px}
.lc-ts-verify{
  margin-top:8px;padding-top:8px;border-top:1px dashed var(--lab-border-soft);
  font-size:13.5px;line-height:1.75;color:var(--ink2);
}
.lc-ts-en{
  margin-top:8px;padding:8px 11px;border-radius:9px;
  background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);
  font:600 13px/1.65 var(--sans);color:var(--ink);
}
.lc-print-all{display:none}
@media print{
  .lc-grid,.lc-detail{display:none!important}
  .lc-print-all{display:block!important;margin-top:8px}
  .lc-print-row{padding:6px 0;border-bottom:1px dashed #ccc;font-size:12.5px;line-height:1.6}
}

/* ── 三标签全英生物表达训练卡（bioOutput：词库速背 / 学术词块 / 三阶整句造句） ── */
.bo-card{
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  border-radius:18px;padding:20px 22px;margin:20px 0;
}
html[data-style="brutalist"] .bo-card{
  border:2px solid var(--line)!important;box-shadow:var(--shadow)!important;
}
.bo-head{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:14px;
}
.bo-head h3{margin:0 0 4px;font:800 18.5px/1.35 var(--round);color:var(--ink)}
.bo-sub{margin:0;font-size:13.5px;line-height:1.7;color:var(--ink2)}
.bo-pane{display:none}
.bo-pane.is-on{display:block;animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}
.bo-bar{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  margin-bottom:12px;
}
.bo-bar-hint{font:700 12.5px var(--sans);color:var(--ink2)}
.bo-mask-row,.bo-snav{
  display:inline-flex;align-items:center;gap:3px;flex-wrap:wrap;
  padding:3px;border-radius:999px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
  --thumb-bg:var(--accent-soft);--thumb-r:999px;
  --thumb-border:1px solid color-mix(in srgb,var(--accent) 34%,transparent);
}
.xa-night .bo-mask-row,.xa-night .bo-snav{
  --thumb-bg:color-mix(in srgb,var(--accent) 22%,var(--lab-surface))!important;
  --thumb-border:1px solid color-mix(in srgb,var(--accent) 46%,transparent);
}
html[data-style="brutalist"] .bo-mask-row,html[data-style="brutalist"] .bo-snav{border-color:var(--line)}
.bo-chip{
  border:0;border-radius:999px;background:transparent;
  color:var(--ink2);font:800 12px/1.2 var(--sans);padding:5px 11px;cursor:pointer;
  transition:color var(--dur-fast) var(--ease-out);
}
.bo-chip:hover{color:var(--ink)}
.bo-chip.is-on{background:var(--accent-soft);color:var(--accent)}
/* 单词释义独立于正文、折展与横滚容器，保留原文位置。 */
.term-popup{
  position:fixed;inset:auto;z-index:180;margin:0;padding:0;border:1px solid var(--lab-border-soft);
  width:min(390px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);
  background:var(--lab-surface);color:var(--ink);border-radius:17px;overflow:visible;
  box-shadow:0 12px 42px rgba(12,15,32,.2);overscroll-behavior:contain;
  transform-origin:var(--tip) 0;opacity:0;transform:translateY(-5px) scale(.985);
  transition:transform 200ms var(--ease-apple),opacity 160ms var(--ease-out);
}
html[data-style="brutalist"] .term-popup{border:2px solid var(--line);box-shadow:var(--shadow)}
.term-popup::before{
  content:"";position:absolute;left:var(--tip);top:-7px;width:12px;height:12px;
  background:inherit;border:inherit;border-bottom:0;border-right:0;transform:translateX(-50%) rotate(45deg);
}
.term-popup.is-above{transform-origin:var(--tip) 100%;transform:translateY(5px) scale(.985)}
.term-popup.is-above::before{top:auto;bottom:-7px;transform:translateX(-50%) rotate(225deg)}
.term-content{
  padding:18px;max-height:inherit;overflow:auto;overscroll-behavior:contain;
  overflow-wrap:break-word;word-break:normal;border-radius:inherit;
}
.term-close{
  position:absolute;right:8px;top:8px;display:grid;place-items:center;padding:0;
  width:32px;height:32px;border:0;border-radius:50%;background:var(--lab-surface-2);
  color:var(--ink);font:500 21px/1 var(--sans);cursor:pointer;
}
.term-close:hover{background:var(--accent-soft)}
.term-content :is(.gl-card-hd,.bo-vdetail-hd){padding-right:30px;margin-bottom:10px}
.term-content .gl-card-inner{padding:0}
html[data-style="brutalist"] body.is-open-layout .term-content .gl-fold.is-open{box-shadow:none}
.term-content .gl-card-hd strong{font-size:16px}
.term-content :is(.gl-card-inner p,.bo-vdetail-def){font-size:var(--read-fs);line-height:1.68;color:var(--ink)}
.term-content :is(.bo-jump-btn,.bo-speak-btn){min-height:30px;font-size:12px}
.bo-vcore,.bo-chip.is-on,.gl-anchor:not(.is-extra),
.term-content :is(.bo-vdetail-en,.bo-jump-btn,.bo-vdetail-tier.is-core,.gl-scope.is-exam){
  color:var(--accent-ink,var(--accent));
}
#gl-side-note{
  position:sticky;top:0;z-index:3;margin:0 0 16px;width:100%;max-height:calc(100dvh - 136px);
  overflow:auto;overscroll-behavior:contain;padding:16px;border:1px solid var(--lab-border-soft);
  border-radius:16px;background:var(--lab-surface);color:var(--ink);box-shadow:0 3px 10px #0001;
}
#gl-side-note .term-content{padding:0;max-height:none}
#gl-side-note .bo-vdetail-def{font-size:14px}
.gl-auto-detail{overflow-wrap:anywhere}
.gl-auto-detail .bo-vdetail-hd{display:grid;gap:5px}
.gl-auto-detail .bo-vdetail-en{font:800 18px/1.25 var(--round)}
.gl-auto-detail .bo-vdetail-zh{font-size:15px}
.gl-auto-detail .bo-vdetail-actions{gap:6px;flex-wrap:wrap}
@media (width < 768px){
  html:has(.term-popup[open]){overflow:hidden;overscroll-behavior:none}
  .term-popup{
    inset:auto 0 0;width:100%;max-height:46dvh;border-radius:22px 22px 0 0;
    transform:translateY(100%);transition-duration:260ms,180ms;
  }
  .term-popup::backdrop{background:rgba(12,15,32,.3);opacity:0;transition:opacity 180ms var(--ease-out)}
  .term-popup.is-visible::backdrop{opacity:1}
  .term-popup::before{display:none}
  .term-grip{display:grid;place-items:center;height:24px;touch-action:none;-webkit-touch-callout:none}
  .term-grip::before{content:"";width:38px;height:4px;border-radius:99px;background:var(--ink2);opacity:.45}
  .term-content{padding:3px 20px calc(20px + env(safe-area-inset-bottom,0px));max-height:calc(46dvh - 28px)}
  .term-close{width:36px;height:36px;top:12px;right:12px}
  .term-content :is(.bo-jump-btn,.bo-speak-btn){min-height:34px}
}
.term-popup.is-visible{opacity:1;transform:none}
html[data-motion="off"] .term-popup::backdrop{transition:none}
@media (prefers-reduced-motion:reduce){
  .term-popup,.term-popup::backdrop{transition:none}
}
body.is-focus .term-popup.is-auto-sheet::backdrop{background:rgba(12,15,32,.3)}
body.is-focus .term-popup.is-auto-sheet{
  inset:auto 0 0;margin:auto;width:min(560px,100%);max-height:46dvh;border-radius:22px 22px 0 0;
}
.is-auto-sheet::before{display:none}
.is-auto-sheet .term-content{max-height:calc(46dvh - 28px)}
@media print{#gl-side-note,.term-popup,.term-popup::backdrop{display:none!important}}
.bo-head-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.bo-dict-link{
  display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);
  color:var(--accent);font:800 12px/1.2 var(--sans);text-decoration:none;white-space:nowrap;
  transition:border-color var(--dur-fast),background-color var(--dur-fast),color var(--dur-fast);
}
.bo-dict-link:hover{border-color:var(--accent);background:var(--accent-soft)}
html[data-style="brutalist"] .bo-dict-link{border:2px solid var(--line)}
.bo-vdetail-hd,.bo-vdetail-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.bo-vdetail-actions{margin-top:14px}
.bo-vdetail-en{font:800 16px/1.35 var(--round);max-width:100%;hyphens:auto}
.bo-vdetail-zh{font:700 13.5px/1.4 var(--sans);color:var(--ink)}
.bo-vdetail-ph{font:600 11.5px ui-monospace,monospace;color:var(--ink2);margin-left:2px}
.bo-vdetail-tier{
  font:800 11px/1.2 var(--sans);padding:2px 7px;border-radius:999px;white-space:nowrap;
}
.bo-vdetail-tier.is-core{background:var(--accent-soft);border:1px solid color-mix(in srgb,var(--accent) 40%,transparent);color:var(--accent-ink,var(--accent))}
.bo-vdetail-tier.is-bridge{background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);color:var(--ink2)}
.bo-vdetail-aka{
  margin:0 0 6px;font:700 12px/1.55 var(--sans);color:var(--ink2);
  display:flex;align-items:center;gap:5px;flex-wrap:wrap;
}
.bo-vdetail-aka code{
  font:700 11.5px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;
  padding:1px 6px;border-radius:6px;background:var(--lab-surface);
  border:1px solid var(--lab-border-soft);color:var(--ink);
}
.bo-speak-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:3px;
  padding:2px 7px;border-radius:999px;border:1px solid var(--lab-border-soft);
  background:var(--lab-surface);color:var(--ink2);font:700 11px/1.2 var(--sans);
  cursor:pointer;-webkit-user-select:none;user-select:none;
  transition:border-color var(--dur-fast),color var(--dur-fast),background-color var(--dur-fast);
}
.bo-speak-btn:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.bo-jump-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:3px;
  padding:2px 8px;border-radius:999px;
  border:1px solid color-mix(in srgb,var(--accent) 36%,var(--lab-border-soft));
  background:var(--accent-soft);color:var(--accent);
  font:700 11px/1.2 var(--sans);text-decoration:none;cursor:pointer;
  -webkit-user-select:none;user-select:none;
  transition:border-color var(--dur-fast),color var(--dur-fast),background-color var(--dur-fast);
}
.term-content .bo-jump-btn:hover{border-color:var(--accent);background:var(--night-pill-bg,var(--accent));color:var(--on-accent)}
.bo-vdetail-def{margin:0}
.bo-vdetail-warn{
  --warm:#ce8529;
  margin:8px 0 0;padding:8px 11px;border-radius:10px;
  background:color-mix(in srgb,var(--warm) 8%,var(--lab-surface));
  border:1px solid color-mix(in srgb,var(--warm) 26%,var(--lab-border-soft));
  font-size:12.5px;line-height:1.65;color:var(--ink);
}
.bo-vdetail-warn strong:first-child{
  display:inline-block;margin-right:6px;padding:1px 7px;border-radius:6px;
  background:color-mix(in srgb,var(--warm) 15%,transparent);
  color:color-mix(in srgb,#914809 65%,var(--ink));
  font:700 11.5px/1.45 var(--sans);
}
.xa-night .bo-vdetail-warn strong:first-child{color:#ffda9f}

.bo-vgrid{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px;
}
.bo-vcard{
  text-align:left;padding:10px 12px;border-radius:11px;cursor:pointer;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);
  display:flex;flex-direction:column;gap:3px;min-width:0;position:relative;
  transition:border-color var(--dur-fast),background var(--dur-fast),box-shadow var(--dur-fast);
}
.bo-vcard:hover{border-color:var(--accent)}
.bo-vcard.is-sel{
  border-color:var(--accent);background:var(--accent-soft);
  box-shadow:0 0 0 1px color-mix(in srgb,var(--accent) 28%,transparent);
}
.bo-vcard.is-hidden{display:none}
.bo-vcard-top{display:flex;align-items:flex-start;justify-content:space-between;gap:5px;flex-wrap:wrap}
.bo-vcore{
  flex:0 0 auto;font:800 11px/1.15 var(--sans);padding:2px 7px;border-radius:999px;
  background:var(--accent-soft);border:1px solid color-mix(in srgb,var(--accent) 40%,transparent);
  white-space:nowrap;
}
.bo-vbridge{
  flex:0 0 auto;font:700 11px/1.15 var(--sans);padding:2px 7px;border-radius:999px;
  background:var(--lab-surface);border:1px solid var(--lab-border-soft);
  color:var(--ink2);white-space:nowrap;
}
.bo-vaka{
  font:600 11px/1.35 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink2);
  overflow-wrap:anywhere;border-radius:5px;
  transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple);
}
.bo-vgrid[data-mask="en"] .bo-vcard:not(.is-peek) .bo-vaka{
  color:transparent;background:color-mix(in srgb,var(--accent) 16%,var(--lab-surface));
  border-radius:5px;-webkit-user-select:none;user-select:none;
}
.bo-ven{font:800 13.5px/1.35 var(--sans);color:var(--ink);max-width:100%;overflow-wrap:break-word;word-break:normal;hyphens:auto;border-radius:5px;transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple)}
.bo-vph{font:600 11.5px ui-monospace,monospace;color:var(--ink2);border-radius:5px;transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple)}
.bo-vzh{font:600 12.5px/1.5 var(--sans);color:var(--ink2);border-radius:5px;transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple)}
.bo-vgrid[data-mask="zh"] .bo-vcard:not(.is-peek) .bo-vzh,
.bo-vgrid[data-mask="en"] .bo-vcard:not(.is-peek) .bo-ven,
.bo-vgrid[data-mask="en"] .bo-vcard:not(.is-peek) .bo-vph{
  color:transparent;background:color-mix(in srgb,var(--accent) 16%,var(--lab-surface));
  border-radius:5px;-webkit-user-select:none;user-select:none;
}
.bo-cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:9px}
.bo-ccard{
  text-align:left;padding:11px 13px;border-radius:12px;cursor:pointer;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);
  display:flex;flex-direction:column;gap:4px;
  transition:border-color var(--dur-fast),background var(--dur-fast);
}
.bo-ccard:hover{border-color:var(--accent)}
.bo-cen{font:800 13.5px/1.45 var(--sans);color:var(--accent);border-radius:5px;transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple)}
.bo-czh{font:700 13px/1.5 var(--sans);color:var(--ink)}
.bo-cex{font:600 12px/1.55 var(--sans);color:var(--ink2);margin-top:2px;border-radius:5px;transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple)}
.bo-cex-zh{font:600 11.8px/1.55 var(--sans);color:var(--ink2)}
.bo-cgrid[data-mask="en"] .bo-ccard:not(.is-peek) .bo-cen,
.bo-cgrid[data-mask="en"] .bo-ccard:not(.is-peek) .bo-cex{
  color:transparent;background:color-mix(in srgb,var(--accent) 16%,var(--lab-surface));
  border-radius:5px;-webkit-user-select:none;user-select:none;
}
.bo-sbox{
  padding:16px 18px;border-radius:14px;border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface-2);
}
.bo-szh{font:800 15px/1.7 var(--sans);color:var(--ink);margin-bottom:10px}
.bo-cloze-line{
  padding:13px 15px;border-radius:11px;background:var(--lab-surface);
  border:1.5px solid var(--lab-border-soft);font:600 14.5px/2.15 var(--sans);color:var(--ink);
  margin-bottom:10px;
}
.bo-slot{
  display:inline-flex;align-items:center;justify-content:center;min-width:86px;
  padding:1px 9px;margin:0 3px;border-radius:8px;vertical-align:baseline;
  border:1.5px dashed var(--accent);background:var(--lab-surface-2);
  color:var(--accent);font:800 13.5px/1.55 var(--sans);cursor:pointer;
  transition:background-color var(--dur-fast) var(--ease-out),border-color var(--dur-fast) var(--ease-out),color var(--dur-fast) var(--ease-out);
}
.bo-slot.is-filled{border-style:solid;background:var(--accent-soft);color:var(--ink);animation:lab-pop-in 190ms var(--ease-spring) both}
.bo-slot.is-ok{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
.bo-slot.is-bad{border-color:var(--xa-mark);background:var(--primary-bg);color:var(--xa-mark)}
.bo-bank{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}
.bo-word{
  padding:6px 11px;border-radius:9px;border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface);color:var(--ink);font:700 13px/1.3 var(--sans);cursor:pointer;
  transition:opacity var(--dur-fast) var(--ease-apple),scale var(--dur-fast) var(--ease-apple),border-color var(--dur-fast),background-color var(--dur-fast);
}
.bo-word:hover{border-color:var(--accent);background:var(--accent-soft)}
.bo-word.is-used{opacity:.36;scale:.96;pointer-events:none}
.bo-frame-box{
  padding:11px 14px;border-radius:10px;background:var(--lab-surface);
  border:1.5px dashed var(--lab-border-soft);font:700 13.5px/1.75 ui-monospace,SFMono-Regular,Menlo,monospace;
  color:var(--ink2);margin-bottom:10px;
}
.bo-ta{
  width:100%;box-sizing:border-box;min-height:84px;padding:11px 13px;border-radius:11px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface);color:var(--ink);
  font:600 14px/1.7 var(--sans);resize:vertical;margin-bottom:10px;
}
.bo-ta:focus{outline:none;border-color:var(--accent)}
.bo-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.bo-fb-fold{margin-top:0}
.bo-fb-fold.is-open{margin-top:12px}
.bo-fb{
  padding:12px 14px;border-radius:11px;
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  font-size:13.5px;line-height:1.75;color:var(--ink);
}
.bo-kw-row{display:flex;gap:6px;flex-wrap:wrap;margin:7px 0 9px}
.bo-kw{
  font:800 12px/1.2 var(--sans);padding:3px 9px;border-radius:999px;
  border:1px solid var(--lab-border-soft);
}
.bo-kw.is-hit{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-ink,var(--accent))}
.bo-kw.is-miss{background:var(--primary-bg);border-color:var(--primary);color:var(--primary-ink)}
.bo-gold{
  padding:10px 12px;border-radius:10px;
  background:color-mix(in srgb,var(--accent) 7%,var(--lab-surface));
  border:1px solid color-mix(in srgb,var(--accent) 28%,var(--lab-border-soft));
  font:700 13.5px/1.75 var(--sans);color:var(--ink);
}
@media screen and (max-width:720px){
  .on-p,.on-list li,.on-ulist li{font-size:var(--read-fs);line-height:var(--read-lh)}
  .on-sec h2{font-size:19px!important}
  .on-para,.on-p{margin-bottom:12px}
  .gl-anchor{max-width:100%}
  .gl-close{min-height:34px;padding:6px 12px}
}
@media (width < 768px){
  .bo-vcard{padding:9px 10px}
  .bo-ven{font-size:clamp(12.5px,3.4vw,14px)}
  .bo-chip{padding:5px 8px}
  .bo-card{padding:16px 14px}
  .bo-vgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bo-cgrid{grid-template-columns:minmax(0,1fr)}
}

@media (max-width:860px){
  .on-cmp-grid,.on-ax-grid,.lc-kv{grid-template-columns:minmax(0,1fr)}
  .lc-card{padding:16px 15px}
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

export function renderNarrativeBlock(b, blockIdx, { rich, hrich, railGlosses = false }) {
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
          const isExtra = !!(g && g.scope === "extra");
          const btn = `<button type="button" class="gl-anchor${isCode ? " is-code" : ""}${isExtra ? " is-extra" : ""}" data-gl-key="${esc(uid)}"${railGlosses ? " data-gl-rail" : ""} data-press aria-haspopup="dialog" aria-expanded="false"><span>${isCode ? esc(label) : hrich(label)}</span><i class="gl-plus" aria-hidden="true"></i></button>`;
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
              const isExtra = g && g.scope === "extra";
              const scopeBadge = isExtra
                ? `<span class="gl-scope is-extra">了解</span>`
                : `<span class="gl-scope is-exam">考纲</span>`;
              return `
              <div class="smooth-fold is-card-fold gl-fold${isExtra ? " is-extra" : ""}" data-gl-box="${esc(uid)}">
                <div class="smooth-fold-in">
                  <div class="gl-card-inner">
                    <div class="gl-card-hd">
                      <span class="gl-dot" aria-hidden="true"></span>
                      <strong>${hrich(g.label)}</strong>
                      ${scopeBadge}
                      <button type="button" class="gl-close" data-gl-close="${esc(uid)}" data-press aria-label="收起补充">收起</button>
                    </div>
                    <p>${rich(g.body)}</p>
                  </div>
                </div>
              </div>`;
            })
            .join("")}</div>`
        : "";

      return `<div class="on-para" data-on-para="${pi}">${bodyHtml}</div>${glossStack}`;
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
        ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
        ${b.label ? `<div class="on-sec-sub">${esc(b.label)}</div>` : ""}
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
        <h3>${hrich(b.title || "点击代码里的任意一个词，看它为什么存在")}</h3>
        ${b.label ? `<div class="on-sub-tag">${esc(b.label)}</div>` : ""}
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
      ${b.title ? `<div style="font:800 15.5px/1.4 var(--round);color:var(--ink);margin-bottom:4px">${hrich(b.title)}</div>` : ""}
      ${b.label ? `<div class="on-sub-tag">${esc(b.label)}</div>` : ""}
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
        <h3>${hrich(b.title || "点击每一步的英文依据标签，看它为什么能拿满分")}</h3>
        ${b.label ? `<div class="on-sub-tag">${esc(b.label)}</div>` : ""}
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
                  <span>${inlineFmt(o.text)}</span>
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

export function renderLabControlBlock(b, { rich, hrich }) {
  const inlineFmt = hrich || rich;
  const groups = Array.isArray(b.groups) ? b.groups : [];
  const renderedGroups = groups.map((g, gi) => ({
    id: g.id || `g-${gi}`,
    name: inlineFmt(g.name || `Group ${gi + 1}`),
    role: g.role || "",
    isNeg: /阴性|负对照|blank|negative/i.test(String(g.role || "")),
    reagents: inlineFmt(g.reagents || ""),
    expected: inlineFmt(g.expected || ""),
    why: rich(g.why || ""),
  }));
  const first = renderedGroups[0];

  const cardsHtml = renderedGroups
    .map(
      (g, gi) => `
      <button type="button" class="lc-grp${gi === 0 ? " is-on" : ""}" data-lc-grp="${gi}" data-press aria-pressed="${gi === 0 ? "true" : "false"}">
        <div class="lc-grp-top">
          <span class="lc-grp-name">${g.name}</span>
          ${g.role ? `<span class="lc-role${g.isNeg ? " is-neg" : ""}">${esc(g.role)}</span>` : ""}
        </div>
        <div class="lc-grp-reag">${g.reagents}</div>
        <div class="lc-grp-exp">${g.expected}</div>
      </button>`
    )
    .join("");

  const detailInit = first
    ? `<div class="lc-detail-hd">
        <strong>${first.name}</strong>
        ${first.role ? `<span class="lc-role${first.isNeg ? " is-neg" : ""}">${esc(first.role)}</span>` : ""}
      </div>
      <div class="lc-kv">
        <div class="lc-kv-box"><small>体系成分 / 操作条件</small><div>${first.reagents}</div></div>
        <div class="lc-kv-box"><small>预期实验现象</small><div>${first.expected}</div></div>
      </div>
      <p class="lc-why"><strong>对照组作用与原理：</strong>${first.why}</p>`
    : "";

  const printAllHtml = renderedGroups
    .map(
      (g) => `<div class="lc-print-row"><b>${g.name}</b>${g.role ? `（${esc(g.role)}）` : ""} · <b>体系：</b>${g.reagents} · <b>预期：</b>${g.expected} · <b>原理：</b>${g.why}</div>`
    )
    .join("");

  const tsList = Array.isArray(b.troubleshoot) && b.troubleshoot.length
    ? `<div class="lc-ts-wrap">
        <div class="lc-ts-title">${esc(b.troubleshootTitle || "异常现象排错演练（点击展开排查思路）")}</div>
        <div class="lc-ts-list">
          ${b.troubleshoot
            .map(
              (ts) => `
            <div class="on-fold" data-on-fold data-deep-fold>
              <button type="button" class="on-fold-btn" data-on-fold-btn aria-expanded="false">
                <span class="gl-dot" aria-hidden="true"></span>
                <span class="on-fold-q">${inlineFmt(ts.symptom)}</span>
                <span class="on-fold-state"><span data-on-fold-lbl>排查</span><i class="gl-plus" aria-hidden="true"></i></span>
              </button>
              <div class="smooth-fold on-fold-body" data-on-fold-body>
                <div class="smooth-fold-in">
                  <div class="on-fold-pad">
                    <p><strong>可能原因：</strong>${rich(ts.diagnosis)}</p>
                    ${ts.verify ? `<div class="lc-ts-verify"><strong>如何验证：</strong>${rich(ts.verify)}</div>` : ""}
                    ${ts.enPhrase ? `<div class="lc-ts-en"><strong>英文答题参考：</strong>${inlineFmt(ts.enPhrase)}</div>` : ""}
                  </div>
                </div>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </div>`
    : "";

  return `
  <section class="lc-card" data-lc-root>
    <div class="lc-head">
      <h3>${inlineFmt(b.title || "点击各实验组核对体系、预期现象与对照逻辑")}</h3>
      ${b.label ? `<div class="on-sub-tag">${esc(b.label)}</div>` : ""}
      ${b.scenario ? `<p class="lc-scenario">${rich(b.scenario)}</p>` : ""}
    </div>
    <div class="lc-grid" role="group" aria-label="实验分组对照">${cardsHtml}</div>
    <div class="lc-detail" data-lc-detail aria-live="polite">${detailInit}</div>
    <div class="lc-print-all">${printAllHtml}</div>
    <script type="application/json" data-lc-data>${JSON.stringify(renderedGroups).replace(/</g, "\\u003c")}</script>
    ${tsList}
  </section>`;
}

export const HISTORY_CSS = `
.card .history-table{table-layout:fixed;min-width:0}
.card .history-table :is(th,td){white-space:normal;overflow-wrap:anywhere}
.history-fold > .smooth-fold-in{padding:0}
@media(min-width:861px){.history-fold .history-table{border-top:1px solid var(--line-soft)}}
.history-toggle{display:block;margin:6px auto 0;padding:9px 14px;font:700 14px/1.5 var(--sans);
  color:var(--accent-ink);background:var(--accent-soft);border:0;border-radius:12px;cursor:pointer}
@media print{
  .history-toggle{display:none}
  .history-fold.smooth-fold{grid-template-rows:1fr;opacity:1;transition:none}
  .history-fold > .smooth-fold-in,.card:has(.history-table) .tablewrap{overflow:visible}
  .edge-unit:has(.history-table),.card:has(.history-table){break-inside:auto}
  .history-table tr{break-inside:avoid}
}
`;

export const HISTORY_JS = `
document.querySelectorAll(".history-toggle").forEach(button => {
  const fold = document.getElementById(button.getAttribute("aria-controls"));
  button.addEventListener("click", () => {
    const open = fold.classList.toggle("is-open");
    fold.inert = !open;
    button.setAttribute("aria-expanded", String(open));
    button.textContent = open ? button.dataset.close : button.dataset.open;
  });
});
`;

export function renderTableBlock(b, index, { rich, hrich }) {
  const initial = b.initialRows ?? 2;
  const fold = b.collapsible === true && initial > 0 && b.rows.length > initial;
  const label = b.collapseLabel || "历史记录";
  const open = `展开全部${label}（共 ${b.rows.length} ${label.endsWith("足迹") ? "次" : "条"}）`;
  const id = "history-" + index;
  const rows = list => list.map(row => `<tr>${row.map((cell, i) => {
    const heading = String(b.head[i] || "").replace(/\$([^$]*)\$/g, "$1");
    return `<td data-label="${fold ? esc(heading) : heading}">${rich(cell)}</td>`;
  }).join("")}</tr>`).join("");
  return `<section class="card">
      <div class="lbl">${rich(b.label || "对照表")}</div>
      ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
      ${b.text ? `<p class="sub" style="margin-bottom:14px">${rich(b.text)}</p>` : ""}
      <div class="tablewrap">
        <table${fold ? ' class="history-table"' : ""}>
          <thead><tr>${b.head.map((h) => `<th>${hrich(h)}</th>`).join("")}</tr></thead>
          <tbody>${rows(fold ? b.rows.slice(0, initial) : b.rows)}</tbody>
        </table>
      </div>${fold ? `
      <div class="smooth-fold history-fold" id="${id}" inert>
        <div class="smooth-fold-in"><div class="tablewrap">
          <table class="history-table" aria-label="${esc(label)}"><tbody>${rows(b.rows.slice(initial))}</tbody></table>
        </div></div>
      </div>
      <button type="button" class="history-toggle" aria-controls="${id}" aria-expanded="false"
        data-open="${esc(open)}" data-close="收起${esc(label)}">${esc(open)}</button>` : ""}
      ${b.note ? `<p class="sub" style="margin-top:12px">${rich(b.note)}</p>` : ""}
    </section>`;
}

export function renderBioOutputBlock(b, { rich, hrich, glossaryHref = "", blocks = [] }) {
  const inlineFmt = hrich || rich;
  const vocab = Array.isArray(b.vocab) ? b.vocab : [];
  const chunks = Array.isArray(b.chunks) ? b.chunks : [];
  const sentences = Array.isArray(b.sentences) ? b.sentences : [];
  const coreCount = vocab.filter((v) => isCoreVocab(v)).length;
  const bridgeCount = vocab.length - coreCount;
  const vocabPayload = vocab.map((v) => {
    const tier = getVocabTier(v);
    const aka = Array.isArray(v.aka) ? v.aka.map((x) => String(x || "").trim()).filter(Boolean) : [];
    const anc = resolveTermAnchor(v, blocks);
    return {
      en: esc(v.en || ""),
      enRaw: String(v.en || "").trim(),
      aka: aka.map((x) => esc(x)),
      ph: esc(v.ph || ""),
      zh: inlineFmt(v.zh || ""),
      def: v.def ? rich(v.def) : "",
      warn: v.warn ? rich(v.warn) : "",
      tier,
      core: tier === "core",
      slug: slugifyTerm(v.en || ""),
      anchorHash: anc && anc.hash ? anc.hash : "",
      anchorLabel: anc && anc.label ? anc.label : "",
    };
  });

  const vocabHtml = vocabPayload
    .map(
      (vp, vi) => `<button type="button" class="bo-vcard" aria-haspopup="dialog" aria-expanded="false" data-bo-peek data-bo-vi="${vi}" data-bo-tier="${vp.tier}" data-bo-core="${vp.core ? "1" : "0"}">
        <span class="bo-vcard-top">
          <span class="bo-ven" lang="en">${vp.en}</span>
          ${vp.core ? `<span class="bo-vcore">精讲</span>` : `<span class="bo-vbridge">衔接</span>`}
        </span>
        ${vp.aka.length ? `<span class="bo-vaka">= ${vp.aka.join(" / ")}</span>` : ""}
        ${vp.ph ? `<span class="bo-vph">${vp.ph}</span>` : ""}
        <span class="bo-vzh">${vp.zh}</span>
      </button>`
    )
    .join("");

  const chunksHtml = chunks
    .map(
      (c) => `<button type="button" class="bo-ccard" data-bo-peek>
        <span class="bo-cen">${esc(c.en || "")}</span>
        <span class="bo-czh">${inlineFmt(c.zh || "")}</span>
        ${c.ex ? `<span class="bo-cex">${esc(c.ex)}</span>` : ""}
        ${c.exZh ? `<span class="bo-cex-zh">${inlineFmt(c.exZh)}</span>` : ""}
      </button>`
    )
    .join("");

  const sentPayload = sentences.map((s) => ({
    zh: String(s.zh || ""),
    en: String(s.en || ""),
    blanks: Array.isArray(s.blanks) ? s.blanks : [],
    frame: String(s.frame || ""),
    keywords: Array.isArray(s.keywords) ? s.keywords : [],
  }));

  return `
  <section class="bo-card" data-bo-root>
    <div class="bo-head">
      <div>
        <h3>${inlineFmt(b.title || (sentences.length ? "词汇精讲 · 学术词块 · 三阶整句造句" : "词汇精讲与词块"))}</h3>
        ${b.label ? `<div class="on-sub-tag">${esc(b.label)}</div>` : ""}
        <p class="bo-sub">${b.subtitle ? inlineFmt(b.subtitle) : "把本节高频术语释义与英文输出合二为一：点选词卡看深度原理精讲，再练动宾词块与考场整句因果表达。"}</p>
      </div>
      <div class="bo-head-acts">
        ${glossaryHref ? `<a class="bo-dict-link" href="${esc(glossaryHref)}" data-press>${IC("book")}<span>本课词典 ↗</span></a>` : ""}
        <div class="on-mini-seg" data-bo-tabseg data-slide-group data-slide-clip role="tablist" aria-label="切换英文表达训练模式">
          <button type="button" class="is-on" data-bo-tab="vocab" data-press role="tab" aria-selected="true">词库与精讲 (${vocab.length})</button>
          <button type="button" data-bo-tab="chunks" data-press role="tab" aria-selected="false">词块 (${chunks.length})</button>
          ${sentences.length ? `<button type="button" data-bo-tab="write" data-press role="tab" aria-selected="false">整句造句 (${sentences.length})</button>` : ""}
        </div>
      </div>
    </div>

    <div class="bo-pane is-on" data-bo-pane="vocab">
      <div class="bo-bar">
        <div class="bo-mask-row" data-bo-vfilter data-slide-group data-slide-clip>
          <button type="button" class="bo-chip is-on" data-vfilter="all">全部词 (${vocab.length})</button>
          ${coreCount ? `<button type="button" class="bo-chip" data-vfilter="core">核心精讲 (${coreCount})</button>` : ""}
          ${bridgeCount ? `<button type="button" class="bo-chip" data-vfilter="bridge">英汉衔接 (${bridgeCount})</button>` : ""}
        </div>
        <div class="bo-mask-row" data-bo-vmask data-slide-group data-slide-clip>
          <button type="button" class="bo-chip is-on" data-mask="none">双语全显</button>
          <button type="button" class="bo-chip" data-mask="zh">遮中文测词义</button>
          <button type="button" class="bo-chip" data-mask="en">遮英文练拼写</button>
        </div>
      </div>
      <div class="bo-vgrid" data-bo-vgrid data-mask="none">${vocabHtml}</div>
      <script type="application/json" data-bo-vdata>${JSON.stringify(vocabPayload).replace(/</g, "\\u003c")}</script>
    </div>

    <div class="bo-pane" data-bo-pane="chunks">
      <div class="bo-bar">
        <span class="bo-bar-hint">遮英文自测会同步遮挡短语与英文例句，看中文例句反推后点击卡片掀开核对</span>
        <div class="bo-mask-row" data-bo-cmask data-slide-group data-slide-clip>
          <button type="button" class="bo-chip is-on" data-mask="none">双语全显</button>
          <button type="button" class="bo-chip" data-mask="en">遮英文自测</button>
        </div>
      </div>
      <div class="bo-cgrid" data-bo-cgrid data-mask="none">${chunksHtml}</div>
    </div>

    ${sentences.length ? `<div class="bo-pane" data-bo-pane="write">
      <div class="bo-bar">
        <div class="bo-snav" data-bo-snav data-slide-group data-slide-clip>
          ${sentPayload.map((_, si) => `<button type="button" class="bo-chip${si === 0 ? " is-on" : ""}" data-bo-si="${si}">句 ${si + 1}</button>`).join("")}
        </div>
        <div class="bo-mask-row" data-bo-wmode data-slide-group data-slide-clip>
          <button type="button" class="bo-chip is-on" data-wmode="cloze">① 词块挖空</button>
          <button type="button" class="bo-chip" data-wmode="frame">② 骨架半盲写</button>
          <button type="button" class="bo-chip" data-wmode="blind">③ 全盲默写</button>
        </div>
      </div>
      <div class="bo-sbox" data-bo-stage></div>
      <script type="application/json" data-bo-sdata>${JSON.stringify(sentPayload).replace(/</g, "\\u003c")}</script>
    </div>` : ""}
  </section>`.replace(/^[ \t]+$/gm, "");
}

export const OPEN_NARRATIVE_JS = `
(function(){
  function replaySwap(el){
    if(!el) return;
    if(window.__labSwap){ window.__labSwap(el); return; }
    el.classList.remove("lab-swap-in");
    void el.offsetWidth;
    el.classList.add("lab-swap-in");
  }
  function swapBox(el, fn, animate){
    if(!el) return;
    if(animate !== false && window.__labSwap){
      window.__labSwap(el, fn, { height: true });
    }else{
      if(typeof fn === "function") fn();
      if(animate !== false) replaySwap(el);
    }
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

  /* 单点释义与“全部展开”分离，后者仍使用原文中的可打印折展卡。 */
  var canSpeak = !!(window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function");
  function speakTerm(raw){
    if(!canSpeak || !raw) return;
    try{
      window.speechSynthesis.cancel();
      var clean = String(raw).split("/")[0].replace(/\\([^)]*\\)/g, "").trim();
      if(!clean) return;
      var u = new SpeechSynthesisUtterance(clean);
      u.lang = "en-US";
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    }catch(e){}
  }
  var activeTerm = null;
  var mobileTerm = matchMedia("(width < 768px)");
  // 原文换页或进入打印时立即释放模态和焦点约束。
  function dismissTerm(){ if(activeTerm) activeTerm.close(false, true); }
  document.addEventListener("learn:read-mode", dismissTerm, true);
  document.addEventListener("learn:view", dismissTerm);
  window.addEventListener("beforeprint", dismissTerm);
  document.addEventListener("learn:hints-off",function(){
    if(activeTerm?.trigger.hasAttribute("data-gl-auto")) dismissTerm();
  });
  function presentation(trigger){
    const auto=trigger.matches("[data-gl-auto],[data-gl-rail]");
    if(mobileTerm.matches || (auto && document.body.classList.contains("is-focus"))) return "sheet";
    if(auto && innerWidth>=1100 && document.querySelector(".rail")?.offsetWidth) return "rail";
    return "float";
  }
  function openTerm(trigger, content, label){
    if(activeTerm){
      var same = activeTerm.trigger === trigger;
      activeTerm.close(false);
      if(same) return;
    }
    const view=presentation(trigger), side=view==="rail", sheet=view==="sheet";
    var popup = document.createElement("dialog");
    if(side) popup.id="gl-side-note";
    else popup.className = "term-popup";
    if(sheet && trigger.hasAttribute("data-gl-auto")) popup.classList.add("is-auto-sheet");
    popup.setAttribute("aria-label", label);
    popup.innerHTML = '<div class="term-grip" aria-hidden="true"></div><button type="button" class="term-close" aria-label="关闭释义">×</button><div class="term-content"></div>';
    var scroller = popup.querySelector(".term-content");
    scroller.appendChild(content);
    var inline = trigger.matches("[data-gl-key],[data-gl-auto]");
    var selected = inline ? "is-open" : "is-sel";
    var wasOpen = trigger.classList.contains(selected);
    var listeners = new AbortController();
    var signal = listeners.signal;
    var seen = false;
    function close(restore, immediate){
      if(signal.aborted) return;
      listeners.abort();
      activeTerm = null;
      trigger.classList.toggle(selected, wasOpen);
      trigger.setAttribute("aria-expanded", String(wasOpen));
      popup.classList.remove("is-visible");
      popup.style.pointerEvents = "none";
      function finish(){
        popup.close();
        popup.remove();
        if(restore && trigger.isConnected && !activeTerm) trigger.focus({preventScroll:true});
      }
      if(side || immediate || document.documentElement.dataset.motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
      else setTimeout(finish, sheet ? 260 : 200);
    }
    function position(){
      if(presentation(trigger) !== view){ close(false, true); return; }
      if(sheet || side) return;
      var r = trigger.getBoundingClientRect();
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      // 深搜先触发 click，再滚向锚点。进入视口之后才因滚离而关闭。
      if(r.bottom > 0 && r.top < vh && r.width) seen = true;
      else if(seen){ close(false); return; }
      var w = popup.offsetWidth;
      var center = r.left + r.width/2;
      var left = Math.max(12, Math.min(center - w/2, vw - w - 12));
      var below = vh - r.bottom - 24, above = r.top - 24;
      var flip = below < scroller.scrollHeight && above > below;
      popup.classList.toggle("is-above", flip);
      popup.style.maxHeight = Math.min(vh - 28, Math.max(100, flip ? above : below)) + "px";
      popup.style.left = left + "px";
      popup.style.setProperty("--tip", Math.min(w - 22, Math.max(22, center - left)) + "px");
      var top = flip ? r.top - popup.offsetHeight - 12 : r.bottom + 12;
      popup.style.top = Math.max(12, Math.min(top, vh - popup.offsetHeight - 12)) + "px";
    }
    activeTerm = {trigger:trigger, close:close};
    trigger.classList.add(selected);
    trigger.setAttribute("aria-expanded","true");
    if(side){
      const rail=document.querySelector(".rail");
      rail.prepend(popup);
      rail.scrollTop=0;
    }else document.body.appendChild(popup);
    // 原生模态负责焦点约束。避免固定 body 改写 scrollY 和吸顶阶段栏。
    if(sheet) popup.showModal();
    else popup.show();
    position();
    void popup.offsetWidth;
    popup.classList.add("is-visible");
    popup.querySelector(".term-close").onclick = function(){close(true);};
    popup.addEventListener("cancel", function(e){e.preventDefault(); close(true);});
    window.addEventListener("resize", position, {signal:signal});
    if(sheet){
      popup.addEventListener("click", function(e){if(e.target === popup) close(true);});
      var start;
      popup.addEventListener("touchstart", function(e){
        start = e.touches.length === 1 && (scroller.scrollTop <= 0 || !scroller.contains(e.target)) ? e.touches[0] : null;
      }, {passive:true});
      popup.addEventListener("touchmove", function(e){
        if(e.touches.length !== 1) start = null;
        if(start && e.touches[0].clientY > start.clientY && e.cancelable) e.preventDefault();
      }, {passive:false});
      popup.addEventListener("touchend", function(e){
        if(!start) return;
        var end = e.changedTouches[0], dy = end.clientY - start.clientY;
        if(dy > 34 && dy > Math.abs(end.clientX - start.clientX)) close(true);
        start = null;
      });
    }else{
      if(!side) window.addEventListener("scroll", position, {signal:signal, passive:true});
      document.addEventListener("click",function(e){
        if(!popup.contains(e.target) && !trigger.contains(e.target) && e.target.closest("button,a,[role=button]")) close(false,true);
      },{signal:signal,capture:true});
      document.addEventListener("pointerdown", function(e){
        if(!popup.contains(e.target) && !trigger.contains(e.target)) close(false);
      }, {signal:signal, capture:true});
      document.addEventListener("keydown", function(e){
        if(e.key === "Escape"){ e.preventDefault(); close(true); }
      }, {signal:signal, capture:true});
    }
  }
  const terms=JSON.parse(document.getElementById("learn-auto-gloss-data")?.textContent || "[]");
  document.addEventListener("click",function(e){
    const trigger=e.target.closest("[data-gl-auto]");
    if(!trigger || trigger.disabled) return;
    const term=terms.find(it=>it.slug===trigger.dataset.glAuto);
    if(!term) return;
    const detail=document.createElement("div");
    detail.className="gl-auto-detail";
    detail.innerHTML='<div class="bo-vdetail-hd"><strong class="bo-vdetail-en" lang="en"></strong>'+
      '<span class="bo-vdetail-ph"></span><span class="bo-vdetail-zh">'+term.zhHtml+'</span></div>'+
      '<div class="bo-vdetail-actions"><button type="button" class="bo-speak-btn">发音</button>'+
      '<a class="bo-jump-btn" href="../../glossary.html#term-'+term.slug+'">跳词典 ↗</a></div>'+
      (term.defHtml?'<p class="bo-vdetail-def">'+term.defHtml+'</p>':"")+
      (term.warnHtml?'<div class="bo-vdetail-warn"><strong>易错提醒</strong> '+term.warnHtml+'</div>':"");
    detail.querySelector("strong").textContent=term.en;
    detail.querySelector(".bo-vdetail-ph").textContent=term.ph||"";
    const speak=detail.querySelector("button");
    speak.disabled=!canSpeak;
    speak.onclick=()=>speakTerm(term.en);
    openTerm(trigger,detail,term.en);
  });
  function setGloss(key, open){
    var box = document.querySelector('[data-gl-box="'+key+'"]');
    var anc = document.querySelector('[data-gl-key="'+key+'"]');
    if(box) box.classList.toggle("is-open", open);
    if(anc){
      anc.classList.toggle("is-open", open);
      anc.setAttribute("aria-expanded", String(open));
    }
  }
  document.addEventListener("click", function(e){
    var anc = e.target.closest("[data-gl-key]");
    if(anc){
      var key = anc.getAttribute("data-gl-key");
      var original = document.querySelector('[data-gl-box="'+key+'"]');
      if(!original) return;
      var card = document.createElement("div");
      card.className = "gl-fold is-open";
      card.classList.toggle("is-extra", original.classList.contains("is-extra"));
      card.appendChild(original.querySelector(".gl-card-inner").cloneNode(true));
      card.querySelector(".gl-close").remove();
      openTerm(anc, card, card.querySelector("strong").textContent);
    }
    var cls = e.target.closest("[data-gl-close]");
    if(cls) setGloss(cls.getAttribute("data-gl-close"), false);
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
        setGloss(a.getAttribute("data-gl-key"), allOpen);
      });
      document.querySelectorAll("[data-deep-fold]").forEach(function(f){
        syncOnFold(f, allOpen);
      });
    });
  }

  /* ── 4. 课程目录抽屉交互已统一迁至 reading-flow.mjs，全站 65 节学案共享 ── */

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
        swapBox(panel, function(){
          panel.innerHTML =
            '<div class="on-tp-top"><span class="on-tp-code">'+t.code.replace(/</g,"&lt;")+'</span><span class="on-tp-role">'+t.role+'</span></div>'+
            '<p class="on-tp-short">'+t.short+'</p>'+
            '<div class="on-tp-row"><b>为什么这样写：</b>'+t.why+'</div>'+
            (t.python ? '<div class="on-tp-row"><b>对照 Python：</b>'+t.python+'</div>' : '')+
            (t.depth ? '<div class="on-tp-row"><b>进度提示：</b>'+t.depth+'</div>' : '');
        }, animate);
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
          swapBox(out, function(){
            out.innerHTML =
              '<div><strong>触发阶段：</strong>'+btn.getAttribute("data-b-stage")+'</div>'+
              '<div class="on-err-line">'+btn.getAttribute("data-b-err")+'</div>'+
              '<div>'+btn.getAttribute("data-b-exp")+'</div>';
          }, true);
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
        var alreadyOpen = !!(fold && fold.classList.contains("is-open"));
        swapBox(out, function(){
          out.innerHTML = '<div class="on-nv-crash">'+tr.crash+'</div><div class="on-nv-lesson"><strong>为什么必须留着这条前提：</strong>'+tr.lesson+'</div>';
        }, alreadyOpen);
        if(fold) fold.classList.add("is-open");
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
      swapBox(note, function(){ note.innerHTML = info[k] || ""; }, animate);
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

  document.querySelectorAll("[data-lc-root]").forEach(function(root){
    var dataEl = root.querySelector("[data-lc-data]");
    var detail = root.querySelector("[data-lc-detail]");
    if(!dataEl || !detail) return;
    var groups = [];
    try { groups = JSON.parse(dataEl.textContent || "[]"); } catch(e) {}
    var btns = Array.prototype.slice.call(root.querySelectorAll("[data-lc-grp]"));
    function show(idx){
      var g = groups[idx];
      if(!g) return;
      btns.forEach(function(b, bi){
        var on = bi === idx;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      var roleBadge = g.role ? '<span class="lc-role' + (g.isNeg ? ' is-neg' : '') + '">' + g.role + '</span>' : '';
      swapBox(detail, function(){
        detail.innerHTML =
          '<div class="lc-detail-hd"><strong>' + g.name + '</strong>' + roleBadge + '</div>' +
          '<div class="lc-kv">' +
            '<div class="lc-kv-box"><small>体系成分 / 操作条件</small><div>' + g.reagents + '</div></div>' +
            '<div class="lc-kv-box"><small>预期实验现象</small><div>' + g.expected + '</div></div>' +
          '</div>' +
          '<p class="lc-why"><strong>对照组作用与原理：</strong>' + g.why + '</p>';
      }, true);
    }
    btns.forEach(function(b, bi){
      b.addEventListener("click", function(){ show(bi); });
    });
  });

  document.querySelectorAll("[data-bo-root]").forEach(function(root){
    var tabs = root.querySelectorAll("[data-bo-tab]");
    var panes = root.querySelectorAll("[data-bo-pane]");
    tabs.forEach(function(t){
      t.addEventListener("click", function(){
        var k = t.getAttribute("data-bo-tab");
        tabs.forEach(function(x){
          var on = x === t;
          x.classList.toggle("is-on", on);
          x.setAttribute("aria-selected", on ? "true" : "false");
        });
        panes.forEach(function(p){
          var on = p.getAttribute("data-bo-pane") === k;
          p.classList.toggle("is-on", on);
          if(on){
            replaySwap(p);
            if(window.__labSyncSlider){
              p.querySelectorAll("[data-slide-group]").forEach(function(sg){ window.__labSyncSlider(sg, true); });
            }
          }
        });
        if(window.__labSyncSlider) window.__labSyncSlider(t);
      });
    });

    var vDataEl = root.querySelector("[data-bo-vdata]");
    var vGrid = root.querySelector("[data-bo-vgrid]");
    var vItems = [];
    if(vDataEl){ try { vItems = JSON.parse(vDataEl.textContent || "[]"); } catch(e) {} }

    function renderVDetail(card, idx){
      var it = vItems[idx];
      if(!it) return;
      var volIco = window.__learnIcon ? window.__learnIcon("volume") : "";
      var akaHtml = (it.aka && it.aka.length)
        ? '<div class="bo-vdetail-aka"><span>同义表达：</span>' + it.aka.map(function(a){ return '<code>' + a + '</code>'; }).join("") + '</div>'
        : "";
      var speakHtml = canSpeak
        ? '<button type="button" class="bo-speak-btn" data-bo-speak="' + escHtml(it.enRaw || "") + '" aria-label="朗读英文">' + volIco + '<span>发音</span></button>'
        : "";
      var jumpHtml = it.anchorHash
        ? '<a class="bo-jump-btn" href="' + escHtml(it.anchorHash) + '" data-bo-jump="' + escHtml(it.anchorHash) + '" title="' + escHtml(it.anchorLabel || "定位讲解") + '" data-press>↑ 正文</a>'
        : "";
      var detail = document.createElement("div");
      detail.setAttribute("data-bo-vdetail", "");
      detail.innerHTML =
        '<div class="bo-vdetail-hd">' +
          '<span class="bo-vdetail-en" lang="en">' + it.en + '</span>' +
          '<span class="bo-vdetail-zh">' + it.zh + '</span>' +
          '<span class="bo-vdetail-tier ' + (it.core ? 'is-core' : 'is-bridge') + '">' + (it.core ? '核心精讲' : '英汉衔接') + '</span>' +
          (it.ph ? '<span class="bo-vdetail-ph">' + it.ph + '</span>' : '') +
        '</div>' +
        akaHtml +
        '<p class="bo-vdetail-def">' + (it.def || (it.zh + '。')) + '</p>' +
        (it.warn ? '<div class="bo-vdetail-warn"><strong>易错提醒</strong> ' + it.warn + '</div>' : '') +
        (speakHtml || jumpHtml ? '<div class="bo-vdetail-actions">' + speakHtml + jumpHtml + '</div>' : '');
      detail.addEventListener("click", function(e){
        if(e.target.closest("[data-bo-speak]")) speakTerm(it.enRaw);
        if(e.target.closest("[data-bo-jump]")){
          activeTerm.close(false, true);
          if(window.__learnJumpToAnchor){
            e.preventDefault();
            try{ history.replaceState(null, "", it.anchorHash); }catch(err){}
            window.__learnJumpToAnchor(it.anchorHash, false);
          }
        }
      });
      openTerm(card, detail, it.enRaw);
    }

    var vfRow = root.querySelector("[data-bo-vfilter]");
    if(vfRow && vGrid){
      vfRow.querySelectorAll("[data-vfilter]").forEach(function(fb){
        fb.addEventListener("click", function(){
          var mode = fb.getAttribute("data-vfilter");
          vfRow.querySelectorAll("[data-vfilter]").forEach(function(x){ x.classList.toggle("is-on", x === fb); });
          if(window.__labSyncSlider) window.__labSyncSlider(fb);
          vGrid.querySelectorAll(".bo-vcard").forEach(function(card){
            var tier = card.getAttribute("data-bo-tier") || (card.getAttribute("data-bo-core") === "1" ? "core" : "bridge");
            var hide = (mode === "core" && tier !== "core") || (mode === "bridge" && tier !== "bridge");
            card.classList.toggle("is-hidden", hide);
          });
          replaySwap(vGrid);
        });
      });
    }

    var vmRow = root.querySelector("[data-bo-vmask]");
    if(vmRow && vGrid){
      vmRow.querySelectorAll("[data-mask]").forEach(function(b){
        b.addEventListener("click", function(){
          var m = b.getAttribute("data-mask");
          vGrid.setAttribute("data-mask", m);
          vGrid.querySelectorAll(".is-peek").forEach(function(x){ x.classList.remove("is-peek"); });
          vmRow.querySelectorAll("[data-mask]").forEach(function(x){ x.classList.toggle("is-on", x === b); });
          if(window.__labSyncSlider) window.__labSyncSlider(b);
        });
      });
      vGrid.querySelectorAll(".bo-vcard").forEach(function(card){
        card.addEventListener("click", function(){
          if(vGrid.dataset.mask !== "none" && !card.classList.toggle("is-peek")){
            if(activeTerm) activeTerm.close(false);
            return;
          }
          renderVDetail(card, Number(card.dataset.boVi));
        });
      });
    }

    function bindMask(rowSel, gridSel){
      var row = root.querySelector(rowSel);
      var grid = root.querySelector(gridSel);
      if(!row || !grid) return;
      row.querySelectorAll("[data-mask]").forEach(function(b){
        b.addEventListener("click", function(){
          var m = b.getAttribute("data-mask");
          grid.setAttribute("data-mask", m);
          grid.querySelectorAll(".is-peek").forEach(function(x){ x.classList.remove("is-peek"); });
          row.querySelectorAll("[data-mask]").forEach(function(x){ x.classList.toggle("is-on", x === b); });
          if(window.__labSyncSlider) window.__labSyncSlider(b);
        });
      });
      grid.querySelectorAll("[data-bo-peek]").forEach(function(card){
        card.addEventListener("click", function(){
          if(grid.getAttribute("data-mask") !== "none") card.classList.toggle("is-peek");
        });
      });
    }
    bindMask("[data-bo-cmask]", "[data-bo-cgrid]");

    var dataEl = root.querySelector("[data-bo-sdata]");
    var stage = root.querySelector("[data-bo-stage]");
    if(!dataEl || !stage) return;
    var sents = [];
    try { sents = JSON.parse(dataEl.textContent || "[]"); } catch(e) {}
    if(!sents.length) return;

    var curIdx = 0, wmode = "cloze";
    var escHtml = function(s){
      return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
    };

    function renderSentence(){
      var s = sents[curIdx];
      if(!s) return;
      root.querySelectorAll("[data-bo-si]").forEach(function(b, bi){
        var on = bi === curIdx;
        b.classList.toggle("is-on", on);
        if(on && window.__labSyncSlider) window.__labSyncSlider(b);
      });
      root.querySelectorAll("[data-wmode]").forEach(function(b){
        var on = b.getAttribute("data-wmode") === wmode;
        b.classList.toggle("is-on", on);
        if(on && window.__labSyncSlider) window.__labSyncSlider(b);
      });

      if(wmode === "cloze"){
        var line = escHtml(s.en);
        var blanks = s.blanks && s.blanks.length ? s.blanks : s.keywords.slice(0, 4);
        blanks.forEach(function(bk, bi){
          var re = new RegExp(bk.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\\\$&"), "i");
          line = line.replace(re, '<button type="button" class="bo-slot" data-slot="'+bi+'" data-ans="'+escHtml(bk)+'">___</button>');
        });
        var bank = blanks.slice().sort(function(a, b){ return (a.length * 7 + a.charCodeAt(0)) - (b.length * 7 + b.charCodeAt(0)); });
        stage.innerHTML =
          '<div class="bo-szh">中文考意：' + escHtml(s.zh) + '</div>' +
          '<div class="bo-cloze-line">' + line + '</div>' +
          '<div class="bo-bank">' + bank.map(function(w, wi){
            return '<button type="button" class="bo-word" data-bword="'+wi+'" data-val="'+escHtml(w)+'">'+escHtml(w)+'</button>';
          }).join("") + '</div>' +
          '<div class="bo-acts">' +
            '<button type="button" class="cl-act-btn" data-bo-check>核对拼句</button>' +
            '<button type="button" class="cl-act-btn" data-bo-reset>清空重拼</button>' +
            '<button type="button" class="cl-act-btn" data-bo-next>下一句 →</button>' +
          '</div>' +
          '<div class="smooth-fold bo-fb-fold" data-bo-fb-fold><div class="smooth-fold-in"><div class="bo-fb" data-bo-fb></div></div></div>';

        var slots = Array.prototype.slice.call(stage.querySelectorAll(".bo-slot"));
        var words = Array.prototype.slice.call(stage.querySelectorAll(".bo-word"));
        words.forEach(function(wb){
          wb.addEventListener("click", function(){
            var empty = slots.find(function(sl){ return !sl.classList.contains("is-filled"); });
            if(!empty) return;
            empty.textContent = wb.getAttribute("data-val");
            empty.setAttribute("data-src", wb.getAttribute("data-bword"));
            empty.classList.add("is-filled");
            empty.classList.remove("is-ok","is-bad");
            wb.classList.add("is-used");
          });
        });
        slots.forEach(function(sl){
          sl.addEventListener("click", function(){
            if(!sl.classList.contains("is-filled")) return;
            var srcId = sl.getAttribute("data-src");
            var wb = stage.querySelector('[data-bword="'+srcId+'"]');
            if(wb) wb.classList.remove("is-used");
            sl.textContent = "___";
            sl.classList.remove("is-filled","is-ok","is-bad");
          });
        });
        stage.querySelector("[data-bo-check]").addEventListener("click", function(){
          var okCnt = 0;
          slots.forEach(function(sl){
            var good = sl.textContent.trim().toLowerCase() === (sl.getAttribute("data-ans")||"").trim().toLowerCase();
            sl.classList.toggle("is-ok", good);
            sl.classList.toggle("is-bad", !good);
            if(good) okCnt++;
          });
          var fb = stage.querySelector("[data-bo-fb]");
          var fbFold = stage.querySelector("[data-bo-fb-fold]");
          fb.innerHTML = '<strong>拼句结果：命中 ' + okCnt + ' / ' + slots.length + ' 处词块</strong>' +
            '<div class="bo-gold" style="margin-top:8px">' + escHtml(s.en) + '</div>';
          if(fbFold) fbFold.classList.add("is-open");
          if(okCnt === slots.length && window.__labBurst) window.__labBurst(stage.querySelector("[data-bo-check]"), 7);
        });
        stage.querySelector("[data-bo-reset]").addEventListener("click", renderSentence);
      } else {
        var frameHtml = wmode === "frame" && s.frame
          ? '<div class="bo-frame-box">句干骨架：' + escHtml(s.frame) + '</div>'
          : '';
        stage.innerHTML =
          '<div class="bo-szh">中文考意：' + escHtml(s.zh) + '</div>' +
          frameHtml +
          '<textarea class="bo-ta" data-bo-ta placeholder="' + (wmode === "frame" ? "照着上方句干骨架，把完整英文因果句敲出来…" : "不看任何提示，试着独立写出完整英文得分句…") + '"></textarea>' +
          '<div class="bo-acts">' +
            '<button type="button" class="cl-act-btn" data-bo-grade>离线核对踩分关键词</button>' +
            '<button type="button" class="cl-act-btn" data-bo-next>下一句 →</button>' +
          '</div>' +
          '<div class="smooth-fold bo-fb-fold" data-bo-fb-fold><div class="smooth-fold-in"><div class="bo-fb" data-bo-fb></div></div></div>';

        stage.querySelector("[data-bo-grade]").addEventListener("click", function(){
          var val = (stage.querySelector("[data-bo-ta]").value || "").toLowerCase();
          var kws = s.keywords && s.keywords.length ? s.keywords : (s.blanks || []);
          var hits = 0;
          var chips = kws.map(function(kw){
            var norm = String(kw).toLowerCase().replace(/[^a-z0-9\\s'-]/g, "").replace(/\\s+/g, " ").trim();
            var normVal = val.replace(/[^a-z0-9\\s'-]/g, " ").replace(/\\s+/g, " ");
            var stem = norm.length > 5 && norm.indexOf(" ") < 0 ? norm.slice(0, norm.length - 1) : norm;
            var ok = norm && (normVal.indexOf(norm) >= 0 || (stem.length >= 5 && normVal.indexOf(stem) >= 0));
            if(ok) hits++;
            return '<span class="bo-kw ' + (ok ? "is-hit" : "is-miss") + '">' + (ok ? "✓ " : "漏 ") + escHtml(kw) + '</span>';
          }).join("");
          var fb = stage.querySelector("[data-bo-fb]");
          var fbFold = stage.querySelector("[data-bo-fb-fold]");
          fb.innerHTML =
            '<strong>离线关键词比对：命中 ' + hits + ' / ' + kws.length + ' 个得分词块</strong>' +
            '<div class="bo-kw-row">' + chips + '</div>' +
            '<div class="bo-gold"><strong>Campbell 高分参考句：</strong>' + escHtml(s.en) + '</div>';
          if(fbFold) fbFold.classList.add("is-open");
          if(hits === kws.length && kws.length > 0 && window.__labBurst) window.__labBurst(stage.querySelector("[data-bo-grade]"), 7);
        });
      }
      var nxt = stage.querySelector("[data-bo-next]");
      if(nxt) nxt.addEventListener("click", function(){
        curIdx = (curIdx + 1) % sents.length;
        renderSentence();
      });
      replaySwap(stage);
    }

    root.querySelectorAll("[data-bo-si]").forEach(function(b, bi){
      b.addEventListener("click", function(){ curIdx = bi; renderSentence(); });
    });
    root.querySelectorAll("[data-wmode]").forEach(function(b){
      b.addEventListener("click", function(){ wmode = b.getAttribute("data-wmode"); renderSentence(); });
    });
    renderSentence();
  });
})();
`;
