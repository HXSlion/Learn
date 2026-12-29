/* ============================================================
   Learn · 统一状态与注册表（LearnStore）
   - WCAG AA 护眼主题色盘（阅读、编程、限定）
   - 8 款可开关插件注册表（L1–L4 四层边界）
   - 运行时 window.LearnStore：统一读写偏好，100% 兼容旧版 learn.copyCfg / learn-theme
   ============================================================ */

import { createOverlayStore } from "./overlay-store.mjs";
import { MATH105_NOTE_INDEX, createLessonNotes } from "./math105-legacy-notes.mjs";
import { BIOL110_LEGACY_MEMORY } from "./biol110-legacy-memory.mjs";

export const EYE_PALETTES = [
  { id: "paper", name: "暖米宣纸", mode: "day", cat: "reading", bg: "#FFF7E8", card: "#FFFFFF", accent: "#15776F", pillBg: "#15776F", primary: "#C8461E", onPrimary: "#FFFFFF", ink: "#1D1B3A", desc: "Learn 默认温润宣纸，高对比度日常精读" },
  { id: "sage", name: "豆沙护眼绿", mode: "day", cat: "reading", bg: "#ECF4EC", card: "#F7FBF6", accent: "#1B6B53", pillBg: "#1B6B53", primary: "#B95416", onPrimary: "#FFFFFF", ink: "#162B22", desc: "低蓝光 Kindle 护眼豆绿，久看推导最松弛" },
  { id: "sepia", name: "羊皮暖褐", mode: "day", cat: "reading", bg: "#F4EAD5", card: "#FBF6EA", accent: "#8A4F1E", pillBg: "#8A4F1E", primary: "#B24A1A", onPrimary: "#FFFFFF", ink: "#332517", desc: "Apple Books / Solarized 暖纸，强光防眩光" },
  { id: "mist", name: "晴空雾蓝", mode: "day", cat: "reading", bg: "#EEF3F8", card: "#FAFCFF", accent: "#2457A6", pillBg: "#2457A6", primary: "#BD4626", onPrimary: "#FFFFFF", ink: "#172538", desc: "瑞士平面清爽雾蓝纸面，理工推导利落通透" },
  { id: "blossom", name: "樱雾和纸", mode: "day", cat: "reading", bg: "#FAF1F3", card: "#FFFAFB", accent: "#963856", pillBg: "#963856", primary: "#B0522A", onPrimary: "#FFFFFF", ink: "#341D26", desc: "低饱和日系和纸淡樱配梅子墨色，温柔不刺眼" },
  { id: "slate", name: "墨水银灰", mode: "day", cat: "reading", bg: "#F0F2F4", card: "#FFFFFF", accent: "#334E68", pillBg: "#334E68", primary: "#B54326", onPrimary: "#FFFFFF", ink: "#1C232B", desc: "极简 E-Ink 无色偏中性银灰，沉浸刷题专享" },
  { id: "ayu-light", name: "Ayu 清爽白", mode: "day", cat: "code", bg: "#F7F8FA", card: "#FFFFFF", accent: "#2268A6", pillBg: "#2268A6", primary: "#B85212", onPrimary: "#FFFFFF", ink: "#1F242A", syn: ["#D1641A", "#2268A6", "#5E8A00", "#8250DF"], desc: "GitHub / Ayu 纯净中性代码白，正文克制、代码块多色利落" },
  { id: "catppuccin-latte", name: "Catppuccin 拿铁", mode: "day", cat: "code", bg: "#EFF1F5", card: "#FCFDFE", accent: "#1E66F5", pillBg: "#1E66F5", primary: "#C44909", onPrimary: "#FFFFFF", ink: "#303446", syn: ["#8839EF", "#1E66F5", "#40A02B", "#DF8E1D"], desc: "温和浅灰蓝拿铁开发色盘，中性行内代码久看不累" },
  { id: "rose", name: "暮紫夜读", mode: "night", cat: "reading", bg: "#12101A", card: "#221E2E", accent: "#B69BD9", pillBg: "#4A3A70", primary: "#E3A45E", onPrimary: "#181320", ink: "#D8D1C0", desc: "Rosé Pine 柔紫暗夜，主站经典夜读方案" },
  { id: "nord", name: "极地蓝灰", mode: "night", cat: "reading", bg: "#1A202B", card: "#242B39", accent: "#7EC3D6", pillBg: "#2C5C72", primary: "#E08B63", onPrimary: "#141821", ink: "#DCE2EE", desc: "Nord / Catppuccin 冷静石板蓝，理工夜间最舒适" },
  { id: "dusk", name: "暖炭琥珀", mode: "night", cat: "reading", bg: "#181512", card: "#241F1B", accent: "#E0A463", pillBg: "#66421E", primary: "#E0875E", onPrimary: "#181310", ink: "#E2D8C8", desc: "极低蓝光暖炭黑 + 琥珀墨色，深夜关灯专享" },
  { id: "everforest", name: "松林苔夜", mode: "night", cat: "reading", bg: "#1A211D", card: "#232C27", accent: "#83C092", pillBg: "#2B5940", primary: "#E69875", onPrimary: "#161D19", ink: "#DFDAC8", desc: "Everforest 柔和苔藓深绿暗夜，久读温和零疲劳" },
  { id: "tokyo", name: "东京深靛", mode: "night", cat: "reading", bg: "#161A28", card: "#1F2538", accent: "#7AA2F7", pillBg: "#2C4882", primary: "#F08A7B", onPrimary: "#141724", ink: "#DCE3F5", desc: "Tokyo Night Storm 清透深海靛蓝，公式层次分明" },
  { id: "plum", name: "绯樱暮夜", mode: "night", cat: "reading", bg: "#1C1418", card: "#271C22", accent: "#E096A8", pillBg: "#6E2F46", primary: "#E5B567", onPrimary: "#1C1418", ink: "#EAE0E3", desc: "复古梅子绒暗夜配雾玫瑰墨色，与樱雾和纸成对" },
  { id: "oled-obsidian", name: "OLED 曜石纯黑", mode: "night", cat: "code", bg: "#07080B", card: "#111319", accent: "#7EB6FF", pillBg: "#224B85", primary: "#F09362", onPrimary: "#0D0F14", ink: "#ECEFF4", syn: ["#C792EA", "#82AAFF", "#C3E88D", "#7FDBCA"], desc: "近纯黑 OLED 极客深邃暗底，微浮深炭面板配锐利多色代码" },
  { id: "github-dark", name: "GitHub 深黑极客", mode: "night", cat: "code", bg: "#0D1117", card: "#161B22", accent: "#58A6FF", pillBg: "#1F5599", primary: "#F78166", onPrimary: "#0D1117", ink: "#E6EDF3", syn: ["#FF7B72", "#79C0FF", "#A5D6FF", "#D2A8FF"], desc: "GitHub Dark 经典超深碳黑开发界面，久刷 CS 干净通透" },
  { id: "astrolabe", name: "天文星盘", mode: "night", cat: "special", bg: "#0B0F20", card: "#131830", accent: "#E8C782", pillBg: "#45395A", primary: "#E6C27A", onPrimary: "#171324", ink: "#F4EFE3", desc: "深靛夜空中，暖金细线串起北斗七星，伴你静心夜读" },
];

export const STYLE_PRESETS = [
  { id: "editorial", name: "柔和出版", en: "EDITORIAL", desc: "1.5px 柔边、轻弥散影与克制留白，长时间精读最安静顺眼" },
  { id: "brutalist", name: "新粗野纸感", en: "NEO-BRUTALIST", desc: "2px 实墨描边与实体硬投影，保留早期印刷手账般的按压爽感" },
];

export const PLUGINS_REGISTRY = [
  { id: "anatomy", layer: "L3", layerLabel: "需学案生成", name: "公式解剖", desc: "点击公式里的每个符号，高亮看清它在式子里的作用。" },
  { id: "figure", layer: "L3", layerLabel: "需学案生成", name: "交互模型图", desc: "调节参数，观察数学、概率与生物动态模型的变化。" },
  { id: "scaffold", layer: "L3", layerLabel: "需学案生成", name: "分步例题", desc: "按提示、步骤、详解逐层翻看，不提前剧透答案。" },
  { id: "redsheet", layer: "L2", layerLabel: "随时可用", name: "红板盲背", desc: "盖上红膜遮住重点，点一下逐条翻开自测记忆。" },
  { id: "scratch", layer: "L2", layerLabel: "随时可用", name: "全局手写草稿纸", desc: "在学案、复盘与考试页随时打开草稿纸，手写演算或画图。" },
  { id: "ask", layer: "L4", layerLabel: "同步记录", name: "AI 伴读", desc: "侧边打开省流卡与标注原对话，随时继续追问。" },
  { id: "triage", layer: "L3", layerLabel: "需试卷生成", name: "限时判型（考试页）", desc: "在试卷设定的时间内判断解题方法，错题自动记入薄弱清单。" },
  { id: "crossbridge", layer: "L3", layerLabel: "需跨课数据", name: "跨课知识桥", desc: "在技能树画布边缘与学案页尾显示真实跨学科迁移入口，缺目标课时自动静默隐藏。" },
];

export const PLUGIN_DETAILS = {
  anatomy: {
    needsGen: true,
    fallback: "本节未生成公式拆解时自动隐藏，保留原公式。",
    offline: "完全离线",
  },
  figure: {
    needsGen: true,
    fallback: "本节没有交互模型数据时自动隐藏，不留空白框。",
    offline: "完全离线",
  },
  scaffold: {
    needsGen: true,
    fallback: "旧学案未分步时自动退回普通折叠解析。",
    offline: "完全离线",
  },
  redsheet: {
    needsGen: false,
    fallback: "不依赖生成数据，新旧学案随时可用。",
    offline: "完全离线",
  },
  scratch: {
    needsGen: false,
    fallback: "不依赖生成数据，学案、复盘与考试页的笔迹保存在本地。",
    offline: "完全离线",
  },
  ask: {
    needsGen: false,
    fallback: "历史省流卡离线可读；发起新追问需联网。",
    offline: "记录离线 / 追问联网",
  },
  triage: {
    needsGen: true,
    fallback: "试卷未生成判型题时自动隐藏测验入口。",
    offline: "完全离线",
  },
  crossbridge: {
    needsGen: true,
    fallback: "仅安装单门课或无跨课桥数据时静默隐藏，绝不留悬空链接。",
    offline: "完全离线",
  },
};

export const AI_BYOK_PRESETS = [
  { id: "deepseek", name: "DeepSeek", baseUrl: "https://api.deepseek.com/v1", model: "deepseek-chat", note: "性价比极高，适合日常判题与变式生成" },
  { id: "gemini", name: "Gemini (OpenAI 兼容)", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.5-flash", note: "速度快、长上下文，支持多学科解析" },
  { id: "openrouter", name: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1", model: "deepseek/deepseek-chat", note: "统一路由多家前沿与低价模型" },
  { id: "custom", name: "自定义端点", baseUrl: "", model: "", note: "兼容任何 OpenAI Chat Completions 接口（含本地 Ollama）" },
];

// 嵌入离线页。只在显式操作时访问 storage，读取和订阅均不物化课程键。
function createPluginStore(win, storage, keys, defaults, plain) {
  const globalKey = keys.plugins, prefix = keys.coursePluginsPrefix, purityKey = keys.pluginPurity;
  const ids = Object.keys(defaults);
  const validCourse = id => typeof id === "string" && /^[a-z0-9_-]{1,40}$/.test(id)
    && !["__proto__", "prototype", "constructor"].includes(id);
  const validPatch = obj => plain(obj) && Object.keys(obj).every(id => ids.includes(id) && typeof obj[id] === "boolean");
  const invalid = () => ({ ok: false, error: new TypeError("Invalid plugin preferences") });

  // 旧版 patch 和磁盘数据只取白名单内的自有布尔属性。
  function filter(obj) {
    const out = {};
    for (const id of ids) {
      if (obj && Object.hasOwn(obj, id) && typeof obj[id] === "boolean") out[id] = obj[id];
    }
    return out;
  }
  function decode(raw) {
    return filter(JSON.parse(raw || "{}"));
  }
  function read(key, strict = false) {
    try { return decode(storage().getItem(key)); }
    catch (error) {
      if (strict) throw error;
      return {};
    }
  }
  function getGlobalPlugins() {
    return { ...defaults, ...read(globalKey) };
  }
  function getCoursePluginOverrides(courseId) {
    return validCourse(courseId) ? read(prefix + courseId) : {};
  }
  function getGlobalPurity() {
    try { return storage().getItem(purityKey) === "1"; }
    catch { return false; }
  }
  function getPlugins(courseId) {
    if (getGlobalPurity()) return Object.fromEntries(ids.map(id => [id, false]));
    return { ...getGlobalPlugins(), ...getCoursePluginOverrides(courseId) };
  }
  // 事件 detail 始终是完整的八项有效值。批操作只通知一次，附带成功的存储键。
  function notify(changed, courseId) {
    if (!changed.length || !win.dispatchEvent) return;
    const event = new CustomEvent("learn:plugins", { detail: getPlugins(courseId) });
    event.pluginKeys = changed;
    win.dispatchEvent(event);
  }
  // storage 任务可能被主线程阻塞。只依据写前和写后快照判定并发，不能按墙钟过期。
  // 这些信息仅存于内存，显式清除、同步和整表恢复成功后使旧补丁失效。
  const pendingPluginOps = new Map();
  function save(key, value) {
    if (value === null) storage().removeItem(key);
    else storage().setItem(key, JSON.stringify(value));
    pendingPluginOps.delete(key);
  }
  function patchPlugins(key, patch, strict = true) {
    const before = storage().getItem(key);
    let base;
    try { base = decode(before); }
    catch (error) {
      if (strict) throw error;
      base = {};
    }
    const next = { ...(key === globalKey ? defaults : {}), ...base, ...patch };
    const prior = pendingPluginOps.get(key);
    saveCourse(key, next);
    if (Object.keys(patch).length && win.addEventListener) {
      // 相同基点只保留最后一次使用的序号，每个字段只保留最后一次显式操作。
      // 中间若读到了外部新值，就从该值重新开始记录，避免重放更早的本地选择。
      const pending = prior?.after === before ? prior : { bases: new Map(), fields: new Map(), sequence: 0 };
      pending.after = JSON.stringify(next);
      const sequence = ++pending.sequence;
      pending.bases.set(before, sequence);
      // 相同值重写或一轮切换后回到原值，不能再把当前值当作并发写入的起点。
      pending.bases.delete(pending.after);
      for (const [id, value] of Object.entries(patch)) pending.fields.set(id, { sequence, value });
      if (pending.bases.size) pendingPluginOps.set(key, pending);
    }
    return next;
  }

  // A、B 同读 S，依次写入 A、B。引擎向 B 投递 S→A 时，盘上已是 B。
  // 只让最后落盘的一方用 A 作底重放自己的字段。另一方和旁观页绝不反写，
  // 否则无法区分旧快照漏字段与用户有意清除。以存储提交顺序裁决同字段。
  function reconcilePlugins(event) {
    const { key, oldValue, newValue } = event;
    if (!pendingPluginOps.size) return;
    try {
      if (event.storageArea && event.storageArea !== storage()) return;
      if (key == null) {
        pendingPluginOps.clear();
        return;
      }
      const pending = pendingPluginOps.get(key);
      if (!pending) return;
      // 一笔待合并记录只能消费一次。oldValue 已是本页写后值，说明远端在此
      // 基础上继续写入。即使最新值又回到了原值，也不能把中间态重放到盘上。
      pendingPluginOps.delete(key);
      if (newValue == null || oldValue === pending.after || newValue === pending.after) return;
      const start = pending.bases.get(oldValue);
      if (start === undefined) return;
      const latest = storage().getItem(key);
      if (latest !== pending.after) return;
      const merged = { ...(key === globalKey ? defaults : {}), ...decode(newValue) };
      for (const [id, edit] of pending.fields) {
        if (edit.sequence >= start) merged[id] = edit.value;
      }
      const current = decode(latest);
      if (ids.some(id => merged[id] !== current[id]) && storage().getItem(key) === latest) {
        save(key, merged);
      }
    } catch {
      pendingPluginOps.delete(key);
      win.__labToast?.("插件设置未能合并，请检查存储空间并重试");
    }
  }
  win.addEventListener?.("storage", reconcilePlugins);
  function saveCourse(key, overrides) {
    save(key, Object.keys(overrides).length ? overrides : null);
  }
  function commit(key, action, courseId) {
    let result;
    try { result = action(); }
    catch (error) { return { ok: false, error }; }
    notify([key], courseId);
    return result ?? { ok: true };
  }
  function mergeGlobal(patch) {
    const next = { ...defaults, ...read(globalKey, true), ...patch };
    save(globalKey, next);
    return next;
  }
  function setGlobalPlugins(patch) {
    if (!validPatch(patch)) return invalid();
    return commit(globalKey, () => patchPlugins(globalKey, patch));
  }
  function setPlugins(patch, courseId) {
    // v1 允许混合 patch，忽略未知键及非布尔值，损坏的旧 JSON 也可从默认值恢复。
    if (courseId === undefined) return commit(globalKey, () => patchPlugins(globalKey, filter(patch), false));
    if (!validCourse(courseId) || !validPatch(patch)) return invalid();
    const key = prefix + courseId;
    return commit(key, () => {
      // 和默认值相同也保留显式选择，只有 clear 才恢复继承。
      patchPlugins(key, patch);
      return getPlugins(courseId);
    }, courseId);
  }
  function clearPluginOverride(courseId, pluginId) {
    if (!validCourse(courseId) || (pluginId !== undefined && !ids.includes(pluginId))) return invalid();
    const key = prefix + courseId;
    return commit(key, () => {
      if (pluginId === undefined) return save(key, null);
      const next = read(key, true);
      delete next[pluginId];
      saveCourse(key, next);
    }, courseId);
  }
  function setGlobalPurity(on) {
    if (typeof on !== "boolean") return invalid();
    return commit(purityKey, () => save(purityKey, on ? 1 : null));
  }
  function watchPlugins(scopeProvider, callback) {
    function sync(event) {
      const courseId = typeof scopeProvider === "function" ? scopeProvider() : scopeProvider;
      const changed = event.type === "storage" ? [event.key] : event.pluginKeys;
      if (changed && !changed.some(key => key === null || key === globalKey || key === purityKey ||
          (validCourse(courseId) && key === prefix + courseId))) return;
      callback(getPlugins(courseId), event);
    }
    const types = ["learn:plugins", "storage", "pageshow"];
    types.forEach(type => win.addEventListener(type, sync));
    return () => types.forEach(type => win.removeEventListener(type, sync));
  }

  // 先收集再删除，避免 Storage 的下标移动漏项。工厂恢复也清除非法后缀的残留键。
  function courseKeys(known = [], reset = false) {
    const found = new Set();
    for (const id of known) if (validCourse(id)) found.add(prefix + id);
    const db = storage();
    for (let i = 0; i < db.length; i++) {
      const key = db.key(i);
      if (key?.startsWith(prefix) && (reset || validCourse(key.slice(prefix.length)))) found.add(key);
    }
    return found;
  }
  function batch(run) {
    const changed = [], failed = [];
    function attempt(key, action) {
      try {
        if (action() !== false) changed.push(key);
        return true;
      } catch (error) {
        failed.push({ key, error });
        return false;
      }
    }
    try { run(attempt); }
    catch (error) { failed.push({ key: prefix, error }); }
    notify(changed);
    return { ok: !failed.length, changed, failed, error: failed[0]?.error };
  }
  function applyPluginsToAllCourses(patch, known) {
    if (!validPatch(patch)) return invalid();
    const fields = Object.keys(patch);
    return batch(attempt => {
      // 全局写入失败时保留全部覆盖，避免回落到旧默认值。
      if (!attempt(globalKey, () => mergeGlobal(patch))) return;
      for (const key of courseKeys(known)) attempt(key, () => {
        const next = read(key, true);
        if (!fields.some(id => Object.hasOwn(next, id))) return false;
        for (const id of fields) delete next[id];
        saveCourse(key, next);
      });
    });
  }
  function exportPluginsSnapshot(known) {
    const global = { ...defaults, ...read(globalKey, true) }, courses = {};
    for (const key of courseKeys(known)) {
      const overrides = read(key, true);
      if (Object.keys(overrides).length) courses[key.slice(prefix.length)] = overrides;
    }
    return { version: 2, global, globalPurity: storage().getItem(purityKey) === "1", courses, plugins: { ...global } };
  }
  // v1 只合并全局值。v2 逐课还原稀疏表，默认保留未列出的课程，replace 才清除它们。
  function importPluginsSnapshot(payload, options = {}) {
    if (!plain(payload)) return invalid();
    if (payload.version === undefined || payload.version === 1) {
      if (!validPatch(payload.plugins)) return invalid();
      return batch(attempt => attempt(globalKey, () => mergeGlobal(payload.plugins)));
    }
    const { global, globalPurity, courses } = payload;
    if (payload.version !== 2 || !validPatch(global) || typeof globalPurity !== "boolean" || !plain(courses) ||
        !Object.entries(courses).every(([id, map]) => validCourse(id) && validPatch(map))) return invalid();
    return batch(attempt => {
      attempt(globalKey, () => save(globalKey, { ...defaults, ...global }));
      attempt(purityKey, () => save(purityKey, globalPurity ? 1 : null));
      for (const [id, map] of Object.entries(courses)) {
        const key = prefix + id;
        attempt(key, () => saveCourse(key, map));
      }
      if (options.replace) {
        for (const key of courseKeys(options.knownCourseIds)) {
          if (!Object.hasOwn(courses, key.slice(prefix.length))) attempt(key, () => save(key, null));
        }
      }
    });
  }
  function resetAllPlugins(known) {
    return batch(attempt => {
      for (const key of [globalKey, purityKey, ...courseKeys(known, true)]) attempt(key, () => save(key, null));
    });
  }
  return { getPlugins, setPlugins, getGlobalPlugins, setGlobalPlugins, getCoursePluginOverrides,
    getGlobalPurity, setGlobalPurity, clearPluginOverride, watchPlugins, applyPluginsToAllCourses,
    exportPluginsSnapshot, importPluginsSnapshot, resetAllPlugins };
}

export const STORE_RUNTIME_JS = `
(function(){
  var DAY_MS=86400000;
  var KEYS={
    theme:"learn-theme",
    palette:"learn-palette",
    style:"learn-style",
    lastDay:"learn-last-day",
    lastNight:"learn-last-night",
    reading:"learn-reading",
    motion:"learn-motion",
    motionPrefs:"learn-motion-prefs",
    plugins:"learn-plugins-v1",
    coursePluginsPrefix:"learn-plugins-v2.",
    pluginPurity:"learn-plugins-purity-v1",
    copyCfg:"learn.copyCfg",
    aiModel:"learn-ai-model",
    aiByok:"learn-ai-byok-v1",
    ledger:"learn.ledger.v1",
    memory:"learn.memory.v1",
    reviewPrefs:"learn.reviewPrefs.v1",
    glossary:"learn.glossary.v1",
    notes:"learn.notes.v1",
    nodes:"learn.nodes.v1",
    overlay:"learn.overlay.v1",
    examDates:"learn.examDates.v1"
  };
  var DEFAULTS={
    style:"editorial",
    reading:{fs:"16px",w:"780px",lh:"1.85"},
    plugins:{anatomy:true,figure:true,scaffold:true,redsheet:true,scratch:true,ask:true,triage:true,crossbridge:true},
    copyCfg:{includeHead:true,intro:"",footer:"我的问题"},
    aiModel:"Gemini 2.5 Pro",
    aiByok:{enabled:false,provider:"deepseek",baseUrl:"https://api.deepseek.com/v1",model:"deepseek-chat",apiKey:""}
  };
  function readJson(key,fallback){
    var out=Object.assign({},fallback);
    try{
      var raw=localStorage.getItem(key);
      if(raw){
        var o=JSON.parse(raw);
        if(o && typeof o==="object"){
          for(var k in fallback){
            if(typeof o[k]===typeof fallback[k]) out[k]=o[k];
          }
        }
      }
    }catch(e){}
    return out;
  }
  function writeJson(key,val){
    try{localStorage.setItem(key,JSON.stringify(val));return {ok:true};}
    catch(error){return {ok:false,error:error};}
  }
  // 只在持久化成功后通知同页消费者。调用方可按 ok === false 显示保存失败。
  function saveAndNotify(key,value,type,detail){
    var saved=writeJson(key,value);
    if(!saved.ok) return saved;
    if(window.dispatchEvent) window.dispatchEvent(new CustomEvent(type,{detail:detail}));
    return {ok:true};
  }
  function plainObject(o){
    return !!o && typeof o==="object" && (Object.getPrototypeOf(o)===null || Object.getPrototypeOf(o)===Object.prototype);
  }
  function safeId(id){
    return typeof id==="string" && /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(id) && id!=="constructor" && id!=="prototype";
  }
  function nodeIdentity(key){
    if(typeof key!=="string") return null;
    var parts=key.split("::node-");
    if(parts.length!==2 || !safeId(parts[0]) || !safeId(parts[1]) || !/^[a-z0-9-]+$/.test(parts[1])) return null;
    return {key:key,courseId:parts[0],nodeId:parts[1]};
  }
  function validTime(t){return Number.isSafeInteger(t) && t>=0;}
  function onlyFields(obj,fields){
    return plainObject(obj) && Object.keys(obj).every(function(key){return fields.includes(key);});
  }
  function writeOverlays(map,courseIds){
    return saveAndNotify(KEYS.overlay,map,"learn:overlay",{courseIds:courseIds});
  }
  // 节点只存显式进度。块使用图谱中的稳定 block.id，不写入原学案下标。
  function normalizeNode(key,rec){
    var out=nodeIdentity(key);
    if(!out || !plainObject(rec) || rec.key!==key || rec.courseId!==out.courseId || rec.nodeId!==out.nodeId) return null;
    if(!["unvisited","learning","mastered"].includes(rec.status)) return null;
    if(!validTime(rec.visitedAt) || !validTime(rec.updatedAt)) return null;
    if(!Array.isArray(rec.completedBlocks)) return null;
    var blocks=Array.from(new Set(rec.completedBlocks));
    if(!blocks.every(safeId)) return null;
    out.status=rec.status;
    out.completedBlocks=blocks.sort();
    out.visitedAt=rec.visitedAt;
    out.updatedAt=rec.updatedAt;
    if(rec.deletedAt!==undefined){
      if(!validTime(rec.deletedAt)) return null;
      out.deletedAt=rec.deletedAt;
    }
    return out;
  }
  function readNodeMap(forUpdate){
    var map=Object.create(null);
    try{
      var raw=localStorage.getItem(KEYS.nodes);
      if(raw==null) return map;
      var data=JSON.parse(raw);
      if(!plainObject(data)) throw new TypeError("Invalid node map");
      Object.keys(data).forEach(function(key){
        var rec=normalizeNode(key,data[key]);
        if(rec) map[key]=rec;
      });
    }catch(error){
      // 读取失败时允许空白展示，禁止把空快照写回覆盖原数据。
      if(forUpdate) throw error;
    }
    return map;
  }
  function writeNodeMap(map,keys){
    return saveAndNotify(KEYS.nodes,map,"learn:nodes",{keys:keys});
  }
  function hasProgress(rec){
    return rec.deletedAt!==undefined || rec.status==="mastered" || rec.completedBlocks.length>0;
  }
  // 旧版自动访问也会刷新 updatedAt。无实质进度的访问不能压过点亮或删除操作。
  function mergeNode(local,backup){
    if(!local) return {record:backup};
    var take=hasProgress(local)===hasProgress(backup) ? backup.updatedAt>local.updatedAt : hasProgress(backup);
    var record=Object.assign({},take?backup:local,{visitedAt:Math.max(local.visitedAt,backup.visitedAt)});
    var differs=local.status!==backup.status || local.deletedAt!==backup.deletedAt ||
      JSON.stringify(local.completedBlocks)!==JSON.stringify(backup.completedBlocks);
    return {record:record,conflict:!take && differs && hasProgress(local)};
  }
  function readLedger(){
    try{
      var raw=localStorage.getItem(KEYS.ledger);
      var map=raw===null?{}:JSON.parse(raw);
      if(!plainObject(map)) throw new TypeError("Invalid ledger");
      return {ok:true,map:map};
    }catch(error){return {ok:false,error:error,map:{}};}
  }
  function writeLedgerMap(map){
    var result=writeJson(KEYS.ledger,map);
    if(result.ok && typeof document!=="undefined") document.dispatchEvent(new CustomEvent("learn:ledger"));
    return result;
  }
  function commitProgress(writes){
    var previous=[];
    try{
      for(var [name,value] of writes){
        var raw=localStorage.getItem(name);
        localStorage.setItem(name,JSON.stringify(value));
        previous.push([name,raw]);
      }
    }catch(error){
      for(var [name,raw] of previous.reverse()){
        if(raw===null) localStorage.removeItem(name);
        else localStorage.setItem(name,raw);
      }
      throw error;
    }
  }
  // 重学仅重置节点与练习。稳定 nodeId 和学案地址不同，必须由图谱提供精确映射。
  var progressNodes=new Map();
  function resetProgress(courseId,key){
    if(!safeId(courseId)) return {ok:false};
    try{
      var nodes=readNodeMap(true), snapshot=readLedger();
      if(!snapshot.ok) return snapshot;
      var ledger=snapshot.map, lesson=progressNodes.get(key);
      var lessonId=lesson?.id, nodeId=nodeIdentity(key)?.nodeId;
      var evidence=new Set(lesson?.evidence?.ledgerKeys);
      var keys=key?[key]:Array.from(new Set([...Object.keys(nodes),...progressNodes.keys()]))
        .filter(k=>nodeIdentity(k)?.courseId===courseId);
      var now=Date.now();
      for(var k of keys){
        var time=Math.max(now,(nodes[k]?.updatedAt||0)+1);
        if(!validTime(time)) throw new RangeError("Node timestamp overflow");
        nodes[k]=Object.assign(nodeIdentity(k),{status:"unvisited",completedBlocks:[],visitedAt:0,updatedAt:time,deletedAt:time});
      }
      var matches=id=>key?id===lessonId && !!lessonId:id.startsWith(courseId+"/");
      var changed=false;
      for(var [k,record] of Object.entries(ledger)){
        if(!record || (record.courseId && record.courseId!==courseId)) continue;
        var address=k.split("::")[0];
        var inScope=key
          ? evidence.has(k) || matches(address) || matches(record.lessonId) || (record.courseId===courseId && record.nodeId===nodeId)
          : record.courseId===courseId || matches(address);
        if(!inScope) continue;
        var time=Math.max(now,Number(record.updatedAt||0)+1);
        if(!validTime(time)) throw new RangeError("Ledger timestamp overflow");
        ledger[k]={key:k,courseId:courseId,state:"none",updatedAt:time,deletedAt:time};
        changed=true;
      }
      // 旧版盖章在打开学案时会自动补录。同步清空相同学案，避免旧状态再次入账。
      var drillsKey="learn.drills.v1", drills=JSON.parse(localStorage.getItem(drillsKey)||"{}");
      if(!plainObject(drills)) throw new TypeError("Invalid drills");
      var addresses=Object.keys(drills).filter(matches);
      for(var id of addresses) drills[id]={};
      var writes=[];
      if(addresses.length) writes.push([drillsKey,drills]);
      if(changed) writes.push([KEYS.ledger,ledger]);
      if(keys.length) writes.push([KEYS.nodes,nodes]);
      commitProgress(writes);
      // localStorage 自动向其他标签页发送 storage，同页沿用现有事件。
      if(keys.length && window.dispatchEvent) window.dispatchEvent(new CustomEvent("learn:nodes",{detail:{keys:keys}}));
      if(changed && typeof document!=="undefined") document.dispatchEvent(new CustomEvent("learn:ledger"));
      return {ok:true};
    }catch(error){return {ok:false,error:error};}
  }
  function normTag(tag){
    if(tag==="triage"||tag==="concept") return "gap";
    if(tag==="boundary") return "logic";
    if(tag==="gap"||tag==="logic"||tag==="slip") return tag;
    return "";
  }
  function readExamDates(){
    try{
      var raw=localStorage.getItem(KEYS.examDates);
      if(raw){var o=JSON.parse(raw);if(o&&typeof o==="object"&&!Array.isArray(o)) return o;}
    }catch(e){}
    return {};
  }
  // c7e3482 的顺序号只在原学案内有意义，绝不能按新版词表位置解释。
  var legacyBioKeys=${JSON.stringify(BIOL110_LEGACY_MEMORY)};
  function memoryKey(key){
    var m=/^biol110\\/(w\\d+\\/\\d+\\.\\d+)::mem-([1-9]\\d*)$/.exec(key);
    var suffix=m && legacyBioKeys[m[1]] && legacyBioKeys[m[1]][Number(m[2])-1];
    return suffix ? "biol110/"+m[1]+"::"+suffix : key;
  }
  function newerMemory(candidate,current){
    return !current || Number(candidate.updatedAt||0)>Number(current.updatedAt||0);
  }
  // 先处理同一份快照内部的冲突。相同时间优先稳定键，保留整条记录，不重新调度。
  function migrateMemory(map){
    var changed=false;
    Object.keys(map).forEach(function(oldKey){
      var key=memoryKey(oldKey);
      if(key===oldKey) return;
      var rec=map[oldKey];
      if(!rec || typeof rec!=="object" || Array.isArray(rec)) return;
      if(newerMemory(rec,map[key])) map[key]=Object.assign({},rec,{key:key});
      delete map[oldKey];
      changed=true;
    });
    return changed;
  }
  function readMemoryMap(initOnly){
    try{
      var raw=localStorage.getItem(KEYS.memory);
      if(!raw) return {};
      var hasOldKeys=/biol110\\/w\\d+\\/\\d+\\.\\d+::mem-/.test(raw);
      if(initOnly && !hasOldKeys) return {};
      var o=JSON.parse(raw);
      if(o && typeof o==="object" && !Array.isArray(o)){
        if(hasOldKeys && migrateMemory(o)) writeJson(KEYS.memory,o);
        return o;
      }
    }catch(e){}
    return {};
  }
  readMemoryMap(true);
  function writeMemoryMap(map){
    var saved=writeJson(KEYS.memory,map);
    if(saved.ok && typeof document!=="undefined") document.dispatchEvent(new CustomEvent("learn:memory"));
    return saved;
  }
  /* 自适应重测间隔：未设考试日走常规稳步节奏；设定目标考试日后自动把薄弱项压缩进考前窗口 */
  function schedulePractice(prev, state, courseId, now){
    var missCount=Number(prev&&prev.missCount||0);
    var cleanStreak=Number(prev&&prev.cleanStreak||0);
    var reps=Number(prev&&prev.reps||0);
    var intervalDays=0;
    if(state==="pit"){
      missCount=missCount+1;
      cleanStreak=0;
      reps=0;
      intervalDays=0;
    }else if(state==="fuzzy"){
      missCount=Math.max(1,missCount);
      cleanStreak=0;
      reps=Math.max(1,reps);
      intervalDays=1;
    }else if(state==="ok"){
      cleanStreak=cleanStreak+1;
      reps=reps+1;
      var steps=[0,2,5,12,25];
      intervalDays=reps<steps.length?steps[reps]:25;
      /* 惯犯题（曾踩坑 >=2 次）第一次独立做通不直接拉长，需二次验证才真正消红 */
      if(missCount>=2 && cleanStreak<2) intervalDays=Math.min(intervalDays,2);
    }
    var dates=readExamDates();
    var targetIso=courseId&&dates[courseId];
    if(targetIso && intervalDays>0){
      var targetMs=Date.parse(targetIso+"T09:00:00");
      if(targetMs>now){
        var daysLeft=Math.max(1,Math.floor((targetMs-now)/DAY_MS));
        var cap=state==="ok"?Math.max(1,Math.floor(daysLeft*0.45)):Math.max(1,Math.floor(daysLeft*0.25));
        if(intervalDays>cap) intervalDays=cap;
      }
    }
    return {
      missCount:missCount,
      cleanStreak:cleanStreak,
      reps:reps,
      intervalDays:intervalDays,
      dueAt:state==="pit"?now:(now+intervalDays*DAY_MS)
    };
  }
  /* 独立记忆轨（术语 / 定理前提 FSRS 轻量调度） */
  function scheduleMemory(prev, grade, now){
    var reps=Number(prev&&prev.reps||0);
    var ease=Number(prev&&prev.ease||2.4);
    var intervalDays=0;
    if(grade==="again"){
      reps=0;ease=Math.max(1.4,ease-0.25);intervalDays=0;
    }else if(grade==="hard"){
      reps=Math.max(1,reps);ease=Math.max(1.6,ease-0.12);intervalDays=1;
    }else{
      reps=reps+1;ease=Math.min(2.8,ease+0.08);
      var steps=[0,1,3,7,15,32];
      intervalDays=reps<steps.length?steps[reps]:Math.round(Number(prev&&prev.intervalDays||15)*ease);
    }
    return {reps:reps,ease:Number(ease.toFixed(2)),intervalDays:intervalDays,dueAt:grade==="again"?now:(now+intervalDays*DAY_MS)};
  }
  window.LearnStore={
    ...(${createLessonNotes.toString()})(${JSON.stringify(MATH105_NOTE_INDEX)},()=>localStorage,KEYS.notes,msg=>window.__labToast?.(msg)),
    KEYS:KEYS,
    DEFAULTS:DEFAULTS,
    getStyle:function(){
      try{
        var s=localStorage.getItem(KEYS.style);
        return s==="brutalist"?"brutalist":"editorial";
      }catch(e){return DEFAULTS.style;}
    },
    setStyle:function(id){
      var v=id==="brutalist"?"brutalist":"editorial";
      try{localStorage.setItem(KEYS.style,v);}catch(e){}
      return v;
    },
    getReading:function(){return readJson(KEYS.reading,DEFAULTS.reading);},
    setReading:function(patch){
      var next=Object.assign(this.getReading(),patch||{});
      writeJson(KEYS.reading,next);
      return next;
    },
    ...(${createPluginStore.toString()})(window,()=>localStorage,KEYS,DEFAULTS.plugins,plainObject),
    ...(${createOverlayStore.toString()})(window,()=>localStorage,KEYS.overlay,writeOverlays,plainObject,onlyFields,safeId),
    registerProgressNodes:function(nodes){
      for(var node of nodes){
        var id=nodeIdentity(node.storageKey);
        if(id && node.id.startsWith(id.courseId+"/")) progressNodes.set(node.storageKey,node);
      }
    },
    resetLessonProgress:function(courseId,nodeId,storageKey){
      var id=nodeIdentity(storageKey);
      if(!id || id.courseId!==courseId || id.nodeId!==nodeId) return {ok:false};
      return resetProgress(courseId,storageKey);
    },
    resetCourseProgress:function(courseId){return resetProgress(courseId);},
    getNodeMap:function(){return readNodeMap();},
    getNode:function(key){return nodeIdentity(key)?readNodeMap()[key]||null:null;},
    upsertNode:function(key,patch){
      var id=nodeIdentity(key);
      if(!id || !plainObject(patch)) return null;
      var map;
      try{map=readNodeMap(true);}catch(error){return {ok:false,error:error};}
      var prev=map[key]||Object.assign(id,{status:"unvisited",completedBlocks:[],visitedAt:0,updatedAt:0});
      var explicit=Object.hasOwn(patch,"status") || Object.hasOwn(patch,"completedBlocks") || Object.hasOwn(patch,"deletedAt");
      var next=Object.assign({},prev);
      if(prev.deletedAt!==undefined && explicit && !Object.hasOwn(patch,"deletedAt")){
        delete next.deletedAt;
        next.completedBlocks=[];
        next.status="learning";
      }
      ["status","completedBlocks","visitedAt","deletedAt"].forEach(function(field){
        if(Object.prototype.hasOwnProperty.call(patch,field)) next[field]=patch[field];
      });
      next=normalizeNode(key,next);
      if(!next) return null;
      next.visitedAt=Math.max(prev.visitedAt,next.visitedAt);
      if(JSON.stringify(prev)===JSON.stringify(next)) return map[key]||null;
      if(explicit) next.updatedAt=Math.max(Date.now(),prev.updatedAt+1);
      if(!validTime(next.updatedAt)) return {ok:false,error:new RangeError("Node timestamp overflow")};
      map[key]=next;
      var result=writeNodeMap(map,[key]);
      return result.ok?next:result;
    },
    importNodes:function(incoming){
      function failed(error){return {ok:false,error:error,changed:0,skipped:0,conflicts:0};}
      if(!plainObject(incoming)) return failed(new TypeError("Invalid node map"));
      var map;
      try{map=readNodeMap(true);}catch(error){return failed(error);}
      var changed=[], skipped=0, conflicts=0;
      Object.keys(incoming).forEach(function(key){
        var rec=normalizeNode(key,incoming[key]);
        if(!rec){skipped++;return;}
        var merged=mergeNode(map[key],rec);
        if(merged.conflict) conflicts++;
        if(JSON.stringify(map[key])!==JSON.stringify(merged.record)){
          map[key]=merged.record;
          changed.push(key);
        }else if(!merged.conflict) skipped++;
      });
      var result=changed.length?writeNodeMap(map,changed):{ok:true};
      return {ok:result.ok,error:result.error,changed:result.ok?changed.length:0,skipped:skipped,conflicts:conflicts};
    },
    getCopyCfg:function(){return readJson(KEYS.copyCfg,DEFAULTS.copyCfg);},
    setCopyCfg:function(c){
      var next=Object.assign({},DEFAULTS.copyCfg,c||{});
      writeJson(KEYS.copyCfg,next);
      return next;
    },
    getAiModel:function(){
      try{return localStorage.getItem(KEYS.aiModel)||DEFAULTS.aiModel;}catch(e){return DEFAULTS.aiModel;}
    },
    setAiModel:function(m){
      try{localStorage.setItem(KEYS.aiModel,String(m||DEFAULTS.aiModel));}catch(e){}
    },
    getAiByok:function(){return readJson(KEYS.aiByok,DEFAULTS.aiByok);},
    setAiByok:function(patch){
      var next=Object.assign(this.getAiByok(),patch||{});
      writeJson(KEYS.aiByok,next);
      return next;
    },
    getAiByokSafe:function(){
      var b=this.getAiByok();
      return {enabled:!!b.enabled,provider:b.provider,baseUrl:b.baseUrl,model:b.model,hasKey:!!(b.apiKey&&b.apiKey.trim())};
    },
    getExamDates:function(){return readExamDates();},
    setExamDate:function(courseId, isoDate){
      if(!courseId) return;
      var d=readExamDates();
      if(isoDate) d[courseId]=String(isoDate).slice(0,10);
      else delete d[courseId];
      var saved=writeJson(KEYS.examDates,d);
      if(saved.ok && typeof document!=="undefined") document.dispatchEvent(new CustomEvent("learn:ledger"));
      return saved;
    },
    getLedger:function(){
      return Object.fromEntries(Object.entries(readLedger().map).filter(([,rec])=>rec?.deletedAt==null));
    },
    getLedgerResult:readLedger,
    upsertLedger:function(entry){
      if(!entry || !entry.key) return null;
      var snapshot=readLedger();
      if(!snapshot.ok) return snapshot;
      var map=snapshot.map;
      var old=map[entry.key];
      var prev=old?.deletedAt==null?old:null;
      var now=Math.max(Date.now(),Number(old?.deletedAt||0)+1);
      if(!validTime(now)) return {ok:false,error:new RangeError("Ledger timestamp overflow")};
      var courseId=entry.courseId||(prev&&prev.courseId)||"";
      var state=entry.state||(prev&&prev.state)||"none";
      var keepSchedule=entry.keepSchedule===true && prev && prev.state===state;
      var sched=keepSchedule
        ? {
            missCount:Number(prev.missCount||0),
            cleanStreak:Number(prev.cleanStreak||0),
            reps:Number(prev.reps||0),
            intervalDays:Number(prev.intervalDays||0),
            dueAt:Number(prev.dueAt||now)
          }
        : schedulePractice(prev,state,courseId,now);
      var rawTag=entry.errorTag!==undefined?entry.errorTag:((state==="ok"&&sched.cleanStreak>=2)?"":((prev&&prev.errorTag)||""));
      var merged=Object.assign({},prev||{},{
        key:entry.key,
        courseId:courseId,
        courseTitle:entry.courseTitle||(prev&&prev.courseTitle)||"",
        lessonId:entry.lessonId||(prev&&prev.lessonId)||"",
        drillId:entry.drillId||(prev&&prev.drillId)||"",
        secId:entry.secId||(prev&&prev.secId)||"",
        secTitle:entry.secTitle||(prev&&prev.secTitle)||"",
        skillId:entry.skillId||(prev&&prev.skillId)||(courseId+"/"+(entry.secId||(prev&&prev.secId)||"general")),
        skillTitle:entry.skillTitle||(prev&&prev.skillTitle)||((entry.secTitle||(prev&&prev.secTitle))?"§"+(entry.secTitle||(prev&&prev.secTitle)):"综合考点"),
        href:entry.href||(prev&&prev.href)||"",
        kind:entry.kind||(prev&&prev.kind)||"drill",
        qPlain:entry.qPlain||(prev&&prev.qPlain)||"",
        state:state,
        errorTag:normTag(rawTag),
        takeaway:entry.takeaway!==undefined?String(entry.takeaway).slice(0,200):((prev&&prev.takeaway)||""),
        missCount:sched.missCount,
        cleanStreak:sched.cleanStreak,
        reps:sched.reps,
        intervalDays:sched.intervalDays,
        dueAt:sched.dueAt,
        updatedAt:now
      });
      map[entry.key]=merged;
      var saved=writeLedgerMap(map);
      return saved.ok?Object.assign({},merged,{ok:true}):saved;
    },
    removeLedger:function(key){
      if(!key) return;
      var snapshot=readLedger();
      if(!snapshot.ok) return snapshot;
      var map=snapshot.map;
      if(map[key] && map[key].deletedAt==null){
        delete map[key];
        return writeLedgerMap(map);
      }
      return {ok:true};
    },
    importLedger:function(incoming){
      if(!plainObject(incoming)) return {ok:false,error:new TypeError("Invalid ledger backup")};
      var snapshot=readLedger();
      if(!snapshot.ok) return snapshot;
      var cur=snapshot.map, cleared=[];
      Object.keys(incoming).forEach(function(k){
        var inc=incoming[k];
        if(!inc || inc.key!==k || k==="__proto__") return;
        var delta=Number(inc.updatedAt||0)-Number(cur[k]?.updatedAt||0);
        if(!cur[k] || delta>0 || (delta===0 && cur[k].deletedAt==null)){
          cur[k]=Object.assign({},inc,{errorTag:normTag(inc.errorTag)});
          if(inc.deletedAt!=null) cleared.push(k);
        }
      });
      if(!cleared.length) return writeLedgerMap(cur);
      // 从另一台设备恢复墓碑时，也要阻止本机旧盖章自动补录。
      try{
        var drillsKey="learn.drills.v1", raw=localStorage.getItem(drillsKey);
        var drills=raw && JSON.parse(raw), changed=false;
        for(var key of cleared){
          var [lessonId,drillId]=key.split("::");
          if(drills && Object.hasOwn(drills,lessonId) && plainObject(drills[lessonId]) && Object.hasOwn(drills[lessonId],drillId)){
            drills[lessonId][drillId]="none";
            changed=true;
          }
        }
        if(!changed) return writeLedgerMap(cur);
        commitProgress([[drillsKey,drills],[KEYS.ledger,cur]]);
        if(typeof document!=="undefined") document.dispatchEvent(new CustomEvent("learn:ledger"));
        return {ok:true};
      }catch(error){return {ok:false,error:error};}
    },
    getLedgerStats:function(courseId){
      var map=readLedger().map;
      var now=Date.now();
      var out={total:0,dueNow:0,pit:0,fuzzy:0,ok:0,repeatSkills:0,byTag:{gap:0,logic:0,slip:0}};
      var skillMiss={};
      Object.keys(map).forEach(function(k){
        var it=map[k];
        if(!it || it.deletedAt!=null || !it.state || it.state==="none") return;
        if(courseId && it.courseId!==courseId) return;
        out.total++;
        if(it.state==="pit") out.pit++;
        else if(it.state==="fuzzy") out.fuzzy++;
        else if(it.state==="ok") out.ok++;
        var isNeedRetest=(it.state==="pit" || it.state==="fuzzy" || (it.dueAt && it.dueAt<=now) || (Number(it.missCount||0)>=2 && Number(it.cleanStreak||0)<2));
        if(isNeedRetest) out.dueNow++;
        var nt=normTag(it.errorTag);
        if(nt && out.byTag[nt]!==undefined && it.state!=="ok") out.byTag[nt]++;
        if(it.state!=="ok"){
          var sk=it.skillId||it.secId||"general";
          skillMiss[sk]=(skillMiss[sk]||0)+Math.max(1,Number(it.missCount||1));
        }
      });
      Object.keys(skillMiss).forEach(function(sk){if(skillMiss[sk]>=2) out.repeatSkills++;});
      return out;
    },
    reviewDate:function(){return new Date().toLocaleDateString("sv-SE");},
    getReviewPrefs:function(){
      var p=readJson(KEYS.reviewPrefs,{dailyNewLimit:15,introducedByDate:{}});
      if(![0,10,15,25].includes(p.dailyNewLimit)) p.dailyNewLimit=15;
      var date=this.reviewDate(), list=p.introducedByDate?.[date];
      p.introducedByDate=Array.isArray(list)?{[date]:[...new Set(list.filter(k=>typeof k==="string"))]}:{};
      return p;
    },
    setReviewPrefs:function(p){
      if(!plainObject(p) || ![0,10,15,25].includes(p.dailyNewLimit) || !plainObject(p.introducedByDate)) return {ok:false};
      var date=this.reviewDate(), keys=p.introducedByDate[date]||[];
      if(!Array.isArray(keys) || !keys.every(k=>typeof k==="string")) return {ok:false};
      // 恢复备份也不能退回当日已用额度。跨日只保留当前本地日期。
      var seen=new Set([...(this.getReviewPrefs().introducedByDate[date]||[]),...keys]);
      return writeJson(KEYS.reviewPrefs,{dailyNewLimit:p.dailyNewLimit,introducedByDate:{[date]:[...seen]}});
    },
    getMemoryMap:function(){return readMemoryMap();},
    previewMemoryInterval:function(prev,grade){return scheduleMemory(prev,grade,0).intervalDays;},
    gradeMemory:function(entry, grade){
      if(!entry || !entry.key) return null;
      var key=memoryKey(entry.key);
      var map=readMemoryMap();
      var prev=map[key]||null;
      var now=Date.now();
      var sched=scheduleMemory(prev,grade,now);
      map[key]=Object.assign({},prev||{},{
        key:key,
        courseId:entry.courseId||(prev&&prev.courseId)||"",
        grade:grade,
        reps:sched.reps,
        ease:sched.ease,
        intervalDays:sched.intervalDays,
        dueAt:sched.dueAt,
        updatedAt:now
      });
      return writeMemoryMap(map).ok ? map[key] : null;
    },
    importMemory:function(incoming){
      if(!incoming || typeof incoming!=="object" || Array.isArray(incoming)) return;
      var restored=Object.assign(Object.create(null),incoming);
      migrateMemory(restored);
      var cur=readMemoryMap();
      var changed=false;
      Object.keys(restored).forEach(function(k){
        var inc=restored[k];
        if(!inc || inc.key!==k || k==="__proto__") return;
        if(newerMemory(inc,cur[k])){
          cur[k]=inc;
          changed=true;
        }
      });
      return changed?writeMemoryMap(cur):{ok:true};
    }
  };
})();
`.replace(/\r\n?/g, "\n");
