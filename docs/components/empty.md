# Empty（空状态占位）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::empty>`（子组件：`.header` · `.media` · `.title` · `.description` · `.content`） |
| 分类 | 反馈与状态指示 |
| 组件形态 | **Composable Component**（纯服务端渲染，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与全部 5 个子组件均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端结构 + CSS Flexbox 居中排版） |
| 关键源码 | [empty/index.blade.php](../../resources/views/components/empty/index.blade.php) · [empty/header.blade.php](../../resources/views/components/empty/header.blade.php) · [empty/media.blade.php](../../resources/views/components/empty/media.blade.php) · [empty/title.blade.php](../../resources/views/components/empty/title.blade.php) · [empty/description.blade.php](../../resources/views/components/empty/description.blade.php) · [empty/content.blade.php](../../resources/views/components/empty/content.blade.php) · [empty.css](../../assets/css/components/empty.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 当列表、表格、搜索结果或独立页面区域无数据时，提供结构化、居中对齐的视觉占位与下一步引导（图标/插画、标题、说明文本与行动按钮）。

### 明确不负责（与宿主应用的边界）
- 不内置默认插画或预设文案：空态文案、图标与引导按钮全部由 **Host Application** 通过子组件组合声明（遵循 ADR-0006）。
- 不负责判断集合是否为空：空态条件分支（`@forelse ... @empty` / `@if ($items->isEmpty())`）归属宿主模板或表格组件。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::empty>` | 独立区域或页面的结构化空状态引导 |
| `<x-ui::alert>` | 带状态语义色的内联提示横幅 |
| `select-empty` / `command-empty` / `search-empty` | 下拉与命令面板内部的轻量单行空匹配提示，不复用 `<x-ui::empty>` |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::empty>` | `<div>` | `empty` | 根容器（Flex 纵向居中，`flex: 1 1 0%`，`text-align: center`） |
| `<x-ui::empty.header>` | `<div>` | `empty-header` | 头部组合容器（`max-width: 24rem`），通常包裹 `.media`、`.title`、`.description` |
| `<x-ui::empty.media>` | `<div>` | `empty-media` | 图标、头像或插画容器，支持 `variant="default\|icon"` |
| `<x-ui::empty.title>` | `<div>` | `empty-title` | 空态主标题 |
| `<x-ui::empty.description>` | `<p>` | `empty-description` | 空态说明段落（次要前景色） |
| `<x-ui::empty.content>` | `<div>` | `empty-content` | 行动操作区容器（`max-width: 24rem`），通常放置按钮或搜索框 |

### 典型组合结构
```blade
<x-ui::empty border>
    <x-ui::empty.header>
        <x-ui::empty.media variant="icon">
            <x-ui::icon name="inbox" />
        </x-ui::empty.media>
        <x-ui::empty.title>暂无项目</x-ui::empty.title>
        <x-ui::empty.description>创建一个新项目以开始协作与任务跟踪。</x-ui::empty.description>
    </x-ui::empty.header>
    <x-ui::empty.content>
        <x-ui::button wire:click="create">新建项目</x-ui::button>
    </x-ui::empty.content>
</x-ui::empty>
```

---

## 3. Props 与正交契约

### `<x-ui::empty>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `border` | `bool` | `false` | 经 `UiAttributes::resolveBool()` 归一化 | 为真时输出 `data-border`，呈现 `1px dashed var(--border-color-default)` 虚线边框 |

### `<x-ui::empty.media>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验；仅允许 `['default', 'icon']`，非法值抛 `InvalidArgumentException` | `default` 为透明裸容器（适合插画/头像）；`icon` 为 `2rem × 2rem` 圆角填充底框并自动将内部 `svg` 规范为 `--spacing (size-4)` |

- 子组件 `.header`、`.title`、`.description`、`.content` 均无自定义 Props。

### 正交属性契约
- **`variant`（形态变体）**：根节点不支持；仅 `<x-ui::empty.media>` 支持 `default` | `icon`（默认 `default`）。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 根节点与全部子组件均通过 `$attributes->merge([...])` 透传全部宿主属性（`class`、`id`、`aria-*`、`wire:*` 等）。

---

## 4. 数据流、状态机与核心交互

- **纯服务端声明式组件**：无 Alpine 模块、无客户端状态机，全部子组件均可在编译期 `@blaze(fold: true)` 折叠。
- **Livewire 4 协同**：随宿主列表数据与筛选状态条件切换显示；操作区按钮直接透传 `wire:click` / `href`。
- **对外事件**：无。

---

## 5. 无障碍与边界条件

### 语义结构
- `<x-ui::empty.title>` 刻意渲染为 `<div>` 而非固定 `<h2>` / `<h3>`，避免在卡片、侧边栏或弹窗等不同层级容器中破坏宿主页面的标题大纲顺序（宿主如有需要可在内部放语义标题或自行覆写）。
- `<x-ui::empty.description>` 渲染为 `<p>`，仅适合放置行内文本或链接，不应嵌套块级元素（如 `<div>`、`<ul>`）。
- `[data-slot='empty-media'] svg` 默认设置 `pointer-events: none; flex-shrink: 0;`。

### 关键边界场景
- **窄容器与折行**：根节点与 `.content` 均声明 `min-width: 0` 与 `text-wrap: balance`，`.header` 与 `.content` 限制 `max-width: 24rem`，在宽屏下避免说明文字过长难读，在窄容器下不撑破父级 Flex 布局。

---

## 6. 样式与主题契约

- **公开 Slot**：`empty`、`empty-header`、`empty-media`、`empty-title`、`empty-description`、`empty-content`。
- **State Attribute**：`data-border`（根节点虚线边框态）。
- **关键 Theme Token**：
  - 圆角：`--radius-xl`（根节点）、`--radius-lg`（`empty-media[data-variant='icon']`）
  - 颜色：`--border-color-default`、`--background-color-muted`、`--text-color-default`、`--text-color-muted`
  - 字号与图标：`--text-sm`、`--spacing (size-4)`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明**：无快捷 Props（如 `title`/`description`/`icon`），由 `.header` / `.media` / `.title` / `.description` / `.content` 自由组合。
- [ ] **可选虚线框**：根组件通过 `border` Prop 控制是否展示虚线边框，适配卡片内无边框空态与画布区虚线占位。
- [ ] **媒体双形态**：`.media` 区分裸插画容器（`default`）与标准图标圆角底框（`icon`）。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`empty.content` 纵向堆叠时的多按钮排版**：
   - **当前实现**：`empty.css` 中 `[data-slot='empty-content']` 设为 `flex-direction: column; align-items: center; gap: 0.625rem`。若宿主希望在空态底部横向并排两个按钮（如“新建” + “导入”），需自行在 `.content` 内再包一层 `flex gap-2` 容器或覆写 `flex-row`。
   - **待确认**：`.content` 默认纵向堆叠（方便放“按钮组 + 次要链接”或“搜索框 + 提示”）是否符合预期？
