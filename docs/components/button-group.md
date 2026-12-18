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
- 横向或纵向拼接按钮、输入框和文本块。只保留整组外侧的圆角，相邻的描边控件共用一条细边。
- 直接嵌入子按钮组时，外层作为工具栏排列独立控件与子组，默认间距为 `0.5rem`。每个子组单独处理内部接缝。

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
| `<x-ui::button-group.separator>` | `<x-ui::separator>` | `data-slot="separator"` + `data-group-separator` | 用一条 1px 分隔线替代两侧相邻边框，自动撑满组高或组宽 |

### 典型组合结构
```blade
{{-- outline 自带边框，无需额外分隔线 --}}
<x-ui::button-group aria-label="浏览记录">
    <x-ui::button variant="outline" size="sm" wire:click="previous">上一项</x-ui::button>
    <x-ui::button-group.text>2 / 8</x-ui::button-group.text>
    <x-ui::button variant="outline" size="sm" wire:click="next">下一项</x-ui::button>
</x-ui::button-group>

{{-- 填充按钮可用分隔线区分相邻操作 --}}
<x-ui::button-group aria-label="剪贴板">
    <x-ui::button variant="secondary">复制</x-ui::button>
    <x-ui::button-group.separator />
    <x-ui::button variant="secondary">粘贴</x-ui::button>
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
- 从第二个控件开始，移除起始侧边框。使用显式分隔线时，前一个控件也移除相邻边框。按下拼接的按钮时保持原位。
- 横向组内的 **输入框**（`<x-ui::input>` 和 `<x-ui::input-group>`）随剩余空间伸缩，按钮保持自身宽度。
- 竖排组内的 **图标按钮** 保留各档尺寸的最小宽度。如果文本块更宽，按钮会随之拉宽，保持两侧对齐。
- 直接子控件含 `xs`、`sm`、`icon-xs` 或 `icon-sm` 时，**内联文本** 随之采用小字号和行高。页码等数字使用等宽数字排版。

---

## 5. 无障碍与边界条件

### 键盘交互
- 不劫持方向键：内部按钮保持各自原生 `Tab` 聚焦顺序与 `Enter` / `Space` 激活语义。

### ARIA 与焦点管理
- 根节点固定输出 `role="group"`；**Host Application** 应为重要操作组补充 `aria-label` 或 `aria-labelledby` 以便屏幕阅读器播报分组用途。
- 直接子项匹配 `:focus-within` 时提升至 `z-index: 1`，防止相邻控件遮挡按钮和输入框组合的焦点环。

### 禁用态与关键边界场景
- 按钮组本身无整体 `disabled` 属性，禁用态由各子元素自行声明。
- 拼接使用逻辑圆角与 `border-inline-start-width`，在 **RTL** 下随文本方向翻转。
- 默认装饰线会自动横向铺满**竖排按钮组**。如果需要屏幕阅读器识别分隔线，请使用 `<x-ui::button-group.separator orientation="horizontal" :decorative="false" />`，让语义方向与视觉方向一致。

---

## 6. 样式与主题契约

- 全部规则位于 `@layer components`，使用逻辑属性与 `data-slot` / `data-orientation` / `data-group-separator` 钩子。
- 关键 **Theme Token**：
  - 圆角：`--radius-lg`（直接子级小尺寸按钮 `xs`/`sm`/`icon-xs`/`icon-sm` 外圆角统一覆盖为 `--radius-lg`）
  - 文本块使用 `--background-color-muted`、`--text-color-secondary` 和 `--text-sm` 或 `--text-xs`。
  - 中性描边与分隔线使用 `--border-color-default`，语义状态、键盘焦点与校验边框沿用各控件的配色。
- 暗黑模式通过上述语义 **Theme Token** 自动切换，无需组件内额外 `@variant dark` 规则。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **纯排版组合容器**：不承担状态管理、不下发尺寸/变体，仅通过 `data-orientation` 合并相邻子项圆角与边框。
- [ ] **嵌套分组支持**：通过 `:has(> [data-slot='button-group'])` 原生实现嵌套子组间距，无需额外 prop。
- [ ] 焦点进入按钮或输入框组合后，相邻控件不会遮挡焦点环。
- [ ] 水平和垂直拼接的圆角与边框均采用 CSS 逻辑属性。

### 需要重点确认的潜在疑问 / 边界行为
1. **`orientation` 非法值静默回退而非抛异常**：
   - **当前实现**：传入 `orientation="invalid"` 会静默回退为 `'horizontal'`，与 `ComponentSize`/`ComponentVariant` 的严格抛异常策略不同。
   - **待确认**：方向类二元枚举（`horizontal` / `vertical`）是否统一允许静默回退？
