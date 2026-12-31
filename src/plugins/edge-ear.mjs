/* ============================================================
   Learn Plugin · 显性折页纸耳工具栏 + 零挤压贴边便签脚条（L1/L2）
   - 统一右上安全区契约（--ear-safe-r），全站卡片头自动避让「⋯」，桌面/平板/手机 0 重叠
   - 「★ 疑难标记」零流占骑边/眉标位浮出，标星与取消 0px 纵向重排
   - 彻底废除挤压主卡的侧边双列：批注改用卡片底部贴边便签脚条（平滑折展 + 可折叠 + 原位编辑 + Ctrl+Enter 快捷保存）
   - 100% 兼容主站 learn.copyCfg 复制模板（带 file:// 剪贴板兜底弹窗）与 learn.notes.v1 持久化
   ============================================================ */

import { IC } from "../core/icons.mjs";

export const EDGE_EAR_CSS = `
.edge-unit{
  margin-bottom:24px;
}
.edge-unit.has-pop-open{position:relative;z-index:45}
.edge-grid{
  display:flex;
  flex-direction:column;
  gap:0;
}

.ear-host{
  position:relative;
  margin-bottom:0!important;
  transition:border-color var(--dur-mid,240ms),box-shadow var(--dur-mid,240ms);
}
.ear-host.is-starred{border-color:var(--primary)!important}

/* 全站卡片顶栏统一右上安全区契约：废除插件手写白名单，桌面/平板/手机自动避让「⋯」 */
.ear-host.is-quiet-host{--ear-safe-r:38px}
.ear-host.is-quiet-host > :is([data-card-head],.dg-head,.bv-head,.fig-head,.scaf-head,.drill-head,.bo-head,.tr-head,.on-w-head,.cl-hd-top,.lc-head,.on-sec-top,.lbl,h2,h3){
  padding-right:var(--ear-safe-r);
}

/* ★ 疑难标记：零文档流占位，点击标星 0px 纵向重排（有框卡骑顶边；无框节靠「⋯」左侧同行） */
.ear-star-pill{
  position:absolute;left:22px;top:-13px;z-index:4;
  padding:2px 10px;border:2px solid var(--line);border-radius:999px;
  background:var(--primary);color:var(--on-primary,#fff);font:800 11.5px/1.3 var(--sans);
  box-shadow:2px 2px 0 var(--line);
  opacity:0;transform:scale(.68) translateY(5px);pointer-events:none;
  transition:opacity 180ms var(--ease-out),transform var(--dur-spring) var(--ease-bounce);
}
.ear-host.is-starred > .ear-star-pill{opacity:1;transform:scale(1) translateY(0)}
.ear-host.is-quiet-host > .ear-star-pill{
  left:18px;top:-11px;padding:2px 9px;font-size:11px;
  border:0;
  box-shadow:0 2px 7px color-mix(in srgb,var(--primary) 30%,transparent);
}
html[data-style="brutalist"] .ear-host.is-quiet-host > .ear-star-pill{
  border:2px solid var(--line);
  box-shadow:2px 2px 0 var(--line);
}
.on-sec.ear-host.is-quiet-host > .ear-star-pill,
.on-premise-wrap.ear-host.is-quiet-host > .ear-star-pill{
  left:auto;right:36px;top:2px;
  transform:scale(.76) translateX(6px);
}
.on-sec.ear-host.is-quiet-host.is-starred > .ear-star-pill,
.on-premise-wrap.ear-host.is-quiet-host.is-starred > .ear-star-pill{
  opacity:1;transform:scale(1) translateX(0);
}

/* 显性折页纸耳（经典模式）：右缘探出 12px，手机端收至 10px */
.ear-trigger{
  position:absolute;right:-12px;top:22px;z-index:4;
  width:26px;height:60px;padding:0;
  border:2px solid var(--line);border-radius:0 11px 11px 0;
  background:var(--accent);color:var(--on-accent);
  box-shadow:2.5px 2.5px 0 var(--line);
  cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  font:800 11px/1 var(--sans);
  transition:transform var(--dur-spring) var(--ease-spring),background var(--dur-fast),box-shadow var(--dur-fast);
}
.xa-night .ear-trigger{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.ear-trigger:hover{transform:translateX(3px);box-shadow:4px 2.5px 0 var(--line)}
.ear-trigger[aria-expanded="true"]{
  background:var(--primary);border-color:var(--line);color:var(--on-primary,#fff);transform:translateX(2px) scaleY(1.03);
}

/* 开放叙事专用：极轻「⋯」圆点触发器（平时隐身低打扰，悬停/点击顺滑展开） */
.ear-trigger.is-quiet-dot{
  right:12px;top:12px;width:28px;height:28px;border-radius:999px;
  flex-direction:row;gap:0;box-shadow:none;
  border:1px solid transparent;background:transparent;color:var(--ink2);
  font:800 15px/1 var(--sans);letter-spacing:.04em;
  opacity:.36;
  transition:opacity var(--dur-fast) var(--ease-out),background-color var(--dur-fast) var(--ease-out),border-color var(--dur-fast) var(--ease-out),color var(--dur-fast) var(--ease-out),transform var(--dur-spring) var(--ease-spring);
}
.ear-host:hover > .ear-trigger.is-quiet-dot,
.ear-host:focus-within > .ear-trigger.is-quiet-dot,
.ear-trigger.is-quiet-dot:hover,
.ear-trigger.is-quiet-dot[aria-expanded="true"],
.ear-trigger.is-quiet-dot.has-state{opacity:1}
.ear-trigger.is-quiet-dot:hover{
  transform:scale(1.06);background:var(--lab-surface-2);border-color:var(--lab-border-soft);color:var(--ink);box-shadow:none;
}
.ear-trigger.is-quiet-dot[aria-expanded="true"]{
  transform:scale(1.02);background:var(--accent-soft);border-color:var(--accent);color:var(--accent);box-shadow:none;
}
.xa-night .ear-trigger.is-quiet-dot[aria-expanded="true"]{
  background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent);
}
.ear-dot-ind{
  position:absolute;top:3px;right:3px;width:6px;height:6px;border-radius:50%;
  background:var(--primary);opacity:0;transform:scale(.4);pointer-events:none;
  transition:opacity var(--dur-fast),transform var(--dur-spring) var(--ease-bounce);
}
.ear-trigger.is-quiet-dot.has-state .ear-dot-ind{opacity:1;transform:scale(1)}
.on-sec.ear-host > .ear-trigger.is-quiet-dot{top:2px;right:0}
.on-premise-wrap.ear-host{padding-top:30px}
.on-premise-wrap.ear-host > .ear-trigger.is-quiet-dot{top:0;right:2px}
.card.recap .ear-trigger.is-quiet-dot,
.tip .ear-trigger.is-quiet-dot{color:rgba(255,255,255,.78)}
.card.recap .ear-trigger.is-quiet-dot:hover,
.tip .ear-trigger.is-quiet-dot:hover{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.35);color:#fff}
.card.recap .ear-trigger.is-quiet-dot[aria-expanded="true"],
.tip .ear-trigger.is-quiet-dot[aria-expanded="true"]{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.6);color:#fff}

/* ── Apple / Craft 风格锚定轻浮菜单（Anchored Popover：0px 零推挤正文） ── */
.ear-popover{
  position:absolute;top:44px;right:12px;z-index:42;
  min-width:162px;max-width:calc(100vw - 32px);
  padding:5px;border-radius:13px;
  display:flex;flex-direction:column;gap:2px;
  background:var(--lab-surface);
  border:1.5px solid var(--lab-border-soft);
  box-shadow:0 12px 32px rgba(18,16,32,.14),0 2px 6px rgba(18,16,32,.06);
  transform-origin:top right;
  opacity:0;transform:translate3d(0,-6px,0) scale(.94);
  visibility:hidden;pointer-events:none;
  transition:opacity var(--dur-micro,140ms) var(--ease-out),
             transform var(--dur-swap,200ms) var(--ease-apple),
             visibility 0ms linear var(--dur-swap,200ms);
  will-change:transform,opacity;
}
.xa-night .ear-popover{
  background:var(--lab-surface);
  border-color:color-mix(in srgb,var(--ink) 20%,var(--lab-surface));
  box-shadow:0 16px 38px rgba(0,0,0,.52),0 2px 8px rgba(0,0,0,.32);
}
.ear-popover.is-open{
  opacity:1;transform:translate3d(0,0,0) scale(1);
  visibility:visible;pointer-events:auto;
  transition:opacity var(--dur-fast,160ms) var(--ease-out),
             transform var(--dur-swap,200ms) var(--ease-apple),
             visibility 0ms linear 0ms;
}
.on-sec.ear-host > .ear-popover{top:34px;right:0}
.on-premise-wrap.ear-host > .ear-popover{top:32px;right:2px}
.ear-host:not(.is-quiet-host) > .ear-popover{top:18px;right:18px}

.ear-popover .ear-act{
  display:flex;align-items:center;gap:8px;width:100%;
  padding:8px 11px;border:0;border-radius:9px;
  background:transparent;color:var(--ink);opacity:1;
  font:700 13px/1.25 var(--sans);text-align:left;cursor:pointer;
  white-space:nowrap;box-shadow:none;
  transition:background-color var(--dur-micro,140ms) var(--ease-out),
             color var(--dur-micro,140ms) var(--ease-out),
             transform var(--dur-micro,140ms) var(--ease-apple);
}
.ear-popover .ear-act:hover{background:var(--lab-surface-2);color:var(--ink)}
.ear-popover .ear-act:active{transform:scale(.98)}
.ear-popover .ear-act .ear-act-ico{
  width:16px;display:inline-flex;align-items:center;justify-content:center;
  flex:0 0 16px;color:var(--ink2);transition:color var(--dur-micro,140ms),transform var(--dur-fast,160ms) var(--ease-apple);
}
.ear-popover .ear-act:hover .ear-act-ico{color:var(--accent)}
.ear-popover .ear-act.is-on{background:var(--primary-bg);color:var(--primary-ink);font-weight:800}
.ear-popover .ear-act.is-on .ear-act-ico{color:var(--primary);transform:scale(1.12)}
.ear-popover .ear-act.is-on .ear-act-ico svg polygon{fill:currentColor}
.ear-popover .ear-act.is-copied{background:var(--accent-soft);color:var(--accent-deep);font-weight:800}
.xa-night .ear-popover .ear-act.is-copied{background:var(--night-pill-bg,var(--accent-deep));color:var(--on-accent)}
.ear-popover .ear-act.is-copied .ear-act-ico{color:var(--accent);transform:scale(1.12)}
.xa-night .ear-popover .ear-act.is-copied .ear-act-ico{color:var(--on-accent)}
.ear-popover-sep{height:1px;margin:2px 6px;background:var(--lab-border-soft);opacity:.7}

/* ── 零挤压贴边便签脚条（永远保持主卡 100% 栏宽，记时卡底平滑展开，记完柔和可见可折叠可原位编辑） ── */
.m-dock-fold{margin-top:0}
.m-dock-fold.is-open{margin-top:9px}
.m-dock{
  border-radius:14px;
  border:1.5px solid color-mix(in srgb,var(--xa-mark) 28%,var(--lab-border-soft));
  background:color-mix(in srgb,var(--xa-mark) 5.5%,var(--lab-surface));
  padding:10px 14px;
  display:flex;flex-direction:column;gap:0;
  transition:border-color var(--dur-fast),box-shadow var(--dur-fast),background-color var(--dur-fast);
}
.m-dock:not(.has-notes):focus-within,
.m-dock:has(.m-composer:focus-within){
  border-color:var(--accent);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 13%,transparent);
}
.xa-night .m-dock{
  border-color:color-mix(in srgb,var(--xa-mark) 34%,var(--lab-border-soft));
  background:color-mix(in srgb,var(--xa-mark) 8%,var(--lab-surface));
}
.xa-night .m-dock:not(.has-notes):focus-within,
.xa-night .m-dock:has(.m-composer:focus-within){
  border-color:var(--accent);
}
html[data-style="brutalist"] .m-dock{
  border:2px solid var(--line);border-top:3px solid var(--xa-mark);
  box-shadow:2.5px 2.5px 0 var(--line);background:var(--lab-surface);
}
html[data-style="brutalist"] .m-dock:not(.has-notes):focus-within,
html[data-style="brutalist"] .m-dock:has(.m-composer:focus-within){
  border-color:var(--accent);box-shadow:2.5px 2.5px 0 var(--accent);
}
.m-dock-bar{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
}
.m-dock-bar.is-empty{display:none}
.m-dock-toggle{
  display:inline-flex;align-items:center;gap:6px;padding:3px 6px 3px 2px;
  border:0;border-radius:8px;background:transparent;cursor:pointer;
  color:var(--xa-mark);font:800 12px/1.3 var(--sans);letter-spacing:.03em;
  transition:background-color var(--dur-fast),color var(--dur-fast);
}
.m-dock-toggle:hover{background:color-mix(in srgb,var(--xa-mark) 11%,transparent)}
.m-dock-chev{
  display:inline-block;font-size:11px;opacity:.75;
  transition:transform var(--dur-fold,240ms) var(--ease-fold);
}
.m-dock-toggle[aria-expanded="false"] .m-dock-chev{transform:rotate(-90deg)}
.m-dock-add{
  border:1px solid color-mix(in srgb,var(--xa-mark) 32%,var(--lab-border-soft));
  border-radius:999px;background:var(--lab-surface);color:var(--ink2);
  font:700 11.5px/1.2 var(--sans);padding:3px 9px;cursor:pointer;
  transition:border-color var(--dur-fast),color var(--dur-fast),background-color var(--dur-fast);
}
.m-dock-add:hover{border-color:var(--xa-mark);color:var(--xa-mark);background:var(--lab-surface)}

.m-list-fold{margin-top:0}
.m-list-fold.is-open{margin-top:6px}
.m-note-list{display:flex;flex-direction:column;gap:6px}

.m-note{
  position:relative;
  background:color-mix(in srgb,var(--xa-mark) 4%,var(--lab-surface));
  border:1px solid color-mix(in srgb,var(--xa-mark) 24%,var(--lab-border-soft));
  border-radius:10px;padding:8px 11px;
  font-size:13.5px;line-height:1.72;color:var(--ink);
  opacity:1;transform:translateY(0) scale(1);
  transition:opacity 200ms var(--ease-out),transform var(--dur-spring) var(--ease-spring),border-color var(--dur-fast);
}
@starting-style{
  .m-note{opacity:0;transform:translateY(-6px) scale(.98)}
}
.m-note.is-leaving{opacity:0;transform:translateX(14px) scale(.95);pointer-events:none}
.m-note-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.m-note p{
  margin:0;flex:1 1 auto;min-width:0;color:var(--ink);
  white-space:pre-wrap;word-break:break-word;cursor:text;
}
.m-note-acts{
  display:inline-flex;align-items:center;gap:2px;flex:0 0 auto;
  opacity:.55;transition:opacity var(--dur-fast);
}
.m-note:hover .m-note-acts,
.m-note:focus-within .m-note-acts{opacity:1}
.m-act-btn{
  border:0;background:transparent;color:var(--ink2);cursor:pointer;
  font:700 11.5px/1.2 var(--sans);padding:3px 6px;border-radius:6px;
  transition:background-color var(--dur-fast),color var(--dur-fast);
}
.m-act-btn:hover{background:var(--lab-surface-2);color:var(--ink)}
.m-act-btn.is-del:hover{color:var(--xa-mark);background:var(--primary-bg)}

.m-note:focus-within{
  border-color:var(--accent);
  box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 14%,transparent);
}
.m-edit-form{display:flex;flex-direction:column;gap:6px}
.m-edit-form textarea{
  width:100%;min-height:48px;resize:vertical;padding:0;
  border:0;border-radius:0;
  background:transparent;color:var(--ink);font:13.5px/1.68 var(--sans);
}
.m-edit-form textarea:focus{outline:none}
.m-edit-foot{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  padding-top:6px;border-top:1px solid color-mix(in srgb,var(--lab-border-soft) 65%,transparent);
}

.m-composer-fold{margin-top:0}
.m-dock.has-notes .m-composer-fold.is-open{margin-top:8px}
.m-composer{
  display:flex;flex-direction:column;gap:8px;
  background:transparent;border:0;border-radius:0;padding:0;
}
.m-dock.has-notes .m-composer{
  padding-top:9px;
  border-top:1px dashed color-mix(in srgb,var(--xa-mark) 26%,var(--lab-border-soft));
}
.m-composer textarea{
  width:100%;min-height:58px;resize:vertical;padding:2px 0 4px;
  border:0;border-radius:0;
  background:transparent;color:var(--ink);font:13.5px/1.68 var(--sans);
}
.m-composer textarea::placeholder{color:var(--ink2);opacity:1}
.m-composer textarea:focus{outline:none}
.m-composer-foot{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  padding-top:6px;border-top:1px solid color-mix(in srgb,var(--lab-border-soft) 55%,transparent);
}
.m-composer-hint{font:600 11.5px/1.2 var(--sans);color:var(--ink2);opacity:.78}
.m-composer-btns{display:flex;justify-content:flex-end;gap:8px}

/* 剪贴板降级弹窗（离线 file:// 兜底） */
.copybox-bd{
  position:fixed;inset:0;z-index:209;background:rgba(18,16,26,.46);
  -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);
  display:grid;place-items:center;padding:16px;touch-action:none;-webkit-touch-callout:none;
  animation:lab-bd-in 240ms var(--ease-out) both;
}
.copybox{
  width:min(540px,92vw);max-height:86vh;overflow:auto;overscroll-behavior:contain;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px;
  animation:lab-dlg-in 280ms var(--ease-fold) both;
}
.copybox p{margin:0 0 10px;font-size:14px;line-height:1.75;color:var(--ink2)}
.copybox textarea{
  width:100%;border:2px solid var(--lab-border-soft);border-radius:var(--r-sm);
  padding:10px 12px;font:13px/1.65 ui-monospace,Menlo,Consolas,monospace;
  color:var(--ink);background:var(--lab-surface-2);resize:vertical;
}

@media (max-width:860px){
  .ear-trigger:not(.is-quiet-dot){right:-10px;width:24px;height:52px;font-size:11px;box-shadow:2px 2px 0 var(--line)}
  .ear-trigger.is-quiet-dot{opacity:.66}
  .m-note-acts{opacity:1}
}
@media (max-width:680px){
  .ear-host.is-quiet-host{--ear-safe-r:34px}
  .ear-trigger.is-quiet-dot{right:10px;top:10px;width:26px;height:26px;font-size:14px}
  .ear-popover{top:40px;right:10px}
  .ear-host.is-quiet-host:not(.on-sec):not(.on-premise-wrap) > .ear-star-pill{left:14px;top:-9px;font-size:11px;padding:2px 8px}
  .on-sec.ear-host.is-quiet-host > .ear-star-pill,
  .on-premise-wrap.ear-host.is-quiet-host > .ear-star-pill{right:34px;top:1px;font-size:11px;padding:2px 7px}
  .m-composer-hint{display:none}
}
@media print{
  .ear-host.is-quiet-host{--ear-safe-r:0px!important}
  .ear-trigger,.ear-popover,.m-dock-add,.m-dock-chev,.m-composer-fold,.m-note-acts{display:none!important}
  .m-dock{margin-top:8px;break-inside:avoid}
}
`;

/** 将任意卡片 HTML 包裹为带显性折页纸耳（或开放叙事极轻圆点触发器）与零挤压贴边便签脚条的单元 */
export function wrapWithEdgeEar(cardHtml, idx, stageAttr = "", opts = {}) {
  const quiet = !!(opts && opts.quiet);
  const triggerHtml = quiet
    ? `<button type="button" class="ear-trigger is-quiet-dot" aria-expanded="false" aria-label="本节工具（复制给 AI / 记批注 / 标疑难）"><span aria-hidden="true">⋯</span><i class="ear-dot-ind" aria-hidden="true"></i></button>`
    : `<button type="button" class="ear-trigger" aria-expanded="false" aria-label="展开卡片工具栏">
        <span>工</span><span>具</span>
      </button>`;

  const toolbar = `<span class="ear-star-pill" aria-hidden="true">★ 疑难标记</span>
      ${triggerHtml}
      <div class="ear-popover" role="menu" aria-label="本块工具">
        <button type="button" class="ear-act" role="menuitem" data-ear-act="copy"><span class="ear-act-ico">${IC("clipboard")}</span><span class="ear-act-lbl">复制给 AI</span></button>
        <button type="button" class="ear-act" role="menuitem" data-ear-act="note"><span class="ear-act-ico">${IC("pen")}</span><span class="ear-act-lbl">记卡片批注</span></button>
        <div class="ear-popover-sep" role="separator"></div>
        <button type="button" class="ear-act" role="menuitem" data-ear-act="star"><span class="ear-act-ico">${IC("star")}</span><span class="ear-act-lbl">标为疑难</span></button>
      </div>`;

  const hostCls = quiet ? "ear-host is-quiet-host" : "ear-host";
  const patched = cardHtml.replace(
    /^\s*<(section|div)\s+class="([^"]*)"([^>]*)>/,
    `<$1 class="$2 ${hostCls}"$3>${toolbar}`
  );

  return `<div class="edge-unit" data-idx="${idx}"${stageAttr}>
  <div class="edge-grid">
    ${patched}
    <div class="smooth-fold m-dock-fold" data-m-dock-fold>
      <div class="smooth-fold-in">
        <aside class="m-dock" data-m-dock aria-label="我的批注">
          <div class="m-dock-bar is-empty" data-m-dock-bar>
            <button type="button" class="m-dock-toggle" data-m-toggle aria-expanded="true">
              <span aria-hidden="true">✎</span>
              <span data-m-count>我的批注</span>
              <span class="m-dock-chev" aria-hidden="true">▾</span>
            </button>
            <button type="button" class="m-dock-add" data-m-add>+ 记一条</button>
          </div>
          <div class="smooth-fold is-open m-list-fold" data-m-list-fold>
            <div class="smooth-fold-in">
              <div class="m-note-list"></div>
            </div>
          </div>
          <div class="smooth-fold m-composer-fold" data-m-comp-fold>
            <div class="smooth-fold-in">
              <form class="m-composer">
                <textarea placeholder="写下你的理解、口诀或卡壳点…（Ctrl+Enter 快捷保存）"></textarea>
                <div class="m-composer-foot">
                  <span class="m-composer-hint">Ctrl + Enter 保存 · Esc 取消</span>
                  <div class="m-composer-btns">
                    <button type="button" class="lab-btn is-ghost m-cancel" style="padding:5px 10px">取消</button>
                    <button type="submit" class="lab-btn is-accent" style="padding:5px 12px">保存批注</button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</div>`;
}

export const EDGE_EAR_JS = `
(function(){
  var COPY=window.__LEARN_COPY||[];
  var META=window.__LEARN_META||{};
  var LESSON_ID=META.lessonId||location.pathname;
  var store=window.LearnStore;

  function composeCopy(idx){
    var cfg=window.LearnStore ? window.LearnStore.getCopyCfg() : {includeHead:true,intro:"",footer:"我的问题"};
    var parts=[];
    if(cfg.includeHead && META.head) parts.push(META.head);
    if(cfg.intro){parts.push("");parts.push(cfg.intro);}
    if(parts.length) parts.push("");
    parts.push(COPY[idx]||"");
    if(cfg.footer){parts.push("");parts.push(cfg.footer);}
    return parts.join("\\n");
  }

  function fallbackCopyBox(text){
    var old=document.querySelector(".copybox-bd");
    if(old){old.remove();if(window.__labLockScroll) window.__labLockScroll(false);}
    var bd=document.createElement("div");
    bd.className="copybox-bd";
    var d=document.createElement("div");
    d.className="copybox";
    var hd=document.createElement("div");
    hd.style.cssText="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:10px";
    var msg=document.createElement("p");
    msg.style.margin="0";
    msg.textContent="浏览器限制了自动写入剪贴板，已为你全选，按 Ctrl+C 复制即可。";
    var btn=document.createElement("button");
    btn.type="button";btn.className="ui-close-btn";btn.setAttribute("aria-label","关闭复制弹窗");
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>';
    var closeBox=function(){bd.remove();if(window.__labLockScroll) window.__labLockScroll(false);};
    btn.onclick=closeBox;
    bd.addEventListener("click",function(e){if(e.target===bd) closeBox();});
    bd.addEventListener("touchmove",function(e){if(e.target===bd) e.preventDefault();},{passive:false});
    hd.appendChild(msg);hd.appendChild(btn);
    var ta=document.createElement("textarea");
    ta.value=text;ta.rows=9;
    d.appendChild(hd);d.appendChild(ta);
    bd.appendChild(d);
    document.body.appendChild(bd);
    if(window.__labLockScroll) window.__labLockScroll(true);
    ta.focus();ta.select();
  }

  function copyText(text, okMsg){
    if(!text) return;
    var toast=window.__learnToast||function(){};
    if(navigator.clipboard && window.isSecureContext){
      navigator.clipboard.writeText(text).then(function(){toast(okMsg);}).catch(function(){legacyCopy(text,okMsg);});
      return;
    }
    legacyCopy(text,okMsg);
  }
  function legacyCopy(text, okMsg){
    var ta=document.createElement("textarea");
    ta.value=text;
    ta.style.cssText="position:fixed;top:-9999px;left:0;opacity:0";
    document.body.appendChild(ta);
    ta.focus();ta.select();
    var ok=false;
    try{ok=document.execCommand("copy");}catch(e){}
    ta.remove();
    if(ok){if(window.__learnToast) window.__learnToast(okMsg);}
    else fallbackCopyBox(text);
  }

  var lessonStore=store.getNotesMap()[LESSON_ID]||{};
  var units=new Map();
  var archive=document.createElement("details");
  archive.className="ear-archive";
  function renderArchive(){
    if(!lessonStore.$legacy){archive.remove();return;}
    var heading=document.createElement("summary");
    heading.textContent="旧版批注（已合并或拆分的内容）";
    archive.replaceChildren(heading);
    Object.entries(lessonStore.$legacy).forEach(function(pair){
      var row=document.createElement("p"),rec=pair[1];
      row.textContent="原第 "+(Number(pair[0])+1)+" 块"+(rec.starred?" ★ ":" ")+rec.notes.join(" · ");
      archive.append(row);
    });
    if(!archive.isConnected) document.getElementById("lesson-blocks")?.after(archive);
  }
  function syncLesson(next){
    var previous=lessonStore;
    lessonStore=next;
    if(JSON.stringify(previous.$legacy)!==JSON.stringify(next.$legacy)) renderArchive();
    units.forEach(function(render,idx){
      if(JSON.stringify(previous[idx])!==JSON.stringify(next[idx])) render();
    });
  }
  renderArchive();
  window.addEventListener("storage",function(e){
    if(!e.key || e.key===store.KEYS.notes) syncLesson(store.getNotesMap()[LESSON_ID]||{});
  });
  window.addEventListener("pageshow",function(e){
    if(e.persisted) syncLesson(store.getNotesMap()[LESSON_ID]||{});
  });

  var activePopover=null;
  function closeActivePopover(){
    if(!activePopover) return;
    activePopover.pop.classList.remove("is-open");
    activePopover.ear.setAttribute("aria-expanded","false");
    if(activePopover.unit) activePopover.unit.classList.remove("has-pop-open");
    activePopover=null;
  }
  document.addEventListener("pointerdown",function(e){
    if(!activePopover) return;
    if(activePopover.pop.contains(e.target) || activePopover.ear.contains(e.target)) return;
    closeActivePopover();
  });
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape" && activePopover){
      var refEar=activePopover.ear;
      closeActivePopover();
      try{refEar.focus({preventScroll:true});}catch(err){}
    }
  });

  function escHtml(s){
    return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }

  document.querySelectorAll(".edge-unit").forEach(function(unit){
    var idx=unit.getAttribute("data-idx");
    var card=unit.querySelector(".ear-host");
    var ear=unit.querySelector(".ear-trigger");
    var popover=unit.querySelector(".ear-popover");
    var dockFold=unit.querySelector("[data-m-dock-fold]");
    var dock=unit.querySelector("[data-m-dock]");
    var dockBar=unit.querySelector("[data-m-dock-bar]");
    var countEl=unit.querySelector("[data-m-count]");
    var toggleBtn=unit.querySelector("[data-m-toggle]");
    var addBtn=unit.querySelector("[data-m-add]");
    var listFold=unit.querySelector("[data-m-list-fold]");
    var listEl=unit.querySelector(".m-note-list");
    var compFold=unit.querySelector("[data-m-comp-fold]");
    var form=unit.querySelector(".m-composer");
    var ta=form && form.querySelector("textarea");
    var starBtn=unit.querySelector('[data-ear-act="star"]');
    if(!card || !ear || !popover) return;

    async function update(edit){
      var latest;
      try{
        latest=await store.withNotesLock(function(){return store.updateLessonNote(LESSON_ID,idx,edit);});
      }catch(err){
        window.__learnToast?.("批注未保存，请检查存储权限","error");
        return false;
      }
      if(!latest) return false;
      syncLesson(latest);
      return latest[idx];
    }
    function syncDockState(){
      var rec=lessonStore[idx];
      var count=(rec && Array.isArray(rec.notes))?rec.notes.length:0;
      var editing=!!listEl?.querySelector(".m-edit-form");
      var hasNotes=count>0 || editing;
      var openComp=!!(compFold && compFold.classList.contains("is-open"));
      var collapsed=!editing && !!(rec && rec.collapsed);
      unit.classList.toggle("has-margin",!!(hasNotes || openComp));
      if(dockFold) dockFold.classList.toggle("is-open",!!(hasNotes || openComp));
      if(dock) dock.classList.toggle("has-notes",hasNotes);
      if(dockBar) dockBar.classList.toggle("is-empty",!hasNotes);
      if(countEl) countEl.textContent=count>1?("我的批注 · "+count+" 条"):"我的批注";
      if(toggleBtn) toggleBtn.setAttribute("aria-expanded",collapsed?"false":"true");
      if(listFold) listFold.classList.toggle("is-open",hasNotes && !collapsed);
      if(ear) ear.classList.toggle("has-state",!!((rec && rec.starred) || hasNotes));
    }
    function startInlineEdit(noteEl, ni){
      var orig=noteEl.querySelector("p").textContent;
      var editForm=document.createElement("form");
      editForm.className="m-edit-form";
      editForm.innerHTML=
        '<textarea></textarea>'+
        '<div class="m-edit-foot">'+
          '<span class="m-composer-hint">Ctrl + Enter 保存 · Esc 取消</span>'+
          '<div class="m-composer-btns">'+
            '<button type="button" class="lab-btn is-ghost m-edit-cancel" style="padding:4px 9px;font-size:12px">取消</button>'+
            '<button type="submit" class="lab-btn is-accent" style="padding:4px 11px;font-size:12px">保存修改</button>'+
          '</div>'+
        '</div>';
      var eta=editForm.querySelector("textarea");
      eta.value=orig;
      var applyEdit=async function(){
        if(eta.readOnly) return;
        var next=eta.value.trim();
        if(!next){renderUnit(noteEl);return;}
        var conflict=false;
        eta.readOnly=true;
        if(!await update(function(rec){
          // A remote edit or deletion can change what this index refers to.
          if(rec.notes[ni]===orig) rec.notes[ni]=next;
          else {conflict=true;rec.notes.push(next);}
        })){eta.readOnly=false;return;}
        renderUnit(noteEl);
        if(window.__learnToast) window.__learnToast(conflict?"原批注已变更，修改已另存为新批注":"批注已更新");
      };
      editForm.addEventListener("submit",function(e){e.preventDefault();applyEdit();});
      editForm.querySelector(".m-edit-cancel").addEventListener("click",function(){renderUnit(noteEl);});
      eta.addEventListener("keydown",function(e){
        if((e.ctrlKey || e.metaKey) && e.key==="Enter"){e.preventDefault();applyEdit();}
        else if(e.key==="Escape"){e.preventDefault();renderUnit(noteEl);}
      });
      if(window.__labSwap){
        window.__labSwap(noteEl,function(){noteEl.innerHTML="";noteEl.appendChild(editForm);},{height:true,dy:0});
      }else{
        noteEl.innerHTML="";noteEl.appendChild(editForm);
      }
      if(window.__labFocusSmooth){
        window.__labFocusSmooth(eta, {container:noteEl, caretEnd:true, duration:360});
      }else{
        try{eta.focus({preventScroll:true});}catch(err){}
        try{eta.setSelectionRange(eta.value.length,eta.value.length);}catch(err){}
      }
    }
    function createNoteNode(txt, ni){
      var div=document.createElement("div");
      div.className="m-note";
      div.setAttribute("data-note-idx",ni);
      div.innerHTML=
        '<div class="m-note-row">'+
          '<p title="双击可快速编辑">'+escHtml(txt)+'</p>'+
          '<div class="m-note-acts">'+
            '<button type="button" class="m-act-btn" data-edit="'+ni+'" aria-label="编辑批注">编辑</button>'+
            '<button type="button" class="m-act-btn is-del" data-del="'+ni+'" aria-label="删除批注">×</button>'+
          '</div>'+
        '</div>';
      return div;
    }
    function renderUnit(finished){
      var rec=lessonStore[idx]||{starred:false,notes:[]};
      card.classList.toggle("is-starred",!!rec.starred);
      if(starBtn){
        starBtn.classList.toggle("is-on",!!rec.starred);
        var lbl=starBtn.querySelector(".ear-act-lbl");
        if(lbl) lbl.textContent=rec.starred?"已标疑难":"标为疑难";
      }
      if(listEl){
        // Patch rows in place. Never detach an active textarea on storage events.
        var rows=new Map();
        Array.from(listEl.children).forEach(function(row){
          var i=Number(row.dataset.noteIdx);
          if(row!==finished && row.querySelector(".m-edit-form")) rows.set(i,row);
          else if(i>=rec.notes.length) row.remove();
          else {
            if(row===finished || row.querySelector("p")?.textContent!==rec.notes[i]){
              var next=createNoteNode(rec.notes[i],i);
              row.replaceWith(next);
              row=next;
            }
            rows.set(i,row);
          }
        });
        rec.notes.forEach(function(t,i){
          if(!rows.has(i)) listEl.insertBefore(createNoteNode(t,i),listEl.children[i]||null);
        });
      }
      syncDockState();
    }
    function openComposer(){
      if(lessonStore[idx]?.collapsed) update(function(rec){rec.collapsed=false;});
      if(compFold) compFold.classList.add("is-open");
      syncDockState();
      if(ta){
        if(window.__labFocusSmooth){
          window.__labFocusSmooth(ta, {container:dockFold||dock, duration:420, extraBottom:16});
        }else{
          try{ta.focus({preventScroll:true});}catch(err){}
        }
      }
    }
    function closeComposer(){
      if(compFold) compFold.classList.remove("is-open");
      syncDockState();
    }

    ear.addEventListener("click",function(e){
      e.stopPropagation();
      var wasOpen=popover.classList.contains("is-open");
      closeActivePopover();
      if(!wasOpen){
        popover.classList.add("is-open");
        ear.setAttribute("aria-expanded","true");
        unit.classList.add("has-pop-open");
        activePopover={pop:popover,ear:ear,unit:unit};
      }
    });

    var copyBtn=unit.querySelector('[data-ear-act="copy"]');
    if(copyBtn){
      var copyResetT=0;
      var origIcoHtml=(copyBtn.querySelector(".ear-act-ico")||{}).innerHTML||"";
      copyBtn.addEventListener("click",function(){
        copyText(composeCopy(Number(idx)),"已复制本卡给 AI（含你的模板设置）");
        copyBtn.classList.add("is-copied");
        var ico=copyBtn.querySelector(".ear-act-ico");
        var lbl=copyBtn.querySelector(".ear-act-lbl");
        if(ico) ico.textContent="✓";
        if(lbl) lbl.textContent="已复制";
        clearTimeout(copyResetT);
        copyResetT=setTimeout(function(){
          if(activePopover && activePopover.pop===popover) closeActivePopover();
          setTimeout(function(){
            copyBtn.classList.remove("is-copied");
            if(ico) ico.innerHTML=origIcoHtml;
            if(lbl) lbl.textContent="复制给 AI";
          },180);
        },620);
      });
    }

    var noteBtn=unit.querySelector('[data-ear-act="note"]');
    if(noteBtn && compFold && ta){
      noteBtn.addEventListener("click",function(){
        closeActivePopover();
        openComposer();
      });
    }
    if(addBtn){
      addBtn.addEventListener("click",function(){openComposer();});
    }
    if(toggleBtn){
      toggleBtn.addEventListener("click",function(){
        update(function(rec){rec.collapsed=!rec.collapsed;});
      });
    }

    if(starBtn){
      starBtn.addEventListener("click",async function(){
        var rec=await update(function(latest){latest.starred=!latest.starred;});
        if(!rec) return;
        window.dispatchEvent(new CustomEvent("learn:notes",{detail:{lessonId:LESSON_ID}}));
        var r=starBtn.getBoundingClientRect();
        if(rec.starred && window.__labBurst) window.__labBurst(r.left+r.width/2,r.top+r.height/2);
        if(window.__learnToast) window.__learnToast(rec.starred?"已标为疑难重点":"已取消疑难标记");
      });
    }

    if(form && compFold && ta){
      var submitNote=async function(){
        var v=ta.value.trim();
        if(!v || ta.readOnly) return;
        ta.readOnly=true;
        var saved=await update(function(rec){rec.notes.push(v);rec.collapsed=false;});
        ta.readOnly=false;
        if(!saved) return;
        ta.value="";
        closeComposer();
        if(window.__learnToast) window.__learnToast("批注已贴到卡片下方");
      };
      form.querySelector(".m-cancel").addEventListener("click",function(){closeComposer();});
      form.addEventListener("submit",function(e){e.preventDefault();submitNote();});
      ta.addEventListener("keydown",function(e){
        if((e.ctrlKey || e.metaKey) && e.key==="Enter"){e.preventDefault();submitNote();}
        else if(e.key==="Escape"){e.preventDefault();closeComposer();}
      });
    }

    if(listEl){
      listEl.addEventListener("click",function(e){
        var eb=e.target.closest&&e.target.closest("[data-edit]");
        if(eb){
          var editNoteEl=eb.closest(".m-note");
          startInlineEdit(editNoteEl,Number(eb.getAttribute("data-edit")));
          return;
        }
        var d=e.target.closest&&e.target.closest("[data-del]");
        if(!d) return;
        var noteEl=d.closest(".m-note");
        var ni=Number(d.getAttribute("data-del"));
        var original=noteEl.querySelector("p").textContent;
        noteEl.classList.add("is-leaving");
        // 退场动画不占用锁。提交删除时再核对原文，保留期间导入的批注。
        setTimeout(async function(){
          if(!await update(function(rec){
            if(rec.notes[ni]!==original) return false;
            rec.notes.splice(ni,1);
          })) syncLesson(store.getNotesMap()[LESSON_ID]||{});
          noteEl.classList.remove("is-leaving");
        },200);
      });
      listEl.addEventListener("dblclick",function(e){
        var p=e.target.closest&&e.target.closest(".m-note p");
        if(!p) return;
        var noteEl=p.closest(".m-note");
        startInlineEdit(noteEl,Number(noteEl.getAttribute("data-note-idx")));
      });
    }

    units.set(idx,renderUnit);
    renderUnit();
  });
})();
`;
