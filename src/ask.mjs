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
import { siteTopbar, SITE_FAVICON } from "./core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "./core/search.mjs";
import { MOTION_CSS, MOTION_JS } from "./core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "./core/theme.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SG = path.join(ROOT, "styleguide");
const BT = String.fromCharCode(96);

const CSS = ["tokens.css", "base.css", "components.css", "controls.css", "style-presets.css"]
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

/* 索引里的轮次要给人看，不是给机器看。
   「第 1 轮」看不出这轮在讲什么，所以从提问里取一段简述。
   取法：去掉 **加粗** / $公式$ / 标点，取第一个分句，超过 12 字截断。 */
function turnBrief(text) {
  let s = String(text || "");
  s = s.replace(/\$\$[\s\S]*?\$\$/g, " ")
       .replace(/\$[^$]*\$/g, " ")
       .replace(/\*\*(.+?)\*\*/g, "$1")
       .replace(/==(.+?)==/gs, "$1")
       .replace(/\^\^(.+?)\^\^/gs, "$1")
       .replace(/[【】\[\]（）()「」《》]/g, "")
       .replace(/[\s\n]+/g, " ")
       .trim();
  // 取第一个分句：优先按句号/问号/逗号切
  const m = s.split(/[。？！?，,；;]/).map((x) => x.trim()).filter(Boolean);
  s = m.length ? m[0] : s;
  if (s.length > 12) s = s.slice(0, 12) + "…";
  return s || "这一轮";
}

function renderCard(c, i, prefix) {
  const long = c.long ? " long" : "";
  const k = c.k ? '<div class="klbl">' + esc(c.k) + "</div>" : "";
  const t = c.t ? "<h3>" + inline(c.t) + "</h3>" : "";
  const body = c.d ? md(c.d) : "";
  const no = '<div class="kno">' + (i + 1) + "</div>";
  const id = ' id="k' + (prefix == null ? "" : prefix + "-") + (i + 1) + '"';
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

function renderTurn(t, i, prefix) {
  const mine = t.who === "me";
  return '<article class="turn ' + (mine ? "me" : "ai") + '" id="t' + (prefix == null ? "" : prefix + "-") + (i + 1) + '">' +
    '<div class="turn-h"><span class="who">' + (mine ? "我" : "AI") + "</span>" +
    (t.tag ? '<span class="xa-chip"><i></i>' + esc(t.tag) + "</span>" : "") +
    '</div><div class="bubble">' + md(t.text) + "</div></article>";
}


/* ── 归一化 ──
   数据有两种形态：
   1. 单会话（旧）：{ anchor, title, origin, cards, turns }
   2. 多会话（新）：{ anchor, title, sessions: [ { title, origin, cards, turns } ] }
   统一成 sessions 数组再渲染，渲染层不用关心来源。

   术语：**会话（session）** = 和 AI 开的一个窗口；**轮（round）** = 一问一答。 */
function normalize(data) {
  const list = Array.isArray(data.sessions) && data.sessions.length
    ? data.sessions
    : [{ title: data.title, dek: data.dek, origin: data.origin, cards: data.cards, turns: data.turns }];
  return {
    anchor: data.anchor || {},
    title: data.title,
    dek: data.dek,
    sessions: list.map((s, i) => ({
      title: s.title || ("会话 " + (i + 1)),
      dek: s.dek || "",
      origin: s.origin || null,
      cards: s.cards || [],
      turns: s.turns || [],
    })),
  };
}


/* 一轮 = 一次提问 + 该提问后的回答（可能被拆成多段）。 */
function countRounds(turns) {
  let n = 0;
  for (const t of turns || []) if (t.who === "me") n++;
  return n;
}

const SMOOTH_JS = '<' + 'script>' + "(function(){\n  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n  var ease = function(t){ return t < .5 ? 16*t*t*t*t*t : 1 - Math.pow(-2*t+2,5)/2; };\n  function glideTo(y){\n    var st = window.scrollY, d = y - st, t0 = null, D = 720;\n    if (Math.abs(d) < 4) return;\n    function step(ts){\n      if (t0 === null) t0 = ts;\n      var pr = Math.min(1, (ts - t0) / D);\n      window.scrollTo(0, st + d * ease(pr));\n      if (pr < 1) requestAnimationFrame(step);\n    }\n    requestAnimationFrame(step);\n  }\n  document.addEventListener('click', function(e){\n    var a = e.target.closest && e.target.closest('a[href^=\"#\"]');\n    if (!a) return;\n    var id = a.getAttribute('href').slice(1);\n    var el = id && document.getElementById(id);\n    if (!el) return;\n    e.preventDefault();\n    var top = el.getBoundingClientRect().top + window.scrollY - 24;\n    glideTo(top);\n    if (history.replaceState) history.replaceState(null, '', '#' + id);\n  });\n})();" + '</' + 'script>';

function render(raw) {
  const data = normalize(raw);
  const a = data.anchor;
  const sessions = data.sessions;
  const totalSessions = sessions.length;

  /* 会话切换器：每个会话一枚药丸，序号 + 标题。
     只有一个会话时不显示切换器 —— 那属于「卡片只追问过一次」，多一层 UI 是噪音。 */
  const switcher = totalSessions > 1
    ? '<div class="conv-switch" role="tablist" aria-label="追问会话">' +
      '<span class="cs-lbl">会话</span>' +
      sessions.map((s, i) =>
        '<button class="cs-tab' + (i === 0 ? " is-on" : "") + '" type="button" role="tab"' +
        ' data-conv="' + i + '" aria-selected="' + (i === 0) + '">' +
        '<b>' + (i + 1) + "</b>" + inline(s.title) + "</button>").join("") +
      '<button class="cs-new" type="button" disabled>＋ 新会话</button>' +
      "</div>"
    : "";

  /* 每个会话渲染成一整块，靠 data-conv 显隐，切换在客户端做。 */
  const panels = sessions.map((s, i) => {
    const cards = s.cards.map((c, k) => renderCard(c, k, i)).join("\n");
    const turns = s.turns.map((tt, k) => renderTurn(tt, k, i)).join("\n");
    const roundCount = countRounds(s.turns);
    const idx = s.cards.map((c, k) =>
      '<a class="idx-i" href="#k' + i + "-" + (k + 1) + '"><i>' + (k + 1) + "</i><b>" +
      inline(c.t || c.k || "要点") + "</b></a>").join("");

    // 索引里的轮次条目
    const rounds = [];
    s.turns.forEach((tt, k) => {
      if (tt.who === "me") rounds.push({ at: k, first: -1 });
      else if (rounds.length && rounds[rounds.length - 1].first < 0) rounds[rounds.length - 1].first = k;
    });
    const tIdx = rounds.map((r, k) => {
      const anchorAt = r.first >= 0 ? r.first : r.at;
      const question = s.turns[r.at] ? s.turns[r.at].text : "";
      const brief = turnBrief(question);
      return '<a class="idx-i sub" href="#t' + i + "-" + (anchorAt + 1) + '"><i>' +
        (k + 1) + "</i><b>" + esc(brief) + "</b></a>";
    }).join("");

    const head = i === 0
      ? '<header class="ask-hd">' +
        '<div class="ask-crumb"><a href="../index.html">' + esc(a.section || "") + "</a>" +
        "<span>/</span><b>追问自「" + esc(a.label || "") + "」</b></div>" +
        "<h1>" + inline(data.title) + "</h1>" +
        (data.dek ? '<p class="dek">' + inline(data.dek) + "</p>" : "") +
        '<div class="ask-meta">' +
          '<span class="pill hi">' + esc(s.title) + "</span>" +
          '<span class="pill">' + s.cards.length + " 张知识卡</span>" +
          '<span class="pill">' + roundCount + " 轮</span>" +
          (s.origin ? '<a class="pill pill-link" href="' + esc(s.origin.href) + '" target="_blank" rel="noopener">原始会话 ↗</a>' : "") +
        "</div></header>"
      : '<div class="ask-meta conv-meta">' +
          '<span class="pill hi">' + esc(s.title) + "</span>" +
          '<span class="pill">' + s.cards.length + " 张知识卡</span>" +
          '<span class="pill">' + roundCount + " 轮</span>" +
          (s.origin ? '<a class="pill pill-link" href="' + esc(s.origin.href) + '" target="_blank" rel="noopener">原始会话 ↗</a>' : "") +
        "</div>";

    return '<div class="conv-panel' + (i === 0 ? " is-on" : "") + '" data-conv="' + i + '" role="tabpanel">' +
      '<main class="ask-main">' +
      head +
      (s.dek && i > 0 ? '<p class="dek conv-dek">' + inline(s.dek) + "</p>" : "") +
      '<section class="digest"><div class="digest-hd"><b>省流版</b><span>先看这里，不必重读会话</span></div>' +
        '<div class="kcards">' + cards + "</div></section>" +
      '<div class="qdivider"><span>完整会话 · ' + roundCount + " 轮</span></div>" +
      '<section class="turns">' + turns + "</section>" +
      '<div class="ask-foot"><button class="nextbtn" type="button" disabled>继续追问（待接入 API）</button>' +
        '<p class="foot-note">当前为静态记录页；接入 API 后此处变成输入框，回答直接追加在当前会话里。</p></div>' +
      "</main>" +
      '<aside class="ask-idx" aria-label="本会话索引">' +
        '<div class="idx-hd">省流版</div><nav class="idx-nav">' + idx + "</nav>" +
        '<div class="idx-hd">本会话</div><nav class="idx-nav">' + tIdx + "</nav>" +
        '<div class="idx-prog"><i style="width:100%"></i></div>' +
        '<div class="idx-tip">已读完全部内容</div>' +
      "</aside></div>";
  }).join("\n");

  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    SITE_FAVICON +
    "<title>" + esc(data.title) + " · " + esc(a.section || "") + "</title>" +
    "<style>" + KATEX_CSS + "</style><style>" + CSS + "</style><style>" + MOTION_CSS + "</style><style>" + GLOBAL_SEARCH_CSS + "</style><style>" + PAGE_CSS + "</style>" +
    '</head><body class="xa has-topbar" data-rel="../../../../../">' + EARLY_HYDRATE_SCRIPT +
    siteTopbar({ rel: "../../../../../", ctx: "AI 伴读 · §" + (a.section || "") }) +
    '<div class="ask-shell">' + switcher +
    '<div class="ask">' + panels + "</div></div>" +
    siteSearchMount("../../../../../") +
    '<script>document.addEventListener("DOMContentLoaded",function(){var d=document.documentElement.scrollWidth-window.innerWidth;if(d>1)document.body.setAttribute("data-doc-overflow",d);});</script>' +
    "<script>" + MOTION_JS + "</script><script>" + THEME_RUNTIME_JS + "</script>" +
    SMOOTH_JS + CONV_JS + "</body></html>";
}


/* 会话切换：按钮切 panel，同时写 hash 便于分享/刷新保持。 */
const CONV_JS = '<script>' + JSON.stringify(
  "(function(){var tabs=[].slice.call(document.querySelectorAll('.cs-tab'));" +
  "if(!tabs.length)return;" +
  "var panels=[].slice.call(document.querySelectorAll('.conv-panel'));" +
  "function show(i,skipHash){tabs.forEach(function(t,k){var on=k===i;" +
  "t.classList.toggle('is-on',on);t.setAttribute('aria-selected',String(on));});" +
  "panels.forEach(function(p,k){p.classList.toggle('is-on',k===i);});" +
  "if(!skipHash&&history.replaceState)history.replaceState(null,'','#s'+(i+1));" +
  "window.scrollTo(0,0);}" +
  "tabs.forEach(function(t){t.addEventListener('click',function(){show(+t.dataset.conv);});});" +
  "var m=(location.hash||'').match(/^#s(\\d+)$/);" +
  "if(m){var i=+m[1]-1;if(i>=0&&i<panels.length)show(i,true);}" +
  "})();"
) + '</' + 'script>';

const PAGE_CSS = [
  ".ask-shell{max-width:1180px;margin:0 auto;padding:32px 26px 100px;overflow-x:hidden}",
  ".ask{display:block}",
  ".conv-panel{display:none;grid-template-columns:minmax(0,1fr) 212px;gap:34px;align-items:start;",
  "  min-width:0;max-width:100%}",
  ".conv-panel.is-on{display:grid}",
  ".ask-shell .ask{padding:0}",
  ".conv-switch{display:flex;flex-wrap:wrap;align-items:center;gap:9px;margin:0 0 26px;",
  "  padding:14px 16px;border:2px solid var(--line);border-radius:var(--r);",
  "  background:var(--card);box-shadow:var(--shadow)}",
  ".cs-lbl{font:800 12px var(--sans);letter-spacing:.1em;color:var(--ink2);margin-right:3px}",
  ".cs-tab{display:inline-flex;align-items:center;gap:8px;padding:7px 15px 7px 8px;",
  "  border:2px solid var(--line);border-radius:999px;background:var(--card);cursor:pointer;",
  "  color:var(--ink);font:700 13px var(--sans);box-shadow:2px 2px 0 var(--line);",
  "  transition:transform .12s,background .12s}",
  ".cs-tab b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;",
  "  flex:0 0 auto;background:var(--xa-paper-2);font:800 12px var(--sans);color:var(--ink2)}",
  ".cs-tab.is-on{background:var(--accent);color:#fff}",
  ".cs-tab.is-on b{background:var(--accent-deep);color:#fff;border:1.5px solid #fff}",
  ".cs-tab:hover{transform:translate(-1px,-1px)}",
  ".cs-new{padding:7px 14px;border:2px dashed var(--line-hair);border-radius:999px;",
  "  background:transparent;color:var(--ink2);font:700 12.5px var(--sans);cursor:not-allowed}",
  ".conv-meta{margin:0 0 20px}",
  ".conv-dek{margin:0 0 18px;font-size:15px;line-height:1.9;color:var(--ink2);max-width:34em}",
  "@media(max-width:900px){.conv-panel.is-on{grid-template-columns:minmax(0,1fr);gap:0}",
  ".ask-shell{padding:18px 14px 80px}",
  ".conv-switch{padding:12px;gap:7px}",
  ".cs-tab{padding:6px 12px 6px 7px;font-size:12.5px}",
  "  .ask-idx{display:none}}",
  ".ask-hd{margin-bottom:26px;min-width:0}",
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
  ".xa-night .kcard-warn{background:#2A2233;border-color:var(--line)}",
  ".xa-night .kcard-warn .klbl{color:#D9AE76}",
  ".xa-night .kcard-warn p{color:#E3DAC8}",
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
  ".idx-i b{font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".idx-i.sub{font-size:12px;color:var(--ink2);align-items:center}",
  ".idx-i.sub i{color:var(--ink2)}",
  ".idx-prog{margin-top:14px;height:8px;border:2px solid var(--line);border-radius:999px;",
  "  background:var(--card);overflow:hidden;display:flex}",
  ".idx-prog i{display:block;height:100%;background:var(--accent)}",
  ".idx-tip{margin-top:7px;font:700 11.5px var(--sans);color:var(--ink2);letter-spacing:.05em}",
  ".ask-foot{margin-top:34px;text-align:center}",
  ".ask-foot .nextbtn{display:inline-block;width:auto;padding:12px 26px;opacity:.55;cursor:not-allowed}",
  ".foot-note{margin:10px 0 0;font-size:12.5px;color:var(--ink2)}",
  ".xa-night .kcard-note{background:#2A2333;border-color:var(--line)}",
  ".xa-night .kcard-note p{color:#E3DAC8}",
  ".xa-night .kcard-note h3{color:#F0E9DC}",
  ".xa-night .kcard-note .klbl{color:#C9A97E}",
  ".xa-night .idx-i:hover{background:var(--xa-paper-2)}",
  ".xa-night .kno{color:var(--accent);opacity:.85}",
  ".xa-night .klbl{color:var(--accent)}",
  ".xa-night .kcard .md-ul,.xa-night .kcard .md-ol{color:#B9B1C4}",
  ".xa-night .bubble .md-ul,.xa-night .bubble .md-ol{color:#B9B1C4}",
  ".xa-night .kcard p{color:#B9B1C4}",
  ".xa-night .kcard .md-h4{color:#EDE6D6}",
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
