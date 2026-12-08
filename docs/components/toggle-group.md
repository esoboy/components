# ToggleGroup（切换按钮组）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::toggle-group>`（子组件：`.item`） |
| 分类 | 基础动作与排版 |
| 组件形态 | **Composable Component** + **Livewire Form Control** |
| `@blaze` 策略 | 根组件与 `.item` 均为 `@blaze`（消费 **Field Context** 与动态状态，不折叠） |
| Alpine 模块 | `uiToggleGroup`（[toggle.js](../../assets/js/components/toggle.js)） |
| 关键源码 | [toggle-group/index.blade.php](../../resources/views/components/toggle-group/index.blade.php) · [toggle-group/item.blade.php](../../resources/views/components/toggle-group/item.blade.php) · [toggle.css](../../assets/css/components/toggle.css) · [toggle.js](../../assets/js/components/toggle.js) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 将一组 `<x-ui::toggle-group.item>` 组织为单选（可反选置空）或多选（数组集合）的切换按钮组，统一控制 `variant`、`size`、`orientation`、整体 `disabled` 与方向键循环焦点导航。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向绑定标量或数组值，并自动融入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不接受 `:options` 数组快捷传参：所有子项由 **Host Application** 在默认插槽中通过 `<x-ui::toggle-group.item>` 声明（遵循 ADR-0006）。
- 不承担强制必选单选语义（单选模式下点击已选中项会取消选中并置 `null`）：若需要标准单选框组且不可取消选中，应使用 `<x-ui::radio-group>`。
- 不渲染传统 HTTP 表单隐藏域（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::toggle-group>` | 按钮式单选（可取消）/多选切换组，支持方向键导航与 `wire:model*` |
| `<x-ui::toggle>` | 单个独立的二元布尔切换按钮 |
| `<x-ui::button-group>` | 无状态的动作按钮拼接容器 |
| `<x-ui::radio-group>` | 标准单选组（`role="radiogroup"` / `role="radio"`），选中后不可通过再次点击置空 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::toggle-group>` | `<div role="group">` | `toggle-group` | 根容器，挂载 `x-data="uiToggleGroup(...)"`、`x-modelable="value"` 与键盘导航监听 |
| `<x-ui::toggle-group.item>` | `<button type="button">` | `toggle-group-item` | 组内单个切换项，绑定 `data-value`、`aria-pressed`、`data-pressed` 与点击切换 |

### 典型组合结构
```blade
{{-- 单选对齐工具栏 --}}
<x-ui::toggle-group wire:model.live="align" variant="outline" size="icon-sm" aria-label="文本对齐">
    <x-ui::toggle-group.item value="left" aria-label="左对齐"><x-ui::icon name="align-left" /></x-ui::toggle-group.item>
    <x-ui::toggle-group.item value="center" aria-label="居中"><x-ui::icon name="align-center" /></x-ui::toggle-group.item>
    <x-ui::toggle-group.item value="right" aria-label="右对齐"><x-ui::icon name="align-right" /></x-ui::toggle-group.item>
</x-ui::toggle-group>

{{-- 多选格式工具栏 --}}
<x-ui::toggle-group wire:model="formats" multiple variant="default" size="sm" aria-label="文字样式">
    <x-ui::toggle-group.item value="bold">加粗</x-ui::toggle-group.item>
    <x-ui::toggle-group.item value="italic">斜体</x-ui::toggle-group.item>
    <x-ui::toggle-group.item value="underline" disabled>下划线</x-ui::toggle-group.item>
</x-ui::toggle-group>
```

---

## 3. Props 与正交契约

### `<x-ui::toggle-group>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验，仅允许 `['default', 'outline']`；非法值抛 `InvalidArgumentException` | 统一控制组内子项形态；`outline` 模式下自动合并相邻边框与内侧圆角 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验，允许 `ComponentSize::BUTTON`；非法值抛 `InvalidArgumentException` | 统一控制组内所有子项尺寸 |
| `value` | `mixed` | `null` | `multiple="true"` 时非数组值归一化为 `[]` | 初始选中值（单选为标量/`null`，多选为数组） |
| `multiple` | `bool` | `false` | 布尔强转 `(bool) $multiple` | 是否允许多选 |
| `orientation` | `string` | `'horizontal'` | 仅严格匹配 `'vertical'` 时输出 `vertical`，其余静默回退为 `'horizontal'` | 布局与方向键导航轴向 |
| `disabled` | `bool` | `false` | 经 `UiAttributes::resolveBool()` 转换 | 整体禁用该切换组及全部子项 |

### `<x-ui::toggle-group.item>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `mixed`（必填） | — | 转字符串 `(string) $value` 输出至 `data-value` 并传入 JS | 当前项的值；匹配按字符串等价（`String(a) === String(b)`）比较 |

> 单个 `.item` 还支持透传 `disabled` 属性（会与父组 `disabled` 以及 **Field Context** 的 `$field?->disabled` 取逻辑或）。

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `outline`（默认 `default`），通过父级 `data-variant` 级联作用于子项。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：支持 `ComponentSize::BUTTON` — `xs` | `sm` | `md` | `lg` | `icon-xs` | `icon-sm` | `icon` | `icon-lg`（默认 `md`），通过父级 `data-size` 级联作用于子项。

### 属性解析与透传规则
- 根节点经 `UiAttributes::control()` 解析 **Field Context** 与 `$errors`，随后剥离 `INTERNAL_CONTROL_ATTRS` 以及 `name`、`required`、`disabled`、`aria-invalid`（避免在 `role="group"` 上输出非法原生控件属性），保留 `id`、`aria-describedby`、`data-disabled`、`data-invalid`、`data-required` 及宿主透传属性（如 `wire:model*`、`aria-label`、`class`）。
- `.item` 剥离 `disabled` 后由模板显式控制原生 `disabled` 与 `x-bind:disabled="disabled || ..."`，其余属性（如 `aria-label`、`class`、`title`）直接透传到 `<button>`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点通过 `x-modelable="value"` 与 `wire:model*` 同步；单选时同步标量或 `null`，多选时同步数组。
- **Field Context 集成**：根节点自动继承 `FieldContext` 的 `disabled`、`required`、`aria-describedby`、`id` 与 `$errors` 校验态（`data-invalid`）；子项 `.item` 亦读取 `FieldContext::current()?->disabled` 作为首屏 SSR 禁用兜底。
- **问卷分步校验联动**：在 `init()` 中调用 `attachStepValidation(this, { required: this.required, isEmpty: () => this.selectedValues().length === 0 })`，未选任何项时阻断进入下一步并聚焦组内首个可用按钮。

### 客户端状态流程
1. **选中判断（`isPressed(candidate)`）**：
   - 多选模式：调用 `hasValue(this.value, String(candidate))`（数组元素按字符串比对）。
   - 单选模式：校验 `hasScalarValue(this.value) && String(this.value) === String(candidate)`。
2. **切换值（`toggle(candidate)`）**：
   - 若父组禁用（`this.disabled || isDisabled(this.$root)`），直接返回。
   - 多选模式：调用 `toggleListValue(this.value, candidate)` 返回新数组（存在则移除，不存在则追加）。
   - 单选模式：若当前已按下则置为 `null`（取消选中），否则设为 `candidate`。
   - 向根节点派发 `change` 事件（`detail: { value: this.value }`）。
3. **键盘方向导航（`onGroupKeydown(event)`）**：
   - 仅收集归属当前根节点的可见且未禁用子项（`el.closest('[data-slot="toggle-group"]') === this.$root`，防止嵌套组误跨界）。
   - 调用 `navigateItems(event, items, { orientation: this.orientation, loop: true })` 移动焦点并 `scrollIntoView({ block: 'nearest', inline: 'nearest' })`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value: string \| null \| string[] }` | 点击任意可用子项切换值时 |
| `ui-invalid` | `{ message: string }` | 问卷分步必填校验失败时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 轴向 / 场景 | 按键 | 行为 |
| --- | --- | --- |
| `orientation="horizontal"`（LTR） | `ArrowRight` / `ArrowLeft` | 焦点循环移至下一个 / 上一个可用子项（仅移焦，不自动切换选中） |
| `orientation="horizontal"`（RTL） | `ArrowLeft` / `ArrowRight` | 自动反转方向，循环移至下一个 / 上一个可用子项 |
| `orientation="vertical"` | `ArrowDown` / `ArrowUp` | 焦点循环移至下一个 / 上一个可用子项 |
| 任意轴向 | `Home` / `End` | 焦点跳至第一个 / 最后一个可用子项 |
| 聚焦任意子项 | `Enter` / `Space` | 触发原生按钮点击，切换该项选中状态 |

### ARIA 与焦点管理
- 根节点输出 `role="group"`；**Host Application** 应提供 `aria-label` 或 `aria-labelledby`。
- 每个子项输出 `aria-pressed="true|false"` 与 `data-pressed`。
- 子项 `:focus-visible` 自动抬升 `position: relative; z-index: 1;`，确保在 `variant="outline"` 的 `-1px` 负边距拼接下聚焦环不被相邻按钮遮挡。

### 禁用态与关键边界场景
- **整组禁用 vs 单项禁用**：整组禁用时根节点挂 `data-disabled`（`pointer-events: none`），且所有子项通过 `x-bind:disabled="disabled || ..."` 同步进入原生禁用态；单项禁用时仅该按钮置 `disabled` 且在键盘导航中被 `visibleItems()` 自动跳过。
- **标量值类型兼容**：Blade 统一将子项 `value` 转为字符串 `(string) $value`，`isPressed` 亦采用字符串等价比较，兼容服务端传入整型 ID（如 `1` 匹配 `"1"`）；但单选重新点击选中或 `toggleListValue` 追加后回写给 Livewire 的值类型为 `string`。

---

## 6. 样式与主题契约

- 复用 [toggle.css](../../assets/css/components/toggle.css) 的 `@layer components` 规则。
- 布局差异：
  - `variant="default"`：子项间保留 `gap: 0.25rem`，各自保持完整圆角。
  - `variant="outline"`：`gap: 0`，按 `data-orientation` 使用逻辑属性消除相邻内侧圆角并叠加 `-1px` 负边距（水平 `margin-inline-start: -1px`，垂直 `margin-block-start: -1px`）。
- 校验错误态：`[data-slot='toggle-group'][data-invalid]` 在容器外圈显示 `--ring-color-invalid`，并将内部所有子项边框置为 `--color-danger`。
- 关键 **Theme Token**：与 `<x-ui::toggle>` 完全一致（`--spacing (h-6..9) *`、`--radius-lg*`、`--text-sm*`、`--size-icon-*`、`--border-color-strong`、`--background-color-muted*`、`--color-focus`、`--color-danger`、`--ring-color-focus`、`--ring-color-invalid`）。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明**：无 `:options` 数组快捷模式，通过 `<x-ui::toggle-group.item>` 自由声明子项与图标。
- [ ] **父级属性级联**：`variant`、`size`、`disabled` 均在根节点统一声明，通过 CSS 属性选择器与 Alpine 作用域自动影响全部子项。
- [ ] **方向键循环导航与 RTL 适配**：支持水平/垂直方向键、`Home`/`End` 循环移焦与 RTL 自动反转。
- [ ] **纯 Livewire 数据流**：支持 `wire:model*` 单选与多选数组同步，支持 **Field Context** 与问卷分步校验。

### 需要重点确认的潜在疑问 / 边界行为
1. **`FieldContext` 的 `id` 落在外层 `<div>` 上，导致 `<x-ui::field.label>` 点击无法聚焦子按钮**：
   - **当前实现**：`UiAttributes::control()` 将 `field->id` 合并到了 `<div data-slot="toggle-group">` 根容器上，而 `<div>` 本身不可聚焦，点击关联的 `<label for="...">` 不会将焦点移入首个 `<x-ui::toggle-group.item>`。
   - **待确认**：是否需要改为通过 `aria-labelledby` 关联字段标签，或保持现状？
2. **缺少 Roving Tabindex（漫游 `tabindex`）**：
   - **当前实现**：组内所有未禁用 `<button>` 均保持默认 `tabindex="0"`。用户按 `Tab` 键时会逐个经过组内每一个按钮，同时又支持方向键在组内移动。
   - **待确认**：对于工具栏场景，是否期望保持“所有按钮可 Tab + 方向键辅助”，还是改为 WAI-ARIA Toolbar 模式的漫游 `tabindex`（仅当前项 `0`，其余 `-1`）？
3. **多选模式下 `value` 变更后的类型归一化**：
   - **当前实现**：Blade 将每个 `.item` 的 `value` 强转为字符串（`(string) $value`），因此在多选模式点击新增项或单选点击选中后，回传给 Livewire 的值恒为字符串（例如 `:value="1"` 回传 `"1"`），与初始整型数组 `[1]` 混用时可能出现类型差异。
   - **待确认**：在文档中明确约定 `value` 为字符串，还是允许在 JS 中保留原始类型？
4. **问卷校验失败与服务端校验在 `aria-invalid` 上的不一致**：
   - **当前实现**：服务端渲染时 `toggle-group/index.blade.php` 刻意 `unset($meta['aria-invalid'])`（因 `role="group"` 不宜直接挂 `aria-invalid`）；但在 `<x-ui::questionnaire>` 客户端校验失败时，`bindStepValidation` 会在 `$root` 上写入 `aria-invalid="true"`。
   - **待确认**：是否应在 `bindStepValidation` 中针对非输入容器跳过 `aria-invalid`，以与服务端渲染契约保持一致？
