# vue-easy-lightbox — Issue 分诊（2026-12-08）

仓库：`XiongAmao/vue-easy-lightbox` · 当前 npm `latest = 1.19.0` · 最后一个 release commit `ecc6a0a`（2024-03-05）
状态：开放 issue **25** 个、开放 PR **1** 个（#159）、已关闭 79 个。
标签覆盖率：仅 8/25 个 open issue 有标签；仓库无 `.github/`（无 CI、无 issue/PR 模板）。

## 一、手势与缩放（9）

| # | 标题 | 类型 | 状态 / 建议 |
| --- | --- | --- | --- |
| 160 | 双指缩放无法超过屏幕（按钮可以） | bug | 可复现：pinch 上限 `maxScale*1.5`，按钮/滚轮 `maxScale*maxZoom`（默认 ×3），需统一钳制 |
| 158 | 触摸板捏合会同步缩放页面 | bug | **有 PR #159**（wheel 且 `ctrlKey` 时 `preventDefault`），可优先 review/合并 |
| 154 | 禁用 zoom/pinch 后仍显示 resize 按钮 | UX bug | 小改动：Toolbar 按 `zoomDisabled && pinchDisabled` 隐藏 resize |
| 153 | 放大到最大后无法平移到顶部 | bug | 缺少位移边界（`top/left` 无约束），纳入 gesture 重构 |
| 150 | SVG 没有宽度 / 无法显示 | bug | `naturalWidth = 0` → `maxScale = 0`；给 SVG 兜底尺寸或用 `viewBox`；有 CSS workaround |
| 141 | Chromium 报 non-passive scroll-blocking listener | 性能/告警 | 模态的 `touchmove`/`wheel` 监听；改用 `touch-action: none` + passive，或显式声明 |
| 140 | `zoomScale` 不生效 | bug（缺信息） | 2023 年起无复现；请求最小复现或关闭 |
| 94 | `zoom-disabled` 时滚轮仍滚动页面 | bug（缺信息） | 2022 年；同样请求复现；可能与 #158/#141 同源 |
| 108 | 希望暴露缩放值 / 缩放时才允许拖动 | feature | 合理 API 需求：`on-zoom`、`scale` 或 `zoom` 事件；随 2.0 gesture 重做 |

## 二、类型、打包与集成（3）

| # | 标题 | 类型 | 状态 / 建议 |
| --- | --- | --- | --- |
| 157 | `useEasyLightbox` 的 `imgs` 不接受 `Ref/ComputedRef` | 类型 bug | 真实缺口：`UseEasyLightboxOptions.imgs` 应为 `MaybeRef<PropsImgs>`；同时 `Img/PropsImgs` 未从入口导出 |
| 146 | Vue3 + Vite 下 external-css 不生效 | 使用/文档 | 维护者已给答案（去掉 alias，改用 `vue-easy-lightbox/external-css` + 显式 CSS）；可整理进 FAQ 后关闭 |
| 129 | Vue3 + Vite 下图片随机放大、无工具栏 | 缺信息 | 2023-04 后无回复；大概率是旧版 CSS/入口混用；模板回复 + 请求复现 |

## 三、可访问性（2）

| # | 标题 | 类型 | 状态 / 建议 |
| --- | --- | --- | --- |
| 59 | 键盘不可导航、缺 labels/alt | enhancement | 2020 年至今未做，`help wanted`；工具条是 `<div role="button">` 无 `tabindex` |
| 132 | 打开后无法限制焦点（focus trap） | feature | 与 #59 同一主题；需要真实 `<button>`、`role="dialog"`、Tab 循环、`aria-modal` |

## 四、功能请求（10）

| # | 标题 | 类型 | 状态 / 建议 |
| --- | --- | --- | --- |
| 156 | 下载当前图片 | feature（空正文） | 低成本：`<a download>` 工具栏按钮 + 插槽；先补需求描述 |
| 155 | `defaultZoom` prop | feature（空正文） | 低成本；与 #108 一起设计缩放 API |
| 152 | 可配置遮罩阴影（模糊/透明度） | feature | 低成本：CSS 变量（`--vel-mask-bg` 等） |
| 151 | `onLoad` 事件 | feature | 低成本；目前只有 `on-error` |
| 143 | 图片上可点 / 自定义内容 slot | feature | 点击与滑动手势冲突，维护者已说明难做；需先明确手势仲裁，再用 slot 解决 |
| 136 | 行内模式 + 命令式 API（`lightbox.show()`） | feature | 与组件式 API 并存，工作量中等；可参考 v-viewer |
| 135 | 模态内自定义按钮 | feature（已解答） | 已有 `toolbar`/`*-btn` 插槽；补文档示例后可关闭 |
| 137 | 缩放速度太慢 | feature | 提到 Vue2，且 `zoomScale` 已存在；确认诉求后关闭或并入 #108 |
| 83 | 缩略图 | feature | 呼声高（5 评论），维护者认为需重构；归入 2.0 |
| 82 | iframe / 视频 / 自定义内容 | feature | 与 #143 同源：需要一个 content slot / 渲染器抽象；也覆盖 SVG 场景 |

## 五、元 / 路线图（1）

| # | 标题 | 类型 | 状态 / 建议 |
| --- | --- | --- | --- |
| 109 | `v2.0 dev` TODO | tracking | 维护者自建 epic：限制位移、滑动切换、懒加载、缩略图、工具栏插槽、iframe；建议拆成独立 issue 并挂里程碑 |

## 六、结论（供讨论）

- **问题集中在手势引擎**（9/25），且多与 `maxScale`、位移边界、事件 passive 化相关；这是 2.0 重构的真正主题。
- **类型/入口暴露不足**（#157 + `Img/PropsImgs` 未导出）属于低成本、高影响修复。
- **可访问性**（#59/#132）自 2020 年悬置，是“现代化”最容易讲清楚的价值点。
- **维护流程缺口**：无 CI、无 issue 模板、标签覆盖率低，导致 2024 年的测试配置回归无人发现；建议先补流程再动大重构。
- **待清理**：#140/#129/#94 缺复现，可礼貌请求或关闭；#135/#146 已解答，可整理 FAQ 后关闭；#156/#155 空正文需补模板。
- **近期可落地**（1.20）：PR #159、`onLoad`、`defaultZoom`、阴影 CSS 变量、`MaybeRef` 类型、resize 按钮隐藏。
