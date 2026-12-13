---
name: verify-input-canvas
description: >-
  Verify Learn's interactive canvas, pointer, Apple Pencil, palm rejection,
  living math figures, and drag-scroll subsystems against their formal specs.
  Use whenever editing scratchpad.mjs, living-figures.mjs, multiview-print.mjs,
  or vernier/drag-scroll handlers.
---

# 子系统验证：输入、草稿纸与数学画布（verify-input-canvas）

## 1. 先核对契约（Spec 层）
修改以下文件前，必须先确认对应状态机与数学不变量契约是否需要同步更新：
- `src/plugins/scratchpad.mjs` → `specs/scratchpad-pointer.mmd`（INV-1..INV-5：笔优先、350ms 掌托静默窗、仅笔写单指平移、断笔仍落盘）
- `src/plugins/living-figures.mjs` → `specs/living-figures-math.mmd`（INV-1..INV-5：正交 90° 零奇点、动态视野全覆盖、欧拉步长收敛、松手固定）
- `src/plugins/multiview-print.mjs` / `src/pages/home-page.mjs`（游标轨）→ 同享 WebKit 护盾规则

## 2. 必须执行的机器验证（Tool 层）
改动完成后，按顺序执行（任何一项失败即阻断交付）：
1. 重新构建：`npm run build`
2. 零依赖 3 秒全量验证（含静态 11 关 WebKit 护盾 + 状态空间穷举 + 1,682 组数学属性测试）：
   ```powershell
   npm run verify
   ```
3. 如本机已装 Playwright，跑 Chromium + WebKit 双引擎冒烟：
   ```powershell
   npm run verify:e2e
   ```

## 3. 新 Bug 必下沉原则
- 凡修完一个触控/手写/数学边界 Bug，**严禁只改代码了事**：必须在 `specs/*.mmd` 补一条不变量，并在 `src/verify-formal.mjs`（或 `src/verify.py` 第 11 关）加对应回归断言。
