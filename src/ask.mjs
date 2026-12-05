/**
 * 追问页生成器
 * 输入 ask/<slug>.json，输出与 content.json 同构的页面（内联 KaTeX 与组件层）。
 * 两条硬约束，为了后面接 API：
 *   1. turns 只当「消息数组」用（who/text），不假设来源
 *   2. cards 是独立内容，不由 turns 摘要得出
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SG = path.join(ROOT, "styleguide");
const BT = String.fromCharCode(96);

const CSS = ["tokens.css", "base.css", "components.css", "reveal.css"]
  .map((f) => fs.readFileSync(path.join(SG, f), "utf8")).join("\n");
const KATEX_INLINE = path.join(SG, "katex-inline.css");
const KATEX_CSS = fs.existsSync(KATEX_INLINE)
  ? fs.readFileSync(KATEX_INLINE, "utf8")
  : fs.readFileSync(path.join(SG, "katex.css"), "utf8");

const K = (s, display) =>
  katex.renderToString(String(s), {
    displayMode: !!display, throwOnError: false, output: "html", strict: false,
  });

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* 行内：**加粗** ==荧光== ^^红笔下划^^ 代码 与 $公式$ */
function inline(t) {
  let out = String(t);
  const bag = [];
  const stash = (html) => { bag.push(html); return "\u0000" + (bag.length - 1) + "\u0000"; };
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_, x) => stash(K(x.trim(), true)));
  out = out.replace(/\$([^$]+?)\$/g, (_, x) => stash(K(x.trim(), false)));
  out = out.replace(new RegExp(BT + "([^" + BT + "]+?)" + BT, "g"), (_, x) => stash("<code>" + esc(x) + "</code>"));
  out = esc(out);
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/==(.+?)==/gs, '<span class="xa-hi">$1</span>');
  out = out.replace(/\^\^(.+?)\^\^/gs, '<span class="xa-under-d">$1</span>');
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => bag[Number(i)]);
  return out;
}

/* 块级 Markdown：独立公式 / 小标题 / 引用 / 分隔线 / 列表 / 段落 */
function md(src) {
  const blocks = String(src || "").split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  return blocks.map((b) => {
    if (/^\$\$[\s\S]+\$\$$/.test(b)) return '<div class="fx">' + K(b.slice(2, -2).trim(), true) + "</div>";
    if (/^###?\s+/.test(b)) return '<h4 class="md-h4">' + inline(b.replace(/^###?\s+/, "")) + "</h4>";
    if (/^>\s+/.test(b)) {
      const body = b.split("\n").map((l) => l.replace(/^>\s?/, "")).join("\n");
      return '<blockquote class="xa-bar">' + inline(body) + "</blockquote>";
    }
    if (/^(-{3,}|\*{3,})$/.test(b)) return '<hr class="xa-rule" />';
    const lines = b.split("\n");
    if (lines.every((l) => /^\s*[-*]\s+/.test(l)))
      return '<ul class="md-ul">' + lines.map((l) => "<li>" + inline(l.replace(/^\s*[-*]\s+/, "")) + "</li>").join("") + "</ul>";
    if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l)))
      return '<ol class="md-ol">' + lines.map((l) => "<li>" + inline(l.replace(/^\s*\d+[.)]\s+/, "")) + "</li>").join("") + "</ol>";
    return "<p>" + inline(b).replace(/\n/g, "<br>") + "</p>";
  }).join("\n");
}

/* 知识卡：固定几种类型作基底，内容长短不限（长卡自动跨列） */
function renderCard(c, i) {
  const long = c.long ? " long" : "";
  const k = c.k ? '<div class="klbl">' + esc(c.k) + "</div>" : "";
  const t = c.t ? "<h3>" + inline(c.t) + "</h3>" : "";
  const body = c.d ? md(c.d) : "";
  const no = '<div class="kno">' + (i + 1) + "</div>";
  const id = ' id="k' + (i + 1) + '"';
  switch (c.type) {
    case "formula":
      return '<article class="kcard kcard-fx' + long + '"' + id + ">" + no + k + t +
        '<div class="fx">' + K(c.latex || "", true) + "</div>" + body + "</article>";
    case "eq":
      return '<article class="kcard kcard-eq' + long + '"' + id + ">" + no + k + t +
        '<div class="fx xa-eq" data-no="' + (c.no || "(" + (i + 1) + ")") + '">' + K(c.latex || "", true) + "</div>" + body + "</article>";
    case "quote":
      return '<article class="xa-theorem kcard-quote' + long + '"' + id + ">" + no + k + t + body + "</article>";
    case "warn":
      return '<article class="kcard kcard-warn' + long + '"' + id + ">" + no + k + t + body + "</article>";
    case "note":
      return '<article class="kcard kcard-note' + long + '"' + id + ">" + no + k + t + body +
        '<span class="xa-tape xa-tape--tl"></span></article>';
    case "grid":
      return '<article class="kcard kcard-grid' + long + '"' + id + ">" + no + k + t +
        '<div class="xa-grid"><div class="xa-grid-in">' + body + "</div></div></article>";
    default:
      return '<article class="kcard' + long + '"' + id + ">" + no + k + t + body + "</article>";
  }
}

function renderTurn(t, i) {
  const mine = t.who === "me";
  return '<article class="turn ' + (mine ? "me" : "ai") + '" id="t' + (i + 1) + '">' +
    '<div class="turn-h"><span class="who">' + (mine ? "我" : "AI") + "</span>" +
    (t.tag ? '<span class="xa-chip"><i></i>' + esc(t.tag) + "</span>" : "") +
    '</div><div class="bubble">' + md(t.text) + "</div></article>";
}

function render(data) {
  const cards = (data.cards || []).map(renderCard).join("\n");
  const turns = (data.turns || []).map(renderTurn).join("\n");
  const a = data.anchor || {};
  const idx = (data.cards || []).map((c, i) =>
    '<a class="idx-i" href="#k' + (i + 1) + '"><i>' + (i + 1) + "</i><b>" + inline(c.t || c.k || "要点") + "</b></a>").join("");
  // 轮次 = 用户提问次数，不是 AI 回复段数。
  // 一次提问可能被拆成「定义 + 推导」两段回复，但用户只问了一次，仍算一轮。
  const rounds = [];
  (data.turns || []).forEach((t, i) => {
    if (t.who === "me") rounds.push({ at: i, first: -1 });
    else if (rounds.length && rounds[rounds.length - 1].first < 0) rounds[rounds.length - 1].first = i;
  });
  const roundCount = rounds.length;
  const tIdx = rounds.map((r, n) => {
    const anchor = r.first >= 0 ? r.first : r.at;
    return '<a class="idx-i sub" href="#t' + (anchor + 1) + '"><i>·</i><b>第 ' + (n + 1) + " 轮回答</b></a>";
  }).join("");

  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    "<title>" + esc(data.title) + " · " + esc(a.section || "") + "</title>" +
    "<style>" + KATEX_CSS + "</style><style>" + CSS + "</style><style>" + PAGE_CSS + "</style>" +
    '</head><body class="xa">' +
    '<script>try{if(localStorage.getItem("learn-theme")==="night")document.body.classList.add("xa-night")}catch(e){}</' + 'script>' +
    '<div class="ask"><main class="ask-main">' +
    '<header class="ask-hd">' +
      '<div class="ask-crumb"><a href="../../index.html">' + esc(a.section || "") + "</a>" +
      "<span>/</span><b>追问自「" + esc(a.label || "") + "」</b></div>" +
      "<h1>" + inline(data.title) + "</h1>" +
      (data.dek ? '<p class="dek">' + inline(data.dek) + "</p>" : "") +
      '<div class="ask-meta">' +
        '<span class="pill hi">' + (data.cards || []).length + " 张知识卡</span>" +
        '<span class="pill">' + roundCount + " 轮对话</span>" +
        (data.origin ? '<a class="pill pill-link" href="' + esc(data.origin.href) + '" target="_blank" rel="noopener">原始对话 ↗</a>' : "") +
      "</div></header>" +
    '<section class="digest"><div class="digest-hd"><b>省流版</b><span>先看这里，不必重读对话</span></div>' +
      '<div class="kcards">' + cards + "</div></section>" +
    '<div class="qdivider"><span>完整对话</span></div>' +
    '<section class="turns">' + turns + "</section>" +
    '<div class="ask-foot"><button class="nextbtn" type="button" disabled>继续追问（待接入 API）</button>' +
      '<p class="foot-note">当前为静态记录页；接入 API 后此处变成输入框，回答直接追加在下面。</p></div>' +
    "</main>" +
    '<aside class="ask-idx" aria-label="本页索引">' +
      '<div class="idx-hd">省流版</div><nav class="idx-nav">' + idx + "</nav>" +
      '<div class="idx-hd">对话</div><nav class="idx-nav">' + tIdx + "</nav>" +
      '<div class="idx-prog"><i style="width:100%"></i></div>' +
      '<div class="idx-tip">已读完全部内容</div>' +
    "</aside></div>" + SMOOTH_JS + "</body></html>";
}

const SMOOTH_JS = '<' + 'script>' + "(function(){\n  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n  var ease = function(t){ return t < .5 ? 16*t*t*t*t*t : 1 - Math.pow(-2*t+2,5)/2; };\n  function glideTo(y){\n    var st = window.scrollY, d = y - st, t0 = null, D = 720;\n    if (Math.abs(d) < 4) return;\n    function step(ts){\n      if (t0 === null) t0 = ts;\n      var pr = Math.min(1, (ts - t0) / D);\n      window.scrollTo(0, st + d * ease(pr));\n      if (pr < 1) requestAnimationFrame(step);\n    }\n    requestAnimationFrame(step);\n  }\n  document.addEventListener('click', function(e){\n    var a = e.target.closest && e.target.closest('a[href^=\"#\"]');\n    if (!a) return;\n    var id = a.getAttribute('href').slice(1);\n    var el = id && document.getElementById(id);\n    if (!el) return;\n    e.preventDefault();\n    var top = el.getBoundingClientRect().top + window.scrollY - 24;\n    glideTo(top);\n    if (history.replaceState) history.replaceState(null, '', '#' + id);\n  });\n})();" + '</' + 'script>';
const PAGE_CSS = [
  ".ask{display:grid;grid-template-columns:minmax(0,1fr) 212px;gap:34px;",
  "  max-width:1060px;margin:0 auto;padding:40px 26px 110px;align-items:start}",
  "@media(max-width:900px){.ask{grid-template-columns:minmax(0,1fr);gap:0;padding:22px 14px 80px}",
  "  .ask-idx{display:none}}",
  ".ask-hd{margin-bottom:26px}",
  ".ask-crumb{font:700 12.5px var(--sans);color:var(--ink2);letter-spacing:.04em;margin-bottom:10px}",
  ".pill-link{color:var(--primary-ink);border-color:var(--primary-ink);text-decoration:none}",
  ".pill-link:hover{background:var(--primary-bg)}",
  ".ask-crumb a{color:var(--ink2);text-decoration:none;border-bottom:1px dashed var(--line-hair);",
  "  display:inline-block;padding:5px 4px;line-height:16px}",
  ".ask-crumb span{margin:0 6px;color:var(--ink2)}",
  ".ask-crumb b{color:var(--ink)}",
  ".ask-hd h1{font:800 clamp(22px,4.6vw,31px)/1.32 var(--round);margin:0 0 10px;letter-spacing:-.022em}",
  ".ask-hd .dek{margin:0 0 18px;font-size:15.5px;line-height:1.9;color:var(--ink2);max-width:34em}",
  ".ask-meta{display:flex;flex-wrap:wrap;gap:10px}",
  ".digest{margin-top:6px}",
  ".digest-hd{display:flex;align-items:baseline;gap:12px;margin-bottom:14px;",
  "  padding-bottom:10px;border-bottom:1px solid var(--line-hair)}",
  ".digest-hd b{font:800 17px var(--round)}",
  ".digest-hd span{font:700 12px var(--sans);color:var(--ink2);letter-spacing:.05em}",
  ".kcards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:15px;align-items:start}",
  "@media(max-width:760px){.kcards{grid-template-columns:minmax(0,1fr)}}",
  ".kcard{position:relative;background:var(--card);border:2px solid var(--line);",
  "  border-radius:var(--r);box-shadow:var(--shadow);padding:17px 19px 16px;",
  "  display:flex;flex-direction:column;gap:7px;scroll-margin-top:20px}",
  ".kcard-note{overflow:hidden}",
  ".kcard.long{grid-column:1/-1}",
  "@media(max-width:760px){.kcard.long{grid-column:auto}}",
  ".kcard, .kcard-quote{position:relative}",
  ".kno{position:absolute;right:13px;top:11px;font:italic 800 20px/1 var(--round);",
  "  color:var(--accent-deep)}",
  ".klbl{font:800 12px var(--sans);letter-spacing:.1em;color:var(--accent);padding-right:26px}",
  ".kcard h3{font:800 16px/1.5 var(--round);margin:0;padding-right:26px}",
  ".kcard p{margin:0;font-size:14px;line-height:1.9;color:var(--ink2)}",
  ".kcard strong{color:var(--ink)}",
  ".kcard .fx{margin:8px 0 2px;padding:14px 16px}",
  ".kcard .md-h4{font:800 13.5px var(--sans);margin:6px 0 2px;color:var(--ink)}",
  ".kcard .md-ul,.kcard .md-ol{margin:4px 0 0;padding-left:20px;font-size:14px;",
  "  line-height:1.85;color:var(--ink2)}",
  ".kcard .fx{overflow-x:auto;line-height:2.2}",
  ".kcard .fx .katex{font-size:0.92em}",
  ".kcard .fx .katex-display{margin:0}",
  ".kcard-warn{background:var(--primary-bg);border-color:var(--line)}",
  ".kcard-warn .klbl{color:var(--primary-ink)}",
  ".kcard-warn p{color:var(--primary-ink-2)}",
  ".kcard-note{background:#FFF3C6;transform:rotate(-.5deg)}",
  ".kcard-note p{color:#4A3B14}",
  ".kcard-grid{padding-bottom:8px}",
  ".kcard-quote{border-radius:3px 16px 16px 3px;padding:17px 19px 16px}",
  ".qdivider{display:flex;align-items:center;gap:14px;margin:36px 0 22px;",
  "  font:800 12px var(--sans);letter-spacing:.14em;color:var(--ink2)}",
  ".qdivider::before,.qdivider::after{content:\"\";flex:1;height:2px;background:var(--line-soft)}",
  ".turn{margin-bottom:20px;scroll-margin-top:20px}",
  ".turn-h{display:flex;align-items:center;gap:9px;margin-bottom:7px}",
  ".turn .who{font:800 12px var(--sans);letter-spacing:.12em;color:var(--ink2)}",
  ".turn.ai .who{color:var(--accent)}",
  ".bubble{border:2px solid var(--line);border-radius:var(--r);box-shadow:var(--shadow);",
  "  padding:16px 19px;font-size:15.2px;line-height:1.95;color:var(--ink)}",
  ".turn.me .bubble{background:var(--primary-bg)}",
  ".turn.ai .bubble{background:var(--card)}",
  ".bubble p{margin:0 0 14px}",
  ".bubble p:last-child{margin-bottom:6px}",
  ".bubble code{font-family:var(--sans);background:rgba(21,119,111,.09);",
  "  padding:1px 5px;border-radius:5px;font-size:.94em;color:var(--accent-deep)}",
  ".bubble .md-ul,.bubble .md-ol{margin:8px 0 10px;padding-left:22px}",
  ".bubble li{margin:3px 0}",
  ".bubble .md-h4{font:800 15px var(--round);margin:12px 0 6px}",
  ".bubble blockquote{margin:10px 0;padding:8px 0 8px 14px;border-left:4px solid var(--accent);",
  "  color:var(--ink2);font-size:14.5px}",
  ".bubble .fx{margin:10px 0;line-height:2.2}",
  ".bubble hr{margin:14px 0}",
  ".ask-idx{position:sticky;top:22px;border:2px solid var(--line);border-radius:var(--r);",
  "  background:var(--card);box-shadow:var(--shadow);padding:15px 14px 13px}",
  ".idx-hd{font:800 12px var(--sans);letter-spacing:.12em;color:var(--accent);margin-bottom:8px}",
  ".idx-hd+.idx-hd{margin-top:14px}",
  ".idx-nav{display:flex;flex-direction:column;gap:0}",
  ".idx-nav .idx-i+.idx-i{border-top:1px solid var(--line-hair)}",
  ".idx-i{display:flex;gap:8px;align-items:baseline;padding:6px 8px;border-radius:8px;",
  "  text-decoration:none;color:var(--ink);font-size:12.5px;line-height:1.45;transition:background .12s}",
  ".idx-i:hover{background:var(--primary-bg)}",
  ".idx-i i{flex:0 0 auto;width:13px;font:italic 800 11.5px var(--round);color:var(--accent)}",
  ".idx-i b{font-weight:700}",
  ".idx-i.sub{font-size:12px;color:var(--ink2)}",
  ".idx-i.sub i{color:var(--ink2)}",
  ".idx-prog{margin-top:14px;height:8px;border:2px solid var(--line);border-radius:999px;",
  "  background:var(--card);overflow:hidden;display:flex}",
  ".idx-prog i{display:block;height:100%;background:var(--accent)}",
  ".idx-tip{margin-top:7px;font:700 11.5px var(--sans);color:var(--ink2);letter-spacing:.05em}",
  ".ask-foot{margin-top:34px;text-align:center}",
  ".ask-foot .nextbtn{display:inline-block;width:auto;padding:12px 26px;opacity:.55;cursor:not-allowed}",
  ".foot-note{margin:10px 0 0;font-size:12.5px;color:var(--ink2)}",
  ".xa-night .kcard-note{background:#3A2F1E}",
  ".xa-night .kcard-note p{color:#DFD3B4}",
  ".xa-night .idx-i:hover{background:var(--xa-paper-2)}",
  "@media(max-width:760px){.kcard-note .xa-tape{left:12px;right:auto;width:64px}}",
  ".kcard-note{overflow:hidden}",
].join("\n");

const ONLY = process.argv[2] || null;
const ASK = path.join(ROOT, "ask");
if (fs.existsSync(ASK)) {
  const files = fs.readdirSync(ASK).filter((f) => f.endsWith(".json"));
  let n = 0;
  for (const f of files) {
    const slug = f.replace(/\.json$/, "");
    if (ONLY && slug !== ONLY) continue;
    const data = JSON.parse(fs.readFileSync(path.join(ASK, f), "utf8"));
    const outDir = path.join(ROOT, "courses", data.anchor.course, data.anchor.chapter, data.anchor.section, "ask");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, slug + ".html"), render(data));
    console.log("✔ " + path.relative(ROOT, path.join(outDir, slug + ".html")));
    n++;
  }
  console.log("✔ 追问页 " + n + " 个");
}
