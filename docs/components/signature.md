# Signature（手写签名板）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::signature>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件交互式 Canvas 专业输入组件（命令式导出 API，非 `wire:model` 双向控件） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiSignature`（[signature.js](../../assets/js/components/signature.js)），复用 [canvas.js](../../assets/js/core/canvas.js) · [dom.js](../../assets/js/core/dom.js) · [form.js](../../assets/js/core/form.js) |
| 关键源码 | [signature.blade.php](../../resources/views/components/signature.blade.php) · [signature.js](../../assets/js/components/signature.js) · [canvas.js](../../assets/js/core/canvas.js) · [signature.css](../../assets/css/components/signature.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供零第三方依赖的 HTML5 Canvas 手写签名采集组件，支持鼠标、触控与压感手写笔（`pointerType === 'pen'`），具备速度/压感动态笔锋（二次贝塞尔插值）、均匀线宽模式、撤销/重做栈、自适应缩放重绘与按笔迹包围盒自动裁边（`trim`）导出。
- 通过 `exposeElementApi` 在根 DOM 元素上挂载命令式导出与控制 API（`toFile`、`toBlob`、`toDataURL`、`toCanvas`、`undo`、`redo`、`clear` 等），供 **Host Application** 在提交时导出并上传或存储。

### 明确不负责（与宿主应用的边界）
- 不直接通过 `wire:model` 同步每次落笔的 Base64 图片数据：避免高频绘制触发冗余 Livewire 请求，导出与持久化由 **Host Application** 显式控制。
- 不提供电子签章法律存证、时间戳或数字证书签名能力。
- 不提供画笔颜色选择器 UI 或粗细滑块 UI：组件仅暴露 `setStrokeColor()` / `setLineWidth()` API 及 `x-slot:actions`，交互扩展由宿主组合。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::signature>` | 基于矢量笔画采集的手写签名 Canvas 控件 |
| `<x-ui::cropper>` | 面向位图图片的裁剪、旋转、缩放 Canvas 控件 |
| `<x-ui::file-upload>` | 本地文件选择与 Livewire 上传队列控件 |

---

## 2. 组合结构与插槽

### 内部结构与插槽体系
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `signature` | 挂载 `x-data="uiSignature(...)"` 与元素命令式 API |
| 签名面板 | `<div role="group">` | `signature-pad` | 承载边框、焦点环、键盘撤销/重做快捷键与占位层 |
| 绘制画布 | `<canvas wire:ignore role="img">` | `signature-canvas` | 高 DPI 绘图画布，承接 Pointer Events 采样与增量绘制 |
| 空态占位 | `<div>`（`x-show="empty"`） | `signature-placeholder` | 无笔画时居中显示提示文案（`pointer-events: none`） |
| 工具栏（可选） | `<div>` | `signature-toolbar` / `signature-controls` / `signature-actions` | 内置撤销、重做、清空按钮；支持 `x-slot:actions` 注入宿主提交/切换画笔动作 |
| 默认插槽 `{{ $slot }}` | 自由内容 | — | 挂载在组件末尾，用于宿主放置辅助说明或自定义内容 |

### 典型组合结构
```blade
<x-ui::field name="signature" required>
    <x-ui::field.label>申请人签名</x-ui::field.label>
    <x-ui::signature x-ref="sig" trim :trim-padding="20" placeholder="请在此处手写签名">
        <x-slot:actions>
            <x-ui::button
                size="xs"
                x-on:click="async () => {
                    if ($refs.sig.isEmpty()) return;
                    const file = await $refs.sig.toFile('signature.png');
                    if (file) $wire.$upload('signatureFile', file);
                }"
            >
                确认签名
            </x-ui::button>
        </x-slot:actions>
    </x-ui::signature>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `strokeColor` | `?string` | `null` | 去首尾空白，空串为 `null`；缺省时读取 `<canvas>` 计算后的 `color`（回退 `#0f172a`） | 笔迹颜色 |
| `backgroundColor` | `?string` | `null` | 去首尾空白，空串为 `null`（透明）；导出 `image/jpeg` 且未设时自动填 `#ffffff` | 画布及导出背景色 |
| `lineWidth` | `float` | `2.5` | 下限钳制为 `0.5` | 基准笔触宽度（CSS 像素） |
| `minWidth` | `?float` | `null` | 传入时下限 `0.25`；未传时默认 `max(0.5, round(lineWidth * 0.45, 2))` | 动态笔锋最小线宽 |
| `maxWidth` | `?float` | `null` | 传入时下限 `minWidth`；未传时默认 `max(minWidth, round(lineWidth * 1.35, 2))` | 动态笔锋最大线宽（当 `maxWidth - minWidth < 0.01` 时进入等宽模式） |
| `velocityFilterWeight` | `float` | `0.7` | 钳制至 `[0, 1]` | 速度低通滤波权重（越大越贴近瞬时速度） |
| `minDistance` | `float` | `2` | 下限钳制为 `0.5` | 相邻采样点最小欧氏距离（过滤抖动冗余点） |
| `outputType` | `string` | `'image/png'` | 强转字符串 | 默认导出 MIME 类型 |
| `quality` | `float` | `0.92` | `clampQuality()` 钳制至 `[0, 1]` | 有损导出压缩质量 |
| `trim` | `bool` | `false` | 强转 `(bool)` | 导出时是否按实际笔迹包围盒自动裁去空白边距 |
| `trimPadding` | `float` | `16` | 下限钳制为 `0` | `trim="true"` 时四周保留的留白内边距（CSS 像素） |
| `placeholder` | `?string` | `null` | 未传时回退翻译 `__('ui::ui.signature')` | 空画布居中占位文案 |
| `showToolbar` | `bool` | `true` | 强转 `(bool)` | 是否显示内置撤销/重做/清空工具栏 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid` 驱动）。
- **`size`（尺寸刻度）**：**不支持**（画布默认高度 `11rem`，宿主可通过 CSS 覆写，内部经 `ResizeObserver` 自动等比缩放并居中重绘已有笔画）。

### 属性拆分与透传规则
- 使用 `UiAttributes::splitControl`（固定 `size: 'md'`）：
  - 根节点接收常规宿主属性及 `data-slot="signature"`、`data-disabled`、`data-invalid`、`data-required`。
  - `signature-pad` 接收 `id`、`aria-labelledby` / `aria-label`、`aria-describedby`、`aria-invalid`。

---

## 4. 数据流、状态机与核心交互

### 笔迹采集与渲染管线
1. **高精采样**：`startDraw` 仅响应主指针（`isPrimary !== false`）与鼠标左键，调用 `setPointerCapture` 防止移出画布断笔；`onDraw` 优先消费现代浏览器的 `event.getCoalescedEvents()` 高频合并采样点，并按 `minDistance` 过滤微小抖动。
2. **动态笔锋计算**：
   - 手写笔（`pointerType === 'pen'` 且带真实压感 `pressure > 0 && pressure !== 0.5`）：按压感曲线 `pressure^0.85` 映射到 `[minWidth, maxWidth]` 并做 35%/65% 平滑混合。
   - 鼠标与触控：按采样点速度计算（越快越细、越慢越粗），并通过 `velocityFilterWeight` 与 `maxStep` 限制相邻点粗细突变。
3. **平滑绘制与撤销栈**：
   - 笔画以矢量点集存储在闭包数组 `strokes` 与 `redoStack`（避免 Alpine Proxy 追踪海量坐标点导致性能下降），仅将 `strokeCount` / `redoCount` 暴露为响应式状态。
   - 落笔过程增量绘制最新二次贝塞尔线段，撤销/重做/窗口缩放时从矢量点集全量高清重绘。

### 导出与暗黑模式对比度保护（`toCanvas(options)`）
- 支持通过 `options` 动态覆写：`type`、`quality`、`backgroundColor`、`strokeColor`、`trim`、`padding`、`pixelRatio`、`width`、`height`。
- **自动暗黑模式反色兜底**：当未显式指定 `strokeColor`（默认继承主题 `--text-color-default`，暗黑模式下为浅色）且导出目标带有浅色 `bgColor`（例如导出 `image/jpeg` 自动填充 `#ffffff`）时，通过 `isLightColor()` 检测亮度 `> 0.72`，自动将导出的墨水颜色回退为 `#0f172a`，避免导出“白底白字”。

### 根元素公开命令式 API（`PUBLIC_API_METHODS`）
宿主可通过 DOM 引用调用以下 10 个方法：
- `isEmpty()`、`toCanvas(options)`、`toDataURL(typeOrOptions, quality)`、`toBlob(typeOrOptions, quality)`、`toFile(filenameOrOptions, typeOrOptions, quality)`（`toFile` 默认文件名为 `signature.<ext>`）
- `undo()`、`redo()`、`clear()`、`setStrokeColor(color)`、`setLineWidth(width, minWidth, maxWidth)`

### Livewire 4 Morph 保护与生命周期
- `<canvas>` 声明 `wire:ignore`，防止 Livewire Morph 重置画布像素。
- 通过 `bindStepValidation` 接入 `<x-ui::questionnaire>` 必填校验；`destroy()` 时释放 `ResizeObserver`、校验器及 DOM 元素上的 API 挂载。

### 对外事件清单
- 组件本身**不派发自定义 DOM 事件**。

---

## 5. 无障碍与边界条件

### 键盘交互表（焦点位于 `signature-pad` 时）
| 按键 | 行为 |
| --- | --- |
| `Ctrl+Z` / `Cmd+Z` | 撤销上一笔（`undo()`） |
| `Ctrl+Shift+Z` / `Cmd+Shift+Z` / `Ctrl+Y` / `Cmd+Y` | 重做（`redo()`） |

### ARIA 与焦点契约
- `signature-pad` 声明 `role="group"`、`tabindex="0"`（禁用态 `"-1"`），关联 `id`、`aria-labelledby`/`aria-label`、`aria-describedby` 与 `aria-invalid`。
- 内部 `<canvas>` 声明 `role="img"` 与本地化 `aria-label`。
- 工具栏按钮根据 `canUndo` / `canRedo` / `empty` 与 `_isDisabled()` 动态同步 `disabled` 状态。

### 禁用态与关键边界场景
- 禁用态：`signature-pad` 降不透明度并 `pointer-events: none`，`startDraw` 与 `onKeydown` 短路返回，工具栏按钮置灰。
- 容器尺寸变化时，所有已存 `strokes` 与 `redoStack` 坐标自动按新旧画布最小比例等比缩放并居中对齐，防止签名截断或偏移。
- `canvas` 声明 `touch-action: none`，防止移动端手写时触发页面滚动。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Slot**：`signature`、`signature-pad`、`signature-canvas`、`signature-placeholder`、`signature-toolbar`、`signature-controls`、`signature-actions`。
- 关键 **Theme Token**：
  - 面板与画布：`--radius-xl`、`--border-color-strong`、`--background-color-field`、`--text-color-default`、`--text-color-muted`、`--text-sm`
  - 焦点与错误态：`--color-focus`、`--ring-color-focus`、`--color-danger`、`--ring-color-invalid`
  - 动效：`--transition-duration-fast`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **矢量笔画存储与高性能绘制**：点集存放于非响应式闭包，支持压感笔与速度动态笔锋、高频 `getCoalescedEvents()` 采样与无限步撤销/重做。
- [ ] **暗黑模式导出兜底**：未显式指定 `strokeColor` 时自动避免在浅色背景（如 JPEG 白底）上导出浅色笔迹。
- [ ] **自动裁边与 DPR 导出**：支持 `trim` + `trimPadding` 按笔迹包围盒精准导出，默认按设备 `dpr` 输出高清图。

### 需要重点确认的潜在疑问 / 边界行为
1. **分步校验（`bindStepValidation`）的聚焦目标不可聚焦**：
   - **当前实现**：`signature.js` 初始化 `bindStepValidation` 时将 `focusTarget` 指向 `this.$refs.canvas`，但 `tabindex="0"` 声明在外层 `data-slot="signature-pad"` 上，`<canvas>` 本身没有 `tabindex`，导致校验失败时 `.focus()` 无法产生可见焦点。
   - **待确认**：是否应将 `focusTarget` 改为 `signature-pad`（为其添加 `x-ref="pad"`）？
2. **缺少签名变更生命周期事件**：
   - **当前实现**：落笔结束（`endDraw`）、撤销、重做与清空均未派发自定义事件（如 `signature-change`）。
   - **待确认**：是否需要补充轻量状态变化事件（如 `{ empty, strokeCount }`），方便外部组件联动表单提交按钮可用状态？
3. **画布缩放时笔迹线宽未同步缩放**：
   - **当前实现**：`_syncCanvasSize()` 对已有 `strokes` 和 `redoStack` 的 `pt.x`/`pt.y` 执行了等比缩放，但保留了 `pt.width` 原值，若容器宽度大幅变化（如旋转屏幕或抽屉展开），线条相对粗细会略有变化。
   - **待确认**：是否需要同步按 `scale` 缩放 `pt.width`，还是保持固定物理粗细？
4. **禁用态下命令式调用 `undo()` / `redo()` / `clear()` 未拦截**：
   - **当前实现**：UI 按钮与键盘事件已拦截禁用态，但通过 DOM API 直接调用 `el.undo()` / `el.clear()` 仍会生效。
   - **待确认**：命令式 API 在禁用态下允许宿主程序化清空/重置是否符合预期？
