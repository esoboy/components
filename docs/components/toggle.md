# Toggle（切换按钮）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::toggle>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子组件 + **Livewire Form Control** |
| `@blaze` 策略 | `@blaze`（因消费 **Field Context** 与动态绑定，不折叠） |
| Alpine 模块 | `uiToggle`（[toggle.js](../../assets/js/components/toggle.js)） |
| 关键源码 | [toggle.blade.php](../../resources/views/components/toggle.blade.php) · [toggle.css](../../assets/css/components/toggle.css) · [toggle.js](../../assets/js/components/toggle.js) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供具备持久“按下/弹起（pressed）”二元状态的按钮式切换控件（如富文本工具栏的加粗/斜体开关、收藏/静音切换），同步维护 `aria-pressed` 与 `data-pressed`。
- 作为标准 **Livewire Form Control**，通过 `x-modelable="pressed"` 与 Livewire 4 的 `wire:model*` 双向绑定布尔值，并自动接入 **Field Context** 与 Laravel `$errors` 校验体系。

### 明确不负责（与宿主应用的边界）
- 不承担一次性动作提交或链接导航（无 `href` 与 `loading` 机制）：此类场景归属 `<x-ui::button>`。
- 不管理多按钮互斥或数组多选集合：此类场景归属 `<x-ui::toggle-group>`。
- 不渲染传统 HTTP 表单隐藏域（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::toggle>` | 按钮形态的二元按下态切换（`aria-pressed`），常用于工具栏与紧凑开关 |
| `<x-ui::toggle-group>` | 成组的单选/多选按下态切换集合，支持方向键循环导航 |
| `<x-ui::switch>` | 滑块轨道形态的布尔开关（`role="switch"` + `aria-checked`），常用于设置项 |
| `<x-ui::button>` | 无持久按下态的一次性动作按钮或导航链接 |

---

## 2. 组合结构与插槽

- **单节点根元素**：无子组件；仅提供默认插槽 `{{ $slot }}`（可放文本、`<x-ui::icon>` 或两者组合）。
- **渲染元素**：`<button type="button">`。
- **公开 Slot**：`data-slot="toggle"`（根节点）。

### 典型组合结构
```blade
{{-- 独立图标切换按钮 --}}
<x-ui::toggle wire:model.live="isBold" variant="outline" size="icon-sm" aria-label="加粗">
    <x-ui::icon name="bold" />
</x-ui::toggle>

{{-- 配合 Field Context 使用 --}}
<x-ui::field name="pinned" required>
    <x-ui::field.label>置顶文章</x-ui::field.label>
    <x-ui::toggle wire:model="pinned" variant="outline">
        <x-ui::icon name="pin" /> 置顶
    </x-ui::toggle>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验，仅允许 `['default', 'outline']`；非法值抛 `InvalidArgumentException` | 控制按钮边框形态（无边框透明底 / 描边） |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验，允许 `ComponentSize::BUTTON`；非法值抛 `InvalidArgumentException` | 控制高度、内边距、字号或方形图标尺寸 |
| `pressed` | `bool` | `false` | 布尔强转 `(bool) $pressed` | 初始按下态（未绑定 `wire:model*` 或首屏渲染时使用） |

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `outline`（默认 `default`）。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::BUTTON` — `xs` | `sm` | `md` | `lg` | `icon-xs` | `icon-sm` | `icon` | `icon-lg`（默认 `md`）。

### 属性解析与透传规则（`UiAttributes::control`）
- 经 `UiAttributes::control()` 自动解析并合并 **Field Context** 与 `$errors` 校验态：
  - 继承 `id`、`aria-describedby`、`disabled`、`data-disabled`、`data-invalid`、`aria-invalid`。
  - 显式剥离 `INTERNAL_CONTROL_ATTRS`（`invalid`、`error-key`、`error-bag`、`aria-describedby`、`disabled`、`required`）以及 `name`、`required`（不向 `<button>` 输出非法的 HTML `required` / `name` 属性），若为必填则转换为 `data-required` 与 `aria-required="true"`。
- 其余宿主属性（`wire:model*`、`class`、`aria-label`、`x-on:change`、`data-*` 等）全部透传至 `<button>`；默认 `type="button"`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 与 Field Context 集成
- **双向绑定**：通过 `x-data="uiToggle(...)"` 与 `x-modelable="pressed"` 直接响应 `wire:model` / `wire:model.live`。
- **Field Context 集成**：置于 `<x-ui::field>` 内时，自动继承 `id`（使 `<x-ui::field.label>` 点击可聚焦按钮）、`aria-describedby`、`disabled`、`required` 与 `$errors` 触发的 `data-invalid` / `aria-invalid="true"`。
- **问卷分步校验联动**：在 `init()` 中调用 `attachStepValidation(this, { required: this.required, isEmpty: () => !this.pressed, watchProp: 'pressed' })`。处于 `<x-ui::questionnaire>` 中且标记为必填时，未按下状态会阻断下一步并触发 `ui-invalid`；一旦按下即自动清除客户端错误标记。

### 客户端状态流程
1. 用户点击按钮（或聚焦后按 `Enter` / `Space` 触发原生 `click`）。
2. `toggle()` 首先检查 `this.disabled || isDisabled(this.$root)`，若禁用则直接返回。
3. 翻转 `this.pressed = !this.pressed`，同步更新 `aria-pressed="true|false"` 与 `data-pressed`（按下时输出空属性 `data-pressed=""`，弹起时移除）。
4. 向根节点派发 `change` 事件（`detail: { pressed: this.pressed }`）。
5. 组件销毁时调用 `validator?.destroy()` 清理校验钩子。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ pressed: boolean }` | 用户点击切换按下态时 |
| `ui-invalid` | `{ message: string }` | 问卷分步必填校验失败时（由 `bindStepValidation` 冒泡派发） |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 按键 | 行为 |
| --- | --- |
| `Tab` / `Shift + Tab` | 遵循原生 `<button>` 聚焦顺序 |
| `Enter` / `Space` | 触发原生按钮 `click`，切换 `pressed` 状态 |

### ARIA 与焦点管理
- 始终输出动态 `aria-pressed="true"` 或 `aria-pressed="false"`（通过 `String(pressed)`）。
- `:focus-visible` 提升 `position: relative; z-index: 1;`，展示 `--color-focus` 边框与 `--ring-color-focus`。
- 使用 `size="icon-xs|icon-sm|icon|icon-lg"` 仅放图标时，**Host Application** 必须提供 `aria-label` 或隐藏文本。

### 禁用态与关键边界场景
- 禁用时输出原生 `disabled` 与 `data-disabled`，样式置 `opacity: 0.5; pointer-events: none;`，且 JS 中双重校验 `this.disabled || isDisabled(this.$root)`。
- 内部 `svg` 默认 `pointer-events: none; flex-shrink: 0;`，尺寸随 `size` 档位切换（`xs`/`icon-xs` -> `--spacing (size-3)`，`sm`/`icon-sm` -> `--spacing (size-3.5)`，其余 -> `--spacing (size-4)`）。

---

## 6. 样式与主题契约

- 样式定义在 [toggle.css](../../assets/css/components/toggle.css) 的 `@layer components` 中，与 `toggle-group-item` 共享核心视觉规则。
- 关键 `data-slot` 与 **State Attribute** 钩子：
  - `data-slot="toggle"`
  - `data-variant="default|outline"`
  - `data-size="xs|sm|md|lg|icon-xs|icon-sm|icon|icon-lg"`
  - `data-pressed` / `aria-pressed="true"`（按下态背景 `--background-color-muted-hover`）
  - `data-disabled` / `:disabled`、`data-invalid`、`data-required`
- 关键 **Theme Token**：
  - 尺寸与圆角：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`、`--radius-md`、`--text-sm{,-xs,-sm}`、`--size-icon-{xs,sm,md}`
  - 颜色与光环：`--text-color-default`、`--border-color-strong`、`--background-color-muted`、`--background-color-muted-hover`、`--color-focus`、`--color-danger`、`--ring-color-focus`、`--ring-color-invalid`
  - 动效：`--transition-duration-fast`、`--ease-ui`
- 暗黑模式与状态色隔离：不消费 `--status-*`，仅使用中性表面与 `--color-danger` 校验环；`base.css` 的 `:where([data-slot]):not([data-status])` 保证其 `--ring-color-focus` 不受祖先 `data-status` 污染。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **Livewire 表单闭环**：支持 `wire:model*`、`FieldContext` 继承与 `$errors` 自动高亮，无隐藏 `<input>`。
- [ ] **正交尺寸与变体**：复用 `ComponentSize::BUTTON`（含 4 档图标尺寸），形态限定 `default` 与 `outline`，非法值抛异常。
- [ ] **状态属性驱动**：通过 `aria-pressed` 与 `data-pressed` 同步驱动辅助技术与按下态样式。

### 需要重点确认的潜在疑问 / 边界行为
1. **`<button>` 上输出 `aria-required="true"` 的 ARIA 规范合规性**：
   - **当前实现**：当 `<x-ui::toggle>` 处于 `required` 字段或显式传 `required` 时，Blade 会输出 `aria-required="true"`（[toggle.blade.php](../../resources/views/components/toggle.blade.php#L23)）。根据 WAI-ARIA 1.2 规范，`aria-required` 仅适用于表单输入/选择类角色（如 `checkbox`、`switch`、`combobox`），**在 `role="button"` 上属于非允许属性**（无障碍自动化检测如 axe-core 会告警）。
   - **待确认**：是否移除 `<button>` 上的 `aria-required="true"`，仅保留 `data-required` 供 `bindStepValidation` 与样式使用？
2. **缺少 `disabled` 显式 Prop 声明**：
   - **当前实现**：`@props` 未声明 `disabled`，而是通过 `$attributes` 传入并由 `UiAttributes::control()` 识别。这导致 Blade IDE 补全与静态分析看不到 `disabled` prop（而 `<x-ui::button>` 和 `<x-ui::toggle-group>` 均显式声明了 `'disabled' => false`）。
   - **待确认**：是否为 `toggle.blade.php` 补全 `'disabled' => false` prop 声明以保持 API 一致性？
3. **`data-variant="default"` 按下态与悬停态对比度**：
   - **当前实现**：悬停态使用 `--background-color-muted`，按下态使用 `--background-color-muted-hover`，两者均为中性浅灰层次，不提供 `status` 语义着色。
   - **待确认**：工具栏场景下的中性按下态对比度是否满足设计预期，还是需要支持可选 `status`？
