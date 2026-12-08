# TagsInput（标签输入框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::tags-input>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件复合交互 **Livewire Form Control**（非 **Composable Component**） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiTagsInput`（[tags-input.js](../../assets/js/components/tags-input.js)），依赖 [dom.js](../../assets/js/core/dom.js)、[form.js](../../assets/js/core/form.js)、[search.js](../../assets/js/core/search.js) |
| 关键源码 | [tags-input.blade.php](../../resources/views/components/tags-input.blade.php) · [tags-input.css](../../assets/css/components/tags-input.css) · [base.css](../../assets/css/base.css) · [tags-input.js](../../assets/js/components/tags-input.js) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供面向字符串数组（`string[]`）的自由输入标签控件，支持通过 `Enter`、英文逗号 `,` 或失焦提交新标签，以及点击移除按钮或空输入框按 `Backspace` 删除末尾标签。
- 支持最大标签数量上限（`max`）、重复项去重开关（`allowDuplicates`）以及 IME 中文/日文输入法组合态保护。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，并融入 **Field Context**、Laravel `$errors` 与 `<x-ui::questionnaire>` 分步必填校验。

### 明确不负责（与宿主应用的边界）
- 不提供预设选项下拉列表或远程候选联想：候选过滤与选择归属 `<x-ui::combobox>`。
- 不内置单标签正则格式校验（如邮箱格式校验）或拖拽排序：业务级校验归属宿主 Livewire 校验规则（`tags.*`）。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::tags-input>` | 自由键入任意文本生成标签数组（`string[]`），无候选下拉面板 |
| `<x-ui::combobox multiple>` | 从给定选项集合中搜索并多选，结果同样以芯片（Chip）展示在输入框内 |
| `<x-ui::input>` | 单值纯文本输入框 |

---

## 2. 组合结构与插槽

- **单文件复合结构**：无子组件、无外部插槽；内部由已添加的标签列表（Alpine `x-for` 动态渲染）与行内文本输入框组成，支持自动换行（`flex-wrap: wrap`）。
- **渲染元素与 `data-slot`**：
  - `data-slot="tags-input"`：根容器 `<div>`，挂载 `x-data="uiTagsInput(...)"`、`x-modelable="value"`，点击容器空白区域自动聚焦内部输入框。
  - `data-slot="tags-input-tag"`：单个标签芯片 `<span>`，包含文本 `<span>` 与移除按钮。
  - `data-slot="tags-input-remove"`：标签移除按钮 `<button type="button">`，内含 `<x-ui::icon name="x" size="xs" />`。
  - `data-slot="tags-input-field"`：行内草稿输入框 `<input type="text" x-ref="draft">`。

### 典型用法
```blade
<x-ui::field name="keywords" required>
    <x-ui::field.label>文章关键词</x-ui::field.label>
    <x-ui::tags-input wire:model="keywords" :max="5" placeholder="输入后按回车添加" />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制容器最小高度、内边距、圆角与字号 |
| `value` | `array` | `[]` | 非数组时归一化为空数组 `[]`，数组经 `array_values()` 重建连续索引 | 初始标签列表 |
| `max` | `?int` | `null` | JS 侧转为 `max ? Number(max) : null` | 允许的最大标签数量；达到上限后禁止继续添加 |
| `allowDuplicates` | `bool` | `false` | 布尔强转 `(bool) $allowDuplicates` | 是否允许添加完全相同（区分大小写）的重复标签 |
| `placeholder` | `?string` | `null` | 未传时默认读取翻译 `__('ui::ui.add')` | 内部输入框占位文本 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### `$attributes` 拆分与透传规则
- 使用 `UiAttributes::splitControl(attributes: $attributes, slot: 'tags-input', size: $size)`：
  - **根节点**：接收 `wire:model*`、`class`、`data-slot="tags-input"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性，剥离 `UiAttributes::COMPOSITE_ROOT_EXCEPT`。
  - **内部 `<input x-ref="draft">`** 接收：`id`（关联 `<x-ui::field.label>`）、`disabled`、`aria-required="true"`、`aria-invalid="true"`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`，宿主透传的 `wire:model*` 直接与数组 `value` 同步；内部输入框使用 `x-on:change.stop` 隔离原生输入框的 `change` 冒泡，所有标签增删变更均由根节点统一派发 `change`（`detail: { value }`）。
- **Field Context 集成**：置于 `<x-ui::field>` 内时自动继承 `id`、`aria-describedby`、`disabled`、`required` 与 `$errors` 错误态（`data-invalid` + `aria-invalid="true"`）。
- **问卷分步校验联动**：在 `init()` 中调用 `attachStepValidation`，以 `!Array.isArray(this.value) || this.value.length === 0` 判空，校验失败时将焦点引导至内部输入框 `$refs.draft`；销毁时 `destroy()` 清理校验器。

### 客户端交互流程
1. **添加标签（`add(raw = this.draft)`）**：
   - 禁用态直接返回；对输入值执行 `String(raw ?? '').trim()`，空字符串直接忽略。
   - 若设置了 `max` 且当前标签数 `>= max`，中止添加。
   - 若 `allowDuplicates === false` 且 `list.includes(tag)`，清空 `draft` 后直接返回（不派发 `change`）。
   - 否则以不可变拷贝追加新标签、清空 `draft`，并派发 `change`。
2. **删除标签（`remove(index)`）**：
   - 禁用态或索引越界直接返回；移除目标索引项、替换 `value` 数组并派发 `change`。
   - 点击标签上的删除按钮使用 `x-on:click.stop` 阻止冒泡到根节点触发重新聚焦。
3. **失焦提交**：内部输入框绑定 `x-on:blur="add()"`，当焦点离开时若草稿非空会自动提交为标签。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 成功新增或移除标签时（重复项被忽略或达到 `max` 上限时均不触发） |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 内部输入框（常规态） | `Enter` / `,` | 阻止默认行为并调用 `add()` 提交当前草稿为标签 |
| 内部输入框（草稿为空） | `Backspace` | 删除当前列表中的最后一个标签 |
| 内部输入框（IME 组合态） | 任意键 | 经 `isComposingEvent(event)` 识别组合输入态并直接放行，防止中文/日文选词回车误提交 |
| 标签移除按钮 | `Enter` / `Space` | 触发原生按钮点击，移除对应标签 |

### ARIA 与焦点管理
- 内部 `<input type="text">` 承接全部表单无障碍属性（`id`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`）。
- 每个标签的移除按钮均可键盘 Tab 聚焦，带有本地化 `aria-label="{{ __('ui::ui.remove') }}"`。
- 禁用态：根节点挂 `data-disabled`（`opacity: 0.7; pointer-events: none`），内部输入框与所有移除按钮均输出原生 `disabled`。

### 关键边界场景
- **长标签折行与弹性输入**：根容器采用 `flex-wrap: wrap`，输入框设 `flex: 1 1 6rem; min-width: 4rem;`，标签芯片设 `max-width: 100%; min-width: 0; white-space: nowrap;`。
- **循环 Key 稳定性**：`x-for` 使用 `:key="tag + '-' + idx"`，支持 `allowDuplicates="true"` 时同名标签不产生重复 Key 冲突。

---

## 6. 样式与主题契约

- 容器表面复用标准控件令牌：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`、`--radius-md`、`--background-color-field`、`--border-color-strong`、`--border-color-emphasis`、`--color-focus`、`--color-danger`、`--ring-color-focus`、`--ring-color-invalid`。
- 内部聚焦态通过 `:focus-within` 驱动外层容器边框与聚焦光环，呈现与 `<x-ui::input>` 一致的视觉反馈。
- 标签芯片与移除按钮样式在 `base.css` 中与 `<x-ui::combobox>` 共享（`[data-slot='tags-input-tag']`、`[data-slot='tags-input-remove']`），消费 `--background-color-muted`、`--text-color-default`、`--text-color-muted`、`--radius-sm`、`--text-xs`、`--spacing (size-3)`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **IME 安全**：通过 `isComposingEvent` 保护中文/日文输入法回车选词，不误触发标签提交。
- [ ] **与 Combobox 视觉一致**：标签芯片与删除按钮在 `base.css` 中与 `combobox-chip` 共享完全一致的样式规则。
- [ ] **纯 Livewire 数据流**：通过 `x-modelable="value"` 同步 `string[]` 数组，无隐藏 `<input>`，接入 `<x-ui::questionnaire>` 分步校验。
- [ ] **仅支持 `size`**：不暴露 `variant` 与 `status`，保持与 `input` / `combobox` 一致的表单控件视觉边界。

### 需要您重点确认的潜在疑问 / 边界行为
1. **达到 `max` 上限后草稿文本保留在输入框且无反馈**：
   - **当前实现**：当 `list.length >= this.max` 时，`add()` 直接 `return`，既不清空 `this.draft`，也不禁用输入框或派发超限事件，用户按回车时看起来像“没有反应”。
   - **待确认**：达到上限时是否应禁用/只读输入框（或清空草稿、挂 `data-max-reached` 状态属性）？
2. **粘贴含逗号的多标签文本不会自动拆分**：
   - **当前实现**：仅在 `keydown` 捕获 `,` 键触发 `add()`，未监听 `paste` 事件。粘贴 `"Laravel, Livewire, Alpine"` 后按回车会生成单个包含逗号的标签。
   - **待确认**：是否需要支持粘贴或 `add()` 时按分隔符自动批量拆分为多个标签？
3. **失焦（`blur`）自动提交草稿的边界**：
   - **当前实现**：输入框绑定 `x-on:blur="add()"`。如果用户输入了半截内容后点击页面其他按钮（如“取消”或点击某个已有标签的删除按钮），失焦会先将草稿自动添加为一个新标签。
   - **待确认**：失焦自动添加是否作为默认行为保留，还是希望做成可配置的 prop（如 `add-on-blur`）？
4. **移除按钮的无障碍标签不含具体标签名**：
   - **当前实现**：移除按钮固定输出 `aria-label="{{ __('ui::ui.remove') }}"`（如“移除”），屏幕阅读器用户无法区分当前聚焦的是哪一个标签的删除按钮。
   - **待确认**：是否需要动态绑定为包含标签文本的 `aria-label`（如 `x-bind:aria-label`）？
