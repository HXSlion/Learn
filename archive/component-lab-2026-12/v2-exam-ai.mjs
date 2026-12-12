import fs from "node:fs";
import path from "node:path";
import { IC, K, ROOT, rich, shell } from "./shared.mjs";

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/* 精确复刻 src/ask.mjs 的行内与块级渲染，确保 100% 还原主站省流卡与红笔/荧光原对话 */
function askInline(t) {
  let out = String(t || "");
  const bag = [];
  const stash = (html) => {
    bag.push(html);
    return "\u0000" + (bag.length - 1) + "\u0000";
  };
  out = out.replace(/\$\$([\s\S]+?)\$\$/g, (_, x) => stash(K(x.trim(), true)));
  out = out.replace(/\$([^$]+?)\$/g, (_, x) => stash(K(x.trim(), false)));
  out = out.replace(/`([^`]+?)`/g, (_, x) => stash("<code>" + esc(x) + "</code>"));
  out = esc(out);
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/==(.+?)==/gs, '<span class="xa-hi">$1</span>');
  out = out.replace(/\^\^(.+?)\^\^/gs, '<span class="xa-under-d">$1</span>');
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => bag[Number(i)]);
  return out;
}

function askMd(src) {
  const blocks = String(src || "")
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
  return blocks
    .map((b) => {
      if (/^\$\$[\s\S]+\$\$$/.test(b)) return '<div class="fx">' + K(b.slice(2, -2).trim(), true) + "</div>";
      if (/^###?\s+/.test(b)) return '<h4 class="md-h4">' + askInline(b.replace(/^###?\s+/, "")) + "</h4>";
      if (/^>\s+/.test(b)) {
        const body = b
          .split("\n")
          .map((l) => l.replace(/^>\s?/, ""))
          .join("\n");
        return '<blockquote class="xa-bar">' + askInline(body) + "</blockquote>";
      }
      if (/^(-{3,}|\*{3,})$/.test(b)) return '<hr class="xa-rule" />';
      const lines = b.split("\n");
      if (lines.every((l) => /^\s*[-*]\s+/.test(l)))
        return '<ul class="md-ul">' + lines.map((l) => "<li>" + askInline(l.replace(/^\s*[-*]\s+/, "")) + "</li>").join("") + "</ul>";
      if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l)))
        return '<ol class="md-ol">' + lines.map((l) => "<li>" + askInline(l.replace(/^\s*\d+[.)]\s+/, "")) + "</li>").join("") + "</ol>";
      return "<p>" + askInline(b).replace(/\n/g, "<br>") + "</p>";
    })
    .join("\n");
}

function renderAskCardHtml(c, idx, pinId) {
  const long = c.long ? " long" : "";
  const k = c.k ? '<div class="klbl">' + esc(c.k) + "</div>" : "";
  const t = c.t ? "<h3>" + askInline(c.t) + "</h3>" : "";
  const body = c.d ? askMd(c.d) : "";
  const no = '<div class="kno">' + (idx + 1) + "</div>";
  const pinBtn =
    '<div class="kcard-foot"><button type="button" class="kcard-pin" data-pin-id="' +
    esc(pinId) +
    '">'+IC("pin")+' 钉回原文旁注</button></div>';

  switch (c.type) {
    case "formula":
      return (
        '<article class="kcard kcard-fx' +
        long +
        '">' +
        no +
        k +
        t +
        '<div class="fx">' +
        K(c.latex || "", true) +
        "</div>" +
        body +
        pinBtn +
        "</article>"
      );
    case "eq":
      return (
        '<article class="kcard kcard-eq' +
        long +
        '">' +
        no +
        k +
        t +
        '<div class="fx xa-eq" data-no="' +
        esc(c.no || "(" + (idx + 1) + ")") +
        '">' +
        K(c.latex || "", true) +
        "</div>" +
        body +
        pinBtn +
        "</article>"
      );
    case "quote":
      return '<article class="xa-theorem kcard-quote' + long + '">' + no + k + t + body + pinBtn + "</article>";
    case "warn":
      return '<article class="kcard kcard-warn' + long + '">' + no + k + t + body + pinBtn + "</article>";
    case "note":
      return (
        '<article class="kcard kcard-note' +
        long +
        '">' +
        no +
        k +
        t +
        body +
        pinBtn +
        '<span class="xa-tape xa-tape--tl"></span></article>'
      );
    case "grid":
      return (
        '<article class="kcard kcard-grid' +
        long +
        '">' +
        no +
        k +
        t +
        '<div class="xa-grid"><div class="xa-grid-in">' +
        body +
        "</div></div>" +
        pinBtn +
        "</article>"
      );
    default:
      return '<article class="kcard' + long + '">' + no + k + t + body + pinBtn + "</article>";
  }
}

/* ══════════════════════════════════════════════════════════════
   案例 08：考前冲刺与刷题训练中心（按功能整合旧 08 + 旧 11）
   ══════════════════════════════════════════════════════════════ */
export function buildCase8ExamArena() {
  const extraCss = `
.arena-nav-bar{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:12px 16px;box-shadow:var(--shadow);margin-bottom:24px;
}
.arena-tabs{
  display:inline-flex;padding:4px;gap:4px;flex-wrap:wrap;
  border:2px solid var(--line);border-radius:14px;background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:10px;
}
.xa-night .arena-tabs{--thumb-bg:var(--accent-deep)}
.arena-tabs button{
  border:0;border-radius:10px;background:transparent;
  color:var(--ink2);font:800 13.5px/1.2 var(--sans);padding:9px 15px;cursor:pointer;
  display:inline-flex;align-items:center;gap:7px;transition:color var(--dur-fast);
}
.arena-tabs button.is-on{color:var(--on-accent)}
.arena-badge{
  display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;
  padding:0 5px;border-radius:999px;font:800 11px var(--sans);
  background:var(--primary-bg);color:var(--primary-ink);border:1.5px solid var(--line);
}
.arena-tabs button.is-on .arena-badge{background:rgba(255,255,255,.22);color:var(--on-accent);border-color:rgba(255,255,255,.55)}

.arena-pane{display:none}
.arena-pane.is-on{display:block;animation:lab-pop-in 260ms var(--ease-spring) both}

/* ── 通用区块壳 ── */
.ar-sec{
  background:var(--lab-surface);border:2px solid var(--line);border-radius:var(--r-lg);
  box-shadow:var(--shadow);padding:22px 24px;margin-bottom:24px;
}
.ar-sec-hd{
  display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;
  margin-bottom:16px;
}
.ar-sec-hd h2{margin:0;font:800 20px/1.3 var(--round);color:var(--ink)}

/* ── Step 1: 整章总览墙 + 易混拆雷 ── */
.wall-seg{
  display:inline-flex;padding:3px;gap:2px;flex-wrap:wrap;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  --thumb-bg:var(--accent);--thumb-r:8px;
}
.xa-night .wall-seg{--thumb-bg:var(--accent-deep)}
.wall-seg button{
  border:0;border-radius:8px;background:transparent;color:var(--ink2);
  font:800 12.5px var(--sans);padding:6px 12px;cursor:pointer;
}
.wall-seg button.is-on{color:var(--on-accent)}

.wall-grid{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px;
}
.wall-card{
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  padding:15px 16px;display:flex;flex-direction:column;gap:8px;
  transition:transform var(--dur-spring) var(--ease-spring),box-shadow var(--dur-fast);
}
.wall-card:hover{transform:translate(-1px,-2px);box-shadow:3px 4px 0 var(--line)}
.wall-card.is-hidden{display:none}
.wall-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wall-sec{font:800 11.5px var(--sans);padding:2px 8px;border-radius:999px;border:1.5px solid var(--line);background:var(--lab-surface);color:var(--accent)}
.wall-card h3{margin:0;font:800 16px/1.3 var(--round);color:var(--ink)}
.wall-fx{background:var(--lab-surface);border:1.5px solid var(--lab-border-soft);border-radius:10px;padding:7px 10px;overflow-x:auto}
.wall-pit{font-size:13px;line-height:1.65;color:var(--xa-mark);background:var(--primary-bg);border-radius:8px;padding:7px 9px}
.xa-night .wall-pit{background:rgba(246,193,119,.1);color:#F6C177}
.wall-sig{font-size:13px;line-height:1.65;color:var(--ink2)}

.buster-grid{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;
}
.buster-col{
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  padding:15px 16px;display:flex;flex-direction:column;gap:9px;
}
.buster-col h4{margin:0;font:800 15px var(--round);color:var(--accent)}
.buster-fx{
  background:var(--lab-surface);border:1.5px solid var(--line);border-radius:10px;
  padding:10px 8px;text-align:center;overflow-x:auto;
}
.buster-col p{margin:0;font-size:13.5px;line-height:1.7;color:var(--ink2)}
.buster-diff{
  margin-top:auto;padding-top:8px;border-top:1.5px dashed var(--lab-border-soft);
  font:800 12.5px/1.55 var(--sans);color:var(--ink);
}

/* ── Step 2: 决策树 + 5秒闪电判型 ── */
.dt-wrap{
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:18px;align-items:stretch;
}
.dt-box{
  background:var(--lab-surface-2);border:2px solid var(--line);border-radius:14px;
  padding:16px 18px;display:flex;flex-direction:column;gap:12px;
}
.dt-q{font:800 15.5px/1.45 var(--round);color:var(--ink)}
.dt-opts{display:flex;flex-direction:column;gap:8px}
.dt-opt{
  text-align:left;padding:10px 13px;border:2px solid var(--line);border-radius:11px;
  background:var(--lab-surface);color:var(--ink);font:700 13.5px/1.45 var(--sans);
  cursor:pointer;box-shadow:2px 2px 0 var(--line);
  transition:transform var(--dur-fast),background var(--dur-fast);
}
.dt-opt:hover{background:var(--primary-bg);transform:translate(-1px,-1px)}
.dt-result{
  background:var(--lab-surface);border:2px dashed var(--accent);border-radius:14px;
  padding:18px 20px;display:flex;flex-direction:column;justify-content:center;gap:10px;
}
.dt-res-tag{
  display:inline-flex;align-self:flex-start;padding:3px 10px;border-radius:999px;
  background:var(--accent);color:var(--on-accent);font:800 12px var(--sans);
}
.xa-night .dt-res-tag{background:var(--accent-deep)}

.sprint-head{
  display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;
  margin-bottom:14px;
}
.sprint-stats{display:flex;gap:10px;flex-wrap:wrap;font:800 13px var(--sans);color:var(--ink2)}
.sprint-stats b{color:var(--ink);font-variant-numeric:tabular-nums}
.sprint-bar{
  height:9px;border:2px solid var(--line);border-radius:999px;overflow:hidden;
  background:var(--lab-surface-2);margin-bottom:16px;
}
.sprint-bar i{
  display:block;height:100%;width:100%;background:var(--accent);
  transition:width 100ms linear,background 200ms;
}
.sprint-bar.is-hot i{background:var(--xa-mark)}
.sprint-stage{
  min-height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;
  border:2px dashed var(--lab-border-soft);border-radius:14px;background:var(--lab-surface-2);
  padding:18px 16px;margin-bottom:16px;text-align:center;
}
.sprint-stage .katex-display{margin:0}
.sprint-tag{font:800 12px var(--sans);color:var(--ink2);letter-spacing:.08em}
.sprint-choices{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;
}
.sprint-btn{
  padding:12px 14px;border:2px solid var(--line);border-radius:12px;
  background:var(--lab-surface);color:var(--ink);font:800 14px/1.35 var(--sans);
  cursor:pointer;box-shadow:3px 3px 0 var(--line);text-align:left;
  transition:transform var(--dur-fast),background var(--dur-fast),border-color var(--dur-fast);
}
.sprint-btn:hover:not(:disabled){background:var(--primary-bg);transform:translate(-1px,-1px)}
.sprint-btn.is-right{background:#E2F4EE;border-color:#15776F;color:#0E4A45}
.xa-night .sprint-btn.is-right{background:#1F3A36;border-color:#5DC2B5;color:#CBEAE5}
.sprint-btn.is-wrong{background:#FDEAE6;border-color:#B5322A;color:#7A1F1A;animation:lab-shake 340ms ease}
.xa-night .sprint-btn.is-wrong{background:#3E232A;border-color:#EB6F92;color:#F8C5D3}
@keyframes lab-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}65%{transform:translateX(6px)}}
.sprint-fb{
  margin-top:14px;padding:12px 15px;border-radius:12px;
  background:var(--lab-surface-2);border:1.5px solid var(--lab-border-soft);
  font-size:14px;line-height:1.75;color:var(--ink2);display:none;
}
.sprint-fb.on{display:block;animation:lab-pop-in 240ms var(--ease-spring) both}
.sprint-fb b{color:var(--ink)}

/* ── Step 3: 薄弱闭环 + 考前安检 ── */
.weak-list{
  display:flex;flex-direction:column;gap:10px;
  max-height:330px;overflow-y:auto;scrollbar-width:thin;padding:6px 8px 10px 6px;
}
.weak-item{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  padding:13px 16px;border:2px solid var(--line);border-radius:13px;
  background:var(--lab-surface-2);
}
.weak-item.is-fresh{background:var(--primary-bg)}
.weak-meta{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
.weak-meta b{font:800 14.5px var(--round);color:var(--ink)}
.weak-meta small{font-size:13px;color:var(--ink2);line-height:1.55}

.ck-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:10px}
.ck-item{
  display:flex;align-items:flex-start;gap:10px;padding:12px 14px;
  border:2px solid var(--line);border-radius:12px;background:var(--lab-surface-2);
  cursor:pointer;transition:background var(--dur-fast),transform var(--dur-fast);
}
.ck-item:hover{background:var(--primary-bg)}
.ck-item input{width:18px;height:18px;margin-top:2px;accent-color:var(--accent);flex:0 0 auto;cursor:pointer}
.ck-item.is-done{opacity:.58;background:var(--lab-surface);border-style:dashed}
.ck-item.is-done span{color:var(--ink2)}
.ck-prog{
  height:10px;border:2px solid var(--line);border-radius:999px;overflow:hidden;
  background:var(--lab-surface-2);margin-bottom:14px;
}
.ck-prog i{display:block;height:100%;width:0;background:var(--accent);transition:width 320ms var(--ease-spring)}

@media (max-width:860px){
  .buster-grid,.dt-wrap,.sprint-choices{grid-template-columns:minmax(0,1fr)}
}
`;

  const wallData = [
    { sec: "7.1", name: "分部积分", fx: "\\int u\\,dv = uv - \\int v\\,du", pit: rich("定积分忘了给 $\\big[uv\\big]_a^b$ 代上下限，或把循环型误当死循环"), sig: rich("异类乘积（$x e^x$、$x\\ln x$）、单因子反三角或对数"), tags: "formula pit sig" },
    { sec: "7.2", name: "三角积分", fx: "\\sin^2 x = \\frac{1-\\cos 2x}{2}", pit: rich("全偶次忘降幂；$\\int\\sec^3 x\\,dx$ 忘记必须用分部积分"), sig: rich("奇次拆 $1$ 个留作 $du$；$\\tan/\\sec$ 组看 $\\sec$ 偶次或 $\\tan$ 奇次"), tags: "formula pit sig" },
    { sec: "7.3", name: "三角代换", fx: "\\sqrt{a^2-x^2} \\Rightarrow x=a\\sin\\theta", pit: rich("算完 $\\theta$ 忘记画直角三角形代回 $x$，或定积分忘换上下限"), sig: rich("出现 $\\sqrt{a^2-x^2}$、$\\sqrt{a^2+x^2}$、$\\sqrt{x^2-a^2}$"), tags: "formula pit sig" },
    { sec: "7.4", name: "部分分式", fx: "\\frac{P(x)}{Q(x)} = \\sum \\frac{A_i}{(x-r)^k} + \\frac{Bx+C}{x^2+px+q}", pit: rich("$\\deg P \\ge \\deg Q$ 时未先做多项式长除；重根少写低次项"), sig: rich("有理函数 $\\frac{P(x)}{Q(x)}$；二次不可约先配凑对数再配方 $\\arctan$"), tags: "formula pit sig" },
    { sec: "7.5", name: "积分策略总览", fx: "\\text{化简} \\to \\text{换元} \\to \\text{分型} \\to \\text{再试}", pit: rich("没先拆分子就硬套三角代换，把 3 行题写成 2 页"), sig: rich("所有积分混考的总调度顺序，永远先看能否直接凑微分 $du$"), tags: "sig pit" },
    { sec: "7.8", name: "反常积分", fx: "\\int_1^\\infty \\frac{dx}{x^p}\\text{ 收敛} \\iff p>1", pit: rich("忽略区间内部隐藏奇点（如 $\\int_{-1}^{1}\\frac{dx}{x^2}$），直接套 FTC 算成负数"), sig: rich("积分限含 $\\infty$ 或被积函数在端点/内部无界；先改极限再比较"), tags: "formula pit sig" },
  ];

  const busters = {
    frac: [
      { title: "类型 A · 线性分子凑对数", fx: K("\\int \\frac{x}{x^2+1}\\,dx", true), desc: rich("分子正好是分母导数 $2x$ 的常数倍，直接令 $u = x^2+1$。"), diff: rich("秒杀信号：分母导数就在分子上 $\\Rightarrow \\frac{1}{2}\\ln(x^2+1)+C$") },
      { title: "类型 B · 常数分子走 arctan", fx: K("\\int \\frac{1}{x^2+1}\\,dx", true), desc: rich("分母是平方和且分子无 $x$，直接出反三角 $\\arctan x$。"), diff: rich("秒杀信号：$\\frac{1}{x^2+a^2} \\Rightarrow \\frac{1}{a}\\arctan\\!\\left(\\frac{x}{a}\\right)+C$") },
      { title: "类型 C · 差平方走部分分式", fx: K("\\int \\frac{1}{x^2-1}\\,dx", true), desc: rich("分母可拆为 $(x-1)(x+1)$，必须裂项成两个 $\\ln$ 相减。"), diff: rich("秒杀信号：$x^2-a^2$ 可因式分解 $\\Rightarrow \\frac{1}{2}\\ln\\left|\\frac{x-1}{x+1}\\right|+C$") },
    ],
    improp: [
      { title: rich("类型 I · 无穷远看 $p > 1$"), fx: K("\\int_1^{\\infty} \\frac{dx}{x^p}", true), desc: rich("尾巴衰减要够快才收敛：$p > 1$ 收敛，$p \\le 1$ 发散。"), diff: rich("口诀：大头（$\\infty$）怕慢，$p$ 越大越收敛（$p > 1$）") },
      { title: rich("类型 II · 原点奇点看 $p < 1$"), fx: K("\\int_0^1 \\frac{dx}{x^p}", true), desc: rich("靠近 $0$ 的尖峰不能太陡：$p < 1$ 收敛，$p \\ge 1$ 发散。"), diff: rich("口诀：尖峰（$0$）怕陡，$p$ 越小越收敛（$p < 1$）") },
      { title: "内部奇点 · 必须拦腰切两半", fx: K("\\int_{-1}^{1} \\frac{dx}{x^2}", true), desc: rich("$x = 0$ 在区间内部无界！拆成 $\\int_{-1}^0 + \\int_0^1$，只要一半发散就全发散。"), diff: rich("头号考场杀手：直接套牛顿-莱布尼茨会错误算出 $-2$！") },
    ],
    ode: [
      { title: "§9.3 可分离变量", fx: K("\\frac{dy}{dx} = g(x)\\,h(y)", true), desc: rich("把所有 $y$ 移到左边、$x$ 移到右边，两边各自积分。"), diff: rich("别忘单独检查使 $h(y)=0$ 的常数平衡解！") },
      { title: "§9.5 一阶线性 ODE", fx: K("y' + P(x)y = Q(x)", true), desc: rich("先化成标准型，乘积分因子 $I(x) = e^{\\int P(x)\\,dx}$ 配成乘积导数。"), diff: rich("别忘先除以 $y'$ 前面的系数，否则 $P(x)$ 全错！") },
      { title: "§9.4 逻辑斯蒂模型", fx: K("\\frac{dP}{dt} = kP\\!\\left(1-\\frac{P}{M}\\right)", true), desc: rich("S 型饱和增长，承载上限 $M$，拐点必在 $P = M/2$。"), diff: rich("拐点在半载 $M/2$ 处增长最快，无需重推直接写通解！") },
    ],
  };

  const dtData = {
    root: {
      q: "第 1 步：扫一眼被积函数，最显眼的特征是什么？",
      opts: [
        { label: rich("有两类不同函数相乘（如 $x e^x$、$x\\ln x$、$e^x\\sin x$）"), next: "prod" },
        { label: rich("出现二次根式 $\\sqrt{a^2\\pm x^2}$ 或 $\\sqrt{x^2-a^2}$"), next: "rad" },
        { label: rich("是有理分式 $\\frac{P(x)}{Q(x)}$"), next: "rat" },
        { label: rich("上下限含 $\\infty$ 或区间内分母会归 $0$"), next: "imp" },
      ],
    },
    prod: {
      q: "第 2 步：某一部分的导数是否正好在外面？",
      opts: [
        { label: rich("是！内层导数就在外面（如 $x\\,e^{x^2}$）"), res: { tag: "§5.5 凑微分换元", title: rich("直接设 $u$ 为内层函数，10 秒秒杀"), tip: "永远先试凑微分，不要一看到乘积就盲目上分部积分！" } },
        { label: rich("不是，两类函数各自独立（如 $x\\ln x$ 或 $e^x\\sin x$）"), res: { tag: "§7.1 分部积分", title: rich("按 LIATE 顺口溜选 $u$，另一项给 $dv$"), tip: rich("记住单因子 $\\ln x$ / $\\arctan x$ 令 $dv=dx$；指数$\\times$三角连续分部两次移项。") } },
      ],
    },
    rad: {
      q: rich("第 2 步：根号外面有没有 $x$ 可以凑 $du = \\pm 2x\\,dx$？"),
      opts: [
        { label: rich("有奇数次 $x$ 在外面（如 $\\frac{x}{\\sqrt{9-x^2}}$）"), res: { tag: rich("§5.5 直接换元 $u = a^2\\pm x^2$"), title: rich("千万别急着三角代换，直接令 $u = 9-x^2$"), tip: "能代数换元解决的，步骤只有三角代换的三分之一。" } },
        { label: rich("外面没有 $x$（或 $x^2$ 在分母上）"), res: { tag: "§7.3 三角代换", title: rich("$a^2-x^2\\to a\\sin\\theta$ · $a^2+x^2\\to a\\tan\\theta$ · $x^2-a^2\\to a\\sec\\theta$"), tip: rich("算完别忘画直角三角形还原回 $x$，定积分直接换 $\\theta$ 上下限更省事！") } },
      ],
    },
    rat: {
      q: "第 2 步：比较分子和分母的最高次幂",
      opts: [
        { label: rich("分子次数 $\\ge$ 分母次数（假分式）"), res: { tag: "§7.4 先多项式长除", title: "必须先长除拆成「多项式 + 真分式」再裂项", tip: rich("这是 7.4 最常见失分点：假分式直接设 $\\frac{A}{x-r}$ 必然无解或错解！") } },
        { label: rich("分子次数 $<$ 分母次数（真分式）"), res: { tag: "§7.4 因式分解 + 部分分式", title: rich("一次因子配 $\\frac{A}{x-r}$，不可约二次配 $\\frac{Bx+C}{x^2+px+q}$"), tip: rich("算二次分母前先看能否拆出分母导数凑 $\\ln$，剩下常数配 $\\arctan$。") } },
      ],
    },
    imp: {
      q: "第 2 步：奇点在哪儿？",
      opts: [
        { label: rich("在无穷远（$+\\infty$ 或 $-\\infty$）"), res: { tag: "§7.8 第一类反常积分", title: rich("写成 $\\lim_{t\\to\\infty}$，或用比较判别法对齐 $\\frac{1}{x^p}$（$p>1$ 收敛）"), tip: rich("别忘若上下限都是无穷（$-\\infty$ 到 $+\\infty$），必须从 $0$ 拆成两段分别收敛！") } },
        { label: rich("在端点或区间内部（分母为 $0$）"), res: { tag: "§7.8 第二类反常积分", title: rich("在奇点处切开写成单侧极限，对齐 $\\frac{1}{x^p}$（$p<1$ 收敛）"), tip: "两段里只要有一段发散，整个积分直接判发散，不能正负抵消！" } },
      ],
    },
  };

  const sprintData = [
    { id: "sp1", sec: "§7.1", tex: "\\int x\\ln x\\,dx", ansIdx: 1, opts: ["直接凑微分换元", "分部积分（LIATE 选 $u=\\ln x$）", "三角代换", "部分分式裂项"], exp: "对数 $\\times$ 幂函数，按 LIATE 对数优先做 $u$，$dv = x\\,dx$。" },
    { id: "sp2", sec: "§7.3", tex: "\\int \\frac{dx}{x^2\\sqrt{9-x^2}}", ansIdx: 2, opts: ["部分分式", "分部积分", "三角代换 $x = 3\\sin\\theta$", "令 $u = 9-x^2$ 凑微分"], exp: "出现 $\\sqrt{a^2-x^2}$ 且分子没有 $x$ 可凑微分，果断 $x = 3\\sin\\theta$。" },
    { id: "sp3", sec: "§7.4", tex: "\\int \\frac{x^3+2}{x^2-1}\\,dx", ansIdx: 1, opts: ["直接裂项 $\\frac{A}{x-1}+\\frac{B}{x+1}$", "先多项式长除，再部分分式", "三角代换 $x = \\sec\\theta$", "分部积分"], exp: "分子次数 $3 \\ge$ 分母次数 $2$，必须先长除成真分式！" },
    { id: "sp4", sec: "§7.8", tex: "\\int_{-1}^{2} \\frac{dx}{x^3}", ansIdx: 2, opts: ["直接套 FTC 算 $\\big[-\\frac{1}{2x^2}\\big]_{-1}^2$", "分部积分", "内部奇点 $x=0$ 拆两段判发散", "凑微分换元"], exp: "$x = 0 \\in [-1, 2]$ 是隐藏无界奇点，$p = 3 \\ge 1$ 直接发散！" },
    { id: "sp5", sec: "§9.5", tex: "x\\,y' + 2y = \\sin x", ansIdx: 1, opts: ["分离变量两边积分", "先同除 $x$，再求积分因子 $I(x)=x^2$", "直接令 $I(x)=e^{2x}$", "套逻辑斯蒂公式"], exp: "必须先化标准型 $y' + \\frac{2}{x}y = \\frac{\\sin x}{x}$，积分因子 $I(x)=e^{\\int\\frac{2}{x}dx}=x^2$。" },
    { id: "sp6", sec: "§7.2", tex: "\\int \\sin^3 x\\cos^4 x\\,dx", ansIdx: 1, opts: ["全用半角公式降幂", "拆一个 $\\sin x$ 留给 $du$，令 $u=\\cos x$", "分部积分递推", "三角代换"], exp: "$\\sin$ 是奇次幂！留一个 $\\sin x\\,dx = -d(\\cos x)$，剩下 $\\sin^2 x$ 变 $1-u^2$。" },
    { id: "sp7", sec: "§7.1", tex: "\\int e^x\\cos x\\,dx", ansIdx: 2, opts: ["凑微分 $u=\\cos x$", "三角代换", "连续分部两次触发循环移项", "有理函数裂项"], exp: "指数 $\\times$ 三角不会降阶，连续做两次同方向分部积分即可移项解出 $I$。" },
    { id: "sp8", sec: "§7.5", tex: "\\int \\frac{x}{x^2+4}\\,dx", ansIdx: 2, opts: ["三角代换 $x = 2\\tan\\theta$", "部分分式", "直接凑微分 $u = x^2+4$ 出 $\\ln$", "分部积分"], exp: "别被平方和骗去三角代换！分子正好有 $x$，$\\frac{1}{2}\\ln(x^2+4)+C$ 一行秒杀。" },
  ].map((q) => ({
    ...q,
    html: K(q.tex, true),
    optsHtml: q.opts.map((o) => rich(o)),
    ansHtml: rich(q.opts[q.ansIdx]),
    expHtml: rich(q.exp),
  }));

  const defaultWeakSeed = [
    { id: "sp4", sec: "§7.8", reason: rich("内部奇点 $x=0$ 隐藏在积分区间内，直接套 FTC 易翻车"), ans: rich("内部奇点 $x=0$ 拆两段判发散"), fresh: false },
    { id: "sp5", sec: "§9.5", reason: rich("求积分因子前忘记先把 $y'$ 系数化为 $1$"), ans: rich("先同除 $x$，再求积分因子 $I(x)=x^2$"), fresh: false },
  ];

  const checks = [
    { id: "c1", t: rich("定积分做分部或换元时，检查边界项 $\\big[uv\\big]_a^b$ 与上下限同步替换") },
    { id: "c2", t: rich("有理函数积分先看「$\\deg P \\ge \\deg Q$」，化成真分式再裂项") },
    { id: "c3", t: rich("遇到定积分先扫一眼区间内部有无使分母为 $0$ 的隐藏奇点（§7.8 陷阱）") },
    { id: "c4", t: rich("一阶线性 ODE 先把 $y'$ 系数化为 $1$，再求积分因子 $I(x) = e^{\\int P(x)\\,dx}$") },
    { id: "c5", t: rich("三角代换最后一步用直角三角形还原回 $x$，不定积分末尾写 $+C$") },
    { id: "c6", t: rich("分离变量解微分方程时，单独检验令 $h(y)=0$ 的常数平衡解是否丢失") },
  ];

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 08 · 考前冲刺与刷题训练中心</h1>
  <p class="lab-sub">按备考复习顺序串联三步闭环：<b>① 整章速览与易混拆雷 → ② 决策树与 5 秒闪电判型 → ③ 错题自动汇入薄弱清单 + 考前清单</b>。</p>
</section>

<div class="arena-nav-bar m-reveal">
  <div class="arena-tabs" id="arena-tabs" data-slide-group role="tablist" aria-label="考前冲刺三阶段">
    <button type="button" class="is-on" data-pane="p-wall" role="tab" aria-selected="true">1. 整章速览与易混拆雷</button>
    <button type="button" data-pane="p-sprint" role="tab" aria-selected="false">2. 决策树与 5 秒判型</button>
    <button type="button" data-pane="p-check" role="tab" aria-selected="false">3. 考前安检与薄弱闭环 <span class="arena-badge" id="weak-badge">2</span></button>
  </div>
  <span style="font:700 12.5px var(--sans);color:var(--ink2)">MATH 105 · 第 7 &amp; 9 章考前闭环</span>
</div>

<!-- ═══ PANE 1: 整章速览 + 易混拆雷 ═══ -->
<div class="arena-pane is-on" id="p-wall">
  <section class="ar-sec">
    <div class="ar-sec-hd">
      <div>
        <div class="lbl" style="margin-bottom:2px">Chapter 7 · 一页通览 7.1–7.8</div>
        <h2>整章高频公式、考场坑与识别信号墙</h2>
      </div>
      <div class="wall-seg" id="wall-seg" data-slide-group>
        <button type="button" class="is-on" data-wf="all">全部维度</button>
        <button type="button" data-wf="formula">只看核心公式</button>
        <button type="button" data-wf="pit">只看高频坑</button>
        <button type="button" data-wf="sig">只看识别信号</button>
      </div>
    </div>
    <div class="wall-grid" id="wall-grid">
      ${wallData
        .map(
          (w) => `<article class="wall-card" data-tags="${w.tags}">
            <div class="wall-head">
              <h3>${w.name}</h3>
              <span class="wall-sec">§${w.sec}</span>
            </div>
            <div class="wall-fx" data-part="formula">${K(w.fx)}</div>
            <div class="wall-pit" data-part="pit"><b>易错坑：</b>${w.pit}</div>
            <div class="wall-sig" data-part="sig"><b>识别信号：</b>${w.sig}</div>
          </article>`
        )
        .join("")}
    </div>
  </section>

  <section class="ar-sec">
    <div class="ar-sec-hd">
      <div>
        <div class="lbl" style="margin-bottom:2px">易混题型同屏对照</div>
        <h2>最容易在考场看走眼的「三胞胎」同屏拆雷</h2>
      </div>
      <div class="wall-seg" id="buster-seg" data-slide-group>
        <button type="button" class="is-on" data-bk="frac">分式三胞胎</button>
        <button type="button" data-bk="improp">反常积分反杀</button>
        <button type="button" data-bk="ode">微分方程三兄弟</button>
      </div>
    </div>
    <div class="buster-grid" id="buster-grid"></div>
  </section>
</div>

<!-- ═══ PANE 2: 决策树 + 5 秒闪电判型 ═══ -->
<div class="arena-pane" id="p-sprint">
  <section class="ar-sec">
    <div class="ar-sec-hd">
      <div>
        <div class="lbl" style="margin-bottom:2px">两步交互式诊断树</div>
        <h2>卡壳时先走 2 步诊断：我该拿这道积分怎么办？</h2>
      </div>
      <button type="button" class="lab-btn is-ghost" id="dt-reset">↺ 重新诊断</button>
    </div>
    <div class="dt-wrap">
      <div class="dt-box">
        <div class="dt-q" id="dt-q">第 1 步：扫一眼被积函数，最显眼的特征是什么？</div>
        <div class="dt-opts" id="dt-opts"></div>
      </div>
      <div class="dt-result" id="dt-res">
        <span class="dt-res-tag">等待选择</span>
        <p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)">在左侧点选你看到的特征，系统会按 Stewart §7.5 黄金顺序帮你锁定最优解法与避坑提示。</p>
      </div>
    </div>
  </section>

  <section class="ar-sec">
    <div class="sprint-head">
      <div>
        <div class="lbl" style="margin-bottom:2px">5 秒闪电判型 · 错题自动加入薄弱清单</div>
        <h2 style="margin:0;font-size:20px">5 秒闪电判型冲刺（8 题混考）</h2>
      </div>
      <div class="sprint-stats">
        <span>进度 <b id="sp-idx">1 / 8</b></span>
        <span>连击 <b id="sp-streak">0</b></span>
        <span>答对 <b id="sp-ok">0</b></span>
        <button type="button" class="lab-btn is-accent" id="sp-start">▶ 开始计时</button>
      </div>
    </div>
    <div class="sprint-bar" id="sp-bar"><i id="sp-fill"></i></div>
    <div class="sprint-stage" id="sp-stage">
      <div class="sprint-tag">准备就绪 · 点击「开始计时」进入 5 秒倒数判型</div>
      <div style="font-size:14.5px;color:var(--ink2)">答错或超时的题目会自动写入「3. 考前安检与薄弱闭环」，形成真正刷题闭环。</div>
    </div>
    <div class="sprint-choices" id="sp-choices"></div>
    <div class="sprint-fb" id="sp-fb"></div>
  </section>
</div>

<!-- ═══ PANE 3: 薄弱闭环 + 考前安检 ═══ -->
<div class="arena-pane" id="p-check">
  <section class="ar-sec">
    <div class="ar-sec-hd">
      <div>
        <div class="lbl" style="margin-bottom:2px">来自第 2 步冲刺的自动追踪</div>
        <h2>薄弱题型错题闭环清单</h2>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="lab-btn is-accent" id="go-redrill">${IC("zap")} 回到第 2 步继续冲刺</button>
        <button type="button" class="lab-btn is-ghost" id="clear-weak">清空已掌握项</button>
      </div>
    </div>
    <div class="weak-list" id="weak-list"></div>
  </section>

  <section class="ar-sec">
    <div class="ar-sec-hd">
      <div>
        <div class="lbl" style="margin-bottom:2px">考前清单 · 本地自动保存</div>
        <h2>进考场前 60 秒自检表</h2>
      </div>
      <div style="font:800 13.5px var(--sans);color:var(--accent)" id="ck-stat">已完成 0 / 6</div>
    </div>
    <div class="ck-prog"><i id="ck-bar"></i></div>
    <div class="ck-grid" id="ck-grid">
      ${checks
        .map(
          (c) => `<label class="ck-item" data-ck="${c.id}">
            <input type="checkbox" value="${c.id}">
            <span style="font-size:13.5px;line-height:1.65;color:var(--ink)">${c.t}</span>
          </label>`
        )
        .join("")}
    </div>
  </section>
</div>
`;

  const extraJs = `
(function(){
  /* ── 顶部 3 阶段切换 ── */
  var tabBar=document.getElementById("arena-tabs");
  function switchPane(paneId){
    tabBar.querySelectorAll("button").forEach(function(b){
      var on=b.getAttribute("data-pane")===paneId;
      b.classList.toggle("is-on",on);
      b.setAttribute("aria-selected",on?"true":"false");
      if(on && window.__labSyncSlider) window.__labSyncSlider(b);
    });
    document.querySelectorAll(".arena-pane").forEach(function(p){
      p.classList.toggle("is-on",p.id===paneId);
    });
  }
  tabBar.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-pane]");
    if(b) switchPane(b.getAttribute("data-pane"));
  });

  /* ── Step 1: 整章总览维度切换 ── */
  var wallSeg=document.getElementById("wall-seg");
  var wallGrid=document.getElementById("wall-grid");
  wallSeg.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-wf]");
    if(!b) return;
    var mode=b.getAttribute("data-wf");
    wallSeg.querySelectorAll("button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    var apply=function(){
      wallGrid.querySelectorAll(".wall-card").forEach(function(card){
        ["formula","pit","sig"].forEach(function(part){
          var el=card.querySelector('[data-part="'+part+'"]');
          if(el) el.style.display=(mode==="all"||mode===part)?"":"none";
        });
      });
    };
    if(window.__labFlip) window.__labFlip(wallGrid.querySelectorAll(".wall-card"),apply);
    else apply();
  });

  /* ── Step 1: 易混拆雷 ── */
  var BUSTERS=${JSON.stringify(busters)};
  var bGrid=document.getElementById("buster-grid");
  function renderBuster(key){
    var list=BUSTERS[key]||BUSTERS.frac;
    bGrid.innerHTML=list.map(function(it){
      return '<article class="buster-col"><h4>'+it.title+'</h4><div class="buster-fx">'+it.fx+'</div><p>'+it.desc+'</p><div class="buster-diff">'+it.diff+'</div></article>';
    }).join("");
  }
  document.getElementById("buster-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-bk]");
    if(!b) return;
    document.querySelectorAll("#buster-seg button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    renderBuster(b.getAttribute("data-bk"));
  });
  renderBuster("frac");

  /* ── Step 2: 2 步诊断决策树（全 KaTeX 预渲染） ── */
  var DT=${JSON.stringify(dtData)};
  function showDt(nodeKey){
    var node=DT[nodeKey];
    document.getElementById("dt-q").innerHTML=node.q;
    var optsEl=document.getElementById("dt-opts");
    optsEl.innerHTML=node.opts.map(function(o,idx){
      return '<button type="button" class="dt-opt" data-di="'+idx+'">'+o.label+'</button>';
    }).join("");
    optsEl.onclick=function(e){
      var b=e.target.closest&&e.target.closest("button[data-di]");
      if(!b) return;
      var item=node.opts[Number(b.getAttribute("data-di"))];
      if(item.next){
        showDt(item.next);
      }else if(item.res){
        var r=item.res;
        document.getElementById("dt-res").innerHTML=
          '<span class="dt-res-tag">'+r.tag+'</span>'+
          '<h3 style="margin:0;font:800 18px var(--round);color:var(--ink)">'+r.title+'</h3>'+
          '<p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)"><b>考场叮嘱：</b>'+r.tip+'</p>';
        if(window.__labBurst) window.__labBurst(b,6);
      }
    };
  }
  document.getElementById("dt-reset").addEventListener("click",function(){
    showDt("root");
    document.getElementById("dt-res").innerHTML='<span class="dt-res-tag">等待选择</span><p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink2)">在左侧点选你看到的特征，系统会按 Stewart §7.5 黄金顺序帮你锁定最优解法与避坑提示。</p>';
  });
  showDt("root");

  /* ── Step 2 & 3 联动：薄弱题型状态（全 KaTeX） ── */
  var WEAK_KEY="learn-lab-weak-v3";
  var defaultWeak=${JSON.stringify(defaultWeakSeed)};
  var weakList=[];
  try{
    var savedW=JSON.parse(localStorage.getItem(WEAK_KEY)||"null");
    weakList=Array.isArray(savedW)?savedW:defaultWeak.slice();
  }catch(e){weakList=defaultWeak.slice();}

  function saveWeak(){try{localStorage.setItem(WEAK_KEY,JSON.stringify(weakList));}catch(e){}}
  function renderWeak(){
    document.getElementById("weak-badge").textContent=String(weakList.length);
    var box=document.getElementById("weak-list");
    if(!weakList.length){
      box.innerHTML='<div class="weak-item"><div class="weak-meta"><b>'+window.__labIcon("checkCircle")+' 当前薄弱清单已全部清零！</b><small>可以回第 2 步再刷一轮 5 秒判型检验手感。</small></div></div>';
      return;
    }
    box.innerHTML=weakList.map(function(w,i){
      return '<div class="weak-item'+(w.fresh?" is-fresh":"")+'">'+
        '<div class="weak-meta">'+
          '<b>'+w.sec+' · '+w.ans+(w.fresh?' <span style="color:var(--primary-ink);font-size:12px">（刚刚错题新增）</span>':'')+'</b>'+
          '<small>'+w.reason+'</small>'+
        '</div>'+
        '<button type="button" class="lab-btn is-ghost" data-del-weak="'+i+'">✓ 已掌握移除</button>'+
      '</div>';
    }).join("");
  }
  document.getElementById("weak-list").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-del-weak]");
    if(!b) return;
    weakList.splice(Number(b.getAttribute("data-del-weak")),1);
    saveWeak();renderWeak();
    if(window.__labToast) window.__labToast("已移出薄弱清单 ✓");
  });
  document.getElementById("clear-weak").addEventListener("click",function(){
    weakList=[];saveWeak();renderWeak();
    if(window.__labToast) window.__labToast("薄弱清单已清空");
  });
  document.getElementById("go-redrill").addEventListener("click",function(){
    switchPane("p-sprint");
    startSprint();
  });
  renderWeak();

  /* ── Step 2: 5 秒闪电判型冲刺 ── */
  var Q=${JSON.stringify(sprintData)};
  var qIdx=0, streak=0, okCnt=0, timer=null, leftMs=5000, locked=true;
  var stageEl=document.getElementById("sp-stage");
  var chEl=document.getElementById("sp-choices");
  var fbEl=document.getElementById("sp-fb");
  var fillEl=document.getElementById("sp-fill");
  var barEl=document.getElementById("sp-bar");

  function addWeak(q, why){
    var exists=weakList.some(function(w){return w.id===q.id;});
    if(!exists){
      weakList.unshift({id:q.id,sec:q.sec,ans:q.ansHtml,reason:why+" — "+q.expHtml,fresh:true});
      saveWeak();renderWeak();
    }
  }

  function showQuestion(){
    if(qIdx>=Q.length){
      clearInterval(timer);locked=true;
      stageEl.innerHTML='<div class="sprint-tag">本轮冲刺完成！</div><h3 style="margin:4px 0;font:800 22px var(--round)">答对 '+okCnt+' / '+Q.length+' 题</h3><div style="font-size:14px;color:var(--ink2)">所有错题已自动同步到「3. 考前安检与薄弱闭环」。</div>';
      chEl.innerHTML="";
      fbEl.classList.remove("on");
      fillEl.style.width="100%";barEl.classList.remove("is-hot");
      document.getElementById("sp-start").textContent="↻ 再来一轮";
      return;
    }
    var item=Q[qIdx];
    locked=false;
    document.getElementById("sp-idx").textContent=(qIdx+1)+" / "+Q.length;
    stageEl.innerHTML='<div class="sprint-tag">识别第一招 · '+item.sec+' 考点</div>'+item.html;
    fbEl.classList.remove("on");
    chEl.innerHTML=item.optsHtml.map(function(o,idx){
      return '<button type="button" class="sprint-btn" data-opt="'+idx+'">'+o+'</button>';
    }).join("");
    leftMs=5000;
    fillEl.style.width="100%";
    barEl.classList.remove("is-hot");
    clearInterval(timer);
    timer=setInterval(function(){
      leftMs-=100;
      var pct=Math.max(0,leftMs/5000*100);
      fillEl.style.width=pct+"%";
      barEl.classList.toggle("is-hot",leftMs<=1800);
      if(leftMs<=0){
        clearInterval(timer);
        if(!locked) finishQuestion(null,item,true);
      }
    },100);
  }

  function finishQuestion(btn, item, timedOut){
    locked=true;clearInterval(timer);
    var pickedIdx=btn?Number(btn.getAttribute("data-opt")):-1;
    var right=!timedOut && pickedIdx===item.ansIdx;
    chEl.querySelectorAll("button").forEach(function(b){
      b.disabled=true;
      var oi=Number(b.getAttribute("data-opt"));
      if(oi===item.ansIdx) b.classList.add("is-right");
      else if(b===btn && !right) b.classList.add("is-wrong");
    });
    if(right){
      streak++;okCnt++;
      if(window.__labBurst && btn) window.__labBurst(btn,8);
      fbEl.innerHTML="<b>✓ 秒杀正确！</b> "+item.expHtml+' <button type="button" class="lab-btn is-accent" id="sp-next" style="margin-left:10px;padding:4px 12px">下一题 →</button>';
    }else{
      streak=0;
      addWeak(item, timedOut?"5 秒超时未判出":"判型选错");
      fbEl.innerHTML="<b>"+(timedOut?window.__labIcon("clock")+" 超时了！":"✕ 判型偏差！")+"</b> 正解：<b>"+item.ansHtml+"</b>。"+item.expHtml+"（已自动加入第 3 步薄弱清单）"+' <button type="button" class="lab-btn" id="sp-next" style="margin-left:10px;padding:4px 12px">下一题 →</button>';
    }
    document.getElementById("sp-streak").textContent=String(streak);
    document.getElementById("sp-ok").textContent=String(okCnt);
    fbEl.classList.add("on");
    var nx=document.getElementById("sp-next");
    if(nx) nx.onclick=function(){qIdx++;showQuestion();};
  }

  function startSprint(){
    qIdx=0;streak=0;okCnt=0;
    document.getElementById("sp-streak").textContent="0";
    document.getElementById("sp-ok").textContent="0";
    document.getElementById("sp-start").textContent="↻ 重新开始";
    showQuestion();
  }
  document.getElementById("sp-start").addEventListener("click",startSprint);
  chEl.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-opt]");
    if(!b||locked) return;
    finishQuestion(b,Q[qIdx],false);
  });

  /* ── Step 3: 考前安检表 ── */
  var CK_KEY="learn-lab-ch7-ck";
  var ckState={};
  try{ckState=JSON.parse(localStorage.getItem(CK_KEY)||"{}")||{};}catch(e){}
  function syncCk(triggerEl){
    var items=document.querySelectorAll("#ck-grid .ck-item");
    var done=0;
    items.forEach(function(lbl){
      var id=lbl.getAttribute("data-ck");
      var inp=lbl.querySelector("input");
      inp.checked=!!ckState[id];
      lbl.classList.toggle("is-done",inp.checked);
      if(inp.checked) done++;
    });
    document.getElementById("ck-stat").textContent="已完成 "+done+" / "+items.length;
    document.getElementById("ck-bar").style.width=(done/items.length*100)+"%";
    if(done===items.length && triggerEl && window.__labBurst){
      window.__labBurst(triggerEl,12);
      if(window.__labToast) window.__labToast("全部 6 项考前安检通过！考场稳赢 ✓");
    }
  }
  document.getElementById("ck-grid").addEventListener("change",function(e){
    var inp=e.target;
    if(inp && inp.type==="checkbox"){
      ckState[inp.value]=inp.checked;
      try{localStorage.setItem(CK_KEY,JSON.stringify(ckState));}catch(err){}
      syncCk(inp.parentElement);
    }
  });
  syncCk(null);
})();
`;

  return shell({
    title: "08 考前冲刺与刷题训练中心",
    active: "case-8",
    series: 2,
    body,
    extraCss,
    extraJs,
  });
}

/* ══════════════════════════════════════════════════════════════
   案例 10：真·主站省流卡 + 标注原对话伴读抽屉（修复粗黑边 + Supabase 多模型追问）
   ══════════════════════════════════════════════════════════════ */
export function buildCase10AiCompanion() {
  const rawAsk = JSON.parse(fs.readFileSync(path.join(ROOT, "ask", "7.1-recursion.json"), "utf8"));
  const s0 = rawAsk.sessions[0];

  /* 第二会话：展示真实的多会话切换 */
  const s1 = {
    title: "边界项与 Wallis",
    cards: [
      {
        type: "eq",
        k: "关键简化",
        t: "区间 $[0,\\pi/2]$ 边界项直接归零",
        no: "(W1)",
        latex: "\\left[-\\frac{1}{n}\\sin^{n-1}x\\cos x\\right]_0^{\\pi/2} = 0",
        d: "下限 $x=0$ 时 $\\sin 0 = 0$；上限 $x=\\pi/2$ 时 $\\cos(\\pi/2)=0$，两头同时死掉！",
      },
      {
        type: "note",
        k: "秒记口诀",
        t: "Wallis 公式：偶乘 $\\pi/2$，奇乘 $1$",
        d: "分子从 $n-1$ 隔两步往下乘，分母从 $n$ 隔两步往下乘：**偶数末尾补 $\\pi/2$，奇数末尾补 $1$**。",
      },
    ],
    turns: [
      {
        who: "me",
        text: "为什么到了 $[0, \\pi/2]$ 上，边界项就神奇地变成 0 了？换成 $[0, \\pi]$ 还成立吗？",
      },
      {
        who: "ai",
        tag: "边界检验",
        model: "Claude 3.7 Sonnet",
        text: "^^盯紧边界项里的两个因子^^：$-\\frac{1}{n}\\sin^{n-1}x\\cos x$。\n\n- 代入 $x=0$：$\\sin 0 = 0$，整项为 $0$\n- 代入 $x=\\pi/2$：$\\cos(\\pi/2) = 0$，整项也为 $0$\n- 代入 $x=\\pi$：$\\sin \\pi = 0$，==其实在 $[0,\\pi]$ 上边界项同样为 $0$！== 只是基例 $I_0 = \\pi$、$I_1 = 2$，刚好是 $[0,\\pi/2]$ 的两倍（对称性）。",
      },
    ],
  };

  const sessionPayload = [s0, s1].map((sess, sIdx) => ({
    title: sess.title,
    cards: sess.cards.map((c, cIdx) => ({
      id: `s${sIdx}-c${cIdx}`,
      pinTitle: c.t ? c.t.replace(/\$[^$]+\$/g, "").trim() || c.k : c.k || "省流要点",
      pinSummary: (c.k ? c.k + " · " : "") + String(c.t || "").replace(/\$/g, ""),
      html: renderAskCardHtml(c, cIdx, `s${sIdx}-c${cIdx}`),
    })),
    turns: sess.turns.map((t) => ({
      who: t.who,
      tag: t.tag || "",
      model: t.model || (t.who === "ai" ? "DeepSeek-R1" : ""),
      html: askMd(t.text),
    })),
  }));

  /* 预设流式追问回复（含真实 KaTeX、.xa-hi 荧光与 .xa-under-d 红笔下划线 + 可提炼为省流卡） */
  const cannedReplies = [
    {
      match: "I4",
      chip: "手算一道 I₄ 给我看",
      question: "请用递推公式帮我手算一道 $I_4 = \\int \\sin^4 x\\,dx$，标注最容易丢系数的地方。",
      tag: "手算示范",
      replyMd:
        "好！一步一步落到底，^^盯紧每次降阶前的分数系数^^：\n\n**第 1 步**：先用 $n=4$ 套公式：\n\n$$I_4 = -\\frac{1}{4}\\sin^3 x\\cos x + \\frac{3}{4}I_2$$\n\n**第 2 步**：再对 $I_2$ 用 $n=2$：\n\n$$I_2 = -\\frac{1}{2}\\sin x\\cos x + \\frac{1}{2}I_0 = -\\frac{1}{2}\\sin x\\cos x + \\frac{1}{2}x$$\n\n**第 3 步**：==把 $I_2$ 整体乘上外面的 $\\frac{3}{4}$==（最常漏乘第二项！）：\n\n$$I_4 = -\\frac{1}{4}\\sin^3 x\\cos x - \\frac{3}{8}\\sin x\\cos x + \\frac{3}{8}x + C$$",
      distillCard: {
        type: "eq",
        k: "追问提炼",
        t: "$I_4$ 展开防漏乘陷阱",
        no: "(+1)",
        latex: "I_4 = -\\frac{1}{4}\\sin^3 x\\cos x - \\frac{3}{8}\\sin x\\cos x + \\frac{3}{8}x + C",
        d: "代入 $I_2$ 时记得给 **每一项** 都乘 $\\frac{3}{4}$，常数项 $\\frac{3}{4}\\cdot\\frac{1}{2}x = \\frac{3}{8}x$ 最容易漏掉！",
      },
    },
    {
      match: "cos",
      chip: "cosⁿ x 递推有啥不同？",
      question: "那 $\\int \\cos^n x\\,dx$ 的递推公式符号是不是反过来？",
      tag: "对称对照",
      replyMd:
        "敏锐！^^唯一变化是边界项前面变成正号^^，因为 $\\int \\cos x\\,dx = +\\sin x$（没有负号）：\n\n$$J_n = +\\frac{1}{n}\\cos^{n-1}x\\sin x + \\frac{n-1}{n}J_{n-2}$$\n\n> ==后面的降阶系数 $\\frac{n-1}{n}$ 与 $\\sin^n x$ 完全一致！== 所以在 $[0,\\pi/2]$ 上两者的 Wallis 结论完全一样。",
      distillCard: {
        type: "warn",
        k: "符号对照",
        t: "$\\cos^n x$ 递推边界项是正号",
        d: "$J_n = +\\frac{1}{n}\\cos^{n-1}x\\sin x + \\frac{n-1}{n}J_{n-2}$。记法：拆出去的 $dv=\\cos x\\,dx$ 积出来是 $+\\sin x$，故无负号。",
      },
    },
  ].map((r, idx) => ({
    match: r.match,
    chip: r.chip,
    question: r.question,
    questionHtml: askMd(r.question),
    tag: r.tag,
    replyHtml: askMd(r.replyMd),
    distillPinId: `gen-${idx}`,
    distillTitle: r.distillCard.t.replace(/\$/g, ""),
    distillHtml: renderAskCardHtml(r.distillCard, 6 + idx, `gen-${idx}`),
  }));

  const extraCss = `
.reader-toolbar{
  display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:16px;
  padding:13px 18px;box-shadow:var(--shadow);margin-bottom:22px;
}
.reader-canvas{
  --read-fs:16px;
  --read-max:780px;
  max-width:var(--read-max);margin:0 auto;
  font-size:var(--read-fs);
  transition:max-width var(--dur-spring) var(--ease-spring);
}
.reader-canvas p,.reader-canvas li{font-size:var(--read-fs)}

.pinned-strip{margin-top:14px;display:flex;flex-direction:column;gap:8px}
.pinned-item{
  padding:10px 14px;border-radius:12px;
  background:var(--primary-bg);border:1.5px dashed var(--line);
  font-size:13.5px;line-height:1.7;color:var(--ink);
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  animation:lab-pop-in 260ms var(--ease-spring) both;
}
.pinned-item b{color:var(--primary-ink)}

/* ── 无粗黑边·干净纸缘滑出式伴读抽屉 ── */
.ask-backdrop{
  position:fixed;inset:0;background:rgba(18,16,26,.36);z-index:110;
  opacity:0;pointer-events:none;transition:opacity 220ms var(--ease-out);
}
.ask-backdrop.is-open{opacity:1;pointer-events:auto}

.ask-drawer{
  position:fixed;top:0;right:0;bottom:0;width:min(560px,95vw);z-index:115;
  background:var(--bg);color:var(--ink);
  /* 根治粗黑边：仅保留 2px 清晰纸缘，彻底移除 -6px 实心黑条阴影 */
  border-left:2px solid var(--line);
  box-shadow:none;
  display:flex;flex-direction:column;
  transform:translateX(102%);
  transition:transform var(--dur-spring) var(--ease-spring);
}
.ask-drawer.is-open{transform:translateX(0)}
.ask-sheet-handle{display:none}

.ask-d-hd{
  padding:14px 18px 12px;border-bottom:2px solid var(--line);background:var(--lab-surface);
  display:flex;flex-direction:column;gap:10px;
}
.ask-d-row1{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.ask-d-row1 h3{margin:0;font:800 18px/1.3 var(--round);color:var(--ink)}

/* 多会话药丸（单行横滑 + 新会话常驻右侧，支持 15+ 会话不撑爆顶栏） */
.ask-sessions-row{display:flex;align-items:center;gap:7px;min-width:0}
.ask-sessions{
  display:flex;align-items:center;gap:6px;flex-wrap:nowrap;
  overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;
  flex:1;min-width:0;padding:2px 4px 6px 2px;
}
.ask-sessions::-webkit-scrollbar{display:none}
.cs-pill{
  flex:0 0 auto;white-space:nowrap;
  display:inline-flex;align-items:center;gap:6px;padding:5px 11px 5px 6px;
  border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink);font:700 12px var(--sans);cursor:pointer;
}
.cs-pill b{
  width:17px;height:17px;border-radius:50%;display:grid;place-items:center;
  background:var(--lab-surface);font:800 11px var(--sans);color:var(--ink2);
}
.cs-pill.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .cs-pill.is-on{background:var(--accent-deep)}
.cs-pill.is-on b{background:rgba(255,255,255,.22);color:var(--on-accent)}
.cs-add{
  padding:5px 10px;border:1.5px dashed var(--line-hair);border-radius:999px;
  background:transparent;color:var(--ink2);font:700 12px var(--sans);cursor:pointer;
}
.cs-add:hover{border-color:var(--accent);color:var(--accent)}

/* 模式切换 + Supabase & 自选模型条 */
.ask-d-sub{
  padding:9px 18px;border-bottom:1.5px dashed var(--lab-border-soft);background:var(--lab-surface-2);
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
}
.ask-d-seg{
  display:inline-flex;padding:3px;gap:2px;
  border:2px solid var(--line);border-radius:10px;background:var(--lab-surface);
  --thumb-bg:var(--accent);--thumb-r:7px;
}
.xa-night .ask-d-seg{--thumb-bg:var(--accent-deep)}
.ask-d-seg button{border:0;border-radius:7px;background:transparent;color:var(--ink2);font:800 12px var(--sans);padding:5px 10px;cursor:pointer}
.ask-d-seg button.is-on{color:var(--on-accent)}

.ask-cloud-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.supa-pill{
  display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;
  border:1.5px solid var(--lab-border-soft);background:var(--lab-surface);
  font:800 11.5px var(--sans);color:var(--accent);
}
.supa-pill i{width:7px;height:7px;border-radius:50%;background:var(--accent);display:inline-block}
.model-wrap{position:relative}
.model-btn{
  display:inline-flex;align-items:center;gap:6px;
  border:1.5px solid var(--line);border-radius:9px;background:var(--lab-surface);
  color:var(--ink);font:800 12px/1 var(--sans);padding:5px 10px;cursor:pointer;
}
.model-btn:hover{background:var(--primary-bg)}
.model-btn svg{width:12px;height:12px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform 180ms var(--ease-out)}
.model-wrap.is-open .model-btn svg{transform:rotate(180deg)}
.model-menu{
  position:absolute;right:0;top:calc(100% + 6px);min-width:168px;z-index:40;
  background:var(--lab-surface);border:2px solid var(--line);border-radius:12px;
  box-shadow:4px 4px 0 var(--line);padding:5px;display:none;flex-direction:column;gap:3px;
}
.model-wrap.is-open .model-menu{display:flex;animation:lab-pop-in 180ms var(--ease-out) both}
.model-opt{
  display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;
  padding:7px 9px;border:0;border-radius:8px;background:transparent;
  color:var(--ink);font:700 12.5px var(--sans);cursor:pointer;text-align:left;
}
.model-opt:hover{background:var(--lab-surface-2)}
.model-opt.is-on{background:var(--accent-soft);color:var(--accent-deep);font-weight:800}
.xa-night .model-opt.is-on{background:var(--accent-deep);color:var(--on-accent)}

.ask-d-body{flex:1;overflow-y:auto;padding:16px 18px 24px;display:flex;flex-direction:column;gap:14px}

/* ── 100% 复刻主站 src/ask.mjs 的 6 类省流知识卡 ── */
.kcards-drawer{display:grid;grid-template-columns:1fr;gap:14px}
.kcard,.kcard-quote{
  position:relative;background:var(--lab-surface);border:2px solid var(--line);
  border-radius:var(--r);box-shadow:3px 3px 0 var(--line);padding:15px 17px 14px;
  display:flex;flex-direction:column;gap:6px;
}
.xa .kcard-quote{
  border:2px solid var(--accent);border-radius:var(--r);
  background:var(--accent-soft);box-shadow:3px 3px 0 var(--line);
}
.xa.xa-night .kcard-quote{background:var(--lab-surface-2)}
.kno{position:absolute;right:12px;top:10px;font:italic 800 18px/1 var(--round);color:var(--accent-deep);opacity:.8}
.xa-night .kno{color:var(--accent)}
.klbl{font:800 11.5px var(--sans);letter-spacing:.1em;color:var(--accent);padding-right:24px}
.kcard h3,.kcard-quote h3{font:800 15.5px/1.45 var(--round);margin:0;padding-right:24px;color:var(--ink)}
.kcard p,.kcard-quote p{margin:0;font-size:13.8px;line-height:1.85;color:var(--ink2)}
.kcard strong,.kcard-quote strong{color:var(--ink)}
.kcard .fx,.kcard-quote .fx{margin:6px 0 2px;padding:10px 12px;overflow-x:auto}
.kcard .fx .katex-display{margin:0}
.kcard .md-ol,.kcard .md-ul{margin:4px 0 0;padding-left:20px;font-size:13.5px;line-height:1.8;color:var(--ink2)}
.kcard-warn{background:var(--primary-bg)}
.kcard-warn .klbl{color:var(--primary-ink)}
.xa-night .kcard-warn{background:#2A2233}
.xa-night .kcard-warn .klbl{color:#D9AE76}
.xa-night .kcard-warn p{color:#E3DAC8}
.kcard-note{background:#FFF3C6;transform:rotate(-.35deg);overflow:hidden}
.kcard-note p{color:#4A3B14}
.xa-night .kcard-note{background:#2A2333;transform:rotate(-.35deg)}
.xa-night .kcard-note p{color:#E3DAC8}
.xa-night .kcard-note h3{color:#F0E9DC}
.xa-night .kcard-note .klbl{color:#C9A97E}
.kcard-foot{display:flex;justify-content:flex-end;margin-top:4px}
.kcard-pin{
  border:1.5px solid var(--line);border-radius:8px;background:var(--lab-surface-2);
  color:var(--ink);font:800 11.5px var(--sans);padding:4px 9px;cursor:pointer;
}
.kcard-pin:hover{background:var(--primary-bg)}

/* ── 完整原对话（完整保留 **粗体** / .xa-hi 荧光 / .xa-under-d 红笔下划线 / .xa-bar 引用） ── */
.markup-legend{
  display:flex;align-items:center;gap:10px;flex-wrap:wrap;
  padding:8px 12px;border-radius:10px;background:var(--lab-surface-2);
  border:1.5px dashed var(--lab-border-soft);font:700 12px var(--sans);color:var(--ink2);
}
.turn{margin-bottom:4px}
.turn-h{display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}
.turn .who{font:800 11.5px var(--sans);letter-spacing:.1em;color:var(--ink2)}
.turn.ai .who{color:var(--accent)}
.turn-model{
  font:700 11px var(--sans);padding:2px 7px;border-radius:6px;
  background:var(--lab-surface-2);border:1px solid var(--lab-border-soft);color:var(--ink2);
}
.bubble{
  border:2px solid var(--line);border-radius:var(--r);box-shadow:2px 2px 0 var(--line);
  padding:14px 16px;font-size:14.2px;line-height:1.9;color:var(--ink);
}
.turn.me .bubble{background:var(--primary-bg)}
.turn.ai .bubble{background:var(--lab-surface)}
.bubble p{margin:0 0 11px}
.bubble p:last-child{margin-bottom:0}
.bubble .md-h4{font:800 14.5px var(--round);margin:10px 0 5px;color:var(--ink)}
.bubble .md-ul,.bubble .md-ol{margin:6px 0 8px;padding-left:20px}
.bubble .fx{margin:8px 0;overflow-x:auto}
.bubble .fx .katex-display{margin:0}
.bubble blockquote.xa-bar{margin:8px 0;padding:8px 12px;border:1.5px solid var(--lab-border-soft);border-radius:10px;background:var(--lab-surface-2);color:var(--ink2)}
.turn-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:10px;padding-top:8px;border-top:1px dashed var(--lab-border-soft)}

/* ── 底部实时追问输入坞（支持自选模型 + 提炼省流卡） ── */
.ask-composer{
  padding:11px 16px 13px;border-top:2px solid var(--line);background:var(--lab-surface);
  display:flex;flex-direction:column;gap:8px;
}
.ask-chips{display:flex;gap:6px;flex-wrap:wrap}
.ask-qchip{
  border:1.5px solid var(--line);border-radius:999px;background:var(--lab-surface-2);
  color:var(--ink);font:700 12px var(--sans);padding:4px 10px;cursor:pointer;
}
.ask-qchip:hover{background:var(--primary-bg)}
.ask-form{display:flex;gap:8px;align-items:center}
.ask-form input{
  flex:1;min-width:0;border:2px solid var(--line);border-radius:10px;
  padding:8px 11px;background:var(--bg);color:var(--ink);font:600 13.5px var(--sans);
}
.ask-form input:focus{outline:none;border-color:var(--accent)}

/* ── 护眼暗夜全能设置中心 (<dialog>) ── */
dialog.pref-dlg{
  width:min(580px,92vw);max-height:86vh;padding:0;margin:auto;
  border:2px solid var(--line);border-radius:20px;
  background:var(--bg);color:var(--ink);box-shadow:6px 6px 0 var(--line);
  overflow:hidden;
}
dialog.pref-dlg[open]{display:flex;flex-direction:column}
dialog.pref-dlg::backdrop{background:rgba(18,16,26,.46)}
.pref-hd{padding:15px 20px;background:var(--lab-surface);border-bottom:2px solid var(--line);display:flex;align-items:center;justify-content:space-between}
.pref-hd h3{margin:0;font:800 18px var(--round)}
.pref-body{padding:16px 20px;overflow-y:auto;display:flex;flex-direction:column;gap:14px}
.pref-row{background:var(--lab-surface);border:2px solid var(--lab-border-soft);border-radius:14px;padding:13px 15px;display:flex;flex-direction:column;gap:8px}
.pref-row-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.pref-pills{display:flex;gap:6px;flex-wrap:wrap}
.pref-pill{padding:5px 11px;border:2px solid var(--line);border-radius:999px;background:var(--lab-surface-2);color:var(--ink);font:800 12px var(--sans);cursor:pointer}
.pref-pill.is-on{background:var(--accent);color:var(--on-accent)}
.xa-night .pref-pill.is-on{background:var(--accent-deep)}

/* 移动端：清爽上拉抽屉，彻底消灭粗黑边！ */
@media (max-width:720px){
  .ask-drawer{
    top:auto;left:0;right:0;width:100%;height:82vh;
    border-left:0;border-top:2px solid var(--line);border-radius:18px 18px 0 0;
    box-shadow:none;
    transform:translateY(102%);
  }
  .ask-drawer.is-open{transform:translateY(0)}
  .ask-sheet-handle{
    display:block;width:42px;height:4px;border-radius:999px;
    background:var(--lab-border-soft);margin:8px auto 0;flex:0 0 auto;
  }
  .ask-d-hd{padding-top:10px}
}
`;

  const body = `
<section class="lab-head m-reveal">
  <h1>案例 10 · AI 伴读（省流卡 + 标注原对话）</h1>
  <p class="lab-sub">在当前学案旁侧边打开：既能用 6 类省流卡快速复习，也能回看带高亮与红笔下划线的完整对话，并随时换模型继续追问、提炼新卡片。</p>
</section>

<div class="reader-toolbar m-reveal">
  <div style="font:800 13.5px var(--sans);color:var(--ink2)">
    正在学习：<b style="color:var(--ink)">MATH 105 · §7.1 分部积分</b>
  </div>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button type="button" class="lab-btn is-accent" id="open-ask">↳ 打开 AI 伴读（省流卡 + 原对话）</button>
    <a class="lab-btn" href="case-12-settings.html" data-open-settings>${IC("settings")} 主题、排版与模板设置 →</a>
  </div>
</div>

<div class="reader-canvas m-reveal" id="reader-canvas">
  <section class="card">
    <div class="lbl">锚定原文 · 7.1 本节目标（抽屉滑出时左侧可继续对照）</div>
    <h2>学完 7.1 分部积分，你应该做到这四件事</h2>
    <ul class="goals">
      <li>能默写公式 ${K("\\int u\\,dv = uv - \\int v\\,du")}，并说清它为什么长这样</li>
      <li>能判断一个积分该选谁做 ${K("u")}，并说清理由</li>
      <li>定积分里能正确代入边界项 ${K("\\big[uv\\big]_a^b")} 的上下限</li>
      <li>能识别「单因子」「循环型」「递推」三种特殊型</li>
    </ul>

    <div class="ask-foot-bar" style="cursor:pointer" id="foot-ask-trigger">
      <span class="afb-ico">↳</span>
      <span class="afb-txt">AI 伴读</span>
      <span class="afb-chips"><span class="afb-chip">啥是「递推型」积分？</span><span class="afb-chip">边界项与 Wallis</span></span>
      <span class="afb-n">2 会话</span>
      <span class="afb-more">不离场打开 →</span>
    </div>

    <div class="pinned-strip" id="pinned-strip"></div>
  </section>

  <section class="card">
    <div class="lbl">本次重构与 Supabase 演进说明</div>
    <h2>为什么保留「省流版 + 标注原对话」双视图，而不是普通聊天框？</h2>
    <p>普通 AI 聊天框聊完 10 轮就变成一大坨废话，考前根本翻不动；你的主站 <code>src/ask.mjs</code> 已经设计出非常高明的双层结构：<b>省流卡</b>负责 30 秒复习（6 种纸质卡片各司其职），<b>原始对话</b>保留学习当时 AI 划出的 <span class="xa-hi">荧光高亮</span> 与 <span class="xa-under-d">红笔下划线</span>。未来接入 Supabase 后，用户只需按「✦ 提炼为省流卡」，就能把新追问自动沉淀进云端卡片库！</p>
  </section>
</div>

<!-- ═══ 清爽无粗黑边伴读抽屉 ═══ -->
<div class="ask-backdrop" id="ask-backdrop"></div>
<aside class="ask-drawer" id="ask-drawer" aria-label="AI 伴读追问抽屉">
  <div class="ask-sheet-handle" aria-hidden="true"></div>
  <div class="ask-d-hd">
    <div class="ask-d-row1">
      <div>
        <div class="lbl" style="margin:0 0 2px">锚定卡片 · 7.1 本节目标</div>
        <h3>啥是「递推型」积分</h3>
      </div>
      <button type="button" class="lab-btn is-ghost" id="close-ask">✕ 收起</button>
    </div>
    <div class="ask-sessions-row">
      <div class="ask-sessions" id="ask-sessions" data-drag-scroll data-scroll-fade></div>
      <button type="button" class="cs-add" id="btn-new-sess" style="flex:0 0 auto;white-space:nowrap">＋ 新会话</button>
    </div>
  </div>

  <div class="ask-d-sub">
    <div class="ask-d-seg" id="ask-seg" data-slide-group>
      <button type="button" class="is-on" data-tab="cards" id="tab-cards">省流版 (6)</button>
      <button type="button" data-tab="turns" id="tab-turns">完整对话</button>
    </div>
    <div class="ask-cloud-row">
      <span class="supa-pill" id="supa-state"><i></i>Supabase 已同步</span>
      <div class="model-wrap" id="ask-model-wrap">
        <button type="button" class="model-btn" id="ask-model-btn" aria-haspopup="listbox" aria-expanded="false">
          <span id="ask-model-lbl">Gemini 2.5 Pro</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </button>
        <div class="model-menu" id="ask-model-menu" role="listbox" aria-label="选择 AI 模型">
          <button type="button" class="model-opt" data-m="DeepSeek-R1" role="option"><span>DeepSeek-R1</span><span class="m-chk"></span></button>
          <button type="button" class="model-opt is-on" data-m="Gemini 2.5 Pro" role="option"><span>Gemini 2.5 Pro</span><span class="m-chk">✓</span></button>
          <button type="button" class="model-opt" data-m="Claude 3.7 Sonnet" role="option"><span>Claude 3.7 Sonnet</span><span class="m-chk"></span></button>
        </div>
      </div>
    </div>
  </div>

  <div class="ask-d-body" id="ask-d-body"></div>

  <div class="ask-composer">
    <div class="ask-chips" id="ask-chips">
      <button type="button" class="ask-qchip" data-canned="0">✦ 手算一道 I₄ 给我看</button>
      <button type="button" class="ask-qchip" data-canned="1">✦ cosⁿ x 递推有啥不同？</button>
    </div>
    <form class="ask-form" id="ask-form">
      <input type="text" id="ask-input" placeholder="用当前所选模型继续追问这张卡片…" autocomplete="off">
      <button type="submit" class="lab-btn is-accent">发送 ↵</button>
    </form>
  </div>
</aside>
`;

  const extraJs = `
(function(){
  var drawer=document.getElementById("ask-drawer");
  var backdrop=document.getElementById("ask-backdrop");
  var bodyEl=document.getElementById("ask-d-body");
  var sessBar=document.getElementById("ask-sessions");
  var pinnedEl=document.getElementById("pinned-strip");
  var modelWrap=document.getElementById("ask-model-wrap");
  var modelBtn=document.getElementById("ask-model-btn");
  var modelMenu=document.getElementById("ask-model-menu");
  var modelLbl=document.getElementById("ask-model-lbl");
  var modelSel={value:"Gemini 2.5 Pro"};
  function setModel(val){
    modelSel.value=val;
    modelLbl.textContent=val;
    modelMenu.querySelectorAll(".model-opt").forEach(function(o){
      var on=o.getAttribute("data-m")===val;
      o.classList.toggle("is-on",on);
      o.querySelector(".m-chk").textContent=on?"✓":"";
    });
  }
  modelBtn.addEventListener("click",function(e){
    e.stopPropagation();
    var open=modelWrap.classList.toggle("is-open");
    modelBtn.setAttribute("aria-expanded",open?"true":"false");
  });
  modelMenu.addEventListener("click",function(e){
    var o=e.target.closest&&e.target.closest(".model-opt");
    if(!o) return;
    var v=o.getAttribute("data-m");
    setModel(v);
    try{localStorage.setItem("learn-ai-model",v);}catch(err){}
    modelWrap.classList.remove("is-open");
    modelBtn.setAttribute("aria-expanded","false");
  });
  document.addEventListener("click",function(e){
    if(modelWrap.classList.contains("is-open") && !modelWrap.contains(e.target)){
      modelWrap.classList.remove("is-open");
      modelBtn.setAttribute("aria-expanded","false");
    }
  });
  var supaEl=document.getElementById("supa-state");

  var SESSIONS=${JSON.stringify(sessionPayload)};
  var CANNED=${JSON.stringify(cannedReplies)};
  var curSess=0, curTab="cards";
  var pinnedMap={};

  function pulseSync(msg){
    supaEl.innerHTML="<i></i>"+msg;
    setTimeout(function(){supaEl.innerHTML="<i></i>Supabase 已同步";},1600);
  }

  function renderSessions(){
    sessBar.innerHTML=SESSIONS.map(function(s,i){
      return '<button type="button" class="cs-pill'+(i===curSess?" is-on":"")+'" data-si="'+i+'"><b>'+(i+1)+'</b>'+s.title+'</button>';
    }).join("");
  }

  function syncTabLabels(){
    var s=SESSIONS[curSess];
    var rounds=s.turns.filter(function(t){return t.who==="me";}).length;
    document.getElementById("tab-cards").textContent="省流版 ("+s.cards.length+")";
    document.getElementById("tab-turns").textContent="完整对话 ("+rounds+" 轮)";
  }

  function renderBody(){
    var s=SESSIONS[curSess];
    syncTabLabels();
    if(curTab==="cards"){
      bodyEl.innerHTML='<div class="kcards-drawer">'+s.cards.map(function(c){return c.html;}).join("")+'</div>';
    }else{
      var legend='<div class="markup-legend"><span>保留主站原对话标注：</span><strong>粗体重点</strong><span class="xa-hi">荧光高亮</span><span class="xa-under-d">红笔下划线</span></div>';
      var turnsHtml=s.turns.map(function(t,idx){
        var isAi=t.who==="ai";
        var distillBtn=t.canDistill && !t.distilled
          ? '<div class="turn-actions"><button type="button" class="lab-btn is-accent" data-distill="'+idx+'" style="padding:5px 11px;font-size:12px">✦ 提炼为省流卡存入 Supabase</button></div>'
          : (t.distilled ? '<div class="turn-actions"><span style="font:800 12px var(--sans);color:var(--accent)">✓ 已提炼入省流版</span></div>' : "");
        return '<article class="turn '+(isAi?"ai":"me")+'">'+
          '<div class="turn-h">'+
            '<span class="who">'+(isAi?"AI":"我")+'</span>'+
            (t.tag?'<span class="xa-chip"><i></i>'+t.tag+'</span>':'')+
            (isAi && t.model?'<span class="turn-model">'+t.model+'</span>':'')+
          '</div>'+
          '<div class="bubble">'+t.html+distillBtn+'</div>'+
        '</article>';
      }).join("");
      bodyEl.innerHTML=legend+turnsHtml;
    }
  }

  function openAsk(){
    drawer.classList.add("is-open");
    backdrop.classList.add("is-open");
    renderSessions();
    renderBody();
    setTimeout(function(){
      var on=document.querySelector("#ask-seg button.is-on");
      if(on && window.__labSyncSlider) window.__labSyncSlider(on);
    },60);
  }
  function closeAsk(){
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-open");
  }

  document.getElementById("open-ask").addEventListener("click",openAsk);
  document.getElementById("foot-ask-trigger").addEventListener("click",openAsk);
  document.getElementById("close-ask").addEventListener("click",closeAsk);
  backdrop.addEventListener("click",closeAsk);
  document.addEventListener("keydown",function(e){if(e.key==="Escape") closeAsk();});

  /* 会话切换 + 新建会话 */
  document.getElementById("btn-new-sess").addEventListener("click",function(){
    SESSIONS.push({
      title:"自由追问 #"+(SESSIONS.length+1),
      cards:[],
      turns:[{who:"ai",tag:"就绪",model:modelSel.value,html:"<p>已新建云端追问会话（挂载当前卡片上下文：<strong>§7.1 分部积分·本节目标</strong>）。选好模型后直接发问，优质回答随时可提炼成省流卡！</p>"}]
    });
    curSess=SESSIONS.length-1;
    curTab="turns";
    document.querySelectorAll("#ask-seg button").forEach(function(x){
      var on=x.getAttribute("data-tab")==="turns";
      x.classList.toggle("is-on",on);
    });
    var tBtn=document.querySelector('#ask-seg button[data-tab="turns"]');
    if(tBtn && window.__labSyncSlider) window.__labSyncSlider(tBtn);
    renderSessions();renderBody();
    sessBar.scrollLeft=sessBar.scrollWidth;
    pulseSync("已创建会话");
  });
  sessBar.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-si]");
    if(b){
      curSess=Number(b.getAttribute("data-si"));
      renderSessions();renderBody();
    }
  });

  /* 省流版 / 完整对话切换 */
  document.getElementById("ask-seg").addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("button[data-tab]");
    if(!b) return;
    curTab=b.getAttribute("data-tab");
    document.querySelectorAll("#ask-seg button").forEach(function(x){x.classList.toggle("is-on",x===b);});
    if(window.__labSyncSlider) window.__labSyncSlider(b);
    renderBody();
  });

  /* 钉回原文 + 提炼为省流卡 */
  bodyEl.addEventListener("click",function(e){
    var pinBtn=e.target.closest&&e.target.closest("[data-pin-id]");
    if(pinBtn){
      var pid=pinBtn.getAttribute("data-pin-id");
      if(pinnedMap[pid]){if(window.__labToast) window.__labToast("这张卡片已经钉在原文下了");return;}
      var found=null;
      SESSIONS.forEach(function(s){s.cards.forEach(function(c){if(c.id===pid) found=c;});});
      if(found){
        pinnedMap[pid]=true;
        var row=document.createElement("div");
        row.className="pinned-item";
        row.innerHTML='<div><b>'+window.__labIcon("pin")+' 伴读钉选：</b>'+found.pinSummary+'</div><button type="button" class="kcard-pin" data-unpin="'+pid+'">移除</button>';
        pinnedEl.appendChild(row);
        if(window.__labBurst) window.__labBurst(pinBtn,6);
        if(window.__labToast) window.__labToast("已钉回原文下方 ✓");
      }
      return;
    }
    var disBtn=e.target.closest&&e.target.closest("[data-distill]");
    if(disBtn){
      var tIdx=Number(disBtn.getAttribute("data-distill"));
      var turn=SESSIONS[curSess].turns[tIdx];
      if(!turn || turn.distilled || !turn.distillPayload) return;
      turn.distilled=true;
      SESSIONS[curSess].cards.push(turn.distillPayload);
      pulseSync("省流卡已写入");
      if(window.__labBurst) window.__labBurst(disBtn,10);
      if(window.__labToast) window.__labToast("✦ 已提炼并加入「省流版」！");
      renderBody();
    }
  });

  pinnedEl.addEventListener("click",function(e){
    var u=e.target.closest&&e.target.closest("[data-unpin]");
    if(!u) return;
    delete pinnedMap[u.getAttribute("data-unpin")];
    u.parentElement.remove();
  });

  /* 实时追问提交（支持快捷芯片与自由提问） */
  function submitAsk(customText, cannedIdx){
    var s=SESSIONS[curSess];
    var model=modelSel.value;
    var preset=cannedIdx!=null?CANNED[cannedIdx]:null;
    if(!preset){
      var low=(customText||"").toLowerCase();
      if(low.indexOf("cos")>=0) preset=CANNED[1];
      else if(low.indexOf("i4")>=0 || low.indexOf("4")>=0) preset=CANNED[0];
    }
    var qHtml=preset && cannedIdx!=null ? preset.questionHtml : "<p>"+String(customText||"").replace(/</g,"&lt;")+"</p>";
    s.turns.push({who:"me",html:qHtml});

    /* 切到完整对话并插入流式生成占位 */
    curTab="turns";
    document.querySelectorAll("#ask-seg button").forEach(function(x){
      var on=x.getAttribute("data-tab")==="turns";
      x.classList.toggle("is-on",on);
      if(on && window.__labSyncSlider) window.__labSyncSlider(x);
    });
    var pending={who:"ai",tag:"思考中…",model:model,html:'<p style="color:var(--ink2)">'+window.__labIcon("hourglass")+' 正在通过 Supabase Edge Function 调用 <strong>'+model+'</strong> 生成带标注的回复…</p>'};
    s.turns.push(pending);
    renderBody();
    bodyEl.scrollTop=bodyEl.scrollHeight;

    setTimeout(function(){
      if(preset){
        pending.tag=preset.tag;
        pending.html=preset.replyHtml;
        pending.canDistill=true;
        pending.distillPayload={id:preset.distillPinId+"-"+Date.now(),pinSummary:"追问提炼 · "+preset.distillTitle,html:preset.distillHtml};
      }else{
        pending.tag="实时解答";
        pending.html='<p>基于你对「<strong>'+String(customText||"").replace(/</g,"&lt;")+'</strong>」的追问，<span class="xa-under-d">核心原则依然是把高阶问题降到已知基例</span>。在 <span class="xa-hi">Supabase 接入真实 API 后</span>，此处将直接流式输出 <strong>'+model+'</strong> 的完整推导与双层标注重放。</p>';
        pending.canDistill=true;
        var safeT=String(customText||"新追问").slice(0,18).replace(/</g,"&lt;");
        pending.distillPayload={
          id:"free-"+Date.now(),
          pinSummary:"追问提炼 · "+safeT,
          html:'<article class="kcard kcard-note"><div class="kno">+</div><div class="klbl">追问提炼</div><h3>'+safeT+'</h3><p>由 <strong>'+model+'</strong> 在当前卡片追问中提炼，已同步至云端省流卡库。</p><div class="kcard-foot"><button type="button" class="kcard-pin" data-pin-id="free-'+Date.now()+'">'+window.__labIcon("pin")+' 钉回原文旁注</button></div><span class="xa-tape xa-tape--tl"></span></article>'
        };
      }
      pulseSync("对话已入库");
      renderBody();
      bodyEl.scrollTop=bodyEl.scrollHeight;
    },520);
  }

  document.getElementById("ask-chips").addEventListener("click",function(e){
    var c=e.target.closest&&e.target.closest("[data-canned]");
    if(c) submitAsk("",Number(c.getAttribute("data-canned")));
  });
  document.getElementById("ask-form").addEventListener("submit",function(e){
    e.preventDefault();
    var inp=document.getElementById("ask-input");
    var val=inp.value.trim();
    if(!val) return;
    inp.value="";
    submitAsk(val,null);
  });

  /* 同步统一设置中心的默认模型选择 */
  try{
    var savedM=localStorage.getItem("learn-ai-model");
    if(savedM && modelMenu.querySelector('[data-m="'+savedM+'"]')) setModel(savedM);
  }catch(e){}
})();
`;

  return shell({
    title: "10 AI伴读追问与云端同步",
    active: "case-10",
    series: 2,
    body,
    extraCss,
    extraJs,
  });
}
