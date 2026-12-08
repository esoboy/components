# Dropdown Menu（下拉菜单）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::dropdown-menu>`（子组件：`.trigger` · `.content` · `.item` · `.checkbox-item` · `.radio-group` · `.radio-item` · `.group` · `.label` · `.separator` · `.shortcut` · `.sub` · `.sub-trigger` · `.sub-content`） |
| 分类 | 浮层、弹层与导航菜单 |
| 组件形态 | **Composable Component**（非 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件、`.content`、`.sub`、`.sub-content`：`@blaze`；其余子组件：`@blaze(fold: true)` |
| Alpine 模块 | `uiMenu`（[menu.js](../../assets/js/components/menu.js)），组合扩展 `uiPopover`（[overlay.js](../../assets/js/core/overlay.js)） |
| 关键源码 | [dropdown-menu/index.blade.php](../../resources/views/components/dropdown-menu/index.blade.php) · [dropdown-menu/content.blade.php](../../resources/views/components/dropdown-menu/content.blade.php) · [dropdown-menu/item.blade.php](../../resources/views/components/dropdown-menu/item.blade.php) · [dropdown-menu/sub-trigger.blade.php](../../resources/views/components/dropdown-menu/sub-trigger.blade.php) · [menu.js](../../assets/js/components/menu.js) · [menu.css](../../assets/css/components/menu.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供符合 WAI-ARIA Menu 模式的命令式弹出菜单（`role="menu"`），支持动作项、链接项、复选项、单选项、分组标题、分隔线、快捷键提示与多级嵌套子菜单。
- 内置方向键循环漫游、500ms 缓冲首字母 Typeahead 快速定位、子菜单联动关闭与 Top Layer 自动锚定定位。
- 作为整个菜单家族的共享底层实现：`<x-ui::context-menu>` 与 `<x-ui::menubar>` 的菜单项子组件均直接复用 `<x-ui::dropdown-menu.*>`。

### 明确不负责（与宿主应用的边界）
- 不作为 **Livewire Form Control** 收集表单值：如需在表单中选择值请使用 `<x-ui::select>` 或 `<x-ui::combobox>`。
- 不内置复选项/单选项的客户端持久化状态：`.checkbox-item` 与 `.radio-item` 的 `:checked` 完全由 **Host Application**（如 Livewire 状态 + `wire:click`）受控驱动。
- 不接受 `:items` 配置数组传参（遵循 ADR-0006）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::dropdown-menu>` | 点击触发的命令菜单，支持多级子菜单与 `wire:model` 控制开关 |
| `<x-ui::context-menu>` | 右键在鼠标坐标处弹出的上下文菜单，无子菜单子组件 |
| `<x-ui::menubar>` | 桌面应用风格的水平顶栏菜单条，支持顶栏左右键与悬停切换 |
| `<x-ui::select>` | 表单值选择器（`role="listbox"`、`wire:model` 绑定值、集成 **Field Context**） |
| `<x-ui::popover>` | 自由内容浮层，无菜单项键盘漫游 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 子组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::dropdown-menu>` | `<div>` | `dropdown-menu` | 根节点，挂载 `uiMenu({ open })` 与 `x-modelable="open"` |
| `<x-ui::dropdown-menu.trigger>` | `<div>`（**Trigger Container**） | `dropdown-menu-trigger` | `x-ref="trigger"`，代理 `aria-expanded` 与 `aria-haspopup="menu"`，响应点击与方向键打开 |
| `<x-ui::dropdown-menu.content>` | `<div popover="auto" wire:ignore.self>` | `dropdown-menu-content` | Top Layer 菜单面板，`role="menu"`、`tabindex="-1"` |
| `<x-ui::dropdown-menu.item>` | `<button>` 或 `<a>` | `menu-item` | 菜单动作/链接项，`role="menuitem"`；传 `href` 渲染 `<a>`，否则渲染 `<button type="button">` |
| `<x-ui::dropdown-menu.checkbox-item>` | `<button type="button">` | `menu-checkbox-item` | 复选菜单项，`role="menuitemcheckbox"`、`aria-checked`，左侧预留勾选指示位（`menu-indicator`） |
| `<x-ui::dropdown-menu.radio-group>` | `<div role="group">` | `menu-radio-group` | 单选菜单项语义分组容器 |
| `<x-ui::dropdown-menu.radio-item>` | `<button type="button">` | `menu-radio-item` | 单选菜单项，`role="menuitemradio"`、`aria-checked`，选中时显示实心圆点 |
| `<x-ui::dropdown-menu.group>` | `<div role="group">` | `menu-group` | 菜单项逻辑分组 |
| `<x-ui::dropdown-menu.label>` | `<div>` | `menu-label` | 分组标题文本（支持 `inset` 与复选/单选项左对齐） |
| `<x-ui::dropdown-menu.separator>` | `<div role="separator">` | `menu-separator` | 水平分隔线（空元素） |
| `<x-ui::dropdown-menu.shortcut>` | `<span>` | `menu-shortcut` | 右对齐快捷键提示文本 |
| `<x-ui::dropdown-menu.sub>` | `<div>` | `dropdown-menu-sub` | 子菜单独立作用域容器，挂载嵌套 `uiMenu()` |
| `<x-ui::dropdown-menu.sub-trigger>` | `<div role="menuitem">` | `menu-sub-trigger` | 子菜单触发项，`aria-haspopup="menu"`，末尾自动附带右箭头图标 |
| `<x-ui::dropdown-menu.sub-content>` | `<div popover="auto" wire:ignore.self>` | `dropdown-menu-sub-content` | 子菜单浮层，固定 `side="right"`、`align="start"`、`offset="4"` |

### 典型组合结构
```blade
<x-ui::dropdown-menu>
    <x-ui::dropdown-menu.trigger>
        <x-ui::button variant="outline">更多操作</x-ui::button>
    </x-ui::dropdown-menu.trigger>

    <x-ui::dropdown-menu.content>
        <x-ui::dropdown-menu.label>文档操作</x-ui::dropdown-menu.label>
        <x-ui::dropdown-menu.item wire:click="duplicate">
            <x-ui::icon name="copy" /> 复制 <x-ui::dropdown-menu.shortcut>⌘D</x-ui::dropdown-menu.shortcut>
        </x-ui::dropdown-menu.item>
        <x-ui::dropdown-menu.sub>
            <x-ui::dropdown-menu.sub-trigger>导出为</x-ui::dropdown-menu.sub-trigger>
            <x-ui::dropdown-menu.sub-content>
                <x-ui::dropdown-menu.item wire:click="export('pdf')">PDF</x-ui::dropdown-menu.item>
                <x-ui::dropdown-menu.item wire:click="export('csv')">CSV</x-ui::dropdown-menu.item>
            </x-ui::dropdown-menu.sub-content>
        </x-ui::dropdown-menu.sub>
        <x-ui::dropdown-menu.separator />
        <x-ui::dropdown-menu.item status="danger" wire:click="delete">
            <x-ui::icon name="trash-2" /> 删除
        </x-ui::dropdown-menu.item>
    </x-ui::dropdown-menu.content>
</x-ui::dropdown-menu>
```

---

## 3. Props 与正交契约

### `<x-ui::dropdown-menu>` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | 初始展开态，可与 `wire:model` 双向绑定 |

### `<x-ui::dropdown-menu.content>` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `side` | `string` | `'bottom'` | 首选方向（`top` \| `right` \| `bottom` \| `left`） |
| `align` | `string` | `'start'` | 对齐方式（`start` \| `center` \| `end`） |
| `offset` | `int` | `6` | 与触发器的像素间距 |

### `<x-ui::dropdown-menu.item>` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `href` | `?string` | `null` | 非 `null` 时切换渲染 `<a>`（禁用时移除 `href`） |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验，支持 `classic` \| `info` \| `success` \| `warning` \| `danger` |
| `disabled` | `bool` | `false` | 禁用菜单项（输出 `data-disabled`、`aria-disabled="true"` 及按钮原生 `disabled`） |
| `inset` | `bool` | `false` | 左侧增加 `2rem` 缩进以与复选/单选项文本对齐 |
| `keepOpen` | `bool` | `false` | 点击后是否保持菜单打开（默认选中即关闭） |

### `<x-ui::dropdown-menu.checkbox-item>` / `.radio-item` Props
| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `checked` | `bool` | `false` | 勾选状态，控制 `aria-checked`、`data-checked` 与左侧图标显示 |
| `disabled` | `bool` | `false` | 禁用项 |
| `keepOpen` | `bool` | `true` | 点击后默认保持菜单打开，方便连续勾选 |

### `.label` / `.sub-trigger` Props
| 组件 | Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `.label` | `inset` | `bool` | `false` | 左侧 `2rem` 缩进 |
| `.sub-trigger` | `inset` | `bool` | `false` | 左侧 `2rem` 缩进 |
| `.sub-trigger` | `disabled` | `bool` | `false` | 禁用子菜单触发项 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：仅 `.item` 支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 全部子组件透传宿主 `$attributes`，不输出默认 `class`。
- `.item` 拼接宿主 `x-on:click` 并在执行前守卫 `!$el.hasAttribute('data-disabled')`。

---

## 4. 数据流、状态机与核心交互

- **Livewire 4 协同与 Morph 保护**：根节点声明 `x-modelable="open"`；`.content` 与 `.sub-content` 均声明 `wire:ignore.self` 保护原生 Top Layer 状态，同时允许菜单内复选项、权限项随服务端刷新更新。
- **层级子菜单联动**：
  - `ownMenuItems(panel)` 通过 `el.closest('[role="menu"]') === panel` 精确隔离当前层级菜单项，避免键盘上下键串入嵌套子菜单内部。
  - 点击任意子菜单中的项（且 `keepOpen === false`）时，`selectItem` 关闭当前层并向上冒泡 `ui-menu-selected`（`detail: { source: this.$root }`）；父级 `uiMenu` 监听到此事件后自动联动关闭整条菜单链并归还焦点。
- **子菜单悬停**：`.sub-trigger` 过滤 `pointerType !== 'touch'`，鼠标移入立即 `show()`，移出 `scheduleClose()`；鼠标移入 `.sub-content` 调用 `show()` 取消关闭。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `ui-open` | — | 菜单或子菜单打开时 |
| `ui-close` | — | 菜单或子菜单关闭时 |
| `ui-menu-selected` | `{ source }` | 菜单项被选中且触发自动关闭时（内部冒泡用于联动关闭父菜单） |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点位置 | 按键 | 行为 |
| --- | --- | --- |
| `.trigger` | `Enter` / `Space` / `ArrowDown` | 打开菜单并聚焦首个可用项 |
| `.trigger` | `ArrowUp` | 打开菜单并聚焦最后一个可用项 |
| `.content` 内 | `ArrowDown` / `ArrowUp` / `Home` / `End` | 循环移动当前层菜单项焦点（跳过禁用与隐藏项） |
| `.content` 内 | 可打印字符 | 500ms 缓冲前缀 Typeahead 快速聚焦匹配项 |
| `.content` 内 | `Escape` | 关闭当前菜单并将焦点归还触发器 |
| `.content` 内 | `Tab` | 关闭菜单但不强行抢夺焦点（允许自然 Tab 离开） |
| `.sub-trigger` | `Enter` / `Space` / `ArrowRight` | 打开子菜单并聚焦首项 |
| `.sub-content` 内 | `ArrowLeft` | 关闭子菜单并将焦点归还 `.sub-trigger` |

### ARIA 与焦点管理
- `.trigger` 通过 `data-aria-expanded-proxy` 与 `data-aria-haspopup-proxy="menu"` 向内部可聚焦按钮同步 ARIA 属性。
- 菜单项使用 `tabindex="-1"`，通过程序化 `focusElement` 管理焦点。
- 状态色隔离：`base.css` 对未设 `data-status` 的 `menu-item` / `menu-checkbox-item` / `menu-radio-item` / `menu-sub-trigger` 重置 `--status-*`，避免外层状态容器染色污染。

---

## 6. 样式与主题契约

- 面板表面继承 `base.css` 的 `[popover][data-slot]`；打开态 `:popover-open` 切换为 `display: flex; flex-direction: column`，最小宽 `8rem`，上限 `calc(100vw - 1rem)`。
- 关键 **Theme Token**：`--background-color-floating`、`--text-color-default`、`--text-color-muted`、`--background-color-muted`、`--border-color-default`、`--radius-lg`、`--radius-md`、`--spacing (size-4)`、`--text-sm`、`--text-xs`、`--status-soft`、`--status-text`、`--transition-duration-fast`、`--ease-ui`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **完整 WAI-ARIA 菜单语义**：支持 `menuitem` / `menuitemcheckbox` / `menuitemradio`、方向键循环、Typeahead 与多级子菜单。
- [ ] **标签自适应**：`.item` 传 `href` 自动渲染 `<a>`，未传渲染 `<button type="button">`。
- [ ] **菜单家族单一事实源**：`ContextMenu` 与 `Menubar` 复用同一套菜单项子组件与 `menu.css`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **子菜单 `ArrowRight` / `ArrowLeft` 未适配 RTL 方向**：
   - **当前实现**：`sub-trigger.blade.php` 固定绑定 `keydown.arrow-right` 打开、`sub-content.blade.php` 固定绑定 `keydown.arrow-left` 关闭，未像 `menubar` 那样根据 `isRtl()` 翻转方向键。
   - **待确认**：是否需要为子菜单补充 RTL 方向键镜像？
2. **`.checkbox-item` 与 `.radio-item` 未拼接宿主 `x-on:click`**：
   - **当前实现**：`.item` 做了 `x-on:click` 拼接和 `data-disabled` 守卫，但 `.checkbox-item` 与 `.radio-item` 直接写死 `x-on:click="selectItem(...)"`（未合并宿主的 `x-on:click`），宿主若用 Alpine `x-on:click` 切换勾选状态会被覆盖或冲突（使用 `wire:click` 不受影响）。
   - **待确认**：是否应与 `.item` 保持一致，对 `.checkbox-item` / `.radio-item` 也做 `x-on:click` 拼接？
3. **`.trigger` 点击收起与 `popover="auto"` light-dismiss 的潜在竞态**：
   - **当前实现**：与 `Popover` 相同，展开态点击 `.trigger` 时原生 `popover="auto"` 在 `pointerdown` 阶段先关闭，随后的 `click` 可能重新触发 `openMenu('first')`。
   - **待确认**：是否统一在 `uiPopover` / `uiMenu` 层增加 `pointerdown` 状态守卫？
