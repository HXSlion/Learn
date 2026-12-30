/* ============================================================
   Learn · 课程专属双语术语词典页（courses/<id>/glossary.html）
   - 构建期从 bioOutput.vocab 或课程词典源聚合去重，释义与提醒已用 KaTeX 排版
   - 默认按「核心精讲 × 课程顺序」呈现，附同义表达 aka、易错提醒与跨节溯源直达
   - 四态筛选（核心精讲 / 全部词 / 英汉衔接 / 生疏词）+ 中英同义瞬搜 + 遮盖快刷 + 离线朗读
   - 本地生疏本存 learn.glossary.v1，复盘台只读标记，未来排程优先
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { siteTopbar, courseSubnav, SITE_FAVICON } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const GLOSSARY_CSS = `
.glp-wrap{max-width:1080px;margin:0 auto;padding:28px 24px 88px}
.glp-head{
  display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:18px;padding-bottom:16px;border-bottom:1.5px dashed var(--lab-border-soft);
}
html[data-style="brutalist"] .glp-head{border-bottom:2px dashed var(--line-hair)}
.glp-crumb{
  display:flex;align-items:center;gap:6px;flex-wrap:wrap;
  font:700 12.5px var(--sans);color:var(--ink2);margin-bottom:8px;
}
.glp-crumb a{display:inline-flex;align-items:center;min-height:24px;color:var(--accent-ink,var(--accent));text-decoration:none;font-weight:800}
.glp-crumb a:hover{text-decoration:underline}
.glp-head h1{margin:0 0 6px;font:800 clamp(24px,3.2vw,34px)/1.2 var(--round);color:var(--ink)}
.glp-head p{margin:0;font-size:14px;line-height:1.7;color:var(--ink2);max-width:48em}
.glp-head-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.glp-kpis{
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:16px;
}
.glp-kpi{
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);border-radius:15px;
  padding:12px 15px;display:flex;flex-direction:column;gap:3px;
}
html[data-style="brutalist"] .glp-kpi{border:2px solid var(--line);box-shadow:3px 3px 0 var(--line)}
.glp-kpi small{font:800 12px var(--sans);color:var(--ink2)}
.glp-kpi b{font:800 24px/1.15 var(--round);color:var(--ink);font-variant-numeric:tabular-nums}
.glp-kpi.is-core b{color:var(--accent)}
.glp-kpi.is-weak b{color:var(--primary)}

.glp-toolbar{
  display:flex;flex-direction:column;gap:10px;
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  border-radius:16px;padding:13px 15px;margin-bottom:14px;
}
html[data-style="brutalist"] .glp-toolbar{border:2px solid var(--line);box-shadow:var(--shadow)}
.glp-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.glp-search{
  flex:1 1 240px;min-width:0;display:flex;align-items:center;gap:8px;
  padding:8px 12px;border-radius:12px;border:1.5px solid var(--lab-border-soft);
  background:var(--lab-surface-2);transition:border-color var(--dur-fast),box-shadow var(--dur-fast);
}
.glp-search:focus-within{
  border-color:var(--accent);
  box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 14%,transparent);
}
html[data-style="brutalist"] .glp-search{border:2px solid var(--line)}
.glp-search input{
  flex:1 1 auto;min-width:0;border:0;background:transparent;color:var(--ink);
  font:600 14px/1.35 var(--sans);
}
.glp-search input:focus{outline:none}
.glp-search input::-webkit-search-cancel-button{display:none;-webkit-appearance:none;appearance:none}
.glp-search input::placeholder{color:var(--ink2);opacity:1}
.glp-clear{
  border:1px solid var(--lab-border-soft);background:var(--lab-surface);color:var(--ink);cursor:pointer;
  font:800 12px/1.2 var(--sans);min-height:36px;min-width:36px;padding:6px 12px;border-radius:999px;
  display:none;align-items:center;justify-content:center;flex:0 0 auto;
  transition:border-color var(--dur-fast),color var(--dur-fast),background-color var(--dur-fast);
}
.glp-clear.is-show{display:inline-flex;animation:lab-pop-in var(--dur-micro,140ms) var(--ease-apple) both}
.glp-clear:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}

.glp-seg{
  display:inline-flex;align-items:center;gap:2px;flex-wrap:wrap;
  padding:3px;border-radius:999px;background:var(--lab-surface-2);
  border:1.5px solid var(--lab-border-soft);
  --thumb-bg:var(--accent-soft);--thumb-r:999px;
  --thumb-border:1px solid color-mix(in srgb,var(--accent) 34%,transparent);
}
.xa-night .glp-seg{
  --thumb-bg:color-mix(in srgb,var(--accent) 22%,var(--lab-surface))!important;
  --thumb-border:1px solid color-mix(in srgb,var(--accent) 46%,transparent);
}
html[data-style="brutalist"] .glp-seg{border:2px solid var(--line)}
.glp-seg button{
  border:0;border-radius:999px;background:transparent;color:var(--ink2);
  font:800 12px/1.2 var(--sans);padding:6px 11px;cursor:pointer;white-space:nowrap;
  -webkit-user-select:none;user-select:none;
  transition:color var(--dur-fast) var(--ease-out);
}
.glp-seg button:hover{color:var(--ink)}
.glp-seg button.is-on{color:var(--accent-ink,var(--accent))}

.glp-weeks{
  display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;
  padding:5px 2px;
}
.glp-weeks::-webkit-scrollbar{display:none}
.glp-wk{
  flex:0 0 auto;border:1.5px solid var(--lab-border-soft);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink2);font:800 12px/1.2 var(--sans);
  padding:5px 11px;cursor:pointer;white-space:nowrap;
  -webkit-user-select:none;user-select:none;
  transition:border-color var(--dur-fast),background-color var(--dur-fast),color var(--dur-fast);
}
.glp-wk:hover{border-color:var(--accent);color:var(--ink)}
.glp-wk.is-on{
  border-color:var(--accent);background:var(--accent-soft);color:var(--accent-ink,var(--accent));
}
html[data-style="brutalist"] .glp-wk{border:2px solid var(--line)}

.glp-stat{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  margin:0 2px 12px;font:700 12.5px var(--sans);color:var(--ink2);
}

.glp-group{margin-bottom:22px}
.glp-group-hd{
  display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap;
  margin:0 0 10px;padding-bottom:6px;border-bottom:1px solid var(--lab-border-soft);
}
.glp-group-hd h2{margin:0;font:800 16px/1.35 var(--round);color:var(--ink)}
.glp-group-hd span{font:700 12px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink2)}

.glp-grid{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;
}
.glp-card{
  position:relative;min-width:0;
  background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);
  border-radius:15px;padding:14px 16px;
  display:flex;flex-direction:column;gap:7px;
  transition:border-color var(--dur-fast),box-shadow var(--dur-fast),background-color var(--dur-fast);
}
.glp-card:hover{border-color:color-mix(in srgb,var(--accent) 55%,var(--lab-border-soft))}
.glp-card.is-weak{border-color:color-mix(in srgb,var(--primary) 60%,var(--lab-border-soft))}
.glp-card.is-flash{
  border-color:var(--accent)!important;
  box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent);
}
html[data-style="brutalist"] .glp-card{border:2px solid var(--line);box-shadow:3px 3px 0 var(--line)}
html[data-style="brutalist"] .glp-card.is-weak{border-color:var(--primary)}

.glp-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.glp-term-head{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:3px}
.glp-term-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.glp-en{
  font:800 15.5px/1.35 var(--round);color:var(--ink);max-width:100%;word-break:normal;overflow-wrap:break-word;hyphens:auto;
  border-radius:5px;transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple);
}
.glp-ph{
  font:600 11.5px ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink2);
  border-radius:5px;transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple);
}
.glp-tier{
  font:800 11px/1.2 var(--sans);padding:2px 7px;border-radius:999px;white-space:nowrap;
}
.glp-tier.is-core{background:var(--accent-soft);border:1px solid color-mix(in srgb,var(--accent) 38%,transparent);color:var(--accent-ink,var(--accent))}
.glp-tier.is-bridge{background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);color:var(--ink2)}
.glp-aka{
  font:600 11.5px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink2);
  overflow-wrap:anywhere;border-radius:5px;
  transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple);
}
.glp-card-acts{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto}
.glp-ico-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:4px;
  min-height:28px;padding:4px 9px;border-radius:999px;border:1px solid var(--lab-border-soft);
  background:var(--lab-surface-2);color:var(--ink2);font:700 11.5px/1.2 var(--sans);
  cursor:pointer;-webkit-user-select:none;user-select:none;white-space:nowrap;
  transition:border-color var(--dur-fast),background-color var(--dur-fast),color var(--dur-fast);
}
.glp-ico-btn:hover{border-color:var(--accent);color:var(--accent);background:var(--accent-soft)}
.glp-ico-btn.is-weak-on{border-color:var(--primary);background:var(--primary-bg);color:var(--primary-ink);font-weight:800}
.glp-ico-btn.is-weak-on svg polygon{fill:currentColor}
.glp-ico-btn.is-hidden{display:none}

.glp-zh,.glp-def,.glp-warn{overflow-wrap:anywhere;overflow-x:auto}
.glp-zh{
  font:800 13.8px/1.5 var(--sans);color:var(--accent);border-radius:5px;
  transition:color var(--dur-swap,200ms) var(--ease-apple),background-color var(--dur-swap,200ms) var(--ease-apple);
}
.glp-def{
  margin:0;font-size:13.2px;line-height:1.72;color:var(--ink);
  transition:opacity var(--dur-swap,200ms) var(--ease-apple);
}
.glp-warn{
  --warm:#ce8529;
  padding:8px 11px;border-radius:10px;
  background:color-mix(in srgb,var(--warm) 8%,var(--lab-surface));
  border:1px solid color-mix(in srgb,var(--warm) 26%,var(--lab-border-soft));
  font-size:12.5px;line-height:1.65;color:var(--ink);
}
.glp-warn strong:first-child{
  display:inline-block;margin-right:6px;padding:1px 7px;border-radius:6px;
  background:color-mix(in srgb,var(--warm) 15%,transparent);
  color:color-mix(in srgb,#914809 65%,var(--ink));
  font:700 11.5px/1.45 var(--sans);
}
.xa-night .glp-warn strong:first-child{color:#ffda9f}
.glp-foot{
  margin-top:auto;padding-top:6px;border-top:1px dashed color-mix(in srgb,var(--lab-border-soft) 75%,transparent);
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
}
.glp-trail{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.glp-sec-link{
  display:inline-flex;align-items:center;gap:3px;min-height:26px;padding:3px 9px;border-radius:999px;
  border:1px solid var(--lab-border-soft);background:var(--lab-surface-2);
  color:var(--ink2);font:700 11px/1.3 var(--sans);text-decoration:none;
  transition:border-color var(--dur-fast),color var(--dur-fast),background-color var(--dur-fast);
}
.glp-sec-link:hover{border-color:var(--accent);color:var(--accent-ink,var(--accent));background:var(--accent-soft)}
.glp-sec-link.is-core-app{border-color:color-mix(in srgb,var(--accent) 34%,var(--lab-border-soft));color:var(--accent-ink,var(--accent))}
.glp-peek-hint{display:none;font:700 11px var(--sans);color:var(--ink2);opacity:.78}

/* 遮罩快刷模式（点击任意词卡即可掀开/重盖，防剧透） */
.glp-list[data-mask="zh"] .glp-card,
.glp-list[data-mask="en"] .glp-card{cursor:pointer}
.glp-list[data-mask="zh"] .glp-card:not(.is-peek) .glp-peek-hint,
.glp-list[data-mask="en"] .glp-card:not(.is-peek) .glp-peek-hint{display:inline}
.glp-list[data-mask="zh"] .glp-card:not(.is-peek) .glp-zh,
.glp-list[data-mask="zh"] .glp-card:not(.is-peek) .glp-def,
.glp-list[data-mask="zh"] .glp-card:not(.is-peek) .glp-warn{
  color:transparent;background:color-mix(in srgb,var(--accent) 14%,var(--lab-surface-2));
  border-radius:6px;-webkit-user-select:none;user-select:none;transition:none;
}
.glp-list[data-mask="zh"] .glp-card:not(.is-peek) .glp-def *,
.glp-list[data-mask="zh"] .glp-card:not(.is-peek) .glp-warn *{color:transparent!important;background:transparent!important}
.glp-list[data-mask="en"] .glp-card:not(.is-peek) .glp-en,
.glp-list[data-mask="en"] .glp-card:not(.is-peek) .glp-ph,
.glp-list[data-mask="en"] .glp-card:not(.is-peek) .glp-aka{
  color:transparent;background:color-mix(in srgb,var(--accent) 16%,var(--lab-surface-2));
  border-radius:6px;-webkit-user-select:none;user-select:none;transition:none;
}
.glp-list[data-mask="en"] .glp-card:not(.is-peek) .glp-def,
.glp-list[data-mask="en"] .glp-card:not(.is-peek) .glp-warn{
  max-height:0;overflow:hidden;opacity:0;padding-top:0;padding-bottom:0;margin:0;border:0;
  pointer-events:none;-webkit-user-select:none;user-select:none;
}

.glp-empty{
  text-align:center;padding:38px 20px;border-radius:16px;
  border:1.5px dashed var(--lab-border-soft);background:var(--lab-surface-2);
  color:var(--ink2);font:700 14px/1.7 var(--sans);
}

@media (max-width:820px){
  .glp-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .glp-grid{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:600px){
  .glp-wrap{padding:12px 14px 72px}
  .glp-head{padding:0;margin-bottom:8px;border:0;gap:6px}
  .glp-head h1{font-size:18px;margin:0}
  .glp-crumb,.glp-head p{display:none}
  .glp-head-acts .lab-btn{font-size:12px;padding:6px 9px}
  .glp-kpis{display:flex;gap:0;align-items:center;white-space:nowrap;margin:8px 0}
  .glp-kpis .glp-kpi,html[data-style="brutalist"] .glp-kpi{
    padding:0;border:0;box-shadow:none;background:none;flex-direction:row;align-items:baseline;gap:3px;
  }
  .glp-kpi b{font-size:14px}
  .glp-kpi small{font-size:0;order:1}
  .glp-kpi small::after{content:attr(data-short);font-size:12px}
  .glp-kpi+.glp-kpi::before{content:"·";margin:0 clamp(1px,1vw,6px);color:var(--ink2)}
  /* 仅搜索框随页面吸顶，筛选项和周次随内容滚走。 */
  .glp-toolbar,.glp-toolbar>.glp-row:first-child{display:contents}
  .glp-toolbar>.glp-row:last-child{margin:10px 0}
  .glp-search{position:sticky;top:var(--topbar-h);z-index:5;margin-bottom:10px;background:var(--lab-surface)}
  .glp-search input{font-size:16px}
  .glp-card{padding:12px 13px;scroll-margin-top:calc(var(--topbar-h) + 56px)}
  .glp-seg{max-width:100%}
  .glp-seg button{min-height:34px;padding:6px 8px;font-size:11.5px}
  #glp-tier-seg{width:100%;justify-content:space-between;flex-wrap:nowrap}
  #glp-tier-seg button{flex:1 1 auto;min-height:34px;padding:6px 3px;font-size:11px;text-align:center}
  .glp-weeks{flex-wrap:wrap;overflow-x:visible;gap:6px}
  .glp-wk{min-height:32px;padding:5px 10px;font-size:11.5px}
  .glp-ico-btn{min-height:34px;padding:6px 10px;font-size:11.5px}
  .glp-sec-link{min-height:32px;padding:5px 10px;font-size:11.5px}
}
`;

export function buildCourseGlossaryPage({
  course, examsList,
  glossaryItems,
  katexCss,
  baseCss,
  docOverflowScript,
}) {
  const REL = "../../";
  // Windows WebKit 在课程画布/学案跳转到私有词典时可能因跨文档快照崩溃。
  // 只让 WebKit 退出私有词典的跨文档转场。Chromium 两端需要保持一致的转场声明。
  const navigation = course.visibility === "local_private"
    ? "@supports (-webkit-hyphens:auto){@view-transition{navigation:none}}" : "";
  const code = String(course.code || course.id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2");
  const coreCount = glossaryItems.filter((x) => x.tier === "core").length;
  const bridgeCount = glossaryItems.length - coreCount;

  const appearances = glossaryItems.flatMap((it) => it.appearances);
  const sectionCount = new Set(appearances.map((a) => a.secId)).size;
  const covered = new Set(appearances.map((a) => a.chId));
  const chapters = course.chapters.filter((ch) => covered.has(ch.id)).map(({ id, title }) => ({
    id, title, short: id.toUpperCase().replace(/^CH(?=\d)/, "Ch"),
  }));
  const weekly = chapters.every((ch) => /^w\d+$/i.test(ch.id));
  const unit = weekly ? "周次" : "章节";

  const clientJs = `
(function(){
  var COURSE_ID=${JSON.stringify(course.id)};
  var CHAPTERS=${JSON.stringify(chapters).replace(/</g, "\\u003c")};
  var WKEY="learn.glossary.v1";
  var SKEY="learn.glossary.state."+COURSE_ID;
  var ITEMS=Array.isArray(window.__LEARN_GLOSSARY_DATA)?window.__LEARN_GLOSSARY_DATA:[];

  var state={
    tier:"core",
    week:"all",
    sort:"week",
    mask:"none",
    q:""
  };
  var restoredScrollY=0;

  function saveViewState(withScroll){
    try{
      sessionStorage.setItem(SKEY,JSON.stringify({
        tier:state.tier,
        week:state.week,
        sort:state.sort,
        mask:state.mask,
        q:state.q,
        scrollY:withScroll?Math.round(window.scrollY||0):0
      }));
    }catch(e){}
  }
  function loadViewState(){
    try{
      var raw=JSON.parse(sessionStorage.getItem(SKEY)||"null");
      if(!raw || typeof raw!=="object") return false;
      if(raw.tier==="core"||raw.tier==="all"||raw.tier==="bridge"||raw.tier==="weak") state.tier=raw.tier;
      if(CHAPTERS.some(function(ch){return ch.id===raw.week;})) state.week=raw.week;
      if(raw.sort==="week"||raw.sort==="az") state.sort=raw.sort;
      if(raw.mask==="none"||raw.mask==="zh"||raw.mask==="en") state.mask=raw.mask;
      if(typeof raw.q==="string") state.q=raw.q;
      if(typeof raw.scrollY==="number" && raw.scrollY>0) restoredScrollY=raw.scrollY;
      return true;
    }catch(e){return false;}
  }

  function loadWeak(fallback){
    try{
      var raw=JSON.parse(localStorage.getItem(WKEY)||"{}");
      return (raw && typeof raw==="object")?raw:{};
    }catch(e){return fallback||{};}
  }
  function saveWeak(map){
    try{localStorage.setItem(WKEY,JSON.stringify(map));}catch(e){}
  }
  var weakMap=loadWeak();
  function isWeak(slug){return !!weakMap[COURSE_ID+"::"+slug];}
  function toggleWeak(slug){
    // 其他标签页可能刚保存了另一门课的标记。
    weakMap=loadWeak(weakMap);
    var k=COURSE_ID+"::"+slug;
    if(weakMap[k]) delete weakMap[k];
    else weakMap[k]=Date.now();
    saveWeak(weakMap);
    return !!weakMap[k];
  }
  function countWeak(){
    var n=0;
    for(var i=0;i<ITEMS.length;i++){
      if(isWeak(ITEMS[i].slug)) n++;
    }
    return n;
  }

  var canSpeak=!!(window.speechSynthesis && typeof window.SpeechSynthesisUtterance==="function");
  function speakWord(raw){
    if(!canSpeak || !raw) return;
    try{
      window.speechSynthesis.cancel();
      var clean=String(raw).split("/")[0].replace(/\\([^)]*\\)/g,"").trim();
      if(!clean) return;
      var u=new SpeechSynthesisUtterance(clean);
      u.lang="en-US";
      u.rate=0.94;
      window.speechSynthesis.speak(u);
    }catch(e){}
  }

  function escHtml(s){
    return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  var listEl=document.getElementById("glp-list");
  var statEl=document.getElementById("glp-stat-txt");
  var qInp=document.getElementById("glp-q");
  var qClear=document.getElementById("glp-clear");
  var kpiWeak=document.getElementById("kpi-weak");
  var weakTabBtn=document.querySelector('[data-glp-tier="weak"]');

  function syncWeakCounts(){
    var wn=countWeak();
    if(kpiWeak) kpiWeak.textContent=String(wn);
    if(weakTabBtn) weakTabBtn.textContent="生疏词 ("+wn+")";
  }

  function cardHtml(it){
    var wk=isWeak(it.slug);
    var volIco=window.__learnIcon?window.__learnIcon("volume"):"";
    var starIco=window.__learnIcon?window.__learnIcon("star"):"";
    var akaHtml=(it.aka && it.aka.length)
      ? '<div class="glp-aka">= '+it.aka.map(escHtml).join(" / ")+'</div>'
      : "";
    var apps=it.appearances||[];
    var multiApp=apps.length>1;
    var trailHtml=apps.map(function(ap){
      var cls=ap.tier==="core"?"glp-sec-link is-core-app":"glp-sec-link";
      var tag=ap.tier==="core"?"精讲":"衔接";
      var txt=ap.anchorLabel
        ? (multiApp ? ("§"+ap.secId+" "+tag+" "+ap.anchorLabel+" ↗") : ("§"+ap.secId+" "+ap.anchorLabel+" ↗"))
        : ("§"+ap.secId+" "+tag+" ↗");
      var tip="§"+ap.secId+"（"+tag+"）"+(ap.anchorLabel?"，直达「"+ap.anchorLabel+"」":"");
      return '<a class="'+cls+'" href="'+escHtml(ap.href)+'" aria-label="'+escHtml(tip)+'">'+escHtml(txt)+'</a>';
    }).join("");
    return '<article class="glp-card'+(wk?' is-weak':'')+'" id="term-'+escHtml(it.slug)+'" data-term-slug="'+escHtml(it.slug)+'">'+
      '<div class="glp-card-top">'+
        '<div class="glp-term-head">'+
          '<div class="glp-term-line">'+
            '<span class="glp-en" lang="en">'+escHtml(it.en)+'</span>'+
            '<span class="glp-tier '+(it.tier==='core'?'is-core':'is-bridge')+'">'+(it.tier==='core'?'核心精讲':'英汉衔接')+'</span>'+
            (it.ph?'<span class="glp-ph">'+escHtml(it.ph)+'</span>':'')+
          '</div>'+
          akaHtml+
        '</div>'+
        '<div class="glp-card-acts">'+
          (canSpeak?'<button type="button" class="glp-ico-btn" data-glp-speak="'+escHtml(it.en)+'" aria-label="朗读 '+escHtml(it.en)+'">'+volIco+'</button>':'')+
          '<button type="button" class="glp-ico-btn'+(wk?' is-weak-on':'')+'" data-glp-weak="'+escHtml(it.slug)+'" aria-pressed="'+(wk?'true':'false')+'">'+starIco+'<span>'+(wk?'已标生疏':'生疏')+'</span></button>'+
        '</div>'+
      '</div>'+
      '<div class="glp-zh">'+it.zhHtml+'</div>'+
      '<p class="glp-def">'+(it.defHtml || (it.zhHtml+'。'))+'</p>'+
      (it.warnHtml?'<div class="glp-warn"><strong>易错提醒</strong>'+it.warnHtml+'</div>':'')+
      '<div class="glp-foot">'+
        '<div class="glp-trail">'+trailHtml+'</div>'+
        '<span class="glp-peek-hint">点卡片掀开</span>'+
      '</div>'+
    '</article>';
  }

  function render(animate){
    var rawQ=(state.q||"").trim().toLowerCase();
    var terms=rawQ?rawQ.split(/\\s+/).filter(Boolean):[];
    var filtered=ITEMS.filter(function(it){
      if(state.tier==="core" && it.tier!=="core") return false;
      if(state.tier==="bridge" && it.tier!=="bridge") return false;
      if(state.tier==="weak" && !isWeak(it.slug)) return false;
      if(state.week!=="all"){
        var hitWk=(it.appearances||[]).some(function(ap){return ap.chId===state.week;});
        if(!hitWk) return false;
      }
      if(terms.length){
        var blob=it.searchBlob||"";
        for(var i=0;i<terms.length;i++){
          if(blob.indexOf(terms[i])<0) return false;
        }
      }
      return true;
    });

    var paint=function(){
      listEl.setAttribute("data-mask",state.mask);
      if(statEl){
        var modeTxt=state.tier==="core"?"核心精讲":(state.tier==="bridge"?"英汉衔接":(state.tier==="weak"?"生疏词本":"全部词条"));
        statEl.textContent="当前显示 "+filtered.length+" / "+ITEMS.length+" 词，"+modeTxt+(state.mask!=="none"?"，点击卡片掀开答案":"");
      }
      if(!filtered.length){
        var emptyTxt=state.tier==="weak"
          ? "你还没有标记生疏词。浏览词条时点右上角「生疏」，考前即可在这里集中快刷。"
          : "当前筛选条件下没有匹配词条，试试切换到「全部词」或清空搜索词。";
        listEl.innerHTML='<div class="glp-empty">'+emptyTxt+'</div>';
        return;
      }

      if(state.sort==="az"){
        var sorted=filtered.slice().sort(function(a,b){
          return a.en.toLowerCase().localeCompare(b.en.toLowerCase());
        });
        var buckets={};
        var letters=[];
        sorted.forEach(function(it){
          var ch=(it.en.replace(/^[^a-zA-Z]+/,"")[0]||"#").toUpperCase();
          if(!buckets[ch]){buckets[ch]=[];letters.push(ch);}
          buckets[ch].push(it);
        });
        listEl.innerHTML=letters.map(function(L){
          return '<section class="glp-group"><div class="glp-group-hd"><h2>'+escHtml(L)+'</h2><span>'+buckets[L].length+' 词</span></div><div class="glp-grid">'+buckets[L].map(cardHtml).join("")+'</div></section>';
        }).join("");
      }else{
        var byWk={};
        filtered.forEach(function(it){
          var wid=state.week!=="all"?state.week:it.firstChId;
          if(!byWk[wid]) byWk[wid]=[];
          byWk[wid].push(it);
        });
        var parts=[];
        CHAPTERS.forEach(function(w){
          var arr=byWk[w.id];
          if(!arr || !arr.length) return;
          parts.push('<section class="glp-group"><div class="glp-group-hd"><h2>'+escHtml(w.title)+'</h2><span>'+arr.length+' 词</span></div><div class="glp-grid">'+arr.map(cardHtml).join("")+'</div></section>');
        });
        listEl.innerHTML=parts.join("");
      }
    };

    if(animate && window.__labSwap){
      window.__labSwap(listEl,paint,{dy:4});
    }else{
      paint();
    }
  }

  function syncSeg(segId, attr, val, instant){
    var seg=document.getElementById(segId);
    if(!seg) return;
    var active=null;
    seg.querySelectorAll("["+attr+"]").forEach(function(b){
      var on=b.getAttribute(attr)===val;
      b.classList.toggle("is-on",on);
      if(b.getAttribute("role")==="tab") b.setAttribute("aria-selected",on?"true":"false");
      if(on) active=b;
    });
    if(active && window.__labSyncSlider) window.__labSyncSlider(active, !!instant);
  }

  document.getElementById("glp-tier-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-glp-tier]");
    if(!b) return;
    state.tier=b.getAttribute("data-glp-tier");
    syncSeg("glp-tier-seg","data-glp-tier",state.tier,false);
    saveViewState(false);
    render(true);
  });
  document.getElementById("glp-sort-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-glp-sort]");
    if(!b) return;
    state.sort=b.getAttribute("data-glp-sort");
    syncSeg("glp-sort-seg","data-glp-sort",state.sort,false);
    saveViewState(false);
    render(true);
  });
  document.getElementById("glp-mask-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-glp-mask]");
    if(!b) return;
    state.mask=b.getAttribute("data-glp-mask");
    syncSeg("glp-mask-seg","data-glp-mask",state.mask,false);
    saveViewState(false);
    listEl.setAttribute("data-mask",state.mask);
    listEl.querySelectorAll(".glp-card.is-peek").forEach(function(c){c.classList.remove("is-peek");});
    if(statEl){
      var modeTxt=state.tier==="core"?"核心精讲":(state.tier==="bridge"?"英汉衔接":(state.tier==="weak"?"生疏词本":"全部词条"));
      var cnt=listEl.querySelectorAll(".glp-card").length;
      statEl.textContent="当前显示 "+cnt+" / "+ITEMS.length+" 词，"+modeTxt+(state.mask!=="none"?"，点击卡片掀开答案":"");
    }
  });
  document.getElementById("glp-weeks").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-glp-wk]");
    if(!b) return;
    state.week=b.getAttribute("data-glp-wk");
    document.querySelectorAll("#glp-weeks [data-glp-wk]").forEach(function(x){x.classList.toggle("is-on",x===b);});
    saveViewState(false);
    render(true);
  });
  qInp.addEventListener("input",function(){
    state.q=qInp.value||"";
    qClear.classList.toggle("is-show",!!state.q);
    if(state.q && state.tier==="core"){
      state.tier="all";
      syncSeg("glp-tier-seg","data-glp-tier","all",false);
    }
    saveViewState(false);
    render(false);
  });
  qClear.addEventListener("click",function(){
    qInp.value="";
    state.q="";
    qClear.classList.remove("is-show");
    saveViewState(false);
    render(true);
    try{qInp.focus({preventScroll:true});}catch(err){}
  });

  listEl.addEventListener("click",function(e){
    var secLink=e.target.closest&&e.target.closest("a.glp-sec-link");
    if(secLink){
      saveViewState(true);
      return;
    }
    var sp=e.target.closest&&e.target.closest("[data-glp-speak]");
    if(sp){
      e.stopPropagation();
      speakWord(sp.getAttribute("data-glp-speak"));
      return;
    }
    var wb=e.target.closest&&e.target.closest("[data-glp-weak]");
    if(wb){
      e.stopPropagation();
      var slug=wb.getAttribute("data-glp-weak");
      var on=toggleWeak(slug);
      var card=wb.closest(".glp-card");
      if(card) card.classList.toggle("is-weak",on);
      wb.classList.toggle("is-weak-on",on);
      wb.setAttribute("aria-pressed",on?"true":"false");
      var spn=wb.querySelector("span");
      if(spn) spn.textContent=on?"已标生疏":"生疏";
      syncWeakCounts();
      if(state.tier==="weak" && !on) render(true);
      if(window.__learnToast) window.__learnToast(on?"已加入本课生疏词本":"已移出生疏词本");
      return;
    }
    if(e.target.closest && e.target.closest("a")) return;
    if(state.mask!=="none"){
      var c=e.target.closest&&e.target.closest(".glp-card");
      if(c) c.classList.toggle("is-peek");
    }
  });

  function focusAnchorFromHash(){
    var h=(location.hash||"").replace(/^#/,"");
    if(!h || h.indexOf("term-")!==0) return;
    var slug=h.slice(5);
    var found=ITEMS.find(function(x){return x.slug===slug;});
    if(!found) return;
    if(state.tier!=="all" && found.tier!==state.tier){
      state.tier="all";
      syncSeg("glp-tier-seg","data-glp-tier","all",true);
    }
    if(state.week!=="all"){
      state.week="all";
      document.querySelectorAll("#glp-weeks [data-glp-wk]").forEach(function(x){
        x.classList.toggle("is-on",x.getAttribute("data-glp-wk")==="all");
      });
    }
    if(state.q){
      state.q="";
      qInp.value="";
      qClear.classList.remove("is-show");
    }
    render(false);
    var el=document.getElementById(h);
    if(el){
      var ty=Math.max(0,el.getBoundingClientRect().top+window.scrollY-88);
      if(window.__labScrollTo) window.__labScrollTo(ty,{duration:380});
      else window.scrollTo(0,ty);
      el.classList.add("is-flash");
      setTimeout(function(){el.classList.remove("is-flash");},1800);
    }
  }

  syncWeakCounts();
  var hasTermHash=(location.hash||"").indexOf("#term-")===0;
  if(!hasTermHash && loadViewState()){
    syncSeg("glp-tier-seg","data-glp-tier",state.tier,true);
    syncSeg("glp-sort-seg","data-glp-sort",state.sort,true);
    syncSeg("glp-mask-seg","data-glp-mask",state.mask,true);
    document.querySelectorAll("#glp-weeks [data-glp-wk]").forEach(function(x){
      x.classList.toggle("is-on",x.getAttribute("data-glp-wk")===state.week);
    });
    if(state.q){
      qInp.value=state.q;
      qClear.classList.add("is-show");
    }
  }
  render(false);
  if(!hasTermHash && restoredScrollY>0){
    requestAnimationFrame(function(){ window.scrollTo(0, restoredScrollY); });
  }
  window.addEventListener("pagehide",function(){ saveViewState(true); });
  focusAnchorFromHash();
  window.addEventListener("hashchange",focusAnchorFromHash);
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(course.title)} 双语术语词典 Learn</title>
${SITE_FAVICON}
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${GLOSSARY_CSS}${navigation}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: `${code} 双语术语词典`, ctxShort: "术语词典" })}
${courseSubnav({ active: "glossary", hasGlossary: true, exams: examsList })}
<main class="glp-wrap" id="main-content">
  <header class="glp-head">
    <div>
      <div class="glp-crumb">
        <a href="${REL}index.html">学习空间</a><span>/</span>
        <a href="index.html">${esc(course.title)}</a><span>/</span>
        <b>双语术语词典</b>
      </div>
      <h1>${esc(code)} 双语术语词典</h1>
      <p>收录《${esc(course.title)}》${chapters.length} ${weekly ? "周" : "章"}、${sectionCount} 节学案的术语。先看<strong>核心精讲词</strong>，也可切换到<strong>英汉衔接词</strong>或<strong>全部词</strong>。点击词条下方的节号，可回到原文。</p>
    </div>
    <div class="glp-head-acts">
      <a class="lab-btn" href="index.html" data-press>← 返回课程主页</a>
      <a class="lab-btn is-accent" href="${REL}review.html?course=${esc(course.id)}" data-press>${IC("target")} 概念快闪复盘</a>
    </div>
  </header>

  <section class="glp-kpis" aria-label="词典概览">
    <div class="glp-kpi">
      <small data-short="词">去重总词条</small>
      <b>${glossaryItems.length}</b>
    </div>
    <div class="glp-kpi is-core">
      <small data-short="精讲">核心概念精讲</small>
      <b>${coreCount}</b>
    </div>
    <div class="glp-kpi">
      <small data-short="衔接">英汉衔接必备</small>
      <b>${bridgeCount}</b>
    </div>
    <div class="glp-kpi is-weak">
      <small data-short="生疏">我标为生疏</small>
      <b id="kpi-weak">0</b>
    </div>
  </section>

  <section class="glp-toolbar" aria-label="词典筛选与检索">
    <div class="glp-row">
      <div class="glp-search">
        <span style="color:var(--ink2);display:inline-flex">${IC("search")}</span>
        <input type="search" id="glp-q" placeholder="搜英文、中文、同义词或节号…" aria-label="搜索双语术语">
        <button type="button" class="glp-clear" id="glp-clear">清空</button>
      </div>
      <div class="glp-seg" id="glp-tier-seg" data-slide-group data-slide-clip role="tablist" aria-label="按词条分层筛选">
        <button type="button" class="is-on" data-glp-tier="core" role="tab" aria-selected="true">核心精讲 (${coreCount})</button>
        <button type="button" data-glp-tier="all" role="tab" aria-selected="false">全部词 (${glossaryItems.length})</button>
        <button type="button" data-glp-tier="bridge" role="tab" aria-selected="false">英汉衔接 (${bridgeCount})</button>
        <button type="button" data-glp-tier="weak" role="tab" aria-selected="false">生疏词 (0)</button>
      </div>
    </div>
    <div class="glp-row">
      <div class="glp-weeks" id="glp-weeks" data-drag-scroll data-scroll-fade role="group" aria-label="按${unit}筛选">
        <button type="button" class="glp-wk is-on" data-glp-wk="all">全部${unit}</button>
        ${chapters.map((w) => `<button type="button" class="glp-wk" data-glp-wk="${esc(w.id)}">${esc(w.short)}</button>`).join("")}
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="glp-seg" id="glp-sort-seg" data-slide-group data-slide-clip role="group" aria-label="排序方式">
          <button type="button" class="is-on" data-glp-sort="week">按${unit}</button>
          <button type="button" data-glp-sort="az">A–Z</button>
        </div>
        <div class="glp-seg" id="glp-mask-seg" data-slide-group data-slide-clip role="group" aria-label="自测遮挡">
          <button type="button" class="is-on" data-glp-mask="none">双语全显</button>
          <button type="button" data-glp-mask="zh">遮中文</button>
          <button type="button" data-glp-mask="en">遮英文</button>
        </div>
      </div>
    </div>
  </section>

  <div class="glp-stat"><span id="glp-stat-txt"></span></div>
  <div class="glp-list" id="glp-list" data-mask="none"></div>
</main>
${siteSearchMount(REL)}
${docOverflowScript}
<script src="glossary-data.js"></script>
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${clientJs}</script>
</body></html>`;
}
