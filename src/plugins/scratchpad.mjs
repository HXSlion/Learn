/* ============================================================
   Learn Plugin · 无阴影无限拖动方格草稿纸（L2 随时可用）
   - 零外阴影防止边缘裁切；笔色预览与实际画笔均自动同步 6 套白昼/夜读主题
   - 支持细/中/粗 + 荧光笔 + 整笔橡皮 + 空格/按钮无限拖动 + 弹簧回原点 + 加高
   - 按「节 + 例题」轻量保存笔迹至 localStorage（learn.scratch.v1）
   ============================================================ */

import { IC } from "../core/icons.mjs";

export const SCRATCHPAD_CSS = `
body.pl-no-scratch :is([data-scratch-toggle],.scratch-wrap,.scratch-fold,[data-wmode="pad"],[data-rv-wmode="pad"]){display:none!important}
.scratch-fold{margin-top:0}
.scratch-fold.is-open{margin-top:14px}
.scratch-wrap{
  border:2px solid var(--line);border-radius:14px;
  overflow:hidden;box-shadow:none;background:var(--lab-surface);
  -webkit-user-select:none;user-select:none;
  -webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
  -webkit-user-drag:none;
  transform:translateY(-5px) scale(.992);
  transition:transform var(--dur-fold) var(--ease-fold);
}
.scratch-wrap *{
  -webkit-user-select:none;user-select:none;
  -webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
}
.scratch-fold.is-open .scratch-wrap{transform:translateY(0) scale(1)}
.scratch-wrap.is-sweeping{animation:lab-shake-no 300ms var(--ease-out)}
.scratch-bar{
  display:flex;align-items:center;gap:6px;flex-wrap:wrap;
  padding:8px 10px;background:var(--lab-surface-2);border-bottom:2px solid var(--line);
  font:800 12px var(--sans);color:var(--ink);
}
.scratch-grp{
  display:inline-flex;align-items:center;gap:4px;
  padding-right:7px;border-right:1.5px solid var(--lab-border-soft);
}
.scratch-grp:last-child{border-right:0;padding-right:0;margin-left:auto}
/* 笔色预览严格绑定当前主题语义变量，6 套白昼/夜读主题全部 1:1 真实对应 */
.pen-swatch{
  --sw-c:var(--ink);
  width:20px;height:20px;border-radius:50%;border:2px solid var(--line);
  background:var(--sw-c);
  cursor:pointer;padding:0;touch-action:manipulation;
  transition:transform var(--dur-spring) var(--ease-bounce),outline-offset var(--dur-fast),background var(--dur-fast);
}
.pen-swatch[data-pen="ink"]{--sw-c:var(--ink)}
.pen-swatch[data-pen="accent"]{--sw-c:var(--accent)}
.pen-swatch[data-pen="mark"]{--sw-c:var(--xa-mark)}
.pen-swatch:hover{transform:scale(1.14)}
.pen-swatch.is-on{transform:scale(1.22);outline:2.5px solid var(--accent);outline-offset:2px}

.tool-chip{
  display:inline-flex;align-items:center;justify-content:center;gap:4px;
  height:27px;padding:0 7px;border:1.5px solid var(--lab-border-soft);border-radius:8px;
  background:var(--lab-surface);color:var(--ink2);font:800 11.5px/1 var(--sans);white-space:nowrap;
  cursor:pointer;touch-action:manipulation;
  transition:background var(--dur-fast),border-color var(--dur-fast),color var(--dur-fast);
}
.tool-chip:hover{border-color:var(--line);color:var(--ink)}
.tool-chip.is-on{background:var(--accent);color:var(--on-accent);border-color:var(--line)}
.xa-night .tool-chip.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}
.tool-chip .sz-dot{display:inline-block;border-radius:50%;background:currentColor}

.scratch-canvas-box{
  position:relative;height:248px;touch-action:none;cursor:crosshair;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
  background-color:var(--lab-surface);
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to bottom,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 28px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 28px);
  background-position:0 0;
  transition:height var(--dur-fold) var(--ease-fold);
}
.scratch-canvas-box.is-tall{height:400px}
.scratch-canvas-box.is-pan{cursor:grab}
.scratch-canvas-box.is-pan.is-panning{cursor:grabbing}
.scratch-canvas-box.is-erase{cursor:cell}
.scratch-canvas-box canvas{display:block;width:100%;height:100%;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.scratch-hud{
  position:absolute;left:12px;right:12px;bottom:8px;pointer-events:none;
  display:flex;justify-content:space-between;align-items:center;gap:8px;
  font:700 11.5px var(--sans);color:var(--ink2);opacity:.78;
}
.scratch-hud .pan-badge{
  pointer-events:auto;border:1.5px solid var(--line);border-radius:999px;
  padding:2px 9px;background:var(--lab-surface);color:var(--ink);
  font:800 11px var(--sans);cursor:pointer;display:none;touch-action:manipulation;
}
.scratch-hud .pan-badge.is-show{display:inline-flex;align-items:center;gap:4px;animation:lab-pop-in 180ms var(--ease-spring) both}

@media (max-width:600px){
  .scratch-bar{gap:6px 8px;padding:8px}
  .scratch-grp{border-right:0;padding-right:0}
  .scratch-grp:last-child{margin-left:0}
}
`;

export function scratchpadCoreHtml(id, { live = false } = {}) {
  return `<div class="scratch-wrap" id="${id}"${live ? " data-scratch-live" : ""}>
            <div class="scratch-bar">
              <div class="scratch-grp" role="group" aria-label="墨色">
                <button type="button" class="pen-swatch is-on" data-pen="ink" data-tip="主墨笔" aria-label="主墨笔"></button>
                <button type="button" class="pen-swatch" data-pen="accent" data-tip="强调笔" aria-label="强调笔"></button>
                <button type="button" class="pen-swatch" data-pen="mark" data-tip="批改笔" aria-label="批改笔"></button>
              </div>
              <div class="scratch-grp" role="group" aria-label="笔画粗细">
                <button type="button" class="tool-chip" data-size="1.6"><span class="sz-dot" style="width:4px;height:4px"></span>细</button>
                <button type="button" class="tool-chip is-on" data-size="2.8"><span class="sz-dot" style="width:7px;height:7px"></span>中</button>
                <button type="button" class="tool-chip" data-size="5.2"><span class="sz-dot" style="width:10px;height:10px"></span>粗</button>
                <button type="button" class="tool-chip" data-tool="hi">荧光</button>
              </div>
              <div class="scratch-grp" role="group" aria-label="交互工具">
                <button type="button" class="tool-chip is-on" data-tool="draw">✎ 写</button>
                <button type="button" class="tool-chip" data-tool="erase">⌫ 擦</button>
                <button type="button" class="tool-chip" data-tool="pan" data-tip="拖动画布（按住空格也可拖）">${IC("hand")} 拖动</button>
                <button type="button" class="tool-chip" data-pencil-only aria-pressed="false" data-tip="开启后仅手写笔作画，单指平移画布，自动屏蔽手掌误触">${IC("pen")} 仅笔写</button>
              </div>
              <div class="scratch-grp">
                <button type="button" class="tool-chip" data-scratch-tall="${id}">⇕ 加高</button>
                <button type="button" class="tool-chip" data-scratch-undo="${id}">撤销</button>
                <button type="button" class="tool-chip" data-scratch-clear="${id}">清空</button>
              </div>
            </div>
            <div class="scratch-canvas-box">
              <canvas></canvas>
              <div class="scratch-hud">
                <button type="button" class="pan-badge" data-scratch-home="${id}">⌖ 回到原点 (<span data-pan-xy>0, 0</span>)</button>
                <span data-scratch-hint>直接演算 · 按住空格或点「拖动」平移画布</span>
              </div>
            </div>
          </div>`;
}

export function scratchpadHtml(id) {
  return `<div class="smooth-fold scratch-fold" id="${id}-fold">
        <div class="smooth-fold-in">
          ${scratchpadCoreHtml(id)}
        </div>
      </div>`;
}

const SCRATCH_LIVE_TPL = JSON.stringify(scratchpadCoreHtml("__PAD_ID__", { live: true })).replace(/</g, "\\u003c");

export const SCRATCHPAD_JS = `
(function(){
  var SKEY="learn.scratch.v1";
  var PENCIL_KEY="learn.scratch.pencilOnly";
  var LESSON_ID=(window.__LEARN_META&&window.__LEARN_META.lessonId)||location.pathname;
  var lessonCourse=window.__LEARN_META?.courseId;
  function scratchEnabled(courseId=lessonCourse){
    return window.LearnStore.getPlugins(courseId).scratch!==false;
  }
  window.__learnScratchEnabled=scratchEnabled;
  function syncScratch(enabled){
    if(!enabled) document.querySelectorAll(".scratch-wrap").forEach(function(wrap){
      wrap._stopScratch?.();
    });
    document.body.classList.toggle("pl-no-scratch",!enabled);
    document.querySelectorAll("[data-scratch-toggle]").forEach(function(btn){
      btn.disabled=!enabled;
      if(!enabled){
        btn.classList.remove("is-accent");
        btn.textContent="✎ 拉出草稿纸";
        document.getElementById(btn.dataset.scratchToggle+"-fold")?.classList.remove("is-open");
      }
    });
    return enabled;
  }
  // 换题不产生存储事件，复盘台在渲染新题前也走同一条显隐路径。
  window.__learnSyncScratch=function(courseId){
    return syncScratch(scratchEnabled(courseId));
  };
  window.__learnWatchScratch=function(scopeProvider,apply){
    var initial=typeof scopeProvider==="function"?scopeProvider():scopeProvider;
    var enabled=window.__learnSyncScratch(initial);
    if(apply) apply(enabled);
    return window.LearnStore.watchPlugins(scopeProvider,function(plugins){
      var next=syncScratch(plugins.scratch!==false);
      if(apply) apply(next);
    });
  };
  // 考试和复盘稍后由各自的宿主注册，不能再叠加全局订阅。
  if(lessonCourse) window.__learnWatchScratch(lessonCourse);
  function readPencilPref(){
    try{return localStorage.getItem(PENCIL_KEY);}catch(e){return null;}
  }
  function savePencilPref(val){
    try{localStorage.setItem(PENCIL_KEY,val);}catch(e){}
  }

  function loadPadStrokes(padId){
    try{
      var all=JSON.parse(localStorage.getItem(SKEY)||"{}")||{};
      var arr=all[LESSON_ID+"::"+padId];
      return Array.isArray(arr)?arr:[];
    }catch(e){return [];}
  }
  function savePadStrokes(padId, strokes){
    try{
      var all=JSON.parse(localStorage.getItem(SKEY)||"{}")||{};
      var k=LESSON_ID+"::"+padId;
      if(!strokes.length) delete all[k];
      else all[k]=strokes.slice(-80);
      localStorage.setItem(SKEY,JSON.stringify(all));
    }catch(e){}
  }

  function readLivePalette(){
    var cs=getComputedStyle(document.body);
    var night=document.body.classList.contains("xa-night");
    return {
      ink:(cs.getPropertyValue("--ink")||"").trim()||(night?"#EDE6D6":"#1D1B3A"),
      accent:(cs.getPropertyValue("--accent")||"").trim()||(night?"#B69BD9":"#15776F"),
      mark:(cs.getPropertyValue("--xa-mark")||"").trim()||(night?"#F6C177":"#B5322A"),
      hi:night?"rgba(246,193,119,0.34)":"rgba(255,199,71,0.42)"
    };
  }

  function initScratch(wrap,courseId=lessonCourse){
    if(!wrap || !scratchEnabled(courseId)) return;
    if(wrap._inited){wrap._resize();return;}
    wrap._inited=true;
    var padId=wrap.id||"pad";
    var box=wrap.querySelector(".scratch-canvas-box");
    var canvas=box.querySelector("canvas");
    var ctx=canvas.getContext("2d");
    var homeBtn=wrap.querySelector("[data-scratch-home]");
    var xyEl=wrap.querySelector("[data-pan-xy]");
    var hintEl=wrap.querySelector("[data-scratch-hint]");
    var pencilBtn=wrap.querySelector("[data-pencil-only]");
    var strokes=loadPadStrokes(padId);
    var cur=null, pen="ink", penSize=2.8, mode="draw";
    var panX=0, panY=0, panning=false, panStart=null, spaceDown=false;
    var activePid=null, penDown=false, lastPenUp=0, pencilToastShown=false;
    var pencilOnly=readPencilPref()==="on";

    function syncPencilUi(){
      if(pencilBtn){
        pencilBtn.classList.toggle("is-on",pencilOnly);
        pencilBtn.setAttribute("aria-pressed",pencilOnly?"true":"false");
      }
      if(hintEl){
        hintEl.textContent=pencilOnly?"仅笔写 · 手写笔演算，单指拖画布（自动防掌触）":"直接演算 · 按住空格或点「拖动」平移画布";
      }
    }
    syncPencilUi();

    /* 四层 WebKit/iPadOS 防误选护盾：仅拦 canvas 的 touch/gesture，工具栏按钮保持原生点击 */
    function blockDefault(e){e.preventDefault();}
    canvas.addEventListener("touchstart",blockDefault,{passive:false});
    canvas.addEventListener("touchmove",blockDefault,{passive:false});
    canvas.addEventListener("gesturestart",blockDefault,{passive:false});
    canvas.addEventListener("gesturechange",blockDefault,{passive:false});
    wrap.addEventListener("selectstart",blockDefault);
    wrap.addEventListener("contextmenu",blockDefault);

    function syncGridBg(){
      var gx=((panX%112)+112)%112, gy=((panY%112)+112)%112;
      var sx=((panX%28)+28)%28, sy=((panY%28)+28)%28;
      box.style.backgroundPosition=gx+"px "+gy+"px,"+gx+"px "+gy+"px,"+sx+"px "+sy+"px,"+sx+"px "+sy+"px";
      if(homeBtn) homeBtn.classList.toggle("is-show",Math.hypot(panX,panY)>6);
      if(xyEl) xyEl.textContent=Math.round(-panX)+", "+Math.round(-panY);
    }
    function syncCursor(){
      var isPan=mode==="pan" || spaceDown;
      box.classList.toggle("is-pan",isPan);
      box.classList.toggle("is-panning",isPan && panning);
      box.classList.toggle("is-erase",!isPan && mode==="erase");
    }
    function resize(){
      var r=box.getBoundingClientRect();
      if(r.width<10) return;
      var dpr=Math.min(window.devicePixelRatio||1,2);
      canvas.width=Math.max(1,Math.floor(r.width*dpr));
      canvas.height=Math.max(1,Math.floor(r.height*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0);
      redraw();
    }
    wrap._resize=resize;
    function redraw(){
      var r=box.getBoundingClientRect();
      ctx.clearRect(0,0,r.width,r.height);
      var pal=readLivePalette();
      ctx.save();
      ctx.translate(panX,panY);
      ctx.lineCap="round";ctx.lineJoin="round";
      strokes.forEach(function(s){
        if(!s.pts || s.pts.length<1) return;
        ctx.strokeStyle=s.hi?pal.hi:(pal[s.pen]||pal.ink);
        ctx.lineWidth=s.size||2.8;
        ctx.beginPath();
        ctx.moveTo(s.pts[0][0],s.pts[0][1]);
        if(s.pts.length===1){
          ctx.lineTo(s.pts[0][0]+0.1,s.pts[0][1]+0.1);
        }else{
          for(var i=1;i<s.pts.length;i++) ctx.lineTo(s.pts[i][0],s.pts[i][1]);
        }
        ctx.stroke();
      });
      ctx.restore();
    }
    function worldPt(e){
      var r=canvas.getBoundingClientRect();
      return [Math.round((e.clientX-r.left-panX)*10)/10,Math.round((e.clientY-r.top-panY)*10)/10];
    }
    function eraseAt(wx,wy){
      var hit=false;
      for(var i=strokes.length-1;i>=0;i--){
        var pts=strokes[i].pts;
        var rad=Math.max(12,(strokes[i].size||3)*1.6);
        for(var j=0;j<pts.length;j++){
          if(Math.hypot(pts[j][0]-wx,pts[j][1]-wy)<=rad){
            strokes.splice(i,1);hit=true;break;
          }
        }
      }
      if(hit){redraw();savePadStrokes(padId,strokes);}
    }

    function clearStraySelection(){
      try{
        var sel=window.getSelection && window.getSelection();
        if(sel && sel.rangeCount) sel.removeAllRanges();
      }catch(err){}
    }
    function isPalmTouch(e){
      if(e.pointerType!=="touch") return false;
      /* 1. 手写笔正在落笔或提笔后 350ms 掌托静默窗内，屏蔽全部触控 */
      if(penDown || (performance.now()-lastPenUp)<350) return true;
      /* 2. 非主触点（多指/手掌次接触点）屏蔽 */
      if(e.isPrimary===false) return true;
      /* 3. iPadOS 正常成人指尖接触直径为 40–65px，仅过滤真实大面积手掌 (>110px) */
      if((e.width && e.width>110) || (e.height && e.height>110)) return true;
      return false;
    }
    function appendPoint(e){
      var p=worldPt(e);
      if(cur.erasing){eraseAt(p[0],p[1]);return;}
      var last=cur.pts[cur.pts.length-1];
      if(!last || Math.hypot(p[0]-last[0],p[1]-last[1])>=1.2){
        cur.pts.push(p);
      }
    }

    canvas.addEventListener("pointerdown",function(e){
      if(!scratchEnabled(courseId)) return;
      e.preventDefault();
      clearStraySelection();
      if(e.pointerType==="mouse" && e.button!==0 && e.button!==1) return;

      /* Apple Pencil 优先：首次落笔自动开启「仅笔写」并压制并发掌触 */
      if(e.pointerType==="pen"){
        penDown=true;
        if(!pencilOnly && readPencilPref()!=="off"){
          pencilOnly=true;
          savePencilPref("on");
          syncPencilUi();
          if(!pencilToastShown && window.__learnToast){
            pencilToastShown=true;
            window.__learnToast("已切为「仅笔写」：手写笔作画，单指平移画布");
          }
        }
        /* 若此时有手指正在平移，让手写笔立刻接管 */
        if(panning){panning=false;panStart=null;activePid=null;}
      }else if(e.pointerType==="touch"){
        if(isPalmTouch(e)) return;
        if(activePid!==null && activePid!==e.pointerId) return;
      }else{
        if(activePid!==null && activePid!==e.pointerId) return;
      }

      activePid=e.pointerId;
      if(canvas.setPointerCapture) try{canvas.setPointerCapture(e.pointerId);}catch(err){}

      var fingerPan=(e.pointerType==="touch" && pencilOnly);
      if(fingerPan || mode==="pan" || spaceDown || e.button===1){
        panning=true;panStart={x:e.clientX-panX,y:e.clientY-panY};syncCursor();return;
      }
      var p=worldPt(e);
      if(mode==="erase"){cur={erasing:true};eraseAt(p[0],p[1]);return;}
      cur={pen:pen,hi:mode==="hi",size:mode==="hi"?14:penSize,pts:[p]};
      strokes.push(cur);redraw();
    },{passive:false});

    canvas.addEventListener("pointermove",function(e){
      if(e.pointerId!==activePid) return;
      e.preventDefault();
      if(panning && panStart){
        panX=e.clientX-panStart.x;panY=e.clientY-panStart.y;syncGridBg();redraw();return;
      }
      if(!cur) return;
      var evs=(typeof e.getCoalescedEvents==="function" && e.getCoalescedEvents())||null;
      if(evs && evs.length){
        for(var i=0;i<evs.length;i++) appendPoint(evs[i]);
      }else{
        appendPoint(e);
      }
      redraw();
    },{passive:false});

    function end(e){
      if(e && e.pointerType==="pen"){penDown=false;lastPenUp=performance.now();}
      if(e && activePid!==null && e.pointerId!==activePid) return;
      if(cur && !cur.erasing && cur.pts && cur.pts.length) savePadStrokes(padId,strokes);
      cur=null;panning=false;panStart=null;activePid=null;syncCursor();
    }
    wrap._stopScratch=function(){
      if(activePid!==null && canvas.hasPointerCapture?.(activePid)) canvas.releasePointerCapture(activePid);
      penDown=spaceDown=overCanvas=false;
      end(); // 收好正在书写的一笔，保留画布和本地记录
    };
    canvas.addEventListener("pointerup",end);
    canvas.addEventListener("pointercancel",end);

    if(pencilBtn){
      pencilBtn.addEventListener("click",function(){
        pencilOnly=!pencilOnly;
        savePencilPref(pencilOnly?"on":"off");
        syncPencilUi();
        if(window.__learnToast){
          window.__learnToast(pencilOnly?"已开启「仅笔写」：单指平移，自动防掌触":"已允许手指直接书写");
        }
      });
    }

    function setTool(next){
      mode=next;
      wrap.querySelectorAll("[data-tool]").forEach(function(b){b.classList.toggle("is-on",b.getAttribute("data-tool")===mode);});
      syncCursor();
    }
    wrap.querySelectorAll("[data-pen]").forEach(function(b){
      b.addEventListener("click",function(){
        pen=b.getAttribute("data-pen");
        wrap.querySelectorAll("[data-pen]").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(mode!=="draw") setTool("draw");
      });
    });
    wrap.querySelectorAll("[data-size]").forEach(function(b){
      b.addEventListener("click",function(){
        penSize=Number(b.getAttribute("data-size"));
        wrap.querySelectorAll("[data-size]").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(mode!=="draw") setTool("draw");
      });
    });
    wrap.querySelectorAll("[data-tool]").forEach(function(b){
      b.addEventListener("click",function(){setTool(b.getAttribute("data-tool"));});
    });
    wrap.querySelector("[data-scratch-tall]").addEventListener("click",function(e){
      var on=box.classList.toggle("is-tall");
      e.currentTarget.classList.toggle("is-on",on);
      e.currentTarget.textContent=on?"⇕ 收矮":"⇕ 加高";
      setTimeout(resize,60);setTimeout(resize,380);
    });
    if(homeBtn){
      homeBtn.addEventListener("click",function(){
        var sx=panX, sy=panY;
        if(window.__labSpring){
          window.__labSpring({
            from:1,to:0,stiffness:320,damping:26,
            onUpdate:function(k){panX=sx*k;panY=sy*k;syncGridBg();redraw();},
            onComplete:function(){panX=0;panY=0;syncGridBg();redraw();}
          });
        }else{panX=0;panY=0;syncGridBg();redraw();}
      });
    }
    wrap.querySelector("[data-scratch-undo]").addEventListener("click",function(){
      if(!scratchEnabled(courseId)) return;
      strokes.pop();redraw();savePadStrokes(padId,strokes);
    });
    wrap.querySelector("[data-scratch-clear]").addEventListener("click",function(){
      if(!scratchEnabled(courseId)) return;
      strokes=[];redraw();savePadStrokes(padId,strokes);
      wrap.classList.remove("is-sweeping");void wrap.offsetWidth;wrap.classList.add("is-sweeping");
    });
    var overCanvas=false;
    box.addEventListener("pointerenter",function(){overCanvas=true;});
    box.addEventListener("pointerleave",function(){overCanvas=false;});
    // 复盘换题时旧画布会被移出文档，须同时释放挂在全局的监听。
    var lifetime=new AbortController();
    var options={signal:lifetime.signal};
    wrap._disposeScratch=function(){
      wrap._stopScratch();
      lifetime.abort();
    };
    window.addEventListener("keydown",function(e){
      if(e.code==="Space" && overCanvas && (wrap.closest(".is-open") || wrap.hasAttribute("data-scratch-live"))){
        e.preventDefault();spaceDown=true;syncCursor();
      }
    },options);
    window.addEventListener("keyup",function(e){
      if(e.code==="Space" && spaceDown){spaceDown=false;syncCursor();}
    },options);
    document.addEventListener("lab:theme",redraw,options);
    window.addEventListener("resize",resize,options);
    syncGridBg();
    setTimeout(resize,60);
    setTimeout(resize,380);
  }
  window.__learnInitScratch=initScratch;
  window.__learnMountScratch=function(host, padId, courseId=lessonCourse){
    if(!host || !scratchEnabled(courseId)) return null;
    var safeId=String(padId||"pad").replace(/[^a-zA-Z0-9_-]/g,"_");
    var existing=host.querySelector(".scratch-wrap");
    if(existing && existing.id===safeId){
      initScratch(existing,courseId);
      return existing;
    }
    existing?._disposeScratch?.();
    host.innerHTML=(${SCRATCH_LIVE_TPL}).replace(/__PAD_ID__/g,safeId);
    var wrap=host.querySelector(".scratch-wrap");
    if(wrap) initScratch(wrap,courseId);
    return wrap;
  };

  document.querySelectorAll("[data-scratch-toggle]").forEach(function(btn){
    btn.addEventListener("click",function(){
      if(!scratchEnabled(lessonCourse)) return;
      var id=btn.getAttribute("data-scratch-toggle");
      var fold=document.getElementById(id+"-fold");
      var wrap=document.getElementById(id);
      if(!fold || !wrap) return;
      var on=fold.classList.toggle("is-open");
      btn.classList.toggle("is-accent",on);
      btn.textContent=on?"✎ 收起草稿纸":"✎ 拉出草稿纸";
      if(on) initScratch(wrap);
    });
  });
})();
`;
