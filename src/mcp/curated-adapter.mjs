/**
 * Learn with AI · 本地私有课程只读适配器（纯内存合成，绝不向仓库 courses/ 写入私有文件）
 *
 * 三层解耦渲染架构：
 *   1. 优先读取 <hubDir>/curated-course/lessons/<concept_id>.json 精写开放叙事学案，
 *      完整保留 layout: "open" 与现代交互组件（narrative / glosses / curiosities / diagram /
 *      codeDissect / table / drill / recap 等），自动补齐构建上下文、节内 2D 概念星图
 *      blockGroups / blockFingerprint 与稳定内容寻址 FSRS 记忆键。
 *   2. 尚未精写的概念以极简 layout: "open" 开放叙事草稿呈现原始素材与跨项目案例记录，
 *      彻底清除旧版 tip / why / steps / recap 厚框卡片与写死类比套话。
 */
import { resolveTermAnchor } from "../core/vocab-utils.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { blockFingerprint, validateGraph } from "../verify-graph.mjs";
import { DOMAIN_META, VALID_DOMAINS, hubPaths, slugifyConceptId, todayStr } from "./hub-core.mjs";

const BANNED_WORD_REPLACEMENTS = [
  [/锁死/g, "固定"],
  [/铁律/g, "原则"],
  [/秒杀/g, "速判"],
  [/神技/g, "技巧"],
  [/核武器/g, "核心手段"],
  [/毒瘤/g, "隐患"],
  [/封神/g, "成熟"],
  [/一表通杀/g, "速查对照"],
  [/压轴/g, "综合"],
  [/诊疗室/g, "诊断页"],
  [/工作台/g, "操作台"],
  [/试演/g, "演练"],
  [/深挖/g, "展开"],
  [/基线/g, "基准"],
  [/三层抽屉/g, "三层结构"],
  [/赋能/g, "辅助"],
  [/抓手/g, "切入点"],
];

const BANNED_CRAM_WORDS = ["锁死", "铁律", "秒杀", "神技", "核武器", "毒瘤", "封神", "一表通杀", "压轴"];
const BANNED_HOLLOW_NAMES = ["诊疗室", "工作台", "试演", "深挖", "基线", "三层抽屉"];
const LEAKED_PRESET_SLUG_RE =
  /\b(?:bio-(?:membrane|punnett|dogma|operon|plate|cell-cutaway)|prob-(?:bayes|binom|normal))\b/;

const LEGACY_THICK_BLOCK_TYPES = new Set(["tip", "why", "steps", "pit", "pitlist", "goals"]);
const MODERN_OPEN_BLOCK_TYPES = new Set([
  "narrative",
  "diagram",
  "codeDissect",
  "table",
  "drill",
  "recap",
  "code",
  "trace",
  "formula",
  "premiseTest",
  "proofSteps",
  "redPen",
  "labControl",
  "bioVisual",
  "bioOutput",
  "glossary",
]);

const STAGE_LABELS = {
  unseen: "未接触",
  introduced: "初次接触",
  reinforced: "单项目复现",
  applied: "跨项目复用",
  mastered: "已掌握",
};

const KIND_DEFAULT_TITLES = {
  concept: "核心叙事与机制",
  visual: "结构关系图解",
  code: "代码拆解与推演",
  interaction: "互动检验与辨析",
  lab: "实验对照与排查",
  practice: "工程判断自测",
  review: "要点复核与总结",
};

const DRAFT_NOTICE = "原始素材草稿，等待策展精写";

function isNonEmptyStr(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function visualLen(s) {
  return [...String(s || "")].reduce(
    (acc, ch) => acc + (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1.8 : 1),
    0
  );
}

function sanitizeProse(raw) {
  let s = String(raw ?? "");
  // 移除彩色 Emoji（遵守 verify.py 第十项）
  s = s.replace(/[\u{1F300}-\u{1FAFF}]/gu, "");
  // 防止裸 $ 被 KaTeX 误解析或泄漏到正文
  s = s.replace(/\$/g, "＄");
  // 防止纯文本里出现裸 LaTeX 命令样式的反斜杠
  s = s.replace(/\\([a-zA-Z]{2,})/g, "/$1");
  // 清理零散未配对的反引号或星号，避免触发 verify.py Markdown 泄漏检查与 render-math 单星号拦截
  s = s.replace(/`+/g, "");
  s = s.replace(/\*\*/g, "");
  s = s.replace(/\*/g, "");
  return s.replace(/\s+/g, " ").trim();
}

function sanitizeStrictText(raw) {
  let s = sanitizeProse(raw);
  for (const [re, rep] of BANNED_WORD_REPLACEMENTS) {
    s = s.replace(re, rep);
  }
  return s;
}

function endSentence(raw) {
  const s = sanitizeStrictText(raw);
  if (!s) return "";
  return /[。！？.!?；;]$/.test(s) ? s : s + "。";
}

function splitBilingualName(rawName, cid) {
  const clean = sanitizeStrictText(rawName || cid);
  const m = clean.match(/^(.+?)[（(]([A-Za-z0-9][A-Za-z0-9\s/_&-]*)[)）]$/);
  if (m) {
    return { zh: m[1].trim(), en: m[2].trim() };
  }
  return { zh: clean, en: cid.replace(/-/g, " ") };
}

function clampTitle(text, maxChars = 20) {
  const chars = [...String(text || "").trim()];
  if (chars.length <= maxChars) return chars.join("");
  return chars.slice(0, maxChars - 1).join("") + "…";
}

function makeShortTitle(fullTitle, fallback) {
  const base = String(fullTitle || fallback || "").trim();
  const lead = base.split(/[：:]/)[0].trim() || base;
  return clampTitle(lead, 20);
}

function parseConceptMarkdown(mdText) {
  const intuition = [];
  const cases = [];
  const lines = String(mdText || "").split(/\r?\n/);
  let section = "";
  let curCase = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^##\s+核心工程直觉/.test(line)) {
      section = "intuition";
      continue;
    }
    if (/^##\s+跨项目真实案例演进/.test(line)) {
      section = "cases";
      continue;
    }
    if (/^###\s+案例/.test(line)) {
      section = "cases";
      const meta = line.replace(/^###\s+案例[（(]?/, "").replace(/[)）]\s*$/, "");
      const parts = meta
        .split(/\s*[·|]\s*/)
        .map((x) => sanitizeProse(x))
        .filter(Boolean);
      curCase = {
        project: parts[0] || "本地项目",
        date: parts[1] || "",
        noteId: parts[2] || "",
        scene: "",
        detail: "",
        point: "",
      };
      cases.push(curCase);
      continue;
    }
    if (!line || line.startsWith("#")) continue;
    if (section === "intuition") {
      intuition.push(sanitizeProse(line));
    } else if (section === "cases" && curCase) {
      if (line.startsWith("- 场景：")) curCase.scene = sanitizeProse(line.slice(5));
      else if (line.startsWith("- 经过：")) curCase.detail = sanitizeProse(line.slice(5));
      else if (line.startsWith("- 要点：")) curCase.point = sanitizeProse(line.slice(5));
      else curCase.detail = [curCase.detail, sanitizeProse(line.replace(/^-\s*/, ""))].filter(Boolean).join(" ");
    }
  }

  return {
    intuition: intuition.join(" "),
    cases,
  };
}

function sortOrderKey(concept) {
  const firstNote = Array.isArray(concept.note_ids) && concept.note_ids[0] ? String(concept.note_ids[0]) : "";
  const tsMatch = firstNote.match(/NOTE-(\d{14})/);
  return `${tsMatch ? tsMatch[1] : "99999999999999"}:${concept.id}`;
}

function makeNodeId(cid) {
  const slug = slugifyConceptId(cid);
  return /^[a-z0-9]/.test(slug) ? slug : `c-${slug}`;
}

export function countLessonDrills(blocks) {
  if (!Array.isArray(blocks)) return 0;
  return blocks.reduce((sum, b) => {
    if (b && b.type === "drill" && Array.isArray(b.items)) {
      return sum + b.items.length;
    }
    return sum;
  }, 0);
}

function inferBlockKind(block) {
  const t = block?.type;
  if (t === "drill") return "practice";
  if (t === "recap" || t === "glossary" || t === "bioOutput") return "review";
  if (t === "diagram" || t === "bioVisual") return "visual";
  if (t === "code" || t === "codeDissect" || t === "trace") return "code";
  if (t === "labControl") return "lab";
  if (t === "premiseTest" || t === "proofSteps" || t === "redPen") return "interaction";
  return "concept";
}

function parseNumberedLabel(label) {
  const raw = String(label || "").trim();
  if (!raw) return null;
  const m = raw.match(/^(?:第\s*)?(\d+)([A-Za-z])?(?:\s*[·:：\-—.\s]\s*(.*))?$/);
  if (!m) return null;
  return {
    num: String(Number(m[1])).padStart(2, "0"),
    suffix: (m[2] || "").toUpperCase(),
    tail: (m[3] || "").trim(),
  };
}

/**
 * 按章节序号前缀（如 01/01B、02/02B）或连续语义类型自动切分节内 2D 概念星图块组，
 * 同步计算与 src/verify-graph.mjs 完全一致的 blockFingerprint。
 */
export function buildBlockGroups(blocks) {
  if (!Array.isArray(blocks) || !blocks.length) return [];
  const groups = [];
  const usedIds = new Set();
  const kindCounts = Object.create(null);

  const uniqueId = (base) => {
    const clean = String(base || "blk").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "blk";
    let candidate = /^[a-zA-Z0-9]/.test(clean) ? clean : `g-${clean}`;
    if (!usedIds.has(candidate)) {
      usedIds.add(candidate);
      return candidate;
    }
    let k = 2;
    while (usedIds.has(`${candidate}-${k}`)) k++;
    candidate = `${candidate}-${k}`;
    usedIds.add(candidate);
    return candidate;
  };

  blocks.forEach((block, idx) => {
    const kind = inferBlockKind(block);
    const parsed = parseNumberedLabel(block?.label);
    const fp = blockFingerprint(block);
    const prev = groups.at(-1);

    if (parsed) {
      if (prev && prev._numKey === parsed.num) {
        prev.blockIndices.push(idx);
        prev.fingerprints.push(fp);
        return;
      }
      const rawTitle = parsed.tail || block?.title || block?.docTitle || KIND_DEFAULT_TITLES[kind] || "核心内容";
      groups.push({
        id: uniqueId(`sec-${parsed.num}`),
        title: clampTitle(sanitizeStrictText(rawTitle) || KIND_DEFAULT_TITLES[kind], 18),
        kind,
        blockIndices: [idx],
        fingerprints: [fp],
        _numKey: parsed.num,
      });
      return;
    }

    if (prev && !prev._numKey && prev.kind === kind) {
      prev.blockIndices.push(idx);
      prev.fingerprints.push(fp);
      return;
    }

    kindCounts[kind] = (kindCounts[kind] || 0) + 1;
    const rawTitle = block?.label || block?.title || block?.docTitle || KIND_DEFAULT_TITLES[kind] || "核心内容";
    groups.push({
      id: uniqueId(`${kind}-${kindCounts[kind]}`),
      title: clampTitle(sanitizeStrictText(rawTitle) || KIND_DEFAULT_TITLES[kind], 18),
      kind,
      blockIndices: [idx],
      fingerprints: [fp],
      _numKey: null,
    });
  });

  return groups.map(({ _numKey, ...g }) => g);
}

function normalizeLessonMemory(rawMemory, cid, blocks, fallback) {
  const prefix = `concept-${cid}-`;
  const maxIdx = Math.max(0, (Array.isArray(blocks) ? blocks.length : 1) - 1);
  const usedKeys = new Set();
  const normalized = [];

  if (Array.isArray(rawMemory)) {
    for (const mc of rawMemory) {
      if (!mc || typeof mc !== "object" || !isNonEmptyStr(mc.prompt)) continue;
      let key = isNonEmptyStr(mc.key) ? mc.key.trim() : "";
      if (!key || !key.startsWith(prefix) || key.includes("::mem-") || !/^concept-[a-z0-9-]+$/.test(key)) {
        let rawSuffix = "";
        if (key) {
          const stripped = key.startsWith("concept-") ? key.slice("concept-".length) : key;
          rawSuffix = stripped.startsWith(`${cid}-`) ? stripped.slice(cid.length + 1) : stripped;
        } else if (isNonEmptyStr(mc.id)) {
          rawSuffix = mc.id;
        } else {
          rawSuffix = slugifyConceptId(mc.prompt);
        }
        const cleanSuffix = slugifyConceptId(rawSuffix || "core");
        key = `${prefix}${cleanSuffix}`;
      }
      if (usedKeys.has(key)) {
        const h = crypto.createHash("sha256").update(mc.prompt, "utf8").digest("hex").slice(0, 6);
        key = `${key}-${h}`;
      }
      usedKeys.add(key);

      const rawIdx = mc.blockIndex;
      const clampedIdx = Number.isInteger(rawIdx) ? Math.max(0, Math.min(maxIdx, rawIdx)) : 0;
      const item = {
        key,
        tag: isNonEmptyStr(mc.tag) ? mc.tag.trim() : "核心概念",
        prompt: mc.prompt.trim(),
        answer: isNonEmptyStr(mc.answer) ? mc.answer.trim() : fallback.answer,
        blockIndex: clampedIdx,
      };
      if (isNonEmptyStr(mc.warn)) item.warn = mc.warn.trim();
      if (isNonEmptyStr(mc.latex)) item.latex = mc.latex.trim();
      normalized.push(item);
    }
  }

  if (!normalized.length) {
    normalized.push({
      key: `${prefix}core`,
      tag: fallback.tag || "核心概念",
      prompt: fallback.prompt,
      answer: fallback.answer,
      warn: fallback.warn,
      blockIndex: 0,
    });
  }

  return normalized;
}

function readAuthoredLesson(lessonPath) {
  if (!fs.existsSync(lessonPath) || !fs.statSync(lessonPath).isFile()) {
    return null;
  }
  const raw = JSON.parse(fs.readFileSync(lessonPath, "utf8").replace(/^\uFEFF/, ""));
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.blocks) || raw.blocks.length === 0) {
    throw new Error(`精写学案 JSON 结构无效（缺少非空 blocks[]）: ${lessonPath}`);
  }
  return raw;
}

function buildDraftOpenNarrative({
  cid,
  chId,
  secId,
  cleanTitle,
  titleEn,
  intuition,
  parsed,
  stageLabel,
  exposures,
  contextsText,
  prereq,
}) {
  const caseParagraphs = parsed.cases.length
    ? parsed.cases.map((cs, idx) => {
        const labelParts = [cs.project, cs.date].filter(Boolean).join("，");
        const descParts = [
          cs.scene ? `场景：${endSentence(cs.scene)}` : "",
          cs.detail ? `经过：${endSentence(cs.detail)}` : "",
          cs.point ? `要点：${endSentence(cs.point)}` : "",
        ]
          .filter(Boolean)
          .join(" ");
        return {
          text: `案例 ${idx + 1}（${labelParts || contextsText}）：${descParts || endSentence(intuition)}`,
          glosses: [],
        };
      })
    : [
        {
          text: `案例记录（${contextsText}）：我在真实实践里记录了这个概念：${endSentence(intuition)}`,
          glosses: [],
        },
      ];

  const blocks = [
    {
      type: "narrative",
      label: `01 ${DRAFT_NOTICE}`,
      title: "核心素材要点",
      paragraphs: [
        {
          text: `本节目前为${DRAFT_NOTICE}。原始素材整理自 ${contextsText}（当前阶段：${stageLabel}，累计记录 ${exposures} 次）。`,
          glosses: [],
        },
        {
          text: endSentence(intuition),
          glosses: [],
        },
      ],
    },
    {
      type: "narrative",
      label: "02 跨项目案例记录",
      title: "真实项目里的原始记录",
      paragraphs: caseParagraphs,
    },
  ];

  const dek = `${DRAFT_NOTICE}。${endSentence(intuition)}`;
  const minutes = Math.min(20, 6 + caseParagraphs.length * 3);

  const memory = [
    {
      key: `concept-${cid}-core`,
      tag: "原始素材草稿",
      prompt: `在真实工程场景中，「${cleanTitle}」要解决什么核心问题？`,
      answer: endSentence(intuition),
      warn: `${DRAFT_NOTICE}。已在 ${contextsText} 记录 ${exposures} 次（${stageLabel}）。`,
      blockIndex: 0,
    },
  ];

  const content = {
    course: "learn-with-ai",
    chapter: chId,
    section: secId,
    meta: {
      course: "learn-with-ai",
      chapter: chId,
      section: secId,
      layout: "open",
      title: cleanTitle,
      titleEn,
      dek,
      minutes,
      drills: 0,
      prereq,
    },
    blocks,
    memory,
  };

  return content;
}

/**
 * 校验单节开放叙事学案（复用 src/verify-schema.mjs 同等口径 + M19 开放叙事与 FSRS 稳定键硬标准）。
 * 返回错误消息字符串数组（空数组表示完全通过）。
 */
export function validateOpenNarrativeLesson(relPath, content, conceptId, { lessonStatus = "authored" } = {}) {
  const errors = [];
  const fail = (msg) => errors.push(`[${relPath}] ${msg}`);

  if (!content || typeof content !== "object") {
    fail("根节点必须是 JSON 对象");
    return errors;
  }

  const m = content.meta;
  if (!m || typeof m !== "object") {
    fail("缺少 meta 对象");
    return errors;
  }
  if (m.layout !== "open") {
    fail(`meta.layout 必须为 "open"（当前为 ${JSON.stringify(m.layout)}）`);
  }
  if (m.course !== "learn-with-ai") {
    fail(`meta.course 必须为 "learn-with-ai"（当前为 ${JSON.stringify(m.course)}）`);
  }
  if (!isNonEmptyStr(m.chapter) || !isNonEmptyStr(m.section)) {
    fail("meta.chapter 与 meta.section 必须为非空字符串");
  }
  if (!isNonEmptyStr(m.title)) {
    fail("缺少必填字段 meta.title");
  }
  if (typeof m.minutes !== "number" || !Number.isFinite(m.minutes) || m.minutes <= 0 || m.minutes > 40) {
    fail(`开放叙事学案 meta.minutes 须在 1..40 范围内（当前 ${m.minutes}）`);
  }

  if (!Array.isArray(content.blocks) || content.blocks.length === 0) {
    fail("blocks 必须是非空数组");
    return errors;
  }

  const rawText = JSON.stringify({ meta: m, blocks: content.blocks });
  for (const w of BANNED_CRAM_WORDS) {
    if (rawText.includes(w)) fail(`违反写作宪法：包含禁用教辅腔词汇「${w}」`);
  }
  for (const w of BANNED_HOLLOW_NAMES) {
    if (rawText.includes(w)) fail(`违反命名规范：包含禁用空泛花哨词「${w}」`);
  }
  const visibleCopy = JSON.stringify({
    meta: m,
    blocks: content.blocks.map((bk) => {
      const { preset: _p, image: _im, ...rest } = bk || {};
      return rest;
    }),
  });
  const slugHit = visibleCopy.match(LEAKED_PRESET_SLUG_RE);
  if (slugHit) {
    fail(`违反读者体验规范：学生可见文案中泄露内部组件 ID「${slugHit[0]}」`);
  }

  const expectedDrills = countLessonDrills(content.blocks);
  if (m.drills !== expectedDrills) {
    fail(`meta.drills (${m.drills}) 与 blocks 中 drill 题项总数 (${expectedDrills}) 不一致`);
  }

  if (lessonStatus === "draft_material") {
    const nonNarrative = content.blocks.filter((b) => b?.type !== "narrative").map((b) => b?.type);
    if (nonNarrative.length) {
      fail(`未精写草稿概念仅允许使用极简 narrative 块，检测到额外块型: ${nonNarrative.join(", ")}`);
    }
    const draftCopy = `${m.dek || ""}\n${content.blocks.map((b) => `${b.label || ""} ${b.title || ""}`).join("\n")}`;
    if (!draftCopy.includes(DRAFT_NOTICE)) {
      fail(`未精写草稿概念必须清晰标明「${DRAFT_NOTICE}」`);
    }
  }

  if (content.authority !== undefined) {
    const a = content.authority;
    if (!["classic", "community", "emerging", "local"].includes(a?.tier) ||
        ![a.tierLabel, a.origin, a.shelfLife, a.externalUse].every(isNonEmptyStr) ||
        !Array.isArray(a.standardTerms) || !a.standardTerms.length || !a.standardTerms.every(isNonEmptyStr)) {
      fail("authority 缺少有效等级、出处、检索词、保质期或对外使用提示");
    }
  }
  if (content.lessonEdges !== undefined) {
    const ids = new Set(buildBlockGroups(content.blocks).map(group => group.id));
    if (!Array.isArray(content.lessonEdges)) fail("lessonEdges 必须为数组");
    else content.lessonEdges.forEach((edge, i) => {
      if (!ids.has(edge?.from) || !ids.has(edge?.to) || edge.from === edge.to || !isNonEmptyStr(edge.label)) {
        fail(`lessonEdges[${i}] 需要有效且不同的块组 ID 和过渡说明`);
      }
    });
  }
  const lessonGlossKeys = new Set();

  content.blocks.forEach((b, idx) => {
    const tag = `blocks[${idx}]`;
    if (!b || typeof b !== "object" || !isNonEmptyStr(b.type)) {
      fail(`${tag} 缺少有效 type`);
      return;
    }
    if (LEGACY_THICK_BLOCK_TYPES.has(b.type)) {
      fail(`${tag} 禁止使用古早厚框块类型 "${b.type}"`);
      return;
    }
    if (!MODERN_OPEN_BLOCK_TYPES.has(b.type)) {
      fail(`${tag} 未知或非现代开放叙事块类型 "${b.type}"`);
      return;
    }

    switch (b.type) {
      case "narrative": {
        if (!Array.isArray(b.paragraphs) || b.paragraphs.length === 0) {
          fail(`${tag} (narrative) 缺少非空 paragraphs[]`);
          break;
        }
        b.paragraphs.forEach((p, pi) => {
          if (!p || !isNonEmptyStr(p.text)) {
            fail(`${tag}.paragraphs[${pi}] 缺少 text`);
            return;
          }
          const glosses = Array.isArray(p.glosses) ? p.glosses : [];
          if (glosses.length > 2) {
            fail(`${tag}.paragraphs[${pi}] 行内夹注超过 2 处（当前 ${glosses.length} 处）`);
          }
          const codeSpans = p.text.match(/`[^`\n]+`/g) || [];
          if (codeSpans.some((cs) => /\{\{\w+\}\}/.test(cs))) {
            fail(`${tag}.paragraphs[${pi}] 行内词块 {{key}} 禁止嵌套在反引号代码内`);
          }
          const definedKeys = new Set();
          glosses.forEach((g, gi) => {
            if (!g || !isNonEmptyStr(g.key) || !isNonEmptyStr(g.label) || !isNonEmptyStr(g.body)) {
              fail(`${tag}.paragraphs[${pi}].glosses[${gi}] 缺少 key/label/body`);
              return;
            }
            if (g.scope !== undefined && g.scope !== "exam" && g.scope !== "extra") {
              fail(`${tag}.paragraphs[${pi}].glosses[${gi}] scope 仅允许 "exam" 或 "extra"`);
            }
            if (lessonGlossKeys.has(g.key)) {
              fail(`${tag}.paragraphs[${pi}].glosses[${gi}] 重复 gloss key "${g.key}"（会引起复盘卡键冲突）`);
            }
            lessonGlossKeys.add(g.key);
            definedKeys.add(g.key);
          });
          const usedKeys = new Set([...String(p.text).matchAll(/\{\{(\w+)\}\}/g)].map((mt) => mt[1]));
          for (const uk of usedKeys) {
            if (!definedKeys.has(uk)) {
              fail(`${tag}.paragraphs[${pi}] 引用了未在本段定义的 {{${uk}}}`);
            }
          }
          for (const dk of definedKeys) {
            if (!usedKeys.has(dk)) {
              fail(`${tag}.paragraphs[${pi}] 定义了未在本段引用的 gloss "${dk}"`);
            }
          }
        });
        if (Array.isArray(b.curiosities)) {
          b.curiosities.forEach((c, ci) => {
            if (!c || !isNonEmptyStr(c.q) || !isNonEmptyStr(c.a)) {
              fail(`${tag}.curiosities[${ci}] 缺少 q 或 a`);
            }
          });
        }
        break;
      }
      case "diagram": {
        if (!Array.isArray(b.nodes) || b.nodes.length === 0) {
          fail(`${tag} (diagram) 缺少非空 nodes[]`);
          break;
        }
        const nodeIds = new Set();
        b.nodes.forEach((n, ni) => {
          if (!n || !isNonEmptyStr(n.id) || !isNonEmptyStr(n.title)) {
            fail(`${tag}.nodes[${ni}] 缺少 id/title`);
            return;
          }
          if (nodeIds.has(n.id)) fail(`${tag}.nodes 重复 id "${n.id}"`);
          nodeIds.add(n.id);
          if (typeof n.col !== "number" || typeof n.row !== "number") {
            fail(`${tag}.nodes[${ni}] 缺少数值坐标 col/row`);
          }
          if (visualLen(n.title) > 38) {
            fail(`${tag}.nodes[${ni}] title 过长（"${n.title}"）`);
          }
          if (n.sub && visualLen(n.sub) > 52) {
            fail(`${tag}.nodes[${ni}] sub 过长（"${n.sub}"）`);
          }
        });
        (b.edges || []).forEach((ed, ei) => {
          if (!ed || !nodeIds.has(ed.from) || !nodeIds.has(ed.to)) {
            fail(`${tag}.edges[${ei}] 引用了不存在的节点 (${ed?.from} -> ${ed?.to})`);
          }
        });
        const minCol = Math.min(...b.nodes.map((n) => Number(n.col || 0)));
        const minRow = Math.min(...b.nodes.map((n) => Number(n.row || 0)));
        if (minCol > 0 || minRow > 0) {
          fail(`${tag} (diagram) 坐标应从 0 开始（当前最小 col=${minCol}, row=${minRow}）`);
        }
        break;
      }
      case "bioOutput": {
        for (const [field, min] of [["vocab", 3], ["chunks", 2], ["sentences", 0]]) {
          const items = b[field];
          if (field === "sentences" && items === undefined) continue;
          if (!Array.isArray(items) || items.length < min || (field === "sentences" && items.length > 4)) {
            fail(`${tag}.${field} 需要${min ? "至少 " + min : "0 至 4"} 项`);
            continue;
          }
          items.forEach((item, i) => {
            const at = `${tag}.${field}[${i}]`;
            if (!isNonEmptyStr(item?.en) || !isNonEmptyStr(item?.zh)) fail(at + " 缺少 en/zh");
            if (field !== "vocab") return;
            const anchor = isNonEmptyStr(item?.ref) && resolveTermAnchor(item, content.blocks);
            if (!anchor?.hash) fail(at + ".ref " + (anchor?.refError || "未命中本节正文"));
          });
        }
        break;
      }
      case "table": {
        if (b.collapsible && b.initialRows !== undefined && (!Number.isInteger(b.initialRows) || b.initialRows < 1)) {
          fail(tag + ".initialRows 必须是正整数");
        }
        if (!Array.isArray(b.head) || b.head.length === 0 || !Array.isArray(b.rows) || b.rows.length === 0) {
          fail(`${tag} (table) 缺少非空 head[] 或 rows[][]`);
        } else {
          b.rows.forEach((r, ri) => {
            if (!Array.isArray(r) || r.length !== b.head.length) {
              fail(`${tag}.rows[${ri}] 列数与 head(${b.head.length}) 不一致`);
            }
          });
        }
        break;
      }
      case "drill": {
        if (!Array.isArray(b.items) || b.items.length === 0) {
          fail(`${tag} (drill) 缺少非空 items[]`);
        } else {
          b.items.forEach((it, ii) => {
            if (!it || !isNonEmptyStr(it.q) || !isNonEmptyStr(it.a)) {
              fail(`${tag}.items[${ii}] 缺少 q/a`);
            }
          });
        }
        break;
      }
      case "recap": {
        if (!Array.isArray(b.items) || b.items.length === 0 || !b.items.every(isNonEmptyStr)) {
          fail(`${tag} (recap) 缺少非空字符串数组 items[]`);
        }
        break;
      }
      case "codeDissect": {
        if (!Array.isArray(b.lines) || b.lines.length === 0 || !Array.isArray(b.tokens) || b.tokens.length === 0) {
          fail(`${tag} (codeDissect) 缺少非空 lines[] 或 tokens[]`);
        } else {
          b.tokens.forEach((t, ti) => {
            if (!t || !isNonEmptyStr(t.id) || !isNonEmptyStr(t.code) || !isNonEmptyStr(t.short) || !isNonEmptyStr(t.why)) {
              fail(`${tag}.tokens[${ti}] 缺少 id/code/short/why`);
            }
          });
        }
        break;
      }
      case "code": {
        if (!isNonEmptyStr(b.code)) fail(`${tag} (code) 缺少 code`);
        break;
      }
      case "trace": {
        if (!isNonEmptyStr(b.code) || !Array.isArray(b.steps) || b.steps.length === 0) {
          fail(`${tag} (trace) 缺少 code 或 steps[]`);
        }
        break;
      }
      case "glossary": {
        if (!Array.isArray(b.items) || b.items.length === 0) {
          fail(`${tag} (glossary) 缺少非空 items[]`);
        }
        break;
      }
      case "formula": {
        if (!isNonEmptyStr(b.title) || (!isNonEmptyStr(b.latex) && !isNonEmptyStr(b.text))) {
          fail(`${tag} (formula) 缺少 title 或 latex/text`);
        }
        break;
      }
      case "premiseTest": {
        if ((!Array.isArray(b.axioms) || !b.axioms.length) && (!Array.isArray(b.trials) || !b.trials.length)) {
          fail(`${tag} (premiseTest) 至少需包含 axioms[] 或 trials[]`);
        }
        break;
      }
      case "proofSteps": {
        if (!Array.isArray(b.steps) || !b.steps.length) {
          fail(`${tag} (proofSteps) 缺少非空 steps[]`);
        }
        break;
      }
      case "redPen": {
        if (!Array.isArray(b.lines) || !b.lines.some((l) => l && l.bug)) {
          fail(`${tag} (redPen) 缺少包含 bug 的 lines[]`);
        }
        break;
      }
      case "labControl": {
        if (!Array.isArray(b.groups) || b.groups.length < 2) {
          fail(`${tag} (labControl) 至少需包含 2 个 groups[]`);
        }
        break;
      }
      case "bioVisual": {
        if (!isNonEmptyStr(b.preset)) fail(`${tag} (bioVisual) 缺少 preset`);
        break;
      }
    }
  });

  if (!Array.isArray(content.memory) || content.memory.length === 0) {
    fail("memory[] 必须至少包含 1 张稳定内容寻址记忆卡");
  } else {
    const keyPrefix = conceptId ? `concept-${conceptId}-` : "concept-";
    const seenKeys = new Set();
    content.memory.forEach((mc, mi) => {
      if (!mc || typeof mc !== "object") {
        fail(`memory[${mi}] 必须是对象`);
        return;
      }
      if (!isNonEmptyStr(mc.key)) {
        fail(`memory[${mi}] 缺少稳定键 key`);
      } else {
        if (!mc.key.startsWith(keyPrefix) || mc.key.includes("::mem-") || !/^concept-[a-z0-9-]+$/.test(mc.key)) {
          fail(`memory[${mi}].key ("${mc.key}") 必须以 "${keyPrefix}" 开头且禁止顺序 ::mem- 键`);
        }
        if (seenKeys.has(mc.key)) {
          fail(`memory[${mi}].key ("${mc.key}") 重复`);
        }
        seenKeys.add(mc.key);
      }
      if (!isNonEmptyStr(mc.prompt) || !isNonEmptyStr(mc.answer)) {
        fail(`memory[${mi}] 缺少 prompt 或 answer`);
      }
      if (!Number.isInteger(mc.blockIndex) || mc.blockIndex < 0 || mc.blockIndex >= content.blocks.length) {
        fail(`memory[${mi}].blockIndex (${mc.blockIndex}) 越界 0..${content.blocks.length - 1}`);
      }
    });
  }

  return errors;
}

/**
 * 对 loadPrivateCourseFromHub() 返回的完整内存课程包执行开放叙事 Schema + 知识图谱双门禁校验。
 */
export function validatePrivateCoursePackage(pkg) {
  const errors = [];
  if (!pkg || !pkg.course || !pkg.graph || !(pkg.contentsMap instanceof Map)) {
    return {
      ok: false,
      authoredCount: 0,
      draftCount: 0,
      totalLessons: 0,
      errors: ["私有课程包结构缺失（需要 course / graph / contentsMap）"],
    };
  }

  const shortContents = new Map();
  let authoredCount = 0;
  let draftCount = 0;

  for (const ch of pkg.course.chapters || []) {
    for (const sec of ch.sections || []) {
      const lessonId = `${pkg.course.id}/${ch.id}/${sec.id}`;
      const content = pkg.contentsMap.get(lessonId);
      if (!content) {
        errors.push(`[${lessonId}] 缺少内存学案 content`);
        continue;
      }
      shortContents.set(`${ch.id}/${sec.id}`, content);
      if (sec.lessonStatus === "authored") authoredCount++;
      else draftCount++;

      const lessonErrors = validateOpenNarrativeLesson(
        `${lessonId} (${sec.conceptId || sec.id})`,
        content,
        sec.conceptId || "",
        { lessonStatus: sec.lessonStatus || "draft_material" }
      );
      errors.push(...lessonErrors);
    }
  }

  const graphErrors = validateGraph(
    pkg.graph,
    { course: pkg.course, contents: shortContents, exams: new Map() },
    `${pkg.course.id}/graph.json`
  );
  errors.push(...graphErrors);

  return {
    ok: errors.length === 0,
    authoredCount,
    draftCount,
    totalLessons: authoredCount + draftCount,
    errors,
  };
}

/**
 * 只读读取本地黑板并合成完整内存课程包。
 * 若目录或账本不存在，或概念列表为空，则返回 null。
 */
export function loadPrivateCourseFromHub(hubRoot) {
  const paths = hubPaths(hubRoot);
  if (!fs.existsSync(paths.ledgerPath)) {
    return null;
  }

  const ledger = JSON.parse(fs.readFileSync(paths.ledgerPath, "utf8").replace(/^\uFEFF/, ""));
  const conceptsObj = ledger.concepts && typeof ledger.concepts === "object" ? ledger.concepts : {};
  const entries = Object.entries(conceptsObj);
  if (!entries.length) {
    return null;
  }

  const map = fs.existsSync(paths.courseMapPath)
    ? JSON.parse(fs.readFileSync(paths.courseMapPath, "utf8").replace(/^\uFEFF/, ""))
    : null;
  if (map && (!Array.isArray(map.stages) || map.stages.length !== 6 || !map.conceptStages || !Array.isArray(map.edges))) {
    throw new Error("course-map.json 需要六个 stages、conceptStages 和 edges[]");
  }
  const stages = map ? [...map.stages].sort((a, b) => a.order - b.order)
    : VALID_DOMAINS.map((id, i) => ({ ...DOMAIN_META[id], id, chapterId: `ch${i + 1}` }));
  const specific = new Set(map?.projectSpecificNotes?.map(note => note.conceptId));
  const buckets = new Map(stages.map(stage => [stage.id, []]));
  const lessonIds = new Map();
  for (const [cid, rec] of entries) {
    const dom = VALID_DOMAINS.includes(rec.domain) ? rec.domain : "ai-engineering";
    const id = rec.id || cid;
    if (specific.has(id)) continue;
    const bucket = buckets.get(map ? map.conceptStages[id] : dom);
    if (bucket) bucket.push({ ...rec, id, domain: dom });
  }
  if (![...buckets.values()].some(list => list.length)) return null;
  const sequence = new Map(Object.keys(map?.conceptStages || {}).map((id, i) => [id, i]));
  const compare = map
    ? (a, b) => sequence.get(a.id) - sequence.get(b.id)
    : (a, b) => sortOrderKey(a).localeCompare(sortOrderKey(b));
  // 未收录的概念仍留在账本中，等待策展归类。
  for (const list of buckets.values()) {
    list.sort(compare);
  }

  const chapters = [];
  const groups = [];
  const nodes = [];
  const edges = [];
  const contentsMap = new Map();
  const chapterFirstNodes = [];
  let groupOrder = 0;

  stages.forEach((meta, domIdx) => {
    const list = buckets.get(meta.id);
    if (!map && !list.length) return;
    const chId = meta.chapterId;
    const gId = map ? meta.id : `g-${chId}`;
    const sections = [];
    let prevNodeId = null;

    groups.push({
      id: gId,
      chapterId: chId,
      title: map ? (meta.shortTitle || meta.title).replace(/^\d+[.、]\s*/, "") : meta.shortTitle,
      subtitle: meta.subtitle,
      order: groupOrder++,
      tone: meta.tone,
    });

    list.forEach((rec, j) => {
      const cid = rec.id;
      const secId = `${domIdx + 1}.${j + 1}`;
      const lessonId = `learn-with-ai/${chId}/${secId}`;
      const { zh: cleanTitle, en: fallbackTitleEn } = splitBilingualName(rec.name, cid);
      const stageLabel = STAGE_LABELS[rec.stage] || "学习中";
      const exposures = Number(rec.exposures || 1);
      const contexts = Array.isArray(rec.seen_contexts) && rec.seen_contexts.length ? rec.seen_contexts : ["本地项目"];
      const contextsText = contexts.map((x) => sanitizeProse(x)).join("、");
      const fallbackPrereq = !map && j > 0 ? `§${domIdx + 1}.${j} ${sections[j - 1].title}` : meta.shortTitle || meta.title;

      const mdPath = path.join(paths.conceptsDir, `${cid}.md`);
      const parsed = fs.existsSync(mdPath)
        ? parseConceptMarkdown(fs.readFileSync(mdPath, "utf8"))
        : { intuition: "", cases: [] };
      const intuition = sanitizeStrictText(parsed.intuition || rec.summary || cleanTitle);

      const lessonJsonPath = path.join(paths.lessonsDir, `${cid}.json`);
      const authored = readAuthoredLesson(lessonJsonPath);
      const isAuthored = Boolean(authored);

      let content;
      if (authored) {
        const rawMeta = authored.meta && typeof authored.meta === "object" ? authored.meta : {};
        const blocks = authored.blocks;
        const totalDrills = countLessonDrills(blocks);
        const metaTitle = isNonEmptyStr(rawMeta.title) ? rawMeta.title.trim() : cleanTitle;
        const metaTitleEn = isNonEmptyStr(rawMeta.titleEn) ? rawMeta.titleEn.trim() : fallbackTitleEn;
        const metaDek = isNonEmptyStr(rawMeta.dek) ? rawMeta.dek.trim() : endSentence(intuition);
        const metaMinutes =
          typeof rawMeta.minutes === "number" && Number.isFinite(rawMeta.minutes)
            ? rawMeta.minutes
            : Math.min(30, Math.max(10, blocks.length * 4));
        const metaPrereq = isNonEmptyStr(rawMeta.prereq) ? rawMeta.prereq.trim() : fallbackPrereq;

        const memory = normalizeLessonMemory(authored.memory, cid, blocks, {
          tag: "核心概念",
          prompt: `用自己的话说明「${metaTitle}」要解决的核心问题与边界。`,
          answer: metaDek,
          warn: `已在 ${contextsText} 实践（${stageLabel}，累计 ${exposures} 次）。复用前先核对当前项目的真实约束。`,
        });

        const { meta: _m, blocks: _b, memory: _mem, ...extraTopLevel } = authored;
        content = {
          ...extraTopLevel,
          course: "learn-with-ai",
          chapter: chId,
          section: secId,
          meta: {
            ...rawMeta,
            course: "learn-with-ai",
            chapter: chId,
            section: secId,
            layout: "open",
            title: metaTitle,
            titleEn: metaTitleEn,
            dek: metaDek,
            minutes: metaMinutes,
            drills: totalDrills,
            prereq: metaPrereq,
          },
          blocks,
          memory,
        };
      } else {
        content = buildDraftOpenNarrative({
          cid,
          chId,
          secId,
          cleanTitle,
          titleEn: fallbackTitleEn,
          intuition,
          parsed,
          stageLabel,
          exposures,
          contextsText,
          prereq: fallbackPrereq,
        });
      }

      const secTitle = content.meta.title;
      const secTitleEn = content.meta.titleEn || fallbackTitleEn;
      const secDek = content.meta.dek || endSentence(intuition);
      const secMinutes = content.meta.minutes;
      const secDrills = content.meta.drills;
      const blockGroups = buildBlockGroups(content.blocks);

      sections.push({
        id: secId,
        title: secTitle,
        titleEn: secTitleEn,
        dek: secDek,
        conceptId: cid,
        minutes: secMinutes,
        drills: secDrills,
        lessonStatus: isAuthored ? "authored" : "draft_material",
        status: "published",
        visibility: "local_private",
      });

      contentsMap.set(lessonId, content);

      nodes.push({
        id: lessonId,
        nodeId: makeNodeId(cid),
        secId,
        chapterId: chId,
        groupId: gId,
        kind: "lesson",
        shortTitle: makeShortTitle(secTitle, cleanTitle),
        subtitle: isAuthored ? `精写学案，${secMinutes} 分钟` : `素材草稿，${stageLabel}`,
        summary: secDek,
        tags: [rec.domain, rec.stage || "introduced", isAuthored ? "authored" : "draft-material"],
        blocks: blockGroups,
        evidence: { examRefs: [], requiredDrill: secDrills > 0 },
      });

      lessonIds.set(cid, lessonId);
      if (!map && j === 0) {
        chapterFirstNodes.push(lessonId);
      }
      if (!map && prevNodeId) {
        edges.push({
          id: `e-intra-${chId}-${j}`,
          from: prevNodeId,
          to: lessonId,
          type: "prereq",
          label: "同域递进",
          reason: "同一知识领域内按实践顺序展开",
        });
      }
      prevNodeId = lessonId;
    });

    chapters.push({
      id: chId,
      title: meta.title,
      titleEn: meta.subtitle,
      sections,
    });
  });

  // 显式图谱只连接两端均已收录的概念。旧版领域分组才生成顺序边。
  if (map) {
    for (const [i, edge] of map.edges.entries()) {
      const from = lessonIds.get(edge.from), to = lessonIds.get(edge.to);
      if (from && to) edges.push({
        id: `cause-${i + 1}`, from, to, type: edge.type, label: edge.label, reason: edge.reason || edge.label,
      });
    }
  }

  for (let i = 0; i < chapterFirstNodes.length - 1; i++) {
    edges.push({
      id: `e-domain-${i + 1}`,
      from: chapterFirstNodes[i],
      to: chapterFirstNodes[i + 1],
      type: "prereq",
      label: "跨域协同",
      reason: "工程能力从系统设计向协作编排、架构与交付自然衔接",
    });
  }

  const course = {
    id: "learn-with-ai",
    code: "AI 101",
    title: "Learn with AI",
    titleEn: "Learn with AI",
    visibility: "local_private",
    archetype: "cs",
    canvasMode: "algo",
    folder: {
      id: "private",
      name: "本地私有",
      en: "LOCAL PRIVATE",
      color: "#116253",
      nightColor: "#2C5E54",
      desc: "仅本地可见的个人工程复盘与 AI 实战课程",
      isPrivate: true,
    },
    color: "#116253",
    nightColor: "#2C5E54",
    tagline: "从真实工程提炼的 AI 工程、多代理编排、软件架构与交付实践",
    chapters,
  };

  const updatedDate =
    typeof ledger.updated_at === "string" && /^\d{4}-\d{2}-\d{2}/.test(ledger.updated_at)
      ? ledger.updated_at.slice(0, 10)
      : todayStr();

  const graph = {
    schemaVersion: 1,
    courseId: "learn-with-ai",
    title: "Learn with AI 知识星图",
    updatedAt: updatedDate,
    groups,
    nodes,
    edges,
    exams: [],
  };

  return { course, graph, contentsMap };
}
