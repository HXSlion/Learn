import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";
import { MOTION_CSS, MOTION_JS } from "./motion.mjs";
import { IC, IC_CSS, IC_RUNTIME_JS } from "./icons.mjs";
export { IC };

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, "../..");
const SG = path.join(ROOT, "styleguide");

export const KATEX_CSS = fs.readFileSync(path.join(SG, "katex-inline.css"), "utf8");
export const BASE_CSS = ["tokens.css", "base.css", "components.css"]
  .map((f) => fs.readFileSync(path.join(SG, f), "utf8"))
  .join("\n");

export const K = (tex, display = false) =>
  katex.renderToString(String(tex), {
    displayMode: !!display,
    throwOnError: true,
    output: "html",
    strict: false,
  });

export const rich = (t = "") => {
  let out = String(t);
  out = out.replace(/\$([^$]+)\$/g, (_, tex) => K(tex.trim(), false));
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  return out;
};

export const LAB_CASES = [
  {
    id: "index",
    href: "index.html",
    nav: "总览",
    num: "00",
    title: "审阅报告与实验总览",
    short: "设计系统体检 + 6 套改进案例入口",
  },
  {
    id: "case-1",
    href: "case-1-scaffold-drill.html",
    nav: "01 分步例题",
    num: "01",
    title: "分步例题 · 草稿纸 · 自评印章",
    short: "防剧透三步翻看 + 手写方格草稿纸 + 错题自评筛选",
  },
  {
    id: "case-2",
    href: "case-2-formula-anatomy.html",
    nav: "02 公式解剖",
    num: "02",
    title: "交互式公式解剖 · LIATE 实验室 · 原地速查",
    short: "公式部件双向连线 + 选 u 实验台 + Popover 定理速查",
  },
  {
    id: "case-3",
    href: "case-3-flow-redsheet.html",
    nav: "03 盲背航图",
    num: "03",
    title: "滚动驱动阅读航图 · 红板盲背 · 专注模式",
    short: "纯 CSS 滚动进度丝带 + 磁吸游标航图 + 赤シート撕膜盲背",
  },
  {
    id: "case-4",
    href: "case-4-edge-margin.html",
    nav: "04 折页批注",
    num: "04",
    title: "显性折页纸耳 · 容器自适应页边批注",
    short: "折页弹簧展开 + @container 页边贴纸笔记实时保存",
  },
  {
    id: "case-5",
    href: "case-5-tokens-multiview.html",
    nav: "05 多视图",
    num: "05",
    title: "全局配色 · 精读 / 闪卡 / A4 打印",
    short: "6 套护眼配色切换 + 手势拖拽闪卡 + A4 打印",
  },
  {
    id: "case-6",
    href: "case-6-motion-studio.html",
    nav: "06 动效台",
    num: "06",
    title: "苹果级纸感弹簧动效调校台",
    short: "弹簧曲线赛跑 + 橡皮筋惯性卡片 + FLIP 魔术重排 + 水墨微粒",
  },
];

export const EYE_PALETTES = [
  { id: "paper", name: "暖米宣纸", mode: "day", bg: "#FFF7E8", card: "#FFFFFF", accent: "#15776F", ink: "#1D1B3A", desc: "Learn 默认温润宣纸，高对比度日常精读" },
  { id: "sage", name: "豆沙护眼绿", mode: "day", bg: "#ECF4EC", card: "#F7FBF6", accent: "#1B6B53", ink: "#162B22", desc: "低蓝光 Kindle 护眼豆绿，久看推导最松弛" },
  { id: "sepia", name: "羊皮暖褐", mode: "day", bg: "#F4EAD5", card: "#FBF6EA", accent: "#8A4F1E", ink: "#332517", desc: "Apple Books / Solarized 暖纸，强光防眩光" },
  { id: "rose", name: "暮紫夜读", mode: "night", bg: "#12101A", card: "#221E2E", accent: "#B69BD9", ink: "#D8D1C0", desc: "Rosé Pine 柔紫暗夜，主站经典夜读方案" },
  { id: "nord", name: "极地蓝灰", mode: "night", bg: "#1A202B", card: "#242B39", accent: "#7EC3D6", ink: "#DCE2EE", desc: "Nord / Catppuccin 冷静石板蓝，理工夜间最舒适" },
  { id: "dusk", name: "暖炭琥珀", mode: "night", bg: "#181512", card: "#241F1B", accent: "#E0A463", ink: "#E2D8C8", desc: "极低蓝光暖炭黑 + 琥珀墨色，深夜关灯专享" },
];

const LAB_CSS = `
${IC_CSS}
/* ══ 全站 5 类原生浏览器控件纸感统一（滚动条 / 滑动条 / 复选框 / 下拉框 / 选中高亮） ══ */
*{scrollbar-width:thin;scrollbar-color:var(--line-hair) transparent}
*::-webkit-scrollbar{width:7px;height:7px}
*::-webkit-scrollbar-track{background:transparent}
*::-webkit-scrollbar-thumb{
  background:var(--line-hair);border-radius:999px;
  border:2px solid transparent;background-clip:content-box;
}
*::-webkit-scrollbar-thumb:hover{
  background:var(--ink2);border:1.5px solid transparent;background-clip:content-box;
}
*::-webkit-scrollbar-button{display:none;width:0;height:0}
*::-webkit-scrollbar-corner{background:transparent}

::selection{background:var(--primary-bg);color:var(--ink)}
.xa-night ::selection{background:var(--accent-deep);color:var(--on-accent)}

input[type="range"]{
  -webkit-appearance:none;appearance:none;background:transparent;cursor:pointer;height:22px;
}
input[type="range"]::-webkit-slider-runnable-track{
  height:7px;border-radius:999px;background:var(--lab-surface-3);border:1.5px solid var(--line);
}
input[type="range"]::-webkit-slider-thumb{
  -webkit-appearance:none;appearance:none;width:18px;height:18px;border-radius:50%;
  background:var(--lab-surface);border:2px solid var(--line);
  box-shadow:1.5px 1.5px 0 var(--line);margin-top:-7px;
  transition:transform var(--dur-fast) var(--ease-out),background var(--dur-fast);
}
input[type="range"]:hover::-webkit-slider-thumb{background:var(--primary-bg);transform:scale(1.1)}
input[type="range"]:active::-webkit-slider-thumb{background:var(--accent);transform:scale(1.04)}
input[type="range"]::-moz-range-track{
  height:7px;border-radius:999px;background:var(--lab-surface-3);border:1.5px solid var(--line);
}
input[type="range"]::-moz-range-thumb{
  width:18px;height:18px;border-radius:50%;background:var(--lab-surface);
  border:2px solid var(--line);box-shadow:1.5px 1.5px 0 var(--line);
}

input[type="checkbox"]{
  -webkit-appearance:none;appearance:none;width:18px;height:18px;flex:0 0 auto;
  border:2px solid var(--line);border-radius:6px;background:var(--lab-surface);
  cursor:pointer;display:inline-grid;place-items:center;margin:0;vertical-align:middle;
  transition:background var(--dur-fast),border-color var(--dur-fast);
}
input[type="checkbox"]::after{
  content:"";width:9px;height:5px;border-left:2.2px solid var(--on-accent);
  border-bottom:2.2px solid var(--on-accent);transform:rotate(-45deg) scale(0);
  margin-top:-2px;transition:transform 160ms var(--ease-out);
}
input[type="checkbox"]:checked{background:var(--accent);border-color:var(--line)}
.xa-night input[type="checkbox"]:checked{background:var(--accent-deep)}
input[type="checkbox"]:checked::after{transform:rotate(-45deg) scale(1)}

select{
  border:1.5px solid var(--line);border-radius:9px;
  background-color:var(--lab-surface);color:var(--ink);
}
input[type="search"]::-webkit-search-cancel-button{
  -webkit-appearance:none;appearance:none;width:14px;height:14px;cursor:pointer;opacity:.55;
  background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%235D5A82' stroke-width='2.4' stroke-linecap='round'%3E%3Cpath d='M18 6 6 18M6 6l12 12'/%3E%3C/svg%3E") center/12px no-repeat;
}

/* 统一去掉旧样式里的 AI 味左侧粗竖条，改轻框纸片 */
.fxblock,.xa .xa-bar{
  border:1.5px solid var(--lab-border-soft)!important;
  border-radius:12px!important;background:var(--lab-surface-2)!important;padding:10px 14px!important;
}
.xa .xa-theorem{
  border:2px solid var(--line)!important;border-radius:var(--r-lg)!important;
  background:var(--lab-surface)!important;box-shadow:var(--shadow)!important;
}

/* ══ Component Lab Shell + 6 套 WCAG 护眼主题 + 阅读排版令牌 ══ */
:root{
  --lab-surface:#FFFFFF;
  --lab-surface-2:#FAF5E8;
  --lab-surface-3:#F3EBD8;
  --lab-border-soft:#DFD7C4;
  --lab-bar-h:58px;
  --lab-max:1220px;
  --read-fs:16px;
  --read-max:780px;
  --read-lh:1.85;
  interpolate-size:allow-keywords;
}
.xa-night{
  --lab-surface:#221E2E;
  --lab-surface-2:#282336;
  --lab-surface-3:#312B42;
  --lab-border-soft:#3A334E;
  --night-pill-bg:#4A3A70;
}

/* 豆沙护眼绿（白昼低蓝光） */
body.xa[data-palette="sage"]{
  --bg:#ECF4EC;--card:#F7FBF6;--ink:#162B22;--ink2:#426154;
  --line:#1E382D;--line-soft:#C8DACB;--line-hair:#B5CCB9;
  --accent:#1B6B53;--accent-deep:#114D3B;--accent-soft:#E4F4EC;--on-accent:#FFFFFF;
  --primary:#D96B27;--primary-bg:#F5EFE1;--primary-ink:#8E4414;--primary-ink-2:#2A2218;
  --xa-mark:#A9382C;--xa-paper-2:#E4EFE4;
  --xa-grid:rgba(27,107,83,.08);--xa-grid-major:rgba(27,107,83,.15);
  --lab-surface:#F7FBF6;--lab-surface-2:#E4EFE4;--lab-surface-3:#D7E7D7;--lab-border-soft:#BFD4C3;
}
/* 羊皮暖褐（白昼复古防眩光） */
body.xa[data-palette="sepia"]{
  --bg:#F4EAD5;--card:#FBF6EA;--ink:#332517;--ink2:#6B5640;
  --line:#3C2C1D;--line-soft:#D9C8AA;--line-hair:#C5B290;
  --accent:#8A4F1E;--accent-deep:#653712;--accent-soft:#F7ECDC;--on-accent:#FFFDF8;
  --primary:#C85A28;--primary-bg:#F5E5D0;--primary-ink:#8B3A14;--primary-ink-2:#332517;
  --xa-mark:#A32D2D;--xa-paper-2:#EDE0C7;
  --xa-grid:rgba(138,79,30,.08);--xa-grid-major:rgba(138,79,30,.15);
  --lab-surface:#FBF6EA;--lab-surface-2:#EDE0C7;--lab-surface-3:#E3D3B4;--lab-border-soft:#CEBA98;
}
/* 极地蓝灰（暗夜 Nord / Catppuccin） */
body.xa.xa-night[data-palette="nord"]{
  --bg:#1A202B;--card:#242B39;--ink:#DCE2EE;--ink2:#A0AEC4;
  --line:#0E131B;--line-soft:#394459;--line-hair:#45526B;
  --accent:#7EC3D6;--accent-deep:#254858;--accent-soft:#1F3440;--on-accent:#F4F7FC;
  --primary:#E08B63;--primary-bg:#2C2A35;--primary-ink:#F2B593;--primary-ink-2:#DCE2EE;
  --xa-mark:#E8A87C;--xa-paper-2:#2B3344;
  --xa-grid:rgba(126,195,214,.08);--xa-grid-major:rgba(126,195,214,.15);
  --lab-surface:#242B39;--lab-surface-2:#2B3344;--lab-surface-3:#343E52;--lab-border-soft:#3E4A61;
  --night-pill-bg:#2C5C72;
}
/* 暖炭琥珀（暗夜零蓝光） */
body.xa.xa-night[data-palette="dusk"]{
  --bg:#181512;--card:#241F1B;--ink:#E2D8C8;--ink2:#ADA08E;
  --line:#0D0B09;--line-soft:#3D352D;--line-hair:#4D433A;
  --accent:#E0A463;--accent-deep:#4A3219;--accent-soft:#322416;--on-accent:#FFF8EE;
  --primary:#E07A52;--primary-bg:#2F251F;--primary-ink:#F2B488;--primary-ink-2:#E2D8C8;
  --xa-mark:#E89973;--xa-paper-2:#2C2621;
  --xa-grid:rgba(224,164,99,.07);--xa-grid-major:rgba(224,164,99,.14);
  --lab-surface:#241F1B;--lab-surface-2:#2C2621;--lab-surface-3:#362F29;--lab-border-soft:#443B33;
  --night-pill-bg:#66421E;
}

/* 顶栏 6 护眼色盘浮层 */
.pal-wrap{position:relative}
.pal-pop{
  position:absolute;right:0;top:calc(100% + 8px);width:268px;z-index:130;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  box-shadow:5px 5px 0 var(--line);padding:12px;display:none;flex-direction:column;gap:8px;
}
.pal-pop.is-open{display:flex;animation:lab-pop-in 220ms var(--ease-spring) both}
.pal-pop-hd{font:800 11.5px var(--sans);color:var(--ink2);letter-spacing:.08em;display:flex;justify-content:space-between}
.pal-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.pal-item{
  display:flex;align-items:center;gap:7px;padding:7px 8px;
  border:1.5px solid var(--lab-border-soft);border-radius:10px;
  background:var(--lab-surface-2);color:var(--ink);font:800 12px var(--sans);
  cursor:pointer;text-align:left;transition:border-color .14s,transform .14s;
}
.pal-item:hover{border-color:var(--line);transform:translateY(-1px)}
.pal-item.is-on{border:2px solid var(--accent);background:var(--bg);box-shadow:2px 2px 0 var(--line)}
.pal-dot{
  width:18px;height:18px;border-radius:50%;flex:0 0 auto;border:1.5px solid var(--line);
  background:linear-gradient(135deg,var(--p-bg) 52%,var(--p-ac) 52%);
}

body.lab-body{
  margin:0;
  padding-top:var(--lab-bar-h);
  min-height:100vh;
}

/* 顶部单行导航栏 */
.lab-bar{
  position:fixed;inset:0 0 auto 0;height:var(--lab-bar-h);z-index:80;
  background:var(--bg);
  border-bottom:2px solid var(--line);
  display:flex;align-items:center;
}
.lab-bar-in{
  width:100%;max-width:var(--lab-max);margin:0 auto;padding:0 24px;
  display:flex;align-items:center;gap:12px;min-width:0;
}
.lab-brand{
  display:inline-flex;align-items:center;gap:8px;flex:0 0 auto;
  font:800 18px/1 var(--round);color:var(--ink);text-decoration:none;
  letter-spacing:-.02em;padding:6px 0;
}
.lab-brand .dot{width:12px;height:12px;transition:transform var(--dur-spring) var(--ease-bounce)}
.lab-brand:hover .dot{transform:scale(1.22)}
.lab-nav{
  display:flex;align-items:center;gap:3px;overflow-x:auto;
  scrollbar-width:none;min-width:0;flex:1;padding:5px 8px 6px 2px;
  scroll-padding-inline:14px;
}
.lab-nav::-webkit-scrollbar{display:none}
.lab-nav a{
  flex:0 0 auto;text-decoration:none;color:var(--ink2);
  font:700 12.5px/1.2 var(--sans);padding:6px 8px;border-radius:10px;
  border:2px solid transparent;white-space:nowrap;
  transition:background .14s,border-color .14s,color .14s,transform var(--dur-fast) var(--ease-out);
}
.lab-nav a:hover{
  background:var(--lab-surface-2);color:var(--ink);
}
.lab-nav a.is-cur{
  background:var(--lab-surface);border-color:var(--line);color:var(--ink);
  box-shadow:2px 2px 0 var(--line);font-weight:800;
}
.lab-actions{display:flex;align-items:center;gap:7px;flex:0 0 auto}
.lab-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  padding:7px 12px;border:2px solid var(--line);border-radius:10px;
  background:var(--lab-surface);color:var(--ink);
  font:800 12.5px/1 var(--sans);cursor:pointer;box-shadow:2px 2px 0 var(--line);
  text-decoration:none;white-space:nowrap;
}
.lab-btn:hover{background:var(--primary-bg);transform:translateY(-1px)}
.lab-btn.is-accent{background:var(--accent);color:var(--on-accent)}
.xa-night .lab-btn.is-accent{background:var(--accent-deep);color:var(--on-accent)}
.lab-btn.is-ghost{box-shadow:none;background:transparent}
.lab-btn.is-ghost:hover{background:var(--lab-surface-2)}
.lab-btn.is-cur-set{
  background:var(--lab-surface);border-color:var(--line);color:var(--ink);
  box-shadow:2px 2px 0 var(--line);
}
.lab-btn.is-cur-set:hover{background:var(--lab-surface-2)}

/* 主容器 */
.lab-wrap{
  max-width:var(--lab-max);margin:0 auto;padding:34px 24px 88px;
}
.lab-head{
  margin-bottom:28px;padding-bottom:22px;border-bottom:2px dashed var(--line-hair);
}
.lab-head h1{
  font:800 clamp(28px,3.6vw,42px)/1.2 var(--round);
  letter-spacing:-.03em;margin:0 0 10px;color:var(--ink);
}
.lab-head .lab-sub{
  font-size:16px;line-height:1.85;color:var(--ink2);max-width:54em;margin:0;
}
.lab-meta-row{
  display:flex;flex-wrap:wrap;gap:14px 22px;margin-top:14px;
  font:700 13.5px/1.5 var(--sans);color:var(--ink2);
}
.lab-meta-row b{color:var(--ink)}
.lab-meta-row .accent{color:var(--accent)}

/* 底部案例翻页 */
.lab-pager{
  display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-top:44px;padding-top:22px;border-top:2px dashed var(--line-hair);
}
.lab-pager a{
  display:inline-flex;align-items:center;gap:8px;padding:11px 18px;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:14px;
  box-shadow:var(--shadow);text-decoration:none;color:var(--ink);
  font:800 14px/1.3 var(--sans);
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast),background var(--dur-fast);
}
.lab-pager a:hover{background:var(--primary-bg);transform:translate(-2px,-2px);box-shadow:6px 6px 0 var(--line)}
.lab-pager a:active{transform:translate(2px,2px);box-shadow:2px 2px 0 var(--line)}

/* Toast */
.lab-toast{
  position:fixed;left:50%;bottom:26px;transform:translate(-50%,18px) scale(.94);
  background:var(--accent);color:var(--on-accent);
  border:2px solid var(--line);border-radius:999px;
  padding:9px 20px;font:800 13.5px/1.2 var(--sans);
  box-shadow:var(--shadow);z-index:120;opacity:0;pointer-events:none;
}
.xa-night .lab-toast{background:var(--accent-deep);color:#EDE6D6}
.lab-toast.on{opacity:1;transform:translate(-50%,0) scale(1)}

@media (max-width:680px){
  .lab-brand span:last-child{display:none}
}
@media (max-width:860px){
  .lab-bar-in{padding:0 12px;gap:6px}
  .lab-wrap{padding:24px 16px 72px}
  .lab-btn{padding:6px 9px;font-size:12px}
  .lab-set-lbl{display:none}
}
`;

const THEME_SCRIPT = `
(function(){
  ${IC_RUNTIME_JS}
  var KEY="learn-theme";
  var PKEY="learn-palette";
  var DAY_KEY="learn-last-day";
  var NIGHT_KEY="learn-last-night";
  var READ_KEY="learn-reading";
  var PALS=${JSON.stringify(EYE_PALETTES)};

  function findPal(id){return PALS.find(function(p){return p.id===id;})||PALS[0];}
  function getDayPal(){
    try{var s=localStorage.getItem(DAY_KEY);if(s && findPal(s).mode==="day") return s;}catch(e){}
    return "paper";
  }
  function getNightPal(){
    try{var s=localStorage.getItem(NIGHT_KEY);if(s && findPal(s).mode==="night") return s;}catch(e){}
    return "rose";
  }
  function getMode(){
    return document.body.classList.contains("xa-night")?"night":"day";
  }
  function currentPalette(){
    var cur=document.body.getAttribute("data-palette");
    if(cur) return findPal(cur);
    return getMode()==="night"?findPal(getNightPal()):findPal(getDayPal());
  }
  function getReading(){
    var def={fs:"16px",w:"780px",lh:"1.85"};
    try{
      var o=JSON.parse(localStorage.getItem(READ_KEY)||"null");
      if(o && typeof o==="object"){
        if(o.fs) def.fs=o.fs;
        if(o.w) def.w=o.w;
        if(o.lh) def.lh=o.lh;
      }
    }catch(e){}
    return def;
  }
  function applyReading(r){
    var root=document.documentElement;
    root.style.setProperty("--read-fs",r.fs);
    root.style.setProperty("--read-max",r.w);
    root.style.setProperty("--read-lh",r.lh);
  }
  function paint(){
    var pal=currentPalette();
    var on=pal.mode==="night";
    var dayPal=findPal(getDayPal());
    var nightPal=findPal(getNightPal());
    document.querySelectorAll("[data-lab-theme]").forEach(function(b){
      b.setAttribute("aria-pressed",on?"true":"false");
      b.innerHTML=(on?window.__labIcon("sun")+"<span>白昼</span>":window.__labIcon("moon")+"<span>夜读</span>");
      b.setAttribute("aria-label",on?"切换到白昼默认主题："+dayPal.name:"切换到夜读默认主题："+nightPal.name);
    });
    document.querySelectorAll("[data-set-palette]").forEach(function(b){
      var match=b.getAttribute("data-set-palette")===pal.id;
      b.classList.toggle("is-on",match);
      b.setAttribute("aria-pressed",match?"true":"false");
    });
    document.querySelectorAll("[data-bind-day]").forEach(function(b){
      var match=b.getAttribute("data-bind-day")===dayPal.id;
      b.classList.toggle("is-bound",match);
      b.setAttribute("aria-pressed",match?"true":"false");
    });
    document.querySelectorAll("[data-bind-night]").forEach(function(b){
      var match=b.getAttribute("data-bind-night")===nightPal.id;
      b.classList.toggle("is-bound",match);
      b.setAttribute("aria-pressed",match?"true":"false");
    });
  }
  window.__labToast=function(msg){
    var t=document.querySelector(".lab-toast");
    if(!t){t=document.createElement("div");t.className="lab-toast";document.body.appendChild(t);}
    t.textContent=msg;
    t.classList.add("on");
    clearTimeout(t._h);
    t._h=setTimeout(function(){t.classList.remove("on");},1800);
  };
  var activeVt=null;
  var vtAttr="";
  function clearActiveVt(){
    if(!activeVt) return false;
    var vt=activeVt;
    activeVt=null;
    try{if(vt.skipTransition) vt.skipTransition();}catch(e){}
    if(vtAttr){document.documentElement.removeAttribute(vtAttr);vtAttr="";}
    document.documentElement.classList.remove("is-theme-snap");
    return true;
  }
  /* 昼夜 850ms/680ms 过渡期间如用户立即点击/滚轮，瞬时收尾过渡并放行交互，绝不卡死页面 */
  window.addEventListener("pointerdown",function(e){
    if(!activeVt) return;
    var wasRoot=(e.target===document.documentElement || e.target===document.body);
    clearActiveVt();
    if(wasRoot && typeof e.clientX==="number"){
      var under=document.elementFromPoint(e.clientX,e.clientY);
      var hit=under && under.closest && under.closest("button,a,input,select,textarea,label,summary,[role='button'],[role='tab'],[role='switch']");
      if(hit){
        setTimeout(function(){
          if(hit.tagName==="INPUT" || hit.tagName==="TEXTAREA" || hit.tagName==="SELECT"){
            try{hit.focus();}catch(err){}
          }
          if(typeof hit.click==="function") hit.click();
        },0);
      }
    }
  },true);
  window.addEventListener("wheel",function(){if(activeVt) clearActiveVt();},{passive:true,capture:true});
  window.addEventListener("keydown",function(){if(activeVt) clearActiveVt();},true);

  window.__labSetPalette=function(palId, triggerBtn, ev, opts){
    var pal=findPal(palId);
    var isNight=pal.mode==="night";
    var motion=window.__labMotionMode?window.__labMotionMode():"snappy";
    var mPrefs=window.__labMotionPrefs?window.__labMotionPrefs():{radial:true};
    var canVt=!!document.startViewTransition && motion!=="off" && !(opts&&opts.instant);
    var useRadial=canVt && mPrefs.radial;
    var useFade=canVt && !mPrefs.radial;
    var root=document.documentElement;
    if(clearActiveVt()){
      useRadial=false;
      useFade=false;
    }
    var apply=function(){
      root.classList.add("is-theme-snap");
      document.body.setAttribute("data-palette",pal.id);
      document.body.classList.toggle("xa-night",isNight);
      try{
        localStorage.setItem(PKEY,pal.id);
        localStorage.setItem(KEY,isNight?"night":"day");
        if(!(opts && opts.keepBinding)){
          localStorage.setItem(isNight?NIGHT_KEY:DAY_KEY,pal.id);
        }
      }catch(e){}
      paint();
      document.dispatchEvent(new CustomEvent("lab:theme",{detail:{night:isNight,palette:pal.id,dayDefault:getDayPal(),nightDefault:getNightPal()}}));
      void root.offsetWidth;
    };
    function finishSnap(){
      requestAnimationFrame(function(){root.classList.remove("is-theme-snap");});
    }
    function wireVt(vt, attr){
      activeVt=vt;
      vtAttr=attr;
      if(vt && vt.ready && vt.ready.catch) vt.ready.catch(function(){});
      if(vt && vt.finished){
        vt.finished.catch(function(){}).finally(function(){
          if(activeVt===vt){activeVt=null;vtAttr="";}
          root.removeAttribute(attr);
          finishSnap();
        });
      }else{
        activeVt=null;vtAttr="";
        root.removeAttribute(attr);
        finishSnap();
      }
    }
    if(useRadial){
      var rect=triggerBtn?triggerBtn.getBoundingClientRect():null;
      var x=ev&&ev.clientX?ev.clientX:(rect?rect.left+rect.width/2:window.innerWidth-60);
      var y=ev&&ev.clientY?ev.clientY:(rect?rect.top+rect.height/2:28);
      var maxR=Math.hypot(Math.max(x,window.innerWidth-x),Math.max(y,window.innerHeight-y));
      root.style.setProperty("--vt-x",Math.round(x)+"px");
      root.style.setProperty("--vt-y",Math.round(y)+"px");
      root.style.setProperty("--vt-r",Math.ceil(maxR)+"px");
      root.removeAttribute("data-vt-fade");
      root.setAttribute("data-vt-radial","on");
      try{
        wireVt(document.startViewTransition(apply),"data-vt-radial");
      }catch(e){activeVt=null;root.removeAttribute("data-vt-radial");apply();finishSnap();}
    }else if(useFade){
      root.removeAttribute("data-vt-radial");
      root.setAttribute("data-vt-fade","on");
      try{
        wireVt(document.startViewTransition(apply),"data-vt-fade");
      }catch(e){activeVt=null;root.removeAttribute("data-vt-fade");apply();finishSnap();}
    }else{
      apply();
      finishSnap();
    }
  };

  function toggleDayNight(triggerBtn, ev){
    var isNight=getMode()==="night";
    var nextId=isNight?getDayPal():getNightPal();
    window.__labSetPalette(nextId,triggerBtn,ev,{keepBinding:true});
  }

  window.__labThemeApi={
    palettes:PALS,
    find:findPal,
    getMode:getMode,
    currentPalette:currentPalette,
    getDayDefault:getDayPal,
    getNightDefault:getNightPal,
    setDayDefault:function(id,btn,ev){
      if(findPal(id).mode!=="day") return;
      try{localStorage.setItem(DAY_KEY,id);}catch(e){}
      if(getMode()==="day") window.__labSetPalette(id,btn,ev);
      else{paint();document.dispatchEvent(new CustomEvent("lab:theme",{detail:{night:true,palette:currentPalette().id,dayDefault:id,nightDefault:getNightPal()}}));}
    },
    setNightDefault:function(id,btn,ev){
      if(findPal(id).mode!=="night") return;
      try{localStorage.setItem(NIGHT_KEY,id);}catch(e){}
      if(getMode()==="night") window.__labSetPalette(id,btn,ev);
      else{paint();document.dispatchEvent(new CustomEvent("lab:theme",{detail:{night:false,palette:currentPalette().id,dayDefault:getDayPal(),nightDefault:id}}));}
    },
    setMode:function(mode,btn,ev){
      var target=mode==="night"?getNightPal():getDayPal();
      window.__labSetPalette(target,btn,ev,{keepBinding:true});
    },
    toggleDayNight:toggleDayNight,
    getReading:getReading,
    setReading:function(patch){
      var cur=getReading();
      var next={fs:patch.fs||cur.fs,w:patch.w||cur.w,lh:patch.lh||cur.lh};
      try{localStorage.setItem(READ_KEY,JSON.stringify(next));}catch(e){}
      applyReading(next);
      document.dispatchEvent(new CustomEvent("lab:reading",{detail:next}));
      return next;
    }
  };

  applyReading(getReading());

  document.addEventListener("click",function(e){
    var setLink=e.target.closest&&e.target.closest("[data-open-settings]");
    if(setLink && location.pathname.indexOf("case-12-settings")<0){
      try{sessionStorage.setItem("learn-settings-return",location.href);}catch(err){}
    }
    var sp=e.target.closest&&e.target.closest("[data-set-palette]");
    if(sp){
      window.__labSetPalette(sp.getAttribute("data-set-palette"),sp,e);
      return;
    }
    var b=e.target.closest&&e.target.closest("[data-lab-theme]");
    if(b) toggleDayNight(b, e);
  });
  paint();
  var navEl=document.querySelector(".lab-nav");
  var curNav=navEl&&navEl.querySelector("a.is-cur");
  if(navEl){
    requestAnimationFrame(function(){
      if(curNav && curNav.scrollIntoView){try{curNav.scrollIntoView({inline:"center",block:"nearest"});}catch(e){}}
      if(window.__labSyncScrollFades) requestAnimationFrame(function(){window.__labSyncScrollFades();});
    });
  }
})();
`;

export const V2_CASES = [
  {
    id: "v2-index",
    href: "v2-index.html",
    nav: "总览",
    num: "V2",
    title: "主站 V2 页面总览",
    short: "极简多课程首页 · 考前冲刺中心 · 活几何图 · AI 伴读与统一设置",
  },
  {
    id: "case-7",
    href: "case-7-home-concepts.html",
    nav: "07 多课首页",
    num: "07",
    title: "多课程首页 · 学科展台 ↔ 文件夹墙",
    short: "数学艺术展台与文件夹档案墙双态切换",
  },
  {
    id: "course-page",
    href: "course-page.html?course=math105",
    nav: "07B 课程页",
    num: "07B",
    title: "专属课程主页 · 漫游图谱 ↔ 极简清单",
    short: "点选课程后进入的独立主页：动态封面、单焦点续读与图谱目录",
  },
  {
    id: "case-8",
    href: "case-8-exam-arena.html",
    nav: "08 考前冲刺",
    num: "08",
    title: "考前冲刺与刷题训练中心",
    short: "整章速览与易混拆雷 → 决策树与 5 秒判型 → 薄弱闭环",
  },
  {
    id: "case-9",
    href: "case-9-living-figures.html",
    nav: "09 活几何图",
    num: "09",
    title: "活的方格纸数学插图",
    short: "方向场与欧拉法 / 正交轨道 90° 透视 / 黎曼和动态逼近",
  },
  {
    id: "case-10",
    href: "case-10-ai-companion.html",
    nav: "10 AI伴读",
    num: "10",
    title: "AI 伴读：省流卡 + 标注原对话",
    short: "6 类省流卡与原对话标注回看，支持多模型继续追问",
  },
  {
    id: "case-11",
    href: "case-11-ai-studio.html",
    nav: "11 插件组合",
    num: "11",
    title: "基础阅读 × 扩展插件组合预览",
    short: "按需开关 7 款学习插件，对比纯净模式与完整模式",
  },
];

export function shell({ title, active, body, extraCss = "", extraJs = "", beforeMain = "", series = 1 }) {
  const list = series === 2 ? V2_CASES : LAB_CASES;
  const idx = list.findIndex((c) => c.id === active);
  const prev = idx > 0 ? list[idx - 1] : null;
  const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
  const navHtml = list
    .map((c) => `<a href="${c.href}" class="${c.id === active ? "is-cur" : ""}">${c.nav}</a>`)
    .join("");
  const switchBtn =
    series === 2
      ? `<a class="lab-btn is-ghost" href="index.html">第一辑</a>`
      : `<a class="lab-btn is-ghost" href="v2-index.html">重构辑</a>`;
  const pagerHtml =
    prev || next
      ? `<nav class="lab-pager" aria-label="案例翻页">
          ${prev ? `<a href="${prev.href}">← ${prev.nav}</a>` : `<span></span>`}
          ${next ? `<a href="${next.href}">${next.nav} →</a>` : `<a href="${series === 2 ? "v2-index.html" : "index.html"}">回到本辑总览 ↑</a>`}
        </nav>`
      : "";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Learn 实验工坊</title>
<style>${KATEX_CSS}</style>
<style>${BASE_CSS}</style>
<style>${LAB_CSS}</style>
<style>${MOTION_CSS}</style>
<style>${extraCss}</style>
</head>
<body class="xa lab-body">
<script>try{var p=localStorage.getItem("learn-palette");var t=localStorage.getItem("learn-theme");if(!p)p=t==="night"?(localStorage.getItem("learn-last-night")||"rose"):(localStorage.getItem("learn-last-day")||"paper");document.body.setAttribute("data-palette",p);if(p==="rose"||p==="nord"||p==="dusk"||(!localStorage.getItem("learn-palette")&&t==="night"))document.body.classList.add("xa-night");var rd=JSON.parse(localStorage.getItem("learn-reading")||"null");if(rd){if(rd.fs)document.documentElement.style.setProperty("--read-fs",rd.fs);if(rd.w)document.documentElement.style.setProperty("--read-max",rd.w);if(rd.lh)document.documentElement.style.setProperty("--read-lh",rd.lh);}}catch(e){}</script>
${beforeMain}
<header class="lab-bar">
  <div class="lab-bar-in">
    <a class="lab-brand" href="${series === 2 ? "v2-index.html" : "index.html"}"><span class="dot"></span><span>Learn 工坊</span></a>
    <nav class="lab-nav" data-slide-group data-drag-scroll data-scroll-fade aria-label="方案切换">${navHtml}</nav>
    <div class="lab-actions">
      ${switchBtn}
      <button type="button" class="lab-btn" data-lab-theme aria-pressed="false">${IC("moon")}<span>夜读</span></button>
      <a class="lab-btn is-ghost${active === "settings" ? " is-cur-set" : ""}" href="case-12-settings.html" data-open-settings aria-label="设置">${IC("settings")}<span class="lab-set-lbl">设置</span></a>
    </div>
  </div>
</header>
<div class="lab-wrap">
  ${body}
  ${pagerHtml}
</div>
<script>${MOTION_JS}</script>
<script>${THEME_SCRIPT}</script>
${extraJs ? `<script>${extraJs}</script>` : ""}
</body>
</html>`;
}
