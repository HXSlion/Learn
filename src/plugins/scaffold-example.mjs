/* ============================================================
   Learn Plugin · 分步防剧透例题适配器（L3 零改旧 JSON 适配）
   - 自动将存量 example.answer[] / answerLatex[] / verify 拆成 3 阶防剧透卡片
   - 内嵌草稿纸触发按钮（受 LearnStore.getPlugins().scratch 开关控制）
   - 关闭 scaffold 插件时自动优雅退回传统单层「看答案」折叠
   ============================================================ */

import { scratchpadHtml } from "./scratchpad.mjs";
import { renderCodeLines } from "./code-block.mjs";

export const SCAFFOLD_CSS = `
.scaf-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.scaf-head .lbl{margin:0}
.scaf-tools{display:flex;gap:7px;flex-wrap:wrap;align-items:center}
.scaf-tools .lab-btn{padding:5px 10px;font-size:12px}
.scaf-stem{
  background:var(--lab-surface-2);border:2px dashed var(--line);border-radius:var(--r);
  padding:15px 18px;font-size:1.02em;line-height:2.25;margin-bottom:14px;
  max-width:100%;overflow-x:auto;
}
.scaf-code{
  margin:10px 0 0;border:1.5px solid var(--line);border-radius:10px;
  background:var(--lab-surface);overflow-x:auto;
}

.scaf-meter{display:grid;grid-template-columns:repeat(var(--scaf-cols,3),minmax(0,1fr));gap:8px;margin-bottom:12px}
.scaf-step-btn{
  display:flex;align-items:center;justify-content:space-between;gap:6px;
  padding:9px 12px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);color:var(--ink);font:800 13px/1.25 var(--sans);
  cursor:pointer;box-shadow:2px 2px 0 var(--line);text-align:left;
}
.scaf-step-btn:hover{background:var(--primary-bg);color:var(--ink);transform:translateY(-1.5px);box-shadow:3px 3.5px 0 var(--line)}
.scaf-step-btn.is-done{background:var(--accent);color:var(--on-accent)}
.scaf-step-btn.is-done:hover{background:var(--accent-deep);color:var(--on-accent)}
.xa-night .scaf-step-btn.is-done{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}
.scaf-step-btn .st-flag{font-size:11.5px;opacity:.85;white-space:nowrap}

.scaf-layers{display:flex;flex-direction:column;gap:9px}
.scaf-layer{
  border:2px solid var(--lab-border-soft);border-radius:13px;
  background:var(--lab-surface);overflow:hidden;
  transition:border-color var(--dur-mid) var(--ease-out),box-shadow var(--dur-mid) var(--ease-out);
}
.scaf-layer[open]:not(.is-closing),
.scaf-layer.is-open{border-color:var(--line);box-shadow:2px 2px 0 var(--line)}
.scaf-layer summary{
  padding:10px 14px;min-height:44px;font:800 13.5px/1.4 var(--sans);
  color:var(--ink);display:flex;align-items:center;gap:9px;cursor:pointer;
  list-style:none;-webkit-user-select:none;user-select:none;
  -webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation;
  transition:background var(--dur-fast);
}
.scaf-layer summary::-webkit-details-marker{display:none}
.scaf-layer summary:hover{background:var(--lab-surface-2)}
.scaf-layer summary::after{display:none}
.scaf-layer summary::before{
  content:"▸";display:inline-flex;align-items:center;justify-content:center;
  width:21px;height:21px;border:2px solid var(--line);border-radius:6px;
  background:var(--bg);color:var(--ink);font-size:11.5px;flex:0 0 auto;
  transition:transform var(--dur-fold) var(--ease-fold),background var(--dur-fast),color var(--dur-fast);
}
.scaf-layer[open]:not(.is-closing) summary::before,
.scaf-layer.is-open summary::before{
  transform:rotate(90deg) scale(1.05);background:var(--accent);color:var(--on-accent);
}
.xa-night .scaf-layer[open]:not(.is-closing) summary::before,
.xa-night .scaf-layer.is-open summary::before{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.scaf-body{padding:4px 16px 14px 44px;font-size:.95em;line-height:var(--read-lh,1.95);color:var(--ink)}
.scaf-body p{margin:6px 0}
.scaf-body .deriv{
  border:1.5px solid var(--lab-border-soft);padding:10px 14px;margin:8px 0;
  background:var(--lab-surface-2);border-radius:11px;overflow-x:auto;
}
.scaf-body .verify-box{
  margin-top:9px;padding:9px 13px;border-radius:10px;
  background:var(--primary-bg);border:1.5px dashed var(--line);
  font-size:.92em;color:var(--primary-ink-2);
}
.xa-night .scaf-body .verify-box{color:var(--ink)}

/* 当用户在设置中关闭「分步例题」插件时，优雅退回单层完整解析 */
.scaf-classic{display:none}
body.pl-no-scaffold .scaf-meter,
body.pl-no-scaffold .scaf-layers,
body.pl-no-scaffold [data-scaf-reset]{display:none!important}
body.pl-no-scaffold .scaf-classic{display:block}
body.pl-no-scratch [data-scratch-toggle],
body.pl-no-scratch .scratch-fold{display:none!important}

@media (max-width:700px){
  .scaf-meter{grid-template-columns:minmax(0,1fr)}
  .scaf-body{padding:4px 12px 12px 16px}
}
`;

/** 自动将旧版 example.answer[] + answerLatex[] + verify 适配为 2–3 阶防剧透结构 */
export function renderScaffoldExample(b, exIdx, { K, rich }) {
  const ans = Array.isArray(b.answer) ? b.answer : [];
  const latexs = Array.isArray(b.answerLatex) ? b.answerLatex : [];
  const hasFinalExtras = latexs.length > 0 || !!b.verify;

  const renderAnsRows = (rows) =>
    rows.map((a) => {
      const body = rich(a.text);
      return body.includes("<pre ")
        ? `<div class="scaf-row"><b>${rich(a.b)}</b>${body}</div>`
        : `<p><b>${rich(a.b)}</b>${body}</p>`;
    }).join("");
  const renderExtras = () =>
    latexs.map((l) => `<div class="deriv fx sm">${K(l, true)}</div>`).join("") +
    (b.verify ? `<div class="verify-box">${rich(b.verify)}</div>` : "");

  const layers = [];
  if (ans.length >= 3) {
    layers.push({
      short: "1. 方向起手",
      title: "第 1 阶 · 只要一个方向提示",
      html: renderAnsRows([ans[0]]),
    });
    layers.push({
      short: "2. 关键推导",
      title: "第 2 阶 · 展开核心变形",
      html: renderAnsRows(ans.slice(1, -1)),
    });
    layers.push({
      short: "3. 完整结论",
      title: "第 3 阶 · 最终结果与验算",
      html: renderAnsRows([ans[ans.length - 1]]) + renderExtras(),
    });
  } else if (ans.length === 2 && hasFinalExtras) {
    layers.push({
      short: "1. 方向起手",
      title: "第 1 阶 · 方向提示",
      html: renderAnsRows([ans[0]]),
    });
    layers.push({
      short: "2. 关键推导",
      title: "第 2 阶 · 核心步骤",
      html: renderAnsRows([ans[1]]),
    });
    layers.push({
      short: "3. 结论验算",
      title: "第 3 阶 · 最终答案与验算",
      html: renderExtras(),
    });
  } else if (ans.length === 2) {
    layers.push({
      short: "1. 方向起手",
      title: "第 1 阶 · 方向提示",
      html: renderAnsRows([ans[0]]),
    });
    layers.push({
      short: "2. 完整解答",
      title: "第 2 阶 · 完整推导",
      html: renderAnsRows([ans[1]]),
    });
  } else {
    layers.push({
      short: "1. 完整解答",
      title: "展开完整解答",
      html: renderAnsRows(ans) + renderExtras(),
    });
  }

  const scId = `sc-ex-${exIdx}`;
  const classicHtml = `<details class="scaf-layer scaf-classic">
        <summary>展开完整解答</summary>
        <div class="scaf-body">${renderAnsRows(ans)}${renderExtras()}</div>
      </details>`;

  return `<section class="card" data-scaf="ex-${exIdx}">
      <div class="scaf-head">
        <div class="lbl">${rich(b.label || "例题")}</div>
        <div class="scaf-tools">
          <button type="button" class="lab-btn" data-scratch-toggle="${scId}">✎ 拉出草稿纸</button>
          <button type="button" class="lab-btn is-ghost" data-scaf-reset="ex-${exIdx}">重置揭页</button>
        </div>
      </div>
      <div class="scaf-stem">${rich(b.stem)}${b.code ? `<pre class="cb-pre scaf-code"><code>${renderCodeLines(b.code, b.lang || "java", b.highlightLines)}</code></pre>` : ""}</div>
      <div class="scaf-meter" style="--scaf-cols:${layers.length}" role="group" aria-label="按阶揭开解答">
        ${layers
          .map(
            (ly, li) =>
              `<button type="button" class="scaf-step-btn" data-step-jump="${li}"><span>${ly.short}</span><span class="st-flag">未揭</span></button>`
          )
          .join("")}
      </div>
      <div class="scaf-layers">
        ${layers
          .map(
            (ly, li) => `<details class="scaf-layer" data-layer="${li}">
          <summary>${ly.title}</summary>
          <div class="scaf-body">${ly.html}</div>
        </details>`
          )
          .join("")}
      </div>
      ${classicHtml}
      ${scratchpadHtml(scId)}
    </section>`;
}

export const SCAFFOLD_JS = `
(function(){
  var pl=window.LearnStore ? window.LearnStore.getPlugins() : {scaffold:true,scratch:true};
  document.body.classList.toggle("pl-no-scaffold",!pl.scaffold);
  document.body.classList.toggle("pl-no-scratch",!pl.scratch);

  /* 跨内核 1:1 临界阻尼 <details> 折展器（彻底替代 Safari 不支持的 ::details-content / interpolate-size） */
  function isDetLogicalOpen(det){
    return !!(det && det.open && !det._closing);
  }
  function toggleDetailsSmooth(det, wantOpen, onState){
    if(!det) return;
    var sum=det.querySelector(":scope > summary");
    var body=det.querySelector(":scope > .scaf-body");
    var noMotion=(window.__labMotionMode && window.__labMotionMode()==="off") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches) ||
      typeof det.animate!=="function";
    if(det._anim){det._anim.cancel();det._anim=null;}
    if(det._bodyAnim){det._bodyAnim.cancel();det._bodyAnim=null;}
    if(!sum || !body || noMotion){
      det._closing=false;
      det.classList.remove("is-closing");
      det.style.height="";det.style.overflow="";
      det.open=!!wantOpen;
      det.classList.toggle("is-open",!!wantOpen);
      if(onState) onState();
      return;
    }
    var dur=(window.__labMotionMode && window.__labMotionMode()==="gentle")?280:380;
    var ease="cubic-bezier(.22,1,.36,1)";
    var borderV=Math.max(0,det.offsetHeight-det.clientHeight);
    if(wantOpen){
      if(isDetLogicalOpen(det)) return;
      var startH=det.getBoundingClientRect().height || (sum.offsetHeight+borderV);
      det._closing=false;
      det.classList.remove("is-closing");
      det.style.height="";
      det.open=true;
      det.classList.add("is-open");
      if(onState) onState();
      var endH=det.getBoundingClientRect().height;
      det.style.overflow="hidden";
      var anim=det.animate([{height:startH+"px"},{height:endH+"px"}],{duration:dur,easing:ease});
      var bAnim=body.animate([{opacity:0,transform:"translateY(-4px)"},{opacity:1,transform:"translateY(0)"}],{duration:Math.min(280,dur),easing:ease});
      det._anim=anim;det._bodyAnim=bAnim;
      var clear=function(){det.style.height="";det.style.overflow="";if(det._anim===anim)det._anim=null;if(det._bodyAnim===bAnim)det._bodyAnim=null;};
      anim.onfinish=clear;anim.oncancel=clear;
    }else{
      if(!isDetLogicalOpen(det)) return;
      var startH2=det.getBoundingClientRect().height;
      var endH2=sum.offsetHeight+borderV;
      det._closing=true;
      det.classList.add("is-closing");
      det.classList.remove("is-open");
      if(onState) onState();
      det.style.overflow="hidden";
      var anim2=det.animate([{height:startH2+"px"},{height:endH2+"px"}],{duration:dur,easing:ease});
      var bAnim2=body.animate([{opacity:1},{opacity:0}],{duration:Math.min(200,dur),easing:ease});
      det._anim=anim2;det._bodyAnim=bAnim2;
      anim2.onfinish=function(){
        det.open=false;det._closing=false;
        det.classList.remove("is-closing");
        det.style.height="";det.style.overflow="";
        if(det._anim===anim2) det._anim=null;
        if(det._bodyAnim===bAnim2) det._bodyAnim=null;
      };
      anim2.oncancel=function(){
        det._closing=false;det.classList.remove("is-closing");
        det.style.height="";det.style.overflow="";
        if(det._anim===anim2) det._anim=null;
        if(det._bodyAnim===bAnim2) det._bodyAnim=null;
      };
    }
  }
  window.__labToggleDetails=toggleDetailsSmooth;

  document.querySelectorAll("details.scaf-layer").forEach(function(det){
    var sum=det.querySelector(":scope > summary");
    if(!sum || det._smoothWired) return;
    det._smoothWired=true;
    sum.addEventListener("click",function(e){
      e.preventDefault();
      toggleDetailsSmooth(det,!isDetLogicalOpen(det),det._syncOwner);
    });
  });

  document.querySelectorAll("[data-scaf]").forEach(function(card){
    var layers=[].slice.call(card.querySelectorAll(".scaf-layer[data-layer]"));
    var btns=[].slice.call(card.querySelectorAll("[data-step-jump]"));
    function sync(){
      layers.forEach(function(d,i){
        var b=btns[i];
        if(!b) return;
        var open=isDetLogicalOpen(d);
        b.classList.toggle("is-done",open);
        var f=b.querySelector(".st-flag");
        if(f) f.textContent=open?"已揭开":"未揭";
      });
    }
    layers.forEach(function(d){d._syncOwner=sync;d.addEventListener("toggle",sync);});
    btns.forEach(function(b){
      b.addEventListener("click",function(){
        var idx=Number(b.getAttribute("data-step-jump"));
        var target=layers[idx];
        if(!target) return;
        var nextOpen=!isDetLogicalOpen(target);
        if(nextOpen){for(var i=0;i<=idx;i++) toggleDetailsSmooth(layers[i],true,sync);}
        else{for(var j=idx;j<layers.length;j++) toggleDetailsSmooth(layers[j],false,sync);}
        sync();
      });
    });
    var rst=card.querySelector("[data-scaf-reset]");
    if(rst){
      rst.addEventListener("click",function(){
        layers.forEach(function(d){toggleDetailsSmooth(d,false,sync);});
        sync();
        if(window.__learnToast) window.__learnToast("已重置，重新思考一遍");
      });
    }
    sync();
  });
})();
`;
