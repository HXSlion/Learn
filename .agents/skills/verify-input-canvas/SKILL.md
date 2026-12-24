---
name: verify-input-canvas
description: >-
  Verify Learn's interactive canvas, 2D pan-zoom lightbox, pointer/touch
  gestures, Apple Pencil palm rejection, living math figures, and drag-scroll
  subsystems against their formal specs. Use whenever editing pan-zoom.mjs,
  scratchpad.mjs, living-figures.mjs, multiview-print.mjs, diagram.mjs,
  bio-visuals.mjs, or vernier/drag-scroll handlers.
---

# 输入、手势物理与画布验证（verify-input-canvas）

> 融合 `emilkowalski/gestures` 物理规范与 Learn 现有 Apple Pencil / 数学画布 / 2D 相机视口形式化契约。

## 1. 先核对子系统契约（Spec 层）
修改对应文件前，先核对不变量是否需同步更新：
- `src/core/pan-zoom.mjs`（被 `diagram.mjs` 与 `bio-visuals.mjs` 按需共用）：
  - `overflow: hidden` 零滚动条 + 开窗前同步 `fit(false)`（0px 瞬移）+ 动态 `effectiveMinScale()`（手机 `390px` 窄屏宽图零左右裁切）
  - **DPR 物理像素预算超采样**：按 `natW * ss * dpr <= 2800` 计算基布系数 `ss` 并透出 `--pz-ss`，状态机全程保持逻辑坐标、全程单一 2D `translate() scale(scale/ss)`（零停手亚像素抖动），放大层内禁止叠 `filter: drop-shadow`（护 iOS Safari 显存），任何固定 `px` 覆盖子元素（如 `.bv-pin`）必须乘 `var(--pz-ss, 1)`
  - 缩放画布与 HUD 控制条严格解耦（`.bv-modal-hud` 位于 `.pz-stage` 之外，绝不被缩放/拖离）
  - 关窗必须调 `pz.destroy()` 清零所有 `window` 监听与 `ResizeObserver`
- `src/plugins/scratchpad.mjs` → `specs/scratchpad-pointer.mmd`（INV-1..INV-6：笔优先、350ms 掌托静默窗、手掌宽度阈值 `>=90px` 不误杀真实指尖、仅笔写单指平移、断笔仍落盘）
- `src/plugins/living-figures.mjs` → `specs/living-figures-math.mmd`（INV-1..INV-5：正交 90° 零奇点、动态视野全覆盖、欧拉步长收敛、松手固定）
- `src/plugins/multiview-print.mjs` / `src/pages/home-page.mjs`（游标轨）→ 同享 WebKit 触控护盾

## 2. 手势与跟手物理铁律（Distilled from `gestures`）
1. **1:1 零延迟跟手**：拖拽/捏合期间移除 `is-anim` CSS 过渡，位移与指针严格 1:1 同步。
2. **点击与拖拽零误判**：单指针位移 `> 6px` 才进入拖拽态，抬手设短窗捕获期 `click` 抑制（`suppressUntil`），拖过节点/标注绝不误触。
3. **可随时打断**：任何按钮缩放、归位或后续惯性减速动画进行中，一旦收到新 `pointerdown` / `wheel` 必须立即停稳并从当前坐标无缝接管，零跳变。
4. **防拖丢软边界**：平移坐标按视口保留安全可见占比夹紧，绝不允许用户把画布甩出屏幕找不回。
5. **WebKit 护盾铁律**：凡写 `touch-action: none` 的交互画布，**必须配对 `-webkit-touch-callout: none`**，且 `touch-action: none` 严禁挂在包含滚动解析区的父弹窗上。

## 3. 必跑验证链（任何失败即阻断交付）
1. `node src/build.mjs`
2. 并发运行 4 项静态与形式化门禁：`node src/verify-schema.mjs`、`python src/verify.py`、`node src/verify-interaction.mjs`、`node src/verify-formal.mjs`
3. 涉及画布/弹窗/手势改动时，实机验证桌面（`1280×800`）与手机（`390×844`）的起拖防误点、边界完整含容与缩放精度。

## 4. 缺陷必下沉
修完任何触控/手写/缩放/数学边界 Bug 后，必须在 `specs/*.mmd` 或 `src/verify-formal.mjs` / `src/verify-interaction.mjs` / `src/verify-e2e.mjs` 补永久回归断言。
