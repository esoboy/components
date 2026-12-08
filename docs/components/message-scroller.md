# MessageScroller（会话消息滚动容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::message-scroller>` |
| 分类 | AI / 会话消息 |
| 组件形态 | 交互式容器组件（非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze`（因默认按钮文案与 `aria-label` 依赖运行期本地化翻译 `__('ui::ui.scroll_to_bottom')` / `__('ui::ui.new_messages')`，不启用 `fold: true`） |
| Alpine 模块 | `uiMessageScroller`（[message-scroller.js](../../assets/js/components/message-scroller.js)），复用 `observeElementResize`（[dom.js](../../assets/js/core/dom.js)） |
| 关键源码 | [message-scroller.blade.php](../../resources/views/components/message-scroller.blade.php) · [message-scroller.js](../../assets/js/components/message-scroller.js) · [message.css](../../assets/css/components/message.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 为 AI 流式输出与实时聊天消息列表提供“粘底自动滚动（Sticky Bottom Auto-Scroll）”视口容器：当用户停留在底部附近时，新消息追加、流式字符增长或容器尺寸变化自动保持滚动条贴底；当用户主动向上翻阅历史记录时立即停止强制拉底，并在新内容到达时展示浮动的“有新消息 / 回到底部”跳转按钮。

### 明确不负责（与宿主应用的边界）
- 不负责加载历史消息分页（向上触顶加载更多）：历史翻页与滚动位置保持由 **Host Application** 自行监听 `scroll` 或结合 Livewire `wire:intersect` 实现。
- 不内置固定高度：组件根节点声明 `min-height: 0; overflow: hidden`，高度需由宿主通过 `h-*` / `max-h-*` 或父级 Flex 容器（`flex-1`）约束。
- 不负责单条消息的排版：内部消息节点由宿主使用 `<x-ui::message>` 或 `<x-ui::bubble>` 自由声明。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::message-scroller>` | 面向会话与流式输出的粘底滚动视口，内置 `MutationObserver` + 浮动回底/未读提示按钮 |
| `<x-ui::scroll-area>` | 通用自定义滚动条美化容器，无粘底追随与新消息提示逻辑 |
| `<x-ui::message>` / `<x-ui::bubble>` | 放置在滚动容器内部的单条消息元素 |

---

## 2. 组合结构与插槽

### 插槽与渲染结构
| 插槽 / 内部区域 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `message-scroller` | 相对定位 Flex 纵向容器，挂载 `x-data="uiMessageScroller(...)"` |
| 滚动视口（内部） | `<div role="log" aria-live="polite">` | `message-scroller-viewport` | 纵向滚动区（`overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable`），承载默认插槽 `{{ $slot }}` |
| 跳转浮层（内部） | `<div>` | `message-scroller-jump` | 底部居中绝对定位浮层，随 `atBottom` 切换 `data-visible="true\|false"` 与 `aria-hidden` |
| `x-slot:jump`（可选） | 宿主自定义内容 | 无（位于 `message-scroller-jump` 内） | 替换默认回底按钮；内部可直接调用组件方法 `scrollToBottom('smooth')` 与状态 `hasNew` / `atBottom` |
| 默认跳转按钮（无 `jump` 槽） | `<button type="button">` | `message-scroller-jump-button` | 毛玻璃圆角浮钮；存在未读新内容（`hasNew`）时挂 `data-unread` 展开显示蓝色脉冲圆点（`message-scroller-jump-dot`）+ 未读文案（`message-scroller-jump-label`）+ 下箭头图标 |

### 典型组合结构
```blade
<x-ui::message-scroller class="h-[32rem] border rounded-lg" :threshold="64">
    @foreach ($messages as $message)
        <x-ui::message wire:key="msg-{{ $message['id'] }}" :role="$message['role']">
            {{ $message['content'] }}
        </x-ui::message>
    @endforeach
</x-ui::message-scroller>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `autoScroll` | `bool` | `true` | `(bool) $autoScroll`（见 §7 待确认点） | 是否开启首屏自动滚底与粘底追随新内容 |
| `threshold` | `int` | `48` | `(int) $threshold` | 判定“处于底部附近（`atBottom`）”的像素容差阈值（`scrollHeight - scrollTop - clientHeight <= threshold`） |
| `label` | `?string` | `null` | 为 `null` 时分别回退 `__('ui::ui.scroll_to_bottom')` 与 `__('ui::ui.new_messages')`；传入非 `null` 时同时覆写两处文案 | 跳转按钮的可访问名称与未读提示文案 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 根节点合并 `data-slot="message-scroller"`，透传全部宿主属性（`class`、`id`、`style`、`wire:*` 等）。

---

## 4. 数据流、状态机与核心交互

### 粘底追随与用户打断状态机
1. **初始化（`init()`）**：
   - 在 `$nextTick` 记录初始 `_lastScrollHeight`。
   - 若 `autoScroll` 为真，立即调用 `scrollToBottom('instant')` 贴底；否则执行 `measure()` 计算初始 `atBottom`。
   - 挂载三类监听器：
     - `MutationObserver`（监听 `viewport` 的 `childList`、`subtree`、`characterData`），通过单帧 `requestAnimationFrame` 批量合流处理高频流式输出（如 Livewire `wire:stream`）。
     - `ResizeObserver`（`observeElementResize`）：视口尺寸变化且当前粘底时自动保持贴底。
     - 键盘监听（`viewport` 上 `ArrowUp` / `PageUp` / `Home`）与模板内 `wheel.passive` / `touchstart.passive`。
2. **内容变化响应（`flushMutation`）**：
   - 若 `autoScroll && (atBottom || _scrollingToBottom)`：立即调用 `scrollToBottom('instant')` 紧跟底部，不产生平滑动画滞后。
   - 否则（用户已向上滚动离开底部）：若 `scrollHeight` 增大或检测到新增元素/非空文本节点，置 `hasNew = true`，触发跳转按钮展开为“脉冲圆点 + 新消息”胶囊形态，并重新 `measure()`。
3. **平滑回底与用户打断保护**：
   - 点击默认跳转按钮调用 `scrollToBottom('smooth')`：立即清空 `hasNew`、置 `atBottom = true` 并设置 `_scrollingToBottom = true`（附带 `650ms` 超时保护器），防止平滑滚动中途触发的 `scroll` 事件误判为“离开底部”。
   - 若用户在平滑回底过程中转动滚轮（`wheel`）、触屏触摸（`touchstart`）或按上翻键（`ArrowUp` / `PageUp` / `Home`），`onUserInterrupt()` 立即终止 `_scrollingToBottom` 锁并重新测量真实位置，绝不与用户抢夺滚动条控制权。
4. **生命周期清理（`destroy()`）**：
   - 取消 `_scrollTimer` 与 `mutationRaf`，断开 `MutationObserver` 与 `ResizeObserver`，移除 `viewport` 键盘监听，符合 ADR-0005。

### 对外事件清单
- 无自定义对外派发事件。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 滚动视口内 | `ArrowUp` / `PageUp` / `Home` | 触发 `onUserInterrupt()`，若正在自动平滑回底则立即交还滚动控制权 |
| 跳转按钮（可见态） | `Enter` / `Space` | 平滑滚动至底部并清除未读标记 |

### ARIA 与焦点契约
- 滚动视口声明 `role="log"` 与 `aria-live="polite"`，符合实时对话消息流的 WAI-ARIA 规范。
- 跳转浮层在处于底部时自动置 `aria-hidden="true"`、`data-visible="false"`，且默认按钮动态切换 `tabindex="-1"` 与 `pointer-events: none`，避免不可见按钮被键盘 Tab 聚焦。
- 未读态与常规回底态自动切换按钮的 `aria-label`（`new_messages` vs `scroll_to_bottom`）。

### 关键边界场景
- **滚动链隔离**：视口声明 `overscroll-behavior: contain` 与 `scrollbar-gutter: stable`，滚到顶/底时不带动外层页面滚动，滚动条出现/消失时不引起内容水平抖动。
- **减弱动态效果**：`base.css` 在 `@media (prefers-reduced-motion: reduce)` 下停止 `message-scroller-jump-dot` 脉冲动画（平滑滚动行为见 §7 待确认点）。
- **流式文本高频更新**：`MutationObserver` 通过 `mutationRaf` 将同一渲染帧内的多次 `characterData` 变更合并为一次滚动高度读取与滚底写入，避免布局抖动（Layout Thrashing）。

---

## 6. 样式与主题契约

- **公开 Slot**：`message-scroller`、`message-scroller-viewport`、`message-scroller-jump`、`message-scroller-jump-button`、`message-scroller-jump-dot`、`message-scroller-jump-label`。
- **State Attribute**：`data-visible="true|false"`（`message-scroller-jump`）、`data-unread`（`message-scroller-jump-button`）。
- **关键 Theme Token**：
  - 层级与尺寸：`z-10`、`--spacing (h-8)`、`--spacing (size-3.5)`
  - 表面与阴影：`--background-color-floating`（`color-mix` 92% 半透明 + `backdrop-filter: blur(8px)`）、`--border-color-strong`、`--background-color-muted`、`--text-color-default`、`--color-info`（未读圆点）、`--shadow-floating`、`--ring-color-focus`
  - 圆角、字体与动效：`9999px (rounded-full)`、`--text-xs`、`--transition-duration-fast`、`--transition-duration-normal`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **流式友好粘底**：通过 rAF 合流的 `MutationObserver` + `ResizeObserver` 紧跟 `wire:stream` 与动态消息插入。
- [ ] **尊重用户滚动控制权**：上滚即解除粘底并显示回底浮钮；平滑回底期间一旦检测到滚轮/触摸/键盘上翻立即让出控制权。
- [ ] **未读新消息胶囊态**：不在底部且有新消息到达时，圆形箭头按钮自动展开为带蓝色脉冲圆点与文案的胶囊按钮。
- [ ] **完整生命周期清理**：销毁时断开全部观察器、定时器与监听，符合 ADR-0005。

### 需要您重点确认的潜在疑问 / 边界行为
1. **Livewire Morph 期间跳转按钮容器可能短暂闪烁隐藏**：
   - **当前实现**：`message-scroller-jump` 同时输出了静态初始属性 `data-visible="false" aria-hidden="true"` 与 Alpine `x-bind`，但未声明 `wire:ignore.self`（或 `wire:ignore`）。当用户向上翻看历史消息（`atBottom === false`，按钮可见）期间，若 Livewire 推送新消息触发外层 Morph，服务端下发的静态 `data-visible="false"` 可能在 Alpine 重新同步前造成按钮短暂闪烁。
   - **待确认**：是否应在 `message-scroller-jump`（非自定义 `jump` 槽或外层容器）上补充 `wire:ignore.self` 保护客户端显隐状态？
2. **`prefers-reduced-motion: reduce` 下点击跳转按钮仍执行 `smooth` 滚动**：
   - **当前实现**：`base.css` 仅关闭了 `message-scroller-jump-dot` 的脉冲动画，但点击按钮仍硬编码调用 `scrollToBottom('smooth')`。
   - **待确认**：在 `prefers-reduced-motion: reduce` 环境下是否应自动降级为 `scrollToBottom('instant')`？
3. **`autoScroll` Prop 未经 `UiAttributes::resolveBool()` 归一化，且 `label` 同时覆盖两个状态文案**：
   - **当前实现**：`auto-scroll="false"`（不带冒号）会被 `(bool)` 强转为 `true`；同时传入自定义 `label` 时，普通回底态的 `scroll_to_bottom` 与未读态的 `new_messages` 会被覆写为同一字符串。
   - **待确认**：是否需要改用 `UiAttributes::resolveBool($autoScroll)`，并考虑在需要时拆分 `label` 与 `unread-label`（或保持单 `label` 覆写）？
