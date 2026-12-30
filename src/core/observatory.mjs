// 课程图和节内星图直接序列化此函数，运行时依赖须留在函数内。
export function observatory(sky, uid, reading = false) {
  function svg(parent, tag, attrs) {
    const item = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
    parent.append(item);
    return item;
  }
  const layers = [], pulses = [];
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
    const fill = "url(#" + id + ")";
    // 阅读页中央由遮罩完全遮挡。只绘制两侧可见部分，共用原点、渐隐和星烁时钟。
    const field = reading ? svg(root, "g", { fill }) : svg(root, "rect", { width: "100%", height: "100%", fill });
    if (reading) {
      const width = "max(0px, calc(50% - var(--clear-half)))";
      svg(field, "rect", { height: "100%" }).style.width = width;
      const right = svg(field, "rect", { height: "100%" });
      right.style.width = width;
      right.style.x = "calc(50% + var(--clear-half))";
    }
    if (seconds) {
      field.classList.add("sm-twinkle");
      pulses.push({ field, period: seconds * 1000, phase: delay * 1000 });
    }
    return pattern;
  }

  if (!reading) {
    const nebula = layer(document.createElement("span"), .10, 1080, 760);
    nebula.item.className = "sm-nebula";
    sky.append(nebula.item);
  }

  // 星图从半个图幅处开始显示。让北斗落在窄屏左上方，其余星座散布在不同方位。
  const chart = reading ? { item: sky, w: 480, h: 760 } :
    layer(svg(sky, "svg", { class: "sm-graticule" }), .24, 936, 600);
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
  if (reading) {
    // 窄页边以纵向星座为主，星尘和连线共用一张图幅。
    constellation([[34,86],[65,117],[74,151],[77,192],[91,242],[42,254],[37,201]], [1,5], [[0,1,2,3,4,5,6,3]]);
    constellation([[67,556],[105,527],[76,489],[117,456],[93,418]], [2,4]);
    constellation([[310,283],[272,321],[238,363],[191,420],[223,308],[308,392]], [2,3], [[0,1,2,3],[4,2,5]]);
    constellation([[393,547],[425,578],[444,626],[404,648],[379,603]], [0,3], [[0,1,2,3,4,1]]);
  } else {
    // 北斗七星、仙后座、天琴座、猎户座与天鹅座。分支复用已有星点。
    constellation([[510,352],[558,338],[599,354],[641,379],[699,406],[737,355],[657,346]], [1,5], [[0,1,2,3,4,5,6,3]]);
    constellation([[90,382],[148,425],[163,369],[221,401],[257,345]], [2,4]);
    constellation([[355,112],[381,141],[442,151],[423,200],[365,187]], [0,3], [[0,1,2,3,4,1]]);
    constellation([[801,65],[839,147],[864,135],[888,121],[896,51],[809,211],[905,194]], [0,6], [[0,1,2,3,4],[5,1],[3,6]]);
    constellation([[519,229],[569,194],[616,169],[693,125],[579,110],[661,222]], [2,3], [[0,1,2,3],[4,2,5]]);
  }

  // 星尘按亮度合并路径，采样开销与视口大小无关。
  const stars = reading ? chart : layer(svg(sky, "svg", { class: "sm-stars" }), .40, 640, 492);
  let seed = 9217;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function scatter(pattern, count, size, color) {
    let d = "";
    for (let i = 0; i < count; i++) d += "M" + Math.floor(random() * stars.w) + " " + Math.floor(random() * stars.h) + "h.01";
    svg(pattern, "path", { d, stroke: color, "stroke-width": size, "stroke-linecap": "round" });
  }
  if (reading) {
    scatter(thread, 98, 1.2, "#f4efe38c");
    scatter(lights[0], 29, 1.6, "currentColor");
    scatter(lights[1], 17, 1.8, "var(--ink)");
  } else {
    scatter(tile(stars, "dust"), 126, 1, "#f4efe35c");
    scatter(tile(stars, "motes", 14, 6), 45, 1.5, "#e6c27ab5");
    scatter(tile(stars, "embers", 19, 13), 21, 1.8, "#fff6e2b5");
  }

  // 所有星簇共用一个采样时钟。仅写 opacity，绝不移动 SVG pattern 的填充矩形。
  const root = document.documentElement;
  const media = matchMedia("screen and (prefers-reduced-motion: no-preference)");
  const events = new AbortController();
  const options = { signal: events.signal, passive: true };
  const start = performance.now();
  let timer, pointerFrame, paused = false, away = false, running = false;
  let visible = !window.IntersectionObserver;
  // 保持遮罩与星点当前帧不动。程序滚动的首尾缓动可能连续多帧没有原生 scroll。
  let scrolling = false, cooldown;
  if (reading) {
    const hold = event => {
      if (event.type === "scroll" && scrolling) return;
      scrolling = event.type === "learn:scroll-start";
      clearTimeout(timer);
      clearTimeout(cooldown);
      if (!scrolling) cooldown = setTimeout(() => {
        cooldown = null;
        if (running) sample();
        else syncAmbient();
      }, 180);
    };
    for (const type of ["scroll", "learn:scroll-start", "learn:scroll-end"]) window.addEventListener(type, hold, options);
  }
  function sample() {
    if (scrolling || cooldown) return;
    const elapsed = performance.now() - start;
    for (const { field, period, phase } of pulses) {
      const angle = (elapsed + phase) * 2 * Math.PI / period;
      field.style.opacity = (.705 - .225 * Math.cos(angle)).toFixed(4);
    }
    timer = setTimeout(sample, 1000 / 12);
  }
  function syncAmbient() {
    const enabled = !events.signal.aborted && visible && !paused && !away && !document.hidden &&
      media.matches && document.body.dataset.palette === "astrolabe" &&
      root.dataset.ambient !== "off" && document.body.dataset.ambient !== "off";
    // 首次相交回调也可能晚于第一次滚动，等冷却后再挂上星烁样式。
    if (running === enabled || (enabled && (scrolling || cooldown))) return;
    running = enabled;
    sky.classList.toggle("is-breathing", running);
    if (running) {
      sample();
      syncParallax();
    } else {
      clearTimeout(timer);
      cancelAnimationFrame(pointerFrame);
      pointerFrame = null;
    }
  }
  const viewport = window.IntersectionObserver && new IntersectionObserver(entries => {
    const entry = entries[entries.length - 1];
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    syncAmbient();
  }, { threshold: [0, .000001] });
  viewport?.observe(sky);
  const preferences = new MutationObserver(syncAmbient);
  preferences.observe(root, { attributeFilter: ["data-ambient"] });
  preferences.observe(document.body, { attributeFilter: ["data-palette", "data-ambient"] });
  media.addEventListener("change", syncAmbient, options);
  document.addEventListener("visibilitychange", syncAmbient, options);
  window.addEventListener("pagehide", () => { away = true; syncAmbient(); }, options);
  window.addEventListener("pageshow", () => { away = false; syncAmbient(); }, options);
  const controller = {
    syncAmbient,
    pause() { paused = true; syncAmbient(); },
    resume() { paused = false; syncAmbient(); },
    destroy() {
      events.abort();
      clearTimeout(cooldown);
      syncAmbient();
      viewport?.disconnect();
      preferences.disconnect();
      if (reading) sky.remove();
      else sky.replaceChildren();
    },
  };

  // 每移动半个图幅就回卷一格。鼠标只附加少量偏移，不读布局，也不干预相机。
  let scale = 0, tx = 0, ty = 0, dx = 0, dy = 0;
  const wrap = (v, period) => v - Math.round(v / period) * period;
  // 高 DPR 全屏画布不能再为三层视差各多铺一整幅纹理。保留北斗的初始方位，
  // 将移动限制在四周 32px 余量内。图案本身仍按原尺寸重复。
  let compact = false;
  function sizeSky() {
    const next = Math.max(innerWidth + 1080, innerHeight + 760) * devicePixelRatio > 3600;
    if (compact === next) return;
    compact = next;
    sky.classList.toggle("sm-bounded", compact);
    for (const { item, w, h } of layers) {
      const x = 32 - w / 2, y = 32 - h / 2;
      item.style.backgroundPosition = compact ? x + "px " + y + "px" : "";
      for (const pattern of item.querySelectorAll("pattern")) {
        if (compact) pattern.setAttribute("patternTransform", "translate(" + x + " " + y + ")");
        else pattern.removeAttribute("patternTransform");
      }
    }
    syncParallax();
  }
  if (sky.closest(".sm-map")) {
    sizeSky();
    window.addEventListener("resize", sizeSky, options);
  }
  function syncParallax() {
    if (!running) return;
    for (const { item, depth, w, h } of layers) {
      const z = 1 + scale * depth * (compact ? .06 : .46);
      const x = compact ? 30 * Math.sin((tx + dx) * depth / 120) : wrap((tx + dx) * depth, w * z);
      const y = compact ? 30 * Math.sin((ty + dy) * depth / 120) : wrap((ty + dy) * depth, h * z);
      item.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + z + ")";
    }
  }
  syncAmbient();
  if (reading) return controller;

  // 全屏课程把星野放在地图根节点，切换主题后也要监听原来的相机舞台。
  const stage = sky.closest(".sm-map")?.querySelector(".sm-stage") ?? sky.parentElement.querySelector(".lsm-stage") ?? sky.parentElement;
  if (stage.matches(".sm-stage,.lsm-stage")) {
    function pointer(e) {
      if (!running || e.pointerType !== "mouse" || e.buttons || root.dataset.motion === "off") return;
      const reset = e.type === "pointerleave";
      dx = reset ? 0 : (e.clientX / innerWidth - .5) * 18;
      dy = reset ? 0 : (e.clientY / innerHeight - .5) * 12;
      if (pointerFrame == null) pointerFrame = requestAnimationFrame(() => {
        pointerFrame = null;
        syncParallax();
      });
    }
    stage.addEventListener("pointermove", pointer, options);
    stage.addEventListener("pointerleave", pointer, options);
    // 相机的 is-anim 可在推镜后保留。只在实际过渡期间缓存星空。
    function transition(e) {
      if (e.propertyName === "transform" && e.target.matches(".sm-world,.lsm-world")) {
        sky.classList.toggle("is-flying", e.type === "transitionrun");
      }
    }
    for (const type of ["transitionrun", "transitionend", "transitioncancel"]) {
      stage.addEventListener(type, transition, options);
    }
  }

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

  // 课程图自带方向标记。节内由连线控制器传入实际来路，不依赖 SVG 子节点顺序。
  let incoming;
  // 旧地图控制器销毁时直接移除整张图，即使已在屏外也要释放全局监听。
  const map = stage.closest(".sm-map");
  const removal = map && new MutationObserver(() => { if (!sky.isConnected) destroy(); });
  if (map?.parentElement) removal.observe(map.parentElement, { childList: true });
  function destroy() {
    removal?.disconnect();
    incoming?.classList.remove("sm-upstream");
    reticle.remove();
    sky.classList.remove("sm-bounded");
    sky.classList.remove("is-flying");
    controller.destroy();
  }
  return {
    ...controller,
    destroy,
    sync(zoom, x, y) {
      scale = zoom; tx = x; ty = y;
      syncParallax();
    },
    lock(card, upstream) {
      if (reticle.parentNode === card && incoming === upstream) return;
      incoming?.classList.remove("sm-upstream");
      incoming = upstream;
      if (!card) return reticle.remove();
      card.append(reticle);
      incoming?.classList.add("sm-upstream");
    },
  };
}

// 学案模板可直接注入 READING_SKY_JS，或把已序列化的 observatory 作为第二个参数复用。
export function mountReadingSky(root = document.body, create = observatory) {
  const existing = root.querySelector(":scope > .reading-sky");
  if (existing) return existing.controller;
  const sky = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  sky.setAttribute("class", "reading-sky");
  sky.setAttribute("aria-hidden", "true");
  sky.setAttribute("focusable", "false");
  sky.style.cssText = "contain:strict;transform:translate3d(0,0,0);will-change:auto;filter:none";
  root.prepend(sky);
  sky.controller = create(sky, "reading-sky", true);
  return sky.controller;
}

export const READING_SKY_JS = `(${mountReadingSky.toString()})(document.body, ${observatory.toString()});`;
