# Bubble（会话气泡）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::bubble>` |
| 分类 | AI / 会话消息 |
| 组件形态 | 单文件多插槽组件（非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze`（因 `loading` 态内置 `aria-label="{{ __('ui::ui.loading') }}"` 运行期本地化翻译，不启用 `fold: true`） |
| Alpine 模块 | 无（纯服务端结构 + CSS Flexbox 布局与三点脉冲打字动画） |
| 关键源码 | [bubble.blade.php](../../resources/views/components/bubble.blade.php) · [bubble.css](../../assets/css/components/bubble.css) · [base.css](../../assets/css/base.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供即时通讯与 AI 对话场景下的底层消息气泡容器，负责左右排布方向（`start` / `end`）、头像/头部/正文/底部四个命名插槽的视觉对齐、多套表面变体与语义色板，以及内置的“正在输入”三点脉冲加载态（`loading`）。
- 作为 `<x-ui::message>` 的底层视觉承载单元，也可由 **Host Application** 直接消费以构建高度自定义的会话行。

### 明确不负责（与宿主应用的边界）
- 不承担消息角色语义（`user` / `assistant` / `system`）、作者时间戳元数据封装或操作工具栏语义：这些更高层的对话语义归属 `<x-ui::message>`。
- 不负责 Markdown 渲染、代码高亮或流式文本拼接：气泡正文插槽完全透明，由宿主放置纯文本、`<x-ui::markdown>`、`<x-ui::code-block>` 或 `<x-ui::think>` 等任意内容。
- 不负责对话列表的自动滚动与未读跳转：归属 `<x-ui::message-scroller>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::bubble>` | 底层气泡布局与外观原语（关注 `placement`、`variant`、`status`、`loading` 与四槽排版） |
| `<x-ui::message>` | 基于 `<x-ui::bubble>` 的语义化消息组件（以 `role`、`author`、`timestamp`、`actions` 驱动） |
| `<x-ui::message-scroller>` | 承载多条消息的自动滚底视口容器 |

---

## 2. 组合结构与插槽

### 插槽与渲染结构
| 插槽 / 内部区域 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `bubble` | Flex 横向容器，`placement="end"` 时切换 `flex-direction: row-reverse` |
| `x-slot:avatar`（可选） | `<div>` | `bubble-avatar` | 头像槽（`flex-shrink: 0`），通常放 `<x-ui::avatar>` |
| 主体列（内部） | `<div>` | `bubble-body` | 纵向容器，默认 `max-width: min(42rem, 80%)`（`variant="ghost"` 时扩展为 `100%`） |
| `x-slot:header`（可选） | `<div>` | `bubble-header` | 气泡上方元信息槽（`--text-xs`，次要前景色） |
| 默认插槽 `{{ $slot }}` | `<div>` | `bubble-content` | 气泡正文卡片；`loading` 为真时替换为 `bubble-typing` 三点脉冲指示器 |
| `x-slot:footer`（可选） | `<div>` | `bubble-footer` | 气泡下方扩展区（如状态标签或操作栏；直接包含 `message-actions` 时自动去除水平内边距） |

### 典型组合结构
```blade
{{-- 助手回复（左侧默认底色） --}}
<x-ui::bubble placement="start" variant="default">
    <x-slot:avatar>
        <x-ui::avatar size="sm"><x-ui::avatar.fallback>AI</x-ui::avatar.fallback></x-ui::avatar>
    </x-slot:avatar>
    <x-slot:header>助手 · 14:20</x-slot:header>
    已为您整理好三套可行方案。
</x-ui::bubble>

{{-- 用户发送（右侧主色气泡） --}}
<x-ui::bubble placement="end">
    请对比一下性能开销。
</x-ui::bubble>

{{-- 思考/生成中打字态 --}}
<x-ui::bubble placement="start" :loading="true" />
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `placement` | `string` | `'start'` | 仅 `'end'` 生效，其余任意值**静默回退** `'start'` | 气泡排布方向（`start` 靠起始侧，`end` 靠末尾侧并反转头像位置） |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验；仅允许 `['default', 'secondary', 'outline', 'ghost']`，非法值抛 `InvalidArgumentException` | 气泡表面形态 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 语义状态色板（覆盖默认与 `end` 主色） |
| `loading` | `bool` | `false` | Blade `@if ($loading)` 真值判断（见 §7 待确认点） | 为真时隐藏默认插槽，展示三点打字脉冲动画 |

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `secondary` | `outline` | `ghost`（默认 `default`，不支持 `link`）。
  - `default`：`start` 使用 `--background-color-muted`；`end`（且无 `status`）自动使用 `--color-primary` 底色与 `--color-on-primary` 前景色。
  - `secondary`：浅灰底 `--background-color-surface-sunken`。
  - `outline`：透明底 + `1px solid` 边框。
  - `ghost`：透明无背景、取消水平内边距、主体最大宽度扩展至 `100%`（适合 AI 长文本无框流式回复）。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 根节点合并 `data-slot="bubble"`、`data-variant`、可选 `data-status` 与 `data-placement`，透传全部宿主属性。

---

## 4. 数据流、状态机与核心交互

- **纯服务端渲染组件**：无 Alpine 模块与客户端状态机。
- **Livewire 4 流式协同**：可直接在默认插槽内搭配 Livewire 4 的 `wire:stream` 逐字输出 AI 文本，或先以 `:loading="true"` 占位、首字到达后切换为 `:loading="false"`。
- **对外事件**：无。

---

## 5. 无障碍与边界条件

### ARIA 策略
- `loading` 为真时，内部三点指示器输出 `role="status"` 与本地化 `aria-label="{{ __('ui::ui.loading') }}"`，向屏幕阅读器播报生成中状态。
- 非 `loading` 态仅渲染语义中性 `<div>`，由外层 `<x-ui::message>`（`<article>`）或 `<x-ui::message-scroller>`（`role="log" aria-live="polite"`）提供对话区域语义。

### 关键边界场景
- **长文本与窄屏防溢出**：`bubble-body` 声明 `min-width: 0` 与 `max-width: min(42rem, 80%)`（`ghost` 为 `100%`），`bubble-content` 声明 `word-break: break-word`，避免长 URL 或代码块撑破容器。
- **主色气泡内嵌标记对比度适配**：当处于 `variant="default"` + `placement="end"` 且未设 `status`（蓝/主色深底）时，内部未指定 `status` 的 `[data-slot='marker']` 自动调整为高对比度半透明白底（`color-mix(in oklab, var(--color-on-primary) 16%, transparent)`）。
- **减弱动态效果**：`base.css` 在 `@media (prefers-reduced-motion: reduce)` 下为 `[data-slot='bubble-typing'] span` 设置 `animation: none`，三点保持静止展示。

---

## 6. 样式与主题契约

- **公开 Slot**：`bubble`、`bubble-avatar`、`bubble-body`、`bubble-header`、`bubble-content`、`bubble-footer`、`bubble-typing`。
- **State Attribute**：`data-placement="start|end"`、`data-variant`、`data-status`。
- **关键 Theme Token**：
  - 表面与语义色：`--background-color-muted`、`--background-color-surface-sunken`、`--color-primary`、`--color-on-primary`、`--text-color-default`、`--text-color-muted`、`--border-color-default`、`--status-{soft,ink,border}`
  - 排版与圆角：`--radius-xl`、`9999px (rounded-full)`、`--text-sm`、`--text-xs`
  - 动效：复用 `base.css` 中的 `@keyframes ui-pulse`（`1.2s ease-in-out infinite`，三点依次延迟 `0s` / `0.2s` / `0.4s`）
- **状态色隔离**：`base.css` 对 `[data-slot='bubble']:not([data-status])` 显式重置 `--status-*`，防止嵌套时继承外层状态色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **双侧排布与主色默认**：`placement="end"` 自动反转头像位置并右对齐；无 `status` 的 `default` 右侧气泡自动呈现主色底。
- [ ] **`ghost` 全宽无框模式**：适合现代 AI 助手（如 ChatGPT / Claude 风格）的无气泡边框长文回答。
- [ ] **内置打字加载态**：`loading` 为真时以带 `role="status"` 的三点脉冲动画替代正文，并适配 `prefers-reduced-motion`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`loading` Prop 未经 `UiAttributes::resolveBool()` 归一化**：
   - **当前实现**：`bubble.blade.php` 第 28 行直接判断 `@if ($loading)`；若宿主使用字符串属性 `<x-ui::bubble loading="false">`（缺少冒号），非空字符串 `'false'` 会被判定为真值，错误显示打字动画并隐藏正文。
   - **待确认**：是否统一改用 `UiAttributes::resolveBool($loading)`？
2. **`status` 与 `variant="default"` + `placement="end"` 的色板优先级**：
   - **当前实现**：只要传入了任意 `status`（包括 `status="classic"`），`bubble-content` 都会统一使用 `--status-soft` 浅底 + `--status-border` 描边，不再呈现主色实心底。
   - **待确认**：右侧用户气泡在带有 `status="danger"`（如发送失败）时采用浅红底 + 红边 + 红字，该视觉呈现是否符合预期？
