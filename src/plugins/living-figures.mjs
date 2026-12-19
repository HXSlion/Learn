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
.fig-ctl{margin-bottom:4px}
.fig-ctl label{display:flex;justify-content:space-between;font:800 13px var(--sans);color:var(--ink);margin-bottom:5px}
.fig-ctl label b{color:var(--accent);font-variant-numeric:tabular-nums}
.fig-ctl input[type="range"]{width:100%;accent-color:var(--accent);cursor:pointer}
.fig-preset-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.fig-chip-btn{
  border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface);
  color:var(--ink2);font:800 11.5px var(--sans);padding:4px 10px;cursor:pointer;
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
  transition:background var(--dur-fast),color var(--dur-fast);
}
.fig-chip-btn:hover{background:var(--primary-bg);color:var(--ink)}
.fig-chip-btn.is-on{background:var(--accent);color:var(--on-accent);border-color:var(--line)}
.xa-night .fig-chip-btn.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.fig-warn-note{
  margin-top:8px;padding:7px 10px;border-radius:9px;
  font:700 12px/1.55 var(--sans);border:1.5px dashed var(--lab-border-soft);
  background:var(--lab-surface);color:var(--ink2);
}
.fig-warn-note.is-hot{border-color:var(--xa-mark);background:var(--primary-bg);color:var(--xa-mark)}
.xa-night .fig-warn-note.is-hot{background:rgba(246,193,119,.12);color:#F6C177}

.fig-kpi{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.fig-kpi-box{min-width:0;overflow-wrap:anywhere;background:var(--lab-surface);border:1.5px solid var(--line);border-radius:10px;padding:8px 10px}
.fig-kpi-box small{display:block;font:700 11px var(--sans);color:var(--ink2);margin-bottom:2px}
.fig-kpi-box b{font:800 15px/1.2 var(--round);color:var(--ink);font-variant-numeric:tabular-nums}
.fig-kpi-box.is-err b{color:var(--xa-mark)}
.fig-kpi-box.is-ok b{color:var(--accent)}

.fig-seg{
  display:inline-flex;padding:3px;gap:2px;flex-wrap:wrap;overflow:hidden;max-width:100%;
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

  if (preset === "prob-bayes") {
    const pH = cfg.defaultPrior ?? 0.01;
    const pTP = cfg.defaultSens ?? 0.95;
    const pFP = cfg.defaultFp ?? 0.05;
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="prob-bayes">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "概率几何活画布 · 单位正方形 Bayes 面积切分")}</div>
          <h2>${rich(cfg.title || "把样本空间当成 $1\\times 1$ 方纸：一眼看懂假阳性为什么能淹没真阳性")}</h2>
        </div>
        <div class="fig-seg" data-pb-preset data-slide-group data-slide-clip role="group" aria-label="切换 Bayes 场景">
          <button type="button" class="is-on" data-press data-p="0.01" data-tp="0.95" data-fp="0.05">罕见病筛查</button>
          <button type="button" data-press data-p="0.30" data-tp="0.85" data-fp="0.10">垃圾邮件过滤</button>
          <button type="button" data-press data-p="0.40" data-tp="0.50" data-fp="0.50">严格独立对照</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>真阳性面积 ${K("P(H\\cap E)")}</span>
            <span><i style="background:var(--primary)"></i>假阳性面积 ${K("P(H^c\\cap E)")}</span>
            <span>拖动方纸内竖线/染色顶边或右侧滑块，松手即固定</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div class="fig-ctl">
              <label>先验概率 P(H) <b data-pb-h-val>${(pH * 100).toFixed(1)}%</b></label>
              <input data-pb-h type="range" min="0.01" max="0.90" step="0.01" value="${esc(pH)}">
            </div>
            <div class="fig-ctl">
              <label>灵敏度 P(E|H) <b data-pb-tp-val>${(pTP * 100).toFixed(0)}%</b></label>
              <input data-pb-tp type="range" min="0.05" max="0.99" step="0.01" value="${esc(pTP)}">
            </div>
            <div class="fig-ctl">
              <label>假阳性率 P(E|Hᶜ) <b data-pb-fp-val>${(pFP * 100).toFixed(0)}%</b></label>
              <input data-pb-fp type="range" min="0.01" max="0.80" step="0.01" value="${esc(pFP)}">
            </div>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok" style="grid-column:1/-1"><small>后验概率 P(H | E) = 真阳性 ÷ 全部阳性</small><b data-pb-post>16.1%</b></div>
            <div class="fig-kpi-box"><small>真阳性面积 P(H∩E)</small><b data-pb-a1>0.0095</b></div>
            <div class="fig-kpi-box is-err"><small>假阳性面积 P(Hᶜ∩E)</small><b data-pb-a2>0.0495</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  if (preset === "prob-binom") {
    const defN = cfg.defaultN ?? 20;
    const defP = cfg.defaultP ?? 0.35;
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="prob-binom">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "概率几何活画布 · 1 kg 黏土配重与分布逼近")}</div>
          <h2>${rich(cfg.title || "$B(n,p)$ 砝码与重心支点 $\\mu=np$：观察二项如何融化成正态或 Poisson")}</h2>
        </div>
        <div class="fig-seg" data-pbin-mode data-slide-group data-slide-clip role="group" aria-label="切换叠加图层">
          <button type="button" class="is-on" data-press data-mode="normal">叠加正态逼近</button>
          <button type="button" data-press data-mode="pois">叠加 Poisson</button>
          <button type="button" data-press data-mode="cdf">累积阶梯 CDF</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>二项质量柱 ${K("P(X=k)")}（点击或拖动数轴锁定 ${K("k_0")}）</span>
            <span><i style="background:var(--primary)"></i>逼近曲线 / 累积阶梯</span>
            <span><i style="background:var(--xa-mark)"></i>重心支点 ${K("\\mu = np")}</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div class="fig-ctl">
              <label>试验次数 n <b data-pbin-n-val>${esc(defN)}</b></label>
              <input data-pbin-n type="range" min="2" max="60" step="1" value="${esc(defN)}">
            </div>
            <div class="fig-ctl">
              <label>单次成功概率 p <b data-pbin-p-val>${Number(defP).toFixed(2)}</b></label>
              <input data-pbin-p type="range" min="0.02" max="0.98" step="0.01" value="${esc(defP)}">
            </div>
            <div class="fig-preset-row">
              <button type="button" class="fig-chip-btn is-on" data-press data-pbin-view="full">全局标尺 0..n</button>
              <button type="button" class="fig-chip-btn" data-press data-pbin-view="zoom">放大峰值区</button>
              <button type="button" class="fig-chip-btn" data-press data-pbin-jump="40,0.50">大 n 正态钟形</button>
              <button type="button" class="fig-chip-btn" data-press data-pbin-jump="50,0.06">大 n 小 p → Poisson</button>
            </div>
            <div class="fig-warn-note" data-pbin-warn>✓ 当前视图覆盖全部 0..n 刻度</div>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok"><small>重心 μ = np</small><b data-pbin-mu>7.00</b></div>
            <div class="fig-kpi-box"><small>离散半径 σ</small><b data-pbin-sd>2.13</b></div>
            <div class="fig-kpi-box"><small>单点 P(X = k₀)</small><b data-pbin-pmf>0</b></div>
            <div class="fig-kpi-box"><small>累积 P(X ≤ k₀)</small><b data-pbin-cdf>0</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  if (preset === "prob-normal") {
    const defMu = cfg.defaultMu ?? 0;
    const defSig = cfg.defaultSigma ?? 1;
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="prob-normal">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "概率几何活画布 · 双刻度标尺与面积积分")}</div>
          <h2>${rich(cfg.title || "正态分布 $N(\\mu,\\sigma^2)$：直接拖动区间边界，看懂 $Z$ 标准化与 68-95-99.7")}</h2>
        </div>
        <div class="fig-seg" data-pnorm-mode data-slide-group data-slide-clip role="group" aria-label="切换积分区域模式">
          <button type="button" class="is-on" data-press data-mode="interval">区间面积 P(a ≤ X ≤ b)</button>
          <button type="button" data-press data-mode="tails">双尾拒绝域 P(|Z| &gt; z)</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>当前正态曲线 ${K("N(\\mu,\\sigma^2)")}（固定数轴，拖 μ 平移、拖 σ 伸缩）</span>
            <span><i style="background:var(--ink2);opacity:.45"></i>虚影参照：标准正态 ${K("N(0,1)")}</span>
            <span><i style="background:var(--primary)"></i>可拖边界手柄 / 双尾临界区</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div class="fig-ctl">
              <label>均值 μ（重心位置） <b data-pn-mu-val>${Number(defMu).toFixed(1)}</b></label>
              <input data-pn-mu type="range" min="-5" max="5" step="0.5" value="${esc(defMu)}">
            </div>
            <div class="fig-ctl">
              <label>标准差 σ（标尺格距） <b data-pn-sd-val>${Number(defSig).toFixed(1)}</b></label>
              <input data-pn-sd type="range" min="0.5" max="3.0" step="0.1" value="${esc(defSig)}">
            </div>
            <div class="fig-preset-row">
              <button type="button" class="fig-chip-btn" data-press data-pn-z="1.00">±1σ (68.3%)</button>
              <button type="button" class="fig-chip-btn" data-press data-pn-z="1.96">±1.96σ (95%)</button>
              <button type="button" class="fig-chip-btn" data-press data-pn-z="2.576">±2.58σ (99%)</button>
            </div>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok" style="grid-column:1/-1"><small data-pn-area-lbl>区间概率 P(a ≤ X ≤ b)</small><b data-pn-area>68.27%</b></div>
            <div class="fig-kpi-box"><small>原始边界 X</small><b data-pn-xrange>[-1.00, 1.00]</b></div>
            <div class="fig-kpi-box"><small>标准化边界 Z</small><b data-pn-zrange>[-1.00, 1.00]</b></div>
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

  /* ── 概率数值内核（对数伽马 + Abramowitz-Stegun 正态 CDF，全参数零溢出/零 NaN） ── */
  function lgamma(z){
    var g=7, p=[0.99999999999980993,676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
    if(z<0.5) return Math.log(Math.PI/Math.sin(Math.PI*z))-lgamma(1-z);
    z-=1;
    var x=p[0];
    for(var i=1;i<g+2;i++) x+=p[i]/(z+i);
    var t=z+g+0.5;
    return 0.5*Math.log(2*Math.PI)+(z+0.5)*Math.log(t)-t+Math.log(x);
  }
  function binomPMF(n,p,k){
    if(k<0||k>n) return 0;
    if(p<=0) return k===0?1:0;
    if(p>=1) return k===n?1:0;
    var lp=lgamma(n+1)-lgamma(k+1)-lgamma(n-k+1)+k*Math.log(p)+(n-k)*Math.log(1-p);
    return Math.exp(lp);
  }
  function poisPMF(lam,k){
    if(k<0) return 0;
    if(lam<=0) return k===0?1:0;
    return Math.exp(-lam+k*Math.log(lam)-lgamma(k+1));
  }
  function normPDF(z){
    return Math.exp(-0.5*z*z)/Math.sqrt(2*Math.PI);
  }
  function normCDF(z){
    var sgn=z<0?-1:1;
    var x=Math.abs(z)/Math.SQRT2;
    var t=1/(1+0.3275911*x);
    var erf=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);
    return 0.5*(1+sgn*erf);
  }

  /* ── 4. Prob-Bayes 单位正方形 Bayes 面积切分 ── */
  document.querySelectorAll('[data-fig-preset="prob-bayes"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    var sH=root.querySelector("[data-pb-h]");
    var sTP=root.querySelector("[data-pb-tp]");
    var sFP=root.querySelector("[data-pb-fp]");
    var dragMode=null, activePid=null;

    function boxGeom(w,h){
      var padL=54, padR=24, padT=34, padB=36;
      var bw=Math.max(80,w-padL-padR), bh=Math.max(80,h-padT-padB);
      return {x:padL,y:padT,w:bw,h:bh};
    }
    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv), ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var pH=Number(sH.value), pTP=Number(sTP.value), pFP=Number(sFP.value);
      var a1=pH*pTP, a2=(1-pH)*pFP, tot=a1+a2;
      var post=tot>1e-12?a1/tot:0;

      root.querySelector("[data-pb-h-val]").textContent=(pH*100).toFixed(1)+"%";
      root.querySelector("[data-pb-tp-val]").textContent=(pTP*100).toFixed(0)+"%";
      root.querySelector("[data-pb-fp-val]").textContent=(pFP*100).toFixed(0)+"%";
      root.querySelector("[data-pb-post]").textContent=(post*100).toFixed(1)+"%  ("+(pH>0?(post/pH).toFixed(1):"—")+"× 先验)";
      root.querySelector("[data-pb-a1]").textContent=a1.toFixed(4);
      root.querySelector("[data-pb-a2]").textContent=a2.toFixed(4);

      var b=boxGeom(w,h);
      var splitX=b.x+pH*b.w;
      var tpY=b.y+b.h*(1-pTP);
      var fpY=b.y+b.h*(1-pFP);

      ctx.fillStyle=c.night?"rgba(255,255,255,0.03)":"rgba(29,27,58,0.03)";
      ctx.fillRect(b.x,b.y,b.w,b.h);

      ctx.fillStyle=c.accent;ctx.globalAlpha=c.night?0.42:0.32;
      ctx.fillRect(b.x,tpY,splitX-b.x,b.y+b.h-tpY);
      ctx.fillStyle=c.primary;ctx.globalAlpha=c.night?0.42:0.32;
      ctx.fillRect(splitX,fpY,b.x+b.w-splitX,b.y+b.h-fpY);
      ctx.globalAlpha=1;

      ctx.strokeStyle=c.ink;ctx.lineWidth=2;
      ctx.strokeRect(b.x,b.y,b.w,b.h);
      ctx.beginPath();ctx.moveTo(splitX,b.y);ctx.lineTo(splitX,b.y+b.h);ctx.stroke();

      ctx.strokeStyle=c.accent;ctx.lineWidth=2.6;
      ctx.beginPath();ctx.moveTo(b.x,tpY);ctx.lineTo(splitX,tpY);ctx.stroke();
      ctx.strokeStyle=c.primary;ctx.lineWidth=2.6;
      ctx.beginPath();ctx.moveTo(splitX,fpY);ctx.lineTo(b.x+b.w,fpY);ctx.stroke();

      ctx.fillStyle=c.ink;ctx.beginPath();ctx.arc(splitX,b.y+b.h*0.18,4.5,0,Math.PI*2);ctx.fill();
      if(splitX-b.x>14){ctx.fillStyle=c.accent;ctx.beginPath();ctx.arc((b.x+splitX)/2,tpY,4.5,0,Math.PI*2);ctx.fill();}
      if(b.x+b.w-splitX>14){ctx.fillStyle=c.primary;ctx.beginPath();ctx.arc((splitX+b.x+b.w)/2,fpY,4.5,0,Math.PI*2);ctx.fill();}

      ctx.font="700 11.5px system-ui,sans-serif";ctx.fillStyle=c.ink;ctx.textAlign="center";
      ctx.fillText("H ("+(pH*100).toFixed(0)+"%)",Math.max(b.x+26,(b.x+splitX)/2),b.y-10);
      ctx.fillStyle=c.ink2;
      ctx.fillText("Hᶜ ("+((1-pH)*100).toFixed(0)+"%)",Math.min(b.x+b.w-26,(splitX+b.x+b.w)/2),b.y-10);

      ctx.textAlign="right";ctx.fillStyle=c.ink2;
      ctx.fillText("1.0",b.x-8,b.y+8);
      ctx.fillText("0.5",b.x-8,b.y+b.h/2+4);
      ctx.fillText("0.0",b.x-8,b.y+b.h);

      var barY=b.y+b.h+12, barH=12;
      ctx.fillStyle=c.accent;ctx.globalAlpha=0.85;
      ctx.fillRect(b.x,barY,b.w*post,barH);
      ctx.fillStyle=c.primary;ctx.globalAlpha=0.78;
      ctx.fillRect(b.x+b.w*post,barY,b.w*(1-post),barH);
      ctx.globalAlpha=1;
      ctx.strokeStyle=c.ink;ctx.lineWidth=1.4;ctx.strokeRect(b.x,barY,b.w,barH);
    }

    function applyDrag(e){
      var r=cv.getBoundingClientRect();
      var px=e.clientX-r.left, py=e.clientY-r.top;
      var b=boxGeom(r.width,r.height);
      if(dragMode==="split"){
        var v=Math.max(0.01,Math.min(0.90,(px-b.x)/b.w));
        sH.value=v.toFixed(2);
      }else if(dragMode==="tp"){
        var vtp=Math.max(0.05,Math.min(0.99,1-(py-b.y)/b.h));
        sTP.value=vtp.toFixed(2);
      }else if(dragMode==="fp"){
        var vfp=Math.max(0.01,Math.min(0.80,1-(py-b.y)/b.h));
        sFP.value=vfp.toFixed(2);
      }
      draw();
    }
    function prevent(e){e.preventDefault();}
    cv.addEventListener("touchstart",prevent,{passive:false});
    cv.addEventListener("touchmove",prevent,{passive:false});
    cv.addEventListener("selectstart",prevent);
    cv.addEventListener("contextmenu",prevent);
    cv.addEventListener("pointerdown",function(e){
      e.preventDefault();
      if(activePid!==null && activePid!==e.pointerId) return;
      activePid=e.pointerId;
      var r=cv.getBoundingClientRect();
      var px=e.clientX-r.left;
      var b=boxGeom(r.width,r.height);
      var splitX=b.x+Number(sH.value)*b.w;
      if(Math.abs(px-splitX)<=16) dragMode="split";
      else dragMode=px<splitX?"tp":"fp";
      cv.style.cursor="grabbing";
      if(cv.setPointerCapture) try{cv.setPointerCapture(e.pointerId);}catch(err){}
      applyDrag(e);
    },{passive:false});
    cv.addEventListener("pointermove",function(e){if(dragMode && e.pointerId===activePid){e.preventDefault();applyDrag(e);}},{passive:false});
    function stop(e){if(e && activePid!==null && e.pointerId!==activePid) return;dragMode=null;activePid=null;cv.style.cursor="grab";}
    cv.addEventListener("pointerup",stop);cv.addEventListener("pointercancel",stop);

    [sH,sTP,sFP].forEach(function(inp){inp.addEventListener("input",draw);});
    var pSeg=root.querySelector("[data-pb-preset]");
    if(pSeg){
      pSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("button[data-p]");
        if(!b) return;
        sH.value=b.getAttribute("data-p");
        sTP.value=b.getAttribute("data-tp");
        sFP.value=b.getAttribute("data-fp");
        pSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        draw();
      });
    }
    redrawers.push(draw);
  });

  /* ── 5. Prob-Binom 二项配重标尺与正态/Poisson 逼近（默认全局 0..n，支持切换放大峰值 + 偏态预警） ── */
  document.querySelectorAll('[data-fig-preset="prob-binom"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    var sN=root.querySelector("[data-pbin-n]");
    var sP=root.querySelector("[data-pbin-p]");
    var warnEl=root.querySelector("[data-pbin-warn]");
    var mode="normal";
    var viewMode="full";
    var kPin=Math.round(Number(sN.value)*Number(sP.value));
    var drag=false, activePid=null;

    function viewRange(n,p){
      if(viewMode==="full" || n<=16) return {kMin:0,kMax:n};
      var mu=n*p, sd=Math.max(1.2,Math.sqrt(n*p*(1-p)));
      var lo=Math.max(0,Math.floor(mu-4.2*sd));
      var hi=Math.min(n,Math.ceil(mu+4.2*sd));
      if(hi-lo<10){hi=Math.min(n,lo+10);lo=Math.max(0,hi-10);}
      return {kMin:lo,kMax:hi};
    }

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv), ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var n=Number(sN.value), p=Number(sP.value);
      var mu=n*p, nq=n*(1-p), sd=Math.sqrt(n*p*(1-p));
      kPin=Math.max(0,Math.min(n,kPin));
      root.querySelector("[data-pbin-n-val]").textContent=String(n);
      root.querySelector("[data-pbin-p-val]").textContent=p.toFixed(2);
      root.querySelector("[data-pbin-mu]").textContent=mu.toFixed(2);
      root.querySelector("[data-pbin-sd]").textContent=sd.toFixed(2);

      if(warnEl){
        if(mode==="normal" && (mu<10 || nq<10)){
          warnEl.className="fig-warn-note is-hot";
          warnEl.textContent="偏态预警：np="+mu.toFixed(1)+", n(1−p)="+nq.toFixed(1)+"（一侧 < 10），柱形贴边挤压，正态曲线会溢出边界失真";
        }else if(mode==="pois" && (p>0.12 || n<20)){
          warnEl.className="fig-warn-note";
          warnEl.textContent="提示：Poisson 逼近在「大 n (≥20) 且小 p (≤0.10)」时最精准，可点上方快捷按钮对比";
        }else if(viewMode==="zoom" && n>16){
          var rgTmp=viewRange(n,p);
          warnEl.className="fig-warn-note";
          warnEl.textContent="当前局部放大峰值区间 k ∈ ["+rgTmp.kMin+", "+rgTmp.kMax+"]（其余刻度概率接近 0）";
        }else{
          warnEl.className="fig-warn-note";
          warnEl.textContent="全局标尺 0.."+n+"：拖 p 观察 1 kg 黏土沿数轴滑移；偏态极端时大部分概率会挤在角落";
        }
      }

      var pmfs=[];
      var cdfPin=0;
      for(var k=0;k<=n;k++){
        var v=binomPMF(n,p,k);
        pmfs.push(v);
        if(k<=kPin) cdfPin+=v;
      }
      root.querySelector("[data-pbin-pmf]").textContent="k₀="+kPin+" → "+(pmfs[kPin]*100).toFixed(2)+"%";
      root.querySelector("[data-pbin-cdf]").textContent=(Math.min(1,cdfPin)*100).toFixed(2)+"%";

      var padL=44, padR=20, padT=24, padB=42;
      var pw=w-padL-padR, ph=h-padT-padB;
      var rg=viewRange(n,p);
      var span=Math.max(1,rg.kMax-rg.kMin+1);
      var maxY=mode==="cdf"?1.05:0.05;
      if(mode!=="cdf"){
        for(var j=rg.kMin;j<=rg.kMax;j++) if(pmfs[j]>maxY) maxY=pmfs[j];
        maxY=Math.min(1.05,maxY*1.22);
      }
      var tx=function(val){return padL+((val-rg.kMin+0.5)/span)*pw;};
      var ty=function(yv){return padT+ph-(yv/maxY)*ph;};
      var baseY=ty(0);

      ctx.strokeStyle=c.ink;ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(padL,baseY);ctx.lineTo(w-padR,baseY);ctx.moveTo(padL,padT);ctx.lineTo(padL,baseY);ctx.stroke();

      if(mode==="cdf"){
        var acc=0;
        for(var k0=0;k0<rg.kMin;k0++) acc+=pmfs[k0];
        ctx.strokeStyle=c.primary;ctx.lineWidth=2.6;
        ctx.beginPath();
        for(var kc=rg.kMin;kc<=rg.kMax;kc++){
          var prevAcc=acc;acc=Math.min(1,acc+pmfs[kc]);
          var x1=tx(kc-0.5), x2=tx(kc+0.5);
          if(kc===rg.kMin) ctx.moveTo(x1,ty(acc));
          else{ctx.lineTo(x1,ty(prevAcc));ctx.lineTo(x1,ty(acc));}
          ctx.lineTo(x2,ty(acc));
        }
        ctx.stroke();
        ctx.fillStyle=c.accent;ctx.beginPath();ctx.arc(tx(kPin),ty(Math.min(1,cdfPin)),5.5,0,Math.PI*2);ctx.fill();
      }else{
        var barW=Math.max(2,Math.min(26,(pw/span)*0.76));
        for(var kb=rg.kMin;kb<=rg.kMax;kb++){
          var bx=tx(kb)-barW/2, by=ty(pmfs[kb]), bh=baseY-by;
          if(bh<0.4 && kb!==kPin) continue;
          var inLeft=kb<=kPin;
          ctx.fillStyle=inLeft?c.accent:c.ink2;
          ctx.globalAlpha=kb===kPin?(c.night?0.78:0.72):(inLeft?(c.night?0.34:0.26):(c.night?0.16:0.12));
          ctx.fillRect(bx,by,barW,Math.max(1,bh));
          ctx.globalAlpha=1;
          ctx.strokeStyle=inLeft?c.accent:c.ink2;ctx.lineWidth=kb===kPin?2.2:(span>35?0.8:1.2);
          ctx.strokeRect(bx,by,barW,Math.max(1,bh));
        }
        if(mode==="normal" && sd>0.15){
          ctx.strokeStyle=c.primary;ctx.lineWidth=2.6;
          ctx.beginPath();
          var first=true;
          for(var s=0;s<=140;s++){
            var xv=rg.kMin-0.5+(s/140)*span;
            var yv=normPDF((xv-mu)/sd)/sd;
            if(first){ctx.moveTo(tx(xv),ty(yv));first=false;}else ctx.lineTo(tx(xv),ty(yv));
          }
          ctx.stroke();
        }else if(mode==="pois"){
          ctx.strokeStyle=c.primary;ctx.fillStyle=c.primary;ctx.lineWidth=2;
          ctx.beginPath();
          for(var kp=rg.kMin;kp<=rg.kMax;kp++){
            var pv=poisPMF(mu,kp);
            if(kp===rg.kMin) ctx.moveTo(tx(kp),ty(pv)); else ctx.lineTo(tx(kp),ty(pv));
          }
          ctx.stroke();
          for(var kd=rg.kMin;kd<=rg.kMax;kd++){
            var pvd=poisPMF(mu,kd);
            if(pvd<0.002 && span>30) continue;
            ctx.beginPath();ctx.arc(tx(kd),ty(pvd),span>35?2.5:3.4,0,Math.PI*2);ctx.fill();
          }
        }
      }

      var fx=tx(mu);
      if(fx>=padL && fx<=w-padR){
        ctx.fillStyle=c.mark;
        ctx.beginPath();ctx.moveTo(fx,baseY+1);ctx.lineTo(fx-6,baseY+11);ctx.lineTo(fx+6,baseY+11);ctx.closePath();ctx.fill();
      }
      ctx.font="700 11px system-ui,sans-serif";ctx.fillStyle=c.ink2;ctx.textAlign="center";
      var stepT=Math.max(1,Math.ceil(span/10));
      for(var kt=rg.kMin;kt<=rg.kMax;kt+=stepT){
        ctx.fillText(String(kt),tx(kt),baseY+24);
      }
      if((rg.kMax-rg.kMin)%stepT!==0 && rg.kMax-rg.kMin>2){
        ctx.fillText(String(rg.kMax),tx(rg.kMax),baseY+24);
      }
      ctx.textAlign="right";
      ctx.fillText(maxY.toFixed(2),padL-6,padT+8);
      ctx.fillText("0",padL-6,baseY);
    }

    function pickK(e){
      var r=cv.getBoundingClientRect();
      var n=Number(sN.value), p=Number(sP.value);
      var rg=viewRange(n,p);
      var span=Math.max(1,rg.kMax-rg.kMin+1);
      var padL=44, padR=20, pw=Math.max(20,r.width-padL-padR);
      var u=(e.clientX-r.left-padL)/pw;
      kPin=Math.max(0,Math.min(n,Math.round(rg.kMin-0.5+u*span)));
      draw();
    }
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
      pickK(e);
    },{passive:false});
    cv.addEventListener("pointermove",function(e){if(drag && e.pointerId===activePid){e.preventDefault();pickK(e);}},{passive:false});
    function stop(e){if(e && activePid!==null && e.pointerId!==activePid) return;drag=false;activePid=null;cv.style.cursor="grab";}
    cv.addEventListener("pointerup",stop);cv.addEventListener("pointercancel",stop);

    sN.addEventListener("input",function(){kPin=Math.round(Number(sN.value)*Number(sP.value));draw();});
    sP.addEventListener("input",function(){kPin=Math.round(Number(sN.value)*Number(sP.value));draw();});
    var mSeg=root.querySelector("[data-pbin-mode]");
    if(mSeg){
      mSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-mode]");
        if(!b) return;
        mode=b.getAttribute("data-mode");
        mSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        draw();
      });
    }
    root.querySelectorAll("[data-pbin-view]").forEach(function(btn){
      btn.addEventListener("click",function(){
        viewMode=btn.getAttribute("data-pbin-view");
        root.querySelectorAll("[data-pbin-view]").forEach(function(x){x.classList.toggle("is-on",x===btn);});
        draw();
      });
    });
    root.querySelectorAll("[data-pbin-jump]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var parts=btn.getAttribute("data-pbin-jump").split(",");
        sN.value=parts[0];sP.value=parts[1];
        kPin=Math.round(Number(parts[0])*Number(parts[1]));
        draw();
      });
    });
    redrawers.push(draw);
  });

  /* ── 6. Prob-Normal 固定数轴仿射变换画布（拖 μ 真平移，拖 σ 真伸缩，叠加 N(0,1) 虚影参照） ── */
  document.querySelectorAll('[data-fig-preset="prob-normal"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    var sMu=root.querySelector("[data-pn-mu]");
    var sSd=root.querySelector("[data-pn-sd]");
    var mode="interval";
    var xA=-1.0, xB=1.0, zCrit=1.96;
    var prevMu=Number(sMu.value);
    var dragWhich=null, activePid=null;
    var X_MIN=-10, X_MAX=10, Y_MAX=0.86;

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv), ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var mu=Number(sMu.value), sd=Number(sSd.value);
      root.querySelector("[data-pn-mu-val]").textContent=mu.toFixed(1);
      root.querySelector("[data-pn-sd-val]").textContent=sd.toFixed(1);

      var padL=36, padR=20, padT=22, padB=46;
      var pw=w-padL-padR, ph=h-padT-padB;
      var tx=function(x){return padL+((x-X_MIN)/(X_MAX-X_MIN))*pw;};
      var ty=function(d){return padT+ph-(d/Y_MAX)*ph;};
      var baseY=ty(0);
      var pdfAt=function(x){return normPDF((x-mu)/sd)/sd;};

      function fillSliceX(x1,x2,col,alpha){
        var lo=Math.max(X_MIN,Math.min(x1,x2)), hi=Math.min(X_MAX,Math.max(x1,x2));
        if(hi<=lo) return;
        ctx.beginPath();ctx.moveTo(tx(lo),baseY);
        var steps=72;
        for(var i=0;i<=steps;i++){
          var xv=lo+(i/steps)*(hi-lo);
          ctx.lineTo(tx(xv),ty(pdfAt(xv)));
        }
        ctx.lineTo(tx(hi),baseY);ctx.closePath();
        ctx.fillStyle=col;ctx.globalAlpha=alpha;ctx.fill();ctx.globalAlpha=1;
      }

      if(mode==="interval"){
        var loX=Math.min(xA,xB), hiX=Math.max(xA,xB);
        var loZ=(loX-mu)/sd, hiZ=(hiX-mu)/sd;
        fillSliceX(loX,hiX,c.accent,c.night?0.36:0.26);
        var prob=Math.max(0,Math.min(1,normCDF(hiZ)-normCDF(loZ)));
        root.querySelector("[data-pn-area-lbl]").textContent="区间面积 P(a ≤ X ≤ b)";
        root.querySelector("[data-pn-area]").textContent=(prob*100).toFixed(2)+"%";
        root.querySelector("[data-pn-xrange]").textContent="["+loX.toFixed(2)+", "+hiX.toFixed(2)+"]";
        root.querySelector("[data-pn-zrange]").textContent="["+loZ.toFixed(2)+", "+hiZ.toFixed(2)+"]";
      }else{
        var cutL=mu-zCrit*sd, cutR=mu+zCrit*sd;
        fillSliceX(X_MIN,cutL,c.primary,c.night?0.42:0.32);
        fillSliceX(cutR,X_MAX,c.primary,c.night?0.42:0.32);
        var alphaTail=Math.max(0,Math.min(1,2*(1-normCDF(zCrit))));
        root.querySelector("[data-pn-area-lbl]").textContent="双尾面积 α = P(|Z| > z)";
        root.querySelector("[data-pn-area]").textContent=(alphaTail*100).toFixed(2)+"%  (中间 "+((1-alphaTail)*100).toFixed(2)+"%)";
        root.querySelector("[data-pn-xrange]").textContent=cutL.toFixed(2)+" / "+cutR.toFixed(2);
        root.querySelector("[data-pn-zrange]").textContent="±"+zCrit.toFixed(2);
      }

      // 坐标轴（固定物理标尺 [-10, 10] 与固定纵轴 [0, 0.86]）
      ctx.strokeStyle=c.ink;ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(padL,baseY);ctx.lineTo(w-padR,baseY);ctx.moveTo(padL,padT);ctx.lineTo(padL,baseY);ctx.stroke();

      // 虚影参照：固定标准正态 N(0, 1)，直观对比平移 μ 与伸缩 σ 的仿射变换！
      ctx.save();
      ctx.strokeStyle=c.ink2;ctx.globalAlpha=c.night?0.42:0.35;ctx.lineWidth=1.8;ctx.setLineDash([5,4]);
      ctx.beginPath();
      for(var g0=0;g0<=140;g0++){
        var gx=X_MIN+(g0/140)*(X_MAX-X_MIN);
        var gy=normPDF(gx);
        if(g0===0) ctx.moveTo(tx(gx),ty(gy)); else ctx.lineTo(tx(gx),ty(gy));
      }
      ctx.stroke();
      ctx.restore();

      // 当前 N(μ, σ²) 实体钟形曲线
      ctx.strokeStyle=c.accent;ctx.lineWidth=2.8;
      ctx.beginPath();
      for(var k=0;k<=160;k++){
        var xv=X_MIN+(k/160)*(X_MAX-X_MIN);
        var px=tx(xv), py=ty(pdfAt(xv));
        if(k===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
      }
      ctx.stroke();

      // 可拖手柄竖线
      var handles=mode==="interval"?[xA,xB]:[mu-zCrit*sd,mu+zCrit*sd];
      handles.forEach(function(xh){
        var cl=Math.max(X_MIN,Math.min(X_MAX,xh));
        var hx=tx(cl), hy=ty(pdfAt(cl));
        ctx.strokeStyle=c.primary;ctx.lineWidth=2.2;
        ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx,baseY);ctx.stroke();
        ctx.fillStyle=c.primary;ctx.strokeStyle=c.ink;ctx.lineWidth=1.6;
        ctx.beginPath();ctx.arc(hx,hy,5.5,0,Math.PI*2);ctx.fill();ctx.stroke();
      });

      // 重心支点 △ 跟随 μ 真实左右移动 + 峰值连线
      var mx=tx(mu);
      ctx.strokeStyle=c.mark;ctx.globalAlpha=0.35;ctx.lineWidth=1.2;ctx.setLineDash([3,3]);
      ctx.beginPath();ctx.moveTo(mx,ty(pdfAt(mu)));ctx.lineTo(mx,baseY);ctx.stroke();
      ctx.setLineDash([]);ctx.globalAlpha=1;
      ctx.fillStyle=c.mark;
      ctx.beginPath();ctx.moveTo(mx,baseY+1);ctx.lineTo(mx-5.5,baseY+10);ctx.lineTo(mx+5.5,baseY+10);ctx.closePath();ctx.fill();

      // 固定物理 X 刻度 (-10 .. +10) + 纵轴密度刻度 (0 .. 0.80)
      ctx.font="700 11px system-ui,sans-serif";ctx.textAlign="center";
      for(var xt=-10;xt<=10;xt+=2){
        var pxT=tx(xt);
        ctx.strokeStyle=c.ink2;ctx.globalAlpha=0.4;ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(pxT,baseY-3);ctx.lineTo(pxT,baseY+4);ctx.stroke();
        ctx.globalAlpha=1;
        ctx.fillStyle=xt===0?c.accent:c.ink2;
        ctx.fillText(String(xt),pxT,baseY+22);
      }
      ctx.fillStyle=c.mark;
      ctx.fillText("μ="+mu.toFixed(1),mx,baseY+37);

      ctx.textAlign="right";ctx.fillStyle=c.ink2;
      ctx.fillText("0.80",padL-6,ty(0.80)+4);
      ctx.fillText("0.40",padL-6,ty(0.40)+4);
      ctx.fillText("0",padL-6,baseY);
    }

    function ptrToX(e){
      var r=cv.getBoundingClientRect();
      var padL=36, padR=20, pw=Math.max(20,r.width-padL-padR);
      var x=X_MIN+((e.clientX-r.left-padL)/pw)*(X_MAX-X_MIN);
      return Math.max(X_MIN+0.2,Math.min(X_MAX-0.2,x));
    }
    function applyX(x){
      var mu=Number(sMu.value), sd=Number(sSd.value);
      if(mode==="interval"){
        if(dragWhich==="a") xA=x; else xB=x;
      }else{
        zCrit=Math.max(0.15,Math.min(3.5,Math.abs(x-mu)/Math.max(0.1,sd)));
      }
      draw();
    }
    function prevent(e){e.preventDefault();}
    cv.addEventListener("touchstart",prevent,{passive:false});
    cv.addEventListener("touchmove",prevent,{passive:false});
    cv.addEventListener("selectstart",prevent);
    cv.addEventListener("contextmenu",prevent);
    cv.addEventListener("pointerdown",function(e){
      e.preventDefault();
      if(activePid!==null && activePid!==e.pointerId) return;
      activePid=e.pointerId;
      var x=ptrToX(e);
      if(mode==="interval") dragWhich=Math.abs(x-xA)<=Math.abs(x-xB)?"a":"b";
      else dragWhich="crit";
      cv.style.cursor="grabbing";
      if(cv.setPointerCapture) try{cv.setPointerCapture(e.pointerId);}catch(err){}
      applyX(x);
    },{passive:false});
    cv.addEventListener("pointermove",function(e){if(dragWhich && e.pointerId===activePid){e.preventDefault();applyX(ptrToX(e));}},{passive:false});
    function stop(e){if(e && activePid!==null && e.pointerId!==activePid) return;dragWhich=null;activePid=null;cv.style.cursor="grab";}
    cv.addEventListener("pointerup",stop);cv.addEventListener("pointercancel",stop);

    sMu.addEventListener("input",function(){
      var curMu=Number(sMu.value);
      var dMu=curMu-prevMu;
      prevMu=curMu;
      if(mode==="interval" && Math.abs(dMu)>1e-9){
        xA=Math.max(X_MIN+0.2,Math.min(X_MAX-0.2,xA+dMu));
        xB=Math.max(X_MIN+0.2,Math.min(X_MAX-0.2,xB+dMu));
      }
      draw();
    });
    sSd.addEventListener("input",draw);
    var mSeg=root.querySelector("[data-pnorm-mode]");
    if(mSeg){
      mSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-mode]");
        if(!b) return;
        mode=b.getAttribute("data-mode");
        mSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        draw();
      });
    }
    root.querySelectorAll("[data-pn-z]").forEach(function(btn){
      btn.addEventListener("click",function(){
        var mu=Number(sMu.value), sd=Number(sSd.value);
        var zv=Number(btn.getAttribute("data-pn-z"));
        xA=mu-zv*sd;xB=mu+zv*sd;zCrit=zv;
        draw();
      });
    });
    redrawers.push(draw);
  });

  function redrawAll(){redrawers.forEach(function(fn){fn();});}
  document.addEventListener("lab:theme",redrawAll);
  window.addEventListener("resize",redrawAll);
  setTimeout(redrawAll,50);
})();
`;
