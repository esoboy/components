# Drawer（手势抽屉）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::drawer>`（子组件：`.trigger` · `.content` · `.header` · `.title` · `.description` · `.body` · `.footer` · `.close`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与纯结构子组件：`@blaze(fold: true)`；`.content`：`@blaze` |
| Alpine 模块 | `uiDrawer`（[drawer.js](../../assets/js/components/drawer.js)），组合扩展 `uiDialog`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [drawer/index.blade.php](../../resources/views/components/drawer/index.blade.php) · [drawer/content.blade.php](../../resources/views/components/drawer/content.blade.php) · [drawer/trigger.blade.php](../../resources/views/components/drawer/trigger.blade.php) · [drawer/close.blade.php](../../resources/views/components/drawer/close.blade.php) · [drawer.js](../../assets/js/components/drawer.js) · [drawer.css](../../assets/css/components/drawer.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 基于原生 `<dialog>` Top Layer 提供边缘滑出抽屉（默认底部 `bottom`），并内置拖拽手柄（`drawer-handle`）与指针拖拽关闭交互，偏向移动端操作面板与轻量任务流。
- 复用 `uiDialog` 提供的模态遮罩、背景滚动锁定、焦点陷阱（`x-trap`）、焦点归还与 Livewire 4 `wire:model` 双向开关能力。

### 明确不负责（与宿主应用的边界）
- 不支持多段吸附高度（Snap Points，如 30% / 60% / 90% 停靠）：当前拖拽仅支持“回弹恢复”或“越过阈值关闭”二元结果。
- 不作为 **Livewire Form Control** 参与 **Field Context**。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::drawer>` | 默认从底部滑出，带内侧圆角与四向拖拽手柄（支持指针拖拽关闭），可选 `size` 刻度与 `showCloseButton`（默认 `false`） |
| `<x-ui::sheet>` | 默认从右侧滑出，贴边直角，默认 `size="sm"` 与右上角关闭按钮（`showCloseButton=true`），无拖拽手势 |
| `<x-ui::dialog>` | 居中模态对话框，缩放淡入淡出 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::drawer>` | `<div>` | `drawer` | 根节点，挂载 `uiDrawer(...)`、`x-modelable="open"`、`x-id="['ui-drawer-title', 'ui-drawer-desc']"` |
| `<x-ui::drawer.trigger>` | `<div>`（**Trigger Container**） | `drawer-trigger` | 点击触发 `show($el, $event)` |
| `<x-ui::drawer.content>` | `<dialog wire:ignore.self>` | `drawer-content` | 模态抽屉面板，声明 `side`、`size`、`showCloseButton` 与 `showHandle`，四向均可渲染内部 `drawer-handle`（`top` 渲染于底部边缘） |
| 内部拖拽手柄（条件输出） | `<div>` | `drawer-handle` | 绑定 `pointerdown`/`pointermove`/`pointerup`/`pointercancel` 驱动拖拽跟手 |
| `<x-ui::drawer.header>` | `<div>` | `drawer-header` | 顶部标题与描述容器 |
| `<x-ui::drawer.title>` | `<h2>` | `drawer-title` | 抽屉标题，绑定 `x-bind:id="$id('ui-drawer-title')"` |
| `<x-ui::drawer.description>` | `<p>` | `drawer-description` | 抽屉描述，绑定 `x-bind:id="$id('ui-drawer-desc')"` |
| `<x-ui::drawer.body>` | `<div>` | `drawer-body` | 中部独立纵向滚动区（`flex: 1 1 auto; min-height: 0; overflow-y: auto`） |
| `<x-ui::drawer.footer>` | `<div>` | `drawer-footer` | 底部操作按钮容器（右对齐 flex） |
| `<x-ui::drawer.close>` | `<div>`（**Trigger Container**） | `drawer-close` | 点击触发 `hide()` |

### 典型组合结构
```blade
<x-ui::drawer wire:model="showFilter">
    <x-ui::drawer.trigger>
        <x-ui::button variant="outline">筛选条件</x-ui::button>
    </x-ui::drawer.trigger>

    <x-ui::drawer.content side="bottom">
        <x-ui::drawer.header>
            <x-ui::drawer.title>筛选订单</x-ui::drawer.title>
            <x-ui::drawer.description>下拉手柄或点击外部可关闭面板。</x-ui::drawer.description>
        </x-ui::drawer.header>

        <x-ui::drawer.body>
            {{-- 筛选项 --}}
        </x-ui::drawer.body>

        <x-ui::drawer.footer>
            <x-ui::drawer.close>
                <x-ui::button variant="outline">关闭</x-ui::button>
            </x-ui::drawer.close>
            <x-ui::button wire:click="apply">应用筛选</x-ui::button>
        </x-ui::drawer.footer>
    </x-ui::drawer.content>
</x-ui::drawer>
```

---

## 3. Props 与正交契约

### `<x-ui::drawer>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `open` | `bool` | `false` | 布尔序列化至 `uiDrawer` | 初始展开态，支持 `wire:model` 双向绑定 |
| `dismissible` | `bool` | `true` | 布尔序列化至 `uiDrawer` | 是否允许点击遮罩、`Escape` 及拖拽手势关闭 |

### `<x-ui::drawer.content>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 行为 | 说明 |
| --- | --- | --- | --- | --- |
| `side` | `string` | `'bottom'` | 白名单 `top` \| `right` \| `bottom` \| `left`；非法值静默回退 `'bottom'` | 抽屉滑出方向（与 `sheet.content` 完全对齐） |
| `size` | `?string` | `null` | `ComponentSize::CONTAINER`（`xs`\|`sm`\|`md`\|`lg`\|`xl`\|`2xl`\|`full`），未传时自适应内容高度或默认侧栏宽度 | 复用共享边缘面板尺寸刻度 |
| `showCloseButton` | `bool` | `false` | 布尔解析 | 是否渲染右上角内置关闭按钮 `data-dismiss` |
| `showHandle` | `bool` | `true` | 布尔解析 | 是否渲染边缘拖拽手柄 `data-slot="drawer-handle"` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：可选支持 `ComponentSize::CONTAINER`（与 `<x-ui::sheet.content>` 共用 `base.css` 边缘尺寸契约）。

### 属性透传规则
- 全部子组件透传宿主 `$attributes`，不输出默认 `class`。
- `.trigger` 与 `.close` 拼接宿主 `x-on:click` 并剔除重复键。

---

## 4. 数据流、状态机与核心交互

### 继承 `uiDialog` 与拖拽状态机（`uiDrawer`）
- **基础模态能力**：完整继承 `uiDialog`（`showModal()`、`wire:ignore.self`、引用计数滚动锁、遮罩防误触、`waitAnimations` 离场、`syncDialogAria` 与焦点归还）。
- **拖拽状态流转**：
  1. `onPointerDown`：仅当 `dismissible === true` 且主按键（`event.button <= 0`）时置 `dragging = true`（驱动面板挂上 `data-dragging` 临时关闭 CSS `transition`），记录起始坐标并调用 `setPointerCapture(pointerId)` 锁定指针。
  2. `onPointerMove`：校验 `pointerId` 一致后，按方向符号 `resolveSign(panel)`（`bottom` 为 `+1`、`top` 为 `-1`、`left`/`right` 结合 `isRtl(panel)` 翻转）计算单向位移 `currentDelta = Math.max(0, delta)`，写入内联 `panel.style.transform = translateX/Y(...)`（不允许向反方向过度拉伸）。
  3. `onPointerUp`：计算关闭阈值 `Math.max(60, (isHorizontal ? offsetWidth : offsetHeight) * 0.25)`；释放指针捕获并清空内联 `transform`；若 `delta >= 阈值` 则调用 `this.hide()` 关闭，否则触发 CSS 过渡平滑回弹归位。
  4. `onPointerCancel` / `hide()` / `onCancel()` / `destroy()`：均自动清理 `dragging = false`、释放指针捕获并重置内联 `transform`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 抽屉打开完成时 |
| `ui-close` | — | 抽屉关闭完成时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Tab` / `Shift + Tab` | `x-trap="open"` 与 Top Layer 将焦点限制在抽屉内部 |
| `Escape` | `dismissible="true"` 时重置拖拽态并关闭；`dismissible="false"` 时阻断关闭 |

### ARIA 与焦点管理
- `<dialog>` 声明 `role="dialog"` 与 `aria-modal="true"`，由 `uiDialog` 自动关联 `.title`（`aria-labelledby`）与 `.description`（`aria-describedby`）。
- 拖拽手柄设置了 `touch-action: none`，防止移动端触控拖拽时与浏览器下拉刷新或页面滚动冲突。
- 关闭后自动将焦点归还触发元素。

### 关键边界场景
- **RTL 布局**：CSS 为 `left` / `right` 方向专门提供 `:dir(rtl)` 入场与离场 `translateX` 规则，`drawer.js` 的 `resolveSign` 同步感知 `isRtl(panel)`。
- **多指触控保护**：通过 `activePointerId` 过滤非当前捕获指针的移动/抬起事件，避免多点触控干扰。

---

## 6. 样式与主题契约

- 面板复用 `base.css` 的 `<dialog>` 遮罩模糊与淡入淡出规则。
- 关键 **Theme Token**：`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--border-color-default`、`--background-color-muted-strong`（手柄色）、`--radius-xl`（仅靠近视口内侧的两个角圆角）、`9999px (rounded-full)`、`--container-sm`、`--shadow-dialog`、`--text-base`、`--text-sm`、`--transition-duration-normal`、`--ease-ui`。
- 拖拽状态钩子：`[data-slot='drawer-content'][data-dragging]` 置 `transition: none`，保证跟手零延迟。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **原生 `<dialog>` + 拖拽手势**：无额外第三方拖拽库依赖，指针事件自动释放捕获。
- [ ] **防误触与多指隔离**：仅在 `dismissible="true"` 时允许拖拽，通过 `pointerId` 隔离多点触控。
- [ ] **四方向 RTL 适配**：`left`/`right` 进出场位移与逻辑属性均适配 RTL。

### 需要您重点确认的潜在疑问 / 边界行为
1. **左右方向（`side="left"` / `side="right"`）无法触发拖拽关闭**：
   - **当前实现**：`drawer.js` 完整编写了水平方向拖拽与 RTL 方向翻转逻辑，但 `drawer/content.blade.php` 仅在 `$resolvedSide === 'bottom' || $resolvedSide === 'top'` 时渲染 `drawer-handle` 并绑定指针事件，导致 `left` / `right` 模式下水平拖拽代码完全不可达。
   - **待确认**：左右方向是否本就不需要拖拽手势（应移除未达逻辑或明确文档），还是希望为左右方向补充侧边手柄或将指针监听挂在面板边缘？
2. **`side="top"` 时拖拽手柄位于顶部而非底部边缘**：
   - **当前实现**：`drawer/content.blade.php` 将 `drawer-handle` 固定渲染在 `{{ $slot }}` 之前；当 `side="top"` 时，手柄贴在屏幕最顶端而非抽屉底边（用户向上推关的自然抓手位置）。
   - **待确认**：`side="top"` 时是否应将 `drawer-handle` 调整至 `{{ $slot }}` 之后（面板底边）？
3. **拖拽超过阈值松手关闭时存在瞬间回弹闪烁**：
   - **当前实现**：`onPointerUp()` 先调用 `resetDrag(panel)` 清空内联 `panel.style.transform = ''`，再调用 `this.hide()` 挂上 `data-closed`。在清空内联 `transform` 到 `data-closed` 生效之间，面板可能瞬移回 `0px` 再滑出屏幕。
   - **待确认**：触发关闭时是否应保持当前 `transform` 直接过渡到离场位置，避免视觉跳动？
4. **与 `Sheet` 的 `side` 属性归属不对称**：
   - **当前实现**：`Drawer` 将 `side` 放在根节点 `<x-ui::drawer side="bottom">`，而 `Sheet` 将 `side` 放在内容节点 `<x-ui::sheet.content side="right">`。
   - **待确认**：这种差异是有意设计（因为 `Drawer` 的 `uiDrawer` 初始化需要 `side`），还是希望两者统一属性位置？
