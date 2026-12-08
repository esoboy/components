# Table（基础表格）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::table>`（子组件：`.header` · `.body` · `.footer` · `.row` · `.head` · `.cell` · `.caption`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | **Composable Component**（纯结构排版组件，非 **Livewire Form Control**） |
| `@blaze` 策略 | 全部 8 个组件均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯语义化 HTML 表格 + Tailwind CSS v4 样式） |
| 关键源码 | [table/index.blade.php](../../resources/views/components/table/index.blade.php) · [table/row.blade.php](../../resources/views/components/table/row.blade.php) · [table/head.blade.php](../../resources/views/components/table/head.blade.php) · [table/cell.blade.php](../../resources/views/components/table/cell.blade.php) · [table.css](../../assets/css/components/table.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供语义化 HTML 原生表格（`<table>` / `<thead>` / `<tbody>` / `<tfoot>` / `<tr>` / `<th>` / `<td>` / `<caption>`）的组合式封装。
- 自动包裹横向滚动容器（`data-slot="table-container"`），统一表头、行分隔线、悬停态、选中态、合计行（`tfoot`）与复选框对齐的默认视觉样式。

### 明确不负责（与宿主应用的边界）
- 不提供列显隐、排序交互、多选批量操作、工具栏、筛选区、骨架屏或分页集成：此类业务表格能力归属 `<x-ui::data-table>`。
- 不接收 `:columns` / `:rows` 数据数组：所有行列结构与循环完全由 **Host Application** 在 Blade 模板中组合声明（遵循 ADR-0006）。
- 不内置固定表头（sticky header）或固定列（sticky column）逻辑，需要时由宿主通过工具类覆写。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::table>` | 轻量级语义表格原语，仅提供原生 HTML 表格标签与基础样式，零 JS |
| `<x-ui::data-table>` | 面向业务列表的完整数据表体系，含排序、多选、列显隐、工具栏、空态、骨架屏、分页与 `WithDataTable` Trait |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::table>` | `<div data-slot="table-container"><table>` | `table-container` / `table` | 外层横向滚动容器与 `<table>` 根节点 |
| `<x-ui::table.header>` | `<thead>` | `table-header` | 表头分组容器 |
| `<x-ui::table.body>` | `<tbody>` | `table-body` | 表体数据行容器（末行自动去底边框） |
| `<x-ui::table.footer>` | `<tfoot>` | `table-footer` | 表尾合计/汇总行容器（顶边框 + 浅灰底色 + 500 字重） |
| `<x-ui::table.row>` | `<tr>` | `table-row` | 单行容器，支持悬停态与选中态背景 |
| `<x-ui::table.head>` | `<th>` | `table-head` | 表头单元格（`height: 2.5rem`，左对齐，不换行） |
| `<x-ui::table.cell>` | `<td>` | `table-cell` | 数据单元格（`padding: 0.5rem`，垂直居中，不换行） |
| `<x-ui::table.caption>` | `<caption>` | `table-caption` | 表格说明标题（`caption-side: bottom` 位于表格底部） |

### 典型组合结构
```blade
<x-ui::table>
    <x-ui::table.caption>近 7 日订单汇总</x-ui::table.caption>
    <x-ui::table.header>
        <x-ui::table.row>
            <x-ui::table.head>订单号</x-ui::table.head>
            <x-ui::table.head>状态</x-ui::table.head>
            <x-ui::table.head class="text-end">金额</x-ui::table.head>
        </x-ui::table.row>
    </x-ui::table.header>
    <x-ui::table.body>
        <x-ui::table.row data-selected>
            <x-ui::table.cell>ORD-1001</x-ui::table.cell>
            <x-ui::table.cell>已支付</x-ui::table.cell>
            <x-ui::table.cell class="text-end">¥ 299.00</x-ui::table.cell>
        </x-ui::table.row>
    </x-ui::table.body>
    <x-ui::table.footer>
        <x-ui::table.row>
            <x-ui::table.cell colspan="2">合计</x-ui::table.cell>
            <x-ui::table.cell class="text-end">¥ 299.00</x-ui::table.cell>
        </x-ui::table.row>
    </x-ui::table.footer>
</x-ui::table>
```

---

## 3. Props 与正交契约

### Props 清单
全部 8 个组件均未声明任何 `@props(...)`，所有配置均通过原生 HTML 属性与默认插槽传入。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（紧凑/宽松密度可由宿主在单元格上通过 Tailwind padding 工具类调整）。

### 属性透传规则
- `<x-ui::table>`：所有 `$attributes` 均透传至内层 `<table>` 元素（`$attributes->merge(['data-slot' => 'table'])`）；外层 `<div data-slot="table-container">` 不接收任何宿主属性。
- 其余 7 个子组件：所有 `$attributes`（如 `colspan`、`rowspan`、`scope`、`wire:key`、`data-selected`、`class` 等）均直接透传至对应原生表格标签。

---

## 4. 数据流、状态机与核心交互

- **零客户端状态**：组件不包含 Alpine 状态或事件派发，所有交互（行点击、勾选、排序等）完全由 **Host Application** 按需绑定原生或 Livewire 指令（如 `wire:key`、`wire:click`）。
- **视觉状态属性（State Attribute）**：
  - `<x-ui::table.row>` 支持 `data-selected` 或 `data-state="selected"`，触发选中行高亮背景（`--background-color-muted`）。
- **Livewire Morph 协同**：循环渲染 `<x-ui::table.row>` 时，宿主应为每行提供稳定的 `wire:key`；由于全部 8 个模板声明了 `@blaze(fold: true)`，静态表格结构可在编译期折叠以降低渲染开销。

---

## 5. 无障碍与边界条件

### 键盘交互
- 无自定义键盘拦截；内部若放入链接、按钮或复选框，遵循浏览器原生 Tab 键焦点流。

### ARIA 与语义结构
- 使用完整原生 HTML 表格标签体系，屏幕阅读器可直接按行列坐标播报。
- 宿主应按需为 `<x-ui::table.head>` 补充 `scope="col"` / `scope="row"`，并通过 `<x-ui::table.caption>` 或 `aria-label` 提供表格标题。

### 关键边界场景
- **宽表横向滚动**：外层 `[data-slot='table-container']` 设置 `width: 100%; overflow-x: auto;`，窄屏下自动横向滚动而不撑破页面布局。
- **单元格不换行**：`table-head` 与 `table-cell` 默认声明 `white-space: nowrap`；需要多行折行展示长文本时，宿主需显式传入 `class="whitespace-normal"`。
- **复选框对齐适配**：当 `table-head` 或 `table-cell` 的直接子元素包含 `[data-slot='checkbox']` 或 `[role='checkbox']` 时，CSS 通过 `:has()` 自动移除该单元格的 `padding-inline-end`，并将复选框向下偏移 `translateY(2px)` 以与文字基线对齐。
- **RTL 适配**：使用逻辑属性 `border-block-end`、`border-block-start`、`padding-inline`、`padding-inline-end`、`text-align: start`、`margin-block-start`，原生适配从右向左书写方向。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Slot** 钩子：`table-container`、`table`、`table-header`、`table-body`、`table-footer`、`table-row`、`table-head`、`table-cell`、`table-caption`。
- 关键 **Theme Token**：
  - 排版：`--text-sm`、`--text-sm--line-height`
  - 色彩：`--text-color-default`、`--text-color-muted`、`--border-color-default`、`--background-color-muted-subtle`、`--background-color-muted`
  - 动效：`--transition-duration-fast`、`--ease-ui`
- 暗黑模式与状态色隔离：全部颜色均引用语义化 **Theme Token**，不消费 `--status-*`，不受祖先 `data-status` 影响。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **纯组合式原语**：8 个原生 HTML 表格子组件全部 `@blaze(fold: true)`，零 JS、零配置数组。
- [ ] **横向滚动容器内置**：`<x-ui::table>` 自动包裹 `data-slot="table-container"` 处理宽表溢出。
- [ ] **逻辑属性全覆盖**：边框、内边距与对齐全部使用 CSS 逻辑属性，天然支持 RTL。
- [ ] **复选框自动视觉微调**：通过现代 CSS `:has()` 感知直接子复选框，无需额外 class。

### 需要您重点确认的潜在疑问 / 边界行为
1. **表头行也会触发 `:hover` 背景变色**：
   - **当前实现**：`table.css` 中 `[data-slot='table-row']:hover` 未限定仅作用于 `[data-slot='table-body']` 内，因此 `<x-ui::table.header>` 中的 `<x-ui::table.row>` 在鼠标悬停时同样会显示 `--background-color-muted-subtle` 背景。
   - **待确认**：是否应将悬停背景限定为 `[data-slot='table-body'] [data-slot='table-row']:hover`，避免表头行悬停变色？
2. **外层滚动容器 `table-container` 无法接收宿主属性**：
   - **当前实现**：`<x-ui::table>` 将 `$attributes` 全部透传至内层 `<table>`，宿主无法直接为外层 `<div data-slot="table-container">` 添加 `class`（如 `rounded-lg border max-h-96`）。
   - **待确认**：是否维持现状（由宿主再包一层 `<div>` 控制外框），还是需要透传容器属性或提供独立属性？
3. **选中态双属性并存（`data-state="selected"` 与 `data-selected`）**：
   - **当前实现**：`table.css` 同时匹配 `[data-slot='table-row'][data-state='selected']` 与 `[data-slot='table-row'][data-selected]`。
   - **待确认**：为统一全库 **State Attribute** 规范，是否仅保留布尔属性 `data-selected`，还是有意保留 `data-state="selected"` 作为兼容别名？
