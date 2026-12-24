---
name: verify-motion-theme
description: >-
  Design-engineering motion review, choreography, performance audit, and
  cross-browser verification for Learn's Vanilla CSS/WAAPI curves, fold
  disclosures, smooth focus/scroll, and Day/Night View Transitions. Use
  whenever editing motion.mjs, theme.mjs, living-canvas.mjs, edge-ear.mjs,
  diagram.mjs, bio-visuals.mjs, scaffold-example.mjs, reading-flow.mjs, or any
  UI animation/CSS transition.
---

# 动效设计工程审查与主题验证（verify-motion-theme）

> 本土蒸馏自 `emil-design-eng` + `review-animations` + `choreograph` + `animation-performance`，严格限定在 Learn 的零依赖 Vanilla JS + CSS + WAAPI 体系内（禁止引入 React/Framer Motion 假设）。

## 1. 设计前先过 4 问框架
新增或重构任何状态变化前，逐条确认：
1. **动机**：动效是否在解释「从哪来、到哪去、和什么有关」？
2. **属性**：是否仅动合成属性（`transform`、`opacity`）或经验证的 `.smooth-fold` / WAAPI `__labSwap({ height: true })`？严禁对 `width` / `height` / `top` / `left` 挂裸 CSS `transition` 触发布局抖动。
3. **曲线与节奏**：常规 UI 过渡控制在 `140–280ms`；**入场严禁使用 `ease-in`**（显滞涩），统一走 `var(--ease-apple)` / `var(--ease-out)` / `var(--ease-fold)`；尊重 `data-motion="off"` 与 `prefers-reduced-motion: reduce`。
4. **原点与编排（Choreography）**：浮层/菜单（如 `.ear-popover`）必须从触发器方向生长，绝不 `scale(0)` 居中爆出；多元素联动时（如展开 `.m-dock-fold` + 页面滚入视口 + 聚焦输入框）必须**同帧同步编排**，预判嵌套 `.smooth-fold-in` 的 `scrollHeight` 避免半截硬跳。

## 2. 10 条红牌动效审查表（改动 UI/动效后必检）
以默认严格姿态逐项扫描，发现违背按 `Before | After | Why` 列出并修正：
1. **禁裸 `.focus()` 硬跳**：展开折叠区或行内编辑聚焦必须走 `window.__labFocusSmooth(el, { container })`；关闭弹窗/菜单回焦必须带 `{ preventScroll: true }`。
2. **禁 `scrollIntoView`**：纵向平滑跳转统一走 `window.__labScrollTo`，横向轨统一走 `window.__labScrollLeft`（杜绝 iPad Safari 闪烁）。
3. **禁文档流硬插 CLS**：徽标/提示（如 `.ear-star-pill`）零流占；动态高框切文本用 `__labSwap(el, fn, { height: true })`，**带按钮的交互面板（如 `.fig-panel`）用 `__labSwap(el, fn, { height: true, fade: false })`**（严禁半套 `.smooth-fold` 混用裸 `style.display` 瞬切，且桌面设 `align-self: start`、`resize` 自动取消在途高度动画）；全屏弹窗锁定 `height: min(...)`。
4. **禁永久挂 `will-change: transform`**：交互中临时加 `.is-interacting`，停稳 `~70ms` 释放；`[data-slide-group]` 清除全部 `.is-on` 时**必须调用 `window.__labSyncSlider(group)`** 淡出滑块，严禁遗留蓝底暗字僵块。
5. **禁 `innerHTML` 全量重建破坏动画或清空画布**（含滑块、草稿纸、表单状态）。
6. **复用全站物理原语**：`data-press`（Opt-out 独立 `scale`）、`data-slide-group data-slide-clip`、`.smooth-fold`、`__labSwap`、`__labOpenDialog`、`__labFocusSmooth`。
7. **跨内核契约**：
   - `theme.mjs` + `motion.mjs` → `specs/theme-transition.mmd`（零 `@property --vt-`、重入可打断、零残留 `is-theme-snap`）
   - `scaffold-example.mjs` / `drill-stamps.mjs` → `specs/scaffold-fold.mmd`（零 `::details-content`）
   - `living-canvas.mjs` → `performance.now()` 真实 `dt`（禁硬编码 `+= 0.016`）
8. **双风格与 16 主题闭环**：柔和出版风骑边徽标无白边（`border: 0`），新粗野风保留 `--line` 墨线；单职责单边框容器，杜绝双层/三层套框。
9. **可打断性**：任何滚屏、折展、高度补间与昼夜过渡，在动画中途收到用户新操作必须立即丝滑接管。
10. **无控制台报错 & 零隐藏溢出**：全屏看图器使用 `overflow: hidden` 2D 相机视口，零滚动条闪动。

## 3. 必跑验证链（任何失败即阻断交付）
1. `node src/build.mjs`
2. 并发运行 4 项静态与形式化门禁：`node src/verify-schema.mjs`、`python src/verify.py`、`node src/verify-interaction.mjs`、`node src/verify-formal.mjs`
3. 改动涉及交互视觉或跨内核时，用 `Gemini Helium (High)` 浏览器子代理实测桌面（`1280×800`）与手机（`390×844`），必要时跑 `npm run verify:e2e`。

## 4. 缺陷必下沉
发现新的动效/Safari 差异 Bug，必须把检测断言下沉到 `src/verify.py`、`src/verify-interaction.mjs` 或 `src/verify-formal.mjs`，不得只靠口头记住。
