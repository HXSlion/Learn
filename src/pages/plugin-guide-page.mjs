/* ============================================================
   Learn · 插件分类与注意事项（plugin-guide.html）
   - L1–L4 四类插件边界与缺数据自动关闭实景模拟
   - 非破坏式更新 vs 结构升级说明
   - 移动端自动转为堆叠卡片（0px 横向溢出）
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { PLUGINS_REGISTRY, PLUGIN_DETAILS } from "../core/store.mjs";
import { siteTopbar } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";

export function buildPluginGuidePage({ baseCss, docOverflowScript, sampleLessonHref = "courses/math105/ch7/7.1/index.html" }) {
  const pageCss = `
.pg-wrap{max-width:1100px;margin:0 auto;padding:30px 24px 88px}
.pg-top{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  margin-bottom:22px;padding-bottom:16px;border-bottom:2px dashed var(--line-hair);
}
.pg-top-l{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.pg-top h1{margin:0;font:800 clamp(22px,3vw,32px)/1.2 var(--round);letter-spacing:-.02em;color:var(--ink)}
.pg-sub{margin:6px 0 0;font-size:14px;line-height:1.7;color:var(--ink2);max-width:52em}

.pg-sec{margin-bottom:26px}
.pg-sec-hd{margin-bottom:12px}
.pg-sec-hd h2{margin:0;font:800 18.5px/1.3 var(--round);color:var(--ink);display:inline-flex;align-items:center;gap:7px}

.layer-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.layer-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:var(--shadow);padding:16px 18px;display:flex;flex-direction:column;gap:7px;
}
.layer-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.layer-badge{
  display:inline-flex;align-items:center;gap:6px;padding:3px 9px;
  border:1.5px solid var(--line);border-radius:8px;font:800 11.5px/1 ui-monospace,monospace;
  background:var(--lab-surface-2);color:var(--ink);
}
.layer-card.is-l2 .layer-badge{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-deep)}
.xa-night .layer-card.is-l2 .layer-badge{background:var(--accent-deep);color:var(--on-accent)}
.layer-card.is-l3 .layer-badge{background:var(--primary-bg);border-color:var(--primary);color:var(--primary-ink)}
.layer-flag{font:700 12px var(--sans);color:var(--ink2)}
.layer-card h3{margin:0;font:800 16px/1.3 var(--round);color:var(--ink)}
.layer-card p{margin:0;font-size:13.5px;line-height:1.68;color:var(--ink2)}
.layer-ex{margin-top:auto;padding-top:7px;border-top:1.5px dashed var(--lab-border-soft);font:700 12px var(--sans);color:var(--ink)}

.caveat-box{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:18px;
  box-shadow:var(--shadow);padding:20px 22px;display:flex;flex-direction:column;gap:14px;
}
.caveat-rules{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
.caveat-item{
  padding:12px 13px;border:1.5px solid var(--lab-border-soft);border-radius:12px;
  background:var(--lab-surface-2);display:flex;flex-direction:column;gap:4px;
}
.caveat-item b{display:inline-flex;align-items:center;gap:6px;font:800 13.5px var(--round);color:var(--ink)}
.caveat-item p{margin:0;font-size:12.5px;line-height:1.65;color:var(--ink2)}

.sim-stage{
  border:2px dashed var(--line-hair);border-radius:14px;padding:15px;background:var(--bg);
  display:flex;flex-direction:column;gap:12px;
}
.sim-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mode-seg{
  display:inline-flex;padding:3px;gap:2px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);--thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .mode-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.mode-seg button{border:0;border-radius:8px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:6px 12px;cursor:pointer}
.mode-seg button.is-on{color:var(--on-accent)}

.sim-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:9px}
.sim-pill{
  padding:10px 12px;border:2px solid var(--lab-border-soft);border-radius:12px;
  background:var(--lab-surface);display:flex;flex-direction:column;gap:4px;
}
.sim-pill.is-live{border-color:var(--accent)}
.sim-pill.is-auto-off{border-style:dashed;background:var(--lab-surface-2);opacity:.88}
.sim-pill.is-user-off{opacity:.58;background:var(--lab-surface-2)}
.sim-pill-hd{display:flex;align-items:center;justify-content:space-between;gap:6px}
.sim-pill-hd b{font:800 13px var(--round);color:var(--ink)}
.sim-st{
  font:800 10.5px/1 var(--sans);padding:3px 7px;border-radius:999px;white-space:nowrap;
  border:1.5px solid var(--line);
}
.sim-st.st-live{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-deep)}
.xa-night .sim-st.st-live{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}
.sim-st.st-skip{background:var(--primary-bg);border-color:var(--primary);color:var(--primary-ink)}
.sim-st.st-off{background:var(--lab-surface-3);border-color:var(--lab-border-soft);color:var(--ink2)}
.sim-pill small{font-size:12px;line-height:1.5;color:var(--ink2)}

.upg-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.upg-card{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:var(--shadow);padding:16px 18px;display:flex;flex-direction:column;gap:7px;
}
.upg-card.is-break{border-style:dashed;box-shadow:none;background:var(--lab-surface-2)}
.upg-card h3{margin:0;font:800 15.5px var(--round);color:var(--ink);display:flex;align-items:center;gap:7px}
.upg-card p,.upg-card li{font-size:13px;line-height:1.68;color:var(--ink2);margin:0}
.upg-card ul{margin:3px 0 0;padding-left:18px;display:flex;flex-direction:column;gap:4px}

.pg-table-wrap{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:var(--shadow);overflow:hidden;
}
.pg-table{width:100%;border-collapse:collapse;font-size:13px}
.pg-table th{
  text-align:left;padding:10px 12px;background:var(--lab-surface-2);
  border-bottom:2px solid var(--line);font:800 12px var(--sans);color:var(--ink2);white-space:nowrap;
}
.pg-table td{
  padding:10px 12px;border-bottom:1.5px solid var(--lab-border-soft);vertical-align:top;
  color:var(--ink2);line-height:1.55;
}
.pg-table td:first-child,.pg-table td:nth-child(2){white-space:nowrap}
.pg-table tr:last-child td{border-bottom:0}
.pg-table td b{color:var(--ink);font:800 13.5px var(--round);white-space:nowrap}
.pg-tag{
  display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;
  border:1.5px solid var(--line);font:800 11px/1.3 ui-monospace,monospace;white-space:nowrap;
}
.pg-tag.is-gen{background:var(--primary-bg);border-color:var(--primary);color:var(--primary-ink);font-family:var(--sans)}
.pg-tag.is-free{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-deep);font-family:var(--sans)}
.xa-night .pg-tag.is-free{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}

@media (max-width:860px){
  .pg-wrap{padding:22px 14px 72px}
  .layer-grid,.caveat-rules,.upg-grid{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:640px){
  .pg-table-wrap{background:transparent;border:0;box-shadow:none;overflow:visible}
  .pg-table thead{display:none}
  .pg-table,.pg-table tbody{display:block;width:100%}
  .pg-table tr{
    display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:baseline;
    background:var(--lab-surface);border:2px solid var(--line);border-radius:14px;
    box-shadow:2px 2px 0 var(--line);padding:12px 14px;margin-bottom:10px;
  }
  .pg-table tr:last-child{margin-bottom:0}
  .pg-table td{padding:0;border:0;white-space:normal}
  .pg-table td[data-col="name"]{grid-column:1;display:flex;align-items:center}
  .pg-table td[data-col="layer"]{grid-column:2;justify-self:start}
  .pg-table td[data-col="cond"],.pg-table td[data-col="fb"],.pg-table td[data-col="off"],.pg-table td[data-col="st"]{
    grid-column:1 / -1;display:flex;align-items:baseline;gap:8px;font-size:12.5px;
    padding-top:6px;border-top:1px dashed var(--lab-border-soft);
  }
  .pg-table td[data-label]::before{
    content:attr(data-label);flex:0 0 auto;font:800 11.5px var(--sans);color:var(--ink);
  }
}
`;

  const body = `
<div class="pg-wrap">
  <section class="pg-top m-reveal">
    <div>
      <div class="pg-top-l">
        <a class="lab-btn" href="settings.html#plugins">← 返回插件管理</a>
        <h1>插件分类与注意事项</h1>
      </div>
      <p class="pg-sub">不同插件对学案数据的要求不一样：有的开了就能用，有的需要这节学案先生成过对应内容。下面一页讲清。</p>
    </div>
    <a class="lab-btn is-accent" href="${sampleLessonHref}">${IC("book")} 进入示例学案 →</a>
  </section>

  <section class="pg-sec m-reveal">
    <div class="pg-sec-hd"><h2>${IC("layers")} 四类插件（L1–L4）</h2></div>
    <div class="layer-grid">
      <article class="layer-card">
        <div class="layer-hd"><span class="layer-badge">L1</span><span class="layer-flag">始终开启</span></div>
        <h3>基础阅读</h3>
        <p>正文、公式、主题配色与学习进度。哪怕关掉全部插件，也能清爽完整地学完每一节。</p>
        <div class="layer-ex">包含：正文卡片 · 数学公式 · 昼夜主题 · 阅读进度</div>
      </article>

      <article class="layer-card is-l2">
        <div class="layer-hd"><span class="layer-badge">L2</span><span class="layer-flag">随时开关</span></div>
        <h3>阅读小工具</h3>
        <p>不依赖学案额外生成内容，打开后全站所有新旧学案立刻生效。</p>
        <div class="layer-ex">包含：草稿纸 · 红板盲背 · 页边批注</div>
      </article>

      <article class="layer-card is-l3">
        <div class="layer-hd"><span class="layer-badge">L3</span><span class="layer-flag">需学案生成</span></div>
        <h3>内容互动卡</h3>
        <p>需要制作学案时同步生成对应数据。<b>只有生成过对应内容的学案，打开后才会显示。</b></p>
        <div class="layer-ex">包含：公式解剖 · 活几何图 · 分步例题 · 判型速测</div>
      </article>

      <article class="layer-card">
        <div class="layer-hd"><span class="layer-badge">L4</span><span class="layer-flag">个人记录</span></div>
        <h3>记录与同步</h3>
        <p>随学习过程积累的个人追问、省流卡与错题。本地离线可读，联网后同步账号。</p>
        <div class="layer-ex">包含：AI 伴读 · 薄弱清单</div>
      </article>
    </div>
  </section>

  <section class="pg-sec m-reveal">
    <div class="pg-sec-hd"><h2>${IC("shield")} 没生成过内容怎么办？</h2></div>
    <div class="caveat-box">
      <div class="caveat-rules">
        <div class="caveat-item">
          <b>${IC("info")} 开关只控制「要不要显示」</b>
          <p>开启 L3 插件后，有数据的学案就会正常展示；不会替老学案凭空造内容。</p>
        </div>
        <div class="caveat-item">
          <b>${IC("checkCircle")} 缺数据时本节自动关闭</b>
          <p>遇到没生成对应数据的学案，插件会在<b>这一节里自动关闭</b>，不会出现空框或报错。</p>
        </div>
        <div class="caveat-item">
          <b>${IC("sliders")} 不影响其他章节</b>
          <p>你的全局开关不会被改掉，翻到下一节有数据的学案时会自动恢复显示。</p>
        </div>
      </div>

      <div class="sim-stage">
        <div class="sim-top">
          <div style="font:800 13px var(--sans);color:var(--ink)">实景模拟（同步读取你当前的全局开关）：</div>
          <div class="mode-seg" id="pg-sim-seg" data-slide-group>
            <button type="button" class="is-on" data-sc="full">§7.1 完整学案（数据齐全）</button>
            <button type="button" data-sc="lite">§2.1 精简旧学案（缺少部分 L3 数据）</button>
          </div>
        </div>
        <div class="sim-grid" id="pg-sim-grid"></div>
      </div>
    </div>
  </section>

  <section class="pg-sec m-reveal">
    <div class="pg-sec-hd"><h2>${IC("sliders")} 以后插件升级，老学案要重做吗？</h2></div>
    <div class="upg-grid">
      <article class="upg-card">
        <h3>${IC("zap")} 外观与功能更新（无需重新生成）</h3>
        <p>绝大多数升级都属于这一类，全站已有学案自动同步变好：</p>
        <ul>
          <li>优化动画手感、排版细节或暗夜配色</li>
          <li>给草稿纸加粗细、给公式卡修复交互问题</li>
        </ul>
      </article>
      <article class="upg-card is-break">
        <h3>${IC("alert")} 内容结构升级（按需更新）</h3>
        <p>当插件新增了旧学案里没有的新字段时：</p>
        <ul>
          <li>系统会优先自动兼容旧格式，绝不白屏报错</li>
          <li>只需对你想升级体验的重点章节按需重新生成即可</li>
        </ul>
      </article>
    </div>
  </section>

  <section class="pg-sec m-reveal">
    <div class="pg-sec-hd"><h2>${IC("puzzle")} 全部插件一览</h2></div>
    <div class="pg-table-wrap">
      <table class="pg-table">
        <thead>
          <tr>
            <th>名称</th>
            <th>分类</th>
            <th>使用条件</th>
            <th>缺数据时的表现</th>
            <th>离线可用</th>
            <th>当前开关</th>
          </tr>
        </thead>
        <tbody id="pg-reg-tbody">
          ${PLUGINS_REGISTRY.map((p) => {
            const d = PLUGIN_DETAILS[p.id];
            return `<tr data-rpid="${p.id}">
              <td data-col="name"><b>${p.name}</b></td>
              <td data-col="layer"><span class="pg-tag">${p.layer}</span></td>
              <td data-col="cond" data-label="使用条件"><span class="pg-tag ${d.needsGen ? "is-gen" : "is-free"}">${d.needsGen ? "需学案生成" : "随时可用"}</span></td>
              <td data-col="fb" data-label="缺数据时"><span>${d.fallback}</span></td>
              <td data-col="off" data-label="离线可用" style="white-space:nowrap"><span>${d.offline}</span></td>
              <td data-col="st" data-label="当前开关" class="pg-cur-st" style="white-space:nowrap">—</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
  </section>
</div>`;

  const pageJs = `
(function(){
  var store=window.LearnStore;
  var REG=${JSON.stringify(PLUGINS_REGISTRY.map((p) => ({ ...p, ...PLUGIN_DETAILS[p.id] })))};
  var SCENARIOS={
    full:{anatomy:true,figure:true,scaffold:true,triage:true},
    lite:{anatomy:false,figure:false,scaffold:true,triage:false}
  };
  var curSc="full";

  function renderSim(){
    var st=store.getPlugins();
    var hasData=SCENARIOS[curSc];
    document.getElementById("pg-sim-grid").innerHTML=REG.map(function(p){
      var userOn=!!st[p.id];
      var dataReady=!p.needsGen || !!hasData[p.id];
      var cls="sim-pill", badgeCls="st-live", badgeTxt="本节生效", desc="";
      if(!userOn){
        cls+=" is-user-off";badgeCls="st-off";badgeTxt="全局关闭";
        desc="你在设置中关闭了它。";
      }else if(!dataReady){
        cls+=" is-auto-off";badgeCls="st-skip";badgeTxt="缺数据 · 本节自动关闭";
        desc="本节未生成对应内容，已自动隐藏，不影响其他节。";
      }else{
        cls+=" is-live";
        desc=p.needsGen ? "本节已有对应数据，正常显示。" : "不依赖生成数据，直接使用。";
      }
      return '<div class="'+cls+'">'+
        '<div class="sim-pill-hd"><b>'+p.name+'</b><span class="sim-st '+badgeCls+'">'+badgeTxt+'</span></div>'+
        '<small>'+desc+'</small>'+
      '</div>';
    }).join("");

    document.querySelectorAll("#pg-reg-tbody tr[data-rpid]").forEach(function(tr){
      var on=!!st[tr.getAttribute("data-rpid")];
      var cell=tr.querySelector(".pg-cur-st");
      if(cell) cell.innerHTML=on?'<span class="sim-st st-live">已开启</span>':'<span class="sim-st st-off">已关闭</span>';
    });
  }

  document.getElementById("pg-sim-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-sc]");
    if(!b) return;
    curSc=b.getAttribute("data-sc");
    document.querySelectorAll("#pg-sim-seg button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    renderSim();
  });

  renderSim();
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>插件分类与注意事项 · Learn</title>
<style>${baseCss}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${pageCss}</style>
</head>
<body class="xa has-topbar" data-rel="">
${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: "", ctx: "插件说明", active: "settings" })}
${body}
${siteSearchMount("")}
${docOverflowScript}
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${pageJs}</script>
</body>
</html>`;
}
