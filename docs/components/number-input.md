# NumberInput（数值步进输入框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::number-input>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件复合受控组件 + **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiNumberInput`（[number-input.js](../../assets/js/components/number-input.js)），复用 `attachStepValidation`（[form.js](../../assets/js/core/form.js)）与 `hasScalarValue` / `roundToPrecision` / `stepPrecision`（[value.js](../../assets/js/core/value.js)） |
| 关键源码 | [number-input.blade.php](../../resources/views/components/number-input.blade.php) · [number-input.css](../../assets/css/components/number-input.css) · [number-input.js](../../assets/js/components/number-input.js) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供带左右减号/加号步进按钮的受控数值输入框，统一处理范围钳制（`min` / `max`）、浮点精度消除（如 `0.1 + 0.2 -> 0.3`）、显式小数位舍入（`precision`）与非法文本输入回滚。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，自动接入 **Field Context** 与 `<x-ui::questionnaire>` 分步校验。

### 明确不负责（与宿主应用的边界）
- 不提供千分位格式化（如 `1,000.00`）、货币前缀/单位后缀：需要单位前后缀时由 **Host Application** 配合 `<x-ui::input-group>` 或外部文案组合。
- 不依赖浏览器原生 `<input type="number">` 的不一致微调箭头与滚轮误触：内部采用 `type="text" inputmode="decimal" role="spinbutton"` 保证跨浏览器一致体验。
- 不渲染传统 HTTP `<form>` 隐藏域（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::number-input>` | 精确数值输入 + 加减步进按钮 + 范围钳制与浮点精度保护 |
| `<x-ui::input type="number">` | 浏览器原生数字输入框，无定制步进按钮与浮点精度处理 |
| `<x-ui::slider>` | 区间滑动条，适合连续或粗粒度范围选择 |

---

## 2. 组合结构与插槽

- **单标签复合渲染**：无子组件与插槽，由 Blade 一次渲染完整的三段式横向结构。
- **渲染结构与公开 Slot**：
  | 部位 | 渲染元素 | `data-slot` | 说明 |
  | --- | --- | --- | --- |
  | 根节点 | `<div x-data="uiNumberInput(...)" x-modelable="value">` | `number-input` | 承载统一边框、尺寸、禁用与校验态，以及 `wire:model*` |
  | 减少按钮 | `<button type="button" data-direction="decrease">` | `number-input-step` | 含 `minus` 图标，`x-bind:disabled="!canDecrease()"` |
  | 数值输入框 | `<input type="text" inputmode="decimal" role="spinbutton">` | `number-input-field` | 居中展示数值（`font-variant-numeric: tabular-nums`），承载 `id` 与 ARIA 属性 |
  | 增加按钮 | `<button type="button" data-direction="increase">` | `number-input-step` | 含 `plus` 图标，`x-bind:disabled="!canIncrease()"` |

### 典型用法
```blade
<x-ui::field name="quantity" required>
    <x-ui::field.label>购买数量</x-ui::field.label>
    <x-ui::number-input wire:model="quantity" :min="1" :max="99" :step="1" />
    <x-ui::field.error />
</x-ui::field>

<x-ui::number-input wire:model.live="price" :min="0" :step="0.05" :precision="2" placeholder="0.00" />
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验（`ComponentSize::CONTROL`）；非法值抛 `InvalidArgumentException` | 控制整体高度、圆角、字号与两端方形步进按钮宽度 |
| `value` | `mixed` | `null` | 空/非法值归一化为 `''`，有效值转为 `Number` | 初始数值（绑定 `wire:model*` 时由 Livewire 接管） |
| `min` | `mixed` | `null` | 空值视为 `-Infinity`，否则转为 `Number` | 允许的最小值（同时输出 `aria-valuemin`） |
| `max` | `mixed` | `null` | 空值视为 `Infinity`，否则转为 `Number` | 允许的最大值（同时输出 `aria-valuemax`） |
| `step` | `int\|float` | `1` | 强转 `(float) $step`；JS 端非正数或非有限数回退 `1` | 每次增减步长 |
| `precision` | `int\|null` | `null` | 非空时取 `Math.max(0, Number(precision) || 0)` | 显式保留小数位（调用 `roundToPrecision` 舍入为数值） |
| `placeholder` | `?string` | `null` | 非 `null` 时输出至内层 `<input>` | 空值占位文案 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- **根节点**接收：`wire:model*`、`class`、`data-slot="number-input"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他非控制属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- **内层 `<input>`** 接收：`id`、`placeholder`、`disabled`、`required`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`、`aria-valuemin`、`aria-valuemax`、`x-bind:aria-valuenow`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向同步**：根节点声明 `x-modelable="value"`，宿主透传的 `wire:model*` 直接与 Alpine `value` 同步。内层 `<input>` 通过 `x-on:change.stop="commit($event.target.value)"` 拦截原生 `change` 冒泡，由 `commit()` / `stepBy()` 归一化后再向根节点派发标准 `change` 事件（`detail: { value }`）。
- **Field Context 自动继承**：通过 `UiAttributes::splitControl()` 自动继承 `id`（挂在内层 `<input>` 上）、`aria-describedby`、`disabled`、`required` 与 Laravel `$errors` 校验态。
- **问卷分步校验联动**：`init()` 注册 `attachStepValidation`，当 `required` 且 `!hasScalarValue(this.value)` 时阻断 `<x-ui::questionnaire>` 下一步并将焦点引导至 `$refs.input`；`destroy()` 清理验证器钩子。

### 数值格式化与步进算法
1. **步进操作（`stepBy(delta)`）**：
   - 若处于禁用态直接返回。
   - 计算基准值 `base`：当前有值时取 `Number(this.value)`；当前为空时，若 `min` 为有限数则取 `min`，否则取 `0`。
   - 计算 `base + delta * stepVal`，先经 `clamp(num, minVal, maxVal)` 钳制，再按精度舍入：若声明 `precision` 则用 `explicitPrecision`，否则取 `Math.max(stepPrecision(stepVal), stepPrecision(base))` 消除二进制浮点尾差（如 `0.1 + 0.2 = 0.3`）。
   - 同步写回 `this.$refs.input.value` 并派发 `change`。
2. **手动输入提交（`commit(raw)`）**：
   - 在输入框 `change`（失焦或回车）时触发。
   - 空白字符串：将 `value` 重置为 `''`；仅当旧值非 `''` 时派发 `change`。
   - 合法有限数字：经 `clamp` 钳制；若设置了 `precision` 则强制舍入，未设置 `precision` 时开启 `preserveDecimals: true` 保留用户手输的小数位；同步写回并派发 `change`。
   - 非法文本（如 `"abc"`）：不修改 `value`，将输入框 DOM 文本回滚为上一次有效值（或空串），不派发 `change`。
3. **按钮边界可用性（`canDecrease()` / `canIncrease()`）**：
   - 禁用态返回 `false`；空值时两端均可点击；有值时分别检查 `Number(value) > minVal` 与 `Number(value) < maxVal`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 点击步进按钮、按上下方向键步进、或手动输入合法数值/清空提交时 |
| `ui-invalid` | `{ message }` | `<x-ui::questionnaire>` 分步校验发现必填为空时触发 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 数值输入框 | `ArrowUp` | 阻止默认行为并执行 `stepBy(1)` |
| 数值输入框 | `ArrowDown` | 阻止默认行为并执行 `stepBy(-1)` |
| 减少 / 增加按钮 | `Enter` / `Space` | 触发步进增减（达到 `min`/`max` 时按钮自动 `disabled`） |

### ARIA 与焦点管理
- 内层输入框声明 `role="spinbutton"`，并在传入 `min`/`max` 时输出 `aria-valuemin` / `aria-valuemax`，实时绑定 `x-bind:aria-valuenow="value"`。
- 两端步进按钮分别具备本地化 `aria-label`：`__('ui::ui.decrease')` 与 `__('ui::ui.increase')`。
- 移动端软键盘通过 `inputmode="decimal"` 唤起带小数点的数字键盘。

### 关键边界场景
- **空值首次步进**：当 `value` 为空且 `min="10"`、`step="1"` 时，点击 `+` 会从 `min` 起步计算 `10 + 1 = 11`，点击 `-` 会计算 `10 - 1 = 9` 后被钳制回 `10`。
- **禁用态**：根节点输出 `data-disabled`（`opacity: 0.7; pointer-events: none;`），内层 `<input>` 输出 `disabled`，两端步进按钮由 `canDecrease()` / `canIncrease()` 返回 `false` 自动置 `disabled`。
- **科学计数法步长**：`stepPrecision()` 支持 `1e-5` 等科学计数法步长解析，`roundToPrecision()` 限制小数位在 `0..20` 之间防 `toFixed` 越界异常。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`（[number-input.css](../../assets/css/components/number-input.css)），依赖以下 **Theme Token**：
  - 高度与按钮宽度：`--spacing (h-6..9) {xs,sm,md,lg}`（步进按钮呈正方形，宽等于高）
  - 圆角与字号：`--radius-lg`、`--radius-md`、`--text-sm{,-xs,-sm}`、`--spacing (size-3.5)`
  - 颜色与状态：`--background-color-field`、`--border-color-default`（按钮与输入框分隔线）、`--border-color-strong`、`--border-color-emphasis`、`--background-color-muted`、`--background-color-muted-subtle`、`--text-color-default`、`--text-color-muted`、`--color-focus`、`--ring-color-focus`、`--color-danger`、`--ring-color-invalid`
- 数值输入框默认使用 `font-variant-numeric: tabular-nums; text-align: center;` 避免步进增减时数字宽度抖动。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **纯 Livewire 数据流**：根节点 `x-modelable="value"` + `wire:model*`，无隐藏 `<input>`。
- [ ] **浮点精度保护**：步进计算自动对齐 `step` 与基准值的小数位，支持显式 `precision` 舍入。
- [ ] **非法输入回滚**：手输非数字字符失焦后自动恢复为上次有效值。
- [ ] **等宽数字排版**：`tabular-nums` + 居中对齐 + 边界自动禁用增减按钮。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`readonly` 等原生输入属性无法透传至内层 `<input>`**：
   - **当前实现**：`number-input.blade.php` 使用 `UiAttributes::splitControl()`，其余属性均透传在根节点 `<div>` 上。如果宿主写 `<x-ui::number-input readonly />` 或 `autofocus`，这些属性会落在外层 `<div>` 上，内层 `<input>` 既不会只读也不会自动聚焦，且两端步进按钮也不会被禁用。
   - **待确认**：是否需要显式支持 `readonly` prop（同步禁止输入与步进按钮）？
2. **WAI-ARIA Spinbutton 键盘快捷键尚未覆盖 `Home` / `End` / `PageUp` / `PageDown`**：
   - **当前实现**：内层 `<input role="spinbutton">` 仅绑定了 `ArrowUp` 与 `ArrowDown`，未绑定 `Home`（跳至 `min`）与 `End`（跳至 `max`）。
   - **待确认**：是否需要补齐 `Home` / `End` 键跳转至边界值？
3. **空值状态下 `aria-valuenow` 输出空字符串**：
   - **当前实现**：`x-bind:aria-valuenow="value"` 在 `value === ''` 时会输出 `aria-valuenow=""`（严格按 ARIA 规范空值时建议移除该属性，即 `value === '' ? null : value`）。
   - **待确认**：是否改为 `x-bind:aria-valuenow="value === '' ? null : value"` 以消除空属性？
4. **空值点击 `+` 时首次跳到 `min + step` 而非 `min`**：
   - **当前实现**：当 `value === ''` 且 `min="10"`、`step="1"` 时，`stepBy(1)` 将 `base` 设为 `minVal (10)` 后再加上 `stepVal (1)`，结果为 `11`（跳过 `10`）。
   - **待确认**：空值且存在 `min` 时，首次点击 `+` 期望落在 `min`（`10`）还是 `min + step`（`11`）？
