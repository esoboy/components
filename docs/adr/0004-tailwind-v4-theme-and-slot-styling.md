# 基于 Tailwind CSS v4 `@theme`、`@layer components` 与 `Slot` 的无类名样式架构

组件模板不输出默认 CSS 类名，也不引入 `@apply` 或运行时类名合并工具（如 `tailwind-merge`）。所有默认样式写在 `@layer components` 中，仅通过 **Slot**（`[data-slot]`）、正交属性（`[data-variant]`、`[data-status]`、`[data-size]`）与 **State Attribute** 驱动；组件库对外交付未编译的 Tailwind CSS v4 样式源，由 **Host Application** 的 Tailwind v4 构建管线统一编译。

在 **Theme Token** 与变量分层上采用极简三层架构：
1. **全局主题令牌（`@theme default`）**：不与 Tailwind CSS v4 原生 `--spacing`、`--text-*`、`--radius-*`、`--container-*` 或标准 `z-10..z-50` 重复造轮子，仅定义 Tailwind 原生缺失的 3 组语义契约——**语义颜色**（跨属性 6 套色板核心与焦点色采用 `--color-*`，中性表面/文本/边框/描边环及色板柔和态与 `74%` WCAG AA 文字校准采用 `--background-color-*` / `--text-color-*` / `--border-color-*` / `--ring-color-*` 属性专属命名空间，并统一使用原生 CSS `light-dark()` 与 `oklab` 透明叠加）、**自适应明暗阴影**（`--shadow-{control|surface|floating|dialog}`）与**动效体系**（`--transition-duration-{fast|normal|slow}` 与 `--ease-ui`）；`@layer base` 绑定 `color-scheme` 与零特异度默认边框色，暗黑模式通过 `@variant dark` 跟随宿主策略，同时原生支持 `scheme-dark` / `scheme-light` 子树明暗切换。
2. **多态状态通道（`--status-*`）**：仅挂载在 `[data-status]` 元素上，与全局色板词根 1:1 镜像，并在嵌套中性控件处通过 `:not([data-status])` 重置隔离。
3. **组件作用域变量（`--{component}-{role}`）**：仅挂载在对应组件根 `[data-slot]` 上，不使用 `--_ui-*` 或 `--ui-*` 晦涩前缀。

## Considered Options

- **在 Blade 中拼装 Tailwind 工具类并用 `tailwind-merge` 去重**：带来持续的 PHP 运行时字符串解析开销，且模板可读性差、难以保持跨组件视觉一致性。
- **使用 `.ui-*` 或 BEM 类名前缀**：容易与宿主类名体系混淆，且无法利用语义数据属性与 Tailwind v4 的层叠机制自然协作。
- **全量将所有颜色与尺寸都平铺在自定义 `--color-*` / `--height-*` / `--radius-*` 中**：会产生 `border-border`、`text-primary-text` 结巴类名、`.text-control` 颜色与字号碰撞，且与 Tailwind v4 原生尺度体系重复割裂。

## Consequences

- **Host Application** 透传的任何 Tailwind 工具类都处于 `@layer utilities`，依据 CSS Cascade Layers 规范无条件覆盖 `@layer components` 的默认样式，零运行时开销。
- 宿主在业务页面中可直接使用零结巴语义类（如 `bg-canvas`、`bg-surface`、`bg-muted text-muted`、`border` / `border-subtle` / `border-strong`、`bg-primary text-on-primary`、`bg-warning-soft border-warning-soft text-warning`、`ring-focus`、`ring-invalid`）以及标准 Tailwind 原生尺寸（`h-6..9`、`px-2..3.5`、`text-xs`/`text-sm`、`rounded-md/lg/xl`、`max-w-xs..5xl`）。
- 宿主在 `@theme` 中覆写色板种子支持单色、`light-dark(light, dark)` 或传统 `.dark` 覆写三种方式，且修改 Tailwind 原生 `--spacing` / `--radius-*` / `--text-*` 时全库组件与宿主页面自动同步缩放。
