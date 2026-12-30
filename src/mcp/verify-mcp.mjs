/**
 * Learn MCP · 端到端 stdio JSON-RPC 2.0 契约与负例自动化验证
 *
 * 严格使用 os.tmpdir() 隔离目录，绝不触碰本机真实黑板文件。
 * 用法：node src/mcp/verify-mcp.mjs
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.join(HERE, "server.mjs");

function createMcpClient(hubDir) {
  const child = spawn(process.execPath, [SERVER_PATH, "--hub", hubDir], {
    stdio: ["pipe", "pipe", "pipe"],
    env: { ...process.env, WORKFLOW_RSI_LEARN_HUB: hubDir },
  });

  const stderrLines = [];
  const pending = new Map();
  let nextId = 1;

  const rlOut = readline.createInterface({ input: child.stdout });
  rlOut.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let msg;
    try {
      msg = JSON.parse(trimmed);
    } catch (err) {
      throw new Error(`stdout 出现非 JSON 污染: ${trimmed}`);
    }
    if (Object.hasOwn(msg, "id") && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  });

  const rlErr = readline.createInterface({ input: child.stderr });
  rlErr.on("line", (line) => stderrLines.push(line));

  function request(method, params = undefined) {
    const id = nextId++;
    const payload = params === undefined ? { jsonrpc: "2.0", id, method } : { jsonrpc: "2.0", id, method, params };
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`RPC 超时 (${method}), stderr=${stderrLines.join(" | ")}`));
      }, 8000);
      pending.set(id, {
        resolve(msg) {
          clearTimeout(timer);
          resolve(msg);
        },
      });
      child.stdin.write(JSON.stringify(payload) + "\n");
    });
  }

  function notify(method, params = undefined) {
    const payload = params === undefined ? { jsonrpc: "2.0", method } : { jsonrpc: "2.0", method, params };
    child.stdin.write(JSON.stringify(payload) + "\n");
  }

  async function callTool(name, args = {}) {
    const res = await request("tools/call", { name, arguments: args });
    assert.equal(res.error, undefined, `工具 ${name} 返回协议错误: ${JSON.stringify(res.error)}`);
    const payload = res.result;
    assert.ok(Array.isArray(payload.content) && payload.content.length >= 1, `工具 ${name} 缺少 content`);
    if (payload.isError) {
      return { isError: true, text: payload.content[0].text };
    }
    return {
      isError: false,
      data: JSON.parse(payload.content[0].text),
      structured: payload.structuredContent,
    };
  }

  async function close() {
    rlOut.close();
    rlErr.close();
    child.stdin.end();
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        child.kill();
        resolve();
      }, 2000);
      child.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

  return { request, notify, callTool, close, stderrLines };
}

async function run() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "learn-mcp-verify-"));
  const client = createMcpClient(tmpRoot);

  try {
    // 1. initialize + initialized + ping
    const init = await client.request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "verify-mcp", version: "1.0.0" },
    });
    assert.equal(init.result.protocolVersion, "2024-11-05");
    assert.deepEqual(init.result.capabilities, { tools: {} });
    assert.equal(init.result.serverInfo.name, "learn-mcp");
    client.notify("notifications/initialized");

    const pong = await client.request("ping");
    assert.deepEqual(pong.result, {});

    // 2. tools/list
    const listRes = await client.request("tools/list");
    const toolNames = listRes.result.tools.map((t) => t.name);
    for (const reqTool of ["query_concepts", "submit_teaching_note", "curate_course", "export_check", "hub_status"]) {
      assert.ok(toolNames.includes(reqTool), `tools/list 缺少 ${reqTool}`);
    }

    // 3. query_concepts（未见概念）
    const qEmpty = await client.callTool("query_concepts", { keywords: ["progressive-disclosure"] });
    assert.equal(qEmpty.isError, false);
    assert.equal(qEmpty.data.course_id, "learn-with-ai");
    assert.equal(qEmpty.data.total_concepts_in_ledger, 0);
    assert.equal(qEmpty.data.matched.length, 0);
    assert.equal(qEmpty.data.unseen.length, 1);
    assert.equal(qEmpty.data.unseen[0].stage, "unseen");
    assert.match(qEmpty.data.unseen[0].guidance, /大一基础 Python/);

    // 4. submit_teaching_note 负例：密钥拦截（sk- / ghp_ / AIza / xoxb-）与非法领域/可见性
    const secretCases = [
      "sk-testSecretToken1234567890",
      "ghp_AbCdEfGhIjKlMnOpQrSt123456",
      "AIzaSyTestExampleKey0123456789abc",
      "xoxb-1234567890-abcdef",
    ];
    for (const secret of secretCases) {
      const badSecret = await client.callTool("submit_teaching_note", {
        project: "Learn",
        domain: "ai-engineering",
        concept_id: "secret-guard",
        concept_name: "密钥拦截测试",
        title: "包含令牌的负例",
        case_summary: `误贴了令牌 ${secret}`,
        takeaway: "不能把密钥写入本地收件箱",
      });
      assert.equal(badSecret.isError, true, `未拦截疑似密钥 ${secret.slice(0, 6)}`);
      assert.match(badSecret.text, /密钥|令牌/);
    }

    const badDomain = await client.callTool("submit_teaching_note", {
      project: "Learn",
      domain: "invalid-domain",
      concept_id: "bad-dom",
      concept_name: "非法领域测试",
      title: "非法领域",
      case_summary: "触发领域校验失败",
      takeaway: "只接受五大合法领域",
    });
    assert.equal(badDomain.isError, true);
    assert.match(badDomain.text, /无效领域/);

    const badVis = await client.callTool("submit_teaching_note", {
      project: "Learn",
      domain: "ai-engineering",
      concept_id: "bad-vis",
      concept_name: "非法可见性测试",
      title: "非法可见性",
      case_summary: "触发可见性校验失败",
      takeaway: "仅支持 local_private 或 redacted_public",
      visibility: "public",
    });
    assert.equal(badVis.isError, true);
    assert.match(badVis.text, /无效可见性/);

    // 5. submit_teaching_note 正例 #1 + curate_course（新建概念）
    const secretBodyMarker = "UNIQUE_FULL_CASE_BODY_MARKER_MUST_NOT_LEAK_IN_QUERY";
    const sub1 = await client.callTool("submit_teaching_note", {
      project: "Workflow-RSI",
      domain: "ai-engineering",
      concept_id: "progressive-disclosure",
      concept_name: "渐进式披露（Progressive Disclosure）",
      title: "拆成超轻索引层与完整正文层",
      case_summary: `首次在黑板拆分层级索引。${secretBodyMarker}`,
      takeaway: "先把高频检索数据压成极小的字典索引，再按需读取正文。",
    });
    assert.equal(sub1.isError, false);
    assert.equal(sub1.data.status, "pending");
    assert.equal(sub1.data.visibility, "local_private");

    const cur1 = await client.callTool("curate_course", {});
    assert.equal(cur1.isError, false);
    assert.deepEqual(cur1.data, {
      curated: 1,
      created_concepts: 1,
      merged_into_existing: 0,
      total_concepts: 1,
    });

    // 6. submit_teaching_note 正例 #2（同概念跨第二项目）+ curate_course（验证合并优先）
    const sub2 = await client.callTool("submit_teaching_note", {
      project: "Learn",
      domain: "ai-engineering",
      concept_id: "progressive-disclosure",
      concept_name: "渐进式披露（Progressive Disclosure）",
      title: "在 Learn MCP 工具返回层限制仅输出索引字段",
      case_summary: "在 MCP 协议层直接裁剪返回字段，不把完整案例正文塞入工具输出。",
      takeaway: "协议层硬裁剪比口头提醒更能防止上下文膨胀。",
    });
    assert.equal(sub2.isError, false);

    const cur2 = await client.callTool("curate_course", {});
    assert.equal(cur2.isError, false);
    assert.deepEqual(cur2.data, {
      curated: 1,
      created_concepts: 0,
      merged_into_existing: 1,
      total_concepts: 1,
    });

    const conceptFiles = fs.readdirSync(path.join(tmpRoot, "curated-course", "concepts")).filter((f) => f.endsWith(".md"));
    assert.deepEqual(conceptFiles, ["progressive-disclosure.md"], "合并优先失败：同概念不应生成多份文档");
    const mdBody = fs.readFileSync(path.join(tmpRoot, "curated-course", "concepts", "progressive-disclosure.md"), "utf8");
    assert.ok(mdBody.includes("Workflow-RSI") && mdBody.includes("Learn"), "合并后的单份概念文档应包含两个项目案例");

    // 7. query_concepts（验证 exposures=2, stage="applied" 且强制渐进式披露不泄漏完整正文）
    const qHit = await client.callTool("query_concepts", { keywords: ["progressive-disclosure"] });
    assert.equal(qHit.isError, false);
    assert.equal(qHit.data.matched.length, 1);
    const hit = qHit.data.matched[0];
    assert.equal(hit.id, "progressive-disclosure");
    assert.equal(hit.exposures, 2);
    assert.equal(hit.stage, "applied");
    assert.deepEqual(hit.seen_contexts, ["Workflow-RSI", "Learn"]);
    assert.deepEqual(
      Object.keys(hit).sort(),
      ["domain", "exposures", "guidance", "id", "last_taught", "name", "seen_contexts", "stage"],
      "query_concepts 只能返回极简索引字段"
    );
    assert.ok(!JSON.stringify(qHit.data).includes(secretBodyMarker), "query_concepts 泄漏了完整案例正文");

    // 8. hub_status
    const st = await client.callTool("hub_status", {});
    assert.equal(st.isError, false);
    assert.equal(st.data.total_concepts, 1);
    assert.equal(st.data.cross_project_concepts, 1);
    assert.equal(st.data.pending_inbox, 0);
    assert.equal(st.data.curated_notes, 2);

    // 9. export_check：默认 local_private 被拦 → 含本机路径被拦 → 脱敏改 redacted_public 且清路径后通过
    const chk1 = await client.callTool("export_check", {});
    assert.equal(chk1.isError, false);
    assert.equal(chk1.data.safe_for_public_pages, false);
    assert.ok(chk1.data.blocker_count >= 1);

    const ledgerPath = path.join(tmpRoot, "concept-ledger.json");
    const mdPath = path.join(tmpRoot, "curated-course", "concepts", "progressive-disclosure.md");
    const ledgerObj = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
    ledgerObj.concepts["progressive-disclosure"].visibility = "redacted_public";
    fs.writeFileSync(ledgerPath, JSON.stringify(ledgerObj, null, 2) + "\n", "utf8");

    // 注入本机路径（Windows + POSIX）验证拦截
    const origMd = fs.readFileSync(mdPath, "utf8");
    const fakeWinPath = ["C:", "Users", "demo", "secret.txt"].join("\\");
    fs.writeFileSync(mdPath, origMd + `\n- 路径测试：${fakeWinPath}\n`, "utf8");
    const chkWinPath = await client.callTool("export_check", {});
    assert.equal(chkWinPath.data.safe_for_public_pages, false, "未拦截 Windows 本机绝对路径");

    const fakePosixPath = ["", "Users", "demo", "secret.txt"].join("/");
    fs.writeFileSync(mdPath, origMd + `\n- 路径测试：${fakePosixPath}\n`, "utf8");
    const chkPosixPath = await client.callTool("export_check", {});
    assert.equal(chkPosixPath.data.safe_for_public_pages, false, "未拦截 POSIX /Users/ 路径");

    // 清理路径后再次检查应通过
    fs.writeFileSync(mdPath, origMd, "utf8");
    const chkClean = await client.callTool("export_check", {});
    assert.equal(chkClean.isError, false);
    assert.equal(chkClean.data.safe_for_public_pages, true);
    assert.equal(chkClean.data.blocker_count, 0);

    console.log("✔ MCP stdio 契约、合并优先、渐进式披露与隐私负例全部通过");
  } finally {
    await client.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error("✘ verify-mcp 失败:", err);
  process.exit(1);
});
