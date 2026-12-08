# Textarea（多行文本域）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::textarea>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件原子组件 + **Livewire Form Control** |
| `@blaze` 策略 | `@blaze`（因需运行时读取 **Field Context** 与 Laravel `$errors`，不可静态折叠） |
| Alpine 模块 | 无（纯服务端渲染 + 原生 `<textarea>` + 原生 CSS `field-sizing: content`） |
| 关键源码 | [textarea.blade.php](../../resources/views/components/textarea.blade.php) · [textarea.css](../../assets/css/components/textarea.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) · [FormControl.php](../../src/Support/FormControl.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 封装原生多行 `<textarea>` 元素，提供统一的 **Size Scale**、校验态、禁用态、拖拽缩放方向控制（`resize`）与基于现代 CSS `field-sizing: content` 的零 JS 自动增高（`autogrow`）。
- 作为标准 **Livewire Form Control**，原生透传 `wire:model*`，并自动接入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不内置字数统计（Character Counter）或工具栏：相关附加信息由 **Host Application** 在 `<x-ui::field.description>` 或 `<x-ui::input-group>` 中自由组合。
- 不提供富文本编辑或 `@` 提及弹层：相关场景分别归属 `<x-ui::editor>` 与 `<x-ui::mentions>`。
- 不提供 JS 测高降级（`scrollHeight` 计算）：`autogrow` 直接依赖 **Modern Browser Baseline** 的原生 CSS `field-sizing: content`（遵循 ADR-0003）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::textarea>` | 轻量原生多行 `<textarea>`，支持 `resize` 与 `autogrow` |
| `<x-ui::input>` | 单行文本输入 |
| `<x-ui::input-group>`（`.textarea`） | 带顶部/底部工具栏或操作按钮的多行输入组合壳 |
| `<x-ui::mentions>` | 支持 `@` 触发候选列表的多行提及输入 |
| `<x-ui::editor>` | 基于 Tiptap 的所见即所得富文本编辑器 |

---

## 2. 组合结构与插槽

- **单节点根元素**：直接渲染单个 `<textarea ...>{{ $textareaContent }}</textarea>`，无外层 wrapper `<div>`。
- **默认插槽 `{{ $slot }}`**：可用于传入初始文本内容（非空时优先级高于 `value` prop；会自动调用 `UiAttributes::stripMorphMarkers()` 剥离 Livewire Morph 注释标记）。
- **公开 Slot**：
  - `data-slot="textarea"`（根节点；通过 `<x-ui::input-group.textarea>` 调用时会被覆写为 `data-slot="input-group-control"`）。

### 典型用法
```blade
<x-ui::field name="bio">
    <x-ui::field.label>个人简介</x-ui::field.label>
    <x-ui::textarea wire:model="bio" rows="4" autogrow resize="none" placeholder="介绍一下自己..." />
    <x-ui::field.description>支持自动随内容增高。</x-ui::field.description>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验（`ComponentSize::CONTROL`）；非法值抛 `InvalidArgumentException` | 控制内边距、字号与圆角 |
| `value` | `mixed` | `null` | 仅在默认插槽为空且未绑定 `wire:model*` 时转义输出 `(string) $value` | 初始纯文本值 |
| `resize` | `string` | `'vertical'` | 仅接受 `'none'` \| `'vertical'` \| `'horizontal'` \| `'both'`；非法值静默回退 `'vertical'` | 控制 CSS `resize` 拖拽行为，输出 `data-resize` |
| `autogrow` | `bool` | `false` | 真值时输出 `data-autogrow` | 开启原生 CSS `field-sizing: content` 自动随内容增高 |

### 隐式支持的内部控制属性（由 `UiAttributes::control()` 消费并剔除）
- 与 `<x-ui::input>` 完全一致：`invalid`、`error-key`、`error-bag`、`disabled`、`required`、`aria-describedby`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（默认 `md`）。

### 属性透传规则
- 剔除 `UiAttributes::INTERNAL_CONTROL_ATTRS` 后透传全部原生属性（`wire:model*`、`rows`、`cols`、`maxlength`、`placeholder`、`readonly`、`wrap`、`class`、`id`、`aria-*`、`data-*` 等）。

---

## 4. 数据流、状态机与核心交互

### 初始内容解析优先级
1. **默认插槽非空**：先剥离 Livewire Morph 注释标记（`UiAttributes::stripMorphMarkers((string) $slot)`），若 `trim($slotContent) !== ''`，以 `HtmlString` 原样输出插槽内容。
2. **`value` prop 兜底**：若插槽为空、未声明 `wire:model*` 且 `$value !== null`，按普通字符串转义输出 `(string) $value`。
3. **空内容 / Livewire 托管**：绑定 `wire:model*` 且无插槽内容时输出空字符串，由 Livewire 4 完全接管值同步。

### Livewire 4 与 Field Context 集成
- `wire:model*` 直接透传至原生 `<textarea>`，零 Alpine 中转层。
- 自动继承 **Field Context** 的 `id`、`aria-describedby`、`disabled`、`required`、无 `wire:model*` 时的 `name`，以及基于 `$errors` 的 `data-invalid` / `aria-invalid="true"`。

### 对外事件清单
- 完全遵循原生 `<textarea>` DOM 事件（`input`、`change`、`focus`、`blur` 等），无自定义 `ui-*` 事件。

---

## 5. 无障碍与边界条件

### 键盘与焦点
- 100% 保留原生 `<textarea>` 的多行编辑、回车换行、选区、IME 组合输入与无障碍读屏行为。
- `:focus-visible` 显示 `--color-focus` 边框与 `--ring-color-focus`。

### 关键边界场景
- **自动增高与最大高度限制**：`autogrow` 启用 `field-sizing: content` 后，默认下限为 `min-height: 4rem`；若需限制最高高度（防超长文本撑满屏幕），由 **Host Application** 直接传入 Tailwind 工具类（如 `max-h-60`）。
- **禁用态**：`:disabled` 或 `[data-disabled]` 应用 `--background-color-muted-subtle` 背景、`--text-color-disabled` 文字、`opacity: 0.7`、`cursor: not-allowed; pointer-events: none;`。
- **插槽含 Livewire 注释**：未传实际文本但 Blade 编译器插入了 `<!--[if BLOCK]><![endif]-->` 时，`stripMorphMarkers()` 确保其被视为空插槽，避免 `<textarea>` 内部渲染出原始注释文本。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`（[textarea.css](../../assets/css/components/textarea.css)），核心 **Theme Token**：
  - 尺寸与圆角：`min-height: 4rem`、`--radius-lg`（`md`/`lg`）、`--radius-md`（`xs`/`sm`）、`--text-sm{,-xs,-sm}`
  - 表面与状态：`--background-color-field`、`--border-color-strong`、`--border-color-emphasis`、`--text-color-default`、`--text-color-muted`、`--background-color-muted-subtle`、`--text-color-disabled`、`--color-focus`、`--ring-color-focus`、`--color-danger`、`--ring-color-invalid`
  - 行为钩子：`[data-resize='none|vertical|horizontal|both']`、`[data-autogrow]`（`field-sizing: content`）

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单节点无冗余包裹**：直接渲染原生 `<textarea>`。
- [ ] **纯 CSS 自动增高**：`autogrow` 仅依赖 `field-sizing: content`，零 JS 测高。
- [ ] **Livewire Morph 注释防护**：插槽判空前自动剥离 `<!--[if BLOCK]>` 注释标记，防止注释泄露到文本域内容中。
- [ ] **完整 Field Context 与 `$errors` 集成**：与 `<x-ui::input>` 保持完全一致的错误键和禁用/必填继承逻辑。

### 需要您重点确认的潜在疑问 / 边界行为
1. **插槽内容与 `wire:model*` 同时存在时的行为**：
   - **当前实现**：`textarea.blade.php` 中，当绑定 `wire:model*` 时仅抑制了 `value` prop，但如果宿主在 `<x-ui::textarea wire:model="bio">默认文案</x-ui::textarea>` 中写了默认插槽内容，插槽仍会被渲染进 `<textarea>` 标签体。
   - **待确认**：是否需要与 `value` 保持一致（存在 `wire:model*` 时忽略插槽内容），还是保留插槽作为高优先级覆写手段？
2. **默认插槽内容以 `HtmlString` 原样输出**：
   - **当前实现**：`$textareaContent = new HtmlString($slotContent)` 直接将 Blade 已编译的插槽字符串输出。常规 `{{ $text }}` 在插槽内已被转义，安全无虞；但若插槽内包含原始 HTML 标签会按 HTML 字符串写入文本域。
   - **待确认**：维持 Blade 标准插槽转义约定即可？
