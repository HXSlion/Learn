# 交互层踩坑记录（可复用）

> 这份文档只写**能迁移到别的项目**的经验。
> 具体代码在 `reveal.css` / `reveal.js`，这里记的是判断依据。

---

## 一、CSS 层面的四类死锁

「鼠标移过去、界面就缩回去」这个问题我踩了**四遍**，每次根因不同但形状一样。按发现顺序：

### 1. 命中区盖住目标

热区 `right:0`、`z-index:3`，书签 `right:0`、`z-index:1` —— 热区压在书签上面，
鼠标看着点到按钮，实际全被热区吃掉。**按钮完全没反应**。

规律：**任何透明命中区都必须让开它想触发的目标**。透明 ≠ 不参与命中判定。

### 2. 展开条件互相排斥（真正的死锁）

```css
/* 展开条件 A */
.block:has(.hotzone:hover) > .tray{pointer-events:auto}
/* 展开条件 B */
.block:has(.tray:hover) > :first-child{transform:...}
```

A 让书签能被 hover，B 靠书签 hover 保持展开。但 A 只在 `.is-open`（JS 状态）下生效，
纯 CSS 悬停不会加 `.is-open` —— **B 永远等不到**。

规律：**「展开条件」不能依赖「展开之后才成立的东西」**。这是自指循环。

### 3. 两段 hover 区域之间的空档

热区在卡片内、书签在卡片外，两者相邻但不重叠。
指针从热区移向书签的瞬间：离开热区 → A 失配；还没进书签 → B 不成立。
**两条规则同时失效，界面闪回收起态。**

规律：**相邻的两个 hover 区必须有重叠，或者用第三种状态兜住中间那段**。
现在的做法是让 `pointer-events` 常驻，不再靠状态开关切换。

### 4. 点击后状态残留

点完按钮卡片滑回，指针还停在按钮上 → hover 立刻又把它推出去。
视觉上就是「点了没用，卡片弹回来又弹出去」。

规律：**任何「点击后应该离开」的交互，都要显式抑制 hover 一段时间或直到指针离开**。

---

## 二、视觉几何的三个陷阱

### 1. 圆角半径是隐形的占位

卡片 `border-radius: 20px`，书签从 `top:14px` 开始 —— 书签顶边正好落在圆角拐弯处，
两个圆角挨着，**看起来像书签右上角被切了一刀**。

规律：**贴着圆角容器放元素，起始偏移必须 ≥ 圆角半径 + 描边宽度**。
这个数算得出来，别靠试。

### 2. 裁剪会吃掉「露出来」的那一半

用 `clip-path` 做抽出动画，看起来是「从右往左渐显」，不是「从底下冒出来」。
**裁剪改的是可见区域，位移改的是位置** —— 想表达「被抽出来」只能用位移。

### 3. 伪元素压在裸文本上

`::before` 是定位元素，`z-index:0` 会盖住 `z-index:auto` 的**裸文本节点**。
双层书签实现时，文字直接消失，只看到一条空白纸带。

规律：**任何用伪元素做背景的实现，文字必须包一层元素并显式提层级**。
（`isolation:isolate` + `<span>` + `position:relative;z-index:2`）

---

## 三、三个「看起来通过了但没生效」

### 1. 构建产物里的 JS 是源码文本

```js
// 错的：这是字面量，不是插值
const SCRIPT = `<script>\n  fs.readFileSync("x.js") +\n</script>`;
```

页面里那段「脚本」是 Node 源码，浏览器语法错误、一行不执行。
但构建日志一切正常：`✔ 详细页 12 个`。

规律：**构建成功 ≠ 产物可运行**。加交互后必须验证产物里**没有 Node API 残留**。

### 2. 同步读 transform 读到的是动画起点

`classList.add('is-open')` 之后立刻读 `getBoundingClientRect()`，拿到的是**起点**，
因为 220ms 过渡还没开始跑。误判成「样式没生效」。

规律：**验证过渡效果，要么关掉 `transition`，要么等 `transitionend` / `requestAnimationFrame` 两帧**。

### 3. 内联 style 压住 class 过渡

拖动时写 `style.transform`，松手必须**清空它**（`= ""`），不能只删 class。
否则内联样式优先级更高，class 的过渡永远不生效，卡片卡在拖动位置。

---

## 四、验证方法

### 合成事件测交互

`check_design` / `look_design` 只看静态渲染，测不了交互。用合成 PointerEvent：

```js
card.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, clientX:x, clientY:y, pointerId:1}));
document.dispatchEvent(new PointerEvent('pointermove', {bubbles:true, clientX:x-25, ...}));
document.dispatchEvent(new PointerEvent('pointerup', {...}));
```

### `:hover` 的替代品

CSS `:hover` **无法用 JS 触发**。要测 hover 链路，把产物里的 `:hover` 全局替换成 `.hov`，
然后手动加/删 class —— 这样能精确模拟「指针从 A 移到 B」的中间状态。

这是唯一能验证「两段 hover 区之间有没有空档」的方法，静态截图永远看不出来。

### 把几何量成数字印在页面上

```js
d.textContent = 'trayL=' + tray.getBoundingClientRect().left.toFixed(1)
  + ' cardR=' + card.getBoundingClientRect().right.toFixed(1);
```

比截图目测准得多，而且能直接判断「重叠=false」这种布尔结论。

---

## 五、一条元规律

这套交互我改了六版（alpha 0.2 → 0.9），每版都是「修了一个问题，冒出下一个」。
事后看，**六个问题里有五个是同一个原因**：

> 用「状态」表达「空间关系」。

- 书签该不该可见 → 用 `opacity` / `clip-path` / `pointer-events` 开关表达
- 卡片该不该让位 → 用 `.is-open` class 表达

每次加一个状态开关，就多一组「两个开关不同步」的边界情况。

**最终方案是把它变回纯几何**：书签常驻在卡片下面，卡片移动多少就露多少。
没有一个开关需要被同步 —— 可见量 = 卡片位移量，**同一个数**。

这就是为什么最后一版改完就没有下一个 bug 了。

教训：**能用几何表达的，不要用状态表达**。
状态是二值的，几何是连续的；需要连续过渡的东西用二值状态表达，必然要补一堆边界处理。