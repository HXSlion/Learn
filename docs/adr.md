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

