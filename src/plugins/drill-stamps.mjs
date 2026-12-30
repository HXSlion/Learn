/* ============================================================
   Learn Plugin · 自测三态印章 + FLIP 筛选（L2）
   - 自动升级每个 drill 块：三态印章（已掌握 / 再刷 / 踩坑）+ 筛选滑动胶囊
   - 持久化至 localStorage（learn.drills.v1），实时同步右栏自测掌握统计
   ============================================================ */

import { ERROR_TAGS } from "../core/archetypes.mjs";

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const plainSnippet = (s) =>
  String(s || "")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/\$([^$]+)\$/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 110);

export const DRILL_STAMPS_CSS = `
.drill-head{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:12px;
}
.drill-filters{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);box-shadow:2px 2px 0 var(--line);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .drill-filters{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.drill-filters button{
  border:0;background:transparent;border-radius:8px;
  color:var(--ink2);font:800 12px var(--sans);padding:5px 11px;cursor:pointer;
  transition:color var(--dur-fast);
}
.drill-filters button.is-on{color:var(--on-accent)}

.drill-meter{
  display:flex;height:12px;border:2px solid var(--line);border-radius:999px;
  overflow:hidden;background:var(--lab-surface-2);margin-bottom:14px;
}
.dm-ok,.dm-fuzzy,.dm-pit{transition:width var(--dur-spring) var(--ease-spring)}
.dm-ok{background:var(--accent)}
.dm-fuzzy{background:var(--primary)}
.dm-pit{background:var(--xa-mark)}

.drill-item{
  position:relative;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface-2);padding:14px 16px 12px;margin-bottom:12px;
  transition:border-color var(--dur-mid),background var(--dur-mid);
}
.drill-item:last-child{margin-bottom:0}
.drill-item[data-state="ok"]{border-color:var(--accent);background:var(--lab-surface);padding-bottom:34px}
.drill-item[data-state="fuzzy"]{border-color:var(--primary);background:var(--lab-surface);padding-bottom:34px}
.drill-item[data-state="pit"]{border-color:var(--xa-mark);background:var(--primary-bg);padding-bottom:34px}
.drill-item.is-hidden{display:none}
.drill-row{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}
.drill-q{font-size:1em;line-height:1.95;flex:1;min-width:200px}
.drill-stem{margin:0}
.drill-zh-wrap{margin-top:6px}
.drill-zh-btn{
  display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);color:var(--ink2);
  font:700 12px/1.3 var(--sans);cursor:pointer;-webkit-user-select:none;user-select:none;
  transition:border-color var(--dur-fast),background var(--dur-fast),color var(--dur-fast);
}
.drill-zh-btn:hover,.drill-zh-btn.is-open{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.drill-zh-pad{
  margin-top:6px;padding:8px 12px;border-radius:10px;
  border:1.5px dashed var(--lab-border-soft);background:var(--lab-surface-2);
  font-size:13.2px;line-height:1.72;color:var(--ink2);
}
.drill-opts{display:flex;flex-direction:column;gap:7px;margin:10px 0 4px}
.drill-opt{
  display:flex;align-items:flex-start;gap:10px;width:100%;text-align:left;
  padding:9px 12px;border-radius:11px;border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface);color:var(--ink);font:600 14px/1.65 var(--sans);
  cursor:pointer;transition:border-color var(--dur-fast),background var(--dur-fast);
}
.drill-opt:hover{border-color:var(--accent);background:color-mix(in srgb,var(--accent-soft) 50%,var(--lab-surface))}
.drill-opt.is-picked{border-color:var(--accent);background:var(--accent-soft)}
.drill-opt.is-right{border-color:var(--accent);background:var(--accent-soft)}
.drill-opt.is-wrong{border-color:var(--xa-mark);background:var(--primary-bg)}
.drill-opt-k{
  flex:0 0 auto;width:22px;height:22px;border-radius:50%;
  display:grid;place-items:center;font:800 12px ui-monospace,monospace;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);color:var(--ink);
}
.drill-opt.is-right .drill-opt-k{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.drill-opt.is-wrong .drill-opt-k{background:var(--xa-mark);border-color:var(--xa-mark);color:#fff}
.drill-opt-fb{margin:4px 0 0;font:700 12.5px/1.5 var(--sans);min-height:0}
.drill-opt-fb.is-ok{color:var(--accent)}
.drill-opt-fb.is-bad{color:var(--xa-mark)}
.stamp-group{display:flex;gap:5px;flex:0 0 auto;flex-wrap:wrap}
.stamp-btn{
  padding:5px 9px;border:2px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 11.5px var(--sans);cursor:pointer;
}
.stamp-btn:hover{transform:translateY(-1.5px);color:var(--ink);box-shadow:0 2px 0 var(--line)}
.stamp-btn[data-val="ok"].is-on{background:var(--accent);color:var(--on-accent)}
.stamp-btn[data-val="fuzzy"].is-on{background:var(--primary);color:var(--on-primary,#fff)}
.stamp-btn[data-val="pit"].is-on{background:var(--xa-mark);color:#fff}
.xa-night .stamp-btn[data-val="ok"].is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}
.xa-night .stamp-btn[data-val="pit"].is-on{background:#C87D28;color:#12101A}
@media (max-width:720px){
  .stamp-group{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  .stamp-btn{min-height:34px;padding:6px 4px;display:inline-flex;align-items:center;justify-content:center;text-align:center}
}

.drill-stamp-seal{
  position:absolute;right:14px;bottom:9px;pointer-events:none;
  font:800 11px/1 var(--sans);letter-spacing:.14em;padding:3px 7px;
  border:2px solid currentColor;border-radius:6px;transform:rotate(-5deg);opacity:0;
}
.drill-stamp-seal:empty,
.drill-item[data-state="none"] .drill-stamp-seal{display:none!important;animation:none!important}
.drill-item[data-state="ok"] .drill-stamp-seal{color:var(--accent);opacity:.9}
.drill-item[data-state="fuzzy"] .drill-stamp-seal{color:var(--primary-ink);opacity:.92}
.drill-item[data-state="pit"] .drill-stamp-seal{color:var(--xa-mark);opacity:.96}
.drill-stamp-seal.is-slamming{animation:lab-stamp-pop 340ms var(--ease-out) both}

/* 核对答案：与多问一句 / 关键术语夹注统一折展外观，彻底消除虚线+硬影底部重叠 */
.drill-ans-fold{
  margin-top:10px;border-radius:12px;
  background:var(--lab-surface);
  box-shadow:inset 0 0 0 1.5px var(--lab-border-soft);
  transition:box-shadow var(--dur-mid) var(--ease-out),background-color var(--dur-mid) var(--ease-out);
}
.drill-ans-fold:hover{
  box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 44%,var(--lab-border-soft));
}
.drill-ans-fold.is-open{
  box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--accent) 36%,var(--lab-border-soft));
}
.drill-ans-btn{
  width:100%;text-align:left;border:0;background:transparent;cursor:pointer;
  display:flex;align-items:center;gap:9px;padding:9px 14px;min-height:40px;
  font:700 13.5px/1.45 var(--sans);color:var(--ink);
  -webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;
}
.drill-ans-dot{
  width:7px;height:7px;border-radius:50%;background:var(--accent);flex:0 0 auto;opacity:.78;
  transition:opacity var(--dur-fast) var(--ease-out),transform var(--dur-spring) var(--ease-spring);
}
.drill-ans-fold.is-open > .drill-ans-btn .drill-ans-dot{opacity:1;transform:scale(1.18)}
.drill-ans-lbl{flex:1;min-width:0}
.drill-ans-state{
  flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;
  font:700 12px/1 var(--sans);color:var(--ink2);padding:2px 6px;border-radius:6px;
  transition:color var(--dur-fast) var(--ease-out),background-color var(--dur-fast) var(--ease-out);
}
.drill-ans-fold:hover > .drill-ans-btn .drill-ans-state{color:var(--ink);background:var(--lab-surface-2)}
.drill-ans-plus{display:inline-block;position:relative;width:8px;height:8px;flex:0 0 auto}
.drill-ans-plus::before,.drill-ans-plus::after{
  content:"";position:absolute;left:0;top:3.5px;width:8px;height:1.5px;
  background:currentColor;border-radius:2px;
  transition:transform var(--dur-spring) var(--ease-spring),opacity var(--dur-fast) var(--ease-out);
}
.drill-ans-plus::after{transform:rotate(90deg)}
.drill-ans-fold.is-open > .drill-ans-btn .drill-ans-plus::after{transform:rotate(0deg);opacity:0}
.drill-ans-body > .smooth-fold-in{padding:0}
.drill-ans-pad{
  padding:2px 15px 13px 30px;font-size:.94em;line-height:var(--read-lh,1.88);color:var(--ink);
  opacity:0;transform:translate3d(0,-4px,0);
  transition:opacity 200ms var(--ease-out),transform var(--dur-mid) var(--ease-fold);
}
.drill-ans-fold.is-open > .drill-ans-body > .smooth-fold-in > .drill-ans-pad{
  opacity:1;transform:translate3d(0,0,0);
  transition:opacity 240ms var(--ease-out) 45ms,transform var(--dur-fold) var(--ease-fold) 20ms;
}
.drill-ans-pad p{margin:4px 0}
.drill-ans-pad p:first-child{margin-top:0}
.drill-ans-pad p:last-child{margin-bottom:0}
.drill-empty{
  padding:16px;text-align:center;font:700 13px var(--sans);color:var(--ink2);
  border:1.5px dashed var(--lab-border-soft);border-radius:12px;display:none;
}
.drill-empty.is-show{display:block;animation:lab-swap-in var(--dur-swap,200ms) var(--ease-apple) both}
.err-tag-fold{margin-top:0}
.err-tag-fold.is-open{margin-top:8px}
.err-tag-bar{
  display:flex;align-items:center;gap:6px;flex-wrap:wrap;
  padding:7px 10px;border:1.5px dashed var(--lab-border-soft);border-radius:10px;
  background:var(--lab-surface);
}
.err-tag-lbl{font:800 11px var(--sans);color:var(--ink2);margin-right:2px}
.err-tag-btn{
  padding:4px 9px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink2);font:800 11px/1.1 var(--sans);
  cursor:pointer;-webkit-user-select:none;user-select:none;
  transition:background var(--dur-fast),color var(--dur-fast),transform var(--dur-fast);
}
.err-tag-btn:hover{background:var(--primary-bg);color:var(--ink)}
.err-tag-btn.is-on{background:var(--xa-mark);border-color:var(--line);color:#fff}
.xa-night .err-tag-btn.is-on{background:#C87D28;border-color:var(--line);color:#12101A}
.err-note-in{
  flex:1 1 200px;min-width:160px;padding:4px 9px;border:1.5px solid var(--lab-border-soft);
  border-radius:8px;background:var(--bg);color:var(--ink);font:600 12px var(--sans);
}
.err-note-in:focus{outline:none;border-color:var(--accent)}
`;

function splitMcqItem(it) {
  if (Array.isArray(it.choices) && it.choices.length >= 2) {
    return {
      stem: String(it.q || ""),
      choices: it.choices.map((c, idx) =>
        typeof c === "string"
          ? { key: String.fromCharCode(65 + idx), text: c.replace(/^[A-E]\.\s*/, "") }
          : { key: c.key || String.fromCharCode(65 + idx), text: c.text || "" }
      ),
      ansIdx: typeof it.answerIdx === "number" ? it.answerIdx : -1,
    };
  }
  const raw = String(it.q || "");
  const mStart = raw.match(/\nA\.\s+/);
  if (!mStart) return { stem: raw, choices: [], ansIdx: -1 };
  const stem = raw.slice(0, mStart.index).trim();
  const tail = raw.slice(mStart.index + 1).trim();
  const parts = tail.split(/(?:\n|\s{2,})(?=[A-E]\.\s+)/).map((s) => s.trim()).filter(Boolean);
  const choices = [];
  for (const p of parts) {
    const mp = p.match(/^([A-E])\.\s+([\s\S]+)$/);
    if (mp) choices.push({ key: mp[1], text: mp[2].trim() });
  }
  if (choices.length < 2) return { stem: raw, choices: [], ansIdx: -1 };
  let ansIdx = -1;
  const ma = String(it.a || "").match(/选\s*([A-E])\b/);
  if (ma) ansIdx = choices.findIndex((c) => c.key === ma[1]);
  return { stem, choices, ansIdx };
}

export function renderDrillBlock(b, drillBlockIdx, { rich, hrich }) {
  const items = Array.isArray(b.items) ? b.items : [];
  return `<section class="card" data-drill-card="${drillBlockIdx}">
      <div class="drill-head">
        <div>
          <div class="lbl" style="margin-bottom:4px">${rich(b.label || "自测")}</div>
          ${b.title ? `<h2 style="margin:0">${hrich(b.title)}</h2>` : ""}
        </div>
        <div class="drill-filters" data-slide-group data-slide-inset="0" role="group" aria-label="筛选自测题">
          <button type="button" class="is-on" data-dfilter="all">全部 (${items.length})</button>
          <button type="button" data-dfilter="todo">未独立做通</button>
          <button type="button" data-dfilter="pit">仅卡死/错解</button>
        </div>
      </div>
      ${b.text ? `<p class="sub" style="margin-bottom:12px">${rich(b.text)}</p>` : ""}
      <div class="drill-meter" aria-label="自测掌握分布">
        <div class="dm-ok" style="width:0%"></div>
        <div class="dm-fuzzy" style="width:0%"></div>
        <div class="dm-pit" style="width:0%"></div>
      </div>
      <div class="drill-list">
        ${items
          .map((it, i) => {
            const parsed = splitMcqItem(it);
            const optsHtml = parsed.choices.length
              ? `<div class="drill-opts" data-drill-opts data-ans-idx="${parsed.ansIdx}" role="group" aria-label="选择题选项">
                  ${parsed.choices
                    .map(
                      (c, ci) => `<button type="button" class="drill-opt" data-opt-idx="${ci}" data-press>
                        <span class="drill-opt-k">${esc(c.key)}</span>
                        <span>${rich(c.text)}</span>
                      </button>`
                    )
                    .join("")}
                  <div class="drill-opt-fb" data-opt-fb aria-live="polite"></div>
                </div>`
              : "";
            return `<article class="drill-item" data-drill="d-${drillBlockIdx}-${i}" data-qplain="${esc(plainSnippet(parsed.stem))}" data-state="none">
          <div class="drill-row">
            <div class="drill-q">
              <div class="drill-stem"><b>${i + 1}.</b> ${rich(parsed.stem)}</div>
              ${it.qZh ? `<div class="drill-zh-wrap" data-drill-zh>
                <button type="button" class="drill-zh-btn" data-drill-zh-btn aria-expanded="false">中文题意</button>
                <div class="smooth-fold drill-zh-fold" data-drill-zh-fold>
                  <div class="smooth-fold-in"><div class="drill-zh-pad">${rich(it.qZh)}</div></div>
                </div>
              </div>` : ""}
            </div>
            <div class="stamp-group" role="group" aria-label="解题过程判定">
              <button type="button" class="stamp-btn" data-val="ok">✓ 独立做通</button>
              <button type="button" class="stamp-btn" data-val="fuzzy">△ 看提示/卡步</button>
              <button type="button" class="stamp-btn" data-val="pit">✕ 卡死/错解</button>
            </div>
          </div>
          ${optsHtml}
          <div class="smooth-fold is-pop err-tag-fold" data-err-fold>
            <div class="smooth-fold-in">
              <div class="err-tag-bar" role="group" aria-label="记录错因与一句话教训">
                <span class="err-tag-lbl">错因：</span>
                ${ERROR_TAGS.map((tg) => `<button type="button" class="err-tag-btn" data-etag="${tg.id}">${tg.label}</button>`).join("")}
                <input type="text" class="err-note-in" data-err-note placeholder="选填一句话教训（如：看到某信号先查某前提）…" maxlength="120">
              </div>
            </div>
          </div>
          <div class="drill-ans-fold" data-drill-ans>
            <button type="button" class="drill-ans-btn" data-drill-ans-btn aria-expanded="false">
              <span class="drill-ans-dot" aria-hidden="true"></span>
              <span class="drill-ans-lbl">核对答案</span>
              <span class="drill-ans-state"><span data-drill-ans-lbl>展开</span><i class="drill-ans-plus" aria-hidden="true"></i></span>
            </button>
            <div class="smooth-fold drill-ans-body" data-drill-ans-body>
              <div class="smooth-fold-in">
                <div class="drill-ans-pad">${rich(it.a)}</div>
              </div>
            </div>
          </div>
          <span class="drill-stamp-seal" aria-hidden="true"></span>
        </article>`;
          })
          .join("")}
        <div class="drill-empty">当前筛选下没有题目，点「全部」查看全部自测。</div>
      </div>
    </section>`;
}

export const DRILL_STAMPS_JS = `
(function(){
  var DKEY="learn.drills.v1";
  var META=window.__LEARN_META||{};
  var LESSON_ID=META.lessonId||location.pathname;
  var LABELS={ok:"独立做通",fuzzy:"看提示/卡步",pit:"卡死/错解"};
  var all={};
  try{all=JSON.parse(localStorage.getItem(DKEY)||"{}")||{};}catch(e){}
  if(!all[LESSON_ID]) all[LESSON_ID]={};
  var saved=all[LESSON_ID];

  function ledgerKey(drillId){return LESSON_ID+"::"+drillId;}
  function persist(){try{localStorage.setItem(DKEY,JSON.stringify(all));}catch(e){}}
  function syncToLedger(el, drillId, st, etag, keepSchedule, takeaway){
    if(!window.LearnStore || !window.LearnStore.upsertLedger) return;
    var key=ledgerKey(drillId);
    if(!st || st==="none"){
      window.LearnStore.removeLedger(key);
      return;
    }
    var payload={
      key:key,
      courseId:META.courseId||"",
      courseTitle:META.course||"",
      lessonId:LESSON_ID,
      drillId:drillId,
      secId:META.secId||"",
      secTitle:META.section||"",
      skillId:(META.courseId||"")+"/"+(META.secId||""),
      skillTitle:META.section?("§"+META.section):"综合考点",
      href:META.href||"",
      kind:"drill",
      qPlain:el.getAttribute("data-qplain")||"",
      state:st,
      keepSchedule:!!keepSchedule
    };
    if(etag!==undefined) payload.errorTag=etag;
    if(takeaway!==undefined) payload.takeaway=takeaway;
    window.LearnStore.upsertLedger(payload);
  }
  function getRecFor(drillId){
    if(!window.LearnStore || !window.LearnStore.getLedger) return null;
    return window.LearnStore.getLedger()[ledgerKey(drillId)]||null;
  }

  /* 首次打开时把旧版 learn.drills.v1 历史盖章无缝补录进统一薄弱点账本 */
  (function hydrateLegacy(){
    if(!window.LearnStore || !window.LearnStore.getLedger) return;
    var curMap=window.LearnStore.getLedger();
    document.querySelectorAll("[data-drill]").forEach(function(el){
      var id=el.getAttribute("data-drill");
      var k=ledgerKey(id);
      if(curMap[k] && curMap[k].state && curMap[k].state!=="none"){
        saved[id]=curMap[k].state;
      }else if(saved[id] && saved[id]!=="none"){
        syncToLedger(el,id,saved[id],"",true);
      }
    });
    persist();
  })();

  function syncRailSummary(){
    var items=[].slice.call(document.querySelectorAll("[data-drill]"));
    var ok=0, pit=0;
    items.forEach(function(el){
      var st=saved[el.getAttribute("data-drill")]||"none";
      if(st==="ok") ok++;
      if(st==="pit") pit++;
    });
    var okEl=document.getElementById("rail-drill-ok");
    var pitEl=document.getElementById("rail-drill-pit");
    if(okEl) okEl.textContent=ok+" / "+items.length;
    if(pitEl) pitEl.textContent=String(pit);
  }

  document.querySelectorAll("[data-drill-card]").forEach(function(card){
    var filter="all";
    var items=[].slice.call(card.querySelectorAll("[data-drill]"));
    var emptyEl=card.querySelector(".drill-empty");
    var okBar=card.querySelector(".dm-ok");
    var fzBar=card.querySelector(".dm-fuzzy");
    var ptBar=card.querySelector(".dm-pit");

    function render(useFlip, slamEl){
      var apply=function(){
        var c={ok:0,fuzzy:0,pit:0,none:0}, vis=0;
        items.forEach(function(el){
          var id=el.getAttribute("data-drill");
          var st=saved[id]||"none";
          c[st]++;
          el.setAttribute("data-state",st);
          var seal=el.querySelector(".drill-stamp-seal");
          if(seal){
            seal.textContent=LABELS[st]||"";
            if(st==="none"){
              seal.classList.remove("is-slamming");
            }else if(slamEl===el){
              seal.classList.remove("is-slamming");void seal.offsetWidth;seal.classList.add("is-slamming");
            }
          }
          el.querySelectorAll(".stamp-btn").forEach(function(b){
            b.classList.toggle("is-on",b.getAttribute("data-val")===st);
          });
          var ef=el.querySelector("[data-err-fold]");
          if(ef){
            var showTags=(st==="pit" || st==="fuzzy");
            ef.classList.toggle("is-open",showTags);
            var rec=getRecFor(id);
            var curTag=(rec&&rec.errorTag)||"";
            ef.querySelectorAll(".err-tag-btn").forEach(function(tb){
              tb.classList.toggle("is-on",tb.getAttribute("data-etag")===curTag);
            });
            var ni=ef.querySelector("[data-err-note]");
            if(ni && document.activeElement!==ni) ni.value=(rec&&rec.takeaway)||"";
          }
          var hide=(filter==="todo" && st==="ok") || (filter==="pit" && st!=="pit");
          el.classList.toggle("is-hidden",hide);
          if(!hide) vis++;
        });
        var total=items.length||1;
        if(okBar) okBar.style.width=(c.ok/total*100)+"%";
        if(fzBar) fzBar.style.width=(c.fuzzy/total*100)+"%";
        if(ptBar) ptBar.style.width=(c.pit/total*100)+"%";
        if(emptyEl) emptyEl.classList.toggle("is-show",vis===0);
        syncRailSummary();
      };
      if(useFlip && window.__labFlip) window.__labFlip(items,apply);
      else apply();
    }

    items.forEach(function(el){
      var id=el.getAttribute("data-drill");
      el.querySelectorAll(".stamp-btn").forEach(function(b){
        b.addEventListener("click",function(){
          var rect=b.getBoundingClientRect();
          var v=b.getAttribute("data-val");
          saved[id]=(saved[id]===v)?"none":v;
          persist();
          syncToLedger(el,id,saved[id],saved[id]==="ok"?"":undefined,false);
          render(filter!=="all",el);
          if(saved[id]!=="none"){
            if(window.__learnToast) window.__learnToast("已盖章："+LABELS[saved[id]]);
            if(saved[id]==="ok" && window.__labBurst){
              window.__labBurst(rect.left+rect.width/2,rect.top+rect.height/2);
            }
          }
        });
      });
      el.querySelectorAll(".err-tag-btn").forEach(function(tb){
        tb.addEventListener("click",function(){
          var tg=tb.getAttribute("data-etag");
          var rec=getRecFor(id);
          var cur=(rec&&rec.errorTag)||"";
          var next=(cur===tg)?"":tg;
          syncToLedger(el,id,saved[id]||"pit",next,true);
          render(false,null);
          if(window.__learnToast) window.__learnToast(next?("已记录错因："+tb.textContent):"已取消错因标签");
        });
      });
      var noteIn=el.querySelector("[data-err-note]");
      if(noteIn){
        noteIn.addEventListener("change",function(){
          syncToLedger(el,id,saved[id]||"pit",undefined,true,noteIn.value.trim());
          if(noteIn.value.trim() && window.__learnToast) window.__learnToast("已保存一句话教训");
        });
      }
      var optsWrap=el.querySelector("[data-drill-opts]");
      if(optsWrap){
        var ansIdx=Number(optsWrap.getAttribute("data-ans-idx"));
        var fb=optsWrap.querySelector("[data-opt-fb]");
        var optBtns=Array.prototype.slice.call(optsWrap.querySelectorAll(".drill-opt"));
        optBtns.forEach(function(ob, oi){
          ob.addEventListener("click",function(){
            optBtns.forEach(function(x){x.classList.remove("is-picked","is-right","is-wrong");});
            if(ansIdx>=0){
              var ok=(oi===ansIdx);
              ob.classList.add(ok?"is-right":"is-wrong");
              if(!ok && optBtns[ansIdx]) optBtns[ansIdx].classList.add("is-right");
              if(fb){
                fb.className="drill-opt-fb "+(ok?"is-ok":"is-bad");
                fb.textContent=ok?"✓ 选对了！可展开下方解析核对关键踩分点。":"✕ 选岔了，已标出正确选项，建议展开下方解析看原因。";
              }
              if(ok && window.__labBurst){
                var rc=ob.getBoundingClientRect();
                window.__labBurst(rc.left+rc.width/2,rc.top+rc.height/2);
              }
            }else{
              ob.classList.add("is-picked");
              if(fb){
                fb.className="drill-opt-fb";
                fb.textContent="已标记所选，展开下方「核对答案」验证。";
              }
            }
          });
        });
      }
      var zhWrap=el.querySelector("[data-drill-zh]");
      var zhBtn=el.querySelector("[data-drill-zh-btn]");
      if(zhWrap && zhBtn){
        zhBtn.addEventListener("click",function(){
          var fold=zhWrap.querySelector("[data-drill-zh-fold]");
          var next=!zhBtn.classList.contains("is-open");
          zhBtn.classList.toggle("is-open",next);
          if(fold) fold.classList.toggle("is-open",next);
          zhBtn.setAttribute("aria-expanded",next?"true":"false");
          zhBtn.textContent=next?"收起中文":"中文题意";
        });
      }
      var ansWrap=el.querySelector("[data-drill-ans]");
      var ansBtn=el.querySelector("[data-drill-ans-btn]");
      if(ansWrap && ansBtn){
        ansBtn.addEventListener("click",function(){
          var next=!ansWrap.classList.contains("is-open");
          ansWrap.classList.toggle("is-open",next);
          var bd=ansWrap.querySelector("[data-drill-ans-body]");
          var lb=ansWrap.querySelector("[data-drill-ans-lbl]");
          if(bd) bd.classList.toggle("is-open",next);
          ansBtn.setAttribute("aria-expanded",next?"true":"false");
          if(lb) lb.textContent=next?"收起":"展开";
        });
      }
      var sealEl=el.querySelector(".drill-stamp-seal");
      if(sealEl){
        sealEl.addEventListener("animationend",function(){
          sealEl.classList.remove("is-slamming");
        });
      }
    });

    card.querySelectorAll("[data-dfilter]").forEach(function(btn){
      btn.addEventListener("click",function(){
        filter=btn.getAttribute("data-dfilter");
        card.querySelectorAll("[data-dfilter]").forEach(function(x){x.classList.toggle("is-on",x===btn);});
        if(window.__labSyncSlider) window.__labSyncSlider(btn);
        render(true,null);
      });
    });
    render(false,null);
  });
})();
`;
