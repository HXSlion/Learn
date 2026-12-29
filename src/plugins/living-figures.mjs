/* ============================================================
   Learn · L3 插件：参数化活几何插图引擎（Living Figures Spec v1.0）
   严格遵守 PLUGIN-PROTOCOL.md §五 6 条数学画布铁律：
     1. 动态视野边界（xLim/yLim/rLim 实时反推，宽屏零断线）
     2. 梯度向量切向（零坐标轴奇点，水平/竖直轴零跳变）
     3. 点击拖拽 + 松手固定（禁用无条件 hover 跟随，PC/iPad/手机一致）
     4. 高分屏 DPR 同步与 resize 重绘
     5. 全 6 套白昼/夜读主题色板响应（监听 lab:theme）
     6. 仅在声明 livingFigure 能力的学案页按需内联，受本课 figure 开关控制
   ============================================================ */

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// 在构建时执行同一套零基最小堆算法，为前进、回退和打印保留不可变快照。
function heapSteps(mode) {
  const a = mode === "floyd" ? [9, 5, 8, 6, 2, 4, 3] : [3, 5, 4, 9, 7, 8, 10];
  const steps = [];
  const record = (text, i, j) => steps.push({ text, i, j, heap: a.slice() });
  function swap(i, j) {
    [a[i], a[j]] = [a[j], a[i]];
    record(`交换下标 ${i} 和 ${j}。现在 ${a[j]} 到了 heap[${j}]。`, j, i);
  }
  function down(i) {
    while (2 * i + 1 < a.length) {
      const left = 2 * i + 1, right = left + 1;
      const child = right < a.length && a[right] < a[left] ? right : left;
      const choice = right < a.length ? `孩子 ${a[left]} 和 ${a[right]} 中选较小的 ${a[child]}` : `只有左孩子 ${a[left]}`;
      const stop = a[i] <= a[child];
      record(`${choice}。${a[i]} ${stop ? "≤" : ">"} ${a[child]}，${stop ? "停止下沉" : "下一步交换"}。`, i, child);
      if (stop) return;
      swap(i, child);
      i = child;
    }
    record(`${a[i]} 已到叶节点，停止下沉。`, i);
  }
  if (mode === "offer") {
    record("先找下一处空位。新元素 2 会成为 heap[3] 的左孩子。", 3);
    let i = a.push(2) - 1;
    record(`将 2 追加到 heap[${i}]，保持完全二叉树的形状。`, i);
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      record(`比较 ${a[i]} 与父节点 ${a[p]}。${a[i] < a[p] ? "孩子更小，下一步交换" : "父节点更小或相等，停止上浮"}。`, i, p);
      if (a[i] >= a[p]) break;
      swap(i, p);
      i = p;
    }
    record("2 到达堆顶，上浮结束。沿途每个父节点都不大于孩子。", i);
  } else if (mode === "poll") {
    record(`先取出最小值 ${a[0]}，再用末尾的 ${a.at(-1)} 补位。`, 0);
    a[0] = a.pop();
    record(`堆的长度减为 ${a.length}。从新堆顶 ${a[0]} 开始向下检查。`, 0);
    down(0);
  } else {
    const last = Math.floor(a.length / 2) - 1;
    record(`叶节点本身就是堆。从最后一个非叶节点 ⌊${a.length}/2⌋ − 1 = ${last} 开始。`, last);
    for (let i = last; i >= 0; i--) {
      record(`轮到 heap[${i}]。左右子树都已成堆，只需让 ${a[i]} 下沉。`, i);
      down(i);
    }
    record("建堆完成。约一半的节点是叶子，越高的节点越少，所有下沉距离之和为 O(n)。", 0);
  }
  return steps;
}

function installBinaryHeap(root) {
  const $ = selector => root.querySelector(selector);
  const scenes = JSON.parse($("[data-heap-steps]").textContent);
  const tree = $(".heap-tree"), cells = $(".heap-array");
  let mode = "offer", index = 0, selected = null;
  const parent = i => Math.floor((i - 1) / 2);
  function draw() {
    const steps = scenes[mode], frame = steps[index], a = frame.heap;
    const i = selected ?? frame.i, p = parent(i), l = 2 * i + 1, r = l + 1;
    const marked = k => k === i ? "is-current" : (selected === null ? k === frame.j : [p,l,r].includes(k)) ? "is-related" : "";
    const coords = a.map((_, k) => {
      const level = Math.floor(Math.log2(k + 1)), first = 2 ** level;
      return { x: 480 * (k + 1.5 - first) / first, y: 30 + 76 * level };
    });
    const edges = coords.slice(1).map(({x,y}, k) => {
      const from = parent(k + 1), start = coords[from];
      const hot = (from === i && marked(k+1)) || (k+1 === i && marked(from));
      return `<path class="${hot ? "is-active" : ""}" d="M${start.x},${start.y} Q${x},${start.y + 24} ${x},${y}"/>`;
    });
    tree.setAttribute("viewBox", mode === "offer" ? "0 0 480 290" : "0 0 480 216");
    const preview = mode === "offer" && index === 0
      ? '<path d="M60 204 L30 256" stroke-dasharray="4 4"/><text x="76" y="265" class="heap-index">插入 2</text>' : "";
    tree.innerHTML = preview + edges.join("") + coords.map(({x,y}, k) =>
      `<g transform="translate(${x} ${y})" data-heap-index="${k}" class="${marked(k)}" role="button" aria-label="heap[${k}] = ${a[k]}">
        <circle r="22"/><text y="7">${a[k]}</text><text class="heap-index" y="-7" x="${x < 240 ? 39 : -39}">[${k}]</text>
      </g>`).join("");
    // 数组格兼作键盘入口，检查父子关系时保留焦点。
    if (cells.children.length !== a.length) {
      cells.innerHTML = a.map((_, k) => `<button type="button" data-heap-index="${k}"><small>[${k}]</small><span></span></button>`).join("");
    }
    Array.from(cells.children).forEach((cell,k) => {
      cell.className = marked(k);
      cell.lastElementChild.textContent = a[k];
      cell.setAttribute("aria-pressed", String(k === selected));
      cell.setAttribute("aria-label", `heap[${k}] = ${a[k]}`);
    });
    const at = k => a[k] == null ? "无" : `[${k}] = ${a[k]}`;
    $(".heap-relations").textContent = `当前 ${at(i)}　父 ${at(p)}　左 ${at(l)}　右 ${at(r)}`;
    $(".heap-step").textContent = `${index+1} / ${steps.length}　${frame.text}`;
    $("[data-heap-prev]").disabled = index === 0;
    $("[data-heap-next]").disabled = index === steps.length - 1;
    root.querySelectorAll("[data-heap-mode]").forEach(btn => {
      const active = btn.dataset.heapMode === mode;
      btn.classList.toggle("is-on", active);
      btn.setAttribute("aria-pressed",String(active));
    });
  }
  root.addEventListener("click", e => {
    const btn = e.target.closest("button,[data-heap-index]");
    if (!btn) return;
    if (btn.hasAttribute("data-heap-index")) {
      const k = Number(btn.dataset.heapIndex);
      selected = selected === k ? null : k;
    } else {
      selected = null;
      if (btn.dataset.heapMode) mode = btn.dataset.heapMode;
      if (btn.hasAttribute("data-heap-prev")) index--;
      else if (btn.hasAttribute("data-heap-next")) index++;
      else index = 0;
    }
    draw();
  });
  draw();
  // A4 与导出图片共用首帧快照，切换场景不会把建堆中间态当作合法堆。
  const column = document.querySelector("#mv-print .a4-col-l");
  if (column) {
    const block = document.createElement("div");
    block.className = "a4-block heap-static";
    block.dataset.pluginSlot = "figure";
    const snapshot = tree.cloneNode(true);
    snapshot.setAttribute("viewBox","0 0 480 216");
    snapshot.querySelectorAll(":scope > .heap-index,[stroke-dasharray]").forEach(el => el.remove());
    snapshot.querySelectorAll("g").forEach(g => {
      g.removeAttribute("role");
      g.removeAttribute("data-heap-index");
      g.removeAttribute("class");
    });
    block.innerHTML = "<b>最小堆与层序数组</b>";
    block.append(snapshot);
    const note = document.createElement("p");
    note.textContent = "heap = [" + scenes.offer[0].heap.join(", ") + "]。插入 2 后沿下标 7 → 3 → 1 → 0 上浮。";
    block.append(note);
    column.prepend(block);
  }
}

export const BINARY_HEAP_JS = `document.querySelectorAll('[data-fig-preset="binaryHeap"]').forEach(${installBinaryHeap.toString()});`;

export const LIVING_FIGURES_CSS = `
.fig-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px 22px;margin:20px 0;
}
.fig-head{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:14px;
}
.fig-head h2{margin:0;font-size:19px}
.fig-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,.65fr);gap:16px;align-items:start}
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
  align-self:start;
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
.heap-views{max-width:540px;margin:0 auto;color:var(--ink)}
.heap-tree{display:block;width:100%;font:800 22px var(--round);text-anchor:middle;fill:var(--ink)}
.heap-tree path{fill:none;stroke:var(--ink2);stroke-width:1.6}
.heap-tree path.is-active{stroke:var(--accent);stroke-width:4}
.heap-tree g{cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}
.heap-figure .fig-chip-btn{min-height:34px}
.heap-static .heap-tree{--ink:#111;--ink2:#333;--lab-surface:white;--line:#111;pointer-events:none}
.heap-tree circle{fill:var(--lab-surface);stroke:var(--line);stroke-width:2}
.heap-tree .heap-index{font:700 15px monospace;fill:var(--ink2);paint-order:stroke;stroke:var(--lab-surface);stroke-width:4px}
.heap-array{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:3px}
.heap-array button{background:var(--lab-surface);border:2px solid var(--lab-border-soft);border-radius:8px;font:750 16px/1.5 monospace;color:var(--ink);padding:5px 0;cursor:pointer}
.heap-array small{display:block;font:700 11px/1.4 monospace}
.heap-tree .is-current circle,.heap-array .is-current{fill:var(--night-pill-bg,var(--accent));background:var(--night-pill-bg,var(--accent));stroke:var(--accent);border-color:var(--accent)}
.heap-tree .is-current,.heap-array .is-current{fill:var(--on-accent);color:var(--on-accent)}
.heap-tree .is-related circle,.heap-array .is-related{fill:var(--primary-bg);stroke:var(--accent);stroke-width:4;border-color:var(--accent);background:var(--primary-bg)}
.heap-relations{margin:10px 0;font:700 13px/1.65 var(--sans);font-variant-numeric:tabular-nums}
.heap-step{line-height:1.65;min-height:3.3em}
.heap-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.heap-actions button:disabled{opacity:.45;cursor:default}
.heap-actions [data-heap-reset]{margin-left:auto}
@media print{
  .heap-figure{break-inside:avoid}
  .heap-figure .heap-actions,.heap-figure .fig-preset-row,.heap-figure .heap-help{display:none}
  .heap-tree .is-current circle,.heap-array .is-current{fill:white;background:white;stroke-width:4}
  .heap-tree .is-current,.heap-array .is-current{fill:#111;color:#111}
}
@media (max-width:900px){.fig-grid{grid-template-columns:minmax(0,1fr)}.fig-canvas-wrap{height:260px}}
@media (max-width:560px){.fig-card{padding:16px 14px}.fig-seg button{padding:6px 9px;font-size:11.5px}}
@media print{.fig-canvas-wrap{break-inside:avoid}}
`;

export function renderLivingFigure(cfg, { K, rich }) {
  if (!cfg || !cfg.preset) return "";
  const preset = cfg.preset;

  if (preset === "binaryHeap") {
    const scenes = Object.fromEntries(["offer","poll","floyd"].map(mode => [mode,heapSteps(mode)]));
    return `<section class="fig-card heap-figure" data-plugin-slot="figure" data-fig-preset="binaryHeap">
      <div class="fig-head"><h2>${esc(cfg.title)}</h2>
        <div class="fig-preset-row" role="group" aria-label="最小堆操作">
          <button type="button" class="fig-chip-btn" data-heap-mode="offer">offer(2) 上浮</button>
          <button type="button" class="fig-chip-btn" data-heap-mode="poll">poll() 下沉</button>
          <button type="button" class="fig-chip-btn" data-heap-mode="floyd">Floyd 建堆 O(n)</button>
        </div>
      </div>
      <div class="heap-views">
        <svg class="heap-tree" viewBox="0 0 480 290" aria-label="完全二叉树，方括号内为数组下标"></svg>
        <div class="heap-array" role="group" aria-label="heap 数组"></div>
        <div class="heap-relations" aria-live="polite"></div>
      </div>
      <div class="fig-panel">
        <div class="heap-step" aria-live="polite"></div>
        <div class="heap-actions">
          <button type="button" class="lab-btn is-ghost" data-heap-prev>上一步</button>
          <button type="button" class="lab-btn is-accent" data-heap-next>下一步</button>
          <button type="button" class="lab-btn is-ghost" data-heap-reset>重置</button>
        </div>
      </div>
      <div class="fig-legend"><span class="heap-help">点树节点或数组格查看父子关系，再点一次返回当前步骤。</span>
        <span>非根节点的父下标 ${K("\\lfloor(i-1)/2\\rfloor", false)}</span>
        <span>左右孩子 ${K("2i+1,\\ 2i+2", false)}，越界即不存在。</span>
      </div>
      <script type="application/json" data-heap-steps>${JSON.stringify(scenes).replace(/</g, "\\u003c")}</script>
    </section>`;
  }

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
            <div class="fig-kpi-box"><small>原族斜率 m₁</small><b data-orth-m1>-1.00</b></div>
            <div class="fig-kpi-box"><small>正交斜率 m₂</small><b data-orth-m2>1.00</b></div>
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

  if (preset === "bio-membrane") {
    const defFluid = Number(cfg.defaultFluidity ?? 55);
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="bio-membrane">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "交互生物图 · 流动镶嵌模型与跨膜运输")}</div>
          <h2>${rich(cfg.title || "细胞膜与渗透压：切换胞外渗度、膜流动性与转运蛋白，看水与溶质怎么走")}</h2>
        </div>
        <div class="fig-seg" data-bm-mode data-slide-group data-slide-clip role="group" aria-label="切换跨膜运输模式">
          <button type="button" class="is-on" data-press data-mode="osmosis">水渗透 Osmosis</button>
          <button type="button" data-press data-mode="facilitated">通道扩散 Facilitated</button>
          <button type="button" data-press data-mode="active">ATP 主动泵 Active</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>磷脂双分子层与跨膜蛋白</span>
            <span><i style="background:var(--primary)"></i>溶质颗粒 / ATP 供能标记</span>
            <span><i style="background:var(--ink2);opacity:.65"></i>水分子净流向（从高自由水 → 低自由水）</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div class="fig-ctl">
              <label>胞外溶液渗度（Tonicity） <b data-bm-ton-lbl>等渗 Isotonic</b></label>
              <div class="fig-preset-row" data-bm-ton>
                <button type="button" class="fig-chip-btn" data-press data-ton="hypo">低渗 Hypotonic</button>
                <button type="button" class="fig-chip-btn is-on" data-press data-ton="iso">等渗 Isotonic</button>
                <button type="button" class="fig-chip-btn" data-press data-ton="hyper">高渗 Hypertonic</button>
              </div>
            </div>
            <div class="fig-ctl" style="margin-top:10px">
              <label>不饱和尾链比例（膜流动性） <b data-bm-fl-val>${defFluid}%</b></label>
              <input data-bm-fl type="range" min="15" max="90" step="5" value="${esc(defFluid)}">
            </div>
            <div class="fig-warn-note" data-bm-note>等渗环境中进出细胞的水速率相等，净水流量为零。</div>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok"><small data-bm-flux-lbl>水分子净流向</small><b data-bm-flux>双向平衡</b></div>
            <div class="fig-kpi-box"><small>耗能与梯度</small><b data-bm-energy>被动 · 零 ATP</b></div>
            <div class="fig-kpi-box"><small>动物细胞状态</small><b data-bm-animal>Normal 正常</b></div>
            <div class="fig-kpi-box"><small>植物细胞状态</small><b data-bm-plant>Flaccid 萎蔫</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  if (preset === "bio-punnett") {
    const defRf = Number(cfg.defaultRf ?? 18);
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="bio-punnett">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "交互生物图 · 孟德尔遗传与基因连锁模拟器")}</div>
          <h2>${rich(cfg.title || "亲手切换杂交模型与重组率 RF，直看配子网格、后代表型比例与图距（cM）")}</h2>
        </div>
        <div class="fig-seg" data-bp-mode data-slide-group data-slide-clip role="group" aria-label="切换遗传杂交模式">
          <button type="button" class="is-on" data-press data-mode="mono">单性状 3:1</button>
          <button type="button" class="fig-chip-tab" data-press data-mode="di">双性状 9:3:3:1</button>
          <button type="button" data-press data-mode="xlinked">伴 X 正反交</button>
          <button type="button" data-press data-mode="linkage">连锁重组 RF</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>显性 / 亲本型配子与后代</span>
            <span><i style="background:var(--primary)"></i>隐性 / 重组型（Crossover）后代</span>
            <span><i style="background:var(--ink2);opacity:.65"></i>比例分布与遗传图距读数</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div class="smooth-fold is-open" data-bp-sub-wrap>
              <div class="smooth-fold-in">
                <div class="fig-ctl">
                  <label>杂交子模式 <b data-bp-sub-lbl>杂合自交 Pp × Pp</b></label>
                  <div class="fig-preset-row" data-bp-sub>
                    <button type="button" class="fig-chip-btn is-on" data-press data-sub="a">杂合自交</button>
                    <button type="button" class="fig-chip-btn" data-press data-sub="b">隐性测交</button>
                  </div>
                </div>
              </div>
            </div>
            <div class="smooth-fold" data-bp-rf-wrap>
              <div class="smooth-fold-in">
                <div class="fig-ctl" style="margin-top:4px">
                  <label>重组率 RF（图距 cM） <b data-bp-rf-val>${defRf}%（${defRf} cM）</b></label>
                  <input data-bp-rf type="range" min="0" max="50" step="2" value="${esc(defRf)}">
                </div>
              </div>
            </div>
            <div class="fig-warn-note" data-bp-note>单性状杂合自交 Pp × Pp：配子分离定律产出基因型 1:2:1、表型 3 紫 : 1 白。</div>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok"><small>亲本组合</small><b data-bp-cross>Pp × Pp</b></div>
            <div class="fig-kpi-box"><small>表型比例</small><b data-bp-ratio>3 : 1</b></div>
            <div class="fig-kpi-box"><small>重组 / 变异性</small><b data-bp-extra>1:2:1 基因型</b></div>
            <div class="fig-kpi-box"><small>判断结论</small><b data-bp-verdict>完全显性分离</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  if (preset === "bio-dogma") {
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="bio-dogma">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "交互生物图 · 中心法则与点突变模拟器")}</div>
          <h2>${rich(cfg.title || "亲手切换突变或直接点击 DNA 模板链碱基，实时观察 mRNA 密码子与多肽链结局")}</h2>
        </div>
        <div class="fig-seg" data-bd-mode data-slide-group data-slide-clip role="group" aria-label="切换中心法则突变预设">
          <button type="button" class="is-on" data-press data-mode="wt">野生型 WT</button>
          <button type="button" data-press data-mode="silent">同义 Silent</button>
          <button type="button" data-press data-mode="missense">错义 Missense</button>
          <button type="button" data-press data-mode="nonsense">无义 Nonsense</button>
          <button type="button" data-press data-mode="frameshift">移码 Frameshift</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>正常未变碱基 / 氨基酸</span>
            <span><i style="background:var(--primary)"></i>突变位点 / 移码受累区（点击模板链碱基可自由改碱基！）</span>
            <span><i style="background:var(--ink2);opacity:.7"></i>终止密码子 STOP（释放因子截断）</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div class="fig-ctl">
              <label>自定义微操作 <b data-bd-hint>点击图中任意模板碱基可循环替换为 A/T/C/G</b></label>
              <div class="fig-preset-row" data-bd-ops>
                <button type="button" class="fig-chip-btn" data-press data-op="ins">+1 碱基插入</button>
                <button type="button" class="fig-chip-btn" data-press data-op="del">−1 碱基缺失</button>
                <button type="button" class="fig-chip-btn" data-press data-op="reset">复位 WT</button>
              </div>
            </div>
            <div class="fig-warn-note" data-bd-note>野生型 WT：模板链 3'→5' 转录出 mRNA 5'→3'（与编码链仅 T↔U 互换），翻译出完整 4 肽后在 UAA 正常终止。</div>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box is-ok" data-bd-type-box><small>突变类型</small><b data-bd-type>野生型 WT</b></div>
            <div class="fig-kpi-box"><small>多肽序列</small><b data-bd-pep>Met-Lys-Phe-Gly</b></div>
            <div class="fig-kpi-box"><small>肽链长度</small><b data-bd-len>4 aa（正常）</b></div>
            <div class="fig-kpi-box"><small>蛋白功能判定</small><b data-bd-impact>结构完整</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  if (preset === "bio-operon") {
    return `<section class="fig-card" data-plugin-slot="figure" data-fig-preset="bio-operon">
      <div class="fig-head">
        <div>
          <div class="lbl" style="margin-bottom:2px">${esc(cfg.label || "交互生物图 · 原核 lac / trp 操纵子与突变体逻辑开关")}</div>
          <h2>${rich(cfg.title || "亲手拨动乳糖/葡萄糖/色氨酸与考题突变体，直看阻遏蛋白、CAP 与 RNA 聚合酶命运")}</h2>
        </div>
        <div class="fig-seg" data-bo-mode data-slide-group data-slide-clip role="group" aria-label="切换操纵子类型">
          <button type="button" class="is-on" data-press data-mode="lac">lac 诱导型操纵子</button>
          <button type="button" data-press data-mode="trp">trp 阻遏型操纵子</button>
        </div>
      </div>
      <div class="fig-grid">
        <div>
          <div class="fig-canvas-wrap"><canvas data-fig-canvas></canvas></div>
          <div class="fig-legend">
            <span><i style="background:var(--accent)"></i>CAP–cAMP 正向油门 / 活跃转录 mRNA</span>
            <span><i style="background:var(--primary)"></i>阻遏蛋白（Repressor）堵住 Operator</span>
            <span><i style="background:var(--ink2);opacity:.7"></i>RNA 聚合酶（RNA Polymerase）</span>
          </div>
        </div>
        <div class="fig-panel">
          <div>
            <div data-bo-lac-wrap>
              <div class="fig-ctl">
                <label>环境营养条件（可自由组合 2×2）</label>
                <div class="fig-preset-row" data-bo-lac-env>
                  <button type="button" class="fig-chip-btn" data-press data-toggle="lactose">乳糖 Lactose：无</button>
                  <button type="button" class="fig-chip-btn is-on" data-press data-toggle="glucose">葡萄糖 Glucose：低（高 cAMP）</button>
                </div>
              </div>
            </div>
            <div data-bo-trp-wrap style="display:none">
              <div class="fig-ctl">
                <label>胞内色氨酸水平（Corepressor）</label>
                <div class="fig-preset-row" data-bo-trp-env>
                  <button type="button" class="fig-chip-btn is-on" data-press data-trp="low">色氨酸缺乏 (ON)</button>
                  <button type="button" class="fig-chip-btn" data-press data-trp="high">色氨酸过量 (OFF)</button>
                </div>
              </div>
            </div>
            <div class="fig-ctl" style="margin-top:8px">
              <label>基因型 / 考题突变体</label>
              <div class="fig-preset-row" data-bo-mut>
                <button type="button" class="fig-chip-btn is-on" data-press data-mut="wt">WT 野生型</button>
                <button type="button" class="fig-chip-btn" data-press data-mut="repless">阻遏失活 (I⁻/R⁻)</button>
                <button type="button" class="fig-chip-btn" data-press data-mut="oc">操纵区突变 (Oᶜ)</button>
                <button type="button" class="fig-chip-btn" data-press data-mut="super" data-bo-lac-only>超阻遏 (Iˢ)</button>
              </div>
            </div>
            <div class="fig-warn-note" data-bo-note>无乳糖时，活性 LacI 阻遏蛋白牢牢锁住 Operator，挡住 RNA 聚合酶前进 → 操纵子关闭（省能量）。</div>
          </div>
          <div class="fig-kpi">
            <div class="fig-kpi-box" data-bo-rate-box><small>转录水平</small><b data-bo-rate>OFF（关闭）</b></div>
            <div class="fig-kpi-box"><small>负调控 · Repressor</small><b data-bo-neg>结合 Operator</b></div>
            <div class="fig-kpi-box"><small>正调控 · CAP-cAMP</small><b data-bo-pos>已结合（高 cAMP）</b></div>
            <div class="fig-kpi-box"><small>考题核心结论</small><b data-bo-verdict>默认关闭省能</b></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  return "";
}

export const LIVING_FIGURES_JS = `
(function(){
  var courseId=window.__LEARN_META?.courseId;
  var enabled, stoppers=[], redrawers=[];
  function syncVisibility(plugins){
    var on=plugins.figure!==false;
    if(enabled===on) return;
    enabled=on;
    document.querySelectorAll('[data-plugin-slot="figure"]').forEach(function(el){
      el.classList.toggle("is-plugin-off",!on);
    });
    if(on) redrawAll();
    else stoppers.forEach(function(stop){stop();});
  }
  syncVisibility(window.LearnStore.getPlugins(courseId));
  window.LearnStore.watchPlugins(courseId,syncVisibility);

  var printMedia=window.matchMedia("print");
  var printing=printMedia.matches;
  var pane=document.getElementById("mv-scroll");
  function colors(){
    var cs=getComputedStyle(printing && pane ? pane : document.body);
    return {
      ink:cs.getPropertyValue("--ink").trim()||"#1D1B3A",
      ink2:cs.getPropertyValue("--ink2").trim()||"#5D5A82",
      accent:cs.getPropertyValue("--accent").trim()||"#15776F",
      primary:cs.getPropertyValue("--primary").trim()||"#FF6A3D",
      mark:cs.getPropertyValue("--xa-mark").trim()||"#B5322A",
      surface:cs.getPropertyValue("--lab-surface").trim()||"#FFFFFF",
      border:cs.getPropertyValue("--lab-border-soft").trim()||"rgba(29,27,58,.18)",
      night:!printing && document.body.classList.contains("xa-night")
    };
  }
  function fitCanvas(cv){
    // beforeprint 可能早于打印样式生效。未展开的宿主也须留有可直接印刷的首帧。
    var w=cv.clientWidth, h=cv.clientHeight;
    if(!w || !h){w=680;h=260;}
    var dpr=Math.min(Math.max(window.devicePixelRatio||1,1),2);
    cv.width=Math.floor(w*dpr);
    cv.height=Math.floor(h*dpr);
    var ctx=cv.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);
    return {ctx:ctx,w:w,h:h};
  }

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

  /* ── 7. 生物交互图 · 细胞膜流动镶嵌与跨膜运输 (bio-membrane) ── */
  document.querySelectorAll('[data-fig-preset="bio-membrane"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    var sFl=root.querySelector("[data-bm-fl]");
    if(!cv || !sFl) return;
    var ctx=cv.getContext("2d");
    var mode="osmosis", ton="iso", phase=0, rafId=null, lastTs=0;

    function updateReadout(){
      var fl=Number(sFl.value);
      var flEl=root.querySelector("[data-bm-fl-val]");
      if(flEl) flEl.textContent=fl+"%";
      var tonMap={
        hypo:{lbl:"低渗 Hypotonic",flux:"净流入细胞 ↓",animal:"Lysed 胀破溶血",plant:"Turgid 膨胀最佳",
          note:"胞外溶质浓度更低（自由水更多），水经水通道蛋白（aquaporin）净流入细胞：动物细胞缺细胞壁会胀破（lysed），植物细胞则因细胞壁顶住呈最佳膨胀态（turgid）。"},
        iso:{lbl:"等渗 Isotonic",flux:"双向动态平衡 ⇅",animal:"Normal 形态正常",plant:"Flaccid 软塌萎蔫",
          note:"胞内外非穿透溶质浓度相等，水分子仍高速双向跨膜但净流量为 0：动物细胞最舒适，植物细胞因缺乏膨压而变软（flaccid）。"},
        hyper:{lbl:"高渗 Hypertonic",flux:"净流出细胞 ↑",animal:"Shriveled 皱缩",plant:"Plasmolyzed 质壁分离",
          note:"胞外溶质浓度更高（自由水更少），水净流出细胞：动物细胞失水皱缩（shriveled），植物原生质体收缩与细胞壁分离（plasmolysis）。"}
      };
      var info=tonMap[ton]||tonMap.iso;
      var tonLbl=root.querySelector("[data-bm-ton-lbl]");
      var fluxLbl=root.querySelector("[data-bm-flux-lbl]");
      var fluxEl=root.querySelector("[data-bm-flux]");
      var aniEl=root.querySelector("[data-bm-animal]");
      var pltEl=root.querySelector("[data-bm-plant]");
      var engEl=root.querySelector("[data-bm-energy]");
      var noteEl=root.querySelector("[data-bm-note]");
      if(tonLbl) tonLbl.textContent=info.lbl;
      if(aniEl) aniEl.textContent=info.animal;
      if(pltEl) pltEl.textContent=info.plant;
      if(mode==="active"){
        if(fluxLbl) fluxLbl.textContent="离子/溶质净流向";
        if(fluxEl) fluxEl.textContent="逆梯度泵出 ↑";
        if(engEl) engEl.textContent="主动 · 消耗 ATP";
        if(noteEl){
          noteEl.classList.add("is-hot");
          noteEl.textContent="主动运输（如 Na+/K+ 泵：3 Na+ 出、2 K+ 进）消耗 ATP 水解释放的能量，将溶质从低浓度逆着电化学梯度泵向高浓度，维持膜电位！";
        }
      }else if(mode==="facilitated"){
        if(fluxLbl) fluxLbl.textContent="溶质净流向";
        if(fluxEl) fluxEl.textContent=ton==="hyper"?"顺梯度入胞 ↓":(ton==="hypo"?"顺梯度出胞 ↑":"双向平衡 ⇅");
        if(engEl) engEl.textContent="被动 · 蛋白通道";
        if(noteEl){
          noteEl.classList.remove("is-hot");
          noteEl.textContent="易化扩散（Facilitated Diffusion）仍顺浓度梯度、零 ATP 消耗，只是极性分子/离子无法穿过疏水尾链，需要通道蛋白或载体蛋白帮忙。"+(fl<35?"（当前饱和尾链偏高，膜排列紧实、流动性偏低。）":(fl>75?"（当前不饱和顺式双键弯曲多，膜流动性高！）":""));
        }
      }else{
        if(fluxLbl) fluxLbl.textContent="水分子净流向";
        if(fluxEl) fluxEl.textContent=info.flux;
        if(engEl) engEl.textContent="被动 · 零 ATP";
        if(noteEl){
          noteEl.classList.toggle("is-hot",ton!=="iso");
          noteEl.textContent=info.note+(fl<35?" 当前饱和尾链多、排列紧密，低温下易变粘稠。":(fl>75?" 当前不饱和尾链顺式双键弯曲多，可防止膜在低温下凝固！":""));
        }
      }
    }

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var dim=fitCanvas(cv);
      ctx=dim.ctx;
      var W=dim.w, H=dim.h, c=colors();
      var fl=Number(sFl.value);
      var kink=(fl-15)/75;
      ctx.clearRect(0,0,W,H);

      var midY=H*0.50;
      var headR=7.2;
      var tailLen=26;
      var topHeadY=midY-tailLen-headR*0.6;
      var botHeadY=midY+tailLen+headR*0.6;
      var gapW=mode==="active"?54:46;
      var cx=W*0.50;

      // Zone labels
      ctx.fillStyle=c.ink2;ctx.font="800 11.5px system-ui,sans-serif";ctx.textAlign="left";
      ctx.fillText("EXTRACELLULAR 胞外液（"+(ton==="hypo"?"低溶质":ton==="hyper"?"高溶质":"等渗")+"）",12,18);
      ctx.fillText("CYTOPLASM 胞内细胞质",12,H-10);

      // Hydrophobic core subtle band
      ctx.fillStyle=c.accent;ctx.globalAlpha=c.night?0.09:0.06;
      ctx.fillRect(0,topHeadY+headR,W,(botHeadY-headR)-(topHeadY+headR));
      ctx.globalAlpha=1;

      // Phospholipids left & right of protein channel
      var step=17.5+kink*5.5;
      for(var x=14;x<W-10;x+=step){
        if(Math.abs(x-cx)<gapW*0.58) continue;
        var sway=Math.sin(phase*1.6+x*0.09)*(1.2+kink*2.4);
        // Top leaflet
        ctx.strokeStyle=c.ink2;ctx.lineWidth=1.5;ctx.globalAlpha=0.7;
        ctx.beginPath();
        ctx.moveTo(x-2.6,topHeadY+headR-1);
        ctx.lineTo(x-2.6+sway*0.4,topHeadY+headR+tailLen*0.5);
        ctx.lineTo(x-2.6+sway,topHeadY+headR+tailLen);
        ctx.moveTo(x+2.6,topHeadY+headR-1);
        ctx.lineTo(x+2.6+kink*4.6+sway*0.4,topHeadY+headR+tailLen*0.5);
        ctx.lineTo(x+2.6+kink*1.8+sway,topHeadY+headR+tailLen);
        ctx.stroke();
        // Bottom leaflet
        ctx.beginPath();
        ctx.moveTo(x-2.6,botHeadY-headR+1);
        ctx.lineTo(x-2.6-sway*0.4,botHeadY-headR-tailLen*0.5);
        ctx.lineTo(x-2.6-sway,botHeadY-headR-tailLen);
        ctx.moveTo(x+2.6,botHeadY-headR+1);
        ctx.lineTo(x+2.6-kink*4.6-sway*0.4,botHeadY-headR-tailLen*0.5);
        ctx.lineTo(x+2.6-kink*1.8-sway,botHeadY-headR-tailLen);
        ctx.stroke();
        // Polar heads
        ctx.globalAlpha=1;
        ctx.fillStyle=c.accent;ctx.strokeStyle=c.ink;ctx.lineWidth=1.2;
        ctx.beginPath();ctx.arc(x,topHeadY,headR,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.beginPath();ctx.arc(x,botHeadY,headR,0,Math.PI*2);ctx.fill();ctx.stroke();
      }

      // Transmembrane protein (Aquaporin / Channel / ATP Pump)
      var pH=(botHeadY-topHeadY)+24;
      var pTop=midY-pH/2;
      var sideW=14;
      ctx.fillStyle=mode==="active"?c.primary:c.accent;
      ctx.globalAlpha=c.night?0.34:0.22;
      ctx.beginPath();ctx.roundRect(cx-gapW/2,pTop,sideW,pH,7);ctx.fill();
      ctx.beginPath();ctx.roundRect(cx+gapW/2-sideW,pTop,sideW,pH,7);ctx.fill();
      ctx.globalAlpha=1;
      ctx.strokeStyle=mode==="active"?c.primary:c.accent;ctx.lineWidth=2.2;
      ctx.beginPath();ctx.roundRect(cx-gapW/2,pTop,sideW,pH,7);ctx.stroke();
      ctx.beginPath();ctx.roundRect(cx+gapW/2-sideW,pTop,sideW,pH,7);ctx.stroke();

      // Solute particles top & bottom
      var topCount=ton==="hypo"?5:(ton==="hyper"?24:13);
      var botCount=13;
      ctx.fillStyle=c.primary;
      for(var i=0;i<topCount;i++){
        var sx=((i*73+29)%100)/100*(W-36)+18+Math.sin(phase*0.9+i)*4;
        var sy=28+((i*41+17)%100)/100*(topHeadY-46)+Math.cos(phase*0.8+i)*3;
        ctx.globalAlpha=0.82;
        ctx.beginPath();ctx.arc(sx,sy,3.6,0,Math.PI*2);ctx.fill();
      }
      for(var j=0;j<botCount;j++){
        var bx=((j*67+19)%100)/100*(W-36)+18+Math.cos(phase*0.9+j)*4;
        var by=botHeadY+20+((j*37+13)%100)/100*(H-botHeadY-42)+Math.sin(phase*0.8+j)*3;
        ctx.globalAlpha=0.82;
        ctx.beginPath();ctx.arc(bx,by,3.6,0,Math.PI*2);ctx.fill();
      }

      // Flux molecules + arrow inside channel
      var dir=0; // 1 = down into cell, -1 = up out of cell, 0 = balanced
      if(mode==="active") dir=-1;
      else if(mode==="osmosis") dir=ton==="hypo"?1:(ton==="hyper"?-1:0);
      else dir=ton==="hyper"?1:(ton==="hypo"?-1:0);

      ctx.globalAlpha=1;
      var flowCol=mode==="osmosis"?c.ink2:c.primary;
      for(var k=0;k<3;k++){
        var frac=((phase*0.45+k/3)%1);
        var py=dir===1?(pTop-8+frac*(pH+16)):(dir===-1?(pTop+pH+8-frac*(pH+16)):(midY+Math.sin(phase*2+k*2.1)*22));
        ctx.fillStyle=flowCol;
        ctx.beginPath();ctx.arc(cx,py,mode==="osmosis"?4.2:5,0,Math.PI*2);ctx.fill();
      }

      // Channel label & ATP badge
      ctx.fillStyle=c.ink;ctx.font="800 11px system-ui,sans-serif";ctx.textAlign="center";
      var pLbl=mode==="active"?"Na+/K+ ATP 泵":(mode==="facilitated"?"载体/通道蛋白":"水通道 Aquaporin");
      ctx.fillText(pLbl,cx,pTop-8);
      if(mode==="active"){
        ctx.fillStyle=c.primary;ctx.font="800 11px ui-monospace,monospace";
        ctx.fillText("ATP → ADP + Pi",cx+gapW*0.95,botHeadY+22);
      }
      if(dir!==0){
        var ay1=dir===1?midY-18:midY+18, ay2=dir===1?midY+18:midY-18;
        ctx.strokeStyle=flowCol;ctx.lineWidth=2.6;
        ctx.beginPath();ctx.moveTo(cx+gapW*0.75,ay1);ctx.lineTo(cx+gapW*0.75,ay2);ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx+gapW*0.75-5,ay2-dir*6);ctx.lineTo(cx+gapW*0.75,ay2);ctx.lineTo(cx+gapW*0.75+5,ay2-dir*6);
        ctx.stroke();
      }
    }

    var inView=!window.IntersectionObserver, away=false, firstFrame=true;
    var reduceMotion=window.matchMedia("(prefers-reduced-motion:reduce)");
    function stop(){
      if(rafId!==null) cancelAnimationFrame(rafId);
      rafId=null;lastTs=0;
    }
    function canAnimate(){
      return enabled && inView && !away && !document.hidden && !printing &&
        !reduceMotion.matches && window.__labMotionMode?.()!=="off" && cv.clientWidth>0;
    }
    function step(now){
      rafId=null;
      if(!canAnimate()){lastTs=0;return;}
      if(lastTs) phase+=Math.min(0.05,Math.max(0,(now-lastTs)/1000));
      lastTs=now;
      draw();
      rafId=requestAnimationFrame(step);
    }
    function kick(){
      if(!canAnimate()) stop();
      // 隐藏宿主也要有一次完整首帧。后续离屏休眠，打印时再按纸张尺寸同步重绘。
      if(!enabled || (!firstFrame && !printing && (away || document.hidden || !inView || !cv.clientWidth))) return;
      updateReadout();
      draw();
      firstFrame=false;
      if(rafId===null && canAnimate()) rafId=requestAnimationFrame(step);
    }

    sFl.addEventListener("input",function(){updateReadout();draw();});
    var mSeg=root.querySelector("[data-bm-mode]");
    if(mSeg){
      mSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-mode]");
        if(!b) return;
        mode=b.getAttribute("data-mode");
        mSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        kick();
      });
    }
    var tRow=root.querySelector("[data-bm-ton]");
    if(tRow){
      tRow.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-ton]");
        if(!b) return;
        ton=b.getAttribute("data-ton");
        tRow.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        kick();
      });
    }
    stoppers.push(stop);
    if(window.IntersectionObserver){
      var viewport=new IntersectionObserver(function(entries){
        var entry=entries[entries.length-1];
        inView=entry.isIntersecting && entry.intersectionRatio>0;
        kick();
      },{threshold:[0,0.000001]});
      viewport.observe(cv);
    }
    document.addEventListener("visibilitychange",kick);
    document.addEventListener("lab:motion",kick);
    window.addEventListener("pagehide",function(){away=true;stop();});
    window.addEventListener("pageshow",function(){away=false;kick();});
    redrawers.push(kick);
    kick();
  });

  /* ── 8. 生物交互图 · 孟德尔遗传与基因连锁模拟器 (bio-punnett) ── */
  document.querySelectorAll('[data-fig-preset="bio-punnett"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    if(!cv) return;
    var ctx=cv.getContext("2d");
    var sRf=root.querySelector("[data-bp-rf]");
    var rfWrap=root.querySelector("[data-bp-rf-wrap]");
    var subWrap=root.querySelector("[data-bp-sub-wrap]");
    var subRow=root.querySelector("[data-bp-sub]");
    var lblSub=root.querySelector("[data-bp-sub-lbl]");
    var lblRf=root.querySelector("[data-bp-rf-val]");
    var noteEl=root.querySelector("[data-bp-note]");
    var kCross=root.querySelector("[data-bp-cross]");
    var kRatio=root.querySelector("[data-bp-ratio]");
    var kExtra=root.querySelector("[data-bp-extra]");
    var kVerdict=root.querySelector("[data-bp-verdict]");
    var mode="mono", sub="a";

    function syncControls(){
      var btns=subRow?subRow.querySelectorAll("button"):[];
      if(mode==="linkage"){
        if(rfWrap) rfWrap.classList.add("is-open");
        if(subWrap) subWrap.classList.remove("is-open");
      }else{
        if(rfWrap) rfWrap.classList.remove("is-open");
        if(subWrap) subWrap.classList.add("is-open");
        if(btns.length>=2){
          if(mode==="mono"){ btns[0].textContent="杂合自交 Pp×Pp"; btns[1].textContent="隐性测交 Pp×pp"; }
          else if(mode==="di"){ btns[0].textContent="双杂自交 9:3:3:1"; btns[1].textContent="双杂测交 1:1:1:1"; }
          else{ btns[0].textContent="隐母×显父 (XaXa×XAY)"; btns[1].textContent="显母×隐父 (XAXA×XaY)"; }
        }
      }
      if(noteEl && window.__labSwap) window.__labSwap(noteEl);
    }

    function updateReadout(){
      var rf=Number(sRf?sRf.value:18);
      if(lblRf) lblRf.textContent=rf+"%（"+rf+" cM）";
      if(mode==="mono"){
        if(sub==="a"){
          if(lblSub) lblSub.textContent="杂合自交 Pp × Pp";
          if(kCross) kCross.textContent="Pp × Pp";
          if(kRatio) kRatio.textContent="3 显 : 1 隐";
          if(kExtra) kExtra.textContent="1 PP : 2 Pp : 1 pp";
          if(kVerdict) kVerdict.textContent="分离定律经典比";
          if(noteEl) noteEl.textContent="减数 I 同源染色体分离让等位基因 P 与 p 拆进不同配子，F2 出现稳定 3:1 表型比。";
        }else{
          if(lblSub) lblSub.textContent="隐性测交 Pp × pp";
          if(kCross) kCross.textContent="Pp × pp";
          if(kRatio) kRatio.textContent="1 显 : 1 隐";
          if(kExtra) kExtra.textContent="50% Pp : 50% pp";
          if(kVerdict) kVerdict.textContent="证实未知亲本为杂合";
          if(noteEl) noteEl.textContent="测交一律配纯合隐性（pp）：只要子代出现任何隐性个体，未知显性亲本必为杂合子！";
        }
      }else if(mode==="di"){
        if(sub==="a"){
          if(lblSub) lblSub.textContent="双杂自交 YyRr × YyRr";
          if(kCross) kCross.textContent="YyRr × YyRr";
          if(kRatio) kRatio.textContent="9 : 3 : 3 : 1";
          if(kExtra) kExtra.textContent="4 种等概配子";
          if(kVerdict) kVerdict.textContent="独立分配（不同染色体）";
          if(noteEl) noteEl.textContent="两对独立基因的 4×4 棋盘恰好等价于两个 3:1 独立相乘：(3:1) × (3:1) = 9:3:3:1。";
        }else{
          if(lblSub) lblSub.textContent="双杂测交 YyRr × yyrr";
          if(kCross) kCross.textContent="YyRr × yyrr";
          if(kRatio) kRatio.textContent="1 : 1 : 1 : 1";
          if(kExtra) kExtra.textContent="50% 亲本 : 50% 重组";
          if(kVerdict) kVerdict.textContent="RF = 50% 基准线";
          if(noteEl) noteEl.textContent="双杂测交直接把杂合亲本产出的 4 种配子比例原样翻译成子代表型比，独立分配为 1:1:1:1。";
        }
      }else if(mode==="xlinked"){
        if(sub==="a"){
          if(lblSub) lblSub.textContent="隐母 × 显父（卷耳母 × 直耳父）";
          if(kCross) kCross.textContent="XaXa × XAY";
          if(kRatio) kRatio.textContent="雌全显 : 雄全隐";
          if(kExtra) kExtra.textContent="交叉遗传（父→女，母→儿）";
          if(kVerdict) kVerdict.textContent="一步证伴 X 隐性！";
          if(noteEl) noteEl.textContent="Assignment 2 黄金检验法：隐性母本 × 显性父本，若 F1 雌全显、雄全隐，立刻排除常染色体！";
        }else{
          if(lblSub) lblSub.textContent="显母 × 隐父（直耳母 × 卷耳父）";
          if(kCross) kCross.textContent="XAXA × XaY";
          if(kRatio) kRatio.textContent="F1 全为显性";
          if(kExtra) kExtra.textContent="F1 雌全为携带者 XAXa";
          if(kVerdict) kVerdict.textContent="须看 F2（隐性全为雄）";
          if(noteEl) noteEl.textContent="显母 × 隐父的 F1 全显（与常染色体难区分），必须做到 F2 才见「3:1 且隐性个体全为雄性」。";
        }
      }else{
        var par=((100-rf)/2).toFixed(0), rec=(rf/2).toFixed(0);
        if(kCross) kCross.textContent="BbVv × bbvv";
        if(kRatio) kRatio.textContent=par+":"+par+":"+rec+":"+rec;
        if(kExtra) kExtra.textContent="亲本 "+(100-rf)+"% · 重组 "+rf+"%";
        if(kVerdict) kVerdict.textContent=rf===0?"完全连锁（无互换）":(rf>=50?"上限 50%（同非连锁）":"同染色体图距 "+rf+" cM");
        if(noteEl) noteEl.textContent=rf>=50
          ?"重组率上限恒为 50%（双互换抵消）：同一染色体上相距很远的两基因，测交表型上与不同染色体无法区分！"
          :"果蝇双杂测交：亲本型占 "+(100-rf)+"% 远高于重组型 "+rf+"%，说明两基因位于同一染色体，图距约 "+rf+" map units (cM)。";
      }
    }

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var sz=fitCanvas(cv), ctx=sz.ctx, W=sz.w, H=sz.h, c=colors();
      var gridCol=c.night?"rgba(255,255,255,0.14)":"rgba(29,27,58,0.12)";
      ctx.clearRect(0,0,W,H);

      if(mode==="linkage"){
        var rf=Number(sRf?sRf.value:18);
        var par=(100-rf)/2, rec=rf/2;
        var bars=[
          {lbl:"灰身长翅 (B+V+)", val:par, type:"亲本型", col:c.accent},
          {lbl:"黑身残翅 (bv)", val:par, type:"亲本型", col:c.accent},
          {lbl:"灰身残翅 (B+v)", val:rec, type:"重组型", col:c.primary},
          {lbl:"黑身长翅 (bV+)", val:rec, type:"重组型", col:c.primary}
        ];
        ctx.fillStyle=c.ink; ctx.font="800 13px system-ui,sans-serif"; ctx.textAlign="left";
        ctx.fillText("双杂测交子代比例（BbVv × bbvv）· 1% RF = 1 cM", 16, 24);
        var padL=124, padR=78, barW=Math.max(80,W-padL-padR), startY=44, rowH=42;
        bars.forEach(function(b,i){
          var y=startY+i*rowH;
          ctx.fillStyle=c.ink; ctx.font="700 12px system-ui,sans-serif"; ctx.textAlign="right";
          ctx.fillText(b.lbl, padL-10, y+18);
          ctx.fillStyle=gridCol; ctx.beginPath(); ctx.roundRect(padL, y+4, barW, 22, 6); ctx.fill();
          var fw=Math.max(4, (b.val/50)*barW);
          ctx.fillStyle=b.col; ctx.globalAlpha=0.88;
          ctx.beginPath(); ctx.roundRect(padL, y+4, fw, 22, 6); ctx.fill();
          ctx.globalAlpha=1;
          ctx.fillStyle=c.ink; ctx.font="800 11.5px ui-monospace,monospace"; ctx.textAlign="left";
          ctx.fillText(b.val.toFixed(0)+"% "+b.type, padL+barW+8, y+19);
        });
        // Genetic Map Ruler at bottom
        var my=H-36, mx1=34, mx2=W-34;
        ctx.strokeStyle=c.ink2; ctx.lineWidth=3;
        ctx.beginPath(); ctx.moveTo(mx1,my); ctx.lineTo(mx2,my); ctx.stroke();
        var gx1=mx1+28, gx2=gx1+((rf/50)*(mx2-mx1-56));
        ctx.strokeStyle=c.primary; ctx.lineWidth=5;
        ctx.beginPath(); ctx.moveTo(gx1,my); ctx.lineTo(gx2,my); ctx.stroke();
        [ [gx1,"基因 B"], [gx2,"基因 V"] ].forEach(function(pt){
          ctx.fillStyle=c.accent; ctx.beginPath(); ctx.arc(pt[0],my,6,0,Math.PI*2); ctx.fill();
          ctx.fillStyle=c.ink; ctx.font="800 11.5px system-ui,sans-serif"; ctx.textAlign="center";
          ctx.fillText(pt[1], pt[0], my+20);
        });
        ctx.fillStyle=c.primary; ctx.font="800 12px ui-monospace,monospace"; ctx.textAlign="center";
        ctx.fillText("相对图距 = "+rf+" cM (RF = "+rf+"%)", (gx1+gx2)/2, my-12);
        return;
      }

      if(mode==="di" && sub==="a"){
        var g=["YR","Yr","yR","yr"];
        var n=4, cell=Math.min(48, Math.floor((Math.min(W-176, H-62))/n));
        var gx=46, gy=46;
        ctx.fillStyle=c.ink; ctx.font="800 12.5px system-ui,sans-serif"; ctx.textAlign="left";
        ctx.fillText("YyRr × YyRr（4×4 棋盘 · 16 格）", 16, 22);
        for(var r=0;r<4;r++){
          ctx.fillStyle=c.ink2; ctx.font="800 11.5px ui-monospace,monospace"; ctx.textAlign="center";
          ctx.fillText(g[r], gx+r*cell+cell/2, gy-8);
          ctx.fillText(g[r], gx-18, gy+r*cell+cell/2+4);
          for(var col=0;col<4;col++){
            var hasY=(g[r][0]==="Y"||g[col][0]==="Y"), hasR=(g[r][1]==="R"||g[col][1]==="R");
            var fillCol=(hasY&&hasR)?c.accent:((hasY||hasR)?c.primary:c.ink2);
            var alpha=(hasY&&hasR)?0.24:((hasY&&!hasR)?0.26:((!hasY&&hasR)?0.14:0.12));
            var x=gx+col*cell, y=gy+r*cell;
            ctx.fillStyle=fillCol; ctx.globalAlpha=alpha;
            ctx.fillRect(x+2,y+2,cell-4,cell-4);
            ctx.globalAlpha=1;
            ctx.strokeStyle=gridCol; ctx.lineWidth=1.2;
            ctx.strokeRect(x+2,y+2,cell-4,cell-4);
            ctx.fillStyle=c.ink; ctx.font="800 11px ui-monospace,monospace";
            ctx.fillText((hasY?"Y_":"yy")+(hasR?"R_":"rr"), x+cell/2, y+cell/2+4);
          }
        }
        // Right ratio legend
        var lx=gx+n*cell+16, ly=gy+16;
        var items=[["9/16 黄圆 (Y_R_)",c.accent,0.85],["3/16 黄皱 (Y_rr)",c.primary,0.9],["3/16 绿圆 (yyR_)",c.primary,0.55],["1/16 绿皱 (yyrr)",c.ink2,0.5]];
        items.forEach(function(it,idx){
          ctx.fillStyle=it[1]; ctx.globalAlpha=it[2];
          ctx.beginPath(); ctx.roundRect(lx, ly+idx*42, 12, 22, 4); ctx.fill();
          ctx.globalAlpha=1;
          ctx.fillStyle=c.ink; ctx.font="700 12px system-ui,sans-serif"; ctx.textAlign="left";
          ctx.fillText(it[0], lx+18, ly+idx*42+15);
        });
        return;
      }

      // 2x2 or 1x4 clean Punnett card (mono / di-test / xlinked)
      var cols=[], rows=[], title="";
      if(mode==="mono" && sub==="a"){ title="单性状自交 Punnett 棋盘（Pp × Pp）"; cols=["P","p"]; rows=["P","p"]; }
      else if(mode==="mono"){ title="隐性测交 Punnett 棋盘（Pp × pp）"; cols=["P","p"]; rows=["p","p"]; }
      else if(mode==="di"){ title="双杂测交（YyRr × yyrr）→ 1:1:1:1"; cols=["YR","Yr","yR","yr"]; rows=["yr"]; }
      else if(sub==="a"){ title="伴 X 隐性检验（隐母 XaXa × 显父 XAY）"; cols=["XA","Y"]; rows=["Xa","Xa"]; }
      else{ title="伴 X 显母 × 隐父（XAXA × XaY）"; cols=["Xa","Y"]; rows=["XA","XA"]; }

      ctx.fillStyle=c.ink; ctx.font="800 13px system-ui,sans-serif"; ctx.textAlign="left";
      ctx.fillText(title, 16, 24);
      var nc=cols.length, nr=rows.length;
      var cw=Math.min(130, Math.floor((W-96)/nc)), ch=nr===1?96:84;
      var ox=Math.round((W - nc*cw)/2)+14, oy=nr===1?88:56;
      for(var cc=0;cc<nc;cc++){
        ctx.fillStyle=c.accent; ctx.font="800 13px ui-monospace,monospace"; ctx.textAlign="center";
        ctx.fillText(cols[cc], ox+cc*cw+cw/2, oy-10);
      }
      for(var rr=0;rr<nr;rr++){
        ctx.fillStyle=c.primary; ctx.font="800 13px ui-monospace,monospace"; ctx.textAlign="right";
        ctx.fillText(rows[rr], ox-12, oy+rr*ch+ch/2+5);
        for(var cc2=0;cc2<nc;cc2++){
          var x=ox+cc2*cw, y=oy+rr*ch;
          var geno="", pheno="", isDom=false;
          if(mode==="mono"){
            var a=rows[rr], b=cols[cc2];
            geno=(a==="P"||b==="P")?(a===b?"PP":"Pp"):"pp";
            isDom=(geno!=="pp"); pheno=isDom?"显性紫花":"隐性白花";
          }else if(mode==="di"){
            var g1=cols[cc2];
            geno=(g1[0]==="Y"?"Yy":"yy")+(g1[1]==="R"?"Rr":"rr");
            isDom=(g1==="YR"||g1==="yr");
            pheno=(g1[0]==="Y"?"黄":"绿")+(g1[1]==="R"?"圆":"皱");
          }else{
            var m=rows[rr], f=cols[cc2];
            geno=m+f;
            isDom=(m==="XA"||f==="XA");
            pheno=(f==="Y"?"♂ 雄性 · ":"♀ 雌性 · ")+(isDom?"显性直耳":"隐性卷耳");
          }
          ctx.fillStyle=isDom?c.accent:c.primary; ctx.globalAlpha=c.night?0.24:0.15;
          ctx.beginPath(); ctx.roundRect(x+4,y+4,cw-8,ch-8,10); ctx.fill();
          ctx.globalAlpha=1;
          ctx.strokeStyle=isDom?c.accent:c.primary; ctx.lineWidth=1.8;
          ctx.beginPath(); ctx.roundRect(x+4,y+4,cw-8,ch-8,10); ctx.stroke();
          ctx.fillStyle=c.ink; ctx.font="800 16px ui-monospace,monospace"; ctx.textAlign="center";
          ctx.fillText(geno, x+cw/2, y+ch/2-3);
          ctx.fillStyle=c.ink2; ctx.font="700 11.5px system-ui,sans-serif";
          ctx.fillText(pheno, x+cw/2, y+ch/2+19);
        }
      }
    }

    var panel=root.querySelector(".fig-panel");
    function kick(animatePanel){
      var applyState=function(){ syncControls(); updateReadout(); draw(); };
      if(animatePanel && panel && window.__labSwap){
        window.__labSwap(panel, applyState, { height: true, fade: false });
      }else{
        applyState();
      }
    }
    var mSeg=root.querySelector("[data-bp-mode]");
    if(mSeg){
      mSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-mode]");
        if(!b) return;
        mode=b.getAttribute("data-mode"); sub="a";
        mSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(subRow) subRow.querySelectorAll("button").forEach(function(x,idx){x.classList.toggle("is-on",idx===0);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        kick(true);
      });
    }
    if(subRow){
      subRow.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-sub]");
        if(!b) return;
        sub=b.getAttribute("data-sub");
        subRow.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
        kick(true);
      });
    }
    if(sRf) sRf.addEventListener("input",function(){ updateReadout(); draw(); });
    redrawers.push(function(){ kick(false); });
    kick(false);
  });

  /* ── 9. 生物交互图 · 中心法则与点突变模拟器 (bio-dogma) ── */
  document.querySelectorAll('[data-fig-preset="bio-dogma"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    if(!cv) return;
    var ctx=cv.getContext("2d");
    var panel=root.querySelector(".fig-panel");
    var noteEl=root.querySelector("[data-bd-note]");
    var typeEl=root.querySelector("[data-bd-type]");
    var typeBox=root.querySelector("[data-bd-type-box]");
    var pepEl=root.querySelector("[data-bd-pep]");
    var lenEl=root.querySelector("[data-bd-len]");
    var impEl=root.querySelector("[data-bd-impact]");
    var mSeg=root.querySelector("[data-bd-mode]");

    var WT="TACTTCAAACCGATT"; /* 3'->5' template => mRNA 5'-AUG-AAG-UUU-GGC-UAA-3' => Met-Lys-Phe-Gly-STOP */
    var PRESET_SEQS={
      wt: WT,
      silent: "TACTTCAAGCCGATT",
      missense: "TACCTCAAACCGATT",
      nonsense: "TACATCAAACCGATT",
      frameshift: "TACGTTCAAACCGATT"
    };
    var seq=WT;
    var mode="wt";
    var hitBoxes=[];
    var anim=null;
    var animRaf=0;
    var lastMetrics=null;
    var prevSeq=WT;
    var prevCodonsCount=Math.floor(WT.length/3);

    function motionAllowed(){
      if(document.documentElement.getAttribute("data-motion")==="off") return false;
      try{
        if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
      }catch(e){}
      return true;
    }

    function calcMetrics(w, n){
      var narrow=(w<390);
      var padL=narrow ? 64 : Math.max(82, w*0.16), padR=narrow ? 8 : 18;
      var availW=Math.max(160, w - padL - padR);
      var cellW=Math.min(34, availW / Math.max(15, n));
      var startX=padL + (availW - cellW*n)/2;
      return {narrow:narrow, cellW:cellW, startX:startX, n:n};
    }

    function easeOutCubic(t){ return 1 - Math.pow(1 - t, 3); }

    function commonAffix(a, b){
      var minL=Math.min(a.length, b.length);
      var pref=0;
      while(pref<minL && a[pref]===b[pref]) pref++;
      var suff=0;
      while(suff < (minL - pref) && a[a.length-1-suff]===b[b.length-1-suff]) suff++;
      return {pref:pref, suff:suff};
    }

    function currentSlotXs(now, oldM){
      var xs=[];
      if(anim && anim.items){
        var p=easeOutCubic(Math.min(1, Math.max(0, (now - anim.start) / anim.dur)));
        for(var i=0;i<anim.items.length;i++){
          var it=anim.items[i];
          if(!it.removing) xs.push(it.fromX + (it.toX - it.fromX)*p);
        }
        if(xs.length===prevSeq.length) return xs;
      }
      for(var j=0;j<prevSeq.length;j++){
        xs.push(oldM.startX + j*oldM.cellW + oldM.cellW/2);
      }
      return xs;
    }

    function stopTransition(){
      if(animRaf) cancelAnimationFrame(animRaf);
      animRaf=0;
      anim=null;
    }
    stoppers.push(stopTransition);
    function startSeqTransition(fromSeq, toSeq){
      stopTransition();
      if(!enabled) return;
      if(!motionAllowed() || !lastMetrics || fromSeq===toSeq){
        anim=null;
        prevSeq=toSeq;
        prevCodonsCount=Math.floor(toSeq.length/3);
        drawFrame(null);
        return;
      }
      var now=performance.now();
      var g=fitCanvas(cv);
      var oldM=lastMetrics;
      var newM=calcMetrics(g.w, toSeq.length);
      var oldStartX=oldM.startX, oldCellW=oldM.cellW;
      if(anim){
        var pCur=easeOutCubic(Math.min(1, Math.max(0, (now - anim.start) / anim.dur)));
        oldStartX=anim.fromStartX + (anim.toStartX - anim.fromStartX)*pCur;
        oldCellW=anim.fromCellW + (anim.toCellW - anim.fromCellW)*pCur;
      }
      var oldXs=currentSlotXs(now, oldM);
      var aff=commonAffix(fromSeq, toSeq);
      var fromRes=translate(fromSeq);
      var items=[];
      var lenA=fromSeq.length, lenB=toSeq.length;
      if(lenB > lenA){
        var delta=lenB - lenA;
        var insIdx=Math.min(aff.pref, Math.max(0, lenA - aff.suff));
        for(var j=0;j<lenB;j++){
          var toX=newM.startX + j*newM.cellW + newM.cellW/2;
          if(j < insIdx){
            items.push({idx:j, fromX:oldXs[j], toX:toX, fromA:1, toA:1, fromS:1, toS:1, removing:false});
          }else if(j < insIdx + delta){
            items.push({idx:j, fromX:toX, toX:toX, fromA:0, toA:1, fromS:0.55, toS:1, removing:false});
          }else{
            var srcI=j - delta;
            items.push({idx:j, fromX:oldXs[srcI], toX:toX, fromA:1, toA:1, fromS:1, toS:1, removing:false});
          }
        }
      }else if(lenB < lenA){
        var delDelta=lenA - lenB;
        var delIdx=Math.min(aff.pref, Math.max(0, lenB - aff.suff));
        for(var k=0;k<lenB;k++){
          var toX2=newM.startX + k*newM.cellW + newM.cellW/2;
          var srcK=(k < delIdx) ? k : (k + delDelta);
          items.push({idx:k, fromX:oldXs[srcK], toX:toX2, fromA:1, toA:1, fromS:1, toS:1, removing:false});
        }
        var anchorX=newM.startX + Math.min(delIdx, lenB)*newM.cellW;
        for(var d=0;d<delDelta;d++){
          var gi=delIdx + d;
          items.push({
            idx:-1,
            fromX:oldXs[gi], toX:anchorX,
            fromA:1, toA:0, fromS:1, toS:0.55,
            removing:true,
            tpl:fromSeq[gi], coding:fromRes.coding[gi], mrna:fromRes.mrna[gi]
          });
        }
      }else{
        for(var m=0;m<lenB;m++){
          var toX3=newM.startX + m*newM.cellW + newM.cellW/2;
          var changed=(fromSeq[m]!==toSeq[m]);
          items.push({idx:m, fromX:oldXs[m], toX:toX3, fromA:1, toA:1, fromS:changed?0.84:1, toS:1, removing:false});
        }
      }

      anim={
        start:now,
        dur:(lenA!==lenB)?260:170,
        fromStartX:oldStartX, toStartX:newM.startX,
        fromCellW:oldCellW, toCellW:newM.cellW,
        fromCodons:prevCodonsCount, toCodons:Math.floor(lenB/3),
        fromRes:fromRes,
        items:items
      };
      prevSeq=toSeq;
      prevCodonsCount=Math.floor(lenB/3);

      function tick(ts){
        if(!anim){ animRaf=0; return; }
        var raw=(ts - anim.start) / anim.dur;
        if(raw >= 1){
          anim=null;
          animRaf=0;
          drawFrame(null);
          return;
        }
        drawFrame(easeOutCubic(Math.max(0, raw)));
        animRaf=requestAnimationFrame(tick);
      }
      drawFrame(0);
      animRaf=requestAnimationFrame(tick);
    }

    var COMP_DNA={A:"T",T:"A",C:"G",G:"C"};
    var COMP_RNA={A:"U",T:"A",C:"G",G:"C"};
    var CODON={
      UUU:"Phe",UUC:"Phe",UUA:"Leu",UUG:"Leu",UCU:"Ser",UCC:"Ser",UCA:"Ser",UCG:"Ser",
      UAU:"Tyr",UAC:"Tyr",UAA:"STOP",UAG:"STOP",UGU:"Cys",UGC:"Cys",UGA:"STOP",UGG:"Trp",
      CUU:"Leu",CUC:"Leu",CUA:"Leu",CUG:"Leu",CCU:"Pro",CCC:"Pro",CCA:"Pro",CCG:"Pro",
      CAU:"His",CAC:"His",CAA:"Gln",CAG:"Gln",CGU:"Arg",CGC:"Arg",CGA:"Arg",CGG:"Arg",
      AUU:"Ile",AUC:"Ile",AUA:"Ile",AUG:"Met",ACU:"Thr",ACC:"Thr",ACA:"Thr",ACG:"Thr",
      AAU:"Asn",AAC:"Asn",AAA:"Lys",AAG:"Lys",AGU:"Ser",AGC:"Ser",AGA:"Arg",AGG:"Arg",
      GUU:"Val",GUC:"Val",GUA:"Val",GUG:"Val",GCU:"Ala",GCC:"Ala",GCA:"Ala",GCG:"Ala",
      GAU:"Asp",GAC:"Asp",GAA:"Glu",GAG:"Glu",GGU:"Gly",GGC:"Gly",GGA:"Gly",GGG:"Gly"
    };

    function translate(tpl){
      var coding="", mrna="";
      for(var i=0;i<tpl.length;i++){
        var b=tpl[i];
        coding+=(COMP_DNA[b]||"N");
        mrna+=(COMP_RNA[b]||"N");
      }
      var codons=[], aas=[], stopped=false;
      for(var j=0;j+2<mrna.length;j+=3){
        var c3=mrna.slice(j,j+3);
        var aa=CODON[c3]||"???";
        codons.push({c:c3, aa:aa, afterStop:stopped});
        if(!stopped){
          if(aa==="STOP") stopped=true;
          else aas.push(aa);
        }
      }
      return {coding:coding, mrna:mrna, codons:codons, aas:aas, stopped:stopped};
    }

    var wtRes=translate(WT);

    function classify(tpl, res){
      if(tpl===WT){
        return {
          cls:"野生型 WT", ok:true, impact:"结构完整",
          note:"野生型 WT：模板链 3'→5' 转录出 mRNA 5'→3'（与编码链除 T↔U 外完全相同），翻译得 Met-Lys-Phe-Gly 后遇 UAA 释放因子终止。"
        };
      }
      if(tpl.length!==WT.length){
        var diff=tpl.length-WT.length;
        if(Math.abs(diff)%3!==0){
          return {
            cls:"移码突变", ok:false, impact:"下游全错/截断",
            note:"插入或缺失非 3 的倍数（"+(diff>0?"+":"")+diff+" nt）会彻底打乱三联体阅读框！突变点之后的所有密码子全部错读，通常是破坏力最大的突变。"
          };
        }
        return {
          cls:"整码插删 In-frame", ok:false, impact:"增减整枚氨基酸",
          note:"插入或缺失恰好为 3 的倍数，仅增减对应氨基酸，不改变下游阅读框。"
        };
      }
      var changedPos=[];
      for(var i=0;i<WT.length;i++){ if(tpl[i]!==WT[i]) changedPos.push(i); }
      if(res.aas.join("-")===wtRes.aas.join("-") && res.stopped===wtRes.stopped){
        return {
          cls:"同义突变 Silent", ok:true, impact:"无影响（密码简并）",
          note:"碱基已变（如第 3 位摆动配对 Wobble：UUU → UUC），但新密码子编码同一个氨基酸！因遗传密码具简并性（redundant），蛋白一级序列 0 变化。"
        };
      }
      if(res.aas.length < wtRes.aas.length && res.stopped){
        return {
          cls:"无义突变 Nonsense", ok:false, impact:"提前终止截断！",
          note:"原本编码氨基酸的密码子变成了终止密码子（UAA/UAG/UGA），释放因子提前进 A 位截断肽链，产出几乎必无功能的残缺蛋白！"
        };
      }
      if(!res.stopped && wtRes.stopped){
        return {
          cls:"终止丢失 Nonstop", ok:false, impact:"通读延长异常！",
          note:"原终止密码子 UAA 被改成了编码氨基酸的密码子，核糖体不停工继续向下游通读，产出异常延长的多肽链。"
        };
      }
      return {
        cls:"错义突变 Missense", ok:false, impact:"替换氨基酸（如镰刀贫血）",
        note:"单碱基替换改变了对应氨基酸（经典例子：镰刀型贫血 β-珠蛋白 Glu→Val）。若替换位于活性位点或改变极性，会破坏三级折叠与功能。"
      };
    }

    function syncPresetBar(){
      if(!mSeg) return;
      var matched="";
      Object.keys(PRESET_SEQS).forEach(function(k){
        if(PRESET_SEQS[k]===seq) matched=k;
      });
      mode=matched||"custom";
      var activeBtn=null;
      mSeg.querySelectorAll("button").forEach(function(b){
        var on=Boolean(matched && b.getAttribute("data-mode")===matched);
        b.classList.toggle("is-on",on);
        if(on) activeBtn=b;
      });
      if(window.__labSyncSlider) window.__labSyncSlider(activeBtn||mSeg);
    }

    function setPreset(m){
      mode=m;
      if(PRESET_SEQS[m]) seq=PRESET_SEQS[m];
      syncPresetBar();
      kick(true);
    }

    function syncPanelText(res, info){
      if(typeEl) typeEl.textContent=info.cls;
      if(typeBox){ typeBox.classList.toggle("is-ok",info.ok); typeBox.classList.toggle("is-bad",!info.ok); }
      if(pepEl) pepEl.textContent=res.aas.length?res.aas.join("-"):"(起始前终止)";
      if(lenEl) lenEl.textContent=res.aas.length+" aa"+(res.aas.length===wtRes.aas.length?"（正常长度）":res.aas.length<wtRes.aas.length?"（截断！）":"（延展）");
      if(impEl) impEl.textContent=info.impact;
      if(noteEl) noteEl.textContent=info.note;
    }

    function drawFrame(progress){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv);
      var ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var res=translate(seq);
      var info=classify(seq, res);
      if(progress===null || progress===0) syncPanelText(res, info);

      ctx.clearRect(0,0,w,h);

      var m=calcMetrics(w, seq.length);
      lastMetrics=m;
      var narrow=m.narrow;
      var n=seq.length;
      var animating=(progress!==null && anim!==null);
      var cellW=animating ? (anim.fromCellW + (anim.toCellW - anim.fromCellW)*progress) : m.cellW;
      var startX=animating ? (anim.fromStartX + (anim.toStartX - anim.fromStartX)*progress) : m.startX;
      var yCod=Math.round(h*0.14), yTpl=Math.round(h*0.35), yRna=Math.round(h*0.57), yPep=Math.round(h*0.79);

      /* Row labels */
      ctx.textAlign="right"; ctx.textBaseline="middle";
      ctx.font=(narrow?"800 10px":"800 11.5px")+" system-ui,sans-serif";
      ctx.fillStyle=c.ink2; ctx.fillText(narrow?"编码 5'→3'":"编码链 5'→3'", startX-7, yCod);
      ctx.fillStyle=c.accent; ctx.fillText(narrow?"模板 3'→5'":"模板链 3'→5'", startX-7, yTpl);
      ctx.fillStyle=c.ink; ctx.fillText(narrow?"mRNA":"mRNA 5'→3'", startX-7, yRna);
      ctx.fillStyle=c.primary; ctx.fillText(narrow?"多肽":"多肽 N→C", startX-7, yPep);

      /* Codon group brackets */
      var nCodons=Math.floor(n/3);
      for(var cg=0;cg<nCodons;cg++){
        var gx=startX + cg*3*cellW + 1.5;
        var gw=3*cellW - 3;
        var wtC=wtRes.codons[cg];
        var curC=res.codons[cg];
        var codonDiff=(!wtC || !curC || wtC.c!==curC.c || wtC.aa!==curC.aa);
        var cAlpha=(animating && cg>=anim.fromCodons) ? progress : 1;
        ctx.fillStyle=codonDiff?c.primary:c.accent;
        ctx.globalAlpha=(c.night?0.12:0.07)*cAlpha;
        ctx.beginPath(); ctx.roundRect(gx, yRna-(narrow?16:20), gw, narrow?32:40, 7); ctx.fill();
        ctx.globalAlpha=1;
      }

      /* Draw 3 nucleic acid rows + record clickable template boxes */
      hitBoxes=[];
      ctx.textAlign="center"; ctx.textBaseline="middle";
      var baseFont=(narrow?"800 11px":"800 13.5px")+" ui-monospace,monospace";
      var codFont=(narrow?"700 10.5px":"700 13px")+" ui-monospace,monospace";
      var bwBase=Math.max(13, cellW-(narrow?3:5)), bhBase=narrow?24:28;

      function renderBaseCol(cx, tplCh, codCh, rnaCh, isChanged, alpha, sc, recordIdx){
        if(alpha<=0.01) return;
        ctx.save();
        ctx.globalAlpha=alpha;

        /* Coding base */
        ctx.font=codFont;
        ctx.fillStyle=isChanged?c.primary:c.ink2;
        ctx.fillText(codCh, cx, yCod);

        /* Hydrogen bond dots */
        ctx.fillStyle=c.border;
        ctx.fillRect(cx-1, yCod+10, 2, Math.max(8, yTpl-yCod-26));

        /* Clickable Template base pill */
        var bw=bwBase*sc, bh=bhBase*sc;
        var bx=cx-bw/2, by=yTpl-bh/2;
        if(recordIdx>=0) hitBoxes.push({idx:recordIdx, x:cx-bwBase/2, y:yTpl-bhBase/2, w:bwBase, h:bhBase});
        ctx.fillStyle=c.surface;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 5*sc); ctx.fill();
        if(isChanged){
          ctx.fillStyle=c.primary;
          ctx.globalAlpha=alpha*(c.night?0.28:0.16);
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 5*sc); ctx.fill();
          ctx.globalAlpha=alpha;
        }
        ctx.strokeStyle=isChanged?c.primary:c.accent;
        ctx.lineWidth=isChanged?1.9:1.3;
        ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 5*sc); ctx.stroke();

        ctx.save();
        ctx.translate(cx, yTpl);
        if(sc!==1) ctx.scale(sc, sc);
        ctx.font=baseFont;
        ctx.fillStyle=isChanged?c.primary:c.ink;
        ctx.fillText(tplCh, 0, 0);
        ctx.restore();

        /* mRNA base */
        ctx.save();
        ctx.translate(cx, yRna);
        if(sc!==1) ctx.scale(sc, sc);
        ctx.font=baseFont;
        ctx.fillStyle=isChanged?c.primary:c.ink;
        ctx.fillText(rnaCh, 0, 0);
        ctx.restore();

        ctx.restore();
      }

      if(animating){
        for(var ai=0;ai<anim.items.length;ai++){
          var it=anim.items[ai];
          var cxA=it.fromX + (it.toX - it.fromX)*progress;
          var alA=it.fromA + (it.toA - it.fromA)*progress;
          var scA=it.fromS + (it.toS - it.fromS)*progress;
          if(it.removing){
            renderBaseCol(cxA, it.tpl, it.coding, it.mrna, true, alA, scA, -1);
          }else{
            var ii=it.idx;
            var isCh=(ii>=WT.length || seq[ii]!==WT[ii]);
            renderBaseCol(cxA, seq[ii], res.coding[ii], res.mrna[ii], isCh, alA, scA, ii);
          }
        }
      }else{
        for(var i=0;i<n;i++){
          var cx=startX + i*cellW + cellW/2;
          var isChanged=(i>=WT.length || seq[i]!==WT[i]);
          renderBaseCol(cx, seq[i], res.coding[i], res.mrna[i], isChanged, 1, 1, i);
        }
      }

      /* Draw Amino Acid beads */
      for(var k=0;k<res.codons.length;k++){
        var co=res.codons[k];
        var mx=startX + (k*3 + 1.5)*cellW;
        var pw=Math.max(narrow?36:44, 3*cellW - (narrow?5:8)), ph=narrow?26:30;
        var wtCo=wtRes.codons[k];
        var aaChanged=(!wtCo || wtCo.aa!==co.aa);
        var isStop=(co.aa==="STOP");
        var fillC=co.afterStop?c.border:(isStop?c.primary:(aaChanged?c.primary:c.accent));
        var aaFade=(animating && k>=anim.fromCodons) ? progress : 1;
        ctx.save();
        ctx.globalAlpha=aaFade;
        ctx.fillStyle=c.surface;
        ctx.beginPath(); ctx.roundRect(mx-pw/2, yPep-ph/2, pw, ph, ph/2); ctx.fill();
        ctx.globalAlpha=aaFade*(co.afterStop?0.3:(c.night?0.28:0.16));
        ctx.fillStyle=fillC;
        ctx.beginPath(); ctx.roundRect(mx-pw/2, yPep-ph/2, pw, ph, ph/2); ctx.fill();
        ctx.globalAlpha=aaFade*(co.afterStop?0.45:1);
        ctx.strokeStyle=fillC; ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.roundRect(mx-pw/2, yPep-ph/2, pw, ph, ph/2); ctx.stroke();
        ctx.fillStyle=co.afterStop?c.ink2:(isStop||aaChanged?c.primary:c.ink);
        ctx.font=(narrow?"800 10.5px":"800 12.5px")+" system-ui,sans-serif";
        ctx.fillText(co.afterStop?"(未译)":co.aa, mx, yPep);
        ctx.globalAlpha=aaFade;
        if(k>0 && !co.afterStop && !isStop){
          ctx.strokeStyle=c.ink2; ctx.lineWidth=1.5;
          ctx.beginPath(); ctx.moveTo(mx-pw/2-(narrow?5:8), yPep); ctx.lineTo(mx-pw/2, yPep); ctx.stroke();
        }
        ctx.restore();
      }
      if(animating && anim.fromCodons > res.codons.length && anim.fromRes){
        for(var fk=res.codons.length;fk<anim.fromCodons;fk++){
          var fco=anim.fromRes.codons[fk];
          if(!fco) continue;
          var fmx=startX + (fk*3 + 1.5)*cellW;
          var fpw=Math.max(narrow?36:44, 3*cellW - (narrow?5:8)), fph=narrow?26:30;
          ctx.save();
          ctx.globalAlpha=Math.max(0, 1 - progress);
          ctx.fillStyle=c.surface;
          ctx.beginPath(); ctx.roundRect(fmx-fpw/2, yPep-fph/2, fpw, fph, fph/2); ctx.fill();
          ctx.strokeStyle=c.border; ctx.lineWidth=1.4;
          ctx.beginPath(); ctx.roundRect(fmx-fpw/2, yPep-fph/2, fpw, fph, fph/2); ctx.stroke();
          ctx.fillStyle=c.ink2;
          ctx.font=(narrow?"800 10.5px":"800 12.5px")+" system-ui,sans-serif";
          ctx.fillText(fco.afterStop?"(未译)":fco.aa, fmx, yPep);
          ctx.restore();
        }
      }
      ctx.font=(narrow?"700 10px":"700 11px")+" system-ui,sans-serif"; ctx.fillStyle=c.ink2; ctx.textAlign="center";
      ctx.fillText(narrow?"点击中间「模板 3'→5'」任意碱基方块可自由突变":"提示：直接点击中间「模板链 3'→5'」任意碱基方块即可自由单点突变", w/2, h-10);
    }

    function draw(){
      var fromSeq=prevSeq;
      if(fromSeq!==seq){
        startSeqTransition(fromSeq, seq);
      }else{
        drawFrame(null);
      }
    }

    function kick(animatePanel){
      if(animatePanel && panel && window.__labSwap){
        window.__labSwap(panel, function(){
          var res=translate(seq);
          syncPanelText(res, classify(seq, res));
        }, { height: true, fade: false });
        draw();
      }else{
        draw();
      }
    }

    cv.style.cursor="pointer";
    cv.addEventListener("pointerdown",function(e){
      var r=cv.getBoundingClientRect();
      var x=e.clientX-r.left, y=e.clientY-r.top;
      for(var i=0;i<hitBoxes.length;i++){
        var hb=hitBoxes[i];
        if(x>=hb.x && x<=hb.x+hb.w && y>=hb.y && y<=hb.y+hb.h){
          var cycle={A:"T",T:"C",C:"G",G:"A"};
          var nextB=cycle[seq[hb.idx]]||"A";
          seq=seq.slice(0,hb.idx)+nextB+seq.slice(hb.idx+1);
          syncPresetBar();
          kick(true);
          return;
        }
      }
    });

    if(mSeg){
      mSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-mode]");
        if(b) setPreset(b.getAttribute("data-mode"));
      });
    }
    var ops=root.querySelector("[data-bd-ops]");
    if(ops){
      ops.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-op]");
        if(!b) return;
        var op=b.getAttribute("data-op");
        if(op==="reset"){ setPreset("wt"); return; }
        if(op==="ins" && seq.length<18){ seq=seq.slice(0,3)+"G"+seq.slice(3); syncPresetBar(); kick(true); }
        else if(op==="del" && seq.length>12){ seq=seq.slice(0,4)+seq.slice(5); syncPresetBar(); kick(true); }
      });
    }
    redrawers.push(function(){ kick(false); });
    kick(false);
  });

  /* ── 10. 生物交互图 · 原核 lac / trp 操纵子逻辑开关 (bio-operon) ── */
  document.querySelectorAll('[data-fig-preset="bio-operon"]').forEach(function(root){
    var cv=root.querySelector("[data-fig-canvas]");
    if(!cv) return;
    var ctx=cv.getContext("2d");
    var panel=root.querySelector(".fig-panel");
    var mSeg=root.querySelector("[data-bo-mode]");
    var lacWrap=root.querySelector("[data-bo-lac-wrap]");
    var trpWrap=root.querySelector("[data-bo-trp-wrap]");
    var lacEnv=root.querySelector("[data-bo-lac-env]");
    var trpEnv=root.querySelector("[data-bo-trp-env]");
    var mutRow=root.querySelector("[data-bo-mut]");
    var noteEl=root.querySelector("[data-bo-note]");
    var rateEl=root.querySelector("[data-bo-rate]");
    var rateBox=root.querySelector("[data-bo-rate-box]");
    var negEl=root.querySelector("[data-bo-neg]");
    var posEl=root.querySelector("[data-bo-pos]");
    var verEl=root.querySelector("[data-bo-verdict]");

    var opType="lac"; /* lac | trp */
    var hasLac=false;
    var lowGluc=true; /* true = low glucose -> high cAMP -> CAP bound */
    var highTrp=false;
    var mut="wt"; /* wt | repless | oc | super */

    function evalState(){
      if(opType==="lac"){
        var repActive = (mut==="super") ? true : (mut==="repless" ? false : !hasLac);
        var repBound = repActive && (mut!=="oc");
        var capBound = lowGluc;
        var level = repBound ? 0 : (capBound ? 2 : 1);
        var rateTxt = level===2 ? "高表达（100% 全速）" : level===1 ? "极低基础表达（无 CAP）" : "OFF（关闭）";
        var negTxt = mut==="oc" ? "Oᶜ 突变无法结合" : mut==="repless" ? "lacI⁻ 蛋白失活脱落" : repBound ? (mut==="super"?"Iˢ 超阻遏死锁！":"活性阻遏蛋白锁住 O") : "Allolactose 诱导脱落";
        var posTxt = capBound ? "低葡高 cAMP → CAP 助推" : "高葡低 cAMP → CAP 脱落";
        var verdict = level===2 ? "双开：去阻遏 + CAP 加速" : level===1 ? "必考坑：无 CAP 仅低表达！" : "无乳糖或超阻遏关闭";
        var note = "";
        if(mut==="repless" && !hasLac && !lowGluc){
          note="期末高危陷阱（Practice Q37 原题！）：lacI⁻ 虽撤掉了阻遏蛋白，但培养基含葡萄糖导致 cAMP 低、CAP 未结合 → 仅呈「持续低水平（low constitutive）」转录，绝非全速高表达！";
        }else if(mut==="repless" && !hasLac && lowGluc){
          note="lacI⁻ 阻遏蛋白失活脱落（无需乳糖诱导，刹车已废），同时无葡萄糖令 cAMP 飙升、CAP–cAMP 助推 RNA 聚合酶 → 即使没有乳糖也呈全速持续高表达！";
        }else if(mut==="super"){
          note="lacIˢ（超阻遏体）：阻遏蛋白丧失结合 Allolactose 的能力，哪怕泡在乳糖里也永远死锁 Operator → 转录恒 OFF！";
        }else if(mut==="oc"){
          note="Oᶜ（操纵区组成型突变）：Operator 序列改变导致 LacI 认不出它无法落座，是否冲到全速取决于葡萄糖是否缺乏（CAP–cAMP）。";
        }else if(level===2){
          note="全速高表达黄金条件：乳糖（转成 Allolactose）拉走阻遏蛋白 + 无葡萄糖令 cAMP 飙升激活 CAP 助推 RNA 聚合酶！";
        }else if(level===1){
          note="有乳糖但同时有葡萄糖：阻遏蛋白虽已脱落，但细胞优先吃葡萄糖（cAMP 低、CAP 脱落），lac 操纵子仅维持极低基础转录。";
        }else{
          note="无乳糖：活性 LacI 阻遏蛋白牢牢堵在 Operator 上，物理拦住 RNA 聚合酶前进 → 节省细胞能量。";
        }
        return {level:level, repBound:repBound, capBound:capBound, rateTxt:rateTxt, negTxt:negTxt, posTxt:posTxt, verdict:verdict, note:note};
      }else{
        var repActiveT = (mut==="repless") ? false : highTrp;
        var repBoundT = repActiveT && (mut!=="oc");
        var levelT = repBoundT ? 0 : 2;
        var rateTxtT = levelT===2 ? "ON（持续合成 Trp）" : "OFF（反馈关闭）";
        var negTxtT = mut==="oc" ? "Oᶜ 突变无法结合" : mut==="repless" ? "trpR⁻ 阻遏蛋白失活" : repBoundT ? "Trp 辅阻遏激活锁 O" : "脱辅基阻遏蛋白失活脱落";
        var posTxtT = "无 CAP 正调控（纯负控）";
        var verdictT = levelT===2 ? "缺 Trp 保持合成" : "过量 Trp 负反馈停产";
        var noteT = levelT===0
          ? "trp 操纵子是「阻遏型（默认 ON）」：过量色氨酸作为辅阻遏物（corepressor）与失活阻遏蛋白结合，改变构象使其锁住 Operator，停止浪费原料。"
          : (mut!=="wt" ? "突变体无法锁住 Operator，即使胞内色氨酸已经堆积，trpE–A 基因仍持续组成型表达。" : "胞内缺乏色氨酸时，Trp 阻遏蛋白单靠自己呈失活态（aporepressor），无法结合 Operator → RNA 聚合酶畅通无阻合成色氨酸。");
        return {level:levelT, repBound:repBoundT, capBound:false, rateTxt:rateTxtT, negTxt:negTxtT, posTxt:posTxtT, verdict:verdictT, note:noteT};
      }
    }

    function syncUi(){
      if(lacWrap) lacWrap.style.display=(opType==="lac")?"":"none";
      if(trpWrap) trpWrap.style.display=(opType==="trp")?"":"none";
      var supBtn=mutRow && mutRow.querySelector('[data-bo-lac-only]');
      if(supBtn){
        supBtn.style.display=(opType==="lac")?"":"none";
        if(opType==="trp" && mut==="super") mut="wt";
      }
      if(lacEnv){
        var bL=lacEnv.querySelector('[data-toggle="lactose"]');
        var bG=lacEnv.querySelector('[data-toggle="glucose"]');
        if(bL){ bL.classList.toggle("is-on",hasLac); bL.textContent="乳糖 Lactose："+(hasLac?"有（诱导脱落）":"无"); }
        if(bG){ bG.classList.toggle("is-on",lowGluc); bG.textContent="葡萄糖 Glucose："+(lowGluc?"低（高 cAMP）":"高（低 cAMP）"); }
      }
      if(trpEnv){
        trpEnv.querySelectorAll("button").forEach(function(b){
          b.classList.toggle("is-on", (b.getAttribute("data-trp")==="high")===highTrp);
        });
      }
      if(mutRow){
        mutRow.querySelectorAll("button").forEach(function(b){
          b.classList.toggle("is-on", b.getAttribute("data-mut")===mut);
        });
      }
    }

    function draw(){
      if(root.classList.contains("is-plugin-off")) return;
      var g=fitCanvas(cv);
      var ctx=g.ctx, w=g.w, h=g.h, c=colors();
      var st=evalState();

      if(rateEl) rateEl.textContent=st.rateTxt;
      if(rateBox){ rateBox.classList.toggle("is-ok",st.level===2); rateBox.classList.toggle("is-bad",st.level===0); }
      if(negEl) negEl.textContent=st.negTxt;
      if(posEl) posEl.textContent=st.posTxt;
      if(verEl) verEl.textContent=st.verdict;
      if(noteEl) noteEl.textContent=st.note;

      ctx.clearRect(0,0,w,h);

      var narrow=(w<430);
      var yTrack=Math.round(h*0.52);
      var pad=narrow?10:20, tw=w-pad*2;
      var boxH=narrow?42:40;

      /* DNA backbone drawn cleanly behind opaque box fills */
      ctx.strokeStyle=c.ink2; ctx.lineWidth=3.5;
      ctx.beginPath(); ctx.moveTo(pad, yTrack); ctx.lineTo(w-pad, yTrack); ctx.stroke();

      /* Two-line adaptive regions so labels never overflow even on 312px mobile canvas */
      var regions = opType==="lac"
        ? [
            {k:"cap", l1:"CAP", l2:"位点", frac:0.17, col:c.accent},
            {k:"prom", l1:"Promoter", l2:"启动子", frac:0.23, col:c.ink2},
            {k:"op", l1:"Operator", l2:mut==="oc"?"(Oᶜ 突变)":"操纵区", frac:0.23, col:c.primary},
            {k:"genes", l1:narrow?"lacZ·Y·A":"lacZ · lacY · lacA", l2:"结构基因", frac:0.37, col:c.accent}
          ]
        : [
            {k:"prom", l1:"Promoter", l2:"启动子", frac:0.27, col:c.ink2},
            {k:"op", l1:"Operator", l2:mut==="oc"?"(Oᶜ 突变)":"操纵区", frac:0.27, col:c.primary},
            {k:"genes", l1:narrow?"trpE–A":"trpE · D · C · B · A", l2:"结构基因", frac:0.46, col:c.accent}
          ];

      var rx=pad, boxes={}, gap=narrow?4:6;
      regions.forEach(function(rg){
        var rw=tw*rg.frac - gap;
        /* Solid opaque backing first so DNA line NEVER strikes through box text */
        ctx.fillStyle=c.surface;
        ctx.beginPath(); ctx.roundRect(rx, yTrack-boxH/2, rw, boxH, 8); ctx.fill();
        ctx.fillStyle=rg.col; ctx.globalAlpha=c.night?0.24:0.14;
        ctx.beginPath(); ctx.roundRect(rx, yTrack-boxH/2, rw, boxH, 8); ctx.fill();
        ctx.globalAlpha=1;
        ctx.strokeStyle=rg.col; ctx.lineWidth=(mut==="oc" && rg.k==="op")?2.2:1.5;
        if(mut==="oc" && rg.k==="op") ctx.setLineDash([4,3]);
        ctx.beginPath(); ctx.roundRect(rx, yTrack-boxH/2, rw, boxH, 8); ctx.stroke();
        ctx.setLineDash([]);
        ctx.textAlign="center"; ctx.textBaseline="middle";
        ctx.fillStyle=c.ink; ctx.font=(narrow?"800 10px":"800 11.5px")+" system-ui,sans-serif";
        ctx.fillText(rg.l1, rx+rw/2, yTrack-7);
        ctx.fillStyle=c.ink2; ctx.font=(narrow?"700 9.5px":"700 10.5px")+" system-ui,sans-serif";
        ctx.fillText(rg.l2, rx+rw/2, yTrack+9);
        boxes[rg.k]={x:rx+rw/2, left:rx, w:rw};
        rx+=rw+gap;
      });

      /* CAP-cAMP complex (lac only) */
      if(opType==="lac" && boxes.cap){
        var cyCap = st.capBound ? (yTrack-boxH/2-22) : Math.max(26, Math.round(h*0.14));
        var cw=narrow?64:84, ch=narrow?26:30;
        var capX=Math.max(pad+cw/2, boxes.cap.x);
        ctx.fillStyle=c.surface;
        ctx.beginPath(); ctx.roundRect(capX-cw/2, cyCap-ch/2, cw, ch, ch/2); ctx.fill();
        ctx.fillStyle=c.accent; ctx.globalAlpha=st.capBound?(c.night?0.34:0.22):0.1;
        ctx.beginPath(); ctx.roundRect(capX-cw/2, cyCap-ch/2, cw, ch, ch/2); ctx.fill();
        ctx.globalAlpha=st.capBound?1:0.55;
        ctx.strokeStyle=c.accent; ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.roundRect(capX-cw/2, cyCap-ch/2, cw, ch, ch/2); ctx.stroke();
        ctx.fillStyle=c.accent; ctx.font=(narrow?"800 9.5px":"800 11px")+" system-ui,sans-serif";
        ctx.fillText(st.capBound?"CAP-cAMP":"CAP 游离", capX, cyCap);
        ctx.globalAlpha=1;
      }

      /* Repressor protein */
      if(boxes.op){
        var ryRep = st.repBound ? (yTrack-boxH/2-22) : Math.max(26, Math.round(h*0.14));
        var rw2=narrow?88:108, rh2=narrow?28:32;
        ctx.fillStyle=c.surface;
        ctx.beginPath(); ctx.roundRect(boxes.op.x-rw2/2, ryRep-rh2/2, rw2, rh2, 9); ctx.fill();
        ctx.fillStyle=c.primary; ctx.globalAlpha=st.repBound?(c.night?0.34:0.22):0.12;
        ctx.beginPath(); ctx.roundRect(boxes.op.x-rw2/2, ryRep-rh2/2, rw2, rh2, 9); ctx.fill();
        ctx.globalAlpha=st.repBound?1:0.55;
        ctx.strokeStyle=c.primary; ctx.lineWidth=1.8;
        ctx.beginPath(); ctx.roundRect(boxes.op.x-rw2/2, ryRep-rh2/2, rw2, rh2, 9); ctx.stroke();
        ctx.fillStyle=c.primary; ctx.font=(narrow?"800 9.5px":"800 11px")+" system-ui,sans-serif";
        var repLbl = mut==="repless" ? "阻遏蛋白失活" : (st.repBound ? "Repressor 阻断" : (opType==="lac"?"+Allolactose 脱落":"失活未结合"));
        ctx.fillText(repLbl, boxes.op.x, ryRep);
        ctx.globalAlpha=1;
      }

      /* RNA Polymerase + mRNA output */
      var polX = st.level===0 ? boxes.prom.x : (st.level===2 ? boxes.genes.left + boxes.genes.w*0.62 : boxes.genes.left + boxes.genes.w*0.26);
      var polY = yTrack + boxH/2 + (narrow?26:32);
      var pw2=narrow?74:88, ph2=narrow?26:30;
      ctx.fillStyle=c.surface; ctx.strokeStyle=c.ink; ctx.lineWidth=1.8;
      ctx.beginPath(); ctx.roundRect(polX-pw2/2, polY-ph2/2, pw2, ph2, ph2/2); ctx.fill(); ctx.stroke();
      ctx.fillStyle=c.ink; ctx.font=(narrow?"800 10px":"800 11px")+" system-ui,sans-serif";
      ctx.fillText("RNA Pol", polX, polY);

      if(st.level>0){
        var waveLen = st.level===2 ? Math.min(narrow?96:165, boxes.genes.w*0.58) : (narrow?42:60);
        ctx.strokeStyle=c.accent; ctx.lineWidth=st.level===2?3:2;
        ctx.beginPath();
        var wx0=polX-pw2/2-2, wy0=polY+2;
        ctx.moveTo(wx0, wy0);
        for(var d=0;d<=waveLen;d+=9){
          ctx.lineTo(wx0-d, wy0 + Math.sin(d*0.35)*4.5);
        }
        ctx.stroke();
        ctx.fillStyle=c.accent; ctx.font=(narrow?"800 10.5px":"800 11.5px")+" system-ui,sans-serif"; ctx.textAlign="center";
        ctx.fillText(st.level===2?"大量多顺反子 mRNA ↑↑":"极少量基础 mRNA ↓", w/2, Math.min(h-12, polY+26));
      }else{
        ctx.fillStyle=c.primary; ctx.font=(narrow?"800 10.5px":"800 12px")+" system-ui,sans-serif"; ctx.textAlign="center";
        ctx.fillText("✕ 前方被 Operator 阻遏蛋白拦停 — 无 mRNA 合成", w/2, Math.min(h-12, polY+28));
      }
    }

    var lastBoNote="";
    function kick(animatePanel){
      var run=function(){ syncUi(); draw(); };
      if(animatePanel && panel && window.__labSwap){
        window.__labSwap(panel, run, { height: true, fade: false });
        if(noteEl && noteEl.textContent!==lastBoNote){
          lastBoNote=noteEl.textContent;
          window.__labSwap(noteEl, null, { dy: 3 });
        }
      }else{
        run();
        if(noteEl) lastBoNote=noteEl.textContent;
      }
    }
    if(mSeg){
      mSeg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-mode]");
        if(!b) return;
        opType=b.getAttribute("data-mode"); mut="wt";
        mSeg.querySelectorAll("button").forEach(function(x){ x.classList.toggle("is-on",x===b); });
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        kick(true);
      });
    }
    if(lacEnv){
      lacEnv.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-toggle]");
        if(!b) return;
        if(b.getAttribute("data-toggle")==="lactose") hasLac=!hasLac;
        else lowGluc=!lowGluc;
        kick(true);
      });
    }
    if(trpEnv){
      trpEnv.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-trp]");
        if(!b) return;
        highTrp=(b.getAttribute("data-trp")==="high");
        kick(true);
      });
    }
    if(mutRow){
      mutRow.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-mut]");
        if(!b) return;
        mut=b.getAttribute("data-mut");
        kick(true);
      });
    }
    redrawers.push(function(){ kick(false); });
    kick(false);
  });

  function redrawAll(){if(enabled) redrawers.forEach(function(fn){fn();});}
  // 用同一批绘图闭包同步重画，不切换阅读模式、不替换 DOM 或重置交互参数。
  function syncPrint(on){
    printing=on;
    redrawAll();
  }
  window.addEventListener("beforeprint",function(){syncPrint(true);});
  window.addEventListener("afterprint",function(){syncPrint(false);});
  printMedia.addEventListener("change",function(e){syncPrint(e.matches);});
  // 覆盖首次显露、切回学案及打印布局晚于 beforeprint 的情况。
  var observer=new ResizeObserver(function(entries){
    if(entries.some(function(entry){return entry.contentRect.width>0;})) redrawAll();
  });
  document.querySelectorAll("[data-fig-canvas]").forEach(function(cv){observer.observe(cv);});
  if(pane) pane.addEventListener("learn:read-mode",function(){
    if(pane.querySelector('[data-fig-preset]:not([hidden]):not(.is-plugin-off)')) redrawAll();
  });
  document.addEventListener("lab:theme",redrawAll);
  window.addEventListener("resize",redrawAll);
  redrawAll();
})();
`;
