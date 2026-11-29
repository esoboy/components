# 组合式插槽优先与结构化数据组件的明确边界

列表与选项类组件（如 `Select`、`Combobox`、`Command`、`Mentions`、`IconSelect`、`RadioGroup`、`ToggleGroup`、`Tabs`、`Accordion`、`Steps`、`Timeline`、`Carousel`、`Questionnaire`、`Table`）一律采用 Blade 子组件组合（由宿主应用通过 `@foreach` 渲染选项），不提供 `:options` 数组快捷传参，以保证模板自由度、DOM 可预测性与 Livewire 4 重绘的自然衔接。对于 `Combobox`、`Select` 与 `IconSelect`，搜索默认支持小列表本地 0 延迟过滤，声明 `remote` 或由宿主接管搜索事件时交由应用侧按输入词筛选重绘（`IconSelect` 配合 PHP 侧 `Icons::search()` 检索 Lucide 图标，避免首屏渲染上千个 SVG；`Combobox` 在 Blade 渲染全部候选项，仅多选已选芯片由 Alpine 动态增删）。

仅 `Cascader`、`Tree`、`TreeSelect`、`Transfer`、`DataTable`、`MediaPreview` 六类因任意深度递归拓扑、双栏归属切换、列配置联动或多文件媒体切换而适合接收结构化数据集合。前四类统一使用 `:options` 与 `option-value`、`option-label`、`option-children`、`option-disabled` 字段映射（`Cascader` 逐列选项由 Blade 渲染，仅扁平搜索结果列表由 Alpine 客户端派生）；`DataTable` 接受 `:columns` 与数组/Collection/Laravel 分页器 `:rows`，并支持在默认插槽中使用组合式 `<x-ui::data-table.row>` 与 `<x-ui::data-table.cell>` 以及 `$toolbar`/`$bulkActions`/`$empty`/`$footer` 具名插槽；`MediaPreview` 接受 `:items`（或 `src`），并由 Blade 根据文件数据类型或扩展名直接渲染 `<img>`/`<video>`/`<audio>` 节点，仅将媒体数量透传给 Alpine 以管理切换、缩放与原生 `<dialog>` 生命周期。

全库所有组件的 trigger 容器与弹层关闭/动作包装器（`dialog.close`、`drawer.close`、`sheet.close`、`alert-dialog.action/cancel`、`toast.close`）统一使用 `<div>`（禁止以 `<button>` 或 `<span>` 包裹宿主内容），触发器内部放何种交互元素由宿主应用决定；选择器与日期时间控件同步提供可选 `<x-slot:trigger>`，默认触发区内的清除按钮使用独立可键盘聚焦 `<button type="button" data-slot="select-clear">`（禁止 `tabindex="-1"`）。
