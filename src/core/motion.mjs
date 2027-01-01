/* ============================================================
   Learn · 纸感弹簧动效引擎（Motion System）
   - 跨内核统一 cubic-bezier 弹簧与临界阻尼 --ease-fold（Chrome / Safari 1:1 一致，0% 下冲裁切）
   - 全局三档动效强度（snappy 灵动 / gentle 柔和 / off 无动效）
   - 850ms 自上而下柔雾幕布 / 680ms 护眼呼吸交叉溶解昼夜 View Transition
   - iOS 级滑动指示胶囊 / FLIP 布局滑翔 / 纸墨微粒 / 视口入场（带滚到底兜底）
   - 通用横滑拖轨 + 双向柔边羽化 + 纸感自定义提示气泡（替代原生 OS title）
   ============================================================ */

export const MOTION_CSS = `
/* ══ 1. Apple 级统一 4 档节奏与临界阻尼曲线家族（Chrome / Safari 1:1 合成层一致） ══ */
:root{
  --ease-apple:cubic-bezier(.22,1,.36,1);
  --ease-out:cubic-bezier(.22,1,.36,1);
  --ease-fold:cubic-bezier(.22,1,.36,1);
  --ease-spring:cubic-bezier(.2,1.06,.32,1);
  --ease-bounce:cubic-bezier(.2,1.12,.32,1);
  --dur-micro:140ms;
  --dur-fast:160ms;
  --dur-swap:200ms;
  --dur-mid:240ms;
  --dur-fold:280ms;
  --dur-spring:300ms;
  --dur-slow:420ms;
}

/* 三档全局动效强度：柔和 / 无动效（严禁 0.01ms，必须 transition:none 防止 Chromium grid-row 卡死） */
html[data-motion="gentle"]{
  --ease-fold:var(--ease-out);
  --ease-spring:var(--ease-out);
  --ease-bounce:var(--ease-out);
  --dur-micro:120ms;
  --dur-fast:140ms;
  --dur-swap:170ms;
  --dur-mid:210ms;
  --dur-fold:240ms;
  --dur-spring:250ms;
  --dur-slow:320ms;
}
html[data-reveal="off"] .m-reveal,
html[data-motion="off"] .m-reveal{
  opacity:1!important;
  transform:none!important;
  transition:none!important;
}
html[data-ribbon="off"] .scroll-ribbon-wrap{
  display:none!important;
}
html[data-motion="off"] *,
html[data-motion="off"] *::before,
html[data-motion="off"] *::after{
  animation-duration:0s!important;
  animation-delay:0ms!important;
  animation-iteration-count:1!important;
  transition:none!important;
  scroll-behavior:auto!important;
}

/* ══ 2. 跨页/同页相似度转场（View Transitions）+ 850ms 昼夜柔雾幕布（彻底隔离，不拦截交互） ══ */
@view-transition{navigation:auto}
.site-bar{view-transition-name:site-bar}
html[data-vt-radial="on"] .site-bar,
html[data-vt-fade="on"] .site-bar,
html[data-motion="off"] .site-bar{view-transition-name:none!important}
::view-transition,
::view-transition-group(*),
::view-transition-image-pair(*),
::view-transition-old(*),
::view-transition-new(*){
  pointer-events:none;
}
::view-transition-group(*){
  animation-duration:280ms;
  animation-timing-function:var(--ease-apple);
}
html[data-motion="gentle"]::view-transition-group(*){
  animation-duration:220ms;
}
::view-transition-group(site-bar){animation-duration:0ms}
::view-transition-old(site-bar),
::view-transition-new(site-bar){animation:none}
html[data-motion="off"]::view-transition-group(*),
html[data-motion="off"]::view-transition-old(*),
html[data-motion="off"]::view-transition-new(*){
  animation:none!important;
}
::view-transition-old(root){
  animation:lab-vt-fade-out 160ms var(--ease-out) both;
  mix-blend-mode:normal;
  z-index:1;
}
::view-transition-new(root){
  animation:lab-vt-fade-in 180ms var(--ease-out) both;
  mix-blend-mode:normal;
  z-index:2;
}
html[data-vt-radial="on"]::view-transition-old(root){
  animation:none;
  z-index:1;
}
html[data-vt-radial="on"]::view-transition-new(root){
  z-index:2;
  -webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 42%,transparent 58%,transparent 100%);
  mask-image:linear-gradient(to bottom,#000 0%,#000 42%,transparent 58%,transparent 100%);
  -webkit-mask-size:100% 260%;
  mask-size:100% 260%;
  -webkit-mask-repeat:no-repeat;
  mask-repeat:no-repeat;
  -webkit-mask-position:0% 100%;
  mask-position:0% 100%;
  animation:lab-curtain-wash 850ms cubic-bezier(.32,0,.2,1) both;
}
html[data-vt-fade="on"]::view-transition-old(root){
  animation:lab-vt-fade-out 680ms cubic-bezier(.4,0,.2,1) both;
}
html[data-vt-fade="on"]::view-transition-new(root){
  animation:lab-vt-fade-in 680ms cubic-bezier(.4,0,.2,1) both;
}
html.is-theme-snap *,
html.is-theme-snap *::before,
html.is-theme-snap *::after{
  transition:none!important;
}
@keyframes lab-curtain-wash{
  from{-webkit-mask-position:0% 100%;mask-position:0% 100%}
  to{-webkit-mask-position:0% 0%;mask-position:0% 0%}
}
@keyframes lab-vt-fade-out{from{opacity:1}to{opacity:0}}
@keyframes lab-vt-fade-in{from{opacity:0}to{opacity:1}}

/* ══ 3. 全局默认触感压感（Opt-out 独立 scale 属性：不干扰 transform 定位、不影响 SVG）与焦点环 ══ */
:where(button:not([data-no-press]):not(.bv-pin):not(:disabled)){
  transition:scale var(--dur-micro) var(--ease-apple),
             box-shadow var(--dur-fast) var(--ease-out),
             background-color var(--dur-fast) var(--ease-out),
             border-color var(--dur-fast) var(--ease-out),
             color var(--dur-fast) var(--ease-out),
             opacity var(--dur-fast) var(--ease-out);
}
:where(.lab-btn,.scaf-step-btn,.stamp-btn,.choice-btn,.liate-tab,.switch-pill,.ear-act,.anat-part,[data-press]){
  transition:scale var(--dur-micro) var(--ease-apple),
             transform var(--dur-micro) var(--ease-apple),
             box-shadow var(--dur-fast) var(--ease-out),
             background-color var(--dur-fast) var(--ease-out),
             border-color var(--dur-fast) var(--ease-out),
             color var(--dur-fast) var(--ease-out);
  will-change:transform,scale;
}
:where(button:not([data-no-press]):not(.bv-pin):not(:disabled),.lab-btn,.scaf-step-btn,.stamp-btn,.choice-btn,.liate-tab,.switch-pill,.anat-part,[data-press]):active{
  scale:.972;
  transition-duration:90ms!important;
}
html[data-style="brutalist"] :where(button:not([data-no-press]):not(.bv-pin):not(:disabled),.lab-btn,.scaf-step-btn,.stamp-btn,.choice-btn,.liate-tab,.switch-pill,.anat-part,[data-press]):active{
  scale:.98;
  transform:translate(1.5px,1.5px);
}
:where(a,button,input,textarea,select,summary,[tabindex]):focus-visible{
  outline:2px solid var(--accent);
  outline-offset:2px;
}
/* 成熟产品单层纸隙外晕焦点环：杜绝与胶囊/按钮自身描边撞成双框 */
:where(.band-pill,.v-pill,.lab-btn,.opt-pill,.switch-pill,.ah-sw,.vmap-j,.l-pill,.rv-chip,.rv-sk-pill,.rv-tbtn,.rv-gbtn,.fig-chip-btn,.stamp-btn,.choice-btn,.gs-chip,.set-nav-btn,.motion-tier,.pal-card,.style-card,.folder-box,.dossier,.vm-chap-hd,.ear-act,.v-step):focus-visible{
  outline:none;
  box-shadow:0 0 0 2px var(--lab-surface),0 0 0 4px var(--accent)!important;
}

/* ══ 4. iOS 级滑动指示胶囊（临界阻尼 0% 冲出） ══ */
[data-slide-group]{
  position:relative;
  isolation:isolate;
}
:where(.mode-seg,.h-sample-seg,.atlas-mode,.ask-d-seg,.mv-seg,.drill-filters,.seg-bar,.c-mode-seg,.hf-view-seg,[data-slide-clip])[data-slide-group]{
  overflow:hidden;
}
[data-slide-group] > .lab-slider-thumb{
  position:absolute;
  top:0;left:0;
  pointer-events:none;
  z-index:0;
  border-radius:var(--thumb-r,10px);
  background:var(--thumb-bg,var(--accent));
  border:var(--thumb-border,0px solid transparent);
  box-shadow:var(--thumb-shadow,none);
  transition:transform var(--dur-fold) var(--ease-fold),
             width var(--dur-fold) var(--ease-fold),
             height var(--dur-fold) var(--ease-fold),
             opacity var(--dur-fast) var(--ease-out);
  will-change:transform,width;
}
[data-slide-group] > :not(.lab-slider-thumb){
  position:relative;
  z-index:1;
}
[data-slide-group].has-thumb > .is-on,
[data-slide-group].has-thumb > .is-cur{
  background:transparent!important;
  box-shadow:none!important;
  border-color:transparent!important;
}
.xa-night [data-slide-group]:not(.site-nav):not(.lab-nav):not(.stage-list):not(.seg-bar){
  --thumb-bg:var(--night-pill-bg,var(--accent-deep))!important;
  --thumb-border:1.5px solid color-mix(in srgb,var(--accent) 55%,transparent);
}

/* ══ 5. 通用平滑折展容器（临界阻尼 Grid Row 0fr -> 1fr） ══ */
.smooth-fold{
  display:grid;
  grid-template-rows:0fr;
  opacity:0;
  transition:grid-template-rows var(--dur-fold) var(--ease-fold),
             opacity var(--dur-mid) var(--ease-out),
             margin var(--dur-fold) var(--ease-fold);
}
.smooth-fold > .smooth-fold-in{
  overflow:hidden;
  min-height:0;
  padding:0 2px;
}
.smooth-fold > .smooth-fold-in > :first-child{margin-top:1px}
.smooth-fold > .smooth-fold-in > :last-child{margin-bottom:3px}
.smooth-fold.is-open{
  grid-template-rows:1fr;
  opacity:1;
}

/* 5.1 外框随动卡片折展（圆角底色与 inset 描边挂在生长外壳上，杜绝展开中途底边被腰斩） */
.smooth-fold.is-card-fold{
  border-radius:var(--cf-r,13px);
  background:var(--cf-bg,var(--lab-surface-2));
  box-shadow:inset 0 0 0 1.5px var(--cf-border,var(--lab-border-soft));
  transition:grid-template-rows var(--dur-fold) var(--ease-fold),
             opacity var(--dur-mid) var(--ease-out),
             margin var(--dur-fold) var(--ease-fold),
             background-color var(--dur-mid) var(--ease-out),
             box-shadow var(--dur-mid) var(--ease-out);
}
.smooth-fold.is-card-fold > .smooth-fold-in{
  padding:0;
  border-radius:inherit;
}
.smooth-fold.is-card-fold > .smooth-fold-in > *{
  margin:0;
  opacity:0;
  transform:translate3d(0,-4px,0);
  transition:opacity 200ms var(--ease-out),
             transform var(--dur-mid) var(--ease-fold);
}
.smooth-fold.is-card-fold.is-open > .smooth-fold-in > *{
  opacity:1;
  transform:translate3d(0,0,0);
  transition:opacity 240ms var(--ease-out) 45ms,
             transform var(--dur-fold) var(--ease-fold) 20ms;
}

/* 5.2 紧凑小面板：原地零裁切弹浮 + 同步平滑让位（绝不用 overflow:hidden 腰斩工具栏） */
.smooth-fold.is-pop{
  opacity:1;
  pointer-events:none;
  visibility:hidden;
  transition:grid-template-rows var(--dur-fold) var(--ease-fold),
             margin var(--dur-fold) var(--ease-fold),
             visibility 0ms linear var(--dur-fold);
}
.smooth-fold.is-pop.is-open{
  pointer-events:auto;
  visibility:visible;
  transition:grid-template-rows var(--dur-fold) var(--ease-fold),
             margin var(--dur-fold) var(--ease-fold),
             visibility 0ms linear 0ms;
}
.smooth-fold.is-pop > .smooth-fold-in{
  overflow:visible;
  position:relative;
  z-index:3;
  transform:none;
}
.smooth-fold.is-pop > .smooth-fold-in > *{
  opacity:0;
  transform:translate3d(0,-8px,0) scale(.94);
  transform-origin:top center;
  will-change:transform,opacity;
  transition:opacity 150ms var(--ease-out),
             transform 190ms var(--ease-out);
}
.smooth-fold.is-pop.is-open > .smooth-fold-in > *{
  opacity:1;
  transform:translate3d(0,0,0) scale(1);
  transition:opacity 200ms var(--ease-out) 25ms,
             transform var(--dur-spring) var(--ease-spring) 15ms;
}

/* ══ 6. 视口入场微浮现（首屏直出，滚底兜底不漏显） ══ */
.m-reveal{
  opacity:0;
  transform:translateY(14px) scale(.992);
  transition:opacity var(--dur-mid) var(--ease-out),
             transform var(--dur-slow) var(--ease-spring);
  transition-delay:var(--stagger,0ms);
}
.m-reveal.is-in{
  opacity:1;
  transform:translateY(0) scale(1);
}

/* ══ 7. 纸墨粒子微庆祝层 ══ */
.ink-spark{
  position:fixed;
  pointer-events:none;
  z-index:200;
  width:8px;height:8px;
  border-radius:3px;
  border:1.5px solid var(--line);
  transform:translate(-50%,-50%) scale(0);
  animation:ink-spark-fly 560ms var(--ease-out) forwards;
}
@keyframes ink-spark-fly{
  0%{opacity:1;transform:translate(-50%,-50%) translate(0,0) scale(.6) rotate(0deg)}
  45%{opacity:1}
  100%{opacity:0;transform:translate(-50%,-50%) translate(var(--tx),var(--ty)) scale(1.1) rotate(var(--rot))}
}
.ink-ring{
  position:fixed;
  pointer-events:none;
  z-index:199;
  width:24px;height:24px;
  border-radius:50%;
  border:2.5px solid var(--ring-c,var(--accent));
  transform:translate(-50%,-50%) scale(.4);
  animation:ink-ring-pop 480ms var(--ease-out) forwards;
}
@keyframes ink-ring-pop{
  0%{opacity:.9;transform:translate(-50%,-50%) scale(.4)}
  100%{opacity:0;transform:translate(-50%,-50%) scale(2.8)}
}

/* ══ 8. 通用关键帧 ══ */
@keyframes lab-stamp-pop{
  0%{opacity:0;transform:scale(1.18) rotate(-8deg)}
  62%{opacity:1;transform:scale(.96) rotate(-3deg)}
  100%{opacity:.95;transform:scale(1) rotate(-4deg)}
}
@keyframes lab-stamp-press{
  0%{transform:scale(1) rotate(0deg)}
  28%{transform:scale(.91) rotate(-2deg)}
  68%{transform:scale(1.06) rotate(1deg)}
  100%{transform:scale(1) rotate(0deg)}
}
@keyframes lab-shake-no{
  0%,100%{transform:translateX(0)}
  20%{transform:translateX(-7px)}
  42%{transform:translateX(6px)}
  64%{transform:translateX(-4px)}
  82%{transform:translateX(2.5px)}
}
@keyframes lab-pop-in{
  from{opacity:0;transform:translate3d(0,5px,0)}
  to{opacity:1;transform:translate3d(0,0,0)}
}
@keyframes lab-swap-in{
  from{opacity:0;transform:translate3d(0,5px,0)}
  to{opacity:1;transform:translate3d(0,0,0)}
}
.lab-swap-in{animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}
/* 8.1 零重影瀑布落纸编排（135ms 退场 / 135ms + 40ms 错峰入场，零时间重叠） */
@keyframes lab-cas-out{
  from{opacity:1;filter:blur(0px);transform:translate3d(0,0,0)}
  to{opacity:0;filter:blur(2px);transform:translate3d(0,-6px,0)}
}
@keyframes lab-cas-in{
  from{opacity:0;transform:translate3d(0,14px,0) scale(.994)}
  to{opacity:1;transform:translate3d(0,0,0) scale(1)}
}
.lab-cas-item{
  opacity:0;
  animation:lab-cas-in 380ms var(--ease-fold) calc(var(--ci,0) * 40ms) both;
}
.is-shaking{animation:lab-shake-no 380ms var(--ease-out)}
/* 柔和档单向淡入，终点沿用印章自身角度，避免硬编码的过冲与左右抖动。 */
@keyframes lab-gentle-stamp{from{opacity:0;scale:.96}}
@keyframes lab-gentle-feedback{from{opacity:.72}}
html[data-motion="gentle"] .drill-stamp-seal.is-slamming,
html[data-motion="gentle"] .ms-stamp-badge.is-pop{
  animation:lab-gentle-stamp var(--dur-mid) var(--ease-out);
}
html[data-motion="gentle"] .is-shaking,
html[data-motion="gentle"] .scratch-wrap.is-sweeping{
  animation:lab-gentle-feedback var(--dur-mid) var(--ease-out);
}

/* ══ 9. 通用鼠标 / Apple Pencil / 滚轮横向拖轨 + 双向柔边羽化（严禁挂在带边框外盒上） ══ */
[data-drag-scroll]{cursor:grab}
[data-drag-scroll].is-dragging{
  cursor:grabbing;-webkit-user-select:none;user-select:none;
  scroll-snap-type:none!important;scroll-behavior:auto!important;
}
[data-drag-scroll].is-dragging *{cursor:grabbing!important}
[data-scroll-fade].has-l{
  -webkit-mask-image:linear-gradient(to right,transparent,#000 22px);
  mask-image:linear-gradient(to right,transparent,#000 22px);
}
[data-scroll-fade].has-r{
  -webkit-mask-image:linear-gradient(to right,#000 calc(100% - 22px),transparent);
  mask-image:linear-gradient(to right,#000 calc(100% - 22px),transparent);
}
[data-scroll-fade].has-l.has-r{
  -webkit-mask-image:linear-gradient(to right,transparent,#000 20px,#000 calc(100% - 20px),transparent);
  mask-image:linear-gradient(to right,transparent,#000 20px,#000 calc(100% - 20px),transparent);
}

/* ══ 10. Learn 纸感自定义提示气泡（替代原生 OS title 弹窗） ══ */
.lab-tip{
  position:fixed;left:0;top:0;z-index:260;pointer-events:none;
  max-width:240px;padding:5px 10px;
  border:2px solid var(--line);border-radius:9px;
  background:var(--lab-surface);color:var(--ink);
  font:800 12px/1.35 var(--sans);box-shadow:2px 2px 0 var(--line);
  opacity:0;transform:translateY(4px) scale(.96);
  transition:opacity 140ms var(--ease-out),transform 180ms var(--ease-out);
  white-space:nowrap;
}
.lab-tip.is-show{opacity:1;transform:translateY(0) scale(1)}

.lab-toast{
  transition:opacity 200ms var(--ease-out),transform var(--dur-spring) var(--ease-spring)!important;
}

/* ══ 11. 全局弹层滚屏锁 + 纸片轻浮微磨砂进出场动画（统一覆盖全部 dialog） ══ */
html.is-modal-open,
body.is-modal-open{
  overflow:hidden!important;
  overscroll-behavior:none!important;
}
html.is-modal-open{
  scrollbar-gutter:auto!important;
}
html.is-modal-open .site-bar{
  right:var(--lab-sbw,0px);
}
@keyframes lab-dlg-in{
  from{opacity:0;transform:translateY(14px) scale(.965)}
  to{opacity:1;transform:translateY(0) scale(1)}
}
@keyframes lab-dlg-out{
  from{opacity:1;transform:translateY(0) scale(1)}
  to{opacity:0;transform:translateY(8px) scale(.975)}
}
@keyframes lab-bd-in{
  from{background:rgba(18,16,26,0);-webkit-backdrop-filter:blur(0px);backdrop-filter:blur(0px)}
  to{background:rgba(18,16,26,.50);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
}
@keyframes lab-bd-out{
  from{background:rgba(18,16,26,.50);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
  to{background:rgba(18,16,26,0);-webkit-backdrop-filter:blur(0px);backdrop-filter:blur(0px)}
}
dialog.lab-dlg[open]{
  animation:lab-dlg-in 300ms var(--ease-fold) both;
  overscroll-behavior:contain;
}
dialog.lab-dlg[open]::backdrop{
  background:rgba(18,16,26,.50);
  -webkit-backdrop-filter:blur(3px);
  backdrop-filter:blur(3px);
  overflow:hidden;
  overscroll-behavior:contain;
  animation:lab-bd-in 260ms var(--ease-out) both;
}
dialog.lab-dlg.is-closing{
  animation:lab-dlg-out 200ms var(--ease-out) both!important;
  pointer-events:none;
}
dialog.lab-dlg.is-closing::backdrop{
  animation:lab-bd-out 200ms var(--ease-out) both!important;
}

@media (prefers-reduced-motion:reduce){
  [data-slide-group] > .lab-slider-thumb{transition:none!important}
  .m-reveal{opacity:1!important;transform:none!important}
  html[data-vt-radial="on"]::view-transition-new(root){animation:none!important}
  .ink-spark,.ink-ring{display:none!important}
}
`;

// 首屏与运行时共用解析规则。系统减少动态效果始终关闭氛围动画，界面手感可独立选择。
function motionSettings() {
  const MKEY = "learn-motion", MPKEY = "learn-motion-prefs";
  const MODES = ["snappy", "gentle", "off"];
  const media = window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)");
  const prefersReduced = () => !!media?.matches;
  function getMode() {
    try {
      const mode = localStorage.getItem(MKEY);
      if (MODES.includes(mode)) return mode;
    } catch {}
    return prefersReduced() ? "off" : "snappy";
  }
  function getPrefs() {
    const prefs = { radial: true, reveal: true, ribbon: true, ambient: true };
    try {
      const saved = JSON.parse(localStorage.getItem(MPKEY) || "null");
      for (const key of Object.keys(prefs)) {
        if (typeof saved?.[key] === "boolean") prefs[key] = saved[key];
      }
    } catch {}
    return prefs;
  }
  function hydrate() {
    const mode = getMode(), prefs = getPrefs(), root = document.documentElement;
    root.setAttribute("data-motion", mode);
    for (const key of ["radial", "reveal", "ribbon"]) root.setAttribute("data-" + key, prefs[key] ? "on" : "off");
    root.setAttribute("data-ambient", prefs.ambient !== false && !prefersReduced() ? "on" : "off");
    return { mode, prefs };
  }
  return { MKEY, MPKEY, MODES, media, prefersReduced, getMode, getPrefs, hydrate };
}

export const EARLY_MOTION_JS = `(${motionSettings.toString()})().hydrate();`;

// 航图逐帧追踪移动锚点。每帧最多推进 50 ms（20 帧/秒），避免恢复时跨过整段阅读路径。
// 固定坐标滚动仍按实际时间推进，保持与聚焦、面板切换的时长一致。
export function createScrollClock(duration, trackingAnchor) {
  const maxStep = trackingAnchor ? 50 : Infinity;
  let previous, elapsed = 0;
  return now => {
    const delta = now - (previous ?? now);
    previous = now;
    elapsed += Math.max(0, Math.min(delta, maxStep));
    return Math.min(1, elapsed / duration);
  };
}

export const MOTION_JS = `
(function(){
  const {MKEY,MPKEY,MODES,media,prefersReduced,getMode,getPrefs,hydrate}=(${motionSettings.toString()})();
  const bar=document.querySelector(".site-bar");
  if(bar){
    let scrolled=false;
    function syncTopbar(){
      const next=window.scrollY>8;
      if(next===scrolled) return;
      scrolled=next;
      bar.classList.toggle("is-scrolled",next);
    }
    syncTopbar();
    window.addEventListener("scroll",syncTopbar,{passive:true});
  }
  var MLABELS={snappy:"✦ 灵动",gentle:"○ 柔和",off:"无动效"};
  function syncMotion(){
    var state=hydrate(), m=state.mode;
    if(m==="off"){
      document.querySelectorAll(".m-reveal:not(.is-in)").forEach(function(n){n.classList.add("is-in");});
    }
    document.querySelectorAll("[data-lab-motion]").forEach(function(b){
      b.textContent=MLABELS[m];
      b.setAttribute("aria-label","切换动效强度：当前 "+MLABELS[m]);
    });
    document.dispatchEvent(new CustomEvent("lab:motion",{detail:state}));
  }
  function saveMotion(key,value){
    try{localStorage.setItem(key,value);}
    catch(error){return {ok:false,error:error};}
    syncMotion();
    return {ok:true};
  }
  window.__labMotionMode=getMode;
  window.__labSetMotion=function(m){
    if(!MODES.includes(m)) return {ok:false,error:new TypeError("Invalid motion mode")};
    return saveMotion(MKEY,m);
  };
  window.__labMotionPrefs=getPrefs;
  window.__labSetMotionPref=function(key,val){
    var p=getPrefs();
    if(!Object.hasOwn(p,key)) return {ok:false,error:new TypeError("Invalid motion preference")};
    p[key]=!!val;
    return saveMotion(MPKEY,JSON.stringify(p));
  };
  window.addEventListener("storage",function(e){
    if(e.key===null || e.key===MKEY || e.key===MPKEY) syncMotion();
  });
  // 复盘页不参与跨文档转场。先同步更新来源样式，若浏览器已选定快照，
  // 在旧文档的 pageswap 阶段跳过这一次转场，避免目标页拒绝接管。
  function opensReview(url){
    if(!url) return false;
    var dest=new URL(url,location.href);
    return dest.origin===location.origin && dest.pathname.endsWith("/review.html");
  }
  window.addEventListener("pageswap",function(e){
    if(e.viewTransition && (opensReview(e.activation?.entry?.url) || document.querySelector('#mv-scroll.is-on[data-read-mode="starmap"]'))){
      e.viewTransition.ready?.catch(function(){});
      e.viewTransition.finished?.catch(function(){});
      e.viewTransition.updateCallbackDone?.catch(function(){});
      e.viewTransition.skipTransition();
    }
  });
  if(window.navigation){
    var reviewOptOut;
    function resetReviewTransition(){
      if(reviewOptOut){reviewOptOut.remove();reviewOptOut=null;}
    }
    window.navigation.addEventListener("navigate",function(e){
      resetReviewTransition();
      if(e.destination.sameDocument||!opensReview(e.destination.url)) return;
      reviewOptOut=document.createElement("style");
      reviewOptOut.textContent="@view-transition{navigation:none}";
      document.head.appendChild(reviewOptOut);
      void document.documentElement.offsetWidth;
      e.signal.addEventListener("abort",resetReviewTransition,{once:true});
    });
    window.addEventListener("pageshow",resetReviewTransition);
  }
  window.addEventListener("pageshow",syncMotion);
  if(media && media.addEventListener) media.addEventListener("change",syncMotion);
  else if(media && media.addListener) media.addListener(syncMotion);
  syncMotion();

  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-lab-motion]");
    if(!b) return;
    var cur=getMode();
    var next=MODES[(MODES.indexOf(cur)+1)%MODES.length];
    var result=window.__labSetMotion(next);
    if(window.__labToast) window.__labToast(result.ok?"动效模式："+MLABELS[next]:"动效设置保存失败");
  });

  // Ignore outgoing panels for hit testing immediately. Keep their pixels
  // until the animation finishes. An interrupted transition starts in place.
  window.__labPanel=function(panel,open,instant){
    var old=panel._panelMotion;
    if(!old && panel.hidden===!open) return;
    var style=old && getComputedStyle(panel);
    var from=old && {opacity:style.opacity,transform:style.transform};
    if(old) old.cancel();
    panel._panelMotion=null;
    panel.inert=!open;
    if(instant || document.documentElement.dataset.motion==="off" || prefersReduced()){
      panel.hidden=!open;
      return;
    }
    panel.hidden=false;
    var closed={opacity:0,transform:"translateY(var(--panel-offset,-6px)) scale(.98)"};
    var shown={opacity:1,transform:"none"};
    var motion=panel.animate([from || (open?closed:shown),open?shown:closed],
      {duration:170,easing:"cubic-bezier(.22,1,.36,1)"});
    panel._panelMotion=motion;
    motion.onfinish=function(){
      if(panel._panelMotion!==motion) return;
      panel._panelMotion=null;
      panel.hidden=!open;
    };
  };

  /* ── 1. iOS 级滑动指示胶囊 ── */
  function installSlider(group){
    if(!group) return;
    var thumb=group.querySelector(":scope > .lab-slider-thumb");
    if(!thumb){
      thumb=document.createElement("span");
      thumb.className="lab-slider-thumb";
      thumb.setAttribute("aria-hidden","true");
      group.insertBefore(thumb,group.firstChild);
    }
    group.classList.add("has-thumb");
    if(group._sliderInstalled) return;
    group._sliderInstalled=true;

    var inset=Number(group.getAttribute("data-slide-inset")||0);
    function move(instant){
      var t=group.querySelector(":scope > .lab-slider-thumb");
      if(!t){
        t=document.createElement("span");
        t.className="lab-slider-thumb";
        t.setAttribute("aria-hidden","true");
        group.insertBefore(t,group.firstChild);
      }
      var active=group.querySelector(":scope > .is-on, :scope > .is-cur");
      if(!active){t.style.opacity="0";return;}
      var x=active.offsetLeft+inset;
      var y=active.offsetTop+inset;
      var w=Math.max(0,active.offsetWidth-inset*2);
      var h=Math.max(0,active.offsetHeight-inset*2);
      if(w===0 || h===0) return;
      // Explicit sync already accounts for a new parent or breakpoint.
      // Do not let ResizeObserver snap the very same transition to its end.
      lastW=group.clientWidth;
      lastH=group.clientHeight;
      if(instant){
        var prev=t.style.transition;
        t.style.transition="none";
        t.style.opacity="1";
        t.style.width=w+"px";
        t.style.height=h+"px";
        t.style.transform="translate3d("+x+"px,"+y+"px,0)";
        t.offsetWidth;
        t.style.transition=prev;
      }else{
        t.style.opacity="1";
        t.style.width=w+"px";
        t.style.height=h+"px";
        t.style.transform="translate3d("+x+"px,"+y+"px,0)";
      }
    }
    group.__syncSlider=move;
    requestAnimationFrame(function(){move(true);});
    var lastW=group.clientWidth, lastH=group.clientHeight;
    if(window.ResizeObserver){
      new ResizeObserver(function(){
        var nw=group.clientWidth, nh=group.clientHeight;
        var curT=group.querySelector(":scope > .lab-slider-thumb");
        var unmeasured=nw>0 && (!curT || curT.offsetWidth===0);
        if(unmeasured || Math.abs(nw-lastW)>=2 || Math.abs(nh-lastH)>=2){
          lastW=nw; lastH=nh;
          move(true);
        }
      }).observe(group);
    }else{
      window.addEventListener("resize",function(){move(true);});
    }
  }
  window.__labInitSliders=function(root){
    (root||document).querySelectorAll("[data-slide-group]").forEach(installSlider);
  };
  window.__labSyncSlider=function(el, instant){
    var g=el&&el.closest?el.closest("[data-slide-group]"):el;
    if(!g) return;
    if(!g.__syncSlider) installSlider(g);
    if(g.__syncSlider){
      g.__syncSlider(Boolean(instant));
      requestAnimationFrame(function(){
        if(g.__syncSlider){
          var t=g.querySelector(":scope > .lab-slider-thumb");
          if(g.clientWidth>0 && (!t || t.offsetWidth===0)) g.__syncSlider(true);
        }
      });
    }
  };
  window.__labInitSliders(document);

  /* ── 2. FLIP 布局平滑滑翔器 ── */
  window.__labFlip=function(elements,mutateFn,opts){
    var list=[].slice.call(elements||[]);
    if(getMode()==="off" || prefersReduced() || !list.length){
      mutateFn();
      return;
    }
    var first=new Map();
    list.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.width||r.height) first.set(el,r);
    });
    mutateFn();
    var dur=(opts&&opts.duration)||420;
    list.forEach(function(el){
      var f=first.get(el);
      var l=el.getBoundingClientRect();
      if(!f || (!l.width && !l.height)) return;
      var dx=f.left-l.left;
      var dy=f.top-l.top;
      if(Math.abs(dx)<0.5 && Math.abs(dy)<0.5) return;
      el.animate(
        [{transform:"translate3d("+dx+"px,"+dy+"px,0)"},{transform:"translate3d(0,0,0)"}],
        {duration:getMode()==="gentle"?260:dur,easing:"cubic-bezier(.22,1,.36,1)"}
      );
    });
  };

  /* ── 2.5 零重排、100% 可打断内容切换原语（WAAPI __labSwap，支持 height 高度补间与 fade:false 纯高度过渡）与同构转场原语（__labMorph） ── */
  var activeHeightEls=new Set();
  window.addEventListener("resize",function(){
    if(!activeHeightEls.size) return;
    activeHeightEls.forEach(function(el){
      if(el._labHeightAnim){
        try{el._labHeightAnim.cancel();}catch(e){}
        el._labHeightAnim=null;
      }
      el.style.overflow="";
    });
    activeHeightEls.clear();
  },{passive:true});

  window.__labSwap=function(el, mutateFn, opts){
    var isObj=!!(opts && typeof opts==="object");
    var animateHeight=!!(isObj && opts.height);
    var wantFade=!(isObj && opts.fade===false);
    var activeMotion=!!(el && getMode()!=="off" && !prefersReduced());
    var h0=0;
    if(animateHeight && activeMotion){
      if(el._labHeightAnim){
        try{
          h0=el.getBoundingClientRect().height;
          el._labHeightAnim.cancel();
        }catch(e){}
        el._labHeightAnim=null;
        activeHeightEls.delete(el);
        el.style.overflow="";
      }else{
        h0=el.getBoundingClientRect().height;
      }
    }
    if(typeof mutateFn==="function") mutateFn();
    if(!activeMotion) return;
    if(animateHeight && h0>0 && typeof el.animate==="function"){
      var h1=el.getBoundingClientRect().height;
      if(h1>0 && Math.abs(h1-h0)>=3){
        try{
          var hDur=getMode()==="gentle"?200:240;
          el.style.overflow="hidden";
          var hAnim=el.animate(
            [{height:h0+"px"},{height:h1+"px"}],
            {duration:hDur,easing:"cubic-bezier(.22,1,.36,1)"}
          );
          el._labHeightAnim=hAnim;
          activeHeightEls.add(el);
          var clearH=function(){
            if(el._labHeightAnim===hAnim){
              el._labHeightAnim=null;
              activeHeightEls.delete(el);
              el.style.overflow="";
            }
          };
          hAnim.onfinish=clearH;
          hAnim.oncancel=clearH;
        }catch(e){el.style.overflow="";}
      }
    }
    if(!wantFade) return;
    var dur=getMode()==="gentle"?160:200;
    var dy=(isObj && typeof opts.dy==="number")?opts.dy:5;
    if(el._labSwapAnim){
      try{el._labSwapAnim.cancel();}catch(e){}
      el._labSwapAnim=null;
    }
    el.classList.add("lab-swap-in");
    if(typeof el.animate==="function"){
      try{
        var anim=el.animate(
          [{opacity:0,transform:"translate3d(0,"+dy+"px,0)"},{opacity:1,transform:"translate3d(0,0,0)"}],
          {duration:dur,easing:"cubic-bezier(.22,1,.36,1)",fill:"both"}
        );
        el._labSwapAnim=anim;
        anim.onfinish=function(){
          if(el._labSwapAnim===anim) el._labSwapAnim=null;
          try{anim.cancel();}catch(e){}
        };
        return;
      }catch(e){}
    }
    var cls=(typeof opts==="string" && opts)?opts:"lab-swap-in";
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  };
  window.__labMorph=function(mutateFn, opts){
    opts=opts||{};
    var root=document.documentElement;
    var themeBusy=root.hasAttribute("data-vt-radial") || root.hasAttribute("data-vt-fade");
    var canMorph=getMode()!=="off" && !prefersReduced() && typeof document.startViewTransition==="function" && !themeBusy;
    if(!canMorph){
      if(typeof mutateFn==="function") mutateFn();
      if(typeof opts.afterDom==="function") opts.afterDom();
      if(typeof opts.cleanup==="function") opts.cleanup();
      if(opts.fallbackEl && getMode()!=="off" && !prefersReduced()){
        window.__labSwap(opts.fallbackEl, null, opts.fallbackAnim);
      }
      return;
    }
    try{
      if(typeof opts.beforeSnapshot==="function") opts.beforeSnapshot();
      root.setAttribute("data-vt-morph","on");
      var vt=document.startViewTransition(function(){
        if(typeof mutateFn==="function") mutateFn();
        if(typeof opts.afterDom==="function") opts.afterDom();
      });
      var done=function(){
        root.removeAttribute("data-vt-morph");
        if(typeof opts.cleanup==="function") opts.cleanup();
      };
      if(vt && vt.ready && vt.ready.catch) vt.ready.catch(function(){});
      if(vt && vt.finished) vt.finished.catch(function(){}).finally(done);
      else done();
    }catch(e){
      root.removeAttribute("data-vt-morph");
      if(typeof mutateFn==="function") mutateFn();
      if(typeof opts.afterDom==="function") opts.afterDom();
      if(typeof opts.cleanup==="function") opts.cleanup();
    }
  };

  /* ── 3. 纸墨微粒庆祝（兼容 (x,y) 与 DOM 元素，拒绝 (0,0) 与脱树节点） ── */
  window.__labBurst=function(xOrEl,yOrOpt,color){
    if(getMode()==="off" || prefersReduced()) return;
    var x=xOrEl, y=yOrOpt, customCount=0, col=color;
    if(xOrEl && typeof xOrEl==="object" && typeof xOrEl.getBoundingClientRect==="function"){
      var r=xOrEl.getBoundingClientRect();
      if(!r || (r.width===0 && r.height===0)) return;
      x=r.left+r.width/2;
      y=r.top+r.height/2;
      if(typeof yOrOpt==="number" && yOrOpt>0) customCount=Math.min(12,Math.round(yOrOpt));
      else if(typeof yOrOpt==="string") col=yOrOpt;
    }
    if(typeof x!=="number" || typeof y!=="number" || !isFinite(x) || !isFinite(y)) return;
    if(x<=0 && y<=0) return;
    var cs=getComputedStyle(document.body);
    var c1=col||cs.getPropertyValue("--accent").trim()||"#15776F";
    var c2=cs.getPropertyValue("--primary").trim()||"#FF6A3D";
    var ring=document.createElement("span");
    ring.className="ink-ring";
    ring.style.left=x+"px";ring.style.top=y+"px";
    ring.style.setProperty("--ring-c",c1);
    document.body.appendChild(ring);
    setTimeout(function(){ring.remove();},520);

    var baseCount=customCount||7;
    var count=getMode()==="gentle"?Math.min(4,baseCount):Math.min(8,baseCount);
    for(var i=0;i<count;i++){
      var sp=document.createElement("span");
      sp.className="ink-spark";
      var ang=(Math.PI*2/count)*i + (Math.random()*0.4-0.2);
      var dist=26+Math.random()*22;
      sp.style.left=x+"px";sp.style.top=y+"px";
      sp.style.background=i%2===0?c1:c2;
      sp.style.setProperty("--tx",(Math.cos(ang)*dist).toFixed(1)+"px");
      sp.style.setProperty("--ty",(Math.sin(ang)*dist-8).toFixed(1)+"px");
      sp.style.setProperty("--rot",(Math.random()*140-70).toFixed(0)+"deg");
      document.body.appendChild(sp);
      setTimeout((function(node){return function(){node.remove();};})(sp),600);
    }
  };

  /* ── 4. 真实二阶弹簧物理求解器 ── */
  window.__labSpring=function(cfg){
    var x=cfg.from||0, target=cfg.to||0, v=cfg.velocity||0;
    var k=cfg.stiffness||320, d=cfg.damping||26, m=cfg.mass||1;
    var last=performance.now();
    var stopped=false;
    if(getMode()==="off" || prefersReduced()){
      cfg.onUpdate(target);
      if(cfg.onComplete) cfg.onComplete();
      return {stop:function(){stopped=true;}};
    }
    // 从静止开始临界阻尼归位，避免拖拽释放速度把元素带过终点。
    if(getMode()==="gentle"){k=380*m;d=2*Math.sqrt(k*m);v=0;}
    function tick(now){
      if(stopped) return;
      var dt=Math.max(0,Math.min(0.032,(now-last)/1000));
      last=now;
      var steps=2, h=dt/steps;
      for(var i=0;i<steps;i++){
        var a=(-k*(x-target)-d*v)/m;
        v+=a*h;
        x+=v*h;
      }
      cfg.onUpdate(x,v);
      if(Math.abs(v)<0.08 && Math.abs(target-x)<0.08){
        cfg.onUpdate(target,0);
        if(cfg.onComplete) cfg.onComplete();
        return;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return {stop:function(){stopped=true;}};
  };

  /* ── 4.5 跨内核统一时间驱动平滑滚动（距离自适应 + 四次缓入缓出） ── */
  ${createScrollClock.toString()}
  var scrollRaf=0, trackingAnchor=false;
  function finishLabScroll(){
    scrollRaf=0;
    trackingAnchor=false;
    window.dispatchEvent(new Event("learn:scroll-end"));
  }
  function cancelLabScroll(){
    if(scrollRaf){cancelAnimationFrame(scrollRaf);finishLabScroll();}
  }
  function cancelAnchorScroll(){
    if(trackingAnchor) cancelLabScroll();
  }
  window.addEventListener("wheel",cancelLabScroll,{passive:true,capture:true});
  window.addEventListener("touchstart",cancelLabScroll,{passive:true,capture:true});
  window.addEventListener("pointerdown",cancelAnchorScroll,true);
  window.addEventListener("learn:view",cancelAnchorScroll,true);
  window.addEventListener("learn:read-mode",cancelAnchorScroll,true);
  window.addEventListener("keydown",function(e){
    if(trackingAnchor||e.key==="ArrowUp"||e.key==="ArrowDown"||e.key==="PageUp"||e.key==="PageDown"||e.key==="Home"||e.key==="End"||e.key===" ") cancelLabScroll();
  },true);
  window.__labScrollTo=function(targetY, opts){
    cancelLabScroll();
    var scroller=opts&&opts.container;
    var dynamic=typeof targetY==="function";
    function getY(){return scroller?scroller.scrollTop:(window.scrollY||window.pageYOffset||0);}
    function setY(v){if(scroller) scroller.scrollTop=v; else window.scrollTo(0,v);}
    function maxY(){return scroller?Math.max(0,scroller.scrollHeight-scroller.clientHeight):Math.max(0,document.documentElement.scrollHeight-window.innerHeight);}
    function destination(){
      var y=dynamic?targetY():targetY;
      if(dynamic && !Number.isFinite(y)) return null;
      var raw=Math.max(0,Number(y)||0);
      return opts&&opts.allowGrow?raw:Math.min(maxY(),raw);
    }
    var dest=destination();
    if(dest===null) return 0;
    var startY=getY();
    var dist=Math.abs(dest-startY);
    var mode=getMode();
    if(mode==="off" || prefersReduced() || (!dynamic && dist<2)){
      setY(dest);
      if(opts&&opts.onComplete) opts.onComplete();
      return 0;
    }
    var autoDur=Math.round(Math.min(820,550+Math.sqrt(dist)*(mode==="gentle"?5:4)));
    var dur=(opts&&opts.duration)?Math.max(320,Math.min(1200,opts.duration)):autoDur;
    var progress=createScrollClock(dur,dynamic);
    function ease(p){return p<0.5?8*p*p*p*p:1-Math.pow(-2*p+2,4)/2;}
    function step(now){
      var p=progress(now);
      // 只重测当前锚点。最后一帧也以最新布局为准，不留下异步回拉。
      if(dynamic) dest=destination();
      if(dest===null){finishLabScroll();return;}
      setY(p===1?dest:startY+(dest-startY)*ease(p));
      if(p<1) scrollRaf=requestAnimationFrame(step);
      else{
        if(opts&&opts.onComplete) opts.onComplete();
        finishLabScroll();
      }
    }
    trackingAnchor=dynamic;
    scrollRaf=requestAnimationFrame(step);
    window.dispatchEvent(new Event("learn:scroll-start"));
    return dur;
  };
  /* ── 4.6 聚焦与滚动解耦原语（防原生 el.focus() 0ms 视口外硬跳 + 预判嵌套 .smooth-fold 最终高度同帧编排） ── */
  window.__labFocusSmooth=function(el, opts){
    if(!el) return;
    opts=opts||{};
    var container=opts.container || el;
    var r=container.getBoundingClientRect();
    var h=Math.max(r.height, container.scrollHeight||0);
    var extra=0;
    if(container.classList && container.classList.contains("smooth-fold") && container.classList.contains("is-open")){
      var ownIn=container.firstElementChild;
      if(ownIn){
        var ownFull=ownIn.scrollHeight;
        if(ownFull>h) h=ownFull;
      }
    }
    if(container.querySelectorAll){
      var subFolds=container.querySelectorAll(".smooth-fold.is-open");
      for(var i=0;i<subFolds.length;i++){
        var sf=subFolds[i];
        var sfIn=sf.firstElementChild;
        if(sfIn){
          var curH=sf.getBoundingClientRect().height;
          var fullH=sfIn.scrollHeight;
          if(fullH>curH+1) extra+=(fullH-curH);
        }
      }
    }
    var predBottom=r.top + h + extra + (opts.extraBottom!=null ? opts.extraBottom : 14);
    var predTop=r.top;
    var topbar=document.querySelector(".topbar");
    var mobBar=document.querySelector(".mob-stage-bar");
    var topSafe=topbar ? topbar.getBoundingClientRect().bottom : 0;
    if(mobBar){
      var mr=mobBar.getBoundingClientRect();
      if(mr.height>0 && mr.bottom>topSafe) topSafe=mr.bottom;
    }
    topSafe=Math.max(56, topSafe) + 16;
    var botSafe=(opts.bottomSafe!=null ? opts.bottomSafe : 28);
    var vh=window.innerHeight || 720;
    var curY=window.scrollY || window.pageYOffset || 0;
    var destY=null;
    if(predBottom > vh - botSafe){
      var needDown=predBottom - (vh - botSafe);
      var maxDown=Math.max(0, predTop - topSafe);
      var stepDown=(predBottom - predTop > vh - topSafe - botSafe) ? Math.min(needDown, maxDown) : needDown;
      if(stepDown>2) destY=curY + stepDown;
    }else if(predTop < topSafe){
      var needUp=topSafe - predTop;
      if(needUp>2) destY=Math.max(0, curY - needUp);
    }
    try{ el.focus({preventScroll:true}); }catch(err){
      try{ el.focus(); }catch(e2){}
    }
    if(opts.caretEnd && typeof el.setSelectionRange==="function"){
      var len=(el.value||"").length;
      try{ el.setSelectionRange(len,len); }catch(e3){}
    }
    if(destY!=null && window.__labScrollTo){
      window.__labScrollTo(destY, {duration: opts.duration || 420, allowGrow: true});
    }
  };
  /* 仅水平滚动横轨容器（绝不调用 scrollIntoView，杜绝 iPad Safari 拉扯外层垂直滚动导致闪烁） */
  window.__labScrollLeft=function(el, targetLeft, durMs){
    if(!el) return;
    var maxL=Math.max(0,el.scrollWidth-el.clientWidth);
    var dest=Math.max(0,Math.min(maxL,Number(targetLeft)||0));
    if(el._hScrollRaf){cancelAnimationFrame(el._hScrollRaf);el._hScrollRaf=0;}
    if(!durMs || getMode()==="off" || prefersReduced()){
      el.scrollLeft=dest;
      return;
    }
    var startL=el.scrollLeft, delta=dest-startL;
    if(Math.abs(delta)<2){el.scrollLeft=dest;return;}
    var t0=0;
    function ease(p){return 1-Math.pow(1-p,3);}
    function tick(now){
      if(!t0) t0=now;
      var p=Math.min(1,(now-t0)/durMs);
      el.scrollLeft=startL+delta*ease(p);
      if(p<1) el._hScrollRaf=requestAnimationFrame(tick);
      else el._hScrollRaf=0;
    }
    el._hScrollRaf=requestAnimationFrame(tick);
  };

  /* ── 5. 视口入场微浮现（快速滚底兜底不漏显） ── */
  function initReveals(){
    var nodes=[].slice.call(document.querySelectorAll(".m-reveal"));
    if(!nodes.length) return;
    if(getMode()==="off" || !getPrefs().reveal || prefersReduced() || !window.IntersectionObserver){
      nodes.forEach(function(n){n.classList.add("is-in");});
      return;
    }
    var pending=new Set(nodes);
    function markIn(n, staggerMs){
      if(!pending.has(n)) return;
      pending.delete(n);
      if(staggerMs) n.style.setProperty("--stagger",staggerMs+"ms");
      n.classList.add("is-in");
      io.unobserve(n);
    }
    var io=new IntersectionObserver(function(entries){
      var idx=0;
      entries.forEach(function(en){
        if(!en.isIntersecting) return;
        markIn(en.target,idx++*45);
      });
    },{threshold:0.01,rootMargin:"40px 0px 40px 0px"});

    function sweep(){
      if(!pending.size) return;
      var vh=window.innerHeight||800;
      var idx=0;
      pending.forEach(function(n){
        var r=n.getBoundingClientRect();
        if(r.top<=vh+60) markIn(n,idx++*35);
      });
    }

    var vh=window.innerHeight||800;
    nodes.forEach(function(n){
      if(n.getBoundingClientRect().top<vh*0.98) markIn(n,0);
      else io.observe(n);
    });
    window.addEventListener("scroll",sweep,{passive:true});
    window.addEventListener("resize",sweep,{passive:true});
    document.addEventListener("keydown",function(e){
      if(e.key==="End" || e.key==="PageDown") setTimeout(sweep,80);
    });
  }
  initReveals();

  /* ── 6. 鼠标 / Apple Pencil / 滚轮横向拖轨 ── */
  function installDragScroll(el){
    if(!el || el._dragScrollInstalled) return;
    el._dragScrollInstalled=true;
    var down=false, dragged=false, startX=0, startLeft=0, activePid=null;

    el.addEventListener("pointerdown",function(e){
      if(e.pointerType==="touch") return;
      if(e.button!==0 && e.pointerType==="mouse") return;
      down=true;dragged=false;startX=e.clientX;startLeft=el.scrollLeft;activePid=e.pointerId;
    });
    window.addEventListener("pointermove",function(e){
      if(!down || e.pointerId!==activePid) return;
      var dx=e.clientX-startX;
      if(!dragged && Math.abs(dx)>5){
        dragged=true;
        el.classList.add("is-dragging");
      }
      if(dragged){
        el.scrollLeft=startLeft-dx;
        e.preventDefault();
      }
    },{passive:false});
    function endDrag(e){
      if(!down || (e && e.pointerId!==activePid)) return;
      down=false;activePid=null;
      if(dragged){
        el.classList.remove("is-dragging");
        setTimeout(function(){dragged=false;},60);
      }
    }
    window.addEventListener("pointerup",endDrag);
    window.addEventListener("pointercancel",endDrag);
    el.addEventListener("click",function(e){
      if(dragged){e.preventDefault();e.stopPropagation();}
    },true);
    el.addEventListener("wheel",function(e){
      if(el.scrollWidth<=el.clientWidth+2) return;
      if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){
        el.scrollLeft+=e.deltaY;
        e.preventDefault();
      }
    },{passive:false});
  }
  window.__labDragScroll=installDragScroll;
  document.querySelectorAll("[data-drag-scroll]").forEach(installDragScroll);

  /* ── 7. 通用横滑轨双向柔边羽化 ── */
  function installScrollFade(el){
    if(!el || el._scrollFadeInstalled) return;
    el._scrollFadeInstalled=true;
    function sync(){
      var max=el.scrollWidth-el.clientWidth;
      el.classList.toggle("has-l",max>4 && el.scrollLeft>4);
      el.classList.toggle("has-r",max>4 && el.scrollLeft<max-4);
    }
    el.__syncScrollFade=sync;
    el.addEventListener("scroll",sync,{passive:true});
    window.addEventListener("resize",sync,{passive:true});
    if(window.ResizeObserver) new ResizeObserver(sync).observe(el);
    if(window.MutationObserver) new MutationObserver(function(){sync();requestAnimationFrame(sync);}).observe(el,{childList:true,subtree:false});
    sync();
    requestAnimationFrame(function(){requestAnimationFrame(sync);});
  }
  window.__labSyncScrollFades=function(root){
    (root||document).querySelectorAll("[data-scroll-fade]").forEach(function(el){
      installScrollFade(el);
      if(el.__syncScrollFade) el.__syncScrollFade();
    });
  };
  document.querySelectorAll("[data-scroll-fade]").forEach(installScrollFade);

  /* ── 8. Learn 纸感自定义提示气泡（替代原生 OS title 弹窗） ── */
  var tipEl=null, tipTimer=0, tipHost=null;
  function ensureTip(){
    if(tipEl) return tipEl;
    tipEl=document.createElement("div");
    tipEl.className="lab-tip";
    tipEl.setAttribute("role","tooltip");
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function hideTip(){
    clearTimeout(tipTimer);
    tipHost=null;
    if(tipEl) tipEl.classList.remove("is-show");
  }
  function showTip(host){
    var txt=host&&host.getAttribute("data-tip");
    if(!txt) return;
    var el=ensureTip();
    el.textContent=txt;
    el.style.left="-9999px";el.style.top="-9999px";
    var r=host.getBoundingClientRect();
    var tw=el.offsetWidth||100, th=el.offsetHeight||28;
    var left=Math.max(10,Math.min(window.innerWidth-tw-10,r.left+r.width/2-tw/2));
    var top=r.bottom+8;
    if(top+th>window.innerHeight-10) top=Math.max(10,r.top-th-8);
    el.style.left=Math.round(left)+"px";
    el.style.top=Math.round(top)+"px";
    el.classList.add("is-show");
  }
  document.addEventListener("pointerover",function(e){
    if(e.pointerType==="touch") return;
    var h=e.target&&e.target.closest&&e.target.closest("[data-tip]");
    if(!h || h===tipHost) return;
    clearTimeout(tipTimer);
    tipHost=h;
    tipTimer=setTimeout(function(){if(tipHost===h) showTip(h);},220);
  });
  document.addEventListener("pointerout",function(e){
    if(!tipHost) return;
    if(!e.relatedTarget || !tipHost.contains(e.relatedTarget)) hideTip();
  });
  document.addEventListener("focusin",function(e){
    var h=e.target&&e.target.closest&&e.target.closest("[data-tip]");
    if(h){tipHost=h;showTip(h);}
  });
  document.addEventListener("focusout",hideTip);
  document.addEventListener("pointerdown",hideTip);
  window.addEventListener("scroll",hideTip,{passive:true,capture:true});

  /* ── 9. 全局引用计数滚屏锁 + 纸感 Dialog 丝滑开关控制器（防 iPad 背景滑动穿透） ── */
  var scrollLockCount=0, savedScrollY=0, savedPadR="";
  window.__labLockScroll=function(lock){
    if(lock){
      scrollLockCount++;
      if(scrollLockCount>1) return;
      savedScrollY=window.scrollY||window.pageYOffset||0;
      var bodyW=document.body.getBoundingClientRect().width;
      var sbw=Math.max(0,Math.round(window.innerWidth-bodyW));
      savedPadR=document.body.style.paddingRight||"";
      document.documentElement.style.setProperty("--lab-sbw",sbw+"px");
      document.documentElement.classList.add("is-modal-open");
      document.body.classList.add("is-modal-open");
      document.body.style.position="fixed";
      document.body.style.top=(-savedScrollY)+"px";
      document.body.style.left="0";
      document.body.style.right="";
      document.body.style.width=bodyW+"px";
    }else{
      if(scrollLockCount<=0) return;
      scrollLockCount--;
      if(scrollLockCount>0) return;
      document.documentElement.classList.remove("is-modal-open");
      document.body.classList.remove("is-modal-open");
      document.documentElement.style.removeProperty("--lab-sbw");
      document.body.style.position="";
      document.body.style.top="";
      document.body.style.left="";
      document.body.style.right="";
      document.body.style.width="";
      document.body.style.paddingRight=savedPadR;
      window.scrollTo(0,savedScrollY);
    }
  };

  function wireDialogGuards(dlg){
    if(!dlg || dlg._labDlgWired) return;
    dlg._labDlgWired=true;
    dlg.classList.add("lab-dlg");
    dlg.addEventListener("cancel",function(e){
      e.preventDefault();
      window.__labCloseDialog(dlg);
    });
    dlg.addEventListener("close",function(){
      if(dlg._labLocked){
        dlg._labLocked=false;
        window.__labLockScroll(false);
      }
      dlg._labClosing=false;
      dlg.classList.remove("is-closing");
    });
    /* 阻止在遮罩空白处滑动穿透到背景学案 */
    dlg.addEventListener("touchmove",function(e){
      if(e.target===dlg) e.preventDefault();
    },{passive:false});
  }
  window.__labOpenDialog=function(dlg){
    if(!dlg) return;
    wireDialogGuards(dlg);
    dlg._labClosing=false;
    dlg.classList.remove("is-closing");
    if(!dlg._labLocked){
      dlg._labLocked=true;
      window.__labLockScroll(true);
    }
    if(!dlg.open){
      if(typeof dlg.showModal==="function") dlg.showModal();
      else dlg.setAttribute("open","");
    }
  };
  window.__labCloseDialog=function(dlg){
    if(!dlg || !dlg.open || dlg._labClosing) return;
    var noMotion=getMode()==="off" || prefersReduced();
    if(noMotion){
      if(typeof dlg.close==="function") dlg.close();
      else dlg.removeAttribute("open");
      if(dlg._labLocked){dlg._labLocked=false;window.__labLockScroll(false);}
      return;
    }
    dlg._labClosing=true;
    dlg.classList.add("is-closing");
    setTimeout(function(){
      dlg.classList.remove("is-closing");
      dlg._labClosing=false;
      if(dlg.open){
        if(typeof dlg.close==="function") dlg.close();
        else dlg.removeAttribute("open");
      }
      if(dlg._labLocked){dlg._labLocked=false;window.__labLockScroll(false);}
    },200);
  };

  /* ── 10. Tier 1 [data-href] 无悬停 URL 预览统一导航器（保留修饰键新标签与键盘 Enter/Space） ── */
  function resolveDataHref(el, target){
    if(!el) return "";
    if(el.hasAttribute("disabled") || el.getAttribute("aria-disabled")==="true") return "";
    if(target && target!==el){
      var nested=target.closest && target.closest("button,a,input,select,textarea,summary,[data-no-card-nav]");
      if(nested && nested!==el && el.contains(nested)) return "";
    }
    return el.getAttribute("data-href") || "";
  }
  function navigateDataHref(url, newTab){
    if(!url) return;
    if(newTab) window.open(url, "_blank", "noopener");
    else window.location.assign(url);
  }
  document.addEventListener("click",function(e){
    if(e.defaultPrevented || e.button!==0) return;
    var el=e.target && e.target.closest && e.target.closest("[data-href]");
    if(!el || el.tagName==="A") return;
    var url=resolveDataHref(el, e.target);
    if(!url) return;
    if(el.hasAttribute("data-open-settings") && !/settings\.html$/i.test(location.pathname) && !/plugin-guide\.html$/i.test(location.pathname)){
      try{sessionStorage.setItem("learn-settings-return",location.href);}catch(err){}
    }
    if(url.charAt(0)==="#" && window.__learnJumpToAnchor){
      e.preventDefault();
      try{history.replaceState(null,"",url);}catch(err){}
      window.__learnJumpToAnchor(url,false);
      return;
    }
    navigateDataHref(url, !!(e.ctrlKey || e.metaKey || e.shiftKey));
  });
  document.addEventListener("auxclick",function(e){
    if(e.defaultPrevented || e.button!==1) return;
    var el=e.target && e.target.closest && e.target.closest("[data-href]");
    if(!el || el.tagName==="A") return;
    var url=resolveDataHref(el, e.target);
    if(!url) return;
    e.preventDefault();
    navigateDataHref(url, true);
  });
  document.addEventListener("keydown",function(e){
    if(e.defaultPrevented || e.isComposing || e.altKey) return;
    var el=e.target && e.target.closest && e.target.closest("[data-href]");
    if(!el || el.tagName==="A" || el.tagName==="BUTTON") return;
    if(e.key!=="Enter" && e.key!==" ") return;
    var url=resolveDataHref(el, e.target);
    if(!url) return;
    e.preventDefault();
    navigateDataHref(url, !!(e.ctrlKey || e.metaKey || e.shiftKey));
  });
})();
`;
