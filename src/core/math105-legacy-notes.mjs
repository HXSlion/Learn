// f9cb4f5 的物理块号 → 开放阅读第 2 版的块号。每行按旧下标从 0 开始。
// 同题按题干和顺序核对，公式按题面核对，重写的解释按教学主题对照。
// null 表示旧目标、错因清单或分散在多段的内容，保留在本节旧批注中。
// 多个旧块合入一段时也保留各自的原记录。
export const MATH105_NOTE_INDEX = {
  "math105/ch2/2.1": [0, 0, 3, 1, 2, null, 3, 5, 6, 7, 8, 9, null, 12, 13, 14],
  "math105/ch2/2.2": [0, 0, 1, 4, 2, 5, 7, 8, 9, 10, 11, null, 14, 15, 16],
  "math105/ch2/2.3": [0, 0, 1, 2, 4, 3, null, 3, 6, 7, 8, 9, 10, 11, null, 14, 15, 16],
  "math105/ch2/2.4": [0, 1, 0, 2, null, 3, 5, null, null, 8, 9, 10, 11, 12, null, 15, 16, 17],
  "math105/ch2/2.5": [0, 0, 1, 3, 4, 5, null, 2, 7, 8, 9, 10, 11, 12, null, 15, 16, 17],
  "math105/ch4/4.9": [0, 0, 1, 3, 4, null, 5, 6, 7, 8, 9, 10, 11, 12, null, 15, 16, 17],
  "math105/ch5/5.1": [0, 0, 1, 2, null, 1, 5, 6, 7, 8, 9, 10, null, 13, 14, 15],
  "math105/ch5/5.2": [0, 0, 1, 2, null, null, 4, 5, 6, 7, 8, 9, null, 12, 13, 14],
  "math105/ch5/5.3": [0, 0, 1, 2, null, null, 4, 5, 6, 7, 8, 9, null, 12, 13, 14],
  "math105/ch5/5.4": [0, 0, 1, 0, 3, null, null, 5, 6, 7, 8, 9, 10, 11, null, 14, 15, 16],
  "math105/ch5/5.5": [0, 0, 3, 1, null, 2, 4, 5, 6, 7, 8, 9, 10, null, 13, 14, 15],
  "math105/ch7/7.1": [0, 0, 1, 1, 2, 3, 4, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, null, 18, 19, 20],
  "math105/ch7/7.2": [0, 0, 1, 2, 7, 8, 9, 10, 11, 12, 13, 5, 14, 15, 6, 16, 17, 18, 19, null, 21, 22, 23, 24],
  "math105/ch7/7.3": [0, 0, 1, 2, 4, 5, 2, 6, 7, 8, 9, 10, 11, 12, null, 14, 15],
  "math105/ch7/7.4": [0, 0, 2, 1, 5, 6, 7, 8, 9, 10, 11, 12, 13, null, 15, 16, 17],
  "math105/ch7/7.5": [0, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, null, 13, 14],
  "math105/ch7/7.8": [0, 0, 1, 2, 4, 6, 7, 8, 9, 10, 11, 12, 13, null, 16, 17],
  "math105/ch9/9.1": [0, 0, 1, 2, 3, 4, 6, null, 5, 7, 8, 9, 10, 11, 12, null, 14, 15, 16],
  "math105/ch9/9.2": [0, 0, 1, 2, 2, 4, 3, null, 7, 8, 9, 10, 11, 12, 13, null, 15, 16, 17],
  "math105/ch9/9.3": [0, 0, 1, 2, null, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, null, 16, 17, 18, 19],
  "math105/ch9/9.4": [0, 0, 1, 0, 3, 4, 7, 8, 9, 10, null, 12, 5, null, 13, 14],
  "math105/ch9/9.5": [0, 0, 2, 1, 3, 3, null, 5, 6, 7, 8, 9, null, 11, 12, 13],
};

// Only lesson/backup consumers request migration. Booting LearnStore by itself is read-only.
export function createLessonNotes(index, storage, key, notify) {
  const object = x => x && typeof x === "object" && !Array.isArray(x);
  const normalize = rec => ({ ...rec, notes: Array.isArray(rec?.notes) ? rec.notes.filter(t => typeof t === "string") : [] });
  function normalizeLesson(lesson) {
    const result = { ...lesson };
    for (const [i, rec] of Object.entries(lesson)) {
      if (/^\d+$/.test(i)) result[i] = normalize(rec);
      else if (i === "$legacy" && object(rec)) result[i] = normalizeLesson(rec);
    }
    return result;
  }
  function combine(current, next) {
    if (!current || JSON.stringify(current) === JSON.stringify(next)) return next;
    const notes = [...(current.notes || [])];
    for (const text of next.notes || []) if (!notes.includes(text)) notes.push(text);
    return { ...next, ...current, starred: !!(current.starred || next.starred), notes };
  }
  function convert(id, raw) {
    const lesson = normalizeLesson(raw);
    const targets = Object.hasOwn(index, id) && index[id];
    if (!targets || lesson.$edition != null) return lesson;
    const result = { $edition: 2 };
    for (const [i, record] of Object.entries(lesson)) {
      const dest = targets[i];
      if (!Number.isInteger(dest) || targets.indexOf(dest) !== targets.lastIndexOf(dest)) {
        (result.$legacy ||= Object.create(null))[i] = record;
      }
      if (Number.isInteger(dest)) result[dest] = combine(result[dest], record);
    }
    return result;
  }
  function read() {
    const map = JSON.parse(storage().getItem(key) ?? "{}");
    if (!object(map)) throw new Error("Invalid notes");
    let changed = false;
    for (const [id, lesson] of Object.entries(map)) {
      if (!object(lesson)) continue;
      if (Object.hasOwn(index, id) && lesson.$edition == null) changed = true;
      map[id] = convert(id, lesson);
    }
    if (changed) {
      try { storage().setItem(key, JSON.stringify(map)); }
      catch { notify("旧批注已在本页还原，未能写入本地存储，请先导出备份"); }
    }
    return map;
  }
  function importNotes(data) {
    try {
      if (!object(data)) throw new Error("Invalid backup");
      const map = read();
      let changed = 0, skipped = 0;
      for (const [id, raw] of Object.entries(data)) {
        const validGroup = g => object(g) && Object.entries(g).every(([i, r]) => /^\d+$/.test(i) && object(r));
        if (!/^[\w.-]+\/[\w.-]+\/[\w.-]+$/.test(id) || !object(raw) ||
            !Object.entries(raw).every(([i,r]) => i === "$edition" ? r === 2 :
              i === "$legacy" ? validGroup(r) : /^\d+$/.test(i) && object(r))) { skipped++; continue; }
        const incoming = convert(id, raw);
        const local = map[id] ||= {};
        const before = JSON.stringify(local);
        for (const [i, r] of Object.entries(incoming)) {
          if (i === "$edition") local[i] = r;
          else if (i === "$legacy") {
            const archive = local.$legacy ||= {};
            for (const [j, note] of Object.entries(r)) archive[j] = combine(archive[j], note);
          } else local[i] = combine(local[i], r);
        }
        if (JSON.stringify(local) !== before) changed++;
        else skipped++;
      }
      if (changed) storage().setItem(key, JSON.stringify(map));
      return { ok: true, changed, skipped };
    } catch (error) { return { ok: false, error }; }
  }
  return {
    // 所有课程共用一个存储键。两个页面须在同一把锁内重新读取、合并并写回。
    // 保留原同步方法供离线迁移和内存校验使用。
    withNotesLock(write) {
      const locks = globalThis.navigator?.locks;
      return locks ? locks.request(key, write) : write();
    },
    getNotesMap() { try { return read(); } catch { return {}; } },
    importNotes,
    // Never write a tab's cached lesson back over a newly restored backup.
    updateLessonNote(id, idx, edit) {
      try {
        if (!/^[\w.-]+\/[\w.-]+\/[\w.-]+$/.test(id) || !/^\d+$/.test(idx) || typeof edit !== "function") throw new Error("Invalid block");
        const map = read();
        const lesson = map[id] ||= {};
        if (index[id]) lesson.$edition = 2;
        const rec = normalize(lesson[idx]);
        if (edit(rec) === false) return false;
        lesson[idx] = rec;
        storage().setItem(key, JSON.stringify(map));
        return lesson;
      } catch { notify("批注未保存，请检查本地存储"); return false; }
    },
  };
}
