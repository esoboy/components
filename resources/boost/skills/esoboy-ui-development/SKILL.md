---
name: esoboy-ui-development
description: "在使用 esoboy/ui 2.0+ 的 Laravel 13 与 Livewire 4 项目中编写或修改 x-ui:: Blade 组件，包括 Livewire 表单绑定、Toast 通知、DataTable、FileUpload、MediaPreview、Laravel 分页、弹层与独立 Tiptap 编辑器。"
license: MIT
metadata:
  author: esoboy
---

# Esoboy UI 2.1

使用公共 Blade 标签 `<x-ui::组件名>`，子部件写作 `<x-ui::组件名.部件名>`。按组件名查找可运行示例：[组件示例](references/components.md)。

需要核对具体 prop、slot 或默认值时，直接查看已安装包目录 `vendor/esoboy/ui/resources/views/components/` 中对应的 `.blade.php` 文件，以及 `vendor/esoboy/ui/src/Support/` 下的辅助类。本包无 `config/ui.php`，且不注册任何内部 Livewire 组件。

## 接入宿主（Host Application）

### CSS（Tailwind CSS v4）

在宿主的 `resources/css/app.css` 中导入样式源，并按宿主策略声明暗黑变体：

```css
@import 'tailwindcss';
@import '../../vendor/esoboy/ui/dist/ui.css';

/* 任选宿主的暗色策略（也支持 [data-theme="dark"] 或默认系统媒体查询） */
@custom-variant dark (&:where(.dark, .dark *));
```

- 全部组件默认样式均位于 `@layer components`，完全零类名选择器（无 `.ui-*`、无 `.dark` 假设、无 `@apply`），通过 `[data-slot="..."]` 与 `data-*` 状态属性驱动。
- 直接在组件标签上传递 Tailwind 工具类（`class="..."`）即可按 CSS 层叠顺序稳定覆盖默认样式，无需 `tailwind-merge`。
- 主题定制直接在宿主 `@theme` 中覆盖极简 3 组语义令牌（原生 `light-dark()` + `oklab` 透明叠加，无需写重复暗色块且自动支持 `scheme-dark` / `scheme-light` 局部明暗子树）：
  - **属性专属中性色（方案 B）**：海拔背景 `--background-color-{canvas|surface-sunken|surface|floating|field|muted-subtle|muted|muted-hover|muted-strong|tooltip|overlay-subtle|overlay|media}`（→ `bg-canvas` / `bg-surface` / `bg-muted` 等）、文本层级 `--text-color-{default|secondary|muted|disabled|tooltip|media}`（→ `text-default` / `text-muted` 等，与 `bg-muted` 互不冲突）、边框与描边环 `--border-color-{subtle|default|strong|emphasis}` + `--ring-color-{default|focus|invalid}`（`@layer base` 已绑定默认边框色，裸写 `border` / `divide-y` 即生效）。
  - **跨属性语义色板与焦点（方案 A + B 精准校准）**：6 套色板（`primary` / `classic` / `info` / `success` / `warning` / `danger`）共享 4+4 模型——`--color-{p}`、`--color-on-{p}`、`--color-{p}-hover`、`--color-{p}-active` 与焦点色 `--color-focus`，搭配透明叠加柔和底/边框 `--background-color-{p}-soft[-hover]`、`--border-color-{p}-soft` 与 WCAG AA `74%` 校准文字 `--text-color-{p}`（直接使用 `bg-primary text-on-primary`、`bg-warning-soft border-warning-soft text-warning`）。
  - **阴影与动效**：自适应明暗阴影 `--shadow-{control|surface|floating|dialog}`，以及 `--transition-duration-{fast|normal|slow}` 与 `--ease-ui`（→ `duration-fast` / `ease-ui`，并自动对齐默认 `transition` 与 `prefers-reduced-motion`）。
- **零自定义尺寸/圆角/层级变量（100% 复用 Tailwind 原生尺度）**：控件 `xs/sm/md/lg` 分别对应原生 `h-6/7/8/9`、`px-2/2.5/3/3.5`、`text-xs`（`xs`/`sm`）与 `text-sm`（`md`/`lg`）、`rounded-md`（`xs`/`sm`）与 `rounded-lg`（`md`/`lg`）、内置图标 `size-3/3.5/4/4`；卡片与弹窗使用 `rounded-xl`，弹窗 `xs..2xl` 对应 `max-w-xs/sm/md/xl/3xl/5xl`，侧边栏默认 `w-64`/`w-12`，非 Top-Layer 层级使用标准 `z-10..z-50`。

### JS（零依赖 Alpine 插件）

在宿主入口 `resources/js/app.js` 中导入零依赖 ESM 成品 `dist/ui.js`（无需任何 Blade `@uiScript` 指令）：

```js
import '../../vendor/esoboy/ui/dist/ui.js'
```

`dist/ui.js` 在 `alpine:init`（或已存在的 `window.Alpine`）上自动幂等注册全部 `Alpine.data` 模块。也可按需手动注册：

```js
import ui from '../../vendor/esoboy/ui/dist/ui.js'
Alpine.plugin(ui)
```

### 按需独立资源（Editor / Cropper / Signature / Tour）

`<x-ui::editor>`、`<x-ui::cropper>`、`<x-ui::signature>` 与 `<x-ui::tour>` 使用 Livewire 4 `@assets`（`type="module"` + `data-navigate-once`）通过 `UiAssets` 内置内容哈希路由按需加载独立包（`dist/editor.css`、`dist/editor.js`、编辑器 ESM 分块与 `dist/chunks/*.js`），不占用核心 `dist/ui.js` 体积；如需静态托管至 `public/vendor/esoboy/ui/`，执行 `php artisan vendor:publish --tag=ui-assets`。弹层定位完全使用浏览器原生 CSS Anchor Positioning（零 JS scroll/resize 监听器）。

## 正交属性契约

### `variant`（组件功能变体）、`status`（纯语义色）与 `state`（工作流状态）

- **`variant`**：按具体组件的变体功能进行语义化命名，具备同类功能的组件保持统一命名，且**严禁**传入语义状态色词（拒绝 `destructive`、`danger`、`error`、`success`、`warning`、`info`）：
  - 表面控件（`button`、`badge`、`alert`、`toast`、`bubble`、`marker`、`item`、`toggle`、`toggle-group`）：从共享表面集合 `default` | `secondary` | `outline` | `ghost` | `link` 中选取子集；
  - 布局与导航变体：`tabs.list` 使用 `default` | `line`，`sidebar` 使用 `sidebar` | `floating` | `inset`；
  - 媒体与字段变体：`empty.media` 使用 `default` | `icon`，`item.media` 使用 `default` | `icon` | `image`，`field.legend` 使用 `default` | `label`。
- **`status`**：固定为 `classic` | `info` | `success` | `warning` | `danger` 五种，与 `variant` 正交组合，例如删除按钮写作 `<x-ui::button variant="outline" status="danger">删除</x-ui::button>`；`toggle`、`toggle-group`、`item` 不接收 `status` 属性。
- **`state`**：工作流进度与执行态专用属性，输出 `data-state`，避免占用 `status`：
  - `steps.item`：`state="complete|current|error|upcoming"`（留空时由父容器 `current` 自动推算）；
  - `trace.line` / `trace.step`：`state="pending|running|completed|error"`。

### `size`（统一尺寸刻度）

全库禁用 `default`、`base`、`normal` 作为尺寸值，默认值为 `md`（`alert-dialog.content` 与 `sheet.content` 默认 `sm`）；`button-group` 与 `drawer.content` 不接收 `size` 属性（按钮组尺寸写在子级 `<x-ui::button>` 上）：

| 组件族 | 允许档位 | 典型组件 |
| --- | --- | --- |
| 表单与基础控件 (`CONTROL`) | `xs`, `sm`, `md`, `lg` | `input`, `textarea`, `select`, `combobox`, `date-picker`, `file-upload`, `checkbox`, `switch`, `badge`, `tabs`, `steps`, `pagination`, `data-table`, `progress` |
| 按钮 (`BUTTON`) | `xs`, `sm`, `md`, `lg`, `icon-xs`, `icon-sm`, `icon`, `icon-lg` | `button`, `toggle`, `toggle-group` |
| 媒体 (`MEDIA`) | `xs`, `sm`, `md`, `lg`, `xl`, `2xl` | `icon`, `avatar`, `spinner`, `qr-code` |
| 容器与弹层 (`CONTAINER`) | `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `full` | `dialog.content`, `alert-dialog.content`, `sheet.content` |
| 排版 (`TYPOGRAPHY`) | `xs`, `sm`, `md`, `lg`, `xl`, `2xl`, `3xl`, `4xl` | `heading`, `text`, `statistic` |

非尺寸语义不得复用 `size`（例如 `attachment` 使用 `file-size`）。

### 链接与加载态

- 需要导航跳转的交互组件统一传原生 `href`（Blade 切换渲染 `<a>`，透传 `wire:navigate`、`target`、`rel`）。
- `<x-ui::button loading>` 支持静态 `:loading="true"`、Livewire 动作（`wire:click` 自动联动 `wire:loading.attr="disabled"` / `wire:target`，`<form wire:submit>` 通过 `uiButtonLoading` 监听表单 `data-loading`）以及表单提交防重复点击。

## Livewire 4 表单控件与 Field 上下文

```blade
<form wire:submit="save">
    <x-ui::field name="role" required>
        <x-ui::field.label>角色</x-ui::field.label>
        <x-ui::select wire:model="role" clearable>
            <x-ui::select.option value="admin">管理员</x-ui::select.option>
            <x-ui::select.option value="editor">编辑</x-ui::select.option>
        </x-ui::select>
        <x-ui::field.description>决定后台菜单可见范围</x-ui::field.description>
        <x-ui::field.error />
    </x-ui::field>

    <x-ui::button type="submit" loading>保存</x-ui::button>
</form>
```

- **纯 Livewire 4 表单模型与统一 `change` 事件**：`<x-ui::field>` 与全部表单控件（含 `radio-group`、`toggle`、`toggle-group`、`file-upload`、`editor` 与全部复合控件）专为 Livewire 4 表单设计，统一通过 `wire:model` / `wire:model.live` / `wire:model.live.blur`（复合控件内部经 Alpine `x-modelable` 与复合失焦聚合）双向绑定，值变更时统一向外派发 `change` 事件（使用 `x-on:change` 监听，内部子输入框已隔离不冒泡泄露）；表单提交、校验与重置完全交由 Livewire `$this->validate()`、`$errors` 与 `$this->reset()` 驱动，不渲染原生 HTTP 提交隐藏域 `<input type="hidden">`，也不使用 `old()` 回显或拦截原生表单 `submit`/`reset`。
- **Field 作用域上下文（`FieldContext` 栈）**：`<x-ui::field name="..." required disabled>` 通过作用域栈自动向内部 `field.label`、`field.description`、`field.error` 及所有表单控件透传 `id`、`name`、`errorKey`、`errorBag`、`invalid`、`disabled`、`required` 与 `aria-describedby`（不会因外层非 Field 组件属性发生泄露），按 `error-key` → `name` → `wire:model` → `fieldName` 自动检测 Laravel `$errors` 输出 `data-invalid` 与 `aria-invalid="true"`。未指定 `id`/`name`/`errorKey` 的匿名 Field 不会生成重复 DOM ID，未渲染的描述/错误槽自动从 `aria-describedby` 中剥离。
- `<x-ui::questionnaire>` 在前进时检查当前步骤的复合控件和原生控件，并聚焦首个无效控件。缺少必填值时显示本地化提示，其他原生约束错误保留 `validationMessage`。
- **统一 `<div>` Trigger 与关闭包装布局**：所有组件 trigger 与弹层关闭/动作包装器（`dialog.close`、`drawer.close`、`sheet.close`、`popover.close`、`alert-dialog.action/cancel`、`toast.close`）统一使用 `<div>` 容器，实际内部交互元素与数量由宿主决定；纯容器型 trigger/关闭包装器默认不附加样式，且不向包装器内部的子组件穿透样式；选择器/日期时间类控件支持可选 `<x-slot:trigger>`，清除按钮为独立可键盘聚焦 `<button type="button" data-slot="select-clear">`。

## 组合式插槽 vs 结构化数据组件

- **组合式组件优先**：`select`、`combobox`、`icon-select`、`radio-group`、`toggle-group`、`tabs`、`accordion`、`steps`、`timeline`、`trace`、`dropdown-menu`、`context-menu`、`menubar`、`navigation-menu`、`command`、`table`、`data-table` 等全部通过子组件插槽与 `@foreach`/`@forelse` 声明内容（不传数组 `:options` / `:columns` / `:rows`）。其中 `combobox` 候选项由 Blade 渲染、仅多选芯片由 Alpine 动态维护。
- **DataTable（纯 Livewire 4 组合式数据表）**：
  - 彻底放弃客户端排序/过滤，排序、搜索与分页由 Livewire 4 原生指令驱动，并可选引入 `Esoboy\Ui\Concerns\WithDataTable` Trait 管理 `$sortBy`/`$sortDirection`/`$perPage`/`$selected`、`resetFilters()` 与 `activeFilterCount`：
    - **显式搭配分页**：`WithDataTable` 不内置分页 Trait，分页场景必须显式 `use Livewire\WithPagination;`（如不希望 `?page=` 进入 URL，可额外 `use Livewire\WithoutUrlPagination;`；单页多表可覆写 `pageName(): string`）。
    - **默认拒绝排序（Fail-Closed）**：`sortableColumns()` 默认返回 `[]`（禁止任意列排序）；凡启用排序必须覆写 `sortableColumns()` 白名单，并通过 `$this->resolveSort(default: ..., defaultDirection: ...)` 安全拼接查询排序。
    - **按需 URL 还原**：组件库默认保持 URL 无关；需要 URL 还原排序与每页条数时，覆写 `syncUrlState(): bool { return true; }`（或覆写 `queryStringWithDataTable()` 自定义别名），**无需**重声明 Trait 属性，宿主自定义筛选属性直接标注 `#[Url]` 即可。
  - 使用 `<x-ui::data-table.filters>` 承载单行融合头与可折叠高级筛选（`primary`、`collapsed` 与右侧 `<x-slot:toolbar>` 插槽，支持 `collapsible`、`default-collapsed`、`clearable`、`active-count`、`collapsed-active-count`）。无筛选表格可单独使用 `<x-ui::data-table.toolbar>` + 纯客户端 `<x-ui::data-table.column-toggle>` 管理操作与列显隐（表头标记 `name="..." hideable`，支持 `persist` 本地持久化）。
  - 使用独立选择列 `<x-ui::data-table.column-select>`（点击表头全选本页）与 `<x-ui::data-table.cell-select :value="..." />`（支持 Shift 连选），搭配表格下方的 `<x-ui::data-table.selection-bar variant="default|inverted">`。批量栏内置已选数量、全选本页与清除选择。传入 `select-all-action` 后，“全部选择”按钮调用宿主的跨页操作。其余批量操作由默认插槽提供，无插槽时不显示分隔线。
  - 使用 `<x-ui::data-table.footer :paginator="$rows" livewire>` 组合 `<x-ui::data-table.count />`、`<x-ui::data-table.page-rows wire:model.live="perPage" />` 与 `<x-ui::data-table.pagination />`。简单分页与游标分页的总数未知时，`.count` 默认隐藏。可显式传入 `total` 或使用插槽自定义摘要。
- **结构化数据组件（仅 5 类）**：
  - **`tree`、`tree-select`、`cascader`、`transfer`**：统一使用 `:options` 传入数组数据，并用统一的 `option-value`、`option-label`、`option-children`、`option-disabled` 映射字段名（`cascader` 逐列选项由 Blade 渲染、扁平搜索结果由 Alpine 派生）。
  - **`media-preview`**：接受结构化 `:items`（数组元素支持 URL 字符串或 `['src' => ..., 'alt' => ..., 'type' => 'image|video|audio|MIME']`）或单文件 `src`，由 Blade 服务端按显式类型或文件扩展名直接渲染 `<img>` / `<video>` / `<audio>`，不向 Alpine 传递 PHP 数据数组；在默认插槽放置触发元素调用 `x-on:click="openAt(0)"` 打开全屏原生 `<dialog>` 预览。

## 核心专项组件要点

### FileUpload（Livewire 4 `WithFileUploads`）

`<x-ui::file-upload>` 组合了 `icon`、`button`、`progress`、`attachment` 槽位，面向 Livewire 4 `WithFileUploads`：

- 直接绑定 `wire:model="avatar"` 或 `multiple wire:model="attachments"`，自动监听 `livewire-upload-start` / `progress` / `finish` / `error` 并渲染上传进度条（`progress` + `progress-track` + `progress-indicator`）。
- 支持拖拽/多选追加、图片预览、`accept` / `max-size`（如 `"5MB"`）/ `max-files` 前端过滤，以及 `<x-ui::field>` 错误态联动。默认仅在配置了有效文件限制时显示辅助提示。`hint` 可覆写提示，`hint=""` 可隐藏提示。

### Pagination（Laravel 原生分页）

`<x-ui::pagination :paginator="$posts" />` 直接接收 Eloquent / Query Builder 的 `paginate()`（`LengthAwarePaginator`）、`simplePaginate()`（`Paginator`）与 `cursorPaginate()`（`CursorPaginator`）返回值：

- 页数不超过 1 页时（`! $paginator->hasPages()`）自动不渲染。
- `LengthAwarePaginator` 默认使用 Laravel `UrlWindow` 与结果汇总文案（可通过 `:summary="false"` 关闭，`:on-each-side="2"` 调整页码窗口，`jumpable` 开启跳页）。简单分页与游标分页只显示上一页和下一页。
- Livewire `WithPagination` 组件传 `livewire`（`CursorPaginator` 自动调用 `setPage($cursor, $cursorName)`）；SPA 导航传 `navigate` 或 `wire:navigate`。

### Toast（Livewire 4 与 Session Flash 双通道通知）

在全局布局放置一次 `<x-ui::toaster />`（支持多实例 `name="..."` 与 `position`）：

- **Livewire 4 动作中**：使用 `Esoboy\Ui\Support\Toast::to($this)` 立即派发显示、按 ID 更新或关闭：
  - `Toast::to($this)->success('已保存')` / `info(...)` / `warning(...)` / `danger(...)` / `loading('处理中...', id: 'job-1')`
  - `Toast::to($this)->dismiss('job-1')` / `Toast::to($this)->clear()`
  - 链式配置：`Toast::make('已删除')->status('warning')->action('撤销', event: 'undo-delete')->dispatch($this)`
- **控制器 Redirect Flash**：`Toast::success('已保存')`、`Toast::dismiss($id)`、`Toast::clear()` 或 `Toast::make(...)->flash()`，下一次页面渲染时由 `<x-ui::toaster />` 自动消费回放。

### 时间组件、QrCode、RichText 与 Editor

- **时间组件**：`time-picker` 与 `datetime-picker` 统一使用 `with-seconds`（`withSeconds`）控制秒选择。
- **QrCode**：`<x-ui::qr-code :value="$url" level="M" size="lg" />` 基于可选依赖 `endroid/qr-code`（位于 `composer.json` `suggest`，需宿主按需安装 `composer require endroid/qr-code`）纯服务端输出 SVG（`fill="currentColor"`，自动适配暗黑模式）。
- **RichText 与 Editor 内容职责与安全默认**：
  - `<x-ui::editor>` 负责富文本/Markdown 编辑，**必须显式声明** `input-type="html|markdown"` 与 `output-type="html|markdown"`（不支持 `auto`，缺失或非法值直接抛出异常），默认拦截 `javascript:` / `vbscript:` / `data:text/html` 危险协议并保留相对路径与合法媒体 URL，经 `wire:model` 绑定值并事件桥接上传与媒体库（`upload-event`、`media-select-event`）。
  - `<x-ui::rich-text>` 无论传 `:value` 还是使用默认插槽，都**必须显式声明** `input-type="html|markdown"`（不支持 `auto`，缺失或非法值直接抛出异常）；`input-type="markdown"` 默认启用安全模式（`html_input => 'strip'`、`allow_unsafe_links => false`），仅在渲染受信任的混合 Markdown（如 `<x-ui::editor>` 输出）时显式传 `allow-html`；`input-type="html"` 直出 HTML 内容或默认插槽（宿主负责净化非受信任 HTML）。

### 图标与多语言

- 图标名称以包内分片 Lucide 清单为准（`vendor/esoboy/ui/resources/icons/names.php`，按 `core.php` + `chunks/*.php` 按需加载），如 `<x-ui::icon name="circle-check" size="sm" />`。
- 组件库内置 `en`、`zh_CN`、`zh_TW`、`fr`、`de`、`it`、`ko`、`ja`、`es`、`vi`、`ms`、`hi`、`ar`、`bn`、`id`、`ru` 共 16 种语言。宿主应用负责 Laravel 语言切换与回退。需要自定义时可执行 `php artisan vendor:publish --tag=ui-lang`，在 `lang/vendor/ui/<locale>/ui.php` 覆写文案。
- `<x-ui::editor>` 内置相同语种的独立词典，读取自身或最近祖先的 `lang`。宿主布局可用 `<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">` 同步页面语言，阿拉伯语页面设置 `dir="rtl"`。
