import { observatory } from "./observatory.mjs";
import { createLayoutEngine } from "./graph-layout.mjs";

/* Learn · 技能树。页面同时注入 PAN_ZOOM_CSS / PAN_ZOOM_JS。
   世界层用百分比定位，文字与控件按 --pz-ss 超采样。相机移动不重绘拓扑。 */
export const SKILL_MAP_CSS = `
.sm-map{
  --sm-paper:color-mix(in srgb,var(--lab-surface) 91%,transparent);
  --sm-hair:color-mix(in srgb,var(--ink) 16%,transparent);
  --sm-edge:1.5px solid var(--sm-hair);
  --sm-shadow:0 6px 18px color-mix(in srgb,var(--ink) 8%,transparent);
  --sm-action:var(--night-pill-bg,var(--accent));
  --sm-star:var(--astro-gold,var(--accent));
  --sm-radius:16px;--sm-pill:999px;
  --sm-ease:var(--ease-apple,cubic-bezier(.22,1,.36,1));
  position:relative;isolation:isolate;display:flex;flex-direction:column;
  height:var(--skill-map-height,clamp(380px,72vh,880px));height:var(--skill-map-height,clamp(380px,72svh,880px));
  min-width:0;overflow:hidden;background:var(--lab-surface-2);color:var(--ink);
  border:var(--sm-edge);border-radius:var(--sm-radius);font:500 14px/1.45 var(--sans);
}
.sm-map *,.sm-map *::before,.sm-map *::after{box-sizing:border-box}
.sm-map button{
  appearance:none;margin:0;padding:0;cursor:pointer;border:0;color:inherit;
  background:transparent;font:inherit;text-align:inherit;-webkit-tap-highlight-color:transparent;
}
.sm-map :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.sm-map .sm-icon{width:1.22em;height:1.22em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sm-hud,.sm-actions,.sm-filters,.sm-hud button,.sm-row,.sm-meta,.sm-blocks,.sm-switch{display:flex;align-items:center}
.sm-hud,.sm-mini,.sm-preview{
  background:var(--sm-paper);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);
  box-shadow:var(--sm-shadow);z-index:3;
}
.sm-hud{justify-content:space-between;gap:2px 8px;flex-wrap:wrap;padding:6px 10px;border-bottom:var(--sm-edge);font-size:13px;font-weight:700}
.sm-filters,.sm-actions{gap:3px}
.sm-actions{margin-left:auto}
.sm-tools,.sm-modes{display:flex;align-items:center;gap:2px}
.sm-modes{border-radius:var(--sm-pill);padding:5px;background:var(--lab-surface-2);--thumb-r:var(--sm-pill);--thumb-bg:var(--sm-action)}
.sm-modes button{min-height:30px}
.sm-modes .is-on,.sm-map .sm-arrange[aria-pressed="true"]{background:var(--sm-action);color:var(--on-accent)}
.sm-map [hidden]{display:none!important}
.sm-search{position:absolute;z-index:5;top:8px;right:8px;width:min(320px,calc(100% - 16px));max-height:calc(100% - 16px);
  overflow:auto;padding:10px;border-radius:var(--sm-radius);border:var(--sm-edge);background:var(--lab-surface);box-shadow:var(--sm-shadow)}
.sm-search input,.sm-memo{width:100%;background:var(--lab-surface-2);color:inherit;border:var(--sm-edge);
  border-radius:10px;padding:8px 10px;font:500 16px/1.4 var(--sans);resize:none}
.sm-map .sm-result{width:100%;display:flex;gap:12px;align-items:center;min-height:40px;padding:6px 10px;border-radius:8px}
.sm-result:is(:hover,:focus-visible){background:var(--accent-soft)}
.sm-row .sm-save{color:var(--accent);font-size:13px;padding:6px}
.sm-memo{font-size:14px}
.sm-search .sm-row{margin-bottom:6px}
.sm-hud button,.sm-map .sm-close,.sm-map .sm-fold{
  min-width:36px;min-height:36px;padding:0 10px;justify-content:center;gap:6px;
  border-radius:var(--sm-pill);white-space:nowrap;transition:background-color 160ms var(--sm-ease),color 160ms;
}
.sm-hud button:hover,.sm-map .sm-close:hover,.sm-map .sm-fold:hover,.sm-map .sm-link:hover{background:var(--lab-surface-3)}
.sm-filters [aria-pressed="true"],.sm-map .sm-open{background:var(--sm-action);color:var(--on-accent)}
.sm-switch{width:28px;height:17px;border-radius:var(--sm-pill);background:var(--ink2);padding:3px}
.sm-switch::before{content:"";width:11px;height:11px;border-radius:inherit;background:var(--lab-surface);transition:transform 180ms var(--sm-ease)}
[aria-checked="true"] .sm-switch{background:var(--accent)}
[aria-checked="true"] .sm-switch::before{background:var(--on-accent);transform:translateX(11px)}
.sm-scale{contain:layout size;width:5ch;height:1em;white-space:nowrap;text-align:center;font:700 12px/1 var(--round);font-variant-numeric:tabular-nums}
.sm-frame{position:relative;display:flex;flex:1;min-height:0;overflow:hidden}
.sm-enter .sm-frame{perspective:950px}
.sm-map .sm-stage{min-height:0;overflow:clip;background:transparent;outline-offset:-4px}
.sm-sky,.sm-dots{position:absolute;inset:0;pointer-events:none}
.sm-dots{overflow:hidden}
/* 每层多铺一格并留出临时缩至 80% 的余量，平移在周期内回卷。 */
.sm-dots > span{
  position:absolute;inset:0 calc(-25% - 41px) calc(-25% - 41px) 0;transform-origin:0 0;
  background-image:radial-gradient(circle,var(--sm-hair) .9px,transparent 1.15px);
}
.sm-dots > span + span{
  inset:0 calc(-25% - 161px) calc(-25% - 161px) 0;
  background-image:radial-gradient(circle,color-mix(in srgb,var(--accent) 32%,transparent) 1.3px,transparent 1.6px);
}
.sm-stage.is-interacting .sm-dots > span{will-change:transform}
/* 领地与节点共用逻辑坐标，连线路径独立为一个 SVG 图层。 */
.sm-world{font-size:calc(16px * var(--pz-ss,1));line-height:1.25}
.sm-world.pz-large{
  --sm-edge:calc(1.5px * var(--pz-ss)) solid var(--sm-hair);
  --sm-shadow:0 .375em 1.125em color-mix(in srgb,var(--ink) 8%,transparent);
}
.sm-world.pz-large :is(.sm-group,.sm-bridge-badge,.sm-exam){border-width:calc(1px * var(--pz-ss))}
html[data-style="brutalist"] .sm-world.pz-large{
  --sm-edge:calc(2px * var(--pz-ss)) solid var(--line);--sm-shadow:.19em .19em 0 var(--line);
}
.sm-group,.sm-map .sm-node,.sm-label,.sm-wires{position:absolute}
.sm-group,.sm-branch{
  --tone:var(--accent);border:1px solid color-mix(in srgb,var(--tone) 20%,transparent);border-radius:1.5em;
  background:linear-gradient(160deg,color-mix(in srgb,var(--tone) 8%,transparent),transparent),
    color-mix(in srgb,var(--lab-surface) 36%,transparent);
}
.sm-watermark{
  position:absolute;right:.22em;top:.12em;color:var(--tone);font:900 3.13em/1 var(--round);pointer-events:none;
  opacity:calc(var(--sm-watermark,.13) + .55 * var(--sm-overview-t));
}
.xa-night .sm-watermark{--sm-watermark:.17}
.sm-branch{position:absolute;pointer-events:none;border:0;background:radial-gradient(ellipse closest-side,
  color-mix(in srgb,var(--tone) 16%,transparent),transparent)}
.sm-branch-name{position:absolute;color:var(--tone);font-size:.87em;font-weight:800;letter-spacing:.08em;white-space:nowrap}
.sm-group .sm-head{
  position:relative;display:flex;align-items:center;gap:.52em;width:100%;padding:1.15em .4em 1.15em 1.15em;
  z-index:1;border-radius:inherit;font-weight:750;font-size:1.07em;
}
.sm-head:hover{color:var(--tone)}
/* 同一语义按钮，概览只让可见章号接收点击，空白仍可平移。 */
.sm-overview .sm-head{pointer-events:none}
.sm-overview .sm-watermark{pointer-events:auto}
.sm-cut{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sm-count{flex:none;color:var(--tone);font:700 .8em var(--round);font-variant-numeric:tabular-nums}
.sm-sub{color:var(--ink2);font-size:.78em;font-weight:500}
.sm-ring{
  position:relative;flex:none;width:1.1em;height:1.1em;border-radius:50%;
  background:conic-gradient(var(--tone) var(--done),var(--lab-border-soft) 0);
}
.sm-ring::after{content:"";position:absolute;inset:19%;background:var(--lab-surface);border-radius:inherit}
.sm-wires{inset:0;pointer-events:none;overflow:visible;fill:none}
.sm-wire,.sm-label,.sm-map .sm-node{transition:opacity 185ms var(--sm-ease)}
.sm-wire{stroke:var(--ink2);stroke-width:2.2;stroke-linecap:round;opacity:.60}
.sm-wire[data-type="cross"]{opacity:.2;stroke:var(--syn-kw);stroke-dasharray:7 6}
.sm-wire[data-type="lab"]{opacity:.2;stroke:var(--syn-fn);stroke-dasharray:1 6;stroke-width:2.6}
.sm-wire.sm-lit,.sm-wire.sm-hot{stroke:var(--accent);opacity:1}
.sm-wire.sm-hot{stroke-width:3}
.sm-flow{opacity:0;stroke:var(--accent);stroke-width:5;stroke-dasharray:3 29}
.sm-lit:not([data-spotlight]) .sm-flow,.sm-hot .sm-flow{opacity:.3;animation:sm-current 2.5s linear infinite}
.sm-hot .sm-flow{opacity:.72;animation-duration:1.3s}
@keyframes sm-current{to{stroke-dashoffset:-64}}
.sm-label{
  z-index:3;opacity:0;max-width:12em;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;pointer-events:none;transform:translate(-50%,-50%);padding:.25em .58em;border-radius:var(--sm-pill);
  color:var(--ink2);background:var(--lab-surface);font-size:.7em;font-weight:700;box-shadow:0 0 0 1px var(--sm-hair);
}
.sm-label.sm-hot{opacity:1;color:var(--accent);background:var(--accent-soft)}
.sm-exam-line{position:absolute;pointer-events:none;border-left:.12em dashed var(--accent);opacity:.42}
.sm-map .sm-exam{
  position:absolute;transform:translateX(-50%) scale(var(--sm-cap,1));transform-origin:top center;
  display:flex;align-items:center;width:max-content;max-width:11em;height:2.72em;padding:0 .5em;
  color:var(--accent);font-weight:800;font-size:.75em;text-decoration:none;white-space:nowrap;
  border-radius:var(--sm-pill);background:var(--lab-surface);border:1px solid currentColor;box-shadow:var(--sm-shadow);
}
.sm-exam:is(:hover,:focus-visible){background:var(--accent-soft)}
.sm-exam.sm-short{font-size:1em;max-width:8em;height:2.04em;padding-inline:.7em}
.sm-map .sm-node{
  --tone:var(--accent);left:0;top:0;display:flex;flex-direction:column;justify-content:center;gap:.24em;
  padding:0 .8em;background:var(--lab-surface);border:var(--sm-edge);border-radius:.8em;box-shadow:var(--sm-shadow);
}
.sm-node::before{content:"";position:absolute;left:0;top:14%;height:72%;width:.1875em;border-radius:.2em;background:var(--tone)}
.sm-map.sm-switching .sm-node{transition:transform 320ms var(--sm-ease),opacity 185ms var(--sm-ease)}
.sm-map.sm-editing .sm-node{cursor:grab}
.sm-map .sm-node.sm-dragging{cursor:grabbing;z-index:4;transition:none}
.sm-bridge-badge{
  flex:none;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;
  font:800 .98em/1.3 var(--round);letter-spacing:.04em;
  padding:.1em .37em;border-radius:.55em;color:var(--sm-star);border:1px solid color-mix(in srgb,currentColor 54%,transparent);
  background:color-mix(in srgb,currentColor 9%,transparent);box-shadow:0 0 .6em color-mix(in srgb,currentColor 18%,transparent);
  transform:scale(var(--sm-cap,1));transform-origin:right center;
}
.sm-meta:has(.sm-bridge-badge){gap:.33em}
.sm-meta:has(.sm-bridge-badge) .sm-blocks{gap:.12em}
.sm-meta:has(.sm-bridge-badge) .sm-blocks i{width:.45em}
.sm-bridges{margin:10px 0;padding:10px 0;border-block:1px solid var(--sm-hair)}
.sm-bridges h3{margin:0 0 5px;font:800 13px var(--sans);color:var(--sm-star)}
.sm-bridges .sm-bridge{display:flex;align-items:center;justify-content:space-between;gap:6px;
  color:var(--accent);font-weight:750;text-decoration:none;overflow-wrap:anywhere;padding:5px 0}
.sm-bridge:is(:hover,:focus-visible){text-decoration:underline;text-underline-offset:3px}
.sm-bridges .sm-reason{margin:0}
.sm-reason + .sm-bridge{margin-top:8px}
.sm-node[data-state="unvisited"]{--tone:var(--ink2);background:var(--sm-paper)}
.sm-node[data-state="unvisited"]::before{background:var(--field,var(--tone))}
.sm-node[data-state="unvisited"] .sm-code{color:var(--field,var(--tone))}
.sm-node[data-state="mastered"]{
  background:color-mix(in srgb,var(--accent) 10%,var(--lab-surface));border-color:var(--accent);
  box-shadow:var(--sm-shadow),0 0 1em color-mix(in srgb,var(--accent) 20%,transparent);
}
.sm-node[data-state="review"]{--tone:var(--primary)}
.sm-node[data-state="review"] .sm-ring{animation:sm-breathe 2.6s ease-in-out infinite}
@keyframes sm-breathe{50%{opacity:.54}}
.sm-node[data-state="mastered"] .sm-ring::after,.sm-node[data-state="review"] .sm-ring::after{
  inset:0;display:grid;place-items:center;background:var(--sm-action);color:var(--on-accent);font-weight:900;content:"✓";font-size:.8em;
}
.sm-node[data-state="review"] .sm-ring::after{content:"!";background:var(--primary);color:var(--on-primary)}
.sm-node.sm-hot{border-color:var(--accent)}
.sm-node[aria-expanded="true"],.sm-node.sm-active{
  outline:solid .16em var(--accent);outline-offset:.18em;z-index:2;
}
.sm-node.sm-pulse:not([data-spotlight])::after{
  content:"";position:absolute;inset:-.2em;border:.18em solid var(--accent);border-radius:inherit;
  opacity:0;animation:sm-pulse 950ms var(--sm-ease) 2;pointer-events:none;
}
@keyframes sm-pulse{from{opacity:.9;transform:scale(.98)}to{opacity:0;transform:scale(1.21)}}
.sm-row,.sm-meta{gap:.45em;width:100%;min-width:0}
.sm-row{font-weight:800}
.sm-node > .sm-sub{width:100%;font-size:.77em}
.sm-node .sm-row{font-size:1.08em;line-height:1.12;flex:none}
.sm-node .sm-row .sm-cut{white-space:normal;overflow-wrap:anywhere;text-wrap:balance}
.sm-code{margin-right:auto;font:700 1.1em/1 ui-monospace,monospace;letter-spacing:.04em}
.sm-week{padding:.2em .45em;border-radius:.4em;background:var(--lab-surface-3);color:var(--ink2)}
.sm-map[data-layout="week"] .sm-week{display:none}
.sm-port{
  pointer-events:none;position:absolute;top:50%;left:0;width:.62em;height:.62em;border-radius:50%;box-shadow:0 0 0 .22em color-mix(in srgb,var(--tone) 13%,transparent);
  transform:translate(-50%,-50%);border:.14em solid var(--tone);background:var(--lab-surface);
}
.sm-port.sm-out{left:100%;background:var(--tone);box-shadow:inset 0 0 0 .08em var(--lab-surface)}
.sm-meta{font-size:.71em;font-weight:700;color:var(--tone);white-space:nowrap}
.sm-blocks{gap:.18em}
.sm-blocks i{width:.6em;height:.6em;background:var(--lab-border-soft);border-radius:.1em}
.sm-blocks i.sm-filled{background:var(--tone)}
.sm-note-mark{position:absolute;right:-.32em;top:-.36em;color:var(--primary);background:var(--lab-surface);border-radius:50%;padding:.12em;line-height:0}
.sm-veil{
  position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:.45em;
  border-radius:inherit;font-size:.85em;background:color-mix(in srgb,var(--lab-surface-2) 74%,transparent);
  -webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);font-weight:700;
}
.sm-map .sm-muted,.sm-map .sm-wire.sm-muted{opacity:.18}
.sm-map .sm-quiet{opacity:0;pointer-events:none}
/* 概览只推进一个共享进度。逐个过渡 29 张卡的子元素会同时申请数百个合成层。 */
@property --sm-overview-t{syntax:"<number>";inherits:true;initial-value:0}
.sm-map{--sm-overview-t:0;--sm-simple-t:0}
.sm-map.sm-ready{transition:--sm-overview-t 200ms var(--sm-ease)}
.sm-map:has(.sm-overview){--sm-overview-t:1}
.sm-ready .sm-node :is(.sm-sub,.sm-blocks){
  transition:opacity 220ms cubic-bezier(.22,1,.36,1),transform 220ms cubic-bezier(.22,1,.36,1);
}
.sm-ready .sm-node .sm-row{transition:transform 220ms var(--sm-ease)}
.sm-map[data-lod="0"] .sm-node .sm-row{transform:translateY(.4em) scale(1.06)}
.sm-map[data-lod="0"] .sm-node :is(.sm-sub,.sm-blocks){
  opacity:0;transform:translateY(.32em);pointer-events:none;
}
/* 高密度大图在 60% 附近也共享插值，不为每个副标题、进度条单独建层。 */
@property --sm-simple-t{syntax:"<number>";inherits:true;initial-value:0}
.sm-map[data-lod="0"]{--sm-simple-t:1}
.sm-map.sm-ready:has(.pz-large){transition-property:--sm-overview-t,--sm-simple-t}
.sm-map[data-lod] .pz-large .sm-node :is(.sm-sub,.sm-blocks){
  transition:none;opacity:calc(1 - var(--sm-simple-t));transform:translateY(calc(.32em * var(--sm-simple-t)));
}
.sm-map[data-lod] .pz-large .sm-node .sm-row{
  transition:none;transform:translateY(calc(.4em * var(--sm-simple-t))) scale(calc(1 + .06 * var(--sm-simple-t)));
}
.sm-node :is(.sm-row,.sm-veil,.sm-note-mark),.sm-meta > :not(.sm-code,.sm-bridge-badge,.sm-blocks),
.sm-head > :not(.sm-watermark){opacity:calc(1 - var(--sm-overview-t))}
.sm-node .sm-code{
  transform:translate(calc((7.7em - 50%) * var(--sm-overview-t)),calc(1.7em * var(--sm-overview-t)))
    scale(calc(1 + .45 * var(--sm-overview-t)));
}
.sm-mini{
  position:absolute;bottom:12px;right:12px;width:clamp(94px,15%,144px);height:auto;aspect-ratio:1.7;
  touch-action:none;-webkit-touch-callout:none;cursor:crosshair;overflow:hidden;
  border:var(--sm-edge);border-radius:calc(var(--sm-radius) * .7);
}
.sm-mini rect{fill:var(--ink2);opacity:.46}
.sm-mini .sm-region{fill:var(--sm-hair);opacity:.68}
.sm-mini [data-state="learning"],.sm-mini [data-state="mastered"]{fill:var(--accent);opacity:.72}
.sm-mini [data-state="mastered"],.sm-mini .sm-active{opacity:1}
.sm-mini [data-state="review"]{fill:var(--primary);opacity:1}
.sm-mini > svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.sm-mini > .sm-window{overflow:visible;transform-origin:0 0;fill:var(--accent);fill-opacity:.1;stroke:var(--accent);stroke-width:1.5}
.sm-window rect{fill:inherit;opacity:1}
.sm-preview{
  position:absolute;top:12px;right:12px;width:min(344px,calc(100% - 24px));max-height:calc(100% - 24px);
  display:flex;flex-direction:column;padding:12px 16px 16px;border-radius:var(--sm-radius);border:var(--sm-edge);
  opacity:0;visibility:hidden;transform:translateY(9px) scale(.98);transform-origin:var(--sm-origin,0 25%);
  transition:opacity 170ms var(--sm-ease),transform 200ms var(--sm-ease),visibility 0s 200ms;
}
.sm-preview.sm-left{left:12px;right:auto;--sm-origin:100% 25%}
.sm-preview.sm-visible{opacity:1;visibility:visible;transform:none;transition-delay:0s}
.sm-preview.sm-folded{transform:translateX(calc(100% + 12px));pointer-events:none}
.sm-preview.sm-folded.sm-left{transform:translateX(calc(-100% - 12px))}
.sm-preview .sm-fold{margin-left:auto;font-size:13px;color:var(--accent)}
.sm-map .sm-ear{
  position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:4;
  display:flex;align-items:center;flex-direction:column;gap:8px;min-width:36px;padding:12px 6px;
  border:var(--sm-edge);border-right:0;border-radius:var(--sm-radius) 0 0 var(--sm-radius);
  background:var(--lab-surface);color:var(--sm-star);box-shadow:var(--sm-shadow);outline-offset:-4px;
  font:750 13px/1 var(--round);
}
.sm-ear span{writing-mode:vertical-rl;white-space:nowrap}
.sm-ear .sm-icon{transform:rotate(180deg)}
.sm-ear.sm-left{left:0;right:auto;border:var(--sm-edge);border-left:0;border-radius:0 var(--sm-radius) var(--sm-radius) 0}
.sm-ear.sm-left .sm-icon{transform:none}
.sm-map .sm-ear:hover{background:var(--lab-surface-3)}
.sm-preview .sm-row{justify-content:space-between}
.sm-body{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;margin:0 -6px;padding:6px}
.sm-kicker{color:var(--accent);font-size:12px;letter-spacing:.04em}
.sm-preview strong{display:block;font-size:19px;line-height:1.4}
.sm-preview p{color:var(--ink2);margin:6px 0 12px;line-height:1.65;font-size:13px}
.sm-preview .sm-note{padding-left:10px;border-left:2px solid var(--primary);white-space:pre-wrap}
.sm-preview .sm-link,.sm-map .sm-open{
  display:flex;width:100%;min-height:40px;padding:8px 10px;gap:10px;align-items:center;
  border-radius:calc(var(--sm-radius) * .6);font-weight:650;transition:background-color 150ms;
}
.sm-link > span:first-child{flex:none;color:var(--accent);font:700 12px var(--round)}
.sm-link > .sm-icon{margin-left:auto}
.sm-map .sm-open{margin-top:8px;justify-content:center;min-height:44px;font-weight:800}
.sm-map .sm-open:hover{background:var(--accent-deep)}
.sm-map.sm-enter .sm-stage{transform:translateZ(80px);opacity:.35;transition:transform 200ms var(--sm-ease),opacity 200ms}
.sm-map.sm-enter .sm-preview{opacity:0;transform:translateZ(32px)}
.sm-map{container-type:inline-size}
@container (max-width:550px){
  .sm-hud{padding:5px 8px;gap:0}
  .sm-modes button,.sm-tools button{padding:0 6px}
  .sm-tools{margin-left:auto}
  .sm-hud{font-size:12px}
  .sm-hud button{min-width:32px}
  .sm-actions button{padding:0 6px}
  .sm-actions,.sm-filters{width:100%;justify-content:space-between}
  .sm-filters button{flex:1;min-height:38px}
  .sm-actions button[role="switch"]{margin-right:auto}
  .sm-frame .sm-preview{top:auto;bottom:8px;right:8px;width:min(344px,calc(100% - 36px));max-height:54%;--sm-origin:50% 0}
  .sm-frame .sm-preview.sm-left{left:8px;right:auto}
  .sm-frame .sm-preview.sm-located{max-height:37%}
  .sm-mini{bottom:8px;right:8px}
}
html[data-style="brutalist"] .sm-map{
  --sm-edge:2px solid var(--line);--sm-hair:color-mix(in srgb,var(--line) 25%,transparent);
  --sm-shadow:3px 3px 0 var(--line);--sm-radius:6px;--sm-pill:4px;--sm-paper:var(--lab-surface);
}
html[data-style="brutalist"] .sm-map :is(.sm-node,.sm-label,.sm-open){
  border:var(--sm-edge);border-radius:var(--sm-radius);box-shadow:var(--sm-shadow);
}
html[data-style="brutalist"] .sm-map .sm-port{border-radius:0;border-color:var(--line);background:var(--line);box-shadow:none}
html[data-style="brutalist"] .sm-map .sm-head{font-weight:900}
html[data-style="brutalist"] .sm-map .sm-wire{stroke-width:3}
/* 天文台仪轨只在屏幕上显影，普通色盘沿用原来的点阵。 */
@media screen{
  body.xa.xa-night[data-palette="astrolabe"] .sm-stage{
    background:var(--astro-sky);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-dots{visibility:hidden}
  body.xa.xa-night[data-palette="astrolabe"] .sm-map{
    --sm-hair:var(--astro-grid);
    --sm-paper:color-mix(in srgb,var(--lab-surface) 93%,transparent);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-group{
    background:linear-gradient(160deg,color-mix(in srgb,var(--lab-surface-3) 34%,transparent),transparent);border-color:var(--astro-grid);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state]{
    --tone:var(--accent);--halo:color-mix(in srgb,var(--tone) 19%,transparent);--relief:0 .36em .9em #03081580;
    --sm-glass:linear-gradient(155deg,#e6c27a08,transparent 40%),var(--astro-glass);
    background:var(--sm-glass);
    border-color:var(--tone);
    box-shadow:inset 0 1px 0 rgba(230,194,122,.16),inset 0 0 0 1px var(--astro-grid),var(--relief),0 0 1.2em var(--halo);
  }
  /* 四角分划，保留文字和进度条的净空。 */
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state]::before{
    --hair:linear-gradient(currentColor,currentColor);
    inset:.38em;width:auto;height:auto;border-radius:0;pointer-events:none;color:var(--tone);opacity:.72;
    background:
      var(--hair) left top,var(--hair) right top,var(--hair) left bottom,var(--hair) right bottom,
      var(--hair) left top,var(--hair) right top,var(--hair) left bottom,var(--hair) right bottom;
    background-size:.49em 1px,.49em 1px,.49em 1px,.49em 1px,1px .4em,1px .4em,1px .4em,1px .4em;
    background-repeat:no-repeat;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="unvisited"]{
    --tone:var(--ink2);--halo:transparent;border-style:dashed;border-color:var(--lab-border-soft);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="learning"]::after{
    content:"";position:absolute;top:-1px;left:12%;width:76%;height:2px;pointer-events:none;
    background:linear-gradient(90deg,transparent,var(--sm-star) 50%,transparent);
    box-shadow:0 0 .6em var(--accent);border-radius:50%;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="mastered"]{
    --tone:var(--astro-gold);--halo:#edb45d52;
    background-image:linear-gradient(135deg,#edc47c1c,transparent 58%),var(--sm-glass);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="mastered"] .sm-ring::after{
    color:var(--on-primary);background:var(--astro-gold);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="review"]{
    --tone:#ffab8d;--halo:#ee785c24;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="review"] .sm-ring{
    animation:astro-twinkle 5.6s ease-in-out infinite;box-shadow:0 0 .55em #ff926baa;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="review"] .sm-ring::after{background:var(--tone)}
  body.xa.xa-night[data-palette="astrolabe"] .sm-node .sm-port{
    border-color:var(--tone);background:var(--card);box-shadow:0 0 .42em var(--halo);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node:is([data-state="mastered"],.sm-hot) .sm-port{
    background:var(--tone);box-shadow:0 0 .64em var(--tone);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="mastered"] .sm-port::after{
    content:"";position:absolute;inset:-.5em;background:#fff4c8;
    clip-path:polygon(50% 0,58% 42%,100% 50%,58% 58%,50% 100%,42% 58%,0 50%,42% 42%);
  }
  html[data-style="brutalist"] body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state]{
    --relief:.22em .22em 0 var(--line);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node.sm-active{
    outline-color:var(--astro-gold);outline-width:.09em;border-color:var(--astro-gold);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot .sm-flow{
    stroke:var(--astro-gold);opacity:1;stroke-width:4;stroke-dasharray:9 9 2 32;
    animation:astro-current 2.9s linear infinite;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot.sm-upstream{stroke:var(--astro-gold)}
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot.sm-upstream .sm-flow{stroke:var(--accent)}
  @media (prefers-reduced-motion:no-preference){
    body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="learning"]::after{
      animation:astro-glint 5.8s ease-in-out infinite;
    }
    @keyframes astro-glint{
      0%,100%{opacity:.44;transform:translateX(-22%) scaleX(.42)}
      50%{opacity:1;transform:translateX(22%) scaleX(.52)}
    }
  }
  /* 只让一跳邻居发光。弱显层覆盖掌握、复盘和天文台的常态装饰。 */
  .sm-map .sm-node:is([data-spotlight="self"],[data-spotlight="direct"]){
    opacity:1;outline:.12em solid var(--sm-star);outline-offset:.13em;
    box-shadow:var(--sm-shadow),0 0 1em color-mix(in srgb,var(--sm-star) 36%,transparent)!important;
  }
  .sm-map .sm-node[data-spotlight="self"]{outline-width:.2em}
  .sm-map .sm-wire[data-spotlight="direct"],.sm-map .sm-mini [data-spotlight="direct"]{opacity:1}
  .sm-wire[data-spotlight="direct"] .sm-glow{display:block;stroke-width:9;opacity:.14}
  .sm-map .sm-node[data-spotlight="chain"],.sm-map .sm-mini [data-spotlight="chain"]{opacity:.4}
  .sm-map .sm-wire[data-spotlight="chain"]{opacity:.32}
  .sm-map .sm-node[data-spotlight="dim"],.sm-map .sm-mini [data-spotlight="dim"]{opacity:.16}
  .sm-map .sm-wire[data-spotlight="dim"]{opacity:.1}
  .sm-node.sm-muted[data-spotlight]{outline:none;box-shadow:none!important}
  .sm-node.sm-muted[data-spotlight] :is(.sm-ring,.sm-port,.sm-bridge-badge),
  .sm-node.sm-muted[data-spotlight]::after{animation:none!important;box-shadow:none!important}
}
@media print{
  .sm-map .sm-ear{display:none}
  body.xa.xa-night[data-palette="astrolabe"] .sm-map{
    --syn-fn:#222;--syn-str:#222;--syn-kw:#222;--syn-num:#222;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-map .sm-muted{opacity:1}
  body.xa.xa-night[data-palette="astrolabe"] :is(.sm-sky,.sm-reticle,.sm-dots,.sm-flow,.sm-mini,.sm-hud,.sm-preview){display:none!important}
  body.xa.xa-night[data-palette="astrolabe"] :is(.sm-map,.sm-stage,.sm-node,.sm-label,.sm-group){
    background:white!important;color:black!important;box-shadow:none!important;
  }
}
html[data-motion="off"] .sm-map,html[data-motion="off"] .sm-map *,html[data-motion="off"] .sm-map *::before,html[data-motion="off"] .sm-map *::after{
  animation:none!important;transition:none!important;
}
@media (prefers-reduced-motion:reduce){
  .sm-map,.sm-map *,.sm-map *::before,.sm-map *::after{animation:none!important;transition:none!important}
}
`;

// 用函数源码内联，图谱与用户便签仅通过 DOM 文本节点写入。
function installSkillMap({ layoutGraph, routeEdge, ports }, observatory) {
  if (window.__labSkillMap) return;
  const instances = new WeakMap();
  const scopes = { all: "全部", midterm: "期中", final: "期末", review: "待复盘" };
  const states = { unvisited: "未学习", learning: "学习中", mastered: "已掌握", review: "待复盘" };
  const paths = {
    search: "M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0",
    plus: "M5 12h14M12 5v14", minus: "M5 12h14", close: "M6 6l12 12M6 18 18 6",
    fit: "M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5M9 10h6v4H9Z",
    arrow: "M4 12h16m-6-6 6 6-6 6", note: "M4 4h16v11l-5 5H4ZM14 20v-6h6M8 9h7",
    lock: "M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  };
  let serial = 0;

  function el(parent, cls, text, tag = "span") {
    const item = document.createElement(tag);
    item.className = cls;
    if (text != null) item.textContent = text;
    parent.append(item);
    return item;
  }
  function svg(parent, tag, attrs) {
    const item = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
    parent.append(item);
    return item;
  }
  function icon(parent, name) {
    const item = svg(parent, "svg", { class: "sm-icon", viewBox: "0 0 24 24", "aria-hidden": true });
    svg(item, "path", { d: paths[name] });
  }
  function button(parent, cls, label, fn, glyph) {
    const item = el(parent, cls, glyph ? null : label, "button");
    item.type = "button";
    if (glyph) {
      item.setAttribute("aria-label", label);
      icon(item, glyph);
    }
    if (fn) item.addEventListener("click", fn);
    return item;
  }
  const midX = n => n.x + n.w / 2;
  const midY = n => n.y + n.h / 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const reduced = () => document.documentElement.dataset.motion === "off" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function mount(hostEl, graphData, opts = {}) {
    instances.get(hostEl)?.destroy();
    const uid = "sm-" + ++serial;
    const layouts = { ...graphData.layouts };
    layouts.week ||= graphData.width ? graphData : layoutGraph(graphData, { userOverlay: {} });
    const metadata = new Map((graphData.nodes || layouts.week.nodes).map(n => [n.id, n]));
    const groupLabels = new Map(layouts.week.groups.map(g => {
      const id = g.chapterId || g.id;
      return [g.id, id.replace(/^w(?=[0-9])/, "W").replace(/^ch(?=[0-9])/, "Ch")];
    }));
    let mode = (opts.layoutMode ?? opts.overlay?.layoutMode) === "tree" ? "tree" : "week";
    const drafts = opts.drafts || new Map();
    let layout, groups, overlay, moving, switchTimer, publishing, suppressUntil = 0;
    let bridges = opts.bridges || [], showBridges = opts.showBridges ?? true;
    let arranging = false;
    const nodes = new Map(), edges = [], territories = [];
    let mastery = opts.masteryMap, fog = !!opts.fog;
    let scope = Object.hasOwn(scopes, opts.examFilter) ? opts.examFilter : "all";
    let active = opts.activeId || opts.justLitId, hovered, selected, keyboard;
    let pathIds = [], width, height, camera, lod, openTimer, miniDrag, restoring;
    let view, cap, overview, lastWidth = hostEl.clientWidth || innerWidth;
    const capped = new Set();
    let peekId, peekTimer;
    const map = el(hostEl, "sm-map", null, "section");
    map.setAttribute("aria-label", graphData.title || "技能树");
    const hud = el(map, "sm-hud", null, "div");
    const modes = el(hud, "sm-modes");
    modes.setAttribute("data-slide-group", "");
    modes.setAttribute("data-slide-clip", "");
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "画布布局");
    for (const [key, name] of [["week", "周次流图"], ["tree", "知识树"]]) {
      const control = button(modes, "sm-mode", name, () => setLayoutMode(key));
      control.dataset.mode = key;
      if (opts.hud && key === "week") {
        control.setAttribute("aria-label", name);
        control.textContent = "周次";
        el(control, "sm-long", "流图");
      }
    }
    const tools = el(hud, "sm-tools");
    const searchButton = button(tools, "sm-find", "本图搜索 (/)", openSearch, "search");
    if (opts.hud) {
      searchButton.append("本图搜索");
      el(searchButton, "", "/", "kbd");
    }
    const arrange = button(tools, "sm-arrange", "整理布局", () => {
      arranging = !arranging;
      arrange.setAttribute("aria-pressed", String(arranging));
      map.classList.toggle("sm-editing", arranging);
      reset.hidden = !arranging;
      updateFilterMark();
      closePreview(false);
    });
    arrange.setAttribute("aria-pressed", "false");
    const reset = button(tools, "sm-reset", "复原位置", () => savePositions({}));
    reset.hidden = true;
    const filters = el(hud, "sm-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "考纲与复盘");
    for (const [key, name] of Object.entries(scopes)) {
      button(filters, "sm-filter", name, () => setExamFilter(key)).dataset.scope = key;
    }
    if (opts.hud) {
      opts.hud.layout.append(modes);
      opts.hud.filter.append(filters, tools);
    }
    const actions = el(hud, "sm-actions");
    const toggle = button(actions, "sm-fog", "闯关迷雾", () => setFog(!fog));
    toggle.setAttribute("role", "switch");
    toggle.prepend(el(toggle, "sm-switch"));
    button(actions, "sm-zoom", "缩小", () => camera.zoomBy(1 / 1.3), "minus");
    const scaleText = el(actions, "sm-scale");
    button(actions, "sm-zoom", "放大", () => camera.zoomBy(1.3), "plus");
    const center = button(actions, "sm-fit", "全图居中", () => fit(true, center.dataset.action === "focus"), "fit");
    const centerText = opts.hud && el(center, "", "回中");
    const frame = el(map, "sm-frame", null, "div");
    const stage = el(frame, "pz-stage sm-stage", null, "div");
    stage.tabIndex = 0;
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", "方向键切换节点，回车预览，加减号缩放，0 全图居中");
    const dots = el(stage, "sm-dots");
    const grids = [el(dots, ""), el(dots, "")];
    const sky = el(stage, "sm-sky");
    sky.setAttribute("aria-hidden", "true");
    let astro;
    function syncPalette() {
      const enabled = document.body.matches('body.xa.xa-night[data-palette="astrolabe"]');
      if (enabled === !!astro) return;
      astro?.destroy();
      astro = enabled ? observatory(sky, uid) : null;
      if (camera) {
        syncView(view.scale, view.tx, view.ty, view);
        highlight();
      }
    }
    const paletteObserver = new MutationObserver(syncPalette);
    paletteObserver.observe(document.body, { attributes: true, attributeFilter: ["data-palette", "class"] });
    syncPalette();
    const world = el(stage, "pz-world sm-world", null, "div");
    const backdrop = el(world, "sm-layer", null, "div");
    const fields = new Map();
    const finder = el(frame, "sm-search", null, "div");
    finder.hidden = true;
    const searchRow = el(finder, "sm-row");
    const query = el(searchRow, "", null, "input");
    query.type = "search";
    query.placeholder = "节号、标题、关键词或标签";
    query.setAttribute("aria-label", "搜索节点");
    button(searchRow, "sm-close", "关闭搜索", closeSearch, "close");
    const results = el(finder, "sm-results", null, "div");
    const mini = el(frame, "sm-mini", null, "div");
    mini.setAttribute("aria-hidden", "true");
    const miniWorld = svg(svg(mini, "svg", {}), "g", {});
    const viewport = svg(mini, "svg", { class: "sm-window" });
    svg(viewport, "rect", { width: "100%", height: "100%", rx: 4 });
    const preview = el(frame, "sm-preview", null, "aside");
    preview.id = uid + "-preview";
    preview.setAttribute("role", "dialog");
    preview.setAttribute("aria-modal", "false");
    preview.setAttribute("aria-hidden", "true");
    preview.inert = true;
    const ear = button(frame, "sm-ear", "展开预览", () => foldPreview(false), "arrow");
    const earCode = el(ear, "");
    ear.setAttribute("aria-controls", preview.id);
    ear.setAttribute("aria-expanded", "false");
    ear.hidden = true;

    function place(item, x, y, w, h) {
      item.style.left = x / width * 100 + "%";
      item.style.top = y / height * 100 + "%";
      if (w) item.style.width = w / width * 100 + "%";
      if (h) item.style.height = h / height * 100 + "%";
    }

    function drawGroup(g, index) {
      const box = el(backdrop, "sm-group", null, "div");
      box.dataset.groupId = g.id;
      const tones = ["accent", "syn-fn", "syn-kw", "syn-num", "syn-str"];
      const tone = ({ primary: "primary", neutral: "ink2", accent: "accent" })[g.tone] || tones[index % tones.length];
      box.style.setProperty("--tone", "var(--" + tone + ")");
      fields.set(g.id, "var(--" + tone + ")");
      place(box, g.x, g.y, g.w, g.h);
      svg(miniWorld, "rect", { class: "sm-region", x: g.x, y: g.y, width: g.w, height: g.h, rx: 36 });
      const head = button(box, "sm-head", "", () => focusGroup(g.id));
      head.setAttribute("data-no-press", "");
      el(head, "sm-watermark", groupLabels.get(g.id)).setAttribute("aria-hidden", "true");
      el(head, "sm-ring");
      el(head, "sm-cut", g.title);
      const count = el(head, "sm-count");
      if (!opts.hud) box.addEventListener("dblclick", event => {
        event.stopPropagation();
        if (event.target === box) focusGroup(g.id);
      });
      territories.push({ box, count, group: g, members: [] });
    }

    function positionNode(item) {
      const { n, card, dot } = item;
      n.ports = ports(n);
      card.style.transform = `translate(${n.x / 16}em,${n.y / 16}em)`;
      dot.setAttribute("x", n.x);
      dot.setAttribute("y", n.y);
    }

    function markNote(item, note) {
      item.note = note || "";
      item.card.querySelector(".sm-note-mark")?.remove();
      if (item.note) icon(el(item.card, "sm-note-mark"), "note");
    }

    function drawNode(n, note, prior) {
      const card = prior?.card || button(world, "sm-node", "", () => {
        if (Date.now() >= suppressUntil) select(n.id);
      });
      if (!prior) {
        card.dataset.nodeId = n.id;
        card.setAttribute("data-no-press", "");
        card.setAttribute("aria-controls", preview.id);
        card.setAttribute("aria-expanded", "false");
        card.addEventListener("pointerenter", e => {
          if (e.pointerType === "touch" || e.buttons || moving || map.classList.contains("sm-switching")) return;
          hovered = n.id;
          highlight();
          peekBridge(nodes.get(n.id));
        });
        card.addEventListener("pointerleave", e => {
          if (hovered !== n.id) return;
          // 跨卡时只由目标卡提交新等级，不在两次事件之间清空全图。
          if (!e.buttons && !moving && !map.classList.contains("sm-switching") &&
              world.contains(e.relatedTarget?.closest?.(".sm-node") || null)) return;
          hovered = null;
          highlight();
          if (peekId) scheduleHide();
        });
      }
      card.style.setProperty("--field", fields.get(n.id) || fields.get(n.groupId) || "var(--ink2)");
      card.style.width = n.w / 16 + "em";
      card.style.height = n.h / 16 + "em";
      // 两套布局共享课程元数据。保留文字槽位、焦点与星芒，只重投影几何。
      let { meta, cells, progress } = prior || {};
      if (!prior || !metadata.has(n.id)) {
        card.replaceChildren();
        meta = el(card, "sm-meta");
        el(meta, "sm-code", (n.kind === "lab" ? "LAB " : "§") + (n.secId || ""));
        el(meta, "sm-ring");
        cells = el(meta, "sm-blocks");
        for (const block of n.blocks || []) el(cells, "", null, "i");
        progress = el(meta, "");
        el(meta, "sm-week", groupLabels.get(n.groupId));
        el(el(card, "sm-row"), "sm-cut", n.shortTitle);
        const sub = n.subtitle || n.tags?.join("、");
        if (sub) el(card, "sm-sub sm-cut", sub);
        el(card, "sm-port");
        el(card, "sm-port sm-out");
      } else {
        prior.badge?.remove();
      }
      const dot = svg(miniWorld, "rect", { width: n.w, height: n.h, rx: 16 });
      const entry = { n, card, meta, cells, progress, dot, level: null, bridges: [], incoming: [], outgoing: [] };
      positionNode(entry);
      markNote(entry, note);
      nodes.set(n.id, entry);
      territories.find(t => t.group.id === n.groupId)?.members.push(entry);
    }

    function redraw(link) {
      const { edge, a, b, wire, label } = link;
      const { path, labelPos } = routeEdge(edge, a?.n, b?.n);
      for (const segment of wire.children) segment.setAttribute("d", path);
      if (label) place(label, labelPos.x, labelPos.y);
    }

    function drawEdge(wires, edge) {
      const a = nodes.get(edge.from), b = nodes.get(edge.to);
      if ((!a || !b) && (!edge.externalRef || !(a || b))) return;
      const trunk = a?.n.groupId !== b?.n.groupId;
      const wire = svg(wires, "g", { class: "sm-wire" + (trunk ? " sm-trunk" : ""),
        "data-type": edge.type, "data-edge-id": edge.id });
      const line = svg(wire, "path", {});
      if (edge.type === "prereq") line.setAttribute("marker-end", "url(#" + uid + "-arrow)");
      svg(wire, "path", { class: "sm-glow", display: "none" });
      svg(wire, "path", { class: "sm-flow" });
      const label = edge.label ? el(backdrop, "sm-label", edge.label) : null;
      const link = { edge, wire, label, a, b };
      redraw(link);
      edges.push(link);
      a?.outgoing.push(link);
      b?.incoming.push(link);
    }

    function transition() {
      if (reduced()) return;
      clearTimeout(switchTimer);
      map.classList.add("sm-switching");
      switchTimer = setTimeout(() => map.classList.remove("sm-switching"), 330);
    }

    function setLayoutMode(next) {
      if (next === mode || !["week", "tree"].includes(next)) return;
      setOverlay({ ...overlay, layoutMode: next });
      opts.onLayoutModeChange?.(mode);
      if (!opts.onLayoutModeChange) publish({ layoutMode: next });
    }

    function drawBranch(branch, i) {
      const tone = "var(--" + ["syn-fn", "syn-str", "syn-kw", "accent"][i % 4] + ")";
      for (const id of branch.members || []) fields.set(id, tone);
      const cloud = el(backdrop, "sm-branch");
      cloud.style.setProperty("--tone", tone);
      place(cloud, branch.x, branch.y, branch.w, branch.h);
      const name = el(backdrop, "sm-branch-name", "0" + (i + 1) + "  /  " + branch.title);
      name.style.setProperty("--tone", tone);
      place(name, branch.anchor?.x ?? branch.x, branch.anchor?.y ?? branch.y);
    }

    function setOverlay(next) {
      // Store notifications can synchronously echo our own write. Keep any
      // active camera transition and the editor's focus intact in that case.
      if (publishing) return;
      // Reprojection replaces node records, invalidating an in-flight drag.
      if (moving) finishDrag({ pointerId: moving.id, type: "pointercancel" });
      overlay = next || {};
      const switching = camera && ["tree", "week"].includes(overlay.layoutMode) && mode !== overlay.layoutMode;
      if (switching) {
        closePreview(false);
        mode = overlay.layoutMode;
        // 布局的坐标系不同。禁止从旧节点坐标插值到新 SVG，连同相机一次落位。
        clearTimeout(switchTimer);
        map.classList.remove("sm-switching");
      }
      if (mode === "tree") layouts.tree ||= layoutGraph(layouts.week, { mode, userOverlay: {} });
      layout = layouts[mode];
      groups = layout.groups || [];
      map.dataset.layout = mode;
      for (const btn of modes.querySelectorAll("[data-mode]")) {
        btn.classList.toggle("is-on", btn.dataset.mode === mode);
        btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
      }
      window.__labSyncSlider?.(modes, !camera);
      const { positions = {}, customNodes = [], customEdges = [], notes = {} } = overlay;
      const offsets = positions[mode] || positions;
      width = layout.width;
      height = layout.height;
      const list = new Map();
      for (const source of [...layout.nodes, ...customNodes]) {
        if (list.has(source.id)) continue;
        const pos = offsets[source.id] || {};
        const base = { x: source.x ?? 48, y: source.y ?? height };
        const offset = d => Number.isFinite(d) ? clamp(d, -12000, 12000) : 0;
        const x = clamp(base.x + offset(pos.dx), 8, layout.width - (source.w || 228) - 8);
        const y = clamp(base.y + offset(pos.dy), 8, layout.height - (source.h || 92) - 8);
        const n = { ...metadata.get(source.id), ...source, x, y, w: source.w || 228, h: source.h || 92 };
        width = Math.max(width, x + n.w + 8);
        height = Math.max(height, y + n.h + 8);
        list.set(n.id, { n, base });
      }
      if (peekId) closePreview(false);
      hovered = keyboard = null;
      const prior = new Map(nodes);
      for (const [id, entry] of prior) {
        if (!list.has(id)) entry.card.remove();
      }
      nodes.clear();
      capped.clear();
      fields.clear();
      edges.length = territories.length = 0;
      backdrop.replaceChildren();
      miniWorld.replaceChildren();
      groups.forEach(drawGroup);
      layout.branches?.forEach(drawBranch);
      const wires = svg(backdrop, "svg", { class: "sm-wires", width: "100%", height: "100%",
        viewBox: "0 0 " + width + " " + height, "aria-hidden": true });
      const arrow = svg(svg(wires, "defs", {}), "marker", { id: uid + "-arrow", orient: "auto",
        markerWidth: 10, markerHeight: 10, refX: 9, refY: 5, markerUnits: "userSpaceOnUse", overflow: "visible" });
      svg(arrow, "path", { d: "M-7 0 2 5-7 10Z", fill: "var(--accent)", stroke: "none" });
      for (const { n, base } of list.values()) {
        drawNode(n, notes[n.id], prior.get(n.id));
        nodes.get(n.id).base = base;
      }
      const seen = new Set();
      for (const edge of [...layout.edges, ...customEdges]) {
        if (!seen.has(edge.id)) drawEdge(wires, edge);
        seen.add(edge.id);
      }
      for (const exam of layout.exams || []) {
        if (!Number.isFinite(exam.x)) continue;
        const href = /^exam-[\w.-]+\.html$/.test(exam.href) ? exam.href : null;
        const line = el(backdrop, "sm-exam-line");
        line.setAttribute("aria-hidden", "true");
        place(line, midX(exam), exam.y, null, exam.h);
        const link = el(backdrop, "sm-exam", null, href ? "a" : "span");
        capLabel(link);
        link.classList.toggle("sm-short", exam.title.length <= 5);
        el(link, "sm-cut", exam.title);
        if (href) link.href = href;
        place(link, midX(exam), exam.y);
      }
      setBridges(bridges, showBridges);
      if (!nodes.has(selected)) closePreview(false);
      updateMastery(mastery);
      syncMiniBase();
      if (switching && opts.hud) {
        camera.setNaturalSize(width, height, framing(true));
        fitted = { ...camera.getState(), initial: true };
      } else camera?.setNaturalSize(width, height, !!switching);
    }

    // 分开沿入边、出边遍历，避免走回同一前置的其他分支。环与多重边均只处理一次。
    function trace(origin) {
      // 节点记录及其入边、出边随 setOverlay 一起替换，闭包也只在本版拓扑内复用。
      if (origin.trace) return origin.trace;
      const ids = new Set(), links = new Set(), direct = new Set([origin.n.id]);
      for (const upstream of [true, false]) {
        const queue = [origin], seen = new Set(queue);
        for (const entry of queue) {
          ids.add(entry.n.id);
          for (const link of upstream ? entry.incoming : entry.outgoing) {
            links.add(link);
            const next = upstream ? link.a : link.b;
            if (!next) continue;
            if (entry === origin) direct.add(next.n.id);
            if (!seen.has(next)) {
              seen.add(next);
              queue.push(next);
            }
          }
        }
      }
      origin.trace = { ids, links, direct };
      return origin.trace;
    }
    function spotlight(element, level) {
      if (level) element.dataset.spotlight = level;
      else delete element.dataset.spotlight;
    }
    function highlight() {
      const origin = nodes.get(ear.hidden ? hovered || selected || keyboard : selected);
      const { ids, links, direct } = origin ? trace(origin) : { ids: new Set(pathIds) };
      const main = origin?.n.id || active;
      astro?.lock(nodes.get(main)?.card);
      for (const item of nodes.values()) {
        const { card, n, state, dot } = item;
        const hot = (direct || ids).has(n.id);
        const level = origin && (n.id === main ? "self" : hot ? "direct" : ids.has(n.id) ? "chain" : "dim");
        const match = scope === "all" || (scope === "review" ? state === "review" : n.examScope?.includes(scope));
        const muted = ids.size ? !hot : !match;
        const current = n.id === main;
        if (item.level !== level) {
          spotlight(card, level);
          spotlight(dot, level);
          item.level = level;
        }
        if (item.current !== current) {
          card.classList.toggle("sm-active", current);
          dot.classList.toggle("sm-active", current);
          item.current = current;
        }
        if (item.hot !== hot) {
          card.classList.toggle("sm-hot", hot);
          item.hot = hot;
        }
        if (item.muted !== muted) {
          card.classList.toggle("sm-muted", muted);
          dot.classList.toggle("sm-muted", muted);
          item.muted = muted;
        }
      }
      for (const link of edges) {
        const { wire, label, edge, a, b } = link;
        const hot = origin ? a === origin || b === origin : ids.has(edge.from) && ids.has(edge.to);
        const level = origin && (hot ? "direct" : links.has(link) ? "chain" : "dim");
        const muted = ids.size ? !hot : !!(a?.muted || b?.muted);
        const upstream = !!origin && b === origin;
        if (link.level !== level) {
          spotlight(wire, level);
          label?.classList.toggle("sm-hot", level === "direct");
          link.level = level;
        }
        if (link.hot !== hot) {
          wire.classList.toggle("sm-hot", hot);
          link.hot = hot;
        }
        if (link.upstream !== upstream) {
          wire.classList.toggle("sm-upstream", upstream);
          link.upstream = upstream;
        }
        if (link.muted !== muted) {
          wire.classList.toggle("sm-muted", muted);
          label?.classList.toggle("sm-quiet", muted);
          link.muted = muted;
        }
      }
    }

    function updateMastery(next) {
      mastery = next;
      for (const item of nodes.values()) {
        const { n, card, dot, progress, cells } = item;
        const record = mastery?.byId?.[n.id] || mastery?.byId?.[n.nodeId] || {};
        const state = record.state || record.status || "unvisited";
        item.state = card.dataset.state = dot.dataset.state = state;
        const total = cells.childElementCount;
        item.record = record;
        const done = clamp(record.blockDone ?? (state === "mastered" ? total : 0), 0, total);
        const ratio = state === "mastered" ? 1 : done / (total || 1);
        card.style.setProperty("--done", ratio * 100 + "%");
        progress.textContent = total ? done + "/" + total : states[state];
        Array.from(cells.children).forEach((cell, i) => cell.classList.toggle("sm-filled", i < done));
      }
      for (const { box, members, count } of territories) {
        const done = members.filter(m => m.state === "mastered").length;
        count.textContent = done + "/" + members.length;
        box.style.setProperty("--done", done / (members.length || 1) * 100 + "%");
      }
      for (const { wire, a, edge } of edges) {
        wire.classList.toggle("sm-lit", edge.type === "prereq" && a?.state === "mastered");
      }
      refreshFog();
      highlight();
    }
    function refreshFog() {
      toggle.setAttribute("aria-checked", String(fog));
      for (const item of nodes.values()) {
        const { card, incoming, record } = item;
        // 已确认的前置进入复盘状态仍算解锁，优先采用掌握度引擎的判定。
        item.missing = incoming.filter(({ a, edge }) => a &&
          (edge.type === "prereq" || (item.n.kind === "lab" && edge.type === "lab")) &&
          (record.prereqMissing?.includes(edge.from) ?? a.state !== "mastered"));
        item.locked = fog && (record.locked ?? item.missing.length > 0);
        card.querySelector(".sm-veil")?.remove();
        const hint = item.locked ? "先掌握 " + (record.prereqMissing?.length || item.missing.length || 1) + " 个前置" : "";
        if (item.locked) {
          const veil = el(card, "sm-veil");
          icon(veil, "lock");
          el(veil, "sm-cut", hint);
        }
        item.hint = hint;
        labelNode(item);
      }
      if (selected) refreshPreview(nodes.get(selected));
    }
    function setFog(next) {
      if (fog === !!next) return;
      fog = !!next;
      refreshFog();
      opts.onToggleFog?.(fog);
    }
    function updateFilterMark() {
      opts.hud?.trigger.toggleAttribute("data-mark", scope !== "all" || arranging);
    }
    function setExamFilter(next) {
      if (!Object.hasOwn(scopes, next)) return;
      for (const btn of filters.children) btn.setAttribute("aria-pressed", String(next === btn.dataset.scope));
      if (scope === next) return;
      scope = next;
      updateFilterMark();
      highlight();
      opts.onExamFilterChange?.(scope);
    }

    function publish(patch) {
      publishing = true;
      try {
        const result = opts.onOverlayChange?.(patch);
        if (result?.ok === false) return false;
        if (result?.overlay) overlay = result.overlay;
        return true;
      } finally { publishing = false; }
    }

    function savePositions(offsets) {
      const reset = !Object.keys(offsets).length;
      if (!publish({ positions: { [mode]: offsets } })) {
        setOverlay(overlay);
        return;
      }
      if (reset) {
        transition();
        setOverlay(overlay);
      }
    }

    function labelNode(item) {
      item.card.setAttribute("aria-label", [item.n.shortTitle, states[item.state], item.hint,
        item.badge?.getAttribute("aria-label")].filter(Boolean).join("，"));
    }

    function setBridges(next = [], show = true) {
      bridges = next || [];
      showBridges = show;
      for (const item of nodes.values()) {
        capped.delete(item.badge);
        item.badge?.remove();
        item.badge = null;
        item.bridges.length = 0;
      }
      for (const bridge of show ? bridges : []) {
        const item = nodes.get(bridge.localId || bridge.sourceId || bridge.localNodeId || bridge.sourceNodeId ||
          bridge.nodeId || bridge.from) || nodes.get(bridge.from) || nodes.get(bridge.to);
        if (!item || !bridge.targetHref) continue;
        let url;
        try { url = new URL(bridge.targetHref, document.baseURI); } catch { continue; }
        if (!["file:", "https:", "http:"].includes(url.protocol)) continue;
        item.bridges.push(bridge);
      }
      for (const item of nodes.values()) {
        const count = item.bridges.length;
        if (count) {
          item.badge = el(item.meta, "sm-bridge-badge", "✦ " + count);
          capLabel(item.badge);
          item.badge.setAttribute("role", "img");
          item.badge.setAttribute("aria-label", count + " 条跨学科知识桥");
        }
        labelNode(item);
      }
      // 插件更新只替换桥区，保留便签的选区、输入焦点和未保存的草稿。
      preview.querySelector(".sm-bridges")?.remove();
      if (selected) renderBridges(nodes.get(selected));
      else if (peekId && !nodes.get(peekId)?.bridges.length) closePreview(false);
      else if (peekId || hovered) peekBridge(nodes.get(hovered || peekId));
    }

    function renderBridges(item) {
      if (!item?.bridges.length) return;
      const body = preview.querySelector(".sm-body");
      const section = el(body, "sm-bridges", null, "section");
      body.querySelector("strong").after(section);
      el(section, "", "✦ 跨学科知识桥", "h3");
      for (const bridge of item.bridges) {
        const link = el(section, "sm-bridge", null, "a");
        link.dataset.bridgeId = bridge.id;
        link.href = bridge.targetHref;
        el(link, "", [bridge.targetCourseTitle || bridge.targetCourseId, bridge.targetShortTitle || bridge.label]
          .filter(Boolean).join(" "));
        icon(link, "arrow");
        if (bridge.reason) el(section, "sm-reason", bridge.reason, "p");
      }
    }

    // 悬停只展示跨课说明，不抢焦点。点击后固定完整预览，移过别的节点也不打断编辑。
    function peekBridge(item) {
      if (selected || arranging || !finder.hidden) return;
      if (!item?.bridges.length) {
        if (peekId) scheduleHide();
        return;
      }
      clearTimeout(peekTimer);
      peekId = item.n.id;
      preview.replaceChildren();
      const body = el(preview, "sm-body", null, "div");
      el(body, "", item.n.shortTitle, "strong");
      renderBridges(item);
      showPreview(item, false);
    }
    function scheduleHide() {
      clearTimeout(peekTimer);
      peekTimer = setTimeout(() => {
        if (peekId && !preview.matches(":hover,:focus-within")) closePreview(false);
      }, 350);
    }
    preview.addEventListener("pointerenter", () => clearTimeout(peekTimer));
    preview.addEventListener("pointerleave", () => { if (peekId) scheduleHide(); });
    preview.addEventListener("focusout", () => { if (peekId) scheduleHide(); });

    // Capture before pan-zoom receives pointerdown. Threshold is in screen
    // pixels, while the stored delta and live routing use world units.
    stage.addEventListener("pointerdown", e => {
      if (peekId) closePreview(false);
      if (moving) return e.stopImmediatePropagation();
      const card = e.target.closest(".sm-node");
      if (!arranging || !card || !e.isPrimary || e.button !== 0) return;
      e.stopImmediatePropagation();
      camera.interrupt();
      const item = nodes.get(card.dataset.nodeId);
      moving = { item, mode, base: { ...item.base }, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: item.n.x, y: item.n.y,
        scale: camera.getState().scale };
      card.setPointerCapture(e.pointerId);
    }, true);
    stage.addEventListener("wheel", e => {
      if (!moving) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, { capture: true, passive: false });
    stage.addEventListener("pointermove", e => {
      if (moving?.id !== e.pointerId) return;
      const { item, sx, sy, x, y, scale } = moving;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moving.dragged && Math.hypot(dx, dy) <= 6) return;
      moving.dragged = true;
      item.card.classList.add("sm-dragging");
      item.n.x = clamp(x + dx / scale, 8, width - item.n.w - 8);
      item.n.y = clamp(y + dy / scale, 8, height - item.n.h - 8);
      positionNode(item);
      item.incoming.forEach(redraw);
      item.outgoing.forEach(redraw);
    });
    function finishDrag(e) {
      if (moving?.id !== e.pointerId) return;
      const { item, dragged, x, y, mode: dragMode, base } = moving;
      moving = null;
      if (item.card.hasPointerCapture(e.pointerId)) item.card.releasePointerCapture(e.pointerId);
      if (!dragged) return;
      suppressUntil = Date.now() + 120;
      item.card.classList.remove("sm-dragging");
      if (e.type !== "pointerup" || dragMode !== mode || nodes.get(item.n.id) !== item) {
        Object.assign(item.n, { x, y });
        positionNode(item);
        item.incoming.forEach(redraw);
        item.outgoing.forEach(redraw);
        return;
      }
      const { n } = item;
      savePositions({ [n.id]: { dx: n.x - base.x, dy: n.y - base.y } });
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) stage.addEventListener(type, finishDrag);

    function closeSearch() {
      finder.hidden = true;
      (opts.hud?.trigger || searchButton).focus({ preventScroll: true });
    }
    function openSearch() {
      opts.hud?.onSearch();
      closePreview(false);
      finder.hidden = false;
      query.value = "";
      matches();
      if (window.__labFocusSmooth) window.__labFocusSmooth(query, { container: finder });
      else query.focus({ preventScroll: true });
    }
    function matches() {
      results.replaceChildren();
      const term = query.value.trim().toLowerCase().replace(/^§\s*/, "");
      const hits = [];
      for (const { n } of nodes.values()) {
        const fields = [n.secId, n.shortTitle, n.title, n.subtitle, n.chapterId, n.nodeId, n.tags, n.keywords,
          n.blocks?.map(b => b.title), n.summary].flat().filter(Boolean);
        const index = fields.findIndex(field => String(field).toLowerCase().includes(term));
        if (index >= 0) hits.push({ n, index: term && term === n.secId ? -1 : index });
      }
      for (const { n } of hits.sort((a, b) => a.index - b.index).slice(0, 6)) {
        const btn = button(results, "sm-result", "", () => {
          closeSearch();
          hovered = null;
          focusNode(n.id, true);
          select(n.id, true);
        });
        el(btn, "sm-kicker", n.secId);
        el(btn, "sm-cut", n.shortTitle);
      }
      if (!hits.length) el(results, "sm-result", "未找到相关节点");
    }
    query.addEventListener("input", matches);
    query.addEventListener("keydown", e => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      results.querySelector("button")?.click();
    });
    // The mobile dialog also captures Escape, so handle search one level earlier.
    function shortcuts(e) {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || map.closest("[inert]")) return;
      if (e.key === "Escape" && !finder.hidden) closeSearch();
      else if (e.key === "Escape" && (selected || peekId || keyboard || hovered)) closePreview(true);
      else if (e.key === "/" && !e.target.closest("input,textarea,select,[contenteditable]") &&
          (map.contains(e.target) || (map.getBoundingClientRect().bottom > 0 && map.getBoundingClientRect().top < innerHeight))) {
        openSearch();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    }
    document.addEventListener("keydown", shortcuts, true);

    function openNode(item, blockId) {
      if (openTimer) return;
      const { n } = item;
      function enter() {
        openTimer = null;
        map.classList.remove("sm-enter");
        if (opts.onOpenNode) return opts.onOpenNode(n, blockId);
        if (!n.href) return;
        const url = new URL(n.href, document.baseURI);
        if (!["https:", "http:", "file:"].includes(url.protocol)) return;
        if (blockId) url.searchParams.set("node", blockId);
        window.location.assign(url.href);
      }
      if (reduced()) return enter();
      frame.style.perspectiveOrigin = (view.tx + midX(n) * view.scale) + "px " +
        (view.ty + midY(n) * view.scale) + "px";
      map.classList.add("sm-enter");
      openTimer = setTimeout(enter, 190);
    }

    function refreshPreview(item) {
      const { n, state, incoming, missing, locked, progress } = item;
      const memo = preview.querySelector(".sm-memo");
      if (!memo) return;
      if (!drafts.has(n.id) && memo.value === memo.defaultValue) {
        memo.value = memo.defaultValue = item.note;
      }
      preview.querySelector(".sm-kicker").textContent =
        [n.secId, states[state], n.blocks?.length && progress.textContent].filter(Boolean).join("  ");
      const reasons = preview.querySelector(".sm-note");
      reasons.textContent = item.record.reviewReasons?.join("、") || "";
      reasons.hidden = !reasons.textContent;
      const body = preview.querySelector(".sm-related");
      body.replaceChildren();
      if (missing.length) {
        el(body, "sm-kicker", locked ? "先掌握以下前置即可解锁" : "建议先学");
        for (const { a, edge } of missing) {
          const link = button(body, "sm-link", "", () => {
            closePreview(false);
            focusNode(a.n.id);
            a.card.focus({ preventScroll: true });
          });
          link.dataset.prereq = a.n.id;
          el(link, "", a.n.shortTitle);
          el(link, "", edge.reason || edge.label);
          icon(link, "arrow");
        }
      } else if (incoming.some(l => l.a)) {
        const why = incoming.find(l => l.a && l.edge.type === "prereq") || incoming.find(l => l.a);
        el(body, "", why.a.n.shortTitle + " " + (why.edge.reason || why.edge.label || "关联知识"), "p");
      }
      if (n.blocks?.length) el(body, "sm-kicker", "概念块");
      (n.blocks || []).forEach((block, i) => {
        const btn = button(body, "sm-link", "", () => openNode(item, block.id));
        el(btn, "", String(i + 1).padStart(2, "0"));
        el(btn, "", block.title);
        icon(btn, "arrow");
      });
    }

    function renderPreview(item) {
      const { n } = item;
      preview.replaceChildren();
      const row = el(preview, "sm-row");
      el(row, "sm-kicker");
      const fold = button(row, "sm-fold", "收起", () => foldPreview(true));
      fold.setAttribute("aria-expanded", "true");
      fold.setAttribute("aria-controls", preview.id);
      button(row, "sm-close", "关闭预览", () => closePreview(true), "close");
      const body = el(preview, "sm-body", null, "div");
      el(body, "", n.shortTitle, "strong");
      el(body, "sm-note", "", "p");
      if (n.summary || n.subtitle) el(body, "", n.summary || n.subtitle, "p");
      renderBridges(item);
      const memoRow = el(body, "sm-row");
      el(memoRow, "sm-kicker", "节点备忘");
      button(memoRow, "sm-save", "保存", saveNote);
      const memo = el(body, "sm-memo", null, "textarea");
      memo.rows = 2;
      memo.maxLength = 240;
      memo.defaultValue = item.note;
      memo.value = drafts.get(n.id) ?? item.note;
      memo.setAttribute("aria-label", "节点备忘");
      memo.placeholder = "写下疑问或学习提示…";
      memo.addEventListener("input", () => drafts.set(n.id, memo.value));
      // Safari 点按钮时先以空 relatedTarget 触发 blur。按下时标记意图，
      // 不依赖按钮取得焦点。取消、拖出释放和无 click 的手势都要复位。
      let folding = false;
      function endFold() {
        folding = false;
        window.removeEventListener("pointerup", endFold, true);
        window.removeEventListener("pointercancel", endFold, true);
        window.removeEventListener("mouseup", endFold, true);
        clearTimeout(foldTimeout);
      }
      let foldTimeout;
      function beginFold(e) {
        if (e.button !== 0 || e.isPrimary === false) return;
        folding = true;
        window.addEventListener("pointerup", endFold, true);
        window.addEventListener("pointercancel", endFold, true);
        window.addEventListener("mouseup", endFold, true);
        clearTimeout(foldTimeout);
        foldTimeout = setTimeout(endFold, 1500);
      }
      fold.addEventListener("pointerdown", beginFold);
      fold.addEventListener("mousedown", beginFold);
      fold.addEventListener("click", endFold);
      memo.addEventListener("blur", e => {
        if (folding || e.relatedTarget === fold || e.relatedTarget === ear) return;
        saveNote();
      });
      function saveNote() {
        const current = nodes.get(n.id);
        if (!current) return;
        if (memo.value !== current.note && !publish({ notes: { [n.id]: memo.value || null } })) {
          drafts.set(n.id, memo.value);
          return;
        }
        drafts.delete(n.id);
        memo.defaultValue = memo.value;
        markNote(current, memo.value);
      }
      el(body, "sm-related", null, "div");
      refreshPreview(item);
      if (n.href || opts.onOpenNode) icon(button(preview, "sm-open", "进入学习", () => openNode(item)), "arrow");
    }
    // 收起只折出边签，不重建编辑器，也不改变节点选择、滚动位置或聚光。
    function foldPreview(folded) {
      if (!selected) return;
      hovered = null;
      if (folded) {
        ear.hidden = false;
        ear.focus({ preventScroll: true });
      }
      preview.classList.toggle("sm-folded", folded);
      preview.classList.toggle("sm-visible", !folded);
      preview.inert = folded;
      preview.setAttribute("aria-hidden", String(folded));
      if (!folded) {
        preview.querySelector(".sm-fold").focus({ preventScroll: true });
        ear.hidden = true;
      }
      highlight();
    }
    function showPreview(item, located) {
      const left = view.tx + midX(item.n) * view.scale > view.w / 2;
      preview.classList.toggle("sm-left", left);
      preview.classList.remove("sm-folded");
      preview.inert = false;
      ear.hidden = true;
      if (selected) {
        ear.classList.toggle("sm-left", left);
        earCode.textContent = item.meta.querySelector(".sm-code").textContent;
        ear.setAttribute("aria-label", "展开 " + earCode.textContent + " " + item.n.shortTitle + " 预览");
      }
      preview.classList.toggle("sm-located", located);
      preview.setAttribute("aria-label", item.n.shortTitle);
      preview.setAttribute("aria-hidden", "false");
      preview.classList.add("sm-visible");
    }
    function select(id, located = false) {
      const item = nodes.get(id);
      clearTimeout(peekTimer);
      peekId = null;
      hovered = null;
      if (selected !== id) {
        nodes.get(selected)?.card.setAttribute("aria-expanded", "false");
        item.card.setAttribute("aria-expanded", "true");
      }
      selected = active = id;
      renderPreview(item);
      showPreview(item, located);
      highlight();
      preview.querySelector(".sm-close").focus({ preventScroll: true });
      opts.onSelectNode?.(item.n);
    }
    function closePreview(restore) {
      const prior = nodes.get(selected);
      clearTimeout(peekTimer);
      peekId = null;
      clearTimeout(openTimer);
      openTimer = null;
      map.classList.remove("sm-enter");
      prior?.card.setAttribute("aria-expanded", "false");
      selected = null;
      // 主动退出时，回焦只恢复键盘位置，不沿用静止指针和上次方向键的聚光。
      if (restore) {
        active = hovered = keyboard = null;
        pathIds = [];
      }
      if (restore && prior) {
        restoring = true;
        prior.card.focus({ preventScroll: true });
        restoring = false;
      }
      ear.hidden = true;
      preview.classList.remove("sm-visible", "sm-folded");
      preview.inert = true;
      preview.setAttribute("aria-hidden", "true");
      preview.querySelector(".sm-bridges")?.remove();
      if (restore || prior) highlight();
    }

    // 只给自动取景留白，拖动、捏合、缩略图仍共用整块舞台的逻辑坐标。
    function insets() {
      if (!opts.hud) return { top: 0, bottom: 0, feather: 0 };
      const { head } = opts.hud;
      const top = parseFloat(getComputedStyle(head).top) + head.offsetHeight;
      const style = getComputedStyle(map);
      const bottom = parseFloat(style.getPropertyValue("--hud-bottom"));
      const feather = parseFloat(style.getPropertyValue("--hud-feather")) || 0;
      return { top, bottom, feather };
    }
    function frameState(rect, pad, limit) {
      const { top: hud, bottom, feather } = insets();
      const w = stage.clientWidth, top = hud + (w < 720 ? feather : 0);
      const h = stage.clientHeight - top - bottom;
      const scale = Math.min(limit, Math.max(100, w - 2 * pad) / rect.w, Math.max(80, h - 2 * pad) / rect.h);
      return { scale, tx: w / 2 - midX(rect) * scale, ty: top + h / 2 - midY(rect) * scale };
    }
    function frameRect(rect, pad, limit, animate) {
      camera.setState(frameState(rect, pad, limit), animate);
    }
    function framing(initial) {
      const w = stage.clientWidth;
      if (initial && w < 720 && nodes.size) {
        const entry = nodes.get(active) || nodes.get(opts.resumeId?.()) ||
          [...nodes.values()].find(item => !item.incoming.length) || nodes.values().next().value;
        const { n } = entry;
        const group = groups.find(g => g.id === n.groupId);
        // 入口靠边时把空白留给相邻列。
        const s = clamp((w - 40) / 480, .55, .72);
        const { top, bottom, feather } = insets();
        const h = stage.clientHeight - top - bottom;
        // 优先居中整周；长周仍让组头和续读卡同时可见。末排放不下组头时保住续读卡。
        const entryTop = top + feather + 8;
        const low = entryTop - (group?.y ?? n.y) * s;
        const high = top + h - 16 - (n.y + n.h) * s;
        const ty = clamp(top + h / 2 - midY(group || n) * s, low <= high ? low : entryTop - n.y * s, high);
        const x = clamp(midX(n), (w / 2 - 12) / s, width - (w / 2 - 12) / s);
        return { scale: s, tx: w / 2 - x * s, ty };
      }
      return frameState({ x: 0, y: 0, w: width, h: height }, 16, 1.2);
    }
    let fitted;
    function fit(animate = true, initial = false) {
      if (!opts.hud) return camera.fit(animate);
      camera.setState(framing(initial), animate);
      fitted = { ...camera.getState(), initial };
    }
    function refit() {
      if (!fitted || map.closest("[inert]")) return;
      const { scale, tx, ty } = camera.getState();
      if (scale === fitted.scale && tx === fitted.tx && ty === fitted.ty) fit(false, fitted.initial);
    }
    function focusNode(id, animate = true) {
      const item = nodes.get(id);
      if (!item) return;
      active = id;
      frameRect(item.n, 22, 1.32, animate);
      highlight();
    }
    function focusGroup(id, animate = true) {
      const group = groups.find(g => g.id === id);
      if (group) frameRect(group, 16, 1.18, animate);
    }
    function onKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const key = event.key;
      if (key !== "Escape" && event.target.matches("input,textarea")) return;
      if (key === "Escape") closePreview(true);
      else if (key === "+" || key === "=") camera.zoomBy(1.3);
      else if (key === "-") camera.zoomBy(1 / 1.3);
      else if (key === "0") fit();
      else if (stage.contains(event.target) && key.startsWith("Arrow") && nodes.size) {
        const ids = [...nodes.keys()];
        const i = ids.indexOf(event.target.dataset.nodeId || active);
        const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
        const next = ids[i === -1 ? 0 : (i + step + ids.length) % ids.length];
        hovered = null;
        nodes.get(next).card.focus({ preventScroll: true });
      } else return; // 原生 button 的 Enter 与空格触发 click
      event.preventDefault();
      event.stopPropagation();
    }
    stage.addEventListener("focusin", event => {
      const btn = event.target;
      if (restoring || !btn.matches(":focus-visible")) return;
      const group = btn.closest(".sm-group");
      if (group) focusGroup(group.dataset.groupId);
      if (btn.matches(".sm-exam")) {
        const exam = layout.exams.find(e => e.href === btn.getAttribute("href"));
        if (exam) frameRect({ ...exam, h: 32 }, 16, 1.1, true);
      }
      if (!btn.dataset.nodeId) return;
      hovered = null;
      if (peekId) closePreview(false);
      keyboard = btn.dataset.nodeId;
      if (selected && selected !== keyboard) closePreview(false);
      const { x, y, w, h } = nodes.get(keyboard).n;
      const { scale, tx, ty } = view;
      const { top, bottom } = insets();
      if (tx + x * scale < 0 || tx + (x + w) * scale > view.w || ty + y * scale < top ||
          ty + (y + h) * scale > view.h - bottom || scale < .62) focusNode(keyboard);
      else highlight();
    });
    stage.addEventListener("focusout", () => {
      if (keyboard) {
        keyboard = null;
        highlight();
      }
    });
    stage.addEventListener("click", e => {
      if (!e.target.closest("button,a")) closePreview(true);
    });
    map.addEventListener("keydown", onKey);

    // 缩略图和反向点按共享同一内框。视口与底图分层，用屏幕像素绘制。
    const miniPad = 8;
    let miniW = 0, miniH = 0, miniOrigin;
    const windowSize = {};
    function syncMiniBase() {
      if (miniW <= 0 || miniH <= 0) return;
      miniWorld.setAttribute("transform", `translate(${miniPad} ${miniPad}) scale(${miniW / width} ${miniH / height})`);
    }
    function measureMini() {
      miniOrigin = null;
      miniW = mini.clientWidth - 2 * miniPad;
      miniH = mini.clientHeight - 2 * miniPad;
      syncMiniBase();
      if (view) syncWindow(true);
    }
    const miniObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureMini) : null;
    if (miniObserver) miniObserver.observe(mini);
    else window.addEventListener("resize", measureMini);
    function invalidateMini() { miniOrigin = null; }
    window.addEventListener("scroll", invalidateMini, true);
    window.addEventListener("resize", invalidateMini);
    window.visualViewport?.addEventListener("scroll", invalidateMini);
    window.visualViewport?.addEventListener("resize", invalidateMini);
    function moveMini(e) {
      if (!miniOrigin) {
        const r = mini.getBoundingClientRect();
        miniOrigin = { x: r.left + mini.clientLeft + miniPad, y: r.top + mini.clientTop + miniPad };
      }
      const x = (e.clientX - miniOrigin.x) / miniW * width;
      const y = (e.clientY - miniOrigin.y) / miniH * height;
      camera.focusPoint(clamp(x, 0, width), clamp(y, 0, height), null, false, e.type === "pointermove");
    }
    mini.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      miniDrag = e.pointerId;
      miniOrigin = null;
      mini.setPointerCapture(miniDrag);
      moveMini(e);
    });
    mini.addEventListener("pointermove", e => { if (miniDrag === e.pointerId) moveMini(e); });
    mini.addEventListener("lostpointercapture", () => {
      miniDrag = null;
      camera.flushInput();
    });

    // 夹边时可见范围会连续变化。小幅变化只变换已有纹理，停稳后按实际尺寸重绘，
    // 使圆角、1.5px 描边和点径恢复原精度。大幅缩放中途也更新基准，避免过度拉伸。
    function needsRaster(base, value, settled) {
      return settled ? base !== value : !base || value < base * .8 || value > base * 1.2;
    }
    function drawWindowAxis(size, offset, extent, full, span, settled) {
      const start = clamp(-offset / full, 0, 1) * span;
      const end = clamp((extent - offset) / full, 0, 1) * span;
      // 两侧各留 1.5px 容纳描边和子像素取整，极限放大时保留可辨认的最小窗口。
      const length = clamp(Math.round((end - start) * 100) / 100, 10, span - 3);
      if (needsRaster(windowSize[size], length, settled)) {
        windowSize[size] = length;
        viewport.style[size] = length + "px";
      }
      const pos = miniPad + clamp((start + end - length) / 2, 1.5, span - 1.5 - length);
      return { pos, ratio: length / windowSize[size] };
    }

    function syncWindow(settled = false) {
      if (miniW <= 0 || miniH <= 0) return;
      const { scale, tx, ty, w, h } = view;
      const x = drawWindowAxis("width", tx, w, width * scale, miniW, settled);
      const y = drawWindowAxis("height", ty, h, height * scale, miniH, settled);
      viewport.style.transform = `translate3d(${x.pos}px,${y.pos}px,0) scale(${x.ratio},${y.ratio})`;
    }

    function capLabel(label) {
      capped.add(label);
      if (cap != null) label.style.setProperty("--sm-cap", cap);
    }

    function syncGrid(layer, period, x, y, settled) {
      if (needsRaster(layer.period, period, settled)) {
        layer.period = period;
        layer.style.backgroundSize = period + "px " + period + "px";
      }
      const wrap = v => v - Math.ceil(v / period) * period;
      layer.style.transform = `translate3d(${wrap(x)}px,${wrap(y)}px,0) scale(${period / layer.period})`;
    }
    function syncBackground(settled = false) {
      const { scale, tx, ty } = view;
      if (!astro) {
        const unit = 15 + scale * 9;
        syncGrid(grids[0], unit, tx * .36, ty * .36, settled);
        syncGrid(grids[1], unit * 4, tx * .6, ty * .6, settled);
      }
      syncWindow(settled);
    }

    // 相机回调只改固定数量的视口属性，LOD 在回退方向保留 0.04 滞回区。
    function syncView(scale, tx, ty, { w, h }) {
      if (w > 0) lastWidth = w;
      view = { scale, tx, ty, w, h };
      if (centerText) {
        const action = w >= 720 ? "center" : width * scale <= w - 30 ? "focus" : "all";
        if (center.dataset.action !== action) {
          center.dataset.action = action;
          centerText.textContent = action === "center" ? "回中" : action === "focus" ? "聚焦" : "全览";
          center.setAttribute("aria-label", action === "focus" ? "聚焦当前学习区" : "全图居中");
        }
      }
      // 标签高约 33 个逻辑像素。放大时限制屏幕尺寸，极矮视口内不超过画布的 15%。
      const nextCap = Math.min(1, h * .15 / 33) / Math.max(scale, 1);
      if (cap !== nextCap) {
        cap = nextCap;
        for (const label of capped) label.style.setProperty("--sm-cap", cap);
      }
      const next = scale >= (lod === 2 ? 1.01 : 1.05) ? 2 : scale >= (lod ? .58 : .62) ? 1 : 0;
      if (next !== lod) {
        lod = next;
        map.dataset.lod = String(lod);
      }
      const nextOverview = overview ? scale <= .25 : scale < .21;
      if (overview !== nextOverview) {
        overview = nextOverview;
        world.classList.toggle("sm-overview", overview);
      }
      astro?.sync(scale, tx, ty);
      syncBackground();
    }

    setOverlay(opts.overlay || opts.userOverlay || graphData.userOverlay);
    setExamFilter(scope);
    updateFilterMark();
    if (!miniObserver) measureMini();
    const initialState = opts.hud && (opts.camera || (stage.clientWidth >= 720 && nodes.has(active)
      ? frameState(nodes.get(active).n, 22, 1.32) : framing(true)));
    camera = window.__labPanZoom(stage, world, {
      vectorWorld: true, initialState, fitState: opts.hud ? () => framing(false) : null,
      natW: width, natH: height, minScale: .02, maxScale: 2.8, maxFitScale: 1.2, pad: 16, onFrame: syncView,
      onSettle: () => syncBackground(true),
      onChange(scale, tx, ty) {
        // 按钮推镜只提交一次目标读数，逐帧跟随合成矩阵时不改文字。
        const text = Math.round(scale * 100) + "%";
        if (scaleText.textContent !== text) scaleText.textContent = text;
        opts.onCameraChange?.({ scale, tx, ty });
      },
    });
    const fitObserver = opts.hud && window.ResizeObserver ? new ResizeObserver(refit) : null;
    if (fitObserver) {
      fitObserver.observe(stage);
      fitObserver.observe(opts.hud.head);
    }
    if (opts.hud) {
      if (!opts.camera && (stage.clientWidth < 720 || !nodes.has(active))) fitted = { ...camera.getState(), initial: true };
    } else if (nodes.has(active)) focusNode(active, false);
    else if (camera.getState().scale < .28 && nodes.size) {
      const first = nodes.values().next().value.n;
      const group = groups.find(g => g.id === first.groupId);
      if (group && (view.w - 32) / group.w >= .62) focusGroup(group.id, false);
      else camera.focusPoint(Math.max(midX(first), view.w / 1.96 - 32), midY(first), .98, false);
    }
    nodes.get(opts.justLitId)?.card.classList.add("sm-pulse");
    const readyFrame = requestAnimationFrame(() => map.classList.add("sm-ready"));

    const controller = {
      updateMastery, setFog, setExamFilter, setOverlay, setLayoutMode, setBridges, focusNode, focusGroup,
      highlightPath(nodeIds) {
        pathIds = Array.from(nodeIds || []).filter(id => nodes.has(id));
        highlight();
      },
      fit, getCameraState: () => ({ ...camera.getState(), narrow: lastWidth < 720 }),
      dismissSearch() { finder.hidden = true; },
      restoreCameraState(state) { camera.setState(state, false); },
      destroy() {
        cancelAnimationFrame(readyFrame);
        clearTimeout(openTimer);
        clearTimeout(peekTimer);
        paletteObserver.disconnect();
        miniObserver?.disconnect();
        fitObserver?.disconnect();
        window.removeEventListener("resize", measureMini);
        window.removeEventListener("scroll", invalidateMini, true);
        window.removeEventListener("resize", invalidateMini);
        window.visualViewport?.removeEventListener("scroll", invalidateMini);
        window.visualViewport?.removeEventListener("resize", invalidateMini);
        astro?.destroy();
        document.removeEventListener("keydown", shortcuts, true);
        clearTimeout(switchTimer);
        camera.destroy();
        modes.remove();
        filters.remove();
        tools.remove();
        map.remove();
        if (instances.get(hostEl) === controller) instances.delete(hostEl);
      },
    };
    instances.set(hostEl, controller);
    return controller;
  }
  window.__labSkillMap = { mount };
}
export const SKILL_MAP_JS = `(${installSkillMap.toString()})((${createLayoutEngine.toString()})(), ${observatory.toString()});`;
