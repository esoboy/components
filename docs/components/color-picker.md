# ColorPicker（颜色选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::color-picker>` |
| 分类 | 选择器与日期时间 |
| 组件形态 | 单文件复合表单控件（支持可选 `x-slot:trigger`）+ **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiColorPicker`（[inputs.js](../../assets/js/components/inputs.js)），复用 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [color-picker.blade.php](../../resources/views/components/color-picker.blade.php) · [picker-trigger.blade.php](../../resources/views/partials/picker-trigger.blade.php) · [inputs.js](../../assets/js/components/inputs.js) · [color-picker.css](../../assets/css/components/color-picker.css) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供基于原生 Popover API 与浏览器原生 `<input type="color">` 的轻量颜色选择器，组合“触发器色块预览 + 原生取色器 + 手动 Hex 文本输入 + 预设色板网格”。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="value"` 与 Livewire 4 的 `wire:model*` 双向同步，自动融入 **Field Context**、`$errors` 校验与问卷分步必填校验。

### 明确不负责（与宿主应用的边界）
- 不内置自定义 Canvas/HSL/HSV 拾色画板或透明度（Alpha）滑块：取色能力直接复用浏览器原生 `<input type="color">`（遵循 **Modern Browser Baseline**，零重型第三方拾色器依赖）。
- 不强制转换色彩空间（如 RGB/OKLCH 互转）：文本框允许自由输入字符串，仅在同步给原生 `<input type="color">` 时做安全 Hex 规范化。
- 不渲染传统 HTTP `<form>` 的 `<input type="hidden">`（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::color-picker>` | 带色块预览、原生取色器、文本输入与预设色板的弹出式颜色控件 |
| `<x-ui::input type="color">` | 仅封装原生 `<input type="color">`，无色值文本框与预设色板 |

---

## 2. 组合结构与插槽

### 插槽与内部结构
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::color-picker>` | `<div>` | `color-picker` | 根节点，挂载 `x-data="uiColorPicker(...)"` 与 `x-modelable="value"` |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `picker-trigger` + `data-custom-trigger` | 宿主自定义触发器容器 |
| 默认触发器（无 `trigger` 槽） | `<div>` 内含 `<button>` + 可选清除按钮 | `picker-trigger` / `picker-trigger-button` / `color-picker-swatch` / `picker-value` / `select-clear` | 显示当前色块预览（空值时 `transparent`）、当前色值文本（空值回退 `#000000`）与可选清除按钮 |
| 弹出面板（内部） | `<div popover="auto" role="dialog" wire:ignore.self>` | `color-picker-content` | Top Layer 取色弹窗（固定宽 `15rem`） |
| 取色控制行（内部） | `<div>` 内含 `<input type="color">` + `<input type="text">` | `color-picker-controls` / `color-picker-native` / `input` | 原生取色器与可编辑文本输入框联动 |
| 预设色板（条件输出） | `<div>` 内含 6 列 `<button>` 网格 | `color-picker-presets` / `color-picker-preset` | 当 `presets` 为非空数组时渲染快捷色块按钮 |

### 典型用法示例
```blade
<x-ui::field name="brandColor" required>
    <x-ui::field.label>品牌主色</x-ui::field.label>
    <x-ui::color-picker wire:model="brandColor" clearable />
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制触发器高度、字号与圆角 |
| `value` | `mixed` | `'#2563eb'` | 服务端强转为 `(string) ($value ?? '')` | 初始色值（绑定 `wire:model*` 时由宿主状态覆盖） |
| `presets` | `array<string>` | 12 色默认数组 | 仅当 `is_array($presets) && count($presets) > 0` 时渲染色板区；传 `[]` 可隐藏预设色板 | 快捷预设色值列表（默认：`#09090b`, `#ef4444`, `#f97316`, `#eab308`, `#22c55e`, `#14b8a6`, `#3b82f6`, `#6366f1`, `#8b5cf6`, `#ec4899`, `#64748b`, `#ffffff`） |
| `clearable` | `bool` | `false` | 布尔强转 `(bool) $clearable` | 有值（`Boolean(value)`）时在默认触发器右侧显示一键清除按钮 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单错误态由 `data-invalid` / `aria-invalid="true"` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传（`UiAttributes::splitControl`）
- 根节点接收：`wire:model*`、`class`、`data-slot="color-picker"`、`data-size`、`data-disabled`、`data-invalid`、`data-required` 及其他常规属性；剥离 `COMPOSITE_ROOT_EXCEPT`。
- 默认触发按钮接收：`id`、`disabled`、`data-disabled`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`、`aria-label`、`aria-labelledby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：根节点声明 `x-modelable="value"`；内部原生取色器与文本输入框均挂载 `x-on:change.stop` 隔离原生 `change` 冒泡，统一由 `pick()` / `onTextChange()` / `clear()` 派发 `change`（`detail: { value }`）。
- **Field Context 与问卷校验**：自动继承 `<x-ui::field>` 上下文；`init()` 挂载 `attachStepValidation`，以 `String(value ?? '').trim() === ''` 判定空值，校验失败时聚焦 `$refs.trigger`。
- **Morph 保护**：弹出面板挂载 `wire:ignore.self` 保护 `:popover-open` 状态。

### 核心交互与安全 Hex 规范化
1. **原生取色器安全回退（`safeHex()`）**：浏览器 `<input type="color">` 严格要求 7 位 `#rrggbb` 格式。`toSafeHex(value)` 执行：
   - 命中 6 位 Hex（`/^#[0-9a-f]{6}$/i`）原样返回；
   - 命中 3 位 Hex（`/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i`）展开为 6 位（如 `#f0a` -> `#ff00aa`）；
   - 其他任何值（空串、输入中半成品、非 Hex 字符串）回退 `#000000`，避免浏览器控制台告警。
2. **原生取色器输入**：`x-on:input="pick($event.target.value)"` 实时更新 `value` 并派发 `change`。
3. **文本输入编辑**：`x-model="value"` 实时同步预览色块，失焦或回车触发 `onTextChange()` 时执行 `trim()` 并派发 `change`。
4. **预设色块点击**：调用 `pick(swatch)` 更新 `value` 并派发 `change`，**保持面板打开**以便继续微调。
5. **清除操作**：调用 `clear()` 将 `value` 设为 `''` 并派发 `change`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 拖动原生取色器、点击预设色块、文本输入完成（`change`）或点击清除按钮时 |
| `ui-open` | — | 取色面板打开完成时 |
| `ui-close` | — | 取色面板关闭时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 触发器（闭合态） | `Enter` / `Space` / `ArrowDown` / `ArrowUp` | 切换打开取色弹窗 |
| 取色弹窗内部 | `Tab` / `Shift+Tab` | 依次在原生取色器、Hex 文本框与各预设色块之间移动焦点 |
| 预设色块 | `Enter` / `Space` | 选中对应预设颜色 |
| 取色弹窗内部 | `Escape` | 关闭弹窗并将焦点归还触发器 |

### ARIA 与焦点契约
- 默认触发按钮声明 `aria-haspopup="dialog"` 与动态 `aria-expanded`。
- 弹出面板声明 `role="dialog"` 与 `aria-label`。
- 每个预设色块按钮均带 `aria-label="{{ $swatch }}"`。
- 禁用态：根节点与触发器挂 `data-disabled`，且 `pick()` / `onTextChange()` / `clear()` / `onTriggerKeydown()` 均在 JS 侧二次拦截禁用态。

### 关键边界场景
- **隐藏预设色板**：传入 `:presets="[]"` 时不输出 `color-picker-presets` DOM。
- **空值展示**：`value` 为 `''` 时，触发器左侧色块 `backgroundColor` 为 `transparent`，但文本槽展示 `'#000000'` 并标记 `data-placeholder`。

---

## 6. 样式与主题契约

- 触发器复用 `base.css` 统一表单控件表面；面板复用 `[popover]` 表面；内部文本框复用 `data-slot="input" data-size="sm"`。
- 关键 `data-slot` 钩子：`color-picker`、`color-picker-swatch`、`color-picker-content`、`color-picker-controls`、`color-picker-native`、`color-picker-presets`、`color-picker-preset`。
- 关键 **Theme Token**：`--spacing (h-8)`、`--radius-sm`、`--radius-md`、`--border-color-strong`、`--color-focus`、`--ring-color-focus`、`--transition-duration-fast`、`--ease-ui`。
- 预设色板固定 6 列等宽正方形（`aspect-ratio: 1`），悬停轻微放大（`scale(1.06)`）。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **现代原生能力优先**：直接复用原生 `<input type="color">` 与原生 `popover="auto"`，不引入重型第三方取色器。
- [ ] **安全 Hex 适配**：3 位短 Hex 自动展开，非法或空值安全回退 `#000000` 喂给原生取色器而不污染文本框原始值。
- [ ] **可定制预设色板**：内置 12 色常用色板，支持宿主传入自定义数组或传 `[]` 关闭。

### 需要您重点确认的潜在疑问 / 边界行为
1. **清空后触发器文本仍显示 `'#000000'` 而非占位文案**：
   - **当前实现**：`color-picker.blade.php` 传给 `picker-trigger` 的 `valueTextExpr` 为 `"value || '#000000'"`（且无 `placeholder` Prop）。开启 `clearable` 并点击清除后，`value` 为 `''`，色块变透明，但按钮上却显示灰色的 `#000000`，容易让用户误以为当前选中了黑色。
   - **待确认**：是否应新增 `placeholder` Prop（默认如 `__('ui::ui.select')` 或 `'#000000'`），并在空值时显示占位文案而非 `#000000`？
2. **预设色块缺少当前选中态视觉标识与 `aria-pressed`**：
   - **当前实现**：点击预设色块后，该色块既无勾选/高亮边框，也无 `aria-pressed`，且不会自动关闭弹窗。
   - **待确认**：是否需要为命中的预设色块增加选中态标识（大小写不敏感比对 `value`），以及点击预设色块后保持展开是否符合预期？
3. **弹窗与内部输入控件共用泛化的 `aria-label`（`__('ui::ui.select')`）**：
   - **当前实现**：`color-picker-content`、`color-picker-native` 与文本 `<input>` 三处 `aria-label` 全部写成 `__('ui::ui.select')`，屏幕阅读器无法区分“取色面板”“原生取色器”与“色值输入框”。
   - **待确认**：是否需要补充独立的本地化无障碍标签？
4. **文本框未做色值格式校验或规范化**：
   - **当前实现**：`onTextChange()` 仅执行 `trim()`，输入任意非颜色文本（如 `"abc"`）也会直接写入 `value` 并同步到 Livewire。
   - **待确认**：是否保持“交由宿主 Laravel 校验规则处理”，还是应在客户端失焦时限制/格式化 Hex？
