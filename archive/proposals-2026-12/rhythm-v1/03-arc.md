# 方案 03 · 配速曲线

前两个方案管页内。这一个管整节。

一节 90 分钟天然有起伏。开头建立动机是缓坡，核心方法是陡坡，例题群是长坡，坑是急转弯，速记是平台。把这个起伏显式定义出来，页面就有了地形。地形不只在页内可见，目录和首页也能看到。

这一份是可选的第二阶段实验，必须在 01 和 02 验收通过之后才动手。

---

## 一 体验定义

### 四个固定段落弧

不许多，不许少，命名固定。名字固定是为了让六节之间可比。

| id | 名称 | 承担什么 | 典型区块 |
|---|---|---|---|
| `setup` | 建立动机 | 为什么学，直觉从哪来 | `tip` `why` |
| `core` | 核心方法 | 公式、流程、判据 | `formula` `table` `steps` `goals` |
| `drill` | 上手 | 例题群 | `example` |
| `settle` | 收口 | 坑、自测、速记、题型表 | `pitlist` `drill` `recap` `table` |

### 段必须连续

一个弧不能出现两次。`setup` 只能是最前面那一段，不能中间又回到 `setup`。

这条约束看起来很硬，其实是这个方案成立的前提。节奏是时间的形状，时间不能倒流。允许回跳，曲线就变成了标签，标签是可以藏在任何地方的，那就不叫节奏了。

### 三条可见物

**页内段带。** 放在标题下的胶囊行之后，一条 10px 高的横带，分成四段，段与段之间留 5px 空隙。段的高度表示配速，慢的高，快的矮，底边对齐。颜色统一用 `--line-soft`，不引入第二种含义的颜色。

**目录与首页的迷你地形线。** 每节名字旁边一个极小的字形，宽度表示内容量，高度表示配速。

**页内无文字。** 段带不写字，不标段落名。名字只放在 `title` 属性里，鼠标悬停才出现。理由是一旦标了字，读者会开始读标签，节奏就变成了目录。

---

## 二 数据层

### meta.arc

在 `content.json` 的 `meta` 里加一个数组。顺序就是页面顺序。

```json
"arc": [
  { "id": "setup",  "label": "为什么要拆", "pace": 1 },
  { "id": "core",   "label": "四种分母",   "pace": 3 },
  { "id": "drill",  "label": "上手",       "pace": 2 },
  { "id": "settle", "label": "收口",       "pace": 1 }
]
```

`pace` 是这个段的基调，1 到 3，含义和 01 完全一致。段基调会作为该段内未单独标 `pace` 的区块的默认值。

### 区块的 arc 字段

每个 block 加 `"arc": "setup"`。必填，不填构建失败。

### 校验五条

1. 有 `meta.arc` 但某个 block 没写 `arc`，报错。
2. block 的 `arc` 不在 `meta.arc` 的 id 里，报错。
3. 同一个弧被拆成不连续的两段，报错。
4. `meta.arc` 里某个弧一个区块都没有，报错。
5. 弧的数量不等于 4，警告但不阻断。允许三段的短节，不许超过五段。

五条全部在构建期查，任何一条失败就 `process.exitCode = 1`。这一层不能警告了事，因为段带会画错。

### 7.4 的落法

7.4 现在 17 块，顺序是 `tip why table formula goals steps example×7 pitlist drill recap table`。按连续性切成四段。

```
setup   tip why                                    2 块
core    table formula goals steps                  4 块
drill   example × 7                                7 块
settle  pitlist drill recap table                  4 块
```

慢读基调给 `core` 和 `drill`，`setup` 和 `settle` 快。整体慢读占比 65%，会触发 01 的警告，这是正常的，段基调不是逐块配速。解决方式是段内个别区块单独标 `pace`，把例 3 到例 7 降到 2。

---

## 三 构建器改动

文件 `src/build.mjs`。

### 1 常量

```js
// ── 节奏：段落弧 ──
const ARC_H = { 1: 4, 2: 7, 3: 10 };   // 段带高度，单位 px
const ARC_MIN = 6;                      // 段带最小占比，百分比
```

### 2 校验

放在读 `content.json` 之后，渲染之前。

```js
function validateArc(content, secId) {
  const arc = content.meta && content.meta.arc;
  if (!arc) return true;
  const ids = arc.map((a) => a.id);
  const order = [];
  for (const b of content.blocks) {
    if (!b.arc) {
      console.error(`✘ ${secId} 有一个 ${b.type} 区块没标 arc`);
      return false;
    }
    if (!ids.includes(b.arc)) {
      console.error(`✘ ${secId} 的 arc "${b.arc}" 不在 meta.arc 里`);
      return false;
    }
    if (order.length && order[order.length - 1] !== b.arc && order.includes(b.arc)) {
      console.error(`✘ ${secId} 的 arc "${b.arc}" 被拆成了不连续的两段`);
      return false;
    }
    order.push(b.arc);
  }
  const missing = ids.filter((id) => !order.includes(id));
  if (missing.length) {
    console.error(`✘ ${secId} 的 arc ${missing.join(" / ")} 没有任何区块`);
    return false;
  }
  if (arc.length !== 4) console.warn(`⚠ ${secId} 有 ${arc.length} 段弧，标准是 4 段`);
  return true;
}
```

### 3 段带

```js
/**
 * 段带。宽度按段内字符量分配，高度按段基调。
 * 不标文字，段名只进 title。
 */
function arcBar(content) {
  const arc = content.meta && content.meta.arc;
  if (!arc) return "";
  const groups = arc.map((a) => ({
    ...a,
    size: content.blocks
      .filter((b) => b.arc === a.id)
      .reduce((n, b) => n + JSON.stringify(b).length, 0),
  }));
  const total = groups.reduce((n, g) => n + g.size, 0) || 1;
  const segs = groups.map((g) => {
    const w = Math.max(ARC_MIN, (g.size / total) * 100);
    return `<span data-a="${g.id}" title="${g.label}"
      style="flex:${w.toFixed(1)} 0 0;height:${ARC_H[g.pace] || 7}px"></span>`;
  }).join("");
  return `<div class="arcbar" role="img" aria-label="本节结构">${segs}</div>`;
}
```

### 4 插入位置

`sectionPage` 里，`.meta` 那个 div 之后，`paced` 容器之前。

```html
<div class="meta">…</div>
${arcBar(content)}
<div class="paced">
```

### 5 首页与目录

`flat` 里的每一项在渲染循环中补一个字段。现在循环里已经有 `f.hasContent = true`，在同一处加。

```js
if (content.meta && content.meta.arc) {
  f.shape = content.meta.arc.map((a) => ({
    p: a.pace || 2,
    n: content.blocks.filter((b) => b.arc === a.id).length,
  }));
}
```

首页列表项里，标题后面插一个字形。

```js
const spark = (s) => {
  if (!s.shape) return "";
  const bars = s.shape.map((g) =>
    `<span style="width:${Math.min(14, Math.max(3, g.n * 2))}px;height:${ARC_H[g.p] || 7}px"></span>`
  ).join("");
  return `<span class="spark" aria-hidden="true">${bars}</span>`;
};
```

列表项改成三段式，标题、字形、状态。

```html
<li style="display:flex;align-items:center;gap:10px;…">
  <a …>${s.id} ${s.title}</a>
  ${spark(s)}
  <span style="margin-left:auto;…">可学 / 待写</span>
</li>
```

---

## 四 样式改动

追加到 `styleguide/flow.css`。

```css
/* ══ 段落弧带 ══ */
.arcbar {
  display: flex;
  align-items: flex-end;
  gap: 5px;
  height: 10px;
  margin: 0 0 22px 26px;   /* 和正文左边缘对齐 */
}
.arcbar span {
  background: var(--line-soft);
  border-radius: 3px;
  min-width: 12px;
}

/* 首页迷你地形线 */
.spark {
  display: inline-flex;
  align-items: flex-end;
  gap: 2px;
  height: 10px;
  flex: 0 0 auto;
}
.spark span {
  background: var(--line-soft);
  border-radius: 1px;
}

@media (max-width: 860px) {
  .arcbar { margin-left: 18px; height: 8px; }
  .arcbar span { min-width: 8px; }
}
```

高度由内联 style 给，因为每一段不同。这不是魔法数字，是数据驱动的输出，可以接受内联。

---

## 五 明确不做

- 不给段带加颜色区分。四个 Arc 用四种颜色会让页头变成图例，读者开始读图例而不读内容。
- 不在段带上写字。理由同上。
- 不做交互。点击段带跳转属于导航，不属于节奏，会把这个方案变成另一个东西。
- 不做 `scroll` 联动的高亮。那需要运行时 JS，违反共同约束第 2 条。
- 不把这套弧结构套到首页的课程卡上。首页只需要每节的迷你字形，不需要整门课的大地形。

---

## 六 验收

1. 7.4 页面上出现一条四段的灰带，宽度比例大致是 2 比 4 比 7 比 4，`drill` 那段最长。
2. 鼠标悬停每一段能看到中文段名。
3. 首页 7.4 那一行出现迷你字形，宽窄和高低都能看出差别。
4. 故意把 7.4 的一个 block 的 `arc` 删掉，重新构建，必须报错退出，且 `index.html` 不被覆盖。
5. 故意把某个 arc 改成不连续，重新构建，必须报错。
6. `verify.py` 全绿。

第 4 和第 5 条是这一轮的重点。这一层的数据错了，页面上不会明显看出来，只会画出一条错误的曲线，而且看不出来是错的。所以校验必须真的拦住。

---

## 七 上线节奏

先在 7.4 上跑一周。

这一周里每天打开一次，看那条灰带会不会让你对"这节有多长"的判断发生变化。如果一周后你对它完全无感，就说明这个方案对你的学习没用，直接删掉，把 `meta.arc` 和 `flow.css` 里这一段一起去掉，不留垃圾。

节奏类改造最大的风险是"看起来很有设计感但实际没用"。所以每一条都要有一个明确的淘汰判断，不要因为花了时间就留着。
