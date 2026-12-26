// A field clock with no corresponding value is a tombstone. A per-mode "*"
// clock invalidates even offsets not yet visible to the tab doing the reset.
// The browser embeds this function verbatim, including for offline file URLs.
export function createOverlayStore(win, storage, key, write, plain, only, safeId) {
  const modes = ["week", "tree"];
  const pendingOps = new Map();
  const author = Math.random().toString(36).slice(2);
  let sequence = 0;
  const empty = () => ({ positions: { week: {}, tree: {} }, notes: {}, layoutMode: "week", updatedAt: 0, clocks: { layoutMode: [0, ""] } });
  const validTime = t => Number.isSafeInteger(t) && t >= 0 && t < 4102444800000;
  const validOffset = v => Number.isFinite(v) && Math.abs(v) <= 12000;
  const newer = (a, b) => !b || a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]);
  const group = (rec, type) => type === "notes" ? rec.notes : rec.positions[type];
  const fail = () => { throw new TypeError("Invalid overlay"); };
  function address(course, id) {
    const parts = id.split("/");
    return (parts.length === 1 || (parts.length === 3 && parts[0] === course)) && parts.every(safeId);
  }
  function decode(course, raw, local) {
    if (!safeId(course) || !only(raw, ["positions", "notes", "layoutMode", "updatedAt", "clocks"]) ||
        !modes.includes(raw.layoutMode) || !only(raw.positions, modes) ||
        (raw.clocks !== undefined && !plain(raw.clocks))) fail();
    // A corrupt local clock must not block the next edit or a normal backup.
    // Imported clocks are always checked strictly, including tombstones.
    const clockTime = t => validTime(t) && t < Date.now() + 315360000000 ? t : local ? 0 : fail();
    const ts = clockTime(raw.updatedAt);
    const rec = { ...raw, updatedAt: ts, clocks: { ...raw.clocks } };
    for (const [field, stamp] of Object.entries(rec.clocks)) {
      const [type, id, ...extra] = field.split(":");
      if (field !== "layoutMode" && (extra.length || !id || !["notes", ...modes].includes(type) ||
          !(id === "*" && modes.includes(type)) && !address(course, id))) fail();
      if (!Array.isArray(stamp) || stamp.length !== 2 || typeof stamp[1] !== "string" || stamp[1].length > 96) fail();
      const time = clockTime(stamp[0]);
      if (!local && time > ts) fail();
      rec.clocks[field] = [time, stamp[1]];
      rec.updatedAt = Math.max(rec.updatedAt, time);
    }
    rec.clocks.layoutMode ||= [ts, ""];
    for (const type of ["notes", ...modes]) {
      const values = group(rec, type);
      if (!plain(values)) fail();
      for (const [id, value] of Object.entries(values)) {
        if (!address(course, id)) fail();
        if (type === "notes") {
          if (typeof value !== "string" || value.length > 480 || Array.from(value).length > 240) fail();
        } else {
          if (!only(value, ["dx", "dy"])) fail();
          if (!validOffset(value.dx) || !validOffset(value.dy)) {
            // A bad local offset must not block unrelated edits. Discard its
            // clock too, otherwise it would suppress valid older backups.
            if (!local) fail();
            delete values[id];
            delete rec.clocks[type + ":" + id];
            continue;
          }
        }
        rec.clocks[type + ":" + id] ||= [ts, ""];
      }
    }
    return rec;
  }
  function read(strict = false) {
    const map = Object.create(null);
    try {
      const data = JSON.parse(storage().getItem(key) ?? "{}");
      if (!plain(data)) fail();
      for (const [course, raw] of Object.entries(data)) {
        try { map[course] = decode(course, raw, true); }
        catch (error) { if (strict) throw error; }
      }
    } catch (error) { if (strict) throw error; }
    return map;
  }
  function valueOf(rec, field) {
    if (field === "layoutMode") return rec.layoutMode;
    const [type, id] = field.split(":");
    return group(rec, type)[id];
  }
  function apply(rec, field, stamp, value) {
    if (!newer(stamp, rec.clocks[field])) return false;
    if (field === "layoutMode") rec.layoutMode = value;
    else {
      const [type, id] = field.split(":");
      const values = group(rec, type);
      if (id === "*") {
        for (const node of Object.keys(values)) {
          if (!newer(rec.clocks[type + ":" + node], stamp)) delete values[node];
        }
      } else {
        if (!newer(stamp, rec.clocks[type + ":*"])) return false;
        if (value == null) delete values[id];
        else values[id] = value;
      }
    }
    rec.clocks[field] = stamp;
    rec.updatedAt = Math.max(rec.updatedAt, stamp[0]);
    return true;
  }
  function commit(map, changes) {
    const courses = [...new Set(changes.map(op => op.course))];
    const result = write(map, courses);
    if (result.ok) for (const op of changes) pendingOps.set(op.course + "|" + op.field, op);
    return result;
  }
  function saveCourseOverlay(course, patch) {
    try {
      if (!safeId(course) || !only(patch, ["notes", "positions", "layoutMode"]) ||
          ("notes" in patch && !plain(patch.notes)) ||
          ("positions" in patch && !only(patch.positions, modes))) fail();
      const map = read(true);
      const rec = map[course] ||= empty();
      const changes = [];
      function edit(field, value) {
        const stamp = [Math.max(Date.now(), rec.updatedAt + 1), author + "-" + (++sequence)];
        if (!validTime(stamp[0])) fail();
        apply(rec, field, stamp, value);
        changes.push({ course, field, stamp, value });
      }
      if ("layoutMode" in patch) edit("layoutMode", patch.layoutMode);
      for (const type of ["notes", ...modes]) {
        const edits = type === "notes" ? patch.notes : patch.positions?.[type];
        if (edits === undefined) continue;
        if (!plain(edits)) fail();
        if (!Object.keys(edits).length) {
          if (type === "notes") for (const id of Object.keys(rec.notes)) edit("notes:" + id, null);
          else edit(type + ":*");
        }
        for (const [id, value] of Object.entries(edits)) {
          if (!address(course, id)) fail();
          edit(type + ":" + id, value);
        }
      }
      decode(course, rec, false);
      const result = commit(map, changes);
      return { ...result, overlay: rec };
    } catch (error) { return { ok: false, error }; }
  }
  function importOverlays(incoming) {
    try {
      if (!plain(incoming)) fail();
      const map = read(true), changes = [];
      let changed = 0, skipped = 0;
      for (const [course, raw] of Object.entries(incoming)) {
        let source;
        try { source = decode(course, raw, false); }
        catch { skipped++; continue; }
        const before = changes.length;
        const dest = map[course];
        for (const [field, stamp] of Object.entries(source.clocks)) {
          const value = valueOf(source, field);
          if (!dest || apply(dest, field, stamp, value)) changes.push({ course, field, stamp, value });
        }
        if (!dest) map[course] = source;
        if (changes.length > before) changed++;
        else skipped++;
      }
      const result = changed ? commit(map, changes) : { ok: true };
      return { ...result, changed: result.ok ? changed : 0, skipped };
    } catch (error) { return { ok: false, error, changed: 0, skipped: 0 }; }
  }

  // A storage event can describe an already superseded snapshot. Join it
  // with the current disk state and our unacknowledged deltas, never replace
  // a newer field. Only a strict advance writes back, so echoes terminate.
  function reconcile(event) {
    if (event.storageArea && event.storageArea !== storage()) return;
    if (event.key !== key && event.key != null) return;
    if (event.newValue == null) { pendingOps.clear(); return; }
    try {
      if (storage().getItem(key) == null) return;
      const map = read(true), changed = new Set();
      function join({ course, field, stamp, value }) {
        const rec = map[course] ||= empty();
        if (apply(rec, field, stamp, value)) changed.add(course);
      }
      for (const [course, raw] of Object.entries(JSON.parse(event.newValue))) {
        const rec = decode(course, raw, true);
        for (const [field, stamp] of Object.entries(rec.clocks)) join({ course, field, stamp, value: valueOf(rec, field) });
      }
      for (const op of pendingOps.values()) join(op);
      if (changed.size && !write(map, [...changed]).ok) throw new Error("Overlay repair failed");
      pendingOps.clear();
    } catch { win.__labToast?.("画布更新未能合并，请检查存储并备份当前便签"); }
  }
  win.addEventListener?.("storage", reconcile);
  return {
    getOverlayMap: () => read(),
    getCourseOverlay: id => safeId(id) && read()[id] || empty(),
    saveCourseOverlay, importOverlays,
  };
}
