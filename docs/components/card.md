# Card（卡片容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::card>`（子组件：`.header` · `.title` · `.description` · `.action` · `.content` · `.footer`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（纯展示容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | 全部 7 个模板均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + CSS `:has()` 布局自适应） |
| 关键源码 | [card/index.blade.php](../../resources/views/components/card/index.blade.php) · [card/header.blade.php](../../resources/views/components/card/header.blade.php) · [card/title.blade.php](../../resources/views/components/card/title.blade.php) · [card/description.blade.php](../../resources/views/components/card/description.blade.php) · [card/action.blade.php](../../resources/views/components/card/action.blade.php) · [card/content.blade.php](../../resources/views/components/card/content.blade.php) · [card/footer.blade.php](../../resources/views/components/card/footer.blade.php) · [card.css](../../assets/css/components/card.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供带表面背景、细微环状描边与统一内边距节奏的块级内容分组容器。
- 通过声明式子组件组合标题、副标题描述、右上角动作区、正文内容与底部操作栏，利用现代 CSS `:has()` 自动调整头部网格与边缘内边距。

### 明确不负责（与宿主应用的边界）
- 不提供 `title` / `description` / `footer` 等快捷属性：所有区块均由 **Host Application** 通过子组件插槽显式组合（遵循 ADR-0006）。
- 不承担整卡点击导航、折叠展开或选中状态机：卡片本身是静态结构容器；若需要链接条目或可折叠容器，应组合或切换至对应组件。
- 不内置语义色板（`status`）或多种表面形态（`variant`）：视觉强调由内部子元素或宿主 Tailwind 工具类覆写。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::card>` | 独立块级内容面板，具备完整头部/正文/底栏分区与独立表面环描边 |
| `<x-ui::item>` | 轻量级列表条目容器，面向媒体+文案+动作的横向列表行（支持 `href` 整行链接与 `item.group` 成组） |
| `<x-ui::collapsible>` | 单区块可展开/收起交互容器 |
| `<x-ui::description-list>` | 面向键值对详情展示的语义 `<dl>` 网格列表 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::card>` | `<div>` | `card` | 卡片根容器，垂直 Flex 布局，通过 `--card-gap` 统一控制间距与内边距 |
| `<x-ui::card.header>` | `<div>` | `card-header` | 头部区域；存在 `.action` 时自动切为 `1fr auto` 两列网格 |
| `<x-ui::card.title>` | `<div>` | `card-title` | 头部标题文本（`sm` 卡片下自动缩小字号至 `--text-sm`） |
| `<x-ui::card.description>` | `<div>` | `card-description` | 头部弱化描述文本 |
| `<x-ui::card.action>` | `<div>` | `card-action` | 头部右上角动作槽位（跨前两行右对齐） |
| `<x-ui::card.content>` | `<div>` | `card-content` | 卡片正文容器，提供水平内边距 |
| `<x-ui::card.footer>` | `<div>` | `card-footer` | 卡片底栏，带顶部边框与次级背景色，自动贴底（`margin-block-start: auto`） |

### 典型组合结构
```blade
<x-ui::card size="md">
    <x-ui::card.header>
        <x-ui::card.title>团队配额</x-ui::card.title>
        <x-ui::card.description>当前计费周期内的资源使用概况。</x-ui::card.description>
        <x-ui::card.action>
            <x-ui::button variant="outline" size="sm">升级</x-ui::button>
        </x-ui::card.action>
    </x-ui::card.header>
    <x-ui::card.content>
        {{-- 正文内容 --}}
    </x-ui::card.content>
    <x-ui::card.footer class="justify-end">
        <x-ui::button variant="ghost">取消</x-ui::button>
        <x-ui::button>保存更改</x-ui::button>
    </x-ui::card.footer>
</x-ui::card>
```

---

## 3. Props 与正交契约

### `<x-ui::card>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg'])` 校验；非法值抛 `InvalidArgumentException` | 控制 `--card-gap` 内边距/间距节奏（`sm: 0.75rem`、`md: 1rem`、`lg: 1.5rem`）与标题字号 |

其余 6 个子组件（`.header`、`.title`、`.description`、`.action`、`.content`、`.footer`）均无自定义 Props，仅接受默认插槽与透传属性。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：支持 `['sm', 'md', 'lg']`（默认 `md`）。

### 属性透传规则
- 所有 7 个模板均直接通过 `$attributes->merge([...])` 将宿主传入的全部 HTML/Livewire/Alpine 属性与 `class` 透传至各自根 `<div>`。
- 组件不输出任何默认 `class`。

---

## 4. 数据流、状态机与核心交互

- **零客户端状态**：组件不挂载任何 Alpine 状态机，无对外派发事件。
- **Livewire 4 协同**：所有节点均为纯静态 DOM，可自由嵌入 Livewire 组件或作为 `wire:key` 列表项容器，不存在 Morph 状态冲突；全部模板使用 `@blaze(fold: true)` 以实现编译期折叠优化。
- **CSS 结构自适应**：
  - 根容器检测到直接子级存在 `card-footer`（`:has(> [data-slot='card-footer'])`）时，自动将底部内边距归零，使底栏与卡片下缘齐平。
  - 根容器检测到首子元素为原生 `<img>`（`:has(> img:first-child)`）时，自动将顶部内边距归零并让图片继承顶部圆角。
  - `card-header` 检测到直接子级存在 `card-action` 时，切换为 `grid-template-columns: 1fr auto`，并将 `card-action` 固定在第 2 列并跨 2 行（`grid-row: 1 / span 2`）。

---

## 5. 无障碍与边界条件

### 键盘与焦点
- 卡片及所有子组件均为非交互 `<div>`，不参与 Tab 焦点流，无自定义键盘快捷键。

### ARIA 与语义边界
- `<x-ui::card.title>` 默认渲染为 `<div>` 而非 `<h2>`/`<h3>`，以避免在嵌套布局中破坏页面标题层级；若页面需要地标语义或标题层级，**Host Application** 可在 `<x-ui::card>` 上补充 `role="region"` + `aria-labelledby`，或在 `.title` 内部放置语义标题元素。

### 关键边界场景
- **等高网格卡片对齐**：`card-footer` 设置了 `margin-block-start: auto`，当多张卡片置于等高 CSS Grid / Flex 行中时，即使正文高度不同，底栏也能自动对齐底部。
- **圆角裁剪**：根容器使用 `overflow: clip`，防止内部全宽图片或表格溢出卡片圆角，同时不创建新的滚动容器（保留内部 `position: sticky` 能力）。

---

## 6. 样式与主题契约

- 全部样式定义在 `@layer components`，仅使用 `[data-slot='card*']` 与 `[data-size]` 选择器。
- 关键 **Theme Token**：
  - 表面与边框：`--background-color-surface`、`--background-color-surface-sunken`（底栏）、--border-color-default、`--ring-color-default`
  - 文本与字号：`--text-color-default`、`--text-color-muted`、`--text-base`、`--text-base--line-height`、`--text-sm`
  - 圆角：`--radius-xl`
- 内部局部 CSS 变量 `--card-gap` 定义在 `[data-slot='card']` 上（`sm: 0.75rem`、`md: 1rem`、`lg: 1.5rem`），统一驱动 `gap`、`padding-block`、`card-header` / `card-content` 水平内边距与 `card-footer` 全向内边距。
- 暗黑模式通过上述语义 **Theme Token** 自动适配，无独立暗黑覆写块。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **全组合式拆分**：7 个独立子组件，无标题/描述/底栏快捷 Props。
- [ ] **现代 CSS `:has()` 布局自适应**：自动感知 `card-footer`、`card-action`、`card-description` 与首图 `<img>`，无需额外 Props 或 JS。
- [ ] **尺寸刻度收口**：仅暴露 `sm` / `md` / `lg` 三档节奏刻度并走 `ComponentSize::resolve()` 严格校验。
- [ ] **编译期折叠**：全部 7 个模板启用 `@blaze(fold: true)`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **底部直接子元素为 `<img>` 时未剥离底部内边距**：
   - **当前实现**：`card.css` 为 `:has(> img:first-child)` 设置了 `padding-block-start: 0`，同时为 `> img:last-child` 设置了底部圆角继承，但**未对 `:has(> img:last-child)` 设置 `padding-block-end: 0`**。因此当卡片底部放置全宽 `<img>`（且无 `card-footer`）时，图片下方仍会留出 `--card-gap` 的空白。
   - **待确认**：是否需要补充 `[data-slot='card']:has(> img:last-child) { padding-block-end: 0; }`，使首尾封面图行为对称？
2. **首图规则仅匹配直接子元素 `> img:first-child`**：
   - **当前实现**：若 **Host Application** 在卡片顶部使用 `<x-ui::image>`（可能外包一层容器）或带链接的 `<a><img ...></a>`，`:has(> img:first-child)` 不会命中，顶部仍保留 `padding-block-start`。
   - **待确认**：是否维持仅针对裸 `<img>` 的轻量规则（复杂媒体区由宿主自行加 `pt-0`），还是需要引入显式的媒体槽位（如 `card.media`）？
3. **`card.title` 固定渲染 `<div>` 且不支持 `as` / 标题层级**：
   - **当前实现**：`card-title` 始终输出 `<div>`，宿主若需语义化 `<h3>` 需额外嵌套标签。
   - **待确认**：是否保持纯 `<div>` 以避免样式冲突，由宿主按需嵌套 `<x-ui::heading>` 或原生 `<h3>`？
