// 同一份纯计算逻辑供构建工具和离线页面使用。调用方一次性读取快照并传入 now（毫秒）。
function createNodeMastery() {
  const list = (value) => Array.isArray(value) ? value : [];
  const keys = (...groups) => new Set(groups.flatMap(list).filter((key) => typeof key === "string" && key));
  function live(map, key) {
    const rec = map && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
    return rec && rec.deletedAt == null ? rec : null;
  }

  // 构建时将题库、词卡映射为完整键数组。兼容节点上直接投影及 evidence 子对象。
  // 必测项必须显式声明。未作答的题也要留在集合中，不能从用户已有的记录反推分母。
  function evidenceFor(node) {
    const e = node.evidence || {};
    const mapped = (field) => keys(node[field], e[field]);
    const ledger = mapped("ledgerKeys"), memory = mapped("memoryKeys");
    const drills = mapped("drillKeys");
    const requiredLedger = mapped("requiredLedgerKeys"), requiredMemory = mapped("requiredMemoryKeys");
    for (const key of mapped("requiredDrillKeys")) requiredLedger.add(key);
    for (const key of mapped("requiredKeys")) {
      if (memory.has(key)) requiredMemory.add(key);
      else requiredLedger.add(key);
    }
    for (const key of ledger) if (key.includes("::d-")) drills.add(key);
    for (const key of drills) {
      ledger.add(key);
      if (e.requiredDrill || node.requiredDrill) requiredLedger.add(key);
    }
    for (const key of keys(node.examKeys, e.examKeys, e.examRefs)) ledger.add(key);
    for (const key of requiredLedger) ledger.add(key);
    for (const key of requiredMemory) memory.add(key);
    return { ledger, memory, requiredLedger, requiredMemory };
  }

  function compute(graphData, snapshots = {}) {
    const { nodesMap, ledgerMap, memoryMap, notesMap, now = 0 } = snapshots;
    const nodes = list(graphData.nodes);
    const byId = Object.create(null);
    const summary = { total: nodes.length, mastered: 0, learning: 0, review: 0, unvisited: 0 };
    const milestones = new Set();
    const labIds = new Set();
    const due = (rec) => Number.isSafeInteger(rec.dueAt) && rec.dueAt > 0 && rec.dueAt <= now;

    for (const node of nodes) {
      if (node.kind === "lab") labIds.add(node.id);
      // id 是图上的地址，nodeId 是与标题、章序、布局无关的永久语义键。
      const courseId = node.courseId || graphData.courseId || node.id.split("/")[0];
      const key = node.storageKey || node.nodeKey || courseId + "::node-" + (node.nodeId || node.id);
      const progress = live(nodesMap, key);
      const completed = new Set(list(progress?.completedBlocks));
      const blocks = list(node.blocks);
      const blockIds = keys(blocks.map((block) => block.id ?? block));
      const blockTotal = blockIds.size;
      let blockDone = 0;
      for (const id of blockIds) if (completed.has(id)) blockDone++;

      const reasons = new Set();
      const lessonNotes = live(notesMap, node.lessonId || node.id);
      for (const block of blocks) {
        if ((block.noteKey && live(notesMap, block.noteKey)?.starred === true) ||
            list(block.blockIndices).some((index) => live(lessonNotes, index)?.starred === true)) {
          reasons.add("已标疑难");
        }
      }

      // 只使用显式映射的完整题键和卡键，不按节号、标题或相似前缀猜测归属。
      const { ledger, memory, requiredLedger, requiredMemory } = evidenceFor(node);
      const requiredCount = requiredLedger.size + requiredMemory.size;
      let passed = 0;
      let practiced = false;
      for (const k of ledger) {
        const rec = live(ledgerMap, k);
        if (!rec || !["ok", "pit", "fuzzy"].includes(rec.state)) continue;
        practiced = true;
        if (rec.state === "pit") reasons.add("练习踩坑");
        if (rec.state === "fuzzy") reasons.add("练习模糊");
        if (due(rec)) reasons.add("练习到期");
        if (rec.missCount >= 2 && (rec.cleanStreak ?? 0) < 2) reasons.add("重复错题待复测");
        if (requiredLedger.has(k) && rec.state === "ok" && !due(rec)) passed++;
      }
      for (const k of memory) {
        const rec = live(memoryMap, k);
        if (!rec || !["good", "again", "hard"].includes(rec.grade)) continue;
        practiced = true;
        if (rec.grade === "again") reasons.add("记忆卡未想起");
        if (rec.grade === "hard") reasons.add("记忆卡生疏");
        if (due(rec)) reasons.add("记忆卡到期");
        if (requiredMemory.has(k) && rec.grade === "good" && !due(rec)) passed++;
      }

      const confirmed = progress?.status === "mastered";
      const allBlocks = blockTotal > 0 && blockDone === blockTotal;
      const allTests = requiredCount > 0 && passed === requiredCount;
      const started = progress?.status === "learning" || progress?.visitedAt > 0 || completed.size > 0 || practiced;
      const state = reasons.size ? "review" : confirmed || allBlocks || allTests ? "mastered"
        : started ? "learning" : "unvisited";
      byId[node.id] = { state, locked: false, blockDone, blockTotal, reviewReasons: [...reasons], prereqMissing: [] };
      summary[state]++;
      // 已确认的里程碑独立于当下的复盘状态，到期不会收回解锁。
      if (confirmed || state === "mastered") milestones.add(node.id);
    }

    for (const { type, from, to } of list(graphData.edges)) {
      // 实验还需掌握所有挂载的理论课节，跨节关联不参与解锁。
      if (type !== "prereq" && !(type === "lab" && labIds.has(to))) continue;
      const target = byId[to];
      if (!target || milestones.has(from)) continue;
      target.prereqMissing.push(from);
      // 已开始、待复盘或已掌握的节点保留前置提示，但不再蒙雾。
      target.locked = target.state === "unvisited";
    }
    return { byId, summary };
  }

  // 支持 "midterm" / "final" / "review"、{ examScope }、{ nodeIds }。
  // 复盘只沿先修边向上回溯；其他筛选保留选中节点之间的所有连线。
  function filterHighlightIds(graphData, mastery, filter) {
    const nodeIds = new Set(), edgeIds = new Set();
    const edges = list(graphData.edges);
    const mode = typeof filter === "string" ? filter : filter?.examScope || filter?.type;
    const custom = filter?.nodeIds ? new Set(filter.nodeIds) : null;
    for (const node of list(graphData.nodes)) {
      const selected = custom ? custom.has(node.id) || custom.has(node.nodeId)
        : mode === "review" ? mastery?.byId?.[node.id]?.state === "review"
        : !mode || mode === "all" || node.examScope === mode || list(node.examScope).includes(mode);
      if (selected) nodeIds.add(node.id);
    }
    if (mode === "review" && !custom) {
      const parents = new Map();
      for (const edge of edges) {
        if (edge.type !== "prereq") continue;
        if (!parents.has(edge.to)) parents.set(edge.to, []);
        parents.get(edge.to).push(edge);
      }
      // Set 迭代会遍历新加的前置节点，重复边或环不会导致无限递归。
      for (const id of nodeIds) {
        for (const edge of parents.get(id) || []) {
          nodeIds.add(edge.from);
          edgeIds.add(edge.id);
        }
      }
    } else {
      for (const edge of edges) if (nodeIds.has(edge.from) && nodeIds.has(edge.to)) edgeIds.add(edge.id);
    }
    return { nodeIds, edgeIds };
  }

  return { compute, filterHighlightIds };
}

export const { compute, filterHighlightIds } = createNodeMastery();
export const NODE_MASTERY_JS = `window.__labNodeMastery = (${createNodeMastery.toString()})();`;
