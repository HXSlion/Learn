/* ============================================================
   Learn Plugin · 显性折页纸耳工具栏 + @container 自适应页边批注（L1/L2）
   - 取代旧版隐藏滑轨 reveal.css / reveal.js，彻底消除桌面/手机误触与探出溢出
   - 100% 兼容主站 learn.copyCfg 复制模板（带 file:// 剪贴板兜底弹窗）
   - 页边批注按「课程/节/块」持久化至 localStorage（learn.notes.v1）
   ============================================================ */

import { IC } from "../core/icons.mjs";

export const EDGE_EAR_CSS = `
.edge-unit{
  container-type:inline-size;
  container-name:lesson-card;
  margin-bottom:24px;
}
.edge-grid{
  display:grid;
  grid-template-columns:minmax(0,1fr);
  gap:14px;
  align-items:start;
}
.edge-unit.has-margin .edge-grid{
  gap:16px;
}
@container lesson-card (min-width:780px){
  .edge-unit.has-margin .edge-grid{
    grid-template-columns:minmax(0,1fr) 232px;
    gap:22px;
  }
}

.ear-host{
  position:relative;
  margin-bottom:0!important;
  transition:border-color var(--dur-mid,280ms),box-shadow var(--dur-mid,280ms);
}
.ear-host.is-starred{border-color:var(--primary)!important}

.ear-star-pill{
  position:absolute;left:22px;top:-13px;z-index:4;
  padding:2px 10px;border:2px solid var(--line);border-radius:999px;
  background:var(--primary);color:var(--on-primary,#fff);font:800 11.5px/1.3 var(--sans);
  box-shadow:2px 2px 0 var(--line);
  opacity:0;transform:scale(.6) translateY(6px);pointer-events:none;
  transition:opacity 180ms var(--ease-out),transform var(--dur-spring) var(--ease-bounce);
}
.ear-host.is-starred .ear-star-pill{opacity:1;transform:scale(1) translateY(0)}

/* 显性折页纸耳：右缘探出 12px，手机端收至 10px（远小于左右留白，0 横向溢出） */
.ear-trigger{
  position:absolute;right:-12px;top:22px;z-index:4;
  width:26px;height:60px;padding:0;
  border:2px solid var(--line);border-radius:0 11px 11px 0;
  background:var(--accent);color:var(--on-accent);
  box-shadow:2.5px 2.5px 0 var(--line);
  cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  font:800 11px/1 var(--sans);
  transition:transform var(--dur-spring) var(--ease-spring),background var(--dur-fast),box-shadow var(--dur-fast);
}
.xa-night .ear-trigger{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.ear-trigger:hover{transform:translateX(3px);box-shadow:4px 2.5px 0 var(--line)}
.ear-trigger[aria-expanded="true"]{
  background:var(--primary);border-color:var(--line);color:var(--on-primary,#fff);transform:translateX(2px) scaleY(1.03);
}

/* 开放叙事专用：极轻「⋯」圆点触发器（平时隐身低打扰，悬停/点击顺滑展开，绝不外挂凸耳） */
.ear-trigger.is-quiet-dot{
  right:12px;top:12px;width:28px;height:28px;border-radius:999px;
  flex-direction:row;gap:0;box-shadow:none;
  border:1px solid transparent;background:transparent;color:var(--ink2);
  font:800 15px/1 var(--sans);letter-spacing:.04em;
  opacity:.36;
  transition:opacity var(--dur-fast) var(--ease-out),background-color var(--dur-fast) var(--ease-out),border-color var(--dur-fast) var(--ease-out),color var(--dur-fast) var(--ease-out),transform var(--dur-spring) var(--ease-spring);
}
.ear-host:hover > .ear-trigger.is-quiet-dot,
.ear-host:focus-within > .ear-trigger.is-quiet-dot,
.ear-trigger.is-quiet-dot:hover,
.ear-trigger.is-quiet-dot[aria-expanded="true"],
.ear-trigger.is-quiet-dot.has-state{opacity:1}
.ear-trigger.is-quiet-dot:hover{
  transform:scale(1.06);background:var(--lab-surface-2);border-color:var(--lab-border-soft);color:var(--ink);box-shadow:none;
}
.ear-trigger.is-quiet-dot[aria-expanded="true"]{
  transform:scale(1.02);background:var(--accent-soft);border-color:var(--accent);color:var(--accent);box-shadow:none;
}
.xa-night .ear-trigger.is-quiet-dot[aria-expanded="true"]{
  background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent);
}
.ear-dot-ind{
  position:absolute;top:3px;right:3px;width:6px;height:6px;border-radius:50%;
  background:var(--primary);opacity:0;transform:scale(.4);pointer-events:none;
  transition:opacity var(--dur-fast),transform var(--dur-spring) var(--ease-bounce);
}
.ear-trigger.is-quiet-dot.has-state .ear-dot-ind{opacity:1;transform:scale(1)}
.on-sec.ear-host > .ear-trigger.is-quiet-dot{top:2px;right:0}
.on-premise-wrap.ear-host{padding-top:30px}
.on-premise-wrap.ear-host > .ear-trigger.is-quiet-dot{top:0;right:2px}
.card.recap .ear-trigger.is-quiet-dot,
.tip .ear-trigger.is-quiet-dot{color:rgba(255,255,255,.78)}
.card.recap .ear-trigger.is-quiet-dot:hover,
.tip .ear-trigger.is-quiet-dot:hover{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.35);color:#fff}
.card.recap .ear-trigger.is-quiet-dot[aria-expanded="true"],
.tip .ear-trigger.is-quiet-dot[aria-expanded="true"]{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.6);color:#fff}
.ear-host.is-quiet-host > .ear-star-pill{
  position:static;display:none;margin-bottom:8px;width:fit-content;
  box-shadow:none;border-width:1.5px;font-size:11px;padding:2px 9px;opacity:1;transform:none;
}
.ear-host.is-quiet-host.is-starred > .ear-star-pill{display:inline-flex}
.ear-host.is-quiet-host > .ear-drawer-fold{padding-right:38px}
.ear-host.is-quiet-host > .ear-drawer-fold.is-open{margin:0 0 10px}
.on-sec.ear-host > .ear-drawer-fold.is-open{margin:0 0 10px}
.on-premise-wrap.ear-host > .ear-drawer-fold.is-open{margin:0 0 10px}
.ear-host.is-quiet-host .ear-drawer{
  background:transparent;border:0;padding:2px 0;gap:7px;
}
.ear-host.is-quiet-host .ear-drawer .ear-act{
  border-width:1.5px;border-color:var(--lab-border-soft);background:var(--lab-surface-2);
  color:var(--ink);box-shadow:none;padding:5px 11px;font-size:12px;
}
.ear-host.is-quiet-host .ear-drawer .ear-act:hover{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
.xa-night .ear-host.is-quiet-host .ear-drawer .ear-act:hover{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}
.card.recap.is-quiet-host .ear-drawer,
.tip.is-quiet-host .ear-drawer{background:transparent;border:0;padding:2px 0}
.card.recap.is-quiet-host .ear-drawer .ear-act,
.tip.is-quiet-host .ear-drawer .ear-act{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.35);color:var(--on-accent)}

/* 卡内零裁切弹浮动作条（空间平滑让位，本体从纸耳方向完整弹出，绝不腰斩） */
.ear-drawer-fold{margin:0}
.ear-drawer-fold.is-open{margin:-2px 0 14px}
.ear-drawer-fold.is-pop > .smooth-fold-in > .ear-drawer{
  transform-origin:right top;
  transform:translate3d(14px,-6px,0) scale(.92);
}
.ear-drawer-fold.is-pop.is-open > .smooth-fold-in > .ear-drawer{
  transform:translate3d(0,0,0) scale(1);
}
.ear-drawer{
  display:flex;flex-wrap:wrap;align-items:center;gap:8px;
  padding:9px 11px;
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:12px;
}
/* 深色实底主题卡（一句话 .tip / 一页速记 .card.recap）内采用同色系半透明深墨托盘 + 玻璃白字胶囊 */
.tip .ear-drawer,
.card.recap .ear-drawer{
  background:rgba(0,0,0,.18);
  border-color:rgba(255,255,255,.32);
  color:var(--on-accent);
}
.tip .ear-drawer .ear-act,
.card.recap .ear-drawer .ear-act{
  background:rgba(255,255,255,.14);
  border-color:rgba(255,255,255,.36);
  color:var(--on-accent);
  box-shadow:0 1.5px 0 rgba(0,0,0,.22);
}
.tip .ear-drawer .ear-act:hover,
.card.recap .ear-drawer .ear-act:hover{
  background:rgba(255,255,255,.26);
  border-color:rgba(255,255,255,.65);
  color:var(--on-accent);
}
.tip .ear-drawer .ear-act.is-on,
.card.recap .ear-drawer .ear-act.is-on{
  background:var(--primary);
  border-color:rgba(255,255,255,.55);
  color:var(--on-primary,#fff);
}
.ear-drawer .ear-act{
  display:inline-flex;align-items:center;gap:5px;padding:6px 11px;
  border:2px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink);font:800 12.5px/1.1 var(--sans);
  cursor:pointer;box-shadow:2px 2px 0 var(--line);
  opacity:0;transform:translateX(6px) scale(.95);
  transition:opacity 170ms var(--ease-out),transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast) var(--ease-out),background-color var(--dur-fast) var(--ease-out),border-color var(--dur-fast) var(--ease-out),color var(--dur-fast) var(--ease-out);
  transition-delay:0ms;
}
.ear-drawer-fold.is-open .ear-act{opacity:1;transform:translateX(0) scale(1)}
.ear-drawer-fold.is-open .ear-act:nth-child(2){transition-delay:28ms}
.ear-drawer-fold.is-open .ear-act:nth-child(3){transition-delay:56ms}
.ear-drawer .ear-act:hover{background:var(--primary-bg);transform:translateY(-1.5px);transition-delay:0ms}
.ear-drawer .ear-act.is-on{background:var(--primary);color:var(--on-primary,#fff)}

/* 页边批注栏：无批注且未打开输入框时完全折叠不占宽度 */
.margin-col{display:none;flex-direction:column;gap:10px}
.edge-unit.has-margin .margin-col{display:flex}

.m-note{
  position:relative;background:var(--lab-surface);
  border:1.5px solid var(--lab-border-soft);border-top:3px solid var(--xa-mark);
  border-radius:12px;padding:11px 13px;font-size:13.5px;line-height:1.72;color:var(--ink2);
  opacity:1;transform:translateY(0) rotate(0deg) scale(1);
  transition:opacity 220ms var(--ease-out),transform var(--dur-spring) var(--ease-spring),border-color var(--dur-fast);
}
@starting-style{
  .m-note{opacity:0;transform:translateY(-10px) rotate(-2deg) scale(.95)}
}
.m-note.is-leaving{
  opacity:0;transform:translateX(16px) scale(.92);pointer-events:none;
}
.m-note-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
.m-note-hd b{font:800 11.5px var(--sans);letter-spacing:.08em;color:var(--xa-mark)}
.m-del{
  border:0;background:transparent;color:var(--ink2);cursor:pointer;font:800 14px var(--sans);
  padding:2px 6px;border-radius:6px;transition:background var(--dur-fast),color var(--dur-fast);
}
.m-del:hover{color:var(--xa-mark);background:var(--primary-bg)}
.m-note p{margin:0;color:var(--ink);white-space:pre-wrap;word-break:break-word}

.m-composer-fold{margin:0}
.m-composer{
  display:flex;flex-direction:column;gap:8px;margin:0 3px 3px 0;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:12px;
  padding:11px;box-shadow:3px 3px 0 var(--line);
}
.m-composer textarea{
  width:100%;min-height:66px;resize:vertical;padding:8px 10px;
  border:1.5px solid var(--lab-border-soft);border-radius:8px;
  background:var(--lab-surface-2);color:var(--ink);font:13.5px/1.6 var(--sans);
}
.m-composer textarea:focus{outline:none;border-color:var(--accent)}
.m-composer-foot{display:flex;justify-content:flex-end;gap:8px}

/* 剪贴板降级弹窗（离线 file:// 兜底，带遮罩锁屏与轻浮入场） */
.copybox-bd{
  position:fixed;inset:0;z-index:209;background:rgba(18,16,26,.46);
  -webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);
  display:grid;place-items:center;padding:16px;touch-action:none;-webkit-touch-callout:none;
  animation:lab-bd-in 240ms var(--ease-out) both;
}
.copybox{
  width:min(540px,92vw);max-height:86vh;overflow:auto;overscroll-behavior:contain;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px;
  animation:lab-dlg-in 280ms var(--ease-fold) both;
}
.copybox p{margin:0 0 10px;font-size:14px;line-height:1.75;color:var(--ink2)}
.copybox textarea{
  width:100%;border:2px solid var(--lab-border-soft);border-radius:var(--r-sm);
  padding:10px 12px;font:13px/1.65 ui-monospace,Menlo,Consolas,monospace;
  color:var(--ink);background:var(--lab-surface-2);resize:vertical;
}

@media (max-width:860px){
  .ear-trigger:not(.is-quiet-dot){right:-10px;width:22px;height:52px;font-size:10.5px;box-shadow:2px 2px 0 var(--line)}
  .ear-trigger.is-quiet-dot{opacity:.62}
}
`;

/** 将任意卡片 HTML 包裹为带显性折页纸耳（或开放叙事极轻圆点触发器）与自适应页边批注的单元 */
export function wrapWithEdgeEar(cardHtml, idx, stageAttr = "", opts = {}) {
  const quiet = !!(opts && opts.quiet);
  const triggerHtml = quiet
    ? `<button type="button" class="ear-trigger is-quiet-dot" aria-expanded="false" aria-label="本节工具（复制给 AI / 记批注 / 标疑难）"><span aria-hidden="true">⋯</span><i class="ear-dot-ind" aria-hidden="true"></i></button>`
    : `<button type="button" class="ear-trigger" aria-expanded="false" aria-label="展开卡片工具栏">
        <span>工</span><span>具</span>
      </button>`;

  const toolbar = `<span class="ear-star-pill" aria-hidden="true">★ 疑难标记</span>
      ${triggerHtml}
      <div class="smooth-fold is-pop ear-drawer-fold">
        <div class="smooth-fold-in">
          <div class="ear-drawer">
            <button type="button" class="ear-act" data-ear-act="copy">${IC("clipboard")} 复制给 AI</button>
            <button type="button" class="ear-act" data-ear-act="note">✎ 记页边批注</button>
            <button type="button" class="ear-act" data-ear-act="star">☆ 标为疑难</button>
          </div>
        </div>
      </div>`;

  const hostCls = quiet ? "ear-host is-quiet-host" : "ear-host";
  // 把 .ear-host 类和触发器注入最外层区块起始标签内（允许前置空白/换行）
  const patched = cardHtml.replace(
    /^\s*<(section|div)\s+class="([^"]*)"([^>]*)>/,
    `<$1 class="$2 ${hostCls}"$3>${toolbar}`
  );

  return `<div class="edge-unit" data-idx="${idx}"${stageAttr}>
  <div class="edge-grid">
    ${patched}
    <aside class="margin-col" aria-label="页边批注">
      <div class="m-note-list"></div>
      <div class="smooth-fold is-pop m-composer-fold">
        <div class="smooth-fold-in">
          <form class="m-composer">
            <textarea placeholder="写下你的理解、口诀或卡壳点…"></textarea>
            <div class="m-composer-foot">
              <button type="button" class="lab-btn is-ghost m-cancel" style="padding:5px 10px">取消</button>
              <button type="submit" class="lab-btn is-accent" style="padding:5px 12px">贴到页边</button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  </div>
</div>`;
}

export const EDGE_EAR_JS = `
(function(){
  var COPY=window.__LEARN_COPY||[];
  var META=window.__LEARN_META||{};
  var LESSON_ID=META.lessonId||location.pathname;
  var NKEY="learn.notes.v1";

  function loadAllNotes(){
    try{return JSON.parse(localStorage.getItem(NKEY)||"{}")||{};}catch(e){return {};}
  }
  function saveAllNotes(all){
    try{localStorage.setItem(NKEY,JSON.stringify(all));}catch(e){}
  }

  function composeCopy(idx){
    var cfg=window.LearnStore ? window.LearnStore.getCopyCfg() : {includeHead:true,intro:"",footer:"我的问题"};
    var parts=[];
    if(cfg.includeHead && META.head) parts.push(META.head);
    if(cfg.intro){parts.push("");parts.push(cfg.intro);}
    if(parts.length) parts.push("");
    parts.push(COPY[idx]||"");
    if(cfg.footer){parts.push("");parts.push(cfg.footer);}
    return parts.join("\\n");
  }

  function fallbackCopyBox(text){
    var old=document.querySelector(".copybox-bd");
    if(old){old.remove();if(window.__labLockScroll) window.__labLockScroll(false);}
    var bd=document.createElement("div");
    bd.className="copybox-bd";
    var d=document.createElement("div");
    d.className="copybox";
    d.innerHTML='<p>浏览器限制了自动写入剪贴板，已为你全选，按 Ctrl+C 复制即可。</p>';
    var ta=document.createElement("textarea");
    ta.value=text;ta.rows=9;
    var foot=document.createElement("div");
    foot.style.cssText="display:flex;justify-content:flex-end;margin-top:10px";
    var btn=document.createElement("button");
    btn.type="button";btn.className="lab-btn";btn.textContent="关闭";
    var closeBox=function(){bd.remove();if(window.__labLockScroll) window.__labLockScroll(false);};
    btn.onclick=closeBox;
    bd.addEventListener("click",function(e){if(e.target===bd) closeBox();});
    bd.addEventListener("touchmove",function(e){if(e.target===bd) e.preventDefault();},{passive:false});
    foot.appendChild(btn);
    d.appendChild(ta);d.appendChild(foot);
    bd.appendChild(d);
    document.body.appendChild(bd);
    if(window.__labLockScroll) window.__labLockScroll(true);
    ta.focus();ta.select();
  }

  function copyText(text, okMsg){
    if(!text) return;
    var toast=window.__learnToast||function(){};
    if(navigator.clipboard && window.isSecureContext){
      navigator.clipboard.writeText(text).then(function(){toast(okMsg);}).catch(function(){legacyCopy(text,okMsg);});
      return;
    }
    legacyCopy(text,okMsg);
  }
  function legacyCopy(text, okMsg){
    var ta=document.createElement("textarea");
    ta.value=text;
    ta.style.cssText="position:fixed;top:-9999px;left:0;opacity:0";
    document.body.appendChild(ta);
    ta.focus();ta.select();
    var ok=false;
    try{ok=document.execCommand("copy");}catch(e){}
    ta.remove();
    if(ok){if(window.__learnToast) window.__learnToast(okMsg);}
    else fallbackCopyBox(text);
  }

  var allStore=loadAllNotes();
  if(!allStore[LESSON_ID]) allStore[LESSON_ID]={};
  var lessonStore=allStore[LESSON_ID];

  document.querySelectorAll(".edge-unit").forEach(function(unit){
    var idx=unit.getAttribute("data-idx");
    var card=unit.querySelector(".ear-host");
    var ear=unit.querySelector(".ear-trigger");
    var drawerFold=unit.querySelector(".ear-drawer-fold");
    var listEl=unit.querySelector(".m-note-list");
    var compFold=unit.querySelector(".m-composer-fold");
    var form=unit.querySelector(".m-composer");
    var ta=form && form.querySelector("textarea");
    var starBtn=unit.querySelector('[data-ear-act="star"]');
    if(!card || !ear || !drawerFold) return;

    function getRec(){
      if(!lessonStore[idx]) lessonStore[idx]={starred:false,notes:[]};
      return lessonStore[idx];
    }
    function syncMarginVisibility(){
      var rec=lessonStore[idx];
      var hasNotes=rec && Array.isArray(rec.notes) && rec.notes.length>0;
      var openComp=compFold && compFold.classList.contains("is-open");
      unit.classList.toggle("has-margin",!!(hasNotes || openComp));
      if(ear) ear.classList.toggle("has-state",!!((rec && rec.starred) || hasNotes));
    }
    function createNoteNode(txt, ni){
      var div=document.createElement("div");
      div.className="m-note";
      div.setAttribute("data-note-idx",ni);
      var safe=txt.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      div.innerHTML='<div class="m-note-hd"><b>✎ 我的批注</b><button type="button" class="m-del" data-del="'+ni+'" aria-label="删除批注">×</button></div><p>'+safe+'</p>';
      return div;
    }
    function renderUnit(){
      var rec=lessonStore[idx]||{starred:false,notes:[]};
      card.classList.toggle("is-starred",!!rec.starred);
      if(starBtn){
        starBtn.classList.toggle("is-on",!!rec.starred);
        starBtn.textContent=rec.starred?"★ 已标疑难":"☆ 标为疑难";
      }
      if(listEl){
        listEl.innerHTML="";
        (rec.notes||[]).forEach(function(t,i){listEl.appendChild(createNoteNode(t,i));});
      }
      syncMarginVisibility();
    }

    ear.addEventListener("click",function(){
      var open=drawerFold.classList.toggle("is-open");
      ear.setAttribute("aria-expanded",open?"true":"false");
    });

    var copyBtn=unit.querySelector('[data-ear-act="copy"]');
    if(copyBtn){
      copyBtn.addEventListener("click",function(){
        copyText(composeCopy(Number(idx)),"已复制本卡给 AI（含你的模板设置）");
        drawerFold.classList.remove("is-open");
        ear.setAttribute("aria-expanded","false");
      });
    }

    var noteBtn=unit.querySelector('[data-ear-act="note"]');
    if(noteBtn && compFold && ta){
      noteBtn.addEventListener("click",function(){
        unit.classList.add("has-margin");
        compFold.classList.add("is-open");
        setTimeout(function(){ta.focus();},120);
      });
    }

    if(starBtn){
      starBtn.addEventListener("click",function(){
        var rec=getRec();
        rec.starred=!rec.starred;
        saveAllNotes(allStore);
        var r=starBtn.getBoundingClientRect();
        renderUnit();
        if(rec.starred && window.__labBurst) window.__labBurst(r.left+r.width/2,r.top+r.height/2);
        if(window.__learnToast) window.__learnToast(rec.starred?"已标为疑难重点":"已取消疑难标记");
      });
    }

    if(form && compFold && ta){
      form.querySelector(".m-cancel").addEventListener("click",function(){
        compFold.classList.remove("is-open");
        syncMarginVisibility();
      });
      form.addEventListener("submit",function(e){
        e.preventDefault();
        var v=ta.value.trim();
        if(!v) return;
        var rec=getRec();
        rec.notes.push(v);
        ta.value="";
        compFold.classList.remove("is-open");
        saveAllNotes(allStore);
        listEl.appendChild(createNoteNode(v,rec.notes.length-1));
        syncMarginVisibility();
        if(window.__learnToast) window.__learnToast("批注已贴到页边");
      });
    }

    if(listEl){
      listEl.addEventListener("click",function(e){
        var d=e.target.closest&&e.target.closest("[data-del]");
        if(!d) return;
        var noteEl=d.closest(".m-note");
        var ni=Number(d.getAttribute("data-del"));
        noteEl.classList.add("is-leaving");
        setTimeout(function(){
          var rec=getRec();
          rec.notes.splice(ni,1);
          saveAllNotes(allStore);
          renderUnit();
        },200);
      });
    }

    renderUnit();
  });
})();
`;
