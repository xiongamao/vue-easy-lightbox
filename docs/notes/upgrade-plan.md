# 工程升级执行计划 v6（先完成本地 infra，再集中处理源码，GitHub CI 最后接入）

> 创建日期：2026-12-08　　修订日期：2026-12-09　　状态：Step 0 待开始（源码集中处理为 Step 8，CI 为 Step 9）　　基线：`dev`（= `main`，`ecc6a0a`）
> 核心调研结论：[`research.md`](research.md)
> 说明：原 VuePress 站点及其 package/lockfile 位于 `docs/site/`；规划资料位于 `docs/notes/`。本次仅整理目录与计划，不执行 infra steps 或站点部署。
> 参考分支：`dev2.0/vitejs` 是当年的实验分支，**不是路线图**；只作对照，不直接发布。

## 已确认决策

1. **源码处理顺序**：Step 0–7 只做 infra，不改 `src/**`；本地 infra 完成后，在 Step 8 集中处理与升级相关的源码调整，优先格式和类型改动，保持既有运行时行为。
2. **发布形态**：npm 入口 ESM `.js` + CJS `.cjs`。UMD 暂不纳入核心构建；工程升级完成后再决定是否用独立构建步骤生成 UMD，并在打包发布前写入 `dist/`。
3. **CSS**：默认 JS 注入；external-css 仍作为可选产物保留。
4. **发布工具**：Changesets。
5. **执行环境**：全部 Step 先在本地 `dev` 完成；GitHub Actions CI 排到最后（Step 9）再接。
6. **源码形态**：默认保留 TSX；`.vue` SFC 只作为 Step 2a 验证失败后的 fallback，不预先重写。
7. **包子路径兼容**：保留受支持的 ESM/CJS `./dist/*` 导入路径；若文件名变化，用精确 `exports` 别名映射旧包导入路径。UMD 子路径在未生成 UMD 时不承诺兼容。
8. **消费者 Node 支持下限**：`engines.node` 设为 `>=22.12.0`；开发与 CI 环境固定使用 Node 24。
9. **Vue 兼容目标**：组件面向 Vue 3 用户，`peerDependencies.vue` 保持 `^3.0.0`；开发与常规验证使用稳定版 Vue。本轮不添加 Vue 3.6 RC nightly job。

> 关于 UMD：当前执行决定覆盖早期调研建议，核心工程升级先不实现 UMD。完成升级后再结合使用数据决定是否恢复支持；如恢复，使用独立构建步骤生成文件到 `dist/`，并在打包发布前运行。

---

## 1. 目标与非目标

### 目标

- **Step 0–7 不改 `src/**`**。infra 完成后，Step 8 集中处理升级所需的源码调整，优先完成纯格式和纯类型改动；保持既有运行时行为。
- 先建立可重复的本地检查（`pnpm check`）；GitHub CI 最后接入；不再依赖本地 git hooks。
- 包产物：ESM `.js` + CJS `.cjs`；`exports` 条件正确；类型可被 `bundler`/`node16` 解析（CJS 类型的已知限制单独记录）。
- 类型声明继续由 `tsc --emitDeclarationOnly` 生成，加 packed consumer fixture + `attw`/`publint`。
- 发布用 Changesets；本地 commit；发布 workflow 用 tag + OIDC provenance。

### 非目标（本轮不做；升级完成后按 issue 优先级处理，不预设 2.0 分支/大版本）

- 手势引擎重写、位移边界、缩放钳制统一。
- a11y（真实 `<button>`、focus trap、`role="dialog"`、i18n aria-label）。
- `Img`/`PropsImgs` 从入口导出。
- SCSS `@import` → `@use`、`vel-` 类名前缀收敛。
- Vue 3.6 RC nightly job、Vapor 专项适配、TypeScript 7、VitePress 2。
- UMD 暂不属于核心工程升级范围；升级后再评估是否通过独立构建步骤恢复支持。

---

## 2. 目标版本

| 类别 | 目标 |
| --- | --- |
| Node | 24 LTS（CI 固定 24；本机已装 24.23.0） |
| pnpm | 12.26.0（CI 用 `pnpm/action-setup` 显式安装） |
| 构建 | vite 8.4.1 · @vitejs/plugin-vue 6.1.1 · @vitejs/plugin-vue-jsx 5.1.7 · vite-plugin-css-injected-by-js 5.0.3 · tsx 4.23.x |
| 测试 | vitest 5.1.2 · happy-dom 21.0.4 · @vue/test-utils 2.6.0 · @vitest/coverage-v8 5.1.2 |
| Vue | 开发依赖 vue 3.5.47（稳定版）；peer 保持 `^3.0.0`，面向 Vue 3 用户 |
| 类型 | typescript 6.0.3 · @types/node 24.x · vue-tsc 3.4.1（仅 docs） |
| Lint/格式 | eslint 10.16.0 · typescript-eslint 8.75.0 · eslint-plugin-vue 10.13.0 · vue-eslint-parser 10.5.1 · @vue/eslint-config-typescript 14.9.0 · prettier 3.10.2 |
| 文档 | vitepress 1.6.4 |
| 发布检查 | publint 0.3.25 · @arethetypeswrong/cli 0.18.5 |
| 发布工具 | @changesets/cli 3.1.0 |

**不升级**：TypeScript 7（无 JS API；typescript-eslint `<6.1`、`@volar/typescript` `<7`）、Vue 3.6（RC）、VitePress 2（alpha）。

---

## 3. 执行原则

1. **一个 Step 一个主题**；每个 Step 单独绿、单独回滚；大 Step 拆原子 commit。
2. **先安全网，再升级**：本地 `pnpm check` 先跑起来，再动构建；GitHub CI 最后接入。
3. **lockfile**：包管理器版本/格式迁移可单独提交；**任何依赖增删改必须与 `package.json` 同一 commit**；每个 commit 都要能 `pnpm install --frozen-lockfile`。
4. **类型是验收项**：`types/index.d.ts`、packed consumer、`attw`；CJS 类型限制明确记录，不假装全绿。
5. **不做顺手重构**：源码问题只记录到 `issue-triage.md`，升级完成后再按 issue 优先级处理。
6. **删除优先于升级**：完全删除 husky/lint-staged/commitlint/commitizen，不保留 CI-only commitlint；旧 rollup/babel 链和死依赖直接删。

### 工作方式：本地 commit（不走 PR）

- 直接在 `dev` 上本地 commit；不建 feature 分支、不开 PR。
- commit message 用 Conventional Commits。
- 每个 commit 前本地跑 `pnpm check`；Step 9 之前不依赖 CI，也不 push 到远端。
- `main` 保持不动；发布时 `dev` → `main`（fast-forward/merge）+ tag。
- 回滚：`git revert <sha>`；已发布版本用 `npm deprecate` + 修正版，不用 Git revert 代替撤销发布。
- 不 force push `dev`；Step 9 接入 CI 后再用 `on: push` + `workflow_dispatch`。

---

## 4. Step 拆分

### Step 0 — 安全网 + 配置精简（3 个 commit；不改源码）

#### 0a `chore: local baseline`

- 抽出独立 `vitest.config.ts`（当前 Vitest 1）：
  - `globals: true`、`environment: 'happy-dom'`、当前 TSX 所需 `transformMode`
  - `include: ['tests/**/*.test.ts', 'src/**/*.test.ts']`
  - `exclude: ['**/node_modules/**', '**/dist/**']`
- `.prettierignore`：`dist`、`types`、`docs/site/.vuepress`、`docs/site/.vitepress`、`pnpm-lock.yaml`、`CHANGELOG.md`、`.worktrees`
- `format:check` 在 Step 0–7 检查 `tests build-scripts` 与配置文件，暂不检查 `src/**`；Step 8 纳入全量源码检查，并统一格式化 `src/components/img-title.tsx`、`src/components/svg-icon.tsx`。
- 换行：先加 `.gitattributes`（`* text=auto eol=lf`）；Step 0 不做全仓换行规范化，避免引入大面积无关 diff；后续若有需要，再单独审阅规范化提交。过渡期 `.prettierrc.cjs` 可用 `endOfLine: 'auto'`，CI Linux 仍按 LF 检查。
- 脚本：`lint`（只读；Step 0–7 检查 tests/build/config infra 路径，Step 8 扩到 `src/**`）、`lint:fix`（手动）、`format`、`format:check`、`test: "vitest run"`、`test:watch: "vitest"`、`check`（lint + format:check + 单次测试，暂不含 `typecheck`）、`check:package`（可选）
- 验收：`pnpm check` 和 `pnpm build:bundle` 通过；本步不建 CI。当前 Rollup 配置会直接写入已跟踪的 `dist/`，检查构建后的 `git diff -- dist`，不得把生成的发布产物混入 Step 0a commit；若构建改写产物，先记录差异并在隔离副本中构建验证。

#### 0b `chore: remove git hooks`

- 删除 `.husky/`、`commitlint.config.cjs`、`package.json` 的 `prepare`/`pre-commit`/`lint-staged`/`config.commitizen`
- 完全删除 devDeps：`husky`、`lint-staged`、`@commitlint/*`、`commitizen`、`cz-git`；不在 CI 增加 commitlint 检查。
- 同步更新 `AGENTS.md`：移除 hooks/commitlint/lint-staged 正在生效的描述，改成本地 `pnpm check` 和 Conventional Commits 约定。
- `package.json` 与 `pnpm-lock.yaml` 同一 commit 更新；验收 `pnpm install --frozen-lockfile`、`pnpm check`，并确认本地 commit 不触发 hooks。

#### 0c `chore: remove unused dependencies`

- 删除前搜索源码、构建/测试/文档配置和脚本的引用，确认未使用后再删：
  - `fs-extra`、`lodash`、`postcss-import`、`@vue/compiler-sfc`
  - `eslint-plugin-import`、`eslint-plugin-promise`、`eslint-plugin-n`、`eslint-plugin-node`、`@babel/eslint-parser`、`@types/babel__core`
- `case` 留到 Step 2。
- `package.json` 与 `pnpm-lock.yaml` 同一 commit 更新；验收 `pnpm install --frozen-lockfile`、`pnpm check` 和仍在使用的构建/文档入口。

### Step 1 — Node / pnpm 基线

- `packageManager: "pnpm@12.26.0"`；`.nvmrc` 写 `24`；本地切到 pnpm 12.26.0（CI 配置留到 Step 9）
- `engines.node: ">=22.12.0"`（消费者支持下限）；开发与 CI 环境固定使用 Node 24（`.nvmrc` + CI），不从构建工具要求推导消费者版本
- 新建 `pnpm-workspace.yaml`：
  - `allowBuilds` 用显式清单（先检查 install scripts，列出真正需要的包）
  - `minimumReleaseAge` 是否启用单独决策（默认 1 天会延迟刚发布依赖）
- **同一 commit** 包含 `packageManager`、workspace 配置、lockfile；执行 `pnpm install --frozen-lockfile`
- 不写“packageManager 自动切换”的保证；Step 9 的 CI 必须显式安装

### Step 2 — Vite 8 构建 + 包产物（3 个 commit）

#### 2a `build: migrate to vite 8 (esm)`

- 升级 vite 8.4.1、plugin-vue 6.1.1、plugin-vue-jsx 5.1.7、tsx 4.23.x
- 新 `vite.config.build.ts`：`configFile: false` + 显式 `vue()`/`vueJsx()`；先只产 ESM
- 验证 TSX 转换、Vue JSX runtime、dev playground、生产 library build
- 暂不改 `package.json` 发布字段

**2a 的 TSX / SFC 两手方案**（依据 `research.md`）：

- **Track A（默认）**：保留 TSX，先做最小 ESM + TSX spike。smoke 清单：
  - dev playground 四个页面（default/setup/script-setup/custom-toolbar）与 HMR
  - ESM library build：TSX 子组件全部解析、Vue JSX runtime 正确、无残留 JSX helper
  - 运行时语义：visible/next/prev/hide、loading/onerror/toolbar/title slots、Teleport、mask、wheel/touch/mouse
  - production consumer 实际加载 ESM（不只 dev server）
  - 记录 `tsc --emitDeclarationOnly` 基线，Step 4 用 packed consumer 验证
- **Track B（fallback）触发条件**（满足其一）：
  - 最小配置 + 官方推荐插件用法下，Vite 8 仍无法正确构建 TSX
  - production ESM 与 dev 表现不一致，且定位为 plugin-vue-jsx/Oxc/Rolldown 集成问题
  - Step 4 在保留 TSX 的前提下无法生成稳定、packed consumer 可解析的声明，且配置/局部类型修复无效
  - **仅声明文本形状变化不触发迁移**；先用 consumer fixture 判断 props/emits/slots/default/install 语义是否破坏
- **Track B 会改变什么**：
  - build：保留 `plugin-vue`；只有全部 TSX 迁移后才能移除 `plugin-vue-jsx`
  - types：`tsc` 不能解析 `.vue`，需 `vue-tsc 3.4.1 + TS 6.0.3` 做 declaration emit；必须实测 `rootDir/declarationDir/include` 和产物路径，不能假设 `types/index.d.ts` 一定成立
  - 声明形状：从 TSX `defineComponent` 推导变为 SFC/vue-tsc 的 `DefineComponent`；props/defaults/emits/slots 泛型呈现可能变化，需 consumer fixture 对比
  - 现有 `src/types/shims-vue.d.ts` 的宽泛 `*.vue` shim 可能掩盖真实 SFC 类型，需重新评估
  - tests/playground/lint/docs：mount 断言、slot props、Teleport/Transition、事件名、SFC parser 都要复核
  - 规模：主组件约 726 行 + 6 个小组件，属于中等偏大、有行为回归风险的重写，不是改后缀
- **最廉价的准备**：不预写 SFC；只维护 API/行为契约清单（4 个 slot 的 props、所有 emits、Teleport、鼠标/触摸/滚轮），在 2a 记录 go/no-go。
- **方向**：1.x 先留在 TSX；若 2a 通过就继续 2b/2c。SFC 只在硬触发后作为单独变更评估，并重新审视源码冻结与 semver。

#### 2b `build: css injection + external css`

- 加 `vite-plugin-css-injected-by-js@5.0.3`，产出注入 CSS 的 ESM
- 产出 external CSS：`build.lib.cssFileName: 'vue-easy-lightbox'`
- 验收：`dist/external-css/vue-easy-lightbox.css` 存在；注入版无 CSS 文件

#### 2c `build: cjs + package exports`

- 加 `cjs`；CJS 输出 `.cjs`（以实际构建结果为准）
- 删除 `minifyEs`；`rollupOptions` → `rolldownOptions`；显式 `build.target: 'es2018'`
- 核心构建暂不生成 UMD，也不设置 `unpkg` / `jsdelivr` CDN 入口；删除指向 UMD 的 `exports.browser` 条件和顶层 `browser` 字段。README/docs 的 CDN 内容按 Step 7 的最终决定同步：若本次不含 UMD，则移除 `<script>` 示例并注明暂不提供；若恢复，则改用新产物路径并修正 `vue@next` 示例。
- `package.json`：
  - `main` → `dist/vue-easy-lightbox.common.min.cjs`
  - `module` → `dist/vue-easy-lightbox.esm.min.js`
  - `exports`：`types` 第一，`import`/`require`/`default`
  - 删除 `browser` 条件与顶层 `browser`
  - UMD 暂缓决定；只有在升级后决定恢复 UMD 时，才添加对应 CDN 字段
  - 加 `./style.css` → external CSS
  - `sideEffects: ["**/*.css", "./dist/vue-easy-lightbox.esm.min.js"]`（注入版入口有副作用）
  - 保留受支持的 ESM/CJS `./dist/*` 导入路径；若文件名变化，用精确 `exports` 别名映射旧包导入路径。UMD 子路径在未生成 UMD 时不承诺兼容
- 删除旧构建链：`build-scripts/rollup*.js`、`rollup`、`@rollup/*`、`rollup-plugin-postcss`、`esbuild`、`@babel/*`、`@vue/babel-*`、`case`
- 核心构建产物契约：**4 个 JS + 1 个 CSS**；后续如决定恢复 UMD，再作为独立构建步骤追加
  - `dist/vue-easy-lightbox.esm.min.js`
  - `dist/vue-easy-lightbox.common.min.cjs`
  - `dist/external-css/vue-easy-lightbox.esm.min.js`
  - `dist/external-css/vue-easy-lightbox.common.min.cjs`
  - `dist/external-css/vue-easy-lightbox.css`
- `dist/` 不在升级过程中提交；发版时统一重建并提交
- 验收：包根目录及 `external-css` 的 `import`/`require` 都可用；根据当前 `exports`、已发布产物和文档枚举仍受支持的 `./dist/*` ESM/CJS 子路径，在 packed consumer 中逐条验证旧导入路径可解析并指向对应新产物；`publint`/`attw` 结果记录。

### Step 3 — Vitest 5

- 升级 vitest 5.1.2、happy-dom 21.0.4、@vue/test-utils 2.6.0、@vitest/coverage-v8 5.1.2
- 测试配置已在 Step 0a 抽出；本步只调整 v5 差异
- 用 `include`/`exclude` 明确测试发现；不使用未核实的 `test.dir`
- `@vue/test-utils` 2.6 props 响应性 breaking：只修实际失败用例，不预先 `reactive()`
- 验收：全量测试绿；覆盖率可生成

### Step 4 — TypeScript 6 + declaration 基线

- 升级 typescript 6.0.3、@types/node 24.x、vue-tsc 3.4.1（仅 docs）
- **保留 `tsc --emitDeclarationOnly`**；本步只调整 TypeScript 配置与构建，不改 `src/**`。记录 declaration emit 和源码 typecheck 的基线结果，源码诊断留到 Step 8 统一处理。
- `tsconfig.build.json`：
  - `rootDir: "./src"`；删除 `baseUrl`
  - `skipLibCheck: true`
  - `declarationDir: "./types"`
  - `types` 只保留 declaration emit 需要的（`node`、`vite/client`）；`vitest/globals` 放测试专用 config
- 处理 `tsconfig.build.json` 与 `tests/utils.ts` 的 include/exclude 冲突
- Vue 3 兼容验证：在独立 consumer 环境分别验证声明的最低 Vue 3 版本和开发所用的稳定版，记录安装、组件挂载与关键交互结果。仅在稳定版运行全量测试不能证明整个 peer 范围均兼容；若最低版本失败，先定位和记录，不擅自收紧 peer 范围。
- packed consumer fixture 的最终类型验收放到 Step 8；本步先确定 fixture 与解析配置，不因源码类型诊断提前修改 `src/**`。
- 新增 packed consumer fixture：
  - `npm pack` 出 tarball，在临时干净项目安装
  - `moduleResolution: bundler` + `node16` 两个场景
  - 断言 props/emits、默认导出、`external-css` 子路径、CSS 子路径
  - 覆盖已确认支持的旧 ESM/CJS `./dist/*` 子路径，并验证文件名变化后的精确 `exports` 别名
  - 构建仍在 Node 24 执行；在 Node 22.12.0 的独立消费者环境安装已打包 tarball，验证包入口的 `import` / `require`
- CJS 类型：1.x 复用 `types/index.d.ts`；`attw` 的 CJS/ESM 类型项记录为已知限制；后续按消费者反馈决定是否补 `.d.cts` 或转 ESM-only
- 本步验收：TypeScript 6 配置与声明输出路径确定；若现有源码诊断阻断 declaration emit，记录诊断并留到 Step 8 处理。完整类型门禁在 Step 8 验收。

### Step 5 — ESLint 10 flat config

- 升级 eslint 10.16.0、typescript-eslint 8.75.0、eslint-plugin-vue 10.13.0、vue-eslint-parser 10.5.1、@vue/eslint-config-typescript 14.9.0、prettier 3.10.2
- `eslint.config.mjs`：`withVueTs(...)` + `vueTsConfigs.recommended` + `pluginVue.configs['flat/strongly-recommended']`
- 本地用只读 `lint`；`lint:fix` 仅手动
- 删除 `.eslintrc.cjs`、`.eslintignore`、未使用插件
- 不为满足新规则提前改写 `src/**`；记录 lint 对源码的发现，避免引入要求无关源码改动的规则。
- Step 0–7 的 lint 只检查 tests/build/config infra 路径；完整源码 lint 放到 Step 8。
- 验收：lint 配置和 infra 文件通过检查；`src/**` 的 lint 与格式检查在 Step 8 通过。

### Step 6 — Docs

- 升级 vitepress 1.6.4
- 修复 `base: '/vue-easy-lightbox/'`、`socialLinks`、hero 链接、搜索、三语言路由
- 保留站点自包含的 `docs/site/package.json` 与 `docs/site/pnpm-lock.yaml`；迁移文档工具链时在站点目录内验证安装和构建
- 本地验证 `pnpm docs:build`，打印 docs 的 Vite 解析版本
- 站点源码与配置在 `docs/site/`；保留该目录自己的 `package.json` 与 `pnpm-lock.yaml`。本次不执行安装、构建或部署。

### Step 7 — Changesets（本地）

- `@changesets/cli@3.1.0`；脚本：
  - `changeset`、`version`（`changeset version`）、`release`（`changeset publish`）
  - `prepublishOnly: "pnpm build && publint && attw --pack ."`
  - 若后续决定恢复 UMD，将 `build:umd` 纳入 `pnpm build`，确保包检查和发布都在 `clean` 后生成 UMD
- 本地流程：`pnpm changeset` → commit → `pnpm version` → commit → tag → `pnpm release`（或 CI publish）
- UMD 决策放在核心工程升级完成后、正式打包前：结合使用数据决定是否恢复。如果恢复，增加独立 `build:umd`，并确保它在 `clean` 之后、`npm pack` / 发布之前运行并写入 `dist/`；由于 `files` 包含 `dist`，构建出的文件会进入 tarball。只有恢复 UMD 时才添加 `unpkg` / `jsdelivr` 字段和 CDN 文档。若本次发布不含 UMD，需在 Changeset 中明确记录该兼容变更并确定对应版本级别。
- 发布验证/发布 workflow 留到 Step 9
- `files: ["dist", "types", "README-CN.md"]`；npm 自动带 `README*`
- 回滚：`npm deprecate` + 修正版
- 补 issue 模板、标签、Renovate/Dependabot（无 PR 模式：只提 issue/branch，本地处理）
- 验收：Changesets 版本/changelog 流程可跑；先验证 pack 文件清单；完整 tarball consumer、类型与发布门禁放到 Step 8 源码验收后执行。

### Step 8 — 源码集中处理（infra 完成后）

- 更新 `AGENTS.md` 中随 infra 变更过期的 commands、依赖版本、构建产物与检查流程说明。
- 完成与升级相关的源码整理：格式化 `src/components/img-title.tsx`、`src/components/svg-icon.tsx`；处理入口所需的 `name!` 和 `import type` 调整。
- 处理 Step 0–7 记录的源码 lint、构建和类型问题；优先采用不改变运行时行为的修复。任何确实需要改变运行时行为的事项单独记录，不混入基础设施升级。
- 将 `typecheck` 加入 `pnpm check`；运行 `pnpm build:type`、packed consumer、完整 `format:check` 与 `pnpm check`。

### Step 9 — GitHub CI + 发布 workflow（最后）

- `.github/workflows/ci.yml`：
  - `on: push`（`dev`/`main`）+ `workflow_dispatch`
  - `actions/checkout@v7`、`pnpm/action-setup@v6`（12.26.0）、`actions/setup-node@v7`（Node 24）
  - `pnpm install --frozen-lockfile`
  - `pnpm check`、`pnpm check:package`、`pnpm build`
- 发布验证 workflow（push）与发布 workflow（tag）分开：
  - 验证：`npm pack --dry-run`、tarball consumer、publint、attw
  - 发布：tag 触发，`permissions: id-token: write`，npm trusted publishing + provenance
- Docs Pages workflow：后续增加 `configure-pages@v6` + `upload-pages-artifact@v5` + `deploy-pages@v5`；从 `docs/site/` 安装并构建站点，将 `docs/site/.vitepress/dist` 部署到 GitHub Pages；配置 `pages: write`、`id-token: write`、environment。替换现有 `bin/deploy-docs.sh` 的直接 force-push 发布路径。此项只进计划，本轮不部署
- 验收：push 后 CI 绿；tag 发布 dry-run 通过；Pages 部署成功

### 升级后的维护阶段（不预设 2.0）

- 升级完成的标准不是“发布一个新大版本”，而是：**Node 24 + pnpm 12 + Vite 8 + Vitest 5 + TS 6 + ESLint 10 + VitePress 1.6 + Changesets 的本地/CI 流程可持续维护**。
- `dev2.0/vitejs` 是当年的实验分支，不是路线图；不设 2.0 分支、不做“大版本重写”。
- UMD 暂不支持；升级后再评估是否以独立构建步骤恢复，并在发布前生成到 `dist/`。
- 后续工作直接来自 `issue-triage.md`，按优先级逐项处理，例如：
  - 手势/缩放：#158 + PR #159（触摸板）、#160（pinch 上限）、#153（位移边界）、#150（SVG）
  - 类型/集成：#157（composable `MaybeRef`）、入口导出 `Img`/`PropsImgs`
  - a11y：#59、#132
  - 文档/清理：#146、#135、#140/#129/#94
- 这些属于“行为/功能修复”，可以在基建升级完成后独立 commit；不再受本计划“源码只允许纯类型改动”的限制。

---

## 5. 依赖关系

```
Step 0a 本地基线 → Step 0b 移除 hooks → Step 0c 清理死依赖 → Step 1 Node/pnpm
  ├─ Step 2a ESM+TSX → Step 2b CSS → Step 2c CJS+exports → Step 3 Vitest 5
  ├─ Step 4 TypeScript 6
  ├─ Step 5 ESLint 10（依赖 Step 4）
  ├─ Step 6 Docs
  └─ Step 7 Changesets

Step 0–7 全部完成 → Step 8 集中处理源码并完成全量验收 → Step 9 CI + 发布 workflow
```

- Step 0a/0b/0c 必须先做；Step 0–7 不改 `src/**`；Step 8 依赖 Step 0–7 并集中处理源码；Step 9 在源码验收后接 CI。
- Step 2 的 2a/2b/2c 必须按顺序；TSX 验证不过不进入 CJS。
- Step 3 依赖 Step 2c（Vitest 5 要 Vite ≥6.4）。
- Step 5 依赖 Step 4（typescript-eslint 8 要 TS 6）。
- Step 6/7 独立，可穿插。

---

## 6. 全局验收标准

- `pnpm check`（lint、format:check、typecheck、test）绿。
- `pnpm check:package`（build、build:type、publint、attw、packed consumer）绿，或已知限制被明确记录。
- 核心构建产出 4 个 JS + 1 个 external CSS，命名与 `exports` 一致。UMD 不属于本轮验收契约。
- `types/index.d.ts` 在 `package.json#types` 指向的位置；packed consumer 的 `bundler`/`node16` 场景通过。
- 记录最低 Vue 3 版本和开发所用稳定版的 consumer 兼容验证结果；若有不兼容，说明影响范围并在发布前处理。
- Node 22.12.0 消费已打包产物的入口验证通过；构建和常规 CI 仍使用 Node 24。
- `import` 与 `require` 都可用。
- `pnpm docs:build` 成功，`base` 正确。
- 本地 `pnpm check` 拦截 lint/format/type/test 回归；Step 9 接入后 CI 再拦截一次。
- `src/**` 在 Step 0–7 保持无改动；最终 diff 只包含 Step 8 审阅过的升级所需源码调整，运行时行为保持一致。

---

## 7. 风险与回滚

| 风险 | 应对 |
| --- | --- |
| Rolldown + plugin-vue-jsx 的 TSX 转换不兼容 | Step 2a 先只做 ESM+TSX；通过则继续，失败按 `research.md` 的 Track B 评估 SFC fallback（不预写） |
| TS 6 `rootDir` 导致 `types/src/index.d.ts` | Step 4 显式 `rootDir`；CI 断言 `types/index.d.ts` |
| CJS 类型与 ESM 声明不一致 | 1.x 记录为 attw 已知限制；后续按反馈补 `.d.cts` 或 ESM-only |
| test-utils 2.6 props 响应性 | 只修失败用例；不预先 `reactive()` |
| pnpm 12 lockfile 重写 | 与 packageManager/workspace 同一 commit；`--frozen-lockfile` 验证 |
| VitePress 1.6.4 内置 Vite 5 与根 Vite 8 | 本地打印实际解析版本；docs 独立构建 |
| Windows CRLF | `.gitattributes` 长期方案；`endOfLine:auto` 过渡；CI Linux 权威 |
| 删除 hooks 后提交质量下降 | commit 前本地 `pnpm check`；Step 9 后 CI 再兜底 |
| UMD 暂缓支持 | 核心构建不生成 UMD、不声明 UMD CDN 入口；后续若恢复，须补独立构建、发布产物和 CDN 验证 |

**回滚**：每个 Step 独立 commit；Step 2 可回退到旧 Rollup 构建；Step 1 可回退 packageManager/lockfile；Step 4 可回退 tsconfig；已发布版本用 deprecate + 修正版。

---

## 8. 已确认的补充决策

- commitlint 完全删除。

---

## 9. 下一步

1. 继续逐条 review 本计划，确认细节后再开始执行。
2. Step 0a：抽 `vitest.config.ts`、加 `.prettierignore`/`.gitattributes`；两处源码文件暂不检查。
3. Step 0b：删除 hooks 与相关依赖。
4. Step 0c：清理确认未使用的依赖。
5. 每个 commit 本地验收；Step 9 接入 CI 前不推远端。
6. `docs/notes/` 保存当前升级计划、核心 research 结论和 issue 分诊。
