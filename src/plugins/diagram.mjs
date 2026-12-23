/* ============================================================
   Learn · 跨学科引擎 3：声明式矢量结构与通路图（Diagram Engine）
   - 纯 JSON 声明 nodes（grid col/row）与 edges（solid/dashed + 标签），零手写坐标
   - 自动排布矢量 SVG 圆角纸片节点与贝塞尔箭头；点击任意节点触发「焦点退让」并在 .smooth-fold 中展开详解
   - 移动端保持清晰可读字号（画布内顺滑横滑 + 边框外置防模糊渐隐）+ 一键全屏交互放大视图
   - 跨学科复用：MATH 206 联合/推断流图 · CS 201 继承/接口/引用/树图 · BIO 110 代谢通路
   ============================================================ */

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const DIAGRAM_CSS = `
.dg-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px 22px;margin:20px 0;
}
.dg-head{display:flex;align-items:flex-end;justify-content:space-between;gap:10px 12px;flex-wrap:wrap;margin-bottom:12px}
.dg-head-main{min-width:0;flex:1 1 220px}
.dg-head h2{margin:0;font-size:19px}
.dg-actions{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.dg-zoom-btn{
  display:inline-flex;align-items:center;gap:5px;
  padding:4px 10px;font-size:12px;line-height:1.25;white-space:nowrap;
}
.dg-zoom-btn svg{width:13px;height:13px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

/* 外层承载描边与圆角，内层仅承载横向滚动与渐隐蒙版，避免边缘羽化误伤边框 */
.dg-stage-wrap{
  position:relative;border:1.5px solid var(--lab-border-soft);border-radius:14px;
  background:var(--lab-surface-2);overflow:hidden;
}
html[data-style="brutalist"] .dg-stage-wrap{border:2px solid var(--line)}
.dg-stage{
  padding:14px 14px;overflow-x:auto;overflow-y:hidden;
  -webkit-overflow-scrolling:touch;scrollbar-width:thin;
  scrollbar-color:var(--lab-border-soft) transparent;
}
.dg-stage[data-dg-fade="right"]{
  -webkit-mask-image:linear-gradient(to right,#000 0%,#000 calc(100% - 26px),transparent 100%);
  mask-image:linear-gradient(to right,#000 0%,#000 calc(100% - 26px),transparent 100%);
}
.dg-stage[data-dg-fade="left"]{
  -webkit-mask-image:linear-gradient(to right,transparent 0%,#000 26px,#000 100%);
  mask-image:linear-gradient(to right,transparent 0%,#000 26px,#000 100%);
}
.dg-stage[data-dg-fade="both"]{
  -webkit-mask-image:linear-gradient(to right,transparent 0%,#000 26px,#000 calc(100% - 26px),transparent 100%);
  mask-image:linear-gradient(to right,transparent 0%,#000 26px,#000 calc(100% - 26px),transparent 100%);
}
.dg-stage.is-pannable{cursor:grab}
.dg-stage.is-panning{cursor:grabbing;-webkit-user-select:none;user-select:none}
.dg-svg{display:block;width:100%;height:auto;max-width:740px;margin:0 auto;overflow:visible}
.dg-edge{
  fill:none;stroke:color-mix(in srgb,var(--ink) 72%,var(--bg));stroke-width:2.1;
  transition:opacity var(--dur-fast) var(--ease-out),stroke var(--dur-fast);
}
.dg-edge.is-dashed{stroke-dasharray:6 5}
.dg-edge.is-dim{opacity:.22}
.dg-edge.is-hi{stroke:var(--accent);stroke-width:2.8}
.dg-elbl-bg{fill:var(--lab-surface);stroke:var(--lab-border-soft);stroke-width:1.2}
.dg-elbl{
  font:800 11px ui-monospace,SFMono-Regular,Menlo,monospace;fill:var(--ink2);
  text-anchor:middle;dominant-baseline:central;
}
.dg-node{
  cursor:pointer;transition:opacity var(--dur-fast) var(--ease-out),transform var(--dur-fast) var(--ease-out);
  -webkit-user-select:none;user-select:none;outline:none;
}
.dg-node:focus,.dg-node:focus-visible{outline:none!important}
.dg-node.is-dim{opacity:.35}
.dg-node-ring{
  fill:none;stroke:var(--accent);stroke-width:2.6;opacity:0;pointer-events:none;
  transition:opacity var(--dur-fast) var(--ease-out);
}
.dg-node.is-on .dg-node-ring,
.dg-node:focus-visible .dg-node-ring{opacity:1}
.dg-node-box{
  fill:var(--lab-surface);stroke:color-mix(in srgb,var(--ink) 56%,var(--bg));stroke-width:2;
  transition:fill var(--dur-fast),stroke var(--dur-fast);
}
.dg-node[data-dg-tone="accent"] .dg-node-box{fill:var(--accent-soft);stroke:var(--accent)}
.xa-night .dg-node[data-dg-tone="accent"] .dg-node-box{fill:var(--night-pill-bg,var(--accent-deep));stroke:var(--accent)}
.dg-node[data-dg-tone="warn"] .dg-node-box{fill:var(--primary-bg);stroke:var(--xa-mark)}
.dg-node.is-on .dg-node-box{stroke:var(--accent);stroke-width:2.5}
.dg-ntitle{font:800 13.5px var(--round);fill:var(--ink);text-anchor:middle}
.xa-night .dg-node[data-dg-tone="accent"] .dg-ntitle{fill:var(--on-accent)}
.dg-nsub{font:700 11px ui-monospace,SFMono-Regular,Menlo,monospace;fill:var(--ink2);text-anchor:middle}
.xa-night .dg-node[data-dg-tone="accent"] .dg-nsub{fill:var(--on-accent);opacity:.85}

.dg-detail-fold{margin-top:0}
.dg-detail-fold.is-open{margin-top:12px}
.dg-detail{
  padding:12px 15px;border:1.5px dashed var(--accent);border-radius:13px;
  background:var(--lab-surface-2);font-size:13.5px;line-height:1.75;color:var(--ink);
}
html[data-style="brutalist"] .dg-detail{border-width:2px}
.dg-detail b{color:var(--accent);margin-right:6px}

/* 全屏交互放大层 */
html.dg-modal-lock,html.dg-modal-lock body{overflow:hidden!important}
.dg-modal{
  position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;
  padding:16px;background:color-mix(in srgb,var(--ink) 42%,transparent);
  backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  opacity:0;transition:opacity var(--dur-med,240ms) var(--ease-apple,cubic-bezier(.22,1,.36,1));
}
.dg-modal.is-open{opacity:1}
.dg-modal-panel{
  width:min(1080px,100%);max-height:calc(100dvh - 32px);
  display:flex;flex-direction:column;overflow:hidden;
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  border-radius:18px;box-shadow:0 24px 64px rgba(0,0,0,.28);
  transform:translateY(10px) scale(.975);
  transition:transform var(--dur-med,240ms) var(--ease-apple,cubic-bezier(.22,1,.36,1));
}
html[data-style="brutalist"] .dg-modal-panel{border:2px solid var(--line);box-shadow:6px 6px 0 var(--line)}
.dg-modal.is-open .dg-modal-panel{transform:none}
.dg-modal-bar{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:12px 16px;border-bottom:1px solid var(--lab-border-soft);background:var(--lab-surface);
}
.dg-modal-title{font:800 15px/1.35 var(--round);color:var(--ink);min-width:0;flex:1 1 180px}
.dg-modal-ctrls{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.dg-modal-ctrls .lab-btn{padding:4px 9px;font-size:12px;min-width:30px}
.dg-modal-pct{
  font:700 12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink2);
  min-width:44px;text-align:center;
}
.dg-modal-view{
  position:relative;flex:1 1 auto;min-height:240px;overflow:auto;
  padding:22px 20px;background:var(--lab-surface-2);
  -webkit-overflow-scrolling:touch;
}
.dg-modal-canvas{display:inline-flex;min-width:100%;min-height:100%;align-items:center;justify-content:center}
.dg-modal-view .dg-svg{max-width:none;margin:0;flex:none;transition:width var(--dur-fast,160ms) var(--ease-out,ease-out)}
.dg-modal-foot{
  border-top:1px solid var(--lab-border-soft);background:var(--lab-surface);
  padding:12px 16px;font-size:13.5px;line-height:1.72;color:var(--ink);
  max-height:34dvh;overflow-y:auto;
}
.dg-modal-foot:empty{display:none}
.dg-modal-foot b{color:var(--accent);margin-right:6px}
.dg-modal-hint{color:var(--ink2);font-size:12.5px}

@media (max-width:680px){
  .dg-card{padding:16px 14px}
  .dg-head h2{font-size:17px}
  .dg-stage{padding:14px 12px}
  /* 手机端保持 0.84x 清晰可读比例（标题 ~11.3px、副标 ~9.2px），避免宽图被压成 4px 蚂蚁字 */
  .dg-stage .dg-svg{
    width:calc(var(--dg-w,720) * 0.84px);
    min-width:100%;
    max-width:none;
  }
  .dg-modal{padding:8px}
  .dg-modal-panel{max-height:calc(100dvh - 16px);border-radius:14px}
  .dg-modal-bar{padding:10px 12px}
  .dg-modal-title{font-size:14px}
  .dg-modal-view{padding:16px 12px}
}
`;

export function renderDiagramBlock(b, idx, { rich, hrich }) {
  const nodes = Array.isArray(b.nodes) ? b.nodes : [];
  const edges = Array.isArray(b.edges) ? b.edges : [];
  if (!nodes.length) return "";

  const measureLabelW = (txt) => {
    const s = String(txt || "");
    let w = 18;
    for (const ch of s) w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 12.2 : 7.2;
    return Math.max(54, Math.ceil(w));
  };
  const posQuick = new Map(nodes.map((n) => [n.id, { col: Number(n.col || 0), row: Number(n.row || 0) }]));
  const occupied = new Set(nodes.map((n) => `${Number(n.col || 0)},${Number(n.row || 0)}`));
  let maxHorizPill = 0;
  let hasTopArch = false;
  const skipEdgeSet = new Set();
  edges.forEach((e, ei) => {
    const a = posQuick.get(e.from), c = posQuick.get(e.to);
    if (!a || !c) return;
    if (a.row === c.row && a.col !== c.col) {
      const lo = Math.min(a.col, c.col);
      const hi = Math.max(a.col, c.col);
      let blocked = false;
      for (let cc = lo + 1; cc < hi; cc++) {
        if (occupied.has(`${cc},${a.row}`)) { blocked = true; break; }
      }
      if (blocked) {
        skipEdgeSet.add(ei);
        if (a.row === 0) hasTopArch = true;
      } else if (e.label) {
        maxHorizPill = Math.max(maxHorizPill, measureLabelW(e.label));
      }
    }
  });
  const maxCol = Math.max(...nodes.map((n) => Number(n.col || 0)));
  const maxRow = Math.max(...nodes.map((n) => Number(n.row || 0)));
  const cols = maxCol + 1;
  const rows = maxRow + 1;
  const boxW = cols >= 4 ? 172 : 210;
  const boxH = 62;
  const gapX = Math.max(cols >= 4 ? 46 : 74, maxHorizPill ? maxHorizPill + 24 : 0);
  const gapY = 78;
  const padX = 22;
  const padTop = hasTopArch ? 58 : 20;
  const padBot = 20;
  const svgW = padX * 2 + cols * boxW + Math.max(0, cols - 1) * gapX;
  const svgH = padTop + padBot + rows * boxH + Math.max(0, rows - 1) * gapY;

  const pos = new Map();
  nodes.forEach((n) => {
    const cx = padX + Number(n.col || 0) * (boxW + gapX) + boxW / 2;
    const cy = padTop + Number(n.row || 0) * (boxH + gapY) + boxH / 2;
    pos.set(n.id, { cx, cy, x: cx - boxW / 2, y: cy - boxH / 2, n });
  });

  const midId = `dg-arr-${idx}`;
  const edgePaths = [];
  const edgeLabels = [];
  edges.forEach((e, ei) => {
    const a = pos.get(e.from);
    const c = pos.get(e.to);
    if (!a || !c) return;
    if (skipEdgeSet.has(ei)) {
      const x1 = a.cx;
      const y1 = a.y;
      const x2 = c.cx;
      const y2 = c.y - 3;
      const mx = (x1 + x2) / 2;
      const archLift = 56;
      const ctrlY = y1 - archLift;
      const apexY = y1 - archLift / 2;
      const d = `M${x1} ${y1} Q${mx} ${ctrlY}, ${x2} ${y2}`;
      edgePaths.push(
        `<path class="dg-edge${e.style === "dashed" ? " is-dashed" : ""}" d="${d}" marker-end="url(#${midId})" data-dg-edge="${ei}" data-from="${esc(e.from)}" data-to="${esc(e.to)}"/>`
      );
      if (e.label) {
        const pw = measureLabelW(e.label);
        edgeLabels.push(
          `<g data-dg-elbl="${ei}"><rect class="dg-elbl-bg" x="${mx - pw / 2}" y="${apexY - 11}" width="${pw}" height="22" rx="11"/><text class="dg-elbl" x="${mx}" y="${apexY}">${esc(e.label)}</text></g>`
        );
      }
      return;
    }
    const dx = c.cx - a.cx;
    const dy = c.cy - a.cy;
    let x1 = a.cx, y1 = a.cy, x2 = c.cx, y2 = c.cy;
    if (Math.abs(dy) >= Math.abs(dx)) {
      const dir = dy >= 0 ? 1 : -1;
      y1 = a.cy + dir * (boxH / 2);
      y2 = c.cy - dir * (boxH / 2 + 3);
    } else {
      const dir = dx >= 0 ? 1 : -1;
      x1 = a.cx + dir * (boxW / 2);
      x2 = c.cx - dir * (boxW / 2 + 3);
    }
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const d =
      Math.abs(dy) >= Math.abs(dx)
        ? `M${x1} ${y1} C${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`
        : `M${x1} ${y1} C${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
    edgePaths.push(
      `<path class="dg-edge${e.style === "dashed" ? " is-dashed" : ""}" d="${d}" marker-end="url(#${midId})" data-dg-edge="${ei}" data-from="${esc(e.from)}" data-to="${esc(e.to)}"/>`
    );
    if (e.label) {
      const pw = measureLabelW(e.label);
      edgeLabels.push(
        `<g data-dg-elbl="${ei}"><rect class="dg-elbl-bg" x="${mx - pw / 2}" y="${my - 11}" width="${pw}" height="22" rx="11"/><text class="dg-elbl" x="${mx}" y="${my}">${esc(e.label)}</text></g>`
      );
    }
  });
  const edgeSvg = edgePaths.join("");
  const edgeLblSvg = edgeLabels.join("");

  const nodeSvg = nodes
    .map((n) => {
      const p = pos.get(n.id);
      const tone = n.tone || "plain";
      return `<g class="dg-node" data-dg-node="${esc(n.id)}" data-dg-tone="${esc(tone)}" tabindex="0" role="button" aria-label="${esc(n.title)}">
        <rect class="dg-node-ring" x="${p.x - 4}" y="${p.y - 4}" width="${boxW + 8}" height="${boxH + 8}" rx="15"/>
        <rect class="dg-node-box" x="${p.x}" y="${p.y}" width="${boxW}" height="${boxH}" rx="12"/>
        <text class="dg-ntitle" x="${p.cx}" y="${n.sub ? p.cy - 6 : p.cy + 4}">${esc(n.title)}</text>
        ${n.sub ? `<text class="dg-nsub" x="${p.cx}" y="${p.cy + 16}">${esc(n.sub)}</text>` : ""}
      </g>`;
    })
    .join("");

  const detailsMap = {};
  nodes.forEach((n) => {
    detailsMap[n.id] = { title: esc(n.title), html: rich(n.detail || n.sub || "") };
  });

  const plainTitle = esc(b.title || "点击节点查看关系与职责");
  return `<section class="dg-card" data-diagram-card data-dg-title="${plainTitle}">
    <script type="application/json" data-dg-details>${JSON.stringify(detailsMap).replace(/</g, "\\u003c")}</script>
    <div class="dg-head">
      <div class="dg-head-main">
        <div class="lbl" style="margin-bottom:2px">${rich(b.label || "结构关系图")}</div>
        <h2>${hrich(b.title || "点击节点查看关系与职责")}</h2>
      </div>
      <div class="dg-actions">
        <button type="button" class="lab-btn is-ghost" data-dg-reset style="padding:4px 10px;font-size:12px;display:none">取消聚焦</button>
        <button type="button" class="lab-btn is-ghost dg-zoom-btn" data-dg-zoom aria-label="放大查看全景图">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 2h4v4M6 14H2v-4M14 2l-4.5 4.5M2 14l4.5-4.5"/></svg>
          <span>放大</span>
        </button>
      </div>
    </div>
    ${b.text ? `<p class="sub" style="margin:0 0 12px">${rich(b.text)}</p>` : ""}
    <div class="dg-stage-wrap">
      <div class="dg-stage" data-dg-stage>
        <svg class="dg-svg" style="--dg-w:${svgW}" data-dg-w="${svgW}" data-dg-h="${svgH}" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="${esc(b.title || "结构图")}">
          <defs>
            <marker id="${midId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="currentColor" style="color:color-mix(in srgb,var(--ink) 72%,var(--bg))"/>
            </marker>
          </defs>
          ${edgeSvg}
          ${nodeSvg}
          ${edgeLblSvg}
        </svg>
      </div>
    </div>
    <div class="smooth-fold dg-detail-fold" data-dg-fold>
      <div class="smooth-fold-in">
        <div class="dg-detail" data-dg-detail></div>
      </div>
    </div>
  </section>`;
}

export const DIAGRAM_JS = `
(function(){
  function wireDiagramSvg(root, details, onSelect){
    var activeId="";
    function apply(id){
      activeId=(activeId===id)?"":id;
      var nodes=root.querySelectorAll("[data-dg-node]");
      var edges=root.querySelectorAll("[data-dg-edge]");
      if(!activeId){
        nodes.forEach(function(n){n.classList.remove("is-on","is-dim");});
        edges.forEach(function(e){e.classList.remove("is-hi","is-dim");});
        onSelect("", null);
        return;
      }
      var neighbors=new Set([activeId]);
      edges.forEach(function(e){
        var hit=(e.getAttribute("data-from")===activeId || e.getAttribute("data-to")===activeId);
        e.classList.toggle("is-hi",hit);
        e.classList.toggle("is-dim",!hit);
        if(hit){
          neighbors.add(e.getAttribute("data-from"));
          neighbors.add(e.getAttribute("data-to"));
        }
      });
      nodes.forEach(function(n){
        var nid=n.getAttribute("data-dg-node");
        n.classList.toggle("is-on",nid===activeId);
        n.classList.toggle("is-dim",!neighbors.has(nid));
      });
      onSelect(activeId, details[activeId]||null);
    }
    root.querySelectorAll("[data-dg-node]").forEach(function(n){
      n.addEventListener("click",function(ev){
        if(root.dataset && root.dataset.dgSuppressClick==="1"){ev.preventDefault();return;}
        apply(n.getAttribute("data-dg-node"));
      });
      n.addEventListener("keydown",function(e){
        if(e.key==="Enter" || e.key===" "){e.preventDefault();apply(n.getAttribute("data-dg-node"));}
      });
    });
    return { select: apply, getActive: function(){return activeId;} };
  }

  function bindStageScroll(stage){
    if(!stage) return;
    var raf=0;
    function syncFade(){
      raf=0;
      var max=stage.scrollWidth - stage.clientWidth;
      if(max<=4){
        stage.removeAttribute("data-dg-fade");
        stage.classList.remove("is-pannable");
        return;
      }
      stage.classList.add("is-pannable");
      var left=stage.scrollLeft>4;
      var right=stage.scrollLeft<max-4;
      stage.setAttribute("data-dg-fade", left&&right?"both":left?"left":right?"right":"none");
    }
    function queueSync(){ if(!raf) raf=requestAnimationFrame(syncFade); }
    stage.addEventListener("scroll", queueSync, {passive:true});
    window.addEventListener("resize", queueSync, {passive:true});
    syncFade();

    /* 桌面鼠标拖拽横向浏览，不影响点击节点与触摸原生惯性滑动 */
    var drag=null;
    stage.addEventListener("pointerdown",function(e){
      if(e.pointerType!=="mouse" || e.button!==0) return;
      if(stage.scrollWidth<=stage.clientWidth+4) return;
      drag={x:e.clientX, left:stage.scrollLeft, moved:false};
    });
    window.addEventListener("pointermove",function(e){
      if(!drag) return;
      var dx=e.clientX-drag.x;
      if(!drag.moved && Math.abs(dx)>6){
        drag.moved=true;
        stage.classList.add("is-panning");
      }
      if(drag.moved){
        stage.scrollLeft=drag.left-dx;
      }
    });
    window.addEventListener("pointerup",function(){
      if(!drag) return;
      if(drag.moved){
        stage.classList.remove("is-panning");
        stage.dataset.dgSuppressClick="1";
        setTimeout(function(){ delete stage.dataset.dgSuppressClick; }, 60);
      }
      drag=null;
    });
  }

  function openDiagramModal(card, details, initialId, triggerBtn){
    var srcSvg=card.querySelector(".dg-stage .dg-svg");
    if(!srcSvg) return;
    var natW=Number(srcSvg.getAttribute("data-dg-w")||760);
    var natH=Number(srcSvg.getAttribute("data-dg-h")||260);
    var title=card.getAttribute("data-dg-title")||"结构关系图";

    var modal=document.createElement("div");
    modal.className="dg-modal";
    modal.setAttribute("role","dialog");
    modal.setAttribute("aria-modal","true");
    modal.setAttribute("aria-label",title);
    modal.innerHTML=
      '<div class="dg-modal-panel">'+
        '<div class="dg-modal-bar">'+
          '<div class="dg-modal-title"></div>'+
          '<div class="dg-modal-ctrls">'+
            '<button type="button" class="lab-btn is-ghost" data-dgm-out aria-label="缩小">−</button>'+
            '<span class="dg-modal-pct" data-dgm-pct>100%</span>'+
            '<button type="button" class="lab-btn is-ghost" data-dgm-in aria-label="放大">+</button>'+
            '<button type="button" class="lab-btn is-ghost" data-dgm-fit>适应</button>'+
            '<button type="button" class="lab-btn is-ghost" data-dgm-close>关闭</button>'+
          '</div>'+
        '</div>'+
        '<div class="dg-modal-view" data-dgm-view><div class="dg-modal-canvas" data-dgm-canvas></div></div>'+
        '<div class="dg-modal-foot" data-dgm-foot><span class="dg-modal-hint">点击任意节点查看详解，可拖动或缩放浏览全景</span></div>'+
      '</div>';
    modal.querySelector(".dg-modal-title").textContent=title;

    var clone=srcSvg.cloneNode(true);
    var marker=clone.querySelector("marker[id]");
    if(marker){
      var oldId=marker.getAttribute("id");
      var newId=oldId+"-modal-"+Math.floor(Math.random()*1e5);
      marker.setAttribute("id",newId);
      clone.querySelectorAll("[marker-end]").forEach(function(p){
        if(p.getAttribute("marker-end")==="url(#"+oldId+")"){
          p.setAttribute("marker-end","url(#"+newId+")");
        }
      });
    }
    clone.querySelectorAll(".is-on,.is-dim,.is-hi").forEach(function(el){
      el.classList.remove("is-on","is-dim","is-hi");
    });
    var view=modal.querySelector("[data-dgm-view]");
    var canvas=modal.querySelector("[data-dgm-canvas]");
    var foot=modal.querySelector("[data-dgm-foot]");
    var pctEl=modal.querySelector("[data-dgm-pct]");
    canvas.appendChild(clone);
    document.body.appendChild(modal);
    document.documentElement.classList.add("dg-modal-lock");

    var scale=1;
    function setScale(s){
      scale=Math.max(0.55, Math.min(2.2, Math.round(s*100)/100));
      clone.style.width=Math.round(natW*scale)+"px";
      pctEl.textContent=Math.round(scale*100)+"%";
    }
    function fitScale(){
      var vw=Math.max(240, view.clientWidth-36);
      var vh=Math.max(180, view.clientHeight-36);
      var fit=Math.min(vw/natW, vh/natH, 1.35);
      setScale(Math.max(0.75, fit));
    }

    var ctrl=wireDiagramSvg(view, details, function(id, info){
      if(id && info){
        foot.innerHTML="<b>"+info.title+"</b>"+info.html;
      }else{
        foot.innerHTML='<span class="dg-modal-hint">点击任意节点查看详解，可拖动或缩放浏览全景</span>';
      }
    });
    if(initialId) ctrl.select(initialId);

    requestAnimationFrame(function(){
      var vw=Math.max(240, view.clientWidth-36);
      setScale(vw < natW ? Math.max(0.92, Math.min(1.05, vw/natW*1.35)) : Math.min(1.05, vw/natW));
      modal.classList.add("is-open");
    });

    modal.querySelector("[data-dgm-in]").addEventListener("click",function(){ setScale(scale+0.2); });
    modal.querySelector("[data-dgm-out]").addEventListener("click",function(){ setScale(scale-0.2); });
    modal.querySelector("[data-dgm-fit]").addEventListener("click",fitScale);

    function close(){
      modal.classList.remove("is-open");
      document.documentElement.classList.remove("dg-modal-lock");
      window.removeEventListener("keydown", onKey);
      var noMotion=document.documentElement.getAttribute("data-motion")==="none" ||
        (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setTimeout(function(){ modal.remove(); if(triggerBtn) triggerBtn.focus(); }, noMotion ? 0 : 220);
    }
    function onKey(e){ if(e.key==="Escape") close(); }
    window.addEventListener("keydown", onKey);
    modal.querySelector("[data-dgm-close]").addEventListener("click", close);
    modal.addEventListener("click",function(e){ if(e.target===modal) close(); });
  }

  document.querySelectorAll("[data-diagram-card]").forEach(function(card){
    var dataEl=card.querySelector("[data-dg-details]");
    if(!dataEl) return;
    var details={};
    try{details=JSON.parse(dataEl.textContent||"{}");}catch(e){}
    var stage=card.querySelector("[data-dg-stage]");
    var fold=card.querySelector("[data-dg-fold]");
    var detailEl=card.querySelector("[data-dg-detail]");
    var resetBtn=card.querySelector("[data-dg-reset]");
    var zoomBtn=card.querySelector("[data-dg-zoom]");

    bindStageScroll(stage);
    var ctrl=wireDiagramSvg(stage||card, details, function(activeId, info){
      if(!activeId){
        if(fold) fold.classList.remove("is-open");
        if(resetBtn) resetBtn.style.display="none";
        return;
      }
      if(detailEl && info){
        detailEl.innerHTML="<b>"+info.title+"</b>"+info.html;
      }
      if(fold) fold.classList.add("is-open");
      if(resetBtn) resetBtn.style.display="";
    });
    if(resetBtn) resetBtn.addEventListener("click",function(){ctrl.select("");});
    if(zoomBtn) zoomBtn.addEventListener("click",function(){openDiagramModal(card, details, ctrl.getActive(), zoomBtn);});
  });
})();
`;
