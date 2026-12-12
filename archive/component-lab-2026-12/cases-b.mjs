import { IC, K, rich, shell } from "./shared.mjs";

/* ══════════════════════════════════════════════════════════════
   案例 3：滚动驱动阅读航图 + 赤シート撕膜盲背 + FLIP 专注模式
   ══════════════════════════════════════════════════════════════ */
export function buildCase3() {
  const extraCss = `
.scroll-ribbon-wrap{
  position:fixed;left:0;right:0;top:var(--lab-bar-h);height:6px;z-index:79;
  background:var(--lab-surface-3);border-bottom:1.5px solid var(--line);
  pointer-events:none;
}
.scroll-ribbon{
  height:100%;width:100%;transform-origin:0 50%;transform:scaleX(0);
  background:linear-gradient(90deg,var(--accent) 0 58%,var(--primary) 58% 82%,var(--xa-mark) 82% 100%);
}
@media (prefers-reduced-motion:no-preference){
  @supports (animation-timeline:scroll()){
    @keyframes lab-grow-x{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    .scroll-ribbon{
      animation:lab-grow-x auto linear;
      animation-timeline:scroll(root block);
    }
  }
}

.flow-shell{
  display:grid;grid-template-columns:minmax(0,1fr) 268px;gap:28px;align-items:start;
}
.flow-shell.is-focus{
  grid-template-columns:minmax(0,min(780px,100%));justify-content:center;
}
.flow-shell.is-focus .flow-rail{display:none}
.flow-main{min-width:0}

.mode-dock{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:14px 18px;box-shadow:var(--shadow);margin-bottom:24px;
}
.mode-dock-left{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.switch-pill{
  display:inline-flex;align-items:center;gap:8px;padding:8px 14px;
  border:2px solid var(--line);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink);font:800 13.5px/1 var(--sans);cursor:pointer;
  box-shadow:2px 2px 0 var(--line);
}
.switch-pill:hover{background:var(--primary-bg);transform:translateY(-1px)}
.switch-pill[aria-pressed="true"]{background:var(--xa-mark);color:#fff}
.xa-night .switch-pill[aria-pressed="true"]{background:#C87D28;color:#12101A}
.switch-pill.is-focus-btn[aria-pressed="true"]{background:var(--accent);color:var(--on-accent)}
.xa-night .switch-pill.is-focus-btn[aria-pressed="true"]{background:var(--accent-deep)}
.cloze-counter{font:800 13px var(--sans);color:var(--ink2);font-variant-numeric:tabular-nums}

/* ── 赤シート红胶片「撕膜揭开」动效 ── */
.flow-main.is-cloze strong{
  position:relative;display:inline-block;cursor:pointer;
  padding:0 6px;border-radius:6px;vertical-align:baseline;
  background:var(--primary-bg);color:var(--primary-ink);
  border:1.5px dashed transparent;
  transition:border-color var(--dur-mid),background var(--dur-mid),transform var(--dur-spring) var(--ease-spring);
}
.flow-main.is-cloze strong::after{
  content:"";position:absolute;inset:-2px;border-radius:6px;
  background:repeating-linear-gradient(-45deg,#B5322A 0 6px,#9A241D 6px 12px);
  border:1.5px solid var(--line);
  clip-path:inset(0 0 0 0 round 5px);
  transition:clip-path 380ms var(--ease-spring),opacity 220ms var(--ease-out);
  transition-delay:var(--cloze-delay,0ms);
  pointer-events:none;
}
.xa-night .flow-main.is-cloze strong::after{
  background:repeating-linear-gradient(-45deg,#C4893D 0 6px,#A46E29 6px 12px);
}
.flow-main.is-cloze strong:hover:not(.is-peek)::after{
  clip-path:inset(0 0 0 12% round 5px);
}
.flow-main.is-cloze strong.is-peek{
  border-color:var(--xa-mark);
}
.flow-main.is-cloze strong.is-peek::after{
  clip-path:inset(0 0 0 100% round 5px);
  opacity:0;
  transition-delay:0ms;
}

/* 公式块整片红膜滑揭 */
.flow-main.is-cloze .cloze-fx{
  position:relative;cursor:pointer;overflow:hidden;
  transition:border-color var(--dur-mid);
}
.flow-main.is-cloze .cloze-fx::before{
  content:"点此向右掀开红膜检验公式 →";
  position:absolute;inset:0;z-index:4;
  display:grid;place-items:center;
  font:800 14px var(--sans);color:#FFF7E8;letter-spacing:.08em;
  background:repeating-linear-gradient(-45deg,rgba(181,50,42,.95) 0 10px,rgba(154,36,29,.95) 10px 20px);
  clip-path:inset(0 0 0 0);
  transition:clip-path 440ms var(--ease-spring),opacity 260ms var(--ease-out);
}
.xa-night .flow-main.is-cloze .cloze-fx::before{
  color:#12101A;
  background:repeating-linear-gradient(-45deg,rgba(196,137,61,.95) 0 10px,rgba(164,110,41,.95) 10px 20px);
}
.flow-main.is-cloze .cloze-fx:hover:not(.is-peek)::before{
  clip-path:inset(0 0 0 6%);
}
.flow-main.is-cloze .cloze-fx.is-peek{border-style:dashed;border-color:var(--accent)}
.flow-main.is-cloze .cloze-fx.is-peek::before{
  clip-path:inset(0 0 0 100%);opacity:0;pointer-events:none;
}

/* ── 智能右栏航图（含磁吸滑动游标） ── */
.flow-rail{
  position:sticky;top:calc(var(--lab-bar-h) + 22px);
  display:flex;flex-direction:column;gap:14px;
}
.rail-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:16px 18px;box-shadow:var(--shadow);
}
.rail-card h3{font:800 12.5px var(--sans);letter-spacing:.08em;color:var(--ink2);margin:0 0 10px}
.rail-pct{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px}
.rail-pct strong{font:800 24px/1 var(--round);color:var(--accent);font-variant-numeric:tabular-nums}
.rail-pct span{font:700 12.5px var(--sans);color:var(--ink2)}
.rail-card .xa-prog i{transition:width 140ms var(--ease-out)}

.stage-list{
  position:relative;list-style:none;margin:0;padding:0;
  display:flex;flex-direction:column;gap:6px;
  --thumb-bg:var(--lab-surface-2);
  --thumb-r:10px;
  --thumb-border:2px solid var(--line);
  --thumb-shadow:2px 2px 0 var(--line);
}
.stage-list li{position:relative;z-index:1}
.stage-list a{
  display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;
  border:2px solid transparent;text-decoration:none;color:var(--ink2);
  font:700 13.5px/1.3 var(--sans);
  transition:color var(--dur-fast),transform var(--dur-fast);
}
.stage-list a i{
  width:10px;height:10px;border-radius:50%;border:2px solid var(--line);
  background:var(--bg);flex:0 0 auto;
  transition:background var(--dur-fast),transform var(--dur-spring) var(--ease-bounce);
}
.stage-list a:hover{color:var(--ink);transform:translateX(2px)}
.stage-list li.is-past a i{background:var(--accent)}
.stage-list li.is-cur a{color:var(--ink);font-weight:800}
.stage-list li.is-cur a i{background:var(--primary);transform:scale(1.26)}

.flow-sec{scroll-margin-top:calc(var(--lab-bar-h) + 26px)}

@media (max-width:940px){
  .flow-shell{grid-template-columns:minmax(0,1fr);gap:14px}
  .flow-rail{
    position:sticky;top:calc(var(--lab-bar-h) + 6px);z-index:30;order:-1;
    flex-direction:row;align-items:center;gap:10px;
    background:var(--lab-surface);border:2px solid var(--line);border-radius:14px;
    padding:6px 10px;box-shadow:3px 3px 0 var(--line);
  }
  .rail-card{
    background:transparent;border:0;border-radius:0;padding:0;box-shadow:none;
  }
  .rail-card h3,.rail-card .xa-prog,.rail-pct span{display:none}
  .rail-card-prog{flex:0 0 auto;padding-right:10px;border-right:1.5px solid var(--lab-border-soft)}
  .rail-pct{margin:0}
  .rail-pct strong{font-size:15px}
  .rail-card-stages{flex:1;min-width:0}
  .stage-list{
    flex-direction:row;gap:4px;overflow-x:auto;scrollbar-width:none;
    padding:3px 10px 5px 6px;
  }
  .stage-list::-webkit-scrollbar{display:none}
  .stage-list li{flex:0 0 auto}
  .stage-list a{padding:5px 9px;font-size:12.5px;gap:6px;white-space:nowrap}
  .stage-list a i{width:8px;height:8px}
  .flow-sec{scroll-margin-top:calc(var(--lab-bar-h) + 72px)}
}
@media (max-width:600px){
  .xa .xa-eq{padding-right:46px}
  .xa .xa-eq::after{right:12px}
}
`;

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 03 · 滚动阅读航图、红板盲背与专注模式</h1>
  <p class="lab-sub">滚动实时同步阅读进度与认知阶段；开启红板盲背可逐条撕膜检验记忆，也可一键切入专注居中模式。</p>
</section>

<div class="mode-dock m-reveal">
  <div class="mode-dock-left">
    <button type="button" class="switch-pill" id="btn-cloze" aria-pressed="false">${IC("eyeOff")} 开启红板盲背模式</button>
    <button type="button" class="switch-pill is-focus-btn" id="btn-focus" aria-pressed="false">◎ 专注居中阅读</button>
    <button type="button" class="lab-btn is-ghost" id="btn-peek-all" style="display:none">全部掀开</button>
    <button type="button" class="lab-btn is-ghost" id="btn-hide-all" style="display:none">重新盖膜</button>
  </div>
  <span class="cloze-counter" id="cloze-counter">已覆盖 0 / 0</span>
</div>

<div class="flow-shell" id="flow-shell">
  <div class="flow-main" id="flow-main">
    <section class="tip flow-sec m-reveal" id="st-tip" data-stage="st-tip">
      <div class="lbl">阶段 1 · 一句话</div>
      <p>${rich("分部积分不是把积分算出来，而是把积分**换成一个你能算的**——把求导动作挪给会变简单的因子。")}</p>
    </section>

    <section class="card flow-sec m-reveal" id="st-why" data-stage="st-why">
      <div class="lbl">阶段 2 · 直觉建立</div>
      <h2>为什么换元法搞不定 ${K("\\int x\\sin x\\,dx")}？</h2>
      <p>${rich("记住两条对称桥梁：**链式法则（求导）↔ 换元法则（积分）**，专门解决复合结构；**乘积法则（求导）↔ 分部积分（积分）**，专门解决并列乘积。")}</p>
      <p class="sub">${rich("在 $\\int x\\sin x\\,dx$ 里，$x$ 和 $\\sin x$ 是并列相乘的因子，不是「内层函数套外层导数」。我们愿意让 $x$ 被求导（$x \\to 1$ 变简单），让 $\\sin x$ 被积分（保持可控），代价只是多出一项**边界补偿 $uv$**。")}</p>
    </section>

    <section class="xa-theorem flow-sec m-reveal" id="st-fx" data-stage="st-fx" style="margin-bottom:24px">
      <div class="lbl">阶段 3 · 核心公式与定理</div>
      <h2>分部积分标准式与定积分版本</h2>
      <div class="fx xa-eq cloze-fx" data-no="(1)">${K("\\int u\\,dv = uv - \\int v\\,du", true)}</div>
      <p class="sub" style="margin:8px 0">${rich("选 $u$ 优先级口诀：**LIATE（对数 → 反三角 → 代数 → 三角 → 指数）**，靠前的拿去求导，靠后的拿去积分。")}</p>
      <div class="fx xa-eq cloze-fx" data-no="(2)">${K("\\int_a^b u\\,dv = \\Big[uv\\Big]_a^b - \\int_a^b v\\,du", true)}</div>
      <p class="warnline">${rich("定积分里最常丢分的一步：**边界项 $[uv]_a^b$ 必须代入上下限**，别只算了后面的积分。")}</p>
    </section>

    <section class="card pitcard flow-sec m-reveal" id="st-pit" data-stage="st-pit">
      <div class="lbl">阶段 4 · 高频避坑</div>
      <h2>考场上最容易栽跟头的三个点</h2>
      <p>${rich("1. **漏掉 $v$ 的负号**：$\\int e^{-x}dx = -e^{-x}$ 与 $\\int\\sin x\\,dx = -\\cos x$，符号错一步整题归零。")}</p>
      <p>${rich("2. **循环型中途换边**：对 $\\int e^x\\sin x\\,dx$ 第二次分部如果把 $u$ 和 $dv$ 对调，会算出**$I = I$ 的废话恒等式**。")}</p>
      <p>${rich("3. **忘了补 $\\times 1$**：看到孤零零的 $\\int\\ln x\\,dx$ 或 $\\int\\arctan x\\,dx$，直接令**$dv = 1\\,dx$**。")}</p>
    </section>

    <section class="card recap flow-sec m-reveal" id="st-recap" data-stage="st-recap">
      <div class="lbl">阶段 5 · 一页速记（试试开启红板盲背逐条撕膜抽查！）</div>
      <ul>
        <li>${rich("换元解**复合**，分部解**乘积**。")}</li>
        <li>${rich("唯一成功判据：换出来的 $\\int v\\,du$ 必须**比原积分更简单**。")}</li>
        <li>${rich("$n$ 次多项式配 $e^x$ 或 $\\sin x$，需要**连续分部 $n$ 次**。")}</li>
        <li>${rich("单因子对数 / 反三角，补**$dv = dx$** 即可化开。")}</li>
        <li>${rich("算完务必**对结果求导验算**，100% 当场查错。")}</li>
      </ul>
    </section>
  </div>

  <aside class="flow-rail m-reveal" aria-label="本节阅读航图">
    <div class="rail-card rail-card-prog">
      <h3>本节阅读进度</h3>
      <div class="rail-pct">
        <strong id="rail-pct-num">0%</strong>
        <span id="rail-rem">剩余约 12 分钟</span>
      </div>
      <div class="xa-prog"><i id="rail-bar" style="width:0%"></i><i class="rest"></i></div>
    </div>

    <div class="rail-card rail-card-stages">
      <h3>认知阶段航图</h3>
      <ul class="stage-list" id="stage-list" data-slide-group data-drag-scroll data-scroll-fade>
        <li class="is-cur"><a href="#st-tip" data-target="st-tip" aria-current="location"><i></i><span>1. 一句话核心</span></a></li>
        <li><a href="#st-why" data-target="st-why"><i></i><span>2. 直觉建立</span></a></li>
        <li><a href="#st-fx" data-target="st-fx"><i></i><span>3. 公式与口诀</span></a></li>
        <li><a href="#st-pit" data-target="st-pit"><i></i><span>4. 高频避坑</span></a></li>
        <li><a href="#st-recap" data-target="st-recap"><i></i><span>5. 一页速记</span></a></li>
      </ul>
    </div>
  </aside>
</div>
`;

  const extraJs = `
(function(){
  var ribbon=document.getElementById("scroll-ribbon");
  var nativeScrollAnim=CSS.supports&&CSS.supports("animation-timeline","scroll()");
  var pctNum=document.getElementById("rail-pct-num");
  var remEl=document.getElementById("rail-rem");
  var barEl=document.getElementById("rail-bar");
  var secs=[].slice.call(document.querySelectorAll(".flow-sec"));
  var stageList=document.getElementById("stage-list");
  var stageLis=[].slice.call(stageList.querySelectorAll("li"));
  var lastCur=-1;
  var lockUntil=0;

  function setStage(idx, animateThumb){
    if(idx===lastCur) return;
    lastCur=idx;
    stageLis.forEach(function(li,i){
      li.classList.toggle("is-cur",i===idx);
      li.classList.toggle("is-past",i<idx);
      var link=li.querySelector("a");
      if(link){
        if(i===idx) link.setAttribute("aria-current","location");
        else link.removeAttribute("aria-current");
      }
    });
    if(stageList.__syncSlider) stageList.__syncSlider(!animateThumb);
    if(window.innerWidth<=940 && stageLis[idx] && stageLis[idx].scrollIntoView){
      try{stageLis[idx].scrollIntoView({inline:"center",block:"nearest",behavior:animateThumb?"smooth":"auto"});}catch(e){}
    }
  }

  function onScroll(){
    var max=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);
    var ratio=Math.max(0,Math.min(1,window.scrollY/max));
    var pct=Math.round(ratio*100);
    if(!nativeScrollAnim && ribbon) ribbon.style.transform="scaleX("+ratio+")";
    pctNum.textContent=pct+"%";
    barEl.style.width=pct+"%";
    var rem=Math.max(0,Math.ceil((1-ratio)*12));
    remEl.textContent=rem===0?"本节已读完 ✓":"剩余约 "+rem+" 分钟";

    if(performance.now()<lockUntil) return;

    var curIdx=0;
    if(window.scrollY<=16){
      curIdx=0;
    }else if(window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-28){
      curIdx=secs.length-1;
    }else{
      var anchorY=140;
      secs.forEach(function(s,i){if(s.getBoundingClientRect().top<=anchorY) curIdx=i;});
    }
    setStage(curIdx, true);
  }

  /* 点击航图条目：平滑滚动动画 + 立即高亮目标项（修复 1 和 5 无法选中问题） */
  stageList.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("a[data-target]");
    if(!a) return;
    e.preventDefault();
    var id=a.getAttribute("data-target");
    var idx=secs.findIndex(function(s){return s.id===id;});
    if(idx<0) return;
    var sec=secs[idx];
    setStage(idx, true);
    var noMotion=window.__labMotionMode && window.__labMotionMode()==="off";
    lockUntil=performance.now()+(noMotion?120:820);
    var maxScroll=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    var targetY;
    if(idx===0){
      targetY=0;
    }else if(idx===secs.length-1){
      targetY=maxScroll;
    }else{
      targetY=Math.min(maxScroll,Math.max(0,sec.getBoundingClientRect().top+window.scrollY-84));
    }
    if(noMotion){
      window.scrollTo(0,targetY);
    }else{
      window.scrollTo({top:targetY,behavior:"smooth"});
    }
  });

  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("resize",onScroll);
  onScroll();

  /* ── 赤シート撕膜盲背 ── */
  var main=document.getElementById("flow-main");
  var btnCloze=document.getElementById("btn-cloze");
  var btnFocus=document.getElementById("btn-focus");
  var btnPeekAll=document.getElementById("btn-peek-all");
  var btnHideAll=document.getElementById("btn-hide-all");
  var counter=document.getElementById("cloze-counter");
  var shellEl=document.getElementById("flow-shell");
  var targets=[].slice.call(main.querySelectorAll("strong, .cloze-fx"));

  function updateClozeCount(){
    if(!main.classList.contains("is-cloze")){
      counter.textContent="共 "+targets.length+" 处可盲背关键点";
      return;
    }
    var peeked=targets.filter(function(el){return el.classList.contains("is-peek");}).length;
    counter.textContent="盲背自检：已撕膜 "+peeked+" / "+targets.length+" 处";
  }
  updateClozeCount();

  btnCloze.addEventListener("click",function(){
    var on=main.classList.toggle("is-cloze");
    btnCloze.setAttribute("aria-pressed",on?"true":"false");
    btnCloze.innerHTML=window.__labIcon("eyeOff")+(on?" 退出红板盲背":" 开启红板盲背模式");
    btnPeekAll.style.display=on?"inline-flex":"none";
    btnHideAll.style.display=on?"inline-flex":"none";
    if(on){
      targets.forEach(function(el,i){
        el.style.setProperty("--cloze-delay",(Math.min(i,12)*18)+"ms");
        el.classList.remove("is-peek");
        el.setAttribute("tabindex","0");
      });
      window.__labToast("已覆上红胶片：悬停掀角，点击撕开检验");
    }else{
      targets.forEach(function(el){
        el.style.removeProperty("--cloze-delay");
        el.classList.remove("is-peek");
        el.removeAttribute("tabindex");
      });
    }
    updateClozeCount();
  });

  main.addEventListener("click",function(e){
    if(!main.classList.contains("is-cloze")) return;
    var t=e.target.closest&&e.target.closest("strong, .cloze-fx");
    if(!t) return;
    t.style.setProperty("--cloze-delay","0ms");
    var nowPeek=t.classList.toggle("is-peek");
    updateClozeCount();
    if(nowPeek && window.__labBurst){
      var r=t.getBoundingClientRect();
      if(targets.every(function(x){return x.classList.contains("is-peek");})){
        window.__labBurst(r.left+r.width/2,r.top+r.height/2);
        window.__labToast("本节全部关键点已盲背过关 ✓");
      }
    }
  });
  main.addEventListener("keydown",function(e){
    if(!main.classList.contains("is-cloze")) return;
    if(e.key!=="Enter" && e.key!==" ") return;
    var t=e.target.closest&&e.target.closest("strong, .cloze-fx");
    if(!t) return;
    e.preventDefault();
    t.classList.toggle("is-peek");
    updateClozeCount();
  });
  btnPeekAll.addEventListener("click",function(){
    targets.forEach(function(el,i){el.style.setProperty("--cloze-delay",(Math.min(i,10)*14)+"ms");el.classList.add("is-peek");});
    updateClozeCount();
  });
  btnHideAll.addEventListener("click",function(){
    targets.forEach(function(el,i){el.style.setProperty("--cloze-delay",(Math.min(i,10)*14)+"ms");el.classList.remove("is-peek");});
    updateClozeCount();
  });

  /* ── 专注居中 FLIP 滑翔 ── */
  btnFocus.addEventListener("click",function(){
    var mutate=function(){
      var on=shellEl.classList.toggle("is-focus");
      btnFocus.setAttribute("aria-pressed",on?"true":"false");
      btnFocus.textContent=on?"◎ 恢复右栏航图":"◎ 专注居中阅读";
    };
    if(window.__labFlip) window.__labFlip([main],mutate,{duration:440});
    else mutate();
  });
})();
`;

  return shell({
    title: "03 滚动航图与红板盲背",
    active: "case-3",
    beforeMain: `<div class="scroll-ribbon-wrap" aria-hidden="true"><div class="scroll-ribbon" id="scroll-ribbon"></div></div>`,
    body,
    extraCss,
    extraJs,
  });
}

/* ══════════════════════════════════════════════════════════════
   案例 4：显性折页纸耳工具栏 + @container 页边批注（弹性折展与出入场）
   ══════════════════════════════════════════════════════════════ */
export function buildCase4() {
  const extraCss = `
.width-bar{
  display:flex;align-items:center;gap:14px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:14px 18px;box-shadow:var(--shadow);margin-bottom:26px;
}
.width-bar label{font:800 13.5px var(--sans);color:var(--ink)}
.width-bar input[type="range"]{flex:1;min-width:180px;accent-color:var(--accent);cursor:pointer}
.width-readout{
  font:800 13.5px var(--sans);color:var(--accent);font-variant-numeric:tabular-nums;
  padding:4px 10px;border:2px solid var(--line);border-radius:8px;background:var(--lab-surface-2);
}

.cq-stage{
  container-type:inline-size;container-name:lesson-card;
  margin:0 auto;max-width:100%;
  border:2px dashed var(--line-hair);border-radius:20px;padding:20px;
  background:var(--lab-surface-2);
}
.cq-mode-note{
  font:800 12.5px var(--sans);color:var(--ink2);margin-bottom:14px;
  display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;
}
.cq-mode-note .wide-only{color:var(--accent)}
.cq-mode-note .narrow-only{display:none;color:var(--primary-ink)}

.edge-unit{
  display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin-bottom:24px;
}
.edge-unit:last-child{margin-bottom:0}
@container lesson-card (min-width:740px){
  .edge-unit{grid-template-columns:minmax(0,1fr) 240px;gap:24px;align-items:start}
  .cq-mode-note .wide-only{display:inline}
  .cq-mode-note .narrow-only{display:none}
}
@container lesson-card (max-width:739px){
  .cq-mode-note .wide-only{display:none}
  .cq-mode-note .narrow-only{display:inline}
}

.ear-card{
  position:relative;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:22px 26px;
  transition:border-color var(--dur-mid),box-shadow var(--dur-mid);
}
.ear-card.is-starred{border-color:var(--primary)}
.ear-star-pill{
  position:absolute;left:22px;top:-13px;
  padding:2px 10px;border:2px solid var(--line);border-radius:999px;
  background:var(--primary);color:#fff;font:800 11.5px/1.3 var(--sans);
  box-shadow:2px 2px 0 var(--line);
  opacity:0;transform:scale(.5) translateY(8px);pointer-events:none;
  transition:opacity 180ms var(--ease-out),transform var(--dur-spring) var(--ease-bounce);
}
.ear-card.is-starred .ear-star-pill{opacity:1;transform:scale(1) translateY(0)}

/* 显性折页纸耳：弹簧探出 */
.ear-trigger{
  position:absolute;right:-14px;top:24px;
  width:28px;height:66px;padding:0;
  border:2px solid var(--line);border-radius:0 12px 12px 0;
  background:var(--accent);color:var(--on-accent);
  box-shadow:3px 3px 0 var(--line);
  cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
  font:800 11px/1 var(--sans);
  transition:transform var(--dur-spring) var(--ease-spring),background var(--dur-fast),box-shadow var(--dur-fast);
}
.xa-night .ear-trigger{background:var(--accent-deep)}
.ear-trigger:hover{transform:translateX(4px);box-shadow:5px 3px 0 var(--line)}
.ear-trigger[aria-expanded="true"]{
  background:var(--primary);color:#fff;transform:translateX(3px) scaleY(1.04);
}

/* 顶内平滑折展动作条 + 按钮错峰弹入 */
.ear-drawer-fold{margin:0}
.ear-drawer-fold.is-open{margin:-4px 0 16px}
.ear-drawer{
  display:flex;flex-wrap:wrap;align-items:center;gap:8px;
  padding:10px 12px;
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:12px;
}
.ear-drawer .ear-act{
  display:inline-flex;align-items:center;gap:6px;padding:6px 12px;
  border:2px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink);font:800 12.5px var(--sans);
  cursor:pointer;box-shadow:2px 2px 0 var(--line);
  opacity:0;transform:translateY(-6px) scale(.92);
}
.ear-drawer-fold.is-open .ear-act{
  opacity:1;transform:translateY(0) scale(1);
}
.ear-drawer-fold.is-open .ear-act:nth-child(2){transition-delay:45ms}
.ear-drawer-fold.is-open .ear-act:nth-child(3){transition-delay:90ms}
.ear-drawer .ear-act:hover{background:var(--primary-bg);transform:translateY(-2px)}
.ear-drawer .ear-act.is-on{background:var(--primary);color:#fff}

/* 页边批注栏（@starting-style 倾斜弹簧落位 + 删除收缩离场） */
.margin-col{display:flex;flex-direction:column;gap:10px}
.m-note{
  position:relative;background:var(--lab-surface);
  border:1.5px solid var(--lab-border-soft);border-top:3px solid var(--xa-mark);
  border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.75;color:var(--ink2);
  opacity:1;transform:translateY(0) rotate(0deg) scale(1);
  transition:opacity 240ms var(--ease-out),transform var(--dur-spring) var(--ease-spring),border-color var(--dur-fast);
}
@starting-style{
  .m-note{opacity:0;transform:translateY(-12px) rotate(-2.5deg) scale(.94)}
}
.m-note.is-leaving{
  opacity:0;transform:translateX(18px) scale(.9);pointer-events:none;
}
.m-note.is-ai{border-top-color:var(--accent)}
.m-note-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px}
.m-note-hd b{font:800 11.5px var(--sans);letter-spacing:.08em;color:var(--xa-mark)}
.m-note.is-ai .m-note-hd b{color:var(--accent)}
.m-del{
  border:0;background:transparent;color:var(--ink2);cursor:pointer;font:800 14px var(--sans);padding:2px 6px;
  border-radius:6px;transition:background var(--dur-fast),color var(--dur-fast);
}
.m-del:hover{color:var(--xa-mark);background:var(--primary-bg)}
.m-note p{margin:0;color:var(--ink)}

.m-composer-fold{margin:0}
.m-composer{
  display:flex;flex-direction:column;gap:8px;margin:0 3px 3px 0;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:12px;
  padding:12px;box-shadow:3px 3px 0 var(--line);
}
.m-composer textarea{
  width:100%;min-height:68px;resize:vertical;padding:8px 10px;
  border:1.5px solid var(--lab-border-soft);border-radius:8px;
  background:var(--lab-surface-2);color:var(--ink);font:13.5px/1.6 var(--sans);
}
.m-composer-foot{display:flex;justify-content:flex-end;gap:8px}

.cmp-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:26px}
.cmp-box{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:18px 20px;box-shadow:var(--shadow);
}
.cmp-box h3{margin:0 0 8px;font:800 16px var(--round)}
.cmp-box ul{margin:0;padding-left:18px;font-size:14px;line-height:1.85;color:var(--ink2)}
@media (max-width:720px){
  .cmp-grid{grid-template-columns:minmax(0,1fr)}
  .ear-trigger{right:-10px;width:24px;height:56px}
}
`;

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 04 · 折页纸耳工具栏与自适应页边批注</h1>
  <p class="lab-sub">点击卡片右侧折页纸耳展开工具条，支持复制提问、记录页边批注与疑难标记；批注栏随容器宽度自动排在页边或折入卡底。</p>
</section>

<div class="width-bar m-reveal">
  <label for="cq-slider">拖动预览容器宽度，观察页边批注自适应排版：</label>
  <input id="cq-slider" type="range" min="360" max="1080" value="1040">
  <span class="width-readout" id="cq-readout">1040px</span>
</div>

<div class="cq-stage m-reveal" id="cq-stage">
  <div class="cq-mode-note">
    <span class="wide-only">宽屏布局（≥ 740px）：页边批注栏</span>
    <span class="narrow-only">窄屏布局（&lt; 740px）：批注自动折入卡片下方</span>
  </div>

  <div class="edge-unit" data-unit="u1">
    <section class="ear-card">
      <span class="ear-star-pill" aria-hidden="true">★ 疑难标记</span>
      <button type="button" class="ear-trigger" aria-expanded="false" aria-label="展开卡片工具栏">
        <span>工</span><span>具</span>
      </button>
      <div class="smooth-fold ear-drawer-fold">
        <div class="smooth-fold-in">
          <div class="ear-drawer">
            <button type="button" class="ear-act" data-act="copy">${IC("clipboard")} 复制给 AI</button>
            <button type="button" class="ear-act" data-act="note">✎ 记一条页边批注</button>
            <button type="button" class="ear-act" data-act="star">☆ 标为疑难</button>
          </div>
        </div>
      </div>
      <div class="lbl">核心技巧 · 单因子分部</div>
      <h2>为什么 ${K("\\int \\ln x\\,dx")} 只有一个因子也能分部？</h2>
      <p>${rich("把 $\\ln x$ 看成 $(\\ln x)\\cdot 1$，令 $u = \\ln x$，$dv = 1\\,dx$。于是 $du = \\frac{1}{x}dx$，$v = x$，代入得 $x\\ln x - \\int x\\cdot\\frac{1}{x}dx = x\\ln x - x + C$。")}</p>
      <p class="sub">${rich("同类题型通杀：$\\int\\arctan x\\,dx$、$\\int\\arcsin x\\,dx$ 都靠补一个 $\\times 1$ 破局。")}</p>
    </section>

    <aside class="margin-col" aria-label="页边批注">
      <div class="m-note is-ai">
        <div class="m-note-hd"><b>↳ 追问会话摘录</b></div>
        <p>${rich("为什么这里求 $v$ 不加 $+C$？因为加上 $C$ 后 $(x+C)\\ln x - \\int\\frac{x+C}{x}dx$ 里多出的 $C\\ln x$ 会正好互相抵消。")}</p>
      </div>
      <div class="m-note-list"></div>
      <div class="smooth-fold m-composer-fold">
        <div class="smooth-fold-in">
          <form class="m-composer">
            <textarea placeholder="写下你自己的理解、口诀或卡壳点…"></textarea>
            <div class="m-composer-foot">
              <button type="button" class="lab-btn is-ghost m-cancel" style="padding:5px 10px">取消</button>
              <button type="submit" class="lab-btn is-accent" style="padding:5px 12px">贴到页边</button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  </div>

  <div class="edge-unit" data-unit="u2">
    <section class="ear-card">
      <span class="ear-star-pill" aria-hidden="true">★ 疑难标记</span>
      <button type="button" class="ear-trigger" aria-expanded="false" aria-label="展开卡片工具栏">
        <span>工</span><span>具</span>
      </button>
      <div class="smooth-fold ear-drawer-fold">
        <div class="smooth-fold-in">
          <div class="ear-drawer">
            <button type="button" class="ear-act" data-act="copy">${IC("clipboard")} 复制给 AI</button>
            <button type="button" class="ear-act" data-act="note">✎ 记一条页边批注</button>
            <button type="button" class="ear-act" data-act="star">☆ 标为疑难</button>
          </div>
        </div>
      </div>
      <div class="lbl">一句话 · 选 u 避坑信号</div>
      <p style="margin:0;font-weight:700">${rich("选错 $u$ 的唯一信号：换出来的 $\\int v\\,du$ 比原来更丑。不要硬算，立刻掉头。")}</p>
    </section>

    <aside class="margin-col" aria-label="页边批注">
      <div class="m-note">
        <div class="m-note-hd"><b>✎ 我的批注</b></div>
        <p>${rich("期中二考过一道 $\\int x^2 \\ln x\\,dx$，手滑把 $x^2$ 选成 $u$ 当场卡死，记住 L 永远在 A 前！")}</p>
      </div>
      <div class="m-note-list"></div>
      <div class="smooth-fold m-composer-fold">
        <div class="smooth-fold-in">
          <form class="m-composer">
            <textarea placeholder="写下你的批注…"></textarea>
            <div class="m-composer-foot">
              <button type="button" class="lab-btn is-ghost m-cancel" style="padding:5px 10px">取消</button>
              <button type="submit" class="lab-btn is-accent" style="padding:5px 12px">贴到页边</button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  </div>
</div>
`;

  const extraJs = `
(function(){
  var slider=document.getElementById("cq-slider");
  var stage=document.getElementById("cq-stage");
  var readout=document.getElementById("cq-readout");
  var userDragged=false;
  function syncStageBounds(){
    var avail=Math.min(1080,Math.max(300,Math.floor((stage.parentElement&&stage.parentElement.clientWidth)||window.innerWidth-32)));
    var minW=Math.min(360,avail);
    slider.min=String(minW);
    slider.max=String(avail);
    if(!userDragged || Number(slider.value)>avail){
      slider.value=String(avail);
      stage.style.width="";
    }else{
      stage.style.width=slider.value+"px";
    }
    var actual=Math.round(stage.getBoundingClientRect().width)||avail;
    readout.textContent=actual+"px";
  }
  slider.addEventListener("input",function(){
    userDragged=true;
    var v=Number(slider.value);
    stage.style.width=v+"px";
    readout.textContent=Math.round(stage.getBoundingClientRect().width||v)+"px";
  });
  window.addEventListener("resize",syncStageBounds);
  syncStageBounds();

  var NKEY="learn.lab.notes.v1";
  var store={};
  try{store=JSON.parse(localStorage.getItem(NKEY)||"{}");}catch(e){}
  function save(){try{localStorage.setItem(NKEY,JSON.stringify(store));}catch(e){}}

  document.querySelectorAll(".edge-unit").forEach(function(unit){
    var id=unit.getAttribute("data-unit");
    var card=unit.querySelector(".ear-card");
    var ear=unit.querySelector(".ear-trigger");
    var drawerFold=unit.querySelector(".ear-drawer-fold");
    var listEl=unit.querySelector(".m-note-list");
    var compFold=unit.querySelector(".m-composer-fold");
    var form=unit.querySelector(".m-composer");
    var ta=form.querySelector("textarea");
    var starBtn=unit.querySelector('[data-act="star"]');

    if(!store[id]) store[id]={starred:false,notes:[]};

    function createNoteNode(txt,idx){
      var div=document.createElement("div");
      div.className="m-note";
      div.setAttribute("data-note-idx",idx);
      var safe=txt.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      div.innerHTML='<div class="m-note-hd"><b>✎ 我的批注</b><button type="button" class="m-del" data-del="'+idx+'" aria-label="删除批注">×</button></div><p>'+safe+'</p>';
      return div;
    }

    function renderNotes(){
      card.classList.toggle("is-starred",!!store[id].starred);
      starBtn.classList.toggle("is-on",!!store[id].starred);
      starBtn.textContent=store[id].starred?"★ 已标疑难":"☆ 标为疑难";
      listEl.innerHTML="";
      (store[id].notes||[]).forEach(function(txt,i){
        listEl.appendChild(createNoteNode(txt,i));
      });
    }

    ear.addEventListener("click",function(){
      var open=drawerFold.classList.toggle("is-open");
      ear.setAttribute("aria-expanded",open?"true":"false");
    });
    unit.querySelector('[data-act="copy"]').addEventListener("click",function(){
      var txt=card.innerText.replace(/工具|复制给 AI|记一条页边批注|标为疑难|已标疑难|★ 疑难标记/g,"").trim();
      if(navigator.clipboard) navigator.clipboard.writeText(txt).catch(function(){});
      window.__labToast("已复制本卡正文，可直接粘贴给 AI");
    });
    unit.querySelector('[data-act="note"]').addEventListener("click",function(){
      compFold.classList.add("is-open");
      setTimeout(function(){ta.focus();},120);
    });
    starBtn.addEventListener("click",function(){
      store[id].starred=!store[id].starred;
      save();
      card.classList.toggle("is-starred",!!store[id].starred);
      starBtn.classList.toggle("is-on",!!store[id].starred);
      starBtn.textContent=store[id].starred?"★ 已标疑难":"☆ 标为疑难";
      if(store[id].starred && window.__labBurst){
        var r=starBtn.getBoundingClientRect();
        window.__labBurst(r.left+r.width/2,r.top+r.height/2);
      }
      window.__labToast(store[id].starred?"已加入疑难清单":"已取消疑难标记");
    });
    form.querySelector(".m-cancel").addEventListener("click",function(){
      compFold.classList.remove("is-open");
    });
    form.addEventListener("submit",function(e){
      e.preventDefault();
      var v=ta.value.trim();
      if(!v)return;
      store[id].notes.push(v);
      ta.value="";
      compFold.classList.remove("is-open");
      save();
      var node=createNoteNode(v,store[id].notes.length-1);
      listEl.appendChild(node);
      window.__labToast("批注已贴到页边");
    });
    listEl.addEventListener("click",function(e){
      var d=e.target.closest&&e.target.closest("[data-del]");
      if(!d)return;
      var noteEl=d.closest(".m-note");
      var idx=Number(d.getAttribute("data-del"));
      noteEl.classList.add("is-leaving");
      setTimeout(function(){
        store[id].notes.splice(idx,1);
        save();
        renderNotes();
      },220);
    });
    renderNotes();
  });
})();
`;

  return shell({
    title: "04 显性折页纸耳与页边批注",
    active: "case-4",
    body,
    extraCss,
    extraJs,
  });
}

/* ══════════════════════════════════════════════════════════════
   案例 5：零补丁三态语义令牌 + 1:1 真实物理手势闪卡 + A4 打印
   ══════════════════════════════════════════════════════════════ */
export function buildCase5() {
  const extraCss = `
.tok-sandbox{
  --s-page:#FFF7E8;
  --s-card:#FFFFFF;
  --s-inset:#FAF4E6;
  --s-warn:#FFF0E8;
  --s-accent:#15776F;
  --s-on-accent:#FFFFFF;
  --s-ink:#1D1B3A;
  --s-ink2:#5D5A82;
  --s-border:#1D1B3A;
  --s-border-soft:#E2D9C6;
  --s-shadow:4px 4px 0 var(--s-border);

  background:var(--s-page);color:var(--s-ink);
  border:2px solid var(--s-border);border-radius:20px;
  padding:22px 24px;box-shadow:var(--s-shadow);margin-bottom:28px;
  transition:background 320ms var(--ease-out),color 260ms var(--ease-out),border-color 260ms var(--ease-out);
}
.tok-sandbox[data-theme="sage"]{
  --s-page:#ECF4EC;--s-card:#F7FBF6;--s-inset:#E4EFE4;--s-warn:#F5EFE1;
  --s-accent:#1B6B53;--s-on-accent:#FFFFFF;--s-ink:#162B22;--s-ink2:#426154;
  --s-border:#1E382D;--s-border-soft:#BFD4C3;--s-shadow:4px 4px 0 #1E382D;
}
.tok-sandbox[data-theme="sepia"]{
  --s-page:#F4EAD5;--s-card:#FBF6EA;--s-inset:#EDE0C7;--s-warn:#F5E5D0;
  --s-accent:#8A4F1E;--s-on-accent:#FFFDF8;--s-ink:#332517;--s-ink2:#6B5640;
  --s-border:#3C2C1D;--s-border-soft:#CEBA98;--s-shadow:4px 4px 0 #3C2C1D;
}
.tok-sandbox[data-theme="night"]{
  --s-page:#12101A;--s-card:#221E2E;--s-inset:#2A2538;--s-warn:#2E2235;
  --s-accent:#32284E;--s-on-accent:#F4EEE0;--s-ink:#EDE6D6;--s-ink2:#A49CB8;
  --s-border:#6E6A86;--s-border-soft:#38324D;--s-shadow:4px 4px 0 #08060F;
}
.tok-sandbox[data-theme="nord"]{
  --s-page:#1A202B;--s-card:#242B39;--s-inset:#2B3344;--s-warn:#2C2A35;
  --s-accent:#254858;--s-on-accent:#F4F7FC;--s-ink:#DCE2EE;--s-ink2:#A0AEC4;
  --s-border:#4B5973;--s-border-soft:#394459;--s-shadow:4px 4px 0 #0E131B;
}
.tok-sandbox[data-theme="dusk"]{
  --s-page:#181512;--s-card:#241F1B;--s-inset:#2C2621;--s-warn:#2F251F;
  --s-accent:#4A3219;--s-on-accent:#FFF8EE;--s-ink:#E2D8C8;--s-ink2:#ADA08E;
  --s-border:#594B3F;--s-border-soft:#3D352D;--s-shadow:4px 4px 0 #0D0B09;
}
.tok-sandbox[data-theme="ink"]{
  --s-page:#F5F5F2;--s-card:#FFFFFF;--s-inset:#EBEBE6;--s-warn:#F0EFEA;
  --s-accent:#111111;--s-on-accent:#FFFFFF;--s-ink:#111111;--s-ink2:#4A4A4A;
  --s-border:#111111;--s-border-soft:#CFCFC9;--s-shadow:3px 3px 0 #111111;
}

.seg-bar{
  display:inline-flex;padding:3px;gap:2px;flex-wrap:wrap;
  border:2px solid var(--s-border);border-radius:12px;
  background:var(--s-card);box-shadow:2px 2px 0 var(--s-border);
}
.seg-bar button{
  border:0;border-radius:8px;background:transparent;
  color:var(--s-ink2);font:800 13px var(--sans);padding:7px 14px;cursor:pointer;
  transition:color var(--dur-fast);
}
.seg-bar button.is-on{color:var(--s-on-accent)}

.tok-head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:18px}
.tok-swatches{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:18px}
.tok-sw{
  border:2px solid var(--s-border);border-radius:12px;padding:10px;
  background:var(--s-card);font:700 12px/1.4 var(--sans);
  transition:background 300ms var(--ease-out),border-color 260ms,transform var(--dur-spring) var(--ease-spring);
}
.tok-sw:hover{transform:translateY(-2px)}
.tok-sw i{
  display:block;height:28px;border-radius:7px;border:1.5px solid var(--s-border);margin-bottom:6px;
  transition:background 300ms var(--ease-out);
}
.tok-sw code{display:block;font-size:11px;color:var(--s-ink2)}

.tok-demo-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.tok-mini{
  border:2px solid var(--s-border);border-radius:14px;padding:14px 16px;
  background:var(--s-card);box-shadow:var(--s-shadow);
  transition:background 300ms var(--ease-out),border-color 260ms,color 260ms;
}
.tok-mini.is-accent{background:var(--s-accent);color:var(--s-on-accent)}
.tok-mini.is-warn{background:var(--s-warn)}
.tok-mini .t-lbl{font:800 11.5px var(--sans);letter-spacing:.08em;opacity:.8;margin-bottom:6px}
.tok-mini h4{font:800 16px/1.4 var(--round);margin:0 0 6px}
.tok-mini p{margin:0;font-size:13.5px;line-height:1.7;opacity:.92}
.tok-mini .t-inset{
  margin-top:8px;padding:8px 10px;border-radius:8px;
  background:var(--s-inset);border:1.5px solid var(--s-border-soft);font-size:13px;
  transition:background 300ms var(--ease-out);
}
.tok-mini.is-accent .t-inset{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.35)}

/* ── 2. 多视图切换器（带滑动胶囊） ── */
.mv-bar{
  display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin:28px 0 18px;
}
.mv-seg{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface);box-shadow:3px 3px 0 var(--line);
}
.mv-seg button{
  border:0;border-radius:8px;background:transparent;
  color:var(--ink2);font:800 13.5px var(--sans);padding:8px 15px;cursor:pointer;
  transition:color var(--dur-fast);
}
.mv-seg button.is-on{color:var(--on-accent)}

.mv-pane{display:none}
.mv-pane.is-on{display:block;animation:lab-pop-in 320ms var(--ease-spring) both}

/* 视图 A：长卷 */
.scroll-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.pit-tile{
  background:var(--primary-bg);border:2px solid var(--line);border-radius:16px;
  padding:18px 20px;box-shadow:var(--shadow);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.pit-tile:hover{transform:translate(-2px,-3px);box-shadow:6px 7px 0 var(--line)}
.pit-tile .n{font:800 12px var(--sans);color:var(--primary-ink);letter-spacing:.08em}
.pit-tile h3{margin:4px 0 8px;font:800 17px/1.4 var(--round);color:var(--ink)}
.pit-tile p{margin:0;font-size:14.5px;line-height:1.8;color:var(--primary-ink-2)}
.xa-night .pit-tile p{color:var(--ink)}

/* 视图 B：1:1 真实物理手势拖拽闪卡叠页 */
.deck-stage{max-width:640px;margin:10px auto 0}
.deck-tip{
  text-align:center;font:700 13px var(--sans);color:var(--ink2);margin-bottom:14px;
}
.fc-stack{
  position:relative;min-height:300px;margin-bottom:32px;touch-action:pan-y;
}
.fc-card{
  position:absolute;inset:0;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:20px;
  padding:24px 26px;display:flex;flex-direction:column;justify-content:space-between;
  transition:transform var(--dur-spring) var(--ease-spring),opacity 220ms var(--ease-out),box-shadow var(--dur-fast);
  user-select:none;will-change:transform;
}
.fc-card[data-d="0"]{position:relative;min-height:300px;transform:translate3d(0,0,0) scale(1);z-index:5;box-shadow:var(--shadow);cursor:grab}
.fc-card[data-d="0"].is-dragging{cursor:grabbing;transition:none!important;box-shadow:8px 10px 0 var(--line)}
.fc-card[data-d="1"]{transform:translate3d(0,11px,0) scale(.975);z-index:4;box-shadow:none;pointer-events:none}
.fc-card[data-d="2"]{transform:translate3d(0,22px,0) scale(.95);z-index:3;box-shadow:none;pointer-events:none}
.fc-card[data-d="3"]{transform:translate3d(0,31px,0) scale(.925);z-index:2;opacity:.75;box-shadow:none;pointer-events:none}
.fc-card[data-d="hide"]{opacity:0;pointer-events:none;transform:translate3d(0,34px,0) scale(.9)}

/* 拖动时卡片上动态浮现的物理印章 */
.fc-stamp{
  position:absolute;top:18px;padding:5px 12px;border:2.5px solid currentColor;
  border-radius:10px;font:800 14px/1 var(--sans);letter-spacing:.12em;
  opacity:0;pointer-events:none;transform:scale(.9);
}
.fc-stamp.is-ok{right:20px;color:var(--accent);transform:rotate(8deg)}
.fc-stamp.is-again{left:20px;color:var(--xa-mark);transform:rotate(-8deg)}

.fc-q{font:800 20px/1.55 var(--round);margin:8px 0 10px;color:var(--ink)}
.fc-ans-fold{margin:0}
.fc-ans-fold.is-open{margin:6px 0 8px}
.fc-ans{
  padding:13px 16px;border-radius:12px;background:var(--lab-surface-2);
  border:2px dashed var(--line-hair);font-size:14.5px;line-height:1.85;color:var(--ink);
}
.fc-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px}
.fc-meta{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:12px 16px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface);font:800 13.5px var(--sans);
}

/* 视图 C：A4 纸质讲义打印预览 */
.a4-sheet{
  max-width:820px;margin:0 auto;background:#FFFFFF;color:#111111;
  border:2px solid #111111;padding:34px 36px;
  box-shadow:6px 6px 0 var(--line);
}
.a4-hd{
  display:flex;justify-content:space-between;align-items:flex-end;
  padding-bottom:12px;margin-bottom:18px;border-bottom:2px solid #111111;
}
.a4-hd h2{margin:0;font:800 22px/1.2 var(--round);color:#111111}
.a4-hd span{font:700 12.5px var(--sans);color:#444444}
.a4-cols{column-count:2;column-gap:26px;column-rule:1px dashed #B5B5B5}
.a4-block{break-inside:avoid;margin-bottom:14px;padding:10px 12px;border:1.5px solid #222222;border-radius:8px}
.a4-block b{display:block;font:800 13.5px/1.4 var(--sans);margin-bottom:4px;color:#111111}
.a4-block p{margin:0;font-size:13px;line-height:1.7;color:#222222}
.a4-foot{
  margin-top:18px;padding-top:10px;border-top:1px solid #111111;
  display:flex;justify-content:space-between;font:700 11.5px var(--sans);color:#555555;
}

@media print{
  body.lab-body{padding-top:0;background:#fff!important;color:#000!important}
  .lab-bar,.lab-head,.tok-sandbox,.mv-bar,.lab-pager,#mv-scroll,#mv-deck{display:none!important}
  #mv-print{display:block!important;animation:none!important}
  .a4-sheet{border:0;box-shadow:none;padding:0;max-width:100%}
}
@media (max-width:840px){
  .tok-swatches{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tok-demo-grid,.scroll-list{grid-template-columns:minmax(0,1fr)}
  .a4-cols{column-count:1}
}
`;

  const pitCards = [
    {
      tag: "坑 01 · 选错 u",
      title: "把多项式塞进 dv，越算次数越高",
      ans: rich("遇到 $\\int x^n e^x dx$ 或 $\\int x^n\\sin x\\,dx$，必须让 **$x^n$ 当 $u$** 降次；只有遇到 $\\ln x$ 或 $\\arctan x$ 才把它们排在 $x^n$ 前面。"),
    },
    {
      tag: "坑 02 · 漏负号",
      title: "求 v 时忘掉 sin x 与 e⁻ˣ 的负号",
      ans: rich("$\\int\\sin x\\,dx = -\\cos x$、$\\int e^{-x}dx = -e^{-x}$。建议把 $v$ 的负号连同公式里的减号一起标红核对。"),
    },
    {
      tag: "坑 03 · 边界项",
      title: "定积分只算后面积分，忘了给 [uv] 代上下限",
      ans: rich("定积分公式是 $\\Big[uv\\Big]_a^b - \\int_a^b v\\,du$，写完第一项立刻顺手把方括号和 $a,b$ 写上。"),
    },
    {
      tag: "坑 04 · 循环型",
      title: "二次分部中途换边，绕回 I = I",
      ans: rich("处理 $\\int e^x\\sin x\\,dx$ 时，第一次选了指数当 $u$，第二次**必须继续选指数当 $u$**，才能解出 $2I = \\cdots$。"),
    },
    {
      tag: "坑 05 · 单因子",
      title: "看到 ∫ ln x dx 愣住，以为不能分部",
      ans: rich("单因子对数、反三角的万能起手式：**补 $\\times 1$**，令 $dv = dx$，求导瞬间消掉超越函数。"),
    },
    {
      tag: "坑 06 · 验算",
      title: "算完不求导检查，白丢送分题",
      ans: rich("不定积分结果求导还原被积函数只需 15 秒，是考试里唯一能 **100% 自证满分** 的动作。"),
    },
  ];

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 05 · 全局配色、手势闪卡与 A4 打印</h1>
  <p class="lab-sub">6 套护眼主题 + 影印打印样式即时切换；切到「闪卡叠页」可直接拖拽复习（右滑记住、左滑重练），也支持一键打印 A4 复习单。</p>
</section>

<section class="tok-sandbox m-reveal" id="tok-sandbox" data-theme="day">
  <div class="tok-head">
    <div>
      <div style="font:800 12px var(--sans);letter-spacing:.08em;opacity:.75;margin-bottom:4px">PART A · 全局护眼配色</div>
      <h2 style="margin:0;font-size:21px">同一套界面自适应 6 套护眼主题与影印样式</h2>
    </div>
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <div class="seg-bar" data-slide-group role="group" aria-label="切换护眼主题与影印样式">
        <button type="button" class="is-on" data-t="day" data-pal="paper">暖米宣纸</button>
        <button type="button" data-t="sage" data-pal="sage">豆沙护眼绿</button>
        <button type="button" data-t="sepia" data-pal="sepia">羊皮暖褐</button>
        <button type="button" data-t="night" data-pal="rose">暮紫夜读</button>
        <button type="button" data-t="nord" data-pal="nord">极地蓝灰</button>
        <button type="button" data-t="dusk" data-pal="dusk">暖炭琥珀</button>
        <button type="button" data-t="ink">影印墨印</button>
      </div>
      <button type="button" class="lab-btn is-accent" id="apply-pal-global" style="padding:7px 11px;font-size:12px">应用到全站</button>
    </div>
  </div>

  <div class="tok-swatches">
    <div class="tok-sw"><i style="background:var(--s-page)"></i>底纸色<code>页面背景</code></div>
    <div class="tok-sw"><i style="background:var(--s-card)"></i>主卡片<code>正文承载</code></div>
    <div class="tok-sw"><i style="background:var(--s-inset)"></i>内嵌底<code>例题与推导</code></div>
    <div class="tok-sw"><i style="background:var(--s-warn)"></i>警示底<code>高频避坑</code></div>
    <div class="tok-sw"><i style="background:var(--s-accent)"></i>主题色<code>重点与行动</code></div>
  </div>

  <div class="tok-demo-grid">
    <article class="tok-mini is-accent">
      <div class="t-lbl">重点总结卡片</div>
      <h4>深色与浅色块自动配对字色</h4>
      <p>白昼深青配纯白，夜读暗底配暖米白，切主题不刺眼。</p>
      <div class="t-inset">${K("\\int u\\,dv = uv - \\int v\\,du")}</div>
    </article>

    <article class="tok-mini">
      <div class="t-lbl">例题分层卡片</div>
      <h4>外卡与推导区层次分明</h4>
      <p>各套主题下，外层纸卡与内嵌演算区的明暗对比都保持舒适可读。</p>
      <div class="t-inset">内嵌推导区自动匹配当前纸色</div>
    </article>

    <article class="tok-mini is-warn">
      <div class="t-lbl">高频避坑卡片</div>
      <h4>警示色柔和、暗底不发脏</h4>
      <p>在 6 套护眼主题下均满足高对比度阅读标准，久看不累眼。</p>
      <div class="t-inset">文字对比度均 ≥ 4.5:1（WCAG AA）</div>
    </article>
  </div>
</section>

<div class="mv-bar m-reveal">
  <div>
    <div class="lbl" style="margin-bottom:4px">PART B · 同一份知识点，三种学习形态</div>
    <h2 style="margin:0;font-size:21px">§7.1 分部积分 · 六个常见坑</h2>
  </div>
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
    <div class="mv-seg" data-slide-group role="group" aria-label="切换学习视图">
      <button type="button" class="is-on" data-view="scroll">精读长卷</button>
      <button type="button" data-view="deck">闪卡叠页</button>
      <button type="button" data-view="print">A4 打印小抄</button>
    </div>
    <button type="button" class="lab-btn" id="btn-do-print" style="display:none">${IC("printer")} 立即打印 A4</button>
  </div>
</div>

<!-- 视图 A：精读长卷 -->
<section class="mv-pane is-on" id="mv-scroll">
  <div class="scroll-list">
    ${pitCards
      .map(
        (c) => `<article class="pit-tile">
      <div class="n">${c.tag}</div>
      <h3>${c.title}</h3>
      <p>${c.ans}</p>
    </article>`
      )
      .join("")}
  </div>
</section>

<!-- 视图 B：1:1 真实物理手势拖拽闪卡叠页 -->
<section class="mv-pane" id="mv-deck">
  <div class="deck-stage">
    <div class="deck-tip">${IC("lightbulb")} 按住顶层卡片左右拖动并甩出（右甩 = ✓ 记住了，左甩 = ↺ 放回重练），或轻拉松手感受弹簧回弹</div>
    <div class="fc-stack" id="fc-stack"></div>
    <div class="fc-meta">
      <span id="fc-progress">待复习 6 张 · 已掌握 0 张</span>
      <div style="display:flex;gap:8px">
        <button type="button" class="lab-btn is-ghost" id="fc-reset" style="padding:5px 11px">重洗牌堆</button>
      </div>
    </div>
  </div>
</section>

<!-- 视图 C：A4 纸质讲义打印预览 -->
<section class="mv-pane" id="mv-print">
  <div class="a4-sheet">
    <div class="a4-hd">
      <div>
        <h2>MATH105 · §7.1 分部积分考前避坑单页</h2>
        <span>Stewart Calculus 9e · 核心公式：${K("\\int u\\,dv = uv - \\int v\\,du")}</span>
      </div>
      <span>A4 紧凑双栏 · @media print</span>
    </div>
    <div class="a4-cols">
      ${pitCards
        .map(
          (c) => `<div class="a4-block">
        <b>${c.tag} — ${c.title}</b>
        <p>${c.ans}</p>
      </div>`
        )
        .join("")}
    </div>
    <div class="a4-foot">
      <span>Learn 个人学习平台 · 自动去除硬阴影与侧栏，省墨清晰</span>
      <span>按 Ctrl+P 可直接打印此页</span>
    </div>
  </div>
</section>
`;

  const extraJs = `
(function(){
  /* ── 1. 7 套语义护眼主题切换（含滑动胶囊 + 一键应用全站） ── */
  var sb=document.getElementById("tok-sandbox");
  var applyGlobalBtn=document.getElementById("apply-pal-global");
  sb.querySelectorAll("[data-t]").forEach(function(b){
    b.addEventListener("click",function(){
      var t=b.getAttribute("data-t");
      sb.setAttribute("data-theme",t);
      sb.querySelectorAll("[data-t]").forEach(function(x){x.classList.toggle("is-on",x===b);});
      if(window.__labSyncSlider) window.__labSyncSlider(b);
      if(applyGlobalBtn) applyGlobalBtn.style.display=b.getAttribute("data-pal")?"":"none";
    });
  });
  if(applyGlobalBtn){
    applyGlobalBtn.addEventListener("click",function(e){
      var curBtn=sb.querySelector("[data-t].is-on");
      var pid=curBtn&&curBtn.getAttribute("data-pal");
      if(pid && window.__labSetPalette){
        window.__labSetPalette(pid,applyGlobalBtn,e);
        if(window.__labToast) window.__labToast("已将「"+curBtn.textContent+"」设为全站护眼色盘 ✓");
      }
    });
  }

  /* ── 2. 多视图切换（含滑动胶囊） ── */
  var printBtn=document.getElementById("btn-do-print");
  document.querySelectorAll("[data-view]").forEach(function(b){
    b.addEventListener("click",function(){
      var v=b.getAttribute("data-view");
      document.querySelectorAll("[data-view]").forEach(function(x){x.classList.toggle("is-on",x===b);});
      if(window.__labSyncSlider) window.__labSyncSlider(b);
      ["scroll","deck","print"].forEach(function(id){
        document.getElementById("mv-"+id).classList.toggle("is-on",id===v);
      });
      printBtn.style.display=v==="print"?"inline-flex":"none";
    });
  });
  printBtn.addEventListener("click",function(){window.print();});

  /* ── 3. 1:1 真实物理手势拖拽闪卡（rAF 弹簧回弹 + 惯性抛掷） ── */
  var CARDS=${JSON.stringify(pitCards)};
  var stackEl=document.getElementById("fc-stack");
  var progEl=document.getElementById("fc-progress");
  var queue=[];
  var mastered=0;
  var activeSpring=null;

  function resetDeck(){
    if(activeSpring){activeSpring.stop();activeSpring=null;}
    queue=CARDS.map(function(c,i){return {id:i,tag:c.tag,title:c.title,ans:c.ans};});
    mastered=0;
    renderDeck();
  }

  function renderDeck(){
    progEl.textContent="待复习 "+queue.length+" 张 · 已掌握 "+mastered+" 张";
    if(!queue.length){
      stackEl.innerHTML='<div class="fc-card" data-d="0" style="align-items:center;justify-content:center;text-align:center;animation:lab-pop-in 380ms var(--ease-spring) both"><div class="lbl">全部刷完 ✓</div><div class="fc-q">六个高频坑已全部过关！</div><button type="button" class="lab-btn is-accent" id="fc-again-all">再来一轮</button></div>';
      document.getElementById("fc-again-all").addEventListener("click",resetDeck);
      var r=stackEl.getBoundingClientRect();
      if(window.__labBurst) window.__labBurst(r.left+r.width/2,r.top+r.height/2);
      return;
    }
    stackEl.innerHTML=queue.map(function(c,idx){
      var d=idx<4?String(idx):"hide";
      return '<article class="fc-card" data-d="'+d+'" data-idx="'+idx+'">'+
        '<span class="fc-stamp is-ok">✓ 记住了</span>'+
        '<span class="fc-stamp is-again">↺ 再练一次</span>'+
        '<div><div class="lbl">'+c.tag+'</div><div class="fc-q">'+c.title+'</div>'+
          '<div class="smooth-fold fc-ans-fold"><div class="smooth-fold-in"><div class="fc-ans">'+c.ans+'</div></div></div>'+
        '</div>'+
        '<div class="fc-actions">'+
          '<button type="button" class="lab-btn" data-fc="flip">翻看避坑正解</button>'+
          '<div style="display:flex;gap:8px">'+
            '<button type="button" class="lab-btn is-ghost" data-fc="again">↺ 放回牌堆</button>'+
            '<button type="button" class="lab-btn is-accent" data-fc="ok">✓ 记住了</button>'+
          '</div>'+
        '</div>'+
      '</article>';
    }).join("");
    bindTopDrag();
  }

  function commitSwipe(topCard, dir, startDx, startDy){
    var ok=dir>0;
    topCard.classList.remove("is-dragging");
    topCard.style.transition="transform 300ms cubic-bezier(.22,1,.36,1),opacity 260ms ease-out";
    topCard.style.transform="translate3d("+(dir*520)+"px,"+(startDy-36)+"px,0) rotate("+(dir*16)+"deg)";
    topCard.style.opacity="0";
    if(ok && window.__labBurst){
      var r=topCard.getBoundingClientRect();
      window.__labBurst(r.left+r.width*0.72,r.top+40);
    }
    setTimeout(function(){
      var cur=queue.shift();
      if(ok) mastered++;
      else queue.push(cur);
      renderDeck();
    },250);
  }

  function bindTopDrag(){
    var topCard=stackEl.querySelector('.fc-card[data-d="0"]');
    if(!topCard) return;
    var okStamp=topCard.querySelector(".fc-stamp.is-ok");
    var agStamp=topCard.querySelector(".fc-stamp.is-again");
    var behind=[].slice.call(stackEl.querySelectorAll('.fc-card[data-d="1"],.fc-card[data-d="2"]'));

    var dragging=false, sx=0, sy=0, dx=0, dy=0, vx=0, lastX=0, lastT=0;

    function updateBehind(progress){
      behind.forEach(function(c,i){
        var baseD=i+1;
        var y=(baseD*11)*(1-progress*0.55);
        var sc=(1-baseD*0.025)+(progress*0.015);
        c.style.transition="none";
        c.style.transform="translate3d(0,"+y.toFixed(1)+"px,0) scale("+sc.toFixed(4)+")";
      });
    }
    function resetBehind(){
      behind.forEach(function(c){c.style.transition="";c.style.transform="";});
    }

    topCard.addEventListener("pointerdown",function(e){
      if(e.target.closest("button")) return;
      if(activeSpring){activeSpring.stop();activeSpring=null;}
      dragging=true;
      sx=e.clientX;sy=e.clientY;dx=0;dy=0;vx=0;lastX=sx;lastT=performance.now();
      topCard.setPointerCapture(e.pointerId);
      topCard.classList.add("is-dragging");
    });
    topCard.addEventListener("pointermove",function(e){
      if(!dragging) return;
      var now=performance.now();
      var dt=Math.max(8,now-lastT);
      dx=e.clientX-sx;
      dy=(e.clientY-sy)*0.22;
      vx=(e.clientX-lastX)/dt*1000;
      lastX=e.clientX;lastT=now;
      var rot=dx*0.045;
      topCard.style.transform="translate3d("+dx.toFixed(1)+"px,"+dy.toFixed(1)+"px,0) rotate("+rot.toFixed(2)+"deg)";
      var p=Math.min(1,Math.abs(dx)/110);
      okStamp.style.opacity=dx>12?String(p):"0";
      agStamp.style.opacity=dx<-12?String(p):"0";
      updateBehind(p);
    });
    function endDrag(){
      if(!dragging) return;
      dragging=false;
      topCard.classList.remove("is-dragging");
      if(Math.abs(dx)>95 || Math.abs(vx)>520){
        var dir=(Math.abs(vx)>520?vx:dx)>0?1:-1;
        resetBehind();
        commitSwipe(topCard,dir,dx,dy);
      }else{
        okStamp.style.opacity="0";agStamp.style.opacity="0";
        resetBehind();
        var curDx=dx, curDy=dy;
        activeSpring=window.__labSpring({
          from:curDx,to:0,velocity:vx*0.35,stiffness:340,damping:22,
          onUpdate:function(val){
            var k=curDx?val/curDx:0;
            topCard.style.transform="translate3d("+val.toFixed(1)+"px,"+(curDy*k).toFixed(1)+"px,0) rotate("+(val*0.045).toFixed(2)+"deg)";
          },
          onComplete:function(){topCard.style.transform="";activeSpring=null;}
        });
      }
    }
    topCard.addEventListener("pointerup",endDrag);
    topCard.addEventListener("pointercancel",endDrag);
  }

  stackEl.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-fc]");
    if(!btn) return;
    var act=btn.getAttribute("data-fc");
    var topCard=stackEl.querySelector('.fc-card[data-d="0"]');
    if(!topCard) return;
    if(act==="flip"){
      var fold=topCard.querySelector(".fc-ans-fold");
      var flipped=fold.classList.toggle("is-open");
      btn.textContent=flipped?"收起解析":"翻看避坑正解";
      return;
    }
    commitSwipe(topCard,act==="ok"?1:-1,0,0);
  });

  document.getElementById("fc-reset").addEventListener("click",function(){
    resetDeck();
    window.__labToast("牌堆已重新洗好");
  });
  resetDeck();
})();
`;

  return shell({
    title: "05 全局配色与多视图",
    active: "case-5",
    body,
    extraCss,
    extraJs,
  });
}
