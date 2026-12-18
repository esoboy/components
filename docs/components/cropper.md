# Cropper（图片裁剪器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::cropper>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件交互式 Canvas 专业输入组件（命令式导出 API，非 `wire:model` 双向控件） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiCropper`（[cropper.js](../../assets/js/components/cropper.js)），复用 [canvas.js](../../assets/js/core/canvas.js) · [dom.js](../../assets/js/core/dom.js) · [form.js](../../assets/js/core/form.js) |
| 关键源码 | [cropper.blade.php](../../resources/views/components/cropper.blade.php) · [cropper.js](../../assets/js/components/cropper.js) · [canvas.js](../../assets/js/core/canvas.js) · [cropper.css](../../assets/css/components/cropper.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供零第三方依赖的 HTML5 Canvas 图片裁剪器，支持矩形与圆形裁剪框、自由或锁定宽高比（支持小数或 `16/9`、`4:3` 比例字符串）、平移画布、8 向手柄缩放、鼠标滚轮与双指捏合缩放、任意角度/90° 旋转、水平与垂直翻转以及按原图分辨率或指定尺寸导出。
- 通过 `exposeElementApi` 在根 DOM 元素上挂载完整命令式 API（`toFile`、`toBlob`、`toDataURL`、`toCanvas`、`getCropData` 等），供 **Host Application** 在确认提交时按需导出并配合 Livewire `$wire.$upload()` 上传。

### 明确不负责（与宿主应用的边界）
- 不直接通过 `wire:model` 同步大图 Base64 字符串：避免每次拖拽/缩放引发大体积 Livewire 载荷往返，导出时机与上传通道完全由 **Host Application** 控制（遵循 ADR-0001）。
- 不内置滤镜调色、涂鸦标注或服务端图像处理。
- 不绕过浏览器 Canvas CORS 安全策略：跨域图片需源站返回合法 `Access-Control-Allow-Origin` 响应头，否则无法无污染导出。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::cropper>` | 面向单张图片的交互式 Canvas 裁剪与变换导出 |
| `<x-ui::file-upload>` | 通用多文件选择、拖拽与 Livewire 上传队列控件 |
| `<x-ui::signature>` | 面向手写签名的矢量笔画 Canvas 采集控件 |
| `<x-ui::media-preview>` | 只读媒体灯箱浏览（缩放/旋转/切换），不修改或导出图像 |

---

## 2. 组合结构与插槽

### 内部结构与插槽体系
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `cropper` | 挂载 `x-data="uiCropper(...)"`、`data-shape` 及元素命令式 API |
| 裁剪舞台 | `<div>` | `cropper-stage` | 棋盘格透明底舞台，承接指针拖拽、双指捏合与滚轮缩放事件 |
| 渲染画布 | `<canvas wire:ignore>` | `cropper-canvas` | 高 DPI Canvas，绘制变换后的原图与裁剪框外半透明遮罩 |
| 裁剪框 | `<div role="region">` | `cropper-box` / `cropper-grid` / `cropper-handle`（`data-handle="nw\|n\|ne\|e\|se\|s\|sw\|w"`） | 可聚焦、可拖拽移动与 8 向缩放的裁剪选区，可选三分线网格 |
| 空态/加载/错误层 | `<div>`（`x-show="!loaded"`） | `cropper-empty` | 空态显示“暂无图片”（`ui::ui.crop_empty`），加载中或失败时显示对应提示。启用 `allowUpload` 后提供“选择图片”按钮（`ui::ui.upload_image`），只在本地读取图片 |
| 隐藏图片输入 | `<input type="file" accept="image/*" tabindex="-1">` | `sr-only` | 仅 `allowUpload="true"` 时渲染，用于本地选图并调用 `loadImage(file)` |
| 工具栏（可选） | `<div>` | `cropper-toolbar` / `cropper-controls` / `cropper-actions` | 内置选图、缩小、放大、左旋、右旋、水平翻转、垂直翻转、重置按钮；支持 `x-slot:actions` 注入宿主保存/取消动作 |
| 默认插槽 `{{ $slot }}` | 自由内容 | — | 挂载在组件末尾，用于宿主放置附加提示或隐藏元素 |

### 典型组合结构
```blade
<x-ui::cropper
    x-ref="avatarCropper"
    aspect-ratio="1/1"
    shape="circle"
    output-type="image/webp"
    :output-width="512"
    :output-height="512"
>
    <x-slot:actions>
        <x-ui::button
            size="xs"
            x-on:click="async () => {
                const file = await $refs.avatarCropper.toFile('avatar.webp');
                if (file) $wire.$upload('avatar', file);
            }"
        >
            保存头像
        </x-ui::button>
    </x-slot:actions>
</x-ui::cropper>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `src` | `string` | `''` | 强转字符串；空串进入空态 | 初始图片地址（URL / `data:` / `blob:`） |
| `aspectRatio` | `int\|float\|string` | `0` | 支持正数或 `a/b`、`a:b` 字符串；非正数或非法串归一化为 `0`（自由比例） | 裁剪框宽高比；当 `shape="circle"` 且未指定正数时默认锁定 `1` |
| `shape` | `string` | `'rect'` | 仅 `'circle'` 生效，其余一律归一化为 `'rect'` | 裁剪选区与导出遮罩形状 |
| `outputType` | `string` | `'image/png'` | 强转字符串 | 默认导出 MIME 类型（如 `image/png`、`image/jpeg`、`image/webp`） |
| `quality` | `float` | `0.92` | `clampQuality()` 钳制至 `[0, 1]` | 有损导出格式压缩质量 |
| `outputWidth` | `?int` | `null` | 仅正整数生效，否则为 `null` | 强制导出宽度（像素）；仅设其一时按裁剪框比例计算高度 |
| `outputHeight` | `?int` | `null` | 仅正整数生效，否则为 `null` | 强制导出高度（像素）；仅设其一时按裁剪框比例计算宽度 |
| `maxOutputWidth` | `?int` | `null` | 仅正整数生效；仅在未设 `outputWidth`/`outputHeight` 时生效 | 导出最大宽度上限（等比缩小，不放大） |
| `maxOutputHeight` | `?int` | `null` | 仅正整数生效；仅在未设 `outputWidth`/`outputHeight` 时生效 | 导出最大高度上限（等比缩小，不放大） |
| `backgroundColor` | `?string` | `null` | 去首尾空白，空串为 `null`；导出 `image/jpeg` 且未指定时默认填充 `#ffffff` | 导出画布背景填充色 |
| `minCropSize` | `int` | `32` | JS 下限钳制为 `Math.max(16, val)` | 裁剪框最小边长（舞台 CSS 像素） |
| `maxScale` | `float` | `8` | JS 下限钳制为 `Math.max(1, val)` | 最大缩放倍率（相对于自适应底图倍率） |
| `constrain` | `bool` | `true` | 强转 `(bool)` | 是否将裁剪框四角严格约束在（旋转后的）原图边界内；开启时最小缩放倍率为 `1`，关闭时为 `0.25` |
| `showGrid` | `bool` | `true` | 强转 `(bool)` | 是否在裁剪框内显示三分线网格 |
| `allowUpload` | `bool` | `true` | 强转 `(bool)` | 是否内置本地选图输入框及空态/工具栏选图按钮 |
| `showToolbar` | `bool` | `true` | 强转 `(bool)` | 是否渲染内置变换工具栏 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` 驱动）。
- **`size`（尺寸刻度）**：**不支持**（舞台默认高度 `20rem`，宿主可通过 Tailwind 工具类或容器尺寸覆写，内部通过 `ResizeObserver` 自适应重算）。

### 属性拆分与透传规则
- 使用 `UiAttributes::splitControl`（固定 `size: 'md'`，附带 `data-shape`）：
  - 根节点接收常规宿主属性及 `data-slot="cropper"`、`data-shape`、`data-disabled`、`data-invalid`、`data-required`、`data-interacting`、`data-empty`。
  - `cropper-stage` 接收 `aria-labelledby` / `aria-label`。
  - `cropper-box` 接收 `id`、`aria-describedby`、`aria-invalid`。

---

## 4. 数据流、状态机与核心交互

### 图像加载与状态机
- 内部状态包含 `loading`、`loaded`、`error`、`interacting`、`scale`、`rotation`、`flipX`、`flipY`、`offsetX`、`offsetY` 与 `crop { x, y, width, height }`。
- `loadImage(source)` 支持 `Blob`/`File`（自动创建并管理 `ObjectURL`）或字符串 URL（非 `data:`/`blob:` 自动设置 `img.crossOrigin = 'anonymous'`），并通过递增 `_loadToken` 防止并发加载竞态。
- 加载成功后以原图自然尺寸计算舞台自适应底图倍率 `_baseScale`，按 85% 最大可行区域初始化居中裁剪框。
- 舞台尺寸变化时（`observeElementResize`）自动按 `nextBase / prevBase` 等比缩放既有 `offset` 与 `crop`，并按当前 `dpr` 重设 `<canvas>` 物理像素尺寸。

### 指针手势与几何约束
- **画布拖拽（`pan`）**：在裁剪框外拖拽移动图片偏移量。
- **选区拖拽（`move`）**：在裁剪框内部拖拽平移裁剪框。
- **8 向缩放（`resize`）**：拖拽四角（`nw`/`ne`/`sw`/`se`）或四边（`n`/`s`/`e`/`w`）手柄；锁定比例时角手柄锚定对角、边手柄锚定对边并保持中心轴对称。
- **滚轮与双指捏合**：以光标位置或双指中点为焦点执行 `zoomTo(nextScale, focalPoint)`，缩放后自动保持焦点像素静止。
- **旋转边界约束（`constrain="true"`）**：通过将裁剪框中心向量旋转至原图局部坐标系，精确保证裁剪框四个顶点始终位于任意角度旋转后的原图边界内。

### 根元素公开命令式 API（`PUBLIC_API_METHODS`）
宿主可直接通过 DOM 引用（如 `$refs.cropper.toFile(...)`）调用以下 18 个方法：
- **查询与导出**：`isEmpty()`、`getCropData()`、`toCanvas(options)`、`toDataURL(typeOrOptions, quality)`、`toBlob(typeOrOptions, quality)`、`toFile(filenameOrOptions, typeOrOptions, quality)`（`toFile` 默认文件名为 `cropped.<ext>`）
- **图像与重置**：`loadImage(source)`、`clear()`、`reset()`
- **变换控制**：`zoomIn(step)`、`zoomOut(step)`、`zoomTo(scale, focalPoint)`、`rotateLeft(deg)`、`rotateRight(deg)`、`rotateTo(deg)`、`flipHorizontal()`、`flipVertical()`、`setAspectRatio(ratio)`

### Livewire 4 Morph 保护与清理
- `<canvas>` 声明 `wire:ignore`，防止 Livewire Morph 清空绘制缓冲区。
- 组件销毁（`destroy()`）时递增 `_loadToken`、释放 `ResizeObserver`、销毁分步校验器、吊销 `_objectUrl` 并移除挂载在 DOM 元素上的方法引用。

### 对外事件清单
- 组件本身**不派发任何自定义 DOM 事件**（内置 `<input type="file">` 的 `change` 通过 `.stop` 阻止向外冒泡）。

---

## 5. 无障碍与边界条件

### 键盘交互表（焦点位于 `cropper-box` 时）
| 按键 | 行为 |
| --- | --- |
| `ArrowLeft` / `ArrowRight` / `ArrowUp` / `ArrowDown` | 移动裁剪框 1px（按住 `Shift` 步进 10px） |
| `+` / `=` | 放大（`zoomIn()`） |
| `-` / `_` | 缩小（`zoomOut()`） |
| `r` / `R` | 顺时针旋转 90°；`Shift + R` 逆时针旋转 90° |
| `0` | 重置全部变换与裁剪框（`reset()`） |

### ARIA 与焦点契约
- `cropper-stage` 提供 `aria-labelledby` / `aria-label`；`cropper-box` 声明 `role="region"`、`tabindex="0"`（禁用态 `"-1"`）与 `aria-label`。
- 工具栏图标按钮均提供本地化 `aria-label`，空态与禁用态下自动禁用变换按钮。

### 禁用态与关键边界场景
- 禁用态：`cropper-stage` 降低不透明度并 `pointer-events: none`，所有指针/滚轮/键盘与工具栏交互短路。
- **高分辨率与导出尺寸**：未设 `outputWidth`/`outputHeight` 时按原图真实像素（`crop.width / eff`）导出，不会受限舞台显示尺寸；`image/jpeg` 导出且未指定背景色时自动填充 `#ffffff` 避免透明区域变黑。
- **圆形裁剪导出**：`shape="circle"` 导出时使用 `ctx.ellipse(...); ctx.clip()` 裁剪出圆形透明区域（仅 PNG/WebP/AVIF 支持透明，JPEG 会填充背景色）。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Slot**：`cropper`、`cropper-stage`、`cropper-canvas`、`cropper-box`、`cropper-grid`、`cropper-handle`、`cropper-empty`、`cropper-toolbar`、`cropper-controls`、`cropper-actions`。
- 关键 **Theme Token**：
  - 舞台与棋盘格：`--background-color-surface-sunken`、`--text-color-default`、`--ring-color-default`、`--radius-xl`
  - 选区与网格：`--text-color-media`、`--background-color-media`、`9999px (rounded-full)`
  - 手柄与焦点：`--color-primary`、`--background-color-canvas`、`--radius-sm`、`--shadow-control`、`--ring-color-focus`
  - 错误态：`--color-danger`、`--ring-color-invalid`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **零依赖 Canvas 引擎**：纯原生 HTML5 Canvas + Pointer Events，支持鼠标/触摸拖拽、双指捏合、滚轮焦点缩放与任意角度旋转约束。
- [ ] **命令式导出边界**：通过 DOM API 暴露 `toFile`/`toBlob`/`toDataURL`/`getCropData`，不通过 `wire:model` 传输 Base64。
- [ ] **Morph 安全**：`<canvas>` 挂 `wire:ignore`，组件销毁时彻底清理 `ObjectURL`、`ResizeObserver` 与元素 API 绑定。

### 需要重点确认的潜在疑问 / 边界行为
1. **无对外变更/加载事件**：
   - **当前实现**：组件不派发 `load`、`error`、`crop-change` 或 `clear` 等自定义事件；如果宿主需要在图片加载完成或清空后动态启用/禁用外部“保存”按钮，目前无法仅通过事件监听感知 `loaded` 状态变化。
   - **待确认**：是否需要补充轻量生命周期事件（如 `cropper-load`、`cropper-error`、`cropper-clear`），还是推荐宿主将操作按钮放在 `x-slot:actions` 内直接访问 Alpine 上下文中的 `empty`？
2. **`outputWidth` / `outputHeight` 同时指定时的非等比拉伸与 `maxOutput*` 互斥**：
   - **当前实现**：`toCanvas()` 中同时指定 `outputWidth` 和 `outputHeight` 时，会直接以 `ratioX = outW / crop.width`、`ratioY = outH / crop.height` 绘制，若目标宽高比与裁剪框不一致会产生画面拉伸；且只要设置了 `outputWidth` 或 `outputHeight` 之一，`maxOutputWidth`/`maxOutputHeight` 分支即被跳过。
   - **待确认**：是否应在文档中明确两者互斥关系，或对同时指定固定宽高时改为 `cover` 居中裁切而非拉伸？
3. **空态下的无障碍聚焦与分步校验焦点**：
   - **当前实现**：`fieldId` 挂载在 `cropper-box` 上，但无图时 `cropper-box` 处于 `x-show="loaded"` 隐藏态；同时 `bindStepValidation` 的 `focusTarget` 指向 `$refs.stage`，而 `cropper-stage` 没有 `tabindex`，无法接收程序化 `.focus()`。
   - 是否应给 `cropper-stage` 增加 `tabindex="-1"` 或在空态将焦点引导至内部“选择图片”按钮？
4. **Canvas 遮罩颜色硬编码**：
   - **当前实现**：`cropper.js` 绘制裁剪框外暗色遮罩时使用字面量 `ctx.fillStyle = 'rgba(0, 0, 0, 0.52)'`，未从 CSS Token 读取。
   - **待确认**：该 Canvas 遮罩透明度是否保持固定常量即可？
