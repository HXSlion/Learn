/* ============================================================
   Learn · L3 插件：参数化活几何插图引擎（Living Figures Spec v1.0）
   严格遵守 PLUGIN-PROTOCOL.md §五 6 条数学画布铁律：
     1. 动态视野边界（xLim/yLim/rLim 实时反推，宽屏零断线）
     2. 梯度向量切向（零坐标轴奇点，水平/竖直轴零跳变）
     3. 点击拖拽 + 松手固定（禁用无条件 hover 跟随，PC/iPad/手机一致）
     4. 高分屏 DPR 同步与 resize 重绘
     5. 全 6 套白昼/夜读主题色板响应（监听 lab:theme）
     6. 仅在声明 livingFigure 能力的学案页按需内联，受 LearnStore.getPlugins().figure 控制
   ============================================================ */

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const LIVING_FIGURES_CSS = `
.fig-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px 22px;margin:20px 0;
}
.fig-head{
  display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:14px;
}
.fig-head h2{margin:0;font-size:19px}
.fig-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,.65fr);gap:16px;align-items:stretch}
.fig-canvas-wrap{
  position:relative;border:2px solid var(--line);border-radius:14px;overflow:hidden;
  background-color:var(--lab-surface);
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to bottom,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 28px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 28px);
  height:310px;touch-action:none;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
}
.fig-canvas-wrap canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.fig-panel{
  background:var(--lab-surface-2);border:2px solid var(--lab-border-soft);border-radius:14px;
  padding:15px 16px;display:flex;flex-direction:column;gap:12px;justify-content:space-between;
}
.fig-ctl label{display:flex;justify-content:space-between;font:800 13px var(--sans);color:var(--ink);margin-bottom:6px}
.fig-ctl label b{color:var(--accent);font-variant-numeric:tabular-nums}
.fig-ctl input[type="range"]{width:100%;accent-color:var(--accent);cursor:pointer}

.fig-kpi{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fig-kpi-box{background:var(--lab-surface);border:1.5px solid var(--line);border-radius:10px;padding:8px 10px}
.fig-kpi-box small{display:block;font:700 11px var(--sans);color:var(--ink2);margin-bottom:2px}
.fig-kpi-box b{font:800 15px/1.2 var(--round);color:var(--ink);font-variant-numeric:tabular-nums}
.fig-kpi-box.is-err b{color:var(--xa-mark)}
.fig-kpi-box.is-ok b{color:var(--accent)}

.fig-seg{
  display:inline-flex;padding:3px;gap:2px;flex-wrap:wrap;overflow:hidden;
  border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface-2);box-shadow:2px 2px 0 var(--line);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .fig-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.fig-seg button{
  border:0;border-radius:8px;background:transparent;
  color:var(--ink2);font:800 12px var(--sans);padding:6px 10px;cursor:pointer;
  touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
  transition:color var(--dur-fast);
}
.fig-seg button.is-on{color:var(--on-accent)!important}
.fig-legend{display:flex;gap:12px;flex-wrap:wrap;font:700 12px var(--sans);color:var(--ink2);margin-top:8px}
.fig-legend i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px}

[data-plugin-slot="figure"].is-plugin-off{display:none!important}
@media (max-width:900px){.fig-grid{grid-template-columns:minmax(0,1fr)}.fig-canvas-wrap{height:260px}}
@media (max-width:560px){.fig-card{padding:16px 14px}.fig-seg button{padding:6px 9px;font-size:11.5px}}
`;

export function renderLivingFigure(cfg, { K, rich }) {
  if (!cfg || !cfg.preset) return "";
  const preset = cfg.preset;

  if (preset === "euler") {
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="euler">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "活几何图 · 方向场与欧拉数值法")}</div>
          <h2>${rich(cfg.title || "$y' = x + y$：步长减半，误差为什么真的减半？")}</h2>
        </div>
        <button type="button" class="lab-btn is-ghost" data-eu-reset>重置初值 (0, 1)</button>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>精确解析解 ${K("y = (y_0+x_0+1)e^{x-x_0}-x-1")}</span>
            <span><i style="background:var(--primary)"></i>欧拉折线近似（按住拖动重设初值，松手固定）</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div class="fig-ctl">
              <label>步长 h <b data-eu-h-val>0.50</b></label>
              <input data-eu-h type="range" min="0.05" max="1.0" step="0.05" value="${esc(cfg.defaultH || "0.50")}">
            </div>
            <p style="margin:10px 0 0;font-size:13px;line-height:1.75;color:var(--ink2)">
              拖动步长 <b>1.00 → 0.50 → 0.25 → 0.10</b> 观察橙色折线逼近精确解；点击或拖动方格纸可切换初值点。
            </p>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok"><small>在 x₀+1 真值</small><b data-eu-exact>0</b></div>
            <div class="fig-kpi-box"><small>欧拉近似值</small><b data-eu-approx>0</b></div>
            <div class="fig-kpi-box is-err"><small>绝对误差 |E|</small><b data-eu-err>0</b></div>
            <div class="fig-kpi-box"><small>初值 (x₀, y₀)</small><b data-eu-init>(0.0, 1.0)</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  if (preset === "orthogonal") {
    const defFam = cfg.defaultFamily || "circle";
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="orthogonal" data-def-fam="${esc(defFam)}">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "活几何图 · 正交轨道 90° 透视")}</div>
          <h2>${rich(cfg.title || "点击或拖动画布任意点（松手即固定），实时验证夹角 = 90°")}</h2>
        </div>
        <div class="fig-seg" data-orth-seg data-slide-group role="group" aria-label="切换正交曲线族">
          <button type="button" class="${defFam === "circle" ? "is-on" : ""}" data-fam="circle">同心圆 ↔ 过原点直线</button>
          <button type="button" class="${defFam === "parab" ? "is-on" : ""}" data-fam="parab">抛物线 ↔ 椭圆族</button>
          <button type="button" class="${defFam === "hyper" ? "is-on" : ""}" data-fam="hyper">双曲线自正交</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>原曲线族 ${K("F(x,y)=k")}</span>
            <span><i style="background:var(--primary)"></i>正交轨道族</span>
            <span><i style="background:var(--xa-mark)"></i>交点双切线与 90° 直角方框</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div style="font:800 14px var(--round);color:var(--ink);margin-bottom:6px" data-orth-eq>圆族 x²+y²=r² ⊥ 直线族 y=mx</div>
            <p style="margin:0;font-size:13px;line-height:1.75;color:var(--ink2)" data-orth-desc>
              按住画布任意位置拖动交点，松手自动固定方便读数；即使扫过水平或竖直坐标轴，两条切线也始终保持严格 90°。
            </p>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box"><small>原族切线斜率 m₁</small><b data-orth-m1>-1.00</b></div>
            <div class="fig-kpi-box"><small>正交切线斜率 m₂</small><b data-orth-m2>1.00</b></div>
            <div class="fig-kpi-box is-ok" style="grid-column:1/-1"><small>正交判据 m₁ · m₂</small><b data-orth-prod>-1.000 ✓ 处处垂直 90°</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  if (preset === "riemann") {
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="riemann">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "活几何图 · 黎曼和动态面积逼近")}</div>
          <h2>${rich(cfg.title || "$\\int_0^2 (4 - x^2)\\,dx = \\frac{16}{3}$：切得越细，上下界如何夹逼真值？")}</h2>
        </div>
        <div class="fig-seg" data-rie-seg data-slide-group role="group" aria-label="取样端点">
          <button type="button" class="is-on" data-rule="left">左端点 Lₙ</button>
          <button type="button" data-rule="mid">中点 Mₙ</button>
          <button type="button" data-rule="right">右端点 Rₙ</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
        </div>
        <div class="fig-panel">
          <div class="fig-ctl">
            <label>矩形份数 n <b data-rie-n-val>${esc(cfg.defaultN || 6)}</b></label>
            <input data-rie-n type="range" min="2" max="50" step="1" value="${esc(cfg.defaultN || 6)}">
            <p style="margin:10px 0 0;font-size:13px;line-height:1.75;color:var(--ink2)">
              ${rich("因为 $4-x^2$ 在 $[0,2]$ 上单调递减，所以左端点永远高估、右端点永远低估，中点法则误差收敛快得多。")}
            </p>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok"><small>定积分真值 16/3</small><b>5.3333</b></div>
            <div class="fig-kpi-box"><small>当前黎曼和</small><b data-rie-sum>0</b></div>
            <div class="fig-kpi-box is-err" style="grid-column:1/-1"><small>与真值偏差</small><b data-rie-err>0</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  return "";
}

export const LIVING_FIGURES_JS = `
(function(){
  function syncVisibility(){
    var on=!window.LearnStore || window.LearnStore.getPlugins().figure!==false;
    document.querySelectorAll('[data-plugin-slot="figure"]').forEach(function(el){
      el.classList.toggle("is-plugin-off",!on);
    });
  }
  syncVisibility();

  function colors(){
    var cs=getComputedStyle(document.body);
    return {
      ink:cs.getPropertyValue("--ink").trim()||"#1D1B3A",
      ink2:cs.getPropertyValue("--ink2").trim()||"#5D5A82",
      accent:cs.getPropertyValue("--accent").trim()||"#15776F",
      primary:cs.getPropertyValue("--primary").trim()||"#FF6A3D",
      mark:cs.getPropertyValue("--xa-mark").trim()||"#B5322A",
      night:document.body.classList.contains("xa-night")
    };
  }
  function fitCanvas(cv){
    var r=cv.parentElement.getBoundingClientRect();
    var dpr=Math.min(window.devicePixelRatio||1,2);
    var w=Math.max(10,r.width), h=Math.max(10,r.height);
    cv.width=Math.floor(w*dpr);
    cv.height=Math.floor(h*dpr);
    var ctx=cv.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {ctx:ctx,w:w,h:h};
  }

  var redrawers=[];

  /* ── 1. Euler 方向场 ── */
  document.querySelectorAll('[data-fig-preset="euler"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    var hSlider=root.querySelector("[data-eu-h]");
    var x0=0, y0=1, drag=false;

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv), ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var xmin=-1, xmax=2.2, ymin=-1, ymax=5.5;
      var tx=function(x){return (x-xmin)/(xmax-xmin)*w;};
      var ty=function(y){return h-(y-ymin)/(ymax-ymin)*h;};
      var stepH=Number(hSlider.value);
      root.querySelector("[data-eu-h-val]").textContent=stepH.toFixed(2);
      root.querySelector("[data-eu-init]").textContent="("+x0.toFixed(1)+", "+y0.toFixed(1)+")";

      ctx.strokeStyle=c.ink2;ctx.globalAlpha=0.35;ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(0,ty(0));ctx.lineTo(w,ty(0));ctx.moveTo(tx(0),0);ctx.lineTo(tx(0),h);ctx.stroke();

      ctx.strokeStyle=c.ink2;ctx.globalAlpha=0.45;ctx.lineWidth=1.3;
      for(var gx=xmin+0.15;gx<=xmax;gx+=0.26){
        for(var gy=ymin+0.25;gy<=ymax;gy+=0.52){
          var sl=gx+gy;
          var dx=Math.cos(Math.atan(sl))*0.09, dy=Math.sin(Math.atan(sl))*0.09;
          ctx.beginPath();ctx.moveTo(tx(gx-dx),ty(gy-dy));ctx.lineTo(tx(gx+dx),ty(gy+dy));ctx.stroke();
        }
      }
      ctx.globalAlpha=1;

      var exact=function(x){return (y0+x0+1)*Math.exp(x-x0)-x-1;};
      ctx.strokeStyle=c.accent;ctx.lineWidth=3;
      ctx.beginPath();
      var started=false;
      for(var px=x0;px<=xmax;px+=0.02){
        var py=exact(px);
        if(py>ymax+2||py<ymin-2) break;
        if(!started){ctx.moveTo(tx(px),ty(py));started=true;}else ctx.lineTo(tx(px),ty(py));
      }
      ctx.stroke();

      ctx.strokeStyle=c.primary;ctx.lineWidth=2.6;
      var ex=x0, ey=y0, approxAt1=null;
      ctx.beginPath();ctx.moveTo(tx(ex),ty(ey));
      var pts=[[ex,ey]];
      var nSteps=Math.ceil((xmax-x0)/stepH)+1;
      for(var k=0;k<nSteps && ex<=xmax+stepH;k++){
        var slope=ex+ey;
        var nx=ex+stepH, ny=ey+stepH*slope;
        if(approxAt1===null && nx>=x0+1-1e-6){
          var t=(x0+1-ex)/stepH;
          approxAt1=ey+t*(ny-ey);
        }
        ex=nx;ey=ny;
        pts.push([ex,ey]);
        ctx.lineTo(tx(ex),ty(ey));
        if(ey>ymax+3||ey<ymin-3) break;
      }
      ctx.stroke();

      pts.forEach(function(p,idx){
        ctx.fillStyle=idx===0?c.mark:c.primary;
        ctx.strokeStyle=c.ink;ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(tx(p[0]),ty(p[1]),idx===0?5.5:3.8,0,Math.PI*2);ctx.fill();ctx.stroke();
      });

      var ex1=exact(x0+1);
      var ap1=approxAt1===null?ey:approxAt1;
      root.querySelector("[data-eu-exact]").textContent=ex1.toFixed(3);
      root.querySelector("[data-eu-approx]").textContent=ap1.toFixed(3);
      root.querySelector("[data-eu-err]").textContent=Math.abs(ex1-ap1).toFixed(3);
    }

    function move(e){
      var r=cv.getBoundingClientRect();
      x0=Math.max(-0.6,Math.min(1.0,-1+(e.clientX-r.left)/r.width*3.2));
      y0=Math.max(-0.2,Math.min(3.0,5.5-(e.clientY-r.top)/r.height*6.5));
      draw();
    }
    var activePid=null;
    function prevent(e){e.preventDefault();}
    cv.addEventListener("touchstart",prevent,{passive:false});
    cv.addEventListener("touchmove",prevent,{passive:false});
    cv.addEventListener("selectstart",prevent);
    cv.addEventListener("contextmenu",prevent);
    cv.addEventListener("pointerdown",function(e){
      e.preventDefault();
      if(activePid!==null && activePid!==e.pointerId) return;
      activePid=e.pointerId;drag=true;cv.style.cursor="grabbing";
      if(cv.setPointerCapture) try{cv.setPointerCapture(e.pointerId);}catch(err){}
      move(e);
    },{passive:false});
    cv.addEventListener("pointermove",function(e){if(drag && e.pointerId===activePid){e.preventDefault();move(e);}},{passive:false});
    function stop(e){if(e && activePid!==null && e.pointerId!==activePid) return;drag=false;activePid=null;cv.style.cursor="grab";}
    cv.addEventListener("pointerup",stop);cv.addEventListener("pointercancel",stop);
    hSlider.addEventListener("input",draw);
    root.querySelector("[data-eu-reset]").addEventListener("click",function(){x0=0;y0=1;hSlider.value="0.50";draw();});
    redrawers.push(draw);
  });

  /* ── 2. Orthogonal 正交轨道 ── */
  var ORTH_META={
    circle:{eq:"圆族 x²+y²=r²  ⊥  直线族 y=mx",desc:"圆的切线永远垂直于过圆心的半径直线。按住画布拖动（松手固定），即使拉到水平/竖直轴上，夹角也始终是严格 90°。"},
    parab:{eq:"抛物线族 y=kx²  ⊥  椭圆族 x²+2y²=C",desc:"Stewart 9.3 经典考题：消去 k=y/x² 得 y'=2y/x，取负倒数 y'=-x/(2y)，解出椭圆族 x²+2y²=C。按住拖动，松手固定。"},
    hyper:{eq:"双曲线族 y=k/x  ⊥  双曲线族 x²−y²=C",desc:"反比例曲线族的正交轨道是旋转 45° 的等轴双曲线族 x²−y²=C，按住拖动即可在每个交点验证严格 90°。"}
  };

  document.querySelectorAll('[data-fig-preset="orthogonal"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    var fam=root.getAttribute("data-def-fam")||"circle";
    var opx=1.2, opy=1.0, drag=false;

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv), ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var scale=Math.min(w,h)/5.6, cx=w/2, cy=h/2;
      var tx=function(x){return cx+x*scale;};
      var ty=function(y){return cy-y*scale;};
      var xLim=w/(2*scale)+0.6, yLim=h/(2*scale)+0.6;
      var rLim=Math.hypot(xLim,yLim)+0.5, sLim=Math.max(xLim,yLim)+0.6;

      function strokeParab(k){
        var step=Math.max(0.02,xLim/140), yClip=yLim*2.4;
        ctx.beginPath();var st=false;
        for(var px=-xLim;px<=xLim+step*0.5;px+=step){
          var cxp=Math.min(xLim,px), py=k*cxp*cxp;
          if(Math.abs(py)>yClip){st=false;continue;}
          if(!st){ctx.moveTo(tx(cxp),ty(py));st=true;}else ctx.lineTo(tx(cxp),ty(py));
        }
        ctx.stroke();
      }
      function strokeInvHyp(kh){
        var tMin=Math.max(0.03,Math.abs(kh)/(yLim+1.2));
        var step=Math.max(0.02,(xLim-tMin)/110);
        [-1,1].forEach(function(sgn){
          ctx.beginPath();var st=false;
          for(var t=tMin;t<=xLim+step*0.5;t+=step){
            var px=sgn*Math.min(xLim,t), py=kh/px;
            if(Math.abs(py)>yLim*2.4){st=false;continue;}
            if(!st){ctx.moveTo(tx(px),ty(py));st=true;}else ctx.lineTo(tx(px),ty(py));
          }
          ctx.stroke();
        });
      }
      function strokeEqHyp(Ch){
        if(Math.abs(Ch)<0.015){
          ctx.beginPath();
          ctx.moveTo(tx(-sLim),ty(-sLim));ctx.lineTo(tx(sLim),ty(sLim));
          ctx.moveTo(tx(-sLim),ty(sLim));ctx.lineTo(tx(sLim),ty(-sLim));
          ctx.stroke();return;
        }
        var step=Math.max(0.03,sLim/90);
        [-1,1].forEach(function(sgn){
          ctx.beginPath();var st=false;
          for(var s=-sLim;s<=sLim+step*0.5;s+=step){
            var sv=Math.min(sLim,s);
            var px=Ch>0?sgn*Math.sqrt(Ch+sv*sv):sv;
            var py=Ch>0?sv:sgn*Math.sqrt(-Ch+sv*sv);
            if(Math.abs(px)>xLim*1.6 || Math.abs(py)>yLim*1.6){st=false;continue;}
            if(!st){ctx.moveTo(tx(px),ty(py));st=true;}else ctx.lineTo(tx(px),ty(py));
          }
          ctx.stroke();
        });
      }

      ctx.strokeStyle=c.ink2;ctx.globalAlpha=0.35;ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(0,cy);ctx.lineTo(w,cy);ctx.moveTo(cx,0);ctx.lineTo(cx,h);ctx.stroke();

      ctx.globalAlpha=0.22;ctx.lineWidth=1.4;
      if(fam==="circle"){
        ctx.strokeStyle=c.accent;
        for(var rad0=0.6;rad0<=rLim;rad0+=0.65){ctx.beginPath();ctx.arc(cx,cy,rad0*scale,0,Math.PI*2);ctx.stroke();}
        ctx.strokeStyle=c.primary;
        for(var a=0;a<Math.PI;a+=Math.PI/6){
          ctx.beginPath();ctx.moveTo(tx(-rLim*Math.cos(a)),ty(-rLim*Math.sin(a)));ctx.lineTo(tx(rLim*Math.cos(a)),ty(rLim*Math.sin(a)));ctx.stroke();
        }
      }else if(fam==="parab"){
        ctx.strokeStyle=c.accent;[-1.2,-0.5,-0.18,0.18,0.5,1.2].forEach(strokeParab);
        ctx.strokeStyle=c.primary;[0.8,1.8,3.2,5.0,7.5,10.5].forEach(function(C){
          ctx.beginPath();ctx.ellipse(cx,cy,Math.sqrt(C)*scale,Math.sqrt(C/2)*scale,0,0,Math.PI*2);ctx.stroke();
        });
      }else{
        ctx.strokeStyle=c.accent;[-2.4,-1.2,-0.5,0.5,1.2,2.4].forEach(strokeInvHyp);
        ctx.strokeStyle=c.primary;[-4.0,-2.0,-0.8,0.8,2.0,4.0].forEach(strokeEqHyp);
      }

      ctx.globalAlpha=1;
      var x=opx, y=opy, dist=Math.hypot(x,y);
      if(dist<0.28){var ang=Math.atan2(y,x||0.001);x=Math.cos(ang)*0.28;y=Math.sin(ang)*0.28;dist=0.28;}
      var u1x=1, u1y=0, u2x=0, u2y=1;

      ctx.lineWidth=2.8;
      if(fam==="circle"){
        ctx.strokeStyle=c.accent;ctx.beginPath();ctx.arc(cx,cy,dist*scale,0,Math.PI*2);ctx.stroke();
        ctx.strokeStyle=c.primary;ctx.beginPath();ctx.moveTo(tx(-rLim*x/dist),ty(-rLim*y/dist));ctx.lineTo(tx(rLim*x/dist),ty(rLim*y/dist));ctx.stroke();
        u1x=-y/dist; u1y=x/dist; u2x=x/dist; u2y=y/dist;
      }else if(fam==="parab"){
        ctx.strokeStyle=c.accent;
        if(Math.abs(x)<0.018){ctx.beginPath();ctx.moveTo(tx(0),0);ctx.lineTo(tx(0),h);ctx.stroke();u1x=0;u1y=1;u2x=1;u2y=0;}
        else{strokeParab(y/(x*x));var l1=Math.hypot(x,2*y);u1x=x/l1;u1y=(2*y)/l1;u2x=(-2*y)/l1;u2y=x/l1;}
        var C=x*x+2*y*y;
        ctx.strokeStyle=c.primary;ctx.beginPath();ctx.ellipse(cx,cy,Math.sqrt(C)*scale,Math.sqrt(C/2)*scale,0,0,Math.PI*2);ctx.stroke();
      }else{
        ctx.strokeStyle=c.accent;
        if(Math.abs(x)<0.018||Math.abs(y)<0.018){ctx.beginPath();ctx.moveTo(0,cy);ctx.lineTo(w,cy);ctx.moveTo(cx,0);ctx.lineTo(cx,h);ctx.stroke();}
        else strokeInvHyp(x*y);
        ctx.strokeStyle=c.primary;strokeEqHyp(x*x-y*y);
        u1x=x/dist;u1y=-y/dist;u2x=y/dist;u2y=x/dist;
      }

      var len=0.65, sq=0.22;
      ctx.strokeStyle=c.mark;ctx.lineWidth=2;
      ctx.beginPath();
      ctx.moveTo(tx(x-u1x*len),ty(y-u1y*len));ctx.lineTo(tx(x+u1x*len),ty(y+u1y*len));
      ctx.moveTo(tx(x-u2x*len),ty(y-u2y*len));ctx.lineTo(tx(x+u2x*len),ty(y+u2y*len));
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx(x+u1x*sq),ty(y+u1y*sq));
      ctx.lineTo(tx(x+u1x*sq+u2x*sq),ty(y+u1y*sq+u2y*sq));
      ctx.lineTo(tx(x+u2x*sq),ty(y+u2y*sq));
      ctx.stroke();

      ctx.fillStyle=c.mark;ctx.strokeStyle=c.ink;ctx.lineWidth=1.8;
      ctx.beginPath();ctx.arc(tx(x),ty(y),5,0,Math.PI*2);ctx.fill();ctx.stroke();

      function fmtSlope(ux,uy){
        if(Math.abs(ux)<0.012) return "∞（竖直）";
        var m=uy/ux;
        if(Math.abs(m)<0.005) return "0.00（水平）";
        return m.toFixed(2);
      }
      var isAxis=Math.abs(u1x)<0.012||Math.abs(u2x)<0.012||Math.abs(u1y)<0.012||Math.abs(u2y)<0.012;
      root.querySelector("[data-orth-m1]").textContent=fmtSlope(u1x,u1y);
      root.querySelector("[data-orth-m2]").textContent=fmtSlope(u2x,u2y);
      root.querySelector("[data-orth-prod]").textContent=isAxis?"水平 ⊥ 竖直 ✓ 严格 90°":((u1y/u1x)*(u2y/u2x)).toFixed(3)+" ✓ 处处垂直 90°";
    }

    function move(e){
      var r=cv.getBoundingClientRect();
      var scale=Math.min(r.width,r.height)/5.6;
      opx=(e.clientX-r.left-r.width/2)/scale;
      opy=(r.height/2-(e.clientY-r.top))/scale;
      draw();
    }
    var activePid2=null;
    function prevent2(e){e.preventDefault();}
    cv.addEventListener("touchstart",prevent2,{passive:false});
    cv.addEventListener("touchmove",prevent2,{passive:false});
    cv.addEventListener("selectstart",prevent2);
    cv.addEventListener("contextmenu",prevent2);
    cv.addEventListener("pointerdown",function(e){
      e.preventDefault();
      if(activePid2!==null && activePid2!==e.pointerId) return;
      activePid2=e.pointerId;drag=true;cv.style.cursor="grabbing";
      if(cv.setPointerCapture) try{cv.setPointerCapture(e.pointerId);}catch(err){}
      move(e);
    },{passive:false});
    cv.addEventListener("pointermove",function(e){if(drag && e.pointerId===activePid2){e.preventDefault();move(e);}},{passive:false});
    function stop(e){if(e && activePid2!==null && e.pointerId!==activePid2) return;drag=false;activePid2=null;cv.style.cursor="grab";}
    cv.addEventListener("pointerup",stop);cv.addEventListener("pointercancel",stop);

    var seg=root.querySelector("[data-orth-seg]");
    if(seg){
      seg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-fam]");
        if(!b) return;
        fam=b.getAttribute("data-fam");
        seg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        root.querySelector("[data-orth-eq]").textContent=ORTH_META[fam].eq;
        root.querySelector("[data-orth-desc]").textContent=ORTH_META[fam].desc;
        draw();
      });
    }
    root.querySelector("[data-orth-eq]").textContent=ORTH_META[fam].eq;
    root.querySelector("[data-orth-desc]").textContent=ORTH_META[fam].desc;
    redrawers.push(draw);
  });

  /* ── 3. Riemann 黎曼和 ── */
  document.querySelectorAll('[data-fig-preset="riemann"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    var nSlider=root.querySelector("[data-rie-n]");
    var rule="left";

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv), ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var pad=34, pw=w-pad*2, ph=h-pad*2;
      var tx=function(x){return pad+(x/2.2)*pw;};
      var ty=function(y){return h-pad-(y/4.5)*ph;};
      var n=Number(nSlider.value);
      root.querySelector("[data-rie-n-val]").textContent=String(n);

      ctx.strokeStyle=c.ink;ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(pad,ty(0));ctx.lineTo(w-14,ty(0));ctx.moveTo(tx(0),14);ctx.lineTo(tx(0),ty(0));ctx.stroke();

      var dx=2/n, sum=0;
      for(var i=0;i<n;i++){
        var xL=i*dx, xR=(i+1)*dx;
        var xs=rule==="left"?xL:(rule==="right"?xR:(xL+xR)/2);
        var f=4-xs*xs;
        sum+=f*dx;
        var rx=tx(xL), rw=tx(xR)-rx, ry=ty(f), rh=ty(0)-ry;
        ctx.fillStyle=c.night?"rgba(182,155,217,0.24)":"rgba(21,119,111,0.18)";
        ctx.fillRect(rx,ry,rw,rh);
        ctx.strokeStyle=c.accent;ctx.lineWidth=n>25?1:1.8;
        ctx.strokeRect(rx,ry,rw,rh);
      }

      ctx.strokeStyle=c.primary;ctx.lineWidth=3;
      ctx.beginPath();
      for(var x=0;x<=2.05;x+=0.02){
        var y=4-x*x;
        if(x===0) ctx.moveTo(tx(x),ty(y)); else ctx.lineTo(tx(x),ty(y));
      }
      ctx.stroke();

      var exact=16/3, diff=sum-exact;
      root.querySelector("[data-rie-sum]").textContent=sum.toFixed(4);
      root.querySelector("[data-rie-err]").textContent=(diff>=0?"+":"")+diff.toFixed(4)+"（相对误差 "+(Math.abs(diff)/exact*100).toFixed(2)+"%）";
    }
    nSlider.addEventListener("input",draw);
    var seg=root.querySelector("[data-rie-seg]");
    if(seg){
      seg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-rule]");
        if(!b) return;
        rule=b.getAttribute("data-rule");
        seg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        draw();
      });
    }
    redrawers.push(draw);
  });

  function redrawAll(){redrawers.forEach(function(fn){fn();});}
  document.addEventListener("lab:theme",redrawAll);
  window.addEventListener("resize",redrawAll);
  setTimeout(redrawAll,50);
})();
`;
