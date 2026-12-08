# CodeBlock（代码块）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::code-block>` |
| 分类 | 数据展示与流程追踪 |
| 组件形态 | 单文件原子展示组件（含命名插槽 `actions`，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiCodeBlock`（[code-block.js](../../assets/js/components/code-block.js)） |
| 关键源码 | [code-block.blade.php](../../resources/views/components/code-block.blade.php) · [code-copy-button.blade.php](../../resources/views/partials/code-copy-button.blade.php) · [code-block.js](../../assets/js/components/code-block.js) · [code-block.css](../../assets/css/components/code-block.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 展示只读代码片段、命令示例或日志文本，支持可选标题栏（文件名 `title`、语言徽章 `language`、自定义 `actions` 插槽）、一键复制（带状态反馈与屏幕阅读器播报）、自动换行（`wrap`）与纯 CSS 行号（`lineNumbers`）。
- 无标题栏时自动将复制按钮切换为右上角半透明悬浮操作区（`code-block-floating-actions`）。

### 明确不负责（与宿主应用的边界）
- 不内置语法高亮引擎（如 Shiki / Highlight.js / Prism）：组件始终按纯文本转义输出，避免引入重型前端依赖。
- 不支持代码编辑、折叠代码块或行级高亮/Diff 对比。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::code-block>` | 多行只读代码块容器，带顶栏、行号、横向滚动与一键复制 |
| `<x-ui::kbd>` | 行内快捷键按键徽章 |
| `<x-ui::editor>` | 富文本所见即所得编辑器（含可编辑代码块节点） |

---

## 2. 组合结构与插槽

- **单标签 + 命名插槽**：
  - 默认插槽 `{{ $slot }}`：当未传 `code` prop 时作为代码源文本（服务端先经 `UiAttributes::stripMorphMarkers()` 剥离 Livewire Morph 注释，再 `html_entity_decode(..., ENT_QUOTES | ENT_HTML5, 'UTF-8')` 并 `trim()`）。
  - 命名插槽 `x-slot:actions`（可选）：注入标题栏右侧的附加动作（位于复制按钮左侧）；只要传入 `actions`、或 `title` / `language` 非空即渲染顶栏 `code-block-header`。
- **关键渲染元素与公开 Slot**：
  - `data-slot="code-block"`：外层卡片容器 `<div>`，挂载 `x-data="uiCodeBlock()"`
  - `data-slot="code-block-header"` / `-heading` / `-title` / `-language` / `-actions`：条件顶栏结构
  - `data-slot="code-block-body"`：代码主体容器
  - `data-slot="code-block-floating-actions"`：无顶栏且 `copyable="true"` 时的右上角悬浮复制容器
  - `data-slot="code-block-copy"`：复制按钮（复用 `partials/code-copy-button.blade.php`）
  - `data-slot="code-block-pre"`：`<pre tabindex="0" dir="ltr">`，固定 LTR 方向且可键盘聚焦滚动
  - `data-slot="code-block-code"`：`<code x-ref="code">`，`lineNumbers="true"` 时每行包裹 `<span data-slot="code-block-line">`

### 典型用法示例
```blade
<x-ui::code-block
    title="routes/web.php"
    language="php"
    line-numbers
    :code="$snippet"
>
    <x-slot:actions>
        <x-ui::button size="xs" variant="ghost" wire:click="download">下载</x-ui::button>
    </x-slot:actions>
</x-ui::code-block>
```

---

## 3. Props 与正交契约

### Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `code` | `mixed` | `null` | 显式代码字符串；非 `null` 时优先于默认插槽，不做 HTML 实体解码，仅归一化换行符 `\r\n? -> \n` |
| `title` | `?string` | `null` | 顶栏标题/文件名（空白字符串视为无） |
| `language` | `?string` | `null` | 顶栏语言标识徽章（空白字符串视为无） |
| `copyable` | `bool` | `true` | 是否显示复制按钮与 `aria-live` 播报节点 |
| `wrap` | `bool` | `false` | 开启自动换行（`data-wrap` -> `white-space: pre-wrap; word-break: break-word;`） |
| `lineNumbers` | `bool` | `false` | 开启行号显示（`data-numbered`，通过 CSS `counter(ui-code-line)` 渲染伪元素行号） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 全部宿主属性（`class`、`id`、`@copied` 等）透传至根节点 `<div data-slot="code-block">`。

---

## 4. 数据流、状态机与核心交互

### 复制状态机（`uiCodeBlock`）
1. 点击复制按钮触发 `copy()`，读取 `this.$refs.code?.textContent ?? ''`（因为行号通过 CSS `::before` 伪元素生成，不会被读入 `textContent`）。
2. 调用原生 `navigator.clipboard.writeText(text)`（依赖 **Modern Browser Baseline**，无旧版 `execCommand` 降级）。
3. 写入成功后：
   - 若组件尚未销毁，设 `copied = true`（切换 `check` 图标、`copied` 文案、成功色文本与 `aria-live` 播报）。
   - 向外派发 `copied` 事件（`detail: { text }`）。
   - 启动定时器（默认 `1800ms`）自动恢复 `copied = false`；重复点击会重置计时器；组件 `destroy()` 时清除定时器并置 `destroyed = true`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `copied` | `{ text: string }` | 剪贴板写入成功时 |

---

## 5. 无障碍与边界条件

### 键盘交互
| 焦点区域 | 按键 | 行为 |
| --- | --- | --- |
| `<pre data-slot="code-block-pre" tabindex="0">` | 方向键 / `PageUp` / `PageDown` | 允许键盘用户聚焦并横向/纵向滚动长代码 |
| 复制按钮 | `Enter` / `Space` | 执行 `copy()` |

### ARIA 与焦点契约
- 复制按钮动态切换 `aria-label`（`__('ui::ui.copy')` / `__('ui::ui.copied')`）。
- 底部隐藏节点 `<span data-slot="sr-only" aria-live="polite">` 在复制成功时向屏幕阅读器播报已复制提示。
- `<pre>` 强制设置 `dir="ltr"`，确保在 RTL 页面中代码排版与标点方向不被反转。

### 关键边界场景
- **触屏设备悬浮按钮可见性**：无顶栏模式下，悬浮复制按钮默认 `opacity: 0.72`（悬停/聚焦/已复制时为 `1`）；在 `@media (pointer: coarse)` 触屏设备上常驻 `opacity: 1`。
- **行号不可选中**：`code-block-line::before` 设置 `user-select: none`，用户手动拖选代码复制时也不会选中行号。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，代码字号 `--text-xs`、行高 `1.65`、`tab-size: 4`。
- 关键 **Theme Token**：`--radius-xl`、`--radius-md`、`--radius-sm`、`--border-color-default`、`--background-color-surface`、`--background-color-surface-sunken`、`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--text-color-disabled`、`--background-color-muted`、`--text-color-success`、`--color-focus`、`--shadow-control`、`--font-mono`、`--ring-color-focus`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **现代剪贴板 API**：直接使用 `navigator.clipboard.writeText`，无旧版 `execCommand` 降级。
- [ ] **纯 CSS 行号**：行号由 `::before` 伪元素生成且 `user-select: none`，手动拖选与一键复制均不夹带行号。
- [ ] **可聚焦滚动与 LTR 锁定**：`<pre tabindex="0" dir="ltr">` 兼顾键盘滚动无障碍与 RTL 页面代码方向保护。

### 需要您重点确认的潜在疑问 / 边界行为
1. **默认插槽传码时的 `html_entity_decode` 二次解码风险**：
   - **当前实现**：未传 `code` prop 时，模板对默认插槽执行 `html_entity_decode(..., ENT_QUOTES | ENT_HTML5, 'UTF-8')`。若代码中本身包含 HTML 实体字面量（如 `&amp;copy;`），会被解码；反之若在插槽中写了原始 `<div class="a">` 未转义，Blade 直接输出 HTML 标签会被当作代码文本处理。
   - **待确认**：是否应在文档中强烈建议动态/含 HTML 实体代码统一走 `:code="$str"` prop，插槽仅用于简单静态片段？
2. **复制超时时间未暴露为 Blade prop**：
   - **当前实现**：`code-block.js` 支持 `config.timeout`（默认 `1800` ms），但 `code-block.blade.php` 硬编码调用 `uiCodeBlock()` 未透出参数。
   - **待确认**：固定 `1800ms` 是否足够，无需新增 `timeout` prop？
3. **非安全上下文（HTTP）下点击复制无反馈**：
   - **当前实现**：`navigator.clipboard?.writeText` 不存在或权限被拒时静默 `return`，按钮状态无变化。
   - **待确认**：是否符合 **Modern Browser Baseline** 预期（假定生产环境为 HTTPS），无需额外错误态？
