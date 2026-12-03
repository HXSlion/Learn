# 01 · 复制

把一张卡片的内容原样取出来，格式化成一段可以粘进任何 AI 的文本。

---

## 一 为什么不能取 DOM

`element.innerText` 拿到的是渲染结果，这里有三个坑。

**公式会变成两份。** KaTeX 给每个公式生成 MathML 和 HTML 两套结构，一个给读屏，一个给人看。直接取文本，得到的是一串重复的符号和隐藏字符。

**折叠的答案会消失。** `<details>` 关闭时内容 `display:none`，`innerText` 返回空。复制出来的例题只有题干。

**表格会塌。** 手机端表格用 `display:block` 转成卡片布局，`innerText` 拿到的是被打散的单元格，不是一张表。

结论只有一条。复制源必须是原文，不是渲染结果。

---

## 二 构建期内嵌

`build.mjs` 里已经有每个 block 的 JSON，顺手转成纯文本，序列化成一个数组写到页面末尾。

```js
// build.mjs，sectionPage 的返回值里，</body> 之前
<script>window.__LEARN_COPY=${JSON.stringify(
  content.blocks.map((b) => copyText(course, chapter, section, b))
)}</script>
```

浏览器端零格式化逻辑，只按下标取字符串。这样做有三个好处，格式可以单独打磨而不影响渲染，不存在 KaTeX 双份文本的问题，体积也可控。

体积。7.4 全节文本约 4000 字，JSON 化后约 12KB。现有页面 665KB，增量百分之二。

---

## 三 文本格式

这一段决定外部 AI 的回答质量，比想象的更重要。不要只复制正文。

```
我在自学微积分 II（Calculus II），教材 Stewart, Early Transcendentals 9e。
当前是第 7 章 积分技巧，7.4 有理函数积分（Integration of Rational Functions）。

下面这张卡片来自我的导学案。请就它回答，不要直接给最终答案，
先指出我可能卡住的地方。

────────
【例题 3 · 部分分式，代值法】

题干
$x^2-1$

解答
1. 因式分解  $x^2-1=(x-1)(x+1)$
2. 设  $\dfrac{1}{x^2-1}=\dfrac{A}{x-1}+\dfrac{B}{x+1}$
3. 代值求系数，取 $x=1$ 得 $A=\tfrac12$

验算
把结果求导，回到原式
────────

我的问题
```

三处设计要认真对待。

**开头给教材和章节。** 模型知道你在用 Stewart，术语和记号会对齐，不会用另一本书的约定回答你。

**中间给显式的人物设定。** “不要直接给最终答案，先指出我可能卡住的地方”这一句，是把外部 AI 从答题器变成解释器的唯一开关。复制出去的内容改了，回答的性质也变了。

**结尾留空行加“我的问题”。** 粘贴之后光标正好落在那儿。这是整套设计里最便宜的一个提示，它把复制变成了开始提问。

---

## 四 生成函数

在 `build.mjs` 里加一个 `copyText`，按区块类型分派。这不是 `RENDER` 的逆函数，只是取文本，别复用渲染逻辑。

```js
const plain = (s) => String(s || "")
  .replace(/\*\*(.+?)\*\*/g, "$1");   // 去加粗标记

function copyText(course, chapter, section, b) {
  const head =
    `我在自学${course.title}（${course.titleEn}），教材 Stewart 9e。\n` +
    `当前是${chapter.title}，${section.id} ${section.title}（${section.titleEn}）。\n\n` +
    `下面这张卡片来自我的导学案。请就它回答，不要直接给最终答案，` +
    `先指出我可能卡住的地方。\n\n────────\n`;
  const foot = "\n────────\n\n我的问题\n";
  return head + blockText(b) + foot;
}

function blockText(b) {
  switch (b.type) {
    case "tip":
      return `【一句话】\n${plain(b.text)}`;
    case "why":
      return `【为什么】\n${plain(b.text)}` + (b.sub ? `\n\n${plain(b.sub)}` : "");
    case "formula":
      return [
        `【核心公式】${plain(b.title || "")}`,
        b.latex ? `$$${b.latex}$$` : "",
        b.text ? plain(b.text) : "",
        b.latex2 ? `$$${b.latex2}$$` : "",
        b.warn ? `注意  ${plain(b.warn)}` : "",
      ].filter(Boolean).join("\n");
    case "goals":
      return `【本节目标】\n` + b.items.map((s, i) => `${i + 1}. ${plain(s)}`).join("\n");
    case "steps":
      return `【步骤】\n` + b.steps.map((s, i) => `${i + 1}. ${plain(s.b)}  ${plain(s.text)}`).join("\n");
    case "example":
      return [
        `【例题】${plain(b.label || "")}`,
        `题干\n${plain(b.stem)}`,
        `解答\n` + b.answer.map((a, i) => `${i + 1}. ${plain(a.b)}  ${plain(a.text)}`).join("\n"),
        (b.answerLatex || []).map((l) => `$$${l}$$`).join("\n"),
        b.verify ? `验算\n${plain(b.verify)}` : "",
      ].filter(Boolean).join("\n\n");
    case "pit":
    case "pitlist": {
      const items = b.items || [{ title: b.title, text: b.text }];
      return `【坑】${plain(b.title || "")}\n` +
        items.map((it, i) => `${i + 1}. ${plain(it.title)}\n   ${plain(it.text)}`).join("\n");
    }
    case "drill":
      return `【自测】\n` + b.items.map((it, i) =>
        `${i + 1}. ${plain(it.q)}\n   答  ${plain(it.a)}`).join("\n");
    case "recap":
      return `【一页速记】\n` + b.items.map((s, i) => `${i + 1}. ${plain(s)}`).join("\n");
    case "table":
      return [
        `【对照表】${plain(b.title || "")}`,
        `| ${b.head.map(plain).join(" | ")} |`,
        `| ${b.head.map(() => "---").join(" | ")} |`,
        ...b.rows.map((r) => `| ${r.map(plain).join(" | ")} |`),
        b.note ? plain(b.note) : "",
      ].filter(Boolean).join("\n");
    default:
      return "";
  }
}
```

几个要点。

- 公式用 `$$...$$` 包整行，`$...$` 留在行内。外面的大模型都认这两套定界符，不要转成 Unicode。
- `answerLatex` 单独成行，因为那是推导的结果行，混进句子会乱。
- 表格转成 Markdown 表格，模型读表格比读散句准。
- 折叠内容全部展开，复制出去的是完整一题，不是半题。

---

## 五 动作实现

三个动作对应三个函数，注册在一个表里。

```js
const ACTIONS = {
  copy(idx) { return copyToClipboard(window.__LEARN_COPY[idx]); },
  ask(idx)  { return copyToClipboard(window.__LEARN_COPY[idx], "已复制，去粘贴给 AI"); },
  note(idx) { return openNoteBox(idx); },
};
```

`copy` 和 `ask` 第一版可以是同一个实现，区别只在提示文案。等外部 AI 有了固定入口，`ask` 再改成带 URL 参数的跳转。

`note` 第一版只做一个最小实现，在卡片下方插入一个纯文本小卡，内容存 `localStorage`。这一条可以推迟到第二轮，不阻塞复制上线。

---

## 六 剪贴板降级

`navigator.clipboard` 只在安全上下文可用，也就是 `https` 或 `localhost`。用 `file://` 双击打开时它是 `undefined`。

而双击打开是这个项目的主要用法。所以降级不是可选项。

```js
async function copyToClipboard(text, okText) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return flash(okText || "已复制");
    }
  } catch (e) { /* 落到下面 */ }

  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;top:-9999px;left:0;opacity:0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
  ta.remove();
  return ok ? flash(okText || "已复制") : fallbackBox(text);
}
```

`fallbackBox` 是把文本塞进一个可见的文本框并全选，让用户自己按 Ctrl+C。难看，但比无声失败好。

Safari 上 `execCommand` 偶发返回 `false`，不要假设它一定成功，按返回值分支。

---

## 七 验收

1. 复制 7.4 的例题 3，粘进记事本，公式是 `$x^2-1$` 这样的原文，不是乱码，也不是两份。
2. 复制一张答案折叠着的例题，答案在里面，六步都在。
3. 复制 7.2 的一张表，粘出来是 Markdown 表格，列数正确。
4. 用 `file://` 双击打开，复制仍然成功。
5. 复制 7.4 全部 17 块，逐块检查有没有空文本。空文本说明某个类型没进 `blockText` 的 switch。
