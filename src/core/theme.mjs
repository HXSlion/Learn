/* ============================================================
   Learn · 昼夜与护眼主题引擎（Theme Engine）
   - 首屏防闪白早注脚本（EARLY_HYDRATE_SCRIPT）
   - 白昼默认主题 + 夜读默认主题独立绑定
   - 850ms 柔雾幕布 / 680ms 交叉溶解 View Transition
   - 过渡期点击/滚轮/按键自动 skipTransition() + elementFromPoint 穿透放行
   ============================================================ */

import { IC_RUNTIME_JS } from "./icons.mjs";
import { EARLY_MOTION_JS } from "./motion.mjs";
import { EYE_PALETTES, STYLE_PRESETS, STORE_RUNTIME_JS } from "./store.mjs";

const NIGHT_IDS = EYE_PALETTES.filter((p) => p.mode === "night").map((p) => p.id);

export const EARLY_HYDRATE_SCRIPT = `<script>${EARLY_MOTION_JS}try{if(localStorage.getItem("learn.bilingualHints")==="off")document.documentElement.dataset.glHints="off";var st=localStorage.getItem("learn-style");document.documentElement.setAttribute("data-style",st==="brutalist"?"brutalist":"editorial");var p=localStorage.getItem("learn-palette");var t=localStorage.getItem("learn-theme");var ns=${JSON.stringify(NIGHT_IDS)};if(!p)p=t==="night"?(localStorage.getItem("learn-last-night")||"rose"):(localStorage.getItem("learn-last-day")||"paper");document.body.setAttribute("data-palette",p);if(ns.indexOf(p)>=0||(!localStorage.getItem("learn-palette")&&t==="night"))document.body.classList.add("xa-night");var rd=JSON.parse(localStorage.getItem("learn-reading")||"null");if(rd){if(rd.fs)document.documentElement.style.setProperty("--read-fs",rd.fs);if(rd.w)document.documentElement.style.setProperty("--read-max",rd.w);if(rd.lh)document.documentElement.style.setProperty("--read-lh",rd.lh);}}catch(e){}</script>`;

export const THEME_RUNTIME_JS = `
${IC_RUNTIME_JS}
${STORE_RUNTIME_JS}
(function(){
  var KEY="learn-theme";
  var PKEY="learn-palette";
  var DAY_KEY="learn-last-day";
  var NIGHT_KEY="learn-last-night";
  var READ_KEY="learn-reading";
  const hintKey="learn.bilingualHints";
  function applyHints(on){
    document.documentElement.dataset.glHints=on?"on":"off";
    document.querySelectorAll("[data-gl-toggle]").forEach(b=>b.setAttribute("aria-pressed",String(on)));
    document.querySelectorAll("[data-gl-auto]").forEach(b=>{b.disabled=!on;b.inert=!on;});
    if(!on) document.dispatchEvent(new Event("learn:hints-off"));
  }
  applyHints(document.documentElement.dataset.glHints!=="off");
  document.querySelectorAll("[data-gl-toggle]").forEach(b=>b.addEventListener("click",()=>{
    const on=b.getAttribute("aria-pressed")!=="true";
    applyHints(on);
    try{localStorage.setItem(hintKey,on?"on":"off");}catch{window.__labToast?.("未能保存阅读偏好");}
  }));
  window.addEventListener("storage",e=>{
    if(!e.key || e.key===hintKey) applyHints(e.newValue!=="off");
  });
  var STYLE_KEY="learn-style";
  var PALS=${JSON.stringify(EYE_PALETTES)};
  var STYLES=${JSON.stringify(STYLE_PRESETS)};

  function getStyle(){
    var attr=document.documentElement.getAttribute("data-style");
    if(attr==="brutalist"||attr==="editorial") return attr;
    return window.LearnStore ? window.LearnStore.getStyle() : "editorial";
  }
  function findStyle(id){
    return STYLES.find(function(s){return s.id===id;})||STYLES[0];
  }
  function applyStyle(id){
    var v=id==="brutalist"?"brutalist":"editorial";
    document.documentElement.setAttribute("data-style",v);
    try{localStorage.setItem(STYLE_KEY,v);}catch(e){}
    document.querySelectorAll("[data-set-style]").forEach(function(b){
      var on=b.getAttribute("data-set-style")===v;
      b.classList.toggle("is-on",on);
      b.setAttribute("aria-pressed",on?"true":"false");
    });
    requestAnimationFrame(function(){
      document.querySelectorAll("[data-slide-group]").forEach(function(g){
        if(g.__syncSlider) g.__syncSlider(true);
      });
    });
    document.dispatchEvent(new CustomEvent("lab:style",{detail:{style:v}}));
    return v;
  }

  function findPal(id){
    var aliased=id==="ayu-mirage"?"oled-obsidian":(id==="one-dark"?"github-dark":id);
    return PALS.find(function(p){return p.id===aliased;})||PALS[0];
  }
  function getDayPal(){
    try{var s=localStorage.getItem(DAY_KEY);if(s && findPal(s).mode==="day") return s;}catch(e){}
    return "paper";
  }
  function getNightPal(){
    try{var s=localStorage.getItem(NIGHT_KEY);if(s && findPal(s).mode==="night") return s;}catch(e){}
    return "rose";
  }
  function getMode(){
    return document.body.classList.contains("xa-night")?"night":"day";
  }
  function currentPalette(){
    var cur=document.body.getAttribute("data-palette");
    if(cur) return findPal(cur);
    return getMode()==="night"?findPal(getNightPal()):findPal(getDayPal());
  }
  function getReading(){
    return window.LearnStore ? window.LearnStore.getReading() : {fs:"16px",w:"780px",lh:"1.85"};
  }
  function applyReading(r){
    var root=document.documentElement;
    root.style.setProperty("--read-fs",r.fs);
    root.style.setProperty("--read-max",r.w);
    root.style.setProperty("--read-lh",r.lh);
  }
  function paint(){
    var pal=currentPalette();
    var on=pal.mode==="night";
    var dayPal=findPal(getDayPal());
    var nightPal=findPal(getNightPal());
    document.querySelectorAll("[data-lab-theme],[data-theme-toggle]").forEach(function(b){
      b.setAttribute("aria-pressed",on?"true":"false");
      b.innerHTML=(on?window.__learnIcon("sun")+"<span>白昼</span>":window.__learnIcon("moon")+"<span>夜读</span>");
      b.setAttribute("aria-label",on?"切换到白昼默认主题："+dayPal.name:"切换到夜读默认主题："+nightPal.name);
    });
    document.querySelectorAll("[data-set-palette]").forEach(function(b){
      var match=b.getAttribute("data-set-palette")===pal.id;
      b.classList.toggle("is-on",match);
      b.setAttribute("aria-pressed",match?"true":"false");
    });
    document.querySelectorAll("[data-bind-day]").forEach(function(b){
      var match=b.getAttribute("data-bind-day")===dayPal.id;
      b.classList.toggle("is-bound",match);
      b.setAttribute("aria-pressed",match?"true":"false");
    });
    document.querySelectorAll("[data-bind-night]").forEach(function(b){
      var match=b.getAttribute("data-bind-night")===nightPal.id;
      b.classList.toggle("is-bound",match);
      b.setAttribute("aria-pressed",match?"true":"false");
    });
  }
  window.__learnToast=window.__labToast=function(msg, variant){
    var t=document.querySelector(".lab-toast");
    if(!t){t=document.createElement("div");t.className="lab-toast";document.body.appendChild(t);}
    var isErr=variant==="error";
    var isWarn=variant==="warn";
    t.classList.toggle("is-error",isErr);
    t.classList.toggle("is-warn",isWarn);
    t.setAttribute("role",isErr?"alert":"status");
    t.setAttribute("aria-live",isErr?"assertive":"polite");
    t.textContent=msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h=setTimeout(function(){t.classList.remove("on");},isErr?3200:1800);
  };

  var activeVt=null;
  var vtAttr="";
  var vtWatch=0;
  var vtGen=0;
  var pendingMode=null;
  function clearActiveVt(){
    if(vtWatch){clearTimeout(vtWatch);vtWatch=0;}
    pendingMode=null;
    if(!activeVt) return false;
    var vt=activeVt;
    activeVt=null;
    try{if(vt.skipTransition) vt.skipTransition();}catch(e){}
    if(vtAttr){document.documentElement.removeAttribute(vtAttr);vtAttr="";}
    document.documentElement.classList.remove("is-theme-snap");
    return true;
  }
  /* 昼夜过渡期间允许随时点击/滚轮/按键，立即收尾动画并放行交互 */
  window.addEventListener("pointerdown",function(e){
    if(!activeVt) return;
    var wasRoot=(e.target===document.documentElement || e.target===document.body);
    clearActiveVt();
    if(wasRoot && typeof e.clientX==="number"){
      var under=document.elementFromPoint(e.clientX,e.clientY);
      var hit=under && under.closest && under.closest("button,a,input,select,textarea,label,summary,[role='button'],[role='tab'],[role='switch']");
      if(hit){
        setTimeout(function(){
          if(hit.tagName==="INPUT" || hit.tagName==="TEXTAREA" || hit.tagName==="SELECT"){
            try{hit.focus({preventScroll:true});}catch(err){}
          }
          if(typeof hit.click==="function") hit.click();
        },0);
      }
    }
  },true);
  window.addEventListener("wheel",function(){if(activeVt) clearActiveVt();},{passive:true,capture:true});
  window.addEventListener("keydown",function(){if(activeVt) clearActiveVt();},true);

  window.__learnSetPalette=window.__labSetPalette=function(palId, triggerBtn, ev, opts){
    var pal=findPal(palId);
    var isNight=pal.mode==="night";
    var motion=window.__labMotionMode?window.__labMotionMode():"snappy";
    var mPrefs=window.__labMotionPrefs?window.__labMotionPrefs():{radial:true};
    var canVt=!!document.startViewTransition && motion!=="off" && !(opts&&opts.instant);
    var useRadial=canVt && mPrefs.radial;
    var useFade=canVt && !mPrefs.radial;
    var root=document.documentElement;
    if(clearActiveVt()){
      useRadial=false;
      useFade=false;
    }
    var myGen=++vtGen;
    var applied=false;
    pendingMode=isNight?"night":"day";
    var apply=function(){
      if(applied || myGen!==vtGen) return;
      applied=true;
      pendingMode=null;
      if(vtWatch){clearTimeout(vtWatch);vtWatch=0;}
      root.classList.add("is-theme-snap");
      document.body.setAttribute("data-palette",pal.id);
      document.body.classList.toggle("xa-night",isNight);
      try{
        localStorage.setItem(PKEY,pal.id);
        localStorage.setItem(KEY,isNight?"night":"day");
        if(!(opts && opts.keepBinding)){
          localStorage.setItem(isNight?NIGHT_KEY:DAY_KEY,pal.id);
        }
      }catch(e){}
      paint();
      document.dispatchEvent(new CustomEvent("lab:theme",{detail:{night:isNight,palette:pal.id,dayDefault:getDayPal(),nightDefault:getNightPal()}}));
      void root.offsetWidth;
    };
    function finishSnap(){
      requestAnimationFrame(function(){if(myGen===vtGen) root.classList.remove("is-theme-snap");});
    }
    function wireVt(vt, attr){
      activeVt=vt;
      vtAttr=attr;
      if(!applied){
        vtWatch=setTimeout(function(){
          vtWatch=0;
          if(applied || myGen!==vtGen) return;
          if(activeVt===vt) clearActiveVt();
          apply();
          finishSnap();
        },450);
      }
      if(vt && vt.updateCallbackDone && vt.updateCallbackDone.catch){
        vt.updateCallbackDone.catch(function(){
          if(!applied && myGen===vtGen){
            if(activeVt===vt) clearActiveVt();
            apply();
            finishSnap();
          }
        });
      }
      if(vt && vt.ready && vt.ready.catch) vt.ready.catch(function(){});
      if(vt && vt.finished){
        vt.finished.catch(function(){}).finally(function(){
          if(activeVt===vt){
            if(vtWatch){clearTimeout(vtWatch);vtWatch=0;}
            activeVt=null;vtAttr="";
          }
          if(myGen===vtGen){
            if(!applied) apply();
            root.removeAttribute(attr);
            finishSnap();
          }
        });
      }else{
        if(vtWatch){clearTimeout(vtWatch);vtWatch=0;}
        activeVt=null;vtAttr="";
        if(myGen===vtGen){
          if(!applied) apply();
          root.removeAttribute(attr);
          finishSnap();
        }
      }
    }
    if(useRadial){
      root.removeAttribute("data-vt-fade");
      root.setAttribute("data-vt-radial","on");
      try{
        wireVt(document.startViewTransition(apply),"data-vt-radial");
      }catch(e){activeVt=null;root.removeAttribute("data-vt-radial");apply();finishSnap();}
    }else if(useFade){
      root.removeAttribute("data-vt-radial");
      root.setAttribute("data-vt-fade","on");
      try{
        wireVt(document.startViewTransition(apply),"data-vt-fade");
      }catch(e){activeVt=null;root.removeAttribute("data-vt-fade");apply();finishSnap();}
    }else{
      apply();
      finishSnap();
    }
  };

  function toggleDayNight(triggerBtn, ev){
    var isNight=(pendingMode!==null ? pendingMode==="night" : getMode()==="night");
    var nextId=isNight?getDayPal():getNightPal();
    window.__learnSetPalette(nextId,triggerBtn,ev,{keepBinding:true});
  }

  window.__learnThemeApi=window.__labThemeApi={
    palettes:PALS,
    find:findPal,
    getMode:getMode,
    currentPalette:currentPalette,
    getDayDefault:getDayPal,
    getNightDefault:getNightPal,
    setDayDefault:function(id,btn,ev){
      if(findPal(id).mode!=="day") return;
      try{localStorage.setItem(DAY_KEY,id);}catch(e){}
      if(getMode()==="day") window.__learnSetPalette(id,btn,ev);
      else{paint();document.dispatchEvent(new CustomEvent("lab:theme",{detail:{night:true,palette:currentPalette().id,dayDefault:id,nightDefault:getNightPal()}}));}
    },
    setNightDefault:function(id,btn,ev){
      if(findPal(id).mode!=="night") return;
      try{localStorage.setItem(NIGHT_KEY,id);}catch(e){}
      if(getMode()==="night") window.__learnSetPalette(id,btn,ev);
      else{paint();document.dispatchEvent(new CustomEvent("lab:theme",{detail:{night:false,palette:currentPalette().id,dayDefault:getDayPal(),nightDefault:id}}));}
    },
    setMode:function(mode,btn,ev){
      var target=mode==="night"?getNightPal():getDayPal();
      window.__learnSetPalette(target,btn,ev,{keepBinding:true});
    },
    toggleDayNight:toggleDayNight,
    styles:STYLES,
    getStyle:getStyle,
    findStyle:findStyle,
    setStyle:applyStyle,
    getReading:getReading,
    setReading:function(patch){
      var next=window.LearnStore ? window.LearnStore.setReading(patch) : Object.assign(getReading(),patch||{});
      applyReading(next);
      document.dispatchEvent(new CustomEvent("lab:reading",{detail:next}));
      return next;
    }
  };

  applyReading(getReading());
  document.documentElement.setAttribute("data-style",getStyle());

  document.addEventListener("click",function(e){
    var setLink=e.target.closest&&e.target.closest("[data-open-settings]");
    if(setLink && !/settings\.html$/i.test(location.pathname) && !/plugin-guide\.html$/i.test(location.pathname)){
      try{sessionStorage.setItem("learn-settings-return",location.href);}catch(err){}
    }
    var stBtn=e.target.closest&&e.target.closest("[data-set-style]");
    if(stBtn){
      var nv=applyStyle(stBtn.getAttribute("data-set-style"));
      if(window.__learnToast) window.__learnToast("界面风格已切换为："+findStyle(nv).name);
      return;
    }
    var sp=e.target.closest&&e.target.closest("[data-set-palette]");
    if(sp){
      window.__learnSetPalette(sp.getAttribute("data-set-palette"),sp,e);
      return;
    }
    var b=e.target.closest&&e.target.closest("[data-lab-theme],[data-theme-toggle]");
    if(b) toggleDayNight(b, e);
  });
  paint();
})();
`;
