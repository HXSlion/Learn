# Learn

> **当前版本 alpha 0.24**（2026-12-09）· 版本记录见 [releases.md](docs/plan/releases.md)

个人长期学习平台。把大学课程做成**能真正读进去**的网页：手机 / iPad / 电脑三端，
每节一个页面，导学案 + 知识清单 + 考前复习。

---

## 现在有什么

| 课程 | 章节 | 状态 |
|---|---|---|
| 微积分 II（math105） | 第 2 章 2.1 极限的四个工具 | ✅ 16 块 · 5 例题 · 2193 字 |
| | 第 2 章 2.2 夹逼定理与两个重要极限 | ✅ 15 块 · 5 例题 · 1447 字 |
| | 第 2 章 2.3 无穷远处的极限 | ✅ 18 块 · 6 例题 · 1871 字 |
| | 第 2 章 2.4 连续性与介值定理 | ✅ 18 块 · 5 例题 · 2349 字 |
| | 第 2 章 2.5 混合题型与提高 | ✅ 18 块 · 6 例题 · 1922 字 |
| | 第 4 章 4.9 原函数 | ✅ 18 块 · 7 例题 · 2200 字 |
| | 第 5 章 5.1 面积与距离问题 | ✅ 16 块 · 6 例题 · 1956 字 |
| | 第 5 章 5.2 定积分 | ✅ 16 块 · 6 例题 · 1657 字 |
| | 第 5 章 5.3 微积分基本定理 | ✅ 16 块 · 6 例题 · 1835 字 |
| | 第 5 章 5.4 不定积分与净变化定理 | ✅ 18 块 · 7 例题 · 2061 字 |
| | 第 5 章 5.5 换元法则 | ✅ 17 块 · 7 例题 · 2199 字 |
| | 第 7 章 7.1 分部积分 | ✅ 21 块 · 7 例题 · 1981 字 |
| | 第 7 章 7.2 三角积分 | ✅ 24 块 · 11 例题 · 2108 字 |
| | 第 7 章 7.3 三角换元 | ✅ 17 块 · 6 例题 · 1941 字 |
| | 第 7 章 7.4 有理函数积分 | ✅ 17 块 · 7 例题 · 1651 字 |
| | 第 7 章 7.5 积分策略 | ✅ 15 块 · 6 例题 · 1429 字 |
| | 第 7 章 7.8 反常积分 | ✅ 16 块 · 5 例题 · 1629 字 |
| | 第 9 章 9.1 微分方程建模 | ✅ 19 块 · 6 例题 · 2618 字 |
| | 第 9 章 9.2 方向场与欧拉法 | ✅ 18 块 · 6 例题 · 2451 字 |
| | 第 9 章 9.3 可分离方程 | ✅ 22 块 · 6 例题 · 3351 字 |
| | 第 9 章 9.4 人口增长模型 | ✅ 16 块 · 4 例题 · 1792 字 |
| | 第 9 章 9.5 线性方程 | ✅ 16 块 · 4 例题 · 1695 字 |
| | 第 9 章 9.6 捕食者-猎物系统 | ⬜ 未开始 |
| | 第 5 章 5.6 面积与弧长 | ⬜ 未开始 |
| | 第 7 章 7.6 / 7.7 数值积分 | ⬜ 无讲义，暂缓 |
| | 第 1–4 章（期中二，除 4.9） | ⬜ 未开始 |

---

## 部署

已配好 GitHub Pages（[部署说明](docs/plan/deploy.md)）。推上去后每次 push 自动构建 + 验收 + 发布：

```
https://<用户名>.github.io/Learn/
```

**验收不通过不会部署**——页面有错误时你会收到失败通知，而不是把坏页面推给用户。

## 三条命令

```bash
node src/build.mjs        # 构建全站
python src/verify.py      # 验收（六项自动检查）
node src/inline-fonts.mjs # 只在改了字体/katex.css 后需要
```

**看效果**：直接开 `index.html`，或 `python -m http.server` 起本地服务。

---

## 文档地图

### 要动手写东西

| 文档 | 什么时候看 |
|---|---|
| **[authoring-guide.md](docs/design/authoring-guide.md)** | **写新一节之前**——完整流程，从读旧稿到验收 |
| [content.schema.json](schema/content.schema.json) | 查某个区块有哪些字段 |
| [content-log.md](docs/courses/math105/content-log.md) | 看已经写了多少、还差多少 |

### 要改设计

| 文档 | 什么时候看 |
|---|---|
| [design-system.md](docs/design/design-system.md) | 颜色、字号、间距、组件全貌 |
| [decisions.md](docs/design/decisions.md) | 「为什么长这样」——20 条决策记录 |
| [typography-and-engineering.md](docs/design/typography-and-engineering.md) | **踩过的 16 个坑 + 工业标准** |
| [styleguide/index.html](styleguide/index.html) | 组件活文档，浏览器直接打开 |

### 要规划

| 文档 | 内容 |
|---|---|
| [product-spec.md](docs/plan/product-spec.md) | 功能清单与优先级 |
| [roadmap.md](docs/plan/roadmap.md) | 四个阶段 |
| **[releases.md](docs/plan/releases.md)** | **每个版本做了什么、修了什么坑、差什么** |
| [cost-analysis.md](logs/cost-analysis.md) | 用量分析与省钱办法 |

---

## 目录结构

```
Learn/
├── docs/                        文档
│   ├── design/
│   │   ├── authoring-guide.md         写一节的流程 ★ 写内容前必读
│   │   ├── design-system.md           设计系统全貌
│   │   ├── decisions.md               20 条设计决策
│   │   └── typography-and-engineering.md  踩坑记录 + 工业标准
│   ├── plan/
│   │   ├── product-spec.md
│   │   ├── roadmap.md
│   │   ├── releases.md                版本归档 ★ 每版做完更新
│   │   └── deploy.md                  部署说明 + 踩过的坑
│   └── courses/math105/
│       ├── syllabus.md                大纲与进度
│       └── content-log.md             内容生产记录
│
├── schema/content.schema.json   内容格式定义（11 种区块）
│
├── styleguide/                  设计系统
│   ├── index.html               组件活文档
│   ├── tokens.css               ① 令牌：颜色、圆角、阴影、字体
│   ├── base.css                 ② 基础：重置、版式、三栏骨架、断点
│   ├── components.css           ③ 组件：所有内容区块
│   ├── reveal.css               ④ 交互：卡片动作入口（复制 / 去问）
│   ├── katex-inline.css         字体内联版 KaTeX（构建产物）
│   └── fonts/                   KaTeX 字体源文件
│
├── courses/                     课程内容
│   ├── _template/               新建课程时复制
│   └── math105/ch7/7.1/
│       ├── course.json          课程结构
│       └── content.json         这一节的内容（11 种区块）
│
├── src/
│   ├── build.mjs                构建器（course.json + content.json → HTML）
│   ├── inline-fonts.mjs         字体 base64 内联
│   └── verify.py                验收清单
│
├── logs/                        用量日志与分析
├── archive/                     历史归档，只读
└── index.html                   首页（构建产物）
```

---

## 内容规范（写之前必读）

完整流程见 **[authoring-guide.md](docs/design/authoring-guide.md)**。核心是这五条：

1. **所有文本字段都支持 `$行内公式$` 和 `**加粗**`**——不要手写 `<i>` 或 `<b>`
2. **并排公式用 `\qquad`**——构建器自动拆成竖排（手机上并排必然要横滑）
3. **表头必须是纯文字**——它会进 `data-label` 属性
4. **`meta.drills` 要等于实际自测题数量**
5. **空行（两个换行）表示分段**——不要写 `\n`

---

## 验收清单

```bash
node src/build.mjs && python src/verify.py && node src/verify-interaction.mjs
```

`verify.py` 检查七项，任何一项不为 0 就 FAIL：

| 项 | 阈值 |
|---|---|
| 横向溢出 | 0 |
| 裸 `$` | 0 |
| 裸 LaTeX 命令 | 0 |
| 字体内联 | 20 |
| 外链字体 | 0 |
| 死链 | 0 |
| 全页溢出 + 抽屉探出量 < 栅格间距 | 0 |

再用设计工具在 **390×844 和 1280×800** 各量一遍（**先展开所有 `<details>`**）：
超出屏幕 = 0，文字叠在一起 = 0，对比度不够 = 0。

---

## 两条成本原则

从 [cost-analysis.md](logs/cost-analysis.md)：

**1. 长任务分段开新会话。** 每次请求都重放全部历史，会话越长每次越贵（实测从 19 涨到 38，翻倍）。做完一章就开新的。

**2. 验收合并着做。** 不要「改一点验一次」。能构建期查的（`build.mjs`）别放运行时查（`check_design` 要开浏览器）。

---

## 核心设计原则

这套设计的出发点不是「好看」，是**反 AI 味**：

- **贴纸感**（2px 深色描边 + 4px 硬阴影），不是现代简洁风——要像一本做得好的纸质教科书，不是工作工具
- **一个颜色只做一件事**：橘色大面积要降低饱和度，小面积可以全饱和
- **状态用形态表示**（抬起、描边），不用颜色填充
- **嵌套卡片靠底色分层**，不靠描边
- **一个间距只有一个来源**
- **一个位置只放一个信息**

完整推理见 [decisions.md](docs/design/decisions.md)。