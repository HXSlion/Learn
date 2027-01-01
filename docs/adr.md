# Learn 架构决策记录（ADR）

> 历史里程碑 M1 至 M17 的前期决策记录保存在 [pedagogy-and-craft-constitution.md](design/pedagogy-and-craft-constitution.md)。自 M18 起，新增重大架构决策同步登记于本文件。

---

## ADR #24（2026-12 M18：Learn MCP 零依赖服务、本地私有课程隔离与内容寻址 FSRS 卡片键）

- **状态**：accepted
- **日期**：2026-12-30

### 背景与问题
日常多项目协作产生的 AI 工程、多代理编排、软件架构与交付复盘案例需要统一汇入 Learn 的 `Learn with AI` 课程，并复用课程星图、节内星图与 FSRS 间隔复盘台。但同时存在四项约束：
1. 不能为本地辅助工具向 Learn 静态主站引入重型第三方 MCP SDK 依赖；
2. 个人工程案例包含项目细节与未脱敏内容，绝不能通过默认构建或 GitHub Pages 流程泄露到公开主站；
3. 随着未来持续运行 `curate_course` 追加新概念与新案例，已复习卡片的 FSRS 排期键不能发生顺序漂移；
4. 业务编码代理与策展流程可能并发读写本地知识黑板，不能发生丢行或半写损坏。

### 最终决定
1. **纯 Node ESM 零依赖 MCP 服务（`src/mcp/hub-core.mjs` + `src/mcp/server.mjs`）**：
   - 仅依赖内置 `node:*` 模块实现标准换行分隔 stdio JSON-RPC 2.0 协议，暴露 `query_concepts`、`submit_teaching_note`、`curate_course`、`export_check`、`hub_status` 五个工具，与 `Workflow-RSI/learn_hub.py` 保持 100% 数据契约一致。
   - 协议层强制渐进式披露：`query_concepts` 仅返回极简进度索引与教学引导，绝不返回概念全文。
   - 写入 `concept-ledger.json`、`inbox.jsonl`、`curated-course/course.json` 与单概念 Markdown 一律采用原子临时文件加 `rename`，并配合 15 秒过期自回收的短锁 `.hub.lock`。
2. **`_local_private/` 物理隔离输出与只读挂载适配器（`src/mcp/curated-adapter.mjs` + `src/build.mjs` + `src/scripts/dev-private.mjs`）**：
   - 默认公开构建 `npm run build` 绝不读取本地黑板，且对 `visibility !== "public"` 课程执行硬过滤；公开首页、课程页、复盘台与设置页不输出任何私有课程标识或私有角标文案。
   - 本地私有预览 `npm run build:private` 与 `npm run dev:private` 以只读方式从本地黑板在内存合成 `learn-with-ai` 课程、知识图谱与节内学案，强制输出到 `.gitignore` 忽略的 `_local_private/` 目录（禁止 `--include-private` 直接覆写仓库根目录）。
   - 本地私有首页将 `Learn with AI` 独立归入「本地私有」分组并配柔和浅染底「仅本地可见」角标；公开模式设置页在导出 JSON 备份时按已构建公开课清单自动过滤非公开课程键，防止同源 `localStorage` 跨预览模式串联泄露。
3. **内容寻址 FSRS 卡片键（三阶稳定性保护）**：
   - `curated-adapter.mjs` 为每个概念生成结构化 `content.memory[]` 并声明稳定键 `concept-<cid>-core`，同时按概念首次入箱时间戳确定性排序避免新概念插入导致老节号移位。
   - `src/build.mjs` 的 `cardKey()` 优先使用显式键并为 `learn-with-ai` 禁用 `::mem-N` 顺序自增键，并在构建末段增加硬断言阻止回退。
4. **双层自动化隐私红线门禁（`src/verify-privacy.mjs` + CI `_site` 校验）**：
   - 扫描公开构建产物及 `--site-dir _site`，强制拦截 `learn-with-ai`、`local_private` / `仅本地可见`、本机绝对路径与疑似密钥四类违规，并内置 `--self-test` 对四类违规样本逐一反例自证。
   - 接入 `npm run verify` 与 `.github/workflows/deploy.yml` 的 `Prepare site` 之后、`upload-artifact` 之前，形成不可绕过的发布前红线。

### 二阶与三阶权衡（及淘汰方案）
- **为何不引入 `@modelcontextprotocol/sdk`**：MCP stdio JSON-RPC 2.0 核心面不足 200 行；引入外部包会污染 `package-lock.json`、放大供应链与 CI 缓存体积，且静态站运行时并不需要传输层多协议适配器。
- **为何不在仓库 `courses/learn-with-ai/` 落盘生成源文件**：落盘极易被误 `git add` 进公开提交；纯内存只读合成配合 `_local_private/` 忽略目录，将私有源码彻底留在仓库之外。
- **为何在公开页面模板中避免出现私有文案字面量**：即便运行时分支不渲染，HTML/JS 中的残留字面量既会造成信息暴露也会与静态隐私门禁冲突；按构建态 `hasPrivateCourses` 条件生成模板可让公开产物零残留且门禁零例外白名单。
- **为何拒绝顺序键 `::mem-N`**：随着策展不断新增概念和案例，顺序键会导致所有既有概念的 FSRS 复习间隔整体错位（三阶长期数据腐烂）；内容寻址键配合创建时间稳定排序可在跨年持续累积中保持排期稳定。

---

## ADR #25（2026-12 M19：Learn with AI 三层解耦与开放叙事精写学案适配层升级）

- **状态**：accepted
- **日期**：2026-12-31

### 背景与问题
M18 跑通了本地私有黑板与零依赖 MCP 服务，但 `src/mcp/curated-adapter.mjs` 仍直接把收件箱里的简短素材硬套进旧版 `tip`、`why`、`steps`、`recap` 四张厚框卡片，并混入五句写死的领域类比套话。这种做法违背《Learn 写作宪法》，既无法承载行内夹注、多问一句、可点击关系图与工程自测，也让日常编码代理与精写学案的职责互相牵扯。

### 最终决定
1. **三层物理职责解耦（对齐上游 ADR-0005 与 `learn_hub.py`）**：
   - 采集层继续由业务代理轻量写入 `inbox.jsonl` 并归并到 `curated-course/concepts/<cid>.md`；
   - 精写层在本地私有目录新增 `curated-course/lessons/<concept_id>.json`，按 Learn 写作宪法独立撰写 `layout: "open"` 现代开放叙事学案；
   - 渲染适配层 `src/mcp/curated-adapter.mjs` 只读挂载本地黑板，优先加载精写学案并原样保留全部现代组件（`narrative`、`glosses`、`curiosities`、`diagram`、`codeDissect`、`table`、`drill`、`recap` 等）。
2. **构建上下文、节内 2D 星图与内容寻址 FSRS 自动补齐**：
   - 加载精写学案时自动补齐 `meta.course`、`meta.chapter`、`meta.section`、`meta.layout = "open"` 与按实际题项统计的 `meta.drills`，同步 `minutes`、`dek`、`titleEn` 与 `lessonStatus: "authored"` 到课程索引和课程星图节点；
   - 按章节序号前缀（如 `01` 与 `01B`）或连续语义类型自动生成 `blockGroups` 与 `blockFingerprint`，使精写学案与草稿概念原生接入节内 2D 概念星图和精读切换；
   - 保留精写学案自带的 `concept-<cid>-*` 稳定记忆卡并校验 `blockIndex` 边界，缺省时自动兜底生成 1 张 `concept-<cid>-core` 核心记忆卡，禁止回退到 `::mem-` 顺序键。
3. **清除古早厚框兜底与写死类比**：
   - 删除旧版 `tip` / `why` / `steps` / `recap` 合成代码与 `DOMAIN_PYTHON_ANALOGIES` 写死套话；
   - 尚未精写的概念降级为极简 `layout: "open"` 开放叙事草稿，仅用干净的 `narrative` 段落呈现原始要点与跨项目案例记录，并在 `meta.dek` 与区块标签明示「原始素材草稿，等待策展精写」。
4. **隐私门禁与状态契约同步**：
   - `src/mcp/hub-core.mjs` 同步创建 `curated-course/lessons/`、`writeCourseManifest()` 输出 `lessonPath` / `lessonStatus` / `status`、`hubStatus()` 新增 `authored_lessons` 计数；
   - `exportCheck()` 同步全量扫描 `curated-course/lessons/*.json`（含未登记账本的孤立文件），拦截本机绝对路径与疑似密钥；
   - `src/mcp/verify-mcp.mjs` 与 `src/verify-e2e.mjs`（`verifyM18`）同步升级为覆盖精写开放叙事交互、极简草稿降级、孤立文件隐私拦截与开放叙事 Schema 负例的双引擎回归门禁。

### 二阶与三阶权衡（及淘汰方案）
- **为何淘汰代码字符串拼接自动生成长学案**：三行短素材无法通过模板凭空扩展出符合写作宪法的机制深讲与自测题，强行拼接只会制造重复套话与厚框噪音；显式区分「已精写开放叙事」与「极简素材草稿」可保持真实信息密度。
- **为何在 `exportCheck` 中额外观测未登记的孤立 `lessons/*.json`**：手工撰写的精写草稿可能先落盘再入账，只按账本键循环会在脱敏检查中漏掉孤立文件；按目录全量扫描彻底堵住这一盲区。
- **回归依据（`verifyM18` 断言更新）**：原 M18 仅校验 3 张草稿 `-core` 卡键；升级后隔离样板同时包含 1 节精写开放叙事（2 张 `concept-blackboard-pattern-*` 卡 + 2 张 `gloss-*` 卡）与 2 节极简草稿（2 张 `concept-*-core` 卡），故将复盘卡校验升级为覆盖 6 张内容寻址键（严格禁止 `::mem-`）并新增节内星图切换、行内 `gloss`、多问一句、`diagram` 节点、`drill` 展开及草稿去厚框断言。

## ADR #26（2026-12 M20 六环节星图、概念出处与工程英语）

### 背景

工程记录的先后顺序无法证明学习依赖。专项笔记混入主课后，学生难以分辨哪些经验可以迁移到其他项目。精写学案还需要说明名称的适用范围，并保留历次实践与英文原词。

### 决策与取舍

1. `src/mcp/curated-adapter.mjs` 通过可选的 `course-map.json` 选择主课概念，按照六个工作环节组织章节。只将两端存在的显式因果关系转换为学案连线。专项笔记保留在原账本。没有地图时继续兼容旧版领域分组。
2. `src/core/graph-layout.mjs` 的 `weekLayout` 已为空组提供有限尺寸。`src/verify-graph.mjs` 的 `checkLayout` 要求知识树没有组框。因此环节流图和目录保留空组头，知识树仅在真实卡片标注步骤。虚构学案会污染进度分母和复盘记录，故不采用。
3. `src/pages/section-page.mjs` 将可选的 `authority` 绑定首个原块。顺读、精读和打印共享同一份出处与使用提示。`lessonEdges` 按块组 ID 映射，桌面四节点以阶梯布局预留文字位置，窄屏改为纵向连接。省略过渡数据时保留原有布局与顺序。
4. `src/plugins/open-narrative.mjs` 将可折叠表格拆成主表和续表。两表共用列布局与手机字段名。续表外层复用 `.smooth-fold`，避免表格行参与网格布局导致错位。打印展开所有历史记录。
5. `bioOutput` 保留既有块名和记忆卡键。单概念学案复用 `resolveTermAnchor` 严格核对每个引用。工程英语使用独立的复盘提示语，缺少整句素材时省略对应标签。公开课原有容量门槛、文案和词典保持兼容。
6. 地图中未参与渲染的文字也可能包含敏感数据。`src/mcp/hub-core.mjs` 的 `exportCheck` 独立扫描整份地图。`src/mcp/m20-fixture.mjs` 在系统临时目录生成合成数据，浏览器回归不依赖真实黑板。

### 回归依据

原有 M18 与 M19 样例没有显式地图，也没有独立的工程英语词典。保留原有断言和性能阈值，在 `verifyM18` 内追加 `verifyM20`，由 ci 和 full 两档共同执行。在 `0613429` 回放同一份合成数据时，旧版输出 1 组、4 个节点、3 条同域递进边，放行失效的 `gl:missing` 和地图中的本机路径。新版输出 6 组、3 个节点、1 条显式因果边，拒绝错误引用并阻止导出。双端测试同时检查折展、打印、过渡标签、词典和复盘文案。

### Windows WebKit 词典导航复现

在 Windows 上使用 Playwright WebKit 27.2，直接访问词典六次均成功。开启跨文档转场后，从课程星图和目录点击词典链接都曾触发页面崩溃。只在目标页退出跨文档转场后，星图、目录、学案三个入口均成功。Chromium 在目标页单独退出转场时会报告 `InvalidStateError`，因此 `src/pages/glossary-page.mjs` 只在私有词典通过 `@supports (-webkit-hyphens:auto)` 应用兼容样式。页面内部的主题切换、表格折展和英语练习动效继续启用。

### M20 补记：跨页批注与宽屏折展（Actions 52814381893）

**批注写入。** 学案与设置页共用 `learn.notes.v1`。在 `77d1e62` 上让设置页读取后暂停 480 ms，学案会在 200 ms 退场后删除记录，随后设置页用旧快照恢复已删除的文字。两页最终都能收到存储事件，等待更久也无法纠正错误数据。原远端日志没有记录两次写入的先后次序，本地回放证实这条路径能复现同一超时。

`src/core/math105-legacy-notes.mjs` 的 `withNotesLock` 让支持 Web Locks 的浏览器按存储键排队。学案操作和备份导入取得写权限后才读取、合并并写回。动画和反馈留在锁外。未提供 Web Locks 时沿用同步存储路径，无法保证跨进程互斥。

**回归依据。** 取得写权限是异步操作。`verifyLiveUpdates` 先确认编辑、追加和标星已完成，再同时阻塞删除与导入，观察两个请求都已排队后释放。保留原有 15 秒超时和批注顺序断言，额外核对设置页存储及学案可见文字。相同的 480 ms 延迟在修复后保留全部三条目标批注。隔离副本省略删除操作后，最终内容校验仍在 15 秒超时。

**宽屏折展。** `verifyM12` 通过 `check` 累计失败，远端 1280 px 帧间隔中位数 42 ms 超过 35 ms 预算。该页没有可折叠历史表。WebKit 在展开期间会为页边星光绘制整幅 SVG，包括被正文遮罩完全覆盖的区域。`src/core/observatory.mjs` 改为共用星图原点的两条窄幅填充，保持原来的渐隐、星烁和打印行为。两核 WebKit 专项中，宽屏中位数由一次临界失败的 35 ms 降至 22 ms。M12 采样与阈值均未修改。隔离副本在折展期间逐帧阻塞 55 ms，桌面和手机均触发失败。

### M20 补记：长帧后的航图滚动（Actions 52834641023）

`verifyResponsive` 在 1180×820 的 MATH 105 §9.5 从页首跳转至第四阶段。`src/core/motion.mjs` 的 `__labScrollTo` 以首个动画帧计时。旧版用总经过时间计算进度，78 ms 至 760 ms 之间没有回调，下一帧便接近 820 ms 动画的终点。远端日志不足以定位这次停顿的具体任务。本地 WebKit 同页检查时字体已就绪，未加载页边星光，没有待显示的图片或延迟布局块。

`createScrollClock` 对动态锚点每帧最多累计 50 ms，正常帧率下按实际时间推进。长帧后实际完成时间会延长，期间仍逐帧重测目标并支持主动打断。固定坐标滚动保留原时长。`src/verify-formal.mjs` 新增 550 和 820 ms 两档时间戳回放，原端到端采样、断言和阈值均未改动。

隔离页面回放 0、47、78、760、908 ms，并在中途阻塞 682 ms。旧版从 3 px 跳至 5609 px，新版依次到达 26、99 px 后继续滚动，最终到达 5611 px，误差 0.27 px。零毫秒瞬跳、提前 5 px 停止及第四阶段缺失当前高亮的错误副本，修复前后均被原门禁拒绝。

### M20 补记：设置页导入完成信号（Actions 52837973292）

在 `4e1d1b3` 上占用批注锁，点击恢复后立即读取只得到 0 门课的画布数据，释放锁后才恢复 4 门。再次点击会重复排队。`src/pages/settings-page.mjs` 先写入独立字段，再等待批注。文件与文本恢复共用忙碌状态，成功后才更新备份时间。失败时保留独立字段的处理结果并提示错误。
`src/verify-e2e.mjs` 按 `#import-result` 的完成序号等待本次结果，避免误用上次相同提示。并发测试先验证排队再释放锁。新版在等待期间已写入 4 门课且只有一个排队请求。隔离副本跳过画布写入并伪报成功时，新检查和原有 JSON 全量比对都失败。保留原损坏数据断言与超时标准。

## ADR #27（2026-12 M21 阅读进度、课程导航与手机首屏）

**问题。** 学生在窄屏顺读时，阶段条的顶边消失。课程导航、标题和筛选又占用了大量首屏空间。桌面顺读同时展示横向阶段条和右侧进度栏。旧版对两个入口分别维护显示规则，移除其中一个会影响节点跳转。

**阅读进度。** 层叠上下文规定一组元素的绘制顺序。吸顶阶段条自身建立这个上下文，负层级伪元素仍然绘制在容器底色和边框上方。原遮罩从顶部外侧 8 px 开始，高 24 px，恰好覆盖顶部 16 px。继续降低层级无法修复它。`src/plugins/reading-flow.mjs` 删除遮罩，保留实底和完整边框。细彩条按照自身高度上移 100%，使下边缘始终对齐顶栏底边。不同风格与设备采用不同线宽时无需同步常数。宽度超过 1180 px 时，`src/pages/section-page.mjs` 让右栏也使用同一组节点。窄屏或专注模式使用横轨。两种入口共享锚点、当前节点和滚动逻辑，保留 1 px 定位验收。

**课程入口。** `src/core/chrome.mjs` 的 `courseSubnav` 从本课的词典开关和考试配置生成链接。目录、词典和冲刺页在 1024 px 起使用顶栏中央位置。窄屏导航随文档滚动，课程星图维持手机隐藏规则。学案改用目录抽屉顶部的快捷区，打开时显示第一个入口，关闭后恢复触发按钮焦点。原来为学案第二排导航预留的负外边距和星图顶部补偿一并移除。手机目录的周次栏和章节锚点共享顶栏偏移，标题滚出视口后不会留下空白。

**节内星图与首屏。** 星图顶部的浮动操作区显示标题、点亮数和阅读模式。标题可以展开。`installLessonCanvas` 根据实际操作区高度和底部缩放条位置重新取景。窄屏单列仅在回折线一侧预留 40 个逻辑像素，保留手势缩放下限和原有节点尺寸。顺读把点亮数与用时、自测数量并列。手机词典保留搜索和三态遮盖，复盘台保留主标签。两页共用 `installFilterSheet`，跨断点搬移原有控件，避免重复状态、事件和滑块。原生对话框沿用全站滚动锁、退场和减动效逻辑。冲刺页去除外层卡框，打印仍使用独立的 A4 布局。

**主题与验证。** `styleguide/style-presets.css` 将选中态底色和细边框交给滑块绘制。白昼和夜读分别使用 10% 和 15% 主题色混合表面色，文字使用正文墨色。单独按钮沿用同一配色。这样既能区分选项和主行动，也避免夜读的实色滑块覆盖浅染底。`src/verify-e2e.mjs` 的 `verifyM21` 在两个风格预设和 17 套色盘下读取真实颜色。浏览器可能把混色结果表示成小数形式的 `color(srgb ...)`，因此使用画布转换为 RGB，并按较亮值除以较暗值计算对比度。保留 4.5∶1 下限、手机首页标题与 DNA 重叠、双引擎滚动精度和打印门禁。反例回放重新加入遮罩、挪低彩条、恢复桌面横轨、改用实心选中态和隐藏 DNA，均触发相应断言。

## ADR #28（2026-12 M22 课程星图焦点保持、平摊导航与轻量控件）

**问题。** 课程页此前存在两层嵌套切换（星图/目录与周次/知识树分离），桌面顶栏仍承载跨页副导航胶囊；切换周次流图与知识树时强行关闭信息卡并退回全览，打断用户对照阅读；目录与星图切换时因根文档滚动条出现与顶栏宽度改写产生明显水平跳变；课程标题卡双肥胶囊并排抢重心；手机顺读工具条存在三层套壳；全站 7 处抽屉与弹层关闭按钮混用粗框文字（收起/关闭/ESC）。

**选中节点原位锚定。** `src/core/skill-map.mjs` 的 `setOverlay` 在目标布局仍包含当前 `selected` 节点时保留 `selected`、`active`、`cursor`、预览卡展开或边签折叠状态以及未保存的备忘草稿，重建拓扑后原地刷新关联信息并继承当前缩放倍率 `nextScale = from.scale`。在 `interpolate(0)` 改动坐标前读取选中节点的实时屏幕中心 `(anchorSx, anchorSy)`（兼容连续快速切换中段插值），扣除顶部 HUD、底栏与已展开侧栏/底部抽屉后将目标屏幕中心夹紧至安全可视区 `(targetSx, targetSy)`，推算 `tx = targetSx - newCx * nextScale`、`ty = targetSy - newCy * nextScale`。由于节点位移与相机共用同一三次缓动且缩放恒定，未被安全区微调的选中节点在 260 ms 飞行期间像素级锁定原位；未选中节点切换仍沿用 `framing(false)` 全览过渡，不破坏无选中全览预期。

**平摊三态切换与独立滚动零跳变。** `src/pages/course-page.mjs` 移除课程页 `.course-subnav` 顶栏胶囊与旧 `#atlas-mode` / `#cp-layout` 二级嵌套，改用单一 `#cp-view-switch`（桌面 `>= 1024px` 驻留 `.site-bar-in` 中央，`< 1024px` 搬移至 `.cp-dock` 与 `#cp-more` 同行平摊），按课程分组单位动态显示周次流图、章节流图或环节流图，词典与冲刺页继续保留 `courseSubnav` 保证跨页直达。`#cp-filter-btn` 与向上弹出的 `#cp-filter` 移入 `.sm-actions`，随画布显隐并在窄屏将「闯关迷雾」缩为「迷雾」避让缩略图。根文档在课程页屏幕态锁定 `overflow: hidden; scrollbar-gutter: auto` 消除星图右侧 15 px 留白条，统一 `.site-bar-in` 与 `.cp-head` 水平几何；目录迁入顶栏下方的独立固定滚动容器 `#pane-ledger`（`position: fixed; inset: var(--nav-h) 0 0 0; overflow-y: auto`），`src/core/motion.mjs` 的 `__labScrollTo` 支持 `opts.container` 承接目录平滑跳转与滚顶阴影，移动端目录态将 `.cp-head` 迁入 `#pane-ledger` 首部使其随文滚出视口、保持永久吸顶高度 `<= 100px`，打印态还原静态完整输出。

**仪轨铭牌、顺读去壳与轻量关闭键。** `.cp-title` 改为三层仪轨铭牌（等宽课号与无框进度同行眉标、克制字号与弱化斜杠主标题、唯一主行动按钮），手机端在 `<= 550px` 紧凑成双行以守住 `safeTop <= 210px`。手机顺读 `.lesson-dock` 在 `editorial` 与 `brutalist` 双风格下精准限定 `body:not(.mv-alt) main:has(#mv-scroll.is-on[data-read-mode="scroll"]) > .lesson-dock` 去掉外层底色、边框与阴影并压低总高至 `<= 46px`，同时保持 `>= 40px` 触控热区且不影响星图态与精读态。`styleguide/controls.css` 沉淀 `.ui-close-btn` 无框 `×` 图标按钮（桌面 36 px、手机/粗指针 40 px），全站 7 处抽屉与弹层关闭键统一接入，星图 `.sm-close` 手机端升至 36 px，筛选抽屉「完成」按钮与行内「收起」保持不变。

**二阶影响与验证。** 同步更新 `src/verify-e2e.mjs` 中依赖旧 `#atlas-mode` / `#cp-layout` / `window.scrollY` / 课程页 `.course-subnav` 与 M11 选中切布局退全览的既有断言（不放宽任何性能、帧率、对比度与 1 px 精度阈值），新增双引擎常驻阶段 `verifyM22` 覆盖全部六项改造并通过反例回放验证。

## ADR #29（2026-12 M23 课程目录去顶遮罩、零闪黑边、学案顶栏统一与悬浮阅读舱）

**问题。** 课程页进入「章节目录」时，桌面端 `.cp-head` 固定铺设纯色 `background: var(--bg)`，在 `#pane-ledger` 上方形成约 130 px 的不透明实心遮挡带；从「周次流图 / 知识树」切回「章节目录」时，`body[data-cp-atlas]` 规则仅声明 `border: 0` 而未指定边色，导致计算态 `border-color` 为 `currentColor`（`var(--ink)`），移除 `data-cp-atlas` 的瞬间触发 160–220 ms 过渡，顶栏底边与右侧按钮闪烁黑线；学案页在桌面顺读下标题下方保留两行厚重 `.lesson-dock` 占高约 115 px，单节点精读时将 `.site-bar` 设为 `position: absolute` 导致顶栏随文滚走且无法一键切往同位置顺读；「展开全部补充」与正文逐条交互冗余；站内按钮型导航与课程卡片使用原生 `<a href>`，桌面悬停时在左下角频繁弹出冗长本地或相对 URL 预览条。

**课程目录去遮罩与零闪黑边（Packages A–B）。** `src/pages/course-page.mjs` 移除 `[data-course-view="catalog"] .cp-head { background: var(--bg); }`，将 `placeHead(isMap)` 扩展为全断点在 `catalog` 态将 `.cp-head` 前置移入 `#pane-ledger`（`position: relative; background: none`）随目录自然上滚，回到 `map` 态再移回 `root` 作为透明 HUD；桌面 `.cp-catalog-in` 顶内边距收紧为 `16px`，`.vmap-jumps` 吸顶 `top: 16px; max-height: calc(100dvh - var(--nav-h) - 36px)`，`.cp-chapter` 桌面 `scroll-margin-top: 16px`（`<= 860px` 仍保持 `60px` 避让横向章节轨），保持 `week`/`tree` 与 `catalog` 间 `.cp-title` 与 `#cp-view-switch` `0.00px` 零水平跳变及打印静态输出。`styleguide/style-presets.css` 为 `body[data-cp-atlas] .site-bar` 与 `.site-actions .lab-btn` 显式补齐 `border-bottom-color: transparent` / `border-color: transparent`，同时在 `course-page.mjs` 的 `showView()` 中围绕 `data-cp-atlas` 切换包覆可取消的单帧 `html.is-theme-snap`（含 `void offsetWidth` 同步提交与 `cancelAnimationFrame` 防连点残留），彻底消除切目录瞬间黑线闪烁。

**学案顶栏统一、节点续读与悬浮阅读舱（Packages C–E）。** 将 `.cp-topbar-slot` 与 `.cp-view-switch` 提升至 `styleguide/controls.css` 供课程页与学案页复用；`src/pages/section-page.mjs` 在桌面 `>= 1024px` 将 `#sec-view-switch`（`节内星图` / `整节顺读`）居中置入 `siteTopbar({ middle })`，移除 `node` 态的 `.site-bar { position: absolute }` 使顶栏三态常驻固定，并在进入 `starmap` 前实测 `window.innerWidth - .site-bar.width` 写入 `--sbw` 补偿 `starmap` 态顶栏右内边距，兼顾节内星图 100% 全宽与三态切换 `0.00px` 水平零位移。`node` → `整节顺读` 切换至 `scroll` 后自动定位到当前节点的 `st-node-(i+1)` 标题（避让顶栏与吸顶阶段条）；桌面 `scroll` 隐藏旧 `.lesson-dock`，桌面 `node` 仅留轻量 `.read-head` 返回条，桌面 `starmap` 去掉 `.read-banner` 重复视图胶囊，`mv-alt`（闪卡 / A4 打印）展示含「← 返回学案」与打印/导图按钮的 `.mv-alt-bar`，`< 1024px` 仅保留无外框紧凑 `[星图 | 顺读]` 切换。右下固定悬浮阅读工具舱 `#lesson-hub`（`z-index: 45`，打印态隐藏）通过 `#btn-lesson-hub` 与实时计数徽标展开三组面板（`阅读辅助`：红板盲背 / 双语术语提示 / 桌面 `> 1180px` 顺读专注居中；`练习与输出`：闪卡 / A4 打印 / AI 伴读；底部分隔弱化区：`重学本节`），点击辅助开关不关闭弹层；红板开启时显示伴生迷你条 `#cloze-mini-bar`（`全看` / `全遮` / 进度计数 / 无框 `×` 退出，退出同步清掉残留红胶片提示，`<= 520px` 自动纵向叠放防溢出）。`src/plugins/reading-flow.mjs` 将桌面 `.rail` 约束为 `max-height: calc(100dvh - var(--topbar-h, 56px) - 88px); overflow-y: auto; padding-bottom: 16px`，保证 `1280×720` 与 `1440×900` 下 `#btn-lesson-hub` 与 `.rail` 底部「进入下一节 →」保持 28 px 垂直净空。彻底移除 `#btn-open-all-notes`（「展开全部补充」），并在 `src/plugins/open-narrative.mjs` 增加 `@media print` 展开 `.on-fold-body.smooth-fold` 及 `.on-fold-pad` 保证打印自动展开补充内容。

**Tier 1 悬停 URL 预览治理与校验对齐（Package F）。** `src/core/motion.mjs` 增加全局 `[data-href]` 导航处理器，支持左键跳转、`Ctrl/Meta/Shift+Click` 与中键新标签打开、卡片 `role="link"` 键盘 `Enter`/`Space` 激活、嵌套交互元素过滤及 `data-open-settings` 来源回跳保存，并在 `pageswap` 中对离开活跃节内星图画布的跨文档转场执行 `skipTransition()` 规避 WebKit 窄屏画布快照崩溃。将顶栏 `.site-brand` / `.site-rev-btn` / `[data-open-settings]` / `.course-subnav` 胶囊、首页 `.ex-cta-primary` / `.lab-btn` / `.dossier`、课程页 `#cp-resume` / `#cp-tools` / `#cp-plugins` / `.cp-tree-exams` / `.cp-entry` / `.l-exam-row`、学案页 `.nextbtn` / `.rail` 跳转 / `.read-hop` / `.read-banner` / `.lesson-neighbors` 及词典、复盘、设置、插件说明、冲刺、AI 伴读与术语弹窗 `.bo-jump-btn` 按钮转为 `button[data-href]` 或 `article[role="link"][data-href]`，同时保留正文行内链接、词典出处链接、`#course-side-drawer` 目录树与全部外部 `https://` 原生 `<a href>`。`src/verify.py` 死链正则同步升级为 `(?<![\w-])(?:data-)?href="([^"#][^"]*)"`，`src/verify-interaction.mjs` 同步兼容 `<button class="read-hop">` 与 `data-href="glossary.html"`。

**验证更新与反例回放（Package G & Review Fix）。** 同步更新 `src/verify-e2e.mjs` 中已变更入口的选择器（将依赖旧 `.lesson-tools` / `#btn-open-all-notes` / 直点工具条按钮与原生 `href` 的既有步骤改由 `#btn-lesson-hub`、`data-href` 及 `Promise.all([waitForURL, click])` 执行，保持 `verifyM22` 手机顺读分段按钮 `segMinH >= 40px` 与 `h <= 46px` 及 brutalist 展开态校验不放宽，节点精读滚动校验改为断言顶栏固定且 `.lesson-dock` 滚走），新增双引擎常驻阶段 `verifyM23`。修正双盲评审发现的 4 项 P1 与 P2 细节：`scrollToNodeHeading` 改用 `.site-bar` 底边加 `.mob-stage-bar` 高度计算吸顶安全偏移，消除 `<= 1180px` 与桌面专注居中模式下节点切顺读 270 px 欠滚及阶段误高亮；调整 `#btn-lesson-hub` 位于 `#lesson-hub-panel` 之前并在展开时聚焦面板、移出 `focusin` 自动收起且移除 `aria-haspopup`，修复向前 Tab 跳过工具舱；在 `styleguide/style-presets.css` 为 `html[data-style="brutalist"] .cp-dock .cp-view-switch` 去双框并收紧 `< 1024px` 顺读切换器内边距守住 `40px` 热区与 `<= 46px` 总高；将 `astrolabe` 基础态移至悬浮/展开规则之前并补齐 `brutalist` 展开态与 `.ui-close-btn` 36/40 px 标准尺寸、加宽工具项行距并清理 `course-page.mjs` 冗余 `narrowCatalog` 监听。全部反例回放均在修改前触发拦截、修改后全绿。
