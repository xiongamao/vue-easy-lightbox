# 工程升级核心调研结论

更新日期：2026-12-09
执行计划：[`upgrade-plan.md`](upgrade-plan.md)

## 包与发布

- 当前包声明 `type: module`，但 CJS 文件仍用 `.js` 后缀。升级计划采用 ESM `.js` + CJS `.cjs`，以打包消费者验证入口和声明解析。
- 保留受支持的 ESM/CJS `./dist/*` 深导入。若构建文件名变化，用精确 `exports` 别名维持既有路径。
- UMD 暂不纳入核心构建，也不设 UMD CDN 默认入口。此前 CDN 统计无法准确区分裸包 URL 的 UMD 用户。核心升级完成后再决定是否恢复，恢复时独立构建并在打包发布前输出到 `dist/`。
- 保留默认 JS 注入 CSS 和 external CSS 两种使用方式。外置 CSS 提供稳定子路径。

## 兼容目标

- 面向 Vue 3 用户，`peerDependencies.vue` 保持 `^3.0.0`。开发与常规验证使用稳定版 Vue，不增加 3.6 RC nightly job。
- npm 包消费者的 Node 下限计划为 `>=22.12.0`，开发和 CI 使用 Node 24。发布包入口另在 Node 22.12.0 做 smoke test。
- 构建计划采用 Vite 8 / Rolldown、Vue JSX 插件、Vitest 5、TypeScript 6、ESLint 10、VitePress 1.6。工具组合的实际兼容性仍以分步构建、测试和打包消费者结果为准。

## 执行边界

- Step 0–7 先完成 infra，不改 `src/**`。源码相关格式、类型和兼容问题集中到 Step 8 处理；运行时行为变化单独评估。
- 完全移除 Git hooks、commitlint、commitizen 与 lint-staged。先建立可重复的本地 `pnpm check`，GitHub CI 和发布流程排在最后。
- 旧 `./dist/*` 路径、Vue 最低版本、Node 下限、类型声明和 tarball 内容都纳入 consumer 验收。
