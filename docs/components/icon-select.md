# IconSelect（图标选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::icon-select>`（子组件：`.option`） |
| 分类 | 选择器与日期时间 |
| 组件形态 | **Composable Component** + **Livewire Form Control** |
| `@blaze` 策略 | 根组件与 `.option` 均为 `@blaze` |
| Alpine 模块 | `uiSelect`（[select.js](../../assets/js/components/select.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）与 `uiSelection`（[selection.js](../../assets/js/core/selection.js)） |
| 关键源码 | [icon-select/index.blade.php](../../resources/views/components/icon-select/index.blade.php) · [icon-select/option.blade.php](../../resources/views/components/icon-select/option.blade.php) · [picker-trigger.blade.php](../../resources/views/partials/picker-trigger.blade.php) · [Icons.php](../../src/Support/Icons.php) · [select.css](../../assets/css/components/select.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供面向内置图标目录（`Esoboy\Ui\Support\Icons`）的网格状单选图标选择器，支持触发器内嵌 SVG 实时预览、面板顶部搜索过滤（默认开启）、远程搜索防抖与一键清除。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并自动融入 **Field Context** 与 `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- **不自动全量渲染内置图标目录**：为避免一次输出上千个 SVG 节点造成页面体积膨胀，具体展示哪些 `<x-ui::icon-select.option>`（或结合 `Icons::search()` 做远程按需分页）完全由 **Host Application** 在默认插槽中决定（遵循 ADR-0006）。
- **不支持多选**：内部固定 `multiple: false`，仅用于选择单个图标名。
- **不负责自定义 SVG 上传或外部图标库拉取**：选项底层调用 `<x-ui::icon :name="$iconName" size="md" />`，依赖组件库注册的图标目录。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::icon-select>` | 图标网格单选选择器；触发器左侧渲染选中图标的 SVG 预览，选项为正方形图标格 |
| `<x-ui::select>` | 通用文本下拉列表，支持多选、分组、分隔线与 `display-value` |
| `<x-ui::icon>` | 纯图标渲染原语，不含选择交互 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::icon-select>` | `<div>` | `icon-select` | 根节点，挂载 `x-data="uiSelect(...)"` 与 `x-modelable="value"` |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `icon-select-trigger` + `data-custom-trigger` | 宿主自定义触发器容器 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 操作区 | `icon-select-trigger` / `picker-trigger-button` / `icon-select-preview` / `icon-select-value` / `select-actions` / `select-clear` | 标准表单触发器，左侧展示选中图标 SVG 预览，中间为图标标签/占位文案，右侧为清除按钮与下拉箭头 |
| 弹出面板（内部） | `<div popover="auto" wire:ignore.self>` | `icon-select-content` / `icon-select-list` / `select-empty` | Top Layer 浮层，含可选内嵌 `search-box`、CSS Grid 图标网格与空态提示 |
| `<x-ui::icon-select.option>` | `<button type="button" role="option">` | `icon-select-option` | 单个图标格，内部渲染 `<x-ui::icon :name="$iconName" size="md" />` |

### 典型组合结构
```blade
<x-ui::field name="icon">
    <x-ui::field.label>菜单图标</x-ui::field.label>
    <x-ui::icon-select wire:model="icon" clearable>
        @foreach (['home', 'users', 'settings', 'folder', 'bell'] as $icon)
            <x-ui::icon-select.option :name="$icon" />
        @endforeach
    </x-ui::icon-select>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### `<x-ui::icon-select>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制触发器高度、字号与圆角 |
| `value` | `mixed` | `null` | 字符串值经 `Icons::exists()` 检查以决定首屏 SSR 预览 | 初始图标名 |
| `searchable` | `bool` | `true` | 布尔强转 `(bool) $searchable` | 是否在弹出面板顶部显示内嵌搜索框（默认开启） |
| `remote` | `bool` | `false` | 布尔强转 `(bool) $remote` | 是否启用远程搜索模式（关闭本地过滤，防抖派发 `search` 事件） |
| `debounce` | `int` | `200` | 整型强转 `(int) $debounce` | 远程搜索 `search` 事件防抖毫秒数 |
| `clearable` | `bool` | `false` | 布尔强转 `(bool) $clearable` | 有选中值时在默认触发器右侧显示一键清除按钮 |
| `placeholder` | `?string` | `null` | — | 空选占位文案，默认读取翻译 `__('ui::ui.select_icon')` |
| `emptyText` | `?string` | `null` | — | 无匹配图标时的空态文案，默认读取翻译 `__('ui::ui.empty.matches')` |

### `<x-ui::icon-select.option>` Props 清单

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string`（必填） | — | 图标名称，同时写入 `data-value` 并传给 `<x-ui::icon :name="$iconName" size="md" />` |
| `label` | `?string` | `null` | 展示标签与无障碍名称（写入 `data-label`、`title`、`aria-label`）；缺省回退为 `$name` |
| `disabled` | `bool` | `false` | 禁用该图标项（输出 `disabled` + `data-disabled`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="icon-select"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点通过 `x-modelable="value"` 与 `wire:model*` 同步；选中或清除时派发 `change`（`detail: { value }`）。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文并在 `init()` 中挂载 `attachStepValidation`。
- **Morph 保护**：弹出面板声明 `wire:ignore.self` 保护 `:popover-open` 状态；`MutationObserver` 仅在面板打开时监听选项变化并触发 `syncIconPreview()`。

### 触发器 SVG 图标预览双阶段同步机制
1. **服务端首屏直出（无闪烁）**：渲染阶段调用 `Icons::exists($value)`；若初始 `value` 命中内置图标目录，直接在 `data-slot="icon-select-preview"` 内输出 `<x-ui::icon :name="$value" size="sm" />` 并标记 `data-icon-value="{{ $value }}"`。
2. **客户端动态同步（`syncIconPreview()`）**：
   - 在 `init()`、`value` 变更及远程选项 DOM 变更时执行。
   - 若 `value` 为空，清空预览节点并置 `hasIconPreview = false`。
   - 若 `value` 非空，在面板 `[data-slot="icon-select-option"]` 中查找 `data-value === String(value)` 的选项，克隆其内部 `<svg>` 并将 `data-size` 调整为 `sm` 写入预览容器。
   - **远程过滤兜底**：若当前面板 DOM 中找不到该图标选项（例如远程搜索后列表中不再包含已选图标），但预览容器已存在且 `data-icon-value === key` 且内含 `<svg>`，则保留现有预览不清空；否则清空预览。

### 选择与搜索流程
- **单选行为**：点击 `<x-ui::icon-select.option>` 调用 `choose(name, label)`，更新 `value`、同步预览、派发 `change`、关闭面板并将焦点归还触发器。
- **搜索过滤**：`searchable` 默认为 `true`，面板顶部渲染 `partials.search-box`（`size="sm"`）。本地模式按 `data-label + data-keywords + data-value + textContent` 执行多词 AND 过滤；远程模式按 `debounce` 防抖派发 `search` 事件（常配合后端 `Icons::search($query)` 使用）。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选中图标或点击清除按钮时 |
| `search` | `{ query }` | 搜索词变更时（`remote="true"` 防抖触发；`remote="false"` 立即触发） |
| `ui-open` | — | 弹出面板打开完成时 |
| `ui-close` | — | 弹出面板关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 打开图标面板 |
| 内嵌搜索框（打开态） | `ArrowDown` / `ArrowUp` | 线性循环移动图标网格高亮并更新 `aria-activedescendant` |
| 内嵌搜索框（打开态） | `Enter` | 选中当前高亮图标（无高亮时选中首个可见图标） |
| 内嵌搜索框（打开态） | `Escape` | 关闭面板并归还焦点至触发器 |
| 图标列表（`searchable="false"` 打开态） | `ArrowDown` / `ArrowUp` / `Home` / `End` | 线性移动焦点与高亮（跳过禁用和隐藏项） |
| 图标列表（`searchable="false"` 打开态） | 可打印字符 | 500ms 前缀 Typeahead 按 `data-label` 快速跳转 |
| 图标项 | `Enter` / `Space` | 选中该图标并关闭面板 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="listbox"` 与动态 `aria-expanded`。
- 图标网格容器声明 `role="listbox"`，由内嵌搜索框通过 `aria-controls` 关联；每个图标按钮声明 `role="option"`、`tabindex="-1"`、`aria-label`、`title` 与动态 `aria-selected`。
- 禁用态下根节点与触发器挂 `data-disabled`，默认触发按钮与清除按钮均输出原生 `disabled`。

### 关键边界场景
- **网格列数自适应**：`icon-select-list` 采用 `grid-template-columns: repeat(auto-fill, minmax(2.25rem, 1fr))`，单格高度 `2.25rem`，面板最大高度 `18rem` 内垂直滚动。
- **面板宽度**：`icon-select-content` 仅设置 `min-width: min(max(9rem, var(--anchor-width)), calc(100vw - 1rem))` 与 `max-width: calc(100vw - 1rem)`，不强制固定等于触发器宽度。
- **自定义 `trigger` 插槽**：与 `Select` 共用 `picker-trigger.blade.php`，传入 `x-slot:trigger` 时内置的 `icon-select-preview` 与 `clearable` 按钮均由宿主自行接管。

---

## 6. 样式与主题契约

- 触发器复用 `base.css` 表单控件表面，面板复用原生 `[popover]` 表面。
- 关键 `data-slot` 钩子：`icon-select`、`icon-select-trigger`、`icon-select-preview`、`icon-select-value`、`icon-select-content`、`icon-select-list`、`icon-select-option`、`select-empty`。
- 选中态语义高亮：`[data-slot='icon-select-option'][aria-selected='true']` 消费 `--border-color-primary-soft`、`--background-color-primary-soft` 与 `--text-color-primary`，视觉上在网格中以主题主色边框与浅底突出当前图标。
- 悬停与键盘高亮互斥：`[data-slot='icon-select-list']:not([data-has-highlight]) [data-slot='icon-select-option']:hover` 与 `[data-highlighted]` / `:focus-visible` 统一消费 `--background-color-muted`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **宿主可控的图标集合**：不隐式渲染全量图标库，由宿主按需声明 `<x-ui::icon-select.option>` 或结合 `Icons::search()` 远程过滤。
- [ ] **首屏 SSR 预览 + 客户端 SVG 克隆**：首屏通过 `Icons::exists()` 无闪烁渲染，交互期间从面板选项克隆 SVG 同步至触发器，远程列表切换时保留已命中预览。
- [ ] **默认开启搜索**：`searchable` 默认 `true`，适合图标多、需按名称检索的场景。
- [ ] **单选语义与主色高亮**：固定单选，网格内选中项通过 `primary` 色板高亮标识。

### 需要您重点确认的潜在疑问 / 边界行为
1. **网格布局仅支持 1D 上下方向键，不支持左右方向键**：
   - **当前实现**：`icon-select-list` 是多列 CSS Grid，但底层的 `uiSelection.onListKeydown` 与 `navigateItems` 固定为垂直列表模式（`ArrowDown` / `ArrowUp`），按 `ArrowLeft` / `ArrowRight` 在网格中无任何响应。
   - **待确认**：是否需要为 `icon-select` 增加 2D 网格键盘导航（左右逐格移动、上下跨行移动），还是保持当前线性 `ArrowDown` / `ArrowUp` 行为？
2. **远程搜索后通过 Livewire 外部变更 `value` 时可能丢失图标预览**：
   - **当前实现**：`syncIconPreview()` 依赖在当前 DOM 的 `[data-slot="icon-select-option"]` 中克隆 `<svg>`。若宿主在 `remote="true"` 下通过 Livewire 将 `value` 设为某个尚未出现在当前 DOM 列表中的图标名，由于 `data-icon-value` 不匹配且 DOM 中无对应选项，预览图标会被清空，仅显示文本名。
   - **待确认**：是否接受此限制（要求宿主在远程初始值或外部赋值时确保该图标在 DOM 中或触发整组件重渲染），还是需要补充方案？
3. **`<x-ui::icon-select.option>` 未显式声明 `keywords` Prop**：
   - **当前实现**：虽然底层 `uiSelection.filterOptions()` 会读取 `data-keywords`，但 `icon-select/option.blade.php` 的 `@props` 仅声明了 `name`、`label`、`disabled`（需宿主手动写 `data-keywords="首页"` 才能生效）。
   - **待确认**：是否应与 `<x-ui::select.option>` 对齐，显式增加 `keywords` Prop（便于中文别名检索英文图标名）？
4. **空态时 `icon-select-list` 网格容器仍保留内边距占位**：
   - **当前实现**：`select-empty` 位于 `icon-select-list` 外部作为兄弟节点，且 `icon-select-list` 未绑定 `x-show="visibleCount > 0"`，搜索无结果时顶部仍会残留 `0.375rem * 2` 的空网格 padding。
   - **待确认**：是否应将 `select-empty` 放进列表或为空时隐藏 `icon-select-list`？
