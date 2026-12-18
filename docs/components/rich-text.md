# RichText（富文本排版展示）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::rich-text>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件纯服务端展示组件（非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | 无（纯服务端渲染 + CSS 排版契约） |
| 关键源码 | [rich-text.blade.php](../../resources/views/components/rich-text.blade.php) · [RichText.php](../../src/Support/RichText.php) · [rich-text.css](../../assets/css/components/rich-text.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供与 `<x-ui::editor>` 严格对齐的只读富文本与 Markdown 内容渲染及排版容器，支持通过 `value` 属性或默认插槽传入 `html` / `markdown` 内容。
- 内置基于 `league/commonmark` 的服务端 Markdown 转换器（支持 GFM 表格、删除线、自动链接、任务列表与内联 HTML），并对插槽中的 Markdown 自动执行缩进反缩进（`dedent`）与 Livewire Morph 注释剥离。
- 完整覆盖文档级排版样式，包括标题层级、引用块、行内/块级代码、响应式表格、媒体尺寸/对齐属性（`data-display-size` / `data-align`）、文件附件卡片（`a[data-type='file']`）、视频嵌入 `iframe`、折叠块 `<details>` 以及任务列表。

### 明确不负责（与宿主应用的边界）
- **不执行 HTML 安全清洗（Sanitization）**：`RichText::toHtml()` 与 `markdownConverter()` 明确配置 `html_input => 'allow'` 与 `allow_unsafe_links => true`；对于不可信的用户输入内容，**Host Application** 必须在传入组件前自行完成 XSS 清洗。
- 不提供编辑能力、目录生成（TOC）或代码块语法高亮：独立代码块展示请使用 `<x-ui::code-block>`，编辑请使用 `<x-ui::editor>`。
- 不隐式推断内容格式：必须显式声明 `input-type="html"` 或 `input-type="markdown"`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::rich-text>` | 服务端渲染与排版展示多段落 HTML / Markdown 富文本内容（读态） |
| `<x-ui::editor>` | 交互式富文本 / Markdown 编辑器（写态） |
| `<x-ui::text>` / `<x-ui::heading>` | 单段受控文本或独立标题排版原子组件 |
| `<x-ui::code-block>` | 带语言标识与一键复制功能的独立代码块展示组件 |

---

## 2. 组合结构与插槽

- **单节点根元素**：渲染 `<div data-slot="rich-text" data-size="...">`。
- **内容来源三分支**（服务端决策）：
  1. 传入 `value`（`$value !== null`）：调用 `RichText::render($value, $resolvedInputType)` 输出转换后的 `HtmlString`。
  2. 未传 `value` 且 `inputType === 'markdown'`：调用 `RichText::renderSlot($slot)`，剥离 Livewire Morph 注释、反转 Blade HTML 实体转义、规范化模板公共缩进后转为 Markdown HTML。
  3. 未传 `value` 且 `inputType === 'html'`：直接渲染默认插槽 `{{ $slot }}`。
- **公开 Slot**：仅根节点 `data-slot="rich-text"`。

### 典型用法示例
```blade
{{-- 1. 绑定服务端 Markdown / HTML 字符串 --}}
<x-ui::rich-text input-type="markdown" :value="$article->body" size="md" />

{{-- 2. 在模板插槽中直接书写 Markdown（自动处理缩进） --}}
<x-ui::rich-text input-type="markdown" size="sm">
    ## 更新日志
    - 新增 **Livewire 4** 支持
    - [x] 完成主题令牌迁移
</x-ui::rich-text>
```

### 多次展示同一版本的 Markdown

文章等读多写少的内容可由宿主在发布时转换一次，把生成结果和对应的正文版本一起保存。正文、转换器或过滤规则变化时重新生成。

```php
$html = \Esoboy\Ui\Support\RichText::toHtml($markdown, 'markdown', false);
```

读取时让 `$publishedHtml` 只包含当前版本、当前过滤规则生成的结果。找不到匹配结果时传入 `null`，页面会按原有方式渲染 Markdown。

```blade
@if ($publishedHtml !== null)
    <x-ui::rich-text input-type="html" :value="new \Illuminate\Support\HtmlString($publishedHtml)" />
@else
    <x-ui::rich-text input-type="markdown" :value="$markdown" />
@endif
```

`input-type="html"` 直接输出 HTML。只有经过宿主确认可信的转换结果才可走这条路径，切勿把用户提交的原始 HTML 包成 `HtmlString`。实时预览和短文本可以继续直接传 Markdown。

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string\|Stringable\|Htmlable\|null` | `null` | 非 `null` 时优先于默认插槽渲染；空或纯空白字符串输出空串 | 要渲染的 HTML 或 Markdown 源内容 |
| `inputType` | `string`（必填） | `null` | 经 `RichText::resolveInputType()` 校验，仅允许 `'html'` \| `'markdown'`；缺失或非法值抛 `InvalidArgumentException` | 内容源格式 |
| `size` | `string` | `'md'` | 经 `UiAttributes::slot()` 校验（`allowedSizes: ['sm', 'md', 'lg']`）；非法值抛 `InvalidArgumentException` | 正文字号刻度 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：支持 `sm` | `md` | `lg`（默认 `md`，对应 `--text-xs`、`--text-sm`、`1.0625rem`）。

### 属性透传规则
- 透传全部宿主属性（`class`、`id`、`style`、`wire:*`、`data-*`、`aria-*` 等），合并 `data-slot="rich-text"` 与 `data-size`（非默认值或显式传入时）。

---

## 4. 数据流、状态机与核心交互

### 服务端转换管线（`Esoboy\Ui\Support\RichText`）
- **单例 Markdown 转换器**：`RichText::markdownConverter()` 惰性初始化并复用同一个 `League\CommonMark\MarkdownConverter` 实例，注册扩展包括：
  - `CommonMarkCoreExtension`
  - `AutolinkExtension`
  - `StrikethroughExtension`
  - `TableExtension`
  - `TaskListExtension`
- **插槽 Markdown 反缩进（`dedent`）**：自动剥离首尾空行，并按首行或后续行最小缩进移除 Blade 模板嵌套带来的公共前导空白，避免缩进 4 空格被 CommonMark 误判为代码块。
- **零客户端状态**：组件不挂载任何 Alpine.js 模块，纯服务端输出，天然兼容 Livewire Morph 与 `wire:navigate`。

### 对外事件清单
- 无（纯静态展示容器）。

---

## 5. 无障碍与边界条件

- 语义完全依赖输出 HTML 自身的原生元素结构（`<h1>`–`<h6>`、`<a href>`、`<table>`、`<details>`/`<summary>` 等）。
- **宽表格防溢出**：当 `<table>` 被 `<div>` 或 `<figure>` 包裹时，CSS 通过 `:is(div, figure):has(> table)` 自动启用 `overflow-x: auto` 横向滚动。
- **媒体自适应与 Editor 节点对齐**：
  - `img` / `video` 默认 `max-width: 100%; height: auto;`，支持 `data-display-size="sm|md|lg|full"`（`25%` / `50%` / `75%` / `100%`）与 `data-align="center|right"`。
  - `iframe` 默认 `aspect-ratio: 16 / 9`，并针对 `width="640" height="480"`（`4 / 3`）和 `width="480" height="480"`（`1 / 1`）自动匹配比例。
  - `audio` 宽度钳制为 `min(100%, 32rem)`。
  - `a[data-type='file']` 渲染为带边框与次级元信息的块级文件下载卡片。
  - 同时兼容 Tiptap 输出的 `ul[data-type='taskList']`（含 `li[data-checked='true']` 删除线）与 CommonMark 原生 GFM 复选框任务列表。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，完全通过 `[data-slot='rich-text']` 后代选择器作用于语义 HTML 标签，零 Tailwind Typography 插件依赖。
- 关键 **Theme Token**：
  - 文本与链接：`--text-color-default`、`--text-color-muted`、`--text-color-primary`、`--text-sm`、`--text-xs`、`--font-mono`
  - 表面与边框：`--border-color-default`、`--background-color-surface-sunken`、`--background-color-muted`、`--radius-lg`、`--radius-sm`、`--radius-xl`
  - 高亮与复选框：`--background-color-warning-soft`、`--text-color-warning`（`<mark>`）、`--color-primary`（任务列表复选框 `accent-color`）

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **显式格式契约**：`input-type` 必填（`html` | `markdown`），与 `<x-ui::editor>` 保持完全一致。
- [ ] **零插件排版体系**：原生覆盖标题、表格、代码、引用、媒体对齐/尺寸、附件卡片、`iframe`、`<details>` 与双规范任务列表。
- [ ] **插槽 Markdown 友好**：自动剥离 Livewire Morph 标记并反缩进模板公共空白。

### 需要重点确认的潜在疑问 / 边界行为
1. **无内置 HTML 清洗且开启 `allow_unsafe_links => true`**：
   - **当前实现**：`RichText::markdownConverter()` 明确设置 `html_input => 'allow'` 与 `allow_unsafe_links => true`，允许原始 `<script>` 与 `javascript:` 链接穿透。
   - **待确认**：这是有意为之（把安全策略完全留给宿主应用，避免误杀合法 HTML/媒体标签），是否需要在所有面向开发者的使用文档中以显著警告标注？
2. **Markdown 插槽模式的 `html_entity_decode` 副作用**：
   - **当前实现**：`RichText::renderSlot()` 在交给 CommonMark 前会对插槽内容调用 `html_entity_decode(..., ENT_QUOTES | ENT_HTML5)`，以便 Blade `{{ $var }}` 转义后的字符还原；但如果插槽内包含宿主刻意用 `{{ $untrusted }}` 输出的不可信文本，实体解码后结合 `html_input => 'allow'` 会重新变成可执行 HTML。
   - **待确认**：对于包含动态变量的不可信文本，是否应强调必须走 `:value` 并提前清洗，而非直接写在 Markdown 插槽内？
3. **只读任务列表复选框可被用户点击勾选**：
   - **当前实现**：`rich-text.css` 美化了任务列表中的 `input[type='checkbox']`，但未设置 `pointer-events: none`；若源 HTML 未对 `<input type="checkbox">` 标 `disabled`，用户在只读视图中点击复选框仍能改变其本地勾选态。
   - **待确认**：是否应在 `rich-text.css` 中对未禁用的任务复选框保持可点，还是由 CSS/转换层统一呈现纯只读态？
