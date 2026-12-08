# Field（表单字段容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::field>`（子组件：`.label` · `.description` · `.error` · `.content` · `.group` · `.set` · `.legend` · `.separator`） |
| 分类 | 表单字段与基础输入 |
| 组件形态 | **Composable Component**（**Field Context** 作用域提供者，本身非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件 `<x-ui::field>`：PHP 类组件（无 `@blaze`）；`.label` / `.description` / `.error` / `.separator`：`@blaze`；`.content` / `.group` / `.set` / `.legend`：`@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + PHP 静态栈作用域管理） |
| 关键源码 | [Field.php](../../src/View/Components/Field.php) · [FieldContext.php](../../src/Support/FieldContext.php) · [FieldError.php](../../src/Support/FieldError.php) · [field/index.blade.php](../../resources/views/components/field/index.blade.php) · [field/label.blade.php](../../resources/views/components/field/label.blade.php) · [field/description.blade.php](../../resources/views/components/field/description.blade.php) · [field/error.blade.php](../../resources/views/components/field/error.blade.php) · [field.css](../../assets/css/components/field.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 作为 **Field Context** 的作用域提供者，通过 PHP 静态作用域栈（`FieldContext`）向其内部的 `<x-ui::field.label>`、`<x-ui::field.description>`、`<x-ui::field.error>` 以及任意 **Livewire Form Control** 自动传播确定性 `id`、`name`、`errorKey`、`errorBag`、`invalid`、`disabled`、`required` 与 `aria-describedby` 关联。
- 自动清理悬空无障碍引用：在渲染完毕后通过 `FieldContext::finalizeSlot()` 扫描插槽 HTML，移除指向未渲染的 `description` 或 `error` 元素的 `aria-describedby` 令牌。
- 提供成组表单的语义与布局原语（`fieldset` / `legend` / 字段组 / 水平与垂直排布 / 可选卡片式标签）。

### 明确不负责（与宿主应用的边界）
- 不提供 `label="..."`、`description="..."`、`error="..."` 等快捷属性：字段标签、辅助说明、控件与错误提示的顺序和结构完全由 **Host Application** 通过子组件组合声明（遵循 ADR-0006）。
- 不负责表单提交、数据绑定或校验规则执行：数据流与校验规则完全归属宿主 Livewire 组件，`<x-ui::field>` 仅消费 Laravel 共享的 `$errors`（`ViewErrorBag` / `MessageBag`）。
- 不强制包裹原生 `<form>` 标签：表单标签与 `wire:submit` 由 **Host Application** 自主声明。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::field>` | 字段级 **Field Context** 作用域与排版容器（含标签、控件、描述、错误自动关联） |
| `<x-ui::label>` | 独立底层 `<label>` 原子组件，不读取 **Field Context**；`<x-ui::field.label>` 在其之上增加上下文继承 |
| `<x-ui::input-group>` | 单个输入框与前后缀文本/按钮的视觉拼接壳，通常置于 `<x-ui::field>` 内部 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | `@blaze` | 职责 |
| --- | --- | --- | --- | --- |
| `<x-ui::field>` | `<div role="group">` | `field` | 无（类组件） | 压入/弹出 **Field Context** 作用域，输出 `data-orientation` / `data-invalid` / `data-disabled` |
| `<x-ui::field.label>` | `<x-ui::label>`（`<label>`） | `field-label` | `@blaze` | 自动继承 `for`（`$field->id`）、`required`（星号标记）、`disabled`；支持包裹内层 `<x-ui::field>` 形成 Choice Card 卡片样式 |
| `<x-ui::field.description>` | `<p>` | `field-description` | `@blaze` | 辅助说明文本，自动注入 `id="{$field->descriptionId}"` |
| `<x-ui::field.error>` | `<div role="alert">` | `field-error` | `@blaze` | 校验错误提示，自动注入 `id="{$field->errorId}"`；无内容且无错误消息时不输出任何 DOM |
| `<x-ui::field.content>` | `<div>` | `field-content` | `@blaze(fold: true)` | 水平布局下包裹标签与描述的弹性内容列（`flex: 1 1 0%`），配合 Checkbox / Switch 使用 |
| `<x-ui::field.group>` | `<div>` | `field-group` | `@blaze(fold: true)` | 纵向堆叠多个 `<x-ui::field>` 的间距容器（`gap: 1.25rem`） |
| `<x-ui::field.set>` | `<fieldset>` | `field-set` | `@blaze(fold: true)` | 语义化字段分组（无默认边框/内边距，`gap: 1rem`） |
| `<x-ui::field.legend>` | `<legend>` | `field-legend` | `@blaze(fold: true)` | `<x-ui::field.set>` 的分组标题，支持 `variant="default|label"` |
| `<x-ui::field.separator>` | `<x-ui::separator>` | `separator`（透传） | `@blaze` | 字段组之间的分隔线，直接透传全部属性与插槽至 `<x-ui::separator>` |

### 典型组合结构
```blade
<x-ui::field.set>
    <x-ui::field.legend>账户信息</x-ui::field.legend>
    <x-ui::field.group>
        <x-ui::field name="email" required>
            <x-ui::field.label>邮箱</x-ui::field.label>
            <x-ui::input type="email" wire:model="email" />
            <x-ui::field.description>用于接收登录验证码与系统通知。</x-ui::field.description>
            <x-ui::field.error />
        </x-ui::field>

        <x-ui::field name="newsletter" orientation="horizontal">
            <x-ui::checkbox wire:model="newsletter" />
            <x-ui::field.content>
                <x-ui::field.label>订阅产品更新</x-ui::field.label>
                <x-ui::field.description>每月最多发送一次变更摘要。</x-ui::field.description>
            </x-ui::field.content>
        </x-ui::field>
    </x-ui::field.group>
</x-ui::field.set>
```

---

## 3. Props 与正交契约

### `<x-ui::field>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | `?string` | `null` | 非空字符串生效；经 `FieldError::normalizeKey()` 归一化作为默认 `errorKey` 与确定性 `id` 种子 | 字段名称（当子控件未显式传 `name` 且未绑定 `wire:model*` 时自动继承） |
| `id` | `?string` | `null` | 非空字符串优先作为控件 `id`；未传但有 `errorKey` 时生成 `ui-field-{slug}` | 显式控件 DOM `id`（同时派生 `{id}-description` 与 `{id}-error`） |
| `errorKey` | `?string` | `null` | 经 `FieldError::normalizeKey()` 将 `user[email]` / `tags[]` 转为 `user.email` / `tags` | 显式校验错误键，优先级高于 `name` |
| `errorBag` | `?string` | `'default'` | 空值回退 `'default'` | 指定读取的 Laravel ErrorBag 名称 |
| `invalid` | `mixed` | `null` | 经 `UiAttributes::resolveNullableBool()` 解析 | 显式覆写校验失败态（`true` / `false` 均覆盖 `$errors` 自动检测） |
| `disabled` | `mixed` | `false` | 经 `UiAttributes::resolveBool()` 解析 | 向子标签、描述与控件传播禁用态，并在根元素输出 `data-disabled` |
| `required` | `mixed` | `false` | 经 `UiAttributes::resolveBool()` 解析 | 向子标签（展示 `*`）与控件（`required` / `aria-required`）传播必填态 |
| `orientation` | `string` | `'vertical'` | 仅接受 `'vertical'` \| `'horizontal'` \| `'responsive'`；非法值静默回退 `'vertical'` | 字段主轴方向，输出 `data-orientation` |

### 子组件 Props 清单
- **`<x-ui::field.label>`**：`for`（`?string`，默认 `null`，回退 `$field?->id`）；另从 `$attributes` 提取 `required` / `disabled` 覆写上下文。
- **`<x-ui::field.error>`**：无 `@props` 声明，但从 `$attributes` 提取并剔除 `name`（覆写错误键）与 `error-bag`（覆写错误包）；若默认插槽非空则优先渲染插槽内容。
- **`<x-ui::field.legend>`**：`variant`（`string`，默认 `'default'`），经 `ComponentVariant::resolve()` 校验，仅允许 `'default'` \| `'label'`，非法值抛 `InvalidArgumentException`。
- **`<x-ui::field.description>` / `.content` / `.group` / `.set` / `.separator`**：无额外 props，透传全部属性。

### 正交属性契约
- **`variant`（形态变体）**：`<x-ui::field>` 根组件**不支持**；仅 `<x-ui::field.legend>` 支持 `default` \| `label`（控制标题字号采用 `--text-base` 或 `--text-sm`）。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` 驱动）。
- **`size`（尺寸刻度）**：**不支持**（字段布局间距统一，具体控件尺寸由各 **Livewire Form Control** 独立声明）。

### 属性透传规则
- `<x-ui::field>` 透传全部宿主属性至根 `<div role="group">`，自动合并 `data-slot="field"`、`data-orientation`、`data-invalid`、`data-disabled`。
- `<x-ui::field.label>` 剔除 `required` / `disabled` 后合并 `data-slot="field-label"` 透传给 `<x-ui::label>`。
- `<x-ui::field.error>` 剔除 `name` / `error-bag` 后合并 `data-slot="field-error"`、`id`、`role="alert"`。

---

## 4. 数据流、状态机与核心交互

### Field Context 生命周期与栈隔离
1. **压栈（`Field::__construct`）**：Blade 实例化 `Field` 类组件时，先调用 `FieldContext::resolve(...)` 生成只读上下文对象（若无任何标识属性则返回 `null`），再执行 `FieldContext::push($this->field)` 压入静态栈并记录唯一 `$fieldScopeId`。
2. **上下文消费**：插槽内所有子组件（`field.label`、`field.description`、`field.error`）及 **Livewire Form Control**（通过 `UiAttributes::control()` / `splitControl()`）调用 `FieldContext::current()` 读取当前栈顶上下文。
3. **悬空引用清理与弹栈（`field/index.blade.php`）**：插槽渲染完毕后，调用 `FieldContext::finalizeSlot((string) $slot, $field)` 检查 `$field->descriptionId` 与 `$field->errorId` 是否实际存在于插槽 HTML 中，并从 `aria-describedby` 中剔除未渲染的目标 ID；随即调用 `FieldContext::pop($fieldScopeId)` 精确弹栈。
4. **异常兜底（`Field::__destruct`）**：若渲染中途抛出异常导致模板未执行弹栈，析构函数按 `$fieldScopeId` 兜底移除栈帧，防止污染同一请求或 Octane/测试中的后续字段。

### 确定性 ID 与错误键解析规则
- **无标识字段保护**：当 `id`、`name`、`errorKey` 均为空，且 `errorBag` 为 `'default'`、`invalid === null`、`disabled === false`、`required === false` 时，`FieldContext::resolve()` 返回 `null`，不生成任何 DOM `id`（防止页面出现重复 ID）。
- **确定性 ID 算法**：若未显式提供 `id` 但存在 `$resolvedKey`，先将非 `[a-zA-Z0-9_-]` 字符替换为 `-` 并修剪两端 `-` 生成 `ui-field-{slug}`；若修剪后为空（如纯中文键），则回退 `ui-field-{xxh64 前 8 位}`。
- **错误键归一化（`FieldError::normalizeKey`）**：自动剥离 `[]` 并将方括号路径（如 `user[profile][email]`）转为点号路径（`user.profile.email`）。
- **子控件错误判定优先级（`UiAttributes::control`）**：控件显式 `invalid` > `Field` 显式 `invalid` > 控件自有错误键（`error-key` / `name` / `wire:model` 路径）对应的 `$errors` > `Field` 自身解析的 `$field->invalid`。

### Livewire 4 协同
- 完全服务端驱动，不持有客户端 Alpine 状态；Livewire 4 校验失败重渲染时，`$errors` 更新自动触发根元素 `data-invalid`、子控件 `aria-invalid="true"` 与 `<x-ui::field.error>` 条件显示，并通过 `finalizeSlot()` 动态增删 `aria-describedby` 中的错误 ID。

---

## 5. 无障碍与边界条件

### ARIA 与焦点关联
- 根容器声明 `role="group"`，标识逻辑字段单元。
- `<x-ui::field.label>` 自动绑定 `for="{$field->id}"`，点击标签即可聚焦对应原生或复合 **Livewire Form Control**。
- `<x-ui::field.description>` 输出 `id="{$id}-description"`，`<x-ui::field.error>` 输出 `id="{$id}-error"` 与 `role="alert"`；两者仅在实际渲染到 DOM 时才会保留在控件的 `aria-describedby` 中，避免无效的 ARIA 引用。
- 若控件本身也手动声明了 `aria-describedby`，`UiAttributes::control()` 会将其与 **Field Context** 提供的 ID 合并去重。

### Choice Card（卡片式单/多选字段）交互
- 当 `<x-ui::field.label>` 直接包裹内层 `<x-ui::field>` 时（`[data-slot='field-label']:has(> [data-slot='field'])`），CSS 自动将其呈现为带边框的可点击卡片，并通过 `:has(:checked)` 与 `:has(:focus-visible)` 响应选中态与键盘聚焦环。

### 关键边界场景
- **同页重复 `name` 字段**：两个 `<x-ui::field name="email">` 会派生相同的确定性 `id="ui-field-email"`；同页多表单场景需由 **Host Application** 显式传入唯一 `id`。
- **仅传 `disabled` / `required` 的匿名字段**：此时 `$field` 非 `null`（可正常传递禁用/必填态），但 `$field->id`、`$field->descriptionId`、`$field->errorId` 均为 `null`，不会产生悬空或冲突 ID。
- **嵌套 `<x-ui::field>`**：栈式结构支持嵌套（例如 Choice Card 内层匿名 `<x-ui::field>` 会压入 `null` 或独立作用域，弹出后外层作用域自动恢复）。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`（[field.css](../../assets/css/components/field.css)），依赖以下 **Theme Token**：
  - 排版：`--text-base`（`field-legend` 默认）、`--text-sm`（`field-label` / `field-description` / `field-error` / `field-legend[data-variant='label']`）
  - 颜色：`--text-color-default`、`--text-color-muted`、`--text-color-danger`（错误文本与 `[data-invalid]` 下的标签色）、`--border-color-default`、`--border-color-emphasis`、`--background-color-muted-subtle`、`--color-focus`
  - 圆角与焦点：`--radius-lg`、`--ring-color-focus`、`--transition-duration-fast`、`--ease-ui`
- **关键状态钩子**：
  - `[data-slot='field'][data-orientation='horizontal']`：横向排布，含直系 `field-content` 时自动 `align-items: flex-start` 以便控件与多行标题顶部对齐。
  - `[data-slot='field'][data-disabled] [data-slot='field-description']`：描述文本降至 `opacity: 0.5`。
  - `[data-slot='field'][data-invalid] [data-slot='field-label']`：标签文字切换为 `--text-color-danger`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明**：无 `label` / `description` / `error` 快捷 props，完整由 9 个子组件组合。
- [ ] **栈式 Field Context**：`Field` 类组件压栈、渲染末清理悬空 `aria-describedby` 并弹栈、析构函数异常兜底。
- [ ] **自动错误绑定与零冗余 DOM**：`<x-ui::field.error>` 在无错误且无插槽内容时不渲染空节点，且不残留悬空 `aria-describedby`。
- [ ] **Choice Card 支持**：通过现代 CSS `:has()` 原生支持 `<x-ui::field.label>` 包裹 `<x-ui::field>` 的卡片式单/多选样式。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`orientation="responsive"` 缺少对应 CSS 样式规则**：
   - **当前实现**：`Field.php` 显式允许 `orientation` 取 `'vertical' | 'horizontal' | 'responsive'` 并在根元素输出 `data-orientation="responsive"`，但 [field.css](../../assets/css/components/field.css) 中仅编写了 `data-orientation='horizontal'` 规则，**没有任何 `data-orientation='responsive'` 的媒体查询或容器查询规则**，实际渲染效果与 `vertical` 完全相同。
   - **待确认**：是补全 `@container` / 响应式断点下的水平切换规则，还是移除 `responsive` 选项？
2. **仅配置 `wire:model` 但 `<x-ui::field>` 未传 `name` 时无法自动关联上下文**：
   - **当前实现**：若宿主写 `<x-ui::field><x-ui::field.label>邮箱</x-ui::field.label><x-ui::input wire:model="email" /><x-ui::field.error /></x-ui::field>`（未在 `field` 上声明 `name="email"`），`FieldContext::resolve()` 返回 `null`，导致 `label` 无 `for`、`field.error` 无法读取 `$errors->first('email')`、`field` 根元素也无 `data-invalid`（尽管 `<x-ui::input>` 自身仍能从 `wire:model` 检测 `$errors` 变红）。
   - **待确认**：这是预期契约（要求在 `<x-ui::field name="...">` 上显式声明字段键，并在文档强调），还是希望支持其他推断方式？
3. **无标识嵌套 `<x-ui::field>` 会临时遮蔽外层上下文**：
   - **当前实现**：当外层 `<x-ui::field name="plan">` 内嵌套一个无属性的 `<x-ui::field orientation="horizontal">`（常见于 Choice Card）时，内层 `FieldContext::resolve()` 返回 `null` 并压入栈顶，导致内层子组件调用 `FieldContext::current()` 得到 `null` 而无法继承外层的 `name` / `disabled` / `invalid`。
   - **待确认**：Choice Card 场景下内层是否应保持隔离（由宿主显式传属性），还是无标识内层应透传外层上下文？
