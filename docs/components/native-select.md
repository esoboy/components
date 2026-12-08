# NativeSelect（原生下拉选择器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::native-select>`（子组件：`.option` · `.optgroup`） |
| 分类 | 表单字段与基础输入 |
| 组件形态 | **Composable Component** + **Livewire Form Control** |
| `@blaze` 策略 | 根组件：`@blaze`；`.option` / `.optgroup`：`@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + 原生 `<select>` + Livewire 4 指令协作） |
| 关键源码 | [native-select/index.blade.php](../../resources/views/components/native-select/index.blade.php) · [native-select/option.blade.php](../../resources/views/components/native-select/option.blade.php) · [native-select/optgroup.blade.php](../../resources/views/components/native-select/optgroup.blade.php) · [native-select.css](../../assets/css/components/native-select.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 对原生 HTML `<select>`、`<option>` 与 `<optgroup>` 进行轻量样式与语义封装，提供与 **Component Library** 其他表单控件一致的高度、边框、圆角、聚焦环、校验错误态与下拉箭头外观。
- 零客户端 JS 运行时开销，直接受益于浏览器与移动端操作系统的原生选择器交互（滚轮弹层、系统级键盘搜索与无障碍支持），并与 Livewire 4 `wire:model*`、**Field Context** 及 Laravel `$errors` 原生协同。

### 明确不负责（与宿主应用的边界）
- 不接受 `:options` 数组快捷传参：所有选项与分组均由 **Host Application** 在默认插槽中使用 `<x-ui::native-select.option>` 与 `<x-ui::native-select.optgroup>`（或原生 `<option>`）声明（遵循 ADR-0006）。
- 不提供自定义 Popover 弹层、内嵌搜索框、远程异步搜索、一键清除按钮或富文本/图标选项：此类需求归属 `<x-ui::select>` 或 `<x-ui::combobox>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::native-select>` | 零 JS 原生 `<select>` 封装，移动端自动调用系统滚轮，适合轻量单选场景 |
| `<x-ui::select>` | 基于 Popover API 的自定义下拉面板，支持搜索、远程过滤、清除按钮、多选与富内容选项 |
| `<x-ui::combobox>` | 输入框式搜索选择器，多选以芯片（Chips）展示在输入框内 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::native-select>` | `<div>` 内含 `<select>` + `<x-ui::icon name="chevron-down">` | `native-select-wrapper` / `native-select` / `native-select-icon` | 外层相对定位容器 + 去除系统默认箭头的原生 `<select>` + 右侧装饰箭头图标 |
| `<x-ui::native-select.optgroup>` | `<optgroup>` | `native-select-optgroup` | 原生选项分组（透传 `label`、`disabled` 等原生属性） |
| `<x-ui::native-select.option>` | `<option>` | `native-select-option` | 原生选项（透传 `value`、`disabled`、`selected` 等原生属性） |

### 典型组合结构
```blade
<x-ui::field name="country" required>
    <x-ui::field.label>国家 / 地区</x-ui::field.label>
    <x-ui::native-select wire:model="country">
        <x-ui::native-select.option value="">请选择</x-ui::native-select.option>
        <x-ui::native-select.optgroup label="亚太地区">
            <x-ui::native-select.option value="cn">中国</x-ui::native-select.option>
            <x-ui::native-select.option value="jp">日本</x-ui::native-select.option>
        </x-ui::native-select.optgroup>
    </x-ui::native-select>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### `<x-ui::native-select>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制控件高度、内边距、字号与下拉箭头图标尺寸 |

### `<x-ui::native-select.option>` / `.optgroup` Props
- 两者均不声明额外 `@props`，以 `@blaze(fold: true)` 直接透传全部原生 HTML 属性（如 `value`、`label`、`disabled`、`selected`）。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（表单校验错误色由 `data-invalid` / `aria-invalid` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### `$attributes` 拆分与透传规则
- `<x-ui::native-select>` 将宿主属性拆分为两组：
  - **外层包裹 `<div>`（`data-slot="native-select-wrapper"`）**：接收 `class`、`style`、`wire:key`、`x-show`、`x-cloak`、`hidden` 以及所有 `x-transition*` 属性，并同步附加 `data-size`、`data-disabled`（条件）与 `data-invalid`（条件）。
  - **内层 `<select>`（`data-slot="native-select"`）**：接收其余全部属性（如 `wire:model*`、`id`、`name`、`aria-*`、`x-on:*`），排除 `UiAttributes::INTERNAL_CONTROL_ATTRS` 与外层键集，并与 `UiAttributes::control()` 解析出的 **Field Context** 元数据合并。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：原生 `<select>` 直接承接 `wire:model` / `wire:model.live` / `wire:model.change`，零 Alpine 中间状态，不存在 Morph 同步偏差。
- **Field Context 集成**：置于 `<x-ui::field>` 内时，内层 `<select>` 自动继承 `id`（关联 `<x-ui::field.label>`）、`name`（未绑定 `wire:model*` 时）、`aria-describedby`、`disabled`、`required`，并根据 Laravel `$errors` 自动设置 `data-invalid` 与 `aria-invalid="true"`。
- **问卷分步校验联动**：原生 `<select required>` 可被 `<x-ui::questionnaire>` 的 `checkValidity()` 原生校验通道直接识别。

### 对外事件清单
- 无自定义事件；直接使用原生 `<select>` 的 `input` / `change` 事件。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| `<select data-slot="native-select">` | `Space` / `Enter` / `ArrowDown` / `ArrowUp` | 按操作系统与浏览器原生规范展开下拉菜单或切换选项 |
| `<select data-slot="native-select">` | 字符键 | 浏览器原生前缀快速匹配（Typeahead） |
| `<select data-slot="native-select">` | `Escape` | 关闭原生下拉菜单 |

### ARIA 与焦点管理
- 使用原生语义元素 `<select>` / `<optgroup>` / `<option>`，完整保留系统无障碍树。
- 装饰性下拉箭头 `<x-ui::icon name="chevron-down" data-slot="native-select-icon" />` 默认具备 `aria-hidden="true"` 与 `pointer-events: none`，不干扰点击穿透与屏幕阅读器朗读。
- `:focus-visible` 显示 `--color-focus` 边框与 `--ring-color-focus`。

### 禁用态与关键边界场景
- **禁用态**：外层包裹容器通过 `[data-slot='native-select-wrapper']:has(select:disabled)`（**Modern Browser Baseline** `:has()`）或 `[data-disabled]` 统一置 `opacity: 0.5`，内层 `<select>` 置 `cursor: not-allowed; pointer-events: none`。
- **暗黑模式原生弹层可读性**：`native-select.css` 显式为 `[data-slot='native-select-option']` 与 `[data-slot='native-select-optgroup']` 设置 `background-color: Canvas; color: CanvasText;`，避免部分桌面浏览器在自定义深色背景 `<select>` 上弹出白底白字或黑底黑字的原生菜单。
- **RTL 适配**：使用逻辑属性 `padding-inline: 0.625rem 2rem` 与图标定位 `inset-inline-end: 0.625rem`，在 RTL 布局下自动将下拉箭头镜像至左侧。

---

## 6. 样式与主题契约

- 关键 `data-slot`：
  - `native-select-wrapper`：相对定位 Flex 外壳，宽度 `100%`。
  - `native-select`：`appearance: none` 隐藏系统默认箭头，右侧预留图标内边距（`xs`: `1.75rem`、`sm`: `1.875rem`、`md`: `2rem`、`lg`: `2.25rem`）。
  - `native-select-icon`：绝对垂直居中于行尾，颜色 `--text-color-muted`；`xs`/`sm` 下尺寸为 `--spacing (size-3.5)`、`md`/`lg` 下为 `--spacing (size-4)`。
- 关键依赖 **Theme Token**：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`、`--radius-md`、`--text-sm{,-xs,-sm}`、`--background-color-field`、`light-dark(--background-color-field, --background-color-muted)`、`--border-color-strong`、`--border-color-emphasis`、`--text-color-default`、`--text-color-muted`、`--color-focus`、`--color-danger`、`--ring-color-focus`、`--ring-color-invalid`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **零 JS 组合式封装**：仅封装样式、**Field Context** 与 `$errors`，无 Alpine 状态层，`.option` 与 `.optgroup` 均开启 `@blaze(fold: true)`。
- [ ] **暗黑模式系统色兜底**：选项与分组显式使用 `Canvas` / `CanvasText`，保障跨平台原生下拉弹层对比度。
- [ ] **外层布局属性路由**：`class`、`style`、`wire:key`、`x-show`、`x-cloak`、`hidden`、`x-transition*` 自动路由到 `native-select-wrapper`，确保宽度/显隐控制同时作用于 `<select>` 与右侧图标。
- [ ] **仅支持 `size`**：不支持 `variant` 与 `status`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **宿主通过 `class` 覆盖内层 `<select>` 样式时会被路由到外层 `<div>`**：
   - **当前实现**：`class` 属于 `$wrapperKeys`，全部应用在 `native-select-wrapper` 上。宿主传入 `class="w-48"` 或 `class="mt-2"` 符合预期，但若传入 `class="bg-transparent border-0"` 则只会作用在外层 `<div>` 而无法直接覆盖 `<select>`。
   - **待确认**：该拆分策略是否符合预期（与 `password-input` 等带外壳的控件保持一致）？
2. **原生 `<select multiple>` 与 HTML `size` 属性不兼容**：
   - **当前实现**：`size` Prop 被组件用于 **Size Scale**（`xs` / `sm` / `md` / `lg`），因此无法直接传递原生 HTML 的 `size="5"` 列表行数属性；同时若传入 `multiple`，固定高度 `--spacing (h-6..9) *` 与绝对定位的 `chevron-down` 箭头会产生遮挡和裁剪。
   - **待确认**：`<x-ui::native-select>` 是否明确定位为**仅限单行单选原生下拉框**（多选场景统一引导使用 `<x-ui::select multiple>` 或 `<x-ui::combobox multiple>`）？
