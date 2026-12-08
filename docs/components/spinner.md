# Spinner（加载指示器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::spinner>` |
| 分类 | 反馈与状态指示 |
| 组件形态 | 单文件原子组件（非 **Composable Component**，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze`（因默认 `aria-label` 依赖运行期本地化翻译 `__('ui::ui.loading')`，不启用 `fold: true`） |
| Alpine 模块 | 无（纯内联 SVG + CSS `ui-spin` 旋转动画） |
| 关键源码 | [spinner.blade.php](../../resources/views/components/spinner.blade.php) · [spinner.css](../../assets/css/components/spinner.css) · [icon.css](../../assets/css/components/icon.css) · [base.css](../../assets/css/base.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供轻量的环形加载旋转 SVG 指示器，可用于独立加载反馈，或作为装饰性图标嵌入按钮、Toast、列表加载行等组件中。
- 内置无障碍语义切换：默认作为 `role="status"` 状态播报节点；传入 `decorative` 时转为 `aria-hidden="true"` 避免重复播报。

### 明确不负责（与宿主应用的边界）
- 不提供全屏/区域遮罩层或文案排版：遮罩与“加载中...”文字排布由 **Host Application** 自行组合。
- 不承载确定进度百分比语义。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::spinner>` | 紧凑环形加载指示器，表达不确定等待 |
| `<x-ui::progress>` | 水平线性进度条，支持确定百分比与不确定流动 |
| `<x-ui::skeleton>` | 模拟内容排版结构的骨架占位块 |

---

## 2. 组合结构与插槽

- **单节点根元素**：直接渲染 `<svg>`（`viewBox="0 0 24 24"`，`stroke="currentColor"`，`stroke-width="2"`），内部包含单条圆弧 `<path>`，无插槽、无子组件。
- **公开 Slot**：`data-slot="spinner"`（当被 `<x-ui::button loading>` 内部复用时，宿主按钮会覆写为 `data-slot="button-spinner"`）。

### 典型用法
```blade
{{-- 独立加载指示（默认 role="status" + 本地化 aria-label） --}}
<x-ui::spinner size="lg" status="info" />

{{-- 自定义播报文案 --}}
<x-ui::spinner label="正在拉取订单列表" />

{{-- 作为文字旁装饰图标，避免屏幕阅读器重复播报 --}}
<div class="inline-flex items-center gap-2">
    <x-ui::spinner size="sm" decorative />
    <span>同步中…</span>
</div>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制 SVG 宽高尺寸 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制语义色，不传时继承 `currentColor` |
| `label` | `?string` | `null` | 非 `decorative` 时使用；为 `null` 时回退 `__('ui::ui.loading')` | 屏幕阅读器 `aria-label` 文案 |
| `decorative` | `bool` | `false` | PHP 真值判断（见 §7 待确认点） | 为真时输出 `aria-hidden="true"` 并省略 `role` / `aria-label` |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，继承 `currentColor`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::MEDIA` — `xs` | `sm` | `md`（默认）| `lg` | `xl` | `2xl`（尺寸规则共享定义于 [icon.css](../../assets/css/components/icon.css)）。

### 属性透传规则
- 透传全部宿主属性（`class`、`wire:loading`、`wire:target`、`x-show`、`data-slot` 等）至 `<svg>`；宿主传入的 `stroke-width`、`aria-label` 等可覆盖默认值。

---

## 4. 数据流、状态机与核心交互

- **纯服务端渲染组件**：无客户端状态机与 Alpine 交互。
- **Livewire 4 协同**：可直接挂载 `wire:loading` / `wire:target` 控制显隐；也被 `<x-ui::button loading>` 内部复用（此时按钮传入 `data-slot="button-spinner"`、`size="sm"`、`decorative`）。
- **对外事件**：无。

---

## 5. 无障碍与边界条件

### ARIA 策略
- **`decorative` 为假（默认）**：输出 `role="status"` 与 `aria-label="{{ $label ?? __('ui::ui.loading') }}"`。
- **`decorative` 为真**：输出 `aria-hidden="true"`，不输出 `role` 与 `aria-label`，适用于外部容器已有文本或 `aria-busy` 说明的场景。

### 关键边界场景
- **减弱动态效果**：`base.css` 在 `@media (prefers-reduced-motion: reduce)` 下将 `[data-slot='spinner']` 与 `[data-slot='button-spinner']` 的旋转周期从 `0.8s` 放缓至 `1.6s`（保留旋转反馈但降低视觉刺激）。
- **Flex 容器防压缩**：默认声明 `flex-shrink: 0`，避免在窄容器中被挤压变形。

---

## 6. 样式与主题契约

- **公开 Slot**：`spinner`（共享样式兼容 `button-spinner`）。
- **关键 Theme Token**：
  - 尺寸：`--size-icon-{xs,sm,md,lg,xl,2xl}`（`md` 定义在 `spinner.css`，其余 5 档与 `icon` 共享定义在 `icon.css`）
  - 颜色：`--status-color`（未设 `status` 时回退 `currentColor`）
  - 动画：复用 `base.css` 中的 `@keyframes ui-spin`（`0.8s linear infinite`）
- **状态色隔离**：`base.css` 对 `[data-slot='spinner']:not([data-status])` 重置 `--status-*`，确保嵌套在带 `status` 的容器内时默认跟随 `currentColor` 而非被容器染色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **双无障碍模式**：独立使用默认输出 `role="status"` + 本地化 `aria-label`；作为装饰性图标可传 `decorative` 转为 `aria-hidden="true"`。
- [ ] **正交属性**：支持 `ComponentSize::MEDIA` 6 档尺寸与 `ComponentStatus::ALL` 5 种语义色板；不传 `status` 时继承 `currentColor`。
- [ ] **减弱动态效果适配**：`prefers-reduced-motion: reduce` 时减速至 `1.6s` 而非完全静止，保持“加载中”可识别性。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`decorative` Prop 未经 `UiAttributes::resolveBool()` 归一化**：
   - **当前实现**：`spinner.blade.php` 第 16 行直接执行 `$decorative ? ... : ...`。若宿主误用字符串字面量写法 `<x-ui::spinner decorative="false" />`（而非 `:decorative="false"`），非空字符串 `'false'` 在 PHP 中为真值，会导致意外隐藏无障碍语义。
   - **待确认**：是否应统一改用 `UiAttributes::resolveBool($decorative)`，与库内其他组件（如 `empty`、`toast` 等）的布尔 Prop 行为保持一致？
