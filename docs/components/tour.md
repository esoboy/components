# Tour（分步功能引导）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::tour>`（子组件：`.step`） |
| 分类 | 反馈与状态指示 |
| 组件形态 | **Composable Component**（交互式页面引导容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件：`@blaze`（依赖运行期本地化按钮文案）；`.step`：`@blaze(fold: true)` |
| Alpine 模块 | `uiTour`（[tour.js](../../assets/js/components/tour.js)），复用 `computeTopLayerPosition`（[anchor.js](../../assets/js/core/anchor.js)）、`focusElement` / `isRtl`（[dom.js](../../assets/js/core/dom.js)）、`isComposingEvent`（[search.js](../../assets/js/core/search.js)） |
| 关键源码 | [tour/index.blade.php](../../resources/views/components/tour/index.blade.php) · [tour/step.blade.php](../../resources/views/components/tour/step.blade.php) · [tour.js](../../assets/js/components/tour.js) · [tour.css](../../assets/css/components/tour.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 为新手引导或新功能上线提供多步骤的页面高亮聚光灯（Spotlight）与说明浮卡（Tour Card），支持按 CSS 选择器定位目标元素、自动滚动入视口、智能翻转定位（防视口溢出），以及无目标时的居中模态说明卡片降级。
- 通过 `x-modelable="open"` 支持与 Livewire 4 `wire:model` 双向同步开关态，并在跳过或完成时向宿主派发明确事件。

### 明确不负责（与宿主应用的边界）
- 不负责持久化用户的“已完成/已跳过”引导记录：状态持久化由 **Host Application** 监听 `tour-finish` / `tour-skip` 事件或绑定 `wire:model` 写入数据库/本地存储。
- 不支持在步骤描述中渲染富文本 HTML：步骤标题与描述统一通过 Alpine `x-text` 纯文本渲染。
- 不支持与被高亮的目标元素直接交互：遮罩层覆盖全屏且点击遮罩默认触发 `skip()`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::tour>` | 多步骤页面元素高亮聚光灯引导，带步骤进度与上/下一步导航 |
| `<x-ui::popover>` / `<x-ui::tooltip>` | 单个触发器关联的轻量浮层或悬停提示，无全局遮罩与步骤流 |
| `<x-ui::dialog>` | 居中模态对话框，不锚定页面目标元素 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::tour>` | `<div>` | `tour` | 根节点，挂载 `x-data="uiTour(...)"` 与 `x-modelable="open"` |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `tour-trigger` | 启动引导的触发器容器，点击自动调用 `start(0)` |
| 步骤容器（内部） | `<div>`（`display: none`） | `tour-steps` | 承载宿主声明的 `<x-ui::tour.step>` 元数据节点 |
| `<x-ui::tour.step>` | `<div>` | `tour-step` | 声明单步配置（`data-target`、`data-title`、`data-description`、`data-placement`）；未传 `description` Prop 时回退读取默认插槽纯文本 |
| 遮罩 / 聚光灯 / 引导卡片（内部） | `<div>` × 3 | `tour-backdrop` · `tour-spotlight` · `tour-card` | 固定定位遮罩、目标高亮框与带 `role="dialog"` + `x-trap="open"` 的说明浮卡 |
| 卡片内部结构 | `<div>` / `<span>` | `tour-title` · `tour-description` · `tour-footer` · `tour-progress` · `tour-actions` | 标题、描述、进度（`1 / N`）与本地化按钮（跳过 / 上一步 / 下一步 / 完成） |

### 典型组合结构
```blade
<x-ui::tour wire:model="showTour" x-on:tour-finish="$wire.markTourSeen()">
    <x-slot:trigger>
        <x-ui::button variant="outline" size="sm">开始引导</x-ui::button>
    </x-slot:trigger>

    <x-ui::tour.step target="#nav-dashboard" title="概览面板" placement="right">
        在这里快速查看核心业务指标与待办任务。
    </x-ui::tour.step>
    <x-ui::tour.step target="#btn-create" title="创建资源" description="点击此处发起新流程。" placement="bottom" />
    <x-ui::tour.step title="准备就绪">
        无 target 时自动居中展示说明卡片。
    </x-ui::tour.step>
</x-ui::tour>
```

---

## 3. Props 与正交契约

### `<x-ui::tour>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `open` | `bool` | `false` | `(bool) $open`（见 §7 待确认点） | 初始是否自动开启引导（也可通过 `wire:model` 受控） |

### `<x-ui::tour.step>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `target` | `string` | `''` | 运行期经 `safeQueryTarget()` 捕获非法选择器异常，找不到目标时降级为无目标居中模式 | CSS 选择器（如 `#sidebar`、`[data-tour="export"]`） |
| `title` | `string` | `''` | 原样输出至 `data-title` | 步骤标题 |
| `description` | `string` | `''` | 为空时在 JS 收集阶段回退读取 `<x-ui::tour.step>` 默认插槽的 `textContent.trim()` | 步骤说明文本 |
| `placement` | `string` | `'bottom'` | 透传给 `computeTopLayerPosition`（`top` \| `right` \| `bottom` \| `left`） | 浮卡相对于目标的首选方位（空间不足时自动翻转） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- `<x-ui::tour>` 根节点合并 `data-slot="tour"`，透传全部宿主属性（`wire:model*`、`x-on:tour-finish`、`x-on:tour-skip`、`class` 等）。
- `<x-ui::tour.step>` 不透传 `$attributes`（仅输出内部 5 个 `data-*` 属性作为元数据承载节点）。

---

## 4. 数据流、状态机与核心交互

### 生命周期与定位流程
1. **步骤收集（`_collectSteps`）**：在 `init()` 与每次 `start()` 时扫描根内 `[data-slot="tour-step"]` 节点构建 `steps` 数组；若 `steps` 为空则拒绝开启并将 `open` 置为 `false`。
2. **开启（`start(idx = 0)` 或 `open` 变为 `true`）**：
   - 记录当前 `document.activeElement` 作为关闭后的焦点归还目标（`returnFocusEl`）。
   - 钳制 `index` 至 `[0, steps.length - 1]`，按需挂载 `window` 级 `resize`、`scroll`（捕获阶段）与 `keydown` 监听。
   - 在 `$nextTick` 执行 `_position({ scroll: true })`。
3. **目标定位与无目标降级（`_position`）**：
   - **存在目标元素**：`hasTarget = true`；首次切步时调用 `targetEl.scrollIntoView({ block: 'nearest', inline: 'nearest' })`；围绕目标外扩 `6px` 计算聚光灯矩形（`spotlightStyle`）；通过 `computeTopLayerPosition(..., { side: placement, align: 'start', offset: 12, padding: 16, allowFlip: true, rtl })` 计算浮卡坐标（`cardStyle`）。
   - **目标为空或未命中 DOM**：`hasTarget = false`，清空内联坐标；`tour-backdrop` 与 `tour-card` 挂上 `data-no-target`，遮罩显示 `--background-color-overlay` 全屏背景，浮卡自动视口居中（`inset: 0; margin: auto; height: fit-content`）。
4. **滚动与缩放跟随**：开启期间 `resize` / 捕获阶段 `scroll` 经单帧 `requestAnimationFrame` 节流重算 `_position({ scroll: false })`。
5. **切换与结束**：
   - `next()` 在末步时自动调用 `finish()`；`prev()` 在首步时无操作。
   - `skip()` / `finish()`：解绑全部全局监听、取消待执行 rAF、清空样式、置 `open = false`、将焦点归还 `returnFocusEl`，并派发对应事件。
   - 外部通过 `wire:model` 将 `open` 置 `false` 时，`$watch('open')` 同样执行监听解绑与焦点归还（但不派发 `tour-skip` / `tour-finish`）。
   - `destroy()` 清理全部监听与引用，符合 ADR-0005。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `tour-skip` | `{ index }` | 点击“跳过”、点击遮罩背景或按 `Escape` 退出时 |
| `tour-finish` | `{ index }` | 在最后一步点击“完成”或按 `ArrowRight` 完成引导时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 引导开启时全局 | `Escape` | 若页面当前无打开的 `dialog[open]` 或 `[popover]:popover-open`，阻止默认行为并触发 `skip()` |
| 引导开启时（非输入控件、无修饰键） | `ArrowRight` | 前往下一步（末步时触发 `finish()`） |
| 引导开启时（非输入控件、无修饰键） | `ArrowLeft` | 返回上一步（首步时无操作） |
| `tour-card` 内 | `Tab` / `Shift+Tab` | 由 Alpine `x-trap="open"` 锁定焦点在引导浮卡内部循环 |
| IME 组合输入态 | 任意键 | `isComposingEvent(event)` 为真时直接放行 |

### ARIA 与焦点管理
- 引导浮卡声明 `role="dialog"`、`aria-modal="true"`，并通过 `x-id` 自动关联 `aria-labelledby`（`tour-title`）与 `aria-describedby`（`tour-description`）。
- 开启前记录 `returnFocusEl`，关闭时若原触发元素仍在文档中（`isConnected`），通过 `focusElement()` 恢复焦点。

### 关键边界场景
- **非法 CSS 选择器**：`safeQueryTarget()` 使用 `try/catch` 兜底，不会因宿主传入非法选择器抛错中断交互，自动降级为居中无目标模式。
- **与模态框/弹出层冲突规避**：按 `Escape` 时主动检测是否存在原生 `dialog[open]` 或 `[popover]:popover-open`，若有则让位不误关闭引导。
- **RTL 布局**：浮卡定位计算传入 `isRtl(this._root ?? document.documentElement)` 自动适配 RTL 方向。

---

## 6. 样式与主题契约

- **公开 Slot**：`tour`、`tour-trigger`、`tour-steps`、`tour-step`、`tour-backdrop`、`tour-spotlight`、`tour-card`、`tour-title`、`tour-description`、`tour-footer`、`tour-progress`、`tour-actions`。
- **State Attribute**：`data-open`（`tour-card`）、`data-no-target`（`tour-backdrop` 与 `tour-card`）。
- **关键 Theme Token**：
  - 层级：`z-50`（遮罩为 `var(z-50)`，聚光灯 `+1`，浮卡 `+2`）
  - 颜色与阴影：`--background-color-overlay`、`--color-primary`（聚光灯 2px 高亮环）、`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--ring-color-default`、`--shadow-dialog`
  - 圆角、字体与动效：`--radius-lg`、`--radius-xl`、`--text-sm`、`--text-xs`、`--transition-duration-normal`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明**：步骤通过 `<x-ui::tour.step>` 子组件声明，支持 `description` Prop 或默认插槽纯文本回退。
- [ ] **智能定位与无目标降级**：复用 `computeTopLayerPosition` 自动翻转防溢出；未传 `target` 或目标不存在时自动居中展示。
- [ ] **无障碍与键盘支持**：`role="dialog"` + `aria-modal="true"` + `x-trap` 焦点锁定 + 焦点归还 + `ArrowLeft`/`ArrowRight`/`Escape` 快捷键。
- [ ] **Livewire 双向同步**：支持 `wire:model` 控制 `open`，提供 `tour-skip` / `tour-finish` 事件。

### 需要您重点确认的潜在疑问 / 边界行为
1. **点击高亮目标区域会触发 `skip()`（不支持目标元素交互）**：
   - **当前实现**：`tour-backdrop` 覆盖整个视口（`inset: 0; pointer-events: auto`）且绑定 `x-on:click="skip()"`，`tour-spotlight` 为 `pointer-events: none`。用户在聚光灯框内点击目标按钮时，事件会落在 `tour-backdrop` 上直接跳过引导。
   - **待确认**：是否需要新增如 `mask-closable` 或 `allow-target-interaction` 选项，还是当前“纯展示型引导 + 点击外部跳过”已符合需求？
2. **步骤变更时未派发事件，且 `tour.step` 不支持富文本插槽**：
   - **当前实现**：仅派发 `tour-skip` 与 `tour-finish`，切换步骤（`next()`/`prev()`）无 `tour-change` 事件；同时 `tour-description` 通过 `x-text` 渲染，`<x-ui::tour.step>` 插槽内的 HTML 标签会被 `textContent.trim()` 剥离。
   - **待确认**：是否需要补充 `tour-change` 事件（便于宿主在切步前动态展开折叠菜单/切换 Tab）？步骤正文保持纯文本是否符合安全与设计预期？
3. **`prefers-reduced-motion: reduce` 未覆盖 `tour-spotlight` 过渡，且 `open` Prop 未用 `resolveBool()`**：
   - **当前实现**：`tour.css` 为 `tour-spotlight` 的 `top/left/width/height` 声明了过渡动画，但 `base.css` 与 `tour.css` 均未在 `prefers-reduced-motion: reduce` 下禁用；另外 `tour/index.blade.php` 使用 `(bool) $open` 而非 `UiAttributes::resolveBool($open)`。
   - **待确认**：是否需要补充 `prefers-reduced-motion` 适配并统一 `UiAttributes::resolveBool($open)`？
4. **Livewire Morph 期间缺少 `wire:ignore` 保护**：
   - **当前实现**：`tour-backdrop`、`tour-spotlight`、`tour-card` 未声明 `wire:ignore`，若引导开启期间宿主 Livewire 组件发生局部重渲染，客户端定位样式可能产生瞬时抖动。
   - **待确认**：是否需要在引导浮层区域补充 `wire:ignore` 或确认无同频 Livewire 刷新场景？
