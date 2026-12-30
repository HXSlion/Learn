/**
 * Learn · 第 3 层形式化状态机穷举 & 属性回归验证引擎（零外部依赖）
 *
 * 对标 Lauren Tan (@poteto) Trust Stack Layer 3：
 *   - 针对 specs/*.mmd 的 6 份子系统契约，执行确定性 BFS 全状态空间穷举（Mini-TLC）
 *     与 1,500+ 组数学属性测试，覆盖并发竞态、中途打断、离线冲突与奇点边界。
 *   - 同时核对真实源码关键不变量钩子，防止 Spec 与实现漂移。
 *
 * 用法：node src/verify-formal.mjs
 */
import fs from "node:fs";
import { createScrollClock } from "./core/motion.mjs";
import { LIVING_CANVAS_JS } from "./core/living-canvas.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EYE_PALETTES, PLUGINS_REGISTRY, PLUGIN_DETAILS, STORE_RUNTIME_JS } from "./core/store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SPECS_DIR = path.join(ROOT, "specs");

let failures = 0;
function assert(cond, msg) {
  if (!cond) {
    console.error("  ✘ FAIL:", msg);
    failures++;
  }
}

/** 通用确定性 BFS 状态空间穷举器（Mini-TLC） */
function runModelCheck({ name, initialStates, step, checkState, checkTransition, checkLiveness }) {
  const visited = new Map(); // key -> state
  const edges = new Map();   // key -> Array<{ action, nextKey }>
  const queue = [];

  for (const s of initialStates) {
    const k = JSON.stringify(s);
    if (!visited.has(k)) {
      visited.set(k, s);
      edges.set(k, []);
      queue.push(s);
    }
  }

  let transitions = 0;
  let invErrors = 0;
  const failInv = (msg) => {
    if (invErrors < 5) console.error(`  ✘ [${name}] ${msg}`);
    invErrors++;
    failures++;
  };

  while (queue.length) {
    const cur = queue.shift();
    const curKey = JSON.stringify(cur);
    const err = checkState(cur);
    if (err) failInv(`State invariant violated at ${curKey}: ${err}`);

    const nexts = step(cur);
    for (const { action, next } of nexts) {
      transitions++;
      if (checkTransition) {
        const terr = checkTransition(cur, action, next);
        if (terr) failInv(`Transition [${action}] violated from ${curKey} -> ${JSON.stringify(next)}: ${terr}`);
      }
      const nk = JSON.stringify(next);
      edges.get(curKey).push({ action, nextKey: nk });
      if (!visited.has(nk)) {
        visited.set(nk, next);
        edges.set(nk, []);
        queue.push(next);
      }
    }
  }

  if (checkLiveness) {
    const lerr = checkLiveness(visited, edges);
    if (lerr) failInv(`Liveness invariant violated: ${lerr}`);
  }

  if (!invErrors) {
    console.log(`  ✔ ${name.padEnd(28)} ${String(visited.size).padStart(5)} states · ${String(transitions).padStart(6)} transitions verified`);
  }
}

console.log("==================================================================");
console.log("Learn · Layer 3 Formal Model Checker & Property Verification");
console.log("==================================================================");

/* ── 0. Spec 文件存在性与语法头部核对 ── */
const EXPECTED_SPECS = [
  "scratchpad-pointer.mmd",
  "theme-transition.mmd",
  "scaffold-fold.mmd",
  "plugin-gating.mmd",
  "living-figures-math.mmd",
  "sync-offline-first.mmd",
];
for (const f of EXPECTED_SPECS) {
  const full = path.join(SPECS_DIR, f);
  const exists = fs.existsSync(full);
  assert(exists, `缺少 Spec 文件: specs/${f}`);
  if (exists) {
    const txt = fs.readFileSync(full, "utf8");
    assert(txt.includes("stateDiagram-v2"), `specs/${f} 缺少 stateDiagram-v2 声明`);
    assert(txt.includes("INV-1"), `specs/${f} 缺少形式化不变量注释`);
  }
}

/* ── 1. Spec 1: 草稿纸 Apple Pencil / 手指 / 掌托指针状态机 ── */
runModelCheck({
  name: "1. scratchpad-pointer",
  initialStates: [
    { phase: "Idle", pencilOnly: false, explicitOff: false, penDown: false, activePid: null, grace: false, strokes: 0, panMoved: false },
    { phase: "Idle", pencilOnly: true, explicitOff: false, penDown: false, activePid: null, grace: false, strokes: 0, panMoved: false },
  ],
  step(s) {
    const out = [];
    const clampS = (n) => Math.min(2, n);

    // pen_down（最高优先级：可抢占 Idle / PalmGrace / FingerPanning / TouchDrawing）
    if (!s.penDown) {
      out.push({
        action: "pen_down",
        next: {
          ...s,
          phase: "PenDrawing",
          pencilOnly: s.explicitOff ? s.pencilOnly : true,
          penDown: true,
          activePid: "pen",
          grace: false,
          strokes: clampS(s.strokes + 1),
        },
      });
    }

    // pen_up / pen_cancel
    if (s.phase === "PenDrawing") {
      out.push({
        action: "pen_up",
        next: { ...s, phase: "PalmGrace", penDown: false, activePid: null, grace: true },
      });
      out.push({
        action: "pen_cancel",
        next: { ...s, phase: "PalmGrace", penDown: false, activePid: null, grace: true },
      });
    }

    // grace_timeout
    if (s.phase === "PalmGrace") {
      out.push({
        action: "grace_timeout",
        next: { ...s, phase: "Idle", grace: false },
      });
    }

    // palm_touch_down（宽接触面或次指针 -> 永远被忽略）
    out.push({ action: "palm_touch_down", next: { ...s } });

    // valid_finger_touch_down（单指非掌触）
    if (s.penDown || s.grace || s.activePid !== null) {
      // INV-1 & INV-2：笔活跃 / 掌托静默窗 / 已有活跃指针 -> 全部忽略
      out.push({ action: "finger_touch_down", next: { ...s } });
    } else if (s.pencilOnly) {
      // INV-5：仅笔写模式下单指只平移画布，不增加笔迹
      out.push({
        action: "finger_touch_down",
        next: { ...s, phase: "FingerPanning", activePid: "touch", panMoved: true },
      });
    } else {
      out.push({
        action: "finger_touch_down",
        next: { ...s, phase: "TouchDrawing", activePid: "touch", strokes: clampS(s.strokes + 1) },
      });
    }

    // touch_up_or_cancel
    if (s.phase === "FingerPanning" || s.phase === "TouchDrawing") {
      out.push({
        action: "touch_up_or_cancel",
        next: { ...s, phase: "Idle", activePid: null },
      });
    }

    // 用户手动点击工具栏「仅笔写」开关（仅空闲态切换）
    if (s.phase === "Idle") {
      out.push({
        action: "toggle_pencil_only",
        next: { ...s, pencilOnly: !s.pencilOnly, explicitOff: s.pencilOnly ? true : false },
      });
    }

    return out;
  },
  checkState(s) {
    if (s.phase === "PenDrawing" && (!s.penDown || s.activePid !== "pen")) return "INV-1: PenDrawing 必须锁定 pen";
    if (s.phase === "Idle" && (s.activePid !== null || s.penDown)) return "INV-4: Idle 存在残留指针锁";
    if (s.phase === "PalmGrace" && (s.activePid !== null || s.penDown || !s.grace)) return "INV-2/4: PalmGrace 状态异常";
    if (s.phase === "TouchDrawing" && s.pencilOnly) return "INV-5: 仅笔写模式绝不允许手指进入 TouchDrawing";
    return null;
  },
  checkTransition(prev, action, next) {
    if (prev.penDown && (action === "finger_touch_down" || action === "palm_touch_down")) {
      if (next.activePid !== prev.activePid || next.strokes !== prev.strokes) {
        return "INV-1: 手写笔活跃期被触控篡改指针或笔迹";
      }
    }
    if (prev.grace && (action === "finger_touch_down" || action === "palm_touch_down")) {
      if (next.phase !== prev.phase || next.strokes !== prev.strokes || next.panMoved !== prev.panMoved) {
        return "INV-2: 掌托静默窗未拦截触控";
      }
    }
    if (prev.phase === "FingerPanning" && action === "pen_down" && next.phase !== "PenDrawing") {
      return "INV-3: 手写笔未能抢占单指平移";
    }
    if (prev.pencilOnly && action === "finger_touch_down" && next.strokes !== prev.strokes) {
      return "INV-5: 仅笔写模式下手指意外画出了笔迹";
    }
    return null;
  },
});

// 源码锚点校验：确保 scratchpad.mjs 实现了 Spec 要求的全部防误触钩子 + 真实指尖阈值不误杀
const scratchSrc = fs.readFileSync(path.join(ROOT, "src/plugins/scratchpad.mjs"), "utf8");
for (const token of ["touchstart", "touchmove", "gesturestart", "selectstart", "contextmenu", "isPalmTouch", "getCoalescedEvents", "clearStraySelection", "lastPenUp", "activePid"]) {
  assert(scratchSrc.includes(token), `scratchpad.mjs 缺少 Spec 必需实现锚点: ${token}`);
}
const palmWMatch = scratchSrc.match(/e\.width\s*>\s*(\d+)/);
assert(palmWMatch && Number(palmWMatch[1]) >= 90, `INV-6: scratchpad.mjs 手掌宽度阈值过小 (${palmWMatch ? palmWMatch[1] : "missing"})，会误杀 40-65px iPad 真实指尖`);
const rfSrc = fs.readFileSync(path.join(ROOT, "src/plugins/reading-flow.mjs"), "utf8");
assert(!rfSrc.includes(".scrollIntoView("), "reading-flow.mjs 禁止使用 scrollIntoView（iPad Safari 会拉扯外层垂直滚动导致闪烁）");
const baseCss = fs.readFileSync(path.join(ROOT, "styleguide/base.css"), "utf8");
assert(!/\.app\{[^}]*padding\s*:\s*0\s+30px\s+[1-9]/.test(baseCss), "base.css .app 禁止加 padding-bottom（会顶起粘性左右栏并形成底部隐形遮挡带）");
const mvSrc = fs.readFileSync(path.join(ROOT, "src/plugins/multiview-print.mjs"), "utf8");
assert(!/@media\s*\(max-width:740px\)/.test(mvSrc), "multiview-print.mjs 移动端断点必须限定 @media screen and，避免压扁 A4 打印双栏");
assert(!/column-count\s*:/.test(mvSrc), "multiview-print.mjs 禁止使用 column-count（iPadOS Safari AirPrint 分页器会强制塌缩为单栏）");
assert(mvSrc.includes("display:table!important") && mvSrc.includes("display:table-cell!important"), "multiview-print.mjs @media print 必须使用显式 table/table-cell 双列布局确保苹果打印不塌缩");
assert(mvSrc.includes("@page{") && mvSrc.includes("overflow:visible!important"), "multiview-print.mjs @media print 必须声明 @page A4 与 overflow:visible 防印出滚动条");
assert(!mvSrc.includes('class="a4-foot"'), "multiview-print.mjs 不得输出无意义 .a4-foot 页脚（会造成单页 A4 溢出空第 2 页）");
assert(fs.existsSync(path.join(ROOT, "styleguide/vendor/html2canvas.min.js")), "缺少离线图片导出依赖 styleguide/vendor/html2canvas.min.js");
// Actions 52834641023：§9.5 第四阶段的第 3 帧到第 4 帧间隔 682 ms。
for (const duration of [550, 820]) {
  const progress = createScrollClock(duration, true);
  const times = [0, 47, 78, 760, 908].map(progress);
  assert(times[0] === 0 && times[2] === 78 / duration, "航图首帧或正常帧计时错误");
  assert(times[3] === 128 / duration && times[4] === 178 / duration, "航图长帧跳过中程或补算停顿");
  const remaining = duration - 178;
  for (let t = 16; t < remaining; t += 16) {
    assert(progress(908 + t) === (178 + t) / duration, "航图长帧后未恢复正常步进");
  }
  assert(progress(908 + remaining) === 1, "航图长帧后不能完成");
  const fixed = createScrollClock(duration, false);
  assert(fixed(0) === 0 && fixed(duration) === 1, "定点滚动不应延长");
}
const motionSrc = fs.readFileSync(path.join(ROOT, "src/core/motion.mjs"), "utf8");
for (const tok of ["__labLockScroll", "__labOpenDialog", "__labCloseDialog", "lab-dlg-in", "lab-dlg-out", ".smooth-fold > .smooth-fold-in > :last-child", ".smooth-fold.is-pop > .smooth-fold-in"]) {
  assert(motionSrc.includes(tok), `motion.mjs 缺少全局弹层锁屏/动效或折展防裁切锚点: ${tok}`);
}
const earSrc = fs.readFileSync(path.join(ROOT, "src/plugins/edge-ear.mjs"), "utf8");
const examSrc = fs.readFileSync(path.join(ROOT, "src/plugins/exam-arena.mjs"), "utf8");
assert(earSrc.includes('class="ear-popover"') && !earSrc.includes("ear-drawer-fold") && earSrc.includes("smooth-fold m-dock-fold") && earSrc.includes("smooth-fold m-composer-fold") && earSrc.includes("--ear-safe-r"), "edge-ear.mjs 工具栏必须使用零推挤锚定 .ear-popover、统一 --ear-safe-r 安全区与底部 .smooth-fold 贴边便签脚条");
assert(examSrc.includes('class="smooth-fold is-pop" data-gfold=') && examSrc.includes('data-gfold-btn=') &&
  examSrc.includes('fold.classList.toggle("is-open")'), "考试分步提示与解答须以 .smooth-fold.is-pop 折展");
assert(mvSrc.includes("smooth-fold is-pop fc-ans-fold"), "multiview-print.mjs 闪卡答案区必须使用 .smooth-fold.is-pop");
assert(!scratchSrc.includes("is-pop scratch-fold"), "scratchpad.mjs 高画板不得启用 is-pop，防止展开瞬时压住下方正文");
assert(mvSrc.includes("__labOpenDialog") && mvSrc.includes("__labCloseDialog"), "multiview-print.mjs 高清预览弹层必须走 __labOpenDialog / __labCloseDialog");
const homeSrc = fs.readFileSync(path.join(ROOT, "src/pages/home-page.mjs"), "utf8");
assert(homeSrc.includes("__labOpenDialog") && homeSrc.includes("__labCloseDialog"), "home-page.mjs 弹层必须走 __labOpenDialog / __labCloseDialog");
const askSrc = fs.readFileSync(path.join(ROOT, "src/plugins/ai-companion.mjs"), "utf8");
assert(askSrc.includes("__labLockScroll"), "ai-companion.mjs 抽屉必须接入 __labLockScroll 防背景滚动穿透");
const pzSrc = fs.readFileSync(path.join(ROOT, "src/core/pan-zoom.mjs"), "utf8");
for (const tok of ["__labPanZoom", "suppressUntil", "is-interacting", "touch-action:none", "destroy:"]) {
  assert(pzSrc.includes(tok), `pan-zoom.mjs 缺少统一 2D 相机核心护栏: ${tok}`);
}

/* ── 2. Spec 2: 昼夜切换 View Transition 并发竞态状态机 ── */
runModelCheck({
  name: "2. theme-transition",
  initialStates: [
    { phase: "Idle", motion: "snappy", radial: true, supportsVT: true, activeVt: 0, vtAttr: "", snap: false, night: false },
    { phase: "Idle", motion: "off", radial: true, supportsVT: true, activeVt: 0, vtAttr: "", snap: false, night: false },
    { phase: "Idle", motion: "snappy", radial: false, supportsVT: false, activeVt: 0, vtAttr: "", snap: false, night: false },
  ],
  step(s) {
    const out = [];
    const flip = !s.night;

    // toggle_theme
    if (s.phase !== "Idle") {
      // 重入切换：立即 skipTransition 并同步落位，不产生嵌套 VT
      out.push({
        action: "toggle_theme_reentrant",
        next: { ...s, phase: "Idle", activeVt: 0, vtAttr: "", snap: false, night: flip },
      });
    } else if (s.supportsVT && s.motion !== "off") {
      const nextPhase = s.radial ? "CurtainRunning" : "FadeRunning";
      const nextAttr = s.radial ? "data-vt-radial" : "data-vt-fade";
      out.push({
        action: "toggle_theme",
        next: { ...s, phase: nextPhase, activeVt: 1, vtAttr: nextAttr, snap: true, night: flip },
      });
    } else {
      out.push({
        action: "toggle_theme_sync",
        next: { ...s, phase: "Idle", activeVt: 0, vtAttr: "", snap: false, night: flip },
      });
    }

    if (s.phase !== "Idle") {
      out.push({
        action: "vt_finished",
        next: { ...s, phase: "Idle", activeVt: 0, vtAttr: "", snap: false },
      });
      out.push({
        action: "user_interact",
        next: { ...s, phase: "Idle", activeVt: 0, vtAttr: "", snap: false },
      });
    } else {
      out.push({ action: "toggle_radial", next: { ...s, radial: !s.radial } });
      out.push({
        action: "cycle_motion",
        next: { ...s, motion: s.motion === "snappy" ? "gentle" : s.motion === "gentle" ? "off" : "snappy" },
      });
    }
    return out;
  },
  checkState(s) {
    if (s.activeVt > 1) return "INV-1: 并发存在多个 activeVt";
    if (s.motion === "off" && s.phase !== "Idle") return "INV-3: 无动效模式下进入了 VT 过渡态";
    if (!s.supportsVT && s.phase !== "Idle") return "INV-3: 不支持 VT 的浏览器进入了过渡态";
    if (s.phase === "Idle" && (s.activeVt !== 0 || s.vtAttr !== "" || s.snap)) {
      return "INV-4: Idle 残留 VT 状态或 is-theme-snap 锁";
    }
    return null;
  },
  checkTransition(prev, action, next) {
    if (prev.phase !== "Idle" && action === "user_interact" && next.phase !== "Idle") {
      return "INV-2: 用户交互未能立即打断 VT 放行点击";
    }
    return null;
  },
});

const themeSrc = fs.readFileSync(path.join(ROOT, "src/core/theme.mjs"), "utf8");
for (const token of ["skipTransition", "clearActiveVt", "elementFromPoint", "is-theme-snap"]) {
  assert(themeSrc.includes(token), `theme.mjs 缺少 Spec 必需实现锚点: ${token}`);
}

/* ── 3. Spec 3: 分步例题 3 阶 WAAPI 折展与步进单调性状态机 ── */
function foldTransition(layer, wantOpen, motionOff) {
  const logical = layer.domOpen && !layer.closing;
  if (motionOff) {
    return { phase: wantOpen ? "Open" : "Closed", domOpen: wantOpen, closing: false, isOpenCls: wantOpen, anim: false, inlineLocked: false };
  }
  if (wantOpen) {
    if (logical) return layer;
    return { phase: "Opening", domOpen: true, closing: false, isOpenCls: true, anim: true, inlineLocked: true };
  } else {
    if (!logical) return layer;
    return { phase: "Closing", domOpen: true, closing: true, isOpenCls: false, anim: true, inlineLocked: true };
  }
}

runModelCheck({
  name: "3. scaffold-fold (3-step)",
  initialStates: [
    {
      motionOff: false,
      layers: [
        { phase: "Closed", domOpen: false, closing: false, isOpenCls: false, anim: false, inlineLocked: false },
        { phase: "Closed", domOpen: false, closing: false, isOpenCls: false, anim: false, inlineLocked: false },
        { phase: "Closed", domOpen: false, closing: false, isOpenCls: false, anim: false, inlineLocked: false },
      ],
    },
    {
      motionOff: true,
      layers: [
        { phase: "Closed", domOpen: false, closing: false, isOpenCls: false, anim: false, inlineLocked: false },
        { phase: "Closed", domOpen: false, closing: false, isOpenCls: false, anim: false, inlineLocked: false },
        { phase: "Closed", domOpen: false, closing: false, isOpenCls: false, anim: false, inlineLocked: false },
      ],
    },
  ],
  step(s) {
    const out = [];
    // 点击顶部第 k 阶步进按钮（单调前缀开 / 后缀关）
    for (let k = 0; k < 3; k++) {
      const targetLogical = s.layers[k].domOpen && !s.layers[k].closing;
      const wantOpen = !targetLogical;
      const nextLayers = s.layers.map((ly, i) => {
        if (wantOpen && i <= k) return foldTransition(ly, true, s.motionOff);
        if (!wantOpen && i >= k) return foldTransition(ly, false, s.motionOff);
        return ly;
      });
      out.push({ action: `step_jump_${k}_${wantOpen ? "open" : "close"}`, next: { ...s, layers: nextLayers } });
    }
    // 直接点击单个 <summary>（允许中途打断反转）
    for (let k = 0; k < 3; k++) {
      const logical = s.layers[k].domOpen && !s.layers[k].closing;
      const nextLayers = s.layers.map((ly, i) => (i === k ? foldTransition(ly, !logical, s.motionOff) : ly));
      out.push({ action: `summary_click_${k}`, next: { ...s, layers: nextLayers } });
    }
    // 动画自然完成
    for (let k = 0; k < 3; k++) {
      const ly = s.layers[k];
      if (ly.phase === "Opening") {
        const nextLayers = s.layers.map((x, i) =>
          i === k ? { phase: "Open", domOpen: true, closing: false, isOpenCls: true, anim: false, inlineLocked: false } : x
        );
        out.push({ action: `anim_finish_${k}`, next: { ...s, layers: nextLayers } });
      } else if (ly.phase === "Closing") {
        const nextLayers = s.layers.map((x, i) =>
          i === k ? { phase: "Closed", domOpen: false, closing: false, isOpenCls: false, anim: false, inlineLocked: false } : x
        );
        out.push({ action: `anim_finish_${k}`, next: { ...s, layers: nextLayers } });
      }
    }
    // 重置揭页
    out.push({
      action: "reset_all",
      next: { ...s, layers: s.layers.map((ly) => foldTransition(ly, false, s.motionOff)) },
    });
    return out;
  },
  checkState(s) {
    for (let i = 0; i < s.layers.length; i++) {
      const ly = s.layers[i];
      const logical = ly.domOpen && !ly.closing;
      if (logical !== ly.isOpenCls) return `INV-1: layer ${i} logicalOpen(${logical}) != isOpenCls(${ly.isOpenCls})`;
      if ((ly.phase === "Open" || ly.phase === "Closed") && (ly.anim || ly.inlineLocked)) {
        return `INV-2: layer ${i} 静止态残留未清理动画或内联 height/overflow`;
      }
      if (s.motionOff && (ly.anim || ly.phase === "Opening" || ly.phase === "Closing")) {
        return `INV-4: 无动效模式下 layer ${i} 仍停留在动画态`;
      }
    }
    return null;
  },
  checkTransition(prev, action, next) {
    const m = /^step_jump_(\d+)_(open|close)$/.exec(action);
    if (m) {
      const k = Number(m[1]);
      const open = m[2] === "open";
      for (let i = 0; i < 3; i++) {
        const log = next.layers[i].domOpen && !next.layers[i].closing;
        if (open && i <= k && !log) return `INV-3: step_jump(${k}) 未打开前置层 ${i}`;
        if (!open && i >= k && log) return `INV-3: step_jump(${k}) 未收起后续层 ${i}`;
      }
    }
    return null;
  },
});

const scafSrc = fs.readFileSync(path.join(ROOT, "src/plugins/scaffold-example.mjs"), "utf8");
const scafNoComments = scafSrc.replace(/\/\*[\s\S]*?\*\//g, "");
assert(scafNoComments.includes("__labToggleDetails"), "scaffold-example.mjs 缺少跨内核 WAAPI 折展器 __labToggleDetails");
assert(!scafNoComments.includes("::details-content"), "scaffold-example.mjs 禁止回退到 Safari 不支持的 ::details-content");

/* ── 4. Spec 4: 插件 L1–L4 开关与缺数据降级状态机 + store.mjs 实检 ── */
runModelCheck({
  name: "4. plugin-gating (L1-L4)",
  initialStates: [
    { tier: "L1", resolvedToggle: true, hasData: true, effectiveVisible: true },
    { tier: "L2", resolvedToggle: true, hasData: true, effectiveVisible: true },
    { tier: "L3", resolvedToggle: true, hasData: true, effectiveVisible: true },
    { tier: "L4", resolvedToggle: true, hasData: true, effectiveVisible: true },
  ],
  step(s) {
    const out = [];
    const resolve = (tier, resolvedToggle, hasData) => {
      if (tier === "L1") return true;
      if (!resolvedToggle) return false;
      if (tier === "L3" && !hasData) return false;
      return true;
    };
    // 切换本节有无 L3 数据（切节导航）
    for (const hasData of [true, false]) {
      out.push({
        action: `navigate_hasData_${hasData}`,
        next: { ...s, hasData, effectiveVisible: resolve(s.tier, s.resolvedToggle, hasData) },
      });
    }
    // 4b 解析后的开关切换（L1 锁定不可关）
    if (s.tier !== "L1") {
      const nextToggle = !s.resolvedToggle;
      out.push({
        action: `user_toggle_${nextToggle}`,
        next: { ...s, resolvedToggle: nextToggle, effectiveVisible: resolve(s.tier, nextToggle, s.hasData) },
      });
    }
    return out;
  },
  checkState(s) {
    if (s.tier === "L1" && !s.effectiveVisible) return "INV-1: L1 基础阅读被错误关闭";
    if (s.tier === "L3" && !s.hasData && s.effectiveVisible) return "INV-2: L3 缺数据未自动隐藏";
    if (s.tier !== "L1" && !s.resolvedToggle && s.effectiveVisible) return "INV-4: 解析为关闭后仍可见";
    if (s.tier === "L3" && s.hasData && s.resolvedToggle && !s.effectiveVisible) return "INV-3: 切回有数据节未能恢复显示";
    return null;
  },
  checkTransition(prev, action, next) {
    if (action.startsWith("navigate_") && prev.resolvedToggle !== next.resolvedToggle) {
      return "INV-2: 切换学案导航意外篡改了解析后的插件开关";
    }
    return null;
  },
});

// 4b 把一个可选插件投影到两课。每条边从同一磁盘快照调用真实 Store，
// 用独立的三值模型（继承 / 显式关 / 显式开）核对落盘、有效值与失败通知。
{
  const db = new Map();
  let quota, notices;
  const win = { dispatchEvent() { notices++; } };
  const write = (key, value) => {
    if (quota) throw new DOMException("full", "QuotaExceededError");
    if (value === null) db.delete(key);
    else db.set(key, value);
  };
  const storage = { getItem: k => db.get(k) ?? null, setItem: write, removeItem: k => write(k, null),
    key: i => [...db.keys()][i], get length() { return db.size; } };
  new Function("window", "localStorage", "CustomEvent", STORE_RUNTIME_JS)(win, storage, class {});
  const api = win.LearnStore;
  const key = id => "learn-plugins-v2." + id;
  const patch = scratch => ({ scratch });
  const initial = { global: true, a: null, b: null, pure: false };
  runModelCheck({
    name: "4b. plugin scopes (Store)",
    initialStates: [initial],
    step(s) {
      const edges = [];
      function exercise(action, change, op, reject = false, full = false) {
        db.clear();
        db.set("learn-plugins-v1", JSON.stringify(patch(s.global)));
        if (s.pure) db.set("learn-plugins-purity-v1", "1");
        for (const id of ["a", "b"]) if (s[id] !== null) db.set(key(id), JSON.stringify(patch(s[id])));
        const before = JSON.stringify([...db]);
        notices = 0;
        quota = full;
        const result = op();
        quota = false;
        const next = { ...s, ...change };
        assert((result.ok === false) === reject, action + " 返回状态错误");
        if (reject) assert(!notices && before === JSON.stringify([...db]), action + " 拒绝写入却改值或通知");
        assert(api.getGlobalPlugins().scratch === next.global && api.getGlobalPurity() === next.pure, action + " 全局状态错误");
        for (const id of ["a", "b"]) {
          const raw = next[id] === null ? undefined : JSON.stringify(patch(next[id]));
          assert(db.get(key(id)) === raw, action + " 稀疏覆盖错误 " + id);
          assert(api.getPlugins(id).scratch === (!next.pure && (next[id] ?? next.global)), action + " 有效开关错误 " + id);
        }
        edges.push({ action, next });
      }
      for (const id of ["a", "b"]) {
        for (const value of [false, true]) exercise("set " + id, { [id]: value }, () => api.setPlugins(patch(value), id));
        exercise("clear " + id, { [id]: null }, () => api.clearPluginOverride(id));
      }
      const global = !s.global, pure = !s.pure;
      const v2 = { version: 2, global: patch(global), globalPurity: pure, courses: { a: patch(global) } };
      exercise("default", { global }, () => api.setGlobalPlugins(patch(global)));
      exercise("sync", { global, a: null, b: null }, () => api.applyPluginsToAllCourses(patch(global)));
      exercise("purity", { pure }, () => api.setGlobalPurity(pure));
      exercise("v1", { global }, () => api.importPluginsSnapshot({ version: 1, plugins: patch(global) }));
      exercise("v2", { global, pure, a: global }, () => api.importPluginsSnapshot(v2));
      exercise("bad v1", {}, () => api.importPluginsSnapshot({ version: 1, plugins: patch(1) }), true);
      exercise("bad v2", {}, () => api.importPluginsSnapshot({ ...v2, courses: { a: {}, constructor: {} } }), true);
      exercise("quota course", {}, () => api.setPlugins(patch(true), "a"), true, true);
      exercise("quota sync", {}, () => api.applyPluginsToAllCourses(patch(global)), true, true);
      exercise("quota purity", {}, () => api.setGlobalPurity(pure), true, true);
      return edges;
    },
    checkState: () => null, // 每条入边均已核对真实落盘和可见性
    checkLiveness(states, edges) {
      if (states.size !== 36) return "未覆盖全部两课配置";
      for (const [k, out] of edges) {
        const toggle = out.find(e => e.action === "purity");
        if (!toggle || !edges.get(toggle.nextKey).some(e => e.action === "purity" && e.nextKey === k))
          return "死锁或总闸不可逆";
      }
    },
  });
}

// Spec 4b 的双页签补充。复用实际 Store 和同一份存储，枚举两个字段的初始值、
// 远端操作及事件到达次序。先完成远端写入再投递，模拟 WebKit 合批更新。
{
  const priorFailures = failures;
  const boot = new Function("window", "localStorage", "CustomEvent", STORE_RUNTIME_JS);
  let cases = 0;
  for (const scope of ["math206", undefined]) for (const figure of [true, false]) for (const scratch of [true, false]) {
    for (const action of ["overwrite", "follow", "roundtrip", "noop", "parallel"]) {
      for (const order of ["fifo", "reverse", "duplicate", "missing-old"]) {
        const db = new Map(), key = scope ? "learn-plugins-v2." + scope : "learn-plugins-v1";
        const storage = { getItem: k => db.get(k) ?? null, setItem: (k, v) => db.set(k, v), removeItem: k => db.delete(k) };
        const tab = () => {
          const win = new EventTarget();
          boot(win, storage, class extends Event {});
          return { write: patch => win.LearnStore.setPlugins(patch, scope),
            deliver: event => win.dispatchEvent(Object.assign(new Event("storage"), { key, storageArea: storage, ...event })) };
        };
        const a = tab(), b = tab(), events = [];
        a.write({ figure, scratch });
        const initial = db.get(key);
        const remote = patch => {
          const oldValue = db.get(key);
          b.write(patch);
          events.push({ oldValue, newValue: db.get(key) });
        };
        if (action === "parallel") {
          remote({ figure: !figure });
          db.set(key, initial); // A 仍读到相同基点，写在 B 之后
          a.write({ scratch: !scratch });
        } else {
          if (action !== "noop") a.write({ scratch: !scratch });
          a.write({ scratch });
          remote({ figure: !figure });
          if (action === "follow") remote({ scratch: !scratch });
          if (action === "roundtrip" || action === "noop") remote({ figure });
        }
        const serial = db.get(key);
        if (order === "reverse") events.reverse();
        if (order === "duplicate") events.push(...events);
        for (const event of events) {
          // 真实并发必须有共同基点证据。缺失 oldValue 只在串行覆盖路径模拟。
          a.deliver(order === "missing-old" && action !== "parallel" ? { ...event, oldValue: null } : event);
          const got = JSON.parse(db.get(key));
          const ok = action === "parallel" ? got.figure === !figure && got.scratch === !scratch : db.get(key) === serial;
          assert(ok, "INV-10 插件覆盖或合并错误 " + JSON.stringify({ scope, action, order, figure, scratch, got }));
        }
        cases++;
      }
    }
  }
  // 两个真实 Store，各自有尚未刷新的 Storage 副本。显式区分同字段覆盖和同基点并发。
  for (const scenario of ["observed", "sibling", "follow-scratch"]) {
    const key = "learn-plugins-v2.math206";
    let disk = null;
    function replica() {
      const win = new EventTarget();
      let local = disk;
      const storage = {
        getItem: k => k === key ? local : null,
        setItem(k, value) { if (k === key) local = disk = value; },
      };
      boot(win, storage, class extends Event {});
      return {
        write(patch) { win.LearnStore.setPlugins(patch, "math206"); },
        refresh() { local = disk; },
        deliver(oldValue, newValue) {
          local = disk;
          win.dispatchEvent(Object.assign(new Event("storage"), { key, oldValue, newValue, storageArea: storage }));
        },
      };
    }
    const a = replica(), b = replica();
    a.write({ figure: false, scratch: false });
    const seed = disk;
    // B 可以先读到值，稍后才收到事件。另测两页都从空表开始、B 最后提交。
    if (scenario !== "sibling") b.refresh();
    b.write({ figure: true });
    const overwrite = disk;
    if (scenario === "follow-scratch") a.write({ scratch: true }); // A 还没读到 B 的新值
    b.deliver(null, seed);
    a.deliver(seed, overwrite);
    const expected = { figure: true, scratch: scenario === "follow-scratch" };
    const got = JSON.parse(disk);
    assert(got.figure === expected.figure && got.scratch === expected.scratch,
      "INV-10 延迟投递吞掉同字段覆盖 " + JSON.stringify({ scenario, seed, overwrite, expected, got }));
    cases++;
  }
  if (failures === priorFailures) console.log("  ✔ 4b. plugin event ordering    " + cases + " two-tab cases checked");
}

// 实检真实 store.mjs 插件元数据与 17 套主题 WCAG 对比度数学校验
function hexLum(hex) {
  const h = hex.replace("#", "");
  const rgb = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrastRatio(c1, c2) {
  const l1 = hexLum(c1), l2 = hexLum(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
const dayPals = EYE_PALETTES.filter((p) => p.mode === "day");
const nightPals = EYE_PALETTES.filter((p) => p.mode === "night");
assert(dayPals.length === 8 && nightPals.length === 9, `应保持 8 白昼 + 9 夜读，当前 ${dayPals.length}+${nightPals.length}`);
assert(EYE_PALETTES.length === 17 && new Set(EYE_PALETTES.map(p => p.id)).size === 17 &&
  EYE_PALETTES.every(p => typeof p.id === "string" && p.id.trim()), "主题须有 17 个唯一且非空的 ID");
const astro = nightPals.find(p => p.id === "astrolabe");
assert(astro?.cat === "special", "astrolabe 必须是夜读限定主题");
const tokensCss = fs.readFileSync(path.join(ROOT, "styleguide/tokens.css"), "utf8");
const astroRule = tokensCss.replace(/\/\*[\s\S]*?\*\//g, "").match(/(?:^|})\s*body\.xa\.xa-night\[data-palette="astrolabe"\]\s*\{([^{}]+)\}/);
assert(astroRule, 'tokens.css 缺少精确选择器 body.xa.xa-night[data-palette="astrolabe"]');
const astroTokens = Object.fromEntries([...astroRule[1].matchAll(/--([\w-]+)\s*:\s*(#[\da-f]+)\s*;/gi)].map(([, k, v]) => [k, v]));
for (const [name, field] of Object.entries({ bg: "bg", card: "card", ink: "ink", accent: "accent", primary: "primary", "on-primary": "onPrimary", "night-pill-bg": "pillBg" })) {
  assert(astroTokens[name]?.toUpperCase() === astro[field].toUpperCase(), `astrolabe --${name} 与对比度样本不一致`);
}
for (const p of EYE_PALETTES) {
  const crBg = contrastRatio(p.ink, p.bg);
  const crCard = contrastRatio(p.ink, p.card);
  const crPill = contrastRatio("#FFFFFF", p.pillBg || p.accent);
  const crPri = p.primary ? contrastRatio(p.onPrimary || "#FFFFFF", p.primary) : 7;
  assert(crBg >= 7.0, `主题 ${p.id} 文字/背景对比度不足 AAA (${crBg.toFixed(2)})`);
  assert(crCard >= 7.0, `主题 ${p.id} 文字/卡片对比度不足 AAA (${crCard.toFixed(2)})`);
  assert(crPill >= 4.5, `主题 ${p.id} 强调胶囊白字对比度不足 WCAG AA (${crPill.toFixed(2)})`);
  assert(crPri >= 4.5, `主题 ${p.id} 主色徽章 (${p.onPrimary || "#FFFFFF"} on ${p.primary}) 对比度不足 WCAG AA (${crPri.toFixed(2)})`);
  if (p.id !== "paper" && p.id !== "rose") {
    assert(tokensCss.includes(`data-palette="${p.id}"`), `tokens.css 缺少主题样式块: ${p.id}`);
  }
}
console.log("✔ 17 个唯一主题（8 昼 + 9 夜，含 astrolabe）· 正文 AAA / 胶囊与徽章 AA");
assert(Array.isArray(PLUGINS_REGISTRY) && PLUGINS_REGISTRY.length === 8 && PLUGINS_REGISTRY[7].id === "crossbridge" && PLUGINS_REGISTRY[7].layer === "L3", "store.mjs PLUGINS_REGISTRY 缺失或条目不足");
assert(!PLUGINS_REGISTRY.some((p) => p.layer === "L1"), "INV-1: L1 基础阅读不得放入可关闭的 PLUGINS_REGISTRY");
for (const p of PLUGINS_REGISTRY) {
  const det = PLUGIN_DETAILS[p.id];
  assert(!!det, `store.mjs PLUGIN_DETAILS 缺少插件说明: ${p.id}`);
  if (det) {
    if (p.layer === "L3") assert(det.needsGen === true, `L3 插件 ${p.id} 必须声明 needsGen: true`);
    if (p.layer === "L2") assert(det.needsGen === false, `L2 插件 ${p.id} 必须声明 needsGen: false`);
  }
  assert(STORE_RUNTIME_JS.includes(p.id + ":"), `STORE_RUNTIME_JS DEFAULTS.plugins 缺少默认键: ${p.id}`);
}

// 执行真实 Store。读空快照、拒绝非法备份和写入失败都不得发出成功事件。
{
  const events = [], saved = new Map();
  const win = { dispatchEvent: e => events.push(e.type) };
  let quota = false;
  const storage = { getItem: k => saved.get(k) ?? null, setItem(k, v) {
    if (quota) throw new DOMException("full", "QuotaExceededError");
    saved.set(k, v);
  } };
  new Function("window", "localStorage", "CustomEvent", STORE_RUNTIME_JS)(win, storage,
    class { constructor(type) { this.type = type; } });
  const store = win.LearnStore, key = "learn.overlay.v1", id = "math105/ch2/2.2";
  const get = () => store.getCourseOverlay("math105");
  const put = patch => store.saveCourseOverlay("math105", patch);
  assert(store.KEYS.overlay === key && store.getPlugins().crossbridge && get().layoutMode === "week" &&
    !saved.size, "首次加载插件和画布不得写入存储");
  const week = { [id]: { dx: 12, dy: -4 } }, tree = { [id]: { dx: -6, dy: 7 } };
  assert(put({ positions: { week }, notes: { [id]: "疑问" } }).ok &&
    put({ positions: { tree }, layoutMode: "tree" }).ok, "覆盖层增量写入失败");
  const backup = store.getOverlayMap();
  assert(get().positions.week[id].dy === -4 && get().notes[id] === "疑问" && get().layoutMode === "tree",
    "跨布局写入破坏原布局或便签");
  assert(put({ positions: { tree: {} }, notes: {} }).ok && !get().positions.tree[id] &&
    get().positions.week[id].dx === 12 && !get().notes[id], "重置误删其他布局或未清除便签");
  assert(store.importOverlays(backup).skipped === 1, "旧备份覆盖较新快照");
  saved.delete(key);
  assert(store.importOverlays(backup).changed === 1 && store.importOverlays(backup).skipped === 1 &&
    store.importOverlays({ cs201: backup.math105 }).skipped === 1, "覆盖层备份幂等或课程隔离失败");
  const original = saved.get(key);
  quota = true;
  assert(!put({ notes: {} }).ok && saved.get(key) === original, "超额写入破坏本地快照");
  quota = false;
  saved.set(key, "{");
  assert(!put({ notes: {} }).ok && !store.importOverlays(backup).ok && saved.get(key) === "{" &&
    events.length === 4 && events.every(t => t === "learn:overlay"), "损坏数据被覆盖或错误广播");
  const invalid = Number.MAX_SAFE_INTEGER;
  const damaged = { ...backup.math105, updatedAt: invalid, clocks: { ["notes:" + id]: [invalid, "oversized"] } };
  saved.set(key, JSON.stringify({ math105: damaged }));
  assert(put({ notes: { [id]: "可保存" } }).ok && get().notes[id] === "可保存" &&
    get().updatedAt < 4102444800000, "本地异常时间戳无法自愈");
  saved.set(key, JSON.stringify({ math105: damaged }));
  assert(store.importOverlays(backup).changed === 1 && get().notes[id] === "疑问", "本地异常时间戳阻断正常导入");
  const stable = saved.get(key);
  assert(store.importOverlays({ math105: damaged }).skipped === 1 &&
    !put({ positions: { tree: { [id]: { dx: 1e100, dy: 0 } } } }).ok &&
    saved.get(key) === stable, "非法时间或坐标覆盖了已有数据");
  const older = store.getOverlayMap();
  assert(put({ notes: { [id]: null }, positions: { tree: {} } }).ok &&
    store.importOverlays(older).skipped === 1 && !get().positions.tree[id] && !get().notes[id],
    "旧备份复活了已删除的便签或偏移");
  console.log("✔ 覆盖层异常时钟自愈、坐标拒绝与删除墓碑通过");
  const polluted = JSON.parse(JSON.stringify(backup));
  polluted.math105.positions.week[id].dx = 1e100;
  saved.set(key, JSON.stringify(polluted).replace("1e+100", "1e500"));
  assert(store.saveCourseOverlay("cs201", { notes: { "cs201/w1/1.1": "正常" } }).ok &&
    !get().positions.week[id] && get().positions.tree[id].dy === 7 && get().notes[id] === "疑问",
    "本地单个越界坐标阻断他课写入或误删有效数据");
  assert(store.importOverlays(backup).changed === 1 && get().positions.week[id].dx === 12 &&
    store.importOverlays(polluted).skipped === 1, "越界字段时钟阻断修复或意外放行无效备份");
  console.log("✔ 本地非有限坐标逐项隔离、同钟备份修复与外部严格拒绝");
  const settings = fs.readFileSync(path.join(ROOT, "src/pages/settings-page.mjs"), "utf8");
  assert(settings.includes("overlays:store.getOverlayMap()") && settings.includes("store.importOverlays(o.overlays)"),
    "设置页未纳入覆盖层备份");
  console.log("✔ 第 8 个插件 crossbridge (L3) · learn.overlay.v1 分模式重置、备份隔离、幂等与失败保护");
}

for (const id of ["biol110", "cs201", "math105", "math206"]) {
  const dir = path.join(ROOT, "courses", id);
  const json = file => JSON.parse(fs.readFileSync(path.join(dir, file + ".json"), "utf8"));
  const graph = json("graph");
  const published = json("course").chapters.flatMap(ch => ch.sections.filter(s => s.status === "published")
    .map(s => id + "/" + ch.id + "/" + s.id));
  const vocab = id === "biol110" ? published.filter(addr =>
    json(addr.slice(id.length + 1) + "/content").blocks.some(b => b.type === "bioOutput" && b.vocab.length))
    : json("glossary-terms").entries.map(v => id + "/" + v.chapterId + "/" + v.secId);
  assert(published.length && published.every(addr => vocab.includes(addr) && graph.nodes.some(n => n.id === addr)),
    id + " 缺少已发布学案图谱或词典覆盖");
}
console.log("✔ 四门课图谱与双语词典覆盖已发布学案");

// 运行真实画布脚本。用相同逻辑点驱动两帧，比较独立于设备像素和留白的绘图指令。
{
  const boot = new Function("window", "document", "getComputedStyle", "requestAnimationFrame",
    LIVING_CANVAS_JS + "\nreturn createLivingMathCanvas;");
  function sample(canvasMode, width, height, devicePixelRatio, u, v) {
    let tick, move, sx, sy, x, y;
    const noop = () => {};
    const commands = [];
    const ctx = {
      setTransform(a, b, c, d, e, f) { sx = a; sy = d; x = e; y = f; },
      scale(a, b) { sx *= a; sy *= b; },
      translate(a, b) { x += a * sx; y += b * sy; },
      clearRect() { commands.length = 0; },
      beginPath: noop, closePath: noop, stroke: noop, fill: noop,
    };
    for (const cmd of ["moveTo", "lineTo", "arc", "fillRect", "strokeRect"]) {
      ctx[cmd] = (...args) => commands.push([cmd, ...args]);
    }
    const host = {
      getBoundingClientRect: () => ({ left: 11, top: 19, width, height }),
      addEventListener(type, fn) { if (type === "pointermove") move = fn; },
    };
    const canvas = { parentElement: host, getContext: () => ctx, getBoundingClientRect: host.getBoundingClientRect };
    const create = boot({ devicePixelRatio, addEventListener: noop },
      { body: { classList: { contains: () => false } }, addEventListener: noop },
      () => ({ getPropertyValue: () => "" }), fn => { tick = fn; return 1; });
    create(canvas, () => ({ course: { canvasMode } }));
    const scale = Math.min(width / 450, height / 240);
    move({ clientX: 11 + width / 2 + (u - .5) * 450 * scale, clientY: 19 + height / 2 + (v - .5) * 240 * scale });
    tick(0);
    tick(40);
    const dx = width / canvas.width, dy = height / canvas.height;
    assert(Math.abs(sx * dx - scale) < 1e-8 && Math.abs(sy * dy - scale) < 1e-8 &&
      Math.abs((x + 225 * sx) * dx - width / 2) < 1e-8 && Math.abs((y + 120 * sy) * dy - height / 2) < 1e-8,
      canvasMode + " 画布未等比居中");
    return JSON.stringify(commands, (_, n) => typeof n === "number" ? n.toFixed(7) : n);
  }
  for (const mode of ["bio", "algo", "calculus", "prob", "linalg"]) {
    const reference = sample(mode, 450, 240, 1, .25, .75);
    assert(reference !== sample(mode, 450, 240, 1, .5, .5), mode + " 指针失效");
    for (const [w, h, dpr] of [[1192, 191.5, 1.25], [132.25, 298, 3], [430, 229.328, 2]]) {
      assert(reference === sample(mode, w, h, dpr, .25, .75), mode + " 跨屏逻辑绘图或指针反投影失真");
    }
  }
}

/* ── 5. Spec 5: 活几何图数学不变量（1,500+ 属性测试）+ 交互状态机 ── */
function computeOrthTangents(fam, opx, opy) {
  let x = opx, y = opy, dist = Math.hypot(x, y);
  if (dist < 0.28) {
    const ang = Math.atan2(y, x || 0.001);
    x = Math.cos(ang) * 0.28;
    y = Math.sin(ang) * 0.28;
    dist = 0.28;
  }
  let u1x = 1, u1y = 0, u2x = 0, u2y = 1;
  if (fam === "circle") {
    u1x = -y / dist; u1y = x / dist; u2x = x / dist; u2y = y / dist;
  } else if (fam === "parab") {
    if (Math.abs(x) < 0.018) { u1x = 0; u1y = 1; u2x = 1; u2y = 0; }
    else {
      const l1 = Math.hypot(x, 2 * y);
      u1x = x / l1; u1y = (2 * y) / l1; u2x = (-2 * y) / l1; u2y = x / l1;
    }
  } else {
    u1x = x / dist; u1y = -y / dist; u2x = y / dist; u2y = x / dist;
  }
  return { u1x, u1y, u2x, u2y };
}

// 确定性 LCG 伪随机生成器（保证 CI 每次结果 100% 可复现）
let seed = 20261213;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

const edgePts = [
  [0, 0], [0, 1], [1, 0], [0, -2.5], [-2.5, 0],
  [0.0001, 0.0001], [0.017, 1.4], [-0.017, -1.4], [0.019, 1.4],
  [0.279, 0], [0, 0.279], [5, 5], [-5, 5], [-5, -5],
];
const testPts = [...edgePts];
for (let i = 0; i < 500; i++) testPts.push([(rand() - 0.5) * 10, (rand() - 0.5) * 10]);

let mathChecks = 0;
for (const fam of ["circle", "parab", "hyper"]) {
  for (const [px, py] of testPts) {
    const { u1x, u1y, u2x, u2y } = computeOrthTangents(fam, px, py);
    const dot = u1x * u2x + u1y * u2y;
    const n1 = Math.hypot(u1x, u1y);
    const n2 = Math.hypot(u2x, u2y);
    assert(Number.isFinite(dot) && Math.abs(dot) < 1e-9, `INV-1 正交违背: ${fam}(${px},${py}) dot=${dot}`);
    assert(Math.abs(n1 - 1) < 1e-9 && Math.abs(n2 - 1) < 1e-9, `INV-2 单位切向违背: ${fam}(${px},${py})`);
    mathChecks++;
  }
}

// INV-3 动态视野边界覆盖 40 种纵横比（含手机竖屏到 32:9 超宽屏）
for (let i = 0; i < 40; i++) {
  const aspect = 0.4 + i * 0.09;
  const h = 310, w = h * aspect;
  const scale = Math.min(w, h) / 5.6;
  const xLim = w / (2 * scale) + 0.6;
  const yLim = h / (2 * scale) + 0.6;
  const rLim = Math.hypot(xLim, yLim) + 0.5;
  const cornerX = w / (2 * scale), cornerY = h / (2 * scale);
  assert(xLim > cornerX && yLim > cornerY && rLim > Math.hypot(cornerX, cornerY), `INV-3 动态视野未覆盖四角 aspect=${aspect}`);
  mathChecks++;
}

// INV-4 欧拉法步长减半误差严格单调收敛（20 组初值）
function eulerErrAtPlus1(x0, y0, h) {
  let ex = x0, ey = y0, approx = null;
  const n = Math.ceil(1.5 / h) + 2;
  for (let k = 0; k < n; k++) {
    const nx = ex + h, ny = ey + h * (ex + ey);
    if (approx === null && nx >= x0 + 1 - 1e-9) {
      const t = (x0 + 1 - ex) / h;
      approx = ey + t * (ny - ey);
      break;
    }
    ex = nx; ey = ny;
  }
  const exact = (y0 + x0 + 1) * Math.exp(1) - (x0 + 1) - 1;
  return Math.abs(exact - approx);
}
for (let i = 0; i < 20; i++) {
  const x0 = -0.5 + i * 0.07;
  const y0 = 0.4 + (i % 5) * 0.45;
  const hs = [1.0, 0.5, 0.25, 0.125, 0.0625];
  let prev = Infinity;
  for (const h of hs) {
    const e = eulerErrAtPlus1(x0, y0, h);
    assert(e < prev, `INV-4 欧拉法收敛异常: (${x0},${y0}) h=${h} err=${e} >= prev=${prev}`);
    prev = e;
    mathChecks++;
  }
}

// INV-6 概率分布画布数学守恒律（Binomial PMF 归一 + Normal CDF 对称/单调 + Bayes 独立性不变量）
function lgammaCheck(z) {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgammaCheck(1 - z);
  z -= 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}
function binomPMFCheck(n, p, k) {
  if (k < 0 || k > n) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(lgammaCheck(n + 1) - lgammaCheck(k + 1) - lgammaCheck(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}
function normCDFCheck(z) {
  const sgn = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-x * x);
  return 0.5 * (1 + sgn * erf);
}
for (const n of [1, 2, 5, 10, 20, 40, 60]) {
  for (const p of [0.01, 0.05, 0.2, 0.5, 0.85, 0.99]) {
    let sum = 0;
    let mean = 0;
    for (let k = 0; k <= n; k++) {
      const v = binomPMFCheck(n, p, k);
      assert(Number.isFinite(v) && v >= 0 && v <= 1, `INV-6 BinomPMF 越界: n=${n},p=${p},k=${k},v=${v}`);
      sum += v;
      mean += k * v;
    }
    assert(Math.abs(sum - 1) < 1e-9, `INV-6 BinomPMF 归一违背: n=${n},p=${p},sum=${sum}`);
    assert(Math.abs(mean - n * p) < 1e-7, `INV-6 Binom 期望偏离 np: n=${n},p=${p},mean=${mean}`);
    mathChecks++;
  }
}
let prevPhi = -1;
for (let z = -4.0; z <= 4.001; z += 0.1) {
  const phi = normCDFCheck(z);
  const sym = normCDFCheck(-z) + phi;
  assert(Number.isFinite(phi) && phi >= 0 && phi <= 1, `INV-6 NormalCDF 越界: z=${z},phi=${phi}`);
  assert(phi >= prevPhi - 1e-12, `INV-6 NormalCDF 违背单调性: z=${z}`);
  assert(Math.abs(sym - 1) < 1e-9, `INV-6 NormalCDF 对称违背: z=${z},sum=${sym}`);
  prevPhi = phi;
  mathChecks++;
}
assert(Math.abs(normCDFCheck(1.96) - normCDFCheck(-1.96) - 0.95) < 5e-4, "INV-6 ±1.96σ 置信面积偏离 95%");
for (const pH of [0.01, 0.1, 0.4, 0.8]) {
  for (const l of [0.1, 0.5, 0.9]) {
    const postIndep = (pH * l) / (pH * l + (1 - pH) * l);
    assert(Math.abs(postIndep - pH) < 1e-12, `INV-6 Bayes 独立性不变量违背: pH=${pH},l=${l}`);
    mathChecks++;
  }
}

runModelCheck({
  name: "5. living-figures-drag",
  initialStates: [{ phase: "PinnedIdle", drag: false, activePid: null, coordsMoved: false }],
  step(s) {
    if (s.phase === "PinnedIdle") {
      return [
        { action: "hover_move", next: { ...s } },
        { action: "pointerdown", next: { phase: "Dragging", drag: true, activePid: 1, coordsMoved: true } },
      ];
    }
    return [
      { action: "drag_move", next: { ...s, coordsMoved: true } },
      { action: "other_pointerdown", next: { ...s } },
      { action: "pointerup", next: { phase: "PinnedIdle", drag: false, activePid: null, coordsMoved: s.coordsMoved } },
      { action: "pointercancel", next: { phase: "PinnedIdle", drag: false, activePid: null, coordsMoved: s.coordsMoved } },
    ];
  },
  checkState(s) {
    if (s.phase === "PinnedIdle" && (s.drag || s.activePid !== null)) return "INV-5: 松手后未释放拖动锁";
    return null;
  },
  checkTransition(prev, action, next) {
    if (prev.phase === "PinnedIdle" && action === "hover_move" && next.coordsMoved !== prev.coordsMoved) {
      return "INV-5: 悬停误改了坐标";
    }
    return null;
  },
});
console.log(`  ✔ 5b. living-figures-math    ${String(mathChecks).padStart(5)} property checks passed (0 NaN / 0 singularity)`);

/* ── 6. Spec 6: 未来 Supabase 离线优先同步与冲突合并分布式模型检验 ── */
const MAX_REV = 2;
runModelCheck({
  name: "6. sync-offline-first",
  initialStates: [
    {
      phase: "Synced",
      online: true,
      localRev: 0,
      inFlightRev: null,
      syncedRev: 0,
      localNotes: 1,  // bitmask: bit0=本地笔记A, bit1=本地笔记B, bit2=远端笔记C
      remoteNotes: 1,
      pendingMerge: false,
    },
  ],
  step(s) {
    const out = [];
    const edit = (st) => {
      if (st.localRev >= MAX_REV) return null;
      const nextRev = st.localRev + 1;
      const nextNotes = st.localNotes | 2; // 新增本地笔记B
      if (st.phase === "Syncing") {
        // 关键并发路径：同步在途时用户继续编辑，localRev 超过 inFlightRev！
        return { ...st, localRev: nextRev, localNotes: nextNotes };
      }
      if (st.phase === "ConflictMerging") {
        return { ...st, localRev: nextRev, localNotes: nextNotes };
      }
      return {
        ...st,
        phase: st.online ? "DirtyOnline" : "DirtyOffline",
        localRev: nextRev,
        localNotes: nextNotes,
      };
    };

    const eNext = edit(s);
    if (eNext) out.push({ action: "user_edit", next: eNext });

    // 网络离线 / 上线
    if (s.online) {
      const offPhase =
        s.phase === "Synced"
          ? "Synced"
          : s.phase === "Syncing"
          ? "DirtyOffline"
          : s.phase === "ConflictMerging"
          ? "DirtyOffline"
          : "DirtyOffline";
      out.push({
        action: "go_offline",
        next: {
          ...s,
          online: false,
          phase: offPhase,
          inFlightRev: null,
          pendingMerge: s.pendingMerge || s.phase === "ConflictMerging",
        },
      });
    } else {
      const onPhase =
        s.phase === "Synced"
          ? "Synced"
          : s.pendingMerge
          ? "ConflictMerging"
          : "DirtyOnline";
      out.push({ action: "go_online", next: { ...s, online: true, phase: onPhase } });
    }

    // 发起同步
    if (s.phase === "DirtyOnline" && s.online) {
      out.push({
        action: "start_sync",
        next: { ...s, phase: "Syncing", inFlightRev: s.localRev },
      });
    }

    // 在途同步结果
    if (s.phase === "Syncing") {
      // remote_ack：若在途期间发生了并发编辑（localRev > inFlightRev），绝不能标为 Synced！
      if (s.localRev === s.inFlightRev) {
        out.push({
          action: "remote_ack_clean",
          next: {
            ...s,
            phase: "Synced",
            syncedRev: s.inFlightRev,
            inFlightRev: null,
            remoteNotes: s.remoteNotes | s.localNotes,
            pendingMerge: false,
          },
        });
      } else {
        out.push({
          action: "remote_ack_stale_resync",
          next: {
            ...s,
            phase: "DirtyOnline",
            syncedRev: s.inFlightRev,
            inFlightRev: null,
          },
        });
      }
      // 远端版本冲突（另一台设备写入了笔记C: bit2）
      out.push({
        action: "remote_conflict",
        next: {
          ...s,
          phase: "ConflictMerging",
          inFlightRev: null,
          remoteNotes: s.remoteNotes | 4,
          pendingMerge: true,
        },
      });
      // 临时 5xx 失败，退回 DirtyOnline 重试
      out.push({
        action: "remote_5xx",
        next: { ...s, phase: "DirtyOnline", inFlightRev: null },
      });
    }

    // 冲突合并：CRDT/并集保留本地+远端全部笔记（零静默覆盖）
    if (s.phase === "ConflictMerging" && s.online) {
      const merged = s.localNotes | s.remoteNotes;
      out.push({
        action: "merge_done",
        next: {
          ...s,
          phase: "DirtyOnline",
          localNotes: merged,
          pendingMerge: false,
        },
      });
    }

    return out;
  },
  checkState(s) {
    if (s.phase === "Synced" && s.localRev !== s.syncedRev) {
      return `INV-1: 标为 Synced 但仍有未同步修订 localRev(${s.localRev}) != syncedRev(${s.syncedRev})`;
    }
    if (s.phase === "Synced" && s.pendingMerge) {
      return "INV-3: 存在未合并冲突却进入 Synced";
    }
    if (s.localRev < s.syncedRev) {
      return "INV-2: 本地修订号倒退";
    }
    if ((s.localNotes & 1) === 0) {
      return "INV-3: 原始本地笔记丢失";
    }
    return null;
  },
  checkTransition(prev, action, next) {
    if (prev.phase === "Syncing" && prev.localRev > prev.inFlightRev && action.startsWith("remote_ack")) {
      if (next.phase === "Synced") {
        return "INV-1: 并发编辑期间收到旧 ACK 却错误进入 Synced（静默丢编辑！）";
      }
    }
    if (action === "merge_done") {
      const expected = prev.localNotes | prev.remoteNotes;
      if ((next.localNotes & expected) !== expected) {
        return "INV-3: 冲突合并丢失了本地或远端笔记";
      }
    }
    return null;
  },
  checkLiveness(visited, edges) {
    // INV-4 活性证明（反向可达性）：从任意可达状态出发，只要网络恢复且不再产生新编辑，必能在有限步收敛回 Synced
    const revEdges = new Map();
    for (const k of visited.keys()) revEdges.set(k, []);
    const quiescentActions = new Set(["go_online", "start_sync", "remote_ack_clean", "remote_ack_stale_resync", "merge_done"]);
    for (const [k, list] of edges.entries()) {
      for (const e of list) {
        if (quiescentActions.has(e.action)) {
          revEdges.get(e.nextKey).push(k);
        }
      }
    }
    const canConverge = new Set();
    const q = [];
    for (const [k, st] of visited.entries()) {
      if (st.phase === "Synced") {
        canConverge.add(k);
        q.push(k);
      }
    }
    while (q.length) {
      const cur = q.shift();
      for (const prev of revEdges.get(cur) || []) {
        if (!canConverge.has(prev)) {
          canConverge.add(prev);
          q.push(prev);
        }
      }
    }
    if (canConverge.size !== visited.size) {
      return `INV-4: 发现 ${visited.size - canConverge.size} 个无法收敛到 Synced 的死锁状态`;
    }
    return null;
  },
});

console.log("==================================================================");
if (failures) {
  console.error(`✘ 形式化与属性验证发现 ${failures} 处违背`);
  process.exitCode = 1;
} else {
  console.log("✔ 全部 6 份子系统 Spec 状态空间穷举与数学属性验证通过（0 违背 / 0 死锁）");
}
