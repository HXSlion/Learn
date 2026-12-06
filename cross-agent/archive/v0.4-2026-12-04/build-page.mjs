/* ============================================================
   build-page.mjs · 把两个源页打成自包含单页
   ------------------------------------------------------------
   做四件事
     1. 把 styleguide 的四层 CSS 加上本目录的 xa.css / page.css 内联
     2. 用 KaTeX 把美元符包裹的行内公式与块级公式预先渲染成静态 HTML
        （和项目主构建同构，公式零客户端脚本）
     3. 把 xa-deck.js 内联进脚本占位
     4. 输出 index.html 与 chapters.html

   跑法
     node cross-agent/build-page.mjs
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SG = path.join(ROOT, "styleguide");
const require = createRequire(path.join(ROOT, "package.json"));
const katex = require("katex");

/* ── CSS：顺序不能换，交互与拓样层必须在组件层之后 ── */
const CSS_FILES = [
  path.join(SG, "katex-inline.css"),
  path.join(SG, "tokens.css"),
  path.join(SG, "base.css"),
  path.join(SG, "components.css"),
  path.join(HERE, "xa.css"),
  path.join(HERE, "page.css"),
];

const css = CSS_FILES.map((f) => {
  const name = path.basename(f);
  const body = fs.readFileSync(f, "utf8").replace(/<\/style/gi, "<\\/style");
  return `/* ══════ ${name} ══════ */\n${body}`;
}).join("\n\n");

/* ── 脚本：只有纸层的拨页，未压缩 5.7KB ── */
const js = fs
  .readFileSync(path.join(HERE, "xa-deck.js"), "utf8")
  .replace(/<\/script/gi, "<\\/script");

/* ── 公式：先块级再行内，块级必须整块吃掉，否则双美元符会被行内规则拆开 ── */
const render = (tex, display) =>
  katex.renderToString(tex.trim(), {
    displayMode: display,
    throwOnError: true,
    output: "html",
    strict: false,
  });

function build({ src, out }) {
  let html = fs.readFileSync(path.join(HERE, src), "utf8");

  const blocks = [];
  html = html.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
    blocks.push(tex);
    return `\u0000B${blocks.length - 1}\u0000`;
  });

  const inlines = [];
  html = html.replace(/\$([^$\n]+?)\$/g, (_, tex) => {
    inlines.push(tex);
    return `\u0000I${inlines.length - 1}\u0000`;
  });

  html = html
    .replace(/\u0000B(\d+)\u0000/g, (_, i) => render(blocks[+i], true))
    .replace(/\u0000I(\d+)\u0000/g, (_, i) => render(inlines[+i], false))
    .replace("/*__CSS__*/", () => css)
    .replace("/*__JS__*/", () => js);

  const file = path.join(HERE, out);
  fs.writeFileSync(file, html, "utf8");

  const kb = (fs.statSync(file).size / 1024).toFixed(0);
  console.log(
    `build-page  ${src} → ${out}  ${kb} KB  ` +
      `(块级 ${blocks.length} / 行内 ${inlines.length})`
  );
}

[
  { src: "page.src.html", out: "index.html" },
  { src: "chapters.src.html", out: "chapters.html" },
].forEach(build);
