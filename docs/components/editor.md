# Editor（富文本编辑器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::editor>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件控件 + **Livewire Form Control**（Web Component `<esoboy-editor>` 封装 + Alpine 桥接层） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiEditor`（[editor.js](../../assets/js/components/editor.js)），依赖 [form.js](../../assets/js/core/form.js)；底层 Web Component 为 `<esoboy-editor>`（[editor.ts](../../editor/src/editor.ts)） |
| 关键源码 | [editor.blade.php](../../resources/views/components/editor.blade.php) · [editor.js](../../assets/js/components/editor.js) · [editor.css](../../assets/css/components/editor.css) · [UiAssets.php](../../src/Support/UiAssets.php) · [RichText.php](../../src/Support/RichText.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供基于 Tiptap 封装的原生自定义元素 `<esoboy-editor>` 与 Livewire 4 / Alpine.js 双向数据桥接层，支持显式声明的 `html` 或 `markdown` 输入/输出格式、完整/精简双工具栏预设、字符长度限制、粘贴与拖放媒体上传事件协议、以及外部媒体库选择回填。
- 通过 Laravel `@assets` 指令自动按需加载独立打包的 `editor.css` / `editor.js`（带 `data-navigate-once` 与内容哈希缓存），仅在使用编辑器的页面引入重型编辑器脚本，保持全库核心包轻量。
- 自动融入 **Field Context**、Laravel `$errors` 校验态与 `<x-ui::questionnaire>` 分步校验。

### 明确不负责（与宿主应用的边界）
- 不内置文件上传 HTTP 接口、媒体库弹窗或云存储直传逻辑：粘贴/拖拽上传与媒体库选择均通过事件协议委托给 **Host Application** 处理，宿主完成后通过全局事件回传结果（遵循 ADR-0001）。
- 不做服务端 HTML 安全清洗（Sanitization）：编辑器输出的 HTML / Markdown 内容由宿主在存储或渲染前负责按业务策略清洗。
- 不自动猜测内容格式：`inputType` 与 `outputType` 必须由宿主显式声明，缺失即抛异常，杜绝 HTML 与 Markdown 混用导致的数据损坏。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::editor>` | 交互式所见即所得富文本 / Markdown 编辑器（写态） |
| `<x-ui::rich-text>` | 只读富文本 / Markdown 排版渲染容器（读态），与 `editor` 共享格式契约与节点样式 |
| `<x-ui::textarea>` / `<x-ui::mentions>` | 纯文本多行输入与 `@` 提及输入，无富文本格式节点 |

---

## 2. 组合结构与插槽

### 内部结构与插槽体系
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `editor` | 挂载 `x-data="uiEditor(...)"`、`x-modelable="value"` 与供 `MutationObserver` 同步的配置/状态 `data-*` 属性 |
| `x-slot:toolbar`（可选） | `<div>` | `editor-external-toolbar` | 位于编辑器上方的宿主外部工具栏插槽（如自定义 AI 助手、模板插入按钮） |
| 编辑器宿主容器 | `<div wire:ignore>` | `editor-host` | 隔离 Livewire Morph，保护内部 `<esoboy-editor>` Web Component 实例不被销毁重建 |
| 自定义元素 | `<esoboy-editor>` | — | 实际 Tiptap 编辑器实例，内部维护 `role="textbox"`、`aria-multiline="true"` 与工具栏/气泡菜单 |
| 默认插槽 `{{ $slot }}` | 自由内容 | — | 挂载在编辑器末尾，用于放置宿主自定义底部扩展或辅助节点 |

### 典型组合结构
```blade
<x-ui::field name="body" required>
    <x-ui::field.label>正文内容</x-ui::field.label>
    <x-ui::editor
        wire:model="body"
        input-type="markdown"
        output-type="markdown"
        toolbar-preset="full"
        min-height="240"
        max-height="600"
        placeholder="输入正文..."
        upload-event="editor-upload-requested"
    />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | `''` | 强转字符串 | 初始内容值（未绑定 `wire:model*` 或首屏初始化时使用） |
| `inputType` | `string`（必填） | `null` | 经 `RichText::resolveInputType()` 校验，仅允许 `'html'` \| `'markdown'`；缺失或非法抛 `InvalidArgumentException` | 输入内容的源格式 |
| `outputType` | `string`（必填） | `null` | 经 `RichText::resolveOutputType()` 校验，仅允许 `'html'` \| `'markdown'`；缺失或非法抛 `InvalidArgumentException` | 编辑器序列化输出格式 |
| `toolbarPreset` | `string` | `'full'` | 仅 `'full'` \| `'basic'` 生效，其他值静默回退 `'full'` | 内置工具栏预设档位 |
| `uploadPasted` | `bool` | `true` | `FILTER_VALIDATE_BOOLEAN` | 是否拦截剪贴板粘贴的本地媒体文件并触发上传事件 |
| `uploadRemoteImages` | `bool` | `false` | `FILTER_VALIDATE_BOOLEAN` | 是否拦截粘贴内容中的远程图片 URL 并请求宿主转存 |
| `uploadEvent` | `?string` | `null` | 非空字符串生效 | 在 `window` 上转发 `editor-upload` 的自定义全局事件名 |
| `mediaSelectEvent` | `?string` | `null` | 非空字符串生效 | 在 `window` 上转发 `editor-media-select` 的自定义全局事件名 |
| `resolvedEvent` | `string` | `'editor-media-resolved'` | 非空回退默认值 | 监听宿主回传上传/选图成功结果的 `window` 事件名 |
| `rejectedEvent` | `string` | `'editor-media-rejected'` | 非空回退默认值 | 监听宿主回传上传/选图失败结果的 `window` 事件名 |
| `readonly` | `bool` | `false` | 布尔强转，或宿主透传 `readonly` 属性 | 只读模式（可选中复制，不可编辑） |
| `placeholder` | `?string` | `null` | 非空字符串生效 | 编辑器空态占位文案 |
| `minHeight` | `int\|float\|string\|null` | `null` | 纯数字自动补 `px`，空串或 `'none'` 归一化为 `null` | 编辑区最小高度 CSS 值 |
| `maxHeight` | `int\|float\|string\|bool\|null` | `null` | 传 `false` 或 `'none'` 输出 `'none'`；纯数字补 `px` | 编辑区最大高度 CSS 值（超出内部滚动） |
| `toolbarCollapsed` | `?bool` | `null` | 非 `null` 时按 `FILTER_VALIDATE_BOOLEAN` 转为 `'true'`/`'false'` | 控制扩展工具栏初始折叠态 |
| `maxlength` | `int\|string\|null` | `null` | 仅正整数生效，否则为 `null` | 最大字符长度限制 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` 驱动）。
- **`size`（尺寸刻度）**：**不支持**（固定 `size: 'md'`，编辑区高度由 `minHeight` / `maxHeight` 控制）。

### 属性拆分与透传规则
- 通过 `UiAttributes::splitControl` 拆分：
  - 根节点接收 `wire:model*`、`class`、`data-slot="editor"`、`data-disabled`、`data-invalid`、`data-required`、`data-readonly` 及 14 个配置镜像 `data-*` 属性；自动剥离 `COMPOSITE_ROOT_EXCEPT` 以及 `lang`、`readonly`、`aria-label`、`aria-labelledby`、`aria-errormessage`。
  - 内部 `<esoboy-editor>` 接收 `id`、`lang`、`disabled`、`readonly`、全部配置属性与 `aria-*` 属性。

### 界面语言

编辑器内置[组件库支持的 16 种语言](../../README.md#localization)，词典随 `editor.js` 加载。编辑器优先读取自身的 `lang`，其次读取最近祖先的 `lang`，未指定时使用浏览器语言，找不到匹配的词典时回退到英文。宿主应用可在页面根元素设置 `lang="{{ str_replace('_', '-', app()->getLocale()) }}"` 同步 Laravel 语言，也可以为单个实例指定 `lang="zh-TW"`。阿拉伯语页面由宿主设置 `dir="rtl"`。

如需自定义文案，可在自定义元素注册后、实例切换到目标语言前调用 `customElements.get('esoboy-editor').registerLocale('ja', { editContent: 'コンテンツを編集' })`。仅覆盖指定的键，其他文案沿用内置词典。

---

## 4. 数据流、状态机与核心交互

### 独立资产按需加载（`UiAssets`）
- Blade 模板通过 `@assets` 注入 `<link rel="stylesheet">` 与 `<script type="module">`，均带 `data-navigate-once`，在 `wire:navigate` SPA 跳转间不重复加载。
- `UiAssets::url()` 优先检测宿主 `public/vendor/esoboy/ui/editor.{css,js}` 的内容哈希是否与包内 `dist/` 一致；一致则直接走静态资源 URL，否则回退至包内路由 `esoboy.ui.asset`（返回带 `ETag` 与 `Cache-Control: public, max-age=31536000, immutable` 的文件响应）。

### Livewire 4 双向同步与防回声保护
- 根节点声明 `x-modelable="value"`；内部 `<esoboy-editor>` 触发 `value-changed` 时更新 Alpine `value` 并向根节点派发 `change`（`{ value }`）；`<esoboy-editor>` 自身的原生 `change` 由 `x-on:change.stop` 拦截，避免重复触发。
- **防回声（`recentEmitted` 环形缓存）**：最近 16 次由编辑器自身发出的值会被缓存；当编辑器处于聚焦态且 Livewire 响应回写了刚刚发出的旧值时，`syncValueToEditor()` 自动跳过覆写，防止中文输入或快速打字时光标跳动与内容回退。
- **Web Component 异步升级**：若 `<esoboy-editor>` 脚本尚未完成注册，`init()` 会通过 `customElements.whenDefined('esoboy-editor')` 在升级完成后同步当前 `value`。

### `wire:ignore` 与外层属性实时镜像
- `editor-host` 声明 `wire:ignore` 保护编辑器 DOM；为了在 Livewire Morph 更新外层校验态/禁用态/动态配置时仍能通知内部 `<esoboy-editor>`，`uiEditor` 在根节点挂载 `MutationObserver`，监听 `data-invalid`、`aria-invalid`、`aria-describedby`、`data-disabled`、`data-readonly`、`data-required` 及 `CONFIG_ATTR_MAP` 中的 14 个 `data-*` 属性变化并实时同步到 `<esoboy-editor>`。
- `resolveDescribedBy()` 在 `<x-ui::field>` 内动态发现 `[data-slot="field-description"][id]` 与 `[data-slot="field-error"][id]`，随校验错误出现/消失自动更新 `<esoboy-editor>` 的 `aria-describedby`。

### 媒体上传与媒体库事件协议
1. **发起请求**：用户粘贴/拖拽文件或点击媒体库按钮时，`<esoboy-editor>` 派发 `editor-upload` 或 `editor-media-select`（`detail` 含 `requestId`、`files`/`kind`/`source` 等，Alpine 会补充 `editorId` 并记录至 `_activeRequests`，上限 50 条）。
2. **宿主接管**：若宿主在组件上绑定了 `@editor-upload` / `x-on:editor-upload`（或 `@editor-media-select`）或传入了 `uploadEvent` / `mediaSelectEvent`，Alpine 自动置 `detail.handled = true` 并调用 `event.preventDefault()`（配置了全局事件名时同步在 `window` 派发对应 `CustomEvent`）。
3. **宿主回传**：宿主通过 `window.dispatchEvent(new CustomEvent('editor-media-resolved', { detail: { requestId, files } }))`（或 Livewire `$this->dispatch('editor-media-resolved', ...)`，Alpine 自动解包 Livewire 数组载荷）回传结果；匹配 `requestId`（或同 `editorId` 的最近一次请求）后调用 `editor.resolveRequest(requestId, files)` 或 `editor.rejectRequest(requestId, message)`。
4. **上传状态反馈**：监听 `<esoboy-editor>` 的 `editor-upload-state` 事件，同步响应式属性 `uploading` 与根节点 `data-uploading`。

### 问卷分步校验与 Alpine 辅助方法
- 通过 `bindStepValidation` 接入 `<x-ui::questionnaire>`，`isEditorEmpty()` 会将含 `<img>`/`<video>`/`<audio>`/`<iframe>`/`<hr>`/`<table>`/`data-attachment`/Markdown 图片语法的内容视为非空，而纯空白标签与 `&nbsp;` 视为空。
- Alpine 作用域暴露便捷方法：`insertMedia(files, kind = 'file')`、`getHTML()`、`getMarkdown()`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 编辑器内容变更时（由 `value-changed` 桥接） |
| `editor-upload`（及可选全局 `uploadEvent`） | `{ requestId, editorId, ... }` | 粘贴/拖拽/上传媒体请求宿主处理时 |
| `editor-media-select`（及可选全局 `mediaSelectEvent`） | `{ requestId, editorId, ... }` | 点击工具栏媒体库选择按钮时 |
| `editor-upload-state` | `{ uploading, pending, kind }` | 内部待处理上传计数变化时 |
| `editor-ready` | `{ value }` | `<esoboy-editor>` 初始化就绪时 |

---

## 5. 无障碍与边界条件

### 键盘与焦点
- 内部编辑文档区由 Tiptap / ProseMirror 渲染为 `role="textbox"`、`aria-multiline="true"`，支持标准富文本快捷键（加粗、斜体、撤销/重做、列表、标题等）与工具栏键盘操作。
- 点击 `<esoboy-editor>` 宿主边缘空白区域自动调用 `this.focus()` 将焦点移入正文区。
- 失焦（`focusout` 移出编辑器子树）且内容脏时触发内部 `change` 与 `blur`。

### ARIA 与禁用/只读态
- 自动向 `<esoboy-editor>` 同步 `aria-invalid`、`aria-required`、`aria-describedby`、`aria-label`、`aria-labelledby`、`aria-errormessage`、`disabled` 与 `readonly`。
- 禁用态下 `editor-host` 降低不透明度至 `0.6` 并 `pointer-events: none`。

### 关键边界场景
- **Livewire Morph 与销毁**：`destroy()` 断开 `MutationObserver`、移除全部 `editor` / `window` 监听器、销毁分步校验器并清空 `_activeRequests`。
- **超多并发媒体请求**：`_activeRequests` 队列上限 `MAX_ACTIVE_REQUESTS = 50`，超出时 FIFO 淘汰最早请求 ID，防止内存泄漏。

---

## 6. 样式与主题契约

- 外壳包装样式位于 [editor.css](../../assets/css/components/editor.css)（`@layer components`），定义 `editor`、`editor-external-toolbar`、`editor-host` 三个 **Slot**，消费 `--radius-xl` 与 `--ring-color-invalid`。
- 编辑器内部工具栏、气泡菜单、对话框与文档排版样式由独立构建产物 `dist/editor.css` 提供，消费与全库一致的语义 **Theme Token**，自动适配亮色/暗黑模式。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **显式格式契约**：强制传 `input-type` 与 `output-type`（`html` / `markdown`），避免隐式转换导致数据失真。
- [ ] **按需资产加载**：通过 `@assets` + `UiAssets` 独立加载 `editor.css`/`editor.js` 并支持 `data-navigate-once` 与哈希缓存。
- [ ] **Morph 安全与防回声**：`editor-host` 挂 `wire:ignore`，结合 `MutationObserver` 同步校验/禁用态与 `recentEmitted` 防光标跳动。
- [ ] **无业务耦合媒体协议**：上传与媒体库选择完全经由事件协议解耦，支持 Alpine 内联监听与 Livewire 全局事件双轨回传。

### 需要重点确认的潜在疑问 / 边界行为
1. **`aria-labelledby` 未消费 `FieldContext` 提供的 `$split['ariaLabelledBy']`**：
   - **当前实现**：`editor.blade.php` 中 `$labelledBy` 直接读取 `$attributes->get('aria-labelledby')` 而非 `$split['ariaLabelledBy']`（尽管 `id="{{ $fieldId }}"` 仍能与 `<label for="...">` 关联，但若字段容器通过 `FieldContext` 注入 `aria-labelledby` 则不会被透传）。
   - **待确认**：是否应统一改为读取 `$split['ariaLabelledBy']` 与 `$split['ariaLabel']`？
2. **`toolbarPreset` 非法值静默回退，与 `inputType`/`outputType` 严格抛异常策略不一致**：
   - **当前实现**：`inputType`/`outputType` 非法值会抛 `InvalidArgumentException`，而 `toolbarPreset` 传入未知值时静默回退 `'full'`。
   - **待确认**：`toolbarPreset` 是否也应统一为非法值抛异常，还是维持宽容回退？
3. **辅助方法未挂载到根 DOM 元素**：
   - **当前实现**：`insertMedia()`、`getHTML()`、`getMarkdown()` 仅存在于 Alpine 数据作用域（`uiEditor`），未像 `cropper`/`signature` 那样通过 `exposeElementApi` 挂载到根 `<div>` 元素上（宿主需通过 `$refs.editor` 或 Alpine 作用域访问）。
   - **待确认**：是否需要与 `cropper`/`signature` 对齐，或保持当前 Alpine 作用域 + `<esoboy-editor>` 原生方法即可？
