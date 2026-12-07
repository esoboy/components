# Livewire 4 专用表单与数据流

本组件库定位为 Livewire 4 专用组件库，全面采用 Laravel 13 与 Livewire 4 的原生能力（`wire:model*`、`wire:loading`、`wire:target`、`wire:navigate`、`@blaze`、`@assets` 与 Laravel `$errors`），**明确放弃对传统原生 HTTP `<form>` 提交路径的兼容**。所有 **Livewire Form Control** 直接通过原生 `wire:model*` 或 Alpine `x-modelable` 同步数据，不再渲染用于传统表单提交的隐藏 `<input type="hidden">`，不依赖 `old()` 回显，也不劫持表单的原生 `submit`/`reset` 事件。

## Considered Options

- **同时兼容传统 HTTP 表单与 Livewire**：需要为每个复合控件维护双通道状态同步、隐藏域与 `old()` 回显逻辑，显著增加组件复杂度并经常与 Livewire Morph 冲突。

## Consequences

- 表单控件的 DOM 结构与交互脚本大幅简化，校验错误、加载态与重置完全由 Livewire 服务端状态驱动。
- 无状态或纯模板组件可直接启用 Livewire `@blaze` 编译期折叠，最大化渲染性能。
