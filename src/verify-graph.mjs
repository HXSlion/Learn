/** Graph gate. Run node src/verify-graph.mjs [courseId] or collect errors via verifyCourseGraph. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { layoutGraph } from "./core/graph-layout.mjs";

const courses = fileURLToPath(new URL("../courses/", import.meta.url));
const read = file => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
const schema = read(new URL("../schema/graph.schema.json", import.meta.url));
// docs/design/pedagogy-and-craft-constitution.md §3 (also checked by verify-schema).
const banned = /锁死|铁律|秒杀|神技|核武器|毒瘤|封神|一表通杀|压轴|诊疗室|工作台|试演|深挖|基线|三层抽屉|赋能|抓手/;
const show = value => JSON.stringify(value) ?? "<missing>";
const ids = values => [...values].join(", ") || "（空）";

export function blockFingerprint(block) {
  const title = block.title || block.docTitle || block.label || block.type;
  return createHash("sha256").update(String(title), "utf8").digest("hex").slice(0, 10);
}

export function readCourseSources(courseDir, courseJson, contentMap, examMap) {
  const course = courseJson ?? read(path.join(courseDir, "course.json"));
  const contents = new Map(), exams = new Map();
  const provided = contentMap && new Map(contentMap instanceof Map ? contentMap : Object.entries(contentMap));
  for (const ch of course.chapters) {
    for (const sec of ch.sections ?? []) {
      if (sec.status !== "published") continue;
      const key = `${ch.id}/${sec.id}`;
      const file = path.join(courseDir, ch.id, sec.id, "content.json");
      const content = provided ? provided.get(key) ?? provided.get(sec.id) ?? provided.get(`${course.id}/${key}`)
        : fs.existsSync(file) ? read(file) : undefined;
      contents.set(key, content);
    }
  }
  if (examMap) {
    for (const [key, exam] of examMap instanceof Map ? examMap : Object.entries(examMap)) {
      exams.set(exam.id ?? key, exam);
    }
  } else {
    for (const name of fs.readdirSync(courseDir).filter(f => /^exam-.*\.json$/.test(f)).sort()) {
      const exam = read(path.join(courseDir, name));
      exams.set(exam.id ?? name.slice(5, -5), exam);
    }
  }
  return { course, contents, exams };
}

// The project has no schema runtime dependency. Interpret only the keywords
// used by graph.schema.json, including the lesson/lab conditional.
function checkShape(value, rule, at, fail) {
  if (rule.$ref) return checkShape(value, schema.definitions[rule.$ref.split("/").pop()], at, fail);
  const kind = Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  if (rule.type && (rule.type === "integer" ? !Number.isSafeInteger(value) : kind !== rule.type)) {
    return fail(at, value, `请填写 ${rule.type}`);
  }
  if ("const" in rule && value !== rule.const) fail(at, value, `请使用 ${show(rule.const)}`);
  if (rule.enum && !rule.enum.includes(value)) fail(at, value, `可选 ${ids(rule.enum)}`);
  if (kind === "string") {
    if (rule.pattern && !new RegExp(rule.pattern).test(value)) fail(at, value, `应匹配 ${rule.pattern}`);
    if (rule.format === "date" && new Date(value).toJSON()?.slice(0, 10) !== value) fail(at, value, "使用有效日期 YYYY-MM-DD");
    if ([...value].length > rule.maxLength) fail(at, value, `标题过长，请精简至 ${rule.maxLength} 字以内`);
    const word = value.match(banned)?.[0];
    if (word && !at.startsWith("$.userOverlay.notes")) fail(at, value, `删除禁用词「${word}」，直接写知识点或动作`);
  }
  if (kind === "number" && (!Number.isFinite(value) || value < rule.minimum || value > rule.maximum)) {
    fail(at, value, `使用 ${rule.minimum ?? "-∞"}..${rule.maximum ?? "∞"} 内的有限数字`);
  }
  if (kind === "array") {
    if (value.length < rule.minItems) fail(at, value, `至少填写 ${rule.minItems} 项`);
    const seen = new Set();
    value.forEach((item, i) => {
      if (rule.uniqueItems && seen.has(item)) fail(`${at}[${i}]`, item, "删除重复项");
      seen.add(item);
      if (rule.items) checkShape(item, rule.items, `${at}[${i}]`, fail);
    });
  }
  if (kind !== "object") return;
  if (rule.if?.properties.kind.enum.includes(value.kind)) checkShape(value, rule.then, at, fail);
  for (const key of rule.required ?? []) {
    if (!Object.hasOwn(value, key)) fail(`${at}.${key}`, undefined, `补齐必填字段 ${key}`);
  }
  for (const [key, child] of Object.entries(value)) {
    const p = /^[A-Za-z_]\w*$/.test(key) ? `${at}.${key}` : `${at}[${show(key)}]`;
    if (rule.propertyNames) checkShape(key, rule.propertyNames, p, fail);
    const childRule = Object.hasOwn(rule.properties ?? {}, key) ? rule.properties[key] : rule.additionalProperties;
    if (childRule === false) fail(p, child, `删除未知字段，可选 ${ids(Object.keys(rule.properties))}`);
    else if (childRule) checkShape(child, childRule, p, fail);
  }
}

function unique(seen, value, at, fail) {
  if (seen.has(value)) fail(at, value, `与 ${seen.get(value)} 重复，请使用唯一值`);
  else seen.set(value, at);
}

function checkBlocks(node, at, content, fail) {
  if (!content?.blocks?.length) return fail(at + ".secId", node.secId, "恢复该已发布节的 content.json 和非空 blocks");
  const blocks = content.blocks, seen = new Map(), owners = new Map();
  node.blocks.forEach((group, i) => {
    const p = `${at}.blocks[${i}]`;
    unique(seen, group.id, p + ".id", fail);
    const fp = group.fingerprints ?? [];
    if (fp.length && fp.length !== group.blockIndices.length) {
      fail(p + ".fingerprints", fp, `按 blockIndices 顺序填写 ${group.blockIndices.length} 个指纹`);
    }
    group.blockIndices.forEach((index, j) => {
      const pos = `${p}.blockIndices[${j}]`;
      if (index >= blocks.length) return fail(pos, index, `索引越界，范围 0..${blocks.length - 1}`);
      const prior = owners.get(index);
      if (prior && !group.shared && !prior.shared) fail(pos, index, `已归属 ${prior.at}，移除重复或显式设 shared=true`);
      if (!group.shared || !prior) owners.set(index, { at: pos, shared: group.shared });
      if (fp.length) {
        const expected = blockFingerprint(blocks[index]);
        if (fp[j] !== expected) fail(`${p}.fingerprints[${j}]`, fp[j], `原块 ${index} 标题漂移，请核对映射后使用 ${expected}`);
      }
    });
  });
  const missing = blocks.map((_, i) => i).filter(i => !owners.has(i));
  if (missing.length) fail(at + ".blocks", [...owners.keys()], `补齐未覆盖的原块 ${ids(missing)}`);
}

function checkEdges(nodes, edges, courseId, fail) {
  const outgoing = new Map([...nodes.keys()].map(id => [id, []]));
  const roots = new Set(nodes.keys()), seen = new Map(), pairs = new Map(), degree = new Map();
  for (const [e, at] of edges) {
    unique(seen, e.id, at + ".id", fail);
    unique(pairs, e.from + " → " + e.to, at, fail);
    if (e.from === e.to) fail(at + ".to", e.to, "禁止自环，请改为其他节点");
    if (e.externalRef && (![e.from, e.to].includes(e.externalRef) || e.externalRef.startsWith(courseId + "/"))) {
      fail(at + ".externalRef", e.externalRef, "填写跨课端点的完整地址，课内边删除此字段");
    }
    for (const key of ["from", "to"]) {
      if (!nodes.has(e[key]) && e[key] !== e.externalRef) fail(at + "." + key, e[key], `悬空端点，可选 ${ids(nodes.keys())}`);
    }
    degree.set(e.from, (degree.get(e.from) ?? 0) + 1);
    if (degree.get(e.from) > 6) fail(at + ".from", e.from, `出度 ${degree.get(e.from)}，只保留最多 6 条直接因果边`);
    if (e.type === "prereq" && nodes.has(e.from) && nodes.has(e.to)) {
      outgoing.get(e.from).push({ to: e.to, at });
      roots.delete(e.to);
    }
  }
  if (!roots.size) fail("$.nodes", [], "至少保留一个无课内 prereq 入边的入口");
  // Explicit DFS stack avoids recursion limits and preserves the complete cycle.
  const done = new Set(), active = new Map(), stack = [];
  function visit(id) {
    active.set(id, stack.length);
    stack.push({ id, cursor: 0 });
  }
  for (const id of nodes.keys()) {
    if (done.has(id)) continue;
    visit(id);
    while (stack.length) {
      const head = stack.at(-1);
      const edge = outgoing.get(head.id)[head.cursor++];
      if (!edge) {
        done.add(head.id);
        active.delete(head.id);
        stack.pop();
      } else if (active.has(edge.to)) {
        const cycle = stack.slice(active.get(edge.to)).map(n => n.id).concat(edge.to);
        fail(edge.at + ".to", edge.to, `prereq 成环 ${cycle.join(" → ")}，删除或纠正先修关系`);
      } else if (!done.has(edge.to)) visit(edge.to);
    }
  }
}

function checkGeometry(graph, nodes, fail) {
  for (const mode of ["week", "tree"]) {
    const layout = layoutGraph(graph, { mode });
    checkLayout(layout, nodes, (at, value, fix) => fail(at, value, `[${mode}] ${fix}`));
  }
}

// Subdivide each cubic until its control hull is outside the card or
// below 0.01 world units. This also catches short intersections near a bend.
function hitsCard([a, b, c, d], card) {
  const xs = [a.x,b.x,c.x,d.x], ys = [a.y,b.y,c.y,d.y];
  const x = Math.min(...xs), right = Math.max(...xs), y = Math.min(...ys), bottom = Math.max(...ys);
  if (right <= card.x || x >= card.x + card.w || bottom <= card.y || y >= card.y + card.h) return false;
  if (right - x < .01 && bottom - y < .01) return true;
  const mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  const ab = mid(a,b), bc = mid(b,c), cd = mid(c,d), abc = mid(ab,bc), bcd = mid(bc,cd), m = mid(abc,bcd);
  return hitsCard([a, ab, abc, m], card) || hitsCard([m, bcd, cd, d], card);
}

function checkLayout(layout, nodes, fail) {
  const { mode, width, height, groups, nodes: cards, edges, conflicts, exams, branches } = layout;
  const inside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const world = { x: 0, y: 0, w: width, h: height };
  const finitePoint = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
  const validBox = b => finitePoint(b) && [b.w, b.h].every(v => Number.isFinite(v) && v > 0);
  if (!validBox(world)) fail("$", world, "画布宽高必须为正有限数");
  if (cards.length !== nodes.size) fail("$.nodes", cards.length, "检查遗漏的节点");
  if (mode === "tree" && groups.length) fail("$.groups", groups.length, "知识树不应保留周次组框");
  for (const b of [...groups, ...branches, ...exams]) {
    if (!validBox(b) || !inside(b, world) || (b.anchor && !finitePoint(b.anchor))) {
      fail("$", b.id, "组框、分支或里程碑越界，检查坐标及宽高");
    }
  }
  for (const e of edges) {
    const coords = e.path.replace(/[MC]/g, " ").trim().split(/\s+/).map(Number);
    if (!coords.every(Number.isFinite) || !finitePoint(e.labelPos) || (e.via && !e.via.every(finitePoint))) {
      fail("$.edges", e.id, "检查连线路径与标签坐标");
      continue;
    }
    if (coords.length < 8 || (coords.length - 2) % 6) {
      fail("$.edges", e.id, "路径应为 M 后接三次贝塞尔曲线");
      continue;
    }
    for (const card of cards) {
      if (card.id === e.from || card.id === e.to) continue;
      for (let i = 0; i + 7 < coords.length; i += 6) {
        const points = [i,i+2,i+4,i+6].map(j => ({ x: coords[j], y: coords[j+1] }));
        if (!hitsCard(points, card)) continue;
        fail("$.edges", e.id, "连线穿过第三方节点 " + card.id);
        break;
      }
    }
  }
  for (const { id, other, offset } of conflicts) {
    fail(`$.userOverlay.positions[${show(id)}]`, offset, `${other ? "节点重叠 " + other : "超出组框安全范围"}，减小或清除偏移`);
  }
  for (const [i, card] of cards.entries()) {
    const group = mode === "week" ? groups.find(g => g.id === card.groupId) : world;
    const p = nodes.get(card.id);
    if (!validBox(card) || !group || !inside(card, group) || !inside(card, world) ||
        !Object.values(card.ports).every(finitePoint)) fail(p, card.id, "节点或端口坐标无效、越界，检查分层和偏移");
    for (let j = 0; j < i; j++) {
      const b = cards[j];
      if (card.x < b.x + b.w && card.x + card.w > b.x && card.y < b.y + b.h && card.y + card.h > b.y) {
        fail(p, card.id, `与 ${b.id} 节点重叠，检查偏移和分层`);
      }
    }
  }
}

export function validateGraph(graph, { course, contents, exams }, file = "graph.json") {
  const errors = [];
  const fail = (at, value, fix) => errors.push(`${file} ${at} 观测=${show(value)} → ${fix}`);
  checkShape(graph, schema, "$", (at, value, fix) => {
    if (/\.(from|to)$/.test(at) && Array.isArray(graph.nodes)) {
      fix += `，候选端点 ${ids(graph.nodes.map(n => n?.id).filter(Boolean))}`;
    }
    fail(at, value, fix);
  });
  if (errors.length) return errors;
  if (graph.courseId !== course.id) fail("$.courseId", graph.courseId, `应为 ${course.id}`);
  const chapters = new Set(course.chapters.map(ch => ch.id));
  const groups = new Map(), nodes = new Map(), stable = new Map(), covered = new Set();
  graph.groups.forEach((g, i) => {
    unique(groups, g.id, `$.groups[${i}].id`, fail);
    if (!chapters.has(g.chapterId)) fail(`$.groups[${i}].chapterId`, g.chapterId, `可选 ${ids(chapters)}`);
  });
  const examIds = new Map();
  graph.exams.forEach((exam, i) => {
    const p = `$.exams[${i}]`;
    unique(examIds, exam.id, p + ".id", fail);
    const source = exams.get(exam.id);
    if (!source) fail(p + ".id", exam.id, `读取 exam-*.json，可选 ${ids(exams.keys())}`);
    if (exam.href !== `exam-${exam.id}.html`) fail(p + ".href", exam.href, `使用 exam-${exam.id}.html`);
    const group = graph.groups.find(g => g.id === exam.afterGroup);
    if (!group || (source?.afterChapter && group.chapterId !== source.afterChapter)) {
      const choices = graph.groups.filter(g => !source?.afterChapter || g.chapterId === source.afterChapter);
      fail(p + ".afterGroup", exam.afterGroup, `与考试 afterChapter 对齐，可选 ${ids(choices.map(g => g.id))}`);
    }
  });
  const scopes = new Set(graph.exams.map(e => e.scope));
  // 证据只引用试卷中显式声明的题号，跨卷同名题无法唯一映射到账本。
  const questionIds = new Map();
  for (const exam of exams.values()) {
    for (const kind of ["sprint", "coding", "graded"]) {
      for (const { id } of exam[kind] || []) {
        if (id) questionIds.set(id, (questionIds.get(id) || 0) + 1);
      }
    }
  }
  const overlay = graph.userOverlay ?? {};
  const entries = (items, p) => (items ?? []).map((item, i) => [item, `${p}[${i}]`]);
  const allNodes = [...entries(graph.nodes, "$.nodes"), ...entries(overlay.customNodes, "$.userOverlay.customNodes")];
  for (const [n, at] of allNodes) {
    unique(nodes, n.id, at + ".id", fail);
    unique(stable, n.nodeId, at + ".nodeId", fail);
    n.evidence?.examRefs?.forEach((ref, i) => {
      if (questionIds.get(ref) !== 1) fail(`${at}.evidence.examRefs[${i}]`, ref, "使用本课 exam-*.json 中唯一的判型、编程或分级题 ID");
    });
    if (at.startsWith("$.userOverlay") && n.kind !== "custom") fail(at + ".kind", n.kind, "覆盖层节点请使用 custom");
    const group = graph.groups.find(g => g.id === n.groupId);
    if (!group || group.chapterId !== n.chapterId) {
      fail(at + ".groupId", n.groupId, `按 chapterId 选择分组 ${ids(graph.groups.filter(g => g.chapterId === n.chapterId).map(g => g.id))}`);
    }
    if (!chapters.has(n.chapterId)) fail(at + ".chapterId", n.chapterId, `可选 ${ids(chapters)}`);
    const key = `${n.chapterId}/${n.secId ?? n.id.split("/")[2]}`;
    if (n.id !== `${course.id}/${key}`) fail(at + ".id", n.id, `使用 ${course.id}/${key}`);
    n.examScope?.forEach((scope, i) => {
      if (!scopes.has(scope)) fail(`${at}.examScope[${i}]`, scope, `可选 ${ids(scopes)}`);
    });
    if (n.kind !== "lesson" && n.kind !== "lab") continue;
    if (!contents.has(key)) {
      fail(at + ".secId", n.secId, `仅允许已发布节，候选 chapterId/secId 为 ${ids(contents.keys())}`);
      continue;
    }
    covered.add(key);
    checkBlocks(n, at, contents.get(key), fail);
  }
  for (const key of contents.keys()) {
    if (!covered.has(key)) fail("$.nodes", [...covered], `缺少已发布节，请补 lesson/lab ${course.id}/${key}`);
  }
  for (const id of Object.keys(overlay.positions ?? {})) {
    if (!nodes.has(id)) fail(`$.userOverlay.positions[${show(id)}]`, id, `可选 ${ids(nodes.keys())}`);
  }
  checkEdges(nodes, [...entries(graph.edges, "$.edges"), ...entries(overlay.customEdges, "$.userOverlay.customEdges")], course.id, fail);
  if (!errors.length) checkGeometry(graph, nodes, fail);
  return errors;
}

/** Synchronous string[] result. A missing graph opts the course out. */
export function verifyCourseGraph(courseDir, courseJson, contentMap, examMap) {
  const file = path.join(courseDir, "graph.json");
  if (!fs.existsSync(file)) return [];
  try {
    return validateGraph(read(file), readCourseSources(courseDir, courseJson, contentMap, examMap), file);
  } catch (error) {
    return [`${file} $ 观测=${show(error.message)} → 检查 JSON 语法、课程目录与数据文件`];
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [id] = process.argv.slice(2);
  const available = fs.readdirSync(courses).filter(name => !name.startsWith("_") && fs.existsSync(path.join(courses, name, "course.json")));
  if (id && !available.includes(id)) {
    console.error(`courses/course.json $.id 观测=${show(id)} → 可选 ${ids(available)}`);
    process.exitCode = 1;
  } else {
    let checked = 0;
    for (const name of id ? [id] : available) {
      const dir = path.join(courses, name);
      if (!fs.existsSync(path.join(dir, "graph.json"))) continue;
      const errors = verifyCourseGraph(dir);
      checked++;
      if (errors.length) {
        console.error(errors.join("\n"));
        process.exitCode = 1;
      }
    }
    if (!process.exitCode) console.log(`Graph OK · ${checked} checked (courses without graph.json skipped)`);
  }
}
