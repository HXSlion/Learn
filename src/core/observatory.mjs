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
    layers.push({ item, depth, w, h });
    return item;
  }
  function tile(root, name, w, h, seconds) {
    const id = uid + "-" + name;
    const pattern = svg(root, "pattern", { id, width: w, height: h, patternUnits: "userSpaceOnUse" });
    const field = svg(root, "rect", { width: "100%", height: "100%", fill: "url(#" + id + ")" });
    if (seconds) {
      field.classList.add("sm-twinkle");
      field.style.setProperty("--period", seconds + "s");
    }
    return pattern;
  }

  const nebula = layer(document.createElement("span"), .12, 1080, 760);
  nebula.className = "sm-nebula";
  sky.append(nebula);
  const stars = layer(svg(sky, "svg", { class: "sm-stars" }), .28, 640, 492);
  const dust = tile(stars, "dust", 640, 492);
  // 固定种子，按亮度合并为三条点路径。只有亮星分组做透明度呼吸。
  let seed = 9217;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [count, size, color] of [[185, 1, "#cedaff80"], [60, 1.5, "#adf3f493"], [22, 2, "#ffe0a8bd"]]) {
    let d = "";
    for (let i = 0; i < count; i++) d += "M" + Math.floor(random() * 640) + " " + Math.floor(random() * 492) + "h.01";
    svg(dust, "path", { d, stroke: color, "stroke-width": size, "stroke-linecap": "round" });
  }
  for (const [i, seconds] of [4.8, 6.3, 7.6].entries()) {
    const lights = tile(stars, "light" + i, 640, 492, seconds);
    const fill = i === 1 ? "var(--astro-cyan)" : "#ffdfa5";
    for (const [x, y] of [[53 + 203 * i, 97 + 52 * i], [216 + 174 * i, 430 - 69 * i]]) {
      svg(lights, "circle", { cx: x, cy: y, r: 5, fill, opacity: .09 });
      svg(lights, "path", { d: "M" + x + " " + y + "m0-7 1 6 5 1-5 1-1 7-1-7-5-1 5-1Z", fill });
    }
  }

  const grid = layer(svg(sky, "svg", { class: "sm-graticule" }), .45, 960, 640);
  const chart = tile(grid, "grid", 960, 640);
  const arcs = svg(chart, "g", { fill: "none", "stroke-width": .72 });
  for (const x of [80, 240, 400, 560, 720, 880]) {
    svg(arcs, "path", { d: "M" + x + " 0c-70 107-70 213 0 320s70 213 0 320",
      stroke: "var(--astro-cyan)", opacity: .16 });
  }
  for (const y of [80, 240, 400, 560]) {
    const ruled = y === 80 || y === 400;
    let d = "", ticks = "";
    for (let x = 0; x <= 960; x += 8) {
      const angle = x * Math.PI / 480;
      const v = (y + 64 * Math.sin(angle)).toFixed(2);
      d += (x ? "L" : "M") + x + " " + v;
      if (!ruled || x % 16 || x === 960) continue;
      const length = x % 80 ? 3 : 7;
      ticks += "M" + x + " " + v + "l" + (-.42 * Math.cos(angle) * length).toFixed(2) + " " + length;
      if (x % 240 === 80) {
        svg(chart, "text", { x: x + 5, y: v - 7, fill: "currentColor", "font-size": 10,
          opacity: .58 }).textContent = (x - 80) / 8 + "°";
        svg(chart, "path", { d: "M" + x + " " + v + "m0-4 3 4-3 4-3-4Z", fill: "currentColor", opacity: .55 });
      }
    }
    svg(arcs, "path", { d: d + ticks, stroke: ruled ? "currentColor" : "var(--astro-cyan)", opacity: ruled ? .32 : .14 });
  }

  // 仅一枚游标，随焦点迁移。与节点共用局部坐标，天然跟随拖动及布局过渡。
  const reticle = svg(document.createDocumentFragment(), "svg", {
    class: "sm-reticle", viewBox: "-150 -150 300 300", preserveAspectRatio: "none", "aria-hidden": true,
  });
  const dial = svg(reticle, "g", {});
  svg(dial, "circle", { r: 136, opacity: .68 });
  svg(dial, "circle", { r: 140, pathLength: 360, "stroke-width": 6, "stroke-dasharray": ".45 2.55", opacity: .76 });
  svg(dial, "circle", { r: 142, pathLength: 360, "stroke-width": 12, "stroke-dasharray": ".8 14.2" });
  const cursor = svg(reticle, "g", { class: "sm-vernier" });
  svg(cursor, "circle", { r: 126, pathLength: 360, "stroke-dasharray": "34 11", opacity: .7 });
  for (const angle of [0, 90, 180, 270]) {
    svg(cursor, "path", { d: "M-5-132H5L0-121Z M-13-128v-5 M13-128v-5", fill: "currentColor", transform: "rotate(" + angle + ")" });
  }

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
      if (!card) reticle.remove();
      else if (reticle.parentNode !== card) card.append(reticle);
    },
    destroy() {
      reticle.remove();
      sky.replaceChildren();
    },
  };
}
