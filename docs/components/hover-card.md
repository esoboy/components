# Hover Card（悬停预览卡片）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::hover-card>`（子组件：`.trigger` · `.content`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.content`：`@blaze`；`.trigger`：`@blaze(fold: true)` |
| Alpine 模块 | `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）+ 锚点定位引擎（[anchor.js](../../assets/js/core/anchor.js)） |
| 关键源码 | [hover-card/index.blade.php](../../resources/views/components/hover-card/index.blade.php) · [hover-card/trigger.blade.php](../../resources/views/components/hover-card/trigger.blade.php) · [hover-card/content.blade.php](../../resources/views/components/hover-card/content.blade.php) · [hover-card.css](../../assets/css/components/hover-card.css) · [popover.css](../../assets/css/components/popover.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 为用户链接、提及标签、资源引用等元素提供悬停或聚焦触发的富内容预览卡片（如用户头像、简介、关注按钮）。
- 允许鼠标指针或键盘焦点平滑过渡至卡片内部继续交互，在离开触发器与卡片超过 `closeDelay` 后自动收起。

### 明确不负责（与宿主应用的边界）
- 不承担关键业务表单或触控端必须可达的主交互（触摸屏 `pointerType === 'touch'` 不触发悬停打开，移动端应由链接本身或 `<x-ui::popover>` / `<x-ui::sheet>` 承载核心操作）。
- 不负责懒加载预览数据：如需延迟加载卡片内容，由 **Host Application** 监听 `ui-open` 触发 Livewire 方法。
- 不支持 `wire:model` 受控开关（未声明 `x-modelable` 与 `open` prop）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::hover-card>` | 悬停/聚焦触发、可移入卡片交互的富内容预览浮层（`popover="manual"`） |
| `<x-ui::tooltip>` | 纯短文本提示（`role="tooltip"`、`pointer-events: none`），不可移入交互 |
| `<x-ui::popover>` | 点击触发、支持 `wire:model` 与 `.close` 的通用交互浮层（`popover="auto"`） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::hover-card>` | `<div>` | `hover-card` | 根节点（`inline-block`），挂载 `uiPopover({ hoverDelay: openDelay, closeDelay })` |
| `<x-ui::hover-card.trigger>` | `<div>`（**Trigger Container**） | `hover-card-trigger` | `x-ref="trigger"`，监听 `pointerenter`（非 touch）/ `pointerleave` / `focusin` / `focusout` |
| `<x-ui::hover-card.content>` | `<div popover="manual" wire:ignore.self>` | `hover-card-content` | 预览卡片面板，`x-ref="panel"`，监听自身 `pointerenter`/`pointerleave`/`focusin`/`focusout` 以维持交互不关闭 |

### 典型组合结构
```blade
<x-ui::hover-card :open-delay="250" :close-delay="150">
    <x-ui::hover-card.trigger>
        <a href="/users/esoboy" class="underline">@esoboy</a>
    </x-ui::hover-card.trigger>

    <x-ui::hover-card.content side="bottom" align="start">
        <div class="flex items-start gap-3">
            <x-ui::avatar size="md" fallback="ES" />
            <div class="space-y-1">
                <p class="font-medium">Esoboy</p>
                <p class="text-xs text-muted-foreground">Laravel &amp; Livewire 组件库维护者。</p>
            </div>
        </div>
    </x-ui::hover-card.content>
</x-ui::hover-card>
```

---

## 3. Props 与正交契约

### `<x-ui::hover-card>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `openDelay` | `int` | `250` | 强转 `(int)` 传入 `hoverDelay` | 鼠标悬停后延迟打开卡片的毫秒数（`focusin` 立即打开） |
| `closeDelay` | `int` | `150` | 强转 `(int)` 传入 `closeDelay` | 鼠标离开触发器或卡片后延迟关闭的毫秒数（为跨缝隙移入卡片留出缓冲时间） |

### `<x-ui::hover-card.content>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `side` | `string` | `'bottom'` | 经 `UiAttributes::anchor()` 校验；`top` \| `right` \| `bottom` \| `left`，非法值回退 `'bottom'` | 首选弹出方向（空间不足自动翻转） |
| `align` | `string` | `'center'` | 经 `UiAttributes::anchor()` 校验；`start` \| `center` \| `end`，非法值回退 `'center'` | 对齐方式 |
| `offset` | `int` | `8` | 强转 `(int)` 并下限钳制 `max(0, $offset)` | 卡片与触发器之间的像素间距 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（卡片默认宽 `16rem`、上限 `calc(100vw - 1rem)`，可由宿主工具类覆写）。

### 属性透传规则
- 全部子组件透传宿主 `$attributes`，不输出默认 `class`。

---

## 4. 数据流、状态机与核心交互

- **无缝跨隙交互**：
  1. 指针进入 `.trigger`（非 `touch`）触发 `scheduleOpen(openDelay)`；键盘 `focusin` 立即 `show()`。
  2. 指针离开 `.trigger` 触发 `scheduleClose(closeDelay)`；若在 `150ms` 内指针进入 `.content`，`.content` 的 `pointerenter` 调用 `show()` 并通过 `clearTimeout(hoverTimer)` 取消关闭定时器，保持卡片常驻。
  3. 键盘 `Tab` 从触发器移入卡片内部可聚焦元素时，`.trigger` 的 `focusout` 启动 `scheduleClose()`，紧接着 `.content` 的 `focusin` 立即调用 `show()` 取消关闭。
  4. 指针与焦点同时离开 `.trigger` 与 `.content` 超过 `closeDelay` 后自动淡出关闭。
- **Top Layer 与 Morph 保护**：
  - 使用 `popover="manual"` + `wire:ignore.self`，由 `anchor.js` 全局协调器追踪位置与视口翻转，按 `Escape` 时由 `activeManualPopovers` 共享栈关闭。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 预览卡片打开时 |
| `ui-close` | — | 预览卡片关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Tab` 聚焦触发器 | `focusin` 立即展开卡片 |
| `Tab` 进入卡片内部元素 | `.content` `focusin` 保持卡片展开并允许交互 |
| `Escape` | 通过共享 `activeManualPopovers` 关闭当前预览卡片 |

### ARIA 与焦点管理
- `.trigger` 与 `.content` 均未附加额外 `role` 或 `aria-expanded` / `aria-describedby` 代理，保持预览卡片作为辅助视觉信息的轻量语义。
- 不锁定焦点，不影响正常页面 Tab 顺序。

### 关键边界场景
- **触摸设备**：`pointerenter` 过滤 `$event.pointerType !== 'touch'`，避免轻触链接时触发悬停卡片阻挡跳转。
- **窄屏限制**：卡片默认宽 `16rem` 且受 `max-width: calc(100vw - 1rem)` 限制，不会撑破移动端视口。

---

## 6. 样式与主题契约

- 根节点 `display: inline-block` 定义于 `popover.css`，面板表面与淡入淡出过渡继承自 `base.css` 的 `:where([popover][data-slot])`。
- `hover-card.css` 仅定义内容区尺寸与字号：`width: 16rem; max-width: calc(100vw - 1rem); padding: 0.625rem; font-size: var(--text-sm)`。
- 关键 **Theme Token**：`--background-color-floating`、`--text-color-default`、`--radius-lg`、`--ring-color-default`、`--shadow-floating`、`--text-sm`、`--transition-duration-fast`、`--ease-ui`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **双向防闪烁延迟**：支持鼠标跨过 `offset` 间隙移入卡片继续交互。
- [ ] **非破坏性 `popover="manual"`**：不会意外关闭页面中已展开的下拉菜单。
- [ ] **触摸屏隔离**：过滤 `touch` 指针进入事件，避免移动端粘滞浮层。

### 需要您重点确认的潜在疑问 / 边界行为
1. **卡片内容异步懒加载与受控能力**：
   - **当前实现**：`HoverCard` 未声明 `x-modelable="open"` 与 `open` prop，仅支持通过监听 `ui-open` 触发宿主动作。
   - **待确认**：是否保持非受控设计（仅悬停/聚焦驱动），还是需要补充 `open` prop 与 `x-modelable`？
2. **与 `Tooltip` 的 prop 命名差异**：
   - **当前实现**：`HoverCard` 为 `openDelay` / `closeDelay`，`Tooltip` 为 `delay` / `closeDelay`。
   - **待确认**：是否需要统一命名规范？
