// 星穹按视口平铺。平移每超过半个周期就回卷一格，超长课程也不需要世界尺寸的位图。
export function observatory(sky, uid) {
  function svg(parent, tag, attrs) {
    const item = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
    parent.append(item);
    return item;
  }
  const layers = [];
  function layer(item, depth, w, h) {
    item.style.setProperty("--tile-w", w + "px");
    item.style.setProperty("--tile-h", h + "px");
    const plane = { item, depth, w, h };
    layers.push(plane);
    return plane;
  }
  function tile({ item: root, w, h }, name, seconds = 0, delay = 0) {
    const id = uid + "-" + name;
    const pattern = svg(root, "pattern", { id, width: w, height: h, patternUnits: "userSpaceOnUse" });
    const field = svg(root, "rect", { width: "100%", height: "100%", fill: "url(#" + id + ")" });
    if (seconds) {
      field.classList.add("sm-twinkle");
      field.style.setProperty("--period", seconds + "s");
      field.style.setProperty("--phase", -delay + "s");
    }
    return pattern;
  }

  const nebula = layer(document.createElement("span"), .10, 1080, 760);
  nebula.item.className = "sm-nebula";
  sky.append(nebula.item);

  // 星图从半个图幅处开始显示。让北斗落在窄屏左上方，其余星座散布在不同方位。
  const chart = layer(svg(sky, "svg", { class: "sm-graticule" }), .24, 936, 600);
  const thread = tile(chart, "thread");
  const lights = [tile(chart, "gold", 9, 2), tile(chart, "ivory", 13, 9)];
  const flare = "M0-6Q.6-.7 4.6 0Q.6.7 0 6Q-.6.7-4.6 0Q-.6-.7 0-6Z";
  const glow = svg(chart.item, "radialGradient", { id: uid + "-glow" });
  svg(glow, "stop", { "stop-color": "currentColor", "stop-opacity": .38 });
  svg(glow, "stop", { offset: 1, "stop-color": "currentColor", "stop-opacity": 0 });
  function constellation(points, bright, strands = [points.map((_, i) => i)]) {
    const line = indices => "M" + indices.map(i => points[i].join(" ")).join("L");
    const d = strands.map(line).join("");
    svg(thread, "path", { d, fill: "none", stroke: "currentColor", "stroke-opacity": .22, "stroke-width": .95 });
    points.forEach(([cx, cy], i) => {
      const phase = bright.indexOf(i);
      const major = phase !== -1;
      svg(thread, "circle", { cx, cy, r: major ? 1.65 : 1.15, fill: "var(--ink)", opacity: major ? .86 : .58 });
      if (!major) return;
      const group = lights[phase % lights.length];
      svg(group, "circle", { cx, cy, r: 11, fill: "url(#" + uid + "-glow)" });
      svg(group, "path", { d: flare, transform: "translate(" + cx + " " + cy + ")", fill: i % 2 ? "var(--ink)" : "currentColor" });
    });
  }
  // 北斗七星、仙后座、天琴座、猎户座与天鹅座。分支复用已有星点。
  constellation([[510,352],[558,338],[599,354],[641,379],[699,406],[737,355],[657,346]], [1,5], [[0,1,2,3,4,5,6,3]]);
  constellation([[90,382],[148,425],[163,369],[221,401],[257,345]], [2,4]);
  constellation([[355,112],[381,141],[442,151],[423,200],[365,187]], [0,3], [[0,1,2,3,4,1]]);
  constellation([[801,65],[839,147],[864,135],[888,121],[896,51],[809,211],[905,194]], [0,6], [[0,1,2,3,4],[5,1],[3,6]]);
  constellation([[519,229],[569,194],[616,169],[693,125],[579,110],[661,222]], [2,3], [[0,1,2,3],[4,2,5]]);

  // 星尘按亮度合并路径。只让两簇较亮的微粒漂移，动画数量与视口大小无关。
  const stars = layer(svg(sky, "svg", { class: "sm-stars" }), .40, 640, 492);
  let seed = 9217;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function scatter(pattern, count, size, color) {
    let d = "";
    for (let i = 0; i < count; i++) d += "M" + Math.floor(random() * stars.w) + " " + Math.floor(random() * stars.h) + "h.01";
    svg(pattern, "path", { d, stroke: color, "stroke-width": size, "stroke-linecap": "round" });
  }
  scatter(tile(stars, "dust"), 126, 1, "#f4efe35c");
  scatter(tile(stars, "motes", 14, 6), 45, 1.5, "#e6c27ab5");
  scatter(tile(stars, "embers", 19, 13), 21, 1.8, "#fff6e2b5");

  // 外框跟随卡片宽高，四角星芒独立使用正方形视口，避免宽节点把星芒拉长。
  const reticle = svg(document.createDocumentFragment(), "svg", { class: "sm-reticle", "aria-hidden": true });
  const frame = svg(reticle, "g", { fill: "none", stroke: "currentColor" });
  svg(frame, "rect", { width: "100%", height: "100%", rx: "1em", "stroke-width": ".07em" });
  const corners = svg(reticle, "g", { class: "sm-vernier", fill: "currentColor" });
  for (const x of [0, 100]) for (const y of [0, 100]) {
    const corner = svg(corners, "svg", { x: x + "%", y: y + "%", width: "1em", height: "1em",
      viewBox: "0 0 12 12", overflow: "visible" });
    svg(corner, "path", { d: flare, transform: "translate(" + (x ? -3 : 3) + " " + (y ? -3 : 3) + ")" });
  }

  // 课程图自带方向标记。节内连线按目标节点顺序排列，第一条指向第二张卡片。
  const lessonWires = sky.parentElement?.querySelector(".read-wires");
  let incoming;
  const wrap = (v, period) => v - Math.round(v / period) * period;
  return {
    sync(scale, tx, ty) {
      for (const { item, depth, w, h } of layers) {
        const z = 1 + scale * depth * .46;
        const x = wrap(tx * depth, w * z), y = wrap(ty * depth, h * z);
        item.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + z + ")";
      }
    },
    lock(card) {
      if (reticle.parentNode === card) return;
      incoming?.classList.remove("sm-upstream");
      if (!card) return reticle.remove();
      card.append(reticle);
      if (lessonWires) {
        const index = [...card.parentElement.children].indexOf(card);
        incoming = lessonWires.children[index - 1];
        incoming?.classList.add("sm-upstream");
      }
    },
    destroy() {
      incoming?.classList.remove("sm-upstream");
      reticle.remove();
      sky.replaceChildren();
    },
  };
}
