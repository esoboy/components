# Esoboy UI

Laravel 13 组件库的通用领域语言，定义组件库、宿主应用与独立编辑器之间的边界与核心概念。

## 边界与主体

**Host Application（宿主应用）**:
安装并消费本组件库的 Laravel 13 应用，负责路由、业务数据查询、主题覆盖、语言环境选择以及最终的 Tailwind CSS 与前端资源编译。
_Avoid_: 上游项目、业务端、调用方

**Component Library（组件库）**:
本包提供的 Blade 组件、主题令牌、样式源、轻量 Alpine 交互插件以及随包交付的独立编辑器预编译成品（`dist/editor.css`、`dist/editor.js`）的集合，不包含业务数据访问，且 `dist/ui.css` 与 `dist/ui.js` 不混入编辑器源码或第三方依赖。
_Avoid_: UI 框架、插件库

**Editor Workspace（独立编辑器模块）**:
仓库中与组件库源码物理隔离的独立子目录（`editor/`），基于纯 `@tiptap/core` 与显式扩展构建零 React 外部富文本编辑器 Web Component 及其独立成品 `editor.css` 和 `editor.js`；其构建成品纳入组件库 `dist/`，组件库仅通过薄 Blade 封装桥接公开表单接口与上传/媒体库事件，并借助 `@assets`（`data-navigate-once`）按需只引入一次编辑器 CSS 与 JS。
_Avoid_: 内置编辑器、StarterKit 编辑器

**Distribution Package（生产发版包）**:
发布至 `esoboy/ui` Composer 仓库的独立生产产物（经 `scripts/release.js` 装配于 `build/package/`），仅包含 Laravel 运行时所需文件（精简 `composer.json`、`README.md`、`LICENSE`、`src/`、`routes/`、`lang/`、`resources/` 与 `dist/`），严格排除 `assets/` 前端源码、测试、`editor/` 工作区及构建配置。
_Avoid_: 仓库快照、源码直发包

## 样式与主题

**Theme Token（主题令牌）**:
基于 Tailwind CSS v4 `@theme default` 定义的短语义设计变量（颜色、控件高度、容器宽度、圆角、阴影、动效），供组件库与 **Host Application** 共同复用。
_Avoid_: CSS 私有变量、shadcn 变量、皮肤配置

**Slot（结构槽位）**:
通过 `data-slot` 标识组件内部稳定语义部位的公开钩子，用于在 `@layer components` 中承载默认样式，取代传统组件类名前缀。
_Avoid_: `.ui-*` 类名、BEM 类名

**Variant（形态变体）**:
控制组件视觉形态或结构变体的正交属性；每个组件按自身变体功能进行语义化命名，具备同类功能的组件保持统一命名（例如按钮/徽章/提示/气泡等表面控件共享 `default`、`secondary`、`outline`、`ghost`、`link`；`Tabs.List` 使用 `default`、`line`；`Sidebar` 使用 `sidebar`、`floating`、`inset`；媒体槽使用 `default`、`icon`、`image`），且严禁携带语义颜色含义。
_Avoid_: `destructive`、`danger`、`error`、`success`、`warning`、`info`、`type`

**Status（语义状态）**:
控制组件语义色板的正交属性，固定为 `neutral`、`info`、`success`、`warning`、`danger` 五种，可与任意 **Variant** 自由组合。工作流进度与执行态（如 `Steps.Item`、`Trace`）应使用 `state`（`data-state`），不得占用 `status`。
_Avoid_: `error`、`destructive`、`color`、`intent`

**Size Scale（尺寸刻度）**:
全库统一顺序的尺寸命名阶梯（`2xs` 至 `4xl`、`full` 以及方形图标档位 `icon-xs` 至 `icon-lg`），每个组件族从该阶梯中声明自己支持的档位子集；非视觉尺寸属性不得占用 `size`（例如 `Attachment` 的文件体积使用 `file-size`）。
_Avoid_: `default` 尺寸、`base` 尺寸、`normal` 尺寸

**Trigger Layout（触发器与关闭包装容器）**:
所有交互组件触发区及弹层关闭/动作包装槽（`dialog.close`、`drawer.close`、`sheet.close`、`popover.close`、`alert-dialog.action/cancel`、`toast.close`）统一采用 `<div>` 容器承载（不使用 `<button>` 作为外层触发壳，不使用内联 `<span>` 包裹块级按钮），实际内部放置何种交互元素及数量完全由 **Host Application** 决定，避免嵌套 `<button>` 冲突并保证跨组件布局一致。纯容器型 trigger/关闭包装器默认不附加任何样式（仅作为组件内部结构定位槽如 `toast-close` 时作用于容器自身），且严禁向包装器内部的子组件穿透写入样式。
_Avoid_: 按钮壳触发器、内联 `<span>` 触发器/包装器

**State Attribute（状态属性）**:
反映组件实时交互、进度或校验状态的 `data-*` 布尔/枚举属性（如 `data-open`、`data-closed`、`data-disabled`、`data-invalid`、`data-loading`、`data-no-target` 以及工作流枚举 `data-state`），仅用于驱动视觉表现与辅助定位。
_Avoid_: 状态类名、`.is-open`、`.is-active`

## 组件形态与数据流

**Composable Component（组合式组件）**:
由父容器与若干子组件通过 Blade 插槽及 `@foreach` 组合而成的组件，选项与结构完全由 **Host Application** 在模板中声明。
_Avoid_: 数组驱动列表、`:options` 快捷模式

**Structured Data Component（结构化数据组件）**:
因任意深度树拓扑、跨栏移动或多文件媒体切换而适合接收结构化数据的组件，仅限 `Cascader`、`Tree`、`TreeSelect`、`Transfer`、`MediaPreview` 五类。前四类统一使用 `:options` 与 `option-value`、`option-label`、`option-children`、`option-disabled` 字段映射；`MediaPreview` 接收 `:items`（或 `src`）并在 Blade 服务端按文件类型直接渲染 `<img>`/`<video>`/`<audio>` 节点，不向 Alpine 传递 PHP 数据数组。`DataTable` 归属面向 Livewire 4 的 **Composable Component**（通过 `data-table.filters`、`data-table.toolbar`、`data-table.table`、`data-table.columns`/`column`/`column-select`、`data-table.rows`/`row`/`cell`/`cell-select`、`data-table.selection-bar` 与 `data-table.footer`/`count`/`page-rows`/`pagination` 组合，可选搭配 `Esoboy\Ui\Concerns\WithDataTable` Trait）。
_Avoid_: 通用数据控件、自动选项列表、`:nodes` 别名

**Livewire Form Control（Livewire 表单控件）**:
面向 Livewire 4 表单设计的受控输入组件（含 `Toggle`、`ToggleGroup`、`FileUpload`、`Editor` 与全部复合控件），通过原生 `wire:model*` 或 Alpine `x-modelable` 双向绑定（交互值变更统一派发 `change` 事件），通过 `<x-ui::field>` 的 `FieldContext` 作用域栈集成字段标识、无障碍描述与 Laravel `$errors` 校验态；不渲染用于原生 HTML `<form>` 提交的隐藏 `<input type="hidden">`，不依赖 `old()` 回显，也不劫持表单 `submit`/`reset` 事件；仅通过 `bindStepValidation()` 为 `<x-ui::questionnaire>` 分步向导提供客户端步进必填检查。
_Avoid_: Livewire 包装组件、双通道隐藏域、隐藏域原生 `required`、双表单适配

**Remote Search（应用侧筛选）**:
由组件向 **Host Application** 派发搜索词事件（或通过搜索框 `wire:model` 绑定），交由应用侧查询并重绘选项列表的检索模式，适用于大数据集或服务端分页场景。
_Avoid_: 内置远程请求、内部 Livewire 搜索器
