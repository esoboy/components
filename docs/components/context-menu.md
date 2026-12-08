# Context Menu（右键上下文菜单）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::context-menu>`（子组件：`.trigger` · `.content` · `.item` · `.checkbox-item` · `.radio-group` · `.radio-item` · `.group` · `.label` · `.separator` · `.shortcut`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | `.trigger`：`@blaze(fold: true)`；根组件、`.content` 及代理子组件：`@blaze` |
| Alpine 模块 | `uiMenu`（[menu.js](../../assets/js/components/menu.js)），组合扩展 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [context-menu/index.blade.php](../../resources/views/components/context-menu/index.blade.php) · [context-menu/trigger.blade.php](../../resources/views/components/context-menu/trigger.blade.php) · [context-menu/content.blade.php](../../resources/views/components/context-menu/content.blade.php) · [menu.js](../../assets/js/components/menu.js) · [menu.css](../../assets/css/components/menu.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 在指定触发区域拦截浏览器原生右键菜单（`contextmenu.prevent`），并在鼠标指针坐标处弹出基于原生 Popover API（`popover="auto"`）的自定义操作菜单，同时自动钳制在视口安全边距内防止溢出。
- 复用 `<x-ui::dropdown-menu>` 的全部菜单项子组件、键盘上下漫游与 Typeahead 匹配能力。

### 明确不负责（与宿主应用的边界）
- 不提供多级子菜单封装（未提供 `.sub` / `.sub-trigger` / `.sub-content` 别名组件）。
- 不支持 `wire:model` 受控开关（未声明 `open` prop 与 `x-modelable`）。
- 不内置移动端长按模拟手势：仅响应原生 `contextmenu` 事件。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::context-menu>` | 右键在指针坐标处定位弹出，面向区域级快捷操作 |
| `<x-ui::dropdown-menu>` | 左键点击按钮触发，锚定在触发元素边缘，支持多级子菜单与 `wire:model` |
| `<x-ui::menubar>` | 顶栏水平菜单条 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::context-menu>` | `<div>` | `context-menu` | 根节点，挂载 `x-data="uiMenu({ context: true })"` |
| `<x-ui::context-menu.trigger>` | `<div>`（**Trigger Container**） | `context-menu-trigger` | `x-ref="trigger"`，监听 `x-on:contextmenu.prevent="openAt($event)"` |
| `<x-ui::context-menu.content>` | `<div popover="auto" wire:ignore.self>` | `context-menu-content` | 菜单浮层，`role="menu"`、`tabindex="-1"`，无锚定方向属性（由 `openAt` 绝对坐标定位） |
| `.item` / `.checkbox-item` / `.radio-group` / `.radio-item` / `.group` / `.label` / `.separator` / `.shortcut` | 委托至 `<x-ui::dropdown-menu.*>` | `menu-*` | 语义与 Props 与 Dropdown Menu 完全一致 |

### 典型组合结构
```blade
<x-ui::context-menu>
    <x-ui::context-menu.trigger class="flex h-32 items-center justify-center rounded-lg border border-dashed">
        在此区域点击右键
    </x-ui::context-menu.trigger>

    <x-ui::context-menu.content>
        <x-ui::context-menu.item wire:click="rename">重命名</x-ui::context-menu.item>
        <x-ui::context-menu.item wire:click="copyLink">复制链接</x-ui::context-menu.item>
        <x-ui::context-menu.separator />
        <x-ui::context-menu.item status="danger" wire:click="delete">删除</x-ui::context-menu.item>
    </x-ui::context-menu.content>
</x-ui::context-menu>
```

---

## 3. Props 与正交契约

- `<x-ui::context-menu>`、`.trigger`、`.content` 均无自定义 Props，全部透传宿主 `$attributes`。
- 菜单项子组件（`.item` / `.checkbox-item` / `.radio-item` / `.label`）的 Props 与 `<x-ui::dropdown-menu.*>` 完全一致。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：仅 `.item` 支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**（面板最小宽 `9rem`，上限 `calc(100vw - 1rem)`）。

---

## 4. 数据流、状态机与核心交互

- **坐标弹出流程（`uiMenu.openAt(event)`）**：
  1. 检测 `isDisabled(this.$root)`，禁用时直接返回。
  2. 执行 `event.preventDefault()` 抑制浏览器原生右键菜单，调用 `show()` 与 `_sync(true)` 打开 Top Layer 浮层（因 `.content` 未设置 `data-side`/`data-align`/`data-offset`，`uiPopover` 仅打开面板而不覆盖其坐标）。
  3. 在 `$nextTick()` 中读取面板实测宽高（缺省回退 `180 × 120`），通过 `clamp(clientX, 8, window.innerWidth - width - 8)` 与 `clamp(clientY, 8, window.innerHeight - height - 8)` 写入 `position: fixed; left; top`，保证在视口右/底边缘右键时面板自动回退不溢出。
  4. 自动聚焦首个可用菜单项（无可用项时聚焦面板自身）。
- **Morph 保护**：`.content` 声明 `wire:ignore.self`，保护展开态免受 Livewire Morph 重置。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 右键菜单打开时 |
| `ui-close` | — | 右键菜单关闭时 |
| `ui-menu-selected` | `{ source }` | 菜单项选中关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点位置 | 按键 | 行为 |
| --- | --- | --- |
| `.content` 内 | `ArrowDown` / `ArrowUp` / `Home` / `End` | 循环移动菜单项焦点 |
| `.content` 内 | 可打印字符 | 500ms 缓冲前缀 Typeahead 快速跳转 |
| `.content` 内 | `Escape` | 关闭菜单并将焦点归还触发区域 |
| `.content` 内 | `Tab` | 关闭菜单并允许焦点自然流转 |

### ARIA 与焦点管理
- 面板声明 `role="menu"` 与 `tabindex="-1"`，打开后自动聚焦首个可用菜单项。
- 禁用态通过根节点 `[data-disabled]` / `[aria-disabled="true"]` 阻断右键弹出。

---

## 6. 样式与主题契约

- 复用 `menu.css` 与 `base.css` 的菜单面板和菜单项样式；`[data-slot='context-menu-content']` 最小宽度为 `9rem`（略宽于 `dropdown-menu-content` 的 `8rem`）。
- 关键 **Theme Token** 与 `<x-ui::dropdown-menu>` 完全一致。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **坐标钳制定位**：右键坐标自动限制在距视口边缘至少 `8px` 范围内，不会溢出屏幕。
- [ ] **复用 Dropdown Menu 生态**：菜单项、勾选、单选、分隔线、快捷键零重复实现。

### 需要您重点确认的潜在疑问 / 边界行为
1. **缺少子菜单（`.sub` / `.sub-trigger` / `.sub-content`）别名组件**：
   - **当前实现**：`dropdown-menu` 与 `menubar` 均提供 `.sub*` 子组件，但 `context-menu` 目录下未提供（宿主目前只能混写 `<x-ui::dropdown-menu.sub>`）。
   - **待确认**：是否需要为 `context-menu` 补齐 `.sub` / `.sub-trigger` / `.sub-content` 别名包装？
2. **键盘呼出（`Shift + F10` / `ContextMenu` 键）与移动端长按未内置**：
   - **当前实现**：`.trigger` 仅监听 `x-on:contextmenu.prevent="openAt($event)"`，键盘用户若在触发区域内按 `Shift + F10` 在部分系统上坐标可能为 `(0, 0)`，且 iOS Safari 触摸长按默认不派发 `contextmenu`。
   - **待确认**：是否需要增强键盘坐标回退（当 `clientX === 0 && clientY === 0` 时回退到触发元素中心）？
3. **`uiMenu({ context: true })` 存在未消费参数**：
   - **当前实现**：`context-menu/index.blade.php` 传入了 `{ context: true }`，但 `menu.js` 中 `uiMenu({ open = false } = {})` 并未读取 `context` 参数。
   - **待确认**：可顺手清理冗余参数，或未来计划用其区分行为？
