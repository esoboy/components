# Avatar（头像）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::avatar>`（子组件：`.image` · `.fallback` · `.badge` · `.group` · `.group-count`） |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 全部 6 个组件均为 `@blaze(fold: true)` |
| Alpine 模块 | `uiAvatarImage`（[avatar.js](../../assets/js/components/avatar.js)，仅挂载在 `.image`） |
| 关键源码 | [avatar/index.blade.php](../../resources/views/components/avatar/index.blade.php) · [avatar/image.blade.php](../../resources/views/components/avatar/image.blade.php) · [avatar/badge.blade.php](../../resources/views/components/avatar/badge.blade.php) · [avatar.js](../../assets/js/components/avatar.js) · [avatar.css](../../assets/css/components/avatar.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 展示用户、团队或实体的圆形头像，支持图片异步加载、失败自动回退至文字/图标占位（`.fallback`）、右下角状态徽章（`.badge`）以及重叠头像组（`.group` + `.group-count`）。
- 在客户端通过 `uiAvatarImage` 精准感知图片加载完成、缓存命中（`img.complete` / `img.decode()`）、加载失败与 Livewire 动态换图（`src`/`srcset` 变化）。

### 明确不负责（与宿主应用的边界）
- 不内置首字母缩写计算逻辑或随机背景色哈希：占位文本与自定义颜色由 **Host Application** 在 `<x-ui::avatar.fallback>` 中声明。
- 不内置头像上传、裁剪或点击预览弹窗：宿主可将其作为 `<x-ui::popover.trigger>` / `<x-ui::dialog.trigger>` 子元素或包裹在按钮/链接中。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::avatar>` | 圆形实体图像展示，具备图片加载态与自动回退机制 |
| `<x-ui::badge>` | 独立文本/数字状态徽章，而非附着在头像角落的状态圆点（`.badge`） |
| `<x-ui::image>` | 通用图片展示组件，支持任意比例与预览交互 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::avatar>` | `<span>` | `avatar` | 圆形头像容器，含 `::after` 混合模式内描边环 |
| `<x-ui::avatar.image>` | `<img>`（`src` 非空时渲染） | `avatar-image` | 头像图片，挂载 `uiAvatarImage()`，默认 `loading="lazy"`、`decoding="async"` |
| `<x-ui::avatar.fallback>` | `<span>` | `avatar-fallback` | 占位回退内容（姓名首字母或图标）；当 `.image` 带有 `data-loaded` 时自动隐藏 |
| `<x-ui::avatar.badge>` | `<span>` | `avatar-badge` | 右下角状态圆点/迷你图标徽章，支持 `status` 语义色 |
| `<x-ui::avatar.group>` | `<div>` | `avatar-group` | 重叠头像组容器，子项自动叠加 `-0.5rem` 负外边距与 `2px` 背景描边 |
| `<x-ui::avatar.group-count>` | `<span>` | `avatar-group-count` | 头像组溢出计数圆圈（如 `+5`），通过 CSS `:has()` 自动匹配组内头像尺寸 |

### 典型组合结构
```blade
<x-ui::avatar.group>
    <x-ui::avatar size="sm">
        <x-ui::avatar.image :src="$user->avatar_url" :alt="$user->name" />
        <x-ui::avatar.fallback>{{ $user->initials }}</x-ui::avatar.fallback>
        <x-ui::avatar.badge status="success" />
    </x-ui::avatar>
    <x-ui::avatar size="sm">
        <x-ui::avatar.fallback>AL</x-ui::avatar.fallback>
    </x-ui::avatar>
    <x-ui::avatar.group-count>+3</x-ui::avatar.group-count>
</x-ui::avatar.group>
```

---

## 3. Props 与正交契约

### Props 清单
| 组件 | Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `<x-ui::avatar>` | `size` | `string` | `'md'` | 头像尺寸，经 `ComponentSize::resolve()` 校验（`ComponentSize::MEDIA`）；非法值抛 `InvalidArgumentException` |
| `<x-ui::avatar.image>` | `src` | `?string` | `null` | 图片 URL；为 `null` 或纯空白字符串时**不输出 `<img>` 标签**，直接呈现 `.fallback` |
| `<x-ui::avatar.image>` | `alt` | `string` | `''` | 图片替代文本 |
| `<x-ui::avatar.badge>` | `status` | `?string` | `null` | 语义色板，经 `ComponentStatus::resolve()` 校验；缺省回退 `--color-primary` |

`.fallback`、`.group`、`.group-count` 均不声明额外 `@props`，仅接收默认插槽与透传属性。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**（默认圆形；如需方形圆角由宿主传入 `class="rounded-md"` 覆写）。
- **`status`（语义状态）**：仅 `<x-ui::avatar.badge>` 支持 `ComponentStatus::ALL` — `classic` \| `info` \| `success` \| `warning` \| `danger`。
- **`size`（尺寸刻度）**：`<x-ui::avatar>` 支持 `ComponentSize::MEDIA` — `xs` \| `sm` \| `md` \| `lg` \| `xl` \| `2xl`（默认 `md`）。

### 属性透传规则
- 全部 6 个组件均直接将 `$attributes` 透传至各自根标签（`.image` 默认合并 `loading="lazy"` 与 `decoding="async"`，宿主传入同名属性可覆盖）。

---

## 4. 数据流、状态机与核心交互

### 图片加载状态机（`uiAvatarImage`）
1. **初始隐藏与无闪烁回退**：`avatar-image` 初始状态为 `opacity: 0; pointer-events: none;`，期间由底层 `avatar-fallback` 展示占位内容。
2. **加载探测（`sync()`）**：
   - 若 `src` 与 `srcset` 均为空，标记 `data-failed`（`display: none`）。
   - 若浏览器缓存已命中（`img.complete === true`）：
     - `naturalWidth > 0 || naturalHeight > 0`：立即标记 `data-loaded`。
     - 否则尝试 `img.decode()`，通过递增 `token` 防并发竞态，解码成功标 `data-loaded`，失败标 `data-failed`。
   - 网络加载中：等待原生 `load`（`onLoad()` -> `data-loaded`）或 `error`（`onError()` -> `data-failed`）事件。
3. **显隐联动**：CSS `[data-slot='avatar']:has([data-slot='avatar-image'][data-loaded]) [data-slot='avatar-fallback'] { display: none; }` 在图片真正就绪后隐藏回退层，避免破图闪烁。
4. **Livewire Morph 换图同步**：`init()` 挂载 `MutationObserver` 监听 `<img>` 的 `attributes: ['src', 'srcset']`；当 Livewire 更新头像地址时自动清除旧 `data-loaded` / `data-failed` 并重新执行 `sync()`。`destroy()` 时断开观察器并递增 `token` 取消未决 `decode()` 回调。

### 对外事件清单
- 无自定义派发事件。

---

## 5. 无障碍与边界条件

### 键盘交互
- 纯展示组件，无内置键盘交互与焦点捕获。

### ARIA 与语义结构
- `.image` 默认 `alt=""`，表示装饰性图像；当头像代表独立信息主体（无相邻用户名文本）时，**Host Application** 应传入描述性 `alt`（或为纯 fallback 头像提供 `aria-label`）。
- `.badge` 若承载在线/离线等重要语义，宿主应为其补充 `aria-label` 或隐藏辅助文本。

### 关键边界场景
- **小尺寸头像隐藏徽章图标**：当头像为 `size="xs"` 或 `size="sm"` 时，`.badge` 尺寸缩小至 `0.5rem` 并自动隐藏内部 `svg`（`display: none`），避免图标挤压失真。
- **空 `src` 零 DOM**：`src` 为 `null` 或 `""` 时，服务端直接跳过 `<img>` 渲染，避免触发无效网络请求。
- **RTL 适配**：`.badge` 使用 `inset-inline-end: 0; inset-block-end: 0;`，`.group` 重叠负外边距使用 `margin-inline-start: -0.5rem`，自动适配 RTL。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，利用 `::after` 伪元素与 `mix-blend-mode: darken`（暗黑模式 `@variant dark` 切换为 `lighten`）在图片外缘叠加细腻的 1px 边框环。
- 关键 **Theme Token**：`--size-avatar-{xs,sm,md,lg,xl,2xl}`、`9999px (rounded-full)`、`--background-color-muted`、`--text-color-secondary`、`--border-color-default`、`--background-color-canvas`、`--color-primary`、`--color-on-primary`、`--status-color`、`--status-on`、`--text-sm{,-xs}`、`--text-base`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **无闪烁加载回退**：图片未就绪或加载失败时平稳呈现 `.fallback`，就绪后通过 `:has([data-loaded])` 自动切换。
- [ ] **动态换图安全**：`MutationObserver` 监听 `src` / `srcset` 变更并配合 `token` 防止 `decode()` 竞态。
- [ ] **组合式扩展**：头像、图片、回退、状态徽章、头像组与溢出计数拆分为 6 个独立子组件，全部 `@blaze(fold: true)`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **Livewire Morph 从无图切到有图或复用 DOM 时的 `src` 更新**：
   - **当前实现**：当 `src` 从非空改为 `null` 时，Blade 不再渲染 `<img>`；当 `src` 从 A 改为 B 时，`MutationObserver` 会先移除 `data-loaded`，此时 `fallback` 会短暂闪现直到 B 加载完成。
   - **待确认**：换图期间短暂露出 `fallback` 是否符合预期，还是希望保留旧图直至新图就绪？
2. **`.group` 内混用不同 `size` 时 `.group-count` 的尺寸推断**：
   - **当前实现**：`.group-count` 通过 5 条连续的 `:has([data-slot='avatar'][data-size='...'])` 规则推断尺寸；若同一组内意外混用多个 `size`，将按 CSS 声明顺序命中最靠后的档位（如 `2xl` 覆盖 `sm`）。
   - **待确认**：是否约定同一 `.group` 内头像尺寸必须一致（维持纯 CSS 零 prop 方案），还是希望 `.group-count` 也支持显式 `size` prop？
