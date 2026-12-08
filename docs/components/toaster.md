# Toaster（全局通知队列容器）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::toaster>` |
| 分类 | 反馈与状态指示 |
| 组件形态 | 交互式全局容器组件（非 **Composable Component**，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze`（因渲染期需调用 `Toast::pull()` 消费 Session 队列及读取本地化翻译，不启用 `fold: true`） |
| Alpine 模块 | `uiToaster`（[toast.js](../../assets/js/components/toast.js)），复用 `isSafeUrl` / `waitAnimations`（[dom.js](../../assets/js/core/dom.js)） |
| 关键源码 | [toaster.blade.php](../../resources/views/components/toaster.blade.php) · [toast.js](../../assets/js/components/toast.js) · [toast.css](../../assets/css/components/toast.css) · [Toast.php](../../src/Support/Toast.php) · [ToastDispatcher.php](../../src/Support/ToastDispatcher.php) · [ToastMessage.php](../../src/Support/ToastMessage.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0005](../adr/0005-livewire-morph-and-navigate-lifecycle.md) |

---

## 1. 领域定位与边界

### 核心职责
- 在宿主页面布局中提供全局固定定位（`position: fixed`）的通知队列容器，统一承接来自 Livewire 4 事件、Laravel Session 闪存（跨重定向）以及浏览器 `window` 自定义事件的动态通知。
- 提供类似 Sonner 的堆叠折叠与悬停/聚焦/触屏点击展开动画、按 ID 原地更新（支持 `loading` -> `success` / `danger` 平滑转换）、悬停/聚焦/切标签页自动暂停计时、多方向滑动手势关闭，以及多实例命名路由（`name` / `position`）。

### 明确不负责（与宿主应用的边界）
- 不渲染富文本 HTML 内容：所有动态通知的 `title`、`description` 与 `actionLabel` 均通过 Alpine `x-text` 纯文本绑定，天然防 XSS。
- 不负责业务状态持久化或消息中心历史记录：通知离场后即从内存队列销毁。
- 不使用原生 Top Layer（`popover="manual"`），采用 `position: fixed; z-index: var(z-50)` 定位（见 §7 待确认点）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::toaster>` | 全局动态通知队列容器，管理堆叠、倒计时、手势与多端派发协议 |
| `<x-ui::toast>` | 单条声明式通知卡片，适用于静态排版或自定义局部容器 |
| `<x-ui::alert>` | 文档流内的持久性横幅提示 |

---

## 2. 组合结构与插槽

### 容器结构与动态模板
- **根节点**：`<div data-slot="toaster" role="region" aria-label="{{ __('ui::ui.notifications') }}" ...>`。
- **可选默认插槽 `{{ $slot }}`**：位于动态 `<template x-for>` 之前；当存在插槽内容时自动切换 Morph 策略为 `wire:ignore.self`，否则使用 `wire:ignore`。
- **动态渲染项（`<template x-for="item in items" :key="item.id">`）**：每条通知渲染同构的 `[data-slot='toast'][data-stacked]`，内部依次包含：
  1. `data-slot="toast-icon"`（条件显示：`item.loading` 渲染 `<x-ui::spinner size="md" decorative>`；否则 `info` / `success` / `warning` / `danger` 渲染对应内置 `<x-ui::icon>`；`icon: false` 或无状态/classic 时隐藏）
  2. `data-slot="toast-content"` -> `data-slot="toast-title"` + `data-slot="toast-description"`
  3. `data-slot="toast-action"`（仅当存在 `actionLabel` 时显示，内部为 `<x-ui::button variant="outline" size="xs">`）
  4. 关闭按钮（`item.dismissible` 为真时显示，`<x-ui::button variant="ghost" size="icon-xs" data-dismiss>`）

### 典型用法
```blade
{{-- 1. 在布局模板中挂载一次 --}}
<x-ui::toaster position="bottom-right" :duration="5000" :visible="3" :max="5" />
```

```php
// 2a. Livewire 4 组件内即时派发（返回 toast ID，可用于后续原地更新或关闭）
use Esoboy\Ui\Support\Toast;

$id = Toast::to($this)->loading('正在导出数据...');
// 完成后按同一 ID 原地更新为成功态
Toast::to($this)->success('导出完成', '已生成 120 条记录', id: $id);

// 2b. 链式构建带动作按钮的通知
Toast::make('已移入回收站', '可在 30 天内恢复')
    ->status('info')
    ->action(label: '撤销', event: 'restore-item', detail: ['id' => $item->id])
    ->dispatch($this);

// 2c. 传统 Controller 重定向前闪存至 Session（下一次渲染自动回放）
Toast::success('配置已更新');
return redirect()->route('settings.index');
```

---

## 3. Props 与正交契约

### `<x-ui::toaster>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `position` | `string` | `'bottom-right'` | 允许 `top-left` \| `top-center` \| `top-right` \| `bottom-left` \| `bottom-center` \| `bottom-right`；非法值**静默回退** `'bottom-right'` | 视口锚定位置及滑动关闭方向 |
| `duration` | `int` | `5000` | 强转 `int`，JS 端 `Math.max(0, ...)` | 默认自动消失毫秒数；`0` 表示不自动消失 |
| `max` | `int` | `5` | `max(1, (int) $max)` | 队列允许同时保留的最大活跃通知数，超出时直接清理最旧项 |
| `visible` | `int` | `3` | `max(1, (int) $visible)` | 折叠堆叠态下最多露出边角的通知数量（超出项标记 `data-hidden` + `inert`） |
| `expand` | `bool` | `false` | `(bool) $expand`（见 §7 待确认点） | 为真时始终以展开列表形式展示，不折叠堆叠 |
| `gap` | `int` | `10` | `max(0, (int) $gap)` | 展开态下相邻通知的垂直间距（px） |
| `closeButton` | `bool` | `true` | `(bool) $closeButton`（见 §7 待确认点） | 通知未显式指定 `dismissible` 时的默认可关闭开关 |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验；仅允许 `['default', 'soft', 'outline']`，非法值抛 `InvalidArgumentException` | 通知未显式指定 `variant` 时的默认外观变体（`default` 仅图标着色，`soft` 柔和彩色通知，`outline` 语义描边） |
| `name` | `?string` | `null` | 非空字符串生效，否则为 `null` | 命名通道标识，用于页面多 Toaster 实例定向路由 |

### 正交属性契约
- **`variant`（形态变体）**：支持 `default` | `soft` | `outline`（默认 `default`，作为队列内通知的默认变体；单条通知可独立覆写）。
- **`status`（语义状态）**：容器本身不支持；单条通知支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**。

### PHP 支撑类 API 概览
- **`Toast`**（[Toast.php](../../src/Support/Toast.php)）：静态入口。`make()` 创建 `ToastMessage`；`to(Component)` 创建 `ToastDispatcher`；`show()` / `info()` / `success()` / `warning()` / `danger()` / `loading()` / `dismiss()` / `clear()` 写入 Laravel Session 闪存（键 `_esoboy_ui_toasts`）；`pull()` 供 `toaster.blade.php` 一次性消费。
- **`ToastDispatcher`**（[ToastDispatcher.php](../../src/Support/ToastDispatcher.php)）：面向 Livewire 4 组件的即时派发器，方法签名与 `Toast` 静态快捷方法镜像对应，底层调用 `$component->dispatch(...)`。
- **`ToastMessage`**（[ToastMessage.php](../../src/Support/ToastMessage.php)）：链式构建器，默认生成 `ui-toast-{ulid}` 唯一 ID，支持 `id()`、`description()`、`status()`、`variant()`、`duration()`、`loading()`、`dismissible()`、`icon()`、`position()`（非法位置抛 `InvalidArgumentException`）、`toaster()`、`action()`、`dispatch(Component)`、`flash()`。

---

## 4. 数据流、状态机与核心交互

### 三路事件输入与多实例路由
`uiToaster` 在 `window` 上监听三个事件：
1. **`ui-toast`**：推入新通知或按 `id` 原地更新已有通知。
   - **多 Toaster 路由规则（`shouldAccept`）**：
     1. 若 payload 指定了非空 `toaster`（名称），仅 `name === payload.toaster` 的实例接收。
     2. 否则若 payload 指定了合法 `position`，优先由第一个匹配该 `position` 的实例接收。
     3. 否则由第一个匿名实例（`!entry.name`）接收，若全部具名则回退到首个注册的实例。
2. **`ui-toast-dismiss`**：按 `id`（支持字符串、数字或 `{ id }`）关闭对应通知。
3. **`ui-toast-clear`**：清空全部通知（若 payload 带 `toaster` 名称，仅清空对应具名实例）。

### Session 闪存回放与 Livewire Morph 保护
- **Session 回放**：渲染期 `Toast::pull()` 将闪存命令序列化为 `initialCommands` 注入 `uiToaster` 配置；在 `init()` 的 `$nextTick` 中逐条以 `window.dispatchEvent(new CustomEvent(...))` 重放。
- **Morph 保护**：无默认插槽时根节点输出 `wire:ignore`，彻底隔离 Livewire Morph 对客户端动态队列与高度测量的干扰；有默认插槽时降级为 `wire:ignore.self`。
- **全局监听按需挂载**：`visibilitychange`、文档级 `pointerdown`（触屏点击外部收起展开态）与 `window.resize` 仅在队列非空时绑定，队列清空或组件 `destroy()` 时立即解绑；同时清理全部 `setTimeout`、`requestAnimationFrame` 与 `ResizeObserver`（遵循 ADR-0005）。

### 堆叠布局、计时器与手势状态机
1. **入场与高度测量**：新通知插入数组头部（索引 `0` 为最前 `data-front`），经双帧 `requestAnimationFrame`（减弱动效模式同步立即可见）挂上 `data-mounted` 触发滑入过渡；同时通过 `ResizeObserver` 监听 `toast-content` 高度变化，动态计算 `--toast-front-height`、`--toaster-height`、`--toast-y`、`--toast-scale`（每层缩小 `0.05`，下限 `0.8`）与 `--toast-z`。
2. **原地更新（Upsert）**：当新推入的 `id` 与队列中已有项匹配时，取消待销毁令牌、原地覆盖字段并重置计时器；若该项正处于离场动画中（`wasClosing`），会重新提至队首并恢复展示。
3. **自动消失与暂停**：
   - `loading: true` 且未显式传 `duration` 时，`duration` 自动置为 `0`（不自动消失）。
   - 悬停（非 touch 指针）、键盘聚焦（`focusin`）、触屏点击展开（`touchedExpand`）或页面不可见（`document.visibilityState === 'hidden'`）时自动暂停全部计时器；恢复时剩余时长保底 `MIN_RESUME_MS = 400ms`。
4. **滑动手势关闭**：
   - 方向随 `position` 自动决定：`*-left` 向左滑、`*-right` 向右滑、`top-center` 向上滑、`bottom-center` 向下滑；反方向拖动施加 `0.18` 阻尼。
   - 阈值：主轴位移超过 `min(80px, size * 0.35)` 或位移 `>= 24px` 且速度 `>= 0.45 px/ms` 时触发滑出关闭（`data-swipe-out="left|right|up|down"`）。
   - 交互元素保护：点击 `button, a, input, textarea, select, [data-dismiss]` 不启动拖拽；触屏轻点（未达 6px 拖拽阈值）在多条通知时切换 `touchedExpand` 展开/收起。
5. **动作按钮执行（`runAction`）**：依次执行 `actionOnClick`（纯 JS 回调）-> 派发 `actionEvent`（优先 `window.Livewire.dispatch`，无 Livewire 时回退 `window.dispatchEvent`）-> 若 `actionHref` 通过 `isSafeUrl()` 校验则执行 `window.location.assign()` -> 除非 `actionDismiss === false`，自动关闭该通知。
6. **离场与兜底**：标记 `data-closed` 等待 `waitAnimations(el)` 结束，并设 `EXIT_FALLBACK_MS = 220ms` 超时兜底防止过渡事件丢失导致节点残留。

### 对外事件清单
| 事件名 | 方向 | `event.detail` | 说明 |
| --- | --- | --- | --- |
| `ui-toast` | 监听（`window`） | `ToastMessage::toArray()` 结构 | 推入或原地更新通知 |
| `ui-toast-dismiss` | 监听（`window`） | `{ id }` 或 `string\|number` | 关闭指定 ID 通知 |
| `ui-toast-clear` | 监听（`window`） | `{ toaster? }` | 清空全部或指定具名通道通知 |
| 自定义 `action.event` | 派发（Livewire / `window`） | `action.detail ?? { id }` | 点击通知动作按钮时触发 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 容器内任意元素 | `Tab` / `Shift+Tab` | 进入容器时自动展开全部通知并暂停计时；焦点完全移出容器后恢复折叠与计时 |
| 容器内任意元素 | `Escape` | 若焦点位于某条可关闭通知内则关闭该条；否则关闭队首第一条可关闭通知 |

### ARIA 与焦点契约
- 容器声明 `role="region"` 与本地化 `aria-label="{{ __('ui::ui.notifications') }}"`。
- 每条动态通知独立声明 `aria-atomic="true"`，并根据 `status` 切换 `role="alert" + aria-live="assertive"`（`danger`/`warning`）或 `role="status" + aria-live="polite"`（其余）。
- 折叠态下超过 `visible` 数量的隐藏项同时挂载 `data-hidden`、`aria-hidden="true"` 与原生 `inert`，防止键盘 Tab 聚焦到不可见卡片。

### 关键边界场景
- **移动端窄视口（`max-width: 640px`）**：无论配置何种 `position`，容器宽度统一为 `calc(100vw - 2rem)` 且 `inset-inline: 1rem` 居中占满宽度。
- **URL 安全校验**：通知动作按钮的 `actionHref` 必须通过 `dom.js` 的 `isSafeUrl()` 校验，拒绝 `javascript:` 等危险协议。
- **减弱动态效果**：`prefers-reduced-motion: reduce` 下新通知直接 `mounted: true` 跳过入场位移动画，CSS 移除全部位置与高度过渡。

---

## 6. 样式与主题契约

- **公开 Slot**：`toaster` 及内部复用的 `toast`、`toast-icon`、`toast-content`、`toast-title`、`toast-description`、`toast-action`。
- **State Attribute**：
  - 容器：`data-position`、`data-name`、`data-expanded`、`data-has-items`
  - 通知项：`data-stacked`、`data-variant`、`data-status`、`data-mounted`、`data-front`、`data-behind`、`data-hidden`、`data-closed`、`data-loading`、`data-dismissible`、`data-swiping`、`data-swipe-out`
- **关键 Theme Token**：`z-50`、`--transition-duration-fast`、`--transition-duration-normal`、`--transition-duration-slow`、`--ease-ui`、`--background-color-floating`、`--background-color-muted-hover`、`--background-color-canvas`、`--shadow-floating`、`--shadow-surface`。
- **暗黑模式与堆叠层次**：折叠态下位于后排的通知（`[data-behind]`）内部子元素自动淡出（`opacity: 0; pointer-events: none`），高度锁定为 `--toast-front-height` 并通过 `color-mix` 略微加深背景，营造清晰的景深层次。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **双端统一协议**：同时支持 Livewire 4 `Toast::to($this)` 即时派发、Laravel Session `Toast::success()` 跨重定向闪存，以及浏览器原生 `ui-toast` 事件。
- [ ] **按 ID 原地更新**：支持 `loading` 通知完成后以相同 `id` 平滑转换为 `success` / `danger`，自动重启倒计时。
- [ ] **完整资源清理**：队列为空或组件卸载时自动解绑全局事件监听、定时器与 `ResizeObserver`，符合 ADR-0005。
- [ ] **XSS 防护**：动态通知全部走 `x-text` 渲染，动作链接经 `isSafeUrl()` 过滤。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`position: fixed` 在原生 Top Layer（`<dialog>` / `popover`）打开时被遮挡**：
   - **当前实现**：`toaster.css` 使用 `position: fixed; z-index: var(z-50)`，而非原生 `popover="manual"` Top Layer。当宿主打开 `<x-ui::dialog>`、`sheet` 或 `alert-dialog`（均基于原生 `<dialog>` `showModal()` 进入浏览器 Top Layer）并触发 `Toast::to($this)->danger(...)` 时，通知会渲染在模态框遮罩层**下方**，既看不清也无法点击关闭。
   - **待确认**：是否需要按 ADR-0003 升级为 `popover="manual"`（有通知时 `showPopover()` 进入 Top Layer，清空时 `hidePopover()`），以保证在模态框之上依然可见且可交互？
2. **多 Toaster 实例共存时的 Session `Toast::pull()` 消费竞争**：
   - **当前实现**：`toaster.blade.php` 在每次渲染时直接调用 `Toast::pull()` 消费整个 Session 队列，并在该实例的 `init()` 中经 `$nextTick` 向 `window` 派发事件。若页面同时渲染多个具名 `<x-ui::toaster>`，首个实例拿走全部闪存命令；虽会广播至 `window`，但若后续具名实例因延迟加载或初始化顺序晚于首个 `$nextTick`，可能漏接闪存消息。
   - **待确认**：是否应在 `Toast::pull()` 上支持按 `name` 过滤消费，或约定页面只放一个主 Toaster？
3. **`toaster.blade.php` 中 `position` 校验与布尔 Props 解析不一致**：
   - **当前实现**：
     - `ToastMessage::position()` 传入非法位置会抛 `InvalidArgumentException`，但 `<x-ui::toaster position="invalid">` 会静默回退到 `'bottom-right'`。
     - `expand` 与 `closeButton` 使用 PHP `(bool)` 强转而非 `UiAttributes::resolveBool()`，若宿主写成 `<x-ui::toaster close-button="false" />`（缺少冒号绑定），非空字符串 `'false'` 会被强转为 `true`。
   - **待确认**：是否需要统一改用 `UiAttributes::resolveBool()` 并在 `position` 非法时抛异常？
4. **`Toast::loading()` 默认允许用户关闭（`dismissible: true`）**：
   - **当前实现**：`Toast::loading()` / `ToastDispatcher::loading()` 仅设置 `loading: true`（从而默认 `duration = 0` 不自动消失），未将 `dismissible` 默认设为 `false`，因此加载中通知仍会显示右上角关闭按钮且支持滑动划走。
   - **待确认**：加载中通知默认可手动关闭是否符合预期，还是希望 `loading` 默认 `dismissible: false`？
5. **同时向 `<x-ui::toaster>` 传入静态 `$slot` 与动态通知时的布局重叠**：
   - **当前实现**：当动态队列非空（`data-has-items`）时，容器从 `display: flex` 切换为 `display: block; height: var(--toaster-height)`，而动态通知使用 `position: absolute`。若宿主在 `<x-ui::toaster>` 的默认插槽中放置了静态 `<x-ui::toast>`，动态通知会与静态卡片重叠。
   - **待确认**：`<x-ui::toaster>` 的默认插槽是否仅用于纯静态展示场景（不与动态事件混用），需在文档中明确禁止混用？
