# Progress（进度条）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::progress>`（子组件：`.label` · `.value`） |
| 分类 | 反馈与状态指示 |
| 组件形态 | **Composable Component**（纯服务端渲染，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件：`@blaze(fold: true, unsafe: ['slot'])`；`.label` / `.value`：`@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端百分比计算 + CSS `transform` 过渡与不确定态关键帧动画） |
| 关键源码 | [progress/index.blade.php](../../resources/views/components/progress/index.blade.php) · [progress/label.blade.php](../../resources/views/components/progress/label.blade.php) · [progress/value.blade.php](../../resources/views/components/progress/value.blade.php) · [progress.css](../../assets/css/components/progress.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 以水平轨道形式呈现任务完成进度（确定态 `value`）或持续进行中状态（不确定态 `value === null`）。
- 通过可选的头部插槽组合 `<x-ui::progress.label>` 与 `<x-ui::progress.value>`，无插槽内容时零冗余头部 DOM。

### 明确不负责（与宿主应用的边界）
- 不内置百分比文案自动格式化：进度数值文本由 **Host Application** 在 `<x-ui::progress.value>` 中按业务格式自行渲染（如 `65%`、`3 / 5`、`12.4 MB`）。
- 不负责轮询后台任务或文件上传进度采集：实时进度更新由宿主 Livewire（如 `wire:poll`）或 Alpine 驱动。
- 不提供环形进度条或分段步骤条形态。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::progress>` | 水平线性进度条，支持确定百分比与不确定循环动画 |
| `<x-ui::spinner>` | 紧凑环形加载指示器，仅表达进行中（无进度数值） |
| `<x-ui::skeleton>` | 内容结构占位骨架，用于首屏或局部数据加载前防抖动 |
| `<x-ui::steps>` | 离散多步骤流程状态指示 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::progress>` | `<div role="progressbar">` | `progress` | 根节点，承载 ARIA 进度属性、`data-size`、可选 `data-status` 与 `data-indeterminate` |
| 头部容器（内部条件节点） | `<div>` | `progress-header` | 仅当 `UiAttributes::hasSlotContent($slot)` 为真时渲染，Flex 两端对齐包裹默认插槽 |
| 轨道与指示条（内部固定节点） | `<div>` > `<div>` | `progress-track` / `progress-indicator` | 轨道背景与内部滑动填充条 |
| `<x-ui::progress.label>` | `<span>` | `progress-label` | 进度名称标签 |
| `<x-ui::progress.value>` | `<span>` | `progress-value` | 进度数值展示（`margin-inline-start: auto`，开启等宽数字 `tabular-nums`） |

### 典型组合结构
```blade
{{-- 确定进度 --}}
<x-ui::progress :value="$percent" status="success" size="md">
    <x-ui::progress.label>正在导出报表</x-ui::progress.label>
    <x-ui::progress.value>{{ $percent }}%</x-ui::progress.value>
</x-ui::progress>

{{-- 不确定进度（不传 value） --}}
<x-ui::progress aria-label="正在同步数据" />
```

---

## 3. Props 与正交契约

### `<x-ui::progress>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `int\|float\|null` | `null` | 为 `null` 进入不确定态；非 `null` 强转为 `float` 并钳制在 `[0, $max]` | 当前进度值 |
| `max` | `int\|float` | `100` | 强转为 `float` 并通过 `max(1, (float) $max)` 兜底，防止除以 0 | 进度最大值 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制进度轨道高度 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制填充条语义色，不传时使用 `--color-primary` |

- 子组件 `.label` 与 `.value` 无自定义 Props，仅合并 `data-slot` 并透传宿主属性。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs`（`0.125rem`）| `sm`（`0.1875rem`）| `md`（`0.25rem`，默认）| `lg`（`0.5rem`）。

### 属性透传规则
- 根节点合并 `data-slot="progress"`、`data-size`、可选 `data-status`、`role="progressbar"`、`aria-valuemin="0"`、`aria-valuemax`、确定态 `aria-valuenow`、不确定态 `data-indeterminate`，其余宿主属性全部透传。

---

## 4. 数据流、状态机与核心交互

### 确定态与不确定态计算
- **不确定态（`$value === null`）**：
  - 不输出 `aria-valuenow`，输出 `data-indeterminate`。
  - 内部 `progress-indicator` 不输出内联 `style`，由 CSS 设为 `width: 40%` 并播放 `ui-progress-indeterminate`（`1.4s` 循环平移动画）。
- **确定态（`$value !== null`）**：
  - 服务端计算 `$clamped = max(0.0, min($max, (float) $value))` 与 `$percent = round(($clamped / $max) * 100, 2)`。
  - 内部 `progress-indicator` 通过内联 `style="transform: translateX(-{{ 100 - $percent }}%)"` 定位，并由 CSS `transition: transform var(--transition-duration-normal) var(--ease-ui)` 平滑过渡。
- **Livewire Morph 兼容**：
  - 头部显隐判定使用 `UiAttributes::hasSlotContent($slot)`，自动剥离 Livewire Morph 注释标记（`<!--[if BLOCK]><![endif]-->`），防止条件插槽渲染空壳 `progress-header`。
  - 随着 Livewire 服务端更新 `$value`，Morph 仅更新 `aria-valuenow` 与内联 `transform`，浏览器原生完成补间动画。
- **对外事件**：无。

---

## 5. 无障碍与边界条件

### ARIA 契约
- 根节点固定输出 `role="progressbar"`、`aria-valuemin="0"`、`aria-valuemax="{{ $max }}"`。
- 确定态输出 `aria-valuenow="{{ $clamped }}"`；不确定态省略 `aria-valuenow`（符合 WAI-ARIA `progressbar` 规范）。
- **Host Application** 应为进度条提供可访问名称（通过 `aria-label` 或将 `<x-ui::progress.label id="...">` 与根节点 `aria-labelledby` 关联）。

### 关键边界场景
- **数值越界保护**：`value < 0` 自动钳制为 `0`；`value > max` 自动钳制为 `$max`；`max <= 0` 自动兜底为 `1`。
- **减弱动态效果**：`base.css` 在 `@media (prefers-reduced-motion: reduce)` 下为 `[data-slot='progress'][data-indeterminate] [data-slot='progress-indicator']` 设置 `animation: none`。
- **RTL 方向**：`progress.css` 通过 `:dir(rtl)` 将 `--progress-dir` 设为 `-1` 反转不确定态动画方向（确定态 RTL 行为见 §7 待确认点）。

---

## 6. 样式与主题契约

- **公开 Slot**：`progress`、`progress-header`、`progress-label`、`progress-value`、`progress-track`、`progress-indicator`。
- **State Attribute**：`data-indeterminate`（不确定态）。
- **关键 Theme Token**：
  - 颜色：`--text-color-default`、`--text-color-muted`、`--background-color-muted-hover`（轨道底色）、`--status-color`（填充色，回退 `--color-primary`）
  - 圆角与动效：`9999px (rounded-full)`、`--transition-duration-normal`、`--ease-ui`
  - 字体：`--text-sm`
- **状态色隔离**：`base.css` 对 `[data-slot='progress']:not([data-status])` 显式重置 `--status-*`，防止祖先容器的 `data-status` 污染中性进度条。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **确定态 / 不确定态切换**：不传 `value`（即 `null`）自动进入不确定态，省略 `aria-valuenow` 并展示循环动画；传入 `value` 自动钳制到 `[0, max]`。
- [ ] **按需渲染头部**：无默认插槽内容时不渲染 `progress-header`，且兼容 Livewire Morph 注释剥离。
- [ ] **正交属性**：支持 `size`（`xs` / `sm` / `md` / `lg`）与 `status`（5 种语义色板），不支持 `variant`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **确定态进度条在 RTL 模式下仍从左向右填充**：
   - **当前实现**：`progress.css` 定义了 `[data-slot='progress']:dir(rtl) { --progress-dir: -1; }` 并用于不确定态动画；但确定态在 `progress/index.blade.php` 第 29 行直接输出 `style="transform: translateX(-{{ 100 - $percent }}%)"`，未乘以 `var(--progress-dir, 1)`，导致 RTL 环境下确定进度条无法从右向左增长。
   - **待确认**：是否需要改为 `transform: translateX(calc(var(--progress-dir, 1) * -{{ 100 - $percent }}%))` 以完整支持 RTL？
2. **减弱动态效果（`prefers-reduced-motion: reduce`）下不确定态的视觉呈现**：
   - **当前实现**：`base.css` 对不确定态指示条直接设置 `animation: none`，此时指示条会静止停留在轨道最左侧（`width: 40%`），视觉上容易与“40% 确定进度”混淆。
   - **待确认**：在 `prefers-reduced-motion` 下是否保持静止在左侧，还是改用更慢的透明度脉冲或居中静止条以区分确定进度？
3. **`<x-ui::progress.label>` 与根节点缺少自动 `aria-labelledby` 关联**：
   - **当前实现**：`progress.label` 仅渲染无 `id` 的 `<span>`，根节点未自动生成 `aria-labelledby`；宿主需手动为 `progress` 传 `aria-label` 或自行配对 `id` / `aria-labelledby`。
   - **待确认**：保持轻量静态折叠（由宿主按需传 `aria-label`），还是认为需要自动关联？
