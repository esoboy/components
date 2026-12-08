# Message（对话消息项）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::message>`（子组件：`.actions` · `.action`） |
| 分类 | AI / 会话消息 |
| 组件形态 | **Composable Component**（基于 `<x-ui::bubble>` 的语义化封装，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件：`@blaze`（内部渲染含本地化翻译的 `<x-ui::bubble>`）；`.actions` / `.action`：`@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端语义组合 + 原生 `<button>` / `<a>` 交互） |
| 关键源码 | [message/index.blade.php](../../resources/views/components/message/index.blade.php) · [message/actions.blade.php](../../resources/views/components/message/actions.blade.php) · [message/action.blade.php](../../resources/views/components/message/action.blade.php) · [message.css](../../assets/css/components/message.css) · [bubble.blade.php](../../resources/views/components/bubble.blade.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 面向 AI 对话与聊天界面，提供带有 `<article>` 语义的单条消息组件，按角色（`user` / `assistant` / `system`）自动编排气泡对齐方式、作者名与 `<time>` 时间戳头部，以及底部 `role="toolbar"` 消息操作栏（复制、点赞、重新生成、引用跳转等）。

### 明确不负责（与宿主应用的边界）
- 不内置具体的复制剪贴板、点赞计数或重新生成逻辑：`<x-ui::message.action>` 仅提供语义按钮/链接壳体，业务行为由 **Host Application** 通过 `wire:click`、`x-on:click` 或 `href` 挂载。
- 不管理多条消息的滚动容器、自动滚底或未读提示：归属 `<x-ui::message-scroller>`。
- 不暴露自定义 `header` / `footer` 命名插槽：头部由 `author` / `timestamp` 自动构建，底部固定承载 `actions`；如需完全自由定制头部/底部插槽，应直接使用底层 `<x-ui::bubble>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::message>` | 带角色语义（`user`/`assistant`/`system`）、元信息头与操作栏的完整消息项 |
| `<x-ui::bubble>` | 底层气泡布局原语，无角色与操作栏语义，开放 `header`/`footer` 自由插槽 |
| `<x-ui::message-scroller>` | 承载消息列表的滚动视口与“回到底部/新消息”浮钮 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::message>` | `<article>` | `message` | 消息根节点，输出 `data-role` 与可选 `data-status`，内部组合 `<x-ui::bubble>` |
| `x-slot:avatar`（可选） | 透传至 `<x-ui::bubble>` | `bubble-avatar` | 发送者头像 |
| 自动元数据头（条件） | `<div>` 内含 `<span>` + `<time>` | `message-meta` / `message-author` | 当 `author` 或 `timestamp` 非 `null` 时自动渲染于气泡 `header` 槽 |
| 默认插槽 `{{ $slot }}` | 透传至 `<x-ui::bubble>` | `bubble-content` | 消息正文内容 |
| `x-slot:actions`（可选） | 自动包裹 `<x-ui::message.actions>` 透传至气泡 `footer` | `message-actions` | 消息操作栏插槽（`role="toolbar"`） |
| `<x-ui::message.actions>` | `<div role="toolbar">` | `message-actions` | 可独立使用的消息操作工具栏容器；支持横向换行，且按消息 `role` 自动对齐（`user` 右对齐、`system` 居中） |
| `<x-ui::message.action>` | `<button>` 或 `<a>` | `message-action` | 紧凑型操作项（高 `--spacing (h-6)`），支持纯图标自动方框、图标+文本、激活态（`active`）与语义色（`status`） |

### 典型组合结构
```blade
<x-ui::message role="assistant" author="Claude" timestamp="14:21" variant="ghost">
    <x-slot:avatar>
        <x-ui::avatar size="sm"><x-ui::avatar.fallback>AI</x-ui::avatar.fallback></x-ui::avatar>
    </x-slot:avatar>

    这里是一段结构化的分析结论。

    <x-slot:actions>
        <x-ui::message.action label="复制" x-on:click="copy($el)">
            <x-ui::icon name="copy" />
        </x-ui::message.action>
        <x-ui::message.action label="赞同" :active="$liked" status="success" wire:click="toggleLike">
            <x-ui::icon name="thumbs-up" />
        </x-ui::message.action>
        <x-ui::message.action label="重新生成" wire:click="regenerate">
            <x-ui::icon name="rotate-cw" />
            <span>重试</span>
        </x-ui::message.action>
    </x-slot:actions>
</x-ui::message>
```

---

## 3. Props 与正交契约

### `<x-ui::message>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `role` | `string` | `'assistant'` | 仅允许 `'user'` \| `'assistant'` \| `'system'`；非法值**静默回退** `'assistant'` | 决定消息对齐与气泡方向：`user` -> `placement="end"` 且右对齐；`assistant` -> `placement="start"`；`system` -> `placement="start"` 且整体居中 |
| `author` | `?string` | `null` | 非 `null` 时渲染 `message-author` | 发送者显示名称 |
| `timestamp` | `?string` | `null` | 非 `null` 时渲染 `<time>` | 发送时间文本 |
| `variant` | `string` | `'default'` | 透传至 `<x-ui::bubble>`，仅允许 `['default', 'secondary', 'outline', 'ghost']`，非法值抛 `InvalidArgumentException` | 气泡表面变体 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 语义状态色板，同时写入 `<article>` 与内部 `<x-ui::bubble>` |
| `loading` | `bool` | `false` | 透传至 `<x-ui::bubble>` | 为真时显示三点打字加载态 |

### `<x-ui::message.action>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `href` | `?string` | `null` | 非空字符串即切换渲染 `<a>`，否则渲染 `<button>` | 跳转链接地址 |
| `label` | `?string` | `null` | 同时输出为 `aria-label` 与原生 `title` 提示 | 操作项无障碍名称与悬停提示 |
| `active` | `bool` | `false` | 为真时输出 `data-active=""`，且非链接模式输出 `aria-pressed="true"` | 激活/选中态（如已点赞、已复制） |
| `disabled` | `bool` | `false` | `(bool) $disabled` | 禁用态（`<button>` 输出 `disabled`；`<a>` 省略 `href` 并输出 `aria-disabled="true"` + `tabindex="-1"`） |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 独立控制操作项语义色板 |
| `type` | `string` | `'button'` | 仅 `<button>` 模式输出 | HTML 按钮类型 |

### 正交属性契约
- **`<x-ui::message>`**：
  - **`variant`**：支持 `default` | `secondary` | `outline` | `ghost`（默认 `default`）。
  - **`status`**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
  - **`size`**：**不支持**。
- **`<x-ui::message.action>`**：
  - **`variant`**：**不支持**（统一紧凑透明幽灵态，悬停/激活呈浅底）。
  - **`status`**：支持 `ComponentStatus::ALL`（默认 `null`）。
  - **`size`**：**不支持**（固定 `--spacing (h-6)`）。

### 属性透传规则
- `<x-ui::message>` 透传全部宿主属性至外层 `<article>`（如 `wire:key`、`id`、`class`、`data-*`）。
- `<x-ui::message.action>` 透传全部宿主属性至 `<button>` / `<a>`（如 `wire:click`、`wire:navigate`、`x-on:click`、`target`）。

---

## 4. 数据流、状态机与核心交互

- **纯服务端组合组件**：无独立 Alpine 状态机；与 Livewire 4 列表渲染（`@foreach ($messages as $msg) <x-ui::message wire:key="msg-{{ $msg->id }}" ...>`）及单条动作按钮 `wire:click` 原生协作。
- **双层嵌套容错**：若宿主在 `x-slot:actions` 内额外手动包裹了 `<x-ui::message.actions>`，`message.css` 通过 `[data-slot='message-actions'] > [data-slot='message-actions'] { display: contents; }` 保持视觉排版不额外嵌套间距（ARIA 影响见 §7）。
- **纯图标自动方形化**：当 `<x-ui::message.action>` 内仅含单个 `<x-ui::icon>` 或 `<svg>`（`:has(> [data-slot='icon']:only-child)` / `:has(> svg:only-child)`）时，自动将宽度设为 `--spacing (h-6)` 并归零水平内边距，呈现紧凑方形图标按钮。
- **对外事件**：无自定义组件事件（动作按钮触发原生 `click`）。

---

## 5. 无障碍与边界条件

### ARIA 与焦点管理
- 每条消息渲染为语义化的 `<article>`。
- 操作栏声明 `role="toolbar"`。
- 操作按钮通过 `label` 同时设置 `aria-label` 与 `title`，确保纯图标操作按钮对屏幕阅读器与鼠标悬停均清晰可读；切换类动作在 `active` 为真时设置 `aria-pressed="true"`。
- 聚焦环通过 `:focus-visible` 显示 `--status-color` / `--color-focus` 边框与 `--ring-color-focus`。

### 关键边界场景
- **系统消息居中**：`role="system"` 时，`<article>`、内部 `bubble`、`bubble-body` 与 `message-actions` 全部自动居中对齐，适合“会话已重置”“上下文已压缩”等系统提示行。
- **禁用链接防护**：`<x-ui::message.action href="/..." disabled>` 自动移除 `href` 并附加 `aria-disabled="true"`、`tabindex="-1"`、`data-disabled` 与 `pointer-events: none`。

---

## 6. 样式与主题契约

- **公开 Slot**：`message`、`message-meta`、`message-author`、`message-actions`、`message-action`（以及内部复用的全部 `bubble*` Slot）。
- **State Attribute**：`data-role="user|assistant|system"`、`data-status`、`data-active`、`data-disabled`。
- **关键 Theme Token**：
  - 尺寸与圆角：`--spacing (h-6)`、`--spacing (size-3)`、`--radius-md`
  - 字体与颜色：`--text-xs`、`--text-color-default`、`--text-color-muted`、`--background-color-muted`、`--background-color-muted-hover`、`--color-focus`、`--status-{ink,soft,solid}`、`--ring-color-focus`
  - 动效：`--transition-duration-fast`、`--ease-ui`
- **状态色隔离**：`base.css` 对 `[data-slot='message-action']:not([data-status])` 显式重置 `--status-*`，即使整条 `<x-ui::message status="danger">` 为错误态，内部未指定 `status` 的“重试”/“复制”操作按钮仍保持中性外观不被染红。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **三角色排版**：`user` 靠右、`assistant` 靠左、`system` 居中，操作栏对齐方式随角色自动同步。
- [ ] **操作栏状态色隔离**：错误态消息内的中性操作按钮不受消息 `status` 污染，单个按钮可独立设置 `status`（如成功点赞、危险删除）。
- [ ] **紧凑操作项自适应**：纯图标自动方形，图标+文字自动带间距横向延展。

### 需要您重点确认的潜在疑问 / 边界行为
1. **在 `x-slot:actions` 内手动嵌套 `<x-ui::message.actions>` 会产生双层 `role="toolbar"`**：
   - **当前实现**：`message/index.blade.php` 已自动将 `{{ $actions }}` 包裹在 `<x-ui::message.actions>` 中；虽然 `message.css` 用 `display: contents` 兼容了双层嵌套的视觉表现，但 DOM 中仍会出现两层嵌套的 `role="toolbar"`。
   - **待确认**：是否明确约定 `x-slot:actions` 内直接放 `<x-ui::message.action>`，`<x-ui::message.actions>` 仅用于脱离 `<x-ui::message>`（例如配合 `<x-ui::bubble>`）独立使用？
2. **`<x-ui::message.action>` 禁用链接缺少 `role="link"`，且 `active="false"` 时省略 `aria-pressed`**：
   - **当前实现**：对比 `<x-ui::button>`（禁用 `<a>` 会补 `role="link"`），`<x-ui::message.action href="..." disabled>` 移除 `href` 后未补 `role="link"`；另外 `active` 仅在为真时输出 `aria-pressed="true"`，为假时不输出 `aria-pressed="false"`（切换按钮首次渲染时屏幕阅读器无法感知其为可切换按钮）。
   - **待确认**：禁用链接是否应与 `<x-ui::button>` 对齐补 `role="link"`？以及 `active` 布尔 Prop（含 `disabled`）是否应统一采用 `UiAttributes::resolveBool()`？
3. **`<x-ui::message>` 未透传 `time` 的 `datetime` 属性**：
   - **当前实现**：`timestamp` 直接输出 `<time>{{ $timestamp }}</time>`，无法传入机器可读的 `datetime` 属性（如 ISO-8601 时间戳）。
   - **待确认**：当前纯展示文本是否足够，还是需要支持可选的 `datetime` Prop？
