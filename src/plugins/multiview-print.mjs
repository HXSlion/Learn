/* ============================================================
   Learn Plugin · 多视图切换（精读长卷 / 1:1 物理拖拽闪卡 / A4 打印单页）（L2）
   - 自动从本节现有 blocks（tip / formula / pitlist / pit / recap / drill）抽取闪卡与 A4 复习单
   - 0 改旧 content.json，22 节全量即时生效
   ============================================================ */

import { isCoreVocab } from "../core/vocab-utils.mjs";

export const MULTIVIEW_CSS = `
.mv-seg{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .mv-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.mv-seg button{
  border:0;border-radius:8px;background:transparent;
  color:var(--ink2);font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;
  transition:color var(--dur-fast);white-space:nowrap;
}
.mv-seg button.is-on{color:var(--on-accent)}

body.mv-alt :is(.redsheet-ctrl,.mob-stage-bar,.rail .box:has(#stage-list-desk)){display:none!important}
.mv-pane{display:none}
.mv-pane.is-on{display:block;animation:lab-pop-in 260ms var(--ease-out) both}

/* 视图 B：1:1 物理手势拖拽闪卡叠页 */
.deck-stage{max-width:640px;margin:8px auto 0}
.deck-tip{
  text-align:center;font:700 13px var(--sans);color:var(--ink2);margin-bottom:14px;
}
.fc-stack{
  position:relative;min-height:290px;margin-bottom:32px;touch-action:pan-y;
}
.fc-card{
  position:absolute;inset:0;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:20px;
  padding:22px 24px;display:flex;flex-direction:column;justify-content:space-between;
  transition:transform var(--dur-spring) var(--ease-spring),opacity 220ms var(--ease-out),box-shadow var(--dur-fast);
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
  will-change:transform;
}
.fc-card[data-d="0"]{position:relative;min-height:290px;transform:translate3d(0,0,0) scale(1);z-index:5;box-shadow:var(--shadow);cursor:grab}
.fc-card[data-d="0"].is-dragging{cursor:grabbing;transition:none!important;box-shadow:7px 9px 0 var(--line)}
.fc-card[data-d="1"]{transform:translate3d(0,11px,0) scale(.975);z-index:4;box-shadow:none;pointer-events:none}
.fc-card[data-d="2"]{transform:translate3d(0,22px,0) scale(.95);z-index:3;box-shadow:none;pointer-events:none}
.fc-card[data-d="3"]{transform:translate3d(0,31px,0) scale(.925);z-index:2;opacity:.75;box-shadow:none;pointer-events:none}
.fc-card[data-d="hide"]{opacity:0;pointer-events:none;transform:translate3d(0,34px,0) scale(.9)}

.fc-stamp{
  position:absolute;top:16px;padding:4px 11px;border:2.5px solid currentColor;
  border-radius:9px;font:800 13.5px/1 var(--sans);letter-spacing:.1em;
  opacity:0;pointer-events:none;
}
.fc-stamp.is-ok{right:18px;color:var(--accent);transform:rotate(8deg)}
.fc-stamp.is-again{left:18px;color:var(--xa-mark);transform:rotate(-8deg)}

.fc-q{font:800 18.5px/1.6 var(--round);margin:8px 0 10px;color:var(--ink)}
.fc-ans-fold{margin:0}
.fc-ans-fold.is-open{margin:6px 0 8px}
.fc-ans{
  padding:12px 15px;border-radius:12px;background:var(--lab-surface-2);
  border:2px dashed var(--line-hair);font-size:14.5px;line-height:1.85;color:var(--ink);
  overflow-x:auto;
}
.fc-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px}
.fc-meta{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:11px 15px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface);font:800 13px var(--sans);
}

/* 视图 C：A4 省墨显式双栏打印单页（零 column-count，100% 防 iPadOS AirPrint 塌缩单栏） */
.a4-sheet{
  max-width:820px;margin:0 auto;background:#FFFFFF;color:#111111;
  border:2px solid #111111;padding:28px 30px;
  box-shadow:5px 5px 0 var(--line);
}
.a4-hd{
  display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;
  padding-bottom:10px;margin-bottom:16px;border-bottom:2px solid #111111;
}
.a4-hd h2{margin:0;font:800 20px/1.25 var(--round);color:#111111}
.a4-hd span{font:700 12px var(--sans);color:#444444}
.a4-cols{
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);
  gap:22px;align-items:start;
}
.a4-col{min-width:0}
.a4-col-r{padding-left:20px;border-left:1px dashed #B5B5B5}
.a4-block{break-inside:avoid;page-break-inside:avoid;margin-bottom:13px;padding:10px 12px;border:1.5px solid #222222;border-radius:8px;background:#fff}
.a4-col .a4-block:last-child{margin-bottom:0}
.a4-block b{display:block;font:800 13px/1.45 var(--sans);margin-bottom:4px;color:#111111}
.a4-block p,.a4-block li{margin:0;font-size:12.5px;line-height:1.7;color:#222222}
.a4-block ul{margin:4px 0 0;padding-left:16px}
.a4-block .a4-fx{margin:6px 0;text-align:center;overflow-x:auto}
.a4-sheet .katex{color:#111111!important}

/* 离屏 820px × 2x (=1640px) 标准双栏高清图导出锁定样式 */
.a4-export-stage{
  position:fixed;left:-10000px;top:0;width:820px;z-index:-1;
  pointer-events:none;background:#FFFFFF;
}
.a4-sheet.is-exporting{
  width:820px!important;max-width:820px!important;margin:0!important;
  padding:28px 30px!important;border:0!important;box-shadow:none!important;
  background:#FFFFFF!important;color:#111111!important;
}
.a4-sheet.is-exporting .a4-cols{
  display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;
  gap:22px!important;align-items:start!important;
}
.a4-sheet.is-exporting .a4-col-r{
  padding-left:20px!important;border-left:1px dashed #B5B5B5!important;
}
.a4-sheet.is-exporting .a4-fx,
.a4-sheet.is-exporting .katex-display{overflow:visible!important}

/* iPad / 手机高清图预览与系统分享弹窗 */
dialog.a4-img-dlg{
  width:min(720px,94vw);max-height:90vh;padding:0;margin:auto;
  border:2px solid var(--line);border-radius:18px;
  background:var(--lab-surface);color:var(--ink);box-shadow:6px 6px 0 var(--line);
  overflow:hidden;
}
dialog.a4-img-dlg::backdrop{background:rgba(18,16,26,.54)}
.a4-img-hd{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:12px 16px;border-bottom:2px solid var(--line);background:var(--lab-surface-2);
}
.a4-img-hd b{font:800 15px var(--round);color:var(--ink)}
.a4-img-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.a4-img-body{
  padding:14px 16px 18px;max-height:calc(90vh - 64px);overflow:auto;
  overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
  text-align:center;background:var(--bg);
}
.a4-img-tip{margin:0 0 10px;font:700 12.5px/1.5 var(--sans);color:var(--ink2)}
.a4-img-body img{
  display:block;width:100%;height:auto;border:1.5px solid var(--line);
  border-radius:10px;background:#fff;box-shadow:3px 3px 0 var(--line);
  -webkit-touch-callout:default!important;-webkit-user-select:auto!important;
}

@page{
  size:A4 portrait;
  margin:8mm;
}
@media print{
  html,body,body.has-topbar{
    padding:0!important;margin:0!important;
    height:auto!important;min-height:0!important;
    background:#fff!important;color:#111!important;
    -webkit-print-color-adjust:exact;print-color-adjust:exact;
  }
  /* 固定抽屉即使移到屏幕外也会在后续纸页重复绘制。两种打印入口都从排版中排除它。 */
  #course-side-drawer,body.has-side-drawer .side,.side-edge-zone,.side-drawer-bd,#btn-side-handle,#btn-side-close{
    display:none!important;visibility:hidden!important;
  }
  .site-bar,.scroll-ribbon-wrap,.side,.rail,.mob-stage-bar,.lesson-dock,#lesson-hub,.lesson-hub-dock,#cloze-mini-bar,.crumb,.meta,h1,.en,.dek,#mv-scroll,#mv-deck,.ai-fab,.ask-drawer,.ask-backdrop,.lab-toast,.lab-tip,.a4-export-stage,dialog.a4-img-dlg{display:none!important}
  .app{display:block!important;padding:0!important;margin:0!important;max-width:none!important;min-height:0!important}
  .app > main{max-width:none!important;padding:0!important;margin:0!important;min-height:0!important}
  #mv-print{display:block!important;animation:none!important;margin:0!important;padding:0!important}
  .a4-sheet{
    border:0!important;box-shadow:none!important;padding:0!important;
    margin:0!important;max-width:none!important;width:100%!important;
    background:#fff!important;color:#111!important;
    break-after:avoid!important;page-break-after:avoid!important;
  }
  .a4-hd{padding-bottom:6px;margin-bottom:9px}
  .a4-hd h2{font-size:16px}
  /* 显式 table-cell 双列布局：iPadOS / macOS Safari AirPrint 100% 永不塌缩成单栏 */
  .a4-cols{
    display:table!important;table-layout:fixed!important;
    width:100%!important;border-collapse:separate!important;border-spacing:0!important;
  }
  .a4-col{
    display:table-cell!important;width:50%!important;vertical-align:top!important;
  }
  .a4-col-l{padding-right:10px!important}
  .a4-col-r{padding-left:10px!important;border-left:1px dashed #B5B5B5!important}
  .a4-block{
    break-inside:avoid!important;page-break-inside:avoid!important;
    margin-bottom:7px;padding:6px 8px;overflow:visible!important;
  }
  .a4-col .a4-block:last-child{margin-bottom:0!important}
  .a4-block b{font-size:11.5px;margin-bottom:2px}
  .a4-block p,.a4-block li{font-size:10.8px;line-height:1.48}
  .a4-block .a4-fx,.a4-block .katex-display{
    overflow:visible!important;max-width:100%!important;margin:4px 0!important;
  }
  .a4-block .a4-fx .katex{font-size:.86em!important}
}
@media screen and (max-width:740px){
  .a4-cols{display:block}
  .a4-col-r{padding-left:0;border-left:0;margin-top:13px}
  .a4-sheet{padding:18px 16px}
}
`;

/** 自动从本节 blocks 抽取闪卡（0 改 content.json） */
export function extractFlashcards(content, { K, rich, hrich }) {
  const cards = [];
  for (const b of content.blocks || []) {
    if (b.type === "tip") {
      cards.push({
        tag: "一句话核心",
        title: `用一句话概括「${content.meta.title}」的本质`,
        ans: rich(b.text),
      });
    } else if (b.type === "formula") {
      cards.push({
        tag: "核心公式",
        title: hrich(b.title || b.label || "写出核心公式"),
        ans:
          (b.latex ? `<div style="margin:6px 0;text-align:center">${K(b.latex, true)}</div>` : "") +
          (b.latex2 ? `<div style="margin:6px 0;text-align:center">${K(b.latex2, true)}</div>` : "") +
          (b.text ? `<p style="margin:6px 0 0">${rich(b.text)}</p>` : ""),
      });
    } else if (b.type === "pit") {
      cards.push({
        tag: "避坑检查",
        title: hrich(b.title || "高频易错点"),
        ans: rich(b.text),
      });
    } else if (b.type === "pitlist") {
      (b.items || []).forEach((it, idx) => {
        cards.push({
          tag: `高频坑 ${String(idx + 1).padStart(2, "0")}`,
          title: hrich(it.title),
          ans: rich(it.text),
        });
      });
    } else if (b.type === "glossary") {
      (b.items || []).slice(0, 6).forEach((it) => {
        if (!it || !it.term || !it.def) return;
        cards.push({
          tag: "术语与前提",
          title: hrich(it.prompt || it.term),
          ans: rich(it.def) + (it.warn ? `<p style="margin:6px 0 0;color:var(--xa-mark)">前提/易坑：${rich(it.warn)}</p>` : ""),
        });
      });
    } else if (b.type === "narrative") {
      (b.paragraphs || []).forEach((p) => {
        (p.glosses || []).forEach((g) => {
          if (!g || !g.label || !g.body) return;
          cards.push({
            tag: "关键概念",
            title: hrich(g.prompt || `解释：${g.label}`),
            ans: rich(g.body),
          });
        });
      });
    } else if (b.type === "premiseTest" && Array.isArray(b.axioms)) {
      b.axioms.forEach((ax) => {
        cards.push({
          tag: "公理与前提",
          title: hrich(`${ax.en}（${ax.zh}）的内容是什么？`),
          ans: (ax.math ? `<div style="margin:6px 0;text-align:center">${K(ax.math, true)}</div>` : "") + rich(ax.desc || ""),
        });
      });
    } else if (b.type === "redPen") {
      (b.lines || [])
        .filter((l) => l && l.bug)
        .slice(0, 4)
        .forEach((l, idx) => {
          cards.push({
            tag: `易错批改 ${idx + 1}`,
            title: rich(l.bug.prompt),
            ans: `<p style="margin:0 0 6px"><strong>订正：</strong>${rich(l.bug.fix)}</p><p style="margin:0">${rich(l.bug.note || "")}</p>`,
          });
        });
    } else if (b.type === "labControl") {
      (b.troubleshoot || []).slice(0, 3).forEach((ts, idx) => {
        cards.push({
          tag: `实验排错 ${idx + 1}`,
          title: rich(ts.symptom),
          ans: `<p style="margin:0 0 6px"><strong>原因：</strong>${rich(ts.diagnosis)}</p>` +
            (ts.verify ? `<p style="margin:0"><strong>验证：</strong>${rich(ts.verify)}</p>` : ""),
        });
      });
    } else if (b.type === "bioOutput") {
      (b.vocab || []).filter((v) => isCoreVocab(v) && v.def).slice(0, 4).forEach((v) => {
        cards.push({
          tag: "生物核心术语",
          title: rich(`解释术语：${v.en}${v.zh ? `（${v.zh}）` : ""}`),
          ans: `<p style="margin:0">${rich(v.def)}</p>`,
        });
      });
      (b.chunks || []).slice(0, 4).forEach((c) => {
        cards.push({
          tag: "英文学术词块",
          title: rich(`用英文写出该生物表达：${c.zh}`),
          ans: `<p style="margin:0 0 4px"><strong>${c.en}</strong></p>${c.ex ? `<p style="margin:0 0 2px">${c.ex}</p>` : ""}${c.exZh ? `<p style="margin:0;opacity:.8">${rich(c.exZh)}</p>` : ""}`,
        });
      });
    } else if (b.type === "drill") {
      (b.items || []).slice(0, 4).forEach((it, idx) => {
        cards.push({
          tag: `快问快答 ${idx + 1}`,
          title: rich(it.q),
          ans: rich(it.a),
        });
      });
    }
  }
  return cards.slice(0, 14);
}

// 学案与打印共用步骤字段映射，旧版 t/b 分别为标题和正文。
export function normalizeStep(s) {
  return s.t == null ? s : { b: s.t, text: s.b };
}

/** 自动编译 A4 省墨双栏复习单（0 改 content.json） */
export function renderA4Sheet(course, chapter, section, content, { K, rich, hrich }) {
  const items = [];
  const pushBlock = (html, weight) => items.push({ html, weight });
  const textLen = (s) => String(s || "").replace(/\$\$?[^$]+\$\$?/g, "XXXXXX").length;

  for (const b of content.blocks || []) {
    if (b.type === "tip") {
      pushBlock(`<div class="a4-block"><b>核心一句话</b><p>${rich(b.text)}</p></div>`, 70 + textLen(b.text));
    } else if (b.type === "formula") {
      const fxCnt = (b.latex ? 1 : 0) + (b.latex2 ? 1 : 0);
      pushBlock(
        `<div class="a4-block"><b>${hrich(b.title || b.label || "核心公式")}</b>` +
          (b.latex ? `<div class="a4-fx">${K(b.latex, false)}</div>` : "") +
          (b.latex2 ? `<div class="a4-fx">${K(b.latex2, false)}</div>` : "") +
          (b.warn ? `<p>${rich(b.warn)}</p>` : "") +
          `</div>`,
        65 + fxCnt * 95 + textLen(b.warn)
      );
    } else if (b.type === "steps") {
      const rows = (b.steps || []).map(normalizeStep);
      pushBlock(
        `<div class="a4-block"><b>${hrich(b.title || b.label || "标准步骤")}</b><ul>` +
          rows.map((s) => `<li><b>${rich(s.b)}</b> ${rich(s.text)}</li>`).join("") +
          `</ul></div>`,
        65 + rows.reduce((a, s) => a + 36 + textLen(s.b) + textLen(s.text), 0)
      );
    } else if (b.type === "pitlist") {
      const rows = b.items || [];
      pushBlock(
        `<div class="a4-block"><b>${hrich(b.title || "常见易错点")}</b><ul>` +
          rows.map((it) => `<li><b>${hrich(it.title)}</b>${rich(it.text)}</li>`).join("") +
          `</ul></div>`,
        65 + rows.reduce((a, it) => a + 36 + textLen(it.title) + textLen(it.text), 0)
      );
    } else if (b.type === "pit") {
      pushBlock(`<div class="a4-block"><b>${hrich(b.title || "易错坑")}</b><p>${rich(b.text)}</p></div>`, 65 + textLen(b.text));
    } else if (b.type === "glossary") {
      const rows = b.items || [];
      pushBlock(
        `<div class="a4-block"><b>${hrich(b.title || b.label || "核心术语与前提")}</b><ul>` +
          rows.map((it) => `<li><b>${hrich(it.term)}</b>：${rich(it.def)}</li>`).join("") +
          `</ul></div>`,
        65 + rows.reduce((a, it) => a + 32 + textLen(it.term) + textLen(it.def), 0)
      );
    } else if (b.type === "code" && b.code) {
      const safeCode = String(b.code).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      pushBlock(
        `<div class="a4-block"><b>${hrich(b.title || b.label || "关键代码模板")}</b><pre style="margin:4px 0 0;padding:5px 7px;border:1px solid #bbb;border-radius:5px;font:600 10px/1.45 ui-monospace,monospace;white-space:pre-wrap;word-break:break-word;background:#fafafa;color:#111">${safeCode}</pre></div>`,
        80 + Math.min(240, safeCode.length * 0.6)
      );
    } else if (b.type === "narrative") {
      const glosses = (b.paragraphs || []).flatMap((p) => p.glosses || []);
      if (glosses.length) {
        pushBlock(
          `<div class="a4-block"><b>${hrich(b.title || b.label || "核心概念")}</b><ul>` +
            glosses.map((g) => `<li><b>${hrich(g.label)}</b>：${rich(g.body)}</li>`).join("") +
            `</ul></div>`,
          65 + glosses.reduce((a, g) => a + 36 + textLen(g.label) + textLen(g.body), 0)
        );
      }
    } else if (b.type === "premiseTest") {
      const rows = (b.axioms || []).map((ax) => `<li><b>${hrich(ax.en)}（${hrich(ax.zh)}）</b>：${ax.math ? K(ax.math, false) + " " : ""}${rich(ax.desc || "")}</li>`);
      if (rows.length) {
        pushBlock(
          `<div class="a4-block"><b>${hrich(b.title || b.label || "核心公理与前提")}</b><ul>${rows.join("")}</ul></div>`,
          70 + rows.length * 60
        );
      }
    } else if (b.type === "proofSteps") {
      const rows = b.steps || [];
      if (rows.length) {
        pushBlock(
          `<div class="a4-block"><b>${hrich(b.title || "英文证明示范")}</b><ul>` +
            rows.map((st) => `<li><b>${hrich(st.step)}</b>：${rich(st.text)} <i>[${hrich(st.tag)}]</i></li>`).join("") +
            `</ul></div>`,
          70 + rows.length * 55
        );
      }
    } else if (b.type === "redPen") {
      const bugs = (b.lines || []).filter((l) => l && l.bug);
      if (bugs.length) {
        pushBlock(
          `<div class="a4-block"><b>批改找错对照 ${hrich(b.docTitle || "")}</b><ul>` +
            bugs.map((l) => `<li><b>错：</b>${rich(l.code)} → <b>改：</b>${rich(l.bug.fix)}（${rich(l.bug.note || "")}）</li>`).join("") +
            `</ul></div>`,
          75 + bugs.reduce((a, l) => a + 45 + textLen(l.code) + textLen(l.bug.fix), 0)
        );
      }
    } else if (b.type === "labControl") {
      const grps = b.groups || [];
      if (grps.length) {
        pushBlock(
          `<div class="a4-block"><b>${hrich(b.title || b.label || "实验对照矩阵")}</b><ul>` +
            grps.map((g) => `<li><b>${hrich(g.name)}${g.role ? `（${hrich(g.role)}）` : ""}</b>：${rich(g.reagents)} → ${rich(g.expected)}</li>`).join("") +
            `</ul></div>`,
          75 + grps.reduce((a, g) => a + 42 + textLen(g.reagents) + textLen(g.expected), 0)
        );
      }
    } else if (b.type === "bioOutput") {
      const coreTerms = (b.vocab || []).filter((v) => isCoreVocab(v) && v.def);
      if (coreTerms.length) {
        pushBlock(
          `<div class="a4-block"><b>核心术语精讲</b><ul>` +
            coreTerms.map((v) => `<li><b>${hrich(v.en)}${v.zh ? `（${hrich(v.zh)}）` : ""}</b>：${rich(v.def)}</li>`).join("") +
            `</ul></div>`,
          70 + coreTerms.reduce((a, v) => a + 34 + textLen(v.en) + textLen(v.def), 0)
        );
      }
      const cks = (b.chunks || []).slice(0, 10);
      if (cks.length) {
        pushBlock(
          `<div class="a4-block"><b>高频英文学术词块</b><ul>` +
            cks.map((c) => `<li><b>${hrich(c.en)}</b>：${rich(c.zh)}</li>`).join("") +
            `</ul></div>`,
          70 + cks.length * 32
        );
      }
    } else if (b.type === "recap") {
      const rows = b.items || [];
      pushBlock(
        `<div class="a4-block"><b>${hrich(b.title || "一页速记")}</b><ul>` +
          rows.map((it) => `<li>${rich(it)}</li>`).join("") +
          `</ul></div>`,
        65 + rows.reduce((a, it) => a + 30 + textLen(it), 0)
      );
    }
  }

  /* 顺序平衡分栏：严格保持阅读先后顺序（左栏由上到下 → 右栏由上到下），且左右总高度最均衡 */
  let splitIdx = items.length;
  if (items.length >= 2) {
    const totalW = items.reduce((a, x) => a + x.weight, 0);
    let bestDiff = Infinity;
    let acc = 0;
    for (let i = 1; i < items.length; i++) {
      acc += items[i - 1].weight;
      const diff = Math.abs(acc - (totalW - acc));
      if (diff < bestDiff) {
        bestDiff = diff;
        splitIdx = i;
      }
    }
  }
  const leftHtml = items.slice(0, splitIdx).map((x) => x.html).join("");
  const rightHtml = items.slice(splitIdx).map((x) => x.html).join("");

  return `<div class="a4-sheet">
    <div class="a4-hd">
      <div>
        <h2>${course.title} §${section.id} ${content.meta.title}</h2>
        <span>${chapter.title} ${content.meta.titleEn || ""}</span>
      </div>
      <span>A4 双栏速记单</span>
    </div>
    <div class="a4-cols">
      <div class="a4-col a4-col-l">${leftHtml}</div>
      <div class="a4-col a4-col-r">${rightHtml}</div>
    </div>
  </div>`;
}

export const MULTIVIEW_JS = `
(function(){
  var printBtn=document.getElementById("btn-do-print");
  var exportImgBtn=document.getElementById("btn-do-export-img");
  var viewBtns=[].slice.call(document.querySelectorAll("[data-mv-view]"));
  var viewGeneration=0;
  viewBtns.forEach(function(b){
    function showView(){
      var v=b.dataset.mvView;
      ["scroll","deck","print"].forEach(function(id){
        var p=document.getElementById("mv-"+id);
        if(p) p.classList.toggle("is-on",id===v);
      });
      document.body.classList.toggle("mv-alt",v!=="scroll");
      if(v!=="scroll") window.scrollTo({top:0,behavior:"instant"});
      document.dispatchEvent(new CustomEvent("learn:view",{detail:v}));
      if(printBtn) printBtn.style.display=v==="print"?"inline-flex":"none";
      if(exportImgBtn) exportImgBtn.style.display=v==="print"?"inline-flex":"none";
      var altTitle=document.getElementById("mv-alt-title");
      if(altTitle) altTitle.textContent=v==="deck"?"闪卡练习":v==="print"?"A4 打印排版":"";
      // The alt rail is now visible and mobile actions have returned to it.
      var rail=b.closest("[data-slide-group]");
      if(rail && v!=="scroll" && rail.querySelector('[data-mv-view="scroll"].is-on'))
        window.__labSyncSlider(rail,true);
      viewBtns.forEach(function(x){x.classList.toggle("is-on",x.dataset.mvView===v);});
      if(rail) window.__labSyncSlider(b,false);
    }
    b.addEventListener("click",function(event){
      var id=++viewGeneration;
      // On a human return click let the last slide finish before the rail
      // disappears. Programmatic navigation must reveal content synchronously.
      if(event.isTrusted && b.dataset.mvView==="scroll" && document.body.classList.contains("mv-alt")){
        viewBtns.forEach(function(x){x.classList.toggle("is-on",x===b);});
        window.__labSyncSlider(b,false);
        var thumb=b.parentElement.querySelector(".lab-slider-thumb");
        var slide=thumb && thumb.getAnimations().find(function(a){return a.transitionProperty==="transform";});
        if(slide){
          var finish=function(){if(viewGeneration===id) showView();};
          slide.finished.then(finish,finish);
          return;
        }
      }
      showView();
    });
  });
  if(printBtn) printBtn.addEventListener("click",function(){window.print();});

  /* ── 标准 1640px (820×2x) A4 双栏高清 PNG 离线导出（懒加载本地 html2canvas + iPad 预览分享弹层） ── */
  var h2cPromise=null;
  function loadHtml2Canvas(src){
    if(typeof window.html2canvas==="function") return Promise.resolve(window.html2canvas);
    if(h2cPromise) return h2cPromise;
    h2cPromise=new Promise(function(resolve,reject){
      var s=document.createElement("script");
      s.src=src;
      s.onload=function(){
        if(typeof window.html2canvas==="function") resolve(window.html2canvas);
        else reject(new Error("html2canvas 未初始化"));
      };
      s.onerror=function(){h2cPromise=null;reject(new Error("无法加载本地图片导出脚本"));};
      document.head.appendChild(s);
    });
    return h2cPromise;
  }
  function isAppleTouchDevice(){
    var ua=navigator.userAgent||"";
    return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
  }
  var lastBlobUrl="";
  function openImagePreviewModal(dataUrl, blob, fileName){
    var dlg=document.getElementById("a4-img-dlg");
    if(!dlg){
      dlg=document.createElement("dialog");
      dlg.id="a4-img-dlg";
      dlg.className="a4-img-dlg lab-dlg";
      dlg.innerHTML=
        '<div class="a4-img-hd">'+
          '<b>高清 A4 速记图（1640px 双栏）</b>'+
          '<div class="a4-img-acts">'+
            '<button type="button" class="lab-btn is-accent" id="a4-img-share" style="display:none;padding:5px 11px;font-size:12.5px">存入相册 / 分享 / 存文件</button>'+
            '<a class="lab-btn" id="a4-img-dl" style="padding:5px 11px;font-size:12.5px;text-decoration:none">下载 PNG</a>'+
            '<button type="button" class="ui-close-btn" id="a4-img-close" aria-label="关闭大图预览"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button>'+
          '</div>'+
        '</div>'+
        '<div class="a4-img-body">'+
          '<p class="a4-img-tip">点上方按钮即可存入相册、存到「文件」或发往 GoodNotes；也可直接长按下方图片存储。</p>'+
          '<img id="a4-img-preview" alt="A4 双栏速记高清图">'+
        '</div>';
      document.body.appendChild(dlg);
      dlg.querySelector("#a4-img-close").addEventListener("click",function(){
        if(window.__labCloseDialog) window.__labCloseDialog(dlg); else dlg.close();
      });
      dlg.addEventListener("click",function(e){
        if(e.target===dlg){
          if(window.__labCloseDialog) window.__labCloseDialog(dlg); else dlg.close();
        }
      });
    }
    var img=dlg.querySelector("#a4-img-preview");
    var dl=dlg.querySelector("#a4-img-dl");
    var sh=dlg.querySelector("#a4-img-share");
    img.src=dataUrl;
    if(lastBlobUrl){try{URL.revokeObjectURL(lastBlobUrl);}catch(e){} lastBlobUrl="";}
    if(blob && typeof URL!=="undefined" && URL.createObjectURL){
      lastBlobUrl=URL.createObjectURL(blob);
      dl.href=lastBlobUrl;
    }else{
      dl.href=dataUrl;
    }
    dl.setAttribute("download",fileName);
    var shareFile=(blob && typeof File==="function")?new File([blob],fileName,{type:"image/png"}):null;
    var canNativeShare=!!(shareFile && navigator.share && navigator.canShare && navigator.canShare({files:[shareFile]}));
    sh.style.display=canNativeShare?"inline-flex":"none";
    /* iPadOS Safari 会静默拦截 a[download]，原生分享菜单同时支持存相册/存文件，避免留无响应按钮 */
    dl.style.display=(isAppleTouchDevice() && canNativeShare)?"none":"inline-flex";
    sh.onclick=function(){
      if(!shareFile) return;
      navigator.share({files:[shareFile],title:fileName.replace(/\.png$/i,"")}).catch(function(){});
    };
    var present=function(){
      if(window.__labOpenDialog) window.__labOpenDialog(dlg);
      else if(typeof dlg.showModal==="function") dlg.showModal();
      else dlg.setAttribute("open","");
    };
    if(typeof img.decode==="function") img.decode().then(present).catch(present);
    else present();
  }

  if(exportImgBtn){
    var exporting=false;
    exportImgBtn.addEventListener("click",function(){
      if(exporting) return;
      var sheet=document.querySelector("#mv-print .a4-sheet");
      if(!sheet) return;
      exporting=true;
      var origHtml=exportImgBtn.innerHTML;
      var h2cSrc=exportImgBtn.getAttribute("data-h2c-src")||"../../../../styleguide/vendor/html2canvas.min.js";
      var fileName=(exportImgBtn.getAttribute("data-a4-file")||"Learn-A4速记单.png").replace(/[\\/:*?"<>|]+/g,"-");
      exportImgBtn.textContent="生成高清图中…";
      exportImgBtn.disabled=true;

      var fontsReady=(document.fonts && document.fonts.ready)?document.fonts.ready:Promise.resolve();
      Promise.all([loadHtml2Canvas(h2cSrc),fontsReady]).then(function(res){
        var h2c=res[0];
        var stage=document.createElement("div");
        stage.className="a4-export-stage";
        var clone=sheet.cloneNode(true);
        clone.classList.add("is-exporting");
        stage.appendChild(clone);
        document.body.appendChild(stage);
        return new Promise(function(r){requestAnimationFrame(function(){requestAnimationFrame(r);});}).then(function(){
          return h2c(clone,{
            scale:2,
            backgroundColor:"#FFFFFF",
            useCORS:false,
            allowTaint:false,
            logging:false,
            width:820,
            windowWidth:1200
          }).finally(function(){stage.remove();});
        });
      }).then(function(canvas){
        var dataUrl=canvas.toDataURL("image/png");
        window.__learnLastExportCanvas={width:canvas.width,height:canvas.height,dataUrlLen:dataUrl.length};
        var finish=function(blob){
          if(isAppleTouchDevice()){
            openImagePreviewModal(dataUrl,blob,fileName);
            if(window.__learnToast) window.__learnToast("已生成 1640px 高清图，可存入相册或分享至 GoodNotes");
          }else{
            var dlUrl=(blob && typeof URL!=="undefined" && URL.createObjectURL)?URL.createObjectURL(blob):dataUrl;
            var a=document.createElement("a");
            a.href=dlUrl;
            a.download=fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            if(dlUrl!==dataUrl) setTimeout(function(){try{URL.revokeObjectURL(dlUrl);}catch(e){}},2000);
            if(window.__learnToast) window.__learnToast("已下载高清 A4 速记图（"+canvas.width+"×"+canvas.height+" PNG）✓");
          }
        };
        if(canvas.toBlob) canvas.toBlob(finish,"image/png");
        else finish(null);
      }).catch(function(err){
        if(window.__learnToast) window.__learnToast("图片导出失败："+(err&&err.message?err.message:"请稍后重试"));
      }).finally(function(){
        exporting=false;
        exportImgBtn.disabled=false;
        exportImgBtn.innerHTML=origHtml;
      });
    });
  }

  var CARDS=window.__LEARN_FLASHCARDS||[];
  var stackEl=document.getElementById("fc-stack");
  var progEl=document.getElementById("fc-progress");
  var resetBtn=document.getElementById("fc-reset");
  if(!stackEl || !CARDS.length) return;

  var queue=[], mastered=0, activeSpring=null;

  function resetDeck(){
    if(activeSpring){activeSpring.stop();activeSpring=null;}
    queue=CARDS.map(function(c,i){return {id:i,tag:c.tag,title:c.title,ans:c.ans};});
    mastered=0;
    renderDeck();
  }

  function renderDeck(){
    if(progEl) progEl.textContent="待复习 "+queue.length+" 张，已掌握 "+mastered+" 张";
    if(!queue.length){
      stackEl.innerHTML='<div class="fc-card" data-d="0" style="align-items:center;justify-content:center;text-align:center;animation:lab-pop-in 320ms var(--ease-out) both"><div class="lbl">全部刷完 ✓</div><div class="fc-q">本节闪卡已全部过关！</div><button type="button" class="lab-btn is-accent" id="fc-again-all">再来一轮</button></div>';
      var ag=document.getElementById("fc-again-all");
      if(ag) ag.addEventListener("click",resetDeck);
      var r=stackEl.getBoundingClientRect();
      if(window.__labBurst && r.width>0) window.__labBurst(r.left+r.width/2,r.top+r.height/2);
      return;
    }
    stackEl.innerHTML=queue.map(function(c,idx){
      var d=idx<4?String(idx):"hide";
      return '<article class="fc-card" data-d="'+d+'" data-idx="'+idx+'">'+
        '<span class="fc-stamp is-ok">✓ 记住了</span>'+
        '<span class="fc-stamp is-again">↺ 再练一次</span>'+
        '<div><div class="lbl">'+c.tag+'</div><div class="fc-q">'+c.title+'</div>'+
          '<div class="smooth-fold is-pop fc-ans-fold"><div class="smooth-fold-in"><div class="fc-ans">'+c.ans+'</div></div></div>'+
        '</div>'+
        '<div class="fc-actions">'+
          '<button type="button" class="lab-btn" data-fc="flip">翻看正解</button>'+
          '<div style="display:flex;gap:8px">'+
            '<button type="button" class="lab-btn is-ghost" data-fc="again">↺ 放回牌堆</button>'+
            '<button type="button" class="lab-btn is-accent" data-fc="ok">✓ 记住了</button>'+
          '</div>'+
        '</div>'+
      '</article>';
    }).join("");
    bindTopDrag();
  }

  function commitSwipe(topCard, dir, startDx, startDy){
    var ok=dir>0;
    var r=topCard.getBoundingClientRect();
    topCard.classList.remove("is-dragging");
    topCard.style.transition="transform 280ms cubic-bezier(.22,1,.36,1),opacity 240ms ease-out";
    topCard.style.transform="translate3d("+(dir*480)+"px,"+(startDy-32)+"px,0) rotate("+(dir*15)+"deg)";
    topCard.style.opacity="0";
    if(ok && window.__labBurst && r.width>0){
      window.__labBurst(r.left+r.width*0.72,r.top+40);
    }
    setTimeout(function(){
      var cur=queue.shift();
      if(ok) mastered++;
      else queue.push(cur);
      renderDeck();
    },230);
  }

  function bindTopDrag(){
    var topCard=stackEl.querySelector('.fc-card[data-d="0"]');
    if(!topCard) return;
    var okStamp=topCard.querySelector(".fc-stamp.is-ok");
    var agStamp=topCard.querySelector(".fc-stamp.is-again");
    var behind=[].slice.call(stackEl.querySelectorAll('.fc-card[data-d="1"],.fc-card[data-d="2"]'));
    var dragging=false, sx=0, sy=0, dx=0, dy=0, vx=0, lastX=0, lastT=0;

    function updateBehind(p){
      behind.forEach(function(c,i){
        var baseD=i+1;
        c.style.transition="none";
        c.style.transform="translate3d(0,"+((baseD*11)*(1-p*0.55)).toFixed(1)+"px,0) scale("+((1-baseD*0.025)+(p*0.015)).toFixed(4)+")";
      });
    }
    function resetBehind(){behind.forEach(function(c){c.style.transition="";c.style.transform="";});}

    topCard.addEventListener("selectstart",function(e){e.preventDefault();});
    topCard.addEventListener("pointerdown",function(e){
      if(e.target.closest("button")) return;
      if(activeSpring){activeSpring.stop();activeSpring=null;}
      dragging=true;sx=e.clientX;sy=e.clientY;dx=0;dy=0;vx=0;lastX=sx;lastT=performance.now();
      if(topCard.setPointerCapture) try{topCard.setPointerCapture(e.pointerId);}catch(err){}
      topCard.classList.add("is-dragging");
    });
    topCard.addEventListener("pointermove",function(e){
      if(!dragging) return;
      var now=performance.now(), dt=Math.max(8,now-lastT);
      dx=e.clientX-sx;dy=(e.clientY-sy)*0.22;
      vx=(e.clientX-lastX)/dt*1000;lastX=e.clientX;lastT=now;
      topCard.style.transform="translate3d("+dx.toFixed(1)+"px,"+dy.toFixed(1)+"px,0) rotate("+(dx*0.045).toFixed(2)+"deg)";
      var p=Math.min(1,Math.abs(dx)/110);
      if(okStamp) okStamp.style.opacity=dx>12?String(p):"0";
      if(agStamp) agStamp.style.opacity=dx<-12?String(p):"0";
      updateBehind(p);
    });
    function endDrag(){
      if(!dragging) return;
      dragging=false;topCard.classList.remove("is-dragging");
      if(Math.abs(dx)>95 || Math.abs(vx)>520){
        var dir=(Math.abs(vx)>520?vx:dx)>0?1:-1;
        resetBehind();commitSwipe(topCard,dir,dx,dy);
      }else{
        if(okStamp) okStamp.style.opacity="0";
        if(agStamp) agStamp.style.opacity="0";
        resetBehind();
        var curDx=dx, curDy=dy;
        activeSpring=window.__labSpring({
          from:curDx,to:0,velocity:vx*0.35,stiffness:340,damping:22,
          onUpdate:function(val){
            var k=curDx?val/curDx:0;
            topCard.style.transform="translate3d("+val.toFixed(1)+"px,"+(curDy*k).toFixed(1)+"px,0) rotate("+(val*0.045).toFixed(2)+"deg)";
          },
          onComplete:function(){topCard.style.transform="";activeSpring=null;}
        });
      }
    }
    topCard.addEventListener("pointerup",endDrag);
    topCard.addEventListener("pointercancel",endDrag);
  }

  stackEl.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-fc]");
    if(!btn) return;
    var act=btn.getAttribute("data-fc");
    var topCard=stackEl.querySelector('.fc-card[data-d="0"]');
    if(!topCard) return;
    if(act==="flip"){
      var fold=topCard.querySelector(".fc-ans-fold");
      var flipped=fold.classList.toggle("is-open");
      btn.textContent=flipped?"收起正解":"翻看正解";
      return;
    }
    commitSwipe(topCard,act==="ok"?1:-1,0,0);
  });
  if(resetBtn){
    resetBtn.addEventListener("click",function(){
      resetDeck();
      if(window.__learnToast) window.__learnToast("牌堆已重新洗好");
    });
  }
  resetDeck();
})();
`;
