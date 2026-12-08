# Livewire Morph 保护与 `wire:navigate` 生命周期边界

Livewire 4 会在服务端响应后对 DOM 执行增量 Morph，这会与浏览器原生 Top Layer 状态（如 `<dialog open>`、`[popover]`）以及客户端实例产生冲突；同时 Livewire 的 Morph 感知 Blade 预编译器会在 `@if`、`@unless`、`@isset`、`@foreach` 等控制流指令前后注入 `<!--[if BLOCK]><![endif]-->` / `<!--[if ENDBLOCK]><![endif]-->` 注释标记。因此，凡由浏览器原生维护开合属性的弹层根节点必须声明 `wire:ignore.self`（仅保护自身属性，不冻结内部动态内容 Morph）；组件库内部模板禁止在 HTML 标签属性位或 HTML 结构内使用 `@if` 等 Blade 控制流指令（条件属性统一在 HTML 外 `@php` 块经 `ComponentAttributeBag` / `UiAttributes::bag()` 组装，内部条件分支与循环使用原生 `<?php if (...): ?>` / `<?php foreach (...): ?>`）；凡在 `wire:navigate` SPA 导航下需按需加载的独立资源，必须使用 Livewire `@assets`（`data-navigate-once`）确保单次加载，所有 Alpine 交互模块必须在元素销毁时彻底释放事件监听与观察器。

## Considered Options

- **对整个弹层使用 `wire:ignore`**：会导致弹层内部的 Livewire 表单、校验错误信息与列表无法随服务端状态更新。
- **把弹层开合状态全部同步到服务端 Livewire 属性**：每次开关都会触发不必要的网络往返并引入交互延迟。

## Consequences

- 弹层壳层的原生状态在 Livewire 局部刷新时保持稳定，内部表单与插槽内容仍可正常响应 Livewire Morph。
- 页面通过 `wire:navigate` 反复切换时不会出现重复脚本加载、重复监听或内存泄漏。
