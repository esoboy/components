# MediaPreview（媒体灯箱预览）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::media-preview>`（子组件：`.trigger` · `.content` · `.item`） |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | **Composable Component**（原生 `<dialog>` Top Layer 灯箱，同时支持单媒体 `src` 快捷模式） |
| `@blaze` 策略 | 根组件与 `.content`：`@blaze`；`.trigger` 与 `.item`：`@blaze(fold: true)` |
| Alpine 模块 | `uiMediaPreview`（[media-preview.js](../../assets/js/components/media-preview.js)），复用 `uiDialog`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [media-preview/index.blade.php](../../resources/views/components/media-preview/index.blade.php) · [media-preview/trigger.blade.php](../../resources/views/components/media-preview/trigger.blade.php) · [media-preview/content.blade.php](../../resources/views/components/media-preview/content.blade.php) · [media-preview/item.blade.php](../../resources/views/components/media-preview/item.blade.php) · [media-preview.js](../../assets/js/components/media-preview.js) · [media-preview.css](../../assets/css/components/media-preview.css) |
| 相关规范 | [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供基于原生 `<dialog>` Top Layer 的全屏媒体灯箱预览，统一支持图片、视频与音频三种媒体类型，具备多图画廊循环切换、页码计数、图片缩放（`0.5x`–`4x`）、90° 顺时针旋转、快捷键导航，以及切换/关闭时自动暂停音视频播放。
- 支持完整的组合式画廊声明（多个 `.trigger` + `.content` + 多个 `.item`），也支持单媒体快捷模式（直接在根节点传 `src`）。

### 明确不负责（与宿主应用的边界）
- 不接受 `:items` / `:gallery` 配置数组：多图画廊始终通过 `<x-ui::media-preview.item>` 子组件在模板中组合声明（遵循 ADR-0006）。
- 不提供图片编辑、裁剪、标注或服务端转码能力。
- 不内置缩略图网格排版布局：触发缩略图的排布完全由 **Host Application** 控制。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::media-preview>` | 全屏模态灯箱预览（图片缩放/旋转 + 音视频播放 + 切换） |
| `<x-ui::image>` | 常规页面内嵌图片展示原子组件 |
| `<x-ui::carousel>` | 页面内嵌轮播展示容器，非全屏模态灯箱 |
| `<x-ui::cropper>` | 交互式图片裁剪与导出工具 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::media-preview>` | `<div>` | `media-preview` | 根节点，挂载 `x-data="uiMediaPreview()"`；若传入非空 `src` 则自动在末尾追加单条目 `.content` + `.item` |
| `<x-ui::media-preview.trigger>` | `<div>`（**Trigger Container**） | `media-preview-trigger` | 点击时调用 `openAt(index)` 打开对应索引的媒体项 |
| `<x-ui::media-preview.content>` | `<dialog wire:ignore.self x-trap="open" aria-modal="true">` | `media-preview-dialog` / `media-preview-toolbar` / `media-preview-counter` / `media-preview-controls` / `media-preview-btn` / `media-preview-stage` | 原生全屏模态灯箱、顶部操作栏与居中舞台 |
| `<x-ui::media-preview.item>` | `<img>` \| `<video controls preload="none">` \| `<audio controls preload="none">` | `media-preview-media`（附 `data-media-type="image\|video\|audio"`） | 按 `type` / `data:` URI / 扩展名服务端决策具体媒体标签 |

### 典型组合结构
```blade
{{-- 多媒体画廊模式 --}}
<x-ui::media-preview>
    <div class="grid grid-cols-3 gap-2">
        @foreach ($gallery as $idx => $media)
            <x-ui::media-preview.trigger :index="$idx">
                <button type="button" class="block w-full">
                    <x-ui::image :src="$media->thumb" :alt="$media->alt" ratio="1" />
                </button>
            </x-ui::media-preview.trigger>
        @endforeach
    </div>

    <x-ui::media-preview.content>
        @foreach ($gallery as $media)
            <x-ui::media-preview.item :src="$media->url" :alt="$media->alt" :type="$media->mime" />
        @endforeach
    </x-ui::media-preview.content>
</x-ui::media-preview>
```

---

## 3. Props 与正交契约

### `<x-ui::media-preview>` Props 清单

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `src` | `?string` | `null` | 快捷单媒体预览地址；非空时自动生成内置 `.content` 与单条 `.item` |
| `alt` | `string` | `''` | 快捷模式透传给内置 `.item` 的替代文本 |
| `type` | `?string` | `null` | 快捷模式透传给内置 `.item` 的媒体类型覆盖 |

### `<x-ui::media-preview.trigger>` Props 清单

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `index` | `int` | `0` | 点击该触发器时打开的媒体索引（从 `0` 开始，自动钳制至合法范围） |

### `<x-ui::media-preview.item>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 推断逻辑 | 说明 |
| --- | --- | --- | --- | --- |
| `src` | `string` | `''` | 原样透传至媒体标签 `src` | 媒体资源地址 |
| `alt` | `string` | `''` | 仅 `image` 模式输出 `alt` | 图片替代文本 |
| `type` | `?string` | `null` | 优先级：1）显式 `type`（`video`/`video/*`、`audio`/`audio/*`）；2）`data:(video\|audio\|image)/` 前缀；3）URL 扩展名（视频：`mp4\|webm\|mov\|ogv\|m4v`；音频：`mp3\|wav\|ogg\|m4a\|flac\|aac`；其余默认 `image`） | 强制或自动识别媒体渲染标签 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（灯箱固定铺满视口 `100% × 100%`，媒体项受 `max-width: 90%; max-height: 85dvh` 约束）。

### 属性透传规则
- 四个组件均透传宿主属性并合并各自 `data-slot`。

---

## 4. 数据流、状态机与核心交互

### 灯箱状态与媒体控制
- 复用 `uiDialog({ open: false, modal: true, dismissible: true })`，基于原生 `dialog.showModal()` / `dialog.close()` 管理 Top Layer、滚动锁定与焦点归还。
- **动态媒体发现**：通过 `_mediaElements()` 实时查询舞台内 `[data-slot="media-preview-media"]`，仅显示当前 `idx === index` 项，其余项置原生 `hidden`。
- **条件工具栏按钮**：
  - 缩放（`zoomOut`/`zoomIn`，步进 `0.25`，范围 `0.5`–`4`）与旋转（`rotateRight`，步进 `+90°`）仅在当前激活项为 `IMG`（`isImage === true`）时可见。
  - 上一项/下一项按钮仅在 `count > 1` 时可见，支持首尾循环取模切换。
- **自动暂停音视频**：在 `next()`、`prev()`、`close()`、`onNativeClose()` 与 `destroy()` 时遍历所有媒体节点调用 `media.pause()`，防止关闭或切换后声音继续在后台播放。
- **点击舞台空白关闭**：`onBackdropClick` 同时支持点击 `<dialog>` 背景及点击 `media-preview-stage` 空白区域关闭灯箱。

### Livewire 4 Morph 保护与清理
- `<dialog>` 声明 `wire:ignore.self`，防止 Livewire Morph 覆盖原生 `[open]` Top Layer 状态，同时允许内部 `.item` 列表随服务端刷新更新。
- 全局 `window` 键盘监听仅在灯箱打开期间绑定，关闭或销毁时立即解绑，并借助 `event.__uiMediaPreviewHandled` 防止嵌套实例重复消费同一按键事件。

### 对外事件清单
- 复用 `uiDialog` 生命周期事件：`ui-open`（打开时）、`ui-close`（关闭时）。

---

## 5. 无障碍与边界条件

### 键盘交互表（灯箱打开且无修饰键时）
| 按键 | 行为 |
| --- | --- |
| `Escape` | 原生 `<dialog>` 关闭灯箱，暂停媒体并归还焦点 |
| `ArrowRight` / `ArrowLeft` | 切换下一项 / 上一项（当焦点位于 `<video>` 或 `<audio>` 原生控件内时自动放行，避免与原生快进/快退冲突） |
| `+` / `=` | 放大图片（仅图片项生效） |
| `-` | 缩小图片（仅图片项生效） |
| `r` / `R` | 顺时针旋转 90°（仅图片项生效） |

### ARIA 与焦点契约
- `<dialog>` 声明 `aria-modal="true"`、`aria-label="{{ __('ui::ui.preview') }}"` 与 `x-trap="open"`（将 Tab 焦点限制在灯箱内部）。
- 工具栏所有图标按钮均配备本地化 `aria-label`。顺时针旋转按钮与裁剪器共用 `ui::ui.rotate_right`（向右旋转）。
- 视频与音频默认 `preload="none"` + `controls`，图片默认 `loading="lazy"` + `decoding="async"`，避免画廊未打开时预加载大量高分辨率媒体。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，使用 `@starting-style` 与 `[data-closed]` 实现入场/离场淡入淡出过渡。
- 关键 **Slot**：`media-preview`、`media-preview-trigger`、`media-preview-dialog`、`media-preview-toolbar`、`media-preview-counter`、`media-preview-controls`、`media-preview-btn`、`media-preview-stage`、`media-preview-media`。
- 关键 **Theme Token**：
  - 媒体暗幕色板：`--background-color-media`、`--text-color-media`（亮/暗主题均保持高对比度深色灯箱背景）
  - 按钮与排版：`--spacing (h-8)`、`--radius-lg`、`--text-xs`、`--ring-color-focus`、`--transition-duration-normal`、`--transition-duration-fast`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **原生 Top Layer 模态**：基于 `<dialog>` + `wire:ignore.self` + `x-trap="open"`，支持背景点击与 `Escape` 关闭。
- [ ] **三类媒体统一承载**：自动识别图片、视频与音频，并自动隐藏非图片项的缩放/旋转按钮、切换/关闭时自动暂停播放。
- [ ] **原生播放器快捷键避让**：焦点在 `<video>`/`<audio>` 内时左右方向键交还浏览器控制进度条。

### 需要重点确认的潜在疑问 / 边界行为
1. **图片放大（`scale > 1`）后无法拖拽平移查看边缘**：
   - **当前实现**：缩放通过 CSS `transform: scale(...)` 实现，而 `media-preview-stage` 设置 `overflow: hidden` 且未实现拖拽平移（pan）手势；放大至 `2x`–`4x` 时超出视口的图像边缘无法查看。
   - **待确认**：是否需要补充放大态下的拖拽平移（或双指缩放/滚轮缩放），还是保持轻量固定中心缩放即可？
2. **工具栏无“重置缩放/旋转”或“逆时针旋转”按钮**：
   - **当前实现**：工具栏仅提供 `zoomOut`、`zoomIn`、`rotateRight`、`prev`、`next`、`close`，没有一键还原（`resetTransform`）按钮（仅切换条目或重新打开时会重置）。
   - **待确认**：是否需要在工具栏补充重置按钮，或支持双击图片重置缩放？
3. **`.trigger` 内部若直接放置 `<x-ui::image>` 而非 `<button>` 会缺失键盘可达性**：
   - **当前实现**：`<x-ui::media-preview.trigger>` 是标准 **Trigger Container**（渲染普通 `<div>`），依赖宿主在内部放置 `<button>` 等可聚焦元素。
   - **待确认**：是否应在文档与示例中明确强调触发器内部应使用 `<button>` 包裹缩略图？
