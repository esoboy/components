# Pagination（分页）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::pagination>`（子组件：`.content` · `.item` · `.link` · `.previous` · `.next` · `.ellipsis` · `.jump`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | **Composable Component**（支持手动组合与 Laravel `Paginator` 快捷驱动双模式，非 **Livewire Form Control**） |
| `@blaze` 策略 | `.content` / `.item` / `.link`：`@blaze(fold: true)`；根组件与 `.previous` / `.next` / `.ellipsis` / `.jump`：`@blaze` |
| Alpine 模块 | `uiPaginationJump`（[pagination.js](../../assets/js/components/pagination.js)，仅挂载在 `.jump`） |
| 关键源码 | [pagination/index.blade.php](../../resources/views/components/pagination/index.blade.php) · [pagination/link.blade.php](../../resources/views/components/pagination/link.blade.php) · [pagination/jump.blade.php](../../resources/views/components/pagination/jump.blade.php) · [pagination.js](../../assets/js/components/pagination.js) · [pagination.css](../../assets/css/components/pagination.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供语义化分页导航栏（`<nav role="navigation">`），同时支持**完全手动组合模式**与 **Laravel Paginator 自动渲染模式**（全面兼容 `LengthAwarePaginator`、`Paginator` / `simplePaginate` 与 `CursorPaginator`）。
- 无缝衔接 Livewire 4 `WithPagination`（`previousPage` / `gotoPage` / `nextPage` / `setPage`）以及常规 URL / `wire:navigate` SPA 跳转，并内置可选的结果摘要（`summary`）与输入跳页控件（`jumpable` / `.jump`）。

### 明确不负责（与宿主应用的边界）
- 不内置每页条数选择器（`perPage`）或数据查询：每页条数切换归属 `<x-ui::data-table.page-rows>` 或宿主自定义 `<x-ui::select>`。
- 当传入 `paginator` 且 `!$paginator->hasPages()`（仅 1 页或空数据）时，组件不渲染任何 DOM。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::pagination>` | 通用独立分页组件，可单独用于卡片列表、搜索结果或与任意 Laravel 分页器配合 |
| `<x-ui::data-table.pagination>` | `<x-ui::data-table.footer>` 内的轻量封装，通过 `@aware` 自动注入 `paginator`/`livewire`/`size` 并关闭独立 `summary` |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::pagination>` | `<nav role="navigation">` | `pagination` / `pagination-summary` | 分页根容器；传入 `paginator` 时自动渲染摘要、页码列表与可选跳页器，否则渲染默认插槽 |
| `<x-ui::pagination.content>` | `<ul>` | `pagination-content` | 页码横向列表容器 |
| `<x-ui::pagination.item>` | `<li>` | `pagination-item` | 单个页码/控制项容器 |
| `<x-ui::pagination.link>` | `<a>`（有 `href`）或 `<button type="button">` | `pagination-link` | 页码链接/按钮，支持 `active`（`aria-current="page"`）、`disabled`、`navigate` 与 `size` |
| `<x-ui::pagination.previous>` | `<x-ui::pagination.link>` | `pagination-previous` | “上一页”按钮（含 `chevron-left` 图标，默认文案 `__('ui::ui.previous_page')`） |
| `<x-ui::pagination.next>` | `<x-ui::pagination.link>` | `pagination-next` | “下一页”按钮（含 `chevron-right` 图标，默认文案 `__('ui::ui.next_page')`） |
| `<x-ui::pagination.ellipsis>` | `<span>` | `pagination-ellipsis` | 省略号占位（含 `ellipsis` 图标与 `sr-only` 的 `__('ui::ui.more_pages')`） |
| `<x-ui::pagination.jump>` | `<div>` + `<x-ui::input-group>` | `pagination-jump` / `pagination-jump-label` | 快捷跳页输入框与确认按钮，挂载 `uiPaginationJump` |

### 典型用法示例
```blade
{{-- 1. Laravel Paginator + Livewire 驱动模式 --}}
<x-ui::pagination :paginator="$posts" livewire jumpable :on-each-side="1" />

{{-- 2. 组合式手动模式 --}}
<x-ui::pagination size="sm">
    <x-ui::pagination.content>
        <x-ui::pagination.item>
            <x-ui::pagination.previous href="?page=1" navigate />
        </x-ui::pagination.item>
        <x-ui::pagination.item>
            <x-ui::pagination.link href="?page=2" active navigate>2</x-ui::pagination.link>
        </x-ui::pagination.item>
        <x-ui::pagination.item>
            <x-ui::pagination.ellipsis />
        </x-ui::pagination.item>
        <x-ui::pagination.item>
            <x-ui::pagination.next href="?page=3" navigate />
        </x-ui::pagination.item>
    </x-ui::pagination.content>
</x-ui::pagination>
```

---

## 3. Props 与正交契约

### `<x-ui::pagination>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `paginator` | `mixed` | `null` | Laravel `LengthAwarePaginator`、`Paginator` 或 `CursorPaginator` 实例；为 `null` 时走手动插槽模式 |
| `size` | `string` | `'md'` | 控件尺寸，经 `ComponentSize::resolve()` 校验（`CONTROL`）；非法值抛 `InvalidArgumentException` |
| `livewire` | `bool` | `false` | 为 `true` 时渲染 `wire:click` 按钮调用 Livewire 分页方法；为 `false` 时渲染 `<a href>` |
| `navigate` | `bool` | `false` | 非 Livewire 模式下为所有页码链接添加 `wire:navigate`（也可直接在根节点透传 `wire:navigate`） |
| `pageName` | `?string` | `null` | 分页参数名；缺省依次读取 `$paginator->getPageName()` / `getCursorName()`，否则回退 `'cursor'` 或 `'page'` |
| `onEachSide` | `?int` | `null` | `LengthAwarePaginator` 当前页两侧展示页码数（通过 `$paginator->onEachSide()` 设置） |
| `summary` | `bool` | `true` | 是否在左侧渲染结果范围摘要（仅 `LengthAwarePaginator` 生效） |
| `jumpable` | `bool` | `false` | 是否在右侧渲染 `<x-ui::pagination.jump>` 跳页输入框（仅 `LengthAwarePaginator` 且 `last > 0` 生效） |

### 关键子组件 Props 清单
- **`.link`**：`href`（`?string`）、`active`（`bool`，默认 `false`）、`disabled`（`bool`，默认 `false`）、`navigate`（`bool`，默认 `false`）、`size`（`?string`，经 `ComponentSize::BUTTON` 校验，支持 `xs|sm|md|lg|icon-xs|icon-sm|icon|icon-lg`）。
- **`.previous` / `.next`**：`href`（`?string`）、`disabled`（`bool`）、`navigate`（`bool`）。
- **`.jump`**：`current`（`int`，默认 `1`）、`last`（`int`，默认 `1`）、`size`（`ComponentSize::CONTROL`，默认 `'md'`）、`pageName`（`string`，默认 `'page'`）、`label`（`?string`，默认 `__('ui::ui.jump_to')`）、`buttonLabel`（`?string`，默认 `__('ui::ui.jump')`）。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：根节点与 `.jump` 支持 `ComponentSize::CONTROL`（`xs` \| `sm` \| `md` \| `lg`，默认 `md`）；`.link` 额外支持 `ComponentSize::BUTTON` 方形图标刻度（`icon-xs` \| `icon-sm` \| `icon` \| `icon-lg`）。

### 属性透传规则
- 根节点消费并剥离 `wire:navigate`（转为内部 `$shouldNavigate` 下发给链接），其余属性透传至 `<nav>`。
- `.previous` 与 `.next` 自动合并 `aria-label`（上一页 / 下一页），所有其他属性透传至内部 `<x-ui::pagination.link>`。

---

## 4. 数据流、状态机与核心交互

### 分页器类型与动作路由
| Paginator 类型 | `livewire="true"` 绑定动作 | `livewire="false"` 链接行为 | 摘要 / 页码 / 跳页 |
| --- | --- | --- | --- |
| `LengthAwarePaginator` | `previousPage` / `gotoPage(page, pageName)` / `nextPage` | `<a href="..." rel="prev|next">` + 可选 `wire:navigate` | 支持全部（摘要、滑窗页码、`...`、跳页） |
| `Paginator`（simple） | `previousPage` / `nextPage` | `<a href="..." rel="prev|next">` + 可选 `wire:navigate` | 仅上一页 / 下一页 |
| `CursorPaginator` | `setPage(encodedCursor, cursorName)` | `<a href="..." rel="prev|next">` + 可选 `wire:navigate` | 仅上一页 / 下一页 |

范围摘要使用 `ui::ui.pagination_showing`，覆写时请保留 `:from`、`:to` 和 `:total`。英文示例为 `Showing 11–20 of 120`。数据表的 `.count` 也使用这条翻译。简单分页与游标分页默认省略总数摘要。

### 快捷跳页流程（`uiPaginationJump`）
1. 用户在数字输入框输入目标页码后按 `Enter` 或点击右侧提交按钮触发 `submit()`。
2. 校验输入为 `[1, last]` 区间内的整数（`Number.isInteger(n) && n >= 1 && n <= this.last`），不合法或空输入直接忽略。
3. 路由分发：
   - 若处于 Livewire 组件上下文且 `typeof this.$wire?.$id === 'string' && typeof this.$wire?.gotoPage === 'function'`，直接调用 `this.$wire.gotoPage(n, this.pageName)`。
   - 否则向外派发 `ui-page-jump` 事件（`detail: { page: n, pageName }`），交由宿主处理。
4. 清空输入框 `this.page = ''`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-page-jump` | `{ page: number, pageName: string }` | `.jump` 提交有效页码且无可用 `this.$wire.gotoPage` 时 |

---

## 5. 无障碍与边界条件

### 键盘交互
| 焦点区域 | 按键 | 行为 |
| --- | --- | --- |
| 页码 / 上下页链接或按钮 | `Enter`（`<a>` / `<button>`）、`Space`（`<button>`） | 触发分页导航或 Livewire 翻页 |
| 跳页数字输入框 | `Enter` | 阻止表单默认提交并执行 `submit()` |
| 跳页确认按钮 | `Enter` / `Space` | 执行 `submit()` |

### ARIA 与焦点契约
- 根节点输出 `<nav role="navigation" aria-label="{{ __('ui::ui.pagination') }}">`。
- 当前激活页码输出 `aria-current="page"` 与 `data-active`。
- 禁用态：`<button>` 输出原生 `disabled` + `data-disabled`；`<a>` 移除 `href` 并输出 `aria-disabled="true"`、`tabindex="-1"` 与 `data-disabled`。
- 省略号内嵌 `<span data-slot="sr-only">{{ __('ui::ui.more_pages') }}</span>` 供屏幕阅读器理解跳页区间。

### 关键边界场景
- **隐藏数字框原生步进箭头**：`pagination.css` 隐藏 `input[type='number']` 的浏览器默认增减按钮（`appearance: textfield` 及 `::-webkit-*-spin-button`），保持 `5.5rem` 紧凑宽度。
- **多分页器共存**：通过 `page-name` prop 或自动读取 `$paginator->getPageName()` / `getCursorName()`，并为每个页码与省略号项生成带 `pageName` 前缀的稳定 `wire:key`（`paginator-{pageName}-page-{page}`），避免同页多个分页器互相干扰。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`。
- 当存在 `data-has-summary` 时，根节点主轴对齐从 `center` 自动切换为 `space-between`。
- 关键 **Theme Token**：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`、`--radius-md`、`--text-sm{,-sm,-xs}`、`--spacing (size-4)`、`--text-color-default`、`--text-color-muted`、`--background-color-muted`、`--background-color-field`、`--border-color-strong`、`--color-focus`、`--ring-color-focus`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **全分页器兼容**：统一支持 `LengthAwarePaginator`、`Paginator`、`CursorPaginator` 与纯手动组合模式。
- [ ] **Livewire 4 & SPA 导航双轨**：支持 `livewire` 动作调用与 `href` + `wire:navigate` 无刷新导航。
- [ ] **多分页器隔离**：自动推断 `pageName` / `cursorName` 并生成独立 `wire:key`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`.jump` 的 `last` 上限在 Livewire 筛选后不会随 Morph 自动更新**：
   - **当前实现**：`pagination/jump.blade.php` 通过 `x-data="uiPaginationJump({ pageName, last })"` 初始化 `this.last`；当 Livewire 筛选导致总页数从 20 变为 3 且 `.jump` 节点被 Morph 原地复用时，Alpine 不会重新执行 `x-data`，`this.last` 仍停留在旧值 `20`（反之总页数变多时用户无法跳到超出初始 `last` 的页码）。
   - **待确认**：是否应在 `submit()` 中实时读取 `<input max="...">` 属性（或增加 `data-last` / `wire:key`），确保总页数动态变化后校验始终准确？
2. **非 Livewire 模式下 `jumpable="true"` 不会自动页面跳转**：
   - **当前实现**：当 `livewire="false"` 时，`uiPaginationJump.submit()` 在检测到无 `this.$wire.gotoPage` 后仅派发 `ui-page-jump` 自定义事件，不会修改 `window.location` 跳转。
   - **待确认**：非 Livewire 模式下是否预期由宿主监听 `ui-page-jump` 自行导航，还是组件应基于当前 URL 构造 `?{pageName}={n}` 自动跳转？
3. **`.link` 禁用态 `<a>` 未补充 `role="link"`**：
   - **当前实现**：与 `<x-ui::button>` 相比，`pagination/link.blade.php` 在禁用 `<a>` 时移除了 `href` 并添加了 `aria-disabled="true"` 与 `tabindex="-1"`，但未补充 `role="link"`。
   - **待确认**：是否需要对齐 `<x-ui::button>` 补上 `role="link"`？
4. **`onEachSide` 直接修改传入的 `$paginator` 实例**：
   - **当前实现**：`pagination/index.blade.php` 在渲染期直接调用 `$paginator->onEachSide(...)`，若同一页面多处复用同一分页器实例会产生副作用。
   - **待确认**：是否符合预期（常规每页仅渲染一处分页器）？
