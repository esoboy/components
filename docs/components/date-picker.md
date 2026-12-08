# DatePicker（日期选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::date-picker>`（子组件：`.footer`） |
| 分类 | 选择器与日期时间 |
| 组件形态 | **Composable Component**（可选 `x-slot:trigger` 与 `.footer`）+ **Livewire Form Control** |
| `@blaze` 策略 | 根组件：`@blaze`；`.footer`：`@blaze(fold: true)` |
| Alpine 模块 | `uiCalendar`（[calendar.js](../../assets/js/components/calendar.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）与 [datetime.js](../../assets/js/core/datetime.js) |
| 关键源码 | [date-picker/index.blade.php](../../resources/views/components/date-picker/index.blade.php) · [date-picker/footer.blade.php](../../resources/views/components/date-picker/footer.blade.php) · [picker-trigger.blade.php](../../resources/views/partials/picker-trigger.blade.php) · [calendar-grid.blade.php](../../resources/views/partials/calendar-grid.blade.php) · [calendar.css](../../assets/css/components/calendar.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供标准表单触发器 + 原生 Top Layer Popover（`popover="auto"`）弹出式日期选择器，复用 `uiCalendar` 引擎，支持单日（`single`）、日期区间（`range`）与多日（`multiple`）选择、`min`/`max` 边界限制、一键清除与自定义底部快捷操作栏。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并自动融入 **Field Context** 与 `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不支持手动文本键入解析自然语言日期（如 `"明天"`、`"2026/1/1"`）：聚焦交互为弹出月历网格点选或键盘网格导航。
- 不内置时间（时/分/秒）选择：需要同时选择时间请使用 `<x-ui::datetime-picker>`。
- 不内置自定义展示格式字符串（如 `format="d/m/Y"`）：统一以 ISO `YYYY-MM-DD` 展示与双向绑定。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::date-picker>` | 触发器 + 弹出月历，支持 `single` / `range` / `multiple` |
| `<x-ui::calendar>` | 页面内联常驻月历，无触发器与弹出层 |
| `<x-ui::datetime-picker>` | 触发器 + 弹出月历与时分秒滚动列，仅单选日期时间 |
| `<x-ui::time-picker>` | 纯时间选择器（无日历） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::date-picker>` | `<div>` | `date-picker` | 根节点，挂载 `x-data="uiCalendar({ ..., popover: true })"` 与 `x-modelable="value"` |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `picker-trigger` + `data-custom-trigger` | 宿主自定义触发器容器 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 可选清除按钮 | `picker-trigger` / `picker-trigger-button` / `picker-value` / `select-clear` | 左侧固定 `calendar` 图标，中间显示已选日期文本或占位文案，右侧可选一键清除按钮 |
| 弹出面板（内部） | `<div popover="auto" role="dialog" wire:ignore.self>` | `picker-content` / `picker-body` | Top Layer 日历弹窗，内嵌 `partials.calendar-grid`（首次打开时惰性挂载 42 格日期） |
| `<x-ui::date-picker.footer>`（可选） | `<div>` | `date-picker-footer` | 放置于默认插槽的底部快捷栏（例如“今天”“清空”“确定”） |

### 典型组合结构
```blade
<x-ui::field name="dateRange" required>
    <x-ui::field.label>统计区间</x-ui::field.label>
    <x-ui::date-picker wire:model="dateRange" mode="range" clearable :week-starts-on="1">
        <x-ui::date-picker.footer>
            <x-ui::button variant="ghost" size="xs" x-on:click="selectToday()">今天</x-ui::button>
            <x-ui::button variant="ghost" size="xs" x-on:click="clear()">清除</x-ui::button>
        </x-ui::date-picker.footer>
    </x-ui::date-picker>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制触发器高度、字号与圆角 |
| `value` | `string\|array\|null` | `null` | `single` 归一化为 `string`；`range`/`multiple` 非数组归一化为 `[]` | 初始选中值（ISO `YYYY-MM-DD` 或数组） |
| `mode` | `string` | `'single'` | 仅允许 `single` \| `range` \| `multiple`；非法值静默回退 `'single'` | 选择模式 |
| `min` | `?string` | `null` | 前 10 位 ISO 比较 | 最小可选日期（含当天） |
| `max` | `?string` | `null` | 前 10 位 ISO 比较 | 最大可选日期（含当天） |
| `weekStartsOn` | `int` | `0` | `1` 为周一起始，其余归为 `0`（周日起始） | 每周起始星期 |
| `clearable` | `bool` | `false` | 布尔强转 `(bool) $clearable` | 有选中日期（`selectedList().length > 0`）时在默认触发器右侧显示清除按钮 |
| `placeholder` | `?string` | `null` | — | 空选占位文案，默认读取翻译 `__('ui::ui.select_date')` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="date-picker"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`，值变更时派发 `change`（`detail: { value }`）。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文；`attachStepValidation` 在 `range` 模式下以 `selectedList().length < 2` 判定未完成，其余模式以 `=== 0` 判定为空，失败时聚焦 `$refs.trigger`。
- **Morph 保护与惰性挂载**：弹出面板挂 `wire:ignore.self`；初始 `panelMounted = false`（`weeks` 返回空数组），直到首次打开面板才渲染 42 格日期按钮，降低大型表单首屏 DOM 节点数。

### 弹出层开合与文本展示规则
1. **自动收起策略**：
   - `mode="single"`：选中任意有效日期后立即自动关闭面板并归还焦点至触发器。
   - `mode="range"`：选中第 1 个日期时保持面板打开；选中第 2 个日期组成完整区间后自动关闭面板并归还焦点。
   - `mode="multiple"`：切换勾选日期时**始终保持面板打开**，由用户点击外部、按 `Escape` 或点击底部按钮关闭。
2. **触发器文案格式化（`displayText()`）**：
   - `single`：直接显示 `YYYY-MM-DD`。
   - `range`：选满 2 个日期显示 `"YYYY-MM-DD ~ YYYY-MM-DD"`；仅选 1 个日期显示该起始日期。
   - `multiple`：以 `", "` 拼接所有已选 ISO 日期。
   - 空值时回退显示 `placeholder` 并挂 `data-placeholder`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选择日期、调用 `selectToday()` 或点击清除按钮时 |
| `ui-open` | — | 日历弹窗打开完成时 |
| `ui-close` | — | 日历弹窗关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 打开日历弹窗 |
| 日期网格（打开态） | `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` | 按天 / 按周移动焦点（跨月自动翻页） |
| 日期网格（打开态） | `Home` / `End` / `PageUp` / `PageDown` / `Shift+PageUp` / `Shift+PageDown` | 周首尾 / 跨月 / 跨年移动焦点 |
| 日期网格（打开态） | `Enter` / `Space` | 选中聚焦日期（单选或区间第二端点选中后自动关闭并还焦） |
| 弹窗任意位置 | `Escape` | 关闭弹窗并将焦点归还触发器 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="dialog"` 与动态 `aria-expanded`。
- 弹出面板声明 `role="dialog"` 与 `aria-label="{{ __('ui::ui.select_date') }}"`。
- 禁用态下根节点与触发器挂 `data-disabled`，默认触发按钮、清除按钮及内部日历控件全部置原生 `disabled`。

### 关键边界场景
- **等宽数字**：触发器文本槽 `picker-value` 启用 `font-variant-numeric: tabular-nums` 且单行省略溢出。
- **自定义 `trigger` 插槽**：传入 `x-slot:trigger` 时复用 `picker-trigger.blade.php` 的自定义触发容器分支，内置图标与清除按钮由宿主接管。

---

## 6. 样式与主题契约

- 触发器复用 `base.css` 统一表单控件表面；面板复用原生 `[popover]` 表面，内部 `[data-slot='picker-content'] [data-slot='calendar']` 自动去除外框圆角与背景以避免双层边框。
- 关键 `data-slot` 钩子：`date-picker`、`picker-trigger`、`picker-value`、`picker-content`、`picker-body`、`date-picker-footer`（兼容直接放入 `calendar-footer`）及全部 `calendar-*` 槽位。
- 底部栏 `date-picker-footer` 自带 `border-block-start: 1px solid var(--border-color-default)` 与 `padding: 0.5rem`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **惰性网格挂载**：弹窗首次打开前不渲染 42 个日期按钮，降低列表/表单首屏 DOM 压力。
- [ ] **按模式智能收起**：`single` 选完即关、`range` 选满双端点即关、`multiple` 保持展开。
- [ ] **组合式底部栏**：支持通过 `<x-ui::date-picker.footer>` 挂载“今天”“清除”等自定义操作。

### 需要您重点确认的潜在疑问 / 边界行为
1. **首屏 SSR 触发器文本恒为占位文案（未回显初始 `value`）**：
   - **当前实现**：`date-picker/index.blade.php` 传给 `picker-trigger` 的 `'initialText' => $placeholderText`，即使服务端已传 `:value="'2026-05-01'"`，首屏 HTML 也先渲染 `"选择日期"`，待 Alpine 水合后才切换为 `"2026-05-01"`，可能产生短暂闪动。
   - **待确认**：是否应在 Blade 侧根据 `$value` 与 `$mode` 预格式化 `initialText`？
2. **打开日历弹窗时未自动将焦点移入日期网格**：
   - **当前实现**：通过键盘或点击调用 `toggle()` 打开弹窗后，焦点仍停留在触发按钮上（用户需按 `Tab` 进入弹窗），而 `<x-ui::time-picker>` 打开时会自动聚焦小时列。
   - **待确认**：打开日历弹窗后是否应自动聚焦 `activeDayIso` 对应的日期按钮？
3. **`range` 模式只选 1 个日期后中途关闭弹窗的半成品状态**：
   - **当前实现**：用户点选区间起点后直接点击外部关闭弹窗，`value` 保持为单元素数组 `['2026-05-01']`（触发器显示 `2026-05-01` 且显示清除按钮，但问卷必填校验认为 `< 2` 为未填）。
   - **待确认**：该半成品区间态是否符合预期，还是关闭弹窗时应清空未闭合的单端点区间？
4. **多选与区间分隔符硬编码**：
   - **当前实现**：`displayText()` 中多选固定用 `', '`、区间固定用 `' ~ '`，未读取本地化翻译键（如 `ui::ui.list_separator`）。
   - **待确认**：是否需要统一走翻译键或保持固定 ISO 风格？
