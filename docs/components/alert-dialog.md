# Alert Dialog（警示确认对话框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::alert-dialog>`（子组件：`.trigger` · `.content` · `.header` · `.media` · `.title` · `.description` · `.footer` · `.action` · `.cancel`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.content`：`@blaze`；其余子组件：`@blaze(fold: true)` |
| Alpine 模块 | `uiDialog`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [alert-dialog/index.blade.php](../../resources/views/components/alert-dialog/index.blade.php) · [alert-dialog/content.blade.php](../../resources/views/components/alert-dialog/content.blade.php) · [alert-dialog/media.blade.php](../../resources/views/components/alert-dialog/media.blade.php) · [alert-dialog/action.blade.php](../../resources/views/components/alert-dialog/action.blade.php) · [alert-dialog/cancel.blade.php](../../resources/views/components/alert-dialog/cancel.blade.php) · [dialog.css](../../assets/css/components/dialog.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供高优先级的打断式确认对话框（`role="alertdialog"`），用于不可逆操作确认（如删除资源、清空数据、强制登出），要求用户显式点击确认或取消按钮。
- 强制锁定 `dismissible: false`（禁止点击遮罩或按 `Escape` 键误关），且不渲染右上角关闭按钮。
- 支持语义状态色板（**Status**）驱动 `.media` 图标徽章，并支持左对齐（`default`）与居中卡片（`center`）两种排版布局。

### 明确不负责（与宿主应用的边界）
- 不内置确认/取消按钮的文案与样式：按钮由 **Host Application** 放入 `.action` 与 `.cancel` **Trigger Container** 中自由定制（如 `status="danger"` 的删除按钮）。
- 不提供 `.body` 独立滚动正文容器：定位为简洁警示确认，不承载长表单（长表单请使用 `<x-ui::dialog>`）。
- 不负责异步操作状态机：`.action` 点击即触发 `hide()`（见 §7 待确认点）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::alert-dialog>` | 打断式确认（`role="alertdialog"`、`dismissible: false`、无关闭 X、支持 `align="center"` 与 `.media`） |
| `<x-ui::dialog>` | 通用内容/表单对话框（`role="dialog"`、默认可点遮罩与 `Escape` 关闭、带 `.body` 与关闭按钮） |
| `<x-ui::alert>` | 页面内嵌的静态警示横幅，非浮层不打断交互 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::alert-dialog>` | `<div>` | `alert-dialog` | 根节点，挂载 `uiDialog({ open, dismissible: false })`、`x-modelable="open"`、`x-id="['ui-alert-title', 'ui-alert-desc']"` |
| `<x-ui::alert-dialog.trigger>` | `<div>`（**Trigger Container**） | `alert-dialog-trigger` | 点击触发 `show($el, $event)` |
| `<x-ui::alert-dialog.content>` | `<dialog wire:ignore.self>` | `alert-dialog-content` | 模态确认面板，`role="alertdialog"`、`aria-modal="true"`、`x-trap="open"` |
| `<x-ui::alert-dialog.header>` | `<div>` | `alert-dialog-header` | 头部 Grid 布局；检测到内部存在 `.media` 时自动切换为两列图文布局（`align="center"` 时垂直居中堆叠） |
| `<x-ui::alert-dialog.media>` | `<div>` | `alert-dialog-media` | `2.5rem × 2.5rem` 语义图标容器，承载 `<x-ui::icon>` |
| `<x-ui::alert-dialog.title>` | `<h2>` | `alert-dialog-title` | 警示标题，绑定 `x-bind:id="$id('ui-alert-title')"` |
| `<x-ui::alert-dialog.description>` | `<p>` | `alert-dialog-description` | 警示说明，绑定 `x-bind:id="$id('ui-alert-desc')"` |
| `<x-ui::alert-dialog.footer>` | `<div>` | `alert-dialog-footer` | 底部操作栏；`default` 时右对齐 flex，`center` 时等宽列网格 |
| `<x-ui::alert-dialog.action>` | `<div>`（**Trigger Container**） | `alert-dialog-action` | 确认动作容器，点击执行宿主 `x-on:click` 并调用 `hide()` |
| `<x-ui::alert-dialog.cancel>` | `<div>`（**Trigger Container**） | `alert-dialog-cancel` | 取消动作容器，点击执行宿主 `x-on:click` 并调用 `hide()` |

### 典型组合结构
```blade
<x-ui::alert-dialog align="center">
    <x-ui::alert-dialog.trigger>
        <x-ui::button variant="outline" status="danger">删除项目</x-ui::button>
    </x-ui::alert-dialog.trigger>

    <x-ui::alert-dialog.content status="danger">
        <x-ui::alert-dialog.header>
            <x-ui::alert-dialog.media>
                <x-ui::icon name="triangle-alert" />
            </x-ui::alert-dialog.media>
            <x-ui::alert-dialog.title>确认删除该项目？</x-ui::alert-dialog.title>
            <x-ui::alert-dialog.description>删除后所有历史记录与附件将永久不可恢复。</x-ui::alert-dialog.description>
        </x-ui::alert-dialog.header>

        <x-ui::alert-dialog.footer>
            <x-ui::alert-dialog.cancel>
                <x-ui::button variant="outline" class="w-full">取消</x-ui::button>
            </x-ui::alert-dialog.cancel>
            <x-ui::alert-dialog.action>
                <x-ui::button status="danger" class="w-full" wire:click="deleteProject">确认删除</x-ui::button>
            </x-ui::alert-dialog.action>
        </x-ui::alert-dialog.footer>
    </x-ui::alert-dialog.content>
</x-ui::alert-dialog>
```

---

## 3. Props 与正交契约

### `<x-ui::alert-dialog>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `open` | `bool` | `false` | 布尔序列化至 `uiDialog({ open, dismissible: false })` | 初始展开态，可配 `wire:model` 受控 |
| `align` | `string` | `'default'` | 通过 `@aware` 传递给 `.content`；仅 `'center'` 生效，其余值回退 `'default'` | 控制头部与底部排版方向（左对齐 / 居中） |

### `<x-ui::alert-dialog.content>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'sm'` | 经 `ComponentSize::resolve(..., 'sm', ComponentSize::CONTAINER)` 校验；非法值抛 `InvalidArgumentException` | 控制面板宽度（默认比 `Dialog` 更紧凑） |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 语义状态色板，向下传递给 `.media` 图标容器 |

### `<x-ui::alert-dialog.media>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 单独覆写图标徽章语义色板（不传时继承 `.content` 的 `status`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：`.content` 与 `.media` 支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：`.content` 支持 `ComponentSize::CONTAINER` — `xs` | `sm` | `md` | `lg` | `xl` | `2xl` | `full`（默认 `sm`）。

### 属性透传规则
- 全部子组件透传宿主 `$attributes`，不输出默认 `class`。
- `.trigger`、`.action`、`.cancel` 均拼接宿主 `x-on:click` 并通过 `$attributes->except(['x-on:click'])` 防覆盖。

---

## 4. 数据流、状态机与核心交互

- **复用 `uiDialog` 引擎**：与 `<x-ui::dialog>` 共享 Top Layer `showModal()`、滚动锁定（引用计数 + 滚动条宽度补偿）、`wire:ignore.self` Morph 保护、离场动画 `waitAnimations` 与焦点归还机制。
- **不可轻触关闭差异**：
  - 根节点固定传入 `dismissible: false`。
  - 点击遮罩 `onBackdropClick` 直接早退；按 `Escape` 触发 `onCancel` 后仅执行 `event.preventDefault()` 而不关闭面板。
  - 仅能通过点击 `.cancel`、`.action`，或由宿主更新 `wire:model` 绑定的布尔状态来关闭。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 警示框打开完成时 |
| `ui-close` | — | 警示框关闭完成时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Tab` / `Shift + Tab` | `x-trap="open"` 与 Top Layer 将焦点限制在警示框内部 |
| `Escape` | 被 `onCancel` 拦截阻止关闭（强迫用户做出明确选择） |

### ARIA 与焦点管理
- `<dialog>` 声明 `role="alertdialog"` 与 `aria-modal="true"`。
- `uiDialog` 的 `syncDialogAria` 自动扫描 `[data-slot="alert-dialog-title"]` 与 `[data-slot="alert-dialog-description"]` 的动态 `id`，自动写入 `aria-labelledby` 与 `aria-describedby`。
- 关闭后自动将焦点归还触发元素。

### 关键边界场景
- **状态色隔离**：`base.css` 对 `[data-slot='alert-dialog']:not([data-status])` 和 `[data-slot='alert-dialog-content']:not([data-status])` 重置状态变量，同时**有意不重置** `alert-dialog-media`，因此 `.content` 设置 `status="danger"` 时，内部 `.media` 自动染色，而内部未设 `status` 的 `<x-ui::button>`（被 `base.css` 重置）保持中性色，互不串色。
- **图文自适应**：`.header` 通过 `:has([data-slot='alert-dialog-media'])` 自动在有/无图标时切换单列与双列布局，无需额外 prop。

---

## 6. 样式与主题契约

- 复用 `dialog.css` 与 `base.css` 的全部模态面板、缩放动效与遮罩规则。
- 专有槽位样式：
  - `[data-slot='alert-dialog-media']`：消费 `--status-soft`（回退 `--background-color-muted`）与 `--status-color`（回退 `--text-color-default`），内部 `svg` 固定 `--spacing (size-5)`。
  - `[data-slot='alert-dialog-content'][data-align='center']`：切换头部为单列居中、底部为等宽列 Grid（`grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr)`）。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **强打断语义**：`role="alertdialog"` + 强制 `dismissible: false` + 无右上角关闭按钮。
- [ ] **紧凑默认尺寸**：`.content` 默认 `size="sm"`（区别于 `Dialog` 的 `md`）。
- [ ] **状态色精确作用域**：`.content` 的 `status` 仅染 `.media`，不污染内部中性按钮。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`.action` 包装异步 Livewire 按钮时会立即关闭弹窗**：
   - **当前实现**：`<x-ui::alert-dialog.action>` 固定在 `x-on:click` 中执行 `hide()`。若宿主将 `<x-ui::button wire:click="delete" loading>` 放入 `.action` 内，点击后会立即关闭弹窗，用户看不到按钮的 `loading` 状态，且服务端校验失败时弹窗已经消失。
   - **待确认**：异步删除场景是推荐宿主**不使用 `.action` 直接在 `.footer` 放按钮**并在 Livewire 方法完成后设置 `$this->open = false`，还是希望 `.action` 增加 `close-on-click`（如 `:auto-close="false"`）选项？
2. **`align="center"` 下底部按钮未自动铺满 `.action` / `.cancel` 宽度**：
   - **当前实现**：`dialog.css` 规则 `[data-slot='alert-dialog-content'][data-align='center'] [data-slot='alert-dialog-footer'] > * { width: 100%; }` 作用在直接子元素 `.action` / `.cancel` 的 `<div>` 上，但内部 `<x-ui::button>` 默认是 `inline-flex`（内容宽度），不会自动撑满 100% 宽度，宿主必须手动给按钮加 `class="w-full"`。
   - **待确认**：是否应在 CSS 中补充 `[data-align='center'] [data-slot='alert-dialog-footer'] > [data-slot] > [data-slot='button'] { width: 100%; }` 让居中模式下的操作按钮自动等宽铺满？
