# Trace（执行追踪 / 推理链）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::trace>`（子组件：`.step` · `.collapsible` · `.collapsible-trigger` · `.collapsible-content` · `.line` · `.icon` · `.title` · `.description`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | **Composable Component**（支持高层 `.step` 与底层原语双层次组合，非 **Livewire Form Control**） |
| `@blaze` 策略 | `.step` / `.collapsible` / `.collapsible-content`：`@blaze`；其余 6 个组件：`@blaze(fold: true)` |
| Alpine 模块 | 复用 `<x-ui::collapsible>` 背后的 `uiDisclosure`（[disclosure.js](../../assets/js/components/disclosure.js)） |
| 关键源码 | [trace/index.blade.php](../../resources/views/components/trace/index.blade.php) · [trace/step.blade.php](../../resources/views/components/trace/step.blade.php) · [trace/line.blade.php](../../resources/views/components/trace/line.blade.php) · [trace/collapsible-trigger.blade.php](../../resources/views/components/trace/collapsible-trigger.blade.php) · [trace.css](../../assets/css/components/trace.css) · [disclosure.js](../../assets/js/components/disclosure.js) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 展示 AI 思考/工具调用过程、后台任务流水线或系统调用链的执行轨迹，突出紧凑的单行摘要（图标/加载旋转器 + 标题 + 耗时/描述）与可折叠的带左竖线缩进详情区。
- 原生支持执行态（`pending` / `running` / `completed` / `error`），其中 `running` 态自动展示加载微调器与标题扫光动效（尊重 `prefers-reduced-motion`）。

### 明确不负责（与宿主应用的边界）
- 不负责流式数据拉取、SSE 订阅或任务轮询：步骤状态与耗时由 **Host Application** 通过 Livewire 推送更新。
- 不承担表单向导编号进度条或通用手风琴互斥展开（每步折叠状态独立管理）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::trace>` | 紧凑执行追踪与 AI 推理链，支持 `running` 扫光动效、旋转器与左竖线折叠详情 |
| `<x-ui::timeline>` | 面向业务事件流的时间轴，无折叠详情与 `running` 动画 |
| `<x-ui::steps>` | 离散编号流程进度指示，面向多步向导 |
| `<x-ui::collapsible>` | 通用单区域折叠原语，被 `<x-ui::trace.step>` 与 `<x-ui::trace.collapsible>` 内部复用 |

---

## 2. 组合结构与插槽

### 9 个子组件与公开槽位清单
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::trace>` | `<div>` | `trace` | 追踪列表根容器（纵向 Flex，`gap: 0.5rem`） |
| `<x-ui::trace.step>` | 有插槽内容时 `<x-ui::collapsible>`，否则 `<div>` | `trace-step` | 高层快捷步骤节点：自动装配图标/旋转器、标题、描述/耗时，有默认插槽时自动变为可折叠项 |
| `<x-ui::trace.collapsible>` | `<x-ui::collapsible>` | `trace-collapsible` | 底层手动组合时的可折叠容器（支持 `open` / `disabled`） |
| `<x-ui::trace.collapsible-trigger>` | `<div role="button" tabindex="0">` | `trace-collapsible-trigger` / `trace-chevron` | 折叠触发行，末尾自动附加 `chevron-right` 旋转指示箭头 |
| `<x-ui::trace.collapsible-content>` | `<x-ui::collapsible.content>` 内嵌 `<div>` | `trace-collapsible-content` / `trace-collapsible-inner` | 折叠展开区域，内层提供左侧 `1px` 竖线缩进容器 |
| `<x-ui::trace.line>` | `<span>` | `trace-line` | 单行摘要横排容器，承载 `data-status` 与 `data-state` |
| `<x-ui::trace.icon>` | `<span aria-hidden="true">` | `trace-icon` | `1rem` 图标/旋转器槽位 |
| `<x-ui::trace.title>` | `<span>` | `trace-title` | 单行省略标题（`running` 态施加扫光文字渐变动画） |
| `<x-ui::trace.description>` | `<span>` | `trace-description` | 标题后的次要元信息（等宽数字 `tabular-nums`，常用于耗时） |

### 典型组合结构
```blade
<x-ui::trace>
    <x-ui::trace.step title="检索知识库" state="completed" status="success" duration="120ms" open>
        命中 3 条相关文档片段。
    </x-ui::trace.step>

    <x-ui::trace.step title="生成结构化结论" state="running" duration="1.4s" />

    <x-ui::trace.step title="调用外部 Webhook" state="error" description="HTTP 504">
        网关超时，已加入重试队列。
    </x-ui::trace.step>
</x-ui::trace>
```

---

## 3. Props 与正交契约

### Props 清单
| 组件 | Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `.step` | `title` | `string` | `''` | 步骤主标题 |
| `.step` | `description` | `?string` | `null` | 标题后的元信息文本（若同时传 `duration`，优先展示 `description`） |
| `.step` | `duration` | `?string` | `null` | 耗时文本（`description` 为 `null` 时作为回退元信息展示） |
| `.step` | `icon` | `?string` | `null` | 自定义 Lucide 图标名；未传时按 `state` / `status` 自动匹配默认图标（`running` 态渲染 `<x-ui::spinner size="sm" decorative />`） |
| `.step` | `status` | `?string` | `null` | 语义状态色，经 `ComponentStatus::resolve()` 校验；当 `state="error"` 且 `status` 为 `null` 时自动设为 `'danger'` |
| `.step` | `state` | `?string` | `null` | 执行阶段：`'pending'` \| `'running'` \| `'completed'` \| `'error'`（非法值回退 `null`） |
| `.step` | `open` | `bool` | `false` | 存在默认插槽详情时，初始是否展开 |
| `.line` | `status` | `?string` | `null` | 同 `.step`，经 `ComponentStatus::resolve()` 校验 |
| `.line` | `state` | `?string` | `null` | 同 `.step`（`'pending'` \| `'running'` \| `'completed'` \| `'error'`） |
| `.collapsible` | `open` | `bool` | `false` | 初始展开状态 |
| `.collapsible` | `disabled` | `bool` | `false` | 禁用折叠切换 |

其余子组件（根 `<x-ui::trace>`、`.icon`、`.title`、`.description`、`.collapsible-trigger`、`.collapsible-content`）无额外 `@props`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：`.step` 与 `.line` 支持 `ComponentStatus::ALL` — `classic` \| `info` \| `success` \| `warning` \| `danger`（非法值抛 `InvalidArgumentException`）。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- `.step` 将 `$attributes` 透传至外层 `<x-ui::collapsible>`（有内容时）或 `<div>`（无内容时）。
- 其余子组件直接将 `$attributes` 透传至各自根元素。

---

## 4. 数据流、状态机与核心交互

### 图标与状态映射规则（`.step`）
1. **自动错误色兜底**：`state === 'error'` 且未显式指定 `status` 时，自动将 `$statusValue` 设为 `'danger'`。
2. **图标决策优先级**：
   - 显式传入 `icon` -> `<x-ui::icon :name="$icon" size="md" />`
   - `state === 'running'`（且未传 `icon`）-> `<x-ui::spinner size="sm" decorative />`
   - `state === 'completed'` -> `circle-check`；`state === 'error'` -> `circle-x`；`state === 'pending'` -> `circle-dot`
   - 否则按 `status` 回退：`success` -> `circle-check`、`danger` -> `circle-x`、`warning` -> `triangle-alert`、`info` -> `info`、默认 -> `circle-dot`。
3. **折叠交互**：依赖 `<x-ui::collapsible>`（`uiDisclosure`），点击或按 `Enter`/`Space` 切换 `open`，展开/收起时由 `uiDisclosure.toggle()` 派发 `change` 事件（`detail: { open }`）。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ open: boolean }` | 可折叠步骤展开或收起时（来自底层 `uiDisclosure`） |

---

## 5. 无障碍与边界条件

### 键盘交互
| 焦点区域 | 按键 | 行为 |
| --- | --- | --- |
| `.collapsible-trigger` | `Enter` / `Space` | 当 `$event.target === $el` 时阻止默认行为并调用 `toggle()` |

### ARIA 与焦点契约
- `.icon` 与触发器末尾 `trace-chevron` 均标记 `aria-hidden="true"`，避免屏幕阅读器冗余读出装饰图标。
- `.collapsible-trigger` 声明 `role="button"`、`tabindex="0"` 与动态 `aria-expanded="true|false"`。

### 关键边界场景
- **减少动态效果（Reduced Motion）**：在 `@media (prefers-reduced-motion: reduce)` 下，`state="running"` 标题的 `ui-trace-shimmer` 渐变扫光动画自动关闭并恢复纯色文字。
- **RTL 适配**：`trace-chevron` 在 `:dir(rtl)` 下默认旋转 `180deg`，展开时旋转 `90deg`；详情区左竖线使用 `border-inline-start` 与 `margin-inline-start`。
- **可嵌套追踪**：`trace-collapsible-inner` 具备 `min-width: 0; overflow-wrap: break-word;`，支持在详情区内嵌套另一层 `<x-ui::trace>` 展示多级子调用链。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`。
- 关键 **Theme Token**：`--text-color-default`、`--text-color-muted`、`--text-color-danger`、`--border-color-default`、`--status-color`、`--ring-color-focus`、`--radius-md`、`--text-sm`、`--spacing (size-4)`、`--transition-duration-fast`、`--transition-duration-normal`、`--ease-ui`。
- 颜色策略：`danger` / `error` 会将整行（含图标与标题）染为 `--text-color-danger`；`success` / `info` / `warning` 仅将 `trace-icon` 染为 `--status-color`，保持标题中性易读。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **双层次组合**：既提供开箱即用的 `<x-ui::trace.step>`，也保留 `.collapsible` / `.line` / `.icon` / `.title` / `.description` 细粒度原语。
- [ ] **运行态视觉反馈**：`state="running"` 自动显示加载旋转器与标题扫光动效，并尊重 `prefers-reduced-motion`。
- [ ] **条件折叠零冗余**：`.step` 无默认插槽内容时退化为静态 `<div>`，不渲染折叠容器与箭头。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`.step` 同时传入 `description` 与 `duration` 时 `duration` 被吞掉**：
   - **当前实现**：`$metaText = $description ?? $duration`，两者互斥且仅渲染一个 `<x-ui::trace.description>`。
   - **待确认**：是否需要同时展示 `description` 与 `duration`（例如两段元信息），还是明确二者为别名关系？
2. **`.collapsible-trigger` 缺少 `aria-controls` 与禁用态 `tabindex` 联动**：
   - **当前实现**：`.collapsible-trigger` 固定输出 `tabindex="0"`，未在父级 `.collapsible` `disabled="true"` 时移除 `tabindex` 或添加 `aria-disabled="true"`，也未与 `.collapsible-content` 建立 `aria-controls` 关联。
   - **待确认**：是否需要补齐禁用态无障碍属性与 `aria-controls` 关联？
