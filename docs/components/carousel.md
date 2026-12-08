# Carousel（轮播容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::carousel>`（子组件：`.content` · `.item` · `.previous` · `.next` · `.dots`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（交互式容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | `.content`：`@blaze(fold: true)`；其余 5 个模板均为 `@blaze` |
| Alpine 模块 | `uiCarousel`（[carousel.js](../../assets/js/components/carousel.js)），复用 `dom.js`（`observeElementResize`）与 `search.js`（`observeListMutations`） |
| 关键源码 | [carousel/index.blade.php](../../resources/views/components/carousel/index.blade.php) · [carousel/content.blade.php](../../resources/views/components/carousel/content.blade.php) · [carousel/item.blade.php](../../resources/views/components/carousel/item.blade.php) · [carousel/previous.blade.php](../../resources/views/components/carousel/previous.blade.php) · [carousel/next.blade.php](../../resources/views/components/carousel/next.blade.php) · [carousel/dots.blade.php](../../resources/views/components/carousel/dots.blade.php) · [carousel.css](../../assets/css/components/carousel.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 基于原生 CSS Scroll Snap（`scroll-snap-type: x|y mandatory` + `scroll-behavior: smooth`）构建轻量化轮播容器，天然支持触摸滑动、滚轮/触控板惯性吸附与程序化平滑切换。
- 提供水平与垂直方向、首尾循环（`loop`）、自动轮播（`autoplay` + 悬停/聚焦/页签切后台自动暂停）、上一张/下一张控制按钮与分页指示点。

### 明确不负责（与宿主应用的边界）
- 不引入第三方轮播引擎（如 Embla / Swiper）或克隆节点实现无缝无限循环：`loop="true"` 通过平滑滚动至首/尾页实现。
- 不内置图片懒加载、全屏灯箱放大或缩略图导航条：图片放大预览归属 `<x-ui::media-preview>`。
- 不预设上一张/下一张按钮的绝对定位布局：`.previous` 与 `.next` 的摆放位置（悬浮于两侧或置于底部工具栏）完全由 **Host Application** 自由编排。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::carousel>` | 多帧内容滚动吸附轮播，支持自动播放、翻页控制与分页点 |
| `<x-ui::media-preview>` | 面向图片/媒体的全屏灯箱查看器（支持缩放、旋转与画廊切换） |
| `<x-ui::tabs>` | 离散标签页切换，无滚动吸附与自动轮播机制 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::carousel>` | `<div role="region">` | `carousel` | 根节点，挂载 `x-data="uiCarousel(...)"`、键盘导航与自动播放暂停/恢复监听 |
| `<x-ui::carousel.content>` | `<div x-ref="viewport">` | `carousel-content` | 滚动吸附视口，监听 `scroll.passive="onScroll()"` |
| `<x-ui::carousel.item>` | `<div role="group">` | `carousel-item` | 单帧幻灯片（默认 `flex: 0 0 100%`、`scroll-snap-align: start`、`scroll-snap-stop: always`） |
| `<x-ui::carousel.previous>` | `<x-ui::button>` | `button` + `data-carousel-previous` | 上一帧按钮（默认 `variant="outline"`、`size="icon-sm"`、`chevron-left` 图标，支持插槽覆写） |
| `<x-ui::carousel.next>` | `<x-ui::button>` | `button` + `data-carousel-next` | 下一帧按钮（默认 `variant="outline"`、`size="icon-sm"`、`chevron-right` 图标，支持插槽覆写） |
| `<x-ui::carousel.dots>` | `<div role="tablist">` | `carousel-dots` / `carousel-dot` | 分页指示点集合，每个点为 `<button role="tab">`，点击调用 `goTo(i)` |

### 典型组合结构
```blade
<x-ui::carousel :loop="true" :autoplay="true" :interval="4000">
    <x-ui::carousel.content>
        @foreach ($banners as $banner)
            <x-ui::carousel.item>
                <img src="{{ $banner->url }}" alt="{{ $banner->title }}" class="w-full rounded-lg" />
            </x-ui::carousel.item>
        @endforeach
    </x-ui::carousel.content>

    <div class="mt-3 flex items-center justify-between">
        <x-ui::carousel.previous />
        <x-ui::carousel.dots :count="count($banners)" />
        <x-ui::carousel.next />
    </div>
</x-ui::carousel>
```

---

## 3. Props 与正交契约

### `<x-ui::carousel>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `orientation` | `string` | `'horizontal'` | 轮播方向（仅 `'vertical'` 生效，其余值回退 `'horizontal'`） |
| `loop` | `bool` | `false` | 是否允许首尾循环跳转（为 `true` 且帧数 `> 1` 时 `canPrev` / `canNext` 恒为真） |
| `autoplay` | `bool` | `false` | 是否开启自动轮播 |
| `interval` | `int` | `5000` | 自动轮播间隔毫秒数（低于 `500` 时 `startAutoplay()` 自动不启动以防高频抖动） |

### `<x-ui::carousel.dots>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `count` | `int` | `0` | 需渲染的分页指示点数量（服务端 `@for` 循环输出）；额外默认插槽追加在末尾 |

`.content`、`.item`、`.previous`、`.next` 均无独立自定义 Props（`.previous` 与 `.next` 支持通过默认插槽替换内置左右箭头图标，并可透传 `<x-ui::button>` 支持的属性）。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**（`.previous`/`.next` 底层默认采用 `button` 的 `outline` 形态，可经属性透传覆盖）。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 全部子组件均通过 `$attributes->merge([...])` 透传宿主属性；`.previous` 与 `.next` 直接透传给 `<x-ui::button>`。

---

## 4. 数据流、状态机与核心交互

### 滚动同步与防抖锁机制
1. **初始化与动态感知（`init()` / `sync()`）**：
   - 通过 `_slides()` 收集归属当前轮播根节点的 `[data-slot="carousel-item"]`（过滤嵌套轮播）。
   - 挂载 `ResizeObserver` 与 `MutationObserver`，在容器缩放或 Livewire 动态增删幻灯片后自动重算 `count`、`index`、`canPrev`、`canNext`。
2. **程序化跳转（`goTo(targetIndex)`）**：
   - 计算目标帧相对视口的偏移 `_slideOffset(viewport, slide)`，设置 `450ms` 锁定窗口 `_lockUntil = Date.now() + 450` 避免平滑滚动中间态回写 `index` 引发指示点闪烁。
   - 调用 `viewport.scrollTo({ left|top: offset, behavior: 'smooth' })`，立即更新 `index` / `canPrev` / `canNext` 并派发 `slide-change` 事件。
3. **手动滚动同步（`onScroll()`）**：
   - 通过 `requestAnimationFrame` 合批调用 `sync()`，寻找距当前滚动位置最近的幻灯片作为当前 `index`。
4. **自动播放与生命周期清理（ADR-0005）**：
   - 鼠标悬停（`mouseenter`/`mouseleave`）、焦点进入/离开容器（`focusin`/`focusout`）及浏览器页签不可见（`document.visibilitychange`）时自动暂停与恢复定时器。
   - `destroy()` 中清理定时器、`requestAnimationFrame`、`ResizeObserver`、`MutationObserver` 与 `document` 的 `visibilitychange` 监听。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `slide-change` | `{ index: number }` | 调用 `goTo()` / `prev()` / `next()` 或自动轮播翻页时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 轮播容器内（非表单输入元素） | `ArrowLeft` / `ArrowRight`（水平） | 切换至上一帧 / 下一帧 |
| 轮播容器内（非表单输入元素） | `ArrowUp` / `ArrowDown`（垂直） | 切换至上一帧 / 下一帧 |

注：当焦点位于 `INPUT`、`TEXTAREA`、`SELECT` 或 `contentEditable` 元素内时，`onKeydown` 自动放行方向键，不误触发翻页。

### ARIA 与本地化契约
- 根节点声明 `role="region"`、`aria-roledescription="{{ __('ui::ui.carousel') }}"` 与 `aria-label="{{ __('ui::ui.carousel') }}"`。
- 每个 `.item` 声明 `role="group"` 与 `aria-roledescription="{{ __('ui::ui.slide') }}"`。
- `.previous` / `.next` 自动设置本地化 `aria-label`（`ui::ui.previous_slide` / `ui::ui.next_slide`），并在不可翻页时动态绑定 `disabled`。
- `.dots` 声明 `role="tablist"`，每个点声明 `role="tab"`、`aria-selected` 与本地化 `aria-label`（`ui::ui.slide_number`）。

### 关键边界场景
- **多图同屏展示**：`.item` 默认 `flex: 0 0 100%`（单帧满宽），宿主可通过 Tailwind 工具类（如 `basis-1/2 md:basis-1/3`）覆写为多列卡片轮播。
- **隐藏原生滚动条**：`.content` 通过 `scrollbar-width: none` 与 `::-webkit-scrollbar { display: none; }` 隐藏滚动条。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，基于 `[data-slot='carousel*']`、`[data-orientation='vertical']`、`[data-active]`、`[data-carousel-previous]`、`[data-carousel-next]`。
- 关键 **Theme Token**：
  - 指示点与按钮：`--background-color-muted-strong`（未激活点）、`--color-primary`（激活胶囊点，宽度由 `0.5rem` 展开至 `1.25rem`）、`9999px (rounded-full)`、`--ring-color-focus`
  - 动效：`--transition-duration-fast`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **零依赖原生 Scroll Snap**：依赖现代浏览器 Scroll Snap 与 `scrollTo({ behavior: 'smooth' })`，原生支持触屏滑动。
- [ ] **完整生命周期清理**：自动播放感知 `mouseenter`、`focusin` 与 `visibilitychange`，销毁时释放全部观察器与全局监听。
- [ ] **组合式控制权**：翻页按钮与指示点为独立子组件，布局位置由宿主自由排布。

### 需要您重点确认的潜在疑问 / 边界行为
1. **用户手动滑动/滚轮滚动后未派发 `slide-change` 事件**：
   - **当前实现**：仅程序化 `goTo()`（含 `prev()`/`next()`/点击点/自动播放）会调用 `this.$dispatch('slide-change', { index })`；用户触摸滑动触发 `onScroll()` -> `sync()` 更新 `this.index` 时**不会派发 `slide-change`**。
   - **待确认**：手动滑动导致 `index` 变化时是否也应派发 `slide-change`？
2. **自动播放（`autoplay`）未尊重 `prefers-reduced-motion: reduce`**：
   - **当前实现**：`startAutoplay()` 未检测 `window.matchMedia('(prefers-reduced-motion: reduce)').matches`，开启无障碍减少动态效果的用户仍会看到自动轮播。
   - **待确认**：是否应在 `prefers-reduced-motion: reduce` 下自动禁用 `autoplay`？
3. **`<x-ui::carousel.dots>` 依赖服务端手动传 `:count`**：
   - **当前实现**：`dots.blade.php` 在服务端按 `:count` 循环生成指示点，若宿主漏传 `:count` 则不渲染任何圆点（即使客户端 `uiCarousel` 已通过 `sync()` 算出 `count`）。
   - **待确认**：是否保持服务端传 `:count`（利于 SSR 首屏无闪烁），还是希望当 `:count` 未传时支持由 Alpine `x-for` 自动生成？
4. **水平方向键未适配 RTL 反转**：
   - **当前实现**：`onKeydown` 中 `ArrowLeft` 固定调用 `prev()`、`ArrowRight` 固定调用 `next()`，未像 `resizable` / `tabs` 一样检测 `isRtl()` 反转方向。
   - **待确认**：是否需要为水平轮播补充 RTL 方向键反转？
