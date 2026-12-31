/* ============================================================
   Learn · 全站深搜弹层与离线索引引擎（Global Deep Search · ⌘K）
   - 100% file:// 离线兼容：通过 <script defer src="${rel}search-index.js"> 注入 window.__LEARN_SEARCH_INDEX
   - 支持跨课程秒搜：课程、章节、核心公式/概念、高频避坑、典型例题、自测题与系统页面
   - 键盘导航（⌘K / Ctrl+K / / 唤起，↑↓ 选择，Enter 跳转，Esc 关闭）
   - 复用 window.__labOpenDialog / __labCloseDialog（零穿透滚屏锁 + 纸感微磨砂动效）
   ============================================================ */

import { IC } from "./icons.mjs";

export const GLOBAL_SEARCH_CSS = `
.site-search-btn{
  gap:6px;padding:6px 10px!important;font-size:12.5px!important;
}
.site-kbd{
  font:800 11px/1 ui-monospace,monospace;
  padding:2px 5px;border-radius:5px;
  border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface-2);color:var(--ink2);
}
@media (max-width:600px){
  .site-search-lbl,.site-kbd{display:none}
  .site-search-btn{padding:6px 8px!important}
}

dialog.gsearch-dlg{
  width:min(620px,93vw);padding:0;margin:9vh auto auto;
  border:2px solid var(--line);border-radius:18px;
  background:var(--lab-surface);color:var(--ink);
  box-shadow:6px 6px 0 var(--line);overflow:hidden;
}
dialog.gsearch-dlg::backdrop{background:rgba(18,16,26,.46)}
.gs-head{
  display:flex;align-items:center;gap:10px;padding:12px 15px;
  border-bottom:2px solid var(--line);background:var(--lab-surface-2);
}
.gs-head input{
  flex:1;min-width:0;border:0;background:transparent;color:var(--ink);
  font:700 15px var(--sans);outline:none;
}
#learn-gsearch-in::-webkit-search-cancel-button{display:none;-webkit-appearance:none;appearance:none}
.gs-head input::placeholder{color:var(--ink2);opacity:1}
.gs-filters{
  display:flex;align-items:center;gap:6px;padding:8px 14px;
  border-bottom:1.5px dashed var(--lab-border-soft);
  background:var(--lab-surface);overflow-x:auto;scrollbar-width:none;
}
.gs-filters::-webkit-scrollbar{display:none}
.gs-chip{
  flex:0 0 auto;padding:4px 10px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink2);
  font:800 11.5px/1.2 var(--sans);cursor:pointer;white-space:nowrap;
  -webkit-user-select:none;user-select:none;
  transition:background var(--dur-fast),color var(--dur-fast);
}
.gs-chip:hover{background:var(--primary-bg);color:var(--ink)}
.gs-chip.is-on{background:var(--accent);color:var(--on-accent);box-shadow:1.5px 1.5px 0 var(--line)}
.xa-night .gs-chip.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}

.gs-list{
  max-height:54vh;overflow-y:auto;overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch;padding:8px;
}
.gs-row{
  display:flex;align-items:center;justify-content:space-between;gap:12px;
  padding:9px 12px;border-radius:11px;border:1.5px solid transparent;
  text-decoration:none;color:var(--ink);font:700 13.5px var(--sans);
  transition:background var(--dur-fast),border-color var(--dur-fast);
}
.gs-row:hover,.gs-row.is-active{
  background:var(--primary-bg);border-color:var(--line);
}
.gs-row-l{min-width:0;display:flex;flex-direction:column;gap:2px}
.gs-row-t{
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
  color:var(--ink);font-weight:800;
}
.gs-row-t mark{
  background:var(--accent-soft);color:var(--ink);padding:0 2px;border-radius:4px;
}
.xa-night .gs-row-t mark{background:var(--night-pill-bg,var(--accent-deep));color:var(--on-accent)}
.gs-row-sub{
  font-size:12px;color:var(--ink2);font-weight:600;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
.gs-tag{
  flex:0 0 auto;font:800 11px/1 var(--sans);padding:4px 8px;border-radius:999px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface-2);color:var(--accent);
  white-space:nowrap;
}
.gs-foot{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding:8px 14px;border-top:1.5px solid var(--line-hair);background:var(--lab-surface-2);
  font:700 11.5px var(--sans);color:var(--ink2);
}
.gs-empty{padding:24px 16px;text-align:center;color:var(--ink2);font:700 13.5px var(--sans)}

/* 搜索/词卡深跳到某张卡片或段落时的短暂纸墨高亮（零布局位移） */
.edge-unit.is-search-hit > section,
.edge-unit.is-search-hit > .tip,
.edge-unit.is-search-hit > .fig-card{
  box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 42%,transparent)!important;
  transition:box-shadow 420ms var(--ease-out);
}
html[data-style="brutalist"] .edge-unit.is-search-hit > section,
html[data-style="brutalist"] .edge-unit.is-search-hit > .tip,
html[data-style="brutalist"] .edge-unit.is-search-hit > .fig-card{
  box-shadow:0 0 0 3px var(--accent), 5px 5px 0 var(--line)!important;
}
.on-para{position:relative;border-radius:8px}
.on-para::before{
  content:"";position:absolute;left:-12px;top:4px;bottom:4px;width:3px;border-radius:99px;
  background:var(--accent);opacity:0;pointer-events:none;
  transition:opacity 360ms var(--ease-out);
}
.on-para.is-search-hit::before{opacity:1}
.gl-fold.is-search-hit{
  box-shadow:inset 0 0 0 2px var(--accent)!important;
}
.dg-detail.is-search-hit,
.bv-tag-detail.is-search-hit{
  box-shadow:inset 0 0 0 2px var(--accent)!important;
  transition:box-shadow 420ms var(--ease-out);
}
`;

export function renderGlobalSearchModal() {
  return `<dialog class="gsearch-dlg lab-dlg" id="learn-gsearch-dlg" aria-label="全站深度搜索">
  <div class="gs-head">
    ${IC("search")}
    <input id="learn-gsearch-in" type="search" autocomplete="off" placeholder="搜课程、章节、公式、避坑、例题或自测…">
    <button type="button" class="ui-close-btn" id="learn-gsearch-close" aria-label="关闭搜索"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button>
  </div>
  <div class="gs-filters" id="learn-gsearch-filters" role="group" aria-label="按内容类型筛选">
    <button type="button" class="gs-chip is-on" data-gs-cat="all">全部</button>
    <button type="button" class="gs-chip" data-gs-cat="section">课程与章节</button>
    <button type="button" class="gs-chip" data-gs-cat="concept">公式与要点</button>
    <button type="button" class="gs-chip" data-gs-cat="pit">高频避坑</button>
    <button type="button" class="gs-chip" data-gs-cat="practice">例题与自测</button>
    <button type="button" class="gs-chip" data-gs-cat="system">工具与页面</button>
  </div>
  <div class="gs-list" id="learn-gsearch-list" role="listbox"></div>
  <div class="gs-foot">
    <span id="learn-gsearch-stat">全站离线索引已就绪</span>
    <span>↑↓ 选择　Enter 直达　Esc 关闭</span>
  </div>
</dialog>`;
}

export function siteSearchMount(rel = "") {
  return `${renderGlobalSearchModal()}
<script defer src="${rel}search-index.js" id="learn-search-script"></script>
<script>${GLOBAL_SEARCH_JS}</script>`;
}

export const GLOBAL_SEARCH_JS = `
(function(){
  var dlg=document.getElementById("learn-gsearch-dlg");
  var inp=document.getElementById("learn-gsearch-in");
  var listEl=document.getElementById("learn-gsearch-list");
  var statEl=document.getElementById("learn-gsearch-stat");
  var filtersEl=document.getElementById("learn-gsearch-filters");
  if(!dlg || !inp || !listEl) return;

  var REL=document.body.getAttribute("data-rel")||"";
  var activeCat="all";
  var activeIdx=0;
  var lastRows=[];
  var loadFailed=false;

  var idxScript=document.getElementById("learn-search-script");
  if(idxScript){
    idxScript.addEventListener("load",function(){loadFailed=false;if(dlg.open) render();});
    idxScript.addEventListener("error",function(){loadFailed=true;if(dlg.open) render();});
  }
  document.addEventListener("learn:search-ready",function(){loadFailed=false;if(dlg.open) render();});

  function escHtml(s){
    return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  function getPool(){
    var raw=window.__LEARN_SEARCH_INDEX;
    return Array.isArray(raw)?raw:[];
  }

  function scoreItem(it, terms){
    var title=(it.t||"").toLowerCase();
    var sub=(it.sub||"").toLowerCase();
    var kw=(it.kw||"").toLowerCase();
    var course=(it.c||"").toLowerCase();
    var sc=0;
    for(var i=0;i<terms.length;i++){
      var q=terms[i];
      if(!q) continue;
      if(title.indexOf(q)===0) sc+=28;
      else if(title.indexOf(q)>=0) sc+=18;
      else if(course.indexOf(q)>=0) sc+=12;
      else if(sub.indexOf(q)>=0) sc+=8;
      else if(kw.indexOf(q)>=0) sc+=4;
      else return 0;
    }
    if(it.cat==="section") sc+=4;
    if(it.cat==="system") sc+=2;
    return sc;
  }

  function hiText(text, terms){
    var safe=escHtml(text);
    if(!terms.length) return safe;
    terms.forEach(function(q){
      if(!q || q.length<1) return;
      var escQ=q.replace(/[.*+?^$()|[\\]\\\\]/g,"\\\\$&");
      try{ safe=safe.replace(new RegExp("("+escQ+")","ig"),"<mark>$1</mark>"); }catch(e){}
    });
    return safe;
  }

  function render(){
    var pool=getPool();
    var rawQ=(inp.value||"").trim().toLowerCase();
    var terms=rawQ?rawQ.split(/\\s+/).filter(Boolean):[];
    var hits=[];
    if(!terms.length){
      hits=pool.filter(function(it){
        if(activeCat!=="all" && it.cat!==activeCat) return false;
        return activeCat!=="all" || it.cat==="section" || it.cat==="system";
      }).slice(0,26);
    }else{
      var scored=[];
      for(var i=0;i<pool.length;i++){
        var it=pool[i];
        if(activeCat!=="all" && it.cat!==activeCat) continue;
        var sc=scoreItem(it,terms);
        if(sc>0) scored.push({it:it,sc:sc});
      }
      scored.sort(function(a,b){return b.sc-a.sc;});
      hits=scored.slice(0,36).map(function(x){return x.it;});
    }
    lastRows=hits;
    if(activeIdx>=hits.length) activeIdx=0;

    if(!hits.length){
      var emptyMsg=pool.length
        ? "未找到匹配的知识点，换个关键词或切换上方分类试试。"
        : (loadFailed ? "离线索引加载失败，请刷新页面重试。" : "正在载入离线索引…");
      listEl.innerHTML='<div class="gs-empty">'+emptyMsg+'</div>';
      if(statEl) statEl.textContent=loadFailed?"索引加载异常":"共 0 条匹配";
      return;
    }
    listEl.innerHTML=hits.map(function(it,idx){
      var href=REL+(it.h||"index.html");
      return '<a class="gs-row'+(idx===activeIdx?" is-active":"")+'" role="option" data-gs-i="'+idx+'" href="'+escHtml(href)+'">'+
        '<div class="gs-row-l">'+
          '<span class="gs-row-t">'+hiText(it.t,terms)+'</span>'+
          (it.sub?'<span class="gs-row-sub">'+escHtml(it.sub)+'</span>':'')+
        '</div>'+
        '<span class="gs-tag">'+escHtml((it.c?it.c+" ":"")+(it.k||""))+'</span>'+
      '</a>';
    }).join("");
    if(statEl){
      statEl.textContent=terms.length
        ? ("匹配 "+hits.length+" 条（索引共 "+pool.length+" 条）")
        : ("索引共 "+pool.length+" 条（含公式 / 避坑 / 例题 / 自测）");
    }
  }

  function syncActive(){
    var rows=listEl.querySelectorAll(".gs-row");
    rows.forEach(function(r,i){r.classList.toggle("is-active",i===activeIdx);});
    if(rows[activeIdx] && rows[activeIdx].scrollIntoView){
      rows[activeIdx].scrollIntoView({block:"nearest"});
    }
  }

  function openSearch(presetQ){
    if(typeof presetQ==="string") inp.value=presetQ;
    activeIdx=0;
    if(window.__labOpenDialog) window.__labOpenDialog(dlg);
    else if(typeof dlg.showModal==="function") dlg.showModal();
    render();
    setTimeout(function(){inp.focus();inp.select();},20);
  }
  function closeSearch(){
    if(window.__labCloseDialog) window.__labCloseDialog(dlg);
    else if(typeof dlg.close==="function") dlg.close();
  }
  window.__learnOpenSearch=openSearch;

  document.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-open-search],#btn-open-search");
    if(btn){
      e.preventDefault();
      openSearch();
      return;
    }
    if(e.target===dlg){closeSearch();}
  });
  var closeBtn=document.getElementById("learn-gsearch-close");
  if(closeBtn) closeBtn.addEventListener("click",closeSearch);

  inp.addEventListener("input",function(){activeIdx=0;render();});
  inp.addEventListener("keydown",function(e){
    if(e.key==="ArrowDown"){
      e.preventDefault();
      if(lastRows.length){activeIdx=(activeIdx+1)%lastRows.length;syncActive();}
    }else if(e.key==="ArrowUp"){
      e.preventDefault();
      if(lastRows.length){activeIdx=(activeIdx-1+lastRows.length)%lastRows.length;syncActive();}
    }else if(e.key==="Enter"){
      var row=listEl.querySelector(".gs-row.is-active")||listEl.querySelector(".gs-row");
      if(row){
        e.preventDefault();
        closeSearch();
        location.href=row.getAttribute("href");
      }
    }
  });

  if(filtersEl){
    filtersEl.addEventListener("click",function(e){
      var c=e.target.closest&&e.target.closest("[data-gs-cat]");
      if(!c) return;
      activeCat=c.getAttribute("data-gs-cat")||"all";
      filtersEl.querySelectorAll("[data-gs-cat]").forEach(function(b){b.classList.toggle("is-on",b===c);});
      activeIdx=0;
      render();
      inp.focus();
    });
  }

  document.addEventListener("keydown",function(e){
    if((e.metaKey||e.ctrlKey) && e.key.toLowerCase()==="k"){
      e.preventDefault();
      if(dlg.open) closeSearch();
      else openSearch();
      return;
    }
    if(e.key==="/" && !e.metaKey && !e.ctrlKey && !e.altKey){
      var tag=(document.activeElement&&document.activeElement.tagName)||"";
      if(!/INPUT|TEXTAREA|SELECT/.test(tag) && !(document.activeElement&&document.activeElement.isContentEditable)){
        e.preventDefault();
        openSearch();
      }
    }
  });

  /* 统一精准锚点落地与智能展开（支持 #card-N、#card-N~p-M、#card-N~gl-UID、#card-N~node-ID、#card-N~pin-K） */
  var hitTimer=0;
  function clearSearchHit(){
    clearTimeout(hitTimer);
    document.querySelectorAll(".is-search-hit").forEach(function(n){n.classList.remove("is-search-hit");});
  }
  function jumpToAnchor(rawHash, instant){
    var h=String(rawHash||location.hash||"");
    var m=h.match(/^#card-(\\d+)(?:~(p|gl|node|pin)-(.+))?$/);
    if(!m) return false;
    var unit=document.querySelector('.edge-unit[data-idx="'+m[1]+'"]');
    if(!unit) return false;
    if(typeof window.__labRevealBlock==="function") window.__labRevealBlock(Number(m[1]));
    var subType=m[2]||"";
    var subVal=m[3]?decodeURIComponent(m[3]):"";
    var scrollTarget=unit;
    var pulseTarget=unit;
    var didExpand=false;

    if(subType==="gl" && subVal){
      var anc=unit.querySelector('[data-gl-key="'+subVal+'"]');
      var box=unit.querySelector('[data-gl-box="'+subVal+'"]');
      if(anc && !anc.classList.contains("is-open")){
        anc.click();
        didExpand=true;
      }
      if(anc) scrollTarget=anc;
      else if(box) scrollTarget=box;
      pulseTarget=box||anc||unit;
    }else if(subType==="node" && subVal){
      var nd=unit.querySelector('[data-dg-node="'+subVal+'"]');
      if(nd){
        try{nd.dispatchEvent(new MouseEvent("click",{bubbles:true}));}catch(e){}
        didExpand=true;
      }
      scrollTarget=unit;
      pulseTarget=unit.querySelector(".dg-detail")||unit;
    }else if(subType==="pin" && subVal){
      var pinBtn=unit.querySelector('[data-bv-idx="'+subVal+'"]')||unit.querySelector('[data-bv-pin="'+subVal+'"]');
      if(pinBtn){
        pinBtn.click();
        didExpand=true;
      }
      scrollTarget=unit;
      pulseTarget=unit.querySelector("[data-bv-detail]")||unit;
    }else if(subType==="p" && subVal){
      var para=unit.querySelector('[data-on-para="'+subVal+'"]');
      if(para){
        scrollTarget=subVal==="0"?unit:para;
        pulseTarget=para;
      }
    }

    var doScrollAndPulse=function(){
      var track=document.querySelector(".mob-stage-bar.is-node-track");
      var offset=track && track.offsetHeight
        ? parseFloat(getComputedStyle(track).top)+track.offsetHeight+16
        : window.innerWidth<=1180?128:92;
      var rect=scrollTarget.getBoundingClientRect();
      var targetY=Math.max(0,Math.round(rect.top+window.scrollY-offset));
      if(instant){
        window.scrollTo(0,targetY);
      }else if(window.__labScrollTo){
        window.__labScrollTo(targetY,{duration:480,allowGrow:true});
      }else{
        window.scrollTo(0,targetY);
      }
      clearSearchHit();
      if(pulseTarget){
        void pulseTarget.offsetWidth;
        pulseTarget.classList.add("is-search-hit");
        hitTimer=setTimeout(function(){pulseTarget.classList.remove("is-search-hit");},2400);
      }
    };
    setTimeout(function(){
      if(didExpand) requestAnimationFrame(doScrollAndPulse);
      else doScrollAndPulse();
    },40);
    return true;
  }
  window.__learnJumpToAnchor=jumpToAnchor;
  function runInitialHash(){
    if(location.hash) jumpToAnchor(location.hash,false);
  }
  if(document.readyState==="loading"){
    document.addEventListener("DOMContentLoaded",runInitialHash,{once:true});
  }else{
    setTimeout(runInitialHash,0);
  }
  window.addEventListener("hashchange",function(){jumpToAnchor(location.hash,false);});
})();
`;
