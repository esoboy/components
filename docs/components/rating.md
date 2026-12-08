# Rating（星级评分）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::rating>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件复合交互 **Livewire Form Control**（非 **Composable Component**） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiRating`（[inputs.js](../../assets/js/components/inputs.js)），依赖 [dom.js](../../assets/js/core/dom.js)、[form.js](../../assets/js/core/form.js) |
| 关键源码 | [rating.blade.php](../../resources/views/components/rating.blade.php) · [rating.css](../../assets/css/components/rating.css) · [inputs.js](../../assets/js/components/inputs.js) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供基于 `role="slider"` 语义的离散整数星级评分控件，支持悬停预览、点击评分、可选再次点击清空（`clearable`）、只读展示（`readonly`）与键盘方向键调节。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并融入 **Field Context**、Laravel `$errors` 与 `<x-ui::questionnaire>` 分步必填校验。

### 明确不负责（与宿主应用的边界）
- 不支持半星（`0.5`）或自定义小数分值：仅支持 `0 ~ max` 的整数评分。
- 不支持自定义非星形图标（内部固定渲染 `<x-ui::icon name="star" />`）或内置分值文案标签（如 `4.0 分`）：附加文案由 **Host Application** 在外部自行排布。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::rating>` | 1~10 档离散整数星级评分与悬停高亮预览 |
| `<x-ui::slider>` | 连续或自定义步长的数值/区间轨道滑块 |
| `<x-ui::radio-group>` | 通用文本/选项型单选框组 |

---

## 2. 组合结构与插槽

- **单文件复合结构**：无子组件、无插槽；服务端按 `1..$max` 循环渲染星形按钮，内部复用 `<x-ui::icon name="star">`。
- **渲染元素与 `data-slot`**：
  - `data-slot="rating"`：根容器 `<div role="slider">`，挂载 `x-data="uiRating(...)"` 与 `x-modelable="value"`，作为整体可聚焦控件（`tabindex="0"` / 禁用时 `"-1"`）。
  - `data-slot="rating-star"`：每颗星对应的 `<button type="button" tabindex="-1">`，激活/悬停预览时附加 `data-filled` 状态属性。

### 典型用法
```blade
<x-ui::field name="score" required>
    <x-ui::field.label>服务满意度</x-ui::field.label>
    <x-ui::rating wire:model="score" :max="5" clearable />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve(..., allowed: ComponentSize::MEDIA)` 校验；非法值抛 `InvalidArgumentException` | 控制星标图标尺寸 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制已填充星标色板与聚焦环（缺省默认 `--color-warning`） |
| `value` | `int` | `0` | 强转 `(int) ($value ?? 0)` | 初始分值（`0` 表示未评分） |
| `max` | `int` | `5` | 钳制于 `1 ~ 10`（`max(1, min(10, (int) $max))`） | 最大星数 |
| `clearable` | `bool` | `false` | 布尔强转 `(bool) $clearable` | 允许再次点击当前已选星级或按键盘左/下/`Home` 键归零 |
| `readonly` | `bool` | `false` | 布尔强转 `(bool) $readonly` | 只读模式，阻断悬停预览、点击与键盘修改 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，填充色默认使用 `--color-warning`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::MEDIA` — `xs` | `sm` | `md` | `lg` | `xl` | `2xl`（默认 `md`，对应 `--size-icon-{xs,sm,md,lg,xl,2xl}`）。

### `$attributes` 拆分与透传规则
- 调用 `UiAttributes::control()` 解析 **Field Context** 与 `$errors`，随后从 `$meta` 中 `unset` 掉 `name`、`required`、`disabled`（防止非法属性落到 `<div>`），并在必填时补 `data-required`、禁用时补 `aria-disabled="true"`；若宿主未传 `aria-label` 且未传 `aria-labelledby`，则自动补充默认翻译 `aria-label="{{ __('ui::ui.rating') }}"`。
- 根节点透传除 `UiAttributes::INTERNAL_CONTROL_ATTRS` 以及 `name`、`required`、`disabled` 之外的全部宿主属性（包括 `wire:model*`、`id`、`class`、`aria-describedby`、`aria-invalid`）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`，与 Livewire `wire:model*` 同步整数分值（`0` 表示空，`1..max` 表示星级）。
- **Field Context 集成**：置于 `<x-ui::field>` 内时自动继承 `id`、`aria-describedby`、`disabled`、`required` 与 `$errors` 校验错误态（`data-invalid` + `aria-invalid="true"`）。
- **问卷分步校验联动**：在 `init()` 中注册 `attachStepValidation`，以 `!(Number(this.value) > 0)` 判定为空，校验失败时自动聚焦根节点并派发 `ui-invalid`；销毁时 `destroy()` 清理校验器。

### 客户端交互状态流
1. **悬停预览（`hovered`）**：指针移入第 `i` 颗星时，若 `!readonly && !disabled`，置 `hovered = i`；移出根容器（`pointerleave`）时重置 `hovered = 0`。渲染期通过 `activeLevel() = hovered || Number(value) || 0` 计算所有 `<= activeLevel()` 的星标挂上 `data-filled`。
2. **点击评分（`select(star)`）**：
   - 禁用或只读时直接返回。
   - 若 `clearable` 为真且点击的星级等于当前 `value`，则置 `value = 0`；否则置 `value = star`。
   - 向根节点派发 `change` 事件（`detail: { value }`）。
3. **键盘调节（`setValue(star)`）**：
   - 将目标值钳制在 `[clearable ? 0 : 1, max]`；若与当前值相同则不派发事件，否则更新 `value` 并派发 `change`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 点击星标或键盘变更评分时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 根节点（`role="slider"`） | `ArrowRight` / `ArrowUp` | 评分 `+1`（上限 `max`） |
| 根节点（`role="slider"`） | `ArrowLeft` / `ArrowDown` | 评分 `-1`（下限 `clearable ? 0 : 1`） |
| 根节点（`role="slider"`） | `Home` | 跳至最低分（`clearable ? 0 : 1`） |
| 根节点（`role="slider"`） | `End` | 跳至最高分（`max`） |

### ARIA 与焦点管理
- 采用单一 Tab 停留点设计：根节点承担 `role="slider"`、`tabindex="0"`（禁用时 `"-1"`）、`aria-valuemin="0"`、`aria-valuemax="{{ $max }}"` 与动态 `aria-valuenow`；内部每颗星按钮均设 `tabindex="-1"` 并带有本地化 `aria-label`（`ui::ui.rating_value`），避免 Tab 键逐星遍历。
- 禁用态：根节点输出 `data-disabled`（`opacity: 0.5; pointer-events: none`）与 `aria-disabled="true"`，每颗星按钮同步输出 `disabled`。

### 关键边界场景
- `max` 超出 `1 ~ 10` 范围时在服务端自动钳制（防止生成过多 DOM 节点或 0 颗星）。
- `readonly` 模式下不会响应点击、悬停预览或方向键修改，但根节点仍可通过 Tab 聚焦以便屏幕阅读器读取当前分值。

---

## 6. 样式与主题契约

### 关键 `data-slot` 与状态钩子
- `[data-slot='rating']`：`display: inline-flex; align-items: center; gap: 0.125rem;`，聚焦态显示 `--ring-color-focus`，错误态（`[data-invalid]`）显示 `--ring-color-invalid`。
- `[data-slot='rating-star']`：默认颜色 `--text-color-muted`，悬停微放大 `transform: scale(1.1)`。
- `[data-slot='rating-star'][data-filled]`：颜色切换为 `--status-color, var(--color-warning)`，同时将内部 `svg` 设置 `fill: currentColor` 实现实心星效果。

### 状态色隔离
- `base.css` 对 `[data-slot='rating']:not([data-status])` 显式重置 `--status-*` 与 `--ring-color-focus`，确保嵌套在带 `data-status` 的容器内时默认仍保持 `--color-warning` 金色星标与默认聚焦环。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单焦点 `role="slider"` 模式**：Tab 一次聚焦整个评分控件，方向键 / `Home` / `End` 调节星级，星标按钮均设 `tabindex="-1"`。
- [ ] **尺寸刻度采用 `MEDIA`**：支持 `xs` / `sm` / `md` / `lg` / `xl` / `2xl` 六档，与 `<x-ui::icon>` 尺寸严格对齐。
- [ ] **默认星标语义色**：未指定 `status` 时填充星标默认采用 `--color-warning`，传入 `status` 可切换为其他语义色板。
- [ ] **纯 Livewire 数据流**：通过 `x-modelable="value"` 同步整数分值，并接入 `<x-ui::questionnaire>` 必填校验（`> 0`）。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`readonly` 模式缺少 `data-readonly` 与 `aria-readonly`，且悬停仍出现手型光标与缩放动效**：
   - **当前实现**：`rating.blade.php` 仅把 `readonly` 传入 JS 配置，未在根节点输出 `data-readonly` 或 `aria-readonly="true"`。因此只读状态下鼠标悬停星标时，CSS 仍会应用 `cursor: pointer` 与 `transform: scale(1.1)`，易误导用户以为可点击。
   - **待确认**：是否应在 `readonly` 时输出 `data-readonly` 与 `aria-readonly="true"`，并在 CSS 中禁用悬停缩放与手型光标？
2. **必填态缺少 `aria-required="true"`**：
   - **当前实现**：`rating.blade.php` 在 `$isRequired` 为真时仅输出 `data-required`（用于问卷校验），未同步输出 `aria-required="true"`。
   - **待确认**：是否应补充 `aria-required="true"` 以完善屏幕阅读器提示？
3. **非 `clearable` 模式下点击当前已选星级仍会派发 `change` 事件**：
   - **当前实现**：键盘调节调用的 `setValue()` 会在值未变化时提前返回；但点击调用的 `select(star)` 在 `clearable="false"` 且重复点击同一星级时仍执行 `this.$dispatch('change', { value: this.value })`。
   - **待确认**：重复点击同一星级且不可清空时，是否应跳过冗余的 `change` 事件？
4. **键盘方向键未做 RTL 镜像，且未支持数字键 `0-9` 快捷评分**：
   - **当前实现**：`onKeydown` 中 `ArrowRight` 固定 `+1`、`ArrowLeft` 固定 `-1`（未像 `slider.js` 一样感知 `isRtl()`）。
   - **待确认**：RTL 场景下是否需要镜像 `ArrowLeft` / `ArrowRight`？
