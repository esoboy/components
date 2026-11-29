# 基于 `@layer components`、`data-slot` 与 Tailwind v4 `@theme` 的无类名样式架构

组件模板本身不明写默认 `class`，样式源（`resources/css/`）完全零类名选择器（不使用 `.ui-*`、`.dark`、`.tableWrapper` 等类名）且禁用 `@apply`，也不引入 `tailwind-merge`。所有组件默认样式写在 `@layer components` 中，通过 `[data-slot]`、组件语义化 `[data-variant]`、`[data-size]`、五色 `[data-status]`（并在 `base.css` 对全部消费 `--ui-status-*` 的槽位做 `:not([data-status])` 隔离防泄漏）与状态属性（`[data-open]`、`[data-closed]`、`[data-disabled]`、`[data-invalid]`、`[data-loading]`、`[data-no-target]` 与工作流进度 `[data-state]`）驱动；宿主应用透传的任何 Tailwind 工具类位于 `@layer utilities`，依据 CSS Cascade Layers 规范无条件胜出且零 PHP 运行时开销。

主题变量直接基于 Tailwind CSS v4 `@theme default` 使用短语义分层命名，吸收 Arco Design 的视觉分层纪律与亮/暗独立色板校准，所有颜色源均收口于 `theme.css`，组件样式文件严禁硬编码绕过 `@theme` 的色值，使宿主既能无缝覆写主题也能在业务页面直接复用同一套工具类：

- **四维中性色层**：表面层级（`--color-background` → `--color-surface` → `--color-surface-subtle` → `--color-popover`）、文本层级（`--color-foreground` / `--color-foreground-secondary` / `--color-muted-foreground` / `--color-disabled-foreground`）、交互填充阶梯（`--color-fill-subtle` / `--color-fill` / `--color-fill-hover` / `--color-fill-strong`）与边框强弱阶梯（`--color-border-subtle` / `--color-border` / `--color-border-strong` / `--color-border-emphasis`），彻底消除组件层分散的 `color-mix` 临时补丁与重复语义别名。
- **主色与五组 8 角色状态色板**：主色保持克制中性并显式区分常规/悬浮/点击（`--color-primary` / `-hover` / `-active` / `-foreground`）；`neutral`、`info`、`success`、`warning`、`danger` 五个语义状态各自提供完整的 8 角色令牌组（基色、`-hover`、`-active`、`-foreground`、不透明浅底 `-subtle`、`-subtle-hover`、`-border`、高对比可读文字 `-text`），其中四个彩色状态按 Arco Design 亮/暗双色板独立校准并通过 WCAG AA 对比度校验。
- **遮罩、尺度与立体层级**：中性遮罩与媒体表面（`--color-overlay-subtle`、`--color-overlay`、`--color-media-backdrop`、`--color-media-foreground`）、控件高度（`--height-control-xs..lg`）、媒体与弹层尺寸、控件/标题字阶（`--text-control*` / `--text-title`）、圆角（`--radius-control*` / `--radius-panel` / `--radius-dialog` / `--radius-full`）、四级阴影（`--shadow-control` / `--shadow-panel` / `--shadow-popover` / `--shadow-dialog`）与动效令牌。

暗黑模式严格通过 `:root, :host { @variant dark { ... } }` 声明，不做任何 `.dark` 类名假设，切换策略（媒体查询、`.dark`、`[data-theme="dark"]` 等）完全交由宿主应用通过 `@custom-variant dark` 决定。对外仅交付单一未编译的 `dist/ui.css`，最终由宿主应用引入后随其 Tailwind v4 管线统一编译。
