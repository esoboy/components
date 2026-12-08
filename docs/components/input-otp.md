# InputOtp（一次性验证码输入）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::input-otp>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件复合受控组件 + **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiInputOtp`（[input-otp.js](../../assets/js/components/input-otp.js)），复用 `attachStepValidation`（[form.js](../../assets/js/core/form.js)）与 `focusElement` / `isDisabled`（[dom.js](../../assets/js/core/dom.js)） |
| 关键源码 | [input-otp/index.blade.php](../../resources/views/components/input-otp/index.blade.php) · [input-otp.css](../../assets/css/components/input-otp.css) · [input-otp.js](../../assets/js/components/input-otp.js) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供分格一次性验证码（OTP / 2FA / SMS 验证码）输入控件，支持 1~12 位长度配置、可选分组分隔符、字符集过滤（数字 / 字母数字 / 任意）、自动焦距推进、退格回退、多字符粘贴/短信自动填充与输满完成事件（`ui-complete`）。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 将所有格子的拼接字符串同步至 Livewire 4 的 `wire:model*`，并接入 **Field Context** 与 `<x-ui::questionnaire>` 分步校验。

### 明确不负责（与宿主应用的边界）
- 不负责倒计时重发按钮、短信发送请求或服务端验证码核验：相关交互由 **Host Application** 在组件外或监听 `@ui-complete` 调用 Livewire 方法实现。
- 不支持自定义多段分隔符布局（如 `2-2-2` 三个分组）：当前仅支持单一 `separatorAfter` 切分为两组。
- 不渲染传统 HTTP `<form>` 隐藏域（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::input-otp>` | 固定位数的分格验证码输入，支持单格自动跳焦、粘贴填充与 `ui-complete` 事件 |
| `<x-ui::input>` | 自由长度单行文本输入 |
| `<x-ui::password-input>` | 带明文/密文切换的密码输入 |

---

## 2. 组合结构与插槽

- **单标签声明式渲染**：虽位于 `components/input-otp/index.blade.php` 目录下，但目前仅含单文件入口，无对外公开子组件或插槽，内部按 `length` 与 `separatorAfter` 自动渲染分组与单格输入框。
- **渲染结构与公开 Slot**：
  | 部位 | 渲染元素 | `data-slot` | 说明 |
  | --- | --- | --- | --- |
  | 根节点 | `<div role="group" x-data="uiInputOtp(...)" x-modelable="value">` | `input-otp` | 承载 `wire:model*`、`aria-label`/`aria-labelledby`、`data-disabled`、`data-invalid`、`data-required` |
  | 字符分组 | `<div>` | `input-otp-group` | 相邻格子以 `-1px` 负边距无缝拼接，首尾格圆角自动处理 |
  | 分组分隔符 | `<span aria-hidden="true">` | `input-otp-separator` | 仅在传入 `separatorAfter` 时输出，内含 `minus` 图标 |
  | 单格输入框 | `<input type="text" maxlength="1">` | `input-otp-slot` | 第 0 格携带 `autocomplete="one-time-code"` 与 `Field` 继承的 `id` |

### 典型用法
```blade
<x-ui::field name="code" required>
    <x-ui::field.label>短信验证码</x-ui::field.label>
    <x-ui::input-otp
        wire:model="code"
        :length="6"
        :separator-after="3"
        pattern="numeric"
        x-on:ui-complete="$wire.verify()"
    />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `length` | `int` | `6` | 钳制在 `1..12` 之间（`max(1, min(12, (int) $length))`） | 验证码总位数 |
| `separatorAfter` | `?int` | `null` | 非 `null` 时钳制在 `1..($length - 1)` 之间，拆分为两组并插入分隔符 | 在第 N 位之后插入分隔符（如 6 位码传 `3` 分为 `3-3`） |
| `pattern` | `string` | `'numeric'` | `'numeric'` 仅留 `\d`；`'alphanumeric'` 仅留 `[a-zA-Z0-9]`；其余值不做字符过滤 | 允许输入的字符集模式（`'numeric'` 时自动设 `inputmode="numeric"`，否则 `'text'`） |
| `value` | `string` | `''` | 强转为字符串并按 `pattern` 清洗截断至 `length` | 初始验证码值 |
| `label` | `?string` | `null` | 默认回退翻译 `__('ui::ui.code')` | 根容器默认 `aria-label` 及每格 `aria-label` 的前缀名称 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：CSS 已预置 `xs` \| `sm` \| `md` \| `lg` 样式规则，但当前 Blade 模板**未声明 `size` prop**（默认输出 `data-size="md"`，详见 §7 待确认点）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- **根节点**接收：`wire:model*`、`class`、`role="group"`、`aria-labelledby`（优先）或 `aria-label`、`data-slot="input-otp"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- **单格 `<input>`** 接收：`id`（仅第 0 格）、`disabled`、`aria-required="true"`、`aria-invalid="true"`、`aria-describedby`、本地化位置标签 `aria-label`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向同步**：根节点声明 `x-modelable="value"`，`value` 为 `chars.join('')` 的连续字符串。内部通过 `$watch('value', ...)` 监听外部 Livewire 赋值（如服务端重置验证码为空 `this->code = ''`）并自动拆解回 `chars` 数组；内部修改时通过 `syncingChars` 标志位避免 watcher 循环回写。
- **事件隔离**：每个单格 `<input>` 声明 `x-on:change.stop`，阻断单格原生 `change` 冒泡；统一由 `_commitChars()` 在根节点派发 `change`（`detail: { value }`）。
- **Field Context 自动继承**：通过 `UiAttributes::splitControl()` 继承 `id`（仅绑定至第 0 格以便点击 `<x-ui::field.label>` 时聚焦首位）、`aria-describedby`、`disabled`、`required` 与 `$errors` 校验态。
- **问卷分步校验联动**：`init()` 注册 `attachStepValidation`，当 `required` 且已填字符数 `< length`（必须填满全部位数）时阻断 `<x-ui::questionnaire>` 进入下一步，并将焦点自动引导至**首个空位格子**（无空位时聚焦末格）。

### 核心输入与粘贴流程
1. **单格输入（`onInput(index, event)`）**：
   - 若输入为空字符串，清空当前格并提交。
   - 按 `pattern` 清洗输入字符；若清洗后为空（如数字模式输入字母），恢复该格原有字符并中止。
   - 支持单次 `input` 填入多个字符（兼容 iOS / Android 短信 `autocomplete="one-time-code"` 一次性填充）：从 `index` 开始顺序填充后续格子，同步提交并检测是否全部填满以派发 `ui-complete`，最后将焦点推进至 `Math.min(index + clean.length, length - 1)`。
2. **粘贴（`onPaste(event)`）**：
   - 读取剪贴板文本并按 `pattern` 清洗，若清洗后非空则阻止默认行为，从第 0 位起整体覆写全组格子（`toChars(text)`），提交并按需派发 `ui-complete`，将焦点移动至 `Math.min(value.length, length - 1)`。
3. **退格与方向键（`onKeydown(index, event)`）**：
   - `Backspace`：若当前格为空且 `index > 0`，阻止默认行为、清空前一格并提交，焦点回退至 `index - 1`；若当前格非空，交由浏览器默认删除并触发 `onInput` 清空当前格。
   - `ArrowLeft` / `ArrowRight`：在格子间左右移动焦点。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 任意格子输入、删除、退格回删或粘贴导致值变化时 |
| `ui-complete` | `{ value }` | 输入或粘贴后所有 `length` 个格子均非空时（删除/退格不触发） |
| `ui-invalid` | `{ message }` | `<x-ui::questionnaire>` 分步校验发现未填满时触发 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| 合法字符 | 写入当前格并自动将焦点推进至下一格 |
| `Backspace`（当前格非空） | 清空当前格，焦点留在当前格 |
| `Backspace`（当前格为空且非首位） | 清空前一格并将焦点左移一格 |
| `ArrowLeft` / `ArrowRight` | 在相邻格子间移动焦点 |
| `Ctrl+V` / `Cmd+V` | 清洗剪贴板文本并从第 0 格起自动填充 |

### ARIA 与焦点管理
- 根节点为 `role="group"`，提供分组级 `aria-labelledby` 或 `aria-label`。
- 每个单格输入框通过翻译 `ui::ui.code_position` 具备精确的位置读屏标签（如“验证码 第 1 位，共 6 位”），并共享 `aria-describedby`、`aria-invalid` 与 `aria-required`。
- 第 0 格声明 `autocomplete="one-time-code"`，其余格为 `autocomplete="off"`，支持现代移动浏览器短信验证码自动填充。

### 关键边界场景
- **`length === 1` 且传入 `separatorAfter`**：在 `input-otp/index.blade.php` 中 `max(1, min($length - 1, ...))` 当 `$length === 1` 时会算出 `$splitAt = 1`，导致 `$groups = [[0, 1], [1, 1]]`，会渲染出一个空的第二分组与多余分隔符（详见 §7）。
- **中间格子为空时的 `value` 拼接**：`value` 由 `chars.join('')` 直接拼接；如果用户清空第 2 格而第 3 格有值，`chars` 仍保持空位，但 `value` 长度会短于 `length`，且若此时 Livewire 将 `value` 回写会触发左对齐重排。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`（[input-otp.css](../../assets/css/components/input-otp.css)），核心 **Theme Token**：
  - 方形格尺寸：`--spacing (h-6..9) {xs,sm,md,lg}`（宽等于高）
  - 边框与圆角：`--radius-lg`（每组首尾格圆角）、`--border-color-strong`、`--background-color-field`、`--text-color-default`、`--text-color-muted`
  - 字体与图标：`--text-sm{,-xs,-sm}`、`font-variant-numeric: tabular-nums`、`--spacing (size-4)`
  - 状态反馈：聚焦格 `z-index: 1` 抬升层级避免被相邻 `-1px` 边框遮挡（`--color-focus` / `--ring-color-focus`）；校验失败态全组格子切换 `--color-danger` 与 `--ring-color-invalid`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **纯 Livewire 数据流**：`x-modelable="value"` 双向同步，支持服务端清空/重置自动同步回各格。
- [ ] **短信自动填充与粘贴**：首位 `autocomplete="one-time-code"` + 多字符 `onInput` 顺序分发 + `onPaste` 全组清洗填充。
- [ ] **输满事件**：所有格填满时派发 `ui-complete`，便于宿主自动触发验证。
- [ ] **无障碍位置语义**：每格具备本地化 `aria-label`（第 N 位 / 共 M 位）与 `Field Context` 关联。

### 需要您重点确认的潜在疑问 / 边界行为（源码审计发现）
1. **`size` prop 在 Blade 模板中缺失，导致 CSS 中预设的 `xs`/`sm`/`lg` 样式无法通过 prop 生效**：
   - **当前实现**：[input-otp.css](../../assets/css/components/input-otp.css) 完整定义了 `[data-slot='input-otp'][data-size='xs'|'sm'|'lg']` 的尺寸规则，但 [input-otp/index.blade.php](../../resources/views/components/input-otp/index.blade.php) 的 `@props` **未声明 `size`**，且调用 `UiAttributes::splitControl(attributes: $attributes, slot: 'input-otp')` 时未传入 `size`。宿主写 `<x-ui::input-otp size="sm" />` 时，`size="sm"` 会作为原生 HTML 属性透传到 `<div>`，而 `data-size` 始终固定为 `'md'`。
   - **待确认**：应立即在 `@props` 中补充 `'size' => 'md'` 并传入 `splitControl(..., size: $size)`？
2. **`length="1"` 且传入 `separatorAfter` 时会渲染多余分隔符与空分组**：
   - **当前实现**：`$splitAt = $separatorAfter !== null ? max(1, min($length - 1, (int) $separatorAfter)) : null;` 当 `$length === 1` 时 `min(0, ...)` 被外层 `max(1, ...)` 拉回 `1`，生成 `[[0, 1], [1, 1]]`，渲染出一个尾部 `-` 分隔符和空 `input-otp-group`。
   - **待确认**：应改为 `$separatorAfter !== null && $length > 1` 才启用分组切分？
3. **`pattern` 传入非预设值时的行为**：
   - **当前实现**：`pattern` 未在服务端做白名单校验；传入 `'numeric'` / `'alphanumeric'` 之外的任意值（如 `'any'` 或拼写错误 `'number'`）时，`sanitize()` 原样返回全部字符且 `inputmode` 降级为 `'text'`。
   - **待确认**：是否明确支持 `'numeric' | 'alphanumeric' | 'any'`（或自定义正则），并在服务端做显式规范化？
4. **未覆盖 `Home` / `End` / `Delete` 键及格内光标覆写**：
   - **当前实现**：当光标聚焦在一个已有字符的格子上再键入新字符时，因 `<input maxlength="1">` 的浏览器限制，若用户未选中原有字符可能无法直接覆写（需先按 Backspace）；同时点击格子不会自动全选已有字符。
   - **待确认**：是否希望在单格 `focus` 时自动 `select()`，以便用户直接键入覆写当前位？
