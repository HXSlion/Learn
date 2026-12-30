# Learn MCP 与本地私有课程预览指南

Learn MCP 是零外部依赖的本地标准 stdio JSON-RPC 2.0 服务，用于连接各业务编码代理与本地私有课程 `Learn with AI`，实现边用边学的跨项目知识积累，同时严格隔离公开 GitHub Pages 站点与个人私有工程笔记。

## 1. 设计原则

- **零外部 npm 依赖**：仅使用 Node 内置 `node:*` 模块，通过 `stdin`/`stdout` 进行换行分隔 JSON-RPC 2.0 通信（日志只输出到 `stderr`）。
- **协议层强制渐进式披露**：`query_concepts` 仅返回命中概念的极简进度索引与教学引导，绝不返回完整概念正文或全部案例正文，避免长期积累后撑爆模型上下文。
- **合并优先与并发原子写入**：`submit_teaching_note` 仅向本地收件箱 `inbox.jsonl` 原子追加记录，不触碰 Learn 仓库；`curate_course` 持短锁 `.hub.lock`（超过 15 秒自动回收陈旧锁）批量消费 `pending` 记录，同概念自动合并到单份 Markdown 文档并升级掌握阶段。
- **三层解耦开放叙事管线**：素材采集层（`inbox.jsonl` 与 `curated-course/concepts/*.md`）与宪法精写层（`curated-course/lessons/<concept_id>.json`）物理分离。`curated-adapter.mjs` 优先读取 `lessons/<concept_id>.json` 精写开放叙事学案，完整保留 `layout: "open"` 与现代互动组件（`narrative`、`glosses`、`curiosities`、`diagram`、`codeDissect`、`table`、`drill`、`recap` 等），自动补齐构建上下文、节内 2D 概念星图 `blockGroups`/`blockFingerprint` 与稳定 `concept-<cid>-*` FSRS 记忆键；尚未精写的概念以极简开放叙事草稿呈现原始要点与案例，并标明「原始素材草稿，等待策展精写」。
- **公开与私有物理隔离**：默认 `npm run build` 仅构建公开课程并硬过滤非公开课程；本地私有预览固定输出到被 `.gitignore` 忽略的 `_local_private/` 目录，公开产物与 `_site/` 发布包由 `src/verify-privacy.mjs` 强制兜底检查。

## 2. 暴露的 MCP 工具契约

| 工具名 | 参数 | 职责与返回约束 |
| :--- | :--- | :--- |
| `query_concepts` | `{ keywords: string[] }` | 只读检索概念掌握阶段。仅返回 `course_id`、`total_concepts_in_ledger`、`matched[]`（`id`, `name`, `domain`, `stage`, `exposures`, `seen_contexts`, `last_taught`, `guidance`）与 `unseen[]`，禁止返回正文。 |
| `submit_teaching_note` | `{ project, domain, concept_id, concept_name, title, case_summary, takeaway, visibility?, source_files? }` | 校验五大合法领域、可见性（默认 `local_private`）与疑似密钥后，原子追加至 `inbox.jsonl`。 |
| `curate_course` | `{}` | 批量消费 `pending` 记录，按合并优先更新 `concept-ledger.json`、单概念正文 `curated-course/concepts/<cid>.md` 与 `curated-course/course.json`（同步检测 `lessons/<cid>.json` 并写入 `lessonPath`、`lessonStatus`、`status`）。 |
| `export_check` | `{}` | 只读扫描账本、可选的 `curated-course/course-map.json`、全部概念文档与全部 `curated-course/lessons/*.json`（含孤立文件），拦截所有 `local_private`、本机绝对路径与疑似密钥，返回 `{ safe_for_public_pages, blocker_count, blockers[] }`。 |
| `hub_status` | `{}` | 只读查看黑板概览（概念总数、`authored_lessons` 已精写学案数、跨项目概念数、待策展与已策展记录数）。 |

合法领域枚举：`ai-engineering`、`agent-orchestration`、`software-architecture`、`dev-workflow`、`project-management`。

## 3. 本地私有预览启动命令

数据目录解析优先级：`--hub <dir>` > 环境变量 `WORKFLOW_RSI_LEARN_HUB` > 动态兜底目录。本地预览构建以只读方式挂载知识黑板，不会修改其中的收件箱或概念账本。

```bash
# 方式一：仅构建本地私有预览站到 _local_private/
WORKFLOW_RSI_LEARN_HUB="<learn-hub-dir>" npm run build:private

# 方式二：构建并启动仅绑定 127.0.0.1:4173 的本地预览服务器
WORKFLOW_RSI_LEARN_HUB="<learn-hub-dir>" npm run dev:private

# 指定自定义端口与黑板目录
node src/scripts/dev-private.mjs --port 4173 --hub "<learn-hub-dir>"
```

## 4. 可复制的本地 MCP 客户端配置

将以下片段复制到本地 MCP 客户端（如 Orca、Antigravity 或 Claude Desktop）的 `mcpServers` 配置中，并把 `<learn-repo>` 与 `<learn-hub-dir>` 替换为你的本机目录：

```json
{
  "mcpServers": {
    "learn-mcp": {
      "command": "node",
      "args": [
        "<learn-repo>/src/mcp/server.mjs",
        "--hub",
        "<learn-hub-dir>"
      ],
      "env": {
        "WORKFLOW_RSI_LEARN_HUB": "<learn-hub-dir>"
      }
    }
  }
}
```

## 5. 验证命令

```bash
# MCP stdio 契约、lessons 隐私门禁与开放叙事 Schema 验证（完全隔离于系统临时目录）
npm run verify:mcp

# 可选：额外对指定只读知识黑板执行开放叙事 Schema 与知识图谱校验
node src/mcp/verify-mcp.mjs --validate-hub "<learn-hub-dir>"

# 公开产物隐私红线扫描与 4 类负例自证
npm run verify:privacy
```

## 6. 六环节课程与单概念学案（M20）

在黑板的 `curated-course/` 目录保存可选的 `course-map.json`。公开构建不读取黑板。私有构建只读取源数据，所有页面均输出到单独目录。单独核查工程英语文案时，可以只构建一门课。

```bash
npm run build:private -- learn-with-ai --hub "<learn-hub-dir>" --out-dir "<temporary-dir>/_local_private"
```

完整私有站点的复盘台还包含四门公开课。检查某门课程时，按照 `courseId` 筛选记忆卡。单课构建可直接检查整个 `review.html`。

### 主图如何选择概念

- `stages[]` 按 `order` 排序。每项包含 `id`、`chapterId`、`title`、`shortTitle`、`subtitle` 和 `tone`。六个环节都在环节流图和目录中保留。空环节显示「尚待沉淀」，不生成学案、进度键或连线。知识树只展示实际学案，用步骤编号标明归属。
- `conceptStages` 将概念 ID 映射到环节 ID。同环节的概念按映射表的声明顺序编排。没有映射的概念和 `projectSpecificNotes[].conceptId` 标记的专项笔记留在账本中。重新排序会改变章节地址，已有内容宜保持顺序并追加新概念。
- `edges[]` 的 `from` 和 `to` 采用概念 ID。只有两端都出现在主图时才会生成连线。每条边保留 `type`、`label` 和可选的 `reason`。没有地图文件时沿用旧版领域分组和顺序连线。
- `export_check` 独立检查整份地图，包含未进入课程的说明文字。命中本机路径或疑似密钥时，阻断原因包含文件名和问题类型，不回显敏感内容。

### 学案字段

| 字段 | 用途 |
| --- | --- |
| `authority` | `tier` 可选 `classic`、`community`、`emerging`、`local`。提供 `tierLabel`、`origin`、`standardTerms[]`、`shelfLife` 和 `externalUse`。顺读和首个节点精读都会展示出处与对外使用提示。 |
| `lessonEdges[]` | 通过 `from`、`to` 和 `label` 说明概念之间的过渡。同一序号的连续块归入一组，例如 01 与 01B 对应 `sec-01`。省略字段时沿用顺序连线。 |
| `table` | 设置 `collapsible: true` 后按原始顺序显示前 `initialRows` 行，默认两行。最新记录应当排在前面。可用 `collapseLabel` 指定历史记录名称。打印自动展示全部行。 |
| `bioOutput` | 可选 `subtitle`。精写学案至少提供 3 个词和 2 个词块。整句练习 `sentences` 允许省略或提供 0 至 4 句。没有整句时只展示两个标签。每个词的 `ref` 必须命中本节内容，例如 `gl:key`、`node:id` 或仅在一个段落出现的 `para:短语`。 |

正文伴读优先保留手工夹注。工程学案还会匹配本节至少三个汉字的中文词名。核心词和词块使用 `term-<slug>` 与 `chunk-<slug>` 作为记忆卡键后缀。单课规则由 `src/mcp/curated-adapter.mjs` 校验，公开课沿用原有校验标准。
