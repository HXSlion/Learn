---
name: learn-pedagogy-retro
description: >-
  Source-grounded interactive lesson craft, concise ADR recording, session
  retrospectives, and agent-readable doc hygiene for Learn. Use when authoring
  new course waves/lessons (e.g., BIOL 110 Wave 2), logging major architectural
  decisions after /grill-me, or refining .agents/skills/ and docs/ at the end
  of a milestone.
---

# 教学编排、决策沉淀与 Skill 进化规范（learn-pedagogy-retro）

> 本土蒸馏自 `mattpocock/skills` 的 `teach` + `grill-with-docs` + `retro` + `writing-for-agents`，直接锚定 Learn 的双轨学案范式与 `docs/design/pedagogy-and-craft-constitution.md`。

## 1. 一手源交互步进教学心法（Distilled from `teach`）
制作新学案（如 BIOL 110 Wave 2 或新学科）时，与 `docs/design/pedagogy-and-craft-constitution.md` 协同遵守：
1. **先锚定一手真材**：所有定义、机制、公式与考法必须直接对齐课程 Syllabus、原版教材、讲义 PDF 或真题骨架，绝不凭空编造泛泛口水话。
2. **直觉先于符号，小步可验证**：先用生活化/视觉类比打通「为什么长这样」，再引出双语术语与形式定义；每讲完 1 个核心机制，紧跟 1 处可交互核对点（节点图、遮名自测、反例辨析或双语输出句型），让学生边读边验证而非被动吞整页文字。
3. **拒绝空泛黑话**：严禁“5 条铁律”“锁死”“xx 诊疗室”等堆砌辞藻；多用人话把因果链讲透，宁可多写两句解释清楚，也绝不生硬缩写。
4. **复用主站双轨外壳**：严禁另起炉灶造并行 HTML 模板，全部通过 `courses/<id>/` JSON + 主站插件槽生成。

## 2. 极简 ADR 决策沉淀（Distilled from `grill-with-docs`）
每当 `/grill-me` 拍板一项**架构级不可逆决策**（例如换底层视口模型、定单层容器规范、调整插件分层）时：
- **不新开零散 ADR 文件夹**，直接在 `docs/design/pedagogy-and-craft-constitution.md` 追加 **1 条 2–4 行极简摘要**：写明「选了什么 + 否决了什么 + 关键二阶约束」，防止未来 `/compact` 后反复推翻重来。

## 3. 里程碑复盘与面向 AI 的文档瘦身（Distilled from `retro` & `writing-for-agents`）
在每轮大里程碑结束或修改 `.agents/skills/` / `docs/` 时执行：
1. **3 分钟 `retro`**：只提炼本轮**真实反复踩过的 1–3 个摩擦点**，每个转化为 1 条可执行门禁或 Skill 规则，不写流水账。
2. **指针化与高信噪比（Writing for Agents）**：
   - 单个 `SKILL.md` 严格控制在 **<= 90 行**；
   - 写具体文件路径、命令与可机器核验的硬约束，删除空洞形容词与重复背景；
   - 新引入任何外部方法论前，必须**去框架化蒸馏**并确认与现有 5 个本土 Skill 零职责重叠。

## 4. 科学配图与减法视觉工艺（Distilled from `demolab/research-visuals`）
所有学科可视化必须同时满足 **16 套日夜主题 × 主动回忆（`sci-mask` / 三态锚点）× A4 双栏打印 × 0 外部依赖离线包**：
1. **三轨严格路由（禁止错配）**：
   - **数据表 / 规格对比** → 原生 HTML 表格（严禁光栅化为图片）。
   - **机理流程 / 定量图 / 分子极性与化学计量** → `src/core/svg-primitives.mjs` 语义变量矢量 SVG（0 KB、可 `sci-mask` 遮名自测、过 `auditSvgString` 硬闸门）；复杂构图可先用 Nano Banana 3 出草图找视觉比例，但最终成品必须由代码重建，**严禁把静态 2× PNG 或硬编码色值 AI SVG 直接塞进学案**。
   - **3D 空间形态 / 剖面解剖 / 地理与历史地图**（每门课限 3–5 张锚点大图）→ `bio-plate` + **`cutout: true`** 透明抠图模式。
2. **减法去框与实色光晕（Subtractive Craft）**：
   - 矢量 SVG 次级标注优先用 `sciHaloLabel()`（`paint-order: stroke fill` 主题自适应底光晕 + `tabular-nums`）替代满屏圆角小框，解放横向留白并防小屏溢出。
   - 透明 `bio-plate` 采用留白区**极细引线 + 无盒双语文字 + 实色光晕**，并保留 `直读标注 / 仅编号 / 纯净图` 三态与 `pan-zoom` 联动。
3. **透明底二阶硬约束与 Alpha 门禁（`src/verify-assets.py`）**：
   - 严禁入库未压缩的 1–2 MB 原始 RGBA PNG，也**严禁靠单图手调 RGB 亮度阈值强抠**含浅灰细箭头/虚线/高光的插图；所有 `cutout: true` 必须通过 `src/verify-assets.py`（已接入 `verify.py`：体积 `<= 260 KB`、暗底白边 `<= 6%`、内部啃穿孔洞 `<= 25`、无旧 `.jpg` 孤儿文件），否则统一回退为 `scenePlate: true` 柔和图版。
   - `.bv-img-box.is-cutout` 在暗色主题必须提供自适应径向柔光底板与 `--bv-halo` 语义光晕，打印态（`@media print`）强制白底黑字，禁止写死 `#18202A` 或 `#FAF8F3`。

## 5. 术语零空降、双层铺垫与考纲分层规范（学案生成必守）
编写任何跨学科新学案时，严禁让未解释的专业词、缩写或内部组件 ID 空降打断读者：
1. **严格二分铺垫策略（防点击疲劳）**：
   - **简单单句陌生词**（如 `DNase`、`醚键`、`结晶紫`）：首次出场直接在正文括号内用半句大白话讲透（零点击阻力）。
   - **高杠杆核心机制 / 跨章前置概念**（每节严格 **3–5 枚**）：配行内点击展开 `{{gloss}}` 词卡（2–3 句直观类比）；严禁满屏堆砌 10+ 词卡导致视觉碎片化，也严禁像旧 Wave 2 那样整节 `0` 词卡。
2. **考纲 vs 了解分层（`scope?: "exam" | "extra"`）**：
   - 缺省为 `"exam"`（展示强调色 + `考纲` 徽标并进入复盘台 `memoryBank`）；仅对纯衔接/实验实操/非考纲拓展词标 `"scope": "extra"`（行内弱化中性色 + `了解` 徽标，自动踢出复盘台背诵但保留全站搜索）。分级须核对真实课程考卷与大纲，**存疑一律归考纲**。
3. **图文前置对齐与方位/ID 门禁**：SVG 图解、节点图与交互模拟器中出现的所有英文缩写与专业名词，必须先在同节上方正文或 `{{gloss}}` 中“见过面”；提及模拟器“上方/下方”须核对 `insertAfterBlock` 实际落位，学生可见文案严禁泄露内部 preset slug（由 `verify-schema.mjs` 硬报错拦截）。

## 6. BIOL 110 词库回溯清单（ADR #10，全 29 节）
1. **核对词义和分层**：每节一个 `bioOutput`，每条 `vocab` 显式写 `tier: "core" | "bridge"` 和能解释概念的 `def`。两层均进词典，仅 core 进术语复盘。行内词卡的 `scope` 独立判断。
2. **核对跨节身份**：只改 `content.json` 源数据。按 `src/core/vocab-utils.mjs` 的 `normalizeTermKey(en)` 查重，同义词统一主词，缩写或同义变体写入 `aka`。同名异义加限定语（如 `signal transduction`），对照概念分列。复查词典保留各节出场且优先展示 core 释义。
3. **核对定位和输出**：逐词检查讲解目标，歧义用 `gl:<key>`、`dg:<id>`（兼容 `node:`）、`pin:<标注>` 或 `para:<唯一短语>` 纠偏，禁用数字下标。每个 SAQ `keywords` 须在本节词条、释义、易混提示、词块或英文例句中完整出现，禁止靠子串或伪同义词凑数。
4. **核对旧进度**：保留已发布的 `gloss.key`、核心词和前六词块英文身份，不重排 `src/core/biol110-legacy-memory.mjs`。拆词用 `legacyTermGroups` 保留原题进度。核对加载和导入迁移 449/449，冲突保留较新整条记录。
5. **构建后验收**：设置 `PYTHONDONTWRITEBYTECODE=1`，依次运行 `npm run build`、`npm run verify`（含 schema、HTML/资源、交互与旧键迁移、形式化四项）、`npm run verify:e2e`。比对 `glossary-data.js` 出场数与源词条数，要求 100% 命中具体 DOM、零首页回退，逐引擎记录结果。
