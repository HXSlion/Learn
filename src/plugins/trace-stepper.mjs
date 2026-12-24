/* ============================================================
   Learn · 跨学科引擎 2：单步状态与内存推演器（Trace Stepper）
   - 左侧逐行高亮代码 + 右侧同步渲染 Stack 栈帧 / Heap 堆对象 / Output 输出
   - 支持「盲推预测」开关：关键陷阱步先隐藏状态与结论，思考后再点揭晓（.smooth-fold）
   - 全量复用 motion.mjs 原语（data-press / .smooth-fold / .lab-swap-in）与 code-block 词法着色
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { highlightLine } from "./code-block.mjs";

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const TRACE_STEPPER_CSS = `
.tr-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px 22px;margin:20px 0;
}
.tr-head{
  display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:14px;
}
.tr-head h2{margin:0;font-size:19px}
.tr-ctrls{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.tr-blind-btn{
  display:inline-flex;align-items:center;gap:5px;padding:6px 11px;
  border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink2);font:800 12px/1.1 var(--sans);cursor:pointer;
  -webkit-user-select:none;user-select:none;
}
.tr-blind-btn:hover{background:var(--primary-bg);color:var(--ink)}
.tr-blind-btn.is-on{background:var(--accent);color:var(--on-accent);box-shadow:2px 2px 0 var(--line)}
.xa-night .tr-blind-btn.is-on{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}

.tr-grid{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:14px;align-items:start}
.tr-code-box{
  border:2px solid var(--line);border-radius:14px;overflow:hidden;
  background:var(--lab-surface-2);
}
.tr-code-pre{
  margin:0;padding:10px 0;overflow-x:auto;
  font:600 13px/1.78 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--ink);
}
.tr-cline{
  display:flex;align-items:baseline;padding:1px 12px 1px 0;min-width:max-content;
  transition:background var(--dur-fast) var(--ease-out);
}
.tr-cline.is-cur{
  background:color-mix(in srgb,var(--accent) 18%,transparent);
}
.tr-cptr{
  width:22px;flex:0 0 22px;text-align:center;font:800 12px var(--sans);
  color:var(--accent);opacity:0;transform:translateX(-4px);
  transition:opacity var(--dur-fast),transform var(--dur-fast) var(--ease-out);
}
.tr-cline.is-cur .tr-cptr{opacity:1;transform:translateX(0)}
.tr-cno{
  width:24px;flex:0 0 24px;text-align:right;padding-right:10px;
  color:var(--ink2);opacity:.55;-webkit-user-select:none;user-select:none;
}
.tr-ctx{white-space:pre;flex:1}

.tr-mem-box{
  display:flex;flex-direction:column;gap:10px;
}
.tr-predict-box{
  padding:13px 15px;border:2px dashed var(--xa-mark);border-radius:14px;
  background:var(--primary-bg);display:flex;flex-direction:column;gap:9px;
}
.tr-predict-box p{margin:0;font:700 13.5px/1.65 var(--sans);color:var(--ink)}

.tr-panel{
  border:1.5px solid var(--line);border-radius:13px;background:var(--lab-surface-2);
  padding:11px 13px;
}
.tr-ptitle{
  font:800 11px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;
  color:var(--ink2);margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;
}
.tr-frames{display:flex;flex-direction:column;gap:8px}
.tr-frame{
  border:1.5px solid var(--lab-border-soft);border-radius:10px;background:var(--lab-surface);
  padding:8px 10px;
}
.tr-fname{
  font:800 11.5px ui-monospace,monospace;color:var(--accent);margin-bottom:5px;
}
.tr-vars{display:flex;flex-wrap:wrap;gap:6px}
.tr-var{
  display:inline-flex;align-items:center;gap:5px;padding:4px 8px;
  border:1.5px solid var(--lab-border-soft);border-radius:8px;background:var(--lab-surface-2);
  font:700 12px ui-monospace,monospace;color:var(--ink);
  transition:border-color var(--dur-fast),background var(--dur-fast);
}
.tr-var.is-chg{
  border-color:var(--accent);background:var(--accent-soft);color:var(--accent-deep);
  animation:lab-pop-in 240ms var(--ease-out) both;
}
.xa-night .tr-var.is-chg{background:var(--night-pill-bg,var(--accent-deep));color:var(--on-accent)}
.tr-var b{font-weight:800}
.tr-var span{opacity:.9}

.tr-heaps{display:flex;flex-direction:column;gap:7px}
.tr-hobj{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  padding:7px 10px;border:1.5px solid var(--lab-border-soft);border-radius:10px;
  background:var(--lab-surface);font:700 12px ui-monospace,monospace;color:var(--ink);
}
.tr-hobj.is-chg{
  border-color:var(--primary);background:var(--primary-bg);
  animation:lab-pop-in 240ms var(--ease-out) both;
}
.tr-hid{
  font:800 11px ui-monospace,monospace;padding:2px 6px;border-radius:6px;
  background:var(--lab-surface-2);border:1px solid var(--line);color:var(--ink2);
}
.tr-out{
  margin:0;padding:8px 10px;border-radius:9px;background:var(--lab-surface);
  border:1.5px dashed var(--lab-border-soft);
  font:700 12.5px/1.6 ui-monospace,monospace;color:var(--ink);white-space:pre-wrap;
}
.tr-exp{
  padding:11px 13px;border-radius:12px;background:var(--lab-surface-2);
  border:1.5px solid var(--lab-border-soft);font-size:13.5px;line-height:1.72;color:var(--ink);
}

.tr-foot{
  margin-top:14px;padding-top:12px;border-top:1.5px dashed var(--lab-border-soft);
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
}
.tr-nav{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.tr-step-num{font:800 12.5px ui-monospace,monospace;color:var(--ink2);margin:0 4px}
.tr-dots{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tr-dot{
  width:24px;height:24px;border-radius:999px;border:1.5px solid var(--line);
  background:var(--lab-surface-2);color:var(--ink2);font:800 11px ui-monospace,monospace;
  cursor:pointer;display:inline-grid;place-items:center;padding:0;
  -webkit-user-select:none;user-select:none;
}
.tr-dot:hover{background:var(--primary-bg);color:var(--ink)}
.tr-dot.is-cur{background:var(--accent);color:var(--on-accent);box-shadow:1.5px 1.5px 0 var(--line)}
.xa-night .tr-dot.is-cur{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}

@media (max-width:860px){.tr-grid{grid-template-columns:minmax(0,1fr)}}
@media (max-width:560px){.tr-card{padding:16px 14px}}
`;

export function renderTraceStepper(b, idx, { rich, hrich }) {
  const lang = b.lang || "java";
  const lines = String(b.code || "").replace(/\r\n/g, "\n").split("\n");
  const steps = Array.isArray(b.steps) ? b.steps : [];
  if (!steps.length) return "";

  const compiledSteps = steps.map((st) => ({
    line: Number(st.line || 1),
    explainHtml: rich(st.explain || ""),
    predictHtml: st.predict ? rich(st.predict) : "",
    stack: Array.isArray(st.stack) ? st.stack : [],
    heap: Array.isArray(st.heap) ? st.heap : [],
    output: st.output != null ? String(st.output) : "",
  }));

  const codeRows = lines
    .map((ln, i) => {
      const no = i + 1;
      return `<div class="tr-cline" data-tr-line="${no}"><span class="tr-cptr" aria-hidden="true">▸</span><span class="tr-cno">${no}</span><span class="tr-ctx">${highlightLine(ln, lang)}</span></div>`;
    })
    .join("");

  const hasPredict = compiledSteps.some((s) => !!s.predictHtml);
  const tid = `tr-${idx}`;

  return `<section class="tr-card" id="${tid}" data-trace-card>
    <script type="application/json" data-trace-data>${JSON.stringify(compiledSteps).replace(/</g, "\\u003c")}</script>
    <div class="tr-head">
      <div>
        <div class="lbl" style="margin-bottom:2px">${rich(b.label || "单步内存推演")}</div>
        <h2>${hrich(b.title || "逐行追踪栈与堆的变化")}</h2>
      </div>
      <div class="tr-ctrls">
        ${
          hasPredict
            ? `<button type="button" class="tr-blind-btn" data-press data-tr-blind aria-pressed="false" data-tip="开启后，关键陷阱行先遮住内存变化，想完再揭晓">${IC("eyeOff")} 盲推自测</button>`
            : ""
        }
      </div>
    </div>
    ${b.text ? `<p class="sub" style="margin:0 0 12px">${rich(b.text)}</p>` : ""}
    <div class="tr-grid">
      <div class="tr-code-box">
        <pre class="tr-code-pre"><code>${codeRows}</code></pre>
      </div>
      <div class="tr-mem-box">
        <div class="smooth-fold" data-tr-pred-fold>
          <div class="smooth-fold-in">
            <div class="tr-predict-box">
              <p data-tr-pred-text></p>
              <div><button type="button" class="lab-btn is-accent" data-tr-reveal>揭晓本步状态</button></div>
            </div>
          </div>
        </div>
        <div class="smooth-fold is-open" data-tr-state-fold>
          <div class="smooth-fold-in">
            <div class="tr-mem-box">
              <div class="tr-panel" data-tr-stack-wrap>
                <div class="tr-ptitle"><span>Stack 栈帧</span><span>局部变量与引用</span></div>
                <div class="tr-frames" data-tr-stack></div>
              </div>
              <div class="tr-panel" data-tr-heap-wrap style="display:none">
                <div class="tr-ptitle"><span>Heap 堆内存</span><span>new 创建的对象与数组</span></div>
                <div class="tr-heaps" data-tr-heap></div>
              </div>
              <div class="tr-panel" data-tr-out-wrap style="display:none">
                <div class="tr-ptitle"><span>Console 输出</span></div>
                <pre class="tr-out" data-tr-out></pre>
              </div>
              <div class="tr-exp" data-tr-exp></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="tr-foot">
      <div class="tr-nav">
        <button type="button" class="lab-btn is-ghost" data-tr-prev>← 上一步</button>
        <button type="button" class="lab-btn is-accent" data-tr-next>下一步 →</button>
        <span class="tr-step-num" data-tr-num>1 / ${compiledSteps.length}</span>
      </div>
      <div class="tr-dots" role="group" aria-label="跳到指定推演步骤">
        ${compiledSteps
          .map((_, si) => `<button type="button" class="tr-dot${si === 0 ? " is-cur" : ""}" data-press data-tr-jump="${si}">${si + 1}</button>`)
          .join("")}
      </div>
    </div>
  </section>`;
}

export const TRACE_STEPPER_JS = `
(function(){
  function esc(s){
    return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  }
  document.querySelectorAll("[data-trace-card]").forEach(function(card){
    var dataEl=card.querySelector("[data-trace-data]");
    if(!dataEl) return;
    var steps=[];
    try{steps=JSON.parse(dataEl.textContent||"[]");}catch(e){return;}
    if(!steps.length) return;

    var cur=0, blind=false, revealed=true;
    var prevBtn=card.querySelector("[data-tr-prev]");
    var nextBtn=card.querySelector("[data-tr-next]");
    var blindBtn=card.querySelector("[data-tr-blind]");
    var revBtn=card.querySelector("[data-tr-reveal]");
    var numEl=card.querySelector("[data-tr-num]");
    var predFold=card.querySelector("[data-tr-pred-fold]");
    var predText=card.querySelector("[data-tr-pred-text]");
    var stateFold=card.querySelector("[data-tr-state-fold]");
    var stackEl=card.querySelector("[data-tr-stack]");
    var heapWrap=card.querySelector("[data-tr-heap-wrap]");
    var heapEl=card.querySelector("[data-tr-heap]");
    var outWrap=card.querySelector("[data-tr-out-wrap]");
    var outEl=card.querySelector("[data-tr-out]");
    var expEl=card.querySelector("[data-tr-exp]");

    function renderStep(){
      var st=steps[cur];
      if(!st) return;
      card.querySelectorAll("[data-tr-line]").forEach(function(ln){
        ln.classList.toggle("is-cur",Number(ln.getAttribute("data-tr-line"))===st.line);
      });
      card.querySelectorAll("[data-tr-jump]").forEach(function(d){
        d.classList.toggle("is-cur",Number(d.getAttribute("data-tr-jump"))===cur);
      });
      if(numEl) numEl.textContent=(cur+1)+" / "+steps.length;
      if(prevBtn) prevBtn.disabled=(cur===0);
      if(nextBtn) nextBtn.textContent=(cur===steps.length-1)?"↻ 回到第 1 步":"下一步 →";

      if(stackEl){
        stackEl.innerHTML=(st.stack||[]).map(function(fr){
          return '<div class="tr-frame"><div class="tr-fname">'+esc(fr.frame||"main()")+'</div><div class="tr-vars">'+
            (fr.vars||[]).map(function(v){
              return '<span class="tr-var'+(v.changed?" is-chg":"")+'"><b>'+esc(v.name)+'</b>=<span>'+esc(v.val)+'</span></span>';
            }).join("")+
          '</div></div>';
        }).join("") || '<span style="font-size:12px;color:var(--ink2)">（尚无栈变量）</span>';
      }
      if(heapWrap && heapEl){
        var hasHeap=Array.isArray(st.heap) && st.heap.length>0;
        heapWrap.style.display=hasHeap?"":"none";
        if(hasHeap){
          heapEl.innerHTML=st.heap.map(function(obj){
            return '<div class="tr-hobj'+(obj.changed?" is-chg":"")+'"><span><span class="tr-hid">'+esc(obj.id)+'</span> <b>'+esc(obj.type)+'</b></span><span>'+esc(obj.fields)+'</span></div>';
          }).join("");
        }
      }
      if(outWrap && outEl){
        var hasOut=!!(st.output && st.output.length);
        outWrap.style.display=hasOut?"":"none";
        if(hasOut) outEl.textContent=st.output;
      }
      if(expEl) expEl.innerHTML=st.explainHtml||"";

      var needHold=blind && !!st.predictHtml && !revealed;
      if(predText) predText.innerHTML=st.predictHtml||"";
      if(predFold) predFold.classList.toggle("is-open",needHold);
      if(stateFold) stateFold.classList.toggle("is-open",!needHold);
    }

    function goTo(idx){
      cur=(idx+steps.length)%steps.length;
      revealed=!(blind && !!steps[cur].predictHtml);
      renderStep();
    }

    if(prevBtn) prevBtn.addEventListener("click",function(){if(cur>0) goTo(cur-1);});
    if(nextBtn) nextBtn.addEventListener("click",function(){goTo(cur+1);});
    card.querySelectorAll("[data-tr-jump]").forEach(function(d){
      d.addEventListener("click",function(){goTo(Number(d.getAttribute("data-tr-jump")));});
    });
    if(blindBtn){
      blindBtn.addEventListener("click",function(){
        blind=!blind;
        blindBtn.classList.toggle("is-on",blind);
        blindBtn.setAttribute("aria-pressed",blind?"true":"false");
        revealed=!(blind && !!steps[cur].predictHtml);
        renderStep();
      });
    }
    if(revBtn){
      revBtn.addEventListener("click",function(){
        revealed=true;
        renderStep();
      });
    }
    renderStep();
  });
})();
`;
