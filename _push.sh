#!/bin/bash
cd "D:/dku/projects/Learn" || exit 1
git add -A
git commit -q -F - <<'EOF'
fix: 锁定 KaTeX 版本为 0.16.47，替换为官方 CSS

问题：package.json 写 ^0.16.9，本地 node_modules 实际是 0.19.1，
CI 按 lock 装 0.16.47。两个版本生成的 HTML 类名不一样：

  0.19 -> class="katex-base"
  0.16 -> class="base"

而 styleguide/katex.css 是从 0.19 拷的，选择器写死 .katex-base。
结果：CI 构建出的页面里公式全无样式（类名对不上）。

修法：
1. package.json 固定 0.16.47（与 lock 一致，不再版本漂移）
2. styleguide/katex.css 换成 0.16 官方 dist/katex.min.css
3. 重新内联字体
EOF
echo "committed: $(git log --oneline -1)"
git push 2>&1 | tail -3