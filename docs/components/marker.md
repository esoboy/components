# Marker（行内标记）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::marker>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子排版组件（行内高亮标注或可点击引用标记，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染） |
| 关键源码 | [marker.blade.php](../../resources/views/components/marker.blade.php) · [marker.css](../../assets/css/components/marker.css) · [base.css](../../assets/css/base.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 在正文段落、搜索结果摘要或引用说明中以行内高亮块（`<mark>`）突出关键词、实体或引用片段；传入 `href` 时切换为可点击行内链接（`<a>`）。
- 字号采用相对比例（`0.92em`）与基线对齐（`vertical-align: baseline`），自动跟随周围标题或正文的字号缩放而不破坏行文节奏。
- 支持 **Variant**（`default` / `secondary` / `outline`）与 **Status**（5 种语义色板）组合，并受 `base.css` 状态色隔离保护。

### 明确不负责（与宿主应用的边界）
- 不承担关键词自动分词高亮匹配逻辑：文本切分与包裹位置完全由 **Host Application** 在模板中决定。
- 不承担独立的控件级胶囊状态标签：需要固定高度刻度、胶囊圆角（`9999px (rounded-full)`）或实心填充色时，应使用 `<x-ui::badge>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::marker>` | 嵌入正文流的行内高亮/引用标注（`<mark>` / `<a>`），圆角矩形、`0.92em` 相对字号、柔和背景色（`--status-soft`） |
| `<x-ui::badge>` | 独立胶囊状（`9999px (rounded-full)`）标签，使用固定控件高度与字号刻度，默认形态为实心主色（`--status-color`） |
| `<x-ui::text href="...">` | 普通下划线行内链接，无背景底色块与内边距 |

---

## 2. 组合结构与插槽

- **单节点根元素**：无子组件；仅提供默认插槽 `{{ $slot }}`。
- **服务端标签决策**：
  - 未传 `href`（`href === null`）：渲染语义 `<mark>` 元素。
  - 传入 `href`（`href !== null`）：渲染 `<a>` 元素，并启用悬停与 `:focus-visible` 交互样式。
- **公开 Slot**：`data-slot="marker"`（根节点）。

### 典型用法示例
```blade
{{-- 正文内关键词高亮 --}}
<x-ui::text>
    已为您匹配到 <x-ui::marker status="warning">Livewire 4</x-ui::marker> 相关变更。
</x-ui::text>

{{-- 可点击的实体/引用标记 --}}
<x-ui::text>
    详细配置请参考 <x-ui::marker href="/docs/theme" wire:navigate variant="outline" status="info">Theme Token</x-ui::marker>。
</x-ui::text>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验，仅允许 `['default', 'secondary', 'outline']`；传入非法值或语义色词抛 `InvalidArgumentException` | 控制标记底色与边框形态 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制语义柔色板（`--status-soft` / `--status-text` / `--status-border`） |
| `href` | `?string` | `null` | 非 `null` 即切换渲染 `<a>` 并输出 `href` | 链接地址，可透传 `wire:navigate` |

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `secondary` | `outline`（默认 `default`）。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，回退中性底色）。
- **`size`（尺寸刻度）**：**不支持**（刻意使用 `font-size: 0.92em` 随宿主上下文排版字号自适应）。

### 属性透传规则
- 通过 `UiAttributes::slot()` 输出 `data-slot="marker"`、`data-variant`、可选 `data-status` 与可选 `href`，其余宿主属性（`class`、`wire:navigate`、`target`、`rel`、`aria-*` 等）全部透传。

---

## 4. 数据流、状态机与核心交互

- **纯服务端渲染**：无 Alpine 模块、无客户端状态、无对外事件、不读取 **Field Context**。
- **Livewire 4 协同**：`href` + `wire:navigate` 直接透传至 `<a>`；静态标记经 `@blaze(fold: true)` 编译期折叠。
- **链接态微交互**：仅 `a[data-slot='marker']` 绑定过渡动画与 `:hover` 背景反馈（非描边态悬停切换为 `--status-soft-hover, var(--background-color-muted-hover)`；描边态悬停切换为 `--status-soft, var(--background-color-muted)`）。

---

## 5. 无障碍与边界条件

### 键盘交互
- `<mark>` 模式：静态语义高亮，不参与 Tab 聚焦。
- `<a>` 模式：原生链接支持 `Tab` 聚焦与 `Enter` 激活，`:focus-visible` 显示 `--ring-color-focus`。

### ARIA 与语义
- 无 `href` 时输出原生 `<mark>`，向辅助技术传达“与当前上下文相关的高亮片段”语义。
- 有 `href` 时切换为 `<a>`（避免 `<mark>` 与 `<a>` 冗余嵌套），由链接语义承载可交互导航。

### 禁用态与关键边界场景
- 组件不声明 `disabled` Prop，链接态无禁用降级逻辑。
- `display: inline-flex` 使标记内可自然放置 `<x-ui::icon>` + 文本，但若单条标记内容超过一行，因 `inline-flex` 特性不会像纯 `inline` 那样跨行折断。

---

## 6. 样式与主题契约

- 全部规则位于 [marker.css](../../assets/css/components/marker.css) 的 `@layer components` 中。
- 关键 `data-slot` 与状态钩子：`data-slot="marker"`、`data-variant="default|secondary|outline"`、`data-status`。
- 关键 **Theme Token**：
  - 形状与动效：`--radius-sm`、`--transition-duration-fast`、`--ease-ui`、`--ring-color-focus`
  - 中性色板：`--background-color-muted`、`--background-color-muted-hover`、`--background-color-surface-sunken`、`--text-color-default`、`--text-color-secondary`、`--border-color-strong`
  - 语义状态映射：`--status-soft`、`--status-soft-hover`、`--status-text`、`--status-border`
- **状态色隔离**：[base.css](../../assets/css/base.css) 对 `[data-slot='marker']:not([data-status])` 显式重置全部 `--status-*` 与 `--ring-color-focus`，确保嵌套于带 `status` 的容器（如 `<x-ui::alert>`）内的中性标记不被祖先染色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **行内相对缩放**：不暴露 `size` Prop，通过 `0.92em` + `vertical-align: baseline` 自动适配任意字号正文。
- [ ] **语义标签切换**：纯高亮输出 `<mark>`，传入 `href` 切换为 `<a>` 并仅在链接态响应悬停与聚焦环。
- [ ] **状态色隔离**：嵌套在带 `status` 的容器内时，中性标记不受祖先状态色污染。

### 需要重点确认的潜在疑问 / 边界行为
1. **`variant="secondary"` 与 `status` 同时传入时与 `variant="default"` 视觉完全相同**：
   - **当前实现**：在 [marker.css](../../assets/css/components/marker.css#L21-L29) 中，`[data-slot='marker'][data-status]` 位于 `[data-slot='marker'][data-variant='secondary']` 之后且权重同为 `(0,2,0)`，直接覆盖为 `background-color: var(--status-soft); color: var(--status-text);`。也就是说，一旦设置了 `status`，`default` 与 `secondary` 没有任何视觉区别（仅 `outline` 有独立规则）。
   - **待确认**：带 `status` 时 `default` 是否应使用实心色（或更深柔底），还是 `secondary` 仅用于中性色降权、带 `status` 时两者故意合并？
2. **`variant="outline"` 与非描边形态存在 `2px` 垂直高度差**：
   - **当前实现**：`[data-slot='marker']` 基础规则未设置 `border: 1px solid transparent`，仅 `[data-variant='outline']` 增加了 `border: 1px solid var(--border-color-strong)`，导致同行混排 `default` 与 `outline` 标记时高度相差 `2px`。
   - **待确认**：是否应在基础规则补齐 `border: 1px solid transparent;` 以统一高度基线？
