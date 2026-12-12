import { IC, K, rich, shell } from "./shared.mjs";

/* ══════════════════════════════════════════════════════════════
   案例 11：Baseline 极简基线 × 可插拔组件插件体系（DeepSeek Harness 思路）
   + 诚实规划学案生产管线（当下本地 Agent vs 远期 V3 云端解析）
   ══════════════════════════════════════════════════════════════ */
export function buildCase11Harness() {
  const extraCss = `
.h-grid{
  display:grid;grid-template-columns:minmax(0,390px) minmax(0,1fr);gap:22px;align-items:start;
}
.h-panel{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px;display:flex;flex-direction:column;gap:14px;
}
.h-preset-bar{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.h-preset-btn{
  padding:8px 10px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface-2);color:var(--ink);font:800 12px/1.3 var(--sans);
  cursor:pointer;text-align:center;transition:all var(--dur-fast);
}
.h-preset-btn:hover{background:var(--primary-bg)}
.h-preset-btn.is-on{background:var(--accent);color:var(--on-accent);box-shadow:2px 2px 0 var(--line)}
.xa-night .h-preset-btn.is-on{background:var(--accent-deep)}

.h-base-card{
  padding:12px 14px;border:2px solid var(--line);border-radius:13px;
  background:var(--lab-surface-3);display:flex;flex-direction:column;gap:5px;
}
.h-base-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}
.h-base-hd b{font:800 13.5px var(--round);color:var(--ink)}
.h-lock{
  font:800 10.5px ui-monospace,monospace;padding:2px 7px;border-radius:999px;
  background:var(--lab-surface);border:1.5px solid var(--line);color:var(--ink2);
}
.h-base-card p{margin:0;font-size:12.5px;line-height:1.65;color:var(--ink2)}

.h-pl-search{
  width:100%;padding:7px 10px;border:1.5px solid var(--line);border-radius:10px;
  background:var(--bg);color:var(--ink);font:700 12.5px var(--sans);margin-bottom:8px;
}
.h-pl-list{
  display:flex;flex-direction:column;gap:8px;
  max-height:390px;overflow-y:auto;scrollbar-width:thin;padding:2px 6px 8px 2px;
}
.h-pl-item{
  display:flex;align-items:flex-start;justify-content:space-between;gap:10px;
  padding:10px 12px;border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface-2);cursor:pointer;
  transition:background var(--dur-fast),transform var(--dur-fast),border-color var(--dur-fast);
}
.h-pl-item:hover{background:var(--primary-bg)}
.h-pl-item.is-on{background:var(--lab-surface);border-color:var(--accent);box-shadow:2px 2px 0 var(--line)}
.h-pl-meta{display:flex;flex-direction:column;gap:2px;min-width:0}
.h-pl-meta b{font:800 13px var(--round);color:var(--ink)}
.h-pl-meta code{font:700 10.5px ui-monospace,monospace;color:var(--accent)}
.h-pl-meta small{font-size:12px;line-height:1.5;color:var(--ink2)}

/* 开关拨片 */
.h-toggle{
  position:relative;flex:0 0 auto;width:38px;height:22px;border-radius:999px;
  border:2px solid var(--line);background:var(--lab-surface-3);margin-top:2px;
  transition:background 200ms;
}
.h-toggle::after{
  content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;
  background:var(--lab-surface);border:1.5px solid var(--line);
  transition:transform 220ms var(--ease-fold);
}
.h-pl-item.is-on .h-toggle{background:var(--accent)}
.xa-night .h-pl-item.is-on .h-toggle{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.h-pl-item.is-on .h-toggle::after{transform:translateX(16px);background:var(--on-accent)}

/* ── 右侧 Live Harness 实时学案沙盒 ── */
.h-stage{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px 22px;display:flex;flex-direction:column;gap:16px;
}
.h-stage-top{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding-bottom:12px;border-bottom:2px dashed var(--lab-border-soft);
}
.h-status-pill{
  font:800 12px var(--sans);padding:5px 11px;border-radius:999px;
  border:2px solid var(--line);background:var(--primary-bg);color:var(--primary-ink);
}
.h-sample-seg{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:10px;
  background:var(--lab-surface-2);--thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .h-sample-seg{--thumb-bg:var(--accent-deep)}
.h-sample-seg button{border:0;border-radius:7px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:5px 10px;cursor:pointer}
.h-sample-seg button.is-on{color:var(--on-accent)}

/* Baseline 纯净核心学案区块 */
.base-lesson{
  border:2px solid var(--line);border-radius:16px;background:var(--bg);
  padding:18px 20px;
}
.base-lesson h2{margin:4px 0 8px;font:800 22px/1.25 var(--round);color:var(--ink)}
.base-lesson p{margin:0 0 12px;font-size:14.5px;line-height:1.85;color:var(--ink2)}
.base-lesson .fx{overflow-x:auto;max-width:100%;padding:10px 12px;margin:0}
.base-lesson .fx .katex-display{margin:0}
@media (max-width:520px){.base-lesson .fx .katex,.pl-box .fx .katex{font-size:.86em}}

/* 动态挂载的插件区块 */
.pl-mount{display:flex;flex-direction:column;gap:14px}
.pl-box{
  border:2px solid var(--line);border-radius:15px;background:var(--lab-surface-2);
  padding:15px 17px;animation:lab-pop-in 260ms var(--ease-spring) both;
}
.pl-box-hd{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  margin-bottom:8px;
}
.pl-box-hd h3{margin:0;font:800 15.5px var(--round);color:var(--ink)}
.pl-id-tag{
  font:800 10.5px ui-monospace,monospace;padding:2px 7px;border-radius:6px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface);color:var(--accent);
}
.pl-empty{
  padding:18px;border:2px dashed var(--lab-border-soft);border-radius:14px;
  text-align:center;color:var(--ink2);font-size:13.5px;line-height:1.75;
}

/* 插件内小组件样式 */
.sem-parts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-top:8px}
.sem-p{
  padding:9px 10px;border:2px solid var(--line);border-radius:11px;background:var(--lab-surface);
  cursor:pointer;transition:transform var(--dur-fast),opacity var(--dur-fast);
}
.sem-p[data-role="in"]{border-bottom:4px solid #15776F}
.sem-p[data-role="op"]{border-bottom:4px solid #D97706}
.sem-p[data-role="out"]{border-bottom:4px solid #6D55B8}
.sem-p.is-dim{opacity:.42}
.sem-p.is-hi{transform:translateY(-2px);box-shadow:2px 3px 0 var(--line)}
.sem-p b{display:block;font:800 13px var(--round);color:var(--ink);margin-bottom:3px}
.sem-p small{font-size:12px;line-height:1.5;color:var(--ink2)}

.pl-cv-box{
  border:2px solid var(--line);border-radius:12px;overflow:hidden;height:190px;
  background-color:var(--lab-surface);
  background-image:
    repeating-linear-gradient(to right,var(--xa-grid) 0 1px,transparent 1px 24px),
    repeating-linear-gradient(to bottom,var(--xa-grid) 0 1px,transparent 1px 24px);
}
.pl-cv-box canvas{width:100%;height:100%;display:block;touch-action:none}
.pl-cv-box.is-draw canvas{cursor:crosshair}

.pv-det{border:1.5px solid var(--line);border-radius:10px;background:var(--lab-surface);padding:8px 12px;margin-top:7px}
.pv-det summary{cursor:pointer;font:800 13px var(--sans);color:var(--accent)}
.pv-det p{margin:6px 0 0;font-size:13.5px;line-height:1.7;color:var(--ink2)}

.pv-cloze{display:inline-block;padding:0 6px;border-radius:6px;font-weight:800;background:var(--primary-bg);color:var(--primary-ink);cursor:pointer;transition:all 180ms}
.is-red-on .pv-cloze:not(.is-peeled){background:#B5322A;color:transparent;user-select:none}
.xa-night .is-red-on .pv-cloze:not(.is-peeled){background:#C9705C;color:transparent}

/* ── 底部诚实架构分层：当下本地 Agent vs 远期 V3 云端多格式管线 ── */
.road-grid{
  display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:26px;
}
.road-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:var(--shadow);padding:20px 22px;display:flex;flex-direction:column;gap:8px;
}
.road-card.is-later{border-style:dashed;box-shadow:none;background:var(--lab-surface-2)}
.road-card h3{margin:0;font:800 17px/1.35 var(--round);color:var(--ink)}
.road-card p,.road-card li{font-size:13.5px;line-height:1.75;color:var(--ink2);margin:0}
.road-card ul{margin:4px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px}

@media (max-width:960px){
  .h-grid,.road-grid,.sem-parts{grid-template-columns:minmax(0,1fr)}
}
`;

  const pluginsMeta = [
    { id: "anatomy", layer: "L3", name: "公式解剖", desc: "点击公式里的符号，高亮查看每个部件的作用" },
    { id: "figure", layer: "L3", name: "活几何图", desc: "随手拖动参数的动态数学插图，自适应昼夜主题" },
    { id: "scaffold", layer: "L3", name: "分步例题", desc: "按提示、步骤、详解逐层翻看，不提前剧透" },
    { id: "redsheet", layer: "L2", name: "红板盲背", desc: "一键盖上红膜，单击逐条翻开检验记忆" },
    { id: "scratch", layer: "L2", name: "草稿纸", desc: "直接在例题下方展开方格画布手写演算" },
    { id: "ask", layer: "L4", name: "AI 伴读", desc: "卡片底部挂载省流卡与原对话追问入口" },
    { id: "triage", layer: "L3", name: "判型速测", desc: "5 秒快速判断解题思路，错题记入薄弱清单" },
  ];

  const samples = {
    lv: {
      course: "MATH 105 · 微积分 II",
      title: "§9.6 捕食者—猎物系统（Lotka-Volterra）",
      intuition:
        "基础阅读只保留「一句话直觉 + 核心公式」：兔子多让狼暴增，狼多把兔子吃少，兔子少又让狼饿瘦，于是两种群绕着平衡点周期循环，不会互相毁灭。",
      formulaHtml: K("\\frac{dR}{dt} = kR - aRW,\\qquad \\frac{dW}{dt} = -rW + bRW", true),
      parts: [
        { role: "in", name: "① 猎物自增长 kR", desc: "没有狼时，兔子按指数增长，k 是自然繁殖率。" },
        { role: "op", name: "② 相遇捕食项 aRW", desc: "相遇概率正比于 R·W，对兔为负、对狼为正。" },
        { role: "out", name: "③ 非零平衡点", desc: "令两导数为 0 得 R* = r/b、W* = k/a。" },
      ],
      cloze: "Lotka-Volterra 的非零平衡点为 R* = <span class=\"pv-cloze\">r / b</span>、W* = <span class=\"pv-cloze\">k / a</span>；相平面轨道是<span class=\"pv-cloze\">闭合周期曲线</span>，狼的峰值总是<span class=\"pv-cloze\">滞后于</span>兔子峰值。",
      scaffold: {
        q: rich("已知 $dR/dt = 0.08R - 0.001RW$、$dW/dt = -0.02W + 0.00002RW$，求非零平衡种群。"),
        s1: "分别把 R 和 W 提公因式，令括号内为 0。",
        s2: "0.08 − 0.001W = 0 ⇒ W = 80；−0.02 + 0.00002R = 0 ⇒ R = 1000。",
        s3: "当兔子 1000 只、狼 80 只时，两种群数量恰好静止平衡。",
      },
      quiz: {
        q: "当狼数量高于平衡点 W* = k/a 时，兔子数量正在？",
        opts: ["增加（dR/dt > 0）", "减少（dR/dt < 0）"],
        ans: 1,
        why: "W > k/a 导致 k − aW < 0，狼过多，兔子数量正在快速下降。",
      },
      canvasType: "lv",
    },
    eigen: {
      course: "MATH 202 · 线性代数",
      title: "§5.1 特征值与特征向量（矩阵的脊梁骨）",
      intuition:
        "基础阅读只讲清一件事：矩阵乘向量会把空间里的绝大多数箭头掰歪，唯独「特征向量」留在原本的直线上，只被拉长或压扁了 λ 倍。",
      formulaHtml: K("A\\mathbf{v} = \\lambda\\mathbf{v} \\iff \\det(A - \\lambda I) = 0", true),
      parts: [
        { role: "in", name: "① 线性变换 A", desc: "决定空间如何剪切、旋转与缩放。" },
        { role: "op", name: "② 不变方向 v", desc: "经 A 作用后仍落在原直线上（v ≠ 0）。" },
        { role: "out", name: "③ 伸缩倍率 λ", desc: "λ>1 拉长，0<λ<1 压缩，λ<0 反向翻折。" },
      ],
      cloze: "特征方程是 <span class=\"pv-cloze\">det(A − λI) = 0</span>；特征值之和等于矩阵的<span class=\"pv-cloze\">迹 tr(A)</span>，之积等于<span class=\"pv-cloze\">行列式 det(A)</span>。",
      scaffold: {
        q: rich("求矩阵 $A = \\begin{pmatrix} 2 & 1 \\\\ 1 & 2 \\end{pmatrix}$ 的特征值与特征向量。"),
        s1: "直接写 det(A − λI) = (2−λ)² − 1 = 0，不要硬展开！",
        s2: "得 λ₁ = 3, λ₂ = 1（验算：3+1=4=tr(A)，3×1=3=det(A) ✓）。",
        s3: "对应特征向量 v₁=(1,1)ᵀ 与 v₂=(1,−1)ᵀ，恰好互相正交。",
      },
      quiz: {
        q: "2×2 矩阵的迹 tr(A)=5、行列式 det(A)=6，两个特征值必为？",
        opts: ["2 和 3", "1 和 6"],
        ans: 0,
        why: "和为 5、积为 6，心算 1 秒锁定 λ = 2, 3！",
      },
      canvasType: "eigen",
    },
  };

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 11 · 基础阅读 × 扩展插件组合预览</h1>
  <p class="lab-sub">正文、公式与护眼阅读始终保持纯净；其余 7 款学习插件可按需开关，只留你当下用得上的功能。</p>
</section>

<div class="h-grid">
  <aside class="h-panel" aria-label="插件组合控制">
    <div>
      <div class="lbl" style="margin:0 0 6px">快捷方案</div>
      <div class="h-preset-bar" id="h-presets">
        <button type="button" class="h-preset-btn" data-mode="baseline">${IC("shield")} 纯净模式</button>
        <button type="button" class="h-preset-btn is-on" data-mode="study">${IC("zap")} 推荐组合 (3)</button>
        <button type="button" class="h-preset-btn" data-mode="full" style="grid-column:1/-1">${IC("puzzle")} 全部开启 (7)</button>
      </div>
    </div>

    <div class="h-base-card">
      <div class="h-base-hd">
        <b>${IC("lock")} 基础阅读</b>
        <span class="h-lock">L1 · 常驻</span>
      </div>
      <p>纸感正文、离线公式、昼夜主题与进度记录。关闭全部插件时依然清爽好读。</p>
    </div>

    <div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;flex-wrap:wrap">
        <div class="lbl" style="margin:0">扩展插件（与设置页同步）</div>
        <div style="display:flex;gap:10px;align-items:center">
          <a href="plugin-guide.html" style="font:800 11.5px var(--sans);color:var(--ink2);text-decoration:none">${IC("info")} 分类与注意事项</a>
          <a href="case-12-settings.html#plugins" data-open-settings style="font:800 11.5px var(--sans);color:var(--accent);text-decoration:none">${IC("settings")} 去设置管理 →</a>
        </div>
      </div>
      <input type="search" class="h-pl-search" id="h-pl-search" placeholder="⌕ 搜索插件名或层级（如 L2 / 公式）…">
      <div class="h-pl-list" id="h-pl-list">
        ${pluginsMeta
          .map(
            (p) => `<div class="h-pl-item" role="switch" tabindex="0" data-pid="${p.id}" aria-checked="false">
              <div class="h-pl-meta">
                <b>${p.name} <code style="margin-left:4px">${p.layer}</code></b>
                <small>${p.desc}</small>
              </div>
              <span class="h-toggle" aria-hidden="true"></span>
            </div>`
          )
          .join("")}
      </div>
    </div>
  </aside>

  <section class="h-stage" aria-label="插件组合实时预览">
    <div class="h-stage-top">
      <span class="h-status-pill" id="h-status">基础阅读 + 3 插件</span>
      <div class="h-sample-seg" id="h-sample-seg" data-slide-group>
        <button type="button" class="is-on" data-sp="lv">MATH 105 · 捕食者-猎物</button>
        <button type="button" data-sp="eigen">MATH 202 · 特征值</button>
      </div>
    </div>

    <article class="base-lesson" id="base-lesson"></article>

    <div class="pl-mount" id="pl-mount"></div>
  </section>
</div>

<!-- 底部：学案生产管线诚实分层（当下本地 Agent 主力 vs 远期 V3 云端多格式解析） -->
<section class="road-grid m-reveal" aria-label="学案整理与导入方式">
  <article class="road-card">
    <div class="lbl" style="margin:0">现阶段 · 本地智能整理（主力流程）</div>
    <h3>课本与 PPT 交叉梳理 → 自动生成本节学案</h3>
    <p>贴合日常自学习惯：将电子教材、课堂幻灯片与手写笔记交给本地 AI 助手，自动建立 <b>PPT 与课本的对应关系</b>，生成清晰可读的学案并标记可用的互动插件。</p>
    <ul>
      <li><b>准确度高</b>：可反复核对推导步骤、对照课后例题，减少识别差错</li>
      <li><b>离线可用</b>：生成后直接本地打开精读，零网络延迟</li>
      <li><b>预留云同步</b>：后续接入个人账号后，进度、批注与错题可跨设备同步</li>
    </ul>
  </article>

  <article class="road-card is-later">
    <div class="lbl" style="margin:0">后续规划 · 网页端自助上传生成</div>
    <h3>直接上传课件文档，按需选择模型生成学案</h3>
    <p>面向更广泛学习者的自助导入能力，待核心阅读与插件体验定稿后逐步开放：</p>
    <ul>
      <li><b>多格式课件导入</b>：支持常见讲义文档与板书图片自动整理结构</li>
      <li><b>灵活选择模型</b>：支持使用自己的模型密钥或选用平台内置模型</li>
      <li><b>按内容智能搭配</b>：遇到几何直觉自动配活几何图，遇到经典例题自动配分步提示</li>
    </ul>
  </article>
</section>
`;

  const extraJs = `
(function(){
  var SAMPLES=${JSON.stringify(samples)};
  var curSample="lv";
  var redOn=false;
  var PL_KEY="learn-plugins-v1";
  var enabled={anatomy:true,figure:true,scaffold:true,redsheet:false,scratch:false,ask:false,triage:false};
  try{
    var savedPl=JSON.parse(localStorage.getItem(PL_KEY)||"null");
    if(savedPl && typeof savedPl==="object") Object.assign(enabled,savedPl);
  }catch(e){}
  function saveEnabled(){try{localStorage.setItem(PL_KEY,JSON.stringify(enabled));}catch(e){}}

  var plListEl=document.getElementById("h-pl-list");
  var baseEl=document.getElementById("base-lesson");
  var mountEl=document.getElementById("pl-mount");
  var statusEl=document.getElementById("h-status");

  function syncSwitches(){
    var cnt=0;
    plListEl.querySelectorAll(".h-pl-item").forEach(function(item){
      var id=item.getAttribute("data-pid");
      var on=!!enabled[id];
      if(on) cnt++;
      item.classList.toggle("is-on",on);
      item.setAttribute("aria-checked",on?"true":"false");
    });
    statusEl.textContent=cnt===0
      ? "当前：纯净模式（仅基础阅读）"
      : "当前：基础阅读 + "+cnt+" 款插件";
  }

  function drawFigure(canvas, type){
    if(!canvas) return;
    var r=canvas.parentElement.getBoundingClientRect();
    var dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.max(10,Math.floor(r.width*dpr));
    canvas.height=Math.max(10,Math.floor(r.height*dpr));
    var ctx=canvas.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var w=r.width, h=r.height;
    var cs=getComputedStyle(document.body);
    var accent=cs.getPropertyValue("--accent").trim()||"#15776F";
    var primary=cs.getPropertyValue("--primary").trim()||"#FF6A3D";
    var ink=cs.getPropertyValue("--ink").trim()||"#1D1B3A";

    ctx.strokeStyle=ink;ctx.globalAlpha=0.35;ctx.lineWidth=1.3;
    if(type==="lv"){
      ctx.beginPath();ctx.moveTo(26,h-22);ctx.lineTo(w-16,h-22);ctx.moveTo(26,14);ctx.lineTo(26,h-22);ctx.stroke();
      ctx.globalAlpha=1;
      var cx=w*0.52, cy=h*0.52;
      [0.36,0.68,0.96].forEach(function(sc,idx){
        ctx.strokeStyle=idx===1?primary:accent;ctx.lineWidth=idx===1?2.6:1.7;
        ctx.beginPath();
        for(var a=0;a<=Math.PI*2+0.06;a+=0.08){
          var px=cx+(w*0.30*sc)*(Math.cos(a)+0.15*Math.cos(2*a));
          var py=cy-(h*0.32*sc)*(Math.sin(a)-0.12*Math.sin(2*a));
          if(a===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
        }
        ctx.closePath();ctx.stroke();
      });
      ctx.fillStyle=primary;ctx.strokeStyle=ink;ctx.lineWidth=1.8;
      ctx.beginPath();ctx.arc(cx,cy,4.5,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle=ink;ctx.font="700 11.5px sans-serif";
      ctx.fillText("平衡点 (r/b, k/a)",cx+8,cy+4);
    }else{
      var cx=w/2, cy=h/2;
      ctx.beginPath();ctx.moveTo(14,cy);ctx.lineTo(w-14,cy);ctx.moveTo(cx,14);ctx.lineTo(cx,h-14);ctx.stroke();
      ctx.globalAlpha=1;
      ctx.strokeStyle=ink;ctx.setLineDash([4,4]);ctx.lineWidth=1.4;
      ctx.beginPath();ctx.arc(cx,cy,34,0,Math.PI*2);ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle=accent;ctx.lineWidth=2.3;
      ctx.beginPath();ctx.ellipse(cx,cy,88,34,-Math.PI/4,0,Math.PI*2);ctx.stroke();
      function arrow(x2,y2,col,lbl){
        ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=2.8;
        ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x2,y2);ctx.stroke();
        ctx.beginPath();ctx.arc(x2,y2,4,0,Math.PI*2);ctx.fill();
        ctx.font="800 11.5px sans-serif";ctx.fillText(lbl,x2+6,y2+4);
      }
      arrow(cx+62,cy-62,primary,"Av₁ = 3v₁");
      arrow(cx+24,cy+24,accent,"Av₂ = 1v₂");
    }
  }

  function initMiniScratch(cv){
    if(!cv) return;
    var r=cv.parentElement.getBoundingClientRect();
    var dpr=Math.min(window.devicePixelRatio||1,2);
    cv.width=Math.max(10,Math.floor(r.width*dpr));
    cv.height=Math.max(10,Math.floor(r.height*dpr));
    var ctx=cv.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);
    var drawing=false, last=null;
    function pt(e){var br=cv.getBoundingClientRect();return {x:e.clientX-br.left,y:e.clientY-br.top};}
    cv.onpointerdown=function(e){drawing=true;last=pt(e);cv.setPointerCapture(e.pointerId);};
    cv.onpointermove=function(e){
      if(!drawing) return;
      var p=pt(e);
      ctx.strokeStyle=document.body.classList.contains("xa-night")?"#EDE6D6":"#1D1B3A";
      ctx.lineWidth=2.4;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.lineTo(p.x,p.y);ctx.stroke();
      last=p;
    };
    cv.onpointerup=function(){drawing=false;};
    var clr=document.getElementById("pl-scr-clear");
    if(clr) clr.onclick=function(){ctx.clearRect(0,0,r.width,r.height);};
  }

  function renderSandbox(){
    syncSwitches();
    var s=SAMPLES[curSample];
    baseEl.innerHTML=
      '<div class="lbl" style="margin:0">'+s.course+' · 基础阅读</div>'+
      '<h2>'+s.title+'</h2>'+
      '<p>'+s.intuition+'</p>'+
      '<div class="fx">'+s.formulaHtml+'</div>';

    var blocks=[];
    if(enabled.anatomy){
      blocks.push(
        '<div class="pl-box">'+
          '<div class="pl-box-hd"><h3>公式解剖</h3><span class="pl-id-tag">L3</span></div>'+
          '<div class="sem-parts">'+
            s.parts.map(function(pt){return '<div class="sem-p" data-role="'+pt.role+'"><b>'+pt.name+'</b><small>'+pt.desc+'</small></div>';}).join("")+
          '</div>'+
        '</div>'
      );
    }
    if(enabled.figure){
      blocks.push(
        '<div class="pl-box">'+
          '<div class="pl-box-hd"><h3>活几何图</h3><span class="pl-id-tag">L3</span></div>'+
          '<div class="pl-cv-box"><canvas id="pl-fig-cv"></canvas></div>'+
        '</div>'
      );
    }
    if(enabled.scaffold){
      blocks.push(
        '<div class="pl-box">'+
          '<div class="pl-box-hd"><h3>分步例题</h3><span class="pl-id-tag">L3</span></div>'+
          '<p style="margin:0 0 6px;font-size:13.8px;color:var(--ink)">'+s.scaffold.q+'</p>'+
          '<details class="pv-det"><summary>第 1 步 · 思路提示</summary><p>'+s.scaffold.s1+'</p></details>'+
          '<details class="pv-det"><summary>第 2 步 · 核心步骤</summary><p>'+s.scaffold.s2+'</p></details>'+
          '<details class="pv-det"><summary>第 3 步 · 完整结论</summary><p>'+s.scaffold.s3+'</p></details>'+
        '</div>'
      );
    }
    if(enabled.redsheet){
      blocks.push(
        '<div class="pl-box'+(redOn?" is-red-on":"")+'" id="pl-red-card">'+
          '<div class="pl-box-hd"><h3>红板盲背</h3><div style="display:flex;gap:6px;align-items:center"><button type="button" class="lab-btn" id="pl-red-btn" style="padding:3px 9px;font-size:11.5px">'+(redOn?"掀开红板":window.__labIcon("eyeOff")+" 盖上红板")+'</button><span class="pl-id-tag">L2</span></div></div>'+
          '<p style="margin:0;font-size:14px;line-height:1.9;color:var(--ink)">'+s.cloze+'</p>'+
        '</div>'
      );
    }
    if(enabled.scratch){
      blocks.push(
        '<div class="pl-box">'+
          '<div class="pl-box-hd"><h3>草稿纸</h3><div style="display:flex;gap:6px;align-items:center"><button type="button" class="lab-btn is-ghost" id="pl-scr-clear" style="padding:3px 9px;font-size:11.5px">清空</button><span class="pl-id-tag">L2</span></div></div>'+
          '<div class="pl-cv-box is-draw" style="height:150px"><canvas id="pl-scr-cv"></canvas></div>'+
        '</div>'
      );
    }
    if(enabled.ask){
      blocks.push(
        '<div class="pl-box">'+
          '<div class="pl-box-hd"><h3>AI 伴读</h3><span class="pl-id-tag">L4</span></div>'+
          '<a class="ask-foot-bar" href="case-10-ai-companion.html" style="text-decoration:none;margin-top:0">'+
            '<span class="afb-ico">↳</span><span class="afb-txt">AI 伴读</span>'+
            '<span class="afb-chips"><span class="afb-chip">省流卡与标注原对话</span></span>'+
            '<span class="afb-more">打开 →</span>'+
          '</a>'+
        '</div>'
      );
    }
    if(enabled.triage){
      blocks.push(
        '<div class="pl-box">'+
          '<div class="pl-box-hd"><h3>判型速测</h3><span class="pl-id-tag">L3</span></div>'+
          '<p style="margin:0 0 9px;font-size:13.8px;color:var(--ink)">'+s.quiz.q+'</p>'+
          '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
            s.quiz.opts.map(function(o,idx){return '<button type="button" class="lab-btn" data-qi="'+idx+'">'+o+'</button>';}).join("")+
          '</div>'+
          '<div id="pl-quiz-fb" style="margin-top:8px;font-size:13px;color:var(--ink2)"></div>'+
        '</div>'
      );
    }

    mountEl.innerHTML=blocks.length
      ? blocks.join("")
      : '<div class="pl-empty"><b>当前处于纯净模式</b><br>仅保留正文与公式。点击左侧任意开关即可组合开启。</div>';

    var figCv=document.getElementById("pl-fig-cv");
    if(figCv) setTimeout(function(){drawFigure(figCv,s.canvasType);},25);
    var scrCv=document.getElementById("pl-scr-cv");
    if(scrCv) setTimeout(function(){initMiniScratch(scrCv);},25);
  }

  /* 预设形态切换 */
  document.getElementById("h-presets").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-mode]");
    if(!b) return;
    var m=b.getAttribute("data-mode");
    document.querySelectorAll("#h-presets button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(m==="baseline") enabled={anatomy:false,figure:false,scaffold:false,redsheet:false,scratch:false,ask:false,triage:false};
    else if(m==="study") enabled={anatomy:true,figure:true,scaffold:true,redsheet:false,scratch:false,ask:false,triage:false};
    else enabled={anatomy:true,figure:true,scaffold:true,redsheet:true,scratch:true,ask:true,triage:true};
    saveEnabled();
    renderSandbox();
  });

  document.getElementById("h-pl-search").addEventListener("input",function(e){
    var q=(e.target.value||"").trim().toLowerCase();
    plListEl.querySelectorAll(".h-pl-item").forEach(function(item){
      var hit=!q || item.textContent.toLowerCase().indexOf(q)>=0;
      item.style.display=hit?"":"none";
    });
  });

  /* 单个插件热插拔 */
  function togglePlugin(el){
    var id=el.getAttribute("data-pid");
    enabled[id]=!enabled[id];
    saveEnabled();
    document.querySelectorAll("#h-presets button").forEach(function(x){x.classList.remove("is-on");});
    renderSandbox();
  }
  plListEl.addEventListener("click",function(e){
    var it=e.target.closest&&e.target.closest(".h-pl-item");
    if(it) togglePlugin(it);
  });
  plListEl.addEventListener("keydown",function(e){
    if(e.key==="Enter"||e.key===" "){
      var it=e.target.closest&&e.target.closest(".h-pl-item");
      if(it){e.preventDefault();togglePlugin(it);}
    }
  });

  /* 课程样例切换 */
  document.getElementById("h-sample-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-sp]");
    if(!b) return;
    curSample=b.getAttribute("data-sp");
    document.querySelectorAll("#h-sample-seg button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    renderSandbox();
  });

  /* 插件沙盒内交互 */
  mountEl.addEventListener("click",function(e){
    var sp=e.target.closest&&e.target.closest(".sem-p");
    if(sp){
      var was=sp.classList.contains("is-hi");
      mountEl.querySelectorAll(".sem-p").forEach(function(x){
        x.classList.toggle("is-hi",!was && x===sp);
        x.classList.toggle("is-dim",!was && x!==sp);
      });
      return;
    }
    var rb=e.target.closest && e.target.closest("#pl-red-btn");
    if(rb){
      redOn=!redOn;
      var card=document.getElementById("pl-red-card");
      if(card) card.classList.toggle("is-red-on",redOn);
      rb.innerHTML=redOn?"掀开红板":window.__labIcon("eyeOff")+" 盖上红板";
      mountEl.querySelectorAll(".pv-cloze").forEach(function(x){x.classList.remove("is-peeled");});
      return;
    }
    var cl=e.target.closest&&e.target.closest(".pv-cloze");
    if(cl && redOn){cl.classList.toggle("is-peeled");return;}
    var qb=e.target.closest&&e.target.closest("button[data-qi]");
    if(qb){
      var s=SAMPLES[curSample];
      var ok=Number(qb.getAttribute("data-qi"))===s.quiz.ans;
      document.getElementById("pl-quiz-fb").innerHTML=(ok?"<strong style='color:var(--accent)'>✓ 答对了！</strong> ":"<strong style='color:var(--xa-mark)'>✕ 再想想：</strong> ")+s.quiz.why;
      if(ok && window.__labBurst) window.__labBurst(qb,7);
    }
  });

  document.addEventListener("lab:theme",function(){
    var figCv=document.getElementById("pl-fig-cv");
    if(figCv) drawFigure(figCv,SAMPLES[curSample].canvasType);
  });

  renderSandbox();
})();
`;

  return shell({
    title: "11 基础阅读与扩展插件",
    active: "case-11",
    series: 2,
    body,
    extraCss,
    extraJs,
  });
}
