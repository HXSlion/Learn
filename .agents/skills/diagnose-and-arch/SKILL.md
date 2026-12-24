---
name: diagnose-and-arch
description: >-
  Red-First bug diagnosis loop and milestone codebase architecture health audit
  for Learn. Use whenever investigating a visual/functional bug, regression,
  or Safari quirk, OR when auditing large/duplicated modules between
  milestones (e.g., >1200-line files or cross-plugin drift).
---

# 红牌先导排障与里程碑架构体检（diagnose-and-arch）

> 本土蒸馏自 `mattpocock/skills` 的 `diagnosing-bugs` 与 `improve-codebase-architecture`，专为 Learn 的单人 + AI 零依赖静态构建仓库裁剪。

## Part A：红牌先导修 Bug 纪律（Diagnosing Bugs）

### 铁律：无红牌复现依据，严禁进入改代码阶段
遇到任何 UI 异常、交互跳动、数据错位或跨端差异，严格按 4 步闭环：
1. **定位与复现（Red）**：
   - 先用 `batch_search` / `read_file` 追到真实源码行，并给出**可稳定复现失败的最小条件**（一条静态断言、或浏览器子代理的精确操作步骤 + 失败指标，例如“手机 `390×844` 下 `worldBox.x < stageBox.x`”或“视口外点击记批注 `scrollY` 16ms 内一步到位”）。
   - **顺藤摸瓜同源扫描**：修一处前必先全仓搜同类模式（如搜全仓 `.focus(`、`overflow: auto`、`border-color: var(--lab-surface)`），一次连根拔除。
2. **第一性原理归因 + 二阶/三阶推演**：
   - 区分“表象症状”与“底层模型错误”（例如滚动容器改 `width` 必然闪滚动条，换 2D 相机视口才能根除）；
   - 动手前明确写出改动对其他模块、多端用户行为（PC/iPad Safari/手机）、系统复杂度与长期维护成本的二阶/三阶影响。
3. **最小精准修复（Green）**：改代码、`node src/build.mjs`，跑复现步骤确认由红转绿。
4. **门禁永久下沉**：把这次的红牌条件沉淀进 `src/verify-interaction.mjs`、`src/verify-formal.mjs`、`src/verify.py` 或 `src/verify-e2e.mjs`，确保永不回归。

---

## Part B：里程碑架构体检（Improve Codebase Architecture）

### 触发时机（严禁在日常小修中过度重构）
仅在以下场景运行：① 完成一门课或大阶段（如 BIOL 110 Wave 2 收官）；② 单文件超过 `1,200` 行；③ 同类功能在 2+ 插件中出现复制漂移。

### 体检清单
1. **巨石文件数据与引擎解耦**：识别混杂“静态数据/SVG 预设”与“运行时交互引擎”的胖文件（如 `src/plugins/bio-visuals.mjs` 2,450+ 行），评估拆分为 `引擎层 + 纯图库数据层` 以降低 AI 读写上下文与误改风险。
2. **浅模块与重复逻辑收口**：识别跨插件重复实现的壳逻辑（如曾经分叉的 `diagram` 与 `bio-visuals` 弹窗，现已收口至 `src/core/pan-zoom.mjs`），优先抽成按需注入的深模块（Deep Module）。
3. **验证套件瘦身**：检查 `verify-*.mjs` 是否存在过期或重叠慢测，守住静态 4 门禁总耗时 `< 8s`。
4. **先 `/grill-me` 再动刀**：输出精炼重构报告（含收益与回归面），经用户拍板后执行。
