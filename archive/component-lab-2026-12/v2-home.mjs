import { IC, shell } from "./shared.mjs";
import { COURSES_DATA, DEFAULT_FOLDERS, SEARCH_POOL } from "./v2-courses-data.mjs";

/* ══════════════════════════════════════════════════════════════
   共享实时数学艺术画布引擎（纯原生 Canvas 2D · 零依赖 · 60fps · 白昼/夜读自适应）
   ══════════════════════════════════════════════════════════════ */
const LIVING_CANVAS_JS = `
function createLivingMathCanvas(canvas, getState){
  if(!canvas) return {redraw:function(){}};
  var ctx=canvas.getContext("2d");
  var mx=0.5, my=0.5, tx=0.5, ty=0.5;
  var t=0, raf=null;

  function palette(c){
    var night=document.body.classList.contains("xa-night");
    var cs=getComputedStyle(document.body);
    return {
      night:night,
      main:night?c.nightColor:c.color,
      accent:night?"#F6C177":c.accent,
      ink:cs.getPropertyValue("--ink").trim()||(night?"#E6DFCE":"#1D1B3A"),
      ink2:cs.getPropertyValue("--ink2").trim()||(night?"#9C93AE":"#5D5A82"),
      hi:night?"#C4A7E7":c.color
    };
  }

  function resize(){
    var host=canvas.parentElement;
    if(!host) return {w:600,h:400};
    var r=host.getBoundingClientRect();
    var dpr=Math.min(window.devicePixelRatio||1,2);
    var w=Math.max(10,Math.floor(r.width));
    var h=Math.max(10,Math.floor(r.height));
    if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr)){
      canvas.width=Math.floor(w*dpr);
      canvas.height=Math.floor(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {w:w,h:h};
  }

  function drawCalculus(w,h,p,time){
    var ox=w*0.44, aw=w*0.54, cy=h*0.54;
    ctx.lineWidth=1.25;
    for(var gx=ox;gx<w-16;gx+=28){
      for(var gy=26;gy<h-26;gy+=28){
        var nx=(gx-ox)/Math.max(1,aw)*4.2;
        var ny=(cy-gy)/Math.max(1,h)*3.2;
        var slope=Math.cos(nx+time*0.45)*0.95 - ny*0.32 + (mx-0.5)*0.4;
        var ang=Math.atan(slope);
        var len=7.5;
        var dx=Math.cos(ang)*len, dy=-Math.sin(ang)*len;
        ctx.strokeStyle=p.ink2;
        ctx.globalAlpha=p.night?0.24:0.20;
        ctx.beginPath();ctx.moveTo(gx-dx,gy-dy);ctx.lineTo(gx+dx,gy+dy);ctx.stroke();
      }
    }
    var curveY=function(u){
      return cy - Math.sin(u*3.6 + time*0.65)*h*0.19 - Math.cos(u*1.8 - time*0.3)*h*0.08;
    };
    var baseY=h*0.76;
    var cols=16, cw=aw/cols;
    for(var i=0;i<cols;i++){
      var u=(i+0.5)/cols;
      var yv=curveY(u);
      var rx=ox+i*cw;
      ctx.fillStyle=p.hi;ctx.globalAlpha=p.night?0.13:0.10;
      ctx.fillRect(rx+2,Math.min(yv,baseY),cw-4,Math.abs(baseY-yv));
      ctx.strokeStyle=p.hi;ctx.globalAlpha=p.night?0.34:0.26;ctx.lineWidth=1;
      ctx.strokeRect(rx+2,Math.min(yv,baseY),cw-4,Math.abs(baseY-yv));
    }
    ctx.globalAlpha=0.92;ctx.strokeStyle=p.hi;ctx.lineWidth=3;
    ctx.beginPath();
    for(var s=0;s<=1.01;s+=0.015){
      var px=ox+s*aw, py=curveY(s);
      if(s===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.stroke();
    var tu=Math.max(0.12,Math.min(0.88,0.22+mx*0.58));
    var tpx=ox+tu*aw, tpy=curveY(tu);
    var du=0.01;
    var dy=(curveY(tu+du)-curveY(tu-du))/(2*du*aw);
    var tlen=68;
    ctx.strokeStyle=p.accent;ctx.lineWidth=2.2;ctx.globalAlpha=0.9;
    ctx.beginPath();ctx.moveTo(tpx-tlen,tpy-dy*tlen);ctx.lineTo(tpx+tlen,tpy+dy*tlen);ctx.stroke();
    ctx.fillStyle=p.accent;ctx.strokeStyle=p.ink;ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(tpx,tpy,5.5,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.globalAlpha=1;
  }

  function drawLinalg(w,h,p,time){
    var cx=w*0.72, cy=h*0.52;
    var shear=0.38*Math.sin(time*0.7)+(mx-0.5)*0.42;
    var stretch=1.18+0.14*Math.cos(time*0.6)+(my-0.5)*0.2;
    var unit=Math.min(w,h)*0.11;
    var xf=function(x,y){
      return {x:cx+(x*stretch+y*shear)*unit, y:cy-(x*shear*0.7+y*(1/stretch+0.15))*unit};
    };
    ctx.lineWidth=1.15;
    for(var i=-4;i<=4;i++){
      ctx.strokeStyle=i===0?p.ink:p.hi;
      ctx.globalAlpha=i===0?(p.night?0.45:0.35):(p.night?0.22:0.18);
      var a=xf(i,-4), b=xf(i,4);
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
      var c1=xf(-4,i), d1=xf(4,i);
      ctx.beginPath();ctx.moveTo(c1.x,c1.y);ctx.lineTo(d1.x,d1.y);ctx.stroke();
    }
    ctx.strokeStyle=p.hi;ctx.lineWidth=2.4;ctx.globalAlpha=0.85;
    ctx.beginPath();
    for(var ang=0;ang<=Math.PI*2+0.08;ang+=0.08){
      var pt=xf(Math.cos(ang)*1.8,Math.sin(ang)*1.8);
      if(ang===0) ctx.moveTo(pt.x,pt.y); else ctx.lineTo(pt.x,pt.y);
    }
    ctx.closePath();ctx.stroke();
    var e1=xf(2.4,0.4), e2=xf(-0.4,2.2);
    function vec(end,col){
      ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=3;ctx.globalAlpha=0.95;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(end.x,end.y);ctx.stroke();
      ctx.beginPath();ctx.arc(end.x,end.y,5,0,Math.PI*2);ctx.fill();
    }
    vec(e1,p.accent);vec(e2,p.hi);
    ctx.globalAlpha=1;
  }

  function drawProb(w,h,p,time){
    var ox=w*0.42, aw=w*0.56, baseY=h*0.78;
    var curves=[
      {mu:0.36+Math.sin(time*0.5)*0.04, sig:0.13, amp:0.46, col:p.hi, fill:0.15},
      {mu:0.56+(mx-0.5)*0.12, sig:0.16, amp:0.38, col:p.accent, fill:0.14},
      {mu:0.72-Math.cos(time*0.4)*0.03, sig:0.11, amp:0.30, col:p.ink2, fill:0.08}
    ];
    ctx.strokeStyle=p.ink2;ctx.globalAlpha=0.3;ctx.lineWidth=1.2;
    ctx.beginPath();ctx.moveTo(ox,baseY);ctx.lineTo(ox+aw,baseY);ctx.stroke();
    curves.forEach(function(cv){
      ctx.beginPath();ctx.moveTo(ox,baseY);
      for(var s=0;s<=1.01;s+=0.012){
        var z=(s-cv.mu)/cv.sig;
        var y=baseY - Math.exp(-0.5*z*z)*h*cv.amp;
        ctx.lineTo(ox+s*aw,y);
      }
      ctx.lineTo(ox+aw,baseY);ctx.closePath();
      ctx.fillStyle=cv.col;ctx.globalAlpha=p.night?cv.fill*1.35:cv.fill;ctx.fill();
      ctx.strokeStyle=cv.col;ctx.globalAlpha=0.88;ctx.lineWidth=2.5;ctx.stroke();
    });
    for(var k=0;k<18;k++){
      var seed=(k*0.6180339)%1;
      var px=ox+(0.18+seed*0.66)*aw;
      var py=26+((time*38+k*41)%(baseY-34));
      ctx.fillStyle=k%2===0?p.accent:p.hi;ctx.globalAlpha=0.55;
      ctx.beginPath();ctx.arc(px,py,2.8,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  function drawAlgo(w,h,p,time){
    var ox=w*0.44, aw=w*0.52;
    var nodes=[
      {x:0.50,y:0.18},{x:0.26,y:0.42},{x:0.74,y:0.40},
      {x:0.14,y:0.72},{x:0.40,y:0.70},{x:0.62,y:0.74},{x:0.88,y:0.68},
      {x:0.50,y:0.50}
    ].map(function(n,i){
      return {
        x:ox+n.x*aw + Math.sin(time*0.7+i)*4 + (mx-0.5)*10*(i%2?1:-1),
        y:h*n.y + Math.cos(time*0.6+i)*4 + (my-0.5)*8
      };
    });
    var edges=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6],[1,7],[7,2],[7,4],[7,5],[4,5]];
    var path=[0,1,7,5];
    ctx.strokeStyle=p.ink2;ctx.lineWidth=1.6;ctx.globalAlpha=p.night?0.36:0.28;
    edges.forEach(function(e){
      ctx.beginPath();ctx.moveTo(nodes[e[0]].x,nodes[e[0]].y);ctx.lineTo(nodes[e[1]].x,nodes[e[1]].y);ctx.stroke();
    });
    ctx.strokeStyle=p.hi;ctx.lineWidth=2.8;ctx.globalAlpha=0.88;
    for(var i=0;i<path.length-1;i++){
      var a=nodes[path[i]], b=nodes[path[i+1]];
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    var segCount=path.length-1;
    var prog=(time*0.55)%segCount;
    var si=Math.floor(prog), frac=prog-si;
    var pa=nodes[path[si]], pb=nodes[path[si+1]];
    var lx=pa.x+(pb.x-pa.x)*frac, ly=pa.y+(pb.y-pa.y)*frac;
    ctx.fillStyle=p.accent;ctx.globalAlpha=0.95;
    ctx.beginPath();ctx.arc(lx,ly,5.5,0,Math.PI*2);ctx.fill();
    nodes.forEach(function(n,idx){
      var onPath=path.indexOf(idx)>=0;
      ctx.fillStyle=p.night?"#221E2E":"#FFF7E8";
      ctx.strokeStyle=onPath?p.hi:p.ink2;
      ctx.lineWidth=onPath?2.6:1.8;ctx.globalAlpha=1;
      ctx.beginPath();ctx.arc(n.x,n.y,onPath?8:6,0,Math.PI*2);ctx.fill();ctx.stroke();
    });
  }

  function frame(){
    var st=getState();
    var dim=resize();
    ctx.clearRect(0,0,dim.w,dim.h);
    mx+=(tx-mx)*0.08;my+=(ty-my)*0.08;
    var p=palette(st.course);
    var m=st.course.canvasMode||"calculus";
    if(m==="linalg") drawLinalg(dim.w,dim.h,p,t);
    else if(m==="prob") drawProb(dim.w,dim.h,p,t);
    else if(m==="algo") drawAlgo(dim.w,dim.h,p,t);
    else drawCalculus(dim.w,dim.h,p,t);
  }

  function loop(){
    if(document.hidden){raf=null;return;}
    var reduced=(window.__labMotionMode && window.__labMotionMode()==="off") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches);
    if(!reduced) t+=0.016;
    frame();
    if(!reduced) raf=requestAnimationFrame(loop);
    else raf=null;
  }

  document.addEventListener("visibilitychange",function(){
    if(!document.hidden && !raf) loop();
  });

  var host=canvas.parentElement;
  if(host){
    host.addEventListener("pointermove",function(e){
      var r=host.getBoundingClientRect();
      tx=Math.max(0,Math.min(1,(e.clientX-r.left)/Math.max(1,r.width)));
      ty=Math.max(0,Math.min(1,(e.clientY-r.top)/Math.max(1,r.height)));
    });
    host.addEventListener("pointerleave",function(){tx=0.5;ty=0.5;});
  }
  window.addEventListener("resize",frame);
  document.addEventListener("lab:theme",frame);
  loop();
  return {redraw:function(){frame();if(!raf) loop();}};
}
`;

/* ══════════════════════════════════════════════════════════════
   第二辑总览：v2-index.html
   ══════════════════════════════════════════════════════════════ */
export function buildV2Index() {
  const extraCss = `
.v2-banner{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:24px 26px;margin-bottom:26px;
}
.v2-banner h2{margin:0 0 8px;font:800 22px/1.3 var(--round);color:var(--ink)}
.v2-banner p{margin:0;font-size:14.5px;line-height:1.85;color:var(--ink2);max-width:60em}

.v2-pillar-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.v2-card{
  display:flex;flex-direction:column;gap:9px;text-decoration:none;color:inherit;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px 22px;position:relative;overflow:hidden;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast),background var(--dur-fast);
}
.v2-card:hover{background:var(--primary-bg);transform:translate(-2px,-3px);box-shadow:6px 7px 0 var(--line)}
.v2-num{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font:800 12px/1 var(--sans);letter-spacing:.1em;color:var(--accent);text-transform:uppercase}
.v2-tag{font:800 11px/1 var(--sans);padding:3px 8px;border-radius:999px;border:1.5px solid var(--line);background:var(--lab-surface-2);color:var(--ink)}
.v2-card h3{margin:0;font:800 19px/1.35 var(--round);color:var(--ink)}
.v2-card p{margin:0;font-size:14px;line-height:1.75;color:var(--ink2)}
.v2-cta{margin-top:auto;padding-top:6px;font:800 13px var(--sans);color:var(--accent)}
@media (max-width:820px){.v2-pillar-grid{grid-template-columns:minmax(0,1fr)}}
`;

  const body = `
<section class="lab-head m-reveal">
  <h1>主站 V2 页面总览</h1>
  <p class="lab-sub">涵盖多课程首页（分组筛选与文件夹视图）、课程主页（漫游图谱与极简清单）、考前冲刺、活几何图、AI 伴读、插件组合与统一设置。</p>
</section>

<div class="v2-pillar-grid">
  <a class="v2-card m-reveal" href="case-7-home-concepts.html">
    <div class="v2-num">07 · 多课程首页 <span class="v2-tag">学科展台 ↔ 文件夹墙</span></div>
    <h3>多课程空间（分组筛选 + 文件夹视图）</h3>
    <p>支持按文件夹归组课程与自建文件夹，画布展台与文件夹列表一键切换。</p>
    <span class="v2-cta">打开多课程首页 →</span>
  </a>

  <a class="v2-card m-reveal" href="course-page.html?course=math105">
    <div class="v2-num">07B · 专属课程主页 <span class="v2-tag">漫游图谱 ↔ 极简清单</span></div>
    <h3>纵向 S 弯星轨图谱 ↔ 实用学习清单</h3>
    <p>章节再多也不挤，已通关章节支持一键折叠；手机端采用居中对称 S 弯排布。</p>
    <span class="v2-cta">进入 MATH 105 课程主页 →</span>
  </a>

  <a class="v2-card m-reveal" href="case-8-exam-arena.html">
    <div class="v2-num">08 · 考前冲刺中心 <span class="v2-tag">刷题备考</span></div>
    <h3>一站式备考：公式拆雷 → 5 秒判型 → 薄弱清单</h3>
    <p>整章易混对比、判型速测与错题自动收集，适合考前快速过一遍。</p>
    <span class="v2-cta">进入考前冲刺 →</span>
  </a>

  <a class="v2-card m-reveal" href="case-9-living-figures.html">
    <div class="v2-num">09 · 活几何图 <span class="v2-tag">动态图解</span></div>
    <h3>方格纸数学活插图</h3>
    <p>方向场与欧拉法、正交轨道、黎曼和动态逼近，直接拖动参数观察变化。</p>
    <span class="v2-cta">打开活几何图 →</span>
  </a>

  <a class="v2-card m-reveal" href="case-10-ai-companion.html">
    <div class="v2-num">10 · AI 伴读 <span class="v2-tag">省流卡 + 原对话</span></div>
    <h3>侧边 AI 伴读：省流卡与标注原对话</h3>
    <p>保留原对话高亮与红笔下划线，支持切换模型追问并一键提炼成省流卡。</p>
    <span class="v2-cta">体验 AI 伴读 →</span>
  </a>

  <a class="v2-card m-reveal" href="case-11-ai-studio.html">
    <div class="v2-num">11 · 基础与插件 <span class="v2-tag">按需组合</span></div>
    <h3>基础阅读 × 7 款扩展插件实时组合</h3>
    <p>按需开关 7 款学习插件，对比纯净阅读与完整模式的效果差异。</p>
    <span class="v2-cta">体验插件组合 →</span>
  </a>

  <a class="v2-card m-reveal" href="case-12-settings.html">
    <div class="v2-num">12 · 设置中心 <span class="v2-tag">主题 · 排版 · 动效 · 插件</span></div>
    <h3>统一设置中心</h3>
    <p>分别设定白昼与夜读默认主题，一站式调整字号栏宽、动效手感、插件开关与数据备份。</p>
    <span class="v2-cta">进入设置 →</span>
  </a>
</div>
`;

  return shell({
    title: "主站 V2 架构总览",
    active: "v2-index",
    series: 2,
    body,
    extraCss,
  });
}

/* ══════════════════════════════════════════════════════════════
   案例 07：多课程首页（全面支持课程文件夹分组！）
   视图 A：动态学科展台 + 文件夹波段选择器 + 可滚动游标调谐舱
   视图 C：叠放活页档案盒（支持钻取文件夹 / 全部平铺切换）+ 自建文件夹弹层
   ══════════════════════════════════════════════════════════════ */
export function buildCase7HomeConcepts() {
  const extraCss = `
.home-frame{
  background:var(--bg);border:2px solid var(--line);border-radius:24px;
  box-shadow:var(--shadow);overflow:hidden;
}
.hf-top{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:14px 22px;border-bottom:2px solid var(--line);
  background:var(--lab-surface);
}
.hf-brand-group{display:flex;align-items:center;gap:12px;margin-right:auto}
.hf-logo{display:inline-flex;align-items:center;gap:8px;font:800 19px/1 var(--round);color:var(--ink)}
.hf-logo .dot{width:12px;height:12px}
.hf-coord{
  font:800 10.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;
  letter-spacing:.12em;color:var(--ink2);padding:4px 8px;
  border:1.5px solid var(--lab-border-soft);border-radius:6px;background:var(--lab-surface-2);
}
.hf-right-tools{display:inline-flex;align-items:center;gap:9px;flex:0 0 auto}

.view-switch{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .view-switch{--thumb-bg:var(--accent-deep)}
.view-switch button{
  border:0;border-radius:8px;background:transparent;color:var(--ink2);
  font:800 12.5px/1.2 var(--sans);padding:6px 12px;cursor:pointer;white-space:nowrap;
  transition:color var(--dur-fast);
}
.view-switch button.is-on{color:var(--on-accent)}

.hf-search-btn{
  display:inline-flex;align-items:center;gap:7px;padding:6px 12px;
  border:2px solid var(--line);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink2);font:700 12.5px var(--sans);
  white-space:nowrap;cursor:pointer;
}
.hf-search-btn:hover{background:var(--lab-surface);color:var(--ink)}
.hf-search-btn kbd{font:800 10.5px var(--sans);padding:1px 5px;border:1.5px solid var(--lab-border-soft);border-radius:5px;background:var(--lab-surface)}
.hf-search-btn .hf-s-short{display:none}
.hf-avatar{
  display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 5px;
  border:2px solid var(--line);border-radius:999px;background:var(--lab-surface);
  font:800 12px var(--sans);color:var(--ink);
}
.hf-avatar i{width:22px;height:22px;border-radius:50%;background:var(--accent);color:var(--on-accent);display:grid;place-items:center;font-style:normal;font-size:11px}
.xa-night .hf-avatar i{background:var(--accent-deep)}

.hf-view{display:none}
.hf-view.is-on{display:block;animation:lab-pop-in 300ms var(--ease-spring) both}

/* ══════════════════════════════════════════════════════════════
   视图 A：动态学科展台 + 文件夹波段调谐舱（可扩展至 20+ 门课）
   ══════════════════════════════════════════════════════════════ */
.stage-exhibit{position:relative;background:var(--bg)}
.ex-canvas-stage{
  position:relative;min-height:440px;overflow:hidden;
  display:flex;flex-direction:column;justify-content:space-between;
  padding:24px 32px 26px;
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 40px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 40px);
}
.ex-canvas-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.ex-scrim{
  position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(96deg, var(--bg) 0%, var(--bg) 38%, rgba(255,247,232,.72) 56%, transparent 82%);
}
.xa-night .ex-scrim{
  background:linear-gradient(96deg, var(--bg) 0%, var(--bg) 38%, rgba(18,16,26,.76) 56%, transparent 82%);
}

.ex-hud-top{
  position:relative;z-index:2;
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  font:800 11px ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.12em;color:var(--ink2);
}
.ex-live-dot{
  display:inline-flex;align-items:center;gap:7px;padding:4px 10px;
  border-radius:999px;border:1.5px solid var(--line);background:var(--lab-surface);color:var(--ink);
}
.ex-live-dot i{width:7px;height:7px;border-radius:50%;background:var(--accent);display:inline-block}

.ex-main{
  position:relative;z-index:2;
  display:grid;grid-template-columns:minmax(0,1.2fr) auto;gap:24px;align-items:end;
  margin:18px 0 8px;
}
.ex-ghost-no{
  position:absolute;left:-6px;top:-40px;z-index:-1;
  font:800 clamp(92px,12vw,146px)/1 var(--round);letter-spacing:-.05em;color:var(--ink);opacity:.06;pointer-events:none;
}
.xa-night .ex-ghost-no{opacity:.09}
.ex-copy{display:flex;flex-direction:column;gap:9px;max-width:540px}
.ex-kicker{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font:800 12px ui-monospace,monospace;color:var(--accent);letter-spacing:.08em}
.ex-folder-tag{
  padding:2px 8px;border-radius:999px;border:1.5px solid var(--line);
  background:var(--lab-surface);color:var(--ink);font:800 11px var(--sans);
}
.ex-title-wrap{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap}
.ex-title{margin:0;font:800 clamp(32px,4.3vw,50px)/1.08 var(--round);letter-spacing:-.035em;color:var(--ink)}
.ex-en{font:800 12.5px/1 ui-monospace,monospace;letter-spacing:.15em;color:var(--ink2)}
.ex-tagline{margin:0;font-size:15px;line-height:1.75;color:var(--ink2);max-width:36em}
.ex-last-pill{
  display:inline-flex;align-items:center;gap:8px;align-self:flex-start;
  padding:6px 12px;border-radius:10px;border:1.5px dashed var(--line);
  background:var(--lab-surface);font:700 13px var(--sans);color:var(--ink2);
}
.ex-last-pill b{color:var(--ink)}
.ex-cta-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px}
.ex-cta-primary{
  display:inline-flex;align-items:center;gap:10px;padding:12px 21px;
  border:2px solid var(--line);border-radius:14px;
  background:var(--accent);color:var(--on-accent);
  font:800 14.5px/1 var(--round);text-decoration:none;box-shadow:4px 4px 0 var(--line);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.xa-night .ex-cta-primary{background:var(--accent-deep)}
.ex-cta-primary:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}

.ex-dial-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:4px 4px 0 var(--line);padding:14px 16px;
  display:flex;align-items:center;gap:14px;
}
.ex-ring-wrap{position:relative;width:72px;height:72px;flex:0 0 auto}
.ex-ring-wrap svg{width:72px;height:72px;transform:rotate(-90deg)}
.ex-ring-bg{fill:none;stroke:var(--lab-border-soft);stroke-width:6}
.ex-ring-fg{fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round;transition:stroke-dashoffset 520ms var(--ease-spring)}
.ex-ring-val{position:absolute;inset:0;display:grid;place-items:center;font:800 15px/1 ui-monospace,monospace;color:var(--ink)}
.ex-dial-meta small{display:block;font:800 10.5px ui-monospace,monospace;letter-spacing:.08em;color:var(--ink2);margin-bottom:3px}
.ex-dial-meta b{display:block;font:800 15px/1.3 var(--round);color:var(--ink)}
.ex-dial-meta span{font:700 12px var(--sans);color:var(--accent)}

/* ── 底部两级调谐舱：波段（文件夹）选择行 + 可滚动游标胶囊轨 ── */
.vernier-bay{
  border-top:2px solid var(--line);
  background:var(--lab-surface-2);
  padding:12px 20px 18px;
}
.band-bar{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  margin-bottom:10px;padding-bottom:10px;border-bottom:1.5px dashed var(--lab-border-soft);
}
/* 文件夹波段行支持 15+ 文件夹单行横滑（双向动态柔边羽化，不遮死左边缘） */
.band-pills-wrap{position:relative;flex:1;min-width:0}
.band-pills{
  display:flex;align-items:center;gap:6px;flex-wrap:nowrap;
  overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;
  padding:3px 14px 6px 4px;
}
.band-pills::-webkit-scrollbar{display:none}
.band-pill{
  flex:0 0 auto;white-space:nowrap;
  display:inline-flex;align-items:center;gap:6px;padding:5px 11px;
  border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 12px var(--sans);cursor:pointer;
  transition:all var(--dur-fast);
}
.band-actions{display:flex;align-items:center;gap:8px;flex:0 0 auto}
.band-pill i{width:8px;height:8px;border-radius:50%;display:inline-block}
.band-pill:hover{background:var(--primary-bg);color:var(--ink)}
.band-pill.is-on{
  background:var(--accent-soft);border:2px solid var(--accent);color:var(--accent-deep);
  box-shadow:2px 2px 0 var(--accent);
}
.xa-night .band-pill.is-on{
  background:var(--accent-deep);border-color:var(--accent);color:var(--on-accent);
  box-shadow:2px 2px 0 var(--line);
}
.band-pill.is-new{border-style:dashed;background:transparent}
.band-pill.is-new:hover{border-style:solid;background:var(--primary-bg);color:var(--primary-ink)}

.vernier-scale{
  position:relative;height:28px;margin:0 44px 8px;cursor:pointer;
  touch-action:none;user-select:none;
  background:repeating-linear-gradient(90deg,var(--lab-border-soft) 0 1.5px,transparent 1.5px 12px);
  background-size:100% 8px;background-repeat:no-repeat;background-position:bottom;
  border-bottom:1.5px solid var(--lab-border-soft);
}
.vernier-scale:hover .vernier-needle::after,
.vernier-scale.is-scrubbing .vernier-needle::after{
  transform:translateX(-50%) scale(1.22);
  box-shadow:0 0 0 4px rgba(255,106,61,.24);
}
.vernier-scale.is-scrubbing{cursor:grabbing}
.vernier-needle{
  position:absolute;bottom:-1px;left:10%;transform:translateX(-50%);
  width:24px;height:24px;cursor:grab;
  transition:left 320ms var(--ease-fold);
}
.vernier-scale.is-scrubbing .vernier-needle{transition:none;cursor:grabbing}
.vernier-needle::before{content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:2.5px;height:15px;background:var(--primary);border-radius:2px}
.vernier-needle::after{
  content:"";position:absolute;left:50%;top:2px;transform:translateX(-50%);
  width:11px;height:11px;border-radius:50%;background:var(--primary);border:2px solid var(--line);
  transition:transform 160ms var(--ease-out),box-shadow 160ms var(--ease-out);
}

.vernier-strip{display:flex;align-items:stretch;gap:9px}
.v-step{
  flex:0 0 36px;border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface);color:var(--ink);font:800 16px/1 var(--round);
  cursor:pointer;display:grid;place-items:center;box-shadow:2px 2px 0 var(--line);
}
.v-step:hover{background:var(--primary-bg)}

/* 支持 20+ 门课的横向平滑滑动游标轨（桌面 + 手机触控原生支持） */
.v-pills-wrap{position:relative;flex:1;min-width:0}
.v-pills{
  display:flex;align-items:stretch;gap:9px;min-width:0;
  overflow-x:auto;overscroll-behavior-x:contain;
  -webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;
  scroll-snap-type:x proximity;scroll-behavior:smooth;
  scrollbar-width:none;padding:5px 6px 8px 4px;
}
.v-pills::-webkit-scrollbar{display:none}
.v-pill{
  flex:1 0 154px;min-width:154px;text-align:left;scroll-snap-align:center;
  padding:10px 12px;border:2px solid var(--lab-border-soft);border-radius:14px;
  background:var(--lab-surface);color:var(--ink2);cursor:pointer;
  display:flex;align-items:center;gap:9px;
  transition:border-color 200ms,background 200ms,box-shadow 200ms,transform 220ms var(--ease-spring),flex-basis 340ms var(--ease-spring);
}
.v-pill:hover{border-color:var(--line);color:var(--ink);transform:translateY(-2px)}
.v-pill.is-on{
  flex:1.6 0 232px;min-width:232px;
  border-color:var(--line);background:var(--bg);color:var(--ink);
  box-shadow:3px 3px 0 var(--line);transform:translateY(-2px);
}
.v-swipe-hint{
  display:none;text-align:center;margin-top:6px;
  font:700 11px var(--sans);color:var(--ink2);letter-spacing:.06em;opacity:.78;
}
.v-mini-ring{position:relative;width:28px;height:28px;flex:0 0 auto}
.v-mini-ring svg{width:28px;height:28px;transform:rotate(-90deg)}
.v-mini-ring circle.bg{fill:none;stroke:var(--lab-border-soft);stroke-width:3}
.v-mini-ring circle.fg{fill:none;stroke:var(--tc,var(--accent));stroke-width:3;stroke-linecap:round}
.v-mini-ring span{position:absolute;inset:0;display:grid;place-items:center;font:800 9px/1 ui-monospace,monospace;color:var(--ink)}
.v-pill-txt{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}
.v-pill-code{font:800 10px/1 ui-monospace,monospace;letter-spacing:.08em;color:var(--ink2)}
.v-pill.is-on .v-pill-code{color:var(--accent)}
.v-pill-name{font:800 13.5px/1.2 var(--round);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v-pill-extra{
  display:none;flex:0 0 auto;font:800 11px ui-monospace,monospace;color:var(--accent);
  padding:3px 8px;border-radius:999px;background:var(--lab-surface-2);border:1.5px solid var(--line);
}
.v-pill.is-on .v-pill-extra{display:inline-flex}

/* ══════════════════════════════════════════════════════════════
   视图 C：叠放文件夹档案盒（可钻取子文件夹 / 全部平铺切换）
   ══════════════════════════════════════════════════════════════ */
.stage-binder{padding:26px 26px 36px;background:var(--bg)}
.binder-head{
  display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:18px;
}
.binder-head h2{margin:0 0 3px;font:800 22px/1.2 var(--round);color:var(--ink)}
.binder-head p{margin:0;font-size:13.5px;color:var(--ink2)}
.binder-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.c-mode-seg{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .c-mode-seg{--thumb-bg:var(--accent-deep)}
.c-mode-seg button{border:0;border-radius:7px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:5px 10px;cursor:pointer}
.c-mode-seg button.is-on{color:var(--on-accent)}

.folder-crumb{
  display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  margin-bottom:14px;padding:9px 14px;border-radius:12px;
  background:var(--lab-surface);border:1.5px dashed var(--line);
  font:800 13px var(--sans);color:var(--ink);
}

/* 叠放实体档案盒（Stacked Folder Case） */
.folder-grid{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(286px,1fr));
  column-gap:22px;row-gap:38px;padding-top:22px;
}
.folder-box{
  --fc:#15776F;
  position:relative;text-align:left;cursor:pointer;
  background:var(--lab-surface);border:2px solid var(--line);
  border-radius:4px 18px 18px 18px;
  box-shadow:5px 5px 0 var(--line);padding:20px 20px 16px;
  display:flex;flex-direction:column;gap:12px;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
/* 背后探出的两层叠纸感（零穿模、超强立体识别！） */
.folder-box::before{
  content:attr(data-ftab);
  position:absolute;left:-2px;top:-24px;height:23px;padding:0 14px;
  border:2px solid var(--line);border-bottom:0;border-radius:9px 9px 0 0;
  background:var(--fc);color:#FFFDF8;
  font:800 11px/21px ui-monospace,monospace;letter-spacing:.08em;
}
.folder-box::after{
  content:"";position:absolute;left:10px;right:10px;top:-9px;height:8px;z-index:-1;
  border:2px solid var(--line);border-bottom:0;border-radius:8px 8px 0 0;
  background:var(--lab-surface-3);
}
.folder-box:hover{transform:translate(-2px,-4px);box-shadow:7px 9px 0 var(--line)}
.fb-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.fb-top h3{margin:0 0 4px;font:800 21px/1.2 var(--round);color:var(--ink)}
.fb-top p{margin:0;font-size:13px;line-height:1.6;color:var(--ink2)}
.fb-cnt{
  flex:0 0 auto;padding:4px 9px;border-radius:999px;border:1.5px solid var(--line);
  background:var(--lab-surface-2);font:800 11.5px ui-monospace,monospace;color:var(--accent);
}
.fb-chips{display:flex;gap:6px;flex-wrap:wrap}
.fb-chip{
  font:700 11.5px var(--sans);padding:3px 8px;border-radius:7px;
  background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);color:var(--ink);
}
.fb-foot{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding-top:10px;border-top:1.5px solid var(--line-hair);
  font:800 12.5px var(--sans);color:var(--accent);
}
.folder-box.is-new{
  border-style:dashed;box-shadow:none;background:var(--lab-surface-2);
  justify-content:center;align-items:center;text-align:center;min-height:196px;
}
.folder-box.is-new::before{background:var(--lab-surface-3);color:var(--ink2);border-style:dashed}
.folder-box.is-new::after{display:none}
.folder-box.is-new:hover{border-style:solid;background:var(--primary-bg);box-shadow:4px 5px 0 var(--line)}

/* 课程活页档案夹（充足行距 52px，零遮挡） */
.binder-grid{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(286px,1fr));
  column-gap:22px;row-gap:52px;padding-top:32px;
}
.dossier{
  --fc:#15776F;
  position:relative;display:flex;flex-direction:column;gap:12px;
  text-decoration:none;color:inherit;
  background:var(--lab-surface);border:2px solid var(--line);
  border-radius:0 16px 16px 16px;box-shadow:4px 4px 0 var(--line);
  padding:19px 20px 16px;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.dossier::before{
  content:attr(data-tab);
  position:absolute;left:-2px;top:-25px;height:24px;padding:0 13px;
  border:2px solid var(--line);border-bottom:0;border-radius:9px 9px 0 0;
  background:var(--fc);color:#FFFDF8;
  font:800 11px/22px ui-monospace,monospace;letter-spacing:.08em;
}
.dossier::after{
  content:"";position:absolute;right:14px;top:14px;width:9px;height:9px;border-radius:50%;
  border:1.5px solid var(--line);background:var(--lab-surface-3);
}
.dossier:hover{transform:translate(-1px,-3px);box-shadow:6px 7px 0 var(--line)}
.dos-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding-right:18px}
.dos-en{font:800 10.5px/1 ui-monospace,monospace;letter-spacing:.12em;color:var(--ink2);margin-bottom:4px}
.dos-name{margin:0;font:800 21px/1.2 var(--round);color:var(--ink)}
.dos-motif{
  width:62px;height:50px;flex:0 0 auto;border-radius:10px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);
  color:var(--fc);display:grid;place-items:center;padding:4px;
}
.xa-night .dos-motif{color:var(--accent)}
.dos-motif svg{width:100%;height:100%}
.dos-last{
  padding:8px 11px;border-radius:10px;background:var(--lab-surface-2);
  border:1.5px dashed var(--lab-border-soft);font:700 12.5px/1.45 var(--sans);color:var(--ink2);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.dos-last b{color:var(--ink)}
.dos-prog-row{display:flex;align-items:center;gap:10px}
.dos-bar{flex:1;height:8px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);overflow:hidden}
.dos-bar i{display:block;height:100%;background:var(--fc);border-radius:999px}
.xa-night .dos-bar i{background:var(--accent)}
.dos-pct{font:800 12px ui-monospace,monospace;color:var(--ink)}
.dos-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:1.5px solid var(--line-hair);font:800 12.5px var(--sans);color:var(--accent)}
.dos-foot small{font-weight:700;color:var(--ink2)}

/* ── 通用弹层：⌘K 搜索 + 新建文件夹 ── */
dialog.cmd-dlg, dialog.fld-dlg{
  width:min(520px,92vw);padding:0;margin:11vh auto auto;
  border:2px solid var(--line);border-radius:18px;
  background:var(--lab-surface);color:var(--ink);box-shadow:6px 6px 0 var(--line);overflow:hidden;
}
dialog.cmd-dlg::backdrop, dialog.fld-dlg::backdrop{background:rgba(18,16,26,.46)}
.cmd-in{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:2px solid var(--line);background:var(--lab-surface-2)}
.cmd-in input{flex:1;border:0;background:transparent;color:var(--ink);font:700 15px var(--sans);outline:none}
.cmd-list{max-height:54vh;overflow-y:auto;padding:8px}
.cmd-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:10px;text-decoration:none;color:var(--ink);font:700 13.5px var(--sans)}
.cmd-row:hover{background:var(--primary-bg)}
.cmd-row small{font:800 11.5px var(--sans);color:var(--accent);flex:0 0 auto}

.fld-hd{padding:14px 18px;border-bottom:2px solid var(--line);background:var(--lab-surface-2);display:flex;align-items:center;justify-content:space-between}
.fld-hd h3{margin:0;font:800 17px var(--round)}
.fld-body{padding:16px 18px;display:flex;flex-direction:column;gap:13px}
.fld-input{width:100%;padding:9px 12px;border:2px solid var(--line);border-radius:11px;background:var(--bg);color:var(--ink);font:700 14px var(--sans)}
.fld-cks{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fld-ck{display:flex;align-items:center;gap:7px;padding:7px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface-2);font:700 12.5px var(--sans);cursor:pointer}
.fld-ck input{accent-color:var(--accent);width:15px;height:15px}

@media (max-width:860px){
  .ex-main{grid-template-columns:minmax(0,1fr)}
  .ex-dial-card{align-self:flex-start;justify-self:start;width:auto}
  .v-step{display:none}
  .vernier-scale{margin:0 4px 8px}
  .vernier-bay{padding:12px 12px 14px}
  /* 手机端明确展示可左右滑动的课程胶囊（双向柔边羽化由 data-scroll-fade 自动驱动） */
  .v-pills{padding:5px 14px 8px 4px;gap:8px}
  .v-pill{flex:0 0 146px;min-width:146px;padding:9px 10px}
  .v-pill.is-on{flex:0 0 202px;min-width:202px}
}
@media (max-width:640px){
  .hf-top{padding:12px 14px;gap:10px}
  .hf-brand-group{order:1;margin-right:auto}
  .hf-right-tools{order:2;gap:7px}
  .view-switch{order:3;width:100%;display:grid;grid-template-columns:1fr 1fr}
  .view-switch button{padding:7px 9px;font-size:12.5px;text-align:center}
  .hf-coord,#band-stat,.hf-search-btn kbd{display:none}
  .hf-search-btn{padding:6px 11px;font-size:12px}
  .hf-search-btn .hf-s-full{display:none}
  .hf-search-btn .hf-s-short{display:inline}
  .hf-avatar span{display:none}
  .hf-avatar{padding:3px}
  .band-bar{flex-wrap:wrap;gap:7px}
  .band-pills-wrap{flex:1 0 100%}
  .ex-canvas-stage{padding:18px 16px 22px;min-height:400px}
  .ex-scrim{background:linear-gradient(180deg, rgba(255,247,232,.93) 0%, rgba(255,247,232,.80) 65%, rgba(255,247,232,.55) 100%)}
  .xa-night .ex-scrim{background:linear-gradient(180deg, rgba(18,16,26,.93) 0%, rgba(18,16,26,.80) 65%, rgba(18,16,26,.55) 100%)}
  .stage-binder{padding:18px 14px 28px}
  .fld-cks{grid-template-columns:1fr}
}
`;

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 07 · 多课程与文件夹首页</h1>
  <p class="lab-sub">支持按学科或学期自建文件夹分组，可在「学科展台」与「文件夹墙」两种视图间切换。</p>
</section>

<div class="home-frame">
  <div class="hf-top">
    <div class="hf-brand-group">
      <div class="hf-logo"><span class="dot"></span>Learn</div>
      <span class="hf-coord" id="hf-coord">ATLAS // 3 FOLDERS · 6 COURSES</span>
    </div>
    <div class="view-switch" id="view-switch" data-slide-group role="tablist" aria-label="切换主页视图模式">
      <button type="button" class="is-on" data-view="a" role="tab" aria-selected="true">✦ 学科展台</button>
      <button type="button" data-view="c" role="tab" aria-selected="false">▤ 档案盒墙</button>
    </div>
    <div class="hf-right-tools">
      <button type="button" class="hf-search-btn" id="open-cmd"><span class="hf-s-full">⌕ 全局搜索</span><span class="hf-s-short">⌕ 搜索</span><kbd>⌘K</kbd></button>
      <div class="hf-avatar"><i>J</i><span>Jimmy</span></div>
    </div>
  </div>

  <!-- ═══ 视图 A：动态学科展台 + 文件夹波段调谐舱 ═══ -->
  <section class="hf-view stage-exhibit is-on" id="view-a">
    <div class="ex-canvas-stage">
      <canvas id="ex-canvas" aria-hidden="true"></canvas>
      <div class="ex-scrim" aria-hidden="true"></div>
      <div class="ex-hud-top">
        <span class="ex-live-dot"><i></i><span id="ex-hud-code">ALL</span></span>
      </div>
      <div class="ex-main">
        <div class="ex-copy" id="ex-copy"></div>
        <div class="ex-dial-card" id="ex-dial"></div>
      </div>
    </div>

    <div class="vernier-bay" aria-label="文件夹与课程切换">
      <div class="band-bar">
        <div class="band-pills-wrap">
          <div class="band-pills" id="band-pills" data-drag-scroll data-scroll-fade role="tablist" aria-label="课程文件夹"></div>
        </div>
        <div class="band-actions">
          <button type="button" class="band-pill is-new" id="btn-new-folder-a">＋ 新建文件夹</button>
          <span style="font:700 11.5px ui-monospace,monospace;color:var(--ink2)" id="band-stat"></span>
        </div>
      </div>
      <div class="vernier-scale" id="vernier-scale" role="slider" tabindex="0" aria-label="拖动刻度游标切换课程" aria-valuemin="1" aria-valuemax="8" aria-valuenow="1"><div class="vernier-needle" id="vernier-needle"></div></div>
      <div class="vernier-strip">
        <button type="button" class="v-step" id="v-prev" aria-label="上一门课程">‹</button>
        <div class="v-pills-wrap">
          <div class="v-pills" id="ex-rail" data-drag-scroll data-scroll-fade role="tablist" aria-label="当前文件夹内课程"></div>
        </div>
        <button type="button" class="v-step" id="v-next" aria-label="下一门课程">›</button>
      </div>
    </div>
  </section>

  <!-- ═══ 视图 C：叠放文件夹档案盒 ↔ 全部平铺活页墙 ═══ -->
  <section class="hf-view stage-binder" id="view-c">
    <div class="binder-head">
      <div>
        <h2>课程文件夹与活页档案墙</h2>
        <p>与「学科展台」共享同一套文件夹分组；点击叠放档案盒即可钻入该组课程，也可切「全部平铺」一览所有课程。</p>
      </div>
      <div class="binder-tools">
        <div class="c-mode-seg" id="c-mode-seg" data-slide-group>
          <button type="button" class="is-on" data-cm="folders">${IC("folder")} 按文件夹</button>
          <button type="button" data-cm="flat">▤ 全部平铺</button>
        </div>
        <button type="button" class="lab-btn is-accent" id="btn-new-folder-c">＋ 新建文件夹</button>
      </div>
    </div>
    <div id="binder-stage"></div>
  </section>
</div>

<!-- 安静的 ⌘K 通用搜索弹层 -->
<dialog class="cmd-dlg" id="cmd-dlg" aria-label="全站通用搜索">
  <div class="cmd-in">
    <span style="font:800 17px var(--round);color:var(--accent)">⌕</span>
    <input id="cmd-input" type="search" placeholder="搜课程、文件夹、章节或公式…（Esc 关闭）" autocomplete="off">
    <button type="button" class="lab-btn is-ghost" id="close-cmd" style="padding:4px 9px">Esc</button>
  </div>
  <div class="cmd-list" id="cmd-list"></div>
</dialog>

<!-- 新建自定义文件夹弹层 -->
<dialog class="fld-dlg" id="fld-dlg" aria-label="新建课程文件夹">
  <div class="fld-hd">
    <h3>${IC("folder")} 新建课程文件夹（同步 A/C 视图）</h3>
    <button type="button" class="lab-btn is-ghost" id="close-fld" style="padding:4px 9px">✕</button>
  </div>
  <form class="fld-body" id="fld-form">
    <div>
      <label style="display:block;font:800 12.5px var(--sans);margin-bottom:6px">文件夹名称</label>
      <input class="fld-input" id="fld-name" placeholder="例如：期末突击组 / 2026 春季必修" required maxlength="18">
    </div>
    <div>
      <label style="display:block;font:800 12.5px var(--sans);margin-bottom:6px">勾选放入该文件夹的课程（可多选）</label>
      <div class="fld-cks" id="fld-cks"></div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="lab-btn is-ghost" id="cancel-fld">取消</button>
      <button type="submit" class="lab-btn is-accent">创建并切换过去 ✓</button>
    </div>
  </form>
</dialog>
`;

  const extraJs = `
(function(){
  ${LIVING_CANVAS_JS}
  var BASE_COURSES=${JSON.stringify(COURSES_DATA)};
  var BASE_FOLDERS=${JSON.stringify(DEFAULT_FOLDERS)};
  var SEARCH=${JSON.stringify(SEARCH_POOL)};
  var VIEW_KEY="learn-home-view-ac";
  var FLD_KEY="learn-custom-folders-v1";

  /* 合并内置文件夹与用户自定义文件夹 */
  var customFolders=[];
  try{
    var s=JSON.parse(localStorage.getItem(FLD_KEY)||"[]");
    if(Array.isArray(s)) customFolders=s;
  }catch(e){}

  function allFolders(){return BASE_FOLDERS.concat(customFolders);}
  function coursesInFolder(fid){
    if(fid==="all") return BASE_COURSES;
    var cf=customFolders.find(function(f){return f.id===fid;});
    if(cf && Array.isArray(cf.courseIds)){
      return BASE_COURSES.filter(function(c){return cf.courseIds.indexOf(c.id)>=0;});
    }
    return BASE_COURSES.filter(function(c){return c.folderId===fid;});
  }
  function folderOf(c){
    return BASE_FOLDERS.find(function(f){return f.id===c.folderId;}) || {name:"未分组",color:c.color,nightColor:c.nightColor};
  }

  var activeBand="all";
  var activeCourseId=BASE_COURSES[0].id;
  var cMode="folders";
  var openFolderId=null;
  var canvasCtrl=null;
  var CIRC=2*Math.PI*29;

  function isNight(){return document.body.classList.contains("xa-night");}
  function cMain(c){return isNight()?c.nightColor:c.color;}
  function fCol(f){return isNight()?(f.nightColor||"#3D325D"):(f.color||"#15776F");}

  function currentList(){
    var list=coursesInFolder(activeBand);
    return list.length?list:BASE_COURSES;
  }
  function currentCourse(){
    var list=currentList();
    return list.find(function(c){return c.id===activeCourseId;}) || list[0];
  }

  /* ── A ↔ C 视图切换 ── */
  var sw=document.getElementById("view-switch");
  function setView(v, save){
    var activeBtn=null;
    sw.querySelectorAll("button").forEach(function(b){
      var on=b.getAttribute("data-view")===v;
      b.classList.toggle("is-on",on);
      b.setAttribute("aria-selected",on?"true":"false");
      if(on) activeBtn=b;
    });
    if(activeBtn && window.__labSyncSlider) window.__labSyncSlider(activeBtn);
    document.getElementById("view-a").classList.toggle("is-on",v==="a");
    document.getElementById("view-c").classList.toggle("is-on",v==="c");
    if(v==="a" && canvasCtrl) setTimeout(function(){canvasCtrl.redraw();},40);
    if(v==="c"){
      requestAnimationFrame(function(){
        var cm=document.querySelector("#c-mode-seg button.is-on");
        if(cm && window.__labSyncSlider) window.__labSyncSlider(cm);
      });
    }
    if(save){try{localStorage.setItem(VIEW_KEY,v);}catch(e){}}
  }
  sw.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-view]");
    if(b) setView(b.getAttribute("data-view"),true);
  });

  /* ── 视图 A：文件夹波段 + 实时展台 + 可滚动游标胶囊 ── */
  function renderExhibit(){
    var folders=allFolders();
    document.getElementById("hf-coord").textContent="ATLAS // "+folders.length+" FOLDERS · "+BASE_COURSES.length+" COURSES";

    var list=currentList();
    var c=currentCourse();
    activeCourseId=c.id;
    var activeIdx=list.findIndex(function(x){return x.id===c.id;});
    var fld=folderOf(c);

    var bandName=activeBand==="all"?"全部课程":((folders.find(function(f){return f.id===activeBand;})||{}).name||"分组");
    document.getElementById("ex-hud-code").textContent="BAND: "+bandName+" · "+(activeIdx+1)+" / "+list.length+" · "+c.code;
    document.getElementById("band-stat").textContent=bandName+" · "+list.length+" 门课";

    document.getElementById("ex-copy").innerHTML=
      '<div class="ex-ghost-no" aria-hidden="true">'+c.idx+'</div>'+
      '<div class="ex-kicker"><span class="ex-folder-tag">'+window.__labIcon("folder")+' '+fld.name+'</span><span>'+c.code+'</span><span>·</span><span>'+c.term+'</span></div>'+
      '<div class="ex-title-wrap"><h2 class="ex-title">'+c.name+'</h2><span class="ex-en">'+c.en+'</span></div>'+
      '<p class="ex-tagline">'+c.tagline+'</p>'+
      '<div class="ex-last-pill"><span>上次停在：</span><b>'+c.lastSec+'</b></div>'+
      '<div class="ex-cta-row">'+
        '<a class="ex-cta-primary" href="course-page.html?course='+c.id+'">进入课程空间 →</a>'+
        '<a class="lab-btn" href="'+c.lastHref+'" style="padding:11px 16px;font-size:13.5px">直接续读本节</a>'+
      '</div>';

    var offset=CIRC*(1-c.pct/100);
    document.getElementById("ex-dial").innerHTML=
      '<div class="ex-ring-wrap">'+
        '<svg viewBox="0 0 72 72" aria-hidden="true">'+
          '<circle class="ex-ring-bg" cx="36" cy="36" r="29"></circle>'+
          '<circle class="ex-ring-fg" cx="36" cy="36" r="29" stroke-dasharray="'+CIRC.toFixed(1)+'" stroke-dashoffset="'+offset.toFixed(1)+'"></circle>'+
        '</svg>'+
        '<div class="ex-ring-val">'+c.pct+'%</div>'+
      '</div>'+
      '<div class="ex-dial-meta">'+
        '<small>MASTERY PROGRESS</small>'+
        '<b>已精读 '+c.doneCount+' / '+c.totalCount+' 节</b>'+
        '<span>共 '+c.chapters.length+' 大章 · 点击左侧进入</span>'+
      '</div>';

    /* 波段（文件夹）按钮行：单行横滑，新建按钮常驻外侧 */
    document.getElementById("band-pills").innerHTML=
      '<button type="button" class="band-pill'+(activeBand==="all"?" is-on":"")+'" data-band="all">全部课程 ('+BASE_COURSES.length+')</button>'+
      folders.map(function(f){
        var cnt=coursesInFolder(f.id).length;
        return '<button type="button" class="band-pill'+(activeBand===f.id?" is-on":"")+'" data-band="'+f.id+'"><i style="background:'+fCol(f)+'"></i>'+f.name+' ('+cnt+')</button>';
      }).join("");

    /* 可横向滚动游标胶囊 */
    var MINI_C=2*Math.PI*11;
    var railEl=document.getElementById("ex-rail");
    railEl.innerHTML=list.map(function(item){
      var on=item.id===c.id;
      var mOff=MINI_C*(1-item.pct/100);
      return '<button type="button" class="v-pill'+(on?" is-on":"")+'" role="tab" aria-selected="'+(on?"true":"false")+'" data-cid="'+item.id+'" style="--tc:'+cMain(item)+'">'+
        '<div class="v-mini-ring">'+
          '<svg viewBox="0 0 28 28" aria-hidden="true"><circle class="bg" cx="14" cy="14" r="11"></circle><circle class="fg" cx="14" cy="14" r="11" stroke-dasharray="'+MINI_C.toFixed(1)+'" stroke-dashoffset="'+mOff.toFixed(1)+'"></circle></svg>'+
          '<span>'+item.idx+'</span>'+
        '</div>'+
        '<div class="v-pill-txt">'+
          '<span class="v-pill-code">'+item.code+'</span>'+
          '<span class="v-pill-name">'+item.name+'</span>'+
        '</div>'+
        '<span class="v-pill-extra">'+item.pct+'%</span>'+
      '</button>';
    }).join("");

    var activePill=railEl.querySelector(".v-pill.is-on");
    if(activePill && activePill.scrollIntoView) activePill.scrollIntoView({behavior:scrubbing?"auto":"smooth",inline:"center",block:"nearest"});

    var needle=document.getElementById("vernier-needle");
    var scale=document.getElementById("vernier-scale");
    if(scale){
      scale.setAttribute("aria-valuemax",String(list.length));
      scale.setAttribute("aria-valuenow",String(activeIdx+1));
      scale.setAttribute("aria-valuetext",c.code+" "+c.name);
    }
    if(needle && !scrubbing){
      var pctPos=((activeIdx+0.5)/Math.max(1,list.length))*100;
      needle.style.left=pctPos.toFixed(2)+"%";
    }
    if(canvasCtrl) canvasCtrl.redraw();
  }

  /* ── 视图 C：叠放文件夹档案盒 ↔ 全部平铺活页墙 ── */
  function renderDossierCards(list){
    return '<div class="binder-grid">'+list.map(function(c){
      var fld=folderOf(c);
      return '<a class="dossier" href="course-page.html?course='+c.id+'" data-tab="'+c.idx+' · '+c.code+' · '+fld.name+'" style="--fc:'+cMain(c)+'">'+
        '<div class="dos-top">'+
          '<div><div class="dos-en">'+c.en+'</div><h3 class="dos-name">'+c.name+'</h3></div>'+
          '<div class="dos-motif">'+c.svgMotif+'</div>'+
        '</div>'+
        '<div class="dos-last">上次：<b>'+c.lastSec+'</b></div>'+
        '<div class="dos-prog-row"><div class="dos-bar"><i style="width:'+c.pct+'%"></i></div><span class="dos-pct">'+c.pct+'%</span></div>'+
        '<div class="dos-foot"><small>'+c.doneCount+' / '+c.totalCount+' 节 · '+c.chapters.length+' 章</small><span>进入课程主页 →</span></div>'+
      '</a>';
    }).join("")+'</div>';
  }

  function renderBinderStage(){
    var stEl=document.getElementById("binder-stage");
    var folders=allFolders();

    if(cMode==="flat"){
      stEl.innerHTML=renderDossierCards(BASE_COURSES);
      return;
    }

    if(openFolderId){
      var f=folders.find(function(x){return x.id===openFolderId;});
      if(!f){openFolderId=null;}
      else{
        var list=coursesInFolder(f.id);
        stEl.innerHTML=
          '<div class="folder-crumb">'+
            '<button type="button" class="lab-btn" id="btn-back-folders" style="padding:4px 10px">← 全部文件夹</button>'+
            '<span>/</span><span>'+window.__labIcon("folder")+' '+f.name+'（'+list.length+' 门课）</span>'+
          '</div>'+
          (list.length ? renderDossierCards(list) : '<div style="padding:28px;text-align:center;color:var(--ink2)">这个文件夹暂时还没有课程。</div>');
        return;
      }
    }

    /* 顶层：叠放实体文件夹档案盒 */
    stEl.innerHTML='<div class="folder-grid">'+
      folders.map(function(f,idx){
        var list=coursesInFolder(f.id);
        var avg=list.length?Math.round(list.reduce(function(a,c){return a+c.pct;},0)/list.length):0;
        return '<button type="button" class="folder-box" data-open-folder="'+f.id+'" data-ftab="DIR 0'+(idx+1)+' // '+(f.en||"CUSTOM")+'" style="--fc:'+fCol(f)+'">'+
          '<div class="fb-top">'+
            '<div><h3>'+window.__labIcon("folder")+' '+f.name+'</h3><p>'+(f.desc||"自定义课程分组文件夹")+'</p></div>'+
            '<span class="fb-cnt">'+list.length+' 门课</span>'+
          '</div>'+
          '<div class="fb-chips">'+list.map(function(c){return '<span class="fb-chip">'+c.code+' '+c.name+'</span>';}).join("")+'</div>'+
          '<div class="fb-foot"><small style="color:var(--ink2)">平均掌握 '+avg+'%</small><span>打开档案盒 →</span></div>'+
        '</button>';
      }).join("")+
      '<button type="button" class="folder-box is-new" id="btn-new-folder-box" data-ftab="NEW // FOLDER">'+
        '<b style="font:800 18px var(--round);color:var(--ink)">＋ 新建课程文件夹</b>'+
        '<span style="font-size:13px;color:var(--ink2)">按学科、学期或考试目标自由分组</span>'+
      '</button>'+
    '</div>';
  }

  /* ── 新建文件夹弹层逻辑 ── */
  var fldDlg=document.getElementById("fld-dlg");
  function openNewFolderModal(){
    document.getElementById("fld-name").value="";
    document.getElementById("fld-cks").innerHTML=BASE_COURSES.map(function(c,i){
      return '<label class="fld-ck"><input type="checkbox" value="'+c.id+'"'+(i<2?" checked":"")+'>'+c.code+' '+c.name+'</label>';
    }).join("");
    fldDlg.showModal();
    setTimeout(function(){document.getElementById("fld-name").focus();},40);
  }
  document.getElementById("close-fld").addEventListener("click",function(){fldDlg.close();});
  document.getElementById("cancel-fld").addEventListener("click",function(){fldDlg.close();});
  fldDlg.addEventListener("click",function(e){if(e.target===fldDlg) fldDlg.close();});
  document.getElementById("fld-form").addEventListener("submit",function(e){
    e.preventDefault();
    var name=document.getElementById("fld-name").value.trim();
    if(!name) return;
    var ids=[].slice.call(document.querySelectorAll("#fld-cks input:checked")).map(function(i){return i.value;});
    if(!ids.length) ids=[BASE_COURSES[0].id];
    var nf={id:"usr-"+Date.now(),name:name,en:"CUSTOM",color:"#B5322A",nightColor:"#6B3A4E",desc:"自定义归组 · "+ids.length+" 门课程",courseIds:ids};
    customFolders.push(nf);
    try{localStorage.setItem(FLD_KEY,JSON.stringify(customFolders));}catch(err){}
    activeBand=nf.id;
    activeCourseId=ids[0];
    openFolderId=nf.id;
    fldDlg.close();
    renderAll();
    if(window.__labToast) window.__labToast("已创建文件夹「"+name+"」并同步 A/C 视图 ✓");
  });

  var scrubbing=false;
  var scaleEl=document.getElementById("vernier-scale");
  var needleEl=document.getElementById("vernier-needle");
  function scrubVernier(clientX){
    var r=scaleEl.getBoundingClientRect();
    var frac=Math.max(0,Math.min(1,(clientX-r.left)/Math.max(1,r.width)));
    if(needleEl) needleEl.style.left=(frac*100).toFixed(2)+"%";
    var list=currentList();
    var idx=Math.min(list.length-1,Math.floor(frac*list.length));
    if(list[idx] && list[idx].id!==activeCourseId){
      activeCourseId=list[idx].id;
      renderExhibit();
    }
  }
  scaleEl.addEventListener("pointerdown",function(e){
    if(e.button!==0 && e.pointerType==="mouse") return;
    scrubbing=true;
    scaleEl.classList.add("is-scrubbing");
    if(scaleEl.setPointerCapture) try{scaleEl.setPointerCapture(e.pointerId);}catch(err){}
    scrubVernier(e.clientX);
    e.preventDefault();
  });
  scaleEl.addEventListener("pointermove",function(e){
    if(!scrubbing) return;
    scrubVernier(e.clientX);
    e.preventDefault();
  });
  function stopScrub(){
    if(!scrubbing) return;
    scrubbing=false;
    scaleEl.classList.remove("is-scrubbing");
    var list=currentList();
    var idx=Math.max(0,list.findIndex(function(c){return c.id===activeCourseId;}));
    if(needleEl) needleEl.style.left=(((idx+0.5)/Math.max(1,list.length))*100).toFixed(2)+"%";
  }
  scaleEl.addEventListener("pointerup",stopScrub);
  scaleEl.addEventListener("pointercancel",stopScrub);
  scaleEl.addEventListener("keydown",function(e){
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      e.preventDefault();
      var list=currentList();
      var idx=list.findIndex(function(c){return c.id===activeCourseId;});
      var d=e.key==="ArrowRight"?1:-1;
      activeCourseId=list[(idx+d+list.length)%list.length].id;
      renderExhibit();
    }
  });

  /* 事件绑定 */
  document.getElementById("btn-new-folder-a").addEventListener("click",openNewFolderModal);
  document.getElementById("band-pills").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-band]");
    if(!b) return;
    activeBand=b.getAttribute("data-band");
    var list=currentList();
    if(!list.some(function(c){return c.id===activeCourseId;})) activeCourseId=list[0].id;
    renderExhibit();
  });
  document.getElementById("ex-rail").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-cid]");
    if(!b) return;
    activeCourseId=b.getAttribute("data-cid");
    renderExhibit();
  });
  document.getElementById("v-prev").addEventListener("click",function(){
    var list=currentList();
    var idx=list.findIndex(function(c){return c.id===activeCourseId;});
    activeCourseId=list[(idx-1+list.length)%list.length].id;
    renderExhibit();
  });
  document.getElementById("v-next").addEventListener("click",function(){
    var list=currentList();
    var idx=list.findIndex(function(c){return c.id===activeCourseId;});
    activeCourseId=list[(idx+1)%list.length].id;
    renderExhibit();
  });

  document.getElementById("c-mode-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-cm]");
    if(!b) return;
    cMode=b.getAttribute("data-cm");
    openFolderId=null;
    document.querySelectorAll("#c-mode-seg button").forEach(function(x){
      x.classList.toggle("is-on",x===b);
    });
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    renderBinderStage();
  });
  document.getElementById("btn-new-folder-c").addEventListener("click",openNewFolderModal);
  document.getElementById("binder-stage").addEventListener("click",function(e){
    if(e.target.closest && e.target.closest("#btn-new-folder-box")){openNewFolderModal();return;}
    if(e.target.closest && e.target.closest("#btn-back-folders")){openFolderId=null;renderBinderStage();return;}
    var fb=e.target.closest&&e.target.closest("[data-open-folder]");
    if(fb){openFolderId=fb.getAttribute("data-open-folder");renderBinderStage();}
  });

  function renderAll(){renderExhibit();renderBinderStage();}
  canvasCtrl=createLivingMathCanvas(document.getElementById("ex-canvas"),function(){return {course:currentCourse()};});
  renderAll();
  document.addEventListener("lab:theme",renderAll);
  try{if(localStorage.getItem(VIEW_KEY)==="c") setView("c",false);}catch(e){}

  /* ── ⌘K 通用搜索弹层 ── */
  var cmdDlg=document.getElementById("cmd-dlg");
  var cmdIn=document.getElementById("cmd-input");
  var cmdList=document.getElementById("cmd-list");
  function paintCmd(q){
    var s=String(q||"").trim().toLowerCase();
    var hits=SEARCH.filter(function(x){return !s || (x.t+" "+x.course).toLowerCase().indexOf(s)>=0;});
    cmdList.innerHTML=hits.map(function(h){
      return '<a class="cmd-row" href="'+h.href+'"><span>'+h.t+'</span><small>'+h.course+'</small></a>';
    }).join("") || '<div style="padding:18px;text-align:center;color:var(--ink2);font-size:13.5px">没有匹配结果</div>';
  }
  function openCmd(){cmdDlg.showModal();paintCmd(cmdIn.value);setTimeout(function(){cmdIn.focus();},40);}
  document.getElementById("open-cmd").addEventListener("click",openCmd);
  document.getElementById("close-cmd").addEventListener("click",function(){cmdDlg.close();});
  cmdDlg.addEventListener("click",function(e){if(e.target===cmdDlg) cmdDlg.close();});
  cmdIn.addEventListener("input",function(){paintCmd(cmdIn.value);});
  cmdIn.addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();cmdDlg.close();}});
  cmdDlg.addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();cmdDlg.close();}});
  window.addEventListener("keydown",function(e){
    if((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==="k"){e.preventDefault();openCmd();}
  });
})();
`;

  return shell({
    title: "07 多课程与文件夹首页",
    active: "case-7",
    series: 2,
    body,
    extraCss,
    extraJs,
  });
}

/* ══════════════════════════════════════════════════════════════
   专属课程主页：course-page.html
   模式 1：纵向自适应 S 形星轨漫游图（6–15+ 章无限延伸 + 星团折叠 + 手机零横滚原生适配！）
   模式 2：瑞士实用主义学习账本（筛查 / 检索 / 实时勾选联动全页进度仪）
   ══════════════════════════════════════════════════════════════ */
export function buildCoursePage() {
  const extraCss = `
.atlas-hero{
  position:relative;overflow:hidden;
  border:2px solid var(--line);border-radius:24px;
  background:var(--lab-surface);box-shadow:var(--shadow);margin-bottom:24px;
}
.atlas-hero canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.atlas-scrim{
  position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(100deg, var(--lab-surface) 0%, var(--lab-surface) 44%, rgba(255,255,255,.68) 66%, transparent 92%);
}
.xa-night .atlas-scrim{
  background:linear-gradient(100deg, var(--lab-surface) 0%, var(--lab-surface) 44%, rgba(34,30,46,.76) 66%, transparent 92%);
}
.ah-top{
  position:relative;z-index:2;
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:13px 20px;border-bottom:1.5px dashed var(--lab-border-soft);
}
.ah-switch{display:flex;align-items:center;gap:6px;flex-wrap:nowrap;min-width:0;max-width:100%}
.ah-folder-lbl{
  font:800 11.5px var(--sans);color:var(--ink2);white-space:nowrap;
  padding:4px 8px;border-radius:8px;background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);
}
.ah-sw{
  flex:0 0 auto;white-space:nowrap;
  padding:5px 10px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--bg);color:var(--ink2);font:800 11.5px var(--sans);
  cursor:pointer;text-decoration:none;transition:all var(--dur-fast);
}
.ah-sw:hover{background:var(--primary-bg);color:var(--ink)}
.ah-sw.is-on{background:var(--accent);color:var(--on-accent);box-shadow:2px 2px 0 var(--line)}
.xa-night .ah-sw.is-on{background:var(--accent-deep)}
.ah-sw.is-more{border-style:dashed;background:var(--lab-surface-2);color:var(--ink)}
.ah-sw.is-more:hover{border-style:solid;background:var(--primary-bg)}

/* 文件夹内多课程溢出切换弹层（支持 20+ 门课搜索与切换） */
dialog.sib-dlg{
  width:min(440px,92vw);padding:0;margin:12vh auto auto;
  border:2px solid var(--line);border-radius:18px;
  background:var(--lab-surface);color:var(--ink);box-shadow:6px 6px 0 var(--line);overflow:hidden;
}
dialog.sib-dlg::backdrop{background:rgba(18,16,26,.45)}
.sib-hd{padding:13px 16px;border-bottom:2px solid var(--line);background:var(--lab-surface-2);display:flex;align-items:center;justify-content:space-between;gap:10px}
.sib-hd h3{margin:0;font:800 15.5px var(--round)}
.sib-q{padding:10px 14px;border-bottom:1.5px dashed var(--lab-border-soft)}
.sib-q input{width:100%;padding:7px 10px;border:1.5px solid var(--line);border-radius:9px;background:var(--bg);color:var(--ink);font:700 13px var(--sans)}
.sib-list{max-height:52vh;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}
.sib-row{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:9px 12px;border:1.5px solid var(--lab-border-soft);border-radius:11px;
  background:var(--bg);color:var(--ink);text-decoration:none;font:700 13.5px var(--sans);
}
.sib-row:hover{border-color:var(--line);background:var(--primary-bg)}
.sib-row.is-on{border:2px solid var(--accent);background:var(--lab-surface-2)}
.sib-row small{font:800 11.5px ui-monospace,monospace;color:var(--accent)}

.ah-body{
  position:relative;z-index:2;padding:24px 26px 26px;
  display:grid;grid-template-columns:minmax(0,1.25fr) auto;gap:22px;align-items:end;
}
.ah-kicker{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;font:800 11.5px ui-monospace,monospace;color:var(--accent);letter-spacing:.1em;margin-bottom:6px}
.ah-title-line{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap}
.ah-title-line h1{margin:0;font:800 clamp(30px,4vw,46px)/1.1 var(--round);letter-spacing:-.035em;color:var(--ink)}
.ah-title-line span{font:800 12px ui-monospace,monospace;letter-spacing:.15em;color:var(--ink2)}
.ah-blurb{margin:10px 0 16px;font-size:14.5px;line-height:1.8;color:var(--ink2);max-width:44em}
.ah-resume-card{
  display:inline-flex;align-items:center;gap:15px;flex-wrap:wrap;
  padding:12px 17px;border:2px solid var(--line);border-radius:15px;
  background:var(--accent);color:var(--on-accent);text-decoration:none;box-shadow:4px 4px 0 var(--line);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.xa-night .ah-resume-card{background:var(--accent-deep)}
.ah-resume-card:hover{transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}
.ah-resume-card small{display:block;font:800 11px var(--sans);opacity:.85}
.ah-resume-card b{display:block;font:800 15.5px/1.3 var(--round)}
.ah-resume-go{width:32px;height:32px;border-radius:50%;border:2px solid currentColor;display:grid;place-items:center;font:800 14px var(--round)}

.ah-gauge{
  background:var(--bg);border:2px solid var(--line);border-radius:18px;
  box-shadow:4px 4px 0 var(--line);padding:15px 17px;
  display:flex;flex-direction:column;align-items:center;gap:8px;min-width:148px;text-align:center;
}
.ah-ring{position:relative;width:82px;height:82px}
.ah-ring svg{width:82px;height:82px;transform:rotate(-90deg)}
.ah-ring .r-bg{fill:none;stroke:var(--lab-border-soft);stroke-width:7}
.ah-ring .r-fg{fill:none;stroke:var(--accent);stroke-width:7;stroke-linecap:round;transition:stroke-dashoffset 520ms var(--ease-spring)}
.ah-ring b{position:absolute;inset:0;display:grid;place-items:center;font:800 17px ui-monospace,monospace;color:var(--ink)}
.ah-gauge small{font:800 11.5px var(--sans);color:var(--ink2)}

/* ── 主体不对称布局 ── */
.atlas-grid{display:grid;grid-template-columns:minmax(0,1fr) 296px;gap:24px;align-items:start}
.atlas-ctrl-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:16px}
.atlas-mode{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:10px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .atlas-mode{--thumb-bg:var(--accent-deep)}
.atlas-mode button{border:0;border-radius:7px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:5px 11px;cursor:pointer}
.atlas-mode button.is-on{color:var(--on-accent)}

.mode-pane{display:none}
.mode-pane.is-on{display:block;animation:lab-pop-in 260ms var(--ease-spring) both}

/* ══════════════════════════════════════════════════════════════
   模式 1 · 纵向自适应 S 形知识星轨（无限章节 + 星团折叠 + 手机零横滚！）
   ══════════════════════════════════════════════════════════════ */
.vmap-shell{
  border:2px solid var(--line);border-radius:20px;
  background:var(--lab-surface);box-shadow:var(--shadow);
  /* 注意不使用 overflow:hidden，让底部检视舱可以 sticky 跟随滚屏！ */
}
.vmap-top{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:11px 16px;border-bottom:1.5px dashed var(--lab-border-soft);
  background:var(--lab-surface-2);border-radius:18px 18px 0 0;
}
.vmap-jumps{
  display:flex;gap:5px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;
  min-width:0;flex:1;padding:3px 4px 5px 2px;
}
.vmap-jumps::-webkit-scrollbar{display:none}
.vmap-j{
  flex:0 0 auto;white-space:nowrap;
  padding:4px 9px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 11px ui-monospace,monospace;cursor:pointer;
}
.vmap-j:hover{background:var(--primary-bg);color:var(--ink)}
.vmap-j.is-cur{background:var(--accent);color:var(--on-accent)}
.xa-night .vmap-j.is-cur{background:var(--accent-deep)}

/* 全宽自适应蓝图画板（桌面与 390px 手机均 100% 宽度，彻底告别横向滚动条！） */
.vmap-board{
  position:relative;width:100%;
  background-color:var(--bg);
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to bottom,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 28px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 28px);
}
.vmap-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:block}
.vm-zone{fill:var(--lab-surface);fill-opacity:.56;stroke:var(--lab-border-soft);stroke-width:1.5;stroke-dasharray:5 5}
.xa-night .vm-zone{fill-opacity:.32}
.vm-edge{fill:none;stroke:var(--lab-border-soft);stroke-width:2.4;transition:stroke 220ms,stroke-width 220ms}
.vm-edge.is-done{stroke:var(--accent);opacity:.72}
.vm-edge.is-path{stroke:var(--primary);stroke-width:3.2;opacity:1;stroke-dasharray:8 5;animation:edge-flow 1.3s linear infinite}
.vm-bridge-stem{fill:none;stroke:var(--lab-border-soft);stroke-width:2;stroke-linecap:round;transition:stroke 220ms}
.vm-bridge-stem.is-done{stroke:var(--accent);opacity:.78}
.vm-bridge-stem.is-path{stroke:var(--primary);stroke-width:2.6}
.vm-chev{fill:none;stroke:var(--lab-border-soft);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:stroke 220ms}
.vm-chev.is-done{stroke:var(--accent);opacity:.85}
.vm-chev.is-path{stroke:var(--primary);stroke-width:2.5}
@keyframes edge-flow{from{stroke-dashoffset:26}to{stroke-dashoffset:0}}

/* 章节星团头（支持点击折叠/展开！） */
.vm-chap-hd{
  position:absolute;left:18px;right:18px;
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:7px 12px;border-radius:12px;border:1.5px solid var(--line);
  background:var(--lab-surface);cursor:pointer;z-index:4;
  transition:background var(--dur-fast),box-shadow var(--dur-fast);
}
.vm-chap-hd:hover{background:var(--primary-bg);box-shadow:2px 2px 0 var(--line)}
.vm-chap-hd.is-collapsed{
  border-width:2px;box-shadow:3px 3px 0 var(--line);background:var(--lab-surface);
}
.vm-chap-hd.is-done{border-color:var(--accent)}
.vm-ch-l{display:flex;align-items:center;gap:9px;min-width:0}
.vm-ch-no{
  font:800 11px/1 ui-monospace,monospace;padding:4px 7px;border-radius:6px;flex:0 0 auto;
  background:var(--accent);color:var(--on-accent);
}
.xa-night .vm-ch-no{background:var(--accent-deep)}
.vm-ch-title{font:800 14px/1.25 var(--round);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vm-ch-r{display:flex;align-items:center;gap:8px;flex:0 0 auto;font:800 11.5px ui-monospace,monospace;color:var(--ink2)}

/* 桌面端：星轨节点（球体 + 下方紧凑标签） */
.vm-node{
  position:absolute;transform:translate(-50%,-50%);
  border:0;background:transparent;padding:0;cursor:pointer;
  display:flex;flex-direction:column;align-items:center;gap:5px;z-index:5;
  transition:transform 220ms var(--ease-spring);
}
.vm-node:hover{z-index:9;transform:translate(-50%,-50%) scale(1.1)}
.vm-node.is-sel{z-index:10;transform:translate(-50%,-50%) scale(1.12)}

/* 手机端居中对称 S 弯星轨节点（28% / 72% 交替，圆球精确定位在路径节点上，标签居中挂在正下方） */
.vm-node.is-mobile{
  transform:translate(-50%,0);
  flex-direction:column;align-items:center;gap:6px;
}
.vm-node.is-mobile:hover{z-index:9;transform:translate(-50%,0) scale(1.06)}
.vm-node.is-mobile.is-sel{z-index:10;transform:translate(-50%,0) scale(1.08)}
.vm-node.is-mobile .vm-orb{flex:0 0 auto}
.vm-node.is-mobile .vm-tag{
  max-width:144px;white-space:normal;text-align:center;
  padding:4px 8px;border-radius:8px;font-size:11.5px;line-height:1.32;
  overflow:visible;text-overflow:clip;
}

.vm-orb{
  width:36px;height:36px;border-radius:50%;
  border:2.5px solid var(--line);background:var(--lab-surface);
  display:grid;place-items:center;font:800 11px/1 ui-monospace,monospace;color:var(--ink);
  box-shadow:2px 2px 0 var(--line);
}
.vm-node.st-done .vm-orb{background:var(--accent);color:var(--on-accent)}
.xa-night .vm-node.st-done .vm-orb{background:var(--accent-deep)}
.vm-node.st-cur .vm-orb{
  background:var(--primary);color:#fff;width:40px;height:40px;font-size:11.5px;
  box-shadow:0 0 0 5px rgba(255,106,61,.26), 2px 2px 0 var(--line);
  animation:orb-pulse 2.2s ease-in-out infinite;
}
.vm-node.st-wip .vm-orb{background:var(--primary-bg);color:var(--primary-ink)}
.vm-node.st-todo .vm-orb{border-style:dashed;background:var(--lab-surface-2);color:var(--ink2);box-shadow:none}
.vm-node.is-sel .vm-orb{box-shadow:0 0 0 4px var(--accent), 3px 3px 0 var(--line)}
@keyframes orb-pulse{0%,100%{box-shadow:0 0 0 4px rgba(255,106,61,.25),2px 2px 0 var(--line)}50%{box-shadow:0 0 0 10px rgba(255,106,61,.08),2px 2px 0 var(--line)}}

.vm-tag{
  font:800 11.5px/1.25 var(--sans);color:var(--ink);
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  padding:3px 8px;border-radius:7px;white-space:nowrap;max-width:168px;
  overflow:hidden;text-overflow:ellipsis;
}
.vm-node.is-sel .vm-tag{border-color:var(--line);background:var(--primary-bg);color:var(--primary-ink)}
.vm-sat{
  position:absolute;top:-8px;left:calc(50% + 14px);
  font:800 9.5px/1 var(--sans);padding:2px 6px;border-radius:999px;
  background:var(--primary);color:#fff;border:1.5px solid var(--line);white-space:nowrap;
}
.vm-sat-inline{
  font:800 10px/1 var(--sans);padding:2px 6px;border-radius:999px;
  background:var(--primary);color:#fff;border:1px solid var(--line);white-space:nowrap;
}

/* 底部 Sticky 标本检视舱（滚到第 10 章也能随时检视并一键打开） */
.const-inspector{
  position:sticky;bottom:10px;z-index:20;
  padding:14px 18px;border-top:2px solid var(--line);background:var(--lab-surface);
  border-radius:0 0 18px 18px;
  box-shadow:0 -6px 18px rgba(29,27,58,.08);
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
}
.ci-meta{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}
.ci-lineage{font:800 11px ui-monospace,monospace;color:var(--accent);letter-spacing:.05em}
.ci-title{margin:0;font:800 16.5px/1.3 var(--round);color:var(--ink)}
.ci-sub{font-size:12.5px;color:var(--ink2)}
.ci-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

/* ══════════════════════════════════════════════════════════════
   模式 2 · 瑞士实用主义学习账本（极简清单）
   ══════════════════════════════════════════════════════════════ */
.ledger-shell{border:2px solid var(--line);border-radius:20px;background:var(--lab-surface);box-shadow:var(--shadow);overflow:hidden}
.ledger-bar{padding:12px 16px;border-bottom:2px solid var(--line);background:var(--lab-surface-2);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ledger-filters{display:flex;gap:6px;flex-wrap:wrap}
.l-pill{padding:5px 11px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface);color:var(--ink2);font:800 12px var(--sans);cursor:pointer}
.l-pill.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .l-pill.is-on{background:var(--accent-deep)}
.ledger-search{display:flex;align-items:center;gap:7px;flex:1;min-width:180px;max-width:280px;padding:5px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface)}
.ledger-search input{border:0;background:transparent;color:var(--ink);font:700 13px var(--sans);width:100%;outline:none}

.ledger-groups{display:flex;flex-direction:column}
.l-group{border-bottom:1.5px solid var(--lab-border-soft)}
.l-group:last-child{border-bottom:0}
.l-group summary{list-style:none;cursor:pointer;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:var(--bg)}
.l-group summary::-webkit-details-marker{display:none}
.l-group summary:hover{background:var(--lab-surface-2)}
.lg-l{display:flex;align-items:center;gap:10px}
.lg-no{font:800 11px ui-monospace,monospace;padding:3px 7px;border-radius:6px;border:1.5px solid var(--line);background:var(--lab-surface);color:var(--accent)}
.lg-t{font:800 15px var(--round);color:var(--ink)}
.lg-r{display:flex;align-items:center;gap:10px;font:800 12px ui-monospace,monospace;color:var(--ink2)}
.lg-mini-bar{width:64px;height:6px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface);overflow:hidden}
.lg-mini-bar i{display:block;height:100%;background:var(--accent)}

.l-row{display:grid;grid-template-columns:30px 58px minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:10px 18px;border-top:1px solid var(--line-hair);background:var(--lab-surface)}
.l-row:hover{background:var(--primary-bg)}
.l-row.is-done .l-title{color:var(--ink2)}
.l-chk{width:22px;height:22px;border-radius:7px;border:2px solid var(--line);background:var(--lab-surface-2);color:transparent;font:800 12px/1 var(--sans);cursor:pointer;display:grid;place-items:center}
.l-chk.is-done{background:var(--accent);color:var(--on-accent)}
.xa-night .l-chk.is-done{background:var(--accent-deep)}
.l-sec{font:800 12px ui-monospace,monospace;color:var(--accent)}
.l-title{font:700 14px/1.35 var(--sans);color:var(--ink);text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.l-badge{font:800 10.5px var(--sans);padding:2px 7px;border-radius:999px;border:1.5px solid var(--line);background:var(--lab-surface-2);color:var(--primary-ink)}
.l-go{font:800 12px var(--sans);color:var(--accent);text-decoration:none;padding:4px 9px;border-radius:8px;white-space:nowrap}
.l-empty{padding:28px;text-align:center;color:var(--ink2);font-size:13.5px}

/* ── 右侧悬浮伴读工作台（留足右/底硬阴影安全距，绝不切卡底边！） ── */
.atlas-rail{
  position:sticky;top:70px;display:flex;flex-direction:column;gap:12px;
  max-height:calc(100vh - 76px);overflow-y:auto;scrollbar-width:thin;
  padding:3px 6px 14px 3px;
}
.rail-card{background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;box-shadow:3px 3px 0 var(--line);padding:13px 15px}
.rail-card h3{margin:0 0 9px;font:800 14.5px/1.3 var(--round);color:var(--ink)}
.dist-list{
  display:flex;flex-direction:column;gap:7px;
  max-height:224px;overflow-y:auto;scrollbar-width:thin;padding:2px 6px 4px 2px;
}
.dist-row{display:flex;flex-direction:column;gap:4px}
.dist-top{display:flex;justify-content:space-between;gap:8px;font:700 12px var(--sans);color:var(--ink2)}
.dist-top span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dist-top b{color:var(--ink);flex:0 0 auto}
.dist-bar{height:7px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);overflow:hidden}
.dist-bar i{display:block;height:100%;background:var(--accent);border-radius:999px}

.r-pl-list{
  display:flex;flex-direction:column;gap:6px;
  max-height:194px;overflow-y:auto;scrollbar-width:thin;padding:2px 6px 5px 2px;
}
.r-pl-list.is-expanded{max-height:460px}
.r-pl-more{
  margin-top:8px;width:100%;padding:6px 10px;border:1.5px dashed var(--line-hair);border-radius:10px;
  background:transparent;color:var(--ink2);font:800 12px var(--sans);cursor:pointer;
}
.r-pl-more:hover{border-style:solid;border-color:var(--line);background:var(--primary-bg);color:var(--ink)}
.r-pl{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border:1.5px solid var(--lab-border-soft);border-radius:10px;background:var(--lab-surface-2);font:700 12.5px var(--sans);color:var(--ink);cursor:pointer}
.r-pl.is-on{background:var(--lab-surface);border-color:var(--accent)}
.r-pl.is-base{cursor:default;opacity:.88}
.r-dot{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--line);font:800 11px var(--sans);background:var(--lab-surface-3);color:var(--ink2);flex:0 0 auto}
.r-pl.is-on .r-dot{background:var(--accent);color:var(--on-accent)}
.xa-night .r-pl.is-on .r-dot{background:var(--accent-deep)}

.rail-links{display:flex;flex-direction:column;gap:6px}
.rail-link{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border:2px solid var(--line);border-radius:11px;background:var(--lab-surface-2);text-decoration:none;color:var(--ink);font:800 12.5px var(--sans)}
.rail-link:hover{background:var(--primary-bg)}

@media (max-width:980px){
  .atlas-grid{grid-template-columns:minmax(0,1fr)}
  .atlas-rail{position:static;max-height:none;overflow:visible}
  .dist-list,.r-pl-list{max-height:none;overflow:visible}
}
@media (max-width:720px){
  .ah-folder-lbl{display:none}
  .ah-body{grid-template-columns:minmax(0,1fr);padding:18px 16px 20px}
  .ah-gauge{flex-direction:row;justify-content:flex-start;text-align:left;justify-self:start;width:auto}
  .const-inspector{
    flex-direction:row;align-items:center;flex-wrap:nowrap;
    padding:9px 12px;gap:8px;bottom:6px;
  }
  .ci-lineage,.ci-sub{display:none}
  .ci-title{font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ci-acts{flex:0 0 auto;flex-wrap:nowrap;gap:6px}
  .ci-acts .lab-btn{padding:5px 9px;font-size:11.5px}
  .l-row{grid-template-columns:26px 48px minmax(0,1fr) auto;padding:9px 12px}
  .l-badge,.l-badge-empty{display:none}
  .atlas-scrim{background:linear-gradient(180deg, rgba(255,255,255,.94) 0%, rgba(255,255,255,.80) 70%, rgba(255,255,255,.58) 100%)}
  .xa-night .atlas-scrim{background:linear-gradient(180deg, rgba(34,30,46,.94) 0%, rgba(34,30,46,.82) 70%, rgba(34,30,46,.62) 100%)}
}
`;

  const body = `
<section class="atlas-hero">
  <canvas id="ah-canvas" aria-hidden="true"></canvas>
  <div class="atlas-scrim" aria-hidden="true"></div>
  <div class="ah-top">
    <a class="lab-btn" href="case-7-home-concepts.html" style="padding:5px 12px">← 返回多课程空间 (07)</a>
    <div class="ah-switch" id="ah-switch" aria-label="快速切换课程"></div>
  </div>
  <div class="ah-body" id="ah-body"></div>
</section>

<div class="atlas-grid">
  <main>
    <div class="atlas-ctrl-bar">
      <div style="font:800 13px var(--sans);color:var(--ink2)" id="atlas-mode-hint">✦ 纵向 S 弯图谱：点击章头可折叠已学章节</div>
      <div class="atlas-mode" id="atlas-mode" data-slide-group role="tablist" aria-label="切换星轨图谱或实用清单">
        <button type="button" class="is-on" data-am="atlas" role="tab" aria-selected="true">✦ 漫游图谱</button>
        <button type="button" data-am="compact" role="tab" aria-selected="false">☰ 极简清单</button>
      </div>
    </div>

    <!-- 模式 1：纵向自适应 S 形星轨漫游图 -->
    <div class="mode-pane is-on" id="pane-atlas">
      <section class="vmap-shell">
        <div class="vmap-top">
          <div class="vmap-jumps" id="vmap-jumps" data-drag-scroll data-scroll-fade></div>
          <button type="button" class="lab-btn is-ghost" id="btn-fold-done" style="padding:4px 10px;font-size:11.5px">收起已通关章</button>
        </div>
        <div class="vmap-board" id="vmap-board"></div>
        <div class="const-inspector" id="const-inspector"></div>
      </section>
    </div>

    <!-- 模式 2：瑞士实用主义学习账本 -->
    <div class="mode-pane" id="pane-ledger">
      <section class="ledger-shell">
        <div class="ledger-bar">
          <div class="ledger-filters" id="ledger-filters">
            <button type="button" class="l-pill is-on" data-lf="all">全部</button>
            <button type="button" class="l-pill" data-lf="todo">未完成</button>
            <button type="button" class="l-pill" data-lf="focus">含重点·追问</button>
            <button type="button" class="l-pill" data-lf="done">已精读</button>
          </div>
          <div class="ledger-search">
            <span style="color:var(--ink2)">⌕</span>
            <input type="search" id="ledger-q" placeholder="快速筛章节标题或编号…">
          </div>
        </div>
        <div class="ledger-groups" id="ledger-groups"></div>
      </section>
    </div>
  </main>

  <aside class="atlas-rail" aria-label="课程仪表与插件坞">
    <div class="rail-card">
      <h3>章节掌握度分布</h3>
      <div class="dist-list" id="dist-list"></div>
    </div>
    <div class="rail-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px">
        <h3 style="margin:0">本课插件坞 <small id="r-pl-cnt" style="font:700 11.5px ui-monospace,monospace;color:var(--accent)"></small></h3>
        <a href="case-11-ai-studio.html" style="font:800 11.5px var(--sans);color:var(--accent);text-decoration:none">全部 →</a>
      </div>
      <div class="r-pl-list" id="r-pl-list"></div>
      <button type="button" class="r-pl-more" id="r-pl-more"></button>
    </div>
    <div class="rail-card">
      <h3>关联学习入口</h3>
      <div class="rail-links">
        <a class="rail-link" href="case-8-exam-arena.html"><span>${IC("zap")} 考前冲刺与 5 秒判型</span><span>→</span></a>
        <a class="rail-link" href="case-10-ai-companion.html"><span>↳ AI 省流卡伴读档案</span><span>→</span></a>
        <a class="rail-link" href="case-9-living-figures.html"><span>◈ 活几何插图实验台</span><span>→</span></a>
      </div>
    </div>
  </aside>
</div>

<!-- 文件夹内多课程溢出切换弹层 -->
<dialog class="sib-dlg" id="sib-dlg" aria-label="切换本文件夹内其他课程">
  <div class="sib-hd">
    <h3 id="sib-title">${IC("folder")} 文件夹内全部课程</h3>
    <button type="button" class="lab-btn is-ghost" id="close-sib" style="padding:4px 9px">✕</button>
  </div>
  <div class="sib-q"><input type="search" id="sib-q" placeholder="快速筛选本文件夹课程…"></div>
  <div class="sib-list" id="sib-list"></div>
</dialog>
`;

  const extraJs = `
(function(){
  ${LIVING_CANVAS_JS}
  var COURSES=${JSON.stringify(COURSES_DATA)};
  var FOLDERS=${JSON.stringify(DEFAULT_FOLDERS)};
  var PLUGINS=[
    {id:"scratch",name:"方格草稿纸"},
    {id:"anatomy",name:"公式语义解剖"},
    {id:"figures",name:"活几何插图"},
    {id:"redsheet",name:"红板盲背"},
    {id:"ask",name:"AI 省流伴读"},
    {id:"scaffold",name:"三阶防剧透例题"},
    {id:"margin",name:"页边贴纸批注"},
    {id:"stamps",name:"错题三态印章"}
  ];
  var plExpanded=false;

  function getParamCourse(){
    try{
      var sp=new URLSearchParams(location.search);
      var id=sp.get("course");
      if(id && COURSES.some(function(c){return c.id===id;})) return id;
    }catch(e){}
    return COURSES[0].id;
  }

  var curId=getParamCourse();
  var CIRC=2*Math.PI*34;
  var canvasCtrl=null;
  var collapsedChaps={}; /* 默认折叠或按用户点击折叠星团 */
  var selectedNodeKey=null;
  var ledgerFilter="all";
  var ledgerQuery="";

  function curCourse(){return COURSES.find(function(x){return x.id===curId;})||COURSES[0];}

  function getDoneMap(cid){
    try{
      var saved=JSON.parse(localStorage.getItem("learn-cp-done-"+cid)||"null");
      if(saved && typeof saved==="object") return saved;
    }catch(e){}
    var init={};
    var c=COURSES.find(function(x){return x.id===cid;})||COURSES[0];
    c.chapters.forEach(function(ch){
      ch.sections.forEach(function(s){if(s.status==="done") init[s.sec]=true;});
    });
    return init;
  }
  function saveDoneMap(cid, m){try{localStorage.setItem("learn-cp-done-"+cid,JSON.stringify(m));}catch(e){}}

  function getPluginState(cid){
    try{
      var saved=JSON.parse(localStorage.getItem("learn-cp-pl-"+cid)||"null");
      if(saved && typeof saved==="object") return saved;
    }catch(e){}
    return {scratch:true,anatomy:true,figures:true,redsheet:false,ask:true};
  }
  function savePluginState(cid, st){try{localStorage.setItem("learn-cp-pl-"+cid,JSON.stringify(st));}catch(e){}}

  function computeStats(c, doneMap){
    var total=0, done=0;
    c.chapters.forEach(function(ch){
      ch.sections.forEach(function(s){total++;if(doneMap[s.sec]) done++;});
    });
    return {total:total,done:done,pct:Math.round(done/Math.max(1,total)*100)};
  }

  /* ══════════════════════════════════════════════════════════════
     纵向自适应 S 形知识星轨引擎（100% 容器宽度，桌面蛇形长卷 / 手机原生竖向星轨）
     ══════════════════════════════════════════════════════════════ */
  function renderVerticalMap(c, doneMap){
    var board=document.getElementById("vmap-board");
    var W=Math.max(300, Math.floor(board.clientWidth || 760));
    var isMob=W < 540;

    /* 构造完整依赖链（无论章节是否折叠，依赖链保持完整） */
    var allNodes=[], prevAll=null;
    c.chapters.forEach(function(ch){
      ch.sections.forEach(function(s){
        var st=doneMap[s.sec]?"done":(s.status==="cur"?"cur":(s.status==="wip"?"wip":"todo"));
        var nd={key:s.sec,sec:s.sec,title:s.title,href:s.href,badge:s.badge||"",chId:ch.id,chNo:ch.no,chTitle:ch.title,st:st,prev:prevAll?prevAll.key:null};
        allNodes.push(nd);
        prevAll=nd;
      });
    });

    if(!selectedNodeKey || !allNodes.some(function(n){return n.key===selectedNodeKey;})){
      var curN=allNodes.find(function(n){return n.st==="cur";})||allNodes[0];
      selectedNodeKey=curN?curN.key:null;
    }
    var byKey={};allNodes.forEach(function(n){byKey[n.key]=n;});
    var ancSet={}, ancChain=[];
    var walk=byKey[selectedNodeKey];
    while(walk){ancSet[walk.key]=true;ancChain.unshift("§"+walk.sec);walk=walk.prev?byKey[walk.prev]:null;}

    /* 计算每章星团与每个可见点的自适应坐标（章内曲线严格封闭在章内，章间经由独立门户中轴导管直连，绝不穿过任何章节头！） */
    var y=18;
    var zones=[], headers=[], visibleNodes=[], edges=[], bridges=[];
    var prevChapMeta=null; /* {bottomY, allDone, inPath} */

    c.chapters.forEach(function(ch){
      var chDone=ch.sections.filter(function(s){return !!doneMap[s.sec];}).length;
      var allDone=chDone>=ch.sections.length;
      var isFolded=!!collapsedChaps[ch.id];
      var chInPath=ch.sections.some(function(s){return !!ancSet[s.sec];});

      /* 章间独立垂直门户导管：严格位于两章之间的留白缝隙中，桌面与手机均沿中轴对齐！ */
      if(prevChapMeta){
        var bx=W/2;
        var bOnPath=prevChapMeta.inPath && chInPath;
        var bDone=prevChapMeta.allDone && allDone;
        bridges.push({x:bx,y1:prevChapMeta.bottomY,y2:y,onPath:bOnPath,done:bDone});
      }

      if(isFolded){
        var fy=y;
        headers.push({ch:ch,y:fy,done:chDone,allDone:allDone,folded:true});
        prevChapMeta={bottomY:fy+44,allDone:allDone,inPath:chInPath};
        y=fy+44+30;
        return;
      }

      var zTop=y;
      headers.push({ch:ch,y:zTop+10,done:chDone,allDone:allDone,folded:false});
      var startY=zTop+102;
      var secs=ch.sections;
      var prevInChap=null;

      if(isMob){
        var leftX=W*0.28, rightX=W*0.72, mobGap=90;
        var mobStartY=zTop+100;
        secs.forEach(function(s,si){
          var nd=byKey[s.sec];
          var nx=secs.length===1 ? W*0.5 : (si%2===0 ? leftX : rightX);
          var ny=mobStartY + si*mobGap;
          var pt={x:nx,y:ny,node:nd,mobile:true,inPath:!!ancSet[nd.key],done:nd.st==="done"};
          visibleNodes.push(pt);
          if(prevInChap){
            edges.push({from:prevInChap,to:pt,onPath:prevInChap.inPath && pt.inPath,done:prevInChap.done && pt.done});
          }
          prevInChap=pt;
        });
        var zH=100 + Math.max(0,secs.length-1)*mobGap + 74;
        zones.push({x:12,y:zTop,w:W-24,h:zH,ch:ch});
        prevChapMeta={bottomY:zTop+zH,allDone:allDone,inPath:chInPath};
        y=zTop+zH+32;
      }else{
        /* 桌面端：每章第 1 行固定自然从左到右，偶数行右到左蛇形折返，彻底消除阅读逆行！ */
        var perRow=3;
        var rows=Math.ceil(secs.length/perRow);
        var padX=Math.max(82, W*0.13);
        var spanX=W-padX*2;
        var rowGap=100;

        secs.forEach(function(s,si){
          var nd=byKey[s.sec];
          var rIdx=Math.floor(si/perRow);
          var inRowCount=Math.min(perRow, secs.length - rIdx*perRow);
          var posInRow=si%perRow;
          var rtl=(rIdx%2)===1;
          var colSlot=rtl ? (inRowCount-1-posInRow) : posInRow;
          var frac=inRowCount===1 ? 0.5 : (colSlot/(inRowCount-1));
          var nx=padX + frac*spanX;
          var waveY=(inRowCount===3 && colSlot===1) ? -12 : 6;
          var ny=startY + rIdx*rowGap + waveY + 14;
          var pt={x:nx,y:ny,node:nd,mobile:false,inPath:!!ancSet[nd.key],done:nd.st==="done"};
          visibleNodes.push(pt);
          if(prevInChap){
            edges.push({from:prevInChap,to:pt,onPath:prevInChap.inPath && pt.inPath,done:prevInChap.done && pt.done});
          }
          prevInChap=pt;
        });
        var zH=96 + rows*rowGap + 24;
        zones.push({x:14,y:zTop,w:W-28,h:zH,ch:ch});
        prevChapMeta={bottomY:zTop+zH,allDone:allDone,inPath:chInPath};
        y=zTop+zH+34;
      }
    });

    var totalH=Math.max(240, y-8);
    board.style.height=totalH+"px";

    /* 渲染 SVG 区域、章内曲线与章间门户导管 */
    var svgParts=[];
    zones.forEach(function(z){
      svgParts.push('<rect class="vm-zone" x="'+z.x+'" y="'+z.y+'" width="'+z.w+'" height="'+z.h+'" rx="16"></rect>');
    });
    /* 章间极简细线引导箭头（上下各留 5px 呼吸缝隙，移除突兀圆点与实心黑块，轻盈自然！） */
    bridges.forEach(function(br){
      var stCls=br.onPath?" is-path":(br.done?" is-done":"");
      var yStart=br.y1+5;
      var yTip=br.y2-5;
      if(yTip<=yStart+6) return;
      svgParts.push(
        '<line class="vm-bridge-stem'+stCls+'" x1="'+br.x.toFixed(1)+'" y1="'+yStart.toFixed(1)+'" x2="'+br.x.toFixed(1)+'" y2="'+yTip.toFixed(1)+'"></line>'+
        '<polyline class="vm-chev'+stCls+'" points="'+(br.x-5).toFixed(1)+','+(yTip-5.5).toFixed(1)+' '+br.x.toFixed(1)+','+yTip.toFixed(1)+' '+(br.x+5).toFixed(1)+','+(yTip-5.5).toFixed(1)+'"></polyline>'
      );
    });
    edges.forEach(function(e){
      var a=e.from, b=e.to;
      var cls="vm-edge"+(e.onPath?" is-path":(e.done?" is-done":""));
      var d="";
      if(Math.abs(a.y-b.y)<36){
        var midX=(a.x+b.x)/2;
        d="M "+a.x.toFixed(1)+" "+a.y.toFixed(1)+" Q "+midX.toFixed(1)+" "+(Math.min(a.y,b.y)-14).toFixed(1)+", "+b.x.toFixed(1)+" "+b.y.toFixed(1);
      }else{
        var midY=(a.y+b.y)/2;
        d="M "+a.x.toFixed(1)+" "+a.y.toFixed(1)+" C "+a.x.toFixed(1)+" "+midY.toFixed(1)+", "+b.x.toFixed(1)+" "+midY.toFixed(1)+", "+b.x.toFixed(1)+" "+b.y.toFixed(1);
      }
      svgParts.push('<path class="'+cls+'" d="'+d+'"></path>');
    });

    var hdrHtml=headers.map(function(h){
      return '<button type="button" class="vm-chap-hd'+(h.folded?" is-collapsed":"")+(h.allDone?" is-done":"")+'" id="vch-'+h.ch.id+'" data-fold-ch="'+h.ch.id+'" style="top:'+h.y+'px">'+
        '<div class="vm-ch-l"><span class="vm-ch-no">'+h.ch.no+'</span><span class="vm-ch-title">'+h.ch.title+'</span></div>'+
        '<div class="vm-ch-r"><span>'+h.done+'/'+h.ch.sections.length+(h.allDone?" 已通关":"")+'</span><span>'+(h.folded?"展开 ▾":"收起 ▴")+'</span></div>'+
      '</button>';
    }).join("");

    var nodesHtml=visibleNodes.map(function(pt){
      var n=pt.node;
      var sel=n.key===selectedNodeKey;
      var cls="vm-node st-"+n.st+(sel?" is-sel":"")+(pt.mobile?" is-mobile":"");
      if(pt.mobile){
        var orbR=n.st==="cur"?20:18;
        return '<button type="button" class="'+cls+'" data-nkey="'+n.key+'" style="left:'+pt.x.toFixed(1)+'px;top:'+(pt.y-orbR).toFixed(1)+'px">'+
          (n.badge?'<span class="vm-sat">'+n.badge+'</span>':'')+
          '<span class="vm-orb">'+(n.st==="done"?"✓":n.sec)+'</span>'+
          '<span class="vm-tag">§'+n.sec+' '+n.title+'</span>'+
        '</button>';
      }
      return '<button type="button" class="'+cls+'" data-nkey="'+n.key+'" style="left:'+pt.x.toFixed(1)+'px;top:'+pt.y.toFixed(1)+'px">'+
        (n.badge?'<span class="vm-sat">'+n.badge+'</span>':'')+
        '<span class="vm-orb">'+(n.st==="done"?"✓":n.sec)+'</span>'+
        '<span class="vm-tag">'+n.title+'</span>'+
      '</button>';
    }).join("");

    board.innerHTML='<svg class="vmap-svg" viewBox="0 0 '+W+' '+totalH+'" aria-hidden="true">'+svgParts.join("")+'</svg>'+hdrHtml+nodesHtml;

    /* 顶部章节快跳芯片 + 一键收起已通关状态 */
    document.getElementById("vmap-jumps").innerHTML=c.chapters.map(function(ch){
      var hasSel=ch.sections.some(function(s){return s.sec===selectedNodeKey;});
      return '<button type="button" class="vmap-j'+(hasSel?" is-cur":"")+'" data-jump-ch="'+ch.id+'">'+ch.no+'</button>';
    }).join("");

    var doneChaps=c.chapters.filter(function(ch){return ch.sections.every(function(s){return !!doneMap[s.sec];});});
    var allDoneFolded=doneChaps.length>0 && doneChaps.every(function(ch){return !!collapsedChaps[ch.id];});
    document.getElementById("btn-fold-done").textContent=allDoneFolded?"展开全部 "+c.chapters.length+" 章":"收起已通关章";

    /* 底部 Sticky 标本检视舱 */
    var cur=byKey[selectedNodeKey]||allNodes[0];
    if(cur){
      var isDone=!!doneMap[cur.sec];
      var lineageTxt=ancChain.length>4
        ? ancChain[0]+" → … → "+ancChain.slice(-3).join(" → ")
        : ancChain.join(" → ");
      document.getElementById("const-inspector").innerHTML=
        '<div class="ci-meta">'+
          '<span class="ci-lineage">前置路径：'+lineageTxt+'</span>'+
          '<h3 class="ci-title">§'+cur.sec+' '+cur.title+(cur.badge?' · <span style="color:var(--primary-ink);font-size:12.5px">'+cur.badge+'</span>':'')+'</h3>'+
          '<div class="ci-sub">'+cur.chNo+' '+cur.chTitle+' · 状态：<b>'+(isDone?"已精读 ✓":(cur.st==="cur"?"上次读到":"待开启"))+'</b></div>'+
        '</div>'+
        '<div class="ci-acts">'+
          '<button type="button" class="lab-btn is-ghost" id="ci-toggle-done" data-sec="'+cur.sec+'">'+(isDone?"↺ 标为未学":"✓ 标为已精读")+'</button>'+
          '<a class="lab-btn is-accent" href="'+cur.href+'">翻开本节学案 →</a>'+
        '</div>';
    }
  }

  /* ── 模式 2：瑞士实用主义学习账本 ── */
  function renderLedger(c, doneMap){
    var q=ledgerQuery.trim().toLowerCase();
    var groupsHtml=c.chapters.map(function(ch){
      var chDone=ch.sections.filter(function(s){return !!doneMap[s.sec];}).length;
      var chPct=Math.round(chDone/Math.max(1,ch.sections.length)*100);
      var rows=ch.sections.filter(function(s){
        var isDone=!!doneMap[s.sec];
        if(ledgerFilter==="done" && !isDone) return false;
        if(ledgerFilter==="todo" && isDone) return false;
        if(ledgerFilter==="focus" && !s.badge) return false;
        if(q && (s.sec+" "+s.title+" "+(s.badge||"")).toLowerCase().indexOf(q)<0) return false;
        return true;
      });
      if(!rows.length) return "";
      return '<details class="l-group" open>'+
        '<summary>'+
          '<div class="lg-l"><span class="lg-no">'+ch.no+'</span><span class="lg-t">'+ch.title+'</span></div>'+
          '<div class="lg-r"><span>'+chDone+'/'+ch.sections.length+'</span><span class="lg-mini-bar"><i style="width:'+chPct+'%"></i></span></div>'+
        '</summary>'+
        '<div class="l-rows">'+
          rows.map(function(s){
            var isDone=!!doneMap[s.sec];
            return '<div class="l-row'+(isDone?" is-done":"")+'">'+
              '<button type="button" class="l-chk'+(isDone?" is-done":"")+'" data-toggle-sec="'+s.sec+'" aria-pressed="'+(isDone?"true":"false")+'">'+(isDone?"✓":"")+'</button>'+
              '<span class="l-sec">§'+s.sec+'</span>'+
              '<a class="l-title" href="'+s.href+'">'+s.title+'</a>'+
              (s.badge?'<span class="l-badge">'+s.badge+'</span>':'<span class="l-badge-empty"></span>')+
              '<a class="l-go" href="'+s.href+'">打开 →</a>'+
            '</div>';
          }).join("")+
        '</div>'+
      '</details>';
    }).filter(Boolean).join("");
    document.getElementById("ledger-groups").innerHTML=groupsHtml || '<div class="l-empty">当前筛选下暂无匹配小节。</div>';
  }

  function renderAll(){
    var c=curCourse();
    var doneMap=getDoneMap(c.id);
    var stats=computeStats(c,doneMap);

    /* 右上角仅限「当前课程所属文件夹」内的同组课程 + 超出上限自动收纳进 ＋N ▾ 弹层（多端适配） */
    var fld=FOLDERS.find(function(f){return f.id===c.folderId;})||{id:c.folderId,name:"本组课程"};
    var siblings=COURSES.filter(function(x){return x.folderId===c.folderId;});
    var maxVis=window.innerWidth<640?2:3;
    var vis=[];
    if(siblings.length<=maxVis){
      vis=siblings.slice();
    }else{
      var ci=siblings.findIndex(function(x){return x.id===c.id;});
      var start=Math.max(0,Math.min(ci,siblings.length-maxVis));
      vis=siblings.slice(start,start+maxVis);
      if(!vis.some(function(x){return x.id===c.id;})) vis[0]=c;
    }
    var hiddenCnt=Math.max(0,siblings.length-vis.length);
    document.getElementById("ah-switch").innerHTML=
      '<span class="ah-folder-lbl">'+window.__labIcon("folder")+' '+fld.name+'</span>'+
      vis.map(function(x){
        return '<a class="ah-sw'+(x.id===c.id?" is-on":"")+'" href="?course='+x.id+'" data-cid="'+x.id+'">'+x.code+'</a>';
      }).join("")+
      (hiddenCnt>0?'<button type="button" class="ah-sw is-more" id="btn-sib-more" data-tip="查看本文件夹其余 '+hiddenCnt+' 门课程">＋'+hiddenCnt+' ▾</button>':'');

    var offset=CIRC*(1-stats.pct/100);
    document.getElementById("ah-body").innerHTML=
      '<div>'+
        '<div class="ah-kicker"><span>VOL '+c.idx+'</span><span>·</span><span>'+c.code+'</span><span>·</span><span>'+c.term+'</span></div>'+
        '<div class="ah-title-line"><h1>'+c.name+'</h1><span>'+c.en+'</span></div>'+
        '<p class="ah-blurb">'+c.backBlurb+'</p>'+
        '<a class="ah-resume-card" href="'+c.lastHref+'">'+
          '<div><small>上次学习书签 · 1 秒继续</small><b>'+c.lastSec+'</b></div>'+
          '<span class="ah-resume-go">→</span>'+
        '</a>'+
      '</div>'+
      '<div class="ah-gauge">'+
        '<div class="ah-ring">'+
          '<svg viewBox="0 0 82 82" aria-hidden="true">'+
            '<circle class="r-bg" cx="41" cy="41" r="34"></circle>'+
            '<circle class="r-fg" cx="41" cy="41" r="34" stroke-dasharray="'+CIRC.toFixed(1)+'" stroke-dashoffset="'+offset.toFixed(1)+'"></circle>'+
          '</svg>'+
          '<b>'+stats.pct+'%</b>'+
        '</div>'+
        '<small>已精读 '+stats.done+' / '+stats.total+' 节</small>'+
      '</div>';

    renderVerticalMap(c,doneMap);
    renderLedger(c,doneMap);

    document.getElementById("dist-list").innerHTML=c.chapters.map(function(ch){
      var d=ch.sections.filter(function(s){return !!doneMap[s.sec];}).length;
      var p=Math.round((d/Math.max(1,ch.sections.length))*100);
      return '<div class="dist-row">'+
        '<div class="dist-top"><span>'+ch.no+' '+ch.title+'</span><b>'+p+'%</b></div>'+
        '<div class="dist-bar"><i style="width:'+p+'%"></i></div>'+
      '</div>';
    }).join("");

    var st=getPluginState(c.id);
    var onCnt=PLUGINS.filter(function(p){return !!st[p.id];}).length;
    document.getElementById("r-pl-cnt").textContent=onCnt+"/"+PLUGINS.length;
    var showPl=plExpanded?PLUGINS:PLUGINS.slice(0,4);
    var plList=document.getElementById("r-pl-list");
    plList.classList.toggle("is-expanded",plExpanded);
    plList.innerHTML=
      '<div class="r-pl is-base"><span>'+window.__labIcon("lock")+' 基础阅读（L1）</span><span class="r-dot">✓</span></div>'+
      showPl.map(function(p){
        var on=!!st[p.id];
        return '<button type="button" class="r-pl'+(on?" is-on":"")+'" data-pl="'+p.id+'" aria-pressed="'+(on?"true":"false")+'">'+
          '<span>'+p.name+'</span><span class="r-dot">'+(on?"✓":"+")+'</span>'+
        '</button>';
      }).join("");
    var moreBtn=document.getElementById("r-pl-more");
    if(PLUGINS.length>4){
      moreBtn.style.display="block";
      moreBtn.textContent=plExpanded?"收起插件列表 ▴":"展开其余 "+(PLUGINS.length-4)+" 个插件 ▾";
    }else{
      moreBtn.style.display="none";
    }

    if(canvasCtrl) canvasCtrl.redraw();
  }

  function toggleSectionDone(sec, anchorEl){
    var br=anchorEl&&anchorEl.getBoundingClientRect?anchorEl.getBoundingClientRect():null;
    var m=getDoneMap(curId);
    m[sec]=!m[sec];
    saveDoneMap(curId,m);
    renderAll();
    if(m[sec] && br && (br.width||br.height) && window.__labBurst){
      window.__labBurst(br.left+br.width/2,br.top+br.height/2);
    }
    if(window.__labToast) window.__labToast("§"+sec+(m[sec]?" 已标为精读 ✓":" 已取消精读"));
  }

  /* 文件夹内溢出课程切换弹窗 */
  var sibDlg=document.getElementById("sib-dlg");
  var sibQ=document.getElementById("sib-q");
  function renderSibList(q){
    var c=curCourse();
    var fld=FOLDERS.find(function(f){return f.id===c.folderId;})||{name:"本文件夹"};
    var siblings=COURSES.filter(function(x){return x.folderId===c.folderId;});
    var s=String(q||"").trim().toLowerCase();
    var hits=siblings.filter(function(x){return !s || (x.code+" "+x.name+" "+x.en).toLowerCase().indexOf(s)>=0;});
    document.getElementById("sib-title").innerHTML=window.__labIcon("folder")+" "+fld.name+"（共 "+siblings.length+" 门课）";
    document.getElementById("sib-list").innerHTML=hits.map(function(x){
      return '<a class="sib-row'+(x.id===c.id?" is-on":"")+'" href="?course='+x.id+'" data-cid="'+x.id+'">'+
        '<span><b>'+x.code+'</b> · '+x.name+'</span><small>'+x.pct+'%</small>'+
      '</a>';
    }).join("") || '<div style="padding:14px;text-align:center;color:var(--ink2);font-size:13px">没有匹配课程</div>';
  }
  document.getElementById("close-sib").addEventListener("click",function(){sibDlg.close();});
  sibDlg.addEventListener("click",function(e){if(e.target===sibDlg) sibDlg.close();});
  sibQ.addEventListener("input",function(){renderSibList(sibQ.value);});
  document.getElementById("sib-list").addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("[data-cid]");
    if(!a) return;
    e.preventDefault();
    curId=a.getAttribute("data-cid");
    collapsedChaps={};selectedNodeKey=null;
    if(history.replaceState) history.replaceState(null,"","?course="+curId);
    sibDlg.close();
    renderAll();
  });

  document.getElementById("r-pl-more").addEventListener("click",function(){
    plExpanded=!plExpanded;
    renderAll();
  });

  /* 交互绑定 */
  document.getElementById("ah-switch").addEventListener("click",function(e){
    if(e.target.closest && e.target.closest("#btn-sib-more")){
      sibQ.value="";renderSibList("");sibDlg.showModal();
      return;
    }
    var a=e.target.closest&&e.target.closest("[data-cid]");
    if(!a) return;
    e.preventDefault();
    curId=a.getAttribute("data-cid");
    collapsedChaps={};selectedNodeKey=null;
    if(history.replaceState) history.replaceState(null,"","?course="+curId);
    renderAll();
  });

  document.getElementById("atlas-mode").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-am]");
    if(!b) return;
    var mode=b.getAttribute("data-am");
    document.querySelectorAll("#atlas-mode button").forEach(function(x){
      var on=x===b;x.classList.toggle("is-on",on);x.setAttribute("aria-selected",on?"true":"false");
    });
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    document.getElementById("pane-atlas").classList.toggle("is-on",mode==="atlas");
    document.getElementById("pane-ledger").classList.toggle("is-on",mode==="compact");
    document.getElementById("atlas-mode-hint").textContent=mode==="atlas"
      ? "✦ 纵向 S 弯图谱：点击章头可折叠已学章节"
      : "☰ 极简清单：快速筛选、搜索与打勾记录进度";
    if(mode==="atlas") renderVerticalMap(curCourse(),getDoneMap(curId));
  });

  /* 星图折叠章头、节点点选、快跳、一键收起已通关章 */
  document.getElementById("vmap-board").addEventListener("click",function(e){
    var fh=e.target.closest&&e.target.closest("[data-fold-ch]");
    if(fh){
      var chId=fh.getAttribute("data-fold-ch");
      collapsedChaps[chId]=!collapsedChaps[chId];
      renderVerticalMap(curCourse(),getDoneMap(curId));
      return;
    }
    var n=e.target.closest&&e.target.closest("[data-nkey]");
    if(n){
      selectedNodeKey=n.getAttribute("data-nkey");
      renderVerticalMap(curCourse(),getDoneMap(curId));
    }
  });
  document.getElementById("vmap-jumps").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-jump-ch]");
    if(!b) return;
    var chId=b.getAttribute("data-jump-ch");
    collapsedChaps[chId]=false;
    renderVerticalMap(curCourse(),getDoneMap(curId));
    var el=document.getElementById("vch-"+chId);
    if(el) el.scrollIntoView({behavior:"smooth",block:"center"});
  });
  document.getElementById("btn-fold-done").addEventListener("click",function(){
    var c=curCourse(), dm=getDoneMap(c.id);
    var doneChaps=c.chapters.filter(function(ch){return ch.sections.every(function(s){return !!dm[s.sec];});});
    var allFolded=doneChaps.length>0 && doneChaps.every(function(ch){return !!collapsedChaps[ch.id];});
    if(allFolded){collapsedChaps={};}
    else{doneChaps.forEach(function(ch){collapsedChaps[ch.id]=true;});}
    renderVerticalMap(c,dm);
  });
  document.getElementById("const-inspector").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("#ci-toggle-done");
    if(b) toggleSectionDone(b.getAttribute("data-sec"),b);
  });

  document.getElementById("ledger-filters").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-lf]");
    if(!b) return;
    ledgerFilter=b.getAttribute("data-lf");
    document.querySelectorAll("#ledger-filters button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    renderLedger(curCourse(),getDoneMap(curId));
  });
  document.getElementById("ledger-q").addEventListener("input",function(e){
    ledgerQuery=e.target.value||"";
    renderLedger(curCourse(),getDoneMap(curId));
  });
  document.getElementById("ledger-groups").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-toggle-sec]");
    if(b) toggleSectionDone(b.getAttribute("data-toggle-sec"),b);
  });
  document.getElementById("r-pl-list").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-pl]");
    if(!b) return;
    var pid=b.getAttribute("data-pl");
    var st=getPluginState(curId);
    st[pid]=!st[pid];
    savePluginState(curId,st);
    renderAll();
    if(window.__labToast) window.__labToast((st[pid]?"已挂载插件：":"已卸载插件：")+b.querySelector("span").textContent);
  });

  window.addEventListener("resize",function(){
    renderAll();
  });

  canvasCtrl=createLivingMathCanvas(document.getElementById("ah-canvas"),function(){return {course:curCourse()};});
  /* 默认折叠前两章已通关章？先全部展开让用户直观看到 6 章长卷气势，一点即可收起！ */
  renderAll();
})();
`;

  return shell({
    title: "07B 课程专属主页 · 纵向星轨与实用账本",
    active: "course-page",
    series: 2,
    body,
    extraCss,
    extraJs,
  });
}
