# Skeleton（骨架屏占位）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::skeleton>` |
| 分类 | 反馈与状态指示 |
| 组件形态 | 单文件原子组件（非 **Composable Component**，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯 HTML + CSS `ui-pulse` 呼吸动画） |
| 关键源码 | [skeleton.blade.php](../../resources/views/components/skeleton.blade.php) · [skeleton.css](../../assets/css/components/skeleton.css) · [base.css](../../assets/css/base.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供最小粒度的脉冲占位块，由 **Host Application** 通过 Tailwind CSS v4 工具类自由组合出文本行、头像、卡片或表格行骨架，减少异步数据加载时的布局偏移（CLS）。

### 明确不负责（与宿主应用的边界）
- 不内置预设形状（如 `circle` / `text` / `card`）、行数（`lines`）或宽高 Props：所有尺寸、圆角与排版完全交由宿主使用 Tailwind 工具类声明（如 `h-4 w-32`、`size-10 rounded-full`）。
- 不负责管理加载态切换：配合 Livewire 4 的 `@placeholder`、`wire:loading` 或条件 `@if` 由宿主控制显示时机。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::skeleton>` | 内容区域的结构占位块，预留目标内容几何空间 |
| `<x-ui::spinner>` | 紧凑环形加载指示器 |
| `<x-ui::progress>` | 线性进度条 |

---

## 2. 组合结构与插槽

- **单节点根元素**：渲染 `<div data-slot="skeleton" aria-hidden="true">{{ $slot }}</div>`。
- **默认插槽**：可选（通常为空；也可用于放置撑开隐形高度的占位结构，但需注意根节点已声明 `aria-hidden="true"`）。
- **公开 Slot**：`data-slot="skeleton"`。

### 典型用法
```blade
<div class="flex items-center gap-3" aria-busy="true" aria-label="加载用户信息">
    <x-ui::skeleton class="size-10 rounded-full" />
    <div class="space-y-2">
        <x-ui::skeleton class="h-4 w-40" />
        <x-ui::skeleton class="h-3 w-24" />
    </div>
</div>
```

---

## 3. Props 与正交契约

### Props 清单
- 无自定义 Props。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（宽高与圆角完全由宿主通过 `@layer utilities` 类控制）。

### 属性透传规则
- 合并 `data-slot="skeleton"` 与 `aria-hidden="true"`，透传全部宿主属性（`class`、`style`、`wire:loading` 等）。由于组件样式位于 `@layer components`，宿主传入的 `rounded-full`、`bg-*`、`h-*`、`w-*` 等工具类无条件胜出。

---

## 4. 数据流、状态机与核心交互

- **纯静态/服务端原子组件**：零 JS 开销，无状态机，可被 `@blaze(fold: true)` 在编译期静态折叠。
- **Livewire 4 协同**：常用于 Livewire 4 Lazy Component 的 `placeholder()` 视图或 `wire:loading` 区域。
- **对外事件**：无。

---

## 5. 无障碍与边界条件

### ARIA 策略
- 根节点默认携带 `aria-hidden="true"`，防止屏幕阅读器将纯装饰性占位块误读为空节点。
- 当页面整块区域处于骨架加载态时，建议 **Host Application** 在外层容器上标注 `aria-busy="true"` 或配合 `sr-only` 加载提示文本。

### 关键边界场景
- **零默认宽高**：`skeleton.css` 仅声明 `display: block`，不设置默认 `width` 或 `height`；若宿主未传任何尺寸类且插槽为空，元素高度将为 `0`。
- **减弱动态效果**：`base.css` 在 `@media (prefers-reduced-motion: reduce)` 下将 `[data-slot='skeleton']` 设为 `animation: none`，呈现静态占位色块。

---

## 6. 样式与主题契约

- **公开 Slot**：`skeleton`。
- **关键 Theme Token**：
  - 圆角：`--radius-md`
  - 背景色：`--background-color-muted`（暗黑模式下自动跟随语义主题切换）
  - 动效：复用 `base.css` 中的 `@keyframes ui-pulse`（`1.8s var(--ease-ui) infinite`，50% 关键帧 `opacity: 0.45`）

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **原子化零 Props 设计**：不预设形状/行数快捷 Props，完全依赖 Tailwind CSS v4 工具类自由组合宽高与圆角。
- [ ] **默认无障碍隐藏**：自动输出 `aria-hidden="true"`，并在 `prefers-reduced-motion: reduce` 下停止脉冲动画。
- [ ] **零 JS 与编译期折叠**：支持 `@blaze(fold: true)`，适合在表格、卡片列表中高频复用。

### 需要您重点确认的潜在疑问 / 边界行为
1. **默认插槽内的内容受 `aria-hidden="true"` 影响**：
   - **当前实现**：`skeleton.blade.php` 保留了 `{{ $slot }}` 输出，同时在根节点写死 `aria-hidden="true"`（但宿主显式传入 `aria-hidden="false"` 可通过 `$attributes->merge()` 覆盖）。
   - **待确认**：保留 `{{ $slot }}` 以便宿主偶尔利用不可见文本撑开与真实内容等高的骨架块，该用法是否符合预期？
