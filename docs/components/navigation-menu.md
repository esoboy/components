# Navigation Menu（导航菜单）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::navigation-menu>`（子组件：`.list` · `.item` · `.trigger` · `.content` · `.link`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件、`.list`、`.trigger`、`.link`：`@blaze(fold: true)`；`.item`、`.content`：`@blaze` |
| Alpine 模块 | `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）+ 锚点定位引擎（[anchor.js](../../assets/js/core/anchor.js)） |
| 关键源码 | [navigation-menu/index.blade.php](../../resources/views/components/navigation-menu/index.blade.php) · [navigation-menu/item.blade.php](../../resources/views/components/navigation-menu/item.blade.php) · [navigation-menu/trigger.blade.php](../../resources/views/components/navigation-menu/trigger.blade.php) · [navigation-menu/content.blade.php](../../resources/views/components/navigation-menu/content.blade.php) · [navigation-menu/link.blade.php](../../resources/views/components/navigation-menu/link.blade.php) · [menu.css](../../assets/css/components/menu.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供语义化 `<nav>` 顶部水平导航菜单，支持直接跳转链接（`.link`）与带悬停/点击下拉面板的富内容导航分组（`.trigger` + `.content`）。
- 适合官网顶部导航栏、产品功能 Mega Menu 与应用主导航，天然兼容 Livewire `wire:navigate` 透传。

### 明确不负责（与宿主应用的边界）
- 不承担桌面命令栏语义（`role="menubar"` / `role="menu"` / Typeahead）：应用命令栏请使用 `<x-ui::menubar>`。
- 不内置移动端汉堡折叠菜单：窄屏响应布局由 **Host Application** 配合 `<x-ui::sheet>` 或 `<x-ui::drawer>` 组合实现。
- 不自动根据当前 URL 计算激活态：`.link` 的 `:active` 由宿主通过 `request()->routeIs(...)` 等方式显式传入。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::navigation-menu>` | 语义 `<nav>` 导航栏，支持直接悬停展开自由排版的下拉面板（基于 `uiPopover`） |
| `<x-ui::menubar>` | 桌面应用命令菜单栏（`role="menubar"`），仅在已有菜单展开时悬停滑切 |
| `<x-ui::breadcrumb>` | 展示当前页面层级路径的面包屑导航 |
| `<x-ui::sidebar>` | 垂直侧边栏导航体系 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::navigation-menu>` | `<nav>` | `navigation-menu` | 导航地标根节点 |
| `<x-ui::navigation-menu.list>` | `<ul>` | `navigation-menu-list` | 水平 Flex 导航项列表 |
| `<x-ui::navigation-menu.item>` | `<li>` | `navigation-menu-item` | 单个导航项，挂载 `uiPopover({ hoverDelay: 120, closeDelay: 150 })` |
| `<x-ui::navigation-menu.trigger>` | `<div role="button" tabindex="0">` | `navigation-menu-trigger` | `x-ref="trigger"`，支持点击与非触控悬停展开，末尾自动附带可旋转 `chevron-down` 图标 |
| `<x-ui::navigation-menu.content>` | `<div popover="auto" wire:ignore.self>` | `navigation-menu-content` | Top Layer 下拉内容面板，固定 `side="bottom"`、`align="start"`、`offset="8"`，鼠标移入保持展开 |
| `<x-ui::navigation-menu.link>` | `<a>` | `navigation-menu-link` | 导航链接，支持 `href` 与 `active`（输出 `data-active` 与 `aria-current="page"`），可置于 `.item` 或 `.content` 内部 |

### 典型组合结构
```blade
<x-ui::navigation-menu aria-label="主导航">
    <x-ui::navigation-menu.list>
        <x-ui::navigation-menu.item>
            <x-ui::navigation-menu.trigger>产品</x-ui::navigation-menu.trigger>
            <x-ui::navigation-menu.content class="grid w-[28rem] grid-cols-2 gap-2 p-3">
                <x-ui::navigation-menu.link href="/analytics" wire:navigate>数据分析</x-ui::navigation-menu.link>
                <x-ui::navigation-menu.link href="/automation" wire:navigate>自动化工作流</x-ui::navigation-menu.link>
            </x-ui::navigation-menu.content>
        </x-ui::navigation-menu.item>

        <x-ui::navigation-menu.item>
            <x-ui::navigation-menu.link href="/pricing" :active="request()->routeIs('pricing')" wire:navigate>
                定价
            </x-ui::navigation-menu.link>
        </x-ui::navigation-menu.item>
    </x-ui::navigation-menu.list>
</x-ui::navigation-menu>
```

---

## 3. Props 与正交契约

### `<x-ui::navigation-menu.link>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `href` | `?string` | `null` | 链接目标地址 |
| `active` | `bool` | `false` | 是否为当前激活页；为真时输出 `data-active` 与 `aria-current="page"` |

- 其余子组件（根组件、`.list`、`.item`、`.trigger`、`.content`）无自定义 Props，全部透传宿主 `$attributes`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（触发器与链接高度固定 `--spacing (h-9)`，下拉面板最小宽 `16rem`）。

---

## 4. 数据流、状态机与核心交互

- **悬停 + 点击双模触发**：
  - 每个 `.item` 独立实例化 `uiPopover({ hoverDelay: 120, closeDelay: 150 })`（即使该 `.item` 仅包含纯 `.link`）。
  - 鼠标移入 `.trigger`（过滤 `pointerType !== 'touch'`）延迟 `120ms` 展开 `.content`；移出延迟 `150ms` 关闭；移入 `.content` 立即 `show()` 取消关闭。
  - 点击或按 `Enter`/`Space` 调用 `toggle()`；因 `.content` 使用原生 `popover="auto"`，打开同一导航栏中的另一个 `.item` 时会自动收起前一个面板。
- **Livewire 4 协同**：`.content` 声明 `wire:ignore.self` 保护展开态；`.link` 直接透传 `wire:navigate`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 导航下拉面板打开时 |
| `ui-close` | — | 导航下拉面板关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点位置 | 按键 | 行为 |
| --- | --- | --- |
| `.trigger` | `Enter` / `Space` | 仅当 `$event.target === $el` 时切换面板开合 |
| 展开态任意位置 | `Escape` | 原生 `popover="auto"` 关闭当前下拉面板 |
| `.link` | `Enter` | 原生链接导航 |

### ARIA 与焦点管理
- 根节点使用原生 `<nav>` 语义地标（若页面有多个 `<nav>`，宿主应传入 `aria-label` 区分）。
- `.trigger` 声明 `role="button"`、`tabindex="0"` 与动态 `aria-expanded="true|false"`；展开态末尾箭头平滑旋转 `180deg`。
- `.link` 在 `active="true"` 时自动输出 `aria-current="page"`。

---

## 6. 样式与主题契约

- 样式集中在 `menu.css` 的 Navigation Menu 区块，面板表面与过渡继承自 `base.css` 的 `[popover][data-slot]`。
- 关键 **Theme Token**：`--spacing (h-9)`、`--radius-lg`、`--text-color-default`、`--background-color-muted`、`--spacing (size-3)`、`--text-sm`、`--ring-color-focus`、`--transition-duration-fast`、`--ease-ui`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **语义化导航结构**：`<nav>` -> `<ul>` -> `<li>` -> `<a>` + `aria-current="page"`。
- [ ] **悬停与点击双模**：桌面端支持悬停平滑展开，触控端过滤 `touch` 悬停改由点击切换。
- [ ] **自动指示图标旋转**：`.trigger` 展开时末尾 `chevron-down` 自动旋转 `180deg`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **展开态下再次点击 `.trigger` 存在与 `Popover` 相同的 `popover="auto"` light-dismiss 竞态**：
   - **当前实现**：`.content` 使用 `popover="auto"` 而 `.trigger` 使用 `x-on:click="toggle()"`，在展开状态下点击 `.trigger` 可能先被原生 light-dismiss 收起又被 `click` 重新打开。
   - **待确认**：与 `Popover` / `DropdownMenu` 一并排查并统一处理。
2. **键盘 `Tab` 离开 `.content` 后不会自动收起面板**：
   - **当前实现**：`.content` 仅监听 `pointerleave="scheduleClose()"`，未监听 `focusout`，纯键盘用户用 `Tab` 移出下拉面板后，面板仍会保持打开直到按 `Escape` 或打开下一个面板。
   - **待确认**：是否需要像 `HoverCard` 一样补充 `focusout` 延迟关闭？
3. **纯链接 `.item` 也会初始化 `uiPopover`**：
   - **当前实现**：`<x-ui::navigation-menu.item>` 固定挂载 `x-data="uiPopover({ hoverDelay: 120, closeDelay: 150 })"`，即使内部只有 `<x-ui::navigation-menu.link>` 而无 `.trigger`/`.content`。
   - **待确认**：虽然关闭态零全局开销，但是否接受每个纯链接项携带一个轻量 Alpine scope？
