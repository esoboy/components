# Button（按钮）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::button>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子组件（非 **Composable Component**，非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze(fold: true, unsafe: ['attributes'])` |
| Alpine 模块 | 无（纯服务端渲染 + 原生 HTML + Livewire 4 指令协作） |
| 关键源码 | [button.blade.php](../../resources/views/components/button.blade.php) · [button.css](../../assets/css/components/button.css) · [FormControl.php](../../src/Support/FormControl.php) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 承载用户的即时动作触发（表单提交、Livewire 动作调用、客户端交互触发）或页面导航链接（传入 `href` 时切换为 `<a>`）。
- 统一提供正交的 **Variant**、**Status** 与 **Size Scale** 视觉契约，并与 Livewire 4 的 `wire:click`、`wire:loading`、`wire:target`、`wire:navigate` 原生协作。

### 明确不负责（与宿主应用的边界）
- 不内置图标属性（如 `icon="..."` 或 `icon-trailing`）：图标与文本排布完全由 **Host Application** 在默认插槽中自由组合（遵循组合优先思路）。
- 不读取 **Field Context** 或 Laravel `$errors`：按钮本身不是 **Livewire Form Control**，不自动感知表单校验态（但保留 `[data-invalid]` / `[aria-invalid="true"]` 样式钩子，供组合控件将其作为触发器时外部传入）。
- 不承担持久化开关/按下态（`aria-pressed`）或成组互斥排版：相关语义归属相邻组件。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::button>` | 一次性动作触发或链接导航 |
| `<x-ui::toggle>` | 二元按下/弹起切换控件（支持 `wire:model*` 与 `aria-pressed`） |
| `<x-ui::button-group>` | 多个按钮与分隔符/文本的视觉拼接容器 |

---

## 2. 组合结构与插槽

- **单节点根元素**：无子组件；仅提供默认插槽 `{{ $slot }}`。
- **服务端标签决策**（遵守四层架构：结构决策在 Blade 完成）：
  - 未传 `href`（`href === null`）：渲染 `<button>`，默认 `type="button"`。
  - 传入 `href`（`href !== null`）：渲染 `<a>`，自动剔除 `type` 属性（`$attributes->except(['type'])`）。
- **内部条件节点**：
  - 仅在 `loading` 为真且非链接模式时，于 `{{ $slot }}` 之前条件输出 `<x-ui::spinner data-slot="button-spinner" size="sm" ... />`；非 loading 场景零冗余 DOM。
- **公开 Slot**：
  - `data-slot="button"`（根节点）
  - `data-slot="button-spinner"`（加载态指示器，仅 `loading` 模式输出）

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `string` | `'default'` | 经 `ComponentVariant::resolve()` 校验；传入语义色词（如 `danger`/`destructive`/`success`）或非法值抛 `InvalidArgumentException` | 控制视觉形态 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制高度、字号、内边距或方形图标按钮尺寸 |
| `status` | `?string` | `null` | 经 `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制语义色板，不传时走 `primary` / 中性默认色 |
| `type` | `string` | `'button'` | 仅 `<button>` 模式输出；`<a>` 模式自动忽略 | HTML 按钮类型（`button` / `submit` / `reset`） |
| `href` | `?string` | `null` | 非 `null` 即切换渲染 `<a>` | 导航地址，可配合透传 `wire:navigate` |
| `disabled` | `bool` | `false` | 布尔强转 `(bool) $disabled` | 禁用态（两种标签处理方式不同，见 §5） |
| `loading` | `bool` | `false` | 布尔强转 `(bool) $loading` | 启用加载指示器与防重复点击保护（见 §4） |

### 正交属性契约
- **`variant`（形态变体）**：支持 `ComponentVariant::ALL` — `default` | `secondary` | `outline` | `ghost` | `link`（默认 `default`）。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`，不输出 `data-status`），与任意 `variant` 正交组合。
- **`size`（尺寸刻度）**：支持 `ComponentSize::BUTTON` — `xs` | `sm` | `md` | `lg` | `icon-xs` | `icon-sm` | `icon` | `icon-lg`（默认 `md`）。后四档为等宽高（`padding: 0`）图标按钮刻度。

### 属性透传规则
- 透传全部宿主属性（`class`、`id`、`wire:*`、`x-on:*`、`aria-*`、`data-*`、`target`、`rel` 等）；`<a>` 模式会先执行 `$attributes->except(['type'])`。
- 组件本身不输出任何默认 `class`。

---

## 4. 数据流、状态机与核心交互

### 加载态（`loading`）三分支策略
当 `loading="true"` 时，Blade 按以下优先级在服务端决定渲染模式：

1. **链接模式（`$isLink === true`）**：不进入加载态，不输出 spinner，也不设置 `data-loading` / `aria-busy`。
2. **Livewire 动态加载模式（`$useWireLoading`）**：触发条件为 `! $isLink && ($hasWireAction || $type === 'submit')`。
   - `$hasWireAction` 通过 `FormControl::hasWireAction()` 检测属性中是否存在 `wire:click*`、`wire:submit*`、`wire:target*`、`wire:loading*`、`wire:dblclick*`（排除 `wire:key`、`wire:ignore`、`wire:navigate` 等被动指令）。
   - 自动注入 `wire:loading.attr="disabled"`。
   - **自动推断 `wire:target`**：通过 `FormControl::loadingTarget()`，优先读取显式 `wire:target`；否则从 `wire:click` / `wire:click.*` 提取方法名并剥离括号参数（如 `delete(12)` -> `delete`）；若动作以 `$` 开头（如 `$refresh`、`$set(...)`）则返回 `null`。
   - 当推断出 `$loadingTarget` 且宿主未手动传 `wire:target` 时，自动在按钮与内部 `<x-ui::spinner>` 上同时绑定 `wire:target="{{ $loadingTarget }}"`；否则仅绑定无 target 的 `wire:loading`。
3. **静态加载模式（`$isStaticLoading`）**：触发条件为 `! $isLink && ! $useWireLoading`（例如普通 `<x-ui::button loading>`）。
   - 立即渲染可见的 `<x-ui::spinner>`。
   - 同时输出 `disabled`、`data-disabled`、`data-loading` 与 `aria-busy="true"`。

### Livewire 4 协同与导航
- `href` + `wire:navigate` 直接透传至 `<a>`，零额外封装。
- 未开启 `loading` 时，宿主的 `wire:click` / `wire:loading` / `wire:target` 完全原生透传。

### 状态属性（State Attribute）
- `data-disabled`：在 `disabled` 或静态加载态输出。
- `data-loading`：仅在静态加载态输出（驱动 `cursor: wait`）。
- `aria-expanded="true"`：由外部弹出层触发器注入时，`outline` / `ghost` 形态自动呈现激活/悬停态外观。
- `data-invalid` / `aria-invalid="true"`：由外部组合控件注入时，切换危险色边框与校验错误光环。

---

## 5. 无障碍与边界条件

### 禁用态双路径处理
| 渲染标签 | 禁用时的 DOM 行为 |
| --- | --- |
| `<button>` | 输出原生 `disabled` + `data-disabled`，天然阻断聚焦、点击与键盘激活 |
| `<a>` | 移除 `href`（设为 `null`），补充 `role="link"`、`aria-disabled="true"`、`tabindex="-1"` 与 `data-disabled`，防止误导航与 Tab 聚焦 |

### 键盘与焦点
- 遵循原生 `<button>`（`Enter` / `Space`）与 `<a>`（`Enter`）语义。
- `:focus-visible` 显示聚焦边框与 `--ring-color-focus`（当设置 `status` 时聚焦环自动继承语义色，未设置 `status` 时通过 `base.css` 重置规则防止祖先 `data-status` 泄漏）。
- 按压微动效 `:active` 仅在非禁用且无 `[aria-haspopup]` 时触发 `translateY(1px)`（避免作为下拉触发器按下时抖动）。

### 图标按钮与边界场景
- 使用 `size="icon-xs|icon-sm|icon|icon-lg"` 时，**Host Application** 必须自行提供 `aria-label`（组件不会自动兜底文本）。
- 内部 `svg` 默认 `pointer-events: none; flex-shrink: 0;`，并随 `size` 刻度缩放（`xs`/`icon-xs` -> `--spacing (size-3)`，`sm`/`icon-sm` -> `--spacing (size-3.5)`，其余 -> `--spacing (size-4)`）。
- 当启用 `prefers-reduced-motion: reduce` 时，内部 `data-slot="button-spinner"` 旋转周期从常规减速至 `1.6s`。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器、零硬编码色值，宿主传入任意 Tailwind 工具类位于 `@layer utilities` 并无条件胜出。
- 关键依赖的 **Theme Token**：
  - 高度与圆角：`--spacing (h-6..9) {xs,sm,md,lg}`、`--radius-lg`、`--radius-md`
  - 字体与图标：`--text-sm{,-xs,-sm}`、`--size-icon-{xs,sm,md}`
  - 语义角色映射：消费 `--status-{solid,hover,active,fg,soft,soft-hover,border,ink}`，缺省回退至 `--color-primary*`、`--background-color-muted*`、`--background-color-field`、`--border-color-default-*`。
- **状态色隔离**：`base.css` 对 `[data-slot='button']:not([data-status])` 显式重置全部 `--status-*` 与 `--ring-color-focus`，确保嵌套在 `<x-ui::alert status="danger">` 等容器内的中性按钮不被染色。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **标签切换**：传 `href` 即渲染 `<a>` 并自动剔除 `type`；禁用链接移除 `href` 并补 `role="link"` + `aria-disabled="true"` + `tabindex="-1"`。
- [ ] **正交属性**：`variant` 仅 5 种形态、`status` 独立控制 5 种语义色板、`size` 含 4 档常规 + 4 档方形图标刻度，非法值直接抛异常。
- [ ] **零内置图标属性**：图标由宿主通过默认插槽放入 `<x-ui::icon>`，不额外暴露 `icon` / `icon-trailing` props。
- [ ] **状态色隔离**：嵌套在带 `status` 的容器（如 Alert / Toast）内时，中性按钮默认不受父级色板污染。

### 需要您重点确认的潜在疑问 / 边界行为
1. **`type="submit"` + `loading` 未指定 `wire:target` 时的广播触发**：
   - **当前实现**：`<x-ui::button type="submit" loading>` 会进入 `$useWireLoading` 模式，但因无 `wire:click` 且未传 `wire:target`，生成的 `wire:loading` 与 `wire:loading.attr="disabled"` 不带 `wire:target`。这意味着**同一 Livewire 组件上任意其他请求**（如搜索框 `wire:model.live`、切换分页）都会触发该提交按钮转圈并置灰。
   - **待确认**：是否符合预期（要求宿主在多请求表单中显式补 `wire:target="save"`），还是希望仅在存在 `wire:click` / 显式 `wire:target` 时才走 Livewire loading、或者文档/规范明确提示？
2. **Livewire 动态加载态缺少 `data-loading` / `aria-busy`**：
   - **当前实现**：静态 `loading` 模式会输出 `data-loading`（`cursor: wait`）和 `aria-busy="true"`；但 Livewire 动态加载模式只注入 `wire:loading.attr="disabled"`，未注入 `wire:loading.attr="data-loading"` 或 `aria-busy`。
   - **待确认**：Livewire 动态加载期间是否需要同步挂上 `data-loading`（显示等待光标）与 `aria-busy="true"`？
3. **`href` 与 `loading` 同时传入时静默忽略 `loading`**：
   - **当前实现**：当同时传 `href="/export"` 与 `loading` 时，`$isLink` 导致既不走 `$useWireLoading` 也不走 `$isStaticLoading`，`loading` 无任何效果。
   - **待确认**：链接按钮是否明确不支持 `loading`（静默忽略即可），还是应在静态 `loading` 时也允许显示 spinner 并禁用点击？
4. **Blade `@blaze(fold: true, unsafe: ['attributes'])` 下的静态折叠边界**：
   - **当前实现**：已标记 `unsafe: ['attributes']`，当存在动态 `$attributes` 或动态 props 时安全回退运行期渲染；纯静态 `<x-ui::button>保存</x-ui::button>` 可在编译期折叠。
   - **待确认**：是否符合预期的折叠粒度？
