# TimePicker（时间选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::time-picker>`（子组件：`.footer`） |
| 分类 | 选择器与日期时间 |
| 组件形态 | **Composable Component**（可选 `x-slot:trigger` 与 `.footer`）+ **Livewire Form Control** |
| `@blaze` 策略 | 根组件：`@blaze`；`.footer`：`@blaze(fold: true)` |
| Alpine 模块 | `uiTimePicker`（[time-picker.js](../../assets/js/components/time-picker.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）与 [datetime.js](../../assets/js/core/datetime.js) |
| 关键源码 | [time-picker/index.blade.php](../../resources/views/components/time-picker/index.blade.php) · [time-picker/footer.blade.php](../../resources/views/components/time-picker/footer.blade.php) · [time-columns.blade.php](../../resources/views/partials/time-columns.blade.php) · [picker-trigger.blade.php](../../resources/views/partials/picker-trigger.blade.php) · [calendar.css](../../assets/css/components/calendar.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供基于原生 Top Layer Popover（`popover="auto"`）的多列滚动时间选择器（24 小时制），包含顶部可点击跳转的时/分/秒分段预览头、可配置步长的垂直滚动列、一键清除与自定义底部操作栏。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步 `HH:MM` 或 `HH:MM:SS` 字符串，并自动融入 **Field Context** 与 `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不支持 12 小时制（AM/PM）或时间区间（Start ~ End）双列选择。
- 不支持 `min` / `max` 时间范围禁用：仅通过 `hour-step` / `minute-step` / `second-step` 控制可选刻度。
- 不支持自由手动键盘输入时间文本：交互围绕滚轮点选与列内/跨列方向键导航。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::time-picker>` | 纯时间选择（`HH:MM` 或 `HH:MM:SS`），顶部带分段预览头 |
| `<x-ui::datetime-picker>` | 日历网格 + 右侧时间列，输出 ISO `YYYY-MM-DDTHH:MM[:SS]` |
| `<x-ui::date-picker>` | 纯日期选择（无时间列） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::time-picker>` | `<div>` | `time-picker` | 根节点，挂载 `x-data="uiTimePicker(...)"` 与 `x-modelable="value"` |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `picker-trigger` + `data-custom-trigger` | 宿主自定义触发器容器 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 可选清除按钮 | `picker-trigger` / `picker-trigger-button` / `picker-value` / `select-clear` | 左侧固定 `clock` 图标，中间显示当前时间或占位文案，右侧可选清除按钮 |
| 弹出面板（内部） | `<div popover="auto" role="dialog" wire:ignore.self data-time-only>` | `picker-content` / `picker-body` | Top Layer 时间弹窗 |
| 顶部分段预览头（内部） | `<div role="group">` | `time-header` / `time-segment` / `time-segment-value` / `time-segment-unit` / `time-separator` | 显示当前时/分（及可选秒）数值（未选时显示 `--`），点击某分段立即滚动并聚焦至对应列 |
| 滚动时间列（内部，惰性挂载） | `<template x-if="panelMounted">` 内含 2~3 个 `role="listbox"` 列 | `time-columns` / `time-column` / `time-column-label` / `time-column-list` / `time-option` | 时（`00..23`）、分（`00..59`）、可选秒（`00..59`）滚动选项列 |
| `<x-ui::time-picker.footer>`（可选） | `<div>` | `time-picker-footer` | 放置于默认插槽的底部栏（例如“此刻” `selectNow()`、“确定” `hide(true)`） |

### 典型组合结构
```blade
<x-ui::field name="startTime" required>
    <x-ui::field.label>开始时间</x-ui::field.label>
    <x-ui::time-picker wire:model="startTime" :minute-step="5" clearable>
        <x-ui::time-picker.footer>
            <x-ui::button variant="ghost" size="xs" x-on:click="selectNow()">此刻</x-ui::button>
            <x-ui::button size="xs" x-on:click="hide(true)">确定</x-ui::button>
        </x-ui::time-picker.footer>
    </x-ui::time-picker>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制触发器高度、字号与圆角 |
| `value` | `string` | `''` | 服务端强转为 `(string) ($value ?? '')`；客户端由 `parseTimePart()` 解析 | 初始时间值（`HH:MM` 或 `HH:MM:SS`） |
| `withSeconds` | `bool` | `false` | 布尔强转 `(bool) $withSeconds` | 是否启用秒列并输出 `HH:MM:SS` 格式 |
| `hourStep` | `int` | `1` | 钳位至 `1..12`（`max(1, min(12, (int) $hourStep))`） | 小时列步长 |
| `minuteStep` | `int` | `1` | 钳位至 `1..30`（`max(1, min(30, (int) $minuteStep))`） | 分钟列步长 |
| `secondStep` | `int` | `1` | 钳位至 `1..30`（`max(1, min(30, (int) $secondStep))`） | 秒列步长（仅 `withSeconds="true"` 生效） |
| `clearable` | `bool` | `false` | 布尔强转 `(bool) $clearable` | 有值（`Boolean(value)`）时在默认触发器右侧显示一键清除按钮 |
| `placeholder` | `?string` | `null` | — | 空选占位文案，默认读取翻译 `__('ui::ui.select_time')` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="time-picker"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`；点选选项、点击 `selectNow()` 或 `clear()` 时派发 `change`（`detail: { value }`）。
- **时间解析兼容性（`parseTimePart()`）**：支持解析 `HH:MM`、`HH:MM:SS`、带日期前缀的 `YYYY-MM-DD HH:MM:SS` / `YYYY-MM-DDTHH:MM:SSZ` 等格式，并严格校验 `0 <= h <= 23`、`0 <= m <= 59`、`0 <= s <= 59`。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文；`attachStepValidation` 以 `!this.hasValue`（即 `parseTimePart(value) === null`）判定空值，失败时聚焦 `$refs.trigger`。
- **Morph 保护与惰性挂载**：弹出面板声明 `wire:ignore.self`；时间列外层包裹 `<template x-if="panelMounted">`，首次打开前不生成最多 `24 + 60 + 60 = 144` 个选项按钮。

### 核心交互流程
1. **打开面板（`openPanel()`）**：设置 `panelMounted = true`、从 `value` 同步 `hour`/`minute`/`second`、打开原生 Popover、立即将各列已选项滚动居中（`behavior: 'instant'`），并在 `$nextTick` 将焦点移至小时列当前值对应按钮。
2. **点选时间项（`pick(unit, num)`）**：
   - 采用列容器事件委托（`time-column-list` 监听 `click`），避免为 144 个按钮分别绑定 Alpine 监听器。
   - 更新对应单位（未显式选择的其他单位默认以 `'00'` 补齐），立即写入 `value` 并派发 `change`，平滑滚动该项至列中部（`behavior: 'smooth'`），**保持面板打开**以便继续调整其他单位。
3. **顶部分段跳转（`focusUnit(unit)`）**：点击 `time-header` 中的时/分/秒分段按钮，平滑滚动并聚焦对应列的当前值选项。
4. **快捷方法**：
   - `selectNow()`：填入当前本地时间（`withSeconds` 为假时秒固定为 `'00'`），派发 `change` 并平滑滚动全部列。
   - `clear()`：将 `value` 置 `''`、重置内部单位为 `'00'`（此时 `hasValue === false`，所有列取消选中高亮，头部恢复 `--`），派发 `change`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 点选任一时/分/秒项、调用 `selectNow()` 或点击清除按钮时 |
| `ui-open` | — | 时间弹窗打开完成时 |
| `ui-close` | — | 时间弹窗关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 打开时间弹窗并聚焦小时列 |
| 时间列选项（打开态） | `ArrowDown` / `ArrowUp` | 在当前列内循环移动焦点并平滑滚动居中（不自动改值，需 `Enter`/`Space` 确认） |
| 时间列选项（打开态） | `Home` / `End` | 跳至当前列首项 / 末项 |
| 时间列选项（打开态） | `ArrowRight` / `ArrowLeft` | 循环切换至下一列 / 上一列并聚焦该列当前值 |
| 时间列选项（打开态） | `Enter` / `Space` | 触发原生按钮点击，选中该时间刻度 |
| 弹窗任意位置 | `Escape` | 关闭弹窗并将焦点归还触发器 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="dialog"` 与动态 `aria-expanded`。
- 弹出面板声明 `role="dialog"` 与 `aria-label="{{ __('ui::ui.select_time') }}"`；顶部预览头声明 `role="group"`，各分段按钮带独立 `aria-label`（时/分/秒）。
- 每一列滚动容器声明 `role="listbox"` 与列 `aria-label`，每个刻度按钮声明 `role="option"` 与动态 `aria-selected`（受 `hasValue` 保护，空值时均为 `"false"`）。
- 禁用态下根节点与触发器挂 `data-disabled`，且 JS 侧 `_isDisabled()` 拦截 `openPanel()` / `pick()` / `selectNow()` / `clear()`。

### 关键边界场景
- **空值区分**：通过 `hasValue` 区分“未选择任何时间”（显示 `--:--`，各列无高亮）与“已选择 `00:00`”（显示 `00:00`，各列 `00` 高亮）。
- **步长钳位**：传入非法或过大步长（如 `0`、`-5`、`99`）时，服务端安全钳位至 `hourStep: 1..12`、`minuteStep/secondStep: 1..30`，避免死循环或空列。

---

## 6. 样式与主题契约

- 触发器与面板复用 `base.css` 与 `calendar.css`；面板挂 `data-time-only` 去除 `time-columns` 左侧分隔线。
- 关键 `data-slot` 钩子：`time-picker`、`time-header`、`time-segment`、`time-segment-value`、`time-segment-unit`、`time-separator`、`time-columns`、`time-column`、`time-column-label`、`time-column-list`、`time-option`、`time-picker-footer`。
- 每列固定宽 `4rem`，滚动区最大高度 `13.5rem`（`overscroll-behavior: contain; scrollbar-width: thin`）；选中项 `[data-slot='time-option'][data-selected]` 消费 `--color-primary` 与 `--color-on-primary`。
- 数字列与头部数值均开启 `font-variant-numeric: tabular-nums`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **惰性挂载 + 事件委托**：首次打开才挂载时间列 DOM，每列仅 1 个委托点击监听器。
- [ ] **空值与 `00:00` 严格区分**：空值时头部显示 `--`、各列无选中态，避免误解为午夜 `00:00`。
- [ ] **打开自动聚焦与居中滚动**：弹窗打开即聚焦小时列并将各列已选项滚动至可视区正中。
- [ ] **列内与跨列键盘导航**：`ArrowUp`/`ArrowDown`/`Home`/`End` 列内移动，`ArrowLeft`/`ArrowRight` 跨列切换。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`selectNow()` 未按 `hourStep` / `minuteStep` / `secondStep` 对齐步长**：
   - **当前实现**：当设置 `:minute-step="15"`（列中仅有 `00, 15, 30, 45`）且当前时间为 `14:23` 时，调用 `selectNow()` 会直接将 `value` 设为 `"14:23"`，导致分钟列找不到对应按钮、无法高亮也无法滚动到位。
   - **待确认**：`selectNow()` 是否应向下/就近对齐至最接近的有效步长刻度？
2. **列内全部 `time-option` 均为默认 `tabindex="0"`（非 Roving Tabindex）**：
   - **当前实现**：虽然支持方向键在列内/跨列导航，但所有 `time-option` 按钮都处于自然 Tab 序列中。用户若按 `Tab` 想从小时列跳到 `<x-ui::time-picker.footer>` 的“确定”按钮，需要连续按最多 144 次 `Tab`。
   - **待确认**：是否应将时间列升级为每列仅 1 个 `tabindex="0"` 的 Roving Tabindex？
3. **不支持 `min` / `max` 时间范围约束**：
   - **当前实现**：`time-picker` 仅提供步长 Props，无法禁用特定时段（如仅允许 `09:00` ~ `18:00`）。
   - **待确认**：当前版本是否明确不需要时间边界限制，交由宿主后端校验即可？
