/* Learn · 技能树。页面同时注入 PAN_ZOOM_CSS / PAN_ZOOM_JS。
   世界层用百分比定位，文字与控件按 --pz-ss 超采样。相机移动不重绘拓扑。 */
export const SKILL_MAP_CSS = `
.sm-map{
  --sm-paper:color-mix(in srgb,var(--lab-surface) 91%,transparent);
  --sm-hair:color-mix(in srgb,var(--ink) 16%,transparent);
  --sm-edge:1.5px solid var(--sm-hair);
  --sm-shadow:0 6px 18px color-mix(in srgb,var(--ink) 8%,transparent);
  --sm-action:var(--night-pill-bg,var(--accent));
  --sm-radius:16px;--sm-pill:999px;
  --sm-ease:var(--ease-apple,cubic-bezier(.22,1,.36,1));
  position:relative;isolation:isolate;display:flex;flex-direction:column;
  height:var(--skill-map-height,clamp(380px,72vh,880px));height:var(--skill-map-height,clamp(380px,72svh,880px));
  min-width:0;overflow:hidden;background:var(--lab-surface-2);color:var(--ink);
  border:var(--sm-edge);border-radius:var(--sm-radius);font:500 14px/1.45 var(--sans);
}
.sm-map *,.sm-map *::before,.sm-map *::after{box-sizing:border-box}
.sm-map button{
  appearance:none;margin:0;padding:0;cursor:pointer;border:0;color:inherit;
  background:transparent;font:inherit;text-align:inherit;-webkit-tap-highlight-color:transparent;
}
.sm-map :focus-visible{outline:3px solid var(--accent);outline-offset:3px}
.sm-map .sm-icon{width:1.22em;height:1.22em;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.sm-hud,.sm-actions,.sm-filters,.sm-hud button,.sm-row,.sm-meta,.sm-blocks,.sm-switch{display:flex;align-items:center}
.sm-hud,.sm-mini,.sm-preview{
  background:var(--sm-paper);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);
  box-shadow:var(--sm-shadow);z-index:3;
}
.sm-hud{justify-content:space-between;gap:2px 8px;flex-wrap:wrap;padding:6px 10px;border-bottom:var(--sm-edge);font-size:13px;font-weight:700}
.sm-filters,.sm-actions{gap:3px}
.sm-actions{margin-left:auto}
.sm-hud button,.sm-map .sm-close{
  min-width:36px;min-height:36px;padding:0 10px;justify-content:center;gap:6px;
  border-radius:var(--sm-pill);white-space:nowrap;transition:background-color 160ms var(--sm-ease),color 160ms;
}
.sm-hud button:hover,.sm-map .sm-close:hover,.sm-map .sm-link:hover{background:var(--lab-surface-3)}
.sm-filters [aria-pressed="true"],.sm-map .sm-open{background:var(--sm-action);color:var(--on-accent)}
.sm-switch{width:28px;height:17px;border-radius:var(--sm-pill);background:var(--ink2);padding:3px}
.sm-switch::before{content:"";width:11px;height:11px;border-radius:inherit;background:var(--lab-surface);transition:transform 180ms var(--sm-ease)}
[aria-checked="true"] .sm-switch{background:var(--accent)}
[aria-checked="true"] .sm-switch::before{background:var(--on-accent);transform:translateX(11px)}
.sm-scale{width:5ch;white-space:nowrap;text-align:center;font:700 12px/1 var(--round);font-variant-numeric:tabular-nums}
.sm-frame{position:relative;display:flex;flex:1;min-height:0;overflow:hidden;perspective:950px}
.sm-map .sm-stage{min-height:0;overflow:clip;background:transparent;outline-offset:-4px}
.sm-sky,.sm-dots{position:absolute;inset:0;pointer-events:none}
.sm-dots{
  background-image:radial-gradient(circle,var(--sm-hair) .9px,transparent 1.15px),
    radial-gradient(circle,color-mix(in srgb,var(--accent) 32%,transparent) 1.3px,transparent 1.6px);
}
@media screen {
  [data-palette="astrolabe"] .sm-sky{
    color:var(--astro-ring,var(--accent));opacity:.55;
    background:radial-gradient(circle at center,color-mix(in srgb,currentColor 15%,transparent),transparent 65%);
  }
  [data-palette="astrolabe"] .sm-sky::before,[data-palette="astrolabe"] .sm-sky::after{
    content:"";position:absolute;left:50%;top:50%;width:min(84%,680px);aspect-ratio:1;
    transform:translate(-50%,-50%);border-radius:50%;
  }
  [data-palette="astrolabe"] .sm-sky::before{
    background:repeating-conic-gradient(currentColor 0deg .16deg,transparent .16deg 3deg);
    -webkit-mask:radial-gradient(circle,transparent 66%,black 66% 69%,transparent 69%);
    mask:radial-gradient(circle,transparent 66%,black 66% 69%,transparent 69%);
  }
  [data-palette="astrolabe"] .sm-sky::after{
    border:1px solid var(--sm-hair);box-shadow:0 0 32px color-mix(in srgb,currentColor 16%,transparent);
    background:radial-gradient(circle at 80% 10%,currentColor 1.6px,transparent 3px),
      radial-gradient(circle at 25% 77%,currentColor 1.3px,transparent 3px),
      repeating-radial-gradient(circle,transparent 0 50px,color-mix(in srgb,currentColor 35%,transparent) 51px,transparent 52px 92px);
  }
}
/* 领地与节点共用逻辑坐标，连线路径独立为一个 SVG 图层。 */
.sm-world{font-size:calc(16px * var(--pz-ss,1));line-height:1.25}
.sm-group,.sm-map .sm-node,.sm-label,.sm-wires{position:absolute}
.sm-group{
  --tone:var(--accent);border:var(--sm-edge);border-radius:1.25em;
  background:color-mix(in srgb,var(--tone) 6%,color-mix(in srgb,var(--lab-surface) 58%,transparent));
}
.sm-group::before{
  content:"";position:absolute;inset:0 1.2em auto;height:.22em;border-radius:var(--sm-pill);
  background:linear-gradient(to right,var(--tone) var(--done),var(--sm-hair) var(--done));
}
.sm-group .sm-head{
  position:relative;display:flex;align-items:center;gap:.5em;max-width:100%;padding:.72em 1em;
  z-index:1;border-radius:inherit;font-weight:800;font-size:1.22em;
}
.sm-head:hover{color:var(--tone)}
.sm-cut{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sm-count{flex:none;color:var(--tone);font:700 .8em var(--round);font-variant-numeric:tabular-nums}
.sm-group-sub,.sm-sub{color:var(--ink2);font-size:.78em;font-weight:500}
.sm-ring{
  position:relative;flex:none;width:1.1em;height:1.1em;border-radius:50%;
  background:conic-gradient(var(--tone) var(--done),var(--lab-border-soft) 0);
}
.sm-ring::after{content:"";position:absolute;inset:19%;background:var(--lab-surface);border-radius:inherit}
.sm-wires{inset:0;pointer-events:none;overflow:visible;fill:none}
.sm-wire,.sm-label,.sm-map .sm-node{transition:opacity 185ms var(--sm-ease)}
.sm-wire{stroke:var(--ink2);stroke-width:2;stroke-linecap:round;opacity:.65}
.sm-wire[data-type="cross"]{stroke:var(--syn-kw);stroke-dasharray:7 6}
.sm-wire[data-type="lab"]{stroke:var(--syn-fn);stroke-dasharray:1 6;stroke-width:2.6}
.sm-wire.sm-lit,.sm-wire.sm-hot{stroke:var(--accent);opacity:1}
.sm-wire.sm-hot{stroke-width:3}
.sm-flow{opacity:0;stroke:var(--accent);stroke-width:5;stroke-dasharray:3 29}
.sm-lit .sm-flow,.sm-hot .sm-flow{opacity:.3;animation:sm-current 2.5s linear infinite}
.sm-hot .sm-flow{opacity:.72;animation-duration:1.3s}
@keyframes sm-current{to{stroke-dashoffset:-64}}
.sm-label{
  pointer-events:none;transform:translate(-50%,-50%);padding:.25em .58em;border-radius:var(--sm-pill);
  color:var(--ink2);background:var(--lab-surface);font-size:.7em;font-weight:700;box-shadow:0 0 0 1px var(--sm-hair);
}
.sm-label.sm-hot{color:var(--accent);background:var(--accent-soft)}
.sm-map .sm-exam{
  position:absolute;display:grid;place-items:center;text-decoration:none;
  border:var(--sm-edge);border-radius:var(--sm-pill);box-shadow:var(--sm-shadow);
  background:var(--primary-bg);color:var(--primary-ink);font-weight:800;
}
.sm-map .sm-node{
  --tone:var(--accent);display:flex;flex-direction:column;justify-content:center;gap:.34em;
  padding:0 .95em;background:var(--lab-surface);border:var(--sm-edge);border-radius:.88em;box-shadow:var(--sm-shadow);
}
.sm-node[data-state="unvisited"]{--tone:var(--ink2);background:var(--sm-paper)}
.sm-node[data-state="mastered"]{
  background:color-mix(in srgb,var(--accent) 10%,var(--lab-surface));border-color:var(--accent);
  box-shadow:var(--sm-shadow),0 0 1em color-mix(in srgb,var(--accent) 20%,transparent);
}
.sm-node[data-state="review"]{--tone:var(--primary)}
.sm-node[data-state="review"] .sm-ring{animation:sm-breathe 2.6s ease-in-out infinite}
@keyframes sm-breathe{50%{opacity:.54}}
.sm-node[data-state="mastered"] .sm-ring::after,.sm-node[data-state="review"] .sm-ring::after{
  inset:0;display:grid;place-items:center;background:var(--sm-action);color:var(--on-accent);font-weight:900;content:"✓";font-size:.8em;
}
.sm-node[data-state="review"] .sm-ring::after{content:"!";background:var(--primary);color:var(--on-primary)}
.sm-node.sm-hot{border-color:var(--accent)}
.sm-node[aria-expanded="true"],.sm-node.sm-active{
  outline:solid .16em var(--accent);outline-offset:.18em;z-index:2;
}
.sm-node.sm-pulse::after{
  content:"";position:absolute;inset:-.2em;border:.18em solid var(--accent);border-radius:inherit;
  opacity:0;animation:sm-pulse 950ms var(--sm-ease) 2;pointer-events:none;
}
@keyframes sm-pulse{from{opacity:.9;transform:scale(.98)}to{opacity:0;transform:scale(1.21)}}
.sm-row,.sm-meta{gap:.45em;width:100%;min-width:0}
.sm-row{font-weight:800}
.sm-row .sm-ring{margin-left:auto}
.sm-node > .sm-sub{width:100%;font-size:.82em}
.sm-node .sm-row{font-size:1.08em}
.sm-code{color:var(--tone);font:750 .73em/1 var(--round);letter-spacing:.08em}
.sm-code::before{content:"";display:inline-block;width:1.4em;height:.22em;vertical-align:middle;margin-right:.54em;background:currentColor}
.sm-port{
  pointer-events:none;position:absolute;top:50%;left:0;width:.73em;height:.73em;border-radius:50%;
  transform:translate(-50%,-50%);border:.14em solid var(--tone);background:var(--lab-surface);
}
.sm-port.sm-out{left:100%;background:var(--tone);box-shadow:inset 0 0 0 .08em var(--lab-surface)}
.sm-meta{font-size:.71em;font-weight:700;color:var(--tone);white-space:nowrap;overflow:hidden}
.sm-blocks{gap:.18em}
.sm-blocks i{width:.6em;height:.6em;background:var(--lab-border-soft);border-radius:.1em}
.sm-blocks i.sm-filled{background:var(--tone)}
.sm-badge{margin-left:auto}
.sm-note-mark{position:absolute;right:-.32em;top:-.36em;color:var(--primary);background:var(--lab-surface);border-radius:50%;padding:.12em;line-height:0}
.sm-veil{
  position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:.45em;
  border-radius:inherit;font-size:.85em;background:color-mix(in srgb,var(--lab-surface-2) 74%,transparent);
  -webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);font-weight:700;
}
.sm-map .sm-muted{opacity:.19}
.sm-map .sm-wire.sm-muted{opacity:.12}
.sm-map .sm-quiet{opacity:0;pointer-events:none}
.sm-map[data-lod="0"] .sm-head{font-size:1.32em;padding:.45em .8em}
.sm-map[data-lod="0"] .sm-group::before{height:.36em}
.sm-map[data-lod="0"] .sm-node{border-radius:var(--sm-pill);box-shadow:none}
.sm-map[data-lod="0"] .sm-row{font-size:1.18em}
.sm-map[data-lod="0"] .sm-wire.sm-trunk{stroke-width:4}
.sm-map[data-lod="0"] :is(.sm-group-sub,.sm-sub,.sm-port,.sm-label,.sm-code),
.sm-map:not([data-lod="2"]) .sm-meta,.sm-map[data-lod="1"] .sm-label:not(.sm-key){visibility:hidden;position:absolute;opacity:0}
.sm-map[data-lod="0"] .sm-node{border-color:var(--tone)}
.sm-map .sm-overview .sm-head{
  position:absolute;top:0;transform:translateY(-44%);font-size:var(--sm-caption);padding:.2em .48em;
  border-radius:var(--sm-pill);background:var(--lab-surface);gap:.32em;
}
.sm-overview .sm-node .sm-row,.sm-overview .sm-node .sm-veil,.sm-overview .sm-note-mark{visibility:hidden}
.sm-overview .sm-node[data-state]{background:var(--tone)}
.sm-overview .sm-node[data-state="unvisited"]{background:var(--lab-border-soft)}
.sm-overview .sm-node[data-state="learning"]{background:linear-gradient(90deg,var(--accent) var(--done),var(--lab-border-soft) 0)}
.sm-map .sm-overview .sm-wire.sm-trunk{stroke-width:7}

.sm-mini{
  position:absolute;bottom:12px;right:12px;width:clamp(94px,15%,144px);height:auto;aspect-ratio:1.7;
  touch-action:none;-webkit-touch-callout:none;cursor:crosshair;overflow:hidden;
  border:var(--sm-edge);border-radius:calc(var(--sm-radius) * .7);
}
.sm-mini rect{fill:var(--ink2);opacity:.46}
.sm-mini .sm-region{fill:var(--sm-hair);opacity:.68}
.sm-mini [data-state="learning"],.sm-mini [data-state="mastered"]{fill:var(--accent);opacity:.72}
.sm-mini [data-state="mastered"],.sm-mini .sm-active{opacity:1}
.sm-mini [data-state="review"]{fill:var(--primary);opacity:1}
.sm-mini .sm-window{fill:var(--accent);fill-opacity:.1;opacity:1;stroke:var(--accent);stroke-width:2;vector-effect:non-scaling-stroke}
.sm-preview{
  position:absolute;top:12px;right:12px;width:min(344px,calc(100% - 24px));max-height:calc(100% - 24px);
  display:flex;flex-direction:column;padding:12px 16px 16px;border-radius:var(--sm-radius);border:var(--sm-edge);
  opacity:0;visibility:hidden;transform:translateY(9px) scale(.98);transform-origin:var(--sm-origin,0 25%);
  transition:opacity 170ms var(--sm-ease),transform 200ms var(--sm-ease),visibility 0s 200ms;
}
.sm-preview.sm-left{left:12px;right:auto;--sm-origin:100% 25%}
.sm-preview.sm-visible{opacity:1;visibility:visible;transform:none;transition-delay:0s}
.sm-preview .sm-row{justify-content:space-between}
.sm-body{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;margin:0 -6px;padding:6px}
.sm-kicker{color:var(--accent);font-size:12px;letter-spacing:.04em}
.sm-preview strong{display:block;font-size:19px;line-height:1.4}
.sm-preview p{color:var(--ink2);margin:6px 0 12px;line-height:1.65;font-size:13px}
.sm-preview .sm-note{padding-left:10px;border-left:2px solid var(--primary);white-space:pre-wrap}
.sm-preview .sm-link,.sm-map .sm-open{
  display:flex;width:100%;min-height:40px;padding:8px 10px;gap:10px;align-items:center;
  border-radius:calc(var(--sm-radius) * .6);font-weight:650;transition:background-color 150ms;
}
.sm-link > span:first-child{flex:none;color:var(--accent);font:700 12px var(--round)}
.sm-link > .sm-icon{margin-left:auto}
.sm-map .sm-open{margin-top:8px;justify-content:center;min-height:44px;font-weight:800}
.sm-map .sm-open:hover{background:var(--accent-deep)}
.sm-map.sm-enter .sm-stage{transform:translateZ(80px);opacity:.35;transition:transform 200ms var(--sm-ease),opacity 200ms}
.sm-map.sm-enter .sm-preview{opacity:0;transform:translateZ(32px)}
.sm-map{container-type:inline-size}
@container (max-width:550px){
  .sm-hud{padding:5px 8px}
  .sm-actions,.sm-filters{width:100%;justify-content:space-between}
  .sm-filters button{flex:1;min-height:38px}
  .sm-actions button[role="switch"]{margin-right:auto}
  .sm-frame .sm-preview{top:auto;bottom:8px;left:8px;width:calc(100% - 16px);max-height:76%;--sm-origin:50% 0}
  .sm-mini{bottom:8px;right:8px}
}
html[data-style="brutalist"] .sm-map{
  --sm-edge:2px solid var(--line);--sm-hair:color-mix(in srgb,var(--line) 25%,transparent);
  --sm-shadow:3px 3px 0 var(--line);--sm-radius:6px;--sm-pill:4px;--sm-paper:var(--lab-surface);
}
html[data-style="brutalist"] .sm-map :is(.sm-node,.sm-group,.sm-label,.sm-open,.sm-filters [aria-pressed="true"]){
  border:var(--sm-edge);border-radius:var(--sm-radius);box-shadow:var(--sm-shadow);
}
html[data-style="brutalist"] .sm-map .sm-port{border-radius:0;border-color:var(--line)}
html[data-style="brutalist"] .sm-map .sm-head{font-weight:900}
html[data-style="brutalist"] .sm-map .sm-wire{stroke-width:3}
html[data-motion="off"] .sm-map *,html[data-motion="off"] .sm-map *::before,html[data-motion="off"] .sm-map *::after{
  animation:none!important;transition:none!important;
}
@media (prefers-reduced-motion:reduce){
  .sm-map *,.sm-map *::before,.sm-map *::after{animation:none!important;transition:none!important}
}
`;

// 用函数源码内联，图谱与用户便签仅通过 DOM 文本节点写入。
function installSkillMap() {
  if (window.__labSkillMap) return;
  const instances = new WeakMap();
  const scopes = { all: "全部", midterm: "期中", final: "期末", review: "待复盘" };
  const states = { unvisited: "未学习", learning: "学习中", mastered: "已掌握", review: "待复盘" };
  const paths = {
    plus: "M5 12h14M12 5v14", minus: "M5 12h14", close: "M6 6l12 12M6 18 18 6",
    fit: "M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5M9 10h6v4H9Z",
    arrow: "M4 12h16m-6-6 6 6-6 6", note: "M4 4h16v11l-5 5H4ZM14 20v-6h6M8 9h7",
    lock: "M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3",
  };
  let serial = 0;

  function el(parent, cls, text, tag = "span") {
    const item = document.createElement(tag);
    item.className = cls;
    if (text != null) item.textContent = text;
    parent.append(item);
    return item;
  }
  function svg(parent, tag, attrs) {
    const item = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) item.setAttribute(key, value);
    parent.append(item);
    return item;
  }
  function icon(parent, name) {
    const item = svg(parent, "svg", { class: "sm-icon", viewBox: "0 0 24 24", "aria-hidden": true });
    svg(item, "path", { d: paths[name] });
  }
  function button(parent, cls, label, fn, glyph) {
    const item = el(parent, cls, glyph ? null : label, "button");
    item.type = "button";
    if (glyph) {
      item.setAttribute("aria-label", label);
      icon(item, glyph);
    }
    if (fn) item.addEventListener("click", fn);
    return item;
  }
  const midX = n => n.x + n.w / 2;
  const midY = n => n.y + n.h / 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const reduced = () => document.documentElement.dataset.motion === "off" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function mount(hostEl, graphData, opts = {}) {
    instances.get(hostEl)?.destroy();
    const uid = "sm-" + ++serial;
    const groups = graphData.groups || [];
    const nodes = new Map(), edges = [], territories = [];
    let mastery = opts.masteryMap, fog = !!opts.fog;
    let scope = Object.hasOwn(scopes, opts.examFilter) ? opts.examFilter : "all";
    let active = opts.activeId || opts.justLitId, hovered, selected, keyboard;
    let pathIds = [], width, height, camera, lod, openTimer, miniDrag, restoring, cameraFrame;
    const map = el(hostEl, "sm-map", null, "section");
    map.setAttribute("aria-label", graphData.title || "技能树");
    const hud = el(map, "sm-hud", null, "div");
    const filters = el(hud, "sm-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "考纲与复盘");
    for (const [key, name] of Object.entries(scopes)) {
      button(filters, "sm-filter", name, () => setExamFilter(key)).dataset.scope = key;
    }
    const actions = el(hud, "sm-actions");
    const toggle = button(actions, "sm-fog", "闯关迷雾", () => setFog(!fog));
    toggle.setAttribute("role", "switch");
    toggle.prepend(el(toggle, "sm-switch"));
    button(actions, "sm-zoom", "缩小", () => camera.zoomBy(1 / 1.3), "minus");
    const scaleText = el(actions, "sm-scale");
    button(actions, "sm-zoom", "放大", () => camera.zoomBy(1.3), "plus");
    button(actions, "sm-fit", "全图居中", () => camera.fit(), "fit");

    const frame = el(map, "sm-frame", null, "div");
    const stage = el(frame, "pz-stage sm-stage", null, "div");
    stage.tabIndex = 0;
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", "方向键切换节点，回车预览，加减号缩放，0 全图居中");
    const dots = el(stage, "sm-dots");
    el(stage, "sm-sky");
    const world = el(stage, "pz-world sm-world", null, "div");
    const mini = svg(frame, "svg", { class: "sm-mini", "aria-hidden": true, preserveAspectRatio: "none" });
    const preview = el(frame, "sm-preview", null, "aside");
    preview.id = uid + "-preview";
    preview.setAttribute("role", "dialog");
    preview.setAttribute("aria-modal", "false");
    preview.setAttribute("aria-hidden", "true");
    let viewport;

    function place(item, x, y, w, h) {
      item.style.left = x / width * 100 + "%";
      item.style.top = y / height * 100 + "%";
      if (w) item.style.width = w / width * 100 + "%";
      if (h) item.style.height = h / height * 100 + "%";
    }

    function drawGroup(g, index) {
      const box = el(world, "sm-group", null, "div");
      box.dataset.groupId = g.id;
      const tones = ["accent", "syn-fn", "syn-kw", "syn-num", "syn-str"];
      const tone = ({ primary: "primary", neutral: "ink2", accent: "accent" })[g.tone] || tones[index % tones.length];
      box.style.setProperty("--tone", "var(--" + tone + ")");
      place(box, g.x, g.y, g.w, g.h);
      svg(mini, "rect", { class: "sm-region", x: g.x, y: g.y, width: g.w, height: g.h, rx: 36 });
      const head = button(box, "sm-head", "", () => focusGroup(g.id));
      head.setAttribute("data-no-press", "");
      el(head, "sm-ring");
      el(head, "sm-cut", g.title);
      const count = el(head, "sm-count");
      if (g.subtitle) el(head, "sm-cut sm-group-sub", g.subtitle);
      box.addEventListener("dblclick", event => {
        event.stopPropagation();
        if (event.target === box) focusGroup(g.id);
      });
      territories.push({ box, count, group: g, members: [] });
    }

    function drawNode(n, note, moved) {
      const card = button(world, "sm-node", "", () => select(n.id));
      card.dataset.nodeId = n.id;
      card.setAttribute("data-no-press", "");
      card.setAttribute("aria-controls", preview.id);
      place(card, n.x, n.y, n.w, n.h);
      if (n.secId) el(card, "sm-code", (n.kind === "lab" ? "LAB " : "§ ") + n.secId);
      const row = el(card, "sm-row");
      el(row, "sm-cut", n.shortTitle);
      el(row, "sm-ring");
      if (n.subtitle) el(card, "sm-sub sm-cut", n.subtitle);
      const meta = el(card, "sm-meta");
      const cells = el(meta, "sm-blocks");
      for (const block of n.blocks || []) el(cells, "", null, "i");
      const progress = el(meta, "");
      const badges = [n.examScope || []].flat().map(key => scopes[key] || key);
      if (n.kind === "lab") badges.unshift("Lab");
      el(meta, "sm-cut sm-badge", badges.join(" · "));
      el(card, "sm-port");
      el(card, "sm-port sm-out");
      if (note) icon(el(card, "sm-note-mark"), "note");
      const dot = svg(mini, "rect", { x: n.x, y: n.y, width: n.w, height: n.h, rx: 16 });
      const entry = { n, card, note, moved, cells, progress, dot, incoming: [], outgoing: [] };
      nodes.set(n.id, entry);
      territories.find(t => t.group.id === n.groupId)?.members.push(entry);
      card.addEventListener("pointerenter", e => {
        if (e.pointerType === "touch" || e.buttons) return;
        hovered = n.id;
        highlight();
      });
      card.addEventListener("pointerleave", () => {
        if (hovered !== n.id) return;
        hovered = null;
        highlight();
      });
    }

    function drawEdge(wires, edge) {
      const a = nodes.get(edge.from), b = nodes.get(edge.to);
      let { path, labelPos } = edge;
      if (a && b && (!path || a.moved || b.moved)) {
        const dir = midX(a.n) <= midX(b.n) ? 1 : -1;
        const x = midX(a.n) + dir * a.n.w / 2, y = midY(a.n);
        const u = midX(b.n) - dir * b.n.w / 2, v = midY(b.n);
        const bend = dir * Math.max(48, Math.abs(u - x) / 2);
        path = `M${x},${y} C${x + bend},${y} ${u - bend},${v} ${u},${v}`;
        labelPos = { x: (x + u) / 2, y: (y + v) / 2 };
      }
      if (!path) return;
      const trunk = a?.n.groupId !== b?.n.groupId;
      const wire = svg(wires, "g", { class: "sm-wire" + (trunk ? " sm-trunk" : ""),
        "data-type": edge.type, "data-edge-id": edge.id });
      const line = svg(wire, "path", { d: path });
      if (edge.type === "prereq") line.setAttribute("marker-end", "url(#" + uid + "-arrow)");
      svg(wire, "path", { class: "sm-flow", d: path });
      let label;
      if (edge.label && labelPos) {
        label = el(world, "sm-label" + (trunk || edge.weight > 1 || edge.type === "prereq" ? " sm-key" : ""), edge.label);
        place(label, labelPos.x, labelPos.y);
      }
      const link = { edge, wire, label, a, b };
      edges.push(link);
      if (a && b) {
        a.outgoing.push(link);
        b.incoming.push(link);
      }
    }

    // 只在拓扑改变时替换世界内容。用户覆盖层不回写作者图谱。
    function setOverlay(overlay) {
      const { positions = {}, customNodes = [], customEdges = [], notes = {} } = overlay || {};
      const list = new Map();
      width = graphData.width;
      height = graphData.height;
      let nextY = height;
      for (const source of [...graphData.nodes, ...customNodes]) {
        if (list.has(source.id)) continue;
        const pos = positions[source.id] || {};
        const x = pos.x ?? (source.x ?? 48) + (pos.dx || 0);
        const y = pos.y ?? (source.y ?? nextY) + (pos.dy || 0);
        const moved = x !== source.x || y !== source.y;
        const n = moved ? { ...source, x, y, w: source.w || 264, h: source.h || 120 } : source;
        if (source.y == null) nextY = y + n.h + 40;
        if (moved) {
          width = Math.max(width, x + n.w + 24);
          height = Math.max(height, y + n.h + 24);
        }
        list.set(n.id, { n, moved });
      }
      hovered = keyboard = null;
      nodes.clear();
      edges.length = territories.length = 0;
      world.replaceChildren();
      mini.replaceChildren();
      // 两轴分别映射至小地图，长图也能用满触控区域。
      mini.setAttribute("viewBox", "0 0 " + width + " " + height);
      groups.forEach(drawGroup);
      const wires = svg(world, "svg", { class: "sm-wires", viewBox: "0 0 " + width + " " + height, "aria-hidden": true });
      const arrow = svg(svg(wires, "defs", {}), "marker", { id: uid + "-arrow", orient: "auto",
        markerWidth: 10, markerHeight: 10, refX: 9, refY: 5, markerUnits: "userSpaceOnUse", overflow: "visible" });
      svg(arrow, "path", { d: "M-7 0 2 5-7 10Z", fill: "var(--accent)", stroke: "none" });
      for (const { n, moved } of list.values()) drawNode(n, notes[n.id], moved);
      const seen = new Set();
      for (const edge of [...graphData.edges, ...customEdges]) {
        if (!seen.has(edge.id)) drawEdge(wires, edge);
        seen.add(edge.id);
      }
      for (const exam of graphData.exams || []) {
        if (!Number.isFinite(exam.x)) continue;
        const href = /^exam-[\w.-]+\.html$/.test(exam.href) ? exam.href : null;
        const link = el(world, "sm-exam", exam.title + (href ? " →" : ""), href ? "a" : "span");
        if (href) link.href = href;
        place(link, exam.x, exam.y, exam.w, exam.h);
      }
      viewport = svg(mini, "rect", { class: "sm-window" });
      if (!nodes.has(selected)) closePreview(false);
      updateMastery(mastery);
      camera?.setNaturalSize(width, height, false);
    }

    // 分开沿入边、出边遍历，避免走回同一前置的其他分支。环与多重边均只处理一次。
    function trace(origin) {
      const ids = new Set(), links = new Set();
      for (const upstream of [true, false]) {
        const queue = [origin], seen = new Set(queue);
        for (const entry of queue) {
          ids.add(entry.n.id);
          for (const link of upstream ? entry.incoming : entry.outgoing) {
            links.add(link);
            const next = upstream ? link.a : link.b;
            if (!seen.has(next)) {
              seen.add(next);
              queue.push(next);
            }
          }
        }
      }
      return { ids, links };
    }
    function highlight() {
      const origin = nodes.get(hovered || selected || keyboard);
      const { ids, links } = origin ? trace(origin) : { ids: new Set(pathIds), links: new Set() };
      const main = origin?.n.id || active;
      for (const { card, n, state, dot } of nodes.values()) {
        const hot = ids.has(n.id);
        const match = scope === "all" || (scope === "review" ? state === "review" : n.examScope?.includes(scope));
        const muted = ids.size ? !hot : !match;
        card.setAttribute("aria-expanded", String(n.id === selected));
        card.classList.toggle("sm-active", n.id === main);
        card.classList.toggle("sm-hot", hot);
        card.classList.toggle("sm-muted", muted);
        dot.classList.toggle("sm-muted", muted);
        dot.classList.toggle("sm-active", n.id === main);
      }
      for (const link of edges) {
        const { wire, label, edge, a, b } = link;
        const hot = origin ? links.has(link) : ids.has(edge.from) && ids.has(edge.to);
        const muted = ids.size ? !hot : a?.card.classList.contains("sm-muted") || b?.card.classList.contains("sm-muted");
        wire.classList.toggle("sm-hot", hot);
        wire.classList.toggle("sm-muted", !!muted);
        label?.classList.toggle("sm-hot", hot);
        label?.classList.toggle("sm-quiet", !!muted);
      }
    }

    function updateMastery(next) {
      mastery = next;
      for (const item of nodes.values()) {
        const { n, card, dot, progress, cells } = item;
        const record = mastery?.byId?.[n.id] || mastery?.byId?.[n.nodeId] || {};
        const state = record.state || record.status || "unvisited";
        item.state = card.dataset.state = dot.dataset.state = state;
        const total = cells.childElementCount;
        item.record = record;
        const done = clamp(record.blockDone ?? (state === "mastered" ? total : 0), 0, total);
        const ratio = state === "mastered" ? 1 : done / (total || 1);
        card.style.setProperty("--done", ratio * 100 + "%");
        progress.textContent = total ? done + "/" + total + " 块" : states[state];
        Array.from(cells.children).forEach((cell, i) => cell.classList.toggle("sm-filled", i < done));
      }
      for (const { box, members, count } of territories) {
        const done = members.filter(m => m.state === "mastered").length;
        count.textContent = done + "/" + members.length;
        box.style.setProperty("--done", done / (members.length || 1) * 100 + "%");
      }
      for (const { wire, a, edge } of edges) {
        wire.classList.toggle("sm-lit", edge.type === "prereq" && a?.state === "mastered");
      }
      refreshFog();
      highlight();
    }
    function refreshFog() {
      toggle.setAttribute("aria-checked", String(fog));
      for (const item of nodes.values()) {
        const { card, incoming, n, state, record } = item;
        // 已确认的前置进入复盘状态仍算解锁，优先采用掌握度引擎的判定。
        item.missing = incoming.filter(l => l.edge.type === "prereq" &&
          (record.prereqMissing?.includes(l.edge.from) ?? l.a.state !== "mastered"));
        item.locked = fog && (record.locked ?? item.missing.length > 0);
        card.querySelector(".sm-veil")?.remove();
        const hint = item.locked ? "先掌握 " + (record.prereqMissing?.length || item.missing.length || 1) + " 个前置" : "";
        if (item.locked) {
          const veil = el(card, "sm-veil");
          icon(veil, "lock");
          el(veil, "sm-cut", hint);
        }
        card.setAttribute("aria-label", [n.shortTitle, states[state], hint].filter(Boolean).join("，"));
      }
      if (selected) renderPreview(nodes.get(selected));
    }
    function setFog(next) {
      if (fog === !!next) return;
      fog = !!next;
      refreshFog();
      opts.onToggleFog?.(fog);
    }
    function setExamFilter(next) {
      if (!Object.hasOwn(scopes, next)) return;
      for (const btn of filters.children) btn.setAttribute("aria-pressed", String(next === btn.dataset.scope));
      if (scope === next) return;
      scope = next;
      highlight();
      opts.onExamFilterChange?.(scope);
    }

    function openNode(item, blockId) {
      if (openTimer) return;
      const { n, card } = item;
      function enter() {
        openTimer = null;
        map.classList.remove("sm-enter");
        if (opts.onOpenNode) return opts.onOpenNode(n, blockId);
        if (!n.href) return;
        const url = new URL(n.href, document.baseURI);
        if (!["https:", "http:", "file:"].includes(url.protocol)) return;
        if (blockId) url.searchParams.set("node", blockId);
        window.location.assign(url.href);
      }
      if (reduced()) return enter();
      const box = frame.getBoundingClientRect(), target = card.getBoundingClientRect();
      frame.style.perspectiveOrigin = (target.left + target.width / 2 - box.left) + "px " +
        (target.top + target.height / 2 - box.top) + "px";
      map.classList.add("sm-enter");
      openTimer = setTimeout(enter, 190);
    }

    function renderPreview(item) {
      const { n, state, note, incoming, missing, locked, progress } = item;
      preview.replaceChildren();
      preview.setAttribute("aria-label", n.shortTitle);
      const row = el(preview, "sm-row");
      el(row, "sm-kicker", [n.secId, states[state], n.blocks?.length && progress.textContent].filter(Boolean).join("  ·  "));
      button(row, "sm-close", "关闭预览", () => closePreview(true), "close");
      const body = el(preview, "sm-body", null, "div");
      el(body, "", n.shortTitle, "strong");
      if (item.record.reviewReasons?.length) el(body, "sm-note", item.record.reviewReasons.join(" · "), "p");
      if (n.summary || n.subtitle) el(body, "", n.summary || n.subtitle, "p");
      if (note) el(body, "sm-note", note, "p");
      if (missing.length) {
        el(body, "sm-kicker", locked ? "先掌握以下前置即可解锁" : "建议先学");
        for (const { a, edge } of missing) {
          const link = button(body, "sm-link", "", () => {
            closePreview(false);
            focusNode(a.n.id);
            a.card.focus({ preventScroll: true });
          });
          el(link, "", a.n.shortTitle);
          el(link, "", edge.reason || edge.label);
          icon(link, "arrow");
        }
      } else if (incoming.length) {
        const why = incoming.find(l => l.edge.type === "prereq") || incoming[0];
        el(body, "", why.a.n.shortTitle + " · " + (why.edge.reason || why.edge.label || "关联知识"), "p");
      }
      if (n.blocks?.length) el(body, "sm-kicker", "概念块");
      (n.blocks || []).forEach((block, i) => {
        const btn = button(body, "sm-link", "", () => openNode(item, block.id));
        el(btn, "", String(i + 1).padStart(2, "0"));
        el(btn, "", block.title);
        icon(btn, "arrow");
      });
      if (n.href || opts.onOpenNode) icon(button(preview, "sm-open", "进入学习", () => openNode(item)), "arrow");
    }
    function select(id) {
      const item = nodes.get(id);
      selected = active = id;
      const rect = item.card.getBoundingClientRect(), bounds = frame.getBoundingClientRect();
      preview.classList.toggle("sm-left", rect.left + rect.width / 2 > bounds.left + bounds.width / 2);
      renderPreview(item);
      preview.setAttribute("aria-hidden", "false");
      preview.classList.add("sm-visible");
      highlight();
      preview.querySelector(".sm-close").focus({ preventScroll: true });
      opts.onSelectNode?.(item.n);
    }
    function closePreview(restore) {
      const prior = nodes.get(selected);
      clearTimeout(openTimer);
      openTimer = null;
      map.classList.remove("sm-enter");
      selected = null;
      if (restore && prior) {
        restoring = true;
        prior.card.focus({ preventScroll: true });
        restoring = false;
      }
      preview.classList.remove("sm-visible");
      preview.setAttribute("aria-hidden", "true");
      if (prior) highlight();
    }

    function focusNode(id, animate = true) {
      const item = nodes.get(id);
      if (!item) return;
      active = id;
      camera.focusRect(item.n, { padding: 22, maxScale: 1.32, animate });
      highlight();
    }
    function focusGroup(id, animate = true) {
      const group = groups.find(g => g.id === id);
      if (group) camera.focusRect(group, { padding: 16, maxScale: 1.18, animate });
    }
    function onKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key;
      if (key === "Escape") closePreview(true);
      else if (key === "+" || key === "=") camera.zoomBy(1.3);
      else if (key === "-") camera.zoomBy(1 / 1.3);
      else if (key === "0") camera.fit();
      else if (stage.contains(event.target) && key.startsWith("Arrow") && nodes.size) {
        const ids = [...nodes.keys()];
        const i = ids.indexOf(event.target.dataset.nodeId || active);
        const step = key === "ArrowRight" || key === "ArrowDown" ? 1 : -1;
        const next = ids[i === -1 ? 0 : (i + step + ids.length) % ids.length];
        hovered = null;
        nodes.get(next).card.focus({ preventScroll: true });
      } else return; // 原生 button 的 Enter 与空格触发 click
      event.preventDefault();
      event.stopPropagation();
    }
    stage.addEventListener("focusin", event => {
      const btn = event.target;
      if (restoring || !btn.matches(":focus-visible")) return;
      const group = btn.closest(".sm-group");
      if (group) focusGroup(group.dataset.groupId);
      if (btn.matches(".sm-exam")) {
        const exam = graphData.exams.find(e => e.href === btn.getAttribute("href"));
        if (exam) camera.focusRect(exam, { maxScale: 1.1 });
      }
      if (!btn.dataset.nodeId) return;
      keyboard = btn.dataset.nodeId;
      if (selected && selected !== keyboard) closePreview(false);
      const rect = btn.getBoundingClientRect(), bounds = stage.getBoundingClientRect();
      if (rect.left < bounds.left || rect.right > bounds.right || rect.top < bounds.top ||
          rect.bottom > bounds.bottom || camera.getState().scale < .62) focusNode(keyboard);
      else highlight();
    });
    stage.addEventListener("focusout", () => {
      if (keyboard) {
        keyboard = null;
        highlight();
      }
    });
    stage.addEventListener("click", e => {
      if (!e.target.closest("button,a")) {
        active = null;
        closePreview(false);
        highlight();
      }
    });
    map.addEventListener("keydown", onKey);

    function moveMini(e) {
      const r = mini.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width * width;
      const y = (e.clientY - r.top) / r.height * height;
      camera.focusPoint(clamp(x, 0, width), clamp(y, 0, height), null, false);
    }
    mini.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      miniDrag = e.pointerId;
      mini.setPointerCapture(miniDrag);
      moveMini(e);
    });
    mini.addEventListener("pointermove", e => { if (miniDrag === e.pointerId) moveMini(e); });
    mini.addEventListener("lostpointercapture", () => { miniDrag = null; });

    // 平滑推镜期间从实际合成矩阵同步小地图。新手势从当前画面接管，无需更改旧相机用户。
    function visibleState() {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(world).transform);
      return { scale: matrix.a * Number(world.style.getPropertyValue("--pz-ss")), tx: matrix.e, ty: matrix.f };
    }
    function interrupt() {
      if (cameraFrame) camera.setState(visibleState(), false);
    }
    stage.addEventListener("pointerdown", interrupt, true);
    stage.addEventListener("wheel", interrupt, { capture: true, passive: true });
    function onCamera(scale, tx, ty) {
      cancelAnimationFrame(cameraFrame);
      cameraFrame = null;
      if (world.classList.contains("is-anim")) {
        const until = performance.now() + 500;
        function follow() {
          const s = visibleState();
          if (performance.now() < until && (Math.abs(s.scale - scale) > .0001 ||
              Math.abs(s.tx - tx) > .05 || Math.abs(s.ty - ty) > .05)) {
            syncView(s.scale, s.tx, s.ty);
            cameraFrame = requestAnimationFrame(follow);
          } else {
            cameraFrame = null;
            syncView(scale, tx, ty);
          }
        }
        cameraFrame = requestAnimationFrame(follow);
      } else syncView(scale, tx, ty);
      opts.onCameraChange?.({ scale, tx, ty });
    }

    // 相机回调只改固定数量的视口属性，LOD 在回退方向保留 0.04 滞回区。
    function syncView(scale, tx, ty) {
      const vw = stage.clientWidth, vh = stage.clientHeight;
      const next = scale >= (lod === 2 ? 1.01 : 1.05) ? 2 : scale >= (lod ? .58 : .62) ? 1 : 0;
      if (next !== lod) {
        lod = next;
        map.dataset.lod = String(lod);
      }
      world.classList.toggle("sm-overview", scale < .34);
      if (scale < .34) world.style.setProperty("--sm-caption", Math.min(9, .75 / scale) + "em");
      const unit = 15 + scale * 9;
      dots.style.backgroundSize = unit + "px " + unit + "px," + unit * 4 + "px " + unit * 4 + "px";
      dots.style.backgroundPosition = tx * .36 + "px " + ty * .36 + "px," + tx * .6 + "px " + ty * .6 + "px";
      const text = Math.round(scale * 100) + "%";
      if (scaleText.textContent !== text) scaleText.textContent = text;
      const x = clamp(-tx / scale, 0, width), y = clamp(-ty / scale, 0, height);
      viewport.setAttribute("x", x);
      viewport.setAttribute("y", y);
      viewport.setAttribute("width", clamp((vw - tx) / scale, x, width) - x);
      viewport.setAttribute("height", clamp((vh - ty) / scale, y, height) - y);
    }

    setOverlay(opts.overlay || graphData.userOverlay);
    setExamFilter(scope);
    camera = window.__labPanZoom(stage, world, {
      natW: width, natH: height, minScale: .02, maxScale: 2.8, maxFitScale: 1.2, pad: 16, onChange: onCamera,
    });
    if (nodes.has(active)) focusNode(active, false);
    else if (camera.getState().scale < .4 && nodes.size) {
      const first = nodes.values().next().value.n;
      const group = groups.find(g => g.id === first.groupId);
      if (group && (stage.clientWidth - 32) / group.w >= .62) focusGroup(group.id, false);
      else camera.focusPoint(Math.max(midX(first), stage.clientWidth / 1.96 - 32), midY(first), .98, false);
    }
    nodes.get(opts.justLitId)?.card.classList.add("sm-pulse");

    const controller = {
      updateMastery, setFog, setExamFilter, setOverlay, focusNode, focusGroup,
      highlightPath(nodeIds) {
        pathIds = Array.from(nodeIds || []).filter(id => nodes.has(id));
        highlight();
      },
      fit: camera.fit, getCameraState: camera.getState,
      restoreCameraState(state) { camera.setState(state, false); },
      destroy() {
        clearTimeout(openTimer);
        cancelAnimationFrame(cameraFrame);
        camera.destroy();
        map.remove();
        if (instances.get(hostEl) === controller) instances.delete(hostEl);
      },
    };
    instances.set(hostEl, controller);
    return controller;
  }
  window.__labSkillMap = { mount };
}
export const SKILL_MAP_JS = `(${installSkillMap.toString()})();`;
