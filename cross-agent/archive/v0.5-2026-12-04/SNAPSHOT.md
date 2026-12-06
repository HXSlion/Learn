# 冻结快照 v0.5 · 2026-12-04

这是交付给执行端的那一版。相对 v0.4 只动了三处，其余全部保持原样，所以这份快照既是交付基线，也是「改动范围有多小」的证明。

## 相对 v0.4 的三处改动

1. `xa.css` 新增占位卡 `.xa-hold`，含夜里那条斜纹覆盖。追加式，没有碰任何既有规则。
2. `xa-deck.js` 的手指横滑阈值从 56px 降到 30px，跟手系数从 0.55 提到 0.85，另外加了竖向主导判断，手斜一点不会误翻。滚轮与键盘没有改。
3. 文档与演示块。`page.src.html` 第 04 节末尾多了占位卡三态，`README.md` 补了占位卡与手势说明，`HANDOFF.md` 是新的。

视觉上，六方向的既有部件与 v0.4 逐像素一致。想看差异只 review `xa.css` 尾部和 `xa-deck.js` 的拖拽段就够。

## 校验值

| 文件 | 字节 | MD5 |
| --- | --- | --- |
| xa.css | 31073 | `82603717bc3d9bdc27e16d7745466c07` |
| xa-deck.js | 6647 | `c1abf457f77c880f770e14a1b5501a62` |
| index.html | 478744 | `421562444f98a4f48859c5c7793da715` |
| chapters.html | 445073 | `7905b193055d998051aec7b3a0eebf99` |
| page.src.html | 35398 | `ae933c5313797546a1929d0f012a8895` |
| chapters.src.html | 14169 | `ff2243e7093ea0e5ec3b1fb4e277f328` |
| page.css | 10002 | `74221b3b8828736ab247cf0705f7c4e2` |
| build-page.mjs | 3067 | `119965ecda8c1000eef0fca2580ce327` |
| README.md | 11036 | `56a183ff9522b20aae8f131b55fa0ae8` |

## 回退命令

覆盖回工作目录再构建。

```powershell
Copy-Item "D:\dku\projects\Learn\cross-agent\archive\v0.5-2026-12-04\*" `
          "D:\dku\projects\Learn\cross-agent\" -Force
node "D:\dku\projects\Learn\cross-agent\build-page.mjs"
```

只要把 `.xa-hold` 撤掉，就退到 v0.4，也就是覆盖 v0.4 快照那九个文件，这一层不丢任何别的东西。

## 交付顺序

执行端按 `HANDOFF.md` 走。三步是粘 `xa.css` 到 `components.css` 末尾、给 `body` 加 `xa` 类、需要纸层的页面引 `xa-deck.js`。占位卡按第六节的清单铺，十三节未开写的内容对应十三张占位卡。
