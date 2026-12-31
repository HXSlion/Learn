// Shared by the inline course and lesson controllers. Card geometry and
// paint resources use CSS/world pixels, never the physical bitmap dimensions.
export function createMapRenderer(canvas, lesson = false) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const tau = 2 * Math.PI;
  let colors, fonts, card, halo, wash, sky, stars, dots, dpr, w, h;
  let clouds, reticle, flares, spark, offsetX, offsetY, parallaxScale, glows, rings, resizes = 0;
  let major, minor, visibleStars, lights, skyMs;
  const dust = [{ depth: .10, count: 62 }, { depth: .36, count: 36 }];
  const cardW = 228;
  const height = lesson ? 110 : 92;
  const chapter = index => colors.chapters[index % colors.chapters.length];
  // Marks and stage glows are small detached sprites. Only the viewport is composited.
  function light(color, opacity) {
    const sprite = document.createElement("canvas");
    sprite.width = 96;
    sprite.height = 64;
    const c = sprite.getContext("2d");
    c.scale(48, 32);
    const glow = c.createRadialGradient(1, 1, 0, 1, 1, 1);
    glow.addColorStop(0, color + "ff");
    glow.addColorStop(.55, color + "72");
    glow.addColorStop(1, color + "00");
    c.globalAlpha = opacity;
    c.fillStyle = glow;
    c.fillRect(0, 0, 2, 2);
    return sprite;
  }
  let frames = 0, culled = 0, duration = 0, phase = 0, baked = 0;
  const lock = new Path2D("M2 7h12v9H2Z M5 7V4a3 3 0 0 1 6 0v3 M8 10v3");
  const bolt = new Path2D("M2 -8L-6 1H-1L-2 8L6 -1H1Z");
  const arrow = new Path2D("M-4 4L4 -4M-3 -4H4V3");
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
      chapters: ["accent", "syn-fn", "syn-kw", "syn-num", "syn-str"].map(read),
      astro, bold, bg: read("bg"), ink: read("ink"), muted: read("ink2"),
      paper: read("lab-surface"), accent: astro ? "#E8C782" : read("accent"),
      border: astro ? "#837A96" : read("line-hair"), line: read("line"),
      review: read("primary-ink"), upstream: astro ? "#CEC2E2" : read("syn-kw"),
    };
    // Paper and Latte alias accent and function. Nudge close neighbours
    // toward keyword ink, retaining the palette's own hue family.
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const mix = (a, b, t) => "#" + rgb(a).map((v, i) =>
      Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
    const [first, second, keyword] = colors.chapters;
    if (Math.hypot(...rgb(first).map((v, i) => v - rgb(second)[i])) < 48)
      colors.chapters[1] = mix(second, keyword, .48);
    // Small section numbers need more contrast than large washes.
    const luminance = hex => rgb(hex).reduce((sum, v, i) => sum + [.2126, .7152, .0722][i] *
      (v <= 10 ? v / 3294.6 : ((v / 255 + .055) / 1.055) ** 2.4), .05);
    const bg = luminance(colors.paper);
    colors.dark = bg < .45;
    colors.labels = colors.chapters.map(tone => {
      for (let i = 0; i < 8; i++) {
        const ratio = luminance(tone) / bg;
        if (Math.max(ratio, 1 / ratio) >= 5) break;
        tone = mix(tone, colors.ink, .12);
      }
      return tone;
    });
    const face = read("sans");
    fonts = { title: "750 17px " + face, sub: "500 12px " + face, meta: "700 12px " + face,
      group: "750 18px " + face, transition: "650 15px " + face, code: "800 13px " + face, mark: "800 29px " + face,
      exam: "700 14px " + face };
    card = box(0, 0, cardW, height, bold ? 4 : 14);
    // Cool through warm, keeping every wash inside the current palette.
    clouds = lesson ? [] : (astro ? [2, 4, 3] : [1, 2, 3]).map(i => light(chapter(i), bg < .45 ? .18 : .14));
    if (astro) {
      reticle = box(-5, -5, 238, height + 10, bold ? 7 : 18);
      reticle.addPath(box(-9, -9, 246, height + 18, bold ? 10 : 22));
      flares = new Path2D();
      for (const x of [-3, 231]) for (const y of [-3, height + 3]) {
        flares.moveTo(x, y - 8);
        for (const [dx, dy] of [[1.6,-1.6],[7,0],[1.6,1.6],[0,8],[-1.6,1.6],[-7,0],[-1.6,-1.6]])
          flares.lineTo(x + dx, y + dy);
        flares.closePath();
      }
    }
    halo = box(-5, -5, 238, height + 10, bold ? 6 : 18);
    wash = ctx.createLinearGradient(0, 0, 200, 92);
    wash.addColorStop(0, "#302A40");
    wash.addColorStop(.55, "#1C213D");
    wash.addColorStop(1, "#161B34");
    sky = null;
    if (w) background();
  }

  function instrument(alpha) {
    rings++;
    ctx.globalAlpha = alpha * .8;
    stroke(reticle, colors.accent, 1.2);
    ctx.globalAlpha = alpha;
    for (const x of [-3, 231]) for (const y of [-3, height + 3])
      ctx.drawImage(spark, x - 16, y - 16, 32, 32);
    ctx.fillStyle = colors.accent;
    ctx.fill(flares);
  }

  function background() {
    if (!colors.astro) {
      dots = new Path2D();
      for (let y = 0; y < h + 36; y += 18) for (let x = 0; x < w + 36; x += 18) dots.rect(x, y, 1.2, 1.2);
      return;
    }
    if (sky) return;
    baked++;
    sky = document.createElement("canvas");
    // Native full-viewport blit avoids resampling millions of pixels
    // per frame on WebKit. Cap the detached background at 10 MB.
    const density = Math.min(1, Math.sqrt(2500000 / (canvas.width * canvas.height)));
    sky.width = Math.max(1, Math.floor(canvas.width * density));
    sky.height = Math.max(1, Math.floor(canvas.height * density));
    const c = sky.getContext("2d", { alpha: false });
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
    const tile = (width, height) => {
      const el = document.createElement("canvas");
      el.width = width; el.height = height;
      return el.getContext("2d");
    };
    const gold = colors.accent;
    spark = light(gold, .58);
    // Supersample at bake time. Sprite sizes stay in CSS pixels at every zoom.
    function pin(bright) {
      const size = bright ? 20 : 3, c = tile(size * 4, size * 4);
      c.scale(4, 4);
      c.translate(size / 2, size / 2);
      if (bright) {
        const glow = c.createRadialGradient(0, 0, 0, 0, 0, 10);
        glow.addColorStop(0, gold + "52");
        glow.addColorStop(1, gold + "00");
        c.fillStyle = glow;
        c.fillRect(-10, -10, 20, 20);
        c.fillStyle = gold;
        c.fill(new Path2D("M0-6Q.6-.7 4.6 0Q.6.7 0 6Q-.6.7-4.6 0Q-.6-.7 0-6Z"));
      }
      c.beginPath();
      c.arc(0, 0, bright ? 1.65 : 1.15, 0, tau);
      c.fillStyle = bright ? "#FFF1CB" : gold;
      c.fill();
      return c.canvas;
    }
    major = pin(true);
    minor = pin(false);
    for (const field of dust) {
      // Sparse points are much cheaper than two screenfuls of transparent
      // texels. One prebuilt path per layer, translated as a unit.
      field.path = new Path2D();
      for (let i = 0; i < field.count; i++) {
        const x = 1 + random() * 478, y = 1 + random() * 478, r = .5 + .21 * random();
        field.path.moveTo(x + r, y);
        field.path.arc(x, y, r, 0, tau);
      }
    }
    // Dipper, Lyra, Cassiopeia, Orion, Cygnus and the northern crown.
    // A negative index lifts the pen for independent segments.
    stars = [
      [34, 174, [[0,14],[33,0],[63,12],[91,15],[106,54],[155,42],[148,4]], [0,1,2,3,4,5,6,3]],
      [315, 64, [[4,0],[30,38],[80,23],[101,68],[51,83]], [0,1,2,3,4,1]],
      [691, 167, [[0,25],[41,55],[73,8],[104,37],[147,0]], [0,1,2,3,4]],
      [232, 356, [[0,0],[79,14],[48,50],[35,57],[22,63],[7,110],[78,128]], [0,1,2,3,4,0,-1,4,5,6,2]],
      [513, 411, [[0,90],[52,60],[94,32],[144,0],[35,8],[85,107]], [0,1,2,3,-1,4,1,5]],
      [781, 490, [[0,0],[14,33],[42,54],[77,52],[102,30],[112,4]], [0,1,2,3,4,5]],
    ].map(([x, y, points, order]) => {
      const path = new Path2D();
      let pen = false;
      for (const index of order) {
        if (index < 0) { pen = false; continue; }
        if (pen) path.lineTo(...points[index]);
        else path.moveTo(...points[index]);
        pen = true;
      }
      return { x, y, path, points, width: Math.max(...points.map(p => p[0])), height: Math.max(...points.map(p => p[1])) };
    });
  }
  function resize(width, height) {
    // Keep native DPR on phones to avoid a second full-screen resampling pass.
    const ratio = Math.min(devicePixelRatio || 1, 3, 2560 / width, 2560 / height);
    if (w === width && h === height && dpr === ratio) return;
    sky = null;
    w = width; h = height; dpr = ratio;
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) resizes++;
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    // The nebula is low frequency. Text and lines stay vector-sharp.
    ctx.imageSmoothingEnabled = false;
    background();
  }
  function renderSky(now, cam) {
    const { tx, ty, scale } = cam;
    phase = now / 1000;
    if (!sky) {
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
      return;
    }
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(sky, 0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    // Smooth shoulder at 36.5%, approaching .48 for an overview and 1.14 up close.
    const z = parallaxScale = .48 + .66 * scale ** 2 / (.365 ** 2 + scale ** 2);
    offsetX = tx * .22 + w * .5 * (1 - z);
    offsetY = ty * .22 + h * .5 * (1 - z);
    for (const field of dust) {
      const d = field.depth, size = 480 * (1 + d * (z - 1));
      const dx = tx * d + 11 * Math.sin(phase * .17 + d * 9);
      const dy = ty * d + 7 * Math.cos(phase * .13 + d * 9);
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = d < .2 ? .54 : .78;
      const ratio = dpr * size / 480;
      for (let x = dx - Math.ceil(dx / size) * size; x < w; x += size) {
        for (let y = dy - Math.ceil(dy / size) * size; y < h; y += size) {
          ctx.setTransform(ratio, 0, 0, ratio, x * dpr, y * dpr);
          ctx.fill(field.path);
        }
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Spread the six motifs across one repeating plate. Only their centres
    // follow the aspect ratio, so a tall phone never stretches the figures.
    const portrait = w < h;
    const spacing = portrait ? 1.62 : 1.55;
    const tw = Math.max(490, w * spacing) * z, th = Math.max(360, h * spacing) * z;
    visibleStars = lights = 0;
    for (const star of stars) {
      const u = (star.x + star.width / 2) / 960, v = (star.y + star.height / 2) / 620;
      const x0 = offsetX + (portrait ? v : u) * tw, y0 = offsetY + (portrait ? u : v) * th;
      const rx = star.width * z / 2, ry = star.height * z / 2;
      for (let cx = x0 - Math.floor((x0 + rx + 10) / tw) * tw; cx < w + rx + 10; cx += tw) {
        for (let cy = y0 - Math.floor((y0 + ry + 10) / th) * th; cy < h + ry + 10; cy += th) {
          if (cx >= 0 && cx < w && cy >= 0 && cy < h) visibleStars++;
          const x = cx - rx, y = cy - ry;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(z, z);
          ctx.globalAlpha = .24;
          stroke(star.path, colors.accent, .95 / z);
          ctx.restore();
          for (let i = 0; i < star.points.length; i++) {
            const point = star.points[i], bright = i === 0 || i === 3;
            const size = bright ? 20 : 3;
            ctx.globalAlpha = (bright ? .82 : .59) + .15 * Math.sin(phase * 1.4 + star.x + i * 2.3);
            ctx.drawImage(bright ? major : minor, x + point[0] * z - size / 2, y + point[1] * z - size / 2, size, size);
            lights++;
          }
        }
      }
    }
    ctx.restore();
  }
  function group(g, fade) {
    const { ink, muted, bold } = colors;
    const accent = chapter(g.hue);
    if (g.tone !== accent) {
      g.tone = accent;
      g.fill = ctx.createLinearGradient(g.x, g.y, g.x + g.w, g.y + g.h);
      g.fill.addColorStop(0, accent + "25");
      g.fill.addColorStop(1, accent + "07");
    }
    ctx.globalAlpha = fade;
    ctx.fillStyle = g.fill;
    ctx.fill(g.path);
    ctx.globalAlpha = fade * (bold ? .76 : .5);
    stroke(g.path, accent, bold ? 2.4 : 1.6);
    ctx.globalAlpha = fade * .92;
    text(g.mark, g.x + 16, g.y + 39, fonts.mark, accent, 59);
    ctx.globalAlpha = fade;
    text(g.title, g.x + 84, g.y + 39, fonts.group, ink, g.w - 148);
    if (g.members.length) text(g.count, g.x + g.w - 48, g.y + 39, fonts.code, muted, 38);
    else text(g.count, g.x + 84, g.y + 74, fonts.group, muted, g.w - 100);
  }
  function wire(link, fade) {
    const { accent, upstream, muted, paper, ink, astro } = colors;
    const { path, edge, hot } = link;
    const tone = link.upstream ? upstream : accent;
    ctx.globalAlpha = fade * link.opacity;
    stroke(path, hot || link.lit ? tone : muted, hot ? 3.1 : link.quiet ? 1.1 : edge.type === "prereq" ? 2.2 : 1.35);
    if (edge.lines) {
      const { x, y } = edge.labelPos;
      ctx.globalAlpha = fade;
      ctx.fillStyle = paper;
      ctx.fill(link.tag);
      ctx.textAlign = "center";
      edge.lines.forEach((line, i) => text(line, x, y + (i - (edge.lines.length - 1) / 2) * 20,
        fonts.transition, ink, 202));
      ctx.textAlign = "left";
      return;
    }
    if (!hot) return;
    if (astro || lesson) {
      ctx.setLineDash([2, 57]);
      ctx.lineDashOffset = -phase * 25;
      stroke(path, astro ? "#FFF1C9" : ink, 4.5);
      ctx.setLineDash([]);
    }
    if (edge.label) {
      const { x, y } = edge.labelPos;
      ctx.fillStyle = paper;
      ctx.fill(link.tag);
      text(edge.label, x - 34, y, fonts.meta, ink, 68);
    }
  }
  function lessonCard(item, hot, lit) {
    const { ink, muted, paper, accent, bold, astro, border } = colors;
    const { lines, code, sub, bridge, href } = item;
    if (astro && (hot || lit)) instrument(hot ? 1 : .68);
    ctx.fillStyle = astro && !bold ? wash : paper;
    ctx.fill(card);
    if (bridge) ctx.setLineDash([6, 5]);
    stroke(card, hot || lit ? accent : bold ? ink : border, hot || bold ? 2.6 : 1.6);
    if (bridge) ctx.setLineDash([]);
    text(code, 14, 19, fonts.code, accent, href ? 176 : 115);
    if (href) text("→", 194, 19, fonts.title, accent, 21);
    else {
      dot(164, 19, 4, lit ? accent : muted);
      text(lit ? "已点亮" : "未学", 174, 19, fonts.meta, lit ? accent : muted, 44);
    }
    text(lines[0], 14, lines.length > 1 ? 45 : 55, fonts.title, ink, 200);
    if (lines.length > 1) text(lines[1], 14, 66, fonts.title, ink, 200);
    text(sub, 14, 91, fonts.sub, muted, 200);
    dot(0, 55, 4, accent);
    if (!href) dot(228, 55, 4, accent);
  }
  function node(item) {
    const { ink, muted, paper, accent, bold, astro, border, review, bg } = colors;
    const { n, lines, state, current, level, opacity, locked } = item;
    const mastered = state === "mastered";
    const tone = state === "review" ? review : accent;
    ctx.save();
    ctx.translate(n.x, n.y);
    if (lesson) {
      lessonCard(item, current, item.lit);
      ctx.restore();
      return;
    }
    if (current) {
      ctx.globalAlpha = opacity;
      if (astro) instrument(opacity);
      else stroke(halo, tone, 2.4);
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
    if (current) stroke(card, tone, 2.8);
    else if (level === "direct") stroke(card, item.rel === "up" ? colors.upstream : accent, 1.9);
    else if (mastered) stroke(card, tone, 2);
    else stroke(card, state !== "unvisited" ? tone : bold && !astro ? ink : border, bold ? 2.6 : 1.5);
    const stripe = chapter(item.hue);
    const label = colors.labels[item.hue % colors.labels.length];
    ctx.fillStyle = stripe;
    ctx.fillRect(4, 14, 3, height - 28);
    // Text metrics are stable until a palette/font, progress or bridge change.
    const bridge = item.bridges.length ? "✦ +" + item.bridges.length : "";
    let row = item.row;
    if (!row || row.font !== fonts || row.bridge !== bridge || row.progress !== item.progress) {
      ctx.font = fonts.meta;
      const width = value => ctx.measureText(value).width;
      let right = cardW - 12;
      function pack(w) {
        const x = right - w;
        right = x - 7;
        return x;
      }
      row = item.row = { font: fonts, bridge, progress: item.progress };
      if (bridge) row.bridgeX = pack(width(bridge));
      if (item.week) {
        const w = width(item.week) + 10;
        row.weekX = pack(w);
        row.badge = box(row.weekX, 6, w, 20, 7);
      }
      row.progressX = pack(width(item.progress) + 12) + 12;
      row.noteX = right - 3;
    }
    text(item.code, 13, 16, fonts.code, label, (item.note ? row.noteX - 3 : row.progressX - 12) - 20);
    if (item.note) dot(row.noteX, 16, 3, tone);
    dot(row.progressX - 8, 16, 3.6, state === "unvisited" ? muted : tone);
    text(item.progress, row.progressX, 16, fonts.meta, ink);
    if (item.week) {
      ctx.globalAlpha = opacity * .13;
      ctx.fillStyle = stripe;
      ctx.fill(row.badge);
      ctx.globalAlpha = opacity;
      text(item.week, row.weekX + 5, 16, fonts.meta, label);
    }
    if (bridge) text(bridge, row.bridgeX, 16, fonts.meta, accent);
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
  function prepareExam(rule) {
    ctx.font = fonts.exam;
    const w = Math.ceil(Math.max(124, ctx.measureText(rule.title).width + 60)), h = 36;
    const cx = rule.x + rule.w / 2, x = cx - w / 2, y = rule.y + 39 - h / 2;
    const start = y + h + 6, end = rule.y + rule.h;
    const path = new Path2D(), ticks = new Path2D();
    path.moveTo(cx, start);
    path.lineTo(cx, end);
    for (const at of [start, end]) {
      ticks.moveTo(cx - 4, at);
      ticks.lineTo(cx + 4, at);
    }
    return { ...rule, rule, x, y, w, h, path, ticks, pill: box(x, y, w, h, colors.bold ? 4 : h / 2) };
  }
  function milestone(exam, fade) {
    const { review, bold, dark } = colors;
    const { x, y, w, h, pill, hovered, matched } = exam;
    const alpha = fade * (exam.dim && !hovered ? .28 : 1);
    ctx.save();
    ctx.globalAlpha = alpha * .24;
    ctx.setLineDash([4, 8]);
    stroke(exam.path, review, 1.5);
    ctx.setLineDash([]);
    stroke(exam.ticks, review, 1.5);
    ctx.globalAlpha = alpha;
    if (bold) {
      ctx.translate(3, 3);
      ctx.fillStyle = colors.line;
      ctx.fill(pill);
      ctx.translate(-3, -3);
    }
    ctx.globalAlpha = alpha * (dark && !bold ? .84 : 1);
    ctx.fillStyle = colors.paper;
    ctx.fill(pill);
    ctx.globalAlpha = alpha * (hovered ? .26 : matched ? .20 : dark ? .14 : .11);
    ctx.fillStyle = review;
    ctx.fill(pill);
    ctx.globalAlpha = alpha;
    stroke(pill, review, (bold ? 2 : 1.5) + (hovered || matched ? .75 : 0));
    ctx.font = fonts.exam;
    ctx.textAlign = "center";
    ctx.fillText(exam.title, x + w / 2, y + h / 2);
    ctx.translate(x + 17, y + h / 2);
    ctx.fill(bolt);
    ctx.translate(w - 34, 0);
    stroke(arrow, review, 1.8);
    ctx.restore();
  }
  function draw(view, scene, ambient, time) {
    const start = performance.now();
    const { scale, tx, ty } = view;
    const x0 = (-tx - 12) / scale, x1 = (w - tx + 12) / scale;
    const y0 = (-ty - 12) / scale, y1 = (h - ty + 12) / scale;
    culled = rings = glows = 0;
    function visible(r) {
      if (r.x <= x1 && r.y <= y1 && r.x + r.w >= x0 && r.y + r.h >= y0) return true;
      culled++;
      return false;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textBaseline = "middle";
    ctx.lineCap = "round";
    renderSky(ambient ? time : 0, view);
    skyMs = performance.now() - start;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);
    function guides(data, fade) {
      if (fade <= 0) return;
      ctx.globalAlpha = fade;
      for (const cloud of data.clouds || []) if (visible(cloud)) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(clouds[cloud.hue], cloud.x, cloud.y, cloud.w, cloud.h);
        glows++;
      }
      for (const g of data.groups) if (visible(g)) group(g, fade);
      ctx.globalAlpha = fade;
      for (const b of data.branches) if (visible(b)) text(b.title, b.x, b.y + 14, fonts.group, colors.accent, b.w);
      for (const e of data.edges) if (visible(e)) wire(e, fade);
      for (const exam of data.exams) if (visible(exam.rule)) milestone(exam, fade);
      ctx.globalAlpha = 1;
    }
    if (scene.previous) guides(scene.previous, Math.max(0, 1 - scene.progress * 2));
    guides(scene, scene.previous ? Math.max(0, scene.progress * 2 - 1) : 1);
    for (const item of scene.nodes.values()) if (visible(item.n)) node(item);
    ctx.restore();
    frames++;
    duration = performance.now() - start;
  }
  // Schedule against elapsed wall time. Under GPU load the RAF timestamp
  // can be a frame behind now, so a relative timeout may double the rate.
  let due = 0;
  function nextAmbient(paint) {
    const period = 1000 / 30;
    if (due < performance.now() - period) due = performance.now() + period;
    let handle = requestAnimationFrame(tick);
    function tick(time) {
      const now = performance.now();
      if (now < due - 2) { handle = requestAnimationFrame(tick); return; }
      due = Math.max(due + period, now + period * .6);
      paint(time);
    }
    return () => cancelAnimationFrame(handle);
  }
  return { theme, prepare, prepareExam, draw, resize, box, nextAmbient,
    stats: () => ({ frames, culled, duration, phase, baked, dpr, canvasSize: [Math.round(w * dpr), Math.round(h * dpr)],
      constellations: sky ? visibleStars : 0, lights: sky ? lights : 0, skyMs,
      colors: { ...colors, chapters: [...colors.chapters], labels: [...colors.labels] }, resizes, glows, rings,
      parallax: sky && { x: offsetX, y: offsetY, scale: parallaxScale } }) };
}


export const SKILL_MAP_CSS = `
.sm-map{
  --sm-paper:color-mix(in srgb,var(--lab-surface) 91%,transparent);
  --sm-hair:color-mix(in srgb,var(--ink) 16%,transparent);
  --sm-edge:1.5px solid var(--sm-hair);
  --sm-shadow:0 6px 18px color-mix(in srgb,var(--ink) 8%,transparent);
  --sm-action:var(--night-pill-bg,var(--accent));
  --sm-star:var(--astro-gold,var(--accent));
  --sm-radius:16px;--sm-pill:999px;
  --sm-ease:var(--ease-apple,cubic-bezier(.22,1,.36,1));
  position:relative;isolation:isolate;display:flex;flex-direction:column;
  height:var(--skill-map-height,clamp(380px,72vh,880px));height:var(--skill-map-height,clamp(380px,72svh,880px));
  min-width:0;overflow:hidden;background:var(--lab-surface-2);color:var(--ink);
  border:var(--sm-edge);border-radius:var(--sm-radius);font:500 14px/1.45 var(--sans);
}
.sm-map *,.sm-map *::before,.sm-map *::after{box-sizing:border-box}
.sm-map button{
  appearance:none;margin:0;padding:0;cursor:pointer;border:0;color:inherit;
  background:transparent;font:inherit;text-align:inherit;-webkit-tap-highlight-color:transparent;
}
.sm-map :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.sm-map .sm-icon{width:1.22em;height:1.22em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sm-hud,.sm-actions,.sm-filters,.sm-hud button,.sm-row,.sm-switch{display:flex;align-items:center}
.sm-hud,.sm-mini,.sm-preview{
  background:var(--sm-paper);
  box-shadow:var(--sm-shadow);z-index:3;
}
.sm-hud{justify-content:space-between;gap:2px 8px;flex-wrap:wrap;padding:6px 10px;border-bottom:var(--sm-edge);font-size:13px;font-weight:700}
.sm-filters,.sm-actions{gap:3px}
.sm-actions{margin-left:auto}
.sm-tools,.sm-modes{display:flex;align-items:center;gap:2px}
.sm-modes{border-radius:var(--sm-pill);padding:5px;background:var(--lab-surface-2);--thumb-r:var(--sm-pill);--thumb-bg:var(--sm-action)}
.sm-modes button{min-height:30px}
.sm-modes .is-on{background:var(--sm-action);color:var(--on-accent)}
.sm-map [hidden]{display:none!important}
.sm-search{position:absolute;z-index:5;top:8px;right:8px;width:min(320px,calc(100% - 16px));max-height:calc(100% - 16px);
  overflow:auto;padding:10px;border-radius:var(--sm-radius);border:var(--sm-edge);background:var(--lab-surface);box-shadow:var(--sm-shadow)}
.sm-search input,.sm-memo{width:100%;background:var(--lab-surface-2);color:inherit;border:var(--sm-edge);
  border-radius:10px;padding:8px 10px;font:500 16px/1.4 var(--sans);resize:none}
.sm-map .sm-result{width:100%;display:flex;gap:12px;align-items:center;min-height:40px;padding:6px 10px;border-radius:8px}
.sm-result:is(:hover,:focus-visible){background:var(--accent-soft)}
.sm-row .sm-save{color:var(--accent);font-size:13px;padding:6px}
.sm-memo{font-size:14px}
.sm-search .sm-row{margin-bottom:6px}
.sm-hud button,.sm-map .sm-close,.sm-map .sm-fold{
  min-width:36px;min-height:36px;padding:0 10px;justify-content:center;gap:6px;
  border-radius:var(--sm-pill);white-space:nowrap;transition:background-color 160ms var(--sm-ease),color 160ms;
}
.sm-hud button:hover,.sm-map .sm-close:hover,.sm-map .sm-fold:hover,.sm-map .sm-link:hover{background:var(--lab-surface-3)}
.sm-filters [aria-pressed="true"],.sm-map .sm-open{background:var(--sm-action);color:var(--on-accent)}
.sm-switch{width:28px;height:17px;border-radius:var(--sm-pill);background:var(--ink2);padding:3px}
.sm-switch::before{content:"";width:11px;height:11px;border-radius:inherit;background:var(--lab-surface);transition:transform 180ms var(--sm-ease)}
[aria-checked="true"] .sm-switch{background:var(--accent)}
[aria-checked="true"] .sm-switch::before{background:var(--on-accent);transform:translateX(11px)}
.sm-scale{contain:layout size;width:5ch;height:1em;white-space:nowrap;text-align:center;font:700 12px/1 var(--round);font-variant-numeric:tabular-nums}
.sm-frame{position:relative;display:flex;flex:1;min-height:0;overflow:hidden}

.sm-stage,.sm-canvas{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
.sm-canvas{touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;cursor:grab}
.sm-canvas:active{cursor:grabbing}
.sm-map .sm-canvas:focus-visible{outline-offset:-4px}
.sm-live{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.sm-cut{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sm-bridges{margin:10px 0;padding:10px 0;border-block:1px solid var(--sm-hair)}
.sm-bridges h3{margin:0 0 5px;font:800 13px var(--sans);color:var(--sm-star)}
.sm-bridges .sm-bridge{display:flex;align-items:center;justify-content:space-between;gap:6px;
  color:var(--accent);font-weight:750;text-decoration:none;overflow-wrap:anywhere;padding:5px 0}
.sm-bridge:is(:hover,:focus-visible){text-decoration:underline;text-underline-offset:3px}
.sm-bridges .sm-reason{margin:0}
.sm-reason + .sm-bridge{margin-top:8px}
.sm-mini{
  position:absolute;bottom:12px;right:12px;width:clamp(94px,15%,144px);height:auto;aspect-ratio:1.7;
  touch-action:none;-webkit-touch-callout:none;cursor:crosshair;overflow:hidden;
  border:var(--sm-edge);border-radius:calc(var(--sm-radius) * .7);
}
.sm-mini rect{fill:var(--ink2);opacity:.46}
.sm-mini .sm-region{fill:var(--sm-hair);opacity:.68}
.sm-mini [data-state="learning"],.sm-mini [data-state="mastered"]{fill:var(--accent);opacity:.72}
.sm-mini [data-state="mastered"],.sm-mini .sm-active{opacity:1}
.sm-mini [data-state="review"]{fill:var(--primary);opacity:1}
.sm-mini > svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.sm-mini > .sm-window{overflow:visible;transform-origin:0 0;fill:var(--accent);fill-opacity:.1;stroke:var(--accent);stroke-width:1.5}
.sm-window rect{fill:inherit;opacity:1}
.sm-preview{
  background:var(--lab-surface);
  position:absolute;top:12px;right:12px;width:min(344px,calc(100% - 24px));max-height:calc(100% - 24px);
  display:flex;flex-direction:column;padding:12px 16px 16px;border-radius:var(--sm-radius);border:var(--sm-edge);
  opacity:0;visibility:hidden;transform:translateY(9px) scale(.98);transform-origin:var(--sm-origin,0 25%);
  transition:opacity 170ms var(--sm-ease),transform 200ms var(--sm-ease),visibility 0s 200ms;
}
.sm-preview.sm-left{left:12px;right:auto;--sm-origin:100% 25%}
.sm-preview.sm-visible{opacity:1;visibility:visible;transform:none;transition-delay:0s}
.sm-preview.sm-folded{transform:translateX(calc(100% + 12px));pointer-events:none}
.sm-preview.sm-folded.sm-left{transform:translateX(calc(-100% - 12px))}
.sm-preview .sm-fold{margin-left:auto;font-size:13px;color:var(--accent)}
.sm-map .sm-ear{
  position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:4;
  display:flex;align-items:center;flex-direction:column;gap:8px;min-width:36px;padding:12px 6px;
  border:var(--sm-edge);border-right:0;border-radius:var(--sm-radius) 0 0 var(--sm-radius);
  background:var(--lab-surface);color:var(--sm-star);box-shadow:var(--sm-shadow);outline-offset:-4px;
  font:750 13px/1 var(--round);
}
.sm-ear span{writing-mode:vertical-rl;white-space:nowrap}
.sm-ear .sm-icon{transform:rotate(180deg)}
.sm-ear.sm-left{left:0;right:auto;border:var(--sm-edge);border-left:0;border-radius:0 var(--sm-radius) var(--sm-radius) 0}
.sm-ear.sm-left .sm-icon{transform:none}
.sm-map .sm-ear:hover{background:var(--lab-surface-3)}
.sm-preview .sm-row{justify-content:space-between}
.sm-body{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;margin:0 -6px;padding:6px}
.sm-kicker{color:var(--accent);font-size:12px;letter-spacing:.04em}
.sm-preview strong{display:block;font-size:19px;line-height:1.4}
.sm-preview p{color:var(--ink2);margin:6px 0 12px;line-height:1.65;font-size:13px}
.sm-preview .sm-note{padding-left:10px;border-left:2px solid var(--primary);white-space:pre-wrap}
.sm-preview .sm-link,.sm-map .sm-open{
  display:flex;width:100%;min-height:40px;padding:8px 10px;gap:10px;align-items:center;
  border-radius:calc(var(--sm-radius) * .6);font-weight:650;transition:background-color 150ms;
}
.sm-link > span:first-child{flex:none;color:var(--accent);font:700 12px var(--round)}
.sm-link > .sm-icon{margin-left:auto}
.sm-open .sm-long{margin-left:-10px}
.sm-map .sm-open{margin-top:8px;justify-content:center;min-height:44px;font-weight:800}
.sm-map .sm-open:hover{background:var(--accent-deep)}
.sm-map{container-type:inline-size}
.sm-grip,.sm-details,.sm-brief{display:none}
@media(max-width:720px){
  .sm-map .sm-preview{padding:5px 12px 12px;--sm-origin:50% 100%}
  .sm-map .sm-grip{display:block;flex:none;width:100%;height:12px}
  .sm-grip::before{content:"";display:block;margin:auto;width:35px;height:4px;border-radius:9px;background:var(--sm-hair)}
  .sm-grip,.sm-brief,.sm-preview>.sm-row{touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}
  .sm-preview>.sm-row{flex:none;gap:2px}
  .sm-preview>.sm-row>.sm-kicker{letter-spacing:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
  .sm-preview .sm-row .sm-details{display:block;margin-left:auto;color:var(--accent);font:700 12px var(--sans);padding:6px;white-space:nowrap}
  .sm-map .sm-preview .sm-fold{margin:0;padding:0;min-width:30px;font-size:0}
  .sm-map .sm-fold::after{content:"⇥";font-size:16px}
  .sm-map .sm-preview .sm-close{padding:0;min-width:36px;min-height:36px}
  .sm-preview .sm-brief{display:flex;align-items:center;gap:10px;flex:none}
  .sm-brief>div{min-width:0;flex:1}
  .sm-brief strong{font-size:17px}
  .sm-brief p{margin:2px 0 0}
  .sm-map .sm-preview:has(.sm-brief){display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto auto minmax(0,1fr);column-gap:10px}
  .sm-preview :is(.sm-grip,.sm-body),.sm-preview>.sm-row{grid-column:1/-1}
  .sm-map .sm-preview>.sm-open{grid-column:2;grid-row:3;align-self:center;margin:0;gap:4px;min-height:40px;padding:8px 12px}
  .sm-preview .sm-long,.sm-preview:has(.sm-brief):not(.sm-expanded)>.sm-body{display:none}
  .sm-preview.sm-expanded .sm-body{margin-top:6px;border-top:1px solid var(--sm-hair)}
  .sm-preview.sm-expanded .sm-body>strong,.sm-preview.sm-expanded .sm-brief p{display:none}
  .sm-preview .sm-memo{font-size:16px}
}
@media(max-height:490px) and (max-width:720px){
  .sm-map .sm-preview{padding-block:0 5px}
  .sm-map .sm-preview>.sm-row button{min-height:26px}
  .sm-map .sm-grip{height:8px}
  .sm-brief strong{font-size:14px}
  .sm-brief p{font-size:11px}
}
@container (max-width:550px){
  .sm-hud{padding:5px 8px;gap:0}
  .sm-modes button,.sm-tools button{padding:0 6px}
  .sm-tools{margin-left:auto}
  .sm-hud{font-size:12px}
  .sm-hud button{min-width:32px}
  .sm-actions button{padding:0 6px}
  .sm-actions,.sm-filters{width:100%;justify-content:space-between}
  .sm-filters button{flex:1;min-height:38px}
  .sm-actions button[role="switch"]{margin-right:auto}
  .sm-mini{bottom:8px;right:8px}
}
html[data-style="brutalist"] .sm-map{
  --sm-edge:2px solid var(--line);--sm-hair:color-mix(in srgb,var(--line) 25%,transparent);
  --sm-shadow:3px 3px 0 var(--line);--sm-radius:6px;--sm-pill:4px;--sm-paper:var(--lab-surface);
}
html[data-motion="off"] .sm-map,html[data-motion="off"] .sm-map *,html[data-motion="off"] .sm-map *::before,html[data-motion="off"] .sm-map *::after{
  animation:none!important;transition:none!important;
}
@media (prefers-reduced-motion:reduce){
  .sm-map,.sm-map *,.sm-map *::before,.sm-map *::after{animation:none!important;transition:none!important}
}
`;


function installSkillMap(createRenderer) {
  if (window.__labSkillMap) return;
  const instances = new WeakMap();
  const scopes = { all: "全部", midterm: "期中", final: "期末", review: "待复盘" };
  const states = { unvisited: "未学习", learning: "学习中", mastered: "已掌握", review: "待复盘" };
  const paths = {
    search: "M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0",
    plus: "M5 12h14M12 5v14", minus: "M5 12h14", close: "M6 6l12 12M6 18 18 6",
    fit: "M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5M9 10h6v4H9Z",
    arrow: "M4 12h16m-6-6 6 6-6 6", note: "M4 4h16v11l-5 5H4ZM14 20v-6h6M8 9h7",
    lock: "M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  };
  let serial = 0;

  function el(parent, cls, text, tag = "span") {
    const item = document.createElement(tag);
    item.className = cls;
    if (text != null) item.textContent = text;
    parent.append(item);
    return item;
  }
  function svg(parent, tag, attrs) {
    const item = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
    parent.append(item);
    return item;
  }
  function icon(parent, name) {
    const item = svg(parent, "svg", { class: "sm-icon", viewBox: "0 0 24 24", "aria-hidden": true });
    svg(item, "path", { d: paths[name] });
  }
  function button(parent, cls, label, fn, glyph) {
    const item = el(parent, cls, glyph ? null : label, "button");
    item.type = "button";
    if (glyph) {
      item.setAttribute("aria-label", label);
      icon(item, glyph);
    }
    if (fn) item.addEventListener("click", fn);
    return item;
  }
  const midX = n => n.x + n.w / 2;
  const midY = n => n.y + n.h / 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const reduced = () => document.documentElement.dataset.motion === "off" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function mount(hostEl, graphData, opts = {}) {
    instances.get(hostEl)?.destroy();
    const uid = "sm-" + ++serial;
    const layouts = { ...graphData.layouts };
    const metadata = new Map((graphData.nodes || layouts.week.nodes).map(n => [n.id, n]));
    const hueByGroup = new Map(layouts.week.groups.map((g, i) => [g.id, i]));
    const stages = layouts.week.groups.every(g => /^stage\d+-/.test(g.id));
    const groupLabels = new Map(layouts.week.groups.map(g => {
      const id = g.chapterId || g.id;
      if (stages) return [g.id, "第" + (g.order + 1) + "步"];
      return [g.id, id.replace(/^w(?=[0-9])/, "W").replace(/^ch(?=[0-9])/, "Ch")];
    }));
    let mode = (opts.layoutMode ?? opts.overlay?.layoutMode) === "tree" ? "tree" : "week";
    const drafts = opts.drafts || new Map();

    let overlay, publishing, scene, width, height, miniDrag, cursor;
    const view = { w: 0, h: 0, tx: 0, ty: 0, scale: 1 };
    let raf, timer, tween, paused = false, ambient, palette, fitted, ready = false;
    let hudTop = 0, bottom = 0, lastScale, lastAction;
    const pointers = new Map();
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let nodes = new Map(), edges;
    let bridges = opts.bridges || [], showBridges = opts.showBridges ?? true;
    let mastery = opts.masteryMap, fog = !!opts.fog;
    let scope = Object.hasOwn(scopes, opts.examFilter) ? opts.examFilter : "all";
    let active = opts.activeId || opts.justLitId, hovered, hoveredExam, selected, keyboard;
    let peekId, peekTimer, lastSwitch = -Infinity;
    const map = el(hostEl, "sm-map", null, "section");
    map.setAttribute("aria-label", graphData.title || "技能树");
    const hud = el(map, "sm-hud", null, "div");
    let modes = null;
    if (!opts.hud) {
      modes = el(hud, "sm-modes");
      modes.setAttribute("data-slide-group", "");
      modes.setAttribute("data-slide-clip", "");
      modes.setAttribute("role", "group");
      modes.setAttribute("aria-label", "画布布局");
      const unit = stages ? "环节" : layouts.week.groups.every(g => g.id.startsWith("ch")) ? "章节" : "周次";
      for (const [key, name] of [["week", unit + "流图"], ["tree", "知识树"]]) {
        const control = button(modes, "sm-mode", name, () => setLayoutMode(key));
        control.dataset.mode = key;
      }
    }
    const tools = el(hud, "sm-tools");
    const searchButton = button(tools, "sm-find", "本图搜索 (/)", openSearch, "search");
    if (opts.hud) {
      searchButton.append("本图搜索");
      el(searchButton, "", "/", "kbd");
    }
    const filters = el(hud, "sm-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "考纲与复盘");
    for (const [key, name] of Object.entries(scopes)) {
      button(filters, "sm-filter", name, () => setExamFilter(key)).dataset.scope = key;
    }
    const actions = el(hud, "sm-actions");
    const toggle = button(actions, "sm-fog", "", () => setFog(!fog));
    toggle.setAttribute("aria-label", "闯关迷雾");
    toggle.setAttribute("role", "switch");
    toggle.append(el(toggle, "sm-switch"));
    el(toggle, "sm-long", "闯关");
    toggle.append("迷雾");
    if (opts.hud) {
      opts.hud.filter.prepend(filters);
      opts.hud.filter.append(tools);
      if (opts.hud.trigger) actions.prepend(opts.hud.trigger, opts.hud.filter);
    }
    button(actions, "sm-zoom", "缩小", () => zoomBy(1 / 1.3), "minus");
    const scaleText = el(actions, "sm-scale");
    button(actions, "sm-zoom", "放大", () => zoomBy(1.3), "plus");
    const center = button(actions, "sm-fit", "全图居中", () => fit(true, center.dataset.action === "focus"), "fit");
    const centerText = opts.hud && el(center, "", "回中");
    const frame = el(map, "sm-frame", null, "div");

    const stage = el(frame, "sm-stage", null, "div");
    const canvas = el(stage, "sm-canvas", null, "canvas");
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "application");
    canvas.setAttribute("aria-label", "课程星图，方向键切换节点，回车预览，加减号缩放，0 全览，斜杠搜索");
    canvas.setAttribute("aria-controls", uid + "-preview");
    const live = el(frame, "sm-live");
    live.setAttribute("aria-live", "polite");
    const renderer = createRenderer(canvas);
    const finder = el(frame, "sm-search", null, "div");
    finder.hidden = true;
    const searchRow = el(finder, "sm-row");
    const query = el(searchRow, "", null, "input");
    query.type = "search";
    query.placeholder = "节号、标题、关键词或标签";
    query.setAttribute("aria-label", "搜索节点");
    button(searchRow, "sm-close", "关闭搜索", closeSearch, "close");
    const results = el(finder, "sm-results", null, "div");
    const mini = el(frame, "sm-mini", null, "div");
    mini.setAttribute("aria-hidden", "true");
    const miniWorld = svg(svg(mini, "svg", {}), "g", {});
    const viewport = svg(mini, "svg", { class: "sm-window" });
    svg(viewport, "rect", { width: "100%", height: "100%", rx: 4 });
    const preview = el(frame, "sm-preview", null, "aside");
    preview.id = uid + "-preview";
    preview.setAttribute("role", "dialog");
    preview.setAttribute("aria-modal", "false");
    preview.setAttribute("aria-hidden", "true");
    preview.inert = true;
    const ear = button(frame, "sm-ear", "展开预览", () => foldPreview(false), "arrow");
    const earCode = el(ear, "");
    ear.setAttribute("aria-controls", preview.id);
    ear.setAttribute("aria-expanded", "false");
    ear.hidden = true;

    function setLayoutMode(next) {
      if (next === mode || !["week", "tree"].includes(next)) return;
      setOverlay({ ...overlay, layoutMode: next });
      opts.onLayoutModeChange?.(mode);
      if (!opts.onLayoutModeChange) publish({ layoutMode: next });
    }


    function markNote(item, value) {
      item.note = value || "";
      invalidate();
    }
    // Old offsets remain in backups but never override the verified geometry.
    function setOverlay(next = {}) {
      if (publishing) return;
      overlay = next;
      const nextMode = overlay.layoutMode || mode;
      if (scene && nextMode === mode) {
        for (const item of nodes.values()) markNote(item, overlay.notes?.[item.n.id]);
        if (selected) refreshPreview(nodes.get(selected));
        return;
      }
      const previous = scene, from = snapshot();
      const nextLayout = layouts[nextMode];
      const keepSelected = !!(previous && selected && nextLayout.nodes.some(d => d.id === selected));
      let anchor = null;
      if (keepSelected) {
        const prevN = previous.nodes.get(selected)?.n;
        if (prevN) {
          anchor = {
            sx: from.tx + midX(prevN) * from.scale,
            sy: from.ty + midY(prevN) * from.scale,
          };
        }
      }
      const now = performance.now();
      const fly = ready && !paused && !document.hidden && !reduced() && !scene.previous && now - lastSwitch >= 260;
      if (scene) lastSwitch = now;
      if (scene) {
        if (!keepSelected) closePreview(false);
        pointers.clear();
        hovered = hoveredExam = keyboard = null;
        canvas.style.cursor = "";
      }
      mode = nextMode;
      const layout = nextLayout;
      width = layout.width;
      height = layout.height;
      map.dataset.layout = mode;
      if (modes) {
        for (const btn of modes.querySelectorAll("[data-mode]")) {
          btn.classList.toggle("is-on", btn.dataset.mode === mode);
          btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
        }
        // The physical slider reads offsets. Defer it past the layout-control
        // style change, keeping the animation itself free of DOM measurements.
        if (previous) requestAnimationFrame(() => window.__labSyncSlider?.(modes));
        else window.__labSyncSlider?.(modes, true);
      }
      opts.hud?.onModeSync?.(mode, !!previous);
      nodes = new Map();
      edges = [];
      const groups = layout.groups.map((g, hue) => ({ ...g, hue, mark: groupLabels.get(g.id),
        path: renderer.box(g.x, g.y, g.w, g.h, 21), members: [] }));
      // Some courses have an extra short tributary. Label the root and the
      // two largest forks, without changing the graph or rerouting any edge.
      const forks = layout.branches.slice(1).sort((a, b) => b.members.length - a.members.length).slice(0, 2);
      const branches = stages ? [] : layout.branches.filter((b, i) => !i || forks.includes(b)).map((b, i) => ({ id: b.id, ...b.anchor, w: 228, h: 30,
        title: "0" + (i + 1) + "  /  " + b.title }));
      const exams = layout.exams.map(renderer.prepareExam);
      // Chapters live on the cards. The three stage washes follow horizontal
      // progress across the entire tree, independent of fork membership.
      const clouds = [];
      if (mode === "tree") {
        const left = Math.min(...layout.nodes.map(n => n.x));
        const step = (Math.max(...layout.nodes.map(n => n.x + n.w)) - left) / 3;
        for (let hue = 0; hue < 3; hue++)
          clouds.push({ hue, x: left + (hue - .5) * step, y: -height * .22, w: step * 2, h: height * 1.44 });
      }
      scene = { groups, branches, clouds, exams, nodes, edges, progress: 1 };
      for (const data of layout.nodes) {
        const n = { ...metadata.get(data.id), ...data };
        const dot = previous?.nodes.get(n.id)?.dot || svg(miniWorld, "rect", { width: n.w, height: n.h, rx: 16 });
        dot.setAttribute("x", n.x);
        dot.setAttribute("y", n.y);
        const item = { n, dot, code: (n.kind === "lab" ? "LAB " : "§") + n.secId,
          hue: hueByGroup.get(n.groupId) ?? 0,
          week: mode === "tree" ? groupLabels.get(n.groupId) : null,
          incoming: [], outgoing: [], bridges: [], note: overlay.notes?.[n.id] || "" };
        renderer.prepare(item);
        nodes.set(n.id, item);
        groups.find(g => g.id === n.groupId)?.members.push(item);
      }
      for (const edge of layout.edges) {
        // The convex hull of all M/C controls contains the entire curve.
        const nums = edge.path.match(/-?[\d.]+(?:e[-+]?\d+)?/gi).map(Number);
        const xs = nums.filter((_, i) => !(i % 2)), ys = nums.filter((_, i) => i % 2);
        const x = Math.min(...xs) - 40, y = Math.min(...ys) - 11;
        const a = nodes.get(edge.from), b = nodes.get(edge.to);
        const link = { a, b, edge, path: new Path2D(edge.path), x, y,
          w: Math.max(...xs) + 40 - x, h: Math.max(...ys) + 11 - y,
          tag: renderer.box(edge.labelPos.x - 39, edge.labelPos.y - 10, 78, 20, 8) };
        edges.push(link);
        a?.outgoing.push(link);
        b?.incoming.push(link);
      }
      setBridges(bridges, showBridges);
      updateMastery(mastery);
      syncMiniBase();
      if (ready) {
        lastCamera = null;
        let next;
        if (keepSelected && anchor && nodes.has(selected)) {
          const newN = nodes.get(selected).n;
          const nextScale = from.scale;
          const pad = 12;
          let safeLeft = pad, safeRight = view.w - pad;
          let safeTop = hudTop + 16, safeBottom = view.h - bottom - pad;
          if (preview.classList.contains("sm-visible") && !preview.classList.contains("sm-folded")) {
            const pr = preview.getBoundingClientRect();
            const mr = stage.getBoundingClientRect();
            if (pr.width > 0 && pr.height > 0) {
              if (view.w >= 720) {
                if (preview.classList.contains("sm-left")) safeLeft = Math.max(safeLeft, (pr.right - mr.left) + pad);
                else safeRight = Math.min(safeRight, (pr.left - mr.left) - pad);
              } else {
                safeBottom = Math.min(view.h - pad, (pr.top - mr.top) - pad);
              }
            }
          }
          const halfW = (newN.w * nextScale) / 2, halfH = (newN.h * nextScale) / 2;
          const targetSx = safeLeft + halfW <= safeRight - halfW
            ? clamp(anchor.sx, safeLeft + halfW, safeRight - halfW)
            : (safeLeft + safeRight) / 2;
          const targetSy = safeTop + halfH <= safeBottom - halfH
            ? clamp(anchor.sy, safeTop + halfH, safeBottom - halfH)
            : (safeTop + safeBottom) / 2;
          next = {
            scale: nextScale,
            tx: targetSx - midX(newN) * nextScale,
            ty: targetSy - midY(newN) * nextScale,
          };
        } else {
          next = framing(false);
        }
        if (fly) {
          tween = { start: performance.now(), from, next, flight: true };
          scene.previous = previous;
          for (const { n } of nodes.values()) {
            const old = previous.nodes.get(n.id)?.n || n;
            n.fromX = old.x; n.fromY = old.y;
            n.toX = n.x; n.toY = n.y;
          }
          interpolate(0);
          invalidate();
        } else setCamera(next);
        fitted = false;
      }
    }

    // 分开沿入边、出边遍历，避免走回同一前置的其他分支。环与多重边均只处理一次。
    function trace(origin) {
      // 节点记录及其入边、出边随 setOverlay 一起替换，闭包也只在本版拓扑内复用。
      if (origin.trace) return origin.trace;
      const ids = new Set(), links = new Set(), direct = new Map();
      for (const upstream of [true, false]) {
        const queue = [origin], seen = new Set(queue);
        for (const entry of queue) {
          ids.add(entry.n.id);
          for (const link of upstream ? entry.incoming : entry.outgoing) {
            links.add(link);
            const next = upstream ? link.a : link.b;
            if (!next) continue;
            if (entry === origin) {
              const id = next.n.id, dir = upstream ? "up" : "down";
              direct.set(id, direct.has(id) && direct.get(id) !== dir ? "both" : dir);
            }
            if (!seen.has(next)) {
              seen.add(next);
              queue.push(next);
            }
          }
        }
      }
      origin.trace = { ids, links, direct };
      return origin.trace;
    }
    function highlight() {
      const origin = nodes.get(ear.hidden ? hovered || selected || keyboard : selected);
      const chain = origin && trace(origin);
      const main = origin?.n.id || active;

      for (const item of nodes.values()) {
        const { n, state } = item;
        const match = scope === "all" || (scope === "review" ? state === "review" : n.examScope?.includes(scope));
        item.current = n.id === main;
        item.rel = item.current ? "self" : chain?.direct.get(n.id) ?? null;
        item.level = chain && (item.current ? "self" : item.rel ? "direct" : chain.ids.has(n.id) ? "chain" : "dim");
        item.muted = chain ? !chain.ids.has(n.id) : !match;
        item.opacity = item.muted ? .10 : item.level === "chain" ? .32 : 1;
        item.dot.style.opacity = item.opacity;
        item.dot.classList.toggle("sm-active", item.current);
      }
      for (const exam of scene.exams) {
        exam.hovered = hoveredExam === exam.id;
        exam.matched = scope === exam.scope;
        exam.dim = (scope === "midterm" || scope === "final") && !exam.matched;
      }
      for (const link of edges) {
        const { edge, a, b } = link;
        link.hot = !!origin && (a === origin || b === origin);
        link.upstream = !!origin && b === origin;
        link.lit = edge.type === "prereq" && a?.state === "mastered";
        link.quiet = !origin && Math.abs(a?.hue - b?.hue) >= 2;
        link.opacity = link.hot ? 1 : chain ? chain.links.has(link) ? .32 : .10 :
          a?.muted || b?.muted ? .1 : link.quiet ? (edge.type === "prereq" ? .22 : .20) : link.lit ? .95 : edge.type === "prereq" ? .68 : .32;
      }
      invalidate();
    }

    function updateMastery(next) {
      mastery = next;
      for (const item of nodes.values()) {
        const { n } = item;
        const record = mastery?.byId?.[n.id] || {};
        item.record = record;
        item.state = item.dot.dataset.state = record.state || "unvisited";
        const total = n.blocks.length;
        const done = clamp(record.blockDone ?? (item.state === "mastered" ? total : 0), 0, total);
        item.progress = total ? done + "/" + total : states[item.state];
      }
      for (const g of scene.groups) {
        g.count = !g.members.length ? "尚待沉淀" : g.members.filter(m => m.state === "mastered").length + "/" + g.members.length;
      }
      refreshFog();
      highlight();
    }
    function refreshFog() {
      toggle.setAttribute("aria-checked", String(fog));
      for (const item of nodes.values()) {
        const { incoming, record } = item;
        // 已确认的前置进入复盘状态仍算解锁，优先采用掌握度引擎的判定。
        item.missing = incoming.filter(({ a, edge }) => a &&
          (edge.type === "prereq" || (item.n.kind === "lab" && edge.type === "lab")) &&
          (record.prereqMissing?.includes(edge.from) ?? a.state !== "mastered"));
        item.locked = fog && (record.locked ?? item.missing.length > 0);

        item.hint = item.locked ? "先掌握 " + (record.prereqMissing?.length || item.missing.length || 1) + " 个前置" : "";
      }
      if (selected) refreshPreview(nodes.get(selected));
      invalidate();
    }
    function setFog(next) {
      if (fog === !!next) return;
      fog = !!next;
      refreshFog();
      opts.onToggleFog?.(fog);
    }
    function updateFilterMark() {
      opts.hud?.trigger.toggleAttribute("data-mark", scope !== "all");
    }
    function setExamFilter(next) {
      if (!Object.hasOwn(scopes, next)) return;
      for (const btn of filters.children) btn.setAttribute("aria-pressed", String(next === btn.dataset.scope));
      if (scope === next) return;
      scope = next;
      updateFilterMark();
      highlight();
      opts.onExamFilterChange?.(scope);
    }

    function publish(patch) {
      publishing = true;
      try {
        const result = opts.onOverlayChange?.(patch);
        if (result?.ok === false) return false;
        if (result?.overlay) overlay = result.overlay;
        return true;
      } finally { publishing = false; }
    }

    function setBridges(next = [], show = true) {
      bridges = next || [];
      showBridges = show;

      for (const item of nodes.values()) item.bridges.length = 0;
      for (const bridge of show ? bridges : []) {
        const item = nodes.get(bridge.localId || bridge.sourceId || bridge.localNodeId || bridge.sourceNodeId ||
          bridge.nodeId || bridge.from) || nodes.get(bridge.from) || nodes.get(bridge.to);
        if (!item || !bridge.targetHref) continue;
        let url;
        try { url = new URL(bridge.targetHref, document.baseURI); } catch { continue; }
        if (!["file:", "https:", "http:"].includes(url.protocol)) continue;
        item.bridges.push(bridge);
      }

      invalidate();
      // 插件更新只替换桥区，保留便签的选区、输入焦点和未保存的草稿。
      preview.querySelector(".sm-bridges")?.remove();
      if (selected) renderBridges(nodes.get(selected));
      else if (peekId && !nodes.get(peekId)?.bridges.length) closePreview(false);
      else if (peekId || hovered) peekBridge(nodes.get(hovered || peekId));
    }

    function renderBridges(item) {
      if (!item?.bridges.length) return;
      const body = preview.querySelector(".sm-body");
      const section = el(body, "sm-bridges", null, "section");
      body.querySelector("strong").after(section);
      el(section, "", "✦ 跨学科知识桥", "h3");
      for (const bridge of item.bridges) {
        const link = el(section, "sm-bridge", null, "a");
        link.dataset.bridgeId = bridge.id;
        link.href = bridge.targetHref;
        el(link, "", [bridge.targetCourseTitle || bridge.targetCourseId, bridge.targetShortTitle || bridge.label]
          .filter(Boolean).join(" "));
        icon(link, "arrow");
        if (bridge.reason) el(section, "sm-reason", bridge.reason, "p");
      }
    }

    // 悬停只展示跨课说明，不抢焦点。点击后固定完整预览，移过别的节点也不打断编辑。
    function peekBridge(item) {
      if (selected || !finder.hidden) return;
      if (!item?.bridges.length) {
        if (peekId) scheduleHide();
        return;
      }
      clearTimeout(peekTimer);
      peekId = item.n.id;
      preview.replaceChildren();
      const body = el(preview, "sm-body", null, "div");
      el(body, "", item.n.shortTitle, "strong");
      renderBridges(item);
      showPreview(item, false);
    }
    function scheduleHide() {
      clearTimeout(peekTimer);
      peekTimer = setTimeout(() => {
        if (peekId && !preview.matches(":hover,:focus-within")) closePreview(false);
      }, 350);
    }
    preview.addEventListener("pointerenter", () => clearTimeout(peekTimer));
    preview.addEventListener("pointerleave", () => { if (peekId) scheduleHide(); });
    preview.addEventListener("focusout", () => { if (peekId) scheduleHide(); });

    function closeSearch() {
      finder.hidden = true;
      (opts.hud?.trigger || searchButton).focus({ preventScroll: true });
    }
    function openSearch() {
      opts.hud?.onSearch();
      closePreview(false);
      finder.hidden = false;
      query.value = "";
      matches();
      if (window.__labFocusSmooth) window.__labFocusSmooth(query, { container: finder });
      else query.focus({ preventScroll: true });
    }
    function matches() {
      results.replaceChildren();
      const term = query.value.trim().toLowerCase().replace(/^§\s*/, "");
      const hits = [];
      for (const { n } of nodes.values()) {
        const fields = [n.secId, n.shortTitle, n.title, n.subtitle, n.chapterId, n.nodeId, n.tags, n.keywords,
          n.blocks?.map(b => b.title), n.summary].flat().filter(Boolean);
        const index = fields.findIndex(field => String(field).toLowerCase().includes(term));
        if (index >= 0) hits.push({ n, index: term && term === n.secId ? -1 : index });
      }
      for (const { n } of hits.sort((a, b) => a.index - b.index).slice(0, 6)) {
        const btn = button(results, "sm-result", "", () => {
          closeSearch();
          hovered = null;
          focusNode(n.id, true);
          select(n.id, true);
        });
        el(btn, "sm-kicker", n.secId);
        el(btn, "sm-cut", n.shortTitle);
      }
      if (!hits.length) el(results, "sm-result", "未找到相关节点");
    }
    query.addEventListener("input", matches);
    query.addEventListener("keydown", e => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      results.querySelector("button")?.click();
    });
    // The mobile dialog also captures Escape, so handle search one level earlier.
    function shortcuts(e) {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || map.closest("[inert]")) return;
      if (e.key === "Escape" && !finder.hidden) closeSearch();
      else if (e.key === "Escape" && (selected || peekId || keyboard || hovered)) closePreview(true);
      else if (e.key === "/" && !e.target.closest("input,textarea,select,[contenteditable]") &&
          (map.contains(e.target) || (map.getBoundingClientRect().bottom > 0 && map.getBoundingClientRect().top < innerHeight))) {
        openSearch();
      } else return;
      e.preventDefault();
      e.stopPropagation();
    }
    document.addEventListener("keydown", shortcuts, true);


    function openNode({ n }, blockId) {
      if (!n.href) return;
      const url = new URL(n.href, document.baseURI);
      if (!["https:", "http:", "file:"].includes(url.protocol)) return;
      if (blockId) url.searchParams.set("node", blockId);
      window.location.assign(url.href);
    }
    function refreshPreview(item) {
      const { n, state, incoming, missing, locked, progress } = item;
      const memo = preview.querySelector(".sm-memo");
      if (!memo) return;
      if (!drafts.has(n.id) && memo.value === memo.defaultValue) {
        memo.value = memo.defaultValue = item.note;
      }
      preview.querySelector(".sm-kicker").textContent =
        [item.code, states[state], n.blocks?.length && progress].filter(Boolean).join("  ");
      const reset = preview.querySelector(".sm-relearn");
      if (reset) reset.hidden = !item.record.canRelearn;
      const reasons = preview.querySelector(".sm-note");
      reasons.textContent = item.record.reviewReasons?.join("、") || "";
      reasons.hidden = !reasons.textContent;
      const body = preview.querySelector(".sm-related");
      body.replaceChildren();
      if (missing.length) {
        el(body, "sm-kicker", locked ? "先掌握以下前置即可解锁" : "建议先学");
        for (const { a, edge } of missing) {
          const link = button(body, "sm-link", "", () => {
            closePreview(false);
            focusNode(a.n.id);
            moveCursor(a.n.id);
          });
          link.dataset.prereq = a.n.id;
          el(link, "", a.n.shortTitle);
          el(link, "", edge.reason || edge.label);
          icon(link, "arrow");
        }
      } else if (incoming.some(l => l.a)) {
        const why = incoming.find(l => l.a && l.edge.type === "prereq") || incoming.find(l => l.a);
        el(body, "", why.a.n.shortTitle + " " + (why.edge.reason || why.edge.label || "关联知识"), "p");
      }
      if (n.blocks?.length) el(body, "sm-kicker", "概念块");
      (n.blocks || []).forEach((block, i) => {
        const btn = button(body, "sm-link", "", () => openNode(item, block.id));
        el(btn, "", String(i + 1).padStart(2, "0"));
        el(btn, "", block.title);
        icon(btn, "arrow");
      });
    }

    function renderPreview(item) {
      const { n } = item;
      preview.replaceChildren();
      preview.classList.remove("sm-expanded");
      const grip = el(preview, "sm-grip");
      const row = el(preview, "sm-row");
      el(row, "sm-kicker");
      const details = button(row, "sm-details", "详情/备忘 ▴", () => expand(!preview.classList.contains("sm-expanded")));
      details.setAttribute("aria-expanded", "false");
      details.setAttribute("aria-controls", uid + "-details");
      const fold = button(row, "sm-fold", "收起", () => foldPreview(true));
      fold.setAttribute("aria-label", "收起到侧边");
      fold.setAttribute("aria-expanded", "true");
      fold.setAttribute("aria-controls", preview.id);
      button(row, "sm-close", "关闭预览", () => closePreview(true), "close");
      const brief = el(preview, "sm-brief", null, "div");
      const copy = el(brief, "", null, "div");
      el(copy, "sm-cut", n.shortTitle, "strong");
      el(copy, "sm-cut", n.summary || n.subtitle || item.sub, "p");
      const body = el(preview, "sm-body", null, "div");
      body.id = uid + "-details";
      el(body, "", n.shortTitle, "strong");
      el(body, "sm-note", "", "p");
      if (n.summary || n.subtitle) el(body, "", n.summary || n.subtitle, "p");
      renderBridges(item);
      const memoRow = el(body, "sm-row");
      el(memoRow, "sm-kicker", "节点备忘");
      button(memoRow, "sm-save", "保存", saveNote);
      const memo = el(body, "sm-memo", null, "textarea");
      memo.rows = 2;
      memo.maxLength = 240;
      memo.defaultValue = item.note;
      memo.value = drafts.get(n.id) ?? item.note;
      memo.setAttribute("aria-label", "节点备忘");
      memo.placeholder = "写下疑问或学习提示…";
      memo.addEventListener("input", () => drafts.set(n.id, memo.value));
      // Safari 点按钮时先以空 relatedTarget 触发 blur。按下时标记意图，
      // 不依赖按钮取得焦点。取消、拖出释放和无 click 的手势都要复位。
      let folding = false;
      function endFold() {
        folding = false;
        window.removeEventListener("pointerup", endFold, true);
        window.removeEventListener("pointercancel", endFold, true);
        window.removeEventListener("mouseup", endFold, true);
        clearTimeout(foldTimeout);
      }
      let foldTimeout;
      function beginFold(e) {
        if (e.button !== 0 || e.isPrimary === false) return;
        folding = true;
        window.addEventListener("pointerup", endFold, true);
        window.addEventListener("pointercancel", endFold, true);
        window.addEventListener("mouseup", endFold, true);
        clearTimeout(foldTimeout);
        foldTimeout = setTimeout(endFold, 1500);
      }
      function expand(open) {
        if (open === preview.classList.contains("sm-expanded")) return;
        window.__labSwap(preview, () => {
          preview.classList.toggle("sm-expanded", open);
          details.setAttribute("aria-expanded", String(open));
          details.textContent = open ? "收起 ▾" : "详情/备忘 ▴";
        }, { height: true, fade: false });
      }
      for (const handle of [grip, row, brief]) {
        let start;
        handle.addEventListener("pointerdown", e => {
          if (e.target.closest("button") || !e.isPrimary || !grip.offsetHeight) return;
          beginFold(e);
          start = e.clientY;
          if (e.isTrusted) handle.setPointerCapture(e.pointerId);
        });
        handle.addEventListener("pointercancel", () => { start = null; });
        handle.addEventListener("pointerup", e => {
          if (start == null) return;
          const dy = e.clientY - start;
          start = null;
          if (Math.abs(dy) >= 18) expand(dy < 0);
          else if (handle === grip) expand(!preview.classList.contains("sm-expanded"));
        });
      }
      details.addEventListener("pointerdown", beginFold);
      details.addEventListener("mousedown", beginFold);
      details.addEventListener("click", endFold);
      fold.addEventListener("pointerdown", beginFold);
      fold.addEventListener("mousedown", beginFold);
      fold.addEventListener("click", endFold);
      memo.addEventListener("blur", e => {
        if (folding || e.relatedTarget === fold || e.relatedTarget === details || e.relatedTarget === ear || grip.offsetHeight) return;
        saveNote();
      });
      function saveNote() {
        const current = nodes.get(n.id);
        if (!current) return;
        if (memo.value !== current.note && !publish({ notes: { [n.id]: memo.value || null } })) {
          drafts.set(n.id, memo.value);
          return;
        }
        drafts.delete(n.id);
        memo.defaultValue = memo.value;
        markNote(current, memo.value);
      }
      if (opts.onRelearn) button(body, "sm-relearn", "重学本节", () => opts.onRelearn(n));
      el(body, "sm-related", null, "div");
      refreshPreview(item);
      if (n.href || opts.onOpenNode) {
        const enter = button(preview, "sm-open", "进入", () => openNode(item));
        el(enter, "sm-long", "学习");
        icon(enter, "arrow");
      }
    }
    // 收起只折出边签，不重建编辑器，也不改变节点选择、滚动位置或聚光。
    function foldPreview(folded) {
      if (!selected) return;
      hovered = null;
      if (folded) {
        ear.hidden = false;
        ear.focus({ preventScroll: true });
      }
      preview.classList.toggle("sm-folded", folded);
      preview.classList.toggle("sm-visible", !folded);
      preview.inert = folded;
      preview.setAttribute("aria-hidden", String(folded));
      if (!folded) {
        preview.querySelector(".sm-fold").focus({ preventScroll: true });
        ear.hidden = true;
      }
      highlight();
    }
    function showPreview(item, located) {
      const left = view.tx + midX(item.n) * view.scale > view.w / 2;
      preview.classList.toggle("sm-left", left);
      preview.classList.remove("sm-folded");
      preview.inert = false;
      ear.hidden = true;
      if (selected) {
        ear.classList.toggle("sm-left", left);
        earCode.textContent = item.code;
        ear.setAttribute("aria-label", "展开 " + earCode.textContent + " " + item.n.shortTitle + " 预览");
      }
      preview.classList.toggle("sm-located", located);
      preview.setAttribute("aria-label", item.n.shortTitle);
      preview.setAttribute("aria-hidden", "false");
      preview.classList.add("sm-visible");
    }
    function select(id, located = false) {
      const item = nodes.get(id);
      clearTimeout(peekTimer);
      peekId = null;
      hovered = null;

      cursor = id;
      selected = active = id;
      renderPreview(item);
      showPreview(item, located);
      highlight();
      preview.querySelector(".sm-close").focus({ preventScroll: true });
      opts.onSelectNode?.(item.n);
    }
    function closePreview(restore) {
      const prior = nodes.get(selected);
      clearTimeout(peekTimer);
      peekId = null;

      selected = null;
      if (restore) {
        active = hovered = keyboard = null;
        canvas.focus({ preventScroll: true });
      }
      ear.hidden = true;
      preview.classList.remove("sm-visible", "sm-folded");
      preview.inert = true;
      preview.setAttribute("aria-hidden", "true");
      preview.querySelector(".sm-bridges")?.remove();
      if (restore || prior) highlight();
    }

    function frameState(rect, pad, limit) {
      const top = hudTop + 48, h = view.h - top - bottom;
      const scale = Math.min(limit, Math.max(100, view.w - 2 * pad) / rect.w, Math.max(80, h - 2 * pad) / rect.h);
      return { scale, tx: view.w / 2 - midX(rect) * scale, ty: top + h / 2 - midY(rect) * scale };
    }
    function framing(initial) {
      const { w, h } = view;
      if (initial && w < 720) {
        const { n } = nodes.get(active) || nodes.get(opts.resumeId()) || nodes.values().next().value;
        const group = scene.groups.find(g => g.id === n.groupId);
        const scale = clamp((w - 40) / 480, .65, .72);
        const top = hudTop + 56, low = top - (group?.y ?? n.y - 40) * scale;
        const high = h - bottom - 16 - (n.y + n.h) * scale;
        const ty = clamp((top + h - bottom) / 2 - midY(group || n) * scale, Math.min(low, high), high);
        const x = clamp(midX(n), (w / 2 - 12) / scale, width - (w / 2 - 12) / scale);
        return { scale, tx: w / 2 - x * scale, ty };
      }
      return frameState({ x: 0, y: 0, w: width, h: height }, 16, 1.2);
    }
    function fit(animate = true, initial = false) {
      setCamera(framing(initial), animate);
      fitted = initial;
    }
    function focusNode(id, animate = true) {
      const item = nodes.get(id);
      if (!item) return;
      active = id;
      setCamera(frameState(item.n, 22, 1.32), animate);
      highlight();
    }
    function focusGroup(id) {
      const group = scene.groups.find(g => g.id === id);
      if (group) setCamera(frameState(group, 16, 1.18), true);
    }
    function snapshot() {
      const { scale, tx, ty } = view;
      return { scale, tx, ty };
    }
    function interpolate(t) {
      const p = t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
      for (const { n } of nodes.values()) {
        n.x = n.fromX + (n.toX - n.fromX) * p;
        n.y = n.fromY + (n.toY - n.fromY) * p;
      }
      scene.progress = t;
      if (t === 1) scene.previous = null;
      return p;
    }
    function finishFlight() {
      if (!scene?.previous) return;
      interpolate(1);
      Object.assign(view, tween.next);
      tween = null;
      invalidate();
    }
    function setCamera(next, animate = false) {
      finishFlight();
      fitted = undefined;
      tween = animate && !reduced() ? { start: performance.now(), from: snapshot(), next } : null;
      if (!tween) Object.assign(view, next);
      invalidate();
    }
    function zoom(x, y, factor, animate = false) {
      finishFlight();
      const from = animate && tween ? tween.next : view;
      const scale = clamp(from.scale * factor, .02, 2.8);
      setCamera({ scale, tx: x - (x - from.tx) * scale / from.scale,
        ty: y - (y - from.ty) * scale / from.scale }, animate);
    }
    function zoomBy(factor) {
      zoom(view.w / 2, (view.h + hudTop - bottom) / 2, factor, true);
    }
    function pan(tx, ty) {
      const { scale, w, h } = view;
      setCamera({ scale, tx: clamp(tx, Math.min(48, width * scale) - width * scale, w - 48),
        ty: clamp(ty, Math.min(48, height * scale) - height * scale, h - bottom - 24) });
    }
    function project(rect) {
      if (!rect) return null;
      const { tx, ty, scale } = view;
      const x = tx + rect.x * scale, y = ty + rect.y * scale;
      const width = rect.w * scale, height = rect.h * scale;
      return { x, y, width, height, left: x, top: y, right: x + width, bottom: y + height };
    }
    function hit(pos) {
      const x = (pos.x - view.tx) / view.scale, y = (pos.y - view.ty) / view.scale;
      const inside = (r, h = r.h) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + h;
      for (const { n } of nodes.values()) if (inside(n)) return { node: n.id };
      for (const g of scene.groups) if (inside(g, 70)) return { group: g.id };
      for (const exam of scene.exams) if (inside(exam)) return { exam };
      return null;
    }
    function activate(point) {
      const target = hit(point);
      if (target?.node) return select(target.node);
      closePreview(true);
      if (target?.group) focusGroup(target.group);
      if (target?.exam && /^exam-[\w.-]+\.html$/.test(target.exam.href)) location.assign(target.exam.href);
    }
    // The stage is fixed at viewport (0,0). Pinch and pan each use a frozen
    // origin. Rebase on pointer-count changes, including a surviving finger.
    let gesture;
    const position = e => ({ x: e.clientX, y: e.clientY });
    function centroid() {
      const [a, b] = pointers.values();
      if (!b) return a;
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
    }
    function rebase(drag) {
      gesture = { ...snapshot(), ...centroid(), drag };
    }
    function hover(target) {
      const id = target?.node, exam = target?.exam?.id;
      canvas.style.cursor = target ? "pointer" : "";
      if (hovered === id && hoveredExam === exam) return;
      hovered = id;
      hoveredExam = exam;
      highlight();
      peekBridge(nodes.get(id));
    }
    canvas.addEventListener("pointerdown", e => {
      if (e.button !== 0 || pointers.size === 2) return;
      tabbing = false;
      finishFlight();
      tween = null;
      if (peekId) closePreview(false);
      hover(null);
      if (e.isTrusted) canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, position(e));
      rebase(pointers.size > 1);
    });
    canvas.addEventListener("pointerleave", () => hover(null));
    canvas.addEventListener("pointermove", e => {
      const point = position(e);
      if (!pointers.has(e.pointerId)) {
        if (!pointers.size && !e.buttons && e.pointerType !== "touch") {
          hover(hit(point));
        }
        return;
      }
      pointers.set(e.pointerId, point);
      const { x, y, distance } = centroid();
      const g = gesture;
      if (distance) {
        const scale = clamp(g.scale * distance / g.distance, .02, 2.8);
        setCamera({ scale, tx: x - (g.x - g.tx) * scale / g.scale, ty: y - (g.y - g.ty) * scale / g.scale });
      } else if (g.drag || Math.hypot(x - g.x, y - g.y) > 6) {
        g.drag = true;
        pan(g.tx + x - g.x, g.ty + y - g.y);
      }
    });
    function release(e) {
      if (!pointers.delete(e.pointerId)) return;
      if (pointers.size) return rebase(true);
      if (e.type === "pointerup" && !gesture.drag && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) <= 6)
        activate(position(e));
    }
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(name, release);
    canvas.addEventListener("wheel", e => {
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? view.h : 1);
      zoom(e.clientX, e.clientY, Math.exp(-delta * (e.ctrlKey ? .008 : .0016)));
    }, { passive: false });
    canvas.addEventListener("dblclick", e => {
      if (!hit(position(e))) zoom(e.clientX, e.clientY, 1.75, true);
    });

    function moveCursor(id) {
      const item = nodes.get(id);
      cursor = keyboard = id;
      hovered = null;
      canvas.focus({ preventScroll: true });
      live.textContent = [item.code, item.n.shortTitle, states[item.state], item.progress, item.hint,
        item.bridges.length && item.bridges.length + " 条跨课桥"].filter(Boolean).join("，");
      const r = project(item.n);
      if (r.left < 0 || r.right > view.w || r.top < hudTop + 48 || r.bottom > view.h - bottom || view.scale < .62)
        focusNode(id);
      else highlight();
    }
    // Native Tab enters and leaves the composite widget. Arrow keys travel
    // inside it. Returning from a dialog must not reopen the spotlight.
    let tabbing = false;
    canvas.addEventListener("focus", () => {
      if (tabbing && canvas.matches(":focus-visible")) moveCursor(cursor || active || opts.resumeId() || nodes.keys().next().value);
    });
    canvas.addEventListener("blur", () => {
      if (keyboard) { keyboard = null; highlight(); }
    });
    function onKey(e) {
      tabbing = e.key === "Tab";
      if (paused || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
          e.target.closest("input,textarea,select,[contenteditable],button,a,[inert]")) return;
      const ids = [...nodes.keys()];
      const id = cursor || active || opts.resumeId() || ids[0];
      if (e.key === "+" || e.key === "=") zoomBy(1.3);
      else if (e.key === "-") zoomBy(1 / 1.3);
      else if (e.key === "0") fit();
      else if (e.target !== canvas) return;
      else if (e.key === "Enter" || e.key === " ") select(id);
      else if (e.key.startsWith("Arrow")) {
        const step = ["ArrowRight", "ArrowDown"].includes(e.key) ? 1 : -1;
        moveCursor(ids[(ids.indexOf(id) + step + ids.length) % ids.length]);
      } else return;
      e.preventDefault();
    }
    document.addEventListener("keydown", onKey);
    // 缩略图和反向点按共享同一内框。视口与底图分层，用屏幕像素绘制。
    const miniPad = 8;
    let miniW = 0, miniH = 0, miniOrigin;
    function syncMiniBase() {
      if (miniW <= 0 || miniH <= 0) return;
      miniWorld.setAttribute("transform", `translate(${miniPad} ${miniPad}) scale(${miniW / width} ${miniH / height})`);
    }
    function moveMini(e) {
      if (!miniOrigin) {
        const r = mini.getBoundingClientRect();
        miniOrigin = { x: r.left + mini.clientLeft + miniPad, y: r.top + mini.clientTop + miniPad };
      }
      const x = (e.clientX - miniOrigin.x) / miniW * width;
      const y = (e.clientY - miniOrigin.y) / miniH * height;

      pan(view.w / 2 - clamp(x, 0, width) * view.scale, view.h / 2 - clamp(y, 0, height) * view.scale);
    }
    mini.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      miniDrag = e.pointerId;
      miniOrigin = null;
      mini.setPointerCapture(miniDrag);
      moveMini(e);
    });
    mini.addEventListener("pointermove", e => { if (miniDrag === e.pointerId) moveMini(e); });
    mini.addEventListener("lostpointercapture", () => { miniDrag = null; });
    function syncWindow() {
      function axis(start, span, extent, size) {
        const a = clamp(-start / extent, 0, 1) * size;
        const b = clamp((span - start) / extent, 0, 1) * size;
        const length = clamp(b - a, 10, size - 3);
        return [miniPad + clamp((a + b - length) / 2, 1.5, size - 1.5 - length), length];
      }
      const { scale, tx, ty, w, h } = view;
      const [x, dx] = axis(tx, w, width * scale, miniW);
      const [y, dy] = axis(ty, h, height * scale, miniH);
      viewport.style.cssText = "width:" + dx + "px;height:" + dy + "px;transform:translate(" + x + "px," + y + "px)";
      const percent = Math.round(scale * 100);
      if (lastScale !== percent) scaleText.textContent = (lastScale = percent) + "%";
      const action = w < 720 && scale <= framing(false).scale + .001 ? "focus" : "all";
      if (lastAction !== action) {
        center.dataset.action = lastAction = action;
        centerText.textContent = action === "focus" ? "聚焦" : "全览";
        center.setAttribute("aria-label", action === "focus" ? "聚焦当前学习区" : "全图居中");
      }
    }

    let lastCamera;
    function invalidate() {
      if (!raf && ready && !paused && !document.hidden) raf = requestAnimationFrame(paint);
    }
    function paint(time) {
      raf = null;
      if (tween) {
        const t = clamp((time - tween.start) / (tween.flight ? 260 : 220), 0, 1);
        const remaining = tween.flight ? 1 - interpolate(t) : (1 - t) ** 3;
        for (const key of ["scale", "tx", "ty"]) {
          view[key] = tween.next[key] + (tween.from[key] - tween.next[key]) * remaining;
        }
        if (t === 1) tween = null;
      }
      renderer.draw(view, scene, ambient, time);
      if (!tween?.flight && (!lastCamera || view.tx !== lastCamera.tx || view.ty !== lastCamera.ty || view.scale !== lastCamera.scale)) {
        syncWindow();
        lastCamera = snapshot();
        opts.onCameraChange?.(lastCamera);
      }
      if (tween) invalidate();
      else if (ambient && !timer) timer = renderer.nextAmbient(time => {
        timer = null;
        if (!raf && !paused && !document.hidden) {
          paint(time);
        }
      });
    }
    function stop() {
      finishFlight();
      cancelAnimationFrame(raf);
      timer?.();
      clearTimeout(peekTimer);
      timer = raf = tween = null;
      pointers.clear();
    }
    function visibility() {
      if (paused || document.hidden) stop();
      else invalidate();
    }
    function preferences() {
      const root = document.documentElement.dataset, body = document.body.dataset;
      const next = body.palette + "/" + root.style;
      if (next !== palette) {
        palette = next;
        renderer.theme();
        for (const item of nodes.values()) renderer.prepare(item);
        for (const exam of scene?.exams || []) Object.assign(exam, renderer.prepareExam(exam.rule));
      }
      ambient = body.palette === "astrolabe" && root.motion !== "off" && !media.matches && root.ambient !== "off" && body.ambient !== "off";
      if (!ambient) { timer?.(); timer = null; }
      if (tween && reduced()) setCamera(tween.next);
      invalidate();
    }
    function measure() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h || paused) return;
      const head = opts.hud.head;
      hudTop = parseFloat(getComputedStyle(head).top) + head.offsetHeight;
      bottom = parseFloat(getComputedStyle(map).getPropertyValue("--hud-bottom"));
      renderer.resize(w, h);
      miniW = mini.clientWidth - 2 * miniPad;
      miniH = mini.clientHeight - 2 * miniPad;
      syncMiniBase();
      const narrowChanged = (w < 720) !== (view.w < 720);
      view.w = w; view.h = h;
      if (!ready && opts.camera) {
        const { scale, tx, ty } = opts.camera;
        setCamera({ scale, tx, ty });
      }
      else if (!ready && opts.justLitId) focusNode(opts.justLitId, false);
      else if (!ready || narrowChanged) fit(false, true);
      else if (fitted !== undefined) fit(false, fitted);
      ready = true;
      map.classList.add("sm-ready");
      lastCamera = null;
      cancelAnimationFrame(raf);
      raf = null;
      if (!document.hidden) paint(performance.now());
    }
    preferences();
    setOverlay(opts.overlay);
    setExamFilter(scope);
    updateFilterMark();
    const sizes = new ResizeObserver(measure);
    for (const el of [stage, mini, opts.hud.head]) sizes.observe(el);
    const prefs = new MutationObserver(preferences);
    prefs.observe(document.body, { attributeFilter: ["data-palette", "data-ambient"] });
    prefs.observe(document.documentElement, { attributeFilter: ["data-style", "data-motion", "data-ambient"] });
    media.addEventListener("change", preferences);
    document.addEventListener("visibilitychange", visibility);
    canvas.addEventListener("contextrestored", invalidate);

    // All exposed records are snapshots. Tests drive the real input surface.
    const probe = Object.freeze({
      get mode() { return mode; },
      get camera() { return snapshot(); },
      get scale() { return view.scale; }, get tx() { return view.tx; }, get ty() { return view.ty; },
      getNodeRect: id => project(nodes.get(id)?.n),
      getGroupRect: id => project(scene.groups.find(g => g.id === id) || scene.branches.find(b => b.id === id)),
      getExamRect: id => project(scene.exams.find(e => e.id === id)),
      get world() { return project({ x: 0, y: 0, w: width, h: height }); },
      get groups() { return [...scene.groups, ...scene.branches].map(({ id, title, mark, count }) => ({ id, title, mark, count })); },
      get exams() { return scene.exams.map(({ id, href }) => ({ id, href })); },
      get nodes() {
        return Array.from(nodes.values(), item => ({
          id: item.n.id, state: item.state, progress: item.progress, code: item.code, week: item.week,
          lines: [...item.lines], sub: item.sub, note: !!item.note, hint: item.hint, bridges: item.bridges.length,
          level: item.level, rel: item.rel, muted: item.muted, opacity: item.opacity, current: item.current,
        }));
      },
      get edges() { return edges.map(({ edge, hot, opacity, upstream }) =>
        ({ id: edge.id, path: edge.path, type: edge.type, label: edge.label, from: edge.from, to: edge.to, hot, opacity, upstream })); },
      stats: () => ({ ...renderer.stats(), safeTop: hudTop + 48, ambient, paused, pending: !!raf, timer: !!timer, animating: !!tween,
        selected, cursor, hovered, hoveredExam, flight: !!scene.previous, progress: scene.progress }),
    });
    window.__learnSkillMap = probe;
    const controller = {
      updateMastery, setOverlay, setLayoutMode, setBridges, focusNode,
      getCameraState: () => ({ ...(tween?.flight ? tween.next : snapshot()), narrow: view.w < 720 }),
      dismissSearch() { finder.hidden = true; },
      foldPreview() { foldPreview(true); },
      pause(value) {
        paused = value;
        if (paused) {
          closePreview(false);
          hovered = hoveredExam = keyboard = null;
          highlight();
        }
        visibility();
      },
      destroy() {
        stop();
        prefs.disconnect();
        sizes.disconnect();
        media.removeEventListener("change", preferences);
        document.removeEventListener("visibilitychange", visibility);
        document.removeEventListener("keydown", shortcuts, true);
        document.removeEventListener("keydown", onKey);
        if (window.__learnSkillMap === probe) delete window.__learnSkillMap;
        modes?.remove();
        filters.remove();
        tools.remove();
        map.remove();
        instances.delete(hostEl);
      },
    };
    instances.set(hostEl, controller);
    return controller;
  }
  window.__labSkillMap = { mount };
}
export const SKILL_MAP_JS = `(${installSkillMap.toString()})(${createMapRenderer.toString()});`;
