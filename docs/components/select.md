# Select（下拉选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::select>`（子组件：`.group` · `.label` · `.option` · `.separator`） |
| 分类 | 选择器与日期时间 |
| 组件形态 | **Composable Component** + **Livewire Form Control** |
| `@blaze` 策略 | 根组件与 `.option`：`@blaze`；`.group` / `.label` / `.separator`：`@blaze(fold: true)` |
| Alpine 模块 | `uiSelect`（[select.js](../../assets/js/components/select.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）与 `uiSelection`（[selection.js](../../assets/js/core/selection.js)） |
| 关键源码 | [select/index.blade.php](../../resources/views/components/select/index.blade.php) · [select/option.blade.php](../../resources/views/components/select/option.blade.php) · [picker-trigger.blade.php](../../resources/views/partials/picker-trigger.blade.php) · [search-box.blade.php](../../resources/views/partials/search-box.blade.php) · [select.css](../../assets/css/components/select.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供基于原生 Popover API（`popover="auto"`）的组合式下拉选择器，支持单选、多选、面板内嵌本地过滤、远程搜索事件通知、一键清除、分组与分隔线自动折叠。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并自动融入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不接受 `:options` 数组快捷传参：所有选项、分组、分隔线与权限条件均由 **Host Application** 在默认插槽中通过子组件声明（遵循 ADR-0006）。
- 不负责远程数据请求或分页查询：`remote="true"` 时仅负责防抖派发 `search` 事件，数据拉取与选项列表重渲染完全归属宿主 Livewire 组件（遵循 ADR-0001）。
- 不支持自由输入创建新选项，也不在触发框内渲染多选标签芯片（Chips）：多选结果在触发器内以本地化分隔符（`ui::ui.list_separator`）拼接为单行摘要文本。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::select>` | 按钮式触发器 + 下拉面板（搜索框可选内嵌在面板顶部）；多选显示文本摘要 |
| `<x-ui::combobox>` | 输入框式触发器（搜索框与多选芯片/溢出 `+N` 徽章直接位于触发器内） |
| `<x-ui::native-select>` | 原生 `<select>` 封装，无自定义浮层与搜索，依赖系统原生弹层 |
| `<x-ui::icon-select>` | 图标网格选择器（复用 `uiSelect`，但面板采用网格布局并在触发器预览选中 SVG 图标） |
| `<x-ui::tree-select>` / `<x-ui::cascader>` | 面向任意深度递归层级数据的结构化选择器（ADR-0006 显式例外） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::select>` | `<div>` | `select` | 根节点，挂载 `x-data="uiSelect(...)"` 与 `x-modelable="value"` |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `select-trigger` + `data-custom-trigger` | 宿主自定义触发器容器，避免嵌套 `<button>` 冲突 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 操作区 | `select-trigger` / `picker-trigger-button` / `select-value` / `select-actions` / `select-clear` | 标准表单控件触发器，含占位/已选摘要、可选清除按钮与下拉箭头 |
| 弹出面板（内部） | `<div popover="auto" wire:ignore.self>` | `select-content` / `select-list` / `select-empty` | Top Layer 下拉浮层，含可选内嵌 `search-box`、`role="listbox"` 列表与空态提示 |
| `<x-ui::select.group>` | `<div role="group">` | `select-group` | 选项分组容器；过滤后若无可见选项自动隐藏（`data-hidden`） |
| `<x-ui::select.label>` | `<div>` | `select-group-label` | 分组标题文本 |
| `<x-ui::select.option>` | `<button type="button" role="option">` | `select-option` | 单个可选项，选中时展示末尾勾选图标 |
| `<x-ui::select.separator>` | `<div role="separator">` | `select-separator` | 分隔线；过滤后若位于首尾或连续重复则自动隐藏（`data-hidden`） |

### 典型组合结构
```blade
<x-ui::field name="role" required>
    <x-ui::field.label>角色</x-ui::field.label>
    <x-ui::select wire:model="role" searchable clearable>
        <x-ui::select.group>
            <x-ui::select.label>核心权限</x-ui::select.label>
            <x-ui::select.option value="admin" keywords="guanliyuan">管理员</x-ui::select.option>
            <x-ui::select.option value="editor">编辑</x-ui::select.option>
        </x-ui::select.group>
        <x-ui::select.separator />
        <x-ui::select.option value="guest" disabled>访客</x-ui::select.option>
    </x-ui::select>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### `<x-ui::select>` Props 清单

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `size` | `string` | `'md'` | 控件尺寸，经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` |
| `value` | `mixed` | `null` | 初始值（未绑定 `wire:model*` 或首屏初始化时使用；`multiple` 时非数组会归一化为 `[]`） |
| `multiple` | `bool` | `false` | 是否多选；多选时绑定值为数组 |
| `searchable` | `bool` | `false` | 是否在弹出面板顶部渲染内嵌搜索框（`partials.search-box`） |
| `remote` | `bool` | `false` | 是否启用远程搜索模式（关闭本地 DOM 过滤，改由防抖 `search` 事件交宿主过滤） |
| `debounce` | `int` | `200` | 远程搜索 `search` 事件的防抖毫秒数（`remote="true"` 生效） |
| `clearable` | `bool` | `false` | 有选中值时在默认触发器右侧显示一键清除按钮 |
| `placeholder` | `?string` | `null` | 空选占位文案，默认读取翻译 `__('ui::ui.select')` |
| `displayValue` | `?string` | `null` | 初始展示文本覆写（用于远程选项尚未加载到 DOM 时的首屏回显） |
| `emptyText` | `?string` | `null` | 无可见选项时的空态文案，默认读取翻译 `__('ui::ui.empty.matches')` |

### `<x-ui::select.option>` Props 清单

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `mixed`（必填） | — | 选项值；匹配比较采用字符串等价（`String(a) === String(b)`），兼容整型/字符串 ID |
| `label` | `?string` | `null` | 显式展示标签（存入 `data-label`）；未传时取按钮 `textContent.trim()` |
| `keywords` | `?string` | `null` | 额外本地搜索关键词（存入 `data-keywords`，不显示在 UI 中） |
| `disabled` | `bool` | `false` | 禁用该选项（输出 `disabled` + `data-disabled`，跳过点击与键盘高亮） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**（统一使用标准表单触发器表面）。
- **`status`（语义状态）**：**不支持**（表单校验错误色由 `data-invalid` / `aria-invalid` 驱动，不暴露手动 `status` 色板）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="select"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；自动剥离 `COMPOSITE_ROOT_EXCEPT`（`id`、`name`、`disabled`、`required`、`invalid`、`error-key`、`error-bag`、`aria-describedby`、`aria-invalid`、`aria-label`、`aria-labelledby`）。
- 内部默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`，宿主透传的 `wire:model` / `wire:model.live` 直接与 Alpine `value` 同步；值变更时统一向根节点派发原生 `change` 事件（`detail: { value }`），内部搜索框通过 `x-on:change.stop` 隔离冒泡。
- 多选时，`select` 和 `combobox` 共用实例内的选中集合，选项按键判断是否选中。绑定值继续使用原数组顺序和类型。单选直接比较值。
- **Field Context 自动继承**：置于 `<x-ui::field>` 内时，自动继承 `id`（关联 `<x-ui::field.label>`）、`aria-describedby`（关联描述与错误提示）、`disabled`、`required`，并根据 Laravel `$errors`（按 `error-key` / `wire:model` 路径 / `name` / `FieldContext` 优先级解析）自动设置 `data-invalid` 与 `aria-invalid="true"`。
- **Morph 保护与监听清理**（遵循 ADR-0005）：
  - 浮层面板声明 `wire:ignore.self`，保护原生 `:popover-open` Top Layer 状态不被 Livewire Morph 覆盖，同时允许内部 `<x-ui::select.option>` 列表随服务端刷新动态更新。
  - `MutationObserver` 仅在面板打开期间挂载监听子选项增删（用于远程搜索结果返回后自动刷新 `labels`、`visibleCount` 与高亮），面板关闭时立即 `disconnect()`，组件销毁时释放全部观察器、防抖定时器与定位追踪。
- **问卷分步校验联动**：在 `init()` 中调用 `attachStepValidation`，当组件处于 `<x-ui::questionnaire>` 中且为 `required` 时，未选任何值会阻断进入下一步并将焦点引导至触发器。

### 状态转换与核心流程
1. **打开面板（`openPanel()`）**：
   - 若根节点或触发器为禁用态，直接返回。
   - 同步锚点宽度 `--anchor-width`、调用原生 `panel.showPopover()`、通过 `trackAnchoredElement` 动态定位（默认 `side="bottom"`、`align="start"`、`offset="6"`）。
   - 扫描选项标签表 `syncLabels()` -> 执行 `filterOptions()` -> 计算初始高亮 `syncHighlight({ preferSelected: !query.trim() })`。
   - 焦点分配：`searchable` 为真时聚焦内嵌搜索框；否则聚焦当前已选中选项 -> 首个可见选项 -> 面板本身。
2. **选择选项（`choose(candidate, label)`）**：
   - **单选模式**：设置 `value = candidate`，清空 `displayValue`，派发 `change`，关闭面板并将焦点还给触发器。再次点击已选项**不会取消选中**，但仍会触发 `change` 并关闭面板。
   - **多选模式**：在数组中切换加入/移除 `candidate`，清空 `displayValue`，派发 `change`，**保持面板打开**，静默清空搜索词（`resetQuerySilently()`），若开启 `searchable` 则将焦点保持在搜索框。
3. **清除值（`clear()`）**：
   - 单选置 `null`、多选置 `[]`，清空 `displayValue`，静默清空搜索词，派发 `change`。
4. **本地搜索 vs 远程搜索**：
   - **本地搜索（`remote="false"`）**：将 `query` 按空白分词，执行大小写不敏感的**多词 AND 匹配**，匹配范围为 `data-label + data-keywords + data-value + textContent`。隐藏未命中选项（`data-hidden`），自动隐藏空分组（`select-group`）与多余分隔线（`select-separator`），更新 `visibleCount`（为 `0` 时展示 `select-empty`），同时立即派发 `search` 事件。
   - **远程搜索（`remote="true"`）**：不执行本地隐藏，`visibleCount = options.length`；输入变化时按 `debounce` 防抖派发 `search` 事件（`detail: { query }`），等待宿主重渲染选项 DOM 后由 `MutationObserver` 自动同步状态。
5. **关闭面板（`hide(restoreFocus)` / 点击外部 / `Escape`）**：
   - 标记 `data-closed` 等待离场过渡结束后调用 `panel.hidePopover()`，静默重置 `query = ''`（不触发 `search` 事件），按需将焦点归还触发器。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选中/取消选项或点击清除按钮时 |
| `search` | `{ query }` | 输入搜索词时（`remote="true"` 防抖触发；`remote="false"` 立即触发；静默重置时不触发） |
| `ui-open` | — | 弹出面板打开完成时 |
| `ui-close` | — | 弹出面板关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 阻止默认行为并打开面板 |
| 触发器清除按钮 | `Enter` / `Space` | 清除选中值（可键盘 Tab 聚焦，无 `tabindex="-1"`） |
| 内嵌搜索框（打开态） | `ArrowDown` / `ArrowUp` | 循环移动列表高亮（`data-highlighted`）并更新搜索框 `aria-activedescendant` |
| 内嵌搜索框（打开态） | `Enter` | 激活当前高亮选项（若无高亮则激活首个可见项） |
| 内嵌搜索框（打开态） | `Escape` | 关闭面板并将焦点归还触发器 |
| 内嵌搜索框（IME 组合态） | 任意键 | 检测到 `isComposing` / `keyCode === 229` 时直接放行，不误触发选择或关闭 |
| 选项列表（非搜索打开态） | `ArrowDown` / `ArrowUp` / `Home` / `End` | 循环移动焦点与高亮（跳过禁用和隐藏项） |
| 选项列表（非搜索打开态） | 可打印字符 | 500ms 缓冲前缀 Typeahead 快速跳转；连续按相同首字母轮询匹配项 |
| 选项列表（打开态） | `Enter` / `Space` | 触发原生按钮点击，选中当前聚焦项 |
| 选项列表（打开态） | `Escape` | 关闭面板并将焦点归还触发器 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="listbox"` 与动态 `aria-expanded`。
- 选项列表声明 `role="listbox"`、`aria-multiselectable="true|false"`，并通过 `x-id` 绑定搜索框的 `aria-controls`。
- 搜索框高亮联动自动为目标选项分配唯一 `id`（`ui-opt-N`）并写入搜索框 `aria-activedescendant`。
- 禁用态：根节点挂 `data-disabled`，默认触发器置 `disabled` + `aria-disabled="true"` 且 CSS 禁用交互；自定义触发器容器同样挂 `data-disabled` 阻断点击。

### 关键边界场景
- **超长标签与宽浮层**：触发器展示文本单行省略（`text-overflow: ellipsis`）；面板宽度 `max(9rem, var(--anchor-width))` 且受 `calc(100vw - 1rem)` 限制，列表最大高度 `18rem` 内滚动（`overscroll-behavior: contain`）。
- **已选值不在当前 DOM 选项中**（如远程分页初始态）：可通过 `display-value` 展示首屏文案；一旦 `value` 变更即清空 `displayValue`，若仍无对应选项则回退显示原始键值 `String(value)`。
- **RTL 布局**：锚点对齐（`start`/`end`）自动感知 `isRtl(panel)` 方向。

---

## 6. 样式与主题契约

- 触发器复用 `base.css` 统一选择器表面（`--spacing (h-6..9) {xs,sm,md,lg}`、`--background-color-field`、`--border-color-strong`、`--radius-lg`、`--ring-color-focus`、`--ring-color-invalid`）。
- 弹出面板复用 `base.css` 原生 `[popover][data-slot]` 表面与 `@starting-style` / `[data-closed]` 淡入淡出过渡（`--background-color-floating`、`--shadow-floating`、`--transition-duration-fast`）。
- 悬停与键盘高亮互斥：`[data-slot='select-list']:not([data-has-highlight]) [data-slot='select-option']:hover` 与 `[data-highlighted]` 配合 `pointermove`，避免键盘导航时鼠标静止位置出现“双高亮”。
- `select-option` 内部为 `> span`（文本）+ `> svg`（绝对定位在右侧的勾选图标）。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明**：无 `:options` 数组模式，完全由 `<x-ui::select.option>` / `.group` / `.label` / `.separator` 组合。
- [ ] **与 Combobox 边界**：`Select` 多选仅展示文本摘要、搜索框在下拉面板内部；需要内联输入框与 Chips 标签时改用 `<x-ui::combobox>`。
- [ ] **纯 Livewire 数据流**：仅走 `wire:model*` + `x-modelable`，无隐藏 `<input>`，支持 **Field Context** 自动校验与错误态继承。
- [ ] **本地搜索规则**：多词空格 AND 匹配（覆盖 `label` / `keywords` / `value` / 文本），自动折叠空分组与冗余分隔线。
- [ ] **性能与 Morph 安全**：`popover="auto"` + `wire:ignore.self`，`MutationObserver` 仅在展开态挂载、闭合态断开。

### 需要您重点确认的潜在疑问 / 边界行为
1. **远程搜索模式下，关闭面板后搜索词静默重置但未通知宿主**：
   - **当前实现**：当 `remote="true"` 时，用户输入 `"abc"` 触发 `@search` 让宿主过滤选项；随后用户关闭面板（或按 `Escape`），`onToggle` / `hide()` 调用 `resetQuerySilently()` 将客户端 `query` 清空为 `''`，但**刻意不派发 `search` 事件**。下次打开面板时，搜索框显示为空，但面板内仍是上次 `"abc"` 过滤后的服务端选项。
   - **待确认**：关闭面板时，远程模式是否应该改为保留搜索词（不清空），或是在清空时也通知宿主（或由宿主监听 `ui-close` 自行重置）？
2. **自定义 `x-slot:trigger` 时缺少校验/必填/标签 ARIA 透传与清除按钮**：
   - **当前实现**：当传入命名插槽 `trigger` 时，`picker-trigger.blade.php` 仅向内层可聚焦子元素代理 `aria-expanded`、`aria-haspopup`、`aria-describedby`，**未透传 `aria-invalid`、`aria-required`、`aria-label`、`aria-labelledby`**，且将 `fieldId` 放在了外层 `<div>` 而非内层按钮上（点击 `<label for="...">` 无法直接聚焦自定义按钮）；同时 `clearable` 在自定义触发器下不生效。
   - **待确认**：自定义 `trigger` 插槽是否预期完全由宿主自行处理无障碍与清除，还是希望 `syncTriggerAria` 一并代理 `aria-invalid` / `aria-required`？
3. **单选模式下重复点击当前已选项仍派发 `change` 事件**：
   - **当前实现**：单选时点击已经选中的选项，`select()` 仍执行 `this.$dispatch('change', { value: this.value })`。
   - **待确认**：重复选择同一值时，是否应跳过无意义的 `change` 事件（仅关闭面板），还是维持现状？
4. **本地搜索（`remote="false"`）每次输入也会立即派发 `search` 事件**：
   - **当前实现**：`onQueryChange()` 在非远程模式下过滤完成后仍调用 `emitter?.flush(term)`，每次键入都会触发 `search` 事件。
   - **待确认**：这是有意保留给宿主监听本地搜索词的钩子，还是应仅在 `remote="true"` 时派发 `search`？
5. **`Select.Group` 与 `Select.Label` 缺少 `aria-labelledby` 语义关联**：
   - **当前实现**：`<x-ui::select.group>` 输出 `role="group"`，`<x-ui::select.label>` 仅输出普通 `<div>`，两者未通过 `id` + `aria-labelledby` 绑定，屏幕阅读器无法读出分组名。
   - **待确认**：是否需要为分组补充 `x-id` 或 Blade 级联 `aria-labelledby` 关联？
6. **选项内嵌自定义图标时的 CSS 定位约束**：
   - **当前实现**：`select.css` 使用 `[data-slot='select-option'] > svg` 将直接子 `svg` 绝对定位在右侧作为选中勾选图标。如果宿主在 `<x-ui::select.option>` 插槽内放置图标，由于插槽被包裹在 `<span>{{ $slot }}</span>` 中，通常不会命中 `> svg`，但 `> span` 默认为单行块级省略，若要在选项内放“图标 + 文本”需宿主自己加 `flex` 容器或由组件样式支持。
   - **待确认**：选项内需要原生支持前缀图标/副标题排布，还是保持纯文本为主、富内容由宿主用工具类排版？
