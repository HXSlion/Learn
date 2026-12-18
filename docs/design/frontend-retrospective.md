# Learn 前端打磨复盘与防坑指南（Retrospective）

> 本文件归档 `design/component-lab/` 到 `beta0.1.1` 多轮实测的真实 Bug 与设计铁律。
> **遵循 Trust Stack（架构 > 静态门禁 > 形式化验证 > 文字规则）**：下方大多数高频坑已下沉为机器自动核验，日常改动无需通读长文，直接按子系统跑工具与工作区技能即可。

## 零、机器门禁与验证资产速查（优先执行）

| 验证层 | 入口 / 文件 | 覆盖内容（已下沉，无需人眼背诵） |
| :--- | :--- | :--- |
| **Skill 执行层** | `.agents/skills/verify-input-canvas/` · `verify-motion-theme/` · `verify-plugins-sync/` | 按子系统触发的核验工作流 |
| **Spec 契约层** | `specs/*.mmd`（6 份状态图与不变量） | 草稿纸指针、昼夜 VT、分步折展、插件降级、活几何数学、未来 Supabase 离线同步 |
| **Tool 静态 11 关** | `python src/verify.py` | 溢出、裸 `$`/命令、字体、死链、反色黑胶囊、原生 `title`、彩色 Emoji、第 11 关 WebKit 护盾 |
| **Tool 交互与形式化** | `npm run verify`（`<3s` 零依赖） | 静态 11 关 + 脚本语法/纸耳映射 + `src/verify-formal.mjs`（213 状态穷举 + 1,682 数学属性断言） |
| **Tool 双引擎真机** | `npm run verify:e2e`（CI 发布前强制门禁） | `src/verify-e2e.mjs`（Playwright Chromium + WebKit 双内核冒烟） |

---

## 一、视觉质感与「去 AI 味」铁律

| 现象 / 槽点 | 根因 | 最终方案 | 以后绝不再犯 |
| :--- | :--- | :--- | :--- |
| **满屏彩色 Emoji 显廉价**（`🎨 🧩 📁 ⚡ 📌 🧼`） | 默认顺手用 Emoji 充图标，跨系统渲染不一且破坏硬边纸感 | 自建零依赖 2px 圆角描边线性 SVG 图标库（`icons.mjs`，`currentColor` 自动继承 6 套昼夜主题），CI 扫描强制 `TOTAL_COLOR_EMOJIS=0` | UI 图标一律用 2px 线性 SVG；仅保留极简排版符号（`→ ← ✓ ✕ ＋`） |
| **公式/引用框左侧粗竖色条（AI 味）** | 惯性沿用 Markdown/Notion `border-left: 3–9px` 样式 | 全面改为对称「轻框纸片式」（`1.5px` 柔墨线 + 圆角浅底，四边对称） | 禁止在公式、推导块与预览框使用左侧粗竖条 |
| **原生浏览器控件与纸感风格割裂** | 滚动条（Windows 灰条+箭头）、`range` 滑块、`checkbox`、`<select>`、`::selection` 与原生 `title="..."` 悬停灰白气泡裸奔系统默认样式 | 在 `shared.mjs` 全局定制 5 类纸感控件，模型菜单自绘（`#ask-model-wrap`）；全站清零原生 `title="..."`（有字按钮去冗余，纯图标/色块改用 `data-tip` 纸感气泡），并在 `build.mjs` 加静态拦截 | 新页面凡引入滚动容器、表单控件或悬停提示，禁止裸用系统原生样式与 `title` 属性 |
| **横滑条硬性截断或「羽化遮罩吃掉外边框」**（03 手机进度条双侧硬切、07 文件夹/课程轨左侧硬切、12 手机 `.set-nav` 右边框被抹模糊） | ① 只加静态单侧渐变 `::after` 导致左侧仍硬切；② 把 `mask-image` 直接挂在带 `2px` 边框的外壳容器（`.set-nav`）上，连容器自身边框一起裁淡 | 在 `motion.mjs` 统一抽象 `data-scroll-fade` 双向动态羽化引擎（`has-l` / `has-r` + `ResizeObserver` + `MutationObserver`），全站所有横滑轨一律采用**「外框负责边框阴影、无边框内轨负责横滑与羽化」**双层结构 | **外框保真、内轨羽化**：`mask-image` 严禁直接挂在带 `border` / `box-shadow` 的容器上；凡横滑条必须同时兼顾左右双向动态淡出 |
| **主题配色页选色时「串色/跳色」** | 导航栏高亮与 6 张主题卡片边框都绑在当前页面 `--accent` 上，暗夜紫会染到白昼卡片上 | 设置页导航改为**中性墨纸锚定**、6 张主题卡片各自用真色画窗隔离；插件胶囊开关与选项胶囊用 `--accent / --accent-deep` + 浅白圆点，避免纯反色黑/白块 | 主题画窗独立真色、导航中性稳重、功能开关用主题强调色（不用纯反色） |
| **分段胶囊反复出现「主题纯反色黑块」（复发 2 次：设置页 + 插件说明页 `.mode-seg` / `.mp-mini-seg`）** | 复制旧草稿样式时顺手写了 `--thumb-bg: var(--ink)` / `background: var(--ink); color: var(--bg)`，缺乏构建期硬拦截 | 全站统一收敛为主题强调色胶囊（白昼 `--accent` + `--on-accent`，夜读 `--accent-deep` + `--on-accent`），并在 `build.mjs` 增加静态构建门禁，一旦出现 `(--thumb-bg\|background): var(--ink)` 直接报错阻断构建 | **构建期硬门禁取代人眼复查**：凡二次复发的视觉禁忌一律写入 `build.mjs` 静态断言 |
| **暖米宣纸下顶栏「设置」按钮发绿（`.lab-btn.is-cur-set`）** | 外壳导航层（Chrome）误绑了内容强调色令牌 `--accent-soft / --accent`（在暖米宣纸里为薄荷浅绿 `#E9FBF7` + 深青绿），与中性墨纸顶栏和设置侧栏割裂 | 将 `.lab-btn.is-cur-set` 与第一辑 `重构辑` 按钮统一收敛为**中性墨纸态**（`--lab-surface` 实体纸卡 + `2px var(--line)` + 硬阴影，同 `.lab-nav a.is-cur`） | **外壳导航与内容强调色解耦**：顶栏/侧栏导航激活态只用中性纸墨，绝不借用内容区 `--accent` |
| **首页白昼文件夹选中态太黑太重** | 白昼直接用近黑 `--ink` 做选中胶囊底色 | 改为柔和淡彩印章态（`--accent-soft` 底 + `2px var(--accent)` 框 + `--accent-deep` 字） | 浅色模式下的高频选中胶囊优先用淡彩印章态，慎用大面积纯黑块 |
| **滚动容器把卡片硬阴影/底边「切了一刀」**（复发 2 次：课程页 `.atlas-rail` 底边 + 主站学案页 `.side` / `.rail` 右侧 `4px` 硬阴影齐刷刷被削平） | `overflow-y: auto` 会同时在水平方向建立 padding-box 裁切边界；主站旧样式 `.side` 与 `.rail` 写了 `padding: 26px 0 26px`（`padding-right: 0`），把 `.tree .cur a`、`.rail .box` 和 `.nextbtn` 的 `4px` 右阴影全部一刀切掉 | 全站所有滚动容器（含 `base.css` `.side`/`.rail` 补足 `padding: 26px 8px 26px 2px` 并微增 `--w-side: 236px` / `--w-rail: 232px`；`.atlas-rail` 补 `padding: 3px 9px 16px 3px`；`.v-pills` 补 `padding: 5px 10px 10px 4px`；`.mob-stage-track` 补 `padding: 4px 10px 6px 4px`）统一预留硬阴影安全留白 | **硬阴影 × 滚动容器铁律**：凡带偏移阴影 `Xpx Ypx` 或悬停上移 `Hpx` 的子元素，其**任何** `overflow: auto/scroll/hidden` 父容器（哪怕只写了 `overflow-y: auto`！）都必须四边留足安全 `padding`（`right ≥ X+4px`、`bottom ≥ Y+4px`、`top ≥ H+2px`） |
| **首页单课占位槽暴露开发路径且文字截断**（`MORE COURSES / 新增 courses/<id>/course.json 自动...`） | ① 为多课拓展位随手写了面向开发者的 JSON 文件路径；② 复用了带 `flex: 0 1 280px` + `text-overflow: ellipsis` 的固定宽课程胶囊样式导致文案溢出省略 | 改为纯学生端文案（`更多课程 / 预留拓展位 · 后续课程将自动显示在这里`），并给 `.v-pill.is-slot` 取消固定限宽与单行截断（`flex: 0 1 auto; white-space: normal`） | **学生界面零工程路径、零意外截断**：任何占位提示严禁暴露代码路径/文件名，且占位卡不得继承限宽省略号规则 |
| **AI 伴读面板弹出带粗黑边** | 抽屉左侧叠加 `-6px 0 0 var(--line)` 实心硬阴影 | 移除大面积实心阴影条，仅留 2px 干净纸缘（移动端上拉面板无侧边阴影） | 全高侧边面板避免厚重硬阴影 |
| **公式解剖配色不可扩展** | 按部位写死 4 种彩虹色，符号超过 4 个立刻不够用 | 改为「3 语义色族（输入/运算/输出）+ 编号索引 + 点击焦点退让」 | 色彩映射绑定「语义角色」而非「元素序号」 |

---

## 二、动效物理防坑指南（苹果级手感的底层规律）

| 真实 Bug | 数学/CSS 根因 | 治本方案 | 铁律 |
| :--- | :--- | :--- | :--- |
| **折页工具栏展开时底边连闪两三下**（04 号页 & 所有 `.smooth-fold`） | `灵动` 模式下 `--ease-spring` 是欠阻尼弹簧（过冲 `116.3%` 后**跌破 `100%` 到 `97.4%`**），导致 `overflow: hidden` 反复切掉底部 2px 边框 | 新增**临界阻尼无下冲曲线 `--ease-fold`**（单调逼近 `1.0`）专用于 `.smooth-fold` 与 `::details-content` 高度过渡；把弹性 `--ease-spring` 留给内部无裁切按钮的 `transform` | **裁切型高度容器严禁使用欠阻尼弹簧！** |
| **滑动胶囊在「灵动」模式下冲出外框** | `.lab-slider-thumb` 用了过冲 `16.3%` 的 `--ease-spring`，滑 180px 会穿墙 ~29px | 改用 `--ease-fold`（0% 冲出，紧贴终点丝滑刹停）+ 带框分段器加 `overflow: hidden` 双保险 | 封闭轨道内的滑动指示器必须 0% 穿墙 |
| **零动效模式下折页工具条/闪卡解析完全打不开（Chromium 引擎坑）** | `html[data-motion="off"] *` 写了 `transition-duration: 0.01ms`，触发 Chromium 亚毫秒 `grid-template-rows: 0fr → 1fr` 插值卡死在 `0fr` | 改为 `transition: none !important; animation-duration: 0s !important; animation-delay: 0ms !important;`，折叠区与内部按钮同帧瞬开 | 「关闭动效」禁用 `0.01ms` 黑魔法，直接 `transition: none !important` |
| **按 `End` 键快速跳底导致下方模块永久 `opacity: 0`** | `.m-reveal` 仅依赖 `IntersectionObserver`，高速跳底或运行时切 `motion="off"` 时漏触发 | `initReveals()` 增加 `scroll / resize / End` 兜底扫描（凡 `rect.top <= vh + 60` 立即 `.is-in`），且 `html[data-motion="off"] .m-reveal` 强制可见 | 入场显影必须带视口坐标兜底，绝不让内容卡死在透明态 |
| **连点昼夜切换按钮偶发 `ViewTransition TimeoutError`** | 前一次 `startViewTransition` 未结束时发起新过渡，被取消的 Promise 未加 `.catch()` 变成未捕获报错 | 记录 `activeVt`，新切换前调用 `skipTransition()` 并给 `ready / finished` 均挂 `.catch(()=>{})` | 所有 `startViewTransition` 调用必须防重入并捕获中止异常 |
| **昼夜切换（850ms/680ms）期间页面无法点击与滚动** | Chromium 执行 `document.startViewTransition` 期间顶层快照层即使设了 `pointer-events: none` 仍会冻结命中或把点击落到 `<html>` 根节点上，导致动画结束前无法点按钮/滚动 | 双保险：① `::view-transition*` 设 `pointer-events: none`；② `window` 捕获阶段监听 `pointerdown / wheel / keydown`，一旦用户中途操作立刻调用 `activeVt.skipTransition()` 收尾过渡，若点击被截胡到 `html/body` 则用 `elementFromPoint` 精准补发给光标下方真实控件 | 慢速护眼 View Transition 必须支持「随时打断即刻交互」，绝不冻结用户操作 |
| **课程页漫游图谱圆球紧贴章节标题底边** | 3 节点拱形偏移 `waveY = -12` 叠加大圆半径 `orbR = 20` 导致圆顶向上侵入 `startY - 18`，撞上章头底边 | 将桌面与手机端 `startY` 下移至 `zTop + 102 / 100` 并同步增高章区 `zH`，为拱顶圆球留出 `≥30px` 呼吸缝隙 | 坐标几何排布必须按「最突出的上拱偏移 + 圆球半径 + 阴影」算净空，而非按圆心估算 |
| **粒子庆祝飞到屏幕左上角 `(0, 6px)`（复发于 V2 全部 7 处调用：`08` 诊断树/5秒判型/安检、`10` 钉选/提炼、`11` 随堂测、`07B` 打卡）** | `window.__labBurst(x, y, color)` 定义的是数字坐标，但 V2 新写代码全误传成了 `(domElement, count)`，导致 `left` 变成非法 `"[object HTMLButtonElement]px"` 回退到 `0`、`top` 变成 `6px`；且 `07B` 在 `renderAll()` 卸载原节点后才读元素坐标 | ① 升级 `__labBurst` 原生兼容数字坐标 `(x, y)` 与 DOM 元素，自动取中心点并拦截 `(0, 0)`/零尺寸已卸载节点；② `07B` 打卡在 `renderAll()` 前先采样坐标 | **共享工具函数防误用**：高频特效 API 要么强校验参数类型/范围，要么多态兼容 DOM 节点；凡重绘列表前触发的定位动效必须先采样 `getBoundingClientRect()` |
| **活几何图（09）宽屏半空断线、坐标轴死区跳变、悬停无法固定** | ① 采样区间写死 `[-2.8, 2.8]` 而宽屏实际视野达 `±6.5`；② 用 `|x|<0.22 / |y|<0.22` 死区粗暴防斜率除零导致跨轴瞬间跳号；③ 绑定无条件 `pointermove` 悬停跟随无法定格读数 | ① 曲线边界改为按真实画布宽高比动态计算 `xLim / yLim / rLim`；② 切向改用隐函数梯度向量法（零轴奇点，优雅显示 `水平 ⊥ 竖直`）；③ 改为 GeoGebra 式**按住拖动、松手固定**；④ 在 `PLUGIN-PROTOCOL.md` 正式立项「活几何图模板优先 + 6 条数学画布铁律」 | 数学插图坚持**审定模板引擎优先**（学案只传 JSON 参数），严禁写死采样区、严禁坐标轴硬截断、严禁无条件 hover 跟随 |
| **掌握印章回弹时突然暴涨到 2 倍大** | `lab-stamp-pop` 第 0 帧写死 `scale(2.1)` 且叠了 `--ease-bounce`，常驻徽章点击时先消失再炸大 | 常驻徽章专用原地微压回弹 `lab-stamp-press`（`1 → 0.91 → 1.06 → 1`）；新落墨印章收敛为 `1.18 → 0.96 → 1` + `ease-out` | 已可见元素的点击反馈绝不做消失重建与大幅缩放 |
| **昼夜扩散特效边缘锐利、视觉一般** | `clip-path: circle` 为 1px 硬边，即使羽化圆形扩散在阅读场景仍显花哨且偏快 | 升级为 **850ms 自上而下柔雾幕布（`@property --vt-p` + `linear-gradient(to bottom, ±22%)` 44% 宽羽化）**，节奏舒缓不晃眼；关闭后退回 **680ms** 整帧呼吸渐变 | 护眼阅读产品的昼夜切换忌快忌锐利，优先大宽幅慢速竖向柔雾幕布或 680ms 级慢呼吸渐变 |
| **关掉「昼夜扩散效果」后切主题不同步且闪眼** | 关闭扩散后直接跳过 `startViewTransition`，背景 `0ms` 硬切黑/白，而带 `180ms` 过渡的按钮慢半拍发光；420ms 整帧渐变对比 850ms 幕布仍略显急促 | 关闭幕布时改走 **680ms GPU 整帧交叉溶解（`data-vt-fade="on"`）**，并在状态变更瞬间加单帧 `is-theme-snap` 锁确保全页所有按钮同帧变色；零动效下同帧瞬切 | 关闭特效不等于裸切硬闪——应降级为舒缓的整帧同步交叉溶解 |
| **分段滑块首帧从 0px 展开 / 切换滞后** | 初始加载或隐藏 tab 切出时用动画模式同步滑块位置 | 首帧与 tab 显隐切换时传 `instant = true` 瞬间落位，仅用户点击切换时走过渡动画 | 初始布局与容器显隐永远 `instant` 对齐 |

---

## 三、多端交互、可扩展性与防爆仓清单

1. **鼠标 / Apple Pencil / 触控三端拖轨 + 可拖刻度游标针**：
   - 凡是长得像滑块/刻度游标的组件（如展台橙色指针 `#vernier-needle`），**绝不能只做 `pointer-events: none` 装饰**，必须真正可点击、可 1:1 拖动并实时切课、松手磁吸回刻度中点（同时支持键盘左右键）。
   - 横向胶囊轨仅写 CSS `overflow-x: auto` 时，桌面鼠标与 iPad Apple Pencil（`pointerType === "pen"`）均无法拖动。通过 `motion.mjs` 的 `data-drag-scroll` 统一接入指针拖拽（`5px` 防误触阈值，拖动取消点击，拖动时暂停 `scroll-snap`）+ 滚轮纵转横，同时为手指保留原生 `touch` 惯性。
2. **手机端漫游图谱视觉均衡（`< 540px`）**：把节点贴左缘会导致右半屏空洞；改用居中对称 S 弯星轨（`28%` / `72%` 左右交替），用 `top: y - orbR` 让圆球圆心精确锁在 SVG 曲线顶点上，章间细线箭头 `⌄` 居中于中轴 `50%`，实现 0 重叠、0 裁切、0 横滚。
3. **防止后期内容变多后布局崩坏**：
   - 课程页右上角快捷切换仅限**当前文件夹内课程**，超出上限自动收纳进 `＋N ▾` 检索弹窗。
   - 首页文件夹槽、10 号页多会话条、侧边插件坞与章节进度分布全部采用限高/单行横滑 + 固定操作按钮。
4. **暗夜草稿纸笔色所见即所得**：暗夜模式下色板预览必须直接展示实际落墨颜色，避免白昼色板与暗夜画笔色脱节；无外阴影防侧边裁切。
5. **数学公式 100% KaTeX 化**：考前冲刺与题型自检中的数学表达式严禁手写 Unicode/纯文本拼凑，全部编译期 KaTeX 渲染，且判题走选项索引而非脆弱字符串匹配。

---

## 四、文案、信息架构与零负担设计

1. **顶栏只留高频零负担操作**：撤掉顶栏里的「色盘」与「动效」按钮，只保留一键「白昼 / 夜读」（自动在设置里绑定的两套默认主题间切换）+「设置」入口，避免学习时因调参分心。
2. **好的产品，用户上手自然会用**：删去「切换下方文件夹波段 · 游标轨支持多课横向滑动」「点击右侧凸出纸耳…」「这一页的丝滑细节」以及与标题意思重复的红框小标签（`.sum-tag`）。
3. **界面只讲人话，黑话与开发参数留给文档**：界面全面清零 `Baseline / 基线 / Harness / 脚手架 / 热插拔 / 语义令牌 / runtimeVersion / schemaVersion / 伴读抽屉 / 星团 / 标本检视舱`（已加自动化扫描 `TOTAL_JARGON_FILES=0`），设置项说明也不暴露 `850ms / 680ms` 这类开发参数，只描述直观感受；专业协议保留在 `PLUGIN-PROTOCOL.md`。
4. **插件命名极简化 + 预览内聚**：插件名压到 3–4 字（`基础阅读`、`公式解剖`、`活几何图`、`分步例题`、`红板盲背`、`草稿纸`、`AI 伴读`、`判型速测`），配紧凑 `L1–L4` 标签，采用「左列表 + 右实时交互预览（手机端行内展开）」，并配独立二级说明页 `plugin-guide.html` 讲清「L3 缺数据时本节自动关闭，不影响全局开关」。

---

## 五、CSS 架构与调试踩坑实录

1. **CSS 简写 `background:` 意外清空 `background-image:`**：`.model-sel` 后写 `background: var(--lab-surface)` 抹掉了全局 `select` 的自定义箭头背景图——局部换底色必须用 `background-color:`。
2. **旧全局类优先级压过新组件**：主站旧样式 `.xa .xa-theorem`（优先级 `0,2,0`，带 `9px` 左竖条）压过了 `.kcard-quote`（`0,1,0`），导致左竖条顽固残留。合入主站前务必先清理旧样式冲突。
3. **原生 `<select>` 跨引擎箭头差异**：部分 Chromium WebView 即使设 `appearance: none` 仍会残留原生黑三角，叠加自定义背景图会出现双箭头；少量选项的精品下拉框直接自绘纸感菜单更稳、颜值也统一。
4. **静态死链检查兼容带参 URL**：`course-page.html?course=math105` 在死链校验前需同时 `.split("#")[0].split("?")[0]`，避免误报。

---

## 六、合入主站前的「防返工」10 条自检清单

在后续进入 Phase 0–3 主站合入时，每次改动对照以下 10 条逐一过筛：

- [ ] **0 彩色 Emoji**：运行扫描确认渲染 HTML 中无彩色 Emoji，全用 2px 线性 SVG。
- [ ] **0 工程黑话与冗余提示**：用户界面无内部架构术语、无重复解释标题的副标签或说教式操作提示。
- [ ] **0 左侧粗竖条**：公式、推导、引用与预览块统一对称轻框纸片。
- [ ] **原生控件全纸感化**：滚动条、滑动条、复选框、下拉菜单、文字选中高亮在 6 套昼夜主题下无系统违和感。
- [ ] **折展、滑轨与滚动容器零裁切**：所有 `overflow: hidden` 折展与封闭轨道滑块走临界阻尼 `--ease-fold`；所有带硬阴影子卡的滚动容器留足右/底安全 `padding`，绝不削平底边。
- [ ] **零动效真正瞬时同步**：`data-motion="off"` 下检查 `duration` 与 `delay` 全部归零。
- [ ] **三端横向操作畅通**：横向胶囊轨支持鼠标拖拽、Apple Pencil 拖拽、滚轮横移与触控惯性，且拖动不误触点击。
- [ ] **五端容量与响应式压测**：**PC `1440×900` · iPad 横屏 `1180×820` · iPad 竖屏 `820×1180` · 阔折叠 `660×860` · 手机 `390×844`** 均保持 `scrollWidth <= innerWidth`（0 横滚），验证多课程/多章节/多插件不溢出。
- [ ] **0 反色黑胶囊 & 外壳中性锚定**：`build.mjs` 静态门禁拦截 `var(--ink)` 反色开关/胶囊；顶栏与设置导航仅用中性纸墨，不误绑 `--accent-soft`。
- [ ] **L3 插件缺数据优雅静默**：缺失字段时本节自动隐藏，无空壳报错，不改写全局开关。
- [ ] **双站校验全绿**：`node src/build.mjs`、`node src/ask.mjs`、`node design/playground/build.mjs` 与 `python src/verify.py` 全部通过，浏览器控制台 0 报错。

---

## 七、Beta 0.1 合入主站期新增避坑记录（Phase 0–2 实录）

1. **旧 `verify.py` 的 `h.find('<body>')` 盲区**：主站 `<body class="xa">` 含属性，导致旧脚本跳过正文漏检 11 处未渲染 `$...$` 标签。已修正为 `h.find('<body')` 并升级为 10 项静态硬门禁。
2. **KaTeX `\sqrt` 多行 SVG `path` 撕裂段落/列表**：`katex.renderToString()` 输出的 SVG `<path d="...">` 内含 `\n`，若外层渲染器按 `\n` 切列表会破坏 SVG DOM。已在 `src/core/render-math.mjs` 统一 `.replace(/\r?\n/g, " ")` 根治。
3. **搜索索引必须覆盖正文小节标题与关键词**：仅索引 `course.json` 小节名会漏搜「正交轨道」「欧拉法」「Wallis」等核心子概念；构建期从 `content.json` 抽取 `meta.dek` + `blocks[].{label,title}` 注入搜索池后彻底解决。
4. **实验工坊演进纪律（避免双份代码分叉）**：探索期原型并入主站后归档至 `archive/component-lab-2026-12/`，日常只保留直连主站 `src/core/` 与 `styleguide/` 的轻量活沙盒 `design/playground/`，绝不再维护第二套独立样式壳。

---

## 八、iPadOS Safari / WebKit 兼容铁律（Apple Pencil 与跨内核动效实录）

> 源于 iPad Safari 真机 Apple Pencil 实测暴露的两类典型跨内核问题：草稿纸高频写字触发系统蓝框选区/断笔，以及多处页面动效在 Safari 下比桌面 Chrome 快出数倍。

| 真实故障 | WebKit / iPadOS 底层根因 | 已落地的治本方案 | 自动化门禁（`verify.py` 第 11 关） |
| :--- | :--- | :--- | :--- |
| **Apple Pencil 高频写字把草稿纸或「清空」按钮框选成蓝框并弹出黑条、笔画碎成点** | ① 缺 `-webkit-user-select:none` 与 `-webkit-touch-callout:none`（Safari 忽略无前缀 `user-select` 且会沿 DOM 向上抓邻近按钮文字）；② iPadOS 的长按选区/放大镜/Scribble 绑定在 Touch Events 上，仅靠 `touch-action:none` 与 `pointerdown` 拦不住；③ 缺 `activePointerId` 锁定与掌托过滤，手掌边缘轻触会抢占画笔指针触发 `pointercancel` | 四层护盾：① 整块草稿纸与工具栏加全套 `-webkit-user-select`/`-webkit-touch-callout`/`-webkit-tap-highlight-color:transparent`，按钮加 `touch-action:manipulation`；② 仅在 `<canvas>` 上用 `{passive:false}` 拦截 `touchstart`/`touchmove`/`gesturestart`，容器拦 `selectstart`/`contextmenu` 并清理残留选区；③ 锁定单 `activePointerId` + `getCoalescedEvents()` 高频采样 + **智能笔/指分工**（检测到 Apple Pencil 自动切入「仅笔写 + 单指平移画布」，提笔 350ms 掌托静默窗 + 宽接触面过滤，工具栏可一键切换）；④ 同步覆盖活几何图、拖拽闪卡、首页游标轨 | 扫描所有 CSS 规则块：凡 `user-select:none` 必须配对 `-webkit-user-select:none`；凡 `touch-action:none` 必须配对 `-webkit-touch-callout:none` |
| **例题 3 阶展开在 Safari 下 0ms 瞬开瞬关** | 依赖 Chromium 独占特性 `interpolate-size:allow-keywords` 与 `::details-content`，Safari 无法对 `block-size: auto` 插值 | 移除 `interpolate-size` 与 `::details-content`，在 `scaffold-example.mjs` 统一实现支持中途打断的跨内核 WAAPI 高度折展器 `window.__labToggleDetails`（覆盖例题分步、传统解析与自测核对答案） | 禁止 CSS 出现 `interpolate-size:allow-keywords` 与 `::details-content` |
| **折页工具栏、草稿纸拉出、胶囊滑块在 Safari 体感过快或瞬移** | ① `--ease-fold` 原先用 11 段 `linear()` 在前 38%（129ms）就走完 89% 位移，且 WebKit 对 `grid-template-rows` + 多点 `linear()` 易丢帧；② `installSlider` 的 `ResizeObserver` 监听子元素微小字重抖动，触发 `move(true)` 强制 `transition:none` 掐断滑块动画 | ① 统一改用 Chrome/Safari 1:1 合成层 `cubic-bezier(.22,1,.36,1)`（`--dur-fold: 380ms`）；② `ResizeObserver` 仅在容器 `clientWidth/clientHeight` 真实变化 `>=2px` 时才瞬移对齐 | 持续归档 + 浏览器交互验证 |
| **认知航图点击跳转在 Safari 滚得比桌面快 2–3 倍** | Safari 原生 `window.scrollTo({behavior:'smooth'})` 时长固定 ~180–240ms，远快于 Chrome | 在 `motion.mjs` 新增基于 `performance.now()` 真实时间驱动的 `window.__labScrollTo(y)`（500ms 五次缓动，用户触控/滚轮/按键即刻让出控制权），接入 `reading-flow.mjs` 与 `course-page.mjs` | — |
| **数学背景画布在 120Hz ProMotion 屏双倍速** | `living-canvas.mjs` 硬编码每帧 `t += 0.016` 且阻尼系数固定 `0.08`，无真实时间 `dt` | 改为 `requestAnimationFrame` 时间戳真实 `dt`（封顶 `0.05s`）+ 指数衰减 `1 - Math.exp(-5 * dt)` | 拦截脚本内硬编码 `t += 0.016` |
| **昼夜 850ms 柔雾幕布在 Safari View Transition 内易跳终态** | WebKit 对 `::view-transition-new(root)` 内 `@property --vt-p` 自定义属性插值支持不稳定 | 改用零 `@property` 的 `mask-size: 100% 260%` + `mask-position: 0% 100% → 0% 0%` 合成层羽化扫过动画 | 禁止 CSS 出现 `@property --vt-` |

---

## 九、组件复用与「何时另起炉灶」决策边界（v0.2.4 复盘台重构实录）

> 源于 `review.html` 早期版本实测暴露的问题：众多按钮与卡片切换零动画、展开解析时草稿纸被销毁清空、手抄了第二份草稿纸 DOM。根因不是漏写一两条 CSS，而是赶新页面时退回「全量 `innerHTML` 重建 + 另造局部类名」，绕开了 `motion.mjs` 与 `scratchpad.mjs` 的现成底座。

### 1. 复盘台三大根因与防复发改造
1. **破坏性全量 `innerHTML` 杀动画**：把「局部展开（解析/背面/错因/文字↔草稿纸）」和「切换实体对象（下一题/换兄弟题）」混成同一个 `innerHTML` 重绘函数，直接摧毁所有 CSS 过渡并清空画布。
   - **治本**：拆成「切换实体对象时挂载骨架 + `.lab-swap-in` 换场」与「同题局部交互走 `syncInPlace` 原地切 `.is-open` / `.is-on`」，并在 `src/verify-e2e.mjs` 增加**DOM 对象同一性断言**（`canvasAfter === canvasBefore && stageAfter === stageBefore`）。
2. **新造类名逃逸全局触感与滑动胶囊**：`motion.mjs` 原先只按类名白名单挂按压反馈，新页面的 `.rv-chip` / `.rv-gbtn` / `.rv-work-sw` 全部漏接。
   - **治本**：在 `motion.mjs` 下沉通用属性原语 `data-press`（全局弹簧按压）与 `data-slide-clip`（配合 `data-slide-group` 自动裁切滑轨），新页面无需改 `motion.mjs` 即可一键接入；草稿纸由 `scratchpad.mjs` 导出唯一运行时挂载器 `window.__learnMountScratch(host, id)`，彻底消灭复制粘贴 HTML。
3. **文案反说教与按需引导**：删除与 KPI 100% 重复的副状态栏、空日期尾字、每张快闪卡重复复读的引导句以及「0 题仍输出高发建议」的违和文案；只保留空态路径说明与判定按钮的超短排程反馈。

### 2. 什么时候必须复用？什么时候应当另起炉灶？

| 维度 | 必须复用（Zero-Tolerance Reuse） | 应当另起炉灶（Legitimate New Build） |
| :--- | :--- | :--- |
| **物理交互底座** | `motion.mjs` 全套原语：`data-press`、`data-slide-group`、`data-slide-clip`、`.smooth-fold` / `.is-pop`、`.lab-swap-in`、`__labFlip`、`__labScrollTo`、`data-drag-scroll`、`data-scroll-fade`、`data-tip`、`__labBurst`。各写各的一定会导致 Chrome/Safari 手感分裂和 `data-motion="off"` 失灵。 | 仅在 `design/playground/` 探索期试错新物理范式时允许另写；定型入主站必须收编回 `motion.mjs`。 |
| **同能力独立插件** | 草稿纸（`scratchpad.mjs` 的 `scratchpadHtml` / `__learnMountScratch`）、线性图标（`icons.mjs`）、数据账本（`store.mjs`）、BYOK 客户端（`ai-client.mjs`）。同能力严禁复制粘贴第二份 DOM 或逻辑。 | 仅当现有插件的交互模型与目标场景本质冲突（而非缺一两个参数）时，才建新插件。 |
| **领域认知引擎** | 学科外壳与共性交互（折展、进度、印章）依然挂接统一原语。 | **不同学科的认知结构必须另起炉灶**：例如 CS 201 的代码步进追踪器、MATH 206 的概率分布参控画布，绝不硬塞进微积分公式解剖模板里凑合——**底座复用，业务分家**。 |
| **页面专属布局** | 布局内部的按钮、分段器、折展面板照常挂原语属性。 | 复盘台 KPI 4 格、A4 错题急救单、首页档案墙这类单页专属排版，直接写清晰可控的页面 CSS，**不为了“复用”而过度抽象成僵硬的万能组件库**。 |

> **一条红线**：任何包含用户输入（`textarea` / `input`）或有状态子插件（`canvas` 草稿纸 / 活几何图）的卡片，其内部局部交互（展开解析、切工作模式、打标签）**严禁对父卡片执行 `innerHTML` 全量重建**。

### 3. 全站零跳动滚动条与原生日期框避坑（v0.2.5）
- **根文档常驻预留滚动条沟槽**：仅在侧栏加 `scrollbar-gutter: stable` 无法阻止 Windows 桌面端切换长短页面/展开解析时整页因 7px 滚动条显隐而左右闪跳。已在 `styleguide/controls.css` 给根文档补齐 `html { scrollbar-gutter: stable }`（`@media print` 还原 `auto`），并把 `motion.mjs` 弹窗滚屏锁 `__labLockScroll` 改为前后 `clientWidth` 差值补偿，杜绝双倍右留白。
- **禁裸用 `<input type="date">` 与无体感半成品**：系统原生日期弹窗与纸墨风严重割裂，且低频/缺乏即时反馈的设置项不得常驻主操作区；未来做完整考前冲刺计划时再使用纸感自绘日期或快捷节奏组件放进设置/课程页。
