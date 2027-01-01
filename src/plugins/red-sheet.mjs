/* ============================================================
   Learn Plugin · 红板撕膜盲背（L2 随时可用）
   - 自动覆盖正文中所有 <strong> 重点与 .fx 核心公式块，0 改旧 content.json
   - 受本课 redsheet 开关控制，关闭时撤下遮罩和入口
   - 点按单条向右撕膜揭开，全部过关触发微粒庆祝
   ============================================================ */

export const RED_SHEET_CSS = `
body.pl-no-redsheet .redsheet-ctrl,
body.pl-no-redsheet #cloze-mini-bar,
body.mv-alt #cloze-mini-bar,
body:has(#mv-scroll.is-on[data-read-mode="starmap"]) #cloze-mini-bar{display:none!important}
.cloze-counter{font:800 12px var(--sans);color:var(--ink2);font-variant-numeric:tabular-nums}

#lesson-blocks.is-cloze strong[data-cloze]{
  position:relative;display:inline-block;cursor:pointer;
  padding:0 5px;border-radius:6px;vertical-align:baseline;
  background:var(--primary-bg);color:var(--primary-ink);
  border:1.5px dashed transparent;
  transition:border-color var(--dur-mid),background var(--dur-mid);
}
#lesson-blocks.is-cloze .tip strong[data-cloze],
#lesson-blocks.is-cloze .card.recap strong[data-cloze]{
  background:rgba(255,255,255,.18);color:var(--on-accent);
}
#lesson-blocks.is-cloze strong[data-cloze]::after{
  content:"";position:absolute;inset:-2px;border-radius:6px;
  background:repeating-linear-gradient(-45deg,#B5322A 0 6px,#9A241D 6px 12px);
  border:1.5px solid var(--line);
  clip-path:inset(0 0 0 0 round 5px);
  transition:clip-path 360ms var(--ease-fold),opacity 220ms var(--ease-out);
  transition-delay:var(--cloze-delay,0ms);
  pointer-events:none;
}
.xa-night #lesson-blocks.is-cloze strong[data-cloze]::after{
  background:repeating-linear-gradient(-45deg,#C4893D 0 6px,#A46E29 6px 12px);
}
#lesson-blocks.is-cloze strong[data-cloze]:hover:not(.is-peek)::after{
  clip-path:inset(0 0 0 12% round 5px);
}
#lesson-blocks.is-cloze strong[data-cloze].is-peek{border-color:var(--xa-mark)}
#lesson-blocks.is-cloze strong[data-cloze].is-peek::after{
  clip-path:inset(0 0 0 100% round 5px);opacity:0;transition-delay:0ms;
}

/* 核心公式块整片红膜滑揭（排除例题答案内已折叠的小推导） */
#lesson-blocks.is-cloze .fx[data-cloze]{
  position:relative;cursor:pointer;overflow:hidden;
  transition:border-color var(--dur-mid);
}
#lesson-blocks.is-cloze .fx[data-cloze]::before{
  content:"点此向右掀开红膜检验公式 →";
  position:absolute;inset:0;z-index:4;
  display:grid;place-items:center;
  font:800 13.5px var(--sans);color:#FFF7E8;letter-spacing:.08em;
  background:repeating-linear-gradient(-45deg,rgba(181,50,42,.95) 0 10px,rgba(154,36,29,.95) 10px 20px);
  clip-path:inset(0 0 0 0);
  transition:clip-path 420ms var(--ease-fold),opacity 240ms var(--ease-out);
}
.xa-night #lesson-blocks.is-cloze .fx[data-cloze]::before{
  color:#12101A;
  background:repeating-linear-gradient(-45deg,rgba(196,137,61,.95) 0 10px,rgba(164,110,41,.95) 10px 20px);
}
#lesson-blocks.is-cloze .fx[data-cloze]:hover:not(.is-peek)::before{
  clip-path:inset(0 0 0 6%);
}
#lesson-blocks.is-cloze .fx[data-cloze].is-peek{border-style:dashed;border-color:var(--accent)}
#lesson-blocks.is-cloze .fx[data-cloze].is-peek::before{
  clip-path:inset(0 0 0 100%);opacity:0;pointer-events:none;
}
`;

export const RED_SHEET_JS = `
(function(){
  var host=document.getElementById("lesson-blocks");
  var btnCloze=document.getElementById("btn-cloze");
  var btnPeekAll=document.getElementById("btn-peek-all");
  var btnHideAll=document.getElementById("btn-hide-all");
  var btnClozeExit=document.getElementById("btn-cloze-exit");
  var miniBar=document.getElementById("cloze-mini-bar");
  var counter=document.getElementById("cloze-counter");
  if(!host || !btnCloze) return;

  var selector="strong, .card > .fx, .xa-theorem > .fx";
  var targets=[];
  var oldTabIndex=new WeakMap();
  function visible(el){
    if(el.closest('button, [role="button"], [hidden], [inert], [aria-hidden="true"], .scratch-wrap, .pinned-strip, .ask-foot-bar, .smooth-fold:not(.is-open), details:not([open]) > :not(summary), .is-closing')) return false;
    return el.getClientRects().length && getComputedStyle(el).visibility==="visible" &&
      (!el.checkVisibility || el.checkVisibility({opacityProperty:true}));
  }
  function syncTargets(){
    var next=host.classList.contains("is-cloze") ? Array.from(host.querySelectorAll(selector)).filter(visible) : [];
    var current=new Set(next);
    targets.forEach(function(el){
      if(current.has(el)) return;
      el.removeAttribute("data-cloze");
      el.style.removeProperty("--cloze-delay");
      el.classList.remove("is-peek");
      var prev=oldTabIndex.get(el);
      if(prev===null) el.removeAttribute("tabindex");
      else el.setAttribute("tabindex",prev);
      oldTabIndex.delete(el);
    });
    next.forEach(function(el,i){
      if(oldTabIndex.has(el)) return;
      oldTabIndex.set(el,el.getAttribute("tabindex"));
      el.setAttribute("data-cloze","");
      el.setAttribute("tabindex","0");
      el.style.setProperty("--cloze-delay",(Math.min(i,12)*16)+"ms");
    });
    targets=next;
    updateCount();
  }
  var frame=0;
  function scheduleSync(){
    if(!frame && host.classList.contains("is-cloze")){
      frame=requestAnimationFrame(function(){frame=0;syncTargets();});
    }
  }
  var observer=new MutationObserver(scheduleSync);

  function updateCount(){
    if(!counter) return;
    if(!host.classList.contains("is-cloze")){
      counter.textContent="";
      counter.style.display="none";
      return;
    }
    counter.style.display="inline";
    var peeked=targets.filter(function(el){return el.classList.contains("is-peek");}).length;
    counter.textContent="已撕膜 "+peeked+" / "+targets.length;
  }

  function setCloze(on, restoring){
    observer.disconnect();
    host.classList.toggle("is-cloze",on);
    btnCloze.setAttribute("aria-pressed",on?"true":"false");
    var st=btnCloze.querySelector(".lhub-state");
    if(st){
      st.textContent=on?"已开启":"已关闭";
    }else{
      btnCloze.innerHTML=(window.__learnIcon?window.__learnIcon("eyeOff"):"")+(on?" 退出红板盲背":" 红板盲背");
    }
    if(miniBar){
      miniBar.hidden=!on;
    }else{
      if(btnPeekAll) btnPeekAll.style.display=on?"inline-flex":"none";
      if(btnHideAll) btnHideAll.style.display=on?"inline-flex":"none";
    }
    if(on){
      observer.observe(host,{subtree:true,childList:true,attributes:true,attributeFilter:["class","open","hidden","aria-hidden","style","inert"]});
      observer.observe(document.body,{attributes:true,attributeFilter:["class"]});
      if(!restoring && window.__learnToast) window.__learnToast("已覆上红胶片，点击任意遮挡撕膜检验");
    }else{
      var toast=document.querySelector(".lab-toast.on");
      if(toast && toast.textContent && toast.textContent.indexOf("红胶片")>=0) toast.classList.remove("on");
    }
    syncTargets();
    document.dispatchEvent(new Event("learn:hub-sync"));
  }
  var courseId=window.__LEARN_META?.courseId;
  var suspended=null;
  function syncRedSheet(plugins){
    var off=plugins.redsheet===false;
    document.body.classList.toggle("pl-no-redsheet",off);
    btnCloze.disabled=off || document.body.classList.contains("mv-alt");
    if(btnCloze.disabled && host.classList.contains("is-cloze")){
      // 只恢复被开关暂停的盲背，不把普通阅读自动切成红板。
      if(off) suspended=new Set(targets.filter(function(el){return el.classList.contains("is-peek");}));
      setCloze(false);
    }else if(!btnCloze.disabled && suspended){
      setCloze(true,true);
      targets.forEach(function(el){if(suspended.has(el)) el.classList.add("is-peek");});
      suspended=null;
      updateCount();
    }else scheduleSync();
  }
  btnCloze.addEventListener("click",function(){
    if(!btnCloze.disabled) setCloze(!host.classList.contains("is-cloze"));
  });
  if(btnClozeExit){
    btnClozeExit.addEventListener("click",function(){
      if(host.classList.contains("is-cloze")) setCloze(false);
    });
  }
  function refreshRedSheet(){syncRedSheet(window.LearnStore.getPlugins(courseId));}
  document.addEventListener("learn:view",refreshRedSheet);
  window.LearnStore.watchPlugins(courseId,syncRedSheet);
  window.addEventListener("resize",scheduleSync);
  // 长卷自身也有入场动画，首次点击可能发生在父面板仍为透明时。
  (host.closest(".mv-pane") || host).addEventListener("animationend",scheduleSync);
  host.addEventListener("transitionend",scheduleSync);
  refreshRedSheet();

  host.addEventListener("click",function(e){
    if(!host.classList.contains("is-cloze")) return;
    var t=e.target.closest&&e.target.closest("[data-cloze]");
    if(!t || !visible(t)) return;
    t.style.setProperty("--cloze-delay","0ms");
    var nowPeek=t.classList.toggle("is-peek");
    updateCount();
    if(nowPeek && window.__labBurst && targets.length && targets.every(function(x){return x.classList.contains("is-peek");})){
      var r=t.getBoundingClientRect();
      window.__labBurst(r.left+r.width/2,r.top+r.height/2);
      if(window.__learnToast) window.__learnToast("本节全部关键点已盲背过关 ✓");
    }
  });
  host.addEventListener("keydown",function(e){
    if(!host.classList.contains("is-cloze")) return;
    if(e.key!=="Enter" && e.key!==" ") return;
    var t=e.target.closest&&e.target.closest("[data-cloze]");
    if(!t || !visible(t)) return;
    e.preventDefault();
    t.click();
  });
  if(btnPeekAll){
    btnPeekAll.addEventListener("click",function(){
      targets.forEach(function(el,i){el.style.setProperty("--cloze-delay",(Math.min(i,10)*12)+"ms");el.classList.add("is-peek");});
      updateCount();
    });
  }
  if(btnHideAll){
    btnHideAll.addEventListener("click",function(){
      targets.forEach(function(el,i){el.style.setProperty("--cloze-delay",(Math.min(i,10)*12)+"ms");el.classList.remove("is-peek");});
      updateCount();
    });
  }
  updateCount();
})();
`;
