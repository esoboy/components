# Mentions（提及输入框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::mentions>`（子组件：`.item`） |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | **Composable Component** + **Livewire Form Control** |
| `@blaze` 策略 | 根组件与 `.item` 均为 `@blaze` |
| Alpine 模块 | `uiMentions`（[mentions.js](../../assets/js/components/mentions.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)）与 `search.js`（[search.js](../../assets/js/core/search.js)） |
| 关键源码 | [mentions/index.blade.php](../../resources/views/components/mentions/index.blade.php) · [mentions/item.blade.php](../../resources/views/components/mentions/item.blade.php) · [mentions.js](../../assets/js/components/mentions.js) · [mentions.css](../../assets/css/components/mentions.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供支持特定触发字符（默认 `@`，可自定义如 `#`）的多行文本提及输入控件，在用户输入触发词时弹出 Top Layer 候选建议浮层，支持本地模糊过滤、远程防抖搜索、键盘导航选中及自动回插 `@value ` 与光标定位。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 `wire:model*` 双向绑定，并自动接入 **Field Context** 与 `<x-ui::questionnaire>` 分步校验。

### 明确不负责（与宿主应用的边界）
- 不接受 `:options` / `:users` 数据数组传参：候选项列表完全由 **Host Application** 在默认插槽中以 `<x-ui::mentions.item>` 组合声明（遵循 ADR-0006）。
- 不负责后端成员/标签查询或富文本高亮 Token 渲染：控件输出纯文本字符串（如 `"Hello @alice "`），远程检索与服务端提及解析由宿主 Livewire 组件承担。
- 不支持多触发字符并存：单个 `<x-ui::mentions>` 实例仅监听一个 `trigger` 字符串。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::mentions>` | 多行纯文本 `<textarea>` + 触发符候选浮层，选中后向文本流内插 `@value ` |
| `<x-ui::textarea>` | 普通多行纯文本输入，无触发词与候选浮层 |
| `<x-ui::combobox>` | 结构化单选/多选检索控件，输出选中的值或数组，而非自由段落文本 |
| `<x-ui::editor>` | 富文本所见即所得编辑器 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 部位 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::mentions>` | `<div>` | `mentions` | 根节点，挂载 `x-data="uiMentions(...)"`、`x-modelable="value"` 与 `x-on:click.outside="close()"` |
| 内部文本域 | `<textarea>` | `textarea` | 复用标准 `textarea` 视觉表面与 `data-size`，承载文本输入、光标定位与键盘导航 |
| 候选浮层面板 | `<div popover="manual" wire:ignore.self role="listbox">` | `mentions-content` / `mentions-empty` | 锚定在文本域下方（`side="bottom"`、`align="start"`、`offset="6"`）的 Top Layer 建议列表与空态提示 |
| `<x-ui::mentions.item>` | `<button type="button" role="option">` | `mentions-item` | 单个候选项，支持自定义插槽内容（如头像 + 昵称）与 `disabled` 禁用态 |

### 典型组合结构
```blade
<x-ui::field name="comment">
    <x-ui::field.label>评论</x-ui::field.label>
    <x-ui::mentions wire:model="comment" trigger="@" placeholder="输入 @ 提及成员...">
        @foreach ($members as $member)
            <x-ui::mentions.item :value="$member->handle" :label="$member->name">
                <x-ui::avatar size="xs" :src="$member->avatar" :fallback="$member->initials" />
                <span>{{ $member->name }}</span>
            </x-ui::mentions.item>
        @endforeach
    </x-ui::mentions>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### `<x-ui::mentions>` Props 清单

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `size` | `string` | `'md'` | 控件尺寸，经 `ComponentSize::resolve()` 校验并透传至内部 `<textarea data-size>` |
| `value` | `string` | `''` | 初始文本值 |
| `trigger` | `string` | `'@'` | 唤起候选浮层的触发前缀字符（支持单字符或多字符前缀） |
| `remote` | `bool` | `false` | 是否启用远程搜索模式（关闭本地隐藏过滤，改由防抖 `search` 事件驱动宿主刷新候选项） |
| `debounce` | `int` | `250` | 远程模式下 `search` 事件防抖毫秒数 |
| `rows` | `int` | `3` | 内部 `<textarea>` 的 `rows` 属性 |
| `placeholder` | `?string` | `null` | 文本域占位文案 |
| `emptyText` | `?string` | `null` | 无匹配候选项时的空态提示，默认读取翻译 `__('ui::ui.empty.matches')` |

### `<x-ui::mentions.item>` Props 清单

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `mixed`（必填） | — | 选中后实际插入文本域的值（拼成 `${trigger}${value} `），存入 `data-value` |
| `label` | `?string` | `null` | 展示与本地搜索标签（存入 `data-label`）；未传时自动提取插槽纯文本（剥离 Morph 标记与 HTML 标签） |
| `disabled` | `bool` | `false` | 禁用该候选项（输出 `disabled`、`data-disabled`、`aria-disabled="true"`），跳过高亮与选择 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传规则
- 通过 `UiAttributes::splitControl` 拆分：
  - 根节点接收 `wire:model*`、`class`、`data-slot="mentions"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性。
  - 内部 `<textarea>` 接收 `id`、`rows`、`placeholder`、`aria-describedby`、`aria-label`、`aria-labelledby`、`data-invalid`、`aria-invalid`、`disabled`、`required`。

---

## 4. 数据流、状态机与核心交互

### 触发词识别与状态流转
1. **输入检测（`onInput`）**：
   - 若禁用或处于 IME 输入法组合态（`isComposingEvent`）则直接跳过。
   - 截取光标前文本 `before = value.slice(0, caret)`，查找最后一次出现 `trigger` 的位置 `triggerIdx`。
   - **合法触发条件**（三者须同时满足，否则立即 `close()`）：
     1. 存在 `triggerIdx !== -1`；
     2. `trigger` 位于文本开头（`triggerIdx === 0`），或其紧邻前一个字符为空白符（`/\s/.test(prevChar)`），避免邮箱地址如 `a@b.com` 误触发；
     3. `trigger` 与光标之间的查询串 `afterTrigger` 不包含空白符（`!/\s/.test(afterTrigger)`）。
   - 满足条件后记录 `_mentionStart = triggerIdx`、`query = afterTrigger`，执行 `_filterItems()` 并打开 `popover="manual"` 浮层；若 `remote="true"` 则按 `debounce` 调度 `search` 事件。
2. **本地过滤 vs 远程过滤**：
   - 本地模式：使用 `matchesSearch` 对 `data-label + data-value + textContent` 执行匹配，未命中项挂 `data-hidden`，更新 `visibleCount`（为 `0` 时展示 `mentions-empty`）并同步首项高亮。
   - 远程模式：不隐藏 DOM 项，`MutationObserver` 仅在面板打开期间监听 `panel` 子节点变化，宿主重渲染 `<x-ui::mentions.item>` 后自动重算 `visibleCount` 与高亮。
3. **选中回插（`pick(val)`）**：
   - 使用 `x-on:mousedown.prevent="pick(...)"` 避免点击候选项导致 `<textarea>` 失焦。
   - 将 `[this._mentionStart, caret)` 替换为 `${this.trigger}${val} `（自动附带尾随空格），关闭面板。
   - 在 `$nextTick` 中回写 `textarea.value`、恢复焦点、将光标精准移至插入文本末尾并派发原生 `input` 事件，同时在根节点派发 `mention` 与 `change` 事件。

### Livewire 4 Morph 保护与清理
- 浮层面板声明 `wire:ignore.self`，保护原生 `popover="manual"` 打开状态不被 Livewire Morph 重置，同时允许内部 `<x-ui::mentions.item>` 列表动态刷新。
- `destroy()` 时取消防抖定时器、断开列表 `MutationObserver`、销毁分步校验器并释放 `uiPopover` 定位追踪。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `mention` | `{ value, trigger }` | 通过点击或键盘选中某个候选项并完成插入时 |
| `change` | `{ value }` | 选中候选项插入后，或 `<textarea>` 触发原生 `change` 时 |
| `search` | `{ query, trigger }` | 仅 `remote="true"` 时，在合法触发区间内输入查询词按 `debounce` 防抖派发 |

---

## 5. 无障碍与边界条件

### 键盘交互表（面板打开且非 IME 组合态时）
| 按键 | 行为 |
| --- | --- |
| `ArrowDown` / `ArrowUp` | 循环移动候选列表高亮项（跳过禁用与隐藏项），同步更新 `aria-activedescendant` |
| `Enter` / `Tab` | 选中当前高亮项（无高亮时选首个可见项）并插入文本 |
| `Escape` | 阻止默认行为与冒泡，关闭候选浮层（焦点保持在文本域内） |

### ARIA 与焦点契约
- 候选浮层声明 `role="listbox"`，每个候选项声明 `role="option"`；`createHighlightMethods` 自动为高亮项分配唯一 `id` 并同步至 `<textarea>` 的 `aria-activedescendant`。
- 悬停与键盘高亮互斥：`[data-slot='mentions-content']:not([data-has-highlight]) [data-slot='mentions-item']:hover` 配合 `onListPointerMove` 避免双高亮。

### 禁用态与边界场景
- 禁用态下 `<textarea>` 置原生 `disabled`，`onInput`、`onNativeChange`、`pick`、`_openPanel` 均短路返回。
- 输入法（IME）组合期间自动跳过 `onInput` 过滤与 `onKeydown` 截获，防止中文选词按 `Enter` 误选中提及项。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，内部文本框复用 `textarea.css` 的 `[data-slot='textarea']` 样式，浮层面板复用 `base.css` 的 `[popover][data-slot]` 表面与过渡动画。
- 关键 **Slot**：`mentions`、`mentions-content`、`mentions-item`、`mentions-empty`（以及内部复用的 `textarea`）。
- 关键 **Theme Token**：`--radius-md`、`--text-color-default`、`--text-color-muted`、`--background-color-muted`、`--text-sm`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式候选项**：通过 `<x-ui::mentions.item>` 自由组合头像、昵称与角色标签，无数组传参。
- [ ] **防误触发规则**：要求触发符位于行首或空白之后，且查询串不含空白，避免邮箱等常规文本误弹浮层。
- [ ] **远程搜索与 Morph 安全**：`popover="manual"` + `wire:ignore.self`，`MutationObserver` 仅在展开态挂载。

### 需要重点确认的潜在疑问 / 边界行为
1. **浮层锚定在文本域底部而非光标实时坐标**：
   - **当前实现**：面板声明 `data-anchor="textarea"` 与 `data-side="bottom"`，始终锚定在整个 `<textarea>` 左下角，而非输入光标（caret）所在的像素坐标；当 `rows` 较大时，建议浮层会距离正在输入的行较远。
   - **待确认**：是否刻意保持轻量的文本域级锚定（避免维护镜像 `div` 测算光标坐标的复杂度），还是后续有按光标位置定位的规划？
2. **`<textarea>` 缺少 `aria-autocomplete` / `aria-expanded` / `aria-controls` 关联**：
   - **当前实现**：`createHighlightMethods` 会向 `<textarea>` 写入 `aria-activedescendant`，但模板未在 `<textarea>` 上声明 `aria-autocomplete="list"`、`aria-expanded` 或指向 `role="listbox"` 面板的 `aria-controls`。
   - **待确认**：是否需要补充完整的 Combobox/Autocomplete ARIA 关联属性以提升读屏体验？
3. **IME 组合结束（`compositionend`）后未主动补测触发词**：
   - **当前实现**：`onInput` 检测到 `isComposingEvent(event)` 时直接 `return`，但未额外监听 `compositionend`。在部分浏览器或输入法中，若 `compositionend` 后不再触发额外 `input` 事件，输入 `@张三` 确认上屏后浮层过滤可能不会立即刷新。
   - **待确认**：是否需要在 `<textarea>` 补充 `x-on:compositionend="onInput($event)"`？
4. **仅支持单一触发字符**：
   - **当前实现**：`trigger` 为单个字符串（默认 `'@'`），不支持在同一输入框内同时响应 `@`（提及人）与 `#`（提及话题）。
   - **待确认**：当前单触发符设计是否满足全部既定场景？
