# Heading（标题）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::heading>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子排版组件（纯展示，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染） |
| 关键源码 | [heading.blade.php](../../resources/views/components/heading.blade.php) · [heading.css](../../assets/css/components/heading.css) · [ComponentSize.php](../../src/Support/ComponentSize.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 将 HTML 标题的**文档大纲层级**（`level`: `<h1>`–`<h6>`）与**视觉字号刻度**（`size`: `xs`–`4xl`）解耦，使 **Host Application** 既能保持合规的无障碍标题大纲，又能独立微调视觉层级。
- 提供统一的字重、负字距（`letter-spacing`）与紧凑行高（`line-height: 1.25`）排版基线，消除浏览器原生 `<h1..h6>` 的默认外边距差异（`margin: 0`）。

### 明确不负责（与宿主应用的边界）
- 不承担正文段落、辅助说明文字、语义着色或超链接渲染：此类职责归属 `<x-ui::text>`。
- 不承担表单控件标签关联（`<label for="...">`）：表单标签归属 `<x-ui::label>` 与 `<x-ui::field.label>`。
- 不预设上下外边距（`margin: 0`）：段落/区块间距完全由外层布局容器的 `gap` 或宿主工具类控制。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::heading>` | 语义标题元素 `<h1>`–`<h6>`，解耦大纲级别与视觉字号 |
| `<x-ui::text>` | 正文/辅助文本/行内链接（`p`/`span`/`div`/`small`/`strong`/`em`/`a`），支持 `muted` 与 `status` |
| `<x-ui::label>` | 表单控件标签（`<label>`），支持必填星号与禁用态 |

---

## 2. 组合结构与插槽

- **单节点根元素**：无子组件；仅提供默认插槽 `{{ $slot }}`。
- **服务端标签决策**：根据 `level` 渲染对应的 `<h1>` 至 `<h6>` 标签，并输出 `data-level="{1..6}"`。
- **公开 Slot**：`data-slot="heading"`（根节点）。

### 典型用法示例
```blade
{{-- 默认：level=2 自动映射为 size="2xl" --}}
<x-ui::heading>账户设置</x-ui::heading>

{{-- 语义为 <h2>，但视觉采用 xl 字号 --}}
<x-ui::heading level="2" size="xl">安全与登录</x-ui::heading>

{{-- 页面主标题 --}}
<x-ui::heading level="1">控制台概览</x-ui::heading>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `level` | `int \| string` | `2` | 强转整型后夹逼至 `[1, 6]`（`max(1, min(6, (int) $level))`），越界值静默截断，不抛异常 | HTML 标题层级（决定渲染 `<h1>`–`<h6>` 及未传 `size` 时的默认字号） |
| `size` | `?string` | `null` | 未传时按 `level` 自动映射；传入时经 `ComponentSize::resolve()` 校验，允许 `ComponentSize::TYPOGRAPHY`，非法值抛 `InvalidArgumentException` | 视觉字号刻度，独立覆盖 `level` 的默认字号 |

#### `level` 到默认 `size` 的映射表
| `level` | 渲染标签 | 默认 `size` | 对应字号与字重 |
| --- | --- | --- | --- |
| `1` | `<h1>` | `3xl` | `1.875rem` / `font-weight: 700` |
| `2` | `<h2>` | `2xl` | `1.5rem` / `font-weight: 600` |
| `3` | `<h3>` | `xl` | `1.25rem` / `font-weight: 600` |
| `4` | `<h4>` | `lg` | `1.125rem` / `font-weight: 600` |
| `5` | `<h5>` | `md` | `var(--text-base)` / `font-weight: 600` |
| `6` | `<h6>` | `sm` | `var(--text-sm)` / `font-weight: 600` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：支持 `ComponentSize::TYPOGRAPHY` — `xs` | `sm` | `md` | `lg` | `xl` | `2xl` | `3xl` | `4xl`（默认由 `level` 派生；`xs` 对应 `var(--text-xs)`，`4xl` 对应 `2.25rem` / `font-weight: 700` / `letter-spacing: -0.025em`）。

### 属性透传规则
- 通过 `UiAttributes::slot()` 输出 `data-slot="heading"`、`data-size`、`data-level`，其余宿主属性（`id`、`class`、`aria-*`、`data-*` 等）全部透传至 `<h{level}>`。

---

## 4. 数据流、状态机与核心交互

- **纯静态排版组件**：无 Alpine 模块、无客户端状态、无对外事件、不读取 **Field Context**。
- **编译期折叠**：声明 `@blaze(fold: true)`，静态标题直接折叠为纯 HTML 标签。

---

## 5. 无障碍与边界条件

### 键盘交互
- 非交互语义元素，不参与 Tab 聚焦序列（除非宿主显式传入 `tabindex` 作为锚点跳转目标）。

### ARIA 与大纲语义
- 原生 `<h1..h6>` 直接构建文档标题大纲，屏幕阅读器用户可按标题级别快速跳转。
- 将 `level` 与 `size` 解耦的核心价值正是防止开发者为追求字号而跳级使用 `<h4>` / `<h5>` 破坏页面无障碍大纲。

### 边界场景
- `level` 传入 `0` 或负数会静默夹逼为 `1`（`<h1>`）；传入 `7` 及以上静默夹逼为 `6`（`<h6>`）。
- 组件不设置 `overflow` 或截断规则，长标题默认自然换行；需单行省略时由宿主透传 `truncate`。

---

## 6. 样式与主题契约

- 全部规则位于 [heading.css](../../assets/css/components/heading.css) 的 `@layer components` 中。
- 关键 `data-slot` 与属性钩子：`data-slot="heading"`、`data-size`、`data-level`。
- 关键 **Theme Token**：
  - 颜色：`--text-color-default`
  - 字号（小/中档）：`--text-xs`（`xs`）、`--text-sm`（`sm`）、`--text-base`（`md`）；`lg` 至 `4xl` 使用标准 `rem` 阶梯（`1.125rem` / `1.25rem` / `1.5rem` / `1.875rem` / `2.25rem`）
- 暗黑模式通过 `--text-color-default` 自动切换。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **大纲与视觉解耦**：`level` 控制 `<h1>`–`<h6>` 语义，`size` 独立控制视觉刻度并支持 `ComponentSize::TYPOGRAPHY` 全部 8 档。
- [ ] **零默认外边距**：`margin: 0` 将垂直节奏完全交给父布局与宿主工具类。
- [ ] **严格 `size` 校验**：非法 `size` 直接抛 `InvalidArgumentException`。

### 需要重点确认的潜在疑问 / 边界行为
1. **`level` 越界采用静默夹逼而非抛异常**：
   - **当前实现**：`level="0"` 会静默渲染为 `<h1>`，`level="9"` 静默渲染为 `<h6>`，不会抛出 `InvalidArgumentException`。
   - **待确认**：是否保持宽容夹逼策略，还是对非 `1..6` 的非法值抛异常以尽早暴露模板拼写错误？
2. **`data-level` 属性的样式用途**：
   - **当前实现**：Blade 输出了 `data-level="1..6"`，但 `heading.css` 仅依据 `data-size` 设置样式，未消费 `data-level`。
   - **待确认**：保留 `data-level` 作为宿主自定义样式与测试钩子是否符合预期？
