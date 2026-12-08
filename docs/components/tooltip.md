# Tooltip（文字提示）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::tooltip>`（子组件：`.trigger` · `.content`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.content`：`@blaze`；`.trigger`：`@blaze(fold: true)` |
| Alpine 模块 | `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）+ 锚点定位引擎（[anchor.js](../../assets/js/core/anchor.js)） |
| 关键源码 | [tooltip/index.blade.php](../../resources/views/components/tooltip/index.blade.php) · [tooltip/trigger.blade.php](../../resources/views/components/tooltip/trigger.blade.php) · [tooltip/content.blade.php](../../resources/views/components/tooltip/content.blade.php) · [tooltip.css](../../assets/css/components/tooltip.css) · [overlay.js](../../assets/js/core/overlay.js) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 为图标按钮、缩写词或截断文本提供轻量、非交互式的悬停与键盘聚焦文字提示（`role="tooltip"`）。
- 使用原生 `popover="manual"` 进入 Top Layer（避免干扰页面中已打开的 `popover="auto"` 下拉或弹窗），并自动为触发元素建立 `aria-describedby` 关联。

### 明确不负责（与宿主应用的边界）
- 不承载可点击链接、按钮或复杂富内容：面板固定 `pointer-events: none`（交互式悬停卡片请使用 `<x-ui::hover-card>`，点击弹出面板请使用 `<x-ui::popover>`）。
- 不支持 `wire:model` 受控开关（未声明 `x-modelable` 与 `open` prop）。
- 不主动响应触摸屏 `touch` 指针的 `pointerenter`（避免移动端点击按钮后残留浮层）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::tooltip>` | 短文本/快捷键提示，`role="tooltip"`，`pointer-events: none`，高对比反色背景 |
| `<x-ui::hover-card>` | 可移入鼠标交互的富内容悬停预览卡片，使用常规浮层表面背景 |
| `<x-ui::popover>` | 点击触发、可承载表单与操作按钮的通用浮层 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::tooltip>` | `<div>` | `tooltip` | 根节点（`inline-block`），挂载 `uiPopover({ hoverDelay, closeDelay })` 与 `x-id="['ui-tooltip']"` |
| `<x-ui::tooltip.trigger>` | `<div>`（**Trigger Container**） | `tooltip-trigger` | `x-ref="trigger"`，代理 `data-aria-describedby-proxy="$id('ui-tooltip')"`，监听悬停与聚焦事件 |
| `<x-ui::tooltip.content>` | `<div popover="manual" wire:ignore.self>` | `tooltip-content` | 提示浮层，`x-ref="panel"`、`role="tooltip"`、`x-bind:id="$id('ui-tooltip')"`，可内嵌 `<x-ui::kbd>` |

### 典型组合结构
```blade
<x-ui::tooltip :delay="200">
    <x-ui::tooltip.trigger>
        <x-ui::button variant="ghost" size="icon" aria-label="保存文档">
            <x-ui::icon name="save" />
        </x-ui::button>
    </x-ui::tooltip.trigger>

    <x-ui::tooltip.content side="top">
        保存文档 <x-ui::kbd>⌘S</x-ui::kbd>
    </x-ui::tooltip.content>
</x-ui::tooltip>
```

---

## 3. Props 与正交契约

### `<x-ui::tooltip>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `delay` | `int` | `250` | 强转 `(int)` 传入 `hoverDelay` | 鼠标悬停后延迟显示的毫秒数（键盘 `focusin` 立即显示，不受此延迟影响） |
| `closeDelay` | `int` | `80` | 强转 `(int)` 传入 `closeDelay` | 鼠标移出后延迟关闭的毫秒数（键盘 `focusout` 立即关闭） |

### `<x-ui::tooltip.content>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `side` | `string` | `'top'` | 经 `UiAttributes::anchor()` 校验；`top` \| `right` \| `bottom` \| `left`，非法值回退 `'bottom'` | 首选提示方向（空间不足自动翻转） |
| `align` | `string` | `'center'` | 经 `UiAttributes::anchor()` 校验；`start` \| `center` \| `end`，非法值回退 `'center'` | 对齐方式 |
| `offset` | `int` | `6` | 强转 `(int)` 并下限钳制 `max(0, $offset)` | 浮层与触发元素的像素间距 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（`width: fit-content; max-width: 20rem`）。

### 属性透传规则
- 所有子组件透传宿主 `$attributes`，不输出默认 `class`。

---

## 4. 数据流、状态机与核心交互

- **非侵入式 Top Layer（`popover="manual"`）**：
  - 打开 Tooltip 不会关闭页面上已展开的 `Popover` / `DropdownMenu` / `Select`。
  - 配合 `wire:ignore.self` 保护展开态免受 Livewire Morph 覆盖。
- **触发流程**：
  1. `pointerenter`（且 `$event.pointerType !== 'touch'`）-> `scheduleOpen()`（等待 `delay` 毫秒后调用 `show()`）。
  2. `pointerleave` -> `scheduleClose()`（等待 `closeDelay` 毫秒后调用 `hide()`）。
  3. `focusin` -> 立即 `show()`；`focusout` -> 立即 `hide()`。
  4. 禁用检查：`show()` 检测 `isDisabled(this.$root)` 或 `isDisabled(this.$refs.trigger)` 时直接早退。
- **模块级共享 `Escape` 栈（[overlay.js](../../assets/js/core/overlay.js)）**：
  - 打开 `popover="manual"` 面板时注册至 `activeManualPopovers`（0 个打开时零全局监听，N 个打开时仅 1 个 `window` `keydown` 监听）。
  - 按 `Escape` 时若页面不存在已打开的 `popover="auto"` 浮层，则关闭栈顶手动浮层。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 提示浮层显示时 |
| `ui-close` | — | 提示浮层关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Tab` 聚焦触发器内元素 | `focusin` 立即显示 Tooltip |
| `Tab` 移出触发器 | `focusout` 立即隐藏 Tooltip |
| `Escape` | 通过共享 `activeManualPopovers` 监听器关闭当前提示（焦点保留在触发元素） |

### ARIA 与焦点管理
- `.content` 声明 `role="tooltip"` 并绑定唯一 `$id('ui-tooltip')`。
- `.trigger` 通过 `x-bind:data-aria-describedby-proxy="$id('ui-tooltip')"` 由 `uiPopover` 自动追加到内部可聚焦元素的 `aria-describedby`（保留并合并宿主原有的 `aria-describedby` 列表）。
- 提示框本身不可聚焦（`pointer-events: none`）。

### 关键边界场景
- **与 `<x-ui::kbd>` 组合**：`tooltip.css` 检测到 `:has([data-slot='kbd'])` 时自动将右侧内边距从 `0.75rem` 收窄至 `0.375rem`，让快捷键徽章贴边对齐。
- **禁用按钮触发器**：原生 `<button disabled>` 不接收 `focusin` 且在部分浏览器中不触发 `pointerenter`；若需给禁用按钮展示禁用原因提示，宿主需在外层或替代元素上管理交互。

---

## 6. 样式与主题契约

- 继承 `base.css` 的 `[popover][data-slot]` 淡入淡出过渡与 Top Layer 重置，并覆写为高对比反色表面。
- 关键 **Theme Token**：`--background-color-tooltip`、`--text-color-tooltip`、`--radius-md`、`--shadow-floating`、`--text-xs`、`--transition-duration-fast`、`--ease-ui`。
- 边框环使用 `color-mix(in srgb, var(--text-color-tooltip) 12%, transparent)`，在亮/暗主题下自动保持微弱描边层次。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **`popover="manual"` 隔离**：展开提示不会意外关闭页面中已打开的菜单或弹窗。
- [ ] **共享 `Escape` 监听**：零空闲全局监听，按 `Escape` 可关闭且不干扰 `popover="auto"` 优先级。
- [ ] **自动 `aria-describedby` 代理**：自动追加至内层可聚焦元素且不覆写宿主原有描述 ID。

### 需要您重点确认的潜在疑问 / 边界行为
1. **WCAG 1.4.13 Hoverable（可悬停在提示框上）约束**：
   - **当前实现**：`tooltip-content` 设置了 `pointer-events: none` 且未监听自身 `pointerenter`，鼠标移向提示框本身时即触发触发器的 `pointerleave` 并在 `80ms` 后关闭。
   - **待确认**：纯简短文字提示通常无需悬停选中，是否维持 `pointer-events: none`（轻快防遮挡），还是需要按 WCAG 1.4.13 允许鼠标移入 Tooltip 保持不关？
2. **与 `HoverCard` 的延迟 prop 命名不一致**：
   - **当前实现**：`Tooltip` 使用 `delay` + `closeDelay`，而 `HoverCard` 使用 `openDelay` + `closeDelay`。
   - **待确认**：是否有意区分，还是建议统一为 `openDelay` / `closeDelay`？
