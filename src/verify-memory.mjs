// 运行实际内联 Store，覆盖已发布的 c7e3482 顺序键与设置页 JSON 恢复路径。
// 不依赖 Git 历史，浅克隆和离线构建均可验证。
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { BIOL110_LEGACY_MEMORY } from "./core/biol110-legacy-memory.mjs";
import { STORE_RUNTIME_JS } from "./core/store.mjs";
import { compute } from "./core/node-mastery.mjs";

function verifyNodeProgress(settings) {
  assert.ok(settings.includes("store.importNodes(o.nodes)") && settings.includes("store.getNodeMap()"));
  const saved = new Map(), events = [];
  const win = { dispatchEvent: ({ type, detail }) => events.push({ type, detail }) };
  const storage = {
    getItem: k => saved.get(k) ?? null,
    setItem(k, v) { saved.set(k, v); writes++; },
  };
  let writes = 0;
  new Function("window", "localStorage", "CustomEvent", STORE_RUNTIME_JS)(win, storage,
    class { constructor(type, { detail }) { Object.assign(this, { type, detail }); } });
  const store = win.LearnStore;
  const key = "biol110::node-themes-inquiry";
  assert.equal(store.upsertNode("biol110/w1/1.1", { status: "mastered" }), null);
  assert.equal(store.upsertNode(key, { completedBlocks: [0] }), null);
  const rec = store.upsertNode(key, { status: "learning", completedBlocks: ["themes", "themes"] });
  assert.deepEqual(rec.completedBlocks, ["themes"]);
  assert.equal(rec.nodeId, "themes-inquiry");
  assert.deepEqual(JSON.parse(saved.get("learn.nodes.v1")), { [key]: rec });
  const backup = { [key]: { ...rec, status: "mastered", updatedAt: rec.updatedAt + 1 } };
  assert.equal(store.importNodes(backup).changed, 1);
  assert.equal(store.importNodes(backup).changed, 0);
  assert.equal(store.importNodes({ [key]: rec }).changed, 0);
  assert.equal(store.importNodes({ [key]: { ...rec, courseId: "cs201" } }).skipped, 1);
  assert.equal(writes, 2);
  assert.deepEqual(store.getNode(key), backup[key]);
  assert.deepEqual(events, Array(2).fill({ type: "learn:nodes", detail: { keys: [key] } }));
  const id = "biol110/w9/9.9"; // 调整章序不影响稳定键，星标疑难仍按当前学案地址定位。
  const graph = { nodes: [{ id, storageKey: key, blocks: [{ id: "themes", blockIndices: [0] }] }] };
  const nodesMap = store.getNodeMap();
  assert.equal(compute(graph, { nodesMap }).byId[id].state, "mastered");
  assert.equal(compute(graph, { nodesMap, notesMap: { [id]: { 0: { starred: true } } } }).byId[id].state, "review");

  const defaults = store.getPlugins();
  store.setPlugins({ ask: false, triage: true });
  const expected = { ...defaults, ask: false, triage: true, scratch: false };
  assert.deepEqual(store.setPlugins({ scratch: false, ask: "true", unknown: true }), expected);
  assert.deepEqual(store.getPlugins(), expected);
  assert.deepEqual(JSON.parse(saved.get("learn-plugins-v1")), expected);
  assert.deepEqual(events.at(-1), { type: "learn:plugins", detail: expected });
  console.log("✔ learn.nodes.v1 稳定键 / 导入幂等 / 进度与疑难 · 插件局部合并与事件通过");
}

const storageKey = "learn.memory.v1";
function boot(initial = {}) {
  let raw = JSON.stringify(initial);
  let writes = 0;
  const storage = {
    getItem: (k) => k === storageKey ? raw : null,
    setItem(k, value) {
      assert.equal(k, storageKey);
      raw = value;
      writes++;
    },
  };
  const win = {};
  const load = () => new Function("window", "localStorage", STORE_RUNTIME_JS)(win, storage);
  load();
  return { win, load, saved: () => JSON.parse(raw), writes: () => writes };
}

export function verifyMemory(root) {
  // Git 在 Windows 检出时可能转成 CRLF，JS 模板字符串中的换行始终为 LF。
  const readPage = (name) => fs.readFileSync(path.join(root, name), "utf8").replace(/\r\n/g, "\n");
  const review = readPage("review.html");
  const settings = readPage("settings.html");
  for (const page of [review, settings]) {
    assert.ok(page.includes(STORE_RUNTIME_JS), "复盘页或设置页的 LearnStore 未更新");
  }
  assert.ok(settings.includes("store.importMemory(o.memory)") && settings.includes("store.getMemoryMap()"));
  const cards = JSON.parse(review.match(/var MEM_BANK=(\[.*\]);/)[1]);
  const live = new Set(cards.map((c) => c.key));
  assert.equal(live.size, cards.length, "复盘卡键冲突");
  for (const c of cards.filter((c) => c.courseId === "biol110")) {
    assert.ok(!c.key.includes("::mem-"), `复用了已发布的顺序键 ${c.key}`);
  }

  const before = {}, after = {};
  let n = 0;
  for (const [scope, keys] of Object.entries(BIOL110_LEGACY_MEMORY)) {
    keys.forEach((suffix, i) => {
      const old = `biol110/${scope}::mem-${i + 1}`;
      const key = `biol110/${scope}::${suffix}`;
      assert.ok(live.has(key) && !after[key], `${old} 的迁移目标缺失或重复: ${key}`);
      const rec = { key: old, courseId: "biol110", grade: "good", reps: ++n,
        intervalDays: n + 2, ease: 2.38, dueAt: 1800000000000 + n, updatedAt: 1700000000000 + n, extra: { n } };
      before[old] = rec;
      after[key] = { ...rec, key };
    });
  }
  assert.equal(n, 449);
  for (const key of ["math105/ch2/2.1::mem-1", "biol110/w1/1.1::mem-999"]) {
    before[key] = after[key] = { key, reps: 8, updatedAt: 42 };
  }
  const local = boot(before);
  assert.deepEqual(local.saved(), after);
  local.load();
  assert.deepEqual(local.win.LearnStore.getMemoryMap(), after);
  assert.equal(local.writes(), 1, "重复加载写回了已迁移的进度");

  const restore = boot();
  const store = restore.win.LearnStore;
  const backup = JSON.parse(JSON.stringify({ schema: "learn.preferences.v2", memory: before }));
  store.importMemory(backup.memory);
  store.importMemory(backup.memory);
  assert.deepEqual(restore.saved(), after);
  assert.equal(restore.writes(), 1);
  assert.deepEqual(backup.memory, before);

  // 旧快照中的进度与本机或同一备份内的稳定键冲突时，按 updatedAt 决定。
  const old = "biol110/w1/1.1::mem-5", key = "biol110/w1/1.1::term-emergent-properties";
  const newer = { ...after[key], updatedAt: after[key].updatedAt + 1, reps: 72 };
  assert.deepEqual(boot({ [old]: before[old], [key]: { ...after[key], reps: 71 } }).saved()[key].reps, 71);
  assert.deepEqual(boot({ [old]: before[old], [key]: newer }).saved(), { [key]: newer });
  const mixed = boot({ [key]: newer });
  mixed.win.LearnStore.importMemory({ [old]: before[old] });
  assert.deepEqual(mixed.saved(), { [key]: newer });
  const latest = { ...before[old], updatedAt: newer.updatedAt + 1, reps: 73 };
  mixed.win.LearnStore.importMemory({ [key]: newer, [old]: latest });
  assert.deepEqual(mixed.saved(), { [key]: { ...latest, key } });
  const graded = mixed.win.LearnStore.gradeMemory({ key: old }, "good");
  assert.equal(graded.key, key);
  assert.equal(graded.reps, 74);
  assert.deepEqual(Object.keys(mixed.saved()), [key]);
  console.log(`✔ BIOL 110 复盘迁移 ${n}/449 个旧键 · 加载 / 旧备份 / 幂等 / 冲突 / 评分通过`);
  verifyNodeProgress(settings);
}
