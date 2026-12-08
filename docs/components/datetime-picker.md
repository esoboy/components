# DateTimePicker（日期时间选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::datetime-picker>`（子组件：`.footer`） |
| 分类 | 选择器与日期时间 |
| 组件形态 | **Composable Component**（可选 `x-slot:trigger` 与 `.footer`）+ **Livewire Form Control** |
| `@blaze` 策略 | 根组件：`@blaze`；`.footer`：`@blaze(fold: true)` |
| Alpine 模块 | `uiCalendar`（[calendar.js](../../assets/js/components/calendar.js)，`withTime: true`），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）与 [datetime.js](../../assets/js/core/datetime.js) |
| 关键源码 | [datetime-picker/index.blade.php](../../resources/views/components/datetime-picker/index.blade.php) · [datetime-picker/footer.blade.php](../../resources/views/components/datetime-picker/footer.blade.php) · [calendar-grid.blade.php](../../resources/views/partials/calendar-grid.blade.php) · [time-columns.blade.php](../../resources/views/partials/time-columns.blade.php) · [picker-trigger.blade.php](../../resources/views/partials/picker-trigger.blade.php) · [calendar.css](../../assets/css/components/calendar.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供“左侧月历网格 + 右侧时/分/秒滚动列”并排组合的 Top Layer 弹出式日期时间选择器（窄屏 `<= 480px` 自动切换上下堆叠），统一绑定 ISO 本地日期时间字符串（`YYYY-MM-DDTHH:MM` 或 `YYYY-MM-DDTHH:MM:SS`）。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并自动融入 **Field Context** 与 `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不支持日期时间区间（`range`）或多选（`multiple`）：内部固定 `mode: 'single'`。
- 不负责时区转换或附带时区偏移后缀：输出值为无时区的本地 ISO 8601 字符串（`YYYY-MM-DDTHH:MM[:SS]`），时区语义由 **Host Application** 在服务端解析。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::datetime-picker>` | 单日期 + 时间组合选择（`YYYY-MM-DDTHH:MM[:SS]`），选日期后保持弹窗打开以便调时间 |
| `<x-ui::date-picker>` | 仅日期选择，支持 `single` / `range` / `multiple` |
| `<x-ui::time-picker>` | 仅时间选择，顶部带分段预览头 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::datetime-picker>` | `<div>` | `datetime-picker` | 根节点，挂载 `x-data="uiCalendar({ ..., mode: 'single', withTime: true, popover: true })"` 与 `x-modelable="value"` |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `picker-trigger` + `data-custom-trigger` | 宿主自定义触发器容器 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 可选清除按钮 | `picker-trigger` / `picker-trigger-button` / `picker-value` / `select-clear` | 左侧固定 `calendar-clock` 图标，中间展示日期时间（将 `T` 替换为空格）或占位文案，右侧可选清除按钮 |
| 弹出面板（内部） | `<div popover="auto" role="dialog" wire:ignore.self>` | `picker-content` / `picker-body` | 横向并排容纳 `partials.calendar-grid` 与惰性挂载的 `partials.time-columns` |
| `<x-ui::datetime-picker.footer>`（可选） | `<div>` | `datetime-picker-footer` | 放置于默认插槽的底部栏（例如“此刻” `selectNow()`、“清除” `clear()`、“确定” `hide(true)`） |

### 典型组合结构
```blade
<x-ui::field name="publishedAt" required>
    <x-ui::field.label>定时发布时间</x-ui::field.label>
    <x-ui::datetime-picker wire:model="publishedAt" with-seconds :minute-step="5" clearable>
        <x-ui::datetime-picker.footer>
            <x-ui::button variant="ghost" size="xs" x-on:click="selectNow()">此刻</x-ui::button>
            <x-ui::button size="xs" x-on:click="hide(true)">确定</x-ui::button>
        </x-ui::datetime-picker.footer>
    </x-ui::datetime-picker>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制触发器高度、字号与圆角 |
| `value` | `?string` | `null` | 空值归一化为 `''` | 初始 ISO 日期时间值（`YYYY-MM-DDTHH:MM[:SS]`，兼容空格分隔输入） |
| `min` | `?string` | `null` | 取前 10 位日期部分比较（见 §7） | 最小可选日期（含当天） |
| `max` | `?string` | `null` | 取前 10 位日期部分比较（见 §7） | 最大可选日期（含当天） |
| `weekStartsOn` | `int` | `0` | `1` 为周一起始，其余归为 `0`（周日起始） | 每周起始星期 |
| `withSeconds` | `bool` | `false` | 布尔强转 `(bool) $withSeconds` | 是否显示秒列并输出 `YYYY-MM-DDTHH:MM:SS` |
| `hourStep` | `int` | `1` | 钳位至 `1..12` | 小时列步长 |
| `minuteStep` | `int` | `1` | 钳位至 `1..30` | 分钟列步长 |
| `secondStep` | `int` | `1` | 钳位至 `1..30` | 秒列步长（仅 `withSeconds="true"` 生效） |
| `clearable` | `bool` | `false` | 布尔强转 `(bool) $clearable` | 有值时在默认触发器右侧显示一键清除按钮 |
| `placeholder` | `?string` | `null` | — | 空选占位文案，默认读取翻译 `__('ui::ui.select_datetime')` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="datetime-picker"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`；值格式为 `YYYY-MM-DDTHH:MM`（`withSeconds="true"` 时为 `YYYY-MM-DDTHH:MM:SS`）。触发器展示时自动通过 `value.replace('T', ' ')` 提升可读性。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文并挂载 `attachStepValidation`（空值判定为 `selectedList().length === 0`，失败聚焦 `$refs.trigger`）。
- **Morph 保护与惰性挂载**：弹出面板挂 `wire:ignore.self`；日历网格与时间滚动列均在首次打开时由 `panelMounted = true` 挂载，打开后自动将时间各列已选项滚动居中（`scrollTimeColumns(true)`）。

### 日期与时间协同状态机
1. **先选日期（`selectDate(iso)`）**：以当前 `hour` / `minute` / `second`（初始默认 `'00'`）拼接生成 `composeDateTime(iso)`，更新 `value` 并派发 `change`；因 `withTime === true`，**不自动关闭面板**，便于用户紧接着微调时间。
2. **先选时间（`setTime(part, val)`）**：
   - 若当前 `value` 已含合法日期前缀，则保留该日期并替换对应时间单位；
   - 若当前 `value` 为空（尚未选日期），则自动取 `getTodayIso()` 作为日期部分。若今日被 `min` / `max` 禁用，则中止写入 `value`（仅更新内存中的 `hour`/`minute`/`second`）。
3. **快捷动作**：
   - `selectNow()`：将视图切换至本月、填充当前本地时分秒并选中今日（若今日被禁用则无操作），同时平滑滚动时间列。
   - `clear()`：将 `value` 置 `''` 并派发 `change`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选择日期、选择时间刻度、调用 `selectNow()` 或点击清除按钮时 |
| `ui-open` | — | 日期时间弹窗打开完成时 |
| `ui-close` | — | 日期时间弹窗关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 打开日期时间弹窗 |
| 左侧日期网格 | `Arrow*` / `Home` / `End` / `PageUp` / `PageDown` / `Shift+PageUp` / `Shift+PageDown` | 完整日历网格导航（同 `<x-ui::calendar>`） |
| 右侧时间列 | `ArrowUp` / `ArrowDown` / `Home` / `End` | 列内循环或首尾移动焦点并平滑滚动 |
| 右侧时间列 | `ArrowLeft` / `ArrowRight` | 跨列（时/分/秒）切换焦点 |
| 日期格 / 时间刻度 | `Enter` / `Space` | 选中对应日期或时间 |
| 弹窗任意位置 | `Escape` | 关闭弹窗并将焦点归还触发器 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="dialog"` 与动态 `aria-expanded`。
- 弹出面板声明 `role="dialog"` 与 `aria-label="{{ __('ui::ui.select_datetime') }}"`。
- 左侧日历具备 `role="grid"` / `role="gridcell"`，右侧每列具备 `role="listbox"` / `role="option"`。
- 禁用态下根节点、触发器与日历控件均置禁用，JS 侧 `_isDisabled()` 阻断日期与时间写入。

### 关键边界场景
- **移动端窄屏响应式**：`@media (max-width: 480px)` 下 `picker-body` 自动从横向并排切换为纵向堆叠，分隔线自动从 `border-inline-start` 切换为 `border-block-start`。
- **面板宽度与视口钳位**：`picker-content` 设置 `max-width: calc(100vw - 1rem)`，防止在极窄视口横向溢出。

---

## 6. 样式与主题契约

- 完整复用 `calendar.css` 与 `base.css` 样式体系。
- 关键 `data-slot` 钩子：`datetime-picker`、`picker-trigger`、`picker-value`、`picker-content`、`picker-body`、`calendar-*`、`time-columns`、`time-column`、`time-column-label`、`time-column-list`、`time-option`、`datetime-picker-footer`。
- 关键 **Theme Token**：`--border-color-default`、`--background-color-muted-subtle`、`--color-primary`、`--color-on-primary`、`--radius-md`、`--ring-color-focus`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **标准 ISO 本地日期时间输出**：固定输出 `YYYY-MM-DDTHH:MM[:SS]`，触发器中将 `T` 展示为空格提升可读性。
- [ ] **不提前收起弹窗**：选完日期保持弹窗展开以方便继续选时间，支持通过 `<x-ui::datetime-picker.footer>` 提供“此刻”“确定”按钮。
- [ ] **窄屏自适应布局**：`<= 480px` 自动切换为日历在上、时间列在下的纵向布局。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`min` / `max` 仅校验日期部分，不校验时间部分**：
   - **当前实现**：`isDateDisabled(iso)` 仅比对 `this.min.slice(0, 10)` 与 `this.max.slice(0, 10)`。若传入 `min="2026-06-01T14:00"`，用户依然可以在 6 月 1 日选择 `09:00` 而不受禁用限制。
   - **待确认**：是否需要支持日期时间粒度的 `min`/`max` 时间列禁用，还是在文档中明确 `min`/`max` 仅作用于日期粒度、精确时刻由宿主后端校验？
2. **未选值时右侧时间列默认高亮 `00` 时 `00` 分**：
   - **当前实现**：`datetime-picker` 传给 `partials.time-columns` 的 `'requireHasValue' => false`，导致即使 `value` 为空，打开面板时 `00` 时与 `00` 分仍呈现主色选中态（与 `<x-ui::time-picker>` 的空态行为不一致）。
   - **待确认**：是否应与 `TimePicker` 统一，仅在已有选中值时高亮时间列？
3. **首屏 SSR 触发器文本恒为占位文案（与 `DatePicker` 共性）**：
   - **当前实现**：`'initialText' => $placeholderText`，即使传入初始 `value`，首屏 HTML 先显示占位符再由 Alpine 水合替换。
   - **待确认**：是否应在 Blade 侧预格式化 `str_replace('T', ' ', $value)` 作为 `initialText`？
4. **`selectNow()` 忽略步长与时间列非 Roving Tabindex（与 `TimePicker` 共性）**：
   - **当前实现**：当设置 `minute-step` 等步长时 `selectNow()` 不会对齐刻度；时间列所有按钮均为 `tabindex="0"`。
   - **待确认**：是否与 `TimePicker` 一并统一优化？
