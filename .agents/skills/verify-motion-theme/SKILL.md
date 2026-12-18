---
name: verify-motion-theme
description: >-
  Verify Learn's cross-browser motion curves, WAAPI fold disclosures,
  Day/Night View Transitions, smooth scrolling, and living math canvas dt
  against Chromium and Safari/WebKit specs. Use whenever editing motion.mjs,
  theme.mjs, living-canvas.mjs, scaffold-example.mjs, reading-flow.mjs, or edge-ear.mjs.
---

# 子系统验证：动效、折展与昼夜主题（verify-motion-theme）

## 1. 先核对契约（Spec 层）
改动动效、折展、主题或滚动代码前，先对照契约：
- `src/core/theme.mjs` + `src/core/motion.mjs` → `specs/theme-transition.mmd`（INV-1..INV-4：防连点重入、交互随时打断放行、零残留 `is-theme-snap`、零 `@property --vt-`）
- `src/plugins/scaffold-example.mjs` + `src/plugins/drill-stamps.mjs` → `specs/scaffold-fold.mmd`（INV-1..INV-4：逻辑开合与按钮 1:1 同步、中途反转零残留内联样式、前缀单调、零 `::details-content`）
- `src/core/living-canvas.mjs` → 必须使用 `performance.now()` 真实时间增量 `dt`（禁硬编码 `+= 0.016`）
- `src/plugins/reading-flow.mjs` / `src/pages/course-page.mjs` → 纵向跳转走统一 `window.__labScrollTo`
- 所有新增交互页面（如 `review-page.mjs` 及后续学科引擎）→ 必须复用 `motion.mjs` 物理原语（`data-press` / `data-slide-group data-slide-clip` / `.smooth-fold` / `.lab-swap-in` / `__labFlip`），且局部交互严禁 `innerHTML` 全量重建破坏动画或清空画布（详见 `docs/design/frontend-retrospective.md` 第九节）

## 2. 必须执行的机器验证（Tool 层）
1. 重新构建：`npm run build`
2. 运行零依赖 3 秒验证套件（含 11 关 WebKit 检查 + `theme-transition` / `scaffold-fold` 全状态空间穷举）：
   ```powershell
   npm run verify
   ```
3. 涉及 Safari 渲染差异时，运行双引擎真浏览器冒烟（或确认 GitHub Actions `Verify dual-engine E2E` 通过）：
   ```powershell
   npm run verify:e2e
   ```

## 3. 新 Bug 必下沉原则
- 发现新的 Safari/Chrome 动效差异时，优先升级 `src/verify.py` 第 11 关静态拦截或 `src/verify-formal.mjs` 状态机模型，而非只在文档里加文字提醒。
