/* ============================================================
   Learn · 插件分类与注意事项（plugin-guide.html）
   - L1–L4 四类插件边界与缺数据自动关闭实景模拟
   - 非破坏式更新 vs 结构升级说明
   - 移动端自动转为堆叠卡片（0px 横向溢出）
   ============================================================ */

import { IC } from "../core/icons.mjs";
import { PLUGINS_REGISTRY, PLUGIN_DETAILS } from "../core/store.mjs";
import { siteTopbar, SITE_FAVICON } from "../core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../core/search.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../core/theme.mjs";
import { MOTION_CSS, MOTION_JS } from "../core/motion.mjs";

export function buildPluginGuidePage({ baseCss, docOverflowScript, sampleLessonHref, courseCapabilities }) {
  // 同一节号可能来自不同课程。链接和模拟共用经过核对的示例。
  const samples = [
    { name: "MATH 105 §7.1", href: "courses/math105/ch7/7.1/index.html", features: ["anatomy", "scaffold", "scratch", "redsheet", "ask"], note: "公式解剖、LIATE 与伴读追问" },
    { name: "MATH 206 §1.4", href: "courses/math206/w1/1.4/index.html", features: ["anatomy", "figure", "scaffold", "scratch", "redsheet"], note: "贝叶斯交互图、分步例题与草稿纸" },
    { name: "BIOL 110 §2.1", href: "courses/biol110/w2/2.1/index.html", features: ["figure", "redsheet"], note: "细胞膜交互图与红板盲背" },
    { name: "CS 201 §3.4", href: "courses/cs201/w3/3.4/index.html", features: ["scaffold", "scratch", "redsheet", "crossbridge"], note: "算法复杂度例题与跨课知识桥" },
  ];
  const capabilities = new Map(courseCapabilities.map(c => [c.courseId, c.plugins]));
  const examples = samples.flatMap(ex => {
    const courseId = ex.href.split("/")[1];
    const coverage = capabilities.get(courseId);
    return coverage ? [{ ...ex, courseId, coverage }] : [];
  });
  if (!examples.length && courseCapabilities.length) {
    const { code, courseId, plugins } = courseCapabilities[0];
    examples.push({ name: code, courseId, coverage: plugins, features: [], href: sampleLessonHref, note: "课程学案" });
  }
  const sample = examples.find((e) => e.href === sampleLessonHref) || examples[0];
  const conditions = { scaffold: "有例题", scratch: "有手写区", ask: "有追问记录", triage: "考卷有判型题", redsheet: "精读视图", crossbridge: "有跨课桥且已安装目标课程" };
  const fallback = {
    scaffold: "按题目内容分层，关闭时可展开普通解析。",
    scratch: "没有例题的学案不显示入口。关闭后保留本地笔迹。",
    ask: "没有追问记录时隐藏。关闭后仍可从正文打开静态追问页。",
    triage: "无题时隐藏。关闭后仍可查看诊断树与薄弱清单。",
    redsheet: "仅遮盖精读正文中可见的重点与核心公式。",
  };
  const shortNames = { triage: "限时判型", scratch: "手写草稿纸" };
  const plugins = PLUGINS_REGISTRY.map(({ id, name, layer }) => ({
    id, layer, name: shortNames[id] || name,
  }));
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
  flex-wrap:wrap;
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
  font:800 11px/1 var(--sans);padding:3px 7px;border-radius:999px;white-space:nowrap;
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
<main class="pg-wrap" id="main-content">
  <section class="pg-top m-reveal">
    <div>
      <div class="pg-top-l">
        <button type="button" class="lab-btn" data-href="settings.html#plugins">← 返回插件管理</button>
        <h1>插件分类与注意事项</h1>
      </div>
      <p class="pg-sub">各课默认沿用全局设置。单独调整一门课后，以本课设置为准。开启全局纯净会暂停所有可选插件，退出后恢复各课原有设置。</p>
    </div>
    <button type="button" class="lab-btn is-accent" data-href="${sample.href}">${IC("book")} 进入 ${sample.name} →</button>
  </section>

  <section class="pg-sec m-reveal">
    <div class="pg-sec-hd"><h2>${IC("layers")} 四类插件（L1–L4）</h2></div>
    <div class="layer-grid">
      <article class="layer-card">
        <div class="layer-hd"><span class="layer-badge">L1</span><span class="layer-flag">始终开启</span></div>
        <h3>基础阅读</h3>
        <p>正文、公式、主题配色与学习进度。哪怕关掉全部插件，也能清爽完整地学完每一节。</p>
        <div class="layer-ex">正文卡片、数学公式、昼夜主题、阅读进度</div>
      </article>

      <article class="layer-card is-l2">
        <div class="layer-hd"><span class="layer-badge">L2</span><span class="layer-flag">随时开关</span></div>
        <h3>阅读小工具</h3>
        <p>红板盲背可遮住正文重点。草稿纸可在学案例题、复盘题卡和考试分级盲测中使用。混合复盘时，手写入口跟随当前题目所属课程。关闭后保留笔迹。</p>
        <div class="layer-ex">草稿纸、红板盲背</div>
      </article>

      <article class="layer-card is-l3">
        <div class="layer-hd"><span class="layer-badge">L3</span><span class="layer-flag">需要对应内容</span></div>
        <h3>内容互动卡</h3>
        <p>公式解剖、交互图和分步例题只在有相应内容的学案中显示。考试页的限时判型按考卷设定，每题 5、8 或 10 秒。</p>
        <p>跨课知识桥默认开启。你可以从二项分布跳到孟德尔遗传概率。关闭本课的知识桥会隐藏本课星图和学案页尾的入口，另一门课的设置保持不变。</p>
        <div class="layer-ex"><a href="courses/math206/exam-final.html">MATH 206 期末第 2 步体验 8 秒判型 →</a></div>
      </article>

      <article class="layer-card">
        <div class="layer-hd"><span class="layer-badge">L4</span><span class="layer-flag">个人记录</span></div>
        <h3>AI 伴读</h3>
        <p>有追问记录的学案可离线查看省流卡和原对话。钉选保存在当前浏览器，暂不支持账号同步或在线续问。</p>
        <div class="layer-ex">省流卡、对话回看、钉选旁注</div>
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
          <b>${IC("checkCircle")} 缺数据时隐藏入口</b>
          <p>这一节没有对应内容时，插件会自动隐藏，正文仍可正常阅读。</p>
        </div>
        <div class="caveat-item">
          <b>${IC("sliders")} 不影响其他章节</b>
          <p>缺少内容不会改动开关。翻到有对应内容的学案，已开启的插件会自动显示。</p>
        </div>
      </div>

      <div class="sim-stage">
        <div class="sim-top">
          <div style="font:800 13px var(--sans);color:var(--ink)">用当前开关查看示例学案</div>
          <div class="mode-seg" id="pg-sim-seg" data-slide-group>
            ${examples.map((ex, i) => `<button type="button" class="${sample === ex ? "is-on" : ""}" data-sc="${i}">${ex.name}</button>`).join("")}
          </div>
        </div>
        <a id="pg-sample" href="${sample.href}">${sample.note} →</a>
        <div class="sim-grid" id="pg-sim-grid"></div>
      </div>
    </div>
  </section>

  <section class="pg-sec m-reveal">
    <div class="pg-sec-hd"><h2>${IC("sliders")} 以后插件升级，老学案要重做吗？</h2></div>
    <div class="upg-grid">
      <article class="upg-card">
        <h3>${IC("zap")} 外观与功能更新（无需重新生成）</h3>
        <p>更新站点后，已有学案也能用上这些改进。</p>
        <ul>
          <li>优化动画手感、排版细节或暗夜配色</li>
          <li>给草稿纸加粗细、给公式卡修复交互问题</li>
        </ul>
      </article>
      <article class="upg-card is-break">
        <h3>${IC("alert")} 内容结构升级（按需更新）</h3>
        <p>当插件新增了旧学案里没有的新字段时：</p>
        <ul>
          <li>旧学案可继续阅读，新增互动可能需要补充数据</li>
          <li>只需对你想升级体验的重点章节按需重新生成即可</li>
        </ul>
      </article>
    </div>
  </section>

  <section class="pg-sec m-reveal">
    <div class="pg-sec-hd"><h2>${IC("puzzle")} 全部插件一览（${plugins.length} 项）</h2>
      <p class="pg-sub" id="pg-scope" aria-live="polite"></p>
    </div>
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
          ${plugins.map((p) => {
            const d = PLUGIN_DETAILS[p.id];
            return `<tr data-rpid="${p.id}">
              <td data-col="name"><b>${p.name}</b></td>
              <td data-col="layer"><span class="pg-tag">${p.layer}</span></td>
              <td data-col="cond" data-label="使用条件"><span class="pg-tag ${d.needsGen ? "is-gen" : "is-free"}">${conditions[p.id] || "需学案生成"}</span></td>
              <td data-col="fb" data-label="缺数据时"><span>${fallback[p.id] || d.fallback}</span></td>
              <td data-col="off" data-label="离线可用" style="white-space:nowrap"><span>${p.id === "ask" ? "记录离线可读" : d.offline}</span></td>
              <td data-col="st" data-label="当前开关" class="pg-cur-st" style="white-space:nowrap">待载入</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
  </section>
</main>`;

  const pageJs = `
(function(){
  var store=window.LearnStore;
  var REG=${JSON.stringify(plugins)};
  var SCENARIOS=${JSON.stringify(examples).replace(/</g, "\\u003c")};
  var curSc=${examples.indexOf(sample)};

  function selectedCourse(){return SCENARIOS[curSc].courseId;}
  function renderSim(){
    var example=SCENARIOS[curSc];
    var st=store.getPlugins(example.courseId);
    var overrides=store.getCoursePluginOverrides(example.courseId);
    var pure=store.getGlobalPurity();
    function source(id){
      return pure?"全局纯净":Object.hasOwn(overrides,id)?"本课设置":"沿用全局";
    }
    var count=REG.filter(function(p){return example.coverage[p.id].supported;}).length;
    document.getElementById("pg-scope").textContent=example.name.split(" §")[0]+" 配备 "+count+"/"+REG.length+"。"+(pure?"全局纯净已暂停可选插件。":"下表显示本课开关及来源，具体入口见上方示例。");
    var link=document.getElementById("pg-sample");
    link.href=example.href;
    link.textContent=example.name+" "+example.note+" →";
    document.getElementById("pg-sim-grid").innerHTML=REG.map(function(p){
      var userOn=!!st[p.id];
      var supported=example.coverage[p.id].supported;
      var dataReady=supported && example.features.includes(p.id);
      var cls="sim-pill", badgeCls="st-live", badgeTxt="本节生效", desc="";
      if(!supported){
        cls+=" is-auto-off";badgeCls="st-skip";badgeTxt="本课无入口";
        desc="当前课程暂未提供对应内容。";
      }else if(!userOn){
        cls+=" is-user-off";badgeCls="st-off";badgeTxt=pure?"已暂停":"已关闭";
        desc=pure?"退出纯净后恢复原设置。":"可在插件管理中开启。";
      }else if(!dataReady){
        cls+=" is-auto-off";badgeCls="st-skip";badgeTxt="本节无入口";
        desc=p.id==="triage" ? "请到有判型题的考试页练习。" : "本节没有对应内容，其他学案的开关不受影响。";
      }else{
        cls+=" is-live";
        desc="本节已有对应内容，可以使用。";
      }
      return '<div class="'+cls+'">'+
        '<div class="sim-pill-hd"><b>'+p.name+'</b><span class="sim-st '+badgeCls+'">'+badgeTxt+'</span></div>'+
        '<small>'+source(p.id)+' '+desc+'</small>'+
      '</div>';
    }).join("");

    document.querySelectorAll("#pg-reg-tbody tr[data-rpid]").forEach(function(tr){
      var id=tr.getAttribute("data-rpid"), on=!!st[id];
      var cell=tr.querySelector(".pg-cur-st");
      if(!example.coverage[id].supported){
        cell.textContent="本课未配备";
        return;
      }
      if(cell) cell.innerHTML='<span class="sim-st '+(on?'st-live':'st-off')+'">'+(pure?'已暂停':on?'已开启':'已关闭')+'</span> '+source(id);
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

  store.watchPlugins(selectedCourse,renderSim);
  renderSim();
})();
`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>插件分类与注意事项 Learn</title>
${SITE_FAVICON}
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
