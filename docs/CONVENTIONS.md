# Esoboy UI 2.2.0 开发与组件规范

所有新增或修改的组件必须同时满足本规范与 [GLOSSARY.md](../GLOSSARY.md)、[docs/adr/](adr/) 中的全部架构决策。

## 1. 目录与文件组织

| 路径 | 职责 |
| :--- | :--- |
| `src/UiServiceProvider.php` | 注册 `ui` 视图、`ui::field` 类组件、`lang` 语言包、`routes/assets.php` 编辑器成品路由与 `ui-assets` 发布项；禁止添加 Blade 编译正则注入或内部 Livewire 组件注册 |
| `src/View/Components/Field.php` | `<x-ui::field>` 作用域上下文类组件，维护线程内 `FieldContext` 渲染栈并在异常时自动回退 |
| `routes/assets.php` | 仅对外提供带内容哈希与 `immutable` 缓存头的 `dist/editor.css` 与 `dist/editor.js` 独立成品访问路由 |
| `src/Concerns/` | 可选的轻量 Livewire 4 业务无关辅助 Trait（如 `WithDataTable`，仅封装排序/每页条数/筛选计数与选择状态，不涉及 Eloquent 查询与内部组件注册） |
| `src/Support/` | 无状态值对象、属性构建器、`FieldContext` 作用域栈、校验错误解析、统一数据映射与图标检索 |
| `resources/views/components/` | 原子组件使用单文件（`badge.blade.php`），含子部件的组件使用目录（`card/index.blade.php` + `card/header.blade.php`）；严禁同一组件同时存在同名文件与同名目录 |
| `resources/views/partials/` | 组件间复用的内部 Blade 局部片段（如选择器触发器、时间滚轮列、树体、穿梭框面板、代码复制按钮与日历网格） |
| `resources/icons/catalog.php` | 由 `scripts/icons.js` 生成的 Lucide SVG 图标目录，随生产发版包交付 |
| `resources/boost/` | 随包分发的 Laravel Boost 核心指引（`guidelines/core.blade.php`）与按需技能（`skills/`） |
| `assets/css/theme.css` | Tailwind CSS v4 `@theme default` 分层语义令牌（表面/控件/提示/文本/填充/边框中性层、主色与五态统一的 6×8 基色→衍生角色色板、阴影/圆角/尺寸/排版/层级/动效）与 `@variant dark` 暗色令牌（仅开发源码，不入生产包） |
| `assets/css/base.css` | `@layer components` 共享状态角色映射（`[data-status]` → `--ui-status-*`）、共享浮层/触发器/芯片/空态基线、焦点/错误/表面环与动画关键帧（仅开发源码） |
| `assets/css/components/*.css` | 每个组件一份独立纯 CSS 源码，构建时拼接为单一 `dist/ui.css`（仅开发源码） |
| `assets/js/core/` | Alpine 插件共享基元（DOM、值与日期时间、画布导出、键盘导航、问卷步进校验、浮层、选择与搜索，仅开发源码） |
| `assets/js/components/` | 具体交互组件的 `Alpine.data` 模块，构建为单一零依赖 ESM `dist/ui.js`（仅开发源码） |
| `dist/` | 随仓库与生产发版包交付的预编译成品（`ui.css`、`ui.js`、`editor.css`、`editor.js`） |
| `editor/` | 独立富文本编辑器工作区（独立 `package.json`、源码、构建脚本与产物，不入生产包） |
| `scripts/release.js` | 将 Laravel 生产发版包所需文件装配至 `build/package/`，确保无关开发文件不入包 |
| `lang/cn/` & `lang/en/` | 仅维护中英双语，键名结构必须保持严格一致 |

## 2. 宿主语言环境与独立编辑器边界

### 2.1 语言环境职责

- **宿主应用负责选择语言**，并在首屏请求和后续 Livewire 请求中恢复应用语言环境；组件库只消费当前应用语言环境和翻译资源，不在组件内做跨请求 locale 持久化。
- 组件库随包仅提供 `cn` 与 `en` 两套翻译目录。宿主若使用 `zh` 或 `zh_CN`，由宿主自行决定语言映射与回退策略；审查与测试按此约定跳过语言标识目录差异与跨请求恢复。

### 2.2 独立编辑器边界

- Editor 的编辑区域、工具栏、菜单、内部 DOM、多语言词典与编辑器样式均由独立 `editor/` 目录下的纯 `@tiptap/core` 原生 Web Component 提供（仅使用 `@tiptap/core` 与显式逐个声明的 extensions，**禁止 `@tiptap/starter-kit` 与 React 依赖**）；编辑器的多语言资源维护于 `editor/src/locales/` 并随 `editor.js` 内置，由 `<esoboy-editor>` 自主决定语言（优先读取元素自身 `lang`，其次继承最近祖先 `[lang]` / `<html lang>`，再回退浏览器语言 `navigator.language` 与默认英文），**不得**在组件库 `lang/` 目录中管理或注入编辑器词条。
- 组件库 Blade / Livewire / Alpine / Tailwind 分工审查跳过 `editor/` 内部实现；组件库侧 `<x-ui::editor>` 仅提供薄 Blade 封装，并将 `editor/dist/editor.{css,js}` 成品纳入 `dist/` 由 `EditorAssets` 与 Livewire `@assets`（`data-navigate-once`）按需只引入一次，验收范围聚焦其公开表单接口、单次资源引入与事件桥接：Livewire `wire:model*`/`x-modelable` 值绑定、HTML/Markdown 序列化、`<x-ui::field>` 错误态与问卷步进必填检查、可选显式 `lang`/`placeholder`/无障碍属性透传以及上传/媒体库事件传递。

## 3. 正交属性契约

### 3.1 `size`（尺寸刻度）

全库采用同一套有序刻度词表，**不使用 `default`、`base`、`normal` 作为尺寸名**，默认值为 `md`（`AlertDialog` 与 `Sheet` 弹层默认 `sm`）；`ButtonGroup` 与 `Drawer` 不接收 `size` 属性（按钮组尺寸作用于子级 `Button`）：

| 预设常量 | 允许档位 | 适用组件族 |
| :--- | :--- | :--- |
| `ComponentSize::CONTROL` | `xs`, `sm`, `md`, `lg` | `Input`, `Textarea`, `Select`, `Combobox`, `DatePicker`, `FileUpload`, `Checkbox`, `Switch`, `Badge`, `Tabs`, `Steps`, `Pagination`, `DataTable`, `Progress` 等表单与基础控件 |
| `ComponentSize::BUTTON` | `xs`, `sm`, `md`, `lg`, `icon-xs`, `icon-sm`, `icon`, `icon-lg` | `Button`, `Toggle`, `ToggleGroup` |
| `ComponentSize::MEDIA` | `xs`, `sm`, `md`, `lg`, `xl`, `2xl` | `Icon`, `Avatar`, `Spinner`, `QrCode` |
| `ComponentSize::CONTAINER` | `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `full` | `Dialog`, `AlertDialog`, `Sheet` 等容器与弹层 |
| `ComponentSize::TYPOGRAPHY` | `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl`, `4xl` | `Heading`, `Text`, `Statistic` |

个别有特殊档位需求的组件可从全局阶梯（`2xs` ~ `4xl`、`full`、`icon-*`）中传入自定义允许列表，但不得发明阶梯之外的尺寸名。非尺寸刻度语义不得复用 `size`（如 `Attachment` 使用 `file-size` 表示文件体积）。

### 3.2 `variant`、`status` 与 `state`

- **`variant`**（组件功能变体）：按组件自身变体功能语义化命名，同类功能跨组件保持统一命名，且严禁承载语义颜色（`ComponentVariant::FORBIDDEN` 拒绝 `destructive`、`danger`、`error`、`success`、`warning`、`info`）。常见统一命名族包括：
  - 表面控件（`Button`、`Badge`、`Alert`、`Toast`、`Bubble`、`Marker`、`Item`、`Toggle`、`ToggleGroup`）：从共享表面集合 `default` | `secondary` | `outline` | `ghost` | `link` 中选取子集；
  - 导航/容器布局变体：`Tabs.List` 使用 `default` | `line`，`Sidebar` 使用 `sidebar` | `floating` | `inset`；
  - 媒体与字段语义变体：`Empty.Media` 使用 `default` | `icon`，`Item.Media` 使用 `default` | `icon` | `image`，`Field.Legend` 使用 `default` | `label`。
- **`status`**（纯语义色）：`null` | `neutral` | `info` | `success` | `warning` | `danger`。可与任意 `variant` 自由组合；`Toggle`、`ToggleGroup`、`Item` 不接收 `status`。
- **`state`**（工作流进度/执行状态）：如 `Steps.Item`（`complete` | `current` | `error` | `upcoming`）与 `Trace`（`pending` | `running` | `completed` | `error`）输出 `data-state`，避免与全局 `[data-status]` 语义色板冲突。

### 3.3 通用行为属性

- **链接跳转**：统一使用原生 `href`，Blade 切换渲染 `<a>`，自动透传 `wire:navigate`、`target`、`rel`。
- **统一 Trigger 与关闭包装布局**：全库所有组件 trigger 与弹层关闭/动作包装器（`dialog.close`、`drawer.close`、`sheet.close`、`popover.close`、`alert-dialog.action/cancel`、`toast.close`）统一采用 `<div>` 容器布局（不使用 `<button>` 或 `<span>`），实际内部交互元素与数量由宿主应用决定；纯容器型 trigger/关闭包装器不附加默认样式（仅作为组件内部结构部位需要自身定位或外观时才为容器本身声明样式，严禁将样式穿透作用到包装器内部的宿主子组件）；选择器与日期时间控件支持可选 `<x-slot:trigger>`，内置清除动作使用独立可键盘聚焦 `<button type="button" data-slot="select-clear">`（禁止附加 `tabindex="-1"`）。
- **按钮 Loading**：显式传入 `loading` 开启；支持静态 `:loading="true"`、Livewire 动作（`wire:click` 自动联动 `wire:loading.attr="disabled"` / `wire:target`，`<form wire:submit>` 通过 `uiButtonLoading` 监听表单 `data-loading`）以及表单提交防重复点击。
- **纯 Livewire 4 表单与 Field 上下文**：本库表单与 `<x-ui::field>` 面向 Livewire 4 表单设计，不再维护传统原生 HTML `<form>` 提交所需的隐藏 `<input type="hidden">`、`old()` 回显或表单 `submit`/`reset` 拦截。全部表单控件（含 `Toggle`、`ToggleGroup`、`FileUpload`、`Editor` 与各类复合控件）统一通过原生 `wire:model*` 或 Alpine `x-modelable` 同步值，并在值变更时统一向外派发 `change` 事件（内部子输入隔离 `x-on:change.stop` 防止误冒泡，不额外定义 `ui-change`）；表单校验与重置交由 Livewire `$this->validate()`、`$errors` 与 `$this->reset()` 驱动；仅通过轻量 `bindStepValidation()` 为 `<x-ui::questionnaire>` 分步向导提供步进必填校验。`<x-ui::field>` 由类组件 `Field` 维护作用域 `FieldContext` 渲染栈，所有表单控件通过 `UiAttributes::control()` 自动从 `FieldContext::current()` 继承 `id`、`name`、`invalid`、`describedBy`、`errorBag`、`disabled`、`required`（彻底杜绝外层非 Field 组件 `@aware` 泄露），并按 `error-key` → `name` → `wire:model` → `fieldName` 检测 Laravel `$errors`，自动输出 `data-invalid` 与 `aria-invalid="true"`（可被显式 `:invalid` 覆盖）。匿名 `<x-ui::field>` 不生成重复 `id="ui-field"`，`FieldContext::finalizeSlot()` 自动剥离未渲染的悬空 `aria-describedby` 引用。
- **Laravel 原生能力与 Prop 统一**：
  - `Pagination` 与 `DataTable` 底栏（`<x-ui::data-table.footer>` 及其子组件 `count`、`page-rows`、`pagination`）直接接收 `paginate()` / `simplePaginate()` / `cursorPaginate()` 返回的分页器对象；`DataTable` 采用纯 Livewire 4 服务端排序与筛选、纯客户端列显隐以及独立选择列 + 悬浮批量操作栏，并可选配合 `Esoboy\Ui\Concerns\WithDataTable` Trait 减少样板代码。
  - `Toast` 提供 PHP 侧 `Toast::to($this)`（Livewire 4 事件）与 `Toast::success/dismiss/clear`（Session Flash）双通道唤醒与关闭。
  - `QrCode` 基于 `bacon/bacon-qr-code` 服务端生成 SVG；`RichText` 与 `Editor` 坚持零服务端内容处理职责。
  - `MediaPreview` 接受结构化 `:items`（或 `src`），并在 Blade 服务端按文件类型直接渲染 `<img>`/`<video>`/`<audio>` 节点，不将 PHP 文件列表传给 Alpine 判断。
  - 树形/选项结构化组件统一 `:options`（不使用 `:nodes`），时间组件统一 `with-seconds`（不使用 `seconds`）。
- **弹层与 Livewire Morph 保护**：所有 `<dialog>` 壳层在根标签声明 `wire:ignore.self` 以避免 Livewire Morph 剥离原生 `open` 属性（内部内容正常 Morph）；所有 `[popover][data-slot]` 依赖 `base.css` 重置浏览器居中 UA 样式，并统一由 `assets/js/core/anchor.js` 的模块级单例调度器（供 `uiPopover` 读取 `data-side` / `data-align` / `data-offset` / `data-anchor` 与独立 Alpine 插件指令 `x-ui-anchor` 共享）按需基于视口坐标计算 Top Layer `position: fixed` 位置（含自动翻转、视口边缘平移、RTL 对齐与单帧 rAF 读写批处理），既避免 `@alpinejs/anchor` 底层 Floating UI 将带 `container-type` / `transform` / `filter` / `backdrop-filter` / `contain` 的祖先误判为 Top Layer 包含块而偏移，又保证关闭态 **0 滚动/缩放监听、0 `ResizeObserver`、0 `IntersectionObserver`**；手动浮层（`Tooltip` / `HoverCard`）通过 `overlay.js` 共享单一 `window` Escape 监听，禁止在高频重复弹层模板上静态挂载 `.window` 监听。
- **无全局配置文件**：不提供 `config/ui.php`。

## 4. Blade、CSS 与 Alpine 编写红线

1. **Blade**：
   - 无状态/不依赖运行时状态的原子组件标注 `@blaze(fold: true)`（透传 `$attributes` 给另一个 `<x-ui::*>` 的薄封装不得无 `@props` 标注 `fold: true`），依赖 `$errors`/`__()`/`@aware`/`FieldContext` 的纯 Blade 组件标注 `@blaze`。
   - 严禁在组件自身输出默认 `class="..."`；使用 `UiAttributes` 统一输出 `data-slot` 与规范化 `data-*` 属性，并直接合并透传 `$attributes`。
   - 结构性属性（`href`、`loading`、`clearable`、`disabled`）以及基于 PHP 数据的元素类型选择（如 `MediaPreview` 区分 `<img>`/`<video>`/`<audio>`）必须在 Blade 中直接控制 DOM 渲染，不得用 CSS `display: none` 或将 PHP 列表下发给 Alpine 做类型分支。
2. **CSS**：
   - 所有主题变量定义与暗黑覆盖均置于 `@layer theme`（`@theme default` + `@layer theme { :root, :host { @variant dark { ... } } }`）；`color-scheme` 等基础文档属性置于 `@layer base`。
   - 所有组件样式写入 `@layer components`，选择器仅以 `[data-slot="..."]` 及 `data-*` / ARIA / 原生伪类编写；`assets/css/` 内**零类名选择器**（严禁 `.ui-*`、`.dark`、`.tableWrapper` 等类名），严禁 `@apply`。
   - 严禁在 `theme.css` 之外硬编码色值（`#hex`、`rgb()`、`hsl()`、`white`/`black`）或绕过 `@theme` 的圆角；中性填充、表单控件表面、提示表面、边框、禁用态、遮罩与主色/状态色统一消费语义分层令牌（`--color-surface*`、`--color-control*`、`--color-tooltip*`、`--color-foreground*`、`--color-fill*`、`--color-border*`、`--color-overlay*`、`--color-media-*`、`--color-primary*`、`--ui-status-*`），禁止用零散的 `color-mix` 或重复 `@variant dark` 拼凑暗黑输入底色/错误边框或半透明实心按钮悬浮态。
   - 暗黑适配仅使用 `@variant dark`；二元开合态统一使用 `data-open`/`data-closed`，无目标态使用语义属性 `data-no-target`（禁止 `[style*='display:none']` 探测）；所有消费 `--ui-status-*` 的槽位必须在 `base.css` 纳入 `:not([data-status])` 隔离重置。
3. **Alpine**：
   - 所有逻辑集中管理于 `assets/js/`，禁止在 Blade 中编写大段内联 `x-data` 函数体。
   - 严禁在 `dist/ui.js` 引入任何第三方 npm 依赖。
   - `CodeBlock` 仅作块级代码展示与复制，不做多语言语法高亮；`Carousel` 使用原生 CSS `scroll-snap` + 轻量 Alpine 实现，不依赖 `embla-carousel`。

## 5. 验收清单（每批组件合入前必须通过）

- `npm run build` & `npm run release`：`dist/ui.css`、`dist/ui.js`（0 外部依赖）、Lucide 图标目录与纯净 Laravel 生产发版包 `build/package/`（`composer --working-dir=build/package validate --strict`）构建通过。
- `npm test` & `npm run format:check`：Tailwind v4 编译验证（含 `.dark` 与 `[data-theme="dark"]` 两种暗色策略）、无类名选择器/无 `@apply`/无非主题硬编码色值审计、发版包白名单校验、Alpine 单测与 Prettier 格式通过。
- `vendor/bin/pint --test` & `composer analyse`（Larastan Level 8）：0 错误。
- `composer test`（Pest PHP）：覆盖 Blade 渲染、`@blaze` 兼容、Livewire 4 `wire:model` 联动、`$errors` 自动标红、`variant`/`status`/`state` 契约与 `cn`/`en` 双语。
- 交互组件补充 Playwright 真实浏览器验收（键盘导航、焦点管理、无障碍属性、暗黑模式切换、0 Console 报错）。
