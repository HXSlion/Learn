/* ============================================================
   Learn · L4 插件：无粗黑边页内 AI 伴读抽屉（AI Companion Drawer）
   - 直接读取真实 ask/*.json 数据，在学案页右侧优雅滑出（手机端底部上拉）
   - 100% 保留 6 类纸质省流卡 + 带荧光/红笔下划线的原始对话
   - 支持一键「钉回原文旁注」（持久化到 localStorage）+ 模型选择同步 LearnStore
   - 关闭 AI 伴读插件时优雅降级为直跳独立静态页 ask/<slug>.html
   ============================================================ */

import { IC } from "../core/icons.mjs";

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function askInline(t, K) {
  let out = String(t || "");
  const bag = [];
  const stash = (html) => {
    bag.push(html);
    return "\u0000" + (bag.length - 1) + "\u0000";
  };
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_, x) => stash(K(x.trim(), true)));
  out = out.replace(/\$([^$]+?)\$/g, (_, x) => stash(K(x.trim(), false)));
  out = out.replace(/`([^`]+?)`/g, (_, x) => stash("<code>" + esc(x) + "</code>"));
  out = esc(out);
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/==(.+?)==/gs, '<span class="xa-hi">$1</span>');
  out = out.replace(/\^\^(.+?)\^\^/gs, '<span class="xa-under-d">$1</span>');
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => bag[Number(i)]);
  return out;
}

function askMd(src, K) {
  const blocks = String(src || "")
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
  return blocks
    .map((b) => {
      if (/^\$\$[\s\S]+\$\$$/.test(b)) return '<div class="fx">' + K(b.slice(2, -2).trim(), true) + "</div>";
      if (/^###?\s+/.test(b)) return '<h4 class="md-h4">' + askInline(b.replace(/^###?\s+/, ""), K) + "</h4>";
      if (/^>\s+/.test(b)) {
        const body = b.split("\n").map((l) => l.replace(/^>\s?/, "")).join("\n");
        return '<blockquote class="xa-bar">' + askInline(body, K) + "</blockquote>";
      }
      if (/^(-{3,}|\*{3,})$/.test(b)) return '<hr class="xa-rule" />';
      const lines = b.split("\n");
      if (lines.every((l) => /^\s*[-*]\s+/.test(l)))
        return '<ul class="md-ul">' + lines.map((l) => "<li>" + askInline(l.replace(/^\s*[-*]\s+/, ""), K) + "</li>").join("") + "</ul>";
      if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l)))
        return '<ol class="md-ol">' + lines.map((l) => "<li>" + askInline(l.replace(/^\s*\d+[.)]\s+/, ""), K) + "</li>").join("") + "</ol>";
      return "<p>" + askInline(b, K).replace(/\n/g, "<br>") + "</p>";
    })
    .join("\n");
}

function renderCardHtml(c, idx, pinId, K) {
  const k = c.k ? `<div class="klbl">${esc(c.k)}</div>` : "";
  const t = c.t ? `<h3>${askInline(c.t, K)}</h3>` : "";
  const body = c.d ? askMd(c.d, K) : "";
  const no = `<div class="kno">${idx + 1}</div>`;
  const pinBtn = `<div class="kcard-foot"><button type="button" class="kcard-pin" data-pin-id="${esc(pinId)}">${IC("pin")} 钉回原文旁注</button></div>`;
  switch (c.type) {
    case "formula":
      return `<article class="kcard kcard-fx">${no}${k}${t}<div class="fx">${K(c.latex || "", true)}</div>${body}${pinBtn}</article>`;
    case "eq":
      return `<article class="kcard kcard-eq">${no}${k}${t}<div class="fx xa-eq" data-no="${esc(c.no || "(" + (idx + 1) + ")")}">${K(c.latex || "", true)}</div>${body}${pinBtn}</article>`;
    case "quote":
      return `<article class="xa-theorem kcard-quote">${no}${k}${t}${body}${pinBtn}</article>`;
    case "warn":
      return `<article class="kcard kcard-warn">${no}${k}${t}${body}${pinBtn}</article>`;
    case "note":
      return `<article class="kcard kcard-note">${no}${k}${t}${body}${pinBtn}<span class="xa-tape xa-tape--tl"></span></article>`;
    case "grid":
      return `<article class="kcard kcard-grid">${no}${k}${t}<div class="xa-grid"><div class="xa-grid-in">${body}</div></div>${pinBtn}</article>`;
    default:
      return `<article class="kcard">${no}${k}${t}${body}${pinBtn}</article>`;
  }
}

export const AI_COMPANION_CSS = `
.pinned-strip{margin-top:12px;display:flex;flex-direction:column;gap:8px}
.pinned-item{
  padding:9px 13px;border-radius:11px;
  background:var(--primary-bg);border:1.5px dashed var(--line);
  font-size:13px;line-height:1.65;color:var(--ink);
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  animation:lab-pop-in 240ms var(--ease-spring) both;
}
.pinned-item b{color:var(--primary-ink)}

/* ── 无粗黑边·干净纸缘滑出抽屉 ── */
body.pl-no-ask :is(button[data-open-ask],.ask-drawer,.ask-backdrop){display:none!important}
.ask-backdrop{
  position:fixed;inset:0;background:rgba(18,16,26,.40);z-index:110;
  -webkit-backdrop-filter:blur(2.5px);backdrop-filter:blur(2.5px);
  opacity:0;pointer-events:none;transition:opacity 240ms var(--ease-out);
  touch-action:none;-webkit-touch-callout:none;
}
.ask-backdrop.is-open{opacity:1;pointer-events:auto}

.ask-drawer{
  position:fixed;top:0;right:0;bottom:0;width:min(540px,95vw);z-index:115;
  background:var(--bg);color:var(--ink);
  border-left:2px solid var(--line);box-shadow:none;
  display:flex;flex-direction:column;overscroll-behavior:contain;
  transform:translateX(102%);
  transition:transform var(--dur-fold) var(--ease-fold);
}
.ask-drawer.is-open{transform:translateX(0)}
.ask-sheet-handle{display:none}

.ask-d-hd{
  padding:14px 18px 12px;border-bottom:2px solid var(--line);background:var(--lab-surface);
  display:flex;flex-direction:column;gap:9px;
}
.ask-d-row1{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.ask-d-row1 h3{margin:0;font:800 17.5px/1.3 var(--round);color:var(--ink)}
.ask-d-acts{display:flex;align-items:center;gap:6px;flex:0 0 auto}

.ask-sessions{
  display:flex;align-items:center;gap:6px;flex-wrap:nowrap;
  overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;
  padding:2px 4px 5px 2px;
}
.ask-sessions::-webkit-scrollbar{display:none}
.cs-pill{
  flex:0 0 auto;white-space:nowrap;
  display:inline-flex;align-items:center;gap:6px;padding:5px 11px 5px 6px;
  border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink);font:700 12px var(--sans);cursor:pointer;
}
.cs-pill b{
  width:17px;height:17px;border-radius:50%;display:grid;place-items:center;
  background:var(--lab-surface);font:800 11px var(--sans);color:var(--ink2);
}
.cs-pill.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .cs-pill.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.cs-pill.is-on b{background:rgba(255,255,255,.22);color:var(--on-accent)}

.ask-d-sub{
  padding:9px 18px;border-bottom:1.5px dashed var(--lab-border-soft);background:var(--lab-surface-2);
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
}
.ask-d-seg{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:10px;background:var(--lab-surface);
  --thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .ask-d-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.ask-d-seg button{border:0;border-radius:7px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:5px 10px;cursor:pointer}
.ask-d-seg button.is-on{color:var(--on-accent)}

.model-wrap{position:relative}
.model-btn{
  display:inline-flex;align-items:center;gap:6px;
  border:1.5px solid var(--line);border-radius:9px;background:var(--lab-surface);
  color:var(--ink);font:800 12px/1 var(--sans);padding:5px 10px;cursor:pointer;
}
.model-btn:hover{background:var(--primary-bg)}
.model-menu{
  position:absolute;right:0;top:calc(100% + 6px);min-width:168px;z-index:40;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:12px;
  box-shadow:4px 4px 0 var(--line);padding:5px;display:none;flex-direction:column;gap:3px;
}
.model-wrap.is-open .model-menu{display:flex;animation:lab-pop-in 180ms var(--ease-out) both}
.model-opt{
  display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;
  padding:7px 9px;border:0;border-radius:8px;background:transparent;
  color:var(--ink);font:700 12.5px var(--sans);cursor:pointer;text-align:left;
}
.model-opt:hover{background:var(--lab-surface-2)}
.model-opt.is-on{background:var(--accent-soft);color:var(--accent-deep);font-weight:800}
.xa-night .model-opt.is-on{background:var(--night-pill-bg,var(--accent-deep));color:var(--on-accent)}

.ask-d-body{flex:1;overflow-y:auto;padding:16px 18px 24px;display:flex;flex-direction:column;gap:14px}

.kcards-drawer{display:grid;grid-template-columns:1fr;gap:14px}
.kcard,.kcard-quote{
  position:relative;background:var(--lab-surface);border:2px solid var(--line);
  border-radius:var(--r);box-shadow:3px 3px 0 var(--line);padding:15px 17px 14px;
  display:flex;flex-direction:column;gap:6px;
}
.xa .kcard-quote{border:2px solid var(--accent);border-radius:var(--r);background:var(--accent-soft);box-shadow:3px 3px 0 var(--line)}
.xa.xa-night .kcard-quote{background:var(--lab-surface-2)}
.kno{position:absolute;right:12px;top:10px;font:italic 800 18px/1 var(--round);color:var(--accent-deep);opacity:.8}
.xa-night .kno{color:var(--accent)}
.klbl{font:800 11.5px var(--sans);letter-spacing:.1em;color:var(--accent);padding-right:24px}
.kcard h3,.kcard-quote h3{font:800 15.5px/1.45 var(--round);margin:0;padding-right:24px;color:var(--ink)}
.kcard p,.kcard-quote p{margin:0;font-size:13.8px;line-height:1.85;color:var(--ink2)}
.kcard strong,.kcard-quote strong{color:var(--ink)}
.kcard .fx,.kcard-quote .fx{margin:6px 0 2px;padding:10px 12px;overflow-x:auto}
.kcard .fx .katex-display{margin:0}
.kcard .md-ol,.kcard .md-ul{margin:4px 0 0;padding-left:20px;font-size:13.5px;line-height:1.8;color:var(--ink2)}
.kcard-warn{background:var(--primary-bg)}
.kcard-warn .klbl{color:var(--primary-ink)}
.xa-night .kcard-warn{background:#2A2233}
.xa-night .kcard-warn .klbl{color:#D9AE76}
.xa-night .kcard-warn p{color:#E3DAC8}
.kcard-note{background:#FFF3C6;transform:rotate(-.35deg);overflow:hidden}
.kcard-note p{color:#4A3B14}
.xa-night .kcard-note{background:#2A2333;transform:rotate(-.35deg)}
.xa-night .kcard-note p{color:#E3DAC8}
.xa-night .kcard-note h3{color:#F0E9DC}
.xa-night .kcard-note .klbl{color:#C9A97E}
.kcard-foot{display:flex;justify-content:flex-end;margin-top:4px}
.kcard-pin{
  border:1.5px solid var(--line);border-radius:8px;background:var(--lab-surface-2);
  color:var(--ink);font:800 11.5px var(--sans);padding:4px 9px;cursor:pointer;
}
.kcard-pin:hover{background:var(--primary-bg)}

.markup-legend{
  display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  padding:8px 12px;border-radius:10px;background:var(--lab-surface-2);
  border:1.5px dashed var(--lab-border-soft);font:700 12px var(--sans);color:var(--ink2);
}
.turn{margin-bottom:4px}
.turn-h{display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}
.turn .who{font:800 11.5px var(--sans);letter-spacing:.1em;color:var(--ink2)}
.turn.ai .who{color:var(--accent)}
.bubble{
  border:2px solid var(--line);border-radius:var(--r);box-shadow:2px 2px 0 var(--line);
  padding:14px 16px;font-size:14.2px;line-height:1.9;color:var(--ink);
}
.turn.me .bubble{background:var(--primary-bg)}
.turn.ai .bubble{background:var(--lab-surface)}
.bubble p{margin:0 0 11px}
.bubble p:last-child{margin-bottom:0}
.bubble .md-h4{font:800 14.5px var(--round);margin:10px 0 5px;color:var(--ink)}
.bubble .md-ul,.bubble .md-ol{margin:6px 0 8px;padding-left:20px}
.bubble .fx{margin:8px 0;overflow-x:auto}
.bubble .fx .katex-display{margin:0}
.bubble blockquote.xa-bar{margin:8px 0;padding:8px 12px;border:1.5px solid var(--lab-border-soft);border-radius:10px;background:var(--lab-surface-2);color:var(--ink2)}

.ask-d-foot{
  padding:10px 16px;border-top:2px solid var(--line);background:var(--lab-surface);
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  font:700 12px var(--sans);color:var(--ink2);
}

@media (max-width:720px){
  .ask-drawer{
    top:auto;left:0;right:0;width:100%;height:82vh;
    border-left:0;border-top:2px solid var(--line);border-radius:18px 18px 0 0;
    box-shadow:none;transform:translateY(102%);
  }
  .ask-drawer.is-open{transform:translateY(0)}
  .ask-sheet-handle{
    display:block;width:42px;height:4px;border-radius:999px;
    background:var(--lab-border-soft);margin:8px auto 0;flex:0 0 auto;
  }
  .ask-d-hd{padding-top:10px}
}
`;

export function renderAiCompanionDrawer(askPayloads, { K }) {
  if (!Array.isArray(askPayloads) || !askPayloads.length) return "";
  const compiled = askPayloads.map((item) => {
    const raw = item.data;
    const list = Array.isArray(raw.sessions) && raw.sessions.length
      ? raw.sessions
      : [{ title: raw.title, dek: raw.dek, origin: raw.origin, cards: raw.cards, turns: raw.turns }];
    return {
      slug: item.slug,
      href: item.href,
      blockIdx: raw.anchor?.block,
      anchorLabel: raw.anchor?.label || "",
      title: raw.title || item.slug,
      sessions: list.map((s, sIdx) => ({
        title: s.title || `会话 ${sIdx + 1}`,
        originHref: s.origin?.href || "",
        cards: (s.cards || []).map((c, cIdx) => ({
          id: `${item.slug}-s${sIdx}-c${cIdx}`,
          pinSummary: (c.k ? c.k + " · " : "") + String(c.t || "").replace(/\$/g, ""),
          html: renderCardHtml(c, cIdx, `${item.slug}-s${sIdx}-c${cIdx}`, K),
        })),
        turns: (s.turns || []).map((t) => ({
          who: t.who,
          tag: t.tag || "",
          html: askMd(t.text, K),
        })),
      })),
    };
  });

  const first = compiled[0];
  return `
<div class="ask-backdrop" id="ask-backdrop"></div>
<aside class="ask-drawer" id="ask-drawer" aria-label="AI 伴读追问抽屉">
  <div class="ask-sheet-handle" aria-hidden="true"></div>
  <div class="ask-d-hd">
    <div class="ask-d-row1">
      <div>
        <div class="lbl" id="ask-d-kicker" style="margin:0 0 2px">锚定卡片 · ${esc(first.anchorLabel)}</div>
        <h3 id="ask-d-title">${esc(first.title)}</h3>
      </div>
      <div class="ask-d-acts">
        <a class="lab-btn is-ghost" id="ask-full-link" href="${esc(first.href)}" style="padding:5px 9px;font-size:12px">全页 ↗</a>
        <button type="button" class="lab-btn is-ghost" id="close-ask" style="padding:5px 9px;font-size:12px">✕ 收起</button>
      </div>
    </div>
    <div class="ask-sessions" id="ask-sessions" data-drag-scroll data-scroll-fade></div>
  </div>
  <div class="ask-d-sub">
    <div class="ask-d-seg" id="ask-seg" data-slide-group>
      <button type="button" class="is-on" data-tab="cards" id="tab-cards">省流版</button>
      <button type="button" data-tab="turns" id="tab-turns">完整对话</button>
    </div>
    <div class="model-wrap" id="ask-model-wrap">
      <button type="button" class="model-btn" id="ask-model-btn" aria-haspopup="listbox" aria-expanded="false">
        <span id="ask-model-lbl">Gemini 2.5 Pro</span> ▾
      </button>
      <div class="model-menu" id="ask-model-menu" role="listbox" aria-label="选择 AI 模型">
        <button type="button" class="model-opt" data-m="DeepSeek-R1" role="option"><span>DeepSeek-R1</span><span class="m-chk"></span></button>
        <button type="button" class="model-opt is-on" data-m="Gemini 2.5 Pro" role="option"><span>Gemini 2.5 Pro</span><span class="m-chk">✓</span></button>
        <button type="button" class="model-opt" data-m="Claude 3.7 Sonnet" role="option"><span>Claude 3.7 Sonnet</span><span class="m-chk"></span></button>
      </div>
    </div>
  </div>
  <div class="ask-d-body" id="ask-d-body"></div>
  <div class="ask-d-foot">
    <span>本地离线可读 · 接入云端后支持继续追问</span>
    <a id="ask-origin-link" href="#" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:none;display:none">原始会话 ↗</a>
  </div>
</aside>
<script type="application/json" id="learn-ask-data">${JSON.stringify(compiled).replace(/</g, "\\u003c")}</script>
`;
}

export const AI_COMPANION_JS = `
(function(){
  var dataEl=document.getElementById("learn-ask-data");
  var drawer=document.getElementById("ask-drawer");
  var backdrop=document.getElementById("ask-backdrop");
  if(!dataEl || !drawer || !backdrop) return;

  var ITEMS=[];
  try{ITEMS=JSON.parse(dataEl.textContent||"[]");}catch(e){return;}
  if(!ITEMS.length) return;

  var bodyEl=document.getElementById("ask-d-body");
  var sessBar=document.getElementById("ask-sessions");
  var kickerEl=document.getElementById("ask-d-kicker");
  var titleEl=document.getElementById("ask-d-title");
  var fullLink=document.getElementById("ask-full-link");
  var originLink=document.getElementById("ask-origin-link");
  var curItemIdx=0, curSessIdx=0, curTab="cards";

  var meta=window.__LEARN_META||{};
  var PIN_KEY="learn.pins."+(meta.lessonId||location.pathname);
  var pins=[];
  try{var sp=JSON.parse(localStorage.getItem(PIN_KEY)||"[]");if(Array.isArray(sp)) pins=sp;}catch(e){}
  function savePins(){try{localStorage.setItem(PIN_KEY,JSON.stringify(pins));}catch(e){}}

  function askEnabled(){return window.LearnStore?.getPlugins?.()?.ask!==false;}
  function renderPinnedOnCards(){
    document.querySelectorAll(".pinned-strip").forEach(function(s){s.remove();});
    if(!askEnabled()) return;
    var byBlock={};
    pins.forEach(function(p){
      if(!byBlock[p.blockIdx]) byBlock[p.blockIdx]=[];
      byBlock[p.blockIdx].push(p);
    });
    Object.keys(byBlock).forEach(function(bi){
      var card=document.querySelector('.edge-unit[data-idx="'+bi+'"] .ear-host, [data-card-idx="'+bi+'"] .card');
      if(!card) return;
      var strip=document.createElement("div");
      strip.className="pinned-strip";
      strip.innerHTML=byBlock[bi].map(function(p){
        return '<div class="pinned-item"><div><b>'+window.__labIcon("pin")+' 伴读钉选：</b>'+p.summary+'</div><button type="button" class="kcard-pin" data-unpin-id="'+p.id+'">移除</button></div>';
      }).join("");
      card.appendChild(strip);
    });
    document.querySelectorAll("[data-pin-id]").forEach(function(btn){
      var pinned=pins.some(function(p){return p.id===btn.getAttribute("data-pin-id");});
      btn.innerHTML=pinned?"✓ 已钉回原文":(window.__labIcon("pin")+" 钉回原文旁注");
    });
  }
  document.addEventListener("click",function(e){
    var u=e.target.closest&&e.target.closest("[data-unpin-id]");
    if(!u || !askEnabled()) return;
    var pid=u.getAttribute("data-unpin-id");
    pins=pins.filter(function(p){return p.id!==pid;});
    savePins();
    renderPinnedOnCards();
  });

  /* 模型选择器同步 LearnStore */
  var modelWrap=document.getElementById("ask-model-wrap");
  var modelBtn=document.getElementById("ask-model-btn");
  var modelMenu=document.getElementById("ask-model-menu");
  var modelLbl=document.getElementById("ask-model-lbl");
  function setModel(val){
    modelLbl.textContent=val;
    modelMenu.querySelectorAll(".model-opt").forEach(function(o){
      var on=o.getAttribute("data-m")===val;
      o.classList.toggle("is-on",on);
      o.querySelector(".m-chk").textContent=on?"✓":"";
    });
  }
  if(window.LearnStore) setModel(window.LearnStore.getAiModel());
  modelBtn.addEventListener("click",function(e){
    e.stopPropagation();
    var open=modelWrap.classList.toggle("is-open");
    modelBtn.setAttribute("aria-expanded",open?"true":"false");
  });
  modelMenu.addEventListener("click",function(e){
    var o=e.target.closest&&e.target.closest(".model-opt");
    if(!o) return;
    var v=o.getAttribute("data-m");
    setModel(v);
    if(window.LearnStore) window.LearnStore.setAiModel(v);
    modelWrap.classList.remove("is-open");
    modelBtn.setAttribute("aria-expanded","false");
  });
  document.addEventListener("click",function(e){
    if(modelWrap.classList.contains("is-open") && !modelWrap.contains(e.target)){
      modelWrap.classList.remove("is-open");
      modelBtn.setAttribute("aria-expanded","false");
    }
  });

  function renderDrawer(){
    var item=ITEMS[curItemIdx]||ITEMS[0];
    var sess=item.sessions[curSessIdx]||item.sessions[0];
    kickerEl.textContent="锚定卡片 · "+(item.anchorLabel||"本节");
    titleEl.textContent=item.title;
    fullLink.setAttribute("href",item.href);
    if(sess.originHref){
      originLink.setAttribute("href",sess.originHref);
      originLink.style.display="inline";
    }else{
      originLink.style.display="none";
    }

    sessBar.innerHTML=item.sessions.map(function(s,i){
      return '<button type="button" class="cs-pill'+(i===curSessIdx?" is-on":"")+'" data-si="'+i+'"><b>'+(i+1)+'</b>'+s.title+'</button>';
    }).join("");

    var rounds=sess.turns.filter(function(t){return t.who==="me";}).length;
    document.getElementById("tab-cards").textContent="省流版 ("+sess.cards.length+")";
    document.getElementById("tab-turns").textContent="完整对话 ("+rounds+" 轮)";

    if(curTab==="cards"){
      bodyEl.innerHTML='<div class="kcards-drawer">'+sess.cards.map(function(c){return c.html;}).join("")+'</div>';
      bodyEl.querySelectorAll("[data-pin-id]").forEach(function(btn){
        if(pins.some(function(p){return p.id===btn.getAttribute("data-pin-id");})) btn.textContent="✓ 已钉回原文";
      });
    }else{
      var legend='<div class="markup-legend"><span>标注图例：</span><strong>粗体重点</strong><span class="xa-hi">荧光高亮</span><span class="xa-under-d">红笔下划线</span></div>';
      var turnsHtml=sess.turns.map(function(t){
        var isAi=t.who==="ai";
        return '<article class="turn '+(isAi?"ai":"me")+'">'+
          '<div class="turn-h"><span class="who">'+(isAi?"AI":"我")+'</span>'+(t.tag?'<span class="xa-chip"><i></i>'+t.tag+'</span>':'')+'</div>'+
          '<div class="bubble">'+t.html+'</div></article>';
      }).join("");
      bodyEl.innerHTML=legend+turnsHtml;
    }
  }

  var isDrawerOpen=false;
  function openAsk(slug, sessIdx){
    if(!askEnabled()) return;
    if(slug){
      var found=ITEMS.findIndex(function(x){return x.slug===slug;});
      if(found>=0) curItemIdx=found;
    }
    curSessIdx=sessIdx||0;
    if(!isDrawerOpen){
      isDrawerOpen=true;
      if(window.__labLockScroll) window.__labLockScroll(true);
    }
    drawer.classList.add("is-open");
    backdrop.classList.add("is-open");
    renderDrawer();
    setTimeout(function(){
      var on=document.querySelector("#ask-seg button.is-on");
      if(on && window.__labSyncSlider) window.__labSyncSlider(on);
    },50);
  }
  function closeAsk(){
    if(!isDrawerOpen) return;
    isDrawerOpen=false;
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    if(window.__labLockScroll) window.__labLockScroll(false);
  }

  function syncAsk(){
    var enabled=askEnabled();
    document.body.classList.toggle("pl-no-ask",!enabled);
    document.querySelectorAll("button[data-open-ask]").forEach(function(btn){btn.disabled=!enabled;});
    if(!enabled) closeAsk();
    renderPinnedOnCards();
  }
  window.addEventListener("learn:plugins",syncAsk,true);
  window.addEventListener("storage",function(e){if(!e.key || e.key==="learn-plugins-v1") syncAsk();});
  window.addEventListener("pageshow",syncAsk);
  syncAsk();

  document.getElementById("close-ask").addEventListener("click",closeAsk);
  backdrop.addEventListener("click",closeAsk);
  backdrop.addEventListener("touchmove",function(e){e.preventDefault();},{passive:false});
  document.addEventListener("keydown",function(e){if(e.key==="Escape" && isDrawerOpen) closeAsk();});

  sessBar.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-si]");
    if(b){curSessIdx=Number(b.getAttribute("data-si"));renderDrawer();}
  });
  document.getElementById("ask-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-tab]");
    if(!b) return;
    curTab=b.getAttribute("data-tab");
    document.querySelectorAll("#ask-seg button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    renderDrawer();
  });

  bodyEl.addEventListener("click",function(e){
    var pinBtn=e.target.closest&&e.target.closest("[data-pin-id]");
    if(!pinBtn || !askEnabled()) return;
    var pid=pinBtn.getAttribute("data-pin-id");
    var item=ITEMS[curItemIdx]||ITEMS[0];
    if(pins.some(function(p){return p.id===pid;})){
      if(window.__labToast) window.__labToast("这张省流卡已经钉在原文下了");
      return;
    }
    var found=null;
    item.sessions.forEach(function(s){s.cards.forEach(function(c){if(c.id===pid) found=c;});});
    if(found){
      pins.push({id:pid,blockIdx:item.blockIdx,summary:found.pinSummary});
      savePins();
      renderPinnedOnCards();
      if(window.__labBurst) window.__labBurst(pinBtn,6);
      if(window.__labToast) window.__labToast("已钉回原文下方 ✓");
    }
  });

  /* 拦截本页追问入口：AI 伴读开启时无刷新滑出抽屉；关闭时回落为独立静态页 */
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest(".ask-foot-bar a, .ask-badge, [data-open-ask]");
    if(!a || !askEnabled()) return;
    e.preventDefault();
    var slug=a.getAttribute("data-ask-slug")||ITEMS[0].slug;
    var si=Number(a.getAttribute("data-ask-sess")||"0")||0;
    openAsk(slug,si);
  });
})();
`;
