/**
 * Learn · Harness JSON Schema 确定性静态校验器（零外部依赖）
 *
 * 面向未来 DeepSeek / Flash 等高性价比模型自动生成学案时的硬门禁：
 *   1. courses/<id>/course.json   —— 课纲元数据、章节/节 ID 唯一性、状态与内容文件一致性
 *   2. courses/<id>/<ch>/<sec>/content.json —— 15 种合法块类型结构、列对齐、节点连线闭环、livingFigure 预设白名单
 *   3. courses/<id>/exam-*.json   —— 诊断树跳转可达性、闪电判型 ansIdx 合法性、L1-L3 分级盲测题契约
 *   4. courses/<id>/graph.json    —— 可选知识图谱的章节、块、边与布局校验
 *
 * 用法：node src/verify-schema.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { verifyBridges } from "./verify-bridges.mjs";
import { verifyCourseGraph } from "./verify-graph.mjs";
import { auditSvgString } from "./core/svg-primitives.mjs";
import { renderBioVisualBlock, VALID_BIO_VISUAL_PRESETS } from "./plugins/bio-visuals.mjs";
import { collectGlossarySource, normalizeTermKey, resolveTermAnchor, splitTermVariants } from "./core/vocab-utils.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const COURSES_DIR = path.join(ROOT, "courses");

const VALID_CANVAS_MODES = new Set(["calculus", "linalg", "prob", "algo", "bio"]);
const VALID_BLOCK_TYPES = new Set([
  "tip",
  "why",
  "goals",
  "formula",
  "steps",
  "example",
  "pit",
  "pitlist",
  "drill",
  "table",
  "recap",
  "glossary",
  "code",
  "trace",
  "diagram",
  "narrative",
  "codeDissect",
  "premiseTest",
  "proofSteps",
  "redPen",
  "labControl",
  "bioVisual",
  "bioOutput",
]);
const BANNED_CRAM_WORDS = ["锁死", "铁律", "秒杀", "神技", "核武器", "毒瘤", "封神", "一表通杀", "压轴"];
const BANNED_HOLLOW_NAMES = ["诊疗室", "工作台", "试演", "深挖", "基线", "三层抽屉"];
const LEAKED_PRESET_SLUG_RE = /\b(?:bio-(?:membrane|punnett|dogma|operon|plate|cell-cutaway)|prob-(?:bayes|binom|normal))\b/;
const VALID_FIGURE_PRESETS = new Set([
  "binaryHeap",
  "euler",
  "orthogonal",
  "riemann",
  "prob-bayes",
  "prob-binom",
  "prob-normal",
  "bio-membrane",
  "bio-punnett",
  "bio-dogma",
  "bio-operon",
]);
const VALID_GRADED_LEVELS = new Set(["L1", "L2", "L3"]);
const VALID_ANAT_SEMS = new Set(["in", "op", "out"]);
const MAX_DISPLAY_EQ_LINE_VW = 68;

function estimateDisplayLineWidth(line) {
  const s = String(line || "")
    .replace(/\\begin\{[^}]+\}/g, "")
    .replace(/\\end\{[^}]+\}/g, "")
    .replace(/\\left|\\right|\\big|\\Big|\\bigg|\\Bigg/g, "")
    .replace(/\\text\{([^}]*)\}/g, (_, t) => "W".repeat(Math.ceil(t.length * 1.4)))
    .replace(/\\(?:mathbf|mathrm|mathcal|mathbb|operatorname)\{([^}]*)\}/g, "$1")
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, (_, a, b) => "X".repeat(Math.max(a.length, b.length)))
    .replace(/\\(?:sum|int|prod)_\{[^}]*\}\^\{[^}]*\}/g, "SUM")
    .replace(/\\qquad/g, "    ")
    .replace(/\\quad/g, "   ")
    .replace(/\\iff/g, " <=> ")
    .replace(/\\implies|\\Longrightarrow/g, " => ")
    .replace(/\\mid/g, " | ")
    .replace(/\\(?:cap|cup|cdot|times|neq|leq|geq|le|ge|approx|infty|dots|cdots|ldots|pm|sim|perp|subset|subseteq|in|notin|emptyset)/g, " O ")
    .replace(/\\[a-zA-Z]+/g, "X")
    .replace(/[{}^_&\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  let w = 0;
  for (const ch of s) w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1.8 : 1;
  return Math.round(w);
}

function splitTopLevelFormulaBoxes(tex) {
  const s = String(tex || "");
  const out = [];
  let buf = "";
  let envDepth = 0;
  for (let i = 0; i < s.length; ) {
    if (s.startsWith("\\begin{", i)) {
      envDepth++;
      buf += "\\begin{";
      i += 7;
      continue;
    }
    if (s.startsWith("\\end{", i)) {
      envDepth = Math.max(0, envDepth - 1);
      buf += "\\end{";
      i += 5;
      continue;
    }
    if (envDepth === 0) {
      if (s.startsWith("\\qquad", i) && !/[a-zA-Z]/.test(s[i + 6] || "")) {
        out.push(buf);
        buf = "";
        i += 6;
        continue;
      }
      if (s.startsWith("\\quad", i) && !/[a-zA-Z]/.test(s[i + 5] || "")) {
        out.push(buf);
        buf = "";
        i += 5;
        continue;
      }
    }
    buf += s[i++];
  }
  out.push(buf);
  return out.map((x) => x.replace(/^[\s,]+|[\s,]+$/g, "")).filter(Boolean);
}

function checkDisplayEquationWidth(relPath, tag, latex) {
  if (!isNonEmptyStr(latex)) return;
  const boxes = splitTopLevelFormulaBoxes(latex);
  boxes.forEach((box, bi) => {
    const lines = box.split(/\\\\/);
    lines.forEach((ln, li) => {
      const vw = estimateDisplayLineWidth(ln);
      if (vw > MAX_DISPLAY_EQ_LINE_VW) {
        fail(
          relPath,
          `${tag} 第 ${bi + 1} 框第 ${li + 1} 行展示公式过宽 (vw=${vw} > ${MAX_DISPLAY_EQ_LINE_VW})，请用 \\begin{gathered}/\\begin{aligned} 分行或顶层 \\qquad 拆框防桌面横滚`
        );
      }
    });
  });
}

let errors = 0;
let checkedCourses = 0;
let checkedContents = 0;
let checkedExams = 0;
let checkedBlocks = 0;
let checkedGraphs = 0;

function fail(fileRel, msg) {
  console.error(`  ✘ [${fileRel}] ${msg}`);
  errors++;
}

function isNonEmptyStr(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function readJson(absPath, relPath) {
  try {
    return JSON.parse(fs.readFileSync(absPath, "utf8"));
  } catch (e) {
    fail(relPath, `JSON 解析失败: ${e.message}`);
    return null;
  }
}

function glossaryStats() {
  return { names: new Map(), keys: new Set(), count: 0, anchors: 0 };
}

// 独立词典与 bioOutput 共用主键、跨节别名和正文锚点规则。
function validateVocab(relPath, tag, v, blocks, termNames, courseTerms, independent = false) {
  if (!isNonEmptyStr(v?.en) || !isNonEmptyStr(v.zh)) {
    fail(relPath, `${tag} 缺少 en 或 zh`);
    return;
  }
  if ((courseTerms || v.tier != null) && v.tier !== "core" && v.tier !== "bridge") {
    fail(relPath, `${tag} (${v.en}) 必须显式标注 tier ("core" | "bridge")`);
  }
  if (v.aka !== undefined && (!Array.isArray(v.aka) || (!independent && !v.aka.length) || !v.aka.every(isNonEmptyStr))) {
    fail(relPath, `${tag}.aka 必须是非空字符串组成的数组`);
    return;
  }
  if (courseTerms) {
    const key = normalizeTermKey(v.en);
    courseTerms.count++;
    courseTerms.keys.add(key);
    if (termNames.has(key)) fail(relPath, `${tag} (${v.en}) 本节主键重复`);
    termNames.add(key);
    const names = [v.en, ...(v.aka || [])];
    if (new Set(names.map((s) => s.trim().toLowerCase())).size !== names.length) {
      fail(relPath, `${tag} (${v.en}) 同义词重复或与主词相同`);
    }
    for (const name of names) {
      const variant = normalizeTermKey(name);
      const prev = courseTerms.names.get(variant);
      if (!variant) {
        fail(relPath, `${tag} (${v.en}) 词形「${name}」归一化后为空`);
      } else if (prev && prev.key !== key) {
        fail(relPath, `${tag} (${v.en}) 词形「${name}」与 ${prev.path} 的「${prev.en}」冲突`);
      } else if (!prev) {
        courseTerms.names.set(variant, { key, en: v.en, path: `${relPath} ${tag}` });
      }
    }
    if (!isNonEmptyStr(v.def) || v.def.trim() === v.zh.trim() || v.def.trim() === v.en.trim()) {
      fail(relPath, `${tag} (${v.en}) 禁止空壳词条，必须提供实心 def`);
    }
  }
  if (v.ref !== undefined && (!isNonEmptyStr(v.ref) || /^\d+$/.test(v.ref.trim()))) {
    fail(relPath, `${tag}.ref 必须是非空语义定位字符串（禁止数字下标）`);
    return;
  }
  const anchor = resolveTermAnchor(v, blocks);
  if (anchor?.refError) fail(relPath, `${tag} (${v.en}) 语义锚点无效: ${anchor.refError}`);
  else if (courseTerms && !anchor?.hash) fail(relPath, `${tag} (${v.en}) 未命中正文讲解块，请补正文或语义 ref`);
  else if (courseTerms) courseTerms.anchors++;
}

function validateGlossarySource(relPath, source, cid, published, stats) {
  if (source?.schemaVersion !== 1) fail(relPath, "schemaVersion 必须为 1");
  if (source?.courseId !== cid) fail(relPath, `courseId 必须为 ${cid}`);
  if (!Array.isArray(source?.entries) || !source.entries.length) {
    fail(relPath, "entries 必须是非空数组");
    return;
  }
  const text = JSON.stringify(source);
  for (const word of [...BANNED_CRAM_WORDS, ...BANNED_HOLLOW_NAMES]) {
    if (text.includes(word)) fail(relPath, `包含禁用词汇「${word}」`);
  }
  source.entries.forEach((v, i) => {
    const tag = `entries[${i}] §${v?.secId}`;
    const lesson = published.get(v?.secId);
    if (!lesson || v.chapterId !== lesson.chapterId) {
      fail(relPath, `${tag} 的 chapterId/secId 与已发布学案不匹配`);
      return;
    }
    for (const field of ["warn", "ph"]) {
      if (v[field] !== undefined && !isNonEmptyStr(v[field])) fail(relPath, `${tag}.${field} 必须是非空字符串`);
    }
    validateVocab(relPath, tag, v, lesson.blocks, lesson.termNames, stats, true);
  });
  for (const [id, lesson] of published) {
    if (!lesson.termNames.size) fail(relPath, `词典未覆盖已发布学案 §${id}`);
  }
}

function validateContent(relPath, data, courseTerms) {
  checkedContents++;
  if (!data || typeof data !== "object") {
    fail(relPath, "根节点必须是 JSON 对象");
    return;
  }
  if (!data.meta || !isNonEmptyStr(data.meta.title)) {
    fail(relPath, "缺少必填字段 meta.title");
  }
  if (data.livingFigure) {
    const preset = data.livingFigure.preset;
    if (!VALID_FIGURE_PRESETS.has(preset)) {
      fail(relPath, `livingFigure.preset 非法: "${preset}"（允许值: ${[...VALID_FIGURE_PRESETS].join(", ")}）`);
    }
  }
  if (data.formulaAnatomy) {
    const fa = data.formulaAnatomy;
    if (!Array.isArray(fa.tokens) || fa.tokens.length === 0) {
      fail(relPath, "formulaAnatomy 缺少非空 tokens[]");
    } else {
      const partIds = new Set();
      let partCount = 0;
      fa.tokens.forEach((t, ti) => {
        if (!t || (t.type !== "part" && t.type !== "op")) {
          fail(relPath, `formulaAnatomy.tokens[${ti}] 缺少合法 type ("part" | "op")`);
          return;
        }
        if (t.type === "op") {
          if (!isNonEmptyStr(t.text) && !isNonEmptyStr(t.latex)) {
            fail(relPath, `formulaAnatomy.tokens[${ti}] (op) 缺少 text 或 latex`);
          }
          return;
        }
        partCount++;
        if (!isNonEmptyStr(t.id) || t.idx == null || !isNonEmptyStr(t.latex) || !isNonEmptyStr(t.tag) || !isNonEmptyStr(t.title) || !isNonEmptyStr(t.desc)) {
          fail(relPath, `formulaAnatomy.tokens[${ti}] (part) 缺少 id/idx/latex/tag/title/desc`);
        }
        if (t.sem && !VALID_ANAT_SEMS.has(t.sem)) {
          fail(relPath, `formulaAnatomy.tokens[${ti}].sem 非法: "${t.sem}"（须为 in/op/out）`);
        }
        if (t.id && partIds.has(t.id)) fail(relPath, `formulaAnatomy.tokens 重复 id "${t.id}"`);
        if (t.id) partIds.add(t.id);
      });
      if (partCount < 2) {
        fail(relPath, `formulaAnatomy 至少需要 2 个 type:"part" 零件（当前 ${partCount} 个）`);
      }
    }
  }
  if (!Array.isArray(data.blocks) || data.blocks.length === 0) {
    fail(relPath, "blocks 必须是非空数组");
    return;
  }
  if (courseTerms && data.blocks.filter((b) => b?.type === "bioOutput").length !== 1) {
    fail(relPath, "每节必须有且仅有一个 bioOutput 词库与表达训练块");
  }

  /* ── 新一代开放叙事学案（meta.layout === "open"）写作宪法硬门禁 ── */
  const isOpenLayout = data.meta && data.meta.layout === "open";
  if (isOpenLayout) {
    if (typeof data.meta.minutes === "number" && data.meta.minutes > 40) {
      fail(relPath, `开放叙事单概念学案时长 ${data.meta.minutes} 分钟 > 40 分钟上限，请拆细`);
    }
    const rawText = JSON.stringify({ meta: data.meta, blocks: data.blocks });
    for (const w of BANNED_CRAM_WORDS) {
      if (rawText.includes(w)) fail(relPath, `违反写作宪法：包含禁用教辅腔词汇「${w}」`);
    }
    for (const w of BANNED_HOLLOW_NAMES) {
      if (rawText.includes(w)) fail(relPath, `违反命名规范：包含禁用空泛花哨词「${w}」`);
    }
    /* 硬门禁：严禁把内部组件 preset slug 泄露进面向学生的正文、标题或卡片 label */
    const visibleCopy = JSON.stringify({
      meta: data.meta,
      lfLabel: data.livingFigure && data.livingFigure.label,
      lfTitle: data.livingFigure && data.livingFigure.title,
      blocks: data.blocks.map((bk) => {
        const { preset: _p, image: _im, ...rest } = bk || {};
        return rest;
      }),
    });
    const slugHit = visibleCopy.match(LEAKED_PRESET_SLUG_RE);
    if (slugHit) {
      fail(relPath, `违反读者体验规范：学生可见文案中泄露内部组件 ID「${slugHit[0]}」`);
    }
    /* 软提醒（防古德哈特凑数，同时杜绝整波 0 词卡遗漏）：长叙事生物课建议配置 >=2 枚 {{gloss}} */
    if (relPath.startsWith("courses/biol")) {
      const narrBlocks = data.blocks.filter((bk) => bk && bk.type === "narrative");
      const glossCnt = narrBlocks.reduce(
        (sum, bk) => sum + (bk.paragraphs || []).reduce((ps, p) => ps + ((p && p.glosses && p.glosses.length) || 0), 0),
        0
      );
      if (narrBlocks.length >= 2 && glossCnt < 2) {
        console.warn(`  ⚠ [gloss-advisory] ${relPath}: 长叙事学案当前仅 ${glossCnt} 枚 {{gloss}} 词卡，建议为 3–5 个核心生僻机制补齐行内展开解释`);
      }
    }
  }

  data.blocks.forEach((b, idx) => {
    checkedBlocks++;
    const tag = `blocks[${idx}]`;
    if (!b || typeof b !== "object" || !isNonEmptyStr(b.type)) {
      fail(relPath, `${tag} 缺少有效 type`);
      return;
    }
    if (!VALID_BLOCK_TYPES.has(b.type)) {
      fail(relPath, `${tag} 未知块类型 "${b.type}"`);
      return;
    }
    switch (b.type) {
      case "tip":
      case "why":
        if (!isNonEmptyStr(b.text)) fail(relPath, `${tag} (${b.type}) 缺少 text`);
        break;
      case "goals":
      case "recap":
        if (!Array.isArray(b.items) || b.items.length === 0) fail(relPath, `${tag} (${b.type}) 缺少非空 items[]`);
        break;
      case "formula":
        if (!isNonEmptyStr(b.title)) fail(relPath, `${tag} (formula) 缺少 title`);
        if (!isNonEmptyStr(b.latex) && !isNonEmptyStr(b.text)) fail(relPath, `${tag} (formula) 至少需包含 latex 或 text`);
        checkDisplayEquationWidth(relPath, `${tag}.latex`, b.latex);
        checkDisplayEquationWidth(relPath, `${tag}.latex2`, b.latex2);
        break;
      case "steps":
        if (!Array.isArray(b.steps) || b.steps.length === 0) {
          fail(relPath, `${tag} (steps) 缺少非空 steps[]`);
        } else {
          b.steps.forEach((s, si) => {
            if (!s || (!isNonEmptyStr(s.b) && !isNonEmptyStr(s.text))) {
              fail(relPath, `${tag}.steps[${si}] 缺少 b/text`);
            }
          });
        }
        break;
      case "example":
        if (!isNonEmptyStr(b.stem) && !isNonEmptyStr(b.latex) && !isNonEmptyStr(b.code)) {
          fail(relPath, `${tag} (example) 缺少题干 stem/latex/code`);
        }
        if (!Array.isArray(b.answer) || b.answer.length === 0) {
          fail(relPath, `${tag} (example) 缺少非空 answer[]`);
        }
        break;
      case "pit":
        if (!isNonEmptyStr(b.title) || !isNonEmptyStr(b.text)) fail(relPath, `${tag} (pit) 缺少 title 或 text`);
        break;
      case "pitlist":
        if (!Array.isArray(b.items) || b.items.length === 0) {
          fail(relPath, `${tag} (pitlist) 缺少非空 items[]`);
        } else {
          b.items.forEach((it, ii) => {
            if (!it || !isNonEmptyStr(it.title) || !isNonEmptyStr(it.text)) {
              fail(relPath, `${tag}.items[${ii}] 缺少 title/text`);
            }
          });
        }
        break;
      case "drill":
        if (!Array.isArray(b.items) || b.items.length === 0) {
          fail(relPath, `${tag} (drill) 缺少非空 items[]`);
        } else {
          b.items.forEach((it, ii) => {
            if (!it || !isNonEmptyStr(it.q) || !isNonEmptyStr(it.a)) {
              fail(relPath, `${tag}.items[${ii}] 缺少 q/a`);
            }
          });
        }
        break;
      case "table":
        if (!Array.isArray(b.head) || b.head.length === 0 || !Array.isArray(b.rows) || b.rows.length === 0) {
          fail(relPath, `${tag} (table) 缺少非空 head[] 或 rows[][]`);
        } else {
          b.rows.forEach((r, ri) => {
            if (!Array.isArray(r) || r.length !== b.head.length) {
              fail(relPath, `${tag}.rows[${ri}] 列数(${Array.isArray(r) ? r.length : "non-array"}) 与 head(${b.head.length}) 不一致`);
            }
          });
        }
        break;
      case "glossary":
        if (!Array.isArray(b.items) || b.items.length === 0) {
          fail(relPath, `${tag} (glossary) 缺少非空 items[]`);
        } else {
          b.items.forEach((it, ii) => {
            if (!it || !isNonEmptyStr(it.term) || !isNonEmptyStr(it.def)) {
              fail(relPath, `${tag}.items[${ii}] 缺少 term/def`);
            }
          });
        }
        break;
      case "code":
        if (!isNonEmptyStr(b.code)) fail(relPath, `${tag} (code) 缺少 code`);
        break;
      case "trace": {
        if (!isNonEmptyStr(b.code) || !Array.isArray(b.steps) || b.steps.length === 0) {
          fail(relPath, `${tag} (trace) 缺少 code 或 steps[]`);
        } else {
          const lineCount = b.code.split(/\r?\n/).length;
          b.steps.forEach((st, si) => {
            if (!st || typeof st.line !== "number" || st.line < 1 || st.line > lineCount) {
              fail(relPath, `${tag}.steps[${si}].line (${st?.line}) 超出代码行数 1..${lineCount}`);
            }
          });
        }
        break;
      }
      case "diagram": {
        if (!Array.isArray(b.nodes) || b.nodes.length === 0) {
          fail(relPath, `${tag} (diagram) 缺少非空 nodes[]`);
        } else {
          const nodeIds = new Set();
          b.nodes.forEach((n, ni) => {
            if (!n || !isNonEmptyStr(n.id) || !isNonEmptyStr(n.title)) {
              fail(relPath, `${tag}.nodes[${ni}] 缺少 id/title`);
              return;
            }
            if (nodeIds.has(n.id)) fail(relPath, `${tag}.nodes 重复 id "${n.id}"`);
            nodeIds.add(n.id);
            if (typeof n.col !== "number" || typeof n.row !== "number") {
              fail(relPath, `${tag}.nodes[${ni}] 缺少数值坐标 col/row`);
            }
            const visualLen = (s) => [...String(s || "")].reduce((a, ch) => a + (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 1.8 : 1), 0);
            if (visualLen(n.title) > 38) {
              fail(relPath, `${tag}.nodes[${ni}] title 过长（"${n.title}"），请精炼在 2 行内，长解释放进 detail`);
            }
            if (n.sub && visualLen(n.sub) > 52) {
              fail(relPath, `${tag}.nodes[${ni}] sub 过长（"${n.sub}"），请精炼在 2 行内，长解释放进 detail`);
            }
          });
          (b.edges || []).forEach((ed, ei) => {
            if (!ed || !nodeIds.has(ed.from) || !nodeIds.has(ed.to)) {
              fail(relPath, `${tag}.edges[${ei}] 引用了不存在的节点 (${ed?.from} -> ${ed?.to})`);
            }
          });
          const minCol = Math.min(...b.nodes.map((n) => Number(n.col || 0)));
          const minRow = Math.min(...b.nodes.map((n) => Number(n.row || 0)));
          if (minCol > 0 || minRow > 0) {
            fail(relPath, `${tag} (diagram) 坐标应从 0 开始（当前最小 col=${minCol}, row=${minRow}，会导致 SVG 左/上留白偏移）`);
          }
          const maxCol = Math.max(...b.nodes.map((n) => Number(n.col || 0)));
          if (maxCol >= 3) {
            warn(relPath, `${tag} (diagram) 列数达到 ${maxCol + 1} 列：推荐拆排为 ≤3 列的 2×2 / 3×2 紧凑网格，以获得桌面端 1:1 零滚屏直读体验`);
          }
        }
        break;
      }
      case "narrative": {
        if (!Array.isArray(b.paragraphs) || b.paragraphs.length === 0) {
          fail(relPath, `${tag} (narrative) 缺少非空 paragraphs[]`);
        } else {
          b.paragraphs.forEach((p, pi) => {
            if (!p || !isNonEmptyStr(p.text)) {
              fail(relPath, `${tag}.paragraphs[${pi}] 缺少 text`);
              return;
            }
            const glosses = Array.isArray(p.glosses) ? p.glosses : [];
            if (glosses.length > 2) {
              fail(relPath, `${tag}.paragraphs[${pi}] 行内夹注超过 2 处（当前 ${glosses.length} 处），请保持纸面清透`);
            }
            const codeSpans = p.text.match(/`[^`\n]+`/g) || [];
            if (codeSpans.some((cs) => /\{\{\w+\}\}/.test(cs))) {
              fail(relPath, `${tag}.paragraphs[${pi}] 行内词块 {{key}} 禁止嵌套在反引号代码内`);
            }
            const definedKeys = new Set();
            glosses.forEach((g, gi) => {
              if (!g || !isNonEmptyStr(g.key) || !isNonEmptyStr(g.label) || !isNonEmptyStr(g.body)) {
                fail(relPath, `${tag}.paragraphs[${pi}].glosses[${gi}] 缺少 key/label/body`);
              } else {
                if (g.scope !== undefined && g.scope !== "exam" && g.scope !== "extra") {
                  fail(relPath, `${tag}.paragraphs[${pi}].glosses[${gi}] scope 仅允许 "exam" 或 "extra"（当前 "${g.scope}"）`);
                }
                definedKeys.add(g.key);
              }
            });
            const usedKeys = new Set([...String(p.text).matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]));
            for (const uk of usedKeys) {
              if (!definedKeys.has(uk)) {
                fail(relPath, `${tag}.paragraphs[${pi}] 引用了未在本段定义的 {{${uk}}}（请把 gloss 放在同段落内）`);
              }
            }
            for (const dk of definedKeys) {
              if (!usedKeys.has(dk)) {
                fail(relPath, `${tag}.paragraphs[${pi}] 定义了未在本段引用的 gloss "${dk}"`);
              }
            }
          });
        }
        break;
      }
      case "codeDissect": {
        if (!Array.isArray(b.lines) || b.lines.length === 0 || !Array.isArray(b.tokens) || b.tokens.length === 0) {
          fail(relPath, `${tag} (codeDissect) 缺少非空 lines[] 或 tokens[]`);
        } else {
          b.tokens.forEach((t, ti) => {
            if (!t || !isNonEmptyStr(t.id) || !isNonEmptyStr(t.code) || !isNonEmptyStr(t.short) || !isNonEmptyStr(t.why)) {
              fail(relPath, `${tag}.tokens[${ti}] 缺少 id/code/short/why`);
            }
          });
        }
        break;
      }
      case "premiseTest": {
        if ((!Array.isArray(b.axioms) || b.axioms.length === 0) && (!Array.isArray(b.trials) || b.trials.length === 0)) {
          fail(relPath, `${tag} (premiseTest) 至少需包含 axioms[] 或 trials[]`);
        }
        break;
      }
      case "proofSteps": {
        if (!Array.isArray(b.steps) || b.steps.length === 0) {
          fail(relPath, `${tag} (proofSteps) 缺少非空 steps[]`);
        } else {
          b.steps.forEach((st, si) => {
            if (!st || !isNonEmptyStr(st.step) || !isNonEmptyStr(st.text) || !isNonEmptyStr(st.tag) || !isNonEmptyStr(st.key)) {
              fail(relPath, `${tag}.steps[${si}] 缺少 step/text/tag/key`);
            }
          });
        }
        break;
      }
      case "redPen": {
        if (!Array.isArray(b.lines) || b.lines.length === 0) {
          fail(relPath, `${tag} (redPen) 缺少非空 lines[]`);
        } else {
          const bugCount = b.lines.filter((l) => l && l.bug).length;
          if (bugCount === 0) fail(relPath, `${tag} (redPen) 至少需包含 1 处 bug 找错行`);
          b.lines.forEach((l, li) => {
            if (!l || !isNonEmptyStr(l.code)) fail(relPath, `${tag}.lines[${li}] 缺少 code`);
            if (l && l.bug) {
              if (!isNonEmptyStr(l.bug.prompt) || !Array.isArray(l.bug.opts) || l.bug.opts.length < 2 || !isNonEmptyStr(l.bug.fix)) {
                fail(relPath, `${tag}.lines[${li}].bug 缺少 prompt/opts(>=2)/fix`);
              } else if (!l.bug.opts.some((o) => o && o.ok === true)) {
                fail(relPath, `${tag}.lines[${li}].bug.opts 缺少至少 1 个 ok:true 正确答案`);
              }
            }
          });
        }
        break;
      }
      case "labControl": {
        if (!Array.isArray(b.groups) || b.groups.length < 2) {
          fail(relPath, `${tag} (labControl) 至少需包含 2 个对照/实验组 groups[]`);
        } else {
          b.groups.forEach((g, gi) => {
            if (!g || !isNonEmptyStr(g.name) || !isNonEmptyStr(g.reagents) || !isNonEmptyStr(g.expected) || !isNonEmptyStr(g.why)) {
              fail(relPath, `${tag}.groups[${gi}] 缺少 name/reagents/expected/why`);
            }
          });
        }
        if (Array.isArray(b.troubleshoot)) {
          b.troubleshoot.forEach((ts, ti) => {
            if (!ts || !isNonEmptyStr(ts.symptom) || !isNonEmptyStr(ts.diagnosis)) {
              fail(relPath, `${tag}.troubleshoot[${ti}] 缺少 symptom/diagnosis`);
            }
          });
        }
        break;
      }
      case "bioVisual": {
        if (!isNonEmptyStr(b.preset)) fail(relPath, `${tag} (bioVisual) 缺少 preset`);
        break;
      }
      case "bioOutput": {
        if (!Array.isArray(b.vocab) || b.vocab.length < 10) fail(relPath, `${tag} (bioOutput) vocab[] 至少需 10 个词条`);
        if (!Array.isArray(b.chunks) || b.chunks.length < 6) fail(relPath, `${tag} (bioOutput) chunks[] 至少需 6 组词块`);
        if (!Array.isArray(b.sentences) || b.sentences.length < 4) fail(relPath, `${tag} (bioOutput) sentences[] 至少需 4 句整句练习`);
        if (![b.vocab, b.chunks, b.sentences].every(Array.isArray)) break;
        const termNames = new Set();
        b.vocab.forEach((v, vi) => {
          validateVocab(relPath, `${tag}.vocab[${vi}]`, v, data.blocks, termNames, courseTerms);
        });
        const vocabChunkPool = [
          ...b.vocab.flatMap((v) => [...splitTermVariants(v), v?.def || "", v?.warn || ""]),
          ...b.chunks.flatMap((c) => [c?.en || "", c?.ex || ""]),
        ]
          .join("\n")
          .toLowerCase();
        b.sentences.forEach((s, si) => {
          if (!s || !isNonEmptyStr(s.zh) || !isNonEmptyStr(s.en) || !Array.isArray(s.keywords) || s.keywords.length < 2) {
            fail(relPath, `${tag}.sentences[${si}] 缺少 zh/en/keywords(>=2)`);
            return;
          }
          if (courseTerms) {
            for (const kw of s.keywords) {
              const norm = String(kw || "").trim().toLowerCase();
              // 完整英文词或短语，避免 express 被 expression、chemicals 被 biochemicals 误放行。
              const literal = norm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
              if (!norm || !new RegExp(`(?<![a-z0-9])${literal}(?![a-z0-9])`).test(vocabChunkPool)) {
                fail(relPath, `${tag}.sentences[${si}] 得分词 "${kw}" 未在本节 vocab/aka/chunks 前置出现（输入→输出断链）`);
              }
            }
          }
        });
        break;
      }
    }
  });
}

function validateExamPoints(relPath, items, path) {
  if (!Array.isArray(items)) {
    fail(relPath, `${path} 必须是数组`);
    return;
  }
  items.forEach((item, i) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      fail(relPath, `${path}[${i}] 必须是对象`);
      return;
    }
    const { points } = item;
    if (points !== undefined && (!Array.isArray(points) || !points.length || !points.every(isNonEmptyStr))) {
      fail(relPath, `${path}[${i}].points 必须是非空数组，且每项都是非空字符串`);
    }
  });
}

function validateExam(relPath, data) {
  checkedExams++;
  if (!data || typeof data !== "object") {
    fail(relPath, "根节点必须是 JSON 对象");
    return;
  }
  if (!isNonEmptyStr(data.id) || !isNonEmptyStr(data.title)) {
    fail(relPath, "缺少 id 或 title");
  }
  if (!Array.isArray(data.wall) || data.wall.length === 0) {
    fail(relPath, "wall 必须是非空数组");
  } else {
    validateExamPoints(relPath, data.wall, "wall");
  }
  for (const [key, items] of Object.entries(data.busters || {})) {
    validateExamPoints(relPath, items, `busters.${key}`);
  }
  const copy = JSON.stringify(data);
  for (const word of [...BANNED_CRAM_WORDS, ...BANNED_HOLLOW_NAMES]) {
    if (copy.includes(word)) fail(relPath, `冲刺页包含禁用词汇「${word}」`);
  }
  if (!data.decisionTree || !data.decisionTree.root) {
    fail(relPath, "decisionTree 缺少 root 节点");
  } else {
    for (const [nk, node] of Object.entries(data.decisionTree)) {
      if (!node || !Array.isArray(node.opts) || node.opts.length === 0) {
        fail(relPath, `decisionTree.${nk} 缺少非空 opts[]`);
        continue;
      }
      node.opts.forEach((o, oi) => {
        if (o.next && !data.decisionTree[o.next]) {
          fail(relPath, `decisionTree.${nk}.opts[${oi}].next 指向不存在节点 "${o.next}"`);
        }
        if (!o.next && !o.res) {
          fail(relPath, `decisionTree.${nk}.opts[${oi}] 既无 next 也无 res`);
        }
      });
    }
  }
  if (!Array.isArray(data.sprint) || data.sprint.length === 0) {
    fail(relPath, "sprint 必须是非空数组");
  } else {
    data.sprint.forEach((sp, si) => {
      if (!Array.isArray(sp.opts) || sp.opts.length < 2) {
        fail(relPath, `sprint[${si}] 选项不足 2 个`);
      } else if (typeof sp.ansIdx !== "number" || sp.ansIdx < 0 || sp.ansIdx >= sp.opts.length) {
        fail(relPath, `sprint[${si}].ansIdx (${sp.ansIdx}) 越界 0..${sp.opts.length - 1}`);
      }
    });
  }
  if (Array.isArray(data.coding)) {
    const ids = new Set();
    data.coding.forEach((c, ci) => {
      if (!isNonEmptyStr(c.id) || !isNonEmptyStr(c.title) || !isNonEmptyStr(c.prompt) || !isNonEmptyStr(c.solution)) {
        fail(relPath, `coding[${ci}] 缺少 id/title/prompt/solution`);
      }
      if (c.id && ids.has(c.id)) fail(relPath, `coding 重复 id "${c.id}"`);
      if (c.id) ids.add(c.id);
    });
  }
  if (Array.isArray(data.graded)) {
    const ids = new Set();
    data.graded.forEach((g, gi) => {
      if (!isNonEmptyStr(g.id) || !isNonEmptyStr(g.title) || !isNonEmptyStr(g.stem) || !isNonEmptyStr(g.ans)) {
        fail(relPath, `graded[${gi}] 缺少 id/title/stem/ans`);
      }
      if (!VALID_GRADED_LEVELS.has(g.level)) {
        fail(relPath, `graded[${gi}].level 非法: "${g.level}"（须为 L1 / L2 / L3）`);
      }
      if (g.id && ids.has(g.id)) fail(relPath, `graded 重复 id "${g.id}"`);
      if (g.id) ids.add(g.id);
    });
  }
}

console.log("==================================================================");
console.log("Learn · Harness JSON Schema Static Gatekeeper");
console.log("==================================================================");

const courseDirs = fs
  .readdirSync(COURSES_DIR)
  .filter((d) => !d.startsWith("_") && fs.existsSync(path.join(COURSES_DIR, d, "course.json")));

for (const cid of courseDirs) {
  checkedCourses++;
  const cRel = `courses/${cid}/course.json`;
  const course = readJson(path.join(COURSES_DIR, cid, "course.json"), cRel);
  if (!course) continue;
  if (course.id !== cid) fail(cRel, `course.id ("${course.id}") 与目录名 "${cid}" 不一致`);
  if (!isNonEmptyStr(course.title)) fail(cRel, "缺少 title");
  if (course.canvasMode && !VALID_CANVAS_MODES.has(course.canvasMode)) {
    fail(cRel, `canvasMode 非法: "${course.canvasMode}"`);
  }
  if (!Array.isArray(course.chapters) || course.chapters.length === 0) {
    fail(cRel, "chapters 必须是非空数组");
    continue;
  }

  const chIds = new Set();
  const secIds = new Set();
  const beforeLessons = errors;
  const courseTerms = cid === "biol110" ? glossaryStats() : null;
  const published = new Map();
  const prereqs = [];
  for (const ch of course.chapters) {
    if (!isNonEmptyStr(ch.id) || !isNonEmptyStr(ch.title)) {
      fail(cRel, "存在缺少 id/title 的 chapter");
      continue;
    }
    if (chIds.has(ch.id)) fail(cRel, `重复 chapter.id "${ch.id}"`);
    chIds.add(ch.id);
    for (const sec of ch.sections || []) {
      if (!isNonEmptyStr(sec.id) || !isNonEmptyStr(sec.title)) {
        fail(cRel, `${ch.id} 存在缺少 id/title 的 section`);
        continue;
      }
      if (secIds.has(sec.id)) fail(cRel, `重复 section.id "${sec.id}"`);
      secIds.add(sec.id);
      const contentAbs = path.join(COURSES_DIR, cid, ch.id, sec.id, "content.json");
      const contentRel = `courses/${cid}/${ch.id}/${sec.id}/content.json`;
      if (sec.status === "published" && !fs.existsSync(contentAbs)) {
        fail(cRel, `已发布节 ${sec.id} 缺少 ${contentRel}`);
      }
      if (fs.existsSync(contentAbs)) {
        const contentData = readJson(contentAbs, contentRel);
        if (contentData) validateContent(contentRel, contentData, courseTerms);
        for (const [, id] of String(contentData?.meta?.prereq || "").matchAll(/§\s*(\d+\.\d+)/g)) {
          prereqs.push({ contentRel, id });
        }
        if (sec.status === "published" && Array.isArray(contentData?.blocks)) {
          published.set(sec.id, { chapterId: ch.id, blocks: contentData.blocks, termNames: new Set() });
        }
      }
    }
  }

  for (const { contentRel, id } of prereqs) {
    if (!published.has(id)) fail(contentRel, `meta.prereq 中的 §${id} 不在本课已发布小节中`);
  }

  const glossaryFile = path.join(COURSES_DIR, cid, "glossary-terms.json");
  const stats = courseTerms || glossaryStats();
  if (fs.existsSync(glossaryFile)) {
    const rel = `courses/${cid}/glossary-terms.json`;
    const source = readJson(glossaryFile, rel);
    validateGlossarySource(rel, source, cid, published, stats);
    if (errors === beforeLessons) {
      const lessons = [...published].map(([id, { chapterId, blocks }]) =>
        ({ chapter: { id: chapterId }, section: { id }, content: { blocks } }));
      const explicit = new Set(source.entries);
      for (const { v, secId } of collectGlossarySource(source.entries, lessons)) {
        if (explicit.has(v)) continue;
        const lesson = published.get(secId);
        validateVocab(rel, `行内补词 §${secId}`, v, lesson.blocks, lesson.termNames, stats);
      }
    }
  }
  if (stats.count && errors === beforeLessons) {
    console.log(`  ✔ ${cid} 双语词典 · ${published.size} 节 · ${stats.keys.size} 词 · 正文锚点 ${stats.anchors}/${stats.count}`);
  }

  const examFiles = fs.readdirSync(path.join(COURSES_DIR, cid)).filter((f) => /^exam-.*\.json$/i.test(f));
  for (const ef of examFiles) {
    const eRel = `courses/${cid}/${ef}`;
    const examData = readJson(path.join(COURSES_DIR, cid, ef), eRel);
    if (examData) {
      if (examData.afterChapter && !chIds.has(examData.afterChapter)) {
        fail(eRel, `afterChapter ("${examData.afterChapter}") 未在 course.json chapters 中找到`);
      }
      validateExam(eRel, examData);
    }
  }

  const dir = path.join(COURSES_DIR, cid);
  const file = path.join(dir, "graph.json");
  if (fs.existsSync(file)) {
    const graphErrors = verifyCourseGraph(dir, course);
    for (const message of graphErrors) fail(`courses/${cid}/graph.json`, message);
    if (!graphErrors.length) {
      checkedGraphs++;
      const graph = JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
      const lessons = graph.nodes.filter(n => n.kind === "lesson" || n.kind === "lab");
      const covered = lessons.reduce((sum, n) => sum + new Set(n.blocks.flatMap(b => b.blockIndices)).size, 0);
      console.log(`  ✔ ${cid}/graph.json · ${lessons.length} lessons (${covered} blocks) · ${graph.edges.length} edges`);
    }
  }
}

const bridgeErrors = verifyBridges(ROOT);
for (const message of bridgeErrors) fail("courses/bridges.json", message);
if (!bridgeErrors.length) console.log("  ✔ courses/bridges.json · 双端发布地址与图谱匹配");

/* ── 科学矢量 SVG 静态容器安全边距硬闸门（防止手写硬框导致文字溢出/贴边） ── */
let checkedSvgs = 0;
for (const preset of VALID_BIO_VISUAL_PRESETS) {
  if (preset === "bio-cell-cutaway" || preset === "bio-plate") continue;
  checkedSvgs++;
  const rendered = renderBioVisualBlock({ preset, title: preset }, { rich: (x) => x, hrich: (x) => x });
  const svgErrs = auditSvgString(rendered, `bioVisual:${preset}`, { minPad: 5 });
  for (const se of svgErrs) fail("src/plugins/bio-visuals.mjs", se);
}

if (errors > 0) {
  console.error(`\n✘ Schema Gatekeeper FAILED (${errors} errors)`);
  process.exit(1);
}
console.log(
  `  ✔ ${checkedCourses} courses · ${checkedContents} lessons (${checkedBlocks} blocks) · ${checkedExams} exams · ${checkedGraphs} graph${checkedGraphs === 1 ? "" : "s"} · ${checkedSvgs} sci-SVGs — 100% schema & geometry valid`
);
