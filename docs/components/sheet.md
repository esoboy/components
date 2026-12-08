# Sheet（侧边抽屉面板）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::sheet>`（子组件：`.trigger` · `.content` · `.header` · `.title` · `.description` · `.body` · `.footer` · `.close`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.content`：`@blaze`；其余子组件：`@blaze(fold: true)` |
| Alpine 模块 | `uiDialog`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [sheet/index.blade.php](../../resources/views/components/sheet/index.blade.php) · [sheet/content.blade.php](../../resources/views/components/sheet/content.blade.php) · [sheet/trigger.blade.php](../../resources/views/components/sheet/trigger.blade.php) · [sheet/close.blade.php](../../resources/views/components/sheet/close.blade.php) · [sheet.css](../../assets/css/components/sheet.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 基于原生 `<dialog>` Top Layer 提供从视口四边（默认右侧 `right`）滑入的模态侧边面板，适用于详情查看、复杂表单编辑、筛选配置与移动端导航菜单。
- 提供 `ComponentSize::CONTAINER` 七档容器尺寸与默认右上角关闭按钮，完整复用 `uiDialog` 的模态遮罩、滚动锁定、焦点陷阱与 Livewire 4 `wire:model` 受控能力。

### 明确不负责（与宿主应用的边界）
- 不提供拖拽手柄或滑动手势关闭（需要拖拽手势请使用 `<x-ui::drawer>`）。
- 不负责内部表单状态或业务提交逻辑，完全由 **Host Application** 组合插槽实现。
- 不作为 **Livewire Form Control** 参与 **Field Context**。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::sheet>` | 默认从右侧滑入的贴边直角面板，支持 `size` 七档宽度/高度刻度与右上角关闭按钮，无拖拽手势 |
| `<x-ui::drawer>` | 默认从底部滑出的圆角手势抽屉，带拖拽手柄，无 `size` 刻度与关闭按钮 |
| `<x-ui::dialog>` | 居中模态对话框，适合独立任务弹窗 |
| `<x-ui::sidebar>` | 常驻页面布局的侧边导航栏（仅在移动端窄屏才切换为浮层） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::sheet>` | `<div>` | `sheet` | 根节点，挂载 `uiDialog({ open, dismissible })`、`x-modelable="open"`、`x-id="['ui-sheet-title', 'ui-sheet-desc']"` |
| `<x-ui::sheet.trigger>` | `<div>`（**Trigger Container**） | `sheet-trigger` | 点击触发 `show($el, $event)` |
| `<x-ui::sheet.content>` | `<dialog wire:ignore.self>` | `sheet-content` | 侧边模态面板，`role="dialog"`、`aria-modal="true"`、`x-trap="open"`，默认含右上角关闭按钮（`data-dismiss`） |
| `<x-ui::sheet.header>` | `<div>` | `sheet-header` | 顶部标题与描述容器（存在 `[data-dismiss]` 时自动预留右侧 `2rem` 内边距） |
| `<x-ui::sheet.title>` | `<h2>` | `sheet-title` | 面板标题，绑定 `x-bind:id="$id('ui-sheet-title')"` |
| `<x-ui::sheet.description>` | `<p>` | `sheet-description` | 面板描述，绑定 `x-bind:id="$id('ui-sheet-desc')"` |
| `<x-ui::sheet.body>` | `<div>` | `sheet-body` | 中部独立可滚动正文区 |
| `<x-ui::sheet.footer>` | `<div>` | `sheet-footer` | 底部右对齐操作区 |
| `<x-ui::sheet.close>` | `<div>`（**Trigger Container**） | `sheet-close` | 点击触发 `hide()` |

### 典型组合结构
```blade
<x-ui::sheet wire:model="inspecting">
    <x-ui::sheet.trigger>
        <x-ui::button variant="outline">查看详情</x-ui::button>
    </x-ui::sheet.trigger>

    <x-ui::sheet.content side="right" size="md">
        <x-ui::sheet.header>
            <x-ui::sheet.title>订单详情</x-ui::sheet.title>
            <x-ui::sheet.description>查看并更新当前订单的配送信息。</x-ui::sheet.description>
        </x-ui::sheet.header>

        <x-ui::sheet.body>
            {{-- 详情与表单 --}}
        </x-ui::sheet.body>

        <x-ui::sheet.footer>
            <x-ui::sheet.close>
                <x-ui::button variant="outline">关闭</x-ui::button>
            </x-ui::sheet.close>
            <x-ui::button wire:click="save" loading>保存更改</x-ui::button>
        </x-ui::sheet.footer>
    </x-ui::sheet.content>
</x-ui::sheet>
```

---

## 3. Props 与正交契约

### `<x-ui::sheet>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `open` | `bool` | `false` | 布尔序列化至 `uiDialog` | 初始展开态，可配合 `wire:model` 受控 |
| `dismissible` | `bool` | `true` | 布尔序列化至 `uiDialog` | 是否允许点击遮罩与按 `Escape` 关闭 |

### `<x-ui::sheet.content>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `side` | `string` | `'right'` | 白名单 `top` \| `right` \| `bottom` \| `left`；非法值静默回退 `'right'` | 滑出方向 |
| `size` | `string` | `'sm'` | 经 `ComponentSize::resolve(..., 'sm', ComponentSize::CONTAINER)` 校验；非法值抛 `InvalidArgumentException` | 控制侧边宽度（`left`/`right`）或面板高度（`top`/`bottom`） |
| `showCloseButton` | `bool` | `true` | 布尔判断 | 是否在右上角渲染关闭按钮（`data-dismiss`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：`.content` 支持 `ComponentSize::CONTAINER` — `xs` | `sm` | `md` | `lg` | `xl` | `2xl` | `full`（默认 `sm`）。
  - `left`/`right` 对应宽度：`--width-dialog-{xs,sm,md,lg,xl,2xl}` 或 `100%`（上限 `min(100%, ...)`），高度 `100dvh`。
  - `top`/`bottom` 对应高度：`xs: 16rem`、`sm: 22rem`、`md: 28rem`、`lg: 36rem`、`xl: 44rem`、`2xl: 54rem`、`full: 100dvh`（非 `full` 受 `max-height: 85dvh` 限制）。

### 属性透传规则
- 全部子组件透传宿主 `$attributes`，不输出默认 `class`。
- `.trigger` 与 `.close` 拼接宿主 `x-on:click` 并剔除重复键。

---

## 4. 数据流、状态机与核心交互

- 完全复用 `uiDialog`（[overlay.js](../../assets/js/core/overlay.js)）：
  - `x-modelable="open"` 支持 Livewire 4 `wire:model*` 受控。
  - `<dialog wire:ignore.self>` 保护原生 Top Layer 不受 Livewire Morph 干扰。
  - 遮罩防误触（`pointerdown` 与 `click` 均在面板外）、`Escape` 拦截、滚动锁引用计数、离场动画 `waitAnimations` 与焦点归还均与 `<x-ui::dialog>` 一致。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 面板打开完成时 |
| `ui-close` | — | 面板关闭完成时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Tab` / `Shift + Tab` | `x-trap="open"` 与 Top Layer 将焦点限制在面板内部 |
| `Escape` | `dismissible="true"` 时播放离场动画并关闭；`dismissible="false"` 时阻止关闭 |

### ARIA 与焦点管理
- `<dialog>` 声明 `role="dialog"` 与 `aria-modal="true"`，由 `uiDialog` 自动关联 `.title`（`aria-labelledby`）与 `.description`（`aria-describedby`）。
- 内置关闭按钮携带 `aria-label="{{ __('ui::ui.close') }}"`。
- 关闭后自动将焦点归还触发元素。

### 关键边界场景
- **RTL 布局**：`left`/`right` 均使用逻辑属性 `inset-inline-start` / `inset-inline-end` 与 `:dir(rtl)` 专属滑入/滑出 `translateX` 规则。
- **窄屏自适应**：左右滑出面板宽度为 `min(100%, var(--sheet-width))`，在手机端不会溢出视口。

---

## 6. 样式与主题契约

- 复用 `base.css` 的 `<dialog>` 遮罩规则。
- 关键 **Theme Token**：`--width-dialog-{xs,sm,md,lg,xl,2xl}`、`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--border-color-default`、`--shadow-dialog`、`--text-base`、`--text-sm`、`--transition-duration-normal`、`--ease-ui`。
- 动效：使用 `@starting-style` 与 `[data-closed]` 组合 `transform` + `opacity` 过渡。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **四方向七档容器尺寸**：`ComponentSize::CONTAINER` 同时覆盖左右宽度与上下高度。
- [ ] **原生 Top Layer 与 Morph 安全**：`<dialog wire:ignore.self>` + `uiDialog` 共享引擎。
- [ ] **RTL 完整镜像**：逻辑边界属性与 `:dir(rtl)` 动画同步翻转。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`top` / `bottom` 方向始终被默认 `size="sm"` 固定为 `22rem` 高度，无法自然 `fit-content`**：
   - **当前实现**：`sheet.css` 先给 `top`/`bottom` 设置了 `height: fit-content`，但随后规则 `[data-side='top'][data-size]` 覆盖为 `height: var(--sheet-height)`。由于 `sheet/content.blade.php` 始终输出 `data-size="sm"`（默认值），`top`/`bottom` 面板在未显式传 `size` 时也会固定占 `22rem` 高，即使内容只有两行。
   - **待确认**：`top`/`bottom` 方向默认是否应允许自适应内容高度（例如不传 `size` 时走 `fit-content`），还是保持固定 `22rem`？
2. **`.footer` 样式与 `Dialog.Footer` 不一致**：
   - **当前实现**：`dialog-footer` 带有顶部分隔线与 `--background-color-surface-sunken` 底栏背景，而 `sheet-footer` 与 `drawer-footer` 无顶部分隔线与背景色。
   - **待确认**：这种视觉区分是否符合设计系统预期？
