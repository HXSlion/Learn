/** Pure world geometry. The offline map embeds this same engine for live routing. */
export function createLayoutEngine() {
  const W = 228, H = 92, PAD = 56, TOP = 80, STEP = H + 52, STRIDE = W + 122;
  const point = (x, y) => ({ x, y });
  const intersects = (a, b) => a.x < b.x + W && b.x < a.x + W && a.y < b.y + H && b.y < a.y + H;

  function ports({ x, y, w, h }) {
    return {
      in: point(x, y + h / 2), out: point(x + w, y + h / 2),
      top: point(x + w / 2, y), bottom: point(x + w / 2, y + h)
    };
  }

  function cubic(a, b, c, d) {
    const mid = k => (a[k] + 3 * b[k] + 3 * c[k] + d[k]) / 8;
    return { path: `M ${a.x} ${a.y} C ${b.x} ${b.y} ${c.x} ${c.y} ${d.x} ${d.y}`,
      labelPos: point(mid("x"), mid("y")) };
  }

  // A corridor and any virtual layer waypoints travel with the edge. During a
  // drag only its endpoints change. No DOM measurements or graph scans needed.
  function routeEdge(edge, a, b) {
    if (!a || !b) {
      if (!(a || b) || !edge.externalRef) throw new Error(`Unknown endpoint: ${edge.id}`);
      const p = ports(a || b).out, q = point(p.x + 40, p.y);
      return a ? cubic(p, p, q, q) : cubic(q, q, p, p);
    }
    const dir = b.x >= a.x ? 1 : -1;
    const s = ports(a)[dir > 0 ? "out" : "in"], t = ports(b)[dir > 0 ? "in" : "out"];
    if (edge.corridor != null && Math.abs(a.x - b.x) > W + 60) {
      const y = edge.corridor, x = (s.x + t.x) / 2;
      const gap = Math.min(48, Math.abs(t.x - s.x) / 4) * dir;
      const left = s.x + gap, right = t.x - gap;
      const arch = Math.sign((s.y + t.y) / 2 - y) * 16;
      return {
        path: `M ${s.x} ${s.y} C ${left} ${s.y} ${left} ${y + arch} ${left + gap} ${y + arch}` +
          ` C ${x} ${y - arch / 3} ${x} ${y - arch / 3} ${right - gap} ${y + arch}` +
          ` C ${right} ${y + arch} ${right} ${t.y} ${t.x} ${t.y}`,
        labelPos: point(x, y)
      };
    }
    if (Math.abs(a.x - b.x) < W && Math.abs(a.y - b.y) < STEP * 1.45) {
      const down = a.y < b.y;
      const start = ports(a)[down ? "bottom" : "top"], end = ports(b)[down ? "top" : "bottom"];
      const y = (start.y + end.y) / 2;
      return cubic(start, point(start.x + 18, y), point(end.x + 18, y), end);
    }
    if (Math.abs(a.x - b.x) < W) {
      const p = ports(a).out, q = ports(b).out, x = Math.max(p.x, q.x) + 58;
      return cubic(p, point(x, p.y), point(x, q.y), q);
    }
    // Traverse intermediate columns horizontally. Every bend is confined
    // to the empty gutter between columns, including reverse cross-links.
    if (edge.lanes?.length) {
      const points = [s];
      for (const { x, y } of edge.lanes) {
        if (dir * (x - s.x) <= W / 2 || dir * (t.x - x) <= W / 2) continue;
        points.push(point(x - dir * W / 2, y), point(x + dir * W / 2, y));
      }
      points.push(t);
      let path = "", labelPos;
      for (let i = 1; i < points.length; i++) {
        const p = points[i - 1], q = points[i], mid = (p.x + q.x) / 2;
        const segment = cubic(p, point(mid, p.y), point(mid, q.y), q);
        path += path ? segment.path.slice(segment.path.indexOf(" C")) : segment.path;
        if (i === points.length / 2) labelPos = segment.labelPos;
      }
      return { path, labelPos };
    }
    const waypoints = (edge.via || []).filter(p => dir * (p.x - s.x) > 0 && dir * (t.x - p.x) > 0);
    const points = [s, ...waypoints, t];
    let path = "", labelPos;
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], q = points[i], bend = (q.x - p.x) * .5;
      const lift = edge.type === "cross" ? -26 : 0;
      const segment = cubic(p, point(p.x + bend, p.y + lift), point(q.x - bend, q.y + lift), q);
      path += path ? segment.path.slice(segment.path.indexOf(" C")) : segment.path;
      if (i === Math.ceil((points.length - 1) / 2)) labelPos = segment.labelPos;
    }
    return { path, labelPos };
  }

  // Validate as a batch so swaps are possible. Reverting a move can invalidate
  // another one, but each pass removes at least one offset until stable.
  function applyOffsets(cards, positions, frame, conflicts) {
    if (!positions) return;
    const moved = new Map();
    for (const n of cards) {
      const offset = positions[n.id];
      if (!offset) continue;
      const x = n.x + offset.dx, y = n.y + offset.dy;
      if (![offset.dx, offset.dy].every(Number.isFinite) ||
          ![x, y].every(v => Number.isSafeInteger(Math.ceil(v + W + PAD))) ||
          x < frame.x + 10 || y < frame.y + (frame.id ? TOP - 20 : 10)) {
        conflicts.push({ id: n.id, offset });
      } else if (x !== n.x || y !== n.y) {
        moved.set(n, point(n.x, n.y));
        Object.assign(n, { x, y });
      }
    }
    let changed;
    do {
      changed = false;
      for (const [n, original] of moved) {
        const hit = cards.find(b => n !== b && intersects(n, b));
        if (!hit) continue;
        conflicts.push({ id: n.id, other: hit.id, offset: positions[n.id] });
        Object.assign(n, original);
        moved.delete(n);
        changed = true;
      }
    } while (changed);
  }

  // Kahn traversal with longest-path ranks. A practical is a leaf on its
  // first theory link unless it already has an explicit prerequisite.
  function layers(nodes, edges, tree) {
    const byId = new Map(nodes.map(n => [n.id, n]));
    const incoming = new Map(nodes.map(n => [n, 0]));
    const children = new Map(nodes.map(n => [n, []]));
    const deps = edges.filter(e => e.type === "prereq" && byId.has(e.from) && byId.has(e.to));
    if (tree) {
      for (const n of nodes) {
        if (n.kind !== "lab" || deps.some(e => e.to === n.id || e.from === n.id)) continue;
        const primary = edges.find(e => e.type === "lab" && e.to === n.id && byId.has(e.from) && byId.get(e.from).kind !== "lab");
        if (primary) deps.push(primary);
      }
    }
    for (const edge of deps) {
      const a = byId.get(edge.from), b = byId.get(edge.to);
      children.get(a).push(b);
      incoming.set(b, incoming.get(b) + 1);
    }
    for (const n of nodes) n.rank = 0;
    const order = nodes.filter(n => !incoming.get(n));
    for (const n of order) {
      for (const b of children.get(n)) {
        b.rank = Math.max(b.rank, n.rank + 1);
        incoming.set(b, incoming.get(b) - 1);
        if (!incoming.get(b)) order.push(b);
      }
    }
    if (order.length !== nodes.length) throw new Error("Cyclic prerequisites");
    return { byId, deps, order, children };
  }

  function weekLayout(groups, nodes, edges, exams, positions, conflicts) {
    const index = new Map(groups.map((g, i) => [g.id, g.order ?? i]));
    const weeks = new Map(nodes.map(n => [n.id, index.get(n.groupId)]));
    const spans = edges.filter(e => Math.abs(weeks.get(e.to) - weeks.get(e.from)) >= 2);
    const margin = PAD + Math.ceil(spans.length / 2) * 24;
    let x = PAD, bottom = margin + TOP;
    for (const g of groups) {
      const cards = nodes.filter(n => n.groupId === g.id);
      const { order } = layers(cards, edges, false);
      order.sort((a, b) => (a.kind === "lab") - (b.kind === "lab") || String(a.secId).localeCompare(String(b.secId), "en", { numeric: true }));
      const rows = cards.length > 6 ? Math.ceil(cards.length / 2) : Math.max(1, cards.length);
      Object.assign(g, { x, y: margin, w: W + 80, h: TOP + 36 });
      order.forEach((n, i) => {
        n.x = x + 40 + Math.floor(i / rows) * STRIDE;
        n.y = margin + TOP + (i % rows) * STEP;
      });
      applyOffsets(cards, positions, g, conflicts);
      for (const n of cards) {
        g.w = Math.max(g.w, n.x + W + 40 - x);
        g.h = Math.max(g.h, n.y + H + 36 - margin);
      }
      bottom = Math.max(bottom, g.y + g.h);
      x += g.w + 32;
      const markers = exams.filter(e => e.afterGroup === g.id);
      if (!markers.length) x += 32;
      for (const exam of markers) {
        // Reserve a conservative 14px advance before the browser can measure
        // the actual font. Keep the same gutter on either side of the marker.
        const advance = Array.from(exam.title).reduce((sum, c) =>
          sum + (/\s/.test(c) ? 5 : /[0-9]/.test(c) ? 10 : 14), 0);
        Object.assign(exam, { x, y: margin, w: Math.max(124, advance + 60) });
        x += exam.w + 32;
      }
    }
    for (const exam of exams) exam.h = bottom - margin;
    // Shorter journeys to the nearest gutter get first choice, with equal
    // capacity above and below. Longer spans run farther from the groups.
    const byId = new Map(nodes.map(n => [n.id, n]));
    const cost = e => byId.get(e.from).y + byId.get(e.to).y;
    const span = e => Math.abs(weeks.get(e.to) - weeks.get(e.from));
    spans.sort((a, b) => cost(a) - cost(b));
    const top = spans.splice(0, Math.ceil(spans.length / 2));
    for (const side of [top, spans]) {
      side.sort((a, b) => span(a) - span(b)).forEach((e, i) => {
        const gap = 48 + i * 24;
        e.corridor = side === top ? margin - gap : bottom + gap;
      });
    }
    return { groups, exams, branches: [], width: x - 32 + PAD, height: bottom + margin };
  }

  // Subdivide long edges before barycenter sweeps so every inversion is
  // measured at the layer boundary where it actually occurs.
  function treeLayout(nodes, edges, positions, conflicts) {
    const { byId, deps, order, children } = layers(nodes, edges, true);
    const columns = Array.from({ length: Math.max(0, ...nodes.map(n => n.rank)) + 1 }, () => []);
    const parents = new Map(), next = new Map(), via = new Map();
    function insert(n) {
      columns[n.rank].push(n);
      parents.set(n, []);
      next.set(n, []);
    }
    nodes.forEach(insert);
    for (const edge of deps) {
      let a = byId.get(edge.from);
      const b = byId.get(edge.to), virtual = [];
      for (let rank = a.rank + 1; rank < b.rank; rank++) {
        const waypoint = { rank };
        insert(waypoint);
        virtual.push(waypoint);
      }
      if (virtual.length) via.set(edge, virtual);
      for (const end of [...virtual, b]) {
        next.get(a).push(end);
        parents.get(end).push(a);
        a = end;
      }
    }
    const mean = (list, f) => list.reduce((sum, n) => sum + f(n), 0) / list.length;
    const crossings = () => {
      let count = 0;
      for (const col of columns) {
        const dest = col.map(n => next.get(n).map(b => columns[b.rank].indexOf(b)));
        dest.forEach((targets, i) => {
          for (const x of targets) for (let j = 0; j < i; j++) {
            for (const y of dest[j]) if (y > x) count++;
          }
        });
      }
      return count;
    };
    const before = crossings();
    let after = before, best = columns.map(col => col.slice());
    for (let pass = 0; pass < 8; pass++) {
      const backward = pass % 2, neighbors = backward ? next : parents;
      for (const col of backward ? [...columns].reverse() : columns) {
        const center = new Map(col.map((n, i) => {
          const near = neighbors.get(n);
          const score = near.length ? mean(near, b => columns[b.rank].indexOf(b)) : i;
          return [n, score + (n.kind === "lab" ? .25 : 0)];
        }));
        col.sort((a, b) => center.get(a) - center.get(b));
      }
      const score = crossings();
      if (score < after || pass === 0 && score === after) {
        after = score;
        best = columns.map(col => col.slice());
      }
    }

    // Compact sparse layers around their neighbours without changing order.
    // Pool adjacent violations of the minimum vertical separation.
    for (const col of best) col.forEach((n, i) => { n.y = (i - (col.length - 1) / 2) * STEP; });
    for (let pass = 0; pass < 6; pass++) {
      for (const col of pass % 2 ? [...best].reverse() : best) {
        const pools = [];
        col.forEach((n, i) => {
          const near = [...parents.get(n), ...next.get(n)];
          const target = near.length ? mean(near, b => b.y) : n.y;
          const pool = { total: target + (n.kind === "lab" ? STEP : 0) - STEP * i, size: 1 };
          while (pools.length && pools.at(-1).total / pools.at(-1).size > pool.total / pool.size) {
            const prev = pools.pop();
            pool.total += prev.total;
            pool.size += prev.size;
          }
          pools.push(pool);
        });
        let i = 0;
        for (const p of pools) for (let j = 0; j < p.size; j++, i++) col[i].y = p.total / p.size + i * STEP;
      }
    }
    const top = Math.min(0, ...best.flat().map(n => n.y));
    for (const n of best.flat()) {
      n.x = PAD + STRIDE * n.rank;
      n.y = TOP + Math.round(n.y - top);
    }
    for (const [edge, points] of via) edge.via = points.map(n => point(n.x + W / 2, n.y + H / 2));
    applyOffsets(nodes, positions, { x: 0, y: 0 }, conflicts);

    // Prefer the barycentric waypoint. For cross-links without a virtual
    // vertex, use the nearest free lane to the ideal straight-line crossing.
    for (const edge of edges) {
      const a = byId.get(edge.from), b = byId.get(edge.to);
      if (!a || !b || Math.abs(a.rank - b.rank) < 2) continue;
      const step = Math.sign(b.rank - a.rank);
      edge.lanes = [];
      for (let r = a.rank + step; r !== b.rank; r += step) {
        const x = PAD + STRIDE * r + W / 2;
        const ideal = edge.via?.find(v => v.x === x)?.y ??
          a.y + H / 2 + (b.y - a.y) * (r - a.rank) / (b.rank - a.rank);
        const cards = best[r].filter(n => n.id);
        const candidates = [ideal, ...cards.flatMap(n => [n.y - 16, n.y + H + 16])];
        const y = candidates.filter(v => cards.every(n => v <= n.y - 16 || v >= n.y + H + 16))
          .sort((p, q) => Math.abs(p - ideal) - Math.abs(q - ideal))[0];
        edge.lanes.push(point(x, y));
      }
    }

    // Split at the first substantial forks. At joins prefer a branch root
    // to keep a short tributary connected to the lessons it introduces.
    const seeds = new Set(order.filter(n => !parents.get(n).length && n.kind !== "lab").slice(0, 4));
    for (const n of order) {
      const forks = children.get(n).filter(b => b.kind !== "lab" && b.rank === n.rank + 1);
      if (forks.length > 1 && seeds.size < 3) {
        for (const b of forks.slice(1)) {
          if (seeds.size === 4) break;
          seeds.add(b);
        }
      }
    }
    // A single chain may still describe several author-defined subjects.
    if (seeds.size === 1) {
      const lanes = new Set([...seeds].map(n => n.lane));
      for (const n of order) {
        if (seeds.size === 4) break;
        if (n.kind === "lab" || n.lane == null || lanes.has(n.lane)) continue;
        lanes.add(n.lane);
        seeds.add(n);
      }
    }
    const owner = new Map(), branches = [];
    const source = new Map();
    for (const edge of deps) {
      const a = byId.get(edge.from), b = byId.get(edge.to);
      if (!source.has(b) || seeds.has(a)) source.set(b, a);
    }
    for (const n of order) {
      let branch = owner.get(source.get(n));
      if (seeds.has(n) || !branches.length) {
        branch = { id: "branch-" + branches.length, title: n.shortTitle, members: [], x: n.x, y: n.y };
        branches.push(branch);
      }
      branch ||= branches[0];
      branch.members.push(n.id);
      owner.set(n, branch);
    }
    for (const branch of branches) {
      const members = branch.members.map(id => byId.get(id));
      branch.anchor = point(branch.x, Math.max(0, branch.y - 38));
      branch.x = Math.max(0, Math.min(...members.map(n => n.x)) - 40);
      branch.y = Math.max(0, Math.min(...members.map(n => n.y)) - 48);
      branch.w = Math.max(...members.map(n => n.x)) + W + 40 - branch.x;
      branch.h = Math.max(...members.map(n => n.y)) + H + 48 - branch.y;
    }
    return { groups: [], exams: [], branches, crossings: { before, after },
      width: Math.max(PAD, ...nodes.map(n => n.x)) + W + PAD,
      height: Math.max(TOP, ...best.flat().map(n => n.y)) + H + PAD };
  }

  function layoutGraph(graphData, opts = {}) {
    const mode = opts.mode === "tree" ? "tree" : "week";
    const overlay = opts.userOverlay ?? graphData.userOverlay ?? {};
    const positions = overlay.positions?.[mode] || overlay.positions;
    const nodes = [...graphData.nodes, ...(overlay.customNodes ?? [])].map(n => ({ ...n, w: W, h: H }));
    const edges = [...graphData.edges, ...(overlay.customEdges ?? [])].map(({ via, corridor, lanes, ...edge }) => edge);
    const groups = graphData.groups.map(g => ({ ...g })).sort((a, b) => a.order - b.order);
    const exams = (graphData.exams || []).map(e => ({ ...e }));
    const conflicts = [];
    const geometry = mode === "week" ? weekLayout(groups, nodes, edges, exams, positions, conflicts)
      : treeLayout(nodes, edges, positions, conflicts);
    const byId = new Map(nodes.map(n => [n.id, n]));
    for (const n of nodes) n.ports = ports(n);
    for (const e of edges) Object.assign(e, routeEdge(e, byId.get(e.from), byId.get(e.to)));
    return { ...geometry, mode, nodes, edges, padding: PAD, conflicts };
  }

  return { layoutGraph, ports, routeEdge };
}

export const { layoutGraph } = createLayoutEngine();
export function layoutBothModes(graphData, opts = {}) {
  return { week: layoutGraph(graphData, { ...opts, mode: "week" }),
    tree: layoutGraph(graphData, { ...opts, mode: "tree" }) };
}
