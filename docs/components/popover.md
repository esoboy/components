# Popover（气泡卡片）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::popover>`（子组件：`.trigger` · `.content` · `.header` · `.title` · `.description` · `.close`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.content`：`@blaze`；其余子组件：`@blaze(fold: true)` |
| Alpine 模块 | `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）+ 锚点定位引擎（[anchor.js](../../assets/js/core/anchor.js)） |
| 关键源码 | [popover/index.blade.php](../../resources/views/components/popover/index.blade.php) · [popover/trigger.blade.php](../../resources/views/components/popover/trigger.blade.php) · [popover/content.blade.php](../../resources/views/components/popover/content.blade.php) · [popover/close.blade.php](../../resources/views/components/popover/close.blade.php) · [popover.css](../../assets/css/components/popover.css) · [overlay.js](../../assets/js/core/overlay.js) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 基于原生 Popover API（`popover="auto"`）提供锚定在触发元素附近的非模态轻量浮层，用于承载快速设置表单、筛选器、详情摘要与小型交互面板。
- 自动追踪触发元素位置（支持视口碰撞自动翻转 `allowFlip`、滚动/缩放监听、RTL 对齐镜像与 `--anchor-width` 宽度同步），并支持 `wire:model` 双向受控开关。

### 明确不负责（与宿主应用的边界）
- 不锁定页面背景滚动、不渲染模态遮罩、不启用焦点陷阱（`x-trap`）：模态打断交互请使用 `<x-ui::dialog>`。
- 不管理菜单项键盘漫游（`role="menu"` / 方向键循环 / Typeahead）：操作菜单请使用 `<x-ui::dropdown-menu>`。
- 不支持悬停自动触发（悬停预览卡片请使用 `<x-ui::hover-card>`，纯提示文字请使用 `<x-ui::tooltip>`）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::popover>` | 点击触发的非模态锚定浮层（`popover="auto"`），可容纳任意表单与按钮 |
| `<x-ui::hover-card>` | 悬停/聚焦延迟触发的预览卡片（`popover="manual"`），鼠标可移入卡片交互 |
| `<x-ui::tooltip>` | 悬停/聚焦触发的纯文本提示（`popover="manual"`、`role="tooltip"`、`pointer-events: none`） |
| `<x-ui::dropdown-menu>` | 面向命令动作的弹出菜单（`role="menu"`，支持方向键/子菜单/勾选/单选） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::popover>` | `<div>` | `popover` | 根节点（`inline-block`），挂载 `uiPopover({ open })` 与 `x-modelable="open"` |
| `<x-ui::popover.trigger>` | `<div>`（**Trigger Container**） | `popover-trigger` | `x-ref="trigger"`，声明 `data-aria-expanded-proxy`，点击调用 `toggle()` |
| `<x-ui::popover.content>` | `<div popover="auto" wire:ignore.self>` | `popover-content` | Top Layer 浮层面板，`x-ref="panel"`，监听原生 `toggle` 事件同步开合态 |
| `<x-ui::popover.header>` | `<div>` | `popover-header` | 顶部标题与描述纵向容器 |
| `<x-ui::popover.title>` | `<div>` | `popover-title` | 浮层标题文本 |
| `<x-ui::popover.description>` | `<p>` | `popover-description` | 浮层辅助说明文本 |
| `<x-ui::popover.close>` | `<div>`（**Trigger Container**） | `popover-close` | 点击执行宿主 `x-on:click` 并调用 `hide(true)` 关闭浮层且归还焦点至触发器 |

### 典型组合结构
```blade
<x-ui::popover wire:model="open">
    <x-ui::popover.trigger>
        <x-ui::button variant="outline">显示设置</x-ui::button>
    </x-ui::popover.trigger>

    <x-ui::popover.content side="bottom" align="start" :offset="8">
        <x-ui::popover.header>
            <x-ui::popover.title>列宽设置</x-ui::popover.title>
            <x-ui::popover.description>调整当前视图的默认尺寸。</x-ui::popover.description>
        </x-ui::popover.header>

        {{-- 表单控件 --}}

        <x-ui::popover.close>
            <x-ui::button size="sm" variant="outline">完成</x-ui::button>
        </x-ui::popover.close>
    </x-ui::popover.content>
</x-ui::popover>
```

---

## 3. Props 与正交契约

### `<x-ui::popover>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `open` | `bool` | `false` | 布尔序列化至 `uiPopover` | 初始展开态，配合 `wire:model` 实现服务端受控 |

### `<x-ui::popover.content>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `side` | `string` | `'bottom'` | 经 `UiAttributes::anchor()` 校验；白名单 `top` \| `right` \| `bottom` \| `left`，非法值回退 `'bottom'` | 首选弹出方向（空间不足时自动翻转） |
| `align` | `string` | `'center'` | 经 `UiAttributes::anchor()` 校验；白名单 `start` \| `center` \| `end`，非法值回退 `'center'` | 沿对齐轴的对齐方式（垂直弹出时自动感知 RTL） |
| `offset` | `int` | `8` | 强转 `(int)` 并下限钳制 `max(0, $offset)` | 浮层与触发器之间的像素间距 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（面板默认宽 `18rem`、上限 `calc(100vw - 1rem)`，宿主可直接通过 Tailwind 工具类覆写）。

### 属性透传规则
- 全部子组件透传宿主 `$attributes`，不输出默认 `class`。
- `.close` 拼接宿主 `x-on:click`；`.trigger` 直接输出 `x-on:click="toggle()"`（见 §7 待确认点）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 协同与 Morph 保护
- **双向绑定**：根节点声明 `x-modelable="open"`，支持 `wire:model` / `wire:model.live`。
- **Morph 保护**：`.content` 声明 `wire:ignore.self`，保护原生 `:popover-open` Top Layer 状态不被 Livewire Morph 重置，同时内部表单/内容正常更新。
- **全局定位协调器（[anchor.js](../../assets/js/core/anchor.js)）**：
  - 模块级单例管理所有打开的锚定浮层：0 个打开时零全局监听、零 `ResizeObserver`、零 `rAF`；N 个打开时共享 1 套 capture `scroll` + `resize` + `visualViewport` + `ResizeObserver`，每帧合并为单次“批量读几何 -> 批量写坐标” `rAF`。
  - 关闭或组件 `destroy()` 时立即停止追踪并调用 `hidePopover()`。

### 状态转换与核心流程（`uiPopover`）
1. **打开（`show()` / `toggle()` / `open = true`）**：
   - 若根节点或 `$refs.trigger` 为禁用态（`isDisabled`），直接忽略。
   - 同步触发器宽度至 `--anchor-width`、移除 `data-closed`、添加 `data-open`，调用原生 `panel.showPopover()`。
   - 计算并写入固定定位坐标（`computeTopLayerPosition`，含视口 `8px` 安全边距、自动翻转与 RTL 对齐），随后注册 `trackAnchoredElement`。
   - 同步内部可聚焦触发元素的 `aria-expanded="true"`，派发 `ui-open`。
2. **关闭（`hide(restoreFocus)` / 原生 light-dismiss / `Escape`）**：
   - 停止锚点追踪，移除 `data-open`、添加 `data-closed`，派发 `ui-close`。
   - 等待 `waitAnimations(panel)` 淡出完成后调用 `panel.hidePopover()` 并清理 `data-closed`。
   - 原生 `popover="auto"` 点击外部或按 `Escape` 时，浏览器先关闭 Top Layer 并触发 `toggle` 事件，`onToggle` 将 `this.open` 同步为 `false`。
   - 若通过 `.close` 关闭（`hide(true)`），调用 `focusElement(resolveFocusableTarget($refs.trigger))` 归还焦点。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 浮层打开完成时 |
| `ui-close` | — | 浮层开始关闭或状态复位时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Enter` / `Space`（焦点在触发器按钮） | 原生触发 `click`，切换浮层开合 |
| `Escape` | 原生 `popover="auto"` 关闭浮层（Top Layer 自动处理嵌套栈，优先关闭最顶层） |
| `Tab` / `Shift + Tab` | 非模态自然 Tab 流，不设焦点陷阱 |

### ARIA 与焦点管理
- `.trigger` 声明 `data-aria-expanded-proxy`：`uiPopover` 在初始化及 `open` 变化时自动查找内部可聚焦元素（`resolveFocusableTarget`），动态写入 `aria-expanded="true|false"`，避免在非交互 `<div>` 上写入非法 ARIA。
- 点击 `.close` 时自动调用 `hide(true)` 将焦点归还触发器内的可聚焦元素。

### 关键边界场景
- **互斥关闭**：因使用原生 `popover="auto"`，打开新的 `Popover` 或 `DropdownMenu` 时，浏览器自动 light-dismiss 同级已打开的 `popover="auto"` 浮层。
- **视口边缘与移动键盘**：定位引擎监听 `window.visualViewport` 的 `resize` / `scroll`，软键盘弹起时自动重算位置并视需翻转 `side`。

---

## 6. 样式与主题契约

- 面板表面、圆角、阴影及 `@starting-style` / `[data-closed]` 透明度过渡均继承自 `base.css` 的 `:where([popover][data-slot])`。
- 关键 **Theme Token**：`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--radius-lg`、`--ring-color-default`、`--shadow-floating`、`--text-sm`、`--transition-duration-fast`、`--ease-ui`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **原生 Popover API**：基于 `popover="auto"` 进入 Top Layer，天然避开父级 `overflow: hidden` 裁切。
- [ ] **零闲置开销锚定**：关闭状态下零全局监听器与 `ResizeObserver`。
- [ ] **Trigger Container ARIA 代理**：自动向内层按钮同步 `aria-expanded`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **展开态下再次点击 `.trigger` 可能因原生 `popover="auto"` light-dismiss 导致先关后开**：
   - **当前实现**：`.trigger` 通过 `x-on:click="toggle()"` 控制开关而未使用原生 `popovertarget`。由于 `.content` 是 `popover="auto"`，当面板已展开时点击 `.trigger`，浏览器会在 `pointerdown` 阶段先执行 light-dismiss 关闭浮层（触发 `toggle` 事件使 `open = false`），随后的 `click` 事件触发 `toggle()` 看到 `open === false` 又立即重新打开。
   - **待确认**：是否需要复现验证并在 `pointerdown` 记录状态或改用原生 `popovertarget` / 延迟判断来确保点击触发器可稳定收起？
2. **`.trigger` 未拼接宿主 `x-on:click`，且未代理 `aria-haspopup`**：
   - **当前实现**：`popover/trigger.blade.php` 直接写死 `x-on:click="toggle()"`（不像 `.close` 那样合并宿主 `x-on:click`），且未设置 `data-aria-haspopup-proxy="dialog"`。
   - **待确认**：是否需要与 `.close` / `dialog.trigger` 对齐拼接 `x-on:click`？
