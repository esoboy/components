# Command（命令面板）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::command>`（子组件：`.input` · `.list` · `.group` · `.item` · `.empty` · `.separator` · `.shortcut`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件、`.input`、`.empty`：`@blaze`；`.list`、`.group`、`.item`、`.separator`、`.shortcut`：`@blaze(fold: true)` |
| Alpine 模块 | `uiCommand`（[command.js](../../assets/js/components/command.js)），复用搜索与高亮工具（[search.js](../../assets/js/core/search.js)） |
| 关键源码 | [command/index.blade.php](../../resources/views/components/command/index.blade.php) · [command/input.blade.php](../../resources/views/components/command/input.blade.php) · [command/list.blade.php](../../resources/views/components/command/list.blade.php) · [command/item.blade.php](../../resources/views/components/command/item.blade.php) · [search-box.blade.php](../../resources/views/partials/search-box.blade.php) · [command.js](../../assets/js/components/command.js) · [command.css](../../assets/css/components/command.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供键盘优先的命令搜索与快速执行面板（支持内嵌展示，或组合放入 `<x-ui::dialog>` 构成全局 `⌘K` 命令弹窗）。
- 支持本地多词 AND 实时过滤、远程防抖搜索事件派发、空分组与冗余分隔线自动折叠、鼠标/键盘单高亮互斥与 IME 组合输入保护。

### 明确不负责（与宿主应用的边界）
- 不内置弹窗外壳或全局 `⌘K` / `Ctrl+K` 快捷键监听：弹窗容器与全局快捷键由 **Host Application** 配合 `<x-ui::dialog>` 自由组合。
- 不作为 **Livewire Form Control** 绑定选中值（无 `x-modelable`、不参与 **Field Context**）：每个 `.item` 是独立的命令动作或页面导航链接（`href` / `wire:click`）。
- 不负责远程查询请求：`remote="true"` 时仅防抖派发 `search` 事件，数据加载与重渲染归属宿主 Livewire 组件。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::command>` | 面向快捷命令执行与全局搜索跳转的面板（动作项支持 `href` / `wire:click` / 快捷键提示） |
| `<x-ui::select>` / `<x-ui::combobox>` | 面向表单字段值采集的选择器（**Livewire Form Control**，`wire:model` 绑定值） |
| `<x-ui::dropdown-menu>` | 按钮触发的层级命令菜单，无搜索过滤输入框 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::command>` | `<div>` | `command` | 根节点，挂载 `uiCommand({ remote, debounce })` 与 `x-on:keydown="onKeydown($event)"` |
| `<x-ui::command.input>` | `partials.search-box`（`<div>` + `<input role="combobox">` + 清除按钮） | `search-box` / `command-input` / `search-clear` | 顶部嵌入式搜索输入框，绑定 `x-model="query"` 与 `onSearchKeydown($event)` |
| `<x-ui::command.list>` | `<div role="listbox">` | `command-list` | 命令列表滚动区（最大高 `18rem`），`x-ref="list"`，监听 `pointermove` 同步高亮 |
| `<x-ui::command.group>` | `<div role="group">` | `command-group` / `command-group-heading` | 命令分组容器，带可选标题；过滤后无可见项时自动加 `data-hidden` 隐藏 |
| `<x-ui::command.item>` | `<button type="button" role="option">` 或 `<a role="option">` | `command-item` | 单条可执行命令或导航链接；支持 `value` / `keywords` 搜索匹配 |
| `<x-ui::command.empty>` | `<div>` | `command-empty` | 无匹配项时显示（`x-show="visibleCount === 0" x-cloak`），空插槽回退 `__('ui::ui.empty.matches')` |
| `<x-ui::command.separator>` | `<div role="separator">` | `command-separator` | 分隔线；过滤后处于首尾或连续出现时自动隐藏 |
| `<x-ui::command.shortcut>` | `<span>` | `command-shortcut` | 右对齐快捷键提示文本 |

### 典型组合结构
```blade
<x-ui::command>
    <x-ui::command.input placeholder="输入命令或搜索页面..." />
    <x-ui::command.list>
        <x-ui::command.empty>未找到匹配命令</x-ui::command.empty>

        <x-ui::command.group heading="快捷导航">
            <x-ui::command.item value="dashboard" keywords="home 首页" href="/dashboard" wire:navigate>
                <x-ui::icon name="layout-dashboard" />
                仪表盘
                <x-ui::command.shortcut>G D</x-ui::command.shortcut>
            </x-ui::command.item>
        </x-ui::command.group>

        <x-ui::command.separator />

        <x-ui::command.group heading="系统操作">
            <x-ui::command.item value="clear-cache" wire:click="clearCache">
                <x-ui::icon name="refresh-cw" /> 清除缓存
            </x-ui::command.item>
        </x-ui::command.group>
    </x-ui::command.list>
</x-ui::command>
```

---

## 3. Props 与正交契约

### `<x-ui::command>` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `remote` | `bool` | `false` | 是否启用远程搜索模式（关闭本地 DOM 过滤，改为防抖派发 `search` 事件） |
| `debounce` | `int` | `200` | 远程搜索 `search` 事件防抖毫秒数 |

### `<x-ui::command.input>` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `placeholder` | `?string` | `null` | 输入框占位文案，缺省取 `__('ui::ui.search')` |

### `<x-ui::command.group>` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `heading` | `?string` | `null` | 分组标题文本（为 `null` 时不渲染 `command-group-heading` 节点） |

### `<x-ui::command.item>` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | `''` | 参与本地过滤匹配的标识值（写入 `data-value`） |
| `keywords` | `?string` | `null` | 额外隐藏搜索关键词（写入 `data-keywords`，不显示在 UI 中） |
| `href` | `?string` | `null` | 非 `null` 时渲染 `<a>`，否则渲染 `<button type="button">` |
| `disabled` | `bool` | `false` | 禁用项（`<button>` 输出 `disabled`；`<a>` 移除 `href` 并输出 `aria-disabled="true"` + `tabindex="-1"`；均输出 `data-disabled`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 全部子组件透传宿主 `$attributes`，不输出默认 `class`。
- `<x-ui::command.input>` 的 `$attributes` 通过 `extraInputAttrs` 直接透传至内层 `<input>`。

---

## 4. 数据流、状态机与核心交互

### 过滤、高亮与 Livewire 4 协同
1. **本地搜索（`remote="false"`）**：
   - 监听 `query` 变化，按空白分词执行大小写不敏感的多词 AND 匹配（`matchesSearch`），检索范围覆盖 `data-value + data-keywords + textContent`。
   - 未命中项标记 `data-hidden`，同步调用 `syncGroupsAndSeparators` 自动隐藏空分组与边缘/连续分隔线，更新 `visibleCount`（为 `0` 时展示 `.empty`），并立即派发 `search` 事件。
2. **远程搜索（`remote="true"`）**：
   - 不执行本地隐藏（`visibleCount = items.length`），按 `debounce` 防抖派发 `search` 事件（`detail: { query }`）。
   - `observeListMutations` 监听列表子树 `childList` 变化，Livewire Morph 更新命令项后在微任务中自动重算 `visibleCount`、分组/分隔线与初始高亮。
3. **高亮与激活**：
   - `syncHighlight()` 默认高亮首个可见且未禁用的项，为其分配 `ui-opt-N` 并同步写入输入框 `aria-activedescendant`。
   - 按 `Enter` 调用 `activateHighlighted()`，触发当前高亮项（无高亮时取首项）的原生 `.click()`，天然兼容 `wire:click`、`x-on:click` 与 `<a href>` 导航。
4. **生命周期清理**：`destroy()` 取消防抖定时器并断开 `MutationObserver`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `search` | `{ query }` | 输入词变更时（`remote="true"` 防抖触发；`remote="false"` 立即触发） |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点位置 | 按键 | 行为 |
| --- | --- | --- |
| `.input` 搜索框 | `ArrowDown` / `ArrowUp` | 循环移动列表高亮（`data-highlighted`）并更新 `aria-activedescendant` |
| `.input` 搜索框 | `Enter` | 激活当前高亮命令项（触发原生 `click()`） |
| `.input` 搜索框 | `Escape` | 若 `query` 非空且**不在已打开的 `<dialog open>` 内**，则清空搜索词并阻止冒泡；位于弹窗内时直接放行由 `<dialog>` 关闭弹窗 |
| `.input` 搜索框（IME 组合态） | 任意键 | 检测到 `isComposing` / `keyCode === 229` 直接放行，避免中文输入法回车选词误触发命令 |
| 非输入框区域（容器内） | `ArrowDown` / `ArrowUp` / `Home` / `End` | 移动或跳转至首/尾可见项 |
| 非输入框区域（非命令项自身） | `Enter` | 激活当前高亮命令项 |

### ARIA 与焦点管理
- 搜索输入框声明 `role="combobox"`，动态维护 `aria-activedescendant`；列表声明 `role="listbox"`，命令项声明 `role="option"`，分组声明 `role="group"`。
- 悬停与键盘高亮互斥：`[data-slot='command-list']:not([data-has-highlight]) [data-slot='command-item']:hover` 配合 `onListPointerMove`，防止键盘滚动时出现双高亮。

---

## 6. 样式与主题契约

- 根容器：`border-radius: var(--radius-xl); background-color: var(--background-color-floating); box-shadow: var(--ring-color-default); overflow: hidden`。
- `.empty` 复用 `base.css` 的共享空态样式。
- 关键 **Theme Token**：`--radius-xl`、`--radius-md`、`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--background-color-muted`、`--border-color-default`、`--ring-color-default`、`--text-sm`、`--text-xs`、`--spacing (size-4)`、`--transition-duration-fast`、`--ease-ui`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式解耦**：不耦合弹窗外壳，既可页面内嵌也可放入 `<x-ui::dialog>` 作为 `⌘K` 命令面板。
- [ ] **弹窗内 `Escape` 优先关闭弹窗**：位于 `<dialog open>` 内时不拦截 `Escape`，符合常见 `⌘K` 弹窗直觉。
- [ ] **远程/本地双模与 IME 保护**：支持防抖 `search` 事件、`MutationObserver` 自动同步高亮及中文输入法防误触。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`.input`（`role="combobox"`）缺少 `aria-controls` 与 `aria-expanded` 绑定**：
   - **当前实现**：`command/input.blade.php` 为输入框设置了 `role="combobox"`，但未向 `partials.search-box` 传入 `ariaControls`，且 `command/list.blade.php` 未绑定 `x-id` 生成的 `id`，也未输出 `aria-expanded="true"`。
   - **待确认**：是否应在 `command/index.blade.php` 增加 `x-id="['ui-command-list']"` 并在 `.input` 与 `.list` 之间补齐 `aria-controls` + `aria-expanded="true"`？
2. **本地搜索模式每次输入仍立即派发 `search` 事件**：
   - **当前实现**：与 `Select` 相同，`remote="false"` 时每次 `query` 变化都会调用 `emitter?.flush(term)` 派发 `search`。
   - **待确认**：是否保持与 `Select` 一致（允许宿主监听本地搜索词），还是仅在 `remote="true"` 时派发？
