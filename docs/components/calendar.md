# Calendar（内联日历）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::calendar>`（子组件：`.footer`） |
| 分类 | 选择器与日期时间 |
| 组件形态 | **Composable Component**（可选 `.footer`）+ **Livewire Form Control** |
| `@blaze` 策略 | 根组件：`@blaze`；`.footer`：`@blaze(fold: true)` |
| Alpine 模块 | `uiCalendar`（[calendar.js](../../assets/js/components/calendar.js)），依赖 [datetime.js](../../assets/js/core/datetime.js) |
| 关键源码 | [calendar/index.blade.php](../../resources/views/components/calendar/index.blade.php) · [calendar/footer.blade.php](../../resources/views/components/calendar/footer.blade.php) · [calendar-grid.blade.php](../../resources/views/partials/calendar-grid.blade.php) · [calendar.css](../../assets/css/components/calendar.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供直接嵌入页面流的内联月历控件（非弹窗），支持单日（`single`）、日期区间（`range`）与多日（`multiple`）三种选择模式，内置年月快速下拉切换、上下月翻页、`min`/`max` 日期边界限制与完整键盘网格导航。
- 作为 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步 ISO 日期字符串或数组，并支持通过 `<x-ui::calendar.footer>` 组合快捷操作栏（如“今天”“清除”）。

### 明确不负责（与宿主应用的边界）
- 不承担触发按钮与 Top Layer 弹出层管理：需要输入框触发弹出日历时使用 `<x-ui::date-picker>`。
- 不内置时间（时/分/秒）列：需要日期时间组合选择时使用 `<x-ui::datetime-picker>`。
- 不内置节日标注、日程事件点、多月并排面板或自定义禁用日期回调（仅提供 `min`/`max` 闭区间边界）。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::calendar>` | 页面内联常驻日历，直接展示月历网格 |
| `<x-ui::date-picker>` | 表单触发器 + Top Layer 弹出日历，复用同一套 `uiCalendar` 与 `calendar-grid` |
| `<x-ui::datetime-picker>` | 弹出式单日历 + 时分秒滚动列组合控件 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::calendar>` | `<div>` | `calendar-root` | 根节点，挂载 `x-data="uiCalendar({ ..., popover: false })"` 与 `x-modelable="value"` |
| 月历卡片（内部） | `<div>` | `calendar` | 固定宽度 `16.5rem` 的日历表面，含头部、星期栏、6×7 日期网格与底部插槽 |
| 头部导航（内部） | `<div>` | `calendar-header` / `calendar-caption` / `calendar-select` | 上月/下月图标按钮（`<x-ui::button variant="ghost" size="icon-xs">`）与原生年/月 `<select>` |
| 日期网格（内部） | `<div role="grid">` | `calendar-weekdays` / `calendar-weekday` / `calendar-grid` / `calendar-week` / `calendar-day` | 固定 6 周 × 7 天（42 格）日期按钮网格 |
| `<x-ui::calendar.footer>`（可选） | `<div>` | `calendar-footer` | 放置于默认插槽的底部操作栏容器，可直接调用 Alpine 方法 `selectToday()`、`clear()` 等 |

### 典型组合结构
```blade
<x-ui::field name="scheduleDate">
    <x-ui::field.label>预约日期</x-ui::field.label>
    <x-ui::calendar wire:model="scheduleDate" :week-starts-on="1" min="2026-01-01">
        <x-ui::calendar.footer>
            <x-ui::button variant="ghost" size="xs" x-on:click="selectToday()">今天</x-ui::button>
            <x-ui::button variant="ghost" size="xs" x-on:click="clear()">清除</x-ui::button>
        </x-ui::calendar.footer>
    </x-ui::calendar>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string\|array\|null` | `null` | `single` 归一化为 `string`（空为 `''`）；`range`/`multiple` 非数组归一化为 `[]` | 初始选中值（ISO `YYYY-MM-DD` 或其数组） |
| `mode` | `string` | `'single'` | 仅允许 `single` \| `range` \| `multiple`；非法值静默回退为 `'single'` | 选择模式 |
| `min` | `?string` | `null` | 取前 10 位 ISO 日期比较（`iso < min.slice(0, 10)`） | 最小可选日期（含当天） |
| `max` | `?string` | `null` | 取前 10 位 ISO 日期比较（`iso > max.slice(0, 10)`） | 最大可选日期（含当天） |
| `weekStartsOn` | `int` | `0` | `1` 为周一起始，其他任意值均归为 `0`（周日起始） | 每周起始星期 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` 驱动危险色边框与 `--ring-color-invalid`）。
- **`size`（尺寸刻度）**：**不支持**（未暴露 `size` Prop，日历面板固定 `16.5rem` 宽度）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点（`data-slot="calendar-root"`）接收：`wire:model*`、`class`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 内部 `<div role="grid">` 接收：`id`、`aria-describedby`、`aria-invalid="true"`、`aria-required="true"`、`aria-disabled="true"`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`；选中日期或调用 `clear()` 时派发 `change`（`detail: { value }`）。内部年份/月份原生 `<select>` 挂载 `x-on:change.stop` 防止冒泡污染外部 `change` 监听。
- **值驱动视图同步**：初始化与 `value` 外部变更时，自动解析首个有效日期并跳转 `viewYear` / `viewMonth` 至对应月份。
- **Field Context 集成**：自动继承 `<x-ui::field>` 的 `id`、`aria-describedby`、`disabled`、`required` 与 `$errors` 校验态；同时接入 `attachStepValidation`（`range` 模式要求选中数 `>= 2`，其余模式要求 `>= 1`）。

### 三种选择模式状态机
1. **单选（`single`）**：点击日期将 `value` 设为 `'YYYY-MM-DD'` 并派发 `change`。
2. **区间（`range`）**：
   - 若当前已选 1 个日期，则再次点击组成有序二元组 `[start, end].sort()`；
   - 否则（0 个或已满 2 个）重新开始新区间 `[iso]`。
   - 起止日期标记 `data-selected`，起止之间的日期标记 `data-in-range`。
3. **多选（`multiple`）**：点击已选日期移除、未选日期追加，结果按 ISO 字典序升序排列（`list.sort()`）。

### 暴露给 `.footer` 的 Alpine 实例方法
- `selectToday()`：跳转当前月并选中今日（若今日被 `min`/`max` 禁用则无操作）。
- `clear()`：`single` 置 `''`，`range`/`multiple` 置 `[]`，并派发 `change`。
- `prevMonth()` / `nextMonth()`：切换上/下月（跨年自动进退位）。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 点击日期格、调用 `selectToday()` 或 `clear()` 时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 日期网格（`role="gridcell"`） | `ArrowLeft` / `ArrowRight` | 焦点前移 / 后移 1 天（跨月自动翻页） |
| 日期网格 | `ArrowUp` / `ArrowDown` | 焦点前移 / 后移 7 天（跨月自动翻页） |
| 日期网格 | `Home` / `End` | 移动至当前周首日 / 周末日（遵循 `weekStartsOn`） |
| 日期网格 | `PageUp` / `PageDown` | 移动至上月 / 下月同日（月末溢出自动钳位至目标月最大天数） |
| 日期网格 | `Shift+PageUp` / `Shift+PageDown` | 移动至上年 / 下年同月同日 |
| 日期网格 | `Enter` / `Space` | 触发原生按钮点击，选中当前聚焦日期 |

### ARIA 与焦点契约
- 采用 **Roving Tabindex**：整个 42 格网格中仅 `activeDayIso` 具备 `tabindex="0"`，其余均为 `-1`。优先级依次为：`focusedIso` -> 已选中日期 -> 当月今日 -> 当月首个未禁用日 -> 网格首个未禁用日。
- 网格结构完整遵循 `role="grid"` -> `role="row"` + `role="columnheader"`（星期栏）+ `role="rowgroup"` -> `role="row"` -> `role="gridcell"`（`aria-selected`）。
- 禁用态：根节点挂 `data-disabled`（CSS `opacity: 0.6; pointer-events: none`），翻页按钮、年月 `<select>` 与全部日期格均置 `disabled`，`role="grid"` 挂 `aria-disabled="true"`。

### 关键边界场景
- 内联日历、日期选择器和日期时间选择器共用 `ui::ui.weekdays_short` 与 `ui::ui.months`。覆写时请使用从周日开始的 7 项字符串列表和从一月开始的 12 项字符串列表。格式无效时，[CalendarLabels](../../src/Support/CalendarLabels.php) 使用组件库英文语言文件中的对应列表。`weekStartsOn="1"` 会在渲染时把周日移到最后。
- **网格计算缓存**：`days` 与 `activeDayIso` 均带响应式键值缓存，避免每次 Alpine 渲染重复构造 42 个 `Date` 对象。
- **目标日期被禁用时的键盘导航**：按方向键或 `PageUp`/`PageDown` 若目标日期超出 `min`/`max` 边界，直接中止移动，保持原焦点不动。
- **年份下拉范围**：服务端固定生成 `[今年 - 80, 今年 + 40]` 区间（共 121 年）。

---

## 6. 样式与主题契约

- 关键 `data-slot` 钩子：`calendar-root`、`calendar`、`calendar-header`、`calendar-caption`、`calendar-select`、`calendar-weekdays`、`calendar-weekday`、`calendar-grid`、`calendar-week`、`calendar-day`、`calendar-footer`。
- 状态属性钩子：`data-outside`（非本月前后补位日期，消费 `--text-color-disabled`）、`data-today`（浅底加粗 `--background-color-muted`）、`data-in-range`（直角区间浅底 `--background-color-primary-soft` + `--text-color-primary`）、`data-selected`（主题主色实底 `--color-primary` + `--color-on-primary`）。
- 数字对齐：日期格统一开启 `font-variant-numeric: tabular-nums`。
- 暗黑模式与原生 `<option>`：`calendar-select option` 显式声明 `background-color: Canvas; color: CanvasText;` 适配系统配色方案。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **三种日期模式**：支持 `single`（字符串）、`range`（排序二元组）、`multiple`（排序数组），均为标准 ISO `YYYY-MM-DD`。
- [ ] **完整 WAI-ARIA 网格键盘导航**：方向键、周首尾、`PageUp`/`PageDown`、`Shift+PageUp`/`Shift+PageDown` + Roving Tabindex。
- [ ] **组合式底部插槽**：通过 `<x-ui::calendar.footer>` 自由声明“今天”“清除”等动作按钮。
- [ ] **无弹出层开销**：`popover: false`，`panelMounted: true`，首屏直接渲染。

### 需要您重点确认的潜在疑问 / 边界行为
1. **问卷分步必填校验时无法自动聚焦内联日历**：
   - **当前实现**：`calendar.js` 中 `attachStepValidation` 的 `focusTarget` 固定为 `() => this.$refs.trigger`，而内联 `<x-ui::calendar>` 不存在 `x-ref="trigger"`，校验失败时不会将焦点移入日历网格。
   - **待确认**：是否应回退聚焦 `this.$root.querySelector('[data-slot="calendar-day"][tabindex="0"]')`？
2. **宿主传入的 `aria-label` / `aria-labelledby` 未透传至 `role="grid"`**：
   - **当前实现**：`calendar/index.blade.php` 调用 `UiAttributes::splitControl` 剥离了根节点上的 `aria-label` / `aria-labelledby`，但未将 `$split['ariaLabel']` / `$split['ariaLabelledBy']` 传给 `partials.calendar-grid`。
   - **待确认**：是否需要补充透传至 `role="grid"`？
3. **年份 `<select>` 固定 `[当前年 - 80, 当前年 + 40]` 不可配置**：
   - **当前实现**：若用户通过 `prevMonth()` / `nextMonth()` 翻出该年份区间，年份下拉框会显示为空白；且需要选择更早历史日期（如出生年份超过 80 年前）时无法直接下拉选择。
   - **待确认**：是否需要暴露 `min-year` / `max-year` 或根据 `min` / `max` 动态扩展年份选项？
