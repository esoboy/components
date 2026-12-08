# Timeline（时间轴）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::timeline>`（子组件：`.item` · `.indicator` · `.content` · `.title` · `.time` · `.description`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | **Composable Component**（纯展示组件，非 **Livewire Form Control**） |
| `@blaze` 策略 | `.indicator`：`@blaze(fold: true, unsafe: ['slot'])`；其余 6 个组件：`@blaze(fold: true)` |
| Alpine 模块 | 无（纯语义化 HTML + CSS） |
| 关键源码 | [timeline/index.blade.php](../../resources/views/components/timeline/index.blade.php) · [timeline/item.blade.php](../../resources/views/components/timeline/item.blade.php) · [timeline/indicator.blade.php](../../resources/views/components/timeline/indicator.blade.php) · [timeline.css](../../assets/css/components/timeline.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 按时间先后顺序纵向展示事件记录流（如订单流转、物流轨迹、操作审计日志、动态更新），通过左列节点圆环（`indicator`）与自动竖向连线串联各事件内容。
- 支持为单个时间轴节点赋予语义状态色（`status`），并在 `.indicator` 为空插槽时自动渲染默认圆点（`timeline-dot`），或由宿主放入自定义图标。

### 明确不负责（与宿主应用的边界）
- 不提供 `current` 步骤状态自动推导或横向交替布局：有序步骤进度归属 `<x-ui::steps>`。
- 不内置节点展开/折叠交互：可折叠的多级调用链追踪归属 `<x-ui::trace>`。
- 不负责时间格式化与时区转换：`<x-ui::timeline.time>` 仅渲染原生 `<time>` 元素，宿主可透传 `datetime` 属性。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::timeline>` | 纵向事件记录流，强调时间戳、事件叙述与可选 `status` 节点色，零 JS |
| `<x-ui::steps>` | 离散编号流程进度指示（横向/纵向、自动推导 `complete`/`current`/`upcoming`） |
| `<x-ui::trace>` | 面向 AI 推理与执行链路的追踪组件，内置连接线、状态动画与可折叠明细面板 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::timeline>` | `<ol>` | `timeline` | 有序时间轴根容器 |
| `<x-ui::timeline.item>` | `<li>` | `timeline-item` | 单个事件项（两列 Grid：`1.75rem minmax(0, 1fr)`），非末项通过 `::before` 绘制竖线 |
| `<x-ui::timeline.indicator>` | `<div>` | `timeline-indicator` | 左侧 `1.75rem` 圆形节点；插槽为空时自动渲染 `<span data-slot="timeline-dot">` |
| `<x-ui::timeline.content>` | `<div>` | `timeline-content` | 右侧事件内容纵向栈 |
| `<x-ui::timeline.title>` | `<div>` | `timeline-title` | 事件标题 |
| `<x-ui::timeline.time>` | `<time>` | `timeline-time` | 时间戳（启用 `tabular-nums` 等宽数字） |
| `<x-ui::timeline.description>` | `<div>` | `timeline-description` | 事件补充详情 |

### 典型组合结构
```blade
<x-ui::timeline>
    <x-ui::timeline.item status="success">
        <x-ui::timeline.indicator>
            <x-ui::icon name="check" size="xs" />
        </x-ui::timeline.indicator>
        <x-ui::timeline.content>
            <x-ui::timeline.title>订单已签收</x-ui::timeline.title>
            <x-ui::timeline.time datetime="2026-12-07T14:30:00+08:00">2026-12-07 14:30</x-ui::timeline.time>
            <x-ui::timeline.description>由前台代签</x-ui::timeline.description>
        </x-ui::timeline.content>
    </x-ui::timeline.item>
    <x-ui::timeline.item>
        <x-ui::timeline.indicator />
        <x-ui::timeline.content>
            <x-ui::timeline.title>已发货</x-ui::timeline.title>
            <x-ui::timeline.time>2026-12-06 09:12</x-ui::timeline.time>
        </x-ui::timeline.content>
    </x-ui::timeline.item>
</x-ui::timeline>
```

---

## 3. Props 与正交契约

### Props 清单
仅 `<x-ui::timeline.item>` 声明了一个 prop：

| 组件 | Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `<x-ui::timeline.item>` | `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制节点指示器的边框与前景/圆点语义色（`--status-color`） |

其余 6 个子组件无额外 `@props`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：`<x-ui::timeline.item>` 支持 `ComponentStatus::ALL` — `classic` \| `info` \| `success` \| `warning` \| `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 全部 7 个组件直接将 `$attributes` 透传至各自根标签（如 `wire:key`、`datetime`、`class` 等）。

---

## 4. 数据流、状态机与核心交互

- **纯展示组件**：无客户端状态、无 Alpine 模块、无事件派发。
- **状态色传导**：在 `<x-ui::timeline.item status="...">` 设置 `data-status` 后，CSS 通过 `[data-slot='timeline-item'][data-status] [data-slot='timeline-indicator']` 将指示器的边框色与前景色（进而驱动内部 `timeline-dot` 或 `svg` 图标的 `currentColor`）切换为 `var(--status-color)`。
- **状态色隔离提醒**：由于 `data-status` 挂在 `<li>` 上，如果宿主在 `<x-ui::timeline.content>` 中嵌套需要独立语义色的组件（如 `<x-ui::button>`），`base.css` 会为中性按钮重置 `--status-*` 防止染色；但其他消费 `--status-*` 的元素若不重置可能会继承父级 `data-status` 变量。

---

## 5. 无障碍与边界条件

- **键盘交互**：纯静态展示，无键盘拦截。
- **ARIA 与语义结构**：使用 `<ol>` + `<li>` 表达时序集合，使用原生 `<time>` 表达时间戳（建议宿主透传标准 ISO 8601 `datetime` 属性）。
- **RTL 适配**：竖向连接线通过 `inset-inline-start: calc(0.875rem - 0.5px)` 定位，天然适配 RTL。
- **长内容保护**：`timeline-content` 声明 `min-width: 0`，配合 `minmax(0, 1fr)` 防止超长标题或代码块撑破网格。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`。
- 关键 **Slot** 钩子：`timeline`、`timeline-item`、`timeline-indicator`、`timeline-dot`、`timeline-content`、`timeline-title`、`timeline-time`、`timeline-description`。
- 关键 **Theme Token**：`--border-color-default`、`--border-color-strong`、`--background-color-canvas`、`--text-color-default`、`--text-color-muted`、`--status-color`、`9999px (rounded-full)`、`--text-sm`、`--text-xs`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **纯组合式结构**：7 个语义化子组件全部 `@blaze(fold: true)`（`.indicator` 标记 `unsafe: ['slot']`），零 JS。
- [ ] **空插槽自动圆点**：`<x-ui::timeline.indicator />` 无子内容时自动输出 `timeline-dot`，传入图标时自动切换为图标。
- [ ] **正交 `status` 语义色**：节点级 `status` 自动着色指示器边框与内部圆点/图标。

### 需要您重点确认的潜在疑问 / 边界行为
1. **缺少 `size` 刻度与紧凑模式**：
   - **当前实现**：节点尺寸固定为 `1.75rem`，项间距固定为 `1.25rem`，不支持 `size` prop。
   - **待确认**：是否保持单一默认密度（特殊密度由宿主工具类调整），还是有紧凑型时间轴需求？
2. **`data-status` 挂在 `timeline-item` 上可能影响右侧 `content` 内子组件**：
   - **当前实现**：`status` prop 定义在 `<x-ui::timeline.item>` 上，`data-status` 直接作用于整个 `<li>`；若在 `.content` 内放置未做状态隔离的子元素，可能继承父级 `--status-*` CSS 变量。
   - **待确认**：该行为是否符合预期（将 `status` 作为整条时间轴项的语义上下文）？
