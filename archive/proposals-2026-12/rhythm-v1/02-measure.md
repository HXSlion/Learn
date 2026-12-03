# 方案 02 · 栏宽调制

用行长控制扫视速度。重的地方窄，眼睛回扫距离短，自然慢下来。轻的地方宽，扫过去就完事。

---

## 一 体验定义

### 左边缘固定，右边缘呼吸

这一条是整个方案的基础，不要改成居中。

页面所有卡片左对齐，硬阴影固定在右下 4px。如果卡片宽度变化还居中，阴影会左右摇摆，读者会觉得版面在抖。左边缘稳定，右边缘伸缩，视觉上像一排左端对齐、右端参差的纸条，正好符合这套设计的贴纸语言。

### 三档宽度

| 档 | 宽度 | 用在哪 |
|---|---|---|
| `tight` | 34rem 约 544px | 动机、坑、例题内文 |
| `mid` | 41rem 约 656px | 目标、步骤 |
| `full` | 满栏 | 公式、表格、一句话、速记 |

34rem 在 16px 字号下约 34 个汉字宽。中文排版的经验区间是每行 25 到 40 字，34 落在中间偏紧，是慢读最舒服的位置。

### 两种作用方式

整卡收窄和卡内收窄是两件事，必须分开。

- **整卡收窄**用于纯散文卡片。`why`、`pitlist`、`goals`、`steps`。
- **卡内收窄**用于包含例题和答案的卡片。`example` 和 `drill` 的卡片保持满宽，只把里面的题干块和答案块压窄。

为什么分开。例题卡里有 `\qquad` 拆出来的公式、有推导行、有 `overflow-x`，整卡压窄会频繁触发你的公式缩放脚本，最后整页公式都比别人小一号，很难看。卡内压窄就没有这个问题，公式仍然拿满宽。

---

## 二 数据层

### schema 改动

每个区块分支加一个可选字段，和 `pace` 放在一起。

```json
"measure": {
  "type": "string",
  "enum": ["tight", "mid", "full"],
  "description": "栏宽档位。缺省按区块类型表处理。"
}
```

### 类型默认表

在构建器里给，不在 JSON 里写满。JSON 只在需要偏离默认时才写。

| 区块类型 | 默认 | 作用方式 |
|---|---|---|
| `why` | tight | 整卡 |
| `pit` | tight | 整卡 |
| `pitlist` | tight | 整卡 |
| `goals` | mid | 整卡 |
| `steps` | mid | 整卡 |
| `example` | full | 卡内 |
| `drill` | full | 卡内 |
| `tip` | full | 不加 |
| `formula` | full | 不加 |
| `table` | full | 不加 |
| `recap` | full | 不加 |

### 允许的覆盖

只允许往窄改，不允许往宽改。

`why` 如果是三行以内的小段落，可以覆盖成 `mid`。但 `table` 不许改成 `tight`，因为表格有 `min-width:520px`，塞进 544px 的卡片里只剩 24px 余量，一有内边距就溢出。

---

## 三 构建器改动

文件 `src/build.mjs`。这一步要和 01 一起做，因为两个方案共用一个改写函数。

### 1 常量

接在 01 的常量后面。

```js
// ── 节奏：栏宽 ──
const MEASURE_DEFAULT = {
  why: "tight", pit: "tight", pitlist: "tight",
  goals: "mid", steps: "mid",
  example: "full", drill: "full",
  tip: "full", formula: "full", table: "full", recap: "full",
};
const INNER_TIGHT = new Set(["example", "drill"]);
```

### 2 改写函数

01 里留的空壳换成这个。位置放在 `pacedBody` 之前。

```js
/**
 * 给卡片打两个标记。
 * data-m  整卡栏宽档位
 * data-mi 卡内收窄（只认 example / drill）
 * data-p  配速，手机端用它调行高
 *
 * .tip 渲染出来是 <div class="tip">，不是 .card，直接放过。
 */
function applyMeasure(html, b) {
  if (!html || !/^<section class="card/.test(html)) return html;
  // 表格有 min-width:520px，压窄必溢出，这里直接强制回 full
  const m = b.type === "table"
    ? "full"
    : (b.measure || MEASURE_DEFAULT[b.type] || "full");
  const inner = INNER_TIGHT.has(b.type) ? ' data-mi="tight"' : "";
  return html.replace(
    /^<section class="card/,
    `<section data-m="${m}"${inner} data-p="${paceOf(b)}" class="card`
  );
}
```

注意 `replace` 的匹配串故意不带右引号，这样 `class="card pitcard"` 也能命中，替换后属性顺序变了但语义不变，HTML 不关心属性顺序。

### 3 校验

加一条，不要把表格压窄。

```js
if (b.type === "table" && b.measure === "tight") {
  console.warn(`⚠ ${sec} 的表格被设成 tight，会溢出，已强制改回 full`);
}
```

执行端如果真这么写了，构建时自动改回，不要阻断。

---

## 四 样式改动

追加到 `styleguide/flow.css`，接在停顿块后面。

```css
/* ══ 行长调制 ══ */
/* 左边缘固定，右边缘呼吸。硬阴影在右下，居中会让阴影和留白互相打架。 */
.paced > .card[data-m="tight"] { max-width: min(100%, 34rem); }
.paced > .card[data-m="mid"]   { max-width: min(100%, 41rem); }
.paced > .card[data-m="full"]  { max-width: none; }

/* 卡内收窄：只压题干块，公式仍然拿满宽 */
.paced > .card[data-mi="tight"] .q { max-width: 34rem; }
```

`.q` 是例题和自测共用的题干外壳，压它就够了。`.stem` 和 `.sol` 都在里面，会跟着变窄。

### 为什么用 `min()`

`max-width:34rem` 在 1180px 以下、主栏只有 600 多像素时不会出问题，但在 860 到 1180 之间主栏变窄，如果哪天把主栏压到 500px 以下，34rem 反而会撑宽。`min(100%, 34rem)` 保证永远不超过容器。

这个写法在 `base.css` 里已经有先例，网格用的就是 `minmax(0,1fr)`，同一个道理。

### 响应式

手机上宽度已经只有 350 像素左右，再收窄没有意义，改为调制行高。

```css
@media (max-width: 860px) {
  .paced > .card[data-m] { max-width: none; }
  .paced > .card[data-mi="tight"] .q { max-width: none; }

  /* 慢读：行距拉开 */
  .paced > .card[data-p="3"] p { line-height: 2.15; }
  /* 快读：行距收紧 */
  .paced > .card[data-p="1"] p { line-height: 1.78; }
}
```

`2.15` 和 `1.78` 是安全值。`base.css` 里 `p:has(.katex)` 已经是 2.05，KaTeX 的上下标需要至少 2.0 才不会互相压，所以慢读往上加，快读也不能低于 1.78，否则含公式的段落会出问题。

如果某一段同时有公式和 `pace=1`，行高会被 `p:has(.katex)` 的 2.05 覆盖。这是对的，公式优先。

### 断点检查

三处要单独看。

- **1280 以上**，三栏，主栏约 820px，`tight` 的 544px 会明显偏左，右边缘留出大片米白。这是设计意图，不是 bug。
- **1180 到 860**，右栏消失，主栏变宽到约 700px，`tight` 仍然 544px，视觉对比会变弱，可以接受。
- **860 以下**，全部满宽，只有行高差异。

---

## 五 明确不做

- 不让卡片居中。理由见第一节。
- 不给 `formula` 和 `table` 收窄。一个要横滚，一个有最小宽。
- 不在卡片上加"阅读时长"之类的文字。那是另一件事，放进来会让节奏变成标签。
- 不用 `ch` 单位。中文字体的 `ch` 是按数字零的宽度算的，跟汉字宽度对不上，会差出一大截。
- 不改 `.tip`。它是全页唯一的大面积深青色块，压窄会破坏它的分量。

---

## 六 验收

1. 1280 下打开 7.4，`why` 卡片右边缘明显短于 `formula` 卡片，且左边缘对齐。
2. 量一次实际宽度。`document.querySelector('.card[data-m="tight"]').getBoundingClientRect().width` 应该在 540 到 548 之间。
3. `example` 卡片本身是满宽，里面的 `.q` 是 544px 左右。
4. 390 下所有卡片满宽，但 `pace=3` 的段落行距比 `pace=1` 大，肉眼能看出松紧。
5. `verify.py` 全绿，横向溢出 0。
6. 7.2 那一节有 4 张表 11 道例题，改完必须单独看一遍，确认公式没有被缩得过小。

第六条是这一轮最容易翻车的地方。7.2 的例题密度最高，卡内收窄之后 `.q` 只有 544px，有些长公式会触发 `OVERFLOW_FIT` 的缩放，`data-scaled` 属性会出现。允许出现，但缩放比例不能低于 92%，低于这个数就说明该拆公式了。
