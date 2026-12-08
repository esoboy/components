# Esoboy UI 工程编码规范

本规范定义了本仓库的硬性工程红线与四层代码编写标准，与 [GLOSSARY.md](GLOSSARY.md) 及 [docs/adr/](docs/adr/) 共同作为开发与代码审查（`/code-review`）的依据。

> 术语约定：本文所有加粗领域词均遵循 [GLOSSARY.md](GLOSSARY.md)。若发现规则与现有 ADR 冲突，请按 `docs/agents/domain.md` 显式上报，不得静默绕过。

---

## 1. 四层架构硬红线

### 1.1 Blade（DOM 渲染层）
- **结构决策在服务端完成**：基于 PHP 数据的标签切换（如传 `href` 时渲染 `<a>` 而非 `<button>`）、条件节点（如 `loading` 指示器、清除按钮、图标槽）必须在 Blade 中直接控制 DOM 渲染，禁止先输出再靠 CSS `display: none` 或 Alpine 隐藏。
- **禁止在组件模板 HTML 内使用 Blade 控制流指令**：组件与 partial 模板严禁在 HTML 标签内部（属性位）或 HTML 结构内部使用 `@if`、`@unless`、`@isset`、`@empty`、`@switch`、`@foreach`、`@forelse`、`@for`、`@while`、`@auth`、`@guest`、`@error` 等 Blade 控制流指令，避免 Livewire 预编译器输出 `<!--[if BLOCK]><![endif]-->` / `<!--[if ENDBLOCK]><![endif]-->` 注释破坏标签或污染组件 DOM（参见 ADR-0005）。条件属性一律在 HTML 外的 `@php` 块中通过 `$attributes->merge(...)` 或 `UiAttributes::bag(...)` 组装；组件内部的条件节点与循环结构统一使用原生 `<?php if (...): ?>` / `<?php foreach (...): ?>` 或在 `@php` 中预计算。
- **无默认类名**：组件模板严禁输出默认 `class="..."`。统一通过 `data-slot`、正交属性（`data-variant`、`data-status`、`data-size`）与 **State Attribute** 表达结构与状态，并完整透传 `$attributes`。
- **充分利用 `@blaze`**：无状态或纯结构原子组件标注 `@blaze(fold: true)`；依赖 `$errors`、翻译函数或 **Field Context** 的组件标注 `@blaze`。透传 `$attributes` 给下层组件的薄封装不得在不声明 `@props` 的情况下启用 `fold: true`。
- **组合优先**：集合、选项、导航与表格类组件必须实现为 **Composable Component**（父容器 + 子组件插槽），禁止新增 `:options` / `:items` / `:columns` 等数组快捷模式（参见 ADR-0006）。

### 1.2 Livewire 4（数据流转层）
- **零内部 Livewire 组件**：组件库禁止注册任何内部 Livewire 组件，也不直接耦合业务查询或 Eloquent 模型。
- **纯 Livewire 表单路径**：所有 **Livewire Form Control** 仅通过原生 `wire:model*` 或 Alpine `x-modelable` 同步数据；禁止渲染用于传统 HTTP `<form>` 提交的隐藏 `<input type="hidden">`，禁止依赖 `old()` 回显，禁止劫持原生表单 `submit`/`reset` 事件（参见 ADR-0002）。
- **Morph 与导航保护**：
  - 原生 `<dialog>`、`[popover]` 等由浏览器维护开合属性的根节点必须声明 `wire:ignore.self`，禁止用 `wire:ignore` 冻结内部业务插槽（参见 ADR-0005）。
  - 链接类组件原生透传 `wire:navigate`；动作按钮原生协作 `wire:click`、`wire:loading` 与 `wire:target`。
  - 按需加载的重型外部资源必须通过 `@assets`（`data-navigate-once`）单次注入。
- **宿主掌控语言环境**：组件库仅消费当前请求上下文的翻译资源，不在组件内做跨请求 Locale 持久化或猜测。

### 1.3 Alpine.js（客户端交互层）
- **逻辑集中与零第三方依赖**：交互逻辑必须集中在脚本源码目录中以 `Alpine.data` / 插件形式管理，禁止在 Blade 模板内编写大段内联 `x-data` 函数体；核心交互包严禁引入任何第三方运行时依赖。
- **原生与内置插件优先**：优先复用现代浏览器原生能力（`<dialog>`、Popover API、CSS `scroll-snap`）与 Livewire 4 内置 Alpine 插件（`x-trap`、`$focus`、`x-collapse`、`x-resize`、`x-sort`、`x-mask`），不重复造轮子。
- **按需监听与彻底清理**：关闭态的弹层/浮层不得持有常驻的全局 `scroll`/`resize` 监听或 `ResizeObserver`/`IntersectionObserver`；组件销毁时必须释放全部手动注册的监听与定时器，确保 `wire:navigate` 切换零泄漏。
- **统一值变更事件**：表单控件的值变更统一对外派发原生 `change` 事件，内部辅助输入使用 `.stop` 隔离冒泡，不发明平行自定义变更事件。

### 1.4 Tailwind CSS v4（样式与主题层）
- **零类名选择器、零 `@apply`、零运行时合并**：样式源中严禁出现 `.ui-*`、`.dark` 等类名选择器，严禁使用 `@apply`，也不引入 `tailwind-merge`。
- **严格的 CSS Layer 分层**：
  - 所有 **Theme Token** 定义与暗色覆盖置于 `@theme` / `@layer theme`。
  - 所有组件默认样式置于 `@layer components`，仅使用 `[data-slot="..."]`、`data-*`、ARIA 属性与原生伪类选择器。
  - 确保 **Host Application** 透传的任何工具类位于 `@layer utilities` 并无条件覆盖默认样式（参见 ADR-0004）。
- **零硬编码色值与现代 CSS 优先**：组件样式严禁在主题文件之外硬编码色值（`#hex`、`rgb()`、`hsl()`、`white`/`black`）；优先使用 `:has()`、`color-mix()`、`@starting-style`、`transition-behavior: allow-discrete` 等 **Modern Browser Baseline** 原生特性，严禁添加旧版浏览器降级 hack 或 Polyfill（参见 ADR-0003）。
- **暗黑模式策略无关**：暗色样式一律使用 `@variant dark` 声明，不做任何 `.dark` 类名或特定属性的假设，切换策略完全交由 **Host Application** 决定。

---

## 2. 正交属性与无障碍契约

- **`variant`（形态变体）**：仅描述视觉形态或结构布局，严禁承载语义颜色词（拒绝 `destructive`、`danger`、`error`、`success`、`warning`、`info`、`type`）。
- **`status`（语义状态）**：独立控制语义色板，可与任意 `variant` 自由组合，不与工作流进度/执行状态混用（进度态使用 `state` / `data-state`）。
- **`size`（尺寸刻度）**：统一从全库有序尺寸阶梯中选取子集，不使用 `default`、`base`、`normal` 作为尺寸名；非视觉尺寸语义不得占用 `size`。
- **触发器容器（Trigger Container）**：交互组件的触发区与弹层关闭包装器统一使用 `<div>` 容器，严禁外层使用 `<button>` 或内联 `<span>` 包裹宿主内容，避免嵌套 `<button>` 冲突，且严禁向容器内部宿主子元素穿透样式。
- **字段上下文（Field Context）与无障碍**：表单控件自动从当前 **Field Context** 继承 `id`、校验错误态（`data-invalid`、`aria-invalid="true"`）、`aria-describedby`、`disabled` 与 `required`；禁止生成重复 `id` 或悬空 `aria-describedby` 引用；可交互清除/关闭按钮必须可键盘聚焦（禁止无故附加 `tabindex="-1"`）。

---

## 3. PHP 与测试标准

- **PHP 强类型**：所有 PHP 文件声明 `declare(strict_types=1);`，优先使用 readonly 值对象、Enum 与明确返回类型，零动态魔法属性。
- **零全局配置文件**：除非有明确的架构决策，组件库不强迫宿主发布全局配置文件，优先通过组件属性与 **Theme Token** 配置。
- **自动化质量门禁**（代码格式化与静态类型检查由工具强制，提交前必须全绿）：
  - PHP 格式化与静态分析：`vendor/bin/pint --test`、`composer analyse`（Larastan）
  - PHP 与 Livewire 集成测试：`composer test`（Pest，覆盖 Blade 渲染、`@blaze` 折叠、`wire:model*` 绑定、`$errors` 校验态与正交属性）
  - 前端构建、样式审计与脚本测试：`npm run build`、`npm test`、`npm run format:check`
  - 交互组件浏览器验收：覆盖键盘导航、焦点管理、无障碍属性、暗黑模式切换与零 Console 报错。
