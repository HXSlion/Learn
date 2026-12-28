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
.dg-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px 12px;flex-wrap:wrap;margin-bottom:12px}
.dg-head-main{min-width:0;flex:1 1 220px}
.dg-head h2{margin:0;font-size:19px}
.dg-actions{display:flex;align-items:center;gap:0;flex:0 0 auto;margin-top:2px}
.dg-reset-btn{
  padding:4px 0;max-width:0;margin-right:0;border-width:0;font-size:12px;
  white-space:nowrap;overflow:hidden;
  opacity:0;pointer-events:none;transform:scale(.94);
  transition:max-width var(--dur-mid,220ms) var(--ease-fold),
             padding var(--dur-mid,220ms) var(--ease-fold),
             margin-right var(--dur-mid,220ms) var(--ease-fold),
             opacity var(--dur-fast) var(--ease-apple),
             transform var(--dur-fast) var(--ease-apple);
}
.dg-reset-btn.is-show{max-width:96px;padding:4px 10px;margin-right:6px;border-width:1.5px;opacity:1;pointer-events:auto;transform:scale(1)}
html[data-style="brutalist"] .dg-reset-btn.is-show{border-width:2px}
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
.dg-svg{
  display:block;width:100%;height:auto;
  max-width:calc(var(--dg-w,720) * 1px);
  min-width:calc(var(--dg-w,720) * 0.88px);
  margin:0 auto;overflow:visible;
}
.dg-edge{
  fill:none;stroke:color-mix(in srgb,var(--ink) 72%,var(--bg));stroke-width:2.1;
  transition:opacity var(--dur-fast) var(--ease-out),stroke var(--dur-fast);
}
.dg-edge.is-dashed{stroke-dasharray:6 5}
.dg-edge.is-dim{opacity:.22}
.dg-edge.is-hi{stroke:var(--accent);stroke-width:2.8}
.dg-elbl-bg{fill:var(--lab-surface);stroke:var(--lab-border-soft);stroke-width:1.2}
.dg-elbl{
  font:800 11.5px var(--sans,system-ui,sans-serif);fill:var(--ink2);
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
.dg-ntitle{font:800 14.5px var(--round);fill:var(--ink);text-anchor:middle;dominant-baseline:central}
.xa-night .dg-node[data-dg-tone="accent"] .dg-ntitle{fill:var(--on-accent)}
.dg-nsub{font:600 12px var(--sans,system-ui,sans-serif);fill:var(--ink2);text-anchor:middle;dominant-baseline:central}
.xa-night .dg-node[data-dg-tone="accent"] .dg-nsub{fill:var(--on-accent);opacity:.88}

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
  width:min(1080px,100%);height:min(84dvh,740px);max-height:calc(100dvh - 32px);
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
  position:relative;flex:1 1 auto;min-height:240px;overflow:hidden;
  background:var(--lab-surface-2);
}
.dg-modal-foot{
  flex:0 0 auto;min-height:74px;max-height:32%;overflow-y:auto;
  border-top:1px solid var(--lab-border-soft);background:var(--lab-surface);
  padding:12px 16px;font-size:13.5px;line-height:1.72;color:var(--ink);
}
.dg-modal-foot:empty{display:none}
.dg-modal-foot b{color:var(--accent);margin-right:6px}
.dg-modal-hint{color:var(--ink2);font-size:12.5px}

@media (max-width:680px){
  .dg-card{padding:16px 14px}
  .dg-head{flex-direction:column;align-items:stretch;gap:8px;margin-bottom:10px}
  .dg-head-main{flex:none;width:100%}
  .dg-actions{margin-top:0;justify-content:flex-start}
  .dg-head h2{font-size:17px}
  .dg-stage{padding:14px 12px}
  /* 手机端保持 0.86x 清晰可读比例（标题 ~12.5px、副标 ~10.3px），绝不压成蚂蚁字 */
  .dg-stage .dg-svg{
    width:calc(var(--dg-w,720) * 0.86px);
    min-width:calc(var(--dg-w,720) * 0.86px);
    max-width:none;
  }
  .dg-modal{padding:8px}
  .dg-modal-panel{height:min(90dvh,720px);max-height:calc(100dvh - 16px);border-radius:14px}
  .dg-modal-bar{padding:10px 12px}
  .dg-modal-title{font-size:14px}
}
@media print{
  .dg-stage .dg-svg{min-width:0!important;width:100%!important;max-width:100%!important}
}
`;

const CJK_RE = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/;
const WIDE_ASCII_RE = /[A-Z0-9@#%&MW]/;
const THIN_ASCII_RE = /[ilI1.,:;!'|()\[\]]/;

function estimateTextW(str, fontSize) {
  let w = 0;
  for (const ch of String(str || "")) {
    if (CJK_RE.test(ch)) w += fontSize * 1.08;
    else if (ch === " ") w += fontSize * 0.34;
    else if (THIN_ASCII_RE.test(ch)) w += fontSize * 0.42;
    else if (WIDE_ASCII_RE.test(ch)) w += fontSize * 0.72;
    else w += fontSize * 0.58;
  }
  return w;
}

function splitTokens(text) {
  const s = String(text || "").trim();
  if (!s) return [];
  const out = [];
  let buf = "";
  const flush = () => { if (buf) { out.push(buf); buf = ""; } };
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === " ") {
      flush();
      out.push(" ");
    } else if (CJK_RE.test(ch)) {
      if (ch === "（" || ch === "「" || ch === "《") {
        flush();
        buf = ch;
      } else if (ch === "）" || ch === "」" || ch === "》" || ch === "：" || ch === "、" || ch === "，") {
        buf += ch;
        flush();
      } else {
        flush();
        out.push(ch);
      }
    } else if (ch === "/" || ch === "·" || ch === "→" || ch === ":") {
      flush();
      out.push(ch);
    } else {
      buf += ch;
    }
  }
  flush();
  return out;
}

function wrapDiagramText(text, maxPx, fontSize) {
  const raw = String(text || "").trim();
  if (!raw) return [];
  if (estimateTextW(raw, fontSize) <= maxPx) return [raw];

  const tokens = splitTokens(raw);
  // 优先找最均衡的 2 行折断点（让上下两行视觉长度接近，不留孤字）
  let bestPair = null;
  let bestScore = Infinity;
  for (let i = 1; i < tokens.length; i++) {
    const left = tokens.slice(0, i).join("").trim();
    const right = tokens.slice(i).join("").trim();
    if (!left || !right) continue;
    const lw = estimateTextW(left, fontSize);
    const rw = estimateTextW(right, fontSize);
    if (lw <= maxPx && rw <= maxPx) {
      const diff = Math.abs(lw - rw);
      // 略微偏好在分隔符后断开
      const prev = tokens[i - 1];
      const next = tokens[i];
      const bonus = prev === " " || prev === "·" || prev === "/" || prev === "：" || next === "（" ? -18 : 0;
      if (diff + bonus < bestScore) {
        bestScore = diff + bonus;
        bestPair = [left, right];
      }
    }
  }
  if (bestPair) return bestPair;

  // 超出 2 行时按贪心切分（含超长英文词字符级兜底，确保绝不溢出）
  const lines = [];
  let cur = "";
  for (const tok of tokens) {
    const cand = (cur + tok).trim();
    if (!cur || estimateTextW(cand, fontSize) <= maxPx) {
      cur = cur ? cur + tok : tok.trimStart();
    } else {
      if (cur.trim()) lines.push(cur.trim());
      if (estimateTextW(tok.trim(), fontSize) > maxPx) {
        let part = "";
        for (const ch of tok.trim()) {
          if (part && estimateTextW(part + ch, fontSize) > maxPx) {
            lines.push(part);
            part = ch;
          } else {
            part += ch;
          }
        }
        cur = part;
      } else {
        cur = tok.trimStart();
      }
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines.length ? lines : [raw];
}

export function renderDiagramBlock(b, idx, { rich, hrich }) {
  const nodes = Array.isArray(b.nodes) ? b.nodes : [];
  const edges = Array.isArray(b.edges) ? b.edges : [];
  if (!nodes.length) return "";

  const measureLabelW = (txt) => {
    const w = estimateTextW(String(txt || ""), 11.5) + 20;
    return Math.max(50, Math.ceil(w));
  };
  const posQuick = new Map(nodes.map((n) => [n.id, { col: Number(n.col || 0), row: Number(n.row || 0) }]));
  const occupied = new Set(nodes.map((n) => `${Number(n.col || 0)},${Number(n.row || 0)}`));
  const maxCol = Math.max(...nodes.map((n) => Number(n.col || 0)));
  const maxRow = Math.max(...nodes.map((n) => Number(n.row || 0)));
  const cols = maxCol + 1;
  const rows = maxRow + 1;

  // 按每列间隙独立计算水平间距（不再因单条长标签把全图所有间距连坐撑爆）
  const colGap = Array.from({ length: Math.max(0, cols - 1) }, () => (cols >= 4 ? 42 : 46));
  const rowGap = Array.from({ length: Math.max(0, rows - 1) }, () => 56);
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
        const needed = measureLabelW(e.label) + 14;
        if (hi - lo === 1) {
          colGap[lo] = Math.max(colGap[lo], needed);
        }
      }
    } else if (a.row !== c.row && e.label) {
      const loR = Math.min(a.row, c.row);
      if (Math.abs(a.row - c.row) === 1) rowGap[loR] = Math.max(rowGap[loR], 68);
    }
  });

  // 按列独立算宽：空列（如 2.5 的占位中列）收窄为 54px；有节点列在舒展范围内自适应
  const minColW = cols >= 4 ? 176 : cols === 3 ? 184 : 244;
  const maxColW = cols >= 4 ? 204 : cols === 3 ? 198 : 284;
  const colHasNodes = Array.from({ length: cols }, (_, c) => nodes.some((n) => Number(n.col || 0) === c));
  const colW = Array.from({ length: cols }, (_, c) => {
    if (!colHasNodes[c]) return 54;
    let ideal = minColW;
    nodes
      .filter((n) => Number(n.col || 0) === c)
      .forEach((n) => {
        const tw = estimateTextW(n.title || "", 14.5) + 32;
        const sw = estimateTextW(n.sub || "", 12) + 32;
        // 尽量单行放下中短标签，超长标签则留给 2 行自动折行，不撑破画布
        const want = Math.max(tw, sw);
        if (want <= maxColW) ideal = Math.max(ideal, Math.ceil(want));
        else ideal = maxColW;
      });
    return Math.min(maxColW, Math.max(minColW, ideal));
  });

  // 预折行并按行动态撑高（确保跨平台不同中文字体仍有充足留白，零贴边溢出）
  const TITLE_LH = 19.5;
  const SUB_LH = 16.5;
  const nodeLayout = new Map();
  const rowH = Array.from({ length: rows }, () => 68);
  nodes.forEach((n) => {
    const c = Number(n.col || 0);
    const r = Number(n.row || 0);
    const innerMax = colW[c] - 28; // 左右各留 14px 内边距
    const tLines = wrapDiagramText(n.title || "", innerMax, 14.5);
    const sLines = n.sub ? wrapDiagramText(n.sub, innerMax, 12) : [];
    const textBlockH = tLines.length * TITLE_LH + (sLines.length ? 6 + sLines.length * SUB_LH : 0);
    const neededH = Math.max(68, Math.ceil(textBlockH + 24));
    rowH[r] = Math.max(rowH[r], neededH);
    nodeLayout.set(n.id, { tLines, sLines, textBlockH });
  });

  const padX = 20;
  const padTop = hasTopArch ? 58 : 20;
  const padBot = 20;

  const colX = [];
  let curX = padX;
  for (let c = 0; c < cols; c++) {
    colX.push(curX);
    curX += colW[c] + (c < cols - 1 ? colGap[c] : 0);
  }
  const svgW = curX + padX;

  const rowY = [];
  let curY = padTop;
  for (let r = 0; r < rows; r++) {
    rowY.push(curY);
    curY += rowH[r] + (r < rows - 1 ? rowGap[r] : 0);
  }
  const svgH = curY + padBot;

  const pos = new Map();
  nodes.forEach((n) => {
    const c = Number(n.col || 0);
    const r = Number(n.row || 0);
    const w = colW[c];
    const h = rowH[r];
    const x = colX[c];
    const y = rowY[r];
    pos.set(n.id, { cx: x + w / 2, cy: y + h / 2, x, y, w, h, n });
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
      y1 = a.cy + dir * (a.h / 2);
      y2 = c.cy - dir * (c.h / 2 + 3);
    } else {
      const dir = dx >= 0 ? 1 : -1;
      x1 = a.cx + dir * (a.w / 2);
      x2 = c.cx - dir * (c.w / 2 + 3);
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
      const lay = nodeLayout.get(n.id);
      const tone = n.tone || "plain";
      let yCursor = p.cy - lay.textBlockH / 2;
      const tSpans = lay.tLines
        .map((line) => {
          const ly = yCursor + TITLE_LH / 2;
          yCursor += TITLE_LH;
          return `<text class="dg-ntitle" x="${p.cx}" y="${ly.toFixed(1)}">${esc(line)}</text>`;
        })
        .join("");
      let sSpans = "";
      if (lay.sLines.length) {
        yCursor += 6;
        sSpans = lay.sLines
          .map((line) => {
            const ly = yCursor + SUB_LH / 2;
            yCursor += SUB_LH;
            return `<text class="dg-nsub" x="${p.cx}" y="${ly.toFixed(1)}">${esc(line)}</text>`;
          })
          .join("");
      }
      return `<g class="dg-node" data-dg-node="${esc(n.id)}" data-dg-tone="${esc(tone)}" tabindex="0" role="button" aria-label="${esc(n.title)}">
        <rect class="dg-node-ring" x="${p.x - 4}" y="${p.y - 4}" width="${p.w + 8}" height="${p.h + 8}" rx="15"/>
        <rect class="dg-node-box" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="12"/>
        ${tSpans}
        ${sSpans}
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
        <button type="button" class="lab-btn is-ghost dg-reset-btn" data-dg-reset aria-hidden="true" tabindex="-1">取消聚焦</button>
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

// 两种看图器共用。先收集全部局部 ID，再处理前向引用、内联样式和嵌套定义。
export function cloneFigure(source) {
  const copy = source.cloneNode(true);
  const ids = new Map();
  for (const node of copy.querySelectorAll("[id]")) {
    const base = node.id + "-modal-";
    let n = 1;
    while (document.getElementById(base + n)) n++;
    ids.set(node.id, base + n);
    node.id = base + n;
  }
  if (!ids.size) return copy;
  const urls = value => value.replace(/url\(\s*(['"]?)#([^'")\s]+)\1\s*\)/g,
    (match, quote, id) => ids.has(id) ? "url(#" + ids.get(id) + ")" : match);
  for (const node of [copy, ...copy.querySelectorAll("*")]) {
    for (const attr of node.attributes) {
      const value = attr.value;
      if (attr.localName === "href" && value.startsWith("#") && ids.has(value.slice(1))) {
        attr.value = "#" + ids.get(value.slice(1));
      } else if (attr.name === "aria-labelledby" || attr.name === "aria-describedby") {
        attr.value = value.replace(/\S+/g, id => ids.get(id) || id);
      } else if (value.includes("url(")) attr.value = urls(value);
    }
    if (node.localName === "style") node.textContent = urls(node.textContent);
  }
  return copy;
}

export const DIAGRAM_JS = `
(function(){
  ${cloneFigure.toString()}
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
        '<div class="dg-modal-view pz-stage" data-dgm-view><div class="pz-world" data-dgm-world></div></div>'+
        '<div class="dg-modal-foot" data-dgm-foot><span class="dg-modal-hint">点击节点查看详解 · 拖拽平移 · 滚轮/双指缩放 · 双击切换适应</span></div>'+
      '</div>';
    modal.querySelector(".dg-modal-title").textContent=title;

    var clone=cloneFigure(srcSvg);
    clone.querySelectorAll(".is-on,.is-dim,.is-hi").forEach(function(el){
      el.classList.remove("is-on","is-dim","is-hi");
    });
    var view=modal.querySelector("[data-dgm-view]");
    var world=modal.querySelector("[data-dgm-world]");
    var foot=modal.querySelector("[data-dgm-foot]");
    var pctEl=modal.querySelector("[data-dgm-pct]");
    world.appendChild(clone);
    document.body.appendChild(modal);
    document.documentElement.classList.add("dg-modal-lock");

    var pz=window.__labPanZoom ? window.__labPanZoom(view, world, {
      natW: natW,
      natH: natH,
      pad: window.innerWidth<=680 ? 14 : 26,
      minScale: 0.45,
      maxScale: 3.0,
      maxFitScale: 1.35,
      onChange: function(s){ pctEl.textContent=Math.round(s*100)+"%"; }
    }) : null;

    var ctrl=wireDiagramSvg(world, details, function(id, info){
      var nextFoot=(id && info)
        ? ("<b>"+info.title+"</b>"+info.html)
        : '<span class="dg-modal-hint">点击节点查看详解 · 拖拽平移 · 滚轮/双指缩放 · 双击切换适应</span>';
      if(window.__labSwap && modal.classList.contains("is-open")){
        window.__labSwap(foot, function(){ foot.innerHTML=nextFoot; }, { height:true, dy:0 });
      }else{
        foot.innerHTML=nextFoot;
      }
    });
    if(initialId) ctrl.select(initialId);

    requestAnimationFrame(function(){
      modal.classList.add("is-open");
    });

    modal.querySelector("[data-dgm-in]").addEventListener("click",function(){ if(pz) pz.zoomBy(1.22, true); });
    modal.querySelector("[data-dgm-out]").addEventListener("click",function(){ if(pz) pz.zoomBy(1/1.22, true); });
    modal.querySelector("[data-dgm-fit]").addEventListener("click",function(){ if(pz) pz.fit(true); });

    function close(){
      if(pz){ pz.destroy(); pz=null; }
      modal.classList.remove("is-open");
      document.documentElement.classList.remove("dg-modal-lock");
      window.removeEventListener("keydown", onKey);
      var noMotion=document.documentElement.getAttribute("data-motion")==="off" ||
        (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setTimeout(function(){ modal.remove(); if(triggerBtn) try{ triggerBtn.focus({preventScroll:true}); }catch(err){} }, noMotion ? 0 : 220);
    }
    function onKey(e){
      if(e.key==="Escape") close();
      else if(pz && (e.key==="+" || e.key==="=")){ e.preventDefault(); pz.zoomBy(1.22, true); }
      else if(pz && e.key==="-"){ e.preventDefault(); pz.zoomBy(1/1.22, true); }
      else if(pz && e.key==="0"){ e.preventDefault(); pz.fit(true); }
    }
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
        if(resetBtn){ resetBtn.classList.remove("is-show"); resetBtn.setAttribute("aria-hidden","true"); resetBtn.tabIndex=-1; }
        return;
      }
      if(detailEl && info){
        var nextHtml="<b>"+info.title+"</b>"+info.html;
        var alreadyOpen=!!(fold && fold.classList.contains("is-open"));
        if(window.__labSwap) window.__labSwap(detailEl, function(){ detailEl.innerHTML=nextHtml; }, { height:alreadyOpen });
        else detailEl.innerHTML=nextHtml;
      }
      if(fold) fold.classList.add("is-open");
      if(resetBtn){ resetBtn.classList.add("is-show"); resetBtn.removeAttribute("aria-hidden"); resetBtn.tabIndex=0; }
    });
    if(resetBtn) resetBtn.addEventListener("click",function(){ctrl.select("");});
    if(zoomBtn) zoomBtn.addEventListener("click",function(){openDiagramModal(card, details, ctrl.getActive(), zoomBtn);});
  });
})();
`;
