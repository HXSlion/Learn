# 冻结快照 v0.4 · 2026-12-04

这份目录是拓样页在「六方向全部验收、占位卡还没做」那一刻的完整拷贝。冻结的意思是这九个文件从此不再改动，任何人要用它回退，直接覆盖回去就能得到当时一模一样的两张页面。校验值对不上说明文件被动过，回退前先报警。

目录内九个文件都是**已完成构建**的成品，`index.html` 与 `chapters.html` 已经是自包含单文件，KaTeX 字体也已经 base64 内联，拷出去双击就能看。`page.src.html`、`chapters.src.html`、`page.css`、`build-page.mjs` 是源，改完跑 `node build-page.mjs` 就能重建成品。

## 校验值

| 文件 | 字节 | MD5 |
| --- | --- | --- |
| xa.css | 29780 | `c64a1d4179c54881445a9f9876525fb4` |
| xa-deck.js | 6141 | `e33c0eb85134cb556d0c6bd1b7a9ab9f` |
| index.html | 475076 | `a5122aeb185c5b4782162cee7c1f97e9` |
| chapters.html | 443274 | `c4283a829f47eb1f1a64457a62d6476c` |
| page.src.html | 33529 | `b82e8da09a4d4c005db3535d79f22a67` |
| chapters.src.html | 14169 | `ff2243e7093ea0e5ec3b1fb4e277f328` |
| page.css | 10002 | `74221b3b8828736ab247cf0705f7c4e2` |
| build-page.mjs | 3067 | `119965ecda8c1000eef0fca2580ce327` |
| README.md | 9933 | `1ace33ab94fea59bdf93fa3a5133b259` |

## 这版有什么

六方向全部在位。纸层三种摆法（齐边 `stack`、左上楼梯 `stair`、抽页 `up`）配三种走法（`flip` 翻、`toss` 抛、`pull` 抽），滚轮一格走一张且带 pending 队列，快滚连翻不丢事件。批改三支笔压成两支，红笔只留手写圈注、钢印、页边批注和弯曲下划线。方格纸字压在格心，公式占两格高。活页有打孔、骑缝线、页签和斜纹进度条。便签有折角与胶带。夜读整套换成 Rosé Pine 风格深紫底，紫罗兰当墨，金当高亮与批改，公式荧光夜里反而更亮一档。

## 回退命令

把快照里的九个文件覆盖回工作目录。

```powershell
Copy-Item "D:\dku\projects\Learn\cross-agent\archive\v0.4-2026-12-04\*" `
          "D:\dku\projects\Learn\cross-agent\" -Force
node "D:\dku\projects\Learn\cross-agent\build-page.mjs"
```

只回滚样式层，别的都留。

```powershell
Copy-Item "...\archive\v0.4-2026-12-04\xa.css" "...\cross-agent\xa.css" -Force
node "...\cross-agent\build-page.mjs"
```

如果执行端已经fork了分支，回退用 `git checkout` 更快，直接把 `xa.css` 单文件还原到标记 v0.4 的提交即可，因为唯一需要还原的就是这一个文件。

## 冻结之后的差异

v0.5 相对这份快照只多了这几样东西，既有部件一个像素都没动。

1. `xa.css` 新增 `.xa-hold` 占位卡，含 `.xa-night` 里的斜纹覆盖，全在文件尾部附近，追加式改动。
2. `xa-deck.js` 的手指横滑阈值 56px 改 30px，跟手系数 0.55 改 0.85，并加竖向主导判断。滚轮与键盘未动。
3. `page.src.html` 第 04 节末尾新增占位卡三态演示块。
4. `HANDOFF.md` 与 `README.md` 的文档补充。

v0.5 的完整冻结版在隔壁 `archive\v0.5-2026-12-04\`，交付以那一份为准。

所以「只回滚 xa.css」在 v0.5 上会留下一个引用了 `.xa-hold` 的演示块，那块会退化成普通卡片，不影响阅读，但截图对不上。要完全还原就像上面第一条那样九个文件一起覆盖。
