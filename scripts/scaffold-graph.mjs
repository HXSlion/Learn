/** Usage: node scripts/scaffold-graph.mjs <courseId> [--out <path>] [--force] */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { blockFingerprint, readCourseSources, validateGraph } from "../src/verify-graph.mjs";

const courses = fileURLToPath(new URL("../courses/", import.meta.url));
const interactive = new Set(["diagram", "codeDissect", "trace", "premiseTest", "labControl", "proofSteps", "bioVisual", "redPen"]);
const closing = new Set(["bioOutput", "drill", "recap", "glossary"]);
const labels = { concept: "概念与叙事", interaction: "互动与推演", review: "练习与回顾" };

function splitBlocks(blocks) {
  const groups = [], counts = {};
  blocks.forEach((block, i) => {
    const kind = closing.has(block.type) ? "review" : interactive.has(block.type) ? "interaction" : "concept";
    if (groups.at(-1)?.kind !== kind) {
      counts[kind] = (counts[kind] ?? 0) + 1;
      const title = block.title || block.docTitle || labels[kind];
      groups.push({ id: `${kind}-${counts[kind]}`, title, blockIndices: [], kind, fingerprints: [] });
    }
    groups.at(-1).blockIndices.push(i);
    groups.at(-1).fingerprints.push(blockFingerprint(block));
  });
  return groups;
}

// Initial suggestions only. Once published, keep the reviewed keys across edits.
function suggestKey(english, sec, used) {
  const words = english.toLowerCase().replace(/^(ch\d+|lab\s*\d+)[^·]*·\s*/i, "")
    .match(/[a-z][a-z0-9]*/g) ?? [];
  const stem = words.filter(w => !/^(a|an|and|the|of|in|to|for|with|or|on)$/.test(w)).slice(0, 4).join("-")
    || "section-" + sec.id.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  let key = stem;
  for (let k = 2; used.has(key) || key === "constructor" || key === "prototype"; k++) key = `${stem}-${k}`;
  used.add(key);
  return key;
}

function inScope(chapter, exam, chapters) {
  const title = `${exam.shortTitle ?? ""} ${exam.title ?? ""}`;
  const weeks = title.match(/\bW(\d+)\s*[-–—~至]\s*W?(\d+)/i);
  if (weeks && /^w\d+$/i.test(chapter.id)) {
    const week = Number(chapter.id.slice(1));
    return week >= Number(weeks[1]) && week <= Number(weeks[2]);
  }
  const pair = title.match(/第\s*(\d+)\s*[&和、]\s*(\d+)\s*章/);
  if (pair && /^ch\d+$/i.test(chapter.id)) return pair.slice(1).includes(chapter.id.slice(2));
  return !exam.afterChapter || chapters.indexOf(chapter) <= chapters.findIndex(ch => ch.id === exam.afterChapter);
}

function scaffold({ course, contents, exams }) {
  const { chapters, id: courseId } = course;
  const groups = chapters.map((ch, order) => ({
    id: ch.id, chapterId: ch.id, title: ch.title, subtitle: ch.titleEn ?? "", order, tone: "accent"
  }));
  const milestones = [...exams].map(([id, e]) => ({
    id, title: e.shortTitle || e.title, afterGroup: e.afterChapter ?? chapters.at(-1).id,
    href: `exam-${id}.html`, scope: id
  })).sort((a, b) => groups.findIndex(g => g.id === a.afterGroup) - groups.findIndex(g => g.id === b.afterGroup));
  const nodes = [], edges = [], used = new Set();
  for (const ch of chapters) {
    let previous;
    for (const sec of ch.sections ?? []) {
      if (sec.status !== "published") continue;
      const key = `${ch.id}/${sec.id}`, content = contents.get(key);
      if (!content?.blocks?.length) throw new Error(`${courseId}/${key}/content.json 缺少已发布内容 blocks`);
      const subtitle = sec.titleEn || content.meta?.titleEn || "";
      const lab = /^(?:lab\b|实验\s*\d)/i.test(sec.title) || /^lab\b/i.test(subtitle) ||
        content.blocks.some(b => b.type === "labControl");
      const short = sec.title.replace(/^Lab\s*\d+\s*专题[：:]\s*/i, "").split(/[：:]/)[0].trim() || sec.title;
      const shortTitle = [...short].length > 24 ? [...short].slice(0, 23).join("") + "…" : short;
      const node = {
        id: `${courseId}/${key}`, nodeId: suggestKey(subtitle, sec, used),
        secId: sec.id, chapterId: ch.id, groupId: ch.id, kind: lab ? "lab" : "lesson",
        shortTitle, subtitle, summary: content.meta?.dek || sec.title,
        examScope: milestones.filter(e => inScope(ch, exams.get(e.id), chapters)).map(e => e.scope),
        tags: [], blocks: splitBlocks(content.blocks),
        evidence: { examRefs: [], requiredDrill: content.blocks.some(b => b.type === "drill") }
      };
      nodes.push(node);
      if (previous) {
        edges.push({
          id: `e-${previous.secId}-${sec.id}`, from: previous.id, to: node.id, type: "prereq",
          label: lab ? "实验应用" : "本章衔接", reason: `从「${previous.shortTitle}」进入「${shortTitle}」`, weight: 1
        });
      }
      if (!lab) previous = node;
    }
  }
  const now = new Date();
  const updatedAt = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  return { schemaVersion: 1, courseId, title: `${course.code ?? course.title} 知识星图`,
    updatedAt, groups, nodes, edges, exams: milestones };
}

function main([id, ...args]) {
  const usage = "node scripts/scaffold-graph.mjs <courseId> [--out <path>] [--force]";
  if (!id || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id)) throw new Error(usage);
  const dir = path.join(courses, id);
  let output, force = false;
  while (args.length) {
    const flag = args.shift();
    if (flag === "--force") force = true;
    else if (flag === "--out" && !output && args[0] && !args[0].startsWith("--")) output = args.shift();
    else throw new Error(usage);
  }
  const target = path.resolve(output ?? path.join(dir, "graph.json"));
  if (!force && fs.existsSync(target)) throw new Error(`${target} 已存在。请用 --out 另存，确认覆盖才加 --force`);
  const sources = readCourseSources(dir);
  const graph = scaffold(sources);
  const errors = validateGraph(graph, sources, target);
  if (errors.length) throw new Error(errors.join("\n"));
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(graph, null, 2) + "\n", { flag: force ? "w" : "wx" });
  console.log(`${target} · ${graph.groups.length} groups · ${graph.nodes.length} nodes · ${graph.edges.length} edges · ${graph.exams.length} exams`);
  console.log("TODO 核对永久 nodeId、短标题、摘要、考纲与块标题。逐条确认章内先修，删除仅按顺序连接的边，补跨章因果与实验依据。");
}

try { main(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 1; }
