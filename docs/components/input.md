# Input（单行文本输入框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::input>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件原子组件 + **Livewire Form Control** |
| `@blaze` 策略 | `@blaze`（因需运行时读取 **Field Context** 与 Laravel `$errors`，不可静态折叠） |
| Alpine 模块 | 无（纯服务端渲染 + 原生 `<input>` + Livewire 4 指令协作） |
| 关键源码 | [input.blade.php](../../resources/views/components/input.blade.php) · [input.css](../../assets/css/components/input.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) · [FormControl.php](../../src/Support/FormControl.php) · [FieldError.php](../../src/Support/FieldError.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 封装原生单行 `<input>` 元素（支持 `text`、`email`、`url`、`tel`、`search`、`number`、`date`、`file` 等所有原生 HTML `type`），提供统一的 **Size Scale**、校验态、禁用态与聚焦环视觉契约。
- 作为标准 **Livewire Form Control**，原生透传 `wire:model*`，并自动接入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不内置前后缀图标、单位文案、一键清除按钮或内嵌动作按钮：需要组合前后缀时改用 `<x-ui::input-group>`（遵循 ADR-0006）。
- 不内置密码显隐切换按钮：密码输入场景改用 `<x-ui::password-input>`。
- 不内置加减步进按钮或数值精度钳制：受控数值步进场景改用 `<x-ui::number-input>`。
- 不提供客户端防抖、掩码或格式校验逻辑：数据同步修饰符（如 `wire:model.live.debounce.300ms`）与校验规则由 **Host Application** 直接声明。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::input>` | 轻量原生单行 `<input>`，零额外包装 DOM |
| `<x-ui::input-group>` | 为输入框或文本域附加前缀/后缀文本、图标、快捷键提示或按钮的组合容器 |
| `<x-ui::password-input>` | 带明文/密文切换按钮的密码输入框 |
| `<x-ui::number-input>` | 带减号/加号步进按钮、范围钳制与小数精度控制的受控数值输入 |
| `<x-ui::textarea>` | 多行文本输入与自动增高 |
| `<x-ui::input-otp>` | 分格一次性验证码输入 |

---

## 2. 组合结构与插槽

- **单节点根元素**：直接渲染单个自闭合 `<input ... />`，无外层 wrapper `<div>`，不支持插槽。
- **公开 Slot**：
  - `data-slot="input"`（根节点；当通过 `<x-ui::input-group.input>` 调用时，外部合并的 `data-slot="input-group-control"` 会覆盖默认槽位以剥离独立边框与高度）。

### 典型用法
```blade
<x-ui::field name="username" required>
    <x-ui::field.label>用户名</x-ui::field.label>
    <x-ui::input wire:model.blur="username" placeholder="请输入用户名" />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | `string` | `'text'` | 原样输出至 `<input type="...">` | 原生 HTML 输入类型（支持 `text`、`email`、`search`、`file` 等） |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验（`ComponentSize::CONTROL`）；非法值抛 `InvalidArgumentException` | 控制高度、水平内边距、字号与圆角 |
| `value` | `mixed` | `null` | 强转为 `(string) $value`；仅在非 `null`、非 `password`/`file` 类型且未声明 `wire:model*` 时输出 | 初始值（绑定 `wire:model*` 或 `type="password"` / `type="file"` 时自动抑制，避免与 Livewire 冲突或泄漏敏感值） |

### 隐式支持的内部控制属性（由 `UiAttributes::control()` 消费并剔除）
| 属性 | 说明 |
| --- | --- |
| `invalid` | 显式覆写校验失败态（`true` / `false`），输出 `data-invalid` 与 `aria-invalid="true"` |
| `error-key` | 显式指定 Laravel `$errors` 查找键，优先于 `name` 与 `wire:model` 路径 |
| `error-bag` | 显式指定 Laravel ErrorBag 名称（默认回退上下文或 `'default'`） |
| `disabled` | 禁用控件（输出原生 `disabled` 与 `data-disabled`） |
| `required` | 标记必填（输出原生 `required`） |
| `aria-describedby` | 与 **Field Context** 派生的描述/错误 ID 自动合并去重 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**（统一使用标准表单控件表面）。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（默认 `md`）。

### 属性透传规则
- 先通过 `$attributes->except(UiAttributes::INTERNAL_CONTROL_ATTRS)` 剔除内部控制属性，再与 `$meta` 合并透传全部原生属性（`wire:model*`、`placeholder`、`autocomplete`、`readonly`、`maxlength`、`min`、`max`、`step`、`accept`、`class`、`id`、`aria-*`、`data-*` 等）。
- 组件不输出任何默认 `class`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **原生双向绑定**：`wire:model` / `wire:model.live` / `wire:model.blur` 直接落在原生 `<input>` 上，无需 Alpine 中转层，零额外运行时开销。
- **防 `value` 冲突保护**：当检测到 `FormControl::hasWireModel($attributes)` 为真时，即使宿主同时传入 `value` prop，模板也会忽略 `value`，确保 Livewire 作为唯一事实来源（遵循 ADR-0002）。
- **`name` 继承保护**：在 **Field Context** 中，仅当宿主既未传 `name` 也未绑定 `wire:model*` 时，才会从 `$field->name` 自动继承 `name` 属性。
- **自动错误态检测**：按 `显式 invalid > Field 显式 invalid > $errors(error-key | name | wire:model 路径 | Field.errorKey) > Field.invalid` 自动决定是否输出 `data-invalid` 与 `aria-invalid="true"`。

### 对外事件清单
- 完全遵循原生 `<input>` DOM 事件（`input`、`change`、`focus`、`blur`、`keydown` 等），无自定义 `ui-*` 事件。

---

## 5. 无障碍与边界条件

### 键盘与焦点
- 100% 保留原生 `<input>` 键盘编辑、选区、IME 组合输入与浏览器自动填充行为。
- 仅在 `:focus-visible` 时显示 `--color-focus` 边框与 `--ring-color-focus`。

### 禁用态与校验态
- 禁用态（`:disabled` 或 `[data-disabled]`）：背景切换为 `--background-color-muted-subtle`、文字切换为 `--text-color-disabled`、`opacity: 0.7`、`cursor: not-allowed; pointer-events: none;`。
- 校验失败态（`[data-invalid]` 或 `[aria-invalid='true']`）：边框切换为 `--color-danger` 并显示 `--ring-color-invalid`，同时悬停规则显式排除非法态以防悬停冲掉红色边框。

### 关键边界场景
- **文件选择输入（`type="file"`）**：`input.css` 专门内置 `[data-slot='input']::file-selector-button` 样式，使原生文件选择按钮与表单控件高度和字号对齐；同时模板层强制抑制 `value` 属性输出（浏览器禁止脚本/HTML 预设文件输入值）。
- **密码类型兜底（`type="password"`）**：模板层强制抑制 `value` 输出，避免误将密码明文渲染回 HTML 源码。
- **宽容器防撑破**：根节点设 `min-width: 0; width: 100%;`，在 Flex / Grid 布局中不会因默认 `size` 属性撑破父容器。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`（[input.css](../../assets/css/components/input.css)），核心 **Theme Token**：
  - 高度与圆角：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`（`md`/`lg`）、`--radius-md`（`xs`/`sm`）
  - 字号与行高：`--text-sm{,-xs,-sm}` 及对应 `--text-sm*--line-height`
  - 表面与边框：`--background-color-field`、`--border-color-strong`、`--border-color-emphasis`（hover）、`--text-color-default`、`--text-color-muted`（placeholder）、`--background-color-muted-subtle`、`--text-color-disabled`
  - 聚焦与校验：`--color-focus`、`--ring-color-focus`、`--color-danger`、`--ring-color-invalid`
  - 动效：`--transition-duration-fast`、`--ease-ui`
- **暗黑模式与状态色隔离**：通过语义令牌与 `base.css` 中的 `:where([data-slot]):not([data-status])` 规则自动隔离祖先 `data-status` 的 `--ring-color-focus` 污染。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **零冗余包装节点**：单 `<input>` 渲染，不额外套 `<div>`，前后缀交由 `<x-ui::input-group>`。
- [ ] **Livewire 优先**：绑定 `wire:model*` 时自动忽略 `value` prop 且不注入冲突 `name`。
- [ ] **完整 Field Context 集成**：自动继承 `id`、`aria-describedby`、`disabled`、`required` 与 `$errors` 校验态。
- [ ] **文件与密码安全抑制**：`type="file"` 与 `type="password"` 自动禁止服务端回填 `value`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`readonly` 状态缺少专属视觉区分**：
   - **当前实现**：[input.css](../../assets/css/components/input.css) 仅定义了 `:disabled` / `[data-disabled]` 的置灰与 `cursor: not-allowed` 样式，未对原生 `:read-only`（如 `<x-ui::input readonly />`）做任何背景或悬停态区分。
   - **待确认**：`readonly` 输入框是否预期保持常规可聚焦、可复制的默认表面外观（仅由宿主按需加工具类），还是希望提供默认的只读浅底色样式？
2. **校验态与 `:focus-visible` 的边框优先级**：
   - **当前实现**：在 `input.css` 中 `[data-slot='input'][data-invalid]` 位于 `:focus-visible` 规则之后且特异性更高，因此当校验失败的输入框获得键盘焦点时，始终保持危险色边框与 `--ring-color-invalid`（不会被蓝色聚焦环覆盖）。
   - **待确认**：这是符合预期的设计（错误态聚焦仍保持红色警示），无需调整？
