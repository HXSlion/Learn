# 路线图

## 阶段一 · 结构（当前）

**目标**：把设计稿变成一个能放十门课的系统。

- [x] 设计系统（tokens / base / components 三层）
- [x] 组件活文档 `styleguide/index.html`
- [x] 设计决策记录
- [x] 内容 schema（`schema/content.schema.json`）
- [x] 构建脚本：`course.json` + 内容文件 → HTML（`src/build.mjs`）
- [x] 迁移第 7 章 7.1 作为样板
- [x] 首页（"今天学什么"）
- [x] 导航自动生成（左栏课程树 + 顶部面包屑 + 右栏跳转）
- [x] GitHub Pages 配置完成（工作流 + 部署文档）
- [x] GitHub Pages 实际部署 → <https://hxslion.github.io/Learn/>
- [x] 内容品质整改：裸 `$` / 表格溢出 / 公式断行 / 孤儿标点全部清零
- [x] 设计系统归档：`typography-and-engineering.md`（16 个坑 + 工业标准）

**验收标准**：加一节新课只需要写内容文件 + 在 course.json 里加一行，不改任何 CSS/JS。

✅ 已达成：7.1–7.3 三节都是用同样的流程加的，没动过 CSS。

**新增工具**：

- `docs/design/authoring-guide.md` —— 写一节的完整流程
- `src/verify.py` —— 六项自动验收
- `schema/content.schema.json` v0.2 —— 11 种区块的完整定义

---

## 阶段二 · 内容

**目标**：把微积分 II 的全部内容迁进来。

- [x] 第 7 章 7.1 / 7.2 / 7.3（共 24 道例题、18 道自测）
- [x] 第 7 章 7.4 有理函数积分（7 例题）
- [x] 第 7 章 7.5 积分策略（6 例题）
- [x] 第 7 章 7.8 反常积分（5 例题）
- [ ] 第 7 章 7.6 / 7.7 数值积分
- [ ] 第 1–4 章（期中二范围）
- [ ] 第 5 章（定积分，留作期末）
- [ ] 每章的知识清单 + 考前复习

**验收标准**：19 个现有页面全部迁移，导航自动生成。

---

## 阶段三 · 体验

- [ ] 学习状态（localStorage：已读、收藏）
- [ ] 深色模式
- [ ] 打印样式
- [ ] 跨课程搜索

---

## 阶段四 · 扩展（条件触发）

**触发条件**：出现第二个用户，或需要在多设备间同步进度。

- [ ] Supabase 接入
- [ ] 多账号
- [ ] 跨设备同步

**不满足触发条件就不做。**

---

## 里程碑

| 版本 | 日期 | 内容 |
|---|---|---|
| alpha 0.0 | 2026-12-04 | MVP 完成：第 7 章六节 + 设计系统 + 线上部署 |

详细记录见 [releases.md](releases.md)。

---

## 待归档

已完成（2026-12-03）：

- [x] drafts/ 全部清理，有价值的归档到 archive/drafts-cleanup/
- [x] 早期视觉稿在 archive/v1-v7/
- [x] 临时脚本全部删除，正式的留 src/（build.mjs / inline-fonts.mjs / verify.py）

已完成（2026-12-04）：

- [x] 版本归档体系建立（`releases.md`），alpha 0.0 打 tag
- [x] `cross-agent/` 外部方案留档（`rhythm-v1` / `rhine-index-v1`），只读参考，不并入构建
- [x] 临时对比脚本清理，`src/` 仍只有 build.mjs / inline-fonts.mjs / verify.py
