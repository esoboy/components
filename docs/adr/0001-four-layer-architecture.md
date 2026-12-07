# 四层职责边界：Blade、Livewire 4、Alpine.js 与 Tailwind CSS v4

组件库确立严格且互不越界的四层分工：Blade 负责全部结构 DOM 渲染与初始属性输出；Livewire 4 负责业务数据流转、校验、重置与服务端通信；Alpine.js 负责不跨网络的纯客户端交互与无障碍状态；Tailwind CSS v4 负责全部视觉样式与主题构建。组件库自身**不注册任何内部 Livewire 组件**，也不在核心交互脚本中引入第三方运行时依赖，以保持零嵌套状态同步开销与最小运行时体积。

## Considered Options

- **封装内部 Livewire 子组件**：虽然能让复杂控件自带服务端逻辑，但会导致嵌套组件状态同步困难、破坏宿主数据所有权并带来额外网络往返。
- **使用 Alpine.js 接管大量 DOM 渲染**：会导致 SSR 首屏缺失、与 Livewire Morph 产生 DOM 冲突，违背服务端渲染优先原则。

## Consequences

- 业务状态与数据查询始终归属 **Host Application** 的 Livewire 组件，组件库只通过原生 Livewire 指令与事件通信。
- Alpine.js 仅处理焦点管理、键盘导航、浮层生命周期及极少数高频纯客户端派生节点，优先复用 Livewire 4 内置 Alpine 插件。
