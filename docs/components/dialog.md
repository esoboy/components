# Dialog（模态对话框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::dialog>`（子组件：`.trigger` · `.content` · `.header` · `.title` · `.description` · `.body` · `.footer` · `.close`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.content`：`@blaze`；其余子组件：`@blaze(fold: true)` |
| Alpine 模块 | `uiDialog`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [dialog/index.blade.php](../../resources/views/components/dialog/index.blade.php) · [dialog/content.blade.php](../../resources/views/components/dialog/content.blade.php) · [dialog/trigger.blade.php](../../resources/views/components/dialog/trigger.blade.php) · [dialog/close.blade.php](../../resources/views/components/dialog/close.blade.php) · [dialog.css](../../assets/css/components/dialog.css) · [base.css](../../assets/css/base.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 基于原生 HTML `<dialog>`（`showModal()` Top Layer）提供居中模态对话框，用于承载需要用户专注处理的表单、详情编辑或复合交互内容。
- 管理模态打开/关闭过渡动画、背景遮罩点击关闭、背景页面滚动锁定（带滚动条宽度补偿）、焦点陷阱（`x-trap`）与关闭后焦点自动归还。
- 通过 `x-modelable="open"` 支持 Livewire 4 `wire:model` 双向受控开关，也可纯客户端由 `.trigger` / `.close` 驱动。

### 明确不负责（与宿主应用的边界）
- 不内置表单提交逻辑、确认按钮或业务动作：内容区与底部操作按钮完全由 **Host Application** 在子组件插槽中组合声明。
- 不作为 **Livewire Form Control** 参与 **Field Context** 或 Laravel `$errors` 校验。
- 不支持通过 prop 切换为非模态（`modal: false`）：虽然底层 `uiDialog` 支持 `modal` 参数，但 `<x-ui::dialog>` 模板固定以模态模式运行。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::dialog>` | 通用居中模态对话框，默认允许点击遮罩与 `Escape` 关闭，默认带右上角关闭按钮，提供 `.body` 独立滚动区 |
| `<x-ui::alert-dialog>` | 高风险打断式确认对话框（`role="alertdialog"`），强制不可通过遮罩/Escape 关闭，支持 `status` 与 `.media` 图标区 |
| `<x-ui::sheet>` | 视口四边滑入的模态侧边面板，适合表单抽屉、详情侧栏与移动端菜单 |
| `<x-ui::drawer>` | 支持拖拽手柄与滑动手势关闭的抽屉面板（底部/顶部/左右），偏向移动端交互 |
| `<x-ui::popover>` | 锚定在触发元素附近的非模态轻量浮层（基于 Popover API），不锁定背景滚动 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::dialog>` | `<div>` | `dialog` | 根节点，挂载 `x-data="uiDialog(...)"`、`x-modelable="open"`、`x-id="['ui-dialog-title', 'ui-dialog-desc']"` |
| `<x-ui::dialog.trigger>` | `<div>`（**Trigger Container**） | `dialog-trigger` | 点击触发 `show($el, $event)`，不渲染 `<button>` 以避免嵌套冲突 |
| `<x-ui::dialog.content>` | `<dialog wire:ignore.self>` | `dialog-content` | 模态面板主体，`role="dialog"`、`aria-modal="true"`、`x-trap="open"`，可选内置右上角关闭按钮 |
| `<x-ui::dialog.header>` | `<div>` | `dialog-header` | 顶部标题与描述纵向排布容器（若存在 `[data-dismiss]` 自动预留右侧 `2rem` 内边距） |
| `<x-ui::dialog.title>` | `<h2>` | `dialog-title` | 对话框标题，自动绑定 `x-bind:id="$id('ui-dialog-title')"` |
| `<x-ui::dialog.description>` | `<p>` | `dialog-description` | 对话框描述文本，自动绑定 `x-bind:id="$id('ui-dialog-desc')"` |
| `<x-ui::dialog.body>` | `<div>` | `dialog-body` | 中部独立可滚动正文区（`flex: 1 1 auto; min-height: 0; overflow-y: auto`） |
| `<x-ui::dialog.footer>` | `<div>` | `dialog-footer` | 底部操作区，右对齐、带顶部分隔线与次级背景色（`--background-color-surface-sunken`） |
| `<x-ui::dialog.close>` | `<div>`（**Trigger Container**） | `dialog-close` | 点击触发 `hide()`，用于包裹取消/关闭按钮 |

### 典型组合结构
```blade
<x-ui::dialog wire:model="editing">
    <x-ui::dialog.trigger>
        <x-ui::button>编辑资料</x-ui::button>
    </x-ui::dialog.trigger>

    <x-ui::dialog.content size="lg">
        <x-ui::dialog.header>
            <x-ui::dialog.title>编辑个人资料</x-ui::dialog.title>
            <x-ui::dialog.description>修改完成后点击保存以同步至服务器。</x-ui::dialog.description>
        </x-ui::dialog.header>

        <x-ui::dialog.body>
            {{-- 表单内容 --}}
        </x-ui::dialog.body>

        <x-ui::dialog.footer>
            <x-ui::dialog.close>
                <x-ui::button variant="outline">取消</x-ui::button>
            </x-ui::dialog.close>
            <x-ui::button wire:click="save" loading>保存</x-ui::button>
        </x-ui::dialog.footer>
    </x-ui::dialog.content>
</x-ui::dialog>
```

---

## 3. Props 与正交契约

### `<x-ui::dialog>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `open` | `bool` | `false` | 布尔序列化至 `uiDialog({ open })` | 初始展开态；绑定 `wire:model` 时由 Livewire 属性受控 |
| `dismissible` | `bool` | `true` | 布尔序列化至 `uiDialog({ dismissible })` | 是否允许点击遮罩与按 `Escape` 键关闭 |

### `<x-ui::dialog.content>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve(..., ComponentSize::CONTAINER)` 校验；非法值抛 `InvalidArgumentException` | 控制对话框最大宽度或全屏模式 |
| `showCloseButton` | `bool` | `true` | 布尔判断 | 是否在右上角渲染默认关闭图标按钮（`data-dismiss`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：仅 `.content` 支持 `ComponentSize::CONTAINER` — `xs` | `sm` | `md` | `lg` | `xl` | `2xl` | `full`（默认 `md`）。

### 属性透传规则
- 所有子组件均透传全部宿主 `$attributes` 且不输出默认 `class`。
- `<x-ui::dialog.trigger>` 与 `<x-ui::dialog.close>` 会提取并拼接宿主传入的 `x-on:click`（先执行宿主表达式，再执行 `show($el, $event)` / `hide()`），通过 `$attributes->except(['x-on:click'])` 避免属性重复覆盖。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 协同与 Morph 保护
- **双向绑定**：根节点声明 `x-modelable="open"`，支持 `wire:model` / `wire:model.live` 控制开关。
- **Top Layer Morph 保护**（遵循 ADR-0005）：`<dialog>` 声明 `wire:ignore.self`，防止 Livewire Morph 移除原生 `[open]` 属性或破坏 Top Layer 堆叠；同时对话框内部的表单、错误提示与按钮仍正常响应 Livewire 局部更新。
- **销毁清理**：组件卸载或 `wire:navigate` 切换页面时，`destroy()` 自动解除 `pointerdown` 监听、释放滚动锁并调用 `panel.close()`。

### 状态转换与核心流程（`uiDialog`）
1. **打开（`show(trigger, event)` 或 `open = true`）**：
   - 若根节点处于禁用态（`isDisabled(this.$root)`），直接忽略。
   - 记录焦点归还目标 `returnFocusEl`（优先解析触发器内首个可聚焦元素，回退至 `document.activeElement`）。
   - 同步 `aria-labelledby` / `aria-describedby`：自动扫描内部 `[data-slot="dialog-title"]` 与 `[data-slot="dialog-description"]` 的 `id` 并挂载至 `<dialog>`（若宿主已显式设置对应 ARIA 属性则尊重宿主值）。
   - 移除 `data-closed`、添加 `data-open`，调用原生 `panel.showModal()` 进入 Top Layer。
   - 通过模块级 `activeModals` 集合引用计数锁定 `document.documentElement` 滚动，并计算滚动条宽度补偿 `paddingRight` 以避免页面横向抖动；支持多层模态嵌套，仅在全部模态关闭后恢复滚动。
   - 派发 `ui-open` 事件。
2. **关闭（`hide()` / 遮罩点击 / `Escape` / `open = false`）**：
   - **防误触遮罩关闭**：`onBackdropClick` 仅在 `dismissible === true`、且 `pointerdown` 与 `click` 均落在面板边界矩形之外（`isOutsidePanel`）时触发 `hide()`，避免在对话框内选中文本拖出边界后松开导致意外关闭。
   - **拦截原生 `cancel`**：`onCancel` 始终 `event.preventDefault()` 阻止浏览器直接硬关闭，以便在 `dismissible === true` 时走统一的离场动画链路；`dismissible === false` 时阻断 `Escape` 关闭。
   - **离场过渡**：移除 `data-open`、添加 `data-closed`，通过 `waitAnimations(panel)` 等待 CSS 过渡结束后调用 `panel.close()` 并清理 `data-closed`；使用递增 `closeToken` 防止快速反复开关造成竞态。
3. **原生关闭回调（`onNativeClose()`）**：
   - 释放当前面板对应的滚动锁、同步 `this.open = false`、派发 `ui-close` 事件，若 `returnFocusEl` 仍在 DOM 中则调用 `focusElement(returnFocusEl)` 归还焦点。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 对话框通过 `showModal()` 打开完成时 |
| `ui-close` | — | 原生 `<dialog>` `close` 事件触发（离场动画结束或程序强制关闭）时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Tab` / `Shift + Tab` | 由 `x-trap="open"` 与原生 `showModal()` Top Layer 共同将焦点循环限制在对话框内部 |
| `Escape` | 触发原生 `cancel` 事件；`dismissible="true"` 时播放离场动画并关闭；`dismissible="false"` 时阻止关闭 |

### ARIA 与焦点管理
- `<dialog>` 声明 `role="dialog"` 与 `aria-modal="true"`。
- `syncDialogAria()` 在初始化与每次打开时自动将 `.title` / `.description` 的动态 `$id(...)` 关联至 `<dialog>` 的 `aria-labelledby` 与 `aria-describedby`（避免缺失子组件时产生悬空 ID 引用）。
- 内置关闭按钮携带本地化 `aria-label="{{ __('ui::ui.close') }}"`。
- 关闭后自动将焦点归还给打开前的触发元素。

### 关键边界场景
- **嵌套模态滚动锁**：模块级 `activeModals`（`Set`）计数保证弹窗内再打开二级 `Dialog` / `AlertDialog` / `Sheet` / `Drawer` 时，关闭子弹窗不会提前解锁主页面滚动。
- **超长内容与小视口**：面板最大高度 `calc(100dvh - 2rem)`、宽度 `calc(100% - 2rem)`；搭配 `<x-ui::dialog.body>` 时，头部与底部固定不滚动，仅正文区纵向滚动（`overscroll-behavior: contain`）。
- **无标题/描述场景**：未渲染 `.title` 或 `.description` 时不会写入无效的 `aria-labelledby` / `aria-describedby`；宿主应自行在 `.content` 上补充 `aria-label`。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- **共享基础层（`base.css`）**：
  - 重置 `dialog[data-slot]` UA 默认样式，未打开时 `display: none`。
  - `::backdrop` 使用 `--background-color-overlay-subtle` + `backdrop-filter: blur(4px)`，并通过 `@starting-style` 与 `[data-closed]::backdrop` 实现遮罩淡入淡出过渡（`--transition-duration-normal`、`--ease-ui`）。
- **组件层（`dialog.css`）**：
  - 面板通过 `@starting-style` 与 `[data-closed]` 实现 `opacity: 0; transform: scale(0.95)` 缩放淡入淡出。
  - 关键 **Theme Token**：`--width-dialog-{xs,sm,md,lg,xl,2xl}`、`--radius-xl`、`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--background-color-surface-sunken`、`--border-color-default`、`--ring-color-default`、`--shadow-dialog`、`--text-base`、`--text-sm`、`--transition-duration-normal`、`--ease-ui`。
  - `data-size="full"` 设置 `width: calc(100% - 2rem); max-width: none; height: calc(100dvh - 2rem)`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **原生 Top Layer**：基于 `<dialog>` + `showModal()`，不维护人工 `z-index` 或 Teleport 包装。
- [ ] **防误触遮罩**：拖拽文本越出对话框松开不会误关。
- [ ] **动态 ARIA 关联**：仅在实际存在 `.title` / `.description` 时写入 `aria-labelledby` / `aria-describedby`。
- [ ] **Trigger Container 模式**：`.trigger` 与 `.close` 渲染为 `<div>`，宿主自由放置 `<x-ui::button>` 或任意元素。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`.trigger` / `.close` 仅拼接 `x-on:click`，未处理 `@click` 简写**：
   - **当前实现**：`trigger.blade.php` 与 `close.blade.php` 仅读取 `$attributes->get('x-on:click')` 进行拼接；如果宿主写成 `<x-ui::dialog.trigger @click="track()">`，会同时存在 `@click` 与 `x-on:click` 两个独立事件监听，执行顺序取决于属性顺序且不走拼接逻辑。
   - **待确认**：是否需要同时兼容 `@click` 简写，或规范要求统一使用 `x-on:click`？
2. **`.trigger` 未拦截内部非原生禁用元素的点击冒泡**：
   - **当前实现**：`uiDialog.show()` 仅检查 `isDisabled(this.$root)`，未检查点击目标或 `trigger` 是否含 `[aria-disabled="true"]` / `[data-disabled]`。原生 `<button disabled>` 不会冒泡 `click`，但如果是 `<x-ui::button href="..." disabled>`（渲染为带 `aria-disabled="true"` 的 `<a>`）放在 `.trigger` 内，点击仍会冒泡打开对话框。
   - **待确认**：`show()` 是否应同时校验 `isDisabled(trigger)` 与 `event?.target?.closest('[aria-disabled="true"], [data-disabled]')`？
3. **非模态模式未通过 prop 暴露**：
   - **当前实现**：`uiDialog` 底层已实现 `modal: false`（调用 `panel.show()` 且不锁滚动），但 `<x-ui::dialog>` 未暴露 `modal` prop。
   - **待确认**：是否刻意保持 `Dialog` 仅为模态（非模态统一引导使用 `Popover`），无需暴露 `modal` prop？
