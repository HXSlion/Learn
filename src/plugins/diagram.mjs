/* ============================================================
   Learn · 跨学科引擎 3：声明式矢量结构与通路图（Diagram Engine）
   - 纯 JSON 声明 nodes（grid col/row）与 edges（solid/dashed + 标签），零手写坐标
   - 自动排布矢量 SVG 圆角纸片节点与贝塞尔箭头；点击任意节点触发「焦点退让」并在 .smooth-fold 中展开详解
   - 跨学科复用：CS 201 继承/接口/引用/树图 · BIO 110 代谢通路 · EAP 论证结构图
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
.dg-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.dg-head h2{margin:0;font-size:19px}
.dg-stage{
  border:2px solid var(--line);border-radius:14px;background:var(--lab-surface-2);
  padding:12px;overflow-x:auto;
}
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
  padding:12px 15px;border:2px dashed var(--accent);border-radius:13px;
  background:var(--lab-surface-2);font-size:13.5px;line-height:1.75;color:var(--ink);
}
.dg-detail b{color:var(--accent);margin-right:6px}
@media (max-width:560px){.dg-card{padding:16px 14px}}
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

  return `<section class="dg-card" data-diagram-card>
    <script type="application/json" data-dg-details>${JSON.stringify(detailsMap).replace(/</g, "\\u003c")}</script>
    <div class="dg-head">
      <div>
        <div class="lbl" style="margin-bottom:2px">${rich(b.label || "结构关系图")}</div>
        <h2>${hrich(b.title || "点击节点查看关系与职责")}</h2>
      </div>
      <button type="button" class="lab-btn is-ghost" data-dg-reset style="padding:4px 10px;font-size:12px;display:none">取消聚焦</button>
    </div>
    ${b.text ? `<p class="sub" style="margin:0 0 12px">${rich(b.text)}</p>` : ""}
    <div class="dg-stage">
      <svg class="dg-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="${esc(b.title || "结构图")}">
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
    <div class="smooth-fold dg-detail-fold" data-dg-fold>
      <div class="smooth-fold-in">
        <div class="dg-detail" data-dg-detail></div>
      </div>
    </div>
  </section>`;
}

export const DIAGRAM_JS = `
(function(){
  document.querySelectorAll("[data-diagram-card]").forEach(function(card){
    var dataEl=card.querySelector("[data-dg-details]");
    if(!dataEl) return;
    var details={};
    try{details=JSON.parse(dataEl.textContent||"{}");}catch(e){}
    var fold=card.querySelector("[data-dg-fold]");
    var detailEl=card.querySelector("[data-dg-detail]");
    var resetBtn=card.querySelector("[data-dg-reset]");
    var activeId="";

    function selectNode(id){
      activeId=(activeId===id)?"":id;
      var nodes=card.querySelectorAll("[data-dg-node]");
      var edges=card.querySelectorAll("[data-dg-edge]");
      if(!activeId){
        nodes.forEach(function(n){n.classList.remove("is-on","is-dim");});
        edges.forEach(function(e){e.classList.remove("is-hi","is-dim");});
        if(fold) fold.classList.remove("is-open");
        if(resetBtn) resetBtn.style.display="none";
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
      var info=details[activeId];
      if(detailEl && info){
        detailEl.innerHTML="<b>"+info.title+"</b>"+info.html;
      }
      if(fold) fold.classList.add("is-open");
      if(resetBtn) resetBtn.style.display="";
    }

    card.querySelectorAll("[data-dg-node]").forEach(function(n){
      n.addEventListener("click",function(){selectNode(n.getAttribute("data-dg-node"));});
      n.addEventListener("keydown",function(e){
        if(e.key==="Enter" || e.key===" "){e.preventDefault();selectNode(n.getAttribute("data-dg-node"));}
      });
    });
    if(resetBtn) resetBtn.addEventListener("click",function(){selectNode("");});
  });
})();
`;
