# Steps（步骤条）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::steps>`（子组件：`.item` · `.title` · `.description`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.item`：`@blaze`；`.title` 与 `.description`：`@blaze(fold: true)` |
| Alpine 模块 | 无独立 JS 模块（点击态 `.item` 仅使用内联 Alpine 键盘指令 `x-on:keydown.enter/space`） |
| 关键源码 | [steps/index.blade.php](../../resources/views/components/steps/index.blade.php) · [steps/item.blade.php](../../resources/views/components/steps/item.blade.php) · [steps/title.blade.php](../../resources/views/components/steps/title.blade.php) · [steps/description.blade.php](../../resources/views/components/steps/description.blade.php) · [steps.css](../../assets/css/components/steps.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 展示有序多步骤流程的当前进度（横向或纵向），基于父级 `current` 序号自动推导各步骤状态（`complete` / `current` / `upcoming`），并支持显式覆盖为 `error` 等状态。
- 支持将单个步骤渲染为可跳转链接（`href`）或可点击步骤按钮（透传 `wire:click*` / `x-on:click*` / `@click*`）。

### 明确不负责（与宿主应用的边界）
- 不管理步骤面板内容切换、表单分步校验或“上一步/下一步”状态机：步骤切换逻辑由 **Host Application**（或 `<x-ui::questionnaire>`）持有并更新 `current`。
- 不负责展示时间点日志或可折叠的后端调用追踪明细。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::steps>` | 离散编号流程进度指示（完成/当前/错误/待办），面向向导与审批流 |
| `<x-ui::timeline>` | 按时间顺序排列的事件记录流，强调时间戳与内容叙述，无 `current` 推导 |
| `<x-ui::trace>` | 面向 AI 推理/调用链的可折叠步骤追踪，带连接线与展开详情区 |
| `<x-ui::questionnaire>` | 完整的分步表单容器（带分步校验与导航控制） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::steps>` | `<ol>` | `steps` | 有序列表根容器，下发 `@aware` 上下文 `current` |
| `<x-ui::steps.item>` | `<li>` 内含 `<a>` 或 `<div>` | `steps-item` / `steps-trigger` / `steps-indicator` / `steps-body` | 单个步骤项，根据 `step` 与 `current` 计算 `data-state`、指示器图标/编号与连接线 |
| `<x-ui::steps.title>` | `<span>` | `steps-title` | 步骤标题 |
| `<x-ui::steps.description>` | `<span>` | `steps-description` | 步骤辅助说明 |

### 典型组合结构
```blade
<x-ui::steps :current="$step" orientation="horizontal" size="md">
    <x-ui::steps.item :step="1" wire:click="goToStep(1)">
        <x-ui::steps.title>基本信息</x-ui::steps.title>
        <x-ui::steps.description>填写企业资料</x-ui::steps.description>
    </x-ui::steps.item>
    <x-ui::steps.item :step="2">
        <x-ui::steps.title>资质认证</x-ui::steps.title>
        <x-ui::steps.description>上传营业执照</x-ui::steps.description>
    </x-ui::steps.item>
    <x-ui::steps.item :step="3" state="error">
        <x-ui::steps.title>审核结果</x-ui::steps.title>
        <x-ui::steps.description>资料需补充</x-ui::steps.description>
    </x-ui::steps.item>
</x-ui::steps>
```

---

## 3. Props 与正交契约

### `<x-ui::steps>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `orientation` | `string` | `'horizontal'` | 排列方向（`'horizontal'` \| `'vertical'`，非 `'vertical'` 回退 `'horizontal'`） |
| `size` | `string` | `'md'` | 步骤圆圈尺寸，经 `ComponentSize::resolve()` 校验（`CONTROL`）；非法值抛 `InvalidArgumentException` |
| `current` | `int` | `1` | 当前激活步骤编号（1-based），通过 Blade `@aware` 自动注入所有 `.item` |

### `<x-ui::steps.item>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `step` | `int` | `1` | 当前项步骤编号，用于自动推导状态及无图标时展示数字 |
| `state` | `?string` | `null` | 显式覆盖状态（`'complete'` \| `'current'` \| `'error'` \| `'upcoming'`）；非法或未传时按 `step` 与 `current` 自动推导 |
| `icon` | `?string` | `null` | 自定义 Lucide 图标名；传入时优先于默认 `check` / `x` / 步骤数字 |
| `href` | `?string` | `null` | 非 `null` 时将 `steps-trigger` 渲染为 `<a href="...">` |

`.title` 与 `.description` 无额外 `@props`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（语义色由步骤自身状态 `data-state="complete|current|error|upcoming"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs`（`1.25rem`）\| `sm`（`1.5rem`）\| `md`（`2rem`，默认）\| `lg`（`2.25rem`）。

### 属性透传规则
- `<x-ui::steps>`：透传至 `<ol data-slot="steps">`。
- `<x-ui::steps.item>`：所有 `$attributes` 透传至**内层** `steps-trigger`（`<a>` 或 `<div>`），而非外层 `<li>`。

---

## 4. 数据流、状态机与核心交互

### 状态推导与视觉映射
1. 当 `state` 为有效枚举值（`complete` / `current` / `error` / `upcoming`）时直接采用；否则按 `$stepNum < $currentNum => 'complete'`、`$stepNum === $currentNum => 'current'`、`default => 'upcoming'` 推导。
2. 指示器内容优先级：`icon` prop -> `complete`（`check` 图标）-> `error`（`x` 图标）-> 数字 `$stepNum`。
3. 连接线着色：横向模式通过 `steps-item:not(:last-child)::after` 绘制水平连线，纵向模式通过 `::before` 绘制垂直连线；当该步骤为 `data-state="complete"` 时连线高亮为 `--color-primary`。

### 可交互步骤分支
- 传 `href`：渲染 `<a data-slot="steps-trigger" href="...">`。
- 未传 `href` 但检测到 `wire:click*`、`x-on:click*` 或 `@click*`：渲染 `<div data-slot="steps-trigger" role="button" tabindex="0">`，并附加 `Enter` / `Space` 键盘激活（仅当 `$event.target === $el` 时触发 `$el.click()`）。
- 否则：渲染静态 `<div data-slot="steps-trigger">`。

### 对外事件清单
- 无自定义派发事件。

---

## 5. 无障碍与边界条件

### 键盘交互
| 触发形态 | 按键 | 行为 |
| --- | --- | --- |
| 链接模式（`href`） | `Enter` | 浏览器原生链接跳转（可透传 `wire:navigate`） |
| 点击动作模式（`role="button"`） | `Enter` / `Space` | 阻止默认滚动并触发 `$el.click()` |

### ARIA 与语义结构
- 使用 `<ol>` + `<li>` 表达天然有序步骤；当前步骤（`data-state="current"`）在 `<li>` 上输出 `aria-current="step"`。
- 指示器 `<span data-slot="steps-indicator">` 输出本地化状态标签 `aria-label`（`step_complete` / `step_current` / `step_error` / `step_upcoming`）。

### 关键边界场景
- **RTL 适配**：纵向连接线使用 `inset-inline-start`，文本使用 `text-align: start`，自动适配 RTL。
- **连接线随 `size` 动态对齐**：通过根元素 CSS 变量 `--steps-size` 动态计算横向连线 `margin-block-start: calc(var(--steps-size) / 2)` 与纵向连线 `inset-inline-start: calc(var(--steps-size) / 2 - 0.5px)`。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`。
- 关键 **Slot** 与 **State Attribute**：`steps[data-orientation][data-size]`、`steps-item[data-state]`、`steps-trigger`、`steps-indicator`、`steps-body`、`steps-title`、`steps-description`。
- 关键 **Theme Token**：`--color-primary`、`--color-on-primary`、`--text-color-primary`、`--color-danger`、`--color-on-danger`、`--text-color-danger`、`--border-color-default`、`--border-color-strong`、`--background-color-canvas`、`--text-color-default`、`--text-color-muted`、`9999px (rounded-full)`、`--radius-md`、`--ring-color-focus`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **自动状态推导 + 显式覆写**：通过 `@aware('current')` 自动计算 `complete`/`current`/`upcoming`，同时允许 `state="error"` 覆写。
- [ ] **双方向与 4 档尺寸**：支持 `horizontal` / `vertical` 与 `ComponentSize::CONTROL`，连接线按 `--steps-size` 精准对齐。
- [ ] **语义化有序列表**：`<ol>` / `<li>` + `aria-current="step"` + 本地化指示器 `aria-label`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **循环渲染 `<x-ui::steps.item wire:key="...">` 时 `wire:key` 落在内层而非 `<li>` 上**：
   - **当前实现**：`steps/item.blade.php` 将全部 `$attributes` 透传到内层 `<div/a data-slot="steps-trigger">`，外层 `<li data-slot="steps-item">` 不接收 `wire:key` 或 `class`。在 Livewire `@foreach` 中可能导致 Morph 追踪不到 `<li>` 节点。
   - **待确认**：是否应将 `wire:key`（以及外层布局属性）剥离并放到 `<li>` 上？
2. **缺少显式 `disabled` prop**：
   - **当前实现**：`.item` 未声明 `disabled` prop；若步骤带 `wire:click` 但在某些条件下不可点，宿主需自行条件移除 `wire:click`。
   - **待确认**：是否需要支持 `disabled` 态（阻断点击、移除 `tabindex` 并降低透明度）？
3. **未使用的 CSS Counter 声明**：
   - **当前实现**：`steps.css` 声明了 `counter-reset: ui-step` 与 `counter-increment: ui-step`，但模板实际渲染的是 PHP `$stepNum`，未消费该 CSS counter。
   - **待确认**：是否可清理冗余的 CSS counter 声明？
