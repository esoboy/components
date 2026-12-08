# RadioGroup（单选框组）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::radio-group>`（子组件：`<x-ui::radio-group.item>`） |
| 分类 | 表单字段与基础输入 |
| 组件形态 | **Composable Component** + **Livewire Form Control** |
| `@blaze` 策略 | 根容器与 `.item` 均为 `@blaze` |
| Alpine 模块 | 无（纯服务端渲染 + 原生 `<input type="radio">` + Livewire 4 指令协作） |
| 关键源码 | [radio-group/index.blade.php](../../resources/views/components/radio-group/index.blade.php) · [radio-group/item.blade.php](../../resources/views/components/radio-group/item.blade.php) · [radio-group.css](../../assets/css/components/radio-group.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) · [FormControl.php](../../src/Support/FormControl.php) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供基于原生 `<input type="radio">` 的组合式单选控件组，通过 `role="radiogroup"` 容器与若干 `<x-ui::radio-group.item>` 表达互斥单选语义。
- 通过 Blade `@aware` 将 `name`、`size`、`status`、`disabled`、`required` 从父容器级联至每个单选项，并自动融入 **Field Context** 与 Laravel `$errors` 校验体系。
- 支持纵向（`vertical`）网格堆叠与横向（`horizontal`）折行排列两种布局方向。

### 明确不负责（与宿主应用的边界）
- 不接受 `:options` 数组快捷传参：所有单选项、标签文本、辅助描述与卡片化排版均由 **Host Application** 在默认插槽中自由组合（遵循 ADR-0006）。
- 不内置选项标签（`label`）或描述槽位：`<x-ui::radio-group.item>` 仅渲染裸 `<input type="radio">`，与 `<x-ui::label>` 或原生 `<label>` 的配对由宿主声明。
- 不在父容器代理 `wire:model` 绑定：Livewire 的 `wire:model*` 指令需直接写在各 `<x-ui::radio-group.item>` 上（或通过原生表单分组行为协同）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::radio-group>` | 互斥单选，所有选项同时平铺可见，适合 2~6 个固定选项 |
| `<x-ui::checkbox>` | 多选或独立二元勾选，支持 `indeterminate` 半选态 |
| `<x-ui::switch>` | 即时生效的二元开关语义（`role="switch"`） |
| `<x-ui::select>` / `<x-ui::native-select>` | 选项数量较多时折叠至下拉面板的单选/多选控件 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::radio-group>` | `<div role="radiogroup">` | `radio-group` | 分组容器，承载方向布局（`data-orientation`）并向子项下发 `@aware` 上下文 |
| `<x-ui::radio-group.item>` | `<input type="radio">` | `radio-group-item` | 单个原生单选输入控件，使用 CSS `appearance: none` + `::before` 绘制选中圆点 |

### 典型组合结构
```blade
<x-ui::field name="plan" required>
    <x-ui::field.label>订阅方案</x-ui::field.label>
    <x-ui::radio-group orientation="horizontal">
        <label class="inline-flex items-center gap-2">
            <x-ui::radio-group.item wire:model="plan" value="free" />
            <span>免费版</span>
        </label>
        <label class="inline-flex items-center gap-2">
            <x-ui::radio-group.item wire:model="plan" value="pro" />
            <span>专业版</span>
        </label>
    </x-ui::radio-group>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### `<x-ui::radio-group>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | `?string` | `null` | 非空字符串生效 | 分组名称，不输出在 `<div>` 上，仅通过 `@aware` 级联给子项 `<input>` |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制尺寸刻度并级联给子项 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制选中态与聚焦环语义色板并级联给子项 |
| `orientation` | `string` | `'vertical'` | 非 `'horizontal'` 时静默回退为 `'vertical'` | 布局方向：`vertical`（纵向 Grid）或 `horizontal`（横向可折行 Flex） |
| `disabled` | `bool` | `false` | 经 `UiAttributes::resolveBool()` 解析 | 整组禁用，容器输出 `data-disabled` 并级联禁用全部子项 |
| `required` | `bool` | `false` | 经 `UiAttributes::resolveBool()` 解析 | 整组必填，容器输出 `data-required` 与 `aria-required="true"` 并级联给子项 |

### `<x-ui::radio-group.item>` Props 与 `@aware` 清单

| Prop / `@aware` | 来源 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `@props` | `mixed` | `null` | 单选项提交/绑定值；非 `null` 时转为字符串输出至 `value` 属性 |
| `checked` | `@props` | `bool` | `false` | 初始选中态（强制 `(bool) $checked`）；使用 `wire:model*` 时由 Livewire 接管 |
| `name` | `@aware` | `?string` | `null` | 继承自父容器，子项也可显式覆写 |
| `size` | `@aware` | `string` | `'md'` | 继承自父容器，经 `ComponentSize::resolve()` 校验 |
| `status` | `@aware` | `?string` | `null` | 继承自父容器，经 `ComponentStatus::resolve()` 校验 |
| `disabled` | `@aware` | `bool` | `false` | 继承自父容器，支持单选项独立禁用 |
| `required` | `@aware` | `bool` | `false` | 继承自父容器，输出原生 `required` 属性 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，回退至 `--color-primary`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。
  - `xs`：外径 `0.875rem` / 内圆点 `0.375rem`
  - `sm`：外径 `0.9375rem` / 内圆点 `0.4375rem`
  - `md`：外径 `1rem` / 内圆点 `0.5rem`
  - `lg`：外径 `1.25rem` / 内圆点 `0.625rem`

### `$attributes` 拆分与透传规则
- **`<x-ui::radio-group>`**：调用 `UiAttributes::control()` 后显式剔除 `$meta` 中的 `id`、`name`、`disabled`、`required`（避免非法属性落到 `<div>`），并从宿主 `$attributes` 中排除 `UiAttributes::INTERNAL_CONTROL_ATTRS` 以及 `name`、`disabled`、`required`。容器保留 `role="radiogroup"`、`data-orientation`、`data-size`、`data-status`、`data-disabled`、`data-invalid`、`aria-invalid`、`aria-describedby`、`data-required`、`aria-required`。
- **`<x-ui::radio-group.item>`**：调用 `UiAttributes::control()` 后，若宿主未显式传入 `id`，会 `unset($meta['id'])`，防止同组多个 `<input>` 继承相同的 **Field Context** `id` 造成重复 DOM ID；透传属性排除 `UiAttributes::INTERNAL_CONTROL_ATTRS`（`invalid`、`error-key`、`error-bag`、`aria-describedby`、`disabled`、`required`）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 双向绑定与原生 `name` 兜底
- 组件为纯原生 `<input type="radio">`，无 Alpine 状态机与 Morph 冲突风险。
- **自动 `name` 解析链**（保障原生浏览器同组互斥与方向键导航）：在 `<x-ui::radio-group.item>` 中，即便绑定了 `wire:model*`（`UiAttributes::control()` 默认在存在 `wire:model*` 时跳过写入 `name`），模板仍会按以下优先级兜底补齐 `name` 属性：
  1. 子项显式传入的 `name` 属性
  2. **Field Context** 的 `$field->name`
  3. 父容器 `<x-ui::radio-group name="...">` 经 `@aware` 传入的 `$name`
  4. 通过 `FormControl::modelPath($attributes)` 从 `wire:model*` 路径归一化提取的名称

### Field Context 与错误态传播
- 父容器与每个子项都会独立接入 `UiAttributes::control()` 与当前 `FieldContext::current()`：
  - 处于 `<x-ui::field>` 内时，容器与子项均自动继承 `aria-describedby`、`disabled`、`required` 以及 Laravel `$errors` 校验态（`data-invalid` + `aria-invalid="true"`）。
  - 独立使用（不在 `<x-ui::field>` 内）时，各子项仍可通过自身的 `wire:model*`、`name` 或 `error-key` 自动匹配 `$errors`。

### 问卷分步校验联动
- 原生 `<input type="radio" required>` 直接由 `<x-ui::questionnaire>` 的原生表单校验通道（`checkValidity()` / `reportValidity()`）识别，无需额外注册 `__uiValidate`。

### 对外事件清单
- 无自定义事件；直接使用原生 `<input type="radio">` 的 `input` / `change` 事件与 Livewire `wire:model*` 同步。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 任意未禁用的 `.item` | `Tab` / `Shift + Tab` | 移入或移出整组单选框（浏览器原生 roving tabindex：优先聚焦已选中项，否则聚焦首项） |
| 任意未禁用的 `.item` | `ArrowDown` / `ArrowRight` | 原生选中并聚焦同 `name` 组的下一可用单选项（循环） |
| 任意未禁用的 `.item` | `ArrowUp` / `ArrowLeft` | 原生选中并聚焦同 `name` 组的上一可用单选项（循环） |
| 未选中且聚焦的 `.item` | `Space` | 选中当前聚焦的单选项 |

### ARIA 与焦点管理
- 容器声明 `role="radiogroup"`，必填时输出 `aria-required="true"`，错误时输出 `aria-invalid="true"` 与 `aria-describedby`。
- 每个子项为原生 `<input type="radio">`，自带无障碍角色与选中状态语义，聚焦时通过 `:focus-visible` 显示 `--ring-color-focus` 与语义色边框。
- 为避免多个子项共享同一 `id`，子项默认不继承 **Field Context** 的 `id`；宿主应使用 `<label>` 包裹子项，或为每个子项显式分配唯一 `id` 配合 `<x-ui::label for="...">`。

### 禁用态与关键边界场景
- 整组禁用（`<x-ui::radio-group disabled>`）或单项禁用（`<x-ui::radio-group.item disabled>`）均输出原生 `disabled` + `data-disabled`，样式置 `opacity: 0.5`、`cursor: not-allowed`、`pointer-events: none`。
- 当错误态与选中态同时出现（`[data-invalid]:checked`），边框回退为 `--status-color, var(--color-primary)`，同时保留 `--ring-color-invalid` 外部错误光环，避免选中状态在视觉上消失。

---

## 6. 样式与主题契约

### 关键 `data-slot` 与状态钩子
- `[data-slot='radio-group']`：默认 `display: grid; width: 100%; gap: 0.5rem;`；`[data-orientation='horizontal']` 切换为 `display: flex; flex-wrap: wrap; align-items: center; gap: 1rem;`。
- `[data-slot='radio-group-item']`：`appearance: none` + `display: inline-grid; place-content: center;`，内部选中圆点由 `::before` 伪元素通过 `transform: scale(0)` -> `scale(1)` 过渡呈现。

### 关键 Theme Token 与状态色隔离
- 依赖令牌：`9999px (rounded-full)`、`--border-color-strong`、`--border-color-emphasis`、`--background-color-field`、`--color-primary`、`--color-primary-hover`、`--color-on-primary`、`--color-focus`、`--color-danger`、`--transition-duration-fast`、`--ease-ui`、`--ring-color-focus`、`--ring-color-invalid` 及 `--status-{solid,hover,fg}`。
- **状态色隔离**：`base.css` 对 `[data-slot='radio-group-item']:not([data-status])` 显式重置 `--status-*` 与 `--ring-color-focus`，避免嵌套在带 `data-status` 的容器（如 Alert / Card）内时被意外染色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明**：无 `:options` 数组快捷模式，选项与标签完全由宿主通过 `<x-ui::radio-group.item>` 组合。
- [ ] **原生互斥与无障碍**：即便仅传 `wire:model` 未传 `name`，子项也自动按 `field->name -> group name -> wire:model path` 补齐 `name`，确保原生方向键导航与互斥选中正常生效。
- [ ] **防止重复 ID**：在 `<x-ui::field>` 内自动剔除子项继承的共享 `fieldId`，杜绝重复 `id`。
- [ ] **正交属性**：支持 `status`（5 种语义色板）与 `size`（`xs` / `sm` / `md` / `lg`），不支持 `variant`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`<x-ui::field.label>` 与 `<x-ui::radio-group>` 的无障碍标签关联断裂**：
   - **当前实现**：`<x-ui::radio-group>` 剔除了继承自 **Field Context** 的 `$meta['id']`，且未自动设置 `aria-labelledby` 指向 `<x-ui::field.label>`；同时子项也剔除了 `$meta['id']`。这导致 `<x-ui::field>` 内的 `<label for="field-xxx">` 指向一个不存在的 `id`，点击字段标题无法聚焦单选组，屏幕阅读器也无法自动读出 `role="radiogroup"` 的组名称。
   - **待确认**：是否应在 `<x-ui::field>` + `<x-ui::radio-group>` 场景下，让 `role="radiogroup"` 自动绑定 `aria-labelledby`（或在文档中要求宿主改用 `<x-ui::field.legend>` / 显式 `aria-labelledby`）？
2. **在 `<x-ui::radio-group>` 根节点传 `wire:model` 不会级联到子项**：
   - **当前实现**：`@aware` 仅级联 `name`、`size`、`status`、`disabled`、`required`，不级联 `wire:model*`。若宿主习惯性地在 `<x-ui::radio-group wire:model="plan">` 上绑定，Livewire 无法监听到内部 `<input type="radio">` 的选中状态（且错误校验也无法从根节点自动下发）。
   - **待确认**：是否维持“必须把 `wire:model` 写在每个 `<x-ui::radio-group.item>` 上”的原生用法（并在文档强提示），还是希望父容器支持透传或级联 `wire:model*`？
3. **`radio-group.blade.php` 的 `orientation` 非法值静默回退**：
   - **当前实现**：`$orientation = $orientation === 'horizontal' ? 'horizontal' : 'vertical';`，传入拼写错误（如 `row`）时静默回退为 `vertical`，而 `size` / `status` 非法值会抛 `InvalidArgumentException`。
   - **待确认**：方向枚举的静默回退是否符合预期？
