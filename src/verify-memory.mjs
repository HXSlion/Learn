import { MATH105_NOTE_INDEX } from "./core/math105-legacy-notes.mjs";
// 运行实际内联 Store，覆盖已发布的 c7e3482 顺序键与设置页 JSON 恢复路径。
// 不依赖 Git 历史，浅克隆和离线构建均可验证。
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { BIOL110_LEGACY_MEMORY } from "./core/biol110-legacy-memory.mjs";
import { STORE_RUNTIME_JS } from "./core/store.mjs";
import { compute } from "./core/node-mastery.mjs";
import { createExamRecord } from "./plugins/exam-arena.mjs";
import { readCourseSources, validateGraph } from "./verify-graph.mjs";

function verifyExamPersistence() {
  const db = new Map(), events = [];
  let writes = 0, full = false;
  const storage = {
    getItem: k => db.get(k) ?? null,
    setItem(k, v) {
      if (full && k === "learn.ledger.v1") throw new DOMException("Full", "QuotaExceededError");
      db.set(k, v);
      writes++;
    },
  };
  const tab = (kind, initial = () => ({})) => createExamRecord(() => storage,
    "learn.exam." + kind + ".biol110.final", "learn.exam." + kind + ".final", v => v, initial);
  for (const kind of ["ck", "grd", "code"]) {
    const a = tab(kind), b = tab(kind);
    assert.deepEqual(b.load(), {});
    const value = kind === "ck" ? true : "draft";
    a.set("one", value);
    b.set("two", value);
    assert.deepEqual(a.load(), { one: value, two: value });
    const before = writes;
    assert.equal(b.set("two", value).changed, false);
    assert.equal(writes, before);
    a.set("one", undefined);
    assert.deepEqual(b.load(), { two: value });
  }
  const a = tab("weak", () => []), b = tab("weak", () => []);
  b.load();
  a.update(() => [{ id: "pit" }, { id: "ok" }]);
  b.update(list => list.filter(w => w.id !== "ok"));
  assert.deepEqual(a.load(), [{ id: "pit" }]);
  assert.equal(b.update(list => list.filter(w => w.id !== "ok")).changed, false);

  const win = {}, doc = { dispatchEvent: e => events.push(e.type) };
  new Function("window", "document", "localStorage", "CustomEvent", STORE_RUNTIME_JS)(
    win, doc, storage, class { constructor(type) { this.type = type; } });
  const store = win.LearnStore, ledger = "learn.ledger.v1";
  const key = "biol110/exam-final::bio-fn-sp-1";
  assert.equal(store.upsertLedger({ key, state: "pit" }).ok, true);
  const before = db.get(ledger);
  full = true;
  const failed = store.upsertLedger({ key, state: "ok" });
  assert.equal(failed.ok, false);
  assert.equal(failed.error.name, "QuotaExceededError");
  assert.equal(db.get(ledger), before);
  full = false;
  for (const raw of ["{broken", "", "null", "[]"]) {
    db.set(ledger, raw);
    assert.equal(store.getLedgerResult().ok, false);
    assert.equal(store.upsertLedger({ key, state: "ok" }).ok, false);
    assert.equal(store.importLedger(JSON.parse(before)).ok, false);
    assert.equal(store.removeLedger(key).ok, false);
    assert.equal(db.get(ledger), raw);
  }
  assert.deepEqual(events, ["learn:ledger"]);
  console.log("✔ 考试多页签合并 / 单项删除 / 无变化不写 · 账本超额与损坏不覆盖、不通知");
}

function verifyGraphKeys(root) {
  const dir = path.join(root, "courses/biol110");
  const graph = JSON.parse(fs.readFileSync(path.join(dir, "graph.json"), "utf8"));
  const sources = readCourseSources(dir);
  for (const nodeId of ["-test", "constructor", "__proto__", "prototype"]) {
    const bad = structuredClone(graph);
    bad.nodes[0].nodeId = nodeId;
    assert.ok(validateGraph(bad, sources).some(e => e.includes("$.nodes[0].nodeId")), nodeId);
  }
  graph.nodes[0].evidence = { examRefs: ["missing-question"] };
  assert.ok(validateGraph(graph, sources).some(e => e.includes("$.nodes[0].evidence.examRefs[0]")));
  console.log("✔ 图谱拒绝非法永久键、原型危险词及缺失考题引用");
}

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
  assert.equal(writes, 0, "无旧数据时 LearnStore 初始化必须零写入");
  store.getCourseOverlay("biol110");
  store.getNodeMap();
  assert.equal(writes, 0, "读取空图谱与覆盖层不得物化存储");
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

  saved.delete("learn.nodes.v1");
  const visit = store.upsertNode(key, { visitedAt: 900 });
  assert.equal(visit.updatedAt, 0);
  const mastered = { ...rec, status: "mastered", completedBlocks: ["themes", "organization", "reasoning", "inquiry-review"],
    visitedAt: 100, updatedAt: 200 };
  for (const updatedAt of [0, 900]) { // 同时覆盖旧版高时间戳的纯访问快照
    saved.set("learn.nodes.v1", JSON.stringify({ [key]: { ...visit, updatedAt } }));
    const result = store.importNodes({ [key]: mastered });
    assert.deepEqual([result.changed, result.skipped, result.conflicts], [1, 0, 0]);
    const restored = store.getNode(key);
    assert.equal(restored.status, "mastered");
    assert.equal(restored.completedBlocks.length, 4);
    assert.equal(restored.visitedAt, 900);
    assert.equal(store.upsertNode(key, { visitedAt: 1000 }).updatedAt, 200);
    const conflict = store.importNodes({ [key]: { ...rec, updatedAt: 150 }, invalid: {} });
    assert.deepEqual([conflict.changed, conflict.skipped, conflict.conflicts], [0, 1, 1]);
    assert.equal(store.getNode(key).status, "mastered");
  }
  store.upsertNode(key, { deletedAt: 1100 });
  assert.equal(store.upsertNode(key, { visitedAt: 1200 }).deletedAt, 1100);
  assert.equal(store.importNodes({ [key]: mastered }).conflicts, 1);
  const resumed = store.upsertNode(key, { status: "learning", completedBlocks: ["themes"] });
  assert.ok(!Object.hasOwn(resumed, "deletedAt"));
  assert.equal(compute(graph, { nodesMap: store.getNodeMap() }).byId[id].blockDone, 1);
  console.log("✔ 先访问再恢复 mastered / 保留较新访问时间 / 冲突报告 / 显式重学清墓碑");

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
      assert.equal(k, storageKey, "旧键迁移只允许写 learn.memory.v1");
      raw = value;
      writes++;
    },
  };
  const win = {};
  const load = () => new Function("window", "localStorage", STORE_RUNTIME_JS)(win, storage);
  load();
  return { win, load, saved: () => JSON.parse(raw), writes: () => writes };
}

function verifyOpenReadingUpgrade(root, cards) {
  const fixture = name => JSON.parse(fs.readFileSync(path.join(root, "src/fixtures/f9cb4f5-" + name + ".json"), "utf8"));
  const titles = fixture("memory");
  const live = new Map(cards.map(c => [c.key, c.titleHtml]));
  const schedules = {};
  for (const [key, title] of Object.entries(titles)) {
    assert.equal(live.get(key), title, "旧键串题 " + key);
    schedules[key] = { key, reps: 12, ease: 2.4, intervalDays: 42, dueAt: 1800000000123, updatedAt: 1700000000000 };
  }
  assert.equal(Object.keys(titles).length, 160);
  assert.equal(Object.keys(titles).filter(k => k.startsWith("math105/")).length, 21);
  assert.equal(cards.filter(c => c.courseId === "math105" && c.key.includes("::gloss-")).length, 79);
  const original = boot(schedules), restored = boot();
  assert.deepEqual(original.win.LearnStore.getMemoryMap(), schedules);
  assert.equal(original.writes(), 0);
  for (let i = 0; i < 2; i++) restored.win.LearnStore.importMemory(schedules);
  assert.deepEqual(restored.saved(), schedules);
  assert.equal(restored.writes(), 1);
  console.log("✔ f9cb4f5 旧键与题面 160/160 · MATH 105 原卡 21/21 + 79 独立释义 · 调度和重复导入通过");

  const old = { "cs201/w1/1.1": { 6: { notes: ["保留其他课程"] } } };
  const examples = fixture("examples");
  let count = 0, moved = 0;
  for (const [id, indices] of Object.entries(MATH105_NOTE_INDEX)) {
    const content = JSON.parse(fs.readFileSync(path.join(root, "courses", id, "content.json"), "utf8"));
    old[id] = {};
    for (const [i, j] of indices.entries()) {
      old[id][i] = { starred: true, notes: ["old " + i] };
      if (j !== null) assert.ok(content.blocks[j], id + " 迁移目标不存在 " + j);
      const stem = examples[id.split("/")[2]][i];
      if (!stem) continue;
      count++;
      if (j !== i) moved++;
      assert.equal(content.blocks[j].stem.trim(), stem, id + " 旧例题错贴 " + i);
    }
  }
  assert.deepEqual([count, moved], [134, 121]);
  const win = {};
  let saved = JSON.stringify(old), writes = 0;
  const storage = {
    getItem: k => k === "learn.notes.v1" ? saved : null,
    setItem(k, v) { assert.equal(k, "learn.notes.v1"); saved = v; writes++; },
  };
  new Function("window", "localStorage", STORE_RUNTIME_JS)(win, storage);
  assert.equal(writes, 0);
  const store = win.LearnStore, migrated = JSON.parse(JSON.stringify(store.getNotesMap()));
  for (const [id, indices] of Object.entries(MATH105_NOTE_INDEX)) {
    for (const [i, j] of indices.entries()) {
      const rec = j === null ? migrated[id].$legacy[i] : migrated[id][j];
      assert.ok(rec.starred && rec.notes.includes("old " + i), id + " 批注丢失 " + i);
    }
  }
  assert.deepEqual(migrated["cs201/w1/1.1"], old["cs201/w1/1.1"]);
  assert.deepEqual(store.getNotesMap(), migrated);
  for (const copy of [old, old, migrated]) assert.equal(store.importNotes(copy).changed, 0);
  assert.deepEqual(store.getNotesMap(), migrated);
  assert.equal(writes, 1);
  const lesson = "math105/ch2/2.2";
  saved = "{}";
  const slim = { [lesson]: { 6: { starred: true }, 11: { notes: ["archive", null, 4] } } };
  assert.equal(store.importNotes(slim).changed, 1);
  assert.deepEqual(store.getNotesMap()[lesson][7].notes, []);
  assert.deepEqual(store.getNotesMap()[lesson].$legacy[11].notes, ["archive"]);
  // Simulate a write before the receiving tab was notified.
  const latest = JSON.parse(saved);
  latest[lesson][7].notes.push("external");
  latest[lesson][8] = { notes: ["keep"] };
  saved = JSON.stringify(latest);
  store.updateLessonNote(lesson, 8, rec => { rec.starred = true; });
  store.updateLessonNote(lesson, 7, rec => { rec.notes.push("new"); });
  const merged = JSON.parse(saved)[lesson];
  assert.deepEqual(merged[7], { starred: true, notes: ["external", "new"] });
  assert.deepEqual(merged[8], { starred: true, notes: ["keep"] });
  assert.deepEqual(merged.$legacy, latest[lesson].$legacy);
  assert.equal(merged.$edition, 2);
  console.log("✔ 精简备份规范化、通知前同节单字段更新、旧批注归档保留");
  console.log("✔ MATH 105 纸耳 22 节 388 块 · 134 道例题含 121 个移位 · 重载、归档与重复导入通过");
}

function verifyPluginScopes() {
  for (const eol of ["\n", "\r\n"]) {
    const win = new EventTarget(), data = new Map();
    const db = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v),
      removeItem: k => data.delete(k), key: i => [...data.keys()][i], get length() { return data.size; } };
    let now = Date.now();
    new Function("window", "localStorage", "CustomEvent", "Date", STORE_RUNTIME_JS.replace(/\n/g, eol))(
      win, db, class extends Event { constructor(type, init) { super(type); this.detail = init.detail; } },
      class extends Date { static now() { return now; } });
    const api = win.LearnStore, updates = [];
    let course = "biol110";
    const stop = api.watchPlugins(() => course, (p, e) => updates.push([course, p.scratch, e.type]));
    api.setPlugins({ scratch: false }, course);
    api.setPlugins({ scratch: true }, "cs201");
    assert.deepEqual(updates, [["biol110", false, "learn:plugins"]]);
    course = "cs201";
    api.setGlobalPlugins({ scratch: false });
    assert.deepEqual(updates.at(-1), [course, true, "learn:plugins"]);
    const snapshot = api.exportPluginsSnapshot();
    api.setGlobalPurity(true);
    assert.ok(["cs201", "biol110"].every(id => Object.values(api.getPlugins(id)).every(v => !v)));
    assert.equal(updates.at(-1)[1], false);
    api.setGlobalPurity(false);
    assert.deepEqual(api.exportPluginsSnapshot(), snapshot);
    const key = "learn-plugins-v2.cs201";
    data.delete(key);
    win.dispatchEvent(Object.assign(new Event("storage"), { key }));
    assert.deepEqual(updates.at(-1), [course, false, "storage"]);
    win.dispatchEvent(new Event("pageshow"));
    assert.equal(updates.at(-1)[2], "pageshow");
    stop();
    assert.ok(api.importPluginsSnapshot(snapshot).ok);
    assert.deepEqual(api.exportPluginsSnapshot(), snapshot);
    assert.equal(updates.length, 6);

    // 两页同读空表，另页先落盘，但其事件在本页连续编辑后才到达。
    // 推进时钟而不休眠，防止重新引入固定 TTL 导致静默丢写。
    for (const scope of ["math206", undefined]) {
      api.resetAllPlugins();
      const target = scope ? api.KEYS.coursePluginsPrefix + scope : api.KEYS.plugins;
      const remote = JSON.stringify({ ...(scope ? {} : api.getGlobalPlugins()), figure: false });
      const deliver = () => win.dispatchEvent(Object.assign(new Event("storage"), {
        key: target, storageArea: db, oldValue: null, newValue: remote,
      }));
      api.setPlugins({ scratch: false }, scope);
      api.setPlugins({ anatomy: false }, scope);
      now += 60_000;
      deliver();
      const disk = JSON.parse(db.getItem(target));
      assert.deepEqual([disk.figure, disk.scratch, disk.anatomy], [false, false, false]);
      api.clearPluginOverride("math206");
      api.resetAllPlugins();
      deliver();
      assert.equal(db.getItem(target), null, "晚到事件不得复活已清空的配置");
    }
  }
  console.log("✔ LF / CRLF · 分课继承、纯净还原、动态 watchPlugins 与退订、迟到 60 秒的分课及全局补丁");
}

export function verifyMemory(root) {
  // Function#toString 会保留检出文件的行尾。页面和内联脚本使用相同的文本约定。
  const lf = text => text.replace(/\r\n?/g, "\n");
  const runtime = lf(STORE_RUNTIME_JS);
  assert.equal(STORE_RUNTIME_JS, runtime, "LearnStore 构建输出必须是 LF");
  const readPage = name => lf(fs.readFileSync(path.join(root, name), "utf8"));
  verifyPluginScopes();
  const review = readPage("review.html");
  const settings = readPage("settings.html");
  for (const page of [review, settings]) {
    assert.ok(page.includes(runtime), "复盘页或设置页的 LearnStore 未更新");
  }
  assert.ok(settings.includes("store.importMemory(o.memory)") && settings.includes("store.getMemoryMap()"));
  const cards = JSON.parse(review.match(/var MEM_BANK=(\[.*\]);/)[1]);
  verifyOpenReadingUpgrade(root, cards);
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
  verifyExamPersistence();
  verifyGraphKeys(root);
}
