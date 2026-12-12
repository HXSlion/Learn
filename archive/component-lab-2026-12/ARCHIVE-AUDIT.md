# Learn 前端双波创新归档、技术债与风险审查、插件真伪分层及主站落地可行性报告

> 本文档为 `design/component-lab/` 第一辑（案例 01–06）与第二辑（案例 07 / 07B / 08–12 + `plugin-guide.html`）共 **16 个独立原型**的正式归档审计，配套文档：
> - **插件协议与双轨升级规范**：[`PLUGIN-PROTOCOL.md`](./PLUGIN-PROTOCOL.md)
> - **全轮优化、Bug 根因与防坑复盘指南**：[`RETROSPECTIVE.md`](./RETROSPECTIVE.md)
> - **四组组件总检签字清单**：[`REVIEW-CHECKLIST.md`](./REVIEW-CHECKLIST.md)

## 1. 两波前端创新清单（16 个验收通过原型）
- **第一辑（阅读组件与苹果级纸感动效）**：`index.html`、`case-1-scaffold-drill.html`（分步例题 + 无阴影方格草稿纸 + 三态印章）、`case-2-formula-anatomy.html`（3 语义色族公式解剖 + 零跳动 LIATE + Anchor Popover）、`case-3-flow-redsheet.html`（滚动进度丝带 + 磁吸认知航图 + 红板盲背 + 专注模式）、`case-4-edge-margin.html`（显性折页纸耳 + `@container` 页边批注 + 临界阻尼零闪烁）、`case-5-tokens-multiview.html`（全局护眼配色 + 弹簧抛掷闪卡 + A4 打印）、`case-6-motion-studio.html`（共享 `motion.mjs` 动效调校台）。
- **第二辑（多课程架构、课程图谱、插件与设置中枢）**：`v2-index.html`、`case-7-home-concepts.html`（学科展台 + 文件夹分组 + 支持鼠标/Apple Pencil 拖拽的游标轨 ↔ 文件夹墙 + 自建文件夹 + `⌘K` 搜索）、`course-page.html`（全幅动态封面 + 桌面/手机居中对称 S 弯图谱 ↔ 极简清单 + 侧边插件坞）、`case-8-exam-arena.html`（一站式考前冲刺中心，100% KaTeX）、`case-9-living-figures.html`（3 张原生 Canvas 活几何图）、`case-10-ai-companion.html`（无粗黑边 AI 伴读 + 6 类省流卡与标注原对话 + 纸感自绘模型菜单）、`case-11-ai-studio.html`（基础阅读 × 7 款插件组合沙盒）、`case-12-settings.html`（统一设置中心：中性导航 + 6 张真色主题画窗昼夜绑定 + 排版/动效预览 + 主从插件交互预览 + 兼容主站 `learn.copyCfg` + JSON 备份）、`plugin-guide.html`（二级插件分类与注意事项手册页 + 缺数据自动关闭实景模拟）。

## 2. 插件真伪热插拔四层模型
1. **Layer 0 · Core Baseline（不可卸载）**：正文排版、离线 KaTeX、白昼/夜读、课程目录、基础进度。
2. **Class A · 纯前端附加型（真·随时热插拔，0 内容依赖）**：方格草稿纸、滚动进度丝带、认知航图、专注模式、页边批注、显性折页纸耳、护眼字号/栏宽/A4 打印、动效强度、自评三态印章。
3. **Class A+ · 存量适配型（无需改写 22 节旧 JSON 即可热插拔）**：三阶防剧透脚手架例题（实查 `courses/math105/ch7/7.1/content.json`，现有 `example.answer[0]` + `answer[1..n]` + `answerLatex` + `verify` 可零改动自动映射）、红板盲背（可自动遮罩 `<strong>`/`.fx`）、闪卡叠页（抽取 `formula`/`tip`）。
4. **Class B · 内容编译型（必须生成期产出 Schema，阅读期仅控显隐/优雅降级）**：公式语义解剖（需 `parts[]`）、LIATE 实验台、参数化活几何插图（需 `figure:{preset,params}`）、考前 5 秒判型题库（需 `exam.json`）、静态 AI 省流卡（需 `ask/*.json`）。必须通过 `capabilities[]` 能力协商协议防空壳。
5. **Class C · 云端/AI 耦合型（依赖 Supabase Auth / Postgres / Edge Function）**：自选模型流式追问与一键提炼省流卡、跨设备进度/错题/文件夹云同步、V3 多格式文档解析（暂缓）。

## 3. 待清理「屎山代码」与技术债
- **实验工坊内部（已清理项 ✓）**：`v2-part-b.mjs` 与 `v2-exam-ai.mjs` 废弃代码已清除；全站 16 页已完成 2px 线性 SVG 替换（`TOTAL_COLOR_EMOJIS=0`）、去工程黑话（`TOTAL_JARGON_FILES=0`）、5 类原生控件纸感化、临界阻尼防闪烁与指针拖轨；详细复盘见 [`RETROSPECTIVE.md`](./RETROSPECTIVE.md)。剩余可延后至主站重构阶段处理：`v2-home.mjs` / `cases-a.mjs` 单文件拆分、按需内联 KaTeX 瘦身、统一 `LearnStore` 键名与后台暂停 Canvas rAF。
- **主站存量**：`styleguide/components.css` 950 行含 78 处 `.xa-night` 硬编码补丁；`src/build.mjs` 945 行单体偏胖；`settings.html` 无暗夜支持且令牌重复；`src/ask.mjs` 仅产出跳走式静态页。

## 4. 主站分阶段落地建议
- **Phase 0（地基清理，1–2 天）**：语义表面令牌化消灭 78 处 `.xa-night` 补丁 + 拆分 `src/build.mjs` + 统一 `LearnStore` 与 JSON 导入导出 + 暗夜设置弹层 + 按需内联 KaTeX 瘦身。
- **Phase 1（Class A/A+ 插件，3–5 天，0 改旧 JSON）**：为现有 22 节学案一键挂载脚手架例题、草稿纸、红板盲背、三态印章、页边批注、进度丝带与航图。
- **Phase 2（多课程门户 + 课程星轨 + 不离场抽屉，4–6 天）**：升级首页 A/C（含文件夹与后台暂停 rAF）、为每门课生成静态 `courses/<id>/index.html`（非 query 路由）、`src/ask.mjs` 支持右侧无黑边伴读抽屉。
- **Phase 3（Class B 增量内容 + Supabase V2）**：引入 `capabilities[]` 协商协议、沉淀 5–8 个参数化几何图元引擎、接入 Supabase 云端同步与流式追问；V3 再评估多格式文档解析。
