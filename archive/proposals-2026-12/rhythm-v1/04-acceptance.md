# 验收清单

逐条打勾。任何一条不过就回退，不要带着问题往下一步走。

---

## 一 自动项

### A1 构建无报错

```powershell
cd D:\dku\projects\Learn
node src/build.mjs
```

期望看到三行，且没有 `✘`。

```
✔ 全部公式解析通过（无解析失败、无双反斜杠）
✔ 详细页 6 个
✔ 占位页 0 个
✔ 首页 index.html
```

出现 `⚠` 的配速警告是允许的，但要把数量记下来写进回报里。

### A2 六项验收

```powershell
python src/verify.py
```

期望七个页面全 `OK`，末尾 `全部通过`。

| 项 | 阈值 | 这条最容易因为什么挂 |
|---|---|---|
| 横向溢出 | 0 | `margin-left` 加窄卡片，或表格被压到 544px |
| 裸 `$` | 0 | 改 content.json 时误删了 `$` |
| 裸命令 | 0 | 同上 |
| 字体内联 | 20 | 动了 `katex-inline.css` |
| 外链字体 | 0 | 同上 |
| 死链 | 0 | 没动链接，正常不会挂 |

### A3 对比基线

基线是开工第 0 步存下来的那份 `verify.py` 输出。逐行对比，不允许出现新增的 FAIL。

### A4 公式缩放

```powershell
Select-String -Path "courses\math105\ch7\7.2\index.html" -Pattern 'data-scaled="(\d+)"' -AllMatches |
  ForEach-Object { $_.Matches } | ForEach-Object { $_.Groups[1].Value }
```

期望所有数字都大于等于 92。出现 80 多说明某个公式在 544px 容器里被压得太狠，该拆的是公式，不是版式。

---

## 二 手工项

只做一轮，不要反复截图。

### M1 桌面 1280

打开 `courses/math105/ch7/7.4/index.html`，浏览器宽度调到 1280。

- `why` 卡片明显比 `formula` 卡片窄，左边缘对齐。
- 窄卡的右侧留出大片米白，不是均匀留白。
- `why` 之前和 `pitlist` 之前有明显空档，空档里有一条短竖线。
- 空档里的竖线和正文左边缘在同一条竖线上。

在控制台量三个数。

```js
document.querySelector('.card[data-m="tight"]').getBoundingClientRect().width
document.querySelector('.card[data-m="full"]').getBoundingClientRect().width
document.body.scrollHeight
```

第一个应该在 540 到 548 之间，第二个应该在 800 以上，第三个记下来对比。

### M2 手机 390

浏览器调到 390 × 844。

- 所有卡片满宽，没有左右参差。
- 慢读段落明显比快读段落松。
- 总高度比基线增加不超过 8%。超过说明停顿块给多了。

```js
document.body.scrollHeight
```

### M3 中间档 1180

浏览器调到 1180，右栏消失。

- 没有卡片超出主栏。
- 窄卡和满宽卡的对比仍然能看出来，虽然弱一些。

### M4 有声读一遍

这一条机器查不了，但最重要。

找个安静的时间，从头读到尾，读出声。读到卡顿、想跳过、想回头的地方，记下来是哪一个区块。

如果卡顿出现在你没标慢读的地方，说明配速标错了。如果标了慢读的地方读起来很顺，说明标多了。

### M5 隔一天再读

节奏这种东西第一次读感觉不到。第二天再读一遍，只回答一个问题，页面有没有"呼吸"。

没有就回退 01，保留 02。呼吸感主要来自停顿，不来自宽度。

---

## 三 回归风险

按发生概率排，动手前先看一眼。

1. **双倍间距。** 忘了把 `.paced > .card` 的 `margin-bottom` 归零，结果是 24px 加 64px。检查方式是数一下 `why` 上方空档的实际高度，超过 70px 就是叠了。
2. **窄卡溢出。** `max-width` 写了 `34rem` 而不是 `min(100%, 34rem)`，在 860 到 1180 之间会撑破。`verify.py` 不查这个，只能靠肉眼和 M3。
3. **表格被压。** 把 `table` 也设成 `tight`。构建器会警告并强制改回，但要确认真的改回了。
4. **KaTeX 断行。** 544px 容器里放长公式，`.fx` 会横滚，探针会标 `data-overflow-x`。出现就必须拆公式，不能用 CSS 压。
5. **属性顺序。** `applyMeasure` 用正则替换了 `class` 前面的片段，如果哪天 `RENDER` 改成 `<section class='card'>` 用了单引号，匹配会失败，症状是所有卡片都没有 `data-m`，页面看起来"没生效"。检查方式是搜一次 `data-m="tight"` 有没有出现。
6. **tip 被误伤。** `tip` 渲染的是 `div`，如果正则写成 `/<section|<div class="tip"/` 一起匹配，会往 `.tip` 上打 `data-m`，虽然无害，但破坏了"只有卡片参与"这条规则。

---

## 四 回退

每一步之前 commit 一次。三个 commit 分别对应 01、02、03。

回退单个方案用 `git revert`，不要手动改回去。手动改回去会漏掉 `flow.css` 里的某一段，留下死样式。

---

## 五 回报格式

不要写"已完成"。按这个填。

```
改动文件
  src/build.mjs         +__ 行 -__ 行
  styleguide/flow.css   新建 __ 行
  schema/…              +__ 行
  courses/…/7.4/content.json  +__ 行

验收
  A1 构建       通过 / 不通过，⚠ 数量 __
  A2 verify.py  通过 / 不通过
  A3 基线对比   无新增 FAIL / 有 __
  A4 缩放       最小缩放 __%

尺寸
  7.4 桌面 1280  scrollHeight  改前 __  改后 __
  7.4 手机 390   scrollHeight  改前 __  改后 __

读一遍的感受
  卡顿在 ______ 区块，因为 ______
  呼吸感 有 / 没有

自己的判断
  01 保留了 / 回退了，因为 ______
  02 保留了 / 回退了，因为 ______
```

最后两行是这次改造唯一真正重要的产出。三个方案都是可删的，删掉之后留下的那句判断才是经验。
