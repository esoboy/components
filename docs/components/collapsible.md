# Collapsible（可折叠容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::collapsible>`（子组件：`.trigger` · `.content`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（交互式容器，支持 `x-modelable` / `wire:model*`，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件：`@blaze`；`.trigger` / `.content`：`@blaze(fold: true)` |
| Alpine 模块 | `uiDisclosure`（[disclosure.js](../../assets/js/components/disclosure.js)），复用 `dom.js` |
| 关键源码 | [collapsible/index.blade.php](../../resources/views/components/collapsible/index.blade.php) · [collapsible/trigger.blade.php](../../resources/views/components/collapsible/trigger.blade.php) · [collapsible/content.blade.php](../../resources/views/components/collapsible/content.blade.php) · [collapsible.css](../../assets/css/components/collapsible.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供单个独立区域的平滑展开/收起交互容器，使用布尔值 `open` 驱动状态与 Alpine `x-collapse` 过渡动画。
- 采用 **Trigger Container** 模式（`<x-ui::collapsible.trigger>`），允许 **Host Application** 在触发器内自由放置 `<x-ui::button>` 或任意交互元素，并自动向内层可聚焦目标同步 `aria-expanded`。

### 明确不负责（与宿主应用的边界）
- 不提供预设标题栏外观或旋转箭头图标：触发器外观完全由 **Host Application** 在 `.trigger` 插槽内自由组合。
- 不承担多面板互斥或触发器间键盘上下键导航：成组折叠面板归属 `<x-ui::accordion>`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::collapsible>` | 单区块独立展开/收起，无内置视觉装饰，触发器形态完全由宿主定制 |
| `<x-ui::accordion>` | 成组折叠面板，内置标题行样式、箭头图标、单/多选值管理与垂直键盘导航 |
| `<x-ui::card>` | 静态内容卡片容器，无展开/收起状态机 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::collapsible>` | `<div>` | `collapsible` | 根节点，挂载 `x-data="uiDisclosure(...)"`、`x-modelable="open"` 及动态 `data-open`/`data-closed` |
| `<x-ui::collapsible.trigger>` | `<div>`（**Trigger Container**） | `collapsible-trigger` | 触发器容器，挂载 `x-ref="trigger"`、`data-aria-expanded-proxy` 与 `x-on:click="toggle()"` |
| `<x-ui::collapsible.content>` | `<div>` | `collapsible-content` | 折叠内容区域，挂载 `x-show="open"`、`x-collapse` 与 `x-cloak` |

### 典型组合结构
```blade
<x-ui::collapsible :open="false">
    <div class="flex items-center justify-between">
        <span class="text-sm font-medium">高级筛选条件</span>
        <x-ui::collapsible.trigger>
            <x-ui::button variant="ghost" size="icon-sm" aria-label="展开或收起筛选">
                <x-ui::icon name="chevrons-up-down" size="sm" />
            </x-ui::button>
        </x-ui::collapsible.trigger>
    </div>
    <x-ui::collapsible.content>
        {{-- 可折叠内容 --}}
    </x-ui::collapsible.content>
</x-ui::collapsible>
```

---

## 3. Props 与正交契约

### `<x-ui::collapsible>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | 初始展开状态；可通过 `wire:model*` 或 `x-model` 双向受控 |
| `disabled` | `bool` | `false` | 是否禁用切换；输出 `data-disabled` 并在 `toggle()` 中阻断状态变更 |

`.trigger` 与 `.content` 无自定义 Props。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 三个模板均通过 `$attributes->merge([...])` 透传全部宿主属性至各自根 `<div>`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 协同
- 根节点声明 `x-modelable="open"`，支持宿主通过 `wire:model` / `wire:model.live` 与服务端布尔属性双向同步。

### 状态机与核心流程
1. **初始化与 `aria-expanded` 代理**：
   - `uiDisclosure.init()` 在 `$nextTick` 后调用 `syncTriggerAria(this, this.open)`，并 `$watch('open')` 持续同步。
   - 当 `$refs.trigger` 为不带 `role` 的 `<div>` 且具有 `data-aria-expanded-proxy` 时，通过 `resolveFocusableTarget(trigger)` 查找内部首个可聚焦元素（如 `<button>`）并同步写入 `aria-expanded="true|false"`。
2. **切换（`toggle()`）**：
   - 若 `this.disabled` 为真或根节点处于禁用态（`isDisabled(this.$root)`），直接返回。
   - 翻转 `this.open = !this.open`，同步更新根节点 `data-open` / `data-closed` **State Attribute**，并派发 `change` 事件。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ open }` | 成功切换展开/收起状态后 |

---

## 5. 无障碍与边界条件

### 键盘与焦点
- `.trigger` 本身是 **Trigger Container**（普通 `<div>`，无 `tabindex`），键盘交互（`Enter` / `Space`）由 **Host Application** 放入其中的原生 `<button>`（如 `<x-ui::button>`）承接，点击事件冒泡至 `.trigger` 的 `x-on:click="toggle()"`。

### ARIA 契约
- 当 `.trigger` 内部放置了可聚焦交互元素（如 `<button>`）时，`uiDisclosure` 自动向其代理写入 `aria-expanded="true|false"`。
- 当宿主在 `.trigger` 上自行声明 `role` 或内部无独立可聚焦元素时，`syncTriggerAria` 不会强制改写属性。

### 关键边界场景
- **焦点环防裁切**：`collapsible-content` 同样设置 `margin-inline: -0.25rem; padding-inline: 0.25rem; overflow: hidden;`，避免折叠面板内元素的焦点环边缘被裁剪。
- **首屏防闪烁**：`.content` 带有 `x-cloak`，防止未展开内容在 Alpine 初始化前闪现。

---

## 6. 样式与主题契约

- `collapsible.css` 极简无侵入，仅声明：
  - `[data-slot='collapsible']`：`display: flex; flex-direction: column; width: 100%;`
  - `[data-slot='collapsible-content']`：`margin-inline: -0.25rem; padding-inline: 0.25rem; overflow: hidden;`
- 不消费任何颜色或圆角 **Theme Token**，视觉表现完全由宿主组合内容决定；可利用根节点的 `[data-open]` / `[data-closed]` / `[data-disabled]` 编写宿主状态样式（如 `group-data-[open]:rotate-180`）。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **Trigger Container 模式**：`.trigger` 为 `<div>` 包装容器并自动代理 `aria-expanded`，彻底避免嵌套 `<button>` 问题。
- [ ] **布尔双向绑定**：通过 `x-modelable="open"` 支持 `wire:model*` 受控与非受控两种模式。
- [ ] **状态属性暴露**：根节点同步暴露 `data-open`、`data-closed` 与 `data-disabled` 供宿主驱动图标旋转等联动效果。

### 需要您重点确认的潜在疑问 / 边界行为
1. **缺少 `aria-controls` 关联触发器与内容区**：
   - **当前实现**：与 `<x-ui::accordion>` 不同，`collapsible` 未使用 `x-id` 为 `.content` 生成 `id`，也未向 `.trigger` 内层按钮代理 `aria-controls`。
   - **待确认**：是否需要补充 `x-id="['ui-collapsible']"` 并在 `syncTriggerAria` 中同时代理 `aria-controls`？
2. **禁用态（`disabled="true"`）未联动视觉样式或内层按钮禁用**：
   - **当前实现**：`collapsible/index.blade.php` 在根节点输出 `data-disabled` 并在 JS `toggle()` 中拦截切换，但 `collapsible.css` 没有 `[data-disabled]` 样式，且不会将 `disabled` 传递给 `.trigger` 内的 `<x-ui::button>`（按钮仍可聚焦点击，只是点击无响应）。
   - **待确认**：宿主需要手动同时在内部 `<x-ui::button :disabled="$disabled">` 传禁用，还是希望 `collapsible` 在 CSS 上对 `[data-slot='collapsible'][data-disabled] [data-slot='collapsible-trigger']` 增加禁用视觉提示？
3. **点击 `.trigger` 内非交互子元素时的键盘可达性**：
   - **当前实现**：若宿主在 `<x-ui::collapsible.trigger>` 内仅放入纯文本（如 `<span>展开</span>`）而未放 `<button>`，鼠标点击可触发 `x-on:click="toggle()"`，但键盘无法 Tab 聚焦，且 `syncTriggerAria` 找不到可聚焦目标不会设置 `aria-expanded`。
   - **待确认**：文档明确约束 `.trigger` 内必须放置可聚焦交互元素（如 `<x-ui::button>`）即可，还是需要兜底处理？
