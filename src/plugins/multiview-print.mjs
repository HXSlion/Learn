/* ============================================================
   Learn Plugin · 多视图切换（精读长卷 / 1:1 物理拖拽闪卡 / A4 打印单页）（L2）
   - 自动从本节现有 blocks（tip / formula / pitlist / pit / recap / drill）抽取闪卡与 A4 复习单
   - 0 改旧 content.json，22 节全量即时生效
   ============================================================ */

export const MULTIVIEW_CSS = `
.mv-seg{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .mv-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.mv-seg button{
  border:0;border-radius:8px;background:transparent;
  color:var(--ink2);font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;
  transition:color var(--dur-fast);white-space:nowrap;
}
.mv-seg button.is-on{color:var(--on-accent)}

.mv-pane{display:none}
.mv-pane.is-on{display:block;animation:lab-pop-in 260ms var(--ease-out) both}

/* 视图 B：1:1 物理手势拖拽闪卡叠页 */
.deck-stage{max-width:640px;margin:8px auto 0}
.deck-tip{
  text-align:center;font:700 13px var(--sans);color:var(--ink2);margin-bottom:14px;
}
.fc-stack{
  position:relative;min-height:290px;margin-bottom:32px;touch-action:pan-y;
}
.fc-card{
  position:absolute;inset:0;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:20px;
  padding:22px 24px;display:flex;flex-direction:column;justify-content:space-between;
  transition:transform var(--dur-spring) var(--ease-spring),opacity 220ms var(--ease-out),box-shadow var(--dur-fast);
  -webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;
  will-change:transform;
}
.fc-card[data-d="0"]{position:relative;min-height:290px;transform:translate3d(0,0,0) scale(1);z-index:5;box-shadow:var(--shadow);cursor:grab}
.fc-card[data-d="0"].is-dragging{cursor:grabbing;transition:none!important;box-shadow:7px 9px 0 var(--line)}
.fc-card[data-d="1"]{transform:translate3d(0,11px,0) scale(.975);z-index:4;box-shadow:none;pointer-events:none}
.fc-card[data-d="2"]{transform:translate3d(0,22px,0) scale(.95);z-index:3;box-shadow:none;pointer-events:none}
.fc-card[data-d="3"]{transform:translate3d(0,31px,0) scale(.925);z-index:2;opacity:.75;box-shadow:none;pointer-events:none}
.fc-card[data-d="hide"]{opacity:0;pointer-events:none;transform:translate3d(0,34px,0) scale(.9)}

.fc-stamp{
  position:absolute;top:16px;padding:4px 11px;border:2.5px solid currentColor;
  border-radius:9px;font:800 13.5px/1 var(--sans);letter-spacing:.1em;
  opacity:0;pointer-events:none;
}
.fc-stamp.is-ok{right:18px;color:var(--accent);transform:rotate(8deg)}
.fc-stamp.is-again{left:18px;color:var(--xa-mark);transform:rotate(-8deg)}

.fc-q{font:800 18.5px/1.6 var(--round);margin:8px 0 10px;color:var(--ink)}
.fc-ans-fold{margin:0}
.fc-ans-fold.is-open{margin:6px 0 8px}
.fc-ans{
  padding:12px 15px;border-radius:12px;background:var(--lab-surface-2);
  border:2px dashed var(--line-hair);font-size:14.5px;line-height:1.85;color:var(--ink);
  overflow-x:auto;
}
.fc-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:12px}
.fc-meta{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:11px 15px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface);font:800 13px var(--sans);
}

/* 视图 C：A4 省墨双栏打印单页 */
.a4-sheet{
  max-width:820px;margin:0 auto;background:#FFFFFF;color:#111111;
  border:2px solid #111111;padding:28px 30px;
  box-shadow:5px 5px 0 var(--line);
}
.a4-hd{
  display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;
  padding-bottom:10px;margin-bottom:16px;border-bottom:2px solid #111111;
}
.a4-hd h2{margin:0;font:800 20px/1.25 var(--round);color:#111111}
.a4-hd span{font:700 12px var(--sans);color:#444444}
.a4-cols{column-count:2;column-gap:22px;column-rule:1px dashed #B5B5B5}
.a4-block{break-inside:avoid;margin-bottom:13px;padding:10px 12px;border:1.5px solid #222222;border-radius:8px;background:#fff}
.a4-block b{display:block;font:800 13px/1.45 var(--sans);margin-bottom:4px;color:#111111}
.a4-block p,.a4-block li{margin:0;font-size:12.5px;line-height:1.7;color:#222222}
.a4-block ul{margin:4px 0 0;padding-left:16px}
.a4-block .a4-fx{margin:6px 0;text-align:center;overflow-x:auto}
.a4-sheet .katex{color:#111111!important}
.a4-foot{
  margin-top:16px;padding-top:9px;border-top:1px solid #111111;
  display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;
  font:700 11.5px var(--sans);color:#555555;
}

@page{
  size:A4 portrait;
  margin:10mm;
}
@media print{
  html,body,body.has-topbar{
    padding:0!important;margin:0!important;
    background:#fff!important;color:#111!important;
    -webkit-print-color-adjust:exact;print-color-adjust:exact;
  }
  .site-bar,.scroll-ribbon-wrap,.side,.rail,.mob-stage-bar,.lesson-dock,.crumb,.meta,h1,.en,.dek,#mv-scroll,#mv-deck,.ai-fab,.ai-drawer,.ai-backdrop,.lab-toast,.lab-tip{display:none!important}
  .app{display:block!important;padding:0!important;margin:0!important;max-width:none!important}
  .app > main{max-width:none!important;padding:0!important;margin:0!important}
  #mv-print{display:block!important;animation:none!important}
  .a4-sheet{
    border:0!important;box-shadow:none!important;padding:0!important;
    margin:0!important;max-width:none!important;width:100%!important;
    background:#fff!important;color:#111!important;
  }
  .a4-hd{padding-bottom:8px;margin-bottom:12px}
  .a4-hd h2{font-size:17px}
  .a4-cols{
    column-count:2!important;column-gap:16px!important;
    column-rule:1px dashed #B5B5B5!important;
  }
  .a4-block{
    break-inside:avoid!important;page-break-inside:avoid!important;
    margin-bottom:10px;padding:8px 10px;overflow:visible!important;
  }
  .a4-block p,.a4-block li{font-size:11.5px;line-height:1.58}
  .a4-block .a4-fx,.a4-block .katex-display{
    overflow:visible!important;max-width:100%!important;
  }
  .a4-block .a4-fx .katex{font-size:.9em!important}
  .a4-foot{margin-top:10px;padding-top:7px;font-size:10.5px}
}
@media screen and (max-width:740px){
  .a4-cols{column-count:1}
  .a4-sheet{padding:18px 16px}
}
`;

/** 自动从本节 blocks 抽取闪卡（0 改 content.json） */
export function extractFlashcards(content, { K, rich, hrich }) {
  const cards = [];
  for (const b of content.blocks || []) {
    if (b.type === "tip") {
      cards.push({
        tag: "一句话核心",
        title: `用一句话概括「${content.meta.title}」的本质`,
        ans: rich(b.text),
      });
    } else if (b.type === "formula") {
      cards.push({
        tag: "核心公式",
        title: hrich(b.title || b.label || "写出核心公式"),
        ans:
          (b.latex ? `<div style="margin:6px 0;text-align:center">${K(b.latex, true)}</div>` : "") +
          (b.latex2 ? `<div style="margin:6px 0;text-align:center">${K(b.latex2, true)}</div>` : "") +
          (b.text ? `<p style="margin:6px 0 0">${rich(b.text)}</p>` : ""),
      });
    } else if (b.type === "pit") {
      cards.push({
        tag: "避坑检查",
        title: hrich(b.title || "高频易错点"),
        ans: rich(b.text),
      });
    } else if (b.type === "pitlist") {
      (b.items || []).forEach((it, idx) => {
        cards.push({
          tag: `高频坑 ${String(idx + 1).padStart(2, "0")}`,
          title: hrich(it.title),
          ans: rich(it.text),
        });
      });
    } else if (b.type === "drill") {
      (b.items || []).slice(0, 4).forEach((it, idx) => {
        cards.push({
          tag: `快问快答 ${idx + 1}`,
          title: rich(it.q),
          ans: rich(it.a),
        });
      });
    }
  }
  return cards.slice(0, 14);
}

/** 自动编译 A4 省墨双栏复习单（0 改 content.json） */
export function renderA4Sheet(course, chapter, section, content, { K, rich, hrich }) {
  const blocks = [];
  for (const b of content.blocks || []) {
    if (b.type === "tip") {
      blocks.push(`<div class="a4-block"><b>核心一句话</b><p>${rich(b.text)}</p></div>`);
    } else if (b.type === "formula") {
      blocks.push(
        `<div class="a4-block"><b>${hrich(b.title || b.label || "核心公式")}</b>` +
          (b.latex ? `<div class="a4-fx">${K(b.latex, false)}</div>` : "") +
          (b.latex2 ? `<div class="a4-fx">${K(b.latex2, false)}</div>` : "") +
          (b.warn ? `<p>${rich(b.warn)}</p>` : "") +
          `</div>`
      );
    } else if (b.type === "steps") {
      blocks.push(
        `<div class="a4-block"><b>${hrich(b.title || b.label || "标准步骤")}</b><ul>` +
          (b.steps || []).map((s) => `<li><b>${rich(s.b)}</b> ${rich(s.text)}</li>`).join("") +
          `</ul></div>`
      );
    } else if (b.type === "pitlist") {
      blocks.push(
        `<div class="a4-block"><b>${hrich(b.title || "常见易错点")}</b><ul>` +
          (b.items || []).map((it) => `<li><b>${hrich(it.title)}</b>${rich(it.text)}</li>`).join("") +
          `</ul></div>`
      );
    } else if (b.type === "pit") {
      blocks.push(`<div class="a4-block"><b>${hrich(b.title || "易错坑")}</b><p>${rich(b.text)}</p></div>`);
    } else if (b.type === "recap") {
      blocks.push(
        `<div class="a4-block"><b>${hrich(b.title || "一页速记")}</b><ul>` +
          (b.items || []).map((it) => `<li>${rich(it)}</li>`).join("") +
          `</ul></div>`
      );
    }
  }

  return `<div class="a4-sheet">
    <div class="a4-hd">
      <div>
        <h2>${course.title} · §${section.id} ${content.meta.title}</h2>
        <span>${chapter.title} · ${content.meta.titleEn || ""}</span>
      </div>
      <span>A4 双栏速记单</span>
    </div>
    <div class="a4-cols">${blocks.join("")}</div>
    <div class="a4-foot">
      <span>Learn 离线学案 · 打印时自动隐去侧栏与阴影</span>
      <span>按 Ctrl+P / ⌘+P 可直接打印</span>
    </div>
  </div>`;
}

export const MULTIVIEW_JS = `
(function(){
  var printBtn=document.getElementById("btn-do-print");
  var viewBtns=[].slice.call(document.querySelectorAll("[data-mv-view]"));
  viewBtns.forEach(function(b){
    b.addEventListener("click",function(){
      var v=b.getAttribute("data-mv-view");
      viewBtns.forEach(function(x){x.classList.toggle("is-on",x===b);});
      if(window.__labSyncSlider) window.__labSyncSlider(b);
      ["scroll","deck","print"].forEach(function(id){
        var p=document.getElementById("mv-"+id);
        if(p) p.classList.toggle("is-on",id===v);
      });
      if(printBtn) printBtn.style.display=v==="print"?"inline-flex":"none";
    });
  });
  if(printBtn) printBtn.addEventListener("click",function(){window.print();});

  var CARDS=window.__LEARN_FLASHCARDS||[];
  var stackEl=document.getElementById("fc-stack");
  var progEl=document.getElementById("fc-progress");
  var resetBtn=document.getElementById("fc-reset");
  if(!stackEl || !CARDS.length) return;

  var queue=[], mastered=0, activeSpring=null;

  function resetDeck(){
    if(activeSpring){activeSpring.stop();activeSpring=null;}
    queue=CARDS.map(function(c,i){return {id:i,tag:c.tag,title:c.title,ans:c.ans};});
    mastered=0;
    renderDeck();
  }

  function renderDeck(){
    if(progEl) progEl.textContent="待复习 "+queue.length+" 张 · 已掌握 "+mastered+" 张";
    if(!queue.length){
      stackEl.innerHTML='<div class="fc-card" data-d="0" style="align-items:center;justify-content:center;text-align:center;animation:lab-pop-in 320ms var(--ease-out) both"><div class="lbl">全部刷完 ✓</div><div class="fc-q">本节闪卡已全部过关！</div><button type="button" class="lab-btn is-accent" id="fc-again-all">再来一轮</button></div>';
      var ag=document.getElementById("fc-again-all");
      if(ag) ag.addEventListener("click",resetDeck);
      var r=stackEl.getBoundingClientRect();
      if(window.__labBurst && r.width>0) window.__labBurst(r.left+r.width/2,r.top+r.height/2);
      return;
    }
    stackEl.innerHTML=queue.map(function(c,idx){
      var d=idx<4?String(idx):"hide";
      return '<article class="fc-card" data-d="'+d+'" data-idx="'+idx+'">'+
        '<span class="fc-stamp is-ok">✓ 记住了</span>'+
        '<span class="fc-stamp is-again">↺ 再练一次</span>'+
        '<div><div class="lbl">'+c.tag+'</div><div class="fc-q">'+c.title+'</div>'+
          '<div class="smooth-fold fc-ans-fold"><div class="smooth-fold-in"><div class="fc-ans">'+c.ans+'</div></div></div>'+
        '</div>'+
        '<div class="fc-actions">'+
          '<button type="button" class="lab-btn" data-fc="flip">翻看正解</button>'+
          '<div style="display:flex;gap:8px">'+
            '<button type="button" class="lab-btn is-ghost" data-fc="again">↺ 放回牌堆</button>'+
            '<button type="button" class="lab-btn is-accent" data-fc="ok">✓ 记住了</button>'+
          '</div>'+
        '</div>'+
      '</article>';
    }).join("");
    bindTopDrag();
  }

  function commitSwipe(topCard, dir, startDx, startDy){
    var ok=dir>0;
    var r=topCard.getBoundingClientRect();
    topCard.classList.remove("is-dragging");
    topCard.style.transition="transform 280ms cubic-bezier(.22,1,.36,1),opacity 240ms ease-out";
    topCard.style.transform="translate3d("+(dir*480)+"px,"+(startDy-32)+"px,0) rotate("+(dir*15)+"deg)";
    topCard.style.opacity="0";
    if(ok && window.__labBurst && r.width>0){
      window.__labBurst(r.left+r.width*0.72,r.top+40);
    }
    setTimeout(function(){
      var cur=queue.shift();
      if(ok) mastered++;
      else queue.push(cur);
      renderDeck();
    },230);
  }

  function bindTopDrag(){
    var topCard=stackEl.querySelector('.fc-card[data-d="0"]');
    if(!topCard) return;
    var okStamp=topCard.querySelector(".fc-stamp.is-ok");
    var agStamp=topCard.querySelector(".fc-stamp.is-again");
    var behind=[].slice.call(stackEl.querySelectorAll('.fc-card[data-d="1"],.fc-card[data-d="2"]'));
    var dragging=false, sx=0, sy=0, dx=0, dy=0, vx=0, lastX=0, lastT=0;

    function updateBehind(p){
      behind.forEach(function(c,i){
        var baseD=i+1;
        c.style.transition="none";
        c.style.transform="translate3d(0,"+((baseD*11)*(1-p*0.55)).toFixed(1)+"px,0) scale("+((1-baseD*0.025)+(p*0.015)).toFixed(4)+")";
      });
    }
    function resetBehind(){behind.forEach(function(c){c.style.transition="";c.style.transform="";});}

    topCard.addEventListener("selectstart",function(e){e.preventDefault();});
    topCard.addEventListener("pointerdown",function(e){
      if(e.target.closest("button")) return;
      if(activeSpring){activeSpring.stop();activeSpring=null;}
      dragging=true;sx=e.clientX;sy=e.clientY;dx=0;dy=0;vx=0;lastX=sx;lastT=performance.now();
      if(topCard.setPointerCapture) try{topCard.setPointerCapture(e.pointerId);}catch(err){}
      topCard.classList.add("is-dragging");
    });
    topCard.addEventListener("pointermove",function(e){
      if(!dragging) return;
      var now=performance.now(), dt=Math.max(8,now-lastT);
      dx=e.clientX-sx;dy=(e.clientY-sy)*0.22;
      vx=(e.clientX-lastX)/dt*1000;lastX=e.clientX;lastT=now;
      topCard.style.transform="translate3d("+dx.toFixed(1)+"px,"+dy.toFixed(1)+"px,0) rotate("+(dx*0.045).toFixed(2)+"deg)";
      var p=Math.min(1,Math.abs(dx)/110);
      if(okStamp) okStamp.style.opacity=dx>12?String(p):"0";
      if(agStamp) agStamp.style.opacity=dx<-12?String(p):"0";
      updateBehind(p);
    });
    function endDrag(){
      if(!dragging) return;
      dragging=false;topCard.classList.remove("is-dragging");
      if(Math.abs(dx)>95 || Math.abs(vx)>520){
        var dir=(Math.abs(vx)>520?vx:dx)>0?1:-1;
        resetBehind();commitSwipe(topCard,dir,dx,dy);
      }else{
        if(okStamp) okStamp.style.opacity="0";
        if(agStamp) agStamp.style.opacity="0";
        resetBehind();
        var curDx=dx, curDy=dy;
        activeSpring=window.__labSpring({
          from:curDx,to:0,velocity:vx*0.35,stiffness:340,damping:22,
          onUpdate:function(val){
            var k=curDx?val/curDx:0;
            topCard.style.transform="translate3d("+val.toFixed(1)+"px,"+(curDy*k).toFixed(1)+"px,0) rotate("+(val*0.045).toFixed(2)+"deg)";
          },
          onComplete:function(){topCard.style.transform="";activeSpring=null;}
        });
      }
    }
    topCard.addEventListener("pointerup",endDrag);
    topCard.addEventListener("pointercancel",endDrag);
  }

  stackEl.addEventListener("click",function(e){
    var btn=e.target.closest&&e.target.closest("[data-fc]");
    if(!btn) return;
    var act=btn.getAttribute("data-fc");
    var topCard=stackEl.querySelector('.fc-card[data-d="0"]');
    if(!topCard) return;
    if(act==="flip"){
      var fold=topCard.querySelector(".fc-ans-fold");
      var flipped=fold.classList.toggle("is-open");
      btn.textContent=flipped?"收起正解":"翻看正解";
      return;
    }
    commitSwipe(topCard,act==="ok"?1:-1,0,0);
  });
  if(resetBtn){
    resetBtn.addEventListener("click",function(){
      resetDeck();
      if(window.__learnToast) window.__learnToast("牌堆已重新洗好");
    });
  }
  resetDeck();
})();
`;
