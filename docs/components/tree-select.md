# TreeSelect（树形选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::tree-select>` |
| 分类 | 选择器与日期时间 |
| 组件形态 | 数据驱动层级选择器（[ADR-0006](../adr/0006-composable-slots-first.md) 显式例外；支持可选 `x-slot:trigger`）+ **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiTree`（[tree.js](../../assets/js/components/tree.js)，`popover: true`），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [tree-select.blade.php](../../resources/views/components/tree-select.blade.php) · [tree-body.blade.php](../../resources/views/partials/tree-body.blade.php) · [tree-node.blade.php](../../resources/views/partials/tree-node.blade.php) · [DataMapper.php](../../src/Support/DataMapper.php) · [tree.css](../../assets/css/components/tree.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供触发器 + Top Layer Popover 弹出式树形选择器，支持任意深度缩进折叠树、单选、多选、复选框模式（`checkable`）与父子级联勾选/半选态（`indeterminate`）、本地搜索过滤（自动展开命中分支）及一键清除。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步节点 ID（单选为字符串，多选/复选为数组），并自动融入 **Field Context** 与 `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不承担页面常驻内联树展示：需要直接平铺在页面中的树形列表请使用 `<x-ui::tree>`（共用同一套 `uiTree` 与 `tree-body`）。
- 不支持节点拖拽排序、异步远程懒加载子节点或自定义节点操作插槽。
- 不支持跨分支重复节点 `value`：底层使用 `DataMapper::flattenTree()` 按单节点 `value` 建索引，同一棵树内节点 `value` 必须全局唯一（若存在跨分支重名键，请改用 `<x-ui::cascader>`）。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::tree-select>` | 表单触发器 + 弹出缩进树，支持单选/多选/复选框父子级联勾选，绑定节点 ID 或 ID 数组 |
| `<x-ui::tree>` | 页面内联常驻树形控件，无触发器与弹出层 |
| `<x-ui::cascader>` | 横向多列级联面板，仅单选，绑定完整路径数组 |

---

## 2. 组合结构与插槽

### 内部结构与插槽
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::tree-select>` | `<div>` | `tree-select` | 根节点，挂载 `x-data="uiTree({ ..., popover: true })"` 与 `x-modelable="value"` |
| 数据同步脚本（内部） | `<script type="application/json" x-ref="optionsData">` | — | 序列化扁平节点表，供 Livewire Morph 后客户端动态刷新 |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `picker-trigger` + `data-custom-trigger` | 宿主自定义触发器容器 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 清除按钮 + 下拉箭头 | `picker-trigger` / `picker-trigger-button` / `picker-value` / `select-clear` | 显示选中节点标签（多选以 `ui::ui.list_separator` 拼接）或占位文案 |
| 弹出面板（内部） | `<div popover="auto" wire:ignore.self>` | `tree-select-content` | Top Layer 浮层（最小宽 `max(16rem, var(--anchor-width))`，最大高 `20rem`），内嵌 `partials.tree-body` |
| 树列表与递归节点（内部） | `<ul role="tree">` + 递归 `<li role="treeitem">` | `tree-list` / `tree-node-row` / `tree-toggle` / `tree-spacer` / `tree-label` / `tree-children` / `search-empty` | 折叠箭头、可选 `<input type="checkbox">`、节点文本与 `x-collapse` 子树容器 |

### 典型用法示例
```blade
<x-ui::field name="departmentIds" required>
    <x-ui::field.label>可见部门</x-ui::field.label>
    <x-ui::tree-select
        wire:model="departmentIds"
        :options="$departments"
        option-value="id"
        option-label="name"
        checkable
        searchable
        clearable
        default-expand-all
    />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `options` | `iterable` | `[]` | 经 `DataMapper::tree()` 映射 | 树形节点数据源（节点 `value` 需全局唯一） |
| `optionValue` | `string` | `'value'` | 支持 `data_get()` 点语法 | 节点 ID 字段名 |
| `optionLabel` | `string` | `'label'` | 支持 `data_get()` 点语法；缺失回退 `value` | 节点文本字段名 |
| `optionChildren` | `string` | `'children'` | 支持 `data_get()` 点语法 | 子节点数组字段名 |
| `optionDisabled` | `string` | `'disabled'` | 布尔强转 | 节点禁用标志字段名 |
| `value` | `string\|array\|null` | `null` | 多选/复选模式归一化为 `string[]`，单选归一化为 `string`（空为 `''`） | 初始选中值 |
| `multiple` | `bool` | `false` | 布尔强转 | 是否开启多选（不显示复选框，独立勾选各节点） |
| `checkable` | `bool` | `false` | 布尔强转；为 `true` 时自动强制进入多选模式 | 是否为每个节点渲染复选框 |
| `cascade` | `bool` | `true` | 布尔强转；仅在 `checkable="true"` 时生效 | 勾选/取消是否联动所有未禁用后代与祖先状态（含半选 `indeterminate`） |
| `searchable` | `bool` | `false` | 布尔强转 | 是否在面板顶部显示内嵌搜索框 |
| `clearable` | `bool` | `false` | 布尔强转 | 有选中值时在默认触发器右侧显示一键清除按钮 |
| `defaultExpandAll` | `bool` | `false` | 布尔强转 | 初始及动态刷新节点后是否默认展开全部分支 |
| `expanded` | `array<string\|int>` | `[]` | 归一化为字符串数组 | 初始展开的分支节点 ID 列表（`defaultExpandAll="false"` 时生效） |
| `placeholder` | `?string` | `null` | — | 空选占位文案，默认读取翻译 `__('ui::ui.select')` |
| `emptyText` | `?string` | `null` | — | 空树或无搜索结果时的空态文案，默认分别读取 `ui::ui.empty.nodes` / `ui::ui.empty.matches` |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制触发器高度、字号与圆角 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="tree-select"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点通过 `x-modelable="value"` 同步单选字符串或多选数组；变更时派发 `change`（`detail: { value }`）。内部复选框挂 `x-on:change.stop` 隔离原生冒泡。
- **Morph 保护与动态节点同步**：弹出面板挂 `wire:ignore.self`；展开期间监听 `<script x-ref="optionsData">` 的 `MutationObserver`（及 `open`/`value` 变更时主动比对），实时同步 `this.nodes` 并清空选中态与过滤缓存。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文；`attachStepValidation` 以 `!this.hasSelection` 判定为空，失败聚焦 `$refs.trigger`。

### 选择、级联与过滤算法
1. **单选模式（`!multiple && !checkable`）**：点击任意非禁用节点行（点击折叠箭头按钮会 `.stop` 阻止触发选中），设置 `value = key`，关闭面板并归还焦点，派发 `change`。
2. **多选与复选级联模式（`multiple || checkable`）**：
   - 点击节点行或复选框切换选中，**保持面板打开**。
   - 当 `checkable && cascade` 时：
     - **向下联动**：选中或取消时同步操作所有非禁用后代节点（跳过禁用节点）。
     - **向上冒泡**：沿 `parent` 链逐级检查每个非禁用祖先的“所有未禁用直接子节点”是否全部选中；全选则勾选该祖先，否则取消勾选该祖先。
     - **半选态（`indeterminate`）**：带缓存递归统计每个节点的未禁用后代总数与已选数，若 `0 < descChecked < descTotal && !selected.has(id)`，通过 `x-effect` 将复选框 DOM 的 `indeterminate` 置为 `true`。
3. **树形本地搜索（`searchable="true"`）**：
   - 一次深度遍历构建可见集合（带缓存）：若某节点 `label` 命中多词 AND 搜索，则**该节点、其全部祖先链及其全部后代**均保持可见。
   - 搜索词非空时 `isExpanded(id)` 恒返回 `true`，自动展开所有分支展示命中结果；关闭面板时自动清空 `query` 并恢复原先的 `expanded` 状态。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选中/取消节点或点击清除按钮时 |
| `ui-open` | — | 树形弹窗打开完成时 |
| `ui-close` | — | 树形弹窗关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 打开树形面板（有搜索框聚焦搜索框，否则聚焦首个可见可用树节点） |
| 内嵌搜索框（打开态） | `ArrowDown` / `ArrowUp` | 循环移动树节点高亮（`data-highlighted`）并更新 `aria-activedescendant` |
| 内嵌搜索框（打开态） | `Enter` | 选中/切换当前高亮节点 |
| 内嵌搜索框（打开态） | `Escape` | 关闭面板并归还焦点至触发器 |
| 树节点（`role="treeitem"`） | `ArrowDown` / `ArrowUp` / `Home` / `End` | 在当前展开可见且未禁用的树节点间循环或跳至首尾 |
| 树节点（`role="treeitem"`） | `ArrowRight` | 若为折叠分支则展开；若已展开则聚焦首个子节点 |
| 树节点（`role="treeitem"`） | `ArrowLeft` | 若为展开分支则折叠；否则聚焦其父节点 |
| 树节点（`role="treeitem"`） | `Enter` / `Space` | 选中或切换当前节点 |
| 面板任意位置 | `Escape` | 关闭面板并归还焦点至触发器 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="tree"` 与动态 `aria-expanded`。
- 树容器声明 `role="tree"`（多选时附 `aria-multiselectable="true"`）；节点声明 `role="treeitem"`、Roving `tabindex`、`aria-selected`、分支节点 `aria-expanded`、禁用节点 `aria-disabled="true"`；子树容器声明 `role="group"`。
- 折叠箭头按钮与复选框均置 `tabindex="-1"`，避免打断 `role="treeitem"` 的键盘焦点流。

### 关键边界场景
- **展开/收起过渡**：子树 `<ul data-slot="tree-children">` 使用 Alpine `x-collapse` 平滑展开折叠；折叠箭头 `tree-toggle` 旋转 `90deg`（RTL 下未展开为 `180deg`）。
- **防环路保护**：`_selectionState()` 与 `_visibleFilterSet()` 均维护 `visited` 集合，防止异常数据造成无限递归。

---

## 6. 样式与主题契约

- 触发器复用 `base.css` 表单控件表面；面板复用原生 `[popover]` 表面；树体完整复用 `tree.css`。
- 关键 `data-slot` 钩子：`tree-select`、`tree-select-content`、`tree-list`、`tree-children`、`tree-node-row`、`tree-toggle`、`tree-spacer`、`tree-label`。
- 选中行 `[data-slot='tree-node-row'][data-selected]` 消费 `--background-color-muted-hover` 与加粗字重；悬停与键盘高亮通过 `:where([data-slot='tree-list']:not([data-has-highlight]))` 互斥。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **完整 WAI-ARIA TreeView 键盘支持**：上下/首尾移动、`ArrowRight` 展开/下钻、`ArrowLeft` 折叠/回溯父级、`Enter`/`Space` 选择。
- [ ] **复选框三态级联**：`checkable` + `cascade` 自动计算全选、取消与半选（`indeterminate`），并安全跳过禁用节点。
- [ ] **搜索自动展开命中链路**：保留匹配节点的祖先链与后代，清空搜索或关闭面板后恢复原展开态。
- [ ] **Livewire 动态节点同步**：通过 `<script x-ref="optionsData">` + 展开期 `MutationObserver` 热更新节点。

### 需要您重点确认的潜在疑问 / 边界行为
1. **节点 `value` 跨分支重复时会静默覆盖**：
   - **当前实现**：`tree-select` 使用 `DataMapper::flattenTree($mapped)` 以单节点 `(string) $node['value']` 为键；若不同父节点下存在相同 `value`，先出现的节点会在索引表中保留、后出现的节点会被 PHP 数组 `+` 运算符静默忽略。
   - **待确认**：明确要求节点 `value` 全局唯一（仅在文档约束即可），还是需要报错/改用路径键？
2. **`size` Prop 不影响弹出面板内树节点的行高与字号**：
   - **当前实现**：`tree.css` 的尺寸变体选择器写的是 `[data-slot='tree'][data-size='xs|sm|lg'] [data-slot='tree-node-row']`，仅命中内联 `<x-ui::tree>`，不命中 `<x-ui::tree-select>`（其根节点为 `data-slot="tree-select"`）。因此 `tree-select` 的 `size` 仅改变触发器尺寸，面板内树节点始终为默认 `md` 行高。
   - **待确认**：这是有意保持弹层树行高一致，还是希望 `tree-select` 的 `size` 也联动面板内树节点密度？
3. **首屏 SSR 触发器文本恒为占位文案（与 `Cascader` / `DatePicker` 共性）**：
   - **当前实现**：`'initialText' => $placeholderText`，传入初始 `:value` 时首屏会先渲染占位文本再水合为已选节点名。
   - **待确认**：是否应在 Blade 侧预渲染初始选中标签？
4. **搜索框（`role="combobox"`）未绑定 `aria-controls` 至 `ul[role="tree"]`**：
   - **当前实现**：`partials.tree-body` 渲染搜索框时未传 `ariaControls`，且 `tree-select` 未给 `tree-list` 分配 `id`。
   - **待确认**：是否需要通过 `x-id` 补齐 `aria-controls` 关联？
