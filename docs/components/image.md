# Image（图片）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::image>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件原子展示组件（原生 `<img>` 封装） |
| `@blaze` 策略 | `@blaze(fold: true, unsafe: ['style'])` |
| Alpine 模块 | 无（纯服务端渲染） |
| 关键源码 | [image.blade.php](../../resources/views/components/image.blade.php) · [image.css](../../assets/css/components/image.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供受控的语义化原生 `<img>` 封装，统一管理填充裁剪模式（`object-fit`）、圆角刻度（`border-radius`）、可选纵横比（`aspect-ratio`）与加载前背景底色（`--background-color-muted`）。
- 完整透传原生 `<img>` 平台能力（`loading`、`decoding`、`srcset`、`sizes`、`width`、`height`、`fetchpriority`、`crossorigin` 等）。

### 明确不负责（与宿主应用的边界）
- 不内置图片加载失败兜底占位 UI 或重试逻辑：需要用户头像首字母回退请使用 `<x-ui::avatar>`。
- 不内置点击放大灯箱预览：需要全屏缩放/旋转/轮播预览时应由 **Host Application** 组合 `<x-ui::media-preview>`。
- 不内置图片裁剪或压缩上传：相关交互归属 `<x-ui::cropper>` 与 `<x-ui::file-upload>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::image>` | 通用内容图片展示原子组件 |
| `<x-ui::avatar>` | 面向用户/实体头像的圆形/方形组件，内置加载失败首字母回退与状态徽章 |
| `<x-ui::media-preview>` | 全屏灯箱预览容器（支持图片缩放旋转及音视频播放），可包裹 `<x-ui::image>` 作为缩略图触发器 |

---

## 2. 组合结构与插槽

- **单节点根元素**：直接渲染自闭合 `<img data-slot="image" data-fit="..." data-radius="..." />`，无子组件、无插槽、零外层冗余包裹节点。
- **公开 Slot**：仅根节点 `data-slot="image"`。

### 典型用法示例
```blade
<x-ui::image
    src="/images/cover.webp"
    alt="封面图"
    fit="cover"
    radius="lg"
    ratio="16 / 9"
    loading="lazy"
    decoding="async"
    class="w-full"
/>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `src` | `?string` | `null` | 原样透传至 `src` 属性 | 图片资源地址 |
| `alt` | `string` | `''` | 原样透传至 `alt` 属性（装饰性图片保持空串） | 替代文本 |
| `fit` | `string` | `'cover'` | 允许 `cover` \| `contain` \| `fill` \| `none` \| `scale-down`；非法值静默回退 `'cover'` | 映射至 `data-fit` 控制 `object-fit` |
| `radius` | `string` | `'md'` | 允许 `none` \| `sm` \| `md` \| `lg` \| `full`；非法值静默回退 `'md'` | 映射至 `data-radius` 控制圆角令牌 |
| `ratio` | `?string` | `null` | 非 `null` 时拼接 `aspect-ratio: {$ratio};` 并与宿主 `style` 合并 | 声明固定宽高比（如 `'16 / 9'`、`'1'`、`'4 / 3'`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（尺寸由宿主通过 `width`/`height`/Tailwind 工具类或 `ratio` 控制）。

### 属性透传规则
- 透传除 `style` 外的全部宿主属性（`style` 会与 `ratio` 生成的 `aspect-ratio` 合并后再输出，宿主声明的样式位于其后）。

---

## 4. 数据流、状态机与核心交互

- 无客户端状态、无 Alpine 模块、无事件派发。
- 支持 `@blaze(fold: true, unsafe: ['style'])` 编译期静态折叠优化；当 `style` 为动态值时安全回退运行期渲染。

---

## 5. 无障碍与边界条件

- 信息性图片必须由 **Host Application** 传入有意义的 `alt` 文案；纯装饰性图片可保持默认 `alt=""` 让屏幕阅读器忽略。
- 默认设置 `display: block; max-width: 100%;` 避免行内基线空隙与窄容器溢出，加载前通过 `--background-color-muted` 展示柔和底色占位。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Theme Token**：
  - 底色占位：`--background-color-muted`
  - 圆角映射：`sm` -> `--radius-md`、`md` -> `--radius-lg`、`lg` -> `--radius-xl`、`full` -> `9999px (rounded-full)`、`none` -> `0`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单节点零冗余**：直接渲染原生 `<img>`，不强加多余包裹 `<div>`。
- [ ] **比例与样式安全合并**：`ratio` 与宿主自定义 `style` 合并输出，不互相覆盖。
- [ ] **视觉令牌对齐**：圆角完全映射到主题令牌，加载底色自动适配亮色/暗黑模式。

### 需要重点确认的潜在疑问 / 边界行为
1. **`fit` / `radius` 非法值采用静默回退**：
   - **当前实现**：与 `ComponentSize` / `ComponentVariant` 抛异常不同，`image.blade.php` 对未知 `fit` / `radius` 静默回退为 `'cover'` / `'md'`。
   - **待确认**：是否保持静默回退，还是与核心正交属性统一为非法值抛 `InvalidArgumentException`？
2. **默认未输出 `loading="lazy"` 与 `decoding="async"`**：
   - **当前实现**：组件不主动附加 `loading="lazy"`，首屏 LCP 图片不会因懒加载拖慢渲染，但长列表图片需要宿主显式传入。
   - **待确认**：是否符合预期（将加载优先级控制权完全留给宿主）？
3. **`ratio` 属性直接拼接进内联 `style`**：
   - **当前实现**：`$ratioStyle = 'aspect-ratio: '.$ratio.';'` 直接拼接，未做格式校验（仅限可信模板值）。
   - **待确认**：是否需要限制 `ratio` 仅匹配合法 CSS 比例格式（如 `^\d+(\.\d+)?(\s*/\s*\d+(\.\d+)?)?$`）？
