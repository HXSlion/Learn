# 课程知识图谱写作指南 · v1

一张课程图回答两个问题。学到这一节前需要理解什么？点进这一节时，哪些原块能一起读？作者维护 `courses/<id>/graph.json` 中的语义和引用。布局引擎负责坐标与连线，学习记录按稳定键关联。

## 三步闭环

### 1. 从课纲生成骨架

在仓库根目录运行以下命令。将 `biol110` 换成课程目录名。

```sh
node scripts/scaffold-graph.mjs biol110
```

脚手架依次读取 `course.json`、每个 `published` 节的 `content.json` 和 `exam-*.json`。它先校验再写入，已存在的文件默认拒绝覆盖。更新旧图时先另存草稿，按原节地址比对新旧映射，保留已经发布的 `nodeId`、人工标题、分组和因果边。`--force` 会覆盖指定文件。

```powershell
node scripts/scaffold-graph.mjs biol110 --out "$env:TEMP/biol110-draft.json"
```

待办说明打印在终端。JSON 内不写注释、占位字段、像素坐标、SVG 或复盘键。`--out` 只改变输出文件，后面的课程校验命令始终读课程目录里的正式图。

### 2. 对照原文精修节点、块和跨周关系

- **分组与永久键**　`groupId` 引用 `groups[].id`，组的 `chapterId` 与节所属章一致。`id` 使用 `courseId/chapterId/secId`。`nodeId` 是 `learn.nodes.v1` 课内唯一的永久键，须匹配 `[a-z0-9][a-z0-9-]*`，禁用 `constructor` 和 `prototype`。脚手架仅建议初值。首次发布前，把依赖节号的回退名改成知识点名称。以后即使章节迁移也保留该键，同时更新地址和边端点。
- **卡片**　`shortTitle` 单行最多 24 个 Unicode 字符，优先写核心名词或可观察的动作。`subtitle` 可放英文术语，`summary` 改成一两句机制说明。检查 `kind` 是 `lesson` 还是 `lab`。每个已发布节必须有对应节点。`custom` 和 `milestone` 不能抵消缺节。
- **原块**　原始索引从 0 开始，连续的叙事、互动、收尾块会分别自动聚合。按概念拆并时，把 `blockIndices` 和 `fingerprints` 当成配对数据一起移动。每个原块至少出现一次，同组不重复。跨组复用时在共享的块组上写 `"shared": true`。用该组共同解决的问题命名。
- **指纹**　每个指纹取 UTF-8 原文 `title || docTitle || label || type` 的 SHA-256 小写十六进制前 10 位，不做去空格或翻译。`fingerprints` 可省略或为空数组。已有指纹报错时，对照新骨架确认索引和标题，保留漂移保护。
- **边**　先删掉仅因课程相邻而存在的默认边。能说出“理解 B 需要用 A 的哪条机制”才保留 `A → B` 的 `prereq`。跨周也按同一标准。`label` 放动作，`reason` 写清依据，`weight` 非负，默认按 1 理解。每个节点最多 6 条出边，先删可经中间节点推得的边。需要远端课时，把 `externalRef` 设为与远端 `from` 或 `to` 相同的完整地址。本地只验证远端地址格式并画短引线，跨课目标需另行核实。
- **考纲**　脚手架从考试标题识别周次或双章范围，否则暂按 `afterChapter` 及之前的章节推断。核对考试原文，`examScope` 填 `exams[].scope`，`afterGroup` 对应考试所在章。`tags` 放主题词，`evidence.examRefs` 仅填写本课 `exam-*.json` 中唯一的判型、编程或分级题 ID。修改 `updatedAt` 为实际修订日期。
- **布局**　通常省略 `lane` 和 `rank`。组按 `order` 纵向排列，同序依文件顺序。组内 `prereq` 决定从左到右的最小列序，`rank` 可提高列下限，`lane` 指定首选行，均从 0 开始。同行同列冲突会顺延，实验默认走支线。

例如，核对两节原文后，可用脂质结构解释跨周的膜运输机制。

```json
{
  "id": "e-1.2-2.1",
  "from": "biol110/w1/1.2",
  "to": "biol110/w2/2.1",
  "type": "prereq",
  "label": "疏水内核限制扩散",
  "reason": "磷脂双层的疏水内核阻碍离子自由通过，解释了离子通道的作用。",
  "weight": 1
}
```

### 3. 按路径修正，重复校验

```sh
node src/verify-graph.mjs biol110
node src/verify-graph.mjs
```

首条只查本课，第二条遍历所有课程。没有 `graph.json` 的课程自动跳过，单课应看到 `1 checked`。失败会返回非零退出码，先修格式，再修引用和覆盖，最后修几何。数组下标从 0 开始。

```text
courses/biol110/graph.json $.nodes[0].blocks[0].blockIndices[0] 观测=777 → 索引越界，范围 0..8
```

定位首节第一组的第一个索引，打开该节的 `content.json` 找到真正对应的标题，再从草稿复制配对索引与指纹。遇到 `prereq` 成环，从打印的完整环路逐条检查方向和依据，删除不成立的先修。最后人工复查因果、实验和考纲，静态校验无法证明这些判断。

## 六个常见错误自检

| 核对项 | 反例 | 正例 |
| --- | --- | --- |
| 1. 永久键 | 改标题后重算所有 `nodeId` | 原意不变就保留 `themes-inquiry` |
| 2. 节地址 | 用 `1.2` 直接作边端点，漏掉实验 | 使用 `biol110/w1/1.2`，逐一核对发布节 |
| 3. 块归属 | 从 1 开始或把旧指纹整列删掉 | 从 0 开始，配对移动，显式声明共享 |
| 4. 因果 | 先修理由只写“下一周”，互相连回 | 写出前置机制，检查根节点和每条出边 |
| 5. 标题与考纲 | 长句塞进标题，所有节都标期中 | 核心名词作标题，按考试范围填 `scope` |
| 6. 几何与版本 | 填 `x`、`path` 或手改版本绕过报错 | 保留 v1，必要时只给 `lane`、`rank` 提示 |

## 接入与用户覆盖层

[数据契约](../../schema/graph.schema.json) 采用 Draft-07。[校验模块](../../src/verify-graph.mjs) 同步导出 `verifyCourseGraph(courseDir, courseJson, contentMap, examMap)`，返回错误字符串数组，缺图或通过时为 `[]`。传课程目录绝对路径即可自动读盘。提供缓存时，内容用 `chapterId/secId`、完整地址或课内唯一 `secId` 作键，考试用考试 ID 作键，值为解析后的 JSON，支持 `Map` 和普通对象。

[布局模块](../../src/core/graph-layout.mjs) 在 Node 和浏览器都能直接导入。`layoutGraph(graph, { userOverlay })` 返回 `groups`、`nodes`、`edges`、`exams` 数组，以及 `width`、`height`、`padding` 和 `conflicts`。每张卡有矩形和四个端口，边有 `path` 与 `labelPos`。显式选项替换图中的覆盖层。`positions` 用完整地址映射到 `{ dx, dy }`，`customNodes` 使用 `kind: "custom"`，`customEdges` 复用边结构，`notes` 为字符串映射。偏移后重算连线，碰撞或超出安全范围时保留原位，并记录冲突。发布校验会拦下这些冲突。个人数据独立保存，作者无需填写覆盖层。

## 从 v1 演进到 v2

1. 先定义增量语义和默认值。例如新增 `project` 节点时明确是否绑定原节，新增 AI 路径评分时区分它和现有 `weight`。冻结 v1 的字段与解释。
2. 分版本保留 Schema 和校验分支。读端先按 `schemaVersion` 分派，再由纯函数 `migrateV1ToV2` 补齐默认值。未知版本应明确报错。同步更新脚手架、布局和渲染器对新类型的处理。
3. 用旧图、迁移后图和原生 v2 图分别做回归。对比永久键、边端点、块指纹、考试与用户覆盖层，检查迁移幂等、DAG 和几何。先部署双读，再切换写端，保留原图用于回退。当前校验器只接受 v1。
