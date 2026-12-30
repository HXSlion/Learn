#!/usr/bin/env node
/**
 * Learn · 公开站点隐私红线自动化门禁（零外部依赖）
 *
 * 四项硬性检查（任意命中即非零退出并打印准确文件与行号）：
 *   1. 不得出现 learn-with-ai 目录、课程 ID、索引条目或卡片键
 *   2. 不得出现 local_private 可见性标识或「仅本地可见」私有角标文案
 *   3. 不得出现本机绝对路径（Windows 盘符私有路径与 POSIX /Users/ 路径）
 *   4. 不得出现疑似密钥（sk- / AIza / ghp_ / github_pat_ / xoxb-）
 *
 * 用法：
 *   node src/verify-privacy.mjs                   # 扫描仓库根公开产物（及存在的 _site/）
 *   node src/verify-privacy.mjs --site-dir _site  # 全量扫描指定待发布目录
 *   node src/verify-privacy.mjs --self-test       # 4 类违规负例 + 干净样本自证
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");

const SKIP_DIRS = new Set([".git", "node_modules", "_local_private"]);
const TEXT_EXTS = new Set([
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".cjs",
  ".json",
  ".css",
  ".txt",
  ".md",
  ".xml",
  ".svg",
  ".webmanifest",
]);

const PUBLIC_ROOT_FILES = [
  "index.html",
  "review.html",
  "settings.html",
  "plugin-guide.html",
  "search-index.js",
];

const RULES = [
  {
    id: "private-course",
    label: "私有课程标识 learn-with-ai",
    regex: /\blearn-with-ai\b/i,
  },
  {
    id: "private-marker",
    label: "私有可见性标识或仅本地可见文案",
    regex: /\blocal_private\b|仅本地可见/,
  },
  {
    id: "local-path",
    label: "本机绝对路径",
    regex: /(?:[A-Za-z]:(?:\/|\\{1,2})(?:Users|HXS-lab|dku|个人视频项目)[^\s`'"<>）)]*|(?<![A-Za-z0-9._-])\/Users\/[^\s`'"<>）)]*)/,
  },
  {
    id: "secret-token",
    label: "疑似密钥或访问令牌",
    regex: /\b(?:sk-[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xoxb-[A-Za-z0-9-]{10,})\b/,
  },
];

function redactSnippet(line, matchStr) {
  const safeMatch = matchStr.length > 16 ? `${matchStr.slice(0, 8)}...${matchStr.slice(-4)}` : matchStr;
  return line.replace(matchStr, safeMatch).trim().slice(0, 120);
}

function collectFilesInDir(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) return out;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (/\blearn-with-ai\b/i.test(entry.name)) {
        out.push({ path: full, isDirMatch: true });
      }
      collectFilesInDir(full, out);
    } else if (entry.isFile()) {
      out.push({ path: full, isDirMatch: false });
    }
  }
  return out;
}

export function scanTargets(entries, baseDir) {
  const violations = [];
  let scannedFiles = 0;

  for (const item of entries) {
    const rel = path.relative(baseDir, item.path).replace(/\\/g, "/");
    if (item.isDirMatch) {
      violations.push({
        file: rel,
        line: 0,
        rule: "private-course",
        label: "公开目录中存在私有课程目录",
        snippet: rel,
      });
      continue;
    }

    if (/\blearn-with-ai\b/i.test(rel)) {
      violations.push({
        file: rel,
        line: 0,
        rule: "private-course",
        label: "公开产物路径包含私有课程标识",
        snippet: rel,
      });
    }

    const ext = path.extname(item.path).toLowerCase();
    if (!TEXT_EXTS.has(ext)) continue;

    scannedFiles++;
    const content = fs.readFileSync(item.path, "utf8");
    const lines = content.split(/\r?\n/);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const rule of RULES) {
        const m = line.match(rule.regex);
        if (m) {
          violations.push({
            file: rel,
            line: i + 1,
            rule: rule.id,
            label: rule.label,
            snippet: redactSnippet(line, m[0]),
          });
        }
      }
    }
  }

  return { scannedFiles, violations };
}

export function scanSiteDir(siteDir) {
  const resolved = path.resolve(siteDir);
  if (!fs.existsSync(resolved)) {
    throw new Error(`目标目录不存在: ${resolved}`);
  }
  const entries = collectFilesInDir(resolved);
  return scanTargets(entries, resolved);
}

export function scanDefaultPublicOutputs(repoRoot = ROOT) {
  const entries = [];
  for (const f of PUBLIC_ROOT_FILES) {
    const full = path.join(repoRoot, f);
    if (fs.existsSync(full)) entries.push({ path: full, isDirMatch: false });
  }
  const coursesDir = path.join(repoRoot, "courses");
  if (fs.existsSync(coursesDir)) {
    collectFilesInDir(coursesDir, entries);
  }
  const siteDir = path.join(repoRoot, "_site");
  if (fs.existsSync(siteDir)) {
    collectFilesInDir(siteDir, entries);
  }
  return scanTargets(entries, repoRoot);
}

function runSelfTest() {
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), "learn-privacy-selftest-"));
  try {
    // 反例 1：私有课程清单 + local_private + 仅本地可见
    const case1 = path.join(tmpBase, "case1-private-course");
    fs.mkdirSync(path.join(case1, "courses", "learn-with-ai"), { recursive: true });
    fs.writeFileSync(
      path.join(case1, "courses", "learn-with-ai", "course.json"),
      JSON.stringify({ id: "learn-with-ai", visibility: "local_private", badge: "仅本地可见" }, null, 2),
      "utf8"
    );
    const r1 = scanSiteDir(case1);
    assert.ok(r1.violations.some((v) => v.rule === "private-course"), "自证失败：未拦截私有课程目录与 ID");
    assert.ok(r1.violations.some((v) => v.rule === "private-marker"), "自证失败：未拦截 local_private / 仅本地可见");

    // 反例 2：公开 search-index.js 泄漏私有课程条目
    const case2 = path.join(tmpBase, "case2-search-leak");
    fs.mkdirSync(case2, { recursive: true });
    fs.writeFileSync(
      path.join(case2, "search-index.js"),
      'window.__LEARN_SEARCH_INDEX=[{"h":"courses/learn-with-ai/index.html"}];\n',
      "utf8"
    );
    const r2 = scanSiteDir(case2);
    assert.ok(r2.violations.some((v) => v.rule === "private-course"), "自证失败：未拦截 search-index.js 私有索引泄漏");

    // 反例 3：本机绝对路径（Windows 单斜杠/反斜杠、JSON 转义双反斜杠与 POSIX）
    const case3 = path.join(tmpBase, "case3-local-path");
    fs.mkdirSync(case3, { recursive: true });
    const winLeak = ["D:", "HXS-lab", "Workflow-RSI", "local", "secret.json"].join("/");
    const posixLeak = ["", "Users", "alice", "private-notes.md"].join("/");
    fs.writeFileSync(path.join(case3, "index.html"), `<p>${winLeak}</p>\n<p>${posixLeak}</p>\n`, "utf8");
    const jsonEscapedLeaks = JSON.stringify(
      {
        ref: ["C:", "Users", "alice", "secret.txt"].join("\\"),
        hub: ["D:", "HXS-lab", "Workflow-RSI", "local", "secret.json"].join("\\"),
      },
      null,
      2
    );
    fs.writeFileSync(path.join(case3, "search-index.js"), `window.__TEST=${jsonEscapedLeaks};\n`, "utf8");
    const r3 = scanSiteDir(case3);
    assert.ok(
      r3.violations.filter((v) => v.rule === "local-path" && v.file === "index.html").length >= 2,
      "自证失败：未同时拦截 HTML 中的 Windows 与 POSIX 本机路径"
    );
    assert.ok(
      r3.violations.filter((v) => v.rule === "local-path" && v.file === "search-index.js").length >= 2,
      "自证失败：未拦截 JSON 序列化转义后的 Windows 双反斜杠本机路径"
    );

    // 反例 4：疑似密钥
    const case4 = path.join(tmpBase, "case4-secret");
    fs.mkdirSync(case4, { recursive: true });
    const fakeKey = "sk-" + "TestLeakSecretToken987654321";
    fs.writeFileSync(path.join(case4, "review.html"), `<div>${fakeKey}</div>\n`, "utf8");
    const r4 = scanSiteDir(case4);
    assert.ok(r4.violations.some((v) => v.rule === "secret-token"), "自证失败：未拦截疑似密钥");

    // 正例：干净样本应通过
    const cleanCase = path.join(tmpBase, "case5-clean");
    fs.mkdirSync(path.join(cleanCase, "courses", "math105"), { recursive: true });
    fs.writeFileSync(path.join(cleanCase, "index.html"), "<!doctype html><html><body><h1>Learn</h1></body></html>\n", "utf8");
    fs.writeFileSync(path.join(cleanCase, "search-index.js"), 'window.__LEARN_SEARCH_INDEX=[{"h":"courses/math105/index.html"}];\n', "utf8");
    const rClean = scanSiteDir(cleanCase);
    assert.equal(rClean.violations.length, 0, `自证失败：干净样本误报 ${JSON.stringify(rClean.violations)}`);

    console.log("✔ 隐私红线门禁负例自证通过（4 类违规均稳定拦截，干净样本通过）");
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
}

function parseCli(argv) {
  let siteDir = "";
  let selfTest = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--self-test") selfTest = true;
    else if (a === "--site-dir" && argv[i + 1]) siteDir = argv[++i];
    else if (a.startsWith("--site-dir=")) siteDir = a.slice("--site-dir=".length);
  }
  return { siteDir, selfTest };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { siteDir, selfTest } = parseCli(process.argv.slice(2));
  if (selfTest) {
    runSelfTest();
  } else {
    const result = siteDir ? scanSiteDir(siteDir) : scanDefaultPublicOutputs(ROOT);
    if (result.violations.length) {
      console.error(`✘ 隐私红线检查失败：在 ${result.scannedFiles} 个文件中发现 ${result.violations.length} 处违规：`);
      for (const v of result.violations) {
        console.error(`  - [${v.rule}] ${v.file}:${v.line} (${v.label}) -> ${v.snippet}`);
      }
      process.exit(1);
    }
    const targetDesc = siteDir ? path.resolve(siteDir) : "公开构建产物";
    console.log(`✔ 隐私红线检查通过（${targetDesc}，共扫描 ${result.scannedFiles} 个文本产物，零违规）`);
  }
}
