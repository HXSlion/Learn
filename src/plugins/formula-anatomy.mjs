/* ============================================================
   Learn · L3 插件：公式语义解剖 + LIATE 选 u 实验台 + 行内 Popover
   - 仅在声明 formulaAnatomy / liateLab 能力的学案页按需内联
   - 3 语义色族（输入 / 变换 / 结果）× 无限编号 ①–N，支持 4 部件 / 6 部件 / 任意长度
   - 受本课 anatomy 开关控制，关闭时自动隐藏，不留空框
   ============================================================ */

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const FORMULA_ANATOMY_CSS = `
:root{
  --sem-in:#15776F;        --sem-in-bg:#EBF7F4;
  --sem-op:#B24D1E;        --sem-op-bg:#FFF1E6;
  --sem-out:#A9343A;       --sem-out-bg:#FCEEEF;
}
.xa-night{
  --sem-in:#B69BD9;        --sem-in-bg:#2A223E;
  --sem-op:#E6A964;        --sem-op-bg:#332721;
  --sem-out:#EB99A1;       --sem-out-bg:#35232E;
}

.anat-card{
  position:relative;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:22px 24px;margin:20px 0;
}
.anat-top{
  display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:8px;
}
.anat-top h2{margin:0}
.sem-legend{
  display:flex;align-items:center;gap:14px;flex-wrap:wrap;
  font:700 12px var(--sans);color:var(--ink2);margin:6px 0 14px;
}
.sem-key{display:inline-flex;align-items:center;gap:6px}
.sem-dot{width:10px;height:10px;border-radius:50%;border:1.5px solid var(--line);display:inline-block}
.sem-key[data-sem="in"] .sem-dot{background:var(--sem-in)}
.sem-key[data-sem="op"] .sem-dot{background:var(--sem-op)}
.sem-key[data-sem="out"] .sem-dot{background:var(--sem-out)}

.anat-formula{
  display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px 8px;
  padding:20px 16px;margin:0 0 16px;
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:16px;
}
.anat-op{font:800 20px/1 var(--round);color:var(--ink2);padding:0 2px}

.anat-part{
  --p-c:var(--sem-in);--p-bg:var(--sem-in-bg);
  position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:5px;
  padding:11px 15px 8px;border:2px solid var(--lab-border-soft);border-radius:13px;
  background:var(--lab-surface);color:var(--ink);cursor:pointer;
  box-shadow:2px 2px 0 var(--lab-border-soft);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast),
             border-color var(--dur-fast),background-color var(--dur-fast),opacity var(--dur-mid);
}
.anat-part[data-sem="in"]{--p-c:var(--sem-in);--p-bg:var(--sem-in-bg)}
.anat-part[data-sem="op"]{--p-c:var(--sem-op);--p-bg:var(--sem-op-bg)}
.anat-part[data-sem="out"]{--p-c:var(--sem-out);--p-bg:var(--sem-out-bg)}

.anat-idx{
  position:absolute;top:-9px;left:-8px;
  min-width:20px;height:20px;padding:0 5px;border-radius:999px;
  background:var(--p-c);color:#fff;border:1.5px solid var(--line);
  font:800 11px/17px var(--round);text-align:center;
  transition:transform var(--dur-spring) var(--ease-bounce);
}
.xa-night .anat-idx{color:#12101A}
.anat-part .katex{font-size:1.22em;color:var(--ink)}
.anat-part small{font:800 11px/1 var(--sans);color:var(--p-c);letter-spacing:.02em}
.anat-part:hover{border-color:var(--p-c);transform:translateY(-2px)}
.anat-stage.has-focus .anat-part:not(.is-on){opacity:.62}
.anat-part.is-on{
  opacity:1;background:var(--p-bg);border-color:var(--p-c);
  box-shadow:3px 4px 0 var(--p-c);transform:translate(-1px,-3px) scale(1.03);
}
.anat-part.is-on .anat-idx{transform:scale(1.15)}

.anat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
.anat-note{
  --p-c:var(--sem-in);--p-bg:var(--sem-in-bg);
  position:relative;border:2px solid var(--lab-border-soft);border-radius:14px;padding:13px 15px;
  background:var(--lab-surface-2);cursor:pointer;
  transition:border-color var(--dur-fast),transform var(--dur-spring) var(--ease-spring),
             box-shadow var(--dur-fast),background-color var(--dur-fast),opacity var(--dur-mid);
}
.anat-note[data-sem="in"]{--p-c:var(--sem-in);--p-bg:var(--sem-in-bg)}
.anat-note[data-sem="op"]{--p-c:var(--sem-op);--p-bg:var(--sem-op-bg)}
.anat-note[data-sem="out"]{--p-c:var(--sem-out);--p-bg:var(--sem-out-bg)}
.anat-note-hd{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.anat-note-no{
  width:21px;height:21px;border-radius:999px;flex:0 0 auto;
  background:var(--p-c);color:#fff;border:1.5px solid var(--line);
  display:grid;place-items:center;font:800 11px/1 var(--round);
}
.xa-night .anat-note-no{color:#12101A}
.anat-note-hd b{font:800 14px/1.35 var(--round);color:var(--ink)}
.anat-note-role{
  margin-left:auto;font:800 11px/1 var(--sans);color:var(--p-c);
  padding:3px 7px;border-radius:999px;background:var(--p-bg);flex:0 0 auto;
}
.anat-note p{margin:0;font-size:13.5px;line-height:1.75;color:var(--ink2)}
.anat-note .ex-map{
  margin-top:8px;padding-top:8px;border-top:1px dashed var(--lab-border-soft);
  font:700 13px/1.6 var(--sans);color:var(--p-c);
}
.anat-note:hover{border-color:var(--p-c);transform:translateY(-2px)}
.anat-stage.has-focus .anat-note:not(.is-on){opacity:.66}
.anat-note.is-on{
  opacity:1;border-color:var(--p-c);background:var(--lab-surface);
  box-shadow:3px 4px 0 var(--p-c);transform:translateY(-3px);
}

/* ── LIATE 选 u 实验台 ── */
.liate-tabs{
  display:inline-flex;flex-wrap:wrap;gap:4px;padding:4px;margin:10px 0 16px;
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  box-shadow:2px 2px 0 var(--line);
  --thumb-bg:var(--accent);--thumb-r:10px;--thumb-border:0px solid transparent;--thumb-shadow:none;
}
.xa-night .liate-tabs{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.liate-tab{
  padding:8px 13px;border:0;border-radius:10px;
  background:transparent;color:var(--ink);font:700 13.5px var(--sans);
  cursor:pointer;box-shadow:none;
  transition:color var(--dur-fast),background-color var(--dur-fast);
}
.liate-tab:hover:not(.is-on){background:var(--lab-surface);color:var(--ink)}
.liate-tab:active{transform:none!important}
.liate-tab.is-on,.liate-tab.is-on .katex{color:var(--on-accent)}

.liate-stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:16px;align-items:stretch}
.liate-pick{
  background:var(--lab-surface-2);border:2px dashed var(--line);border-radius:16px;
  padding:16px 18px;display:flex;flex-direction:column;gap:10px;justify-content:center;
}
.liate-choices{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.choice-btn{
  padding:13px 10px;border:2px solid var(--line);border-radius:14px;
  background:var(--lab-surface);color:var(--ink);cursor:pointer;
  box-shadow:3px 3px 0 var(--line);text-align:center;
}
.choice-btn:hover{background:var(--primary-bg);transform:translate(-1px,-2px);box-shadow:4px 5px 0 var(--line)}
.choice-btn.is-win{background:var(--accent);color:var(--on-accent);transform:translate(-1px,-2px) scale(1.02)}
.xa-night .choice-btn.is-win{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent)}
.choice-btn.is-win .katex,.choice-btn.is-win small{color:var(--on-accent)}
.choice-btn.is-bad{background:var(--primary-bg);border-color:var(--xa-mark)}
.choice-btn .katex{font-size:1.2em}
.choice-btn small{display:block;margin-top:6px;font:800 11.5px var(--sans);color:var(--ink2)}
.liate-result{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:16px 18px;display:flex;flex-direction:column;gap:10px;justify-content:center;
}
.liate-result-in{animation:lab-pop-in 300ms var(--ease-spring) both}
.liate-verdict{font:800 15.5px/1.4 var(--round);color:var(--accent)}
.liate-verdict.is-bad{color:var(--xa-mark)}
.liate-math{
  padding:10px 14px;border-radius:12px;background:var(--lab-surface-2);
  border:1.5px solid var(--lab-border-soft);overflow-x:auto;
}
.liate-math.is-bad{border-color:var(--xa-mark);background:var(--primary-bg)}

/* ── 行内 Popover 速查（窄屏自动居中弹层） ── */
.peek-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:14px;padding-top:12px;border-top:1.5px dashed var(--lab-border-soft);font:700 13px var(--sans);color:var(--ink2)}
.peek-btn{
  display:inline-flex;align-items:center;padding:2px 8px;border:0;border-bottom:2px dashed var(--accent);
  background:transparent;color:var(--accent);font:800 13px var(--sans);
  cursor:pointer;border-radius:6px 6px 0 0;transition:background var(--dur-fast);
}
.peek-btn:hover,.peek-btn:focus-visible{background:var(--primary-bg)}
[popover].peek-card{
  inset:0;margin:auto;padding:16px 18px;width:min(370px,calc(100vw - 28px));height:fit-content;
  background:var(--lab-surface);color:var(--ink);
  border:2px solid var(--line);border-radius:16px;box-shadow:5px 5px 0 var(--line);
  opacity:0;transform:translateY(-8px) scale(.94);
}
[popover].peek-card:popover-open{opacity:1;transform:translateY(0) scale(1)}
[popover].peek-card::backdrop{background:rgba(18,16,26,.28)}
.peek-card h3,.peek-card h4{font:800 16px/1.4 var(--round);margin:0 0 8px}
.peek-card p{margin:8px 0 0;font-size:13.5px;line-height:1.75;color:var(--ink2)}
.peek-card .pk-fx{padding:10px 12px;border-radius:10px;background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);text-align:center;overflow-x:auto}

[data-plugin-slot="anatomy"].is-plugin-off{display:none!important}
@media (max-width:920px){.liate-stage{grid-template-columns:minmax(0,1fr)}}
@media (max-width:640px){.anat-card{padding:16px 14px}.liate-pick,.liate-result{padding:13px}}
`;

export function renderFormulaAnatomy(data, { K, rich }) {
  if (!data || !Array.isArray(data.tokens) || !data.tokens.length) return "";
  const parts = data.tokens.filter((t) => t.type === "part");
  const firstId = parts[0]?.id || "";

  const formulaHtml = data.tokens
    .map((t) => {
      if (t.type === "op") return `<span class="anat-op">${t.latex ? K(t.latex) : esc(t.text || "")}</span>`;
      const isFirst = t.id === firstId;
      return `<button type="button" class="anat-part${isFirst ? " is-on" : ""}" data-pid="${esc(t.id)}" data-sem="${esc(t.sem || "in")}">
        <span class="anat-idx">${esc(t.idx)}</span>${K(t.latex || "")}<small>${esc(t.tag || "")}</small>
      </button>`;
    })
    .join("");

  const notesHtml = parts
    .map((p) => {
      const isFirst = p.id === firstId;
      return `<article class="anat-note${isFirst ? " is-on" : ""}" data-pid="${esc(p.id)}" data-sem="${esc(p.sem || "in")}">
        <div class="anat-note-hd">
          <span class="anat-note-no">${esc(p.idx)}</span>
          <b>${rich(p.title || "")}</b>
          <span class="anat-note-role">${esc(p.roleLabel || "")}</span>
        </div>
        <p>${rich(p.desc || "")}</p>
        ${p.ex ? `<div class="ex-map">${rich(p.ex)}</div>` : ""}
      </article>`;
    })
    .join("");

  let peeksHtml = "";
  if (Array.isArray(data.peeks) && data.peeks.length) {
    const btns = data.peeks
      .map((pk, idx) => `<button type="button" class="peek-btn" popovertarget="peek-pop-${idx}">${esc(pk.label)}</button>`)
      .join("");
    const cards = data.peeks
      .map(
        (pk, idx) => `<div id="peek-pop-${idx}" popover="auto" class="peek-card">
          <div class="lbl">${esc(pk.kicker || "前置速查")}</div>
          <h3>${rich(pk.title || "")}</h3>
          ${pk.latex ? `<div class="pk-fx">${K(pk.latex, true)}</div>` : ""}
          <p>${rich(pk.desc || "")}</p>
        </div>`
      )
      .join("");
    peeksHtml = `<div class="peek-bar"><span>原地速查：</span>${btns}</div>${cards}`;
  }

  return `<section class="anat-card" data-plugin-slot="anatomy" data-anat-root>
    <div class="anat-top">
      <div>
        <div class="lbl" style="margin-bottom:3px">${esc(data.label || "公式语义解剖")}</div>
        <h2>${rich(data.heading || "拆解公式里的每个角色")}</h2>
      </div>
    </div>
    ${data.sub ? `<p class="sub">${rich(data.sub)}</p>` : ""}
    <div class="sem-legend" aria-label="数学语义色族图例">
      <span class="sem-key" data-sem="in"><i class="sem-dot"></i>输入 / 主体</span>
      <span class="sem-key" data-sem="op"><i class="sem-dot"></i>变换 / 算子</span>
      <span class="sem-key" data-sem="out"><i class="sem-dot"></i>补偿 / 结果</span>
    </div>
    <div class="anat-stage has-focus">
      <div class="anat-formula" role="group" aria-label="公式部件">${formulaHtml}</div>
      <div class="anat-grid">${notesHtml}</div>
    </div>
    ${peeksHtml}
  </section>`;
}

export function renderLiateLab(lab, { K, rich }) {
  if (!lab || !Array.isArray(lab.problems) || !lab.problems.length) return "";
  const compiled = lab.problems.map((p) => ({
    labelHtml: K(p.labelLatex || ""),
    integralHtml: K(p.integralLatex || "", true),
    opts: (p.opts || []).map((o) => ({
      html: K(o.latex || ""),
      tag: o.tag || "",
      ok: !!o.ok,
      verdict: o.verdict || "",
      mathHtml: K(o.mathLatex || "", true),
      explain: rich(o.explain || ""),
    })),
  }));

  const tabsHtml = compiled
    .map((d, i) => `<button type="button" class="liate-tab${i === 0 ? " is-on" : ""}" data-liate-idx="${i}">${d.labelHtml}</button>`)
    .join("");

  return `<section class="anat-card" data-plugin-slot="anatomy" data-liate-root>
    <div class="lbl">${esc(lab.label || "LIATE 选 u 试错实验")}</div>
    <h2 style="margin-bottom:6px">${rich(lab.heading || "选错 $u$ 会怎样？点一下直接看后果")}</h2>
    <p class="sub">${rich(lab.sub || "切一道题，选你认为该拿去求导的因子，对比换出的新积分：")}</p>
    <div class="liate-tabs" data-slide-group>${tabsHtml}</div>
    <div class="liate-stage">
      <div class="liate-pick">
        <div style="font:800 13px var(--sans);color:var(--ink2)">当前被积函数</div>
        <div class="liate-integral" style="font-size:1.2em;padding:6px 0"></div>
        <div style="font:800 13px var(--sans);color:var(--ink)">你会选哪一半当 ${K("u")}（拿去求导）？</div>
        <div class="liate-choices"></div>
      </div>
      <div class="liate-result">
        <div class="liate-verdict">先点选一个因子试试看</div>
        <p style="margin:0;font-size:14px;color:var(--ink2);line-height:1.8">故意点错一次，看新积分如何越算越复杂，直觉马上建立。</p>
      </div>
    </div>
    <script type="application/json" class="liate-payload">${JSON.stringify(compiled).replace(/</g, "\\u003c")}</script>
  </section>`;
}

export const FORMULA_ANATOMY_JS = `
(function(){
  var courseId=window.__LEARN_META?.courseId;
  function syncVisibility(plugins){
    document.querySelectorAll('[data-plugin-slot="anatomy"]').forEach(function(el){
      // hidden 与 inert 由精读节点过滤独立管理。
      el.classList.toggle("is-plugin-off",plugins.anatomy===false);
    });
  }
  syncVisibility(window.LearnStore.getPlugins(courseId));
  window.LearnStore.watchPlugins(courseId,syncVisibility);

  document.querySelectorAll("[data-anat-root]").forEach(function(root){
    function focusId(id){
      root.querySelectorAll(".anat-part").forEach(function(p){p.classList.toggle("is-on",p.getAttribute("data-pid")===id);});
      root.querySelectorAll(".anat-note").forEach(function(n){n.classList.toggle("is-on",n.getAttribute("data-pid")===id);});
    }
    root.addEventListener("click",function(e){
      var el=e.target.closest&&e.target.closest("[data-pid]");
      if(el) focusId(el.getAttribute("data-pid"));
    });
    root.addEventListener("mouseover",function(e){
      var el=e.target.closest&&e.target.closest("[data-pid]");
      if(el) focusId(el.getAttribute("data-pid"));
    });
  });

  document.querySelectorAll("[data-liate-root]").forEach(function(root){
    var pay=root.querySelector(".liate-payload");
    if(!pay) return;
    var DATA=[];
    try{DATA=JSON.parse(pay.textContent||"[]");}catch(e){return;}
    var tabsEl=root.querySelector(".liate-tabs");
    var intEl=root.querySelector(".liate-integral");
    var chEl=root.querySelector(".liate-choices");
    var resEl=root.querySelector(".liate-result");

    function renderProblem(idx){
      var item=DATA[idx];
      if(!item) return;
      tabsEl.querySelectorAll(".liate-tab").forEach(function(b,i){b.classList.toggle("is-on",i===idx);});
      if(window.__labSyncSlider) window.__labSyncSlider(tabsEl);
      intEl.innerHTML='<div class="liate-result-in">'+item.integralHtml+'</div>';
      chEl.innerHTML=item.opts.map(function(o,oi){
        return '<button type="button" class="choice-btn" data-opt="'+oi+'">'+o.html+'<small>'+o.tag+'</small></button>';
      }).join("");
      resEl.innerHTML='<div class="liate-result-in"><div class="liate-verdict">点选一个因子试试看</div><p style="margin:0;font-size:14px;color:var(--ink2);line-height:1.8">选对看优雅收尾，选错也能亲眼看到为什么越算越远。</p></div>';
      chEl.querySelectorAll("[data-opt]").forEach(function(b){
        b.addEventListener("click",function(){
          var opt=item.opts[Number(b.getAttribute("data-opt"))];
          if(!opt) return;
          chEl.querySelectorAll(".choice-btn").forEach(function(x){x.classList.remove("is-win","is-bad");});
          b.classList.add(opt.ok?"is-win":"is-bad");
          var fillLiate=function(){
            resEl.innerHTML='<div class="liate-result-in">'+
              '<div class="liate-verdict'+(opt.ok?'':' is-bad')+'">'+opt.verdict+'</div>'+
              '<div class="liate-math'+(opt.ok?'':' is-bad')+'">'+opt.mathHtml+'</div>'+
              '<p style="margin:0;font-size:14px;line-height:1.75;color:var(--ink2)">'+opt.explain+'</p></div>';
          };
          if(window.__labSwap) window.__labSwap(resEl,fillLiate,{height:true});
          else fillLiate();
          if(opt.ok && window.__labBurst){
            var r=b.getBoundingClientRect();
            window.__labBurst(r.left+r.width/2,r.top+r.height/2);
          }else if(!opt.ok){
            resEl.classList.remove("is-shaking");void resEl.offsetWidth;resEl.classList.add("is-shaking");
            b.classList.remove("is-shaking");void b.offsetWidth;b.classList.add("is-shaking");
          }
        });
      });
    }
    tabsEl.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest("[data-liate-idx]");
      if(b) renderProblem(Number(b.getAttribute("data-liate-idx")));
    });
    renderProblem(0);
  });
})();
`;
