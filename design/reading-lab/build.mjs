/**
 * Learn · 新一代学案融合态终版样板构建器（Unified Next-Gen Lesson Lab）
 *
 * 独立实验沙盒，不改动主站 courses/* 与 src/*；完整复用主站 styleguide/* + motion.mjs + theme.mjs + 离线 KaTeX。
 * 核心特征：
 *   1. 无焦距尺、单一舒服顺读态 + 克制行内原词夹注（每段 ≤ 2 处）+ 按需追根究底抽屉 + 角落轻量化「展开全部/仅看主线」
 *   2. 弹性互动自然嵌入叙事流（CS 201 三视角代码工作台 / MATH 206 公理试演 + 英文证明依据）+ 篇尾助教红笔诊疗室
 *   3. 全局统一采用「零重影瀑布落纸编排」（135ms 利落退场 -> 135ms 零重叠接力按 40ms 韵律落纸；零 cloneNode 克隆残影，彻底杜绝偶发空内容）
 *   4. 按大节挂载轻工具条预览 + @media print 自动展平
 *
 * 运行：node design/reading-lab/build.mjs
 * 输出：design/reading-lab/index.html
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { siteTopbar } from "../../src/core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../../src/core/search.mjs";
import { MOTION_CSS, MOTION_JS } from "../../src/core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../../src/core/theme.mjs";
import { createMathRenderer } from "../../src/core/render-math.mjs";
import { MASTER_LESSONS } from "./master-samples.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const SG = path.join(ROOT, "styleguide");
const REL = "../../";

const BASE_CSS = ["tokens.css", "base.css", "components.css", "controls.css"]
  .map((f) => fs.readFileSync(path.join(SG, f), "utf8"))
  .join("\n");

const KATEX_INLINE = path.join(SG, "katex-inline.css");
const KATEX_CSS = fs.existsSync(KATEX_INLINE)
  ? fs.readFileSync(KATEX_INLINE, "utf8")
  : fs.readFileSync(path.join(SG, "katex.css"), "utf8");

const { K, rich } = createMathRenderer();

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const prose = (s) =>
  rich(
    String(s == null ? "" : s)
      .replace(/<code>([\s\S]*?)<\/code>/g, (_, x) => "`" + x + "`")
      .replace(/<strong>([\s\S]*?)<\/strong>/g, (_, x) => "**" + x + "**")
      .replace(/<em>([\s\S]*?)<\/em>/g, (_, x) => "⟦EM:" + x + "⟧")
      .replace(/<br\s*\/?>/g, "\n")
  )
    .replace(/⟦EM:([\s\S]*?)⟧/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");

/* ── 跨内核平滑折展组件（零 ::details-content，100% Chrome / Safari WebKit 一致） ── */
function renderFold(summaryText, bodyHtml, { compact = false, open = false } = {}) {
  return `
  <div class="rl-fold${compact ? " is-compact" : ""}${open ? " is-open" : ""}" data-fold data-deep-fold>
    <button type="button" class="rl-fold-btn" data-fold-btn data-press aria-expanded="${open ? "true" : "false"}">
      <span class="rl-fold-chev" aria-hidden="true"></span>
      <span class="rl-fold-lbl">${summaryText}</span>
    </button>
    <div class="smooth-fold${open ? " is-open" : ""}" data-fold-body>
      <div class="smooth-fold-in">
        <div class="rl-fold-pad">${bodyHtml}</div>
      </div>
    </div>
  </div>`;
}

/* ── 带克制行内原词夹注的自然段落（默认收起，随手点开原地长出，不造视觉斑点） ── */
function renderParagraph(p, secId, pIdx) {
  const gMap = {};
  (p.glosses || []).forEach((g) => {
    gMap[g.key] = g;
  });
  const tokens = [];
  const tmp = p.text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    const idx = tokens.length;
    tokens.push(key);
    return `⟦GL:${idx}⟧`;
  });
  let html = prose(tmp);
  tokens.forEach((key, idx) => {
    const g = gMap[key];
    const uid = `${secId}-p${pIdx}-${key}`;
    const label = g ? g.inline || g.label : key;
    const isCode = !!(g && g.isCode);
    const btn = `<button type="button" class="gl-anchor${isCode ? " is-code" : ""}" data-gl-key="${esc(uid)}" data-press aria-expanded="false"><span>${esc(label)}</span><i class="gl-plus" aria-hidden="true"></i></button>`;
    html = html.replace(`⟦GL:${idx}⟧`, btn);
  });

  const glossStack = (p.glosses || []).length
    ? `<div class="gl-stack">${p.glosses
        .map((g) => {
          const uid = `${secId}-p${pIdx}-${g.key}`;
          return `
          <div class="smooth-fold gl-fold" data-gl-box="${esc(uid)}">
            <div class="smooth-fold-in">
              <div class="gl-card">
                <div class="gl-card-hd">
                  <span class="gl-dot" aria-hidden="true"></span>
                  <strong>${esc(g.label)}</strong>
                  <button type="button" class="gl-close" data-gl-close="${esc(uid)}" data-press aria-label="收起夹注">收起</button>
                </div>
                <p>${prose(g.body)}</p>
              </div>
            </div>
          </div>`;
        })
        .join("")}</div>`
    : "";

  return `<p class="ml-p">${html}</p>${glossStack}`;
}

/* ── CS 201 三视角交互代码工作台（逐词解剖 / Python 对照 / 动手删词试错） ── */
function renderCodeWorkbench(w) {
  const byLine = { 1: [], 2: [], 3: [] };
  w.tokens.forEach((t, idx) => {
    byLine[t.line].push({ ...t, idx });
  });
  const tokBtn = (t) =>
    `<button type="button" class="ed-tok${t.id === "t-static" ? " is-on" : ""}" data-ed-tok="${esc(t.id)}" data-press>${esc(t.code)}</button>`;

  const renderedTokens = w.tokens.map((t) => ({
    ...t,
    short: prose(t.short),
    why: prose(t.why),
    python: t.python ? prose(t.python) : "",
    depth: t.depth ? prose(t.depth) : ""
  }));

  return `
  <div class="ed-widget" data-dissector>
    <div class="ed-w-head">
      <div>
        <div class="ed-kicker">${esc(w.kicker)}</div>
        <h4>${esc(w.heading)}</h4>
        <p class="ed-hint">${esc(w.hint)}</p>
      </div>
      <div class="ed-mini-seg" data-wb-seg data-slide-group data-slide-clip role="tablist" aria-label="切换工作台视角">
        <button type="button" class="is-on" data-view="dissect" data-press role="tab" aria-selected="true">逐词解剖</button>
        <button type="button" data-view="compare" data-press role="tab" aria-selected="false">对照 Python</button>
        <button type="button" data-view="breaker" data-press role="tab" aria-selected="false">删词看报错</button>
      </div>
    </div>

    <div class="ed-view is-on" data-view-pane="dissect">
      <div class="ed-code-stage" role="group" aria-label="可点击代码词块">
        <div class="ed-cline"><span class="ed-lno">1</span>${tokBtn(byLine[1][0])} ${tokBtn(byLine[1][1])} <span class="ed-punc">{</span></div>
        <div class="ed-cline"><span class="ed-lno">2</span>  ${tokBtn(byLine[2][0])} ${tokBtn(byLine[2][1])} ${tokBtn(byLine[2][2])} ${tokBtn(byLine[2][3])}<span class="ed-punc">(</span>${tokBtn(byLine[2][4])}<span class="ed-punc">) {</span></div>
        <div class="ed-cline"><span class="ed-lno">3</span>    ${tokBtn(byLine[3][0])}<span class="ed-punc">;</span></div>
        <div class="ed-cline"><span class="ed-lno">4</span>  <span class="ed-punc">}</span></div>
        <div class="ed-cline"><span class="ed-lno">5</span><span class="ed-punc">}</span></div>
      </div>
      <div class="ed-tok-panel" data-ed-panel aria-live="polite"></div>
      <script type="application/json" data-ed-tokens>${JSON.stringify(renderedTokens).replace(/</g, "\\u003c")}</script>
    </div>

    <div class="ed-view" data-view-pane="compare">
      <div class="ed-cmp-grid">
        <div class="ed-cmp-box">
          <div class="ed-cmp-lbl">Python（平时藏起来的等价结构）</div>
          <pre><code>${esc(w.pyVsJava.py)}</code></pre>
        </div>
        <div class="ed-cmp-box">
          <div class="ed-cmp-lbl">Java（全部显式写出来）</div>
          <pre><code>${esc(w.pyVsJava.java)}</code></pre>
        </div>
      </div>
      <p class="ed-cmp-note">${prose(w.pyVsJava.bridge)}</p>
    </div>

    <div class="ed-view" data-view-pane="breaker">
      <div class="soc-breaker" data-breaker>
        <div class="soc-code-bar">
          <span class="soc-punc">public class Main {</span><br>
          <span class="soc-indent"></span>
          ${w.breakerPieces
            .map(
              (p) =>
                `<button type="button" class="soc-del-btn" data-press data-b-stage="${esc(p.stage)}" data-b-err="${esc(p.err)}" data-b-exp="${esc(prose(p.explain))}"><span>${esc(p.code)}</span><em>× 删掉试试</em></button>`
            )
            .join(" ")}
          <span class="soc-punc">main(...) { ... } }</span>
        </div>
        <div class="soc-term" data-breaker-out aria-live="polite">
          <span class="soc-term-idle">点上面任意一个词，假装把它从代码里删掉，观察 javac 编译期或 JVM 运行期会怎么报错。</span>
        </div>
      </div>
    </div>
  </div>`;
}

/* ── MATH 206 三公理 + 偷懒省略试演 ── */
function renderAxiomsAndNaive(w) {
  return `
  <div class="ax-grid">
    ${w.axioms
      .map(
        (ax) => `
      <div class="ax-card">
        <div class="ax-en">${esc(ax.en)}</div>
        <div class="ax-zh">${esc(ax.zh)}</div>
        <div class="ax-math">${K(ax.math)}</div>
        <p>${esc(ax.desc)}</p>
      </div>`
      )
      .join("")}
  </div>
  <div class="nv-card" data-naive-lab>
    <div class="ed-kicker">动手试演 · 少写半个前提会怎样？</div>
    <div class="nv-btns">
      ${w.trials
        .map(
          (tr, ti) => `
        <button type="button" class="nv-btn" data-nv="${ti}" data-press>
          <span>${esc(tr.label)}</span>
          <em>试演 →</em>
        </button>`
        )
        .join("")}
    </div>
    <div class="smooth-fold nv-out-fold" data-nv-fold>
      <div class="smooth-fold-in">
        <div class="nv-out" data-nv-out aria-live="polite"></div>
      </div>
    </div>
    <script type="application/json" data-nv-data>${JSON.stringify(
      w.trials.map((t) => ({ crash: prose(t.crash), lesson: prose(t.lesson) }))
    ).replace(/</g, "\\u003c")}</script>
  </div>`;
}

/* ── MATH 206 DKU 英文证明依据交互 ── */
function renderProofInspector(w) {
  const noteMap = {};
  w.steps.forEach((st) => {
    noteMap[st.key] = prose(st.note);
  });
  return `
  <div class="ed-widget" data-proof-lab>
    <div class="ed-w-head">
      <div>
        <div class="ed-kicker">${esc(w.kicker)}</div>
        <h4>${esc(w.heading)}</h4>
        <p class="ed-hint">${prose(w.problem)}</p>
      </div>
    </div>
    <div class="pf-lines">
      ${w.steps
        .map(
          (st, idx) => `
        <div class="pf-row">
          <span class="pf-step">${esc(st.step)}</span>
          <div class="pf-txt">${prose(st.text)}</div>
          <button type="button" class="pf-tag${idx === 0 ? " is-on" : ""}" data-pf="${esc(st.key)}" data-press>${esc(st.tag)}</button>
        </div>`
        )
        .join("")}
    </div>
    <div class="pf-note" data-pf-note aria-live="polite"></div>
    <script type="application/json" data-pf-data>${JSON.stringify(noteMap).replace(/</g, "\\u003c")}</script>
  </div>`;
}

/* ── 助教红笔诊疗室（干净手批卷面 + 原地错改对照 + 三键切换） ── */
function renderClinic(cl) {
  const totalBugs = cl.lines.filter((l) => l.bug).length;
  const isMath = cl.paperKind === "math";

  const rowsHtml = cl.lines
    .map((l, idx) => {
      const hasBug = !!l.bug;
      const lineBody = isMath ? prose(l.code) : `<code>${esc(l.code)}</code>`;
      const inlineFixHtml = hasBug
        ? `
        <div class="smooth-fold cl-inline-fix" data-cl-inline-fix>
          <div class="smooth-fold-in">
            <div class="cl-diff-bar">
              <div class="cl-diff-code"><span class="cl-diff-k">订正</span><span>${isMath ? prose(l.bug.fix) : `<code>${esc(l.bug.fix)}</code>`}</span></div>
              <p class="cl-diff-note">${prose(l.bug.note)}</p>
            </div>
          </div>
        </div>`
        : "";

      const diagHtml = hasBug
        ? `
          <div class="cl-diag" data-cl-diag>
            <div class="cl-diag-q"><strong>红笔诊断：</strong>${prose(l.bug.prompt)}</div>
            <div class="cl-diag-opts">
              ${l.bug.opts
                .map(
                  (o, oi) => `
                <button type="button" class="ed-opt cl-opt" data-ok="${o.ok ? "1" : "0"}" data-why="${esc(prose(o.why))}" data-press>
                  <span class="ed-opt-k">${String.fromCharCode(65 + oi)}</span>
                  <span>${esc(o.text)}</span>
                </button>`
                )
                .join("")}
            </div>
            <div class="cl-diag-fb" data-cl-fb aria-live="polite"></div>
          </div>`
        : `<div class="cl-ok-box"><strong>✓ 这一${isMath ? "步" : "行"}规范无误：</strong>${prose(l.okNote)}</div>`;

      return `
      <div class="cl-row${hasBug ? " has-bug" : " is-clean"}" data-cl-row="${idx}" data-has-bug="${hasBug ? "1" : "0"}">
        <button type="button" class="cl-line-btn" data-cl-trigger data-press aria-expanded="false">
          <span class="cl-lno">${isMath ? `${l.no}.` : l.no}</span>
          <span class="cl-text"><span class="cl-text-inner">${lineBody}</span></span>
          <span class="cl-mark" data-cl-mark aria-hidden="true">批改</span>
        </button>
        ${inlineFixHtml}
        <div class="smooth-fold cl-drawer" data-cl-drawer>
          <div class="smooth-fold-in">${diagHtml}</div>
        </div>
      </div>`;
    })
    .join("");

  return `
  <section class="cl-paper ${isMath ? "is-math" : "is-code"}" data-clinic-root data-total-bugs="${totalBugs}">
    <header class="cl-paper-hd">
      <div class="cl-hd-top">
        <div>
          <div class="cl-doc-title">${esc(cl.docTitle)}</div>
          <div class="cl-doc-meta">${esc(cl.docMeta)} · 点击下方任意一${isMath ? "步" : "行"}即可落笔</div>
        </div>
        <span class="cl-score" data-cl-score>已揪出 0 / ${totalBugs} 处</span>
      </div>
      <div class="cl-hd-bar">
        <div class="ed-mini-seg cl-view-seg" data-cl-view-seg data-slide-group data-slide-clip role="tablist" aria-label="切换卷面视图">
          <button type="button" class="is-on" data-cl-view="diff" data-press role="tab" aria-selected="true">红笔错改对照</button>
          <button type="button" data-cl-view="clean" data-press role="tab" aria-selected="false">纯净满分卷</button>
        </div>
        <div class="cl-hd-acts">
          <button type="button" class="cl-act-btn" data-cl-reveal-all data-press>全部亮出红笔</button>
          <button type="button" class="cl-act-btn" data-cl-reset data-press>重置批改</button>
        </div>
      </div>
    </header>

    <div class="cl-pane is-on" data-cl-pane="diff">
      <div class="cl-lines">${rowsHtml}</div>
    </div>

    <div class="cl-pane" data-cl-pane="clean">
      <div class="cl-clean-wrap">
        <div class="cl-clean-k">${esc(cl.goldTitle)}</div>
        <pre class="cl-gold-pre${isMath ? " is-math-pre" : ""}"><code>${esc(cl.goldCode)}</code></pre>
      </div>
    </div>
  </section>`;
}

/* ── 渲染一整节融合态学案 ── */
function renderMasterLesson(lesson) {
  const sectionsHtml = lesson.sections
    .map((sec) => {
      const parasHtml = (sec.paragraphs || [])
        .map((p, pi) => renderParagraph(p, `${lesson.id}-${sec.id}`, pi))
        .join("");
      let widgetHtml = "";
      if (sec.widget) {
        if (sec.widget.kind === "code-workbench") widgetHtml = renderCodeWorkbench(sec.widget);
        else if (sec.widget.kind === "axioms-and-naive") widgetHtml = renderAxiomsAndNaive(sec.widget);
        else if (sec.widget.kind === "proof-inspector") widgetHtml = renderProofInspector(sec.widget);
      }
      const clinicHtml = sec.clinic ? renderClinic(sec.clinic) : "";
      const curiosHtml = (sec.curiosities || []).length
        ? `<div class="ml-curios">${sec.curiosities.map((c) => renderFold(esc(c.q), `<p>${prose(c.a)}</p>`, { compact: true })).join("")}</div>`
        : "";

      return `
      <section class="ml-sec" data-sec-id="${esc(sec.id)}">
        <div class="ml-sec-top">
          <div>
            <div class="ed-sec-no">${esc(sec.no)}</div>
            <h3>${esc(sec.heading)}</h3>
          </div>
          <div class="ml-sec-tools" aria-label="本节工具">
            <button type="button" class="ml-tool-btn" data-sec-copy="${esc(sec.heading)}" data-press>复制给 AI</button>
            <button type="button" class="ml-tool-btn" data-sec-star data-press aria-pressed="false">☆ 标疑难</button>
          </div>
        </div>
        ${parasHtml}
        ${widgetHtml}
        ${clinicHtml}
        ${curiosHtml}
      </section>`;
    })
    .join("");

  const summaryHtml = (lesson.summaryPoints || [])
    .map((s) => `<li>${prose(s)}</li>`)
    .join("");

  return `
  <article class="ml-article">
    <header class="ml-header">
      <div class="ed-meta-row">
        <span class="ed-course-tag">${esc(lesson.course)}</span>
        <span class="ed-scope-tag">${esc(lesson.sectionTag)}</span>
      </div>
      <h2>${esc(lesson.title)}</h2>
      <div class="ed-en">${esc(lesson.titleEn)}</div>
    </header>

    ${sectionsHtml}

    <section class="ml-summary">
      <div class="ed-sec-no">本节带走 3 句话</div>
      <ul>${summaryHtml}</ul>
    </section>
  </article>`;
}

const LAB_CSS = `
.rl-wrap { max-width: 980px; margin: 0 auto; padding: 20px 22px 96px; }
.rl-wrap :is(p, li, .ed-tp-row, .ed-tp-short, .soc-term, .gl-card, .cl-diag-q, .cl-ok-box, .cl-diff-note, .nv-out, .pf-note) code {
  font: 700 0.88em/1.4 ui-monospace, SFMono-Regular, Menlo, monospace;
  padding: 1px 6px; border-radius: 6px;
  background: var(--lab-surface-3); color: var(--ink);
  border: 1px solid var(--lab-border-soft);
}

/* 极简顶部单行切换栏（无 3 档焦距尺、无 3 行冗余控制台） */
.ml-bar {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 10px 14px; margin-bottom: 34px;
  background: var(--lab-surface-2); border: 1.5px solid var(--line); border-radius: 15px;
}
.rl-seg-frame {
  min-width: 0; max-width: 100%;
  background: var(--lab-surface); border: 1.5px solid var(--line); border-radius: 11px;
  overflow: hidden;
}
.rl-seg-scroll { overflow-x: auto; scrollbar-width: none; padding: 3px; }
.rl-seg-scroll::-webkit-scrollbar { display: none; }
.rl-seg {
  display: inline-flex; flex-wrap: nowrap; gap: 4px;
  background: transparent; border: 0; border-radius: 8px; --thumb-r: 8px;
}
.rl-seg button {
  border: 0; background: transparent; color: var(--ink2); border-radius: 8px;
  padding: 7px 14px; font: 700 13px/1.25 var(--sans); cursor: pointer; white-space: nowrap;
  transition: color var(--dur-fast) var(--ease-out);
}
.rl-seg button:hover { color: var(--ink); }
.rl-seg button.is-on { color: var(--on-accent); font-weight: 800; }
.rl-seg:not(.has-thumb) button.is-on { background: var(--accent); }
.xa-night .rl-seg:not(.has-thumb) button.is-on { background: var(--night-pill-bg, var(--accent-deep)); }

.ml-bar-right { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ml-depth-btn {
  border: 1.5px solid var(--lab-border-soft); border-radius: 999px; background: var(--lab-surface);
  color: var(--ink2); font: 700 12.5px var(--sans); padding: 6px 13px; cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.ml-depth-btn:hover { border-color: var(--line); color: var(--ink); }
.ml-depth-btn.is-on { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }

/* ══ 全局唯一过渡物理：零重影瀑布落纸编排（135ms 利落退场 -> 135ms 零重叠接力落纸） ══ */
.rl-stage-stack {
  position: relative;
  transition: height 440ms cubic-bezier(.22, 1, .36, 1);
}
.rl-stage-stack.is-swapping { overflow-x: clip; overflow-y: visible; }
.rl-lesson-pane { display: none; }
.rl-lesson-pane.is-on { display: block; position: relative; z-index: 2; }
.rl-lesson-pane.is-leaving {
  display: block; position: absolute; top: 0; left: 0; right: 0; z-index: 1;
  pointer-events: none;
  will-change: transform, opacity, filter;
  animation: rl-cas-out 135ms cubic-bezier(.4, 0, 1, 1) forwards;
}
.rl-lesson-pane.is-entering .rl-cas-item {
  opacity: 0;
  will-change: transform, opacity;
  animation: rl-cas-in 390ms cubic-bezier(.22, 1, .36, 1) calc(135ms + var(--ci, 0) * 40ms) both;
}
@keyframes rl-cas-out {
  from { opacity: 1; filter: blur(0px); transform: translate3d(0, 0, 0); }
  to { opacity: 0; filter: blur(2px); transform: translate3d(0, -6px, 0); }
}
@keyframes rl-cas-in {
  from { opacity: 0; transform: translate3d(0, 14px, 0) scale(.994); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

/* ── 开放书页排版（无厚框卡片疲劳） ── */
.ml-article { max-width: 760px; margin: 0 auto; }
.ml-header { padding-bottom: 24px; margin-bottom: 28px; border-bottom: 1px solid var(--line-hair); }
.ed-meta-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.ed-course-tag {
  font: 800 12px ui-monospace, monospace; padding: 3px 10px; border-radius: 999px;
  background: var(--accent); color: var(--on-accent);
}
.xa-night .ed-course-tag { background: var(--night-pill-bg, var(--accent-deep)); }
.ed-scope-tag {
  font: 700 12px var(--sans); padding: 3px 10px; border-radius: 999px;
  background: var(--lab-surface-2); color: var(--ink2); border: 1px solid var(--lab-border-soft);
}
.ml-header h2 {
  margin: 0 0 8px; font: 800 clamp(25px, 3.6vw, 35px)/1.28 var(--round); color: var(--ink); letter-spacing: -.02em;
}
.ed-en { font: 700 13.5px ui-monospace, monospace; color: var(--accent); }

.ml-sec { margin: 0 0 38px; padding-bottom: 34px; border-bottom: 1px dashed var(--lab-border-soft); }
.ml-sec:last-of-type { border-bottom: 0; padding-bottom: 6px; }
.ml-sec-top {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex-wrap: wrap;
  margin-bottom: 14px;
}
.ed-sec-no {
  font: 800 12px var(--sans); letter-spacing: .06em; color: var(--accent);
  text-transform: uppercase; margin-bottom: 5px;
}
.ml-sec h3 { margin: 0; font: 800 clamp(19px, 2.3vw, 22px)/1.38 var(--round); color: var(--ink); }

/* 按大节轻挂载工具栏（悬停显现，替代过去每段厚卡书耳） */
.ml-sec-tools {
  display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto;
  opacity: .52; transition: opacity var(--dur-fast) var(--ease-out);
}
.ml-sec:hover .ml-sec-tools,
.ml-sec:focus-within .ml-sec-tools,
.ml-sec-tools.has-star { opacity: 1; }
.ml-tool-btn {
  border: 1px solid var(--lab-border-soft); border-radius: 999px; background: var(--lab-surface);
  color: var(--ink2); font: 700 11.5px var(--sans); padding: 4px 10px; cursor: pointer;
  transition: border-color var(--dur-fast) var(--ease-out), color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.ml-tool-btn:hover { border-color: var(--line); color: var(--ink); background: var(--lab-surface-2); }
.ml-tool-btn.is-starred { border-color: var(--primary); background: var(--primary-bg); color: var(--primary-ink); }

.ml-p { margin: 0 0 15px; font-size: 16.5px; line-height: 2.04; color: var(--ink); }

/* 克制行内原词夹注（极轻下划点线，不抢正文视线） */
.gl-anchor {
  display: inline-flex; align-items: baseline; gap: 4px;
  padding: 0 5px 1px; margin: 0 1px; border: 0; border-radius: 6px;
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  color: var(--accent); font: 800 0.95em/1.5 var(--sans); cursor: pointer;
  border-bottom: 1.5px dotted color-mix(in srgb, var(--accent) 72%, transparent);
  vertical-align: baseline;
}
.gl-anchor.is-code {
  font: 700 0.88em/1.46 ui-monospace, SFMono-Regular, Menlo, monospace;
  padding: 1px 7px; border: 1px dashed color-mix(in srgb, var(--accent) 52%, transparent);
  background: color-mix(in srgb, var(--accent) 8%, var(--lab-surface));
}
.gl-anchor:hover { background: color-mix(in srgb, var(--accent) 16%, transparent); }
.gl-anchor.is-open { background: var(--accent-soft); border-bottom-style: solid; }
.gl-anchor.is-code.is-open { border-style: solid; border-color: var(--accent); }
.gl-plus { display: inline-block; position: relative; width: 8px; height: 8px; flex: 0 0 auto; transform: translateY(-1px); }
.gl-plus::before, .gl-plus::after {
  content: ""; position: absolute; left: 0; top: 3.5px; width: 8px; height: 1.5px;
  background: currentColor; border-radius: 2px;
  transition: transform var(--dur-spring) var(--ease-spring), opacity var(--dur-fast) var(--ease-out);
}
.gl-plus::after { transform: rotate(90deg); }
.gl-anchor.is-open .gl-plus::after { transform: rotate(0deg); opacity: 0; }

.gl-stack { margin: -4px 0 14px; display: flex; flex-direction: column; }
.gl-fold.is-open { margin-top: 8px; }
.gl-card {
  padding: 12px 16px; border-radius: 13px;
  background: var(--lab-surface-2); border: 1.5px solid var(--lab-border-soft);
  transition: border-color var(--dur-mid) var(--ease-out), background-color var(--dur-mid) var(--ease-out);
}
.gl-card.is-ping { border-color: var(--accent); background: var(--accent-soft); }
.gl-card-hd { display: flex; align-items: center; gap: 8px; margin-bottom: 5px; }
.gl-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); flex: 0 0 auto; }
.gl-card-hd strong { font: 800 13.5px var(--sans); color: var(--ink); }
.gl-close {
  margin-left: auto; border: 0; background: transparent; color: var(--ink2);
  font: 700 12px var(--sans); cursor: pointer; padding: 2px 6px; border-radius: 6px;
}
.gl-close:hover { color: var(--ink); background: var(--lab-surface); }
.gl-card p { margin: 0; font-size: 14.5px; line-height: 1.88; color: var(--ink); }

/* 追根究底跨内核折叠 */
.ml-curios { margin-top: 16px; }
.rl-fold {
  margin: 10px 0; border-radius: 13px; border: 1.5px dashed var(--lab-border-soft);
  background: var(--lab-surface-2);
  transition: border-color var(--dur-fast) var(--ease-out), background-color var(--dur-fast) var(--ease-out);
}
.rl-fold.is-open { border-style: solid; border-color: var(--line); background: var(--lab-surface); }
.rl-fold-btn {
  width: 100%; text-align: left; border: 0; background: transparent; cursor: pointer;
  display: flex; align-items: center; gap: 10px; padding: 10px 14px; min-height: 42px;
  font: 700 14px/1.55 var(--sans); color: var(--ink);
}
.rl-fold-chev {
  flex: 0 0 auto; width: 8px; height: 8px;
  border-right: 2px solid var(--accent); border-bottom: 2px solid var(--accent);
  transform: rotate(-45deg); transition: transform var(--dur-spring) var(--ease-spring);
}
.rl-fold.is-open > .rl-fold-btn .rl-fold-chev { transform: rotate(45deg) translateY(-1px); }
.rl-fold-pad { padding: 2px 16px 14px 32px; }
.rl-fold-pad p { margin: 0; font-size: 14.5px; line-height: 1.88; color: var(--ink2); }

/* ── 交互工作台（只有真正的交互实验才用纸面舞台） ── */
.ed-widget {
  margin: 20px 0 22px; padding: 20px 22px;
  background: var(--lab-surface); border: 2px solid var(--line); border-radius: 18px;
  box-shadow: 4px 4px 0 var(--line);
}
.ed-w-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.ed-kicker { font: 800 11.5px ui-monospace, monospace; color: var(--accent); margin-bottom: 4px; }
.ed-w-head h4 { margin: 0 0 4px; font: 800 18px/1.35 var(--round); color: var(--ink); }
.ed-hint { margin: 0; font-size: 13.5px; color: var(--ink2); line-height: 1.65; }

.ed-mini-seg {
  display: inline-flex; padding: 3px; gap: 3px; background: var(--lab-surface-2);
  border: 1.5px solid var(--line); border-radius: 10px; --thumb-r: 7px;
}
.ed-mini-seg button {
  border: 0; background: transparent; color: var(--ink2); font: 700 12px var(--sans);
  padding: 5px 11px; border-radius: 7px; cursor: pointer; white-space: nowrap;
}
.ed-mini-seg button.is-on { color: var(--on-accent); font-weight: 800; }
.ed-mini-seg:not(.has-thumb) button.is-on { background: var(--accent); }
.ed-view { display: none; }
.ed-view.is-on { display: block; animation: lab-swap-in 280ms var(--ease-fold) both; }

.ed-code-stage {
  padding: 16px 18px; border-radius: 13px; border: 1.5px solid var(--lab-border-soft);
  background: var(--lab-surface-2); font: 600 14.5px/2.25 ui-monospace, SFMono-Regular, Menlo, monospace;
  overflow-x: auto;
}
.ed-cline { white-space: pre; }
.ed-lno { display: inline-block; width: 22px; color: var(--ink2); opacity: .65; user-select: none; }
.ed-punc { color: var(--ink2); }
.ed-tok {
  display: inline-block; padding: 1px 8px; margin: 1px 0;
  border: 1.5px solid var(--lab-border-soft); border-radius: 8px;
  background: var(--lab-surface); color: var(--ink);
  font: 700 14px/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; cursor: pointer;
}
.ed-tok:hover { border-color: var(--accent); transform: translateY(-1px); }
.ed-tok.is-on { background: var(--accent); color: var(--on-accent); border-color: var(--line); box-shadow: 2px 2px 0 var(--line); }
.xa-night .ed-tok.is-on { background: var(--night-pill-bg, var(--accent-deep)); border-color: var(--accent); }

.ed-tok-panel {
  margin-top: 14px; padding: 16px 18px; border-radius: 13px;
  background: var(--lab-surface-2); border: 1.5px solid var(--lab-border-soft);
}
.ed-tp-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
.ed-tp-code { font: 800 17px ui-monospace, monospace; color: var(--accent); }
.ed-tp-role { font: 700 12px var(--sans); color: var(--ink2); }
.ed-tp-short { margin: 0 0 10px; font: 700 15.5px/1.75 var(--sans); color: var(--ink); }
.ed-tp-row { margin: 8px 0; font-size: 14.5px; line-height: 1.85; color: var(--ink); }
.ed-tp-row b { color: var(--accent); }

.ed-cmp-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
.ed-cmp-box { background: var(--lab-surface-2); border: 1.5px solid var(--lab-border-soft); border-radius: 12px; overflow: hidden; }
.ed-cmp-lbl { padding: 7px 12px; font: 800 12px var(--sans); color: var(--ink2); border-bottom: 1px solid var(--lab-border-soft); }
.ed-cmp-box pre { margin: 0; padding: 12px 13px; font: 600 12.5px/1.7 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-x: auto; color: var(--ink); }
.ed-cmp-note { margin: 12px 0 0; font-size: 14.5px; line-height: 1.85; color: var(--ink); }

.soc-code-bar {
  padding: 15px 16px; border-radius: 12px; background: var(--lab-surface-2);
  border: 1.5px solid var(--lab-border-soft); font: 600 14px/2.3 ui-monospace, monospace;
}
.soc-indent { display: inline-block; width: 16px; }
.soc-punc { color: var(--ink2); }
.soc-del-btn {
  display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; margin: 2px 0;
  border-radius: 8px; border: 1.5px solid var(--line); background: var(--lab-surface);
  color: var(--ink); font: 700 13.5px ui-monospace, monospace; cursor: pointer;
}
.soc-del-btn em { font: 700 10.5px var(--sans); color: var(--primary-ink); font-style: normal; opacity: .85; }
.soc-del-btn.is-struck { text-decoration: line-through; opacity: .6; border-style: dashed; background: var(--primary-bg); }
.soc-term {
  margin-top: 12px; padding: 13px 15px; border-radius: 12px;
  background: var(--lab-surface-2); border: 1.5px solid var(--lab-border-soft);
  font-size: 14px; line-height: 1.8; color: var(--ink);
}
.soc-term-idle { color: var(--ink2); }
.soc-err-line {
  margin: 6px 0 8px; padding: 8px 10px; border-radius: 8px;
  background: var(--primary-bg); color: var(--primary-ink); font: 700 12.5px/1.55 ui-monospace, monospace; overflow-x: auto;
}

/* MATH 206 三公理与朴素试演 + 英文证明 */
.ax-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 16px 0 18px; }
.ax-card {
  padding: 15px 16px; border-radius: 14px; background: var(--lab-surface);
  border: 1.5px solid var(--lab-border-soft);
}
.ax-en { font: 800 12px ui-monospace, monospace; color: var(--accent); }
.ax-zh { font: 800 16px var(--round); color: var(--ink); margin: 3px 0 8px; }
.ax-math { padding: 8px 6px; text-align: center; background: var(--lab-surface-2); border-radius: 9px; margin-bottom: 8px; overflow-x: auto; }
.ax-card p { margin: 0; font-size: 13.5px; line-height: 1.65; color: var(--ink2); }

.nv-card {
  margin: 14px 0 18px; padding: 16px 18px; border-radius: 16px;
  background: var(--lab-surface); border: 1.5px solid var(--line);
}
.nv-btns { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.nv-btn {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; text-align: left;
  padding: 11px 14px; border-radius: 12px; border: 1.5px solid var(--lab-border-soft);
  background: var(--lab-surface-2); color: var(--ink); font: 700 14px/1.55 var(--sans); cursor: pointer;
}
.nv-btn em { font: 800 12px var(--sans); font-style: normal; color: var(--accent); white-space: nowrap; }
.nv-btn:hover { border-color: var(--line); }
.nv-btn.is-on { border-color: var(--primary); background: var(--primary-bg); }
.nv-btn.is-on em { color: var(--primary-ink); }
.nv-out-fold.is-open { margin-top: 12px; }
.nv-out { padding: 13px 16px; border-radius: 12px; background: var(--lab-surface-2); border: 1.5px solid var(--primary); }
.nv-crash { font: 700 14px/1.8 var(--sans); color: var(--primary-ink); margin-bottom: 7px; }
.nv-lesson { font: 600 14px/1.85 var(--sans); color: var(--ink); }

.pf-lines { display: flex; flex-direction: column; gap: 8px; }
.pf-row {
  display: grid; grid-template-columns: 58px minmax(0, 1fr) auto; gap: 10px; align-items: center;
  padding: 10px 12px; border-radius: 11px; background: var(--lab-surface-2); border: 1px solid var(--lab-border-soft);
}
.pf-step { font: 800 11.5px ui-monospace, monospace; color: var(--ink2); }
.pf-txt { font-size: 14.5px; line-height: 1.75; color: var(--ink); }
.pf-tag {
  border: 1.5px solid var(--line); border-radius: 999px; background: var(--lab-surface);
  color: var(--accent); font: 800 12px ui-monospace, monospace; padding: 5px 11px; cursor: pointer; white-space: nowrap;
}
.pf-tag.is-on { background: var(--accent); color: var(--on-accent); }
.xa-night .pf-tag.is-on { background: var(--night-pill-bg, var(--accent-deep)); border-color: var(--accent); }
.pf-note {
  margin-top: 12px; padding: 13px 16px; border-radius: 12px;
  background: var(--lab-surface-2); border: 1.5px solid var(--lab-border-soft);
  font-size: 14.5px; line-height: 1.85; color: var(--ink);
}

/* ── 助教红笔诊疗室 ── */
.cl-paper {
  margin: 18px 0 12px; border-radius: 18px; background: var(--lab-surface);
  border: 2px solid var(--line); box-shadow: 4px 4px 0 var(--line); overflow: hidden;
}
.cl-paper-hd {
  display: flex; flex-direction: column; gap: 12px;
  padding: 16px 20px; background: var(--lab-surface-2); border-bottom: 1.5px solid var(--lab-border-soft);
}
.cl-hd-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.cl-hd-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.cl-hd-acts { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.cl-doc-title { font: 800 15.5px ui-monospace, monospace; color: var(--ink); }
.cl-paper.is-math .cl-doc-title { font: 800 16.5px var(--round); letter-spacing: .01em; }
.cl-doc-meta { font: 600 12.5px var(--sans); color: var(--ink2); margin-top: 3px; }
.cl-act-btn {
  border: 1.5px solid var(--lab-border-soft); border-radius: 999px; background: var(--lab-surface);
  color: var(--ink2); font: 700 12px var(--sans); padding: 5px 12px; cursor: pointer;
}
.cl-act-btn:hover { border-color: var(--line); color: var(--ink); background: var(--lab-surface-3); }
.cl-score {
  display: inline-flex; align-items: center; padding: 4px 12px; border-radius: 999px;
  background: var(--primary-bg); color: var(--primary-ink); border: 1px solid color-mix(in srgb, var(--primary) 55%, transparent);
  font: 800 12.5px var(--sans); transition: transform var(--dur-spring) var(--ease-spring), background var(--dur-fast) var(--ease-out);
}
.cl-score.is-done { background: var(--accent-soft); color: var(--accent); border-color: var(--accent); }
.cl-score.is-bump { transform: scale(1.09); }

.cl-pane { display: none; }
.cl-pane.is-on { display: block; animation: lab-swap-in 280ms var(--ease-fold) both; }

.cl-lines { display: flex; flex-direction: column; }
.cl-row { border-bottom: 1px dashed color-mix(in srgb, var(--lab-border-soft) 72%, transparent); }
.cl-row:last-child { border-bottom: 0; }
.cl-line-btn {
  width: 100%; border: 0; background: transparent; text-align: left; cursor: pointer;
  display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: baseline; padding: 0; color: var(--ink);
  transition: background-color var(--dur-fast) var(--ease-out);
}
.cl-line-btn:hover { background: color-mix(in srgb, var(--accent) 5%, transparent); }
.cl-lno {
  padding: 15px 12px 15px 14px; text-align: right;
  font: 700 12.5px ui-monospace, monospace; color: var(--ink2); opacity: .65; user-select: none;
  border-right: 1.5px solid var(--lab-border-soft);
}
.cl-paper.is-math .cl-lno { border-right-color: color-mix(in srgb, var(--primary) 30%, var(--lab-border-soft)); }
.cl-text { padding: 14px 16px; min-width: 0; }
.cl-paper.is-code .cl-text { font: 600 14px/1.8 ui-monospace, SFMono-Regular, Menlo, monospace; overflow-x: auto; }
.cl-paper.is-code .cl-text code { border: 0; background: transparent; padding: 0; font: inherit; color: inherit; white-space: pre-wrap; word-break: break-word; }
.cl-paper.is-math .cl-text { font: 600 15.5px/1.9 var(--sans); color: var(--ink); }
.cl-text-inner { position: relative; display: inline; }
.cl-row.is-caught .cl-text-inner {
  color: var(--ink2);
  background-image: linear-gradient(var(--primary), var(--primary));
  background-repeat: no-repeat; background-position: 0 54%; background-size: 100% 2px;
  animation: cl-strike 420ms var(--ease-fold) both;
}
@keyframes cl-strike { from { background-size: 0% 2px; } to { background-size: 100% 2px; } }
.cl-mark {
  margin: 0 16px 0 6px; padding: 2px 9px; border-radius: 999px; white-space: nowrap;
  font: 700 11.5px var(--sans); color: var(--ink2); opacity: 0; transform: translateX(-4px);
  transition: opacity var(--dur-fast) var(--ease-out), transform var(--dur-fast) var(--ease-out), background var(--dur-fast) var(--ease-out);
}
.cl-line-btn:hover .cl-mark, .cl-line-btn:focus-visible .cl-mark { opacity: .78; transform: translateX(0); background: var(--lab-surface-2); }
.cl-row.is-checked-ok .cl-mark { opacity: 1; transform: translateX(0); background: var(--accent-soft); color: var(--accent); }
.cl-row.is-caught .cl-mark { opacity: 1; transform: translateX(0); background: var(--primary-bg); color: var(--primary-ink); border: 1px solid color-mix(in srgb, var(--primary) 50%, transparent); }

.cl-diff-bar {
  margin: 0 18px 12px 62px; padding: 10px 14px; border-radius: 11px;
  background: var(--accent-soft); border: 1px solid color-mix(in srgb, var(--accent) 42%, transparent);
}
.cl-diff-code { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; font: 700 14px/1.7 ui-monospace, monospace; color: var(--ink); }
.cl-paper.is-math .cl-diff-code { font: 700 14.5px/1.8 var(--sans); }
.cl-diff-code code { border: 0; background: transparent; padding: 0; font: inherit; color: inherit; }
.cl-diff-k { flex: 0 0 auto; font: 800 11px var(--sans); padding: 1px 7px; border-radius: 999px; background: var(--accent); color: var(--on-accent); }
.xa-night .cl-diff-k { background: var(--night-pill-bg, var(--accent-deep)); }
.cl-diff-note { margin: 5px 0 0; font-size: 13px; line-height: 1.75; color: var(--ink2); }

.cl-diag, .cl-ok-box { margin: 0 18px 14px 62px; padding: 13px 16px; border-radius: 13px; background: var(--lab-surface-2); border: 1.5px solid var(--lab-border-soft); }
.cl-ok-box { font-size: 14px; line-height: 1.8; color: var(--ink); border-color: color-mix(in srgb, var(--accent) 40%, transparent); background: var(--accent-soft); }
.cl-diag-q { font-size: 14.5px; line-height: 1.75; color: var(--ink); margin-bottom: 10px; }
.cl-diag-q strong { color: var(--primary-ink); }
.cl-diag-opts { display: flex; flex-direction: column; gap: 7px; }
.cl-diag-fb { margin-top: 9px; font-size: 14px; line-height: 1.75; color: var(--ink); min-height: 6px; }
.ed-opt {
  display: flex; align-items: flex-start; gap: 10px; text-align: left;
  padding: 10px 13px; border-radius: 11px; border: 1.5px solid var(--lab-border-soft);
  background: var(--lab-surface); color: var(--ink); font: 600 14px/1.65 var(--sans); cursor: pointer;
}
.ed-opt:hover { border-color: var(--line); background: var(--lab-surface-2); }
.ed-opt-k {
  flex: 0 0 auto; width: 22px; height: 22px; border-radius: 50%;
  display: grid; place-items: center; font: 800 12px ui-monospace, monospace;
  background: var(--lab-surface-2); border: 1.5px solid var(--line); color: var(--ink);
}
.ed-opt.is-right { border-color: var(--accent); background: var(--accent-soft); }
.ed-opt.is-wrong { border-color: var(--primary); background: var(--primary-bg); }

.cl-clean-wrap { padding: 18px 22px 22px; }
.cl-clean-k { font: 800 13px var(--sans); color: var(--accent); margin-bottom: 10px; }
.cl-gold-pre {
  margin: 0; padding: 16px 18px; border-radius: 13px; background: var(--lab-surface-2);
  border: 1.5px solid var(--lab-border-soft); overflow-x: auto;
  font: 600 14px/1.85 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--ink);
}
.cl-gold-pre.is-math-pre { font: 600 15px/1.95 var(--sans); white-space: pre-wrap; }

/* 篇尾带走 3 句话 */
.ml-summary {
  margin-top: 32px; padding: 18px 22px; border-radius: 16px;
  background: var(--lab-surface); border: 1.5px solid var(--line);
}
.ml-summary ul { margin: 8px 0 0; padding-left: 20px; }
.ml-summary li { margin: 7px 0; font-size: 15px; line-height: 1.9; color: var(--ink); }

@media (max-width: 860px) {
  .rl-wrap { padding: 14px 16px 72px; }
  .ed-cmp-grid, .ax-grid { grid-template-columns: minmax(0, 1fr); }
  .pf-row { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .pf-tag { justify-self: start; }
  .cl-line-btn { grid-template-columns: 36px minmax(0, 1fr); }
  .cl-lno { padding: 13px 8px 13px 6px; }
  .cl-text { padding: 12px; }
  .cl-mark { grid-column: 2; justify-self: start; margin: 0 0 10px 12px; }
  .cl-diff-bar, .cl-diag, .cl-ok-box { margin: 0 12px 12px; }
  .ml-sec-tools { opacity: .85; }
}

/* A4 打印态自动展平：无交互按钮、行内夹注与红笔对照自动完整输出 */
@media print {
  .site-topbar, .ml-bar, .ml-sec-tools, .cl-hd-bar, .gl-close, .nv-btns { display: none !important; }
  .rl-wrap { max-width: none; padding: 0; }
  .smooth-fold.gl-fold, .smooth-fold.cl-inline-fix, [data-deep-fold] .smooth-fold {
    grid-template-rows: 1fr !important; opacity: 1 !important;
  }
  .cl-paper, .ed-widget { box-shadow: none !important; break-inside: avoid; }
}
`;

const LAB_JS = `
(function(){
  var curLesson = "cs-main";
  var stack = document.querySelector("[data-stage-stack]");
  var barEl = document.querySelector(".ml-bar");
  var activePaneEl = null;
  var swapTimer = 0;

  function replaySwap(el){
    if(!el) return;
    el.classList.remove("lab-swap-in");
    void el.offsetWidth;
    el.classList.add("lab-swap-in");
  }
  function shakeEl(el){
    if(!el) return;
    el.classList.remove("is-shaking");
    void el.offsetWidth;
    el.classList.add("is-shaking");
  }
  function syncSlidersInside(root, instant){
    if(!root || !window.__labInitSliders) return;
    window.__labInitSliders(root);
    requestAnimationFrame(function(){
      root.querySelectorAll("[data-slide-group]").forEach(function(g){
        if(g.__syncSlider) g.__syncSlider(!!instant);
      });
    });
  }

  /* ── 跨内核 .smooth-fold 折叠代理 ── */
  document.addEventListener("click", function(e){
    var btn = e.target.closest && e.target.closest("[data-fold-btn]");
    if(!btn) return;
    var wrap = btn.closest("[data-fold]");
    if(!wrap) return;
    var body = wrap.querySelector(":scope > [data-fold-body]");
    var next = !wrap.classList.contains("is-open");
    wrap.classList.toggle("is-open", next);
    if(body) body.classList.toggle("is-open", next);
    btn.setAttribute("aria-expanded", next ? "true" : "false");
  });

  /* ── 行内克制原词夹注开关 ── */
  function setGloss(root, key, open, ping){
    var box = root.querySelector('[data-gl-box="'+key+'"]');
    var anc = root.querySelector('[data-gl-key="'+key+'"]');
    if(box) box.classList.toggle("is-open", open);
    if(anc){
      anc.classList.toggle("is-open", open);
      anc.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if(open && ping && box){
      var card = box.querySelector(".gl-card");
      if(card){
        card.classList.add("is-ping");
        setTimeout(function(){ card.classList.remove("is-ping"); }, 480);
      }
    }
  }
  document.addEventListener("click", function(e){
    var anc = e.target.closest && e.target.closest("[data-gl-key]");
    if(anc){
      var pane = anc.closest(".rl-lesson-pane") || document;
      var key = anc.getAttribute("data-gl-key");
      setGloss(pane, key, !anc.classList.contains("is-open"), true);
      return;
    }
    var cls = e.target.closest && e.target.closest("[data-gl-close]");
    if(cls){
      var pane2 = cls.closest(".rl-lesson-pane") || document;
      setGloss(pane2, cls.getAttribute("data-gl-close"), false, false);
    }
  });

  /* ── 角落轻开关：展开全部深挖 / 恢复默认顺读 ── */
  var depthBtn = document.querySelector("[data-toggle-all-deep]");
  var allDeepOpen = false;
  function applyAllDeepToActive(){
    if(!activePaneEl) return;
    activePaneEl.querySelectorAll("[data-gl-key]").forEach(function(a){
      setGloss(activePaneEl, a.getAttribute("data-gl-key"), allDeepOpen, false);
    });
    activePaneEl.querySelectorAll("[data-deep-fold]").forEach(function(f){
      f.classList.toggle("is-open", allDeepOpen);
      var b = f.querySelector(":scope > [data-fold-body]");
      var btn = f.querySelector(":scope > [data-fold-btn]");
      if(b) b.classList.toggle("is-open", allDeepOpen);
      if(btn) btn.setAttribute("aria-expanded", allDeepOpen ? "true" : "false");
    });
  }
  if(depthBtn){
    depthBtn.addEventListener("click", function(){
      allDeepOpen = !allDeepOpen;
      depthBtn.classList.toggle("is-on", allDeepOpen);
      depthBtn.textContent = allDeepOpen ? "收起全部深挖" : "展开全部深挖";
      applyAllDeepToActive();
    });
  }

  /* ── 零重影、零克隆残影的「瀑布落纸编排」全局切换引擎 ── */
  function tagCascade(pane){
    if(!pane) return;
    pane.querySelectorAll(".rl-cas-item").forEach(function(n){
      n.classList.remove("rl-cas-item");
      n.style.removeProperty("--ci");
    });
    var art = pane.querySelector(".ml-article");
    if(!art) return;
    [].slice.call(art.children).forEach(function(ch, i){
      ch.classList.add("rl-cas-item");
      ch.style.setProperty("--ci", String(Math.min(i, 5)));
    });
  }

  function cleanupTransition(){
    if(swapTimer){ clearTimeout(swapTimer); swapTimer = 0; }
    if(stack){
      stack.classList.remove("is-swapping");
      stack.style.height = "";
      stack.style.minHeight = "";
      stack.querySelectorAll(":scope > .rl-lesson-pane").forEach(function(p){
        if(p !== activePaneEl) p.classList.remove("is-on");
        p.classList.remove("is-leaving","is-entering");
        p.querySelectorAll(".rl-cas-item").forEach(function(n){
          n.classList.remove("rl-cas-item");
          n.style.removeProperty("--ci");
        });
      });
    }
  }

  function syncLesson(instant){
    /* 1. 先清理再 strictly 在真容器 stack 内查找，彻底杜绝残影误匹配导致的空内容 */
    if(!stack) return;
    var nextPane = stack.querySelector(':scope > .rl-lesson-pane[data-lesson="'+curLesson+'"]');

    document.querySelectorAll("[data-pick-lesson] button").forEach(function(b){
      var on = b.getAttribute("data-l") === curLesson;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    var lg = document.querySelector("[data-pick-lesson]");
    if(lg && lg.__syncSlider) lg.__syncSlider(!!instant);
    if(window.__labSyncScrollFades) window.__labSyncScrollFades(document);

    if(!nextPane) return;
    var motionOff = (window.__labMotionMode && window.__labMotionMode()==="off") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches);

    if(instant || motionOff || !activePaneEl || activePaneEl === nextPane){
      activePaneEl = nextPane;
      cleanupTransition();
      nextPane.classList.add("is-on");
      syncSlidersInside(nextPane, true);
      return;
    }

    cleanupTransition();
    var prevPane = activePaneEl;
    var oldH = stack.getBoundingClientRect().height;

    stack.classList.add("is-swapping");
    stack.style.height = oldH + "px";

    prevPane.classList.add("is-leaving");
    nextPane.classList.add("is-on");
    activePaneEl = nextPane;
    syncSlidersInside(nextPane, true);

    tagCascade(nextPane);
    void nextPane.offsetWidth;
    nextPane.classList.add("is-entering");

    var newH = nextPane.offsetHeight;
    var barTop = barEl ? Math.max(0, (window.scrollY || window.pageYOffset || 0) + barEl.getBoundingClientRect().top - 72) : 0;
    var curY = window.scrollY || window.pageYOffset || 0;
    var docDelta = oldH - newH;
    var maxNewY = Math.max(0, document.documentElement.scrollHeight - docDelta - window.innerHeight);
    var needScrollUp = !!(window.__labScrollTo && (curY > barTop + 40 || curY > maxNewY));

    if(needScrollUp){
      stack.style.height = "";
      stack.style.minHeight = Math.max(oldH, newH) + "px";
      window.__labScrollTo(Math.max(0, Math.min(barTop, maxNewY)), { duration: 420 });
    } else {
      requestAnimationFrame(function(){
        stack.style.height = newH + "px";
      });
    }

    /* 135ms 退场 + 最多 5*40ms 错峰 + 390ms 落纸 ≈ 740ms 完整收尾 */
    swapTimer = setTimeout(cleanupTransition, 760);
  }

  document.querySelectorAll("[data-pick-lesson] button").forEach(function(b){
    b.addEventListener("click", function(){
      curLesson = b.getAttribute("data-l");
      allDeepOpen = false;
      if(depthBtn){ depthBtn.classList.remove("is-on"); depthBtn.textContent = "展开全部深挖"; }
      syncLesson(false);
    });
  });

  /* ── 大节轻工具条（复制给 AI / 标疑难） ── */
  document.addEventListener("click", function(e){
    var cp = e.target.closest && e.target.closest("[data-sec-copy]");
    if(cp){
      var title = cp.getAttribute("data-sec-copy") || "";
      var sec = cp.closest(".ml-sec");
      var txt = title + "\\n" + (sec ? sec.innerText.replace(/\\s+/g, " ").slice(0, 420) : "");
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(txt).catch(function(){});
      }
      if(window.__labToast) window.__labToast("已复制本节上下文，可直接贴给 AI 追问");
      return;
    }
    var st = e.target.closest && e.target.closest("[data-sec-star]");
    if(st){
      var on = !st.classList.contains("is-starred");
      st.classList.toggle("is-starred", on);
      st.setAttribute("aria-pressed", on ? "true" : "false");
      st.textContent = on ? "★ 已标疑难" : "☆ 标疑难";
      var bar = st.closest(".ml-sec-tools");
      if(bar) bar.classList.toggle("has-star", on);
      if(on && window.__labBurst) window.__labBurst(st, 5);
    }
  });

  /* ── CS 201 三视角代码工作台 ── */
  document.querySelectorAll("[data-dissector]").forEach(function(box){
    var dataEl = box.querySelector("[data-ed-tokens]");
    var panel = box.querySelector("[data-ed-panel]");
    if(dataEl && panel){
      var tokens = [];
      try { tokens = JSON.parse(dataEl.textContent || "[]"); } catch(e){}
      var map = {};
      tokens.forEach(function(t){ map[t.id] = t; });
      function showTok(id, animate){
        var t = map[id];
        if(!t) return;
        box.querySelectorAll("[data-ed-tok]").forEach(function(b){
          b.classList.toggle("is-on", b.getAttribute("data-ed-tok")===id);
        });
        panel.innerHTML =
          '<div class="ed-tp-top"><span class="ed-tp-code">'+t.code.replace(/</g,"&lt;")+'</span><span class="ed-tp-role">'+t.role+'</span></div>'+
          '<p class="ed-tp-short">'+t.short+'</p>'+
          '<div class="ed-tp-row"><b>为什么 Java 要这样写：</b>'+t.why+'</div>'+
          (t.python ? '<div class="ed-tp-row"><b>对比 Python：</b>'+t.python+'</div>' : '')+
          (t.depth ? '<div class="ed-tp-row"><b>学习进度锚点：</b>'+t.depth+'</div>' : '');
        if(animate) replaySwap(panel);
      }
      box.querySelectorAll("[data-ed-tok]").forEach(function(b){
        b.addEventListener("click", function(){ showTok(b.getAttribute("data-ed-tok"), true); });
      });
      showTok("t-static", false);
    }

    var seg = box.querySelector("[data-wb-seg]");
    if(seg){
      seg.addEventListener("click", function(e){
        var b = e.target.closest("button[data-view]");
        if(!b) return;
        var v = b.getAttribute("data-view");
        seg.querySelectorAll("button").forEach(function(x){
          var on = x===b;
          x.classList.toggle("is-on", on);
          x.setAttribute("aria-selected", on?"true":"false");
        });
        if(window.__labSyncSlider) window.__labSyncSlider(seg);
        box.querySelectorAll("[data-view-pane]").forEach(function(p){
          p.classList.toggle("is-on", p.getAttribute("data-view-pane")===v);
        });
      });
    }

    var br = box.querySelector("[data-breaker]");
    if(br){
      var out = br.querySelector("[data-breaker-out]");
      br.querySelectorAll(".soc-del-btn").forEach(function(btn){
        btn.addEventListener("click", function(){
          br.querySelectorAll(".soc-del-btn").forEach(function(x){ x.classList.remove("is-struck"); });
          btn.classList.add("is-struck");
          out.innerHTML =
            '<div><strong>触发阶段：</strong>'+btn.getAttribute("data-b-stage")+'</div>'+
            '<div class="soc-err-line">'+btn.getAttribute("data-b-err")+'</div>'+
            '<div>'+btn.getAttribute("data-b-exp")+'</div>';
          replaySwap(out);
        });
      });
    }
  });

  /* ── MATH 206 偷懒试演 ── */
  document.querySelectorAll("[data-naive-lab]").forEach(function(lab){
    var dataEl = lab.querySelector("[data-nv-data]");
    var fold = lab.querySelector("[data-nv-fold]");
    var out = lab.querySelector("[data-nv-out]");
    if(!dataEl || !out) return;
    var trials = [];
    try { trials = JSON.parse(dataEl.textContent || "[]"); } catch(e){}
    lab.querySelectorAll("[data-nv]").forEach(function(btn){
      btn.addEventListener("click", function(){
        var tr = trials[Number(btn.getAttribute("data-nv"))];
        if(!tr) return;
        lab.querySelectorAll("[data-nv]").forEach(function(x){ x.classList.toggle("is-on", x===btn); });
        out.innerHTML = '<div class="nv-crash">'+tr.crash+'</div><div class="nv-lesson"><strong>设计启示：</strong>'+tr.lesson+'</div>';
        if(fold) fold.classList.add("is-open");
        replaySwap(out);
      });
    });
  });

  /* ── MATH 206 英文证明依据 ── */
  document.querySelectorAll("[data-proof-lab]").forEach(function(lab){
    var dataEl = lab.querySelector("[data-pf-data]");
    var note = lab.querySelector("[data-pf-note]");
    if(!dataEl || !note) return;
    var info = {};
    try { info = JSON.parse(dataEl.textContent || "{}"); } catch(e){}
    function showPf(k, animate){
      lab.querySelectorAll("[data-pf]").forEach(function(b){ b.classList.toggle("is-on", b.getAttribute("data-pf")===k); });
      note.innerHTML = info[k] || "";
      if(animate) replaySwap(note);
    }
    lab.querySelectorAll("[data-pf]").forEach(function(b){
      b.addEventListener("click", function(){ showPf(b.getAttribute("data-pf"), true); });
    });
    showPf("disjoint", false);
  });

  /* ── 助教红笔诊疗室 ── */
  document.querySelectorAll("[data-clinic-root]").forEach(function(root){
    var total = Number(root.getAttribute("data-total-bugs") || 3);
    var scoreEl = root.querySelector("[data-cl-score]");
    var rows = [].slice.call(root.querySelectorAll("[data-cl-row]"));
    var viewSeg = root.querySelector("[data-cl-view-seg]");

    function setView(v){
      if(viewSeg){
        viewSeg.querySelectorAll("button[data-cl-view]").forEach(function(b){
          var on = b.getAttribute("data-cl-view") === v;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        if(window.__labSyncSlider) window.__labSyncSlider(viewSeg);
      }
      root.querySelectorAll("[data-cl-pane]").forEach(function(p){
        p.classList.toggle("is-on", p.getAttribute("data-cl-pane") === v);
      });
    }
    if(viewSeg){
      viewSeg.addEventListener("click", function(e){
        var b = e.target.closest("button[data-cl-view]");
        if(!b) return;
        setView(b.getAttribute("data-cl-view"));
      });
    }
    function updateScore(bump){
      var caught = rows.filter(function(r){ return r.classList.contains("is-caught"); }).length;
      if(scoreEl){
        scoreEl.textContent = caught >= total ? "✓ 全部揪出 " + caught + " / " + total + " 处" : "已揪出 " + caught + " / " + total + " 处";
        scoreEl.classList.toggle("is-done", caught >= total);
        if(bump){
          scoreEl.classList.add("is-bump");
          setTimeout(function(){ scoreEl.classList.remove("is-bump"); }, 260);
        }
      }
    }
    rows.forEach(function(row){
      var trig = row.querySelector("[data-cl-trigger]");
      var drawer = row.querySelector("[data-cl-drawer]");
      var inlineFix = row.querySelector("[data-cl-inline-fix]");
      var mark = row.querySelector("[data-cl-mark]");
      var hasBug = row.getAttribute("data-has-bug") === "1";

      if(trig && drawer){
        trig.addEventListener("click", function(){
          var next = !drawer.classList.contains("is-open");
          drawer.classList.toggle("is-open", next);
          trig.setAttribute("aria-expanded", next ? "true" : "false");
          if(!hasBug && next){
            row.classList.add("is-checked-ok");
            if(mark) mark.textContent = "✓ 无误";
          }
        });
      }
      if(hasBug){
        var fb = row.querySelector("[data-cl-fb]");
        row.querySelectorAll(".cl-opt").forEach(function(opt){
          opt.addEventListener("click", function(){
            row.querySelectorAll(".cl-opt").forEach(function(x){ x.classList.remove("is-right","is-wrong"); });
            var ok = opt.getAttribute("data-ok") === "1";
            opt.classList.add(ok ? "is-right" : "is-wrong");
            if(fb){
              fb.innerHTML = (ok ? "<strong>✓ 诊断精准：</strong>" : "<strong>再细看一下：</strong>") + opt.getAttribute("data-why");
              replaySwap(fb);
            }
            if(ok){
              if(!row.classList.contains("is-caught")){
                row.classList.add("is-caught");
                if(mark) mark.textContent = "红笔订正";
                if(window.__labBurst) window.__labBurst(opt, 7);
                updateScore(true);
              }
              if(inlineFix) inlineFix.classList.add("is-open");
            } else {
              shakeEl(opt);
            }
          });
        });
      }
    });

    var revBtn = root.querySelector("[data-cl-reveal-all]");
    if(revBtn){
      revBtn.addEventListener("click", function(){
        setView("diff");
        rows.forEach(function(row){
          if(row.getAttribute("data-has-bug") === "1"){
            row.classList.add("is-caught");
            var mark = row.querySelector("[data-cl-mark]");
            var inlineFix = row.querySelector("[data-cl-inline-fix]");
            var drawer = row.querySelector("[data-cl-drawer]");
            var trig = row.querySelector("[data-cl-trigger]");
            if(mark) mark.textContent = "红笔订正";
            if(inlineFix) inlineFix.classList.add("is-open");
            if(drawer) drawer.classList.remove("is-open");
            if(trig) trig.setAttribute("aria-expanded", "false");
            var rightOpt = row.querySelector('.cl-opt[data-ok="1"]');
            if(rightOpt) rightOpt.classList.add("is-right");
          }
        });
        updateScore(true);
      });
    }

    var resetBtn = root.querySelector("[data-cl-reset]");
    if(resetBtn){
      resetBtn.addEventListener("click", function(){
        setView("diff");
        rows.forEach(function(row){
          row.classList.remove("is-caught","is-checked-ok");
          var drawer = row.querySelector("[data-cl-drawer]");
          var inlineFix = row.querySelector("[data-cl-inline-fix]");
          var trig = row.querySelector("[data-cl-trigger]");
          var mark = row.querySelector("[data-cl-mark]");
          var fb = row.querySelector("[data-cl-fb]");
          if(drawer) drawer.classList.remove("is-open");
          if(inlineFix) inlineFix.classList.remove("is-open");
          if(trig) trig.setAttribute("aria-expanded", "false");
          if(mark) mark.textContent = "批改";
          if(fb) fb.innerHTML = "";
          row.querySelectorAll(".cl-opt").forEach(function(x){ x.classList.remove("is-right","is-wrong"); });
        });
        updateScore(false);
        if(window.__labToast) window.__labToast("已重置为未批改状态");
      });
    }
  });

  syncSlidersInside(barEl, true);
  syncLesson(true);
})();
`;

const lessonsHtml = MASTER_LESSONS.map(
  (l) => `<div class="rl-lesson-pane" data-lesson="${esc(l.id)}">${renderMasterLesson(l)}</div>`
).join("\n");

const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>新一代学案融合态样板 · Learn</title>
<style>${KATEX_CSS}</style>
<style>${BASE_CSS}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${LAB_CSS}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: "新一代学案融合样板" })}
<main class="rl-wrap">
  <nav class="ml-bar" aria-label="切换融合态样板学案">
    <div class="rl-seg-frame">
      <div class="rl-seg-scroll" data-drag-scroll data-scroll-fade>
        <div class="rl-seg" data-pick-lesson data-slide-group data-slide-clip role="tablist" aria-label="选择样板学案">
          <button type="button" class="is-on" data-l="cs-main" data-press role="tab" aria-selected="true">CS 201 · §1.1 拆透 main()</button>
          <button type="button" data-l="m206-axioms" data-press role="tab" aria-selected="false">MATH 206 · §1.1 样本空间与三条公理</button>
        </div>
      </div>
    </div>
    <div class="ml-bar-right">
      <button type="button" class="ml-depth-btn" data-toggle-all-deep data-press>展开全部深挖</button>
    </div>
  </nav>

  <div class="rl-stage-stack" data-stage-stack>
    ${lessonsHtml}
  </div>
</main>
${siteSearchMount(REL)}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${LAB_JS}</script>
</body></html>`;

fs.writeFileSync(path.join(HERE, "index.html"), html);
console.log("✔ 新一代学案融合态样板已生成：design/reading-lab/index.html");
