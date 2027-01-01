/**
 * Learn · Playwright 双引擎（Chromium + WebKit/Safari）端到端行为冒烟验证
 *
 * 覆盖静态扫描与纯状态机之外的真实浏览器内核行为：
 *   1. WebKit + Chromium 双引擎零控制台/运行时报错、零横向溢出（桌面/iPad/手机）
 *   2. 草稿纸 Apple Pencil 并发掌触防误选 + 自动切换「仅笔写」+ 单指平移 + 清空零选区
 *   3. 分步例题 WAAPI 跨内核折展 + 步进按钮同步
 *   4. 统一时间驱动平滑滚动（验证中段平滑位移，拒绝 0ms 瞬跳）
 *   5. 昼夜切换连点防重入（无 TimeoutError，无 is-theme-snap 残留）
 *   6. 活几何图拖拽 90° 正交读数与 L3 插件全局开关降级联动
 *
 * Chromium 实际打印检查需 Poppler 的 pdftoppm、pdfimages。指定 E2E_PDF_DIR 可保留原件。
 * 用法：
 *   npm run verify:e2e                  # 默认全量跑 Chromium + WebKit
 *   E2E_PROFILE=ci npm run verify:e2e   # 缩短重复压力测试与穷举巡检
 *   E2E_WORKERS=2 E2E_ENGINES=webkit node src/verify-e2e.mjs  # 覆写每个引擎的并行槽数
 *   E2E_ENGINES=chromium E2E_CHROMIUM_CHANNEL=chrome node src/verify-e2e.mjs
 */
import fs from "node:fs";
import { execFile } from "node:child_process";
import http from "node:http";
import os from "node:os";
import { isDeepStrictEqual, promisify } from "node:util";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { writeSpineFixture } from "./mcp/m20-fixture.mjs";
import { autoGlossary } from "./core/auto-glossary.mjs";
import { createMathRenderer } from "./core/render-math.mjs";
import { buildExamArenaPage } from "./plugins/exam-arena.mjs";
import { EYE_PALETTES, STORE_RUNTIME_JS } from "./core/store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SERVE_ROOT = process.env.E2E_ROOT ? path.resolve(ROOT, process.env.E2E_ROOT) : ROOT;
const readGraph = id => JSON.parse(fs.readFileSync(path.join(SERVE_ROOT, "courses", id, "graph.json"), "utf8"));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};

function startStaticServer() {
  return new Promise((resolve) => {
    // CI 同一份只读站点会被多个进程反复加载。共享文件读取，保留每次真实 HTTP 导航和重载。
    const files = new Map();
    const server = http.createServer(async (req, res) => {
      const cleanUrl = (req.url || "/").split("?")[0].split("#")[0];
      let rel = decodeURIComponent(cleanUrl).replace(/^\/+/, "");
      if (!rel || rel.endsWith("/")) rel += "index.html";
      const filePath = path.resolve(SERVE_ROOT, rel);
      // 桌面 Chrome 会自行请求站点图标。本站未提供时明确返回无内容。
      if (rel === "favicon.ico" && !fs.existsSync(filePath)) {
        res.writeHead(204);
        res.end();
        return;
      }
      if (!filePath.startsWith(SERVE_ROOT + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
      if (!ci) {
        fs.createReadStream(filePath).pipe(res);
        return;
      }
      try {
        if (!files.has(filePath)) files.set(filePath, fs.promises.readFile(filePath));
        res.end(await files.get(filePath));
      } catch (error) {
        console.error(error);
        res.writeHead(500);
        res.end("Read failed");
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

const profile = process.env.E2E_PROFILE ?? "full";
if (!["ci", "full"].includes(profile)) {
  console.error(`✘ E2E_PROFILE 必须为 ci 或 full，收到 ${JSON.stringify(profile)}`);
  process.exit(1);
}
const ci = profile === "ci";
const cpus = os.availableParallelism?.() || os.cpus().length;
const workers = Number(process.env.E2E_WORKERS ?? (ci ? Math.min(4, Math.max(2, cpus)) : 1));
if (!Number.isSafeInteger(workers) || workers < 1) {
  console.error("✘ E2E_WORKERS 必须为正整数");
  process.exit(1);
}
const engines = (process.env.E2E_ENGINES ?? "chromium,webkit").split(",").map(s => s.trim());
if (engines.some(name => !["chromium", "webkit", "firefox"].includes(name))) {
  console.error(`✘ E2E_ENGINES 包含空值或未知引擎 ${JSON.stringify(engines)}`);
  process.exit(1);
}

let playwright;
try {
  playwright = await import("playwright");
} catch {
  console.error("✘ 未安装 playwright。本地按需运行请先执行：");
  console.error("  npm ci && npx playwright install chromium webkit");
  process.exit(1);
}

const { server, baseUrl } = await startStaticServer();
let failures = 0;

function check(engine, cond, msg) {
  if (!cond) {
    console.error(`  ✘ [${engine}] ${msg}`);
    failures++;
  }
}

// 同一份备份连续导入时，旧提示可能与新提示相同。只接收本次操作结束后的反馈。
async function waitForBackupImport(page, trigger = () => page.click("#btn-json-import")) {
  const previous = await page.getAttribute("#import-result", "data-import-id");
  await trigger();
  await page.waitForFunction(last => {
    const result = document.getElementById("import-result");
    return result.getAttribute("data-import-id") !== last && result.getAttribute("aria-busy") === "false" &&
      !document.getElementById("btn-json-import").disabled && !!result.textContent.trim();
  }, previous);
  return page.textContent("#import-result");
}

// 等待排队期间只检查中间状态。先释放锁，外层才能等待导入完成。
async function withNotesBlocked(page, action) {
  const locked = await page.evaluate(() => {
    if (!navigator.locks?.query) return false;
    return new Promise((ready, reject) => {
      navigator.locks.request("learn.notes.v1", () => new Promise(release => {
        window.releaseNotes = release;
        ready(true);
      })).catch(reject);
    });
  });
  try {
    await action(locked);
  } finally {
    if (locked) await page.evaluate(() => { window.releaseNotes(); delete window.releaseNotes; });
  }
}

// 独立上下文，确保插件、课程进度与主题不受旧用例的本地存储影响。
// Canvas tests only read the probe. All actions still enter through the browser.
const mapReady = page => page.waitForFunction(() => {
  const s = window.__learnSkillMap?.stats();
  return s?.frames && !s.animating && !s.paused && document.querySelector("#pane-ledger[hidden]");
});
const cardCrossings = (page, edges) => page.evaluate(({ edges, step }) => {
  const m = window.__learnSkillMap;
  const cards = m.nodes.map(({ id }) => {
    const r = m.getNodeRect(id);
    return { id, x: (r.x - m.tx) / m.scale, y: (r.y - m.ty) / m.scale, w: r.width / m.scale, h: r.height / m.scale };
  });
  const hits = new Set();
  // Independent SVG sampler, never attached to the page.
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  for (const wire of m.edges) {
    const edge = edges.find(e => e.id === wire.id);
    path.setAttribute("d", wire.path);
    const length = path.getTotalLength();
    const others = cards.filter(c => c.id !== edge.from && c.id !== edge.to);
    for (let i = 1; i < length; i += step) {
      const { x, y } = path.getPointAtLength(i);
      for (const c of others) if (x > c.x + 4 && x < c.x + c.w - 4 && y > c.y + 4 && y < c.y + c.h - 4)
        hits.add(edge.id + "/" + c.id);
    }
  }
  return [...hits];
}, { edges, step: ci ? 16 : 4 });

// 两侧对称，避开顶栏和底部工具。用实际投影的世界边界检测裁切和缩放过度。
function overviewFits({ world, width, top, bottom }) {
  const { left, right, y, height } = world;
  return left >= 15 && right <= width - 15 && y >= top + 15 && y + height <= bottom - 15 &&
    Math.abs(left + right - width) < 1 && Math.abs(2 * y + height - top - bottom) < 1 &&
    Math.min(left, y - top) < 17;
}
const readOverview = page => page.evaluate(() => {
  const m = window.__learnSkillMap;
  const inset = parseFloat(getComputedStyle(document.querySelector(".sm-map")).getPropertyValue("--hud-bottom"));
  return { world: m.world, width: innerWidth, top: m.stats().safeTop, bottom: innerHeight - inset };
});
const mapNodes = page => page.evaluate(() => window.__learnSkillMap.nodes);
const mapStats = page => page.evaluate(() => window.__learnSkillMap.stats());
const mapCard = (page, id) => {
  const boundingBox = async () => {
    await mapReady(page);
    return page.evaluate(id => window.__learnSkillMap.getNodeRect(id), id);
  };
  async function point(action, fx = .5, fy = .5) {
    const r = await boundingBox();
    await page.mouse[action](r.x + r.width * fx, r.y + r.height * fy);
  }
  return { boundingBox, hover: () => point("move"), click: (x, y) => point("click", x, y),
    state: () => page.evaluate(id => window.__learnSkillMap.nodes.find(n => n.id === id), id) };
};

const lessonReady = page => page.waitForFunction(() => {
  const s = window.__learnLessonMap?.stats();
  return s?.frames && !s.pending && !s.animating && !s.paused && document.querySelector(".lsm-canvas")?.offsetWidth;
});
const lessonMap = page => page.evaluate(() => window.__learnLessonMap.stats());
const litNodes = page => page.evaluate(() => window.__learnLessonMap.nodes.filter(n => n.lit).length);
function lessonCard(page, key = 0, exit = false) {
  const boundingBox = async () => {
    await lessonReady(page);
    const rect = await page.evaluate(({ key, exit }) => {
      const m = window.__learnLessonMap;
      const list = exit ? m.exits : m.nodes;
      const i = typeof key === "string" ? list.findIndex(x => exit ? x.href === key : x.id === key) : key;
      return exit ? m.getExitRect(i) : m.getNodeRect(i);
    }, { key, exit });
    if (!rect) throw new Error("星图缺少目标 " + key + " " + page.url());
    return rect;
  };
  async function point(action) {
    const r = await boundingBox();
    await page.mouse[action](r.x + r.width / 2, r.y + r.height / 2);
  }
  return { boundingBox, click: () => point("click"), hover: () => point("move") };
}

async function verifyIntegration(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(page.url() + " " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(30000);
  const go = path => page.goto(baseUrl + path);
  const test = (ok, msg) => check(engine, ok, msg);
  const visible = selector => page.locator(selector).first().isVisible();
  const count = selector => page.locator(selector).count();
  const click = selector => page.locator(selector).first().click();
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  try {
    // 记录解析正文时的第一组主题属性，避免最后的运行时补色掩盖早水合回归。
    await page.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (!document.querySelector(".site-bar")) return;
        window.earlyTheme = [document.body.dataset.palette, document.body.classList.contains("xa-night"),
          document.documentElement.dataset.style, !!window.LearnStore];
        observer.disconnect();
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    await go("/settings.html");
    await click('[data-sm="night"]');
    await click('[data-bind-night="astrolabe"]');
    await page.waitForSelector('body[data-palette="astrolabe"]');
    for (const style of ["editorial", "brutalist"]) {
      await click('[data-set-style="' + style + '"]');
      // 内联脚本在 DOMContentLoaded 时已水合，WebKit 后续的资源 load 不参与样式断言。
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.LearnStore && window.earlyTheme);
      const appearance = await page.evaluate(style => {
        const root = document.documentElement;
        const [palette, night, earlyStyle, late] = window.earlyTheme || [];
        const border = parseFloat(getComputedStyle(document.querySelector(".set-card")).borderTopWidth);
        return !late && palette === "astrolabe" && night && earlyStyle === style && root.dataset.style === style &&
          document.body.matches('body.xa.xa-night[data-palette="astrolabe"]') &&
          getComputedStyle(document.body).getPropertyValue("--bg").trim().toUpperCase() === "#0B0F20" &&
          (style === "brutalist" ? border >= 1.9 : border <= 1.6) &&
          root.dataset.motion === "off" && !root.matches(".is-theme-snap,[data-vt-radial],[data-vt-fade]");
      }, style);
      test(appearance, "天文星盘切换、早水合、减动或风格异常 " + style);
    }
    await click('[data-set-style="editorial"]');
    await click('[data-tab="plugins"]');
    await click('[data-pp="full"]');
    await page.evaluate(() => localStorage.setItem("learn.exam.ck.final", JSON.stringify({ ck1: true })));
    await go("/courses/cs201/exam-final.html");
    await click('[data-pane="p-check"]');
    const ck = page.locator('[data-ck="ck1"] input');
    test(!await ck.isChecked(), "旧期末 ck1 归属不明却计入 CS 201");
    await ck.check();
    await click('[data-pane="p-sprint"]');
    await click("#sp-start");
    test(await visible("#sp-choices button"), "全开模式未启用限时判型");
    await page.evaluate(() => window.LearnStore.setPlugins({ triage: false }));
    test(!await visible("#sp-panel") && !await count("#sp-choices button") && await visible("#sp-hint"),
      "关闭判型后计时题未清除或诊断树提示消失");
    await go("/courses/math206/exam-final.html");
    await click('[data-pane="p-check"]');
    test(!await ck.isChecked(), "CS 201 期末安检污染 MATH 206");
    await click('[data-ck="ck2"] input');
    await go("/courses/cs201/exam-final.html");
    test(await ck.isChecked() && !await page.isChecked('[data-ck="ck2"] input') && await page.evaluate(() =>
      JSON.parse(localStorage.getItem("learn.exam.ck.cs201.final")).ck1 &&
      JSON.parse(localStorage.getItem("learn.exam.ck.math206.final")).ck2), "跨课期末隔离或存储键错误");

    const lesson = "/courses/math105/ch7/7.1/index.html";
    await go(lesson);
    test(await visible('#mv-scroll[data-read-mode="starmap"] .lsm-canvas'), "桌面未默认节内星图");
    await click('[data-read-to="scroll"]');
    await click("[data-scratch-toggle]");
    await click("#btn-lesson-hub");
    await click("button[data-open-ask]");
    test(await visible(".scratch-fold.is-open") && await visible("#ask-drawer.is-open"), "草稿纸或追问未开启");
    await page.evaluate(() => window.LearnStore.setPlugins({ ask: false, scratch: false }));
    test(!await count("#ask-drawer.is-open,.scratch-fold.is-open"), "关闭插件后追问或草稿纸仍展开");

    await go("/courses/math105/ch2/2.2/index.html");
    await click("#btn-lesson-hub");
    await click("#btn-cloze");
    await page.keyboard.press("Escape");
    const formula = page.locator(".xa-theorem > .fx[data-cloze]").first();
    test(await formula.isVisible() && await formula.evaluate(el => {
      const mask = getComputedStyle(el, "::before");
      return mask.opacity === "1" && mask.backgroundImage.includes("gradient") && el.tabIndex === 0;
    }), "红板未覆盖定理公式");
    await formula.click();
    test(await formula.evaluate(el => el.classList.contains("is-peek")), "定理公式红膜不可揭开");
    await go("/settings.html");
    await click('[data-tab="plugins"]');
    await click('[data-pp="full"]');
    await click('#set-pl-purity');
    test(await page.evaluate(() => Object.values(window.LearnStore.getPlugins()).every(v => !v)), "纯净模式未关闭所有可选插件");
    await go(lesson);
    test(await page.evaluate(() => ["button[data-open-ask]", "[data-scratch-toggle]"].every(selector => {
      const buttons = [...document.querySelectorAll(selector)];
      return buttons.length && buttons.every(b => b.disabled && !b.getClientRects().length);
    })), "纯净模式仍可打开追问或草稿纸");
    await go("/courses/biol110/exam-final.html");
    await click('[data-pane="p-sprint"]');
    test(!await visible("#sp-panel") && await page.isDisabled("#sp-start") && await visible("#sp-hint"), "纯净模式仍可判型");
    await go("/settings.html");
    await click('[data-tab="plugins"]');
    await click('#set-pl-purity');
    await click('[data-pp="study"]');
    console.log("  已检验天文星盘双风格 / 早水合 / 减动 / 期末隔离 / 插件开关 / 红板");

    const course = "/courses/biol110/index.html";
    const first = mapCard(page, "biol110/w1/1.1");
    await go(course);
    await mapReady(page);
    test(await visible("#pane-atlas.is-on .sm-map") && (await mapNodes(page)).length === 29 && await noOverflow(),
      "桌面默认画布、节点数或宽度错误");
    await click('[data-am="compact"]');
    await page.waitForSelector("#pane-atlas[hidden]", { state: "attached" });
    test(await visible("#pane-ledger.is-on") && (await mapStats(page)).paused, "章节目录未暂停画布");
    await click('[data-am="atlas"]');
    await click(".sm-fog");
    test((await mapNodes(page)).some(n => n.hint) && await count(".sm-fog[aria-checked=true]"), "闯关迷雾未标注前置");
    await click(".sm-fog");
    await click("#cp-filter-btn");
    await click('[data-scope="midterm"]');
    test((await mapNodes(page)).filter(n => !n.hint && !n.muted).length === 17, "关闭迷雾或期中范围错误");
    await click('[data-scope="final"]');
    test(!(await mapNodes(page)).some(n => n.muted) && await count('.sm-filter[data-scope="final"][aria-pressed="true"]'), "期末考纲未恢复全图");

    await page.keyboard.press("Escape");
    // 真实按下节点拖动，检查相机跟手且没有误开浮卡。
    const box = await first.boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 32, y, { steps: 5 });
    await page.mouse.up();
    const moved = await first.boundingBox();
    test(Math.abs(moved.x - box.x - 32) < 2 && !await count(".sm-preview.sm-visible"), "画布拖拽位移或防误触异常");
    await click('.sm-zoom[aria-label="放大"]');
    const zoomed = await first.boundingBox();
    test(Math.abs(zoomed.width / box.width - 1.3) < .02, "相机缩放比例错误");
    test((await first.state()).progress === "0/4", "缺少概念块进度");
    await click('.sm-zoom[aria-label="缩小"]');
    await first.click();
    test(await visible(".sm-preview.sm-visible .sm-open") && await count(".sm-preview .sm-link") === 4, "§1.1 预览概念块错误");
    await click(".sm-preview .sm-link");
    await page.waitForURL("**/biol110/w1/1.1/index.html?node=themes");
    const current = () => page.getAttribute("#mv-scroll", "data-read-block");
    const units = "#lesson-blocks > .edge-unit";
    test(await current() === "themes" && await count(units + ":visible") === 2, "深链没有聚焦 §1.1 首块");
    const original = await page.locator(units).first().elementHandle();
    await click('[data-read-to="scroll"]');
    test(await count(units + ":visible") === 9 && !await visible(".read-step") && await visible(".read-exits"),
      "顺读未恢复全部正文和出口");
    await click('[data-read-to="starmap"]');
    await lessonCard(page, "themes").click();
    test(await original.evaluate(el => el === document.querySelector("#lesson-blocks > .edge-unit")) &&
      await visible(".read-sheet") && await count("#lesson-starmap-stage[inert]") === 1 &&
      Math.abs((await page.locator(".read-sheet").boundingBox()).width - 760) < 1, "精读切换重建正文、面板宽度或星图隔离异常");
    test(await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      try {
        Storage.prototype.setItem = function(key, value) {
          if (key === "learn.nodes.v1") throw new Error("模拟进度存储失败");
          return write.call(this, key, value);
        };
        document.querySelector("[data-read-next]").click();
        return !window.__learnLessonMap.nodes.some(n => n.lit) &&
          document.querySelector("#mv-scroll").dataset.readBlock === "themes";
      } finally {
        Storage.prototype.setItem = write;
      }
    }), "写入失败却点亮或跳过概念块");
    for (const [i, id] of ["themes", "organization", "reasoning", "inquiry-review"].entries()) {
      test(await current() === id, "聚焦步进位置错误 " + id);
      const last = id === "inquiry-review";
      test(await visible("[data-read-next]") === !last, "末节点应只保留点亮退回");
      await click(last ? "[data-read-return]" : "[data-read-next]");
      test(await litNodes(page) === i + 1, "点亮数量异常 " + id);
    }
    await lessonReady(page);
    test(await page.evaluate(() => ["w1/1.2", "w2/2.4"].every(path =>
      window.__learnLessonMap.exits.some(({ href }, i) => href.endsWith("/" + path + "/index.html") &&
        window.__learnLessonMap.getExitRect(i)?.width > 0)) &&
        window.LearnStore.getNode("biol110::node-themes-inquiry")?.status === "mastered" &&
        sessionStorage.getItem("learn.skillmap.justLit.biol110") === "biol110/w1/1.1"), "完成进度、下一跳或 justLit 写入失败");
    await click('[data-read-to="scroll"]');
    await click(".read-exit-head [data-href]");
    await page.waitForURL(baseUrl + course);
    await mapReady(page);
    test(await page.evaluate(() => {
      const m = window.__learnSkillMap, n = m.nodes.find(n => n.id === "biol110/w1/1.1");
      return n.current && n.state === "mastered" && !m.stats().animating && !sessionStorage.getItem("learn.skillmap.justLit.biol110");
    }),
      "返回未消费 justLit、点亮持久化或减动失败");
    await page.evaluate(() => {
      localStorage.setItem("learn.notes.v1", JSON.stringify({ "biol110/w1/1.1": { 0: { starred: true } } }));
      window.dispatchEvent(new CustomEvent("learn:notes", { detail: { lessonId: "biol110/w1/1.1" } }));
    });
    test((await first.state()).state === "review", "纸耳疑难没有刷新节点复盘状态");
    await go("/courses/biol110/w1/1.1/index.html?node=themes#card-4");
    test(await visible('#mv-scroll[data-read-mode="scroll"]') && await visible('.edge-unit[data-idx="4"]'), "#card-4 未优先于 ?node=themes");
    await click('[data-read-to="starmap"]');
    await page.evaluate(() => window.__learnJumpToAnchor("#card-2", true));
    test(await visible('#mv-scroll[data-read-mode="scroll"]') && await visible('.edge-unit[data-idx="2"]'), "同页搜索未显露隐藏块");
    await click('[data-read-to="scroll"]');
    await click(".read-hop");
    await page.waitForURL("**/biol110/w1/1.2/index.html");
    test(await page.evaluate(() => {
      const key = "biol110::node-carbs-lipids";
      const block = window.__learnLessonMap.nodes[0].id;
      window.LearnStore.upsertNode(key, { completedBlocks: [block] });
      return window.__learnLessonMap.nodes[0].lit;
    }), "同页 learn:nodes 事件未刷新概念块");

    await go("/courses/biol110/w2/2.1/index.html?node=fluidity");
    const figure = '[data-host-idx="2"][data-fig-preset="bio-membrane"]';
    const host = '.edge-unit[data-idx="2"]';
    test(await count(figure) === 1 && !await visible(figure) && !await visible(host), "非宿主块泄漏活模型");
    await click("[data-read-close]");
    await lessonCard(page, "tonicity").click();
    test(await visible(figure + " canvas") && await visible(host), "宿主块未携带活模型");
    await click("[data-read-close]");
    await lessonCard(page, "pumps").click();
    test(!await visible(figure) && !await visible(host), "离开宿主块后模型仍可见");
    const sheet = "#mv-print .a4-sheet";
    const printText = await page.locator(sheet).textContent();
    const totalUnits = await count(units);
    await page.emulateMedia({ media: "print" });
    test(totalUnits > 0 && await count(units + ":visible") === totalUnits && !await visible("#lesson-starmap-stage") &&
      !await visible(sheet) && await page.evaluate(() => getComputedStyle(document.body).backgroundColor === "rgb(255, 255, 255)"),
      "星图直接打印未还原全部正文或白底");
    await page.emulateMedia({ media: "screen" });
    test(!await visible('[data-mv-view="print"]'), "单节点精读误显整节 A4 按钮");
    await click("[data-read-close]");
    await click("#btn-lesson-hub");
    await click('[data-mv-view="print"]');
    await page.emulateMedia({ media: "print" });
    test(!await visible("#mv-scroll") && await visible(sheet) && await count(sheet + " .a4-block:visible") === 6,
      "聚焦态 A4 打印缺块或混入正文");
    await page.emulateMedia({ media: "screen" });
    await click('[data-mv-view="scroll"]');
    await click('[data-read-to="scroll"]');
    await click("#btn-lesson-hub");
    await click('[data-mv-view="print"]');
    test(await visible(sheet) && await page.locator(sheet).textContent() === printText, "聚焦与顺读 A4 内容不一致");
    console.log("  已检验桌面画布 / 迷雾与考纲 / 拖放缩放 / 预览 / 点亮往返 / 双模式 / 搜索 / 活模型 / A4");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => sessionStorage.removeItem("learn.skillmap.state.biol110.v1"));
    await go(course);
    test(await visible("#pane-ledger.is-on .cp-entry") && !await count(".sm-map") && await noOverflow(),
      "手机未默认目录或页面横溢");
    await click('[data-am="atlas"]');
    await click(".sm-fit");
    await mapReady(page);
    test(await visible(".sm-map") && await noOverflow() && await page.evaluate(() => {
      const stage = document.querySelector(".sm-stage").getBoundingClientRect();
      const world = window.__learnSkillMap.world;
      return world.width > 0 && world.height > 0 && world.left >= stage.left - 1 && world.top >= stage.top - 1 &&
        world.right <= stage.right + 1 && world.bottom <= stage.bottom + 1;
    }), "手机全图居中越界");
    await click('[data-am="compact"]');
    await page.waitForSelector("#pane-atlas[hidden]", { state: "attached" });
    test((await mapStats(page)).paused && await noOverflow() &&
      await visible('[data-am="compact"][aria-pressed="true"]'), "切回目录未休眠或横溢");
    console.log("  已检验手机目录 / 全屏画布 / 全图含容 / 切回目录");
  } finally {
    test(!errors.length, "整合用例页面或控制台报错 " + errors.join(" | "));
    await ctx.close();
  }
}

async function verifyPersistence(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  ctx.setDefaultTimeout(8000);
  ctx.setDefaultNavigationTimeout(30000);
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(p.url() + " " + e.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  });
  const test = (ok, msg) => check(engine, ok, msg);
  try {
    const [a, b] = await Promise.all([ctx.newPage(), ctx.newPage()]);
    const bio = baseUrl + "/courses/biol110/";
    const final = bio + "exam-final.html";
    // B 的界面刻意停在旧快照。A 的 evaluate 返回并不保证 B 已能读到同一份存储。
    await b.addInitScript(() => {
      window.addEventListener("storage", e => e.stopImmediatePropagation(), true);
    });
    // 只等待接收端的输入数据，不派发事件、不刷新界面，也不重试任何编辑或清理操作。
    const examStorage = expected => {
      const read = key => JSON.parse(localStorage.getItem(key));
      const drafts = read("learn.exam.grd.biol110.final");
      const checks = read("learn.exam.ck.biol110.final");
      const weak = read("learn.exam.weak.biol110.final") || [];
      const ledger = read("learn.ledger.v1");
      const state = {
        draft1: drafts?.["bio-fn-1"] ?? null, draft2: drafts?.["bio-fn-2"] ?? null,
        fck1: checks?.fck1 ?? null, fck2: checks?.fck2 ?? null,
        weak1: weak.filter(w => w.id === "bio-fn-sp-1").length,
        weak2: weak.filter(w => w.id === "bio-fn-sp-2").length,
        ledger1: ledger?.["biol110/exam-final::bio-fn-sp-1"]?.state ?? null,
        ledger2: ledger?.["biol110/exam-final::bio-fn-sp-2"]?.state ?? null,
        code1: read("learn.exam.code.cs201.final")?.["cs-f-code-1"] ?? null,
      };
      return expected ? Object.entries(expected).every(([k, v]) => state[k] === v) : state;
    };
    async function waitForReplica(expected) {
      try {
        await b.waitForFunction(examStorage, expected, { polling: 25 });
      } catch (cause) {
        const snapshots = { expected, a: await a.evaluate(examStorage), b: await b.evaluate(examStorage) };
        throw new Error(`[${engine}] 考试跨页存储同步失败 ${JSON.stringify(snapshots)}`, { cause });
      }
    }
    await Promise.all([a.goto(final), b.goto(final)]);
    const writeExam = (page, n) => page.evaluate(n => {
      const ta = document.querySelector('[data-gta="bio-fn-' + n + '"]');
      ta.value = "draft " + n;
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      document.querySelector('[data-ck="fck' + n + '"] input').click();
    }, n);
    await writeExam(a, 1);
    await waitForReplica({ draft1: "draft 1", fck1: true });
    test(await b.evaluate(() => !document.querySelector('[data-gta="bio-fn-1"]').value &&
      !document.querySelector('[data-ck="fck1"] input').checked), "B 页签未保留旧草稿和自检视图");
    await writeExam(b, 2);
    await a.waitForFunction(() => document.querySelector('[data-gta="bio-fn-2"]').value === "draft 2" &&
      document.querySelector('[data-ck="fck2"] input').checked);
    await a.bringToFront();
    await a.evaluate(() => window.LearnStore.setPlugins({ triage: true }));
    await a.click('[data-pane="p-sprint"]');
    await a.click("#sp-start");
    await a.click('#sp-choices [data-opt="1"]');
    const weakBtn = '[data-del-weak="bio-fn-sp-1"]';
    test(await a.locator(weakBtn).count() === 1 && !await b.locator(weakBtn).count(), "未构造出两页签薄弱清单差异");
    await a.evaluate(() => {
      const key = "learn.exam.weak.biol110.final";
      const list = JSON.parse(localStorage.getItem(key));
      list.push({ id: "bio-fn-sp-2", fresh: true });
      localStorage.setItem(key, JSON.stringify(list));
      window.LearnStore.upsertLedger({ key: "biol110/exam-final::bio-fn-sp-2", kind: "triage", state: "ok" });
    });
    await waitForReplica({ weak1: 1, weak2: 1, ledger1: "pit", ledger2: "ok" });
    test(!await b.locator('[data-del-weak^="bio-fn-sp-"]').count(), "B 页签的薄弱清单在清理前已刷新");
    await b.evaluate(() => document.querySelector("#clear-weak").click());
    await b.reload();
    const dom = await b.evaluate(() => ({
      draft1: document.querySelector('[data-gta="bio-fn-1"]').value,
      draft2: document.querySelector('[data-gta="bio-fn-2"]').value,
      fck1: document.querySelector('[data-ck="fck1"] input').checked,
      fck2: document.querySelector('[data-ck="fck2"] input').checked,
      weak1: document.querySelectorAll('[data-del-weak="bio-fn-sp-1"]').length,
      weak2: document.querySelectorAll('[data-del-weak="bio-fn-sp-2"]').length,
    }));
    const stored = await b.evaluate(examStorage);
    const expected = { draft1: "draft 1", draft2: "draft 2", fck1: true, fck2: true, weak1: 1, weak2: 0 };
    const mismatches = Object.keys(expected).filter(k => dom[k] !== expected[k] || stored[k] !== expected[k]);
    test(!mismatches.length, "旧页签覆盖草稿、自检进度或误清未掌握项 " +
      JSON.stringify({ mismatches, expected, dom, stored }));
    await b.evaluate(() => {
      const key = "learn.exam.weak.biol110.final";
      const list = JSON.parse(localStorage.getItem(key));
      Object.assign(list.find(w => w.id === "bio-fn-sp-1"), { ans: "<i>伪答案</i>", reason: "伪解析", sec: "伪节号" });
      localStorage.setItem(key, JSON.stringify(list));
      window.dispatchEvent(new Event("pageshow"));
    });
    const weakText = await b.locator("#weak-list").textContent();
    test(weakText.includes("18%") && !/伪答案|伪解析|伪节号/.test(weakText), "薄弱清单未使用可信题库");
    await b.bringToFront();
    await b.click('[data-pane="p-check"]');
    await b.evaluate(() => {
      const set = Storage.prototype.setItem;
      window.ledgerEvents = 0;
      document.addEventListener("learn:ledger", () => window.ledgerEvents++);
      Storage.prototype.setItem = function(k, v) {
        if (k === "learn.ledger.v1") throw new DOMException("Full", "QuotaExceededError");
        return set.call(this, k, v);
      };
    });
    await b.click(weakBtn);
    test(await b.locator(weakBtn).count() === 1 && await b.evaluate(() =>
      window.ledgerEvents === 0 && document.querySelector(".lab-toast")?.textContent.includes("账本未保存")),
      "账本写入超额仍通知成功、移除错题或未提示");
    await b.reload();
    const ledgerKey = "biol110/exam-final::bio-fn-sp-1";
    test(await b.evaluate(k => window.LearnStore.getLedger()[k]?.state === "pit", ledgerKey) &&
      await b.locator(weakBtn).count() === 1, "写失败后重载未保留错题与 pit");
    const ledger = await b.evaluate(() => {
      const old = localStorage.getItem("learn.ledger.v1");
      localStorage.setItem("learn.ledger.v1", "{broken");
      return old;
    });
    await b.click('[data-pane="p-check"]');
    await b.click(weakBtn);
    test(await b.evaluate(key => window.LearnStore.upsertLedger({ key, state: "ok" }).ok === false &&
      localStorage.getItem("learn.ledger.v1") === "{broken" &&
      document.querySelector(".lab-toast")?.textContent.includes("读取失败"), ledgerKey) &&
      await b.locator(weakBtn).count() === 1, "损坏账本被覆盖或错题丢失");
    await b.evaluate(raw => localStorage.setItem("learn.ledger.v1", raw), ledger);
    await b.click(weakBtn);
    test(!await b.locator(weakBtn).count() && await b.evaluate(k => window.LearnStore.getLedger()[k]?.state === "ok", ledgerKey),
      "恢复可写后重试未完成记账和移除");

    const cs = baseUrl + "/courses/cs201/exam-final.html#p-coding";
    await Promise.all([a.goto(cs), b.goto(cs)]);
    await a.fill('[data-ced="cs-f-code-1"]', "first");
    await waitForReplica({ code1: "first" });
    await b.fill('[data-ced="cs-f-code-2"]', "second");
    await a.waitForFunction(() => document.querySelector('[data-ced="cs-f-code-2"]').value === "second");
    await b.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    test(await b.inputValue('[data-ced="cs-f-code-1"]') === "first", "编程草稿未合并或 pageshow 未刷新");
    await b.click('[data-c-reset="cs-f-code-2"]');
    test(await b.evaluate(() => {
      const drafts = JSON.parse(localStorage.getItem("learn.exam.code.cs201.final"));
      return drafts["cs-f-code-1"] === "first" && !("cs-f-code-2" in drafts);
    }), "重置编程模板误删其他题草稿");
    await b.close();

    const lesson = bio + "w1/1.1/index.html?node=themes";
    const key = "biol110::node-themes-inquiry";
    await a.goto(lesson);
    const visit = await a.evaluate(k => window.LearnStore.getNode(k), key);
    const backup = { key, courseId: "biol110", nodeId: "themes-inquiry", status: "mastered",
      completedBlocks: ["themes", "organization", "reasoning", "inquiry-review"], visitedAt: 10, updatedAt: 20 };
    await a.goto(baseUrl + "/settings.html");
    await a.click('[data-tab="data"]');
    const restore = async data => {
      await a.fill("#set-json-io", JSON.stringify(data));
      await waitForBackupImport(a);
      return a.locator(".lab-toast").textContent();
    };
    const summary = await restore({ nodes: { [key]: backup }, reading: { fs: "<i>sample</i>" } });
    const restored = await a.evaluate(k => window.LearnStore.getNode(k), key);
    test(visit.visitedAt > 20 && restored.status === "mastered" && restored.completedBlocks.length === 4 &&
      restored.visitedAt === visit.visitedAt && summary.includes("节点更新 1"), "访问时间压过旧备份的有效掌握进度");
    test(!await a.locator("#data-kv-grid i").count() && (await a.locator("#data-kv-grid").textContent()).includes("<i>sample</i>"),
      "导入排版没有按纯文本显示");
    const report = await restore({ reading: { fs: "16px" }, nodes: { bad: {},
      [key]: { ...backup, status: "learning", completedBlocks: ["themes"], updatedAt: 15 } } });
    test(report === await a.locator("#import-result").textContent() &&
      report.includes("跳过相同或无效记录 1") && report.includes("冲突保留本地进度 1") &&
      await a.evaluate(k => window.LearnStore.getNode(k).status === "mastered", key), "节点冲突与跳过数量报告错误");
    await a.evaluate(k => window.LearnStore.upsertNode(k, { deletedAt: Date.now() }), key);
    await a.goto(lesson);
    test(!await litNodes(a), "仅访问就复活已删除的节点");
    await a.click("[data-read-next]");
    test(await a.evaluate(k => {
      const rec = window.LearnStore.getNode(k);
      return !("deletedAt" in rec) && rec.status === "learning" && rec.completedBlocks.join() === "themes";
    }, key), "显式重新学习未清除墓碑或沿用了旧块进度");
    await a.goto(bio + "index.html");
    test(await a.evaluate(() => {
      const button = document.querySelector("#r-pl-list button[data-pl]:enabled");
      const before = button.getAttribute("aria-checked");
      const set = Storage.prototype.setItem;
      try {
        Storage.prototype.setItem = function(k, v) {
          if (k === "learn-plugins-v2.biol110") throw new DOMException("Full", "QuotaExceededError");
          return set.call(this, k, v);
        };
        button.click();
        return button.isConnected && button.getAttribute("aria-checked") === before &&
          document.querySelector("#cp-error")?.textContent.includes("设置未保存");
      } finally { Storage.prototype.setItem = set; }
    }), "课程页插件保存失败仍显示成功");
    console.log("  已检验考试多页签 / 账本超额、损坏与重试 / 备份恢复、冲突与重学 / 导入文本与插件失败");
  } finally {
    test(!errors.length, "持久化回归页面异常 " + errors.join(" | "));
    await ctx.close();
  }
}

// 读取与 Path2D 共用的路径字符串，在脱离文档的几何对象上独立采样。
function checkLessonWires() {
  const m = window.__learnLessonMap;
  const canvas = document.querySelector(".lsm-canvas").getBoundingClientRect();
  const cards = m.nodes.map((_, i) => m.getNodeRect(i)).concat(m.exits.map((_, i) => m.getExitRect(i)));
  if (!m.nodes.length || m.edges.length !== cards.length - 1) return false;
  return m.edges.every(({ from, to, d }, i) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    const length = path.getTotalLength();
    if (!length || to !== i + 1 || from !== Math.min(i, m.nodes.length - 1)) return false;
    for (let s = 0; s <= length; s = Math.min(length, s + .25)) {
      const p = path.getPointAtLength(s);
      const x = canvas.x + m.tx + p.x * m.scale, y = canvas.y + m.ty + p.y * m.scale;
      const port = s === 0 ? cards[from] : s === length ? cards[to] : null;
      if (port && Math.hypot(x - (s === 0 ? port.right : port.left), y - port.top - port.height / 2) > .5) return false;
      if (cards.some((r, j) => j !== from && j !== to && x > r.left && x < r.right && y > r.top && y < r.bottom)) return false;
      if (s === length) break;
    }
    return true;
  });
}

// 从原始边分别求祖先和后继，独立验证聚光层次。祖先的其他下游不属于本链。
async function checkSpotlight(page, engine, { nodes, edges }, id, action) {
  const direct = new Set([id]), related = new Set();
  for (const [start, end] of [["from", "to"], ["to", "from"]]) {
    const reach = new Set([id]);
    for (const source of reach) {
      related.add(source);
      for (const edge of edges.filter(e => e[start] === source)) {
        if (source === id) direct.add(edge[end]);
        reach.add(edge[end]);
      }
    }
  }
  const opacity = Object.fromEntries((await mapNodes(page)).map(n => [n.id, n.opacity]));
  const wrong = nodes.filter(({ id }) => !(direct.has(id) ? opacity[id] === 1 :
    related.has(id) ? opacity[id] >= .30 && opacity[id] <= .45 : opacity[id] <= .20));
  check(engine, direct.size > 1 && related.size > direct.size && related.size < nodes.length && !wrong.length,
    action + "聚光层次错误 " + wrong.map(n => n.id + "=" + opacity[n.id]));
}

async function checkCanvasBounds(page, engine) {
  const camera = () => page.evaluate(() => window.__learnSkillMap.camera);
  const mini = page.locator(".sm-mini");
  await mapReady(page);
  const course = page.url();
  for (const exam of ["midterm", "final"]) {
    const box = await page.evaluate(id => window.__learnSkillMap.getExamRect(id), exam);
    const x = box.x + box.width / 2, y = box.y + box.height + 150;
    check(engine, box.height > 0 && box.height <= 44 && await page.evaluate(({ x, y }) =>
      document.elementFromPoint(x, y)?.matches(".sm-canvas"), { x, y }), exam + " 冲刺热区覆盖虚线");
    await page.mouse.click(x, y);
    check(engine, page.url() === course, exam + " 点击虚线误跳转");
    const before = await camera();
    await page.mouse.down();
    await page.mouse.move(x - 28, y, { steps: 4 });
    await page.mouse.up();
    check(engine, Math.abs((await camera()).tx - before.tx + 28) < 2 && page.url() === course,
      exam + " 虚线未透传画布拖动");
    await page.mouse.click(x - 28, box.y + box.height / 2);
    await page.waitForURL("**/exam-" + exam + ".html");
    await page.goto(course);
    await mapReady(page);
  }
  // 通过真实缩放按钮抵达两端，在小地图四角定位，按描边外缘计算四边净距。
  for (const [label, target] of [["缩小", "2%"], ["放大", "280%"]]) {
    await page.locator('.sm-zoom[aria-label="' + label + '"]').evaluate(btn => {
      for (let i = 0; i < 25; i++) btn.click();
    });
    await page.waitForFunction(target => document.querySelector(".sm-scale").textContent === target, target);
    check(engine, await page.textContent(".sm-scale") === target, "相机未到达 " + target);
    const rect = await mini.boundingBox();
    const positions = new Set();
    for (const dx of [5, rect.width - 5]) for (const dy of [5, rect.height - 5]) {
      await page.mouse.click(rect.x + dx, rect.y + dy);
      positions.add(JSON.stringify(await camera()));
      const gaps = await mini.evaluate(el => {
        const win = el.querySelector(".sm-window");
        const box = el.getBoundingClientRect(), view = win.getBoundingClientRect();
        const half = parseFloat(getComputedStyle(win).strokeWidth) / 2;
        if (half <= 0 || view.width < 9 || view.height < 9) return [];
        return [view.left - box.left - el.clientLeft, view.top - box.top - el.clientTop,
          box.left + el.clientLeft + el.clientWidth - view.right, box.top + el.clientTop + el.clientHeight - view.bottom]
          .map(n => n - half);
      });
      check(engine, gaps.length === 4 && gaps.every(n => n >= 8), target + " 小地图描边越界 " + gaps);
    }
    check(engine, positions.size === 4, target + " 四角平移未生效");
    await page.mouse.move(rect.x + 25, rect.y + 25);
    await page.mouse.down();
    const start = await camera();
    await page.mouse.move(rect.x + 52, rect.y + 32, { steps: 3 });
    await page.mouse.up();
    const end = await camera();
    check(engine, end.tx < start.tx && end.ty < start.ty && end.scale === start.scale, "小地图拖动未同步相机");
  }
}

// Poppler 输出较大，异步收集，避免阻塞本地 HTTP 和其他页签的 Playwright 事件。
const runTool = promisify(execFile);
async function poppler(tool, args, input) {
  const task = runTool(tool, [...args, "-"], { encoding: "buffer", maxBuffer: 32 << 20, windowsHide: true });
  task.child.stdin.end(input);
  return (await task).stdout;
}

// 先原生打印，避免先模拟 print 或进入顺读把隐藏画布预热。
// 正本与摘掉目录的对照本逐像素比较，能识别文本仍在、但被固定抽屉遮住的情况。
async function checkPrintedPDF(page, label, hasFigure) {
  const pdf = await page.pdf({ format: "A4" });
  if (process.env.E2E_PDF_DIR) {
    fs.mkdirSync(process.env.E2E_PDF_DIR, { recursive: true });
    fs.writeFileSync(path.join(process.env.E2E_PDF_DIR, label + ".pdf"), pdf);
  }
  const render = input => poppler("pdftoppm", ["-gray", "-scale-to", "480"], input);
  const pixels = await render(pdf);
  const pages = pixels.toString("latin1").match(/P5\s+\d+ \d+\s+255\s/g)?.length || 0;
  check("chromium", pages >= 2, label + " 未产生多页 A4");
  const drawer = await page.locator("#course-side-drawer").elementHandle();
  const marker = await drawer.evaluateHandle(el => {
    const placeholder = document.createComment("drawer");
    el.replaceWith(placeholder);
    return placeholder;
  });
  try {
    const reference = await page.pdf({ format: "A4" });
    check("chromium", pixels.equals(await render(reference)), label + " 目录影响了实际打印像素");
  } finally {
    await marker.evaluate((placeholder, el) => placeholder.replaceWith(el), drawer);
  }
  let ink = 0;
  if (hasFigure) {
    // Chrome 在打印期间同步重画时可直接输出矢量路径。另印一份保留布局但
    // 隐去画布的对照，确认真实纸面上有图，兼容矢量和位图两种输出。
    const hide = await page.addStyleTag({ content: "@media print{[data-fig-canvas]{visibility:hidden!important}}" });
    const blank = await render(await page.pdf({ format: "A4" }));
    await hide.evaluate(el => el.remove());
    if (blank.length === pixels.length) {
      for (let i = 0; i < pixels.length; i++) if (Math.abs(pixels[i] - blank[i]) > 10) ink++;
    }
    check("chromium", ink > 300, label + " 纸面活图缺失，差异像素 " + ink);
    const images = (await poppler("pdfimages", ["-list"], pdf)).toString().trim().split(/\r?\n/);
    for (const line of images) {
      const [, , type, w, h] = line.trim().split(/\s+/);
      if (type === "image") check("chromium", Number(w) > 32 || Number(h) > 32, label + " PDF 存在低分辨率色块 " + line);
    }
  }
  console.log("  Chrome PDF " + label + " · " + pages + " 页渲染比对" + (hasFigure ? " · 活图差异像素 " + ink : ""));
}

async function verifyColdPrint(browser, engine) {
  const cases = [
    ["math105/ch7/7.1", "starmap"], ["math105/ch9/9.2", "node", "euler"],
    ["biol110/w2/2.1", "starmap", "bio-membrane"], ["math105/ch5/5.1", "starmap", "riemann"],
  ];
  if (!ci) cases.push(
    ["math105/ch7/7.1", "print"], ["math105/ch9/9.2", "starmap", "euler"],
    ["biol110/w2/2.1", "node", "bio-membrane"], ["math105/ch9/9.3", "starmap", "orthogonal"],
  );
  for (const [id, mode, preset] of cases) {
    const ctx = await browser.newContext({ viewport: { width: 794, height: 1123 }, reducedMotion: "reduce" });
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    const label = id.split("/").at(-1) + "-" + mode;
    const test = (ok, msg) => check(engine, ok, label + " " + msg);
    const state = () => page.evaluate(() => JSON.stringify([document.querySelector(".mv-pane.is-on").id,
      document.querySelector("#mv-scroll").dataset.readMode, document.querySelector("#mv-scroll").dataset.readBlock,
      localStorage.getItem("learn.nodes.v1"), localStorage.getItem("learn-read-mode")]));
    try {
      await page.goto(baseUrl + "/courses/" + id + "/index.html");
      test(await page.isVisible('#mv-scroll[data-read-mode="starmap"] .lsm-canvas'), "未冷启在星图");
      if (mode === "node") await lessonCard(page).click();
      if (mode === "print") { await page.click("#btn-lesson-hub"); await page.click('[data-mv-view="print"]'); }
      const prior = await state();
      if (preset) {
        test(!await page.isVisible("[data-fig-canvas]") && await page.isVisible(
          '#mv-scroll[data-read-mode="' + mode + '"]'), "冷启时提前显露了活图");
        test(await page.locator("[data-fig-canvas]").evaluateAll(list => list.length &&
          list.every(cv => cv.width >= 300 && cv.height >= 180)), "隐藏宿主首帧分辨率不足");
      }
      if (engine === "chromium") await checkPrintedPDF(page, label, !!preset);
      await page.emulateMedia({ media: "print" });
      test(await page.evaluate(() => innerWidth === 794 &&
        ["#course-side-drawer", ".side-edge-zone", ".side-drawer-bd", "#btn-side-handle", "#btn-side-close"].every(sel => {
          const s = getComputedStyle(document.querySelector(sel));
          return s.display === "none" && s.visibility === "hidden";
        })), "打印目录或控件仍占位");
      test(await page.isVisible(mode === "print" ? "#mv-print .a4-sheet" : "#lesson-blocks .edge-unit"), "打印内容为空");
      if (preset) {
        await page.waitForFunction(() => [...document.querySelectorAll("[data-fig-canvas]")].every(cv =>
          cv.clientWidth && Math.abs(cv.clientWidth - cv.width) <= 1 && Math.abs(cv.clientHeight - cv.height) <= 1));
        const figures = await page.locator("[data-fig-canvas]").evaluateAll(list => list.map(cv => {
          const rgba = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
          const pixels = new Uint32Array(rgba.buffer);
          return { type: cv.closest("[data-fig-preset]").dataset.figPreset, w: cv.width, h: cv.height,
            colored: pixels.some(value => value !== pixels[0]) };
        }));
        test(figures.some(f => f.type === preset) && figures.every(f => f.w === 742 && f.h === 256 && f.colored),
          "活图尺寸或图形内容异常 " + JSON.stringify(figures));
        console.log("  " + label + " · 冷启打印 " + JSON.stringify(figures));
      }
      await page.emulateMedia({ media: "screen" });
      test(await state() === prior && !await page.isVisible("[data-fig-canvas]"), "打印后阅读模式、宿主或学习进度变化");
    } finally {
      test(!errors.length, errors.join(" | "));
      await ctx.close();
    }
  }
}

async function verifyMapAndReader(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const page = await ctx.newPage(), errors = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", e => errors.push(page.url() + " " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const test = (ok, msg) => check(engine, ok, msg);
  const go = id => page.goto(baseUrl + "/courses/" + id + "/index.html");
  const card = id => mapCard(page, id);
  const setPalette = async id => {
    await page.evaluate(id => window.__labSetPalette(id), id);
    await page.waitForFunction(id => document.body.dataset.palette === id, id);
  };
  const mode = async name => test(await page.evaluate(name => {
    const shown = sel => !!document.querySelector(sel)?.getClientRects().length;
    return document.querySelector("#mv-scroll").dataset.readMode === name &&
      [".scroll-ribbon-wrap", ".rail", "#stage-list-desk"].every(sel => shown(sel) === (name === "scroll")) &&
      !shown(".mob-stage-bar") && !shown("#mob-pct-num") &&
      shown("#lesson-starmap-stage") === (name === "starmap") && shown(".read-sheet") === (name !== "starmap");
  }, name), name + " 正文、百分比或阶段航图显隐异常");
  try {
    for (const [id, entry] of Object.entries({ biol110: "1.1", cs201: "1.1", math206: "0.0", math105: "2.1" })) {
      await go(id);
      const { nodes, edges } = readGraph(id);
      if (id === "biol110") {
        const origin = "biol110/w1/1.2";
        await card(origin).hover();
        await checkSpotlight(page, engine, { nodes, edges }, origin, "悬停");
        await card(origin).click();
        await page.mouse.move(1, 1);
        await checkSpotlight(page, engine, { nodes, edges }, origin, "选中");
        await card(origin).hover();
        const escape = async () => {
          await page.keyboard.press("Escape");
          test(await page.evaluate(() => document.activeElement.matches(".sm-canvas") &&
            !document.querySelector(".sm-preview.sm-visible") && !window.__learnSkillMap.nodes.some(n => n.level || n.current)),
          "Esc 未还焦或残留鼠标、键盘聚光");
        };
        await escape();
        test((await mapStats(page)).cursor === origin && await page.isVisible(".sm-canvas:hover:focus"), "静止鼠标 Esc 未还焦原卡");
        await page.mouse.move(1, 1);
        await card(origin).hover();
        await checkSpotlight(page, engine, { nodes, edges }, origin, "重新悬停");
        await page.mouse.move(1, 1);
        await page.keyboard.press("ArrowRight");
        test((await mapNodes(page)).some(n => n.level === "self"), "方向键未恢复聚光");
        await escape();
        await page.keyboard.press("Enter");
        test(await page.isVisible(".sm-preview.sm-visible"), "键盘回焦后不能再次打开预览");
        await escape();
        await page.focus(".sm-fit");
        await page.keyboard.press("Tab");
        test(await page.isVisible(".sm-canvas:focus") && !!await page.textContent(".sm-live"), "Tab 未进入画布或缺少朗读状态");
        await page.keyboard.press("0");
        const initial = await page.evaluate(() => window.__learnSkillMap.scale);
        await page.keyboard.press("=");
        test(await page.evaluate(s => window.__learnSkillMap.scale > s, initial), "键盘放大无效");
        await page.keyboard.press("-");
        test(await page.evaluate(s => Math.abs(window.__learnSkillMap.scale - s) < .001, initial), "键盘缩小漂移");
        await page.keyboard.press("Escape");
      }
      if (await page.getAttribute(".sm-fog", "aria-checked") !== "true") await page.click(".sm-fog");
      const unlocked = (await mapNodes(page)).filter(n => !n.hint).map(n => n.id);
      test(unlocked.length === 1 && unlocked[0] === nodes.find(n => n.secId === entry).id &&
        (await mapNodes(page)).filter(n => n.hint).length === nodes.length - 1, id + " 空进度迷雾入口错误 " + unlocked);
      if (id !== "biol110") continue;
      const labs = nodes.filter(n => n.kind === "lab");
      test(labs.length === 5, "BIOL 110 实验数量错误");
      for (const lab of labs) {
        const source = edges.filter(e => e.to === lab.id && ["prereq", "lab"].includes(e.type)).map(e => e.from);
        await page.keyboard.press("/");
        await page.fill(".sm-search input", lab.secId);
        await page.press(".sm-search input", "Enter");
        const links = page.locator(".sm-preview.sm-visible [data-prereq]");
        const listed = await links.evaluateAll(els => els.map(el => [el.dataset.prereq, el.firstElementChild.textContent]));
        test(source.length > 0 && (await card(lab.id).state()).hint.includes("先掌握 " + source.length + " 个前置") &&
          listed.length === source.length && source.every(key => listed.some(([id, title]) =>
            id === key && title === nodes.find(n => n.id === key).shortTitle)), lab.id + " 实验锁定与预览前置不符 " + listed);
        await links.first().click();
        test((await mapStats(page)).cursor === listed[0][0] && await page.isVisible(".sm-canvas:focus"), lab.id + " 前置未回焦来源");
      }
      await page.click(".sm-fog");
      await page.click(".sm-fit");
      await checkCanvasBounds(page, engine);
    }
    console.log("  已检验悬停与选中聚光 / 冲刺虚线点击和拖动 / 极限缩放四角 / 四课唯一入口与五个 Lab 前置");

    await page.goto(baseUrl + "/index.html");
    await page.setViewportSize({ width: 834, height: 1112 });
    for (const id of ["paper", "astrolabe"]) {
      await setPalette(id);
      test(await page.locator(".ex-canvas-stage").evaluate(el => el.offsetWidth > 0 &&
        [el, el.closest(".stage-exhibit")].every(n => [null, "::before", "::after"].every(p =>
          !/linear-gradient|url\(/.test(getComputedStyle(n, p).backgroundImage)))), id + " 首页学科展台仍有网格");
    }
    for (const [width, height] of [[1440, 900], [1024, 768], [834, 1112], [390, 844]]) {
      await page.setViewportSize({ width, height });
      for (const id of ["biol110", "cs201", "math105", "math206"]) {
        await page.click('#ex-rail [data-cid="' + id + '"]');
        await page.waitForFunction(id => new URL(document.querySelector(".ex-cta-primary").getAttribute("data-href") || "", document.baseURI).href.includes("/courses/" + id + "/"), id);
        const ok = await page.evaluate(() => {
          const canvas = document.querySelector("#ex-canvas");
          const art = canvas.getBoundingClientRect(), copy = document.querySelector("#ex-copy").getBoundingClientRect();
          const top = document.querySelector(".site-bar");
          const dial = document.querySelector("#ex-dial").getBoundingClientRect();
          const separate = r => art.left >= r.right || art.right <= r.left || art.bottom <= r.top || art.top >= r.bottom;
          // 手机恢复旧版的右上水印。只能在文字背后显影，不得挤走课程轨或拦截续读。
          const layer = getComputedStyle(canvas.parentElement);
          const fits = innerWidth > 640 ? art.width >= 290 && separate(copy) && dial.width > 0 :
            dial.height === 0 && document.querySelector(".vernier-bay").getBoundingClientRect().top - copy.bottom <= 24 &&
            art.width >= 200 && art.width < copy.width && art.left > copy.left && art.top < copy.top &&
            layer.position === "absolute" && layer.maskImage !== "none" && getComputedStyle(canvas).pointerEvents === "none" &&
            document.querySelector("#ex-rail").getBoundingClientRect().bottom + scrollY <= innerHeight;
          return !/2026\s*秋/.test(document.body.innerText) && fits && Math.abs(art.width / art.height - 15 / 8) < .01 &&
            art.left >= 0 && art.right <= innerWidth && separate(dial) && copy.width > 0 && copy.height > 0 &&
            top.scrollWidth <= top.clientWidth && document.documentElement.scrollWidth <= innerWidth &&
            ![...document.querySelectorAll("#hf-coord,#ex-hud-code,#band-stat,.ex-kicker,.ex-tagline")].some(el => el.textContent.includes("·")) &&
            !/linear-gradient|url\(/.test(getComputedStyle(canvas.parentElement).backgroundImage);
        });
        test(ok, id + " " + width + " 展台画幅、文案、顶栏或横向溢出异常");
      }
    }
    await page.setViewportSize({ width: 834, height: 1112 });
    for (const lesson of ["math206/w3/3.3", "math206/w2/2.2"]) {
      await go(lesson);
      await lessonCard(page, 2).hover();
      test(await page.evaluate(() => window.__learnLessonMap.nodes.length === 3) && await page.evaluate(checkLessonWires),
        lesson + " 平板三节点星图端口或非端点碰撞");
    }
    console.log("  已检验鼠标与键盘 Esc / 四尺寸四课展台与两节三节点出口");
    await page.setViewportSize({ width: 1280, height: 800 });
    const lesson = "math105/ch7/7.1";
    await go(lesson);
    await mode("starmap");
    test(await page.evaluate(() => {
      const rect = sel => document.querySelector(sel).getBoundingClientRect();
      const stage = rect("#lesson-starmap-stage"), head = rect(".read-banner h1");
      const sw = rect("#sec-topbar-slot #sec-view-switch"), hub = rect("#btn-lesson-hub");
      const buttons = [...document.querySelectorAll("#sec-view-switch button")].filter(n => n.offsetWidth);
      return stage.left === 0 && stage.width >= innerWidth - 1 && stage.bottom >= innerHeight - 1 &&
        Math.abs(stage.top - rect(".site-bar").bottom) < 1 && head.left < innerWidth * .12 && head.top < innerHeight / 4 &&
        sw.width > 0 && sw.bottom <= rect(".site-bar").bottom && hub.width > 0 && hub.right <= innerWidth &&
        buttons.map(b => b.dataset.readTo).join() === "starmap,scroll" &&
        !document.querySelector(".read-banner .lesson-dock-l") &&
        !document.querySelector("#btn-cloze").offsetWidth && !document.querySelector("#btn-open-all-notes") &&
        ["#mv-scroll", "#lesson-starmap-stage"].every(sel => {
          const s = getComputedStyle(document.querySelector(sel));
          return !parseFloat(s.borderWidth) && s.boxShadow === "none";
        });
    }), "桌面星图未铺满导航以下视口，或标题与顶栏切换/工具舱布局异常");
    test(EYE_PALETTES.length === 17, "主题数量错误");
    for (const { id } of EYE_PALETTES) {
      await setPalette(id);
      await lessonReady(page);
      test(await page.locator("#lesson-starmap-stage").evaluate((el, astro) => {
        const s = getComputedStyle(el);
        const { colors, parallax } = window.__learnLessonMap.stats();
        return !/repeating-|url\(/.test(s.backgroundImage) && colors.astro === astro && !!parallax === astro &&
          colors.bg === getComputedStyle(document.body).getPropertyValue("--bg").trim() &&
          el.querySelectorAll("canvas").length === 1 && el.querySelector(".lsm-canvas").offsetWidth > 0 &&
          ["::before", "::after"].every(p => {
            const decor = getComputedStyle(el, p);
            return decor.content === "none" || (decor.backgroundImage === "none" && decor.boxShadow === "none" && !parseFloat(decor.borderWidth));
          });
      }, id === "astrolabe"), id + " 节内星图网格、同心圆或星空异常");
    }
    const checkPrint = async () => {
      await page.emulateMedia({ media: "print" });
      test(await page.locator("#lesson-blocks > *").count() === 23 && await page.locator("#lesson-blocks > :visible").count() === 23 &&
        !await page.isVisible("#lesson-starmap-stage") && !await page.isVisible(".read-step") &&
        await page.evaluate(() => [document.body, document.querySelector("#mv-scroll")].every(el =>
          getComputedStyle(el).backgroundColor === "rgb(255, 255, 255)")), "7.1 直接打印未白底展开 23/23 块");
      await page.emulateMedia({ media: "screen" });
    };
    await checkPrint();
    await lessonCard(page).click();
    await mode("node");
    test(await page.evaluate(() => {
      const sheet = document.querySelector(".read-sheet");
      const pane = document.querySelector("#mv-scroll");
      return !document.querySelector("dialog[open], [aria-modal=true]:not([hidden]):is(.is-open,.read-sheet)") &&
        !sheet.closest('[role="dialog"]') && pane.clientWidth >= document.body.clientWidth - 1 &&
        [sheet, pane].every(n => {
          const s = getComputedStyle(n);
          return !parseFloat(s.borderWidth) && s.boxShadow === "none" && s.filter === "none" &&
            (s.backdropFilter || s.webkitBackdropFilter || "none") === "none" && !["fixed", "absolute"].includes(s.position);
        }) && document.querySelector(".edge-unit:not([hidden])").getBoundingClientRect().top >=
          document.querySelector(".lesson-dock").getBoundingClientRect().bottom;
    }), "单节点精读有弹层、嵌套框、模糊或标题遮挡");
    await checkPrint();
    await page.click("[data-read-next]");
    await mode("node");
    test(await page.evaluate(() => document.querySelector("#mv-scroll").dataset.readBlock ===
      window.__learnLessonMap.nodes[1].id), "点亮未直达下一节点");
    await page.click("[data-read-return]");
    await mode("starmap");
    await page.click('[data-read-to="scroll"]');
    await mode("scroll");
    await checkPrint();
    // 从顺读打开草稿纸，进入对应节点后菜单、画布和红板必须保持原实例。
    const toggle = page.locator("[data-scratch-toggle]").first();
    await toggle.click();
    const idx = await toggle.evaluate(el => Number(el.closest(".edge-unit").dataset.idx));
    const block = readGraph("math105").nodes.find(n => n.id === lesson).blocks.find(b => b.blockIndices.includes(idx));
    const handles = await page.locator(".scratch-fold.is-open canvas,.ear-trigger,#btn-cloze").elementHandles();
    await page.click('[data-read-to="starmap"]');
    await lessonCard(page, block.id).click();
    const ear = page.locator(".edge-unit:not([hidden]) .ear-trigger").first();
    await ear.click();
    test(await page.isVisible(".ear-popover.is-open") && await page.isVisible(".scratch-fold.is-open canvas"), "精读纸耳或草稿纸不可操作");
    await page.keyboard.press("Escape");
    await mode("node");
    await page.click("[data-read-close]");
    await page.click('[data-read-to="scroll"]');
    test(await page.locator(".scratch-fold.is-open canvas,.ear-trigger,#btn-cloze").count() === handles.length &&
      (await Promise.all(handles.map(h => h.evaluate(el => el.isConnected)))).every(Boolean), "三态切换丢失或复制插件 DOM");
    console.log("  已检验双主题首页 / 17 主题节内背景 / 全屏三态 / 纸耳、草稿、红板复用 / 三态白底打印 23/23");
  } finally {
    test(!errors.length, "星图与精读报错 " + errors.join(" | "));
    await ctx.close();
  }
}

async function verifyWave3(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  ctx.setDefaultTimeout(8000);
  ctx.setDefaultNavigationTimeout(30000);
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(p.url() + " " + e.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  });
  const page = await ctx.newPage();
  const go = href => page.goto(baseUrl + href, { waitUntil: "domcontentloaded" });
  const click = selector => page.locator(selector).first().click();
  const test = (ok, msg) => check(engine, ok, msg);
  const course = id => "/courses/" + id + "/index.html";
  const mode = m => click('.sm-mode[data-mode="' + m + '"]');
  const focus = async term => {
    await page.keyboard.press("/");
    await page.fill(".sm-search input", term);
    await page.press(".sm-search input", "Enter");
    await page.waitForSelector(".sm-preview.sm-visible");
  };
  const drag = async (target, dx, dy) => {
    const { x, y, width, height } = await target.boundingBox();
    const cx = x + width / 2, cy = y + height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + dx, cy + dy, { steps: 5 });
    await page.mouse.up();
  };
  const overlay = id => page.evaluate(c => window.LearnStore.getCourseOverlay(c), id);
  const courses = ["biol110", "cs201", "math105", "math206"];
  try {
    await go("/settings.html");
    await click('[data-sm="night"]');
    await click('[data-bind-night="astrolabe"]');
    await page.waitForSelector('body[data-palette="astrolabe"]');
    for (const style of ["editorial", "brutalist"]) {
      await click('[data-set-style="' + style + '"]');
      await go(course("biol110"));
      await mapReady(page);
      const before = await mapStats(page);
      await click('.sm-zoom[aria-label="放大"]');
      await mapReady(page);
      await focus("1.2");
      await click(".sm-preview .sm-close");
      const node = mapCard(page, "biol110/w1/1.2");
      await drag(node, -32, 6);
      await page.mouse.move(1, 1);
      await node.hover();
      await page.waitForFunction(() => window.__learnSkillMap.stats().rings > 0);
      const after = await mapStats(page);
      test(after.baked === before.baked && after.baked === 1 && before.phase !== after.phase &&
        after.colors.bold === (style === "brutalist") && after.colors.accent === "#E8C782" && after.culled > 0 &&
        (await node.state()).level === "self", style + " 暖金层缓存、星光、剔除或聚光异常");
      await page.evaluate(() => { window.__labSetMotion("off"); window.__labSetMotionPref("ambient", false); });
      await page.waitForFunction(() => !document.querySelector(".sm-map").getAnimations({ subtree: true }).length);
      await page.waitForFunction(() => !window.__learnSkillMap.stats().pending);
      const idle = await mapStats(page);
      await page.waitForTimeout(220);
      test(!idle.ambient && !idle.timer && (await mapStats(page)).frames === idle.frames, style + " 关闭氛围仍在重绘");
      await go("/settings.html");
      await page.evaluate(() => { window.__labSetMotionPref("ambient", true); window.__labSetMotion("snappy"); });
    }
    await page.evaluate(() => window.__labSetMotion("off"));
    console.log("  已检验暖金星图双风格、星云缓存、剔除与氛围休眠");
    for (const id of courses) {
      const { nodes, edges } = readGraph(id);
      const target = nodes.find(n => edges.some(e => e.from === n.id) && edges.some(e => e.to === n.id));
      const card = mapCard(page, target.id);
      await go(course(id));
      test(!(await overlay(id)).updatedAt, id + " 首次挂载写入覆盖层");
      await page.mouse.move(1, 1);
      test(await page.evaluate(() => {
        const edges = window.__learnSkillMap.edges;
        return edges.find(e => e.type === "prereq").opacity > edges.find(e => e.type === "cross").opacity &&
          !edges.some(e => e.hot);
      }), id + " 默认视图未区分主线、次线和隐藏标签");
      for (const layout of ["week", "tree"]) {
        if (layout === "tree") await mode(layout);
        await page.waitForSelector('.sm-map[data-layout="' + layout + '"]');
        await mapReady(page);
        test(await page.evaluate(({ nodes, edges }) => {
          const m = window.__learnSkillMap, rects = m.nodes.map(n => m.getNodeRect(n.id));
          return rects.length === nodes && m.edges.length === edges &&
            document.documentElement.scrollWidth <= innerWidth && rects.every((a, i) => a.width > 0 &&
            rects.slice(i + 1).every(b => a.right <= b.left + .5 || b.right <= a.left + .5 ||
              a.bottom <= b.top + .5 || b.bottom <= a.top + .5));
        }, { nodes: nodes.length, edges: edges.length }), id + " " + layout + " 缺边、节点碰撞或横溢");
        const through = await cardCrossings(page, edges);
        test(!through.length, id + " " + layout + " 连线穿卡 " + through.join(", "));
        console.log("  " + id + " " + layout + " · Canvas 穿卡 " + through.length);
        await focus(target.secId);
        await mapReady(page);
        test(await page.evaluate(id => {
          const m = window.__learnSkillMap, r = m.getNodeRect(id);
          return r.left >= 0 && r.right <= innerWidth && r.top >= m.stats().safeTop && r.bottom <= innerHeight &&
            m.stats().selected === id && m.edges.some(e => e.hot && e.upstream) && m.edges.some(e => e.hot && !e.upstream);
        }, target.id), id + " / 搜索未飞向目标或未双向聚光");
        if (layout === "week") {
          if (id === "biol110") {
            test(await page.evaluate(() => {
              const write = Storage.prototype.setItem;
              const memo = document.querySelector(".sm-memo");
              memo.value = "保留草稿";
              const save = () => document.querySelector(".sm-save").click();
              localStorage.setItem("learn.overlay.v1", "{");
              save();
              if (!document.querySelector(".lab-toast")?.textContent.includes("未保存") ||
                  localStorage.getItem("learn.overlay.v1") !== "{") return false;
              localStorage.removeItem("learn.overlay.v1");
              try {
                Storage.prototype.setItem = function(k, v) {
                  if (k === "learn.overlay.v1") throw new DOMException("full", "QuotaExceededError");
                  return write.call(this, k, v);
                };
                save();
                if (!document.querySelector(".lab-toast")?.textContent.includes("存储空间不足") ||
                    window.__learnSkillMap.nodes.some(n => n.note) || memo.value !== "保留草稿") return false;
              } finally { Storage.prototype.setItem = write; }
              save();
              return !!window.__learnSkillMap.nodes.some(n => n.note);
            }), "便签损坏或超额未告警，或无法原文重试");
            await page.fill(".sm-memo", "");
            await click(".sm-save");
            test(!(await overlay(id)).notes[target.id] && !(await card.state()).note, "清空便签失败");
          }
          await page.fill(".sm-memo", id + " 便签");
          await click(".sm-save");
          await page.fill(".sm-memo", id + " 更新");
          await click(".sm-save");
          test((await overlay(id)).notes[target.id] === id + " 更新", id + " 便签更新失败");
        }
        await click(".sm-preview .sm-close");
        await page.mouse.move(1, 1);
        await card.hover();
        test(await page.evaluate(() => window.__learnSkillMap.edges.some(e => e.hot && e.opacity === 1) &&
          window.__learnSkillMap.edges.some(e => !e.hot && e.opacity <= .32)), id + " " + layout + " 悬停未降噪");
        const before = await card.boundingBox();
        await drag(card, 14, 9);
        const after = await card.boundingBox();
        test(!(await overlay(id)).positions[layout][target.id] && Math.abs(after.x - before.x - 14) < 1.5 &&
          !(await mapStats(page)).selected, id + " " + layout + " 拖动误选或篡改节点");
        await page.reload({ waitUntil: "domcontentloaded" });
        await mapReady(page);
        test(await page.getAttribute(".sm-map", "data-layout") === layout && (await card.state()).note,
          id + " " + layout + " 重载未保留布局或便签");
      }
      await mode("week");
      console.log("  " + id + " · 双布局 / 双向聚光 / 搜索 / 平移 / 节点便签");
    }
    await go("/settings.html");
    await click('[data-tab="data"]');
    await click("#btn-json-export");
    const backup = JSON.parse(await page.inputValue("#set-json-io")).overlays;
    await page.evaluate(() => localStorage.removeItem("learn.overlay.v1"));
    await waitForBackupImport(page, () => withNotesBlocked(page, async locked => {
      await click("#btn-json-import");
      if (locked) {
        test(await page.evaluate(() => {
          const status = document.getElementById("import-result");
          return status.getAttribute("aria-busy") === "true" && !status.textContent.includes("已恢复") &&
            document.getElementById("btn-json-import").disabled && document.getElementById("btn-json-file").disabled &&
            Object.keys(window.LearnStore.getOverlayMap()).length === 4;
        }), "等待批注锁时覆盖层尚未写入、提前报告成功或允许重复导入");
      }
    }));
    test(Object.keys(backup).length === 4 && await page.evaluate(expected =>
      JSON.stringify(window.LearnStore.getOverlayMap()) === JSON.stringify(expected), backup), "设置页覆盖层 JSON 往返失败");

    const [settings, lesson] = await Promise.all([ctx.newPage(), ctx.newPage()]);
    const local = course("math105/ch2/2.3"), target = course("cs201/w3/3.4");
    await Promise.all([settings.goto(baseUrl + "/settings.html"), go(course("math105")), lesson.goto(baseUrl + local)]);
    await settings.click('[data-tab="plugins"]');
    await focus("2.3");
    const portal = '[data-bridge-id="limit-asymptotics"]';
    const source = mapCard(page, "math105/ch2/2.3");
    for (const [x, y] of [[.87, .17], [.5, .5]]) {
      await click(".sm-preview .sm-close");
      await page.mouse.move(1, 1);
      test((await source.state()).bridges > 0 && !await page.locator(".sm-stage [data-bridge-id]").count(), "星桥角标缺失或画布仍有跨课胶囊");
      await source.click(x, y);
      test((await mapStats(page)).selected === "math105/ch2/2.3" &&
        await page.isVisible(".sm-preview.sm-visible " + portal) &&
        !!(await page.locator(".sm-preview " + portal + " + .sm-reason").textContent()).trim(), "星桥角标或节点未打开跨课说明与链接");
    }
    const bridgeDOM = ".sm-bridges,[data-bridge-id],[data-crossbridge-box]";
    await lessonReady(lesson);
    const surface = await lesson.locator(".lsm-canvas").elementHandle();
    const checkWires = async on => {
      await lessonReady(lesson);
      const geometry = await surface.evaluate((canvas, on) => {
        const m = window.__learnLessonMap;
        return canvas === document.querySelector(".lsm-canvas") &&
          m.exits.filter(e => e.bridge).length === Number(on) && (!on || m.exits.at(-1).bridge) &&
          m.exits.length === document.querySelectorAll(".read-hop").length && !m.getExitRect(m.exits.length);
      }, on);
      test(geometry && await lesson.evaluate(checkLessonWires), "跨课出口、命中区与连线未同步摘除或复用");
    };
    for (const [i, on] of [true, false, true].entries()) {
      for (const p of [page, lesson]) {
        await p.waitForSelector(portal, { state: on ? (p === lesson ? "attached" : "visible") : "detached" });
        if (!on) test(!await p.locator(bridgeDOM).count(), "停用桥后残留 DOM");
        if (on) test(await p.locator(portal).evaluate(a => {
          const raw = a.getAttribute("href") || a.getAttribute("data-href") || "";
          return raw.startsWith("../") && new URL(raw, document.baseURI).href === new URL("/courses/cs201/w3/3.4/index.html", document.baseURI).href;
        }), "桥相对路径错误");
      }
      test(!!(await source.state()).bridges === on, "跨课桥角标未同步");
      await checkWires(on);
      if (i < 2) await settings.click('[data-pl-toggle="crossbridge"]');
    }
    await settings.click('#set-pl-purity');
    for (const p of [page, lesson]) await p.waitForSelector(bridgeDOM, { state: "detached" });
    await checkWires(false);
    // 后续 7.1 还要验证 AI 伴读，推荐预设不包含该插件。
    await settings.click('#set-pl-purity');
    await settings.click('[data-pp="full"]');
    for (const p of [page, lesson]) {
      await p.waitForSelector(portal, { state: p === lesson ? "attached" : "visible" });
      test(await p.locator(portal).count() === 1, "退出纯净模式重复挂载跨课桥");
    }
    await checkWires(true);
    await page.click(portal);
    await page.waitForURL(baseUrl + target);
    await lessonCard(lesson, baseUrl + target, true).click();
    await lesson.waitForURL(baseUrl + target);
    await lessonCard(lesson, baseUrl + local, true).click();
    await lesson.waitForURL(baseUrl + local);
    await Promise.all([settings.close(), lesson.close()]);
    console.log("  已检验设置页 JSON 往返 / 画布与节内跨页签开关 / 双向跨课跳转");
    // 四课词卡和深搜共用同一次学案解析，检查最终 HTML 中的真实目标。
    for (const id of courses) {
      await go("/courses/" + id + "/glossary.html");
      await click('[data-glp-tier="all"]');
      await page.addScriptTag({ url: baseUrl + "/search-index.js" });
      const sections = readGraph(id).nodes;
      const anchors = await page.evaluate(async ({ id, sections, ci }) => {
        const entries = window.__LEARN_GLOSSARY_DATA;
        const byPage = new Map(), misses = [];
        let total = 0, deep = 0;
        function include(href) {
          const [path, hash] = href.split("#");
          if (!byPage.has(path)) byPage.set(path, []);
          byPage.get(path).push({ href, hash });
        }
        for (const entry of entries) {
          if (!document.getElementById("term-" + entry.slug)) misses.push(entry.slug);
          for (const { href } of entry.appearances) { include(href); total++; }
        }
        const prefix = "courses/" + id + "/";
        for (const { h } of window.__LEARN_SEARCH_INDEX) {
          if (!h.startsWith(prefix)) continue;
          if (h.includes("#term-")) {
            if (!document.getElementById(h.split("#")[1])) misses.push(h);
          } else if (h.includes("#card-")) {
            include(h.slice(prefix.length));
            deep++;
          }
        }
        const selectors = { p: "data-on-para", node: "data-dg-node", gl: "data-gl-key", pin: "data-bv-idx" };
        // 两档均核对全部词卡与索引。CI 在首、中、末节解析正文，全量每批最多并发取四节。
        const sample = ci && new Set([sections[0], sections[Math.floor(sections.length / 2)], sections.at(-1)]
          .map(n => n.id.slice(id.length + 1) + "/index.html"));
        const paths = [...byPage.keys()].filter(path => !sample || sample.has(path));
        async function verifyLesson(path) {
          const links = byPage.get(path);
          const response = await fetch(path);
          if (!response.ok) throw new Error(path + " HTTP " + response.status);
          const html = await response.text();
          const doc = new DOMParser().parseFromString(html, "text/html");
          const blocks = sections.find(n => n.id + "/index.html" === id + "/" + path)?.blocks;
          const track = [...doc.querySelectorAll("#stage-list-mob [data-stage-target]")];
          const chips = JSON.parse(doc.getElementById("lesson-map-data").textContent).blocks;
          if (!blocks || track.length !== blocks.length || chips.length !== blocks.length ||
              doc.querySelectorAll("#lesson-starmap-stage > canvas.lsm-canvas").length !== 1 ||
              blocks.some(({ id, title, blockIndices }, i) =>
                chips[i].id !== id || chips[i].title !== title || chips[i].blockIndices.join() !== blockIndices.join() ||
                track[i].textContent !== String(i + 1).padStart(2, "0") + " " + title ||
                doc.getElementById(track[i].dataset.stageTarget)?.dataset.idx !== String(blockIndices[0]))) {
            misses.push(path + " 节点航图");
          }
          if (!doc.querySelector('#course-side-drawer a[href$="/glossary.html"]')) misses.push(path);
          for (const { href, hash } of links) {
            const match = /^card-(\d+)(?:~(p|gl|node|pin)-(.+))?$/.exec(hash);
            const unit = match && doc.querySelector('.edge-unit[data-idx="' + match[1] + '"]');
            if (!unit) { misses.push(href); continue; }
            const [, , type, value] = match;
            if (!type) continue;
            const key = CSS.escape(decodeURIComponent(value));
            if (!unit.querySelector('[' + selectors[type] + '="' + key + '"]') &&
                !(type === "pin" && unit.querySelector('[data-bv-pin="' + key + '"]'))) misses.push(href);
          }
        }
        for (let i = 0; i < paths.length; i += 4) await Promise.all(paths.slice(i, i + 4).map(verifyLesson));
        const list = document.querySelector("#glp-list");
        const raw = /\$|\\[a-zA-Z]{2,}/.test(list.innerText);
        return { terms: entries.length, lessons: byPage.size, parsed: paths.length, total, deep, misses, raw,
          rendered: list.querySelectorAll(".glp-card").length, math: list.querySelectorAll(".katex").length };
      }, { id, sections, ci });
      test(anchors.lessons === sections.length && anchors.parsed === (ci ? 3 : sections.length),
        id + " 学案索引或正文抽检缺失");
      test(anchors.terms === anchors.rendered && anchors.terms > 0 && !anchors.raw &&
        (!id.startsWith("math") || anchors.math > 0), id + " 词条渲染缺失或公式泄漏");
      test(anchors.total && anchors.deep && !anchors.misses.length, id + " 词典或深搜缺失 " + anchors.misses.slice(0, 8));
      console.log("  " + id + " · DOM 解析 " + anchors.parsed + "/" + anchors.lessons + " 节 · " +
        anchors.terms + " 词 · 正文链接 " + anchors.total + " · 深搜链接 " + anchors.deep + " · DOM 未命中 " + anchors.misses.length);
      const mark = page.locator("[data-glp-weak]").first();
      const weakTab = page.locator('[data-glp-tier="weak"]');
      test(await weakTab.textContent() === "生疏词 (0)", id + " 生疏词串课");
      const slug = await mark.getAttribute("data-glp-weak");
      await mark.click();
      test(await weakTab.textContent() === "生疏词 (1)", id + " 生疏词数量未同步");
      test(await page.evaluate(key => !!JSON.parse(localStorage.getItem("learn.glossary.v1"))[key], id + "::" + slug),
        id + " 生疏词未按课程写入");
      const link = page.locator(".glp-sec-link").first();
      const href = await link.getAttribute("href");
      await link.click();
      await page.waitForURL(baseUrl + "/courses/" + id + "/" + href);
      const idx = href.match(/#card-(\d+)/)[1];
      await page.waitForSelector('#mv-scroll[data-read-mode="scroll"] .edge-unit[data-idx="' + idx + '"]');
    }
    test(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("learn.glossary.v1"))).length === 4),
      "四门课生疏词相互覆盖");

    // 先走原生星图，再切顺读。检查同一个插件实例在其宿主块中可操作。
    for (const [sec, selectors] of Object.entries({
      "2.2": [".xa-theorem"], "5.1": ['[data-fig-preset="riemann"]'],
      "7.1": ["[data-anat-root]", "[data-liate-root]"], "9.2": ['[data-fig-preset="euler"]'],
      "9.3": ['[data-fig-preset="orthogonal"]'], "9.5": ["[data-anat-root]"],
    })) {
      const addr = "math105/ch" + sec[0] + "/" + sec;
      const { blocks } = readGraph("math105").nodes.find(n => n.id === addr);
      await page.evaluate(() => localStorage.removeItem("learn-read-mode"));
      await go(course(addr));
      await page.waitForSelector('#mv-scroll[data-read-mode="starmap"] .lsm-canvas');
      if (sec === "2.2") {
        await lessonCard(page).click();
        await click("[data-read-return]");
        test(await litNodes(page) > 0 && await page.isVisible(".lsm-canvas") && !await page.isVisible(".read-sheet"),
          "点亮后未返回星图");
        await lessonCard(page).click();
        await click("#btn-lesson-hub");
        await click("#btn-cloze");
        await page.keyboard.press("Escape");
        await click("[data-read-close]");
      }
      const hosts = new Map();
      for (const selector of selectors) {
        const indices = await page.locator("#lesson-blocks " + selector).evaluateAll(els => els.map(el =>
          Number(el.dataset.hostIdx ?? el.closest(".edge-unit").dataset.idx)));
        test(indices.length === (sec === "2.2" ? 3 : 1), sec + " 保留块数量错误 " + selector);
        for (const [i, idx] of indices.entries()) {
          const block = blocks.find(b => b.blockIndices.includes(idx));
          await lessonCard(page, block.id).click();
          const root = page.locator("#lesson-blocks " + selector).nth(i);
          test(await root.isVisible(), sec + " 星图未显示宿主块 " + idx);
          hosts.set(await root.elementHandle(), selector);
          if (sec === "2.2") {
            const formula = root.locator(".fx[data-cloze]").first();
            test(await formula.evaluate(el => getComputedStyle(el, "::before").opacity === "1"), "星图红板漏遮定理");
            await formula.click();
            test(await formula.evaluate(el => el.classList.contains("is-peek")), "星图红板无法揭开");
          } else if (sec === "5.1") {
            const sum = await page.textContent("[data-rie-sum]");
            await click('[data-rie-seg] [data-rule="right"]');
            test(await page.textContent("[data-rie-sum]") !== sum, "黎曼和切换采样无响应");
          } else if (selector === "[data-anat-root]") {
            await click(".anat-part:not(.is-on)");
            test(await page.evaluate(() => document.querySelector(".anat-part.is-on").dataset.pid ===
              document.querySelector(".anat-note.is-on").dataset.pid), sec + " 公式解剖未联动");
          } else if (selector === "[data-liate-root]") {
            await click('[data-liate-idx="1"]');
            test(await page.isVisible('[data-liate-idx="1"].is-on') && await page.isVisible("[data-opt]"), "LIATE 选题失败");
          } else test(await root.locator("canvas").isVisible(), sec + " 活图画布不可见");
          await click("[data-read-close]");
        }
      }
      await click('[data-read-to="scroll"]');
      for (const [handle, selector] of hosts) test(await handle.isVisible(), sec + " 顺读未复用 " + selector);
      if (sec === "7.1") {
        await click("#btn-lesson-hub");
        await click("button[data-open-ask]");
        const href = await page.getAttribute("#ask-full-link", "data-href");
        test(href.endsWith("ask/7.1-recursion.html") && await page.evaluate(async href => (await fetch(href)).ok, href),
          "7.1 追问页链接失效");
      }
    }
    await page.evaluate(() => localStorage.removeItem("learn-read-mode"));
    await page.setViewportSize({ width: 390, height: 844 });
    for (const id of courses) {
      await go(course(readGraph(id).nodes[0].id));
      test(await page.isVisible('#mv-scroll[data-read-mode="scroll"] .edge-unit') &&
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + " 手机默认顺读或宽度异常");
    }
    console.log("  已检验节内星图 / 点亮退回 / 2.2 红板与 3 定理 / 5.1 黎曼和 / 7.1 解剖、LIATE 与追问 / 9.2、9.3、9.5 / 手机顺读");
  } finally {
    test(!errors.length, "Wave 3 页面或控制台报错 " + errors.join(" | "));
    await ctx.close();
  }
}

// Reproduce the legacy data and real concurrent saves from the Wave 3 review.
async function verifyBlindReview(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  ctx.setDefaultTimeout(15000);
  ctx.setDefaultNavigationTimeout(30000);
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(p.url() + " " + e.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  });
  const test = (ok, msg) => check(engine, ok, msg);
  const open = async href => {
    const page = await ctx.newPage();
    await page.goto(href, { waitUntil: "domcontentloaded" });
    return page;
  };
  const focus = async (p, sec) => {
    await p.keyboard.press("/");
    await p.fill(".sm-search input", sec);
    await p.press(".sm-search input", "Enter");
    await p.waitForSelector(".sm-preview.sm-visible .sm-memo");
  };
  const save = (p, text) => p.evaluate(text => {
    document.querySelector(".sm-memo").value = text;
    let published = false;
    const onSave = () => { published = true; };
    window.addEventListener("learn:overlay", onSave);
    document.querySelector(".sm-save").click();
    window.removeEventListener("learn:overlay", onSave);
    return published && (!text || localStorage.getItem("learn.overlay.v1")?.includes(text));
  }, text);
  const read = p => p.evaluate(() => JSON.parse(localStorage.getItem("learn.overlay.v1")));
  const bio = "biol110/w1/1.1", second = "biol110/w1/1.2", cs = "cs201/w1/1.1";
  const course = id => baseUrl + "/courses/" + id + "/index.html";
  // setItem 成功只保证当前写入完成。等跨页签 storage 合并收敛，再用稳定的整份快照验证导入。
  async function converge(pages, matches, stableMs) {
    const start = performance.now();
    let stableSince, previous, first;
    for (;;) {
      const snapshots = await Promise.all(pages.map(read));
      const disk = snapshots[0], now = performance.now();
      first ??= disk;
      if (matches(disk) && snapshots.every(map => isDeepStrictEqual(map, disk))) {
        if (!isDeepStrictEqual(previous, disk)) stableSince = now;
        previous = disk;
        if (now - stableSince >= stableMs) return { disk, ms: Math.round(now - start), first };
      } else {
        previous = undefined;
      }
      if (now - start >= 5000) return { disk, ms: Math.round(now - start), first, timeout: snapshots };
      await new Promise(resolve => setTimeout(resolve, 25));
    }
  }
  async function race(a, b, rounds, id, label) {
    let lost = 0;
    for (let i = 0; i < rounds; i++) {
      const text = label + "-" + i;
      const immediate = await Promise.all([save(a, text + "-A"), save(b, text + "-B")]);
      const result = await converge([a, b], disk => disk.biol110?.notes[bio] === text + "-A" &&
        disk[id.split("/")[0]]?.notes[id] === text + "-B", 150);
      if (!immediate.every(Boolean) || result.timeout) {
        lost++;
        console.error("  overlay race " + JSON.stringify({ text, immediate, result }));
      }
    }
    test(!lost, label + " 并发丢写 " + lost + "/" + rounds);
    console.log("  " + label + " · 并发 " + rounds + " 轮 · 丢写 " + lost);
  }
  try {
    const settings = await open(baseUrl + "/settings.html#data");
    const restore = async data => {
      await settings.fill("#set-json-io", JSON.stringify(data));
      return waitForBackupImport(settings);
    };
    const lesson = "math105/ch2/2.2", key = lesson + "::mem-1";
    const old = {
      notes: { [lesson]: { 6: { starred: true, notes: ["main example 1"] } } },
      memory: { [key]: { key, reps: 8, intervalDays: 37, dueAt: 1800000000000, updatedAt: 1700000000000 } },
    };
    await settings.evaluate(data => {
      localStorage.setItem("learn.notes.v1", JSON.stringify(data.notes));
      localStorage.setItem("learn.memory.v1", JSON.stringify(data.memory));
      window.__labSetMotion("off");
    }, old);
    const p = await open(course(lesson) + "#card-7");
    const checkNotes = () => p.evaluate(() => {
      const unit = i => document.querySelector('.edge-unit[data-idx="' + i + '"]');
      return unit(7).textContent.includes("标准夹逼") && !!unit(7).querySelector(".is-starred") &&
        unit(7).querySelectorAll(".m-note").length === 1 && unit(7).querySelector(".m-note p").textContent === "main example 1" &&
        !unit(6).querySelector(".is-starred,.m-note");
    });
    test(await checkNotes(), "旧纸耳未迁至标准夹逼");
    await p.reload();
    test(await checkNotes(), "重载旧纸耳漂移");
    await settings.evaluate(() => {
      localStorage.removeItem("learn.notes.v1");
      localStorage.removeItem("learn.memory.v1");
    });
    await restore(old);
    await restore(old);
    await p.reload();
    test(await checkNotes() && await p.evaluate(({ key, record }) =>
      JSON.stringify(window.LearnStore.getMemoryMap()[key]) === JSON.stringify(record), { key, record: old.memory[key] }),
      "重复导入旧备份错贴或调度改变");
    await p.close();

    await settings.evaluate(() => {
      localStorage.setItem("learn.lastSection", JSON.stringify({ courseId: "biol110", sec: "1.1",
        label: "伪造标题", courseRelHref: 'bad" data-injected="1' }));
    });
    const [a, b, c] = await Promise.all([open(course("biol110")), open(course("biol110")), open(course("cs201"))]);
    test(await a.evaluate(() => {
      const link = document.querySelector(".ah-resume-card");
      return !link.hasAttribute("data-injected") && !link.textContent.includes("伪造标题") &&
        [...document.querySelectorAll("#ledger-groups .cp-entry")].some(el => el.getAttribute("data-href") === link.getAttribute("data-href"));
    }), "上次学习书签未使用可信目录 URL");
    await focus(a, "1.1");
    await focus(b, "1.2");
    await focus(c, "1.1");
    await save(a, "seed");
    await race(a, b, ci ? 3 : 10, second, "同课");
    await race(a, c, ci ? 4 : 18, cs, "跨课");

    await a.evaluate(() => {
      window.memoRef = document.querySelector(".sm-memo");
      const original = Storage.prototype.setItem;
      window.retrySave = () => { Storage.prototype.setItem = original; };
      Storage.prototype.setItem = function(k, value) {
        if (k === "learn.overlay.v1") throw new DOMException("full", "QuotaExceededError");
        return original.call(this, k, value);
      };
    });
    await save(a, "quota draft");
    await settings.click('[data-tab="plugins"]');
    await settings.click('[data-pl-toggle="crossbridge"]');
    await a.waitForSelector(".sm-bridge", { state: "detached" });
    await save(c, "other course");
    await save(b, "other node");
    const external = await converge([a, b, c], map => map.cs201?.notes[cs] === "other course" &&
      map.biol110?.notes[second] === "other node", 200);
    test(!external.timeout, "外部更新未同步 " + JSON.stringify(external));
    test(await a.evaluate(() => {
      window.retrySave();
      return window.memoRef === document.querySelector(".sm-memo") && window.memoRef.value === "quota draft" &&
        !localStorage.getItem("learn.overlay.v1").includes("quota draft");
    }), "外部插件、同课或他课更新丢失待重试草稿");
    await a.click(".sm-save");
    await a.fill(".sm-memo", "editing");
    await save(b, "during edit");
    const retry = await converge([a, b], map => map.biol110?.notes[bio] === "quota draft" &&
      map.biol110.notes[second] === "during edit", 180);
    test(!retry.timeout && await a.inputValue(".sm-memo") === "editing",
      "未提交编辑被外部更新清空或重试失败 " + JSON.stringify(retry));
    await settings.click('[data-pl-toggle="crossbridge"]');
    await settings.click('[data-tab="data"]');
    const put = (p, patch) => p.evaluate(data => window.LearnStore.saveCourseOverlay("biol110", data).ok, patch);
    const seeded = await put(a, { positions: { week: { [bio]: { dx: 10, dy: 8 } } } });
    const pages = [a, b, c, settings];
    const seed = await converge(pages, map => {
      const offset = map.biol110?.positions.week[bio];
      return offset?.dx === 10 && offset.dy === 8 && map.biol110.notes[second] === "during edit";
    }, 0);
    test(seeded && !seed.timeout, "布局重置前未同步初始偏移 " + JSON.stringify(seed));
    const actions = await Promise.all([save(a, ""), save(b, "kept"), put(c, { positions: { week: {} } })]);
    const merged = await converge(pages, map => {
      const rec = map.biol110;
      return rec && !Object.hasOwn(rec.notes, bio) && rec.notes[second] === "kept" &&
        !Object.hasOwn(rec.positions.week, bio) && rec.clocks["week:*"] && rec.clocks["notes:" + bio];
    }, 180);
    const after = merged.disk.biol110;
    const diagnostic = { actions, ms: merged.ms, first: merged.first.biol110, after, timeout: merged.timeout };
    console.log("  overlay merge " + JSON.stringify(diagnostic));
    test(actions.every(Boolean) && !merged.timeout, "并发删除或布局重置回退 " + JSON.stringify(diagnostic));
    const rec = { updatedAt: Date.now() + 1000, layoutMode: "week",
      positions: { tree: {}, week: {} }, notes: { [bio]: "imported" } };
    for (const bad of [{ ...rec, updatedAt: Number.MAX_SAFE_INTEGER },
      { ...rec, clocks: { layoutMode: [Number.MAX_SAFE_INTEGER, "bad"] } },
      { ...rec, positions: { tree: {}, week: { [bio]: { dx: 1e100, dy: -1e100 } } } }]) {
      const status = await restore({ overlays: { biol110: bad } });
      const actual = await Promise.all(pages.map(read));
      const unchanged = actual.every(map => isDeepStrictEqual(map, merged.disk));
      console.log("  overlay reject " + JSON.stringify({ bad, status, unchanged }));
      test(status.includes("更新 0 门课，跳过 1 门课") && unchanged &&
        JSON.stringify(actual[0].biol110) === JSON.stringify(after),
        "异常时间戳或坐标覆盖有效记录 " + JSON.stringify({ bad, status, expected: merged.disk, actual }));
    }
    await settings.fill("#set-json-io", JSON.stringify({ overlays: { biol110: rec } }));
    await waitForBackupImport(settings, () => Promise.all([
      settings.evaluate(() => document.querySelector("#btn-json-import").click()), save(b, "new second"),
    ]));
    const combined = await converge(pages, map => map.biol110?.notes[bio] === "imported" &&
      map.biol110.notes[second] === "new second", 200);
    test(!combined.timeout, "导入与并发保存未合并 " + JSON.stringify(combined));
    // WebKit 各页签的 localStorage 可暂时不同。B 写偏移时带回的旧便签可能晚于 A 的删除到达。
    // 先确认两个写入都落稳，再要求删除事件、更新的墓碑和其余字段在四页签一致。
    const offset = { dx: 7, dy: 6 };
    const intact = rec => rec?.notes[second] === "new second" && isDeepStrictEqual(rec.positions.week[second], offset);
    const saved = await save(a, "after MAX");
    const moved = await put(b, { positions: { week: { [second]: offset } } });
    const written = await converge(pages, map => intact(map.biol110) && map.biol110.notes[bio] === "after MAX", 200);
    test(saved && moved && !written.timeout, "异常导入后保存便签或拖动锁死 " + JSON.stringify({ saved, moved, written }));
    const stamp = rec => rec?.clocks?.["notes:" + bio]?.[0];
    const beforeDelete = stamp(written.disk.biol110);
    const published = await save(a, "");
    const removed = await converge(pages, map => intact(map.biol110) && !Object.hasOwn(map.biol110.notes, bio) &&
      stamp(map.biol110) > beforeDelete, 200);
    test(published && !removed.timeout, "异常导入后无法删除便签 " + JSON.stringify({ published, beforeDelete, removed }));
    await Promise.all([a.close(), b.close(), c.close()]);
    console.log("  已检验旧题调度、标准夹逼纸耳、书签、待重试草稿、并发删改与备份边界");

    const url = pathToFileURL(path.join(SERVE_ROOT, "courses/biol110/index.html")).href;
    const [localA, localB] = await Promise.all([open(url), open(url)]);
    await focus(localA, "1.1");
    await focus(localB, "1.2");
    await race(localA, localB, ci ? 2 : 4, second, "file 同课");
    const localC = await open(pathToFileURL(path.join(SERVE_ROOT, "courses/cs201/index.html")).href);
    await focus(localC, "1.1");
    await race(localA, localC, ci ? 2 : 5, cs, "file 跨课");
    await Promise.all([localA.close(), localB.close(), localC.close()]);
    await settings.click('[data-tab="theme"]');
    await settings.click('[data-sm="night"]');
    await settings.click('[data-bind-night="astrolabe"]');
    await settings.waitForSelector('body[data-palette="astrolabe"]');
    await settings.evaluate(() => { window.__labSetMotionPref("ambient", true); window.__labSetMotion("snappy"); });
    for (const style of ["editorial", "brutalist"]) {
      await settings.click('[data-set-style="' + style + '"]');
      const lessonPage = await open(course("math105/ch7/7.1"));
      const chip = lessonCard(lessonPage);
      const stage = lessonPage.locator("#lesson-starmap-stage");
      await lessonReady(lessonPage);
      const before = await lessonMap(lessonPage);
      await lessonPage.keyboard.press("+");
      await lessonReady(lessonPage);
      await lessonCard(lessonPage, 1).hover();
      await lessonPage.waitForFunction(() => window.__learnLessonMap.stats().hovered === 1 && window.__learnLessonMap.stats().rings);
      test(await lessonPage.evaluate(before => {
        const m = window.__learnLessonMap, s = m.stats(), edges = m.edges.filter(e => e.hot);
        return s.colors.astro && s.ambient && s.phase !== before.phase && s.parallax.scale !== before.parallax.scale &&
          s.parallax.x !== before.parallax.x && s.parallax.y !== before.parallax.y && s.colors.accent === "#E8C782" &&
          s.colors.upstream === "#CEC2E2" && edges.some(e => e.upstream) && edges.some(e => !e.upstream) &&
          !/#79c2d0|#81e2e3|#205866/i.test(JSON.stringify(s.colors)) && s.rings > 0 &&
          !document.querySelector("#lesson-starmap-stage .sm-sky,#lesson-starmap-stage svg.read-wires");
      }, before), style + " 节内视差、星芒、双色流光或装饰层异常");
      await lessonPage.evaluate(() => { window.__labSetMotion("off"); window.__labSetMotionPref("ambient", false); });
      await lessonPage.keyboard.press("0");
      await lessonReady(lessonPage);
      const still = await lessonMap(lessonPage);
      test(!still.timer && !still.ambient && !still.phase, "节内关闭动效仍有背景重绘");
      await chip.click();
      await lessonPage.waitForSelector(".read-sheet");
      test(await lessonPage.evaluate(() => {
        const bar = document.querySelector(".site-bar").getBoundingClientRect();
        const dock = document.querySelector(".lesson-dock").getBoundingClientRect();
        const first = document.querySelector(".edge-unit:not([hidden])").getBoundingClientRect();
        return getComputedStyle(document.querySelector(".site-bar")).position === "fixed" &&
          dock.top >= bar.bottom - 1 && first.top >= dock.bottom - 1;
      }), "精读首屏顶栏与节点头重叠");
      await lessonPage.evaluate(() => window.scrollTo(0, 300));
      await lessonPage.waitForFunction(() => scrollY >= 299);
      test(await lessonPage.evaluate(() => {
        const first = document.querySelector(".edge-unit:not([hidden])").getBoundingClientRect();
        const bar = document.querySelector(".site-bar").getBoundingClientRect();
        const dock = document.querySelector(".lesson-dock").getBoundingClientRect();
        return first.bottom > 0 && Math.abs(bar.top) < 1 && dock.bottom <= bar.bottom + 1;
      }), "精读向下滚动 300px 后顶栏未固定或节点头未随文滚走");
      const sheet = await lessonPage.locator(".read-sheet").boundingBox();
      const x = sheet.x - 20, y = 430;
      await lessonPage.mouse.move(x, y);
      await lessonPage.mouse.down();
      await lessonPage.mouse.move(x - 25, y + 12);
      await lessonPage.mouse.up();
      await lessonPage.mouse.click(sheet.x + 8, y);
      test(await lessonPage.isVisible(".read-sheet"), "背景拖选或面板内点击误关");
      await lessonPage.mouse.click(x, y);
      test(await lessonPage.isVisible(".read-sheet"), "精读页侧面点击误关");
      await lessonPage.keyboard.press("Escape");
      test(!await lessonPage.isVisible(".read-sheet") && await lessonPage.evaluate(() =>
        document.activeElement.matches(".lsm-canvas") && window.__learnLessonMap.stats().selected === 0),
        "精读 Esc 未返回星图或未回焦");
      await lessonPage.evaluate(() => { window.__labSetMotionPref("ambient", true); window.__labSetMotion("snappy"); });
      await lessonPage.emulateMedia({ reducedMotion: "reduce" });
      await chip.hover();
      await lessonPage.waitForFunction(() => !document.querySelector("#lesson-starmap-stage").getAnimations({ subtree: true }).length);
      await lessonPage.emulateMedia({ media: "print" });
      test(!await stage.isVisible() && await lessonPage.evaluate(() => getComputedStyle(document.body).backgroundColor === "rgb(255, 255, 255)"),
        "节内星图打印未隐藏或未切换白底");
      await lessonPage.close();
    }
    console.log("  已检验节内 Astrolabe 双风格、三层视差、星芒、脉冲、减动、打印与 Esc 回焦");
  } finally {
    test(!errors.length, "盲审回归报错 " + errors.join(" | "));
    await ctx.close();
  }
}

// Keep both tabs open throughout each operation. Reloading before the edit
// would hide a stale lesson snapshot or a drag bound to the wrong layout.
async function verifyLiveUpdates(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  ctx.setDefaultTimeout(15000);
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(e.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  });
  const test = (ok, msg) => check(engine, ok, msg);
  const [a, b] = await Promise.all([ctx.newPage(), ctx.newPage()]);
  const lesson = "math105/ch2/2.2", bio = "biol110/w1/1.1", cs = "cs201/w1/1.1";
  const course = id => baseUrl + "/courses/" + id + "/index.html";
  const unit = idx => a.locator('.edge-unit[data-idx="' + idx + '"]');
  const ear = async (idx, action) => {
    await unit(idx).locator(".ear-trigger").click();
    await unit(idx).locator('[data-ear-act="' + action + '"]').click();
  };
  const restore = async data => {
    await b.fill("#set-json-io", JSON.stringify(data));
    return waitForBackupImport(b);
  };
  const notes = () => a.evaluate(id => JSON.parse(localStorage.getItem("learn.notes.v1"))[id], lesson);
  const overlay = () => a.evaluate(() => JSON.parse(localStorage.getItem("learn.overlay.v1")));
  try {
    await Promise.all([b.goto(baseUrl + "/settings.html#data"), a.goto(baseUrl + "/review.html")]);
    for (const p of [a, b]) test(await p.evaluate(js => !!window.LearnStore &&
      [...document.scripts].some(s => s.textContent.includes(js)), STORE_RUNTIME_JS), "浏览器内联 Store 行尾或版本不匹配");
    await a.goto(course(lesson) + "#card-7");
    await ear(7, "note");
    const draft = unit(7).locator(".m-composer textarea");
    await draft.fill("待提交");
    await restore({ notes: { [lesson]: {
      0: { notes: ["A"] }, 1: { notes: ["B"] }, 6: { starred: true, notes: ["main example 1"] },
      11: { starred: true, notes: ["removed chapter"] },
    } } });
    await unit(7).locator(".ear-host.is-starred").waitFor();
    test(await draft.inputValue() === "待提交" && await unit(7).locator(".m-note p").textContent() === "main example 1" &&
      (await a.textContent(".ear-archive")).includes("removed chapter"), "恢复后批注、星标、旧版归档或草稿未同步");
    await ear(8, "star");
    await unit(8).locator(".ear-host.is-starred").waitFor();
    const saved = await notes();
    test(saved.$edition === 2 && saved[7]?.starred && saved[7].notes[0] === "main example 1" &&
      saved[8]?.starred && saved[0]?.notes.join() === "A,B" && Object.keys(saved.$legacy || {}).join() === "0,1,11" &&
      saved.$legacy[11].notes[0] === "removed chapter", "未重载即标星覆盖同节恢复数据");
    await unit(7).locator("[data-edit]").click();
    const editing = unit(7).locator(".m-edit-form textarea");
    await editing.fill("新版本");
    await restore({ notes: { [lesson]: { 6: { notes: ["外部追加"] } } } });
    await unit(7).getByText("外部追加", { exact: true }).waitFor();
    test(await editing.inputValue() === "新版本" && await draft.inputValue() === "待提交", "外部追加丢失编辑内容");
    await editing.press("Control+Enter");
    await draft.press("Control+Enter");
    // Web Locks 异步授予写权限。先确认两次提交已落盘且设置页已收到，再启动下一组并发操作。
    await unit(7).getByText("待提交", { exact: true }).waitFor();
    await b.waitForFunction(id => JSON.parse(localStorage.getItem("learn.notes.v1"))?.[id]?.[7]?.notes.join() ===
      "新版本,外部追加,待提交", lesson);
    test((await notes())[7].notes.join() === "新版本,外部追加,待提交", "同块更新覆盖外部追加内容");
    // 同时阻塞两端的写请求，确保测试覆盖实际竞争，不靠点击恰好落在 200ms 动画内。
    await waitForBackupImport(b, () => withNotesBlocked(b, async locked => {
      await unit(7).locator('[data-del="0"]').click();
      await b.fill("#set-json-io", JSON.stringify({ notes: { [lesson]: { 6: { notes: ["删除期间追加"] } } } }));
      await b.click("#btn-json-import");
      if (locked) await b.waitForFunction(async () =>
        (await navigator.locks.query()).pending.filter(l => l.name === "learn.notes.v1").length === 2);
    }));
    for (const page of [a, b]) {
      await page.waitForFunction(id => JSON.parse(localStorage.getItem("learn.notes.v1"))[id][7].notes.join() ===
        "外部追加,待提交,删除期间追加", lesson);
    }
    await unit(7).getByText("删除期间追加", { exact: true }).waitFor();
    test((await unit(7).locator(".m-note p").allTextContents()).join() === "外部追加,待提交,删除期间追加",
      "删除与导入后，界面批注和存储不一致");
    await b.evaluate(() => localStorage.removeItem("learn.notes.v1"));
    await a.waitForSelector(".ear-archive", { state: "detached" });
    await restore({ notes: { [lesson]: { 6: { starred: true } } } });
    await unit(7).locator(".ear-host.is-starred").waitFor();
    await ear(7, "note");
    await draft.fill("精简备份新增");
    await draft.press("Control+Enter");
    await unit(7).getByText("精简备份新增", { exact: true }).waitFor();
    const slim = (await notes())[7];
    test(slim.starred && slim.notes.join() === "精简备份新增", "仅星标备份不能新增批注");
    console.log("  已检验 Store 行尾、无刷新恢复后标星、归档与草稿同步、同块编辑删除、仅星标备份");

    const good = { layoutMode: "week", updatedAt: 10, notes: { [bio]: "保留" },
      positions: { week: { [bio]: { dx: 11, dy: 9 } }, tree: { [bio]: { dx: 7, dy: 5 } } } };
    const bad = { ...good, updatedAt: 20, positions: { ...good.positions, week: { [bio]: { dx: 1e100, dy: 0 } } } };
    await b.evaluate(data => localStorage.setItem("learn.overlay.v1", JSON.stringify(data)), { biol110: bad });
    await a.goto(course("cs201"));
    const focus = async () => {
      await a.keyboard.press("/");
      await a.fill(".sm-search input", "1.1");
      await a.press(".sm-search input", "Enter");
      await a.waitForSelector(".sm-preview.sm-visible .sm-memo");
    };
    await focus();
    await a.fill(".sm-memo", "未受影响");
    await a.click(".sm-save");
    const isolated = await overlay();
    test(isolated.cs201?.notes[cs] === "未受影响" && !isolated.biol110.positions.week[bio] &&
      isolated.biol110.positions.tree[bio].dy === 5 && isolated.biol110.notes[bio] === "保留", "本地坏坐标阻断他课或清空有效值");
    test((await restore({ overlays: { biol110: good } })).includes("更新 1 门课") &&
      (await overlay()).biol110.positions.week[bio]?.dx === 11, "正常备份不能修复已隔离坐标");
    test((await restore({ overlays: { biol110: bad } })).includes("跳过 1") &&
      (await overlay()).biol110.positions.week[bio]?.dx === 11, "越界备份未拒绝");
    await Promise.all([a.goto(course("biol110")), b.goto(course("biol110"))]);
    for (const next of ["tree", "week"]) {
      await focus();
      await a.click(".sm-preview .sm-close");
      const node = mapCard(a, bio);
      await node.hover();
      const box = await node.boundingBox();
      await a.mouse.down();
      await a.mouse.move(box.x + box.width / 2 + 20, box.y + box.height / 2 + 14, { steps: 4 });
      await b.click('.sm-mode[data-mode="' + next + '"]');
      await a.waitForSelector('.sm-map[data-layout="' + next + '"]');
      test(!(await mapStats(a)).selected, "切换布局未即时取消平移 " + next);
      await a.mouse.up();
      const rec = (await overlay()).biol110;
      test(rec.layoutMode === next && JSON.stringify(rec.positions) === JSON.stringify(good.positions),
        "松手覆盖目标布局偏移 " + next);
    }
    await a.reload();
    test(JSON.stringify((await overlay()).biol110.positions) === JSON.stringify(good.positions), "双向切换后重载偏移变化");
    console.log("  已检验本地极端坐标隔离、严格导入与拖动中双向切换布局");
  } finally {
    test(!errors.length, "实时更新页面报错 " + errors.join(" | "));
    await ctx.close();
  }
}

// 对照同一帧的有星、无星截图。解码原生 PNG，正文区逐像素相等，两侧必须真的画出星光。
async function marginPixels(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().filter(a => Number.isFinite(a.effect.getTiming().iterations)).map(a => a.finished.catch(() => {})));
  });
  // 等待切换阅读模式后的滚动、字体与目录位置稳定，避免把正文移动计成星光。
  await page.mouse.move(1, 1);
  await page.waitForTimeout(450);
  const shot = async () => (await page.screenshot({ animations: "disabled" })).toString("base64");
  const sky = page.locator(".reading-sky");
  const before = await shot();
  // 仅令 SVG 图案透明，保留遮罩、合成层与文字栅格化条件。
  await sky.evaluate(el => el.querySelectorAll("rect").forEach(r => r.style.fillOpacity = 0));
  const after = await shot();
  await sky.evaluate(el => el.querySelectorAll("rect").forEach(r => r.style.removeProperty("fill-opacity")));
  return page.evaluate(async images => {
    const canvas = document.createElement("canvas");
    const w = canvas.width = innerWidth, h = canvas.height = innerHeight;
    const ctx = canvas.getContext("2d"), frames = [];
    for (const png of images) {
      const img = new Image();
      img.src = "data:image/png;base64," + png;
      await img.decode();
      ctx.drawImage(img, 0, 0);
      frames.push(ctx.getImageData(0, 0, w, h).data);
    }
    const [a, b] = frames, counts = [0, 0, 0];
    const box = document.querySelector("#lesson-blocks").getBoundingClientRect();
    for (let i = 0; i < a.length; i += 4) {
      if (a[i] === b[i] && a[i+1] === b[i+1] && a[i+2] === b[i+2]) continue;
      const x = i / 4 % w;
      counts[x < box.left ? 0 : x >= box.right ? 2 : 1]++;
    }
    return counts;
  }, [before, after]);
}

async function verifyM6(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "no-preference" });
  ctx.setDefaultTimeout(10000);
  ctx.setDefaultNavigationTimeout(30000);
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(p.url() + " " + e.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  });
  const test = (ok, msg) => check(engine, ok, "M6 " + msg);
  const course = id => baseUrl + "/courses/" + id + "/index.html";
  const [page, settings] = await Promise.all([ctx.newPage(), ctx.newPage()]);
  const trigger = "#cp-more";
  const click = sel => settings.click(sel);
  const snapshot = () => settings.evaluate(() => window.LearnStore.exportPluginsSnapshot());
  try {
    await settings.goto(baseUrl + "/settings.html#motion");
    test(await settings.evaluate(() => {
      const pane = document.querySelector("#pane-motion");
      return pane.querySelectorAll(".set-card").length === 1 &&
        [...pane.querySelectorAll("[data-mt]")].map(e => e.dataset.mt).join() === "snappy,gentle,off" &&
        [...pane.querySelectorAll('[role="switch"]')].map(e => e.dataset.mp).join() === "ambient,radial" &&
        !pane.querySelector('[id^="ms-"],canvas,.motion-playground');
    }), "动效卡片档位、开关或旧试玩区异常");
    for (const mode of ["gentle", "snappy", "off"]) {
      await click('[data-mt="' + mode + '"]');
      test(await settings.getAttribute("html", "data-motion") === mode, "手感未切换 " + mode);
    }
    for (const state of ["off", "on"]) {
      await click('[data-mp="ambient"]');
      test(await settings.getAttribute("html", "data-ambient") === state, "氛围偏好未独立生效");
    }
    await settings.emulateMedia({ reducedMotion: "reduce" });
    await settings.waitForSelector('html[data-ambient="off"]');
    await settings.emulateMedia({ reducedMotion: "no-preference" });
    await settings.waitForSelector('html[data-ambient="on"][data-motion="off"]');
    await settings.evaluate(() => window.__labSetPalette("astrolabe"));
    await click('[data-tab="plugins"]');
    const caps = { biol110: 5, cs201: 6, math206: 7, math105: 8 };
    for (const [id, n] of Object.entries(caps)) {
      test((await settings.textContent('.pl-course[data-course-id="' + id + '"]')).includes("配备 " + n + "/8"), id + " 设置计数");
      await page.goto(course(id) + "#plugins");
      test(await page.isVisible("#cp-plugins:focus") && await page.locator(".cp-switch:enabled").count() === n &&
        await page.locator(".cp-switch:disabled .cp-chip").count() === 8 - n, id + " 抽屉焦点或标灰异常");
      await page.keyboard.press("Escape");
      test(await page.isVisible(trigger + ":focus") && !await page.isVisible("#cp-plugins"), id + " 抽屉未还焦");
      for (const [width, height] of [[1280, 800], [834, 1112], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await page.click('[data-am="atlas"]');
        await page.waitForSelector(".sm-stage");
        await page.click("#cp-more");
        test(await page.isVisible("#r-pl-cnt") && await page.isVisible('#cp-tools [aria-controls="cp-plugins"]') &&
          await page.isVisible('#cp-tools [data-href*="review.html"]'), id + " 课程工具入口缺失");
        await page.keyboard.press("Escape");
        const defects = await page.evaluate(async () => {
          await document.fonts.ready;
          const rect = sel => document.querySelector(sel).getBoundingClientRect();
          const map = rect(".sm-map"), issues = [];
          if (document.querySelector(".atlas-hero,.atlas-rail,.ah-exam-card,#ah-switch,.mastery-dist") ||
              !rect("#cp-resume").width || !rect(".cp-title h1").width || !rect("#cp-more").width || !rect("#cp-filter-btn").width || rect("#cp-tools").width || rect("#cp-filter").width ||
              document.documentElement.scrollWidth > innerWidth || Math.abs(map.top) > 1 ||
              map.left > 1 || map.width < innerWidth - 1 || Math.abs(map.bottom - innerHeight) > 1) issues.push("全屏与标题");
          const sels = [".cp-title", "#cp-view-switch", "#cp-more", ".sm-actions", ".sm-mini"];
          if (!document.querySelector(".sm-actions #cp-filter-btn")) issues.push("filter-not-in-actions");
          for (const [i, sel] of sels.entries()) {
            const a = rect(sel);
            if (!a.width || a.left < -1 || a.right > innerWidth + 1 || a.bottom > innerHeight + 1) issues.push(sel);
            for (const peer of sels.slice(i + 1)) {
              const b = rect(peer);
              if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) issues.push(sel + "/" + peer);
            }
          }
          return issues;
        });
        test(!defects.length, id + " " + width + " 画布重叠或越界 " + defects);
        const labels = id === "math105" ? "Ch2,Ch4,Ch5,Ch7,Ch9" :
          id === "math206" ? "W0,W1,W2,W3,W4,W5,W6,W7" : "W1,W2,W3,W4,W5,W6,W7";
        test(await page.evaluate(() => window.__learnSkillMap.groups.map(g => g.mark).join()) === labels, id + " 章节水印错位");
        if (width === 390) {
          for (const pure of [true, false]) {
            const clipped = await page.evaluate(async pure => {
              window.LearnStore.setGlobalPurity(pure);
              await document.fonts.ready;
              const failures = [];
              const dock = document.querySelector(".cp-dock");
              const tabs = dock.querySelector("#cp-view-switch"), links = dock.querySelector("#cp-more");
              if (document.documentElement.scrollWidth > innerWidth || dock.scrollWidth > dock.clientWidth ||
                  tabs.scrollWidth > tabs.clientWidth || tabs.getBoundingClientRect().right > links.getBoundingClientRect().left)
                failures.push("工具坞横溢");
              for (const button of dock.querySelectorAll("#cp-view-switch button,.cp-trigger")) {
                const bounds = button.parentElement.getBoundingClientRect();
                const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
                while (walker.nextNode()) {
                  const node = walker.currentNode;
                  if (!node.textContent.trim() || node.parentElement.closest("svg") || !node.parentElement.getClientRects().length) continue;
                  const range = document.createRange();
                  range.selectNodeContents(node);
                  const r = range.getBoundingClientRect();
                  if (!r.width || r.left < bounds.left || r.right > bounds.right || r.top < bounds.top || r.bottom > bounds.bottom ||
                      !button.contains(document.elementFromPoint(r.right - 1, r.top + r.height / 2))) failures.push(node.textContent);
                }
              }
              return failures;
            }, pure);
            test(!clipped.length, id + " 390px 纯净=" + pure + " 文字裁切 " + clipped);
          }
          console.log("  M6 " + id + " 390×844 纯净开关 / 水印 " + labels);
        }
        if (id !== "biol110") continue;
        await page.click('[data-am="compact"]');
        await page.locator(".cp-index").nth(2).click();
        await page.waitForFunction(() => {
          const rail = document.querySelector(".vmap-jumps[data-slide-group]");
          const target = rail?.querySelectorAll(".cp-index")[2];
          const thumb = rail?.querySelector(".lab-slider-thumb");
          if (!thumb || target.getAttribute("aria-current") !== "location" || !target.classList.contains("is-on")) return false;
          const a = target.getBoundingClientRect(), b = thumb.getBoundingClientRect();
          return ["top", "left", "width", "height"].every(k => Math.abs(a[k] - b[k]) <= 1);
        });
        test(await page.evaluate(() => {
          const nav = document.querySelector(".vmap-jumps"), rail = nav.getBoundingClientRect();
          const cards = [...document.querySelectorAll(".cp-entry")].map(e => e.getBoundingClientRect());
          return document.documentElement.scrollWidth <= innerWidth && getComputedStyle(nav).position === "sticky" &&
            (innerWidth <= 860 || rail.right < cards[0].left) &&
            cards.every((r, i) => !i || r.top - cards[i - 1].bottom >= 13 && Math.abs(r.left - cards[0].left) < 1);
        }), width + " 目录索引、单列间距或横溢");
        await page.evaluate(() => { document.getElementById("pane-ledger").scrollTop = 0; });
        await page.click('[data-am="atlas"]');
      }
      await page.setViewportSize({ width: 1280, height: 800 });
    }
    await page.goto(baseUrl + "/plugin-guide.html");
    for (const [id, n] of Object.entries(caps)) {
      await page.locator("#pg-sim-seg").getByRole("button", { name: new RegExp(id.replace(/(\D+)(\d+)/, "$1 $2"), "i") }).first().click();
      test((await page.textContent("#pg-scope")).includes("配备 " + n + "/8") &&
        await page.locator(".pg-cur-st").filter({ hasText: "本课未配备" }).count() === 8 - n, id + " 说明页能力不符");
    }
    console.log("  M6 四课三端全屏 / 周次目录 / 四课能力 5、6、7、8 / 手感与系统减动");

    await settings.locator('[data-course-id="biol110"] a').click();
    await settings.waitForSelector("#cp-plugins:focus");
    await click('[data-pl="crossbridge"]');
    await page.goto(course("cs201") + "#r-pl-list");
    test(await page.isVisible("#cp-plugins:focus") && await page.isVisible('.cp-switch[data-pl="crossbridge"][aria-checked="true"]') &&
      !(await mapNodes(settings)).some(n => n.bridges) && (await mapNodes(page)).some(n => n.bridges), "BIOL 关闭桥串扰 CS");
    await settings.goto(baseUrl + "/settings.html#plugins");
    await click('[data-pp="full"]');
    const custom = await snapshot();
    test(custom.courses.biol110.crossbridge === false && custom.global.crossbridge, "默认预设覆盖了单课");
    await click("#set-pl-purity");
    await page.waitForSelector("#cp-pure");
    test(!await page.locator(".cp-switch:enabled").count() && !(await mapNodes(page)).some(n => n.bridges), "纯净模式仍有入口");
    await click("#set-pl-purity");
    await page.waitForFunction(() => window.__learnSkillMap.nodes.some(n => n.bridges));
    test(JSON.stringify(custom) === JSON.stringify(await snapshot()), "退出纯净模式未还原");
    await click("#set-pl-sync");
    test(!Object.keys((await snapshot()).courses).length, "全课同步后仍有覆盖");

    await page.goto(course("biol110"));
    await page.evaluate(() => window.__labSetPalette("paper"));
    await page.waitForFunction(() => !window.__learnSkillMap.stats().colors.astro);
    await page.evaluate(() => window.__labSetPalette("astrolabe"));
    await page.waitForFunction(() => window.__learnSkillMap.stats().colors.astro);
    test(!(await mapStats(page)).ambient, "关闭界面动效时星图仍在自动绘制");
    await page.evaluate(() => window.__labSetMotion("snappy"));
    await page.waitForFunction(() => window.__learnSkillMap.stats().ambient);
    for (const left of [false, true]) {
      const id = await page.evaluate(left => {
        const m = window.__learnSkillMap;
        return m.nodes.find(({ id }) => {
          const r = m.getNodeRect(id), x = r.left + r.width / 2;
          return (x > innerWidth / 2) === left && document.elementFromPoint(x, r.top + r.height / 2)?.matches(".sm-canvas");
        }).id;
      }, left);
      const selected = mapCard(page, id);
      await selected.click();
      const preview = page.locator("aside#sm-1-preview");
      await preview.locator(".sm-memo").fill("草稿 " + id);
      const memo = await preview.locator(".sm-memo").elementHandle();
      await preview.locator(".sm-fold").click();
      test(await preview.evaluate((el, left) => el.inert && el.classList.contains("sm-left") === left, left) &&
        await page.locator(".sm-ear").evaluate((ear, left) => {
          const r = ear.getBoundingClientRect();
          return (left ? r.left < 1 : r.right >= innerWidth - 1) &&
            getComputedStyle(ear.querySelector("span")).writingMode === "vertical-rl";
        }, left) && (await selected.state()).level === "self" && (await mapStats(page)).selected === id, "预览折叠方向、耳标或聚光错误");
      await page.click(".sm-ear");
      test(await memo.evaluate((el, id) => el.isConnected && el.value === "草稿 " + id && el.closest(".sm-visible") !== null, id),
        "耳标展开丢失原草稿");
      await preview.locator(".sm-fold").click();
      if (left) await page.click(".sm-stage", { position: { x: 5, y: 210 } });
      else await page.keyboard.press("Escape");
      test(!await page.isVisible(".sm-ear") && !await page.locator(".sm-visible").count() && !(await mapNodes(page)).some(n => n.level),
        "退出折叠预览残留聚光 " + left);
    }
    const stage = await page.locator(".sm-stage").boundingBox();
    await page.mouse.move(stage.x + 15, stage.y + 210);
    const opacity = async () => (await mapStats(page)).phase;
    await page.mouse.down();
    const initialSky = (await mapStats(page)).parallax;
    const idle = await opacity();
    for (let i = 1; i <= 6; i++) {
      await page.mouse.move(stage.x + 15 + i * 8, stage.y + 210);
      await page.waitForTimeout(40);
    }
    const drag = await opacity();
    await page.mouse.up();
    await page.waitForFunction(x => Math.abs(window.__learnSkillMap.stats().parallax.x - x - 48 * .22) < .5, initialSky.x);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, -20);
      await page.waitForTimeout(40);
    }
    test(idle !== drag && drag !== await opacity() && (await mapStats(page)).parallax.scale !== initialSky.scale, "平移或缩放中星光停止");
    console.log("  M6 插件深链 / 分课隔离 / 默认、纯净、同步 / 两侧耳标草稿与聚光 / 连续星光");

    const math = await ctx.newPage();
    await math.goto(course("math105/ch7/7.1"));
    await math.click('[data-read-to="scroll"]');
    await math.click("[data-scratch-toggle]");
    await page.goto(course("math206/w1/1.4"));
    await page.click('[data-read-to="scroll"]');
    await page.click("[data-scratch-toggle]");
    const update = (id, patch) => settings.evaluate(({ id, patch }) => window.LearnStore.setPlugins(patch, id), { id, patch });
    const five = ["figure", "anatomy", "scaffold", "redsheet", "scratch"];
    const toggle = on => update("math206", Object.fromEntries(five.map(k => [k, on])));
    // 贝叶斯图按输入绘制。隐藏时即使收到参数变化，也不能重绘或更新读数。
    const redraw = () => page.evaluate(() => {
      const input = document.querySelector("[data-pb-h]"), out = document.querySelector("[data-pb-h-val]");
      const before = out.textContent;
      input.value = input.value === "0.2" ? "0.3" : "0.2";
      input.dispatchEvent(new Event("input"));
      return before !== out.textContent;
    });
    test(await redraw(), "贝叶斯图启动异常");
    await toggle(false);
    await page.waitForSelector("body.pl-no-scaffold.pl-no-scratch");
    test(await page.locator(".is-plugin-off:is(.fig-card,.anat-card)").count() === 2 &&
      !await page.isVisible(".fig-card") && !await page.isVisible(".anat-card") && !await page.isVisible("[data-scratch-toggle]") &&
      await page.isDisabled("#btn-cloze") && !await redraw(), "§1.4 五插件未同步停用");
    test(await math.isVisible(".scratch-fold.is-open") && await math.isVisible(".anat-card") &&
      await math.isEnabled("#btn-cloze") && !await math.locator("body.pl-no-scaffold").count(), "§7.1 被其他课程影响");
    await toggle(true);
    await page.waitForSelector(".fig-card:not(.is-plugin-off)");
    test(await redraw(), "重新开启活图未恢复渲染");
    await math.close();
    // 另用连续绘制的膜模型实测关闭时停帧。
    await page.goto(course("biol110/w2/2.1"));
    // 关闭第三页后 Chrome 可能把设置页放在前台，令学案 rAF 限频至 1 Hz。
    // 保持学案在前台，区分滚出视口与被其他页签遮住这两种休眠原因。
    await page.bringToFront();
    await page.evaluate(() => window.__labSetMotion("snappy"));
    await page.click('[data-read-to="scroll"]');
    await page.locator(".fig-card").scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const cv = document.querySelector("[data-fig-canvas]");
      window.draws = 0;
      new MutationObserver(() => window.draws++).observe(cv, { attributes: true, attributeFilter: ["width"] });
    });
    await page.waitForFunction(() => window.draws > 2);
    const measure = async (label, active) => {
      // 视口和跨页签恢复都是异步的。等到新首帧，再独立检查后续至少两次重绘。
      // 停绘仍按原来的等待时间和采样窗严格检查零次。
      if (active) {
        const before = await page.evaluate(() => window.draws);
        await page.waitForFunction(n => window.draws > n, before, { timeout: 5000 });
      } else {
        await page.waitForTimeout(350);
      }
      const sampleMs = ci ? (active ? 800 : 400) : 1000;
      const count = await page.evaluate(async ms => {
        const start = window.draws;
        await new Promise(resolve => setTimeout(resolve, ms));
        return window.draws - start;
      }, sampleMs);
      console.log("  M6 膜模型 " + label + " · " + sampleMs + "ms 重绘 " + count);
      test(active ? count > 1 : count === 0, "膜模型 " + label + " 重绘次数异常 " + count);
    };
    await measure("可见", true);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForFunction(() => document.querySelector("[data-fig-canvas]").getBoundingClientRect().bottom < 0);
    await measure("离屏", false);
    await page.locator(".fig-card").scrollIntoViewIfNeeded();
    await measure("回到视口", true);
    for (const mode of ["off", "snappy"]) {
      await settings.evaluate(mode => window.__labSetMotion(mode), mode);
      await page.waitForFunction(m => document.documentElement.dataset.motion === m, mode);
      await measure("跨页签 " + mode, mode !== "off");
    }
    await update("biol110", { figure: false });
    await page.waitForSelector(".fig-card.is-plugin-off", { state: "attached" });
    const frozen = await page.evaluate(() => window.draws);
    await page.waitForTimeout(250);
    test(frozen === await page.evaluate(() => window.draws), "连续活图关闭后仍在绘制");
    await update("biol110", { figure: true });
    await page.waitForFunction(n => window.draws > n, frozen);
    await settings.evaluate(() => window.__labSetMotion("off"));

    await update("math206", { scratch: false });
    const bank = JSON.parse(fs.readFileSync(path.join(SERVE_ROOT, "review.html"), "utf8").match(/var BANK=(.+);/)[1]);
    const pair = ["math206", "math105"].map(id => bank.find(q => q.courseId === id && q.kind === "drill"));
    await settings.evaluate(items => items.forEach((q, i) =>
      window.LearnStore.upsertLedger({ ...q, state: i ? "fuzzy" : "pit" })), pair);
    await page.goto(baseUrl + "/review.html");
    const pad = '[data-rv-wmode="pad"]';
    test((await page.textContent("#rv-q-rem")).includes("2") && !await page.isVisible(pad) &&
      (await page.getAttribute("#rv-top-src-link", "data-href")).includes("math206"), "混排首题未采用 MATH 206 开关");
    await page.click('[data-rv-grade="ok"]');
    await page.waitForSelector('#rv-top-src-link[data-href*="math105"]', { state: "attached" });
    await page.click(pad);
    await page.waitForSelector(".rv-work-area canvas");
    await update("math105", { scratch: false });
    await page.waitForSelector(pad, { state: "hidden" });
    await update("math105", { scratch: true });
    await page.waitForSelector(".rv-work-area canvas");
    console.log("  M6 跨页签五插件 / 贝叶斯图与连续活图停绘 / 另一课隔离 / 复盘混排手写");

    await page.setViewportSize({ width: 1600, height: 950 });
    await page.goto(course("math105/ch7/7.1"));
    // 上一节已持久化顺读偏好。先显式切回星图，再验证三种阅读状态。
    await page.click('[data-read-to="starmap"]');
    await page.waitForSelector('#mv-scroll[data-read-mode="starmap"] .lsm-canvas');
    const sky = page.locator(".reading-sky");
    test(await sky.count() === 1 && !await sky.isVisible(), "星图模式泄漏阅读页星光");
    await lessonCard(page).click();
    for (const name of ["node", "scroll"]) {
      if (name === "scroll") await page.click('[data-read-to="scroll"]');
      await page.waitForSelector('#mv-scroll[data-read-mode="' + name + '"]');
      await page.waitForSelector(".reading-sky.is-breathing");
      test(await sky.evaluate(el => {
        const s = getComputedStyle(el);
        return s.color === "rgb(230, 194, 122)" && Number(s.opacity) > 0 && Number(s.opacity) <= .5 &&
          s.pointerEvents === "none" && el.querySelectorAll("pattern path").length >= 4 &&
          [...el.querySelectorAll("path,circle")].every(e => !/129, 226, 227|32, 88, 102/.test(getComputedStyle(e).fill + getComputedStyle(e).stroke));
      }), name + " 页边星光颜色、亮度或交互错误");
      const pixels = await marginPixels(page);
      test(pixels[0] > 100 && pixels[1] === 0 && pixels[2] > 100, name + " 星光像素异常 " + pixels);
      console.log("  M6 " + name + " 星光差异像素（左 / 正文 / 右） " + pixels.join(" / "));
      await page.emulateMedia({ media: "print" });
      test(!await sky.isVisible(), name + " 打印残留星光");
      await page.emulateMedia({ media: "screen" });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    test(!await sky.isVisible(), "手机星光未隐藏");

    await click("#set-pl-purity");
    await click('[data-tab="data"]');
    await click("#btn-json-export");
    const backup = JSON.parse(await settings.inputValue("#set-json-io"));
    test(backup.version === 2 && backup.globalPurity && backup.courses.math206.scratch === false &&
      backup.courses.math105.scratch && backup.motion.prefs.ambient, "v2 备份丢失分课设置");
    const restore = async data => {
      await settings.fill("#set-json-io", JSON.stringify(data));
      await waitForBackupImport(settings);
    };
    await restore({ version: 1, plugins: { figure: false } });
    const v1 = await snapshot();
    test(!v1.global.figure && v1.globalPurity && isDeepStrictEqual(v1.courses, backup.courses), "v1 错改覆盖或纯净总闸");
    await click("#btn-factory-reset");
    await click("#btn-factory-reset");
    test(await settings.evaluate(() => !Object.keys(localStorage).some(k => k.startsWith("learn-plugins-")) &&
      window.__labMotionMode() === "snappy" && window.__labMotionPrefs().ambient), "出厂设置残留插件配置");
    await restore(backup);
    const restored = await snapshot();
    test(Object.keys(restored).every(k => isDeepStrictEqual(restored[k], backup[k])), "v2 导入未无损还原");
    console.log("  M6 v1、v2 导入导出 / 恢复出厂");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

// 两个独立脚本上下文共享真实 localStorage。每轮先验收实时状态，再重载两页核对持久值。
async function verifyPluginRaces(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(e.message));
    p.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  });
  const test = (ok, msg) => check(engine, ok, "M6 " + msg);
  const tabs = await Promise.all([ctx.newPage(), ctx.newPage()]);
  const [a, b] = tabs;
  const both = fn => Promise.all(tabs.map(fn));
  const url = id => baseUrl + "/courses/" + id + "/index.html";
  const read = (tab, global) => tab.evaluate(global => {
    const api = window.LearnStore;
    const disk = JSON.parse(localStorage.getItem(global ? api.KEYS.plugins : api.KEYS.coursePluginsPrefix + "math206"));
    const snapshot = api.exportPluginsSnapshot();
    const saved = global ? snapshot.global : snapshot.courses.math206 ?? null;
    const ui = Object.fromEntries(["figure", "scratch"].map(id =>
      [id, document.querySelector('[data-pl="' + id + '"]')?.getAttribute("aria-checked") ?? null]));
    const error = document.querySelector("#cp-error").textContent;
    const ok = !!disk && Object.keys(disk).length === (global ? 8 : 2) &&
      Object.values(disk).every(value => typeof value === "boolean") &&
      Object.keys(ui).every(id => disk[id] === false && saved?.[id] === false && ui[id] === "false") && !error;
    return { ok, disk, saved, ui, error };
  }, global);
  // 只轮询读数，不重发点击、不刷新。写入、补丁合并和回传 UI 可以分属三次任务。
  // 两页必须在同一次采样中都满足原断言，并保持到下一次采样。
  async function waitForLive(global) {
    const start = performance.now();
    let previousOK = false;
    for (;;) {
      const states = await both(p => read(p, global));
      const ready = states.every(s => s.ok);
      const elapsed = performance.now() - start;
      if ((ready && previousOK && elapsed >= 150) || states.some(s => s.error) || elapsed >= 5000)
        return { states, elapsed: Math.round(elapsed), ok: ready && previousOK && elapsed >= 150 };
      previousOK = ready;
      await a.waitForTimeout(50);
    }
  }
  try {
    await both(p => p.goto(url("math206") + "#r-pl-list"));
    for (const [mode, fullRounds] of [["UI", 15], ["API", 18], ["global", 15]]) {
      const rounds = ci ? 4 : fullRounds;
      const global = mode === "global";
      let lost = 0;
      for (let round = 0; round < rounds; round++) {
        await a.evaluate(global => {
          const api = window.LearnStore;
          api.clearPluginOverride("math206");
          if (global) api.setGlobalPlugins({ figure: true, scratch: true });
        }, global);
        await both(async p => {
          // 课程脚本先注册 watchPlugins、同步计数，再处理抽屉深链。等待实际可用的按钮。
          if (mode === "UI" && !await p.isVisible("#cp-plugins")) {
            await p.click("#cp-more");
            await p.click('[aria-controls="cp-plugins"]');
          }
          await p.waitForFunction(ui => {
            const api = window.LearnStore;
            if (!api || !document.querySelector("#r-pl-cnt")?.textContent) return false;
            if (ui && !document.querySelector('[aria-controls="cp-plugins"][aria-expanded="true"]')) return false;
            const plugins = api.getPlugins("math206");
            return ["figure", "scratch"].every(id => {
              const button = document.querySelector('.cp-switch[data-pl="' + id + '"]');
              return plugins[id] && button?.getAttribute("aria-checked") === "true" &&
                !button.disabled && (!ui || button.getClientRects().length > 0);
            });
          }, mode === "UI");
        });
        const at = Date.now() + 80;
        await both((p, i) => p.evaluate(async ({ mode, at, id }) => {
          if (mode === "UI") {
            const button = document.querySelector('[data-pl="' + id + '"]');
            await new Promise(r => setTimeout(r, Math.max(0, at - Date.now())));
            button.click();
          } else if (mode === "global") window.LearnStore.setGlobalPlugins({ [id]: false });
          else window.LearnStore.setPlugins({ [id]: false }, "math206");
        }, { mode, at, id: i ? "scratch" : "figure" }));
        const live = await waitForLive(global);
        await both(p => p.reload());
        const persisted = await both(p => read(p, global));
        if (!live.ok || !persisted.every(s => s.ok)) {
          lost++;
          console.error(JSON.stringify({ engine, mode, round, elapsedMs: live.elapsed, live: live.states, persisted }));
        }
      }
      test(!lost, mode + " 插件并发丢写 " + lost + "/" + rounds);
      console.log("  M6 插件 " + mode + " · " + rounds + " 轮 · UI / 磁盘 / 快照 / 重载丢写 " + lost);
    }

    // 期望值来自操作语义。B 同步返回的导出可能早于另一页的 storage 通知和合并。
    const failuresBeforeOverwrite = failures;
    const defaults = await a.evaluate(() => window.LearnStore.DEFAULTS.plugins);
    const inspect = () => both(p => p.evaluate(() => {
      const api = window.LearnStore;
      const ui = Object.fromEntries(["figure", "scratch", "anatomy"].map(id =>
        [id, document.querySelector('[data-pl="' + id + '"]').getAttribute("aria-checked")]));
      return { saved: api.exportPluginsSnapshot(), ui, error: document.querySelector("#cp-error").textContent,
        disk: JSON.parse(localStorage.getItem(api.KEYS.coursePluginsPrefix + "math206")) };
    }));
    async function expectOverrides(action, entries) {
      const expected = { version: 2, global: defaults, globalPurity: false, plugins: defaults,
        courses: entries ? { math206: entries } : {} };
      const start = performance.now();
      let stableSince, initial;
      for (;;) {
        const states = await inspect();
        initial ??= states;
        const elapsed = performance.now() - start;
        const good = states.every(s => !s.error && isDeepStrictEqual(s.disk, entries) &&
          isDeepStrictEqual(s.saved, expected) && Object.entries(s.ui).every(([id, on]) =>
            on === String(entries?.[id] ?? defaults[id])));
        if (!good) stableSince = undefined;
        else stableSince ??= elapsed;
        if (good && elapsed - stableSince >= 150) return;
        if (states.some(s => s.error) || elapsed >= 5000) {
          console.error(JSON.stringify({ engine, action, expected, initial, states, elapsedMs: Math.round(elapsed) }));
          test(false, action + " 恢复了旧插件意图或未收敛");
          return;
        }
        await a.waitForTimeout(50);
      }
    }
    const seed = { figure: false, scratch: false };
    const set = (p, patch) => p.evaluate(patch => window.LearnStore.setPlugins(patch, "math206"), patch);
    await a.evaluate(() => window.LearnStore.resetAllPlugins());
    await expectOverrides("初始重置", null);
    // 同字段「覆盖」需要因果顺序。A 的 setItem 返回时，B 的 Storage 副本可能仍为空。
    // 在 B 读到旧值的同一任务里写一次，不依赖 storage 事件或 UI 已刷新。
    // 不同字段的并发写入继续由上面的 UI / API / global 三组独立覆盖。
    await set(a, seed);
    await b.waitForFunction(seed => {
      const api = window.LearnStore;
      const current = api.getCoursePluginOverrides("math206");
      return current.figure === seed.figure && current.scratch === seed.scratch;
    }, seed, { polling: 25, timeout: 5000 });
    const overwrite = await b.evaluate(() => {
      const api = window.LearnStore;
      const before = api.getCoursePluginOverrides("math206");
      api.setPlugins({ figure: true }, "math206");
      return { before, after: api.getCoursePluginOverrides("math206") };
    });
    test(isDeepStrictEqual(overwrite.before, seed) && isDeepStrictEqual(overwrite.after, { figure: true, scratch: false }),
      "overwrite 覆盖前后存储值错误 " + JSON.stringify(overwrite));
    await expectOverrides("overwrite", { figure: true, scratch: false });
    await set(b, { scratch: true });
    await expectOverrides("overwrite 后续改手写", { figure: true, scratch: true });

    // A 的写后值也曾是旧基点。B 在一个任务里切走再切回，投递第一条时
    // 磁盘已经回到相同值，不能重放中间的 figure:false。
    await a.evaluate(() => {
      window.LearnStore.setPlugins({ scratch: false }, "math206");
      window.LearnStore.setPlugins({ scratch: true }, "math206");
    });
    await expectOverrides("本地往返", { figure: true, scratch: true });
    await b.evaluate(() => {
      window.LearnStore.setPlugins({ figure: false }, "math206");
      window.LearnStore.setPlugins({ figure: true }, "math206");
    });
    await expectOverrides("远端往返", { figure: true, scratch: true });
    await both(p => p.reload());
    await expectOverrides("覆盖重载", { figure: true, scratch: true });
    if (failures === failuresBeforeOverwrite) console.log("  M6 同字段覆盖 / 后续手写变更 / 双页连续往返与重载通过");

    for (const action of ["clear", "sync", "import", "reset"]) {
      await set(a, seed);
      await expectOverrides(action + " 写前", action === "reset" ? { ...seed, anatomy: false } : seed);
      await b.evaluate(action => {
        const api = window.LearnStore;
        if (action === "clear") api.clearPluginOverride("math206", "figure");
        if (action === "sync") api.applyPluginsToAllCourses({ figure: true, scratch: true });
        if (action === "import") api.importPluginsSnapshot({ version: 2, global: {}, globalPurity: false, courses: { math206: { anatomy: false } } });
        if (action === "reset") api.resetAllPlugins();
      }, action);
      await expectOverrides(action, action === "clear" ? { scratch: false } : action === "import" ? { anatomy: false } : null);
    }
    test(await a.evaluate(() => {
      const api = window.LearnStore, saved = Storage.prototype.setItem;
      let notified = 0;
      const listener = () => notified++;
      addEventListener("learn:plugins", listener);
      try {
        Storage.prototype.setItem = function(k, v) {
          if ([api.KEYS.plugins, api.KEYS.coursePluginsPrefix + "math206"].includes(k)) throw new DOMException("full", "QuotaExceededError");
          return saved.call(this, k, v);
        };
        return [api.setPlugins({ figure: false }, "math206"), api.setGlobalPlugins({ scratch: false })]
          .every(r => r.ok === false && r.error.name === "QuotaExceededError") &&
          !notified && api.getPlugins("math206").figure && api.getPlugins("math206").scratch;
      } finally {
        Storage.prototype.setItem = saved;
        removeEventListener("learn:plugins", listener);
      }
    }), "插件写失败仍修改值或通知订阅者");

    const id = "biol110/w1/1.1";
    await both(p => p.goto(url("biol110")));
    const save = value => b.evaluate(({ id, value }) =>
      window.LearnStore.saveCourseOverlay("biol110", { notes: { [id]: value } }).ok, { id, value });
    const disk = async value => (await both(p => p.evaluate(id =>
      JSON.parse(localStorage.getItem("learn.overlay.v1")).biol110.notes[id], id))).every(note => note === value);
    await mapCard(a, id).click();
    await a.fill(".sm-memo", "draftA");
    for (const value of ["savedB", "savedB2"]) {
      test(await save(value), "页签 B 保存失败 " + value);
      await a.waitForFunction(({ id, value }) =>
        window.LearnStore.getCourseOverlay("biol110").notes[id] === value, { id, value });
      await a.waitForTimeout(120);
      if (value === "savedB") {
        test(await a.isVisible(".sm-memo:focus") && await a.inputValue(".sm-memo") === "draftA", "远端保存打断便签编辑");
        await a.click(".sm-fold");
        await a.waitForSelector(".sm-ear");
      } else {
        await a.click(".sm-ear");
        test(await a.inputValue(".sm-memo") === "draftA", "收起期间外部更新丢失未提交草稿");
      }
      test(await disk(value), "折叠或展开误提交草稿，覆盖 " + value);
    }
    await a.click(".sm-save");
    await b.waitForFunction(id => window.LearnStore.getCourseOverlay("biol110").notes[id] === "draftA", id);
    test(await disk("draftA"), "显式保存未提交草稿");
    console.log("  M6 远端改写、清除、同步、导入、重置 / 配额失败零通知 / 折叠保留 draftA 与 savedB、savedB2");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

async function verifyResponsive(browser, engineName) {
  const ctx = await browser.newContext({ viewport: { width: 1180, height: 820 } });
  try {
    /* 1. iPad 横屏 (1180x820)：§9.5 草稿纸 + 例题 WAAPI 折展 + 航图平滑滚动 + 昼夜连点 */
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push("pageerror: " + page.url() + " " + e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errs.push("console.error: " + m.text());
    });

    await page.goto(`${baseUrl}/courses/math105/ch9/9.5/index.html`, { waitUntil: "load" });
    check(engineName, await page.isVisible('#mv-scroll[data-read-mode="starmap"] .lsm-canvas'), "iPad 未默认星图");
    await page.click('[data-read-to="scroll"]');
    const ov1 = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    check(engineName, ov1, "9.5 iPad 横屏发生横向溢出");

    // 展开草稿纸并核验 WebKit 护盾 + Apple Pencil / 掌托 / 单指平移
    await page.click("[data-scratch-toggle]");
    await page.waitForTimeout(450);

    const scratchRes = await page.evaluate(async () => {
      const wrap = document.querySelector(".scratch-wrap");
      const cv = wrap.querySelector("canvas");
      const chip = wrap.querySelector(".tool-chip");
      const csWrap = getComputedStyle(wrap);
      const csCv = getComputedStyle(cv);
      const csChip = getComputedStyle(chip);
      const rect = cv.getBoundingClientRect();
      const mk = (type, init) =>
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          clientX: rect.left + 80,
          clientY: rect.top + 80,
          ...init,
        });

      // 模拟 Apple Pencil 落笔 + 并发大面积手掌触控 (130px)
      cv.dispatchEvent(mk("pointerdown", { pointerId: 11, pointerType: "pen", isPrimary: true }));
      cv.dispatchEvent(mk("pointerdown", { pointerId: 12, pointerType: "touch", width: 130, height: 130, isPrimary: false }));
      cv.dispatchEvent(mk("pointermove", { pointerId: 11, pointerType: "pen", clientX: rect.left + 140, clientY: rect.top + 110 }));
      cv.dispatchEvent(mk("pointermove", { pointerId: 11, pointerType: "pen", clientX: rect.left + 210, clientY: rect.top + 95 }));
      cv.dispatchEvent(mk("pointerup", { pointerId: 11, pointerType: "pen", clientX: rect.left + 210, clientY: rect.top + 95 }));

      const pencilBtn = wrap.querySelector("[data-pencil-only]");
      const pencilOn = pencilBtn && pencilBtn.getAttribute("aria-pressed") === "true";
      const savedAfterPen = JSON.parse(localStorage.getItem("learn.scratch.v1") || "{}");
      const penKey = Object.keys(savedAfterPen)[0];
      const penPts = penKey && savedAfterPen[penKey][0] ? savedAfterPen[penKey][0].pts.length : 0;

      // 等待 400ms 越过掌托静默窗，用真实 iPad 指尖直径 (48px) 单指平移画布（不应新增笔迹）
      await new Promise((r) => setTimeout(r, 400));
      const strokeCountBeforePan = penKey ? savedAfterPen[penKey].length : 0;
      cv.dispatchEvent(mk("pointerdown", { pointerId: 13, pointerType: "touch", width: 48, height: 48, isPrimary: true, clientX: rect.left + 100, clientY: rect.top + 100 }));
      cv.dispatchEvent(mk("pointermove", { pointerId: 13, pointerType: "touch", width: 48, height: 48, isPrimary: true, clientX: rect.left + 170, clientY: rect.top + 125 }));
      cv.dispatchEvent(mk("pointerup", { pointerId: 13, pointerType: "touch", width: 48, height: 48, isPrimary: true, clientX: rect.left + 170, clientY: rect.top + 125 }));

      const homeShown = wrap.querySelector("[data-scratch-home]").classList.contains("is-show");
      const savedAfterPan = JSON.parse(localStorage.getItem("learn.scratch.v1") || "{}");
      const strokeCountAfterPan = penKey && savedAfterPan[penKey] ? savedAfterPan[penKey].length : 0;

      // INV-6 回归：关闭「仅笔写」后，真实 iPad 指尖 (48px) 必须能正常落墨成线！
      pencilBtn.click();
      cv.dispatchEvent(mk("pointerdown", { pointerId: 14, pointerType: "touch", width: 48, height: 48, isPrimary: true, clientX: rect.left + 90, clientY: rect.top + 150 }));
      cv.dispatchEvent(mk("pointermove", { pointerId: 14, pointerType: "touch", width: 48, height: 48, isPrimary: true, clientX: rect.left + 155, clientY: rect.top + 165 }));
      cv.dispatchEvent(mk("pointermove", { pointerId: 14, pointerType: "touch", width: 48, height: 48, isPrimary: true, clientX: rect.left + 215, clientY: rect.top + 155 }));
      cv.dispatchEvent(mk("pointerup", { pointerId: 14, pointerType: "touch", width: 48, height: 48, isPrimary: true, clientX: rect.left + 215, clientY: rect.top + 155 }));
      const savedAfterFingerDraw = JSON.parse(localStorage.getItem("learn.scratch.v1") || "{}");
      const strokesAfterFinger = penKey && savedAfterFingerDraw[penKey] ? savedAfterFingerDraw[penKey] : [];
      const fingerDrawOk = strokesAfterFinger.length === strokeCountAfterPan + 1 && strokesAfterFinger[strokesAfterFinger.length - 1].pts.length >= 3;

      // 连点清空 5 次，确认零文字选中
      const clr = wrap.querySelector("[data-scratch-clear]");
      for (let i = 0; i < 5; i++) clr.click();
      const selTxt = (window.getSelection && window.getSelection().toString()) || "";

      return {
        userSelectNone: csWrap.userSelect === "none" || csWrap.webkitUserSelect === "none",
        cvTouchNone: csCv.touchAction === "none",
        chipManip: csChip.touchAction === "manipulation",
        pencilOn,
        penPts,
        homeShown,
        noExtraStrokeOnPan: strokeCountAfterPan === strokeCountBeforePan,
        fingerDrawOk,
        selEmpty: selTxt === "",
      };
    });

    check(engineName, scratchRes.userSelectNone, "草稿纸缺少 user-select: none 护盾");
    check(engineName, scratchRes.cvTouchNone, "草稿纸 canvas 缺少 touch-action: none");
    check(engineName, scratchRes.chipManip, "草稿纸工具按钮缺少 touch-action: manipulation");
    check(engineName, scratchRes.pencilOn, "Apple Pencil 落笔未自动开启「仅笔写」");
    check(engineName, scratchRes.penPts >= 3, `并发掌触干扰导致笔迹点异常 (${scratchRes.penPts})`);
    check(engineName, scratchRes.homeShown, "仅笔写模式下真实指尖(48px)未能平移画布");
    check(engineName, scratchRes.noExtraStrokeOnPan, "仅笔写模式下单指平移误画了笔迹");
    check(engineName, scratchRes.fingerDrawOk, "INV-6: 关闭「仅笔写」后真实指尖(48px)无法书写");
    check(engineName, scratchRes.selEmpty, "连续点击清空触发了残留文字选中");

    // 例题 WAAPI 跨内核折展 + 中途打断同步
    await page.click('[data-step-jump="1"]');
    await page.waitForFunction(() => {
      const l1 = document.querySelector('.scaf-layer[data-layer="1"]');
      return !!(l1 && l1.open && l1.classList.contains("is-open"));
    }, null, { timeout: 1500 }).catch(() => {});
    const foldOpenOk = await page.evaluate(() => {
      const l0 = document.querySelector('.scaf-layer[data-layer="0"]');
      const l1 = document.querySelector('.scaf-layer[data-layer="1"]');
      const b1 = document.querySelector('[data-step-jump="1"]');
      return l0.open && l1.open && l1.classList.contains("is-open") && b1.classList.contains("is-done");
    });
    check(engineName, foldOpenOk, "例题步进展开状态不同步");

    await page.click('.scaf-layer[data-layer="1"] > summary');
    await page.waitForFunction(() => {
      const l1 = document.querySelector('.scaf-layer[data-layer="1"]');
      return !!(l1 && !l1.open && !l1.classList.contains("is-open"));
    }, null, { timeout: 1500 }).catch(() => {});
    const foldCloseOk = await page.evaluate(() => {
      const l1 = document.querySelector('.scaf-layer[data-layer="1"]');
      const b1 = document.querySelector('[data-step-jump="1"]');
      return !l1.open && !l1.classList.contains("is-open") && !b1.classList.contains("is-done");
    });
    check(engineName, foldCloseOk, "例题折叠收起后状态未回正");

    // 生产滚动以首个 rAF 为时钟原点。保留每帧的相对时间和位置，
    // 以便区分缓入后长时间未调度与连续帧内直接跳到终点。
    const scrollCheck = await page.evaluate(() => {
      window.scrollTo(0, 0);
      const a = document.querySelector('#stage-list-mob [data-stage-target="st-node-4"]');
      const target = document.querySelector('[data-stage-anchor="st-node-4"]');
      return new Promise((resolve, reject) => {
        const samples = [];
        const timeout = setTimeout(() => reject(new Error("航图滚动未结束 " + JSON.stringify(samples))), 8000);
        window.addEventListener("learn:scroll-start", () => {
          let raf, first;
          const sample = now => {
            first ??= now;
            samples.push({ ms: Math.round(now - first), y: scrollY });
            raf = requestAnimationFrame(sample);
          };
          raf = requestAnimationFrame(sample);
          // 新滚动会同步取消旧滚动，必须在新 start 后才监听 end。
          window.addEventListener("learn:scroll-end", () => {
            clearTimeout(timeout);
            cancelAnimationFrame(raf);
            const gap = target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop);
            resolve({ samples, elapsed: first == null ? 0 : Math.round(performance.now() - first),
              gap, endY: scrollY, current: a.getAttribute("aria-current") });
          }, { once: true });
        }, { once: true });
        a.click();
      });
    });
    // WebKit 长帧可能跨过整段中程。缓出也算在途，但要排除终点舍入和原地重复帧。
    const [firstMoving, ...laterMoving] = scrollCheck.samples.filter(({ y }) => y > 0 && y < scrollCheck.endY - 2);
    check(engineName, scrollCheck.endY > 200 && scrollCheck.current === "location" && Math.abs(scrollCheck.gap) <= 1 &&
      scrollCheck.elapsed >= 350 && laterMoving.some(({ ms, y }) => ms > firstMoving.ms && y > firstMoving.y && y > 10),
      "航图跳转缺少在途帧或未到位 " + JSON.stringify(scrollCheck));

    // 昼夜连点重入安全（含 WebKit 60ms 内连点：必须回到初始白昼态且零残留 is-theme-snap）
    const themeOk = await page.evaluate(async () => {
      const btn = document.querySelector("[data-lab-theme],[data-theme-toggle]");
      if (!btn) return false;
      const wasNight = document.body.classList.contains("xa-night");
      btn.click();
      await new Promise((r) => setTimeout(r, 60));
      btn.click();
      await new Promise((r) => setTimeout(r, 950));
      return !document.documentElement.classList.contains("is-theme-snap") && document.body.classList.contains("xa-night") === wasNight;
    });
    check(engineName, themeOk, "昼夜连点重入后状态未还原或残留 is-theme-snap 锁");

    // 全站学案统一收起目录为悬浮抽屉（以 MATH 105 §9.5 为例）：核验默认不占左轨、开关抽屉零水平抖动
    const drawerUnifiedOk = await page.evaluate(async () => {
      const hasCls = document.body.classList.contains("has-side-drawer");
      const main = document.querySelector("main");
      const btn = document.getElementById("btn-topbar-toc");
      if (!hasCls || !main || !btn) return false;
      const x0 = main.getBoundingClientRect().left;
      btn.click();
      await new Promise((r) => setTimeout(r, 80));
      const opened = document.body.classList.contains("is-side-open");
      const xOpen = main.getBoundingClientRect().left;
      btn.click();
      await new Promise((r) => setTimeout(r, 80));
      const closed = !document.body.classList.contains("is-side-open");
      const xClose = main.getBoundingClientRect().left;
      return opened && closed && Math.abs(xOpen - x0) <= 1 && Math.abs(xClose - x0) <= 1;
    });
    check(engineName, drawerUnifiedOk, "开放阅读学案（9.5）未统一收进悬浮目录抽屉或开关抽屉时正文水平抖动");

    // 模拟 A4 竖向可打印宽度 (710px) 下的 print 媒体态：实测真实几何左右两栏坐标（绝非只读声明值）+ 公式框零滚动条
    await page.click("#btn-lesson-hub");
    await page.click('[data-mv-view="print"]');
    await page.setViewportSize({ width: 710, height: 1000 });
    await page.emulateMedia({ media: "print" });
    const printParityOk = await page.evaluate(() => {
      const colL = document.querySelector(".a4-col-l");
      const colR = document.querySelector(".a4-col-r");
      const fx = document.querySelector(".a4-block .a4-fx");
      const hasFoot = !!document.querySelector(".a4-foot");
      if (!colL || !colR || hasFoot) return false;
      const rL = colL.getBoundingClientRect();
      const rR = colR.getBoundingClientRect();
      const csFx = fx ? getComputedStyle(fx) : null;
      const twoSideBySide = rL.width > 200 && rR.width > 200 && rL.right <= rR.left + 4 && Math.abs(rL.top - rR.top) < 10;
      return twoSideBySide && (!csFx || csFx.overflowX === "visible");
    });
    await page.emulateMedia({ media: "screen" });
    await page.setViewportSize({ width: 1180, height: 820 });
    check(engineName, printParityOk, "A4 打印态几何实测未成并排双栏或公式框残留滚动条");

    // 切到 A4 打印视图并实测「导出高清图片」：验证 1640px 标准双栏高清 PNG 成功生成
    await page.waitForSelector("#mv-print.is-on .a4-sheet");
    await page.evaluate(() => document.fonts.ready);
    const exportStart = performance.now();
    await page.click("#btn-do-export-img");
    // 导出同步禁用按钮，成功或失败后均恢复。等待真实完成信号，失败时直接报告原因。
    await page.waitForSelector("#btn-do-export-img:enabled", { timeout: 60000 });
    const exportRes = await page.evaluate(() => window.__learnLastExportCanvas ||
      { error: document.querySelector(".lab-toast")?.textContent || "未生成图片" });
    console.log("  A4 导出 " + seconds(exportStart) + "s " + JSON.stringify(exportRes));
    check(engineName, exportRes && exportRes.width === 1640 && exportRes.height > 800 && exportRes.dataUrlLen > 15000, `A4 高清图导出尺寸或内容异常: ${JSON.stringify(exportRes)}`);
    await page.click('[data-mv-view="scroll"]');
    await page.waitForTimeout(340);

    // 锚定轻浮菜单（Anchored Popover）零推挤正文、全局互斥与 Esc 关闭校验
    const popRes = await page.evaluate(async () => {
      const mvScroll = document.getElementById("mv-scroll");
      if (mvScroll && mvScroll.getAnimations) {
        await Promise.all(mvScroll.getAnimations().map((a) => a.finished.catch(() => {})));
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const waitUntil = async (fn, ms = 800) => {
        const t0 = Date.now();
        while (Date.now() - t0 < ms) {
          if (fn()) return true;
          await new Promise((r) => setTimeout(r, 30));
        }
        return fn();
      };
      const units = document.querySelectorAll(".edge-unit");
      if (units.length < 2) return { ok: false, reason: "less than 2 units" };
      const u0 = units[0], u1 = units[1];
      const trig0 = u0.querySelector(".ear-trigger");
      const pop0 = u0.querySelector(".ear-popover");
      const trig1 = u1.querySelector(".ear-trigger");
      const pop1 = u1.querySelector(".ear-popover");
      if (!trig0 || !pop0 || !trig1 || !pop1) return { ok: false, reason: "missing popover nodes" };
      const closed0 = getComputedStyle(pop0).visibility === "hidden" && parseFloat(getComputedStyle(pop0).opacity) < 0.05;
      const hBefore = u0.getBoundingClientRect().height;
      const u1TopBefore = u1.getBoundingClientRect().top;
      trig0.click();
      const open0 = await waitUntil(() =>
        pop0.classList.contains("is-open") &&
        getComputedStyle(pop0).visibility === "visible" &&
        parseFloat(getComputedStyle(pop0).opacity) > 0.95 &&
        pop0.getBoundingClientRect().height >= 90
      );
      const hAfter = u0.getBoundingClientRect().height;
      const u1TopAfter = u1.getBoundingClientRect().top;
      const zeroPush = Math.abs(hAfter - hBefore) < 0.5 && Math.abs(u1TopAfter - u1TopBefore) < 0.5;
      // 全局互斥：打开第 2 块菜单自动关闭第 1 块
      trig1.click();
      const mutexOk = await waitUntil(() => !pop0.classList.contains("is-open") && pop1.classList.contains("is-open"));
      // Esc 关闭
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      const escClosed = await waitUntil(() => !pop1.classList.contains("is-open") && getComputedStyle(pop1).visibility === "hidden");
      return {
        ok: closed0 && zeroPush && open0 && mutexOk && escClosed,
        closed0, zeroPush, open0, mutexOk, escClosed,
        diag: { op0: getComputedStyle(pop0).opacity, h0: Math.round(pop0.getBoundingClientRect().height), vis1: getComputedStyle(pop1).visibility },
      };
    });
    check(engineName, popRes.ok, `锚定轻浮菜单零推挤/互斥/Esc 校验失败: ${JSON.stringify(popRes)}`);

    /* 1.85 全站右上「⋯」零重叠 + 标星零跳动 + 批注零挤压 + 放大弹窗稳态高度验证（BIOL 110 §1.4） */
    await page.goto(`${baseUrl}/courses/biol110/w1/1.4/index.html`, { waitUntil: "load" });
    const craftRes = await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready.catch(() => {});
      }
      // 等待首屏 #mv-scroll 的 260ms lab-pop-in 入场动画彻底落位，避免误把入场位移算成 starShift
      const mvScroll = document.getElementById("mv-scroll");
      if (mvScroll && mvScroll.getAnimations) {
        await Promise.all(mvScroll.getAnimations().map((a) => a.finished.catch(() => {})));
      }
      await new Promise((r) => setTimeout(r, 300));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const overlaps = [];
      document.querySelectorAll(".ear-host").forEach((host, hi) => {
        const trig = host.querySelector(":scope > .ear-trigger");
        if (!trig) return;
        const tr = trig.getBoundingClientRect();
        if (tr.width < 1 || tr.height < 1) return;
        host.querySelectorAll("button").forEach((btn) => {
          if (btn === trig || btn.closest(".ear-popover") || btn.closest(".m-dock")) return;
          const cs = getComputedStyle(btn);
          if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05) return;
          const br = btn.getBoundingClientRect();
          if (br.width < 2 || br.height < 2) return;
          const ix = Math.max(0, Math.min(tr.right, br.right) - Math.max(tr.left, br.left));
          const iy = Math.max(0, Math.min(tr.bottom, br.bottom) - Math.max(tr.top, br.top));
          if (ix > 1 && iy > 1) {
            overlaps.push({ hi, btn: (btn.textContent || "").trim().slice(0, 20), ix: Math.round(ix), iy: Math.round(iy) });
          }
        });
      });

      const dgCard = document.querySelector("[data-diagram-card]");
      const dgUnit = dgCard && dgCard.closest(".edge-unit");
      const h2El = dgCard ? dgCard.querySelector("h2") : null;
      const h2RelBefore = dgCard && h2El ? h2El.getBoundingClientRect().top - dgCard.getBoundingClientRect().top : 0;
      const cardHBefore = dgCard ? dgCard.getBoundingClientRect().height : 0;
      const h2AbsBefore = h2El ? h2El.getBoundingClientRect().top + window.scrollY : 0;
      const wBefore = dgCard ? dgCard.getBoundingClientRect().width : 0;
      let starShift = 999;
      let h2RelDelta = 999;
      let cardHDelta = 999;
      let h2AbsDelta = 999;
      let noteWidthDelta = 999;
      let noteSmoothOk = false;
      let noteDiag = null;
      if (dgUnit && h2El) {
        dgUnit.querySelector(".ear-trigger").click();
        dgUnit.querySelector('[data-ear-act="star"]').click();
        await new Promise((r) => setTimeout(r, 80));
        h2RelDelta = Math.abs((h2El.getBoundingClientRect().top - dgCard.getBoundingClientRect().top) - h2RelBefore);
        cardHDelta = Math.abs(dgCard.getBoundingClientRect().height - cardHBefore);
        h2AbsDelta = Math.abs((h2El.getBoundingClientRect().top + window.scrollY) - h2AbsBefore);
        starShift = Math.max(h2RelDelta, cardHDelta, h2AbsDelta);
        // 清理标星
        dgUnit.querySelector('[data-ear-act="star"]').click();
        // 记批注零挤压 + 视口外平滑滚动（禁止原生 focus 0ms 瞬移，兼容慢速 WebKit rAF 收尾）
        const unitRect = dgUnit.getBoundingClientRect();
        const targetScrollY = Math.max(0, window.scrollY + unitRect.bottom - window.innerHeight - 180);
        window.scrollTo(0, targetScrollY);
        await new Promise((r) => setTimeout(r, 40));
        const sy0 = window.scrollY;
        dgUnit.querySelector('[data-ear-act="note"]').click();
        await new Promise((r) => setTimeout(r, 20));
        const syMid = window.scrollY;
        const dockEl = dgUnit.querySelector("[data-m-dock]");
        const settleEnd = performance.now() + 1200;
        let lastY = window.scrollY;
        let stableTicks = 0;
        while (performance.now() < settleEnd) {
          await new Promise((r) => setTimeout(r, 40));
          const curY = window.scrollY;
          const dr = dockEl.getBoundingClientRect();
          if (Math.abs(curY - lastY) < 0.5 && dr.bottom <= window.innerHeight + 2) {
            stableTicks++;
            if (stableTicks >= 2) break;
          } else {
            stableTicks = 0;
          }
          lastY = curY;
        }
        const syEnd = window.scrollY;
        const dockRect = dockEl.getBoundingClientRect();
        noteSmoothOk = (syEnd > sy0 + 20)
          ? (syMid < syEnd - 10 && dockRect.bottom <= window.innerHeight + 2)
          : (dockRect.bottom <= window.innerHeight + 2);
        noteDiag = { sy0: Math.round(sy0), syMid: Math.round(syMid), syEnd: Math.round(syEnd), dockBot: Math.round(dockRect.bottom), vh: window.innerHeight };
        noteWidthDelta = Math.abs(dgCard.getBoundingClientRect().width - wBefore);
        const cancelBtn = dgUnit.querySelector(".m-cancel");
        if (cancelBtn) cancelBtn.click();
      }

      // 放大弹窗：0 滚动条、切节点上下沿零跳动、拖拽平移有效、滚轮/+ 缩放有效
      let modalTopShift = 999;
      let modalBotShift = 999;
      let modalOverflowX = 999;
      let modalPanMoved = false;
      let modalZoomChanged = false;
      if (dgCard) {
        dgCard.querySelector("[data-dg-zoom]").click();
        // 等待全屏弹窗入场缩放/位移动画彻底落位（兼容慢速 WebKit 300ms 过渡）再测 r0
        const openEnd = performance.now() + 1000;
        let settledPanel = null;
        while (performance.now() < openEnd) {
          await new Promise((r) => setTimeout(r, 40));
          settledPanel = document.querySelector(".dg-modal-panel");
          if (settledPanel) {
            const tf = getComputedStyle(settledPanel).transform;
            if (tf === "none" || tf === "matrix(1, 0, 0, 1, 0, 0)") break;
          }
        }
        if (settledPanel && settledPanel.getAnimations) {
          await Promise.all(settledPanel.getAnimations().map((a) => a.finished.catch(() => {})));
        }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const panel = document.querySelector(".dg-modal-panel");
        const view = document.querySelector("[data-dgm-view]");
        const world = document.querySelector("[data-dgm-world]");
        const nodes = document.querySelectorAll(".dg-modal [data-dg-node]");
        if (view && world) {
          modalOverflowX = view.scrollWidth - view.clientWidth;
          const t0 = world.style.transform;
          const vr = view.getBoundingClientRect();
          view.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 31, pointerType: "mouse", button: 0, clientX: vr.left + vr.width * 0.5, clientY: vr.top + vr.height * 0.5 }));
          window.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, cancelable: true, pointerId: 31, pointerType: "mouse", button: 0, clientX: vr.left + vr.width * 0.5 + 48, clientY: vr.top + vr.height * 0.5 + 22 }));
          window.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 31, pointerType: "mouse", button: 0, clientX: vr.left + vr.width * 0.5 + 48, clientY: vr.top + vr.height * 0.5 + 22 }));
          modalPanMoved = world.style.transform !== t0;
          const pct0 = document.querySelector("[data-dgm-pct]")?.textContent || "";
          document.querySelector("[data-dgm-in]")?.click();
          await new Promise((r) => setTimeout(r, 80));
          const pct1 = document.querySelector("[data-dgm-pct]")?.textContent || "";
          modalZoomChanged = pct1 !== pct0;
        }
        if (panel && nodes.length >= 2) {
          const r0 = panel.getBoundingClientRect();
          nodes[0].dispatchEvent(new MouseEvent("click", { bubbles: true }));
          await new Promise((r) => setTimeout(r, 280));
          const r1 = panel.getBoundingClientRect();
          nodes[1].dispatchEvent(new MouseEvent("click", { bubbles: true }));
          await new Promise((r) => setTimeout(r, 280));
          const r2 = panel.getBoundingClientRect();
          modalTopShift = Math.max(Math.abs(r1.top - r0.top), Math.abs(r2.top - r0.top));
          modalBotShift = Math.max(Math.abs(r1.bottom - r0.bottom), Math.abs(r2.bottom - r0.bottom));
        }
        const closeBtn = document.querySelector("[data-dgm-close]");
        if (closeBtn) closeBtn.click();
      }

      return {
        ok: overlaps.length === 0 && starShift < 0.5 && noteSmoothOk && noteWidthDelta < 0.5 && modalTopShift < 0.5 && modalBotShift < 0.5 && modalOverflowX <= 1 && modalPanMoved && modalZoomChanged,
        overlaps,
        starShift,
        h2RelDelta,
        cardHDelta,
        h2AbsDelta,
        noteSmoothOk,
        noteDiag,
        noteWidthDelta,
        modalTopShift,
        modalBotShift,
        modalOverflowX,
        modalPanMoved,
        modalZoomChanged,
      };
    });
    check(engineName, craftRes.ok, `1.4 卡片几何零重叠/标星零跳/批注零挤压/弹窗稳态校验失败: ${JSON.stringify(craftRes)}`);

    /* 2. 活几何图 §9.3 与插件 L3 开关联动 */
    await page.goto(`${baseUrl}/courses/math105/ch9/9.3/index.html`, { waitUntil: "load" });
    const figRes = await page.evaluate(() => {
      const cv = document.querySelector("[data-fig-canvas]");
      const r = cv.getBoundingClientRect();
      cv.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 21, clientX: r.left + r.width * 0.5, clientY: r.top + r.height * 0.25 }));
      cv.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 21, clientX: r.left + r.width * 0.5, clientY: r.top + r.height * 0.25 }));
      const prod = (document.querySelector("[data-orth-prod]") || {}).textContent || "";
      return { prodOk: prod.includes("90°") && !prod.includes("NaN") };
    });
    check(engineName, figRes.prodOk, "活几何图正交轴拖拽读数异常");

    /* 3. 首页文件夹墙层级展开过渡校验（兼容异步 View Transitions）+ 手机端 (390x844) 零横滚 */
    await page.goto(`${baseUrl}/index.html`, { waitUntil: "load" });
    const binderAnimOk = await page.evaluate(async () => {
      const waitUntil = async (fn, maxMs) => {
        const end = performance.now() + maxMs;
        while (performance.now() < end) {
          if (fn()) return true;
          await new Promise((r) => setTimeout(r, 25));
        }
        return fn();
      };
      const sw = document.querySelector('button[data-view="c"]');
      if (sw) sw.click();
      await waitUntil(() => document.getElementById("view-c").classList.contains("is-on"), 800);
      const openBtn = document.querySelector("[data-open-folder]");
      if (!openBtn) return false;
      openBtn.click();
      const st = document.getElementById("binder-stage");
      const entered = await waitUntil(() => st && st.classList.contains("binder-anim-enter") && !!st.querySelector(".folder-crumb"), 800);
      const backBtn = document.getElementById("btn-back-folders");
      if (backBtn) backBtn.click();
      const backed = await waitUntil(() => st && st.classList.contains("binder-anim-back"), 800);
      return !!(entered && backed);
    });
    check(engineName, binderAnimOk, "首页文件夹墙打开/返回档案盒过渡动画未生效");

    // 首页弹窗（顶栏 ⌘K 全站深搜）统一动画、背景滚屏锁与深搜命中校验（确认无重复工作台搜索按钮）
    const dlgLockOk = await page.evaluate(async () => {
      if (document.getElementById("open-cmd")) return false;
      const openBtn = document.querySelector("[data-open-search]");
      const closeBtn = document.getElementById("learn-gsearch-close");
      const dlg = document.getElementById("learn-gsearch-dlg");
      const inp = document.getElementById("learn-gsearch-in");
      if (!openBtn || !closeBtn || !dlg || !inp) return false;
      openBtn.click();
      await new Promise((r) => setTimeout(r, 100));
      inp.value = "分部";
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      const hasHits = document.querySelectorAll("#learn-gsearch-list .gs-row").length > 0;
      const locked = dlg.open && dlg.classList.contains("lab-dlg") && document.body.classList.contains("is-modal-open") && getComputedStyle(document.body).position === "fixed";
      closeBtn.click();
      await new Promise((r) => setTimeout(r, 280));
      const unlocked = !dlg.open && !document.body.classList.contains("is-modal-open") && getComputedStyle(document.body).position !== "fixed";
      return hasHits && locked && unlocked;
    });
    check(engineName, dlgLockOk, "全局深搜弹窗命中、背景滚屏锁或关闭解锁异常");

    // 双轨复盘台（客观三态 + 三类错因 -> review.html 考点盲测重测与独立记忆轨联动）
    await page.goto(`${baseUrl}/courses/math105/ch7/7.1/index.html`, { waitUntil: "load" });
    const ledgerSyncOk = await page.evaluate(() => {
      const pitBtn = document.querySelector('.drill-item .stamp-btn[data-val="pit"]');
      if (!pitBtn) return false;
      pitBtn.click();
      const etagBtn = document.querySelector('.drill-item .err-tag-btn[data-etag="gap"]');
      if (!etagBtn) return false;
      etagBtn.click();
      const st = window.LearnStore && window.LearnStore.getLedgerStats ? window.LearnStore.getLedgerStats("math105") : null;
      return !!(st && st.pit >= 1 && st.byTag && st.byTag.gap >= 1);
    });
    check(engineName, ledgerSyncOk, "学案自测客观盖章或错因标签未写入统一薄弱点账本");

    await page.goto(`${baseUrl}/review.html`, { waitUntil: "load" });
    const reviewHubOk = await page.evaluate(async () => {
      const noAnkiFluff = !document.body.textContent.includes("有印象");
      const noNativeDate = !document.querySelector('input[type="date"]');
      const wrapEl = document.querySelector(".rv-wrap");
      const leftBefore = wrapEl ? wrapEl.getBoundingClientRect().left : 0;
      const dueNum = Number((document.getElementById("kpi-due") || {}).textContent || "0");
      const memNum = Number((document.getElementById("kpi-mem") || {}).textContent || "0");
      const stageBefore = document.querySelector(".rv-stage");
      const hasWorkBox = !!document.getElementById("rv-work-in");
      // 1. 校验顶部与卡片内滑动胶囊均已复用 motion.mjs 挂出 .lab-slider-thumb
      const slidersReady = ["#rv-mode-seg", "#rv-course-seg", "#rv-tag-seg", ".rv-work-sw"].every((sel) => {
        const g = document.querySelector(sel);
        return !!(g && g.classList.contains("has-thumb") && g.querySelector(":scope > .lab-slider-thumb"));
      });
      // 2. 切换草稿纸组件并验证 canvas 初始化（走 __learnMountScratch 单一事实来源）
      const padSw = document.querySelector('[data-rv-wmode="pad"]');
      if (padSw) padSw.click();
      await new Promise((r) => setTimeout(r, 120));
      const canvasBefore = document.querySelector(".rv-work-area .scratch-wrap canvas");
      const padOk = !!(canvasBefore && canvasBefore.width > 0);
      // 3. 非破坏性交互守卫：展开标准解析 + 点选错因标签，必须走 .smooth-fold 且绝不能销毁重建 stage/canvas，且页面不左右跳动！
      const ansBtn = document.querySelector("[data-rv-toggle-ans]");
      if (ansBtn) ansBtn.click();
      const tagBtn = document.querySelector('[data-rv-set-tag="logic"]');
      if (tagBtn) tagBtn.click();
      await new Promise((r) => setTimeout(r, 120));
      const leftAfterAns = wrapEl ? wrapEl.getBoundingClientRect().left : 0;
      const noShiftOnExpand = Math.abs(leftAfterAns - leftBefore) < 0.5;
      const ansFoldOpen = !!document.querySelector("#rv-ans-fold.smooth-fold.is-open");
      const nonDestructiveOk =
        ansFoldOpen &&
        document.querySelector(".rv-stage") === stageBefore &&
        document.querySelector(".rv-work-area .scratch-wrap canvas") === canvasBefore;
      // 4. 盲抽 5 题后点「换一道同考点兄弟题」，验证队列仍保持 5 题不缩成 1 题
      const randBtn = document.getElementById("rv-random-5");
      if (randBtn) randBtn.click();
      const remBefore = (document.getElementById("rv-q-rem") || {}).textContent || "";
      const sibBtn = document.querySelector("[data-rv-sibling]");
      let sibKeepsQueue = true;
      if (sibBtn) {
        sibBtn.click();
        const remAfter = (document.getElementById("rv-q-rem") || {}).textContent || "";
        sibKeepsQueue = remAfter === remBefore && remAfter.includes("5");
      }
      // 5. 记忆轨验证（绝无「基本事实」+ 翻面走 .smooth-fold 不销毁 .mem-stage + 点「没想起」必切到下一张且带退/入场过渡 + 零左右偏移）
      const memTab = document.querySelector('[data-rv-mode="memory"]');
      if (memTab) memTab.click();
      const leftOnMem = wrapEl ? wrapEl.getBoundingClientRect().left : 0;
      const noShiftOnTab = Math.abs(leftOnMem - leftBefore) < 0.5;
      // 空白进度的词库不算到期。主动加入两张，第二张用来验证「重来」确实换卡。
      for (const n of [0, 1]) {
        document.querySelector('[data-mem-view="vault"]').click();
        const picks = document.querySelectorAll("[data-mem-add]");
        if (picks.length !== 912 - n || Number(document.querySelector("#kpi-mem").textContent) !== n) return false;
        picks[0].click();
      }
      if (document.querySelector("#kpi-mem").textContent !== "2") return false;
      const memStageBefore = document.querySelector(".mem-stage");
      const firstMemTitle = (document.querySelector(".mem-front-title") || {}).textContent || "";
      const flipBtn = document.getElementById("mem-flip-btn");
      if (flipBtn) flipBtn.click();
      const memFlipNonDestructive =
        !!memStageBefore &&
        !!document.querySelector("#mem-back-fold.smooth-fold.is-open") &&
        document.querySelector(".mem-stage") === memStageBefore;
      const againBtn = document.querySelector('[data-mem-grade="again"]');
      if (againBtn) againBtn.click();
      await new Promise((r) => setTimeout(r, 260));
      const secondMemTitle = (document.querySelector(".mem-front-title") || {}).textContent || "";
      const memAgainAdvances = !!firstMemTitle && !!secondMemTitle && secondMemTitle !== firstMemTitle && !!document.querySelector(".mem-stage.rv-card-enter");
      const noVagueFront = !document.body.textContent.includes("基本事实");
      return (
        noAnkiFluff &&
        noNativeDate &&
        noShiftOnExpand &&
        noShiftOnTab &&
        dueNum >= 1 &&
        memNum === 0 &&
        !!stageBefore &&
        hasWorkBox &&
        slidersReady &&
        padOk &&
        nonDestructiveOk &&
        sibKeepsQueue &&
        memFlipNonDestructive &&
        memAgainAdvances &&
        noVagueFront
      );
    });
    check(engineName, reviewHubOk, "review.html 零滚动条跳动、快闪没想起切卡动画、动效原语复用或非破坏折展异常");

    /* 4. CS 201 课程主页图谱零越界与文件夹归属 + 新跨学科引擎验证 */
    await page.goto(`${baseUrl}/courses/cs201/index.html`, { waitUntil: "load" });
    const csCourseOk = await page.evaluate(() => {
      const titleOk = document.querySelector(".cp-line b")?.textContent === "CS 201" && !document.querySelector("#ah-switch");
      const m = window.__learnSkillMap;
      const allInside = m.nodes.length && m.nodes.every(({ id }) => {
        const r = m.getNodeRect(id);
        return r.left >= m.world.left - 1 && r.right <= m.world.right + 1;
      });
      return titleOk && allInside;
    });
    check(engineName, csCourseOk, "CS 201 课程主页课程标识错误或漫游图谱节点标签超出边框");

    await page.goto(`${baseUrl}/courses/cs201/w1/1.1/index.html`, { waitUntil: "load" });
    const csOpenNarrativeOk = await page.evaluate(() => {
      const ov = document.documentElement.scrollWidth <= window.innerWidth;
      const isOpen = document.body.classList.contains("is-open-layout");
      const glBtn = document.querySelector("[data-gl-key]");
      if (glBtn) glBtn.click();
      const glOpen = !!document.querySelector(".term-popup[open] .gl-fold.is-open");
      const cmpBtn = document.querySelector('[data-on-view="compare"]');
      if (cmpBtn) cmpBtn.click();
      const cmpOpen = !!document.querySelector('[data-on-pane="compare"].is-on');
      const mainEl = document.querySelector("main");
      const x0 = mainEl ? mainEl.getBoundingClientRect().x : 0;
      const tocBtn = document.getElementById("btn-topbar-toc");
      if (tocBtn) tocBtn.click();
      const drawerOpen = document.body.classList.contains("is-side-open");
      const x1 = mainEl ? mainEl.getBoundingClientRect().x : 0;
      if (tocBtn) tocBtn.click();
      const noShift = Math.abs(x1 - x0) <= 1.0;
      return ov && isOpen && glOpen && cmpOpen && drawerOpen && noShift;
    });
    check(engineName, csOpenNarrativeOk, "CS 201 §1.1 开放叙事夹注、代码对照或目录抽屉零横跳校验异常");

    await page.goto(`${baseUrl}/courses/cs201/w2/2.1/index.html`, { waitUntil: "load" });
    const csTraceCodeOk = await page.evaluate(() => {
      const ov = document.documentElement.scrollWidth <= window.innerWidth;
      const pyTab = document.querySelector('[data-cb-tab="cmp"]');
      const seg = document.querySelector(".cb-seg");
      if (pyTab) pyTab.click();
      const codeSwOk = !!(seg && seg.classList.contains("has-thumb") && document.querySelector('[data-cb-pane="cmp"].is-on'));
      const blindBtn = document.querySelector("[data-tr-blind]");
      const nextBtn = document.querySelector("[data-tr-next]");
      if (blindBtn) blindBtn.click();
      if (nextBtn) nextBtn.click(); // 跳到带 predict 的第 2 步
      const predHeld = !!document.querySelector("[data-tr-pred-fold].smooth-fold.is-open");
      const revBtn = document.querySelector("[data-tr-reveal]");
      if (revBtn) revBtn.click();
      const stateShown = !!document.querySelector("[data-tr-state-fold].smooth-fold.is-open") && document.querySelectorAll(".tr-hobj").length > 0;
      const hasScafCode = !!document.querySelector(".scaf-stem .scaf-code");
      return ov && codeSwOk && predHeld && stateShown && hasScafCode;
    });
    check(engineName, csTraceCodeOk, "CS 201 §2.1 代码双语切换、单步内存盲推或代码例题异常");

    await page.goto(`${baseUrl}/courses/cs201/w2/2.5/index.html`, { waitUntil: "load" });
    const csDiagOk = await page.evaluate(() => {
      const node = document.querySelector('[data-dg-node="dog"]');
      if (!node) return false;
      node.focus();
      node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      const hasRoundRing = !!node.querySelector(".dg-node-ring");
      const noSquareOutline = getComputedStyle(node).outlineStyle === "none";
      return hasRoundRing && noSquareOutline && node.classList.contains("is-on") && !!document.querySelector("[data-dg-fold].smooth-fold.is-open");
    });
    check(engineName, csDiagOk, "CS 201 §2.5 声明式结构关系图圆角聚焦环或折展异常");

    await page.goto(`${baseUrl}/courses/cs201/exam-w1w2.html`, { waitUntil: "load" });
    const csExamOk = await page.evaluate(() => {
      const codingTab = document.querySelector('[data-pane="p-coding"]');
      if (!codingTab) return false;
      codingTab.click();
      const solBtn = document.querySelector('[data-c-sol-toggle="cs-code-1"]');
      if (solBtn) solBtn.click();
      const solOpen = !!document.querySelector('[data-c-sol-fold="cs-code-1"].smooth-fold.is-open');
      const okBtn = document.querySelector('[data-cid="cs-code-1"][data-cgrade="ok"]');
      if (okBtn) okBtn.click();
      const ledger = window.LearnStore && window.LearnStore.getLedger ? window.LearnStore.getLedger() : {};
      return solOpen && !!(ledger["cs201/exam-w1w2::cs-code-1"] && ledger["cs201/exam-w1w2::cs-code-1"].state === "ok");
    });
    check(engineName, csExamOk, "CS 201 站内写码参考解折展或账本同步异常");

    await page.goto(`${baseUrl}/courses/cs201/index.html`, { waitUntil: "load" });
    const csMultiExamOk = await page.evaluate(() => {
      const heroExamCards = document.querySelectorAll(".ah-exam-card").length;
      const atlasExams = window.__learnSkillMap.exams.map(e => e.href);
      const ledgerExams = [].slice.call(document.querySelectorAll("#ledger-groups .l-exam-row")).map((a) => a.getAttribute("data-href") || "");
      const railExams = [].slice.call(document.querySelectorAll("#cp-exams [data-href]")).map((a) => a.getAttribute("data-href") || "").filter((h) => h.includes("exam-"));
      return document.querySelector("#skill-map-host .sm-map") && window.__labSkillMap && heroExamCards === 0
        && atlasExams.length === 2 && atlasExams[0].includes("exam-w1w2.html") && atlasExams[1].includes("exam-final.html")
        && ledgerExams.length === 2
        && railExams.length === 2;
    });
    check(engineName, csMultiExamOk, "CS 201 课程主页冲刺站台未嵌入漫游图谱/极简清单/实战菜单或 Hero 残留旧卡");

    await page.goto(`${baseUrl}/courses/cs201/w4/4.1/index.html`, { waitUntil: "load" });
    const csGenericDiagOk = await page.evaluate(() => {
      const node = document.querySelector('[data-dg-node="list"]');
      if (!node) return false;
      node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      const txt = (document.querySelector("[data-dg-detail]") || {}).textContent || "";
      return txt.includes("List<E>");
    });
    check(engineName, csGenericDiagOk, "CS 201 §4.1 结构图点击详情中泛型 <E> 被吞或未正确转义");

    await page.goto(`${baseUrl}/courses/cs201/exam-final.html`, { waitUntil: "load" });
    const csFinalExamOk = await page.evaluate(() => {
      const codingTab = document.querySelector('[data-pane="p-coding"]');
      if (!codingTab) return false;
      codingTab.click();
      const solBtn = document.querySelector('[data-c-sol-toggle="cs-f-code-1"]');
      if (solBtn) solBtn.click();
      const solOpen = !!document.querySelector('[data-c-sol-fold="cs-f-code-1"].smooth-fold.is-open');
      const okBtn = document.querySelector('[data-cid="cs-f-code-1"][data-cgrade="ok"]');
      if (okBtn) okBtn.click();
      const ledger = window.LearnStore && window.LearnStore.getLedger ? window.LearnStore.getLedger() : {};
      return solOpen && !!(ledger["cs201/exam-final::cs-f-code-1"] && ledger["cs201/exam-final::cs-f-code-1"].state === "ok");
    });
    check(engineName, csFinalExamOk, "CS 201 期末冲刺场写码参考解折展或账本同步异常");

    /* 5. MATH 206 概率统计：首页复盘入口 + §0.0热身 + 3 个概率几何活画布 + L1-L3 分级盲测场 */
    await page.goto(`${baseUrl}/index.html`, { waitUntil: "load" });
    check(engineName, !await page.locator(".home-quick,.hq-card,#hq-exam").count() &&
      !await page.locator('.hf-top a[href="review.html"]').count() &&
      await page.isVisible('.site-bar [data-open-review][data-href="review.html"]'), "首页应移除三卡与重复复盘入口，保留顶栏复盘");

    await page.goto(`${baseUrl}/courses/math206/index.html`, { waitUntil: "load" });
    const m206CourseOk = await page.evaluate(() => {
      const titleOk = document.querySelector(".cp-line b")?.textContent === "MATH 206" && !document.querySelector("#ah-switch");
      const heroExamCards = document.querySelectorAll(".ah-exam-card").length;
      const atlasExams = window.__learnSkillMap.exams.map(e => e.href);
      const ledgerExams = [].slice.call(document.querySelectorAll("#ledger-groups .l-exam-row")).map((a) => a.getAttribute("data-href") || "");
      const railExams = [].slice.call(document.querySelectorAll("#cp-exams [data-href]")).map((a) => a.getAttribute("data-href") || "").filter((h) => h.includes("exam-"));
      const examsEmbeddedOk = document.querySelector("#skill-map-host .sm-map") && window.__labSkillMap && heroExamCards === 0
        && atlasExams.length === 2 && atlasExams[0].includes("exam-midterm1.html") && atlasExams[1].includes("exam-final.html")
        && ledgerExams.length === 2 && railExams.length === 2;
      const noFakeCh7 = !document.body.textContent.includes("第 7 章考前冲刺");
      const hasWarmup = document.body.textContent.includes("0.0");
      const m = window.__learnSkillMap;
      const allInside = m.nodes.length && m.nodes.every(({ id }) => {
        const r = m.getNodeRect(id);
        return r.left >= m.world.left - 1 && r.right <= m.world.right + 1;
      });
      return titleOk && examsEmbeddedOk && noFakeCh7 && hasWarmup && allInside;
    });
    check(engineName, m206CourseOk, "MATH 206 课程主页冲刺主线嵌入（漫游图谱/极简清单/实战菜单）、§0.0 或图谱标签越界异常");

    await page.goto(`${baseUrl}/courses/math206/w1/1.1/index.html`, { waitUntil: "load" });
    const m206SideExamOk = await page.evaluate(() => {
      const links = [].slice.call(document.querySelectorAll("#course-side-drawer .course-shortcuts a[href*='exam-']")).map((a) => a.getAttribute("href") || "");
      return links.length === 2 && links[0].includes("exam-midterm1.html") && links[1].includes("exam-final.html");
    });
    check(engineName, m206SideExamOk, "MATH 206 学案侧边目录缺少期中/期末冲刺入口");

    await page.goto(`${baseUrl}/courses/math206/w1/1.4/index.html`, { waitUntil: "load" });
    const bayesFigOk = await page.evaluate(() => {
      const indepBtn = document.querySelector('[data-pb-preset] button[data-p="0.40"]');
      if (indepBtn) indepBtn.click();
      const postTxt = (document.querySelector("[data-pb-post]") || {}).textContent || "";
      const parts = [].slice.call(document.querySelectorAll("[data-anat-root] .anat-part"));
      const notes = [].slice.call(document.querySelectorAll("[data-anat-root] .anat-note"));
      const anatFilled = parts.length === 4 && notes.length === 4 && parts.every((p) => (p.textContent || "").trim().length > 2);
      if (parts[1]) parts[1].click();
      const anatToggleOk = !!(parts[1] && parts[1].classList.contains("is-on") && notes[1] && notes[1].classList.contains("is-on"));
      return postTxt.includes("40.0%") && !postTxt.includes("NaN") && anatFilled && anatToggleOk;
    });
    check(engineName, bayesFigOk, "MATH 206 §1.4 Bayes 画布或公式解剖零件校验失败");

    await page.goto(`${baseUrl}/courses/math206/w2/2.3/index.html`, { waitUntil: "load" });
    const binomFigOk = await page.evaluate(() => {
      const sN = document.querySelector("[data-pbin-n]");
      const sP = document.querySelector("[data-pbin-p]");
      if (sN && sP) {
        sN.value = "60"; sN.dispatchEvent(new Event("input", { bubbles: true }));
        sP.value = "0.98"; sP.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const skewWarn = !!document.querySelector("[data-pbin-warn].is-hot");
      const zoomBtn = document.querySelector('[data-pbin-view="zoom"]');
      if (zoomBtn) zoomBtn.click();
      const poisBtn = document.querySelector('[data-pbin-mode] button[data-mode="pois"]');
      const cdfBtn = document.querySelector('[data-pbin-mode] button[data-mode="cdf"]');
      if (poisBtn) poisBtn.click();
      if (cdfBtn) cdfBtn.click();
      const muTxt = (document.querySelector("[data-pbin-mu]") || {}).textContent || "";
      const cdfTxt = (document.querySelector("[data-pbin-cdf]") || {}).textContent || "";
      return skewWarn && muTxt.includes("58.80") && cdfTxt.includes("%") && !cdfTxt.includes("NaN");
    });
    check(engineName, binomFigOk, "MATH 206 §2.3 二项配重全局视角/偏态预警或逼近画布渲染异常");

    await page.goto(`${baseUrl}/courses/math206/w3/3.4/index.html`, { waitUntil: "load" });
    const normFigOk = await page.evaluate(() => {
      const xBefore = (document.querySelector("[data-pn-xrange]") || {}).textContent || "";
      const areaBefore = (document.querySelector("[data-pn-area]") || {}).textContent || "";
      const sMu = document.querySelector("[data-pn-mu]");
      if (sMu) { sMu.value = "3.0"; sMu.dispatchEvent(new Event("input", { bubbles: true })); }
      const xAfterMu = (document.querySelector("[data-pn-xrange]") || {}).textContent || "";
      const areaAfterMu = (document.querySelector("[data-pn-area]") || {}).textContent || "";
      const sSd = document.querySelector("[data-pn-sd]");
      if (sSd) { sSd.value = "2.5"; sSd.dispatchEvent(new Event("input", { bubbles: true })); }
      const areaAfterSd = (document.querySelector("[data-pn-area]") || {}).textContent || "";
      const btn95 = document.querySelector('[data-pn-z="1.96"]');
      if (btn95) btn95.click();
      const area1 = (document.querySelector("[data-pn-area]") || {}).textContent || "";
      const tailBtn = document.querySelector('[data-pnorm-mode] button[data-mode="tails"]');
      if (tailBtn) tailBtn.click();
      const area2 = (document.querySelector("[data-pn-area]") || {}).textContent || "";
      return xAfterMu.includes("2.00") && xAfterMu !== xBefore && areaAfterMu === areaBefore && areaAfterSd !== areaAfterMu && area1.includes("95.00%") && area2.includes("5.00%");
    });
    check(engineName, normFigOk, "MATH 206 §3.4 正态区间随 μ 平移、随 σ 伸缩、±1.96σ 或双尾面积异常");

    await page.goto(`${baseUrl}/courses/math206/w3/3.6/index.html`, { waitUntil: "load" });
    const m206DiagEqOk = await page.evaluate(() => {
      const lbls = [].slice.call(document.querySelectorAll(".dg-elbl-bg")).map((el) => el.getBoundingClientRect());
      const boxes = [].slice.call(document.querySelectorAll(".dg-node-box")).map((el) => el.getBoundingClientRect());
      const noLblOverlapBox = lbls.length >= 3 && lbls.every((l) =>
        boxes.every((b) => l.right <= b.left + 1 || l.left >= b.right - 1 || l.bottom <= b.top + 1 || l.top >= b.bottom - 1)
      );
      const eqs = [].slice.call(document.querySelectorAll(".fx.xa-eq"));
      const eqGridOk = eqs.length >= 3 && eqs.every((eq) => getComputedStyle(eq).display === "grid");
      return noLblOverlapBox && eqGridOk;
    });
    check(engineName, m206DiagEqOk, "MATH 206 §3.6 结构图边标签与节点重叠或 .xa-eq 公式编号未隔离");

    await page.goto(`${baseUrl}/courses/math206/exam-midterm1.html`, { waitUntil: "load" });
    const m206GradedOk = await page.evaluate(async () => {
      const gTab = document.querySelector('[data-pane="p-graded"]');
      if (!gTab) return false;
      gTab.click();
      const drawBtn = document.getElementById("grd-draw");
      if (drawBtn) drawBtn.click();
      const visCards = [].slice.call(document.querySelectorAll("#grd-list .grd-card:not(.is-hidden)"));
      if (visCards.length !== 4) return false;
      const firstId = visCards[0].getAttribute("data-gcard");
      const padSw = visCards[0].querySelector('[data-wmode="pad"]');
      if (padSw) padSw.click();
      await new Promise((r) => setTimeout(r, 120));
      const padCv = visCards[0].querySelector(".grd-scratch-host canvas");
      const solBtn = visCards[0].querySelector('[data-gfold-btn$=":sol"]');
      if (solBtn) solBtn.click();
      const solOpen = visCards[0].classList.contains("is-revealed") && !!visCards[0].querySelector('[data-gfold$=":sol"].smooth-fold.is-open');
      const okBtn = visCards[0].querySelector('[data-ggrade="ok"]');
      if (okBtn) okBtn.click();
      const ledger = window.LearnStore && window.LearnStore.getLedger ? window.LearnStore.getLedger() : {};
      return !!(padCv && padCv.width > 0 && solOpen && ledger[`math206/exam-midterm1::${firstId}`] && ledger[`math206/exam-midterm1::${firstId}`].state === "ok");
    });
    check(engineName, m206GradedOk, "MATH 206 L1-L3 分级盲测抽题、草稿纸挂载、防剧透折展或账本同步异常");

    /* 6. MATH 206 Wave 2 (W4-W7) 公式解剖、桌面零公式横滚与期末考场校验 */
    await page.goto(`${baseUrl}/courses/math206/w4/4.4/index.html`, { waitUntil: "load" });
    const m206CltAnatOk = await page.evaluate(() => {
      const parts = [].slice.call(document.querySelectorAll("[data-anat-root] .anat-part"));
      const notes = [].slice.call(document.querySelectorAll("[data-anat-root] .anat-note"));
      const filled = parts.length === 4 && notes.length === 4 && parts.every((p) => (p.textContent || "").trim().length >= 2);
      if (parts[2]) parts[2].click();
      const toggled = !!(parts[2] && parts[2].classList.contains("is-on") && notes[2] && notes[2].classList.contains("is-on"));
      const eqDisplays = [].slice.call(document.querySelectorAll(".fx.xa-eq > .katex-display"));
      const noScroll = eqDisplays.length >= 2 && eqDisplays.every((el) => el.scrollWidth <= el.clientWidth + 2);
      const noUndefMeta = !(document.querySelector(".meta") && document.querySelector(".meta").textContent.includes("undefined"));
      return filled && toggled && noScroll && noUndefMeta;
    });
    check(engineName, m206CltAnatOk, "MATH 206 §4.4 CLT 公式解剖零件或桌面公式零横滚校验失败");

    for (const eqPath of [
      "/courses/math206/w4/4.1/index.html",
      "/courses/math206/w4/4.2/index.html",
      "/courses/math206/w4/4.3/index.html",
      "/courses/math206/w5/5.1/index.html",
      "/courses/math206/w5/5.2/index.html",
      "/courses/math206/w5/5.3/index.html",
      "/courses/math206/w6/6.1/index.html",
      "/courses/math206/w6/6.2/index.html",
      "/courses/math206/w7/7.1/index.html",
      "/courses/math206/w7/7.2/index.html",
    ]) {
      await page.goto(`${baseUrl}${eqPath}`, { waitUntil: "load" });
      const eqOk = await page.evaluate(() => {
        const eqDisplays = [].slice.call(document.querySelectorAll(".fx.xa-eq > .katex-display"));
        return eqDisplays.length >= 1 && eqDisplays.every((el) => el.scrollWidth <= el.clientWidth + 2);
      });
      check(engineName, eqOk, `MATH 206 桌面端显示公式出现横滚: ${eqPath}`);
    }

    await page.goto(`${baseUrl}/courses/math206/exam-final.html`, { waitUntil: "load" });
    const m206FinalOk = await page.evaluate(() => {
      const gTab = document.querySelector('[data-pane="p-graded"]');
      if (!gTab) return false;
      gTab.click();
      const drawBtn = document.getElementById("grd-draw");
      if (drawBtn) drawBtn.click();
      const visCards = [].slice.call(document.querySelectorAll("#grd-list .grd-card:not(.is-hidden)"));
      if (visCards.length !== 4) return false;
      const firstId = visCards[0].getAttribute("data-gcard");
      const solBtn = visCards[0].querySelector('[data-gfold-btn$=":sol"]');
      if (solBtn) solBtn.click();
      const solOpen = visCards[0].classList.contains("is-revealed") && !!visCards[0].querySelector('[data-gfold$=":sol"].smooth-fold.is-open');
      const okBtn = visCards[0].querySelector('[data-ggrade="ok"]');
      if (okBtn) okBtn.click();
      const ledger = window.LearnStore && window.LearnStore.getLedger ? window.LearnStore.getLedger() : {};
      return !!(solOpen && ledger[`math206/exam-final::${firstId}`] && ledger[`math206/exam-final::${firstId}`].state === "ok");
    });
    check(engineName, m206FinalOk, "MATH 206 期末 L1-L3 分级盲测场抽题、防剧透折展或账本同步异常");

    /* 6.5 全站 7 套考前冲刺考点墙（桌面 2 列宽卡）与易混概念零横向滚动校验 */
    for (const exPath of [
      "/courses/math206/exam-midterm1.html",
      "/courses/math206/exam-final.html",
      "/courses/math105/exam-ch7.html",
      "/courses/cs201/exam-w1w2.html",
      "/courses/cs201/exam-final.html",
      "/courses/biol110/exam-midterm.html",
      "/courses/biol110/exam-final.html",
    ]) {
      await page.goto(`${baseUrl}${exPath}`, { waitUntil: "load" });
      const wallOk = await page.evaluate(() => {
        const cols = getComputedStyle(document.getElementById("wall-grid")).gridTemplateColumns.trim().split(/\s+/).length;
        const bad = [];
        const scan = (label) => {
          [].slice.call(document.querySelectorAll(".wall-fx, .buster-fx, .ea-example, .ea-example .ea-code-pre")).forEach((el) => {
            if (el.scrollWidth > el.clientWidth + 2) {
              bad.push(`${label}:${(el.textContent || "").trim().slice(0, 28)}(${el.scrollWidth}>${el.clientWidth})`);
            }
          });
        };
        scan("tab0");
        const bTabs = [].slice.call(document.querySelectorAll("#buster-seg button"));
        bTabs.slice(1).forEach((bt, idx) => {
          bt.click();
          scan("tab" + (idx + 1));
        });
        if (bTabs[0]) bTabs[0].click();
        return { ok: cols === 2 && document.querySelectorAll(".wall-fx").length >= 6 && bad.length === 0, cols, bad };
      });
      check(engineName, wallOk.ok, `冲刺公式墙桌面 2 列或零横滚校验失败: ${exPath} (${JSON.stringify(wallOk)})`);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    // 设置页必须最后访问，紧接着要在同一页验收主题切换。
    const mobilePaths = ci ? [
      "/index.html", "/review.html",
      ...["biol110", "cs201", "math105", "math206"].flatMap(id => [
        `/courses/${id}/index.html`, `/courses/${readGraph(id).nodes[0].id}/index.html`,
        `/courses/${id}/glossary.html`, `/courses/${id}/exam-${id === "math105" ? "ch7" : "final"}.html`,
      ]),
      "/settings.html",
    ] : [
      "/index.html",
      "/review.html",
      "/courses/math105/index.html",
      "/courses/math105/ch9/9.5/index.html",
      "/courses/cs201/index.html",
      "/courses/cs201/w1/1.1/index.html",
      "/courses/cs201/w1/1.2/index.html",
      "/courses/cs201/w1/1.4/index.html",
      "/courses/cs201/w2/2.1/index.html",
      "/courses/cs201/w2/2.2/index.html",
      "/courses/cs201/w2/2.3/index.html",
      "/courses/cs201/w2/2.4/index.html",
      "/courses/cs201/w2/2.5/index.html",
      "/courses/cs201/w3/3.1/index.html",
      "/courses/cs201/w3/3.2/index.html",
      "/courses/cs201/w3/3.3/index.html",
      "/courses/cs201/w3/3.4/index.html",
      "/courses/cs201/w4/4.1/index.html",
      "/courses/cs201/w4/4.2/index.html",
      "/courses/cs201/w4/4.3/index.html",
      "/courses/cs201/w4/4.4/index.html",
      "/courses/cs201/w5/5.1/index.html",
      "/courses/cs201/w5/5.2/index.html",
      "/courses/cs201/w5/5.3/index.html",
      "/courses/cs201/w5/5.4/index.html",
      "/courses/cs201/w6/6.1/index.html",
      "/courses/cs201/w6/6.2/index.html",
      "/courses/cs201/w6/6.3/index.html",
      "/courses/cs201/w6/6.4/index.html",
      "/courses/cs201/w7/7.1/index.html",
      "/courses/cs201/w7/7.2/index.html",
      "/courses/cs201/w7/7.3/index.html",
      "/courses/cs201/exam-w1w2.html",
      "/courses/cs201/exam-final.html",
      "/courses/math206/index.html",
      "/courses/math206/w0/0.0/index.html",
      "/courses/math206/w0/0.1/index.html",
      "/courses/math206/w0/0.2/index.html",
      "/courses/math206/w1/1.1/index.html",
      "/courses/math206/w1/1.4/index.html",
      "/courses/math206/w2/2.1/index.html",
      "/courses/math206/w2/2.2/index.html",
      "/courses/math206/w2/2.3/index.html",
      "/courses/math206/w3/3.1/index.html",
      "/courses/math206/w3/3.2/index.html",
      "/courses/math206/w3/3.3/index.html",
      "/courses/math206/w3/3.4/index.html",
      "/courses/math206/w3/3.5/index.html",
      "/courses/math206/w3/3.6/index.html",
      "/courses/math206/w4/4.1/index.html",
      "/courses/math206/w4/4.2/index.html",
      "/courses/math206/w4/4.3/index.html",
      "/courses/math206/w4/4.4/index.html",
      "/courses/math206/w5/5.1/index.html",
      "/courses/math206/w5/5.2/index.html",
      "/courses/math206/w5/5.3/index.html",
      "/courses/math206/w6/6.1/index.html",
      "/courses/math206/w6/6.2/index.html",
      "/courses/math206/w7/7.1/index.html",
      "/courses/math206/w7/7.2/index.html",
      "/courses/math206/w7/7.3/index.html",
      "/courses/math206/exam-midterm1.html",
      "/courses/math206/exam-final.html",
      "/courses/biol110/glossary.html",
      "/settings.html",
    ];
    console.log("  手机端 390px 巡检 " + mobilePaths.length + " 页");
    for (const p of mobilePaths) {
      await page.goto(`${baseUrl}${p}`, { waitUntil: "load" });
      const ov = await page.evaluate(() => {
        const sw = document.documentElement.scrollWidth;
        const iw = window.innerWidth;
        if (sw <= iw) return { ok: true };
        const culprits = [];
        const isClipped = (el) => {
          let cur = el.parentElement;
          while (cur && cur !== document.body && cur !== document.documentElement) {
            const ox = getComputedStyle(cur).overflowX;
            if (ox === "auto" || ox === "scroll" || ox === "hidden" || ox === "clip") return true;
            cur = cur.parentElement;
          }
          return false;
        };
        document.querySelectorAll("body *").forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0 && !isClipped(el)) {
            if (r.right > iw + 1) {
              culprits.push(`${el.tagName.toLowerCase()}.${String(el.className || "").trim().replace(/\s+/g, ".")}[r=${Math.round(r.right)}]`);
            } else if (el.scrollWidth > el.clientWidth + 2 && r.left + el.scrollWidth > iw + 1) {
              culprits.push(`${el.tagName.toLowerCase()}.${String(el.className || "").trim().replace(/\s+/g, ".")}[sw=${el.scrollWidth}>cw=${el.clientWidth}]`);
            }
          }
        });
        return { ok: false, info: `sw=${sw}>iw=${iw} ${culprits.slice(0, 6).join(", ")}` };
      });
      check(engineName, ov.ok, `手机端 390px 横向溢出: ${p}${ov.info ? " (" + ov.info + ")" : ""}`);
    }

    // 设置页 17 套主题（含天文星盘和 OLED 曜石纯黑）切换校验
    const themesRes = await page.evaluate(async () => {
      const waitUntil = async (fn, maxMs) => {
        const end = performance.now() + maxMs;
        while (performance.now() < end) {
          if (fn()) return true;
          await new Promise((r) => setTimeout(r, 30));
        }
        return fn();
      };
      const cards = document.querySelectorAll(".pal-card");
      if (cards.length !== 17) return { ok: false, cards: cards.length };
      const mist = document.querySelector('[data-bind-day="mist"]');
      const oled = document.querySelector('[data-bind-night="oled-obsidian"]');
      const nightBtn = document.querySelector('[data-sm="night"]');
      if (!mist || !oled || !nightBtn) return { ok: false, missing: true };
      mist.click();
      const ok1 = await waitUntil(() => document.body.getAttribute("data-palette") === "mist" && !document.body.classList.contains("xa-night"), 2500);
      nightBtn.click();
      const okNight = await waitUntil(() => document.body.classList.contains("xa-night"), 2500);
      await new Promise((r) => setTimeout(r, 60));
      oled.click();
      const ok2 = await waitUntil(() => document.body.getAttribute("data-palette") === "oled-obsidian" && document.body.classList.contains("xa-night"), 2500);
      return { ok: ok1 && okNight && ok2, ok1, okNight, ok2, pal: document.body.getAttribute("data-palette"), night: document.body.classList.contains("xa-night") };
    });
    check(engineName, themesRes.ok, `设置页 17 套主题渲染或 OLED 编程主题切换异常 (${JSON.stringify(themesRes)})`);

    // 设置页双界面风格（柔和出版 ↔ 新粗野纸感）切换与跨页持久化校验 + 顶栏按钮边框一致性
    const styleSwitchOk = await page.evaluate(() => {
      const edBtn = document.querySelector('[data-set-style="editorial"]');
      const brBtn = document.querySelector('[data-set-style="brutalist"]');
      const setTopBtn = document.querySelector('.site-bar [data-open-settings]');
      const searchTopBtn = document.querySelector('.site-bar [data-open-search]');
      if (!edBtn || !brBtn || !setTopBtn || !searchTopBtn) return false;
      const initAttr = document.documentElement.getAttribute("data-style");
      brBtn.click();
      const isBr = document.documentElement.getAttribute("data-style") === "brutalist" && localStorage.getItem("learn-style") === "brutalist";
      const brBw = parseFloat(getComputedStyle(document.querySelector(".set-card")).borderTopWidth || "0");
      const brSetSh = getComputedStyle(setTopBtn).boxShadow || "";
      edBtn.click();
      const isEd = document.documentElement.getAttribute("data-style") === "editorial" && localStorage.getItem("learn-style") === "editorial";
      const edBw = parseFloat(getComputedStyle(document.querySelector(".set-card")).borderTopWidth || "0");
      const edSearchBd = getComputedStyle(searchTopBtn).borderTopColor || "";
      return initAttr === "editorial" && isBr && brBw >= 1.9 && brSetSh !== "none" && isEd && edBw <= 1.6 && edSearchBd !== "rgba(0, 0, 0, 0)";
    });
    check(engineName, styleSwitchOk, "设置页双界面风格切换、描边或顶栏按钮一致性异常");

    // 手机端 390px 首页切课零纵向跳动校验
    await page.goto(`${baseUrl}/index.html`, { waitUntil: "load" });
    const homeNoJumpOk = await page.evaluate(() => {
      const bay = document.querySelector(".vernier-bay");
      const pills = [].slice.call(document.querySelectorAll("#ex-rail [data-cid]"));
      if (!bay || pills.length < 2) return false;
      const top0 = bay.getBoundingClientRect().top;
      let maxDelta = 0;
      for (const p of pills) {
        p.click();
        maxDelta = Math.max(maxDelta, Math.abs(bay.getBoundingClientRect().top - top0));
      }
      pills[0].click();
      maxDelta = Math.max(maxDelta, Math.abs(bay.getBoundingClientRect().top - top0));
      return maxDelta <= 1.5;
    });
    check(engineName, homeNoJumpOk, "手机端 390px 首页切课时 .vernier-bay 出现纵向跳动");

    // 桌面端 1280px 开放叙事零左轨幽灵占位 + 舒展栏宽（740–780px）+ 多问一句柔面折展校验 + 目录悬停零排版抖动
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto(`${baseUrl}/courses/cs201/w1/1.1/index.html`, { waitUntil: "load" });
    const openLayoutOk = await page.evaluate(() => {
      const app = document.querySelector("div.app");
      const main = document.querySelector("main");
      const tracks = getComputedStyle(app).gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
      const mainW = Math.round(main.getBoundingClientRect().width);
      const fold = document.querySelector("[data-on-fold]");
      const foldBtn = fold && fold.querySelector("[data-on-fold-btn]");
      if (foldBtn) foldBtn.click();
      const foldOpen = !!(fold && fold.classList.contains("is-open"));
      const foldLbl = fold && fold.querySelector("[data-on-fold-lbl]");
      const lblOk = !!(foldLbl && foldLbl.textContent.trim() === "收起");
      // 课后快验：核对答案统一折展 + 盖章再取消后右下角零空椭圆残留
      const drillItem = document.querySelector("[data-drill]");
      const ansBtn = drillItem && drillItem.querySelector("[data-drill-ans-btn]");
      if (ansBtn) ansBtn.click();
      const ansOpen = !!(drillItem && drillItem.querySelector("[data-drill-ans].is-open"));
      const stampOk = drillItem && drillItem.querySelector('.stamp-btn[data-val="ok"]');
      if (stampOk) { stampOk.click(); stampOk.click(); }
      const seal = drillItem && drillItem.querySelector(".drill-stamp-seal");
      const noGhostOval = !!(seal && getComputedStyle(seal).display === "none");
      return tracks.length === 2 && mainW >= 740 && mainW <= 785 && foldOpen && lblOk && ansOpen && noGhostOval;
    });
    check(engineName, openLayoutOk, "开放叙事桌面端布局、多问一句、核对答案或自测取消盖章零空椭圆校验失败");

    // 7. 课程目录悬停零排版抖动探针（柔和出版下 .tree a 静息/悬停描边严格等宽，邻居项位移 === 0px）
    await page.click("#btn-topbar-toc");
    await page.waitForTimeout(340);
    const treeBefore = await page.evaluate(() =>
      [].slice.call(document.querySelectorAll(".side .tree li")).map((li) => li.getBoundingClientRect().top)
    );
    const secondLink = page.locator(".side .tree li a").nth(1);
    await secondLink.hover();
    await page.waitForTimeout(80);
    const treeAfter = await page.evaluate(() =>
      [].slice.call(document.querySelectorAll(".side .tree li")).map((li) => li.getBoundingClientRect().top)
    );
    const maxTreeShift = treeBefore.reduce((m, y, i) => Math.max(m, Math.abs((treeAfter[i] ?? y) - y)), 0);
    check(engineName, treeBefore.length >= 4 && maxTreeShift <= 0.15, `目录悬停引发排版抖动: maxDelta=${maxTreeShift.toFixed(2)}px`);

    // 8. 柔和出版令牌层柔边 + 3 处漏网新粗野（插件示例卡 / A4 预览 / 活几何按钮）+ 首页 Tab 焦点环零裁切 + 动效覆盖探针
    await page.goto(`${baseUrl}/courses/math105/ch9/9.3/index.html`, { waitUntil: "load" });
    const holdoutsLessonOk = await page.evaluate(() => {
      const lineCol = getComputedStyle(document.body).getPropertyValue("--line").trim();
      const figSeg = document.querySelector(".fig-seg");
      const figSegSh = figSeg ? getComputedStyle(figSeg).boxShadow : "";
      const a4Tab = document.querySelector('[data-mv-view="print"]');
      if (a4Tab) a4Tab.click();
      const a4 = document.querySelector(".a4-sheet");
      const a4Sh = a4 ? getComputedStyle(a4).boxShadow : "";
      const a4R = a4 ? parseFloat(getComputedStyle(a4).borderTopLeftRadius || "0") : 0;
      const lineSoft = lineCol !== "#1D1B3A" && lineCol !== "rgb(29, 27, 58)";
      const figNotHard = !figSegSh.includes("2px 2px 0px");
      const a4NotHard = !a4Sh.includes("5px 5px 0px") && a4R >= 10;
      return lineSoft && figNotHard && a4NotHard;
    });
    check(engineName, holdoutsLessonOk, "柔和出版令牌 --line 柔化、活几何按钮或 A4 预览防硬阴影回归失败");

    await page.goto(`${baseUrl}/settings.html`, { waitUntil: "load" });
    const holdoutsSetOk = await page.evaluate(() => {
      const plNav = document.querySelector('[data-tab="plugins"]');
      if (plNav) plNav.click();
      const pv = document.getElementById("pl-pv-stage");
      const pvSh = pv ? getComputedStyle(pv).boxShadow : "";
      const row2 = document.querySelectorAll("#set-pl-list .pl-row")[2];
      if (row2) row2.click();
      const pvAnimated = !!(pv && pv.classList.contains("lab-swap-in"));
      // 切回主题页确认「新粗野纸感」样卡仍保持真实硬投影辨识度
      const thNav = document.querySelector('[data-tab="theme"]');
      if (thNav) thNav.click();
      const brSample = document.querySelector(".style-card.is-brutalist");
      const brSampleSh = brSample ? getComputedStyle(brSample).boxShadow : "";
      return !pvSh.includes("3px 3px 0px") && pvAnimated && brSampleSh.includes("4px 4px 0px");
    });
    check(engineName, holdoutsSetOk, "设置页插件预览卡柔和化、切插件动效或新粗野样卡独立辨识度校验失败");

    await page.goto(`${baseUrl}/index.html`, { waitUntil: "load" });
    const homeFocusAndMorphOk = await page.evaluate(async () => {
      const rail = document.getElementById("band-pills");
      const cs = rail ? getComputedStyle(rail) : null;
      const padOk = !!(cs && parseFloat(cs.paddingTop) >= 5.5 && parseFloat(cs.paddingBottom) >= 6.5);
      const hasIsomorphicTitleVt = !!document.querySelector('h1.ex-title[style*="view-transition-name:vt-ct-"]');
      const noStretchedDialVt = !document.querySelector('#ex-dial[style*="view-transition-name"]');
      // 验证切课时 SVG 进度圆环原地复用 DOM（stroke-dashoffset 连续转动不重绘闪断）
      const ringBefore = document.querySelector("#ex-dial .ex-ring-fg");
      const pills = document.querySelectorAll("#ex-rail [data-cid]");
      if (pills.length >= 2) pills[1].click();
      const ringAfter = document.querySelector("#ex-dial .ex-ring-fg");
      const ringReused = !!(ringBefore && ringBefore === ringAfter);
      if (pills.length >= 1) pills[0].click();
      const hasSwapApi = typeof window.__labSwap === "function";
      // 确认无动效模式关闭一切补间动画
      window.__labSetMotion("off");
      const offAttr = document.documentElement.getAttribute("data-motion") === "off";
      window.__labSetMotion("snappy");
      return padOk && hasIsomorphicTitleVt && noStretchedDialVt && ringReused && hasSwapApi && offAttr;
    });
    check(engineName, homeFocusAndMorphOk, "首页焦点环留白、同构标题转场、进度环原地复用或 __labSwap API 校验失败");

    // 9. BIOL 110 双层实心词库（core/bridge + aka）与课程专属词典页（glossary.html）端到端验证
    await page.goto(`${baseUrl}/courses/biol110/w1/1.1/index.html`, { waitUntil: "load" });
    const bioVocabOk = await page.evaluate(() => {
      const dictLink = document.querySelector(".bo-dict-link");
      const bridgeTab = document.querySelector('[data-vfilter="bridge"]');
      const coreTab = document.querySelector('[data-vfilter="core"]');
      if (!dictLink || !bridgeTab || !coreTab) return false;
      bridgeTab.click();
      const visCards = [].slice.call(document.querySelectorAll(".bo-vcard:not(.is-hidden)"));
      const mbCard = visCards.find((c) => (c.textContent || "").includes("membrane-bound organelles"));
      if (!mbCard) return false;
      mbCard.click();
      const detailTxt = (document.querySelector("[data-bo-vdetail]") || {}).textContent || "";
      return detailTxt.includes("membrane-enclosed organelles") && !detailTxt.includes("本词为本节扩展高频词");
    });
    check(engineName, bioVocabOk, "BIOL 110 §1.1 双层实心词库（core/bridge、同义表达 aka 或本课词典入口）校验失败");

    await page.goto(`${baseUrl}/courses/biol110/glossary.html#term-nucleus`, { waitUntil: "load" });
    const glossaryOk = await page.evaluate(async () => {
      const nuc = document.getElementById("term-nucleus");
      const trailTxt = nuc ? (nuc.textContent || "") : "";
      const hasUpgradeTrail = trailTxt.includes("§1.1 衔接") && trailTxt.includes("§1.4 精讲");
      const weakBtn = nuc ? nuc.querySelector("[data-glp-weak]") : null;
      if (weakBtn) weakBtn.click();
      const weakTab = document.querySelector('[data-glp-tier="weak"]');
      if (weakTab) weakTab.click();
      const weakCountOk = document.querySelectorAll("#glp-list .glp-card").length === 1;
      // 取消生疏并测试同义词瞬搜
      const weakBtn2 = document.querySelector("#glp-list [data-glp-weak]");
      if (weakBtn2) weakBtn2.click();
      const allTab = document.querySelector('[data-glp-tier="all"]');
      if (allTab) allTab.click();
      const inp = document.getElementById("glp-q");
      if (!inp) return false;
      inp.value = "membrane-enclosed";
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      const akaHit = (document.getElementById("glp-list").textContent || "").includes("membrane-bound organelles");
      return hasUpgradeTrail && weakCountOk && akaHit;
    });
    check(engineName, glossaryOk, "BIOL 110 课程词典页跨节升级溯源、生疏词本或同义词检索校验失败");

    check(engineName, errs.length === 0, `控制台/页面报错: ${errs.join(" | ")}`);
    if (!errs.length) console.log(`  ✔ [${engineName}] 草稿纸/折展/滚动/昼夜/活几何/三端零横滚全绿`);
  } finally {
    await ctx.close();
  }
}

// Compare projected rectangles with actual browser pixels and source graph labels.
async function verifyM9Framing(browser, engine) {
  const test = (ok, message) => check(engine, ok, "M9 取景 " + message);
  const courses = ["biol110", "cs201", "math105", "math206"];
  function camera() {
    const { scale, tx, ty } = window.__learnSkillMap;
    return [scale, tx, ty];
  }
  function titles({ cards, groups }) {
    const m = window.__learnSkillMap;
    const bad = [];
    if (m.nodes.length !== cards.length || m.groups.length !== groups || m.groups.some(g => !g.title)) bad.push("缺少标题");
    for (const n of m.nodes) {
      const r = m.getNodeRect(n.id);
      if (n.lines.length > 2 || n.lines.join("") !== cards.find(c => c.id === n.id)?.shortTitle || !n.code ||
          !n.progress || !n.sub || (m.mode === "tree" && !n.week) ||
          Math.abs(r.width / m.scale - 228) > .01 || Math.abs(r.height / m.scale - 92) > .01) bad.push(n.id);
    }
    return bad;
  }
  const results = [];
  for (const [width, height, dpr] of [[390, 844, 3], [834, 1112, 2], [1440, 900, 1], [1440, 900, 2]]) {
    const phone = width === 390;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr,
      isMobile: phone, hasTouch: width < 1000, reducedMotion: dpr === 1 ? "no-preference" : "reduce" });
    const settled = () => mapReady(page);
    try {
      await page.addInitScript(() => localStorage.setItem("learn-palette", "astrolabe"));
      for (const course of courses) {
        const id = [course, width, dpr].join("/");
        const graph = readGraph(course);
        const checkTitles = mode => page.evaluate(titles, {
          cards: graph.nodes, groups: mode === "week" ? graph.groups.length : 3,
        });
        await page.goto(baseUrl + "/courses/" + course + "/index.html");
        if (phone) await page.tap('[data-am="atlas"]');
        await settled();
        await page.evaluate(() => document.fonts.ready);
        if (!phone) {
          const bad = await checkTitles("week");
          test(!bad.length, id + " 标题越界 " + bad);
          if (course === "math105" && width === 1440) {
            const before = await page.evaluate(camera);
            await page.mouse.dblclick(25, 390);
            await settled();
            const after = await page.evaluate(camera);
            const drift = Math.hypot(...[25, 390].map((p, i) =>
              (p - before[i+1]) * after[0] / before[0] + after[i+1] - p));
            test(after[0] > before[0] && drift < .1, id + " 双击偏移 " + drift);
            await page.click(".sm-fit");
            await settled();
            const back = await page.evaluate(camera);
            test(before.every((v, i) => Math.abs(v - back[i]) < .05), id + " 回中偏离初始全览");
            results.push([id, "dblclick", drift]);
          }
          if (course !== "biol110" && course !== "math105") continue;
        }
        for (const mode of ["week", "tree"]) {
          if (mode === "tree") await page.click('[data-mode="tree"]');
          await settled();
          const tag = id + "/" + mode;
          test(await page.evaluate(() => {
            const c = document.querySelector(".sm-canvas");
            return Math.max(c.width, c.height) <= 2560 && c.width && c.height;
          }), tag + " 画布超出物理尺寸上限");
          if (!phone) {
            const initial = await page.evaluate(camera);
            await page.click('.sm-zoom[aria-label="放大"]');
            await settled();
            const zoomed = await page.evaluate(camera);
            await page.mouse.move(width * .51, height * .54);
            await page.mouse.down();
            await page.mouse.move(width * .51 + 61, height * .54 + 29, { steps: 4 });
            await page.mouse.up();
            await settled();
            const before = await page.evaluate(camera);
            test(before[0] > initial[0] && Math.abs(before[1] - zoomed[1] - 61) < 1 &&
              Math.abs(before[2] - zoomed[2] - 29) < 1, tag + " 未实际缩放平移");
            await page.click('[data-am="compact"]');
            await page.waitForSelector("#pane-atlas[hidden]", { state: "attached" });
            await page.click('[data-mode="' + mode + '"]');
            await settled();
            const after = await page.evaluate(camera);
            const delta = before.map((v, i) => Math.abs(v - after[i]));
            test(delta[0] < .0001 && delta[1] < .05 && delta[2] < .05, tag + " 目录往返漂移 " + delta);
            results.push([tag, "restore", delta]);
            continue;
          }

          // 切换布局自动全览，再用聚焦按钮检查手机续读入口。
          if (mode === "tree") {
            test(overviewFits(await readOverview(page)), tag + " 切树后未自动全览");
            // 减动时相机即时定位，HUD 在下一帧才由全览切换为聚焦。
            await page.tap('.sm-fit[data-action="focus"]');
            await settled();
          }
          // 两布局的首个可见标题均须避开悬浮控件；用原分辨率局部截图验证字迹。
          const header = await page.evaluate(mode => {
            const m = window.__learnSkillMap;
            const group = m.groups.find(g => {
              const r = m.getGroupRect(g.id);
              return r.left >= 0 && r.x + Math.min(228 * m.scale, r.width) < innerWidth && r.y > 0;
            });
            if (!group) return null;
            const { x, y, width } = m.getGroupRect(group.id);
            const clip = { x, y, width: Math.min(width, innerWidth - x), height: m.scale * (mode === "week" ? 68 : 30) };
            return { clip, top: y, edge: m.stats().safeTop, text: group.title };
          }, mode);
          test(header && header.top >= header.edge && header.clip.y + header.clip.height < height - 76,
            tag + " 组头进入悬浮控件区 " + JSON.stringify(header));
          if (header && header.clip.y > 0 && header.clip.y < height) {
            const data = await page.screenshot({ clip: header.clip });
            const contrast = await page.evaluate(async png => {
              const image = new Image();
              image.src = "data:image/png;base64," + png;
              await image.decode();
              const c = document.createElement("canvas").getContext("2d");
              c.canvas.width = image.width;
              c.canvas.height = image.height;
              c.drawImage(image, 0, 0);
              const pixels = c.getImageData(0, 0, image.width, image.height).data;
              let min = 255, max = 0;
              for (let i = 0; i < pixels.length; i += 4) {
                const luma = .299 * pixels[i] + .587 * pixels[i+1] + .114 * pixels[i+2];
                min = Math.min(min, luma);
                max = Math.max(max, luma);
              }
              return Math.round(max - min);
            }, data.toString("base64"));
            test(contrast >= 85, tag + " 组头灰度极差 " + contrast);
            results.push([tag, header.text, header.top, contrast]);
          }
          for (const target of [.72, 1]) {
            const s = (await page.evaluate(camera))[0];
            if (target === 1) {
              await page.locator(".sm-canvas").evaluate((stage, s) => stage.dispatchEvent(new WheelEvent("wheel", {
                ctrlKey: true, deltaY: Math.log(s) / .008, clientX: 170, clientY: 390, cancelable: true,
              })), s);
              await page.evaluate(() => new Promise(requestAnimationFrame));
              await settled();
            }
            const bad = await checkTitles(mode);
            test(Math.abs((await page.evaluate(camera))[0] - target) < .001 && !bad.length, tag + " " + target + " 标题越界 " + bad);
          }
          if (mode === "week") {
            await page.tap(".sm-fit");
            await settled();
            const targets = await page.evaluate(() => {
              const m = window.__learnSkillMap;
              const r = m.getGroupRect(m.groups[0].id);
              return { label: [r.x + 80 * m.scale, r.y + 39 * m.scale], blank: [4, 350] };
            });
            const before = await page.evaluate(camera);
            await page.mouse.click(...targets.blank);
            await settled();
            const blankScale = (await page.evaluate(camera))[0];
            await page.touchscreen.tap(...targets.label);
            await settled();
            const focused = await page.evaluate(camera);
            test(blankScale === before[0] && focused[0] > before[0], tag + " 组头热区错位");
            test(await page.evaluate(() => {
              const m = window.__learnSkillMap;
              return m.getGroupRect(m.groups[0].id).y >= m.stats().safeTop;
            }), tag + " 聚焦后组头进入悬浮控件区");
          }
        }
      }
    } finally { await page.close(); }
  }
  console.log("  M9 取景实测 " + JSON.stringify(results));
}

// Capture the actual composite, including the HUD. Canvas instrumentation alone cannot see compositor failures.
async function verifyM9(browser, engine) {
  const test = (ok, msg) => check(engine, ok, "M9 " + msg);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3,
    isMobile: true, hasTouch: true, reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const course = baseUrl + "/courses/biol110/index.html";
  const png = async () => (await page.screenshot()).toString("base64");
  const settle = () => mapReady(page);
  try {
    await ctx.addInitScript(() => {
      localStorage.setItem("learn-palette", "astrolabe");
      document.addEventListener("touchstart", e => { window.m9Touch = e.isTrusted; }, { once: true });
    });
    await page.goto(course);
    await page.tap('[data-am="atlas"]');
    await page.waitForSelector("#pane-ledger[hidden]", { state: "attached" });
    await settle();
    // 仅在星图工作期间记录 Chromium 实际绘制层，排除普通文档的长目录滚动面。
    const raster = { peakLayers: 0, maxLayer: 0, tiles: 0, maxTile: 0, oom: false };
    let cdp;
    if (engine === "chromium") {
      cdp = await ctx.newCDPSession(page);
      await cdp.send("DOM.enable");
      await cdp.send("DOM.getDocument");
      cdp.on("LayerTree.layerTreeDidChange", data => {
        const drawn = (data.layers || []).filter(layer => layer.drawsContent);
        raster.peakLayers = Math.max(raster.peakLayers, drawn.length);
        for (const layer of drawn) {
          raster.maxLayer = Math.max(raster.maxLayer, layer.width * 3, layer.height * 3);
        }
      });
      await cdp.send("LayerTree.enable");
      // LayerTree 提供 CSS 边界。另从实际合成器快照读取存活的光栅瓦片，不能把两者混用。
      cdp.on("Tracing.dataCollected", ({ value }) => {
        for (const event of value) {
          if (event.name !== "LayerTreeHostImpl:snapshot") continue;
          const snap = event.args?.snapshot;
          if (snap?.activation_state?.tile_manager?.did_oom_on_last_assign) raster.oom = true;
          for (const tile of snap?.active_tiles || []) if (tile.has_resource) {
            raster.tiles++;
            raster.maxTile = Math.max(raster.maxTile, tile.content_rect[2], tile.content_rect[3]);
          }
        }
      });
    }
    const cold = await page.evaluate(() => {
      const c = document.querySelector(".sm-canvas");
      const m = window.__learnSkillMap;
      const state = { sizes: 0, texts: [], frames: [], times: [] };
      new MutationObserver(records => { state.sizes += records.length; }).observe(c, { attributeFilter: ["width", "height"] });
      const context = c.getContext("2d");
      const write = context.fillText.bind(context);
      context.fillText = (...args) => { state.texts.push(args[0]); write(...args); };
      const hud = [".sm-actions", ".sm-mini", ".cp-title", ".cp-dock"].map(sel => document.querySelector(sel));
      window.audit = () => {
        const s = m.stats(), n = m.mode === "week" ? m.nodes[0] :
          m.nodes.find(node => {
            const r = m.getNodeRect(node.id);
            return r.x >= 0 && r.right <= innerWidth && r.y >= s.safeTop && r.bottom < innerHeight - 76;
          }) || m.nodes[0];
        const r = m.getNodeRect(n.id);
        const middle = [r.x + r.width / 2, r.y + r.height / 2];
        const ok = c.isConnected && !context.isContextLost?.() && !state.sizes &&
          hud.every(el => {
            const b = el.getBoundingClientRect(), style = getComputedStyle(el);
            return b.width > 0 && b.height > 0 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight &&
              style.visibility === "visible" && +style.opacity > .9;
          }) && [n.code, n.progress, ...n.lines, n.sub].every(t => state.texts.includes(t));
        state.texts.length = 0;
        state.frames.push(s.frames);
        state.times.push(s.duration);
        return { ok, middle, scale: m.scale };
      };
      window.auditState = state;
      return { ...m.stats(), count: document.querySelectorAll(".sm-map canvas").length, width: c.width, height: c.height };
    });
    test(await page.evaluate(() => window.m9Touch && getComputedStyle(document.body, "::before").content === "none") &&
      cold.count === 1 && cold.width === 1170 && cold.height === 2532 && cold.dpr === 3 &&
      cold.culled > 0 && cold.ambient && cold.baked === 1, "视口物理预算或缓存错误 " + JSON.stringify(cold));

    const painted = async tag => {
      const pixels = await page.evaluate(async data => {
        const image = new Image();
        image.src = "data:image/png;base64," + data;
        await image.decode();
        const c = document.createElement("canvas").getContext("2d");
        c.canvas.width = image.width; c.canvas.height = image.height;
        c.drawImage(image, 0, 0);
        const d = image.width / innerWidth;
        const ranges = [".sm-actions", ".sm-mini", ".cp-title", ".cp-dock"].map(sel =>
          document.querySelector(sel).getBoundingClientRect());
        const m = window.__learnSkillMap;
        const focus = m.mode === "tree" && m.nodes.map(n => m.getNodeRect(n.id)).find(r => r.x >= 0 && r.right <= innerWidth &&
          r.y >= m.stats().safeTop && r.bottom < innerHeight - 76);
        ranges.push(focus || m.getNodeRect(m.nodes[0].id));
        return ranges.map(r => {
          const data = c.getImageData(r.x * d, r.y * d, r.width * d, r.height * d).data;
          let lit = 0;
          for (let i = 0; i < data.length; i += 4) if (data[i] > 108 && data[i+1] > 92) lit++;
          return lit;
        });
      }, await png());
      test(pixels.every(n => n > 8), tag + " HUD 或节点闪黑 " + pixels);
    };
    await painted("初始");
    await cdp?.send("Tracing.start", { categories: "disabled-by-default-cc.debug", transferMode: "ReportEvents" });
    for (let i = 0; i < 6; i++) {
      const mode = i % 2 ? "week" : "tree";
      await page.tap('[data-mode="' + mode + '"]');
      await settle();
      const frame = await page.evaluate(() => window.audit());
      test(frame.ok && await page.getAttribute(".sm-map", "data-layout") === mode, mode + " 切换缺少完整卡片");
      if (cdp && i === 1) {
        const done = new Promise(resolve => cdp.once("Tracing.tracingComplete", resolve));
        await cdp.send("Tracing.end");
        await done;
      }
      await painted(mode + i);
    }
    // 全览下首卡贴近左侧，双指无法同时落在视口。先回到续读区，再以首卡中心捏合。
    await page.tap('.sm-fit[data-action="focus"]');
    await settle();
    const anchor = await page.evaluate(() => {
      const m = window.__learnSkillMap, r = m.getNodeRect(m.nodes[0].id);
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, initial: m.scale };
    });
    test(anchor.x >= 140 && anchor.x <= 390 - 140, "捏合触点超出画布 " + JSON.stringify(anchor));
    // Native Chromium pinch with composited screenshots while both fingers
    // are held. Synchronize on the target camera to account for CDP batching.
    if (cdp) {
      const pair = (type, distance) => cdp.send("Input.dispatchTouchEvent", { type,
        touchPoints: distance ? [-1, 1].map((sign, i) => ({
          id: 21 + i, x: anchor.x + sign * distance, y: anchor.y,
        })) : [] });
      await pair("touchStart", 104);
      for (const d of [70, 45, 24, 50, 90, 140, 104]) {
        await pair("touchMove", d);
        await page.waitForFunction(expected => Math.abs(window.__learnSkillMap.scale - expected) < .01, anchor.initial * d / 104);
        await painted("原生捏合 " + d);
      }
      await pair("touchEnd");
    }
    // Time contiguous frames inside the browser. Screenshots and protocol
    // round-trips do not belong in frame durations. WebKit has no native
    // multitouch driver, so both engines also replay identical PointerEvents.
    const cycles = ci ? 2 : 4;
    const { drift, bad, gaps } = await page.evaluate(async ({ anchor, cycles }) => {
      const canvas = document.querySelector(".sm-canvas");
      function pair(type, distance) {
        for (const sign of [-1, 1]) canvas.dispatchEvent(new PointerEvent("pointer" + type, {
          pointerType: "touch", pointerId: 32 + sign, clientX: anchor.x + sign * distance, clientY: anchor.y, bubbles: true,
        }));
      }
      const gaps = [];
      let drift = 0, bad = 0;
      pair("down", 104);
      let last = await new Promise(requestAnimationFrame);
      for (let i = 0; i < cycles; i++) {
        for (const d of [96, 84, 72, 60, 48, 36, 28, 24, 30, 40, 56, 68, 80, 92, 108, 120, 132, 140, 124, 104]) {
          pair("move", d);
          const now = await new Promise(requestAnimationFrame);
          const frame = window.audit();
          gaps.push(now - last);
          last = now;
          drift = Math.max(drift, Math.hypot(frame.middle[0] - anchor.x, frame.middle[1] - anchor.y));
          if (!frame.ok || Math.abs(frame.scale - anchor.initial * d / 104) > .012) bad++;
        }
      }
      pair("up", 104);
      return { drift, bad, gaps };
    }, { anchor, cycles });
    await painted("捏合后");
    const summary = await page.evaluate(() => {
      const { sizes, frames, times } = window.auditState;
      return { sizes, count: new Set(frames).size, median: times.sort((a, b) => a - b)[times.length >> 1],
        selected: window.__learnSkillMap.stats().selected };
    });
    gaps.sort((a, b) => a - b);
    const medianMs = gaps[gaps.length >> 1], p95 = gaps[Math.floor(gaps.length * .95)];
    test(!bad && drift < 1e-6 && summary.sizes === 0 && summary.count === 6 + cycles * 20 && !summary.selected,
      "捏合丢帧、锚点、缓冲或误触 " + JSON.stringify({ summary, drift, bad }));
    // 软件光栅化和主机调度也计入帧间隔。单独记录它们，以实际绘制耗时判定预算。
    test(summary.median <= 15, "Canvas 绘制耗时中位数超过 15ms " + JSON.stringify(summary));
    if (cdp) {
      await cdp.detach();
      test(raster.peakLayers > 0 && raster.peakLayers < 128 && raster.maxLayer <= 4096 &&
        raster.tiles > 0 && raster.maxTile > 0 && raster.maxTile <= 4096 && !raster.oom, "合成器 " + JSON.stringify(raster));
    }
    console.log("  M9 390×844 DPR3 " + JSON.stringify({ summary, drift, medianMs, p95, raster: cdp ? raster : undefined }));
    const ticks = await page.evaluate(async () => {
      const m = window.__learnSkillMap, start = m.stats().frames;
      await new Promise(resolve => setTimeout(resolve, 550));
      return m.stats().frames - start;
    });
    test(ticks >= 8 && ticks <= 19, "30Hz 氛围绘制次数 " + ticks);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => !window.__learnSkillMap.stats().ambient && !window.__learnSkillMap.stats().pending);
    const still = await mapStats(page);
    await page.waitForTimeout(260);
    test(!still.timer && (await mapStats(page)).frames === still.frames, "减动静置未休眠");
    // 手动把首卡拖到悬浮控件背后。抽查画布本身，避免 DOM 的柔底误计入像素。
    const first = await mapCard(page, "biol110/w1/1.1").boundingBox();
    await page.mouse.move(190, 550);
    await page.mouse.down();
    await page.mouse.move(190, 550 - first.y + 4, { steps: 4 });
    await page.mouse.up();
    const underlay = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      const m = window.__learnSkillMap, c = document.querySelector(".sm-canvas");
      const { dpr, safeTop } = m.stats(), r = m.getNodeRect("biol110/w1/1.1");
      const pixels = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let title = 0, detail = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] <= 130) continue;
        const x = (i / 4 % c.width) / dpr, y = Math.floor(i / 4 / c.width) / dpr;
        if (y < 55 && x > r.left && x < r.right && y > r.top && y < r.bottom) title++;
        if (y > safeTop) detail++;
      }
      return { title, detail, covered: r.top < 10 && r.bottom > 55 && !m.stats().selected };
    });
    test(underlay.covered && underlay.title > 100 && underlay.detail > 500, "手机首卡未贯穿顶部 " + JSON.stringify(underlay));
    const themes = await page.evaluate(async ids => {
      const bad = [];
      const m = window.__learnSkillMap;
      const c = document.querySelector(".sm-canvas").getContext("2d");
      for (const style of ["editorial", "brutalist"]) {
        document.documentElement.dataset.style = style;
        for (const id of ids) {
          window.__labSetPalette(id, null, null, { instant: true });
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const { colors, dpr, safeTop } = m.stats();
          // 检测顶部和旧遮挡带下缘的纸色。取中位数排除网点，星空允许渐变。
          const samples = [1, safeTop - 8].map(y => {
            const strip = c.getImageData(0, Math.round(y * dpr), 45, 1).data;
            return [0, 1, 2].map(k => strip.filter((_, i) => i % 4 === k).sort()[22]);
          });
          const blocked = [".site-brand", ".site-actions", ".cp-title", ".cp-dock"].every(selector => {
            const el = document.querySelector(selector), r = el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.left + 4, r.top + r.height / 2));
          });
          const bg = getComputedStyle(document.body).getPropertyValue("--bg").trim();
          const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
          const luma = hex => rgb(hex).reduce((a, v, i) => {
            const x = v / 255;
            return a + [.2126, .7152, .0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
          }, .05);
          const ratio = luma(colors.ink) / luma(colors.paper);
          if (colors.bg !== bg || colors.bold !== (style === "brutalist") || Math.max(ratio, 1 / ratio) < 4.5 ||
              !blocked || (!colors.astro && samples.some(pixel => rgb(bg).some((v, i) => Math.abs(v - pixel[i]) > 3))) ||
              (id === "astrolabe" &&
              (colors.accent !== "#E8C782" || JSON.stringify(colors).toLowerCase().includes("#79c2d0")))) bad.push(style + "/" + id);
        }
      }
      return bad;
    }, EYE_PALETTES.map(p => p.id));
    test(!themes.length, "双风格色盘、胶囊命中或对比度 " + themes);
    await page.evaluate(() => {
      const lesson = document.querySelector('[data-sec="3.1"]');
      localStorage.setItem("learn.lastSection", JSON.stringify({ courseId: "biol110", sec: "3.1", courseRelHref: lesson.getAttribute("data-href") }));
    });
    await page.reload();
    await page.tap('[data-am="atlas"]');
    await page.waitForSelector("#pane-ledger[hidden]", { state: "attached" });
    for (const mode of ["week", "tree"]) {
      await page.tap('[data-mode="' + mode + '"]');
      if (mode === "tree") {
        await settle();
        test(overviewFits(await readOverview(page)), "手机切树未直接全览");
        await page.tap('.sm-fit[data-action="focus"]');
        await settle();
      }
      const r = await mapCard(page, "biol110/w3/3.1").boundingBox();
      test(r.x >= 0 && r.x + r.width <= 390 && r.y >= 166 && r.y + r.height <= 768 && r.height >= 44, mode + " 续读卡未完整呈现");
    }
    for (const [width, height] of [[1440, 900], [834, 1112]]) {
      const wide = await browser.newPage({ viewport: { width, height }, hasTouch: width === 834 });
      try {
        await wide.goto(course);
        for (const mode of ["week", "tree"]) {
          await wide.click('[data-mode="' + mode + '"]');
          await mapReady(wide);
          if (mode === "tree") {
            await wide.click(".sm-fit");
            await mapReady(wide);
          }
          const r = await wide.evaluate(() => window.__learnSkillMap.world);
          test(r.width > 0 && r.x >= 0 && r.x + r.width <= width && r.y >= 56 && r.y + r.height <= height,
            width + " " + mode + " 全览越界 " + JSON.stringify(r));
        }
      } finally { await wide.close(); }
    }
    test(!errors.length, "页面或控制台报错 " + errors.join(" | "));
  } finally { await ctx.close(); }
}

// 在实际渲染层检查旧接缝。除几何外，还要防止顶栏边框或通栏底色盖住延伸的星野。
async function verifyM7(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  page.setDefaultTimeout(12000);
  const test = (ok, msg) => check(engine, ok, "M7 " + msg);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  const go = path => page.goto(baseUrl + path);
  const esc = () => page.keyboard.press("Escape");
  const shown = sel => page.isVisible(sel);
  try {
    await go("/index.html");
    test(!await shown("#home-review-bar") && !await shown(".hf-review") && await shown('.site-bar [data-open-review][data-href="review.html"]'), "空账本入口异常");
    await page.evaluate(() => window.LearnStore.upsertLedger({
      key: "biol110/exam-final::bio-fn-sp-2", kind: "triage", state: "pit",
    }));
    test(await shown('#home-review-bar [data-href="review.html"]'), "有错题后未出现提醒");
    await go("/settings.html");
    await page.click('[data-sm="night"]');
    await page.waitForSelector("body.xa-night");
    await page.click('[data-bind-night="astrolabe"]');
    await page.waitForSelector('body.xa-night[data-palette="astrolabe"]');
    await page.evaluate(() => window.__labSetMotion("snappy"));
    await go("/courses/biol110/index.html");
    await page.waitForFunction(() => window.__learnSkillMap?.stats().ambient);
    test(await page.evaluate(() => {
      const full = [".sm-map", ".sm-stage", ".sm-canvas"].every(sel => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return r.top <= 0 && r.bottom >= innerHeight && r.left <= 0 && r.right >= innerWidth;
      });
      const clear = [".site-bar", ".cp-head"].every(sel => {
        const s = getComputedStyle(document.querySelector(sel));
        return s.backgroundColor === "rgba(0, 0, 0, 0)" && s.backgroundImage === "none" &&
          s.borderBottomWidth === "0px" && s.boxShadow === "none";
      });
      return full && clear && document.querySelectorAll(".cp-head > :is(.cp-title,.cp-dock)").length === 2;
    }), "星野未贯穿全屏，或顶部两簇 HUD 有横缝");
    const png = (await page.screenshot()).toString("base64");
    const seams = await page.evaluate(async png => {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const c = canvas.getContext("2d");
      c.drawImage(image, 0, 0);
      return [55, 194].map(y => {
        const w = canvas.width, data = c.getImageData(0, y - 2, w, 5).data;
        let max = 0;
        for (let row = 0; row < 4; row++) {
          let changed = 0;
          for (let i = row * w * 4; i < (row + 1) * w * 4; i += 4) {
            if ([0, 1, 2].some(k => Math.abs(data[i+k] - data[i+k+w*4]) > 4)) changed++;
          }
          max = Math.max(max, changed / w);
        }
        return max;
      });
    }, png);
    test(seams.every(v => v < .6), "55 / 194px 横线像素占比 " + seams);
    for (const [trigger, panel, other] of [["#cp-filter-btn", "#cp-filter", "#cp-tools"], ["#cp-more", "#cp-tools", "#cp-filter"]]) {
      await page.click(trigger);
      await page.waitForSelector(other, { state: "hidden" });
      test(await shown(panel + ":focus") && !await shown(other), trigger + " 未互斥打开");
      await esc();
      await page.waitForSelector(panel, { state: "hidden" });
      test(await shown(trigger + ":focus") && !await shown(panel), trigger + " Esc 未还焦");
      await page.click(trigger);
    }
    await page.keyboard.press("/");
    await page.waitForSelector(".sm-search input:focus");
    await page.waitForSelector(".cp-panel:not([hidden])", { state: "detached" });
    test(!await shown("#cp-tools") && !await shown("#cp-filter"), "搜索未收起 HUD 菜单");
    await esc();
    test(await shown("#cp-filter-btn:focus"), "搜索关闭后未还焦");

    const savedCamera = await page.evaluate(() => window.__learnSkillMap.camera);
    const switchView = async mode => {
      const catalog = mode === "compact";
      test(await page.evaluate(mode => {
        document.querySelector('[data-am="' + mode + '"]').click();
        return ["#pane-atlas", "#pane-ledger"].every(sel => {
          const pane = document.querySelector(sel);
          const incoming = (sel === "#pane-atlas") === (mode === "atlas");
          return !pane.hidden && pane.inert !== incoming && pane.getAnimations().some(a => {
            const frames = a.effect.getKeyframes();
            return a.effect.getTiming().duration === 220 && Number(frames[0].opacity) === +!incoming &&
              Number(frames.at(-1).opacity) === +incoming;
          });
        });
      }, mode), mode + " 未同步交叉淡入淡出");
      await page.waitForSelector(catalog ? "#pane-atlas[hidden]" : "#pane-ledger[hidden]", { state: "attached" });
    };
    const flight = await page.evaluate(async () => {
      const m = window.__learnSkillMap, id = m.nodes[0].id, start = m.getNodeRect(id);
      const canvas = document.querySelector(".sm-canvas");
      let resized = false;
      const observer = new MutationObserver(() => { resized = true; });
      observer.observe(canvas, { attributeFilter: ["width", "height"] });
      document.querySelector('.sm-mode[data-mode="tree"]').click();
      const running = m.stats().flight;
      const samples = [];
      while (m.stats().flight) {
        const frame = await new Promise(requestAnimationFrame);
        samples.push({ ...m.getNodeRect(id), frame, t: m.stats().progress });
      }
      const end = m.getNodeRect(id), glows = m.stats().glows;
      document.querySelector('.sm-mode[data-mode="week"]').click();
      const reverse = m.stats().flight;
      while (m.stats().flight) await new Promise(requestAnimationFrame);
      observer.disconnect();
      const middle = samples.filter(s => s.t > 0 && s.t < 1);
      // 从两帧的归一化进度反推时长，慢机掉帧不增加动画预算。
      const duration = middle.length > 1 && middle.at(-1).t > middle[0].t
        ? (middle.at(-1).frame - middle[0].frame) / (middle.at(-1).t - middle[0].t) : null;
      return { running, reverse, resized, glows, duration, samples: samples.length, final: m.mode, weekGlows: m.stats().glows,
        moved: Math.abs(end.x - start.x) > 1 && (!middle.length || middle.some(s => s.x !== start.x && s.x !== end.x)) };
    });
    test(flight.running && flight.reverse && flight.moved && !flight.resized && flight.glows > 0 && flight.glows < 29 &&
      (flight.duration === null || Math.abs(flight.duration - 260) < 2) && !flight.weekGlows && flight.final === "week", "M11 布局飞行、阶段色晕或缓冲异常 " + JSON.stringify(flight));
    await switchView("compact");
    const paused = await mapStats(page);
    test(paused.paused && !paused.pending && !paused.timer, "目录转场完成后未暂停画布");
    const y = await page.evaluate(() => { const l = document.getElementById("pane-ledger"); l.scrollTop = 760; return l.scrollTop; });
    await page.waitForTimeout(200);
    test((await mapStats(page)).frames === paused.frames, "隐藏画布未停止");
    await switchView("atlas");
    await mapReady(page);
    test(await page.evaluate(camera => Object.entries(camera).every(([key, value]) =>
      Math.abs(window.__learnSkillMap.camera[key] - value) < .01), savedCamera), "目录往返丢失相机");
    await switchView("compact");
    test(y > 0 && await page.evaluate(y => Math.abs(document.getElementById("pane-ledger").scrollTop - y) <= 1, y), "目录阅读位置丢失");
    console.log("  M7 课程星图横缝像素占比 " + seams.join(" / ") + "，HUD 与 220ms 转场及目录定位已检查");

    const lesson = "/courses/biol110/w3/3.1/index.html";
    await go(lesson);
    const chip = lessonCard(page);
    const settled = () => lessonReady(page);
    const sky = async () => (await lessonMap(page)).parallax;
    await settled();
    await page.evaluate(() => document.fonts.ready);
    await chip.hover();
    const before = await chip.boundingBox(), stars = await sky();
    const box = await chip.boundingBox();
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 32, box.y + box.height / 2 + 18, { steps: 5 });
    await page.mouse.up();
    const moved = await chip.boundingBox(), pan = await sky();
    test(Math.abs(moved.x - before.x - 32) < 2 && Math.abs(moved.y - before.y - 18) < 2 &&
      Math.abs(pan.x - stars.x - .22 * 32) < .5 && Math.abs(pan.y - stars.y - .22 * 18) < .5 && !await shown(".read-sheet"),
      "节内拖动位移、星野视差或防误点异常");
    await page.click('[data-lsm="in"]');
    await settled();
    test(Math.abs((await chip.boundingBox()).width / before.width - 1.3) < .01, "节内放大比例错误");
    await page.keyboard.press("0");
    await settled();
    const centered = async () => {
      const r = await chip.boundingBox();
      return ["x", "y", "width", "height"].every(k => Math.abs(r[k] - before[k]) < 1);
    };
    test(await centered(), "0 未回中");
    await page.keyboard.press("-");
    await settled();
    test((await chip.boundingBox()).width < before.width, "键盘缩小无效");
    await page.click('[data-lsm="fit"]');
    await settled();
    test(await centered(), "按钮未回中");
    await chip.click();
    await page.waitForSelector('#mv-scroll[data-read-mode="node"] .read-sheet');
    await page.click('[data-read-to="scroll"]');
    await page.waitForSelector(".reading-sky.is-breathing");
    const progress = await page.evaluate(async () => {
      const labels = ["rail-pct-num", "mob-pct-num", "rail-rem"].map(id => document.getElementById(id));
      const texts = labels.map(el => el.firstChild);
      const sky = document.querySelector(".reading-sky");
      const result = { changes: 0, replacements: 0, writes: 0, resumed: 0, starts: 0, positions: [] };
      const textObserver = new MutationObserver(records => {
        for (const r of records) {
          if (r.type === "childList") result.replacements++;
          else result.changes++;
        }
      });
      labels.forEach(el => textObserver.observe(el, { subtree: true, childList: true, characterData: true }));
      // 用实际事件划分观察窗口。结束到下一帧可能超过 180ms，期间的星烁属于静止期。
      let active = null, endedAt, target;
      result.hops = [];
      const countSky = records => {
        if (active) {
          active.writes += records.length;
          result.writes += records.length;
        } else if (result.hops.length) {
          const hop = result.hops.at(-1);
          for (const r of records) {
            if (r.attributeName !== "style" || !r.target.matches(".sm-twinkle")) continue;
            hop.idleWrites++;
            hop.resumedAtMs ??= Math.round(performance.now() - endedAt);
          }
        }
      };
      const skyObserver = new MutationObserver(countSky);
      skyObserver.observe(sky, { attributes: true, subtree: true, childList: true, characterData: true });
      const start = () => {
        // 同一任务内的变更可能还在微任务队列。先计入原窗口，再切换状态。
        countSky(skyObserver.takeRecords());
        result.starts++;
        active = { stage: target, start: performance.now(), writes: 0, idleWrites: 0 };
        result.hops.push(active);
      };
      const end = () => {
        if (!active) return;
        countSky(skyObserver.takeRecords());
        endedAt = performance.now();
        active.durationMs = Math.round(endedAt - active.start);
        active.y = scrollY;
        active = null;
      };
      window.addEventListener("learn:scroll-start", start, true);
      const frame = () => new Promise(requestAnimationFrame);
      for (target of [4, 1, 3, 2, 4, 1]) {
        const done = new Promise(resolve => window.addEventListener("learn:scroll-end", () => {
          end();
          resolve();
        }, { once: true }));
        document.querySelector(innerWidth > 1180 ? "#stage-list-desk" : "#stage-list-mob")
          .querySelector('[data-stage-target="st-node-' + target + '"]').click();
        if (result.starts !== result.positions.length + 1) break;
        await done;
        await frame();
        result.positions.push(scrollY);
      }
      window.removeEventListener("learn:scroll-start", start, true);
      textObserver.disconnect();
      result.same = labels.every((el, i) => el.firstChild === texts[i] && texts[i] instanceof Text);
      await new Promise(resolve => setTimeout(resolve, 480));
      countSky(skyObserver.takeRecords());
      skyObserver.disconnect();
      result.resumed = result.hops.at(-1)?.idleWrites ?? 0;
      return result;
    });
    console.log("  M7 BIOL §3.1 " + JSON.stringify(progress));
    test(progress.same && progress.changes > 0 && progress.replacements === 0 && progress.writes === 0 &&
      progress.resumed > 0 && progress.starts === 6 && progress.hops.every(h => h.durationMs > 0 && h.writes === 0) &&
      new Set(progress.positions.map(y => Math.round(y))).size === 4,
      "顺读进度文字复用、跳转位置或星空停写与恢复异常");
    await page.click("#btn-lesson-hub");
    await page.click('[data-mv-view="print"]');
    await page.emulateMedia({ media: "print" });
    test(await shown("#mv-print .a4-sheet") && !await shown(".lsm-canvas") && !await shown(".lsm-controls"), "A4 混入节内星图");
    await page.emulateMedia({ media: "screen" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => localStorage.removeItem("learn-read-mode"));
    await go(lesson);
    await page.waitForSelector('#mv-scroll[data-read-mode="scroll"]');
    // 紧凑排版后旧的固定落点在横滑阶段栏上。滚动必须从正文发起。
    const yBody = await page.locator("#lesson-blocks").evaluate(el => {
      const y = (el.getBoundingClientRect().top + innerHeight) / 2;
      return el.contains(document.elementFromPoint(innerWidth / 2, y)) ? y : -1;
    });
    test(yBody > 0, "手机首屏没有可滚动正文");
    await page.mouse.move(195, yBody);
    await page.mouse.wheel(0, 360);
    await page.waitForFunction(() => scrollY > 100);
    test(!await shown(".lsm-canvas") && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "手机默认顺读被星图截获或横溢");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

// 真实跨文档点击，不能用直接 goto 复盘页或仅检查地址替代。
async function verifyReviewEntry(browser, engine) {
  for (const width of [390, 640, 641, 834, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: width === 834 ? 1112 : width === 1440 ? 900 : 844 } });
    const errors = [];
    page.on("crash", () => errors.push("crash"));
    page.on("pageerror", e => errors.push({ type: "pageerror", name: e.name, message: e.message, stack: e.stack, url: page.url() }));
    page.on("console", m => {
      if (m.type() === "error") errors.push({ type: "console.error", message: m.text(), location: m.location() });
    });
    try {
      await page.goto(baseUrl + "/index.html");
      await page.evaluate(() => document.fonts.ready);
      await Promise.all([
        page.waitForURL("**/review.html", { waitUntil: "load" }),
        page.click(".site-bar [data-open-review]"),
      ]);
      if (width < 1024) await page.click(".filter-trigger");
      await page.waitForSelector("#rv-course-seg");
      await page.click('#rv-course-seg [data-rv-course="biol110"]');
      check(engine, await page.isVisible('#rv-course-seg [data-rv-course="biol110"].is-on'),
        width + "px 复盘页课程切换不可用");
    } finally {
      check(engine, !errors.length, width + "px 首页进入复盘 " + JSON.stringify(errors));
      await page.close();
    }
  }
}

// 先让吸顶横轨归位，再在上游折展期间点击第二阶段。
async function verifyMovingStage(browser, engine) {
  for (const [width, height] of [[1440, 900], [834, 1112], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "no-preference" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const test = (ok, msg) => check(engine, ok, width + "px §3.1 " + msg);
    try {
      await page.addInitScript(() => localStorage.setItem("learn-palette", "astrolabe"));
      await page.goto(baseUrl + "/courses/biol110/w3/3.1/index.html");
      if (await page.isVisible(".lsm-canvas")) await page.click('[data-read-to="scroll"]');
      await page.waitForSelector('body.xa-night[data-palette="astrolabe"] #mv-scroll[data-read-mode="scroll"]');
      await page.evaluate(async () => {
        await document.fonts.ready;
        const scroll = window.__labScrollTo;
        window.__labScrollTo = (target, opts) => {
          const ms = scroll(target, opts);
          if (typeof target === "function" && window.stageProbe) window.stageProbe.ms = ms;
          return ms;
        };
        for (const el of document.querySelectorAll("#lesson-blocks [data-on-fold-btn]")) {
          if (el.offsetWidth && el.getAttribute("aria-expanded") !== "true") el.click();
        }
      });
      const settle = () => page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        await Promise.all(document.querySelector("#lesson-blocks").getAnimations({ subtree: true })
          .filter(a => a.timeline === document.timeline && Number.isFinite(a.effect.getTiming().iterations))
          .map(a => a.finished.catch(() => {})));
      });
      await settle();
      for (const action of ["收起", "展开", "静置", "打断"]) {
        const toggling = action === "收起" || action === "展开";
        await page.evaluate(async () => {
          const f = document.querySelector("#lesson-blocks [data-on-fold-btn]");
          window.scrollTo(0, scrollY + f.getBoundingClientRect().top - 310);
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        // 切回第一阶段会另起 340ms 横向动画。390px 下旧坐标可在折展
        // 的 100ms 内滑到第一阶段，导致第二阶段根本收不到 click。
        await page.waitForFunction(() => {
          const list = document.querySelector(innerWidth > 1180 ? "#stage-list-desk" : "#stage-list-mob");
          return !list._hScrollRaf && list.querySelector('[aria-current="location"]')?.dataset.stageTarget === "st-node-1";
        }, null, { timeout: 8000 });
        const stage = page.locator('[data-stage-target="st-node-2"]:visible');
        await stage.evaluate((a, toggling) => {
          const f = document.querySelector("#lesson-blocks [data-on-fold-btn]");
          const probe = window.stageProbe = {};
          if (toggling) f.addEventListener("click", () => { probe.fold = performance.now(); }, { once: true });
          a.addEventListener("click", () => {
            if (toggling) {
              probe.delay = performance.now() - probe.fold;
              probe.expanded = f.getAttribute("aria-expanded");
            }
            const target = document.querySelector('[data-stage-anchor="st-node-2"]');
            probe.initial = target.getBoundingClientRect().top + scrollY;
            window.addEventListener("learn:scroll-start", () => {
              probe.started = true;
              window.addEventListener("learn:scroll-end", () => {
                probe.end = a.getAttribute("aria-current");
                probe.finished = true;
              }, { once: true });
            }, { once: true });
          }, { once: true });
        }, toggling);
        if (toggling) {
          await page.locator("#lesson-blocks [data-on-fold-btn]").first().click();
          await page.waitForTimeout(100);
        }
        await stage.click();
        const start = await page.evaluate(() => window.stageProbe);
        test(start.ms >= 550 && start.ms <= 820, "自动滚动时长异常 " + start.ms);
        if (!start.started) throw new Error(width + "px " + action + " 航图未开始滚动 " + JSON.stringify(start));
        if (action === "打断") {
          await page.mouse.move(width / 2, height / 2);
          await page.mouse.wheel(0, -100);
          await page.waitForTimeout(160);
        }
        await page.waitForFunction(() => window.stageProbe.finished, null, { timeout: 8000 });
        await settle();
        const result = await page.evaluate(() => {
          const el = document.querySelector('[data-stage-anchor="st-node-2"]');
          const top = el.getBoundingClientRect().top;
          return { ...window.stageProbe, top, bar: document.querySelector(innerWidth > 1180 ? ".site-bar" : ".mob-stage-bar").getBoundingClientRect().bottom,
            delta: top + scrollY - window.stageProbe.initial, gap: top - parseFloat(getComputedStyle(el).scrollMarginTop),
            current: document.querySelector(innerWidth > 1180 ? "#stage-list-desk" : "#stage-list-mob")
              .querySelector('[aria-current="location"]')?.dataset.stageTarget };
        });
        if (toggling) test(result.delay > 0 && result.expanded === String(action === "展开"), action + " 未实际切换折展");
        if (action === "打断") {
          await page.waitForTimeout(550);
          const after = await page.evaluate(() => document.querySelector('[data-stage-anchor="st-node-2"]').getBoundingClientRect().top);
          test(result.gap > 50 && Math.abs(after - result.top) <= 1, "滚轮打断后回拉 " + JSON.stringify({ result, after }));
        } else {
          test(Math.abs(result.gap) <= 1 && result.top >= result.bar && result.end === "location" && result.current === "st-node-2",
            action + " 定位或高亮错误 " + JSON.stringify(result));
        }
        console.log("  §3.1 " + width + " " + action + " " + JSON.stringify(result));
      }
    } finally {
      test(!errors.length, errors.join(" | "));
      await page.close();
    }
  }
}

// 与 M9 的整屏采样错峰。每个宽度只加载一次，复用同一份学案切换昼夜。
async function verifyM10(browser, engine) {
  const address = baseUrl + "/courses/biol110/w5/5.1/index.html";
  for (const [width, height] of [[1440, 900], [834, 1112], [390, 844]]) {
    const phone = width === 390;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: phone ? 3 : 1,
      hasTouch: phone, isMobile: phone, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
    const test = (ok, msg) => check(engine, ok, "M10 " + width + " " + msg);
    const click = loc => phone ? loc.tap() : loc.click();
    try {
      await page.goto(address);
      const hubBtn = page.locator("#btn-lesson-hub");
      if (phone) {
        test(await page.isVisible('#mv-scroll[data-read-mode="scroll"] .read-sheet'), "手机未默认顺读");
        await click(hubBtn);
        test(await page.evaluate(() => !document.querySelector("#btn-open-all-notes") &&
          ["#btn-cloze", '[data-mv-view="deck"]', '[data-mv-view="print"]']
          .every(sel => document.querySelector(sel).offsetWidth)), "手机工具舱缺项或残留展开全部补充");
        await page.keyboard.press("Escape");
        test(await hubBtn.evaluate(el => el === document.activeElement && el.getAttribute("aria-expanded") === "false"),
          "工具舱 Esc 未关闭或未回焦");
        await click(hubBtn);
        await page.touchscreen.tap(22, 145);
        test(!await page.isVisible("#btn-cloze"), "点外部未收起工具舱");
      } else await page.click('[data-read-to="scroll"]');
      for (const palette of ["paper", "astrolabe"]) {
        await page.evaluate(async id => {
          window.__labSetPalette(id, null, null, { instant: true });
          window.scrollTo(0, 0);
          await document.fonts.ready;
          await new Promise(requestAnimationFrame);
        }, palette);
        test(await page.evaluate(phone => {
          const dock = document.querySelector(".lesson-dock");
          const buttons = [...dock.querySelectorAll("button")].filter(b => b.offsetWidth);
          const rects = buttons.map(b => b.getBoundingClientRect());
          const safe = rects.every((a, i) => a.left >= 0 && a.right <= innerWidth &&
            buttons[i].scrollWidth <= buttons[i].clientWidth + 1 && rects.slice(i + 1).every(b =>
              Math.min(a.right, b.right) <= Math.max(a.left, b.left) + 1 ||
              Math.min(a.bottom, b.bottom) <= Math.max(a.top, b.top) + 1));
          return safe && document.documentElement.scrollWidth <= innerWidth &&
            document.querySelector("#lesson-blocks").getBoundingClientRect().top < innerHeight - 60 &&
            (innerWidth < 1024 ? rects.length === 2 && rects.every(r => Math.abs(r.top - rects[0].top) < 6) &&
              (!phone || parseFloat(getComputedStyle(document.body).fontSize) === 15) && document.querySelector("#btn-lesson-hub").offsetWidth > 0 :
              !dock.offsetHeight && document.querySelector("#sec-topbar-slot #sec-view-switch").offsetWidth > 0 &&
              document.querySelector("#btn-lesson-hub").offsetWidth > 0);
        }, phone), palette + " 学案首屏、排版或工具舱裁切");
        const words = await page.locator(".bo-ven").evaluateAll(es => es.filter(el =>
          /^(topoisomerase|proofreading)$/i.test(el.textContent.trim())).map(el =>
          el.offsetHeight / parseFloat(getComputedStyle(el).lineHeight)));
        test(words.length === 2 && words.every(n => n > 0 && n < 1.1), palette + " 词条断词 " + words);
        const gloss = page.locator('[data-gl-key$="okazaki_gloss"]').first();
        const word = page.locator(".bo-vcard").filter({ hasText: "proofreading" }).first();
        for (const target of [word, gloss]) {
          await target.evaluate(el => window.scrollBy(0, el.getBoundingClientRect().top - innerHeight * .43));
          const y = await page.evaluate(() => scrollY);
          await click(target);
          const popup = page.locator(".term-popup[open]");
          await popup.waitFor();
          const anchor = await target.boundingBox();
          test(await popup.evaluate((el, { phone, anchor }) => {
            const r = el.getBoundingClientRect(), box = el.querySelector(".term-content");
            return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5 &&
              box.scrollWidth <= box.clientWidth + 1 && /proofreading|冈崎片段/i.test(el.textContent) &&
              (phone ? el.matches(":modal") && Math.abs(r.bottom - innerHeight) < 1 && r.height <= innerHeight * .46 + 1 :
                !el.matches(":modal") && Math.min(Math.abs(r.top - anchor.y - anchor.height), Math.abs(r.bottom - anchor.y)) <= 13);
          }, { phone, anchor }), palette + " 释义位置、内容或模态异常");
          await click(popup.locator(".term-close"));
          await popup.waitFor({ state: "detached" });
          test(await page.evaluate(y => Math.abs(scrollY - y) < 1, y), palette + " 关闭释义跳滚");
        }
        await page.locator("[data-bv-zoom]").first().click();
        const primase = page.locator(".bv-modal-target .sci-mask-body").filter({ hasText: "Primase" }).first();
        const contrast = await primase.evaluate(el => {
          const ctx = document.createElement("canvas").getContext("2d");
          function luma(sel) {
            ctx.fillStyle = getComputedStyle(el.querySelector(sel)).fill;
            ctx.fillRect(0, 0, 1, 1);
            const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(x => x / 255)
              .map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
            return .2126 * r + .7152 * g + .0722 * b + .05;
          }
          const a = luma("rect"), b = luma("text");
          return a === .05 ? 0 : Math.max(a / b, b / a);
        });
        test(contrast >= 4.5, palette + " Primase 纯黑底或对比度不足 " + contrast);
        await page.click("[data-bvm-close]");
        await page.waitForSelector(".bv-modal[open]", { state: "hidden" });
        // 程序化换阅读模式也应释放原生模态约束，不能只依靠外部点击。
        await click(gloss);
        await page.waitForSelector(".term-popup[open]");
        await page.evaluate(() => window.__labSetReadMode("starmap"));
        await lessonReady(page);
        test(!await page.locator(".term-popup").count() && await page.evaluate(checkLessonWires),
          palette + " 星图残留释义或连线异常");
        if (palette === "paper") await page.click('[data-read-to="scroll"]');
      }
      if (phone) {
        const pinch = await page.evaluate(async () => {
          const m = window.__learnLessonMap, c = document.querySelector(".lsm-canvas");
          const ctx = c.getContext("2d"), initial = m.scale, r = m.getNodeRect(0);
          const x = r.x + r.width / 2, y = r.y + r.height / 2;
          let resets = 0, drift = 0;
          const observer = new MutationObserver(records => { resets += records.length; });
          observer.observe(c, { attributeFilter: ["width", "height"] });
          const pair = (type, d) => [-1, 1].forEach((sign, i) => c.dispatchEvent(new PointerEvent("pointer" + type,
            { pointerType: "touch", pointerId: 12 + i, clientX: x + sign * d, clientY: y, bubbles: true })));
          pair("down", 40);
          let ok = m.stats().dpr === 3 && Math.max(c.width, c.height) <= 2560;
          for (const d of [56, 84, 62, 40]) {
            const before = m.stats().frames;
            pair("move", d);
            await new Promise(requestAnimationFrame);
            const b = m.getNodeRect(0);
            drift = Math.max(drift, Math.hypot(b.x + b.width / 2 - x, b.y + b.height / 2 - y));
            ok &&= m.stats().frames > before && !ctx.isContextLost?.() && Math.abs(m.scale - initial * d / 40) < .01;
          }
          pair("up", 40);
          observer.disconnect();
          return { ok, resets, drift, active: !m.stats().paused };
        });
        test(pinch.ok && pinch.active && !pinch.resets && pinch.drift < .01, "DPR3 捏合异常 " + JSON.stringify(pinch));
        await lessonCard(page).click();
        await page.waitForSelector('#mv-scroll[data-read-mode="node"] .read-sheet');
        await page.keyboard.press("Escape");
        await lessonReady(page);
        test(await page.evaluate(() => document.activeElement.matches(".lsm-canvas") &&
          window.__learnLessonMap.stats().selected === 0), "Esc 回焦错误");
        const href = await page.evaluate(() => window.__learnLessonMap.exits[0].href);
        await lessonCard(page, 0, true).click();
        await page.waitForURL(href);
      }
      console.log("  M10 §5.1 " + width + " 双主题工具栏、释义与 Primase" + (phone ? " / DPR3 星图" : ""));
    } finally {
      test(!errors.length, errors.join(" | "));
      await page.close();
    }
  }
}

async function verifyM11(browser, engine) {
  const test = (ok, msg) => check(engine, ok, "M11 " + msg);
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const go = id => page.goto(baseUrl + "/courses/" + id + "/index.html");
  const ids = EYE_PALETTES.map(p => p.id);
  async function slide(button, rail, fade = false) {
    const event = await page.evaluate(async ({ button, rail, fade }) => {
      const el = document.querySelector(button);
      const thumb = document.querySelector(rail + " .lab-slider-thumb");
      el.click();
      const flight = window.__learnSkillMap?.stats().flight;
      await new Promise(requestAnimationFrame);
      const morph = !fade || ["#lesson-starmap-stage", ".read-sheet"].every(sel =>
        document.querySelector(sel).getAnimations().some(a => {
          const frames = a.effect.getKeyframes();
          return a.effect.getTiming().duration === 220 && frames[0].opacity !== frames.at(-1).opacity &&
            frames[0].transform !== frames.at(-1).transform;
        }));
      return { morph, flight, running: thumb.getAnimations().some(a => a.transitionProperty === "transform") };
    }, { button, rail, fade });
    test(event.running && event.morph, button + " 滑块或阅读转场未启动 " + JSON.stringify(event));
    await page.waitForFunction(rail => !document.querySelector(rail + " .lab-slider-thumb").getAnimations().length, rail);
    test(await page.evaluate(rail => {
      const box = sel => document.querySelector(rail + " " + sel).getBoundingClientRect();
      const a = box(".is-on"), b = box(".lab-slider-thumb");
      return a.width > 0 && Math.abs(a.x - b.x) < 1 && Math.abs(a.width - b.width) < 1;
    }, rail), button + " 滑块未停在激活项");
    return event;
  }
  async function panel(trigger, selector) {
    const result = await page.evaluate(async ({ trigger, selector }) => {
      const p = document.querySelector(selector), button = document.querySelector(trigger);
      const sample = async open => {
        if (open) button.click();
        else window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        const motion = p.getAnimations().find(a => a.effect.getTiming().duration === 170);
        const frames = motion?.effect.getKeyframes();
        const ok = frames && !p.hidden && p.inert !== open && +frames[0].opacity === +!open &&
          +frames.at(-1).opacity === +open && frames[0].transform !== frames.at(-1).transform;
        await motion?.finished;
        await new Promise(requestAnimationFrame);
        return !!ok && p.hidden !== open;
      };
      return [await sample(true), await sample(false)];
    }, { trigger, selector });
    test(result.every(Boolean), selector + " 浮层双向动画 " + result);
  }
  try {
    await go("biol110");
    await mapReady(page);
    // Observe real draw calls, including the layer order and stripe geometry.
    const problems = await page.evaluate(async ids => {
      const m = window.__learnSkillMap, ctx = document.querySelector(".sm-canvas").getContext("2d");
      const failures = [];
      let bars, gradients, clouds, labels;
      for (const key of ["fillRect", "fill", "drawImage", "fillText"]) {
        const original = ctx[key];
        ctx[key] = function(...args) {
          if (key === "fillRect" && args[0] === 4 && args[2] === 3) bars.push(this.fillStyle);
          if (key === "fill" && this.fillStyle instanceof CanvasGradient) gradients++;
          if (key === "drawImage" && args[0].width === 96 && args[3] >= 400 && !bars.length) clouds++;
          if (key === "fillText" && /^§|^LAB /.test(args[0])) labels.push(this.fillStyle);
          return original.apply(this, args);
        };
      }
      const frame = () => new Promise(requestAnimationFrame);
      for (const id of ids) {
        for (const mode of ["week", "tree"]) {
          bars = []; labels = []; gradients = clouds = 0;
          window.__labSetPalette(id, null, null, { instant: true });
          document.querySelector('[data-mode="' + mode + '"]').click();
          document.querySelector(".sm-fit").click();
          await frame(); await frame();
          const { colors } = m.stats();
          const tones = colors.chapters.map(v => v.toLowerCase());
          const valid = bars.length >= m.nodes.length && new Set(bars).size === 5 && labels.length === bars.length &&
            bars.every((b, i) => {
              const chapter = tones.indexOf(b.toLowerCase());
              return chapter >= 0 && colors.labels[chapter].toLowerCase() === labels[i].toLowerCase();
            });
          if (!valid || (mode === "week" ? gradients < m.groups.length || clouds : clouds < 3))
            failures.push([id, mode, bars.length, new Set(bars).size, gradients, clouds]);
        }
      }
      for (const key of ["fillRect", "fill", "drawImage", "fillText"]) delete ctx[key];
      return failures;
    }, ids);
    test(!problems.length, "章节色条、节号、渐变或阶段星云 " + JSON.stringify(problems));
    await page.evaluate(() => window.__labSetPalette("astrolabe", null, null, { instant: true }));
    await page.click('[data-mode="week"]');
    await page.click(".sm-fit");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => window.__labSetMotion("snappy"));
    await page.waitForFunction(() => window.__learnSkillMap.stats().lights > 0);
    const sky = await page.evaluate(async () => {
      const m = window.__learnSkillMap, samples = [], start = performance.now();
      const ctx = document.querySelector(".sm-canvas").getContext("2d"), draw = ctx.drawImage;
      const motes = new Set(), flares = new Set(), fill = ctx.fill;
      ctx.fill = function(path) {
        if ([.54, .78].some(a => Math.abs(a - this.globalAlpha) < .001)) motes.add(this.getTransform().e);
        return fill.apply(this, arguments);
      };
      ctx.drawImage = function(...args) {
        if (args.length === 5 && args[3] === 20) flares.add(this.globalAlpha);
        return draw.apply(this, args);
      };
      let previous = m.stats();
      const phases = new Set();
      while (performance.now() - start < 1000) {
        await new Promise(requestAnimationFrame);
        const s = m.stats();
        if (previous.frames === s.frames) continue;
        phases.add(s.phase);
        samples.push(s.skyMs);
        previous = s;
      }
      delete ctx.drawImage;
      delete ctx.fill;
      return { groups: previous.constellations, lights: previous.lights, frames: phases.size,
        drifting: motes.size > phases.size, pulsing: flares.size > phases.size,
        median: samples.sort((a, b) => a - b)[samples.length >> 1], max: samples.at(-1) };
    });
    test(sky.drifting && sky.pulsing && sky.groups > 0 && sky.lights > 10 && sky.frames >= 17 && sky.frames <= 36 && sky.median <= (engine === "webkit" ? 1 : .5),
      "星穹 " + JSON.stringify(sky));
    const hidden = await page.evaluate(async () => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
      const m = window.__learnSkillMap, before = m.stats();
      await new Promise(resolve => setTimeout(resolve, 220));
      const after = m.stats();
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
      return before.frames === after.frames && !after.pending && !after.timer;
    });
    test(hidden, "页面隐藏后星穹仍在运行");
    await page.click('.sm-zoom[aria-label="放大"]');
    await mapReady(page);
    // M22: 无选中节点时切换周次/知识树仍飞入全览安全区；选中节点时改为原位锚定并保留倍率与预览卡。
    for (const mode of ["tree", "week"]) {
      const event = await slide('[data-mode="' + mode + '"]', "#cp-view-switch");
      await mapReady(page);
      const view = await readOverview(page);
      test(event.flight && overviewFits(view), mode + " 无选中切换未飞入全览安全区 " + JSON.stringify(view));
    }
    await page.click('.sm-zoom[aria-label="放大"]');
    await mapReady(page);
    const id = "biol110/w3/3.1";
    await mapCard(page, id).click();
    const pinnedBefore = await page.evaluate(() => ({ scale: window.__learnSkillMap.scale }));
    for (const mode of ["tree", "week"]) {
      const event = await slide('[data-mode="' + mode + '"]', "#cp-view-switch");
      await mapReady(page);
      const pinnedAfter = await page.evaluate(() => ({
        scale: window.__learnSkillMap.scale,
        selected: window.__learnSkillMap.stats().selected,
        open: !!document.querySelector(".sm-preview.sm-visible"),
      }));
      test(event.flight && pinnedAfter.selected === id && pinnedAfter.open &&
        Math.abs(pinnedAfter.scale - pinnedBefore.scale) < 1e-4, mode + " 选中切换未保持原倍率与预览 " + JSON.stringify(pinnedAfter));
    }
    await page.keyboard.press("Escape");
    await panel("#cp-filter-btn", "#cp-filter");
    await panel("#cp-more", "#cp-tools");
    await page.click("#cp-more");
    await panel('[aria-controls="cp-plugins"]', "#cp-plugins");

    const heights = [];
    for (const width of [390, 650, 720]) {
      await page.setViewportSize({ width, height: 844 });
      await page.click('[data-am="atlas"]');
      await mapReady(page);
      await page.keyboard.press("/");
      await page.fill(".sm-search input", "1.2");
      await page.press(".sm-search input", "Enter");
      await mapReady(page);
      const preview = page.locator(".sm-preview.sm-visible");
      const h = (await preview.boundingBox()).height;
      heights.push(h);
      test(h <= 844 * .24 && await preview.locator(".sm-open").isVisible() &&
        !await preview.locator(".sm-memo").isVisible(), width + " 轻预览异常 " + h);
      await page.click(".sm-details");
      await page.fill(".sm-memo", "草稿 " + width);
      await page.waitForFunction(() => !document.querySelector(".sm-preview").getAnimations().length);
      const expanded = (await preview.boundingBox()).height;
      test(expanded <= 844 * .52 + 1 && expanded > h && await page.isVisible(".sm-related [data-prereq]") &&
        await page.isVisible(".sm-save"), width + " 详情缺失或高度越界");
      for (const dy of [48, -48]) {
        const grip = await page.locator(".sm-grip").boundingBox();
        await page.mouse.move(grip.x + 12, grip.y + 6);
        await page.mouse.down();
        await page.mouse.move(grip.x + 12, grip.y + 6 + dy);
        await page.mouse.up();
        await page.waitForFunction(() => !document.querySelector(".sm-preview").getAnimations().length);
        test(await page.isVisible(".sm-memo") === (dy < 0), width + " 滑动展开/收起失败");
      }
      await page.click(".sm-fold");
      await page.click(".sm-ear");
      test(await page.inputValue(".sm-memo") === "草稿 " + width, width + " 草稿丢失");
      await page.keyboard.press("Escape");
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await go("biol110/w5/5.1");
    await panel("#btn-lesson-hub", "#lesson-hub-panel");
    await slide('[data-read-to="starmap"]', ".read-guide", true);
    await slide('[data-read-to="scroll"]', ".read-guide", true);
    test(await page.locator("#lesson-blocks").count() === 1 && await page.evaluate(() =>
      [...document.querySelectorAll(".lesson-dock-l button")].filter(b => b.offsetWidth)
        .map(b => b.dataset.readTo).join() === "starmap,scroll" &&
      document.querySelector("#btn-lesson-hub").offsetWidth > 0),
      "移动模式切换未收齐或正文重复");
    await page.click("#btn-lesson-hub");
    await page.click('[data-mv-view="deck"]');
    await page.waitForSelector("#mv-deck.is-on");
    await page.click("#btn-lesson-hub");
    await page.click('[data-mv-view="print"]');
    await page.waitForSelector("#mv-print.is-on");
    await page.click('[data-mv-view="scroll"]');
    await page.waitForSelector("#mv-scroll.is-on");
    await page.waitForSelector("#btn-lesson-hub");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => localStorage.removeItem("learn-read-mode"));
    const terminals = ["biol110", "math105", "cs201", "math206"].flatMap(course => {
      const { nodes, edges } = readGraph(course);
      return nodes.filter(n => !edges.some(e => e.from === n.id)).map(n => n.id);
    });
    test(terminals.length >= 17 && terminals.includes("biol110/w7/7.4") && terminals.includes("math206/w7/7.3"),
      "终点覆盖不足 " + terminals);
    const times = [];
    for (const id of terminals) {
      await go(id);
      await lessonReady(page);
      const sample = await page.evaluate(async () => {
        const m = window.__learnLessonMap, c = document.querySelector(".lsm-canvas"), ctx = c.getContext("2d");
        const fill = ctx.fillText, headers = [], samples = [];
        ctx.fillText = function(text, x, y, max) {
          if (y === 19 && max === 176) headers.push(text);
          return fill.apply(this, arguments);
        };
        const bounds = c.getBoundingClientRect();
        // 穿插相邻倍率，确保五个 50% 样本都来自独立重绘。
        for (const target of [.5, .51, .5, .49, .5, .51, .5, .49, .5]) {
          const before = m.stats().frames;
          c.dispatchEvent(new WheelEvent("wheel", { ctrlKey: true, deltaY: Math.log(m.scale / target) / .008,
            clientX: bounds.width / 2, clientY: bounds.y + bounds.height / 2, cancelable: true }));
          await new Promise(requestAnimationFrame);
          const { frames, duration } = m.stats();
          if (target === .5 && frames > before && Math.abs(m.scale - .5) < .001) samples.push(duration);
        }
        return { headers, count: samples.length, median: samples.sort((a, b) => a - b)[2] };
      });
      times.push(sample.median);
      // WebKit 的整数毫秒计时可能把略过 1 ms 的绘制记为 2 ms，只允许该边界值。
      const timely = engine === "webkit" ? sample.median <= 2 : sample.median < 2;
      test(sample.headers.includes("本节终点") && sample.headers.every(h => h.length <= 28) && sample.count === 5 && timely,
        id + " 终点顶标或 50% 绘制异常 " + JSON.stringify(sample).slice(0, 140));
    }
    console.log("  M11 " + JSON.stringify({ palettes: ids.length, sky, heights, terminals, medianMs50: times }));
    test(!errors.length, errors.join(" | "));
  } finally { await page.close(); }
}

async function verifyM12(browser, engine) {
  const test = (ok, msg) => check(engine, ok, "M12 " + msg);
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(10000);
  const go = id => page.goto(baseUrl + "/courses/" + id + "/index.html");
  try {
    await page.addInitScript(() => localStorage.setItem("learn-palette", "astrolabe"));
    await go("math206");
    await page.click('[data-am="compact"]');
    const nav = page.locator("#pane-ledger .vmap-jumps[data-scroll-fade][data-slide-clip]");
    await nav.waitFor();
    test(!await page.isVisible(".sm-actions") && !await page.isVisible("#cp-filter-btn"), "目录残留画布操作");
    for (const first of [true, false, true]) {
      await page.evaluate(first => {
        const ledger = document.getElementById("pane-ledger");
        ledger.scrollTop = first ? 0 : ledger.scrollHeight;
      }, first);
      await page.waitForFunction(first => {
        const el = document.querySelector(".vmap-jumps"), links = el.querySelectorAll(".cp-index");
        return links[first ? 0 : links.length - 1].matches("[aria-current]") &&
          el.classList.contains(first ? "has-r" : "has-l") && !el.classList.contains(first ? "has-l" : "has-r");
      }, first);
      test(await nav.evaluate((el, first) => {
        const rail = el.getBoundingClientRect(), active = el.querySelector("[aria-current]");
        const a = active.getBoundingClientRect(), b = el.querySelector(".lab-slider-thumb").getBoundingClientRect();
        return rail.left === 0 && rail.right === document.documentElement.clientWidth &&
          (!first || el.scrollLeft === 0 && /第\s*0\s*周/.test(active.innerText)) &&
          Math.min(a.left, b.left) >= 10 && Math.max(a.right, b.right) <= rail.right - 10 &&
          Math.abs(a.left - b.left) <= 1 && Math.abs(a.right - b.right) <= 1 && getComputedStyle(el).maskImage !== "none";
      }, first), "周次轨道或滑块裁切 first=" + first);
    }
    await page.click('[data-am="atlas"]');
    await mapReady(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => window.__labSetMotion("snappy"));
    await page.waitForFunction(() => window.__learnSkillMap.stats().ambient);
    const hud = await page.evaluate(async () => {
      const box = s => document.querySelector(s).getBoundingClientRect();
      const dock = box(".cp-dock"), actions = box(".sm-actions"), mini = box(".sm-mini"), trigger = box("#cp-filter-btn");
      const top = [...document.querySelectorAll(".cp-dock button")].filter(b => {
        const r = b.getBoundingClientRect();
        return r.width && r.top >= dock.top && r.bottom <= dock.bottom;
      }).map(b => b.innerText.trim());
      const p = document.querySelector("#cp-filter");
      const toggle = async () => {
        document.querySelector("#cp-filter-btn").click();
        const a = p.getAnimations().find(a => a.effect.getTiming().duration === 170);
        await a?.finished;
        await new Promise(requestAnimationFrame);
        return !!a;
      };
      const open = await toggle(), rect = box("#cp-filter");
      const origin = parseFloat(getComputedStyle(p).transformOrigin.split(" ")[1]);
      const close = await toggle();
      return { top, lower: trigger.top > innerHeight / 2 && !!document.querySelector(".sm-actions #cp-filter-btn") && actions.right < mini.left,
        up: open && close && p.hidden && rect.bottom < trigger.top && rect.top >= dock.bottom && Math.abs(origin - rect.height) < 1 };
    });
    test(hud.top.join() === "周次,知识树,目录,更多" && hud.lower && hud.up, "手机控件分槽或筛选 " + JSON.stringify(hud));
    await page.keyboard.press("/");
    await page.fill(".sm-search input", "0.0");
    await page.press(".sm-search input", "Enter");
    await page.waitForSelector(".sm-preview.sm-visible");
    for (const details of [false, true]) {
      if (details) await page.click(".sm-details");
      await page.waitForFunction(() => !document.querySelector(".sm-preview").getAnimations().length);
      test(await page.evaluate(() => {
        const peek = document.querySelector(".sm-preview").getBoundingClientRect();
        return ["#cp-filter-btn", ".sm-actions", ".sm-mini"].every(sel =>
          peek.bottom < document.querySelector(sel).getBoundingClientRect().top);
      }), "预览压住画布控件 details=" + details);
    }

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const id of ["biol110", "math105", "cs201", "math206"]) {
      await go(id);
      await page.click('[data-am="atlas"]');
      await mapReady(page);
      const result = await page.evaluate(async () => {
        await document.fonts.ready;
        const ctx = document.querySelector(".sm-canvas").getContext("2d"), m = window.__learnSkillMap;
        const issues = [], fill = ctx.fillText, draw = ctx.drawImage;
        let rows, clouds;
        ctx.fillText = function(value, x, y, max) {
          if (y === 16) {
            if (/^(§|LAB )/.test(value)) rows.push([]);
            const badge = /^(W|Ch)\d/.test(value) ? 5 : 0;
            rows.at(-1)?.push([x - badge, x + Math.min(max ?? Infinity, this.measureText(value).width) + badge]);
          }
          return fill.apply(this, arguments);
        };
        ctx.drawImage = function(sprite, x, y, w, h) {
          if (sprite.width === 96 && w >= 400) clouds.push({ x, w });
          return draw.apply(this, arguments);
        };
        for (const mode of ["week", "tree"]) {
          rows = []; clouds = [];
          document.querySelector('[data-mode="' + mode + '"]').click();
          document.querySelector(".sm-fit").click();
          await new Promise(requestAnimationFrame);
          if (rows.length !== m.nodes.length || rows.some(r => r[0][0] !== 13 || r.length < (mode === "tree" ? 3 : 2) ||
              r[1][0] - r[0][1] < 18 || Math.abs(r.at(-1)[1] - 216) > .1 ||
              r.slice(2).some(([x], i) => Math.abs(x - r[i + 1][1] - 7) > .1))) issues.push([mode, rows.length, rows[0]]);
          if (mode === "tree" ? clouds.length !== 3 || clouds.some(({ x, w }, i) =>
              Math.abs(w - clouds[0].w) > 1 || Math.abs(x - clouds[0].x - i * w / 2) > 1) : clouds.length)
            issues.push([mode, clouds]);
        }
        delete ctx.fillText;
        delete ctx.drawImage;
        return issues;
      });
      test(!result.length, id + " 横向阶段星云或顶标 " + JSON.stringify(result));
    }

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => window.__labSetMotion("snappy"));
    await page.waitForFunction(() => window.__learnSkillMap.stats().ambient);
    const sky = await page.evaluate(async () => {
      const canvas = document.querySelector(".sm-canvas"), ctx = canvas.getContext("2d"), m = window.__learnSkillMap;
      const raf = () => new Promise(requestAnimationFrame);
      const pointer = (type, x) => canvas.dispatchEvent(new PointerEvent("pointer" + type,
        { pointerId: 7, pointerType: "touch", clientX: x, clientY: 360, bubbles: true }));
      canvas.dispatchEvent(new WheelEvent("wheel", { deltaY: 4000, ctrlKey: true, clientX: 640, clientY: 400, cancelable: true }));
      await raf();
      const { parallax, constellations } = m.stats(), images = [], times = [[], []];
      const draw = ctx.drawImage, stroke = ctx.stroke;
      let frame;
      ctx.drawImage = function(sprite, x, y, w, h) {
        if (w === canvas.width && x === 0) {
          frame = { lines: 0, stars: [], patches: 0 };
          images.push(frame);
        }
        if (arguments.length === 9 || w === 24 || w === 4) frame.patches++;
        if (w === 20 || w === 3) frame.stars.push([w, x, y]);
        return draw.apply(this, arguments);
      };
      ctx.stroke = function() {
        if (this.strokeStyle.toLowerCase() === "#e8c782" && Math.abs(this.globalAlpha - .24) < .001 &&
            Math.abs(this.lineWidth * this.getTransform().a - .95) < .01) frame.lines++;
        return stroke.apply(this, arguments);
      };
      // Sample consecutive idle / real pointer pan / idle frames through the same context.
      const wait = async () => { const f = m.stats().frames; while (m.stats().frames === f) await raf(); };
      await wait();
      pointer("down", 300);
      pointer("move", 310);
      await wait();
      pointer("up", 310);
      await wait();
      delete ctx.drawImage;
      delete ctx.stroke;
      const valid = images.length === 3 && images.every(f => f.lines >= 6 && !f.patches &&
        f.stars.filter(([w]) => w === 20).length === 2 * f.lines && f.stars.length >= 5 * f.lines);
      const continuous = images[0].stars.every(([r, x, y]) => images.slice(1).every(f =>
        f.stars.some(([s, u, v]) => s === r && Math.abs(u - x - 2.2) < .01 && Math.abs(v - y) < .01)));
      for (const moving of [0, 1]) {
        if (moving) pointer("down", 300);
        for (let i = 0; i < 32; i++) {
          if (moving) pointer("move", 310 + i);
          await wait();
          times[moving].push(m.stats().skyMs);
        }
        if (moving) pointer("up", 341);
      }
      return { valid, continuous, constellations, z: parallax.scale, ms: times.map(a => {
        a.sort((a, b) => a - b);
        return { median: a[16], p95: a[30], max: a.at(-1) };
      }) };
    });
    console.log("  M12 " + engine + " " + JSON.stringify(sky));
    test(sky.valid && sky.continuous && sky.constellations >= 6 && sky.z >= .48 && sky.z <= .58 &&
      sky.ms.every(t => engine === "webkit" ? t.p95 <= 1 : t.p95 < .8), "统一星野 " + JSON.stringify(sky));

    await go("biol110/w4/4.3");
    const titles = ["分清亲本型（人多）与重组型（人少）", "套公式算 RF 与图距（cM）", "三基因排序：先摆距离最远的一对在两端"];
    for (const sel of ["#lesson-blocks .steps", "#mv-print .a4-block ul"]) {
      test(await page.evaluate(({ sel, titles }) => [...document.querySelectorAll(sel)].some(list =>
        [...list.querySelectorAll("li > b")].map(b => b.textContent).join() === titles.join() &&
        list.querySelectorAll("strong").length === 6 && !/[*]{2}|[\x60]/.test(list.textContent)), { sel, titles }),
      "生物步骤标题、粗体或行内代码 " + sel);
    }
    await go("cs201/w6/6.3");
    test(await page.evaluate(() => [...document.querySelectorAll(".cl-opt code")].some(c => c.textContent === "2 * i + 1") &&
      ![...document.querySelectorAll(".cl-opt")].some(c => /[*]{2}|[\x60]/.test(c.textContent))), "代码批改选项泄漏 Markdown");
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await go("biol110/w3/3.1");
      if (await page.isVisible(".lsm-canvas")) await page.click('[data-read-to="scroll"]');
      const fold = await page.evaluate(async () => {
        await document.fonts.ready;
        const btn = document.querySelector("#lesson-blocks [data-on-fold-btn]"), raf = () => new Promise(requestAnimationFrame);
        scrollTo(0, btn.getBoundingClientRect().top + scrollY - 300);
        await new Promise(r => setTimeout(r, 500));
        const get = window.getComputedStyle, dt = [];
        let reads = 0;
        window.getComputedStyle = (el, ...args) => {
          if (el.matches("[data-stage-anchor]")) reads++;
          return get(el, ...args);
        };
        // Windows WebKit 软光栅化宽屏 SVG 的成本也在 rAF 中，先采样同一视口的静止帧。
        const idle = [];
        let last = await raf();
        for (let i = 0; i < 12; i++) {
          const now = await raf();
          idle.push(now - last);
          last = now;
        }
        idle.sort((a, b) => a - b);
        reads = 0;
        const start = last;
        btn.click();
        while (last - start < 450) {
          const now = await raf();
          dt.push(now - last);
          last = now;
        }
        window.getComputedStyle = get;
        dt.sort((a, b) => a - b);
        return { idle: idle[6], reads, frames: dt.length, median: dt[dt.length >> 1], p95: dt[Math.floor(dt.length * .95)],
          open: btn.getAttribute("aria-expanded") === "true" };
      });
      console.log("  M12 多问一句 " + width + " " + JSON.stringify(fold));
      const budget = width === 390 ? 35 : Math.max(35, fold.idle * 1.4);
      test(fold.open && !fold.reads && fold.frames >= 4 && fold.median < budget, "多问一句 " + JSON.stringify(fold));
    }
    test(!errors.length, errors.join(" | "));
  } finally { await page.close(); }
}

// 直接取浏览器混合后的颜色，计入浅染滑块和半透明徽章的叠色。
async function verifyM13(browser, engine) {
  const test = (ok, message) => check(engine, ok, "M13 " + message);
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(9000);
  try {
    for (const [width, height] of [[1280, 800], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto(baseUrl + "/courses/biol110/index.html");
      await page.evaluate(() => window.__labSetPalette("astrolabe", null, null, { instant: true }));
      await page.click('[data-am="atlas"]');
      await mapReady(page);
      test(await page.evaluate(() => {
        const m = window.__learnSkillMap, canvas = document.querySelector(".sm-canvas");
        const first = m.getNodeRect("biol110/w1/1.1"), { safeTop, dpr } = m.stats();
        const hud = document.querySelector(".cp-head").getBoundingClientRect().bottom;
        const clear = [".site-bar", ".cp-head"].every(sel => {
          const css = getComputedStyle(document.querySelector(sel));
          return css.borderBottomWidth === "0px" && css.boxShadow === "none" && css.backgroundImage === "none" &&
            css.backgroundColor === "rgba(0, 0, 0, 0)";
        });
        // 只读画布首行区域，不让 DOM 胶囊或首屏节点代替星野通过测试。
        const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, Math.round(48 * dpr)).data;
        let bright = 0;
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 60) bright++;
        return clear && bright > 0 && canvas.getBoundingClientRect().top === 0 && safeTop >= hud + 47 &&
          first.top >= safeTop && first.bottom < innerHeight && first.left >= 0 && first.right <= innerWidth;
      }), width + " 首屏星野、悬浮胶囊或首卡构图");
      await page.click('[data-am="compact"]');
      await page.waitForSelector(".cp-index.is-on");
      const issues = await page.evaluate(async ids => {
        const ctx = document.createElement("canvas").getContext("2d");
        const luminance = (...layers) => {
          ctx.clearRect(0, 0, 1, 1);
          for (const color of layers) {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, 1, 1);
          }
          return ctx.getImageData(0, 0, 1, 1).data.slice(0, 3).reduce((sum, value, i) => {
            const x = value / 255;
            return sum + [.2126, .7152, .0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
          }, .05);
        };
        const style = s => getComputedStyle(document.querySelector(s));
        const issues = [], desktop = innerWidth >= 861;
        const probe = document.createElement("span");
        document.body.append(probe);
        for (const id of ids) {
          window.__labSetPalette(id, null, null, { instant: true });
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          const thumb = style(".vmap-jumps .lab-slider-thumb"), main = style(".cp-index.is-on");
          const badge = style(".cp-index.is-on small"), sub = style(".cp-index.is-on span");
          for (const item of desktop ? [main, badge, sub] : [main, badge]) {
            const ratio = luminance(item.color) / luminance(thumb.backgroundColor, item.backgroundColor);
            if (Math.max(ratio, 1 / ratio) < 4.5) issues.push([id, item.color, ratio]);
          }
          const rect = sel => document.querySelector(sel).getBoundingClientRect();
          const a = rect(".cp-index.is-on"), b = rect(".vmap-jumps .lab-slider-thumb");
          if (["top", "left", "width", "height"].some(key => Math.abs(a[key] - b[key]) > 1))
            issues.push([id, "滑块错位"]);
          const tint = document.body.classList.contains("xa-night") ? 15 : 10;
          probe.style.backgroundColor = "color-mix(in srgb,var(--accent) " + tint + "%,var(--lab-surface))";
          if (desktop && (thumb.backgroundColor !== getComputedStyle(probe).backgroundColor ||
              main.borderRadius !== "12px" || thumb.borderRadius !== "12px" || main.borderLeftWidth !== "0px" ||
              badge.backgroundColor === "rgba(0, 0, 0, 0)" || badge.borderTopWidth !== "1px" ||
              badge.borderRadius !== "6px" || thumb.borderTopWidth !== "1px" || sub.display === "none" ||
              getComputedStyle(document.querySelector(".cp-index.is-on"), "::before").content !== "none"))
            issues.push([id, "选中态"]);
          if (!desktop && (sub.display !== "none" || parseFloat(thumb.borderRadius) < 30)) issues.push([id, "手机胶囊"]);
          const bar = style(".site-bar");
          if (bar.boxShadow !== "none" || bar.borderBottomColor !== "rgba(0, 0, 0, 0)" ||
              (id === "astrolabe" ? bar.backgroundSize !== "100% 1px" ||
                (bar.backgroundImage.match(/linear-gradient/g) || []).length !== 1 : bar.backgroundImage !== "none"))
            issues.push([id, "静止顶栏"]);
        }
        probe.remove();
        return issues;
      }, EYE_PALETTES.map(p => p.id));
      test(!issues.length, width + " 色盘 " + JSON.stringify(issues));
      for (const y of [8, 9, 8]) {
        await page.evaluate(y => { document.getElementById("pane-ledger").scrollTop = y; }, y);
        await page.waitForFunction(on => {
          const bar = document.querySelector(".site-bar");
          return bar.classList.contains("is-scrolled") === on && (getComputedStyle(bar).boxShadow !== "none") === on;
        }, y > 8);
      }
      test(await page.evaluate(() => {
        document.documentElement.dataset.style = "brutalist";
        const s = getComputedStyle(document.querySelector(".site-bar"));
        return s.borderBottomWidth === "2px" && s.borderBottomStyle === "solid";
      }), "新粗野顶栏描边");
    }

    // 逐卷核对发布 HTML 与源数据。遍历实际选项卡，包含运行时才插入的对照内容。
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const file of ["biol110/exam-midterm", "biol110/exam-final", "math105/exam-ch7", "math206/exam-midterm1",
      "math206/exam-final", "cs201/exam-w1w2", "cs201/exam-final"]) {
      const source = JSON.parse(fs.readFileSync(path.join(SERVE_ROOT, "courses", file + ".json"), "utf8"));
      await page.goto(baseUrl + "/courses/" + file + ".html");
      const issues = await page.evaluate(({ wall, busters }) => {
        const bad = [];
        function inspect(selector, entries, label) {
          const cards = [...document.querySelectorAll(selector)];
          if (cards.length !== entries.length) bad.push(label + " 数量");
          entries.forEach((item, i) => {
            const card = cards[i];
            if (!card) return;
            const visible = sel => !!card.querySelector(sel)?.getClientRects().length;
            const lead = card.querySelector(".ea-bio-fx"), list = card.querySelector(".wall-points");
            if ((item.summary && (!visible(".ea-bio-fx") || +getComputedStyle(lead).fontWeight >= 700)) ||
                !visible(".wall-points") || list.children.length !== item.points.length || +getComputedStyle(list).fontWeight !== 400 ||
                (item.fx && !visible(".ea-example .katex")) || (item.code && !visible(".ea-example pre code")) ||
                (item.desc && !visible(".buster-desc")) || (item.diff && !visible(".buster-diff")) ||
                /\*\*|`/.test(card.textContent)) bad.push(label + "[" + i + "]");
          });
        }
        inspect(".wall-card", wall, "wall");
        for (const tab of document.querySelectorAll("#buster-seg button")) {
          tab.click();
          inspect(".buster-col", busters[tab.dataset.bk], tab.dataset.bk);
        }
        if (/\*\*|`/.test(document.querySelector(".ea-wrap").textContent)) bad.push("Markdown");
        return bad;
      }, { wall: source.wall, busters: source.busters });
      test(!issues.length, file + " 主旨、要点、公式、代码或行内标记 " + issues.join(", "));
    }

    // 合成试题另测同一卡同时含公式和代码、旧版降级、换行及独立存储。
    const text = "**重点** 与 `x < y`", answer = text + "\n下一行\n\n第二段";
    const item = { summary: "一句话", points: [text, "另一个要点"], fx: "x<y", code: "if (x < y) return Math.max(left.getValue(), right.getValue());" };
    const examData = {
      id: "preview", title: "测试", wall: [{ ...item, name: text, pit: text, sig: text }, { name: "旧卷", summary: "旧版正文" }],
      busters: { a: [{ ...item, title: text, desc: text, diff: text }] }, busterTabs: [{ key: "a", label: text }],
      decisionTree: { root: { q: text, opts: [{ label: text, res: { title: text, tip: text } }] } },
      sprint: [{ id: "q", stem: text, opts: [text, "其他"], ansIdx: 0, exp: answer }],
      graded: [{ id: "g", title: text, stem: answer, rubric: [text], ans: answer + "\n$$a+b+c+d+e+f+g+h+i+j+k+l+m+n+o+p+q+r=s$$", pit: text }],
      checks: [{ id: "c", text }],
    };
    const css = file => fs.readFileSync(path.join(ROOT, "styleguide", file), "utf8");
    const body = buildExamArenaPage({ course: { id: "biol110", title: "BIOL", archetype: "bio" }, examData,
      math: createMathRenderer(), probesHtml: "", katexCss: css("katex-inline.css"),
      baseCss: ["tokens.css", "base.css", "components.css", "controls.css", "style-presets.css"].map(css).join("\n") });
    await page.route("**/exam-preview.html", route => route.fulfill({ contentType: "text/html; charset=utf-8", body }));
    for (const [width, height, palette] of [[1280, 800, "paper"], [390, 844, "astrolabe"]]) {
      await page.setViewportSize({ width, height });
      await page.goto(baseUrl + "/courses/biol110/exam-preview.html");
      const ok = await page.evaluate(palette => {
        window.__labSetPalette(palette, null, null, { instant: true });
        const el = sel => document.querySelector(sel);
        const click = sel => el(sel).click();
        const visible = sel => !!el(sel)?.getClientRects().length;
        const formatted = sel => el(sel)?.querySelector("strong") && el(sel).querySelector("code.ic")?.textContent === "x < y";
        const paragraphs = sel => el(sel)?.querySelectorAll("p").length === 2 && el(sel).querySelector("br");
        if (document.documentElement.scrollWidth > innerWidth || !visible(".wall-fx .katex") ||
            !visible(".wall-fx pre") || getComputedStyle(el(".wall-card:last-child .ea-bio-fx")).fontWeight !== "400") return false;
        for (const mode of ["formula", "pit", "sig", "all"]) {
          click('[data-wf="' + mode + '"]');
          for (const sel of [".wall-points", ".wall-pit", ".wall-sig"]) {
            if (visible(sel) !== (mode === "all" || el(sel).closest("[data-part]").dataset.part === mode)) return false;
          }
        }
        if (el(".wall-fx pre").scrollWidth > el(".wall-fx pre").clientWidth + 2) return false;
        click('[data-pane="p-graded"]');
        if (document.documentElement.scrollWidth > innerWidth) return false;
        click('[data-gfold-btn="g:sol"]');
        if (document.documentElement.scrollWidth > innerWidth) return false;
        click('[data-pane="p-sprint"]');
        click(".dt-opt");
        window.LearnStore.setPlugins({ triage: true });
        click("#sp-start");
        click('[data-opt="1"]');
        click('[data-pane="p-check"]');
        const checkbox = el('[data-ck="c"] input');
        if (!checkbox.checked) checkbox.click();
        const read = key => JSON.parse(localStorage.getItem(key));
        if (!read("learn.exam.ck.biol110.preview")?.c ||
            !read("learn.exam.weak.biol110.preview")?.some(row => row.id === "q") ||
            read("learn.ledger.v1")?.["biol110/exam-preview::q"]?.state !== "pit") return false;
        return [".wall-points", ".wall-pit", ".wall-sig", ".buster-fx", ".buster-diff", ".ck-item", "#dt-res",
          ".grd-sol-body", ".code-rchip", ".sp-exp"].every(formatted) && paragraphs(".grd-sol-body") && paragraphs(".sp-exp") &&
          !/\*\*|`/.test(el(".ea-wrap").textContent);
      }, palette);
      test(ok, width + " 结构化要点、筛选或行内格式");
    }
    test(!errors.length, errors.join(" | "));
  } finally { await page.close(); }
}

// Capture the actual canvas calls, including the optional fillText width. Keep
// instrumentation inside this isolated browser context and out of the hot path.
async function verifyM14(browser, engine) {
  const test = (ok, message) => check(engine, ok, "M14 " + message);
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(9000);
  await page.addInitScript(() => {
    const boxes = new WeakMap(), proto = CanvasRenderingContext2D.prototype;
    const { roundRect } = Path2D.prototype, { setTransform, stroke, fillText } = proto;
    Path2D.prototype.roundRect = function(x, y, w, h, r) {
      boxes.set(this, { x, y, w, h, r });
      return roundRect.apply(this, arguments);
    };
    const map = ctx => ctx.canvas.classList.contains("sm-canvas");
    proto.setTransform = function() {
      if (map(this)) window.paintLog = { strokes: [], labels: [] };
      return setTransform.apply(this, arguments);
    };
    proto.stroke = function(path) {
      if (map(this)) {
        const { e, f } = this.getTransform();
        window.paintLog.strokes.push({ ...boxes.get(path), tx: e, ty: f,
          width: this.lineWidth, color: this.strokeStyle.toLowerCase(), alpha: this.globalAlpha });
      }
      return stroke.apply(this, arguments);
    };
    proto.fillText = function(text, x, y, max) {
      if (map(this)) window.paintLog.labels.push({ text, x, y, max, align: this.textAlign, w: this.measureText(text).width });
      return fillText.apply(this, arguments);
    };
  });
  const painted = () => page.waitForFunction(() => !window.__learnSkillMap.stats().pending);
  try {
    let count = 0;
    for (const course of ["cs201", "math105", "math206", "biol110"]) {
      await page.goto(baseUrl + "/courses/" + course + "/index.html");
      await mapReady(page);
      await page.evaluate(() => window.__labSetPalette("paper", null, null, { instant: true }));
      await page.mouse.move(1, 1);
      await painted();
      const { exams } = readGraph(course);
      for (const { id, title, afterGroup } of exams) {
        const name = course + "/" + id;
        const layout = await page.evaluate(({ id, title, afterGroup }) => {
          const m = window.__learnSkillMap, box = m.getExamRect(id), s = m.scale;
          const groups = m.groups, i = groups.findIndex(g => g.id === afterGroup);
          const left = m.getGroupRect(afterGroup).right, right = groups[i + 1] ? m.getGroupRect(groups[i + 1].id).left : m.world.right;
          const label = window.paintLog.labels.find(t => t.text === title);
          const pill = window.paintLog.strokes.find(p => p.h === 36 && Math.abs(p.x * s + m.tx - box.left) < .1);
          const x = box.left + box.width / 2, y = box.top + box.height / 2;
          return { x, y, height: box.height, w: box.width / s, gap: Math.min(box.left - left, right - box.right) / s,
            centered: label?.align === "center" && Math.abs(label.x * s + m.tx - x) < .1 &&
              Math.abs(label.y * s + m.ty - y) < .1 && label.max === undefined && box.width / s - label.w >= 52,
            warm: pill?.color === m.stats().colors.review.toLowerCase() && pill.width === 1.5 };
        }, { id, title, afterGroup });
        test(layout.w >= 123.99 && layout.gap >= 22 && layout.height > 0 && layout.height <= 44 &&
          layout.centered && layout.warm, name + " 冲刺排版 " + JSON.stringify(layout));
        await page.mouse.move(layout.x, layout.y);
        await painted();
        test(await page.evaluate(id => window.__learnSkillMap.stats().hoveredExam === id &&
          document.querySelector(".sm-canvas").style.cursor === "pointer" &&
          window.paintLog.strokes.filter(p => p.h === 36 && p.width > 2).length === 1, id), name + " 悬停无反馈");
        await page.mouse.move(layout.x, layout.y + 50);
        await painted();
        test(await page.evaluate(() => !window.__learnSkillMap.stats().hoveredExam &&
          window.paintLog.strokes.every(p => p.h !== 36 || p.width === 1.5)), name + " 离开未复原");
        count++;
      }
      if (!exams.some(e => e.scope === "midterm")) continue;
      await page.click("#cp-filter-btn");
      for (const scope of ["midterm", "final", "all"]) {
        await page.click('.sm-filter[data-scope="' + scope + '"]');
        await painted();
        test(await page.evaluate(({ scope, exams }) => {
          const m = window.__learnSkillMap;
          return exams.every(e => {
            const box = m.getExamRect(e.id);
            const p = window.paintLog.strokes.find(p => p.h === 36 && Math.abs(p.x * m.scale + m.tx - box.left) < .1);
            return p && (scope === "all" ? p.alpha === 1 && p.width === 1.5 :
              scope === e.scope ? p.alpha === 1 && p.width > 2 : Math.abs(p.alpha - .28) < .01);
          });
        }, { scope, exams }), course + " 冲刺筛选 " + scope);
      }
      await page.keyboard.press("Escape");
    }
    test(count === 7, "四课冲刺数量 " + count);
    const id = "biol110/w1/1.2";
    await page.evaluate(() => window.LearnStore.upsertNode("biol110::node-cell-endomembrane", { status: "mastered" }));
    await page.waitForFunction(() => window.__learnSkillMap.nodes.some(n => n.state === "mastered"));
    await mapCard(page, id).click();
    await page.mouse.move(1, 1);
    const issues = await page.evaluate(async ({ palettes, id }) => {
      const m = window.__learnSkillMap, issues = [];
      for (const palette of palettes) {
        window.__labSetPalette(palette, null, null, { instant: true });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const { colors, rings, dpr } = m.stats(), { strokes } = window.paintLog;
        const at = (key, p) => {
          const r = m.getNodeRect(key);
          return Math.hypot(p.tx / dpr - r.left, p.ty / dpr - r.top) < .2;
        };
        const cards = strokes.filter(p => p.w === 228 && p.h === 92);
        const halos = strokes.filter(p => p.w > 228 && p.h > 92 && p.x < 0);
        const astro = palette === "astrolabe";
        if (halos.length !== 1 || !at(id, halos[0]) || (astro ? rings !== 1 : Math.abs(halos[0].width - 2.4) > .01) ||
            !cards.some(p => at(id, p) && Math.abs(p.width - 2.8) < .01)) issues.push([palette, "焦点外环"]);
        for (const [sec, rel, tone] of [["1.1", "up", colors.upstream], ["1.3", "down", colors.accent]]) {
          const n = m.nodes.find(n => n.id === "biol110/w1/" + sec);
          const card = cards.find(p => at(n.id, p));
          if (n.rel !== rel || n.opacity !== 1 || !card || card.width < 1.8 || card.width > 2 ||
              card.color !== tone.toLowerCase() || !strokes.some(p => Math.abs(p.width - 3.1) < .01 && p.color === card.color))
            issues.push([palette, sec, "邻接描边", card]);
        }
        const mastered = m.nodes.find(n => n.state === "mastered");
        if (mastered.current || !cards.some(p => at(mastered.id, p) && p.width === 2) ||
            strokes.some(p => p.width === 5)) issues.push([palette, "已掌握"]);
      }
      return issues;
    }, { palettes: EYE_PALETTES.map(p => p.id), id });
    test(!issues.length, "卡片分层 " + JSON.stringify(issues));
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-am="atlas"]');
    await mapReady(page);
    await page.click('.sm-mode[data-mode="tree"]');
    await mapReady(page);
    await page.click("#cp-filter-btn");
    const links = page.locator(".cp-tree-exams :is(a,button)");
    test(await links.evaluateAll(links => !window.__learnSkillMap.exams.length && links.length === 2 && links.every(a => {
      const r = a.getBoundingClientRect();
      return r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top > document.querySelector(".cp-dock").getBoundingClientRect().bottom &&
        r.bottom < document.querySelector(".sm-actions").getBoundingClientRect().top;
    })), "手机知识树冲刺入口遮挡");
    await links.filter({ hasText: "期中冲刺" }).click();
    await page.waitForURL("**/exam-midterm.html");
    test(!errors.length, errors.join(" | "));
    console.log("  M14 已检验 17 色盘聚光、方向与掌握描边 / 四课 7 场冲刺排版、悬停与筛选 / 手机知识树直达");
  } finally { await page.close(); }
}

async function verifyM15(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  ctx.setDefaultTimeout(12000);
  ctx.setDefaultNavigationTimeout(45000);
  const errors = [];
  ctx.on("page", p => p.on("pageerror", e => errors.push(p.url() + " " + e.message)));
  const page = await ctx.newPage();
  const go = url => page.goto(baseUrl + "/" + url);
  const lesson = id => go("courses/" + id + "/index.html");
  const click = selector => page.locator(selector).first().click();
  const test = (ok, message) => check(engine, ok, "M15 " + message);
  const phone = { width: 390, height: 844 };
  const bio = "biol110::node-themes-inquiry";
  const confirmOnce = () => page.once("dialog", dialog => dialog.accept());
  try {
    await go("index.html");
    const other = await ctx.newPage();
    await other.goto(baseUrl + "/courses/biol110/index.html");
    await other.evaluate(() => localStorage.setItem("learn.course.done.biol110", '{"orphan":true}'));
    await page.reload();
    const ring = (count) => page.waitForFunction(count => {
      const big = document.querySelector("#ex-dial"), small = document.querySelector('[data-cid="biol110"] .fg');
      const matches = el => Math.abs(1 - el.getAttribute("stroke-dashoffset") / el.getAttribute("stroke-dasharray") - count / 29) < .002;
      return big.textContent.includes("已掌握 " + count + " / 29") && matches(big.querySelector(".ex-ring-fg")) && matches(small);
    }, count);
    await ring(0);
    test((await page.textContent(".ex-last-pill")).includes("推荐起点"), "无记录却显示续读历史");
    await other.evaluate(key => window.LearnStore.upsertNode(key, { status: "mastered" }), bio);
    await ring(1);
    await other.goto(baseUrl + "/courses/biol110/w1/1.1/index.html");
    for (const state of ["pit", "ok"]) {
      await other.evaluate(state => {
        const { ledgerKeys, courseId } = JSON.parse(document.querySelector("#lesson-map-data").textContent);
        window.LearnStore.upsertLedger({ key: ledgerKeys[0], courseId, state });
      }, state);
      await ring(state === "ok" ? 1 : 0);
    }
    await other.close();
    await page.setViewportSize(phone);
    test(await page.evaluate(() => {
      const names = [...document.querySelectorAll(".v-pill-name")];
      return names.length === 4 && names.every(n => n.scrollWidth <= n.clientWidth + 1 &&
        n.scrollHeight <= n.clientHeight + 1 && n.getBoundingClientRect().right <= innerWidth && n.clientWidth > 80);
    }), "手机课卡截断");
    await click('[data-view="c"]');
    await click("#btn-new-folder-c");
    test(!await page.locator("#fld-cks :checked").count(), "文件夹预选了课程");
    await page.fill("#fld-name", "第一组");
    await click('[data-fld-select="all"]');
    await click("#fld-form [type=submit]");
    await click("[data-edit-folder]");
    await page.fill("#fld-name", "改名");
    await click('[data-fld-select="none"]');
    await click("#fld-cks input");
    await click("#fld-form [type=submit]");
    test((await page.textContent(".fc-title")).includes("改名") && await page.locator(".dossier").count() === 1,
      "编辑文件夹未重新分组");

    await go("courses/biol110/glossary.html");
    const search = page.locator(".glp-search");
    test((await search.boundingBox()).y < 210 && !await page.locator(".glp-kpis").count() &&
      await page.textContent("#glp-count") === "409/733", "词典首屏拥挤");
    await page.evaluate(() => window.scrollTo(0, 900));
    await page.waitForFunction(() => scrollY > 500);
    const y = (await search.boundingBox()).y;
    test(y >= 0 && y < 80, "词典搜索未吸顶");
    await lesson("biol110");
    await click('[data-am="atlas"]');
    await mapReady(page);
    await page.keyboard.press("/");
    await page.fill(".sm-search input", "1.1");
    await page.press(".sm-search input", "Enter");
    await page.waitForSelector(".sm-preview.sm-visible");
    const controls = ".sm-actions,.sm-mini";
    await page.waitForFunction(sel => [...document.querySelectorAll(sel)].every(e => getComputedStyle(e).visibility === "hidden"), controls);
    test(await page.evaluate(() => Math.abs(document.querySelector(".sm-preview").getBoundingClientRect().bottom - innerHeight + 12) < 2),
      "手机预览未释放底部空间");
    await click(".sm-fold");
    test(await page.locator(controls).evaluateAll(els => els.length === 2 && els.every(e => getComputedStyle(e).visibility === "visible")),
      "收起预览未恢复工具");

    await page.setViewportSize({ width: 834, height: 1112 });
    for (const id of ["biol110", "cs201", "math206", "math105"]) {
      await lesson(id);
      await click('[data-am="atlas"]');
      await mapReady(page);
      const graph = readGraph(id);
      test(await page.getAttribute('[data-mode="week"]', "aria-label") === (id === "math105" ? "章节流图" : "周次流图"), id + " 分组单位错误");
      for (const mode of ["tree", "week"]) {
        await click('.sm-zoom[aria-label="放大"]');
        await click('[data-mode="' + mode + '"]');
        await mapReady(page);
        test(overviewFits(await readOverview(page)), id + " " + mode + " 切换后未全览");
        const through = await cardCrossings(page, graph.edges);
        test(!through.length, id + " " + mode + " 穿卡 " + through.join());
      }
      test(await page.evaluate(({ groups, nodes }) => {
        const rect = n => window.__learnSkillMap.getNodeRect(n.id);
        return groups.every(g => {
          const cards = nodes.filter(n => n.groupId === g.id).sort((a,b) => rect(a).x - rect(b).x || rect(a).y - rect(b).y);
          return cards.every((b,i) => {
            const a = cards[i - 1];
            return !a || ((a.kind === "lab") - (b.kind === "lab") || a.secId.localeCompare(b.secId, "en", { numeric: true })) < 0;
          });
        });
      }, graph), id + " 同列小节顺序倒挂");
    }

    for (const [from, to] of [["math105/ch5/5.5", "math105/ch7/7.1"], ["cs201/w1/1.6", "cs201/w2/2.1"]]) {
      await lesson(from);
      await click('[data-read-to="scroll"]');
      await Promise.all([page.waitForURL("**/" + to + "/index.html"), click(".lesson-neighbors button:last-child")]);
      test(page.url().endsWith(to + "/index.html") && (await page.locator(".lesson-neighbors button").first().evaluate(a => new URL(a.getAttribute("data-href"), document.baseURI).href)).endsWith(from + "/index.html"),
        from + " 跨分组上下节不互通");
      if (to.startsWith("math105")) test((await page.textContent("main .meta")).includes("§5.5 换元法则") &&
        !(await page.textContent(".read-exits")).includes("Lab 支线"), "微积分前置或出口组错误");
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await go("courses/biol110/exam-midterm.html");
    await click('[data-pane="p-sprint"]');
    test(await page.isVisible("#sp-panel"), "首次快判未开启");
    await page.evaluate(() => window.LearnStore.setPlugins({ triage: false }));
    test(!await page.isVisible("#sp-panel") && await page.isVisible("#sp-hint #sp-enable"), "关闭快判未切换到引导");
    await click("#sp-enable");
    test(await page.isVisible("#sp-panel") && await page.evaluate(() => !window.LearnStore.getGlobalPlugins().triage),
      "单课开启快判失败或污染默认值");
    await page.evaluate(() => window.LearnStore.setGlobalPurity(true));
    test(!await page.isVisible("#sp-panel") && !await page.isVisible("#sp-enable"), "纯净模式仍可快判");
    await page.evaluate(() => window.LearnStore.setGlobalPurity(false));
    await click('[data-pane="p-graded"]');
    const grade = page.locator('[data-ggrade="pit"]').first();
    const gid = await grade.getAttribute("data-gid");
    await grade.click();
    await click('[data-pane="p-check"]');
    test(await page.locator('#weak-list [data-retry="' + gid + '"]').count() === 1, "盲测错题未进入自检清单或重复");
    await page.emulateMedia({ media: "print" });
    test(await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".a4-cols")];
      return rows.length === 3 && rows.every(r => getComputedStyle(r).display === "grid" &&
        getComputedStyle(r).gridTemplateColumns.split(" ").length === 2 && r.children.length > 1 &&
        r.children[1].getBoundingClientRect().left > r.children[0].getBoundingClientRect().right) &&
        !document.querySelector(".arena-nav-bar").offsetWidth;
    }), "冲刺 A4 双栏或打印隔离异常");
    await page.emulateMedia({ media: "screen" });
    await go("courses/cs201/exam-final.html");
    await click('[data-pane="p-coding"]');
    const prob = page.locator(".code-prob").first();
    test(await prob.locator("[data-c-rubric]").getAttribute("aria-expanded") === "false" &&
      await prob.locator(".code-rubric").evaluate(el => !!el.closest("[inert]")) &&
      await prob.locator(".code-lines").evaluate(el => el.offsetWidth > 0 && el.dataset.count > 1), "写码行号或闭卷折叠错误");
    await prob.locator("[data-c-rubric]").click();
    await prob.locator(".code-rubric input").first().check();
    test((await prob.locator("output").textContent()).includes("1 /"), "Rubric 自评计数错误");
    await lesson("cs201/w6/6.3");
    await click('[data-read-to="scroll"]');
    await click("[data-heap-next]");
    test(await page.locator(".heap-array button").count() === 8 && (await page.textContent(".heap-step")).startsWith("2 /"), "堆插入步进失败");
    for (const [side, i] of [["array", 1], ["tree", 2]]) {
      await click(".heap-" + side + ' [data-heap-index="' + i + '"]');
      const pair = await page.locator(".heap-figure .is-current").evaluateAll(items => items.map(e => e.getAttribute("aria-label")));
      test(pair.length === 2 && pair[0] === pair[1] && pair[0].startsWith("heap[" + i + "]"), "堆双向下标联动错误");
    }

    await lesson("cs201/w1/1.1");
    const old = await page.evaluate(() => {
      const { storageKey, courseId, ledgerKeys } = JSON.parse(document.querySelector("#lesson-map-data").textContent);
      const s = window.LearnStore;
      s.upsertNode(storageKey, { status: "mastered" });
      for (const key of ledgerKeys) s.upsertLedger({ key, courseId, state: "pit" });
      return { storageKey, ledgerKeys, nodes: s.getNodeMap(), ledger: s.getLedger() };
    });
    confirmOnce();
    await click("#btn-lesson-hub");
    await Promise.all([page.waitForEvent("load"), click("[data-reset-lesson]")]);
    test(await page.evaluate(old => {
      const s = window.LearnStore;
      s.importLedger(old.ledger); s.importNodes(old.nodes);
      return !!s.getNode(old.storageKey)?.deletedAt && old.ledgerKeys.every(k => !s.getLedger()[k]);
    }, old), "单节重学后旧备份复活进度或关联题");
    await go("settings.html");
    await click('[data-tab="plugins"]');
    const cs = page.locator('[data-course-id="cs201"]');
    test(await page.locator("#set-pl-courses [data-course-plugin]").count() === 32 &&
      await cs.locator("[data-course-plugin]:enabled").count() === 6, "插件矩阵数量错误");
    await cs.locator("summary").click();
    await cs.locator('[data-course-plugin="figure"]').click();
    test(await page.evaluate(() => window.LearnStore.getCoursePluginOverrides("cs201").figure === false), "单课开关未生效");
    await cs.locator("[data-pl-reset]").click();
    await click('[data-tab="data"]');
    const [download] = await Promise.all([page.waitForEvent("download"), click("#btn-json-download")]);
    const buffer = fs.readFileSync(await download.path());
    test(/^learn-backup-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()) &&
      !!JSON.parse(buffer).nodes[bio] && await page.evaluate(() => !!localStorage.getItem("learn.lastBackupAt")), "备份文件或时间缺失");
    await page.selectOption("#reset-course", "biol110");
    confirmOnce();
    await click("#btn-reset-course");
    await page.evaluate(() => {
      localStorage.removeItem("learn.lastBackupAt");
      window.LearnStore.setPlugins({ figure: false });
    });
    await waitForBackupImport(page, () =>
      page.setInputFiles("#set-json-file", { name: "backup.json", mimeType: "application/json", buffer }));
    await page.waitForFunction(() => localStorage.getItem("learn.lastBackupAt"));
    test(await page.evaluate(({ bio, old }) => {
      const s = window.LearnStore;
      return !!s.getNode(bio)?.deletedAt && !s.getLedgerStats("biol110").total && s.getGlobalPlugins().figure &&
        s.getNode(old.storageKey).deletedAt === JSON.parse(document.querySelector("#set-json-io").value).nodes[old.storageKey].deletedAt;
    }, { bio, old }), "整课重置后旧记录复活、误删他课或文件未恢复");

    await go("review.html");
    await click('[data-rv-mode="memory"]');
    // 第一张真实评分后，只让这张卡到期，确保第二次仍由界面执行评分。
    const bank = JSON.parse(fs.readFileSync(path.join(SERVE_ROOT, "review.html"), "utf8").match(/var MEM_BANK=(.+);/)[1]);
    const keys = bank.filter(c => !c.legacyOnly).map(c => c.key);
    await click('[data-mem-view="vault"]');
    await click('[data-mem-add="' + keys[0] + '"]');
    for (const days of [1, 3]) {
      await click("#mem-flip-btn");
      const good = page.locator('[data-mem-grade="good"]');
      const label = await good.locator("small").textContent();
      await good.click();
      const actual = await page.evaluate(key => window.LearnStore.getMemoryMap()[key]?.intervalDays, keys[0]);
      test(actual === days && label === actual + " 天后", "快闪调度与文案不符 " + label + "/" + actual);
      if (days === 1) {
        await page.evaluate(keys => {
          const prev = window.LearnStore.getMemoryMap()[keys[0]];
          localStorage.setItem("learn.memory.v1", JSON.stringify(Object.fromEntries(keys.map((key, i) =>
            [key, { ...prev, key, dueAt: i ? prev.dueAt : Date.now() - 1 }]))));
        }, keys);
        await page.reload();
        await click('[data-rv-mode="memory"]');
      }
    }
    console.log("  M15 掌握度与快闪、星图双向全览和序号、重学与备份、冲刺与二叉堆、手机布局与文件夹");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

async function verifyM16(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  ctx.setDefaultTimeout(12000);
  ctx.setDefaultNavigationTimeout(45000);
  const errors = [];
  ctx.on("page", page => page.on("pageerror", err => errors.push(err.message)));
  const page = await ctx.newPage();
  const test = (ok, msg) => check(engine, ok, "M16 " + msg);
  const go = file => page.goto(baseUrl + "/" + file);
  const click = sel => page.locator(sel).first().click();
  const phone = { width: 390, height: 844 };
  const bio = "courses/biol110/";
  const nav = ".course-subnav:visible";
  const memory = '[data-rv-mode="memory"]';
  const lesson = async id => {
    await go(bio + id + "/index.html");
    await click('[data-read-to="scroll"]');
    await page.waitForSelector("#lesson-blocks");
  };
  async function checkNav(current, count = 4) {
    test(await page.locator(nav).evaluate((el, [current, count]) => {
      const links = [...el.querySelectorAll("button[data-href], a[href]")], active = links.filter(a => a.ariaCurrent === "page" || a.getAttribute("aria-current") === "page");
      const urlOf = node => new URL(node.getAttribute("href") || node.getAttribute("data-href") || "", document.baseURI).href;
      const bar = document.querySelector(".site-bar"), rev = bar.querySelector(".site-actions [data-open-review]");
      return links.length === count && active.length === 1 && urlOf(active[0]).endsWith(current) &&
        links.every(a => a.offsetTop === links[0].offsetTop) && rev.offsetWidth > 0 &&
        urlOf(rev) === location.origin + "/review.html" && bar.scrollWidth <= bar.clientWidth &&
        document.documentElement.scrollWidth <= innerWidth && (innerWidth !== 390 ||
          (rev.offsetWidth === 34 && !rev.querySelector("span").offsetWidth && bar.querySelector(".site-actions").getBoundingClientRect().right < 390));
    }, [current, count]), current + " 顶栏、子导航或当前位置异常");
  }
  try {
    await go(bio + "index.html");
    await page.waitForSelector("body[data-cp-atlas] #cp-topbar-slot #cp-view-switch");
    test(await page.evaluate(() => {
      const bar = document.querySelector(".site-bar"), pill = bar.querySelector("#cp-topbar-slot #cp-view-switch");
      const style = getComputedStyle(bar), box = pill.getBoundingClientRect();
      return bar.offsetHeight === 56 && box.top >= 0 && box.bottom <= bar.offsetHeight &&
        getComputedStyle(pill).pointerEvents === "auto" && style.backgroundColor === "rgba(0, 0, 0, 0)" &&
        style.boxShadow === "none" && !parseFloat(style.borderBottomWidth) && document.querySelector(".cp-head").children.length === 2 &&
        !document.querySelector(".course-subnav");
    }), "星图顶栏三态胶囊挤高或遮盖画布");
    await click('[data-am="compact"]');
    await click("#cp-more");
    await Promise.all([page.waitForURL("**/glossary.html"), click('#cp-tools [data-href="glossary.html"]')]);
    await checkNav("glossary.html");
    await page.setViewportSize(phone);
    await Promise.all([page.waitForURL("**/exam-midterm.html"), click(nav + ' [data-href="exam-midterm.html"]')]);
    await checkNav("exam-midterm.html");
    await Promise.all([page.waitForURL("**/biol110/index.html"), click(nav + ' [data-href="index.html"]')]);
    await click('[data-am="atlas"]');
    await page.waitForFunction(() => window.__learnSkillMap?.getNodeRect("biol110/w1/1.1")?.width);
    test(!await page.locator(nav).count() && await page.evaluate(() => {
      const map = window.__learnSkillMap, y = map.getNodeRect("biol110/w1/1.1").y;
      return map.stats().safeTop <= 210 && y >= map.stats().safeTop && y < 310 &&
        document.querySelector(".site-bar").scrollWidth <= innerWidth;
    }), "390px 星图安全区或首卡位置变化");
    await go("courses/math105/exam-ch7.html");
    await checkNav("exam-ch7.html", 3);
    await lesson("w5/5.1");
    test(!await page.locator(nav).count() && await page.isVisible("#btn-topbar-toc"), "学案应由目录抽屉提供课程导航");
    const stem = ".drill-stem [data-gl-auto]";
    await click(stem);
    test(await page.evaluate(() => {
      const dlg = document.querySelector(".term-popup:modal"), box = dlg?.getBoundingClientRect();
      return box && box.height <= innerHeight * .46 + 1 && Math.abs(box.bottom - innerHeight) < 1;
    }), "手机英文题干未打开限高原生底抽屉");
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 900 });
    await lesson("w5/5.1");
    const anchor = "#lesson-blocks [data-gl-auto]";
    test(await page.evaluate(() => {
      const all = [...document.querySelectorAll("[data-gl-auto]")], slugs = new Set(all.map(a => a.dataset.glAuto));
      const terms = JSON.parse(document.getElementById("learn-auto-gloss-data").textContent);
      return slugs.size === all.length && terms.length === all.length && terms.every(t => slugs.has(t.slug)) &&
        all.some(a => a.closest(".on-p,.on-list,.on-ulist")) && all.some(a => a.closest(".drill-stem")) &&
        all.every(a => !a.hasAttribute("title") && !a.parentElement.closest("a,button,pre,code,kbd,.katex,math,svg"));
    }), "正文、题干首注或按节词条载荷错误");
    const protectedHtml = '<p class="on-p" data-x="> DNA"><span class="katex"><span>DNA</span> DNA</span>' +
      ["a","button","code","kbd","pre","math","script","style","svg"].map(t => "<"+t+">DNA</"+t+">").join("");
    const fixture = autoGlossary(protectedHtml + "dna xDNA set DNA polymerases DNA DNA colonies</p>",
      ["DNA", "DNA polymerase", "set", "colony"].map((en,i) => ({ en, slug: "t"+i })));
    test(fixture.html.startsWith(protectedHtml + "dna xDNA set ") && fixture.terms.map(t => t.slug).join() === "t1,t0,t3",
      "自动首注破坏保护节点、边界、复数、停用词或最长匹配");
    await click(anchor);
    test(await page.evaluate(() => {
      const note = document.querySelector(".rail #gl-side-note[open]");
      return note && note.getBoundingClientRect().left >= document.querySelector("main").getBoundingClientRect().right &&
        note.querySelector(".bo-speak-btn") && !!note.querySelector('[data-href*="glossary.html#term-"], a[href*="glossary.html#term-"]');
    }), "宽屏边注遮挡正文或缺少发音、词典跳转");
    await page.keyboard.press("Escape");
    test(!await page.isVisible("#gl-side-note"), "Esc 未关闭边注");
    await lesson("w1/1.2");
    for (const sel of [anchor, "[data-gl-key]"]) {
      await click(sel);
      test(await page.isVisible(sel === anchor ? "#gl-side-note" : ".term-popup"), sel + " 未打开");
      await page.locator("[data-on-fold-btn]").first().evaluate(btn => btn.click());
      test(!await page.isVisible("#gl-side-note,.term-popup"), "多问一句未关闭 " + sel);
    }
    await click("#btn-lesson-hub");
    await click("[data-gl-toggle]");
    await page.reload();
    test(await page.evaluate(() => document.documentElement.dataset.glHints === "off" &&
      [...document.querySelectorAll("[data-gl-auto]")].every(b => b.disabled && getComputedStyle(b).pointerEvents === "none" &&
        !parseFloat(getComputedStyle(b).borderBottomWidth))), "关闭提示后刷新仍可点击或残留虚线");
    const other = await ctx.newPage();
    await other.goto(baseUrl + "/settings.html");
    await other.click('[data-tab="reading"]');
    await other.click("[data-gl-toggle]");
    await page.waitForSelector("html[data-gl-hints=on] [data-gl-auto]:enabled", { state: "attached" });
    await other.close();

    await page.evaluate(() => localStorage.clear());
    await go("review.html");
    await click(memory);
    const counts = async (due, fresh) => test(await page.textContent("#kpi-mem") === String(due) &&
      await page.textContent("#rv-mem-total") === "到期 " + due + "　新卡 " + fresh, "快闪计数应为 " + due + "/" + fresh);
    await counts(0, 0);
    test(!await page.isVisible("#rv-tag-filters") && !await page.isVisible("#rv-blind-toggle") && !await page.isVisible(".mem-stage") &&
      await page.inputValue("#mem-limit") === "15", "新用户快闪空态或筛选不符");
    await click("[data-browse-vault]");
    await click('[data-rv-course="biol110"]');
    await click("[data-mem-add]");
    await counts(1, 0);
    test(await page.locator("#mem-back-fold").evaluate(b => b.inert), "翻面前可误评分");
    await page.evaluate(() => {
      localStorage.clear();
      window.LearnStore.upsertNode("biol110::node-themes-inquiry", { status: "learning" });
      window.LearnStore.upsertLedger({ key: "test::blind", state: "pit", skillId: "test", skillTitle: "§1.1 泄漏标题", courseId: "biol110" });
    });
    await page.reload();
    const pill = '.rv-sk-pill:not([data-rv-skill="all"])';
    test(await page.locator(pill).evaluate(b => b.textContent.includes("薄弱考点 1") &&
      !/§|泄漏标题/.test([b.textContent,b.ariaLabel,b.dataset.tip].join())), "盲测提前显示章节名");
    await click("#rv-blind-toggle");
    test((await page.textContent(pill)).includes("§1.1 泄漏标题"), "退出盲测未恢复考点");
    await click(memory);
    await counts(0,15);
    await page.selectOption("#mem-limit","10");
    await counts(0,10);
    await page.selectOption("#mem-limit","15");
    for (let i = 0; i < 15; i++) {
      await click("#mem-flip-btn");
      await click('[data-mem-grade="good"]');
      await page.waitForFunction(n => document.querySelector("#rv-mem-total").textContent.endsWith("新卡 " + n), 14 - i);
    }
    await page.reload();
    await click(memory);
    await counts(0,0);
    test(!await page.isVisible(".mem-stage") && await page.evaluate(() =>
      window.LearnStore.getReviewPrefs().introducedByDate[window.LearnStore.reviewDate()].length === 15), "刷新后第 16 张穿透配额");
    await page.selectOption("#mem-limit","0");
    await counts(0,13);
    console.log("  M16 双层导航、三池队列与双语首注");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

async function verifyM17(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  ctx.setDefaultTimeout(12000);
  ctx.setDefaultNavigationTimeout(45000);
  const errors = [];
  const notFound = [];
  ctx.on("page", p => {
    p.on("pageerror", err => errors.push(err.message));
    p.on("response", res => { if (res.status() === 404) notFound.push(res.url()); });
  });
  const page = await ctx.newPage();
  const test = (ok, msg) => check(engine, ok, "M17 " + msg);
  const go = file => page.goto(baseUrl + "/" + file);
  const click = sel => page.locator(sel).first().click();
  const phone = { width: 390, height: 844 };

  // 页面内 WCAG 相对亮度与对比度计算器
  const contrastHelper = `
    function parseRgb(str) {
      const m = String(str || "").match(/rgba?\\((\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?)(?:,\\s*(\\d+(?:\\.\\d+)?))?\\)/);
      return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null;
    }
    function blend(fg, bg) {
      const a = fg[3];
      return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
    }
    function effectiveBg(el) {
      const layers = [];
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const c = parseRgb(getComputedStyle(cur).backgroundColor);
        if (c && c[3] > 0) layers.push(c);
        cur = cur.parentElement;
      }
      let out = [255, 255, 255, 1];
      for (let i = layers.length - 1; i >= 0; i--) out = blend(layers[i], out);
      return out;
    }
    function lum(rgb) {
      const f = v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
    }
    function ratio(fg, bg) {
      const c = fg[3] < 1 ? blend(fg, bg) : fg;
      const l1 = lum(c), l2 = lum(bg);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }
    function elContrast(el, pseudo) {
      const st = getComputedStyle(el, pseudo || null);
      const fg = parseRgb(st.color);
      if (!fg) return 0;
      fg[3] *= parseFloat(st.opacity || "1");
      return ratio(fg, effectiveBg(el));
    }
  `;

  async function checkLandmarksAndHeadings(label) {
    const res = await page.evaluate(() => {
      const mains = document.querySelectorAll("main#main-content");
      const skip = document.querySelector('a.skip-link[href="#main-content"]');
      const icon = document.querySelector('link[rel="icon"][href^="data:image/svg+xml"]');
      const allH1 = [...document.querySelectorAll("h1")];
      const emptyH1 = allH1.filter(h => !h.textContent.trim()).length;
      const visH1 = allH1.filter(h => {
        if (h.closest("[hidden],[inert]")) return false;
        const st = getComputedStyle(h);
        return st.display !== "none" && st.visibility !== "hidden" && h.getBoundingClientRect().width > 0;
      }).length;
      const mainEl = mains[0];
      const visHeadings = mainEl ? [...mainEl.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter(h => {
        if (h.closest("[hidden],[inert],[popover]:not(:popover-open),dialog:not([open])")) return false;
        const st = getComputedStyle(h);
        return st.display !== "none" && st.visibility !== "hidden" && h.getBoundingClientRect().height > 0;
      }).map(h => +h.tagName.slice(1)) : [];
      let skipped = false;
      for (let i = 1; i < visHeadings.length; i++) {
        if (visHeadings[i] > visHeadings[i - 1] + 1) skipped = true;
      }
      return { mains: mains.length, hasSkip: !!skip, hasIcon: !!icon, emptyH1, visH1, skipped, visHeadings };
    });
    test(res.mains === 1 && res.hasSkip && res.hasIcon, label + " 缺 <main id=main-content>、跳过导航或内联 SVG 图标");
    test(res.emptyH1 === 0 && res.visH1 === 1 && !res.skipped,
      `${label} 标题层级异常 (emptyH1=${res.emptyH1}, visH1=${res.visH1}, seq=${res.visHeadings.join(",")})`);
  }

  try {
    // 1. 首页桌面：无伪极客编号/水印、CS 201 不截断、#v-next 对齐、弹窗遮罩无 scrollbar-gutter 露边、字号 >= 11px
    await go("index.html");
    await checkLandmarksAndHeadings("index.html");
    test(await page.evaluate(() => {
      const txt = document.body.innerText;
      const noGeek = !/DIR\s*01|NEW\s*\/\/\s*FOLDER|3\s*FOLDERS\s*4\s*COURSES/i.test(txt) &&
        !document.querySelector("#hf-coord, .ex-ghost-no");
      const pills = [...document.querySelectorAll(".v-pill")];
      const csPill = pills.find(p => p.textContent.includes("CS 201"));
      const csName = csPill?.querySelector(".v-pill-name");
      const noTrunc = csName && csName.scrollWidth <= csName.clientWidth + 1;
      const nextBtn = document.querySelector("#v-next");
      const refPill = pills[1] || pills[0];
      const nextMid = nextBtn.getBoundingClientRect().top + nextBtn.getBoundingClientRect().height / 2;
      const pillMid = refPill.getBoundingClientRect().top + refPill.getBoundingClientRect().height / 2;
      const aligned = Math.abs(nextMid - pillMid) <= 1.2;
      const minFonts = [".v-mini-ring span", ".v-pill-code", ".ex-dial-meta small", ".site-kbd"].every(sel => {
        const el = document.querySelector(sel);
        return !el || parseFloat(getComputedStyle(el).fontSize) >= 11;
      });
      return noGeek && noTrunc && aligned && minFonts;
    }), "首页桌面去编号、CS 201 防截断、#v-next 对齐或字号 >= 11px 不达标");

    await click("#btn-new-folder-a");
    test(await page.evaluate(() => {
      const dlg = document.querySelector("#fld-dlg");
      return dlg?.open && document.documentElement.classList.contains("is-modal-open") &&
        getComputedStyle(document.documentElement).scrollbarGutter === "auto";
    }), "首页弹窗未清除 scrollbar-gutter 露边");
    await page.keyboard.press("Escape");

    // 2. 首页手机 390px：刻意保留的 DNA 淡背景完好无损（P1-8 不动）、#vernier-scale 左右对齐、筛选条首帧即显渐隐
    await page.setViewportSize(phone);
    await go("index.html");
    const mobHome = await page.evaluate(() => {
      const canvas = document.querySelector("#ex-canvas");
      const illus = document.querySelector(".ex-illustration");
      const cBox = canvas?.getBoundingClientRect();
      const scBox = document.querySelector("#vernier-scale")?.getBoundingClientRect();
      const pills = [...document.querySelectorAll(".v-pill")];
      const pillBox = pills[0]?.getBoundingClientRect();
      const row1 = pillBox ? pills.filter(p => Math.abs(p.getBoundingClientRect().top - pillBox.top) <= 2) : [];
      const rightPillBox = row1.length ? row1[row1.length - 1].getBoundingClientRect() : null;
      const bp = document.querySelector("#band-pills");
      const bpSt = bp ? getComputedStyle(bp) : null;
      const hasFade = !!(bpSt && (/gradient/i.test(bpSt.maskImage || "") || /gradient/i.test(bpSt.webkitMaskImage || "")));
      const bpOverflow = !!(bp && bp.scrollWidth > bp.clientWidth + 4);
      return {
        cW: cBox ? Math.round(cBox.width * 10) / 10 : 0,
        cH: cBox ? Math.round(cBox.height * 10) / 10 : 0,
        illusPos: illus ? getComputedStyle(illus).position : null,
        scL: scBox ? Math.round(scBox.left * 10) / 10 : null,
        scR: scBox ? Math.round(scBox.right * 10) / 10 : null,
        pL: pillBox ? Math.round(pillBox.left * 10) / 10 : null,
        pR: rightPillBox ? Math.round(rightPillBox.right * 10) / 10 : null,
        bpSW: bp?.scrollWidth ?? 0,
        bpCW: bp?.clientWidth ?? 0,
        bpOverflow,
        hasR: !!bp?.classList.contains("has-r"),
        hasFade,
        docSW: document.documentElement.scrollWidth,
        iw: innerWidth,
      };
    });
    test(
      mobHome.cW > 100 && mobHome.cH > 100 && mobHome.illusPos === "absolute" &&
      mobHome.scL !== null && mobHome.pL !== null && Math.abs(mobHome.scL - mobHome.pL) <= 1.5 &&
      mobHome.scR !== null && mobHome.pR !== null && Math.abs(mobHome.scR - mobHome.pR) <= 1.5 &&
      mobHome.bpOverflow && mobHome.hasR && mobHome.hasFade &&
      mobHome.docSW <= mobHome.iw,
      "首页 390px 装饰画布受损、游标未对齐或筛选渐隐缺失 " + JSON.stringify(mobHome)
    );

    // 3. 学案顺读（白昼 + rose 夜读）：唯一非空 h1、零左侧粗竖条、对比度 >= 4.5:1、触控高度、吸顶不透字、白昼双语开关非橙红
    await page.setViewportSize({ width: 1440, height: 900 });
    await go("courses/biol110/w1/1.1/index.html");
    await click('[data-read-to="scroll"]');
    await page.waitForSelector("#lesson-blocks");
    await checkLandmarksAndHeadings("biol110/w1/1.1");
    await click("#btn-lesson-hub");
    test(await page.evaluate(new Function(`
      ${contrastHelper}
      const readMap = document.querySelector(".crumb a.read-map, .rail .read-map");
      const treeCur = document.querySelector(".tree .cur a");
      const treeBefore = treeCur ? getComputedStyle(treeCur, "::before") : null;
      const noTreeBar = !treeBefore || treeBefore.content === "none" || parseFloat(treeBefore.width || "0") === 0;
      const gold = document.querySelector(".bo-gold");
      const noGoldBar = !gold || parseFloat(getComputedStyle(gold).borderLeftWidth) <= 1.5;
      const toggle = document.querySelector('[data-gl-toggle][aria-pressed="true"]');
      // color-mix 的计算值可为 color(srgb ...)，由浏览器归一化成实际像素。
      const pixel = document.createElement("canvas").getContext("2d");
      if (toggle) {
        pixel.fillStyle = getComputedStyle(toggle).backgroundColor;
        pixel.fillRect(0, 0, 1, 1);
      }
      const toggleBg = toggle && pixel.getImageData(0, 0, 1, 1).data;
      // 白昼态强调青绿：G/B 不应是红橙（R 显著大于 G 且 G < 100）
      const notCrimson = toggleBg && toggleBg[3] > 0 && !(toggleBg[0] > 180 && toggleBg[1] < 95);
      const enEl = document.querySelector("main > .en");
      const enCr = enEl ? elContrast(enEl) : 5;
      const examTag = document.querySelector("span.gl-scope.is-exam");
      const examCr = examTag ? elContrast(examTag) : 5;
      const vcore = document.querySelector(".bo-vcore");
      const vcoreOk = !vcore || parseFloat(getComputedStyle(vcore).fontSize) >= 11;
      return readMap && readMap.getBoundingClientRect().height >= 23.5 &&
        noTreeBar && noGoldBar && notCrimson && enCr >= 4.5 && examCr >= 4.5 && vcoreOk;
    `)), "学案白昼态触控高度、抽屉/金句去竖条、双语开关色相或对比度不达标");

    // 切到 rose 夜读验证 --ink2 与全局搜索 placeholder 对比度 >= 4.5:1
    await page.evaluate(() => {
      document.body.classList.add("xa-night");
      document.documentElement.dataset.theme = "night";
      document.documentElement.dataset.palette = "rose";
    });
    await click("[data-open-search]");
    await page.waitForSelector(".gs-head input");
    test(await page.evaluate(new Function(`
      ${contrastHelper}
      const kbd = document.querySelector(".site-kbd");
      const kbdCr = kbd ? elContrast(kbd) : 5;
      const inp = document.querySelector(".gs-head input");
      const phCr = inp ? elContrast(inp, "::placeholder") : 5;
      return kbdCr >= 4.5 && phCr >= 4.5;
    `)), "rose 夜读 --ink2 或全局搜索 placeholder 对比度低于 4.5:1");
    await page.keyboard.press("Escape");

    // 学案手机 390px：.gl-anchor / .gl-close / .stamp-btn 触控与对齐、吸顶阶段条贴合顶栏
    await page.setViewportSize(phone);
    await go("courses/biol110/w1/1.1/index.html");
    await page.waitForSelector("#lesson-blocks");
    const glAnchor = page.locator("#lesson-blocks .gl-anchor").first();
    await glAnchor.scrollIntoViewIfNeeded();
    await glAnchor.click();
    await page.waitForSelector(".term-popup:modal .term-close");
    test(await page.evaluate(() => {
      const popupClose = document.querySelector(".term-popup:modal .term-close");
      const glClose = document.querySelector(".gl-close");
      const glCloseMinH = glClose ? parseFloat(getComputedStyle(glClose).minHeight) : 34;
      const a = document.querySelector("#lesson-blocks .gl-anchor");
      const bar = document.querySelector(".mob-stage-bar");
      const topbarH = document.querySelector(".site-bar")?.getBoundingClientRect().height || 50;
      const barTop = bar ? parseFloat(getComputedStyle(bar).top) : topbarH;
      const stampBtns = [...document.querySelectorAll(".drill-item .stamp-btn")];
      const firstDrill = document.querySelector(".drill-item");
      const lastStamp = firstDrill?.querySelector(".stamp-group .stamp-btn:last-child");
      const opt = firstDrill?.querySelector(".drill-opt");
      const stampAligned = !lastStamp || !opt ||
        Math.abs(lastStamp.getBoundingClientRect().right - opt.getBoundingClientRect().right) <= 1.2;
      const stampTall = !stampBtns.length || stampBtns[0].getBoundingClientRect().height >= 32;
      return popupClose.getBoundingClientRect().height >= 28 &&
        glCloseMinH >= 34 &&
        a.getBoundingClientRect().height >= 23.5 &&
        Math.abs(barTop - topbarH) <= 1 && stampAligned && stampTall;
    }), "学案手机 390px 触控高度、吸顶进度条位置或印章右缘对齐不达标");
    await page.keyboard.press("Escape");

    // 4. 词典手机 390px：零左侧粗竖条、单一清除按钮 >= 36px、触控热区 >= 24/32px
    await go("courses/biol110/glossary.html");
    await checkLandmarksAndHeadings("biol110/glossary.html");
    await page.fill("#glp-q", "DNA");
    await click(".filter-trigger");
    test(await page.evaluate(() => {
      const warn = document.querySelector(".glp-warn");
      const noWarnBar = !warn || parseFloat(getComputedStyle(warn).borderLeftWidth) <= 1.5;
      const tierBtn = document.querySelector("#glp-tier-seg button");
      const icoBtn = document.querySelector(".glp-ico-btn");
      const secLink = document.querySelector(".glp-sec-link");
      const clearBtn = document.querySelector("#glp-clear");
      const tierTag = document.querySelector(".glp-tier.is-core");
      const hasCancelHide = [...document.styleSheets].some(ss => {
        try { return [...ss.cssRules].some(r => /webkit-search-cancel-button/.test(r.cssText) && /display:\s*none/.test(r.cssText)); }
        catch { return false; }
      });
      return noWarnBar && hasCancelHide &&
        clearBtn.getBoundingClientRect().height >= 35 &&
        tierBtn.getBoundingClientRect().height >= 32 &&
        (!icoBtn || icoBtn.getBoundingClientRect().height >= 32) &&
        (!secLink || secLink.getBoundingClientRect().height >= 24) &&
        (!tierTag || parseFloat(getComputedStyle(tierTag).fontSize) >= 11) &&
        document.documentElement.scrollWidth <= innerWidth;
    }), "词典 390px 左侧竖条、单清除按钮、触控高度或字号不达标");

    // 5. CS 201 期末冲刺（桌面 1440px + 手机 390px）：单行导航、共心圆角、代码行号与注释对比度 >= 4.5:1、触控热区
    await page.setViewportSize({ width: 1440, height: 900 });
    await go("courses/cs201/exam-final.html");
    await checkLandmarksAndHeadings("cs201/exam-final.html");
    test(await page.evaluate(new Function(`
      ${contrastHelper}
      const tabs = [...document.querySelectorAll("#arena-tabs button")];
      const singleRow = tabs.length >= 4 && tabs.every(b => Math.abs(b.offsetTop - tabs[0].offsetTop) <= 1);
      const navBar = document.querySelector(".arena-nav-bar");
      const tabsBox = document.querySelector("#arena-tabs");
      const outerR = parseFloat(getComputedStyle(navBar).borderTopLeftRadius);
      const pad = parseFloat(getComputedStyle(navBar).paddingTop);
      const innerR = parseFloat(getComputedStyle(tabsBox).borderTopLeftRadius);
      const concentric = Math.abs((outerR - pad) - innerR) <= 1;
      const cbNo = document.querySelector(".cb-no");
      const tkCm = document.querySelector(".tk-cm");
      const tkFn = document.querySelector(".tk-fn");
      const crOk = (!cbNo || elContrast(cbNo) >= 4.5) && (!tkCm || elContrast(tkCm) >= 4.5) && (!tkFn || elContrast(tkFn) >= 4.5);
      return singleRow && concentric && crOk;
    `)), "CS 201 期末冲刺桌面单行导航、共心圆角或代码对比度不达标");

    await page.setViewportSize(phone);
    await go("courses/cs201/exam-final.html");
    test(await page.evaluate(() => {
      const ws = document.querySelector(".wall-sec");
      const cr = document.querySelector(".ea-crumb a");
      return (!ws || ws.getBoundingClientRect().height >= 24) &&
        (!cr || cr.getBoundingClientRect().height >= 24) &&
        document.documentElement.scrollWidth <= innerWidth;
    }), "冲刺页 390px 触控高度或横向溢出异常");

    // 6. 复盘台（解锁新卡态）：三处计数口径统一且手机端不孤行折行
    await page.evaluate(() => {
      localStorage.clear();
      window.LearnStore.upsertNode("biol110::node-themes-inquiry", { status: "learning" });
    });
    await go("review.html");
    await checkLandmarksAndHeadings("review.html");
    await click('[data-rv-mode="memory"]');
    await click(".filter-trigger");
    test(await page.evaluate(() => {
      const kpi = document.querySelector("#kpi-mem")?.textContent.trim();
      const sub = document.querySelector("#kpi-mem-sub")?.textContent.trim() || "";
      const tot = document.querySelector("#rv-mem-total")?.textContent.trim();
      const rem = document.querySelector(".mem-remaining")?.textContent.trim() || "";
      const chip = document.querySelector(".rv-seg.is-sm button");
      const modeBtns = [...document.querySelectorAll("#rv-mode-seg button")];
      const noOrphan = modeBtns.length === 4 && modeBtns.every(b => b.getBoundingClientRect().height >= 34);
      return kpi === "0" && sub.includes("15") && tot === "到期 0　新卡 15" &&
        rem.includes("本轮队列 15 张") && rem.includes("到期 0") && rem.includes("新卡 15") &&
        !rem.includes("待复习") && (!chip || chip.getBoundingClientRect().height >= 32) && noOrphan &&
        document.documentElement.scrollWidth <= innerWidth;
    }), "复盘台三处计数口径或 390px 触控排布异常");

    // 7. 设置页：非法 JSON 触发警示色 Toast + role="alert" + 恢复建议、侧栏与色盘预览对比度 >= 4.5:1
    await page.setViewportSize({ width: 1440, height: 900 });
    await go("settings.html");
    await checkLandmarksAndHeadings("settings.html");
    test(await page.evaluate(new Function(`
      ${contrastHelper}
      const sub = document.querySelector(".set-nav-sub");
      const subCr = sub ? elContrast(sub) : 5;
      const codeSpans = [...document.querySelectorAll(".pal-mini-code span")].slice(0, 12);
      const codeOk = codeSpans.every(s => elContrast(s) >= 4.5);
      return subCr >= 4.5 && codeOk;
    `)), "设置页侧栏副文字或色盘代码预览对比度低于 4.5:1");

    await click('[data-tab="data"]');
    await page.fill("#set-json-io", "{invalid json");
    await waitForBackupImport(page);
    test(await page.evaluate(() => {
      const toast = document.querySelector(".lab-toast");
      const res = document.querySelector("#import-result");
      return toast && toast.classList.contains("is-error") && toast.getAttribute("role") === "alert" &&
        res && res.classList.contains("is-error") && res.getAttribute("role") === "alert" &&
        /JSON 语法/.test(res.textContent) && toast.textContent.trim() === res.textContent.trim();
    }), "设置页非法 JSON 未触发警示态 Toast 或 role=alert");

    await page.fill("#set-json-io", '{"unrelated": 1}');
    await waitForBackupImport(page);
    test(await page.evaluate(() => {
      const res = document.querySelector("#import-result");
      return res && res.classList.contains("is-error") && res.getAttribute("role") === "alert" &&
        /备份字段/.test(res.textContent);
    }), "设置页未区分缺失备份字段错误");

    test(!notFound.length, "存在 404 资源请求: " + notFound.join(", "));
    console.log("  M17 对比度、触控对齐、无竖条、计数统一、错误警示与无 404 回归");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

// 复用 M18 的临时服务器，独立构建单课站点，避免跨课复盘数据掩盖文案泄漏。
async function verifyM20(ctx, tmpRoot, privSiteDir, privUrl, test) {
  const hub = path.join(tmpRoot, "spine-hub");
  const site = path.join(privSiteDir, "spine");
  const fixture = writeSpineFixture(hub);
  await promisify(execFile)(process.execPath,
    [path.join(ROOT, "src", "build.mjs"), "--include-private", "learn-with-ai", "--out-dir", site, "--hub", hub],
    { cwd: ROOT });
  const root = privUrl + "/spine", course = root + "/courses/learn-with-ai";
  for (const width of [1440, 390]) {
    const page = await ctx.newPage();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto(course + "/index.html");
    if (await page.locator("#pane-ledger").isVisible()) await page.locator('[data-am="atlas"]').click();
    await mapReady(page);
    const map = await page.evaluate(() => {
      const m = window.__learnSkillMap;
      return [m.groups.length, m.groups[0].count, m.nodes.length, m.edges.map(e => e.label)];
    });
    test(isDeepStrictEqual(map, [6, "尚待沉淀", 3, ["衡量命中率"]]), "M20 课程分组或因果连线异常 " + JSON.stringify(map));
    await page.goto(course + "/ch2/2.1/index.html");
    if (await page.locator("#mv-scroll").getAttribute("data-read-mode") !== "starmap") {
      await page.locator('[data-read-to="starmap"]').click();
    }
    await lessonReady(page);
    const labels = await page.evaluate(() => window.__learnLessonMap.edges.filter(e => e.label).map(e => e.label));
    test(isDeepStrictEqual(labels, fixture.lessonEdges.map(e => e.label)), "M20 节内过渡标签异常");
    await page.locator('[data-read-to="scroll"]').click();
    const authority = await page.locator(".lesson-authority").innerText();
    test(["工程社区常用", "示例手册", "Cache", "每年复核", "说明实际测量条件"].every(t => authority.includes(t)), "M20 权威性信息不全");
    const toggle = page.locator(".history-toggle");
    const fold = page.locator(".history-fold");
    test(await page.locator(".history-table").first().locator("tbody tr").count() === 2 &&
      await fold.evaluate(el => el.offsetHeight === 0 && getComputedStyle(el).transitionProperty.includes("grid-template-rows")),
      "M20 表格应默认展示两条并复用平滑折叠");
    await toggle.click();
    await page.waitForFunction(() => {
      const el = document.querySelector(".history-fold");
      return el.offsetHeight > 0 && el.offsetHeight >= el.firstElementChild.scrollHeight - 1;
    });
    test(await toggle.getAttribute("aria-expanded") === "true", "M20 展开状态错误");
    await toggle.press("Enter");
    await page.waitForFunction(() => document.querySelector(".history-fold").offsetHeight === 0);
    await page.emulateMedia({ media: "print" });
    test(await fold.evaluate(el => el.offsetHeight > 0) && !await toggle.isVisible(), "M20 打印未展开历史");
    await page.emulateMedia({ media: "screen" });
    test(await page.locator("[data-bo-tab]").count() === 3, "M20 英语标签缺失");
    for (const key of ["chunks", "write", "vocab"]) {
      await page.locator(`[data-bo-tab="${key}"]`).click();
      await page.locator(`[data-bo-pane="${key}"].is-on`).waitFor();
    }
    test(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "M20 学案横向溢出");
    await page.locator(".bo-dict-link").click();
    await page.waitForURL(course + "/glossary.html");
    await page.locator("#term-cache").waitFor();
    test(!(await page.content()).includes("生物"), "M20 词典出现跨学科文案");
    await page.close();
  }
  const page = await ctx.newPage();
  await page.goto(root + "/review.html");
  const html = await page.content();
  test(!html.includes("生物") && ["核心工程英语术语", "工程英语高频词块", "工程术语「", "用英文工程表达写出", "::term-cache", "::chunk-cache-results"]
    .every(t => html.includes(t)), "M20 单课复盘标签、提示语或稳定键错误");
  console.log("  M20 六环节、权威性、历史折展与打印、节内过渡、英语训练和复盘");
}

async function verifyM18(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  ctx.setDefaultTimeout(15000);
  ctx.setDefaultNavigationTimeout(45000);
  const errors = [];
  const notFound = [];
  ctx.on("page", p => {
    p.on("pageerror", err => errors.push(err.message));
    p.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    p.on("response", res => { if (res.status() === 404) notFound.push(res.url()); });
  });
  const test = (ok, msg) => check(engine, ok, "M18 " + msg);
  const page = await ctx.newPage();
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), `learn-m18-e2e-${engine}-`));
  const hubDir = path.join(tmpRoot, "hub");
  const privSiteDir = path.join(tmpRoot, "site");
  let privServer = null;

  try {
    // 1. 验证公开 _site/ 首页仅包含 4 门公开课，零私有分组与零 learn-with-ai 痕迹
    await page.goto(baseUrl + "/index.html");
    const pubHome = await page.evaluate(() => {
      const courseIds = [...document.querySelectorAll(".v-pill[data-cid]")].map(el => el.dataset.cid);
      const bands = [...document.querySelectorAll("[data-band]")].map(el => ({
        id: el.getAttribute("data-band"),
        text: el.textContent.trim(),
      }));
      const html = document.documentElement.outerHTML;
      return {
        courseIds,
        hasPrivateBand: bands.some(b => b.id === "private" || b.text.includes("本地私有")),
        hasPrivateLeak: /learn-with-ai|local_private|仅本地可见/i.test(html),
      };
    });
    test(pubHome.courseIds.length === 4 && !pubHome.courseIds.includes("learn-with-ai"),
      "公开首页课程数量异常: " + JSON.stringify(pubHome.courseIds));
    test(!pubHome.hasPrivateBand, "公开首页不应显示本地私有分组");
    test(!pubHome.hasPrivateLeak, "公开首页 HTML 存在私有标识或角标泄漏");

    // 2. 验证公开 settings.html 导出备份默认过滤私有课程键
    await page.goto(baseUrl + "/settings.html");
    await page.evaluate(() => {
      const mem = JSON.parse(localStorage.getItem("learn.memory.v1") || "{}");
      mem["learn-with-ai/ch1/1.1::concept-progressive-disclosure-core"] = {
        key: "learn-with-ai/ch1/1.1::concept-progressive-disclosure-core",
        courseId: "learn-with-ai", grade: "good", reps: 1, ease: 2.5, intervalDays: 1,
        dueAt: Date.now() + 86400000, updatedAt: Date.now(),
      };
      localStorage.setItem("learn.memory.v1", JSON.stringify(mem));
      const nodes = JSON.parse(localStorage.getItem("learn.nodes.v1") || "{}");
      nodes["learn-with-ai::node-progressive-disclosure"] = {
        key: "learn-with-ai::node-progressive-disclosure", courseId: "learn-with-ai",
        nodeId: "progressive-disclosure", status: "learning", completedBlocks: ["intuition"],
        visitedAt: Date.now(), updatedAt: Date.now(),
      };
      localStorage.setItem("learn.nodes.v1", JSON.stringify(nodes));
    });
    await page.locator('[data-tab="data"]').click();
    await page.locator("#btn-json-export").click();
    const exportedPublicJson = await page.inputValue("#set-json-io");
    test(exportedPublicJson.length > 20 && !exportedPublicJson.includes("learn-with-ai"),
      "公开模式设置页导出备份未过滤 learn-with-ai 私有记录");

    // 3. 用隔离临时目录与固定测试数据构建临时 _local_private 站点（含精写开放叙事样板 + 草稿样板）
    const conceptsDir = path.join(hubDir, "curated-course", "concepts");
    const lessonsDir = path.join(hubDir, "curated-course", "lessons");
    fs.mkdirSync(conceptsDir, { recursive: true });
    fs.mkdirSync(lessonsDir, { recursive: true });
    const fixtureLedger = {
      version: 1,
      course_id: "learn-with-ai",
      course_title: "Learn with AI",
      visibility_default: "local_private",
      updated_at: "2026-12-30T12:00:00+08:00",
      concepts: {
        "progressive-disclosure": {
          id: "progressive-disclosure",
          name: "渐进式披露（Progressive Disclosure）",
          domain: "ai-engineering",
          stage: "applied",
          exposures: 2,
          seen_contexts: ["Workflow-RSI", "Learn"],
          last_taught: "2026-12-30",
          visibility: "local_private",
          summary: "先把高频检索压成极小索引，再按需读取详细正文。",
          note_ids: ["NOTE-20261230030001-aa11bb", "NOTE-20261230040001-cc22dd"],
        },
        "blackboard-pattern": {
          id: "blackboard-pattern",
          name: "黑板模式（Blackboard Pattern）",
          domain: "agent-orchestration",
          stage: "introduced",
          exposures: 1,
          seen_contexts: ["Workflow-RSI"],
          last_taught: "2026-12-30",
          visibility: "local_private",
          summary: "多个代理共同读写同一份结构化知识区，减少网状传话。",
          note_ids: ["NOTE-20261230031001-ee33ff"],
        },
        "single-writer-isolation": {
          id: "single-writer-isolation",
          name: "单一写入者与隔离分支（Single-Writer Isolation）",
          domain: "dev-workflow",
          stage: "introduced",
          exposures: 1,
          seen_contexts: ["Learn"],
          last_taught: "2026-12-30",
          visibility: "local_private",
          summary: "共享主线仅保留单一合入通道，其他改动在隔离工作树准备。",
          note_ids: ["NOTE-20261230032001-112233"],
        },
      },
    };
    fs.writeFileSync(path.join(hubDir, "concept-ledger.json"), JSON.stringify(fixtureLedger, null, 2) + "\n", "utf8");
    fs.writeFileSync(
      path.join(conceptsDir, "progressive-disclosure.md"),
      [
        "# 渐进式披露（Progressive Disclosure）",
        "",
        "## 核心工程直觉",
        "先把高频检索压成极小索引，再按需读取详细正文。",
        "",
        "## 跨项目真实案例演进",
        "",
        "### 案例（Workflow-RSI · 2026-12-30 · NOTE-20261230030001-aa11bb）",
        "- 场景：建立轻索引层",
        "- 经过：按关键词只返回概念掌握阶段，避免一次灌入整门课。",
        "- 要点：先把高频检索压成极小索引，再按需读取详细正文。",
        "",
        "### 案例（Learn · 2026-12-30 · NOTE-20261230040001-cc22dd）",
        "- 场景：在 MCP 协议层裁剪输出字段",
        "- 经过：限制 query_concepts 仅返回极简字段，保证上下文可控。",
        "- 要点：在接口层强制限制字段，比人工约定更可靠。",
      ].join("\n") + "\n",
      "utf8"
    );
    fs.writeFileSync(
      path.join(conceptsDir, "blackboard-pattern.md"),
      "# 黑板模式（Blackboard Pattern）\n\n## 核心工程直觉\n多个代理共同读写同一份结构化知识区，减少网状传话。\n",
      "utf8"
    );
    fs.writeFileSync(
      path.join(conceptsDir, "single-writer-isolation.md"),
      "# 单一写入者与隔离分支（Single-Writer Isolation）\n\n## 核心工程直觉\n共享主线仅保留单一合入通道，其他改动在隔离工作树准备。\n",
      "utf8"
    );
    const fixtureAuthoredLesson = {
      meta: {
        layout: "open",
        title: "黑板模式与单一写入者：多代理共享事实的边界",
        titleEn: "Blackboard Pattern & Single-Writer Boundary",
        dek: "为什么不能让十个会话直接改写同一份共享文档？通过公共黑板、单一写入者与拉取提炼厘清边界。",
        minutes: 16,
        drills: 2,
        prereq: "基础 Python（字典、列表与文件读写）",
      },
      blocks: [
        {
          type: "narrative",
          label: "01 · 先理解痛点",
          title: "为什么多会话直接推送很快失控？",
          paragraphs: [
            {
              text: "多窗口协作时，如果每个代理都直接修改同一个全局字典 `config`，很快会产生覆盖冲突。此时需要一块结构清晰的 {{blackboard}}，由单一职责方定期整理。",
              glosses: [
                {
                  key: "blackboard",
                  inline: "公共黑板（Blackboard）",
                  label: "黑板模式：共享唯一透明真相源",
                  body: "各模块不再两两私下传话，而是共同面对一块字段清晰的结构化共享区，按需查阅已确认的长期规则。",
                },
              ],
            },
            {
              text: "配合 {{singleWriter}} 纪律，业务窗口专注干活且仅读取黑板，只由唯一管理方低频审核写入。",
              glosses: [
                {
                  key: "singleWriter",
                  inline: "单一写入者（Single Writer）",
                  label: "单一写入者：把修改权收归唯一把关角色",
                  body: "高价值共享资源只允许唯一把关角色更新，其他会话只读真相或投递线索，消除并发覆盖与风格漂移。",
                },
              ],
            },
          ],
          curiosities: [
            {
              q: "多问一句：既然原始聊天记录都在硬盘里，为什么还要维护黑板？",
              a: "原始记录混杂大量试错与过时草稿，直接塞入上下文既消耗额度又误导模型；黑板只保留高密度长期结论。",
            },
          ],
        },
        {
          type: "diagram",
          label: "01B · 架构对照图",
          title: "业务只读与单一写入者拉取路径（点击节点查看机制）",
          nodes: [
            { id: "workers", col: 0, row: 0, title: "业务会话", sub: "仅读取黑板", tone: "accent", detail: "业务代理只读公共黑板，避免并发改写。" },
            { id: "curator", col: 1, row: 0, title: "单一管理方", sub: "低频拉取提炼", tone: "warn", detail: "按周期筛出高信号线索并归并去噪。" },
            { id: "board", col: 2, row: 0, title: "公共黑板", sub: "唯一长期真相", tone: "accent", detail: "保持精简与高信噪比，只留会影响未来决策的规则。" },
          ],
          edges: [
            { from: "workers", to: "curator", label: "高信号线索" },
            { from: "curator", to: "board", label: "唯一写入" },
            { from: "board", to: "workers", label: "按需只读" },
          ],
        },
        {
          type: "table",
          label: "02 · 三层存储速查",
          title: "原始历史、事件索引与公共黑板边界",
          head: ["存储层级", "存放内容", "写入主体"],
          rows: [
            ["原始历史", "完整会话与工具输出", "客户端自动记录"],
            ["公共黑板", "确认架构决策与边界规则", "单一管理方审核写入"],
          ],
        },
        {
          type: "drill",
          label: "03 · 工程判断自测",
          title: "检验你能否在多代理场景划分黑板边界",
          items: [
            {
              q: "开放三个业务窗口同时直接写入公共黑板，最先暴露什么风险？",
              a: "会立刻暴露并发写入覆盖和过程流水噪音稀释核心决策两类风险。",
            },
            {
              q: "为什么旧决策失效时标记为已替代，而不是直接删光历史？",
              a: "标记已替代并移出活跃索引，既能保住演变线索避免反复踩坑，又能控住活跃篇幅。",
            },
          ],
        },
        {
          type: "recap",
          label: "04 · 动手前核对",
          title: "用好黑板模式的 2 条准则",
          items: [
            "黑板只保存经过筛选的长期决策与边界，不推送日常过程流水。",
            "坚持单一写入者与低频拉取提炼，过时条目及时标记为已替代。",
          ],
        },
      ],
      memory: [
        {
          key: "concept-blackboard-pattern-core",
          tag: "多代理架构核心概念",
          prompt: "为什么多代理协作要用公共黑板替代两两传话？",
          answer: "公共黑板提供唯一透明的高密度真相源，避免两两传话造成信息失真。",
          blockIndex: 0,
        },
        {
          key: "concept-blackboard-pattern-pull",
          tag: "黑板治理机制",
          prompt: "为什么黑板优先采用单一写入者配合拉取提炼？",
          answer: "避免多窗口并发覆盖与过程噪音稀释，保持长期规则的高信噪比。",
          blockIndex: 2,
        },
      ],
    };
    fs.writeFileSync(
      path.join(lessonsDir, "blackboard-pattern.json"),
      JSON.stringify(fixtureAuthoredLesson, null, 2) + "\n",
      "utf8"
    );

    const execFileAsync = promisify(execFile);
    await execFileAsync(
      process.execPath,
      [path.join(ROOT, "src", "build.mjs"), "--include-private", "--out-dir", privSiteDir, "--hub", hubDir],
      { cwd: ROOT }
    );

    const privUrl = await new Promise((resolve) => {
      privServer = http.createServer((req, res) => {
        const cleanUrl = (req.url || "/").split("?")[0].split("#")[0];
        let rel = decodeURIComponent(cleanUrl).replace(/^\/+/, "");
        if (!rel || rel.endsWith("/")) rel += "index.html";
        const filePath = path.resolve(privSiteDir, rel);
        if (rel === "favicon.ico" && !fs.existsSync(filePath)) {
          res.writeHead(204);
          res.end();
          return;
        }
        if (!filePath.startsWith(privSiteDir + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          res.writeHead(404);
          res.end("Not Found");
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
        fs.createReadStream(filePath).pipe(res);
      });
      privServer.listen(0, "127.0.0.1", () => {
        resolve(`http://127.0.0.1:${privServer.address().port}`);
      });
    });

    // 4. 私有预览首页：桌面 1440x900 与手机 390x844
    await page.goto(privUrl + "/index.html");
    const deskHome = await page.evaluate(() => {
      const cids = [...document.querySelectorAll(".v-pill[data-cid]")].map(el => el.dataset.cid);
      const privBand = document.querySelector('[data-band="private"]');
      const privBadges = [...document.querySelectorAll(".private-pill")].map(el => el.textContent.trim());
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      return {
        cids,
        hasPrivateBand: !!privBand && privBand.textContent.includes("本地私有"),
        hasBadge: privBadges.includes("仅本地可见"),
        overflow,
      };
    });
    test(deskHome.cids.length === 5 && deskHome.cids.includes("learn-with-ai"),
      "私有首页未并列展示 4 门公开课与 Learn with AI: " + JSON.stringify(deskHome.cids));
    test(deskHome.hasPrivateBand && deskHome.hasBadge, "私有首页桌面缺少「本地私有」分组或「仅本地可见」角标");
    test(deskHome.overflow <= 1, "私有首页桌面存在水平溢出: " + deskHome.overflow);

    await page.locator('[data-band="private"]').click();
    const afterBand = await page.evaluate(() => ({
      title: document.querySelector(".ex-title")?.textContent.trim(),
      badge: document.querySelector(".ex-meta-row .private-pill")?.textContent.trim(),
    }));
    test(afterBand.title === "Learn with AI" && afterBand.badge === "仅本地可见",
      "切换本地私有分组后展台未显示 Learn with AI 与仅本地可见角标");

    await page.locator('[data-view="c"]').click();
    const wallOk = await page.evaluate(() => {
      const box = document.querySelector('.folder-box[data-open-folder="private"]');
      return !!box && box.textContent.includes("本地私有") && box.textContent.includes("仅本地可见");
    });
    test(wallOk, "私有首页文件夹墙缺少本地私有档案盒与仅本地可见角标");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(privUrl + "/index.html");
    const mobHome = await page.evaluate(() => {
      const privBand = document.querySelector('[data-band="private"]');
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      const badge = document.querySelector('.v-pill[data-cid="learn-with-ai"] .private-pill');
      return {
        hasPrivateBand: !!privBand && privBand.textContent.includes("本地私有"),
        hasBadge: !!badge && badge.textContent.trim() === "仅本地可见",
        overflow,
      };
    });
    test(mobHome.hasPrivateBand && mobHome.hasBadge, "私有首页手机端缺少本地私有分组或角标");
    test(mobHome.overflow <= 1, "私有首页手机端存在水平溢出: " + mobHome.overflow);

    // 5. Learn with AI 课程星图（节点绘制、点击预览、切换周次与知识树）
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(privUrl + "/courses/learn-with-ai/index.html");
    await mapReady(page);
    const mapState = await page.evaluate(() => {
      const m = window.__learnSkillMap;
      const canvas = document.querySelector("#skill-map-host canvas");
      const badge = document.querySelector(".cp-private-badge")?.textContent.trim();
      const firstId = m?.nodes?.[0]?.id || "";
      const rect = firstId ? m.getNodeRect(firstId) : null;
      return {
        nodeCount: m?.nodes?.length || 0,
        edgeCount: m?.edges?.length || 0,
        canvasOk: !!canvas && canvas.width > 0 && canvas.height > 0,
        badge,
        firstId,
        rect,
      };
    });
    test(mapState.nodeCount === 3 && mapState.edgeCount >= 2 && mapState.canvasOk,
      "Learn with AI 星图节点、连线或画布异常: " + JSON.stringify(mapState));
    test(mapState.badge === "仅本地可见", "Learn with AI 课程主页缺少仅本地可见角标");

    if (mapState.rect) {
      await page.mouse.click(mapState.rect.x + mapState.rect.width / 2, mapState.rect.y + mapState.rect.height / 2);
      await page.waitForSelector("#skill-map-host .sm-preview.sm-visible");
      const previewOk = await page.evaluate(() => {
        const pv = document.querySelector("#skill-map-host .sm-preview.sm-visible");
        return !!pv && !!pv.querySelector(".sm-open");
      });
      test(previewOk, "点击 Learn with AI 星图节点后未展示预览与进入链接");
    }

    await page.locator('#cp-view-switch [data-mode="tree"]').click();
    await mapReady(page);
    await page.locator('#cp-view-switch [data-mode="week"]').click();
    await mapReady(page);

    // 6. 精写开放叙事学案页（桌面 1440x900 节内星图/顺读切换 + gloss + curiosities + diagram + drill + recap）
    await page.goto(privUrl + "/courses/learn-with-ai/ch2/2.1/index.html");
    await lessonReady(page);
    const mapInit = await page.evaluate(() => ({
      mode: document.getElementById("mv-scroll")?.dataset.readMode || "",
      nodeCount: window.__learnLessonMap?.nodes?.length || 0,
      isOpenLayout: document.body.classList.contains("is-open-layout"),
    }));
    test(mapInit.isOpenLayout && mapInit.mode === "starmap" && mapInit.nodeCount === 4,
      "精写开放叙事学案节内星图初始化异常: " + JSON.stringify(mapInit));

    await lessonCard(page, 0).click();
    await page.waitForFunction(() => document.getElementById("mv-scroll")?.dataset.readMode === "node");
    const focusVisible = await page.evaluate(() =>
      [...document.querySelectorAll("#lesson-blocks > .edge-unit")].filter(u => !u.classList.contains("is-read-hidden")).length
    );
    test(focusVisible === 2, "点击 01/01B 节内星图块组后精读应展示 2 个原块，实测=" + focusVisible);
    await page.locator("[data-read-close]").click();
    await lessonReady(page);

    await page.locator('[data-read-to="scroll"]').click();
    await page.waitForFunction(() => document.getElementById("mv-scroll")?.dataset.readMode === "scroll");

    const openCheck = await page.evaluate(() => {
      const legacyCount = document.querySelectorAll("#lesson-blocks .tip, #lesson-blocks ol.steps").length;
      const narrativeCount = document.querySelectorAll("#lesson-blocks .on-sec").length;
      const inlineCode = [...document.querySelectorAll("#lesson-blocks code.ic")].map(el => el.textContent.trim());
      const recapItems = document.querySelectorAll("#lesson-blocks .card.recap li").length;
      const text = document.querySelector("#lesson-blocks")?.innerText || "";
      const leakedMd = /\*\*.+?\*\*|`[^`\n]+`/.test(text);
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      return { legacyCount, narrativeCount, inlineCode, recapItems, leakedMd, overflow };
    });
    test(openCheck.narrativeCount >= 1 && openCheck.legacyCount === 0, "精写学案应为开放叙事且无古早厚框块: " + JSON.stringify(openCheck));
    test(openCheck.inlineCode.includes("config"), "精写学案行内代码 `config` 未正确渲染: " + JSON.stringify(openCheck.inlineCode));
    test(openCheck.recapItems >= 2, "精写学案 recap 要点数量异常: " + openCheck.recapItems);
    test(!openCheck.leakedMd, "精写学案存在 Markdown 语法泄漏");
    test(openCheck.overflow <= 1, "精写学案桌面端存在水平溢出: " + openCheck.overflow);

    // 行内 gloss 点击展开
    await page.locator("[data-gl-key]").first().click();
    await page.waitForSelector("dialog.term-popup.is-visible");
    const glossBody = await page.locator("dialog.term-popup.is-visible").innerText();
    test(glossBody.includes("黑板模式"), "点击行内 gloss 未展示释义浮层内容");
    await page.locator("dialog.term-popup.is-visible .term-close").click();
    await page.waitForFunction(() => !document.querySelector("dialog.term-popup"));

    // 多问一句 curiosities 折叠展开
    const curBtn = page.locator("[data-on-fold-btn]").first();
    await curBtn.click();
    const curOpen = await curBtn.evaluate(b => b.getAttribute("aria-expanded") === "true" && b.closest("[data-on-fold]")?.classList.contains("is-open"));
    test(curOpen, "点击多问一句未能展开补充内容");

    // diagram 节点点击查看机制详情
    await page.locator("[data-dg-node]").first().click();
    const dgOpen = await page.evaluate(() => {
      const fold = document.querySelector("[data-dg-fold]");
      const detail = document.querySelector("[data-dg-detail]")?.innerText.trim() || "";
      return !!fold && fold.classList.contains("is-open") && detail.length > 6;
    });
    test(dgOpen, "点击 diagram 节点未展开机制详情");

    // drill 自测展开答案
    const drillBtn = page.locator("[data-drill-ans-btn]").first();
    await drillBtn.click();
    const drillOpen = await drillBtn.evaluate(b => b.getAttribute("aria-expanded") === "true" && b.closest("[data-drill-ans]")?.classList.contains("is-open"));
    test(drillOpen, "点击 drill 核对答案未能展开解析");

    // 切回节内星图
    await page.locator('[data-read-to="starmap"]').click();
    await lessonReady(page);

    // 6b. 手机 390x844 精写学案交互实测（默认顺读 + gloss 底抽屉 + curiosities + diagram + drill + 零横滚）
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(privUrl + "/courses/learn-with-ai/ch2/2.1/index.html");
    await page.waitForFunction(() => document.getElementById("mv-scroll")?.dataset.readMode === "scroll");
    await page.locator("[data-gl-key]").first().click();
    await page.waitForSelector("dialog.term-popup.is-visible");
    await page.locator("dialog.term-popup.is-visible .term-close").click();
    await page.waitForFunction(() => !document.querySelector("dialog.term-popup"));
    await page.locator("[data-on-fold-btn]").first().click();
    await page.locator("[data-dg-node]").first().click();
    await page.locator("[data-drill-ans-btn]").first().click();
    const mobLesson = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      leakedMd: /\*\*.+?\*\*|`[^`\n]+`/.test(document.querySelector("#lesson-blocks")?.innerText || ""),
      dgOpen: !!document.querySelector("[data-dg-fold].is-open"),
      drillOpen: !!document.querySelector("[data-drill-ans].is-open"),
    }));
    test(mobLesson.dgOpen && mobLesson.drillOpen, "手机 390px 精写学案 diagram 或 drill 交互失败: " + JSON.stringify(mobLesson));
    test(!mobLesson.leakedMd && mobLesson.overflow <= 1, "手机 390px 精写学案存在 Markdown 泄漏或横向溢出: " + JSON.stringify(mobLesson));

    // 6c. 尚未精写的草稿概念页（极简开放叙事 + 草稿提示 + 无旧厚框卡片）
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(privUrl + "/courses/learn-with-ai/ch1/1.1/index.html");
    await page.waitForSelector("#mv-scroll");
    const draftMode = await page.evaluate(() => document.getElementById("mv-scroll")?.dataset.readMode || "");
    if (draftMode !== "scroll") {
      await lessonReady(page);
      await page.locator('[data-read-to="scroll"]').click();
      await page.waitForFunction(() => document.getElementById("mv-scroll")?.dataset.readMode === "scroll");
    }
    const draftCheck = await page.evaluate(() => {
      const isOpenLayout = document.body.classList.contains("is-open-layout");
      const narrativeCount = document.querySelectorAll("#lesson-blocks .on-sec").length;
      const legacyCount = document.querySelectorAll("#lesson-blocks .tip, #lesson-blocks .card.recap, #lesson-blocks ol.steps, #lesson-blocks .card").length;
      const text = document.querySelector("main")?.innerText || "";
      const hasNotice = text.includes("原始素材草稿，等待策展精写");
      const leakedMd = /\*\*.+?\*\*|`[^`\n]+`/.test(document.querySelector("#lesson-blocks")?.innerText || "");
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      return { isOpenLayout, narrativeCount, legacyCount, hasNotice, leakedMd, overflow };
    });
    test(draftCheck.isOpenLayout && draftCheck.narrativeCount >= 2 && draftCheck.legacyCount === 0,
      "草稿概念应采用极简开放叙事且不含旧厚框卡片: " + JSON.stringify(draftCheck));
    test(draftCheck.hasNotice, "草稿概念页缺少「原始素材草稿，等待策展精写」提示");
    test(!draftCheck.leakedMd && draftCheck.overflow <= 1, "草稿概念页存在 Markdown 泄漏或横向溢出: " + JSON.stringify(draftCheck));

    // 7. 复盘台 review.html：Learn with AI 筛选 + 稳定内容寻址 FSRS 卡片键（concept-<cid>-* / gloss-*，零 ::mem-）
    await page.goto(privUrl + "/review.html");
    const revFilter = page.locator('#rv-course-seg [data-rv-course="learn-with-ai"]');
    test(await revFilter.isVisible(), "复盘台缺少 Learn with AI 课程筛选按钮");
    test((await revFilter.textContent()).includes("仅本地可见"), "复盘台 Learn with AI 筛选按钮缺少仅本地可见角标");
    await revFilter.click();
    await page.locator('#rv-mode-seg [data-rv-mode="memory"]').click();
    await page.locator('[data-mem-view="vault"]').click();
    const cardKeys = await page.evaluate(() =>
      [...document.querySelectorAll("[data-mem-add]")].map(b => b.getAttribute("data-mem-add"))
    );
    test(cardKeys.length === 6, "复盘台 Learn with AI 记忆卡数量异常（期望 6 张）: " + JSON.stringify(cardKeys));
    test(
      cardKeys.every(k => /^learn-with-ai\/.+::(?:concept-[a-z0-9-]+|gloss-[a-zA-Z0-9_-]+)$/.test(k) && !k.includes("::mem-")),
      "Learn with AI 记忆卡未使用稳定内容寻址键: " + JSON.stringify(cardKeys)
    );
    test(
      cardKeys.some(k => k.endsWith("::concept-blackboard-pattern-core")) &&
      cardKeys.some(k => k.endsWith("::concept-blackboard-pattern-pull")) &&
      cardKeys.some(k => k.endsWith("::concept-progressive-disclosure-core")),
      "复盘台缺少精写学案或草稿概念的稳定内容寻址记忆键: " + JSON.stringify(cardKeys)
    );
    await page.locator("[data-mem-add]").first().click();
    await page.locator("#mem-flip-btn").click();
    await page.locator('[data-mem-grade="good"]').click();
    const storedStableKey = await page.evaluate(() => {
      const m = JSON.parse(localStorage.getItem("learn.memory.v1") || "{}");
      return Object.keys(m).some(k => /^learn-with-ai\/.+::(?:concept-[a-z0-9-]+|gloss-[a-zA-Z0-9_-]+)$/.test(k) && !k.includes("::mem-"));
    });
    test(storedStableKey, "复盘台评分后未写入稳定内容寻址 FSRS 卡片键");

    await verifyM20(ctx, tmpRoot, privSiteDir, privUrl, test);
    test(!notFound.length, "存在 404 资源请求: " + notFound.join(", "));
    console.log("  M18/M19 公开零污染、开放叙事精写学案与草稿、星图双端交互及内容寻址 FSRS 回归");
  } finally {
    if (privServer) await new Promise(r => privServer.close(r));
    fs.rmSync(tmpRoot, { recursive: true, force: true });
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

async function verifyM21(browser, engine) {
  const phone = { width: 390, height: 844 };
  const page = await browser.newPage({ viewport: phone, reducedMotion: "reduce" });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  const test = (ok, msg) => check(engine, ok, "M21 " + msg);
  const go = async file => {
    await page.goto(baseUrl + "/" + file);
    await page.evaluate(() => document.fonts.ready);
  };
  const bio = "courses/biol110/", cs = "courses/cs201/w1/1.1/index.html";
  const scroll = y => page.evaluate(async y => {
    window.scrollTo(0, y);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, y);
  const bar = async sticky => test(await page.evaluate(sticky => {
    const el = document.querySelector(".mob-stage-bar"), css = getComputedStyle(el);
    const rect = el.getBoundingClientRect(), ribbon = document.querySelector(".scroll-ribbon-wrap").getBoundingClientRect();
    const top = document.querySelector(".site-bar").getBoundingClientRect().bottom;
    return getComputedStyle(el, "::before").content === "none" && css.backgroundColor !== "rgba(0, 0, 0, 0)" &&
      parseFloat(css.borderTopWidth) > 0 && parseFloat(css.borderTopLeftRadius) > 0 && rect.height >= 40 &&
      rect.bottom <= innerHeight && ribbon.height > 0 && ribbon.bottom <= rect.top && Math.abs(ribbon.bottom - top) <= 1 &&
      el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + 1)) &&
      (sticky ? scrollY > 500 && Math.abs(rect.top - top) <= 1 : !scrollY && rect.top > top);
  }, sticky), (sticky ? "吸顶" : "静态") + "阶段条遮挡、截断或彩条错位");
  async function paletteCheck(selectors) {
    const result = await page.evaluate(({ selectors, ids }) => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const rgb = color => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data];
      };
      const lum = rgba => rgba.slice(0, 3).reduce((sum, c, i) => {
        const x = c / 255;
        return sum + [.2126, .7152, .0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
      }, .05);
      const issues = [];
      let min = Infinity;
      const probe = document.body.appendChild(document.createElement("span"));
      for (const style of ["editorial", "brutalist"]) {
        document.documentElement.dataset.style = style;
        for (const id of ids) {
          window.__labSetPalette(id, null, null, { instant: true });
          const tint = document.body.classList.contains("xa-night") ? 15 : 10;
          probe.style.backgroundColor = "color-mix(in srgb,var(--accent) " + tint + "%,var(--lab-surface))";
          const expected = rgb(getComputedStyle(probe).backgroundColor);
          for (const selector of selectors) {
            const label = document.querySelector(selector);
            const surface = label?.parentElement.querySelector(":scope > .lab-slider-thumb") || label;
            if (!label?.offsetWidth || !surface?.offsetWidth) {
              issues.push([style, id, selector, "未显示"]);
              continue;
            }
            const css = getComputedStyle(surface), bg = rgb(css.backgroundColor);
            const ratio = lum(rgb(getComputedStyle(label).color)) / lum(bg);
            const contrast = Math.max(ratio, 1 / ratio);
            min = Math.min(min, contrast);
            if (document.body.dataset.palette !== id || contrast < 4.5 || bg.some((c, i) => Math.abs(c - expected[i]) > 1) ||
                parseFloat(css.borderTopWidth) < 1 || parseFloat(css.borderTopWidth) > 1.5)
              issues.push([style, id, selector, contrast, css.backgroundColor, css.borderTopWidth]);
          }
        }
      }
      probe.remove();
      document.documentElement.dataset.style = "editorial";
      window.__labSetPalette("paper", null, null, { instant: true });
      return { issues, min };
    }, { selectors, ids: EYE_PALETTES.map(p => p.id) });
    test(EYE_PALETTES.length === 17 && !result.issues.length, "选中态 " + JSON.stringify(result.issues.slice(0, 4)));
    console.log("  M21 " + selectors.join(" ") + " 最低对比度 " + result.min.toFixed(2));
  }
  try {
    await go(cs);
    await bar(false);
    test(await page.locator("#lesson-blocks .on-p").first().evaluate(el => el.getBoundingClientRect().top +
      3 * parseFloat(getComputedStyle(el).lineHeight) <= innerHeight), "顺读首屏未显示开篇正文");
    await scroll(900);
    await bar(true);
    await scroll(0);
    await page.click('[data-read-to="starmap"]');
    for (const height of [844, 640]) {
      await page.setViewportSize({ width: 390, height });
      // 等浏览器交付本次视口的 ResizeObserver，再读取画布变换。
      await scroll(0);
      await lessonReady(page);
      const stats = await page.evaluate(() => {
        const map = window.__learnLessonMap;
        const hud = document.querySelector(".read-banner").getBoundingClientRect();
        const zoom = document.querySelector(".lsm-controls").getBoundingClientRect();
        const nodes = [...map.nodes.map((_, i) => map.getNodeRect(i)), ...map.exits.map((_, i) => map.getExitRect(i))];
        return { hud: hud.height, zoom: zoom.height, scale: map.scale, clear: nodes.every(r =>
          r.top >= hud.bottom && r.bottom <= zoom.top && r.left >= 0 && r.right <= innerWidth) };
      });
      test(stats.hud <= 105 && stats.zoom <= 42 && stats.scale >= (height === 640 ? .58 : .65) && stats.clear,
        height + "px 节内星图 " + JSON.stringify(stats));
    }
    const title = page.locator("[data-map-title]");
    test(await title.evaluate(el => el.scrollWidth > el.clientWidth), "长标题未单行截断");
    await title.click();
    test(await title.evaluate(el => el.ariaExpanded === "true" && el.scrollWidth <= el.clientWidth + 1 &&
      el.textContent.includes(document.querySelector("main > h1").textContent)), "展开标题缺失全称");
    for (const [file, count] of [[cs, 4], [bio + "w1/1.1/index.html", 4],
      ["courses/math206/w1/1.1/index.html", 4], ["courses/math105/ch7/7.1/index.html", 3]]) {
      if (file !== cs) await go(file);
      test(!await page.isVisible(".course-subnav"), file + " 学案仍有副导航");
      await page.locator("#btn-topbar-toc").press("Enter");
      test(await page.locator(".course-shortcuts a").evaluateAll((links, n) => links.length === n &&
        links.every(a => a.offsetWidth && a.getBoundingClientRect().bottom <= innerHeight) &&
        new Set(links.map(a => a.href)).size === n && links[0].href.endsWith("/index.html") &&
        links[1].href.endsWith("/glossary.html") && links.slice(2).every(a => a.href.includes("/exam-")), count),
        file + " 快捷入口不完整");
      await page.keyboard.press("Escape");
      test(await page.evaluate(() => document.activeElement.id === "btn-topbar-toc" &&
        !document.body.classList.contains("is-side-open")), file + " 关闭目录未回焦");
    }
    await page.setViewportSize(phone);
    await go(bio + "glossary.html");
    test(await page.evaluate(() => {
      const btn = document.querySelector(".filter-trigger"), first = document.querySelector(".glp-card");
      const masks = [...document.querySelectorAll("[data-glp-mask]")];
      return first.getBoundingClientRect().top <= 285 && btn.offsetWidth && btn.textContent.trim() === "筛选 ▾" &&
        masks.length === 3 && masks.every(b => b.offsetWidth && b.offsetTop === masks[0].offsetTop &&
          b.offsetHeight >= 40 && parseFloat(getComputedStyle(b).fontSize) >= 12);
    }), "词典首卡、筛选文案或遮盖切换异常");
    await page.click(".filter-trigger");
    test(await page.evaluate(() => {
      const dialog = document.querySelector("#filter-sheet:modal"), weeks = [...document.querySelectorAll("[data-glp-wk]")];
      return dialog && Math.abs(dialog.getBoundingClientRect().bottom - innerHeight) < 1 &&
        weeks.every(b => b.offsetTop === weeks[0].offsetTop);
    }), "底部抽屉或周次横轨异常");
    for (const sel of ['[data-glp-tier="bridge"]', '[data-glp-wk="w1"]', '[data-glp-sort="az"]', "[data-filter-done]"])
      await page.click(sel);
    await page.waitForSelector("#filter-sheet", { state: "hidden" });
    test(await page.evaluate(() => {
      const expected = window.__LEARN_GLOSSARY_DATA.filter(t => t.tier === "bridge" && t.appearances.some(a => a.chId === "w1"));
      const cards = [...document.querySelectorAll(".glp-card")];
      return cards.length && cards.length === expected.length && cards.every(c => expected.some(t => t.slug === c.dataset.termSlug)) &&
        [...document.querySelectorAll(".glp-group-hd h2")].every(h => /^[A-Z#]$/.test(h.textContent));
    }), "分层、周次或字母排序未应用");
    await page.click(".filter-trigger");
    await page.click("[data-filter-reset]");
    await page.keyboard.press("Escape");
    test(await page.textContent("#glp-count") === "409/733" && !await page.isVisible("#filter-sheet"), "词典重置或 Esc 异常");
    await scroll(900);
    const search = await page.locator("#glp-q").boundingBox();
    test(search.y >= 0 && search.y < 80, "词典搜索未吸顶");
    await go(bio + "index.html");
    await page.click('[data-am="compact"]');
    await page.evaluate(async () => {
      document.getElementById("pane-ledger").scrollTop = 600;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    test(await page.evaluate(() => {
      const ledger = document.getElementById("pane-ledger");
      const rail = document.querySelector(".vmap-jumps").getBoundingClientRect();
      return ledger.scrollTop >= 599 && scrollY === 0 && rail.bottom <= 100 &&
        Math.abs(rail.top - document.querySelector(".site-bar").getBoundingClientRect().bottom) <= 1 &&
        document.querySelector(".cp-head").getBoundingClientRect().bottom < 0;
    }), "手机目录未释放吸顶空间");
    await go("review.html");
    test(await page.isVisible("#rv-pane-queue") && (await page.locator("#rv-pane-queue").boundingBox()).y <= 380, "复盘队列首屏位置");
    await page.click(".filter-trigger");
    await page.click('[data-rv-course="cs201"]');
    await page.mouse.click(10, 60);
    test(!await page.isVisible("#filter-sheet") && (await page.textContent(".filter-trigger")).includes("1"), "复盘筛选提示或遮罩关闭异常");
    await go("index.html");
    test(await page.evaluate(() => {
      const c = document.querySelector("#ex-canvas"), a = c.getBoundingClientRect();
      const b = document.querySelector(".ex-title").getBoundingClientRect();
      return c.offsetWidth > 100 && c.offsetHeight > 100 && getComputedStyle(c).visibility === "visible" &&
        a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    }), "首页 DNA 未保留在标题背后");

    await page.setViewportSize({ width: 1440, height: 900 });
    await go(cs);
    if (await page.isVisible(".lsm-canvas")) await page.click('[data-read-to="scroll"]');
    test(!await page.isVisible(".mob-stage-bar") && await page.isVisible(".rail") &&
      !await page.isVisible(".course-subnav"), "桌面学案重复导航");
    await page.click("#btn-lesson-hub");
    await paletteCheck([".read-guide .is-on", "[data-gl-toggle]"]);
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1180, height: 820 });
    await scroll(0);
    await bar(false);
    await scroll(900);
    await bar(true);
    for (const [file, selectors] of [
      ["index.html", [".cp-view-switch .is-on", ".cp-index.is-on"]],
      ["glossary.html", ["#glp-tier-seg .is-on", "#glp-mask-seg .is-on", ".glp-wk.is-on"]],
      ["exam-midterm.html", ["#arena-tabs .is-on", "#wall-seg .is-on"]],
    ]) {
      await go(bio + file);
      if (file === "index.html") await page.click('[data-am="compact"]');
      for (const width of [1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        test(await page.evaluate(isCourse => {
          const bar = document.querySelector(".site-bar");
          const nav = bar.querySelector(isCourse ? "#cp-topbar-slot #cp-view-switch" : ".course-subnav");
          const rect = nav?.getBoundingClientRect();
          const kids = [...(nav?.children || [])].filter(c => !c.classList.contains("lab-slider-thumb"));
          return rect?.width > 0 && bar.offsetHeight <= 58 && rect.top >= 0 && rect.bottom <= bar.offsetHeight &&
            (isCourse || [...document.querySelectorAll(".course-subnav")].filter(n => n.offsetWidth).length === 1) &&
            bar.querySelector(".site-bar-l").getBoundingClientRect().right <= rect.left &&
            bar.querySelector(".site-actions").getBoundingClientRect().left >= rect.right &&
            nav.scrollWidth <= nav.clientWidth + 1 && kids.every(a => a.offsetTop === kids[0].offsetTop);
        }, file === "index.html"), width + " " + file + " 顶栏碰撞或换行");
      }
      await paletteCheck(file === "index.html" ? selectors : [".course-subnav.cp-subnav-pill [aria-current]", ...selectors]);
    }
    await go("review.html");
    await paletteCheck(["#rv-mode-seg .is-on", "#rv-course-seg .is-on", "#rv-tag-seg .is-on", "#rv-blind-toggle"]);
    for (const [file, selector] of [
      ["courses/biol110/w2/2.1/index.html", ".fig-seg .is-on"],
      ["courses/cs201/w1/1.2/index.html", ".cb-seg .is-on"],
      ["settings.html", "#set-mode-seg .is-on"],
      ["index.html", "#view-switch .is-on"],
    ]) {
      await go(file);
      if (await page.isVisible(".lsm-canvas")) await page.click('[data-read-to="scroll"]');
      await paletteCheck([selector]);
    }
  } finally {
    test(!errors.length, errors.join(" | "));
    await page.close();
  }
}

async function verifyM22(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  ctx.setDefaultTimeout(12000);
  ctx.setDefaultNavigationTimeout(45000);
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(p.url() + " " + e.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  });
  const page = await ctx.newPage();
  const test = (ok, msg) => check(engine, ok, "M22 " + msg);
  const go = async file => {
    await page.goto(baseUrl + "/" + file);
    await page.evaluate(() => document.fonts.ready);
  };
  try {
    // 1. A: 选中节点原位锚定 + 预览卡/备忘草稿保持 + 无选中回全览
    await go("courses/biol110/index.html");
    await page.evaluate(() => {
      window.__labSetPalette("astrolabe", null, null, { instant: true });
      window.__labSetMotion("snappy");
    });
    await mapReady(page);
    await page.click('.sm-zoom[aria-label="放大"]');
    await mapReady(page);
    const targetId = "biol110/w2/2.1";
    await mapCard(page, targetId).click();
    await page.waitForSelector(".sm-preview.sm-visible .sm-memo");
    await page.fill(".sm-preview .sm-memo", "M22原位锚定草稿");
    const snap = () => page.evaluate(id => {
      const m = window.__learnSkillMap;
      const r = m.getNodeRect(id);
      const pv = document.querySelector(".sm-preview");
      const pr = pv?.getBoundingClientRect();
      const memo = pv?.querySelector(".sm-memo")?.value;
      const bar = document.querySelector(".site-bar").getBoundingClientRect();
      const head = document.querySelector(".cp-head").getBoundingClientRect();
      const actions = document.querySelector(".sm-actions").getBoundingClientRect();
      const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      return {
        mode: m.mode,
        scale: m.scale,
        selected: m.stats().selected,
        open: !!pv?.classList.contains("sm-visible") && !pv.classList.contains("sm-folded"),
        memo,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
        rect: r,
        clearOfPreview: !pr || !overlap(r, pr),
        clearOfHud: r.top >= bar.bottom && !overlap(r, actions) && r.top >= head.top,
      };
    }, targetId);
    const beforePin = await snap();
    test(beforePin.selected === targetId && beforePin.open && beforePin.memo === "M22原位锚定草稿",
      "A 初始选中与预览准备失败 " + JSON.stringify(beforePin));
    for (const nextMode of ["tree", "week"]) {
      await page.click('#cp-view-switch [data-mode="' + nextMode + '"]');
      await mapReady(page);
      const afterPin = await snap();
      const drift = Math.hypot(afterPin.cx - beforePin.cx, afterPin.cy - beforePin.cy);
      const scaleDiff = Math.abs(afterPin.scale - beforePin.scale);
      test(afterPin.mode === nextMode && afterPin.selected === targetId && afterPin.open &&
        afterPin.memo === "M22原位锚定草稿" && scaleDiff < 1e-4 && afterPin.clearOfPreview && afterPin.clearOfHud &&
        (!beforePin.clearOfPreview || drift <= 2),
        "A 切换 " + nextMode + " 焦点保持/原位锚定/防遮挡异常 " + JSON.stringify({ drift, scaleDiff, beforePin, afterPin }));
    }
    // 取消选中后切换仍回全览
    await page.keyboard.press("Escape");
    await page.waitForSelector(".sm-preview.sm-visible", { state: "hidden" });
    await page.click('.sm-zoom[aria-label="放大"]');
    await mapReady(page);
    await page.click('#cp-view-switch [data-mode="tree"]');
    await mapReady(page);
    test(overviewFits(await readOverview(page)), "A 无选中切知识树未回全览");
    await page.click('#cp-view-switch [data-mode="week"]');
    await mapReady(page);

    // 2. B + C: 桌面平摊三态顶栏、筛选在底栏、0.0px 零跳变、星图全宽零右侧留白条
    const desktopB = await page.evaluate(() => {
      const slot = document.querySelector(".site-bar-in #cp-topbar-slot #cp-view-switch");
      const labels = [...(slot?.querySelectorAll("button[data-cp-view]") || [])].map(b => b.textContent.trim());
      const dockButtons = [...document.querySelectorAll(".cp-head .cp-dock > button")].filter(b => b.offsetWidth).map(b => b.id);
      const filterInActions = !!document.querySelector("#skill-map-host .sm-actions #cp-filter-btn");
      const mapRect = document.querySelector(".sm-map").getBoundingClientRect();
      return {
        labels,
        noLegacyNested: !document.querySelector("#atlas-mode") && !document.querySelector("#cp-layout"),
        dockButtons,
        filterInActions,
        fullWidth: Math.abs(mapRect.width - innerWidth) <= 0.5 && Math.abs(mapRect.left) <= 0.5,
      };
    });
    test(desktopB.labels.join() === "周次流图,知识树,章节目录" && desktopB.noLegacyNested &&
      desktopB.dockButtons.join() === "cp-more" && desktopB.filterInActions && desktopB.fullWidth,
      "B/C 桌面平摊顶栏、极简右侧或星图全宽异常 " + JSON.stringify(desktopB));
    await page.click("#cp-more");
    test(await page.evaluate(() => {
      const tools = document.querySelector("#cp-tools");
      return !tools.hidden && !!tools.querySelector('[data-href="glossary.html"]') &&
        !!tools.querySelector('[data-href="exam-midterm.html"]') && !!tools.querySelector('[data-href="exam-final.html"]') &&
        !!tools.querySelector('[data-href*="review.html"]') && !!tools.querySelector('[aria-controls="cp-plugins"]');
    }), "B #cp-tools 课程工具入口不完整");
    await page.keyboard.press("Escape");

    const measureX = () => page.evaluate(() => ({
      buttons: [...document.querySelectorAll("#cp-view-switch button[data-cp-view]")].map(b => b.getBoundingClientRect().x),
      titleX: document.querySelector(".cp-title").getBoundingClientRect().x,
      filterVisible: document.querySelector("#cp-filter-btn")?.offsetWidth > 0,
    }));
    const baseX = await measureX();
    let maxShift = 0;
    for (const view of ["tree", "catalog", "week", "catalog", "tree", "week"]) {
      await page.click('#cp-view-switch [data-cp-view="' + view + '"]');
      if (view === "catalog") await page.waitForSelector("#pane-atlas[hidden]", { state: "attached" });
      else await mapReady(page);
      const cur = await measureX();
      const shifts = [Math.abs(cur.titleX - baseX.titleX), ...cur.buttons.map((x, i) => Math.abs(x - baseX.buttons[i]))];
      maxShift = Math.max(maxShift, ...shifts);
      test(cur.filterVisible === (view !== "catalog"), "B 筛选按钮在 " + view + " 显隐异常");
    }
    test(maxShift <= 0.5, "C 顶栏三态与标题卡水平位移超过 0.5px: " + maxShift.toFixed(3));

    // 打印态还原 #pane-ledger 静态流 + 键盘 PageDown / Home 滚动独立目录容器
    await page.click('#cp-view-switch [data-cp-view="catalog"]');
    await page.waitForSelector("#pane-atlas[hidden]", { state: "attached" });
    await page.keyboard.press("PageDown");
    const kbDown = await page.evaluate(() => ({ top: document.getElementById("pane-ledger").scrollTop, winY: scrollY }));
    test(kbDown.top > 0 && kbDown.winY === 0, "C 切入章节目录后直接按 PageDown 未滚动 #pane-ledger " + JSON.stringify(kbDown));
    await page.keyboard.press("Home");
    test(await page.evaluate(() => document.getElementById("pane-ledger").scrollTop === 0), "C 目录按 Home 未回到顶部");
    await page.emulateMedia({ media: "print" });
    test(await page.evaluate(() => {
      const s = getComputedStyle(document.getElementById("pane-ledger"));
      return s.position === "static" && s.overflowY === "visible";
    }), "C 打印态未还原目录静态布局");
    await page.emulateMedia({ media: "screen" });
    await page.click('#cp-view-switch [data-cp-view="week"]');
    await mapReady(page);

    // math105 单位动态适配（章节流图）
    await go("courses/math105/index.html");
    test((await page.locator("#cp-view-switch button[data-cp-view]").allTextContents()).map(t => t.trim()).join() === "章节流图,知识树,章节目录",
      "B math105 未动态适配章节流图");

    // 3. D: 四课方案 A 仪轨铭牌 + 17 色盘对比度
    for (const [id, code] of [["biol110", "BIOL 110"], ["cs201", "CS 201"], ["math105", "MATH 105"], ["math206", "MATH 206"]]) {
      await go("courses/" + id + "/index.html");
      await mapReady(page);
      const plate = await page.evaluate(code => {
        const line = document.querySelector(".cp-title .cp-line");
        const b = line?.querySelector("b")?.textContent.trim();
        const prog = document.getElementById("cp-progress");
        const ps = getComputedStyle(prog);
        const controls = [...document.querySelectorAll(".cp-controls > *")].filter(el => el.offsetWidth);
        const hasSep = !!document.querySelector(".cp-title h1 .cp-title-sep");
        return {
          codeOk: b === code,
          progInLine: !!line?.contains(prog),
          progBorderless: parseFloat(ps.borderTopWidth) === 0 && ps.backgroundColor === "rgba(0, 0, 0, 0)",
          singleCta: controls.length === 1 && controls[0].id === "cp-resume",
          hasSep,
        };
      }, code);
      test(plate.codeOk && plate.progInLine && plate.progBorderless && plate.singleCta && (id !== "biol110" || plate.hasSep),
        "D " + id + " 方案 A 仪轨铭牌结构异常 " + JSON.stringify(plate));
    }
    await go("courses/biol110/index.html");
    await mapReady(page);
    const titleContrast = await page.evaluate(ids => {
      const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const rgb = color => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        return [...ctx.getImageData(0, 0, 1, 1).data];
      };
      const lum = rgba => rgba.slice(0, 3).reduce((sum, c, i) => {
        const x = c / 255;
        return sum + [.2126, .7152, .0722][i] * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
      }, .05);
      const bad = [];
      for (const id of ids) {
        window.__labSetPalette(id, null, null, { instant: true });
        const bg = rgb(getComputedStyle(document.querySelector(".cp-title")).backgroundColor);
        for (const sel of [".cp-line b", "#cp-progress", ".cp-title h1"]) {
          const fg = rgb(getComputedStyle(document.querySelector(sel)).color);
          const r = lum(fg) / lum(bg), ratio = Math.max(r, 1 / r);
          if (ratio < 4.5) bad.push([id, sel, ratio.toFixed(2)]);
        }
      }
      window.__labSetPalette("paper", null, null, { instant: true });
      return bad;
    }, EYE_PALETTES.map(p => p.id));
    test(!titleContrast.length, "D 17 色盘标题卡对比度低于 4.5:1 " + JSON.stringify(titleContrast));

    // 4. B + C + D 手机端（390×844 & 360×800）
    for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 800 }]) {
      await page.setViewportSize(vp);
      for (const cid of vp.width === 390 ? ["biol110", "cs201"] : ["biol110"]) {
        await go("courses/" + cid + "/index.html");
        await page.click('[data-am="atlas"]');
        await mapReady(page);
        const mob = await page.evaluate(() => {
          const dock = document.querySelector(".cp-dock");
          const btns = [...dock.querySelectorAll("button")].filter(b => b.offsetWidth);
          const actions = document.querySelector(".sm-actions").getBoundingClientRect();
          const mini = document.querySelector(".sm-mini").getBoundingClientRect();
          return {
            singleRow: btns.every(b => Math.abs(b.getBoundingClientRect().top - btns[0].getBoundingClientRect().top) <= 2),
            labels: btns.map(b => b.innerText.trim()),
            noOverflow: document.documentElement.scrollWidth <= innerWidth,
            noCollide: actions.right < mini.left && actions.left >= 0 && mini.right <= innerWidth + 1,
            safeTop: window.__learnSkillMap.stats().safeTop,
          };
        });
        test(mob.singleRow && mob.labels.join() === "周次,知识树,目录,更多" && mob.noOverflow && mob.noCollide && mob.safeTop <= 210,
          "B/D 手机 " + vp.width + " " + cid + " 布局或安全区异常 " + JSON.stringify(mob));
        if (vp.width === 360) {
          await page.click(".sm-fog");
          await page.mouse.move(1, 1);
          const fog360 = await page.evaluate(() => {
            const btn = document.querySelector("#skill-map-host .sm-actions .sm-fog");
            const sw = btn?.querySelector(".sm-switch");
            const bs = getComputedStyle(btn);
            return {
              checked: btn?.getAttribute("aria-checked"),
              swDisplay: sw ? getComputedStyle(sw).display : "",
              bg: bs.backgroundColor,
              shadow: bs.boxShadow,
            };
          });
          test(fog360.checked === "true" && fog360.swDisplay === "none" &&
            fog360.bg !== "rgba(0, 0, 0, 0)" && fog360.shadow !== "none",
            "B 360px 迷雾按钮开启缺少视觉激活反馈 " + JSON.stringify(fog360));
          await page.click(".sm-fog");
        }
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-am="compact"]');
    await page.waitForSelector("#pane-atlas[hidden]", { state: "attached" });
    await page.evaluate(async () => {
      document.getElementById("pane-ledger").scrollTop = 640;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    test(await page.evaluate(() => {
      const l = document.getElementById("pane-ledger");
      const bar = document.querySelector(".site-bar").getBoundingClientRect();
      const rail = document.querySelector(".vmap-jumps").getBoundingClientRect();
      return scrollY === 0 && l.scrollTop >= 639 && rail.bottom <= 100 && Math.abs(rail.top - bar.bottom) <= 1;
    }), "C 手机目录独立滚动或吸顶总高超标");

    // 5. E: 手机学案顺读 .lesson-dock 去外层厚壳与悬浮舱展开态（editorial + brutalist）
    await go("courses/biol110/w1/1.1/index.html");
    const dockRes = await page.evaluate(() => {
      const out = {};
      document.documentElement.classList.add("is-theme-snap");
      for (const style of ["editorial", "brutalist"]) {
        document.documentElement.dataset.style = style;
        const dock = document.querySelector(".lesson-dock");
        const ds = getComputedStyle(dock);
        const hub = document.querySelector("#btn-lesson-hub");
        const panel = document.querySelector("#lesson-hub-panel");
        const restBg = getComputedStyle(hub).backgroundColor;
        const segBtns = [...document.querySelectorAll(".lesson-dock-l .read-guide button")];
        hub.click();
        const ps = getComputedStyle(panel);
        const expBg = getComputedStyle(hub).backgroundColor;
        const exp = {
          panelVis: !panel.hidden && panel.getBoundingClientRect().height > 80,
          panelBorder: parseFloat(ps.borderTopWidth),
          panelShadow: ps.boxShadow,
          bgChanged: expBg !== restBg,
          noOverflow: document.documentElement.scrollWidth <= innerWidth,
        };
        hub.click();
        out[style] = {
          bg: ds.backgroundColor,
          border: parseFloat(ds.borderTopWidth),
          shadow: ds.boxShadow,
          pad: parseFloat(ds.paddingTop),
          h: dock.getBoundingClientRect().height,
          hubH: hub.getBoundingClientRect().height,
          segMinH: Math.min(...segBtns.map(b => b.getBoundingClientRect().height)),
          exp,
        };
      }
      document.documentElement.dataset.style = "editorial";
      document.documentElement.classList.remove("is-theme-snap");
      return out;
    });
    for (const style of ["editorial", "brutalist"]) {
      const d = dockRes[style];
      const expOk = d.exp.panelVis && d.exp.noOverflow && d.exp.bgChanged &&
        (style !== "brutalist" || (d.exp.panelBorder === 2 && d.exp.panelShadow !== "none"));
      test(d.bg === "rgba(0, 0, 0, 0)" && d.border === 0 && d.shadow === "none" && d.pad === 0 &&
        d.h <= 46 && d.hubH >= 40 && d.segMinH >= 40 && expOk,
        "E 手机顺读 .lesson-dock (" + style + ") 样式、高度或展开态异常 " + JSON.stringify(d));
    }

    // 6. F: 全站无框轻量 × 关闭按钮（含手机热区 >= 40px / 桌面 >= 36px，保留筛选「完成」）
    // 统一等待弹层/抽屉达到稳态（readySel 生效、祖先无未完成动画、且祖先变换矩阵无未收敛缩放），
    // 避免 rAF 延迟或过渡中段误测 scale(<1) 的瞬态包围盒；若生产代码永久停在 scale(<1) 则会超时拦截。
    const waitSettled = (sel, readySel = sel) => page.waitForFunction(({ sel, readySel }) => {
      const ready = document.querySelector(readySel);
      const el = document.querySelector(sel);
      if (!ready || !el) return false;
      for (let cur = el; cur && cur !== document.documentElement; cur = cur.parentElement) {
        if (cur.getAnimations().some(a => a.playState !== "finished")) return false;
        const t = getComputedStyle(cur).transform;
        if (t && t !== "none") {
          const m = new DOMMatrixReadOnly(t);
          if (Math.abs(m.a - 1) > 1e-3 || Math.abs(m.d - 1) > 1e-3 || Math.abs(m.b) > 1e-3 || Math.abs(m.c) > 1e-3) return false;
        }
      }
      return true;
    }, { sel, readySel });
    const checkCloseBtn = async (sel, minSize, label, readySel = sel) => {
      await waitSettled(sel, readySel);
      const res = await page.evaluate(({ sel, minSize }) => {
        const btn = document.querySelector(sel);
        if (!btn) return { ok: false, reason: "missing" };
        const s = getComputedStyle(btn), r = btn.getBoundingClientRect();
        const text = btn.textContent.trim();
        return {
          ok: parseFloat(s.borderTopWidth) === 0 && s.boxShadow === "none" && s.backgroundColor === "rgba(0, 0, 0, 0)" &&
            text === "" && !!btn.querySelector("svg") && !!btn.getAttribute("aria-label") &&
            r.width >= minSize - 0.5 && r.height >= minSize - 0.5,
          border: s.borderTopWidth, shadow: s.boxShadow, bg: s.backgroundColor, text, w: r.width, h: r.height, aria: btn.getAttribute("aria-label"),
        };
      }, { sel, minSize });
      test(res.ok, "F " + label + " 轻量关闭钮异常 " + JSON.stringify(res));
    };

    await page.click("#btn-topbar-toc");
    await page.waitForSelector("body.is-side-open");
    await checkCloseBtn("#btn-side-close", 40, "手机目录抽屉", "body.is-side-open #course-side-drawer");
    await page.click("#btn-side-close");

    await page.click("[data-open-search]");
    await waitSettled("#learn-gsearch-close", "#learn-gsearch-dlg[open]");
    await page.fill("#learn-gsearch-in", "递归");
    const inpBox = await page.locator("#learn-gsearch-in").boundingBox();
    const tailPng = (await page.screenshot({
      clip: { x: Math.floor(inpBox.x + inpBox.width - 20), y: Math.floor(inpBox.y), width: 20, height: Math.max(10, Math.floor(inpBox.height)) },
    })).toString("base64");
    const cancelCheck = await page.evaluate(async png => {
      const hasRule = [...document.styleSheets].some(ss => {
        try {
          return [...ss.cssRules].some(r => r.selectorText?.includes("#learn-gsearch-in::-webkit-search-cancel-button") && r.style.display === "none");
        } catch { return false; }
      });
      const img = new Image();
      img.src = "data:image/png;base64," + png;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const bg = [d[0], d[1], d[2]];
      let inkPixels = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) > 24) inkPixels++;
      }
      return { hasRule, inkPixels };
    }, tailPng);
    test(cancelCheck.hasRule && cancelCheck.inkPixels === 0,
      "F 全局搜索输入后仍出现原生 search cancel 图标（双叉） " + JSON.stringify(cancelCheck));
    await checkCloseBtn("#learn-gsearch-close", 40, "手机全局搜索", "#learn-gsearch-dlg[open]");
    await page.click("#learn-gsearch-close");
    await page.waitForSelector("#learn-gsearch-dlg", { state: "hidden" });

    // 星图预览 .sm-close 手机端 >= 36px
    await go("courses/biol110/index.html");
    await page.click('[data-am="atlas"]');
    await mapReady(page);
    await page.keyboard.press("/");
    await page.fill(".sm-search input", "1.1");
    await page.press(".sm-search input", "Enter");
    await waitSettled(".sm-preview .sm-close", ".sm-preview.sm-visible");
    test(await page.evaluate(() => {
      const r = document.querySelector(".sm-preview .sm-close").getBoundingClientRect();
      return r.width >= 35.5 && r.height >= 35.5;
    }), "F 手机星图预览 .sm-close 尺寸小于 36px");

    // 保留筛选抽屉「完成」按钮不变
    await go("courses/biol110/glossary.html");
    await page.click(".filter-trigger");
    test((await page.textContent("[data-filter-done]")).trim() === "完成", "F 筛选抽屉完成按钮被误改");
    await page.click("[data-filter-done]");

    // 桌面端检查 #close-ask, #close-fld, [data-bvm-close]
    await page.setViewportSize({ width: 1440, height: 900 });
    await go("index.html");
    await page.click('[data-view="c"]');
    await page.click("#btn-new-folder-c");
    await checkCloseBtn("#close-fld", 36, "桌面首页文件夹弹窗", "#fld-dlg[open]");
    await page.click("#close-fld");

    await go("courses/math105/ch7/7.1/index.html");
    if (await page.isVisible(".lsm-canvas")) await page.click('[data-read-to="scroll"]');
    await page.click("#btn-lesson-hub");
    await page.click("[data-open-ask]");
    await checkCloseBtn("#close-ask", 36, "桌面 AI 伴读抽屉", "#ask-drawer.is-open");
    await page.click("#close-ask");

    await go("courses/biol110/w1/1.3/index.html");
    if (await page.isVisible(".lsm-canvas")) await page.click('[data-read-to="scroll"]');
    await page.locator("[data-bv-zoom]").first().click();
    await checkCloseBtn("[data-bvm-close]", 36, "桌面活图弹窗", ".bv-modal.is-open");
    await page.click("[data-bvm-close]");

    console.log("  M22 选中原位锚定 / 平摊三态顶栏 0px 位移(max=" + maxShift.toFixed(2) + "px) / 仪轨铭牌 / 顺读去壳 / 全站轻量 × 关闭钮");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

async function verifyM23(browser, engine) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "no-preference" });
  ctx.setDefaultTimeout(12000);
  ctx.setDefaultNavigationTimeout(45000);
  const errors = [];
  ctx.on("page", p => {
    p.on("pageerror", e => errors.push(p.url() + " " + e.message));
    p.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  });
  const page = await ctx.newPage();
  const test = (ok, msg) => check(engine, ok, "M23 " + msg);
  const go = async file => {
    await page.goto(baseUrl + "/" + file);
    await page.evaluate(() => document.fonts.ready);
  };
  try {
    // 1. Package B: Zero-flash on week/tree -> catalog switch (astrolabe & paper)
    await go("courses/biol110/index.html");
    await mapReady(page);
    for (const pal of ["astrolabe", "paper"]) {
      await page.evaluate(id => {
        window.__labSetPalette(id, null, null, { instant: true });
        window.__labSetMotion("snappy");
      }, pal);
      await page.click('#cp-view-switch [data-cp-view="week"]');
      await mapReady(page);
      const flash = await page.evaluate(async () => {
        const ctx2d = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        const rgba = c => {
          ctx2d.clearRect(0, 0, 1, 1);
          ctx2d.fillStyle = c;
          ctx2d.fillRect(0, 0, 1, 1);
          return [...ctx2d.getImageData(0, 0, 1, 1).data];
        };
        const inkRgb = rgba(getComputedStyle(document.body).getPropertyValue("--ink").trim());
        const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
        const bar = document.querySelector(".site-bar");
        const btn = document.querySelector(".site-bar .site-actions .lab-btn");
        const samples = [];
        const sample = tag => {
          const bs = getComputedStyle(bar);
          const bts = getComputedStyle(btn);
          const bCol = rgba(bs.borderBottomColor);
          const btnCol = rgba(bts.borderTopColor);
          samples.push({
            tag,
            barW: parseFloat(bs.borderBottomWidth),
            barA: bCol[3],
            barInkHit: parseFloat(bs.borderBottomWidth) > 0 && bCol[3] > 180 && dist(bCol, inkRgb) < 40,
            btnW: parseFloat(bts.borderTopWidth),
            btnA: btnCol[3],
            btnInkHit: parseFloat(bts.borderTopWidth) > 0 && btnCol[3] > 180 && dist(btnCol, inkRgb) < 40,
          });
        };
        sample("before");
        document.querySelector('#cp-view-switch [data-cp-view="catalog"]').click();
        sample("t0");
        await new Promise(r => requestAnimationFrame(r));
        sample("raf1");
        await new Promise(r => setTimeout(r, 40));
        sample("t40");
        await new Promise(r => setTimeout(r, 90));
        sample("t130");
        return samples;
      });
      const badSample = flash.find(s => s.barInkHit || s.btnInkHit);
      test(!badSample && flash[0].barW === 0, "B " + pal + " 切目录顶栏或按钮闪黑边 " + JSON.stringify(flash));
      await page.click('#cp-view-switch [data-cp-view="week"]');
      await mapReady(page);
    }

    // 2. Package A: Catalog top-mask removal, scrolling head, zero collision across 6 widths, <=0.5px shift
    const measureCourseX = () => page.evaluate(() => ({
      titleX: document.querySelector(".cp-title").getBoundingClientRect().x,
      buttons: [...document.querySelectorAll("#cp-view-switch button[data-cp-view]")].map(b => b.getBoundingClientRect().x),
    }));
    const baseCourseX = await measureCourseX();
    let maxCourseShift = 0;
    for (const v of ["tree", "catalog", "week", "catalog"]) {
      await page.click('#cp-view-switch [data-cp-view="' + v + '"]');
      if (v === "catalog") await page.waitForSelector("#pane-atlas[hidden]", { state: "attached" });
      else await mapReady(page);
      const cur = await measureCourseX();
      maxCourseShift = Math.max(maxCourseShift, Math.abs(cur.titleX - baseCourseX.titleX),
        ...cur.buttons.map((x, i) => Math.abs(x - baseCourseX.buttons[i])));
    }
    test(maxCourseShift <= 0.5, "A 课程视图切换水平位移超标 " + maxCourseShift.toFixed(3));

    for (const [w, h] of [[1440, 900], [1280, 720], [1024, 768], [861, 800], [768, 900], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate(() => { document.getElementById("pane-ledger").scrollTop = 0; });
      const geo = await page.evaluate(() => {
        const ledger = document.getElementById("pane-ledger");
        const head = document.querySelector(".cp-head");
        const hs = getComputedStyle(head);
        const hr = head.getBoundingClientRect();
        const jr = document.querySelector(".vmap-jumps").getBoundingClientRect();
        const fr = document.querySelector(".cp-flow").getBoundingClientRect();
        const ov = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        return {
          inLedger: head.parentElement === ledger,
          pos: hs.position,
          bg: hs.backgroundColor,
          noOverlap: !ov(hr, jr) && !ov(hr, fr) && !ov(jr, fr),
          noOverflow: document.documentElement.scrollWidth <= innerWidth,
        };
      });
      test(geo.inLedger && geo.pos === "relative" && geo.bg === "rgba(0, 0, 0, 0)" && geo.noOverlap && geo.noOverflow,
        "A " + w + "px 目录头去遮罩或防碰撞失败 " + JSON.stringify(geo));
      if (w === 768) {
        const brutDock = await page.evaluate(() => {
          document.documentElement.dataset.style = "brutalist";
          const s = getComputedStyle(document.querySelector(".cp-dock .cp-view-switch"));
          const res = { borderTop: parseFloat(s.borderTopWidth), shadow: s.boxShadow };
          document.documentElement.dataset.style = "editorial";
          return res;
        });
        test(brutDock.borderTop === 0 && brutDock.shadow === "none",
          "P1-3 brutalist <1024px .cp-dock .cp-view-switch 出现双边框 " + JSON.stringify(brutDock));
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    // Brutalist rapid week <-> catalog zero lingering is-theme-snap
    const snapClean = await page.evaluate(async () => {
      document.documentElement.dataset.style = "brutalist";
      for (const v of ["week", "catalog", "tree", "catalog", "week", "catalog"]) {
        document.querySelector('#cp-view-switch [data-cp-view="' + v + '"]').click();
      }
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const stuck = document.documentElement.classList.contains("is-theme-snap");
      document.documentElement.dataset.style = "editorial";
      return !stuck;
    });
    test(snapClean, "B brutalist 快速连切视图后残留 is-theme-snap");
    await page.evaluate(() => { document.getElementById("pane-ledger").scrollTop = 0; });
    await page.click("#cp-more");
    test(await page.evaluate(() => {
      const t = document.getElementById("cp-tools").getBoundingClientRect();
      return t.width > 120 && t.height > 100 && t.bottom <= innerHeight && t.right <= innerWidth;
    }), "A 目录态 scrollTop=0 打开 #cp-more 被裁切");
    await page.keyboard.press("Escape");
    await page.evaluate(() => { document.getElementById("pane-ledger").scrollTop = 480; });
    test(await page.evaluate(() => {
      const hr = document.querySelector(".cp-head").getBoundingClientRect();
      const jr = document.querySelector(".vmap-jumps").getBoundingClientRect();
      const bar = document.querySelector(".site-bar").getBoundingClientRect();
      return hr.bottom < bar.bottom && jr.top >= bar.bottom && jr.top <= bar.bottom + 24;
    }), "A 目录滚动后 .cp-head 未随文上滚或 .vmap-jumps 吸顶偏移异常");

    // 3. Package F (course side): Tier 1 data-href + nested relearn isolation
    await page.evaluate(() => {
      const s = window.LearnStore;
      const g = document.querySelector(".cp-entry");
      s.upsertNode("biol110::node-themes-inquiry", { courseId: "biol110", nodeId: "node-themes-inquiry", status: "learning" });
    });
    const relearnHref = page.url();
    page.once("dialog", d => d.dismiss());
    await page.locator(".cp-relearn").first().click();
    test(page.url() === relearnHref, "F 点击 .cp-relearn 误触发 .cp-entry 跳转");
    const courseAttrs = await page.evaluate(() => {
      const checkNoHref = sel => {
        const el = document.querySelector(sel);
        return !!el && !el.hasAttribute("href") && !!el.getAttribute("data-href");
      };
      return [".site-brand", ".site-rev-btn", "[data-open-settings]", "#cp-resume", ".cp-entry", ".l-exam-row"].every(checkNoHref);
    });
    test(courseAttrs, "F 课程页 Tier 1 按钮/卡片仍残留 href 或缺失 data-href");
    // Keyboard Enter on role="link" card navigates cleanly
    await page.locator(".cp-entry").first().focus();
    await Promise.all([page.waitForURL("**/biol110/w1/1.1/index.html"), page.keyboard.press("Enter")]);

    // 4. Package C + D + E: Section topbar switcher, node->scroll continuity, floating hub, rail clearance
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      localStorage.removeItem("learn-read-mode");
      window.__labSetPalette("astrolabe", null, null, { instant: true });
    });
    await go("courses/biol110/w1/1.1/index.html");
    await lessonReady(page);
    const measureSecSw = () => page.evaluate(() => {
      const bar = document.querySelector(".site-bar");
      const sw = document.querySelector("#sec-topbar-slot #sec-view-switch");
      const r = sw.getBoundingClientRect();
      return {
        barPos: getComputedStyle(bar).position,
        x: r.x,
        y: r.y,
        w: r.width,
        labels: [...sw.querySelectorAll("button")].map(b => b.textContent.trim()),
      };
    });
    const swMap = await measureSecSw();
    test(swMap.barPos === "fixed" && swMap.labels.join() === "节内星图,整节顺读", "C 桌面星图顶栏切换器异常 " + JSON.stringify(swMap));
    // Starmap -> Node 2 (index 1) -> Scroll (node-to-scroll continuity)
    await lessonCard(page, 1).click();
    await page.waitForSelector('#mv-scroll[data-read-mode="node"] .read-sheet');
    const swNode = await measureSecSw();
    const nodeHeadOk = await page.evaluate(() => {
      const dock = document.querySelector(".lesson-dock");
      const visibleBtns = [...dock.querySelectorAll("button")].filter(b => b.offsetWidth);
      return visibleBtns.length === 1 && visibleBtns[0].hasAttribute("data-read-close") &&
        !document.querySelector("#btn-open-all-notes");
    });
    test(swNode.barPos === "fixed" && Math.abs(swNode.x - swMap.x) <= 0.5 && Math.abs(swNode.y - swMap.y) <= 0.5 && nodeHeadOk,
      "C 精读态顶栏偏移或残留多余工具按钮 " + JSON.stringify({ swMap, swNode, nodeHeadOk }));

    await page.click('#sec-view-switch [data-read-to="scroll"]');
    await page.waitForSelector('#mv-scroll[data-read-mode="scroll"]');
    const swScroll = await measureSecSw();
    const continuity = await page.evaluate(() => {
      const bar = document.querySelector(".site-bar").getBoundingClientRect();
      const target = document.getElementById("st-node-2")?.getBoundingClientRect();
      const dock = document.querySelector(".lesson-dock");
      return {
        scrollY,
        targetTop: target?.top ?? -1,
        barBottom: bar.bottom,
        dockHidden: dock.offsetHeight === 0,
        noOpenAll: !document.querySelector("#btn-open-all-notes"),
      };
    });
    test(Math.abs(swScroll.x - swMap.x) <= 0.5 && Math.abs(swScroll.y - swMap.y) <= 0.5 &&
      continuity.scrollY > 50 && continuity.targetTop >= continuity.barBottom - 1 &&
      continuity.targetTop <= continuity.barBottom + 140 && continuity.dockHidden && continuity.noOpenAll,
      "C/E 节点切顺读未落位目标小节、顶栏偏移或旧 dock 残留 " + JSON.stringify({ swMap, swScroll, continuity }));

    // P1-1 desktop is-focus: node -> scroll lands cleanly below stuck .mob-stage-bar and highlights active node
    await page.click("#btn-lesson-hub");
    await page.click("#btn-focus");
    await page.keyboard.press("Escape");
    await page.click('#sec-view-switch [data-read-to="starmap"]');
    await lessonReady(page);
    await lessonCard(page, 1).click();
    await page.waitForSelector('#mv-scroll[data-read-mode="node"] .read-sheet');
    await page.click('#sec-view-switch [data-read-to="scroll"]');
    await page.waitForSelector('#mv-scroll[data-read-mode="scroll"]');
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const focusCont = await page.evaluate(() => {
      const bar = document.querySelector(".site-bar").getBoundingClientRect();
      const mobBar = document.querySelector(".mob-stage-bar").getBoundingClientRect();
      const target = document.getElementById("st-node-2").getBoundingClientRect();
      const cur = document.querySelector("#stage-list-mob li.is-cur a")?.dataset.stageTarget;
      return { targetTop: target.top, stuckBottom: bar.bottom + mobBar.height, cur, isFocus: document.body.classList.contains("is-focus") };
    });
    test(focusCont.isFocus && focusCont.cur === "st-node-2" &&
      focusCont.targetTop >= focusCont.stuckBottom - 1 && focusCont.targetTop <= focusCont.stuckBottom + 48,
      "P1-1 桌面专注居中模式节点切顺读落位或阶段高亮错误 " + JSON.stringify(focusCont));
    await page.click("#btn-lesson-hub");
    await page.click("#btn-focus");
    await page.keyboard.press("Escape");

    // Package D: Floating hub keyboard Tab order, ARIA, hover/expanded in astrolabe & brutalist, live toggles, mini-bar, rail clearance
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.5));
    const hubStyleCheck = await page.evaluate(() => {
      const btn = document.getElementById("btn-lesson-hub");
      const out = {};
      document.documentElement.classList.add("is-theme-snap");
      for (const st of ["editorial", "brutalist"]) {
        document.documentElement.dataset.style = st;
        const s0 = getComputedStyle(btn);
        const rest = { bg: s0.backgroundColor, border: s0.borderTopColor, bw: parseFloat(s0.borderTopWidth) };
        btn.click();
        const s1 = getComputedStyle(btn);
        const exp = { bg: s1.backgroundColor, border: s1.borderTopColor, bw: parseFloat(s1.borderTopWidth) };
        btn.click();
        out[st] = { rest, exp, changed: rest.bg !== exp.bg || rest.border !== exp.border };
      }
      document.documentElement.dataset.style = "editorial";
      document.documentElement.classList.remove("is-theme-snap");
      return { out, hasPopup: btn.hasAttribute("aria-haspopup") };
    });
    test(!hubStyleCheck.hasPopup && hubStyleCheck.out.editorial.changed &&
      hubStyleCheck.out.brutalist.changed && hubStyleCheck.out.brutalist.exp.bw === 2,
      "P2-1/P2-3 astrolabe/brutalist 工具舱展开反馈或 aria-haspopup 异常 " + JSON.stringify(hubStyleCheck));

    await page.focus("#btn-lesson-hub");
    await page.keyboard.press("Enter");
    await page.waitForSelector("#lesson-hub-panel:not([hidden])");
    const tabFocusedPanel = await page.evaluate(() => document.activeElement?.id === "lesson-hub-panel");
    await page.keyboard.press("Tab");
    const tabInPanel = await page.evaluate(() => ({
      inPanel: document.getElementById("lesson-hub-panel").contains(document.activeElement),
      tag: document.activeElement?.tagName,
      id: document.activeElement?.id,
    }));
    test(tabFocusedPanel && tabInPanel.inPanel && tabInPanel.tag === "BUTTON",
      "P1-2 工具舱展开后向前 Tab 未进入面板按钮 " + JSON.stringify({ tabFocusedPanel, tabInPanel }));
    // Outside focusin closes hub cleanly
    await page.evaluate(() => document.querySelector(".site-brand").focus());
    test(await page.evaluate(() => document.getElementById("btn-lesson-hub").getAttribute("aria-expanded") === "false"),
      "P1-2 焦点移出工具舱后 aria-expanded 未复位");
    await page.waitForSelector("#lesson-hub-panel", { state: "hidden" });

    await page.click("#btn-lesson-hub");
    await page.waitForSelector("#lesson-hub-panel:not([hidden])");
    const hubOpen = await page.evaluate(() => {
      const panel = document.getElementById("lesson-hub-panel");
      const hubBtn = document.getElementById("btn-lesson-hub");
      return {
        fixed: getComputedStyle(document.getElementById("lesson-hub")).position === "fixed",
        reading: panel.querySelector('[data-hub-group="reading"]').offsetHeight > 0,
        practice: panel.querySelector('[data-hub-group="practice"]').offsetHeight > 0,
        danger: panel.querySelector('[data-hub-group="danger"]').offsetHeight > 0,
        focusVis: document.getElementById("btn-focus").offsetWidth > 0,
        badgeBefore: document.getElementById("lesson-hub-badge").textContent,
        noMiddleDot: !hubBtn.textContent.includes("·"),
      };
    });
    test(hubOpen.fixed && hubOpen.reading && hubOpen.practice && hubOpen.danger && hubOpen.focusVis && hubOpen.noMiddleDot,
      "D 悬浮工具舱分组、固定定位或文案异常 " + JSON.stringify(hubOpen));

    // Toggles update live WITHOUT closing popover
    await page.click("#btn-cloze");
    await page.click("#btn-focus");
    const afterToggles = await page.evaluate(() => {
      const ex = document.getElementById("btn-cloze-exit").getBoundingClientRect();
      return {
        panelStillOpen: !document.getElementById("lesson-hub-panel").hidden,
        clozeOn: document.getElementById("lesson-blocks").classList.contains("is-cloze"),
        miniVis: !document.getElementById("cloze-mini-bar").hidden && document.getElementById("btn-peek-all").offsetWidth > 0 &&
          document.getElementById("btn-hide-all").offsetWidth > 0,
        exitDesktopOk: ex.width >= 35.5 && ex.height >= 35.5,
        focusOn: document.body.classList.contains("is-focus"),
        badge: document.getElementById("lesson-hub-badge").textContent,
      };
    });
    test(afterToggles.panelStillOpen && afterToggles.clozeOn && afterToggles.miniVis && afterToggles.exitDesktopOk &&
      afterToggles.focusOn && Number(afterToggles.badge) >= 2,
      "D 开关点击误关面板、迷你条/关闭键尺寸或徽标计数错误 " + JSON.stringify(afterToggles));
    await page.click("#btn-focus");
    await page.click("#btn-cloze-exit");
    test(await page.evaluate(() => !document.getElementById("lesson-blocks").classList.contains("is-cloze") &&
      document.getElementById("cloze-mini-bar").hidden), "D 红板迷你条退出按钮失效");
    await page.keyboard.press("Escape");

    // Rail clearance at 1280x720 and 1440x900
    for (const [w, h] of [[1280, 720], [1440, 900]]) {
      await page.setViewportSize({ width: w, height: h });
      const clear = await page.evaluate(() => {
        const rail = document.querySelector(".rail");
        const nextBtn = rail.querySelector(".nextbtn");
        const hub = document.getElementById("btn-lesson-hub").getBoundingClientRect();
        const rr = rail.getBoundingClientRect();
        rail.scrollTop = rail.scrollHeight;
        const nr = nextBtn.getBoundingClientRect();
        const ov = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        return { clearRail: !ov(rr, hub), clearNext: !ov(nr, hub), railBottom: rr.bottom, hubTop: hub.top };
      });
      test(clear.clearRail && clear.clearNext, "D " + w + "x" + h + " 悬浮舱遮挡右栏下一节按钮 " + JSON.stringify(clear));
    }

    // Print auto-expands folded curiosities and hides #lesson-hub
    await page.emulateMedia({ media: "print" });
    test(await page.evaluate(() => {
      const hubVis = getComputedStyle(document.getElementById("lesson-hub")).display !== "none";
      const folds = [...document.querySelectorAll(".on-fold-body.smooth-fold")];
      return !hubVis && folds.length > 0 && folds.every(f => f.getBoundingClientRect().height > 10 &&
        getComputedStyle(f.querySelector(".on-fold-pad")).opacity === "1");
    }), "D/E 打印态未隐藏悬浮舱或未展开折叠补充块");
    await page.emulateMedia({ media: "screen" });

    // Mobile 390x844 & 360x740: node->scroll landing + .mob-stage-bar highlight, cloze mini-bar stacking + 40px close in brutalist+astrolabe, .mv-alt-bar, starmap clearance
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-read-to="starmap"]');
    await lessonReady(page);
    await lessonCard(page, 1).click();
    await page.waitForSelector('#mv-scroll[data-read-mode="node"] .read-sheet');
    await page.click('#sec-view-switch [data-read-to="scroll"]');
    await page.waitForSelector('#mv-scroll[data-read-mode="scroll"]');
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const mobCont = await page.evaluate(() => {
      const bar = document.querySelector(".site-bar").getBoundingClientRect();
      const mobBar = document.querySelector(".mob-stage-bar").getBoundingClientRect();
      const target = document.getElementById("st-node-2").getBoundingClientRect();
      const cur = document.querySelector("#stage-list-mob li.is-cur a")?.dataset.stageTarget;
      return { targetTop: target.top, stuckBottom: bar.bottom + mobBar.height, cur };
    });
    test(mobCont.cur === "st-node-2" && mobCont.targetTop >= mobCont.stuckBottom - 1 && mobCont.targetTop <= mobCont.stuckBottom + 48,
      "P1-1 390px 手机节点切顺读未落位或阶段高亮错误 " + JSON.stringify(mobCont));

    await page.click("#btn-lesson-hub");
    await page.click('[data-mv-view="print"]');
    await page.waitForSelector("body.mv-alt");
    const altMob = await page.evaluate(() => {
      const bar = document.querySelector(".mv-alt-bar");
      const back = bar.querySelector('[data-mv-view="scroll"]').getBoundingClientRect();
      const prt = document.getElementById("btn-do-print").getBoundingClientRect();
      return {
        vis: bar.offsetHeight > 0 && back.width > 50 && prt.width > 50,
        noOverflow: document.documentElement.scrollWidth <= innerWidth,
      };
    });
    test(altMob.vis && altMob.noOverflow, "C 390px .mv-alt-bar 异常或溢出 " + JSON.stringify(altMob));
    await page.click('.mv-alt-bar [data-mv-view="scroll"]');
    await page.waitForSelector("body:not(.mv-alt)");

    await page.evaluate(() => { document.documentElement.dataset.style = "brutalist"; });
    await page.click("#btn-lesson-hub");
    await page.click("#btn-cloze");
    await page.keyboard.press("Escape");
    for (const [mw, mh] of [[390, 844], [360, 740]]) {
      await page.setViewportSize({ width: mw, height: mh });
      const mobCloze = await page.evaluate(() => {
        const mini = document.getElementById("cloze-mini-bar").getBoundingClientRect();
        const hub = document.getElementById("btn-lesson-hub").getBoundingClientRect();
        const ex = document.getElementById("btn-cloze-exit").getBoundingClientRect();
        return {
          noOverflow: document.documentElement.scrollWidth <= innerWidth,
          inBounds: mini.left >= 0 && mini.right <= innerWidth + 1 && hub.right <= innerWidth + 1,
          stacked: mini.bottom <= hub.top + 1,
          exitMobOk: ex.width >= 39.5 && ex.height >= 39.5,
        };
      });
      test(mobCloze.noOverflow && mobCloze.inBounds && mobCloze.stacked && mobCloze.exitMobOk,
        "D " + mw + "px brutalist+astrolabe 红板迷你条溢出、未堆叠或退出钮小于 40px " + JSON.stringify(mobCloze));
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click("#btn-cloze-exit");
    await page.evaluate(() => { document.documentElement.dataset.style = "editorial"; });

    await page.click('[data-read-to="starmap"]');
    await lessonReady(page);
    const mobMap = await page.evaluate(() => {
      const ctrl = document.querySelector(".lsm-controls").getBoundingClientRect();
      const hub = document.getElementById("btn-lesson-hub").getBoundingClientRect();
      const banner = document.querySelector(".read-banner").getBoundingClientRect();
      return { gap: hub.left - ctrl.right, bannerH: banner.height, noOverflow: document.documentElement.scrollWidth <= innerWidth };
    });
    test(mobMap.gap >= 20 && mobMap.bannerH <= 105 && mobMap.noOverflow,
      "C/D 390px 节内星图底栏碰撞或 banner 过高 " + JSON.stringify(mobMap));

    // Package F (section + preserved TOC + site-brand nav)
    const secAttrs = await page.evaluate(() => {
      const tocA = document.querySelector('#course-side-drawer .tree a[href]');
      const crumbA = document.querySelector('.crumb a[href]');
      const nextBtn = document.querySelector('.rail .nextbtn');
      const hop = document.querySelector('.read-hop');
      return !!tocA && !!crumbA && !nextBtn.hasAttribute("href") && !!nextBtn.getAttribute("data-href") &&
        !hop.hasAttribute("href") && !!hop.getAttribute("data-href");
    });
    test(secAttrs, "F 学案页 Tier 1 data-href 或保留原生目录/面包屑链接异常");
    await Promise.all([page.waitForURL(baseUrl + "/index.html"), page.click(".site-brand")]);
    test(await page.evaluate(() => {
      const cta = document.querySelector(".ex-cta-primary");
      return !!cta && !cta.hasAttribute("href") && !!cta.getAttribute("data-href");
    }), "F 首页 .ex-cta-primary 未转为 data-href");

    console.log("  M23 目录去顶遮罩(maxShift=" + maxCourseShift.toFixed(2) + "px) / 零闪黑边 / 顶栏三态与节点顺读续接 / 悬浮阅读舱 / 去展开全部补充 / Tier 1 data-href");
  } finally {
    test(!errors.length, errors.join(" | "));
    await ctx.close();
  }
}

const timings = [];
const seconds = start => ((performance.now() - start) / 1000).toFixed(1);
async function runEngineSuite(engine) {
  console.log(`\n── Engine: ${engine.toUpperCase()} · Profile: ${profile} ──`);
  const start = performance.now();
  const channel = engine === "chromium" ? process.env.E2E_CHROMIUM_CHANNEL : undefined;
  // 每个并发槽独立启动浏览器，避免争用 WebKit 的绘制进程。各阶段独立创建
  // BrowserContext，长阶段优先，同一阶段内的多页签依然共享同一份本地存储。
  const stages = [verifyM23, verifyM22, verifyM21, verifyM18, verifyM17, verifyM16, verifyM15, verifyWave3, verifyM13, verifyM14, verifyM6, verifyM7, verifyIntegration, verifyMapAndReader,
    verifyM9Framing, verifyMovingStage, verifyReviewEntry, verifyBlindReview, verifyPluginRaces, verifyColdPrint, verifyLiveUpdates, verifyPersistence];
  const serial = [verifyM9, verifyM10, verifyM11, verifyM12];
  // WebKit 多槽冷启动抢核时，§9.5 航图可能从缓入的 1px 直接跨过整段采样窗口。
  // 与高 DPR 光栅化一样独占执行，仍须实际观察到在途帧。
  (engine === "webkit" ? serial : stages).unshift(verifyResponsive);
  async function runStages(_, index) {
    const browser = await playwright[engine].launch({ headless: true, channel });
    try {
      if (index === 0) console.log(`  ${channel || engine} ${browser.version()}`);
      while (stages.length) {
        const stage = stages.shift();
        const since = performance.now();
        console.log(`[timing] ${stage.name} start`);
        try {
          await stage(browser, engine);
        } finally {
          const elapsed = seconds(since);
          timings.push({ engine, stage: stage.name, seconds: elapsed });
          console.log(`[timing] ${stage.name}: ${elapsed}s`);
        }
      }
    } finally {
      await browser.close();
    }
  }
  try {
    const slots = Math.min(workers, stages.length);
    console.log(`[timing] cpus=${cpus} E2E_WORKERS=${slots}`);
    const results = await Promise.allSettled(Array.from({ length: slots }, runStages));
    // DPR 3 连续整屏光栅化独占一轮，避免与打印、截图和交互动效争用 CPU。
    stages.push(...serial);
    await runStages(null, slots);
    const errors = results.filter(r => r.status === "rejected").map(r => r.reason);
    if (errors.length) throw new AggregateError(errors, `${engine} 阶段异常`);
  } finally {
    timings.push({ engine, stage: "total", seconds: seconds(start) });
  }
}

try {
  for (const eng of engines) {
    await runEngineSuite(eng);
  }
} finally {
  server.close();
  console.log(`\n[timing] E2E_PROFILE=${profile}`);
  console.table(timings);
}

console.log("\n==================================================================");
if (failures) {
  console.error(`✘ Playwright (${engines.join(" + ")}) 回归发现 ${failures} 处问题`);
  process.exit(1);
} else {
  console.log(`✔ Playwright (${engines.join(" + ")}) 全部通过`);
}
