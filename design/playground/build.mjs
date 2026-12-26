/**
 * Learn · 直连主站活组件沙盒构建器（Zero-Duplication Playground）
 *
 * 直接复用主站真实的 styleguide/* 与 src/core/*（绝不复制第二套样式与运行时）：
 *   node design/playground/build.mjs
 *
 * 输出：
 *   design/playground/index.html
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { IC } from "../../src/core/icons.mjs";
import { siteTopbar } from "../../src/core/chrome.mjs";
import { GLOBAL_SEARCH_CSS, siteSearchMount } from "../../src/core/search.mjs";
import { MOTION_CSS, MOTION_JS } from "../../src/core/motion.mjs";
import { EARLY_HYDRATE_SCRIPT, THEME_RUNTIME_JS } from "../../src/core/theme.mjs";
import { createMathRenderer } from "../../src/core/render-math.mjs";
import { EYE_PALETTES } from "../../src/core/store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const SG = path.join(ROOT, "styleguide");
const REL = "../../";

const BASE_CSS = ["tokens.css", "base.css", "components.css", "controls.css"]
  .map((f) => fs.readFileSync(path.join(SG, f), "utf8"))
  .join("\n");

const KATEX_INLINE = path.join(SG, "katex-inline.css");
const KATEX_CSS = fs.existsSync(KATEX_INLINE)
  ? fs.readFileSync(KATEX_INLINE, "utf8")
  : fs.readFileSync(path.join(SG, "katex.css"), "utf8");

const { K, rich } = createMathRenderer();

const PLAYGROUND_CSS = `
.pg-wrap{max-width:1160px;margin:0 auto;padding:24px 24px 88px}
.pg-hd{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:20px}
.pg-hd h1{margin:0 0 6px;font:800 clamp(24px,3.6vw,34px)/1.2 var(--round);color:var(--ink)}
.pg-hd p{margin:0;font-size:14.5px;color:var(--ink2);line-height:1.75;max-width:52em}
.pg-shell-seg{
  display:inline-flex;padding:4px;gap:4px;flex-wrap:wrap;
  border:2px solid var(--line);border-radius:14px;background:var(--lab-surface-2);
  box-shadow:3px 3px 0 var(--line);--thumb-bg:var(--accent);--thumb-r:10px;
}
.xa-night .pg-shell-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.pg-shell-seg button{
  border:0;border-radius:10px;background:transparent;color:var(--ink2);
  font:800 13px var(--sans);padding:8px 14px;cursor:pointer;transition:color var(--dur-fast);
}
.pg-shell-seg button.is-on{color:var(--on-accent)}

.pg-pane{display:none}
.pg-pane.is-on{display:block;animation:lab-pop-in 260ms var(--ease-spring) both}
.pg-slot{
  border:2px dashed var(--line);border-radius:var(--r-lg);
  background:var(--lab-surface-2);padding:28px 24px;text-align:center;color:var(--ink2);
}
.pg-slot h3{margin:0 0 6px;font:800 17px var(--round);color:var(--ink)}
.pg-slot p{margin:0;font-size:14px;line-height:1.75}

/* 三类可复用页面外壳示意 */
.pg-lesson-shell{max-width:var(--read-max,780px);margin:0 auto;display:flex;flex-direction:column;gap:18px}
.pg-course-shell{display:grid;grid-template-columns:minmax(0,1fr) 280px;gap:22px;align-items:start}
.pg-settings-shell{display:grid;grid-template-columns:220px minmax(0,1fr);gap:22px;align-items:start}
.pg-box{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:20px 22px;
}
.pg-box h2{margin:0 0 8px;font:800 18px var(--round);color:var(--ink)}
.pg-box p{margin:0;font-size:14px;line-height:1.8;color:var(--ink2)}
@media (max-width:860px){
  .pg-course-shell,.pg-settings-shell{grid-template-columns:minmax(0,1fr)}
}
`;

const PLAYGROUND_JS = `
(function(){
  var seg=document.getElementById("pg-shell-seg");
  if(!seg) return;
  seg.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-shell]");
    if(!b) return;
    var target=b.getAttribute("data-shell");
    seg.querySelectorAll("button").forEach(function(x){
      var on=x===b;
      x.classList.toggle("is-on",on);
      x.setAttribute("aria-selected",on?"true":"false");
    });
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    document.querySelectorAll(".pg-pane").forEach(function(p){
      p.classList.toggle("is-on",p.id==="pg-"+target);
    });
  });
})();
`;

const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>组件活沙盒 · Learn</title>
<style>${KATEX_CSS}</style>
<style>${BASE_CSS}</style>
<style>${MOTION_CSS}</style>
<style>${GLOBAL_SEARCH_CSS}</style>
<style>${PLAYGROUND_CSS}</style>
</head><body class="xa has-topbar" data-rel="${REL}">${EARLY_HYDRATE_SCRIPT}
${siteTopbar({ rel: REL, ctx: "组件活沙盒" })}
<div class="pg-wrap">
  <header class="pg-hd">
    <div>
      <h1>直连主站组件活沙盒</h1>
      <p>直接引入主站真实的 <code>styleguide/</code> 与 <code>src/core/</code>，天然同步 ${EYE_PALETTES.length} 套昼夜主题、阅读字号栏宽与 3 档动效。开发新组件时，直接在下方对应页面外壳中挂载试验即可。</p>
    </div>
    <div class="pg-shell-seg" id="pg-shell-seg" data-slide-group role="tablist" aria-label="切换页面外壳">
      <button type="button" class="is-on" data-shell="lesson" role="tab" aria-selected="true">${IC("book")} 学案正文壳</button>
      <button type="button" data-shell="course" role="tab" aria-selected="false">${IC("layers")} 课程空间壳</button>
      <button type="button" data-shell="settings" role="tab" aria-selected="false">${IC("sliders")} 设置面板壳</button>
    </div>
  </header>

  <!-- 1. 学案正文外壳 -->
  <section class="pg-pane is-on" id="pg-lesson">
    <div class="pg-lesson-shell">
      <article class="card">
        <div class="lbl">真实正文卡片对照 · 自动响应字号与行距</div>
        <h2>示例公式与排版基准</h2>
        <div class="fx xa-eq" data-no="(1)">${K("\\int u\\,dv = uv - \\int v\\,du", true)}</div>
        <p class="sub">${rich("在这里试验新学案插件（L2 挂件 / L3 互动卡），直接继承主站 <code>--read-fs</code>、<code>--read-max</code> 与全部护眼主题。")}</p>
      </article>
      <div class="pg-slot">
        <h3>新学案组件挂载槽</h3>
        <p>编辑 <code>design/playground/build.mjs</code>，把实验组件 HTML/CSS/JS 插入此处即可实时预览与多端测试。</p>
      </div>
    </div>
  </section>

  <!-- 2. 课程空间外壳 -->
  <section class="pg-pane" id="pg-course">
    <div class="pg-course-shell">
      <div class="pg-slot" style="min-height:240px;display:flex;flex-direction:column;justify-content:center">
        <h3>课程主区挂载槽（图谱 / 列表 / 仪表）</h3>
        <p>与主站课程主页同宽（左侧主区 + 右侧 280px 栏），适合开发新的课程可视化视图。</p>
      </div>
      <aside class="pg-box">
        <h2>侧栏插件坞槽</h2>
        <p>测试侧边栏卡片、进度环与开关列表在 <code>overflow-y: auto</code> 下的阴影留白与吸顶表现。</p>
      </aside>
    </div>
  </section>

  <!-- 3. 设置与表单外壳 -->
  <section class="pg-pane" id="pg-settings">
    <div class="pg-settings-shell">
      <aside class="pg-box">
        <h2>分组导航槽</h2>
        <p>中性墨纸导航基准，不借用内容强调色。</p>
      </aside>
      <div class="pg-slot" style="min-height:220px;display:flex;flex-direction:column;justify-content:center">
        <h3>设置项 / 表单控件挂载槽</h3>
        <p>自动继承 <code>controls.css</code> 里的 5 类纸感原生控件与 <code>LearnStore</code>。</p>
      </div>
    </div>
  </section>
</div>
${siteSearchMount(REL)}
<script>document.addEventListener("DOMContentLoaded",function(){var d=document.documentElement.scrollWidth-window.innerWidth;if(d>1)document.body.setAttribute("data-doc-overflow",d);});</script>
<script>${MOTION_JS}</script>
<script>${THEME_RUNTIME_JS}</script>
<script>${PLAYGROUND_JS}</script>
</body></html>`;

fs.writeFileSync(path.join(HERE, "index.html"), html);
console.log("✔ 活沙盒已生成：design/playground/index.html");
