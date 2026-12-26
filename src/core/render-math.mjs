/* ============================================================
   Learn · 数学公式渲染、内容体检与纯文本提取（Math & Text Core）
   - 构建期 KaTeX 渲染（压平 SVG 换行，彻底杜绝列表/段落被 \sqrt path 撕裂）
   - 双反斜杠与解析失败自动收集；控制字符与单星号静默损坏体检
   - 纯文本复制源提取（供折页纸耳「复制给 AI」使用）
   ============================================================ */

import katex from "katex";
import { isCoreVocab } from "./vocab-utils.mjs";
import { renderCodeLines } from "../plugins/code-block.mjs";

export function createMathRenderer() {
  const badTex = [];
  const doubleBs = [];

  const K = (s, display) => {
    if (/\\\\[a-zA-Z]/.test(String(s))) doubleBs.push(String(s).slice(0, 60));
    try {
      return katex
        .renderToString(s, { displayMode: !!display, throwOnError: true, output: "html", strict: false })
        .replace(/\r?\n/g, " ");
    } catch (e) {
      badTex.push(String(s).slice(0, 80));
      return `<span style="color:#A32D2D;font-weight:700">[公式错误: ${String(s).slice(0, 40)}]</span>`;
    }
  };

  const escCode = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const inline = (t = "") => {
    let out = String(t);
    const blocks = [];
    out = out.replace(/```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
      blocks.push(`<pre class="cb-pre scaf-code"><code>${renderCodeLines(String(code).replace(/\r?\n$/, ""), lang || "java")}</code></pre>`);
      return `\u0000B${blocks.length - 1}\u0000`;
    });
    out = out.replace(/`([^`\n]+)`/g, (_, code) => {
      blocks.push(`<code class="ic">${escCode(code)}</code>`);
      return `\u0000B${blocks.length - 1}\u0000`;
    });
    out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_, tex) => {
      blocks.push(`<span class="fxblock">${K(String(tex).trim(), false)}</span>`);
      return `\u0000B${blocks.length - 1}\u0000`;
    });
    out = out.replace(/⟦D:([\s\S]*?)⟧/g, (_, tex) => {
      blocks.push(`<span class="fxblock">${K(String(tex).trim(), false)}</span>`);
      return `\u0000B${blocks.length - 1}\u0000`;
    });
    out = out.replace(/\$([^$]+)\$/g, (_, tex) => {
      blocks.push(K(String(tex).trim(), false));
      return `\u0000B${blocks.length - 1}\u0000`;
    });
    out = out.replace(/<br\s*\/?>/gi, (m) => {
      blocks.push(m);
      return `\u0000B${blocks.length - 1}\u0000`;
    });
    out = out.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    out = out.replace(/\u0000B(\d+)\u0000/g, (_, i) => blocks[Number(i)]);
    return out;
  };

  const bold = (h) => h.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const paragraphs = (html) =>
    html.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);

  const LIST_ITEM = /^\s{0,3}(?:[-*+]|(\d+)[.)])\s+(.+)$/;
  const asList = (para) => {
    const lines = para.split("\n").filter((l) => l.trim() !== "");
    const firstItem = lines.findIndex((l) => LIST_ITEM.test(l));
    if (firstItem < 0) {
      return { lead: para.replace(/\n/g, " "), list: null };
    }
    const items = [];
    let ordered = null;
    let end = firstItem;
    for (let i = firstItem; i < lines.length; i++) {
      const m = lines[i].match(LIST_ITEM);
      if (!m) break;
      const isOrdered = m[1] !== undefined;
      if (ordered === null) ordered = isOrdered;
      else if (ordered !== isOrdered) break;
      items.push(m[2]);
      end = i;
    }
    const tag = ordered ? "ol" : "ul";
    const lead = lines.slice(0, firstItem).join(" ").trim();
    const rest = lines.slice(end + 1).join(" ").trim();
    return {
      lead,
      list: `<${tag} class="mlist">${items.map((t) => `<li>${t}</li>`).join("")}</${tag}>${rest ? " " + rest : ""}`,
    };
  };

  const blockify = (para) => {
    const { lead, list } = asList(para);
    if (!list) return lead;
    return lead ? `${lead} ${list}` : list;
  };

  const paras = (html, cls) =>
    paragraphs(html)
      .map((p) => {
        const c = blockify(p);
        if (c.startsWith("<ul") || c.startsWith("<ol")) return c;
        return `<p${cls ? ` class="${cls}"` : ""}>${c}</p>`;
      })
      .join("");

  const rich = (t) => bold(inline(t));
  const hrich = (t) => bold(inline(String(t || "")));

  const plain = (s) =>
    String(s || "")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<\/?(?:br|b|i|em|strong|span|code|pre|div|p|ul|ol|li|a|mark|small|sub|sup|svg|path|circle|rect|text|g|defs|marker|line|polyline|polygon)\b[^>]*>/gi, "");

  function blockText(b) {
    switch (b.type) {
      case "tip":
        return "【一句话】\n" + plain(b.text);
      case "why":
        return "【为什么】\n" + plain(b.text) + (b.sub ? "\n\n" + plain(b.sub) : "");
      case "formula":
        return [
          "【核心公式】" + plain(b.title || ""),
          b.latex ? "$$" + b.latex + "$$" : "",
          b.text ? plain(b.text) : "",
          b.latex2 ? "$$" + b.latex2 + "$$" : "",
          b.warn ? "注意  " + plain(b.warn) : "",
        ].filter(Boolean).join("\n");
      case "goals":
        return "【本节目标】\n" + b.items.map((s, i) => (i + 1) + ". " + plain(s)).join("\n");
      case "steps":
        return "【步骤】\n" + b.steps.map((s, i) => (i + 1) + ". " + plain(s.b) + "  " + plain(s.text)).join("\n");
      case "example":
        return [
          "【例题】" + plain(b.label || ""),
          "题干\n" + plain(b.stem),
          b.code ? "```" + (b.lang || "java") + "\n" + String(b.code) + "\n```" : "",
          "解答\n" + b.answer.map((a, i) => (i + 1) + ". " + plain(a.b) + "  " + plain(a.text)).join("\n"),
          (b.answerLatex || []).map((l) => "$$" + l + "$$").join("\n"),
          b.verify ? "验算\n" + plain(b.verify) : "",
        ].filter(Boolean).join("\n\n");
      case "pit":
      case "pitlist": {
        const items = b.items || [{ title: b.title, text: b.text }];
        return "【坑】" + plain(b.title || "") + "\n" +
          items.map((it, i) => (i + 1) + ". " + plain(it.title) + "\n   " + plain(it.text)).join("\n");
      }
      case "drill":
        return "【自测】\n" + b.items.map((it, i) =>
          (i + 1) + ". " + plain(it.q) + "\n   答  " + plain(it.a)).join("\n");
      case "recap":
        return "【一页速记】\n" + b.items.map((s, i) => (i + 1) + ". " + plain(s)).join("\n");
      case "table":
        return [
          "【对照表】" + plain(b.title || ""),
          "| " + b.head.map(plain).join(" | ") + " |",
          "| " + b.head.map(() => "---").join(" | ") + " |",
          ...b.rows.map((r) => "| " + r.map(plain).join(" | ") + " |"),
          b.note ? plain(b.note) : "",
        ].filter(Boolean).join("\n");
      case "glossary":
        return [
          "【术语与定义】" + plain(b.title || ""),
          ...(b.items || []).map((it, i) => (i + 1) + ". " + plain(it.term) + "：" + plain(it.def) + (it.warn ? "（注意：" + plain(it.warn) + "）" : "")),
        ].filter(Boolean).join("\n");
      case "code":
        return [
          "【代码示例】" + plain(b.title || ""),
          "```" + (b.lang || "java") + "\n" + String(b.code || "") + "\n```",
          b.compare && b.compare.code ? "【对照代码】\n```" + (b.compare.lang || "python") + "\n" + String(b.compare.code) + "\n```" : "",
          b.note ? plain(b.note) : "",
        ].filter(Boolean).join("\n");
      case "trace":
        return [
          "【单步推演】" + plain(b.title || ""),
          "```" + (b.lang || "java") + "\n" + String(b.code || "") + "\n```",
          ...(b.steps || []).map((st, i) => `步骤 ${i + 1}（第 ${st.line} 行）：${plain(st.explain || "")}`),
        ].filter(Boolean).join("\n");
      case "diagram":
        return [
          "【结构关系图】" + plain(b.title || ""),
          ...(b.nodes || []).map((n) => `- ${plain(n.title)}${n.sub ? " (" + plain(n.sub) + ")" : ""}：${plain(n.detail || "")}`),
        ].filter(Boolean).join("\n");
      case "narrative":
        return [
          (b.label ? `【${plain(b.label)}】` : "") + plain(b.title || ""),
          ...(b.paragraphs || []).map((p) => {
            const gMap = Object.fromEntries((p.glosses || []).map((g) => [g.key, g.inline || g.label]));
            const text = plain(String(p.text || "").replace(/\{\{(\w+)\}\}/g, (_, k) => gMap[k] || k));
            const glossNotes = (p.glosses || []).map((g) => `  - ${plain(g.label)}：${plain(g.body)}`).join("\n");
            return glossNotes ? text + "\n" + glossNotes : text;
          }),
          ...(b.curiosities || []).map((c) => `【多问一句】${plain(c.q)}\n${plain(c.a)}`),
        ].filter(Boolean).join("\n\n");
      case "codeDissect":
        return [
          "【代码拆解】" + plain(b.title || ""),
          ...(b.tokens || []).map((t) => `- ${t.code}（${plain(t.role || "")}）：${plain(t.short || "")} ${plain(t.why || "")}`),
        ].filter(Boolean).join("\n");
      case "premiseTest":
        return [
          "【公理与前提】" + plain(b.title || ""),
          ...(b.axioms || []).map((ax) => `- ${ax.en}（${ax.zh}）：${ax.math ? "$" + ax.math + "$ " : ""}${plain(ax.desc || "")}`),
          ...(b.trials || []).map((tr) => `- 去掉前提：${plain(tr.label)} → ${plain(tr.crash)}（${plain(tr.lesson)}）`),
        ].filter(Boolean).join("\n");
      case "proofSteps":
        return [
          "【英文证明示范】" + plain(b.title || ""),
          b.problem ? plain(b.problem) : "",
          ...(b.steps || []).map((st) => `${st.step}: ${plain(st.text)} [${st.tag}]`),
        ].filter(Boolean).join("\n");
      case "redPen":
        return [
          "【批改找错】" + plain(b.docTitle || ""),
          ...(b.lines || [])
            .filter((l) => l.bug)
            .map((l) => `- 原句：${plain(l.code)}\n  订正：${plain(l.bug.fix)}（${plain(l.bug.note || "")}）`),
        ].filter(Boolean).join("\n");
      case "labControl":
        return [
          "【实验对照与排错】" + plain(b.title || b.label || ""),
          b.scenario ? plain(b.scenario) : "",
          ...(b.groups || []).map(
            (g) => `- ${plain(g.name)}${g.role ? " (" + plain(g.role) + ")" : ""}：${plain(g.reagents)} → ${plain(g.expected)}（${plain(g.why)}）`
          ),
          ...(b.troubleshoot || []).map(
            (ts) => `- 异常排查：${plain(ts.symptom)} → ${plain(ts.diagnosis)}${ts.verify ? " 验证：" + plain(ts.verify) : ""}`
          ),
        ].filter(Boolean).join("\n");
      case "bioVisual":
        return [
          "【生物双语图解】" + plain(b.title || b.label || ""),
          b.hint ? plain(b.hint) : "",
          b.caption ? plain(b.caption) : "",
          ...(b.callouts || []).map((c) => `- ${plain(c.name)}：${plain(c.desc)}`),
        ].filter(Boolean).join("\n");
      case "bioOutput": {
        const coreTerms = (b.vocab || []).filter((v) => isCoreVocab(v) && v.def);
        const bridgeTerms = (b.vocab || []).filter((v) => v && v.en && !isCoreVocab(v));
        return [
          "【术语精讲与全英表达】" + plain(b.title || b.label || ""),
          ...coreTerms.map((v) => `- 核心术语：${v.en}${Array.isArray(v.aka) && v.aka.length ? " / " + v.aka.join(" / ") : ""}（${plain(v.zh || "")}）：${plain(v.def)}`),
          bridgeTerms.length ? "- 英汉衔接词：" + bridgeTerms.map((v) => `${v.en}（${plain(v.zh || "")}）`).join("；") : "",
          ...(b.chunks || []).map((c) => `- 词块：${c.en}（${plain(c.zh)}）${c.ex ? " 例：" + c.ex : ""}${c.exZh ? " / " + plain(c.exZh) : ""}`),
          ...(b.sentences || []).map((s) => `- 造句：${plain(s.zh)} → ${s.en}`),
        ].filter(Boolean).join("\n");
      }
      default:
        return "";
    }
  }

  function auditText(course, chapter, section, content) {
    const problems = [];
    const CTRL = /[\x00-\x08\x0b\x0c\x0e-\x1f]/;
    const walk = (v, where) => {
      if (typeof v === "string") {
        if (/\b(latex|latex2|answerLatex|code|starter|solution|output|fields|val|sub|fix|goldCode|py|java|err)$/.test(where)) return;
        if (CTRL.test(v)) {
          const m = v.match(/[\x00-\x08\x0b\x0c\x0e-\x1f]/);
          const i = v.search(CTRL);
          problems.push(`${where} 含控制字符 ${JSON.stringify(m[0])}（多半是 \\r/\\t 被当成转义吃掉了）: ...${v.slice(Math.max(0, i - 14), i + 14)}...`);
        }
        const prose = v
          .replace(/```[\s\S]*?```/g, "")
          .replace(/`[^`\n]+`/g, "")
          .replace(/\$\$[\s\S]*?\$\$/g, "")
          .replace(/\$[^$]*\$/g, "")
          .replace(/\*\*/g, "");
        if (prose.includes("*")) {
          const i = prose.indexOf("*");
          problems.push(`${where} 里有单星号（渲染器只认 **加粗**）: ...${prose.slice(Math.max(0, i - 14), i + 14)}...`);
        }
        return;
      }
      if (Array.isArray(v)) return v.forEach((x, j) => walk(x, `${where}[${j}]`));
      if (v && typeof v === "object") return Object.keys(v).forEach((k) => walk(v[k], `${where}.${k}`));
    };
    walk(content.blocks, "blocks");
    if (problems.length) {
      console.error(`✘ ${course.id}/${chapter.id}/${section.id} 内容体检失败：`);
      problems.slice(0, 8).forEach((p) => console.error("   " + p));
      process.exitCode = 1;
    }
    return problems.length;
  }

  return { K, inline, bold, rich, hrich, paras, plain, blockText, auditText, badTex, doubleBs };
}
