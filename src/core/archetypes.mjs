/* ============================================================
   Learn · 学科原型注册表（Course Archetypes · v0.2）
   - 解耦「微积分专用」写死逻辑，统一驱动：
     1. 认知阶段航图（reading-flow.mjs）
     2. 课程首页画布模式与文件夹归类（home-page.mjs / course-page.mjs）
     3. 统一错因诊断标签（drill-stamps.mjs / review-page.mjs）
     4. 未来 Stage 2/3 默认后训练插件预设
   ============================================================ */

export const ERROR_TAGS = [
  { id: "triage", label: "判型/思路错", short: "判型错", desc: "没认出该用哪套定理、模型或数据结构" },
  { id: "concept", label: "概念混淆", short: "概念混", desc: "定义、机制或相似概念记串了" },
  { id: "boundary", label: "边界/前提漏", short: "边界漏", desc: "忽略了收敛条件、空指针、独立性假设或边界情形" },
  { id: "slip", label: "计算/细节手滑", short: "细节滑", desc: "思路对了，但符号、代数变形或语法写错" },
];

export const COURSE_ARCHETYPES = {
  math: {
    id: "math",
    name: "数理建模与计算",
    canvasMode: "calculus",
    stages: [
      { key: "intuition", label: "核心直觉", types: ["tip", "why", "goals"] },
      { key: "method", label: "公式与方法", types: ["formula", "steps", "table"] },
      { key: "example", label: "典型例题", types: ["example"] },
      { key: "pit", label: "高频避坑", types: ["pit", "pitlist"] },
      { key: "drill", label: "自测与速记", types: ["drill", "recap"] },
    ],
  },
  cs: {
    id: "cs",
    name: "编程与数据结构",
    canvasMode: "algo",
    stages: [
      { key: "intuition", label: "问题与直觉", types: ["tip", "why", "goals"] },
      { key: "method", label: "结构与机制", types: ["formula", "steps", "table", "diagram"] },
      { key: "example", label: "代码与推演", types: ["code", "trace", "example"] },
      { key: "pit", label: "边界与避坑", types: ["pit", "pitlist"] },
      { key: "drill", label: "实战与速记", types: ["drill", "recap"] },
    ],
  },
  bio: {
    id: "bio",
    name: "实验与生命科学",
    canvasMode: "calculus",
    stages: [
      { key: "intuition", label: "核心概念", types: ["tip", "why", "goals"] },
      { key: "method", label: "通路与机制", types: ["formula", "steps", "table", "diagram"] },
      { key: "example", label: "实验与案例", types: ["example", "trace"] },
      { key: "pit", label: "易混与避坑", types: ["pit", "pitlist"] },
      { key: "drill", label: "术语与自测", types: ["drill", "recap"] },
    ],
  },
  humanities: {
    id: "humanities",
    name: "语篇与学术写作",
    canvasMode: "linalg",
    stages: [
      { key: "intuition", label: "核心论点", types: ["tip", "why", "goals"] },
      { key: "method", label: "语篇与结构", types: ["formula", "steps", "table", "diagram"] },
      { key: "example", label: "范例与诊改", types: ["example"] },
      { key: "pit", label: "逻辑与避坑", types: ["pit", "pitlist"] },
      { key: "drill", label: "表达与自测", types: ["drill", "recap"] },
    ],
  },
};

export function inferArchetype(course) {
  if (!course) return "math";
  if (course.archetype && COURSE_ARCHETYPES[course.archetype]) return course.archetype;
  const s = `${course.id || ""} ${course.code || ""} ${course.title || ""} ${course.titleEn || ""}`.toLowerCase();
  if (/cs|compsci|algo|data\s*struct|java|python|计算机|算法|数据结构/.test(s)) return "cs";
  if (/bio|chem|neuro|生物|化学|生理/.test(s)) return "bio";
  if (/eap|writ|phil|hist|lit|英语|写作|人文|哲学|历史/.test(s)) return "humanities";
  return "math";
}

export function getArchetype(courseOrId) {
  if (typeof courseOrId === "string" && COURSE_ARCHETYPES[courseOrId]) {
    return COURSE_ARCHETYPES[courseOrId];
  }
  return COURSE_ARCHETYPES[inferArchetype(courseOrId)] || COURSE_ARCHETYPES.math;
}
