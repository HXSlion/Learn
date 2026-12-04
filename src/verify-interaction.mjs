/**
 * 交互层静态验收
 *
 * 检查那些「构建成功但页面跑不起来」的问题。
 * 全部是静态检查，不需要浏览器 —— 所以能放进 CI，每次构建后跑。
 *
 * 为什么需要它：alpha 0.7 那版构建日志一切正常（✔ 详细页 12 个），
 * 但页面里的交互脚本是 Node 源码文本，浏览器一行没执行。
 * 构建成功 ≠ 产物可运行。
 *
 * 用法：node src/verify-interaction.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

const pages = [];
for (const course of fs.readdirSync(path.join(ROOT, "courses"))) {
  if (course.startsWith("_")) continue;
  const cdir = path.join(ROOT, "courses", course);
  if (!fs.existsSync(path.join(cdir, "course.json"))) continue;
  for (const ch of fs.readdirSync(cdir)) {
    const chdir = path.join(cdir, ch);
    if (!fs.statSync(chdir).isDirectory()) continue;
    for (const sec of fs.readdirSync(chdir)) {
      const f = path.join(chdir, sec, "index.html");
      if (fs.existsSync(f)) pages.push(f);
    }
  }
}

let fail = 0;
const bad = (msg) => { console.log("FAIL " + msg); fail++; };

if (!pages.length) bad("没有找到任何课程页");

const NODE_LEAK = [
  "fs.readFileSync",
  "path.join(SG",
  "import.meta.url",
  "process.argv",
];

for (const p of pages) {
  const rel = path.relative(ROOT, p);
  const h = fs.readFileSync(p, "utf8");

  // 1) 页面里不能残留 Node 源码
  for (const leak of NODE_LEAK) {
    if (h.includes(leak)) bad(rel + " 残留 Node 源码: " + leak);
  }

  // 2) 交互脚本必须真的存在且能解析
  const scripts = [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const inline = scripts.filter((s) => s.includes("__LEARN_COPY") || s.includes("is-open"));
  if (!inline.length) {
    bad(rel + " 找不到交互脚本");
  } else {
    for (const s of inline) {
      try { new Function(s); } catch (e) { bad(rel + " 脚本语法错误: " + e.message); }
    }
  }

  // 剥掉 CSS 注释后再做规则级检查（注释里也写着 :has(...:hover) 等片段）
  const cssOnly2 = h.replace(/\/\*[\s\S]*?\*\//g, "");

  // 3) 每张卡片都要有可用的书签按钮，且 data-idx 与复制源下标一一对应
  const blocks = [...h.matchAll(/<div class="block" data-idx="(\d+)">/g)].map((m) => Number(m[1]));
  const trays = (h.match(/class="tray" data-for="/g) || []).length;
  if (blocks.length !== trays) bad(rel + " 卡片 " + blocks.length + " 个但书签 " + trays + " 个");

  const m = h.match(/window\.__LEARN_COPY=(\[[\s\S]*?\]);/);
  if (!m) {
    bad(rel + " 缺 __LEARN_COPY");
  } else {
    const arr = JSON.parse(m[1]);
    if (arr.length !== blocks.length) bad(rel + " 复制源 " + arr.length + " 条但卡片 " + blocks.length + " 个");
    const empty = arr.filter((x) => !x || x.length < 40).length;
    if (empty) bad(rel + " 复制源有 " + empty + " 条为空或过短");
  }

  // 4) 书签顶部必须让开卡片圆角，否则会被「切一刀」
  const pad = h.match(/\.tray\{[\s\S]*?padding-top:(\d+)px/);
  const radius = h.match(/\.card\{[\s\S]*?border-radius:var\(--r-lg\)/);
  if (pad && radius) {
    const tokens = fs.readFileSync(path.join(ROOT, "styleguide", "tokens.css"), "utf8");
    const r = tokens.match(/--r-lg:(\d+)px/);
    if (r && Number(pad[1]) < Number(r[1]) + 2) {
      bad(rel + " 书签 padding-top=" + pad[1] + " < 圆角 " + r[1] + "+2，会被切角");
    }
  }

  // 4b) 用了 clip-path 的元素不能再有 border-radius —— 两者相乘会缺角
  const clipRules = [...cssOnly2.matchAll(/\.tray button\{([^}]*)\}/g)].map((x) => x[1]);
  for (const body of clipRules) {
    const hasClip = /clip-path:\s*polygon/.test(body);
    const radius = body.match(/border-radius:\s*([^;]+);/);
    if (hasClip && radius && radius[1].trim() !== "0") {
      bad(rel + " 书签同时有 clip-path 和 border-radius:" + radius[1].trim() + "（会缺角）");
    }
  }

  // 4c) 热区右边界必须覆盖「书签滑出后所在的整条带」，
  //     否则指针从右侧靠近时会有一段死区（不触发）。
  const hzRule = cssOnly2.match(/\.hotzone\{([^}]*)\}/);
  if (hzRule) {
    const body = hzRule[1];
    // 要求 right 是负值（伸到卡片外），宽度里含 --reveal-shift
    const right = body.match(/right:\s*calc\(var\(--reveal-shift\)\s*\*\s*-1\)/);
    const width = body.match(/width:\s*calc\([^)]*var\(--reveal-shift\)[^)]*\)/);
    if (!right || !width) {
      bad(rel + " 热区没有覆盖书签带（right/width 未按 --reveal-shift 外扩）");
    }
  }

  // 4d) 书签的 z-index 不能高于卡片 —— 高于就会盖在卡片内容上
  for (const body of [...cssOnly2.matchAll(/\.block\.is-open > \.tray\{([^}]*)\}/g)].map((x) => x[1])) {
    const z = body.match(/z-index:\s*(\d+)/);
    if (!z) bad(rel + " .block.is-open > .tray 没有显式 z-index");
    else if (Number(z[1]) > 2) bad(rel + " 书签 z-index=" + z[1] + " > 卡片 2，会盖住卡片");
  }

  // 4e) 矮卡片（.tip）必须有独立的书签尺寸，否则会被裁
  //     判据：默认书签所需高度是 paddingTop + 两个按钮 + gap + paddingBottom；
  //     .tip 只有 123px（窄屏），所以必须有一条针对 .tip 的压缩规则。
  const hasTipOverride = /\.block > \.tip ~ \.tray/.test(cssOnly2);
  if (h.includes('class="tip"') && !hasTipOverride) {
    bad(rel + " 有 tip 卡片但没有对应的书签压缩规则（会被裁）");
  }

  // 5) 任何「点击后应离开」的 hover 规则都必须受 just-closed 抑制
  //    先剥掉 CSS 注释 —— 注释里也写着 ":has(.hotzone:hover)"，会被误匹配
  const cssOnly = h.replace(/\/\*[\s\S]*?\*\//g, "");
  const hoverRules = [...cssOnly.matchAll(/:has\([^)]*:hover\)[^{]*\{/g)].map((x) => x[0]);
  for (const rule of hoverRules) {
    if (!rule.includes("just-closed") && !rule.includes("kb-nav")) {
      bad(rel + " 未被抑制的 hover 展开规则: " + rule.trim().slice(0, 60));
    }
  }
}

console.log("");
if (fail) {
  console.log("✘ " + fail + " 处交互层问题");
  process.exitCode = 1;
} else {
  console.log("✔ 交互层 " + pages.length + " 页全部通过（无 Node 残留、脚本可解析、书签与卡片一一对应）");
}