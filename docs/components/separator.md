# Separator（分隔线）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::separator>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子排版组件（支持无文本线条与水平带文字分隔线） |
| `@blaze` 策略 | `@blaze(fold: true, unsafe: ['slot'])` |
| Alpine 模块 | 无（纯服务端渲染） |
| 关键源码 | [separator.blade.php](../../resources/views/components/separator.blade.php) · [separator.css](../../assets/css/components/separator.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供水平或垂直方向的 `1px` 视觉分隔线，并在水平方向传入默认插槽内容时自动演变为两侧带延伸线条的文字分隔条（如登录页的“或使用以下方式登录”）。
- 区分纯装饰分隔（`decorative="true"`，输出 `role="none"`）与结构语义分隔（`decorative="false"`，输出 `role="separator"` 及垂直态 `aria-orientation="vertical"`）。
- 作为多个组合组件（如 `<x-ui::button-group.separator>`）的底层分隔线基础。

### 明确不负责（与宿主应用的边界）
- 不承担下拉菜单、选择器或工具栏内部的上下文联动隐藏（如搜索过滤后自动隐藏首尾冗余分隔线）：此类带过滤联动语义的分隔线归属 `<x-ui::select.separator>`、`<x-ui::menu.separator>`、`<x-ui::command.separator>` 等专用子组件。
- 不预设外边距（`margin`）：上下或左右留白完全由父布局 `gap` 或宿主工具类决定。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::separator>` | 通用水平/垂直分隔线，支持水平居中文字插槽与 `decorative` 无障碍切换 |
| `<x-ui::button-group.separator>` | 包装 `<x-ui::separator>` 并附加 `data-group-separator`，默认垂直方向并适配按钮组高度与边框色 |
| `<x-ui::select.separator>` / `<x-ui::menu.separator>` | 组合浮层内部专用分隔线，部分支持过滤后自动隐藏 |

---

## 2. 组合结构与插槽

- **根元素**：渲染 `<div>`（不使用 `<hr>`，以便统一承载水平、垂直与带插槽文字三种形态）。
- **条件子节点**：通过 `UiAttributes::hasSlotContent($slot)`（自动剥离 Livewire Blade Morph 注释标记后判空）检测是否存在有效插槽内容：
  - 空插槽：输出空 `<div data-slot="separator" ...></div>`。
  - 非空插槽：输出 `data-labeled` 并在内部包裹 `<span data-slot="separator-content">{{ $slot }}</span>`，两侧线条由 `::before` 与 `::after` 伪元素自动生成。
- **公开 Slot**：
  - `data-slot="separator"`（根节点）
  - `data-slot="separator-content"`（带文字分隔线的居中内容容器，仅插槽非空时输出）

### 典型用法示例
```blade
{{-- 水平纯装饰分隔线 --}}
<x-ui::separator />

{{-- 水平带文字分隔线 --}}
<x-ui::separator>或</x-ui::separator>

{{-- 垂直语义分隔线（用于 flex 行内工具栏） --}}
<div class="flex items-center gap-3">
    <span>概览</span>
    <x-ui::separator orientation="vertical" :decorative="false" />
    <span>设置</span>
</div>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `orientation` | `string` | `'horizontal'` | 仅严格匹配 `'vertical'` 时输出 `vertical`，其余静默回退为 `'horizontal'` | 分隔线方向（`horizontal` \| `vertical`） |
| `decorative` | `bool` | `true` | 按 PHP 布尔真值判断 | 为真时输出 `role="none"`（对辅助技术隐藏语义）；为假时输出 `role="separator"`（垂直时补 `aria-orientation="vertical"`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（线条厚度固定为 `1px`）。

### 属性透传规则
- 合并输出 `data-slot="separator"`、`data-orientation`、可选 `data-labeled`、`role` 与可选 `aria-orientation`；其余宿主属性（`class`、`data-group-separator`、`aria-*` 等）全部透传至根 `<div>`。

---

## 4. 数据流、状态机与核心交互

- **纯服务端渲染**：无 Alpine 模块、无客户端状态、无对外事件、不读取 **Field Context**。
- **Livewire Morph 注释兼容**：通过 `UiAttributes::hasSlotContent($slot)` 剥离 `<!--[if BLOCK]><![endif]-->` / `<!--[if ENDBLOCK]><![endif]-->` 标记后再判断插槽是否为空，避免在 Livewire 条件块包裹下误判为“带文字分隔线”（`data-labeled`）。
- **编译期折叠**：声明 `@blaze(fold: true, unsafe: ['slot'])`，无动态插槽时可在编译期折叠，存在动态插槽时安全回退运行期判空。

---

## 5. 无障碍与边界条件

### 键盘交互
- 非交互布局/语义元素，不参与 Tab 聚焦。

### ARIA 语义策略
- `decorative="true"`（默认）：输出 `role="none"`，避免在视觉排版密集的页面中向屏幕阅读器播报过多无意义的“分隔符”。
- `decorative="false"`：输出 `role="separator"`；当 `orientation="vertical"` 时自动补充 `aria-orientation="vertical"`（水平方向按 WAI-ARIA 规范为 `separator` 角色默认值，无需显式输出）。

### 关键边界场景
- **垂直分隔线高度依赖父容器**：`[data-slot='separator'][data-orientation='vertical']` 使用 `width: 1px; align-self: stretch; min-height: 1rem;`。在 Flex/Grid 容器中会自动拉伸至容器高度；若置于普通块级流中则保底显示 `1rem` 高度。
- **带文字分隔线仅支持水平方向**：`separator.css` 仅针对 `[data-orientation='horizontal'][data-labeled]` 定义了 Flex 布局与 `::before`/`::after` 线条；垂直方向传入插槽文本没有对应布局样式。

---

## 6. 样式与主题契约

- 全部规则位于 [separator.css](../../assets/css/components/separator.css) 的 `@layer components` 中。
- 关键 `data-slot` 与状态钩子：`data-slot="separator"`、`data-slot="separator-content"`、`data-orientation="horizontal|vertical"`、`data-labeled`。
- 关键 **Theme Token**：
  - 线条与文字颜色：`--border-color-default`、`--text-color-muted`
  - 带文字分隔线排版：`--text-xs`、`--text-xs--line-height`
- 暗黑模式通过上述语义 **Theme Token** 自动切换。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **装饰与语义分离**：默认 `decorative="true"` 输出 `role="none"`，需要结构化语义时切为 `:decorative="false"` 输出 `role="separator"`。
- [ ] **Livewire Morph 判空安全**：通过 `UiAttributes::hasSlotContent()` 过滤 Morph 注释，防止条件插槽误触发 `data-labeled`。
- [ ] **水平带文字自适应**：通过 `::before`/`::after` 伪元素自动平分两侧线条宽度。

### 需要重点确认的潜在疑问 / 边界行为
1. **垂直方向传入插槽内容时样式未定义**：
   - **当前实现**：`<x-ui::separator orientation="vertical">或</x-ui::separator>` 会输出 `data-labeled` 与 `<span>或</span>`，但 `separator.css` 仅实现了水平方向的 `[data-orientation='horizontal'][data-labeled]`，垂直方向仍停留在 `width: 1px` 导致文字溢出且无上下线条。
   - **待确认**：是明确约定“带文字仅支持水平方向”（或在 Blade 中对垂直方向忽略 `$hasContent`），还是需要补充垂直带文字样式？
2. **`decorative` 未经 `UiAttributes::resolveBool()` 解析**：
   - **当前实现**：`separator.blade.php` 直接判断 `$decorative ? 'none' : 'separator'`。若宿主误写字符串字面量 `decorative="false"`（漏写冒号 `:decorative="false"`），PHP 会将其判为真，仍输出 `role="none"`。
   - **待确认**：是否统一改用 `UiAttributes::resolveBool($decorative)`？
