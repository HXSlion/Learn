# Learn · 形式化规格与信任栈契约（Specs）

> 参考 Lauren Tan (`@poteto`) 的 **Trust Stack** 与 **Skill / Spec / Tool 三层分离** 思路，将 Learn 中高风险交互与未来后端同步的「什么算正确」抽离为独立契约，由机器自动穷举与属性测试核验，避免文字规则膨胀和人工漏检。

## 三层验证架构

| 层级 | 目录 / 文件 | 职责 |
| :--- | :--- | :--- |
| **Skill 执行层** | `.agents/skills/verify-*/SKILL.md` | 告诉 Agent 改动某子系统后必须核对哪份 Spec、跑哪些验证命令 |
| **Spec 契约层** | `specs/*.mmd` | 与实现解耦的状态机与不变量声明（人可读、可渲染、与验证器 1:1 对齐） |
| **Tool 引擎层** | `src/verify.py` · `src/verify-interaction.mjs` · `src/verify-formal.mjs` · `src/verify-e2e.mjs` | 确定性执行引擎：11 关静态门禁 + 交互解析 + BFS 状态空间穷举/随机属性测试 + Playwright Chromium & WebKit 双引擎真机冒烟 |

## 6 份核心子系统 Spec

| Spec 文件 | 覆盖子系统 | 验证引擎 | 所属工作区 Skill |
| :--- | :--- | :--- | :--- |
| `specs/scratchpad-pointer.mmd` | 草稿纸 Apple Pencil / 手指 / 掌托指针状态机 | `verify-formal.mjs` + `verify-e2e.mjs` | `verify-input-canvas` |
| `specs/living-figures-math.mmd` | 活几何图数学不变量（90° 正交 / 零奇点 / 全视野 / 欧拉收敛） | `verify-formal.mjs` + `verify-e2e.mjs` | `verify-input-canvas` |
| `specs/theme-transition.mmd` | 昼夜切换 View Transition 并发竞态与打断放行 | `verify-formal.mjs` + `verify-e2e.mjs` | `verify-motion-theme` |
| `specs/scaffold-fold.mmd` | 分步例题 `<details>` WAAPI 折展与步进单调性 | `verify-formal.mjs` + `verify-e2e.mjs` | `verify-motion-theme` |
| `specs/plugin-gating.mmd` | L1–L4 插件开关 × 本节数据缺省静默降级 | `verify-formal.mjs` + `verify-e2e.mjs` | `verify-plugins-sync` |
| `specs/sync-offline-first.mmd` | 未来 Supabase 离线优先同步与并发编辑防丢契约 | `verify-formal.mjs`（BFS 穷举模型检验） | `verify-plugins-sync` |

## 日常与发布命令

- `npm run verify`（`< 3s`，零外部依赖）：`verify.py` + `verify-interaction.mjs` + `verify-formal.mjs`
- `npm run verify:e2e`（需 Playwright 浏览器）：Chromium + WebKit 双引擎真浏览器冒烟（GitHub Actions 发布前强制门禁）
