/** Run node src/verify-bridges.mjs or collect errors alongside verifyCourseGraph. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const read = file => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
const schema = read(new URL("../schema/bridges.schema.json", import.meta.url));
const { address, text, bridge } = schema.definitions;
const banned = /锁死|铁律|秒杀|神技|核武器|毒瘤|封神|一表通杀|压轴|诊疗室|工作台|试演|深挖|基线|三层抽屉|赋能|抓手/;
const matches = (value, rule) => typeof value === "string" && new RegExp(rule.pattern).test(value);
const exactFields = (value, rule) => value && typeof value === "object" && !Array.isArray(value)
  && rule.required.every(key => Object.hasOwn(value, key))
  && Object.keys(value).every(key => Object.hasOwn(rule.properties, key));

function loadCourses(dir) {
  return fs.readdirSync(dir).filter(id => !id.startsWith("_") && fs.existsSync(path.join(dir, id, "course.json")))
    .map(id => read(path.join(dir, id, "course.json")));
}

// 发布前严格核对两端；单课构建时由消费端筛选已安装课程。
export function verifyBridges(rootDir, courses) {
  const dir = path.join(rootDir, "courses");
  const file = path.join(dir, "bridges.json");
  const errors = [];
  try {
    const data = read(file);
    if (!exactFields(data, schema) || data.schemaVersion !== schema.properties.schemaVersion.const || !Array.isArray(data.bridges)) {
      return [`${file} 需要 schemaVersion: 1 和 bridges 数组`];
    }
    const sections = new Set(), graphs = new Map();
    const catalog = courses ?? loadCourses(dir);
    for (const course of catalog instanceof Map ? catalog.values() : Object.values(catalog)) {
      for (const ch of course.chapters) {
        for (const sec of ch.sections) {
          if (sec.status === "published") sections.add(`${course.id}/${ch.id}/${sec.id}`);
        }
      }
      const graph = path.join(dir, course.id, "graph.json");
      if (fs.existsSync(graph)) graphs.set(course.id, new Set(read(graph).nodes.map(n => n.id)));
    }
    const ids = new Set(), pairs = new Set();
    for (const [i, edge] of data.bridges.entries()) {
      const fail = message => errors.push(`${file} $.bridges[${i}] ${message}`);
      if (!exactFields(edge, bridge)) {
        fail(`字段应为 ${bridge.required.join(", ")}`);
        continue;
      }
      const { id, from, to, relation, confidence } = edge;
      if (!matches(id, bridge.properties.id) || ids.has(id)) fail(`无效或重复 id ${id}`);
      ids.add(id);
      if (!bridge.properties.relation.enum.includes(relation)) fail(`无效 relation ${relation}`);
      if (confidence !== bridge.properties.confidence.const) fail("confidence 必须为 verified");
      for (const key of ["label", "reason"]) {
        if (!matches(edge[key], text) || banned.test(edge[key])) fail(`${key} 为空或含禁词`);
      }
      if (!matches(from, address) || !matches(to, address)) {
        fail("from 和 to 必须为 course/chapter/section 地址");
        continue;
      }
      if (from === to || from.split("/")[0] === to.split("/")[0]) fail(`自环或同课连接 ${from} → ${to}`);
      // 一条桥已在两端呈现，反向重录也会产生重复入口。
      const pair = [from, to].sort().join("|");
      if (pairs.has(pair)) fail(`重复边 ${from} → ${to}`);
      pairs.add(pair);
      for (const endpoint of [from, to]) {
        const graph = graphs.get(endpoint.split("/")[0]);
        if (!sections.has(endpoint)) fail(`course.json 中没有已发布小节 ${endpoint}`);
        else if (graph && !graph.has(endpoint)) fail(`graph.json 中没有节点 ${endpoint}`);
      }
    }
  } catch (error) {
    errors.push(`${file} 校验失败：${error.message}`);
  }
  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const errors = verifyBridges(root);
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else {
    const { bridges } = read(path.join(root, "courses/bridges.json"));
    for (const { from, to } of bridges) console.log(`✓ ${from} → ${to}`);
    console.log(`Bridges OK · ${bridges.length} bridges · ${bridges.length * 2} endpoints`);
  }
}
