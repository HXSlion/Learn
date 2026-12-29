/* ============================================================
   Learn · 双层实心术语单一事实来源（Vocab Tier & Glossary SSOT）
   - 将「内容完备性（每词都有实心 def）」与「教学角色（core | bridge）」彻底解耦
   - 供 open-narrative / multiview-print / render-math / build / glossary-page / verify-schema 共同复用
   ============================================================ */

/**
 * 判断一条词库记录是否属于「核心精讲（core）」。
 * - 显式 tier === "core" → true；tier === "bridge" → false
 * - 兼容历史数据（尚未显式标 tier 的章节）：回退为 !!v.def
 */
export function isCoreVocab(v) {
  if (!v || !v.en) return false;
  if (v.tier === "core") return true;
  if (v.tier === "bridge") return false;
  return Boolean(v.def && String(v.def).trim());
}

export function getVocabTier(v) {
  return isCoreVocab(v) ? "core" : "bridge";
}

/** 归一化术语主键（用于跨节去重与升级合并） */
export function normalizeTermKey(en) {
  return String(en || "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9αβγδμ+'-]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/** 生成稳定、URL/DOM 安全的词条 slug */
export function slugifyTerm(en) {
  const base = String(en || "")
    .toLowerCase()
    .replace(/α/g, "alpha")
    .replace(/β/g, "beta")
    .replace(/γ/g, "gamma")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "term";
}

/** 返回该词条的所有英文说法（主词 + aka 同义表达 + 斜杠并列拆项），用于检索与闭环校验 */
export function splitTermVariants(v) {
  if (!v) return [];
  const raw = [];
  if (v.en) {
    raw.push(String(v.en));
    if (String(v.en).includes("/")) {
      String(v.en)
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((p) => raw.push(p));
    }
  }
  if (Array.isArray(v.aka)) {
    v.aka.forEach((a) => {
      if (a && String(a).trim()) raw.push(String(a).trim());
    });
  }
  return [...new Set(raw)];
}

const GENERIC_BLOCK_LABELS = new Set([
  "对照表",
  "双语科学图解",
  "核心术语",
  "核心术语与前提",
  "互动图",
  "架构图",
  "实验对照",
  "坑",
  "高频避坑",
  "课后快验",
  "一页速记",
]);

function trimCleanLabel(str, maxLen = 18) {
  let s = String(str || "")
    .replace(/\$[^$]*\$/g, " ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\{\{(\w+)\}\}/g, "")
    .replace(/\s*[·•]\s*/g, " ")
    .replace(/[（(][^）)]*[）)]/g, "")
    .replace(/[：:]\s*.*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > maxLen) s = s.slice(0, maxLen).replace(/[，、·\s-]+$/, "") + "…";
  return s;
}

const TYPE_FALLBACK_LABELS = {
  redPen: "批改找错",
  labControl: "实验对照",
  premiseTest: "前提推演",
  proofSteps: "推导步骤",
  codeDissect: "代码拆解",
  table: "速查对照表",
  diagram: "互动架构图",
  bioVisual: "双语图解",
  drill: "双语自测",
  recap: "本节速记",
};

/** 为学案任意块生成精炼可读的小节位置标签（如 "03 细胞二分法"） */
export function formatBlockShortLabel(b) {
  if (!b || typeof b !== "object") return "";
  const rawLbl = String(b.label || b.kicker || "").trim();
  const cleanLbl = trimCleanLabel(rawLbl, 18);
  if (cleanLbl && !GENERIC_BLOCK_LABELS.has(cleanLbl) && !/^\d+[A-Z]?$/.test(cleanLbl)) {
    return cleanLbl;
  }
  const cleanTitle = trimCleanLabel(b.title || "", 16);
  if (cleanLbl && /^\d+[A-Z]?$/.test(cleanLbl) && cleanTitle) {
    return `${cleanLbl} ${cleanTitle}`;
  }
  return cleanTitle || cleanLbl || TYPE_FALLBACK_LABELS[b.type] || "";
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractMatchVariants(v) {
  const enList = [];
  const zhList = [];
  const pushEn = (s) => {
    const t = String(s || "").trim();
    if (t.length >= 2) enList.push(t);
  };

  for (const raw of [v.en, ...(Array.isArray(v.aka) ? v.aka : [])]) {
    if (!raw) continue;
    const s = String(raw).trim();
    pushEn(s);
    const inParens = s.match(/\(([^)]+)\)/g) || [];
    for (const m of inParens) {
      const inner = m.slice(1, -1).trim();
      if (inner.length >= 2) pushEn(inner);
    }
    const base = s.replace(/\s*\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (base) {
      pushEn(base);
      if (base.includes("-")) pushEn(base.replace(/-/g, " "));
      for (const seg of base.split(/\s*(?:\/|\bvs\.?\b)\s*/i)) {
        const p = seg.trim();
        if (p.length >= 3) {
          pushEn(p);
          if (p.includes("-")) pushEn(p.replace(/-/g, " "));
        }
      }
    }
  }

  const zhRaw = String(v.zh || "").trim();
  if (zhRaw) {
    const head = zhRaw.split(/[（(；;/、，]/)[0].trim();
    if (head.length >= 2) zhList.push(head);
    const subParts = zhRaw.split(/[（(）)；;/、，]/).map((x) => x.trim());
    for (const sp of subParts) {
      if (sp.length >= 2 && sp.length <= 10 && /[\u4e00-\u9fff]/.test(sp)) zhList.push(sp);
    }
  }

  return {
    en: [...new Set(enList)],
    zh: [...new Set(zhList)],
  };
}

function matchVariantsInText(text, variants) {
  if (!text) return false;
  const s = String(text);
  const low = s.toLowerCase();
  for (const ev of variants.en) {
    const vl = ev.toLowerCase();
    if (/[a-z]/.test(vl)) {
      if (vl.length <= 3) {
        if (new RegExp(`(?<![a-z0-9])${escapeRe(vl)}(?![a-z0-9])`).test(low)) return true;
      } else if (new RegExp(`(?<![a-z])${escapeRe(vl)}`).test(low)) {
        return true;
      }
    } else if (low.includes(vl)) {
      return true;
    }
  }
  for (const zv of variants.zh) {
    if (s.includes(zv)) return true;
  }
  return false;
}

function matchVariantsInEmphasizedText(text, variants) {
  if (!text) return false;
  const s = String(text);
  const emParts = [];
  const boldRe = /\*\*([^*]+)\*\*/g;
  let m;
  while ((m = boldRe.exec(s)) !== null) emParts.push(m[1]);
  const parenRe = /[（(]([^）)]{2,60})[）)]/g;
  while ((m = parenRe.exec(s)) !== null) emParts.push(m[1]);
  if (!emParts.length) return false;
  return matchVariantsInText(emParts.join(" | "), variants);
}

export const glossHash = (bi, pi, key) => `#card-${bi}~gl-b${bi}-p${pi}-${key}`;

/**
 * 单一事实来源：将某条词库记录解析到本节学案最权威的教学锚点（零脆弱数字下标）
 * - 可选 v.ref："gl:<key>" | "dg:<id>"（兼容 "node:<id>"）| "pin:<substr>" | "para:<唯一短语>" | "<块标题关键词>"
 * - 否则按定义密度优先级自动扫描非 bioOutput 块：
 *   gloss 标题(0) > diagram 节点(1) > bioVisual 标注点(2) > gloss 正文(3)
 *   > narrative 加粗/括号定义段(4) > narrative 段落(5) > table(6) > bioVisual(7) > 其他讲解块(8) > drill/recap(9)
 */
export function resolveTermAnchor(v, blocks = []) {
  if (!v || !Array.isArray(blocks) || !blocks.length) return null;

  /* 1. 可选语义 ref 手工纠偏 */
  if (typeof v.ref === "string" && v.ref.trim()) {
    const ref = v.ref.trim();
    if (/^\d+$/.test(ref)) return { refError: "v.ref 禁止数字下标" };
    if (ref.startsWith("para:")) {
      // 短语必须唯一，防止「乳糖」跳到「半乳糖」或「基体」跳到「高尔基体」。
      const phrase = ref.slice(5).trim().toLowerCase();
      if (!phrase || /^\d+$/.test(phrase)) return { refError: `v.ref="${ref}" 需要正文短语` };
      let match = null;
      for (const [bi, b] of blocks.entries()) {
        if (b?.type !== "narrative") continue;
        for (const [pi, p] of (b.paragraphs || []).entries()) {
          if (!String(p?.text || "").toLowerCase().includes(phrase)) continue;
          if (match) return { refError: `v.ref="${ref}" 匹配到多个段落` };
          match = { blockIdx: bi, hash: `#card-${bi}~p-${pi}`, label: formatBlockShortLabel(b), kind: "narrative" };
        }
      }
      return match || { refError: `v.ref="${ref}" 未找到正文段落` };
    }
    if (ref.startsWith("gl:")) {
      const want = ref.slice(3).trim();
      for (let bi = 0; bi < blocks.length; bi++) {
        const b = blocks[bi];
        if (!b || b.type !== "narrative") continue;
        for (let pi = 0; pi < (b.paragraphs || []).length; pi++) {
          const g = (b.paragraphs[pi].glosses || []).find((x) => x && x.key === want);
          if (g) {
            return {
              blockIdx: bi,
              hash: glossHash(bi, pi, g.key),
              label: formatBlockShortLabel(b),
              kind: "gloss",
            };
          }
        }
      }
      return { refError: `v.ref="${ref}" 未找到对应 gloss.key` };
    }
    if (ref.startsWith("dg:") || ref.startsWith("node:")) {
      const want = ref.slice(ref.indexOf(":") + 1).trim();
      for (let bi = 0; bi < blocks.length; bi++) {
        const b = blocks[bi];
        if (!b || b.type !== "diagram") continue;
        const nd = (b.nodes || []).find((n) => n && n.id === want);
        if (nd) {
          return {
            blockIdx: bi,
            hash: `#card-${bi}~node-${nd.id}`,
            label: formatBlockShortLabel(b),
            kind: "diagram_node",
          };
        }
      }
      return { refError: `v.ref="${ref}" 未找到对应 diagram node.id` };
    }
    if (ref.startsWith("pin:")) {
      const want = ref.slice(4).trim().toLowerCase();
      for (let bi = 0; bi < blocks.length; bi++) {
        const b = blocks[bi];
        if (!b || b.type !== "bioVisual") continue;
        const items = Array.isArray(b.items) ? b.items : [];
        const pinIdx = items.findIndex((it) => it && `${it.short || ""} ${it.name || ""}`.toLowerCase().includes(want));
        if (pinIdx >= 0) {
          return {
            blockIdx: bi,
            hash: `#card-${bi}~pin-${pinIdx}`,
            label: formatBlockShortLabel(b),
            kind: "bioVisual_pin",
          };
        }
      }
      return { refError: `v.ref="${ref}" 未找到对应 bioVisual 标注点` };
    }
    const wantLow = ref.toLowerCase();
    for (let bi = 0; bi < blocks.length; bi++) {
      const b = blocks[bi];
      if (!b || b.type === "bioOutput") continue;
      if (`${b.label || ""} ${b.title || ""}`.toLowerCase().includes(wantLow)) {
        return {
          blockIdx: bi,
          hash: `#card-${bi}`,
          label: formatBlockShortLabel(b),
          kind: b.type,
        };
      }
    }
    return { refError: `v.ref="${ref}" 未匹配到任何非 bioOutput 块的 label/title` };
  }

  /* 2. 自动权重扫描（零手工维护） */
  const variants = extractMatchVariants(v);
  if (!variants.en.length && !variants.zh.length) return null;

  let best = null;
  const consider = (prio, blockIdx, subOrder, hash, block, kind) => {
    const score = prio * 10000 + blockIdx * 100 + subOrder;
    if (!best || score < best.score) {
      best = {
        score,
        blockIdx,
        hash,
        label: formatBlockShortLabel(block),
        kind,
      };
    }
  };

  for (let bi = 0; bi < blocks.length; bi++) {
    const b = blocks[bi];
    if (!b || b.type === "bioOutput") continue;

    if (b.type === "narrative") {
      const headHit = matchVariantsInText(`${b.label || ""} ${b.title || ""}`, variants);
      if (headHit) {
        consider(2, bi, 0, `#card-${bi}`, b, "narrative");
      }
      const paras = Array.isArray(b.paragraphs) ? b.paragraphs : [];
      for (let pi = 0; pi < paras.length; pi++) {
        const p = paras[pi];
        if (!p) continue;
        const glosses = Array.isArray(p.glosses) ? p.glosses : [];
        for (let gi = 0; gi < glosses.length; gi++) {
          const g = glosses[gi];
          if (!g) continue;
          if (matchVariantsInText(`${g.key || ""} ${g.inline || ""} ${g.label || ""}`, variants)) {
            consider(0, bi, pi * 10 + gi, glossHash(bi, pi, g.key), b, "gloss");
          } else if (matchVariantsInText(g.body || "", variants)) {
            consider(3, bi, pi * 10 + gi, glossHash(bi, pi, g.key), b, "gloss");
          }
        }
        const ptxt = p.text || "";
        if (matchVariantsInEmphasizedText(ptxt, variants)) {
          consider(2, bi, pi + 1, `#card-${bi}~p-${pi}`, b, "narrative");
        } else if (matchVariantsInText(ptxt, variants)) {
          consider(4, bi, pi + 1, `#card-${bi}~p-${pi}`, b, "narrative");
        }
      }
      const curios = Array.isArray(b.curiosities) ? b.curiosities : [];
      if (curios.some((c) => c && matchVariantsInText(`${c.q || ""} ${c.a || ""}`, variants))) {
        consider(4, bi, 90, `#card-${bi}`, b, "narrative");
      }
    } else if (b.type === "diagram") {
      const nodes = Array.isArray(b.nodes) ? b.nodes : [];
      let hitNode = false;
      for (let ni = 0; ni < nodes.length; ni++) {
        const n = nodes[ni];
        if (!n) continue;
        if (matchVariantsInText(`${n.title || ""} ${n.sub || ""}`, variants)) {
          consider(1, bi, ni, `#card-${bi}~node-${n.id}`, b, "diagram_node");
          hitNode = true;
        } else if (matchVariantsInText(n.detail || "", variants)) {
          consider(5, bi, ni, `#card-${bi}~node-${n.id}`, b, "diagram_node");
          hitNode = true;
        }
      }
      if (!hitNode && matchVariantsInText(`${b.label || ""} ${b.title || ""} ${b.caption || ""}`, variants)) {
        consider(7, bi, 0, `#card-${bi}`, b, "diagram");
      }
    } else if (b.type === "bioVisual") {
      const items = Array.isArray(b.items) ? b.items : [];
      let hitPin = false;
      for (let ii = 0; ii < items.length; ii++) {
        const it = items[ii];
        if (!it) continue;
        if (matchVariantsInText(`${it.short || ""} ${it.shortSub || ""} ${it.name || ""}`, variants)) {
          consider(1, bi, ii, `#card-${bi}~pin-${ii}`, b, "bioVisual_pin");
          hitPin = true;
        } else if (matchVariantsInText(it.desc || "", variants)) {
          consider(5, bi, ii, `#card-${bi}~pin-${ii}`, b, "bioVisual_pin");
          hitPin = true;
        }
      }
      if (!hitPin && matchVariantsInText(`${b.label || ""} ${b.title || ""} ${b.caption || ""} ${b.imgLeft || ""} ${b.imgRight || ""}`, variants)) {
        consider(7, bi, 0, `#card-${bi}`, b, "bioVisual");
      }
    } else if (b.type === "table") {
      const blob = [b.label, b.title, b.text, b.note, ...(b.head || []), ...((b.rows || []).flat())].filter(Boolean).join(" ");
      if (matchVariantsInText(blob, variants)) consider(6, bi, 0, `#card-${bi}`, b, "table");
    } else if (b.type === "drill" || b.type === "recap") {
      if (matchVariantsInText(JSON.stringify(b), variants)) consider(9, bi, 0, `#card-${bi}`, b, b.type);
    } else {
      if (matchVariantsInText(JSON.stringify(b), variants)) consider(8, bi, 0, `#card-${bi}`, b, b.type);
    }
  }

  if (!best) return null;
  return {
    blockIdx: best.blockIdx,
    hash: best.hash,
    label: best.label,
    kind: best.kind,
  };
}

/** 课程词典和复盘卡共用正文定位，不依赖词条在数组中的位置。 */
export function glossaryRecord(v, ch, sec, anchor) {
  return {
    v,
    chId: ch.id,
    chTitle: ch.title,
    secId: sec.id,
    secTitle: sec.title,
    lessonRelHref: `${ch.id}/${sec.id}/index.html${anchor?.hash || ""}`,
    anchorLabel: anchor?.label || "",
    anchorKind: anchor?.kind || "",
  };
}

/** 按教学顺序读取独立词典。仅在全课主词、别名和本节锚点均未覆盖时，补录明确的双语行内卡。 */
export function collectGlossarySource(entries, lessons) {
  const bySection = new Map(lessons.map(({ section }) => [section.id, []]));
  const names = new Set(entries.flatMap(splitTermVariants).map(normalizeTermKey));
  for (const v of entries) {
    const terms = bySection.get(v.secId);
    if (!terms) throw new Error(`词典引用未知学案 §${v.secId}`);
    terms.push(v);
  }

  const records = [];
  for (const { chapter, section, content } of lessons) {
    const covered = new Set();
    const add = (v) => {
      const anchor = resolveTermAnchor(v, content.blocks);
      if (!anchor?.hash) throw new Error(`§${section.id} ${v.en}：${anchor?.refError || "未命中词典正文锚点"}`);
      covered.add(anchor.hash);
      records.push(glossaryRecord(v, chapter, section, anchor));
    };
    for (const v of bySection.get(section.id)) {
      if (v.chapterId !== chapter.id) throw new Error(`§${section.id} ${v.en} 的 chapterId 不匹配`);
      add(v);
    }
    for (const [bi, b] of content.blocks.entries()) {
      if (b.type !== "narrative") continue;
      for (const [pi, p] of b.paragraphs.entries()) {
        for (const g of p.glosses || []) {
          if (!g.body || covered.has(glossHash(bi, pi, g.key))) continue;
          // 只识别「中文（English）」等明确配对，不能把内部 gloss.key 当成英文词头。
          const pair = [g.inline, g.label].map((s) =>
            String(s || "").trim().match(/^([^()（）]*[\u4e00-\u9fff][^()（）]*)[（(]([a-zA-Z][a-zA-Z0-9 '+.\/-]*)[）)]$/)
          ).find(Boolean);
          if (!pair || names.has(normalizeTermKey(pair[2]))) continue;
          add({ zh: pair[1].trim(), en: pair[2].trim(), tier: "bridge", def: g.body, warn: g.warn, ref: `gl:${g.key}` });
        }
      }
    }
  }
  return records;
}

/**
 * 构建期聚合某门课的全部词条 → 去重课程词典数据：
 * - 同词跨节出场时自动合并：若后续章节升级为 core，自动采用 core 的深度 def/warn，并记录全部出场脉络
 * - 保持首次出场顺序（周次/章节顺序），便于按教学脉络浏览
 */
export function aggregateCourseGlossary(rawEntries, { rich, hrich, plain }) {
  const byKey = new Map();
  const ordered = [];
  const usedSlugs = new Set();

  const pickUniqueSlug = (en) => {
    let s = slugifyTerm(en);
    if (!usedSlugs.has(s)) {
      usedSlugs.add(s);
      return s;
    }
    let n = 2;
    while (usedSlugs.has(`${s}-${n}`)) n++;
    const out = `${s}-${n}`;
    usedSlugs.add(out);
    return out;
  };

  for (const rec of rawEntries) {
    const v = rec.v;
    if (!v || !v.en) continue;
    const key = normalizeTermKey(v.en);
    if (!key) continue;
    const tier = getVocabTier(v);
    const app = {
      secId: rec.secId,
      chId: rec.chId,
      chTitle: rec.chTitle,
      secTitle: rec.secTitle,
      href: rec.lessonRelHref,
      anchorLabel: rec.anchorLabel || "",
      anchorKind: rec.anchorKind || "",
      tier,
    };

    const akaList = Array.isArray(v.aka)
      ? v.aka.map((x) => String(x || "").trim()).filter(Boolean)
      : [];

    if (!byKey.has(key)) {
      const slug = pickUniqueSlug(v.en);
      const item = {
        slug,
        en: String(v.en).trim(),
        aka: [...akaList],
        ph: String(v.ph || "").trim(),
        zhRaw: String(v.zh || "").trim(),
        zhHtml: (hrich || rich)(v.zh || ""),
        tier,
        defRaw: String(v.def || "").trim(),
        defHtml: v.def ? rich(v.def) : "",
        warnRaw: String(v.warn || "").trim(),
        warnHtml: v.warn ? rich(v.warn) : "",
        firstChId: rec.chId,
        firstChTitle: rec.chTitle,
        firstSecId: rec.secId,
        appearances: [app],
        searchBlob: "",
      };
      byKey.set(key, item);
      ordered.push(item);
    } else {
      const ex = byKey.get(key);
      if (!ex.appearances.some((a) => a.secId === app.secId)) {
        ex.appearances.push(app);
      }
      for (const a of akaList) {
        if (!ex.aka.some((old) => old.toLowerCase() === a.toLowerCase())) {
          ex.aka.push(a);
        }
      }
      if (!ex.ph && v.ph) ex.ph = String(v.ph).trim();
      // 升级规则：若新出场为 core 且原为 bridge，或新出场有更详尽 def/warn，优先采纳 core 版
      const shouldPromote =
        (tier === "core" && ex.tier !== "core") ||
        (tier === ex.tier && v.def && String(v.def).trim().length > ex.defRaw.length);
      if (shouldPromote) {
        ex.tier = tier;
        if (v.zh) {
          ex.zhRaw = String(v.zh).trim();
          ex.zhHtml = (hrich || rich)(v.zh);
        }
        if (v.def) {
          ex.defRaw = String(v.def).trim();
          ex.defHtml = rich(v.def);
        }
        if (v.warn) {
          ex.warnRaw = String(v.warn).trim();
          ex.warnHtml = rich(v.warn);
        }
      } else if (!ex.warnRaw && v.warn) {
        ex.warnRaw = String(v.warn).trim();
        ex.warnHtml = rich(v.warn);
      }
    }
  }

  // 含公式时索引已排版的可见文字，避免把 TeX 命令和分隔符写进离线搜索数据。
  const searchable = (raw, html) => raw.includes("$") || raw.includes("⟦D:")
    ? html.replace(/<[^>]+>/g, "").replace(/\u200b/g, "")
    : plain ? plain(raw) : raw;
  for (const item of ordered) {
    const def = searchable(item.defRaw, item.defHtml);
    const warn = searchable(item.warnRaw, item.warnHtml);
    item.zhPlain = searchable(item.zhRaw, item.zhHtml);
    item.keywords = [...item.aka, def, warn].filter(Boolean).join(" ");
    item.searchBlob = [
      item.en,
      ...item.aka,
      item.zhPlain,
      def,
      warn,
      ...item.appearances.map((a) => `${a.secId} ${a.chId}`),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }

  return ordered;
}
