# Learn 学习平台工程指引

## 权威来源与偏好文档
- 本文件为项目工程与验证入口；历史文档 `ORCA_HANDOFF.md` 与 `docs/plan/cross-agent-protocol.md` 仅作归档参考。
- Learn 视觉、星图、天文星盘主题与教学文案偏好见 `docs/learn-preferences.md`。

## 常用构建与验证命令
- Schema 检验：`node src/verify-schema.mjs`
- 全站构建：`npm run build`
- 静态与内容检验：`python src/verify.py`
- 交互层静态检验：`node src/verify-interaction.mjs`
- 形式化状态机与数学不变量检验：`node src/verify-formal.mjs`
- 双引擎端到端检验：`node src/verify-e2e.mjs`（针对 `_site/` 分别验证 `chromium` 与 `webkit`）

## 项目专属技能索引（`.agents/skills/`）
- `diagnose-and-arch`：架构诊断与多模块排查
- `learn-graph-authoring`：课程概念图与节点编排
- `learn-pedagogy-retro`：教学文案与学生视角复盘
- `verify-input-canvas`：画布与输入交互验证
- `verify-motion-theme`：主题动效与视觉退化验证
- `verify-plugins-sync`：课程插件同步检查

## 验收与协作纪律
- 修改 `src/verify-e2e.mjs` 中的断言、采样方式或性能阈值时，必须说明原因并附带修改前后的已知反例回放结果，禁止静默放宽标准。
- 暂存改动时显式指定文件路径，避免误提交未跟踪的 `design/app-prototype/`。
- 已合并的临时工作树及时清理。
