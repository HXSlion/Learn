import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// 与 build.mjs 一致：从脚本位置推导，不写死绝对路径（否则 CI 上会失败）
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SG = path.join(path.resolve(HERE, ".."), "styleguide");

// 读 katex.css，把 @font-face 里所有 url(...woff2) 换成 base64 data URI
let css = fs.readFileSync(path.join(SG, "katex.css"), "utf8");

// 只保留 woff2：把 woff/ttf 那些 src 备用项删掉，减体积
css = css.replace(/,url\(fonts\/[^)]+\.woff\) format\("woff"\)/g, "");
css = css.replace(/,url\(fonts\/[^)]+\.ttf\) format\("truetype"\)/g, "");
css = css.replace(/,url\(fonts\/[^)]+\.otf\) format\("opentype"\)/g, "");

let count = 0, total = 0;
css = css.replace(/url\(fonts\/([^)]+\.woff2)\)/g, (m, file) => {
  const p = path.join(SG, "fonts", file);
  if (!fs.existsSync(p)) { console.log("!! missing", file); return m; }
  const b64 = fs.readFileSync(p).toString("base64");
  total += b64.length;
  count++;
  return `url(data:font/woff2;base64,${b64})`;
});

fs.writeFileSync(path.join(SG, "katex-inline.css"), css);
console.log("inlined", count, "fonts,", (total/1024).toFixed(0), "KB base64");
console.log("css size:", (css.length/1024).toFixed(0), "KB");
