# Transfer（穿梭框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::transfer>` |
| 分类 | 选择器与日期时间 |
| 组件形态 | 数据驱动双栏多选控件（支持 `:options` 扁平数据源）+ **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiTransfer`（[transfer.js](../../assets/js/components/transfer.js)） |
| 关键源码 | [transfer.blade.php](../../resources/views/components/transfer.blade.php) · [transfer-pane.blade.php](../../resources/views/partials/transfer-pane.blade.php) · [DataMapper.php](../../src/Support/DataMapper.php) · [transfer.js](../../assets/js/components/transfer.js) · [transfer.css](../../assets/css/components/transfer.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供左右双栏穿梭多选控件（左侧“可选”源列表 <-> 右侧“已选”目标列表），支持双栏独立本地搜索、各栏全选/反选、已勾选计数、单向批量转移按钮与响应式移动端堆叠布局。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步目标栏已选值数组（`list<string>`），并自动融入 **Field Context** 与 `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不支持目标栏内部拖拽排序或上移/下移按钮：转移仅维护归属集合，新移入项按勾选顺序追加到 `value` 末尾。
- 不支持树形层级穿梭或异步分页加载：仅接受扁平可迭代数据源（经 `DataMapper::options()` 映射）。
- 不支持自定义列表项插槽模板：列表项统一渲染复选框 + 文本标签。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::transfer>` | 直观对比“未选 vs 已选”双栏集合的批量多选控件，适合权限分配、成员编组等中大规模选择 |
| `<x-ui::combobox multiple>` | 单行紧凑输入框 + 下拉多选芯片，适合表单行内轻量多选 |
| `<x-ui::checkbox-group>` | 平铺复选框组，适合少量固定选项 |

---

## 2. 组合结构与插槽

### 内部结构
| 部位 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::transfer>` | `<div role="group">` | `transfer` | 根节点（3 列 Grid：左栏 / 中间动作列 / 右栏），挂载 `x-data="uiTransfer(...)"` 与 `x-modelable="value"` |
| 数据同步脚本（内部） | `<script type="application/json" x-ref="optionsData">` | — | 序列化选项数组，供 Livewire Morph 后同步客户端 `items` 并清理失效勾选 |
| 左/右栏容器（内部） | `<div data-pane="source\|target">` | `transfer-pane` | 独立卡片面板（含头部、可选搜索框、滚动列表与空态） |
| 栏头部（内部） | `<div>` | `transfer-header` / `transfer-header-label` / `transfer-count` | 全选复选框 + 栏标题 + `已勾选数/当前可见数` 计数 |
| 搜索框（`searchable`） | `partials.search-box`（`variant="embedded"` `size="sm"`） | `search-box` | 左右栏各自独立的本地过滤输入框 |
| 滚动列表（内部） | `<div role="group">` 内含 `<label>` 列表项 | `transfer-list` / `transfer-item` / `transfer-empty` | 通过 `x-show` 按归属栏与搜索词实时显隐选项，为空时展示空态文案 |
| 中间操作列（内部） | `<div>` 内含 2 个 `<x-ui::button variant="outline" size="icon-sm">` | `transfer-actions` | 向右移入（`data-transfer-right`）与向左移出（`data-transfer-left`）按钮 |

### 典型用法示例
```blade
<x-ui::field name="permissions" required>
    <x-ui::field.label>角色权限分配</x-ui::field.label>
    <x-ui::transfer
        wire:model="permissions"
        :options="$allPermissions"
        option-value="id"
        option-label="name"
        searchable
        source-title="待分配权限"
        target-title="已分配权限"
    />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `options` | `iterable` | `[]` | 经 `DataMapper::options()` 映射（支持数组、对象、`BackedEnum`、`UnitEnum`、标量） | 全量候选项数据源 |
| `optionValue` | `string` | `'value'` | 支持 `data_get()` 点语法 | 选项值字段名 |
| `optionLabel` | `string` | `'label'` | 支持 `data_get()` 点语法；缺失回退 `value` | 选项显示文本字段名 |
| `optionDisabled` | `string` | `'disabled'` | 布尔强转 | 选项禁用标志字段名（禁用项不可勾选转移） |
| `value` | `array<string\|int>` | `[]` | 非数组归一化为 `[]`，客户端统一字符串化 | 初始位于右侧目标栏的值数组 |
| `searchable` | `bool` | `false` | 布尔强转 | 是否为左右两栏各自渲染本地搜索框 |
| `sourceTitle` | `?string` | `null` | — | 左栏标题，默认读取翻译 `__('ui::ui.available')` |
| `targetTitle` | `?string` | `null` | — | 右栏标题，默认读取翻译 `__('ui::ui.selected')` |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制面板字号与滚动列表高度 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` 驱动左右面板危险色边框与 `--ring-color-invalid`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）：
  - `xs`：列表高 `10rem`，字号 `--text-xs`；
  - `sm`：列表高 `11.5rem`，字号 `--text-xs`；
  - `md`：列表高 `13rem`，字号 `--text-sm`；
  - `lg`：列表高 `16rem`，字号 `--text-sm`。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点（`<div role="group" data-slot="transfer">`）接收：`wire:model*`、`class`、`id`、`aria-describedby`、`aria-label`、`aria-labelledby`、`aria-invalid`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；自动剥离 `COMPOSITE_ROOT_EXCEPT` 中的 `name` / `disabled` / `required` 等非容器属性。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`；点击右移或左移按钮修改 `value` 后派发 `change`（`detail: { value }`）。内部所有复选框均挂 `x-on:change.stop` 防止临时勾选状态触发外部 `change`。
- **Morph 保护与动态选项同步**：`<script type="application/json" x-ref="optionsData">` 在组件挂载期间由 `MutationObserver` 持续监听；当 Livewire 更新 `:options` 时自动刷新 `this.items`，并自动剔除 `sourceChecked` / `targetChecked` 中已不存在于新列表的失效 ID。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文；`attachStepValidation` 以 `!Array.isArray(value) || value.length === 0` 判定为空。

### 双栏勾选与穿梭状态机
1. **归属判定**：`isInTarget(val)` 判断 `val` 是否在 `this.value` 中。未在 `value` 中显示于左栏（`source`），在 `value` 中显示于右栏（`target`）。
2. **单项勾选（`toggleCheck(pane, val, disabled)`）**：切换 `sourceChecked` 或 `targetChecked` 数组（禁用项拦截）。
3. **全选/取消全选（`toggleAll(pane)`）**：仅针对当前栏**可见且未禁用**的项（`enabledVisibleValues(pane)`）。若当前可见可用项已全部勾选，则从对应 checked 数组中移除这些项；否则将其并入 checked 数组。
4. **批量转移**：
   - `moveToTarget()`：将 `sourceChecked` 合并去重写入 `value`，清空 `sourceChecked`，派发 `change`。
   - `moveToSource()`：从 `value` 过滤移除 `targetChecked`，清空 `targetChecked`，派发 `change`。
   - 当对应侧 checked 数组为空或组件禁用时，转移按钮自动置 `disabled`。
5. **独立搜索过滤**：左右栏分别绑定 `sourceQuery` / `targetQuery`，执行大小写不敏感多词 AND 匹配；无匹配项时显示 `__('ui::ui.empty.matches')`，原本为空栏时显示 `ui::ui.empty.options`（左）或 `ui::ui.empty.selection`（右）。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 点击向右移入或向左移出按钮完成穿梭时（勾选复选框不触发） |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 搜索框（左/右栏） | `Escape` | 若当前栏有搜索词则清空搜索词并阻止冒泡 |
| 搜索框（左/右栏） | `Enter` | 阻止表单误提交（`preventDefault()`） |
| 搜索框（IME 组合态） | 任意键 | 检测到 `isComposing` 时直接放行 |
| 全选/列表项复选框 | `Space` | 原生切换勾选状态 |
| 中间转移按钮 | `Enter` / `Space` | 执行左移或右移穿梭 |

### ARIA 与焦点契约
- 根节点声明 `role="group"`，承接 `id`、`aria-label`、`aria-labelledby`、`aria-describedby` 与 `aria-invalid="true"`。
- 左右滚动列表容器各自声明 `role="group"` 与对应栏标题 `aria-label`。
- 中间操作按钮带本地化 `aria-label`（`ui::ui.move_right` / `ui::ui.move_left`）。
- 禁用态：根节点挂 `data-disabled`（`opacity: 0.5; pointer-events: none`），全选复选框、全部列表项复选框及两个转移按钮均置原生 `disabled`。

### 关键边界场景
- **窄屏响应式布局**：`@media (max-width: 640px)` 下从三列网格切换为单列纵向堆叠，中间 `transfer-actions` 按钮栏自动改为水平居中排列。
- **单向列表项禁用**：某个 `disabled` 项无论处于左栏还是右栏，都会被全选跳过且无法勾选转移（但若初始 `value` 中已包含该禁用项，它会稳定停留在右栏不会被误移出）。

---

## 6. 样式与主题契约

- 关键 `data-slot` 钩子：`transfer`、`transfer-pane`、`transfer-header`、`transfer-header-label`、`transfer-count`、`transfer-list`、`transfer-item`、`transfer-actions`、`transfer-empty`。
- 关键 **Theme Token**：`--radius-xl`、`--radius-md`、`--background-color-surface`、`--background-color-surface-sunken`、`--border-color-default`、`--background-color-muted`、`--text-color-muted`、`--color-danger`、`--ring-color-default`、`--ring-color-invalid`。
- 计数文本 `transfer-count` 启用 `font-variant-numeric: tabular-nums` 防止勾选时宽度抖动。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **双栏独立搜索与按过滤范围全选**：左右栏各自过滤互不干扰，全选仅作用于当前可见且未禁用项。
- [ ] **勾选与提交解耦**：勾选复选框仅改变临时待转移集合，仅在点击穿梭按钮时更新 `value` 并派发 `change`。
- [ ] **响应式三列 -> 单列堆叠**：`<= 640px` 自动切换上下布局。
- [ ] **Livewire 动态选项同步**：`:options` 变动时自动清理已失效的勾选 ID。

### 需要您重点确认的潜在疑问 / 边界行为
1. **搜索过滤隐藏已勾选项后的计数与转移行为**：
   - **当前实现**：头部计数公式为 `${checked.length}/${paneCount(pane)}`（已勾选总数 / 当前过滤可见数）。若用户先勾选 3 项，再输入搜索词过滤出 1 项，头部会显示 `3/1`，且点击转移按钮会将被搜索隐藏的 2 项也一并转移。
   - **待确认**：点击转移时是希望保留“转移全部已勾选项（含被过滤隐藏项）”，还是仅转移“当前可见的已勾选项”并在计数中与可见集对齐？
2. **全选复选框缺少半选（`indeterminate`）视觉态**：
   - **当前实现**：头部全选复选框仅绑定 `x-bind:checked="isAllChecked(...)"`，当部分项被勾选时呈现未勾选空白态而非横杠半选态。
   - **待确认**：是否需要为头部全选框补充 `indeterminate` 状态？
3. **双栏全量渲染 `2 × N` 个 DOM 节点的体量边界**：
   - **当前实现**：左右两栏均在 Blade 中完整 `@foreach ($mapped as $item)` 并通过 `x-show` 切换显隐，选项数为 `N` 时会生成 `2N` 个复选框与 `<label>`。
   - **待确认**：对于百级以内常规业务场景完全无压力；是否需要在文档中明确建议单次选项规模上限（或大数据集由宿主在服务端筛选）？
4. **问卷分步必填校验时缺少可聚焦目标**：
   - **当前实现**：`transfer.js` 中 `attachStepValidation` 未传 `focusTarget`（默认回退至无 `tabindex` 的根节点 `<div>`），且根节点未输出 `aria-required="true"`。
   - **待确认**：是否应将 `focusTarget` 指向左栏全选复选框或搜索框，并在根节点补充 `aria-required`？
