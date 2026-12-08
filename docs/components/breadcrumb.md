# Breadcrumb（面包屑导航）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::breadcrumb>`（子组件：`.list` · `.item` · `.link` · `.page` · `.separator` · `.ellipsis`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（纯服务端渲染，无 JS，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.ellipsis`：`@blaze`；`.separator`：`@blaze(fold: true, unsafe: ['slot'])`；`.list`、`.item`、`.link`、`.page`：`@blaze(fold: true)` |
| Alpine 模块 | 无（纯语义 HTML + CSS） |
| 关键源码 | [breadcrumb/index.blade.php](../../resources/views/components/breadcrumb/index.blade.php) · [breadcrumb/list.blade.php](../../resources/views/components/breadcrumb/list.blade.php) · [breadcrumb/link.blade.php](../../resources/views/components/breadcrumb/link.blade.php) · [breadcrumb/page.blade.php](../../resources/views/components/breadcrumb/page.blade.php) · [breadcrumb/separator.blade.php](../../resources/views/components/breadcrumb/separator.blade.php) · [breadcrumb/ellipsis.blade.php](../../resources/views/components/breadcrumb/ellipsis.blade.php) · [breadcrumb.css](../../assets/css/components/breadcrumb.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 展示当前页面在应用信息层级中的位置路径，帮助用户理解上下文并快速跳转至任意上级页面。
- 提供符合 WAI-ARIA Breadcrumb 模式的语义化 `<nav>` + `<ol>` 结构，支持自定义分隔符与折叠省略指示符（`.ellipsis`）。

### 明确不负责（与宿主应用的边界）
- 不接受 `:items` 路由数组自动生成路径，也不自动读取 Laravel 路由表：层级项、权限条件与省略折叠逻辑均由 **Host Application** 在 Blade 模板中显式声明（遵循 ADR-0006）。
- 不内置折叠下拉弹出逻辑：如需点击省略号展开被折叠的中间层级，由宿主将 `<x-ui::breadcrumb.ellipsis>` 组合放入 `<x-ui::dropdown-menu.trigger>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::breadcrumb>` | 线性页面层级路径回溯导航（纯展示 + 链接跳转） |
| `<x-ui::navigation-menu>` | 顶部主导航栏，支持多组下拉面板 |
| `<x-ui::steps>` | 线性流程步骤进度指示器，强调先后步骤状态而非 URL 层级 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::breadcrumb>` | `<nav>` | `breadcrumb` | 导航地标容器，默认 `aria-label="{{ __('ui::ui.breadcrumb') }}"` |
| `<x-ui::breadcrumb.list>` | `<ol>` | `breadcrumb-list` | 有序路径列表，自动换行（`flex-wrap: wrap`） |
| `<x-ui::breadcrumb.item>` | `<li>` | `breadcrumb-item` | 单个路径节点容器 |
| `<x-ui::breadcrumb.link>` | `<a>` | `breadcrumb-link` | 可点击的上级页面链接，天然透传 `wire:navigate` |
| `<x-ui::breadcrumb.page>` | `<span>` | `breadcrumb-page` | 当前所在页（不可点击），输出 `role="link"`、`aria-disabled="true"`、`aria-current="page"` |
| `<x-ui::breadcrumb.separator>` | `<li role="presentation" aria-hidden="true">` | `breadcrumb-separator` | 层级分隔符；未传插槽内容时默认渲染 `chevron-right` 图标，传入插槽（如 `/`）则显示自定义内容 |
| `<x-ui::breadcrumb.ellipsis>` | `<span>` | `breadcrumb-ellipsis` | 省略号图标容器，内置 `<span data-slot="sr-only">{{ __('ui::ui.more') }}</span>` 屏幕阅读器文案 |

### 典型组合结构
```blade
<x-ui::breadcrumb>
    <x-ui::breadcrumb.list>
        <x-ui::breadcrumb.item>
            <x-ui::breadcrumb.link href="/" wire:navigate>首页</x-ui::breadcrumb.link>
        </x-ui::breadcrumb.item>
        <x-ui::breadcrumb.separator />
        <x-ui::breadcrumb.item>
            <x-ui::breadcrumb.ellipsis />
        </x-ui::breadcrumb.item>
        <x-ui::breadcrumb.separator />
        <x-ui::breadcrumb.item>
            <x-ui::breadcrumb.link href="/components" wire:navigate>组件</x-ui::breadcrumb.link>
        </x-ui::breadcrumb.item>
        <x-ui::breadcrumb.separator />
        <x-ui::breadcrumb.item>
            <x-ui::breadcrumb.page>Breadcrumb</x-ui::breadcrumb.page>
        </x-ui::breadcrumb.item>
    </x-ui::breadcrumb.list>
</x-ui::breadcrumb>
```

---

## 3. Props 与正交契约

### `<x-ui::breadcrumb.link>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `href` | `?string` | `null` | 目标页面链接地址 |

- 其余子组件均无自定义 Props，全部透传宿主 `$attributes`（例如宿主可在 `<x-ui::breadcrumb>` 上覆写 `aria-label`，或在 `.link` 上透传 `wire:navigate`）。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（字号固定 `--text-sm`）。

---

## 4. 数据流、状态机与核心交互

- 纯服务端渲染组件，零 Alpine 状态与事件监听，天然支持 Livewire 局部 Morph 与 `wire:navigate` SPA 导航。
- `.separator` 通过 `UiAttributes::hasSlotContent($slot)` 剥离 Livewire Morph 注释标记后再判断是否为空插槽，避免在 Livewire 模板条件块中将空插槽误判为非空而丢失默认箭头图标。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点位置 | 按键 | 行为 |
| --- | --- | --- |
| `.link` | `Tab` / `Shift + Tab` | 在可点击路径链接之间按文档流移动焦点 |
| `.link` | `Enter` | 导航至目标页面 |

### ARIA 与语义契约
- 根节点 `<nav>` 自动提供本地化 `aria-label="{{ __('ui::ui.breadcrumb') }}"`。
- `.page` 声明 `role="link"`、`aria-disabled="true"`、`aria-current="page"`，准确向屏幕阅读器传达当前页语义且不进入 Tab 顺序。
- `.separator` 声明 `role="presentation"` 与 `aria-hidden="true"`，避免读屏器逐个朗读分隔符号。
- `.ellipsis` 内置 `sr-only` 本地化文本 `__('ui::ui.more')`。

### 关键边界场景
- **长路径与窄屏换行**：`.list` 启用 `flex-wrap: wrap` 与 `overflow-wrap: break-word`，在移动端自动折行而不溢出容器。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Theme Token**：`--text-sm`、`--text-color-muted`（链接与分隔符默认色）、`--text-color-default`（悬停/聚焦链接与当前页文本色）、`--radius-sm`、`--ring-color-focus`、`--spacing (size-3.5)`（分隔符图标）、`--spacing (size-4)`（省略号图标）、`--transition-duration-fast`、`--ease-ui`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **零 JS 纯语义结构**：符合 WAI-ARIA Breadcrumb 最佳实践（`<nav>` + `<ol>` + `aria-current="page"` + `aria-hidden` 分隔符）。
- [ ] **Livewire Morph 注释安全**：`.separator` 经 `UiAttributes::hasSlotContent` 检测，避免空条件槽丢失默认图标。
- [ ] **组合式折叠**：`.ellipsis` 可直接与 `<x-ui::dropdown-menu>` 组合呈现折叠层级。

### 需要您重点确认的潜在疑问 / 边界行为
1. **默认分隔符 `chevron-right` 在 RTL 布局下未自动水平翻转**：
   - **当前实现**：`breadcrumb.css` 未对 `[data-slot='breadcrumb-separator']:dir(rtl) svg` 应用 `transform: scaleX(-1)`，在阿拉伯语/希伯来语等 RTL 界面下默认右箭头方向与阅读流相反。
   - **待确认**：是否应在 `breadcrumb.css` 中为默认图标补充 RTL 水平镜像？
2. **`.ellipsis` 渲染为非交互 `<span>`**：
   - **当前实现**：`.ellipsis` 渲染为 `<span>`，当宿主将其直接放入 `<x-ui::dropdown-menu.trigger>` 时，若未再套一层 `<button>`，键盘用户无法通过 `Tab` 聚焦省略号展开下拉菜单。
   - **待确认**：在文档示例中明确建议用 `<button type="button">` 包裹 `.ellipsis`，还是保持现状？
