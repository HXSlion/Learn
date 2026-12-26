/* ============================================================
   Learn · L3 页面引擎：考前冲刺与 限时判型中心（Exam Arena）
   - 输入：courses/<id>/exam-*.json（纯语义数据，无 HTML/CSS/JS）
   - 输出：courses/<id>/exam-*.html（离线自包含三阶段备考闭环）
     1. 整章高频公式、易错坑与识别信号墙 + 易混三胞胎同屏拆雷
     2. 两步交互式诊断树（渲染前先采样按钮坐标防粒子飞边）+ 限时闪电判型冲刺
     3. 自动汇入薄弱题型清单 + 考前 60 秒自检表（localStorage 持久化）
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { siteTopbar } from "../core/chrome.mjs";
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
.ea-wrap{max-width:1100px;margin:0 auto;padding:24px 24px 88px}
.ea-head{margin-bottom:20px}
.ea-crumb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;font:800 12.5px var(--sans);color:var(--ink2)}
.ea-crumb a{color:var(--accent);text-decoration:none}
.ea-crumb a:hover{text-decoration:underline}
.ea-head h1{margin:0 0 8px;font:800 clamp(24px,4vw,34px)/1.22 var(--round);color:var(--ink)}
.ea-sub{margin:0;font-size:14.5px;line-height:1.8;color:var(--ink2);max-width:56em}

.arena-nav-bar{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:12px 16px;box-shadow:var(--shadow);margin-bottom:22px;
}
.arena-tabs{
  display:inline-flex;padding:4px;gap:4px;flex-wrap:wrap;
  border:2px solid var(--line);border-radius:14px;background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:10px;
}
.xa-night .arena-tabs{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.arena-tabs button{
  border:0;border-radius:10px;background:transparent;
  color:var(--ink2);font:800 13.5px/1.2 var(--sans);padding:9px 14px;cursor:pointer;
  display:inline-flex;align-items:center;gap:7px;transition:color var(--dur-fast);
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

.ar-sec{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:22px 24px;margin-bottom:22px;
}
.ar-sec-hd{
  display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:16px;
}
.ar-sec-hd h2{margin:0;font:800 20px/1.3 var(--round);color:var(--ink)}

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
  padding:16px 18px;display:flex;flex-direction:column;gap:10px;min-width:0;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.wall-card:hover{transform:translate(-1px,-2px);box-shadow:3px 4px 0 var(--line)}
.wall-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wall-sec{
  font:800 11.5px var(--sans);padding:2px 8px;border-radius:999px;border:1.5px solid var(--line);
  background:var(--lab-surface);color:var(--accent);text-decoration:none;white-space:nowrap;flex:none;
}
.wall-sec:hover{background:var(--primary-bg)}
.wall-card h3{margin:0;font:800 16px/1.3 var(--round);color:var(--ink)}
.wall-fx{
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);border-radius:10px;
  padding:11px 14px;overflow-x:auto;text-align:center;
}
.wall-fx .katex-display{margin:0;padding:1px 0;font-size:.96em}
.wall-fx .ea-code-pre{text-align:left}
.ea-bio-fx{text-align:left;font:700 13.5px/1.7 var(--sans);color:var(--ink)}
.ea-bio-stem{text-align:left;max-width:620px;width:100%;font:700 15px/1.75 var(--sans);color:var(--ink);background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);border-radius:12px;padding:14px 16px}
.wall-pit{font-size:13px;line-height:1.65;color:var(--xa-mark);background:var(--primary-bg);border-radius:8px;padding:7px 9px}
.xa-night .wall-pit{background:rgba(246,193,119,.1);color:#F6C177}
.wall-sig{font-size:13px;line-height:1.65;color:var(--ink2)}

.buster-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.buster-col{
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  padding:15px 16px;display:flex;flex-direction:column;gap:9px;min-width:0;
}
.buster-col h4{margin:0;font:800 15px var(--round);color:var(--accent)}
.buster-fx{background:var(--lab-surface);border:1.5px solid var(--line);border-radius:10px;padding:10px 10px;text-align:center;overflow-x:auto}
.buster-fx .katex-display{margin:0;font-size:.92em}
.buster-col p{margin:0;font-size:13.5px;line-height:1.7;color:var(--ink2)}
.buster-diff{margin-top:auto;padding-top:8px;border-top:1.5px dashed var(--lab-border-soft);font:800 12.5px/1.55 var(--sans);color:var(--ink)}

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

.weak-list{display:flex;flex-direction:column;gap:10px;max-height:330px;overflow-y:auto;scrollbar-width:thin;padding:6px 8px 10px 6px}
.weak-item{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px 16px;border:2px solid var(--line);border-radius:13px;background:var(--lab-surface-2)}
.weak-item.is-fresh{background:var(--primary-bg)}
.weak-meta{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
.weak-meta b{font:800 14.5px var(--round);color:var(--ink)}
.weak-meta small{font-size:13px;color:var(--ink2);line-height:1.55}

.ck-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:10px}
.ck-item{
  display:flex;align-items:flex-start;gap:10px;padding:12px 14px;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  cursor:pointer;transition:background var(--dur-fast);
}
.ck-item:hover{background:var(--primary-bg)}
.ck-item input{width:18px;height:18px;margin-top:2px;accent-color:var(--accent);flex:0 0 auto;cursor:pointer}
.ck-item.is-done{opacity:.58;background:var(--lab-surface);border-style:dashed}
.ck-item.is-done span{color:var(--ink2)}
.ck-prog{height:10px;border:2px solid var(--line);border-radius:999px;overflow:hidden;background:var(--lab-surface-2);margin-bottom:14px}
.ck-prog i{display:block;height:100%;width:0;background:var(--accent);transition:width 320ms var(--ease-spring)}

/* ── 4. 站内手写代码与 Rubric 批改 ── */
.ea-code-pre{
  margin:0;padding:8px 0;text-align:left;overflow-x:auto;
  font:600 11.8px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--ink);
}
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
.code-ed{
  width:100%;box-sizing:border-box;min-height:156px;resize:vertical;
  padding:11px 13px;border:2px solid var(--line);border-radius:12px;
  background:var(--bg);color:var(--ink);
  font:600 13.5px/1.65 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;tab-size:2;
}
.code-ed:focus{outline:none;border-color:var(--accent)}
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
  padding:17px 19px;display:flex;flex-direction:column;gap:12px;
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
.grd-fold-box{
  margin-top:8px;padding:14px 16px;border:1.5px dashed var(--lab-border-soft);border-radius:11px;
  background:var(--lab-surface);font-size:14px;line-height:1.82;color:var(--ink);
}
.grd-fold-box.is-sol{border-style:solid;border-color:var(--accent)}
.grd-fold-box b,.grd-fold-box strong{color:var(--ink)}
.grd-fold-lbl{display:inline-block;margin-bottom:6px;font:800 13.5px var(--round);color:var(--accent)}
.grd-sol-body p{margin:0 0 9px}
.grd-sol-body p:last-child{margin-bottom:0}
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
@media (max-width:640px){
  .ea-wrap{padding:14px 14px 72px}
  .ar-sec{padding:16px 14px}
  .wall-fx{padding:9px 10px}
  .wall-fx .katex-display{font-size:.86em}
}
`;

export function buildExamArenaPage({ course, examData, math, katexCss, baseCss, probesHtml }) {
  const { K, rich, hrich, paras } = math;

  const wallHtml = (examData.wall || [])
    .map(
      (w) => `<article class="wall-card">
        <div class="wall-head">
          <h3>${hrich(w.name)}</h3>
          ${w.href ? `<a class="wall-sec" href="${esc(w.href)}">§${esc(w.sec)} →</a>` : `<span class="wall-sec">§${esc(w.sec)}</span>`}
        </div>
        <div class="wall-fx" data-part="formula">${w.code ? `<pre class="ea-code-pre"><code>${renderCodeLines(w.code, w.lang || "java")}</code></pre>` : (w.summary ? `<div class="ea-bio-fx">${rich(w.summary)}</div>` : K(w.fx || "", true))}</div>
        <div class="wall-pit" data-part="pit"><b>易错坑：</b>${rich(w.pit || "")}</div>
        <div class="wall-sig" data-part="sig"><b>识别信号：</b>${rich(w.sig || "")}</div>
      </article>`
    )
    .join("");

  const bustersCompiled = {};
  for (const [bk, list] of Object.entries(examData.busters || {})) {
    bustersCompiled[bk] = list.map((it) => ({
      title: rich(it.title || ""),
      fx: it.code ? `<pre class="ea-code-pre"><code>${renderCodeLines(it.code, it.lang || "java")}</code></pre>` : (it.summary ? `<div class="ea-bio-fx">${rich(it.summary)}</div>` : K(it.fx || "", true)),
      desc: rich(it.desc || ""),
      diff: rich(it.diff || ""),
    }));
  }

  const dtCompiled = {};
  for (const [k, node] of Object.entries(examData.decisionTree || {})) {
    dtCompiled[k] = {
      q: rich(node.q || ""),
      opts: (node.opts || []).map((o) => ({
        label: rich(o.label || ""),
        next: o.next || null,
        res: o.res
          ? { tag: rich(o.res.tag || ""), title: rich(o.res.title || ""), tip: rich(o.res.tip || "") }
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
      : (q.stem ? `<div class="ea-bio-stem">${rich(q.stem)}</div>` : K(q.tex || "", true)),
    optsHtml: (q.opts || []).map((o) => rich(o)),
    ansHtml: rich((q.opts || [])[q.ansIdx] || ""),
    expHtml: rich(q.exp || ""),
  }));

  const codingList = Array.isArray(examData.coding) ? examData.coding : [];
  const hasCoding = codingList.length > 0;
  const gradedList = Array.isArray(examData.graded) ? examData.graded : [];
  const hasGraded = gradedList.length > 0;
  const gradedMeta = gradedList.map((g, idx) => ({
    id: g.id || `grd-${idx + 1}`,
    level: g.level || "L1",
    title: g.title || `实战题 ${idx + 1}`,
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
    : { L1: "L1 基础套路", L2: "L2 综合变形", L3: "L3 综合拔高" };
  const h1Label = hasCoding ? "定位考点" : (isBioCourse ? "锁定机制/术语" : "模型判型");
  const h2Label = hasCoding ? "追踪与拆解起手" : (isBioCourse ? "因果链与踩分结构" : "列式起手");
  const grdPh = hasCoding
    ? "先写代码追踪步骤、输出预测或设计要点（自动本地暂存），卡壳再逐阶点提示…"
    : (isBioCourse
      ? "先独立写英文关键词、因果推理或实验排查思路（自动本地暂存），卡壳再逐阶点提示…"
      : "先写模型判型与列式起手（自动本地暂存），卡壳再逐阶点提示…");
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
        <div class="grd-stem">${paras(rich(g.stem))}${g.code ? `<div class="grd-code"><pre class="ea-code-pre"><code>${renderCodeLines(g.code, g.lang)}</code></pre></div>` : ""}</div>
        <div class="grd-work-hd">
          <div class="grd-work-sw" data-slide-group data-slide-clip data-gwork="${esc(g.id)}" role="group" aria-label="切换作答区">
            <button type="button" class="is-on" data-press data-wmode="text">文字草稿</button>
            <button type="button" data-press data-wmode="pad">手写草稿纸</button>
          </div>
          <div class="code-grade-bar" role="group" aria-label="记录本题掌握状态">
            <button type="button" class="code-st-btn" data-press data-gid="${esc(g.id)}" data-ggrade="pit">✕ 卡死</button>
            <button type="button" class="code-st-btn" data-press data-gid="${esc(g.id)}" data-ggrade="fuzzy">△ 看提示才通</button>
            <button type="button" class="code-st-btn" data-press data-gid="${esc(g.id)}" data-ggrade="ok">✓ 独立做通</button>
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
            ? `<div class="smooth-fold is-pop" data-gfold="${esc(g.id)}:h1"><div class="smooth-fold-in"><div class="grd-fold-box"><b>提示 1 · ${h1Label}：</b>${rich(g.hint1)}</div></div></div>`
            : ""
        }
        ${
          g.hint2
            ? `<div class="smooth-fold is-pop" data-gfold="${esc(g.id)}:h2"><div class="smooth-fold-in"><div class="grd-fold-box"><b>提示 2 · ${h2Label}：</b>${rich(g.hint2)}</div></div></div>`
            : ""
        }
        <div class="smooth-fold is-pop" data-gfold="${esc(g.id)}:sol"><div class="smooth-fold-in"><div class="grd-fold-box is-sol"><div class="grd-fold-lbl">完整分步解析</div>${g.rubric.length ? `<div class="code-rubric" style="margin:6px 0 10px">${g.rubric.map((r) => `<span class="code-rchip">得分点：${esc(r)}</span>`).join("")}</div>` : ""}<div class="grd-sol-body">${paras(rich(g.ans))}</div>${g.pit ? `<div style="margin-top:10px;padding-top:9px;border-top:1px dashed var(--lab-border-soft);color:var(--xa-mark)"><b>防坑叮嘱：</b>${rich(g.pit)}</div>` : ""}</div></div></div>
      </article>`
    )
    .join("");
  const codingMeta = codingList.map((c, idx) => ({
    id: c.id || `code-${idx + 1}`,
    title: c.title || `实战题 ${idx + 1}`,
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
        ${
          c.rubric.length
            ? `<div class="code-rubric">${c.rubric.map((r) => `<span class="code-rchip">评分点：${esc(r)}</span>`).join("")}</div>`
            : ""
        }
        <textarea class="code-ed" data-ced="${esc(c.id)}" spellcheck="false" aria-label="${esc(c.title)} 代码编辑框">${esc(c.starter)}</textarea>
        <div class="code-acts">
          <button type="button" class="lab-btn is-accent" data-c-judge="${esc(c.id)}">${IC("sparkles")} AI 按 Rubric 批改</button>
          ${c.hint ? `<button type="button" class="lab-btn is-ghost" data-c-hint-toggle="${esc(c.id)}">思路提示</button>` : ""}
          <button type="button" class="lab-btn is-ghost" data-c-sol-toggle="${esc(c.id)}">核对参考代码</button>
          <button type="button" class="lab-btn is-ghost" data-c-reset="${esc(c.id)}">重置模板</button>
          <div class="code-grade-bar" role="group" aria-label="记录本题掌握状态">
            <button type="button" class="code-st-btn" data-press data-cid="${esc(c.id)}" data-cgrade="pit">✕ 卡死</button>
            <button type="button" class="code-st-btn" data-press data-cid="${esc(c.id)}" data-cgrade="fuzzy">△ 看提示</button>
            <button type="button" class="code-st-btn" data-press data-cid="${esc(c.id)}" data-cgrade="ok">✓ 独立写通</button>
          </div>
        </div>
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
        <span style="font-size:13.5px;line-height:1.65;color:var(--ink)">${rich(c.text || "")}</span>
      </label>`
    )
    .join("");

  const busterTabs = (examData.busterTabs || [])
    .map((t, i) => `<button type="button" class="${i === 0 ? "is-on" : ""}" data-bk="${esc(t.key)}">${esc(t.label)}</button>`)
    .join("");

  const examJs = `
(function(){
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
        ["formula","pit","sig"].forEach(function(part){
          var el=card.querySelector('[data-part="'+part+'"]');
          if(el) el.style.display=(mode==="all"||mode===part)?"":"none";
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
    var list=BUSTERS[key]||BUSTERS[firstBk]||[];
    var fill=function(){
      bGrid.innerHTML=list.map(function(it){
        return '<article class="buster-col"><h4>'+it.title+'</h4><div class="buster-fx">'+it.fx+'</div><p>'+it.desc+'</p><div class="buster-diff">'+it.diff+'</div></article>';
      }).join("");
    };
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
            '<p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)"><b>考场叮嘱：</b>'+r.tip+'</p>';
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
    document.getElementById("dt-res").innerHTML='<span class="dt-res-tag">等待选择</span><p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)">在左侧点选看到的特征，系统按黄金顺序锁定解法与避坑提示。</p>';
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
        if(typeof saved[id]===(kind==="ck"?"boolean":"string")) out[id]=saved[id];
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
    var weakList=weakRecord.load();
    document.getElementById("weak-badge").textContent=String(weakList.length);
    var box=document.getElementById("weak-list");
    if(!weakList.length){
      box.innerHTML='<div class="weak-item"><div class="weak-meta"><b>'+window.__labIcon("checkCircle")+' 当前薄弱清单已全部清零！</b>'+(triageEnabled()?'<small>可以回第 2 步再刷一轮 ${sprintSec} 秒判型检验手感。</small>':'')+'</div></div>';
      return;
    }
    var ledger=window.LearnStore?.getLedger?.()||{};
    box.innerHTML=weakList.map(function(w){
      var attempt=isAttempt(w,ledger);
      var mastered=attempt && !w.pending && ledger[ledgerPrefix+w.id]?.state==="ok";
      // 本地记录只决定题号和状态。正文始终来自该卷编译的题库或推荐项。
      var q=attempt?questions.get(w.id):seeds.get(w.id);
      var reason=attempt?(w.timedOut?"判型超时 — ":"判型选错 — ")+q.expHtml:q.reason;
      return '<div class="weak-item'+(w.fresh?" is-fresh":"")+'">'+
        '<div class="weak-meta">'+
          '<b>'+escTxt(q.sec)+' · '+(attempt?q.ansHtml:q.ans)+(!attempt?'（推荐）':mastered?'（已掌握）':'（待复盘）')+'</b>'+
          '<small>'+reason+'</small>'+
        '</div>'+
        '<button type="button" class="lab-btn is-ghost" data-del-weak="'+encodeURIComponent(w.id)+'">'+(attempt?'✓ 已掌握移除':'移除推荐')+'</button>'+
      '</div>';
    }).join("");
  }
  document.getElementById("weak-list").addEventListener("click",function(e){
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
    return Q.length>0 && window.LearnStore?.getPlugins?.()?.triage===true;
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
      stageEl.innerHTML='<div class="sprint-tag">本轮冲刺完成！</div><h3 style="margin:4px 0;font:800 22px var(--round)">答对 '+okCnt+' / '+Q.length+' 题</h3><div style="font-size:14px;color:var(--ink2)">所有错题已自动同步到「${3 + (hasCoding ? 1 : 0) + (hasGraded ? 1 : 0)}. 考前安检与薄弱闭环」。</div>';
      chEl.innerHTML="";fbEl.classList.remove("on");
      fillEl.style.width="100%";barEl.classList.remove("is-hot");
      document.getElementById("sp-start").textContent="↻ 再来一轮";
      return;
    }
    var item=Q[qIdx];
    locked=false;
    document.getElementById("sp-idx").textContent=(qIdx+1)+" / "+Q.length;
    stageEl.innerHTML='<div class="sprint-tag">'+(item.promptHtml || ('识别第一招 · '+item.sec+' 考点'))+'</div>'+item.html;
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
      fbEl.innerHTML="<b>✓ 判型正确！</b> "+item.expHtml+' <button type="button" class="lab-btn is-accent" id="sp-next" style="margin-left:10px;padding:4px 12px">下一题 →</button>';
    }else{
      streak=0;
      addWeak(item, timedOut?"${sprintSec} 秒超时未判出":"判型选错");
      fbEl.innerHTML="<b>"+(timedOut?window.__labIcon("clock")+" 超时了！":"✕ 判型偏差！")+"</b> 正解：<b>"+item.ansHtml+"</b>。"+item.expHtml+' <button type="button" class="lab-btn" id="sp-next" style="margin-left:10px;padding:4px 12px">下一题 →</button>';
    }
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
  syncSprint();
  window.addEventListener("learn:plugins",syncSprint,true);
  window.addEventListener("pageshow",syncSprint);
  window.addEventListener("storage",function(e){
    if(!e.key || e.key==="learn-plugins-v1") syncSprint();
    else if(e.key===weakRecord.key || e.key==="learn.ledger.v1") renderWeak();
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
      if(window.__labToast) window.__labToast("全部考前自检项通过！考场稳赢 ✓");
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
  var CODING=${JSON.stringify(codingMeta).replace(/</g, "\\u003c")};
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
      });
    });
    return save;
  }
  var saveCode=bindDrafts("code",CODING,"data-ced");
  function escTxt(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}

  document.querySelectorAll("[data-ced]").forEach(function(ta){
    ta.addEventListener("keydown",function(e){
      if(e.key==="Tab"){
        e.preventDefault();
        var s=ta.selectionStart, end=ta.selectionEnd;
        ta.value=ta.value.slice(0,s)+"  "+ta.value.slice(end);
        ta.selectionStart=ta.selectionEnd=s+2;
        saveCode(ta,false);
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
    codingPane.addEventListener("click",function(e){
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
  var GRADED=${JSON.stringify(gradedMeta).replace(/</g, "\\u003c")};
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
      if(pad && !window.__learnScratchEnabled()) return;
      var grp=sw.closest("[data-gwork]");
      var card=sw.closest(".grd-card");
      grp.querySelectorAll("[data-wmode]").forEach(function(x){x.classList.toggle("is-on",x===sw);});
      if(window.__labSyncSlider) window.__labSyncSlider(sw);
      card.querySelector("[data-gta]").classList.toggle("is-off",pad);
      var host=card.querySelector("[data-gpad]");
      host.classList.toggle("is-on",pad);
      if(pad) window.__learnMountScratch(host,"exam-"+examId+"-"+grp.dataset.gwork);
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
    window.__learnWatchScratch(function(enabled){
      if(!enabled) gradedPane.querySelectorAll('[data-wmode="pad"].is-on').forEach(function(btn){
        switchWorkMode(btn.closest("[data-gwork]").querySelector('[data-wmode="text"]'));
      });
    });
    if(location.hash==="#p-graded") switchPane("p-graded");
  }
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(examData.title)} · ${esc(course.title)} · Learn</title>
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${CODE_BLOCK_CSS}</style>
${hasGraded ? `<style>${SCRATCHPAD_CSS}</style>` : ""}
<style>${EXAM_ARENA_CSS}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: `${course.title} · 考前冲刺` })}
<div class="ea-wrap">
  <header class="ea-head">
    <div class="ea-crumb">
      <a href="${REL}index.html">学习空间</a><span>/</span>
      <a href="index.html">${esc(course.title)}</a><span>/</span>
      <b>${esc(examData.shortTitle || "考前冲刺")}</b>
    </div>
    <h1>${esc(examData.title)}</h1>
    <p class="ea-sub">${rich(examData.subtitle || "")}</p>
  </header>

  <div class="arena-nav-bar">
    <div class="arena-tabs" id="arena-tabs" data-slide-group data-slide-clip role="tablist" aria-label="考前冲刺阶段">
      <button type="button" class="is-on" data-pane="p-wall" role="tab" aria-selected="true">1. 速览与易混拆雷</button>
      <button type="button" data-pane="p-sprint" role="tab" aria-selected="false">2. 诊断树</button>
      ${hasCoding ? `<button type="button" data-pane="p-coding" role="tab" aria-selected="false">3. 站内写码与批改 (${codingMeta.length})</button>` : ""}
      ${hasGraded ? `<button type="button" data-pane="p-graded" role="tab" aria-selected="false">${hasCoding ? "4" : "3"}. L1–L3 分级盲测 (${gradedMeta.length})</button>` : ""}
      <button type="button" data-pane="p-check" role="tab" aria-selected="false">${3 + (hasCoding ? 1 : 0) + (hasGraded ? 1 : 0)}. 考前安检与薄弱闭环 <span class="arena-badge" id="weak-badge">0</span></button>
    </div>
    <a class="lab-btn is-ghost" href="index.html" style="padding:6px 12px;font-size:12.5px">← 回课程主页</a>
  </div>

  <!-- PANE 1 -->
  <div class="arena-pane is-on" id="p-wall">
    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(examData.wallKicker || "整章一页通览")}</div>
          <h2>${esc(examData.wallTitle || "整章高频公式、考场坑与识别信号墙")}</h2>
        </div>
        <div class="wall-seg" id="wall-seg" data-slide-group data-slide-clip>
          <button type="button" class="is-on" data-wf="all">全部维度</button>
          <button type="button" data-wf="formula">${esc(examData.wallFormulaLabel || "只看核心公式")}</button>
          <button type="button" data-wf="pit">只看高频坑</button>
          <button type="button" data-wf="sig">只看识别信号</button>
        </div>
      </div>
      <div class="wall-grid" id="wall-grid">${wallHtml}</div>
    </section>

    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <div class="lbl" style="margin-bottom:2px">易混题型同屏对照</div>
          <h2>${esc(examData.busterTitle || "最容易在考场看走眼的「三胞胎」同屏拆雷")}</h2>
        </div>
        <div class="wall-seg" id="buster-seg" data-slide-group data-slide-clip>${busterTabs}</div>
      </div>
      <div class="buster-grid" id="buster-grid"></div>
    </section>
  </div>

  <!-- PANE 2 -->
  <div class="arena-pane" id="p-sprint">
    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <div class="lbl" style="margin-bottom:2px">两步交互式诊断树</div>
          <h2>${esc(examData.dtTitle || "卡壳时先走 2 步诊断：我该拿这道积分怎么办？")}</h2>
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
          <p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)">在左侧点选你看到的特征，系统按黄金顺序帮你锁定最优解法与避坑提示。</p>
        </div>
      </div>
    </section>

    <p id="sp-hint" hidden>想练习每题 ${sprintSec} 秒的限时判型？可前往<a href="${REL}settings.html#plugins">设置</a>开启「限时判型」。</p>
    <section class="ar-sec" id="sp-panel" hidden>
      <div class="sprint-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${sprintSec} 秒闪电判型 · 错题自动加入薄弱清单</div>
          <h2 style="margin:0;font-size:20px">${sprintSec} 秒闪电判型冲刺（${sprintCompiled.length} 题混考）</h2>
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
        <div style="font-size:14.5px;color:var(--ink2)">答错或超时的题目会自动写入薄弱闭环与双轨复盘台。</div>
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
          <div class="lbl" style="margin-bottom:2px">闭卷手写代码训练 · 自动本地保存草稿</div>
          <h2>站内写码实战与 Rubric 批改</h2>
        </div>
        <a class="lab-btn is-ghost" href="${REL}settings.html#ai" style="padding:5px 11px;font-size:12px">配置 BYOK 直连判分 →</a>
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
          <div class="lbl" style="margin-bottom:2px">L1 基础 · L2 综合 · L3 拔高 · 错题直入复盘台</div>
          <h2>分级盲测实战训练场</h2>
        </div>
        <span style="font:800 13px var(--sans);color:var(--ink2)" id="grd-count">当前显示 ${gradedMeta.length} / ${gradedMeta.length} 题</span>
      </div>
      <div class="grd-bar">
        <div class="wall-seg" id="grd-lvl-seg" data-slide-group data-slide-clip role="group" aria-label="按难度筛选">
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
          <div class="lbl" style="margin-bottom:2px">来自第 2 步冲刺的自动追踪</div>
          <h2>薄弱题型错题闭环清单</h2>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="lab-btn is-accent" id="go-redrill" hidden>${IC("zap")} 回到第 2 步继续冲刺</button>
          <button type="button" class="lab-btn is-ghost" id="clear-weak">清空已掌握项</button>
        </div>
      </div>
      <div class="weak-list" id="weak-list"></div>
    </section>

    <section class="ar-sec">
      <div class="ar-sec-hd">
        <div>
          <div class="lbl" style="margin-bottom:2px">考前清单 · 本地自动保存</div>
          <h2>进考场前 60 秒自检表</h2>
        </div>
        <div style="font:800 13.5px var(--sans);color:var(--accent)" id="ck-stat">已完成 0 / ${(examData.checks || []).length}</div>
      </div>
      <div class="ck-prog"><i id="ck-bar"></i></div>
      <div class="ck-grid" id="ck-grid">${checksHtml}</div>
    </section>
  </div>
</div>
${siteSearchMount(REL)}
${probesHtml}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${AI_CLIENT_RUNTIME_JS}</script>
${hasGraded ? `<script>${SCRATCHPAD_JS}</script>` : ""}
<script>${examJs}</script>
</body></html>`;
}
