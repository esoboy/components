# Kbd（键盘按键）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::kbd>`（子组件：`.group`） |
| 分类 | 基础动作与排版 |
| 组件形态 | **Composable Component**（轻量纯展示排版组件，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件与 `.group` 均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染） |
| 关键源码 | [kbd/index.blade.php](../../resources/views/components/kbd/index.blade.php) · [kbd/group.blade.php](../../resources/views/components/kbd/group.blade.php) · [kbd.css](../../assets/css/components/kbd.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 封装语义 HTML `<kbd>` 元素，用于在工具提示、命令面板、菜单项或文档说明中以统一键帽视觉呈现单个按键符号或按键组合（通过 `<x-ui::kbd.group>` 拼接）。
- 内置对 `<x-ui::tooltip>` 浮层内容的反色自适应规则，确保快捷键提示在深色提示气泡中仍保持清晰对比度。

### 明确不负责（与宿主应用的边界）
- 不监听或注册任何全局键盘快捷键：快捷键事件绑定归属 **Host Application**（如 Alpine `x-on:keydown.window`）或 `<x-ui::command>` 等交互容器。
- 不自动根据操作系统（macOS / Windows）转换 `⌘` 与 `Ctrl` 符号：键名文本或图标完全由宿主在默认插槽中提供。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::kbd>` | 键盘按键/快捷键的语义展示键帽（`<kbd>`） |
| `<x-ui::badge>` | 状态、分类或计数胶囊标签（`<span>` / `<a>`） |
| `<x-ui::marker>` | 正文内联高亮或引用标注（`<mark>` / `<a>`） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::kbd>` | `<kbd>` | `kbd` | 单个按键键帽容器，支持文本、符号或 `<x-ui::icon>` |
| `<x-ui::kbd.group>` | `<kbd>` | `kbd-group` | 复合快捷键外层容器，横向弹性排列多个 `<x-ui::kbd>` 及连接符（`gap: 0.25rem`） |

### 典型组合结构
```blade
{{-- 单个按键 --}}
<x-ui::kbd>Esc</x-ui::kbd>

{{-- 复合快捷键 --}}
<x-ui::kbd.group>
    <x-ui::kbd>⌘</x-ui::kbd>
    <x-ui::kbd>K</x-ui::kbd>
</x-ui::kbd.group>

{{-- 配合 Tooltip 自动反色 --}}
<x-ui::tooltip>
    <x-slot:trigger>
        <x-ui::button variant="outline" size="icon-sm" aria-label="搜索">
            <x-ui::icon name="search" />
        </x-ui::button>
    </x-slot:trigger>
    搜索 <x-ui::kbd>⌘K</x-ui::kbd>
</x-ui::tooltip>
```

---

## 3. Props 与正交契约

### Props 清单
- `<x-ui::kbd>` 与 `<x-ui::kbd.group>` 均无自定义 Props，仅接收默认插槽 `{{ $slot }}` 与透传 `$attributes`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（固定紧凑高度 `1.25rem`、最小宽度 `1.25rem` 与 `--text-xs` 字号）。

### 属性透传规则
- `<x-ui::kbd>` 合并 `data-slot="kbd"` 后透传全部宿主属性（`class`、`aria-label`、`title`、`data-*` 等）。
- `<x-ui::kbd.group>` 合并 `data-slot="kbd-group"` 后透传全部宿主属性。

---

## 4. 数据流、状态机与核心交互

- **纯静态展示组件**：无 Alpine 模块、无客户端状态、无对外事件、不读取 **Field Context**。
- **编译期折叠**：根组件与 `.group` 均声明 `@blaze(fold: true)`，纯静态键帽在编译期直接折叠为原生 `<kbd>` HTML。

---

## 5. 无障碍与边界条件

### 键盘与辅助技术
- 遵循 HTML Living Standard 的 `<kbd>` 嵌套语义：外层 `<kbd data-slot="kbd-group">` 表示组合输入动作，内层 `<kbd data-slot="kbd">` 表示单个物理按键。
- 当插槽内使用图形符号（如 `⌘`、`⌥`、`⇧`）或图标时，建议由 **Host Application** 在需要精确朗读的场景补充 `aria-label` 或屏幕阅读器辅助文本。

### 禁用态与关键边界场景
- 键帽默认设置 `user-select: none; pointer-events: none;`，避免在按钮或菜单项内部拦截点击或产生误选文本。
- 内部 `svg` 自动缩放为 `--spacing (size-3)` 并禁用压缩（`flex-shrink: 0`）。

---

## 6. 样式与主题契约

- 全部规则位于 [kbd.css](../../assets/css/components/kbd.css) 的 `@layer components` 中。
- 关键 `data-slot` 钩子：`data-slot="kbd"`、`data-slot="kbd-group"`。
- 关键 **Theme Token**：
  - 表面与文字：`--background-color-muted`、`--text-color-secondary`、`--radius-sm`
  - 排版与图标：`--font-sans`（回退 `ui-sans-serif, system-ui, sans-serif`）、`--text-xs`、`--spacing (size-3)`
  - Tooltip 上下文适配：`[data-slot='tooltip-content'] [data-slot='kbd']` 自动切换为 `color-mix(in oklab, var(--text-color-tooltip) 16%, transparent)` 背景与 `var(--text-color-tooltip)` 前景色。
- 暗黑模式通过上述语义 **Theme Token** 自动适配。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **语义嵌套**：`<x-ui::kbd.group>` 与 `<x-ui::kbd>` 均渲染原生 `<kbd>`，符合 HTML 复合按键规范。
- [ ] **Tooltip 对比度自适应**：放入 `<x-ui::tooltip>` 时自动采用 `--text-color-tooltip` 半透明混色，无需宿主额外覆写。
- [ ] **无边框扁平键帽**：采用 `--background-color-muted` 柔底与无衬线字体，视觉轻量不喧宾夺主。

### 需要重点确认的潜在疑问 / 边界行为
1. **字体族采用 `--font-sans` 而非等宽字体（`--font-mono`）**：
   - **当前实现**：`[data-slot='kbd']` 显式声明 `font-family: var(--font-sans, ui-sans-serif, system-ui, sans-serif)`，避免浏览器 UA 默认将 `<kbd>` 渲染为偏窄的等宽字体。
   - **待确认**：全库快捷键统一使用无衬线字体是否符合设计语言？
2. **反色适配仅覆盖 `tooltip-content`，未覆盖主色实心按钮内部**：
   - **当前实现**：仅存在 `[data-slot='tooltip-content'] [data-slot='kbd']` 上下文规则；若将 `<x-ui::kbd>` 放入默认实心 `<x-ui::button>`（`variant="default"`）内，键帽会继续使用 `--background-color-muted` 浅底，在深色主按钮上可能对比度突兀。
   - **待确认**：是否有在实心按钮内部放置 `<x-ui::kbd>` 的场景需要补充适配，还是由宿主用工具类按需覆写？
