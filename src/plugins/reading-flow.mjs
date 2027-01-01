/* ============================================================
   Learn Plugin · 滚动阅读航图 + 移动 53px 吸顶阶段条 + 专注居中模式（L1/L2）
   - 有概念图的学案在顺读顶部使用节点横轨
   - 无图学案保留按学科归纳的阶段，桌面右栏、平板和手机吸顶横轨
   ============================================================ */

export const READING_FLOW_CSS = `
@media screen{
  body:not(:has(#mv-scroll.is-on[data-read-mode="scroll"])) :is(.scroll-ribbon-wrap,.mob-stage-bar,.rail){display:none!important}
  body:not(:has(#mv-scroll.is-on[data-read-mode="scroll"])) #btn-focus{display:none!important}
  body.is-focus .mob-stage-bar{display:flex}
  .is-node-track ~ #mv-scroll [data-stage-anchor]{scroll-margin-top:calc(var(--topbar-h,56px) + 72px)}
  body.has-topbar .rail{
    max-height:calc(100vh - var(--topbar-h,56px) - 88px);
    max-height:calc(100dvh - var(--topbar-h,56px) - 88px);
    overflow-y:auto;padding-bottom:16px;
  }
}
.scroll-ribbon-wrap{
  position:fixed;left:0;right:0;top:var(--topbar-h,56px);height:5px;transform:translateY(-100%);z-index:81;
  background:var(--lab-surface-3);border-bottom:1.5px solid var(--line);
  pointer-events:none;
}
.scroll-ribbon{
  height:100%;width:100%;transform-origin:0 50%;transform:scaleX(0);
  background:linear-gradient(90deg,var(--accent) 0 58%,var(--primary) 58% 84%,var(--xa-mark) 84% 100%);
}
html[data-motion="off"] .scroll-ribbon{animation:none}
@media (prefers-reduced-motion:no-preference){
  @supports (animation-timeline:scroll()){
    @keyframes lab-grow-x{from{transform:scaleX(0)}to{transform:scaleX(1)}}
    .scroll-ribbon{
      animation:lab-grow-x auto linear;
      animation-timeline:scroll(root block);
    }
  }
}

/* ── 全站学案统一：零左轨幽灵占位 + 居中舒展主栏（740–780px）+ 右栏协调配对 + 左缘小提手 / 移动底抽屉 ── */
body.has-side-drawer .app{
  grid-template-columns:minmax(0,var(--read-max,760px)) var(--w-rail);
  justify-content:center;
  max-width:1260px;gap:40px;padding:0 28px;
}
body.has-side-drawer .app > main{
  grid-column:1;max-width:100%;width:100%;margin:0;
}
body.has-side-drawer .app > .rail{
  grid-column:2;justify-self:start;width:var(--w-rail);
}
body.has-side-drawer.is-focus .app{
  grid-template-columns:minmax(0,var(--read-max,760px))!important;
  justify-content:center;
}
body.has-side-drawer.is-focus .app > main{grid-column:1}

/* 桌面端：左缘隐形热区 + 鼠标靠近滑出纤细小提手（纯 Flex 居中，严禁 translateY(-50%) 与按压冲突） */
.side-edge-zone{
  position:fixed;left:0;top:var(--topbar-h,56px);bottom:0;width:48px;z-index:90;
  display:flex;align-items:center;pointer-events:none;
}
.side-handle{
  position:relative;margin-top:-4vh;
  display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;
  padding:14px 9px 13px 7px;
  border:1.5px solid var(--lab-border-soft);border-left:0;border-radius:0 13px 13px 0;
  background:var(--lab-surface);color:var(--ink2);
  box-shadow:3px 6px 20px rgba(0,0,0,.1);
  cursor:pointer;pointer-events:none;
  transform:translate3d(-104%,0,0);opacity:0;
  transition:transform var(--dur-swap,200ms) var(--ease-apple),opacity var(--dur-fast,160ms) var(--ease-out),color var(--dur-fast),border-color var(--dur-fast),background-color var(--dur-fast);
}
.side-edge-zone.is-peek .side-handle,
.side-handle:focus-visible{
  transform:translate3d(0,0,0);opacity:1;pointer-events:auto;
}
body.has-side-drawer.is-side-open .side-handle{
  transform:translate3d(-104%,0,0);opacity:0;pointer-events:none;
}
.side-handle:hover{color:var(--accent);border-color:var(--accent);background:var(--lab-surface)}
.side-handle:active{background:var(--accent-soft);color:var(--accent)}
.side-handle-bar{
  width:3px;height:16px;border-radius:999px;background:currentColor;opacity:.45;
}
.side-handle-lbl{
  font:800 11px/1.15 var(--sans);writing-mode:vertical-rl;letter-spacing:.12em;
}
.side-handle-ico{font:800 13px/1 var(--sans);opacity:.75}

/* 桌面端：轻悬浮圆角课程目录面板（Notion / Craft 风格） */
body.has-side-drawer .side{
  position:fixed;left:12px;top:calc(var(--topbar-h,56px) + 12px);bottom:12px;z-index:96;
  align-self:stretch;
  width:min(296px,82vw);
  height:calc(100vh - var(--topbar-h,56px) - 24px);
  max-height:calc(100vh - var(--topbar-h,56px) - 24px);
  padding:14px 14px 24px;
  background:var(--lab-surface);
  border:1.5px solid var(--lab-border-soft);border-radius:16px;
  box-shadow:0 14px 38px rgba(0,0,0,.14);
  transform:translate3d(calc(-100% - 28px),0,0);
  transition:transform var(--dur-fold,280ms) var(--ease-apple);
}
body.has-side-drawer.xa-night .side{box-shadow:0 16px 42px rgba(0,0,0,.44)}
body.has-side-drawer.is-side-open .side{transform:translate3d(0,0,0)}
.side-sheet-grab{display:none;justify-content:center;padding:4px 0 10px;cursor:grab}
.side-sheet-grab i{width:38px;height:4px;border-radius:999px;background:var(--line-hair);display:block}
.side-drawer-hd{
  display:none;align-items:center;justify-content:space-between;gap:8px;
  padding:2px 4px 11px;margin-bottom:8px;border-bottom:1px solid var(--lab-border-soft);
}
body.has-side-drawer .side-drawer-hd{display:flex}
.course-shortcuts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0 0 16px}
.course-shortcuts a{
  display:grid;place-items:center;min-height:40px;padding:4px;border-radius:10px;
  color:var(--ink);font:700 13px/1.4 var(--sans);text-decoration:none;
  background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);
}
.course-shortcuts a:is(:focus-visible,:hover){border-color:var(--accent);background:var(--accent-soft)}
.side-drawer-hd span{font:800 13.5px var(--round);color:var(--ink)}
.side-drawer-bd{
  position:fixed;inset:var(--topbar-h,56px) 0 0 0;z-index:95;
  background:rgba(16,18,28,.28);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px);
  opacity:0;pointer-events:none;
  transition:opacity 240ms var(--ease-out);
}
body.has-side-drawer.is-side-open .side-drawer-bd{opacity:1;pointer-events:auto}

/* 专注居中模式（隐藏左右栏，主栏 FLIP 平滑居中） */
body.is-focus .app{
  grid-template-columns:minmax(0,min(var(--read-max,780px),100%))!important;
  justify-content:center;
}
body.is-focus .side,
body.is-focus .rail{display:none!important}

/* 学案功能条（模式切换 + 红板盲背 + 专注居中） */
.lesson-dock{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:10px 14px;box-shadow:var(--shadow);margin-bottom:22px;
}
.lesson-dock-l,.lesson-dock-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

.switch-pill{
  display:inline-flex;align-items:center;gap:6px;padding:7px 12px;
  border:2px solid var(--line);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink);font:800 12.5px/1 var(--sans);cursor:pointer;
  box-shadow:2px 2px 0 var(--line);white-space:nowrap;
}
.switch-pill:hover{background:var(--primary-bg);transform:translateY(-1px)}
.switch-pill[aria-pressed="true"]{background:var(--accent);color:var(--on-accent)}
.xa-night .switch-pill[aria-pressed="true"]{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}
.switch-pill.redsheet-ctrl[aria-pressed="true"]{background:var(--xa-mark);color:#fff}
.xa-night .switch-pill.redsheet-ctrl[aria-pressed="true"]{background:#C87D28;color:#12101A}

/* 右栏阶段航图（桌面） */
.rail-pct{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:7px}
.rail-pct strong{font:800 22px/1 var(--round);color:var(--accent);font-variant-numeric:tabular-nums}
.rail-pct span{font:700 12px var(--sans);color:var(--ink2)}
.rail .xa-prog{position:relative}
#rail-bar{position:absolute;inset:0;transform-origin:left;transform:scaleX(0);transition:transform 140ms var(--ease-out)}

.stage-list li[hidden],.mob-stage-track li[hidden]{display:none!important}
.stage-list{
  position:relative;list-style:none;margin:0;padding:0;
  display:flex;flex-direction:column;gap:4px;
  --thumb-bg:var(--lab-surface-2);
  --thumb-r:10px;
  --thumb-border:2px solid var(--line);
  --thumb-shadow:2px 2px 0 var(--line);
}
.stage-list li{position:relative;z-index:1}
.stage-list a{
  display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:10px;
  border:2px solid transparent;text-decoration:none;color:var(--ink2);
  font:700 13px/1.3 var(--sans);-webkit-tap-highlight-color:transparent;touch-action:manipulation;
  transition:color var(--dur-fast),transform var(--dur-fast);
}
.stage-list a i{
  width:9px;height:9px;border-radius:50%;border:2px solid var(--line);
  background:var(--bg);flex:0 0 auto;
  transition:background var(--dur-fast),transform var(--dur-spring) var(--ease-bounce);
}
.stage-list a:hover{color:var(--ink);transform:translateX(2px)}
.stage-list li.is-past a i{background:var(--accent)}
.stage-list li.is-cur a{color:var(--ink);font-weight:800}
.stage-list li.is-cur a i{background:var(--primary);transform:scale(1.24)}

/* 移动/平板/折叠 53px 吸顶阶段条：紧贴顶栏下沿 + 实底防透字 */
.mob-stage-bar{
  display:none;
  position:sticky;top:var(--topbar-h,56px);z-index:35;
  align-items:center;gap:10px;height:50px;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:14px;
  padding:4px 8px 4px 12px;margin-bottom:16px;
  box-shadow:3px 3px 0 var(--line);
}
.mob-stage-pct{
  flex:0 0 auto;padding-right:10px;border-right:1.5px solid var(--lab-border-soft);
  font:800 14px/1 var(--round);color:var(--accent);font-variant-numeric:tabular-nums;
}
.mob-stage-track{
  position:relative;
  flex:1;min-width:0;display:flex;align-items:center;gap:4px;
  overflow-x:auto;scrollbar-width:none;padding:6px 10px 6px 6px;
  list-style:none;margin:0;
}
.mob-stage-track::-webkit-scrollbar{display:none}
.mob-stage-track li{flex:0 0 auto}
.mob-stage-track a{
  display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:9px;
  border:2px solid transparent;text-decoration:none;color:var(--ink2);
  font:700 12.5px/1.2 var(--sans);white-space:nowrap;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;
}
.mob-stage-track a i{
  width:8px;height:8px;border-radius:50%;border:2px solid var(--line);background:var(--bg);flex:0 0 auto;
}
.mob-stage-track li.is-past a i{background:var(--accent)}
.mob-stage-track li.is-cur a{
  background:var(--lab-surface-2);border-color:var(--line);color:var(--ink);
  font-weight:800;box-shadow:2px 2px 0 var(--line);
}
.mob-stage-track li.is-cur a i{background:var(--primary)}

[data-stage-anchor]{scroll-margin-top:calc(var(--topbar-h,56px) + 22px)}

@media (max-width:1180px){
  body.has-side-drawer .app{grid-template-columns:minmax(0,var(--read-max,760px));justify-content:center;padding:0 24px}
  body.has-side-drawer .app > main{grid-column:1}
  .mob-stage-bar{display:flex}
  #btn-focus{display:none!important}
  [data-stage-anchor]{scroll-margin-top:calc(var(--topbar-h,56px) + 70px)}
}
@media screen and (max-width:860px){
  .side-edge-zone{display:none!important}
  body.has-side-drawer .app{padding:0 18px}
  /* 移动端 / 触屏：Apple Books 式底部圆角目录面板，绝不与 iOS 左缘返回冲突 */
  body.has-side-drawer .side{
    display:block!important;
    left:0;right:0;top:auto;bottom:0;width:100%;height:auto;max-height:76vh;
    padding:8px 16px calc(22px + env(safe-area-inset-bottom,0px));
    border:0;border-top:1.5px solid var(--lab-border-soft);
    border-radius:22px 22px 0 0;margin:0;
    box-shadow:0 -12px 36px rgba(0,0,0,.2);
    transform:translate3d(0,105%,0);
  }
  body.has-side-drawer.is-side-open .side{transform:translate3d(0,0,0)}
  body.has-side-drawer .side-sheet-grab{display:flex}
  body.has-side-drawer .side .tree,
  body.has-side-drawer .side .grp{display:block!important}
  .lesson-dock{padding:9px 11px;gap:8px}
  .switch-pill{padding:6px 10px;font-size:12px}
}
@media (hover:none){
  .side-edge-zone{display:none!important}
}
`;

import { getArchetype } from "../core/archetypes.mjs";

/** 星图、顺读共用构建器投影的概念块。无图学案才按学科与原文类型归纳阶段。 */
export function deriveStages(blocks = [], archetype = "math", concepts = []) {
  if (concepts.length) {
    const stages = concepts.map(({ title, blockIndices }, i) => ({
      id: `st-node-${i + 1}`,
      label: `${String(i + 1).padStart(2, "0")} ${title}`,
      firstIdx: blockIndices[0],
    }));
    return { stages, anchorByBlockIdx: new Map(stages.map(st => [st.firstIdx, st.id])) };
  }
  const arch = getArchetype(archetype);
  const stageDefs = arch.stages.map((s) => ({ key: s.key, label: s.label, types: new Set(s.types) }));
  const firstIdxByKey = new Map();
  blocks.forEach((b, i) => {
    const def = stageDefs.find((d) => d.types.has(b.type));
    if (def && !firstIdxByKey.has(def.key)) {
      firstIdxByKey.set(def.key, i);
    }
  });
  // 按块在文中实际首次出现的顺序排列，确保与阅读顺序 100% 一致
  const ordered = [...firstIdxByKey.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([key, firstIdx], order) => {
      const def = stageDefs.find((d) => d.key === key);
      return {
        id: `st-${key}`,
        num: order + 1,
        label: `${order + 1}. ${def.label}`,
        firstIdx,
      };
    });
  const anchorByBlockIdx = new Map();
  ordered.forEach((st) => anchorByBlockIdx.set(st.firstIdx, st.id));
  return { stages: ordered, anchorByBlockIdx };
}

export function renderStageListItems(stages) {
  const escapeText = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return stages
    .map(
      (st, i) =>
        `<li${i === 0 ? ' class="is-cur"' : ""}><a href="#${st.id}" data-stage-target="${st.id}"${i === 0 ? ' aria-current="location"' : ""}><i></i><span>${escapeText(st.label)}</span></a></li>`
    )
    .join("");
}

export const READING_FLOW_JS = `
(function(){
  var ribbon=document.getElementById("scroll-ribbon");
  var scrollTimeline=CSS.supports("animation-timeline","scroll()");
  var reduced=matchMedia("(prefers-reduced-motion:reduce)");
  // 模板已提供初始文字，保留 Text 实例，避免滚动时反复触发子树样式失效。
  var pctDesk=document.getElementById("rail-pct-num")?.firstChild;
  var pctMob=document.getElementById("mob-pct-num")?.firstChild;
  var remaining=document.getElementById("rail-rem")?.firstChild;
  function writeText(node,next){
    if(node && node.data!==next) node.data=next;
  }
  var barEl=document.getElementById("rail-bar");
  var totalMins=Number((window.__LEARN_META&&window.__LEARN_META.minutes)||25);

  var anchors=[].slice.call(document.querySelectorAll("[data-stage-anchor]"));
  var scrollPane=document.getElementById("mv-scroll");
  function inScrollView(){
    return scrollPane && scrollPane.classList.contains("is-on") && scrollPane.dataset.readMode==="scroll";
  }
  var deskList=document.getElementById("stage-list-desk");
  var mobList=document.getElementById("stage-list-mob");
  var deskLis=deskList?[].slice.call(deskList.querySelectorAll("li")):[];
  var mobLis=mobList?[].slice.call(mobList.querySelectorAll("li")):[];
  var lastCur=null;

  var positions=[], dirty=true, lastHeight=0, lastPct=-1, pendingFrame=0;
  var margins=new WeakMap(), stageTimer;
  function measureAnchor(el,y){
    if(el.closest('[hidden],[inert],[aria-hidden="true"],.smooth-fold:not(.is-open)')) return null;
    var rect=el.getBoundingClientRect();
    if(!rect.height) return null;
    // 跳转仍逐帧追踪目标，只有吸顶留白可跨帧复用。
    if(!margins.has(el)){
      var style=getComputedStyle(el);
      if(style.visibility!=="visible") return null;
      margins.set(el,parseFloat(style.scrollMarginTop)||0);
    }
    return y+rect.top-margins.get(el);
  }
  function setStage(idx){
    if(idx===lastCur) return;
    lastCur=idx;
    [deskLis,mobLis].forEach(function(list){
      list.forEach(function(li,i){
        li.classList.toggle("is-cur",i===idx);
        li.classList.toggle("is-past",i<idx);
        var a=li.querySelector("a");
        if(a){
          if(i===idx) a.setAttribute("aria-current","location");
          else a.removeAttribute("aria-current");
        }
      });
    });
    // 字重和显隐会改变导航项的位置，等下一帧再量横轨和滑块。
    requestAnimationFrame(function(){
      if(idx!==lastCur || !inScrollView()) return;
      if(mobList && mobList.clientWidth && mobLis[idx]){
        var li=mobLis[idx];
        var destL=Math.max(0,li.offsetLeft-(mobList.clientWidth-li.offsetWidth)/2);
        window.__labScrollLeft(mobList,destL,340);
        if(mobList.__syncScrollFade) requestAnimationFrame(mobList.__syncScrollFade);
      }else if(deskList && deskList.__syncSlider) deskList.__syncSlider(false);
    });
  }

  function updateProgress(){
    pendingFrame=0;
    if(!inScrollView()) return;
    var height=document.documentElement.scrollHeight;
    var max=Math.max(1,height-window.innerHeight);
    var y=window.scrollY;
    var ratio=Math.max(0,Math.min(1,y/max));
    var pct=Math.round(ratio*100);
    var refresh=dirty || height!==lastHeight;
    if(refresh){
      positions=anchors.map(function(el){return measureAnchor(el,y);});
      dirty=false;
      lastHeight=height;
    }
    var curIdx=-1;
    var bottom=y>20 && y>=max-32;
    positions.forEach(function(top,i){
      if(top!==null && (curIdx<0 || bottom || (y>20 && top<=y+8))) curIdx=i;
    });

    // 以下只提交变更，不再读取布局。
    if(ribbon && (!scrollTimeline || reduced.matches || document.documentElement.dataset.motion==="off")){
      ribbon.style.transform="scaleX("+ratio+")";
    }
    if(pct!==lastPct){
      lastPct=pct;
      writeText(pctDesk,pct+"%");
      writeText(pctMob,pct+"%");
      if(barEl) barEl.style.transform="scaleX("+pct/100+")";
    }
    var rem=Math.ceil((1-ratio)*totalMins);
    writeText(remaining,rem===0?"本节已读完 ✓":"剩余约 "+rem+" 分钟");
    if(refresh) positions.forEach(function(top,i){
      var hidden=top===null;
      if(deskLis[i] && deskLis[i].hidden!==hidden) deskLis[i].hidden=hidden;
      if(mobLis[i] && mobLis[i].hidden!==hidden) mobLis[i].hidden=hidden;
    });
    if(anchors.length) setStage(curIdx);
  }

  function onStageClick(e){
    var a=e.target.closest&&e.target.closest("a[data-stage-target]");
    if(!a || !inScrollView()) return;
    e.preventDefault();
    var id=a.getAttribute("data-stage-target");
    var idx=anchors.findIndex(function(s){return s.getAttribute("data-stage-anchor")===id;});
    if(idx<0) return;
    // 上游折展会推移锚点，滚动结束前始终依据真实位置和吸顶留白定位。
    window.__labScrollTo(function(){
      return inScrollView()?measureAnchor(anchors[idx],window.scrollY):null;
    },{onComplete:function(){
      if(pendingFrame) cancelAnimationFrame(pendingFrame);
      dirty=true;
      updateProgress();
    }});
  }
  if(deskList) deskList.addEventListener("click",onStageClick);
  if(mobList) mobList.addEventListener("click",onStageClick);

  function onScroll(){
    if(!pendingFrame && inScrollView()) pendingFrame=requestAnimationFrame(updateProgress);
  }
  function invalidate(){
    dirty=true;
    onScroll();
  }
  function refreshStages(){
    clearTimeout(stageTimer);
    margins=new WeakMap();
    lastCur=null;
    invalidate();
  }
  document.addEventListener("learn:view",refreshStages);
  if(scrollPane) scrollPane.addEventListener("learn:read-mode",refreshStages);
  if(window.ResizeObserver){
    // 非锚点块的展开也会推移后续阶段，两个块同时折展时总高度可能不变。
    var stageObserver=new ResizeObserver(function(){
      clearTimeout(stageTimer);
      stageTimer=setTimeout(invalidate,120);
    });
    document.querySelectorAll("#lesson-blocks > *").forEach(function(block){stageObserver.observe(block);});
    if(scrollPane) stageObserver.observe(scrollPane);
  }
  document.fonts.ready.then(invalidate);
  window.addEventListener("learn:plugins",invalidate);
  window.addEventListener("pageshow",refreshStages);
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("resize",refreshStages,{passive:true});
  onScroll();

  /* 专注居中模式（FLIP 平滑居中） */
  var btnFocus=document.getElementById("btn-focus");
  var mainEl=document.querySelector(".app > main");
  if(btnFocus && mainEl){
    btnFocus.addEventListener("click",function(){
      var mutate=function(){
        var on=document.body.classList.toggle("is-focus");
        btnFocus.setAttribute("aria-pressed",on?"true":"false");
        var st=btnFocus.querySelector(".lhub-state");
        if(st) st.textContent=on?"已开启":"已关闭";
        else btnFocus.textContent=on?"◎ 恢复双侧栏":"◎ 专注居中";
        document.dispatchEvent(new Event("learn:hub-sync"));
      };
      if(window.__labFlip) window.__labFlip([mainEl],mutate,{duration:420});
      else mutate();
    });
  }

  /* 全站学案统一课程目录呼出：桌面左缘小提手 + 顶栏按钮 + 移动端 Apple Books 底抽屉 */
  var topTocBtn=document.getElementById("btn-topbar-toc");
  var edgeZone=document.getElementById("side-edge-zone");
  var handleBtn=document.getElementById("btn-side-handle");
  var sideEl=document.getElementById("course-side-drawer");
  var sideBd=document.getElementById("side-drawer-bd");
  var sideClose=document.getElementById("btn-side-close");
  var sheetGrab=document.getElementById("side-sheet-grab");

  function setSideDrawer(open){
    if(open) sideTrigger=document.activeElement===handleBtn ? handleBtn : topTocBtn;
    document.body.classList.toggle("is-side-open",open);
    if(edgeZone) edgeZone.classList.remove("is-peek");
    if(handleBtn && document.activeElement===handleBtn) handleBtn.blur();
    if(topTocBtn) topTocBtn.setAttribute("aria-expanded",open?"true":"false");
    if(handleBtn) handleBtn.setAttribute("aria-expanded",open?"true":"false");
    if(window.__labLockScroll) window.__labLockScroll(open);
    if(!sideEl) return;
    sideEl.inert=!open;
    if(open){
      sideEl.scrollTop=0;
      sideClose.focus({preventScroll:true});
    }else if(sideTrigger) sideTrigger.focus({preventScroll:true});
  }
  var sideTrigger;
  if(sideEl && topTocBtn) sideEl.inert=true;
  function toggleSideDrawer(){
    setSideDrawer(!document.body.classList.contains("is-side-open"));
  }
  if(topTocBtn) topTocBtn.addEventListener("click",toggleSideDrawer);
  if(handleBtn) handleBtn.addEventListener("click",function(){setSideDrawer(true);});
  if(sideBd) sideBd.addEventListener("click",function(){setSideDrawer(false);});
  if(sideClose) sideClose.addEventListener("click",function(){setSideDrawer(false);});
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape" && document.body.classList.contains("is-side-open")) setSideDrawer(false);
  });

  if(edgeZone && window.matchMedia && window.matchMedia("(hover: hover)").matches){
    var peekTimer=null;
    document.addEventListener("mousemove",function(e){
      if(window.innerWidth<=860 || document.body.classList.contains("is-side-open")) return;
      if(e.clientX<=46 && e.clientY>56){
        clearTimeout(peekTimer);
        edgeZone.classList.add("is-peek");
      }else if(e.clientX>96 && edgeZone.classList.contains("is-peek")){
        clearTimeout(peekTimer);
        peekTimer=setTimeout(function(){edgeZone.classList.remove("is-peek");},180);
      }
    },{passive:true});
    document.documentElement.addEventListener("mouseleave",function(){
      clearTimeout(peekTimer);
      edgeZone.classList.remove("is-peek");
    });
  }

  if(sheetGrab && sideEl){
    var dragY0=0;
    sheetGrab.addEventListener("touchstart",function(e){
      if(e.touches && e.touches[0]) dragY0=e.touches[0].clientY;
    },{passive:true});
    sheetGrab.addEventListener("touchend",function(e){
      var y1=(e.changedTouches && e.changedTouches[0])?e.changedTouches[0].clientY:dragY0;
      if(y1-dragY0>46) setSideDrawer(false);
    },{passive:true});
  }
})();
`;
