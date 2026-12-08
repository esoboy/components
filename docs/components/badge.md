# Badge（徽章）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::badge>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子组件（纯展示或链接标签，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + CSS 变体/状态色板） |
| 关键源码 | [badge.blade.php](../../resources/views/components/badge.blade.php) · [badge.css](../../assets/css/components/badge.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) · [base.css](../../assets/css/base.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 以紧凑胶囊（`9999px (rounded-full)`）形态展示状态标签、分类标识、计数摘要或可点击筛选/跳转标签（传入 `href` 时切换为 `<a>`）。
- 完整实现 **Variant** × **Status** × **Size Scale** 三维正交视觉契约，与 `<x-ui::button>` 共享同一套 `--status-*` 语义色板与状态色隔离机制。

### 明确不负责（与宿主应用的边界）
- 不内置关闭/删除按钮或内置前置圆点属性：若需在徽章内放置图标或关闭按钮，由 **Host Application** 在默认插槽中自由组合（例如搭配 `<x-ui::icon>`）。
- 不承担表单输入或可交互多选标签芯片管理：多选可移除芯片归属 `<x-ui::tags-input>` 与 `<x-ui::combobox>`。
- 不承担段落正文内的行内高亮标注（`<mark>`）：正文中随字号缩放的引用/关键词标注归属 `<x-ui::marker>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::badge>` | 独立胶囊状（`9999px (rounded-full)`）状态/分类标签，固定控件字号刻度，支持 4 种形态与 5 种语义状态 |
| `<x-ui::marker>` | 行内文本高亮标注（`<mark>` / `<a>`），圆角矩形且字号随上下文相对缩放（`0.92em`） |
| `<x-ui::button>` | 标准动作触发器或导航按钮，拥有完整控件高度、加载态与禁用态处理 |

---

## 2. 组合结构与插槽

- **单节点根元素**：无子组件；仅提供默认插槽 `{{ $slot }}`。
- **服务端标签决策**：
  - 未传 `href`（`href === null`）：渲染 `<span>`。
  - 传入 `href`（`href !== null`）：渲染 `<a>`，并启用悬停交互态样式（`a[data-slot='badge']:hover`）。
- **公开 Slot**：`data-slot="badge"`（根节点）。

### 典型用法示例
```blade
{{-- 语义状态 + 形态正交组合 --}}
<x-ui::badge variant="secondary" status="success">已发布</x-ui::badge>
<x-ui::badge variant="outline" status="warning" size="sm">待审核</x-ui::badge>

{{-- 带图标的可导航徽章 --}}
<x-ui::badge href="/tags/laravel" wire:navigate variant="secondary">
    <x-ui::icon name="tag" /> Laravel
</x-ui::badge>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验，仅允许 `['default', 'secondary', 'outline', 'ghost']`；传入 `'link'`、语义色词或非法值抛 `InvalidArgumentException` | 控制徽章视觉形态 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验，允许 `ComponentSize::CONTROL`；非法值抛 `InvalidArgumentException` | 控制高度、水平内边距与字号 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制语义色板，不传时走 `primary` / 中性默认色 |
| `href` | `?string` | `null` | 非 `null` 即切换渲染 `<a>` 并输出 `href` 属性 | 导航链接地址，可透传 `wire:navigate` |

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `secondary` | `outline` | `ghost`（默认 `default`；不支持 `link`）。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，不输出 `data-status`），与任意 `variant` 自由组合。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性透传规则
- 通过 `UiAttributes::slot()` 组装 `data-slot="badge"`、`data-variant`、`data-size`、可选 `data-status` 与可选 `href`，其余宿主属性（`class`、`wire:navigate`、`target`、`rel`、`aria-*`、`data-*`）全部透传到根节点。

---

## 4. 数据流、状态机与核心交互

- **纯服务端渲染**：无 Alpine 模块、无客户端状态机、无对外事件、不读取 **Field Context**。
- **Livewire 4 协同**：传入 `href` 并透传 `wire:navigate` 时可直接作为 SPA 风格导航标签；由于声明了 `@blaze(fold: true)`，静态徽章可在编译期折叠为零运行时开销 HTML。
- **悬停态精准隔离**：CSS 仅针对 `a[data-slot='badge']:hover` 施加悬停背景切换，纯展示 `<span>` 徽章在鼠标移入时保持静止，避免误导用户以为可点击。

---

## 5. 无障碍与边界条件

### 键盘交互
- `<span>` 模式：非交互展示元素，不进入 Tab 聚焦顺序。
- `<a>` 模式：遵循原生链接 `Tab` 聚焦与 `Enter` 激活行为，`:focus-visible` 显示 `--status-color`（或 `--color-focus`）边框与 `--ring-color-focus`。

### ARIA 与焦点管理
- 当徽章承载纯计数或状态缩写时，建议由 **Host Application** 结合上下文文本或 `aria-label` 提供完整语义。
- 内部 `svg` 固定为 `--spacing (size-3)` 且设置 `pointer-events: none; flex-shrink: 0;`。

### 禁用态与关键边界场景
- 组件不声明 `disabled` Prop，也不提供链接禁用态降级逻辑。
- 徽章默认 `white-space: nowrap; overflow: hidden; width: fit-content;`，过长文本不会换行；若需在窄容器中截断，宿主可自行透传 `max-w-* truncate` 等工具类。

---

## 6. 样式与主题契约

- 全部样式位于 [badge.css](../../assets/css/components/badge.css) 的 `@layer components` 中。
- 关键 `data-slot` 与状态钩子：`data-slot="badge"`、`data-variant`、`data-size`、`data-status`。
- 关键 **Theme Token**：
  - 形状与字号：`9999px (rounded-full)`、`--text-xs`、`--text-xs`、`--spacing (size-3)`
  - 语义色板映射：消费 `--status-{solid,hover,fg,soft,soft-hover,border,ink}`，缺省分别回退至 `--color-primary*`、`--background-color-muted*`、`--border-color-strong`、`--text-color-default`、`--color-focus`
  - 动效与聚焦：`--transition-duration-fast`、`--ease-ui`、`--ring-color-focus`
- **状态色隔离**：[base.css](../../assets/css/base.css) 对 `[data-slot='badge']:not([data-status])` 显式重置全部 `--status-*` 与 `--ring-color-focus`，确保放入 `<x-ui::alert status="danger">` 等容器内的中性徽章不被祖先染色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **正交属性完整**：支持 4 种 `variant` × 5 种 `status` × 4 档 `size`，非法值抛出 `InvalidArgumentException`。
- [ ] **标签语义区分**：无 `href` 渲染 `<span>` 且无悬停变色；有 `href` 渲染 `<a>` 并自动启用悬停与聚焦光环。
- [ ] **状态色隔离**：嵌套于带 `status` 的容器内时，中性徽章不受祖先状态色污染。

### 需要重点确认的潜在疑问 / 边界行为
1. **`size="xs"` 字号存在局部硬编码值 `0.6875rem`**：
   - **当前实现**：`[data-slot='badge'][data-size='xs']` 使用 `font-size: 0.6875rem;`（11px），其余档位均使用 `--text-xs` / `--text-xs` **Theme Token**。
   - **待确认**：是否需要将其抽离为全局字号 Token（如 `--text-sm-2xs`），还是作为徽章极小档位特例保留？
2. **链接态徽章不支持 `disabled` 处理**：
   - **当前实现**：与 `<x-ui::button>` 不同，`<x-ui::badge href="..." disabled>` 不会移除 `href` 或补充 `aria-disabled="true"` / `tabindex="-1"`。
   - **待确认**：徽章作为轻量标签是否明确无需禁用态，还是希望链接徽章具备与按钮一致的禁用保护？
3. **`@blaze(fold: true)` 未声明 `unsafe: ['attributes']`**：
   - **当前实现**：`badge.blade.php` 直接使用 `@blaze(fold: true)`（与 `button.blade.php` 的 `@blaze(fold: true, unsafe: ['attributes'])` 写法存在差异）。
   - **待确认**：动态 `$attributes` 透传给 `<x-ui::badge>` 时在 Blaze 编译期折叠中是否完全安全，是否需要与 `button` 保持一致？
