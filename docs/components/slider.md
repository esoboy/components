# Slider（滑块）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::slider>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件复合交互 **Livewire Form Control**（非 **Composable Component**） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiSlider`（[slider.js](../../assets/js/components/slider.js)），依赖 [dom.js](../../assets/js/core/dom.js)、[form.js](../../assets/js/core/form.js)、[value.js](../../assets/js/core/value.js) |
| 关键源码 | [slider.blade.php](../../resources/views/components/slider.blade.php) · [slider.css](../../assets/css/components/slider.css) · [slider.js](../../assets/js/components/slider.js) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供支持单值与双滑块区间（`range`）的连续/步进数值滑块控件，支持 Pointer Events 拖拽（含触摸与指针捕获）、键盘微调、步长精度防浮点误差与 RTL 方向镜像。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并自动融入 **Field Context**、Laravel `$errors` 与 `<x-ui::questionnaire>` 分步必填校验。

### 明确不负责（与宿主应用的边界）
- 不内置数值气泡提示（Tooltip）、刻度标记（Marks/Ticks）或伴随数字输入框：当前数值展示与辅助输入由 **Host Application** 在外部自由组合。
- 不支持纵向滑块（`orientation="vertical"`）：仅提供水平方向轨道。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::slider>` | 可视化轨道拖拽的数值或区间选择（单值标量或二元数组 `[min, max]`） |
| `<x-ui::number-input>` | 面向精确数值键入与加减步进按钮的数字输入框 |
| `<x-ui::progress>` | 只读进度展示指示器，不可交互 |
| `<x-ui::rating>` | 离散整数星级评分控件 |

---

## 2. 组合结构与插槽

- **单文件复合结构**：无子组件、无外部插槽；内部按固定语义槽位渲染轨道、已选区间条与 1~2 个滑块手柄按钮。
- **渲染元素与 `data-slot`**：
  - `data-slot="slider"`：根容器 `<div>`，挂载 `x-data="uiSlider(...)"` 与 `x-modelable="value"`。
  - `data-slot="slider-track"`：轨道容器 `<div>`（`x-ref="track"`），统一承接 `pointerdown` / `pointermove` / `pointerup` / `pointercancel`。
  - `data-slot="slider-range"`：填充进度条 `<div>`，通过 `x-bind:style="rangeStyle()"` 动态更新 `inset-inline-start` 与 `width`。
  - `data-slot="slider-thumb"`：滑块手柄 `<button type="button" role="slider">`（单值模式 1 个，区间模式 2 个）。

### 典型用法
```blade
<x-ui::field name="priceRange">
    <x-ui::field.label>价格区间（{{ $priceRange[0] }} - {{ $priceRange[1] }}）</x-ui::field.label>
    <x-ui::slider wire:model.live="priceRange" :min="0" :max="1000" :step="10" range />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制轨道粗细与手柄直径 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制填充区间、手柄边框与聚焦环语义色板 |
| `value` | `int\|float\|array` | `0` | JS 侧自动按 `min`/`max`/`step` 吸附并保留步长小数精度 | 初始值；传数组时会自动开启区间模式 |
| `min` | `int\|float` | `0` | 非有限数回退 `0` | 允许最小值 |
| `max` | `int\|float` | `100` | 非有限数回退 `100`；若 `max < min` 则钳制为 `min` | 允许最大值 |
| `step` | `int\|float` | `1` | 非有限数或 `<= 0` 时回退 `1` | 步进间隔，支持小数步长（通过 `stepPrecision` 消除浮点尾差） |
| `range` | `bool` | `false` | `$isRange = (bool) $range \|\| is_array($value)` | 是否启用双滑块区间模式（绑定值为 `[start, end]` 数组） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，回退至 `--color-primary`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。
  - `xs`：轨道高 `0.1875rem` / 手柄 `0.75rem`
  - `sm`：轨道高 `0.21875rem` / 手柄 `0.8125rem`
  - `md`：轨道高 `0.25rem` / 手柄 `0.875rem`
  - `lg`：轨道高 `0.375rem` / 手柄 `1.125rem`

### `$attributes` 拆分与透传规则
- 使用 `UiAttributes::splitControl(attributes: $attributes, slot: 'slider', size: $size, status: $status)`：
  - **根节点**：接收 `wire:model*`、`class`、`data-slot="slider"`、`data-size`、`data-status`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性，剥离 `UiAttributes::COMPOSITE_ROOT_EXCEPT`。
  - **首个手柄**：接收 `id`（关联 `<x-ui::field.label>`）、`disabled`、`aria-invalid`、`aria-describedby`，单值模式下继承宿主 `aria-labelledby` 或 `aria-label`（缺省回退翻译 `ui::ui.slider_value` 编号 1）。
  - **第二手柄（`range` 模式）**：接收 `disabled`、`aria-invalid`、`aria-describedby` 与固定 `aria-label`（`ui::ui.slider_value` 编号 2）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`，单值模式下绑定标量数值，区间模式下绑定长度为 2 的升序数值数组 `[a, b]`。
- **步长吸附与区间互斥**：
  - `snap(raw)` 按 `Math.round((numeric - min) / step) * step + min` 对齐并经 `clamp` 与 `roundToPrecision` 消除 IEEE-754 浮点误差。
  - 区间模式下，初始化时若 `a > b` 会自动排序为 `[b, a]`；交互中左滑块被限制为 `<= pair[1]`，右滑块被限制为 `>= pair[0]`，两个手柄不会交叉穿越。
- **Pointer 拖拽状态机**：
  1. `onTrackPointerDown`：忽略非主按键（`event.button > 0`）与禁用态；缓存当前轨道 `getBoundingClientRect()` 与 `isRtl()` 方向；区间模式下选取距点击位置最近的手柄（若两手柄重合，点击位置大于重合值选右滑块，否则选左滑块）；立即调用 `setThumb()` 更新值，并对轨道执行 `setPointerCapture(pointerId)`。
  2. `onTrackPointerMove`：校验 `pointerId` 一致性，持续计算指针映射值并调用 `setThumb()`；仅当吸附后的值真正变化时才更新 `value` 并派发 `change`。
  3. `onTrackPointerUp` / `pointercancel`：释放指针捕获并清空拖拽缓存（`activeThumb`、`activePointerId`、`dragTrackRect`、`dragRtl`）。
- **问卷分步校验联动**：在 `init()` 中调用 `attachStepValidation`，单值模式以 `!hasScalarValue(this.value)` 判空，区间模式以 `!Array.isArray(this.value) || this.value.length < 2` 判空；销毁时 `destroy()` 自动清理缓存与校验器。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 拖拽点击轨道或按键导致吸附值实际发生变化时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| `slider-thumb` | `ArrowUp` / `ArrowRight`（RTL 下为 `ArrowLeft`） | 增加 1 个 `step` |
| `slider-thumb` | `ArrowDown` / `ArrowLeft`（RTL 下为 `ArrowRight`） | 减少 1 个 `step` |
| `slider-thumb` | `PageUp` | 增加 `10 × step` |
| `slider-thumb` | `PageDown` | 减少 `10 × step` |
| `slider-thumb` | `Home` | 跳至 `min`（区间右滑块受左滑块当前值钳制） |
| `slider-thumb` | `End` | 跳至 `max`（区间左滑块受右滑块当前值钳制） |

### ARIA 与焦点管理
- 每个滑块手柄为 `<button type="button" role="slider">`，声明 `aria-valuemin`、`aria-valuemax` 与动态 `aria-valuenow`。
- 移动端触摸体验：根容器声明 `touch-action: none; user-select: none;`，防止手指水平滑动时触发页面滚动或文本选中。

### 禁用态与关键边界场景
- **禁用态**：根节点输出 `data-disabled`（`opacity: 0.5; pointer-events: none`），手柄按钮输出原生 `disabled`，且 JS 交互入口双重检查 `this.disabled || isDisabled(this.$root)`。
- **`max === min` 退化保护**：`percent()` 直接返回 `0`，避免除以零产生 `NaN`。
- **RTL 镜像**：`rangeStyle()` 与手柄定位统一使用逻辑属性 `inset-inline-start`，手柄位移通过 `:dir(rtl) { transform: translate(50%, -50%); }` 镜像，且拖拽指针计算与左右方向键均自动感知 `isRtl()`。

---

## 6. 样式与主题契约

### 关键 `data-slot` 与样式机制
- `[data-slot='slider']`：总热区高度固定 `1.25rem`，内部轨道居中显示。
- `[data-slot='slider-range']`：背景消费 `--status-color, var(--color-primary)`。
- `[data-slot='slider-thumb']`：边框消费 `--status-color, var(--border-color-emphasis)`，背景 `--background-color-surface`，悬停 / 聚焦 / 按下态均展示 `--ring-color-focus`；按下态光标由 `grab` 切换为 `grabbing`。
- 错误态：`[data-slot='slider'][data-invalid] [data-slot='slider-thumb']` 将手柄边框切换为 `--color-danger` 并附加 `--ring-color-invalid`。

### 状态色隔离与穿透
- `base.css` 对 `[data-slot='slider']:not([data-status])` 重置 `--status-*` 与 `--ring-color-focus`，防止祖先状态色污染。
- 同时 `base.css` 显式将 `[data-slot='slider-thumb']` 从通用 `--ring-color-focus` 重置列表中豁免（`:where([data-slot]):not([data-status], [data-slot='slider-thumb'])`），确保设置 `<x-ui::slider status="success">` 时，手柄的聚焦环能够正确继承父级的语义色 `--ring-color-focus`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单值与区间双模式**：支持标量单值与 `[start, end]` 双滑块区间，两手柄防交叉且重合时按点击侧智能选定目标手柄。
- [ ] **步长精度与现代交互**：使用 Pointer Events + `setPointerCapture`、`touch-action: none`、`inset-inline-start` 与 `:dir(rtl)`，小数步长自动去浮点误差。
- [ ] **正交属性**：支持 `status`（5 种语义色板，且聚焦环透传至手柄）与 `size`（`xs` / `sm` / `md` / `lg`），不支持 `variant`。
- [ ] **纯 Livewire 数据流**：通过 `x-modelable="value"` 同步，无隐藏 `<input>`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **Livewire 区间模式必须显式声明 `range` 属性**：
   - **当前实现**：Blade 通过 `$isRange = (bool) $range || is_array($value)` 决定是否渲染第二个手柄。如果宿主仅写 `<x-ui::slider wire:model="priceRange" />` 而未显式传 `range`（也未传 `:value="$priceRange"`），服务端仅渲染 1 个手柄，无法工作在区间模式。
   - **待确认**：该约束是否符合预期（文档中强提示区间模式必须加 `range`）？
2. **拖拽过程中未自动聚焦被拖动的手柄**：
   - **当前实现**：`onTrackPointerDown` 捕获指针在 `track` 上并更新值，但未调用对应手柄按钮的 `focus()`。用户点击轨道后若紧接着按键盘方向键微调，焦点并未落在手柄上。
   - **待确认**：点击/拖拽轨道时是否应主动聚焦对应的 `slider-thumb`？
3. **区间模式下手柄的 `aria-label` 与动态 `aria-valuemin`/`aria-valuemax`**：
   - **当前实现**：区间模式下，两个手柄的 `aria-label` 均固定为翻译文案 `ui::ui.slider_value`（1 和 2），忽略宿主传入的 `aria-label` / `aria-labelledby`；且两者的 `aria-valuemin`/`aria-valuemax` 始终为静态 `$min`/`$max` 而非以对方当前值为界。
   - **待确认**：是否需要支持将宿主标签透传为区间前缀，或保持当前轻量实现？
4. **拖拽期间高频派发 `change` 事件**：
   - **当前实现**：`onTrackPointerMove` 每经过一个 `step` 即更新 `this.value` 并派发 `change`（无区分 `input` 实时事件与 `change` 松手提交事件）。搭配 `wire:model.live` 时，连续拖动会高频触发网络请求（需宿主自行使用 `wire:model.live.debounce` 或默认延迟 `wire:model`）。
   - **待确认**：是否维持现状，还是希望区分拖拽中与松手后的提交时机？
