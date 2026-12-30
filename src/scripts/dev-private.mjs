#!/usr/bin/env node
/**
 * Learn · 本地私有预览服务器（仅绑定 127.0.0.1，绝不修改公开站点产物）
 *
 * 先调用 src/build.mjs --include-private --out-dir _local_private 构建完整私有预览站，
 * 再启动仅监听本机回环地址 127.0.0.1:4173 的静态服务器。
 *
 * 用法：
 *   npm run dev:private
 *   node src/scripts/dev-private.mjs [--port 4173] [--hub <dir>]
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const OUT_DIR = path.join(ROOT, "_local_private");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function parseArgs(argv) {
  let port = 4173;
  let hub = "";
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--port" && argv[i + 1]) {
      port = Number(argv[++i]);
    } else if (a.startsWith("--port=")) {
      port = Number(a.slice("--port=".length));
    } else if (a === "--hub" && argv[i + 1]) {
      hub = argv[++i];
    } else if (a.startsWith("--hub=")) {
      hub = a.slice("--hub=".length);
    }
  }
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
    throw new Error(`无效端口号: ${port}`);
  }
  return { port, hub };
}

const { port, hub } = parseArgs(process.argv.slice(2));
const buildArgs = [path.join(ROOT, "src", "build.mjs"), "--include-private", "--out-dir", OUT_DIR];
if (hub) buildArgs.push("--hub", hub);

console.log("正在构建本地私有预览站到 _local_private/ ...");
execFileSync(process.execPath, buildArgs, { cwd: ROOT, stdio: "inherit" });

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || "/").split("?")[0].split("#")[0];
  let rel = decodeURIComponent(cleanUrl).replace(/^\/+/, "");
  if (!rel || rel.endsWith("/")) rel += "index.html";
  const filePath = path.resolve(OUT_DIR, rel);
  if (rel === "favicon.ico" && !fs.existsSync(filePath)) {
    res.writeHead(204);
    res.end();
    return;
  }
  if (!filePath.startsWith(OUT_DIR + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`\n✔ 本地私有预览已启动（仅本机可访问）：http://127.0.0.1:${port}/`);
  console.log(`  按 Ctrl+C 停止服务；公开站点文件保持原样未修改。`);
});
