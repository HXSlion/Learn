/**
 * Learn with AI · 本地私有课程只读适配器（纯内存合成，绝不向仓库 courses/ 写入私有文件）
 *
 * 从本地知识黑板（concept-ledger.json + curated-course/concepts/*.md）只读读取数据，
 * 确定性合成完整的 Learn 课程结构（course + graph + contentsMap），
 * 复用现有单视口 Canvas 星图引擎、节内 2D 概念星图与内容寻址 FSRS 复盘卡。
 */
import fs from "node:fs";
import path from "node:path";
import { blockFingerprint } from "../verify-graph.mjs";
import { DOMAIN_META, VALID_DOMAINS, guidanceFor, hubPaths, slugifyConceptId, todayStr } from "./hub-core.mjs";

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

const STAGE_LABELS = {
  unseen: "未接触",
  introduced: "初次接触",
  reinforced: "单项目复现",
  applied: "跨项目复用",
  mastered: "已掌握",
};

const DOMAIN_PYTHON_ANALOGIES = {
  "ai-engineering":
    "就像写大一 Python 程序时，先把高频查询整理成小字典再按需读大文件，避免一次把整份数据塞进内存。",
  "agent-orchestration":
    "就像把一个大 Python 脚本拆成几个职责单一的函数，彼此通过明确的数据结构交换状态，而不是互相改全局变量。",
  "software-architecture":
    "就像把 Python 里的输入读取、计算逻辑和结果保存拆成独立模块，通过队列或清晰接口衔接，改动一处不会牵连全局。",
  "dev-workflow":
    "就像写 Python 作业时先在副本里跑通测试，确认每条断言都过关后再覆盖提交版，避免把半成品混进最终文件。",
  "project-management":
    "就像动笔写 Python 大作业前先列出输入、输出和检查清单，按阶段先跑通最小版本再逐步补齐功能。",
};

function sanitizeProse(raw) {
  let s = String(raw ?? "");
  // 移除彩色 Emoji（遵守 verify.py 第十项）
  s = s.replace(/[\u{1F300}-\u{1FAFF}]/gu, "");
  // 防止裸 $ 被 KaTeX 误解析或泄漏到正文
  s = s.replace(/\$/g, "＄");
  // 防止纯文本里出现裸 LaTeX 命令样式的反斜杠
  s = s.replace(/\\([a-zA-Z]{2,})/g, "/$1");
  // 清理零散未配对的反引号或星号，避免触发 verify.py Markdown 泄漏检查
  s = s.replace(/`+/g, "");
  s = s.replace(/\*\*/g, "");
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
  const m = clean.match(/^(.+?)[（(]([A-Za-z0-9][A-Za-z0-9\s/_-]*)[)）]$/);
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
      const parts = meta.split(/\s*[·|]\s*/).map((x) => sanitizeProse(x)).filter(Boolean);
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

  const byDomain = new Map();
  for (const [cid, rec] of entries) {
    const dom = VALID_DOMAINS.includes(rec.domain) ? rec.domain : "ai-engineering";
    if (!byDomain.has(dom)) byDomain.set(dom, []);
    byDomain.get(dom).push({ ...rec, id: rec.id || cid, domain: dom });
  }

  const chapters = [];
  const groups = [];
  const nodes = [];
  const edges = [];
  const contentsMap = new Map();
  const chapterFirstNodes = [];
  let groupOrder = 0;

  VALID_DOMAINS.forEach((dom, domIdx) => {
    const list = byDomain.get(dom) || [];
    if (!list.length) return;
    list.sort((a, b) => sortOrderKey(a).localeCompare(sortOrderKey(b)));

    const meta = DOMAIN_META[dom];
    const chId = `ch${domIdx + 1}`;
    const gId = `g-${chId}`;
    const sections = [];
    let prevNodeId = null;

    groups.push({
      id: gId,
      chapterId: chId,
      title: meta.shortTitle,
      subtitle: meta.subtitle,
      order: groupOrder++,
      tone: meta.tone,
    });

    list.forEach((rec, j) => {
      const cid = rec.id;
      const secId = `${domIdx + 1}.${j + 1}`;
      const lessonId = `learn-with-ai/${chId}/${secId}`;
      const { zh: cleanTitle, en: titleEn } = splitBilingualName(rec.name, cid);
      const stageLabel = STAGE_LABELS[rec.stage] || "学习中";
      const exposures = Number(rec.exposures || 1);
      const contexts = Array.isArray(rec.seen_contexts) && rec.seen_contexts.length ? rec.seen_contexts : ["本地项目"];
      const contextsText = contexts.map((x) => sanitizeProse(x)).join("、");

      const mdPath = path.join(paths.conceptsDir, `${cid}.md`);
      const parsed = fs.existsSync(mdPath)
        ? parseConceptMarkdown(fs.readFileSync(mdPath, "utf8"))
        : { intuition: "", cases: [] };

      const intuition = sanitizeStrictText(parsed.intuition || rec.summary || cleanTitle);
      const guidance = sanitizeStrictText(guidanceFor(rec));
      const analogy = DOMAIN_PYTHON_ANALOGIES[dom] || DOMAIN_PYTHON_ANALOGIES["ai-engineering"];

      const caseSteps = parsed.cases.length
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
              b: `案例 ${idx + 1}（${labelParts || "本地实践"}）`,
              text: descParts || endSentence(intuition),
            };
          })
        : [
            {
              b: `案例 1（${contextsText}）`,
              text: `我在 ${contextsText} 中遇到并整理了这个概念：${endSentence(intuition)}`,
            },
          ];

      const blocks = [
        {
          type: "tip",
          label: "核心工程直觉",
          text: `我在 ${contextsText} 的真实实践里总结出这条核心思路：${endSentence(intuition)} 目前处于「${stageLabel}」阶段，累计复现 ${exposures} 次。`,
        },
        {
          type: "why",
          label: "从 Python 出发理解",
          title: `为什么工程里需要「${cleanTitle}」`,
          text: `我把「${cleanTitle}」类比成大一 Python 编程里的常见做法：${analogy}`,
          sub: `学习进度提示：${guidance}`,
        },
        {
          type: "steps",
          label: "跨项目真实案例演进",
          title: "真实项目里的落地经过",
          steps: caseSteps,
        },
        {
          type: "recap",
          label: "一页速记",
          title: "下次动手前先核对",
          items: [
            `核心原则：${intuition}`,
            `已验证项目：${contextsText}（阶段：${stageLabel}，复现 ${exposures} 次）`,
            `迁移提醒：${analogy}`,
          ],
        },
      ];

      // 结构化 FSRS 记忆卡：基于 conceptId 的稳定内容寻址键，避免随概念增删漂移
      const memory = [
        {
          key: `concept-${cid}-core`,
          tag: "AI 工程核心概念",
          prompt: `在真实工程场景中，为什么需要「${cleanTitle}」？请说明核心直觉与 Python 类比。`,
          answer: `${intuition} 类比理解：${analogy}`,
          warn: `已在 ${contextsText} 复现 ${exposures} 次（${stageLabel}）。复用前先核对当前项目的真实约束与边界。`,
          blockIndex: 0,
        },
      ];

      const content = {
        course: "learn-with-ai",
        chapter: chId,
        section: secId,
        meta: {
          title: cleanTitle,
          titleEn,
          dek: intuition,
          minutes: Math.min(30, 8 + caseSteps.length * 4),
          drills: 0,
          prereq: j > 0 ? `§${domIdx + 1}.${j} ${sections[j - 1].title}` : meta.shortTitle,
        },
        blocks,
        memory,
      };

      sections.push({
        id: secId,
        title: cleanTitle,
        titleEn,
        conceptId: cid,
        minutes: content.meta.minutes,
        drills: 0,
        status: "published",
        visibility: "local_private",
      });

      contentsMap.set(lessonId, content);

      const blockGroups = [
        {
          id: "intuition",
          title: "核心直觉与类比",
          kind: "concept",
          blockIndices: [0, 1],
          fingerprints: [blockFingerprint(blocks[0]), blockFingerprint(blocks[1])],
        },
        {
          id: "cases",
          title: "跨项目案例演进",
          kind: "case",
          blockIndices: [2],
          fingerprints: [blockFingerprint(blocks[2])],
        },
        {
          id: "recap",
          title: "实践速记与复核",
          kind: "recap",
          blockIndices: [3],
          fingerprints: [blockFingerprint(blocks[3])],
        },
      ];

      nodes.push({
        id: lessonId,
        nodeId: makeNodeId(cid),
        secId,
        chapterId: chId,
        groupId: gId,
        kind: "lesson",
        shortTitle: clampTitle(cleanTitle, 20),
        subtitle: `${stageLabel}，复现 ${exposures} 次`,
        summary: intuition,
        tags: [dom, rec.stage || "introduced"],
        blocks: blockGroups,
        evidence: { examRefs: [], requiredDrill: false },
      });

      if (j === 0) {
        chapterFirstNodes.push(lessonId);
      }
      if (prevNodeId) {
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

  // 跨领域递进连线：保证 DAG 无环且星图周次/知识树布局连贯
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
