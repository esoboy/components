# Resizable（可拖拽分栏容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::resizable.group>` · `<x-ui::resizable.panel>` · `<x-ui::resizable.handle>`（无顶层 `<x-ui::resizable>`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（交互式布局容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | `.group` / `.handle`：`@blaze`；`.panel`：`@blaze(fold: true)` |
| Alpine 模块 | `uiResizable`（[resizable.js](../../assets/js/components/resizable.js)），复用 `dom.js`（`isRtl`） |
| 关键源码 | [resizable/group.blade.php](../../resources/views/components/resizable/group.blade.php) · [resizable/panel.blade.php](../../resources/views/components/resizable/panel.blade.php) · [resizable/handle.blade.php](../../resources/views/components/resizable/handle.blade.php) · [resizable.css](../../assets/css/components/resizable.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供水平或垂直方向的多面板弹性分栏容器，允许用户通过 Pointer Capture 拖拽分隔手柄或键盘方向键实时调整相邻两个面板的百分比占比。
- 支持嵌套分栏（如左右分栏的右侧再嵌套上下分栏）、面板最小/最大占比约束、自动剩余空间平分以及 RTL 方向自适应。

### 明确不负责（与宿主应用的边界）
- 不内置 `localStorage` / Cookie 持久化：分栏比例记忆由 **Host Application** 监听 `ui-resize` 事件并自行存储或回传 Livewire。
- 不支持面板一键完全折叠（`collapsible` / `collapsedSize`）或动态隐藏面板的自动重分配动画。
- 不预设固定容器高度：`.group` 样式为 `width: 100%; height: 100%;`，外层容器高度由宿主指定。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::resizable.group>` | 用户可实时拖拽/键盘调整比例的多面板分栏工作区 |
| `<x-ui::sidebar>` | 应用级可折叠侧边导航壳层（含移动端 Sheet 抽屉与 Cookie 持久化） |
| `<x-ui::scroll-area>` | 单区域自定义滚动条容器，不涉及分栏比例调整 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::resizable.group>` | `<div>` | `resizable-group` | 分栏根容器，挂载 `x-data="uiResizable(...)"` 并通过 `@aware` 向 `.handle` 下发 `direction` |
| `<x-ui::resizable.panel>` | `<div>` | `resizable-panel` | 单个可缩放面板，通过 `data-default-size`/`data-min-size`/`data-max-size` 声明比例约束，运行时写入 `style="flex: N 1 0%"` 与 `data-panel-size` |
| `<x-ui::resizable.handle>` | `<div role="separator">` | `resizable-handle`（可选内部 `resizable-grip`） | 相邻面板间的拖拽分隔条，支持 Pointer Capture 拖拽与键盘微调 |

### 典型组合结构
```blade
<x-ui::resizable.group direction="horizontal" class="h-80 rounded-lg border">
    <x-ui::resizable.panel :default-size="30" :min-size="15" :max-size="50">
        左侧导航面板
    </x-ui::resizable.panel>
    <x-ui::resizable.handle with-handle />
    <x-ui::resizable.panel :default-size="70">
        主工作区面板
    </x-ui::resizable.panel>
</x-ui::resizable.group>
```

---

## 3. Props 与正交契约

### `<x-ui::resizable.group>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `direction` | `string` | `'horizontal'` | 分栏方向（`'vertical'` 生效，其余值回退 `'horizontal'`），决定 Flex 排列轴向与手柄方向 |

### `<x-ui::resizable.panel>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `defaultSize` | `int\|float\|null` | `null` | 初始占比（0–100）；未传时由剩余空间在所有未指定面板间平分 |
| `minSize` | `int\|float` | `10` | 允许缩放的最小百分比 |
| `maxSize` | `int\|float` | `90` | 允许缩放的最大百分比 |

### `<x-ui::resizable.handle>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `withHandle` | `bool` | `false` | 是否在分隔条中心渲染可见拖拽握把（`data-slot="resizable-grip"`，内含 `grip-vertical` 或 `grip-horizontal` 图标） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 三个子组件均通过 `$attributes->merge([...])` 透传全部宿主属性至各自根 `<div>`。

---

## 4. 数据流、状态机与核心交互

### 初始比例计算（`_initSizes()`）
1. 仅扫描直接子元素中 `data-slot="resizable-panel"` 的面板（天然支持嵌套 `.group` 互不干扰）。
2. 解析每个面板的 `data-default-size`；对未指定的面板平分 `Math.max(0, 100 - assignedSum)`。
3. 若所有面板初始总和偏离 `100` 超过 `0.01`，按比例整体归一化至总和 `100%`。
4. 通过 `_applySizes()` 将结果写入 `panel.style.flex = "${size} 1 0%"` 与保留一位小数的 `panel.dataset.panelSize`。

### 拖拽与成对重算流程
1. **开始拖拽（`startDrag`）**：
   - 仅响应鼠标主键/触摸（`event.button > 0` 忽略）；通过 `_handlePair(handle)` 向前后查找紧邻的左右/上下两个 `.panel` 兄弟节点。
   - 调用 `handle.setPointerCapture(event.pointerId)` 锁定指针事件，在手柄上写入 `data-dragging` **State Attribute**，记录初始坐标、容器轴向像素尺寸与两侧初始占比。
2. **拖拽移动（`onDrag`）**：
   - 校验 `pointerId` 防止多点触控干扰；水平模式自动感知 RTL（`dirSign = -1`）。
   - 将像素位移换算为百分比增量 `deltaPercent`，在两侧 `minSize` / `maxSize` 交集区间 `[Math.max(left.min, sum - right.max), Math.min(left.max, sum - right.min)]` 内钳制，保持相邻两面板之和 `sum` 不变、其余面板不动。
   - 同步更新 DOM 并派发尺寸变更事件。
3. **结束与销毁（`endDrag` / `destroy`）**：
   - 释放 Pointer Capture、移除 `data-dragging`、清空 `_dragState`；组件销毁时自动调用 `endDrag()` 防止残留状态。

### 对外事件清单
| 事件名 | `event.detail` | 冒泡 | 触发时机 |
| --- | --- | --- | --- |
| `ui-resize` | `{ sizes: number[] }` | 是（`$dispatch`） | 拖拽或键盘调整面板比例时 |
| `resize` | `{ sizes: number[] }` | 否（`bubbles: false`） | 同上（避免冒泡与全局 `window.resize` 冲突） |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| `.handle`（水平分栏） | `ArrowLeft` / `ArrowRight` | 以 `2%` 步长缩小/扩大前置面板（RTL 下自动反转左右键语义） |
| `.handle`（垂直分栏） | `ArrowUp` / `ArrowDown` | 以 `2%` 步长缩小/扩大上方面板 |
| `.handle` | `Shift + 方向键` | 以 `10%` 大步长调整面板比例 |
| `.handle` | `Home` / `End` | 将前置面板直接收缩至最小允许值 / 扩张至最大允许值 |

### ARIA 与焦点管理
- `.handle` 声明 `role="separator"`、`tabindex="0"` 与正交 `aria-orientation`（水平分栏的分隔条为 `vertical`，垂直分栏的分隔条为 `horizontal`）。
- 视觉命中热区通过 `::after` 伪元素向两侧各扩展 `0.25rem`（总宽/高约 `9px`），同时设置 `touch-action: none` 与 `user-select: none` 防止触摸滚动与文本误选。

### 关键边界场景
- **面板内容防撑爆**：`.panel` 设置 `min-width: 0; min-height: 0; overflow: auto;`，保证面板缩小至极窄时内部长文本或表格不会撑破 Flex 比例。
- **隐藏容器保护**：`startDrag` 检测到 `containerSize <= 0`（如隐藏 Tab 内的分栏）时直接返回，防止除零产生 `NaN`。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，基于 `[data-slot='resizable-*']`、`[data-direction='vertical']`、`[data-dragging]`。
- 关键 **Theme Token**：
  - 分隔条与握把：`--border-color-default`、`--background-color-surface`、`--text-color-muted`、`--color-focus`（悬停/拖拽/聚焦高亮）、`--ring-color-focus`
  - 圆角与图标：`--radius-sm`、`--spacing (size-3)`
  - 动效：`--transition-duration-fast`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **三组件组合形态**：无顶层 `<x-ui::resizable>`，采用 `<x-ui::resizable.group>` + `.panel` + `.handle` 语义拆分，天然支持多层嵌套。
- [ ] **Pointer Capture + 键盘双轨操作**：支持鼠标/触屏平滑拖拽、方向键 `2%` / `Shift 10%` 步进与 `Home`/`End` 极值跳转，且支持 RTL。
- [ ] **非冒泡 `resize` 防冲突**：同时派发可冒泡的 `ui-resize` 与 `bubbles: false` 的 `resize`，避免污染 `window.resize`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`.handle` 缺少 `aria-valuenow` / `aria-valuemin` / `aria-valuemax`**：
   - **当前实现**：`resizable/handle.blade.php` 输出了 `role="separator"`、`tabindex="0"` 与 `aria-orientation`，但 `resizable.js` 未动态写入 `aria-valuenow`（前置面板当前占比）、`aria-valuemin` 与 `aria-valuemax`，不完全满足 WAI-ARIA Window Splitter 规范。
   - **待确认**：是否需要在 `_applySizes()` 中同步更新各 `.handle` 的 `aria-valuenow` / `aria-valuemin` / `aria-valuemax`？
2. **Livewire Morph 重渲染可能覆盖面板内联 `style.flex`**：
   - **当前实现**：`resizable.js` 在初始化与拖拽时直接向 `.panel` 写入内联 `panel.style.flex`，模板未加 `wire:ignore.self` 也未提供 `x-modelable="sizes"`。若所在 Livewire 组件发生局部刷新并 Morph 到 `.panel` 节点，用户已拖拽的比例可能被重置。
   - **待确认**：是否需要为 `.panel` 增加 `wire:ignore.self` 保护或支持 `x-modelable="sizes"` 双向绑定？
3. **初始化 `_initSizes()` 未按 `minSize` / `maxSize` 钳制**：
   - **当前实现**：若宿主传入的 `defaultSize` 小于 `minSize` 或大于 `maxSize`（或剩余空间平分结果越界），首次渲染会直接应用该值，直到用户首次拖拽或按键触发 `_resizePair` 时才会跳变回约束区间。
   - **待确认**：初始化时是否需要增加一次约束钳制，还是由宿主自行保证 `defaultSize` 落在 `[minSize, maxSize]` 内？
