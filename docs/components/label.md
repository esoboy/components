# Label（标签）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::label>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子表单标签组件（不自动读取 **Field Context**） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + 原生 `<label>` 行为） |
| 关键源码 | [label.blade.php](../../resources/views/components/label.blade.php) · [label.css](../../assets/css/components/label.css) · [field/label.blade.php](../../resources/views/components/field/label.blade.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 封装原生 HTML `<label>` 元素，提供统一的排版字号、字重、图标对齐（`inline-flex`）、视觉必填星号（`*`）与禁用态透明度样式。
- 作为独立表单标签原子，也作为 `<x-ui::field.label>` 的底层渲染基础。

### 明确不负责（与宿主应用的边界）
- 不读取 **Field Context**：不自动继承 `id`（`for`）、`required` 或 `disabled`。在 `<x-ui::field>` 中需要自动绑定上下文时，应使用 `<x-ui::field.label>`。
- 不向关联的表单控件传递 `required` 校验约束：`<x-ui::label required>` 仅渲染视觉星号（`aria-hidden="true"`），实际必填语义必须在对应表单控件或 `<x-ui::field required>` 上声明。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::label>` | 无上下文的原生 `<label>` 原子组件，需宿主手动传入 `for`、`required`、`disabled` |
| `<x-ui::field.label>` | 消费 **Field Context** 的组合子组件，自动从 `<x-ui::field>` 注入 `for`、`required`、`disabled`（并覆写 `data-slot="field-label"`） |
| `<x-ui::text>` | 通用文本段落或行内说明文字，不具备点击聚焦关联控件的 `<label>` 语义 |

---

## 2. 组合结构与插槽

- **单节点根元素**：渲染 `<label>`，接收默认插槽 `{{ $slot }}`。
- **条件子节点**：仅当 `required` 为真时，紧随 `{{ $slot }}` 输出 `<span data-slot="label-required" aria-hidden="true">*</span>`；非必填场景零冗余 DOM。
- **公开 Slot**：
  - `data-slot="label"`（根节点；被 `<x-ui::field.label>` 包装时可由属性合并覆写为 `field-label`）
  - `data-slot="label-required"`（必填星号指示器）

### 典型用法示例
```blade
{{-- 独立配合自定义控件 id 使用 --}}
<x-ui::label for="api-token" required>API 密钥</x-ui::label>
<x-ui::input id="api-token" wire:model="token" required />

{{-- 包裹复选框实现点击整行切换 --}}
<x-ui::label>
    <x-ui::checkbox wire:model="agree" />
    <span>我已阅读并同意服务条款</span>
</x-ui::label>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `required` | `bool` | `false` | 直接按 PHP 布尔真值判断 | 为真时在标签末尾渲染危险色 `*` 标记（`aria-hidden="true"`） |
| `disabled` | `bool` | `false` | 布尔强转 `(bool) $disabled` | 为真时输出 `data-disabled`，应用 0.5 透明度与 `pointer-events: none` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（必填星号固定使用 `--color-danger`）。
- **`size`（尺寸刻度）**：**不支持**（固定使用 `--text-sm` 字号与行高）。

### 属性透传规则
- 通过 `UiAttributes::slot('label', disabled: (bool) $disabled)` 生成 `data-slot="label"` 与可选 `data-disabled`，其余宿主属性（`for`、`id`、`class`、`data-slot` 覆写、`aria-*` 等）全部透传至 `<label>`。

---

## 4. 数据流、状态机与核心交互

- **纯服务端渲染**：无 Alpine 模块、无客户端状态、无对外事件。
- **原生点击聚焦**：通过 `for="target-id"` 或直接包裹可交互表单控件，复用浏览器原生 `<label>` 点击聚焦/切换行为。
- **编译期折叠**：声明 `@blaze(fold: true)`，静态标签可完全折叠。

---

## 5. 无障碍与边界条件

### 键盘与辅助技术
- `<label>` 本身不进入 Tab 序列；点击标签会将焦点移至关联控件（`for` 目标或内部首个可标记控件）。
- 必填星号 `<span data-slot="label-required" aria-hidden="true">*</span>` 显式屏蔽屏幕阅读器朗读，避免读出无意义的“星号”，由关联控件上的 `required` / `aria-required="true"` 负责无障碍播报。

### 禁用态与关键边界场景
- 设置 `disabled` 时仅在 `<label>` 上输出 `data-disabled`（`opacity: 0.5; pointer-events: none;`），阻断点击标签触发关联控件；但不会自动禁用目标控件本身，目标控件需同步设置 `disabled`。
- 默认启用 `user-select: none;`，防止双击标签选中文本（特别是包裹 Checkbox/Switch 时）。

---

## 6. 样式与主题契约

- 全部规则位于 [label.css](../../assets/css/components/label.css) 的 `@layer components` 中。
- 关键 `data-slot` 与状态钩子：`data-slot="label"`、`data-slot="label-required"`、`data-disabled`。
- 关键 **Theme Token**：
  - 排版：`--text-sm`、`--text-sm--line-height`
  - 颜色：`--text-color-default`、`--color-danger`（必填星号）
- 暗黑模式通过上述 **Theme Token** 自动切换。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **职责清晰分层**：`<x-ui::label>` 保持无状态纯原子，上下文自动继承交给 `<x-ui::field.label>`。
- [ ] **无障碍必填星号**：视觉星号标记 `aria-hidden="true"`，不干扰屏幕阅读器朗读。
- [ ] **行内弹性布局**：内置 `inline-flex; align-items: center; gap: 0.375rem;`，天然适配图标或包裹复选框/开关。

### 需要重点确认的潜在疑问 / 边界行为
1. **被 `<x-ui::field.label>` 覆写 `data-slot="field-label"` 后的样式依赖**：
   - **当前实现**：[field/label.blade.php](../../resources/views/components/field/label.blade.php#L11) 渲染 `<x-ui::label ... {{ $attributes->merge(['data-slot' => 'field-label']) }}>`，合并后根节点 `data-slot` 变为 `field-label` 而非 `label`，因此不再命中 `label.css` 中的 `[data-slot='label']`（改由 `field.css` 单独定义 `[data-slot='field-label']` 样式，而内部星号仍命中 `label.css` 的 `[data-slot='label-required']`）。
   - **待确认**：这种拆分为两套 slot 样式的方式是否符合预期，还是应在 CSS 中合并共享选择器以避免后续样式漂移？
2. **`required` / `disabled` 未经 `UiAttributes::resolveBool()` 解析**：
   - **当前实现**：`label.blade.php` 直接使用 `(bool) $disabled` 与 `@if ($required)`，若宿主误传字符串字面量 `required="false"` 会被 PHP 视为真值。
   - **待确认**：是否统一改用 `UiAttributes::resolveBool()` 以与表单控件保持一致？
