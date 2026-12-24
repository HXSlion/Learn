/* ============================================================
   Learn Core · 内容决定容器的科学矢量图元库与构建期几何审计引擎
   - 跨学科复用（生物 / 化学 / 物理 / CS / 数学 / 人文图谱统一调用）
   - 保守跨平台中英粗体度量（Windows 微软雅黑 / iOS 苹方取上界），从语法层杜绝手写死框导致文字溢出
   - 提供 build/verify 期静态硬闸门 auditSvgString：强制检验文字-容器安全边距、viewBox 边界与文字碰撞
   ============================================================ */

export const escSvg = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * 保守跨平台中英混排宽度估算（单位：SVG px）
 * 针对 Windows 微软雅黑与 macOS/iOS 苹方粗体留出 +6%~8% 安全冗余
 */
export function sciMeasure(str, fontSize = 12.5, bold = false) {
  let u = 0;
  const mul = bold ? 1.06 : 1.0;
  for (const ch of String(str || "")) {
    if (/[\u3000-\u9FFF\uFF00-\uFFEF]/.test(ch)) u += 1.04;
    else if (/[A-Z0-9]/.test(ch)) u += 0.68;
    else if (ch === " ") u += 0.35;
    else if (/[→←↑↓↔·•★✓✕×÷±≤≥]/.test(ch)) u += 0.78;
    else u += 0.58;
  }
  return u * fontSize * mul;
}

function normLine(line, defaults = {}) {
  if (typeof line === "string") {
    return {
      text: line,
      fs: defaults.fs || 12.5,
      fw: defaults.fw || "800",
      fill: defaults.fill || "var(--ink)",
      gap: defaults.gap || 0,
    };
  }
  return {
    text: String(line.text || ""),
    fs: line.fs || defaults.fs || 12.5,
    fw: line.fw != null ? String(line.fw) : defaults.fw || "800",
    fill: line.fill || defaults.fill || "var(--ink)",
    gap: line.gap || 0,
  };
}

/**
 * 内容自适应圆角盒：先量每行字宽，再自动撑开容器（保底左右 padX >= 10px）
 * 默认以 (cx, cy) 为中心定位；传 anchor: "tl" 则以左上角 (cx, cy) 定位
 */
export function sciBox(cx, cy, rawLines, opts = {}) {
  const lines = (Array.isArray(rawLines) ? rawLines : [rawLines]).map((l, i) =>
    normLine(l, {
      fs: i === 0 ? opts.fs || 13 : opts.subFs || 11.5,
      fw: i === 0 ? opts.fw || "800" : opts.subFw || "700",
      fill: i === 0 ? opts.textFill || "var(--ink)" : opts.subFill || "var(--ink2)",
    })
  );
  const padX = opts.padX ?? 12;
  const padY = opts.padY ?? 9;
  const lineGap = opts.lineGap ?? 6;
  const maxTextW = lines.reduce(
    (m, l) => Math.max(m, sciMeasure(l.text, l.fs, /(700|800|bold)/.test(l.fw))),
    0
  );
  const w = Math.ceil(Math.max(opts.minW || 0, maxTextW + padX * 2));
  const contentH =
    lines.reduce((sum, l, i) => sum + l.fs + (i > 0 ? lineGap + l.gap : 0), 0);
  const extraBottom = opts.extraBottom || 0;
  const h = Math.ceil(Math.max(opts.minH || 0, contentH + padY * 2 + extraBottom));

  let x = opts.anchor === "tl" ? cx : cx - w / 2;
  let y = opts.anchor === "tl" ? cy : cy - h / 2;
  if (opts.clamp !== false) {
    const minX = opts.minX ?? 14;
    const maxX = opts.maxX ?? 706;
    x = Math.max(minX, Math.min(maxX - w, x));
  }
  const rx = opts.rx ?? 11;
  const fill = opts.fill || "var(--lab-surface)";
  const stroke = opts.stroke || "var(--lab-border-soft)";
  const sw = opts.sw ?? 1.6;
  const dash = opts.dash ? ` stroke-dasharray="${escSvg(opts.dash)}"` : "";
  const align = opts.align || "middle";
  const tx = align === "start" ? x + padX : align === "end" ? x + w - padX : x + w / 2;

  const usableH = h - extraBottom;
  let curY = y + (usableH - contentH) / 2;
  const texts = lines
    .map((l, i) => {
      if (i > 0) curY += lineGap + l.gap;
      const baselineY = curY + l.fs * 0.84;
      curY += l.fs;
      return `<text x="${tx.toFixed(1)}" y="${baselineY.toFixed(1)}" text-anchor="${align}" font-size="${l.fs}" font-weight="${l.fw}" fill="${l.fill}">${escSvg(l.text)}</text>`;
    })
    .join("");

  return `<g class="sci-box"><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>${texts}${opts.extraSvg ? opts.extraSvg({ x, y, w, h, cx: x + w / 2, cy: y + h / 2 }) : ""}</g>`;
}

/**
 * 内容自适应胶囊标签（自动按字宽撑开，恒定保底左右留白）
 */
export function sciPill(cx, cy, text, opts = {}) {
  const fs = opts.fs || 12;
  const fw = opts.fw != null ? String(opts.fw) : "800";
  const h = opts.h || Math.ceil(fs + 14);
  return sciBox(cx, cy, [{ text, fs, fw, fill: opts.textFill || opts.stroke || "var(--ink)" }], {
    ...opts,
    minH: h,
    padX: opts.padX ?? 13,
    padY: opts.padY ?? 6,
    rx: opts.rx ?? Math.round(h / 2),
    sw: opts.sw ?? 1.5,
  });
}

/**
 * 减法无盒实色光晕标签（Subtractive Halo Label · 蒸馏自 research-visuals）
 * - 用实色底光晕（paint-order: stroke fill）替代冗余小方框，既解放横向留白、又在跨线/暗色主题下保持锐利可读
 * - 自动按 sciMeasure 估算字宽并钳制在 viewBox 安全区内，天然通过 auditSvgString
 */
export function sciHaloLabel(cx, cy, rawLines, opts = {}) {
  const lines = (Array.isArray(rawLines) ? rawLines : [rawLines]).map((l, i) =>
    normLine(l, {
      fs: i === 0 ? opts.fs || 12.5 : opts.subFs || 11,
      fw: i === 0 ? opts.fw || "800" : opts.subFw || "600",
      fill: i === 0 ? opts.textFill || "var(--ink)" : opts.subFill || "var(--ink2)",
    })
  );
  const lineGap = opts.lineGap ?? 4;
  const align = opts.align || "middle";
  const halo = opts.halo || "var(--lab-surface-2)";
  const haloW = opts.haloWidth ?? 5;
  const maxTextW = lines.reduce(
    (m, l) => Math.max(m, sciMeasure(l.text, l.fs, /(700|800|bold)/.test(l.fw))),
    0
  );
  let x = cx;
  if (opts.clamp !== false) {
    const minX = opts.minX ?? 12;
    const maxX = opts.maxX ?? 708;
    if (align === "middle") x = Math.max(minX + maxTextW / 2, Math.min(maxX - maxTextW / 2, x));
    else if (align === "start") x = Math.max(minX, Math.min(maxX - maxTextW, x));
    else if (align === "end") x = Math.max(minX + maxTextW, Math.min(maxX, x));
  }
  const contentH = lines.reduce((sum, l, i) => sum + l.fs + (i > 0 ? lineGap + l.gap : 0), 0);
  let curY = opts.anchor === "top" ? cy : cy - contentH / 2;
  const texts = lines
    .map((l, i) => {
      if (i > 0) curY += lineGap + l.gap;
      const baselineY = curY + l.fs * 0.84;
      curY += l.fs;
      return `<text x="${x.toFixed(1)}" y="${baselineY.toFixed(1)}" text-anchor="${align}" font-size="${l.fs}" font-weight="${l.fw}" fill="${l.fill}" stroke="${halo}" stroke-width="${haloW}" stroke-linejoin="round" style="paint-order:stroke fill;font-variant-numeric:tabular-nums">${escSvg(l.text)}</text>`;
    })
    .join("");
  return `<g class="sci-halo-label">${texts}</g>`;
}

/**
 * 内容自适应圆形徽章：按弦宽方程 r >= sqrt((w/2 + pad)^2 + dy^2) 自动计算最小半径，绝不压圆弧
 */
export function sciCircleBadge(cx, cy, rawLines, opts = {}) {
  const lines = (Array.isArray(rawLines) ? rawLines : [rawLines]).map((l, i) =>
    normLine(l, {
      fs: i === 0 ? opts.fs || 12 : opts.subFs || 10,
      fw: i === 0 ? opts.fw || "800" : opts.subFw || "700",
      fill: i === 0 ? opts.textFill || opts.stroke || "var(--ink)" : opts.subFill || "var(--ink2)",
    })
  );
  const pad = opts.pad ?? 7;
  const lineGap = opts.lineGap ?? 3;
  const totalH = lines.reduce((s, l, i) => s + l.fs + (i > 0 ? lineGap : 0), 0);
  let curY = cy - totalH / 2;
  let needR = opts.minR || 14;
  const positioned = lines.map((l, i) => {
    if (i > 0) curY += lineGap;
    const midY = curY + l.fs * 0.5;
    const baselineY = curY + l.fs * 0.84;
    const w = sciMeasure(l.text, l.fs, /(700|800|bold)/.test(l.fw));
    const dy = Math.abs(midY - cy) + l.fs * 0.22;
    needR = Math.max(needR, Math.hypot(w / 2 + pad, dy));
    curY += l.fs;
    return { ...l, baselineY };
  });
  const r = Math.ceil(needR);
  const fill = opts.fill || "var(--lab-surface)";
  const stroke = opts.stroke || "var(--accent)";
  const sw = opts.sw ?? 2;
  const dash = opts.dash ? ` stroke-dasharray="${escSvg(opts.dash)}"` : "";
  const texts = positioned
    .map(
      (l) =>
        `<text x="${cx}" y="${l.baselineY.toFixed(1)}" text-anchor="middle" font-size="${l.fs}" font-weight="${l.fw}" fill="${l.fill}">${escSvg(l.text)}</text>`
    )
    .join("");
  return `<g class="sci-circle-badge"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash}/>${texts}</g>`;
}

/**
 * Campbell 风格碳骨架圆珠链（支持左右磷酸基团 P 圆标）
 */
export function sciCarbonChain(cx, cy, count, opts = {}) {
  const r = opts.r || 6.5;
  const gap = opts.gap || 15;
  const pLeft = Boolean(opts.pLeft);
  const pRight = Boolean(opts.pRight);
  const totalW = (count - 1) * gap;
  const x0 = cx - totalW / 2;
  const color = opts.color || "var(--sci-carbon)";
  const fill = opts.fill || "var(--sci-carbon-soft)";
  let out = `<g class="sci-carbon-chain">`;
  if (count > 1) {
    out += `<line x1="${x0.toFixed(1)}" y1="${cy}" x2="${(x0 + totalW).toFixed(1)}" y2="${cy}" stroke="${color}" stroke-width="2.4"/>`;
  }
  if (pLeft) {
    const px = x0 - gap * 1.05;
    out += `<line x1="${px.toFixed(1)}" y1="${cy}" x2="${x0.toFixed(1)}" y2="${cy}" stroke="var(--sci-phos)" stroke-width="1.8"/>`;
    out += `<circle cx="${px.toFixed(1)}" cy="${cy}" r="${(r + 1.2).toFixed(1)}" fill="var(--sci-phos-soft)" stroke="var(--sci-phos)" stroke-width="1.6"/>`;
    out += `<text data-allow-tight="1" x="${px.toFixed(1)}" y="${(cy + 3.4).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--sci-phos)">P</text>`;
  }
  if (pRight) {
    const px = x0 + totalW + gap * 1.05;
    out += `<line x1="${(x0 + totalW).toFixed(1)}" y1="${cy}" x2="${px.toFixed(1)}" y2="${cy}" stroke="var(--sci-phos)" stroke-width="1.8"/>`;
    out += `<circle cx="${px.toFixed(1)}" cy="${cy}" r="${(r + 1.2).toFixed(1)}" fill="var(--sci-phos-soft)" stroke="var(--sci-phos)" stroke-width="1.6"/>`;
    out += `<text data-allow-tight="1" x="${px.toFixed(1)}" y="${(cy + 3.4).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--sci-phos)">P</text>`;
  }
  for (let i = 0; i < count; i++) {
    const bx = x0 + i * gap;
    out += `<circle cx="${bx.toFixed(1)}" cy="${cy}" r="${r}" fill="${fill}" stroke="${color}" stroke-width="2"/>`;
    out += `<circle cx="${(bx - r * 0.28).toFixed(1)}" cy="${(cy - r * 0.28).toFixed(1)}" r="${(r * 0.26).toFixed(1)}" fill="var(--lab-surface)" opacity="0.85"/>`;
  }
  out += `</g>`;
  return out;
}

/**
 * 真实磷脂双分子层剖面（亲水头部圆球 + 疏水尾部双波浪线）
 */
export function sciMembraneBand(x, y, w, opts = {}) {
  const h = opts.h || 42;
  const r = opts.r || 4.8;
  const step = opts.step || 13;
  const tone = opts.tone || "var(--sci-bio)";
  const soft = opts.soft || "var(--sci-bio-soft)";
  const topY = y + r + 1;
  const botY = y + h - r - 1;
  const midY = y + h / 2;
  let out = `<g class="sci-membrane">`;
  out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${soft}" opacity="0.58"/>`;
  for (let cx = x + r + 4; cx <= x + w - r - 4; cx += step) {
    out += `<path d="M${(cx - 2).toFixed(1)} ${(topY + r).toFixed(1)} Q${(cx - 3.6).toFixed(1)} ${((topY + midY) / 2).toFixed(1)} ${(cx - 1.4).toFixed(1)} ${(midY - 2).toFixed(1)} M${(cx + 2).toFixed(1)} ${(topY + r).toFixed(1)} Q${(cx + 3.6).toFixed(1)} ${((topY + midY) / 2).toFixed(1)} ${(cx + 1.4).toFixed(1)} ${(midY - 2).toFixed(1)}" stroke="${tone}" stroke-width="1.15" fill="none" opacity="0.52"/>`;
    out += `<path d="M${(cx - 2).toFixed(1)} ${(botY - r).toFixed(1)} Q${(cx - 3.6).toFixed(1)} ${((botY + midY) / 2).toFixed(1)} ${(cx - 1.4).toFixed(1)} ${(midY + 2).toFixed(1)} M${(cx + 2).toFixed(1)} ${(botY - r).toFixed(1)} Q${(cx + 3.6).toFixed(1)} ${((botY + midY) / 2).toFixed(1)} ${(cx + 1.4).toFixed(1)} ${(midY + 2).toFixed(1)}" stroke="${tone}" stroke-width="1.15" fill="none" opacity="0.52"/>`;
    out += `<circle cx="${cx.toFixed(1)}" cy="${topY.toFixed(1)}" r="${r}" fill="var(--lab-surface)" stroke="${tone}" stroke-width="1.5"/>`;
    out += `<circle cx="${cx.toFixed(1)}" cy="${botY.toFixed(1)}" r="${r}" fill="var(--lab-surface)" stroke="${tone}" stroke-width="1.5"/>`;
  }
  out += `</g>`;
  return out;
}

/**
 * 真实 X 形复制染色体 / 单条染色单体（支持着丝粒与交叉互换重组臂尖）
 */
export function sciChromosome(cx, cy, opts = {}) {
  const h = opts.h || 34;
  const half = h / 2;
  const spread = opts.spread || 7.5;
  const color = opts.color || "var(--sci-nadph)";
  const crossColor = opts.crossColor || "";
  const replicated = opts.replicated !== false;
  const sw = opts.sw || 4.8;
  const rot = opts.rot || 0;
  let inner = "";
  if (replicated) {
    inner += `<path d="M${-spread} ${-half} Q${-spread * 0.25} 0 ${-spread} ${half}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
    inner += `<path d="M${spread} ${-half} Q${spread * 0.25} 0 ${spread} ${half}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
    if (crossColor) {
      inner += `<path d="M${(spread * 0.72).toFixed(1)} ${(half * 0.44).toFixed(1)} Q${(spread * 0.88).toFixed(1)} ${(half * 0.75).toFixed(1)} ${spread} ${half}" stroke="${crossColor}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
    }
  } else {
    inner += `<path d="M0 ${-half} Q${spread * 0.28} 0 0 ${half}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
    if (crossColor) {
      inner += `<path d="M${(spread * 0.12).toFixed(1)} ${(half * 0.44).toFixed(1)} Q${(spread * 0.08).toFixed(1)} ${(half * 0.75).toFixed(1)} 0 ${half}" stroke="${crossColor}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
    }
  }
  inner += `<circle cx="0" cy="0" r="${(sw * 0.68).toFixed(1)}" fill="var(--lab-surface)" stroke="${color}" stroke-width="2"/>`;
  return `<g transform="translate(${cx},${cy})${rot ? ` rotate(${rot})` : ""}">${inner}</g>`;
}

/**
 * 遮名自测槽：自动保障遮罩盒宽度容得下 prompt 文字，不溢出
 */
export function sciMask(id, x, y, w, h, innerHtml, prompt = "? 点击揭晓") {
  const promptNeed = Math.ceil(sciMeasure(prompt, 11.5, true) + 18);
  const coverW = Math.max(w, promptNeed);
  const coverX = x - (coverW - w) / 2;
  return `<g class="sci-mask" data-sci-mask="${escSvg(id)}" tabindex="0" role="button" aria-label="点击揭晓隐藏标注">
    <g class="sci-mask-body">${innerHtml}</g>
    <g class="sci-mask-cover">
      <rect class="sci-mask-rect" x="${coverX.toFixed(1)}" y="${y}" width="${coverW}" height="${h}" rx="8" fill="var(--lab-surface)" stroke="var(--accent)" stroke-width="1.6" stroke-dasharray="4 3"/>
      <text x="${(coverX + coverW / 2).toFixed(1)}" y="${(y + h / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--accent)">${escSvg(prompt)}</text>
    </g>
  </g>`;
}

/**
 * 构建期静态 SVG 几何硬闸门：
 * 校验全站任意科学 SVG 的 3 条不变量：
 * 1) 任何 <text> 不得越出 viewBox 左右边界；
 * 2) 任何 <text> 位于其最紧包围 <rect> 内时，左右安全留白 >= minPad；
 * 3) 任何 <text> 位于其最紧包围 <circle> 内时，宽度 <= 实际弦宽 - minPad。
 */
export function auditSvgString(svgHtml, label = "svg", opts = {}) {
  const errors = [];
  const minPad = opts.minPad ?? 3;
  const svgMatches = [...String(svgHtml || "").matchAll(/<svg\b[\s\S]*?<\/svg>/g)].map((m) => m[0]);
  if (!svgMatches.length) return errors;

  for (const svg of svgMatches) {
    const vbMatch = svg.match(/viewBox="([\d.\s-]+)"/);
    const vbParts = vbMatch ? vbMatch[1].trim().split(/\s+/).map(Number) : [0, 0, 720, 480];
    const vbW = vbParts[2] || 720;
    if (vbW <= 48) continue; // skip UI icons like 24x24 zoom/eye buttons

  const rects = [...svg.matchAll(/<rect([^>]*)>/g)]
    .map((r) => {
      const s = r[1];
      const g = (k) => {
        const m = s.match(new RegExp(`\\b${k}="([\\d.]+)"`));
        return m ? +m[1] : null;
      };
      const isMaskCover = /class="[^"]*sci-mask-rect/.test(s);
      return { x: g("x") || 0, y: g("y") || 0, w: g("width") || 0, h: g("height") || 0, isMaskCover };
    })
    .filter((r) => r.w > 18 && r.h > 14 && !r.isMaskCover);

  const circles = [...svg.matchAll(/<circle([^>]*)>/g)]
    .map((r) => {
      const s = r[1];
      const g = (k) => {
        const m = s.match(new RegExp(`\\b${k}="([\\d.]+)"`));
        return m ? +m[1] : null;
      };
      return { cx: g("cx") || 0, cy: g("cy") || 0, r: g("r") || 0 };
    })
    .filter((c) => c.r >= 10);

  const stack = [{ anchor: "start", fs: 12.5, bold: false, isCover: false, inTransform: false }];
  const tokens = [...svg.matchAll(/<(\/)?(g|text)([^>]*)>([^<]*)/g)];
  for (const tk of tokens) {
    const isClose = tk[1] === "/";
    const tag = tk[2];
    const attrs = tk[3] || "";
    const body = (tk[4] || "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .trim();
    const cur = stack[stack.length - 1];
    const getA = (k) => (attrs.match(new RegExp(`\\b${k}="([^"]+)"`)) || [])[1];
    if (tag === "g") {
      if (isClose) {
        if (stack.length > 1) stack.pop();
      } else if (!attrs.trim().endsWith("/")) {
        const nextAnchor = getA("text-anchor") || cur.anchor;
        const nextFs = getA("font-size") ? +getA("font-size") : cur.fs;
        const fw = getA("font-weight");
        const nextBold = fw ? /(700|800|bold)/.test(fw) : cur.bold;
        const cls = getA("class") || "";
        const isCover = cur.isCover || cls.includes("sci-mask-cover");
        const inTransform = cur.inTransform || /\btransform="/.test(attrs);
        stack.push({ anchor: nextAnchor, fs: nextFs, bold: nextBold, isCover, inTransform });
      }
    } else if (tag === "text" && !isClose && body) {
      if (cur.isCover || cur.inTransform || /data-allow-tight="1"/.test(attrs)) continue;
      const anchor = getA("text-anchor") || cur.anchor;
      const fs = getA("font-size") ? +getA("font-size") : cur.fs;
      const fw = getA("font-weight");
      const bold = fw ? /(700|800|bold)/.test(fw) : cur.bold;
      const x = +(getA("x") || 0);
      const y = +(getA("y") || 0);
      const w = sciMeasure(body, fs, bold);
      const x1 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
      const x2 = x1 + w;

      if (x1 < 2 || x2 > vbW - 2) {
        errors.push(`[${label}] SVG viewBox 溢出: "${body}" (${Math.round(x1)}..${Math.round(x2)} vs 0..${vbW})`);
        continue;
      }

      const tx = (x1 + x2) / 2;
      const ty = y - fs * 0.32;
      const candR = rects
        .filter((r) => tx >= r.x && tx <= r.x + r.w && ty >= r.y && ty <= r.y + r.h)
        .sort((a, b) => a.w * a.h - b.w * b.h);
      const candC = circles
        .filter((c) => Math.hypot(tx - c.cx, ty - c.cy) <= c.r)
        .sort((a, b) => a.r - b.r);

      const bestR = candR[0];
      const bestC = candC[0];
      const rArea = bestR ? bestR.w * bestR.h : Infinity;
      const cArea = bestC ? Math.PI * bestC.r * bestC.r : Infinity;

      if (bestR && rArea <= cArea) {
        if (x1 < bestR.x + minPad || x2 > bestR.x + bestR.w - minPad) {
          errors.push(
            `[${label}] SVG 矩形容器溢出/贴边 (宽 ${bestR.w}px): "${body}" 估宽 ${Math.round(w)}px (${Math.round(x1)}..${Math.round(x2)} vs ${bestR.x}..${bestR.x + bestR.w})`
          );
        }
      } else if (bestC) {
        const chordW = 2 * Math.sqrt(Math.max(0, bestC.r * bestC.r - Math.pow(ty - bestC.cy, 2)));
        if (w > chordW - minPad * 1.4) {
          errors.push(
            `[${label}] SVG 圆形容器溢出/贴边 (r=${bestC.r}, 弦宽 ${Math.round(chordW)}px): "${body}" 估宽 ${Math.round(w)}px`
          );
        }
      }
    }
  }
  }
  return errors;
}
