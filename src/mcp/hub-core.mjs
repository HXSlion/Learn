/**
 * Learn MCP · 本地私有知识黑板共享内核（零外部依赖，与 Workflow-RSI/learn_hub.py 100% 契约一致）
 *
 * 职责：
 *   - 渐进式披露检索（queryConcepts）：仅返回极简索引与教学引导，不返回概念全文
 *   - 轻量异步收件箱写入（submitTeachingNote）：校验领域、可见性与密钥后原子追加 inbox.jsonl
 *   - 合并优先策展（curateCourse）：持短锁批量消化 pending 记录，更新账本、单概念正文与课程清单
 *   - 公开导出隐私检查（exportCheck）：拦截 local_private、本机绝对路径与疑似密钥
 */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "..", "..");

export const VALID_DOMAINS = Object.freeze([
  "ai-engineering",
  "agent-orchestration",
  "software-architecture",
  "dev-workflow",
  "project-management",
]);

export const VALID_VISIBILITY = Object.freeze([
  "local_private",
  "redacted_public",
]);

export const DOMAIN_META = Object.freeze({
  "ai-engineering": {
    order: 1,
    chapterId: "ch1-ai-engineering",
    title: "第 1 章 AI 工程与系统设计",
    shortTitle: "AI 工程与系统设计",
    subtitle: "提示工程、上下文预算与模型接口",
    tone: "teal",
  },
  "agent-orchestration": {
    order: 2,
    chapterId: "ch2-agent-orchestration",
    title: "第 2 章 多代理编排与协作",
    shortTitle: "多代理编排与协作",
    subtitle: "任务派工、黑板共享与独立复核",
    tone: "indigo",
  },
  "software-architecture": {
    order: 3,
    chapterId: "ch3-software-architecture",
    title: "第 3 章 软件架构与数据建模",
    shortTitle: "软件架构与数据建模",
    subtitle: "模块边界、解耦队列与稳定键设计",
    tone: "amber",
  },
  "dev-workflow": {
    order: 4,
    chapterId: "ch4-dev-workflow",
    title: "第 4 章 工程交付、测试与持续集成",
    shortTitle: "工程交付与测试",
    subtitle: "分支隔离、自动化门禁与回归测试",
    tone: "emerald",
  },
  "project-management": {
    order: 5,
    chapterId: "ch5-project-management",
    title: "第 5 章 需求拆解与项目管理",
    shortTitle: "需求拆解与项目管理",
    subtitle: "范围界定、阶段分档与决策留痕",
    tone: "rose",
  },
});

export const SECRET_RE =
  /(?:sk-[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xoxb-[A-Za-z0-9-]{10,})/i;

export const LOCAL_PATH_RE =
  /(?:[A-Za-z]:(?:\/|\\{1,2})(?:Users|HXS-lab|dku|个人视频项目)[^\s`'"）)]*|(?<![A-Za-z0-9._-])\/(?:Users|home)\/[^\s`'"）)]*)/;

const LOCK_STALE_MS = 15_000;
const LOCK_WAIT_MAX_MS = 5_000;

export function nowIso() {
  const d = new Date();
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? "+" : "-";
  const absMin = Math.abs(offsetMin);
  const hh = String(Math.floor(absMin / 60)).padStart(2, "0");
  const mm = String(absMin % 60).padStart(2, "0");
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${sign}${hh}:${mm}`
  );
}

export function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseHubFlag(argv = process.argv.slice(2)) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--hub" && argv[i + 1]) return argv[i + 1];
    if (arg.startsWith("--hub=")) return arg.slice("--hub=".length);
  }
  return "";
}

export function resolveHubRoot({ hubDir = "", argv = process.argv.slice(2), env = process.env } = {}) {
  const fromArg = parseHubFlag(argv);
  if (hubDir && String(hubDir).trim()) return path.resolve(String(hubDir).trim());
  if (fromArg && fromArg.trim()) return path.resolve(fromArg.trim());
  if (env?.WORKFLOW_RSI_LEARN_HUB && String(env.WORKFLOW_RSI_LEARN_HUB).trim()) {
    return path.resolve(String(env.WORKFLOW_RSI_LEARN_HUB).trim());
  }
  const siblingCandidates = [
    path.resolve(REPO_ROOT, "..", "Workflow-RSI", "local", "learn-hub"),
    path.resolve(REPO_ROOT, "..", "..", "Workflow-RSI", "local", "learn-hub"),
  ];
  for (const candidate of siblingCandidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return path.resolve(os.homedir(), ".learn-hub");
}

export function hubPaths(hubRoot) {
  const base = path.resolve(hubRoot || resolveHubRoot());
  return {
    base,
    ledgerPath: path.join(base, "concept-ledger.json"),
    inboxPath: path.join(base, "inbox.jsonl"),
    courseDir: path.join(base, "curated-course"),
    conceptsDir: path.join(base, "curated-course", "concepts"),
    lessonsDir: path.join(base, "curated-course", "lessons"),
    courseMapPath: path.join(base, "curated-course", "course-map.json"),
    manifestPath: path.join(base, "curated-course", "course.json"),
    lockPath: path.join(base, ".hub.lock"),
  };
}

export function atomicWriteFile(targetPath, content) {
  const dir = path.dirname(targetPath);
  fs.mkdirSync(dir, { recursive: true });
  const suffix = `${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const tmpPath = path.join(dir, `.${path.basename(targetPath)}.${suffix}.tmp`);
  fs.writeFileSync(tmpPath, content, "utf8");
  let lastErr = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      fs.renameSync(tmpPath, targetPath);
      return;
    } catch (err) {
      lastErr = err;
      if (err && (err.code === "EPERM" || err.code === "EBUSY" || err.code === "EACCES")) {
        sleepSync(20 * (attempt + 1));
        continue;
      }
      break;
    }
  }
  try {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  } catch {
    // ignore cleanup failure
  }
  throw lastErr;
}

function sleepSync(ms) {
  const sab = new SharedArrayBuffer(4);
  const view = new Int32Array(sab);
  Atomics.wait(view, 0, 0, ms);
}

export function withHubLock(hubRoot, fn) {
  const { base, lockPath } = hubPaths(hubRoot);
  fs.mkdirSync(base, { recursive: true });
  const deadline = Date.now() + LOCK_WAIT_MAX_MS;
  let acquired = false;

  while (!acquired) {
    try {
      const fd = fs.openSync(lockPath, "wx");
      try {
        fs.writeSync(fd, JSON.stringify({ pid: process.pid, at: Date.now() }) + "\n");
      } finally {
        fs.closeSync(fd);
      }
      acquired = true;
    } catch (err) {
      if (!err || err.code !== "EEXIST") throw err;
      let stale = false;
      try {
        const stat = fs.statSync(lockPath);
        if (Date.now() - stat.mtimeMs > LOCK_STALE_MS) stale = true;
        else {
          const raw = fs.readFileSync(lockPath, "utf8");
          const parsed = JSON.parse(raw);
          if (typeof parsed?.at === "number" && Date.now() - parsed.at > LOCK_STALE_MS) stale = true;
        }
      } catch {
        stale = true;
      }
      if (stale) {
        try {
          fs.unlinkSync(lockPath);
        } catch {
          // another process already removed it
        }
        continue;
      }
      if (Date.now() >= deadline) {
        throw new Error("获取知识黑板写入锁超时，请稍后重试");
      }
      sleepSync(40);
    }
  }

  try {
    return fn();
  } finally {
    try {
      fs.unlinkSync(lockPath);
    } catch {
      // ignore if already removed
    }
  }
}

export function ensureHub(hubRoot) {
  const paths = hubPaths(hubRoot);
  fs.mkdirSync(paths.conceptsDir, { recursive: true });
  fs.mkdirSync(paths.lessonsDir, { recursive: true });
  if (!fs.existsSync(paths.ledgerPath)) {
    const initLedger = {
      version: 1,
      course_id: "learn-with-ai",
      course_title: "Learn with AI",
      visibility_default: "local_private",
      updated_at: nowIso(),
      concepts: {},
    };
    atomicWriteFile(paths.ledgerPath, JSON.stringify(initLedger, null, 2) + "\n");
  }
  if (!fs.existsSync(paths.inboxPath)) {
    atomicWriteFile(paths.inboxPath, "");
  }
  return paths;
}

export function readLedgerReadOnly(hubRoot) {
  const paths = hubPaths(hubRoot);
  if (!fs.existsSync(paths.ledgerPath)) {
    return {
      version: 1,
      course_id: "learn-with-ai",
      course_title: "Learn with AI",
      visibility_default: "local_private",
      updated_at: nowIso(),
      concepts: {},
    };
  }
  return JSON.parse(fs.readFileSync(paths.ledgerPath, "utf8").replace(/^\uFEFF/, ""));
}

export function loadLedger(hubRoot) {
  const paths = ensureHub(hubRoot);
  return JSON.parse(fs.readFileSync(paths.ledgerPath, "utf8").replace(/^\uFEFF/, ""));
}

export function saveLedger(data, hubRoot) {
  const paths = ensureHub(hubRoot);
  data.updated_at = nowIso();
  atomicWriteFile(paths.ledgerPath, JSON.stringify(data, null, 2) + "\n");
}

export function slugifyConceptId(val) {
  const raw = String(val ?? "");
  const s = raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (s) return s;
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex").slice(0, 10);
}

export function stageFor(exposures, contexts, currentStage = "unseen") {
  if (currentStage === "mastered") return "mastered";
  if (exposures <= 0) return "unseen";
  if (exposures === 1) return "introduced";
  if ((Array.isArray(contexts) && contexts.length >= 2) || exposures >= 3) return "applied";
  return "reinforced";
}

export function guidanceFor(concept) {
  const stage = concept?.stage || "unseen";
  const ctxs = Array.isArray(concept?.seen_contexts) ? concept.seen_contexts : [];
  if (stage === "unseen") {
    return "首次出现：从大一基础 Python 视角出发，结合本次真实工程场景从零讲清核心原理。";
  }
  if (stage === "introduced") {
    return `已在 ${ctxs.join(", ")} 初次接触：本次无需从零重复，重点对比新旧两个工程环境的异同，加深迁移记忆。`;
  }
  if (stage === "reinforced" || stage === "applied") {
    return `已在 ${ctxs.join(", ")} 多次复现（共 ${concept?.exposures || 0} 次）：用一句话点破复用关系，补充高阶边界或反例即可。`;
  }
  return "已标记掌握：仅在出现新反例或高阶变体时简要提示。";
}

/**
 * 渐进式披露检索（严格只读）：只返回命中关键词的极简索引与教学提示，绝不返回概念全文。
 */
export function queryConcepts(keywords, hubRoot) {
  if (!Array.isArray(keywords)) {
    throw new Error("keywords 必须为字符串数组");
  }
  const ledger = readLedgerReadOnly(hubRoot);
  const concepts = ledger.concepts || {};
  const matched = [];
  const unseen = [];

  for (const rawKw of keywords) {
    const kw = String(rawKw ?? "").trim();
    const q = kw.toLowerCase();
    if (!q) continue;
    let hit = null;
    if (Object.hasOwn(concepts, q)) {
      hit = concepts[q];
    } else {
      for (const [cid, c] of Object.entries(concepts)) {
        const hay = `${cid} ${c?.name || ""} ${c?.domain || ""} ${c?.summary || ""}`.toLowerCase();
        if (hay.includes(q)) {
          hit = c;
          break;
        }
      }
    }
    if (hit) {
      matched.push({
        id: hit.id,
        name: hit.name,
        domain: hit.domain,
        stage: hit.stage,
        exposures: hit.exposures,
        seen_contexts: Array.isArray(hit.seen_contexts) ? [...hit.seen_contexts] : [],
        last_taught: hit.last_taught,
        guidance: guidanceFor(hit),
      });
    } else {
      unseen.push({
        keyword: kw,
        stage: "unseen",
        guidance: guidanceFor({ stage: "unseen" }),
      });
    }
  }

  return {
    course_id: ledger.course_id || "learn-with-ai",
    total_concepts_in_ledger: Object.keys(concepts).length,
    matched,
    unseen,
  };
}

function readInboxLines(inboxPath) {
  if (!fs.existsSync(inboxPath)) return [];
  const text = fs.readFileSync(inboxPath, "utf8").replace(/^\uFEFF/, "");
  return text
    .split(/\r?\n/)
    .map((ln) => ln.trim())
    .filter(Boolean)
    .map((ln) => JSON.parse(ln));
}

function writeInboxLines(inboxPath, items) {
  const body = items.length ? items.map((x) => JSON.stringify(x)).join("\n") + "\n" : "";
  atomicWriteFile(inboxPath, body);
}

/**
 * 轻量异步教学投递：校验领域、可见性与密钥，持锁原子追加到 inbox.jsonl，不触碰 Learn 仓库。
 */
export function submitTeachingNote(params, hubRoot) {
  const {
    project,
    domain,
    concept_id,
    concept_name,
    title,
    case_summary,
    takeaway,
    visibility = "local_private",
    source_files = [],
  } = params || {};

  const requiredFields = { project, domain, concept_id, concept_name, title, case_summary, takeaway };
  for (const [k, v] of Object.entries(requiredFields)) {
    if (typeof v !== "string" || !v.trim()) {
      throw new Error(`必填参数 ${k} 不能为空`);
    }
  }
  if (!VALID_DOMAINS.includes(domain)) {
    throw new Error(`无效领域 ${domain}，可选: ${VALID_DOMAINS.join(", ")}`);
  }
  if (!VALID_VISIBILITY.includes(visibility)) {
    throw new Error(`无效可见性 ${visibility}，可选: ${VALID_VISIBILITY.join(", ")}`);
  }
  const files = Array.isArray(source_files) ? source_files.map((x) => String(x)) : [];
  const combined = [concept_name, title, case_summary, takeaway, ...files].join("\n");
  if (SECRET_RE.test(combined)) {
    throw new Error("检测到疑似密钥或令牌，拒绝写入教学收件箱");
  }

  return withHubLock(hubRoot, () => {
    const paths = ensureHub(hubRoot);
    const cid = slugifyConceptId(concept_id);
    const utcStamp = new Date()
      .toISOString()
      .replace(/[-:T.]/g, "")
      .slice(0, 14);
    const shortHash = crypto.createHash("sha256").update(cid + title, "utf8").digest("hex").slice(0, 6);
    const entry = {
      id: `NOTE-${utcStamp}-${shortHash}`,
      at: nowIso(),
      project: project.trim(),
      domain,
      concept_id: cid,
      concept_name: concept_name.trim(),
      title: title.trim(),
      case_summary: case_summary.trim(),
      takeaway: takeaway.trim(),
      source_files: files,
      visibility,
      redacted: visibility === "redacted_public",
      status: "pending",
    };
    const items = readInboxLines(paths.inboxPath);
    items.push(entry);
    writeInboxLines(paths.inboxPath, items);
    return entry;
  });
}

function writeCourseManifest(ledger, paths) {
  const byDomain = new Map();
  for (const [cid, c] of Object.entries(ledger.concepts || {}).sort(([a], [b]) => a.localeCompare(b))) {
    const dom = c.domain;
    if (!byDomain.has(dom)) byDomain.set(dom, []);
    byDomain.get(dom).push({ ...c, id: c.id || cid });
  }
  const chapters = [];
  VALID_DOMAINS.forEach((dom, i) => {
    const idx = i + 1;
    const rows = byDomain.get(dom) || [];
    if (!rows.length) return;
    const meta = DOMAIN_META[dom];
    const sections = rows.map((r, j) => {
      const lessonFile = path.join(paths.lessonsDir, `${r.id}.json`);
      const hasLesson = fs.existsSync(lessonFile) && fs.statSync(lessonFile).isFile();
      return {
        id: `${idx}.${j + 1}`,
        title: r.name,
        conceptId: r.id,
        stage: r.stage,
        contexts: r.seen_contexts,
        path: `concepts/${r.id}.md`,
        lessonPath: hasLesson ? `lessons/${r.id}.json` : null,
        lessonStatus: hasLesson ? "authored" : "draft_material",
        status: hasLesson ? "published" : "draft",
        visibility: r.visibility || "local_private",
      };
    });
    chapters.push({
      id: meta.chapterId,
      title: meta.title,
      sections,
    });
  });

  const manifest = {
    id: "learn-with-ai",
    title: "Learn with AI",
    titleEn: "Learn with AI",
    visibility: "local_private",
    color: "#116253",
    chapters,
  };
  atomicWriteFile(paths.manifestPath, JSON.stringify(manifest, null, 2) + "\n");
}

/**
 * 批量策展：按合并优先原则消化 inbox.jsonl 中所有 pending 记录。
 */
export function curateCourse(hubRoot) {
  return withHubLock(hubRoot, () => {
    const paths = ensureHub(hubRoot);
    const ledger = loadLedger(hubRoot);
    if (!ledger.concepts || typeof ledger.concepts !== "object") ledger.concepts = {};
    const concepts = ledger.concepts;
    const items = readInboxLines(paths.inboxPath);

    let curatedCount = 0;
    let mergedCount = 0;
    let createdCount = 0;

    for (const item of items) {
      if (item.status === "curated") continue;
      const cid = item.concept_id;
      const proj = item.project;
      const existed = Object.hasOwn(concepts, cid);

      if (!existed) {
        concepts[cid] = {
          id: cid,
          name: item.concept_name,
          domain: item.domain,
          stage: "introduced",
          exposures: 1,
          seen_contexts: [proj],
          last_taught: todayStr(),
          visibility: item.visibility || "local_private",
          summary: String(item.takeaway || "").slice(0, 160),
          note_ids: [item.id],
        };
        createdCount++;
      } else {
        const rec = concepts[cid];
        rec.exposures = Number(rec.exposures || 0) + 1;
        if (!Array.isArray(rec.seen_contexts)) rec.seen_contexts = [];
        if (!rec.seen_contexts.includes(proj)) rec.seen_contexts.push(proj);
        rec.stage = stageFor(rec.exposures, rec.seen_contexts, rec.stage || "introduced");
        rec.last_taught = todayStr();
        if (item.visibility === "local_private") rec.visibility = "local_private";
        if (!Array.isArray(rec.note_ids)) rec.note_ids = [];
        rec.note_ids.push(item.id);
        mergedCount++;
      }

      const cfile = path.join(paths.conceptsDir, `${cid}.md`);
      let currentMd = "";
      if (fs.existsSync(cfile)) {
        currentMd = fs.readFileSync(cfile, "utf8");
      } else {
        currentMd =
          `# ${concepts[cid].name}\n\n` +
          `- 概念编号：\`${cid}\`\n` +
          `- 所属领域：\`${concepts[cid].domain}\`\n` +
          `- 当前可见性：\`${concepts[cid].visibility}\`（同步至公开 Learn 主站前须经过脱敏核查）\n\n` +
          `## 核心工程直觉\n` +
          `${item.takeaway}\n\n` +
          `## 跨项目真实案例演进\n`;
      }
      const datePart = String(item.at || "").slice(0, 10) || todayStr();
      const caseBlock =
        `\n### 案例（${proj} · ${datePart} · ${item.id}）\n` +
        `- 场景：${item.title}\n` +
        `- 经过：${item.case_summary}\n` +
        `- 要点：${item.takeaway}\n`;
      atomicWriteFile(cfile, currentMd + caseBlock);

      item.status = "curated";
      item.curated_at = nowIso();
      curatedCount++;
    }

    if (curatedCount > 0) {
      writeInboxLines(paths.inboxPath, items);
      saveLedger(ledger, hubRoot);
    }
    writeCourseManifest(ledger, paths);

    return {
      curated: curatedCount,
      created_concepts: createdCount,
      merged_into_existing: mergedCount,
      total_concepts: Object.keys(concepts).length,
    };
  });
}

/**
 * 公开导出前脱敏核查（严格只读）：拦截 local_private、本机绝对路径与疑似密钥。
 */
export function exportCheck(hubRoot) {
  const paths = hubPaths(hubRoot);
  const ledger = readLedgerReadOnly(hubRoot);
  const blockers = [];
  const scannedLessonFiles = new Set();
  if (fs.existsSync(paths.courseMapPath)) {
    const raw = fs.readFileSync(paths.courseMapPath, "utf8");
    for (const [pattern, issue] of [[LOCAL_PATH_RE, "本机绝对路径"], [SECRET_RE, "疑似密钥"]]) {
      if (pattern.test(raw)) blockers.push({ concept: "course-map", reason: `course-map.json 包含${issue}，导出前需脱敏` });
    }
  }

  for (const [cid, c] of Object.entries(ledger.concepts || {})) {
    if ((c.visibility || "local_private") !== "redacted_public") {
      blockers.push({
        concept: cid,
        reason: "visibility 为 local_private，需先脱敏确认",
      });
    }
    const metaText = `${c.name || ""}\n${c.summary || ""}`;
    if (LOCAL_PATH_RE.test(metaText)) {
      blockers.push({
        concept: cid,
        reason: "索引摘要包含本机绝对路径，导出前需脱敏",
      });
    }
    if (SECRET_RE.test(metaText)) {
      blockers.push({
        concept: cid,
        reason: "索引摘要包含疑似密钥片段，禁止导出",
      });
    }
    const cfile = path.join(paths.conceptsDir, `${cid}.md`);
    if (fs.existsSync(cfile) && fs.statSync(cfile).isFile()) {
      const txt = fs.readFileSync(cfile, "utf8");
      if (LOCAL_PATH_RE.test(txt)) {
        blockers.push({
          concept: cid,
          reason: "正文包含本机绝对路径，导出前需脱敏",
        });
      }
      if (SECRET_RE.test(txt)) {
        blockers.push({
          concept: cid,
          reason: "正文包含疑似密钥片段，禁止导出",
        });
      }
    }
    const lessonName = `${cid}.json`;
    const lfile = path.join(paths.lessonsDir, lessonName);
    if (fs.existsSync(lfile) && fs.statSync(lfile).isFile()) {
      scannedLessonFiles.add(lessonName);
      const ltxt = fs.readFileSync(lfile, "utf8");
      if (LOCAL_PATH_RE.test(ltxt)) {
        blockers.push({
          concept: cid,
          reason: "精写学案 JSON 包含本机绝对路径，导出前需脱敏",
        });
      }
      if (SECRET_RE.test(ltxt)) {
        blockers.push({
          concept: cid,
          reason: "精写学案 JSON 包含疑似密钥片段，禁止导出",
        });
      }
    }
  }

  // 全量扫描 curated-course/lessons/*.json，防止未登记在账本中的孤立精写文件漏检
  if (fs.existsSync(paths.lessonsDir) && fs.statSync(paths.lessonsDir).isDirectory()) {
    const lessonFiles = fs
      .readdirSync(paths.lessonsDir)
      .filter((f) => f.toLowerCase().endsWith(".json"))
      .sort();
    for (const fname of lessonFiles) {
      if (scannedLessonFiles.has(fname)) continue;
      const fullPath = path.join(paths.lessonsDir, fname);
      if (!fs.statSync(fullPath).isFile()) continue;
      const orphanId = fname.replace(/\.json$/i, "");
      const ltxt = fs.readFileSync(fullPath, "utf8");
      if (LOCAL_PATH_RE.test(ltxt)) {
        blockers.push({
          concept: orphanId,
          reason: "精写学案 JSON（孤立文件）包含本机绝对路径，导出前需脱敏",
        });
      }
      if (SECRET_RE.test(ltxt)) {
        blockers.push({
          concept: orphanId,
          reason: "精写学案 JSON（孤立文件）包含疑似密钥片段，禁止导出",
        });
      }
    }
  }

  return {
    safe_for_public_pages: blockers.length === 0,
    blocker_count: blockers.length,
    blockers,
  };
}

/**
 * 只读概览统计。
 */
export function hubStatus(hubRoot) {
  const paths = hubPaths(hubRoot);
  const ledger = readLedgerReadOnly(hubRoot);
  const concepts = ledger.concepts || {};
  const items = readInboxLines(paths.inboxPath);
  const pending = items.filter((x) => x.status !== "curated").length;
  const multiCtx = Object.values(concepts).filter(
    (c) => Array.isArray(c.seen_contexts) && c.seen_contexts.length >= 2
  ).length;
  const authoredLessons = Object.keys(concepts).filter((cid) => {
    const p = path.join(paths.lessonsDir, `${cid}.json`);
    return fs.existsSync(p) && fs.statSync(p).isFile();
  }).length;
  return {
    hub_root: paths.base.replace(/\\/g, "/"),
    visibility_default: ledger.visibility_default || "local_private",
    total_concepts: Object.keys(concepts).length,
    authored_lessons: authoredLessons,
    cross_project_concepts: multiCtx,
    pending_inbox: pending,
    curated_notes: items.length - pending,
  };
}
