> 归档提示：当前权威工程与协作入口已统一至根目录 `AGENTS.md` 与 `docs/learn-preferences.md`，本文件仅保留作历史记录。

# 跨 Agent 协作规范（Orca Worktree）

**2026-12-06** · 引入 Orca 后的硬规则。违反这些规则会导致改动互相覆盖。

## 一 隔离机制

Orca 的核心是**每个 Agent 一个独立 git worktree**：

```
D:\dku\projects\Learn           ← 主分支，只用于合并
D:\dku\projects\Learn-worktrees\
  ├── lead-<task>                ← 我（DeepSeek / DSH）
  └── gemini-<task>              ← Gemini / Antigravity
```

**任何 Agent 都不在主目录直接改代码。** 主目录只做 `merge` 和 `push`。

## 二 写作用域（最重要的一条）

**两个 Agent 永远不同时改同一个文件。** 按目录切分：

| Agent | 允许写 | 禁止写 |
|---|---|---|
| **lead**（DSH/DeepSeek） | `src/`（生成器、验收脚本）、`docs/` | `styleguide/`、`design/` |
| **gemini**（Antigravity） | `styleguide/components.css`、`design/` | `src/`、`courses/` |

`courses/` 是**构建产物**，谁都不手改——只能由 `node src/build.mjs` 生成。

## 三 开工前检查清单

任何 Agent 动手前必须确认：

```bash
git status --porcelain     # 必须为空
git pull origin main       # 必须是最新
```

**工作区不干净就不开工。** 否则 worktree 会带上别人的半成品。

## 四 收工流程

```bash
node src/build.mjs            # 重建产物
node src/verify-interaction.mjs   # 静态验收必须全绿
python src/verify.py          # 死链检查
git add -A && git commit
```

然后由 lead 合并：`git merge --no-ff` + 审查 diff。

## 五 冲突处理

- **不自动 rebase**。冲突一律人工看。
- `styleguide/components.css` 是冲突高发区（两边都可能想改样式）——这正是为什么它只归一个 Agent 写。
- 合并前必跑一遍 `verify-interaction.mjs`，它抓过好几次真实 bug。

## 六 已知限制

- Windows 路径长度：worktree 目录名要短。
- Orca 的 Antigravity 集成是 Chat 里的 `/` 命令，**不是完整会话接管**，复杂任务仍需人工切换。
- 不要指望 Orca 解决"同一文件并发"——它只提供隔离，不提供合并策略。
