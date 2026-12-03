# 方案 01 · 停顿块

用间距表达阅读速度。慢的地方留出空白，空白里放一条短竖线，读者把它读成休止符而不是排版失误。

---

## 一 体验定义

三档，只有三档，不要加第四档。

| 档 | 间距 | 标记 | 用在哪 |
|---|---|---|---|
| 快 `pace=1` | 12px | 无 | 一句话、目标、速记 |
| 中 `pace=2` | 24px | 无 | 步骤、自测、表格 |
| 慢 `pace=3` | 64px | 2px × 40px 短竖线 | 动机、核心公式、例题、坑 |

相邻两个区块的间距取两者中较大的那一档。这样重的区块前后都会自然获得空间，作者不需要同时标前后。

标记的位置贴着正文左边缘，不居中。理由是页面所有卡片左对齐，竖线落在左边缘才像乐谱的小节线，落在中间会变成装饰。

---

## 二 数据层

### schema 改动

`schema/content.schema.json` 的 `blocks.items.oneOf` 里，每个分支都加同一个可选字段。为了不重复写十一次，可以改成在 `blocks` 层级用一个 `$defs` 里的公共属性，但最快的方式是每个分支各加一行。

```json
"pace": {
  "type": "integer",
  "enum": [1, 2, 3],
  "description": "阅读配速。1 快 / 2 中 / 3 慢。缺省按 2 处理。"
}
```

### content.json 改动

每个 block 加可选 `"pace"`。缺省值在构建器里给，不在 JSON 里写满。

按类型先批量套一版基线，再人工调。

| 区块类型 | 基线 pace | 理由 |
|---|---|---|
| `tip` | 1 | 一句话，要快，读慢了就散了 |
| `why` | 3 | 建立直觉的地方，最容易滑过去 |
| `formula` | 3 | 公式必须停下来看 |
| `goals` | 1 | 清单，扫 |
| `steps` | 2 | 流程，跟着走 |
| `example` | 3 | 例题是全节最重的负载 |
| `pitlist` | 3 | 坑要重读 |
| `drill` | 2 | 自测本来就是慢的，不需要再标 |
| `recap` | 1 | 收口，快 |
| `table` | 2 | 查表 |

### 两条硬指标

构建时统计，超了就打印警告。只警告，不阻断。

- 一节里 `pace=3` 的区块不超过 40%。
- 连续 `pace=3` 不超过 3 块。

理由写在 README 末尾那句。节奏靠对比，全慢等于全快。7.4 现在 17 块，按基线算慢读有 12 块，占 71%，必须人工下调到 7 块以内。

### 7.4 的建议分档

按当前 17 块的顺序给一版参考，执行端可以微调但要保持慢读不超 7 块。

```
tip       1
why       3
table     2
formula   3
goals     1
steps     2
example1  3
example2  3
example3  2
example4  2
example5  3
example6  2
example7  2
pitlist   3
drill     2
recap     1
table     2
```

慢读 6 块，占 35%，最长连续慢读 2 块，符合指标。

---

## 三 构建器改动

文件 `src/build.mjs`。

### 1 新常量

放在 `RENDER` 之前。

```js
// ── 节奏：停顿间距 ──
const PACE_GAP = { 1: 12, 2: 24, 3: 64 };
const PACE_DEFAULT = {
  tip: 1, why: 3, formula: 3, goals: 1, steps: 2,
  example: 3, pit: 3, pitlist: 3, drill: 2, recap: 1, table: 2,
};
const paceOf = (b) => b.pace || PACE_DEFAULT[b.type] || 2;
```

### 2 生成区块流

原来的写法在第 309 行，一句 join。

```js
const body = content.blocks.map((b) => (RENDER[b.type] || (() => ""))(b)).join("\n");
```

改成调用新函数。

```js
const body = pacedBody(content.blocks);
```

新函数放在 `sectionPage` 之前。

```js
/**
 * 区块之间插停顿。
 * 间距取相邻两块中较大的一档，重的块前后都自动获得空间。
 * 标记只在最慢那档出现，其余档位留纯空白。
 */
function pacedBody(blocks) {
  const out = [];
  blocks.forEach((b, i) => {
    if (i > 0) {
      const g = PACE_GAP[Math.max(paceOf(blocks[i - 1]), paceOf(b))];
      out.push(`<div class="rest" data-gap="${g}" aria-hidden="true">${g === 64 ? "<i></i>" : ""}</div>`);
    }
    out.push(applyMeasure((RENDER[b.type] || (() => ""))(b), b));
  });
  return out.join("\n");
}
```

`applyMeasure` 在方案 02 里定义。做 01 的时候先写一个原样返回的空壳，等 02 再补。

### 3 外层容器

`sectionPage` 里 `<main>` 内部，把 `body` 包一层。

```html
<main>
  ...标题区...
  <div class="paced">
${body}
  </div>
</main>
```

`.paced` 是给 CSS 用的作用域，也方便以后只对部分页面启用。

### 4 配速校验

在写盘之后加一个检查函数，遍历所有节。

```js
function checkPace(sec, blocks) {
  const slow = blocks.filter((b) => paceOf(b) === 3).length;
  const ratio = slow / blocks.length;
  let run = 0, maxRun = 0;
  blocks.forEach((b) => {
    if (paceOf(b) === 3) { run += 1; maxRun = Math.max(maxRun, run); }
    else run = 0;
  });
  if (ratio > 0.4) console.warn(`⚠ ${sec} 慢读占比 ${Math.round(ratio * 100)}%，超过 40%`);
  if (maxRun > 3) console.warn(`⚠ ${sec} 连续慢读 ${maxRun} 块，节奏会塌`);
}
```

在读取 content.json 之后调用 `checkPace(sec.id, content.blocks)`。

不要设 `process.exitCode`。这是审美判断，不是错误。

---

## 四 样式改动

新建 `styleguide/flow.css`。这一层是流动层，和组件层分开，因为组件层管长相，流动层管时间。

```css
/* ============================================
   Learn · 流动层（Flow）
   节奏：停顿间距 / 行长调制 / 段落弧带
   依赖 tokens.css + base.css + components.css
   ============================================ */

/* ══ 停顿块 ══ */
/* 启用停顿之后，卡片自己的下边距必须归零，间距只能有一个来源 */
.paced > .card { margin-bottom: 0; }

.rest {
  position: relative;
  height: var(--g, 24px);
  margin-left: 26px;         /* 与卡片内边距对齐，竖线落在正文左边缘 */
}
.rest[data-gap="12"] { --g: 12px; }
.rest[data-gap="24"] { --g: 24px; }
.rest[data-gap="64"] { --g: 64px; }

.rest i {
  position: absolute; left: 0; top: 50%;
  transform: translateY(-50%);
  width: 2px; height: 40px;
  background: var(--line-hair);
  border-radius: 1px;
}
```

然后在 `build.mjs` 的 CSS 数组里加第四个文件。

```js
const CSS = ["tokens.css", "base.css", "components.css", "flow.css"]
  .map((f) => fs.readFileSync(path.join(SG, f), "utf8"))
  .join("\n");
```

### 响应式

手机端整体收紧，因为 64px 在 390 屏上已经是一大块留白。

```css
@media (max-width: 860px) {
  .rest { margin-left: 18px; }
  .rest[data-gap="12"] { --g: 10px; }
  .rest[data-gap="24"] { --g: 20px; }
  .rest[data-gap="64"] { --g: 40px; }
  .rest i { height: 28px; }
}
```

---

## 五 明确不做

- 不给停顿块加动画、渐变、图标、编号。
- 不在第一块之前插停顿。标题区和第一个区块之间的距离由 `h1` 的 margin 控制，不归节奏管。
- 不让停顿块的间距随视口宽度连续变化。三档就是三档，连续变化会让节奏变成噪音。
- 不改 `.tip` 和 `.recap` 自身的内边距。那两个是色块，节奏作用在它们与邻居之间，不在内部。

---

## 六 验收

做完只改 7.4，然后看这四条。

1. 1280 宽度下打开 `courses/math105/ch7/7.4/index.html`，`why` 卡片之前和 `pitlist` 之前能明显看到 64px 空档，空档里有短竖线，其余地方是纯白。
2. 390 宽度下总高度增加不超过 8%。用浏览器控制台量一次 `document.body.scrollHeight`。
3. `verify.py` 七项全绿。特别注意横向溢出必须是 0，因为 `margin-left` 配 `width:auto` 在某些情况下会撑宽。
4. 构建日志里没有出现 `⚠` 型的配速警告。

通过之后，把 `pace` 铺到 7.1 到 7.8 其余五节。每节单独套基线再人工调，不要一套全改。
