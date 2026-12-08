# Combobox（组合输入框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::combobox>`（子组件：`.group` · `.label` · `.option` · `.separator`） |
| 分类 | 选择器与日期时间 |
| 组件形态 | **Composable Component** + **Livewire Form Control** |
| `@blaze` 策略 | 根组件与全部子组件（`.option` / `.group` / `.label` / `.separator`）均为 `@blaze` |
| Alpine 模块 | `uiSelect`（[select.js](../../assets/js/components/select.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）与 `uiSelection`（[selection.js](../../assets/js/core/selection.js)） |
| 关键源码 | [combobox/index.blade.php](../../resources/views/components/combobox/index.blade.php) · [combobox/option.blade.php](../../resources/views/components/combobox/option.blade.php) · [select.js](../../assets/js/components/select.js) · [select.css](../../assets/css/components/select.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供内联搜索输入框形态的组合式下拉选择器，将搜索输入与多选标签芯片（Chips）直接嵌入触发区域，支持单选、多选、本地多词过滤、远程防抖搜索、动态溢出折叠（`+N` 徽章）与一键清除。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并自动融入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不支持自由输入创建新标签（Free-solo / Creatable）：用户输入仅作为搜索过滤词，最终值必须来自已声明的 `<x-ui::combobox.option>`。
- 不提供自定义 `x-slot:trigger` 插槽：触发区域固定为内联输入框 + 芯片容器结构；若需要自定义按钮触发器，应使用 `<x-ui::select>`。
- 不接受 `:options` 数组传参，也不负责远程接口请求或分页（遵循 ADR-0001、ADR-0006）。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::combobox>` | 内联输入框触发器；恒定可搜索；多选以单行芯片 + 动态 `+N` 溢出徽章呈现 |
| `<x-ui::select>` | 按钮式触发器 + 可选面板内嵌搜索框；多选仅显示逗号拼接的文本摘要，支持自定义 `trigger` 插槽 |
| `<x-ui::tags-input>` | 自由输入创建标签列表，不依赖预定义下拉选项 |
| `<x-ui::tree-select>` / `<x-ui::cascader>` | 面向层级树状数据的专用选择器 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::combobox>` | `<div>` | `combobox` | 根节点，挂载 `x-data="uiSelect(...)"` 与 `x-modelable="value"` |
| 内联触发控制区（内部） | `<div>` | `combobox-control` | 包裹搜索图标、`combobox-chips`、内联 `<input>` 与右侧操作区 `select-actions` |
| 芯片容器与内联输入（内部） | `<div>` + `<input role="combobox">` | `combobox-chips` / `combobox-chip` / `combobox-chip-remove` / `combobox-chip-overflow` / `combobox-input` | 多选芯片渲染、单芯片移除按钮、`+N` 溢出徽章与内联搜索输入框 |
| 操作区（内部） | `<span>` | `select-actions` / `search-clear` / `select-clear` | 清空搜索词按钮（有 `query` 时显示）、清空已选值按钮（`clearable` 且无 `query` 且有值时显示）与上下双箭头图标 |
| 弹出面板（内部） | `<div popover="auto" wire:ignore.self>` | `combobox-content` / `combobox-list` / `select-empty` | Top Layer 下拉浮层，含 `role="listbox"` 列表与空态提示 |
| `<x-ui::combobox.group>` | 代理 `<x-ui::select.group>` | `select-group` | 选项分组容器；过滤后无可见项自动隐藏 |
| `<x-ui::combobox.label>` | 代理 `<x-ui::select.label>` | `select-group-label` | 分组标题文本 |
| `<x-ui::combobox.option>` | 代理 `<x-ui::select.option>` | `combobox-option` | 单个可选项，继承 `value` / `label` / `keywords` / `disabled` |
| `<x-ui::combobox.separator>` | 代理 `<x-ui::select.separator>` | `select-separator` | 分隔线；过滤后首尾或连续重复自动隐藏 |

### 典型组合结构
```blade
<x-ui::field name="tags" required>
    <x-ui::field.label>标签</x-ui::field.label>
    <x-ui::combobox wire:model="tags" multiple clearable placeholder="搜索并选择标签">
        <x-ui::combobox.group>
            <x-ui::combobox.label>常用</x-ui::combobox.label>
            <x-ui::combobox.option value="php" keywords="laravel">PHP</x-ui::combobox.option>
            <x-ui::combobox.option value="js" keywords="alpine">JavaScript</x-ui::combobox.option>
        </x-ui::combobox.group>
        <x-ui::combobox.separator />
        <x-ui::combobox.option value="rust" disabled>Rust</x-ui::combobox.option>
    </x-ui::combobox>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### `<x-ui::combobox>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制输入框高度、圆角、字号与芯片高度 |
| `value` | `mixed` | `null` | `multiple` 时非数组在客户端归一化为 `[]` | 初始值（无 `wire:model*` 或首屏初始化使用） |
| `multiple` | `bool` | `false` | 布尔强转 `(bool) $multiple` | 是否多选；开启后在触发框内展示可移除芯片与 `+N` 溢出徽章 |
| `remote` | `bool` | `false` | 布尔强转 `(bool) $remote` | 是否启用远程搜索模式（关闭本地 DOM 过滤，防抖派发 `search` 事件） |
| `debounce` | `int` | `200` | 整型强转 `(int) $debounce` | 远程搜索 `search` 事件防抖毫秒数 |
| `clearable` | `bool` | `false` | 布尔强转 `(bool) $clearable` | 无搜索词且有选中值时在右侧显示一键清除已选值按钮 |
| `placeholder` | `?string` | `null` | — | 空选占位文案，默认读取翻译 `__('ui::ui.search')` |
| `displayValue` | `?string` | `null` | — | 初始展示文本覆写（用于远程选项尚未加载时的首屏单选回显） |
| `emptyText` | `?string` | `null` | — | 无可见选项时的空态文案，默认读取翻译 `__('ui::ui.empty.matches')` |

> 注：`<x-ui::combobox.option>` 完整透传 `<x-ui::select.option>` 的 Props：`value`（必填）、`label`（`?string = null`）、`keywords`（`?string = null`）、`disabled`（`bool = false`）。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="combobox"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 内联 `<input data-slot="combobox-input">` 接收：`id`、`disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点通过 `x-modelable="value"` 与 `wire:model*` 同步；值变更时派发 `change`（`detail: { value }`）。内联输入框挂载 `x-on:change.stop`，阻断原生 `input` 的 `change` 冒泡污染根节点。
- **Field Context 继承**：自动继承 `<x-ui::field>` 的 `id`、`aria-describedby`、`disabled`、`required` 与 `$errors` 校验态；同时在 `init()` 中接入 `attachStepValidation`（问卷分步必填校验，空选时聚焦内联 `$refs.search`）。
- **Morph 保护与观察器清理**：浮层面板挂载 `wire:ignore.self` 保护 `:popover-open` 状态；`MutationObserver` 仅在面板打开时监听选项增删，变动时回调 `onOptionsMutated` 自动刷新 `labels` 与芯片测量结果；`ResizeObserver` 仅在 `multiple && selectedValues().length > 1` 时挂载，并监听 `document.fonts.ready` 重算芯片宽度，组件销毁时统一释放。

### 核心交互与芯片溢出测量算法
1. **恒定可搜索配置**：Blade 模板固定向 `uiSelect` 传入 `searchable: true`。点击 `combobox-control`（非禁用）时若面板闭合则调用 `openPanel()` 并聚焦 `$refs.search`；在输入框内键入字符（`x-on:input`）也会自动打开面板。
2. **单选回显机制**：单选且无输入 `query` 且有选中值时，输入框挂 `data-has-value`，并将 `placeholder` 动态设为 `summary(placeholderText)`；闭合态（`:not([data-open])`）下以 `--text-color-default` 不透明展示，打开态下淡化为 `--text-color-muted` 提示可直接键入覆盖搜索。
3. **多选单行芯片与 `+N` 动态溢出测量（`updateVisibleChips()`）**：
   - 仅在 `multiple` 且选中数 `> 1` 时触发测量；每次仅在容器内创建隐藏的 `aria-hidden="true"` 探测节点（probe），精确测量候选项芯片宽度与 `+9`/`+99` 徽章宽度后立即移除。
   - 始终为内联输入框预留最小输入宽度（读取 `combobox-input` 的 `min-width`，默认 `40px` + `gap`）。
   - 若全部芯片 + 输入预留宽度能放下，则完整展示；否则计算能同时容纳“前 `k` 个芯片 + `+N` 徽章 + 输入预留宽度”的最大 `k`。若连第 1 个芯片都无法完整放下，仅当剩余宽度 `>= 48px`（`MIN_TRUNCATED_CHIP_WIDTH`）时保留 1 个截断芯片，否则 `visibleChipCount = 0` 仅展示 `+N` 徽章。
   - `+N` 徽章的 `title` 属性列出最多 20 个隐藏项标签（`OVERFLOW_SUMMARY_LIMIT = 20`），以 `__('ui::ui.list_separator')` 拼接，超出时末尾追加 `…`。
4. **清除操作分层**：
   - `query` 非空时显示 `search-clear`（`x-on:mousedown.prevent` 防止失焦，点击调用 `clearQuery()` 仅清空搜索词）。
   - `clearable="true"` 且 `query` 为空且存在已选值时显示 `select-clear`（点击调用 `clear()` 清空已选值并派发 `change`）。
5. **关闭面板与焦点归还**：`hide(restoreFocus)` 检测到 `$refs.search` 位于 `$refs.trigger` 内（内联输入框模式）时，将焦点归还至 `$refs.search` 而非外层容器，并静默清空 `query`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 选中/取消选项、点击芯片移除按钮、`Backspace` 删除末尾芯片或点击 `clear()` 时 |
| `search` | `{ query }` | 搜索词变更时（`remote="true"` 按 `debounce` 防抖触发；`remote="false"` 立即触发；静默重置时不触发） |
| `ui-open` | — | 弹出面板打开完成时 |
| `ui-close` | — | 弹出面板关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 内联输入框（闭合态） | `ArrowDown` / `ArrowUp` | 打开下拉面板并初始化高亮项 |
| 内联输入框（闭合/打开态） | 任意可输入字符 | 更新 `query`；若面板未打开则自动打开并过滤选项 |
| 内联输入框（多选且 `query === ''`） | `Backspace` | 删除最后一个已选芯片并派发 `change` |
| 内联输入框（打开态） | `ArrowDown` / `ArrowUp` | 循环移动列表高亮（`data-highlighted`）并更新 `aria-activedescendant` |
| 内联输入框（打开态） | `Enter` | 激活当前高亮选项（无高亮时激活首个可见项） |
| 内联输入框（打开态） | `Escape` | 关闭面板并保持焦点在内联输入框 |
| 内联输入框（IME 组合态） | 任意键 | 检测到 `isComposing` / `keyCode === 229` 时放行，不误触发选择或删除 |
| 芯片移除按钮 | `Enter` / `Space` | 移除对应已选芯片（阻止冒泡，不触发面板展开） |

### ARIA 与焦点契约
- 内联 `<input>` 声明 `role="combobox"`、`aria-expanded` 与 `aria-controls`（指向 `role="listbox"` 的 `combobox-list`），高亮移动时自动维护 `aria-activedescendant`。
- 禁用态：根节点与 `combobox-control` 挂 `data-disabled`；内联 `<input>`、全部芯片移除按钮及清除按钮均输出原生 `disabled`。

### 关键边界场景
- **极窄容器下的多选显示**：当容器宽度不足以放下 1 个截断芯片（`< 48px`）+ `+N` 徽章 + `40px` 输入框时，自动降级为仅显示 `+N` 徽章与输入框，避免单行溢出或遮挡输入光标。
- **单行不换行约束**：`combobox-control` 固定 `flex-wrap: nowrap`，不同 `size`（`xs`/`sm`/`md`/`lg`）严格维持与普通输入框一致的单行控件高度。
- **远程模式首屏未加载选项**：单选可通过 `display-value` 回显文案；多选在对应 DOM 选项尚未加载前，芯片文本回退为 `String(val)`。

---

## 6. 样式与主题契约

- 触发容器 `combobox-control` 复用 `base.css` 统一表单控件表面，面板 `combobox-content` 复用原生 `[popover]` 表面与 `@starting-style` / `[data-closed]` 动效。
- 关键 `data-slot` 钩子：`combobox`、`combobox-control`、`combobox-chips`、`combobox-chip`、`combobox-chip-remove`、`combobox-chip-overflow`、`combobox-input`、`combobox-content`、`combobox-list`、`combobox-option`。
- 关键 **Theme Token**：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`、`--radius-md`、`--radius-sm`、`--text-sm{,-xs,-sm}`、`--text-color-default`、`--text-color-secondary`、`--text-color-muted`、`--background-color-muted`。
- 状态驱动：`[data-open]` 控制单选回显 `placeholder` 颜色；`[data-highlighted]` 与 `:not([data-has-highlight]) :hover` 互斥防止键鼠双高亮；`[data-hidden]` 隐藏未命中过滤的选项、空分组与冗余分隔线。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单行芯片 + `+N` 溢出策略**：多选始终维持标准单行控件高度，通过隐藏探测节点与 `ResizeObserver` 精确计算可见芯片数与 `+N` 溢出徽章。
- [ ] **内联输入框聚焦与 `Backspace` 快捷删除**：多选空搜索词时按 `Backspace` 移除末项，IME 组合输入期间安全放行。
- [ ] **双清除按钮互斥**：有搜索词时显示“清空搜索词”，无搜索词且 `clearable` 有值时显示“清空已选值”。
- [ ] **纯 Livewire 数据流与 Morph 安全**：`x-modelable="value"` + `wire:ignore.self` + 仅展开态挂载 `MutationObserver`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **单选已选值通过 `placeholder` 呈现的无障碍与交互权衡**：
   - **当前实现**：单选选中后，`<input data-slot="combobox-input">` 的 `value` 仍为空字符串，已选标签写在 `placeholder` 属性中并通过 `[data-has-value]::placeholder` 染成深色文本。
   - **待确认**：屏幕阅读器对 `placeholder` 与真实 `value` 的播报策略不同，且用户无法选中复制已选文本；是否确认保持该方案（利于键入即搜），还是需要补充 `aria-valuetext` 等无障碍提示？
2. **点击已打开的触发控制区（含右侧双箭头图标）不会收起面板**：
   - **当前实现**：`combobox-control` 的点击逻辑为 `if (!open) openPanel(); $refs.search?.focus()`，点击箭头图标无法将已打开的面板切换关闭（仅能按 `Escape` 或点击外部关闭）。
   - **待确认**：是否需要将右侧双箭头图标改为独立可点击切换按钮，或维持“点击输入框区域始终聚焦输入”的行为？
3. **缺少 `aria-autocomplete="list"` 声明**：
   - **当前实现**：`<input role="combobox">` 输出了 `aria-expanded`、`aria-controls`、`aria-activedescendant`，但未输出 WAI-ARIA Combobox 推荐的 `aria-autocomplete="list"`。
   - **待确认**：是否需要补充 `aria-autocomplete="list"`？
4. **远程搜索模式下关闭面板静默清空 `query`（与 `Select` 共性）**：
   - **当前实现**：`remote="true"` 时关闭面板会静默清空 `query` 且不派发 `search` 事件，下次打开面板时输入框为空但列表仍保留上次远程过滤结果。
   - **待确认**：是否应与 `Select` 统一调整远程关闭时的搜索词同步策略？
