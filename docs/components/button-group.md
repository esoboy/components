# ButtonGroup（按钮组）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::button-group>`（子组件：`.text` · `.separator`） |
| 分类 | 基础动作与排版 |
| 组件形态 | **Composable Component**（纯展示排版容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与全部子组件均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + CSS 逻辑属性拼接） |
| 关键源码 | [button-group/index.blade.php](../../resources/views/components/button-group/index.blade.php) · [button-group/text.blade.php](../../resources/views/components/button-group/text.blade.php) · [button-group/separator.blade.php](../../resources/views/components/button-group/separator.blade.php) · [button-group.css](../../assets/css/components/button-group.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 将多个相邻的 `<x-ui::button>`、输入框、文本前缀/后缀或分隔线按水平或垂直方向无缝拼接为视觉一体化的操作组，自动合并相邻边框（`-1px` 负外边距）并消除内侧圆角。
- 支持嵌套 `<x-ui::button-group>`：当按钮组内部直接包含子按钮组时，自动在子组之间插入 `0.5rem` 间距以形成分组工具栏。

### 明确不负责（与宿主应用的边界）
- 不管理成员按钮的选中/按下状态或互斥逻辑：仅负责视觉与语义分组（`role="group"`），不引入任何 Alpine 状态或 Livewire 数据绑定。
- 不向子组件自动下发 `size`、`variant`、`status` 或 `disabled`：每个子 `<x-ui::button>` 的视觉形态与禁用态均由 **Host Application** 在子组件上各自声明。
- 不替代带前置/后置插件的表单输入容器：若主体是带图标/按钮插件的输入框（且需要共享焦点光环与校验态），应使用 `<x-ui::input-group>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::button-group>` | 多个动作按钮、静态文本块与分隔线的无状态拼接容器 |
| `<x-ui::toggle-group>` | 有状态的单选/多选按下态切换组（支持 `wire:model*`、`aria-pressed` 与方向键导航） |
| `<x-ui::input-group>` | 围绕输入框构建的表单插件容器，共享聚焦态与 **Field Context** 校验边框 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` / 标识属性 | 职责 |
| --- | --- | --- | --- |
| `<x-ui::button-group>` | `<div role="group">` | `data-slot="button-group"` | 按钮组根容器，承载 `data-orientation` 与子项圆角/边框合并规则 |
| `<x-ui::button-group.text>` | `<div>` | `data-slot="button-group-text"` | 组内静态文本/图标标签块（带边框与 `--background-color-muted` 背景） |
| `<x-ui::button-group.separator>` | `<x-ui::separator>` | `data-slot="separator"` + `data-group-separator` | 组内分割线，默认垂直方向，采用 `--border-color-strong` 并自适应组高/宽 |

### 典型组合结构
```blade
<x-ui::button-group aria-label="文档操作">
    <x-ui::button-group.text>操作</x-ui::button-group.text>
    <x-ui::button variant="outline" wire:click="save">保存</x-ui::button>
    <x-ui::button-group.separator />
    <x-ui::button variant="outline" wire:click="export">导出</x-ui::button>
</x-ui::button-group>

{{-- 嵌套分组工具栏 --}}
<x-ui::button-group aria-label="编辑器工具栏">
    <x-ui::button-group>
        <x-ui::button variant="outline" size="icon-sm" aria-label="撤销"><x-ui::icon name="undo" /></x-ui::button>
        <x-ui::button variant="outline" size="icon-sm" aria-label="重做"><x-ui::icon name="redo" /></x-ui::button>
    </x-ui::button-group>
    <x-ui::button-group>
        <x-ui::button variant="outline" size="sm">预览</x-ui::button>
        <x-ui::button size="sm">发布</x-ui::button>
    </x-ui::button-group>
</x-ui::button-group>
```

---

## 3. Props 与正交契约

### `<x-ui::button-group>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `orientation` | `string` | `'horizontal'` | 仅严格匹配 `'vertical'` 时输出 `vertical`，其余值静默回退为 `'horizontal'`（不抛异常） | 排列方向（`horizontal` \| `vertical`） |

### `<x-ui::button-group.separator>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `orientation` | `string` | `'vertical'` | 透传至 `<x-ui::separator>`，非 `'vertical'` 回退为 `'horizontal'` | 分隔线方向（水平按钮组内默认使用垂直分隔线） |

### `<x-ui::button-group.text>` Props 清单
- 无自定义 Props，仅接收默认插槽 `{{ $slot }}` 与透传 `$attributes`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**（由内部 `<x-ui::button>` 各自控制）。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（但 CSS 会将直接子级 `xs`/`sm`/`icon-xs`/`icon-sm` 按钮的外侧圆角统一对齐为 `--radius-lg`）。

### 属性透传规则
- `<x-ui::button-group>` 将全部宿主 `$attributes` 合并到根 `<div>`（如 `aria-label`、`aria-labelledby`、`class`、`id`、`data-*`）。
- `<x-ui::button-group.text>` 将全部 `$attributes` 合并到 `<div>`。
- `<x-ui::button-group.separator>` 合并 `data-group-separator` 后全部透传给 `<x-ui::separator>`。

---

## 4. 数据流、状态机与核心交互

- **零客户端状态**：不包含 Alpine 模块，不产生对外自定义事件，不读取 **Field Context**。
- **Livewire 4 协同**：完全静态可折叠（`@blaze(fold: true)`），内部子按钮可自由声明 `wire:click`、`wire:loading`、`wire:navigate` 等指令，互不干扰。
- **嵌套布局联动**：通过原生 CSS `:has(> [data-slot='button-group'])` 自动识别嵌套分组并施加 `gap: 0.5rem`，同时通过 `:not([data-slot='button-group'])` 豁免嵌套子组的圆角清零与 `-1px` 负边距重叠。
- **直接子输入框伸缩**：直接子元素 `> input` 自动获得 `flex: 1 1 0%`。

---

## 5. 无障碍与边界条件

### 键盘交互
- 不劫持方向键：内部按钮保持各自原生 `Tab` 聚焦顺序与 `Enter` / `Space` 激活语义。

### ARIA 与焦点管理
- 根节点固定输出 `role="group"`；**Host Application** 应为重要操作组补充 `aria-label` 或 `aria-labelledby` 以便屏幕阅读器播报分组用途。
- **聚焦环层级提升**：`[data-slot='button-group'] > :focus-visible` 自动应用 `position: relative; z-index: 1;`，确保聚焦按钮的边框与 `--ring-color-focus` 不会被相邻 `-1px` 负边距兄弟节点遮挡。

### 禁用态与关键边界场景
- 按钮组本身无整体 `disabled` 属性，禁用态由各子元素自行声明。
- **RTL 支持**：水平拼接使用逻辑属性 `border-start-start-radius` / `border-end-end-radius` / `margin-inline-start: -1px`，天然适配 RTL 方向。
- **垂直按钮组内的分隔线**：`<x-ui::button-group.separator>` 默认 `orientation="vertical"`，在 `orientation="vertical"` 的按钮组中使用时必须由宿主显式传入 `orientation="horizontal"`。

---

## 6. 样式与主题契约

- 全部规则位于 `@layer components`，使用逻辑属性与 `data-slot` / `data-orientation` / `data-group-separator` 钩子。
- 关键 **Theme Token**：
  - 圆角：`--radius-lg`（直接子级小尺寸按钮 `xs`/`sm`/`icon-xs`/`icon-sm` 外圆角统一覆盖为 `--radius-lg`）
  - 文本块表面：`--border-color-strong`、`--background-color-muted`、`--text-color-default`、`--text-sm`、`--spacing (size-4)`
  - 分隔线：`--border-color-strong`
- 暗黑模式通过上述语义 **Theme Token** 自动切换，无需组件内额外 `@variant dark` 规则。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **纯排版组合容器**：不承担状态管理、不下发尺寸/变体，仅通过 `data-orientation` 合并相邻子项圆角与边框。
- [ ] **嵌套分组支持**：通过 `:has(> [data-slot='button-group'])` 原生实现嵌套子组间距，无需额外 prop。
- [ ] **聚焦层级保护**：直接子项 `:focus-visible` 自动抬升 `z-index: 1`，避免负边距遮挡聚焦环。
- [ ] **RTL 逻辑属性**：全部水平/垂直圆角与边距均采用 CSS 逻辑属性。

### 需要重点确认的潜在疑问 / 边界行为
1. **垂直按钮组中 `<x-ui::button-group.separator>` 需手动反转方向**：
   - **当前实现**：`button-group/separator.blade.php` 默认 `orientation="vertical"`，且不感知父级 `button-group` 的 `orientation`。在 `<x-ui::button-group orientation="vertical">` 中直接写 `<x-ui::button-group.separator />` 会渲染出 `data-orientation="vertical"` 的分隔线（`width: 1px` 与 CSS 的 `width: auto` 叠加）。
   - **待确认**：是否保持由宿主显式传 `orientation="horizontal"`，还是在 CSS 中直接让 `[data-slot='button-group'][data-orientation='vertical'] > [data-group-separator]` 强制按水平线尺寸渲染？
2. **`button-group-text` 不随相邻按钮尺寸缩放**：
   - **当前实现**：`[data-slot='button-group-text']` 固定使用 `font-size: var(--text-sm)` 与 `padding-inline: 0.625rem`，仅靠父级 `align-items: stretch` 拉伸高度，没有 `size` 刻度。与 `size="xs"` 或 `size="sm"` 按钮拼接时字号会略大于按钮文本。
   - **待确认**：是否需要为 `button-group-text` 补充 `size` 或依赖宿主工具类覆写？
3. **`orientation` 非法值静默回退而非抛异常**：
   - **当前实现**：传入 `orientation="invalid"` 会静默回退为 `'horizontal'`，与 `ComponentSize`/`ComponentVariant` 的严格抛异常策略不同。
   - **待确认**：方向类二元枚举（`horizontal` / `vertical`）是否统一允许静默回退？
