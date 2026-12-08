# Checkbox（复选框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::checkbox>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件原子组件 + **Livewire Form Control** |
| `@blaze` 策略 | `@blaze`（因需运行时读取 **Field Context** 与 Laravel `$errors`，不可静态折叠） |
| Alpine 模块 | 无（纯服务端渲染 + 原生 `<input type="checkbox">` + CSS `appearance: none` + `mask-image`） |
| 关键源码 | [checkbox.blade.php](../../resources/views/components/checkbox.blade.php) · [checkbox.css](../../assets/css/components/checkbox.css) · [base.css](../../assets/css/base.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 封装原生 `<input type="checkbox">`，通过 `appearance: none` 与内联 SVG `mask-image` 伪元素实现统一的勾选态（`:checked`）与半选态（`:indeterminate`）视觉呈现，并支持正交的 **Status** 与 **Size Scale** 契约。
- 作为标准 **Livewire Form Control**，原生支持 Livewire 4 的布尔绑定（`wire:model="agree"`）与多选数组绑定（`wire:model="roles" value="admin"`），自动接入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不内置文本标签或描述属性（无 `label="..."` / `description="..."`）：标签、说明与卡片式排版由 **Host Application** 通过 `<x-ui::field orientation="horizontal">` + `<x-ui::field.label>` 或 `<x-ui::label>` 组合声明（遵循 ADR-0006）。
- 不内置全选/联动分组逻辑：多选全选与半选（`el.indeterminate = true`）联动状态由宿主 Livewire / Alpine 逻辑控制（如 `<x-ui::data-table>` 批量勾选）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::checkbox>` | 二态（选中/未选中）或三态（含半选）表单复选框，适合同意条款与多项勾选 |
| `<x-ui::switch>` | 即时生效的开关切换控件（`role="switch"`），偏设置项启停语义 |
| `<x-ui::radio-group>` | 互斥单选组 |
| `<x-ui::toggle>` | 按钮形态的按下/弹起切换控件（`aria-pressed`） |

---

## 2. 组合结构与插槽

- **单节点根元素**：直接渲染单个自闭合 `<input type="checkbox" ... />`，无外层 wrapper `<div>`，不支持插槽。
- **内部伪元素**：`::before` 使用 CSS `mask-image` 渲染勾选图标（`:checked`）或短横线图标（`:indeterminate`），通过 `transform: scale(0) -> scale(1)` 实现平滑缩放动效，颜色继承 `currentColor`（即 `--status-on` 或 `--color-on-primary`）。
- **公开 Slot**：
  - `data-slot="checkbox"`（根节点）。

### 典型用法
```blade
{{-- 单个布尔勾选 --}}
<x-ui::field name="accept_terms" orientation="horizontal" required>
    <x-ui::checkbox wire:model="acceptTerms" />
    <x-ui::field.content>
        <x-ui::field.label>我已阅读并同意服务条款</x-ui::field.label>
        <x-ui::field.error />
    </x-ui::field.content>
</x-ui::field>

{{-- 多选数组 + 语义色板 --}}
<x-ui::label class="inline-flex items-center gap-2">
    <x-ui::checkbox wire:model="tags" value="urgent" status="danger" size="sm" />
    <span>紧急</span>
</x-ui::label>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验（`ComponentSize::CONTROL`）；非法值抛 `InvalidArgumentException` | 控制复选框宽高（`xs: 0.875rem`、`sm: 0.9375rem`、`md: 1rem`、`lg: 1.25rem`）与内部勾选图标尺寸 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验（`ComponentStatus::ALL`）；非法值抛 `InvalidArgumentException` | 控制选中/半选填充色、悬停色、前景色与聚焦环语义色板 |
| `checked` | `bool` | `false` | 强转 `(bool) $checked`；为 `true` 时输出原生 `checked` 属性 | 初始选中态 |

### 隐式支持的内部控制属性（由 `UiAttributes::control()` 消费并剔除）
- `invalid`、`error-key`、`error-bag`、`disabled`、`required`、`aria-describedby`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` \| `info` \| `success` \| `warning` \| `danger`（默认 `null`，不输出 `data-status`，回退 `--color-primary` 主题色）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（默认 `md`）。

### 属性透传规则
- 剔除 `UiAttributes::INTERNAL_CONTROL_ATTRS` 后透传全部原生属性（`wire:model*`、`value`、`class`、`id`、`name`、`x-bind:checked`、`x-effect`、`aria-*`、`data-*` 等）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **原生双向绑定**：`wire:model*` 直接透传至原生 `<input type="checkbox">`，无缝支持 Livewire 4 的布尔绑定与多选数组绑定（搭配 `value="..."`）。
- **Field Context 自动继承**：自动继承 `id`、`aria-describedby`、`disabled`、`required`、无 `wire:model*` 时的 `name`，以及基于 `$errors` 的 `data-invalid` / `aria-invalid="true"`。
- **半选态（Indeterminate）**：由于 HTML 没有 `indeterminate` 属性（仅存在 DOM Property），宿主可通过 Alpine 指令（如 `x-effect="$el.indeterminate = isPartial"`）设置 DOM 状态，CSS 自动通过 `:indeterminate` 切换为短横线图标。

### 对外事件清单
- 完全遵循原生 `<input type="checkbox">` DOM 事件（`change`、`input`、`click`、`focus`、`blur` 等），无自定义 `ui-*` 事件。

---

## 5. 无障碍与边界条件

### 键盘交互与焦点
- 遵循原生复选框键盘语义：`Space` 切换勾选态，`Tab` / `Shift+Tab` 移动焦点。
- `:focus-visible` 显示 `--status-color`（或 `--color-focus`）边框与 `--ring-color-focus`。

### 校验态与禁用态细节
- **校验失败态**：未勾选且非法时显示 `--color-danger` 边框与 `--ring-color-invalid`；**一旦用户勾选（`[data-invalid]:checked`），边框自动恢复为选中色 `--status-color` / `--color-primary`**（光环仍保留至重新校验通过）。
- **禁用态**：`:disabled` 或 `[data-disabled]` 应用 `opacity: 0.5; cursor: not-allowed; pointer-events: none;`。
- **无标签使用提醒**：脱离 `<x-ui::field.label>` 或 `<x-ui::label>` 单独使用（例如表格行首勾选框）时，**Host Application** 必须显式提供 `aria-label`。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`（[checkbox.css](../../assets/css/components/checkbox.css)），核心 **Theme Token**：
  - 边框与圆角：`--radius-sm`、`--border-color-strong`、`--border-color-emphasis`、`--background-color-field`
  - 语义色板消费：`--status-color`（回退 `--color-primary`）、`--status-hover`（回退 `--color-primary-hover`）、`--status-on`（回退 `--color-on-primary`）
  - 聚焦与校验：`--color-focus`、`--ring-color-focus`、`--color-danger`、`--ring-color-invalid`
  - 动效：`--transition-duration-fast`、`--ease-ui`
- **状态色隔离**：`base.css` 已将 `[data-slot='checkbox']:not([data-status])` 纳入全局状态色重置清单，确保嵌套在 `<x-ui::alert status="danger">` 等容器内的中性复选框不会被祖先色板染色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单节点零冗余 DOM**：直接渲染原生 `<input type="checkbox">`，无外层包裹与内置标签属性。
- [ ] **完整三态视觉**：原生支持未选、`:checked` 勾选与 `:indeterminate` 半选样式。
- [ ] **正交 Status 与状态色隔离**：支持 5 种 `status` 色板，且在 `base.css` 中防祖先状态色泄漏。
- [ ] **Livewire 与 Field Context 原生协同**：支持布尔与数组绑定及 `$errors` 自动错误态。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`checked="true"` 与 `wire:model*` 同时传入时未像 `input` 那样自动抑制**：
   - **当前实现**：[checkbox.blade.php](../../resources/views/components/checkbox.blade.php) 直接将 `'checked' => (bool) $checked` 合并入 `$meta`，未检测 `! FormControl::hasWireModel($attributes)`。若宿主同时写了 `wire:model="agree" checked`，服务端 HTML 会输出 `checked` 属性，在 Livewire 初始状态为 `false` 时可能引发首屏短暂闪烁或水合不一致。
   - **待确认**：是否需要与 `input.blade.php` 对齐，在存在 `wire:model*` 时抑制 `checked` 属性输出？
2. **未提供声明式 `indeterminate` prop**：
   - **当前实现**：半选态仅在 CSS 中通过 `:indeterminate` 支持，需宿主手动写 `x-effect="$el.indeterminate = ..."`。
   - **待确认**：保持极简原生约定（不增加 Alpine 依赖，按需由宿主设 DOM 属性）即可？
