/* ============================================================
   Learn · 苹果级纸感弹簧动效引擎（Motion System）
   - 真实多点 linear() 弹簧曲线（配 ease-out 渐进降级）
   - 全局三档动效强度（snappy 灵动 / gentle 柔和 / off 无动效）
   - 径向水墨昼夜 View Transition（从点击坐标扩散）
   - iOS 级滑动指示胶囊（Segmented Sliding Thumb）
   - FLIP 布局平滑滑翔工具（__labFlip）
   - 纸墨微粒庆祝反馈（__labBurst）
   - 视口入场错峰浮现（IntersectionObserver，首屏零隐藏）
   ============================================================ */

export const MOTION_CSS = `
/* ══ 1. 弹簧缓动与时长令牌 ══ */
:root{
  --ease-out:cubic-bezier(.22,1,.36,1);
  --ease-fold:cubic-bezier(.22,1,.36,1);
  --ease-spring:cubic-bezier(.22,1.18,.36,1);
  --ease-bounce:cubic-bezier(.18,1.32,.34,1);
  --dur-fast:180ms;
  --dur-mid:340ms;
  --dur-fold:340ms;
  --dur-spring:460ms;
  --dur-slow:560ms;
}
/* 现代浏览器自动升格为真实物理多点 linear() 弹簧曲线 */
@supports (transition-timing-function:linear(0,1)){
  :root{
    /* Critically Damped Fold Spring（临界阻尼，单调丝滑逼近 1，绝不下冲裁切边框） */
    --ease-fold:linear(0,0.014 1.6%,0.056 3.5%,0.188 7.5%,0.482 15.2%,0.742 25.5%,0.892 38%,0.962 52%,0.99 68%,0.999 84%,1);
    /* Apple Snappy Spring (stiffness≈380, damping≈28，仅用于非裁切元素 transform) */
    --ease-spring:linear(0,0.009,0.035 2.1%,0.141,0.281 6.7%,0.723 12.9%,0.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,0.991,0.977 51%,0.974 53.8%,0.975 57.1%,0.997 69.8%,1.003 76.9%,1.004 83.8%,1);
    /* Tactile Stamp Bounce (stiffness≈300, damping≈18) */
    --ease-bounce:linear(0,0.007,0.029 2.2%,0.118 4.7%,0.625 14.4%,0.826 19%,0.902,0.962,1.008 26.1%,1.041 28.7%,1.064 32.1%,1.07 36%,1.061 40.5%,1.015 53.4%,0.999 61.6%,0.995 71.2%,1);
  }
}

/* 三档全局动效强度：柔和 / 关闭 */
html[data-motion="gentle"]{
  --ease-fold:cubic-bezier(.22,1,.36,1);
  --ease-spring:cubic-bezier(.22,1,.36,1);
  --ease-bounce:cubic-bezier(.22,1,.36,1);
  --dur-fast:140ms;
  --dur-mid:240ms;
  --dur-fold:240ms;
  --dur-spring:280ms;
  --dur-slow:340ms;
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

/* ══ 2. 850ms 自上而下柔雾幕布 / 680ms 护眼呼吸交叉溶解昼夜切换（View Transition） ══ */
@property --vt-p{
  syntax:"<percentage>";
  inherits:true;
  initial-value:0%;
}
::view-transition,
::view-transition-group(*),
::view-transition-image-pair(*),
::view-transition-old(*),
::view-transition-new(*){
  pointer-events:none;
}
::view-transition-old(root),
::view-transition-new(root){
  animation:none;
  mix-blend-mode:normal;
}
::view-transition-old(root){z-index:1}
::view-transition-new(root){z-index:2}
html[data-vt-radial="on"]::view-transition-new(root){
  --vt-p:-24%;
  -webkit-mask-image:linear-gradient(to bottom,#000 calc(var(--vt-p) - 22%),transparent calc(var(--vt-p) + 22%));
  mask-image:linear-gradient(to bottom,#000 calc(var(--vt-p) - 22%),transparent calc(var(--vt-p) + 22%));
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
  from{--vt-p:-24%}
  to{--vt-p:124%}
}
@keyframes lab-vt-fade-out{from{opacity:1}to{opacity:0}}
@keyframes lab-vt-fade-in{from{opacity:0}to{opacity:1}}

/* ══ 3. 全局触感压感与焦点环 ══ */
:where(.lab-btn,.scaf-step-btn,.stamp-btn,.choice-btn,.liate-tab,.switch-pill,.ear-act,.anat-part){
  transition:transform var(--dur-spring) var(--ease-spring),
             box-shadow var(--dur-fast) var(--ease-out),
             background-color var(--dur-fast) var(--ease-out),
             border-color var(--dur-fast) var(--ease-out),
             color var(--dur-fast) var(--ease-out);
  will-change:transform;
}
:where(.lab-btn,.scaf-step-btn,.stamp-btn,.choice-btn,.liate-tab,.switch-pill,.ear-act):active{
  transform:translate(1.5px,1.5px) scale(.975)!important;
  transition-duration:90ms!important;
}
:where(a,button,input,textarea,summary,[tabindex]):focus-visible{
  outline:2.5px solid var(--accent);
  outline-offset:3px;
}

/* ══ 4. iOS 级滑动指示胶囊（临界阻尼 0% 冲出，紧贴轨道丝滑刹停） ══ */
[data-slide-group]{
  position:relative;
  isolation:isolate;
}
:where(.mode-seg,.h-sample-seg,.atlas-mode,.ask-d-seg,.mv-seg,.drill-filters,.seg-bar,.c-mode-seg,.hf-view-seg)[data-slide-group]{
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
/* 当胶囊启用时，让激活项本身背景透明，由背后滑动胶囊承载底色 */
[data-slide-group].has-thumb > .is-on,
[data-slide-group].has-thumb > .is-cur{
  background:transparent!important;
  box-shadow:none!important;
  border-color:transparent!important;
}
/* 顶部导航专用滑块（白纸卡+硬阴影） */
.lab-nav[data-slide-group]{
  --thumb-bg:var(--lab-surface);
  --thumb-r:10px;
  --thumb-border:2px solid var(--line);
  --thumb-shadow:2px 2px 0 var(--line);
}
/* 分段器专用滑块 */
.drill-filters[data-slide-group],
.mv-seg[data-slide-group]{
  --thumb-bg:var(--accent);
  --thumb-r:8px;
}
.xa-night .drill-filters[data-slide-group],
.xa-night .mv-seg[data-slide-group]{
  --thumb-bg:var(--accent-deep);
}
.seg-bar[data-slide-group]{
  --thumb-bg:var(--s-accent);
  --thumb-r:8px;
}
.liate-tabs[data-slide-group]{
  --thumb-bg:var(--accent);
  --thumb-r:12px;
  --thumb-border:2px solid var(--line);
  --thumb-shadow:2px 2px 0 var(--line);
}
.xa-night .liate-tabs[data-slide-group]{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
/* 夜读模式下统一提升分段胶囊滑块对比度，避免融进深底轨道 */
.xa-night [data-slide-group]:not(.lab-nav):not(.stage-list):not(.seg-bar){
  --thumb-bg:var(--night-pill-bg,var(--accent-deep))!important;
  --thumb-border:1.5px solid color-mix(in srgb,var(--accent) 55%,transparent);
}

/* ══ 5. 通用平滑折展容器（临界阻尼 Grid Row 0fr -> 1fr，永不下冲切边！） ══ */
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
  transform:translateZ(0);
}
.smooth-fold.is-open{
  grid-template-rows:1fr;
  opacity:1;
}

/* ══ 6. 视口入场微浮现（温和错峰，绝不卡白） ══ */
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

/* ══ 8. 通用关键帧：克制盖章落墨 / 原地微压回弹 / 错误轻晃 / 徽章弹出 ══ */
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
  from{opacity:0;transform:translateY(8px) scale(.96)}
  to{opacity:1;transform:translateY(0) scale(1)}
}
.is-shaking{animation:lab-shake-no 380ms var(--ease-out)}

/* ══ 9. 通用鼠标 / Apple Pencil / 滚轮横向拖轨 + 双向柔边羽化（严禁挂在带边框外盒上） ══ */
[data-drag-scroll]{cursor:grab}
[data-drag-scroll].is-dragging{
  cursor:grabbing;user-select:none;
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

/* ══ 10. Learn 纸感自定义提示气泡（替代丑陋的原生 OS title 弹窗） ══ */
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

/* Toast 弹簧进出 */
.lab-toast{
  transition:opacity 200ms var(--ease-out),transform var(--dur-spring) var(--ease-spring)!important;
}

@media (prefers-reduced-motion:reduce){
  .m-reveal{opacity:1!important;transform:none!important}
  html[data-vt-radial="on"]::view-transition-new(root){animation:none!important}
  .ink-spark,.ink-ring{display:none!important}
}
`;

export const MOTION_JS = `
(function(){
  var MKEY="learn-motion";
  var MPKEY="learn-motion-prefs";
  var MODES=["snappy","gentle","off"];
  var MLABELS={snappy:"✦ 灵动",gentle:"○ 柔和",off:"— 无动效"};

  function prefersReduced(){
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  }
  function getMode(){
    try{
      var s=localStorage.getItem(MKEY);
      if(s && MLABELS[s]) return s;
    }catch(e){}
    return prefersReduced()?"off":"snappy";
  }
  function getPrefs(){
    var def={radial:true,reveal:true,ribbon:true};
    try{
      var o=JSON.parse(localStorage.getItem(MPKEY)||"null");
      if(o && typeof o==="object"){
        if(typeof o.radial==="boolean") def.radial=o.radial;
        if(typeof o.reveal==="boolean") def.reveal=o.reveal;
        if(typeof o.ribbon==="boolean") def.ribbon=o.ribbon;
      }
    }catch(e){}
    return def;
  }
  function applyPrefs(p){
    document.documentElement.setAttribute("data-radial",p.radial?"on":"off");
    document.documentElement.setAttribute("data-reveal",p.reveal?"on":"off");
    document.documentElement.setAttribute("data-ribbon",p.ribbon?"on":"off");
  }
  function applyMode(m){
    document.documentElement.setAttribute("data-motion",m);
    if(m==="off"){
      document.querySelectorAll(".m-reveal:not(.is-in)").forEach(function(n){n.classList.add("is-in");});
    }
    document.querySelectorAll("[data-lab-motion]").forEach(function(b){
      b.textContent=MLABELS[m];
      b.setAttribute("aria-label","切换动效强度：当前 "+MLABELS[m]);
    });
    document.dispatchEvent(new CustomEvent("lab:motion",{detail:{mode:m,prefs:getPrefs()}}));
  }
  window.__labMotionMode=getMode;
  window.__labSetMotion=function(m){
    if(!MLABELS[m]) return;
    try{localStorage.setItem(MKEY,m);}catch(err){}
    applyMode(m);
  };
  window.__labMotionPrefs=getPrefs;
  window.__labSetMotionPref=function(key,val){
    var p=getPrefs();
    p[key]=!!val;
    try{localStorage.setItem(MPKEY,JSON.stringify(p));}catch(err){}
    applyPrefs(p);
    document.dispatchEvent(new CustomEvent("lab:motion",{detail:{mode:getMode(),prefs:p}}));
  };
  applyPrefs(getPrefs());
  applyMode(getMode());

  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-lab-motion]");
    if(!b) return;
    var cur=getMode();
    var next=MODES[(MODES.indexOf(cur)+1)%MODES.length];
    try{localStorage.setItem(MKEY,next);}catch(err){}
    applyMode(next);
    if(window.__labToast) window.__labToast("动效模式："+MLABELS[next]);
  });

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
    if(window.ResizeObserver){
      new ResizeObserver(function(){move(true);}).observe(group);
    }else{
      window.addEventListener("resize",function(){move(true);});
    }
  }
  window.__labInitSliders=function(root){
    (root||document).querySelectorAll("[data-slide-group]").forEach(installSlider);
  };
  window.__labSyncSlider=function(el){
    var g=el&&el.closest?el.closest("[data-slide-group]"):el;
    if(g&&g.__syncSlider) g.__syncSlider(false);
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
        [
          {transform:"translate3d("+dx+"px,"+dy+"px,0)"},
          {transform:"translate3d(0,0,0)"}
        ],
        {
          duration:getMode()==="gentle"?260:dur,
          easing:"cubic-bezier(.22,1,.36,1)"
        }
      );
    });
  };

  /* ── 3. 纸墨微粒庆祝（克制克制再克制；同时兼容数字坐标 (x,y) 与 DOM 元素） ── */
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

  /* ── 4. 真实二阶弹簧物理求解器（rAF，支持速度继承） ── */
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
    if(getMode()==="gentle"){k=380;d=36;}
    function tick(now){
      if(stopped) return;
      var dt=Math.min(0.032,(now-last)/1000);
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

  /* ── 5. 视口入场微浮现（首屏直接立显，滚入下方错峰浮现，快速跳转兜底不漏显） ── */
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
        if(r.top<=vh+60){
          markIn(n,idx++*35);
        }
      });
    }

    var vh=window.innerHeight||800;
    nodes.forEach(function(n){
      if(n.getBoundingClientRect().top<vh*0.98){
        markIn(n,0);
      }else{
        io.observe(n);
      }
    });
    window.addEventListener("scroll",sweep,{passive:true});
    window.addEventListener("resize",sweep,{passive:true});
    document.addEventListener("keydown",function(e){
      if(e.key==="End" || e.key==="PageDown") setTimeout(sweep,80);
    });
  }
  initReveals();

  /* ── 6. 鼠标 / Apple Pencil / 滚轮横向平滑拖轨（不干扰正常点击） ── */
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

  /* ── 7. 通用横滑轨双向柔边羽化（自动监听滚动、尺寸与动态子项更新） ── */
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
    if(window.ResizeObserver){
      new ResizeObserver(sync).observe(el);
    }
    if(window.MutationObserver){
      new MutationObserver(function(){requestAnimationFrame(sync);}).observe(el,{childList:true,subtree:false});
    }
    requestAnimationFrame(function(){requestAnimationFrame(sync);});
  }
  window.__labSyncScrollFades=function(root){
    (root||document).querySelectorAll("[data-scroll-fade]").forEach(function(el){
      installScrollFade(el);
      if(el.__syncScrollFade) el.__syncScrollFade();
    });
  };
  document.querySelectorAll("[data-scroll-fade]").forEach(installScrollFade);

  /* ── 8. Learn 纸感自定义提示气泡（零原生 OS title 弹窗，自动防出屏） ── */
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
})();
`;
