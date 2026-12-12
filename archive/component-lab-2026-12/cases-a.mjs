import { IC, K, rich, shell } from "./shared.mjs";

/* ══════════════════════════════════════════════════════════════
   总览页：现状审阅 + 六大改进方案导航（含 06 动效调校台）
   ══════════════════════════════════════════════════════════════ */
export function buildIndex() {
  const extraCss = `
.audit-grid{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:20px 0 38px;
}
.audit-item{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:18px 20px;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:8px;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast) var(--ease-out);
}
.audit-item:hover{transform:translate(-2px,-3px);box-shadow:6px 7px 0 var(--line)}
.audit-item .k{font:800 12.5px/1.2 var(--sans);color:var(--primary-ink);letter-spacing:.04em}
.audit-item h3{font:800 17px/1.4 var(--round);margin:0;color:var(--ink)}
.audit-item p{margin:0;font-size:14px;line-height:1.8;color:var(--ink2)}
.audit-item .fix{
  margin-top:auto;padding-top:10px;border-top:1px dashed var(--lab-border-soft);
  font:700 13px/1.5 var(--sans);color:var(--accent);
}

.case-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin-top:18px}
.case-card{
  position:relative;display:flex;flex-direction:column;gap:12px;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  padding:22px 24px;box-shadow:var(--shadow);text-decoration:none;color:inherit;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast) var(--ease-out),background var(--dur-fast);
}
.case-card:hover{
  transform:translate(-3px,-4px);box-shadow:7px 8px 0 var(--line);
  background:var(--lab-surface-2);
}
.case-card:active{transform:translate(2px,2px) scale(.99);box-shadow:2px 2px 0 var(--line)}
.case-card .case-go{display:inline-flex;align-items:center;gap:4px;transition:transform var(--dur-spring) var(--ease-spring)}
.case-card:hover .case-go{transform:translateX(4px)}
.case-card.is-motion{
  background:var(--primary-bg);
}
.case-card.is-motion:hover{background:var(--lab-surface)}
.case-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
.case-no{font:italic 700 28px/1 var(--xa-serif);color:var(--accent)}
.case-go{font:800 13.5px/1 var(--sans);color:var(--accent)}
.case-card h2{font:800 21px/1.4 var(--round);margin:0;color:var(--ink)}
.case-card p{margin:0;font-size:14.5px;line-height:1.85;color:var(--ink2)}
.case-points{
  margin:auto 0 0;padding:12px 14px;border-radius:12px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
  font-size:13.5px;line-height:1.75;color:var(--ink);
}
.case-card.is-motion .case-points{background:var(--lab-surface)}
.case-points b{color:var(--accent)}
.sec-title{
  font:800 22px/1.3 var(--round);margin:34px 0 6px;color:var(--ink);letter-spacing:-.01em;
}
.sec-lead{margin:0 0 14px;font-size:15px;color:var(--ink2);line-height:1.8}

.dna-strip{
  background:var(--accent);color:var(--on-accent);
  border:2px solid var(--line);border-radius:var(--r);
  box-shadow:var(--shadow);padding:18px 22px;margin-bottom:28px;
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;
}
.xa-night .dna-strip{background:var(--accent-deep)}
.dna-cell b{display:block;font:800 15px/1.4 var(--round);margin-bottom:4px}
.dna-cell span{display:block;font-size:13.5px;line-height:1.65;opacity:.92}

@media (max-width:960px){
  .audit-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .case-list{grid-template-columns:minmax(0,1fr)}
  .dna-strip{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:600px){
  .audit-grid,.dna-strip{grid-template-columns:minmax(0,1fr)}
}
`;

  const audits = [
    {
      k: "痛点 01 · 样式架构",
      h: "硬编码色值导致 270 行夜读补丁",
      p: "components.css 与 base.css 多处写死 #fff / #FFFBEF / #FCFAF5，.xa-night 被迫逐类覆盖，甚至 .xa-ink 出现前后互相覆盖的冲突。",
      fix: "→ 见案例 05：三层语义表面令牌",
    },
    {
      k: "痛点 02 · 例题与自测",
      h: "一刀切「看答案」导致整题剧透",
      p: "点一次 <code>&lt;details&gt;</code> 就把全部思路、算式和验算同时吐出，没有逐阶提示、无草稿演算区，自测题做完也无掌握度记录与错题回筛。",
      fix: "→ 见案例 01：分步例题 + 草稿纸 + 自评印章",
    },
    {
      k: "痛点 03 · 数学理解",
      h: "公式是静态黑箱，符号与文字割裂",
      p: "读者需在公式与下方大段文字间反复扫视对应关系；读到「见式 (1)」「前置换元」只能上下狂滚查找，打断心流。",
      fix: "→ 见案例 02：公式解剖 + LIATE 实验 + Popover",
    },
    {
      k: "痛点 04 · 长页迷失",
      h: "2700px 长页缺乏阶段航图与复习态",
      p: "右栏进度写死 0% 与「未开始」，阅读位置无反馈；同一份内容只有静态精读一种形态，缺少考前快速抽背模式。",
      fix: "→ 见案例 03：滚动驱动航图 + 红板盲背",
    },
    {
      k: "痛点 05 · 卡片交互",
      h: "隐藏书签发现性弱，.xa 批注闲置",
      p: "reveal.css 书签完全藏在卡底，新用户难察觉且历经 11 版 hover/z-index 修复；.xa-margin 页边批注与手写标记未与正文联动。",
      fix: "→ 见案例 04：显性折页纸耳 + 自适应批注",
    },
    {
      k: "痛点 06 · 动效手感",
      h: "交互瞬切生硬，缺少物理舒适感",
      p: "筛选列表瞬移、折叠硬弹、昼夜切换与标签切换缺空间连续性。引入苹果级弹簧物理与 FLIP 滑翔后，纸面也能丝滑如原生应用。",
      fix: "→ 全站已升级 + 见案例 06 动效调校台",
    },
  ];

  const body = `
<section class="lab-head m-reveal">
  <h1>Learn 前端设计审阅与苹果级动效工坊</h1>
  <p class="lab-sub">在严格守住 Learn「硬边纸感教科书」基因（2px 墨线、4px 硬阴影、克制三支笔、零框架单文件离线可用）的前提下，全面注入<b>弹簧物理、FLIP 滑翔、滑动胶囊与自上而下柔雾幕布昼夜过渡</b>。点击右上角「⚙ 设置」可随时调整三档动效强度与 6 套护眼主题，点击「夜读」即刻切换昼夜。</p>
  <div class="lab-meta-row">
    <span>动效引擎：<b>CSS linear() 弹簧 + rAF 二阶物理 + FLIP + View Transition</b></span>
    <span>内容样本：<b class="accent">MATH105 · 7.1 分部积分（真实 KaTeX）</b></span>
    <span>无障碍支持：<b>灵动 / 柔和 / 无动效三档 + prefers-reduced-motion</b></span>
  </div>
</section>

<section class="dna-strip m-reveal" aria-label="纸感 × 苹果流体动效原则">
  <div class="dna-cell"><b>真实弹簧物理</b><span>用多点 linear() 弹簧与 rAF 二阶求解器替代生硬线性过渡，动静皆有物理惯性。</span></div>
  <div class="dna-cell"><b>空间连续不跳屏</b><span>筛选列表、专注居中、滑动胶囊统一走 FLIP 滑翔，视线永远不丢失锚点。</span></div>
  <div class="dna-cell"><b>纸墨材质克制</b><span>不做荧光玻璃与廉价弹跳，所有动画模拟「翻页、撕膜、落章、抽纸」真实手感。</span></div>
  <div class="dna-cell"><b>设置随时可控</b><span>打开右上角「设置 → 动效手感」即可一键切换灵动 / 柔和 / 无动效，长时学习零负担。</span></div>
</section>

<h2 class="sec-title">一、现有设计系统审阅诊断（6 个核心痛点）</h2>
<p class="sec-lead">现有四层 CSS 排版扎实、中文数学细节到位，但停留在「静态电子讲义」阶段，交互与动效体验都已触及天花板。</p>
<div class="audit-grid">
  ${audits
    .map(
      (a) => `<article class="audit-item m-reveal">
        <div class="k">${a.k}</div>
        <h3>${a.h}</h3>
        <p>${a.p}</p>
        <div class="fix">${a.fix}</div>
      </article>`
    )
    .join("")}
</div>

<h2 class="sec-title">二、六套改进方案与动效案例（全线升级丝滑动画）</h2>
<p class="sec-lead">每个案例均为独立自包含页面，已全面接入弹簧动效、滑动胶囊、手势物理与自上而下柔雾幕布昼夜切换。</p>

<div class="case-list">
  <a class="case-card m-reveal" href="case-1-scaffold-drill.html">
    <div class="case-top"><span class="case-no">01</span><span class="case-go">体验丝滑案例 →</span></div>
    <h2>分步例题 · 方格草稿纸 · 自评印章</h2>
    <p>三步逐层翻看防剧透；草稿纸支持笔触切换、整笔擦除与无限拖动；自测题支持盖章标记与流畅筛选。</p>
    <div class="case-points"><b>动效亮点：</b>Grid-Row 抽纸展开 + 无限方格平移回弹 + 盖章落墨 + 筛选 FLIP 滑翔</div>
  </a>

  <a class="case-card m-reveal" href="case-2-formula-anatomy.html">
    <div class="case-top"><span class="case-no">02</span><span class="case-go">体验丝滑案例 →</span></div>
    <h2>交互式公式解剖 · LIATE 实验室 · 原地速查</h2>
    <p>采用「3 语义色族 + 无限编号索引 + 焦点退让」公式配色体系（实测 4 部件与 6 部件长公式同样克制清晰）；LIATE 滑动胶囊切题零跳动；Popover 词角弹簧弹出。</p>
    <div class="case-points"><b>动效亮点：</b>可扩展语义色族聚焦 + 选错阻尼摇晃 + Anchor Popover 弹簧弹出</div>
  </a>

  <a class="case-card m-reveal" href="case-3-flow-redsheet.html">
    <div class="case-top"><span class="case-no">03</span><span class="case-go">体验丝滑案例 →</span></div>
    <h2>滚动驱动阅读航图 · 红板盲背 · 专注模式</h2>
    <p>右栏航图升级磁吸游标平滑跟踪；开启红板盲背时红条错峰波浪铺开，点按单条如撕开半透明红胶片向右滑揭；专注居中走 FLIP 滑翔。</p>
    <div class="case-points"><b>动效亮点：</b>磁吸阶段游标 + 红胶片 clip-path 撕膜揭开 + 专注模式 FLIP 居中</div>
  </a>

  <a class="case-card m-reveal" href="case-4-edge-margin.html">
    <div class="case-top"><span class="case-no">04</span><span class="case-go">体验丝滑案例 →</span></div>
    <h2>显性折页纸耳 · 容器自适应页边批注</h2>
    <p>折页纸耳微弹翻转，动作条平滑折展、按钮错峰弹入；页边批注新增时斜角弹簧落位，删除时柔和收缩离场，标星徽章卡顶弹出。</p>
    <div class="case-points"><b>动效亮点：</b>纸耳弹性探出 + 批注 @starting-style 入场与优雅离场 + 疑难徽章弹入</div>
  </a>

  <a class="case-card m-reveal" href="case-5-tokens-multiview.html">
    <div class="case-top"><span class="case-no">05</span><span class="case-go">体验丝滑案例 →</span></div>
    <h2>全局配色 · 精读 / 闪卡 / A4 打印</h2>
    <p>闪卡叠页全面升级 <b>1:1 真实手指/鼠标物理拖拽</b>：拖动倾角实时跟随、动态浮现记住了/再练印章、松手带惯性飞出或真实 rAF 弹簧 Q 弹回正！</p>
    <div class="case-points"><b>动效亮点：</b>1:1 指针拖拽物理闪卡 + 惯性抛掷 + 后排递补弹性 + 滑动胶囊切视图</div>
  </a>

  <a class="case-card is-motion m-reveal" href="case-6-motion-studio.html">
    <div class="case-top"><span class="case-no">06</span><span class="case-go">进入动效调校台 →</span></div>
    <h2>苹果级纸感弹簧动效调校台</h2>
    <p>专门探索「苹果流体 × 硬边纸感」物理语法的互动实验室：弹簧曲线实时赛跑、自定义刚度/阻尼曲线图、橡皮筋惯性公式卡、FLIP 魔术重排与纸墨微粒测试。</p>
    <div class="case-points"><b>动效亮点：</b>实时二阶微分方程调参 + 可甩飞回弹公式卡 + 6 卡 FLIP 自由重排</div>
  </a>
</div>

<section class="dna-strip m-reveal" style="margin-top:34px;grid-template-columns:minmax(0,1.4fr) auto;align-items:center">
  <div>
    <div style="font:800 12px var(--sans);letter-spacing:.1em;opacity:.82;margin-bottom:4px">第二辑 · 主站重构与插件体系</div>
    <b style="font-size:20px;display:block;margin-bottom:4px">从多课程首页到考前冲刺、AI 伴读与统一设置中心</b>
    <span style="font-size:14px;opacity:.92">涵盖：多课程学科展台与文件夹墙（07）、专属课程主页与漫游图谱（07B）、考前冲刺中心（08）、活几何图（09）、AI 省流卡伴读（10）、插件组合（11）与统一设置中心（12）。</span>
  </div>
  <a class="lab-btn" href="v2-index.html" style="padding:12px 20px;font-size:14px">进入第二辑：主站重构总览 →</a>
</section>
`;

  return shell({
    title: "审阅与总览",
    active: "index",
    body,
    extraCss,
  });
}

/* ══════════════════════════════════════════════════════════════
   案例 1：渐进脚手架例题 + 方格草稿纸 + 自评印章自测（丝滑升级版）
   ══════════════════════════════════════════════════════════════ */
export function buildCase1() {
  const extraCss = `
.case-split{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:24px;align-items:start}
.case-side{position:sticky;top:calc(var(--lab-bar-h) + 20px);display:flex;flex-direction:column;gap:14px}

.scaf-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:24px 26px;margin-bottom:24px;
}
.scaf-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.scaf-head .lbl{margin:0}
.scaf-tools{display:flex;gap:8px;flex-wrap:wrap}
.scaf-stem{
  background:var(--lab-surface-2);border:2px dashed var(--line);border-radius:var(--r);
  padding:16px 20px;font-size:16.5px;line-height:2.2;margin-bottom:16px;
}

/* 进度阶梯条 */
.scaf-meter{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
.scaf-step-btn{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:10px 14px;border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface);color:var(--ink);font:800 13.5px/1.3 var(--sans);
  cursor:pointer;box-shadow:2px 2px 0 var(--line);
}
.scaf-step-btn:hover{background:var(--primary-bg);color:var(--ink);transform:translateY(-2px);box-shadow:3px 4px 0 var(--line)}
.scaf-step-btn.is-done{background:var(--accent);color:var(--on-accent);transform:translateY(-1px)}
.scaf-step-btn.is-done:hover{background:var(--accent-deep);color:var(--on-accent)}
.xa-night .scaf-step-btn.is-done{background:var(--accent-deep);color:var(--on-accent)}
.xa-night .scaf-step-btn.is-done:hover{background:var(--accent);color:#12101A}
.scaf-step-btn .st-flag{font-size:12px;opacity:.88}

/* 平滑展开原生 details + 弹簧旋转徽章 */
.scaf-layers{display:flex;flex-direction:column;gap:10px}
.scaf-layer{
  border:2px solid var(--lab-border-soft);border-radius:14px;
  background:var(--lab-surface);overflow:hidden;
  transition:border-color var(--dur-mid) var(--ease-out),box-shadow var(--dur-mid) var(--ease-out);
}
.scaf-layer[open]{border-color:var(--line);box-shadow:2px 2px 0 var(--line)}
.scaf-layer summary{
  padding:12px 16px;min-height:46px;font:800 14px/1.4 var(--sans);
  color:var(--ink);display:flex;align-items:center;gap:10px;cursor:pointer;
  list-style:none;user-select:none;transition:background var(--dur-fast);
}
.scaf-layer summary:hover{background:var(--lab-surface-2)}
.scaf-layer summary::after{display:none}
.scaf-layer summary::before{
  content:"▸";display:inline-flex;align-items:center;justify-content:center;
  width:22px;height:22px;border:2px solid var(--line);border-radius:6px;
  background:var(--bg);color:var(--ink);font-size:12px;flex:0 0 auto;
  transition:transform var(--dur-spring) var(--ease-spring),background var(--dur-fast),color var(--dur-fast);
}
.scaf-layer[open] summary::before{
  transform:rotate(90deg) scale(1.06);background:var(--accent);color:var(--on-accent);
}
.xa-night .scaf-layer[open] summary::before{background:var(--accent-deep)}
.scaf-layer .sum-tag{margin-left:auto;font:700 12px var(--sans);color:var(--ink2)}
.scaf-layer::details-content{overflow:clip;contain:layout}
.scaf-layer:not([open])::details-content{block-size:0;opacity:0}
.scaf-layer[open]::details-content{opacity:1}
@media (prefers-reduced-motion:no-preference){
  .scaf-layer::details-content{
    transition:block-size var(--dur-fold) var(--ease-fold),opacity var(--dur-mid) var(--ease-out),content-visibility var(--dur-fold);
    transition-behavior:allow-discrete;
  }
}
.scaf-body{padding:4px 18px 16px 48px;font-size:15px;line-height:2;color:var(--ink)}
.scaf-body p{margin:6px 0}
.scaf-body .deriv{
  border:1.5px solid var(--lab-border-soft);padding:10px 16px;margin:10px 0;
  background:var(--lab-surface-2);border-radius:12px;overflow-x:auto;
}
.scaf-body .verify-box{
  margin-top:10px;padding:10px 14px;border-radius:10px;
  background:var(--primary-bg);border:1.5px dashed var(--line);
  font-size:14px;color:var(--primary-ink-2);
}
.xa-night .scaf-body .verify-box{color:var(--ink)}

/* ── 方格草稿演算纸：无外阴影零裁切 + 笔触粗细 + 橡皮 + 无限拖动画布 ── */
.scratch-fold{margin-top:0}
.scratch-fold.is-open{margin-top:16px}
.scratch-fold > .smooth-fold-in{padding:0 1px 2px}
.scratch-wrap{
  border:2px solid var(--line);border-radius:14px;
  overflow:hidden;box-shadow:none;background:var(--lab-surface);
  transform:translateY(-6px) scale(.99);
  transition:transform var(--dur-spring) var(--ease-spring);
}
.scratch-fold.is-open .scratch-wrap{transform:translateY(0) scale(1)}
.scratch-wrap.is-sweeping{animation:lab-shake-no 320ms var(--ease-out)}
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
.pen-swatch{
  --sw-c:#1D1B3A;
  width:20px;height:20px;border-radius:50%;border:2px solid var(--line);
  background:var(--sw-c);
  cursor:pointer;padding:0;
  transition:transform var(--dur-spring) var(--ease-bounce),outline-offset var(--dur-fast),background var(--dur-fast);
}
.pen-swatch[data-pen="ink"]{--sw-c:#1D1B3A}
.pen-swatch[data-pen="accent"]{--sw-c:#15776F}
.pen-swatch[data-pen="mark"]{--sw-c:#B5322A}
.xa-night .pen-swatch[data-pen="ink"]{--sw-c:#EDE6D6}
.xa-night .pen-swatch[data-pen="accent"]{--sw-c:#C4A7E7}
.xa-night .pen-swatch[data-pen="mark"]{--sw-c:#F6C177}
.pen-swatch:hover{transform:scale(1.14)}
.pen-swatch.is-on{transform:scale(1.22);outline:2.5px solid var(--accent);outline-offset:2px}
.tool-chip{
  display:inline-flex;align-items:center;justify-content:center;gap:4px;
  height:27px;padding:0 7px;border:1.5px solid var(--lab-border-soft);border-radius:8px;
  background:var(--lab-surface);color:var(--ink2);font:800 11.5px/1 var(--sans);white-space:nowrap;
  cursor:pointer;transition:background var(--dur-fast),border-color var(--dur-fast),color var(--dur-fast),transform var(--dur-fast);
}
.tool-chip:hover{border-color:var(--line);color:var(--ink)}
.tool-chip.is-on{background:var(--accent);color:var(--on-accent);border-color:var(--line)}
.xa-night .tool-chip.is-on{background:var(--accent-deep);color:var(--on-accent)}
.tool-chip .sz-dot{display:inline-block;border-radius:50%;background:currentColor}
.scratch-canvas-box{
  position:relative;height:252px;touch-action:none;cursor:crosshair;
  background-color:var(--lab-surface);
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to bottom,var(--xa-grid-major) 0 1px,transparent 1px 112px),
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 28px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 28px);
  background-position:0 0;
  transition:height var(--dur-spring) var(--ease-spring);
}
.scratch-canvas-box.is-tall{height:420px}
.scratch-canvas-box.is-pan{cursor:grab}
.scratch-canvas-box.is-pan.is-panning{cursor:grabbing}
.scratch-canvas-box.is-erase{cursor:cell}
.scratch-canvas-box canvas{display:block;width:100%;height:100%}
.scratch-hud{
  position:absolute;left:12px;right:12px;bottom:8px;pointer-events:none;
  display:flex;justify-content:space-between;align-items:center;gap:8px;
  font:700 11.5px var(--sans);color:var(--ink2);opacity:.78;
}
.scratch-hud .pan-badge{
  pointer-events:auto;border:1.5px solid var(--line);border-radius:999px;
  padding:2px 9px;background:var(--lab-surface);color:var(--ink);
  font:800 11px var(--sans);cursor:pointer;display:none;
}
.scratch-hud .pan-badge.is-show{display:inline-flex;align-items:center;gap:4px}

/* ── 自测三态印章卡（滑动胶囊 + 盖章弹簧 + FLIP 滑翔） ── */
.drill-head{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:14px;
}
.drill-filters{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface);box-shadow:2px 2px 0 var(--line);
}
.drill-filters button{
  border:0;background:transparent;border-radius:8px;
  color:var(--ink2);font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;
  transition:color var(--dur-fast);
}
.drill-filters button.is-on{color:var(--on-accent)}

.drill-meter{
  display:flex;height:14px;border:2px solid var(--line);border-radius:999px;
  overflow:hidden;background:var(--lab-surface-2);margin-bottom:16px;
}
.dm-ok,.dm-fuzzy,.dm-pit{transition:width var(--dur-spring) var(--ease-spring)}
.dm-ok{background:var(--accent)}
.dm-fuzzy{background:var(--primary)}
.dm-pit{background:var(--xa-mark)}

.drill-item{
  position:relative;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface-2);padding:16px 18px 12px;margin-bottom:14px;
  transition:border-color var(--dur-mid),background var(--dur-mid),box-shadow var(--dur-fast);
}
.drill-item[data-state="ok"]{border-color:var(--accent);background:var(--lab-surface)}
.drill-item[data-state="fuzzy"]{border-color:var(--primary);background:var(--lab-surface)}
.drill-item[data-state="pit"]{border-color:var(--xa-mark);background:var(--primary-bg)}
.drill-item.is-hidden{display:none}
.drill-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.drill-q{font-size:16px;line-height:2.1;flex:1;min-width:220px}
.stamp-group{display:flex;gap:6px;flex:0 0 auto}
.stamp-btn{
  padding:5px 10px;border:2px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 12px var(--sans);cursor:pointer;
}
.stamp-btn:hover{transform:translateY(-2px);color:var(--ink);box-shadow:0 2px 0 var(--line)}
.stamp-btn[data-val="ok"].is-on{background:var(--accent);color:var(--on-accent)}
.stamp-btn[data-val="fuzzy"].is-on{background:var(--primary);color:#fff}
.stamp-btn[data-val="pit"].is-on{background:var(--xa-mark);color:#fff}
.xa-night .stamp-btn[data-val="ok"].is-on{background:var(--accent-deep);color:var(--on-accent)}
.xa-night .stamp-btn[data-val="pit"].is-on{background:#C87D28;color:#12101A}

.drill-stamp-seal{
  position:absolute;right:16px;bottom:10px;pointer-events:none;
  font:800 11px/1 var(--sans);letter-spacing:.16em;padding:4px 8px;
  border:2px solid currentColor;border-radius:6px;transform:rotate(-5deg);opacity:0;
}
.drill-item[data-state="ok"] .drill-stamp-seal{color:var(--accent);opacity:.9}
.drill-item[data-state="fuzzy"] .drill-stamp-seal{color:var(--primary-ink);opacity:.92}
.drill-item[data-state="pit"] .drill-stamp-seal{color:var(--xa-mark);opacity:.96}
.drill-stamp-seal.is-slamming{animation:lab-stamp-pop 340ms var(--ease-out) both}

.stat-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:18px 20px;box-shadow:var(--shadow);
}
.stat-card h3{font:800 14px/1.3 var(--sans);margin:0 0 12px;color:var(--ink2);letter-spacing:.06em}
.stat-row{
  display:flex;justify-content:space-between;align-items:center;
  padding:7px 0;border-bottom:1px dashed var(--lab-border-soft);font-size:14px;
}
.stat-row:last-of-type{border-bottom:0}
.stat-row b{font:800 15px var(--round);font-variant-numeric:tabular-nums;transition:transform var(--dur-spring) var(--ease-bounce)}
.stat-row b.is-bump{transform:scale(1.26)}

@media (max-width:960px){
  .case-split{grid-template-columns:minmax(0,1fr)}
  .case-side{position:static}
  .scaf-meter{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:600px){
  .scaf-card{padding:18px 16px}
  .scratch-bar{gap:6px 8px;padding:8px}
  .scratch-grp{border-right:0;padding-right:0}
  .scratch-grp:last-child{margin-left:0}
  .scaf-body{padding:4px 12px 14px 16px}
}
`;

  const drills = [
    {
      id: "d1",
      q: "求 $\\int x e^{-x}\\,dx$",
      a: "令 $u=x$，$dv=e^{-x}dx \\Rightarrow v=-e^{-x}$（别漏负号！）。结果：$-xe^{-x}-e^{-x}+C = -(x+1)e^{-x}+C$。",
    },
    {
      id: "d2",
      q: "求 $\\int \\arctan x\\,dx$",
      a: "单因子补 $1$：令 $u=\\arctan x$，$dv=dx$。得 $x\\arctan x - \\int\\frac{x}{1+x^2}dx = x\\arctan x - \\frac{1}{2}\\ln(1+x^2)+C$。",
    },
    {
      id: "d3",
      q: "计算定积分 $\\int_1^e \\ln x\\,dx$",
      a: "原函数是 $x\\ln x - x$，代入上下限：$(e\\cdot 1 - e) - (1\\cdot 0 - 1) = 0 - (-1) = 1$。",
    },
    {
      id: "d4",
      q: "求 $\\int e^{2x}\\cos x\\,dx$（提示：循环型）",
      a: "两次保持取 $u=e^{2x}$，得到 $I = e^{2x}\\sin x + 2e^{2x}\\cos x - 4I$，移项 $5I = e^{2x}(\\sin x + 2\\cos x)$，除以 $5$ 加 $C$。",
    },
  ];

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 01 · 分步例题、草稿纸与自评印章</h1>
  <p class="lab-sub">防剧透三步翻看、可拖动的方格草稿纸，以及支持筛选复盘的自评印章。</p>
</section>

<div class="case-split">
  <div>
    <section class="scaf-card m-reveal" data-scaf="ex1">
      <div class="scaf-head">
        <div class="lbl">例题 4 · ★★★ 循环型（分步例题）</div>
        <div class="scaf-tools">
          <button type="button" class="lab-btn" data-scratch-toggle="sc1">✎ 拉出方格草稿纸</button>
          <button type="button" class="lab-btn is-ghost" data-scaf-reset="ex1">重置揭页</button>
        </div>
      </div>

      <div class="scaf-stem">
        <b>题干：</b>${rich("求 $\\int e^x \\sin x\\,dx$。提示：先点右上角拉出方格纸动笔，卡住了再按台阶逐层揭开。")}
      </div>

      <div class="scaf-meter" role="group" aria-label="快速按阶揭开">
        <button type="button" class="scaf-step-btn" data-step-jump="0"><span>1. 选法方向</span><span class="st-flag">未揭</span></button>
        <button type="button" class="scaf-step-btn" data-step-jump="1"><span>2. 关键转化</span><span class="st-flag">未揭</span></button>
        <button type="button" class="scaf-step-btn" data-step-jump="2"><span>3. 完整解答</span><span class="st-flag">未揭</span></button>
      </div>

      <div class="scaf-layers">
        <details class="scaf-layer" data-layer="0">
          <summary>第 1 阶 · 只要一个方向提示</summary>
          <div class="scaf-body">
            <p>${rich("$e^x$ 和 $\\sin x$ 求导都不会降次——这是典型的**循环型**。选谁当 $u$ 都可以，但**两次分部必须保持同一类选法**，否则第二次会把第一次抵消回 $0=0$。")}</p>
          </div>
        </details>

        <details class="scaf-layer" data-layer="1">
          <summary>第 2 阶 · 看看第一次分部怎么写</summary>
          <div class="scaf-body">
            <p>${rich("设原积分为 $I = \\int e^x\\sin x\\,dx$。取 $u = e^x$，$dv = \\sin x\\,dx$，则 $du = e^x dx$，$v = -\\cos x$：")}</p>
            <div class="deriv">${K("I = -e^x\\cos x + \\int e^x\\cos x\\,dx", true)}</div>
            <p>${rich("接下来对 $\\int e^x\\cos x\\,dx$ **再令 $u = e^x$** 分部一次，你会发现右边重新出现 $-I$。")}</p>
          </div>
        </details>

        <details class="scaf-layer" data-layer="2">
          <summary>第 3 阶 · 完整解方程与求导验算</summary>
          <div class="scaf-body">
            <p>${rich("第二次取 $u = e^x$，$dv = \\cos x\\,dx \\Rightarrow v = \\sin x$，得到 $\\int e^x\\cos x\\,dx = e^x\\sin x - I$。代回原式：")}</p>
            <div class="deriv">${K("I = -e^x\\cos x + e^x\\sin x - I \\;\\Longrightarrow\\; 2I = e^x(\\sin x - \\cos x)", true)}</div>
            <div class="deriv">${K("I = \\frac{e^x(\\sin x - \\cos x)}{2} + C", true)}</div>
            <div class="verify-box">${rich("**验算：** $\\frac{d}{dx}\\left[\\frac{e^x(\\sin x - \\cos x)}{2}\\right] = \\frac{e^x(\\sin x - \\cos x) + e^x(\\cos x + \\sin x)}{2} = e^x\\sin x$ ✓")}</div>
          </div>
        </details>
      </div>

      <div class="smooth-fold scratch-fold" id="sc1-fold">
        <div class="smooth-fold-in">
          <div class="scratch-wrap" id="sc1">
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
              </div>
              <div class="scratch-grp">
                <button type="button" class="tool-chip" data-scratch-tall="sc1">⇕ 加高</button>
                <button type="button" class="tool-chip" data-scratch-undo="sc1">撤销</button>
                <button type="button" class="tool-chip" data-scratch-clear="sc1">清空</button>
              </div>
            </div>
            <div class="scratch-canvas-box">
              <canvas></canvas>
              <div class="scratch-hud">
                <button type="button" class="pan-badge" data-scratch-home="sc1">⌖ 回到原点 (<span data-pan-xy>0, 0</span>)</button>
                <span data-scratch-hint>直接演算 · 按住空格或点「拖动」平移无限方格纸</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="scaf-card m-reveal">
      <div class="drill-head">
        <div>
          <div class="lbl" style="margin-bottom:4px">自测 · §7.1 四题速刷</div>
          <h2 style="margin:0;font-size:20px">自评掌握状态，按需筛选复习</h2>
        </div>
        <div class="drill-filters" data-slide-group data-slide-inset="0" role="group" aria-label="筛选自测题">
          <button type="button" class="is-on" data-filter="all">全部 (4)</button>
          <button type="button" data-filter="todo">待巩固</button>
          <button type="button" data-filter="pit">仅踩坑</button>
        </div>
      </div>

      <div class="drill-meter" aria-label="自测掌握分布">
        <div class="dm-ok" id="dm-ok" style="width:0%"></div>
        <div class="dm-fuzzy" id="dm-fuzzy" style="width:0%"></div>
        <div class="dm-pit" id="dm-pit" style="width:0%"></div>
      </div>

      <div id="drill-list">
        ${drills
          .map(
            (d, i) => `<article class="drill-item" data-drill="${d.id}" data-state="none">
          <div class="drill-row">
            <div class="drill-q"><b>${i + 1}.</b> ${rich(d.q)}</div>
            <div class="stamp-group" role="group" aria-label="自评状态">
              <button type="button" class="stamp-btn" data-val="ok">✓ 已掌握</button>
              <button type="button" class="stamp-btn" data-val="fuzzy">? 再刷</button>
              <button type="button" class="stamp-btn" data-val="pit">! 踩坑</button>
            </div>
          </div>
          <details class="scaf-layer" style="margin-top:10px;border-style:dashed">
            <summary style="min-height:40px;padding:8px 12px;font-size:13.5px">核对答案与关键坑点</summary>
            <div class="scaf-body" style="padding:4px 14px 12px 42px;font-size:14.5px">${rich(d.a)}</div>
          </details>
          <span class="drill-stamp-seal" aria-hidden="true"></span>
        </article>`
          )
          .join("")}
      </div>
    </section>
  </div>

  <aside class="case-side m-reveal">
    <div class="stat-card">
      <h3>本节自测仪表盘</h3>
      <div class="stat-row"><span>✓ 已掌握</span><b id="st-ok" style="color:var(--accent)">0 / 4</b></div>
      <div class="stat-row"><span>? 模糊待刷</span><b id="st-fuzzy" style="color:var(--primary-ink)">0</b></div>
      <div class="stat-row"><span>! 踩坑需复盘</span><b id="st-pit" style="color:var(--xa-mark)">0</b></div>
      <div class="stat-row"><span>○ 尚未作答</span><b id="st-none">4</b></div>
      <button type="button" class="lab-btn" id="reset-drills" style="width:100%;margin-top:12px">清空本页印章记录</button>
    </div>
  </aside>
</div>
`;

  const extraJs = `
(function(){
  /* ── 1. 三阶脚手架联动 ── */
  document.querySelectorAll("[data-scaf]").forEach(function(card){
    var layers=[].slice.call(card.querySelectorAll(".scaf-layer[data-layer]"));
    var btns=[].slice.call(card.querySelectorAll("[data-step-jump]"));
    function sync(){
      layers.forEach(function(d,i){
        var b=btns[i];
        if(!b)return;
        b.classList.toggle("is-done",d.open);
        b.querySelector(".st-flag").textContent=d.open?"已揭开":"未揭";
      });
    }
    layers.forEach(function(d){ d.addEventListener("toggle",sync); });
    btns.forEach(function(b){
      b.addEventListener("click",function(){
        var idx=Number(b.getAttribute("data-step-jump"));
        var target=layers[idx];
        var nextOpen=!target.open;
        if(nextOpen){
          for(var i=0;i<=idx;i++) layers[i].open=true;
        }else{
          for(var j=idx;j<layers.length;j++) layers[j].open=false;
        }
        sync();
      });
    });
    var rst=card.querySelector("[data-scaf-reset]");
    if(rst) rst.addEventListener("click",function(){
      layers.forEach(function(d){d.open=false;});
      sync();
      window.__labToast("已重置，重新思考一遍");
    });
    sync();
  });

  /* ── 2. 28px 方格手写草稿板（笔触粗细 + 荧光笔 + 整笔橡皮 + 无限拖动画布） ── */
  var PEN_COLORS={
    day:{ink:"#1D1B3A",accent:"#15776F",mark:"#B5322A",hi:"rgba(255,199,71,0.42)"},
    night:{ink:"#EDE6D6",accent:"#C4A7E7",mark:"#F6C177",hi:"rgba(246,193,119,0.34)"}
  };
  function initScratch(wrap){
    if(wrap._inited){wrap._resize();return;}
    wrap._inited=true;
    var box=wrap.querySelector(".scratch-canvas-box");
    var canvas=box.querySelector("canvas");
    var ctx=canvas.getContext("2d");
    var homeBtn=wrap.querySelector("[data-scratch-home]");
    var xyEl=wrap.querySelector("[data-pan-xy]");
    var strokes=[];
    var cur=null;
    var pen="ink";
    var penSize=2.8;
    var mode="draw"; /* draw | hi | erase | pan */
    var panX=0, panY=0;
    var panning=false, panStart=null, spaceDown=false;

    function syncGridBg(){
      var gx=((panX%112)+112)%112;
      var gy=((panY%112)+112)%112;
      var sx=((panX%28)+28)%28;
      var sy=((panY%28)+28)%28;
      box.style.backgroundPosition=gx+"px "+gy+"px,"+gx+"px "+gy+"px,"+sx+"px "+sy+"px,"+sx+"px "+sy+"px";
      var moved=Math.hypot(panX,panY)>6;
      if(homeBtn) homeBtn.classList.toggle("is-show",moved);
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
    function palette(){return document.body.classList.contains("xa-night")?PEN_COLORS.night:PEN_COLORS.day;}
    function redraw(){
      var r=box.getBoundingClientRect();
      ctx.clearRect(0,0,r.width,r.height);
      var pal=palette();
      ctx.save();
      ctx.translate(panX,panY);
      ctx.lineCap="round";ctx.lineJoin="round";
      strokes.forEach(function(s){
        if(s.pts.length<1)return;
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
      return [e.clientX-r.left-panX,e.clientY-r.top-panY];
    }
    function eraseAt(wx,wy){
      var hit=false;
      for(var i=strokes.length-1;i>=0;i--){
        var pts=strokes[i].pts;
        var rad=Math.max(12,(strokes[i].size||3)*1.6);
        for(var j=0;j<pts.length;j++){
          if(Math.hypot(pts[j][0]-wx,pts[j][1]-wy)<=rad){
            strokes.splice(i,1);
            hit=true;
            break;
          }
        }
      }
      if(hit) redraw();
    }

    canvas.addEventListener("pointerdown",function(e){
      canvas.setPointerCapture(e.pointerId);
      if(mode==="pan" || spaceDown || e.button===1){
        panning=true;
        panStart={x:e.clientX-panX,y:e.clientY-panY};
        syncCursor();
        return;
      }
      var p=worldPt(e);
      if(mode==="erase"){
        cur={erasing:true};
        eraseAt(p[0],p[1]);
        return;
      }
      cur={pen:pen,hi:mode==="hi",size:mode==="hi"?14:penSize,pts:[p]};
      strokes.push(cur);
      redraw();
    });
    canvas.addEventListener("pointermove",function(e){
      if(panning && panStart){
        panX=e.clientX-panStart.x;
        panY=e.clientY-panStart.y;
        syncGridBg();
        redraw();
        return;
      }
      if(!cur)return;
      var p=worldPt(e);
      if(cur.erasing){eraseAt(p[0],p[1]);return;}
      cur.pts.push(p);
      redraw();
    });
    function end(){cur=null;panning=false;panStart=null;syncCursor();}
    canvas.addEventListener("pointerup",end);
    canvas.addEventListener("pointercancel",end);

    function setTool(next){
      mode=next;
      wrap.querySelectorAll("[data-tool]").forEach(function(b){
        b.classList.toggle("is-on",b.getAttribute("data-tool")===mode);
      });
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
      setTimeout(resize,60);
      setTimeout(resize,380);
    });
    if(homeBtn) homeBtn.addEventListener("click",function(){
      var sx=panX, sy=panY;
      if(window.__labSpring){
        window.__labSpring({
          from:1,to:0,stiffness:320,damping:26,
          onUpdate:function(k){panX=sx*k;panY=sy*k;syncGridBg();redraw();},
          onComplete:function(){panX=0;panY=0;syncGridBg();redraw();}
        });
      }else{panX=0;panY=0;syncGridBg();redraw();}
    });
    wrap.querySelector("[data-scratch-undo]").addEventListener("click",function(){strokes.pop();redraw();});
    wrap.querySelector("[data-scratch-clear]").addEventListener("click",function(){
      strokes=[];redraw();
      wrap.classList.remove("is-sweeping");void wrap.offsetWidth;wrap.classList.add("is-sweeping");
    });
    var overCanvas=false;
    box.addEventListener("pointerenter",function(){overCanvas=true;});
    box.addEventListener("pointerleave",function(){overCanvas=false;});
    window.addEventListener("keydown",function(e){
      if(e.code==="Space" && overCanvas && wrap.closest(".is-open")){
        e.preventDefault();
        spaceDown=true;syncCursor();
      }
    });
    window.addEventListener("keyup",function(e){
      if(e.code==="Space" && spaceDown){spaceDown=false;syncCursor();}
    });
    document.addEventListener("lab:theme",redraw);
    window.addEventListener("resize",resize);
    syncGridBg();
    setTimeout(resize,60);
    setTimeout(resize,420);
  }
  document.querySelectorAll("[data-scratch-toggle]").forEach(function(btn){
    btn.addEventListener("click",function(){
      var id=btn.getAttribute("data-scratch-toggle");
      var fold=document.getElementById(id+"-fold");
      var wrap=document.getElementById(id);
      var on=fold.classList.toggle("is-open");
      btn.classList.toggle("is-accent",on);
      btn.textContent=on?"✎ 收起草稿纸":"✎ 拉出方格草稿纸";
      if(on) initScratch(wrap);
    });
  });

  /* ── 3. 自测三态印章（落墨弹簧 + 纸墨微粒 + FLIP 滑翔筛选） ── */
  var DKEY="learn.lab.drills.v1";
  var LABELS={ok:"已掌握",fuzzy:"再刷一次",pit:"踩坑标记"};
  var saved={};
  try{saved=JSON.parse(localStorage.getItem(DKEY)||"{}");}catch(e){}
  var filter="all";
  var items=[].slice.call(document.querySelectorAll("[data-drill]"));

  function save(){ try{localStorage.setItem(DKEY,JSON.stringify(saved));}catch(e){} }
  function bump(el){
    el.classList.remove("is-bump");void el.offsetWidth;el.classList.add("is-bump");
    setTimeout(function(){el.classList.remove("is-bump");},360);
  }
  function renderDrills(useFlip,slamEl){
    var apply=function(){
      var c={ok:0,fuzzy:0,pit:0,none:0};
      items.forEach(function(el){
        var id=el.getAttribute("data-drill");
        var st=saved[id]||"none";
        c[st]++;
        el.setAttribute("data-state",st);
        var seal=el.querySelector(".drill-stamp-seal");
        seal.textContent=LABELS[st]||"";
        if(slamEl===el && st!=="none"){
          seal.classList.remove("is-slamming");void seal.offsetWidth;seal.classList.add("is-slamming");
        }
        el.querySelectorAll(".stamp-btn").forEach(function(b){
          b.classList.toggle("is-on",b.getAttribute("data-val")===st);
        });
        var hide=(filter==="todo" && st==="ok") || (filter==="pit" && st!=="pit");
        el.classList.toggle("is-hidden",hide);
      });
      var total=items.length||1;
      document.getElementById("dm-ok").style.width=(c.ok/total*100)+"%";
      document.getElementById("dm-fuzzy").style.width=(c.fuzzy/total*100)+"%";
      document.getElementById("dm-pit").style.width=(c.pit/total*100)+"%";
      document.getElementById("st-ok").textContent=c.ok+" / "+items.length;
      document.getElementById("st-fuzzy").textContent=String(c.fuzzy);
      document.getElementById("st-pit").textContent=String(c.pit);
      document.getElementById("st-none").textContent=String(c.none);
      if(slamEl){
        bump(document.getElementById("st-ok"));
        bump(document.getElementById("st-pit"));
      }
    };
    if(useFlip && window.__labFlip) window.__labFlip(items,apply);
    else apply();
  }
  items.forEach(function(el){
    var id=el.getAttribute("data-drill");
    el.querySelectorAll(".stamp-btn").forEach(function(b){
      b.addEventListener("click",function(e){
        var v=b.getAttribute("data-val");
        saved[id]=(saved[id]===v)?"none":v;
        save();
        renderDrills(filter!=="all",el);
        if(saved[id]!=="none"){
          window.__labToast("已盖章："+LABELS[saved[id]]);
          if(saved[id]==="ok" && window.__labBurst){
            var r=b.getBoundingClientRect();
            window.__labBurst(r.left+r.width/2,r.top+r.height/2);
          }
        }
      });
    });
  });
  document.querySelectorAll("[data-filter]").forEach(function(b){
    b.addEventListener("click",function(){
      filter=b.getAttribute("data-filter");
      document.querySelectorAll("[data-filter]").forEach(function(x){x.classList.toggle("is-on",x===b);});
      if(window.__labSyncSlider) window.__labSyncSlider(b);
      renderDrills(true,null);
    });
  });
  document.getElementById("reset-drills").addEventListener("click",function(){
    saved={};save();renderDrills(true,null);window.__labToast("已清空本页自测印章");
  });
  renderDrills(false,null);
})();
`;

  return shell({
    title: "01 分步例题与自评印章",
    active: "case-1",
    body,
    extraCss,
    extraJs,
  });
}

/* ══════════════════════════════════════════════════════════════
   案例 2：可扩展 3 语义色族公式解剖 + LIATE 实验室 + 弹簧 Popover
   ══════════════════════════════════════════════════════════════ */
export function buildCase2() {
  const extraCss = `
/* ── 可扩展公式色彩体系：3 种数学语义色族 × 无限编号索引 ── */
:root{
  --sem-in:#15776F;        --sem-in-bg:#EBF7F4;     /* 输入/主体：深青 */
  --sem-op:#B24D1E;        --sem-op-bg:#FFF1E6;     /* 变换/算子：暖赭 */
  --sem-out:#A9343A;       --sem-out-bg:#FCEEEF;    /* 补偿/结论：朱砂 */
}
.xa-night{
  --sem-in:#B69BD9;        --sem-in-bg:#2A223E;     /* 输入/主体：紫罗兰 */
  --sem-op:#E6A964;        --sem-op-bg:#332721;     /* 变换/算子：暖琥珀 */
  --sem-out:#EB99A1;       --sem-out-bg:#35232E;    /* 补偿/结论：柔玫 */
}

.anat-box{
  position:relative;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:24px 26px;margin-bottom:26px;
}
.anat-top{
  display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:10px;
}
.anat-switch{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface-2);box-shadow:2px 2px 0 var(--line);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .anat-switch{--thumb-bg:var(--accent-deep)}
.anat-switch button{
  border:0;border-radius:8px;background:transparent;
  color:var(--ink2);font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;
  transition:color var(--dur-fast);
}
.anat-switch button.is-on{color:var(--on-accent)}

/* 语义色族图例（只有 3 个语义角色，永不随符号数量泛滥） */
.sem-legend{
  display:flex;align-items:center;gap:16px;flex-wrap:wrap;
  font:700 12.5px var(--sans);color:var(--ink2);margin:6px 0 14px;
}
.sem-key{display:inline-flex;align-items:center;gap:6px}
.sem-dot{
  width:11px;height:11px;border-radius:50%;border:1.5px solid var(--line);
  display:inline-block;
}
.sem-key[data-sem="in"] .sem-dot{background:var(--sem-in)}
.sem-key[data-sem="op"] .sem-dot{background:var(--sem-op)}
.sem-key[data-sem="out"] .sem-dot{background:var(--sem-out)}

.anat-formula{
  display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px 8px;
  padding:22px 18px;margin:0 0 18px;
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:16px;
}
.anat-op{font:800 20px/1 var(--round);color:var(--ink2);padding:0 2px}

.anat-part{
  --p-c:var(--sem-in);--p-bg:var(--sem-in-bg);
  position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:5px;
  padding:12px 16px 9px;border:2px solid var(--lab-border-soft);border-radius:13px;
  background:var(--lab-surface);color:var(--ink);cursor:pointer;
  box-shadow:2px 2px 0 var(--lab-border-soft);
  transition:transform var(--dur-spring) var(--ease-spring),
             box-shadow var(--dur-fast),border-color var(--dur-fast),
             background-color var(--dur-fast),opacity var(--dur-mid);
}
.anat-part[data-sem="in"]{--p-c:var(--sem-in);--p-bg:var(--sem-in-bg)}
.anat-part[data-sem="op"]{--p-c:var(--sem-op);--p-bg:var(--sem-op-bg)}
.anat-part[data-sem="out"]{--p-c:var(--sem-out);--p-bg:var(--sem-out-bg)}

.anat-idx{
  position:absolute;top:-9px;left:-8px;
  min-width:20px;height:20px;padding:0 5px;border-radius:999px;
  background:var(--p-c);color:#fff;border:1.5px solid var(--line);
  font:800 11px/17px var(--round);text-align:center;
  transition:transform var(--dur-spring) var(--ease-bounce);
}
.xa-night .anat-idx{color:#12101A}
.anat-part .katex{font-size:1.28em;color:var(--ink)}
.anat-part small{font:800 11.5px/1 var(--sans);color:var(--p-c);letter-spacing:.02em}
.anat-part:hover{border-color:var(--p-c);transform:translateY(-2px)}
.anat-stage.has-focus .anat-part:not(.is-on){opacity:.62}
.anat-part.is-on{
  opacity:1;background:var(--p-bg);border-color:var(--p-c);
  box-shadow:3px 4px 0 var(--p-c);transform:translate(-1px,-3px) scale(1.03);
}
.anat-part.is-on .anat-idx{transform:scale(1.16)}

/* 解释卡片网格：自动适配 4 项 / 6 项 / N 项 */
.anat-grid{
  display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;
}
.anat-note{
  --p-c:var(--sem-in);--p-bg:var(--sem-in-bg);
  position:relative;
  border:2px solid var(--lab-border-soft);border-radius:14px;padding:14px 16px;
  background:var(--lab-surface-2);cursor:pointer;
  transition:border-color var(--dur-fast),transform var(--dur-spring) var(--ease-spring),
             box-shadow var(--dur-fast),background-color var(--dur-fast),opacity var(--dur-mid);
}
.anat-note[data-sem="in"]{--p-c:var(--sem-in);--p-bg:var(--sem-in-bg)}
.anat-note[data-sem="op"]{--p-c:var(--sem-op);--p-bg:var(--sem-op-bg)}
.anat-note[data-sem="out"]{--p-c:var(--sem-out);--p-bg:var(--sem-out-bg)}
.anat-note-hd{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.anat-note-no{
  width:21px;height:21px;border-radius:999px;flex:0 0 auto;
  background:var(--p-c);color:#fff;border:1.5px solid var(--line);
  display:grid;place-items:center;font:800 11px/1 var(--round);
}
.xa-night .anat-note-no{color:#12101A}
.anat-note-hd b{font:800 14px/1.35 var(--round);color:var(--ink)}
.anat-note-role{
  margin-left:auto;font:800 11px/1 var(--sans);color:var(--p-c);
  padding:3px 7px;border-radius:999px;background:var(--p-bg);
}
.anat-note p{margin:0;font-size:13.5px;line-height:1.75;color:var(--ink2)}
.anat-note .ex-map{
  margin-top:8px;padding-top:8px;border-top:1px dashed var(--lab-border-soft);
  font:700 13px/1.6 var(--sans);color:var(--p-c);
}
.anat-note:hover{border-color:var(--p-c);transform:translateY(-2px)}
.anat-stage.has-focus .anat-note:not(.is-on){opacity:.66}
.anat-note.is-on{
  opacity:1;border-color:var(--p-c);background:var(--lab-surface);
  box-shadow:3px 4px 0 var(--p-c);transform:translateY(-3px);
}
.anat-note.is-on .anat-note-no{transform:scale(1.12)}

/* ── LIATE 试错实验室（连体滑动胶囊轨道，按钮纹丝不动零跳动） ── */
.liate-tabs{
  display:inline-flex;flex-wrap:wrap;gap:4px;padding:4px;margin:12px 0 18px;
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  box-shadow:2px 2px 0 var(--line);
  --thumb-bg:var(--accent);--thumb-r:10px;--thumb-border:0px solid transparent;--thumb-shadow:none;
}
.xa-night .liate-tabs{--thumb-bg:var(--accent-deep)}
.liate-tab{
  padding:8px 14px;border:0;border-radius:10px;
  background:transparent;color:var(--ink);font:700 14px var(--sans);
  cursor:pointer;box-shadow:none;
  transition:color var(--dur-fast),background-color var(--dur-fast);
}
.liate-tab:hover:not(.is-on){background:var(--lab-surface);color:var(--ink)}
.liate-tab:active{transform:none!important}
.liate-tab.is-on{color:var(--on-accent)}
.liate-tab.is-on .katex{color:var(--on-accent)}

.liate-stage{
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:18px;align-items:stretch;
}
.liate-pick{
  background:var(--lab-surface-2);border:2px dashed var(--line);border-radius:16px;
  padding:18px 20px;display:flex;flex-direction:column;gap:12px;justify-content:center;
}
.liate-choices{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.choice-btn{
  padding:14px 12px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface);color:var(--ink);cursor:pointer;
  box-shadow:3px 3px 0 var(--line);text-align:center;
}
.choice-btn:hover{background:var(--primary-bg);transform:translate(-1px,-2px);box-shadow:4px 5px 0 var(--line)}
.choice-btn.is-win{background:var(--accent);color:var(--on-accent);transform:translate(-1px,-2px) scale(1.02)}
.xa-night .choice-btn.is-win{background:var(--accent-deep)}
.choice-btn.is-win .katex,.choice-btn.is-win small{color:var(--on-accent)}
.choice-btn.is-bad{background:var(--primary-bg);border-color:var(--xa-mark)}
.choice-btn .katex{font-size:1.25em}
.choice-btn small{display:block;margin-top:6px;font:800 12px var(--sans);color:var(--ink2)}

.liate-result{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:18px 20px;display:flex;flex-direction:column;gap:10px;justify-content:center;
}
.liate-result-in{animation:lab-pop-in 320ms var(--ease-spring) both}
.liate-verdict{font:800 16px/1.4 var(--round);color:var(--accent)}
.liate-verdict.is-bad{color:var(--xa-mark)}
.liate-math{
  padding:12px 16px;border-radius:12px;background:var(--lab-surface-2);
  border:1.5px solid var(--lab-border-soft);overflow-x:auto;
}
.liate-math.is-bad{border-color:var(--xa-mark);background:var(--primary-bg)}

/* ── 原地 Popover 速查（苹果弹簧从词角展开） ── */
.peek-btn{
  display:inline;padding:1px 5px;border:0;border-bottom:2px dashed var(--accent);
  background:transparent;color:var(--accent);font:inherit;font-weight:800;
  cursor:pointer;border-radius:5px 5px 0 0;
  transition:background var(--dur-fast),transform var(--dur-fast);
}
.peek-btn:hover,.peek-btn:focus-visible{background:var(--primary-bg)}
.peek-btn[data-anchor="a1"]{anchor-name:--peek-a1}
.peek-btn[data-anchor="a2"]{anchor-name:--peek-a2}
.peek-btn[data-anchor="a3"]{anchor-name:--peek-a3}

[popover].peek-card{
  margin:0;padding:16px 18px;width:min(360px,90vw);
  background:var(--lab-surface);color:var(--ink);
  border:2px solid var(--line);border-radius:16px;
  box-shadow:5px 5px 0 var(--line);
  transform-origin:top left;
  opacity:0;transform:translateY(-8px) scale(.92);
}
[popover].peek-card:popover-open{opacity:1;transform:translateY(0) scale(1)}
@starting-style{
  [popover].peek-card:popover-open{opacity:0;transform:translateY(-10px) scale(.88)}
}
@media (prefers-reduced-motion:no-preference){
  [popover].peek-card{
    transition:opacity 200ms var(--ease-out),
               transform var(--dur-spring) var(--ease-spring),
               display var(--dur-spring),
               overlay var(--dur-spring);
    transition-behavior:allow-discrete;
  }
}
@supports (position-area:block-end){
  #pop-prod{position-anchor:--peek-a1;inset:auto;position-area:block-end span-inline-end;position-try-fallbacks:flip-block,flip-inline;margin-top:8px}
  #pop-sub{position-anchor:--peek-a2;inset:auto;position-area:block-end span-inline-end;position-try-fallbacks:flip-block,flip-inline;margin-top:8px}
  #pop-eq1{position-anchor:--peek-a3;inset:auto;position-area:block-end span-inline-end;position-try-fallbacks:flip-block,flip-inline;margin-top:8px}
}
@supports not (position-area:block-end){
  [popover].peek-card{inset:0;margin:auto;height:fit-content}
}
.peek-card .lbl{margin-bottom:6px}
.peek-card h4{font:800 16px/1.4 var(--round);margin:0 0 8px}
.peek-card p{margin:8px 0 0;font-size:13.5px;line-height:1.75;color:var(--ink2)}
.peek-card .pk-fx{
  padding:10px 12px;border-radius:10px;background:var(--lab-surface-2);
  border:1.5px solid var(--lab-border-soft);text-align:center;overflow-x:auto;
}

@media (max-width:920px){
  .liate-stage{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:680px){
  .anat-box{padding:18px 16px}
  .liate-pick,.liate-result{padding:14px}
  .liate-math{padding:10px 10px}
  .liate-math .katex-display{font-size:.86em;margin:.25em 0}
  [popover].peek-card{
    position-anchor:none!important;
    position-area:normal!important;
    inset:0!important;margin:auto!important;
    width:min(358px,calc(100vw - 24px));height:fit-content;
    transform-origin:center;
  }
  [popover].peek-card::backdrop{background:rgba(29,27,58,.24)}
}
`;

  const anatomySets = [
    {
      id: "ibp",
      name: "4 部件 · 7.1 分部积分",
      heading: "分部积分到底交换了什么？",
      sub: `以 ${K("\\int x\\sin x\\,dx")} 为例，公式项只按「输入 / 变换 / 结果」三类数学语义着色，靠编号 ①–④ 精准对应：`,
      tokens: [
        { type: "op", html: K("\\int") },
        { type: "part", id: "p1", idx: 1, sem: "in", roleLabel: "输入", html: K("u"), tag: "会被求导", title: `因子 ${K("u")}（交给求导）`, desc: "挑「求导后变简单」的因子：多项式降次、对数变分式、反三角变有理式。", ex: `本例：${K("u = x \\to du = dx")}` },
        { type: "part", id: "p2", idx: 2, sem: "op", roleLabel: "变换", html: K("dv"), tag: "会被积分", title: `因子 ${K("dv")}（交给积分）`, desc: "前提只有一条：你必须能一眼积出原函数。积不出来，立刻重选。", ex: `本例：${K("dv = \\sin x\\,dx \\to v = -\\cos x")}` },
        { type: "op", html: "=" },
        { type: "part", id: "p3", idx: 3, sem: "out", roleLabel: "结果", html: K("uv"), tag: "边界补偿", title: `边界补偿项 ${K("uv")}`, desc: "交换求导与积分不是免费的，它是乘积法则移项留下的补偿。定积分别忘代上下限！", ex: `本例：${K("uv = -x\\cos x")}` },
        { type: "op", html: "−" },
        { type: "part", id: "p4", idx: 4, sem: "out", roleLabel: "结果", html: K("\\int v\\,du"), tag: "换出新积分", title: `新积分 ${K("\\int v\\,du")}`, desc: "唯一成功判据：必须比原积分更简单。变丑说明选反了，立刻掉头。", ex: `本例：${K("-\\int(-\\cos x)dx = +\\sin x + C")}` },
      ],
    },
    {
      id: "ode",
      name: "6 部件 · 9.5 积分因子法",
      heading: "6 个符号时，3 语义色族 + 编号依然游刃有余",
      sub: `一阶线性微分方程 ${K("y' + P(x)y = Q(x)")} 乘上积分因子 ${K("I(x) = e^{\\int P\\,dx}")} 后，即使拆成 6 块也绝不缺色、绝不花哨：`,
      tokens: [
        { type: "part", id: "o1", idx: 1, sem: "op", roleLabel: "变换", html: K("I(x)"), tag: "积分因子", title: `积分因子 ${K("I(x)=e^{\\int P\\,dx}")}`, desc: "特意造出来的乘子，专门把左边凑成乘积法则的展开式；求它时不加 +C。", ex: `性质：${K("I'(x) = I(x)P(x)")}` },
        { type: "part", id: "o2", idx: 2, sem: "in", roleLabel: "输入", html: K("y'"), tag: "一阶导数", title: `未知函数导数 ${K("y'")}`, desc: "标准化前提：先除以首项系数，确保 y' 前系数严格为 1。", ex: `错坑：漏除导致 P(x) 全错` },
        { type: "op", html: "+" },
        { type: "part", id: "o3", idx: 3, sem: "op", roleLabel: "变换", html: K("I(x)P(x)"), tag: "刚好等于 I'", title: `系数项 ${K("I(x)P(x)")}`, desc: "因为选对了积分因子，这一整坨恰好等于 I'(x)，所以左边严丝合缝合体。", ex: `关键等式：${K("I\\cdot P = I'")}` },
        { type: "part", id: "o4", idx: 4, sem: "in", roleLabel: "输入", html: K("y"), tag: "未知函数", title: `原未知函数 ${K("y(x)")}`, desc: "与 y' 搭档，在乘上 I(x) 后一起被收进乘积求导的括号里。", ex: `目标：把 y 从方程里解出来` },
        { type: "op", html: "=" },
        { type: "part", id: "o5", idx: 5, sem: "out", roleLabel: "结果", html: K("\\big(I(x)y\\big)'"), tag: "左边合体", title: `左端合体 ${K("(Iy)'")}`, desc: "整个 9.5 的灵魂一步：两项合并成一个导数，下一步直接两边积分！", ex: `逆用：${K("(Iy)' = I y' + I' y")}` },
        { type: "op", html: "=" },
        { type: "part", id: "o6", idx: 6, sem: "out", roleLabel: "结果", html: K("I(x)Q(x)"), tag: "右端同乘", title: `右端驱动项 ${K("I(x)Q(x)")}`, desc: "等号右边也必须同乘 I(x)，两边积分后最后除以 I(x) 得通解（别漏 +C/I）。", ex: `通解：${K("y = \\frac{1}{I}\\left(\\int IQ\\,dx + C\\right)")}` },
      ],
    },
  ];

  const liateData = [
    {
      labelHtml: K("\\int x\\sin x\\,dx"),
      integralHtml: K("\\int x\\cdot \\sin x\\,dx", true),
      opts: [
        {
          html: K("x"),
          tag: "A · 代数",
          ok: true,
          verdict: "✓ 选对了！x 求导变成 1，麻烦直接消失",
          mathHtml: K("\\begin{aligned}u=x,\\;dv&=\\sin x\\,dx\\\\\\Rightarrow\\; &-x\\cos x + \\int \\cos x\\,dx\\end{aligned}", true),
          explain: rich("新积分只剩基本积分，一步收工：$-x\\cos x + \\sin x + C$。"),
        },
        {
          html: K("\\sin x"),
          tag: "T · 三角",
          ok: false,
          verdict: "✘ 越积越惨！多项式升次成 x²/2",
          mathHtml: K("\\begin{aligned}u=\\sin x,\\;dv&=x\\,dx\\\\\\Rightarrow\\; \\tfrac{x^2}{2}\\sin x &- \\int \\tfrac{x^2}{2}\\cos x\\,dx\\end{aligned}", true),
          explain: rich("原来是一次 $x$，换完变成二次 $x^2$——明显比原题更难，立刻掉头重选！"),
        },
      ],
    },
    {
      labelHtml: K("\\int \\ln x\\,dx"),
      integralHtml: K("\\int (\\ln x)\\cdot 1\\,dx", true),
      opts: [
        {
          html: K("\\ln x"),
          tag: "L · 对数",
          ok: true,
          verdict: "✓ 经典神技！对数求导变 1/x，和 x 完美抵消",
          mathHtml: K("\\begin{aligned}u=\\ln x,\\;dv&=1\\,dx\\\\\\Rightarrow\\; x\\ln x - \\int 1\\,dx &= x\\ln x - x + C\\end{aligned}", true),
          explain: rich("孤零零一个对数或反三角时，补一个 $\\times 1$ 当 $dv$。"),
        },
        {
          html: K("1"),
          tag: "常数",
          ok: false,
          verdict: "✘ 根本积不出 v = ∫ ln x dx",
          mathHtml: K("dv = \\ln x\\,dx \\;\\Rightarrow\\; v = \\text{原题本身}", true),
          explain: rich("选 $dv$ 的铁律是「你能先积出来」。把原题本身塞进 $dv$ 会原地死循环。"),
        },
      ],
    },
    {
      labelHtml: K("\\int x^2 e^x\\,dx"),
      integralHtml: K("\\int x^2\\cdot e^x\\,dx", true),
      opts: [
        {
          html: K("x^2"),
          tag: "A · 二次多项式",
          ok: true,
          verdict: "✓ 正确！降次两次就能把 x² 清零",
          mathHtml: K("\\begin{aligned}&x^2 e^x - 2\\int x e^x\\,dx\\\\=&\\;(x^2-2x+2)e^x + C\\end{aligned}", true),
          explain: rich("$n$ 次多项式配 $e^x$，始终选多项式当 $u$，分部 $n$ 次结束。"),
        },
        {
          html: K("e^x"),
          tag: "E · 指数",
          ok: false,
          verdict: "✘ 次数从 x² 暴涨到 x³",
          mathHtml: K("\\frac{x^3}{3}e^x - \\int \\frac{x^3}{3}e^x\\,dx", true),
          explain: rich("$e^x$ 求导不变，而 $x^2$ 积分升次成 $x^3/3$，越算越远。"),
        },
      ],
    },
    {
      labelHtml: K("\\int e^x\\sin x\\,dx"),
      integralHtml: K("\\int e^x\\cdot\\sin x\\,dx", true),
      opts: [
        {
          html: K("e^x"),
          tag: "E · 指数",
          ok: true,
          verdict: "✓ 可以！循环型两次保持选 eˣ 当 u 即可",
          mathHtml: K("\\begin{aligned}I &= -e^x\\cos x + e^x\\sin x - I\\\\I &= \\frac{e^x(\\sin x - \\cos x)}{2}+C\\end{aligned}", true),
          explain: rich("循环型其实选谁都行，真正要命的是第二次中途换边。"),
        },
        {
          html: K("\\sin x"),
          tag: "T · 三角",
          ok: true,
          verdict: "✓ 同样可行！第二次继续选 cos x 当 u",
          mathHtml: K("\\begin{aligned}I &= e^x\\sin x - e^x\\cos x - I\\\\I &= \\frac{e^x(\\sin x - \\cos x)}{2}+C\\end{aligned}", true),
          explain: rich("LIATE 在循环型里不是铁律，两条路殊途同归，只要两次一致。"),
        },
      ],
    },
  ];

  const liateTabsHtml = liateData
    .map((d, i) => `<button type="button" class="liate-tab${i === 0 ? " is-on" : ""}" data-idx="${i}">${d.labelHtml}</button>`)
    .join("");

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 02 · 交互式公式解剖、LIATE 实验室与原地速查</h1>
  <p class="lab-sub">用「输入 / 变换 / 结果」三类数学语义色与编号对应公式结构，无论 4 部件还是 6 部件长公式都清晰克制；搭配选 u 试错实验与行内定理浮窗。</p>
</section>

<section class="anat-box m-reveal">
  <div class="anat-top">
    <div>
      <div class="lbl" style="margin-bottom:4px">模块 A · 公式语义解剖</div>
      <h2 id="anat-h2" style="margin:0">分部积分到底交换了什么？</h2>
    </div>
    <div class="anat-switch" id="anat-switch" data-slide-group role="group" aria-label="切换公式样本">
      <button type="button" class="is-on" data-set="0">4 部件 · 7.1 分部</button>
      <button type="button" data-set="1">6 部件 · 9.5 积分因子</button>
    </div>
  </div>
  <p class="sub" id="anat-sub"></p>

  <div class="sem-legend" aria-label="数学语义色族图例">
    <span class="sem-key" data-sem="in"><i class="sem-dot"></i>输入 / 主体因子（深青）</span>
    <span class="sem-key" data-sem="op"><i class="sem-dot"></i>变换 / 算子项（暖赭）</span>
    <span class="sem-key" data-sem="out"><i class="sem-dot"></i>补偿 / 结果项（朱砂）</span>
    <span style="margin-left:auto;opacity:.78">编号 ①–N 无限扩展 · 聚焦时其余项自动退让</span>
  </div>

  <div class="anat-stage has-focus" id="anat-stage">
    <div class="anat-formula" id="anat-formula" role="group" aria-label="公式部件"></div>
    <div class="anat-grid" id="anat-notes"></div>
  </div>
</section>

<section class="anat-box m-reveal">
  <div class="lbl">模块 B · LIATE 选 u 试错实验</div>
  <h2 style="margin-bottom:6px">选错 ${K("u")} 会怎样？故意点错一次试试看</h2>
  <p class="sub">切一道题，然后点「我选它当 ${K("u")}」，即时看到换出的新积分是否变简单：</p>

  <div class="liate-tabs" id="liate-tabs" data-slide-group>${liateTabsHtml}</div>

  <div class="liate-stage">
    <div class="liate-pick">
      <div style="font:800 13px var(--sans);color:var(--ink2)">当前被积函数</div>
      <div id="liate-integral" style="font-size:1.25em;padding:6px 0"></div>
      <div style="font:800 13px var(--sans);color:var(--ink)">你会选哪一半当 ${K("u")}（拿去求导）？</div>
      <div class="liate-choices" id="liate-choices"></div>
    </div>

    <div class="liate-result" id="liate-result">
      <div class="liate-verdict">先点选一个因子试试看</div>
      <p style="margin:0;font-size:14.5px;color:var(--ink2);line-height:1.85">
        不需要死记 LIATE 字母表。试着故意选错一次，看看换出来的新积分有多崩溃，直觉立刻就长出来了。
      </p>
    </div>
  </div>
</section>

<section class="anat-box m-reveal">
  <div class="lbl">模块 C · 行内定理原地速查</div>
  <h2 style="margin-bottom:8px">点击虚线术语，原地弹性弹出纸卡，不用离开当前行</h2>
  <p style="font-size:16px;line-height:2.1;margin:0">
    求导有两条核心法则：链式法则对应我们上一章学的
    <button type="button" class="peek-btn" data-anchor="a2" popovertarget="pop-sub">换元法则（§5.5）</button>，
    专门处理「复合函数」；而
    <button type="button" class="peek-btn" data-anchor="a1" popovertarget="pop-prod">乘积法则</button>
    两边积分再移项，就直接得到了分部积分的
    <button type="button" class="peek-btn" data-anchor="a3" popovertarget="pop-eq1">核心公式 式 (1)</button>。
    点击任意带虚线的词，会在就近位置以弹簧曲线弹出纸卡；按 <b>Esc</b> 或点击空白处优雅收回。
  </p>

  <div id="pop-prod" popover="auto" class="peek-card">
    <div class="lbl">前置回忆 · 导数</div>
    <h4>乘积法则（Product Rule）</h4>
    <div class="pk-fx">${K("(fg)' = f'g + fg'", true)}</div>
    <p>两边同时积分得 ${K("fg = \\int f'g\\,dx + \\int fg'\\,dx")}，把其中一项移到等号对面就是分部积分。</p>
  </div>

  <div id="pop-sub" popover="auto" class="peek-card">
    <div class="lbl">前置节 · MATH105 §5.5</div>
    <h4>换元法则（Substitution Rule）</h4>
    <div class="pk-fx">${K("\\int f(g(x))g'(x)\\,dx = \\int f(u)\\,du", true)}</div>
    <p>用来拆「复合结构」。定积分换元务必同时换上下限，换完就不再回代 ${K("x")}。</p>
  </div>

  <div id="pop-eq1" popover="auto" class="peek-card">
    <div class="lbl">本节式 (1) · 随时对照</div>
    <h4>分部积分标准式</h4>
    <div class="pk-fx">${K("\\int u\\,dv = uv - \\int v\\,du", true)}</div>
    <p>定积分版本：${K("\\int_a^b u\\,dv = \\big[uv\\big]_a^b - \\int_a^b v\\,du")}，记得给边界项代上下限。</p>
  </div>
</section>
`;

  const extraJs = `
(function(){
  /* ── 1. 可扩展语义色族公式解剖（支持 4 部件 / 6 部件切换） ── */
  var SETS=${JSON.stringify(anatomySets)};
  var h2El=document.getElementById("anat-h2");
  var subEl=document.getElementById("anat-sub");
  var fxEl=document.getElementById("anat-formula");
  var notesEl=document.getElementById("anat-notes");
  var swEl=document.getElementById("anat-switch");

  function focusId(id){
    fxEl.querySelectorAll(".anat-part").forEach(function(p){p.classList.toggle("is-on",p.getAttribute("data-pid")===id);});
    notesEl.querySelectorAll(".anat-note").forEach(function(n){n.classList.toggle("is-on",n.getAttribute("data-pid")===id);});
  }

  function renderSet(idx){
    var s=SETS[idx];
    h2El.textContent=s.heading;
    subEl.innerHTML=s.sub;
    var parts=s.tokens.filter(function(t){return t.type==="part";});
    var firstId=parts[0].id;
    fxEl.innerHTML=s.tokens.map(function(t){
      if(t.type==="op") return '<span class="anat-op">'+t.html+'</span>';
      return '<button type="button" class="anat-part" data-pid="'+t.id+'" data-sem="'+t.sem+'">'+
        '<span class="anat-idx">'+t.idx+'</span>'+t.html+'<small>'+t.tag+'</small></button>';
    }).join("");
    notesEl.innerHTML=parts.map(function(p){
      return '<article class="anat-note" data-pid="'+p.id+'" data-sem="'+p.sem+'">'+
        '<div class="anat-note-hd"><span class="anat-note-no">'+p.idx+'</span><b>'+p.title+'</b><span class="anat-note-role">'+p.roleLabel+'</span></div>'+
        '<p>'+p.desc+'</p><div class="ex-map">'+p.ex+'</div></article>';
    }).join("");
    focusId(firstId);
  }

  fxEl.addEventListener("click",function(e){
    var p=e.target.closest&&e.target.closest(".anat-part");
    if(p) focusId(p.getAttribute("data-pid"));
  });
  fxEl.addEventListener("mouseover",function(e){
    var p=e.target.closest&&e.target.closest(".anat-part");
    if(p) focusId(p.getAttribute("data-pid"));
  });
  notesEl.addEventListener("click",function(e){
    var n=e.target.closest&&e.target.closest(".anat-note");
    if(n) focusId(n.getAttribute("data-pid"));
  });
  notesEl.addEventListener("mouseover",function(e){
    var n=e.target.closest&&e.target.closest(".anat-note");
    if(n) focusId(n.getAttribute("data-pid"));
  });
  swEl.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-set]");
    if(!b) return;
    swEl.querySelectorAll("[data-set]").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(swEl);
    renderSet(Number(b.getAttribute("data-set")));
  });
  renderSet(0);

  /* ── 2. LIATE 试错实验台（构建期直出按钮，滑块零覆盖零跳动） ── */
  var DATA=${JSON.stringify(liateData)};
  var tabsEl=document.getElementById("liate-tabs");
  var intEl=document.getElementById("liate-integral");
  var chEl=document.getElementById("liate-choices");
  var resEl=document.getElementById("liate-result");

  function renderProblem(idx){
    var item=DATA[idx];
    tabsEl.querySelectorAll(".liate-tab").forEach(function(b,i){b.classList.toggle("is-on",i===idx);});
    if(window.__labSyncSlider) window.__labSyncSlider(tabsEl);
    intEl.innerHTML='<div class="liate-result-in">'+item.integralHtml+'</div>';
    chEl.innerHTML=item.opts.map(function(o,oi){
      return '<button type="button" class="choice-btn" data-opt="'+oi+'">'+o.html+'<small>'+o.tag+'</small></button>';
    }).join("");
    resEl.innerHTML='<div class="liate-result-in"><div class="liate-verdict">点选一个因子试试看</div><p style="margin:0;font-size:14.5px;color:var(--ink2);line-height:1.85">选对看优雅收尾，选错也能亲眼看到为什么「越算越远」。</p></div>';
    chEl.querySelectorAll("[data-opt]").forEach(function(b){
      b.addEventListener("click",function(){
        var oi=Number(b.getAttribute("data-opt"));
        var opt=item.opts[oi];
        chEl.querySelectorAll(".choice-btn").forEach(function(x){x.classList.remove("is-win","is-bad");});
        b.classList.add(opt.ok?"is-win":"is-bad");
        resEl.innerHTML='<div class="liate-result-in">'+
          '<div class="liate-verdict'+(opt.ok?'':' is-bad')+'">'+opt.verdict+'</div>'+
          '<div class="liate-math'+(opt.ok?'':' is-bad')+'">'+opt.mathHtml+'</div>'+
          '<p style="margin:0;font-size:14.5px;line-height:1.8;color:var(--ink2)">'+opt.explain+'</p></div>';
        if(opt.ok){
          if(window.__labBurst){
            var r=b.getBoundingClientRect();
            window.__labBurst(r.left+r.width/2,r.top+r.height/2);
          }
        }else{
          resEl.classList.remove("is-shaking");void resEl.offsetWidth;resEl.classList.add("is-shaking");
          b.classList.remove("is-shaking");void b.offsetWidth;b.classList.add("is-shaking");
        }
      });
    });
  }
  tabsEl.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-idx]");
    if(b) renderProblem(Number(b.getAttribute("data-idx")));
  });
  renderProblem(0);
})();
`;

  return shell({
    title: "02 交互式公式解剖与原地速查",
    active: "case-2",
    body,
    extraCss,
    extraJs,
  });
}
