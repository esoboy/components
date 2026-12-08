# Accordion（手风琴折叠面板）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::accordion>`（子组件：`.item` · `.trigger` · `.content`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（交互式容器，支持 `x-modelable` / `wire:model*`，非 **Livewire Form Control**） |
| `@blaze` 策略 | 全部 4 个模板均为 `@blaze` |
| Alpine 模块 | `uiAccordion`（[disclosure.js](../../assets/js/components/disclosure.js)），复用 `dom.js`、`keyboard.js`、`value.js` |
| 关键源码 | [accordion/index.blade.php](../../resources/views/components/accordion/index.blade.php) · [accordion/item.blade.php](../../resources/views/components/accordion/item.blade.php) · [accordion/trigger.blade.php](../../resources/views/components/accordion/trigger.blade.php) · [accordion/content.blade.php](../../resources/views/components/accordion/content.blade.php) · [accordion.css](../../assets/css/components/accordion.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供成组垂直折叠面板，支持单选展开（互斥）与多选展开（`multiple`），以及单选模式下是否允许全部收起（`collapsible`）。
- 通过 Alpine `x-collapse` 提供平滑高度展开/收起过渡，并在同组触发器间提供符合 WAI-ARIA Accordion 模式的垂直键盘导航。

### 明确不负责（与宿主应用的边界）
- 不接受 `:items` 数据数组快捷渲染：每个折叠项、触发器内容与面板正文由 **Host Application** 通过子组件声明（遵循 ADR-0006）。
- 不承担单区块独立折叠（无成组互斥与上下键导航需求）：单个可折叠区域应使用 `<x-ui::collapsible>`。
- 不内置卡片外框或背景色：默认透明背景与项间底部分隔线，如需卡片包裹由宿主外层组合 `<x-ui::card>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::accordion>` | 成组折叠面板，支持单/多选值绑定、互斥展开与触发器间垂直键盘循环导航 |
| `<x-ui::collapsible>` | 单区块独立展开/收起容器，绑定布尔 `open` 状态，支持自定义 **Trigger Container** |
| `<x-ui::tabs>` | 同级面板互斥切换，始终仅展示一个激活面板且采用标签页栏布局 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::accordion>` | `<div>` | `accordion` | 根节点，挂载 `x-data="uiAccordion(...)"` 与 `x-modelable="value"` |
| `<x-ui::accordion.item>` | `<div>` | `accordion-item` | 单个折叠项作用域，声明 `x-id="['ui-accordion']"` 并通过 `@aware` 向子级传递 `value` 与 `disabled` |
| `<x-ui::accordion.trigger>` | `<div role="button">` | `accordion-trigger` | 触发器行，包含 `<span>{{ $slot }}</span>` 与自动旋转的 `chevron-down` 图标（`data-slot="accordion-chevron"`） |
| `<x-ui::accordion.content>` | `<div role="region">` | `accordion-content` / `accordion-body` | 折叠内容区域，通过 `x-show` + `x-collapse` + `x-cloak` 驱动高度动画 |

### 典型组合结构
```blade
<x-ui::accordion value="shipping" :collapsible="true">
    <x-ui::accordion.item value="shipping">
        <x-ui::accordion.trigger>配送说明</x-ui::accordion.trigger>
        <x-ui::accordion.content>订单确认后 24 小时内发货。</x-ui::accordion.content>
    </x-ui::accordion.item>

    <x-ui::accordion.item value="returns" disabled>
        <x-ui::accordion.trigger>退换货政策</x-ui::accordion.trigger>
        <x-ui::accordion.content>支持 7 天无理由退换。</x-ui::accordion.content>
    </x-ui::accordion.item>
</x-ui::accordion>
```

---

## 3. Props 与正交契约

### `<x-ui::accordion>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `mixed` | `null` | 初始展开项值；`multiple="true"` 时归一化为数组（标量自动包成 `[value]`，空值归一化为 `[]`） |
| `multiple` | `bool` | `false` | 是否允许同时展开多项；为 `true` 时绑定值为数组 |
| `collapsible` | `bool` | `true` | 单选模式（`multiple="false"`）下，点击已展开项是否允许将其收起（置为 `null`） |

### `<x-ui::accordion.item>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string\|int`（必填） | — | 该项的唯一标识值（统一转为字符串进行比对） |
| `disabled` | `bool` | `false` | 禁用该折叠项（传递至 `.trigger` 输出 `data-disabled`、`aria-disabled="true"`、`tabindex="-1"`） |

`<x-ui::accordion.trigger>` 与 `<x-ui::accordion.content>` 通过 `@aware` 继承所属 `.item` 的 `value`（及 `.trigger` 继承 `disabled`），无独立自定义 Props。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 全部 4 个模板均通过 `$attributes->merge([...])` 直接透传宿主属性（含 `wire:model*`、`class`、`x-on:change` 等）。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 协同
- 根节点声明 `x-modelable="value"`，宿主可直接绑定 `wire:model` / `wire:model.live` 与服务端同步当前展开项（单选为标量或 `null`，多选为数组）。
- 不依赖 **Field Context**，不输出隐藏表单字段。

### 状态机与核心流程
1. **展开态判定（`isOpen(item)`）**：
   - 将候选值转为字符串 `String(item)`；多选模式调用 `hasValue(this.value, key)`，单选模式要求 `hasScalarValue(this.value) && String(this.value) === key`。
   - `.item` 实时同步 **State Attribute**：`data-open`（展开）与 `data-closed`（收起）。
2. **切换动作（`toggle(item)`）**：
   - 若根节点处于禁用态（`isDisabled(this.$root)`）则直接返回。
   - 多选模式：调用 `toggleListValue(this.value, item)` 增删条目。
   - 单选模式：若目标项已展开且 `collapsible === true`，将 `value` 置为 `null`；若目标项未展开，将 `value` 置为 `item`。
   - 派发 `change` 事件（`detail: { value }`）。
3. **嵌套隔离**：
   - 键盘导航收集触发器时，显式过滤 `el.closest('[data-slot="accordion"]') === this.$root`，避免嵌套手风琴时外层上下键误跳入内层触发器。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 触发器点击或键盘激活调用 `toggle()` 时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| `.trigger` | `Enter` / `Space` | 阻止默认行为并切换当前项展开态（仅当 `event.target === event.currentTarget` 且未禁用时生效） |
| `.trigger` | `ArrowDown` / `ArrowUp` | 在同一 `<x-ui::accordion>` 内的可见未禁用触发器间循环移动焦点（`orientation: 'vertical', loop: true`） |
| `.trigger` | `Home` / `End` | 跳转至同组首个 / 最后一个可用触发器 |

### ARIA 与焦点管理
- 每个 `.item` 声明独立 `x-id="['ui-accordion']"`：
  - `.trigger` 绑定 `role="button"`、`id="$id('ui-accordion') + '-trigger'"`、`aria-controls="$id('ui-accordion') + '-content'"` 与动态 `aria-expanded`。
  - `.content` 绑定 `role="region"`、`id="$id('ui-accordion') + '-content'"` 与 `aria-labelledby="$id('ui-accordion') + '-trigger'"`。
- 禁用项触发器设置 `tabindex="-1"`、`data-disabled`、`aria-disabled="true"`，跳过 Tab 聚焦与箭头导航，且 CSS 设置 `pointer-events: none; opacity: 0.5`。

### 关键边界场景
- **展开内容内部聚焦环防裁切**：`accordion-content` 设置 `margin-inline: -0.25rem; padding-inline: 0.25rem; overflow: hidden;`，确保内部表单控件或按钮聚焦时的外发光焦点环不被 `overflow: hidden` 裁切。
- **首屏防闪烁**：`.content` 带有 `x-cloak`，避免 Alpine 初始化前折叠面板短暂闪现。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，仅使用 `[data-slot='accordion*']`、`[aria-expanded='true']`、`[data-disabled]` 等语义选择器。
- 关键 **Theme Token**：
  - 边框与文本：`--border-color-default`（项间底部分隔线，`:not(:last-child)`）、`--text-color-default`、`--text-color-muted`
  - 控件排版与焦点：`--text-sm`、`--text-sm--line-height`、`--radius-lg`、`--color-focus`、`--ring-color-focus`、`--spacing (size-4)`
  - 动效：`--transition-duration-fast`、`--transition-duration-normal`（箭头 `rotate(180deg)` 旋转）、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **组合式声明与 `@aware` 级联**：`.trigger` 与 `.content` 自动从所属 `.item` 继承 `value` 与 `disabled`，避免重复传参。
- [ ] **单/多选与可全收起控制**：支持 `multiple`、`collapsible` 与 `wire:model*` 双向绑定。
- [ ] **完整 ARIA 双向关联**：基于 `x-id` 自动绑定 `aria-controls` 与 `aria-labelledby`，支持嵌套手风琴键盘导航隔离。
- [ ] **焦点环安全边距**：折叠内容容器预留 `0.25rem` 水平扩展边距防止内部焦点环被裁切。

### 需要您重点确认的潜在疑问 / 边界行为
1. **单选且 `collapsible="false"` 时，重复点击已展开项仍派发 `change` 事件**：
   - **当前实现**：`disclosure.js` 中 `toggle()` 在 `multiple === false && isOpen(item) && !collapsible` 分支下未修改 `this.value`，但方法末尾仍无条件执行 `this.$dispatch('change', { value: this.value })`。
   - **待确认**：当值未发生实际变化时，是否应跳过派发 `change` 事件？
2. **整组禁用缺少显式 `disabled` Prop**：
   - **当前实现**：`uiAccordion.toggle()` 已支持检测 `isDisabled(this.$root)`，但 `accordion/index.blade.php` 并未声明 `disabled` prop，也未向子项 `@aware` 下发整组禁用状态（宿主手动在根节点写 `data-disabled` 不会给各触发器加上 `tabindex="-1"` 与 `opacity: 0.5` 样式）。
   - **待确认**：是否需要为 `<x-ui::accordion>` 补充 `disabled` prop 并级联至子项，还是保持仅支持单条目禁用？
3. **触发器采用 `<div role="button">` 而非语义 `<button>`**：
   - **当前实现**：`accordion/trigger.blade.php` 渲染 `<div role="button" tabindex="0">`，并允许在插槽中放富文本或辅助徽章（避免嵌套交互标签限制），同时未包裹在 `<h3>` 等标题元素中。
   - **待确认**：是否符合预期的富内容触发器取舍（允许插槽内放自定义结构，键盘 `Enter`/`Space` 仅在事件源为触发器本身时响应）？
