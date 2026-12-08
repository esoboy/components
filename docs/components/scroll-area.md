# Scroll Area（滚动区域容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::scroll-area>` |
| 分类 | 布局与容器 |
| 组件形态 | 单文件容器组件（非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiScrollArea`（[scroll-area.js](../../assets/js/components/scroll-area.js)），复用 `dom.js`（`observeElementResize`）与 `search.js`（`observeListMutations`） |
| 关键源码 | [scroll-area/index.blade.php](../../resources/views/components/scroll-area/index.blade.php) · [scroll-area.css](../../assets/css/components/scroll-area.css) · [scroll-area.js](../../assets/js/components/scroll-area.js) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供带现代原生细滚动条（`scrollbar-width: thin` + `scrollbar-color`）与动态边缘渐隐提示遮罩（Fade Mask）的受控滚动视口容器。
- 实时监听滚动位置、容器尺寸变化（`ResizeObserver`）与内部节点增删（`MutationObserver`），自动维护四个方向的边缘渐隐 **State Attribute**。

### 明确不负责（与宿主应用的边界）
- 不模拟自定义 JS 拖拽滚动条轨道：严格遵循 **Modern Browser Baseline**（ADR-0003），直接使用标准 CSS `scrollbar-width` 与 `scrollbar-color`。
- 不预设固定宽高：容器尺寸（如 `h-72`、`max-h-96`、`w-full`）由 **Host Application** 通过 `class` 指定。
- 不承担聊天消息自动吸底或反向无限加载：聊天流滚动归属 `<x-ui::message-scroller>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::scroll-area>` | 通用自定义滚动条 + 边缘渐隐提示容器，支持垂直、水平与双向滚动 |
| `<x-ui::message-scroller>` | 面向消息/对话流的自动吸底滚动容器 |
| `<x-ui::resizable.group>` | 可拖拽调整比例的多面板分栏容器 |

---

## 2. 组合结构与插槽

### DOM 结构与 Slot
| 节点 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `scroll-area` | 外层裁剪定位容器，承载 `x-data="uiScrollArea()"`、`data-orientation` 与四向 `data-fade-*` 渐隐伪元素 |
| 内层视口 | `<div x-ref="viewport">` | `scroll-area-viewport` | 实际滚动容器（`width: 100%; height: 100%; overflow: auto`），监听 `scroll.passive` |

### 典型组合结构
```blade
<x-ui::scroll-area orientation="vertical" class="h-64 rounded-md border">
    <div class="p-4 space-y-2">
        {{-- 超出高度的内容 --}}
    </div>
</x-ui::scroll-area>
```

---

## 3. Props 与正交契约

### `<x-ui::scroll-area>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `orientation` | `string` | `'vertical'` | 白名单 `['vertical', 'horizontal', 'both']`；非法值静默回退 `'vertical'` | 控制允许滚动的轴向（`vertical` 隐藏水平溢出，`horizontal` 隐藏垂直溢出，`both` 双向 `overflow: auto`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 宿主传入的全部属性与 `class`（如高度限制 `h-72`、边框圆角 `rounded-lg`、自定义 `--scroll-area-fade-bg` 内联变量）均合并至外层 `data-slot="scroll-area"` 节点；内层 `scroll-area-viewport` 通过 `border-radius: inherit` 自动继承圆角。

---

## 4. 数据流、状态机与核心交互

### 生命周期与观察器管理（遵循 ADR-0005）
1. **初始化（`init()`）**：
   - 在 `$nextTick` 后执行首次 `update()` 计算溢出状态。
   - 在 `$refs.viewport` 上同时挂载 `observeElementResize`（响应容器或内容宽高变化）与 `observeListMutations`（响应 Livewire 动态增删列表项）。
2. **状态计算（`update()`）**：
   - 使用 `1px` 容差避免亚像素抖动：
     - `fadeTop = el.scrollTop > 1`
     - `fadeBottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1`
     - `fadeLeft = Math.abs(el.scrollLeft) > 1`
     - `fadeRight = Math.abs(el.scrollLeft) < Math.max(0, el.scrollWidth - el.clientWidth) - 1`
   - 实时映射为根节点上的 `data-fade-top`、`data-fade-bottom`、`data-fade-left`、`data-fade-right` **State Attribute**。
3. **清理（`destroy()`）**：
   - 置位 `destroyed = true` 并调用 `cleanupResize()` 与 `cleanupMutation()`，在 Livewire Morph 或页面切换时零残留监听器。

### 对外事件清单
- 无自定义对外事件（原生 `scroll` 事件在内层视口以 `.passive` 修饰符监听）。

---

## 5. 无障碍与边界条件

### 键盘与焦点
- 内层视口在 CSS 中定义了 `:focus-visible` 内嵌聚焦环样式（`inset 0 0 0 2px`）。
- 边缘渐隐伪元素均设置 `pointer-events: none; z-index: 1;`，不会阻挡用户点击边缘附近内容或滚动条。

### RTL 方向支持
- 水平滚动渐隐遮罩使用逻辑属性 `inset-inline-start` / `inset-inline-end`，并通过 `:dir(rtl)` 自动反转线性渐变方向；JS 使用 `Math.abs(el.scrollLeft)` 兼容 RTL 下负值 `scrollLeft`。

### 关键边界场景
- **非页面底色容器内的渐隐色适配**：渐隐遮罩默认消费 `var(--scroll-area-fade-bg, var(--background-color-canvas))`。若组件位于 `<x-ui::card>`（`--background-color-surface`）或次级背景容器中，宿主可通过内联样式或工具类覆写 `--scroll-area-fade-bg` 使渐隐边缘无缝融合。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，基于 `[data-slot='scroll-area*']`、`[data-orientation]`、`[data-fade-{top,bottom,left,right}]`。
- 关键 **Theme Token**：
  - 滚动条与焦点：`--background-color-muted-strong`（滑块色）、`--color-focus`（视口内嵌焦点环）
  - 渐隐遮罩：`--background-color-canvas`（可通过局部自定义属性 `--scroll-area-fade-bg` 覆写）
  - 动效：`--transition-duration-fast`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **现代原生滚动条**：不引入 JS 模拟滚动条，直接使用 `scrollbar-width: thin` 与 `scrollbar-color`。
- [ ] **动态四向溢传感知**：基于 `scroll.passive` + `ResizeObserver` + `MutationObserver` 自动维护 `data-fade-*`，且销毁时彻底清理。
- [ ] **RTL 与渐隐背景覆写**：支持 `:dir(rtl)` 渐变方向反转与 `--scroll-area-fade-bg` 局部覆写。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`orientation="both"` 模式下左右渐隐遮罩不生效**：
   - **当前实现**：`scroll-area.css` 中 `[data-fade-left]::before` 与 `[data-fade-right]::after` 限定了 `[data-orientation='horizontal']`，且单个外层元素仅有 `::before` / `::after` 两个伪元素；因此 `orientation="both"` 时尽管 JS 会更新 `data-fade-left`/`data-fade-right`，视觉上仅显示上下渐隐遮罩，不显示左右渐隐遮罩。
   - **待确认**：`both` 模式仅展示上下渐隐是否可接受，还是需要文档明确说明或改用 CSS `mask-image` 同时支持四向渐隐？
2. **内层视口缺少 `tabindex="0"` 导致 Chromium/WebKit 下无法键盘 Tab 聚焦滚动**：
   - **当前实现**：`scroll-area.css` 为 `[data-slot='scroll-area-viewport']:focus-visible` 编写了内嵌聚焦环样式，但 `scroll-area/index.blade.php` 中的 viewport `<div>` 未设置 `tabindex="0"`，在非 Firefox 浏览器中键盘用户无法直接 Tab 进入该纯文本滚动区。
   - **待确认**：是否应在视口无交互子元素或溢出时自动/默认提供 `tabindex="0"`，还是由宿主按需自行传入？
3. **默认渐隐背景色与 `<x-ui::card>` / 浮层表面色差异**：
   - **当前实现**：默认回退色为 `--background-color-canvas`，当放置在 `--background-color-surface`（卡片）或 `--background-color-floating`（弹层）中时，用户需手动指定 `style="--scroll-area-fade-bg: var(--background-color-surface)"`。
   - **待确认**：是否需要维持现状（通过文档说明 `--scroll-area-fade-bg`），还是考虑在现代浏览器基线下改用 `mask-image: linear-gradient(...)` 实现与任意背景色透明融合？
