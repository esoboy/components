# Cascader（级联选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::cascader>` |
| 分类 | 选择器与日期时间 |
| 组件形态 | 数据驱动层级选择器（[ADR-0006](../adr/0006-composable-slots-first.md) 显式例外；支持可选 `x-slot:trigger`）+ **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiCascader`（[cascader.js](../../assets/js/components/cascader.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [cascader.blade.php](../../resources/views/components/cascader.blade.php) · [DataMapper.php](../../src/Support/DataMapper.php) · [picker-trigger.blade.php](../../resources/views/partials/picker-trigger.blade.php) · [cascader.js](../../assets/js/components/cascader.js) · [cascader.css](../../assets/css/components/cascader.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 面向任意深度递归层级数据（如省/市/区、多级分类），提供多列逐级展开的级联路径选择器，支持按全路径本地搜索、任意层级即时选中（`change-on-select`）、自定义路径分隔符与一键清除。
- 作为 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步路径数组（`list<string>`），并自动融入 **Field Context** 与 `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不支持多选路径（`multiple`）：每次仅选中单条层级路径；需要多选树节点时使用 `<x-ui::tree-select>`。
- 不内置异步懒加载子级请求：节点树由 **Host Application** 通过 `:options` 传入（支持 Livewire 动态更新 `:options` 并由组件自动同步）。
- 不支持手动组合 `<x-ui::cascader.option>` 子组件：任意深度多列级联结构属于 ADR-0006 明确允许的数据驱动例外。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::cascader>` | 横向多列级联展开，绑定完整路径数组 `['zhejiang', 'hangzhou', 'xihu']`，支持跨分支同名节点值不冲突 |
| `<x-ui::tree-select>` | 纵向缩进折叠树，绑定单个节点 ID 或 ID 数组，支持复选框父子级联勾选 |
| `<x-ui::select>` | 单层或单级分组下拉列表（组合式声明） |

---

## 2. 组合结构与插槽

### 内部结构与插槽
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::cascader>` | `<div>` | `cascader` | 根节点，挂载 `x-data="uiCascader(...)"` 与 `x-modelable="value"` |
| 数据同步脚本（内部） | `<script type="application/json" x-ref="optionsData">` | — | 序列化按全路径索引的扁平节点表，供 Livewire Morph 后客户端动态刷新 |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `picker-trigger` + `data-custom-trigger` | 宿主自定义触发器容器 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 清除按钮 + 下拉箭头 | `picker-trigger` / `picker-trigger-button` / `picker-value` / `select-clear` | 显示以 `separator` 拼接的完整路径标签或占位文案 |
| 弹出面板（内部） | `<div popover="auto" wire:ignore.self>` | `cascader-content` | Top Layer 浮层，含可选内嵌 `search-box`、搜索结果列表或横向多列面板 |
| 搜索结果列表（`searchable`） | `<div role="listbox">` | `cascader-results` / `cascader-result` / `search-empty` | 搜索词非空时替代多列展示，列出匹配的完整路径 |
| 多列级联区（内部） | `<div>` 内含按深度分组的列与菜单 | `cascader-columns` / `cascader-column` / `cascader-menu` / `cascader-option` | 服务端按深度预渲染各列，客户端按 `activePath` 动态显隐对应子列 |

### 典型用法示例
```blade
<x-ui::field name="region" required>
    <x-ui::field.label>所在地区</x-ui::field.label>
    <x-ui::cascader
        wire:model="region"
        :options="$regions"
        option-value="code"
        option-label="name"
        searchable
        clearable
    />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `options` | `iterable` | `[]` | 经 `DataMapper::tree()` 映射（支持数组、对象、Eloquent/Collection、枚举、标量） | 递归层级节点数据源 |
| `optionValue` | `string` | `'value'` | 支持 `data_get()` 点语法路径 | 节点值字段名 |
| `optionLabel` | `string` | `'label'` | 支持 `data_get()` 点语法；缺失时回退为 `value` | 节点显示文本字段名 |
| `optionChildren` | `string` | `'children'` | 支持 `data_get()` 点语法；非可迭代视为空子节点 | 子节点数组字段名 |
| `optionDisabled` | `string` | `'disabled'` | 布尔强转 | 节点禁用标志字段名 |
| `value` | `array\|string\|null` | `[]` | 非数组标量值自动包装为 `[(string) $value]` | 初始选中路径数组 |
| `changeOnSelect` | `bool` | `false` | 布尔强转 | 为 `true` 时点击任意非叶子分支节点即刻更新 `value`；为 `false` 时仅选中叶子节点才更新 |
| `searchable` | `bool` | `false` | 布尔强转 | 是否在面板顶部显示内嵌搜索框以按完整路径过滤 |
| `separator` | `string` | `' / '` | 字符串强转 | 触发器与搜索结果中拼接路径标签的分隔符 |
| `clearable` | `bool` | `false` | 布尔强转 | 有选中路径时在默认触发器右侧显示一键清除按钮 |
| `placeholder` | `?string` | `null` | — | 空选占位文案，默认读取翻译 `__('ui::ui.select')` |
| `emptyText` | `?string` | `null` | — | 空选项或无搜索匹配时的空态文案，默认分别读取 `ui::ui.empty.options` / `ui::ui.empty.matches` |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制触发器高度、字号与圆角 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="cascader"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点通过 `x-modelable="value"` 同步路径数组 `string[]`；选中路径或清除时派发 `change`（`detail: { value }`）。外部修改 `value` 时自动同步 `activePath` 并回显路径文案。
- **跨分支防冲突索引（`DataMapper::flattenTreeByPath`）**：节点表以控制字符 `\u{001F}` 连接的完整路径作为键（如 `"cn\u{001F}other"` vs `"us\u{001F}other"`），彻底避免不同分支下存在相同子值时的查找冲突。
- **Morph 保护与动态选项同步**：浮层面板挂 `wire:ignore.self`；当宿主 Livewire 更新 `:options` 时，Blade 重渲染 `<script type="application/json" x-ref="optionsData">`，`MutationObserver` 仅在面板打开期间监听其变更（并在打开面板或 `value` 变化时主动比对），实时刷新 `this.nodes` 而不丢失客户端状态。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文；`attachStepValidation` 以 `!this.hasSelection`（`value.length === 0`）判定为空，失败聚焦 `$refs.trigger`。

### 多列展开与搜索状态机
1. **点击列选项（`pick(depth, val, hasChildren, disabled)`）**：
   - 截断并追加生成 `nextPath = [...activePath.slice(0, depth), String(val)]`，更新 `activePath`（自动显隐下一级子列）。
   - 若为叶子节点（`!hasChildren`）：写入 `value = [...nextPath]`，派发 `change`，关闭面板并将焦点归还触发器。
   - 若为分支节点（`hasChildren`）：仅当 `changeOnSelect === true` 时写入 `value` 并派发 `change`，**始终保持面板打开**以便继续下钻。
2. **路径搜索（`searchable="true"`）**：
   - `query` 非空时 `isSearching === true`，隐藏 `cascader-columns`、展示 `cascader-results`。
   - 遍历 `this.nodes`：若 `!changeOnSelect` 则过滤掉分支节点；按 `labels.join(separator)` 执行多词 AND 模糊匹配；若路径上任一祖先节点为 `disabled`，该搜索结果同样标记 `disabled`。
   - 点选搜索结果调用 `pickPath(path)`，直接同步 `activePath` 与 `value`，派发 `change` 并关闭面板。
3. **关闭面板**：通过 `close()` 或点击外部/按 `Escape` 关闭时清空 `query`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选中叶子节点、`changeOnSelect` 选中分支节点、选中搜索结果或点击清除按钮时 |
| `ui-open` | — | 级联面板打开完成时 |
| `ui-close` | — | 级联面板关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 打开级联面板（有搜索框聚焦搜索框，否则聚焦首列首个可用选项） |
| 内嵌搜索框（搜索态） | `ArrowDown` / `ArrowUp` | 循环移动搜索结果高亮（`data-highlighted`）并更新 `aria-activedescendant` |
| 内嵌搜索框（搜索态） | `Enter` | 选中当前高亮（或首条）搜索结果 |
| 内嵌搜索框 | `Escape` | 关闭面板并归还焦点至触发器 |
| 多列选项（非搜索态） | `ArrowDown` / `ArrowUp` / `Home` / `End` | 在当前列可见可用选项内循环或跳至首尾 |
| 多列选项（非搜索态） | `ArrowRight` | 若右侧下一列已展开可见，将焦点移至下一列首个可用选项 |
| 多列选项（非搜索态） | `ArrowLeft` | 将焦点移回上一列的 `[data-active]`（或首个可用）选项 |
| 多列选项（非搜索态） | `Enter` / `Space` | 触发原生按钮点击（展开下级或确认选中） |
| 面板任意位置 | `Escape` | 关闭面板并归还焦点至触发器 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="listbox"` 与动态 `aria-expanded`。
- 每一列菜单组与搜索结果区均声明 `role="listbox"`，选项声明 `role="option"` 与动态 `aria-selected`。
- 禁用态：根节点、触发器挂 `data-disabled`，禁用选项输出原生 `disabled`；搜索结果同时继承祖先节点的禁用状态。

### 关键边界场景
- **RTL 方向适配**：`[data-slot='cascader-option']:dir(rtl) svg` 自动水平镜像 `chevron-right` 箭头。
- **超深层级横向滚动**：`cascader-columns` 支持水平滚动（`overflow-x: auto; overscroll-behavior-x: contain`），每列最小宽 `10rem`、最大高 `16rem` 内垂直滚动。
- **未命中 `nodes` 的初始值**：若 `value` 中的某段未在当前 `options` 中找到，`displayLabel` 逐段回退显示原始 ID 字符串。

---

## 6. 样式与主题契约

- 触发器复用 `base.css` 表单控件表面，面板复用原生 `[popover]` 表面。
- 关键 `data-slot` 钩子：`cascader`、`cascader-content`、`cascader-columns`、`cascader-column`、`cascader-menu`、`cascader-option`、`cascader-results`、`cascader-result`。
- 状态视觉区分：`[data-active]`（当前展开路径，消费 `--background-color-muted` 加粗）与 `[data-selected]`（已提交选中路径，消费 `--text-color-primary` 加粗）语义分离。
- 搜索结果悬停与键盘高亮通过 `[data-slot='cascader-results']:not([data-has-highlight])` 互斥。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **全路径键防冲突**：使用 `DataMapper::flattenTreeByPath`（`\u{001F}` 分隔），跨分支相同节点值互不覆盖。
- [ ] **`change-on-select` 双模式**：默认仅叶子节点提交值并关闭；开启后点击分支节点即时提交并保持展开以便继续下钻。
- [ ] **搜索结果继承祖先禁用态**：分支节点禁用时，其所有后代在搜索结果中自动禁用。
- [ ] **Livewire 动态选项同步**：通过 `<script x-ref="optionsData">` + 展开期 `MutationObserver` 热更新节点表。

### 需要您重点确认的潜在疑问 / 边界行为
1. **首屏 SSR 触发器文本恒为占位文案**：
   - **当前实现**：`cascader.blade.php` 传给 `picker-trigger` 的 `'initialText' => $placeholderText`，未根据初始 `$value` 与 `$flat` 预渲染路径文本，首屏可能存在从占位文案到路径文本的水合闪动。
   - **待确认**：是否应在 Blade 侧用 `$flat` 预计算 `initialText`？
2. **键盘 `ArrowRight` 不会自动展开未展开的子列**：
   - **当前实现**：在列选项上按 `ArrowRight` 时，仅当右侧子列已经处于可见状态（`nextCol.offsetParent !== null`）才会移入焦点；用户必须先按 `Enter`/`Space` 点击该分支，再按 `ArrowRight` 进入子列。
   - **待确认**：是否期望在带子级的选项上按 `ArrowRight` 自动展开子列并聚焦其首项？
3. **搜索框（`role="combobox"`）未绑定 `aria-controls` 至 `cascader-results`**：
   - **当前实现**：`cascader.blade.php` 引入 `partials.search-box` 时未传入 `ariaControls`，搜索框虽动态写入 `aria-activedescendant`，但缺少 `aria-controls` 关联。
   - **待确认**：是否需要通过 `x-id` 为 `cascader-results` 补充 `id` 与 `aria-controls`？
