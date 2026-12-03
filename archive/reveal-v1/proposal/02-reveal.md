# 02 · 揭示方式

动作层压在卡片下面。桌面靠悬停把边缘抽出来，移动靠拖拽把卡片推开。两种都是**卡片让位，动作层显现**，不是按钮浮在页面上。

---

## 一 共用部分

### 动作层结构

每张卡片后面跟一层底板，绝对定位，z-index 低于卡片。

```html
<section class="card" data-idx="7">
  …卡片内容…
</section>
<div class="tray" data-for="7">
  <button data-act="copy">复制</button>
  <button data-act="ask">去问</button>
</div>
```

卡片需要 `position: relative` 和 `z-index: 1`，底板 `z-index: 0`。卡片有不透明底色，天然盖住底板。

### 第一版只放两个动作

复制和去问。

不放三个，原因是几何。移动端底板的宽度等于卡片被推开的距离，两个按钮刚好，三个会把推开的距离逼到七八十像素，左边就裁得太过。

两个也够用。第三个动作等真有需求再加。

### 一屏只有一个

同一时刻只能有一张卡片处于打开态。打开新的，旧的立刻收回。

桌面靠 CSS 的 `:hover` 天然满足，但要处理 `:focus-within` 的残留。移动端要手动管，用一个模块级变量记住当前打开的卡片。

---

## 二 桌面 边缘探出

### 几何

按钮锚在卡片右边缘，**一半压在卡片上，一半露在外面**。露出恒定 22px，无论卡片多宽。

这样满宽卡片不会碰到右栏，窄卡片右侧的大片空白也不会显得空。

```
                卡片右边缘
                      │
  ┌───────────────────┼────┐
  │                   │████│  露出 22px
  │      正文         │████│
  │                   │████│  被裁 22px
  └───────────────────┴────┘
                      │
                  硬阴影
```

位置靠上，`top: 24px`。这个数不是随手取的。桌面卡片的 `padding` 是 `24px 26px`，内容第一行的顶边正好在距卡片上沿 24 的位置。按钮压在这个高度上，和正文第一行齐平，眼睛从左边读过去，右边就是按钮。避开右下角阴影只是附带的好处。

### 用裁切做抽出

不要把按钮 `translateX` 移出来。它在卡片内那一半会盖住正文，像贴纸糊上去。

按钮位置固定，只改变可见区域。

```css
.card { position: relative; z-index: 1; }

.tray {
  position: absolute;
  top: 24px;
  right: -22px;
  width: 44px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  z-index: 2;
  clip-path: inset(0 0 0 44px);
  transition: clip-path .14s cubic-bezier(.2,.9,.35,1.35);
}

.card:hover .tray,
.card:focus-within .tray {
  clip-path: inset(0 0 0 22px);
}
```

`cubic-bezier(.2,.9,.35,1.35)` 是轻微过冲，末端多出去一点再回弹，就是纸片被抽出来的手感。时长 140ms，和 `.nextbtn` 的 120ms 同一节拍。不要用更慢的，慢了就变成动画而不是反馈。

### 按钮

```css
.tray button {
  width: 44px;
  height: 40px;
  background: var(--card);
  border: 2px solid var(--line);
  border-radius: 0 12px 12px 0;
  box-shadow: 3px 3px 0 var(--line);
  font: 800 11px var(--sans);
  color: var(--ink);
  cursor: pointer;
  transition: transform .1s, box-shadow .1s, background .1s;
}
.tray button:hover { background: var(--primary-bg); }
.tray button:active {
  transform: translate(2px, 2px);
  box-shadow: 1px 1px 0 var(--line);
}
```

左侧圆角归零是关键。有圆角就变成四块独立浮动的方块，没有圆角才像从卡片底下连着长出来的。

### 只显示当前这张

```css
.card:hover ~ .card .tray,
.card:focus-within ~ .card .tray {
  clip-path: inset(0 0 0 44px);
}
```

同级后续卡片全部收起。

### 键盘可达

`.tray` 默认 `pointer-events: none`，`:focus-within` 时恢复。否则 Tab 会走进一个视觉上不存在的按钮。

```css
.tray { pointer-events: none; }
.card:hover .tray,
.card:focus-within .tray { pointer-events: auto; }
```

---

## 三 移动 拖拽磁吸

### 位移取 44

先算清楚要露多少。

按钮宽度等于位移。要一个能舒服点中的宽度，44。这就定死了：**位移 44，底板宽 44，按钮 44 宽满铺，不留内边距。**

再算左边出去多少。视口 390，页面左右各 18，卡片左边缘在 x=18，卡片有 2px 边框和 18px 内边距，正文从 x=38 开始。左移 44 后，卡片左边缘到 -26，正文从 -6 开始。

**左边出屏 26px，其中 2px 是边框、18px 是内边距，真正压到字上的只有 6px。** 首字左边被切掉一丝，笔画主体还在。

对比一下 72 的版本，那版是压掉 18px，第一列字直接缺半个。44 这一档基本看不出问题，而且底板覆盖的区域刚好是卡片右侧 44px 宽的窄条，够放下 44 的方块。

要在 `main` 上加 `overflow-x: clip`，让裁切发生而不产生滚动条。

用 `clip` 不用 `hidden`，因为 `hidden` 会让 `position: sticky` 失效，右栏会掉下来。

### 结构

底板不移动，卡片移动。卡片让开的地方，底板自然露出来。

```css
.card {
  position: relative;
  z-index: 1;
  touch-action: pan-y;
  transition: transform .18s cubic-bezier(.2,.8,.3,1.1);
}
.card.is-open { transform: translateX(-44px); }

.tray {
  position: absolute;
  top: 2px; bottom: 2px; right: 2px;
  width: 44px;
  display: flex; flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding-top: 18px;
  gap: 6px;
  z-index: 0;
  background: var(--primary-bg);
  border-radius: 0 14px 14px 0;
}
```

几个细节。

`top: 2px` 让底板从描边内侧开始，`padding-top: 18px` 让第一个按钮的顶边落在距卡片上沿 20 的位置。移动端卡片的 `padding` 是 `18px`，加 2px 描边，正文第一行的顶边正好也在 20。所以按钮和第一行文字齐平，不是悬在中间，也不是贴死顶端。

`bottom: 2px` 同理，让底板缩在描边内侧，否则卡片的四个圆角会露出一丝底板的颜色，像描边漏光。

`background: var(--primary-bg)` 是给底板一个暖橙底，卡片推开时露出的是一条有颜色的窄带，不是白洞。这比纯白更像"卡片底下本来就有东西"。

底板不需要 `opacity`。卡片盖着它的时候完全看不见，推开多少就露出多少，连渐显都不用做。拖动过程中的实时揭示就是最好的动画。

### 移动端按钮

```css
.tray button {
  width: 40px;
  height: 40px;
  background: var(--card);
  border: 2px solid var(--line);
  border-radius: 10px;
  box-shadow: 2px 2px 0 var(--line);
  font: 800 11px var(--sans);
  color: var(--ink);
  display: flex; align-items: center; justify-content: center;
  padding: 0;
}
.tray button:active {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 var(--line);
}
```

底板 44 宽，按钮 40，左右各留 2。不给满铺是因为满铺会贴到屏幕边缘，看着像按钮掉了出去。留 2px 的边，按钮才像放在一条带子上。

40×40 对次要动作够用。苹果的 44 是给主要按钮的规范，这里是推开之后才出现的二级入口，40 可以。

### 拖拽

```js
const SNAP = 26;    // 触发磁吸的位移
const OPEN = 44;    // 磁吸后的位移
let drag = null;

card.addEventListener("pointerdown", (e) => {
  if (e.target.closest("summary, a, button")) return;
  if (getSelection().toString()) return;
  drag = { x: e.clientX, y: e.clientY, dx: 0, axis: null };
});

card.addEventListener("pointermove", (e) => {
  if (!drag) return;
  drag.dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  if (!drag.axis) {
    if (Math.abs(drag.dx) > 8 && Math.abs(drag.dx) > Math.abs(dy) * 1.4) drag.axis = "x";
    else if (Math.abs(dy) > 8) drag.axis = "y";
  }
  if (drag.axis !== "x") return;
  e.preventDefault();
  const off = Math.max(-OPEN, Math.min(0, drag.dx));
  card.style.transition = "none";
  card.style.transform = `translateX(${off}px)`;
});

card.addEventListener("pointerup", () => {
  if (!drag) return;
  const open = drag.axis === "x" && drag.dx < -SNAP;
  card.style.transition = "";
  card.style.transform = "";
  card.classList.toggle("is-open", open);
  drag = null;
});
```

要点。

- `touch-action: pan-y` 让纵向滚动留给浏览器，横向由脚本接管。卡片里的 `.fx` 要单独写 `touch-action: pan-x`，否则长公式没法横滑。
- 起手 8px 内不判定方向，避免误触。
- 横向要大于纵向的 1.4 倍才认定是滑动，避免斜着划时页面跳。
- 位移锁在 -44 到 0 之间，往右拖没有反馈。
- 松手后清掉内联 `transform`，交给 class 和 CSS 过渡做磁吸，否则内联样式会压住过渡。

### 阈值取一半

位移只有 44，阈值不能设 48，那等于永远推不到。取 26，刚好一半多两点。

手指滑 26px 大约 8 毫米，很轻。轻是对的，因为总行程只有 44，阈值设高了会让人觉得"推不动"。

### 磁吸与复位用同一条曲线

```css
.card {
  transition: transform .18s cubic-bezier(.2,.8,.3,1.1);
}
```

开和关共用这一条。推开时向前吸附，点完复制之后卡片沿原路滑回来，速度、曲线、时长完全一致。用户看到的是同一个动作做两次，一次去一次回。

过冲不要太大。卡片面积大，过冲 10px 以上会有甩出去的失重感。`1.1` 这个系数末端大约多走 2px 就收住。

### 点击按钮后自动复位

```js
document.querySelectorAll(".tray button").forEach((btn) => {
  btn.addEventListener("click", () => {
    const card = btn.closest(".tray").previousElementSibling;
    runAction(btn.dataset.act, Number(card.dataset.idx));
    card.classList.remove("is-open");   // 触发回归动画
  });
});
```

顺序很重要。先执行动作，再取消 class。剪贴板写入是异步的，但 `navigator.clipboard.write` 的调用本身是同步发起的，不 await 也能拿到写入权，所以不会因为卡片先滑回去而丢焦点。

复制的反馈用 `01-copy.md` 里那条提示条，卡片滑回的同时提示条从上方浮出，一个动一个静，不会打架。

### 关闭的五个入口

- 点卡片以外的任何地方。
- 点另一个卡片，旧的自动关。
- 点动作按钮，执行完自动关。
- 页面滚动超过 120px，自动关。
- 向右滑回去，自动关。

第四条必须有。用户推开卡片之后直接往下滚，卡片会一直歪着，很怪。

第五条和打开是同一段代码，`drag.dx > SNAP` 时同样取消 `is-open`。

---

## 四 为什么第一版不做自定义

你想的是把这些按钮做成键盘上的自定义键，这个直觉对，按钮本来就是入口不是功能。但第一版做自定义会拖死进度。

现在只有一个用户。要自定义两个槽位，改一行 JSON 就够了，不需要界面。

真要做配置界面，成本是固定方案的十倍，包括存储、校验、拖拽排序、导入导出、失效回退。收益是零，因为你还不知道第二个动作有没有用。

先把两个固定动作跑两周。两周后你发现自己从来没用过"去问"，那才是自定义真正要解决的第一个问题，那时候再做得准。

---

## 已定

按你这一轮的说法，三处定下来了。

- **位移 44。** 底板 44 宽，按钮 40，左边出屏 26px，其中只有 6px 压到字上。
- **磁吸阈值 26。** 总行程 44，一半多一点。
- **点完按钮自动复位。** 和打开用同一条 180ms 曲线，去和回是同一个动作。

还剩一处可以调。如果 44 的窄条放着觉得挤，把位移提到 52、按钮提到 44，代价是左边压到字上变成 14px，第一列字会缺一点。先在 44 上试，不合适再加。
