/**
 * 追问入口 · 方案演示页生成器
 * 输出 design/ask-entry/index.html：4 版卡片入口 + 对话切换组件预览。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SG = path.join(ROOT, "styleguide");
const CSS = ["tokens.css", "base.css", "components.css"].map((f) =>
  fs.readFileSync(path.join(SG, f), "utf8")).join("\n");


const DEMO_CSS = [
  ".pg{max-width:960px;margin:0 auto;padding:44px 26px 100px}",
  ".hd .k{font:800 12px var(--sans);letter-spacing:.2em;color:var(--accent);margin-bottom:10px}",
  ".hd h1{font:800 34px/1.3 var(--round);margin:0 0 10px;letter-spacing:-.02em}",
  ".hd p{margin:0;color:var(--ink2);font-size:15px;line-height:1.9}",
  ".swwrap{margin:30px 0 44px;padding:20px 22px;border:2px solid var(--line);border-radius:var(--r);",
  "  background:var(--card);box-shadow:var(--shadow)}",
  ".sub-h{font:800 12px var(--sans);letter-spacing:.12em;color:var(--accent);margin-bottom:12px}",
  ".vrow{margin-bottom:46px;padding-top:26px;border-top:1px solid var(--line-hair)}",
  ".vhead{display:flex;gap:16px;align-items:flex-start;margin-bottom:18px}",
  ".vkey{flex:0 0 auto;width:34px;height:34px;display:grid;place-items:center;",
  "  border:2px solid var(--line);border-radius:10px;background:var(--primary-bg);",
  "  font:italic 800 17px var(--round);color:var(--primary-ink)}",
  ".vhead h3{font:800 19px var(--round);margin:0 0 5px}",
  ".vhead p{margin:0;font-size:14px;line-height:1.85;color:var(--ink2)}",
  ".vstage{padding:22px;border:1px dashed var(--line-hair);border-radius:var(--r);background:rgba(255,255,255,.55)}",
  ".vnote{margin:12px 0 0;font-size:13px;line-height:1.8;color:var(--ink2)}",

  /* 会话切换器 */
  ".conv-switch{display:flex;flex-wrap:wrap;align-items:center;gap:8px}",
  ".cs-lbl{font:800 12px var(--sans);letter-spacing:.1em;color:var(--ink2);margin-right:4px}",
  ".cs-tab{display:inline-flex;align-items:center;gap:8px;padding:7px 14px 7px 8px;",
  "  border:2px solid var(--line);border-radius:999px;background:var(--card);",
  "  text-decoration:none;color:var(--ink);font-size:13px;font-weight:700;",
  "  box-shadow:2px 2px 0 var(--line);transition:transform .12s,background .12s}",
  ".cs-tab b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;flex:0 0 auto;",
  "  background:var(--xa-paper-2);font:800 12px var(--sans);color:var(--ink2)}",
  ".cs-tab.is-on{background:var(--accent);color:#fff;border-color:var(--line)}",
  ".cs-tab.is-on b{background:var(--accent-deep);color:#fff;border:1.5px solid #fff}",
  ".cs-tab:hover{transform:translate(-1px,-1px)}",
  ".cs-new{border-style:dashed;color:var(--accent);box-shadow:none;background:transparent}",
  ".cs-new:hover{background:var(--accent-soft)}",

  /* A 书签 +1 */
  ".block{position:relative}",
  ".tray-ask{width:24px}",
  ".tray-ask-btn::before{background:var(--primary-bg)!important}",
  ".tray-ask-btn span{color:var(--primary-ink);writing-mode:vertical-rl;white-space:nowrap}",
  ".is-open-a > .card{transform:translateX(-24px)}",
  ".is-open-a .tray{pointer-events:auto}",

  /* B 页脚条 */
  ".ask-foot-bar{display:flex;align-items:center;gap:9px;margin-top:16px;padding-top:12px;",
  "  border-top:1px dashed var(--line-hair);font-size:12.5px;color:var(--ink2);cursor:pointer}",
  ".afb-ico{color:var(--accent);font-weight:800}",
  ".afb-txt{font-weight:800;color:var(--ink)}",
  ".afb-chips{display:flex;gap:6px;flex-wrap:wrap}",
  ".afb-chip{font-style:normal;padding:2px 9px;border:1.5px solid var(--line-hair);",
  "  border-radius:999px;font-size:12px;color:var(--ink2);background:var(--bg)}",
  ".afb-more{margin-left:auto;color:var(--ink2);font-weight:800}",

  /* C 角标 */
  ".card-rel{position:relative}",
  ".ask-badge{position:absolute;right:14px;top:12px;display:inline-flex;align-items:center;gap:5px;",
  "  padding:3px 10px 3px 4px;border:2px solid var(--line);border-radius:999px;",
  "  background:var(--primary-bg);text-decoration:none;box-shadow:2px 2px 0 var(--line)}",
  ".ask-badge b{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;",
  "  background:var(--primary-ink);color:#fff;font:800 12px var(--sans)}",
  ".ask-badge span{font:800 12px var(--sans);color:var(--primary-ink);letter-spacing:.03em}",

  /* D 句子级 */
  ".goals-linked li{position:relative}",
  ".goal-ask{display:inline-block;margin-left:8px;padding:5px 10px;border:1.5px solid var(--accent);",
  "  border-radius:999px;font:800 12px var(--sans);color:var(--accent);text-decoration:none;",
  "  vertical-align:middle}",
  ".goal-ask:hover{background:var(--accent);color:#fff}",
].join("\n");

const GOALS = ["能默写公式，并说清它为什么长这样", "能判断一个积分该选谁做 u，并说清理由",
  "定积分里能正确代入边界项的上下限", "能识别「单因子」「循环型」「递推」三种特殊型"];

const goalList = () => '<ul class="goals">' + GOALS.map((g) => "<li>" + g + "</li>").join("") + "</ul>";

/* ── A 书签延伸：在右侧 tray 里加一条「追问」 ── */
const trayA = (n) =>
  '<span class="hotzone" aria-hidden="true"></span><div class="tray tray-ask" data-for="9">' +
  '<button type="button" data-act="copy"><span>复制</span></button>' +
  '<button type="button" data-act="ask"><span>去问</span></button>' +
  '<button type="button" class="tray-ask-btn" data-act="record"><span>追问' + (n > 1 ? " " + n : "") + "</span></button>" +
  "</div>";
const cardA = (n) =>
  '<div class="block is-open-a"><section class="card">' +
  '<div class="lbl">本节目标</div>' + goalList() + "</section>" + trayA(n) + "</div>";

/* ── B 卡片页脚条：正文下方一条薄栏 ── */
const footerB = (n) =>
  '<div class="ask-foot-bar">' +
  '<span class="afb-ico">↳</span>' +
  '<span class="afb-txt">追问会话</span>' +
  '<span class="afb-chips">' +
  Array.from({ length: n }, (_, i) => '<i class="afb-chip">对话 ' + (i + 1) + "</i>").join("") +
  "</span>" +
  '<span class="afb-more">›</span></div>';
const cardB = (n) => '<div class="block"><section class="card">' +
  '<div class="lbl">本节目标</div>' + goalList() + footerB(n) + "</section></div>";

/* ── C 角标计数：右上角一枚小徽标 ── */
const badgeC = (n) =>
  '<a class="ask-badge" href="#" aria-label="追问会话 ' + n + ' 个"><b>' + n + "</b><span>追问</span></a>";
const cardC = (n) => '<div class="block"><section class="card card-rel">' +
  badgeC(n) + '<div class="lbl">本节目标</div>' + goalList() + "</section></div>";

/* ── D 句子级入口：挂在具体某一条目标上 ── */
const cardD = (n) =>
  '<div class="block"><section class="card">' +
  '<div class="lbl">本节目标</div><ul class="goals goals-linked">' +
  GOALS.map((g, i) => i === 3
    ? "<li>" + g + '<a class="goal-ask" href="#">追问 ×' + n + "</a></li>"
    : "<li>" + g + "</li>").join("") +
  "</ul></section></div>";


/* ── BC 组合：短卡片只用页脚条；长卡片额外在右上角挂缩略入口 ── */
const cardBC = (n) =>
  '<div class="block"><section class="card card-rel">' +
  badgeC(n) +
  '<div class="lbl">本节目标</div>' + goalList() +
  '<p class="sub" style="margin-top:14px">' +
  '这是一段为了模拟「长卡片」而补的说明文字，用来展示当卡片内容很多时，' +
  '页脚条会被推到很远的下方，用户要滚很久才能看到入口。' +
  '这种情况下，右上角的缩略入口就派上用场了——它在卡片顶部，不用滚。' +
  '</p>' +
  footerB(n) + '</section></div>';

/* ── 会话切换器（追问页顶部） ── */
const switcher = (n) =>
  '<div class="conv-switch"><span class="cs-lbl">会话</span>' +
  Array.from({ length: n }, (_, i) =>
    '<a class="cs-tab' + (i === 0 ? " is-on" : "") + '" href="#">' +
    '<b>' + (i + 1) + "</b>" + ["啥是递推", "递推要「造」出来", "Wallis 公式"][i] + "</a>").join("") +
  '<a class="cs-tab cs-new" href="#">＋ 新对话</a>' +
  "</div>";

const variant = (k, title, desc, action, note) =>
  '<section class="vrow"><div class="vhead"><span class="vkey">' + k + "</span>" +
  "<div><h3>" + title + "</h3><p>" + desc + "</p></div></div>" +
  '<div class="vstage">' + action + "</div>" +
  '<p class="vnote">' + note + "</p></section>";

const html = "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"UTF-8\">" +
  '<meta name="viewport" content="width=device-width, initial-scale=1">' +
  "<title>追问入口 · 方案演示</title><style>" + CSS + "</style><style>" + DEMO_CSS + "</style>" +
  '</head><body class="xa">' +
  '<div class="pg"><header class="hd"><div class="k">ASK ENTRY</div>' +
  "<h1>卡片上的追问入口</h1>" +
  "<p>一个卡片可能对应多个追问会话，所以入口既要能进，也要能看出有几个。</p></div>" +
  '<div class="swwrap"><div class="sub-h">会话切换器（追问页顶部）</div>' + switcher(3) + "</div>" +
  variant("A", "书签延伸", "在右侧书签里加第三条「追问」，数字是会话数。",
    cardA(2), "复用现成 tray 机制，零新交互；但要点开书签才看得见，且竖排文字空间紧。") +
  variant("B", "卡片页脚条", "正文下方一条薄栏，列出每个会话。",
    cardB(3), "最容易被发现，多个会话能直接点具体某个；会占用卡片底部空间。") +
  variant("C", "右上角徽标", "一枚小徽标显示会话数，点击进列表。",
    cardC(2), "最省空间、视觉干扰最小；数字大于 9 时挤，且页面里有书签时容易撞位。") +
  variant("BC", "BC 组合（推荐）", "页脚条为主入口；长卡片额外在右上角挂缩略入口。",
    cardBC(3), "两个入口各管一件事：页脚条说清「有哪几个会话」，角标保证「不用滚也能够到」；只有长卡片才加角标，避免重复。") +
  variant("D", "句子级入口", "挂在具体某条目标后面，只对那一条追问。",
    cardD(1), "最精准、语义最强；需要一个卡片被追问多次时会出现多个入口，显得碎。") +
  "</div></body></html>";

fs.mkdirSync(path.join(ROOT, "design", "ask-entry"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "design", "ask-entry", "index.html"), html);
console.log("✔ design/ask-entry/index.html");
