/* ============================================================
   Learn Plugin · 生物高清双语图解引擎（Bio Visuals · L2）
   - 零外部依赖，100% 离线，全部 720px 1:1 矢量图实时响应 16 套日夜主题与 A4 打印
   - 支持纯科学矢量 SVG 板块 + Nano Banana 纯净底图 + 精致图上编号锚点（可一键隐藏）
   - 全站统一接入全屏「放大」交互查看器（+/−/适应/拖拽，支持 SVG 与 3D 锚点图双向联动）
   ============================================================ */

import {
  escSvg as esc,
  sciMeasure,
  sciBox,
  sciPill,
  sciCircleBadge,
  sciCarbonChain,
  sciMembraneBand,
  sciChromosome,
  sciMask,
} from "../core/svg-primitives.mjs";
import { W2_SVG_PRESETS } from "./bio-visuals-w2-svgs.mjs";
import { cloneFigure } from "./diagram.mjs";

export const BIO_VISUALS_CSS = `
.bv-card,.bv-modal-target{
  --sci-carbon:#3F4A59;--sci-carbon-soft:#E9EEF4;
  --sci-atp:#94520A;--sci-atp-soft:#FDF2DC;
  --sci-nadph:#1D5FA7;--sci-nadph-soft:#E3EFFC;
  --sci-bio:#1F7A5A;--sci-bio-soft:#E2F4EC;
  --sci-phos:#B84233;--sci-phos-soft:#FBE8E5;
  --sci-mat:#7C3AED;--sci-mat-soft:#EFE8FD;
}
.bv-card{
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  border-radius:18px;padding:20px 22px;margin:20px 0;
  box-shadow:0 4px 18px rgba(0,0,0,.045);
}
body.xa-night :is(.bv-card,.bv-modal-target){
  --sci-carbon:#B8C4D4;--sci-carbon-soft:color-mix(in srgb,#B8C4D4 15%,var(--lab-surface));
  --sci-atp:#F4B852;--sci-atp-soft:color-mix(in srgb,#F4B852 16%,var(--lab-surface));
  --sci-nadph:#6BB2FF;--sci-nadph-soft:color-mix(in srgb,#6BB2FF 16%,var(--lab-surface));
  --sci-bio:#56C99A;--sci-bio-soft:color-mix(in srgb,#56C99A 16%,var(--lab-surface));
  --sci-phos:#F27E6F;--sci-phos-soft:color-mix(in srgb,#F27E6F 16%,var(--lab-surface));
  --sci-mat:#B993FF;--sci-mat-soft:color-mix(in srgb,#B993FF 17%,var(--lab-surface));
}
body.xa-night .bv-card{box-shadow:0 8px 24px rgba(0,0,0,.24)}
/* 夜读的强调色是亮底。只调整紧随实色图形的反白标签，保留深底上的白字。 */
body.xa-night .bv-svg :is(rect,circle):is([fill="var(--primary)"],[fill="var(--accent)"])
  + text:is([fill="#fff" i],[fill="var(--on-accent)"]){fill:var(--on-primary)}
.bv-svg path[stroke]:not([fill]){fill:none}
html[data-style="brutalist"] .bv-card{
  border:2px solid var(--line)!important;box-shadow:var(--shadow)!important;
}
.bv-head{
  display:flex;align-items:flex-start;justify-content:space-between;gap:10px 12px;flex-wrap:wrap;
  margin-bottom:8px;
}
.bv-head-main{flex:1 1 260px;min-width:0}
.bv-head-acts{display:flex;align-items:center;gap:6px;flex:0 0 auto;flex-wrap:wrap;margin-top:2px}
.bv-head h3{margin:0;font:800 18.5px/1.35 var(--round);color:var(--ink)}
.bv-sub{margin:0 0 14px;font-size:13.5px;line-height:1.7;color:var(--ink2)}
.bv-zoom-btn,.bv-mask-btn{
  flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;
  padding:5px 11px;border-radius:999px;cursor:pointer;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);color:var(--ink2);
  font:800 12px/1.2 var(--sans);-webkit-user-select:none;user-select:none;
  transition:border-color var(--dur-fast),background var(--dur-fast),color var(--dur-fast);
}
.bv-zoom-btn:hover,.bv-mask-btn:hover,.bv-mask-btn.is-on{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.bv-zoom-btn svg,.bv-mask-btn svg{width:13px;height:13px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
html[data-style="brutalist"] .bv-zoom-btn,html[data-style="brutalist"] .bv-mask-btn{border:1.5px solid var(--line)}
.bv-stage{
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
  border-radius:14px;padding:12px;overflow-x:auto;-webkit-overflow-scrolling:touch;
}
html[data-style="brutalist"] .bv-stage{border:2px solid var(--line)}
.bv-svg{
  display:block;width:100%;height:auto;max-width:100%;margin:0 auto;
  font-family:var(--sans,system-ui,sans-serif);
}
.bv-img-box{
  position:relative;border-radius:12px;overflow:hidden;
  border:1.5px solid var(--lab-border-soft);background:#FAF8F3;
}
/* 透明 WebP 剖面抠图模式（蒸馏自 research-visuals：融入 16 套日夜底色 + 极细引线 + 无盒实色光晕） */
.bv-img-box.is-cutout{
  --bv-halo:var(--lab-surface);
  background:radial-gradient(ellipse 84% 78% at 50% 52%,color-mix(in srgb,var(--lab-surface) 92%,var(--accent-soft) 8%) 0%,var(--lab-surface-2) 100%);
}
body.xa-night .bv-img-box.is-cutout{
  --bv-halo:color-mix(in srgb,var(--lab-surface-2) 86%,var(--lab-surface) 14%);
  background:radial-gradient(ellipse 84% 78% at 50% 52%,color-mix(in srgb,var(--lab-surface-2) 82%,#ffffff 10%) 0%,var(--lab-surface) 100%);
}
.bv-img-box.is-cutout .bv-img-stage img{
  filter:drop-shadow(0 8px 18px rgba(15,23,42,.08));
}
body.xa-night .bv-img-box.is-cutout .bv-img-stage img{
  filter:drop-shadow(0 12px 26px rgba(0,0,0,.44));
}
/* 满幅跨膜/连续场景图暗色柔边兼容模式（不抠空胞质，消除硬白边割裂感） */
body.xa-night .bv-img-box.is-scene-plate{
  background:var(--lab-surface-2);
  border-color:color-mix(in srgb,var(--lab-border-soft) 80%,transparent);
}
body.xa-night .bv-img-box.is-scene-plate .bv-img-stage img{
  filter:brightness(.93) contrast(1.03);
}
/* 浅底科学图版暗夜光学反相融入模式（invert+hue-rotate+lighten，0 锯齿且无缝融入 16 套暗黑主题） */
body.xa-night .bv-img-box.is-dark-invert{
  --bv-halo:var(--lab-surface-2);
  background:var(--lab-surface-2);
  border-color:var(--lab-border-soft);
}
body.xa-night .bv-img-box.is-dark-invert .bv-img-stage{
  isolation:isolate;
  background:var(--lab-surface-2);
}
body.xa-night .bv-img-box.is-dark-invert .bv-img-stage img{
  filter:invert(1) hue-rotate(180deg) brightness(.96) contrast(1.06) saturate(1.12);
  mix-blend-mode:lighten;
}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-halo{stroke:var(--lab-surface-2);stroke-width:4}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-line{stroke:color-mix(in srgb,var(--ink2) 78%,transparent)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-dot{fill:var(--ink);stroke:var(--lab-surface-2)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-pill{
  fill:color-mix(in srgb,var(--lab-surface) 92%,transparent);
  stroke:var(--lab-border-soft);
  filter:drop-shadow(0 3px 10px rgba(0,0,0,.38));
}
body.xa-night .bv-img-box.is-modal-plate.is-dark-invert .bv-lbl-pill{filter:none}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-badge{fill:var(--accent)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-num{fill:var(--on-accent,#FFFFFF)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-title{fill:var(--ink)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-sub{fill:var(--ink2)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g:hover .bv-lbl-pill,
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g:focus-visible .bv-lbl-pill{stroke:var(--accent)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g:hover .bv-lbl-line,
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g:focus-visible .bv-lbl-line{stroke:var(--accent)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g:hover .bv-lbl-dot,
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g:focus-visible .bv-lbl-dot{fill:var(--accent)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g.is-on .bv-lbl-pill{fill:var(--lab-surface);stroke:var(--primary,#C85A32)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g.is-on .bv-lbl-line{stroke:var(--primary,#C85A32)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g.is-on .bv-lbl-dot,
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g.is-on .bv-lbl-badge{fill:var(--primary,#C85A32)}
body.xa-night .bv-img-box.is-dark-invert .bv-lbl-g.is-on .bv-lbl-num{fill:#FFFFFF}
.bv-img-stage{position:relative;line-height:0}
.bv-img-stage img{display:block;width:100%;height:auto}
.bv-img-stage.is-pinned img{aspect-ratio:16/9;object-fit:cover}
.bv-img-hd{
  display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;
  padding:8px 12px;background:var(--lab-surface);border-bottom:1px solid var(--lab-border-soft);
  font:800 12.5px var(--sans);color:var(--ink);
}
.bv-img-hd-notes{display:flex;align-items:center;gap:12px;flex-wrap:wrap;flex:1;min-width:180px;justify-content:space-between}
.bv-pin-toggle{
  flex:0 0 auto;border:1.5px solid var(--lab-border-soft);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink2);font:800 11.5px/1.2 var(--sans);
  padding:4px 10px;cursor:pointer;-webkit-user-select:none;user-select:none;
  transition:border-color var(--dur-fast),background var(--dur-fast),color var(--dur-fast);
}
.bv-pin-toggle:hover,.bv-pin-toggle.is-off{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.bv-mode-seg{
  display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:999px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);flex:0 0 auto;
  --thumb-bg:var(--accent-soft);--thumb-r:999px;
  --thumb-border:1px solid color-mix(in srgb,var(--accent) 34%,transparent);
}
.xa-night .bv-mode-seg{
  --thumb-bg:color-mix(in srgb,var(--accent) 22%,var(--lab-surface))!important;
  --thumb-border:1px solid color-mix(in srgb,var(--accent) 46%,transparent);
}
html[data-style="brutalist"] .bv-mode-seg{border-color:var(--line)}
.bv-mode-btn{
  border:0;border-radius:999px;background:transparent;color:var(--ink2);
  font:800 11.5px/1.2 var(--sans);padding:4px 9px;cursor:pointer;
  -webkit-user-select:none;user-select:none;
  transition:color var(--dur-fast) var(--ease-out);
}
.bv-mode-btn:hover{color:var(--ink)}
.bv-mode-btn.is-on{background:var(--accent-soft);color:var(--accent)}
.bv-plate-svg{
  position:absolute;inset:0;width:100%;height:100%;display:block;z-index:2;
  pointer-events:none;font-family:var(--sans,system-ui,sans-serif);
  transition:opacity var(--dur-mid,220ms) var(--ease-apple,cubic-bezier(.22,1,.36,1));
}
.bv-lbl-g{cursor:pointer;pointer-events:auto;outline:none}
.bv-lbl-halo{stroke:rgba(255,255,255,.94);stroke-width:4.4;fill:none;stroke-linecap:round;stroke-linejoin:round}
.bv-lbl-line{stroke:#2A3441;stroke-width:1.85;fill:none;stroke-linecap:round;stroke-linejoin:round;transition:stroke var(--dur-fast),stroke-width var(--dur-fast)}
.bv-lbl-dot{fill:#2A3441;stroke:rgba(255,255,255,.96);stroke-width:2.3;transition:fill var(--dur-fast),r var(--dur-fast)}
.bv-lbl-pill{
  fill:rgba(253,251,246,.94);stroke:rgba(42,52,65,.34);stroke-width:1.45;
  filter:drop-shadow(0 2px 6px rgba(15,23,42,.18));
  transition:fill var(--dur-fast),stroke var(--dur-fast),stroke-width var(--dur-fast);
}
.bv-lbl-badge{fill:#2A3441;transition:fill var(--dur-fast)}
.bv-lbl-num{fill:#FFFFFF;font-size:11.5px;font-weight:800;text-anchor:middle;dominant-baseline:central}
.bv-lbl-title{fill:#18202A;font-size:14px;font-weight:800}
.bv-lbl-sub{fill:#4B5768;font-size:11.2px;font-weight:700}
.bv-lbl-g:hover .bv-lbl-pill,.bv-lbl-g:focus-visible .bv-lbl-pill{stroke:var(--accent);stroke-width:2}
.bv-lbl-g:hover .bv-lbl-line,.bv-lbl-g:focus-visible .bv-lbl-line{stroke:var(--accent)}
.bv-lbl-g:hover .bv-lbl-dot,.bv-lbl-g:focus-visible .bv-lbl-dot{fill:var(--accent)}
.bv-lbl-g.is-on .bv-lbl-line{stroke:var(--primary,#C85A32);stroke-width:2.45}
.bv-lbl-g.is-on .bv-lbl-dot{fill:var(--primary,#C85A32)}
.bv-lbl-g.is-on .bv-lbl-badge{fill:var(--primary,#C85A32)}
.bv-lbl-g.is-on .bv-lbl-pill{fill:rgba(255,253,248,.98);stroke:var(--primary,#C85A32);stroke-width:2.2}

/* 透明剖面无盒极细引线 + 主题自适应实色光晕标签 */
.bv-img-box.is-cutout .bv-lbl-halo{stroke:var(--bv-halo,var(--lab-surface));stroke-width:3.6}
.bv-img-box.is-cutout .bv-lbl-line{stroke:color-mix(in srgb,var(--ink2) 68%,transparent);stroke-width:1.4}
.bv-img-box.is-cutout .bv-lbl-dot{fill:var(--ink);stroke:var(--bv-halo,var(--lab-surface));stroke-width:2.2}
.bv-img-box.is-cutout .bv-lbl-hit{fill:transparent;stroke:none}
.bv-img-box.is-cutout .bv-lbl-rule{stroke:color-mix(in srgb,var(--ink2) 26%,transparent);stroke-width:1.15;stroke-linecap:round;transition:stroke var(--dur-fast),stroke-width var(--dur-fast)}
.bv-img-box.is-cutout .bv-lbl-badge{fill:var(--ink);stroke:var(--bv-halo,var(--lab-surface));stroke-width:2.2;paint-order:stroke fill}
.bv-img-box.is-cutout .bv-lbl-num{fill:var(--lab-surface);font-size:10.5px;font-weight:800;font-variant-numeric:tabular-nums}
.bv-img-box.is-cutout .bv-lbl-title{
  fill:var(--ink);font-size:13.8px;font-weight:800;
  stroke:var(--bv-halo,var(--lab-surface));stroke-width:5.2;stroke-linejoin:round;paint-order:stroke fill;
}
.bv-img-box.is-cutout .bv-lbl-sub{
  fill:var(--ink2);font-size:11.2px;font-weight:600;
  stroke:var(--bv-halo,var(--lab-surface));stroke-width:4.4;stroke-linejoin:round;paint-order:stroke fill;
}
.bv-img-box.is-cutout .bv-lbl-g:hover .bv-lbl-line,
.bv-img-box.is-cutout .bv-lbl-g:focus-visible .bv-lbl-line{stroke:var(--accent);stroke-width:1.85}
.bv-img-box.is-cutout .bv-lbl-g:hover .bv-lbl-rule,
.bv-img-box.is-cutout .bv-lbl-g:focus-visible .bv-lbl-rule{stroke:var(--accent);stroke-width:1.8}
.bv-img-box.is-cutout .bv-lbl-g:hover .bv-lbl-dot,
.bv-img-box.is-cutout .bv-lbl-g:focus-visible .bv-lbl-dot,
.bv-img-box.is-cutout .bv-lbl-g:hover .bv-lbl-badge,
.bv-img-box.is-cutout .bv-lbl-g:focus-visible .bv-lbl-badge{fill:var(--accent)}
.bv-img-box.is-cutout .bv-lbl-g.is-on .bv-lbl-line{stroke:var(--primary,#C85A32);stroke-width:2}
.bv-img-box.is-cutout .bv-lbl-g.is-on .bv-lbl-rule{stroke:var(--primary,#C85A32);stroke-width:2.1}
.bv-img-box.is-cutout .bv-lbl-g.is-on .bv-lbl-dot,
.bv-img-box.is-cutout .bv-lbl-g.is-on .bv-lbl-badge{fill:var(--primary,#C85A32)}
.bv-img-box.is-cutout .bv-lbl-g.is-on .bv-lbl-num{fill:#FFFFFF}
.bv-img-box.is-cutout .bv-lbl-g.is-on .bv-lbl-title{fill:var(--primary-ink,var(--primary,#C85A32))}

/* 三态显隐控制：labels(直读标注) | pins(仅编号自测) | off(纯净原图) */
.bv-img-box[data-bv-mode="labels"] .bv-pin{opacity:0;pointer-events:none;transform:translate(-50%,-50%) scale(.72)}
.bv-img-box[data-bv-mode="labels"] .bv-plate-svg{opacity:1}
.bv-img-box[data-bv-mode="pins"] .bv-plate-svg{opacity:0;pointer-events:none}
.bv-img-box[data-bv-mode="pins"] .bv-plate-svg .bv-lbl-g{pointer-events:none}
.bv-img-box[data-bv-mode="off"] .bv-pin{opacity:0;pointer-events:none;transform:translate(-50%,-50%) scale(.72)}
.bv-img-box[data-bv-mode="off"] .bv-plate-svg{opacity:0;pointer-events:none}
.bv-img-box[data-bv-mode="off"] .bv-plate-svg .bv-lbl-g{pointer-events:none}

/* 科学矢量图「遮名自测」轻交互槽 */
.sci-mask-cover,.sci-mask-body{
  transform-box:fill-box;transform-origin:center;
  transition:opacity var(--dur-swap,200ms) var(--ease-apple,cubic-bezier(.22,1,.36,1)),
             transform var(--dur-swap,200ms) var(--ease-apple,cubic-bezier(.22,1,.36,1));
}
.sci-mask-cover{opacity:0;pointer-events:none;transform:scale(.96)}
.bv-stage.is-sci-masked .sci-mask,.bv-modal-target.is-sci-masked .sci-mask{cursor:pointer}
.bv-stage.is-sci-masked .sci-mask:not(.is-revealed) .sci-mask-body,
.bv-modal-target.is-sci-masked .sci-mask:not(.is-revealed) .sci-mask-body{opacity:0;pointer-events:none;transform:scale(.96)}
.bv-stage.is-sci-masked .sci-mask:not(.is-revealed) .sci-mask-cover,
.bv-modal-target.is-sci-masked .sci-mask:not(.is-revealed) .sci-mask-cover{opacity:1;pointer-events:auto;transform:scale(1)}
.bv-stage.is-sci-masked .sci-mask:not(.is-revealed):hover .sci-mask-rect,
.bv-modal-target.is-sci-masked .sci-mask:not(.is-revealed):hover .sci-mask-rect{stroke:var(--primary);fill:var(--primary-bg)}

@media print{
  .bv-stage.is-sci-masked .sci-mask .sci-mask-body{opacity:1!important}
  .bv-stage.is-sci-masked .sci-mask .sci-mask-cover{opacity:0!important}
  .bv-zoom-btn,.bv-mask-btn,.bv-mode-seg{display:none!important}
  .bv-img-box.is-cutout{--bv-halo:#FFFFFF;background:#FFFFFF!important}
  .bv-img-box.is-cutout .bv-img-stage img{filter:none!important}
  .bv-img-box.is-cutout .bv-lbl-title{fill:#18202A!important;stroke:#FFFFFF!important}
  .bv-img-box.is-cutout .bv-lbl-sub{fill:#4B5768!important;stroke:#FFFFFF!important}
  .bv-img-box.is-cutout .bv-lbl-line{stroke:#3B4654!important}
  .bv-img-box.is-cutout .bv-lbl-dot,.bv-img-box.is-cutout .bv-lbl-badge{fill:#18202A!important;stroke:#FFFFFF!important}
  .bv-img-box.is-cutout .bv-lbl-num{fill:#FFFFFF!important}
  .bv-img-box.is-dark-invert,.bv-img-box.is-dark-invert .bv-img-stage{background:#FFFFFF!important}
  .bv-img-box.is-dark-invert .bv-img-stage img{filter:none!important;mix-blend-mode:normal!important}
}
.bv-pin{
  position:absolute;transform:translate(-50%,-50%);
  width:20px;height:20px;border-radius:50%;padding:0;
  border:1.8px solid rgba(255,255,255,.96);
  background:color-mix(in srgb,var(--accent) 88%,transparent);
  color:var(--on-accent,#fff);
  font:800 10.5px/1 var(--round,system-ui,sans-serif);
  display:inline-flex;align-items:center;justify-content:center;
  cursor:pointer;z-index:2;box-shadow:0 2px 7px rgba(0,0,0,.28);
  -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;
  transition:transform var(--dur-spring,240ms) var(--ease-spring),background var(--dur-fast),box-shadow var(--dur-fast),opacity var(--dur-fast);
}
.bv-pin:hover{transform:translate(-50%,-50%) scale(1.16);background:var(--accent)}
.bv-pin.is-on{
  background:var(--primary,#C85A32);color:#fff;z-index:3;
  transform:translate(-50%,-50%) scale(1.2);
  box-shadow:0 0 0 4px color-mix(in srgb,var(--primary,#C85A32) 32%,transparent),0 3px 10px rgba(0,0,0,.32);
}
.bv-img-box.is-pins-off .bv-pin{opacity:0;pointer-events:none;transform:translate(-50%,-50%) scale(.7)}
.bv-legend-grid{
  display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));
  gap:8px;margin-top:12px;
}
.bv-tag-btn{
  text-align:left;padding:9px 11px;border-radius:11px;cursor:pointer;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface);color:var(--ink);
  display:flex;flex-direction:column;gap:2px;
  transition:border-color var(--dur-fast),background var(--dur-fast);
}
.bv-tag-btn:hover{border-color:var(--accent)}
.bv-tag-btn.is-on{border-color:var(--accent);background:var(--accent-soft)}
.bv-tag-top{display:flex;align-items:center;gap:6px}
.bv-tag-num{
  display:inline-flex;align-items:center;justify-content:center;
  width:18px;height:18px;border-radius:50%;flex:0 0 auto;
  background:var(--accent);color:var(--on-accent,#fff);font:800 10.5px/1 var(--round);
}
.bv-tag-btn.is-on .bv-tag-num{background:var(--primary,#C85A32);color:#fff}
.bv-tag-btn b{font:800 13px/1.35 var(--round);color:var(--ink)}
.bv-tag-btn small{font:700 11.5px/1.4 var(--sans);color:var(--ink2)}
.bv-tag-detail{
  margin-top:10px;padding:12px 14px;border-radius:11px;
  border:1.5px dashed var(--lab-border-soft);background:var(--lab-surface);
  font-size:13.5px;line-height:1.78;color:var(--ink);
}
.bv-cap{margin:10px 0 0;font-size:12.8px;line-height:1.7;color:var(--ink2)}

/* 全屏交互放大查看器（与 diagram.mjs 保持统一 Apple 风格） */
html.bv-modal-lock,html.bv-modal-lock body{overflow:hidden!important}
.bv-modal{
  position:fixed;inset:0;z-index:1220;display:flex;align-items:center;justify-content:center;
  padding:16px;background:color-mix(in srgb,var(--ink) 44%,transparent);
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  opacity:0;transition:opacity var(--dur-med,240ms) var(--ease-apple,cubic-bezier(.22,1,.36,1));
}
.bv-modal.is-open{opacity:1}
.bv-modal-panel{
  width:min(1120px,100%);height:min(84dvh,760px);max-height:calc(100dvh - 32px);
  display:flex;flex-direction:column;overflow:hidden;
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  border-radius:18px;box-shadow:0 24px 64px rgba(0,0,0,.3);
  transform:translateY(10px) scale(.975);
  transition:transform var(--dur-med,240ms) var(--ease-apple,cubic-bezier(.22,1,.36,1));
}
html[data-style="brutalist"] .bv-modal-panel{border:2px solid var(--line);box-shadow:6px 6px 0 var(--line)}
.bv-modal.is-open .bv-modal-panel{transform:none}
.bv-modal-bar{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:12px 16px;border-bottom:1px solid var(--lab-border-soft);background:var(--lab-surface);
}
.bv-modal-title{font:800 15px/1.35 var(--round);color:var(--ink);min-width:0;flex:1 1 180px}
.bv-modal-ctrls{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.bv-modal-btn{
  padding:4px 10px;min-width:30px;border-radius:999px;cursor:pointer;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);color:var(--ink);
  font:800 12px/1.2 var(--sans);-webkit-user-select:none;user-select:none;
  transition:border-color var(--dur-fast),background var(--dur-fast),color var(--dur-fast);
}
.bv-modal-btn:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.bv-modal-pct{
  font:700 12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink2);
  min-width:44px;text-align:center;
}
.bv-modal-hud{
  display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap;
  padding:8px 16px;border-bottom:1px solid var(--lab-border-soft);
  background:var(--lab-surface-2);font:700 12px/1.35 var(--sans);color:var(--ink2);
}
.bv-modal-hud:empty{display:none}
.bv-modal-hud-notes{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;min-width:0;flex:1 1 200px}
.bv-modal-view{
  position:relative;flex:1 1 auto;min-height:260px;overflow:hidden;
  background:var(--lab-surface-2);
}
.bv-modal-foot{
  flex:0 0 auto;min-height:72px;max-height:30%;overflow-y:auto;
  border-top:1px solid var(--lab-border-soft);background:var(--lab-surface);
  padding:11px 16px;font-size:13.5px;line-height:1.72;color:var(--ink);
}
.bv-modal-foot:empty{display:none}
.bv-modal-foot strong{color:var(--accent)}
.bv-modal-hint{color:var(--ink2);font-size:12.5px}

@media (max-width:680px){
  .bv-card{padding:16px 14px}
  .bv-head{flex-direction:column;align-items:stretch;gap:8px;margin-bottom:10px}
  .bv-head-main{flex:none;width:100%}
  .bv-head-acts{margin-top:0;justify-content:flex-start}
  .bv-head h3{font-size:17px}
  .bv-sub{margin-bottom:12px}
  .bv-stage{padding:10px}
  /* 手机端保持 0.86x 清晰可读宽度（顺滑横滑），绝不压成 4px 蚂蚁字 */
  .bv-stage .bv-svg{
    width:calc(var(--bv-w,720) * 0.86px);
    min-width:100%;
    max-width:none;
  }
  .bv-pin{width:18px;height:18px;font-size:9.5px;border-width:1.5px}
  .bv-modal{padding:8px}
  .bv-modal-panel{height:min(90dvh,720px);max-height:calc(100dvh - 16px);border-radius:14px}
  .bv-modal-hud{padding:7px 12px}
}
`;

function renderPlateOverlaySvg(items, { cutout = false } = {}) {
  const W = 1000;
  const H = 562.5;
  const parts = items.map((it, idx) => {
    if (typeof it.x !== "number" || typeof it.y !== "number") return "";
    const tx = +(it.x * 10).toFixed(1);
    const ty = +(it.y * 5.625).toFixed(1);
    const lxPct = typeof it.lx === "number" ? it.lx : it.x;
    const lyPct = typeof it.ly === "number" ? it.ly : Math.max(10, it.y - 12);
    const title = String(it.short || it.name || "").replace(/\*\*|`/g, "");
    const sub = String(it.shortSub || "").replace(/\*\*|`/g, "");

    if (cutout) {
      const titleW = sciMeasure(title, 13.8, true);
      const subW = sub ? sciMeasure(sub, 11.2, false) : 0;
      const lblW = Math.round(Math.max(118, Math.min(288, Math.max(titleW, subW) + 34)));
      const lblH = sub ? 40 : 24;
      let cx = +(lxPct * 10).toFixed(1);
      let cy = +(lyPct * 5.625).toFixed(1);
      cx = Math.max(lblW / 2 + 12, Math.min(W - lblW / 2 - 12, cx));
      cy = Math.max(lblH / 2 + 10, Math.min(H - lblH / 2 - 10, cy));
      const rx = +(cx - lblW / 2).toFixed(1);
      const ry = +(cy - lblH / 2).toFixed(1);
      const isTopMargin = cy < ty;
      const ruleY = +(isTopMargin ? ry + lblH - 1 : ry + 1).toFixed(1);
      const ax = +Math.max(rx + 24, Math.min(rx + lblW - 14, tx)).toFixed(1);
      const elbowY = +(isTopMargin ? ruleY + 12 : ruleY - 12).toFixed(1);
      const linePath = Math.abs(tx - ax) < 6
        ? `M${ax} ${ruleY} L${tx} ${ty}`
        : `M${ax} ${ruleY} L${ax} ${elbowY} L${tx} ${ty}`;
      const badgeCx = +(rx + 10).toFixed(1);
      const badgeCy = +(ry + 12.5).toFixed(1);
      const textX = +(rx + 24).toFixed(1);
      const titleY = +(ry + 16.5).toFixed(1);
      const subY = +(ry + 33.5).toFixed(1);

      return `<g class="bv-lbl-g${idx === 0 ? " is-on" : ""}" data-bv-lbl="${idx}" tabindex="0" role="button" aria-label="标注 ${idx + 1}：${esc(title)}">
        <path class="bv-lbl-halo" d="${linePath}"/>
        <path class="bv-lbl-line" d="${linePath}"/>
        <circle class="bv-lbl-dot" cx="${tx}" cy="${ty}" r="4.2"/>
        <rect class="bv-lbl-hit" x="${(rx - 4).toFixed(1)}" y="${(ry - 4).toFixed(1)}" width="${lblW + 8}" height="${lblH + 8}" rx="8"/>
        <line class="bv-lbl-rule" x1="${textX}" y1="${ruleY}" x2="${(rx + lblW).toFixed(1)}" y2="${ruleY}"/>
        <circle class="bv-lbl-badge" cx="${badgeCx}" cy="${badgeCy}" r="8.5"/>
        <text class="bv-lbl-num" x="${badgeCx}" y="${badgeCy}">${idx + 1}</text>
        <text class="bv-lbl-title" x="${textX}" y="${titleY}">${esc(title)}</text>
        ${sub ? `<text class="bv-lbl-sub" x="${textX}" y="${subY}">${esc(sub)}</text>` : ""}
      </g>`;
    }

    const titleW = sciMeasure(title, 14, true);
    const subW = sub ? sciMeasure(sub, 11.2, true) : 0;
    const pillW = Math.round(Math.max(122, Math.min(296, Math.max(titleW, subW) + 52)));
    const pillH = sub ? 46 : 32;
    let cx = +(lxPct * 10).toFixed(1);
    let cy = +(lyPct * 5.625).toFixed(1);
    cx = Math.max(pillW / 2 + 10, Math.min(W - pillW / 2 - 10, cx));
    cy = Math.max(pillH / 2 + 8, Math.min(H - pillH / 2 - 8, cy));
    const rx = +(cx - pillW / 2).toFixed(1);
    const ry = +(cy - pillH / 2).toFixed(1);

    // Connect leader line cleanly from closest pill border midpoint to target (tx, ty)
    const dx = tx - cx;
    const dy = ty - cy;
    let ax = cx;
    let ay = cy;
    if (Math.abs(dy) * pillW >= Math.abs(dx) * pillH) {
      ay = dy >= 0 ? ry + pillH : ry;
      ax = Math.max(rx + 18, Math.min(rx + pillW - 18, cx + dx * 0.25));
    } else {
      ax = dx >= 0 ? rx + pillW : rx;
      ay = Math.max(ry + 12, Math.min(ry + pillH - 12, cy + dy * 0.25));
    }
    const linePath = `M${ax.toFixed(1)} ${ay.toFixed(1)} L${tx} ${ty}`;
    const badgeCx = +(rx + 17).toFixed(1);
    const badgeCy = +(ry + pillH / 2).toFixed(1);
    const textX = +(rx + 33).toFixed(1);
    const titleY = sub ? +(ry + 19.5).toFixed(1) : +(ry + 21).toFixed(1);
    const subY = +(ry + 36.5).toFixed(1);

    return `<g class="bv-lbl-g${idx === 0 ? " is-on" : ""}" data-bv-lbl="${idx}" tabindex="0" role="button" aria-label="标注 ${idx + 1}：${esc(title)}">
      <path class="bv-lbl-halo" d="${linePath}"/>
      <path class="bv-lbl-line" d="${linePath}"/>
      <circle class="bv-lbl-dot" cx="${tx}" cy="${ty}" r="5.2"/>
      <rect class="bv-lbl-pill" x="${rx}" y="${ry}" width="${pillW}" height="${pillH}" rx="11"/>
      <circle class="bv-lbl-badge" cx="${badgeCx}" cy="${badgeCy}" r="10"/>
      <text class="bv-lbl-num" x="${badgeCx}" y="${badgeCy}">${idx + 1}</text>
      <text class="bv-lbl-title" x="${textX}" y="${titleY}">${esc(title)}</text>
      ${sub ? `<text class="bv-lbl-sub" x="${textX}" y="${subY}">${esc(sub)}</text>` : ""}
    </g>`;
  }).join("");
  return `<svg class="bv-plate-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="false">${parts}</svg>`;
}

/* ── 1. Ch01 生命组织 11 层阶梯 + 正负反馈闭环（720×520 上下双区，1:1 清晰大字） ── */
function svgOrgFeedback() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="520" viewBox="0 0 720 520" role="img" aria-label="生命组织层次与正负反馈对比示意图">
    <!-- Top Panel: 11 Levels -->
    <rect x="10" y="10" width="700" height="244" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">生命组织 11 层阶梯（每一层跃升都涌现新性质 Emergent Properties）</text>

    <g font-size="13" font-weight="700" fill="var(--ink)">
      <!-- Col 1: 1-3 -->
      <rect x="26" y="54" width="208" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
      <text x="38" y="77">1. 分子 Molecule (DNA)</text>
      <rect x="26" y="100" width="208" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
      <text x="38" y="123">2. 细胞器 Organelle</text>
      <rect x="26" y="146" width="208" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
      <text x="38" y="169">3. 细胞 Cell（最小单位）</text>

      <!-- Col 2: 4-7 -->
      <rect x="250" y="54" width="214" height="58" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)" stroke-width="1.4"/>
      <text x="264" y="79" fill="var(--ink)">4. 组织 Tissue → 5. 器官</text>
      <text x="264" y="100" font-size="12" fill="var(--ink2)">多细胞分工协作形成器官</text>

      <rect x="250" y="124" width="214" height="58" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)" stroke-width="1.4"/>
      <text x="264" y="149" fill="var(--ink)">6. 器官系统 → 7. 个体</text>
      <text x="264" y="170" font-size="12" fill="var(--ink2)">完整独立的生物个体 Organism</text>

      <!-- Col 3: 10-11 -->
      <rect x="480" y="54" width="214" height="90" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)" stroke-width="1.4"/>
      <text x="494" y="78" font-weight="800" fill="var(--accent)">10. 生态系统 Ecosystem</text>
      <text x="494" y="101" font-size="12.5" fill="var(--ink2)">= 群落 + 非生物环境</text>
      <text x="494" y="123" font-size="12" fill="var(--ink2)">（水、土壤、光照、气候）</text>

      <rect x="480" y="154" width="214" height="84" rx="10" fill="var(--lab-surface-2)" stroke="var(--accent)" stroke-width="1.5" stroke-dasharray="5 3"/>
      <text x="494" y="178" font-weight="800" fill="var(--accent)">11. 生物圈 Biosphere</text>
      <text x="494" y="201" font-size="12" fill="var(--ink2)">地球全部生态系统的总和</text>
      <text x="494" y="224" font-size="12.5" font-weight="800" fill="var(--primary-ink)">能量单向流 · 物质可循环</text>

      <!-- Bottom Left: 8-9 -->
      <rect x="26" y="196" width="438" height="42" rx="9" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.4"/>
      <text x="40" y="222" font-size="13.5" font-weight="800" fill="var(--ink)">8. 种群 Population → 9. 群落 Community（仅含生物）</text>
    </g>

    <!-- Bottom Panel: Negative vs Positive Feedback -->
    <rect x="10" y="268" width="700" height="242" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="296" font-size="15.5" font-weight="800" fill="var(--accent)">稳态调节：负反馈（维持稳态的主流）vs 正反馈（突发放大）</text>

    <!-- Negative Feedback Row -->
    <rect x="26" y="310" width="668" height="88" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="42" y="332" font-size="13.5" font-weight="800" fill="var(--accent)">Negative Feedback 负反馈（抑制源头 · 维持稳态）</text>
    ${sciBox(104, 362, "血糖升高 ↑", { minW: 124, minH: 36, rx: 8, fs: 13, fw: "700", stroke: "var(--accent)", sw: 1.2 })}
    <path d="M166 362h32" stroke="var(--accent)" stroke-width="2.2"/><polygon points="196,357 206,362 196,367" fill="var(--accent)"/>
    ${sciBox(271, 362, "分泌胰岛素", { minW: 130, minH: 36, rx: 8, fs: 13, fw: "700", stroke: "var(--accent)", sw: 1.2 })}
    <path d="M336 362h32" stroke="var(--accent)" stroke-width="2.2"/><polygon points="366,357 376,362 366,367" fill="var(--accent)"/>
    ${sciBox(433, 362, "血糖回落", { minW: 114, minH: 36, rx: 8, fs: 13, fw: "700", stroke: "var(--accent)", sw: 1.2 })}
    <text x="510" y="357" font-size="12.5" font-weight="800" fill="var(--accent)">⊣ 削弱初始刺激</text>
    <text x="510" y="377" font-size="12" fill="var(--ink2)">停止继续分泌胰岛素</text>

    <!-- Positive Feedback Row -->
    <rect x="26" y="408" width="668" height="88" rx="10" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.4"/>
    <text x="42" y="430" font-size="13.5" font-weight="800" fill="var(--primary-ink)">Positive Feedback 正反馈（自我放大 · 须外部事件终止）</text>
    ${sciBox(104, 460, "破损 / 分娩", { minW: 124, minH: 36, rx: 8, fs: 13, fw: "700", stroke: "var(--primary)", sw: 1.2 })}
    <path d="M166 460h32" stroke="var(--primary)" stroke-width="2.2"/><polygon points="196,455 206,460 196,465" fill="var(--primary)"/>
    ${sciBox(271, 460, "血小板 / 宫缩", { minW: 130, minH: 36, rx: 8, fs: 13, fw: "700", stroke: "var(--primary)", sw: 1.2 })}
    <path d="M336 460h32" stroke="var(--primary)" stroke-width="2.2"/><polygon points="366,455 376,460 366,465" fill="var(--primary)"/>
    ${sciBox(433, 460, "加速聚集", { minW: 114, minH: 36, rx: 8, fs: 13, fw: "700", stroke: "var(--primary)", sw: 1.2 })}
    <text x="510" y="455" font-size="12.5" font-weight="800" fill="var(--primary-ink)">+ 自我级联放大</text>
    <text x="510" y="475" font-size="12" fill="var(--ink2)">直至封口或娩出才停</text>
  </svg>`;
}

/* ── 2. Ch05(上) 碳水化合物 α/β 键角 + 脂质饱和度与两亲磷脂（720×566 上下双区） ── */
function svgCarbLipid() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="566" viewBox="0 0 720 566" role="img" aria-label="α/β葡萄糖构型与饱和/不饱和脂肪酸折弯结构对比">
    <!-- Top Panel: Carbohydrates -->
    <rect x="10" y="10" width="700" height="266" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">碳水化合物：α vs β 键角决定「粮食」还是「木头」</text>

    <g transform="translate(26,52)">
      <rect x="0" y="0" width="668" height="98" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
      <text x="16" y="25" font-size="13.5" font-weight="800" fill="var(--accent)">α-1,4 糖苷键（Starch 淀粉 / Glycogen 糖原）</text>
      <g transform="translate(20,40)" stroke="var(--accent)" stroke-width="2" fill="var(--lab-surface)">
        <polygon points="18,0 46,0 58,19 46,38 18,38 6,19"/>
        <polygon points="88,0 116,0 128,19 116,38 88,38 76,19"/>
        <polygon points="158,0 186,0 198,19 186,38 158,38 146,19"/>
        <path d="M58 19 L67 34 L76 19 M128 19 L137 34 L146 19" fill="none" stroke="var(--primary)" stroke-width="2.4"/>
        <text x="32" y="23" text-anchor="middle" font-size="12" font-weight="800" stroke="none" fill="var(--ink)">Glc</text>
        <text x="102" y="23" text-anchor="middle" font-size="12" font-weight="800" stroke="none" fill="var(--ink)">Glc</text>
        <text x="172" y="23" text-anchor="middle" font-size="12" font-weight="800" stroke="none" fill="var(--ink)">Glc</text>
      </g>
      <text x="246" y="54" font-size="13.5" font-weight="800" fill="var(--accent)">所有氧桥同侧朝下 → 自然卷成螺旋</text>
      <text x="246" y="79" font-size="12.5" fill="var(--ink2)">人类淀粉酶（amylase）专一识别并水解 α 键供能</text>
    </g>

    <g transform="translate(26,162)">
      <rect x="0" y="0" width="668" height="100" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)" stroke-width="1.4"/>
      <text x="16" y="25" font-size="13.5" font-weight="800" fill="var(--ink)">β-1,4 糖苷键（Cellulose 纤维素 · 植物细胞壁）</text>
      <g transform="translate(20,38)" stroke="var(--ink)" stroke-width="1.9" fill="var(--lab-surface)">
        <polygon points="18,0 46,0 58,17 46,34 18,34 6,17"/>
        <polygon points="88,0 116,0 128,17 116,34 88,34 76,17"/>
        <polygon points="158,0 186,0 198,17 186,34 158,34 146,17"/>
        <path d="M58 17 L76 17 M128 17 L146 17" stroke="var(--primary)" stroke-width="2.4"/>
        <text x="32" y="21" text-anchor="middle" font-size="11.5" font-weight="800" stroke="none" fill="var(--ink)">正</text>
        <text x="102" y="21" text-anchor="middle" font-size="10.5" font-weight="800" stroke="none" fill="var(--primary-ink)">翻180°</text>
        <text x="172" y="21" text-anchor="middle" font-size="11.5" font-weight="800" stroke="none" fill="var(--ink)">正</text>
        <line x1="32" y1="36" x2="32" y2="48" stroke="var(--accent)" stroke-dasharray="3 2"/>
        <line x1="102" y1="36" x2="102" y2="48" stroke="var(--accent)" stroke-dasharray="3 2"/>
        <line x1="172" y1="36" x2="172" y2="48" stroke="var(--accent)" stroke-dasharray="3 2"/>
        <line x1="8" y1="51" x2="198" y2="51" stroke="var(--ink2)" stroke-width="2.5"/>
      </g>
      <text x="246" y="54" font-size="13.5" font-weight="800" fill="var(--primary-ink)">相邻单体交替翻转 180° → 笔直微纤丝</text>
      <text x="246" y="79" font-size="12.5" fill="var(--ink2)">链间氢键紧密捆成强韧建材；人体无法水解 β 键</text>
    </g>

    <!-- Bottom Panel: Lipids -->
    <rect x="10" y="290" width="700" height="266" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="318" font-size="15.5" font-weight="800" fill="var(--accent)">脂质：饱和直链 vs 顺式弯折（cis-kink）与两亲磷脂</text>

    <rect x="26" y="332" width="326" height="106" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="42" y="355" font-size="13.5" font-weight="800" fill="var(--ink)">Saturated 饱和脂肪</text>
    <g stroke="var(--ink)" stroke-width="2.4" fill="none">
      <polyline points="46,374 68,384 90,374 112,384 134,374 156,384 178,374 200,384 222,374"/>
      <polyline points="46,396 68,406 90,396 112,406 134,396 156,406 178,396 200,406 222,396"/>
    </g>
    <text x="42" y="427" font-size="12.5" font-weight="700" fill="var(--ink2)">无 C=C 双键 · 含氢最多 · 紧密堆叠 → 固态</text>

    <rect x="368" y="332" width="326" height="106" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <text x="384" y="355" font-size="13.5" font-weight="800" fill="var(--primary-ink)">Unsaturated 不饱和脂肪</text>
    <g stroke="var(--primary)" stroke-width="2.4" fill="none">
      <polyline points="388,376 410,386 432,376 454,386 476,372 502,382 526,398 552,406"/>
      <circle cx="465" cy="379" r="11" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="3 2"/>
    </g>
    <text x="384" y="427" font-size="12.5" font-weight="700" fill="var(--primary-ink)">顺式双键（cis）折弯顶开 · 松散 → 液态油</text>

    <rect x="26" y="448" width="668" height="94" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <polyline points="66,496 61,516 68,536" fill="none" stroke="var(--ink)" stroke-width="2.4"/>
    <polyline points="82,496 89,514 100,534" fill="none" stroke="var(--primary)" stroke-width="2.4"/>
    ${sciCircleBadge(74, 476, "PO4-", { fs: 11, pad: 7, fill: "var(--accent)", stroke: "var(--ink)", sw: 1.6, textFill: "var(--on-accent)" })}
    <text x="122" y="472" font-size="14" font-weight="800" fill="var(--accent)">Phospholipid 磷脂 = 两亲分子（Amphipathic）</text>
    <text x="122" y="497" font-size="13" font-weight="700" fill="var(--ink)">亲水磷酸头（带电荷喜水） + 两条疏水脂肪酸尾（无电荷怕水）</text>
    <text x="122" y="522" font-size="13" font-weight="800" fill="var(--accent)">入水后靠疏水效应自发拼成 Bilayer 磷脂双分子层</text>
  </svg>`;
}

/* ── 3. Ch05(下) 蛋白质四级结构 + DNA 反向平行与 2'-OH（720×528） ── */
function svgProteinDna() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="528" viewBox="0 0 720 528" role="img" aria-label="蛋白质四级结构作用力与DNA反向平行双螺旋及2'-OH差异">
    <!-- Top Panel: Protein 2x2 -->
    <rect x="10" y="10" width="700" height="238" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">蛋白质四级折叠作用力对照（二级看主链骨架 · 三级看 R 基）</text>

    <g font-size="13">
      <rect x="26" y="52" width="326" height="86" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="42" y="76" font-size="14" font-weight="800" fill="var(--ink)">1° 一级 Primary</text>
      <circle cx="52" cy="100" r="7" fill="var(--accent)"/><circle cx="78" cy="100" r="7" fill="var(--primary)"/><circle cx="104" cy="100" r="7" fill="var(--accent)"/><circle cx="130" cy="100" r="7" fill="var(--ink2)"/>
      <line x1="59" y1="100" x2="123" y2="100" stroke="var(--ink)" stroke-width="2.2"/>
      <text x="152" y="105" font-size="12.5" fill="var(--ink2)">共价肽键（变性不断）</text>

      <rect x="368" y="52" width="326" height="86" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <text x="384" y="76" font-size="14" font-weight="800" fill="var(--accent)">2° 二级 Secondary</text>
      <path d="M386 102 c10,-14 20,14 30,0 c10,-14 20,14 30,0" fill="none" stroke="var(--accent)" stroke-width="2.6"/>
      <text x="460" y="99" font-size="12.5" font-weight="700" fill="var(--ink)">α 螺旋 / β 折叠片</text>
      <text x="460" y="121" font-size="12.5" font-weight="800" fill="var(--accent)">仅靠主链骨架氢键！</text>

      <rect x="26" y="148" width="326" height="86" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <text x="42" y="172" font-size="14" font-weight="800" fill="var(--primary-ink)">3° 三级 Tertiary</text>
      <path d="M46 206 c8,-22 40,-20 38,0 c-2,16 32,14 36,-10" fill="none" stroke="var(--primary)" stroke-width="2.6"/>
      <line x1="64" y1="190" x2="100" y2="206" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 2"/>
      <text x="136" y="196" font-size="12.5" font-weight="800" fill="var(--ink)">-S-S- 二硫键 + 弱键</text>
      <text x="136" y="218" font-size="12.5" fill="var(--ink2)">R 基疏水/氢/离子作用</text>

      <rect x="368" y="148" width="326" height="86" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="384" y="172" font-size="14" font-weight="800" fill="var(--ink)">4° 四级 Quaternary</text>
      <circle cx="408" cy="202" r="13" fill="var(--accent)" opacity=".78"/><circle cx="430" cy="202" r="13" fill="var(--primary)" opacity=".78"/>
      <text x="458" y="196" font-size="12.5" font-weight="800" fill="var(--ink)">多条多肽亚基拼装</text>
      <text x="458" y="218" font-size="12.5" fill="var(--ink2)">如血红蛋白(4链) / 胶原</text>
    </g>

    <!-- Bottom Left: Antiparallel DNA (10..440) -->
    <rect x="10" y="262" width="430" height="256" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="290" font-size="15" font-weight="800" fill="var(--accent)">DNA 反向平行双螺旋：A=T vs G≡C</text>
    <line x1="50" y1="330" x2="404" y2="330" stroke="var(--accent)" stroke-width="3.4"/>
    <line x1="50" y1="414" x2="404" y2="414" stroke="var(--primary)" stroke-width="3.4"/>
    <text x="26" y="335" font-size="13.5" font-weight="800" fill="var(--accent)">5'</text>
    <text x="412" y="335" font-size="13.5" font-weight="800" fill="var(--accent)">3'</text>
    <text x="26" y="419" font-size="13.5" font-weight="800" fill="var(--primary-ink)">3'</text>
    <text x="412" y="419" font-size="13.5" font-weight="800" fill="var(--primary-ink)">5'</text>
    <g font-size="13" font-weight="800" text-anchor="middle">
      <rect x="86" y="338" width="44" height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)"/><text x="108" y="355" fill="var(--ink)">A</text>
      <rect x="86" y="382" width="44" height="24" rx="5" fill="var(--primary-bg)" stroke="var(--primary)"/><text x="108" y="399" fill="var(--ink)">T</text>
      <line x1="100" y1="362" x2="100" y2="382" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="3 2"/>
      <line x1="116" y1="362" x2="116" y2="382" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="3 2"/>
      <text x="108" y="446" font-size="12.5" fill="var(--ink2)">2 条氢键</text>

      <rect x="206" y="338" width="44" height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)"/><text x="228" y="355" fill="var(--ink)">G</text>
      <rect x="206" y="382" width="44" height="24" rx="5" fill="var(--primary-bg)" stroke="var(--primary)"/><text x="228" y="399" fill="var(--ink)">C</text>
      <line x1="215" y1="362" x2="215" y2="382" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 2"/>
      <line x1="228" y1="362" x2="228" y2="382" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 2"/>
      <line x1="241" y1="362" x2="241" y2="382" stroke="var(--accent)" stroke-width="2" stroke-dasharray="3 2"/>
      <text x="228" y="446" font-size="12.5" fill="var(--accent)">3 条氢键（更耐热）</text>

      <rect x="26" y="464" width="398" height="40" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="225" y="489" font-size="12.5" font-weight="800" fill="var(--ink)">双环嘌呤 (A, G) 配 单环嘧啶 (C, T) → 直径恒定</text>
    </g>

    <!-- Bottom Right: DNA vs RNA 2'-OH (454..710) -->
    <rect x="454" y="262" width="256" height="256" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="470" y="290" font-size="15" font-weight="800" fill="var(--primary-ink)">DNA 为什么比 RNA 稳？</text>

    <rect x="470" y="306" width="224" height="94" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <polygon points="512,320 538,338 528,366 496,366 486,338" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2"/>
    <text x="512" y="349" text-anchor="middle" font-size="12" font-weight="800" fill="var(--ink)">DNA</text>
    <text x="554" y="344" font-size="14" font-weight="800" fill="var(--accent)">2'-H（稳定！）</text>
    <text x="554" y="368" font-size="12.5" fill="var(--ink2)">脱氧核糖缺活泼羟基</text>
    <text x="554" y="388" font-size="12" fill="var(--ink2)">适合长期存遗传档案</text>

    <rect x="470" y="410" width="224" height="94" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <polygon points="512,424 538,442 528,470 496,470 486,442" fill="var(--lab-surface)" stroke="var(--primary)" stroke-width="2"/>
    <text x="512" y="453" text-anchor="middle" font-size="12" font-weight="800" fill="var(--ink)">RNA</text>
    <text x="554" y="448" font-size="14" font-weight="800" fill="var(--primary-ink)">2'-OH（易水解）</text>
    <text x="554" y="472" font-size="12.5" fill="var(--ink2)">核糖带活泼羟基易断链</text>
    <text x="554" y="492" font-size="12" fill="var(--ink2)">用完即弃的临时信使</text>
  </svg>`;
}

/* ── 4. Ch08 渗透六形态 + 钠钾泵生电（720×546 上下双区） ── */
function svgTonicityPump() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="546" viewBox="0 0 720 546" role="img" aria-label="动植物细胞在低渗等渗高渗溶液中的形态与钠钾泵3出2进示意图">
    <!-- Top Panel: Tonicity 6 states -->
    <rect x="10" y="10" width="700" height="292" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">渗透结局一眼看懂：动物细胞（无壁）vs 植物细胞（有壁）</text>

    <g font-size="13.5" font-weight="800" text-anchor="middle">
      <text x="178" y="68" fill="var(--accent)">低渗 Hypotonic</text>
      <text x="388" y="68" fill="var(--ink)">等渗 Isotonic</text>
      <text x="598" y="68" fill="var(--primary-ink)">高渗 Hypertonic</text>

      <!-- Animal Row -->
      <text x="32" y="122" text-anchor="start" font-size="13.5" fill="var(--ink2)">动物</text>
      <circle cx="178" cy="116" r="28" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="2.4" stroke-dasharray="5 3"/>
      <text x="178" y="121" font-size="12.5" fill="var(--primary-ink)">入水爆</text>
      <text x="178" y="164" font-size="13" fill="var(--primary-ink)">Lysed 胀破</text>

      <circle cx="388" cy="116" r="27" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.2"/>
      <text x="388" y="121" font-size="12.5" fill="var(--accent)">进 = 出</text>
      <text x="388" y="164" font-size="13" fill="var(--accent)">Normal 最佳</text>

      <path d="M578,108 q10,-16 21,-7 q16,-9 21,9 q9,14 -7,21 q-12,14 -25,2 q-16,0 -10,-25z" fill="var(--lab-surface-2)" stroke="var(--ink2)" stroke-width="2.2"/>
      <text x="598" y="164" font-size="13" fill="var(--ink2)">Shriveled 皱缩</text>

      <!-- Plant Row -->
      <text x="32" y="236" text-anchor="start" font-size="13.5" fill="var(--ink2)">植物</text>
      <rect x="136" y="190" width="84" height="68" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="3"/>
      <rect x="146" y="200" width="64" height="48" rx="7" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="1.6"/>
      <text x="178" y="229" font-size="12" fill="var(--accent)">液泡撑满</text>
      <text x="178" y="282" font-size="13" fill="var(--accent)">Turgid 膨胀最佳</text>

      <rect x="346" y="190" width="84" height="68" rx="11" fill="var(--lab-surface-2)" stroke="var(--ink2)" stroke-width="2.6"/>
      <rect x="358" y="203" width="60" height="42" rx="6" fill="var(--lab-surface)" stroke="var(--ink2)" stroke-width="1.4"/>
      <text x="388" y="229" font-size="12" fill="var(--ink2)">缺膨压</text>
      <text x="388" y="282" font-size="13" fill="var(--ink2)">Flaccid 软塌萎蔫</text>

      <rect x="556" y="190" width="84" height="68" rx="11" fill="var(--lab-surface-2)" stroke="var(--primary)" stroke-width="2.6"/>
      <ellipse cx="598" cy="224" rx="29" ry="18" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.8"/>
      <text x="598" y="229" font-size="11.5" fill="var(--primary-ink)">膜收缩</text>
      <text x="598" y="282" font-size="13" fill="var(--primary-ink)">Plasmolysis 质壁分离</text>
    </g>

    <!-- Bottom Panel: Na+/K+ Pump -->
    <rect x="10" y="316" width="700" height="220" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="344" font-size="15.5" font-weight="800" fill="var(--primary-ink)">Na+/K+ 钠钾泵（主动生电泵 · 每次消耗 1 ATP）</text>

    <!-- Left schematic (26..396) -->
    <text x="212" y="372" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink2)">胞外 Extracellular（高 Na+ / 低 K+）</text>
    <rect x="26" y="418" width="372" height="44" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <rect x="172" y="398" width="82" height="84" rx="16" fill="var(--lab-surface)" stroke="var(--primary)" stroke-width="2.5"/>
    <text x="213" y="436" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--ink)">载体泵</text>
    <text x="213" y="456" text-anchor="middle" font-size="12" font-weight="800" fill="var(--primary-ink)">1 ATP</text>

    <path d="M132 492 V390" stroke="var(--primary)" stroke-width="2.8"/><polygon points="127,395 132,382 137,395" fill="var(--primary)"/>
    <text x="118" y="408" text-anchor="end" font-size="13.5" font-weight="800" fill="var(--primary-ink)">3 Na+ 出</text>

    <path d="M294 390 V492" stroke="var(--accent)" stroke-width="2.8"/><polygon points="289,487 294,500 299,487" fill="var(--accent)"/>
    <text x="308" y="486" text-anchor="start" font-size="13.5" font-weight="800" fill="var(--accent)">2 K+ 进</text>
    <text x="212" y="518" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink2)">胞内 Cytoplasm（低 Na+ / 高 K+ · 负电位）</text>

    <!-- Right takeaway card (416..694) -->
    <rect x="416" y="366" width="278" height="152" rx="12" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.4"/>
    <text x="434" y="396" font-size="14" font-weight="800" fill="var(--primary-ink)">生电效应要点</text>
    <text x="434" y="424" font-size="13" font-weight="700" fill="var(--ink)">• 每轮净移出 +1 正电荷</text>
    <text x="434" y="449" font-size="13" fill="var(--ink2)">• 造就内负外正的跨膜电位</text>
    <text x="434" y="474" font-size="13" fill="var(--ink2)">• 磷酸化改构象放 Na+ 出胞</text>
    <text x="434" y="499" font-size="13" fill="var(--ink2)">• 去磷酸化复位放 K+ 入胞</text>
  </svg>`;
}

/* ── 5. Ch09(上) 四大通讯距离模式（720×372 2×2 宽舒网格） ── */
function svgSignalingModes() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="372" viewBox="0 0 720 372" role="img" aria-label="四种细胞通讯距离模式对比图：直接接触、旁分泌、突触信号与内分泌信号">
    <rect x="10" y="10" width="700" height="352" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">多细胞生物四大通讯距离：从「贴脸握手」到「血液全身广播」</text>

    <!-- 1. Direct Contact (TL: x=24, y=54, w=328, h=140) -->
    <g>
      <rect x="24" y="54" width="328" height="140" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="38" y="88" width="52" height="58" rx="14" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
      <rect x="114" y="88" width="52" height="58" rx="14" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
      <rect x="88" y="106" width="28" height="10" rx="3" fill="var(--primary)"/>
      <rect x="88" y="124" width="28" height="10" rx="3" fill="var(--primary)"/>
      <circle cx="64" cy="117" r="8" fill="var(--lab-surface)" stroke="var(--accent)"/>
      <circle cx="140" cy="117" r="8" fill="var(--lab-surface)" stroke="var(--accent)"/>
      <text x="176" y="82" font-size="13.5" font-weight="800" fill="var(--accent)">1. 直接接触 Direct</text>
      <text x="176" y="108" font-size="12" font-weight="800" fill="var(--ink)">面对面贴合 / 胞质直连</text>
      <text x="176" y="132" font-size="11.5" fill="var(--ink2)">动物间隙连接 · 植物胞间连丝</text>
      <text x="176" y="155" font-size="11.5" fill="var(--ink2)">表面分子互认（免疫 / 胚胎）</text>
    </g>

    <!-- 2. Paracrine (TR: x=368, y=54, w=328, h=140) -->
    <g>
      <rect x="368" y="54" width="328" height="140" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <circle cx="408" cy="122" r="24" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.8"/>
      <text x="408" y="127" text-anchor="middle" font-size="12" font-weight="800" fill="var(--primary-ink)">分泌</text>
      <circle cx="445" cy="108" r="3.5" fill="var(--primary)"/><circle cx="456" cy="122" r="3.5" fill="var(--primary)"/>
      <circle cx="447" cy="136" r="3.5" fill="var(--primary)"/><circle cx="465" cy="106" r="3.5" fill="var(--primary)"/>
      <circle cx="466" cy="138" r="3.5" fill="var(--primary)"/>
      <circle cx="496" cy="102" r="16" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6"/>
      <circle cx="496" cy="144" r="16" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6"/>
      <text x="496" y="107" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--accent)">靶</text>
      <text x="496" y="149" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--accent)">靶</text>
      <text x="524" y="82" font-size="14" font-weight="800" fill="var(--accent)">2. 旁分泌 Paracrine</text>
      <text x="524" y="108" font-size="12.5" font-weight="800" fill="var(--ink)">短距离局部扩散</text>
      <text x="524" y="132" font-size="12" fill="var(--ink2)">分泌局部调节因子影响近邻</text>
      <text x="524" y="155" font-size="12" fill="var(--ink2)">如生长因子促周围细胞分裂</text>
    </g>

    <!-- 3. Synaptic (BL: x=24, y=208, w=328, h=140) -->
    <g>
      <rect x="24" y="208" width="328" height="140" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <path d="M36,270 h38 c9,0 14,-14 22,-14 v44 c-8,0 -13,-14 -22,-14 h-38z" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
      <text x="64" y="282" text-anchor="middle" font-size="11" font-weight="800" fill="var(--accent)">神经</text>
      <circle cx="105" cy="268" r="3.2" fill="var(--primary)"/><circle cx="111" cy="278" r="3.2" fill="var(--primary)"/><circle cx="106" cy="288" r="3.2" fill="var(--primary)"/>
      <rect x="120" y="252" width="48" height="52" rx="14" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.8"/>
      <text x="144" y="283" text-anchor="middle" font-size="12" font-weight="800" fill="var(--primary-ink)">靶胞</text>
      <text x="176" y="236" font-size="13.5" font-weight="800" fill="var(--accent)">3. 突触信号 Synaptic</text>
      <text x="176" y="262" font-size="12" font-weight="800" fill="var(--ink)">跨极窄突触间隙点对点</text>
      <text x="176" y="286" font-size="11.5" fill="var(--ink2)">释放神经递质（递质扩散）</text>
      <text x="176" y="309" font-size="11.5" fill="var(--ink2)">触发离子通道 · 毫秒级响应</text>
    </g>

    <!-- 4. Endocrine (BR: x=368, y=208, w=328, h=140) -->
    <g>
      <rect x="368" y="208" width="328" height="140" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <circle cx="398" cy="282" r="19" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.8"/>
      <text x="398" y="287" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--primary-ink)">腺体</text>
      <rect x="424" y="270" width="54" height="24" rx="10" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.6"/>
      <circle cx="437" cy="282" r="3.2" fill="var(--primary)"/><circle cx="451" cy="282" r="3.2" fill="var(--primary)"/><circle cx="465" cy="282" r="3.2" fill="var(--primary)"/>
      <text x="451" y="262" text-anchor="middle" font-size="11" font-weight="700" fill="var(--primary-ink)">血液</text>
      <circle cx="502" cy="282" r="19" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
      <text x="502" y="287" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--accent)">远靶</text>
      <text x="530" y="236" font-size="14" font-weight="800" fill="var(--primary-ink)">4. 内分泌 Endocrine</text>
      <text x="530" y="262" font-size="12.5" font-weight="800" fill="var(--ink)">激素经血液长距离广播</text>
      <text x="530" y="286" font-size="12" fill="var(--ink2)">仅带专属受体的靶器官响应</text>
      <text x="530" y="309" font-size="12" fill="var(--ink2)">代表：胰岛素 · 肾上腺素</text>
    </g>
  </svg>`;
}

/* ── 6. Ch09(上) 四大受体对比（720×438 2×2 舒展大字网格） ── */
function svgReceptors() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="438" viewBox="0 0 720 438" role="img" aria-label="三类质膜受体与胞内受体跨膜结构对比图">
    <rect x="10" y="10" width="700" height="418" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">四大受体对比：亲水配体认膜受体 · 疏水激素直穿找胞内受体</text>

    <!-- 1. GPCR (TL: 24, 54, 328, 174) -->
    <g>
      <rect x="24" y="54" width="328" height="174" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="38" y="104" width="142" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.2" opacity=".82"/>
      <path d="M52,96 v44 c0,7 11,7 11,0 v-44 c0,-7 11,-7 11,0 v44 c0,7 11,7 11,0 v-44 c0,-7 11,-7 11,0 v44" fill="none" stroke="var(--accent)" stroke-width="3.2"/>
      ${sciCircleBadge(74, 74, "Lig", { fs: 9.5, pad: 6, fill: "var(--primary)", stroke: "var(--primary)", sw: 1.4, textFill: "#fff" })}
      ${sciBox(140, 162, "G蛋白+GTP", { minW: 84, minH: 28, rx: 8, fs: 11.5, fill: "var(--primary-bg)", stroke: "var(--primary)", sw: 1.3 })}
      <text x="188" y="88" font-size="13.5" font-weight="800" fill="var(--accent)">1. GPCR（7次跨膜）</text>
      <text x="188" y="114" font-size="12" fill="var(--ink)">• 水溶性配体结合变构</text>
      <text x="188" y="138" font-size="12" fill="var(--ink2)">• GDP 换 GTP 激活下游</text>
      <text x="188" y="162" font-size="12" fill="var(--ink2)">• 自水解 GTP 自动关机</text>
      <text x="42" y="210" font-size="11.5" fill="var(--ink2)">自带倒计时弹簧开关</text>
    </g>

    <!-- 2. RTK (TR: 368, 54, 328, 174) -->
    <g>
      <rect x="368" y="54" width="328" height="174" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="382" y="104" width="136" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.2" opacity=".82"/>
      <rect x="418" y="88" width="18" height="72" rx="6" fill="var(--accent)" opacity=".86"/>
      <rect x="462" y="88" width="18" height="72" rx="6" fill="var(--accent)" opacity=".86"/>
      <circle cx="427" cy="76" r="8.5" fill="var(--primary)"/><circle cx="471" cy="76" r="8.5" fill="var(--primary)"/>
      <circle cx="410" cy="152" r="8" fill="var(--primary)"/><text x="410" y="156" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">P</text>
      <circle cx="488" cy="152" r="8" fill="var(--primary)"/><text x="488" y="156" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">P</text>
      <path d="M410 164 l-14 18 M488 164 l14 18" stroke="var(--primary)" stroke-width="2.2"/>
      <text x="530" y="88" font-size="14" font-weight="800" fill="var(--primary-ink)">2. RTK（二聚激酶）</text>
      <text x="530" y="114" font-size="12.5" fill="var(--ink)">• 受体自身就带激酶活性</text>
      <text x="530" y="138" font-size="12.5" fill="var(--ink2)">• 拼二聚体交叉自磷酸化</text>
      <text x="530" y="162" font-size="12.5" fill="var(--ink2)">• 一次拉起多条信号分支</text>
      <text x="386" y="210" font-size="11.5" fill="var(--ink2)">多个 P 停机坪一拖多</text>
    </g>

    <!-- 3. Ion Channel (BL: 24, 240, 328, 174) -->
    <g>
      <rect x="24" y="240" width="328" height="174" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="38" y="298" width="136" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.2" opacity=".82"/>
      <rect x="74" y="286" width="18" height="54" rx="6" fill="var(--ink2)" opacity=".82"/>
      <rect x="120" y="286" width="18" height="54" rx="6" fill="var(--ink2)" opacity=".82"/>
      <circle cx="64" cy="294" r="8" fill="var(--primary)"/>
      <text x="106" y="272" text-anchor="middle" font-size="12" font-weight="800" fill="var(--accent)">Na+ / Ca2+</text>
      <path d="M106 280 V364" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="4 3"/>
      <polygon points="101,358 106,368 111,358" fill="var(--accent)"/>
      <text x="186" y="274" font-size="14" font-weight="800" fill="var(--ink)">3. 配体门控离子通道</text>
      <text x="186" y="302" font-size="12.5" fill="var(--ink)">• 配体扣上毫秒级开门</text>
      <text x="186" y="326" font-size="12.5" fill="var(--ink2)">• 离子顺梯度涌入或涌出</text>
      <text x="186" y="350" font-size="12.5" fill="var(--ink2)">• 直接改写跨膜电位</text>
      <text x="42" y="396" font-size="11.5" fill="var(--ink2)">响应最快（神经突触传导）</text>
    </g>

    <!-- 4. Intracellular (BR: 368, 240, 328, 174) -->
    <g>
      <rect x="368" y="240" width="328" height="174" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="382" y="294" width="136" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.2" opacity=".82"/>
      <polygon points="450,256 462,265 457,278 443,278 438,265" fill="var(--primary)"/>
      <path d="M450 280 V336" stroke="var(--primary)" stroke-width="2.6"/>
      <polygon points="445,330 450,340 455,330" fill="var(--primary)"/>
      <rect x="392" y="344" width="118" height="30" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
      <text x="451" y="364" text-anchor="middle" font-size="12" font-weight="800" fill="var(--accent)">胞内受体 → DNA</text>
      <text x="524" y="274" font-size="13.5" font-weight="800" fill="var(--accent)">4. 胞内受体（类固醇）</text>
      <text x="524" y="302" font-size="12" fill="var(--ink)">• 疏水小分子直穿脂双层</text>
      <text x="524" y="326" font-size="12" fill="var(--ink2)">• 在胞质或核内结合受体</text>
      <text x="524" y="350" font-size="12" fill="var(--ink2)">• 进核充当转录因子调基因</text>
      <text x="386" y="396" font-size="11.5" fill="var(--ink2)">起效较慢但效果最持久</text>
    </g>
  </svg>`;
}

/* ── 7. Ch09(上) 磷酸化开关 + 1→10^8 放大漏斗（720×532 上下双区，1:1 大字） ── */
function svgPhosphoAmp() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="532" viewBox="0 0 720 532" role="img" aria-label="磷酸化可逆构象开关与肾上腺素1到10的8次方指数放大漏斗图">
    <!-- Top Panel: Phosphorylation Molecular Switch -->
    <rect x="10" y="10" width="700" height="248" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">磷酸化「分子电灯开关」：带强负电的磷酸补丁掰开蛋白构象</text>

    <!-- Inactive Protein (left) -->
    <rect x="36" y="104" width="166" height="78" rx="24" fill="var(--lab-surface-2)" stroke="var(--ink2)" stroke-width="2.2"/>
    <text x="119" y="138" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)">未磷酸化蛋白</text>
    <text x="119" y="162" text-anchor="middle" font-size="12.5" fill="var(--ink2)">活性口袋闭合（OFF）</text>

    <!-- Active Protein (right) -->
    <path d="M510,112 c0,-16 18,-26 44,-26 h76 c22,0 36,14 36,32 v50 c0,18 -14,28 -36,28 h-70 c-28,0 -50,-10 -50,-26 v-16 l26,-13 l-26,-13z" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.4"/>
    <rect x="616" y="74" width="66" height="28" rx="14" fill="var(--primary)" stroke="#fff" stroke-width="2"/>
    <text x="649" y="92.5" text-anchor="middle" font-size="12" font-weight="800" fill="#fff">-PO4²⁻</text>
    <text x="594" y="140" text-anchor="middle" font-size="14" font-weight="800" fill="var(--accent)">构象被掰开</text>
    <text x="594" y="164" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)">激活态（ON）</text>

    <!-- Forward Arrow: Kinase -->
    <path d="M214 114 Q356 64 494 110" fill="none" stroke="var(--primary)" stroke-width="2.6"/>
    <polygon points="487,102 500,113 484,113" fill="var(--primary)"/>
    <rect x="258" y="54" width="196" height="44" rx="10" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.3"/>
    <text x="356" y="73" text-anchor="middle" font-size="13" font-weight="800" fill="var(--primary-ink)">蛋白激酶 Kinase</text>
    <text x="356" y="91" text-anchor="middle" font-size="12" fill="var(--ink2)">ATP → ADP（贴负电磷酸）</text>

    <!-- Return Arrow: Phosphatase -->
    <path d="M494 176 Q356 220 214 174" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-dasharray="6 3"/>
    <polygon points="222,182 208,171 224,171" fill="var(--accent)"/>
    <rect x="248" y="190" width="216" height="44" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3"/>
    <text x="356" y="209" text-anchor="middle" font-size="13" font-weight="800" fill="var(--accent)">蛋白磷酸酶 Phosphatase</text>
    <text x="356" y="227" text-anchor="middle" font-size="12" fill="var(--ink2)">切除 Pi（可逆关停复原）</text>

    <!-- Bottom Panel: Amplification Funnel -->
    <rect x="10" y="272" width="700" height="250" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="300" font-size="15.5" font-weight="800" fill="var(--primary-ink)">为什么绕七八步？1 个激素 → 10⁸ 个葡萄糖的指数放大漏斗</text>
    ${sciBox(360, 330, "1 个肾上腺素（胞外第一信使）", { minW: 280, minH: 32, rx: 9, fs: 13.5, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)", sw: 1.4 })}
    ${sciBox(360, 370, "10² 个激活态 G 蛋白 + 腺苷酸环化酶", { minW: 360, minH: 32, rx: 9, fs: 13.5, fill: "var(--lab-surface-2)", stroke: "var(--lab-border-soft)", sw: 1.4 })}
    ${sciBox(360, 410, "10⁴ 个水溶性第二信使 cAMP 瞬间全屋广播", { minW: 440, minH: 32, rx: 9, fs: 13.5, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)", sw: 1.4 })}
    ${sciBox(360, 450, "10⁶ 个级联蛋白激酶（PKA → 磷酸化酶激酶）", { minW: 520, minH: 32, rx: 9, fs: 13.5, fill: "var(--lab-surface-2)", stroke: "var(--accent)", sw: 1.4 })}
    ${sciBox(360, 492, "10⁸ 个葡萄糖分子从糖原瞬间释放供能！", { minW: 612, minH: 36, rx: 10, fs: 13.5, fill: "var(--primary)", stroke: "var(--primary)", textFill: "#fff", sw: 1.4 })}
  </svg>`;
}

/* ── 8. Ch09(下) 胰岛素 RTK 上膜通路 + 凋亡 vs 坏死（720×524 上下双区） ── */
function svgInsulinApoptosis() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="524" viewBox="0 0 720 524" role="img" aria-label="胰岛素RTK囊泡上膜通路与凋亡坏死对比示意图">
    <!-- Top Panel: Insulin Pathway -->
    <rect x="10" y="10" width="700" height="270" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">胰岛素信号（Assignment 1 核心剖面：质膜 RTK → 囊泡上膜吸糖）</text>

    <text x="26" y="66" font-size="13" font-weight="700" fill="var(--ink2)">血液（餐后高血糖 Glucose + 胰岛素 Insulin）</text>
    <rect x="26" y="96" width="668" height="20" rx="7" fill="var(--accent-soft)" stroke="var(--accent)"/>

    <rect x="76" y="78" width="52" height="54" rx="10" fill="var(--primary)"/>
    <text x="102" y="110" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">RTK</text>
    <path d="M102 132 V170 H164" fill="none" stroke="var(--primary)" stroke-width="2.6"/>
    <polygon points="158,165 170,170 158,175" fill="var(--primary)"/>

    <rect x="172" y="150" width="196" height="40" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <text x="270" y="175" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--ink)">磷酸化级联 IRS → Akt</text>

    <path d="M368 170 H416" fill="none" stroke="var(--accent)" stroke-width="2.6"/>
    ${sciCircleBadge(448, 200, [{ text: "GLUT4", fs: 11.5, fill: "var(--accent)" }, { text: "载体囊泡", fs: 10.5, fill: "var(--ink2)" }], { pad: 7, fill: "var(--accent-soft)", stroke: "var(--accent)", sw: 2, dash: "4 2" })}

    <path d="M448 164 V130" fill="none" stroke="var(--accent)" stroke-width="2.6"/>
    <polygon points="443,134 448,122 453,134" fill="var(--accent)"/>
    ${sciBox(448, 105, "GLUT4", { minW: 76, minH: 34, rx: 8, fs: 13, fill: "var(--accent)", stroke: "var(--accent)", textFill: "#fff" })}

    <path d="M582 74 V146" stroke="var(--accent)" stroke-width="2.8"/><polygon points="576,142 582,154 588,142" fill="var(--accent)"/>
    <text x="582" y="176" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--accent)">大量吸糖入胞</text>

    <rect x="26" y="236" width="668" height="34" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="258" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)">GLUT4 囊泡上膜吸糖 + 合成糖原 → 血糖回落 → 负反馈关停信号</text>

    <!-- Bottom Panel: Apoptosis vs Necrosis -->
    <rect x="10" y="294" width="700" height="220" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="322" font-size="15.5" font-weight="800" fill="var(--primary-ink)">程序性凋亡（Apoptosis）vs 意外坏死（Necrosis）</text>

    <rect x="26" y="338" width="326" height="160" rx="12" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="42" y="364" font-size="14" font-weight="800" fill="var(--accent)">Apoptosis 凋亡（体面零泄漏）</text>
    <text x="42" y="392" font-size="13" font-weight="700" fill="var(--ink)">死亡信号 ⊣ Ced-9 ⊣ Ced-4 → Ced-3</text>
    <circle cx="62" cy="442" r="14" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2"/>
    <circle cx="90" cy="435" r="9" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2"/>
    <circle cx="112" cy="448" r="10" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2"/>
    <text x="136" y="438" font-size="13" font-weight="700" fill="var(--ink)">切碎打包进膜囊泡</text>
    <text x="136" y="460" font-size="12.5" fill="var(--ink2)">清道夫吞噬清理，不伤邻居</text>

    <rect x="368" y="338" width="326" height="160" rx="12" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <text x="384" y="364" font-size="14" font-weight="800" fill="var(--primary-ink)">Necrosis 坏死（破裂伤邻居）</text>
    <text x="384" y="392" font-size="13" font-weight="700" fill="var(--ink)">急性创伤或缺氧导致被动裂解</text>
    <circle cx="416" cy="446" r="22" fill="var(--lab-surface)" stroke="var(--primary)" stroke-width="2.2" stroke-dasharray="5 3"/>
    <path d="M440 436 l16 -8 M442 448 l18 2 M438 458 l16 10" stroke="var(--primary)" stroke-width="2.2"/>
    <text x="472" y="438" font-size="13" font-weight="700" fill="var(--ink)">细胞肿胀破裂</text>
    <text x="472" y="460" font-size="12.5" fill="var(--ink2)">消化酶外泄引发周围炎症</text>
  </svg>`;
}

/* ── 9. Lab 1 移液器三档行程 + 准确度/精密度四打靶（720×544 上下双区） ── */
function svgPipetteStops() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="544" viewBox="0 0 720 544" role="img" aria-label="微量移液器一档吸液二档排空剖面与准确度精密度打靶对照">
    <!-- Top Panel: Pipette 3 stops -->
    <rect x="10" y="10" width="700" height="252" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">移液器三档行程：一档吸液（设定体积）· 贴壁二档吹净排空</text>
    <g text-anchor="middle" font-size="13.5">
      <!-- Rest (center 130) -->
      <rect x="118" y="58" width="24" height="14" rx="4" fill="var(--ink2)"/>
      <rect x="113" y="72" width="34" height="82" rx="6" fill="var(--lab-surface-2)" stroke="var(--ink)"/>
      <polygon points="120,154 140,154 134,198 126,198" fill="var(--lab-surface)" stroke="var(--ink2)"/>
      <text x="130" y="226" font-weight="800" fill="var(--ink)">静止 Rest</text>
      <text x="130" y="246" font-size="12" fill="var(--ink2)">未按压</text>

      <!-- First Stop (center 360) -->
      <rect x="348" y="72" width="24" height="14" rx="4" fill="var(--accent)"/>
      <rect x="343" y="86" width="34" height="68" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
      <polygon points="350,154 370,154 364,198 356,198" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.8"/>
      <line x1="308" y1="86" x2="412" y2="86" stroke="var(--accent)" stroke-dasharray="5 3"/>
      <text x="360" y="226" font-weight="800" fill="var(--accent)">First Stop 一档</text>
      <text x="360" y="246" font-size="12" fill="var(--ink2)">吸液（精确设定体积）</text>

      <!-- Second Stop (center 590) -->
      <rect x="578" y="88" width="24" height="14" rx="4" fill="var(--primary)"/>
      <rect x="573" y="102" width="34" height="52" rx="6" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="2"/>
      <polygon points="580,154 600,154 594,198 586,198" fill="var(--lab-surface)" stroke="var(--primary)" stroke-width="1.8"/>
      <circle cx="590" cy="206" r="4" fill="var(--primary)"/>
      <line x1="538" y1="102" x2="642" y2="102" stroke="var(--primary)" stroke-dasharray="5 3"/>
      <text x="590" y="226" font-weight="800" fill="var(--primary-ink)">Second Stop 二档</text>
      <text x="590" y="246" font-size="12" fill="var(--ink2)">排液吹净（吸液禁用）</text>
    </g>

    <!-- Bottom Panel: 2x2 Bullseye -->
    <rect x="10" y="276" width="700" height="258" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="304" font-size="15.5" font-weight="800" fill="var(--accent)">Accuracy（Error%）vs Precision（RSD%）四打靶辨析</text>

    <!-- TL -->
    <rect x="26" y="320" width="326" height="96" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <circle cx="78" cy="368" r="32" fill="var(--lab-surface)" stroke="var(--lab-border-soft)"/><circle cx="78" cy="368" r="15" fill="none" stroke="var(--lab-border-soft)"/>
    <circle cx="76" cy="366" r="4" fill="var(--accent)"/><circle cx="81" cy="369" r="4" fill="var(--accent)"/><circle cx="77" cy="372" r="4" fill="var(--accent)"/>
    <text x="128" y="358" font-size="14" font-weight="800" fill="var(--accent)">高准确 + 高精密</text>
    <text x="128" y="384" font-size="12.5" fill="var(--ink2)">Error% 低 · RSD% 低（理想）</text>

    <!-- TR -->
    <rect x="368" y="320" width="326" height="96" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <circle cx="420" cy="368" r="32" fill="var(--lab-surface)" stroke="var(--lab-border-soft)"/><circle cx="420" cy="368" r="15" fill="none" stroke="var(--lab-border-soft)"/>
    <circle cx="436" cy="350" r="4" fill="var(--primary)"/><circle cx="441" cy="354" r="4" fill="var(--primary)"/><circle cx="435" cy="356" r="4" fill="var(--primary)"/>
    <text x="470" y="358" font-size="14" font-weight="800" fill="var(--primary-ink)">低准确 + 高精密</text>
    <text x="470" y="384" font-size="12.5" fill="var(--ink2)">系统误差（如误按二档吸液）</text>

    <!-- BL -->
    <rect x="26" y="426" width="326" height="96" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <circle cx="78" cy="474" r="32" fill="var(--lab-surface)" stroke="var(--lab-border-soft)"/><circle cx="78" cy="474" r="15" fill="none" stroke="var(--lab-border-soft)"/>
    <circle cx="58" cy="464" r="3.8" fill="var(--ink2)"/><circle cx="98" cy="482" r="3.8" fill="var(--ink2)"/><circle cx="82" cy="452" r="3.8" fill="var(--ink2)"/><circle cx="72" cy="494" r="3.8" fill="var(--ink2)"/>
    <text x="128" y="464" font-size="14" font-weight="800" fill="var(--ink)">均值近靶 · 离散大</text>
    <text x="128" y="490" font-size="12.5" fill="var(--ink2)">随机误差大（高 RSD%）</text>

    <!-- BR -->
    <rect x="368" y="426" width="326" height="96" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <circle cx="420" cy="474" r="32" fill="var(--lab-surface)" stroke="var(--lab-border-soft)"/><circle cx="420" cy="474" r="15" fill="none" stroke="var(--lab-border-soft)"/>
    <circle cx="398" cy="492" r="3.8" fill="var(--xa-mark)"/><circle cx="442" cy="454" r="3.8" fill="var(--xa-mark)"/><circle cx="404" cy="458" r="3.8" fill="var(--xa-mark)"/>
    <text x="470" y="464" font-size="14" font-weight="800" fill="var(--xa-mark)">低准确 + 低精密</text>
    <text x="470" y="490" font-size="12.5" fill="var(--ink2)">气泡 / 漏气 / 未贴壁排液</text>
  </svg>`;
}

/* ── 10. Ch07 细胞骨架三大纤维 + 胞间连接四大类型（720×536 上下双区） ── */
function svgCytoskeletonJunctions() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="536" viewBox="0 0 720 536" role="img" aria-label="细胞骨架三大纤维尺寸功能对比与动植物四种胞间连接示意图">
    <!-- Top Panel: 3 Cytoskeleton Fibers -->
    <rect x="10" y="10" width="700" height="252" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">细胞骨架三大纤维：按粗细与马达蛋白精准分工</text>

    <!-- Row 1: Microtubule -->
    <rect x="24" y="52" width="672" height="60" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
    <g transform="translate(38,67)">
      <ellipse cx="14" cy="15" rx="9" ry="13" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2.2"/>
      <line x1="14" y1="2" x2="88" y2="2" stroke="var(--accent)" stroke-width="2.2"/>
      <line x1="14" y1="28" x2="88" y2="28" stroke="var(--accent)" stroke-width="2.2"/>
      <ellipse cx="88" cy="15" rx="9" ry="13" fill="var(--accent)" opacity=".28" stroke="var(--accent)" stroke-width="2.2"/>
      <line x1="28" y1="15" x2="72" y2="15" stroke="var(--accent)" stroke-dasharray="4 3" stroke-width="1.6"/>
    </g>
    <text x="150" y="77" font-size="14" font-weight="800" fill="var(--accent)">Microtubule 微管（25 nm 最粗空心管 · Tubulin）</text>
    <text x="150" y="99" font-size="12" fill="var(--ink)">囊泡高速公路（kinesin/dynein）· 拉染色体 · 9+2 纤毛（dynein 耗 ATP 弯曲）</text>

    <!-- Row 2: Microfilament -->
    <rect x="24" y="120" width="672" height="60" rx="10" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.4"/>
    <g transform="translate(38,136)" fill="none" stroke-width="2.8">
      <path d="M6,14 q12,-12 24,0 t24,0 t24,0 t20,0" stroke="var(--primary)"/>
      <path d="M6,14 q12,12 24,0 t24,0 t24,0 t20,0" stroke="var(--accent)"/>
    </g>
    <text x="150" y="145" font-size="14" font-weight="800" fill="var(--primary-ink)">Microfilament 微丝（7 nm 最细双螺旋 · Actin）</text>
    <text x="150" y="167" font-size="12.5" fill="var(--ink)">贴膜皮层与微绒毛 · 与 myosin 协同肌肉收缩 · 变形虫伪足爬行与植物胞质环流</text>

    <!-- Row 3: Intermediate Filament -->
    <rect x="24" y="188" width="672" height="60" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)" stroke-width="1.4"/>
    <g transform="translate(38,205)" fill="none" stroke="var(--ink2)" stroke-width="2.2">
      <line x1="6" y1="6" x2="96" y2="6"/><line x1="6" y1="13" x2="96" y2="13"/><line x1="6" y1="20" x2="96" y2="20"/>
      <path d="M22,3 L32,23 M48,3 L58,23 M74,3 L84,23" stroke="var(--ink)" stroke-width="1.6"/>
    </g>
    <text x="150" y="213" font-size="14" font-weight="800" fill="var(--ink)">Intermediate Filament 中间丝（8–12 nm 钢缆 · Keratin 等）</text>
    <text x="150" y="235" font-size="12.5" fill="var(--ink2)">最持久稳定、无极性（不走马达蛋白）· 承受机械拉力、把细胞核锚定在原位</text>

    <!-- Bottom Panel: 4 Cell Junctions (2x2) -->
    <rect x="10" y="276" width="700" height="250" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="304" font-size="15.5" font-weight="800" fill="var(--accent)">四大胞间连接：防水密封 vs 抗拉铆钉 vs 动植物通讯隧道</text>

    <!-- TL: Tight Junction -->
    <rect x="24" y="318" width="328" height="92" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <rect x="38" y="334" width="12" height="60" rx="4" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <rect x="64" y="334" width="12" height="60" rx="4" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <line x1="48" y1="348" x2="66" y2="348" stroke="var(--primary)" stroke-width="3.2"/>
    <line x1="48" y1="364" x2="66" y2="364" stroke="var(--primary)" stroke-width="3.2"/>
    <line x1="48" y1="380" x2="66" y2="380" stroke="var(--primary)" stroke-width="3.2"/>
    <text x="90" y="346" font-size="14" font-weight="800" fill="var(--accent)">Tight Junction 紧密连接</text>
    <text x="90" y="370" font-size="12.5" font-weight="700" fill="var(--ink)">防水密封胶（Seal）</text>
    <text x="90" y="392" font-size="12" fill="var(--ink2)">死封细胞缝隙 · 防止胞外液渗漏</text>

    <!-- TR: Desmosome -->
    <rect x="368" y="318" width="328" height="92" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <rect x="382" y="334" width="12" height="60" rx="4" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <rect x="412" y="334" width="12" height="60" rx="4" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <rect x="394" y="352" width="18" height="24" rx="4" fill="var(--primary)"/>
    <path d="M382,356 L372,346 M382,372 L372,382 M424,356 L434,346 M424,372 L434,382" stroke="var(--ink)" stroke-width="2"/>
    <text x="444" y="346" font-size="14" font-weight="800" fill="var(--primary-ink)">Desmosome 桥粒</text>
    <text x="444" y="370" font-size="12.5" font-weight="700" fill="var(--ink)">抗拉铆钉（Anchor）</text>
    <text x="444" y="392" font-size="12" fill="var(--ink2)">内连角蛋白中间丝 · 抗撕扯(心肌)</text>

    <!-- BL: Gap Junction -->
    <rect x="24" y="420" width="328" height="92" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <rect x="38" y="436" width="12" height="60" rx="4" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <rect x="66" y="436" width="12" height="60" rx="4" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <rect x="44" y="458" width="28" height="16" rx="5" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2"/>
    <line x1="42" y1="466" x2="74" y2="466" stroke="var(--primary)" stroke-width="2" stroke-dasharray="3 2"/>
    <text x="90" y="448" font-size="14" font-weight="800" fill="var(--accent)">Gap Junction 间隙连接</text>
    <text x="90" y="472" font-size="12.5" font-weight="700" fill="var(--ink)">动物通讯隧道</text>
    <text x="90" y="494" font-size="12" fill="var(--ink2)">跨膜蛋白孔道 · 离子与小分子直通</text>

    <!-- BR: Plasmodesmata -->
    <rect x="368" y="420" width="328" height="92" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
    <rect x="382" y="436" width="38" height="60" rx="5" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2.4"/>
    <rect x="380" y="458" width="42" height="16" rx="4" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.8"/>
    <line x1="382" y1="466" x2="420" y2="466" stroke="var(--primary)" stroke-width="2"/>
    <text x="434" y="448" font-size="14" font-weight="800" fill="var(--accent)">Plasmodesmata 胞间连丝</text>
    <text x="434" y="472" font-size="12.5" font-weight="700" fill="var(--ink)">植物通讯隧道（穿细胞壁）</text>
    <text x="434" y="494" font-size="12" fill="var(--ink2)">水/小分子直通 · 类比动物间隙连接</text>
  </svg>`;
}

/* ── 11. Ch08 协同转运（质子泵蓄能 + 蔗糖搭车）与大分子批量运输（720×520） ── */
function svgCotransportBulk() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="520" viewBox="0 0 720 520" role="img" aria-label="植物质子泵驱动H+/蔗糖协同转运及胞吐与三类胞吞示意图">
    <!-- Top Panel: Cotransport -->
    <rect x="10" y="10" width="700" height="266" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">协同转运 Cotransport：质子泵先「抽水蓄能」，蔗糖再「搭顺风车」</text>

    <!-- Membrane strip -->
    <rect x="24" y="128" width="672" height="36" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="360" y="72" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--primary-ink)">胞外 Extracellular：高 [H+]（低 pH） · 低 [蔗糖]</text>
    <text x="360" y="256" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink2)">胞内 Cytoplasm：低 [H+] · 高 [蔗糖]</text>

    <!-- Step 1: Proton Pump -->
    <rect x="116" y="106" width="114" height="80" rx="16" fill="var(--lab-surface)" stroke="var(--primary)" stroke-width="2.4"/>
    <text x="173" y="141" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--ink)">H+ 质子泵</text>
    <text x="173" y="162" text-anchor="middle" font-size="12" font-weight="800" fill="var(--primary-ink)">耗 ATP 泵出</text>
    <path d="M84 218 V92" stroke="var(--primary)" stroke-width="2.8"/><polygon points="79,97 84,84 89,97" fill="var(--primary)"/>
    <text x="72" y="114" text-anchor="end" font-size="13" font-weight="800" fill="var(--primary-ink)">H+ 逆坡</text>
    <rect x="116" y="198" width="114" height="30" rx="8" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <text x="173" y="218" text-anchor="middle" font-size="12" font-weight="800" fill="var(--primary-ink)">ATP → ADP+Pi</text>

    <!-- Bridge arrow -->
    <path d="M254 96 Q356 80 444 96" fill="none" stroke="var(--primary)" stroke-width="2.2" stroke-dasharray="5 3"/>
    <polygon points="440,91 452,98 438,101" fill="var(--primary)"/>
    <text x="354" y="114" text-anchor="middle" font-size="12" font-weight="800" fill="var(--primary-ink)">建立电化学势能</text>

    <!-- Step 2: H+/Sucrose Cotransporter -->
    <rect x="468" y="106" width="134" height="80" rx="16" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2.4"/>
    <text x="535" y="140" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--accent)">协同转运蛋白</text>
    <text x="535" y="162" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink2)">一顺带一逆</text>

    <path d="M446 94 V218" stroke="var(--accent)" stroke-width="2.8"/><polygon points="441,213 446,226 451,213" fill="var(--accent)"/>
    <text x="434" y="210" text-anchor="end" font-size="12.5" font-weight="800" fill="var(--accent)">H+ 顺坡回流</text>

    <path d="M624 94 V218" stroke="var(--primary)" stroke-width="2.8"/><polygon points="619,213 624,226 629,213" fill="var(--primary)"/>
    <text x="636" y="114" text-anchor="start" font-size="12.5" font-weight="800" fill="var(--primary-ink)">蔗糖</text>
    <text x="636" y="210" text-anchor="start" font-size="12.5" font-weight="800" fill="var(--primary-ink)">逆坡进胞</text>

    <!-- Bottom Panel: Bulk Transport 2x2 -->
    <rect x="10" y="290" width="700" height="220" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="318" font-size="15.5" font-weight="800" fill="var(--accent)">大分子批量运输（Bulk Transport · 靠膜变形融合，全部耗能）</text>

    <!-- TL: Exocytosis -->
    <rect x="24" y="332" width="328" height="78" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <circle cx="58" cy="378" r="14" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="2"/>
    <circle cx="54" cy="377" r="3" fill="var(--primary)"/><circle cx="62" cy="379" r="3" fill="var(--primary)"/>
    <path d="M58 360 V343" stroke="var(--accent)" stroke-width="2.2"/><polygon points="54,347 58,339 62,347" fill="var(--accent)"/>
    <text x="86" y="358" font-size="14" font-weight="800" fill="var(--accent)">Exocytosis 胞吐</text>
    <text x="86" y="381" font-size="12.5" fill="var(--ink)">分泌囊泡与质膜融合向外吐出蛋白</text>
    <text x="86" y="401" font-size="11.5" fill="var(--ink2)">例：胰腺 β 细胞释放胰岛素</text>

    <!-- TR: Phagocytosis -->
    <rect x="368" y="332" width="328" height="78" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <path d="M384,386 c0,-24 38,-24 38,0" fill="none" stroke="var(--ink)" stroke-width="2.2"/>
    <ellipse cx="403" cy="364" rx="10" ry="6" fill="var(--primary)"/>
    <text x="432" y="358" font-size="14" font-weight="800" fill="var(--ink)">Phagocytosis 吞噬（胞吞 1）</text>
    <text x="432" y="381" font-size="12.5" fill="var(--ink2)">伸出伪足包裹大颗粒进食物泡</text>
    <text x="432" y="401" font-size="11.5" fill="var(--ink2)">例：巨噬细胞吞噬细菌</text>

    <!-- BL: Pinocytosis -->
    <rect x="24" y="420" width="328" height="78" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <path d="M38,448 h10 c4,24 18,24 22,0 h10" fill="none" stroke="var(--ink)" stroke-width="2.2"/>
    <circle cx="55" cy="456" r="2.6" fill="var(--accent)"/><circle cx="63" cy="460" r="2.6" fill="var(--accent)"/><circle cx="58" cy="465" r="2.6" fill="var(--accent)"/>
    <text x="86" y="446" font-size="14" font-weight="800" fill="var(--ink)">Pinocytosis 胞饮（胞吞 2）</text>
    <text x="86" y="469" font-size="12.5" fill="var(--ink2)">非特异性内陷喝入胞外液滴</text>
    <text x="86" y="489" font-size="11.5" fill="var(--ink2)">顺带吸入溶解在液滴里的各种溶质</text>

    <!-- BR: Receptor-Mediated -->
    <rect x="368" y="420" width="328" height="78" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <path d="M382,448 h10 c4,26 22,26 26,0 h10" fill="none" stroke="var(--primary)" stroke-width="2.4"/>
    <circle cx="400" cy="458" r="3.5" fill="var(--accent)"/><circle cx="409" cy="462" r="3.5" fill="var(--accent)"/><circle cx="404" cy="451" r="3.5" fill="var(--accent)"/>
    <text x="432" y="446" font-size="14" font-weight="800" fill="var(--primary-ink)">受体介导胞吞（高特异）</text>
    <text x="432" y="469" font-size="12.5" fill="var(--ink)">膜受体精准抓取目标配体再内陷</text>
    <text x="432" y="489" font-size="11.5" fill="var(--ink2)">例：人体细胞回收血液 LDL 胆固醇</text>
  </svg>`;
}

/* ── 12. Ch09(下) 信号特异性（一激素三结局）+ 支架蛋白提效（720×518） ── */
function svgSpecificityScaffold() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="518" viewBox="0 0 720 518" role="img" aria-label="同一肾上腺素在三种细胞触发不同应答及支架蛋白提效示意图">
    <!-- Top Panel: Signal Specificity -->
    <rect x="10" y="10" width="700" height="284" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">信号特异性：同一个肾上腺素，为何在三类细胞触发截然不同的结局？</text>

    <!-- Shared Ligand Pill -->
    ${sciPill(360, 68, "相同配体：肾上腺素 Epinephrine", { fs: 13.5, h: 32, fill: "var(--primary-bg)", stroke: "var(--primary)", textFill: "var(--primary-ink)", sw: 1.8 })}

    <!-- Branching arrows -->
    <path d="M300 84 L130 108 M360 84 V108 M420 84 L590 108" stroke="var(--primary)" stroke-width="2"/>
    <polygon points="126,105 130,114 136,107" fill="var(--primary)"/>
    <polygon points="355,104 360,114 365,104" fill="var(--primary)"/>
    <polygon points="584,107 590,114 594,105" fill="var(--primary)"/>

    <!-- 3 Cells -->
    <g text-anchor="middle">
      <rect x="24" y="114" width="212" height="126" rx="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <text x="130" y="138" font-size="14" font-weight="800" fill="var(--accent)">1. 肝细胞 Liver Cell</text>
      <text x="130" y="164" font-size="12.5" font-weight="700" fill="var(--ink)">β 受体 + 糖原分解通路</text>
      <text x="130" y="190" font-size="12.5" fill="var(--ink2)">激活糖原磷酸化酶</text>
      <text x="130" y="218" font-size="13" font-weight="800" fill="var(--accent)">→ 释放葡萄糖升血糖</text>

      <rect x="254" y="114" width="212" height="126" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="360" y="138" font-size="14" font-weight="800" fill="var(--ink)">2. 骨骼肌血管平滑肌</text>
      <text x="360" y="164" font-size="12.5" font-weight="700" fill="var(--ink)">同为 β 受体 · 中继蛋白不同</text>
      <text x="360" y="190" font-size="12.5" fill="var(--ink2)">平滑肌舒张</text>
      <text x="360" y="218" font-size="13" font-weight="800" fill="var(--accent)">→ 血管扩张供氧奔跑</text>

      <rect x="484" y="114" width="212" height="126" rx="11" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <text x="590" y="138" font-size="14" font-weight="800" fill="var(--primary-ink)">3. 肠道血管平滑肌</text>
      <text x="590" y="164" font-size="12.5" font-weight="700" fill="var(--ink)">不同受体亚型（α 受体）</text>
      <text x="590" y="190" font-size="12.5" fill="var(--ink2)">平滑肌收缩</text>
      <text x="590" y="218" font-size="13" font-weight="800" fill="var(--primary-ink)">→ 减少消化道血流</text>
    </g>

    <rect x="24" y="250" width="672" height="32" rx="8" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="271" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">本质：同一配体的结局由靶细胞表达的「受体亚型 + 下游中继蛋白组合」决定</text>

    <!-- Bottom Panel: Scaffolding Protein -->
    <rect x="10" y="308" width="700" height="200" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="336" font-size="15.5" font-weight="800" fill="var(--accent)">支架蛋白 Scaffolding Protein：把三级接力激酶绑定到相邻工位</text>

    <!-- Left schematic (24..384) -->
    <rect x="24" y="352" width="360" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.2"/>
    <rect x="180" y="344" width="48" height="38" rx="9" fill="var(--accent)"/>
    <text x="204" y="368" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--on-accent)">受体</text>

    <!-- Scaffolding cradle -->
    <path d="M54,432 Q54,478 204,478 Q354,478 354,432 L334,432 Q334,458 204,458 Q74,458 74,432 Z" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="2"/>
    <text x="204" y="494" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--primary-ink)">大型支架蛋白（锚定底座）</text>

    <!-- 3 docked kinases -->
    ${sciCircleBadge(114, 426, "激酶 1", { fs: 12, pad: 7, fill: "var(--lab-surface)", stroke: "var(--accent)", sw: 2.2, textFill: "var(--ink)" })}
    ${sciCircleBadge(204, 426, "激酶 2", { fs: 12, pad: 7, fill: "var(--lab-surface)", stroke: "var(--accent)", sw: 2.2, textFill: "var(--ink)" })}
    ${sciCircleBadge(294, 426, "激酶 3", { fs: 12, pad: 7, fill: "var(--lab-surface)", stroke: "var(--primary)", sw: 2.2, textFill: "var(--primary-ink)" })}

    <path d="M144 426 h28" stroke="var(--primary)" stroke-width="2.4"/><polygon points="168,421 176,426 168,431" fill="var(--primary)"/>
    <path d="M234 426 h28" stroke="var(--primary)" stroke-width="2.4"/><polygon points="258,421 266,426 258,431" fill="var(--primary)"/>
    <path d="M204 382 L124 402" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>

    <!-- Right takeaway card (404..696) -->
    <rect x="404" y="352" width="292" height="140" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="422" y="380" font-size="14" font-weight="800" fill="var(--accent)">核心提效逻辑</text>
    <text x="422" y="406" font-size="12.5" fill="var(--ink)">• 免去拥挤胞质里的盲目随机碰撞</text>
    <text x="422" y="430" font-size="12.5" fill="var(--ink)">• 磷酸接力零距离交接，速度倍增</text>
    <text x="422" y="454" font-size="12.5" fill="var(--ink2)">• 物理隔离同通路激酶，防误串扰</text>
    <text x="422" y="478" font-size="12.5" font-weight="800" fill="var(--primary-ink)">• 支架蛋白本身不产生也不放大信号</text>
  </svg>`;
}

/* ── 13. Ch10(上) 细胞呼吸三步场所与每分子葡萄糖净账单（720×504） ── */
function svgRespirationMap() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="504" viewBox="0 0 720 504" role="img" aria-label="细胞呼吸三阶段场所与每分子葡萄糖净产出总账图">
    <rect x="10" y="10" width="700" height="484" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">细胞呼吸三站全景账单（按 1 分子葡萄糖 C6H12O6 计）</text>

    <!-- Row 1: Glycolysis (Cytosol) -->
    <rect x="24" y="54" width="672" height="106" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    ${sciPill(38, 68, "细胞质溶胶 Cytosol", { anchor: "tl", fs: 12, h: 30, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}
    <text x="198" y="88" font-size="14" font-weight="800" fill="var(--ink)">1. 糖酵解 Glycolysis（无需 O2 · 无 CO2 释放）</text>
    <text x="38" y="122" font-size="13" fill="var(--ink)">葡萄糖 (6C) → 2 丙酮酸 (3C)</text>
    <text x="38" y="146" font-size="12.5" fill="var(--ink2)">投入 2 ATP → 回收 4 ATP（底物水平磷酸化）</text>
    ${sciBox(562, 126, "净产：2 ATP · 2 NADH · 0 CO2", { minW: 236, minH: 44, rx: 9, fs: 13, fill: "var(--accent-soft)", stroke: "var(--accent)", textFill: "var(--accent)" })}

    <!-- Row 2: Pyruvate Ox + CAC (Matrix) -->
    <rect x="24" y="172" width="672" height="134" rx="11" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.4"/>
    ${sciPill(38, 186, "线粒体基质 Matrix", { anchor: "tl", fs: 12, h: 30, fill: "var(--lab-surface)", stroke: "var(--primary)", textFill: "var(--primary-ink)" })}
    <text x="204" y="206" font-size="14.5" font-weight="800" fill="var(--ink)">2. 丙酮酸氧化 + 柠檬酸循环（2 圈！）</text>
    <text x="38" y="240" font-size="13" fill="var(--ink)">• 丙酮酸氧化：2 丙酮酸 → 2 乙酰 CoA + 2 CO2 + 2 NADH（0 ATP）</text>
    <text x="38" y="266" font-size="13" fill="var(--ink)">• 柠檬酸循环（×2 圈）：彻底拆完 6C → 4 CO2 + 6 NADH + 2 FADH2 + 2 ATP</text>
    <text x="38" y="292" font-size="12.5" font-weight="800" fill="var(--primary-ink)">核心任务：不是直接造大量 ATP，而是收割海量高能电子载体（NADH / FADH2）！</text>

    <!-- Row 3: Oxidative Phosphorylation (Inner Membrane) -->
    <rect x="24" y="318" width="672" height="106" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    ${sciPill(38, 332, "线粒体内膜 Cristae", { anchor: "tl", fs: 12, h: 30, fill: "var(--lab-surface)", stroke: "var(--accent)", textFill: "var(--accent)" })}
    <text x="220" y="352" font-size="14.5" font-weight="800" fill="var(--ink)">3. 氧化磷酸化（ETC + 化学渗透）</text>
    <text x="38" y="384" font-size="13" fill="var(--ink)">10 NADH + 2 FADH2 卸下电子 → O2 终极受电子变 H2O</text>
    <text x="38" y="408" font-size="12.5" fill="var(--ink2)">质子泵建 H+ 梯度 → ATP 合酶批量造币（占总产量 ~90%）</text>
    ${sciBox(579, 390, "净产：~28 ATP + H2O", { minW: 202, minH: 44, rx: 9, fs: 13.5, fill: "var(--lab-surface)", stroke: "var(--accent)", textFill: "var(--accent)", sw: 1.8 })}

    <!-- Bottom Total Strip -->
    <rect x="24" y="438" width="672" height="42" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="464" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--ink)">总计：1 葡萄糖 + 6 O2 → 6 CO2 + 6 H2O + 约 32 ATP（2 + 2 + ~28）</text>
  </svg>`;
}

/* ── 14. Ch10(下) 线粒体嵴双膜剖面 · ETC 电子瀑布 + ATP 合酶旋转涡轮（720×552） ── */
function svgMitoChemiosmosis() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="552" viewBox="0 0 720 552" role="img" aria-label="线粒体内膜电子传递链泵送质子与ATP合酶旋转涡轮剖面图">
    <rect x="10" y="10" width="700" height="532" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">氧化磷酸化剖面：ETC 筑起「质子大坝」→ ATP 合酶旋转涡轮造币</text>

    <!-- Top Compartment: Intermembrane Space (high [H+]) -->
    <rect x="24" y="52" width="672" height="106" rx="12" fill="var(--sci-phos-soft)" stroke="var(--sci-phos)" stroke-width="1.2"/>
    <text x="38" y="75" font-size="13.5" font-weight="800" fill="var(--sci-phos)">膜间隙 Intermembrane Space</text>
    ${sciMask("mito-ims", 248, 59, 198, 24, `<text x="254" y="75" font-size="12.5" font-weight="800" fill="var(--ink)">（高 [H+] · 低 pH · 蓄水池）</text>`, "? 哪侧 [H+] 更高")}
    <g font-size="11" font-weight="800" fill="var(--sci-phos)" text-anchor="middle">
      <circle cx="88" cy="108" r="13" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.6"/><text x="88" y="112">H+</text>
      <circle cx="156" cy="104" r="13" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.6"/><text x="156" y="108">H+</text>
      <circle cx="246" cy="112" r="13" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.6"/><text x="246" y="116">H+</text>
      <circle cx="318" cy="102" r="13" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.6"/><text x="318" y="106">H+</text>
      <circle cx="426" cy="106" r="13" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.6"/><text x="426" y="110">H+</text>
      <circle cx="516" cy="108" r="13" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.6"/><text x="516" y="112">H+</text>
      <circle cx="592" cy="104" r="14" fill="var(--lab-surface)" stroke="var(--sci-bio)" stroke-width="2"/><text x="592" y="108" fill="var(--sci-bio)">H+</text>
    </g>

    <!-- Bottom Compartment Background: Mitochondrial Matrix -->
    <rect x="24" y="210" width="672" height="266" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="38" y="260" font-size="13" font-weight="800" fill="var(--ink)">线粒体基质 Mitochondrial Matrix（低 [H+] · 高 pH）</text>

    <!-- Phospholipid Bilayer Inner Membrane (Cristae) -->
    ${sciMembraneBand(24, 160, 672, { h: 48, tone: "var(--sci-bio)", soft: "var(--sci-bio-soft)" })}
    ${sciPill(501, 184, "线粒体内膜（嵴）", { fs: 10.5, h: 24, padX: 10, fill: "var(--lab-surface)", stroke: "var(--sci-bio)", textFill: "var(--sci-bio)", sw: 1.2 })}

    <!-- H+ Active Pumping Channels (BEHIND opaque complexes) -->
    <g stroke="var(--sci-phos)" stroke-width="2.4" fill="none">
      <path d="M104 246 V124"/><polygon points="99,130 104,118 109,130" fill="var(--sci-phos)" stroke="none"/>
      <path d="M298 246 V124"/><polygon points="293,130 298,118 303,130" fill="var(--sci-phos)" stroke="none"/>
      <path d="M412 246 V124"/><polygon points="407,130 412,118 417,130" fill="var(--sci-phos)" stroke="none"/>
    </g>

    <!-- Sculptural ETC Protein Complexes (Opaque fills) -->
    <g text-anchor="middle" font-weight="800">
      <!-- Complex I -->
      <path d="M78 144 Q78 134 90 134 H118 Q130 134 130 144 V224 Q130 236 116 236 H92 Q78 236 78 224 Z" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="2.2"/>
      <text x="104" y="182" font-size="15" fill="var(--sci-nadph)">I</text>
      <text x="104" y="203" font-size="10.5" fill="var(--ink2)">泵 4 H+</text>

      <!-- Q (Ubiquinone inside hydrophobic core) -->
      ${sciCircleBadge(164, 184, "Q", { fs: 12.5, pad: 7, fill: "var(--sci-atp-soft)", stroke: "var(--sci-atp)", sw: 2, textFill: "var(--sci-atp)" })}

      <!-- Complex II (shorter - does NOT span to pump H+) -->
      <rect x="192" y="176" width="54" height="58" rx="14" fill="var(--lab-surface)" stroke="var(--sci-carbon)" stroke-width="2"/>
      <text x="219" y="202" font-size="14" fill="var(--ink)">II</text>
      ${sciMask("mito-c2", 193, 208, 52, 22, `<text x="219" y="222" font-size="10.5" fill="var(--sci-phos)">不泵 H+</text>`, "? 泵吗")}

      <!-- Complex III -->
      <rect x="270" y="134" width="56" height="102" rx="16" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="2.2"/>
      <text x="298" y="182" font-size="15" fill="var(--sci-nadph)">III</text>
      <text x="298" y="203" font-size="10.5" fill="var(--ink2)">泵 4 H+</text>

      <!-- Cyt c (auto-sized circle badge!) -->
      ${sciCircleBadge(356, 144, "Cyt c", { fs: 10, pad: 6, fill: "var(--sci-mat-soft)", stroke: "var(--sci-mat)", sw: 2, textFill: "var(--sci-mat)" })}

      <!-- Complex IV -->
      <rect x="384" y="134" width="58" height="102" rx="16" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="2.2"/>
      <text x="413" y="182" font-size="15" fill="var(--sci-nadph)">IV</text>
      <text x="413" y="203" font-size="10.5" fill="var(--ink2)">泵 2 H+</text>
    </g>

    <!-- Electron Cascade Path (e-) -->
    <path d="M126 184 H147 M181 184 H268 M219 175 Q204 162 178 176 M326 164 Q336 150 338 146 M374 146 Q380 156 384 168" stroke="var(--sci-atp)" stroke-width="2.4" stroke-dasharray="4 3" fill="none"/>
    <text x="228" y="152" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci-atp)">e⁻ 逐级滑向更高电负性 →</text>

    <!-- Authentic ATP Synthase Rotary Turbine (x=554..646) -->
    <g>
      <!-- H+ downhill arrow routed cleanly behind F0 rotor -->
      <path d="M598 120 V236" stroke="var(--sci-bio)" stroke-width="3.2"/>
      <polygon points="592,228 598,240 604,228" fill="var(--sci-bio)"/>
      <!-- F0 membrane rotor (opaque, auto-sized) -->
      ${sciBox(598, 179, [{ text: "F₀ 通道", fs: 11.5, fill: "var(--sci-bio)" }, { text: "H+ 顺坡", fs: 10.5, fill: "var(--ink)" }], { minW: 64, minH: 66, rx: 14, padX: 8, fill: "var(--sci-bio-soft)", stroke: "var(--sci-bio)", sw: 2.2 })}
      <!-- Central rotating stalk -->
      <rect x="591" y="212" width="14" height="34" rx="5" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="1.8"/>
      <!-- Rotation cue well above F1 knob -->
      <path d="M562 240 A 38 10 0 0 1 634 240" stroke="var(--sci-atp)" stroke-width="1.8" stroke-dasharray="3 2" fill="none"/>
      <polygon points="630,235 638,241 629,244" fill="var(--sci-atp)"/>
      <!-- F1 catalytic hexamer knob in Matrix (auto-sized circle badge!) -->
      <circle cx="564" cy="280" r="19" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="2"/>
      <circle cx="632" cy="280" r="19" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="2"/>
      ${sciCircleBadge(598, 282, [{ text: "ATP 合酶", fs: 11, fill: "var(--sci-atp)" }, { text: "F₁ 旋转头", fs: 9.8, fill: "var(--ink2)" }], { pad: 7, fill: "var(--lab-surface)", stroke: "var(--sci-atp)", sw: 2.4 })}
    </g>

    <!-- Matrix Reaction Stations -->
    <g font-size="12" font-weight="700" text-anchor="middle">
      <!-- NADH entry -->
      ${sciBox(106, 315, [{ text: "NADH → NAD+", fs: 12, fill: "var(--sci-nadph)" }, { text: "从 I 进 · 泵 H+ 多", fs: 11, fill: "var(--ink2)" }], { minW: 136, minH: 56, rx: 10, fill: "var(--lab-surface)", stroke: "var(--sci-nadph)", sw: 1.6 })}
      <path d="M104 287 V244" stroke="var(--sci-nadph)" stroke-width="2"/><polygon points="99,249 104,239 109,249" fill="var(--sci-nadph)"/>

      <!-- FADH2 entry -->
      ${sciBox(256, 315, [{ text: "FADH2 → FAD", fs: 12, fill: "var(--ink)" }, { text: "从 II 进 · 产 ATP 少", fs: 11, fill: "var(--ink2)" }], { minW: 146, minH: 56, rx: 10, fill: "var(--lab-surface)", stroke: "var(--sci-carbon)", sw: 1.5 })}
      <path d="M219 287 V242" stroke="var(--sci-carbon)" stroke-width="2"/><polygon points="214,247 219,237 224,247" fill="var(--sci-carbon)"/>

      <!-- O2 final electron acceptor -->
      <rect x="338" y="287" width="160" height="56" rx="10" fill="var(--sci-phos-soft)" stroke="var(--sci-phos)" stroke-width="1.6"/>
      ${sciMask("mito-o2", 344, 293, 148, 44, `<text x="418" y="311" font-weight="800" fill="var(--sci-phos)">½ O2 + 2H+ → H2O</text><text x="418" y="331" font-size="11" fill="var(--ink)">O2 是终极电子受体</text>`, "? 终极电子受体")}
      <path d="M413 240 V281" stroke="var(--sci-phos)" stroke-width="2"/><polygon points="408,276 413,286 418,276" fill="var(--sci-phos)"/>

      <!-- ATP output -->
      <rect x="508" y="324" width="174" height="54" rx="11" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="2"/>
      ${sciMask("mito-atp", 514, 330, 162, 42, `<text x="595" y="348" font-size="12.5" font-weight="800" fill="var(--sci-atp)">ADP + Pi → ATP</text><text x="595" y="367" font-size="11" fill="var(--ink)">基质侧合成（约 26–28）</text>`, "? 哪侧合成 ATP")}
    </g>

    <!-- Bottom Anti-Confusion Banner -->
    <rect x="38" y="394" width="644" height="56" rx="10" fill="var(--lab-surface)" stroke="var(--lab-border-soft)"/>
    <text x="54" y="418" font-size="12.5" font-weight="800" fill="var(--sci-phos)">防混要点：ETC 本身绝不直接合成 ATP！它只负责建「质子动力势 Proton-Motive Force」；</text>
    <text x="54" y="439" font-size="12" fill="var(--ink2)">若加入解偶联剂（uncoupler）打穿内膜漏掉 H+，ETC 照样狂耗氧放热，但 ATP 合成瞬间归零。</text>

    <!-- Clean Non-Overlapping Legend Strip -->
    <g font-size="11.5" font-weight="700" fill="var(--ink2)">
      <circle cx="38" cy="502" r="5" fill="var(--sci-phos)"/><text x="49" y="506">H+ 主动泵送（I/III/IV）</text>
      <circle cx="206" cy="502" r="5" fill="var(--sci-atp)"/><text x="217" y="506">e⁻ 电子流与 ATP</text>
      <circle cx="344" cy="502" r="5" fill="var(--sci-bio)"/><text x="355" y="506">磷脂双层与 H+ 回流</text>
      <text x="694" y="506" text-anchor="end" font-size="11" fill="var(--accent)">点右上角「遮名自测」练回忆</text>
    </g>
  </svg>`;
}

/* ── 15. Ch10(下) 发酵双路径（再生 NAD+）+ 糖脂蛋白代谢汇入（720×474） ── */
function svgFermentationFuel() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="474" viewBox="0 0 720 474" role="img" aria-label="酒精发酵与乳酸发酵对比及糖脂蛋白汇入细胞呼吸途径图">
    <!-- Top Panel: Two Fermentations -->
    <rect x="10" y="10" width="700" height="232" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">无氧发酵核心目的：再生 NAD+ 让糖酵解续命（均仅净产 2 ATP！）</text>

    <!-- Left: Alcohol Fermentation -->
    <rect x="24" y="54" width="328" height="172" rx="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="40" y="80" font-size="14" font-weight="800" fill="var(--accent)">1. 酒精发酵 Alcohol Fermentation</text>
    <text x="40" y="106" font-size="12.5" font-weight="700" fill="var(--ink)">代表：酵母菌（酿酒、发面面包）</text>
    <text x="40" y="134" font-size="12.5" fill="var(--ink)">丙酮酸 (3C) → 乙醛 (2C) + CO2 ↑</text>
    <text x="40" y="160" font-size="12.5" fill="var(--ink)">乙醛 + NADH → 乙醇 (Ethanol) + NAD+</text>
    <rect x="40" y="176" width="296" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--accent)"/>
    <text x="188" y="199" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--accent)">关键辨析：释放 CO2（发面起泡！）</text>

    <!-- Right: Lactic Acid Fermentation -->
    <rect x="368" y="54" width="328" height="172" rx="11" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <text x="384" y="80" font-size="14" font-weight="800" fill="var(--primary-ink)">2. 乳酸发酵 Lactic Acid Fermentation</text>
    <text x="384" y="106" font-size="12.5" font-weight="700" fill="var(--ink)">代表：酸奶/奶酪菌、剧烈运动人类肌细胞</text>
    <text x="384" y="134" font-size="12.5" fill="var(--ink)">丙酮酸 (3C) + NADH → 乳酸 (Lactate, 3C)</text>
    <text x="384" y="160" font-size="12.5" fill="var(--ink)">直接还原一步完成，同步回收 NAD+</text>
    <rect x="384" y="176" width="296" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--primary)"/>
    <text x="532" y="199" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--primary-ink)">关键辨析：绝不释放 CO2！（3C→3C）</text>

    <!-- Bottom Panel: Metabolic Integration -->
    <rect x="10" y="256" width="700" height="208" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="284" font-size="15.5" font-weight="800" fill="var(--accent)">三大燃料汇入总网（为什么 1 克脂肪产能是碳水的 2 倍以上？）</text>

    <g text-anchor="middle" font-size="12.5">
      <rect x="24" y="302" width="212" height="144" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="130" y="328" font-size="14" font-weight="800" fill="var(--ink)">蛋白质 Proteins</text>
      <text x="130" y="354" fill="var(--ink2)">水解为氨基酸</text>
      <text x="130" y="380" font-weight="800" fill="var(--primary-ink)">先脱氨基 Deamination</text>
      <text x="130" y="404" fill="var(--ink2)">排出含氮废物 NH3/尿素</text>
      <text x="130" y="428" font-weight="700" fill="var(--accent)">碳骨架汇入糖酵解/CAC</text>

      <rect x="254" y="302" width="212" height="144" rx="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <text x="360" y="328" font-size="14" font-weight="800" fill="var(--accent)">碳水 Carbohydrates</text>
      <text x="360" y="354" fill="var(--ink)">多糖水解为葡萄糖</text>
      <text x="360" y="380" font-weight="800" fill="var(--accent)">主干道：糖酵解</text>
      <text x="360" y="404" fill="var(--ink2)">→ 乙酰 CoA → CAC</text>
      <text x="360" y="428" font-weight="700" fill="var(--ink)">高 ATP 负反馈抑制减速</text>

      <rect x="484" y="302" width="212" height="144" rx="11" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <text x="590" y="328" font-size="14" font-weight="800" fill="var(--primary-ink)">脂肪 Fats（&gt;2× ATP/g）</text>
      <text x="590" y="354" fill="var(--ink)">甘油 → 糖酵解</text>
      <text x="590" y="380" font-weight="800" fill="var(--primary-ink)">脂肪酸 → β-氧化</text>
      <text x="590" y="404" fill="var(--ink2)">2C 切块产大量乙酰 CoA</text>
      <text x="590" y="428" font-weight="700" fill="var(--primary-ink)">富含高能 C-H 键更还原</text>
    </g>
  </svg>`;
}

/* ── 16. Ch11 教科书级光合作用双图谱：类囊体膜光反应 + 环状卡尔文循环碳珠追踪（720×772） ── */
function svgChloroplastLightCalvin() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="772" viewBox="0 0 720 772" role="img" aria-label="叶绿体类囊体膜光反应与环状卡尔文循环碳原子追踪教科书图谱">
    <!-- Top Section: Thylakoid Membrane Light Reactions (y=10..256) -->
    <rect x="10" y="10" width="700" height="246" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="36" font-size="14.5" font-weight="800" fill="var(--sci-bio)">上车间 · 类囊体膜光反应（Thylakoid Light Reactions：裂解水 → 产 ATP &amp; NADPH）</text>

    <!-- Stroma label (top) & Lumen compartment (bottom) -->
    <text x="28" y="64" font-size="11.5" font-weight="800" fill="var(--ink2)">叶绿体基质 Stroma（低 [H+] · 产 NADPH 与 ATP）</text>
    <rect x="24" y="158" width="672" height="84" rx="10" fill="var(--sci-bio-soft)" stroke="var(--sci-bio)" stroke-width="1.1"/>
    <text x="38" y="230" font-size="11.5" font-weight="800" fill="var(--sci-bio)">类囊体腔 Thylakoid Space（高 [H+] · 质子蓄水池）</text>

    <!-- Authentic Phospholipid Bilayer -->
    ${sciMembraneBand(24, 114, 672, { h: 42, tone: "var(--sci-bio)", soft: "var(--sci-bio-soft)" })}

    <!-- Vertical H+ arrows routed BEHIND opaque protein boxes -->
    <path d="M258 88 V184" stroke="var(--sci-phos)" stroke-width="2.2" stroke-dasharray="3 2"/>
    <polygon points="253,180 258,190 263,180" fill="var(--sci-phos)"/>
    <path d="M639 198 V82" stroke="var(--sci-atp)" stroke-width="2.6"/>
    <polygon points="633,88 639,76 645,88" fill="var(--sci-atp)"/>

    <!-- Photon lightning bolts hitting PS II & PS I -->
    <path d="M58 76 L78 92 L70 94 L86 110" stroke="var(--sci-atp)" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="82,111 90,114 88,105" fill="var(--sci-atp)"/>
    <text x="42" y="96" font-size="10.5" font-weight="800" fill="var(--sci-atp)">光能</text>

    <path d="M352 76 L372 92 L364 94 L380 110" stroke="var(--sci-atp)" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <polygon points="376,111 384,114 382,105" fill="var(--sci-atp)"/>

    <!-- Light Reaction Protein Complexes (Opaque fills) -->
    <g text-anchor="middle" font-weight="800">
      <!-- PS II -->
      <rect x="86" y="98" width="76" height="72" rx="18" fill="var(--sci-bio-soft)" stroke="var(--sci-bio)" stroke-width="2.2"/>
      <text x="124" y="130" font-size="13.5" fill="var(--sci-bio)">PS II</text>
      <text x="124" y="149" font-size="10.5" fill="var(--ink)">P680 先发</text>

      <!-- Water Splitting at Lumen side of PS II -->
      <text x="148" y="196" font-size="11.5" fill="var(--ink)">H2O → 2e⁻ + 2H+ + ½ O2 ↑</text>
      <text x="148" y="213" font-size="10.5" fill="var(--sci-phos)">放出的 O2 100% 来自水</text>

      <!-- Pq -> Cyt b6f -> Pc -->
      <circle cx="192" cy="135" r="12" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="1.6"/>
      <text x="192" y="139" font-size="10" fill="var(--sci-atp)">Pq</text>

      <rect x="224" y="102" width="68" height="66" rx="14" fill="var(--lab-surface)" stroke="var(--sci-bio)" stroke-width="2"/>
      <text x="258" y="132" font-size="12" fill="var(--ink)">Cyt b6f</text>
      <text x="258" y="150" font-size="10.5" fill="var(--sci-phos)">泵 H+ 入腔</text>

      <circle cx="322" cy="164" r="12" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="1.6"/>
      <text x="322" y="168" font-size="10" fill="var(--sci-nadph)">Pc</text>

      <!-- PS I -->
      <rect x="352" y="98" width="76" height="72" rx="18" fill="var(--sci-bio-soft)" stroke="var(--sci-bio)" stroke-width="2.2"/>
      <text x="390" y="130" font-size="13.5" fill="var(--sci-bio)">PS I</text>
      <text x="390" y="149" font-size="10.5" fill="var(--ink)">P700 接力</text>

      <!-- Fd + NADP+ Reductase -> NADPH -->
      <circle cx="458" cy="102" r="12" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="1.6"/>
      <text x="458" y="106" font-size="10" fill="var(--sci-nadph)">Fd</text>
      <rect x="484" y="64" width="94" height="32" rx="10" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="1.8"/>
      <text x="531" y="84" font-size="11.5" fill="var(--sci-nadph)">产 6 NADPH</text>

      <!-- Cyclic electron flow dashed arc -->
      <path d="M458 116 Q440 186 362 194 Q296 198 272 172" stroke="var(--sci-atp)" stroke-width="1.8" stroke-dasharray="4 3" fill="none"/>
      <polygon points="268,176 270,166 278,172" fill="var(--sci-atp)"/>
      <text x="396" y="208" font-size="10.5" fill="var(--sci-atp)">环式电子流（仅 PS I）：只补 ATP</text>

      <!-- ATP Synthase Turbine (opaque box + well-spaced top ATP badge) -->
      <rect x="604" y="100" width="70" height="68" rx="16" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="2.2"/>
      <text x="639" y="131" font-size="12" fill="var(--sci-atp)">ATP 合酶</text>
      <text x="639" y="149" font-size="10" fill="var(--ink)">H+ 回基质</text>
      <rect x="594" y="48" width="90" height="28" rx="9" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="1.6"/>
      <text x="639" y="66" font-size="11.5" fill="var(--sci-atp)">产 9 ATP</text>
    </g>

    <!-- Linear e- relay dashes -->
    <path d="M162 135 H179 M205 135 H223 M292 146 Q304 160 310 164 M334 164 Q346 158 352 146 M428 116 L446 106 M470 98 L484 86" stroke="var(--sci-atp)" stroke-width="2" stroke-dasharray="3 2" fill="none"/>

    <!-- Energy Supply Bridge between Light Reactions & Calvin Cycle (clean separated return pill) -->
    <g font-size="11.5" font-weight="800" text-anchor="middle">
      <path d="M216 256 V290" stroke="var(--sci-atp)" stroke-width="3"/><polygon points="210,284 216,296 222,284" fill="var(--sci-atp)"/>
      <rect x="114" y="262" width="94" height="24" rx="12" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="1.4"/>
      <text x="161" y="278" fill="var(--sci-atp)">9 ATP ↓</text>

      <path d="M504 256 V290" stroke="var(--sci-nadph)" stroke-width="3"/><polygon points="498,284 504,296 510,284" fill="var(--sci-nadph)"/>
      <rect x="512" y="262" width="110" height="24" rx="12" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="1.4"/>
      <text x="567" y="278" fill="var(--sci-nadph)">6 NADPH ↓</text>

      <!-- Upward return arrow placed cleanly left of pill so it never crosses text -->
      <path d="M266 296 V264" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="4 3"/><polygon points="261,269 266,259 271,269" fill="var(--ink2)"/>
      <rect x="278" y="262" width="194" height="24" rx="12" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.2"/>
      <text x="375" y="278" font-size="10.5" fill="var(--ink2)">↑ ADP + Pi · NADP+ 回去再充电</text>
    </g>

    <!-- Main Flagship Panel: True Circular Calvin Cycle (y=298..762) -->
    <rect x="10" y="298" width="700" height="464" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="326" font-size="15.5" font-weight="800" fill="var(--accent)">下车间 · 环状卡尔文循环（Calvin Cycle · 碳原子圆珠追踪全景）</text>

    <!-- Carbon Entry at Top (12 o'clock, auto-sized sciBox!) -->
    <g text-anchor="middle">
      ${sciBox(360, 360, [{ text: "输入 3 × CO2（每次 1C）", fs: 12, fill: "var(--ink)" }], {
        minW: 196,
        minH: 46,
        rx: 12,
        padX: 14,
        padY: 6,
        extraBottom: 16,
        fill: "var(--sci-carbon-soft)",
        stroke: "var(--sci-carbon)",
        sw: 1.6,
        extraSvg: ({ cx, y, h }) =>
          sciCarbonChain(cx - 28, y + h - 11, 1, { r: 5.2 }) +
          sciCarbonChain(cx, y + h - 11, 1, { r: 5.2 }) +
          sciCarbonChain(cx + 28, y + h - 11, 1, { r: 5.2 }),
      })}
      <path d="M360 383 V390" stroke="var(--sci-carbon)" stroke-width="2.6"/><polygon points="354,387 360,396 366,387" fill="var(--sci-carbon)"/>
    </g>

    <!-- Main Circular Ring Tracks (center 360, 524, R=112) -->
    <path d="M392 414 A 112 112 0 0 1 472 520" stroke="var(--sci-bio)" stroke-width="11" fill="none" stroke-linecap="round" opacity="0.26"/>
    <path d="M392 414 A 112 112 0 0 1 471 514" stroke="var(--sci-bio)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <polygon points="464,509 472,523 477,508" fill="var(--sci-bio)"/>

    <path d="M468 548 A 112 112 0 0 1 364 634" stroke="var(--sci-nadph)" stroke-width="11" fill="none" stroke-linecap="round" opacity="0.26"/>
    <path d="M468 548 A 112 112 0 0 1 372 633" stroke="var(--sci-nadph)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <polygon points="376,627 361,634 376,640" fill="var(--sci-nadph)"/>

    <path d="M342 632 A 112 112 0 0 1 326 416" stroke="var(--sci-atp)" stroke-width="11" fill="none" stroke-linecap="round" opacity="0.26"/>
    <path d="M342 632 A 112 112 0 0 1 322 418" stroke="var(--sci-atp)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <polygon points="316,424 330,414 325,429" fill="var(--sci-atp)"/>

    <!-- Center Hub Circle (auto-sized sciCircleBadge!) -->
    ${sciCircleBadge(
      360,
      528,
      [
        { text: "卡尔文循环", fs: 13.5, fill: "var(--accent)" },
        { text: "叶绿体基质 Stroma", fs: 11, fw: "700", fill: "var(--ink2)" },
        { text: "转 3 圈 = 1 净 G3P", fs: 11, fill: "var(--sci-bio)" },
      ],
      { pad: 8, lineGap: 6, fill: "var(--lab-surface-2)", stroke: "var(--lab-border-soft)", sw: 1.8, dash: "5 3" }
    )}

    <!-- Rubisco Enzyme Circle Badge at 12 o'clock (generous r=34) -->
    <circle cx="360" cy="426" r="34" fill="var(--sci-phos-soft)" stroke="var(--sci-phos)" stroke-width="2.2"/>
    ${sciMask("calvin-rubisco", 330, 410, 60, 32, `<text x="360" y="424" text-anchor="middle" font-size="11" font-weight="800" fill="var(--sci-phos)">Rubisco</text><text x="360" y="438" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink)">固碳酶</text>`, "? 酶名")}

    <!-- Phase 1 Label & Station (Right, 3 o'clock: 6 x 3-PGA) -->
    ${sciPill(556, 384, "① 碳固定 Fixation", { fs: 12, h: 28, fill: "var(--sci-bio-soft)", stroke: "var(--sci-bio)", textFill: "var(--sci-bio)", sw: 1.4 })}
    <text x="556" y="414" text-anchor="middle" font-size="11" fill="var(--ink2)">短暂 6C 中间体立刻对半裂开</text>

    <rect x="492" y="432" width="198" height="72" rx="12" fill="var(--lab-surface)" stroke="var(--sci-bio)" stroke-width="1.8"/>
    ${sciMask("calvin-3pga", 500, 438, 182, 34, `<text x="591" y="455" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--ink)">6 × 3-PGA（3 碳酸）</text><text x="591" y="471" text-anchor="middle" font-size="11" fill="var(--ink2)">3-磷酸甘油酸 · 共 18C</text>`, "? 首个稳定 3C 产物")}
    ${sciCarbonChain(591, 488, 3, { r: 6, gap: 15, pRight: true })}

    <!-- Phase 2 Energy Coupling Hooks (Bottom-Right, 4-5 o'clock) -->
    <rect x="492" y="518" width="198" height="76" rx="12" fill="var(--sci-nadph-soft)" stroke="var(--sci-nadph)" stroke-width="1.6"/>
    <text x="591" y="538" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci-nadph)">② 还原 Reduction（充能）</text>
    ${sciMask("calvin-red", 500, 546, 182, 42, `<text x="591" y="562" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sci-atp)">6 ATP → 6 ADP（先磷酸化）</text><text x="591" y="580" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sci-nadph)">6 NADPH → 6 NADP+ + 6 Pi</text>`, "? 消耗多少 ATP/NADPH")}
    <path d="M492 556 H468" stroke="var(--sci-nadph)" stroke-width="2.2"/><polygon points="472,551 462,556 472,561" fill="var(--sci-nadph)"/>

    <!-- Bottom Station (6 o'clock: 6 x G3P + Net 1 G3P Exit) -->
    <rect x="278" y="616" width="164" height="62" rx="12" fill="var(--lab-surface)" stroke="var(--sci-nadph)" stroke-width="2"/>
    <text x="360" y="637" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--sci-nadph)">6 × G3P（3 碳糖）</text>
    ${sciCarbonChain(360, 660, 3, { r: 6, gap: 15, pRight: true, color: "var(--sci-nadph)", fill: "var(--sci-nadph-soft)" })}

    <!-- Net Output Branch (Bottom-Right Exit!) -->
    <path d="M442 646 H486" stroke="var(--sci-bio)" stroke-width="3"/><polygon points="481,640 493,646 481,652" fill="var(--sci-bio)"/>
    <rect x="494" y="612" width="196" height="72" rx="12" fill="var(--sci-bio-soft)" stroke="var(--sci-bio)" stroke-width="2.2"/>
    ${sciMask("calvin-g3p", 502, 618, 180, 38, `<text x="592" y="635" text-anchor="middle" font-size="13" font-weight="800" fill="var(--sci-bio)">净产出 1 × G3P（3C）</text><text x="592" y="652" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">半分子葡萄糖 · 拼合成糖/淀粉</text>`, "? 净输出什么糖")}
    ${sciCarbonChain(592, 670, 3, { r: 5.5, gap: 14, pRight: true, color: "var(--sci-bio)", fill: "var(--lab-surface)" })}

    <!-- Continuing Leftward: 5 x G3P stays in cycle -->
    <rect x="28" y="606" width="196" height="62" rx="12" fill="var(--lab-surface)" stroke="var(--sci-atp)" stroke-width="1.6"/>
    <text x="126" y="628" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--ink)">留环 5 × G3P（共 15C）</text>
    <text x="126" y="646" text-anchor="middle" font-size="11" fill="var(--ink2)">绝不全部拿走，须重排再生受体</text>
    <path d="M278 646 H230" stroke="var(--sci-atp)" stroke-width="2.2"/><polygon points="235,641 224,646 235,651" fill="var(--sci-atp)"/>

    <!-- Phase 3 Regeneration Energy Box (Left, 9 o'clock) -->
    <rect x="28" y="508" width="196" height="76" rx="12" fill="var(--sci-atp-soft)" stroke="var(--sci-atp)" stroke-width="1.8"/>
    <text x="126" y="529" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sci-atp)">③ 再生 Regeneration</text>
    ${sciMask("calvin-regen", 38, 538, 176, 38, `<text x="126" y="555" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--sci-atp)">再耗 3 ATP → 3 ADP</text><text x="126" y="571" text-anchor="middle" font-size="11" fill="var(--ink)">5 × 3C 碳骨架重排 → 3 × 5C</text>`, "? 再生再耗几 ATP")}
    <path d="M224 546 H246" stroke="var(--sci-atp)" stroke-width="2.2"/><polygon points="241,541 252,546 241,551" fill="var(--sci-atp)"/>

    <!-- Top-Left Station (10:30: 3 x RuBP, 5C + 2 Phosphates!) -->
    <rect x="28" y="400" width="214" height="82" rx="12" fill="var(--lab-surface)" stroke="var(--sci-atp)" stroke-width="2"/>
    ${sciMask("calvin-rubp", 36, 406, 198, 36, `<text x="135" y="424" text-anchor="middle" font-size="13.5" font-weight="800" fill="var(--sci-atp)">3 × RuBP（5 碳受体）</text><text x="135" y="440" text-anchor="middle" font-size="11" fill="var(--ink2)">二磷酸核酮糖 · 共 15C</text>`, "? 5 碳 CO2 受体")}
    ${sciCarbonChain(135, 463, 5, { r: 6, gap: 15, pLeft: true, pRight: true })}
    <path d="M242 426 H324" stroke="var(--sci-bio)" stroke-width="2.2"/><polygon points="318,421 330,426 318,431" fill="var(--sci-bio)"/>

    <!-- Bottom Molecular Accounting Ledger -->
    <rect x="24" y="696" width="672" height="54" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="360" y="719" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)">碳与能量总账：3 CO2 + 9 ATP + 6 NADPH → 净产 1 G3P（3C）</text>
    <text x="360" y="740" text-anchor="middle" font-size="11.5" fill="var(--ink2)">合 1 分子葡萄糖（6C）需转 2 轮 = 6 CO2 + 18 ATP + 12 NADPH · 点右上角「遮名自测」背诵碳数与 ATP 账本</text>
  </svg>`;
}

/* ── 17. Ch11 C3 光呼吸痛点 vs C4（空间分离）vs CAM（时间分离）（720×448） ── */
function svgC3C4Cam() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="448" viewBox="0 0 720 448" role="img" aria-label="炎热干旱气候下C3光呼吸与C4空间分离及CAM时间分离机制对比图">
    <rect x="10" y="10" width="700" height="428" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">炎热干旱关气孔怎么办？C3 光呼吸浪费 vs C4（空间）&amp; CAM（时间）</text>

    <!-- Top Strip: C3 Photorespiration -->
    <rect x="24" y="54" width="672" height="106" rx="11" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="40" y="80" font-size="14" font-weight="800" fill="var(--ink)">C3 植物（水稻、小麦、大豆）：天热关气孔 → 陷入光呼吸（Photorespiration）</text>
    <text x="40" y="106" font-size="12.5" fill="var(--ink2)">气孔关闭防失水 → 叶片内 CO2 跌落、O2 暴涨 → Rubisco 误把 O2 绑到 RuBP 上</text>
    <text x="40" y="132" font-size="13" font-weight="800" fill="var(--primary-ink)">后果：白耗 ATP 与有机碳、放出 CO2、不产一粒糖（晴热天可白白浪费高达 50% 固碳！）</text>

    <!-- Bottom Left: C4 Spatial Separation -->
    <rect x="24" y="174" width="328" height="248" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5"/>
    <text x="40" y="202" font-size="14.5" font-weight="800" fill="var(--accent)">C4 植物 · 空间分离（两类细胞）</text>
    <text x="40" y="226" font-size="12.5" fill="var(--ink2)">代表：甘蔗（sugarcane）、玉米（corn）</text>
    <rect x="40" y="242" width="296" height="66" rx="9" fill="var(--lab-surface)" stroke="var(--accent)"/>
    <text x="54" y="266" font-size="13" font-weight="800" fill="var(--accent)">1. 叶肉细胞 Mesophyll</text>
    <text x="54" y="290" font-size="12" fill="var(--ink)">PEP 羧化酶（极爱 CO2、不认 O2）固碳成 4C</text>
    <path d="M188 308 V332" stroke="var(--accent)" stroke-width="2.4"/><polygon points="183,327 188,337 193,327" fill="var(--accent)"/>
    <text x="200" y="325" font-size="11.5" font-weight="700" fill="var(--accent)">经胞间连丝运送</text>
    <rect x="40" y="338" width="296" height="68" rx="9" fill="var(--lab-surface)" stroke="var(--primary)"/>
    <text x="54" y="362" font-size="13" font-weight="800" fill="var(--primary-ink)">2. 维管束鞘细胞 Bundle-Sheath</text>
    <text x="54" y="386" font-size="12" fill="var(--ink)">泵出高浓度 CO2 喂给 Rubisco 做卡尔文循环</text>

    <!-- Bottom Right: CAM Temporal Separation -->
    <rect x="368" y="174" width="328" height="248" rx="12" fill="var(--primary-bg)" stroke="var(--primary)" stroke-width="1.5"/>
    <text x="384" y="202" font-size="14.5" font-weight="800" fill="var(--primary-ink)">CAM 植物 · 时间分离（同一细胞）</text>
    <text x="384" y="226" font-size="12.5" fill="var(--ink2)">代表：仙人掌、菠萝等沙漠多肉植物</text>
    <rect x="384" y="242" width="296" height="66" rx="9" fill="var(--lab-surface)" stroke="var(--primary)"/>
    <text x="398" y="266" font-size="13" font-weight="800" fill="var(--primary-ink)">1. 夜晚 Night（气孔打开）</text>
    <text x="398" y="290" font-size="12" fill="var(--ink)">凉爽省水吸 CO2 → 制成有机酸存进「液泡」</text>
    <path d="M532 308 V332" stroke="var(--primary)" stroke-width="2.4"/><polygon points="527,327 532,337 537,327" fill="var(--primary)"/>
    <text x="544" y="325" font-size="11.5" font-weight="700" fill="var(--primary-ink)">天亮关闭气孔</text>
    <rect x="384" y="338" width="296" height="68" rx="9" fill="var(--lab-surface)" stroke="var(--accent)"/>
    <text x="398" y="362" font-size="13" font-weight="800" fill="var(--accent)">2. 白天 Day（气孔紧闭）</text>
    <text x="398" y="386" font-size="12" fill="var(--ink)">光反应供能 + 液泡放 CO2 → 同细胞跑卡尔文</text>
  </svg>`;
}

/* ── 18. Ch12 细胞周期三检查点 + 2N/2C → 2N/4C → 2N/2C DNA 折线（720×496） ── */
function svgCellCycle2n2c() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="496" viewBox="0 0 720 496" role="img" aria-label="细胞周期G1/S/G2/M三检查点与DNA含量2C到4C变化曲线图">
    <!-- Top Panel: Cell Cycle & 3 Checkpoints -->
    <rect x="10" y="10" width="700" height="238" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">细胞周期（间期占 ~90%）与三大分子检查点（Checkpoints）</text>

    <!-- Left Cycle Ring (cx=142, cy=146, r=54) -->
    <circle cx="142" cy="146" r="54" fill="none" stroke="var(--accent-soft)" stroke-width="20"/>
    <path d="M142,92 A54,54 0 0,1 196,146" fill="none" stroke="var(--accent)" stroke-width="20"/>
    <path d="M196,146 A54,54 0 0,1 142,200" fill="none" stroke="var(--primary)" stroke-width="20" opacity=".82"/>
    <path d="M142,200 A54,54 0 0,1 93,169" fill="none" stroke="var(--accent)" stroke-width="20" opacity=".52"/>
    <path d="M93,169 A54,54 0 0,1 142,92" fill="none" stroke="var(--ink2)" stroke-width="20" opacity=".42"/>
    <text x="142" y="142" text-anchor="middle" font-size="13" font-weight="800" fill="var(--ink)">间期 90%</text>
    <text x="142" y="160" text-anchor="middle" font-size="11" fill="var(--ink2)">G1 · S · G2</text>
    <text x="200" y="90" font-size="12.5" font-weight="800" fill="var(--accent)">G1</text>
    <text x="200" y="212" font-size="12.5" font-weight="800" fill="var(--primary-ink)">S 复制</text>
    <text x="58" y="212" font-size="12.5" font-weight="800" fill="var(--accent)">G2</text>
    <text x="52" y="90" font-size="12.5" font-weight="800" fill="var(--ink)">M 期</text>

    <!-- Right 3 Checkpoints -->
    <g font-size="12.5">
      <rect x="266" y="56" width="428" height="54" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <text x="282" y="79" font-size="13.5" font-weight="800" fill="var(--accent)">1. G1 检查点（最关键 · 限制点）</text>
      <text x="282" y="100" fill="var(--ink)">未通过 → 退出周期进入不分裂的 G0 期（如成熟神经元/肌细胞）</text>

      <rect x="266" y="118" width="428" height="54" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="282" y="141" font-size="13.5" font-weight="800" fill="var(--ink)">2. G2 检查点（MPF = Cyclin + Cdk 触发）</text>
      <text x="282" y="162" fill="var(--ink2)">核查 S 期 DNA 复制是否完整；MPF 达阈值立刻推入 M 期</text>

      <rect x="266" y="180" width="428" height="54" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <text x="282" y="203" font-size="13.5" font-weight="800" fill="var(--primary-ink)">3. M 检查点（中期 → 后期闸门）</text>
      <text x="282" y="224" fill="var(--ink)">专查纺锤丝是否全部正确挂牢动粒（kinetochore），非查 DNA！</text>
    </g>

    <!-- Bottom Panel: 2N/2C DNA Content Timeline -->
    <rect x="10" y="262" width="700" height="224" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="290" font-size="15.5" font-weight="800" fill="var(--accent)">期中高频陷阱：S 期 DNA 翻倍为 4C，但染色体条数始终仍是 2N！</text>

    <!-- Axes -->
    <line x1="84" y1="436" x2="674" y2="436" stroke="var(--ink2)" stroke-width="1.8"/>
    <line x1="84" y1="312" x2="84" y2="436" stroke="var(--ink2)" stroke-width="1.8"/>
    <text x="72" y="338" text-anchor="end" font-size="12.5" font-weight="800" fill="var(--primary-ink)">4C</text>
    <text x="72" y="394" text-anchor="end" font-size="12.5" font-weight="800" fill="var(--accent)">2C</text>
    <line x1="84" y1="334" x2="674" y2="334" stroke="var(--lab-border-soft)" stroke-dasharray="4 4"/>
    <line x1="84" y1="390" x2="674" y2="390" stroke="var(--lab-border-soft)" stroke-dasharray="4 4"/>

    <!-- DNA curve -->
    <polyline points="96,390 208,390 326,334 550,334 574,390 662,390" fill="none" stroke="var(--primary)" stroke-width="3.6"/>
    <g text-anchor="middle" font-size="12" font-weight="800">
      <text x="150" y="458" fill="var(--ink)">G1 期</text>
      <text x="150" y="476" font-size="11.5" fill="var(--accent)">2N, 2C</text>
      <text x="268" y="458" fill="var(--primary-ink)">S 期复制</text>
      <text x="268" y="476" font-size="11.5" fill="var(--ink2)">2C → 4C</text>
      <text x="438" y="458" fill="var(--ink)">G2 + 前/中/后期</text>
      <text x="438" y="476" font-size="11.5" fill="var(--primary-ink)">2N, 4C（姐妹黏连）</text>
      <text x="618" y="458" fill="var(--ink)">胞质分裂后</text>
      <text x="618" y="476" font-size="11.5" fill="var(--accent)">2N, 2C（×2 子胞）</text>
    </g>
    <rect x="338" y="346" width="206" height="32" rx="8" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <text x="441" y="367" text-anchor="middle" font-size="12" font-weight="800" fill="var(--primary-ink)">每条染色体 = 2 条姐妹染色单体</text>
  </svg>`;
}

/* ── 19. Lab 2 分光光度计光路 + Beer-Lambert 标准曲线 + 茚三酮显色（720×496） ── */
function svgSpectrophotometry() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="496" viewBox="0 0 720 496" role="img" aria-label="分光光度计光路原理、Beer-Lambert标准曲线与茚三酮甘氨酸/脯氨酸显色波长图">
    <!-- Top Panel: Optical Path -->
    <rect x="10" y="10" width="700" height="164" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">紫外/可见分光光度计光路与 Beer-Lambert 定律（永远写 Absorbance！）</text>

    <g text-anchor="middle" font-size="12.5" font-weight="800">
      <rect x="26" y="64" width="94" height="52" rx="9" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <text x="73" y="88" fill="var(--primary-ink)">光源</text><text x="73" y="106" font-size="11" fill="var(--ink2)">白光/UV</text>
      <path d="M120 90 H148" stroke="var(--primary)" stroke-width="2.4"/><polygon points="144,85 154,90 144,95" fill="var(--primary)"/>

      <rect x="154" y="64" width="114" height="52" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="211" y="88" fill="var(--ink)">棱镜 + 狭缝</text><text x="211" y="106" font-size="11" fill="var(--ink2)">选出 λmax 单色光</text>
      <path d="M268 90 H322" stroke="var(--accent)" stroke-width="2.8"/><polygon points="318,85 328,90 318,95" fill="var(--accent)"/>
      <text x="296" y="78" font-size="12" fill="var(--accent)">I0</text>

      <rect x="328" y="56" width="108" height="68" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>
      <text x="382" y="86" fill="var(--accent)">样品 / 96孔板</text><text x="382" y="106" font-size="11" fill="var(--ink2)">溶质吸收部分光</text>
      <path d="M436 90 H492" stroke="var(--accent)" stroke-width="1.8" stroke-dasharray="4 2"/><polygon points="488,85 498,90 488,95" fill="var(--accent)"/>
      <text x="464" y="78" font-size="12" fill="var(--ink2)">I</text>

      <rect x="492" y="64" width="204" height="52" rx="9" fill="var(--lab-surface-2)" stroke="var(--accent)"/>
      <text x="594" y="86" fill="var(--ink)">A = -log10(I / I0)</text>
      <text x="594" y="106" font-size="11" fill="var(--accent)">A 与浓度 C 成正比（%T 非线性）</text>
    </g>
    <text x="26" y="154" font-size="12.5" fill="var(--ink2)">注意：1× PBS 空白管（A0/B0/C0）扣掉本底；若 %T = 10%（I/I0 = 0.1），则 Absorbance = 1.0。</text>

    <!-- Bottom Left: Standard Curve (x=10..366) -->
    <rect x="10" y="188" width="356" height="298" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="216" font-size="14.5" font-weight="800" fill="var(--accent)">标准曲线（严格禁止外推！）</text>
    <line x1="66" y1="418" x2="340" y2="418" stroke="var(--ink2)" stroke-width="1.8"/>
    <line x1="66" y1="240" x2="66" y2="418" stroke="var(--ink2)" stroke-width="1.8"/>
    <text x="56" y="256" text-anchor="end" font-size="11.5" font-weight="800" fill="var(--ink)">A</text>
    <text x="334" y="438" text-anchor="end" font-size="11.5" font-weight="800" fill="var(--ink)">浓度 C (M)</text>
    <!-- Valid linear segment -->
    <rect x="66" y="276" width="206" height="142" fill="var(--accent-soft)" opacity=".45"/>
    <line x1="66" y1="418" x2="272" y2="276" stroke="var(--accent)" stroke-width="3"/>
    <circle cx="102" cy="393" r="4.5" fill="var(--accent)"/><circle cx="144" cy="364" r="4.5" fill="var(--accent)"/>
    <circle cx="188" cy="334" r="4.5" fill="var(--accent)"/><circle cx="232" cy="304" r="4.5" fill="var(--accent)"/>
    <circle cx="272" cy="276" r="4.5" fill="var(--accent)"/>
    <!-- Forbidden extrapolation zone -->
    <line x1="272" y1="276" x2="334" y2="234" stroke="var(--primary)" stroke-width="2.2" stroke-dasharray="5 4"/>
    <text x="166" y="458" text-anchor="middle" font-size="12" font-weight="800" fill="var(--accent)">有效线性区（0 ~ 0.032 M）</text>
    <text x="298" y="266" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--primary-ink)">超上限须稀释重测！</text>
    <text x="26" y="476" font-size="11.5" fill="var(--ink2)">三复孔（Triplicate A/B/C）求均值与线性拟合 r²</text>

    <!-- Bottom Right: Ninhydrin Color Assay (x=380..710) -->
    <rect x="380" y="188" width="330" height="298" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="396" y="216" font-size="14.5" font-weight="800" fill="var(--primary-ink)">茚三酮显色（80–100°C 加热 20 min）</text>

    <rect x="396" y="234" width="298" height="86" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <circle cx="426" cy="277" r="16" fill="var(--accent)"/>
    <text x="454" y="260" font-size="13.5" font-weight="800" fill="var(--accent)">甘氨酸 Glycine（α-氨基酸）</text>
    <text x="454" y="282" font-size="12" fill="var(--ink)">深蓝紫（Ruhemann's purple）</text>
    <text x="454" y="304" font-size="12" font-weight="800" fill="var(--ink2)">0.1% 茚三酮 · 测 570 nm</text>

    <rect x="396" y="330" width="298" height="86" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <circle cx="426" cy="373" r="16" fill="var(--primary)"/>
    <text x="454" y="356" font-size="13.5" font-weight="800" fill="var(--primary-ink)">脯氨酸 Proline（亚氨基酸）</text>
    <text x="454" y="378" font-size="12" fill="var(--ink)">亮黄色（环状仲胺，非蓝紫！）</text>
    <text x="454" y="400" font-size="12" font-weight="800" fill="var(--ink2)">0.35% 茚三酮 · 测 450 nm</text>

    <rect x="396" y="426" width="298" height="46" rx="9" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="412" y="446" font-size="12" font-weight="800" fill="var(--ink)">天冬酰胺 Asparagine → 棕色</text>
    <text x="412" y="464" font-size="11.5" fill="var(--ink2)">1× PBS 空白对照 → 无色（本底归零）</text>
  </svg>`;
}

/* ── 20. Ch13 真实 X 形染色体拓扑图：有丝分裂 vs 减数分裂 I & II（720×604） ── */
function svgMeiosisVsMitosis() {
  const P = "var(--sci-mat)";
  const T = "var(--sci-bio)";
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="604" viewBox="0 0 720 604" role="img" aria-label="有丝分裂与减数分裂I及减数分裂II真实染色体形态联会交叉互换与分离拓扑图">
    <rect x="10" y="10" width="700" height="584" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">染色体拓扑直视（以 2n = 2 为例：母源紫 vs 父源青）· 何时减半？何时分姐妹？</text>

    <!-- Band 1: Mitosis (y=52..204) -->
    <rect x="24" y="52" width="672" height="154" rx="12" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
    <text x="40" y="76" font-size="13.5" font-weight="800" fill="var(--ink)">一、有丝分裂 Mitosis（体细胞克隆：2n → 2n · 无联会 · 只分 1 次）</text>

    <!-- Mitosis Cell 1: Parent 2n=2 replicated -->
    <circle cx="96" cy="134" r="42" fill="var(--lab-surface)" stroke="var(--sci-carbon)" stroke-width="1.8"/>
    ${sciChromosome(82, 134, { h: 36, spread: 7, color: P })}
    ${sciChromosome(110, 134, { h: 36, spread: 7, color: T })}
    <text x="96" y="193" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--ink2)">亲代 2n (4C)</text>

    <path d="M144 134 H182" stroke="var(--ink2)" stroke-width="2.2"/><polygon points="178,129 188,134 178,139" fill="var(--ink2)"/>

    <!-- Mitosis Cell 2: Metaphase single-file -->
    <ellipse cx="268" cy="134" rx="70" ry="44" fill="var(--lab-surface)" stroke="var(--sci-nadph)" stroke-width="1.8"/>
    <line x1="268" y1="94" x2="268" y2="174" stroke="var(--ink2)" stroke-width="1.2" stroke-dasharray="3 3"/>
    <path d="M210 134 L268 114 M210 134 L268 154 M326 134 L268 114 M326 134 L268 154" stroke="var(--sci-carbon)" stroke-width="1" opacity="0.45"/>
    ${sciChromosome(268, 114, { h: 28, spread: 6, color: P })}
    ${sciChromosome(268, 154, { h: 28, spread: 6, color: T })}
    ${sciMask("mei-mit-sep", 190, 179, 156, 22, `<text x="268" y="193" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci-nadph)">单列排赤道板 → 姐妹分离</text>`, "? 怎么排/谁分开")}

    <path d="M344 134 H386" stroke="var(--ink2)" stroke-width="2.2"/><polygon points="382,129 392,134 382,139" fill="var(--ink2)"/>

    <!-- Mitosis Output: 2 identical 2n daughter cells -->
    <circle cx="446" cy="134" r="38" fill="var(--lab-surface)" stroke="var(--sci-bio)" stroke-width="2"/>
    ${sciChromosome(435, 134, { h: 34, color: P, replicated: false })}
    ${sciChromosome(457, 134, { h: 34, color: T, replicated: false })}
    <circle cx="536" cy="134" r="38" fill="var(--lab-surface)" stroke="var(--sci-bio)" stroke-width="2"/>
    ${sciChromosome(525, 134, { h: 34, color: P, replicated: false })}
    ${sciChromosome(547, 134, { h: 34, color: T, replicated: false })}
    <text x="636" y="126" text-anchor="middle" font-size="12.5" font-weight="800" fill="var(--sci-bio)">2 个全同 2n</text>
    <text x="636" y="146" text-anchor="middle" font-size="11" fill="var(--ink2)">与亲代基因一致</text>
    <text x="491" y="193" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink2)">每胞 1 紫 + 1 青（未重组）</text>

    <!-- Band 2: Meiosis I & II (y=218..486) -->
    <rect x="24" y="218" width="672" height="268" rx="12" fill="var(--sci-mat-soft)" stroke="var(--sci-mat)" stroke-width="1.5"/>
    <text x="40" y="242" font-size="13.5" font-weight="800" fill="var(--sci-mat)">二、减数分裂 Meiosis（有性生殖：2n → n · 减数 I 同源互换并减半，减数 II 再分姐妹）</text>

    <!-- Stage 1: Prophase I Synapsis & Crossing Over -->
    <circle cx="96" cy="348" r="46" fill="var(--lab-surface)" stroke="var(--sci-mat)" stroke-width="2"/>
    ${sciChromosome(84, 348, { h: 42, spread: 7, color: P, crossColor: T })}
    ${sciChromosome(108, 348, { h: 42, spread: 7, color: T, crossColor: P })}
    <circle cx="96" cy="364" r="5" fill="none" stroke="var(--sci-phos)" stroke-width="1.8"/>
    <text x="96" y="284" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sci-phos)">前期 I · 联会互换</text>
    <text x="96" y="414" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">形成四分体 Tetrad</text>
    <text x="96" y="432" text-anchor="middle" font-size="10.5" fill="var(--ink2)">非姐妹染色单体交换臂尖</text>

    <path d="M148 348 H172" stroke="var(--sci-mat)" stroke-width="2.2"/><polygon points="168,343 178,348 168,353" fill="var(--sci-mat)"/>

    <!-- Stage 2: Metaphase I Homologous Pairs on Plate -->
    <ellipse cx="246" cy="348" rx="60" ry="48" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="2"/>
    <line x1="246" y1="304" x2="246" y2="392" stroke="var(--ink2)" stroke-width="1.2" stroke-dasharray="3 3"/>
    <path d="M194 348 L230 348 M298 348 L262 348" stroke="var(--sci-phos)" stroke-width="1.4" opacity="0.7"/>
    ${sciChromosome(230, 348, { h: 40, spread: 6.5, color: P, crossColor: T })}
    ${sciChromosome(262, 348, { h: 40, spread: 6.5, color: T, crossColor: P })}
    <text x="246" y="284" text-anchor="middle" font-size="12" font-weight="800" fill="var(--sci-phos)">中期 I → 后期 I</text>
    ${sciMask("mei-m1", 174, 404, 144, 38, `<text x="246" y="419" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci-phos)">同源成对排 → 同源分离</text><text x="246" y="436" text-anchor="middle" font-size="10.5" fill="var(--ink2)">着丝粒黏连暂不切开！</text>`, "? 减数 I 分开谁")}

    <!-- Branching arrows to 2 Haploid Cells (End of Meiosis I) -->
    <path d="M312 348 Q334 348 348 310" stroke="var(--sci-mat)" stroke-width="2.2" fill="none"/><polygon points="342,310 352,302 351,315" fill="var(--sci-mat)"/>
    <path d="M312 348 Q334 348 348 386" stroke="var(--sci-mat)" stroke-width="2.2" fill="none"/><polygon points="351,381 352,394 342,386" fill="var(--sci-mat)"/>

    <!-- Stage 3: End of Meiosis I (2 Haploid n cells, still X-shaped!) -->
    <circle cx="394" cy="300" r="36" fill="var(--lab-surface)" stroke="var(--sci-mat)" stroke-width="2"/>
    ${sciChromosome(394, 300, { h: 36, spread: 7, color: P, crossColor: T })}

    <circle cx="394" cy="396" r="36" fill="var(--lab-surface)" stroke="var(--sci-bio)" stroke-width="2"/>
    ${sciChromosome(394, 396, { h: 36, spread: 7, color: T, crossColor: P })}

    ${sciMask("mei-ploidy", 342, 442, 108, 34, `<text x="396" y="456" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--sci-mat)">此处已变单倍体 n!</text><text x="396" y="472" text-anchor="middle" font-size="10.5" fill="var(--ink2)">（但仍是 X 形 2C）</text>`, "? 此时倍性是几 n")}

    <!-- Arrows from Meiosis I to Meiosis II (NO DNA replication!) -->
    <path d="M434 300 Q462 300 478 278" stroke="var(--sci-nadph)" stroke-width="2" fill="none"/><polygon points="472,277 483,272 480,283" fill="var(--sci-nadph)"/>
    <path d="M434 300 Q462 300 478 324" stroke="var(--sci-nadph)" stroke-width="2" fill="none"/><polygon points="480,319 483,330 472,325" fill="var(--sci-nadph)"/>
    <path d="M434 396 Q462 396 478 374" stroke="var(--sci-nadph)" stroke-width="2" fill="none"/><polygon points="472,373 483,368 480,379" fill="var(--sci-nadph)"/>
    <path d="M434 396 Q462 396 478 420" stroke="var(--sci-nadph)" stroke-width="2" fill="none"/><polygon points="480,415 483,426 472,421" fill="var(--sci-nadph)"/>

    <!-- Stage 4: End of Meiosis II (4 Genetically Unique Haploid Gametes) -->
    <g>
      <circle cx="516" cy="274" r="24" fill="var(--lab-surface)" stroke="var(--sci-nadph)" stroke-width="1.8"/>
      ${sciChromosome(516, 274, { h: 28, color: P, replicated: false })}
      <text x="550" y="278" font-size="11.5" font-weight="800" fill="var(--ink)">配子 1：纯母源 (n)</text>

      <circle cx="516" cy="326" r="24" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.8"/>
      ${sciChromosome(516, 326, { h: 28, color: P, crossColor: T, replicated: false })}
      <text x="550" y="330" font-size="11.5" font-weight="800" fill="var(--sci-phos)">配子 2：重组型 ★ (n)</text>

      <circle cx="516" cy="374" r="24" fill="var(--lab-surface)" stroke="var(--sci-phos)" stroke-width="1.8"/>
      ${sciChromosome(516, 374, { h: 28, color: T, crossColor: P, replicated: false })}
      <text x="550" y="378" font-size="11.5" font-weight="800" fill="var(--sci-phos)">配子 3：重组型 ★ (n)</text>

      <circle cx="516" cy="426" r="24" fill="var(--lab-surface)" stroke="var(--sci-nadph)" stroke-width="1.8"/>
      ${sciChromosome(516, 426, { h: 28, color: T, replicated: false })}
      <text x="550" y="430" font-size="11.5" font-weight="800" fill="var(--ink)">配子 4：纯父源 (n)</text>
    </g>
    ${sciMask("mei-m2", 472, 454, 212, 24, `<text x="578" y="470" text-anchor="middle" font-size="11" font-weight="800" fill="var(--sci-nadph)">减数 II（不复制）→ 分姐妹得 4 个 n</text>`, "? 减数 II 分开谁")}

    <!-- Bottom Strip: Mock Exam SAQ #2 Verbatim -->
    <rect x="24" y="498" width="672" height="84" rx="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="40" y="522" font-size="13" font-weight="800" fill="var(--accent)">期末模拟卷 SAQ #2 必背三件「减数分裂独有事件」（全部发生在减数 I！）：</text>
    <text x="40" y="546" font-size="12.5" font-weight="700" fill="var(--ink)">1. Crossing over in prophase I   ·   2. Homologous pairs align at metaphase I</text>
    <text x="40" y="568" font-size="12.5" font-weight="700" fill="var(--ink)">3. Homologous chromosomes separate during anaphase I</text>
  </svg>`;
}

/* ── 21. Ch15 减数 I vs 减数 II 不分离结局 + 染色体四大结构畸变（720×504） ── */
function svgNondisjunctionMap() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="504" viewBox="0 0 720 504" role="img" aria-label="减数I与减数II不分离配子对比及染色体缺失重复倒位易位结构图">
    <!-- Top Panel: Nondisjunction MI vs MII -->
    <rect x="10" y="10" width="700" height="240" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">不分离异常（Nondisjunction）：减数 I 出错全军覆没 vs 减数 II 剩一半正常</text>

    <!-- Left: Meiosis I Error -->
    <rect x="24" y="54" width="328" height="180" rx="11" fill="var(--primary-bg)" stroke="var(--primary)"/>
    <text x="40" y="80" font-size="14" font-weight="800" fill="var(--primary-ink)">1. 减数 I 不分离（同源未分开）</text>
    <text x="40" y="106" font-size="12.5" fill="var(--ink)">两条同源染色体一起拽进同一个子细胞</text>
    <text x="40" y="132" font-size="12.5" fill="var(--ink2)">减数 II 再正常分开姐妹染色单体 →</text>
    <g text-anchor="middle" font-size="12.5" font-weight="800">
      <rect x="40" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--primary)"/><text x="72" y="171" fill="var(--primary-ink)">n + 1</text>
      <rect x="114" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--primary)"/><text x="146" y="171" fill="var(--primary-ink)">n + 1</text>
      <rect x="188" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--primary)"/><text x="220" y="171" fill="var(--primary-ink)">n - 1</text>
      <rect x="262" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--primary)"/><text x="294" y="171" fill="var(--primary-ink)">n - 1</text>
    </g>
    <text x="40" y="216" font-size="12.5" font-weight="800" fill="var(--primary-ink)">结局：4 个配子 100% 异常（0 个正常配子！）</text>

    <!-- Right: Meiosis II Error -->
    <rect x="368" y="54" width="328" height="180" rx="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
    <text x="384" y="80" font-size="14" font-weight="800" fill="var(--accent)">2. 减数 II 不分离（姐妹未分开）</text>
    <text x="384" y="106" font-size="12.5" fill="var(--ink)">减数 I 正常；仅其中一个子胞在减数 II 卡住</text>
    <text x="384" y="132" font-size="12.5" fill="var(--ink2)">另一半正常分裂产出 2 个完好配子 →</text>
    <g text-anchor="middle" font-size="12.5" font-weight="800">
      <rect x="384" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--primary)"/><text x="416" y="171" fill="var(--primary-ink)">n + 1</text>
      <rect x="458" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--primary)"/><text x="490" y="171" fill="var(--primary-ink)">n - 1</text>
      <rect x="532" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--accent)"/><text x="564" y="171" fill="var(--accent)">正常 n</text>
      <rect x="606" y="148" width="64" height="36" rx="8" fill="var(--lab-surface)" stroke="var(--accent)"/><text x="638" y="171" fill="var(--accent)">正常 n</text>
    </g>
    <text x="384" y="216" font-size="12.5" font-weight="800" fill="var(--accent)">结局：2 正常 + 1 (n+1) + 1 (n-1)</text>

    <!-- Bottom Panel: 4 Structural Alterations (2x2) -->
    <rect x="10" y="264" width="700" height="230" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="292" font-size="15.5" font-weight="800" fill="var(--accent)">染色体四大结构畸变（原序列：A B C D E F G）</text>

    <g font-size="12.5">
      <rect x="24" y="308" width="328" height="82" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="40" y="334" font-size="13.5" font-weight="800" fill="var(--primary-ink)">1. 缺失 Deletion：A B C E F G</text>
      <text x="40" y="358" fill="var(--ink)">丢失片段 D → 基因剂量严重不足</text>
      <text x="40" y="378" font-size="11.5" fill="var(--ink2)">例：猫叫综合征（5 号染色体短臂缺失）</text>

      <rect x="368" y="308" width="328" height="82" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="384" y="334" font-size="13.5" font-weight="800" fill="var(--accent)">2. 重复 Duplication：A B C B C D E F</text>
      <text x="384" y="358" fill="var(--ink)">同一片段多出拷贝（常因不等交换产生）</text>
      <text x="384" y="378" font-size="11.5" fill="var(--ink2)">破坏基因表达剂量平衡</text>

      <rect x="24" y="400" width="328" height="82" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <text x="40" y="426" font-size="13.5" font-weight="800" fill="var(--ink)">3. 倒位 Inversion：A D C B E F G</text>
      <text x="40" y="450" fill="var(--ink)">断裂片段翻转 180° 接回，基因总数常不变</text>
      <text x="40" y="470" font-size="11.5" fill="var(--ink2)">若断点刚好劈中基因则致病</text>

      <rect x="368" y="400" width="328" height="82" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <text x="384" y="426" font-size="13.5" font-weight="800" fill="var(--primary-ink)">4. 易位 Translocation（非同源互换！）</text>
      <text x="384" y="450" fill="var(--ink)">两条非同源染色体彼此交换片段</text>
      <text x="384" y="470" font-size="11.5" fill="var(--ink2)">例：费城染色体（9/22 易位致白血病 CML）</text>
    </g>
  </svg>`;
}

/* ── 22. Lab 3 四档物镜安全护栏 + 大蒜根尖 PMAT 视野识别（720×496） ── */
function svgMicroscopyPmat() {
  return `<svg class="bv-svg" style="--bv-w:720" data-bv-w="720" data-bv-h="496" viewBox="0 0 720 496" role="img" aria-label="复式光学显微镜四档物镜工作距离与粗细准焦护栏及大蒜根尖有丝分裂PMAT识别图">
    <!-- Top Panel: 4 Objectives -->
    <rect x="10" y="10" width="700" height="226" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="38" font-size="15.5" font-weight="800" fill="var(--accent)">四档物镜色环、工作距离（WD）与粗/细准焦安全铁规（目镜 10×）</text>

    <g text-anchor="middle" font-size="12.5">
      <rect x="24" y="56" width="156" height="162" rx="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <rect x="52" y="68" width="100" height="10" rx="5" fill="#C94A38"/>
      <text x="102" y="102" font-size="14" font-weight="800" fill="var(--ink)">4× 扫描镜</text>
      <text x="102" y="124" font-weight="800" fill="var(--accent)">总放大 40×</text>
      <text x="102" y="148" fill="var(--ink2)">红环 · WD 25 mm</text>
      <text x="102" y="172" font-weight="800" fill="var(--accent)">✓ 粗 + 细准焦</text>
      <text x="102" y="198" font-size="11.5" fill="var(--ink2)">起步寻像 &amp; 归位镜</text>

      <rect x="196" y="56" width="156" height="162" rx="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <rect x="224" y="68" width="100" height="10" rx="5" fill="#D99B26"/>
      <text x="274" y="102" font-size="14" font-weight="800" fill="var(--ink)">10× 低倍镜</text>
      <text x="274" y="124" font-weight="800" fill="var(--accent)">总放大 100×</text>
      <text x="274" y="148" fill="var(--ink2)">黄环 · WD 6.7 mm</text>
      <text x="274" y="172" font-weight="800" fill="var(--accent)">✓ 粗 + 细准焦</text>
      <text x="274" y="198" font-size="11.5" fill="var(--ink2)">定位根尖分生区</text>

      <rect x="368" y="56" width="156" height="162" rx="11" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <rect x="396" y="68" width="100" height="10" rx="5" fill="#2B6CB0"/>
      <text x="446" y="102" font-size="14" font-weight="800" fill="var(--ink)">40× 高倍干镜</text>
      <text x="446" y="124" font-weight="800" fill="var(--primary-ink)">总放大 400×</text>
      <text x="446" y="148" fill="var(--ink2)">蓝环 · WD 0.6 mm</text>
      <text x="446" y="172" font-weight="800" fill="var(--primary-ink)">严禁粗准焦！</text>
      <text x="446" y="198" font-size="11.5" fill="var(--ink2)">只用细准焦看 PMAT</text>

      <rect x="540" y="56" width="156" height="162" rx="11" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <rect x="568" y="68" width="100" height="10" rx="5" fill="var(--lab-surface)" stroke="var(--ink)"/>
      <text x="618" y="102" font-size="14" font-weight="800" fill="var(--ink)">100× 油镜</text>
      <text x="618" y="124" font-weight="800" fill="var(--primary-ink)">总放大 1000×</text>
      <text x="618" y="148" fill="var(--ink2)">白环 · WD 0.14 mm</text>
      <text x="618" y="172" font-weight="800" fill="var(--primary-ink)">仅细准焦 + 香柏油</text>
      <text x="618" y="198" font-size="11.5" fill="var(--ink2)">极易压碎玻片镜头</text>
    </g>

    <!-- Bottom Panel: Garlic Root Tip PMAT Visual ID -->
    <rect x="10" y="250" width="700" height="236" rx="14" fill="var(--lab-surface)" stroke="var(--lab-border-soft)" stroke-width="1.5"/>
    <text x="26" y="278" font-size="15.5" font-weight="800" fill="var(--accent)">大蒜根尖（0.8% 龙胆紫染色）镜下有丝分裂 5 态速辨</text>

    <g text-anchor="middle" font-size="12">
      <!-- Interphase -->
      <rect x="24" y="296" width="124" height="172" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="48" y="312" width="76" height="72" rx="6" fill="var(--lab-surface)" stroke="var(--ink2)" stroke-width="1.8"/>
      <circle cx="86" cy="348" r="20" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6"/>
      <circle cx="86" cy="348" r="5" fill="var(--accent)"/>
      <text x="86" y="408" font-size="12" font-weight="800" fill="var(--ink)">间期 Interphase</text>
      <text x="86" y="430" fill="var(--ink2)">核膜完整·核仁可见</text>
      <text x="86" y="450" fill="var(--ink2)">无明显染色体丝</text>

      <!-- Prophase -->
      <rect x="160" y="296" width="124" height="172" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="184" y="312" width="76" height="72" rx="6" fill="var(--lab-surface)" stroke="var(--ink2)" stroke-width="1.8"/>
      <path d="M206,336 q8,-8 14,2 t16,-2 M208,354 q10,8 16,-4 t14,6 M212,366 q12,-6 22,2" fill="none" stroke="var(--accent)" stroke-width="2.6"/>
      <text x="222" y="408" font-size="13" font-weight="800" fill="var(--accent)">前期 Prophase</text>
      <text x="222" y="430" fill="var(--ink2)">染色质凝缩成条</text>
      <text x="222" y="450" fill="var(--ink2)">团块变粗但仍凌乱</text>

      <!-- Metaphase -->
      <rect x="296" y="296" width="124" height="172" rx="10" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <rect x="320" y="312" width="76" height="72" rx="6" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="1.8"/>
      <line x1="334" y1="348" x2="382" y2="348" stroke="var(--accent)" stroke-width="6" stroke-dasharray="6 4"/>
      <text x="358" y="408" font-size="13" font-weight="800" fill="var(--accent)">中期 Metaphase</text>
      <text x="358" y="430" fill="var(--ink)">全部排齐正中央</text>
      <text x="358" y="450" fill="var(--ink2)">赤道板一字长蛇</text>

      <!-- Anaphase -->
      <rect x="432" y="296" width="124" height="172" rx="10" fill="var(--primary-bg)" stroke="var(--primary)"/>
      <rect x="456" y="312" width="76" height="72" rx="6" fill="var(--lab-surface)" stroke="var(--primary)" stroke-width="1.8"/>
      <path d="M474,334 l8,-8 l8,8 M494,334 l8,-8 l8,8 M474,362 l8,8 l8,-8 M494,362 l8,8 l8,-8" fill="none" stroke="var(--primary)" stroke-width="2.4"/>
      <text x="494" y="408" font-size="13" font-weight="800" fill="var(--primary-ink)">后期 Anaphase</text>
      <text x="494" y="430" fill="var(--ink)">姐妹拆开奔向两极</text>
      <text x="494" y="450" fill="var(--ink2)">呈两排 V 字拉拽</text>

      <!-- Telophase -->
      <rect x="568" y="296" width="128" height="172" rx="10" fill="var(--lab-surface-2)" stroke="var(--lab-border-soft)"/>
      <rect x="594" y="312" width="76" height="72" rx="6" fill="var(--lab-surface)" stroke="var(--ink2)" stroke-width="1.8"/>
      <circle cx="632" cy="330" r="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <circle cx="632" cy="366" r="11" fill="var(--accent-soft)" stroke="var(--accent)"/>
      <line x1="600" y1="348" x2="664" y2="348" stroke="var(--primary)" stroke-width="2" stroke-dasharray="4 2"/>
      <text x="632" y="408" font-size="13" font-weight="800" fill="var(--ink)">末期 Telophase</text>
      <text x="632" y="430" fill="var(--ink2)">两极重新围成双核</text>
      <text x="632" y="450" fill="var(--primary-ink)">植物中央现细胞板</text>
    </g>
  </svg>`;
}

const SVG_PRESETS = {
  "bio-org-feedback": svgOrgFeedback,
  "bio-carb-lipid": svgCarbLipid,
  "bio-protein-dna": svgProteinDna,
  "bio-tonicity-pump": svgTonicityPump,
  "bio-receptors": svgReceptors,
  "bio-signaling-modes": svgSignalingModes,
  "bio-phospho-amp": svgPhosphoAmp,
  "bio-insulin-apoptosis": svgInsulinApoptosis,
  "bio-pipette-stops": svgPipetteStops,
  "bio-cytoskeleton-junctions": svgCytoskeletonJunctions,
  "bio-cotransport-bulk": svgCotransportBulk,
  "bio-specificity-scaffold": svgSpecificityScaffold,
  "bio-respiration-map": svgRespirationMap,
  "bio-mito-chemiosmosis": svgMitoChemiosmosis,
  "bio-fermentation-fuel": svgFermentationFuel,
  "bio-chloroplast-light-calvin": svgChloroplastLightCalvin,
  "bio-c3-c4-cam": svgC3C4Cam,
  "bio-cell-cycle-2n2c": svgCellCycle2n2c,
  "bio-spectrophotometry": svgSpectrophotometry,
  "bio-meiosis-vs-mitosis": svgMeiosisVsMitosis,
  "bio-nondisjunction-map": svgNondisjunctionMap,
  "bio-microscopy-pmat": svgMicroscopyPmat,
  ...W2_SVG_PRESETS,
};

export const VALID_BIO_VISUAL_PRESETS = new Set([
  ...Object.keys(SVG_PRESETS),
  "bio-cell-cutaway",
  "bio-plate",
]);

export function renderBioVisualBlock(b, { rich, hrich }) {
  const inlineFmt = hrich || rich;
  const preset = b.preset || "";
  const titlePlain = String(b.title || "核心结构与机制示意图");

  let stageHtml = "";
  let hasSciMasks = false;
  if (preset === "bio-cell-cutaway" || preset === "bio-plate") {
    const isCellDefault = preset === "bio-cell-cutaway";
    const isCutout = b.cutout === true;
    const isDarkInvert = !isCutout && b.darkInvert === true;
    const isScenePlate = !isCutout && !isDarkInvert && b.scenePlate === true;
    const src = b.image || (isCellDefault ? "../../assets/cell-cutaway.webp" : "");
    const items = Array.isArray(b.callouts) && b.callouts.length
      ? b.callouts
      : isCellDefault
        ? [
            { x: 26.5, y: 44.0, lx: 15, ly: 8.5, short: "细胞核 Nucleus", shortSub: "双层核膜 · 核仁产 rRNA", tag: "共用 · 遗传总部", name: "细胞核 Nucleus & 核仁 Nucleolus", desc: "双层核膜包裹染色质 DNA；核仁无膜包裹，负责合成 rRNA 与组装核糖体亚基。" },
            { x: 35.5, y: 62.5, lx: 46, ly: 91.5, short: "内质网 ER & 高尔基体", shortSub: "分泌蛋白合成与分选快递线", tag: "共用 · 快递线", name: "粗/光面内质网 ER & 高尔基体 Golgi", desc: "Rough ER 附着核糖体合成并修饰分泌蛋白；Smooth ER 合成脂质/解毒/储 Ca2+；Golgi 顺面收货、反面分选打包。" },
            { x: 31.0, y: 26.5, lx: 46, ly: 8.5, short: "线粒体 Mitochondrion", shortSub: "双层膜 · 细胞呼吸产 ATP", tag: "共用 · 动力站", name: "线粒体 Mitochondrion（双层膜）", desc: "几乎所有真核细胞（包括植物！）都有；内膜折叠成嵴（cristae），含环状 DNA 与核糖体，负责细胞呼吸产 ATP。" },
            { x: 16.5, y: 56.0, lx: 15, ly: 91.5, short: "溶酶体 & 中心体", shortSub: "动物特色 · 酸性消化/纺锤体", tag: "动物特色", name: "溶酶体 Lysosome & 中心体 Centrosome", desc: "溶酶体含酸性水解酶执行吞噬消化与自噬回收；中心体含成对中心粒（centrioles）组织微管纺锤体。" },
            { x: 83.0, y: 76.0, lx: 84, ly: 91.5, short: "细胞壁 & 胞间连丝", shortSub: "植物特色 · 防胀破/胞质互通", tag: "植物特色", name: "细胞壁 Cell Wall & 胞间连丝 Plasmodesmata", desc: "纤维素细胞壁防胀破、撑起形态；胞间连丝穿透细胞壁连通相邻植物细胞胞质。" },
            { x: 76.5, y: 27.5, lx: 84, ly: 8.5, short: "叶绿体 & 中央液泡", shortSub: "植物特色 · 光合作用/膨压", tag: "植物特色", name: "叶绿体 Chloroplast & 中央液泡 Central Vacuole", desc: "叶绿体含类囊体（thylakoids/grana）做光合作用；成熟中央液泡占体积可达 90%，靠膨压驱动生长。" },
          ]
        : [];
    const hasPins = items.some((it) => typeof it.x === "number" && typeof it.y === "number");
    const hasLabels = items.some((it) => typeof it.lx === "number" && typeof it.ly === "number");
    const initMode = hasLabels ? "labels" : hasPins ? "pins" : "off";
    const leftHd = b.imgLeft || (isCellDefault ? "← 动物细胞 Animal Cell（无壁 · 溶酶体 · 中心体）" : "点击图上标签、编号圆点或下方卡片双向核对结构");
    const rightHd = b.imgRight || (isCellDefault ? "植物细胞 Plant Cell（细胞壁 · 叶绿体 · 中央液泡）→" : "");
    const encoded = items.map((it, idx) => ({
      num: idx + 1,
      hasPin: typeof it.x === "number" && typeof it.y === "number",
      tag: esc(it.tag || ""),
      name: inlineFmt(it.name || ""),
      desc: rich(it.desc || ""),
    }));
    const pinsHtml = hasPins
      ? items
          .map((it, idx) =>
            typeof it.x === "number" && typeof it.y === "number"
              ? `<button type="button" class="bv-pin${idx === 0 ? " is-on" : ""}" style="left:${it.x}%;top:${it.y}%" data-bv-pin="${idx}" aria-label="标注 ${idx + 1}：${esc(it.name || "")}">${idx + 1}</button>`
              : ""
          )
          .join("")
      : "";
    const overlaySvgHtml = hasLabels ? renderPlateOverlaySvg(items, { cutout: isCutout }) : "";
    const modeCtrlHtml = hasLabels
      ? `<div class="bv-mode-seg" data-slide-group data-slide-clip role="group" aria-label="图上标注显示模式">
          <button type="button" class="bv-mode-btn is-on" data-bv-set-mode="labels">直读标注</button>
          <button type="button" class="bv-mode-btn" data-bv-set-mode="pins">仅编号</button>
          <button type="button" class="bv-mode-btn" data-bv-set-mode="off">纯净图</button>
        </div>`
      : hasPins
        ? `<button type="button" class="bv-pin-toggle" data-bv-toggle-pins aria-pressed="false">隐藏标注</button>`
        : "";
    stageHtml = `
      <div class="bv-img-box${isCutout ? " is-cutout" : isDarkInvert ? " is-dark-invert" : isScenePlate ? " is-scene-plate" : ""}" data-bv-imgbox data-bv-mode="${initMode}" data-bv-has-labels="${hasLabels ? "1" : "0"}">
        <div class="bv-img-hd">
          <div class="bv-img-hd-notes">
            <span>${esc(leftHd)}</span>
            ${rightHd ? `<span>${esc(rightHd)}</span>` : ""}
          </div>
          ${modeCtrlHtml}
        </div>
        <div class="bv-img-stage${hasPins ? " is-pinned" : ""}">
          <img src="${esc(src)}" alt="${esc(titlePlain)}" loading="lazy">
          ${overlaySvgHtml}
          ${pinsHtml}
        </div>
      </div>
      ${encoded.length ? `<div class="bv-legend-grid" role="group" aria-label="点击结构标签查看双语机制">
        ${encoded
          .map(
            (it, idx) => `<button type="button" class="bv-tag-btn${idx === 0 ? " is-on" : ""}" data-bv-idx="${idx}" data-press>
              <span class="bv-tag-top">${hasPins ? `<span class="bv-tag-num">${it.num}</span>` : ""}<small>${it.tag}</small></span>
              <b>${it.name}</b>
            </button>`
          )
          .join("")}
      </div>
      <div class="bv-tag-detail" data-bv-detail aria-live="polite"><strong>${hasPins ? `${encoded[0].num}. ` : ""}${encoded[0].name}：</strong>${encoded[0].desc}</div>
      <script type="application/json" data-bv-data>${JSON.stringify(encoded).replace(/</g, "\\u003c")}</script>` : ""}
    `;
  } else if (SVG_PRESETS[preset]) {
    stageHtml = SVG_PRESETS[preset]();
    hasSciMasks = stageHtml.includes("data-sci-mask=");
  }

  return `<section class="bv-card" data-bv-root data-bv-title="${esc(titlePlain)}">
    <div class="bv-head">
      <div class="bv-head-main">
        <h3>${inlineFmt(titlePlain)}</h3>
        <div class="on-sub-tag">${esc(b.label || "双语科学图解")}</div>
      </div>
      <div class="bv-head-acts">
        ${hasSciMasks ? `<button type="button" class="bv-mask-btn" data-bv-mask-toggle data-press aria-pressed="false" aria-label="遮住图中关键分子与数值进行主动回忆自测">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
          <span>遮名自测</span>
        </button>` : ""}
        <button type="button" class="bv-zoom-btn" data-bv-zoom data-press aria-label="全屏放大查看图解">
          <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
          <span>放大</span>
        </button>
      </div>
    </div>
    ${b.hint ? `<p class="bv-sub">${rich(b.hint)}</p>` : ""}
    <div class="bv-stage" data-bv-stage>${stageHtml}</div>
    ${b.caption ? `<p class="bv-cap">${rich(b.caption)}</p>` : ""}
  </section>`;
}

export const BIO_VISUALS_JS = `
(function(){
  ${cloneFigure.toString()}
  function wireSciMasks(container){
    container.querySelectorAll("[data-sci-mask]").forEach(function(g){
      function toggleReveal(){
        if(!container.classList.contains("is-sci-masked")) return;
        g.classList.toggle("is-revealed");
      }
      g.addEventListener("click", toggleReveal);
      g.addEventListener("keydown", function(e){
        if(e.key === "Enter" || e.key === " "){ e.preventDefault(); toggleReveal(); }
      });
    });
  }

  function setImgBoxMode(box, mode, instant){
    box.setAttribute("data-bv-mode", mode);
    box.classList.toggle("is-pins-off", mode === "off");
    var activeBtn = null;
    box.querySelectorAll("[data-bv-set-mode]").forEach(function(b){
      var on = b.getAttribute("data-bv-set-mode") === mode;
      b.classList.toggle("is-on", on);
      if(on) activeBtn = b;
    });
    if(activeBtn && window.__labSyncSlider) window.__labSyncSlider(activeBtn, instant);
  }

  var isNarrow = window.matchMedia && window.matchMedia("(max-width: 680px)").matches;

  document.querySelectorAll("[data-bv-root]").forEach(function(root){
    var stage = root.querySelector("[data-bv-stage]");
    var dataEl = root.querySelector("[data-bv-data]");
    var detail = root.querySelector("[data-bv-detail]");
    var items = [];
    if(dataEl){ try { items = JSON.parse(dataEl.textContent || "[]"); } catch(e) {} }
    var btns = Array.prototype.slice.call(root.querySelectorAll("[data-bv-idx]"));
    var pins = Array.prototype.slice.call(root.querySelectorAll("[data-bv-pin]"));
    var lbls = Array.prototype.slice.call(root.querySelectorAll("[data-bv-lbl]"));
    var activeIdx = 0;

    function selectIdx(idx){
      var it = items[idx];
      if(!it) return;
      activeIdx = idx;
      btns.forEach(function(b){ b.classList.toggle("is-on", Number(b.getAttribute("data-bv-idx")) === idx); });
      pins.forEach(function(p){ p.classList.toggle("is-on", Number(p.getAttribute("data-bv-pin")) === idx); });
      lbls.forEach(function(l){ l.classList.toggle("is-on", Number(l.getAttribute("data-bv-lbl")) === idx); });
      if(detail){
        var nextHtml = "<strong>" + (pins.length ? (it.num + ". ") : "") + it.name + "：</strong>" + it.desc;
        if(window.__labSwap){
          window.__labSwap(detail, function(){ detail.innerHTML = nextHtml; }, { height: true });
        }else{
          detail.innerHTML = nextHtml;
        }
      }
    }
    btns.forEach(function(btn){
      btn.addEventListener("click", function(){ selectIdx(Number(btn.getAttribute("data-bv-idx"))); });
    });
    pins.forEach(function(pin){
      pin.addEventListener("click", function(){ selectIdx(Number(pin.getAttribute("data-bv-pin"))); });
    });
    lbls.forEach(function(lbl){
      lbl.addEventListener("click", function(){ selectIdx(Number(lbl.getAttribute("data-bv-lbl"))); });
      lbl.addEventListener("keydown", function(e){
        if(e.key === "Enter" || e.key === " "){ e.preventDefault(); selectIdx(Number(lbl.getAttribute("data-bv-lbl"))); }
      });
    });

    var imgBox = root.querySelector("[data-bv-imgbox]");
    if(imgBox){
      var hasLabels = imgBox.getAttribute("data-bv-has-labels") === "1";
      if(hasLabels && isNarrow){
        setImgBoxMode(imgBox, "pins", true);
      }
      imgBox.querySelectorAll("[data-bv-set-mode]").forEach(function(btn){
        btn.addEventListener("click", function(){
          setImgBoxMode(imgBox, btn.getAttribute("data-bv-set-mode"));
        });
      });
      var toggle = imgBox.querySelector("[data-bv-toggle-pins]");
      if(toggle){
        toggle.addEventListener("click", function(){
          var off = imgBox.classList.toggle("is-pins-off");
          imgBox.setAttribute("data-bv-mode", off ? "off" : "pins");
          toggle.classList.toggle("is-off", off);
          toggle.setAttribute("aria-pressed", off ? "true" : "false");
          toggle.textContent = off ? "显示标注" : "隐藏标注";
        });
      }
    }

    var maskBtn = root.querySelector("[data-bv-mask-toggle]");
    if(maskBtn && stage){
      wireSciMasks(stage);
      maskBtn.addEventListener("click", function(){
        var on = stage.classList.toggle("is-sci-masked");
        stage.querySelectorAll(".sci-mask.is-revealed").forEach(function(el){ el.classList.remove("is-revealed"); });
        maskBtn.classList.toggle("is-on", on);
        maskBtn.setAttribute("aria-pressed", on ? "true" : "false");
        var span = maskBtn.querySelector("span");
        if(span) span.textContent = on ? "全部显示" : "遮名自测";
      });
    }

    var zoomBtn = root.querySelector("[data-bv-zoom]");
    if(zoomBtn){
      zoomBtn.addEventListener("click", function(){
        var srcSvg = root.querySelector(".bv-stage .bv-svg");
        var srcImgBox = root.querySelector("[data-bv-imgbox]");
        if(!srcSvg && !srcImgBox) return;

        var title = root.getAttribute("data-bv-title") || "双语科学图解";
        var natW = srcSvg ? Number(srcSvg.getAttribute("data-bv-w") || 720) : 960;
        var natH = srcSvg ? Number(srcSvg.getAttribute("data-bv-h") || 480) : 540;

        var modal = document.createElement("div");
        modal.className = "bv-modal";
        modal.setAttribute("role", "dialog");
        modal.setAttribute("aria-modal", "true");
        modal.setAttribute("aria-label", title);
        modal.innerHTML =
          '<div class="bv-modal-panel">' +
            '<div class="bv-modal-bar">' +
              '<div class="bv-modal-title"></div>' +
              '<div class="bv-modal-ctrls">' +
                '<button type="button" class="bv-modal-btn" data-bvm-out aria-label="缩小">−</button>' +
                '<span class="bv-modal-pct" data-bvm-pct>100%</span>' +
                '<button type="button" class="bv-modal-btn" data-bvm-in aria-label="放大">+</button>' +
                '<button type="button" class="bv-modal-btn" data-bvm-fit>适应</button>' +
                '<button type="button" class="ui-close-btn" data-bvm-close aria-label="关闭图解弹窗"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button>' +
              '</div>' +
            '</div>' +
            '<div class="bv-modal-hud" data-bvm-hud></div>' +
            '<div class="bv-modal-view pz-stage" data-bvm-view><div class="pz-world bv-modal-target" data-bvm-target></div></div>' +
            '<div class="bv-modal-foot" data-bvm-foot></div>' +
          '</div>';
        modal.querySelector(".bv-modal-title").textContent = title;

        var hud = modal.querySelector("[data-bvm-hud]");
        var target = modal.querySelector("[data-bvm-target]");
        var view = modal.querySelector("[data-bvm-view]");
        var foot = modal.querySelector("[data-bvm-foot]");
        var pctEl = modal.querySelector("[data-bvm-pct]");

        var plateImg = null;
        if(srcSvg){
          target.appendChild(cloneFigure(srcSvg));
          if(stage && stage.classList.contains("is-sci-masked")){
            target.classList.add("is-sci-masked");
          }
          wireSciMasks(target);
          foot.innerHTML = '<span class="bv-modal-hint">拖拽自由平移 · 滚轮/双指缩放 · 双击切换适应 · 按 Esc 退出</span>';
        }else if(srcImgBox){
          var srcStage = srcImgBox.querySelector(".bv-img-stage");
          var srcImg = srcImgBox.querySelector(".bv-img-stage img");
          if(srcImg && srcImg.naturalWidth > 0 && srcImg.naturalHeight > 0){
            natW = 960;
            natH = Math.round(960 * srcImg.naturalHeight / srcImg.naturalWidth);
          }
          var hasLabels = srcImgBox.getAttribute("data-bv-has-labels") === "1";
          var initPlateMode = hasLabels ? "labels" : (srcImgBox.getAttribute("data-bv-mode") || "pins");

          /* HUD 控制条与缩放画布解耦：缩放/拖拽不再放大或丢掉「直读标注/仅编号/纯净图」 */
          var srcHd = srcImgBox.querySelector(".bv-img-hd");
          if(srcHd){
            var notes = srcHd.querySelector(".bv-img-hd-notes");
            if(notes){
              var nClone = notes.cloneNode(true);
              nClone.className = "bv-modal-hud-notes";
              hud.appendChild(nClone);
            }
            var seg = srcHd.querySelector(".bv-mode-seg");
            var pinTog = srcHd.querySelector(".bv-pin-toggle");
            if(seg){
              var segClone = seg.cloneNode(true);
              segClone.querySelectorAll(".lab-slider-thumb").forEach(function(th){ th.remove(); });
              segClone.classList.remove("has-thumb");
              segClone._sliderInstalled = false;
              segClone.__syncSlider = null;
              hud.appendChild(segClone);
            }else if(pinTog){
              hud.appendChild(pinTog.cloneNode(true));
            }
          }

          var plateBox = document.createElement("div");
          plateBox.className = "bv-img-box is-modal-plate" + (srcImgBox.classList.contains("is-cutout") ? " is-cutout" : srcImgBox.classList.contains("is-dark-invert") ? " is-dark-invert" : srcImgBox.classList.contains("is-scene-plate") ? " is-scene-plate" : "");
          plateBox.setAttribute("data-bv-imgbox", "");
          plateBox.setAttribute("data-bv-mode", initPlateMode);
          plateBox.setAttribute("data-bv-has-labels", hasLabels ? "1" : "0");
          if(initPlateMode === "off") plateBox.classList.add("is-pins-off");
          if(srcStage){
            var stageClone = cloneFigure(srcStage);
            plateBox.appendChild(stageClone);
            plateImg = stageClone.querySelector("img");
          }
          target.appendChild(plateBox);

          var mPins = Array.prototype.slice.call(plateBox.querySelectorAll("[data-bv-pin]"));
          var mLbls = Array.prototype.slice.call(plateBox.querySelectorAll("[data-bv-lbl]"));
          function syncModalDetail(idx, animate){
            var it = items[idx];
            if(!it) return;
            mPins.forEach(function(p){ p.classList.toggle("is-on", Number(p.getAttribute("data-bv-pin")) === idx); });
            mLbls.forEach(function(l){ l.classList.toggle("is-on", Number(l.getAttribute("data-bv-lbl")) === idx); });
            var nextFoot = "<strong>" + (mPins.length ? (it.num + ". ") : "") + it.name + "：</strong>" + it.desc;
            if(animate && window.__labSwap){
              window.__labSwap(foot, function(){ foot.innerHTML = nextFoot; }, { height: true, dy: 0 });
            }else{
              foot.innerHTML = nextFoot;
            }
            selectIdx(idx);
          }
          mPins.forEach(function(p){
            p.addEventListener("click", function(){ syncModalDetail(Number(p.getAttribute("data-bv-pin")), true); });
          });
          mLbls.forEach(function(l){
            l.addEventListener("click", function(){ syncModalDetail(Number(l.getAttribute("data-bv-lbl")), true); });
          });
          function syncHudMode(mode, instant){
            plateBox.setAttribute("data-bv-mode", mode);
            plateBox.classList.toggle("is-pins-off", mode === "off");
            var activeBtn = null;
            hud.querySelectorAll("[data-bv-set-mode]").forEach(function(b){
              var on = b.getAttribute("data-bv-set-mode") === mode;
              b.classList.toggle("is-on", on);
              if(on) activeBtn = b;
            });
            if(activeBtn && window.__labSyncSlider) window.__labSyncSlider(activeBtn, instant);
          }
          hud.querySelectorAll("[data-bv-set-mode]").forEach(function(btn){
            btn.addEventListener("click", function(){
              syncHudMode(btn.getAttribute("data-bv-set-mode"), false);
            });
          });
          var mToggle = hud.querySelector("[data-bv-toggle-pins]");
          if(mToggle){
            mToggle.addEventListener("click", function(){
              var off = plateBox.classList.toggle("is-pins-off");
              plateBox.setAttribute("data-bv-mode", off ? "off" : "pins");
              mToggle.classList.toggle("is-off", off);
              mToggle.setAttribute("aria-pressed", off ? "true" : "false");
              mToggle.textContent = off ? "显示标注" : "隐藏标注";
            });
          }
          if(items.length) syncModalDetail(activeIdx);
          else foot.innerHTML = '<span class="bv-modal-hint">拖拽自由平移 · 滚轮/双指缩放 · 双击切换适应</span>';
        }

        document.body.appendChild(modal);
        document.documentElement.classList.add("bv-modal-lock");

        var pz = window.__labPanZoom ? window.__labPanZoom(view, target, {
          natW: natW,
          natH: natH,
          pad: window.innerWidth <= 680 ? 12 : 24,
          minScale: 0.45,
          maxScale: 3.0,
          maxFitScale: 1.45,
          onChange: function(s){ pctEl.textContent = Math.round(s * 100) + "%"; }
        }) : null;

        if(plateImg && pz && (!plateImg.complete || !plateImg.naturalWidth)){
          plateImg.addEventListener("load", function(){
            if(pz && plateImg.naturalWidth > 0 && plateImg.naturalHeight > 0){
              pz.setNaturalSize(960, Math.round(960 * plateImg.naturalHeight / plateImg.naturalWidth), true);
            }
          }, { once: true });
        }

        if(hud.children.length){
          if(window.__labInitSliders) window.__labInitSliders(hud);
          var initBtn = hud.querySelector('[data-bv-set-mode="' + (target.querySelector("[data-bv-imgbox]") ? target.querySelector("[data-bv-imgbox]").getAttribute("data-bv-mode") : "labels") + '"]');
          if(initBtn){
            hud.querySelectorAll("[data-bv-set-mode]").forEach(function(b){ b.classList.toggle("is-on", b === initBtn); });
            if(window.__labSyncSlider) window.__labSyncSlider(initBtn, true);
          }
        }

        requestAnimationFrame(function(){
          modal.classList.add("is-open");
        });

        modal.querySelector("[data-bvm-in]").addEventListener("click", function(){ if(pz) pz.zoomBy(1.22, true); });
        modal.querySelector("[data-bvm-out]").addEventListener("click", function(){ if(pz) pz.zoomBy(1 / 1.22, true); });
        modal.querySelector("[data-bvm-fit]").addEventListener("click", function(){ if(pz) pz.fit(true); });

        function close(){
          if(pz){ pz.destroy(); pz = null; }
          modal.classList.remove("is-open");
          document.documentElement.classList.remove("bv-modal-lock");
          window.removeEventListener("keydown", onKey);
          var noMotion = document.documentElement.getAttribute("data-motion") === "off" ||
            (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
          setTimeout(function(){ if(modal.parentNode) modal.parentNode.removeChild(modal); try{ zoomBtn.focus({preventScroll:true}); }catch(e){} }, noMotion ? 0 : 220);
        }
        function onKey(e){
          if(e.key === "Escape") close();
          else if(pz && (e.key === "+" || e.key === "=")){ e.preventDefault(); pz.zoomBy(1.22, true); }
          else if(pz && e.key === "-"){ e.preventDefault(); pz.zoomBy(1 / 1.22, true); }
          else if(pz && e.key === "0"){ e.preventDefault(); pz.fit(true); }
        }
        window.addEventListener("keydown", onKey);
        modal.querySelector("[data-bvm-close]").addEventListener("click", close);
        modal.addEventListener("click", function(e){ if(e.target === modal) close(); });
      });
    }
  });
})();
`;
