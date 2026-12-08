# Tabs（标签页）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::tabs>`（子组件：`.list` · `.trigger` · `.content`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（交互式容器，支持 `x-modelable` / `wire:model*`，非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件、`.trigger`、`.content`：`@blaze`；`.list`：`@blaze(fold: true)` |
| Alpine 模块 | `uiTabs`（[tabs.js](../../assets/js/components/tabs.js)），复用 `dom.js`、`keyboard.js`、`value.js` |
| 关键源码 | [tabs/index.blade.php](../../resources/views/components/tabs/index.blade.php) · [tabs/list.blade.php](../../resources/views/components/tabs/list.blade.php) · [tabs/trigger.blade.php](../../resources/views/components/tabs/trigger.blade.php) · [tabs/content.blade.php](../../resources/views/components/tabs/content.blade.php) · [tabs.css](../../assets/css/components/tabs.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供同级内容面板的互斥切换容器，支持水平（`horizontal`）与垂直（`vertical`）两种布局方向、分段胶囊（`default`）与底边指示线（`line`）两种标签栏形态。
- 实现 WAI-ARIA Tabs 自动激活模式（Roving Tabindex + 方向键循环切换即激活），并通过 `x-modelable="value"` 与 Livewire 4 双向同步当前激活标签值。

### 明确不负责（与宿主应用的边界）
- 不接受 `:tabs` 配置数组：所有标签触发器与面板内容由 **Host Application** 在插槽中显式声明（遵循 ADR-0006）。
- 不承担路由导航或 URL Query 同步：若标签切换需映射为独立页面路由，宿主可在 Livewire 中配合 `#[Url]` 绑定 `wire:model.live` 或使用常规导航链接。
- 不支持动态关闭标签页或拖拽重排标签顺序。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::tabs>` | 同级面板单选互斥切换，带标签栏与自动激活键盘导航 |
| `<x-ui::accordion>` | 垂直堆叠可折叠面板，支持多选展开或全部收起 |
| `<x-ui::toggle-group>` | 按钮组式的值选择控件，不关联内容面板（`role="tabpanel"`） |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::tabs>` | `<div>` | `tabs` | 根节点，挂载 `x-data="uiTabs(...)"`、`x-modelable="value"` 与 `x-id="['ui-tabs']"` |
| `<x-ui::tabs.list>` | `<div role="tablist">` | `tabs-list` | 标签栏容器，声明 `aria-orientation` 与键盘导航监听 |
| `<x-ui::tabs.trigger>` | `<div role="tab">` | `tabs-trigger` | 单个标签触发器，管理 `aria-selected`、Roving `tabindex` 与 `data-active` |
| `<x-ui::tabs.content>` | `<div role="tabpanel">` | `tabs-content` | 对应标签的内容面板，通过 `x-show="isActive(...)"` 与 `x-cloak` 控制显隐 |

### 典型组合结构
```blade
<x-ui::tabs value="overview" size="md">
    <x-ui::tabs.list variant="line">
        <x-ui::tabs.trigger value="overview">概览</x-ui::tabs.trigger>
        <x-ui::tabs.trigger value="members">成员</x-ui::tabs.trigger>
        <x-ui::tabs.trigger value="billing" disabled>账单</x-ui::tabs.trigger>
    </x-ui::tabs.list>

    <x-ui::tabs.content value="overview">概览面板内容</x-ui::tabs.content>
    <x-ui::tabs.content value="members">成员管理内容</x-ui::tabs.content>
    <x-ui::tabs.content value="billing">账单内容</x-ui::tabs.content>
</x-ui::tabs>
```

---

## 3. Props 与正交契约

### `<x-ui::tabs>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `mixed` | `null` | 无值时在客户端 `init()` 自动选中首个可见未禁用触发器的 `value` | 当前激活标签值 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve($size, 'md', ComponentSize::CONTROL)` 校验；非法值抛 `InvalidArgumentException` | 控制水平标签栏高度、圆角与触发器字号/水平内边距 |
| `orientation` | `string` | `'horizontal'` | 仅 `'vertical'` 生效，其余值回退 `'horizontal'` | 布局与键盘导航方向 |

### `<x-ui::tabs.list>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve($variant, 'default', ['default', 'line'])` 校验；非法值抛 `InvalidArgumentException` | 标签栏视觉形态：`default`（浅底分段胶囊）或 `line`（透明底 + 激活态 2px 指示线） |

### `<x-ui::tabs.trigger>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string\|int`（必填） | — | 标签唯一标识值（以字符串等价比对） |
| `disabled` | `bool` | `false` | 禁用该标签（输出 `data-disabled`、`aria-disabled="true"`、`tabindex="-1"`，跳过点击与键盘导航） |

### `<x-ui::tabs.content>` Props 清单
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `value` | `string\|int`（必填） | — | 与对应 `.trigger` 匹配的标签标识值 |

### 正交属性契约
- **`variant`（形态变体）**：位于 `<x-ui::tabs.list>`，支持 `['default', 'line']`（默认 `default`）。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：位于 `<x-ui::tabs>`，支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性透传规则
- 全部 4 个模板均通过 `$attributes->merge([...])` 透传宿主属性至各自根 `<div>`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 协同
- 根节点声明 `x-modelable="value"`，宿主可直接绑定 `wire:model` / `wire:model.live`。
- 销毁钩子 `destroy()` 将闭包标记 `destroyed = true`，防止组件在 `$nextTick` 前被 Livewire Morph 或页面导航移除时执行默认选中写入（遵循 ADR-0005）。

### 状态机与核心流程
1. **初始化默认选中**：
   - `init()` 在 `$nextTick` 后检查 `!hasScalarValue(this.value)`；若未设置初始值，自动选取同级首个可见且未禁用的触发器 `dataset.value` 作为当前值（静默初始化，不派发 `change`）。
2. **嵌套标签页隔离**：
   - `_triggers()` 收集触发器时显式过滤 `el.closest('[data-slot="tabs"]') === this.$root`，避免嵌套 `<x-ui::tabs>` 时外层首项推断或方向键导航侵入内层触发器。
3. **切换选中（`select(candidate)`）**：
   - 若根节点处于禁用态（`isDisabled(this.$root)`）则返回；否则更新 `this.value = candidate` 并派发 `change` 事件。
4. **安全 ID 生成**：
   - `.trigger` 与 `.content` 在服务端将 `value` 清洗为合法 DOM ID 片段（非 `[a-zA-Z0-9_-]` 字符替换为 `-` 并附加 `md5($rawVal)` 前 8 位防碰撞），确保中文、空格或符号值也能正确配对 `aria-controls` 与 `aria-labelledby`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `change` | `{ value }` | 点击触发器、按 `Enter`/`Space` 激活或方向键自动切换标签时 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| `.list` / `.trigger`（水平） | `ArrowLeft` / `ArrowRight` | 循环移动焦点至相邻可用触发器并**自动激活**对应面板（自动感知 RTL） |
| `.list` / `.trigger`（垂直） | `ArrowUp` / `ArrowDown` | 循环移动焦点至相邻可用触发器并**自动激活**对应面板 |
| `.list` / `.trigger` | `Home` / `End` | 跳转并自动激活首个 / 最后一个可用触发器 |
| `.trigger` | `Enter` / `Space` | 阻止默认行为并激活当前触发器（仅 `event.target === event.currentTarget` 且未禁用时生效） |

### ARIA 与焦点管理
- 采用 WAI-ARIA **Roving Tabindex**：仅当前激活且未禁用的 `.trigger` 具有 `tabindex="0"`，其余均为 `tabindex="-1"`。
- `.list` 声明 `role="tablist"` 与 `aria-orientation="horizontal|vertical"`。
- `.trigger` 与 `.content` 通过根节点 `x-id="['ui-tabs']"` 自动双向关联 `id`、`aria-controls` 与 `aria-labelledby`；`.content` 声明 `role="tabpanel"` 与 `tabindex="0"` 方便屏幕阅读器直接进入面板阅读。

### 关键边界场景
- **初始未指定 `value`**：首屏 `x-cloak` 隐藏全部面板，Alpine `$nextTick` 自动选中第一个可用触发器后立即显示对应面板。
- **嵌套图标**：`.trigger` 内部 `svg` 默认 `width/height: var(--spacing (size-4)); flex-shrink: 0; pointer-events: none;`。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，通过 `[data-slot='tabs*']`、`[data-orientation]`、`[data-size]`、`[data-variant]`、`[data-active]`、`[data-disabled]` 驱动。
- 关键 **Theme Token**：
  - 标签栏与触发器表面：`--background-color-muted`、`--background-color-surface`、`--shadow-control`、`--border-color-default`、`--border-color-strong`（暗黑模式激活态描边）、`--background-color-muted-hover`（暗黑模式激活态背景）
  - 文本与焦点：`--text-color-default`、`--text-color-secondary`、`--text-color-muted`、`--color-focus`、`--ring-color-focus`
  - 尺寸与动效：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`、`--radius-md`、`--text-sm{,-xs,-sm}`、`--spacing (size-4)`、`--transition-duration-fast`、`--ease-ui`
- 暗黑模式覆写：仅在 `[data-slot='tabs-trigger'][data-active]` 使用 `@variant dark` 增强激活胶囊的对比度（`--border-color-strong` + `--background-color-muted-hover`）。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **完整 WAI-ARIA Tabs 语义**：支持 `tablist`/`tab`/`tabpanel`、Roving Tabindex、自动激活键盘导航与防碰撞 ID 生成（支持中文 `value`）。
- [ ] **双方向 + 双形态**：支持 `horizontal|vertical` 方向与 `default|line` 标签栏形态正交组合。
- [ ] **嵌套标签页隔离**：`_triggers()` 显式归属最近 `[data-slot="tabs"]`，互不干扰。
- [ ] **Livewire 双向绑定**：通过 `x-modelable="value"` 接入 `wire:model*`，具备销毁守卫。

### 需要您重点确认的潜在疑问 / 边界行为
1. **重复点击当前已激活标签仍派发 `change` 事件**：
   - **当前实现**：`tabs.js` 中 `select(candidate)` 未判断 `this.isActive(candidate)`，点击已激活标签仍会触发 `change` 事件。
   - **待确认**：是否应在 `String(this.value) === String(candidate)` 时提前返回、避免重复触发宿主监听？
2. **垂直方向（`orientation="vertical"`）下触发器高度未随 `size` 刻度缩放**：
   - **当前实现**：`tabs.css` 对垂直触发器统一硬编码了 `height: var(--spacing (h-7))`，即使根节点设置 `size="xs"`、`size="md"` 或 `size="lg"`，垂直触发器高度始终保持 `sm`。
   - **待确认**：垂直标签栏是否应随 `data-size` 同步调整触发器高度，还是固定紧凑 `sm` 高度符合预期？
3. **缺少根节点 `disabled` Prop**：
   - **当前实现**：`tabs.js` 已在 `select()` 与 `onListKeydown()` 中检查 `isDisabled(this.$root)`，但 `tabs/index.blade.php` 未暴露 `disabled` prop，宿主若需整组禁用只能手动在每个 `.trigger` 传 `disabled` 或手动添加 `data-disabled`。
   - **待确认**：是否需要为 `<x-ui::tabs>` 补充 `disabled` prop？
4. **未激活面板的 DOM 保留策略**：
   - **当前实现**：所有 `<x-ui::tabs.content>` 均在初始渲染时输出至 DOM 并以 `x-show` 切换显隐（保留内部表单/滚动状态），不支持懒挂载或卸载销毁。
   - **待确认**：默认 `x-show` 保留 DOM 状态是否符合预期（需要服务端按需加载的重内容由宿主配合 `wire:model.live` + `@if` 控制）？
