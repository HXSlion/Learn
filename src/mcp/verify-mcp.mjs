/**
 * Learn MCP · 端到端 stdio JSON-RPC 2.0 契约、开放叙事 Schema 与隐私负例自动化验证
 *
 * 默认模式严格使用 os.tmpdir() 隔离目录，绝不触碰本机真实黑板文件。
 * 用法：
 *   node src/mcp/verify-mcp.mjs
 *   node src/mcp/verify-mcp.mjs --validate-hub <hubDir>   # 额外只读校验指定本地知识黑板
 */
import { writeSpineFixture } from "./m20-fixture.mjs";
import { exportCheck } from "./hub-core.mjs";
import { renderTableBlock, renderBioOutputBlock } from "../plugins/open-narrative.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import {
  loadPrivateCourseFromHub,
  validateOpenNarrativeLesson,
  validatePrivateCoursePackage,
} from "./curated-adapter.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.join(HERE, "server.mjs");

function parseCli(argv) {
  let validateHub = "";
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--validate-hub" && argv[i + 1]) validateHub = argv[++i];
    else if (a.startsWith("--validate-hub=")) validateHub = a.slice("--validate-hub=".length);
  }
  return { validateHub };
}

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

function makeSyntheticAuthoredLesson() {
  return {
    meta: {
      layout: "open",
      title: "黑板模式与单一写入者：多代理共享事实的边界",
      titleEn: "Blackboard Pattern & Single-Writer Boundary",
      dek: "通过公开结构化黑板与单一写入者拉取提炼，消除多代理两两传话造成的失真与覆盖。",
      minutes: 16,
      drills: 2,
      prereq: "基础 Python（字典与文件读写）",
    },
    blocks: [
      {
        type: "narrative",
        label: "01 · 先看问题",
        title: "为什么多会话直接写入共享文档会失控？",
        paragraphs: [
          {
            text: "多窗口协作时，如果每个代理都直接改写同一个配置字典 `config`，很快会出现覆盖与噪音堆积。此时需要一块结构化的 {{blackboard}}，由单一职责方负责维护。",
            glosses: [
              {
                key: "blackboard",
                inline: "公共黑板（Blackboard）",
                label: "黑板模式：共享唯一结构化真相",
                body: "各模块不再两两私下传话，而是共同参考一份字段明确的结构化共享区，按需读取已确认的结论。",
              },
            ],
          },
        ],
        curiosities: [
          {
            q: "多问一句：为什么不能直接把全部聊天记录塞进新会话？",
            a: "原始记录混杂大量试错与过时草稿，直接塞入上下文既耗尽额度又误导模型。",
          },
        ],
      },
      {
        type: "diagram",
        label: "01B · 架构对照图",
        title: "只读会话与单一写入者拉取路径",
        nodes: [
          { id: "workers", col: 0, row: 0, title: "业务会话", sub: "仅读取黑板", tone: "accent", detail: "业务会话专注当前任务，不直接改写全局黑板。" },
          { id: "curator", col: 1, row: 0, title: "单一管理方", sub: "低频拉取提炼", tone: "warn", detail: "定期审核高信号线索并写入黑板。" },
          { id: "board", col: 2, row: 0, title: "公共黑板", sub: "保存长期决策", tone: "accent", detail: "保持精简与高信噪比。" },
        ],
        edges: [
          { from: "workers", to: "curator", label: "高信号线索" },
          { from: "curator", to: "board", label: "唯一写入" },
          { from: "board", to: "workers", label: "按需只读" },
        ],
      },
      {
        type: "table",
        label: "02 · 三层存储分工",
        title: "原始历史、事件索引与公共黑板对比",
        head: ["层级", "保存内容", "写入主体"],
        rows: [
          ["原始历史", "完整会话与工具输出", "客户端自动记录"],
          ["公共黑板", "确认决策与边界规则", "单一管理方审核写入"],
        ],
      },
      {
        type: "drill",
        label: "03 · 工程判断自测",
        title: "检验黑板边界判断",
        items: [
          {
            q: "为什么不让所有业务窗口直接写公共黑板？",
            a: "并发写入会产生覆盖冲突，且过程流水会迅速稀释真正有价值的长期规则。",
          },
          {
            q: "一条信息满足什么条件才适合写入公共黑板？",
            a: "三个月后新会话不知道它会再次踩坑，且能浓缩成简短清晰的陈述。",
          },
        ],
      },
      {
        type: "recap",
        label: "04 · 动手前核对",
        title: "黑板模式的 2 条核心准则",
        items: [
          "业务会话只读黑板，不推送日常过程流水。",
          "通过单一写入者定期拉取提炼，淘汰过时条目。",
        ],
      },
    ],
    memory: [
      {
        key: "concept-blackboard-pattern-core",
        tag: "多代理核心概念",
        prompt: "为什么在多代理协作里要用公共黑板替代两两互相传话？",
        answer: "公共黑板提供唯一透明的高密度真相源，避免两两传话导致信息失真。",
        blockIndex: 0,
      },
      {
        key: "concept-blackboard-pattern-pull",
        tag: "治理机制",
        prompt: "为什么公共黑板要采用单一写入者配合拉取提炼？",
        answer: "避免多窗口并发覆盖和过程噪音稀释核心决策。",
        blockIndex: 2,
      },
    ],
  };
}

function testOpenNarrativeValidatorNegatives() {
  const valid = {
    course: "learn-with-ai",
    chapter: "ch2",
    section: "2.1",
    meta: {
      course: "learn-with-ai",
      chapter: "ch2",
      section: "2.1",
      layout: "open",
      title: "合法精写样板",
      titleEn: "Valid Sample",
      dek: "一段清晰摘要。",
      minutes: 12,
      drills: 0,
    },
    blocks: [
      {
        type: "narrative",
        label: "01 · 开篇",
        title: "核心问题",
        paragraphs: [{ text: "介绍 {{termA}} 的基本含义。", glosses: [{ key: "termA", label: "术语 A", body: "解释内容。" }] }],
      },
    ],
    memory: [
      {
        key: "concept-demo-core",
        tag: "核心",
        prompt: "什么是术语 A？",
        answer: "术语 A 的清晰解释。",
        blockIndex: 0,
      },
    ],
  };
  assert.deepEqual(validateOpenNarrativeLesson("neg/valid", valid, "demo"), []);

  // 负例 1：非 open 布局
  const badLayout = structuredClone(valid);
  badLayout.meta.layout = "classic";
  assert.ok(validateOpenNarrativeLesson("neg/layout", badLayout, "demo").some((e) => e.includes('meta.layout 必须为 "open"')));

  // 负例 2：古早厚框块 tip
  const badLegacy = structuredClone(valid);
  badLegacy.blocks.push({ type: "tip", text: "古早厚框卡片" });
  assert.ok(validateOpenNarrativeLesson("neg/legacy", badLegacy, "demo").some((e) => e.includes("禁止使用古早厚框块类型")));

  // 负例 3：gloss 占位符未定义
  const badGloss = structuredClone(valid);
  badGloss.blocks[0].paragraphs[0].text = "引用未定义 {{ghostKey}}。";
  assert.ok(validateOpenNarrativeLesson("neg/gloss", badGloss, "demo").some((e) => e.includes("ghostKey")));

  // 负例 4：meta.drills 与实际 drill 题数不一致
  const badDrills = structuredClone(valid);
  badDrills.meta.drills = 3;
  assert.ok(validateOpenNarrativeLesson("neg/drills", badDrills, "demo").some((e) => e.includes("meta.drills")));

  // 负例 5：顺序 ::mem- 记忆键与越界 blockIndex
  const badMem = structuredClone(valid);
  badMem.memory[0].key = "demo::mem-1";
  badMem.memory[0].blockIndex = 9;
  const memErrs = validateOpenNarrativeLesson("neg/mem", badMem, "demo");
  assert.ok(memErrs.some((e) => e.includes("禁止顺序 ::mem- 键")));
  assert.ok(memErrs.some((e) => e.includes("blockIndex")));
}

function verifySpine(root) {
  const fixture = writeSpineFixture(root);
  const pkg = loadPrivateCourseFromHub(root);
  assert.deepEqual(validatePrivateCoursePackage(pkg).errors, []);
  assert.deepEqual(pkg.course.chapters.map(ch => ch.sections.length), [0, 2, 0, 1, 0, 0]);
  assert.equal(pkg.graph.groups.length, 6);
  assert.deepEqual(pkg.graph.nodes.map(n => n.nodeId), ["cache", "latency", "metrics"]);
  assert.deepEqual(pkg.graph.edges.map(e => [e.from, e.to, e.type, e.label]),
    [["learn-with-ai/ch2/2.1", "learn-with-ai/ch4/4.1", "prereq", "衡量命中率"]]);
  const lesson = pkg.contentsMap.get("learn-with-ai/ch2/2.1");
  assert.deepEqual(lesson.authority, fixture.authority);
  assert.deepEqual(lesson.lessonEdges, fixture.lessonEdges);
  const format = { rich: v => v, hrich: v => v };
  const table = lesson.blocks[2];
  const html = renderTableBlock(table, 2, format);
  assert.equal(html.match(/<table/g).length, 2);
  assert.match(html, /aria-controls="history-2" aria-expanded="false"/);
  assert.doesNotMatch(renderTableBlock({ ...table, initialRows: 3 }, 2, format), /history-fold/);
  for (const sentences of [[], undefined]) {
    const block = { ...lesson.blocks[3], sentences };
    assert.deepEqual(validateOpenNarrativeLesson("compact", { ...lesson, blocks: [...lesson.blocks.slice(0, 3), block] }, "cache"), []);
    assert.doesNotMatch(renderBioOutputBlock(block, format), /data-bo-(tab|pane)="write"/);
  }
  for (const [field, mutate] of [
    ["authority", l => l.authority.tier = "unknown"],
    ["lessonEdges", l => l.lessonEdges[0].to = "sec-99"],
    ["initialRows", l => l.blocks[2].initialRows = 0],
    ["vocab", l => l.blocks[3].vocab.pop()],
    ["chunks", l => l.blocks[3].chunks.pop()],
    ["sentences", l => l.blocks[3].sentences = Array(5).fill({ zh: "测试", en: "test" })],
    ...["", "gl:missing", "node:unknown", "para:缺少"].map(ref => [".ref", l => l.blocks[3].vocab[0].ref = ref]),
  ]) {
    const bad = structuredClone(lesson);
    mutate(bad);
    assert.ok(validateOpenNarrativeLesson("invalid", bad, "cache").some(e => e.includes(field)), field);
  }
  assert.equal(exportCheck(root).safe_for_public_pages, true);
  for (const sep of ["/", "\\", "\\\\"]) {
    const file = path.join(root, "curated-course", "course-map.json");
    fs.writeFileSync(file, ["C:", "Users", "Example"].join(sep) + " sk-" + "FakeTokenForTesting");
    const result = exportCheck(root);
    assert.equal(result.safe_for_public_pages, false);
    for (const issue of ["本机绝对路径", "密钥"]) {
      assert.ok(result.blockers.some(b => b.reason.includes("course-map.json") && b.reason.includes(issue)));
    }
  }
  console.log("✔ M20 六环节、专项过滤、因果边、权威性、折叠表、精简英语与 course-map 隐私负例");
}

function validateRealHubReadOnly(hubDir) {
  const resolved = path.resolve(hubDir);
  const pkg = loadPrivateCourseFromHub(resolved);
  assert.ok(pkg, `未在指定黑板目录发现可校验概念: ${resolved}`);
  const result = validatePrivateCoursePackage(pkg);
  if (!result.ok) {
    throw new Error(`真实黑板开放叙事 Schema 校验失败（${result.errors.length} 处）：\n  - ${result.errors.join("\n  - ")}`);
  }
  console.log(
    `✔ 只读黑板开放叙事 Schema 与图谱校验通过 (${resolved}) · 共 ${result.totalLessons} 节（精写 ${result.authoredCount} 节，草稿 ${result.draftCount} 节）· ${pkg.graph.nodes.length} 节点 / ${pkg.graph.edges.length} 连线`
  );
}

async function run() {
  const { validateHub } = parseCli(process.argv.slice(2));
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

    // 5. submit_teaching_note 正例 #1 + curate_course（新建概念 & 校验 lessons/ 目录与草稿清单契约）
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
    const lessonsDir = path.join(tmpRoot, "curated-course", "lessons");
    assert.ok(fs.existsSync(lessonsDir) && fs.statSync(lessonsDir).isDirectory(), "ensureHub 未创建 curated-course/lessons/");

    const manifestDraft = JSON.parse(fs.readFileSync(path.join(tmpRoot, "curated-course", "course.json"), "utf8"));
    const draftSec = manifestDraft.chapters[0].sections[0];
    assert.equal(draftSec.lessonPath, null);
    assert.equal(draftSec.lessonStatus, "draft_material");
    assert.equal(draftSec.status, "draft");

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

    // 8. hub_status（未精写时 authored_lessons === 0）
    const st0 = await client.callTool("hub_status", {});
    assert.equal(st0.isError, false);
    assert.equal(st0.data.total_concepts, 1);
    assert.equal(st0.data.authored_lessons, 0);
    assert.equal(st0.data.cross_project_concepts, 1);
    assert.equal(st0.data.pending_inbox, 0);
    assert.equal(st0.data.curated_notes, 2);

    // 9. 新增第二个概念并放置精写开放叙事学案 lessons/blackboard-pattern.json
    const sub3 = await client.callTool("submit_teaching_note", {
      project: "Workflow-RSI",
      domain: "agent-orchestration",
      concept_id: "blackboard-pattern",
      concept_name: "黑板模式（Blackboard Pattern）",
      title: "公共黑板与单一写入者解耦",
      case_summary: "用公开结构化黑板替代多会话私下传话。",
      takeaway: "通过公共黑板与单一写入者消除并发写冲突和噪音稀释。",
    });
    assert.equal(sub3.isError, false);

    const authoredLessonPath = path.join(lessonsDir, "blackboard-pattern.json");
    const authoredLessonObj = makeSyntheticAuthoredLesson();
    fs.writeFileSync(authoredLessonPath, JSON.stringify(authoredLessonObj, null, 2) + "\n", "utf8");

    const cur3 = await client.callTool("curate_course", {});
    assert.equal(cur3.isError, false);
    assert.equal(cur3.data.total_concepts, 2);

    // 校验 hub_status authored_lessons === 1 与 course.json lessonPath/lessonStatus/status
    const st1 = await client.callTool("hub_status", {});
    assert.equal(st1.isError, false);
    assert.equal(st1.data.total_concepts, 2);
    assert.equal(st1.data.authored_lessons, 1);

    const manifestMixed = JSON.parse(fs.readFileSync(path.join(tmpRoot, "curated-course", "course.json"), "utf8"));
    const allSecs = manifestMixed.chapters.flatMap((ch) => ch.sections);
    const secDraft = allSecs.find((s) => s.conceptId === "progressive-disclosure");
    const secAuthored = allSecs.find((s) => s.conceptId === "blackboard-pattern");
    assert.ok(secDraft && secAuthored);
    assert.equal(secDraft.lessonPath, null);
    assert.equal(secDraft.lessonStatus, "draft_material");
    assert.equal(secDraft.status, "draft");
    assert.equal(secAuthored.lessonPath, "lessons/blackboard-pattern.json");
    assert.equal(secAuthored.lessonStatus, "authored");
    assert.equal(secAuthored.status, "published");

    // 10. curated-adapter 精写学案 + 极简开放叙事草稿 Schema 与图谱校验
    const pkg = loadPrivateCourseFromHub(tmpRoot);
    const pkgCheck = validatePrivateCoursePackage(pkg);
    assert.equal(pkgCheck.ok, true, `curated-adapter 开放叙事校验失败: ${pkgCheck.errors.join(" | ")}`);
    assert.equal(pkgCheck.authoredCount, 1);
    assert.equal(pkgCheck.draftCount, 1);

    const authoredContent = pkg.contentsMap.get("learn-with-ai/ch2/2.1");
    assert.ok(authoredContent);
    assert.equal(authoredContent.meta.layout, "open");
    assert.equal(authoredContent.meta.course, "learn-with-ai");
    assert.equal(authoredContent.meta.chapter, "ch2");
    assert.equal(authoredContent.meta.section, "2.1");
    assert.equal(authoredContent.meta.drills, 2);
    assert.deepEqual(
      authoredContent.blocks.map((b) => b.type),
      ["narrative", "diagram", "table", "drill", "recap"]
    );
    assert.deepEqual(
      authoredContent.memory.map((m) => m.key),
      ["concept-blackboard-pattern-core", "concept-blackboard-pattern-pull"]
    );
    const authoredNode = pkg.graph.nodes.find((n) => n.id === "learn-with-ai/ch2/2.1");
    assert.deepEqual(authoredNode.blocks[0].blockIndices, [0, 1], "01 与 01B 应合并为同一概念星图块组");

    const draftContent = pkg.contentsMap.get("learn-with-ai/ch1/1.1");
    assert.ok(draftContent);
    assert.equal(draftContent.meta.layout, "open");
    assert.ok(draftContent.blocks.every((b) => b.type === "narrative"), "草稿概念应仅使用极简 narrative 块");
    assert.match(draftContent.meta.dek, /原始素材草稿，等待策展精写/);
    assert.deepEqual(
      draftContent.memory.map((m) => m.key),
      ["concept-progressive-disclosure-core"]
    );

    // 验证精写学案缺少 memory[] 时自动兜底 1 张 concept-<cid>-core 记忆卡
    const noMemLesson = structuredClone(authoredLessonObj);
    delete noMemLesson.memory;
    fs.writeFileSync(authoredLessonPath, JSON.stringify(noMemLesson, null, 2) + "\n", "utf8");
    const pkgNoMem = loadPrivateCourseFromHub(tmpRoot);
    const fallbackContent = pkgNoMem.contentsMap.get("learn-with-ai/ch2/2.1");
    assert.equal(fallbackContent.memory.length, 1);
    assert.equal(fallbackContent.memory[0].key, "concept-blackboard-pattern-core");
    assert.equal(fallbackContent.memory[0].blockIndex, 0);
    assert.equal(validatePrivateCoursePackage(pkgNoMem).ok, true);
    fs.writeFileSync(authoredLessonPath, JSON.stringify(authoredLessonObj, null, 2) + "\n", "utf8");

    // 验证精写学案超出 40 分钟上限时不被静默截断，且会被开放叙事 Schema 校验拦下
    const overMinLesson = structuredClone(authoredLessonObj);
    overMinLesson.meta.minutes = 45;
    fs.writeFileSync(authoredLessonPath, JSON.stringify(overMinLesson, null, 2) + "\n", "utf8");
    const pkgOverMin = loadPrivateCourseFromHub(tmpRoot);
    assert.equal(pkgOverMin.contentsMap.get("learn-with-ai/ch2/2.1").meta.minutes, 45);
    const overMinRes = validatePrivateCoursePackage(pkgOverMin);
    assert.equal(overMinRes.ok, false, "精写学案 minutes=45 不应被静默截断，须触发 Schema 校验失败");
    assert.ok(overMinRes.errors.some((e) => e.includes("meta.minutes")));
    fs.writeFileSync(authoredLessonPath, JSON.stringify(authoredLessonObj, null, 2) + "\n", "utf8");

    // 开放叙事校验器负例自证
    testOpenNarrativeValidatorNegatives();

    // 11. export_check：默认 local_private 被拦 → concepts/*.md 与 lessons/*.json（含孤立文件）路径/密钥均被拦 → 脱敏后通过
    const chk1 = await client.callTool("export_check", {});
    assert.equal(chk1.isError, false);
    assert.equal(chk1.data.safe_for_public_pages, false);
    assert.ok(chk1.data.blocker_count >= 2);

    const ledgerPath = path.join(tmpRoot, "concept-ledger.json");
    const mdPath = path.join(tmpRoot, "curated-course", "concepts", "progressive-disclosure.md");
    const ledgerObj = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
    ledgerObj.concepts["progressive-disclosure"].visibility = "redacted_public";
    ledgerObj.concepts["blackboard-pattern"].visibility = "redacted_public";
    fs.writeFileSync(ledgerPath, JSON.stringify(ledgerObj, null, 2) + "\n", "utf8");

    const origMd = fs.readFileSync(mdPath, "utf8");
    const fakeWinPath = ["C:", "Users", "demo", "secret.txt"].join("\\");
    fs.writeFileSync(mdPath, origMd + `\n- 路径测试：${fakeWinPath}\n`, "utf8");
    const chkWinPath = await client.callTool("export_check", {});
    assert.equal(chkWinPath.data.safe_for_public_pages, false, "未拦截 concepts/*.md Windows 本机绝对路径");

    const fakePosixPath = ["", "Users", "demo", "secret.txt"].join("/");
    fs.writeFileSync(mdPath, origMd + `\n- 路径测试：${fakePosixPath}\n`, "utf8");
    const chkPosixPath = await client.callTool("export_check", {});
    assert.equal(chkPosixPath.data.safe_for_public_pages, false, "未拦截 concepts/*.md POSIX /Users/ 路径");
    fs.writeFileSync(mdPath, origMd, "utf8");

    // 注入本机路径（含正斜杠与 JSON.stringify 转义双反斜杠 Windows 路径）到 lessons/blackboard-pattern.json 验证阻断
    const origLessonTxt = fs.readFileSync(authoredLessonPath, "utf8");
    const lessonPathLeakCases = [
      ["D:", "HXS-lab", "Workflow-RSI", "local", "secret.json"].join("/"),
      ["C:", "Users", "Alice", "file.txt"].join("\\"),
      ["D:", "HXS-lab", "Workflow-RSI", "secret.json"].join("\\"),
    ];
    for (const leakedWin of lessonPathLeakCases) {
      const leakLessonPath = structuredClone(authoredLessonObj);
      leakLessonPath.meta.dek = `路径泄露测试：${leakedWin}`;
      const serialized = JSON.stringify(leakLessonPath, null, 2) + "\n";
      if (leakedWin.includes("\\")) {
        assert.ok(serialized.includes("\\\\"), "JSON.stringify 应将 Windows 反斜杠转义为双反斜杠");
      }
      fs.writeFileSync(authoredLessonPath, serialized, "utf8");
      const chkLessonPath = await client.callTool("export_check", {});
      assert.equal(chkLessonPath.data.safe_for_public_pages, false, `未拦截 lessons/*.json 本机路径: ${leakedWin}`);
      assert.ok(
        chkLessonPath.data.blockers.some((b) => b.concept === "blackboard-pattern" && /精写学案 JSON.*本机绝对路径/.test(b.reason)),
        `lessons/*.json 路径阻断原因不清晰: ${JSON.stringify(chkLessonPath.data.blockers)}`
      );
    }

    // 注入疑似密钥到 lessons/blackboard-pattern.json 验证阻断
    const leakLessonSecret = structuredClone(authoredLessonObj);
    leakLessonSecret.meta.dek = `密钥泄露测试：${"sk-" + "TestLessonSecretToken998877"}`;
    fs.writeFileSync(authoredLessonPath, JSON.stringify(leakLessonSecret, null, 2) + "\n", "utf8");
    const chkLessonSecret = await client.callTool("export_check", {});
    assert.equal(chkLessonSecret.data.safe_for_public_pages, false, "未拦截 lessons/*.json 疑似密钥");
    assert.ok(
      chkLessonSecret.data.blockers.some((b) => b.concept === "blackboard-pattern" && /密钥/.test(b.reason)),
      `lessons/*.json 密钥阻断原因不清晰: ${JSON.stringify(chkLessonSecret.data.blockers)}`
    );
    fs.writeFileSync(authoredLessonPath, origLessonTxt, "utf8");

    // 注入未在 ledger 登记的孤立 lessons/orphan-leak.json 验证防漏检
    const orphanPath = path.join(lessonsDir, "orphan-leak.json");
    fs.writeFileSync(
      orphanPath,
      JSON.stringify({
        note: `孤立文件同时含路径 ${fakePosixPath} 与令牌 ${"ghp_" + "OrphanSecretToken1234567890"}`,
      }) + "\n",
      "utf8"
    );
    const chkOrphan = await client.callTool("export_check", {});
    assert.equal(chkOrphan.data.safe_for_public_pages, false, "未拦截孤立 lessons/*.json 文件");
    assert.ok(
      chkOrphan.data.blockers.filter((b) => b.concept === "orphan-leak").length >= 2,
      `孤立 lessons/*.json 应同时拦截路径与密钥: ${JSON.stringify(chkOrphan.data.blockers)}`
    );
    fs.unlinkSync(orphanPath);

    // 全部清理后再次检查应通过
    const chkClean = await client.callTool("export_check", {});
    assert.equal(chkClean.isError, false);
    assert.equal(chkClean.data.safe_for_public_pages, true);
    assert.equal(chkClean.data.blocker_count, 0);

    console.log("✔ MCP stdio 契约、lessons 隐私门禁、开放叙事 Schema 与草稿降级校验全部通过");

    verifySpine(path.join(tmpRoot, "spine"));
    if (validateHub) {
      validateRealHubReadOnly(validateHub);
    }
  } finally {
    await client.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error("✘ verify-mcp 失败:", err);
  process.exit(1);
});
