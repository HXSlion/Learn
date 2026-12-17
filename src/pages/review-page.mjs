/* ============================================================
   Learn · 跨课薄弱点与 FSRS 复盘台（review.html）
   - 统一读取 LearnStore 账本（learn.ledger.v1）并双向兼容 learn.drills.v1
   - 三模式切换：FSRS 专注重刷 / 错因诊断清单 / A4 错题急救单
   - 100% 离线 KaTeX 渲染，支持随机盲抽热身、错因统计与单课直达（?course=<id>）
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { ERROR_TAGS } from "../core/archetypes.mjs";
import { siteTopbar } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";

const REVIEW_CSS = `
.rv-wrap{max-width:1100px;margin:0 auto;padding:28px 24px 88px}
.rv-head{
  display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:20px;padding-bottom:16px;border-bottom:2px dashed var(--line-hair);
}
.rv-head-l h1{margin:0 0 6px;font:800 clamp(24px,3.2vw,34px)/1.18 var(--round);color:var(--ink)}
.rv-head-l p{margin:0;font-size:14px;line-height:1.65;color:var(--ink2)}
.rv-head-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.rv-kpis{
  display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:18px;
}
.rv-kpi{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:3px 3px 0 var(--line);padding:14px 16px;display:flex;flex-direction:column;gap:4px;
}
.rv-kpi small{font:800 12px var(--sans);color:var(--ink2)}
.rv-kpi b{font:800 28px/1.1 var(--round);color:var(--ink);font-variant-numeric:tabular-nums}
.rv-kpi.is-due b{color:var(--primary)}
.rv-kpi.is-pit b{color:var(--xa-mark)}
.rv-kpi.is-ok b{color:var(--accent)}

.rv-bar{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:var(--shadow);padding:11px 14px;margin-bottom:16px;
}
.rv-seg{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface-2);--thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .rv-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.rv-seg button{
  border:0;border-radius:8px;background:transparent;color:var(--ink2);
  font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;white-space:nowrap;
}
.rv-seg button.is-on{color:var(--on-accent)}

.rv-filters{display:flex;flex-direction:column;gap:8px;margin-bottom:18px}
.rv-frow{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.rv-flbl{font:800 12px var(--sans);color:var(--ink2);margin-right:4px}
.rv-chip{
  padding:5px 11px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface);color:var(--ink2);font:800 12px/1.15 var(--sans);
  cursor:pointer;-webkit-user-select:none;user-select:none;
  transition:background var(--dur-fast),color var(--dur-fast);
}
.rv-chip:hover{background:var(--primary-bg);color:var(--ink)}
.rv-chip.is-on{background:var(--accent);color:var(--on-accent);box-shadow:2px 2px 0 var(--line)}
.xa-night .rv-chip.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}

.rv-pane{display:none}
.rv-pane.is-on{display:block;animation:lab-pop-in 220ms var(--ease-out) both}

/* ── 1. FSRS 专注重刷舞台 ── */
.rv-stage{
  max-width:780px;margin:0 auto;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:20px;
  box-shadow:5px 5px 0 var(--line);padding:22px 24px;
}
.rv-card-top{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  padding-bottom:12px;margin-bottom:14px;border-bottom:1.5px dashed var(--lab-border-soft);
}
.rv-card-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.rv-badge{
  font:800 11.5px/1 var(--sans);padding:4px 9px;border-radius:999px;
  border:1.5px solid var(--line);background:var(--lab-surface-2);color:var(--ink);
}
.rv-badge.is-pit{background:var(--primary-bg);border-color:var(--xa-mark);color:var(--xa-mark)}
.rv-badge.is-due{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-deep)}
.xa-night .rv-badge.is-due{background:var(--night-pill-bg,var(--accent-deep));color:var(--on-accent)}
.rv-q{font-size:1.06em;line-height:2.1;color:var(--ink);margin-bottom:14px}
.rv-ans-box{
  border:2px dashed var(--lab-border-soft);border-radius:14px;
  background:var(--lab-surface-2);padding:14px 16px;margin-top:12px;
  font-size:.96em;line-height:2;color:var(--ink);
}
.rv-tags-row{
  display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:14px;
  padding-top:12px;border-top:1.5px dashed var(--lab-border-soft);
}
.rv-tbtn{
  padding:4px 10px;border:1.5px solid var(--line);border-radius:999px;
  background:var(--lab-surface-2);color:var(--ink2);font:800 11.5px var(--sans);cursor:pointer;
}
.rv-tbtn:hover{background:var(--primary-bg);color:var(--ink)}
.rv-tbtn.is-on{background:var(--xa-mark);color:#fff}
.xa-night .rv-tbtn.is-on{background:#C87D28;color:#12101A}

.rv-grade-row{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px;
}
.rv-gbtn{
  display:flex;flex-direction:column;align-items:center;gap:3px;
  padding:11px 10px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface-2);color:var(--ink);cursor:pointer;
  box-shadow:2px 2px 0 var(--line);
  transition:transform var(--dur-fast),background var(--dur-fast);
}
.rv-gbtn:hover{transform:translateY(-2px);background:var(--primary-bg)}
.rv-gbtn b{font:800 14px var(--round)}
.rv-gbtn small{font:700 11.5px var(--sans);color:var(--ink2)}
.rv-gbtn.g-pit{border-color:var(--xa-mark)}
.rv-gbtn.g-ok{background:var(--accent);color:var(--on-accent)}
.rv-gbtn.g-ok small{color:var(--on-accent);opacity:.88}
.xa-night .rv-gbtn.g-ok{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}

.rv-empty{
  text-align:center;padding:34px 20px;border:2px dashed var(--lab-border-soft);
  border-radius:18px;background:var(--lab-surface);
}
.rv-empty h3{margin:0 0 8px;font:800 18px var(--round);color:var(--ink)}
.rv-empty p{margin:0 auto 16px;max-width:440px;font-size:13.5px;line-height:1.7;color:var(--ink2)}

/* ── 2. 错因诊断清单 ── */
.rv-diag-grid{display:grid;grid-template-columns:300px minmax(0,1fr);gap:18px;align-items:start}
.rv-diag-box{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:var(--shadow);padding:16px 18px;
}
.rv-diag-box h3{margin:0 0 12px;font:800 15px var(--round);color:var(--ink)}
.rv-dbar-row{display:flex;flex-direction:column;gap:5px;margin-bottom:11px}
.rv-dbar-top{display:flex;justify-content:space-between;font:700 12.5px var(--sans);color:var(--ink)}
.rv-dbar-top b{font-family:ui-monospace,monospace;color:var(--xa-mark)}
.rv-dbar-track{height:8px;border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);overflow:hidden}
.rv-dbar-track i{display:block;height:100%;background:var(--xa-mark);border-radius:999px}

.rv-list{display:flex;flex-direction:column;gap:10px}
.rv-item{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:15px;
  padding:14px 16px;box-shadow:2px 2px 0 var(--line);
}
.rv-item.st-pit{border-color:var(--xa-mark)}
.rv-item.st-ok{border-color:var(--accent)}
.rv-item-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.rv-item-q{font-size:.96em;line-height:1.9;color:var(--ink)}
.rv-item-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px;font:700 12px var(--sans);color:var(--ink2)}

/* ── 3. A4 错题急救单 ── */
.rv-a4-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.rv-a4-sheet{
  background:#fff;color:#111;border:2px solid var(--line);border-radius:14px;
  box-shadow:var(--shadow);padding:22px 24px;
}
.rv-a4-hd{
  display:flex;justify-content:space-between;align-items:baseline;gap:12px;
  padding-bottom:10px;margin-bottom:14px;border-bottom:2px solid #1D1B3A;
}
.rv-a4-hd h2{margin:0;font:800 19px var(--round);color:#1D1B3A}
.rv-a4-hd span{font:700 12px var(--sans);color:#555}
.rv-a4-cols{column-count:2;column-gap:20px}
.rv-a4-card{
  break-inside:avoid;border:1.5px solid #2C2A4A;border-radius:10px;
  padding:10px 12px;margin-bottom:12px;background:#fff;color:#111;font-size:12.5px;line-height:1.7;
}
.rv-a4-card .a4-m{font:800 11px var(--sans);color:#555;margin-bottom:4px;display:flex;justify-content:space-between;gap:6px}
.rv-a4-card .a4-a{margin-top:6px;padding-top:5px;border-top:1px dashed #bbb;color:#222}

@media (max-width:860px){
  .rv-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
  .rv-diag-grid{grid-template-columns:minmax(0,1fr)}
  .rv-a4-cols{column-count:1}
}
@media (max-width:560px){
  .rv-wrap{padding:16px 14px 72px}
  .rv-stage{padding:16px 14px}
  .rv-grade-row{grid-template-columns:1fr}
}
@media print{
  .site-bar,.rv-head,.rv-kpis,.rv-bar,.rv-filters,.rv-a4-bar,#rv-pane-queue,#rv-pane-list{display:none!important}
  #rv-pane-a4{display:block!important}
  .rv-wrap{max-width:none;padding:0;margin:0}
  .rv-a4-sheet{border:0;box-shadow:none;padding:0;border-radius:0}
  .rv-a4-cols{column-count:2!important;column-gap:16px}
}
`;

export function buildReviewPage({ courses, drillBank, katexCss, baseCss, docOverflowScript }) {
  const courseList = courses.map((c) => ({
    id: c.id,
    code: String(c.code || c.id).toUpperCase().replace(/^([A-Z]+)(\d)/, "$1 $2"),
    title: c.title,
  }));

  const body = `<div class="rv-wrap">
  <header class="rv-head">
    <div class="rv-head-l">
      <h1>薄弱点与间隔复盘台</h1>
      <p>自动汇总全站自测的「再刷 / 踩坑」与错因标签，按轻量间隔重复节奏安排考前精准重刷。</p>
    </div>
    <div class="rv-head-acts">
      <button type="button" class="lab-btn" id="rv-random-5">${IC("zap")} 随机盲抽 5 题热身</button>
      <a class="lab-btn is-ghost" href="index.html">← 返回首页</a>
    </div>
  </header>

  <section class="rv-kpis" aria-label="薄弱点概览">
    <div class="rv-kpi is-due"><small>今日到期必刷</small><b id="kpi-due">0</b></div>
    <div class="rv-kpi is-pit"><small>踩坑待复盘</small><b id="kpi-pit">0</b></div>
    <div class="rv-kpi"><small>再刷巩固中</small><b id="kpi-fuzzy">0</b></div>
    <div class="rv-kpi is-ok"><small>已稳固掌握</small><b id="kpi-ok">0</b></div>
  </section>

  <div class="rv-bar">
    <div class="rv-seg" id="rv-mode-seg" data-slide-group role="tablist" aria-label="复盘模式">
      <button type="button" class="is-on" data-rv-mode="queue">间隔重刷队列</button>
      <button type="button" data-rv-mode="list">错因诊断清单</button>
      <button type="button" data-rv-mode="a4">A4 错题急救单</button>
    </div>
    <span id="rv-status-txt" style="font:700 12.5px var(--sans);color:var(--ink2)">正在同步本地账本…</span>
  </div>

  <div class="rv-filters">
    <div class="rv-frow" id="rv-course-filters">
      <span class="rv-flbl">课程：</span>
      <button type="button" class="rv-chip is-on" data-rv-course="all">全部课程</button>
      ${courseList.map((c) => `<button type="button" class="rv-chip" data-rv-course="${c.id}">${c.code} · ${c.title}</button>`).join("")}
    </div>
    <div class="rv-frow" id="rv-tag-filters">
      <span class="rv-flbl">错因：</span>
      <button type="button" class="rv-chip is-on" data-rv-tag="all">全部错因</button>
      ${ERROR_TAGS.map((tg) => `<button type="button" class="rv-chip" data-rv-tag="${tg.id}">${tg.label}</button>`).join("")}
    </div>
  </div>

  <section class="rv-pane is-on" id="rv-pane-queue"></section>
  <section class="rv-pane" id="rv-pane-list"></section>
  <section class="rv-pane" id="rv-pane-a4"></section>
</div>`;

  const pageJs = `
(function(){
  var BANK=${JSON.stringify(drillBank)};
  var TAGS=${JSON.stringify(ERROR_TAGS)};
  var BANK_BY_KEY={};
  BANK.forEach(function(b){BANK_BY_KEY[b.key]=b;});
  var TAG_MAP={};
  TAGS.forEach(function(t){TAG_MAP[t.id]=t;});

  var mode="queue";
  var courseFilter="all";
  var tagFilter="all";
  var randomPool=null;
  var curKey=null;
  var ansOpen=false;

  try{
    var sp=new URLSearchParams(location.search);
    var qc=sp.get("course");
    if(qc) courseFilter=qc;
  }catch(e){}

  /* 启动时兼容旧版 learn.drills.v1，自动把尚未入账的历史盖章补录进统一账本 */
  function hydrateFromDrills(){
    if(!window.LearnStore || !window.LearnStore.getLedger) return;
    var drills={};
    try{drills=JSON.parse(localStorage.getItem("learn.drills.v1")||"{}")||{};}catch(e){}
    var ledger=window.LearnStore.getLedger();
    Object.keys(drills).forEach(function(lessonId){
      var secMap=drills[lessonId];
      if(!secMap || typeof secMap!=="object") return;
      Object.keys(secMap).forEach(function(drillId){
        var st=secMap[drillId];
        if(!st || st==="none") return;
        var k=lessonId+"::"+drillId;
        if(!ledger[k] && BANK_BY_KEY[k]){
          var b=BANK_BY_KEY[k];
          window.LearnStore.upsertLedger({
            key:k,courseId:b.courseId,courseTitle:b.courseTitle,lessonId:lessonId,
            drillId:drillId,secId:b.secId,secTitle:b.secTitle,href:b.href,
            kind:"drill",qPlain:b.qPlain,state:st,errorTag:"",keepSchedule:true
          });
        }
      });
    });
  }

  function syncLegacyDrill(lessonId, drillId, st){
    if(!lessonId || !drillId) return;
    try{
      var all=JSON.parse(localStorage.getItem("learn.drills.v1")||"{}")||{};
      if(!all[lessonId]) all[lessonId]={};
      all[lessonId][drillId]=st;
      localStorage.setItem("learn.drills.v1",JSON.stringify(all));
    }catch(e){}
  }

  function getTrackedRecords(){
    var map=(window.LearnStore&&window.LearnStore.getLedger)?window.LearnStore.getLedger():{};
    var out=[];
    Object.keys(map).forEach(function(k){
      var r=map[k];
      if(!r || !r.state || r.state==="none") return;
      if(courseFilter!=="all" && r.courseId!==courseFilter) return;
      if(tagFilter!=="all" && r.errorTag!==tagFilter) return;
      out.push(Object.assign({},BANK_BY_KEY[k]||{},r));
    });
    return out;
  }

  function buildQueue(){
    if(Array.isArray(randomPool) && randomPool.length){
      return randomPool.map(function(k){
        var map=(window.LearnStore&&window.LearnStore.getLedger)?window.LearnStore.getLedger():{};
        return Object.assign({},BANK_BY_KEY[k]||{},map[k]||{key:k,state:"none",errorTag:""});
      });
    }
    var now=Date.now();
    var recs=getTrackedRecords().filter(function(r){
      return r.state==="pit" || r.state==="fuzzy" || (r.dueAt && r.dueAt<=now);
    });
    recs.sort(function(a,b){
      var pa=a.state==="pit"?0:(a.state==="fuzzy"?1:2);
      var pb=b.state==="pit"?0:(b.state==="fuzzy"?1:2);
      if(pa!==pb) return pa-pb;
      return Number(a.dueAt||0)-Number(b.dueAt||0);
    });
    return recs;
  }

  function fmtDue(r){
    if(r.state==="pit") return "立即重刷";
    if(!r.dueAt) return "待安排";
    var diff=r.dueAt-Date.now();
    if(diff<=0) return "已到期";
    var d=Math.ceil(diff/86400000);
    return d+" 天后复查";
  }

  function updateKPIs(){
    var st=window.LearnStore&&window.LearnStore.getLedgerStats
      ? window.LearnStore.getLedgerStats(courseFilter==="all"?"":courseFilter)
      : {total:0,dueNow:0,pit:0,fuzzy:0,ok:0};
    document.getElementById("kpi-due").textContent=String(st.dueNow);
    document.getElementById("kpi-pit").textContent=String(st.pit);
    document.getElementById("kpi-fuzzy").textContent=String(st.fuzzy);
    document.getElementById("kpi-ok").textContent=String(st.ok);
    document.getElementById("rv-status-txt").textContent=randomPool
      ? ("随机盲抽热身中 · 剩余 "+randomPool.length+" 题")
      : ("账本共追踪 "+st.total+" 题 · 今日到期 "+st.dueNow+" 题");
  }

  function renderQueuePane(){
    var el=document.getElementById("rv-pane-queue");
    var q=buildQueue();
    if(!q.length){
      curKey=null;
      el.innerHTML='<div class="rv-empty">'+
        '<h3>当前筛选下没有待复盘题目</h3>'+
        '<p>你在任意学案自测区点过「再刷」或「踩坑」的题目都会自动汇聚到这里，并按间隔重复节奏安排考前重刷。也可以先点下方按钮直接盲抽 5 题热身。</p>'+
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">'+
          '<button type="button" class="lab-btn is-accent" data-rv-start-rand>'+window.__learnIcon("zap")+' 随机盲抽 5 题实战</button>'+
          '<a class="lab-btn is-ghost" href="index.html">去逛学案</a>'+
        '</div>'+
      '</div>';
      return;
    }
    var item=q.find(function(x){return x.key===curKey;})||q[0];
    curKey=item.key;
    var stLabel=item.state==="pit"?"踩坑复盘":(item.state==="fuzzy"?"再刷巩固":(item.state==="ok"?"到期复查":"盲抽热身"));
    el.innerHTML='<article class="rv-stage">'+
      '<div class="rv-card-top">'+
        '<div class="rv-card-meta">'+
          '<span class="rv-badge '+(item.state==="pit"?"is-pit":"is-due")+'">'+stLabel+'</span>'+
          '<span class="rv-badge">'+(item.courseTitle||"课程")+' · §'+(item.secId||"")+'</span>'+
          '<span style="font:700 12px var(--sans);color:var(--ink2)">队列剩余 '+q.length+' 题</span>'+
        '</div>'+
        (item.href?'<a class="lab-btn is-ghost" href="'+item.href+'" style="padding:5px 10px;font-size:12px">回到原学案 →</a>':'')+
      '</div>'+
      '<div class="rv-q">'+(item.qHtml||item.qPlain||"（题干缺失）")+'</div>'+
      '<div><button type="button" class="lab-btn" data-rv-toggle-ans>'+(ansOpen?"收起参考答案":"核对参考答案")+'</button></div>'+
      (ansOpen?'<div class="rv-ans-box">'+(item.aHtml||"请点击右上角回到原学案核对完整解析。")+'</div>':'')+
      '<div class="rv-tags-row">'+
        '<span class="rv-flbl">错因归类：</span>'+
        TAGS.map(function(tg){
          return '<button type="button" class="rv-tbtn'+(item.errorTag===tg.id?" is-on":"")+'" data-rv-set-tag="'+tg.id+'">'+tg.label+'</button>';
        }).join("")+
      '</div>'+
      '<div class="rv-grade-row">'+
        '<button type="button" class="rv-gbtn g-pit" data-rv-grade="pit"><b>! 仍踩坑</b><small>留在队尾 · 立即重刷</small></button>'+
        '<button type="button" class="rv-gbtn" data-rv-grade="fuzzy"><b>? 有印象</b><small>1 天后再复查</small></button>'+
        '<button type="button" class="rv-gbtn g-ok" data-rv-grade="ok"><b>✓ 已拿下</b><small>拉长间隔 · 移出今日队列</small></button>'+
      '</div>'+
    '</article>';
  }

  function renderListPane(){
    var el=document.getElementById("rv-pane-list");
    var allCourseRecs=(window.LearnStore&&window.LearnStore.getLedgerStats)
      ? window.LearnStore.getLedgerStats(courseFilter==="all"?"":courseFilter)
      : {byTag:{triage:0,concept:0,boundary:0,slip:0}};
    var maxTag=1;
    TAGS.forEach(function(tg){maxTag=Math.max(maxTag,allCourseRecs.byTag[tg.id]||0);});
    var diagHtml='<aside class="rv-diag-box"><h3>未掌握题错因分布</h3>'+
      TAGS.map(function(tg){
        var n=allCourseRecs.byTag[tg.id]||0;
        var pct=Math.round(n/maxTag*100);
        return '<div class="rv-dbar-row">'+
          '<div class="rv-dbar-top"><span>'+tg.label+'</span><b>'+n+'</b></div>'+
          '<div class="rv-dbar-track"><i style="width:'+pct+'%"></i></div>'+
        '</div>';
      }).join("")+
      '<p style="margin:12px 0 0;font-size:12px;line-height:1.6;color:var(--ink2)">高频错因集中在「判型错」时，建议优先刷考前 5 秒判型；集中在「边界漏」时，重点复查避坑清单。</p>'+
    '</aside>';

    var recs=getTrackedRecords();
    recs.sort(function(a,b){return Number(b.updatedAt||0)-Number(a.updatedAt||0);});
    var listHtml=recs.length
      ? '<div class="rv-list">'+recs.map(function(r){
          var tg=TAG_MAP[r.errorTag];
          var stTxt=r.state==="pit"?"踩坑":(r.state==="fuzzy"?"再刷":"已掌握");
          return '<article class="rv-item st-'+r.state+'">'+
            '<div class="rv-item-hd">'+
              '<div class="rv-card-meta">'+
                '<span class="rv-badge'+(r.state==="pit"?" is-pit":"")+'">'+stTxt+'</span>'+
                '<span class="rv-badge">'+(r.courseTitle||"")+' · §'+(r.secId||"")+'</span>'+
                (tg?'<span class="rv-badge is-pit">'+tg.label+'</span>':'')+
              '</div>'+
              (r.href?'<a class="lab-btn is-ghost" href="'+r.href+'" style="padding:4px 9px;font-size:12px">原学案 →</a>':'')+
            '</div>'+
            '<div class="rv-item-q">'+(r.qHtml||r.qPlain||"")+'</div>'+
            '<div class="rv-item-foot">'+
              '<span>下次复查：'+fmtDue(r)+' · 已连对 '+(r.reps||0)+' 次</span>'+
              '<button type="button" class="lab-btn is-ghost" data-rv-remove="'+r.key+'" style="padding:3px 8px;font-size:11.5px">移出账本</button>'+
            '</div>'+
          '</article>';
        }).join("")+'</div>'
      : '<div class="rv-empty"><h3>暂无追踪记录</h3><p>在任意学案的自测题点击「已掌握 / 再刷 / 踩坑」后，这里会自动形成完整的错因诊断档案。</p></div>';

    el.innerHTML='<div class="rv-diag-grid">'+diagHtml+listHtml+'</div>';
  }

  function renderA4Pane(){
    var el=document.getElementById("rv-pane-a4");
    var weak=getTrackedRecords().filter(function(r){return r.state!=="ok";});
    if(!weak.length){
      el.innerHTML='<div class="rv-empty"><h3>当前筛选下没有未掌握错题</h3><p>只有标记为「再刷」或「踩坑」的题目会自动编入 A4 考前错题急救单。</p></div>';
      return;
    }
    var today=new Date().toISOString().slice(0,10);
    el.innerHTML='<div class="rv-a4-bar">'+
      '<span style="font:700 13px var(--sans);color:var(--ink2)">已自动整理 '+weak.length+' 道未掌握薄弱题，打印时自动隐藏网页工具栏并保持双栏省墨排版。</span>'+
      '<button type="button" class="lab-btn is-accent" id="rv-do-print">'+window.__learnIcon("printer")+' 立即打印 A4 急救单</button>'+
    '</div>'+
    '<div class="rv-a4-sheet">'+
      '<div class="rv-a4-hd"><h2>Learn · 考前错题急救单</h2><span>共 '+weak.length+' 题 · 生成于 '+today+'</span></div>'+
      '<div class="rv-a4-cols">'+weak.map(function(r,idx){
        var tg=TAG_MAP[r.errorTag];
        return '<div class="rv-a4-card">'+
          '<div class="a4-m"><span>#'+(idx+1)+' · '+(r.courseTitle||"")+' §'+(r.secId||"")+'</span><span>'+(tg?tg.short:(r.state==="pit"?"踩坑":"再刷"))+'</span></div>'+
          '<div>'+(r.qHtml||r.qPlain||"")+'</div>'+
          (r.aHtml?'<div class="a4-a"><b>解析：</b>'+r.aHtml+'</div>':'')+
        '</div>';
      }).join("")+'</div>'+
    '</div>';
  }

  function renderAll(){
    updateKPIs();
    document.querySelectorAll("#rv-course-filters [data-rv-course]").forEach(function(b){
      b.classList.toggle("is-on",b.getAttribute("data-rv-course")===courseFilter);
    });
    document.querySelectorAll("#rv-tag-filters [data-rv-tag]").forEach(function(b){
      b.classList.toggle("is-on",b.getAttribute("data-rv-tag")===tagFilter);
    });
    document.querySelectorAll("#rv-mode-seg [data-rv-mode]").forEach(function(b){
      b.classList.toggle("is-on",b.getAttribute("data-rv-mode")===mode);
    });
    ["queue","list","a4"].forEach(function(m){
      var p=document.getElementById("rv-pane-"+m);
      if(p) p.classList.toggle("is-on",m===mode);
    });
    if(mode==="queue") renderQueuePane();
    else if(mode==="list") renderListPane();
    else renderA4Pane();
  }

  function startRandom5(){
    var pool=BANK.filter(function(b){return courseFilter==="all" || b.courseId===courseFilter;});
    if(!pool.length){
      if(window.__learnToast) window.__learnToast("当前筛选下暂无可抽取的自测题");
      return;
    }
    var copy=pool.slice();
    for(var i=copy.length-1;i>0;i--){
      var j=Math.floor(Math.random()*(i+1));
      var tmp=copy[i];copy[i]=copy[j];copy[j]=tmp;
    }
    randomPool=copy.slice(0,5).map(function(x){return x.key;});
    mode="queue";
    curKey=randomPool[0];
    ansOpen=false;
    renderAll();
    var seg=document.getElementById("rv-mode-seg");
    if(seg && seg.__syncSlider) seg.__syncSlider(false);
    if(window.__learnToast) window.__learnToast("已抽取 "+randomPool.length+" 题进入盲测热身");
  }

  document.getElementById("rv-random-5").addEventListener("click",startRandom5);
  document.getElementById("rv-mode-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-rv-mode]");
    if(!b) return;
    mode=b.getAttribute("data-rv-mode");
    renderAll();
    if(window.__labSyncSlider) window.__labSyncSlider(b);
  });
  document.getElementById("rv-course-filters").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-rv-course]");
    if(!b) return;
    courseFilter=b.getAttribute("data-rv-course");
    randomPool=null;
    curKey=null;ansOpen=false;
    renderAll();
  });
  document.getElementById("rv-tag-filters").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-rv-tag]");
    if(!b) return;
    tagFilter=b.getAttribute("data-rv-tag");
    randomPool=null;
    curKey=null;ansOpen=false;
    renderAll();
  });

  document.addEventListener("click",function(e){
    if(e.target.closest&&e.target.closest("[data-rv-start-rand]")){startRandom5();return;}
    if(e.target.closest&&e.target.closest("#rv-do-print")){window.print();return;}
    var ta=e.target.closest&&e.target.closest("[data-rv-toggle-ans]");
    if(ta){ansOpen=!ansOpen;renderQueuePane();return;}

    var stBtn=e.target.closest&&e.target.closest("[data-rv-set-tag]");
    if(stBtn && curKey && window.LearnStore){
      var tg=stBtn.getAttribute("data-rv-set-tag");
      var map=window.LearnStore.getLedger();
      var prev=map[curKey];
      var b=BANK_BY_KEY[curKey]||{};
      var nextTag=(prev && prev.errorTag===tg)?"":tg;
      window.LearnStore.upsertLedger(Object.assign({},b,{
        key:curKey,
        state:(prev&&prev.state&&prev.state!=="none")?prev.state:"pit",
        errorTag:nextTag,
        keepSchedule:true
      }));
      renderAll();
      return;
    }

    var gb=e.target.closest&&e.target.closest("[data-rv-grade]");
    if(gb && curKey && window.LearnStore){
      var v=gb.getAttribute("data-rv-grade");
      var rect=gb.getBoundingClientRect();
      var b=BANK_BY_KEY[curKey]||{};
      window.LearnStore.upsertLedger(Object.assign({},b,{
        key:curKey,
        state:v,
        errorTag:v==="ok"?"":undefined,
        keepSchedule:false
      }));
      syncLegacyDrill(b.lessonId,b.drillId,v);
      if(v==="ok" && window.__labBurst) window.__labBurst(rect.left+rect.width/2,rect.top+rect.height/2);
      if(Array.isArray(randomPool)){
        randomPool=randomPool.filter(function(k){return k!==curKey;});
        if(v==="pit") randomPool.push(curKey);
        if(!randomPool.length){
          randomPool=null;
          if(window.__learnToast) window.__learnToast("本轮 5 题盲测已完成！");
        }
      }
      curKey=null;
      ansOpen=false;
      renderAll();
      return;
    }

    var rm=e.target.closest&&e.target.closest("[data-rv-remove]");
    if(rm && window.LearnStore){
      var k=rm.getAttribute("data-rv-remove");
      var b=BANK_BY_KEY[k];
      window.LearnStore.removeLedger(k);
      if(b) syncLegacyDrill(b.lessonId,b.drillId,"none");
      renderAll();
      if(window.__learnToast) window.__learnToast("已移出薄弱点账本");
    }
  });

  hydrateFromDrills();
  renderAll();
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>薄弱点与复盘台 · Learn</title>
<style>${katexCss}</style>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${REVIEW_CSS}</style>
</head>
<body class="xa has-topbar" data-rel="">
${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: "", ctx: "薄弱点复盘台" })}
${body}
${siteSearchMount("")}
${docOverflowScript}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${pageJs}</script>
</body>
</html>`;
}
