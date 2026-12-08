# Sidebar（应用侧边导航壳层）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::sidebar.provider>` · `<x-ui::sidebar>` · `<x-ui::sidebar.inset>` 等共 **19 个**子组件 |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（应用级响应式导航布局容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | `.provider`、根组件、`.rail`、`.trigger`、`.menu-button`：`@blaze`；其余 14 个结构子组件：`@blaze(fold: true)` |
| Alpine 模块 | `uiSidebar`（[sidebar.js](../../assets/js/components/sidebar.js)），复用 `search.js`（`isComposingEvent`）与 Alpine `x-trap` |
| 关键源码 | [sidebar/provider.blade.php](../../resources/views/components/sidebar/provider.blade.php) · [sidebar/index.blade.php](../../resources/views/components/sidebar/index.blade.php) · [sidebar/trigger.blade.php](../../resources/views/components/sidebar/trigger.blade.php) · [sidebar/menu-button.blade.php](../../resources/views/components/sidebar/menu-button.blade.php) · [sidebar/menu-sub-button.blade.php](../../resources/views/components/sidebar/menu-sub-button.blade.php) · [sidebar.css](../../assets/css/components/sidebar.css) · [sidebar.js](../../assets/js/components/sidebar.js) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供应用级双栏/侧边导航壳层，统一管理桌面端展开/折叠态（`offcanvas` 隐藏、`icon` 图标窄栏、`none` 固定常驻）与移动端抽屉态（`<= 767px` 固定抽屉 + 遮罩层 + 焦点陷阱）。
- 提供完整的侧边栏语义骨架：头部、可滚动内容区、底栏、分组、一级/二级导航菜单、徽章、分隔线、边缘折叠轨道（`.rail`）、切换触发器（`.trigger`）与主内容区（`.inset`）。
- 支持图标折叠态自动隐藏文案并激活菜单项右侧 `<x-ui::tooltip>` 提示，以及全局 `Cmd/Ctrl + B` 快捷键切换。

### 明确不负责（与宿主应用的边界）
- 不内置 Cookie / `localStorage` 状态持久化或路由匹配自动计算 `active`：当前激活态由 **Host Application** 在 `.menu-button` / `.menu-sub-button` 上显式传入 `:active`。
- 不接受多级导航树 JSON/数组配置：所有菜单分组、权限判断（`@can`）、折叠子菜单（可组合 `<x-ui::collapsible>`）均由宿主在 Blade 模板中声明（遵循 ADR-0006）。
- 不内置拖拽自由调整侧边栏宽度：需要用户拖拽改变宽度的工作区分栏应使用 `<x-ui::resizable.group>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::sidebar>` | 应用级响应式侧边导航壳层，含桌面折叠模式、移动端抽屉、菜单体系与快捷键 |
| `<x-ui::sheet>` | 通用按需弹出的侧边浮层面板，不承载应用主布局双栏与图标窄栏模式 |
| `<x-ui::resizable.group>` | 用户可拖拽调整比例的多面板分栏容器 |

---

## 2. 组合结构与插槽

### 全部 19 个子组件清单
| 组件 | 渲染元素 | `data-slot` | `@blaze` | 职责 |
| --- | --- | --- | --- | --- |
| `<x-ui::sidebar.provider>` | `<div>` | `sidebar-provider` | `@blaze` | 布局根与 Alpine 状态作用域（`x-data="uiSidebar(...)"`），定义 `--sidebar-*` 局部令牌 |
| `<x-ui::sidebar>` | `<div>` 遮罩 + `<aside>` | `sidebar-backdrop` + `sidebar` | `@blaze` | 侧边栏本体（含移动端遮罩与 `x-trap="sidebarMobileOpen"` 焦点陷阱） |
| `<x-ui::sidebar.inset>` | `<main>` | `sidebar-inset` | `fold: true` | 右侧/主内容区域；在 `variant="inset"` 下呈现内嵌圆角卡片表面 |
| `<x-ui::sidebar.header>` | `<div>` | `sidebar-header` | `fold: true` | 顶部固定区（带底部边框，常放品牌 Logo 或工作区切换器） |
| `<x-ui::sidebar.content>` | `<div>` | `sidebar-content` | `fold: true` | 中部弹性纵向滚动区（`flex: 1 1 0%; overflow-y: auto`） |
| `<x-ui::sidebar.footer>` | `<div>` | `sidebar-footer` | `fold: true` | 底部固定区（带顶部边框，常放用户菜单） |
| `<x-ui::sidebar.rail>` | `<button>` | `sidebar-rail` | `@blaze` | 侧边栏外缘隐形点击轨道（`tabindex="-1"`、`cursor: ew-resize`），点击切换开合 |
| `<x-ui::sidebar.trigger>` | `<div>`（**Trigger Container**） | `sidebar-trigger` | `@blaze` | 切换侧边栏开合的触发器容器；默认渲染 `panel-left` 图标按钮，支持默认插槽自定义 |
| `<x-ui::sidebar.separator>` | `<div role="separator">` | `sidebar-separator` | `fold: true` | 侧边栏内部分隔线 |
| `<x-ui::sidebar.group>` | `<div>` | `sidebar-group` | `fold: true` | 导航分组容器 |
| `<x-ui::sidebar.group-label>` | `<div>` | `sidebar-group-label` | `fold: true` | 分组标题（`icon` 折叠态自动隐藏） |
| `<x-ui::sidebar.group-content>` | `<div>` | `sidebar-group-content` | `fold: true` | 分组内容包裹容器 |
| `<x-ui::sidebar.menu>` | `<ul>` | `sidebar-menu` | `fold: true` | 一级导航菜单列表 |
| `<x-ui::sidebar.menu-item>` | `<li>` | `sidebar-menu-item` | `fold: true` | 一级菜单项（相对定位，承载右侧 `.menu-badge`） |
| `<x-ui::sidebar.menu-button>` | `<a>` 或 `<button>`（可选包 `<x-ui::tooltip>`） | `sidebar-menu-button` | `@blaze` | 一级菜单按钮/链接，支持 `active`、`size`、`tooltip`、`disabled` |
| `<x-ui::sidebar.menu-badge>` | `<span>` | `sidebar-menu-badge` | `fold: true` | 菜单项右侧数字/状态角标（`tabular-nums`，`icon` 折叠态自动隐藏） |
| `<x-ui::sidebar.menu-sub>` | `<ul>` | `sidebar-menu-sub` | `fold: true` | 二级子菜单列表（带左侧缩进竖线，`icon` 折叠态自动隐藏） |
| `<x-ui::sidebar.menu-sub-item>` | `<li>` | `sidebar-menu-sub-item` | `fold: true` | 二级子菜单项 |
| `<x-ui::sidebar.menu-sub-button>` | `<a>` 或 `<button>` | `sidebar-menu-sub-button` | `fold: true` | 二级子菜单按钮/链接，支持 `href`、`active`、`disabled` |

### 典型组合结构
```blade
<x-ui::sidebar.provider :open="true" collapsible="icon">
    <x-ui::sidebar variant="inset" side="left">
        <x-ui::sidebar.header>工作区</x-ui::sidebar.header>
        <x-ui::sidebar.content>
            <x-ui::sidebar.group>
                <x-ui::sidebar.group-label>核心菜单</x-ui::sidebar.group-label>
                <x-ui::sidebar.group-content>
                    <x-ui::sidebar.menu>
                        <x-ui::sidebar.menu-item>
                            <x-ui::sidebar.menu-button href="/dashboard" wire:navigate :active="true" tooltip="仪表盘">
                                <x-ui::icon name="layout-dashboard" />
                                <span>仪表盘</span>
                            </x-ui::sidebar.menu-button>
                            <x-ui::sidebar.menu-badge>12</x-ui::sidebar.menu-badge>
                        </x-ui::sidebar.menu-item>
                    </x-ui::sidebar.menu>
                </x-ui::sidebar.group-content>
            </x-ui::sidebar.group>
        </x-ui::sidebar.content>
        <x-ui::sidebar.footer>账号设置</x-ui::sidebar.footer>
        <x-ui::sidebar.rail />
    </x-ui::sidebar>

    <x-ui::sidebar.inset>
        <header class="flex items-center gap-2 border-b p-3">
            <x-ui::sidebar.trigger />
            <span>页面标题</span>
        </header>
        <div class="p-4">{{-- 主内容 --}}</div>
    </x-ui::sidebar.inset>
</x-ui::sidebar.provider>
```

---

## 3. Props 与正交契约

### `<x-ui::sidebar.provider>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `true` | 桌面端初始展开状态 |
| `collapsible` | `string` | `'offcanvas'` | 默认折叠模式（`'offcanvas'` \| `'icon'` \| `'none'`），可被内层 `<x-ui::sidebar>` 覆写 |
| `shortcut` | `bool` | `true` | 是否启用全局 `Cmd/Ctrl + B` 快捷键切换侧边栏 |

### `<x-ui::sidebar>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `side` | `string` | `'left'` | 仅 `'right'` 生效，其余回退 `'left'` | 侧边栏停靠方向（`right` 桌面设 `order: 2`、移动端右侧滑出） |
| `variant` | `string` | `'sidebar'` | 经 `ComponentVariant::resolve($variant, 'sidebar', ['sidebar', 'floating', 'inset'])` 校验；非法值抛 `InvalidArgumentException` | 侧边栏视觉形态：`sidebar`（常规贴边）、`floating`（四周留白悬浮圆角卡片）、`inset`（主内容区呈现圆角内嵌卡片） |
| `collapsible` | `?string` | `null` | 白名单 `['offcanvas', 'icon', 'none']`；未传或非法时继承 `.provider` 的 `collapsible` | 覆写当前侧边栏的折叠模式 |

### `<x-ui::sidebar.menu-button>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `href` | `?string` | `null` | 非 `null` 渲染 `<a>`，否则渲染 `<button type="button">` | 导航链接地址（可透传 `wire:navigate`） |
| `active` | `bool` | `false` | 为真时输出 `data-active` 与 `aria-current="page"` | 是否为当前激活导航项 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg'])` 校验；非法值抛 `InvalidArgumentException` | 按钮最小高度与字号（`sm: --spacing (h-7)`、`md: --spacing (h-8)`、`lg: 3rem`） |
| `tooltip` | `?string` | `null` | 非空字符串时自动包裹 `<x-ui::tooltip>`（`side="right"`），仅在桌面 `icon` 折叠态可见 | 图标窄栏模式下的悬停提示文案 |
| `disabled` | `bool` | `false` | 按钮模式输出 `disabled`，链接模式移除 `href` 并输出 `aria-disabled="true"` + `tabindex="-1"` | 禁用态 |

### `<x-ui::sidebar.menu-sub-button>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `href` | `?string` | `null` | 非 `null` 渲染 `<a>`，否则渲染 `<button type="button">` |
| `active` | `bool` | `false` | 为真时输出 `data-active` 与 `aria-current="page"` |
| `disabled` | `bool` | `false` | 禁用态（同 `.menu-button` 双路径处理） |

### 正交属性契约
- **`variant`（形态变体）**：位于 `<x-ui::sidebar>`，支持 `['sidebar', 'floating', 'inset']`（默认 `sidebar`）。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：位于 `<x-ui::sidebar.menu-button>`，支持 `['sm', 'md', 'lg']`（默认 `md`）。

### 属性透传规则
- `.menu-button` 与 `.menu-sub-button` 执行 `$attributes->except(['disabled'])->merge($meta)`，防止原始 `disabled` 误透传至 `<a>` 标签；其余子组件直接 `$attributes->merge(...)`。

---

## 4. 数据流、状态机与核心交互

### 桌面端 vs 移动端双态模型
1. **双布尔状态**：`uiSidebar` 维护桌面态 `open`（对外 getter `sidebarOpen`）与移动抽屉态 `mobileOpen`（对外 getter `sidebarMobileOpen`）。
2. **断点同步（`<= 767px`）**：
   - `isMobile()` 基于 `window.matchMedia('(max-width: 767px)')` 实时判定。
   - `toggle()` 在移动端翻转 `mobileOpen`，在桌面端翻转 `open`。
   - 监听 `MediaQueryList.change`：当视口从移动端放大至桌面端时，自动将 `mobileOpen` 重置为 `false`，避免遗留半透明遮罩或焦点陷阱。
3. **按需全局监听与清理（ADR-0005）**：
   - `_syncKeydownBinding()` 仅在 `this.shortcut || this.mobileOpen` 时向 `window` 注册 `keydown` 监听，其余情况自动卸载。
   - `destroy()` 中彻底移除 `window.keydown` 与 `MediaQueryList.change` 监听器。
4. **快捷方式与顶层弹层礼让**：
   - `Escape` 仅在 `mobileOpen` 为真且页面当前不存在打开的 `dialog[open], [popover]:popover-open` 时关闭移动抽屉，防止误关内部弹窗或下拉菜单。
   - `Cmd/Ctrl + B`（不含 `Shift`/`Alt`、非 IME 组合态）自动检测事件 `composedPath()`，若焦点位于 `INPUT`、`TEXTAREA`、`SELECT`、`contentEditable`、`ESOBOY-EDITOR` 或 `[data-slot="editor"]` 内则直接放行（避免与富文本加粗快捷键冲突）。

### 对外事件清单
- 当前实现无自定义对外事件（仅暴露 Alpine 状态与方法 `toggleSidebar()` / `setOpen(state)` / `closeSidebarMobile()`）。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 作用域 | 按键 | 行为 |
| --- | --- | --- |
| 全局（非输入/编辑器内，`shortcut="true"`） | `Cmd + B` / `Ctrl + B` | 切换桌面展开/折叠或移动端抽屉开关 |
| 移动端抽屉打开态（无顶层 Dialog/Popover） | `Escape` | 关闭移动端抽屉 |
| 移动端抽屉打开态 | `Tab` / `Shift + Tab` | 由 `<aside x-trap="sidebarMobileOpen">` 将焦点限制在抽屉内部 |

### ARIA 与焦点管理
- 移动端打开抽屉时，`<div data-slot="sidebar-backdrop" aria-hidden="true">` 拦截外部点击关闭抽屉，`<aside>` 激活 Alpine `x-trap` 锁定焦点。
- `.menu-button` / `.menu-sub-button` 激活项输出 `aria-current="page"`。
- 默认 `.trigger` 内部 `<x-ui::button>` 绑定动态 `aria-expanded` 与本地化 `aria-label`（`ui::ui.toggle_sidebar`）。
- `.rail` 设置 `tabindex="-1"` 与 `aria-label`，作为指针快捷轨道不干扰键盘 Tab 顺序。

### 关键边界场景
- **图标窄栏模式（`collapsible="icon"`）**：桌面折叠时宽度收缩至 `--sidebar-width-icon`（`3rem`），CSS 自动隐藏 `.group-label`、`.menu-badge`、`.menu-sub` 以及 `.menu-button > span:not([data-slot='icon'])`；同时放开 `.menu-item > [data-slot='tooltip'] > [data-slot='tooltip-content']` 显示右侧文字提示（展开态或移动端抽屉态则自动隐藏该 Tooltip）。
- **RTL 移动端滑出**：移动端隐藏态 `translateX(±100%)` 完整支持 `:dir(rtl)` 与 `side="left|right"` 四象限组合。
- **角标避让**：当 `.menu-item` 包含 `.menu-badge` 时，CSS 通过 `:has([data-slot='sidebar-menu-badge'])` 自动为 `.menu-button` 增加 `padding-inline-end: 2rem`，防止文字与角标重叠。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，在 `[data-slot='sidebar-provider']` 上声明局部可覆写令牌：
  - 宽度：`--sidebar-width: 16rem`、`--sidebar-width-icon: 3rem`
  - 色彩：`--sidebar-bg: var(--background-color-surface-sunken)`、`--sidebar-fg: var(--text-color-default)`、`--sidebar-accent: var(--background-color-muted)`、`--sidebar-accent-fg: var(--text-color-default)`、`--sidebar-border: var(--border-color-default)`
- 关键全局 **Theme Token**：
  - 表面与阴影：`--background-color-canvas`、`--background-color-overlay`（移动端遮罩）、`--ring-color-default`、`--shadow-control`、`--shadow-surface`、`--shadow-dialog`
  - 层级与圆角：`z-40`（遮罩为 `calc(var(z-40) - 1)`）、`--radius-lg`、`--radius-md`、`--radius-sm`、`--radius-xl`
  - 尺寸与动效：`--spacing (h-6..9) {sm,md}`、`--text-sm{,-xs}`、`--spacing (size-4)`、`--transition-duration-fast`、`--transition-duration-normal`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **19 个细粒度组合子组件**：覆盖 Provider、侧栏本体、主内容 Inset、头/内容/底、分组、一二级菜单、角标、分隔线、边缘轨道与触发器。
- [ ] **三种视觉形态 + 三种折叠模式**：`sidebar|floating|inset` 与 `offcanvas|icon|none` 独立正交。
- [ ] **富文本编辑器快捷键礼让**：`Cmd/Ctrl + B` 显式放行 `ESOBOY-EDITOR`、`[data-slot="editor"]` 及表单输入元素，避免与加粗快捷键冲突。
- [ ] **图标窄栏 Tooltip 自动切换**：仅在桌面 `icon` 折叠态展示右侧 Tooltip，展开态与移动端抽屉自动隐藏。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`collapsible="none"` 时 `toggle()` 仍会翻转 `open` 状态**：
   - **当前实现**：当设置 `collapsible="none"` 时，点击 `.trigger` 或按 `Cmd/Ctrl + B` 仍会调用 `this.open = !this.open`，导致 `<aside>` 挂上 `data-closed` 且 `.trigger` 按钮的 `aria-expanded` 变为 `"false"`，尽管 CSS 对 `data-collapsible='none'` 不改变宽度。
   - **待确认**：在 `collapsible === 'none'` 且非移动端时，`toggle()` 是否应直接空操作返回？
2. **缺少开合状态持久化与 `x-modelable="open"` 双向绑定**：
   - **当前实现**：`sidebar/provider.blade.php` 未声明 `x-modelable="open"`，也未在 `toggle()` 时派发 `change` / `sidebar-change` 事件，宿主若想将侧边栏展开态持久化到 Cookie/Session 或同步至 Livewire 较难直接监听。
   - **待确认**：是否需要为 `<x-ui::sidebar.provider>` 补充 `x-modelable="open"` 或派发状态变更事件？
3. **禁用态链接 `.menu-button` / `.menu-sub-button` 未补充 `role="link"`**：
   - **当前实现**：与 `<x-ui::button>` 不同，当 `.menu-button` 或 `.menu-sub-button` 同时传入 `href` 与 `disabled` 时，移除了 `href` 并添加了 `aria-disabled="true"` 与 `tabindex="-1"`，但未补充 `role="link"`。
   - **待确认**：是否需要与 `<x-ui::button>` 对齐，为禁用态 `<a>` 补充 `role="link"`？
4. **自定义 `.trigger` 插槽未自动代理 `aria-expanded`**：
   - **当前实现**：`sidebar/trigger.blade.php` 仅在无默认插槽时于内置 `<x-ui::button>` 上绑定 `x-bind:aria-expanded`，当宿主传入自定义触发元素时未像 `collapsible.trigger` 那样代理 `aria-expanded`。
   - **待确认**：是否需要为自定义 `.trigger` 插槽补充 `aria-expanded` 代理？
5. **`sidebar/provider.blade.php` 未校验 `collapsible` 合法性**：
   - **当前实现**：`sidebar/index.blade.php` 对 `collapsible` 做了白名单检查 `['offcanvas', 'icon', 'none']`，但 `sidebar/provider.blade.php` 直接将原始 `$collapsible` 传入 JS 配置。
   - **待确认**：是否应在 `provider.blade.php` 中做同样的白名单归一化？
