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