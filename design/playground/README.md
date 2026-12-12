# Learn · 直连主站活组件沙盒（Playground）

本目录取代早期复制粘贴式的旧实验工坊（已完整归档至 `archive/component-lab-2026-12/`），采用轻量 **Storybook / Kitchen Sink** 模式：

- **单一真源、零双份维护**：`build.mjs` 直接 `import` 主站真实的 `styleguide/{tokens,base,components,controls}.css` 与 `src/core/{icons,motion,theme,chrome,store,render-math}.mjs`。主站更新主题色盘、动效物理或顶栏控件时，沙盒自动同步，永不分叉。
- **开箱即用的 3 类页面外壳**：内置「学案正文壳」「课程空间壳」「设置/表单壳」三个切换画布，后续开发任何新插件或新组件时，只需在 `DEMOS` 里追加一段渲染函数即可直接验证 6 套白昼/夜读主题、3 档动效与 5 端响应式。

## 用法

```bash
node design/playground/build.mjs
```

打开预览：`http://127.0.0.1:8765/design/playground/index.html`

## 开发约束

- 新增实验组件前先对照 [docs/design/plugin-protocol.md](../../docs/design/plugin-protocol.md) 与 [docs/design/frontend-retrospective.md](../../docs/design/frontend-retrospective.md)。
- 组件打磨定稿并入 `src/plugins/` 后，及时清理沙盒内的临时实验代码，保持沙盒轻盈。
