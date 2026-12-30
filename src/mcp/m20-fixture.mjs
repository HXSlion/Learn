// 仅供隔离的 MCP 与浏览器回归使用，不读取本机黑板。
import fs from "node:fs";
import path from "node:path";

export function writeSpineFixture(root) {
  const dir = path.join(root, "curated-course");
  fs.mkdirSync(path.join(dir, "lessons"), { recursive: true });
  const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data));
  const stages = ["scope", "architecture", "implementation", "verification", "safety", "evolution"].map((key, i) => ({
    id: `stage${i + 1}-${key}`, chapterId: `ch${i + 1}`, order: i + 1,
    title: `第 ${i + 1} 步 示例`, shortTitle: `示例${i + 1}`, subtitle: "隔离样例", tone: "teal",
  }));
  const conceptStages = { cache: stages[1].id, latency: stages[1].id, metrics: stages[3].id, extra: stages[5].id };
  const concepts = Object.fromEntries(Object.keys(conceptStages).map(id => [id, { id, name: id, visibility: "redacted_public" }]));
  write(path.join(root, "concept-ledger.json"), { concepts });
  write(path.join(dir, "course-map.json"), {
    stages, conceptStages, projectSpecificNotes: [{ conceptId: "extra" }],
    edges: [
      { from: "cache", to: "metrics", type: "prereq", label: "衡量命中率" },
      { from: "metrics", to: "extra", type: "prereq", label: "专项" },
      { from: "missing", to: "cache", type: "prereq", label: "未收录" },
    ],
  });
  const lesson = {
    meta: { title: "缓存机制", dek: "我如何减少重复计算？", minutes: 12 },
    authority: { tier: "community", tierLabel: "工程社区常用", origin: "示例手册",
      standardTerms: ["Cache"], shelfLife: "每年复核", externalUse: "说明实际测量条件" },
    lessonEdges: ["使用场景", "比较数据", "表达结论"].map((label, i) => ({
      from: "sec-0" + (i + 1), to: "sec-0" + (i + 2), label,
    })),
    blocks: [
      { type: "narrative", label: "01 缓存", paragraphs: [{ text: "我使用 Cache 保存{{value}}。",
        glosses: [{ key: "value", label: "结果", body: "已经计算的值。" }] }] },
      { type: "narrative", label: "02 读取", paragraphs: [{ text: "再次读取时，计算访问次数和命中率。" }] },
      { type: "table", label: "03 统计", head: ["日期", "命中率"], rows: [["今天", "90%"], ["昨天", "80%"], ["前天", "70%"]],
        collapsible: true, collapseLabel: "历史数据" },
      { type: "bioOutput", label: "04 练习", subtitle: "我用英文介绍缓存。",
        vocab: [
          { en: "cache", zh: "缓存", tier: "core", def: "保存计算结果。", ref: "gl:value" },
          { en: "hit rate", zh: "命中率", tier: "core", def: "命中占比。", ref: "para:命中率" },
          { en: "access", zh: "访问", tier: "bridge", ref: "para:访问次数" },
        ],
        chunks: [{ en: "cache results", zh: "缓存结果" }, { en: "measure latency", zh: "测量延迟" }],
        sentences: [{ en: "I cache results.", zh: "我缓存结果。", blanks: ["cache"], frame: "I ___ results.", keywords: ["cache"] }] },
    ],
  };
  write(path.join(dir, "lessons", "cache.json"), lesson);
  return lesson;
}
