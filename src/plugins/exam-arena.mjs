/* ============================================================
   Learn · L3 页面引擎：考前冲刺与 限时判型中心（Exam Arena）
   - 输入：courses/<id>/exam-*.json（纯语义数据，无 HTML/CSS/JS）
   - 输出：courses/<id>/exam-*.html（离线自包含三阶段备考闭环）
     1. 高频考点与易混概念对照
     2. 选择题干线索（渲染前先采样按钮坐标防粒子飞边）+ 限时闪电判型冲刺
     3. 自动汇入薄弱题型清单 + 考前 60 秒自检表（localStorage 持久化）
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { siteTopbar, courseSubnav, SITE_FAVICON } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { AI_CLIENT_RUNTIME_JS } from "../core/ai-client.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { CODE_BLOCK_CSS, renderCodeLines } from "./code-block.mjs";
import { SCRATCHPAD_CSS, SCRATCHPAD_JS } from "./scratchpad.mjs";

const REL = "../../";

// 每次只对刚读出的本卷快照施加一次编辑。旧键仅用于首次迁移，读取失败时禁止回写空快照。
export function createExamRecord(storage, key, legacyKey, select, initial) {
  function read(migrate) {
    const raw = storage().getItem(key);
    const legacy = raw === null;
    const data = legacy ? storage().getItem(legacyKey) : raw;
    if (data === null) return initial();
    const value = select(JSON.parse(data), legacy);
    if (legacy && migrate) {
      try { storage().setItem(key, JSON.stringify(value)); } catch {} // 仍可从旧键读取
    }
    return value;
  }
  function update(edit) {
    try {
      const before = read(false);
      const after = edit(before);
      const json = JSON.stringify(after);
      const changed = json !== JSON.stringify(before);
      if (changed) storage().setItem(key, json);
      return { ok: true, changed };
    } catch (error) { return { ok: false, error }; }
  }
  return {
    key, update,
    load() { try { return read(true); } catch { return initial(); } },
    set(id, value) {
      return update(before => {
        const after = { ...before };
        if (value === undefined) delete after[id];
        else after[id] = value;
        return after;
      });
    },
  };
}

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const EXAM_ARENA_CSS = `
.ea-wrap [hidden]{display:none!important}
.arena-print{margin-left:auto}
.a4-sheet{display:none}
@page{size:A4 portrait;margin:10mm}
@media print{
  html,body.xa.has-topbar{margin:0!important;padding:0!important;background:white!important;color:#111!important}
  body.xa > :not(.a4-sheet),.site-bar,.arena-nav-bar,.arena-pane,.wall-seg,button,body::before,body::after{display:none!important}
  .a4-sheet{display:block;width:100%;font:10.5px/1.38 var(--sans);overflow-wrap:anywhere}
  .a4-sheet *{color:#111!important;background:transparent!important;box-shadow:none!important;text-shadow:none!important}
  .a4-sheet h1{font:800 17px/1.3 var(--sans);margin:0 0 6px}
  .a4-sheet h2{font:800 14px/1.4 var(--sans);margin:8px 0 5px;border-bottom:1.5px solid;break-after:avoid}
  .a4-sheet h3{font:800 12px/1.4 var(--sans);margin:0 0 3px}
  .a4-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 12px;align-items:start}
  .a4-block{min-width:0;break-inside:avoid;page-break-inside:avoid;border:1px solid #aaa;border-radius:5px;padding:5px 6px}
  .a4-sheet .a4-block :is(.ea-bio-fx,.wall-points,.ea-example,.katex-display){font-size:inherit;line-height:inherit;margin:2px 0;border:0;gap:2px;overflow:visible}
  .a4-sheet .a4-block .ea-example{padding:0}
  .a4-sheet .a4-block .ea-code-pre{font-size:9.5px;line-height:1.35;overflow:visible}
  .a4-sheet .cb-no{display:none}
  .a4-sheet .wall-points li::marker{color:#111}
  .a4-sheet .a4-block .cb-line{padding:0}
  .a4-sheet .katex-display > .katex{font-size:.92em}
  .a4-check{break-inside:avoid;padding-left:1.3em;text-indent:-1.3em}
}
.ea-wrap{hanging-punctuation:none;max-width:1100px;margin:0 auto;padding:24px 24px 88px}
.ea-head{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:20px}
.ea-head-main{min-width:0;flex:1 1 360px}
.ea-head-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:0 0 auto}
.ea-crumb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;font:800 12.5px var(--sans);color:var(--ink2)}
.ea-crumb a{display:inline-flex;align-items:center;min-height:24px;padding-block:2px;color:var(--accent-ink,var(--accent));text-decoration:none}
.ea-crumb a:hover{text-decoration:underline}
.ea-head h1{margin:0 0 8px;font:800 clamp(24px,4vw,34px)/1.22 var(--round);color:var(--ink)}
.ea-sub{margin:0;font-size:14.5px;line-height:1.8;color:var(--ink2);max-width:68ch;text-wrap:pretty}

.arena-nav-bar{
  display:flex;align-items:center;gap:8px;
  border-radius:12px;margin-bottom:18px;
}
.arena-tabs{
  display:flex;width:100%;padding:4px;gap:4px;flex-wrap:nowrap;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .arena-tabs{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.arena-tabs button{
  flex:1 1 auto;justify-content:center;white-space:nowrap;
  border:0;border-radius:8px;background:transparent;
  color:var(--ink2);font:800 13px/1.2 var(--sans);padding:9px 10px;cursor:pointer;
  display:inline-flex;align-items:center;gap:6px;transition:color var(--dur-fast);
}
.arena-tabs button.is-on{color:var(--on-accent)}
.arena-badge{
  display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;
  padding:0 5px;border-radius:999px;font:800 11px var(--sans);
  background:var(--primary-bg);color:var(--primary-ink);border:1.5px solid var(--line);
}
.arena-tabs button.is-on .arena-badge{background:rgba(255,255,255,.22);color:var(--on-accent);border-color:rgba(255,255,255,.55)}

.arena-pane{display:none}
.arena-pane.is-on{display:block;animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}

.ar-sec{padding:16px 0 0;margin-bottom:22px;border-top:1px solid var(--lab-border-soft)}
.ar-sec-hd{
  display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:16px;
}
.ar-sec-hd h2{margin:0;font:800 20px/1.3 var(--round);color:var(--ink)}
.ar-sec-sub{margin:4px 0 0;font:600 13px/1.55 var(--sans);color:var(--ink2)}

.wall-seg{
  display:inline-flex;padding:3px;gap:2px;flex-wrap:wrap;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .wall-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.wall-seg button{
  border:0;border-radius:8px;background:transparent;color:var(--ink2);
  font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;
}
.wall-seg button.is-on{color:var(--on-accent)}

.wall-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.wall-card{
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  padding:18px;display:flex;flex-direction:column;gap:14px;min-width:0;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.wall-card:hover{transform:translate(-1px,-2px);box-shadow:3px 4px 0 var(--line)}
.wall-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wall-sec{
  display:inline-flex;align-items:center;min-height:26px;
  font:800 11.5px var(--sans);padding:3px 9px;border-radius:999px;border:1.5px solid var(--line);
  background:var(--lab-surface);color:var(--accent-ink,var(--accent));text-decoration:none;white-space:nowrap;flex:none;
}
.wall-sec:hover{background:var(--primary-bg)}
.wall-card h3{margin:0;font:750 17px/1.45 var(--round);color:var(--ink)}
.wall-fx,.buster-fx{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.ea-example{
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);border-radius:10px;
  padding:12px;overflow-x:auto;text-align:center;
}
.wall-fx .katex-display{margin:0;padding:1px 0;font-size:.96em}
.ea-example .ea-code-pre{padding:0}
.ea-bio-fx,.wall-points,.buster-desc{font:400 14.5px/1.72 var(--sans);color:var(--ink);overflow-wrap:anywhere}
.ea-bio-fx.is-lead{font-weight:600}
.buster-fx:empty{display:none}
.wall-points{padding:0 0 0 1.25em;margin:0;display:grid;gap:7px}
.wall-points li{padding-inline-start:3px}
.wall-points li::marker{color:var(--accent)}
.ea-wrap code.ic{font-weight:500;background:color-mix(in srgb,var(--accent) 6%,var(--lab-surface));border:0}
.ea-wrap strong code.ic{font-weight:700}
.ea-bio-stem{text-align:left;max-width:620px;width:100%;font:500 15px/1.75 var(--sans);color:var(--ink);background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);border-radius:12px;padding:14px 16px}
.wall-pit,.wall-sig,.buster-diff{font:400 14px/1.72 var(--sans);color:var(--ink);overflow-wrap:anywhere}
.wall-pit{
  --warm:#ce8529;background:color-mix(in srgb,var(--warm) 8%,var(--lab-surface));
  border:1px solid color-mix(in srgb,var(--warm) 24%,transparent);border-radius:10px;padding:10px 12px;
}
.wall-pit b,.wall-sig b,.buster-diff b{
  display:table;margin-bottom:5px;font:700 12px/1.6 var(--sans);
  color:color-mix(in srgb,var(--accent) 55%,var(--ink));
}
.wall-pit b{
  padding:1px 7px;border-radius:6px;background:color-mix(in srgb,var(--warm) 15%,transparent);
  color:color-mix(in srgb,#914809 65%,var(--ink));
}
.xa-night .wall-pit b{color:#ffda9f}
.wall-sig{padding-inline:2px}
.buster-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.buster-col{
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  padding:18px 16px;display:flex;flex-direction:column;gap:14px;min-width:0;
}
.buster-col h3,.buster-col h4{margin:0;font:750 16px/1.45 var(--round);color:var(--ink)}
.buster-fx .katex-display{margin:0;font-size:.92em}
.buster-fx .ea-example{padding:10px}
.buster-diff{margin-top:auto;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--accent) 9%,var(--lab-surface))}

.dt-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:18px;align-items:stretch}
.dt-box{background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:12px}
.dt-q{font:800 15.5px/1.45 var(--round);color:var(--ink)}
.dt-opts{display:flex;flex-direction:column;gap:8px}
.dt-opt{
  text-align:left;padding:10px 13px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);color:var(--ink);font:700 13.5px/1.45 var(--sans);
  cursor:pointer;box-shadow:2px 2px 0 var(--line);
  transition:transform var(--dur-fast),background var(--dur-fast);
}
.dt-opt:hover{background:var(--primary-bg);transform:translate(-1px,-1px)}
.dt-result{background:var(--lab-surface);border:2px dashed var(--accent);border-radius:14px;padding:18px 20px;display:flex;flex-direction:column;justify-content:center;gap:10px}
.dt-res-tag{display:inline-flex;align-self:flex-start;padding:3px 10px;border-radius:999px;background:var(--accent);color:var(--on-accent);font:800 12px var(--sans)}
.xa-night .dt-res-tag{background:var(--night-pill-bg,var(--accent-deep));border:1.5px solid var(--accent)}

.sprint-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.sprint-stats{display:flex;gap:10px;flex-wrap:wrap;align-items:center;font:800 13px var(--sans);color:var(--ink2)}
.sprint-stats b{color:var(--ink);font-variant-numeric:tabular-nums}
.sprint-bar{height:9px;border:2px solid var(--line);border-radius:999px;overflow:hidden;background:var(--lab-surface-2);margin-bottom:16px}
.sprint-bar i{display:block;height:100%;width:100%;background:var(--accent);transition:width 100ms linear,background 200ms}
.sprint-bar.is-hot i{background:var(--xa-mark)}
.sprint-stage{
  min-height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;
  border:2px dashed var(--lab-border-soft);border-radius:14px;background:var(--lab-surface-2);
  padding:18px 16px;margin-bottom:16px;text-align:center;
}
.sprint-stage .katex-display{margin:0}
.sprint-tag{font:800 12px var(--sans);color:var(--ink2);letter-spacing:.08em}
.sprint-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.sprint-btn{
  padding:12px 14px;border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface);color:var(--ink);font:800 14px/1.35 var(--sans);
  cursor:pointer;box-shadow:3px 3px 0 var(--line);text-align:left;
  transition:transform var(--dur-fast),background var(--dur-fast),border-color var(--dur-fast);
}
.sprint-btn:hover:not(:disabled){background:var(--primary-bg);transform:translate(-1px,-1px)}
.sprint-btn.is-right{background:#E2F4EE;border-color:#15776F;color:#0E4A45}
.xa-night .sprint-btn.is-right{background:#1F3A36;border-color:#5DC2B5;color:#CBEAE5}
.sprint-btn.is-wrong{background:#FDEAE6;border-color:#B5322A;color:#7A1F1A;animation:lab-shake 340ms ease}
.xa-night .sprint-btn.is-wrong{background:#3E232A;border-color:#EB6F92;color:#F8C5D3}
.sprint-fb{
  margin-top:14px;padding:12px 15px;border-radius:12px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
  font-size:14px;line-height:1.75;color:var(--ink2);display:none;
}
.sprint-fb.on{display:block;animation:lab-pop-in 240ms var(--ease-spring) both}
.sprint-fb b{color:var(--ink)}
.sp-exp{margin:10px 0;color:var(--ink);max-width:72ch}
.sp-exp p,.grd-fold-box p{margin:0}
.sp-exp p+p,.grd-fold-box p+p{margin-top:.75em}

.weak-list{display:flex;flex-direction:column;gap:10px;max-height:330px;overflow-y:auto;scrollbar-width:thin;padding:6px 8px 10px 6px}
.weak-item{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px 16px;border:2px solid var(--line);border-radius:13px;background:var(--lab-surface-2)}
.weak-item.is-fresh{background:var(--primary-bg)}
.weak-meta{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 220px;overflow-wrap:anywhere}
.weak-meta b{font:800 14.5px var(--round);color:var(--ink)}
.weak-meta .weak-source{font:700 12px var(--sans);color:var(--accent);margin-right:8px}
.weak-meta small,.weak-reason{font-size:13px;color:var(--ink2);line-height:1.55}

.ck-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:14px}
.ck-item{
  display:flex;align-items:flex-start;gap:10px;padding:12px 14px;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  cursor:pointer;transition:background var(--dur-fast);
}
.ck-item:hover{background:var(--primary-bg)}
.ck-item > span{font:400 14.5px/1.75 var(--sans);color:var(--ink);min-width:0}
.ck-item input{width:18px;height:18px;margin:4px 0 0;accent-color:var(--accent);flex:0 0 auto;cursor:pointer}
.ck-item.is-done{background:var(--lab-surface);border-style:dashed}
.ck-item.is-done > span{color:var(--ink2)}
.ck-prog{height:10px;border:2px solid var(--line);border-radius:999px;overflow:hidden;background:var(--lab-surface-2);margin-bottom:14px}
.ck-prog i{display:block;height:100%;width:0;background:var(--accent);transition:width 320ms var(--ease-spring)}

/* ── 4. 站内手写代码与 Rubric 批改 ── */
.ea-code-pre{
  margin:0;padding:8px 0;text-align:left;overflow-x:auto;
  font:600 11.8px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--ink);
}
.ea-code-pre .cb-line{min-width:0;padding-right:4px}
.ea-code-pre .cb-tx{min-width:0;white-space:pre-wrap;overflow-wrap:anywhere}
.code-prob-list{display:flex;flex-direction:column;gap:18px}
.code-prob{
  border:2px solid var(--line);border-radius:16px;background:var(--lab-surface-2);
  padding:16px 18px;display:flex;flex-direction:column;gap:12px;
}
.code-prob-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.code-prob-hd h3{margin:0;font:800 17px/1.3 var(--round);color:var(--ink)}
.code-rubric{display:flex;gap:6px;flex-wrap:wrap}
.code-rchip{
  padding:3px 9px;border:1.5px solid var(--lab-border-soft);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:700 11.5px var(--sans);
}
.code-editor{display:grid;grid-template-columns:auto minmax(0,1fr);border:2px solid var(--line);border-radius:12px;overflow:hidden;background:var(--bg)}
.code-editor:focus-within{border-color:var(--accent)}
.code-lines,.code-ed{box-sizing:border-box;font:500 14px/24px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:12px;margin:0}
.code-lines{height:0;min-height:100%;min-width:4ch;white-space:pre;text-align:right;overflow:hidden;color:var(--ink2);background:var(--lab-surface);border-right:1px solid var(--lab-border-soft);-webkit-user-select:none;user-select:none}
.code-ed{width:100%;min-height:220px;max-height:max(360px,75vh);resize:none;border:0;outline:none;background:transparent;color:var(--ink);tab-size:2;white-space:pre}
.code-prob .code-rubric{display:grid;gap:8px}
.code-rubric label{display:flex;align-items:baseline;gap:9px;cursor:pointer;overflow-wrap:anywhere}
.code-rubric input{accent-color:var(--accent);flex:none}
.code-rubric output{font-weight:800;color:var(--accent)}
.code-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.code-grade-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.code-st-btn{
  padding:5px 10px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 11.5px var(--sans);cursor:pointer;
  -webkit-user-select:none;user-select:none;
}
.code-st-btn:hover{background:var(--primary-bg);color:var(--ink)}
.code-st-btn[data-cgrade="pit"].is-on{background:var(--xa-mark);color:#fff}
.code-st-btn[data-cgrade="fuzzy"].is-on{background:var(--primary);color:var(--on-primary,#fff)}
.code-st-btn[data-cgrade="ok"].is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .code-st-btn[data-cgrade="ok"].is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.code-fold-box{
  border:2px dashed var(--lab-border-soft);border-radius:12px;background:var(--lab-surface);
  padding:12px 14px;font-size:13.5px;line-height:1.75;color:var(--ink);
}
.code-fold-box.is-ai{border-style:solid;border-color:var(--accent)}

/* ── 5. L1–L3 分级盲测实战台 ── */
.grd-bar{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  margin-bottom:16px;padding:12px 14px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface-2);
}
.grd-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.grd-timer{
  display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border:1.5px solid var(--line);
  border-radius:999px;background:var(--lab-surface);color:var(--ink);
  font:800 12.5px var(--sans);font-variant-numeric:tabular-nums;
}
.grd-timer button{
  border:1.5px solid var(--lab-border-soft);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink);font:800 11.5px var(--sans);padding:2px 8px;cursor:pointer;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
}
.grd-timer button:hover{background:var(--primary-bg);border-color:var(--line)}
.grd-list{display:flex;flex-direction:column;gap:16px}
.grd-card{
  border:2px solid var(--line);border-radius:16px;background:var(--lab-surface-2);
  padding:20px;display:flex;flex-direction:column;gap:16px;
}
.grd-card.is-hidden{display:none}
.grd-card-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.grd-card-hd h3{margin:0;font:800 16.5px/1.35 var(--round);color:var(--ink)}
.grd-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.grd-lvl{
  display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;
  border:1.5px solid var(--line);font:800 11.5px var(--sans);
}
.grd-lvl.is-L1{background:var(--lab-surface);color:var(--accent)}
.grd-lvl.is-L2{background:var(--primary-bg);color:var(--primary-ink)}
.grd-lvl.is-L3{background:var(--accent);color:var(--on-accent)}
.xa-night .grd-lvl.is-L3{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.grd-sec-tag{transition:opacity var(--dur-fast)}
.grd-list.is-blind .grd-card:not(.is-revealed) .grd-sec-tag{opacity:0;pointer-events:none}
.grd-stem{font-size:14.5px;line-height:1.85;color:var(--ink)}
.grd-work-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.grd-work-sw{
  display:inline-flex;padding:3px;gap:2px;border:1.5px solid var(--line);border-radius:10px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .grd-work-sw{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.grd-work-sw button{
  border:0;border-radius:7px;background:transparent;color:var(--ink2);
  font:800 11.5px var(--sans);padding:5px 10px;cursor:pointer;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
}
.grd-work-sw button.is-on{color:var(--on-accent)}
.grd-ta{
  width:100%;box-sizing:border-box;min-height:84px;resize:vertical;
  padding:10px 12px;border:1.5px solid var(--line);border-radius:11px;
  background:var(--lab-surface);color:var(--ink);font:500 13.5px/1.65 var(--sans);
}
.grd-ta:focus{outline:none;border-color:var(--accent)}
.grd-scratch-host{display:none}
.grd-scratch-host.is-on{display:block;animation:lab-swap-in 220ms var(--ease-fold) both}
.grd-ta{animation:lab-swap-in 200ms var(--ease-fold) both}
.grd-ta.is-off{display:none}
.grd-hint-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.grd-hint-btn{
  padding:6px 11px;border:1.5px solid var(--line);border-radius:10px;
  background:var(--lab-surface);color:var(--ink);font:800 12.5px var(--sans);cursor:pointer;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
  transition:background var(--dur-fast),color var(--dur-fast);
}
.grd-hint-btn:hover{background:var(--primary-bg)}
.grd-hint-btn.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .grd-hint-btn.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.grd-card .smooth-fold-in{min-width:0}
.grd-fold-box{
  margin-top:8px;padding:14px 16px;border:1.5px dashed var(--lab-border-soft);border-radius:11px;
  background:var(--lab-surface);font-size:14px;line-height:1.82;color:var(--ink);
}
.grd-fold-box.is-sol{border-style:solid;border-color:var(--accent)}
.grd-fold-box > b,.grd-fold-box strong{color:var(--ink)}
.grd-fold-lbl{display:inline-block;margin-bottom:6px;font:800 13.5px var(--round);color:var(--accent)}
.grd-sol-body,.grd-stem{max-width:76ch}
.grd-fold-box .wall-pit{margin-top:14px}
.grd-sol-body .mlist{margin:6px 0 10px;padding-left:20px}
.grd-sol-body .mlist li{margin-bottom:5px}
.grd-sol-body .fxblock{margin:9px 0}
.grd-stem p{margin:0 0 8px}
.grd-stem p:last-child{margin-bottom:0}
.grd-code{margin:10px 0 6px;padding:6px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface);overflow-x:auto}
.code-walk{margin-top:10px;padding-top:9px;border-top:1px dashed var(--lab-border-soft);font-size:13.5px;line-height:1.8;color:var(--ink)}
.code-walk p{margin:0 0 8px}
.code-walk p:last-child{margin-bottom:0}

@media (max-width:860px){
  .buster-grid,.dt-wrap,.sprint-choices{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:760px){
  .wall-grid{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:720px){
  .ea-head{gap:8px;margin-bottom:12px}
  .ea-head .arena-print{min-height:40px}
  .arena-badge{font-size:12px}
  .ea-crumb{margin-bottom:4px;gap:4px}
  .ea-crumb a{min-height:32px;padding:4px}
  .ea-sub{font-size:14px;line-height:1.5}
  .ea-wrap .arena-tabs,.ea-wrap .wall-seg{
    display:flex;flex-wrap:nowrap;max-width:100%;min-width:0;overflow-x:auto;scrollbar-width:none;
    border-radius:99px;--thumb-r:99px;
  }
  .ea-wrap :is(.arena-tabs,.wall-seg) button{
    flex:none;white-space:nowrap;min-height:40px;padding:8px 12px;border-radius:99px;font-size:13px;
  }
  .ar-sec-hd{gap:8px;margin-bottom:10px}
  .arena-nav-bar{margin-bottom:12px}
  .ar-sec{padding-top:12px}
  .wall-sec{min-height:32px;padding:5px 10px}
}
@media (max-width:640px){
  .ea-wrap{padding:14px 14px 72px}
  .wall-card,.buster-col,.grd-card{padding:14px}
  .ea-example{padding:10px}
  .ea-code-pre .cb-no{flex-basis:26px;padding-right:8px}
  .wall-fx .katex-display{font-size:.86em}
}
`;

export function buildExamArenaPage({ course, examsList, hasGlossary, examId, examData, math, katexCss, baseCss, probesHtml }) {
  const { K, rich, hrich, paras } = math;

  // 先编译行内代码与公式，避免把其中的换行当成段落边界。
  const lines = text => rich(text || "").replace(/\r?\n/g, "<br>");
  const prose = text => rich(text || "").replace(/\r\n?/g, "\n").split(/\n{2,}/)
    .map(part => paras(/^\s*(?:[-*+]|\d+[.)])\s+/m.test(part) ? part : part.replace(/\n/g, "<br>")))
    .join("");
  function coreContent({ summary, points, fx, code, lang }) {
    const rows = (summary || "").split(/\r?\n+/).map(row => row.trim()).filter(Boolean);
    const lead = (points?.length || rows.length === 1) ? rows.shift() : "";
    const items = [...rows, ...(points || [])];
    return [
      lead && `<div class="ea-bio-fx${items.length ? " is-lead" : ""}">${rich(lead)}</div>`,
      items.length ? `<ul class="wall-points">${items.map(p => `<li>${lines(p)}</li>`).join("")}</ul>` : "",
      fx && `<div class="ea-example">${K(fx, true)}</div>`,
      code && `<div class="ea-example"><pre class="ea-code-pre"><code>${renderCodeLines(code, lang || "java")}</code></pre></div>`,
    ].join("");
  }

  const wallHtml = (examData.wall || [])
    .map(
      (w) => `<article class="wall-card">
        <div class="wall-head">
          <h3>${hrich(w.name)}</h3>
          ${w.href ? `<a class="wall-sec" href="${esc(w.href)}">§${esc(w.sec)} →</a>` : w.sec ? `<span class="wall-sec">§${esc(w.sec)}</span>` : ""}
        </div>
        <div class="wall-fx" data-part="formula">${coreContent(w)}</div>
        ${w.pit ? `<div class="wall-pit" data-part="pit"><b>容易踩的坑</b>${lines(w.pit)}</div>` : ""}
        ${w.sig ? `<div class="wall-sig" data-part="sig"><b>题干线索</b>${lines(w.sig)}</div>` : ""}
      </article>`
    )
    .join("");

  const bustersCompiled = Object.create(null);
  for (const [bk, list] of Object.entries(examData.busters || {})) {
    bustersCompiled[bk] = list.map(it => `<article class="buster-col">
      <h3>${hrich(it.title)}</h3>
      <div class="buster-fx">${coreContent(it)}</div>
      ${it.desc ? `<div class="buster-desc">${lines(it.desc)}</div>` : ""}
      ${it.diff ? `<div class="buster-diff"><b>核心区别</b>${lines(it.diff)}</div>` : ""}
    </article>`).join("");
  }

  const dtCompiled = {};
  for (const [k, node] of Object.entries(examData.decisionTree || {})) {
    dtCompiled[k] = {
      q: lines(node.q),
      opts: (node.opts || []).map((o) => ({
        label: lines(o.label),
        next: o.next || null,
        res: o.res
          ? { tag: rich(o.res.tag || ""), title: rich(o.res.title || ""), tip: lines(o.res.tip) }
          : null,
      })),
    };
  }

  const sprintSec = Number(examData.sprintSec || 5);
  const sprintCompiled = (examData.sprint || []).map((q) => ({
    id: q.id,
    sec: q.sec,
    ansIdx: q.ansIdx,
    promptHtml: q.prompt ? rich(q.prompt) : "",
    html: q.code
      ? `<pre class="ea-code-pre" style="max-width:620px;width:100%;background:var(--lab-surface);border:1.5px solid var(--line);border-radius:10px;padding:8px 0"><code>${renderCodeLines(q.code, q.lang || "java")}</code></pre>`
      : (q.stem ? `<div class="ea-bio-stem">${lines(q.stem)}</div>` : K(q.tex || "", true)),
    optsHtml: (q.opts || []).map((o) => rich(o)),
    ansHtml: rich((q.opts || [])[q.ansIdx] || ""),
    expHtml: prose(q.exp),
  }));

  const codingList = Array.isArray(examData.coding) ? examData.coding : [];
  const hasCoding = codingList.length > 0;
  const gradedList = Array.isArray(examData.graded) ? examData.graded : [];
  const hasGraded = gradedList.length > 0;
  const gradedMeta = gradedList.map((g, idx) => ({
    id: g.id || `grd-${idx + 1}`,
    level: g.level || "L1",
    title: g.title || `练习 ${idx + 1}`,
    sec: g.sec || "",
    skill: g.skill || g.title || "",
    stem: g.stem || "",
    code: g.code || "",
    lang: g.lang || "java",
    hint1: g.hint1 || "",
    hint2: g.hint2 || "",
    rubric: Array.isArray(g.rubric) ? g.rubric : [],
    ans: g.ans || "",
    pit: g.pit || "",
  }));
  const isBioCourse = course.archetype === "bio";
  const lvlLabel = isBioCourse
    ? { L1: "L1 概念机制 MCQ", L2: "L2 英文简答 SAQ", L3: "L3 实验分析与排错" }
    : { L1: "L1 基础练习", L2: "L2 综合变形", L3: "L3 综合拔高" };
  const h1Label = hasCoding ? "定位考点" : (isBioCourse ? "辨认机制或术语" : "模型判型");
  const h2Label = hasCoding ? "跟踪执行步骤" : (isBioCourse ? "梳理因果关系" : "如何列式");
  const grdPh = hasCoding
    ? "先写代码追踪步骤、输出预测或设计要点。草稿会保存在本机，需要时可以查看提示。"
    : (isBioCourse
      ? "先独立写英文关键词、因果推理或实验排查思路。草稿会保存在本机，需要时可以查看提示。"
      : "先写下适用的模型和算式。草稿会保存在本机，需要时可以查看提示。");
  const gradedHtml = gradedMeta
    .map(
      (g, idx) => `<article class="grd-card" data-gcard="${esc(g.id)}" data-glevel="${esc(g.level)}">
        <div class="grd-card-hd">
          <div class="grd-meta">
            <span class="grd-lvl is-${esc(g.level)}">${esc(lvlLabel[g.level] || g.level)}</span>
            <h3>${idx + 1}. ${hrich(g.title)}</h3>
          </div>
          ${g.sec ? `<span class="wall-sec grd-sec-tag">${esc(g.sec)}</span>` : ""}
        </div>
        <div class="grd-stem">${prose(g.stem)}${g.code ? `<div class="grd-code"><pre class="ea-code-pre"><code>${renderCodeLines(g.code, g.lang)}</code></pre></div>` : ""}</div>
        <div class="grd-work-hd">
          <div class="grd-work-sw" data-slide-group data-slide-clip data-gwork="${esc(g.id)}" role="group" aria-label="切换作答区">
            <button type="button" class="is-on" data-press data-wmode="text">文字草稿</button>
            <button type="button" data-press data-wmode="pad">手写草稿纸</button>
          </div>
          <div class="code-grade-bar" role="group" aria-label="记录本题掌握状态">
            <button type="button" class="code-st-btn" data-press data-gid="${esc(g.id)}" data-ggrade="pit">✕ 还不会</button>
            <button type="button" class="code-st-btn" data-press data-gid="${esc(g.id)}" data-ggrade="fuzzy">△ 需要提示</button>
            <button type="button" class="code-st-btn" data-press data-gid="${esc(g.id)}" data-ggrade="ok">✓ 独立完成</button>
          </div>
        </div>
        <textarea class="grd-ta" data-gta="${esc(g.id)}" placeholder="${esc(grdPh)}"></textarea>
        <div class="grd-scratch-host" data-gpad="${esc(g.id)}"></div>
        <div class="grd-hint-bar">
          ${g.hint1 ? `<button type="button" class="grd-hint-btn" data-press data-gfold-btn="${esc(g.id)}:h1">提示 1：${h1Label}</button>` : ""}
          ${g.hint2 ? `<button type="button" class="grd-hint-btn" data-press data-gfold-btn="${esc(g.id)}:h2">提示 2：${h2Label}</button>` : ""}
          <button type="button" class="grd-hint-btn" data-press data-gfold-btn="${esc(g.id)}:sol">核对完整解</button>
        </div>
        ${
          g.hint1
            ? `<div class="smooth-fold is-pop" data-gfold="${esc(g.id)}:h1"><div class="smooth-fold-in"><div class="grd-fold-box"><b>提示 1 · ${h1Label}：</b>${prose(g.hint1)}</div></div></div>`
            : ""
        }
        ${
          g.hint2
            ? `<div class="smooth-fold is-pop" data-gfold="${esc(g.id)}:h2"><div class="smooth-fold-in"><div class="grd-fold-box"><b>提示 2 · ${h2Label}：</b>${prose(g.hint2)}</div></div></div>`
            : ""
        }
        <div class="smooth-fold is-pop" data-gfold="${esc(g.id)}:sol"><div class="smooth-fold-in"><div class="grd-fold-box is-sol"><div class="grd-fold-lbl">完整分步解析</div>${g.rubric.length ? `<div class="code-rubric" style="margin:6px 0 10px">${g.rubric.map((r) => `<span class="code-rchip">得分点：${lines(r)}</span>`).join("")}</div>` : ""}<div class="grd-sol-body">${prose(g.ans)}</div>${g.pit ? `<div class="wall-pit"><b>容易踩的坑</b>${lines(g.pit)}</div>` : ""}</div></div></div>
      </article>`
    )
    .join("");
  const codingMeta = codingList.map((c, idx) => ({
    id: c.id || `code-${idx + 1}`,
    title: c.title || `练习 ${idx + 1}`,
    sec: c.sec || examData.id || "",
    prompt: c.prompt || "",
    starter: c.starter || "",
    hint: c.hint || "",
    rubric: Array.isArray(c.rubric) ? c.rubric : [],
    solution: c.solution || "",
    walkthrough: c.walkthrough || "",
    complexity: c.complexity || "",
  }));
  const codingHtml = codingMeta
    .map(
      (c, idx) => `<article class="code-prob" data-cprob="${esc(c.id)}">
        <div class="code-prob-hd">
          <h3>${idx + 1}. ${hrich(c.title)}</h3>
          <span class="wall-sec">${esc(c.sec)}</span>
        </div>
        <div style="font-size:14px;line-height:1.8;color:var(--ink)">${paras(rich(c.prompt))}</div>
        <div class="code-editor">
          <div class="code-lines" aria-hidden="true"></div>
          <textarea class="code-ed" data-ced="${esc(c.id)}" wrap="off" spellcheck="false" aria-label="${esc(c.title)} 代码编辑框">${esc(c.starter)}</textarea>
        </div>
        <div class="code-acts">
          <button type="button" class="lab-btn is-accent" data-c-judge="${esc(c.id)}">${IC("sparkles")} AI 按 Rubric 批改</button>
          ${c.hint ? `<button type="button" class="lab-btn is-ghost" data-c-hint-toggle="${esc(c.id)}">思路提示</button>` : ""}
          <button type="button" class="lab-btn is-ghost" data-c-sol-toggle="${esc(c.id)}">核对参考代码</button>
          ${c.rubric.length ? `<button type="button" class="lab-btn is-ghost" data-c-rubric aria-expanded="false" aria-controls="rubric-${idx}">核对评分点与逐项自评</button>` : ""}
          <button type="button" class="lab-btn is-ghost" data-c-reset="${esc(c.id)}">重置模板</button>
          <div class="code-grade-bar" role="group" aria-label="记录本题掌握状态">
            <button type="button" class="code-st-btn" data-press data-cid="${esc(c.id)}" data-cgrade="pit">✕ 还不会</button>
            <button type="button" class="code-st-btn" data-press data-cid="${esc(c.id)}" data-cgrade="fuzzy">△ 看提示</button>
            <button type="button" class="code-st-btn" data-press data-cid="${esc(c.id)}" data-cgrade="ok">✓ 独立完成</button>
          </div>
        </div>
        ${c.rubric.length ? `<div class="smooth-fold" id="rubric-${idx}" inert>
          <div class="smooth-fold-in"><div class="code-fold-box code-rubric">
            <output aria-live="polite"></output>
            ${c.rubric.map((r,i) => `<label><input type="checkbox" value="${esc(c.id)}:${i}"><span>${lines(r)}</span></label>`).join("")}
          </div></div>
        </div>` : ""}
        ${
          c.hint
            ? `<div class="smooth-fold" data-c-hint-fold="${esc(c.id)}"><div class="smooth-fold-in"><div class="code-fold-box"><b>思路拆解提示：</b>${rich(c.hint)}</div></div></div>`
            : ""
        }
        <div class="smooth-fold" data-c-ai-fold="${esc(c.id)}">
          <div class="smooth-fold-in">
            <div class="code-fold-box is-ai" data-c-ai-body="${esc(c.id)}"></div>
          </div>
        </div>
        <div class="smooth-fold" data-c-sol-fold="${esc(c.id)}">
          <div class="smooth-fold-in">
            <div class="code-fold-box">
              <pre class="ea-code-pre"><code>${renderCodeLines(c.solution, "java")}</code></pre>
              ${c.walkthrough ? `<div class="code-walk"><b>逐行设计与边界解析：</b>${paras(rich(c.walkthrough))}</div>` : ""}
              ${c.complexity ? `<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--lab-border-soft);font-size:13px;color:var(--ink2)"><b>复杂度与要点：</b>${rich(c.complexity)}</div>` : ""}
            </div>
          </div>
        </div>
      </article>`
    )
    .join("");

  const weakSeedCompiled = (examData.defaultWeak || []).map((w) => ({
    id: w.id,
    sec: w.sec,
    reason: rich(w.reason || ""),
    ans: rich(w.ans || ""),
    fresh: false,
  }));

  const checksHtml = (examData.checks || [])
    .map(
      (c) => `<label class="ck-item" data-ck="${esc(c.id)}">
        <input type="checkbox" value="${esc(c.id)}">
        <span>${lines(c.text)}</span>
      </label>`
    )
    .join("");

  const busterTabs = (examData.busterTabs || [])
    .map((t, i) => `<button type="button" class="${i === 0 ? "is-on" : ""}" data-bk="${esc(t.key)}">${rich(t.label)}</button>`)
    .join("");

  // 固定打印内容，切换屏幕筛选或盲测不会漏印其他组。
  const printBlock = (item, title) => `<article class="a4-block">
    <h3>${title}</h3>${coreContent(item)}
${item.desc ? `    <div>${lines(item.desc)}</div>` : ""}
${item.diff ? `    <div><strong>辨析　</strong>${lines(item.diff)}</div>` : ""}
${item.pit ? `    <div><strong>易错　</strong>${lines(item.pit)}</div>` : ""}
  </article>`;
  const printSheet = `<section class="a4-sheet">
    <h1>${esc(course.title)} · ${hrich(examData.shortTitle || examData.title)} · A4 速记单</h1>
    <h2>高频考点</h2>
    <div class="a4-cols">${(examData.wall || []).map(w => printBlock(w, (w.sec ? "§" + esc(w.sec) + "　" : "") + hrich(w.name))).join("")}</div>
    <h2>易混概念对照</h2>
    <div class="a4-cols">${Object.values(examData.busters || {}).flat().map(it => printBlock(it, hrich(it.title))).join("")}</div>
    <h2>考前自检</h2>
    <div class="a4-cols">${(examData.checks || []).map(c => `<div class="a4-check">□　${lines(c.text)}</div>`).join("")}</div>
  </section>`;

  const examJs = `
(function(){
  document.getElementById("arena-print").addEventListener("click",function(){window.print();});
  var tabBar=document.getElementById("arena-tabs");
  function switchPane(paneId){
    if(paneId!=="p-sprint") cancelSprint();
    tabBar.querySelectorAll("button").forEach(function(b){
      var on=b.getAttribute("data-pane")===paneId;
      b.classList.toggle("is-on",on);
      b.setAttribute("aria-selected",on?"true":"false");
      if(on && window.__labSyncSlider) window.__labSyncSlider(b);
    });
    document.querySelectorAll(".arena-pane").forEach(function(p){
      p.classList.toggle("is-on",p.id===paneId);
    });
    if(paneId==="p-coding") document.querySelectorAll("[data-ced]").forEach(sizeEditor);
    if(paneId==="p-check") renderWeak();
  }
  tabBar.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-pane]");
    if(b) switchPane(b.getAttribute("data-pane"));
  });

  var wallSeg=document.getElementById("wall-seg");
  var wallGrid=document.getElementById("wall-grid");
  wallSeg.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-wf]");
    if(!b) return;
    var mode=b.getAttribute("data-wf");
    wallSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    var apply=function(){
      wallGrid.querySelectorAll(".wall-card").forEach(function(card){
        card.hidden=mode!=="all"&&!card.querySelector('[data-part="'+mode+'"]');
        card.querySelectorAll("[data-part]").forEach(function(el){
          el.hidden=mode!=="all"&&mode!==el.dataset.part;
        });
      });
    };
    if(window.__labFlip) window.__labFlip(wallGrid.querySelectorAll(".wall-card"),apply);
    else apply();
  });

  var BUSTERS=${JSON.stringify(bustersCompiled).replace(/</g, "\\u003c")};
  var bGrid=document.getElementById("buster-grid");
  var firstBk=Object.keys(BUSTERS)[0]||"frac";
  function renderBuster(key, anim){
    var fill=function(){bGrid.innerHTML=BUSTERS[key]||BUSTERS[firstBk]||"";};
    if(anim && window.__labSwap) window.__labSwap(bGrid,fill,{height:true});
    else fill();
  }
  document.getElementById("buster-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-bk]");
    if(!b) return;
    document.querySelectorAll("#buster-seg button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    renderBuster(b.getAttribute("data-bk"),true);
  });
  renderBuster(firstBk);

  /* ── 2 步诊断树（严格在 DOM 变更前采集按钮坐标，杜绝粒子飞到左上角） ── */
  var DT=${JSON.stringify(dtCompiled).replace(/</g, "\\u003c")};
  function showDt(nodeKey){
    var node=DT[nodeKey];
    if(!node) return;
    document.getElementById("dt-q").innerHTML=node.q;
    var optsEl=document.getElementById("dt-opts");
    optsEl.innerHTML=node.opts.map(function(o,idx){
      return '<button type="button" class="dt-opt" data-di="'+idx+'">'+o.label+'</button>';
    }).join("");
    optsEl.onclick=function(e){
      var b=e.target.closest&&e.target.closest("button[data-di]");
      if(!b) return;
      var rect=b.getBoundingClientRect();
      var item=node.opts[Number(b.getAttribute("data-di"))];
      if(!item) return;
      if(item.next){
        var dtBox=document.getElementById("dt-q").parentElement;
        if(window.__labSwap) window.__labSwap(dtBox,function(){showDt(item.next);},{height:true});
        else showDt(item.next);
      }else if(item.res){
        var r=item.res;
        var resEl=document.getElementById("dt-res");
        var fillRes=function(){
          resEl.innerHTML=
            '<span class="dt-res-tag">'+r.tag+'</span>'+
            '<h3 style="margin:0;font:800 18px var(--round);color:var(--ink)">'+r.title+'</h3>'+
            '<p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)"><b>注意　</b>'+r.tip+'</p>';
        };
        if(window.__labSwap) window.__labSwap(resEl,fillRes,{height:true});
        else fillRes();
        if(window.__labBurst && (rect.width||rect.height)){
          window.__labBurst(rect.left+rect.width/2, rect.top+rect.height/2, 6);
        }
      }
    };
  }
  document.getElementById("dt-reset").addEventListener("click",function(){
    showDt("root");
    document.getElementById("dt-res").innerHTML='<span class="dt-res-tag">等待选择</span><p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)">选出题目里的特征，查看解题思路和注意事项。</p>';
  });
  showDt("root");

  /* 旧键仅作只读备份。新键（包括空数组）优先，避免已移除的项目复活。 */
  var examId=${JSON.stringify(examData.id || "ch7")};
  var courseId=${JSON.stringify(course.id)};
  var ledgerPrefix=courseId+"/exam-"+examId+"::";
  var createRecord=${createExamRecord.toString()};
  function examRecord(kind,select,initial){
    var prefix="learn.exam."+kind+".";
    return createRecord(function(){return localStorage;},prefix+courseId+"."+examId,prefix+examId,select,initial);
  }
  function answerRecord(kind,items){
    return examRecord(kind,function(saved,legacy){
      if(!saved || typeof saved!=="object" || Array.isArray(saved)) throw new TypeError("Invalid answers");
      var out={};
      items.forEach(function(item){
        var id=item.id;
        /* CS 201 与 MATH 206 的期末均使用 ck1–ck8，旧布尔值无课程信息。 */
        if(legacy && kind==="ck" && examId==="final" && /^ck[1-8]$/.test(id)) return;
        if(typeof saved[id]===(kind==="ck"||kind==="rubric"?"boolean":"string")) out[id]=saved[id];
      });
      return out;
    },function(){return {};});
  }
  function saved(result,label){
    if(result?.ok) return true;
    window.__labToast(label+"未保存，请检查本地数据和存储空间后重试");
    return false;
  }
  function watchRecord(key,refresh){
    window.addEventListener("storage",function(e){
      if(!e.key || e.key===key) refresh();
    });
    window.addEventListener("pageshow",refresh);
    refresh();
  }

  /* ── 薄弱清单 ── */
  var Q=${JSON.stringify(sprintCompiled).replace(/</g, "\\u003c")};
  var questions=new Map(Q.map(function(q){return [q.id,q];}));
  var CODING=${JSON.stringify(codingMeta).replace(/</g, "\\u003c")};
  var GRADED=${JSON.stringify(gradedMeta).replace(/</g, "\\u003c")};
  // 旧账本中盲测、写码均为 problem，按本卷题库确定题型和可信标题。
  var exercises=new Map();
  GRADED.forEach(function(q){exercises.set(q.id,{q:q,pane:"p-graded",source:"盲测"});});
  CODING.forEach(function(q){exercises.set(q.id,{q:q,pane:"p-coding",source:"写码"});});
  var defaultWeak=${JSON.stringify(weakSeedCompiled).replace(/</g, "\\u003c")};
  var seeds=new Map(defaultWeak.map(function(w){return [w.id,w];}));
  var weakRecord=examRecord("weak",function(saved,legacy){
    var own=saved.filter(function(w){return w && (questions.has(w.id)||seeds.has(w.id));});
    /* 混合键里只有其他课程的记录时，仍展示本卷的推荐项。 */
    return legacy && examId==="final" && !own.length ? defaultWeak.slice() : own;
  },function(){return defaultWeak.slice();});
  function isAttempt(w,ledger){
    // MATH 105 的两条推荐恰好也有同 ID 真题，需有作答证据。
    return questions.has(w.id) && (w.fresh || !seeds.has(w.id) || ledger[ledgerPrefix+w.id]?.kind==="triage");
  }
  function renderWeak(){
    var ledger=window.LearnStore.getLedger();
    var pending=Array.from(exercises.values()).filter(function(item){
      var state=ledger[ledgerPrefix+item.q.id]?.state;
      return state==="pit" || state==="fuzzy";
    });
    var unique=new Set(pending.map(function(item){return item.q.id;}));
    var weakList=weakRecord.load().filter(function(w){
      if(unique.has(w.id)) return false;
      unique.add(w.id);
      return true;
    });
    document.getElementById("weak-badge").textContent=String(unique.size);
    var box=document.getElementById("weak-list");
    if(!unique.size){
      box.innerHTML='<div class="weak-item"><div class="weak-meta"><b>'+window.__labIcon("checkCircle")+' 暂时没有待复习的题目。</b>'+(triageEnabled()?'<small>可以回到第 2 步再练一轮。</small>':'')+'</div></div>';
      return;
    }
    var practiceHtml=pending.map(function(item){
      var q=item.q, state=ledger[ledgerPrefix+q.id].state;
      return '<div class="weak-item"><div class="weak-meta"><b><span class="weak-source">'+item.source+'</span>'+
        escTxt(q.title)+'</b><small>'+escTxt(q.level||q.sec)+' · '+(state==="pit"?"还不会":"需提示")+'</small></div>'+
        '<button type="button" class="lab-btn is-ghost" data-retry="'+encodeURIComponent(q.id)+'">回到原题</button></div>';
    }).join("");
    box.innerHTML=practiceHtml+weakList.map(function(w){
      var attempt=isAttempt(w,ledger);
      var mastered=attempt && !w.pending && ledger[ledgerPrefix+w.id]?.state==="ok";
      // 本地记录只决定题号和状态。正文始终来自该卷编译的题库或推荐项。
      var q=attempt?questions.get(w.id):seeds.get(w.id);
      var reason=attempt?(w.timedOut?"超时　":"选错　")+q.expHtml:q.reason;
      return '<div class="weak-item'+(w.fresh?" is-fresh":"")+'">'+
        '<div class="weak-meta">'+
          '<b><span class="weak-source">'+(attempt?'判型':'推荐')+'</span>'+escTxt(q.sec)+' · '+(attempt?q.ansHtml:q.ans)+(!attempt?'':mastered?'（已掌握）':'（待复盘）')+'</b>'+
          (attempt?'<div class="weak-reason">'+(q.promptHtml||q.html)+'</div>':'')+
          '<div class="weak-reason">'+reason+'</div>'+
        '</div>'+
        '<button type="button" class="lab-btn is-ghost" data-del-weak="'+encodeURIComponent(w.id)+'">'+(attempt?'✓ 已掌握移除':'移除推荐')+'</button>'+
      '</div>';
    }).join("");
  }
  document.getElementById("weak-list").addEventListener("click",function(e){
    var retry=e.target.closest("[data-retry]");
    if(retry){
      var item=exercises.get(decodeURIComponent(retry.dataset.retry));
      if(!item) return;
      switchPane(item.pane);
      var graded=item.pane==="p-graded";
      var card=document.querySelector((graded?'[data-gcard="':'[data-cprob="')+CSS.escape(item.q.id)+'"]');
      if(card.classList.contains("is-hidden")) document.querySelector('[data-glvl="ALL"]').click();
      card.tabIndex=-1;
      card.focus({preventScroll:true});
      card.scrollIntoView({block:"center"});
      return;
    }
    var b=e.target.closest&&e.target.closest("[data-del-weak]");
    if(!b) return;
    var id=decodeURIComponent(b.dataset.delWeak);
    var w=weakRecord.load().find(function(item){return item.id===id;});
    if(!w) return renderWeak();
    var snapshot=window.LearnStore.getLedgerResult();
    if(!snapshot.ok) return window.__labToast("账本读取失败，已保留薄弱项，请检查本地数据");
    var ledger=snapshot.map;
    var attempt=isAttempt(w,ledger);
    if(attempt && (w.pending || ledger[ledgerPrefix+w.id]?.state!=="ok")){
      if(!recordTriage(questions.get(w.id),"ok")) return;
    }
    var result=weakRecord.update(function(list){return list.filter(function(item){return item.id!==id;});});
    renderWeak();
    if(!saved(result,"薄弱清单") || !result.changed) return;
    if(window.__labToast) window.__labToast(attempt?"已标记掌握 ✓":"已移除推荐项");
  });
  document.getElementById("clear-weak").addEventListener("click",function(){
    var snapshot=window.LearnStore.getLedgerResult();
    if(!snapshot.ok) return window.__labToast("账本读取失败，已保留薄弱清单");
    var result=weakRecord.update(function(list){
      return list.filter(function(w){
        return w.pending || !isAttempt(w,snapshot.map) || snapshot.map[ledgerPrefix+w.id]?.state!=="ok";
      });
    });
    renderWeak();
    if(saved(result,"薄弱清单")) window.__labToast(result.changed?"已移除已掌握项":"暂无已掌握项");
  });

  /* ── 闪电判型冲刺 ── */
  var SPRINT_MS=${sprintSec * 1000};
  var qIdx=0, streak=0, okCnt=0, timer=null, leftMs=SPRINT_MS, locked=true;
  var stageEl=document.getElementById("sp-stage");
  var chEl=document.getElementById("sp-choices");
  var fbEl=document.getElementById("sp-fb");
  var fillEl=document.getElementById("sp-fill");
  var barEl=document.getElementById("sp-bar");

  function triageEnabled(){
    return Q.length>0 && window.LearnStore.getPlugins(courseId).triage===true;
  }
  function canSprint(){
    return !document.hidden && document.getElementById("p-sprint").classList.contains("is-on") && triageEnabled();
  }
  function cancelSprint(){
    clearInterval(timer);timer=null;
    if(locked) return;
    locked=true;
    chEl.innerHTML="";
    stageEl.innerHTML='<div class="sprint-tag">计时已停止，本题未计入错题。点击「重新开始」再练一轮。</div>';
    fillEl.style.width="100%";barEl.classList.remove("is-hot");
  }
  function syncSprint(){
    var enabled=triageEnabled();
    if(!enabled) cancelSprint();
    document.getElementById("sp-panel").hidden=!enabled;
    document.getElementById("sp-hint").hidden=!Q.length || enabled;
    var pure=window.LearnStore.getGlobalPurity();
    document.getElementById("sp-enable").hidden=pure;
    document.getElementById("sp-pure").hidden=!pure;
    document.getElementById("sp-start").disabled=!enabled;
    var retry=document.getElementById("go-redrill");
    retry.hidden=retry.disabled=!enabled;
    var tab=tabBar.querySelector('[data-pane="p-sprint"]');
    tab.textContent=enabled?"2. 诊断树与 ${sprintSec} 秒判型":"2. 诊断树";
    if(window.__labSyncSlider) window.__labSyncSlider(tabBar.querySelector("button.is-on"));
    renderWeak();
  }
  function addWeak(q, why){
    var weak={id:q.id,fresh:true,timedOut:why!=="判型选错"};
    if(!recordTriage(q,"pit",why)) weak.pending=true;
    var result=weakRecord.update(function(list){
      return [weak].concat(list.filter(function(w){return w.id!==q.id;}));
    });
    saved(result,"薄弱清单");
    renderWeak();
  }
  function recordTriage(q,state,why){
    if(window.LearnStore && window.LearnStore.upsertLedger){
      var secNum=String(q.sec||"").replace(/^§/,"").trim();
      return saved(window.LearnStore.upsertLedger({
        key:ledgerPrefix+q.id,
        courseId:courseId,
        courseTitle:${JSON.stringify(course.title)},
        secId:secNum||${JSON.stringify(examData.id || "ch7")},
        secTitle:(q.sec||"考前判型")+" 闪电判型",
        skillId:${JSON.stringify(course.id)}+"/"+(secNum||"exam"),
        skillTitle:(q.sec||"考前判型")+" · 判型信号",
        href:${JSON.stringify(`courses/${course.id}/exam-${examData.id || "ch7"}.html`)},
        kind:"triage",
        qPlain:state==="pit"?why+" · "+(q.sec||""):undefined,
        state:state,
        errorTag:state==="pit"?"gap":undefined,
        keepSchedule:false
      }),"账本");
    }
    return saved(null,"账本");
  }
  function showQuestion(){
    if(!canSprint()) return cancelSprint();
    if(qIdx>=Q.length){
      clearInterval(timer);locked=true;
      stageEl.innerHTML='<div class="sprint-tag">本轮冲刺完成！</div><h3 style="margin:4px 0;font:800 22px var(--round)">答对 '+okCnt+' / '+Q.length+' 题</h3><div style="font-size:14px;color:var(--ink2)">所有错题已自动同步到「${3 + (hasCoding ? 1 : 0) + (hasGraded ? 1 : 0)}. 考前自检与错题」。</div>';
      chEl.innerHTML="";fbEl.classList.remove("on");
      fillEl.style.width="100%";barEl.classList.remove("is-hot");
      document.getElementById("sp-start").textContent="↻ 再来一轮";
      return;
    }
    var item=Q[qIdx];
    locked=false;
    document.getElementById("sp-idx").textContent=(qIdx+1)+" / "+Q.length;
    stageEl.innerHTML='<div class="sprint-tag">'+(item.promptHtml || ('判断题型 · '+escTxt(item.sec)))+'</div>'+item.html;
    fbEl.classList.remove("on");
    chEl.innerHTML=item.optsHtml.map(function(o,idx){
      return '<button type="button" class="sprint-btn" data-press data-opt="'+idx+'">'+o+'</button>';
    }).join("");
    leftMs=SPRINT_MS;fillEl.style.width="100%";barEl.classList.remove("is-hot");
    clearInterval(timer);
    timer=setInterval(function(){
      leftMs-=100;
      fillEl.style.width=Math.max(0,leftMs/SPRINT_MS*100)+"%";
      barEl.classList.toggle("is-hot",leftMs<=Math.max(1800,SPRINT_MS*0.3));
      if(leftMs<=0){clearInterval(timer);if(!locked) finishQuestion(null,item,true);}
    },100);
  }
  function finishQuestion(btn, item, timedOut){
    if(locked || !canSprint()) return cancelSprint();
    locked=true;clearInterval(timer);timer=null;
    var br=btn&&btn.getBoundingClientRect?btn.getBoundingClientRect():null;
    var pickedIdx=btn?Number(btn.getAttribute("data-opt")):-1;
    var right=!timedOut && pickedIdx===item.ansIdx;
    chEl.querySelectorAll("button").forEach(function(b){
      b.disabled=true;
      var oi=Number(b.getAttribute("data-opt"));
      if(oi===item.ansIdx) b.classList.add("is-right");
      else if(b===btn && !right) b.classList.add("is-wrong");
    });
    if(right){
      streak++;okCnt++;
      if(window.__labBurst && br && (br.width||br.height)) window.__labBurst(br.left+br.width/2, br.top+br.height/2, 8);
    }else{
      streak=0;
      addWeak(item, timedOut?"${sprintSec} 秒超时未判出":"判型选错");
    }
    var result=right?"<b>✓ 回答正确</b>":"<b>"+(timedOut?window.__labIcon("clock")+" 超时了":"✕ 回答有误")+"</b> 正确答案是 <b>"+item.ansHtml+"</b>";
    fbEl.innerHTML=result+'<div class="sp-exp">'+item.expHtml+'</div><button type="button" class="lab-btn'+(right?' is-accent':'')+'" id="sp-next">下一题 →</button>';
    document.getElementById("sp-streak").textContent=String(streak);
    document.getElementById("sp-ok").textContent=String(okCnt);
    fbEl.classList.add("on");
    var nx=document.getElementById("sp-next");
    if(nx) nx.onclick=function(){qIdx++;showQuestion();};
  }
  function startSprint(){
    if(!canSprint()) return;
    qIdx=0;streak=0;okCnt=0;
    document.getElementById("sp-streak").textContent="0";
    document.getElementById("sp-ok").textContent="0";
    document.getElementById("sp-start").textContent="↻ 重新开始";
    showQuestion();
  }
  document.getElementById("sp-enable").addEventListener("click",function(){
    if(window.LearnStore.getGlobalPurity()) return syncSprint();
    var result=window.LearnStore.setPlugins({triage:true},courseId);
    if(result?.ok===false) return window.__labToast("开启失败，请检查本地存储后重试");
    syncSprint();
    document.getElementById("sp-start").focus();
  });
  syncSprint();
  document.addEventListener("learn:ledger",renderWeak);
  window.addEventListener("pageshow",renderWeak);
  window.LearnStore.watchPlugins(courseId,syncSprint);
  window.addEventListener("storage",function(e){
    if(e.key===weakRecord.key || e.key==="learn.ledger.v1") renderWeak();
  });
  window.addEventListener("pagehide",cancelSprint);
  document.addEventListener("visibilitychange",function(){if(document.hidden) cancelSprint();});
  if(Q.length){
    document.getElementById("go-redrill").addEventListener("click",function(){
      if(!triageEnabled() || document.hidden) return;
      switchPane("p-sprint");startSprint();
    });
    document.getElementById("sp-start").addEventListener("click",startSprint);
    chEl.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest("button[data-opt]");
      if(!b||locked) return;
      finishQuestion(b,Q[qIdx],false);
    });
  }

  /* ── 考前 60 秒自检表 ── */
  var checks=answerRecord("ck",Array.from(document.querySelectorAll("#ck-grid [data-ck]"),function(el){
    return {id:el.dataset.ck};
  }));
  function syncCk(triggerEl){
    var ckState=checks.load();
    var items=document.querySelectorAll("#ck-grid .ck-item");
    var done=0;
    items.forEach(function(lbl){
      var id=lbl.getAttribute("data-ck");
      var inp=lbl.querySelector("input");
      inp.checked=!!ckState[id];
      lbl.classList.toggle("is-done",inp.checked);
      if(inp.checked) done++;
    });
    document.getElementById("ck-stat").textContent="已完成 "+done+" / "+items.length;
    document.getElementById("ck-bar").style.width=(done/Math.max(1,items.length)*100)+"%";
    if(done===items.length && triggerEl && window.__labBurst){
      var br=triggerEl.getBoundingClientRect();
      window.__labBurst(br.left+br.width/2, br.top+br.height/2, 12);
      if(window.__labToast) window.__labToast("已完成全部考前自检 ✓");
    }
  }
  document.getElementById("ck-grid").addEventListener("change",function(e){
    var inp=e.target;
    if(inp && inp.type==="checkbox"){
      var ok=saved(checks.set(inp.value,inp.checked),"自检进度");
      syncCk(ok?inp.parentElement:null);
    }
  });
  watchRecord(checks.key,function(){syncCk(null);});

  /* ── 站内写码与 BYOK Rubric 批改 ── */
  var CODING_BY_ID={};
  CODING.forEach(function(c){CODING_BY_ID[c.id]=c;});
  function bindDrafts(kind,items,attr){
    var drafts=answerRecord(kind,items);
    var fields=document.querySelectorAll("textarea["+attr+"]");
    var unsaved=new Set();
    function save(ta,reset){
      var id=ta.getAttribute(attr);
      var ok=saved(drafts.set(id,reset?undefined:ta.value),"草稿");
      if(ok) unsaved.delete(id);
      else if(!reset) unsaved.add(id);
      return ok;
    }
    fields.forEach(function(ta){ta.addEventListener("input",function(){save(ta,false);});});
    watchRecord(drafts.key,function(){
      var latest=drafts.load();
      fields.forEach(function(ta){
        var id=ta.getAttribute(attr);
        var text=latest[id]??ta.defaultValue;
        if(!unsaved.has(id) && ta.value!==text) ta.value=text;
        if(kind==="code") sizeEditor(ta);
      });
    });
    return save;
  }
  var saveCode=bindDrafts("code",CODING,"data-ced");
  function escTxt(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}

  function sizeEditor(ta){
    var gutter=ta.previousElementSibling;
    var count=ta.value.split("\\n").length;
    if(gutter.dataset.count!==String(count)){
      gutter.dataset.count=String(count);
      gutter.textContent=Array.from({length:count},function(_,i){return i+1;}).join("\\n");
    }
    if(!ta.clientWidth) return;
    var scroll=ta.scrollTop;
    ta.style.height="auto";
    var scrollbar=ta.offsetHeight-ta.clientHeight;
    ta.style.height=(ta.scrollHeight+scrollbar)+"px";
    gutter.style.paddingBottom=(12+scrollbar)+"px";
    ta.scrollTop=scroll;
    gutter.scrollTop=ta.scrollTop;
  }
  document.querySelectorAll("[data-ced]").forEach(function(ta){
    ta.addEventListener("input",function(){sizeEditor(ta);});
    ta.addEventListener("scroll",function(){ta.previousElementSibling.scrollTop=ta.scrollTop;});
    ta.addEventListener("keydown",function(e){
      if(e.key==="Tab"){
        e.preventDefault();
        var s=ta.selectionStart, end=ta.selectionEnd;
        ta.value=ta.value.slice(0,s)+"  "+ta.value.slice(end);
        ta.selectionStart=ta.selectionEnd=s+2;
        saveCode(ta,false);
        sizeEditor(ta);
      }
    });
  });

  function syncCodingStamps(){
    if(!window.LearnStore || !window.LearnStore.getLedger) return;
    var map=window.LearnStore.getLedger();
    CODING.forEach(function(c){
      var k=${JSON.stringify(`${course.id}/exam-${examData.id || "ch7"}::`)}+c.id;
      var st=(map[k]&&map[k].state)||"none";
      document.querySelectorAll('[data-cid="'+c.id+'"]').forEach(function(b){
        b.classList.toggle("is-on",b.getAttribute("data-cgrade")===st);
      });
    });
  }
  watchRecord("learn.ledger.v1",syncCodingStamps);

  var codingPane=document.getElementById("p-coding");
  if(codingPane){
    var rubricBoxes=codingPane.querySelectorAll(".code-rubric input");
    var rubricRecord=answerRecord("rubric",Array.from(rubricBoxes,function(input){return {id:input.value};}));
    function refreshRubrics(){
      var values=rubricRecord.load();
      rubricBoxes.forEach(function(input){input.checked=values[input.value]===true;});
      codingPane.querySelectorAll(".code-rubric").forEach(function(box){
        box.querySelector("output").textContent="已自评 "+box.querySelectorAll(":checked").length+" / "+box.querySelectorAll("input").length+" 项";
      });
    }
    watchRecord(rubricRecord.key,refreshRubrics);
    rubricBoxes.forEach(function(input){
      input.addEventListener("change",function(){
        saved(rubricRecord.set(input.value,input.checked || undefined),"评分点");
        refreshRubrics();
      });
    });
    codingPane.addEventListener("click",function(e){
      var rubricBtn=e.target.closest("[data-c-rubric]");
      if(rubricBtn){
        var fold=document.getElementById(rubricBtn.getAttribute("aria-controls"));
        var open=fold.classList.toggle("is-open");
        fold.inert=!open;
        rubricBtn.setAttribute("aria-expanded",String(open));
        return;
      }
      var hintBtn=e.target.closest&&e.target.closest("[data-c-hint-toggle]");
      if(hintBtn){
        var cid=hintBtn.getAttribute("data-c-hint-toggle");
        var fold=document.querySelector('[data-c-hint-fold="'+cid+'"]');
        if(fold){
          var on=fold.classList.toggle("is-open");
          hintBtn.textContent=on?"收起思路提示":"思路提示";
        }
        return;
      }
      var solBtn=e.target.closest&&e.target.closest("[data-c-sol-toggle]");
      if(solBtn){
        var cid=solBtn.getAttribute("data-c-sol-toggle");
        var fold=document.querySelector('[data-c-sol-fold="'+cid+'"]');
        if(fold){
          var on=fold.classList.toggle("is-open");
          solBtn.textContent=on?"收起参考代码":"核对参考代码";
        }
        return;
      }
      var rstBtn=e.target.closest&&e.target.closest("[data-c-reset]");
      if(rstBtn){
        var cid=rstBtn.getAttribute("data-c-reset");
        var ta=document.querySelector('[data-ced="'+cid+'"]');
        var meta=CODING_BY_ID[cid];
        if(ta && meta){
          if(!saveCode(ta,true)) return;
          ta.value=meta.starter||"";
          sizeEditor(ta);
          if(window.__learnToast) window.__learnToast("已重置为起始模板");
        }
        return;
      }
      var gBtn=e.target.closest&&e.target.closest("[data-cgrade]");
      if(gBtn && window.LearnStore && window.LearnStore.upsertLedger){
        var cid=gBtn.getAttribute("data-cid");
        var st=gBtn.getAttribute("data-cgrade");
        var meta=CODING_BY_ID[cid];
        var rect=gBtn.getBoundingClientRect();
        if(meta){
          var secNum=String(meta.sec||"").replace(/^§/,"").trim();
          if(!saved(window.LearnStore.upsertLedger({
            key:${JSON.stringify(`${course.id}/exam-${examData.id || "ch7"}::`)}+cid,
            courseId:${JSON.stringify(course.id)},
            courseTitle:${JSON.stringify(course.title)},
            secId:secNum||${JSON.stringify(examData.id || "ch7")},
            secTitle:meta.sec+" "+meta.title,
            skillId:${JSON.stringify(course.id)}+"/"+(secNum||"exam"),
            skillTitle:meta.sec+" · "+meta.title,
            href:${JSON.stringify(`courses/${course.id}/exam-${examData.id || "ch7"}.html#p-coding`)},
            kind:"problem",
            qPlain:meta.title+"："+meta.prompt,
            state:st,
            errorTag:st==="ok"?"":"logic",
            keepSchedule:false
          }),"账本")) return;
          syncCodingStamps();
          if(st==="ok" && window.__labBurst) window.__labBurst(rect.left+rect.width/2,rect.top+rect.height/2);
          if(window.__learnToast) window.__learnToast("已同步至双轨复盘台");
        }
        return;
      }
      var jBtn=e.target.closest&&e.target.closest("[data-c-judge]");
      if(jBtn){
        var cid=jBtn.getAttribute("data-c-judge");
        var meta=CODING_BY_ID[cid];
        var ta=document.querySelector('[data-ced="'+cid+'"]');
        var fold=document.querySelector('[data-c-ai-fold="'+cid+'"]');
        var body=document.querySelector('[data-c-ai-body="'+cid+'"]');
        if(!meta || !ta) return;
        var userCode=ta.value||"";
        var prompt=[
          "请按以下大学 CS 闭卷 Rubric 严格批改我的 Java 代码：",
          "- 题目："+meta.title+"\\n"+meta.prompt,
          "- 评分点："+(meta.rubric||[]).join("；"),
          "- 我的代码：\\n\\u0060\\u0060\\u0060java\\n"+userCode+"\\n\\u0060\\u0060\\u0060",
          "- 请按「1. 正确性与语法问题 2. 边界/空值/引用陷阱 3. 时间与空间复杂度 4. 最小修改建议」四点简明点评，满分 10 分给分。"
        ].join("\\n");
        if(window.LearnAI && window.LearnAI.isReady && window.LearnAI.isReady()){
          if(body) body.innerHTML='<span style="color:var(--ink2)">正在按 Rubric 逐项核查边界与复杂度…</span>';
          if(fold) fold.classList.add("is-open");
          window.LearnAI.chat([
            {role:"system",content:"你是严谨的 Java 与数据结构课程助教，专门帮学生发现语法、空指针、引用与边界 Bug。"},
            {role:"user",content:prompt}
          ],{maxTokens:680,temperature:0.2}).then(function(r){
            if(body) body.innerHTML='<div style="white-space:pre-wrap">'+escTxt(r.text)+'</div>';
          }).catch(function(err){
            if(body) body.innerHTML='<span style="color:var(--xa-mark)">批改失败：'+escTxt((err&&err.message)||"请求异常")+'</span>';
          });
        }else{
          if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(prompt).catch(function(){});
          if(window.__learnToast) window.__learnToast("未开启 BYOK：已复制 Rubric 批改提示词，粘贴给任意 AI 即可");
        }
      }
    });
  }
  if(location.hash==="#p-coding" && codingPane) switchPane("p-coding");

  /* ── L1–L3 分级盲测实战台 ── */
  var GRADED_BY_ID={};
  GRADED.forEach(function(g){GRADED_BY_ID[g.id]=g;});
  var gradedPane=document.getElementById("p-graded");
  if(gradedPane && GRADED.length){
    var gListEl=document.getElementById("grd-list");
    var gLvl="ALL";
    var gBlindSet=null;
    bindDrafts("grd",GRADED,"data-gta");

    function applyGradedFilter(){
      var cards=gListEl.querySelectorAll(".grd-card");
      var vis=0;
      var run=function(){
        cards.forEach(function(card){
          var id=card.getAttribute("data-gcard");
          var lv=card.getAttribute("data-glevel");
          var okLvl=(gLvl==="ALL"||lv===gLvl);
          var okSet=(!gBlindSet||gBlindSet.indexOf(id)>=0);
          var show=okLvl&&okSet;
          card.classList.toggle("is-hidden",!show);
          if(show) vis++;
        });
      };
      if(window.__labFlip) window.__labFlip(cards,run); else run();
      var cntEl=document.getElementById("grd-count");
      if(cntEl) cntEl.textContent="当前显示 "+vis+" / "+GRADED.length+" 题";
    }

    var gSeg=document.getElementById("grd-lvl-seg");
    if(gSeg){
      gSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("button[data-glvl]");
        if(!b) return;
        gLvl=b.getAttribute("data-glvl");
        gBlindSet=null;
        gSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        applyGradedFilter();
      });
    }

    var blindBtn=document.getElementById("grd-blind-toggle");
    if(blindBtn){
      blindBtn.addEventListener("click",function(){
        var on=gListEl.classList.toggle("is-blind");
        blindBtn.textContent=on?"盲测隐藏章节：开":"盲测隐藏章节：关";
      });
    }

    var drawBtn=document.getElementById("grd-draw");
    if(drawBtn){
      drawBtn.addEventListener("click",function(){
        var byL={L1:[],L2:[],L3:[]};
        GRADED.forEach(function(g){if(byL[g.level]) byL[g.level].push(g.id);});
        function pick(arr,k){
          var a=arr.slice();
          for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}
          return a.slice(0,k);
        }
        gBlindSet=pick(byL.L1,1).concat(pick(byL.L2,2),pick(byL.L3,1));
        if(!gBlindSet.length) gBlindSet=GRADED.slice(0,4).map(function(x){return x.id;});
        gLvl="ALL";
        if(gSeg){
          var firstB=gSeg.querySelector('button[data-glvl="ALL"]');
          gSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===firstB);});
          if(firstB && window.__labSyncSlider) window.__labSyncSlider(firstB);
        }
        gListEl.classList.add("is-blind");
        if(blindBtn) blindBtn.textContent="盲测隐藏章节：开";
        applyGradedFilter();
        if(window.__labToast) window.__labToast("已盲抽 4 题跨章套卷（L1+2×L2+L3）");
      });
    }

    var gTimerBtn=document.getElementById("grd-timer-btn");
    var gTimerNum=document.getElementById("grd-timer-num");
    var gSec=0, gTick=null;
    function fmtTime(s){
      var m=Math.floor(s/60), r=s%60;
      return (m<10?"0":"")+m+":"+(r<10?"0":"")+r;
    }
    if(gTimerBtn){
      gTimerBtn.addEventListener("click",function(){
        if(gTick){
          clearInterval(gTick);gTick=null;
          gTimerBtn.textContent="▶ 继续计时";
        }else{
          gTick=setInterval(function(){gSec++;if(gTimerNum) gTimerNum.textContent=fmtTime(gSec);},1000);
          gTimerBtn.textContent="⏸ 暂停";
        }
      });
    }
    var gTimerRst=document.getElementById("grd-timer-rst");
    if(gTimerRst){
      gTimerRst.addEventListener("click",function(){
        if(gTick){clearInterval(gTick);gTick=null;}
        gSec=0;if(gTimerNum) gTimerNum.textContent="00:00";
        if(gTimerBtn) gTimerBtn.textContent="▶ 专注计时";
      });
    }

    function syncGradedStamps(){
      if(!window.LearnStore || !window.LearnStore.getLedger) return;
      var map=window.LearnStore.getLedger();
      GRADED.forEach(function(g){
        var k=${JSON.stringify(`${course.id}/exam-${examData.id || "ch1"}::`)}+g.id;
        var st=(map[k]&&map[k].state)||"none";
        gradedPane.querySelectorAll('[data-gid="'+g.id+'"]').forEach(function(b){
          b.classList.toggle("is-on",b.getAttribute("data-ggrade")===st);
        });
      });
    }
    watchRecord("learn.ledger.v1",syncGradedStamps);

    function switchWorkMode(sw){
      var pad=sw.dataset.wmode==="pad";
      if(pad && !window.__learnScratchEnabled(courseId)) return;
      var grp=sw.closest("[data-gwork]");
      var card=sw.closest(".grd-card");
      grp.querySelectorAll("[data-wmode]").forEach(function(x){x.classList.toggle("is-on",x===sw);});
      if(window.__labSyncSlider) window.__labSyncSlider(sw);
      card.querySelector("[data-gta]").classList.toggle("is-off",pad);
      var host=card.querySelector("[data-gpad]");
      host.classList.toggle("is-on",pad);
      if(pad) window.__learnMountScratch(host,"exam-"+examId+"-"+grp.dataset.gwork,courseId);
    }
    gradedPane.addEventListener("click",function(e){
      var sw=e.target.closest&&e.target.closest("[data-wmode]");
      if(sw) return switchWorkMode(sw);
      var fBtn=e.target.closest&&e.target.closest("[data-gfold-btn]");
      if(fBtn){
        var fk=fBtn.getAttribute("data-gfold-btn");
        var fold=gradedPane.querySelector('[data-gfold="'+fk+'"]');
        if(fold){
          var on=fold.classList.toggle("is-open");
          fBtn.classList.toggle("is-on",on);
          if(on && fk.slice(-4)===":sol"){
            var card=fBtn.closest(".grd-card");
            if(card) card.classList.add("is-revealed");
          }
        }
        return;
      }
      var gBtn=e.target.closest&&e.target.closest("[data-ggrade]");
      if(gBtn && window.LearnStore && window.LearnStore.upsertLedger){
        var gid=gBtn.getAttribute("data-gid");
        var st=gBtn.getAttribute("data-ggrade");
        var meta=GRADED_BY_ID[gid];
        var rect=gBtn.getBoundingClientRect();
        if(meta){
          var secNum=String(meta.sec||"").replace(/^§/,"").trim();
          if(!saved(window.LearnStore.upsertLedger({
            key:${JSON.stringify(`${course.id}/exam-${examData.id || "ch1"}::`)}+gid,
            courseId:${JSON.stringify(course.id)},
            courseTitle:${JSON.stringify(course.title)},
            secId:secNum||${JSON.stringify(examData.id || "ch1")},
            secTitle:(meta.sec?meta.sec+" ":"")+meta.title,
            skillId:${JSON.stringify(course.id)}+"/"+(secNum||"exam"),
            skillTitle:(meta.sec||meta.level)+" · "+meta.skill,
            href:${JSON.stringify(`courses/${course.id}/exam-${examData.id || "ch1"}.html#p-graded`)},
            kind:"problem",
            qPlain:"["+meta.level+"] "+meta.title+"："+meta.stem,
            state:st,
            errorTag:st==="ok"?"":(meta.level==="L3"?"logic":"gap"),
            keepSchedule:false
          }),"账本")) return;
          syncGradedStamps();
          if(st==="ok" && window.__labBurst) window.__labBurst(rect.left+rect.width/2,rect.top+rect.height/2);
          if(window.__labToast) window.__labToast("已同步至双轨复盘台 ✓");
        }
      }
    });
    window.__learnWatchScratch(courseId,function(enabled){
      if(!enabled) gradedPane.querySelectorAll('[data-wmode="pad"].is-on').forEach(function(btn){
        switchWorkMode(btn.closest("[data-gwork]").querySelector('[data-wmode="text"]'));
      });
    });
    if(location.hash==="#p-graded") switchPane("p-graded");
  }
})();
`;

  const nav = { active: examId, hasGlossary, exams: examsList };
  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(examData.title)} · ${esc(course.title)} · Learn</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${CODE_BLOCK_CSS}</style>
${hasGraded ? `<style>${SCRATCHPAD_CSS}</style>` : ""}
<style>${EXAM_ARENA_CSS}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, homeLabel: "← 学习空间", middle: courseSubnav({ ...nav, pill: true }) })}
${courseSubnav(nav)}
<main class="ea-wrap" id="main-content">
  <header class="ea-head">
    <div class="ea-head-main">
      <div class="ea-crumb">
        <a href="${REL}index.html">学习空间</a><span>/</span>
        <a href="index.html">${esc(course.title)}</a><span>/</span>
        <b>${hrich(examData.shortTitle || "考前冲刺")}</b>
      </div>
      <h1>${hrich(examData.title)}</h1>
      <p class="ea-sub">${lines(examData.subtitle)}</p>
    </div>
    <div class="ea-head-acts">
      <button type="button" class="lab-btn is-ghost arena-print" id="arena-print">${IC("printer")} 打印 A4 速记单</button>
    </div>
  </header>

  <div class="arena-nav-bar">
    <div class="arena-tabs" id="arena-tabs" data-scroll-fade data-drag-scroll data-slide-group data-slide-clip role="tablist" aria-label="考前冲刺阶段">
      <button type="button" class="is-on" data-pane="p-wall" role="tab" aria-selected="true">1. 考点与易混概念</button>
      <button type="button" data-pane="p-sprint" role="tab" aria-selected="false">2. 诊断树</button>
      ${hasCoding ? `<button type="button" data-pane="p-coding" role="tab" aria-selected="false">3. 编程练习与批改 (${codingMeta.length})</button>` : ""}
      ${hasGraded ? `<button type="button" data-pane="p-graded" role="tab" aria-selected="false">${hasCoding ? "4" : "3"}. L1–L3 分级盲测 (${gradedMeta.length})</button>` : ""}
      <button type="button" data-pane="p-check" role="tab" aria-selected="false">${3 + (hasCoding ? 1 : 0) + (hasGraded ? 1 : 0)}. 考前自检与错题 <span class="arena-badge" id="weak-badge">0</span></button>
    </div>
  </div>

  <!-- PANE 1 -->
  <div class="arena-pane is-on" id="p-wall">
    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <h2>${hrich(examData.wallTitle || "高频考点")}</h2>
          ${examData.wallKicker ? `<p class="ar-sec-sub">${hrich(examData.wallKicker)}</p>` : ""}
        </div>
        <div class="wall-seg" id="wall-seg" data-scroll-fade data-drag-scroll data-slide-group data-slide-clip>
          <button type="button" class="is-on" data-wf="all">全部维度</button>
          <button type="button" data-wf="formula">${hrich(examData.wallFormulaLabel || (isBioCourse ? "只看核心机制" : hasCoding ? "只看代码" : "只看核心公式"))}</button>
          <button type="button" data-wf="pit">只看高频坑</button>
          <button type="button" data-wf="sig">只看识别信号</button>
        </div>
      </div>
      <div class="wall-grid" id="wall-grid">${wallHtml}</div>
    </section>

    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <h2>${hrich(examData.busterTitle || "易混概念对照")}</h2>
        </div>
        <div class="wall-seg" id="buster-seg" data-scroll-fade data-drag-scroll data-slide-group data-slide-clip>${busterTabs}</div>
      </div>
      <div class="buster-grid" id="buster-grid"></div>
    </section>
  </div>

  <!-- PANE 2 -->
  <div class="arena-pane" id="p-sprint">
    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <h2>${hrich(examData.dtTitle || "这道题可以从哪里入手？")}</h2>
          <p class="ar-sec-sub">按题干线索一步步锁定方法</p>
        </div>
        <button type="button" class="lab-btn is-ghost" id="dt-reset">↺ 重新诊断</button>
      </div>
      <div class="dt-wrap">
        <div class="dt-box">
          <div class="dt-q" id="dt-q"></div>
          <div class="dt-opts" id="dt-opts"></div>
        </div>
        <div class="dt-result" id="dt-res">
          <span class="dt-res-tag">等待选择</span>
          <p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)">选出题目里的特征，查看解题思路和注意事项。</p>
        </div>
      </div>
    </section>

    <p id="sp-hint" hidden>每题 ${sprintSec} 秒，练习快速判型。
      <button type="button" class="lab-btn is-accent" id="sp-enable">开启本课限时快判</button>
      <span id="sp-pure" hidden>请先在<a href="${REL}settings.html#plugins">设置</a>中退出纯净模式。</span>
    </p>
    <section class="ar-sec" id="sp-panel" hidden>
      <div class="sprint-head">
        <div>
          <h2 style="margin:0;font-size:20px">每题 ${sprintSec} 秒，共 ${sprintCompiled.length} 题</h2>
        </div>
        <div class="sprint-stats">
          <span>进度 <b id="sp-idx">1 / ${sprintCompiled.length}</b></span>
          <span>连击 <b id="sp-streak">0</b></span>
          <span>答对 <b id="sp-ok">0</b></span>
          <button type="button" class="lab-btn is-accent" id="sp-start">▶ 开始计时</button>
        </div>
      </div>
      <div class="sprint-bar" id="sp-bar"><i id="sp-fill"></i></div>
      <div class="sprint-stage" id="sp-stage">
        <div class="sprint-tag">准备就绪 · 点击「开始计时」进入 ${sprintSec} 秒倒数判型</div>
        <div style="font-size:14.5px;color:var(--ink2)">答错或超时的题目会加入错题清单和复盘台。</div>
      </div>
      <div class="sprint-choices" id="sp-choices"></div>
      <div class="sprint-fb" id="sp-fb"></div>
    </section>
  </div>

  ${
    hasCoding
      ? `<!-- PANE CODING -->
  <div class="arena-pane" id="p-coding">
    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <h2>编程练习与评分标准</h2>
          <p class="ar-sec-sub">闭卷手写代码训练，草稿自动保存在本机</p>
        </div>
        <button type="button" class="lab-btn is-ghost" data-href="${REL}settings.html#ai" style="padding:5px 11px;font-size:12px">配置 BYOK 直连判分 →</button>
      </div>
      <div class="code-prob-list">${codingHtml}</div>
    </section>
  </div>`
      : ""
  }

  ${
    hasGraded
      ? `<!-- PANE GRADED -->
  <div class="arena-pane" id="p-graded">
    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <h2>分级盲测</h2>
          <p class="ar-sec-sub">L1 基础、L2 综合与 L3 拔高，错题自动进入复盘台</p>
        </div>
        <span style="font:800 13px var(--sans);color:var(--ink2)" id="grd-count">当前显示 ${gradedMeta.length} / ${gradedMeta.length} 题</span>
      </div>
      <div class="grd-bar">
        <div class="wall-seg" id="grd-lvl-seg" data-scroll-fade data-drag-scroll data-slide-group data-slide-clip role="group" aria-label="按难度筛选">
          <button type="button" class="is-on" data-press data-glvl="ALL">全部 (${gradedMeta.length})</button>
          <button type="button" data-press data-glvl="L1">L1 基础</button>
          <button type="button" data-press data-glvl="L2">L2 综合</button>
          <button type="button" data-press data-glvl="L3">L3 拔高</button>
        </div>
        <div class="grd-tools">
          <button type="button" class="lab-btn is-accent" data-press id="grd-draw">${IC("zap")} 随机盲抽 4 题</button>
          <button type="button" class="lab-btn is-ghost" data-press id="grd-blind-toggle">盲测隐藏章节：开</button>
          <span class="grd-timer"><b id="grd-timer-num">00:00</b><button type="button" class="fig-chip-btn" id="grd-timer-btn" style="padding:2px 7px">▶ 专注计时</button><button type="button" class="fig-chip-btn" id="grd-timer-rst" style="padding:2px 6px">↺</button></span>
        </div>
      </div>
      <div class="grd-list is-blind" id="grd-list">${gradedHtml}</div>
    </section>
  </div>`
      : ""
  }

  <!-- PANE 3 -->
  <div class="arena-pane" id="p-check">
    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <h2>待复习的题目</h2>
          <p class="ar-sec-sub">汇总本卷错题与推荐题目</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="lab-btn is-accent" id="go-redrill" hidden>${IC("zap")} 回到第 2 步继续冲刺</button>
          <button type="button" class="lab-btn is-ghost" id="clear-weak">清空已掌握项</button>
          <button type="button" class="lab-btn is-ghost" data-href="${REL}review.html?course=${esc(course.id)}">复盘台 →</button>
        </div>
      </div>
      <div class="weak-list" id="weak-list"></div>
    </section>

    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <h2>考前自检</h2>
          <p class="ar-sec-sub">勾选进度自动保存在本机</p>
        </div>
        <div style="font:800 13.5px var(--sans);color:var(--accent)" id="ck-stat">已完成 0 / ${(examData.checks || []).length}</div>
      </div>
      <div class="ck-prog"><i id="ck-bar"></i></div>
      <div class="ck-grid" id="ck-grid">${checksHtml}</div>
    </section>
  </div>
</main>
${printSheet}
${siteSearchMount(REL)}
${probesHtml}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${AI_CLIENT_RUNTIME_JS}</script>
${hasGraded ? `<script>${SCRATCHPAD_JS}</script>` : ""}
<script>${examJs}</script>
</body></html>`;
}
