# Alert（内联提示横幅）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::alert>`（子组件：`.title` · `.description` · `.action`） |
| 分类 | 反馈与状态指示 |
| 组件形态 | **Composable Component**（纯服务端渲染，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与全部子组件均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯静态/服务端结构 + CSS Grid 排版） |
| 关键源码 | [alert/index.blade.php](../../resources/views/components/alert/index.blade.php) · [alert/title.blade.php](../../resources/views/components/alert/title.blade.php) · [alert/description.blade.php](../../resources/views/components/alert/description.blade.php) · [alert/action.blade.php](../../resources/views/components/alert/action.blade.php) · [alert.css](../../assets/css/components/alert.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 在页面文档流中呈现持久性的内联状态提示、系统公告、表单级错误摘要或操作提醒。
- 提供正交的 **Variant**（中性卡片 `default` / 柔和着色 `soft` / 镂空描边 `outline`）与 **Status** 语义色板，并通过 CSS `:has()` 自动感知直接子图标与右上角操作区，动态切换网格列布局。

### 明确不负责（与宿主应用的边界）
- 不内置关闭/自动消失状态机：若需要可关闭横幅，由 **Host Application** 在 `<x-ui::alert.action>` 内放置关闭按钮并结合 Alpine `x-show` 或 Livewire 状态控制显隐。
- 不内置默认状态图标属性（如 `icon="..."`）：图标由宿主在默认插槽中直接放置 `<x-ui::icon>` 或 `<svg>`（遵循 ADR-0006）。
- 不负责脱离文档流的瞬时浮层通知或全局队列管理。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::alert>` | 文档流内的持久性提示横幅，随页面滚动 |
| `<x-ui::toast>` / `<x-ui::toaster>` | Top Layer 瞬时通知与全局队列，支持自动消失与滑动关闭 |
| `<x-ui::alert-dialog>` | 模态确认对话框，强阻断用户操作 |
| `<x-ui::empty>` | 列表或区域的空数据占位引导 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::alert>` | `<div role="alert">` | `alert` | 根节点，CSS Grid 布局容器，承载 `data-variant` 与可选 `data-status` |
| `<x-ui::alert.title>` | `<div>` | `alert-title` | 提示标题（`font-weight: 500`） |
| `<x-ui::alert.description>` | `<div>` | `alert-description` | 详细说明文本（`text-wrap: pretty`） |
| `<x-ui::alert.action>` | `<div>` | `alert-action` | 绝对定位在右上角（`inset-block-start: 0.5rem; inset-inline-end: 0.5rem`）的操作区容器 |
| 直接子图标（可选） | `<x-ui::icon>` 或 `<svg>` | `icon` / 无 | 置于 `<x-ui::alert>` 直接子级时，CSS `:has()` 自动切换为两列网格并将图标跨两行对齐 |

### 典型组合结构
```blade
<x-ui::alert status="warning" variant="default">
    <x-ui::icon name="triangle-alert" />
    <x-ui::alert.title>即将到期</x-ui::alert.title>
    <x-ui::alert.description>您的订阅将在 3 天后过期，请及时续费以避免服务中断。</x-ui::alert.description>
    <x-ui::alert.action>
        <x-ui::button size="xs" variant="outline">续费</x-ui::button>
    </x-ui::alert.action>
</x-ui::alert>
```

---

## 3. Props 与正交契约

### `<x-ui::alert>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验；仅允许 `['default', 'soft', 'outline']`，传入语义色词或非法值抛 `InvalidArgumentException` | 控制卡片形态：`default` 保持中性表面与边框仅图标跟随 `status` 着色；`soft` 柔和着色背景/边框/文字；`outline` 透明底 + 语义边框/文字/图标 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制语义色板，不传时使用中性表面色 |

- 子组件 `.title`、`.description`、`.action` 均无自定义 Props，仅合并 `data-slot` 并透传全部宿主属性。

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `soft` | `outline`（默认 `default`）。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，不输出 `data-status`）。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- `<x-ui::alert>` 通过 `UiAttributes::slot()` 合并 `data-slot="alert"`、`data-variant`、可选 `data-status` 及默认 `role="alert"`，宿主的 `class`、`role`、`aria-*`、`x-show`、`wire:*` 等均通过 `$attributes->merge($meta)` 透传（宿主显式传入 `role` 可覆写默认的 `role="alert"`）。

---

## 4. 数据流、状态机与核心交互

- **纯服务端声明式组件**：无内部客户端状态机，不依赖 Alpine.js，不读取 **Field Context**。
- **Livewire 4 协同**：完全随 Livewire 4 Morph 响应式条件渲染（如 `@if ($errors->any()) <x-ui::alert status="danger">...`）；无客户端状态，零 Morph 冲突风险。
- **对外事件**：无。

---

## 5. 无障碍与边界条件

### 键盘交互与 ARIA
- 无内置可聚焦元素或键盘快捷键；若在 `<x-ui::alert.action>` 内放入按钮或链接，遵循对应交互控件的原生键盘语义。
- 根节点默认输出 `role="alert"`（在屏幕阅读器中等效于 `aria-live="assertive"`，动态插入 DOM 时会立即打断并播报）。

### 关键边界场景
- **右侧操作区预留空间**：当存在直接子级 `[data-slot='alert-action']` 时，根节点自动增加 `padding-inline-end: 4.5rem` 避免正文与右上角操作区重叠。若操作区包含多个按钮或较长文本，宿主需按需通过工具类增大 `pe-*`。
- **多列网格与图标对齐**：仅直接子级 `> [data-slot='icon']` 或 `> svg` 会触发两列网格（`grid-template-columns: auto 1fr`）并将 `.title` / `.description` 固定到第 2 列（`grid-column-start: 2`）；图标固定 `grid-row: span 2` 并垂直微调 `translateY(0.125rem)`。
- **RTL 布局**：内边距（`padding-inline-end`）、文本对齐（`text-align: start`）与操作区定位（`inset-inline-end`）全部采用 CSS 逻辑属性，原生支持 RTL。

---

## 6. 样式与主题契约

- **公开 Slot**：`alert`、`alert-title`、`alert-description`、`alert-action`。
- **关键 Theme Token**：
  - 圆角与字号：`--radius-lg`、`--text-sm`、`--spacing (size-4)`
  - 表面与语义色：`--background-color-surface`（`default` 中性底）、`--border-color-default`（`default` 中性边框）、`--status-soft`（`soft` 变体底色，回退 `--background-color-surface-sunken`）、`--status-border`（`soft` 变体边框色，回退 `--border-color-default`）、`--status-color`（图标色及 `outline` 变体边框色，回退 `currentColor` / `--border-color-strong`）、`--status-text`（`soft`/`outline` 文字色，回退 `--text-color-default`）、`--text-color-muted`
- **描述文本色板差异**：`default` 变体下始终保持 `--text-color-muted`（仅图标随 `status` 着色）；`soft` / `outline` 变体下设置非 `classic` 语义状态（`info`/`success`/`warning`/`danger`）时自动混色为 `color-mix(in oklab, var(--status-text) 88%, transparent)`，兼顾暗黑模式对比度。
- **状态色隔离**：`base.css` 对 `[data-slot='alert']:not([data-status])` 与内部中性控件（如 `[data-slot='button']:not([data-status])`）显式重置 `--status-*`，防止嵌套时发生语义色泄漏。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **正交属性**：`variant` 为 3 种形态（`default` / `soft` / `outline`），`status` 独立控制 5 种语义色板，非法值抛异常。
- [ ] **组合式布局**：图标、标题、描述、操作区全部由插槽组合，CSS `:has()` 自动推导单列/双列网格与右侧留白。
- [ ] **状态色隔离**：在 `<x-ui::alert status="danger">` 内放置不带 `status` 的 `<x-ui::button>` 时，按钮保持中性样式不被染红。

### 需要您重点确认的潜在疑问 / 边界行为
1. **静态信息横幅默认输出 `role="alert"` 的无障碍语义**：
   - **当前实现**：`alert/index.blade.php` 无条件合并 `'role' => 'alert'`。对于首屏静态展示的提示横幅（如 `status="info"` 或中性公告），`role="alert"` 在部分屏幕阅读器上属于强打断（assertive）实时区域。虽然宿主可通过传入 `role="status"` 或 `role="note"` 覆写，但默认行为偏向错误/紧急警报。
   - **待确认**：是否保持全量默认 `role="alert"`，还是按 `status` 区分（如 `danger`/`warning` 用 `alert`，其余用 `status` 或 `region`）？
2. **存在图标且子节点超过两行时的 Grid 排版行为**：
   - **当前实现**：`alert.css` 仅将 `> [data-slot='alert-title']` 与 `> [data-slot='alert-description']` 显式置于 `grid-column-start: 2`，且图标仅 `grid-row: span 2`。如果宿主在带图标的 Alert 中放入自定义直接子节点（如列表 `<ul>` 或第三个块级元素），该节点可能落入第 1 列（图标正下方）而非与正文左对齐。
   - **待确认**：是否符合预期（约定仅使用 `.title` / `.description` 承载正文，复杂内容嵌套在 `.description` 内），还是希望文档/样式对第 2 列对齐做更通用约束？
3. **`alert-action` 固定 `padding-inline-end: 4.5rem` 的宽度假设**：
   - **当前实现**：`:has(> [data-slot='alert-action'])` 写死 `4.5rem` 右侧内边距，仅适用于单个小型按钮或图标关闭按钮；若操作区放置“查看详情 + 关闭”双按钮，可能遮挡标题/描述尾部文字。
   - **待确认**：该绝对定位 + 固定留白方案是否满足设计预期，复杂操作栏是否约定由宿主通过工具类（如 `pe-28`）调整？
