# QrCode（二维码）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::qr-code>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件纯服务端展示组件（内联矢量 SVG） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端编码生成单路径 SVG） |
| 关键源码 | [qr-code.blade.php](../../resources/views/components/qr-code.blade.php) · [QrCode.php](../../src/Support/QrCode.php) · [qr-code.css](../../assets/css/components/qr-code.css) · [ComponentSize.php](../../src/Support/ComponentSize.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 基于 `endroid/qr-code` 在服务端将任意 UTF-8 文本编码为轻量、锐利的内联矢量 `<svg>` 二维码（按行游程合并为单一 `<path>`，并启用 `shape-rendering: crispEdges`），零客户端 JS 开销、无第三方外链依赖。
- 提供标准 **Size Scale**（`ComponentSize::MEDIA` 6 档）与可选底部图注 `<figcaption>`，适用于登录扫码、分享链接、核销凭证与支付码等场景。

### 明确不负责（与宿主应用的边界）
- 不内置中心 Logo 叠加、渐变配色、圆点艺术码或 PNG 导出下载按钮：需要自定义下载或复杂品牌定制码由 **Host Application** 自行扩展或调用底层库。
- 不提供客户端扫码识别（摄像头解码）能力。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::qr-code>` | 服务端生成矢量 SVG 二维码与可选图注 |
| `<x-ui::image>` | 展示外部/静态位图或矢量图片资源 |

---

## 2. 组合结构与插槽

### 内部结构
| 部位 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<figure>` | `qr-code` | 带表面背景、内边距与细描边的居中卡片容器，挂载 `data-size` |
| 二维码图形 | `<svg role="img" viewBox="0 0 N N">` | `qr-code-svg` | 单 `<path fill="currentColor">` 矢量模块矩阵 |
| 图注（可选） | `<figcaption>` | `qr-code-caption` | 仅当 `caption !== null` 时渲染底部说明文字 |

- **插槽**：无插槽（所有内容通过 `value`、`caption`、`label` props 传入）。

### 典型用法示例
```blade
<x-ui::qr-code
    value="https://esoboy.com/invite/abc123"
    level="H"
    :margin="2"
    size="lg"
    caption="微信扫一扫加入团队"
    label="团队邀请链接二维码"
/>
```

### 固定链接与动态链接

固定的帮助页或下载页可以把内容和展示属性直接写成字面量。启用 Blaze 后，模板首次编译时会生成 SVG，后续渲染直接复用。订单、个人邀请等随请求变化的链接继续绑定变量。

```blade
<x-ui::qr-code value="https://example.test/help" />
<x-ui::qr-code :value="$orderUrl" />
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | `''` | 强转字符串，UTF-8 编码 | 二维码承载的文本内容（URL、凭证串等） |
| `level` | `string` | `'M'` | 不区分大小写识别 `'L'`/`'LOW'`、`'Q'`/`'QUARTILE'`、`'H'`/`'HIGH'`，其余静默回退 `'M'`（`Medium`） | 二维码纠错等级（L 7% / M 15% / Q 25% / H 30%） |
| `margin` | `int` | `2` | 钳制至 `[0, 8]`（单位：QR 模块数） | 二维码四周静区（Quiet Zone）模块宽度 |
| `size` | `string` | `'md'` | 经 `UiAttributes::slot()` -> `ComponentSize::resolve()` 校验（`ComponentSize::MEDIA`）；非法值抛 `InvalidArgumentException` | 二维码 SVG 边长尺寸刻度 |
| `caption` | `?string` | `null` | 非 `null` 时渲染 `<figcaption>` | 显示在二维码下方的可见说明文字 |
| `label` | `?string` | `null` | 为 `null` 时回退为 `(string) $value` | `<svg>` 的无障碍 `aria-label` 文案 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：支持 `ComponentSize::MEDIA` — `xs`（`5rem`）| `sm`（`7.5rem`）| `md`（`10rem`，默认）| `lg`（`12.5rem`）| `xl`（`15rem`）| `2xl`（`18rem`）。

### 属性透传规则
- 透传全部宿主属性（`class`、`id`、`style`、`data-*`、`aria-*` 等）至 `<figure>` 根节点，合并 `data-slot="qr-code"` 与 `data-size`。

---

## 4. 数据流、状态机与核心交互

### 服务端 SVG 游程编码（`Esoboy\Ui\Support\QrCode`）
- `QrCode::encode($text, $level)` 使用 `Endroid\QrCode\QrCode`（`Encoding('UTF-8')`、`RoundBlockSizeMode::Enlarge`）和 `BinaryWriter` 提取原始布尔模块矩阵。
- `QrCode::svgData($text, $level, $margin)` 对每一行连续为 `true` 的水平模块执行游程合并（`M{x} {y}h{run}v1h-{run}z`），将整个二维码压缩为单一 `<path>` 指令，显著降低 DOM 节点数与 HTML 体积。
- 支持 `@blaze(fold: true)` 编译期折叠：当 `value`/`level`/`margin`/`size` 均为字面量常量时，可在模板编译期直接静态内联 SVG。

### 对外事件清单
- 无（纯服务端展示组件）。

---

## 5. 无障碍与边界条件

- 使用语义化 `<figure>` + `<figcaption>` 包装；内部 `<svg>` 声明 `role="img"` 与 `aria-label`（优先 `label`，回退 `value`）。
- 若 `value` 为长 Token 或不适合直接朗读的编码串，推荐 **Host Application** 显式传入人类可读的 `label`。
- `margin` 强制钳制在 `0..8` 之间，防止过大静区压缩可见码体或负数导致 `viewBox` 异常；建议至少保留 `margin="2"` 以上以确保扫码识别率。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Slot**：`qr-code`、`qr-code-svg`、`qr-code-caption`。
- 关键 **Theme Token**：
  - 容器：`--radius-xl`、`--background-color-surface`、`--text-color-default`、`--ring-color-default`
  - 图注：`--text-xs`、`--text-color-muted`
- SVG 通过 `fill="currentColor"` 继承容器前景色，并声明 `shape-rendering: crispEdges` 保证在任意 DPI 屏幕上边缘锐利无抗锯齿模糊。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单路径高清 SVG**：服务端通过 `endroid/qr-code` 编码并按行游程合并为单一 `<path>`，无客户端 JS 负担。
- [ ] **标准媒体尺寸刻度**：对齐 `ComponentSize::MEDIA`（`xs`–`2xl`），非法尺寸抛异常。
- [ ] **静态编译折叠**：`@blaze(fold: true)` 支持固定链接二维码零运行期开销。

### 需要重点确认的潜在疑问 / 边界行为
1. **暗黑模式下的反色二维码扫码兼容性**：
   - **当前实现**：`qr-code.css` 使用 `background-color: var(--background-color-surface)` + `color: var(--text-color-default)`（SVG `fill="currentColor"`）。在暗黑模式下会渲染为**黑底白码（反色二维码）**，部分老旧扫码枪或特定移动扫码引擎对反色二维码识别率显著下降甚至无法识别。
   - **待确认**：是否需要固定二维码画布为浅底深码（例如独立白色静音底块），还是维持跟随主题色板、由宿主按需用工具类覆写 `bg-white text-black`？
2. **空字符串 `value=""` 的边界处理**：
   - **当前实现**：`value` 默认值为 `''`，直接传入 `QrCode::svgData('')` 交给 `endroid/qr-code` 编码（若底层库对空内容抛异常或生成空码，模板层未做空态拦截）。
   - **待确认**：当 `value` 为空时，是期望抛异常、渲染空占位，还是允许生成空数据码？
3. **`level` 非法值静默回退为 `M`**：
   - **当前实现**：`resolveErrorCorrectionLevel()` 对未知字符串静默回退 `ErrorCorrectionLevel::Medium`，未抛 `InvalidArgumentException`。
   - **待确认**：是否保持静默回退，还是与 `size` 一致对非法纠错等级抛异常？
