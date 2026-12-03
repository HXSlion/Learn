# 内容与排版规范（工业标准）

> 这份文档记录我们从成熟规范里学到的硬规则。**每条都有出处，不是拍脑袋。**
> 新写一节内容前先过一遍，能避免 90% 的返工。

---

## 一、为什么要有这份文档

第一版三节写完，用户一次挑出了 5 类错误：

| 错误 | 表面现象 | 真实原因 |
|---|---|---|
| `$` 符号泄漏 | 标题显示成「核心技能 · 选 $u$」 | `hrich()` 把 LaTeX 源码当文字输出 |
| 公式显示成 `\int u\,dv` | 看到反斜杠命令 | 同上，走了不渲染的分支 |
| 表格手机上看不全 | 4 列压在 390px 里 | 只做了 `overflow-x:auto`，没做**结构转换** |
| 长公式跨行断裂 | 一行公式被切成 3 段 | 行内公式在窄屏必然折断，没有**升级策略** |
| 数字和文字叠在一起 | `∫e −x dx=−e` | 行内公式的高度大于 `line-height`，行盒溢出 |

**这五类问题在成熟产品里都有标准解法。下面就是。**

---

## 二、公式渲染：三条硬规则

### 规则 1：任何文本字段都必须过渲染函数

**错误做法**：
```js
const hrich = (t) => t.replace(/\$([^$]+)\$/g, "<i>$1</i>");  // ❌ 把源码当文字
```

**正确做法**：
```js
const hrich = (t) => bold(inline(String(t || "")));   // ✅ 交给 KaTeX
```

**检查方法**：构建后对页面做一次全文扫描，正文里的 `$` 和 `\command` 数量必须为 0。

```bash
grep -o '<div class="lbl">[^<]*\$' 页面.html    # 必须为空
grep -c '<i>\\' 页面.html                      # 必须为 0
```

> 出处：这是 MathJax、KaTeX、Notion、GitHub Markdown 的共同约定——
> **原文（source）和渲染结果（output）是两个世界，中间必须有一层转换，绝不能混用。**

### 规则 2：长公式必须独立成行，不能留在行内

**阈值：42 字符**（中文字符宽度下，390px 屏一行约能放 30 个公式字符）。

超过阈值时升级成独立块。**但必须用 `<span>` 不是 `<div>`**：

```html
<!-- ❌ 错误：div 不能出现在 p 内部，浏览器会自动闭合 p，把整张卡片拆散 -->
<p>文字 <div class="fx">公式</div> 文字</p>

<!-- ✅ 正确：span 合法，配 display:block 达到同样效果 -->
<p>文字 <span class="fxline">公式</span> 文字</p>
```

```css
.fxline{display:block;overflow-x:auto;text-align:center}
```

**还有一个坑**：`fxline` 里的 KaTeX 必须用 **inline 模式**，不能用 display 模式。
display 模式生成 `.katex-display`，它的行盒计算依赖块级上下文，塞进 span 里会导致**文字互相覆盖**。

> 出处：HTML 规范规定 `<p>` 的内容模型是 phrasing content，`<div>` 是 flow content，
> 不属于 phrasing content。浏览器容错时会自动闭合 `<p>`。这解释了为什么结构会散。

### 规则 3：含公式的行必须给足行高

**KaTeX 的上下标会让行盒比 `line-height` 高**——这是最常见的叠字原因。

```css
/* 普通中文段落 1.9 够；含公式的行要 2.2–2.5 */
.stem{line-height:2.5}      /* 题干 */
.sol p{line-height:2.25}    /* 答案 */
ul.goals li{line-height:2.2} /* 目标 */
```

> 出处：CSS 规范里行内盒的高度由内容决定，`line-height` 只是"建议值"，
> 内容更高时行盒会被撑高并**向上下溢出**，压到相邻元素。

---

## 三、响应式表格：必须做结构转换

### 为什么 `overflow-x:auto` 不够

横向滚动在小屏上是**反直觉的操作**——用户不知道右边还有内容，也不会主动去滑。

### 标准做法：窄屏转卡片

Material Design、Ant Design、Element Plus、Bootstrap 5 在移动端都采用这个方案：
**表头隐藏，每一行变成一张卡片，每个单元格带上自己的字段名。**

```css
@media (max-width:860px){
  .card thead{display:none}          /* 表头隐藏 */
  .card tr{display:block;border:1px solid;border-radius:10px;padding:10px 12px;margin-bottom:10px}
  .card td{display:block;border:0;padding:3px 0}
  .card td:first-child{font-weight:800;border-bottom:1px dashed}  /* 首列当标题 */
  .card td:not(:first-child)::before{
    content:attr(data-label) "：";    /* 关键：用 data-label 补回字段名 */
    color:var(--accent);font-weight:800
  }
}
```

**`data-label` 由构建器从表头自动注入**：

```js
<td data-label="${b.head[ci] || ""}">${rich(c)}</td>
```

**没有 `data-label` 的卡片表格是废的**——用户看到「次数降一」「更复杂」「u」，
完全不知道这三行在说什么。这是第一版犯的错。

> 出处：[Ant Design Table 的 responsive 属性](https://ant.design/components/table) 与
> [Bootstrap 5 的 responsive tables](https://getbootstrap.com/docs/5.3/content/tables/)
> 都提供 `breakpoint` 参数；Material 3 的 data table 在 compact 断点下直接切换成 list 布局。

---

## 四、触屏与可读性底线

| 项 | 标准 | 出处 |
|---|---|---|
| 最小点击区 | **44×44 pt** | Apple HIG（visionOS 60×60） |
| 正文字号 | ≥ 16px | Material / Apple 一致 |
| 辅助文字 | ≥ 12px | 低于 12px 中文几乎不可读 |
| 正文对比度 | ≥ 4.5:1 | WCAG 2.1 AA |
| 大号文字（≥18.5px 粗体） | ≥ 3:1 | WCAG 2.1 AA |
| 中文行高 | 1.8–2.0 | 方块字无升降部，行距不留够会糊 |

**这几条我们已经全部满足**（见 `design-system.md` 第二节的对比度表）。

---

## 五、网格布局的隐形陷阱

### `1fr` 会溢出，`minmax(0, 1fr)` 不会

```css
/* ❌ 内容比容器宽时，网格被撑破，整页横向滚动 */
.app{display:grid;grid-template-columns:1fr}

/* ✅ */
.app{display:grid;grid-template-columns:minmax(0,1fr)}
```

**原因**：`1fr` 等价于 `minmax(auto, 1fr)`，而 `auto` 的最小值是内容的 min-content 宽度。
内容宽于容器时，轨道会被撑到内容那么宽。

**这是移动端横向溢出的**头号原因**。** 排查顺序永远是：先查 grid 的 `1fr`，再查其他。

> 出处：CSS Grid 规范 §7.2.1 —— `flex` 尺寸的初始最小值是 `auto`，
> 而 `auto` 作为最小值时解析为 min-content。

---

## 六、内容层的检查清单

每次写完一节，跑这五项：

```bash
# 1. 正文里不能有裸 $ 或反斜杠命令
grep -c '\$' 页面.html          # 看残留
grep -c '<i>\\' 页面.html      # 必须 0

# 2. 表格必须有 data-label
grep -c 'data-label' 页面.html

# 3. 长公式必须有 fxline
grep -c 'fxline' 页面.html

# 4. 无死链
grep -o 'href="[^"]*"' 页面.html | while read h; do
  test -f "$(dirname 页面.html)/${h#href=\"}" || echo "缺 $h"
done
```

再用设计工具在 **390×844** 下量一遍：**超出屏幕 = 0，文字叠在一起 = 0，文字超出框 = 0**。

---

## 七、这次踩的坑（原始记录）

| # | 症状 | 根因 | 修法 |
|---|---|---|---|
| 1 | `核心技能 · 选 $u$` 显示原文 | `hrich` 用 `<i>$1</i>` 占位 | 改走 `inline()` |
| 2 | `\int u\,dv` 直接显示 | label 未过 `rich()` | 全部 label 走 `rich()` |
| 3 | 表格手机显示不全 | 只加横滚，没转卡片 | 卡片化 + `data-label` |
| 4 | 长公式断成 3 截 | 行内公式无升级策略 | >42 字符转 `fxline` |
| 5 | `∫e−x dx=−e` 叠字 | 行高 < 公式高度 | 含公式的行行高 2.2–2.5 |
| 6 | 卡片结构错乱 | 用 `<div>` 插进 `<p>` | 改用 `<span>` |
| 7 | fxline 内文字重叠 | display 模式 KaTeX 塞进 span | 改 inline 模式 |
| 8 | 整页横向溢出 | `grid-template-columns:1fr` | `minmax(0,1fr)` |

**8 个坑里有 6 个的共性是同一个：**
**把「看起来对」当成「结构对」。**

- 看起来是 `$u$`，但 DOM 里是文本 → 结构错
- 看起来是表格，但窄屏塌了 → 结构错
- 看起来是段落，但 div 把 p 闭合了 → 结构错
- 看起来是网格，但 1fr 撑破了 → 结构错

**验收不能靠眼睛看截图，要靠检查 DOM 和测量。**
---

## 八、第五轮：为什么「修了又坏」

用户连续报告了五轮 bug。复盘时发现：**前四轮都在修表象，没有一次碰到真根因。**

### 真根因：JSON 里的双反斜杠

内容用 JSON 存，LaTeX 用反斜杠。**这两者天然冲突**：

```json
{ "text": "$\\int x\\,dx$" }     ← JSON 里写 4 个反斜杠，解析后是 2 个
```

正确应该是：

```json
{ "text": "$\\int x\\,dx$" }     ← 解析后 1 个反斜杠 → KaTeX 正常
```

我们有三处内容写成了 `\\,`（解析后是两个反斜杠），KaTeX 把 `\\` 解释成**换行**，
于是 `\int\sin x\\,dx` 被解析成「∫sin x」+ 换行 +「,dx」——**公式从中间断开**。

**这就是所有「公式断裂」「符号乱」「括号不匹配」的总源头。**

修法：构建期检测双反斜杠并报错。

```js
// build.mjs
const doubleBackslash = [];
if (/\\\\/.test(tex)) doubleBackslash.push(tex);
```

### 另一类：字面量 \n

内容里写了 `\n\n`（反斜杠 + n，本意是分段），JSON 解析后是**字面的两个字符**，
不是换行符。渲染出来就是一段话挤在一起，或者被 `<br>` 硬折断。

**约定**：内容里用**真换行**分段，不用 `\n`。构建器把 `\n\n` 拆成多个 `<p>`，不是 `<br>`。

用 `<br>` 的问题：行距和段距分不开，一整段看起来像硬折行。

---

## 九、为什么「自动升级」是错的方向

我一开始做了个聪明设计：**行内公式超过 42 字符就自动变成独立块**。

结果连续翻车三次：

| 尝试 | 结果 |
|---|---|
| 用 `<div>` 包 | 破坏 DOM——div 不能出现在 p 里，浏览器自动闭合 p，卡片散架 |
| 改用 `<span>` + display 模式 KaTeX | 文字互相覆盖——display 模式依赖块级上下文 |
| 改用 `<span>` + inline 模式 | 能显示，但仍然会**误伤表格单元格和列表项** |

**最终方案：放弃自动判断，改成内容层显式标记。**

```
$短公式$        → 行内 KaTeX
⟦D:长公式⟧      → 独立块（作者显式声明）
latex 字段      → 独立块
```

**为什么这样更好**：

- 自动判断无法区分「表格单元格里的公式」（不能变块，会破表）和「散文里的公式」（必须变块）
- 显式标记把决策权交回作者，构建器只负责执行
- 出问题时定位明确：要么标记写错，要么没标记

> 这条经验可以推广：**当自动推断在多个上下文里给出矛盾结果时，说明它缺少必要信息。**
> 这时应该把决策上移给有信息的一方，而不是继续加规则。

---

## 十、这一轮踩的坑（累计 13 个）

| # | 症状 | 根因 | 修法 |
|---|---|---|---|
| 9 | `核心技能 · 选 $u$` 显示原文 | `hrich` 用 `<i>$1</i>` 占位，从未调 KaTeX | 改走 `inline()` |
| 10 | `\int u\,dv` 直接显示 | label 未过 `rich()` | 全部 label 走 `rich()` |
| 11 | 表格手机显示不全 | 只加横滚，没做结构转换 | 卡片化 + `data-label` |
| 12 | `data-label="$\theta$ 的范围"` | 表头带 LaTeX 直接进了属性 | 构建期剥离 `$` |
| 13 | 深色卡里公式白字压浅底 | `.fxline` 硬编码浅色背景 | 深色上下文反色 |
| 14 | **公式从中间断开** | **JSON 双反斜杠** | 构建期检测 + 修正内容 |
| 15 | 段落挤成一团 | 字面量 `\n` 当换行 | 转真换行，构建器分段 |
| 16 | 孤行一个句号 | 公式块后的标点在块外 | 标点吸进块内或删除 |

---

## 十一、验收清单（跑完才交）

```bash
node src/build.mjs                    # 必须输出「✔ 全部公式解析通过」
```

然后在设计工具里，**390×844 和 1280×800 各量一遍**：

| 指标 | 阈值 |
|---|---|
| 超出屏幕 | 0 |
| 文字叠在一起 | 0 |
| 文字超出框 | ≤ 2（KaTeX 分隔符的测量伪影可接受） |
| 对比度不够 | 0 |
| 页面不存在（死链） | 0 |
| 字体载不出来 | 0 |

**必须展开所有 `<details>` 再量一次**——折叠态的检测结果不可信。
---

## 十二、第六轮：横向滑动也算「显示不全」

用户报：手机上「公式没显示全，得在框里向左滑才能拨过去」。

### 为什么 CSS 修不好

`.fx{overflow-x:auto}` 让超宽公式**能滑动**——技术上「没截断」，所以我之前的验收清单里它不算问题。

但**横向滑动在手机上是不可发现的交互**：

- 没有滚动条（移动端默认隐藏）
- 没有渐变遮罩提示
- 用户看到的是一行完整的公式，不会想到右边还有

**结果：等于没显示。**

### 根因：一个字段里并排写了多个公式

```json
{ "latex": "\\sin^2x = \\frac{1-\\cos 2x}{2} \\qquad \\cos^2x = \\frac{1+\\cos 2x}{2}" }
```

在桌面上并排显示很好看。在 390px 屏上，两个公式宽度加起来约 480px，**必然超宽**。

### 修法：构建时按 `\qquad` 拆分，纵排

```js
const split = (tex) => String(tex)
  .split(/\\qquad|\\quad/)
  .map((s) => s.replace(/^[\s,]+|[\s,]+$/g, ""))
  .filter(Boolean);

const block = (tex) =>
  split(tex).map((one) => `<div class="fx">${K(one, true)}</div>`).join("");
```

内容层不用改——还是写 `\qquad`，构建器自动拆。**作者写并排，读者看纵排。**

### 更根本的：让页面自己报警

人工截图只截可视区，**发现不了横向溢出**。所以构建时给每个页面注入一段自检脚本：

```js
// 构建时注入，页面加载后自动跑
for (const e of document.querySelectorAll(".fx,.fxblock,.tablewrap")) {
  const need = e.querySelector(".katex")?.scrollWidth ?? e.scrollWidth;
  if (need - e.clientWidth > 2) {
    e.setAttribute("data-overflow-x", need - e.clientWidth);
  }
}
```

验收时一条命令查全部：

```bash
grep -c 'data-overflow-x' 页面.html    # 必须是 0
```

**这比 check_design 可靠**——check_design 看不到「能滑动但用户不会滑」这种情况，它能。

---

## 十三、用量成本（重要）

见 [`logs/cost-analysis.md`](../../logs/cost-analysis.md)。核心结论：

| 发现 | 数据 |
|---|---|
| 大额条目占比 | 24 条 / 328 条，占 75% 消耗 |
| 单次成本随会话增长 | 02:00 约 19 → 10:00 约 38，**翻倍** |
| 根因 | 每次请求重放全部对话历史 |

**四条省法**：

1. **长任务分段开新会话**——上下文越短越便宜，这是最大的一笔
2. **验收合并成一次**——不要「改一点验一次」
3. **能构建期检查的不要放运行时**——`node src/build.mjs` 免费，`check_design` 要开浏览器
4. **视觉验证只做一次**——结构确认后不再反复截图