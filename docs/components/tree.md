# Tree（树形视图与选择控件）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::tree>`（单标签数据驱动组件，内部复用 `partials/tree-body` 与 `partials/tree-node`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | 递归数据驱动组件（ADR-0006 显式例外）+ **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiTree`（[tree.js](../../assets/js/components/tree.js)），复用 `createHighlightMethods`（[search.js](../../assets/js/core/search.js)）与 `attachStepValidation`（[form.js](../../assets/js/core/form.js)） |
| 关键源码 | [tree.blade.php](../../resources/views/components/tree.blade.php) · [tree-body.blade.php](../../resources/views/partials/tree-body.blade.php) · [tree-node.blade.php](../../resources/views/partials/tree-node.blade.php) · [tree.js](../../assets/js/components/tree.js) · [tree.css](../../assets/css/components/tree.css) · [DataMapper.php](../../src/Support/DataMapper.php) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 内联展示任意深度的递归树形层级数据，支持节点展开/折叠、单选、多选、复选框级联勾选（含父节点半选态 `indeterminate`）与内嵌本地关键词搜索过滤。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 `wire:model*` 双向同步，自动融入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不负责异步懒加载子节点或远程搜索请求：树数据由 **Host Application** 通过 `:options` 传入，数据变更后由 Livewire 重渲染自动同步。
- 不支持拖拽节点重排、行内重命名或自定义节点插槽模板（当前节点统一渲染展开按钮 + 可选复选框 + 文本标签）。
- 不渲染传统 HTTP `<form>` 隐藏域 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::tree>` | 页面内联展开的树形面板（始终可见），适合权限分配、目录导航与侧边分类树 |
| `<x-ui::tree-select>` | 复用同一 `uiTree` 模块与 `tree-body` 模板，但收起为表单触发器 + Popover 下拉浮层 |
| `<x-ui::cascader>` | 多列分栏级联选择器，按路径键值（`flattenTreeByPath`）逐级展开 |

---

## 2. 组合结构与插槽

### 内部结构与公开槽位
| 结构部位 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `tree` | 卡片容器，挂载 `x-data="uiTree(...)"`、`x-modelable="value"` 与键盘监听 |
| 同步数据岛 | `<script type="application/json" x-ref="optionsData">` | — | 存放扁平化节点映射，供 `MutationObserver` 感知 Livewire 更新 `:options` |
| 内嵌搜索框（可选） | `partials.search-box`（`variant="embedded"`） | `search-box` | `searchable="true"` 时渲染，`role="combobox"` |
| 树列表 | `<ul role="tree" x-ref="tree">` | `tree-list` | 树根节点容器，承载 `id` 与表单 ARIA 属性 |
| 节点项 | `<li role="treeitem">` | — | 携带 `wire:key="tree-node-{id}"`、`data-node-id`、`aria-selected`、`aria-expanded` |
| 节点行 | `<div>` | `tree-node-row` | 含展开按钮（`tree-toggle`）或占位符（`tree-spacer`）、可选复选框（`checkbox`）与标签（`tree-label`） |
| 子节点组 | `<ul role="group" x-collapse>` | `tree-children` | 递归子树容器，按 `isExpanded(id)` 折叠展开 |
| 空态提示 | `<div>` | `search-empty` | 无节点（`empty.nodes`）或搜索无匹配（`empty.matches`）时展示 |

### 典型用法示例
```blade
<x-ui::field name="permissions" required>
    <x-ui::field.label>功能权限</x-ui::field.label>
    <x-ui::tree
        wire:model="permissions"
        :options="$permissionTree"
        option-value="id"
        option-label="name"
        checkable
        cascade
        searchable
        default-expand-all
    />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `options` | `iterable` | `[]` | 树形数据源，经 `DataMapper::tree()` 映射（支持嵌套数组、对象/Model、Collection、Enum、标量） |
| `optionValue` | `string` | `'value'` | 节点值字段路径（支持 `data_get` 点语法） |
| `optionLabel` | `string` | `'label'` | 节点展示文案字段路径（缺省回退字符串化 `value`） |
| `optionChildren` | `string` | `'children'` | 子节点集合字段路径 |
| `optionDisabled` | `string` | `'disabled'` | 节点禁用态布尔字段路径 |
| `value` | `mixed` | `null` | 初始选中值（多选/勾选模式缺省 `[]`，单选缺省 `''`） |
| `multiple` | `bool` | `false` | 是否启用多选 |
| `checkable` | `bool` | `false` | 是否显示节点复选框；启用后自动进入多选模式（`$isMultiple = $multiple \|\| $checkable`） |
| `cascade` | `bool` | `true` | `checkable` 模式下是否开启父子级联勾选与祖先半选态（`indeterminate`）计算 |
| `searchable` | `bool` | `false` | 是否在顶部渲染内嵌本地搜索框 |
| `defaultExpandAll` | `bool` | `false` | 是否默认展开全部非叶子节点 |
| `expanded` | `array` | `[]` | 初始展开的节点值列表（当 `defaultExpandAll="true"` 时被全展开覆盖） |
| `size` | `string` | `'md'` | 节点行密度刻度，经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` |
| `emptyText` | `?string` | `null` | 空态自定义文案（无节点默认 `__('ui::ui.empty.nodes')`，搜索无果默认 `__('ui::ui.empty.matches')`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（默认 `md`）。

### 属性拆分与透传规则（`UiAttributes::splitControl`）
- 根节点 `<div data-slot="tree">` 接收：`wire:model*`、`class`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；自动剥离 `COMPOSITE_ROOT_EXCEPT`。
- 内部 `<ul role="tree">` 接收：`id`、`aria-describedby`、`aria-label`、`aria-labelledby`、`aria-invalid`、`aria-required` 与 `aria-multiselectable="true"`（多选时）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`，透传的 `wire:model*` 直接与 Alpine `value` 同步；选中变化或清空时派发 `change` 事件（`detail: { value }`）。
- **Field Context 自动继承**：置于 `<x-ui::field>` 中时自动继承 `id`、`aria-describedby`、`disabled`、`required` 与 `$errors` 校验态；同时接入 `attachStepValidation`，在 `<x-ui::questionnaire>` 中拦截必填空值并将焦点引导至树容器。
- **动态树数据同步（Morph 安全）**：`init()` 在 `<script type="application/json" x-ref="optionsData">` 上挂载 `MutationObserver`，当 Livewire 更新 `:options` 后自动重新解析 `this.nodes`、重算根节点与过滤/选中缓存；若 `defaultExpandAll="true"`，新增分支节点也会自动并入 `expanded`。组件销毁时断开观察器并释放校验钩子。

### 核心交互状态机
1. **选择与级联勾选（`select(id)`）**：
   - 树或目标节点禁用时直接忽略。
   - **单选模式**：将 `value` 设为字符串化的 `id` 并派发 `change`。
   - **多选非级联模式（`multiple` 且非 `checkable && cascade`）**：仅切换当前节点自身加入/移除集合。
   - **复选框级联模式（`checkable && cascade`）**：
     - 向下级联：递归选中或取消所有**非禁用**后代节点（`_descendants(key)`）。
     - 向上同步：沿 `node.parent` 逐级回溯（遇到禁用祖先即停止），若该父节点下所有非禁用直接子节点均已选中则选中父节点，否则取消父节点。
     - 半选态计算（`_selectionState()`）：深度优先遍历缓存每棵子树非禁用后代的 `checked / total`，当 `0 < descChecked < descTotal` 且自身未选中时置 `indeterminate = true`。
2. **本地搜索过滤（`_visibleFilterSet()`）**：
   - 输入非空搜索词 `query` 时，`isExpanded(id)` 强制返回 `true` 以自动展开全部命中路径。
   - 采用大小写不敏感匹配：若节点自身匹配，则该节点及其**全部后代**与**全部祖先路径**均保持可见；若仅后代匹配，则祖先路径保持可见。搜索结果按 `query` 缓存，同时更新 `visibleNodeCount`（为 `0` 时展示空态）。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选中/取消任意节点或调用 `clear()` 时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点区域 | 按键 | 行为 |
| --- | --- | --- |
| 树节点（`role="treeitem"`） | `ArrowDown` / `ArrowUp` | 在所有可见且非禁用的树节点间循环移动焦点 |
| 树节点 | `Home` / `End` | 聚焦首个 / 最后一个可见非禁用树节点 |
| 树节点 | `ArrowRight` | 若有子节点且未展开 -> 展开；若已展开 -> 聚焦其首个可见子节点 |
| 树节点 | `ArrowLeft` | 若有子节点且已展开 -> 折叠；否则 -> 聚焦其父节点 |
| 树节点 | `Enter` / `Space` | 触发当前节点的 `select(id)` |
| 内嵌搜索框 | `ArrowDown` / `ArrowUp` | 循环移动列表高亮（`data-highlighted`） |
| 内嵌搜索框 | `Enter` | 选中当前高亮节点（无高亮则选中首个可见节点） |
| 内嵌搜索框 | `Escape` | 当 `query !== ''` 时清空搜索词并阻止冒泡 |
| 内嵌搜索框 / 树节点（IME 组合态） | 任意键 | 检测到 `isComposing` 时直接放行 |

### ARIA 与焦点契约
- 采用标准 WAI-ARIA TreeView 角色体系：`ul[role="tree"]` -> `li[role="treeitem"]` -> `ul[role="group"]`。
- **Roving Tabindex**：仅当前 `focusedId`（缺省为首个根节点）的 `li[role="treeitem"]` 拥有 `tabindex="0"`，其余节点与内部展开按钮、复选框均为 `tabindex="-1"`，避免 Tab 键在大量节点间逐个停留。
- 展开按钮自动在 `__('ui::ui.expand')` 与 `__('ui::ui.collapse')` 之间切换 `aria-label`。

### 关键边界场景
- **节点值为整型或字符串**：`DataMapper::flattenTree()` 与 `tree.js` 均统一转为字符串比较，兼容数字 ID 与 UUID。
- **超长节点文本**：`data-slot="tree-label"` 自动单行省略（`text-overflow: ellipsis`）。
- **整树禁用 vs 单节点禁用**：整树禁用时根节点挂 `data-disabled`（`opacity: 0.6; pointer-events: none`）且全部节点 `tabindex="-1"`；单节点禁用时仅跳过该节点选择、级联与焦点。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，与 `<x-ui::tree-select>` 共享 `tree.css`。
- 关键 **Slot** 钩子：`tree`、`tree-list`、`tree-children`、`tree-node-row`、`tree-toggle`、`tree-spacer`、`tree-label`、`search-empty`。
- 关键 **Theme Token**：`--radius-xl`、`--radius-md`、`--radius-sm`、`--background-color-surface`、`--text-color-default`、`--text-color-muted`、`--background-color-muted`、`--background-color-muted-hover`、`--color-danger`、`--ring-color-default`、`--ring-color-focus`、`--ring-color-invalid`、`--spacing (h-6..9) {xs,sm,md}`、`--text-sm{,-xs,-sm}`、`--spacing (size-3)`。
- 悬停与键盘高亮互斥：`:where([data-slot='tree-list']:not([data-has-highlight])) [data-slot='tree-node-row']:hover`，配合 `pointermove` 防止双高亮。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **ADR-0006 显式例外**：接受 `:options` 递归数据驱动并通过 `DataMapper::tree()` 标准化（支持数组/对象/Enum/Collection）。
- [ ] **完整表单控件能力**：支持 `wire:model*`、**Field Context** 自动校验与错误态、问卷分步必填校验。
- [ ] **复选框级联与半选态**：`checkable` + `cascade` 自动跳过禁用节点计算上下级联与 `indeterminate`。
- [ ] **WAI-ARIA TreeView 键盘与焦点管理**：完整 Roving Tabindex 与方向键展开/折叠/跳转。

### 需要您重点确认的潜在疑问 / 边界行为
1. **跨分支同名节点 `value` 冲突会被静默吞掉**：
   - **当前实现**：`DataMapper::flattenTree()` 以 `(string) $node['value']` 作为全局键，使用 `$map += self::flattenTree(...)` 合并；如果两个不同分支下存在相同 `value`，后出现的节点会被静默忽略（而 `Cascader` 已使用 `flattenTreeByPath()` 解决此问题）。
   - **待确认**：`Tree` 是否明确要求全树 `value` 全局唯一（文档注明即可），还是需要检测冲突？
2. **首屏 `$flat` 数据在 HTML 中序列化了两次**：
   - **当前实现**：`tree.blade.php` 既在 `x-data="uiTree({{ $config }})"` 的 `nodes` 字段中输出了 `$flat`，又在 `<script type="application/json" x-ref="optionsData">` 中输出了同一份 `$flat`。大树（数百上千节点）下会显著增加首屏 HTML 体积。
   - **待确认**：是否可以让 `uiTree` 首屏直接从 `$refs.optionsData` 读取，移除 `config.nodes` 重复序列化？
3. **`checkable="true"` 强制开启多选**：
   - **当前实现**：`$isMultiple = (bool) $multiple || (bool) $checkable`，即使显式传入 `:multiple="false" checkable` 也会进入多选数组模式。
   - **待确认**：复选框树是否设计上仅用于多选（符合常规认知），无需单选复选框模式？
4. **RTL 模式下 `ArrowLeft` / `ArrowRight` 方向未翻转**：
   - **当前实现**：`tree.css` 已对 `[data-slot='tree-toggle']:dir(rtl)` 做了箭头图标 180° 翻转，但 `tree.js` 的 `onKeydown` 仍固定以 `ArrowRight` 展开、`ArrowLeft` 折叠。
   - **待确认**：RTL 环境下是否需要同步反转左右方向键的展开/折叠语义？
