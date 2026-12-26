/** Pure ESM. World units are independent of viewport, zoom and devicePixelRatio. */
const PAD = 48, INSET = 60, HEADER = 72, GAP = 88;
const W = 264, H = 120, STEP_X = W + 104, STEP_Y = H + 76;
const point = (x, y) => ({ x, y });
const intersects = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w &&
  a.y < b.y + b.h && b.y < a.y + a.h;

// The ordered group is the outer layer. Longest prerequisite paths within
// each group determine columns, so a new week starts on the left again.
function cells(members, edges) {
  const ranks = new Map(members.map(n => [n.id, n.rank ?? 0]));
  const next = new Map(members.map(n => [n.id, []]));
  const degree = new Map(members.map(n => [n.id, 0]));
  for (const { from, to, type } of edges) {
    if (type !== "prereq" || !next.has(from) || !next.has(to)) continue;
    next.get(from).push(to);
    degree.set(to, degree.get(to) + 1);
  }
  const queue = members.filter(n => !degree.get(n.id)).map(n => n.id);
  for (const id of queue) {
    for (const child of next.get(id)) {
      ranks.set(child, Math.max(ranks.get(child), ranks.get(id) + 1));
      degree.set(child, degree.get(child) - 1);
      if (!degree.get(child)) queue.push(child);
    }
  }
  // Reserve explicit lanes before assigning unconstrained cards. Ties are
  // stable in source order. A prerequisite wins over an impossible rank.
  const used = new Set();
  const result = new Map();
  const priority = n => n.lane != null ? 0 : n.kind === "lab" ? 2 : 1;
  for (const n of [...members].sort((a, b) => priority(a) - priority(b))) {
    const rank = ranks.get(n.id);
    let lane = n.lane ?? (n.kind === "lab" ? 1 : 0);
    while (used.has(`${rank}/${lane}`)) lane++;
    used.add(`${rank}/${lane}`);
    result.set(n.id, { rank, lane });
  }
  return result;
}

function ports({ x, y, w, h }) {
  return {
    in: point(x, y + h / 2), out: point(x + w, y + h / 2),
    top: point(x + w / 2, y), bottom: point(x + w / 2, y + h)
  };
}

// Test the final positions as a batch so a swap or a multi-card drag works.
// Rollbacks can expose a new collision at the previous location. Each pass
// discards at least one move, eventually reaching the safe base grid.
function applyOffsets(cards, positions, frame, conflicts) {
  if (!positions) return cards;
  const moved = cards.map(card => {
    const offset = positions[card.id];
    if (!offset || (offset.dx === 0 && offset.dy === 0)) return card;
    const x = card.x + offset.dx, y = card.y + offset.dy;
    if (x < frame.x + 28 || y < frame.y + HEADER + 28 ||
        !Number.isSafeInteger(Math.ceil(x + W + INSET)) ||
        !Number.isSafeInteger(Math.ceil(y + H + INSET))) {
      conflicts.push({ id: card.id, offset });
      return card;
    }
    return { ...card, x, y };
  });
  let changed;
  do {
    changed = false;
    for (let i = moved.length - 1; i >= 0; i--) {
      if (moved[i] === cards[i]) continue;
      const hit = moved.find(other => other !== moved[i] && intersects(moved[i], other));
      if (!hit) continue;
      const { id } = cards[i];
      conflicts.push({ id, other: hit.id, offset: positions[id] });
      moved[i] = cards[i];
      changed = true;
    }
  } while (changed);
  return moved;
}

function cubic(a, b, c, d) {
  const path = `M ${a.x} ${a.y} C ${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`;
  const mid = k => (a[k] + 3 * b[k] + 3 * c[k] + d[k]) / 8;
  return { path, labelPos: point(mid("x"), mid("y")) };
}

// Round each bend of a route through the gaps between rows and columns.
function rounded(points, labelPos) {
  const toward = (a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.min(0.5, 26 / Math.hypot(dx, dy));
    return `${a.x + dx * t} ${a.y + dy * t}`;
  };
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    path += ` L ${toward(p, points[i - 1])} C ${p.x} ${p.y} ${p.x} ${p.y} ${toward(p, points[i + 1])}`;
  }
  const end = points[points.length - 1];
  return { path: path + ` L ${end.x} ${end.y}`, labelPos };
}

function route(a, b, groupMap, rail) {
  const right = a.x < b.x, down = a.y < b.y;
  const s = right ? a.ports.out : a.ports.in;
  const t = right ? b.ports.in : b.ports.out;
  const lab = a.kind === "lab" || b.kind === "lab";
  if (a.groupId !== b.groupId) {
    // Exit through the nearest row gutter, then arc around intervening groups.
    const start = down ? a.ports.bottom : a.ports.top;
    const end = down ? b.ports.top : b.ports.bottom;
    const sy = start.y + (down ? 34 : -34), ey = end.y + (down ? -34 : 34);
    return rounded([start, point(start.x, sy), point(rail, sy), point(rail, ey),
      point(end.x, ey), end], point(rail, (sy + ey) / 2));
  }
  if (Math.abs(a.x - b.x) <= STEP_X && Math.abs(a.x - b.x) > W && Math.abs(a.y - b.y) <= STEP_Y) {
    const x = (s.x + t.x) / 2;
    const bend = lab && s.y === t.y ? 32 : 0;
    return cubic(s, point(x, s.y + bend), point(x, t.y + bend), t);
  }
  if (a.x === b.x && Math.abs(a.y - b.y) <= STEP_Y) {
    const start = down ? a.ports.bottom : a.ports.top;
    const end = down ? b.ports.top : b.ports.bottom;
    const y = (start.y + end.y) / 2;
    return cubic(start, point(start.x + 24, y), point(end.x + 24, y), end);
  }
  const g = groupMap.get(a.groupId);
  const y = lab ? g.y + g.h - 28 : g.y + HEADER + 26;
  const sx = s.x + (right ? 36 : -36), tx = t.x + (right ? -36 : 36);
  return rounded([s, point(sx, s.y), point(sx, y), point(tx, y),
    point(tx, t.y), t], point((sx + tx) / 2, y));
}

/**
 * Returns fresh group/node/edge/exam arrays including their source fields.
 * opts.userOverlay replaces the embedded overlay. Invalid drags are reported
 * in conflicts and never cause overlapping or out-of-frame output.
 */
export function layoutGraph(graphData, opts = {}) {
  const overlay = opts.userOverlay ?? graphData.userOverlay ?? {};
  const source = [...graphData.nodes, ...(overlay.customNodes ?? [])];
  const links = [...graphData.edges, ...(overlay.customEdges ?? [])];
  const groups = [], nodes = [], exams = [], conflicts = [];
  let y = PAD, right = PAD;
  for (const group of [...graphData.groups].sort((a, b) => a.order - b.order)) {
    const members = source.filter(n => n.groupId === group.id);
    const grid = cells(members, links);
    const frame = { ...group, x: PAD, y, w: INSET * 2 + W, h: HEADER + INSET * 2 };
    const cards = members.map(n => {
      const { rank, lane } = grid.get(n.id);
      return { ...n, rank, lane, x: PAD + INSET + rank * STEP_X,
        y: y + HEADER + INSET + lane * STEP_Y, w: W, h: H };
    });
    for (const card of applyOffsets(cards, overlay.positions, frame, conflicts)) {
      card.ports = ports(card);
      frame.w = Math.max(frame.w, card.x + W + INSET - PAD);
      frame.h = Math.max(frame.h, card.y + H + INSET - y);
      nodes.push(card);
    }
    groups.push(frame);
    right = Math.max(right, frame.x + frame.w);
    y += frame.h + GAP;
    for (const exam of graphData.exams ?? []) {
      if (exam.afterGroup !== group.id) continue;
      exams.push({ ...exam, x: PAD + (frame.w - W) / 2, y, w: W, h: 80 });
      y += 80 + GAP;
    }
  }
  const byId = new Map(nodes.map(n => [n.id, n]));
  const groupMap = new Map(groups.map(g => [g.id, g]));
  let rails = 0;
  const edges = links.map(edge => {
    const a = byId.get(edge.from), b = byId.get(edge.to);
    if (!a || !b) {
      // A remote endpoint has no local coordinates. Draw an outward stub.
      const local = a ?? b;
      if (!local || !edge.externalRef) throw new Error(`Unknown endpoint: ${edge.id}`);
      const p = local.ports.out, q = point(p.x + 44, p.y);
      return { ...edge, ...(a ? cubic(p, p, q, q) : cubic(q, q, p, p)) };
    }
    const rail = a.groupId === b.groupId ? 0 : right + 52 + 32 * rails++;
    return { ...edge, ...route(a, b, groupMap, rail) };
  });
  const width = right + (rails ? 52 + 32 * rails : 0) + PAD;
  const height = y - GAP + PAD;
  return { groups, nodes, edges, exams, width, height, padding: PAD, conflicts };
}
