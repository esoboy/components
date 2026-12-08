# Item（列表条目容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::item>`（子组件：`.group` · `.header` · `.media` · `.content` · `.title` · `.description` · `.actions` · `.footer` · `.separator`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（纯结构容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | 除 `.separator` 为 `@blaze` 外，其余 9 个模板均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + CSS `:has()` 布局自适应） |
| 关键源码 | [item/index.blade.php](../../resources/views/components/item/index.blade.php) · [item/group.blade.php](../../resources/views/components/item/group.blade.php) · [item/media.blade.php](../../resources/views/components/item/media.blade.php) · [item/separator.blade.php](../../resources/views/components/item/separator.blade.php) · [item.css](../../assets/css/components/item.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供标准化的横向列表条目布局原语，用于组织“左侧媒体（图标/缩略图/头像）+ 中间标题与描述 + 右侧操作区”以及可选的整行顶部/底部扩展区。
- 支持传入 `href` 将条目切换为可悬停、可聚焦的整行链接 `<a>`，并通过 `<x-ui::item.group>` 与 `<x-ui::item.separator>` 形成一致间距的垂直条目列表。

### 明确不负责（与宿主应用的边界）
- 不内置勾选框、选中态或拖拽排序状态机：需要选择或排序交互时由 **Host Application** 在 `.actions` 或外部组合对应组件。
- 不接受数据数组自动渲染列表：每一条 `<x-ui::item>` 均由宿主通过 `@foreach` 声明式拼接（遵循 ADR-0006）。
- 不承担复杂多栏表头/分页/筛选的数据展示：结构化表格归属 `<x-ui::table>` / `<x-ui::data-table>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::item>` | 轻量级横向列表行，强调媒体+文案+动作的高密度条目排布 |
| `<x-ui::card>` | 独立块级内容面板，带表面描边与独立底栏 |
| `<x-ui::description-list>` | 语义 `<dl>` 键值对属性展示列表 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::item.group>` | `<div role="list">` | `item-group` | 垂直条目列表容器，按子项 `data-size` 自动调整列表间距 |
| `<x-ui::item>` | `<div>` 或 `<a>` | `item` | 单条列表项；传 `href` 时切换渲染 `<a>` |
| `<x-ui::item.header>` | `<div>` | `item-header` | 条目顶部全宽辅助行（`flex-basis: 100%`） |
| `<x-ui::item.media>` | `<div>` | `item-media` | 左侧媒体槽位（图标、缩略图或头像）；存在描述时自动顶对齐微调 |
| `<x-ui::item.content>` | `<div>` | `item-content` | 中间弹性内容列（`flex: 1 1 0%; min-width: 0`） |
| `<x-ui::item.title>` | `<div>` | `item-title` | 条目标题文本 |
| `<x-ui::item.description>` | `<p>` | `item-description` | 条目弱化描述段落 |
| `<x-ui::item.actions>` | `<div>` | `item-actions` | 右侧操作按钮区（`flex-shrink: 0`） |
| `<x-ui::item.footer>` | `<div>` | `item-footer` | 条目底部全宽辅助行（`flex-basis: 100%`） |
| `<x-ui::item.separator>` | `<x-ui::separator>` | `separator` + `data-item-separator` | 条目间水平分隔线 |

### 典型组合结构
```blade
<x-ui::item.group>
    <x-ui::item variant="outline" href="/projects/1" wire:navigate>
        <x-ui::item.media variant="icon">
            <x-ui::icon name="folder" />
        </x-ui::item.media>
        <x-ui::item.content>
            <x-ui::item.title>Esoboy UI</x-ui::item.title>
            <x-ui::item.description>Laravel 13 + Livewire 4 组件库</x-ui::item.description>
        </x-ui::item.content>
        <x-ui::item.actions>
            <x-ui::badge variant="secondary">进行中</x-ui::badge>
        </x-ui::item.actions>
    </x-ui::item>
    <x-ui::item.separator />
</x-ui::item.group>
```

---

## 3. Props 与正交契约

### `<x-ui::item>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `UiAttributes::slot()` -> `ComponentVariant::resolve()` 校验；非法值抛 `InvalidArgumentException` | 条目表面形态（`default` 透明底 / `secondary` 次级背景 / `outline` 描边） |
| `size` | `string` | `'md'` | 经 `UiAttributes::slot()` -> `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制内边距、子项间距、字号与 `media[variant=image]` 尺寸 |
| `href` | `?string` | `null` | 非 `null` 即切换渲染 `<a>` 并输出 `href` | 整行导航链接，可配合透传 `wire:navigate` |

### `<x-ui::item.media>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve($variant, 'default', ['default', 'icon', 'image'])` 校验；非法值抛 `InvalidArgumentException` | 媒体呈现形态：`default`（自由尺寸）、`icon`（固定 SVG 为 `--spacing (size-4)`）、`image`（方形裁剪容器：`md: 2.5rem` / `sm: 2rem` / `xs: 1.5rem`） |

其余 8 个子组件均无自定义 Props。

### 正交属性契约
- **`variant`（形态变体）**：
  - `<x-ui::item>`：支持 `['default', 'secondary', 'outline']`（默认 `default`）。
  - `<x-ui::item.media>`：支持 `['default', 'icon', 'image']`（默认 `default`）。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：`<x-ui::item>` 支持 `['xs', 'sm', 'md']`（默认 `md`）。

### 属性透传规则
- `<x-ui::item>` 通过 `UiAttributes::slot()` 组装 `data-slot`、`data-variant`、`data-size` 与 `href` 后与 `$attributes->merge()` 合并透传。
- `<x-ui::item.separator>` 透传全部属性给底层 `<x-ui::separator orientation="horizontal">` 并附加 `data-item-separator`。

---

## 4. 数据流、状态机与核心交互

- **零客户端状态**：无 Alpine 模块，无自定义事件。
- **Livewire 4 协同**：传入 `href` 时可直接透传 `wire:navigate` 实现无刷新导航；列表渲染时可在 `<x-ui::item>` 上直接绑定 `wire:key`。
- **CSS 结构联动**：
  - `item-group` 通过 `:has(> [data-slot='item'][data-size='sm'])`（`gap: 0.625rem`）与 `:has(> [data-slot='item'][data-size='xs'])`（`gap: 0.5rem`）自动压缩列表行间距（默认 `1rem`）。
  - 当条目内存在 `item-description` 时，`[data-slot='item']:has(> [data-slot='item-content'] > [data-slot='item-description']) > [data-slot='item-media']` 自动将左侧媒体切换为顶对齐并下移 `0.125rem` 与标题基线视觉对齐。

---

## 5. 无障碍与边界条件

### 键盘与焦点
- 常规 `<div>` 模式不参与焦点流。
- 传入 `href` 渲染 `<a>` 时，支持原生 `Tab` 聚焦与 `Enter` 激活，`:focus-visible` 显示 `--color-focus` 边框与 `--ring-color-focus` 焦点环。

### ARIA 与嵌套约束
- `<x-ui::item.group>` 默认输出 `role="list"`。
- 当 `<x-ui::item href="...">` 渲染为 `<a>` 时，**Host Application** 不应在 `.actions` 内放置交互式 `<button>` 或嵌套 `<a>`（违反 HTML 交互元素不可嵌套规范）。

### 关键边界场景
- **长文本截断友好**：`item-content` 设置了 `min-width: 0`，允许内部标题或描述安全配合 Tailwind `truncate` 截断而不撑爆 Flex 行。
- **自动换行**：`item` 根容器为 `flex-wrap: wrap`，使得 `item-header` 与 `item-footer`（`flex-basis: 100%`）天然独占首尾整行。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，基于 `[data-slot='item*']`、`[data-variant]`、`[data-size]` 与 `[data-item-separator]` 选择器。
- 关键 **Theme Token**：
  - 颜色与表面：`--text-color-default`、`--text-color-muted`、`--background-color-surface-sunken`（`secondary`）、`--border-color-default`（`outline`）、`--background-color-muted`（链接悬停）、`--color-focus`、`--ring-color-focus`
  - 尺寸与圆角：`--radius-lg`、`--radius-sm`、`--text-sm{,-sm,-xs}`、`--spacing (size-4)`
  - 动效：`--transition-duration-fast`、`--ease-ui`
- `item-media` 内部 `svg` 默认 `pointer-events: none; flex-shrink: 0;`；`variant="image"` 内部 `img` 自动 `width: 100%; height: 100%; object-fit: cover;`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式条目结构**：10 个细粒度子组件覆盖群组、媒体、内容、动作、头尾扩展与分隔线。
- [ ] **服务端标签决策**：传入 `href` 自动切换为 `<a>` 并激活悬停与焦点环样式。
- [ ] **正交变体与尺寸**：`item` 支持 `default|secondary|outline` 与 `xs|sm|md`；`item.media` 独立支持 `default|icon|image`。
- [ ] **基线视觉微调**：存在 `item-description` 时自动将 `item-media` 切换为顶对齐微偏移。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`item.group` 声明了 `role="list"`，但 `<x-ui::item>` 未声明 `role="listitem"`**：
   - **当前实现**：`item/group.blade.php` 输出 `role="list"`，但 `item/index.blade.php` 仅输出 `<div>` 或 `<a>`，未设置 `role="listitem"`。按照 ARIA 规范，`role="list"` 的直接语义子项应为 `role="listitem"`（且若渲染 `<a>` 直接挂 `role="listitem"` 会覆盖链接语义）。
   - **待确认**：是移除 `item.group` 的 `role="list"`（改回中性容器），还是为非链接 `<x-ui::item>` 补充 `role="listitem"`？
2. **`item` 在 `size="sm"` / `size="xs"` 时，`item-title` 字号未随尺寸缩放**：
   - **当前实现**：`item.css` 在 `[data-slot='item'][data-size='sm']` 与 `xs` 上缩小了根节点字号，并对 `xs` 的 `item-description` 单独设置了 `font-size: var(--text-xs)`，但 `[data-slot='item-title']` 硬编码了 `font-size: var(--text-sm)` 且无 `sm`/`xs` 覆写，导致小尺寸条目下标题字号与 `md` 相同。
   - **待确认**：这是有意保持标题最小可读字号，还是应让 `item-title` 继承 `font-size` 或随 `sm`/`xs` 同步缩放？
3. **`item.separator` 与 `item.group` 的 `gap` 叠加产生偏大间距**：
   - **当前实现**：`item-group` 默认 `gap: 1rem`，而 `[data-slot='item-group'] > [data-item-separator]` 又额外增加 `margin-block: 0.5rem`，导致带分隔线的相邻条目间总间距达到 `3rem`（`1rem + 0.5rem + 1px + 0.5rem + 1rem`）。
   - **待确认**：是否需要减小 `item-separator` 的 `margin-block`，或在 `item-group` 含分隔线时收紧 `gap`？
4. **链接模式 `<x-ui::item href="...">` 缺少 `disabled` 支持**：
   - **当前实现**：与 `<x-ui::button>` 不同，`item` 未暴露 `disabled` prop，无法以统一契约禁用整行链接条目。
   - **待确认**：是否需要为 `item` 补充 `disabled` 禁用态支持？
