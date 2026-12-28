// Inline with the course page. All measurements, paths and paint resources are
// prepared outside draw(). Coordinates in this module are CSS or world pixels.
export function createMapRenderer(canvas) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const tau = 2 * Math.PI;
  let colors, fonts, card, halo, wash, sky, stars, dots, curtain, dpr, w, h, top;
  let frames = 0, culled = 0, duration = 0, phase = 0, baked = 0;
  const lock = new Path2D("M2 7h12v9H2Z M5 7V4a3 3 0 0 1 6 0v3 M8 10v3");
  function box(x, y, width, height, r) {
    const path = new Path2D();
    path.roundRect(x, y, width, height, r);
    return path;
  }
  function stroke(path, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  function dot(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function text(str, x, y, font, color, maxWidth) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(str, x, y, maxWidth);
  }
  function prepare(item) {
    const { n } = item;
    const title = n.shortTitle;
    ctx.font = fonts.title;
    item.lines = [title];
    if (ctx.measureText(title).width > 202) {
      let cut = 1, cost = Infinity;
      for (let i = 1; i < title.length; i++) {
        const a = ctx.measureText(title.slice(0, i)).width, b = ctx.measureText(title.slice(i)).width;
        const splitWord = /[A-Za-z0-9]/.test(title[i - 1]) && /[A-Za-z0-9、，。]/.test(title[i]);
        const score = Math.max(a, b) + (splitWord || /[、，。]/.test(title[i]) ? 60 : 0);
        if (score < cost) { cut = i; cost = score; }
      }
      item.lines = [title.slice(0, cut), title.slice(cut)];
    }
    ctx.font = fonts.sub;
    const sub = n.subtitle || n.tags?.join("、") || n.summary || n.shortTitle;
    let end = sub.length;
    while (end && ctx.measureText(sub.slice(0, end) + (end < sub.length ? "…" : "")).width > 202) end--;
    item.sub = sub.slice(0, end) + (end < sub.length ? "…" : "");
  }
  function theme() {
    const css = getComputedStyle(canvas);
    const read = key => css.getPropertyValue("--" + key).trim();
    const astro = document.body.dataset.palette === "astrolabe";
    const bold = document.documentElement.dataset.style === "brutalist";
    colors = {
      astro, bold, bg: read("bg"), ink: read("ink"), muted: read("ink2"),
      paper: read("lab-surface"), accent: astro ? "#E8C782" : read("accent"),
      border: astro ? "#837A96" : read("line-hair"), line: read("line"),
      review: read("primary-ink"), upstream: astro ? "#CEC2E2" : read("syn-kw"),
    };
    const face = read("sans");
    fonts = { title: "750 17px " + face, sub: "500 12px " + face, meta: "700 12px " + face,
      group: "750 18px " + face, code: "800 13px " + face, mark: "800 29px " + face };
    card = box(0, 0, 228, 92, bold ? 4 : 14);
    halo = box(-5, -5, 238, 102, bold ? 6 : 18);
    wash = ctx.createLinearGradient(0, 0, 200, 92);
    wash.addColorStop(0, "#302A40");
    wash.addColorStop(.55, "#1C213D");
    wash.addColorStop(1, "#161B34");
    sky = null;
    if (w) background();
  }

  function background() {
    curtain = ctx.createLinearGradient(0, 0, 0, top + 48);
    // Keep the RGB channels at the transparent endpoint. Interpolating
    // towards transparent black leaves a grey band on light paper themes.
    ctx.fillStyle = colors.bg;
    const backgroundHex = ctx.fillStyle;
    for (const [y, alpha] of [[0, 1], [top, .96], [top + 14, .72], [top + 33, .25], [top + 48, 0]]) {
      curtain.addColorStop(y / (top + 48), backgroundHex + Math.round(alpha * 255).toString(16).padStart(2, "0"));
    }
    if (!colors.astro) {
      dots = new Path2D();
      for (let y = 0; y < h + 36; y += 18) for (let x = 0; x < w + 36; x += 18) dots.rect(x, y, 1.2, 1.2);
      return;
    }
    if (sky) return;
    baked++;
    sky = document.createElement("canvas");
    sky.width = Math.min(480, Math.ceil(w / 2));
    sky.height = Math.min(480, Math.ceil(h / 2));
    const c = sky.getContext("2d");
    c.scale(sky.width, sky.height);
    c.fillStyle = colors.bg;
    c.fillRect(0, 0, 1, 1);
    for (const [x, y, r, color] of [[.75, .4, .46, "#85568938"], [.31, .72, .38, "#CD924218"], [.2, .25, .48, "#53649130"]]) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + "00");
      c.fillStyle = g;
      c.fillRect(0, 0, 1, 1);
    }
    let seed = 42;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    stars = Array.from({ length: 3 }, (_, i) => {
      const dust = new Path2D(), lines = new Path2D();
      const x = (.12 + i * .34) * w, y = (.34 + (i % 2) * .41) * h;
      const points = [[[0, 0], [35, -12], [58, 2], [88, 6], [104, 43], [155, 30], [142, -8], [88, 6]],
        [[0, 0], [38, 29], [69, -8], [96, 18], [137, -16]],
        [[0, 0], [37, 54], [88, 20], [58, -22], [0, 0], [-33, 35]]][i];
      for (const [dx, dy] of points) {
        lines.lineTo(x + dx, y + dy);
        dust.moveTo(x + dx + 1.7, y + dy);
        dust.arc(x + dx, y + dy, 1.7, 0, tau);
      }
      for (let j = 0; j < w * h / 5800; j++) {
        const r = .55 + random() * .72;
        dust.rect(random() * (w + 140) - 70, random() * (h + 140) - 70, r, r);
      }
      return { lines, dust, depth: .025 + .035 * i };
    });
  }
  function resize(width, height, hud) {
    // Keep native DPR on phones to avoid a second full-screen resampling pass.
    const ratio = Math.min(devicePixelRatio || 1, 3, 2560 / width, 2560 / height);
    if (w === width && h === height && dpr === ratio && top === hud) return;
    if (w !== width || h !== height) sky = null;
    w = width; h = height; top = hud; dpr = ratio;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    // The only bitmap is a low-frequency nebula. Text and lines are vector
    // draws, so disabling full-screen bitmap interpolation cannot blur them.
    ctx.imageSmoothingEnabled = false;
    background();
  }
  function ground({ scale, tx, ty }, ambient, time) {
    phase = ambient ? Math.floor(time * .012) / 12 : 0;
    if (sky) {
      ctx.drawImage(sky, 0, 0, w, h);
      for (const { depth, lines, dust } of stars) {
        ctx.save();
        if (ambient) {
          ctx.translate(52 * Math.sin(tx * depth / 52), 52 * Math.sin(ty * depth / 52));
          ctx.scale(1 + depth * .3 * (scale - 1), 1 + depth * .3 * (scale - 1));
        }
        ctx.globalAlpha = .19;
        stroke(lines, colors.accent, .85);
        ctx.globalAlpha = .63 + .21 * Math.sin(phase * .94 + depth * 58);
        ctx.fillStyle = colors.accent;
        ctx.fill(dust);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, w, h);
      const unit = 18 + 7 * scale;
      ctx.save();
      ctx.translate(tx % unit, ty % unit);
      ctx.scale(unit / 18, unit / 18);
      ctx.fillStyle = colors.muted;
      ctx.globalAlpha = .22;
      ctx.fill(dots);
      ctx.restore();
    }
  }
  function group(g) {
    const { ink, muted, accent, bold } = colors;
    ctx.globalAlpha = .065;
    ctx.fillStyle = accent;
    ctx.fill(g.path);
    ctx.globalAlpha = bold ? .72 : .32;
    stroke(g.path, muted, bold ? 2.4 : 1.6);
    ctx.globalAlpha = .62;
    text(g.mark, g.x + 16, g.y + 39, fonts.mark, accent, 59);
    ctx.globalAlpha = 1;
    text(g.title, g.x + 84, g.y + 39, fonts.group, ink, g.w - 148);
    text(g.count, g.x + g.w - 48, g.y + 39, fonts.code, muted, 38);
  }
  function wire(link) {
    const { accent, upstream, muted, paper, ink, astro } = colors;
    const { path, edge, hot } = link;
    const tone = link.upstream ? upstream : accent;
    ctx.globalAlpha = link.opacity;
    stroke(path, hot || link.lit ? tone : muted, hot ? 3.1 : edge.type === "prereq" ? 2.2 : 1.35);
    if (!hot) return;
    if (astro) {
      ctx.setLineDash([2, 57]);
      ctx.lineDashOffset = -phase * 25;
      stroke(path, "#FFF1C9", 4.5);
      ctx.setLineDash([]);
    }
    if (edge.label) {
      const { x, y } = edge.labelPos;
      ctx.fillStyle = paper;
      ctx.fill(link.tag);
      text(edge.label, x - 34, y, fonts.meta, ink, 68);
    }
  }
  function node(item) {
    const { ink, muted, paper, accent, bold, astro, border, review, bg } = colors;
    const { n, lines, state, current, level, opacity, locked } = item;
    const mastered = state === "mastered";
    const tone = state === "review" ? review : accent;
    const hot = current || level === "direct";
    ctx.save();
    ctx.translate(n.x, n.y);
    if (mastered || hot) {
      ctx.globalAlpha = opacity * (current ? 1 : mastered ? .36 : .6);
      stroke(halo, tone, current ? 2.6 : mastered ? 5 : 1.7);
    }
    if (bold) {
      ctx.globalAlpha = opacity;
      ctx.fillStyle = colors.line;
      ctx.translate(3, 3);
      ctx.fill(card);
      ctx.translate(-3, -3);
    }
    ctx.globalAlpha = opacity;
    ctx.fillStyle = astro && !bold ? wash : paper;
    ctx.fill(card);
    stroke(card, hot || state !== "unvisited" ? tone : bold && !astro ? ink : border, hot || mastered || bold ? 2.6 : 1.5);
    text(item.code, 13, 16, fonts.code, tone, 65);
    dot(86, 16, 3.6, state === "unvisited" ? muted : tone);
    text(item.progress, 95, 16, fonts.meta, ink, 36);
    if (item.week) text(item.week, 134, 16, fonts.meta, muted, 31);
    if (item.bridges.length) text("✦ +" + item.bridges.length, 183, 16, fonts.meta, accent, 33);
    if (item.note) dot(172, 16, 3, tone);
    text(lines[0], 13, lines.length > 1 ? 36 : 46, fonts.title, ink, 202);
    if (lines.length > 1) text(lines[1], 13, 56, fonts.title, ink, 202);
    text(item.sub, 13, 77, fonts.sub, muted, 202);
    if (locked) {
      ctx.globalAlpha = opacity * .88;
      ctx.fillStyle = bg;
      ctx.fill(card);
      ctx.globalAlpha = opacity;
      ctx.translate(45, 37);
      stroke(lock, accent, 1.8);
      text(item.hint, 24, 9, fonts.code, ink, 128);
    }
    ctx.restore();
  }
  function draw(view, scene, ambient, time) {
    const start = performance.now();
    const { scale, tx, ty } = view;
    const x0 = (-tx - 12) / scale, x1 = (w - tx + 12) / scale;
    const y0 = (-ty - 12) / scale, y1 = (h - ty + 12) / scale;
    culled = 0;
    function visible(r) {
      if (r.x <= x1 && r.y <= y1 && r.x + r.w >= x0 && r.y + r.h >= y0) return true;
      culled++;
      return false;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = "middle";
    ctx.lineCap = "round";
    ground(view, ambient, time);
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);
    for (const g of scene.groups) if (visible(g)) group(g);
    for (const b of scene.branches) if (visible(b)) text(b.title, b.x, b.y + 14, fonts.group, colors.accent, b.w);
    for (const e of scene.edges) if (visible(e)) wire(e);
    ctx.globalAlpha = 1;
    for (const exam of scene.exams) if (visible(exam.rule)) {
      ctx.globalAlpha = .42;
      ctx.setLineDash([4, 8]);
      stroke(exam.path, colors.accent, 1.5);
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = colors.paper;
      ctx.fill(exam.pill);
      stroke(exam.pill, colors.accent, 1.7);
      text(exam.title, exam.x + 10, exam.y + 17, fonts.code, colors.accent, exam.w - 20);
    }
    for (const item of scene.nodes.values()) if (visible(item.n)) node(item);
    ctx.restore();
    ctx.fillStyle = curtain;
    ctx.fillRect(0, 0, w, top + 48);
    frames++;
    duration = performance.now() - start;
  }
  return { theme, prepare, draw, resize, box,
    stats: () => ({ frames, culled, duration, phase, baked, dpr, canvasSize: [Math.round(w * dpr), Math.round(h * dpr)],
      colors: { ...colors }, curtain: top + 48 }) };
}
