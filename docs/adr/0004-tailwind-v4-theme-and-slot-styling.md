# 基于 Tailwind CSS v4 `@theme`、`@layer components` 与 `Slot` 的无类名样式架构

组件模板不输出默认 CSS 类名，也不引入 `@apply` 或运行时类名合并工具（如 `tailwind-merge`）。所有默认样式写在 `@layer components` 中，仅通过 **Slot**（`[data-slot]`）、正交属性（`[data-variant]`、`[data-status]`、`[data-size]`）与 **State Attribute** 驱动；设计变量统一通过 Tailwind CSS v4 `@theme` 声明为 **Theme Token**，暗黑模式通过 `@variant dark` 声明而不假设特定类名策略。组件库对外交付未编译的 Tailwind CSS v4 样式源，由 **Host Application** 的 Tailwind v4 构建管线统一编译。

## Considered Options

- **在 Blade 中拼装 Tailwind 工具类并用 `tailwind-merge` 去重**：带来持续的 PHP 运行时字符串解析开销，且模板可读性差、难以保持跨组件视觉一致性。
- **使用 `.ui-*` 或 BEM 类名前缀**：容易与宿主类名体系混淆，且无法利用语义数据属性与 Tailwind v4 的层叠机制自然协作。

## Consequences

- **Host Application** 透传的任何 Tailwind 工具类都处于 `@layer utilities`，依据 CSS Cascade Layers 规范无条件覆盖 `@layer components` 的默认样式，零运行时开销。
- 宿主只需覆写 `@theme` 中的 **Theme Token** 即可全局定制主题，且在业务页面中直接复用同一套语义工具类。
