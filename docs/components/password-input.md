# PasswordInput（密码输入框）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::password-input>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件复合受控组件 + **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiPassword`（[inputs.js](../../assets/js/components/inputs.js)） |
| 关键源码 | [password-input.blade.php](../../resources/views/components/password-input.blade.php) · [password-input.css](../../assets/css/components/password-input.css) · [inputs.js](../../assets/js/components/inputs.js) · [input.css](../../assets/css/components/input.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供内置“显示/隐藏密码”切换按钮的标准密码输入框，复用 `<x-ui::input>` 的 `[data-slot='input']` 表面样式，并通过极简 Alpine 模块 `uiPassword` 在 `type="password"` 与 `type="text"` 之间切换。
- 作为标准 **Livewire Form Control**，将 `wire:model*` 与全部表单属性直接落在内层原生 `<input>` 上，并自动接入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不内置密码强度进度条、复杂度规则校验清单或随机密码生成器：此类业务反馈由 **Host Application** 在 `<x-ui::field>` 下方自由组合（如 `<x-ui::progress>` 或自定义规则列表）。
- 不接受 `value` prop 回显密码：遵循安全实践，服务端不将密码明文渲染至 HTML `value` 属性。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::password-input>` | 带明文/密文切换按钮的密码输入框 |
| `<x-ui::input type="password">` | 无显隐切换按钮的纯原生密码框 |
| `<x-ui::input-otp>` | 分格一次性验证码输入（支持 `one-time-code` 自动填充） |

---

## 2. 组合结构与插槽

- **单标签复合渲染**：无子组件与插槽，渲染一个相对定位外层容器，内含 `<input>` 与绝对定位的切换按钮。
- **渲染结构与公开 Slot**：
  | 部位 | 渲染元素 | `data-slot` | 说明 |
  | --- | --- | --- | --- |
  | 根节点 | `<div x-data="uiPassword()">` | `password-input` | 承载布局类、`data-size`、`data-disabled` 与 Alpine `revealed` 状态 |
  | 密码输入框 | `<input type="password" x-bind:type="revealed ? 'text' : 'password'">` | `input` | 完整复用 `input.css` 样式，右侧预留切换按钮空间 |
  | 显隐切换按钮 | `<button type="button">` | `password-input-toggle` | 绝对定位于行末（`inset-inline-end`），内含 `eye` 与 `eye-off` 两个 `<x-ui::icon>` |

### 典型用法
```blade
<x-ui::field name="password" required>
    <x-ui::field.label>密码</x-ui::field.label>
    <x-ui::password-input wire:model="password" autocomplete="current-password" placeholder="请输入密码" />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验（`ComponentSize::CONTROL`）；非法值抛 `InvalidArgumentException` | 控制输入框高度、圆角、字号与右侧切换按钮尺寸及预留内边距 |

### 隐式支持的内部控制属性（由 `UiAttributes::control()` 消费并剔除）
- 与 `<x-ui::input>` 一致：`invalid`、`error-key`、`error-bag`、`disabled`、`required`、`aria-describedby`。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由内层 `<input>` 的 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` \| `sm` \| `md` \| `lg`（默认 `md`）。

### 属性拆分与透传规则（自有分流逻辑）
- **外层 `<div>` 仅提取以下布局/显隐属性**（`$wrapperKeys`）：`class`、`style`、`wire:key`、`x-show`、`x-cloak`、`hidden` 以及所有 `x-transition*`。
- **内层 `<input>` 接收全部其余属性**：包括 `wire:model*`、`id`、`name`、`placeholder`、`autocomplete`、`readonly`、`maxlength`、`autofocus`、`aria-*`、`data-*`、`x-on:*` 等（剔除 `INTERNAL_CONTROL_ATTRS` 与 `$wrapperKeys` 后合并 `$meta`）。

---

## 4. 数据流、状态机与核心交互

### 客户端状态（`uiPassword`）
- 仅维护单一布尔状态 `revealed: false`（默认密文隐藏）与切换方法 `toggle()`（翻转 `revealed`）。
- 模板通过 `x-bind:type="revealed ? 'text' : 'password'"` 动态切换原生输入类型；切换按钮同步更新 `x-bind:aria-pressed="String(revealed)"`，并利用 `x-show="!revealed"` / `x-show="revealed" x-cloak` 切换 `eye` 与 `eye-off` 图标（初始未激活图标带 `x-cloak` 避免首屏闪烁）。

### Livewire 4 与 Field Context 集成
- `wire:model*` 直接透传至内层原生 `<input>`，无需 `x-modelable` 中转层，天然兼容 `wire:model.live` / `wire:model.blur` 及 `<x-ui::questionnaire>` 原生必填校验。
- 自动继承 **Field Context** 的 `id`、`aria-describedby`、`disabled`、`required` 与 Laravel `$errors` 校验态；当 `$isDisabled` 为真时，外层 `<div>` 同步输出 `data-disabled`，且内层切换按钮同步输出原生 `disabled`。

### 对外事件清单
- 无组件自定义事件；内层 `<input>` 原生派发 `input` / `change` / `focus` / `blur` 等 DOM 事件。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 密码输入框 | 常规输入键 | 原生密码输入行为 |
| 显隐切换按钮 | `Enter` / `Space` | 切换 `revealed` 状态并更新 `aria-pressed="true|false"` |

### ARIA 与焦点管理
- 切换按钮为标准 `<button type="button">`，可参与正常 Tab 顺序，声明 `aria-label="{{ __('ui::ui.password_visibility') }}"` 与动态 `aria-pressed`。
- 禁用态时，内层 `<input>` 与切换按钮均输出原生 `disabled`，且 CSS 对切换按钮应用 `opacity: 0.5; cursor: not-allowed; pointer-events: none;`。

### 关键边界场景
- **RTL 适配**：使用逻辑属性 `padding-inline-end`（`xs`/`sm`: `1.875rem`，`md`/`lg`: `2.25rem`）与 `inset-inline-end`，在 RTL 语言下切换按钮自动对齐至视觉左侧而不遮挡文字。
- **Livewire Morph 后可见性状态**：`revealed` 驻留在外层 `<div>` 的 Alpine 作用域中，Livewire 重渲染更新校验态或错误信息时，不会重置当前已切换的明文/密文状态。

---

## 6. 样式与主题契约

- 输入框本身直接复用 [input.css](../../assets/css/components/input.css) 的 `[data-slot='input']` 样式；[password-input.css](../../assets/css/components/password-input.css) 仅负责容器相对定位、右内边距预留与切换按钮样式。
- 关键 **Theme Token**：`--radius-md`、`--spacing (size-3.5)`、`--text-color-muted`、`--background-color-muted`、`--text-color-default`、`--ring-color-focus`、`--transition-duration-fast`、`--ease-ui`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **原生 Livewire 绑定**：`wire:model*` 直接透传至内层 `<input>`，无额外 `x-modelable` 开销。
- [ ] **安全不回显**：不提供 `value` prop，防止密码明文输出到 HTML。
- [ ] **布局属性分流**：`class` / `style` / `wire:key` / `x-show` / `x-transition*` 自动留在外层容器，表单属性落在内层 `<input>`。
- [ ] **RTL 友好**：全量使用逻辑属性 `padding-inline-end` 与 `inset-inline-end`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **点击显隐切换按钮后焦点不自动回到输入框**：
   - **当前实现**：点击 `data-slot="password-input-toggle"` 后仅翻转 `revealed`，焦点停留在切换按钮上，用户若想继续键入密码需再次点击输入框或按 `Shift+Tab`。
   - **待确认**：是否符合预期（保留按钮可聚焦语义），还是希望在鼠标点击切换时将焦点保持/拉回输入框？
2. **若宿主通过 `wire:loading.attr="disabled"` 动态禁用组件，切换按钮不会同步禁用**：
   - **当前实现**：`wire:loading.attr="disabled"` 会落在内层 `<input>` 上，但外层 `<div>` 与切换按钮的 `disabled` 仅由服务端 `$isDisabled` 决定。
   - **待确认**：是否无需特殊处理（极少对单个密码框单独绑 `wire:loading.attr`），维持轻量实现即可？
