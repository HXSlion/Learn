---
name: verify-plugins-sync
description: >-
  Verify Learn's L1-L4 plugin tiering, missing-data silent degradation,
  localStorage store contracts, and future Supabase offline-first sync &
  conflict merge state machine. Use whenever editing store.mjs, settings-page.mjs,
  plugin-guide-page.mjs, section-page.mjs plugin slots, or backend sync code.
---

# 子系统验证：插件分层与离线优先同步（verify-plugins-sync）

## 1. 先核对契约（Spec 层）
改动插件注册表、L3 降级逻辑或未来 Supabase 云端同步前，先核对契约：
- `src/core/store.mjs` + `src/pages/settings-page.mjs` + `src/pages/section-page.mjs` → `specs/plugin-gating.mmd`（INV-1..INV-4：L1 不可关、L3 缺数据静默隐藏且绝不篡改全局开关）
- 未来 Supabase 离线同步 / 笔记与草稿合并代码 → `specs/sync-offline-first.mmd`（INV-1..INV-5：在途并发编辑收到旧 ACK 绝不误标 Synced、离线零丢稿、冲突合并取笔记并集、全状态活性必收敛）

## 2. 必须执行的机器验证（Tool 层）
1. 重新构建：`npm run build`
2. 运行零依赖 3 秒验证套件（含 `store.mjs` 实检 + `plugin-gating` 全路径穷举 + `sync-offline-first` 分布式活性/无死锁证明）：
   ```powershell
   npm run verify
   ```
3. 确认追问页、设置页、插件说明页与全部 22 节学案交互通过 `node src/verify-interaction.mjs`。

## 3. 接入后端前的硬前置条件
- 任何新增的同步事件（如多设备删除、账号切换、AI 生成任务异步回写）必须**先改 `specs/sync-offline-first.mmd` 并通过 `verify-formal.mjs` 的无死锁与零丢稿穷举**，再写实际业务代码。
