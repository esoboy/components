# Text（文本）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::text>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子排版组件（纯展示或行内链接，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染） |
| 关键源码 | [text.blade.php](../../resources/views/components/text.blade.php) · [text.css](../../assets/css/components/text.css) · [base.css](../../assets/css/base.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供统一的正文、副文本（`muted`）、语义着色文本（`status`）与行内文本链接（`href`）渲染能力，支持按语义选择 HTML 标签（`p` / `span` / `div` / `small` / `strong` / `em` / `a`）。
- 消费 `ComponentSize::TYPOGRAPHY` 全部 8 档字号刻度与 `--status-text` 语义色板，同时具备状态色隔离保护。

### 明确不负责（与宿主应用的边界）
- 不承担文档大纲标题（`<h1>`–`<h6>`）：标题语义归属 `<x-ui::heading>`。
- 不承担表单控件标签关联（`<label>`）：归属 `<x-ui::label>` / `<x-ui::field.label>`。
- 不承担富文本/Markdown 安全清洗与复杂排版容器（如列表、引用、表格 prose 样式）：归属 `<x-ui::rich-text>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::text>` | 通用文本与行内下划线链接，支持 `as` 标签切换、`muted` 与 `status` 语义着色 |
| `<x-ui::heading>` | 标题元素 `<h1>`–`<h6>`，聚焦大纲层级与标题字重/字距 |
| `<x-ui::button variant="link" href="...">` | 控件高度的链接按钮，常用于操作区与按钮对齐 |
| `<x-ui::rich-text>` | 渲染已清洗的富文本 HTML 片段与 prose 排版体系 |

---

## 2. 组合结构与插槽

- **单节点根元素**：无子组件；仅提供默认插槽 `{{ $slot }}`。
- **服务端标签决策**：
  - 传入 `href`（`href !== null`）：强制渲染 `<a>`（忽略 `as`）。
  - 未传 `href`：若 `as` 在白名单 `['p', 'span', 'div', 'small', 'strong', 'em']` 中则渲染对应标签，否则静默回退为 `<p>`。
- **公开 Slot**：`data-slot="text"`（根节点）。

### 典型用法示例
```blade
<x-ui::text>默认正文段落。</x-ui::text>
<x-ui::text size="sm" muted>辅助说明文案</x-ui::text>
<x-ui::text as="span" status="danger" size="sm">余额不足</x-ui::text>
<x-ui::text href="/docs" wire:navigate>查看完整文档</x-ui::text>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `as` | `string` | `'p'` | 仅允许 `p` \| `span` \| `div` \| `small` \| `strong` \| `em`；非法值静默回退为 `'p'`；传入 `href` 时被 `'a'` 覆盖 | 语义 HTML 标签 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验，允许 `ComponentSize::TYPOGRAPHY`；非法值抛 `InvalidArgumentException` | 文本字号刻度 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 语义文字颜色（映射至 `--status-text`） |
| `muted` | `bool` | `false` | 布尔强转（真值时输出 `data-muted`） | 降权次要文本色（`--text-color-muted`） |
| `href` | `?string` | `null` | 非 `null` 即切换为 `<a>` 并输出 `href` | 行内文本链接地址，可配合 `wire:navigate` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**（次要降权通过布尔 `muted` 表达）。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，回退 `--text-color-default`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::TYPOGRAPHY` — `xs` | `sm` | `md` | `lg` | `xl` | `2xl` | `3xl` | `4xl`（默认 `md`）。

#### `size` 刻度对应字号
| `size` | 字号 |
| --- | --- |
| `xs` | `var(--text-xs)` |
| `sm` | `var(--text-xs)` |
| `md` | `var(--text-sm)` |
| `lg` | `var(--text-base)` |
| `xl` | `1.125rem` |
| `2xl` | `1.25rem` |
| `3xl` | `1.5rem` |
| `4xl` | `1.875rem` |

### 属性透传规则
- 通过 `UiAttributes::slot()` 输出 `data-slot="text"`、`data-size`、可选 `data-status`、可选 `data-muted` 与可选 `href`，其余宿主属性（`class`、`id`、`wire:navigate`、`target`、`rel`、`aria-*` 等）全部透传。

---

## 4. 数据流、状态机与核心交互

- **纯服务端渲染**：无 Alpine 模块、无客户端状态、无对外事件、不读取 **Field Context**。
- **Livewire 4 协同**：`href` + `wire:navigate` 直接透传至 `<a>`；静态文本经 `@blaze(fold: true)` 编译期折叠。
- **链接微交互**：`a[data-slot='text']` 默认展示 35% 透明度的 `currentColor` 下划线（`text-underline-offset: 4px`），悬停时平滑过渡至 100% `currentColor`。

---

## 5. 无障碍与边界条件

### 键盘交互
- 非链接模式：静态文本，不参与 Tab 聚焦。
- 链接模式（`href !== null`）：原生 `<a>` 支持 `Tab` 聚焦与 `Enter` 导航，`:focus-visible` 显示 `--ring-color-focus`（配合 `--radius-sm` 圆角）。

### 禁用态与关键边界场景
- 组件不声明 `disabled` Prop，链接模式无禁用态降级。
- **`muted` 与 `status` 同时传入的优先级**：在 [text.css](../../assets/css/components/text.css) 中，`[data-slot='text'][data-muted]` 的选择器权重高于 `[data-slot='text']`，因此同时传入 `status="danger"` 与 `muted` 时，文字颜色会被 `--text-color-muted` 覆盖（`status` 视觉效果被屏蔽）。

---

## 6. 样式与主题契约

- 全部规则位于 [text.css](../../assets/css/components/text.css) 的 `@layer components` 中。
- 关键 `data-slot` 与状态钩子：`data-slot="text"`、`data-size`、`data-status`、`data-muted`。
- 关键 **Theme Token**：
  - 颜色：`--status-text`、`--text-color-default`、`--text-color-muted`
  - 字号：`--text-xs`、`--text-xs`、`--text-sm`、`--text-base`
  - 链接与动效：`--radius-sm`、`--transition-duration-fast`、`--ease-ui`、`--ring-color-focus`
- **状态色隔离**：[base.css](../../assets/css/base.css) 对 `[data-slot='text']:not([data-status])` 重置 `--status-*` 与 `--ring-color-focus`，确保嵌套在带 `status` 的容器中时，未指定 `status` 的普通文本仍保持 `--text-color-default`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **安全标签白名单**：`as` 严格限制在 6 个安全文本标签内，传入 `href` 自动切换为 `<a>`。
- [ ] **正交字号与状态色**：支持 8 档排版字号与 5 种语义状态色，并受 `base.css` 状态色隔离保护。
- [ ] **零默认外边距**：`margin: 0`，交由父级布局控制间距。

### 需要重点确认的潜在疑问 / 边界行为
1. **`muted` 与 `status` 共存时 `muted` 完全覆盖 `status`**：
   - **当前实现**：同时设置 `status="danger" muted` 时，`[data-slot='text'][data-muted]` 将颜色强制设为 `--text-color-muted`，丢失危险语义色；同时若该节点是 `<a>`，`data-status` 仍会改变 `--ring-color-focus` 为危险色，造成视觉与聚焦色不一致。
   - **待确认**：是否预期 `muted` 与 `status` 互斥（文档明确禁止混用），还是希望 `muted` 在存在 `data-status` 时仅降低透明度？
2. **`as` 非法值静默回退为 `'p'`**：
   - **当前实现**：传入 `as="script"` 或拼写错误 `as="spans"` 会静默渲染为 `<p>`。
   - **待确认**：安全兜底回退 `<p>` 是否符合预期，还是希望对非法 `as` 抛 `InvalidArgumentException`？
3. **`muted` 属性未使用 `UiAttributes::resolveBool()`**：
   - **当前实现**：`text.blade.php` 直接判断 `$muted ? true : null`，若宿主误写字符串字面量 `muted="false"`（而非 `:muted="false"`），PHP 中非空字符串 `"false"` 会被判为真。
   - **待确认**：是否统一改为 `UiAttributes::resolveBool($muted)`？
