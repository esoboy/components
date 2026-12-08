# DataTable（业务数据表）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::data-table>`（18 个子组件：`.toolbar` · `.filters` · `.column-toggle` · `.table` · `.columns` · `.column` · `.column-select` · `.rows` · `.row` · `.cell` · `.cell-select` · `.empty` · `.skeleton` · `.selection-bar` · `.footer` · `.count` · `.page-rows` · `.pagination`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | **Composable Component**（带 `x-modelable="selected"` 批量选择同步；配套服务端 Livewire Trait `WithDataTable`） |
| `@blaze` 策略 | `.table` / `.columns` / `.rows` / `.cell` / `.skeleton`：`@blaze(fold: true)`；其余 14 个模板：`@blaze` |
| Alpine 模块 | `uiDataTable`（[data-table.js](../../assets/js/components/data-table.js)）；`.filters` 复用 `uiDisclosure`（[disclosure.js](../../assets/js/components/disclosure.js)）；`.column-toggle` 组合 `<x-ui::popover>` |
| 关键源码 | [data-table/index.blade.php](../../resources/views/components/data-table/index.blade.php) · [data-table/column.blade.php](../../resources/views/components/data-table/column.blade.php) · [data-table/filters.blade.php](../../resources/views/components/data-table/filters.blade.php) · [data-table/selection-bar.blade.php](../../resources/views/components/data-table/selection-bar.blade.php) · [data-table.js](../../assets/js/components/data-table.js) · [data-table.css](../../assets/css/components/data-table.css) · [WithDataTable.php](../../src/Concerns/WithDataTable.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供面向业务管理列表的完整组合式数据表方案：涵盖单行/折叠式筛选栏、工具栏、列显隐与拖拽/键盘重排（含 `localStorage` 持久化）、固定列与滚动边缘分隔线、粘性表头、列排序触发、多选（单选 / 页全选 / `Shift` 区间多选 / `Escape` 清空）、悬浮批量操作栏、可点击整行导航、空态、骨架屏以及底部统计/每页条数/分页栏。
- 提供与 Eloquent 解耦的轻量 Livewire 4 Trait [`WithDataTable`](../../src/Concerns/WithDataTable.php)，处理白名单排序（fail-closed）、筛选计数与重置、每页条数校验、选中态归一化与可选 URL QueryString 同步。

### 明确不负责（与宿主应用的边界）
- 不内置任何数据库查询、Eloquent Builder、分页器实例化或远程请求逻辑：**Host Application** 负责数据查询、分页（搭配 Livewire 原生 `WithPagination`）与批量动作执行（遵循 ADR-0001）。
- 不接受 `:columns` / `:rows` 配置数组：所有列、行、单元格与筛选控件均由宿主在 Blade 中通过子组件自由组合声明（遵循 ADR-0006）。
- 不内置行内编辑、虚拟滚动或客户端本地排序/过滤：排序与筛选均由 Livewire 服务端驱动。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::data-table>` | 完整业务数据表体系（筛选、多选、列布局持久化、固定列、排序、悬浮批量栏、分页与 Trait） |
| `<x-ui::table>` | 纯语义 HTML 表格原语，零 JS，适合静态对比表或极简展示 |
| `<x-ui::pagination>` | 独立分页组件，被 `<x-ui::data-table.pagination>` 内部复用 |

---

## 2. 组合结构与插槽

### 19 个子组件与公开槽位清单
| 组件 | 渲染元素 | 关键 `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::data-table>` | `<div>` | `data-table` | 根节点，挂载 `x-data="uiDataTable(...)"` 与 `x-modelable="selected"` |
| `<x-ui::data-table.toolbar>` | `<div>` | `data-table-toolbar` / `-start` / `-end` | 独立工具栏（无筛选栏时使用），支持命名插槽 `start` / `end` 与默认插槽 |
| `<x-ui::data-table.filters>` | `<div role="search">` | `data-table-filters` / `-bar` / `-primary` / `-fields` / `-controls` / `-toolbar` / `-collapsed` / `-panel` / `-grid` | 筛选栏与折叠高级筛选面板；支持命名插槽 `primary`（缺省回退默认插槽）、`collapsed`、`actions`、`toolbar` |
| `<x-ui::data-table.column-toggle>` | `<div>` + `<x-ui::popover>` | `data-table-column-toggle` / `data-table-columns-menu` / `-item` / `-handle` / `-label` | 列显隐勾选、拖拽/键盘重排与“重置布局”浮层菜单 |
| `<x-ui::data-table.table>` | `<div><div><table>` | `data-table-container` / `data-table-scroll` / `table` | 卡片外框、横向/纵向滚动容器（`x-ref="scroll"`）与原生 `<table>` |
| `<x-ui::data-table.columns>` | `<thead><tr>` | `table-header` / `table-row` | 表头容器（`x-ref="thead"`） |
| `<x-ui::data-table.column>` | `<th>`（可排序时内含 `<button>`） | `table-head` / `data-table-sort` / `data-table-sort-icon` | 列头定义：列键、排序按钮、对齐、可隐藏/默认隐藏、固定列与列宽 |
| `<x-ui::data-table.column-select>` | `<th><input type="checkbox">` | `table-head` + `data-column-select` | 表头“本页全选/半选”复选框列 |
| `<x-ui::data-table.rows>` | `<tbody>` | `table-body` | 表体容器（`x-ref="tbody"`），供 `MutationObserver` 监听行变化 |
| `<x-ui::data-table.row>` | `<tr>` | `data-table-row` | 数据行：支持行键选中高亮、禁用态与整行 `href` 点击/回车导航 |
| `<x-ui::data-table.cell>` | `<td>` | `data-table-cell` | 数据单元格：绑定列键（跟随显隐与重排）、对齐、固定列、等宽数字与单行截断 |
| `<x-ui::data-table.cell-select>` | `<td><input type="checkbox">` | `data-table-cell` + `data-column-select` | 行选择复选框单元格，支持点击整格与 `Shift` 区间选择 |
| `<x-ui::data-table.empty>` | `<tr><td>` | `data-table-empty-row` / `data-table-empty` | 空数据占位行（默认 `colspan="999"`，缺省文案 `__('ui::ui.empty.table')`） |
| `<x-ui::data-table.skeleton>` | 多行 `<tr aria-hidden="true">` | `data-table-row[data-skeleton]` | 加载骨架行，按 `rows` × `columns`（+ 可选 `selectable` 列）生成 `<x-ui::skeleton>` |
| `<x-ui::data-table.selection-bar>` | `<div><div role="region">` | `data-table-selection-anchor` / `data-table-selection-bar` / `-group` / `-count` / `-badge` / `-btn` / `-divider` / `-actions` | 底部粘性悬浮批量操作栏（`selected.length > 0` 时展示） |
| `<x-ui::data-table.footer>` | `<div>` | `data-table-footer` | 页脚容器，通过 `@props` 向子组件下发 `paginator` / `livewire`（并 `@aware` 继承 `size`） |
| `<x-ui::data-table.count>` | `<div>` | `data-table-count` | 展示“第 from-to 条 / 共 total 条”或总条数（`@aware` 读取 `paginator`） |
| `<x-ui::data-table.page-rows>` | `<div>` + `<x-ui::select>` | `data-table-page-rows` / `-label` / `-unit` | 每页条数选择器（`@aware` 读取 `paginator` 与 `size`） |
| `<x-ui::data-table.pagination>` | `<div>` + `<x-ui::pagination>` | `data-table-pagination` | 分页条封装（仅 `paginator->hasPages()` 为真时渲染，自动关闭独立 `summary`） |

### 典型组合结构
```blade
<x-ui::data-table wire:model="selected" persist="orders-v1" striped sticky-header>
    <x-ui::data-table.filters clearable :active-count="$this->activeFilterCount" :collapsed-active-count="$this->collapsedFilterCount">
        <x-slot:primary>
            <x-ui::input wire:model.live.debounce.300ms="search" placeholder="搜索订单号" size="sm" />
        </x-slot:primary>
        <x-slot:collapsed>
            <x-ui::select wire:model.live="status" size="sm">...</x-ui::select>
        </x-slot:collapsed>
        <x-slot:toolbar>
            <x-ui::data-table.column-toggle />
        </x-slot:toolbar>
    </x-ui::data-table.filters>

    <x-ui::data-table.table>
        <x-ui::data-table.columns>
            <x-ui::data-table.column-select pin="start" />
            <x-ui::data-table.column name="code" sortable :sorted="$sortBy === 'code'" :direction="$sortDirection" wire:click="sort('code')">订单号</x-ui::data-table.column>
            <x-ui::data-table.column name="amount" align="right" hideable>金额</x-ui::data-table.column>
            <x-ui::data-table.column name="actions" pin="end">操作</x-ui::data-table.column>
        </x-ui::data-table.columns>

        <x-ui::data-table.rows>
            @forelse ($orders as $order)
                <x-ui::data-table.row :key="$order->id" wire:key="order-{{ $order->id }}" :href="route('orders.show', $order)" wire:navigate>
                    <x-ui::data-table.cell-select :value="$order->id" pin="start" />
                    <x-ui::data-table.cell name="code">{{ $order->code }}</x-ui::data-table.cell>
                    <x-ui::data-table.cell name="amount" align="right" numeric>{{ $order->amount }}</x-ui::data-table.cell>
                    <x-ui::data-table.cell name="actions" pin="end">...</x-ui::data-table.cell>
                </x-ui::data-table.row>
            @empty
                <x-ui::data-table.empty />
            @endforelse
        </x-ui::data-table.rows>
    </x-ui::data-table.table>

    <x-ui::data-table.selection-bar select-all-action="selectAllMatchingRows" :total="$orders->total()">
        <x-ui::button size="xs" status="danger" wire:click="deleteSelected">批量删除</x-ui::button>
    </x-ui::data-table.selection-bar>

    <x-ui::data-table.footer :paginator="$orders">
        <x-ui::data-table.count />
        <x-ui::data-table.page-rows wire:model.live="perPage" :options="$this->perPageOptions()" />
        <x-ui::data-table.pagination jumpable />
    </x-ui::data-table.footer>
</x-ui::data-table>
```

---

## 3. Props 与正交契约

### 核心子组件 Props 清单

#### `<x-ui::data-table>`
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `selected` | `array` | `[]` | 初始已选行键列表（未绑定 `wire:model` 时作为本地初始值） |
| `persist` | `?string` | `null` | 列显隐与列顺序在 `localStorage` 中的持久化标识键（前缀 `esoboy-ui:data-table:columns:`） |
| `minVisibleColumns` | `int` | `1` | 最少保留可见列数（`< 0` 钳位为 `0`），达到下限时禁用其余可见列取消勾选 |
| `striped` | `bool` | `false` | 启用斑马纹隔行底色（`data-striped`） |
| `stickyHeader` | `bool` | `false` | 启用粘性表头（`data-sticky-header`，滚动容器开启 `overflow-y: auto`） |
| `loading` | `bool` | `false` | 表格加载遮罩态（`data-loading` + `aria-busy="true"`，滚动区降透明度且阻断指针事件） |
| `size` | `string` | `'md'` | 密度尺寸刻度，经 `ComponentSize::resolve()` 校验（`xs` / `sm` / `md` / `lg`） |

#### `<x-ui::data-table.column>` 与 `<x-ui::data-table.cell>`
| 组件 | Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `.column` | `name` | `?string` | `null` | 列唯一键（`data-column`），用于列显隐、重排与 `cell` 对应 |
| `.column` | `label` | `?string` | `null` | 列菜单中展示的名称（`data-column-label`），缺省取 `th.textContent` 或 `name` |
| `.column` | `sortable` | `bool` | `false` | 渲染内部排序 `<button data-slot="data-table-sort">`，并分离点击指令至该按钮 |
| `.column` | `sorted` | `bool` | `false` | 当前列是否处于激活排序态（仅 `sortable` 为真时生效） |
| `.column` | `direction` | `string` | `'asc'` | 排序方向（`'asc'` \| `'desc'`，非 `'desc'` 回退 `'asc'`） |
| `.column` | `align` | `string` | `'left'` | 对齐方式（`'left'` \| `'center'` \| `'right'`，非法值回退 `'left'`） |
| `.column` | `hideable` | `bool` | `false` | 是否允许在列菜单中切换显隐（需提供 `name`） |
| `.column` | `hidden` | `bool` | `false` | 是否默认隐藏（`data-default-hidden` + `data-column-hidden`，需提供 `name`） |
| `.column` | `pin` | `?string` | `null` | 固定列方向（`'start'` \| `'end'`），固定列不参与重排与列菜单 |
| `.column` | `width` | `?string` | `null` | 注入 `style="width: ..."`（与宿主 `style` 自动拼接） |
| `.cell` | `name` | `?string` | `null` | 与 `.column` 对应的列键，跟随显隐与重排 |
| `.cell` | `align` | `?string` | `null` | 单元格对齐（`'left'` \| `'center'` \| `'right'`） |
| `.cell` | `pin` | `?string` | `null` | 固定列方向（`'start'` \| `'end'`） |
| `.cell` | `numeric` | `bool` | `false` | 等宽数字排版（`font-variant-numeric: tabular-nums`） |
| `.cell` | `truncate` | `bool` | `false` | 单行最大宽 `16rem` 省略号截断 |

#### 其余子组件 Props 摘要
- **`.row`**：`key`（`mixed`，行唯一标识）、`disabled`（`bool`，默认 `false`）、`href`（`?string`，整行点击/回车跳转地址；配合 `wire:navigate` 走 SPA 导航）。
- **`.column-select`**：`pin`（`'start'` \| `'end'`）、`label`（`?string`，默认 `__('ui::ui.table_select_page')`）。
- **`.cell-select`**：`value`（必填，行键）、`disabled`（`bool`）、`pin`（`'start'` \| `'end'`）、`label`（`?string`，默认 `__('ui::ui.table_select_row', ['id' => ...])`）。
- **`.filters`**：`collapsible`（`bool`，默认 `true`）、`defaultCollapsed`（`bool`，默认 `true`）、`clearable`（`bool`，默认 `false`）、`clearAction`（`?string`，默认 `'resetFilters'`；设为空串或 `null` 时改为派发 `clear-filters` 事件）、`activeCount`（`?int`；为 `0` 时禁用清除按钮）、`collapsedActiveCount`（`?int`；`> 0` 且折叠态时在展开按钮上显示徽章）、`variant`（`'default'` \| `'surface'`，经 `ComponentVariant::resolve()` 校验）。
- **`.column-toggle`**：`label`（`?string`，默认 `__('ui::ui.table_columns')`）、`size`（`ComponentSize::CONTROL`，默认 `'sm'`）。
- **`.selection-bar`**：`variant`（`'default'` \| `'inverted'`，经 `ComponentVariant::resolve()` 校验）、`selectAll`（`bool`，默认 `true`）、`selectAllAction`（`?string`，默认 `null`；不传则客户端全选本页，传则绑定 `wire:click`）、`total`（`?int`，配合 `selectAllAction` 在 `selected.length >= total` 时禁用全选按钮）、`clearAction`（`?string`，可选额外绑定 `wire:click`）。
- **`.empty`**：`colspan`（`int`，默认 `999`，下限 `1`）。
- **`.skeleton`**：`rows`（`int`，默认 `5`）、`columns`（`int`，默认 `4`）、`selectable`（`bool`，默认 `false`）。
- **`.footer`**：`paginator`（`mixed`，下发给子组件）、`livewire`（`bool`，默认 `true`）。
- **`.count`**：`format`（`'range'` \| `'total'`，默认 `'range'`）、`total` / `from` / `to`（手动计数覆盖；缺省从 `@aware` 的 `paginator` 自动推断）。
- **`.page-rows`**：`options`（`array`，默认 `[15, 25, 50, 100]`）、`value`（`mixed`，缺省取 `paginator->perPage()`）、`label` / `unit`（前后缀文案，空字符串可隐藏）。
- **`.pagination`**：`navigate`（`bool`）、`pageName`（`?string`）、`onEachSide`（`?int`）、`jumpable`（`bool`）。

### 正交属性契约
- **`variant`（形态变体）**：根节点不支持；`.filters` 支持 `default` \| `surface`；`.selection-bar` 支持 `default` \| `inverted`（非法值均抛 `InvalidArgumentException`）。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：根节点与 `.column-toggle` 支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（根节点默认 `md`，`.column-toggle` 默认 `sm`）；`.page-rows` 自动按根 `size` 降一档映射内部 `<x-ui::select>` 尺寸（`lg` -> `md`、`md` -> `sm`、其余 -> `xs`）。

### 属性拆分与透传规则
- `.column` 在 `sortable="true"` 时，自动将 `wire:click*`、`x-on:click*`、`@click*` 分离透传给内部 `<button data-slot="data-table-sort">`，其余属性留在 `<th>` 上。
- `.row` 自动消费并剔除 `wire:navigate`（转为 `onRowClick(..., true)` 参数），其余属性透传至 `<tr>`。
- `.page-rows` 将全部 `$attributes`（如 `wire:model.live="perPage"`）直接透传给内部 `<x-ui::select>`。
- `.pagination` 将全部 `$attributes` 透传给内部 `<x-ui::pagination>`，并固定传入 `:summary="false"`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 `WithDataTable` Trait 协同
- **多选双向同步**：根节点声明 `x-modelable="selected"`，宿主透传 `wire:model="selected"`（推荐 deferred，避免每次勾选往返服务端）即可与 Alpine `selected` 同步；选中变化时同时派发 `selection-change` 事件。
- **白名单排序（Fail-Closed）**：`WithDataTable::sortableColumns()` 默认返回 `[]`（拒绝一切排序）；宿主覆写白名单后，调用 `sort($column)` 按 `none -> asc -> desc -> none` 三态循环，并自动调用 `resetDataTablePage()` 重置分页。`resolveSort($default, $defaultDirection)` 返回经白名单校验的 `[column, direction]` 元组供查询层使用。
- **筛选计数与分页重置**：覆写 `filterProperties()` 与 `collapsedFilterProperties()` 后，任意筛选属性变更（`updatingWithDataTable`）会自动重置页码并清除 `$selectAllMatching`；`activeFilterCount` / `collapsedFilterCount` / `hasActiveFilters` 为 `#[Computed]` 属性；`resetFilters()` 重置筛选、清空选中并归位第 1 页。
- **URL 同步（默认关闭）**：覆写 `syncUrlState(): bool` 返回 `true` 启用 `queryStringWithDataTable()`，自动同步 `sortBy`、`sortDirection` 与 `perPage`（`history: false`）。
- **DOM 变更追踪（Morph 同步）**：`uiDataTable` 在 `tbody` 上挂载 `MutationObserver({ childList: true })`（微任务节流）与在滚动容器上挂载 `ResizeObserver`，当 Livewire 翻页、筛选或排序刷新行 DOM 时，自动重新扫描本页可选行键（`refreshPageRows()`）、重新应用列顺序与显隐（`applyColumnLayout()`）并刷新固定列阴影状态（`_syncScrollEdges()`）；`destroy()` 时完整注销所有观察器与 `requestAnimationFrame`。

### 核心交互流程
1. **列发现与持久化（`discoverColumns` / `applyColumnLayout`）**：
   - 扫描 `thead th[data-column]`，排除带 `data-pin` 的固定列得到可移动列集合 `columnMeta` 与 `defaultOrder`。
   - 若配置 `persist`，从 `localStorage` 读取 `{ hidden, order }` 并与当前 DOM 列合并（自动剔除失效旧键、追加新增列）。
   - 列重排通过 `syncColumnOrder()` 直接移动 `thead` 与每个非骨架 `tr` 中可移动单元格的 DOM 位置（插入到首个 `data-pin="end"` 单元格之前或行末）；列显隐通过 `syncColumns()` 批量切换 `data-column-hidden`（CSS `display: none`）。
2. **多选与 `Shift` 区间选择**：
   - 点击 `.cell-select` 单元格空白区或复选框触发 `toggleRow(key, shift)`；复选框通过 `captureShift($event)` + `consumeShift()` 保留 `change` 阶段丢失的 `shiftKey` 状态。
   - 按住 `Shift` 点击目标行时，以 `lastSelectedKey` 到当前行在 `pageRowKeys` 中的区间为范围：若目标行原已选中则批量取消该区间，否则批量选中该区间。
   - 表头 `.column-select` 根据 `allPageSelected` / `somePageSelected` 自动同步 `checked` 与 `indeterminate`，点击时仅切换当前页行的选中状态（保留跨页已选项）。
3. **整行点击导航（`onRowClick`）**：
   - 点击或按 `Enter` 时，若事件目标位于交互元素（`a, button, input, select, textarea, label, [role="button"], [role="menuitem"], [role="option"], [data-column-select]`）内则忽略；否则在 `wire:navigate` 存在且 `window.Livewire?.navigate` 可用时执行 SPA 导航，否则回退 `window.location.assign(href)`。
4. **横向滚动边缘阴影**：
   - 监听滚动容器 `scroll.passive`（经 `requestAnimationFrame` 合并），当 `Math.abs(scrollLeft) > 1` 设 `data-scrolled-start`，当 `Math.abs(scrollLeft) < maxX - 1` 设 `data-scrolled-end`，驱动固定列内侧 1px 分隔边框。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `selection-change` | `{ selected: string[] }` | 勾选/取消单行、区间多选、页全选/取消全选、清空选择时 |
| `clear-filters` | — | `.filters` 开启 `clearable` 且 `clearAction` 为空字符串/`null` 时点击清除筛选按钮 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点区域 | 按键 | 行为 |
| --- | --- | --- |
| 窗口全局（存在已选行） | `Escape` | 若未 `defaultPrevented`、焦点不在可编辑控件（`INPUT`/`TEXTAREA`/`SELECT`/`contentEditable`）且当前无打开的 `dialog[open]` / `[popover]:popover-open`，自动清空全部选择 |
| 可排序列头按钮 | `Enter` / `Space` | 触发排序动作（透传的 `wire:click` / `@click`） |
| 列菜单拖拽手柄（`.column-toggle`） | `ArrowUp` / `ArrowDown` | 将当前列在列顺序中前移 / 后移一位，立即持久化并重排表格 |
| 可点击行（`href` 且非禁用） | `Enter` | 触发 `onRowClick` 导航（忽略内部交互子元素） |
| 筛选栏折叠按钮 | `Enter` / `Space` | 展开 / 收起 `collapsed` 高级筛选面板并同步 `aria-expanded` |

### ARIA 与焦点契约
- `.filters` 声明 `role="search"` 与本地化 `aria-label`（`__('ui::ui.table_filters')`）；展开/收起按钮绑定 `aria-expanded`。
- `.column` 声明 `aria-sort="ascending" | "descending" | "none"`（非排序列不输出）。
- `.selection-bar` 声明 `role="region"` 与 `aria-live="polite"`，动态播报已选数量变化。
- `.skeleton` 行声明 `aria-hidden="true"`；根节点加载态声明 `aria-busy="true"`。
- `.column-select` 与 `.cell-select` 自动提供本地化 `aria-label`（可由 `label` prop 覆写）。

### 关键边界场景
- **无可选行时禁用表头全选**：当 `pageRowKeys.length === 0`（如空表或全部行禁用），表头复选框与默认本页全选按钮均自动禁用。
- **最少可见列保护**：`minVisibleColumns`（默认 `1`）防止用户将所有列隐藏为空表；达到阈值时其余可见列的复选框自动禁用。
- **列菜单拖拽防误触**：在列项 `<input type="checkbox">` 上发起 `dragstart` 会立即 `preventDefault()`，避免勾选列时意外触发拖拽。
- **RTL 适配**：固定列位置使用 `inset-inline-start` / `inset-inline-end`，滚动阴影通过 `:dir(rtl)` 自动翻转左右内阴影方向。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，覆盖 `table.css` 并在表格壳内提供卡片外观（`--radius-xl`、`--background-color-surface`、`--ring-color-default`）。
- 关键 **State Attribute**：`data-striped`、`data-sticky-header`、`data-loading`、`data-scrolled-start`、`data-scrolled-end`、`data-selected`、`data-clickable`、`data-disabled`、`data-skeleton`、`data-column-hidden`、`data-pin="start|end"`、`data-sort-state="asc|desc|none"`、`data-dragging`、`data-drag-over="before|after"`。
- 关键 **Theme Token**：
  - 表面与层级：`--background-color-surface`、`--background-color-surface-sunken`、`--background-color-floating`、`--background-color-tooltip`、`--text-color-tooltip`、`z-10`、`--shadow-dialog`
  - 交互与高亮：`--color-primary`、`--background-color-primary-soft`、`--background-color-primary-soft-hover`、`--text-color-primary`、`--background-color-muted`、`--background-color-muted-subtle`、`--border-color-default`、`--border-color-subtle`、`--border-color-strong`
  - 排版与圆角：`--text-sm`、`--text-xs`、`--text-xs`、`--radius-xl`、`9999px (rounded-full)`、`--radius-md`、`--radius-sm`
- 悬浮批量栏采用 `position: sticky; inset-block-end: 1rem` 锚定在表格下方，半透明背景配合 `backdrop-filter: blur(12px) saturate(1.2)`，且通过外层 `pointer-events: none` 保证不遮挡左右两侧点击。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明**：19 个子组件全部通过插槽拼接，无 `:columns` / `:rows` 配置数组。
- [ ] **Fail-Closed 排序安全**：`WithDataTable` 默认禁止一切列排序，必须由宿主显式声明 `sortableColumns()` 白名单。
- [ ] **完整多选与批量栏**：支持单选、页全选（含半选态）、`Shift` 区间选择、`Escape` 清空、`wire:model` 同步与跨页全选扩展点（`selectAllAction`）。
- [ ] **列布局管理**：支持列显隐、拖拽与键盘（`ArrowUp`/`ArrowDown`）重排、`minVisibleColumns` 下限保护与 `localStorage` 持久化。
- [ ] **Morph 生命周期安全**：通过 `MutationObserver` + `ResizeObserver` 自动适配 Livewire 翻页/筛选后的 DOM 更新，销毁时完整释放资源。

### 需要您重点确认的潜在疑问 / 边界行为
1. **客户端 DOM 列重排与 Livewire Morph 就地更新的协同风险**：
   - **当前实现**：`syncColumnOrder()` 直接使用 `insertBefore` / `appendChild` 变更 `<thead>` 与 `<tbody>` 中 `<th>`/`<td>` 的 DOM 顺序。当 Livewire 仅就地 patch 已有行内容（`tbody` 的 `childList` 未变化）时，`MutationObserver`（仅监听 `{ childList: true }`）不会再次触发，且 Morph 对比服务端原始列序与客户端重排列序可能产生错位或短暂闪动。
   - **待确认**：是否需要验证或加固列重排与 Livewire Morph 的兼容（例如通过 `livewire:morph` 钩子或 CSS `order` / 其他机制），还是当前已满足业务场景？
2. **`minVisibleColumns` 的计数基数与固定列默认隐藏边界**：
   - **当前实现**：`isColumnToggleDisabled()` 统计的是 `allColumnKeys`（包含不可隐藏列与 `pin` 固定列）中的可见数；此外，若宿主在 `pin="start|end"` 的固定列上误传 `hidden="true"`，该列会被加入 `defaultHidden` 隐藏掉，但因固定列不在 `columnMeta` 中，用户无法在 `.column-toggle` 菜单中将其重新显示。
   - **待确认**：固定列是否应强制忽略 `hidden` / `hideable` 属性？`minVisibleColumns` 是否预期包含固定列与不可隐藏列？
3. **未使用的 `selectedCountText` 与 `resolvePluralTemplate` 冗余代码**：
   - **当前实现**：`data-table/index.blade.php` 向 JS 传入 `selectedTemplate`，`data-table.js` 实现了 `resolvePluralTemplate` 与 `get selectedCountText()`，但 `selection-bar.blade.php` 实际采用 `table_selected_prefix` + `<span x-text="selected.length">` + `table_selected_suffix` 渲染，未消费 `selectedCountText`。
   - **待确认**：`selectedCountText` 是保留给宿主自定义批量栏通过 Alpine 直接读取的公开 API，还是历史遗留代码？
4. **`Escape` 键清空选择不触发 `selection-bar` 的 `clearAction`**：
   - **当前实现**：点击批量栏“取消选择”按钮时会同时调用 `clearSelection()` 和（若配置了）`wire:click="clearAction"`；但按 `Escape` 触发 `onWindowEscape()` 时仅执行客户端 `clearSelection()`，不会主动触发 `clearAction`。
   - **待确认**：在 deferred `wire:model="selected"` 配合跨页全选（`$selectAllMatching = true`）场景下，按 `Escape` 是否需要派发事件或触发服务端同步？
