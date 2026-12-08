# Statistic（统计数值）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::statistic>` |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | 单文件原子展示组件（非 **Composable Component**，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + CSS） |
| 关键源码 | [statistic.blade.php](../../resources/views/components/statistic.blade.php) · [statistic.css](../../assets/css/components/statistic.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 展示仪表盘 KPI 与核心业务指标，统一编排指标标题（`label`）、等宽主数值（`value` / 默认插槽）、前后缀单位（`prefix` / `suffix`）、趋势变化（`trend` + `trendDirection`）与补充说明（`description`）。
- 提供 8 档排版尺寸刻度（`ComponentSize::TYPOGRAPHY`）与可选语义状态色板（`status`）。

### 明确不负责（与宿主应用的边界）
- 不负责数字格式化（千分位、货币符号、本地化小数）或数字滚动动画：格式化后的字符串由 **Host Application** 传入。
- 不内置卡片外框或边框阴影：如需卡片包裹，由宿主组合在 `<x-ui::card>` 内使用。
- 不内置迷你趋势图（Sparkline）或点击钻取行为。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::statistic>` | 专注 KPI 数值、前后缀、涨跌趋势与描述的垂直排版 |
| `<x-ui::card>` | 通用内容容器，常用于包裹 `<x-ui::statistic>` 组成指标卡片 |
| `<x-ui::progress>` | 比例/进度条可视化展示，不以大号数值为主体 |

---

## 2. 组合结构与插槽

- **单文件结构**：无子组件；提供默认插槽 `{{ $slot }}`（当 `value` 为 `null` 时用于渲染自定义主数值内容，如链接或富文本数值）。
- **内部条件节点与公开 Slot**：
  - `data-slot="statistic"`：根节点 `<div>`
  - `data-slot="statistic-label"`：指标标题（仅 `label !== null` 时渲染）
  - `data-slot="statistic-value"`：主数值行（始终渲染，内含可选 `data-slot="statistic-affix"` 前后缀）
  - `data-slot="statistic-footer"`：底部趋势与描述行（仅 `trend !== null || description !== null` 时渲染）
  - `data-slot="statistic-trend"`：趋势标签（仅 `trend !== null` 时渲染，含 `data-direction="up|down|neutral"` 与可选 `trending-up` / `trending-down` 图标）

### 典型用法示例
```blade
<x-ui::card>
    <x-ui::card.content>
        <x-ui::statistic
            label="本月营收"
            value="128,450"
            prefix="¥"
            trend="+12.4%"
            trend-direction="up"
            description="较上月同期"
            size="lg"
        />
    </x-ui::card.content>
</x-ui::card>
```

---

## 3. Props 与正交契约

### Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `?string` | `null` | `null` 时不渲染标签节点 | 指标名称 |
| `value` | `mixed` | `null` | 非 `null` 时优先于默认插槽渲染 | 主指标数值 |
| `prefix` | `?string` | `null` | `null` 时不渲染前缀 | 数值前缀（如 `¥`、`$`） |
| `suffix` | `?string` | `null` | `null` 时不渲染后缀 | 数值后缀（如 `%`、`ms`、`人`） |
| `trend` | `?string` | `null` | `null` 时不渲染趋势 | 趋势变化文案（如 `+12.4%`） |
| `trendDirection` | `?string` | `null` | 仅接受 `'up'` \| `'down'` \| `'neutral'`，其余回退 `null` | 趋势方向；`up` 渲染 `trending-up` 图标与成功色，`down` 渲染 `trending-down` 图标与危险色，`neutral` 仅输出属性无图标 |
| `description` | `?string` | `null` | `null` 时不渲染描述 | 底部补充说明（如对比周期） |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验（`TYPOGRAPHY`）；非法值抛 `InvalidArgumentException` | 主数值字号刻度 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制主数值语义色（`--status-text`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` \| `info` \| `success` \| `warning` \| `danger`（默认 `null`，不输出 `data-status`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::TYPOGRAPHY` — `xs` \| `sm` \| `md` \| `lg` \| `xl` \| `2xl` \| `3xl` \| `4xl`（默认 `md` = `1.5rem`，从 `1rem` 递增至 `3.75rem`）。

### 属性透传规则
- 全部宿主属性（`class`、`id`、`wire:poll`、`aria-*` 等）均透传至根节点 `<div data-slot="statistic">`。

---

## 4. 数据流、状态机与核心交互

- **纯服务端展示组件**：零客户端状态、零 Alpine 模块、零事件派发。
- **Livewire 实时刷新**：配合宿主组件属性更新或 `wire:poll` 直接由 Livewire Morph 刷新数值，配合 `font-variant-numeric: tabular-nums` 保证数字跳动时水平宽度稳定不抖动。

---

## 5. 无障碍与边界条件

- **键盘交互**：纯静态内容，无键盘焦点与快捷键。
- **ARIA 与语义**：使用中性 `<div>` / `<span>` 结构；对于实时轮询的关键指标，宿主可按需透传 `aria-live="polite"`。趋势图标由 `<x-ui::icon>` 渲染，趋势正负信息应同时在 `trend` 文本中体现（如 `+12%` / `-5%`），不单靠红绿颜色区分。
- **前后缀比例缩放**：`statistic-affix` 字号固定为 `0.65em`，自动随主数值 `size` 档位等比缩放并基线对齐（`align-items: baseline`）。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`。
- 关键 **Slot** 钩子：`statistic`、`statistic-label`、`statistic-value`、`statistic-affix`、`statistic-footer`、`statistic-trend`。
- 关键 **Theme Token**：`--text-color-default`、`--text-color-muted`、`--text-color-success`、`--text-color-danger`、`--status-text`、`--text-xs`、`--text-xs`。
- 仅当根节点存在 `[data-status]` 时，主数值切换为 `var(--status-text)`，不影响 `label`、`affix` 与 `trend` 颜色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **等宽数字排版**：主数值与趋势文案均启用 `font-variant-numeric: tabular-nums`，避免数值刷新抖动。
- [ ] **8 档排版尺寸**：完整支持 `ComponentSize::TYPOGRAPHY`（`xs` ~ `4xl`），前后缀按 `0.65em` 自动缩放。
- [ ] **零业务耦合**：不内置卡片外壳与数字格式化器，纯展示原语且 `@blaze(fold: true)`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **反向业务指标的趋势色无法独立反转**：
   - **当前实现**：`statistic.css` 将 `data-direction="up"` 固定映射为 `--text-color-success`（绿），`data-direction="down"` 固定映射为 `--text-color-danger`（红）。对于“错误率下降（好事）”或“响应延迟上升（坏事）”等反向指标，箭头方向与好坏颜色会冲突。
   - **待确认**：是否保持当前简洁约定（特殊场景由宿主工具类覆写），还是需要增加类似 `trend-status` 的正交属性？
2. **`value=""` 空字符串会覆盖默认插槽 `$slot`**：
   - **当前实现**：模板判断为 `$value !== null ? $value : $slot`；传入空字符串 `value=""` 时不会回退渲染 `$slot`。
   - **待确认**：该行为是否符合预期（将 `value` 视为显式值覆盖）？
