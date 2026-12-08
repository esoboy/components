# InputGroup（输入框组合容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::input-group>`（子组件：`.addon` · `.text` · `.button` · `.input` · `.textarea`） |
| 分类 | 表单字段与基础输入 |
| 组件形态 | **Composable Component**（表单控件视觉拼接容器，内部承载 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件 / `.addon` / `.text`：`@blaze(fold: true)`；`.button` / `.input` / `.textarea`：`@blaze` |
| Alpine 模块 | 无（纯服务端渲染 + 现代 CSS `:has()` 状态联动） |
| 关键源码 | [input-group/index.blade.php](../../resources/views/components/input-group/index.blade.php) · [addon.blade.php](../../resources/views/components/input-group/addon.blade.php) · [text.blade.php](../../resources/views/components/input-group/text.blade.php) · [button.blade.php](../../resources/views/components/input-group/button.blade.php) · [input.blade.php](../../resources/views/components/input-group/input.blade.php) · [textarea.blade.php](../../resources/views/components/input-group/textarea.blade.php) · [input-group.css](../../assets/css/components/input-group.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 将单个输入控件（`<x-ui::input-group.input>` 或 `<x-ui::input-group.textarea>`）与前后缀图标、单位文案、快捷键提示（`<x-ui::kbd>`）或内嵌操作按钮（`<x-ui::input-group.button>`）无缝拼接在统一的边框、圆角、聚焦环与校验错误环之内。
- 支持行内附加位（`inline-start` / `inline-end`）与块级工具栏附加位（`block-start` / `block-end`，常用于带顶部/底部工具栏的聊天或评论多行输入框）。
- 依赖 **Modern Browser Baseline** 的 CSS `:has()`，自动感知内层输入控件的 `:focus-visible`、`:disabled`、`[data-disabled]`、`[data-invalid]` 与 `[aria-invalid='true']`，零 JS 同步外框视觉态。

### 明确不负责（与宿主应用的边界）
- 不提供 `prefix="..."` / `suffix="..."` / `icon="..."` 等快捷属性：所有附加元素均通过子组件组合声明（遵循 ADR-0006）。
- 本身不创建 **Field Context**，也不读取 Laravel `$errors`：字段上下文与校验错误由外层 `<x-ui::field>` 和内层 `<x-ui::input-group.input>` / `.textarea` 共同完成。
- 不支持在单个 `<x-ui::input-group>` 中封装下拉面板或复杂多选标签（芯片输入改用 `<x-ui::tags-input>` 或 `<x-ui::combobox>`）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::input-group>` | 统一外框内将输入框/文本域与前后缀图标、文本、按钮组合 |
| `<x-ui::input>` / `<x-ui::textarea>` | 独立单行/多行输入控件，不含附加元素 |
| `<x-ui::button-group>` | 多个按钮（及分隔符）的拼接容器，不包含文本输入主控件 |
| `<x-ui::password-input>` | 专用于密码显隐切换的封装控件 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | `@blaze` | 职责 |
| --- | --- | --- | --- | --- |
| `<x-ui::input-group>` | `<div role="group">` | `input-group` | `@blaze(fold: true)` | 统一外框容器，通过 CSS `:has()` 同步聚焦、禁用、错误、多行与块级布局态 |
| `<x-ui::input-group.input>` | `<x-ui::input>` | `input-group-control` | `@blaze` | 覆盖 `data-slot` 为 `input-group-control` 以剥离独立边框与高度，完整保留 `<x-ui::input>` 的 Livewire 与 Field Context 能力 |
| `<x-ui::input-group.textarea>` | `<x-ui::textarea>` | `input-group-control` | `@blaze` | 覆盖 `data-slot` 为 `input-group-control`，`height: auto; min-height: 4rem; resize: none;` |
| `<x-ui::input-group.addon>` | `<div>` | `input-group-addon` | `@blaze(fold: true)` | 语义定位附加区，通过 `align` 控制 `order` 与边距（`inline-start` / `inline-end` / `block-start` / `block-end`） |
| `<x-ui::input-group.text>` | `<span>` | `input-group-text` | `@blaze(fold: true)` | 轻量化纯文本/单位/图标前缀或后缀（可直接作根元素子节点，或放入 `.addon` 内） |
| `<x-ui::input-group.button>` | `<x-ui::button>` | `button`（继承） | `@blaze` | 预设 `variant="ghost"`、`size="xs"` 的内嵌动作按钮，支持所有 `<x-ui::button>` 属性 |

### 典型组合结构
```blade
{{-- 1. 行内前缀图标 + 后缀操作按钮 --}}
<x-ui::field name="domain">
    <x-ui::field.label>域名</x-ui::field.label>
    <x-ui::input-group size="md">
        <x-ui::input-group.addon align="inline-start">
            <x-ui::icon name="globe" size="sm" />
            <x-ui::input-group.text>https://</x-ui::input-group.text>
        </x-ui::input-group.addon>
        <x-ui::input-group.input wire:model="domain" placeholder="example.com" />
        <x-ui::input-group.addon align="inline-end">
            <x-ui::input-group.button wire:click="checkDomain">检测</x-ui::input-group.button>
        </x-ui::input-group.addon>
    </x-ui::input-group>
    <x-ui::field.error />
</x-ui::field>

{{-- 2. 多行文本域 + 底部块级工具栏 --}}
<x-ui::input-group>
    <x-ui::input-group.textarea wire:model="message" placeholder="输入消息..." />
    <x-ui::input-group.addon align="block-end">
        <x-ui::input-group.text>按 Enter 发送</x-ui::input-group.text>
        <x-ui::input-group.button variant="default" class="ms-auto">发送</x-ui::input-group.button>
    </x-ui::input-group.addon>
</x-ui::input-group>
```

---

## 3. Props 与正交契约

### `<x-ui::input-group>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验（`ComponentSize::CONTROL`）；非法值抛 `InvalidArgumentException` | 控制整体高度、字号、圆角、内边距（`--input-group-px`）及内嵌 `xs` 按钮微调高度 |

### 子组件 Props 清单
- **`<x-ui::input-group.addon>`**：
  - `align`（`string`，默认 `'inline-start'`）：支持 `'inline-start'` \| `'inline-end'` \| `'block-start'` \| `'block-end'`，非法值静默回退 `'inline-start'`。
- **`<x-ui::input-group.button>`**：
  - `variant`（`string`，默认 `'ghost'`）：透传至 `<x-ui::button>`。
  - `size`（`string`，默认 `'xs'`）：透传至 `<x-ui::button>`。
- **`<x-ui::input-group.input>` / `.textarea` / `.text`**：无额外自增 props，分别透传至 `<x-ui::input>`、`<x-ui::textarea>` 与 `<span>`。

### 正交属性契约
- **`variant`（形态变体）**：根组件**不支持**（仅子组件 `.button` 透传 `<x-ui::button>` 的 `variant`）。
- **`status`（语义状态）**：根组件**不支持**（校验错误态由内层控件 `data-invalid` / `aria-invalid="true"` 自动冒泡到外框；`.button` 可独立透传 `status`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（默认 `md`）。

### 属性透传规则
- `<x-ui::input-group.input>` 与 `<x-ui::input-group.textarea>` 通过 `$attributes->merge(['data-slot' => 'input-group-control'])` 覆写底层组件的 `data-slot`，其余全部属性（包括 `wire:model*`、`invalid`、`disabled`、`required`、`error-key` 等）原样交由底层 `<x-ui::input>` / `<x-ui::textarea>` 处理。

---

## 4. 数据流、状态机与核心交互

### 零 JS 状态同步（基于 CSS `:has()`）
- **布局模式自动切换**：
  - 当包含 `> textarea` 或任意 `align="block-start|block-end"` 的 `.addon` 时，容器高度自动切换为 `height: auto`。
  - 当包含 `block-start` / `block-end` 的 `.addon` 时，主轴自动切换为 `flex-direction: column; align-items: stretch;`。
- **视觉顺序对齐**：`inline-start` 与 `block-start` 通过 `order: -1` 置前，`inline-end` 与 `block-end` 通过 `order: 1` 置后，无论模板中书写顺序如何均可保持正确视觉排列（但仍建议按逻辑阅读顺序书写以保证键盘 Tab 顺序自然）。
- **状态向上冒泡**：
  - 聚焦态：`:has([data-slot='input-group-control']:focus-visible)` 点亮整个外框的 `--color-focus` 与 `--ring-color-focus`。
  - 校验失败态：`:has([data-slot='input-group-control'][aria-invalid='true'])` 或 `[data-invalid]` 将整个外框切换为 `--color-danger` 与 `--ring-color-invalid`。
  - 禁用态：根元素 `[data-disabled]` 或内层控件 `:disabled` / `[data-disabled]` 将整个外框切换为 `--background-color-muted-subtle`、`opacity: 0.7`、`cursor: not-allowed`。

### Livewire 4 与 Field Context 集成
- `wire:model*` 与 **Field Context** 均直接作用在内层 `<x-ui::input-group.input>` / `.textarea` 上；外层 `<x-ui::field>` 的 `id`、`aria-describedby`、`disabled`、`required` 与 `$errors` 校验态无缝穿透 `<x-ui::input-group>` 抵达内层输入控件。

### 对外事件清单
- 无组件自有事件；内层输入控件与按钮各自触发原生 DOM / Livewire 事件。

---

## 5. 无障碍与边界条件

### 键盘与焦点
- 根容器声明 `role="group"`。
- 键盘 Tab 顺序严格遵循 DOM 书写顺序；内层输入控件聚焦时外框展示统一聚焦环，内嵌 `.button` 聚焦时展示按钮自身的 `:focus-visible` 聚焦环。
- 附加区内的非 `<x-ui::icon>` 原生 `svg` 自动应用 `pointer-events: none; flex-shrink: 0;`。

### 关键边界场景
- **小尺寸下内嵌按钮防溢出**：在非 `block-start`/`block-end` 模式下，`data-size="xs"` 会自动将内嵌 `xs` / `icon-xs` 按钮高度压至 `1.125rem`，`data-size="sm"` 压至 `1.375rem`，确保按钮不撑破外框高度。
- **多行文本域缩放锁死**：`textarea[data-slot='input-group-control']` 强制 `resize: none;`，防止用户手动拖拽内部 `<textarea>` 破坏外框与底部工具栏的对齐。
- **直接放置 `.text` / `.button`（不套 `.addon`）**：CSS 同时兼容直接作为 `input-group` 子节点的 `.text` 与 `.button`，并自动调整与相邻 `input-group-control` 之间的内边距。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`（[input-group.css](../../assets/css/components/input-group.css)），内部通过三个局部自定义属性驱动尺寸联动：
  - `--input-group-px`（水平内边距：`xs: 0.5rem`, `sm: 0.5625rem`, `md: 0.625rem`, `lg: 0.75rem`）
  - `--input-group-gap`（附加项与输入框间距：`xs: 0.25rem`, `sm/md: 0.375rem`, `lg: 0.5rem`）
  - `--input-group-inset`（贴边按钮内缩量：`xs/sm: 0.125rem`, `md: 0.1875rem`, `lg: 0.25rem`）
- 消费与 `input.css` 一致的 **Theme Token**：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg{,-sm}`、`--text-sm{,-xs,-sm}`、`--background-color-field`、`--border-color-strong`、`--border-color-emphasis`、`--text-color-default`、`--text-color-muted`、`--background-color-muted-subtle`、`--text-color-disabled`、`--color-focus`、`--ring-color-focus`、`--color-danger`、`--ring-color-invalid`、`--spacing (size-4)`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **纯 CSS `:has()` 联动**：零 JS 实现聚焦、禁用、校验失败与多行/块级工具栏布局切换。
- [ ] **透明透传 Field Context**：`<x-ui::input-group.input>` / `.textarea` 完整复用 `<x-ui::input>` / `<x-ui::textarea>`，仅覆写 `data-slot="input-group-control"`。
- [ ] **尺寸联动**：`xs` / `sm` 下自动收紧内嵌 `xs` / `icon-xs` 按钮尺寸与边距。

### 需要您重点确认的潜在疑问 / 边界行为
1. **禁用态下内嵌 `<x-ui::input-group.button>` 仍可点击与聚焦**：
   - **当前实现**：当 `<x-ui::field disabled>` 或 `<x-ui::input-group.input disabled />` 禁用输入控件时，`input-group.css` 通过 `:has([data-slot='input-group-control']:disabled)` 将外框置灰并设置 `cursor: not-allowed`，但**未设置 `pointer-events: none`**，且 `<x-ui::input-group.button>` 不读取 **Field Context**，因此内嵌按钮仍可被点击或键盘触发（除非宿主手动给按钮也加 `disabled`）。
   - **待确认**：这是有意为之（例如禁用输入框但仍允许点击“复制”按钮），还是希望外框禁用时一并阻断交互？
2. **使用 `order: -1` / `order: 1` 可能导致视觉顺序与 Tab 顺序不一致**：
   - **当前实现**：`[data-align='inline-start']` 使用 `order: -1`、`[data-align='inline-end']` 使用 `order: 1`。如果宿主在模板中把 `inline-start` 写在 `<x-ui::input-group.input>` 之后，视觉上它会在左侧，但键盘 Tab 会先聚焦输入框再聚焦左侧按钮。
   - **待确认**：是否在文档中明确约束“DOM 书写顺序应与视觉顺序一致”，保留 `order` 作为布局兜底即可？
3. **`<x-ui::input-group.textarea autogrow />` 与 `input-group.css` 的协作**：
   - **当前实现**：`textarea.blade.php` 在 `autogrow="true"` 时会输出 `data-autogrow`，但 `textarea.css` 的 `[data-slot='textarea'][data-autogrow] { field-sizing: content; }` 依赖 `data-slot='textarea'`；而在 `input-group.textarea` 中 `data-slot` 被覆写为 `input-group-control`，导致 **`autogrow` 在 `<x-ui::input-group.textarea>` 中静默失效**！
   - **待确认**：是否应在 `input-group.css` 中补充 `textarea[data-slot='input-group-control'][data-autogrow] { field-sizing: content; }` 以支持聊天框等自动增高场景？
