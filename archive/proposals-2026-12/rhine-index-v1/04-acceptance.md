# 验收

逐条打勾。任何一条不过就回退，不要带着问题往下一步走。

---

## 一 自动项

### A1 构建

```powershell
cd D:\dku\projects\Learn
node src/build.mjs
```

期望详细页 6 个、占位页 0 个、首页正常，没有 `✘`。

### A2 六项

```powershell
python src/verify.py
```

七页全 `OK`，末尾「全部通过」。

阵列是纯 CSS 加一个独立脚本，理论上碰不到这六项。挂了一定是动了基础栈，回退。

| 项 | 阈值 | 这条最容易因为什么挂 |
|---|---|---|
| 横向溢出 | 0 | 斜放的卡撑破了容器 |
| 裸 `$` | 0 | 没动内容，正常不会挂 |
| 裸命令 | 0 | 同上 |
| 字体内联 | 20 | 动了 `katex-inline.css` |
| 外链字体 | 0 | 引入了 MiSans |
| 死链 | 0 | 首页卡片链到不存在的节 |

### A3 体积

| 项 | 上限 |
|---|---|
| `index.html` | 427,690 字节，即基线 387,690 加 40,000 |
| `src/atlas.js` | 未压缩 30,000 字节 |
| 课程页脚本数 | 与基线完全一致 |

```powershell
Get-ChildItem -Path "courses" -Recurse -Filter index.html | ForEach-Object {
  $t = Get-Content -LiteralPath $_.FullName -Raw
  [pscustomobject]@{
    Page    = $_.FullName.Replace((Get-Location).Path + "\", "")
    Scripts = ([regex]::Matches($t, "<script")).Count
  }
} | Format-Table -AutoSize
```

课程页的 `Scripts` 必须等于基线。多一处说明条件注入写错了。

### A4 无外来依赖

```powershell
Select-String -Path "src\atlas.js","styleguide\atlas.css" -Pattern "three|canvas|webgl|backdrop-filter"
```

零命中。

---

## 二 手工项

只做一轮，不要反复截图。

### M1 桌面 1280

打开 `index.html`，宽度 1280。

- 六张卡排成一列，纵深至少看得出两到三层回响。
- 卡片不是正对的，有轻微俯视与倾斜。
- 一列不显空。看着像「就六张卡片」就回去调 `translateZ` 列距与回响透明度，不要加卡。
- 当前节的卡明显抬起，描边加粗。
- 英文字标题没有溢出卡边。

控制台量三个数。

```js
document.querySelector('.atlas__stage').getBoundingClientRect()
document.querySelectorAll('.atlas__card').length
document.body.scrollHeight
```

卡数等于 6，不含回响。`scrollHeight` 记下来对比。

### M2 手机 390

- 三维区高度约 54vh，正文从它下沿开始。
- 在三维区内上下拖，页面不跟着滚。
- 在三维区外拖，页面正常滚。
- 卡标题 16px，没有变小。
- 点击目标不小于 44px 高。

第二条与第三条必须同时成立。只满足一条说明 `touch-action` 加错了层级。

### M3 手势

四条都要过。

- 竖直慢拖 20px 松手，不切档。
- 竖直快拖 120px 松手，切一到三档并吸附。
- 斜着拖，水平分量大，不切档。
- 单指按住 1.6 秒再拖，不切档。

第四条最容易挂。挂了说明时限判断写成了从按下算起，而不是从开始移动算起。

### M4 性能

Chrome DevTools Performance，录 3 秒拖动。

| 指标 | 阈值 |
|---|---|
| 最长帧 | 小于 33ms |
| 超过 16.7ms 的帧 | 少于 5% |
| Layout 次数 | 0 |
| 拖动期间 rAF | 每帧 1 次，不得叠两个 |

**Layout 次数为 0 这条最关键。** 出现 Layout 说明改了 `margin` 或 `top/left`，必须改回 `transform`。

iPhone 实机各测一遍拖动与点击。热降频会在一两分钟后出现，测完再测一次。

### M5 减少动效

DevTools 渲染面板勾 `Emulate prefers-reduced-motion`。

- 呼吸停。
- 松手不滑行，直接吸附。
- 编号不滚。
- 仍能正常切档。

第三条容易漏，因为编号滚动是手写的。

### M6 键盘

Tab 能进阵列，方向键能切档，回车能进当前节。焦点环在每一档都可见。

再按一次 Tab，应该直接出阵列。出不出去说明回响卡进了 Tab 序列。

### M7 课程页没被污染

随机打开 7.2 与 7.8 两页，滚到底。样式与改动前逐屏一致。

`git stash` 前后各截一张，逐屏比最稳。

---

## 三 回归风险

按发生概率排。动手前先看一眼。

1. **斜面上文字发虚。** `rotateX` 超过 20 度，Safari 中文会糊。只能降角度，不能用 `text-shadow` 补。
2. **Safari 的 3D 排序错乱。** `preserve-3d` 下卡片互相盖住再闪回来。手动排 `z-index`，不要依赖 `translateZ`。
3. **`touch-action` 泄漏。** 加在 `body` 上，整页不能滚。只在 `.atlas` 上加。
4. **`will-change` 常驻。** 忘了在拖动结束后移除，安卓越用越卡。用 `transitionend` 兜底清理。
5. **呼吸用 rAF。** 图省事写成常驻循环，待机耗电翻倍。必须 CSS `animation`。
6. **回响卡进 Tab 序列。** 忘了 `aria-hidden` 与 `tabindex="-1"`，键盘要按二十下才出得去。
7. **首页体积超限。** 把阵列 CSS 内联进每一页，课程页体积暴涨。`build.mjs` 必须条件注入。
8. **吸附目标算错。** 按起点加位移算，快速滑动只能跨一档，手感立刻变成普通 swiper。

---

## 四 回退

每步一个 commit，五个 commit 对应五步。

回退单步用 `git revert`。不要手动删 `atlas.css` 的段落，会留死样式。

如果第 2 步手感始终不对，回退到第 1 步，保留静态阵列，把交互降级成点击翻页。静态阵列本身已经有价值。

---

## 五 回报

按 README 末尾的格式填，不要另写。

三条判断必填。

```
最像原版的一处是 ______
最不像的一处是 ______
一列够不够看  够 / 不够，因为 ______
```

第三行答「不够」说明 README 第 8 条没做到。要么加回响层，要么等 ch8 出现，不要靠虚构内容填。

---

## 六 一条提醒

这套东西第一次看会觉得惊艳，第三天会觉得吵。

验收通过之后不要立刻铺开。放一周，每天打开一次首页。如果一周后还想保留呼吸和涟漪，再写进 `design-system.md` 当成正式规范。否则降级成只有选中抬起的静态阵列。

删掉两个动效留下一个，是这次改造最可能正确的结局。
