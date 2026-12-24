/* ============================================================
   Learn · 跨学科基础引擎 1：离线代码高亮与双语对照块（Code Block）
   - 零外部依赖轻量词法着色（Java / Python），12 套白昼/夜读主题自适应
   - 支持行号、关键行轻高亮、一键复制，以及 Java ↔ Python 滑动胶囊对照
   - 100% 复用 motion.mjs（data-slide-group data-slide-clip / data-press / .smooth-fold）
   ============================================================ */

import { IC } from "../core/icons.mjs";

const esc = (s) =>
  String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const JAVA_KW = new Set([
  "public", "private", "protected", "class", "interface", "abstract", "extends", "implements",
  "static", "final", "return", "new", "this", "super", "if", "else", "for", "while",
  "do", "switch", "case", "default", "break", "continue", "try", "catch", "finally", "throw",
  "throws", "import", "package", "instanceof", "true", "false", "null",
]);

const JAVA_PRIMITIVE = new Set([
  "void", "int", "double", "float", "long", "short", "byte", "char", "boolean",
]);

const PY_KW = new Set([
  "def", "class", "return", "if", "elif", "else", "for", "while", "in", "not", "and", "or",
  "is", "None", "True", "False", "import", "from", "as", "try", "except", "finally", "raise",
  "pass", "break", "continue", "with", "lambda", "self", "super",
]);

const PY_BUILTIN = new Set([
  "print", "len", "range", "int", "float", "str", "bool", "list", "dict", "set", "tuple",
]);

/** 零依赖轻量逐行词法着色（返回安全 HTML） */
export function highlightLine(rawLine, lang = "java") {
  const isPy = /py/i.test(lang);
  const kwSet = isPy ? PY_KW : JAVA_KW;
  const s = String(rawLine || "");
  let out = "";
  let i = 0;
  while (i < s.length) {
    // 1. 注释
    if (!isPy && s[i] === "/" && s[i + 1] === "/") {
      out += `<span class="tk-cm">${esc(s.slice(i))}</span>`;
      break;
    }
    if (isPy && s[i] === "#") {
      out += `<span class="tk-cm">${esc(s.slice(i))}</span>`;
      break;
    }
    // 2. 字符串与字符字面量
    if (s[i] === '"' || s[i] === "'") {
      const q = s[i];
      let j = i + 1;
      while (j < s.length && s[j] !== q) {
        if (s[j] === "\\") j += 2;
        else j++;
      }
      j = Math.min(s.length, j + 1);
      out += `<span class="tk-str">${esc(s.slice(i, j))}</span>`;
      i = j;
      continue;
    }
    // 3. 注解（@Override 等）
    if (!isPy && s[i] === "@" && /[A-Za-z]/.test(s[i + 1] || "")) {
      let j = i + 1;
      while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
      out += `<span class="tk-ann">${esc(s.slice(i, j))}</span>`;
      i = j;
      continue;
    }
    // 4. 数字
    if (/[0-9]/.test(s[i]) && (i === 0 || !/[A-Za-z0-9_]/.test(s[i - 1]))) {
      let j = i;
      while (j < s.length && /[0-9._xXa-fA-FL]/.test(s[j])) j++;
      out += `<span class="tk-num">${esc(s.slice(i, j))}</span>`;
      i = j;
      continue;
    }
    // 5. 标识符 / 关键字 / 类型名
    if (/[A-Za-z_]/.test(s[i])) {
      let j = i;
      while (j < s.length && /[A-Za-z0-9_]/.test(s[j])) j++;
      const word = s.slice(i, j);
      const nextCh = s[j] || "";
      if (kwSet.has(word)) {
        out += `<span class="tk-kw">${esc(word)}</span>`;
      } else if ((!isPy && JAVA_PRIMITIVE.has(word)) || /^[A-Z][A-Za-z0-9_]*$/.test(word)) {
        out += `<span class="tk-ty">${esc(word)}</span>`;
      } else if ((isPy && PY_BUILTIN.has(word)) || nextCh === "(") {
        out += `<span class="tk-fn">${esc(word)}</span>`;
      } else {
        out += esc(word);
      }
      i = j;
      continue;
    }
    out += esc(s[i]);
    i++;
  }
  return out || " ";
}

export function highlightCodeBlock(code, lang = "java") {
  return String(code || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((ln) => highlightLine(ln, lang))
    .join("\n");
}

export function renderCodeLines(code, lang = "java", highlightLines = []) {
  const hi = new Set((highlightLines || []).map(Number));
  const lines = String(code || "").replace(/\r\n/g, "\n").split("\n");
  return lines
    .map((ln, idx) => {
      const no = idx + 1;
      return `<div class="cb-line${hi.has(no) ? " is-hi" : ""}" data-line="${no}"><span class="cb-no">${no}</span><span class="cb-tx">${highlightLine(ln, lang)}</span></div>`;
    })
    .join("");
}

export const CODE_BLOCK_CSS = `
.cb-shell{
  border:2px solid var(--line);border-radius:14px;overflow:hidden;
  background:var(--lab-surface-2);margin-top:10px;
}
.cb-bar{
  display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;
  padding:7px 12px;background:var(--lab-surface);border-bottom:1.5px solid var(--lab-border-soft);
}
.cb-lang-tag{
  font:800 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  letter-spacing:.06em;text-transform:uppercase;color:var(--ink2);
}
.cb-seg{
  display:inline-flex;padding:2px;gap:2px;border:1.5px solid var(--line);border-radius:9px;
  background:var(--lab-surface-2);--thumb-bg:var(--accent);--thumb-r:6px;
}
.xa-night .cb-seg{--thumb-bg:var(--night-pill-bg,var(--accent-deep))}
.cb-seg button{
  border:0;border-radius:6px;background:transparent;color:var(--ink2);
  font:800 11.5px/1.2 var(--sans);padding:4px 9px;cursor:pointer;white-space:nowrap;
  -webkit-user-select:none;user-select:none;transition:color var(--dur-fast);
}
.cb-seg button:hover{color:var(--ink)}
.cb-seg button.is-on{color:var(--on-accent)}
.cb-copy{
  display:inline-flex;align-items:center;gap:4px;padding:4px 9px;
  border:1.5px solid var(--line);border-radius:8px;background:var(--lab-surface-2);
  color:var(--ink);font:800 11.5px/1.1 var(--sans);cursor:pointer;
  -webkit-user-select:none;user-select:none;
  transition:background-color var(--dur-micro,140ms) var(--ease-out),color var(--dur-micro,140ms) var(--ease-out),border-color var(--dur-micro,140ms) var(--ease-out),transform var(--dur-micro,140ms) var(--ease-apple);
}
.cb-copy:hover{background:var(--primary-bg)}
.cb-copy.is-copied{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-deep)}
.xa-night .cb-copy.is-copied{background:var(--night-pill-bg,var(--accent-deep));border-color:var(--accent);color:var(--on-accent)}

.cb-pane{display:none}
.cb-pane.is-on{display:block;animation:lab-swap-in 220ms var(--ease-fold) both}
.cb-pre{
  margin:0;padding:10px 0;overflow-x:auto;
  font:600 13.5px/1.72 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  color:var(--ink);tab-size:2;
}
.cb-line{
  display:flex;align-items:baseline;padding:0 14px 0 0;min-width:max-content;
}
.cb-line.is-hi{
  background:color-mix(in srgb,var(--accent) 13%,transparent);
}
.cb-no{
  width:38px;flex:0 0 38px;text-align:right;padding-right:12px;
  color:var(--ink2);opacity:.55;-webkit-user-select:none;user-select:none;
  font-variant-numeric:tabular-nums;
}
.cb-tx{white-space:pre;flex:1}

/* 16 套主题自适应 IDE 多色语义语法高亮 */
.tk-kw{color:var(--syn-kw,var(--accent-deep,var(--accent)));font-weight:800}
.tk-ty{color:var(--syn-ty,var(--primary-ink,var(--primary)));font-weight:800}
.tk-fn{color:var(--syn-fn,var(--accent));font-weight:700}
.tk-str{color:var(--syn-str,#2E7D32)}
.tk-num{color:var(--syn-num,var(--xa-mark));font-weight:700}
.tk-ann{color:var(--syn-ann,var(--xa-mark));font-style:italic}
.tk-cm{color:var(--syn-cm,var(--ink2));opacity:.78;font-style:italic}

.cb-note{
  margin:10px 0 0;padding:9px 12px;border-radius:10px;
  border:1.5px dashed var(--lab-border-soft);background:var(--lab-surface-2);
  font-size:13.5px;line-height:1.7;color:var(--ink2);
}
`;

export function renderCodeBlock(b, { rich, hrich }) {
  const lang = b.lang || "java";
  const langLabel = b.langLabel || (lang.toLowerCase() === "java" ? "Java" : lang);
  const cmp = b.compare && b.compare.code ? b.compare : null;
  const cmpLang = (cmp && cmp.lang) || "python";
  const cmpLabel = (cmp && cmp.label) || "Python 对照";

  const headerLeft = cmp
    ? `<div class="cb-seg" data-slide-group data-slide-clip role="tablist" aria-label="切换代码语言">
        <button type="button" class="is-on" data-cb-tab="main">${esc(langLabel)}</button>
        <button type="button" data-cb-tab="cmp">${esc(cmpLabel)}</button>
      </div>`
    : `<span class="cb-lang-tag">${esc(langLabel)}</span>`;

  return `<section class="card" data-code-card>
    <div class="lbl">${rich(b.label || "代码示例")}</div>
    ${b.title ? `<h2>${hrich(b.title)}</h2>` : ""}
    ${b.text ? `<p class="sub">${rich(b.text)}</p>` : ""}
    <div class="cb-shell">
      <div class="cb-bar">
        ${headerLeft}
        <button type="button" class="cb-copy" data-press data-cb-copy>${IC("copy")} 复制代码</button>
      </div>
      <div class="cb-pane is-on" data-cb-pane="main" data-raw="${esc(b.code || "")}">
        <pre class="cb-pre"><code>${renderCodeLines(b.code || "", lang, b.highlightLines)}</code></pre>
      </div>
      ${
        cmp
          ? `<div class="cb-pane" data-cb-pane="cmp" data-raw="${esc(cmp.code || "")}">
              <pre class="cb-pre"><code>${renderCodeLines(cmp.code || "", cmpLang, cmp.highlightLines)}</code></pre>
            </div>`
          : ""
      }
    </div>
    ${b.note ? `<div class="cb-note">${rich(b.note)}</div>` : ""}
    ${cmp && cmp.note ? `<div class="smooth-fold" data-cb-cmp-note><div class="smooth-fold-in"><div class="cb-note">${rich(cmp.note)}</div></div></div>` : ""}
  </section>`;
}

export const CODE_BLOCK_JS = `
(function(){
  document.querySelectorAll("[data-code-card]").forEach(function(card){
    var seg=card.querySelector(".cb-seg");
    if(seg){
      seg.addEventListener("click",function(e){
        var b=e.target.closest&&e.target.closest("[data-cb-tab]");
        if(!b) return;
        var t=b.getAttribute("data-cb-tab");
        seg.querySelectorAll("[data-cb-tab]").forEach(function(x){x.classList.toggle("is-on",x===b);});
        if(window.__labSyncSlider) window.__labSyncSlider(b);
        card.querySelectorAll("[data-cb-pane]").forEach(function(p){
          p.classList.toggle("is-on",p.getAttribute("data-cb-pane")===t);
        });
        var cn=card.querySelector("[data-cb-cmp-note]");
        if(cn) cn.classList.toggle("is-open", t==="cmp");
      });
    }
    var cp=card.querySelector("[data-cb-copy]");
    if(cp){
      var origHtml=cp.innerHTML, cpTimer=0;
      cp.addEventListener("click",function(){
        var active=card.querySelector("[data-cb-pane].is-on");
        var raw=active?active.getAttribute("data-raw"):"";
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(raw).catch(function(){});
        }
        cp.classList.add("is-copied");
        cp.textContent="✓ 已复制";
        clearTimeout(cpTimer);
        cpTimer=setTimeout(function(){
          cp.classList.remove("is-copied");
          cp.innerHTML=origHtml;
        },1300);
        if(window.__learnToast) window.__learnToast("已复制代码片段");
      });
    }
  });
})();
`;
