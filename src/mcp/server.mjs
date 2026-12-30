#!/usr/bin/env node
/**
 * Learn MCP · 本地私有知识黑板标准 stdio JSON-RPC 2.0 MCP 服务（零外部依赖）
 *
 * 通信协议：换行分隔 JSON-RPC 2.0（stdin / stdout），日志只写 stderr。
 * 支持方法：initialize, notifications/initialized, ping, tools/list, tools/call
 * 暴露工具：query_concepts, submit_teaching_note, curate_course, export_check, hub_status
 *
 * 用法：
 *   node src/mcp/server.mjs [--hub <dir>]
 */
import readline from "node:readline";
import {
  VALID_DOMAINS,
  VALID_VISIBILITY,
  curateCourse,
  exportCheck,
  hubStatus,
  queryConcepts,
  resolveHubRoot,
  submitTeachingNote,
} from "./hub-core.mjs";

const PROTOCOL_VERSION = "2024-11-05";
const SERVER_INFO = { name: "learn-mcp", version: "0.1.0" };
const HUB_ROOT = resolveHubRoot();

const TOOLS = [
  {
    name: "query_concepts",
    description:
      "按关键词检索 Learn with AI 概念掌握进度。强制渐进式披露：仅返回命中概念的极简索引与教学引导，绝不返回完整正文。",
    inputSchema: {
      type: "object",
      required: ["keywords"],
      additionalProperties: false,
      properties: {
        keywords: {
          type: "array",
          items: { type: "string" },
          description: "待检索的工程概念编号、中文或英文关键词列表",
        },
      },
    },
  },
  {
    name: "submit_teaching_note",
    description:
      "向本地私有教学收件箱异步投递一条真实工程教学案例。自动校验领域、可见性与密钥，不触碰 Learn 主仓库。",
    inputSchema: {
      type: "object",
      required: ["project", "domain", "concept_id", "concept_name", "title", "case_summary", "takeaway"],
      additionalProperties: false,
      properties: {
        project: { type: "string", description: "来源项目名称，例如 Learn 或 Workflow-RSI" },
        domain: { type: "string", enum: [...VALID_DOMAINS], description: "所属知识领域" },
        concept_id: { type: "string", description: "概念英文短标识符（自动规范为 slug）" },
        concept_name: { type: "string", description: "概念名称（中文或中英并列）" },
        title: { type: "string", description: "本次真实工程场景标题" },
        case_summary: { type: "string", description: "本次实践的上下文与处理经过" },
        takeaway: { type: "string", description: "以大一基础 Python 为类比桥梁的核心工程要点" },
        visibility: {
          type: "string",
          enum: [...VALID_VISIBILITY],
          default: "local_private",
          description: "可见性，默认 local_private",
        },
        source_files: {
          type: "array",
          items: { type: "string" },
          description: "可选，相关仓库内相对路径列表",
        },
      },
    },
  },
  {
    name: "curate_course",
    description:
      "按合并优先原则批量消化收件箱中所有 pending 记录，更新概念账本、单概念 Markdown 正文与本地课程清单。",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "export_check",
    description:
      "公开导出前的隐私脱敏拦截核查：扫描概念账本、概念正文与全部 curated-course/lessons/*.json 精写学案，检测 local_private、本机绝对路径与疑似密钥。",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
  {
    name: "hub_status",
    description: "只读查看本地私有知识黑板概览统计（概念总数、已精写学案数、跨项目概念数、待策展与已策展记录数）。",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

function writeMessage(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function writeResult(id, result) {
  writeMessage({ jsonrpc: "2.0", id, result });
}

function writeError(id, code, message, data) {
  const error = data === undefined ? { code, message } : { code, message, data };
  writeMessage({ jsonrpc: "2.0", id, error });
}

function handleToolCall(name, args) {
  const safeArgs = args && typeof args === "object" && !Array.isArray(args) ? args : {};
  let data;
  switch (name) {
    case "query_concepts":
      data = queryConcepts(safeArgs.keywords, HUB_ROOT);
      break;
    case "submit_teaching_note":
      data = submitTeachingNote(safeArgs, HUB_ROOT);
      break;
    case "curate_course":
      data = curateCourse(HUB_ROOT);
      break;
    case "export_check":
      data = exportCheck(HUB_ROOT);
      break;
    case "hub_status":
      data = hubStatus(HUB_ROOT);
      break;
    default:
      throw Object.assign(new Error(`未知工具: ${name}`), { rpcCode: -32602 });
  }
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    isError: false,
  };
}

function handleRequest(msg) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    if (msg && Object.hasOwn(msg, "id")) {
      writeError(msg.id, -32600, "Invalid Request");
    }
    return;
  }

  const isNotification = !Object.hasOwn(msg, "id") || msg.id === undefined;
  const { id, method, params } = msg;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return;
  }

  if (method === "initialize") {
    if (!isNotification) {
      writeResult(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });
    }
    return;
  }

  if (method === "ping") {
    if (!isNotification) writeResult(id, {});
    return;
  }

  if (method === "tools/list") {
    if (!isNotification) writeResult(id, { tools: TOOLS });
    return;
  }

  if (method === "tools/call") {
    if (!params || typeof params.name !== "string") {
      if (!isNotification) writeError(id, -32602, "tools/call 缺少工具名 params.name");
      return;
    }
    try {
      const toolResult = handleToolCall(params.name, params.arguments);
      if (!isNotification) writeResult(id, toolResult);
    } catch (err) {
      if (err && typeof err.rpcCode === "number") {
        if (!isNotification) writeError(id, err.rpcCode, err.message);
        return;
      }
      if (!isNotification) {
        writeResult(id, {
          content: [{ type: "text", text: String(err?.message || err) }],
          isError: true,
        });
      }
    }
    return;
  }

  if (!isNotification) {
    writeError(id, -32601, `Method not found: ${method}`);
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    process.stderr.write(`[learn-mcp] JSON parse error: ${err.message}\n`);
    writeError(null, -32700, "Parse error");
    return;
  }
  try {
    handleRequest(parsed);
  } catch (err) {
    process.stderr.write(`[learn-mcp] Unhandled error: ${err.stack || err.message}\n`);
    if (parsed && Object.hasOwn(parsed, "id")) {
      writeError(parsed.id, -32603, "Internal error");
    }
  }
});

rl.on("close", () => {
  process.exit(0);
});
