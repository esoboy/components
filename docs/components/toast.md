# Toast（单条通知卡片）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::toast>`（子组件：`.icon` · `.content` · `.title` · `.description` · `.action` · `.close`） |
| 分类 | 反馈与状态指示 |
| 组件形态 | **Composable Component**（纯服务端静态/声明式卡片，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与全部 6 个子组件均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（单条声明式渲染；全局动态队列、堆叠动画与手势滑动归属 `<x-ui::toaster>` 的 `uiToaster`） |
| 关键源码 | [toast/index.blade.php](../../resources/views/components/toast/index.blade.php) · [toast/icon.blade.php](../../resources/views/components/toast/icon.blade.php) · [toast/content.blade.php](../../resources/views/components/toast/content.blade.php) · [toast/title.blade.php](../../resources/views/components/toast/title.blade.php) · [toast/description.blade.php](../../resources/views/components/toast/description.blade.php) · [toast/action.blade.php](../../resources/views/components/toast/action.blade.php) · [toast/close.blade.php](../../resources/views/components/toast/close.blade.php) · [toast.css](../../assets/css/components/toast.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供与全局动态通知视觉一致的单条声明式通知卡片（**Composable Component**），用于静态预览、自定义浮层容器或由 **Host Application** 自行控制显隐（`x-show` / `@if`）的局部通知。
- 根据 `status` 自动切换语义角色（`danger` / `warning` 为 `role="alert"`，其余为 `role="status"`），并与 `<x-ui::toaster>` 共享全部 `[data-slot='toast*']` 样式契约。

### 明确不负责（与宿主应用的边界）
- 不提供自动定时消失、堆叠折叠、悬停暂停、滑动关闭或全局事件监听：动态通知队列与生命周期完全由 `<x-ui::toaster>` + `Toast` / `ToastDispatcher` / `ToastMessage` 承担。
- 不内置默认状态图标：在静态 `<x-ui::toast>` 中，图标需由宿主通过 `<x-ui::toast.icon>` 或直接子 `<x-ui::icon>` / `<x-ui::spinner>` 显式声明。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::toast>` | 单条声明式通知卡片，无内部计时器或队列逻辑 |
| `<x-ui::toaster>` | 全局固定定位通知队列容器，负责动态推入、堆叠、自动消失与手势滑动 |
| `<x-ui::alert>` | 文档流内的全宽内联提示横幅（无悬浮阴影，支持 Grid 两列布局） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::toast>` | `<div role="status\|alert">` | `toast` | 根卡片容器（Flex 横向排布，`align-items: flex-start`） |
| `<x-ui::toast.icon>` | `<span>` | `toast-icon` | 前置图标包装槽（宽 `--spacing (size-4)`、高 `1.25rem` 与首行标题垂直对齐）；也可直接在 `<x-ui::toast>` 根下放 `<x-ui::icon>` / `<x-ui::spinner>` |
| `<x-ui::toast.content>` | `<div>` | `toast-content` | 文本主体列（`flex: 1 1 0%; min-width: 0`），包裹 `.title` 与 `.description`（也可内嵌 `.action` 实现底置按钮） |
| `<x-ui::toast.title>` | `<div>` | `toast-title` | 通知标题（`font-weight: 500`，支持 `overflow-wrap: anywhere`） |
| `<x-ui::toast.description>` | `<p>` | `toast-description` | 通知正文描述（`--text-xs`） |
| `<x-ui::toast.action>` | `<div>` | `toast-action` | 动作按钮区（置于根下为右侧对齐；置于 `.content` 内自动切换为左对齐且带 `margin-block-start: 0.375rem`） |
| `<x-ui::toast.close>` | `<div>`（**Trigger Container**） | `toast-close` | 右上角关闭按钮容器（`margin-inline-start: auto`），由宿主放入关闭 `<x-ui::button>` |

### 典型组合结构
```blade
<x-ui::toast status="success" variant="default">
    <x-ui::toast.icon>
        <x-ui::icon name="circle-check" />
    </x-ui::toast.icon>
    <x-ui::toast.content>
        <x-ui::toast.title>已保存草稿</x-ui::toast.title>
        <x-ui::toast.description>内容已自动同步至云端。</x-ui::toast.description>
    </x-ui::toast.content>
    <x-ui::toast.action>
        <x-ui::button size="xs" variant="outline">撤销</x-ui::button>
    </x-ui::toast.action>
    <x-ui::toast.close>
        <x-ui::button size="icon-xs" variant="ghost" aria-label="关闭">
            <x-ui::icon name="x" size="xs" />
        </x-ui::button>
    </x-ui::toast.close>
</x-ui::toast>
```

---

## 3. Props 与正交契约

### `<x-ui::toast>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验；仅允许 `['default', 'soft', 'outline']`，非法值抛 `InvalidArgumentException` | 控制卡片形态：`default` 保持中性浮层表面与边框仅图标跟随 `status` 着色；`soft` 柔和着色背景/边框/文字；`outline` 静态透明底 + 语义边框/文字/图标 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制语义色板，并决定默认 `role` |

- 全部 6 个子组件均无自定义 Props，仅合并对应 `data-slot` 并透传宿主属性。

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `soft` | `outline`（默认 `default`）。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 根节点合并 `data-slot="toast"`、`data-variant`、可选 `data-status` 与自动推导的 `role`，透传全部宿主属性（`class`、`id`、`x-show`、`aria-live`、`aria-atomic` 等）。

---

## 4. 数据流、状态机与核心交互

- **纯服务端声明式组件**：无内置状态机与自动定时关闭；如需声明式关闭，由宿主结合 Alpine `x-data="{ open: true }"` 或 Livewire 布尔属性控制。
- **动态队列渲染**：当使用 `<x-ui::toaster>` 时，动态通知由 `toaster.blade.php` 内的 Alpine `<template x-for>` 直接生成同构 `[data-slot='toast'][data-stacked]` DOM，不经过 `<x-ui::toast>` Blade 模板编译，但共享同一套 `toast.css`。
- **对外事件**：无。

---

## 5. 无障碍与边界条件

### ARIA 契约
- 根节点根据 `status` 自动输出语义角色：
  - `status="danger"` 或 `status="warning"`：`role="alert"`。
  - 其他情况（`null` / `classic` / `info` / `success`）：`role="status"`。
- 静态 `<x-ui::toast>` 节点支持 `:focus-visible` 聚焦环（`--ring-color-focus`）。
- `<x-ui::toast.description>` 渲染为 `<p>`，不应在其内部嵌套块级元素。

### 关键边界场景
- **长文本断行**：`.title` 与 `.description` 均设置 `text-wrap: pretty; overflow-wrap: anywhere`，且 `.content` 设置 `min-width: 0`，防止超长无空格 URL 或错误码撑破卡片宽度。
- **`outline` 变体透明背景**：静态 `<x-ui::toast variant="outline">` 使用 `--toast-surface: transparent`（区别于 `<x-ui::toaster>` 堆叠态自动切换为不透明 `--background-color-floating`），在复杂背景上展示时需注意底层文字透出。
- **操作按钮对齐自适应**：当存在 `> [data-slot='toast-close']` 或 `[data-dismissible]` 时，根级 `> [data-slot='toast-action']` 自动由 `align-self: center` 切换为 `align-self: flex-start` 与首行齐平。

---

## 6. 样式与主题契约

- **公开 Slot**：`toast`、`toast-icon`、`toast-content`、`toast-title`、`toast-description`、`toast-action`、`toast-close`。
- **关键 Theme Token**：
  - 表面与阴影：`--background-color-floating`、`--background-color-surface-sunken`、`--border-color-default`、`--border-color-strong`、`--radius-xl`、`--shadow-floating`、`--shadow-control`
  - 语义角色：`--status-color`、`--status-soft`、`--status-border`、`--status-text`、`--text-color-default`、`--text-color-muted`
  - 排版与图标：`--text-sm`、`--text-xs`、`--spacing (size-4)`
- **状态色隔离**：`base.css` 对 `[data-slot='toast']:not([data-status])` 与内部中性 `<x-ui::button>` 重置 `--status-*`，确保动作按钮与关闭按钮不受父级语义色污染。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **角色自动分级**：`danger` / `warning` 默认 `role="alert"`，其余状态默认 `role="status"`。
- [ ] **与 Toaster 样式同源**：静态 `<x-ui::toast>` 与动态堆叠通知共享 `toast.css` 的全部 Slot 与状态色板。
- [ ] **灵活的动作位**：`.action` 既可放在根下右侧，也可放在 `.content` 内标题/描述下方，CSS 自动切换间距与对齐。

### 需要您重点确认的潜在疑问 / 边界行为
1. **静态 `<x-ui::toast>` 未默认输出 `aria-atomic="true"`**：
   - **当前实现**：`<x-ui::toaster>` 动态渲染的 toast 显式带有 `aria-live` 与 `aria-atomic="true"`，而静态 `<x-ui::toast>` 仅输出 `role="status"` 或 `role="alert"`（未输出 `aria-atomic="true"`）。
   - **待确认**：静态声明式 `<x-ui::toast>` 是否需要补上 `aria-atomic="true"` 以确保内容局部更新时屏幕阅读器完整播报标题与描述？
2. **静态 `<x-ui::toast.close>` 与动态 `[data-dismiss]` 的关闭按钮色板差异**：
   - **当前实现**：`toast.css` 仅对 `[data-slot='toast'] > [data-dismiss]` 应用了 `--toast-dismiss-color` / `--toast-dismiss-hover` 语义状态色；若宿主使用 `<x-ui::toast.close><x-ui::button ...>`，该按钮位于 `toast-close` 容器内且不带 `[data-dismiss]`，因此保持默认中性按钮颜色而非语义色。
   - **待确认**：这是有意保持中性按钮隔离，还是希望 `toast-close` 内的 ghost 按钮也继承 `--toast-dismiss-color`？
