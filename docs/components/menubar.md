# Menubar（应用菜单栏）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::menubar>`（子组件：`.menu` · `.trigger` · `.content` · `.item` · `.checkbox-item` · `.radio-group` · `.radio-item` · `.group` · `.label` · `.separator` · `.shortcut` · `.sub` · `.sub-trigger` · `.sub-content`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | `.trigger`：`@blaze(fold: true)`；根组件、`.menu`、`.content` 及代理子组件：`@blaze` |
| Alpine 模块 | `uiMenubar` + `uiMenu`（[menu.js](../../assets/js/components/menu.js)），组合扩展 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [menubar/index.blade.php](../../resources/views/components/menubar/index.blade.php) · [menubar/menu.blade.php](../../resources/views/components/menubar/menu.blade.php) · [menubar/trigger.blade.php](../../resources/views/components/menubar/trigger.blade.php) · [menubar/content.blade.php](../../resources/views/components/menubar/content.blade.php) · [menu.js](../../assets/js/components/menu.js) · [menu.css](../../assets/css/components/menu.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供桌面应用程序风格的水平顶栏菜单条（`role="menubar"`，如“文件 / 编辑 / 视图 / 帮助”），由多个顶层 `.menu` 组成。
- 支持桌面级跨菜单交互：任一菜单展开后，鼠标滑过同栏其他顶层 `.trigger` 自动切换展开；在已展开的下拉菜单内按 `ArrowLeft` / `ArrowRight`（RTL 自适应）直接切换至相邻顶层菜单。

### 明确不负责（与宿主应用的边界）
- 不承担网站主导航与 Mega Menu 大型图文导航面板（请使用 `<x-ui::navigation-menu>`）。
- 不承担全局快捷键监听（`.shortcut` 仅为视觉展示文本，快捷键绑定由 **Host Application** 处理）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::menubar>` | 桌面应用命令菜单栏（`role="menubar"`），固定按钮栏样式，悬停滑切仅在已有菜单打开时生效 |
| `<x-ui::navigation-menu>` | 网站/应用页面导航栏（`<nav>`），支持直接悬停展开图文面板与页面链接 `aria-current="page"` |
| `<x-ui::dropdown-menu>` | 单个独立按钮触发的下拉菜单 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::menubar>` | `<div role="menubar">` | `menubar` | 顶栏容器，挂载 `uiMenubar()` 管理顶层触发器左右方向键漫游 |
| `<x-ui::menubar.menu>` | `<div>` | `menubar-menu` | 单个顶层菜单作用域，挂载 `uiMenu()` |
| `<x-ui::menubar.trigger>` | `<div role="menuitem" tabindex="0">` | `menubar-trigger` | `x-ref="trigger"`，支持点击展开、方向键打开及“已展开态悬停切换” |
| `<x-ui::menubar.content>` | `<div popover="auto" wire:ignore.self>` | `menubar-content` | 顶层下拉菜单面板，`role="menu"`，固定 `side="bottom"`、`align="start"`、`offset="8"` |
| `.item` / `.checkbox-item` / `.radio-group` / `.radio-item` / `.group` / `.label` / `.separator` / `.shortcut` / `.sub` / `.sub-trigger` / `.sub-content` | 委托至 `<x-ui::dropdown-menu.*>` | `menu-*` / `dropdown-menu-sub*` | 与 Dropdown Menu 完全共享 |

### 典型组合结构
```blade
<x-ui::menubar>
    <x-ui::menubar.menu>
        <x-ui::menubar.trigger>文件</x-ui::menubar.trigger>
        <x-ui::menubar.content>
            <x-ui::menubar.item wire:click="newFile">新建 <x-ui::menubar.shortcut>⌘N</x-ui::menubar.shortcut></x-ui::menubar.item>
            <x-ui::menubar.item wire:click="save">保存 <x-ui::menubar.shortcut>⌘S</x-ui::menubar.shortcut></x-ui::menubar.item>
        </x-ui::menubar.content>
    </x-ui::menubar.menu>

    <x-ui::menubar.menu>
        <x-ui::menubar.trigger>编辑</x-ui::menubar.trigger>
        <x-ui::menubar.content>
            <x-ui::menubar.item wire:click="undo">撤销</x-ui::menubar.item>
            <x-ui::menubar.item wire:click="redo">重做</x-ui::menubar.item>
        </x-ui::menubar.content>
    </x-ui::menubar.menu>
</x-ui::menubar>
```

---

## 3. Props 与正交契约

- `<x-ui::menubar>`、`.menu`、`.trigger`、`.content` 均无自定义 Props，透传全部宿主 `$attributes`。
- 其余菜单项子组件（`.item` / `.checkbox-item` / `.radio-item` / `.label` / `.sub-trigger`）的 Props 与 `<x-ui::dropdown-menu.*>` 完全一致。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：仅 `.item` 支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**（顶栏高度固定 `--spacing (h-9)`，下拉面板最小宽 `12rem`）。

---

## 4. 数据流、状态机与核心交互

- **顶栏导航（`uiMenubar`）**：监听 `keydown`，在所有可见 `[data-slot="menubar-trigger"]` 间以 `orientation: 'horizontal', loop: true` 循环移动焦点（自动感知 RTL）。
- **展开态悬停滑切**：`.trigger` 监听 `pointerenter`，当 `$event.pointerType !== 'touch' && !open` 且同栏存在任意 `[data-slot=menubar-content]:popover-open` 时，自动调用 `openMenu('first')` 打开当前菜单（并借助原生 `popover="auto"` 自动收起上一个打开的同级菜单）。
- **菜单内左右跨栏切换**：在 `[data-slot="menubar-content"]` 中按 `ArrowLeft` / `ArrowRight`（且当前焦点不在 `[data-slot="menu-sub-trigger"]` 上）时，`uiMenu.onMenuKeydown` 自动查找同栏上一个/下一个 `.trigger`（RTL 自动翻转步进），关闭当前菜单并聚焦点击相邻触发器以展开相邻菜单。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 某个菜单或子菜单打开时 |
| `ui-close` | — | 某个菜单或子菜单关闭时 |
| `ui-menu-selected` | `{ source }` | 菜单项选中关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点位置 | 按键 | 行为 |
| --- | --- | --- |
| 顶栏 `.trigger`（闭合态） | `ArrowLeft` / `ArrowRight` / `Home` / `End` | 水平循环切换顶层菜单焦点（RTL 自适应） |
| 顶栏 `.trigger` | `Enter` / `Space` / `ArrowDown` | 展开菜单并聚焦首项 |
| 顶栏 `.trigger` | `ArrowUp` | 展开菜单并聚焦末项 |
| 展开的 `.content` 内 | `ArrowDown` / `ArrowUp` / `Home` / `End` | 垂直循环漫游菜单项 |
| 展开的 `.content` 内（非子菜单触发项） | `ArrowLeft` / `ArrowRight` | 关闭当前菜单并直接展开相邻顶层菜单 |
| 展开的 `.content` 内 | 可打印字符 / `Escape` / `Tab` | Typeahead 快速跳转 / 关闭并归还焦点 / 关闭 |

### ARIA 与焦点管理
- 根节点声明 `role="menubar"`；`.trigger` 声明 `role="menuitem"`、`aria-haspopup="menu"` 与动态 `aria-expanded`、`data-open`。
- 面板声明 `role="menu"`、`tabindex="-1"`。

---

## 6. 样式与主题契约

- `[data-slot='menubar']`：高度 `--spacing (h-9)`，内边距 `0.25rem`，圆角 `--radius-lg`，`1px solid var(--border-color-default)`，`--background-color-canvas` 与 `--shadow-control`。
- `[data-slot='menubar-content']`：最小宽度 `12rem`（宽于 `dropdown-menu-content` 的 `8rem`）。
- 关键 **Theme Token**：`--spacing (h-9)`、`--radius-lg`、`--radius-md`、`--background-color-canvas`、`--border-color-default`、`--background-color-muted`、`--text-color-default`、`--shadow-control`、`--ring-color-focus`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **桌面级跨菜单切换**：展开态鼠标滑切 + 菜单内 `ArrowLeft`/`ArrowRight` 跨栏切换（含 RTL 翻转）。
- [ ] **完整子菜单与状态项支持**：完整委托 `dropdown-menu.*` 子组件。

### 需要您重点确认的潜在疑问 / 边界行为
1. **顶栏 `.trigger` 未使用 Roving Tabindex**：
   - **当前实现**：每个 `<x-ui::menubar.trigger>` 均输出 `tabindex="0"`，键盘用户按 `Tab` 离开菜单栏时需要逐一经过每个顶层触发器；按 WAI-ARIA Menubar 规范，整个菜单栏通常应作为单一 Tab 停靠点（仅当前激活项 `tabindex="0"`，其余 `tabindex="-1"`）。
   - **待确认**：是否需要升级为 Roving Tabindex，还是保持全部 `tabindex="0"`？
2. **二级子菜单内按 `ArrowRight` 不能继续跨栏切换下一个顶层菜单**：
   - **当前实现**：跨栏逻辑仅在 `panel.dataset.slot === 'menubar-content'` 时生效，进入 `.sub-content` 后按 `ArrowRight` 无动作（按 `ArrowLeft` 可正常退回父级子菜单触发项）。
   - **待确认**：是否需要支持在子菜单非嵌套项上按 `ArrowRight` 关闭整条链并切到下一个顶层菜单？
