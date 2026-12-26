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
.sm-hud button,.sm-map .sm-close{
  min-width:36px;min-height:36px;padding:0 10px;justify-content:center;gap:6px;
  border-radius:var(--sm-pill);white-space:nowrap;transition:background-color 160ms var(--sm-ease),color 160ms;
}
.sm-hud button:hover,.sm-map .sm-close:hover,.sm-map .sm-link:hover{background:var(--lab-surface-3)}
.sm-filters [aria-pressed="true"],.sm-map .sm-open{background:var(--sm-action);color:var(--on-accent)}
.sm-switch{width:28px;height:17px;border-radius:var(--sm-pill);background:var(--ink2);padding:3px}
.sm-switch::before{content:"";width:11px;height:11px;border-radius:inherit;background:var(--lab-surface);transition:transform 180ms var(--sm-ease)}
[aria-checked="true"] .sm-switch{background:var(--accent)}
[aria-checked="true"] .sm-switch::before{background:var(--on-accent);transform:translateX(11px)}
.sm-scale{width:5ch;white-space:nowrap;text-align:center;font:700 12px/1 var(--round);font-variant-numeric:tabular-nums}
.sm-frame{position:relative;display:flex;flex:1;min-height:0;overflow:hidden;perspective:950px}
.sm-map .sm-stage{min-height:0;overflow:clip;background:transparent;outline-offset:-4px}
.sm-sky,.sm-dots{position:absolute;inset:0;pointer-events:none}
.sm-dots{
  background-image:radial-gradient(circle,var(--sm-hair) .9px,transparent 1.15px),
    radial-gradient(circle,color-mix(in srgb,var(--accent) 32%,transparent) 1.3px,transparent 1.6px);
}
/* 领地与节点共用逻辑坐标，连线路径独立为一个 SVG 图层。 */
.sm-world{font-size:calc(16px * var(--pz-ss,1));line-height:1.25}
.sm-group,.sm-map .sm-node,.sm-label,.sm-wires{position:absolute}
.sm-group,.sm-branch{
  --tone:var(--accent);border:1px solid color-mix(in srgb,var(--tone) 20%,transparent);border-radius:1.5em;
  background:linear-gradient(160deg,color-mix(in srgb,var(--tone) 8%,transparent),transparent),
    color-mix(in srgb,var(--lab-surface) 36%,transparent);
}
.sm-watermark{position:absolute;right:.1em;top:-.06em;opacity:.09;color:var(--tone);font:900 4.8em/1 var(--round);pointer-events:none}
.sm-branch{position:absolute;pointer-events:none;border:0;background:radial-gradient(ellipse closest-side,
  color-mix(in srgb,var(--tone) 16%,transparent),transparent)}
.sm-branch-name{position:absolute;color:var(--tone);font-size:.87em;font-weight:800;letter-spacing:.08em;white-space:nowrap}
.sm-group .sm-head{
  position:relative;display:flex;align-items:center;gap:.52em;max-width:100%;padding:1.15em 1.35em;
  z-index:1;border-radius:inherit;font-weight:750;font-size:1.07em;
}
.sm-head:hover{color:var(--tone)}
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
.sm-lit .sm-flow,.sm-hot .sm-flow{opacity:.3;animation:sm-current 2.5s linear infinite}
.sm-hot .sm-flow{opacity:.72;animation-duration:1.3s}
@keyframes sm-current{to{stroke-dashoffset:-64}}
.sm-label{
  z-index:3;opacity:0;max-width:12em;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;pointer-events:none;transform:translate(-50%,-50%);padding:.25em .58em;border-radius:var(--sm-pill);
  color:var(--ink2);background:var(--lab-surface);font-size:.7em;font-weight:700;box-shadow:0 0 0 1px var(--sm-hair);
}
.sm-label.sm-hot{opacity:1;color:var(--accent);background:var(--accent-soft)}
.sm-map .sm-exam{
  position:absolute;display:flex;justify-content:center;text-decoration:none;align-items:flex-start;
  color:var(--accent);font-weight:800;
}
.sm-exam::before{content:"";position:absolute;height:100%;border-left:.12em dashed currentColor;opacity:.42}
.sm-exam span{position:relative;padding:.72em .45em;border-radius:var(--sm-pill);writing-mode:vertical-rl;
  background:var(--lab-surface);border:1px solid currentColor;box-shadow:var(--sm-shadow);letter-spacing:.18em}
.sm-map .sm-node{
  --tone:var(--accent);left:0;top:0;display:flex;flex-direction:column;justify-content:center;gap:.38em;
  padding:0 1.05em;background:var(--lab-surface);border:var(--sm-edge);border-radius:.8em;box-shadow:var(--sm-shadow);
}
.sm-node::before{content:"";position:absolute;left:0;top:14%;height:72%;width:.1875em;border-radius:.2em;background:var(--tone)}
.sm-map.sm-switching .sm-node{transition:transform 320ms var(--sm-ease),opacity 185ms var(--sm-ease)}
.sm-switching :is(.sm-wires,.sm-group,.sm-branch,.sm-bridge){animation:sm-appear 320ms var(--sm-ease)}
@keyframes sm-appear{0%,35%{opacity:0}}
.sm-map.sm-editing .sm-node{cursor:grab}
.sm-map .sm-node.sm-dragging{cursor:grabbing;z-index:4;transition:none}
.sm-map .sm-bridge{position:absolute;z-index:2;display:flex;align-items:center;gap:.4em;font-size:.73em;padding:.38em .75em;
  background:var(--lab-surface);color:var(--accent);border:1px solid currentColor;border-radius:var(--sm-pill);
  text-decoration:none;box-shadow:0 0 1em color-mix(in srgb,currentColor 20%,transparent)}
.sm-reason{position:absolute;top:110%;left:0;min-width:15em;padding:.65em;background:var(--lab-surface);
  box-shadow:var(--sm-shadow);border-radius:.5em;color:var(--ink);visibility:hidden}
.sm-bridge:is(:hover,:focus-visible){z-index:5}
.sm-bridge:is(:hover,:focus-visible) .sm-reason{visibility:visible}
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
.sm-node.sm-pulse::after{
  content:"";position:absolute;inset:-.2em;border:.18em solid var(--accent);border-radius:inherit;
  opacity:0;animation:sm-pulse 950ms var(--sm-ease) 2;pointer-events:none;
}
@keyframes sm-pulse{from{opacity:.9;transform:scale(.98)}to{opacity:0;transform:scale(1.21)}}
.sm-row,.sm-meta{gap:.45em;width:100%;min-width:0}
.sm-row{font-weight:800}
.sm-node > .sm-sub{width:100%;font-size:.77em}
.sm-node .sm-row{font-size:1.08em}
.sm-code{margin-right:auto;font:700 1.1em/1 ui-monospace,monospace;letter-spacing:.04em}
.sm-week{padding:.2em .45em;border-radius:.4em;background:var(--lab-surface-3);color:var(--ink2)}
.sm-map[data-layout="week"] .sm-week{display:none}
.sm-port{
  pointer-events:none;position:absolute;top:50%;left:0;width:.62em;height:.62em;border-radius:50%;box-shadow:0 0 0 .22em color-mix(in srgb,var(--tone) 13%,transparent);
  transform:translate(-50%,-50%);border:.14em solid var(--tone);background:var(--lab-surface);
}
.sm-port.sm-out{left:100%;background:var(--tone);box-shadow:inset 0 0 0 .08em var(--lab-surface)}
.sm-meta{font-size:.71em;font-weight:700;color:var(--tone);white-space:nowrap;overflow:hidden}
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
.sm-map[data-lod="0"] .sm-head{font-size:1.35em;padding:.85em .75em}
.sm-map[data-lod="0"] .sm-node{box-shadow:none;gap:.25em}
.sm-map[data-lod="0"] .sm-row{font-size:1.28em}
.sm-map[data-lod="0"] :is(.sm-sub,.sm-blocks){display:none}
.sm-map[data-lod="0"] .sm-meta{font-size:1em}
.sm-map[data-lod="0"] .sm-wire{stroke-width:3.6}
.sm-map[data-lod="0"] .sm-label{font-size:1.08em}
.sm-map[data-lod="0"] .sm-branch-name{font-size:1.38em}
.sm-map[data-lod="0"] .sm-branch{opacity:.8}
.sm-overview .sm-node .sm-row,.sm-overview .sm-node .sm-veil,.sm-overview .sm-note-mark{visibility:hidden}
.sm-overview .sm-node .sm-meta{position:absolute;inset:0;justify-content:center}
.sm-overview .sm-meta > :not(.sm-code){display:none}
.sm-overview .sm-code{font-size:2em;margin:0}
.sm-map .sm-overview .sm-head{font-size:1.72em;padding:.62em}
.sm-overview .sm-head :is(.sm-count,.sm-ring){display:none}
.sm-map .sm-overview .sm-wire.sm-trunk{stroke-width:6}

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
.sm-mini .sm-window{fill:var(--accent);fill-opacity:.1;opacity:1;stroke:var(--accent);stroke-width:2;vector-effect:non-scaling-stroke}
.sm-preview{
  position:absolute;top:12px;right:12px;width:min(344px,calc(100% - 24px));max-height:calc(100% - 24px);
  display:flex;flex-direction:column;padding:12px 16px 16px;border-radius:var(--sm-radius);border:var(--sm-edge);
  opacity:0;visibility:hidden;transform:translateY(9px) scale(.98);transform-origin:var(--sm-origin,0 25%);
  transition:opacity 170ms var(--sm-ease),transform 200ms var(--sm-ease),visibility 0s 200ms;
}
.sm-preview.sm-left{left:12px;right:auto;--sm-origin:100% 25%}
.sm-preview.sm-visible{opacity:1;visibility:visible;transform:none;transition-delay:0s}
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
  .sm-frame .sm-preview{top:auto;bottom:8px;left:8px;width:calc(100% - 16px);max-height:54%;--sm-origin:50% 0}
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
.sm-sky,.sm-reticle{display:none}
@media screen{
  body.xa.xa-night[data-palette="astrolabe"] .sm-stage{
    background:var(--astro-sky);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-dots{visibility:hidden}
  body.xa.xa-night[data-palette="astrolabe"] .sm-sky{
    display:block;overflow:hidden;color:var(--astro-gold);
  }
  .sm-sky *,.sm-reticle,.sm-reticle *{pointer-events:none}
  .sm-sky > *{
    position:absolute;left:calc(var(--tile-w) / -2);top:calc(var(--tile-h) / -2);
    width:calc(100% + var(--tile-w));height:calc(100% + var(--tile-h));
    transform-origin:calc(var(--tile-w) / 2) calc(var(--tile-h) / 2);
  }
  .sm-nebula{
    background:
      radial-gradient(ellipse 32% 42% at 61% 62%,#475eb44d,transparent),
      radial-gradient(ellipse 26% 34% at 27% 26%,#d4944d20,transparent);
    background-size:var(--tile-w) var(--tile-h);
  }
  .sm-twinkle{opacity:.72}
  @keyframes astro-twinkle{0%,100%{opacity:.42}50%{opacity:.94}}
  @keyframes astro-orbit{to{transform:rotate(1turn)}}
  @keyframes astro-current{to{stroke-dashoffset:-104}}
  @keyframes astro-lock{from{opacity:0}}
  html[data-motion="off"] .sm-sky > *{transform:none!important}
  @media (prefers-reduced-motion:reduce){
    .sm-sky > *{transform:none!important}
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-map{
    --sm-hair:var(--astro-grid);
    --sm-paper:#141d36ec;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-group{
    background:linear-gradient(160deg,#23385557,#151d3224);border-color:#abcff832;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state]{
    --tone:var(--astro-cyan);--halo:#81e2e330;--relief:0 .36em .9em #03081580;
    background:#151f38;background-image:var(--astro-glass);
    border-color:var(--tone);
    box-shadow:inset 0 0 0 1px var(--astro-grid),var(--relief),0 0 1.2em var(--halo);
  }
  @supports (backdrop-filter:blur(8px)) or (-webkit-backdrop-filter:blur(8px)){
    body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state]{
      background-color:transparent;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);
    }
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
    --tone:#a7b8da;--halo:transparent;border-style:dashed;border-color:#6378a7;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="learning"]::after{
    content:"";position:absolute;top:-1px;left:12%;width:76%;height:2px;pointer-events:none;
    background:linear-gradient(90deg,transparent,#c8ffff 50%,transparent);
    box-shadow:0 0 .6em var(--astro-cyan);border-radius:50%;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="mastered"]{
    --tone:var(--astro-gold);--halo:#edb45d52;
    background-image:linear-gradient(135deg,#edc47c1c,transparent 58%),var(--astro-glass);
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
  body.xa.xa-night[data-palette="astrolabe"] .sm-reticle{
    display:block;position:absolute;left:-18%;top:-33%;width:136%;height:166%;max-width:none;
    color:var(--astro-gold);fill:none;stroke:currentColor;animation:astro-lock 180ms var(--sm-ease);
    /* 挖去卡片本体，缩放、拖动与切布局时刻度均不穿过文字。 */
    clip-path:polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,12% 18%,12% 82%,88% 82%,88% 18%,12% 18%);
  }
  .sm-reticle g{transform-origin:center;animation:astro-orbit 72s linear infinite}
  .sm-reticle .sm-vernier{animation:astro-orbit 48s linear infinite reverse}
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot{stroke:var(--astro-cyan)}
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot > path:first-child{
    filter:drop-shadow(0 0 2.5px #81e2e380);
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot .sm-flow{
    stroke:var(--astro-gold);opacity:1;stroke-width:4;stroke-dasharray:9 9 2 32;
    animation:astro-current 2.9s linear infinite;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot.sm-upstream{stroke:var(--astro-gold)}
  body.xa.xa-night[data-palette="astrolabe"] .sm-wire.sm-hot.sm-upstream .sm-flow{stroke:var(--astro-cyan)}
  @media (prefers-reduced-motion:no-preference){
    .sm-twinkle{animation:astro-twinkle var(--period) ease-in-out infinite}
    body.xa.xa-night[data-palette="astrolabe"] .sm-node[data-state="learning"]::after{
      animation:astro-glint 5.8s ease-in-out infinite;
    }
    @keyframes astro-glint{
      0%,100%{opacity:.44;transform:translateX(-22%) scaleX(.42)}
      50%{opacity:1;transform:translateX(22%) scaleX(.52)}
    }
  }
}
@media print{
  body.xa.xa-night[data-palette="astrolabe"] .sm-map{
    --syn-fn:#222;--syn-str:#222;--syn-kw:#222;--syn-num:#222;
  }
  body.xa.xa-night[data-palette="astrolabe"] .sm-map .sm-muted{opacity:1}
  body.xa.xa-night[data-palette="astrolabe"] :is(.sm-sky,.sm-reticle,.sm-dots,.sm-flow,.sm-mini,.sm-hud,.sm-preview){display:none!important}
  body.xa.xa-night[data-palette="astrolabe"] :is(.sm-map,.sm-stage,.sm-node,.sm-label,.sm-group){
    background:white!important;color:black!important;box-shadow:none!important;
  }
}
html[data-motion="off"] .sm-map *,html[data-motion="off"] .sm-map *::before,html[data-motion="off"] .sm-map *::after{
  animation:none!important;transition:none!important;
}
@media (prefers-reduced-motion:reduce){
  .sm-map *,.sm-map *::before,.sm-map *::after{animation:none!important;transition:none!important}
}
`;

// 用函数源码内联，图谱与用户便签仅通过 DOM 文本节点写入。
function installSkillMap({ layoutGraph, routeEdge, ports }) {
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

  // 星穹按视口平铺。平移每超过半个周期就回卷一格，超长课程也不需要世界尺寸的位图。
  function observatory(sky, uid) {
    const layers = [];
    function layer(item, depth, w, h) {
      item.style.setProperty("--tile-w", w + "px");
      item.style.setProperty("--tile-h", h + "px");
      layers.push({ item, depth, w, h });
      return item;
    }
    function tile(root, name, w, h, seconds) {
      const id = uid + "-" + name;
      const pattern = svg(root, "pattern", { id, width: w, height: h, patternUnits: "userSpaceOnUse" });
      const field = svg(root, "rect", { width: "100%", height: "100%", fill: "url(#" + id + ")" });
      if (seconds) {
        field.classList.add("sm-twinkle");
        field.style.setProperty("--period", seconds + "s");
      }
      return pattern;
    }

    layer(el(sky, "sm-nebula"), .12, 1080, 760);
    const stars = layer(svg(sky, "svg", { class: "sm-stars" }), .28, 640, 492);
    const dust = tile(stars, "dust", 640, 492);
    // 固定种子，按亮度合并为三条点路径。只有亮星分组做透明度呼吸。
    let seed = 9217;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (const [count, size, color] of [[185, 1, "#cedaff80"], [60, 1.5, "#adf3f493"], [22, 2, "#ffe0a8bd"]]) {
      let d = "";
      for (let i = 0; i < count; i++) d += "M" + Math.floor(random() * 640) + " " + Math.floor(random() * 492) + "h.01";
      svg(dust, "path", { d, stroke: color, "stroke-width": size, "stroke-linecap": "round" });
    }
    for (const [i, seconds] of [4.8, 6.3, 7.6].entries()) {
      const lights = tile(stars, "light" + i, 640, 492, seconds);
      const fill = i === 1 ? "var(--astro-cyan)" : "#ffdfa5";
      for (const [x, y] of [[53 + 203 * i, 97 + 52 * i], [216 + 174 * i, 430 - 69 * i]]) {
        svg(lights, "circle", { cx: x, cy: y, r: 5, fill, opacity: .09 });
        svg(lights, "path", { d: "M" + x + " " + y + "m0-7 1 6 5 1-5 1-1 7-1-7-5-1 5-1Z", fill });
      }
    }

    const grid = layer(svg(sky, "svg", { class: "sm-graticule" }), .45, 960, 640);
    const chart = tile(grid, "grid", 960, 640);
    const arcs = svg(chart, "g", { fill: "none", "stroke-width": .72 });
    for (const x of [80, 240, 400, 560, 720, 880]) {
      svg(arcs, "path", { d: "M" + x + " 0c-70 107-70 213 0 320s70 213 0 320",
        stroke: "var(--astro-cyan)", opacity: .16 });
    }
    for (const y of [80, 240, 400, 560]) {
      const ruled = y === 80 || y === 400;
      let d = "", ticks = "";
      for (let x = 0; x <= 960; x += 8) {
        const angle = x * Math.PI / 480;
        const v = (y + 64 * Math.sin(angle)).toFixed(2);
        d += (x ? "L" : "M") + x + " " + v;
        if (!ruled || x % 16 || x === 960) continue;
        const length = x % 80 ? 3 : 7;
        ticks += "M" + x + " " + v + "l" + (-.42 * Math.cos(angle) * length).toFixed(2) + " " + length;
        if (x % 240 === 80) {
          svg(chart, "text", { x: x + 5, y: v - 7, fill: "currentColor", "font-size": 10,
            opacity: .58 }).textContent = (x - 80) / 8 + "°";
          svg(chart, "path", { d: "M" + x + " " + v + "m0-4 3 4-3 4-3-4Z", fill: "currentColor", opacity: .55 });
        }
      }
      svg(arcs, "path", { d: d + ticks, stroke: ruled ? "currentColor" : "var(--astro-cyan)", opacity: ruled ? .32 : .14 });
    }

    // 仅一枚游标，随焦点迁移。与节点共用局部坐标，天然跟随拖动及布局过渡。
    const reticle = svg(document.createDocumentFragment(), "svg", {
      class: "sm-reticle", viewBox: "-150 -150 300 300", preserveAspectRatio: "none", "aria-hidden": true,
    });
    const dial = svg(reticle, "g", {});
    svg(dial, "circle", { r: 136, opacity: .68 });
    svg(dial, "circle", { r: 140, pathLength: 360, "stroke-width": 6, "stroke-dasharray": ".45 2.55", opacity: .76 });
    svg(dial, "circle", { r: 142, pathLength: 360, "stroke-width": 12, "stroke-dasharray": ".8 14.2" });
    const cursor = svg(reticle, "g", { class: "sm-vernier" });
    svg(cursor, "circle", { r: 126, pathLength: 360, "stroke-dasharray": "34 11", opacity: .7 });
    for (const angle of [0, 90, 180, 270]) {
      svg(cursor, "path", { d: "M-5-132H5L0-121Z M-13-128v-5 M13-128v-5", fill: "currentColor", transform: "rotate(" + angle + ")" });
    }

    const wrap = (v, period) => v - Math.round(v / period) * period;
    return {
      sync(scale, tx, ty) {
        for (const { item, depth, w, h } of layers) {
          const z = 1 + scale * depth * .46;
          const x = wrap(tx * depth, w * z), y = wrap(ty * depth, h * z);
          item.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + z + ")";
        }
      },
      lock(card) {
        if (!card) reticle.remove();
        else if (reticle.parentNode !== card) card.append(reticle);
      },
      destroy() {
        reticle.remove();
        sky.replaceChildren();
      },
    };
  }

  function mount(hostEl, graphData, opts = {}) {
    instances.get(hostEl)?.destroy();
    const uid = "sm-" + ++serial;
    const layouts = { ...graphData.layouts };
    layouts.week ||= graphData.width ? graphData : layoutGraph(graphData, { userOverlay: {} });
    const metadata = new Map((graphData.nodes || layouts.week.nodes).map(n => [n.id, n]));
    const weeks = new Map(layouts.week.groups.map((g, i) => [g.id, "W" + (i + 1)]));
    let mode = (opts.layoutMode ?? opts.overlay?.layoutMode) === "tree" ? "tree" : "week";
    let layout, groups, overlay, moving, switchTimer, publishing, suppressUntil = 0;
    let bridges = opts.bridges || [], showBridges = opts.showBridges ?? true;
    let arranging = false;
    const nodes = new Map(), edges = [], territories = [];
    let mastery = opts.masteryMap, fog = !!opts.fog;
    let scope = Object.hasOwn(scopes, opts.examFilter) ? opts.examFilter : "all";
    let active = opts.activeId || opts.justLitId, hovered, selected, keyboard;
    let pathIds = [], width, height, camera, lod, openTimer, miniDrag, restoring, cameraFrame;
    const map = el(hostEl, "sm-map", null, "section");
    map.setAttribute("aria-label", graphData.title || "技能树");
    const hud = el(map, "sm-hud", null, "div");
    const modes = el(hud, "sm-modes");
    modes.setAttribute("data-slide-group", "");
    modes.setAttribute("data-slide-clip", "");
    modes.setAttribute("role", "group");
    modes.setAttribute("aria-label", "画布布局");
    for (const [key, name] of [["week", "周次流图"], ["tree", "知识树"]]) {
      button(modes, "sm-mode", name, () => setLayoutMode(key)).dataset.mode = key;
    }
    const tools = el(hud, "sm-tools");
    const searchButton = button(tools, "sm-find", "搜索节点 (/)", openSearch, "search");
    const arrange = button(tools, "sm-arrange", "整理布局", () => {
      arranging = !arranging;
      arrange.setAttribute("aria-pressed", String(arranging));
      map.classList.toggle("sm-editing", arranging);
      reset.hidden = !arranging;
      closePreview(false);
    });
    arrange.setAttribute("aria-pressed", "false");
    const reset = button(tools, "sm-reset", "复原默认", () => savePositions({}, true));
    reset.hidden = true;
    const filters = el(hud, "sm-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "考纲与复盘");
    for (const [key, name] of Object.entries(scopes)) {
      button(filters, "sm-filter", name, () => setExamFilter(key)).dataset.scope = key;
    }
    const actions = el(hud, "sm-actions");
    const toggle = button(actions, "sm-fog", "闯关迷雾", () => setFog(!fog));
    toggle.setAttribute("role", "switch");
    toggle.prepend(el(toggle, "sm-switch"));
    button(actions, "sm-zoom", "缩小", () => camera.zoomBy(1 / 1.3), "minus");
    const scaleText = el(actions, "sm-scale");
    button(actions, "sm-zoom", "放大", () => camera.zoomBy(1.3), "plus");
    button(actions, "sm-fit", "全图居中", () => camera.fit(), "fit");

    const frame = el(map, "sm-frame", null, "div");
    const stage = el(frame, "pz-stage sm-stage", null, "div");
    stage.tabIndex = 0;
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", "方向键切换节点，回车预览，加减号缩放，0 全图居中");
    const dots = el(stage, "sm-dots");
    const sky = el(stage, "sm-sky");
    sky.setAttribute("aria-hidden", "true");
    let astro;
    function syncPalette() {
      const enabled = document.body.matches('body.xa.xa-night[data-palette="astrolabe"]');
      if (enabled === !!astro) return;
      astro?.destroy();
      astro = enabled ? observatory(sky, uid) : null;
      if (camera) {
        const { scale, tx, ty } = camera.getState();
        syncView(scale, tx, ty);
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
    const mini = svg(frame, "svg", { class: "sm-mini", "aria-hidden": true, preserveAspectRatio: "none" });
    const preview = el(frame, "sm-preview", null, "aside");
    preview.id = uid + "-preview";
    preview.setAttribute("role", "dialog");
    preview.setAttribute("aria-modal", "false");
    preview.setAttribute("aria-hidden", "true");
    let viewport;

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
      svg(mini, "rect", { class: "sm-region", x: g.x, y: g.y, width: g.w, height: g.h, rx: 36 });
      el(box, "sm-watermark", weeks.get(g.id));
      const head = button(box, "sm-head", "", () => focusGroup(g.id));
      head.setAttribute("data-no-press", "");
      el(head, "sm-ring");
      el(head, "sm-cut", g.title);
      const count = el(head, "sm-count");
      box.addEventListener("dblclick", event => {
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
      for (const [i, portal] of item.portals.entries()) place(portal, n.x + 4, n.y + n.h + 5 + i * 29);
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
        card.addEventListener("pointerenter", e => {
          if (e.pointerType === "touch" || e.buttons || moving || map.classList.contains("sm-switching")) return;
          hovered = n.id;
          highlight();
        });
        card.addEventListener("pointerleave", () => {
          if (hovered !== n.id) return;
          hovered = null;
          highlight();
        });
      }
      card.replaceChildren();
      card.style.setProperty("--field", fields.get(n.id) || fields.get(n.groupId) || "var(--ink2)");
      card.style.width = n.w / 16 + "em";
      card.style.height = n.h / 16 + "em";
      const meta = el(card, "sm-meta");
      el(meta, "sm-code", (n.kind === "lab" ? "LAB " : "§") + (n.secId || ""));
      el(meta, "sm-ring");
      const cells = el(meta, "sm-blocks");
      for (const block of n.blocks || []) el(cells, "", null, "i");
      const progress = el(meta, "");
      el(meta, "sm-week", weeks.get(n.groupId));
      el(el(card, "sm-row"), "sm-cut", n.shortTitle);
      const sub = n.subtitle || n.tags?.join(" · ");
      if (sub) el(card, "sm-sub sm-cut", sub);
      el(card, "sm-port");
      el(card, "sm-port sm-out");
      const dot = svg(mini, "rect", { width: n.w, height: n.h, rx: 16 });
      const entry = { n, card, cells, progress, dot, portals: [], incoming: [], outgoing: [] };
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
      if (!opts.onLayoutModeChange) publish(overlay);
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
      overlay = next || {};
      const switching = camera && ["tree", "week"].includes(overlay.layoutMode) && mode !== overlay.layoutMode;
      if (switching) {
        closePreview(false);
        mode = overlay.layoutMode;
        transition();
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
        const x = base.x + (Number.isFinite(pos.dx) ? pos.dx : 0);
        const y = base.y + (Number.isFinite(pos.dy) ? pos.dy : 0);
        const n = { ...metadata.get(source.id), ...source, x, y, w: source.w || 228, h: source.h || 92 };
        width = Math.max(width, x + n.w + 8);
        height = Math.max(height, y + n.h + 8);
        list.set(n.id, { n, base });
      }
      hovered = keyboard = null;
      const prior = new Map(nodes);
      for (const [id, entry] of prior) {
        // 传送门是世界层的独立链接。复用节点时也必须先移除上一布局的入口。
        for (const portal of entry.portals) portal.remove();
        if (!list.has(id)) entry.card.remove();
      }
      nodes.clear();
      fields.clear();
      edges.length = territories.length = 0;
      backdrop.replaceChildren();
      mini.replaceChildren();
      mini.setAttribute("viewBox", "0 0 " + width + " " + height);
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
        const link = el(backdrop, "sm-exam", null, href ? "a" : "span");
        el(link, "", exam.title + (href ? " →" : ""));
        if (href) link.href = href;
        place(link, exam.x, exam.y, exam.w, exam.h);
      }
      setBridges(bridges, showBridges);
      viewport = svg(mini, "rect", { class: "sm-window" });
      if (!nodes.has(selected)) closePreview(false);
      updateMastery(mastery);
      camera?.setNaturalSize(width, height, false);
      if (switching) camera.fit(!reduced());
    }

    // 分开沿入边、出边遍历，避免走回同一前置的其他分支。环与多重边均只处理一次。
    function trace(origin) {
      const ids = new Set(), links = new Set(), incoming = astro ? new Set() : null;
      for (const upstream of [true, false]) {
        const queue = [origin], seen = new Set(queue);
        for (const entry of queue) {
          ids.add(entry.n.id);
          for (const link of upstream ? entry.incoming : entry.outgoing) {
            if (link.edge.type !== "prereq" && entry !== origin) continue;
            links.add(link);
            if (upstream) incoming?.add(link);
            const next = upstream ? link.a : link.b;
            if (!next) continue;
            if (link.edge.type !== "prereq") {
              ids.add(next.n.id);
              continue;
            }
            if (!seen.has(next)) {
              seen.add(next);
              queue.push(next);
            }
          }
        }
      }
      return { ids, links, incoming };
    }
    function highlight() {
      const origin = nodes.get(hovered || selected || keyboard);
      const { ids, links, incoming } = origin ? trace(origin) : { ids: new Set(pathIds) };
      const main = origin?.n.id || active;
      astro?.lock(nodes.get(main)?.card);
      for (const { card, n, state, dot } of nodes.values()) {
        const hot = ids.has(n.id);
        const match = scope === "all" || (scope === "review" ? state === "review" : n.examScope?.includes(scope));
        const muted = ids.size ? !hot : !match;
        card.setAttribute("aria-expanded", String(n.id === selected));
        card.classList.toggle("sm-active", n.id === main);
        card.classList.toggle("sm-hot", hot);
        card.classList.toggle("sm-muted", muted);
        dot.classList.toggle("sm-muted", muted);
        dot.classList.toggle("sm-active", n.id === main);
      }
      for (const link of edges) {
        const { wire, label, edge, a, b } = link;
        const hot = origin ? links.has(link) : ids.has(edge.from) && ids.has(edge.to);
        const muted = ids.size ? !hot : a?.card.classList.contains("sm-muted") || b?.card.classList.contains("sm-muted");
        wire.classList.toggle("sm-hot", hot);
        wire.classList.toggle("sm-upstream", !!incoming?.has(link));
        wire.classList.toggle("sm-muted", !!muted);
        label?.classList.toggle("sm-hot", !!origin && hot);
        label?.classList.toggle("sm-quiet", !!muted);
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
        const { card, incoming, n, state, record } = item;
        // 已确认的前置进入复盘状态仍算解锁，优先采用掌握度引擎的判定。
        item.missing = incoming.filter(l => l.a && l.edge.type === "prereq" &&
          (record.prereqMissing?.includes(l.edge.from) ?? l.a.state !== "mastered"));
        item.locked = fog && (record.locked ?? item.missing.length > 0);
        card.querySelector(".sm-veil")?.remove();
        const hint = item.locked ? "先掌握 " + (record.prereqMissing?.length || item.missing.length || 1) + " 个前置" : "";
        if (item.locked) {
          const veil = el(card, "sm-veil");
          icon(veil, "lock");
          el(veil, "sm-cut", hint);
        }
        card.setAttribute("aria-label", [n.shortTitle, states[state], hint].filter(Boolean).join("，"));
      }
      if (selected) renderPreview(nodes.get(selected));
    }
    function setFog(next) {
      if (fog === !!next) return;
      fog = !!next;
      refreshFog();
      opts.onToggleFog?.(fog);
    }
    function setExamFilter(next) {
      if (!Object.hasOwn(scopes, next)) return;
      for (const btn of filters.children) btn.setAttribute("aria-pressed", String(next === btn.dataset.scope));
      if (scope === next) return;
      scope = next;
      highlight();
      opts.onExamFilterChange?.(scope);
    }

    function publish(next) {
      const candidate = { ...next, layoutMode: mode };
      publishing = true;
      try {
        if (opts.onOverlayChange?.(candidate)?.ok === false) return false;
        overlay = candidate;
        return true;
      }
      finally { publishing = false; }
    }

    function savePositions(offsets, animate) {
      const old = overlay.positions || {};
      const legacy = !old.week && !old.tree ? old : {};
      const positions = { week: old.week || legacy, tree: old.tree || legacy, [mode]: offsets };
      if (animate) {
        transition();
        setOverlay({ ...overlay, positions });
      }
      publish({ ...overlay, positions });
    }

    function setBridges(next = [], show = true) {
      bridges = next || [];
      showBridges = show;
      for (const item of nodes.values()) {
        for (const portal of item.portals) portal.remove();
        item.portals.length = 0;
      }
      if (!show) return;
      for (const bridge of bridges) {
        const item = nodes.get(bridge.localId || bridge.sourceId || bridge.localNodeId || bridge.sourceNodeId ||
          bridge.nodeId || bridge.from) || nodes.get(bridge.from) || nodes.get(bridge.to);
        if (!item || !bridge.targetHref) continue;
        let url;
        try { url = new URL(bridge.targetHref, document.baseURI); } catch { continue; }
        if (!["file:", "https:", "http:"].includes(url.protocol)) continue;
        const portal = el(world, "sm-bridge", null, "a");
        portal.dataset.bridgeId = bridge.id;
        portal.href = bridge.targetHref;
        const title = [bridge.targetCourseTitle || bridge.targetCourseId, bridge.targetShortTitle || bridge.label].filter(Boolean);
        el(portal, "sm-cut", "↗ " + title.join(" · "));
        if (bridge.reason) el(portal, "sm-reason", bridge.reason);
        portal.style.maxWidth = (item.n.w - 8) / width * 100 + "%";
        item.portals.push(portal);
        positionNode(item);
      }
    }

    // Capture before pan-zoom receives pointerdown. Threshold is in screen
    // pixels, while the stored delta and live routing use world units.
    stage.addEventListener("pointerdown", e => {
      if (moving) return e.stopImmediatePropagation();
      const card = e.target.closest(".sm-node");
      if (!arranging || !card || !e.isPrimary || e.button !== 0) return;
      e.stopImmediatePropagation();
      interrupt();
      const item = nodes.get(card.dataset.nodeId);
      moving = { item, id: e.pointerId, sx: e.clientX, sy: e.clientY, x: item.n.x, y: item.n.y,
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
      const { item, dragged, x, y } = moving;
      moving = null;
      if (!dragged) return;
      suppressUntil = Date.now() + 120;
      item.card.classList.remove("sm-dragging");
      if (e.type !== "pointerup") {
        Object.assign(item.n, { x, y });
        positionNode(item);
        item.incoming.forEach(redraw);
        item.outgoing.forEach(redraw);
        return;
      }
      const { n, base } = item;
      const old = overlay.positions || {};
      const offsets = { ...(old[mode] || (!old.week && !old.tree ? old : {})) };
      offsets[n.id] = { dx: n.x - base.x, dy: n.y - base.y };
      savePositions(offsets, false);
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) stage.addEventListener(type, finishDrag);

    function closeSearch() {
      finder.hidden = true;
      searchButton.focus({ preventScroll: true });
    }
    function openSearch() {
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
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (e.key === "Escape" && !finder.hidden) closeSearch();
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
      const { n, card } = item;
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
      const box = frame.getBoundingClientRect(), target = card.getBoundingClientRect();
      frame.style.perspectiveOrigin = (target.left + target.width / 2 - box.left) + "px " +
        (target.top + target.height / 2 - box.top) + "px";
      map.classList.add("sm-enter");
      openTimer = setTimeout(enter, 190);
    }

    function renderPreview(item) {
      const { n, state, note, incoming, missing, locked, progress } = item;
      preview.replaceChildren();
      preview.setAttribute("aria-label", n.shortTitle);
      const row = el(preview, "sm-row");
      el(row, "sm-kicker", [n.secId, states[state], n.blocks?.length && progress.textContent].filter(Boolean).join("  ·  "));
      button(row, "sm-close", "关闭预览", () => closePreview(true), "close");
      const body = el(preview, "sm-body", null, "div");
      el(body, "", n.shortTitle, "strong");
      if (item.record.reviewReasons?.length) el(body, "sm-note", item.record.reviewReasons.join(" · "), "p");
      if (n.summary || n.subtitle) el(body, "", n.summary || n.subtitle, "p");
      const memoRow = el(body, "sm-row");
      el(memoRow, "sm-kicker", "节点备忘");
      button(memoRow, "sm-save", "保存", saveNote);
      const memo = el(body, "sm-memo", null, "textarea");
      memo.rows = 2;
      memo.maxLength = 240;
      memo.value = note;
      memo.setAttribute("aria-label", "节点备忘");
      memo.placeholder = "写下疑问或学习提示…";
      memo.addEventListener("blur", saveNote);
      function saveNote() {
        if (memo.value === item.note) return;
        const notes = { ...overlay.notes };
        if (memo.value) notes[n.id] = memo.value;
        else delete notes[n.id];
        // 写入失败时保留编辑框和上次成功的标记，允许原文重试。
        if (publish({ ...overlay, notes })) markNote(item, memo.value);
      }
      if (missing.length) {
        el(body, "sm-kicker", locked ? "先掌握以下前置即可解锁" : "建议先学");
        for (const { a, edge } of missing) {
          const link = button(body, "sm-link", "", () => {
            closePreview(false);
            focusNode(a.n.id);
            a.card.focus({ preventScroll: true });
          });
          el(link, "", a.n.shortTitle);
          el(link, "", edge.reason || edge.label);
          icon(link, "arrow");
        }
      } else if (incoming.some(l => l.a)) {
        const why = incoming.find(l => l.a && l.edge.type === "prereq") || incoming.find(l => l.a);
        el(body, "", why.a.n.shortTitle + " · " + (why.edge.reason || why.edge.label || "关联知识"), "p");
      }
      if (n.blocks?.length) el(body, "sm-kicker", "概念块");
      (n.blocks || []).forEach((block, i) => {
        const btn = button(body, "sm-link", "", () => openNode(item, block.id));
        el(btn, "", String(i + 1).padStart(2, "0"));
        el(btn, "", block.title);
        icon(btn, "arrow");
      });
      if (n.href || opts.onOpenNode) icon(button(preview, "sm-open", "进入学习", () => openNode(item)), "arrow");
    }
    function select(id, located = false) {
      const item = nodes.get(id);
      selected = active = id;
      const rect = item.card.getBoundingClientRect(), bounds = frame.getBoundingClientRect();
      preview.classList.toggle("sm-left", rect.left + rect.width / 2 > bounds.left + bounds.width / 2);
      preview.classList.toggle("sm-located", located);
      renderPreview(item);
      preview.setAttribute("aria-hidden", "false");
      preview.classList.add("sm-visible");
      highlight();
      preview.querySelector(".sm-close").focus({ preventScroll: true });
      opts.onSelectNode?.(item.n);
    }
    function closePreview(restore) {
      const prior = nodes.get(selected);
      clearTimeout(openTimer);
      openTimer = null;
      map.classList.remove("sm-enter");
      selected = null;
      if (restore && prior) {
        restoring = true;
        prior.card.focus({ preventScroll: true });
        restoring = false;
      }
      preview.classList.remove("sm-visible");
      preview.setAttribute("aria-hidden", "true");
      if (prior) highlight();
    }

    function focusNode(id, animate = true) {
      const item = nodes.get(id);
      if (!item) return;
      active = id;
      camera.focusRect(item.n, { padding: 22, maxScale: 1.32, animate });
      highlight();
    }
    function focusGroup(id, animate = true) {
      const group = groups.find(g => g.id === id);
      if (group) camera.focusRect(group, { padding: 16, maxScale: 1.18, animate });
    }
    function onKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target.matches("input,textarea")) return;
      const key = event.key;
      if (key === "Escape") closePreview(true);
      else if (key === "+" || key === "=") camera.zoomBy(1.3);
      else if (key === "-") camera.zoomBy(1 / 1.3);
      else if (key === "0") camera.fit();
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
        if (exam) camera.focusRect(exam, { maxScale: 1.1 });
      }
      if (!btn.dataset.nodeId) return;
      keyboard = btn.dataset.nodeId;
      if (selected && selected !== keyboard) closePreview(false);
      const rect = btn.getBoundingClientRect(), bounds = stage.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right || rect.top < bounds.top ||
          rect.bottom > bounds.bottom || camera.getState().scale < .62) focusNode(keyboard);
      else highlight();
    });
    stage.addEventListener("focusout", () => {
      if (keyboard) {
        keyboard = null;
        highlight();
      }
    });
    stage.addEventListener("click", e => {
      if (!e.target.closest("button,a")) {
        active = null;
        closePreview(false);
        highlight();
      }
    });
    map.addEventListener("keydown", onKey);

    function moveMini(e) {
      const r = mini.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * width;
      const y = (e.clientY - r.top) / r.height * height;
      camera.focusPoint(clamp(x, 0, width), clamp(y, 0, height), null, false);
    }
    mini.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      miniDrag = e.pointerId;
      mini.setPointerCapture(miniDrag);
      moveMini(e);
    });
    mini.addEventListener("pointermove", e => { if (miniDrag === e.pointerId) moveMini(e); });
    mini.addEventListener("lostpointercapture", () => { miniDrag = null; });

    // 平滑推镜期间从实际合成矩阵同步小地图。新手势从当前画面接管，无需更改旧相机用户。
    function visibleState() {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(world).transform);
      return { scale: matrix.a * Number(world.style.getPropertyValue("--pz-ss")), tx: matrix.e, ty: matrix.f };
    }
    function interrupt() {
      if (cameraFrame) camera.setState(visibleState(), false);
    }
    stage.addEventListener("pointerdown", interrupt, true);
    stage.addEventListener("wheel", interrupt, { capture: true, passive: true });
    function onCamera(scale, tx, ty) {
      cancelAnimationFrame(cameraFrame);
      cameraFrame = null;
      if (world.classList.contains("is-anim")) {
        const until = performance.now() + 500;
        function follow() {
          const s = visibleState();
          if (performance.now() < until && (Math.abs(s.scale - scale) > .0001 ||
              Math.abs(s.tx - tx) > .05 || Math.abs(s.ty - ty) > .05)) {
            syncView(s.scale, s.tx, s.ty);
            cameraFrame = requestAnimationFrame(follow);
          } else {
            cameraFrame = null;
            syncView(scale, tx, ty);
          }
        }
        cameraFrame = requestAnimationFrame(follow);
      } else syncView(scale, tx, ty);
      opts.onCameraChange?.({ scale, tx, ty });
    }

    // 相机回调只改固定数量的视口属性，LOD 在回退方向保留 0.04 滞回区。
    function syncView(scale, tx, ty) {
      const vw = stage.clientWidth, vh = stage.clientHeight;
      const next = scale >= (lod === 2 ? 1.01 : 1.05) ? 2 : scale >= (lod ? .58 : .62) ? 1 : 0;
      if (next !== lod) {
        lod = next;
        map.dataset.lod = String(lod);
      }
      world.classList.toggle("sm-overview", scale < .23);
      if (astro) astro.sync(scale, tx, ty);
      else {
        const unit = 15 + scale * 9;
        dots.style.backgroundSize = unit + "px " + unit + "px," + unit * 4 + "px " + unit * 4 + "px";
        dots.style.backgroundPosition = tx * .36 + "px " + ty * .36 + "px," + tx * .6 + "px " + ty * .6 + "px";
      }
      const text = Math.round(scale * 100) + "%";
      if (scaleText.textContent !== text) scaleText.textContent = text;
      const x = clamp(-tx / scale, 0, width), y = clamp(-ty / scale, 0, height);
      viewport.setAttribute("x", x);
      viewport.setAttribute("y", y);
      viewport.setAttribute("width", clamp((vw - tx) / scale, x, width) - x);
      viewport.setAttribute("height", clamp((vh - ty) / scale, y, height) - y);
    }

    setOverlay(opts.overlay || opts.userOverlay || graphData.userOverlay);
    setExamFilter(scope);
    camera = window.__labPanZoom(stage, world, {
      natW: width, natH: height, minScale: .02, maxScale: 2.8, maxFitScale: 1.2, pad: 16, onChange: onCamera,
    });
    if (nodes.has(active)) focusNode(active, false);
    else if (camera.getState().scale < .28 && nodes.size) {
      const first = nodes.values().next().value.n;
      const group = groups.find(g => g.id === first.groupId);
      if (group && (stage.clientWidth - 32) / group.w >= .62) focusGroup(group.id, false);
      else camera.focusPoint(Math.max(midX(first), stage.clientWidth / 1.96 - 32), midY(first), .98, false);
    }
    nodes.get(opts.justLitId)?.card.classList.add("sm-pulse");

    const controller = {
      updateMastery, setFog, setExamFilter, setOverlay, setLayoutMode, setBridges, focusNode, focusGroup,
      highlightPath(nodeIds) {
        pathIds = Array.from(nodeIds || []).filter(id => nodes.has(id));
        highlight();
      },
      fit: camera.fit, getCameraState: camera.getState,
      restoreCameraState(state) { camera.setState(state, false); },
      destroy() {
        clearTimeout(openTimer);
        paletteObserver.disconnect();
        cancelAnimationFrame(cameraFrame);
        document.removeEventListener("keydown", shortcuts, true);
        clearTimeout(switchTimer);
        camera.destroy();
        map.remove();
        if (instances.get(hostEl) === controller) instances.delete(hostEl);
      },
    };
    instances.set(hostEl, controller);
    return controller;
  }
  window.__labSkillMap = { mount };
}
export const SKILL_MAP_JS = `(${installSkillMap.toString()})((${createLayoutEngine.toString()})());`;
