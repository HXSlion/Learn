> 归档提示：当前权威工程与协作入口已统一至根目录 `AGENTS.md` 与 `docs/learn-preferences.md`，本文件仅保留作历史记录。

# ORCA_HANDOFF.md — Learn 项目交接文档

> 交接时间：2026-12-26 · 目标主机：`DESKTOP-U7GFNOO`
> 统筹主脑：Orca Bot「氖猫」（Antigravity / Gemini Neon）
> 执行端：Orca Bot「大肥龙」（Codex / GPT-6.3-Astra 极高）

---

## 1. 仓库与环境速览

- **本地 Git 仓库根目录**：`D:\dku\projects\Learn`
- **当前分支**：`main`（最近远端对齐提交：`c7e3482`）
- **远端线上站点**：`https://hxslion.github.io/Learn/`（GitHub Actions 自动构建、跑 Chromium/WebKit E2E 并部署 Pages）
- **本地配置文件 / `.worktreeinclude` 检查**：仓库中**不存在** `.env` / `.env.local` 等本地密钥文件，无需创建 `.worktreeinclude`（本地被 `.gitignore` 忽略的仅为设计工具私用 `page-settings.json` 与 `node_modules/`）。
- **本机 CLI 状态**：
  - `agy --version`：`1.5.27`
  - Orca CLI：`D:\Orca\resources\bin\orca.exe`（App `1.4.323`，runtime `ready`；未写入系统 `PATH`，执行时可用完整路径或 `ORCA_CLI_COMMAND`）

### 最近 5 次提交
- `c7e3482` `test(e2e): wait for mv-scroll and dg-modal entrance animations to settle on WebKit`
- `c527bf6` `fix(theme): track pendingMode across Safari/WebKit rapid toggles and stabilize E2E animation settle`
- `6755c1e` `fix(ci): resolve exam-final buster overflow, theme VT watchdog, and E2E font-settle flake`
- `2bae898` `feat(biol110): launch full 29-lesson W1-W7 biology course, 2D pan-zoom, darkInvert plates, asset/anchor gate, and gloss exam tiering (v0.9.0)`
- `3c48d97` `feat(cs201): expand both exam arenas with L1-L3 blind tests, coding hints/walkthroughs, and fix review A4 dark contrast (v0.8.1)`

---

## 2. 项目目标与技术栈

- **核心定位**：面向大学课程（目前涵盖 **MATH 105 微积分 II / MATH 206 概率与统计 / CS 201 编程与数据结构 Java / BIOL 110 综合科学·生物学**）的**零运行时依赖、100% 离线可用**交互式静态学习平台，兼容桌面、iPad（含 Apple Pencil）与手机三端。
- **技术栈**：
  - **构建与页面渲染**：Node.js ESM（零前端框架，纯 Vanilla JS + CSS + WAAPI + 内联 KaTeX `0.16.47` + 内联字体）
  - **数据单一事实来源（SSOT）**：每门课 `courses/<id>/course.json` + 每节 `courses/<id>/<ch>/<sec>/content.json` + 考前冲刺 `courses/<id>/exam-*.json` → 构建期统一输出静态 HTML、`search-index.js`、`review.html` 与 `courses/<id>/glossary.html` + `glossary-data.js`
  - **质量与形式化门禁**：4 项本地确定性校验（JSON Schema & 几何 / Python HTML&资源门禁 / 交互层与动效静态回归守卫 / 6 份 Mermaid 状态机形式化验证）+ Playwright Chromium/WebKit E2E

---

## 3. 目录结构

```text
D:\dku\projects\Learn
├── courses/                  # 4 门课源码与构建产物（math105 / math206 / cs201 / biol110）
│   └── biol110/
│       ├── course.json       # 课纲目录（W1–W7，29 节）
│       ├── w1/1.1/content.json  # 单节学案 SSOT 数据
│       ├── glossary.html / glossary-data.js  # 构建期自动聚合的课程双语词典
│       └── exam-*.json       # 期中/期末冲刺页数据
├── src/
│   ├── build.mjs             # 全站静态构建器（110 节学案 + 4 门课主页 + 7 份冲刺 + 复盘台 + 词典 + 深搜索引）
│   ├── core/                 # 核心原语：motion / theme / search / pan-zoom / vocab-utils / render-math / icons
│   ├── pages/                # 顶层页模板：home / course / section / glossary / review / settings / plugin-guide
│   ├── plugins/              # L1–L4 插件：open-narrative / bio-visuals / diagram / drill-stamps / edge-ear / reading-flow / scratchpad / multiview-print / exam-arena
│   └── verify-*.mjs / verify.py  # 四重静态/形式化验证器 + E2E 测试
├── styleguide/               # 设计令牌（tokens.css）、双风格层（style-presets.css）、基础层（base.css）、控件（controls.css）
├── specs/                    # 6 份子系统状态机形式化规范（.mmd）
├── docs/                     # 设计宪法（pedagogy-and-craft-constitution.md）、决策记录、路线图
├── .agents/skills/           # 项目专属技能（learn-pedagogy-retro / verify-motion-theme / verify-input-canvas / verify-plugins-sync / diagnose-and-arch）
└── .github/workflows/        # GitHub Pages 自动构建、E2E 验收与部署流水线
```

---

## 4. 当前进度与本地基线

### 已线上发布（`origin/main @ c7e3482`）
- 4 门课全部 110 节学案、7 份考前冲刺页、双轨复盘台、全站离线深搜、16 套配色 × 2 套界面风格（柔和出版 / 新粗野）、2D Pan-Zoom 看图器、Apple Pencil 草稿纸均已上线且 CI（Chromium + WebKit）全绿。

### Phase A 本地基线（未推送）
- **改动源码**：
  - 新增：`src/core/vocab-utils.mjs`（双层 `core | bridge` 术语聚合 + `resolveTermAnchor` 锚点解析 SSOT）、`src/pages/glossary-page.mjs`（课程词典页 + `sessionStorage` 返回态）
  - 进度兼容由 `src/core/store.mjs`、`src/core/biol110-legacy-memory.mjs` 和 `src/pages/review-page.mjs` 处理。`src/verify-interaction.mjs` 会调用 `src/verify-memory.mjs` 检查迁移、反复加载、旧备份导入、冲突与评分。
  - 修改：`src/build.mjs`、`src/core/icons.mjs`、`src/core/render-math.mjs`、`src/core/search.mjs`、`src/pages/course-page.mjs`、`src/pages/section-page.mjs`、`src/plugins/multiview-print.mjs`、`src/plugins/open-narrative.mjs`、`styleguide/base.css`、`src/verify-schema.mjs`、`src/verify.py`、`src/verify-interaction.mjs`、`src/verify-e2e.mjs`
- **改动内容与产物**：
  - `courses/biol110/w1/{1.1,1.2,1.3,1.4}/content.json`：已升级为显式 `tier`（`core`/`bridge`）+ `aka` 同义表达 + 100% 实心 `def` + 闭环 SAQ 得分词 + 语义 `ref` 示范（`1.1` `gl:prok_euk`）
  - 新生成的 `courses/biol110/glossary.html`、`courses/biol110/glossary-data.js` 共 516 个去重词条，528 次出场中 515 次命中正文。W1 的 177 条全部命中，24 道 SAQ 的 100 个得分词均有前置输入。
  - `learn.memory.v1` 初始化和设置页导入按原版 `c7e3482` 的 449 个键迁移，冲突保留更新时间较新的整条记录。13 道已拆词的原对照题由 `bioOutput.legacyTermGroups` 保留题面并复用词条释义，仅在已有进度时进入复盘队列。
  - 重建了全部受影响的静态 HTML、`review.html`、`search-index.js`
  - 修复了 `search.mjs` 冷启动锚点竞态与 `__labScrollTo(el)` 传参 Bug、`.gl-fold.is-ping` 蓝底染色、`.on-para`/`.gl-stack` 解耦、`.dg-detail` 阴影裁切，并在 `styleguide/base.css` 全局禁用安卓青蓝点击高亮（`-webkit-tap-highlight-color:transparent`）。

---

## 5. 已知问题与操作注意

1. **未跟踪目录严禁误提交**：仓库内存在未跟踪的 `design/app-prototype/` 和 `src/__pycache__/`，提交 Git 时**不得** `git add -A` 或触碰这两个目录。
2. **W2–W7 尚未完成双层实心词库升级**：`courses/biol110/w2–w7`（共 25 节）目前仍为旧版 `bioOutput.vocab`（未显式标 `tier`、部分词条缺实心 `def`，另有 13 条词条未在正文命中具体锚点）；`src/verify-schema.mjs` 当前仅对 `w1` 开启严格词库门禁。
3. **复盘兼容**：冻结的 `biol110-legacy-memory.mjs` 按原版顺序排列，不能按新词表重排。保留已发布的 `gloss.key`、核心词英文名和前六个词块的英文身份。拆分原组合题时参考 W1 的 `legacyTermGroups`，原题进度只对应原题。
4. **本地预览服务**：此前在 `127.0.0.1:8765` 启动过 `python -m http.server 8765 --bind 127.0.0.1` 供验收使用。

---

## 6. 下一步待办清单（Phase B）

1. **确认 Phase A 基线**：从包含本交接文件和迁移表的本地 `main` 提交创建 Phase B worktree。
2. **BIOL 110 W2–W7（25 节 `2.1–7.4`）双层实心词库全量升级**（可按周拆分并行派发给 Codex worker）：
   - 每条词补齐显式 `tier: "core" | "bridge"` 与实心 `def`。仅真正同义的表达使用可选 `aka`，对照概念分列。SAQ 全部得分词须提前出现在词条或词块中。
   - 解决剩余 13 条正文零命中词条。可补强正文，或用 `gl:`、`node:`、`pin:`、`para:唯一正文短语` 等语义 `ref`，禁止数字下标。
3. **放开全量门禁**：将 `src/verify-schema.mjs` 的严格词库校验范围从 `w1` 扩大到全部 `courses/biol110/` 29 节，运行全站构建与 4 重门禁 + Playwright E2E 验证。
4. **文档沉淀**：在 `docs/design/pedagogy-and-craft-constitution.md` 补录 ADR #10（双层实心术语、课程词典 SSOT 与精准锚点定位），同步更新 `.agents/skills/learn-pedagogy-retro/SKILL.md`。
5. **合并与推送前确认**：汇总 diff 与验证报告，经用户明确同意后再执行合并与 `git push`。

---

## 7. 构建、验证与预览命令

```bash
# 1. 构建全站静态产物
node src/build.mjs
# 或完整构建（含 ask 追问页与 playground）
npm run build

# 2. 运行全部 4 项本地静态与形式化门禁（必须 4/4 全绿）
node src/verify-schema.mjs
python src/verify.py
node src/verify-interaction.mjs
node src/verify-formal.mjs
# 或串联执行
npm run verify

# 3. 端到端 Playwright 验证（需本机 Playwright 浏览器环境）
npm run verify:e2e

# 4. 本地静态预览
python -m http.server 8765 --bind 127.0.0.1
# 访问 http://127.0.0.1:8765/index.html 或 http://127.0.0.1:8765/courses/biol110/glossary.html
```
