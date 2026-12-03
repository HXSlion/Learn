# 课程模板

复制这个目录新建一门课：

```bash
cp -r courses/_template courses/<课程id>
```

然后：

1. 改 `course.json`：课程名、章节结构、每节的路径
2. 按 `course.json` 里的路径建 HTML 文件
3. 在 `docs/courses/<课程id>/` 下补课程文档

## course.json 字段

| 字段 | 说明 |
|---|---|
| `id` | 唯一 id，用在 URL 和文件名 |
| `title` / `titleEn` | 中英文名 |
| `term` | 学期 |
| `color` | 这门课的标识色（用于导航区分） |
| `chapters[]` | 章 → 节的两层结构 |
| `status` | `draft` / `published` |

## 一节页面的骨架

按 A–J 结构写（见 `docs/design/design-system.md` 第五节）：

1. 面包屑 + 标题 + 英文名 + 一句话概括
2. `.tip` 一句话
3. `.card` 核心公式
4. `.card` 为什么要它
5. `.card` 本节目标
6. `.card` 手把手步骤
7. `.card` 例题（`.q` + `.sol`）
8. `.card.pitcard` 坑
