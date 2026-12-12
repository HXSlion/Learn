import { K, shell } from "./shared.mjs";

/* ══════════════════════════════════════════════════════════════
   案例 06：苹果级纸感弹簧动效调校台（Motion Studio）
   1. 弹簧曲线实时赛跑 + 二阶 ODE 刚度/阻尼曲线调参台
   2. 2D 橡皮筋惯性公式卡（真实 rAF 二阶弹簧 + 速度继承）
   3. FLIP 魔术布局重排（6 张微积分题型卡自由滑翔）
   4. 纸墨微粒 & 印章落墨体感测试板
   ══════════════════════════════════════════════════════════════ */
export function buildCase6() {
  const extraCss = `
.ms-grid{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:22px;margin-bottom:26px;align-items:stretch}
.ms-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:22px 24px;margin-bottom:26px;
}
.ms-grid .ms-card{margin-bottom:0}

/* ── 1. 弹簧曲线赛跑台 ── */
.race-tracks{display:flex;flex-direction:column;gap:12px;margin:16px 0}
.race-row{
  display:grid;grid-template-columns:126px minmax(0,1fr);gap:12px;align-items:center;
}
.race-lbl{font:800 13px/1.3 var(--sans);color:var(--ink)}
.race-lbl small{display:block;font:600 11.5px var(--sans);color:var(--ink2)}
.race-lane{
  position:relative;height:44px;border-radius:12px;
  background:var(--lab-surface-2);border:2px solid var(--lab-border-soft);
  padding:4px;overflow:hidden;
}
.race-lane::after{
  content:"";position:absolute;top:0;bottom:0;right:24px;
  border-right:1.5px dashed var(--line-hair);
}
.race-puck{
  width:34px;height:32px;border-radius:9px;border:2px solid var(--line);
  background:var(--lab-surface);box-shadow:2px 2px 0 var(--line);
  display:grid;place-items:center;font:800 12px var(--round);color:var(--ink);
  will-change:transform;
}
.race-puck.is-apple{background:var(--accent);color:var(--on-accent)}
.xa-night .race-puck.is-apple{background:var(--accent-deep)}
.race-puck.is-custom{background:var(--primary);color:#fff}

.ode-controls{display:flex;flex-direction:column;gap:12px;margin-top:12px}
.ode-row{display:flex;align-items:center;gap:10px;font:800 13px var(--sans)}
.ode-row label{width:110px;flex:0 0 auto;color:var(--ink)}
.ode-row input[type="range"]{flex:1;accent-color:var(--accent);cursor:pointer}
.ode-row span{width:46px;text-align:right;font-variant-numeric:tabular-nums;color:var(--accent)}

.ode-svg-box{
  margin-top:14px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface-2);padding:10px 12px;
}
.ode-svg-box svg{display:block;width:100%;height:140px}

/* ── 2. 2D 橡皮筋惯性公式卡 ── */
.tether-stage{
  position:relative;height:310px;border:2px solid var(--line);border-radius:16px;
  overflow:hidden;touch-action:none;user-select:none;
  background-color:var(--lab-surface);
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to bottom,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 28px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 28px);
}
.tether-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.tether-card{
  position:absolute;left:50%;top:50%;
  width:min(280px,76%);margin-left:calc(min(280px,76%) / -2);margin-top:-64px;
  padding:16px 20px;border:2px solid var(--line);border-radius:16px;
  background:var(--lab-surface);box-shadow:5px 5px 0 var(--line);
  cursor:grab;text-align:center;will-change:transform;
}
.tether-card.is-grab{cursor:grabbing;box-shadow:9px 11px 0 var(--line)}
.tether-telemetry{
  position:absolute;left:12px;bottom:10px;
  padding:4px 10px;border:1.5px solid var(--line);border-radius:8px;
  background:var(--lab-surface);font:700 12px var(--sans);color:var(--ink2);
  font-variant-numeric:tabular-nums;
}

/* ── 3. FLIP 魔术布局重排 ── */
.flip-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0 16px}
.flip-act-grp,.flip-col-grp{display:inline-flex;gap:8px;flex-wrap:wrap;align-items:center}
.flip-grid{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;
}
.flip-grid.cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.flip-grid.cols-1{grid-template-columns:minmax(0,1fr)}
.flip-tile{
  border:2px solid var(--line);border-radius:16px;padding:16px 18px;
  background:var(--lab-surface-2);box-shadow:3px 3px 0 var(--line);
  display:flex;flex-direction:column;gap:6px;
}
.flip-tile .ft-top{display:flex;justify-content:space-between;align-items:center;font:800 12px var(--sans);color:var(--accent)}
.flip-tile b{font:800 16px/1.4 var(--round);color:var(--ink)}
.flip-tile .ft-fx{margin-top:4px;font-size:1em}

/* ── 4. 纸墨微粒点击画布 ── */
.burst-pad{
  position:relative;height:140px;border:2px dashed var(--line);border-radius:16px;
  background:var(--lab-surface-2);display:grid;place-items:center;cursor:pointer;
  font:800 15px var(--round);color:var(--ink2);user-select:none;
  transition:background var(--dur-fast);
}
.burst-pad:hover{background:var(--primary-bg);color:var(--primary-ink)}

@media (max-width:920px){
  .ms-grid{grid-template-columns:minmax(0,1fr)}
  .flip-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  [data-cols="3"]{display:none}
}
@media (max-width:560px){
  .ms-card{padding:18px 16px}
  .flip-grid,.flip-grid.cols-2{grid-template-columns:minmax(0,1fr)}
  .flip-col-grp{display:none}
  .race-row{grid-template-columns:minmax(0,1fr);gap:4px}
}
`;

  const flipItems = [
    { id: "f1", stars: 1, tag: "★ 基础", name: "多项式 × 三角", tex: "\\int x\\cos x\\,dx" },
    { id: "f2", stars: 2, tag: "★★ 多次", name: "二次降次型", tex: "\\int x^2 e^x\\,dx" },
    { id: "f3", stars: 2, tag: "★★ 补 1", name: "单因子对数", tex: "\\int \\ln x\\,dx" },
    { id: "f4", stars: 3, tag: "★★★ 循环", name: "指数 × 三角循环", tex: "\\int e^x\\sin x\\,dx" },
    { id: "f5", stars: 2, tag: "★★ 定积分", name: "带边界项代入", tex: "\\int_0^{\\pi/2} x\\cos x\\,dx" },
    { id: "f6", stars: 3, tag: "★★★ 递推", name: "高次正弦降幂", tex: "\\int \\sin^n x\\,dx" },
  ];

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 06 · 苹果级纸感弹簧动效调校台</h1>
  <p class="lab-sub">好动效不是「炫技」，而是像苹果系统一样让每次操作都具备<b>物理可预测性与呼吸感</b>。这里把 Learn 的动效语法拆开给你亲手调参、甩卡片、重排布局。</p>
</section>

<div class="ms-grid m-reveal">
  <section class="ms-card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
      <div>
        <div class="lbl" style="margin-bottom:4px">实验 A · 缓动曲线实时赛跑</div>
        <h2 style="margin:0;font-size:20px">为什么苹果的过渡感觉更跟手？</h2>
      </div>
      <button type="button" class="lab-btn is-accent" id="btn-race">▶ 发射对比</button>
    </div>

    <div class="race-tracks" id="race-tracks">
      <div class="race-row">
        <div class="race-lbl">Linear<small>机械匀速 · 急停生硬</small></div>
        <div class="race-lane"><div class="race-puck" id="pk-lin">L</div></div>
      </div>
      <div class="race-row">
        <div class="race-lbl">Ease-out<small>普通网页 · 缺回弹生命力</small></div>
        <div class="race-lane"><div class="race-puck" id="pk-ease">E</div></div>
      </div>
      <div class="race-row">
        <div class="race-lbl">Apple Spring<small>k=380 d=28 · 丝滑微过冲</small></div>
        <div class="race-lane"><div class="race-puck is-apple" id="pk-apple">A</div></div>
      </div>
      <div class="race-row">
        <div class="race-lbl">你的自定义弹簧<small id="custom-sub">k=320 d=22 · 实时 ODE</small></div>
        <div class="race-lane"><div class="race-puck is-custom" id="pk-custom">★</div></div>
      </div>
    </div>

    <div class="ode-controls">
      <div class="ode-row">
        <label for="sl-k">刚度 Stiffness</label>
        <input id="sl-k" type="range" min="120" max="580" value="320">
        <span id="val-k">320</span>
      </div>
      <div class="ode-row">
        <label for="sl-d">阻尼 Damping</label>
        <input id="sl-d" type="range" min="10" max="42" value="22">
        <span id="val-d">22</span>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
      <button type="button" class="lab-btn is-ghost" data-preset="380,28">苹果灵动</button>
      <button type="button" class="lab-btn is-ghost" data-preset="280,15">纸章 Q 弹</button>
      <button type="button" class="lab-btn is-ghost" data-preset="240,32">克制教科书</button>
    </div>

    <div class="ode-svg-box">
      <svg id="ode-svg" viewBox="0 0 400 130" aria-label="弹簧位移时间曲线">
        <line x1="16" y1="36" x2="388" y2="36" stroke="var(--line-hair)" stroke-dasharray="4 4" stroke-width="1.5"/>
        <text x="18" y="30" fill="var(--ink2)" font-size="11" font-weight="700">目标位置 (100%)</text>
        <path id="ode-path" d="" fill="none" stroke="var(--primary)" stroke-width="3" stroke-linecap="round"/>
      </svg>
    </div>
  </section>

  <section class="ms-card" style="display:flex;flex-direction:column">
    <div class="lbl" style="margin-bottom:4px">实验 B · 2D 橡皮筋速度继承弹簧</div>
    <h2 style="margin:0 0 6px;font-size:20px">按住公式卡朝任意方向甩出去！</h2>
    <p class="sub" style="margin-bottom:14px">松手瞬间保留你的手势释放速度，并由实验 A 中调好的刚度与阻尼实时驱动二阶物理回弹。</p>

    <div class="tether-stage" id="tether-stage">
      <svg class="tether-svg" id="tether-svg">
        <line id="tether-line" x1="50%" y1="50%" x2="50%" y2="50%" stroke="var(--accent)" stroke-width="2.5" stroke-dasharray="6 5"/>
        <circle cx="50%" cy="50%" r="5" fill="var(--primary)" stroke="var(--line)" stroke-width="2"/>
      </svg>
      <div class="tether-card" id="tether-card">
        <div class="lbl" style="margin-bottom:4px">抓我甩一下试试</div>
        <div>${K("\\int u\\,dv = uv - \\int v\\,du")}</div>
      </div>
      <div class="tether-telemetry" id="tether-tel">dx: 0px · dy: 0px · v: 0 px/s</div>
    </div>
  </section>
</div>

<section class="ms-card m-reveal">
  <div class="lbl" style="margin-bottom:4px">实验 C · FLIP 空间连续布局重排</div>
  <h2 style="margin:0 0 6px;font-size:20px">筛选、排序、切栏数时，每张卡片滑翔去新座位</h2>
  <div class="flip-tools">
    <div class="flip-act-grp">
      <button type="button" class="lab-btn is-accent" id="flip-shuffle">⇄ 随机打乱</button>
      <button type="button" class="lab-btn" id="flip-sort">↑ 按星级排序</button>
    </div>
    <div class="flip-col-grp">
      <button type="button" class="lab-btn is-ghost" data-cols="3">3 栏</button>
      <button type="button" class="lab-btn is-ghost" data-cols="2">2 栏</button>
      <button type="button" class="lab-btn is-ghost" data-cols="1">1 栏</button>
    </div>
  </div>
  <div class="flip-grid" id="flip-grid">
    ${flipItems
      .map(
        (it) => `<article class="flip-tile" data-stars="${it.stars}">
      <div class="ft-top"><span>${it.tag}</span><span>7.1</span></div>
      <b>${it.name}</b>
      <div class="ft-fx">${K(it.tex)}</div>
    </article>`
      )
      .join("")}
  </div>
</section>

<section class="ms-card m-reveal">
  <div class="lbl" style="margin-bottom:4px">实验 D · 克制的纸墨庆祝反馈</div>
  <h2 style="margin:0 0 10px;font-size:20px">完成自测或刷完牌堆时的纸墨微粒（点击下方任意位置）</h2>
  <div class="burst-pad" id="burst-pad" tabindex="0" role="button">点击此处任意位置，感受克制的纸墨涟漪与几何纸屑</div>
</section>
`;

  const extraJs = `
(function(){
  /* ── 1. 实时二阶 ODE 弹簧曲线绘制 + 赛跑 ── */
  var slK=document.getElementById("sl-k");
  var slD=document.getElementById("sl-d");
  var valK=document.getElementById("val-k");
  var valD=document.getElementById("val-d");
  var subEl=document.getElementById("custom-sub");
  var odePath=document.getElementById("ode-path");
  var raceDir=1;
  var customSpring=null, appleSpring=null;

  function drawOde(){
    var k=Number(slK.value), d=Number(slD.value);
    valK.textContent=String(k);valD.textContent=String(d);
    subEl.textContent="k="+k+" d="+d+" · 实时 ODE";
    var x=0,v=0,dt=0.008,pts=[];
    for(var i=0;i<=125;i++){
      var t=i*dt;
      var a=-k*(x-1)-d*v;
      v+=a*dt;x+=v*dt;
      var px=16+(i/125)*372;
      var py=112-x*76;
      pts.push((i===0?"M ":"L ")+px.toFixed(1)+" "+py.toFixed(1));
    }
    odePath.setAttribute("d",pts.join(" "));
  }
  slK.addEventListener("input",drawOde);
  slD.addEventListener("input",drawOde);
  document.querySelectorAll("[data-preset]").forEach(function(b){
    b.addEventListener("click",function(){
      var p=b.getAttribute("data-preset").split(",");
      slK.value=p[0];slD.value=p[1];
      drawOde();runRace();
    });
  });

  function runRace(){
    var lane=document.querySelector(".race-lane");
    var maxX=Math.max(40,lane.clientWidth-46);
    var from=raceDir>0?0:maxX;
    var to=raceDir>0?maxX:0;
    raceDir*=-1;

    var pkLin=document.getElementById("pk-lin");
    var pkEase=document.getElementById("pk-ease");
    var pkApple=document.getElementById("pk-apple");
    var pkCustom=document.getElementById("pk-custom");

    [pkLin,pkEase].forEach(function(el,idx){
      el.animate(
        [{transform:"translate3d("+from+"px,0,0)"},{transform:"translate3d("+to+"px,0,0)"}],
        {duration:520,easing:idx===0?"linear":"cubic-bezier(.22,1,.36,1)",fill:"forwards"}
      );
    });
    if(appleSpring) appleSpring.stop();
    if(customSpring) customSpring.stop();
    appleSpring=window.__labSpring({
      from:from,to:to,stiffness:380,damping:28,
      onUpdate:function(val){pkApple.style.transform="translate3d("+val.toFixed(1)+"px,0,0)";}
    });
    customSpring=window.__labSpring({
      from:from,to:to,stiffness:Number(slK.value),damping:Number(slD.value),
      onUpdate:function(val){pkCustom.style.transform="translate3d("+val.toFixed(1)+"px,0,0)";}
    });
  }
  document.getElementById("btn-race").addEventListener("click",runRace);
  drawOde();

  /* ── 2. 2D 橡皮筋速度继承公式卡 ── */
  var tStage=document.getElementById("tether-stage");
  var tCard=document.getElementById("tether-card");
  var tLine=document.getElementById("tether-line");
  var tTel=document.getElementById("tether-tel");
  var tx=0,ty=0,tvx=0,tvy=0,grab=false,gsx=0,gsy=0,lx=0,ly=0,lt=0,rafId=0;

  function paintTether(){
    var rot=Math.max(-16,Math.min(16,tx*0.08));
    tCard.style.transform="translate3d("+tx.toFixed(1)+"px,"+ty.toFixed(1)+"px,0) rotate("+rot.toFixed(1)+"deg)";
    var w=tStage.clientWidth/2, h=tStage.clientHeight/2;
    tLine.setAttribute("x1",w);tLine.setAttribute("y1",h);
    tLine.setAttribute("x2",w+tx);tLine.setAttribute("y2",h+ty);
    var spd=Math.round(Math.hypot(tvx,tvy));
    tTel.textContent="dx: "+Math.round(tx)+"px · dy: "+Math.round(ty)+"px · v: "+spd+" px/s";
  }
  function step2D(now){
    if(grab) return;
    var dt=Math.min(0.032,(now-lt)/1000);
    lt=now;
    var k=Number(slK.value), d=Number(slD.value);
    for(var i=0;i<2;i++){
      var h=dt/2;
      tvx+=(-k*tx-d*tvx)*h;
      tvy+=(-k*ty-d*tvy)*h;
      tx+=tvx*h;
      ty+=tvy*h;
    }
    paintTether();
    if(Math.hypot(tx,ty)<0.2 && Math.hypot(tvx,tvy)<0.5){
      tx=0;ty=0;tvx=0;tvy=0;paintTether();return;
    }
    rafId=requestAnimationFrame(step2D);
  }
  tCard.addEventListener("pointerdown",function(e){
    cancelAnimationFrame(rafId);
    grab=true;
    gsx=e.clientX-tx;gsy=e.clientY-ty;
    lx=e.clientX;ly=e.clientY;lt=performance.now();
    tCard.setPointerCapture(e.pointerId);
    tCard.classList.add("is-grab");
  });
  tCard.addEventListener("pointermove",function(e){
    if(!grab) return;
    var now=performance.now();
    var dt=Math.max(8,now-lt);
    tx=e.clientX-gsx;ty=e.clientY-gsy;
    tvx=(e.clientX-lx)/dt*1000;
    tvy=(e.clientY-ly)/dt*1000;
    lx=e.clientX;ly=e.clientY;lt=now;
    paintTether();
  });
  function dropTether(){
    if(!grab) return;
    grab=false;
    tCard.classList.remove("is-grab");
    lt=performance.now();
    rafId=requestAnimationFrame(step2D);
  }
  tCard.addEventListener("pointerup",dropTether);
  tCard.addEventListener("pointercancel",dropTether);
  window.addEventListener("resize",paintTether);
  setTimeout(paintTether,60);

  /* ── 3. FLIP 魔术布局重排 ── */
  var fGrid=document.getElementById("flip-grid");
  var tiles=function(){return [].slice.call(fGrid.children);};
  document.getElementById("flip-shuffle").addEventListener("click",function(){
    var arr=tiles();
    window.__labFlip(arr,function(){
      for(var i=arr.length-1;i>0;i--){
        var j=Math.floor(Math.random()*(i+1));
        var tmp=arr[i];arr[i]=arr[j];arr[j]=tmp;
      }
      arr.forEach(function(n){fGrid.appendChild(n);});
    },{duration:480});
  });
  document.getElementById("flip-sort").addEventListener("click",function(){
    var arr=tiles();
    window.__labFlip(arr,function(){
      arr.sort(function(a,b){return Number(a.getAttribute("data-stars"))-Number(b.getAttribute("data-stars"));});
      arr.forEach(function(n){fGrid.appendChild(n);});
    },{duration:480});
  });
  document.querySelectorAll("[data-cols]").forEach(function(b){
    b.addEventListener("click",function(){
      var c=b.getAttribute("data-cols");
      window.__labFlip(tiles(),function(){
        fGrid.classList.remove("cols-2","cols-1");
        if(c==="2") fGrid.classList.add("cols-2");
        if(c==="1") fGrid.classList.add("cols-1");
      },{duration:460});
    });
  });

  /* ── 4. 纸墨微粒测试板 ── */
  var pad=document.getElementById("burst-pad");
  pad.addEventListener("click",function(e){
    var r=pad.getBoundingClientRect();
    var x=e.clientX||r.left+r.width/2;
    var y=e.clientY||r.top+r.height/2;
    if(window.__labBurst) window.__labBurst(x,y);
  });
})();
`;

  return shell({
    title: "06 动效调校台",
    active: "case-6",
    body,
    extraCss,
    extraJs,
  });
}
