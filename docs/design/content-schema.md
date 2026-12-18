# Learn · Harness 学案与考前训练场 JSON 编排规范（v1.0）

本规范定义 Learn 平台全部内容 JSON 的确定性数据结构，并由 [verify-schema.mjs](../../src/verify-schema.mjs) 在 `npm run verify` 第一关强制拦截。面向未来 **DeepSeek / Flash 级高性价比模型自动生成学案** 时，直接将本文档作为 System Prompt 契约即可保证生成产物零结构崩坏。

---

## 1. 课程骨架 `courses/<id>/course.json`

| 字段 | 必填 | 约束说明 |
| :--- | :---: | :--- |
| `id` | 是 | 必须与目录名完全一致（如 `math206`） |
| `code` | 推荐 | 展示编号（如 `MATH 206`） |
| `title` / `titleEn` | 是 / 推荐 | 中英文课程名 |
| `archetype` | 推荐 | `math` / `cs`（影响阶段航图默认命名） |
| `canvasMode` | 可选 | `calculus` \| `linalg` \| `prob` \| `algo` |
| `chapters[]` | 是 | 每章含唯一 `id`、`title`、`sections[]`；每节含唯一 `id`、`title`、`status` (`published` \| `planned`) |

---

## 2. 学案内容 `courses/<id>/<ch>/<sec>/content.json`

顶层字段：
- `meta`（必填）：`{ title, titleEn?, dek?, minutes?, drills?, prereq? }`
- `livingFigure`（可选 L3 插件）：`{ preset, insertAfterBlock?, label?, title?, ...params }`
  - 合法 `preset` 白名单：`euler` \| `orthogonal` \| `riemann` \| `prob-bayes` \| `prob-binom` \| `prob-normal`
- `formulaAnatomy`（可选 L3 插件）：`{ insertAfterBlock?, label?, heading?, sub?, tokens: [{ type: "part", id, idx, sem: "in"|"op"|"out", roleLabel, latex, tag, title, desc, ex? } | { type: "op", text? | latex? }], peeks?: [{ label, kicker?, title, latex?, desc }] }`（至少 2 个 `type: "part"` 零件）
- `blocks[]`（必填，非空数组）：仅允许以下 **15 种** `type`：

| `type` | 必填字段 | 可选字段与教学用途 |
| :--- | :--- | :--- |
| `tip` | `text` | `label`；一句话锚定整节第一性原理 |
| `why` | `text` | `label`, `title`, `sub`；建立几何/物理/工程直觉 |
| `goals` | `items[]` | `label`；本节达成清单 |
| `formula` | `title` + (`latex` \| `text`) | `label`, `latex2`, `warn`, `memory: { tag, prompt, answer, warn }` |
| `steps` | `steps: [{ b, text }]` | `label`, `title`；解题流水线 |
| `example` | (`stem` \| `latex` \| `code`) + `answer: [{ b, text }]` | `label`, `answerLatex[]`, `verify`；自动适配 3 阶防剧透卡片与草稿纸 |
| `pit` | `title`, `text` | `label`, `sub`；单点高危误区 |
| `pitlist` | `items: [{ title, text }]` | `label`, `title`；多坑清单 |
| `drill` | `items: [{ q, a }]` | `label`, `title`；闭卷自测，自动入库 `review.html` 解题轨 |
| `table` | `head[]`, `rows[][]` | `label`, `title`, `text`, `note`；**每行列数必须与 `head` 严格相等** |
| `recap` | `items[]` | `label`, `title`；一页带走速记 |
| `glossary` | `items: [{ term, def }]` | `label`, `title`, 每项可选 `prompt`, `latex`, `warn`；自动入库 FSRS 记忆轨 |
| `code` | `code` | `lang`, `langLabel`, `highlightLines[]`, `compare: { lang, label, code, note }` |
| `trace` | `code`, `steps: [{ line, stack?, heap?, out?, note? }]` | `line` 必须在 `1..代码总行数` 内 |
| `diagram` | `nodes: [{ id, title, col, row, sub?, tone?, detail? }]` | `edges: [{ from, to, label? }]`；所有 `from`/`to` 必须指向存在的 `node.id` |

### 排版与数学书写防呆红线（供模型遵循）
1. **穿插低密度节奏**：每讲完 1–2 个核心块，立刻穿插一道 3 阶防剧透 `example`；每节配 8 道闭卷 `drill` 与精选 `glossary` / `memory`。
2. **LaTeX 规范**：行内公式用 `$...$`（JSON 内反斜杠双写 `\\frac`）；正文里严禁出现孤立单个 `*`（乘号用 `\\times` 或 `×`），行内代码用反引号 `` `code` ``。
3. **零廉价 Emoji**：所有文案禁止使用彩色 emoji（平台由统一 2px 线性 SVG 图标库接管）。
4. **展示公式单行防横滚红线**：`formula.latex` / `latex2` 每条单行视觉宽度上限 **68 字符**（由 `verify-schema.mjs` 强制门禁）。凡包含 ≥2 个并列等式或条件大括号的长式，必须用 `\begin{gathered}` 或 `\begin{aligned}` 配合 `\\ ` 断成 2–3 行居中叠放，确保桌面端零公式横向滚动条。

---

## 3. 考前冲刺与 L1–L3 分级盲测 `courses/<id>/exam-*.json`

| 字段 | 必填 | 约束说明 |
| :--- | :---: | :--- |
| `id`, `title` | 是 | 输出文件名 `exam-<id>.html` |
| `wall[]` | 是 | `{ name, sec, href?, fx \| code, pit, sig }` |
| `decisionTree` | 是 | 必须含 `root` 节点；每项 `opts[]` 必须指向存在的 `next` 或给出终结 `res` |
| `sprint[]` | 是 | `{ id, sec, prompt?, tex \| code, opts[], ansIdx, exp }`，`ansIdx` 不可越界 |
| `coding[]` | 可选 | CS 站内手写代码题：`{ id, title, sec, prompt, starter, rubric[], solution, complexity? }` |
| `graded[]` | 可选 | **L1–L3 分级盲测实战题**：`{ id, level: "L1"\|"L2"\|"L3", sec, skill?, title, stem, hint1?, hint2?, ans, pit? }` |
| `checks[]` | 推荐 | 考前 60 秒安检项：`{ id, text }` |
