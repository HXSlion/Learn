/* ============================================================
   Learn Core · 全站统一 2D 相机视口引擎（Pan & Zoom Lightbox Engine）
   - 供 diagram.mjs（结构通路图）与 bio-visuals.mjs（高清双语图解/3D 剖面底图）按需共用
   - 彻底废除 overflow:auto 滚动容器 + 延迟改 width 导致的“开窗瞬移 / 滚动条闪动 / 无法拖拽”
   - 特性：
     1. 开窗前同步计算 fitScale 并落位（0px 瞬移、0 滚动条）
     2. 任意缩放倍率下支持鼠标左键 / 单指自由拖拽平移 + 软边界夹紧（永不拖丢）
     3. 滚轮 / 触控板捏合 / 移动端双指捏合以指针为中心无级缩放 + 空白区双击切放大/适应
     4. >6px 拖拽阈值 + 捕获期 click 抑制（拖拽绝不误点节点/标注）
     5. 仅在交互中启用 will-change:transform，停稳 70ms 后自动释放以保持矢量字锐利
     6. 完整 destroy() 生命周期，关窗零全局事件泄漏
   ============================================================ */

export const PAN_ZOOM_CSS = `
.pz-stage{
  position:relative;flex:1 1 auto;min-height:240px;overflow:hidden;
  background:var(--lab-surface-2);
  touch-action:none;-webkit-touch-callout:none;cursor:grab;
  -webkit-user-select:none;user-select:none;
  -webkit-tap-highlight-color:transparent;
}
.pz-stage.is-panning{cursor:grabbing}
.pz-world{
  position:absolute;left:0;top:0;transform-origin:0 0;
}
.pz-world.is-interacting:not(.pz-large){will-change:transform}
.pz-world.is-anim{
  transition:transform var(--dur-mid,220ms) var(--ease-apple,cubic-bezier(.22,1,.36,1));
}
.pz-world > svg,
.pz-world > .dg-svg,
.pz-world > .bv-svg{
  display:block;width:100%!important;height:100%!important;
  min-width:0!important;max-width:none!important;margin:0!important;
  transition:none!important;
}
.pz-world > .bv-img-box.is-modal-plate{
  width:100%;height:100%;margin:0;border:0;border-radius:calc(12px * var(--pz-ss,1));overflow:hidden;
  box-shadow:0 8px 28px rgba(15,23,42,.14);background:var(--lab-surface);
}
.pz-world > .bv-img-box.is-modal-plate .bv-img-stage{
  width:100%;height:100%;
}
.pz-world > .bv-img-box.is-modal-plate .bv-img-stage img{
  width:100%;height:100%;object-fit:contain;display:block;
  pointer-events:none;-webkit-user-drag:none;
}
.pz-world > .bv-img-box.is-modal-plate:not(.is-dark-invert) .bv-img-stage img{
  filter:none!important;
}
.pz-world .bv-pin{
  width:calc(20px * var(--pz-ss,1));
  height:calc(20px * var(--pz-ss,1));
  font-size:calc(10.5px * var(--pz-ss,1));
  border-width:calc(1.8px * var(--pz-ss,1));
}
@media (prefers-reduced-motion:reduce){
  .pz-world.is-anim{transition:none!important}
}
html[data-motion="off"] .pz-world.is-anim{transition:none!important}
`;

export const PAN_ZOOM_JS = `
(function(){
  if(window.__labPanZoom) return;

  function noMotion(){
    return document.documentElement.getAttribute("data-motion")==="off" ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  window.__labPanZoom=function(stage, world, opts){
    opts=opts||{};
    var natW=Math.max(120, Number(opts.natW||760));
    var natH=Math.max(80, Number(opts.natH||360));
    var minScale=Number(opts.minScale||0.45);
    var maxScale=Number(opts.maxScale||3.0);
    var maxFitScale=Number(opts.maxFitScale||1.35);
    var pad=Number(opts.pad!=null ? opts.pad : 24);
    var onChange=typeof opts.onChange==="function" ? opts.onChange : null;

    /* 只有全矢量、按比例排版的世界允许 ss < 1。位图与图解保留原始尺寸，
       但同样不把超预算的整张图强制提升为合成层。 */
    function computeSuperSample(w, h){
      var dpr=Math.max(1,window.devicePixelRatio || 1);
      var pixels=Math.max(w,h)*dpr;
      world.classList.toggle("pz-large",pixels>3600);
      if(opts.vectorWorld && pixels>3600) return 3584/pixels;
      return dpr>=2 ? 1 : Math.max(1, Math.min(2, Math.floor(2800/pixels*20)/20));
    }

    var ss=1, backingDpr;
    function syncWorldBacking(){
      /* 自适应 HTML 网格由 CSS 决定自然宽高，不能放大底布或写死测得的高度。 */
      if(opts.naturalLayout) return;
      backingDpr=window.devicePixelRatio;
      ss=computeSuperSample(natW, natH);
      world.style.width=(natW * ss).toFixed(1)+"px";
      world.style.height=(natH * ss).toFixed(1)+"px";
      world.style.setProperty("--pz-ss", String(ss));
    }
    syncWorldBacking();

    var scale=1, tx=0, ty=0, isAtFit=true;
    var settleTimer=0, inputFrame=0, animationFrame=0, animationEnd=0;
    var suppressUntil=0;
    var pointers=new Map();
    var singleDrag=null;
    var pinch=null;

    /* 首次 fit 必须同步。之后尺寸由观察器维护，只有需要指针锚点时才刷新屏幕原点。 */
    var view={w:stage.clientWidth, h:stage.clientHeight};
    var origin=null;
    function invalidateOrigin(){ origin=null; }
    function stageOrigin(){
      return origin || (origin=stage.getBoundingClientRect());
    }
    function viewSize(){
      return {w:Math.max(200,view.w || 640), h:Math.max(160,view.h || 380)};
    }

    function clampPos(nx, ny, s){
      var vs=viewSize();
      var sw=natW*s, sh=natH*s;
      var keepX=Math.min(sw*0.45, Math.max(96, vs.w*0.24));
      var keepY=Math.min(sh*0.45, Math.max(76, vs.h*0.24));
      var minTx=keepX - sw, maxTx=vs.w - keepX;
      var minTy=keepY - sh, maxTy=vs.h - keepY;
      return {
        x: Math.max(minTx, Math.min(maxTx, nx)),
        y: Math.max(minTy, Math.min(maxTy, ny))
      };
    }

    function settle(){
      clearTimeout(settleTimer);
      settleTimer=setTimeout(function(){
        if(inputFrame) return;
        world.classList.remove("is-interacting");
        stage.classList.remove("is-interacting");
        invalidateOrigin();
        if(opts.onSettle) opts.onSettle();
      }, 70);
    }

    /* 仅在 CSS 推镜期间跟踪合成矩阵。新手势接管画面所在位置，不能从终点起拖。 */
    function visibleState(){
      var m=new DOMMatrixReadOnly(getComputedStyle(world).transform);
      return {scale:m.a*ss, tx:m.e, ty:m.f};
    }
    function interrupt(defer){
      if(!animationFrame) return;
      var current=visibleState();
      scale=current.scale; tx=current.tx; ty=current.ty;
      isAtFit=false;
      cancelAnimationFrame(animationFrame);
      animationFrame=0;
      if(!defer) apply(false);
    }
    function follow(){
      var current=visibleState();
      if(performance.now()<animationEnd && (Math.abs(current.scale-scale)>.0001 ||
          Math.abs(current.tx-tx)>.05 || Math.abs(current.ty-ty)>.05)){
        if(opts.onFrame) opts.onFrame(current.scale,current.tx,current.ty,view);
        animationFrame=requestAnimationFrame(follow);
      }else{
        animationFrame=0;
        world.classList.remove("is-anim");
        if(opts.onFrame) opts.onFrame(scale,tx,ty,view);
        settle();
      }
    }

    /* 输入按事件顺序在逻辑坐标中累积，只合并写屏。按钮、恢复和末帧仍可同步提交。 */
    function queueInput(){
      if(!inputFrame) inputFrame=requestAnimationFrame(flushInput);
    }
    function flushInput(){
      if(inputFrame) apply(false);
    }
    function apply(animate){
      cancelAnimationFrame(inputFrame);
      cancelAnimationFrame(animationFrame);
      inputFrame=animationFrame=0;
      var wantAnim=!!(animate && !noMotion());
      world.classList.toggle("is-anim", wantAnim);
      if(!world.classList.contains("is-interacting")){
        world.classList.add("is-interacting");
        stage.classList.add("is-interacting");
      }
      /* 全程单一 2D translate+scale 语法（按逻辑 scale / ss 输出），杜绝 translate3d↔translate 停手 0.5px 抖动 */
      var cssScale=scale / ss;
      world.style.transform="translate("+tx.toFixed(2)+"px,"+ty.toFixed(2)+"px) scale("+cssScale.toFixed(5)+")";
      if(wantAnim){
        clearTimeout(settleTimer);
        animationEnd=performance.now()+500;
        animationFrame=requestAnimationFrame(follow);
      }else{
        if(opts.onFrame) opts.onFrame(scale,tx,ty,view);
        settle();
      }
      if(onChange) onChange(scale, tx, ty);
    }

    function effectiveMinScale(){
      var vs=viewSize();
      var availW=Math.max(120, vs.w - pad*2);
      var availH=Math.max(100, vs.h - pad*2);
      var rawFit=Math.min(availW/natW, availH/natH);
      return Math.min(minScale, Math.max(0.2, Math.floor(rawFit*900)/1000));
    }

    function computeFit(){
      // 支持带 HUD 的视口。双击放大判定和回中必须使用同一全览基准。
      if(opts.fitState){
        var state=opts.fitState();
        return {s:state.scale,x:state.tx,y:state.ty};
      }
      var vs=viewSize();
      var availW=Math.max(120, vs.w - pad*2);
      var availH=Math.max(100, vs.h - pad*2);
      var lo=effectiveMinScale();
      var s=Math.min(availW/natW, availH/natH, maxFitScale);
      s=Math.max(lo, Math.min(maxScale, Math.round(s*1000)/1000));
      return {
        s: s,
        x: (vs.w - natW*s)/2,
        y: (vs.h - natH*s)/2
      };
    }

    function fit(animate){
      var f=computeFit();
      scale=f.s;
      tx=f.x;
      ty=f.y;
      isAtFit=true;
      apply(animate);
    }

    function zoomAt(nextScale, ax, ay, animate, defer){
      var lo=effectiveMinScale();
      var s1=Math.max(lo, Math.min(maxScale, Math.round(nextScale*1000)/1000));
      var vs=viewSize();
      var px=(ax==null) ? vs.w/2 : ax;
      var py=(ay==null) ? vs.h/2 : ay;
      var wx=(px - tx)/scale;
      var wy=(py - ty)/scale;
      var c=clampPos(px - wx*s1, py - wy*s1, s1);
      scale=s1;
      tx=c.x;
      ty=c.y;
      isAtFit=false;
      if(defer) queueInput();
      else apply(animate);
    }

    function zoomBy(factor, animate){
      zoomAt(scale*factor, null, null, animate!==false);
    }

    /* 相机状态始终使用逻辑坐标，恢复捏合后的精度不经过 zoomAt 的取整。 */
    function boundedScale(s){
      return Math.max(effectiveMinScale(), Math.min(maxScale, s));
    }

    function setState(state, animate, defer){
      if(!state || ![state.scale, state.tx, state.ty].every(Number.isFinite)) return;
      scale=boundedScale(state.scale);
      var c=clampPos(state.tx, state.ty, scale);
      tx=c.x;
      ty=c.y;
      isAtFit=false;
      if(defer) queueInput();
      else apply(animate);
    }

    function focusPoint(worldX, worldY, targetScale, animate, defer){
      var vs=viewSize();
      var s=boundedScale(Number.isFinite(targetScale) ? targetScale : scale);
      setState({scale:s, tx:vs.w/2-worldX*s, ty:vs.h/2-worldY*s}, animate!==false, defer);
    }

    function focusRect(rect, options){
      if(!rect || !(rect.w>0 && rect.h>0)) return;
      options=options||{};
      var vs=viewSize();
      var p=options.padding!=null ? options.padding : options.pad;
      p=Number.isFinite(p) ? Math.max(0,p) : pad;
      var cap=Number.isFinite(options.maxScale) ? options.maxScale : maxScale;
      var s=Math.min((vs.w-2*p)/rect.w, (vs.h-2*p)/rect.h, cap);
      focusPoint(rect.x+rect.w/2, rect.y+rect.h/2, s, options.animate);
    }

    function setNaturalSize(w, h, refit){
      if(w>40 && h>40){
        natW=w; natH=h;
        syncWorldBacking();
        if(refit && typeof refit==="object") setState(refit,false);
        else if(refit) fit(false);
        else apply(false);
      }
    }

    function stagePt(e){
      var r=stageOrigin();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function onClickCapture(e){
      if(Date.now() < suppressUntil){
        e.preventDefault();
        e.stopPropagation();
      }
    }

    function onPointerDown(e){
      if(e.pointerType==="mouse" && e.button!==0) return;
      if(e.target && e.target.closest && e.target.closest("[data-pz-ignore]")) return;
      invalidateOrigin();
      interrupt(false);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if(pointers.size===1){
        /* 短窗只拦截上一手势派生的 click，新一次按下已是独立点击。 */
        suppressUntil=0;
        singleDrag={
          id: e.pointerId,
          sx: e.clientX,
          sy: e.clientY,
          tx0: tx,
          ty0: ty,
          moved: false
        };
        pinch=null;
      }else if(pointers.size===2){
        var pts=Array.from(pointers.values());
        var rect=stageOrigin();
        var mx=(pts[0].x + pts[1].x)/2 - rect.left;
        var my=(pts[0].y + pts[1].y)/2 - rect.top;
        var dist=Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        pinch={
          dist0: dist,
          s0: scale,
          mx0: mx,
          my0: my,
          wx0: (mx - tx)/scale,
          wy0: (my - ty)/scale
        };
        singleDrag=null;
        suppressUntil=Date.now()+240;
        stage.classList.add("is-panning");
      }
    }

    function onPointerMove(e){
      if(!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if(pinch && pointers.size>=2){
        var pts=Array.from(pointers.values());
        var rect=stageOrigin();
        var mx=(pts[0].x + pts[1].x)/2 - rect.left;
        var my=(pts[0].y + pts[1].y)/2 - rect.top;
        var dist=Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        var s1=Math.max(effectiveMinScale(), Math.min(maxScale, pinch.s0 * (dist / pinch.dist0)));
        var c=clampPos(mx - pinch.wx0*s1, my - pinch.wy0*s1, s1);
        scale=s1; tx=c.x; ty=c.y;
        isAtFit=false;
        queueInput();
        return;
      }

      if(singleDrag && e.pointerId===singleDrag.id){
        var dx=e.clientX - singleDrag.sx;
        var dy=e.clientY - singleDrag.sy;
        if(!singleDrag.moved && Math.hypot(dx, dy) > 6){
          singleDrag.moved=true;
          stage.classList.add("is-panning");
        }
        if(singleDrag.moved){
          var c2=clampPos(singleDrag.tx0 + dx, singleDrag.ty0 + dy, scale);
          tx=c2.x; ty=c2.y;
          isAtFit=false;
          queueInput();
        }
      }
    }

    function onPointerEnd(e){
      if(!pointers.has(e.pointerId)) return;
      flushInput();
      pointers.delete(e.pointerId);
      if(singleDrag && e.pointerId===singleDrag.id) singleDrag=null;
      if(pointers.size < 2) pinch=null;
      if(pointers.size===0){
        if(stage.classList.contains("is-panning")) suppressUntil=Date.now()+120;
        stage.classList.remove("is-panning");
      }
    }

    function onWheel(e){
      e.preventDefault();
      interrupt(true);
      var pt=stagePt(e);
      if(e.ctrlKey || e.metaKey){
        var factorCtrl=Math.exp(-Math.max(-180, Math.min(180, e.deltaY)) * 0.008);
        zoomAt(scale * factorCtrl, pt.x, pt.y, false, true);
        return;
      }
      var isTrackpadPan=(e.deltaMode===0 && Math.abs(e.deltaX) > 1);
      if(isTrackpadPan){
        var c=clampPos(tx - e.deltaX, ty - e.deltaY, scale);
        tx=c.x; ty=c.y;
        isAtFit=false;
        queueInput();
        return;
      }
      var normDy=(e.deltaMode===1) ? e.deltaY * 28 : e.deltaY;
      var clamped=Math.max(-180, Math.min(180, normDy));
      var factor=Math.exp(-clamped * 0.0018);
      zoomAt(scale * factor, pt.x, pt.y, false, true);
    }

    function onDblClick(e){
      if(e.target && e.target.closest && e.target.closest("button,[data-dg-node],[data-bv-pin],[data-bv-lbl],[data-sci-mask]")) return;
      var f=computeFit();
      var pt=stagePt(e);
      if(Math.abs(scale - f.s) > 0.14){
        fit(true);
      }else{
        zoomAt(Math.min(maxScale, Math.max(f.s * 1.65, 1.55)), pt.x, pt.y, true);
      }
    }

    function onResize(entries){
      invalidateOrigin();
      if(!opts.naturalLayout && backingDpr!==window.devicePixelRatio){
        syncWorldBacking();
        apply(false);
      }
      var rect=entries[0] && entries[0].contentRect;
      var w=rect ? Math.round(rect.width) : stage.clientWidth;
      var h=rect ? Math.round(rect.height) : stage.clientHeight;
      if(view.w===w && view.h===h) return;
      view={w:w,h:h};
      if(isAtFit){
        fit(false);
        return;
      }
      var c=clampPos(tx, ty, scale);
      tx=c.x; ty=c.y;
      apply(false);
    }

    stage.addEventListener("click", onClickCapture, true);
    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("dblclick", onDblClick);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    var viewport=window.visualViewport;
    function resize(){
      if(typeof ResizeObserver==="undefined" || (!opts.naturalLayout && backingDpr!==window.devicePixelRatio)) onResize([]);
      else invalidateOrigin();
    }
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", invalidateOrigin, true);
    if(viewport){
      viewport.addEventListener("scroll", invalidateOrigin);
      viewport.addEventListener("resize", invalidateOrigin);
    }

    var ro=null;
    if(typeof ResizeObserver!=="undefined"){
      ro=new ResizeObserver(onResize);
      ro.observe(stage);
    }

    /* 同步完成首次适应落位（在弹窗 is-open 前执行，确保 0px 瞬移） */
    if(opts.initialState) setState(opts.initialState,false);
    else fit(false);

    return {
      fit: function(anim){ fit(anim!==false); },
      zoomBy: zoomBy,
      zoomAt: zoomAt,
      setState: setState,
      focusPoint: focusPoint,
      flushInput: flushInput,
      interrupt: function(){ interrupt(false); },
      focusRect: focusRect,
      setNaturalSize: setNaturalSize,
      getState: function(){ return { scale: scale, tx: tx, ty: ty }; },
      destroy: function(){
        clearTimeout(settleTimer);
        cancelAnimationFrame(inputFrame);
        cancelAnimationFrame(animationFrame);
        world.classList.remove("is-interacting","is-anim");
        stage.classList.remove("is-interacting","is-panning");
        stage.removeEventListener("click", onClickCapture, true);
        stage.removeEventListener("pointerdown", onPointerDown);
        stage.removeEventListener("wheel", onWheel);
        stage.removeEventListener("dblclick", onDblClick);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerEnd);
        window.removeEventListener("pointercancel", onPointerEnd);
        window.removeEventListener("resize", resize);
        window.removeEventListener("scroll", invalidateOrigin, true);
        if(viewport){
          viewport.removeEventListener("scroll", invalidateOrigin);
          viewport.removeEventListener("resize", invalidateOrigin);
        }
        if(ro) ro.disconnect();
      }
    };
  };
})();
`;
