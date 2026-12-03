# 部署到 GitHub Pages

> 仓库已经在本地建好并提交了，**只差推上去**。

## 现在的状态

```
✔ git 仓库已初始化（分支 main，2 次提交）
✔ 106 个文件已提交，6.5 MB
✔ GitHub Actions 工作流已配好（.github/workflows/deploy.yml）
✔ 子路径部署已本地验证（/Learn/ 下所有页面、所有链接都正常）
✘ 还没推到 GitHub —— gh 的 token 失效了
```

## 你需要做的（3 步）

### 1. 重新登录 gh

打开终端，运行：

```bash
gh auth login -h github.com
```

选 `HTTPS` → `Login with a web browser`，浏览器里点确认。

或者直接给一个新 token：

```bash
echo "你的token" | gh auth login --with-token
```

> 当前 keyring 里存的 token 已失效（API 返回 401）。

### 2. 建仓库并推送

```bash
cd D:/dku/projects/Learn
gh repo create Learn --public --source=. --remote=origin --push
```

如果已经有仓库了，改用：

```bash
cd D:/dku/projects/Learn
git remote add origin https://github.com/<你的用户名>/Learn.git
git push -u origin main
```

### 3. 打开 Pages

推上去之后，仓库里：**Settings → Pages → Source 选「GitHub Actions」**。

之后每次 `git push` 都会自动构建 + 部署，地址是：

```
https://<你的用户名>.github.io/Learn/
```

---

## 工作流做了什么

`.github/workflows/deploy.yml`：

1. 装依赖（`npm ci`，所以有 `package-lock.json`）
2. 构建（`node src/build.mjs`）
3. **跑验收**（`python src/verify.py`）——六项任何一项失败，部署就中止
4. 打包站点：只拷 `index.html` + `courses/` + `styleguide/`
5. 发布

**第 3 步是关键**：内容有错误（公式解析失败、死链、裸 `$`）时**不会部署**，
你会收到一封失败的邮件，而不是把一个坏页面推给用户。

## 为什么只打包那三个目录

```
_site/
├── index.html      首页
├── courses/        所有课程页面
├── styleguide/     设计系统 + 字体（页面需要）
└── .nojekyll       让下划线开头的文件也能被服务
```

不能直接传仓库根目录——`node_modules`（7 MB）和 `.git` 都会被打进站点包。

## 本地验证子路径部署

GitHub Pages 项目站的路径是 `/<仓库名>/`，不是根路径。**相对路径写错的话在这里会暴露。**

模拟方法：

```bash
mkdir -p /tmp/site/Learn
cp index.html /tmp/site/Learn/
cp -r courses styleguide /tmp/site/Learn/
cd /tmp/site && python -m http.server 8000
# 打开 http://localhost:8000/Learn/courses/math105/ch7/7.4/index.html
```

**已做过这个验证**：8 个页面、全部相对链接，无死链。
---

## 实际部署时踩的三个坑

### 1. Pages 没启用

workflow 跑起来但 deploy 步骤 404：

```
Error: Failed to create deployment (status: 404)
Ensure GitHub Pages has been enabled
```

**修法**（命令一行搞定，不用去网页点）：

```bash
gh api -X POST repos/<用户名>/<仓库>/pages -f build_type=workflow
```

然后重跑失败的 workflow：

```bash
gh run rerun <run-id>
```

### 2. 硬编码的 Windows 绝对路径

`build.mjs` 里写了 `const ROOT = path.resolve("D:/dku/projects/Learn")`。
CI 在 `/home/runner/work/Learn/Learn`，直接 ENOENT：

```
Error: ENOENT: no such file or directory,
open '/home/runner/work/Learn/Learn/D:/dku/projects/Learn/styleguide/tokens.css'
```

**修法**：从脚本自身位置推导，两边都能跑。

```js
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
```

### 3. KaTeX 版本漂移（最隐蔽）

`package.json` 写 `^0.16.9`，**本地 `node_modules` 里实际是 0.19.1**，
CI 按 lock 装 0.16.47。两个版本生成的 HTML **类名不一样**：

| 版本 | 类名 |
|---|---|
| 0.19 | `class="katex-base"` |
| 0.16 | `class="base"` |

而 `styleguide/katex.css` 是从 0.19 拷来的，选择器写死 `.katex-base`。
**结果：线上公式全部没有样式**（类名对不上，CSS 一条都没生效）。

**修法**：

1. `package.json` 固定版本（`"katex": "0.16.47"`，去掉 `^`）
2. `styleguide/katex.css` 换成 `node_modules/katex/dist/katex.min.css`
3. 重新跑 `node src/inline-fonts.mjs` + `node src/build.mjs`

**验证方法**：

```bash
curl -s https://<用户>.github.io/<仓库>/courses/.../index.html -o /tmp/live.html
grep -o 'class="katex-base"' /tmp/live.html | wc -l   # 应为 0
grep -o 'class="base"' /tmp/live.html | wc -l         # 应为 361 左右
grep -o '\.katex \.base{' /tmp/live.html | head -1   # CSS 里有这条
```

### 教训

**本地能跑 ≠ CI 能跑。** 三个坑分别是：配置缺失、路径不可移植、依赖版本漂移。

前两个会**直接报错**，好查。第三个**静默失败**——构建成功、部署成功、页面 200，
只有公式看着不对劲。**这种才最危险。**

**防它**：`package.json` 里的版本不要用 `^`，锁死。