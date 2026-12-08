# Switch（开关）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::switch>` |
| 分类 | 表单字段与基础输入 |
| 组件形态 | 单文件原子 **Livewire Form Control** |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | 无（纯服务端渲染 + 原生 `<input type="checkbox" role="switch">` + Livewire 4 指令协作） |
| 关键源码 | [switch.blade.php](../../resources/views/components/switch.blade.php) · [switch.css](../../assets/css/components/switch.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供符合 WAI-ARIA `role="switch"` 语义的二元开/关表单控件，直接基于单个原生 `<input type="checkbox" role="switch">` 实现，零包裹 DOM、零客户端 JS。
- 与 Livewire 4 的 `wire:model` / `wire:model.live` 以及 **Field Context**、Laravel `$errors` 原生协同。
- 通过正交的 `size` 与 `status` 契约统一尺寸与开启态语义色板，并原生适配 RTL 滑块方向。

### 明确不负责（与宿主应用的边界）
- 不内置开/关文字标签（如 `on-label` / `off-label`）或内部图标：伴随说明文字由 **Host Application** 使用 `<x-ui::field>` 或 `<label>` 自行排布。
- 不支持三态/半选态（`indeterminate`）：开关严格表达二元布尔态（开/关）。
- 不负责加载中转圈（`loading`）态或异步防抖：异步提交反馈由宿主通过 `wire:loading` 配合外部状态呈现。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::switch>` | 面向配置项或即时生效的二元开关（`role="switch"`） |
| `<x-ui::checkbox>` | 面向表单勾选、多选集合或条款确认，支持 `indeterminate` 半选态 |
| `<x-ui::toggle>` | 面向工具栏/操作区的按钮式按下切换控件（`<button aria-pressed>`） |

---

## 2. 组合结构与插槽

- **单节点根元素**：无子组件、无插槽；直接渲染单个自闭合 `<input type="checkbox" role="switch" data-slot="switch" />`。
- 内部滑块圆钮完全由 CSS `::before` 伪元素绘制，保持最简 DOM 结构。
- **公开 Slot**：
  - `data-slot="switch"`（根节点 `<input>`）

### 典型用法
```blade
<x-ui::field name="notifications" orientation="horizontal">
    <x-ui::field.content>
        <x-ui::field.label>开启邮件通知</x-ui::field.label>
        <x-ui::field.description>接收订单状态与系统安全提醒。</x-ui::field.description>
    </x-ui::field.content>
    <x-ui::switch wire:model.live="notifications" status="success" />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制轨道宽高、滑块直径与位移距离 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制开启态轨道色、滑块前景色与聚焦环色板 |
| `checked` | `bool` | `false` | 布尔强转 `(bool) $checked` | 初始开启态；绑定 `wire:model*` 时由 Livewire 控制，建议不重复传 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，开启态回退至 `--color-primary`）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。
  - `xs`：轨道 `1.5rem × 0.875rem`，滑块 `0.625rem`，位移 `0.625rem`
  - `sm`：轨道 `1.75rem × 1rem`，滑块 `0.75rem`，位移 `0.75rem`
  - `md`：轨道 `2rem × 1.125rem`，滑块 `0.875rem`，位移 `0.875rem`
  - `lg`：轨道 `2.5rem × 1.375rem`，滑块 `1.125rem`，位移 `1.125rem`

### `$attributes` 拆分与透传规则
- 通过 `UiAttributes::control()` 合并 **Field Context**（`id`、`name`、`aria-describedby`、`disabled`、`required`、`data-invalid`、`aria-invalid`）与 `data-slot="switch"`、`data-size`、`data-status`、`type="checkbox"`、`role="switch"`、`checked`。
- 透传除 `UiAttributes::INTERNAL_CONTROL_ATTRS`（`invalid`、`error-key`、`error-bag`、`aria-describedby`、`disabled`、`required`）之外的全部宿主属性（如 `wire:model*`、`class`、`id`、`value`、`aria-label`、`x-on:*`）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 协同
- **双向绑定**：原生 `<input type="checkbox">` 直接由 Livewire 4 接管 `wire:model` / `wire:model.live` / `wire:model.boolean`，无客户端中间状态与 Morph 冲突。
- **Field Context 集成**：置于 `<x-ui::field>` 内时自动继承 `id`（点击 `<x-ui::field.label>` 可直接切换开关）、`aria-describedby`、`disabled`、`required`，并根据 Laravel `$errors` 自动应用 `data-invalid` 与 `aria-invalid="true"`。
- **问卷分步校验联动**：原生 `required` 属性可被 `<x-ui::questionnaire>` 原生校验流程直接识别。

### 状态属性（State Attribute）与伪类
- 开关状态由浏览器原生 `:checked` 伪类驱动，无额外 JS 维护 `data-state`。
- 禁用态由原生 `:disabled` 与 `data-disabled` 共同驱动。
- 校验错误态由 `data-invalid` 与 `aria-invalid="true"` 驱动。

### 对外事件清单
- 无自定义事件；直接使用原生 `input` / `change` 事件。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| `<input data-slot="switch">` | `Space` | 切换开/关状态（浏览器原生复选框行为） |
| `<input data-slot="switch">` | `Tab` / `Shift + Tab` | 顺序移入/移出焦点 |

### ARIA 与焦点管理
- 使用原生 `<input type="checkbox" role="switch">`，遵循 ARIA 1.2 规范将原生 `checked` 映射为开关语义，屏幕阅读器会播报为“开关（开/关）”。
- 独立使用且无可见 `<label>` 关联时，**Host Application** 必须传入 `aria-label` 或 `aria-labelledby`。
- `:focus-visible` 呈现语义色边框（`--status-color, var(--color-focus)`）与 `--ring-color-focus`。

### 禁用态与关键边界场景
- **禁用态**：输出原生 `disabled` 与 `data-disabled`，样式置 `opacity: 0.5`、`cursor: not-allowed`、`pointer-events: none`。
- **RTL 镜像**：借助 **Modern Browser Baseline** 的 CSS Selectors Level 4 `:dir(rtl)` 伪类，在 RTL 模式下开启态自动反向位移 `translateX(calc(var(--switch-offset) * -1))`。

---

## 6. 样式与主题契约

### 关键 `data-slot` 与内部变量
- `[data-slot='switch']`：定义局部滑块变量 `--switch-thumb` 与位移变量 `--switch-offset`，轨道背景默认 `--background-color-muted-strong`，开启态切换为 `--status-color, var(--color-primary)`（悬停为 `--status-hover, var(--color-primary-hover)`）。
- `[data-slot='switch']::before`：圆形滑块，带 `--shadow-control` 阴影与 `transform` / `background-color` 过渡（`--transition-duration-fast`、`--ease-ui`）。

### 暗黑模式与状态色隔离
- **暗黑模式**：关闭态通过 `@variant dark { --switch-thumb: var(--text-color-default); }` 提升滑块与深色轨道的对比度；开启态统一切换为 `--status-on, var(--color-on-primary)`。
- **状态色隔离**：`base.css` 对 `[data-slot='switch']:not([data-status])` 重置全部 `--status-*` 与 `--ring-color-focus`，防止祖先容器的 `data-status` 污染中性开关。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **单节点零 JS**：使用原生 `<input type="checkbox" role="switch">` + CSS `::before` 滑块，无包裹层与 Alpine 运行时开销。
- [ ] **现代 CSS RTL 适配**：直接使用 `:dir(rtl):checked::before` 翻转位移方向，无需额外属性。
- [ ] **正交属性**：支持 `status`（5 种语义色板）与 `size`（`xs` / `sm` / `md` / `lg`），不支持 `variant`。
- [ ] **暗黑模式对比度**：暗黑关闭态滑块自动切换为 `--text-color-default`，开启态遵循 `--status-on` / `--color-on-primary`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`prefers-reduced-motion: reduce` 未关闭滑块位移动画**：
   - **当前实现**：`base.css` 针对 `spinner`、`skeleton`、`progress` 等关闭或减缓了动画，但 `switch.css` 中 `::before` 的 `transition: transform var(--transition-duration-fast)` 未在 `prefers-reduced-motion: reduce` 下关闭。
   - **待确认**：是否需要补充减少动态效果媒体查询以禁用滑块位移过渡，还是保持轻量的 `duration-fast` 过渡即可？
2. **错误态在开启后仍保留危险色边框**：
   - **当前实现**：`[data-slot='switch'][data-invalid]` 无论是否 `:checked` 均保持 `border-color: var(--color-danger)` 与 `box-shadow: var(--ring-color-invalid)`（而 `radio-group.css` 在 `:checked` 时会恢复主色边框）。
   - **待确认**：开关在校验失败（如“必须同意协议”）且已勾选后，是否预期持续保留红色边框直到服务端清除 `$errors`，还是保持现状即可？
