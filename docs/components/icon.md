# Icon（图标）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::icon>` |
| 分类 | 基础动作与排版 |
| 组件形态 | 单文件原子图形组件（基于内置 Lucide SVG 目录服务端内联渲染） |
| `@blaze` 策略 | `@blaze(fold: true, unsafe: ['ariaLabel', 'ariaLabelledby'])`（见 §7 审计发现） |
| Alpine 模块 | 无（纯服务端内联 `<svg>`，零客户端图标字体或 JS 运行时依赖） |
| 关键源码 | [icon.blade.php](../../resources/views/components/icon.blade.php) · [icon.css](../../assets/css/components/icon.css) · [Icons.php](../../src/Support/Icons.php) · [catalog.php](../../resources/icons/catalog.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 从内置 Lucide 图标目录（[catalog.php](../../resources/icons/catalog.php)，共 1,908 个图标）按名称按需内联渲染标准 `24×24` 线框 `<svg>`，自动继承父级 `currentColor` 颜色并消费 `ComponentSize::MEDIA` 6 档尺寸刻度。
- 根据是否传入 `aria-label` / `aria-labelledby` 自动切换无障碍语义（装饰性图标输出 `aria-hidden="true"`，语义图标输出 `role="img"`）。
- 通过 `Esoboy\Ui\Support\Icons` 工具类为 **Host Application** 与 `<x-ui::icon-select>` 提供图标存在性校验、全量名称列举与相关性排序检索。

### 明确不负责（与宿主应用的边界）
- 不支持远程图标拉取、自定义 SVG 文件动态加载或外部图标集注册：组件库只内置静态编译好的 Lucide `catalog.php`。若宿主需要品牌 Logo 或自定义矢量图，可直接书写原生 `<svg>` 或自行封装组件。
- 不自带旋转加载动画或语义状态色板（无 `status` / `loading` Prop）：加载转圈归属 `<x-ui::spinner>`，颜色完全通过 `currentColor` 或宿主 `text-*` 工具类继承。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::icon>` | 静态内联 Lucide 矢量图标，支持 `size` 与 `stroke-width` |
| `<x-ui::spinner>` | 专用加载指示器（带旋转动画、`role="status"`、`status` 语义色与减少动效降速） |
| `<x-ui::icon-select>` | 面向表单的图标网格选择器，消费 `Icons::names()` / `Icons::search()` 进行检索与预览 |

---

## 2. 组合结构与插槽

- **单节点根元素**：渲染 `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">`。
- **无插槽**：不支持 `{{ $slot }}`，内部 SVG 路径节点完全由 `Icons::svg((string) $name)` 返回后以 `{!! $svg ?? '' !!}` 原样注入。
- **公开 Slot**：`data-slot="icon"`（根节点）。

### 内置图标目录结构（`Icons.php` 与 `catalog.php`）
- **数据格式**：[resources/icons/catalog.php](../../resources/icons/catalog.php) 返回一个按字母序排列的 PHP 关联数组 `array<string, string>`，键为 kebab-case 图标名（如 `'a-arrow-down'`、`'alarm-clock'`、`'zoom-out'`，共 1,908 项），值为不含外层 `<svg>` 包裹的纯内部矢量图形片段（`<path .../>`、`<circle .../>`、`<rect .../>`、`<line .../>` 等）。
- **静态缓存与检索 API**（[src/Support/Icons.php](../../src/Support/Icons.php)）：
  - `Icons::svg(string $name): ?string` — O(1) 查找内部 SVG 片段；不存在时返回 `null`。
  - `Icons::exists(string $name): bool` — 判断图标名是否存在。
  - `Icons::names(): array` — 返回全部图标名列表（首次调用后缓存于静态属性 `$names`）。
  - `Icons::search(string $query = '', int $limit = 40): array` — 忽略大小写与首尾空白，按 **完全匹配 (`exact`) > 前缀匹配 (`prefix`) > 子串包含 (`contains`)** 三级权重排序并截断至 `max(1, $limit)`；空查询直接返回目录前 `$limit` 项。

### 典型用法示例
```blade
{{-- 按钮内装饰性图标（自动 aria-hidden="true"） --}}
<x-ui::button>
    <x-ui::icon name="plus" /> 新建项目
</x-ui::button>

{{-- 独立语义图标（自动 role="img" 且移除 aria-hidden） --}}
<x-ui::icon name="shield-check" size="lg" stroke-width="1.75" aria-label="已验证安全" class="text-success" />
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | `string`（必填） | — | 强转 `(string) $name` 查找 `Icons::svg()`；**未知名称不抛异常**，静默渲染空的 `<svg></svg>` | Lucide kebab-case 图标名称 |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验，允许 `ComponentSize::MEDIA`；非法值抛 `InvalidArgumentException` | 控制图标宽高 |
| `strokeWidth` | `int \| float \| string` | `2` | 强转字符串输出至 SVG `stroke-width` 属性 | SVG 描边粗细（Blade 属性写法 `stroke-width="1.5"`） |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（通过 `stroke="currentColor"` 继承父级文本色或由宿主传 `class="text-*"` 控制）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::MEDIA` — `xs` | `sm` | `md` | `lg` | `xl` | `2xl`（默认 `md`）。

### 属性透传规则
- 合并输出 `data-slot="icon"`、`data-size`、`xmlns`、`viewBox`、`fill`、`stroke`、`stroke-width`、`stroke-linecap`、`stroke-linejoin` 以及动态 `aria-hidden` / `role`；宿主传入的 `class`、`aria-label`、`aria-labelledby`、`fill`（可覆写为实心图标如 `fill="currentColor"`）、`data-*` 等属性均合并生效。

---

## 4. 数据流、状态机与核心交互

- **纯服务端按需内联**：无 Alpine 模块、无客户端状态、无对外事件、不读取 **Field Context**。
- **零客户端资源体积**：`catalog.php` 仅在 PHP 进程内按首次访问懒加载到 `Icons::$catalog` 静态内存中，浏览器端只收到当前页面实际用到的极简 `<svg>` 片段，无需加载整套图标字体或 JS Sprite。
- **与父组件尺寸联动**：当 `<x-ui::icon>` 放置在 `<x-ui::button>`、`<x-ui::toggle>`、`<x-ui::badge>`、`<x-ui::kbd>` 等组件内部时，父组件 CSS 会通过 `svg` 后代选择器按父控件 `size` 约束图标宽高（位于同一 `@layer components` 中，具体生效优先级取决于选择器权重）。

---

## 5. 无障碍与边界条件

### 键盘交互
- 非交互图形元素（默认 `pointer-events: none`），不参与 Tab 聚焦。

### ARIA 自动判定逻辑
| 宿主传入属性 | 渲染的 `aria-hidden` | 渲染的 `role` | 语义 |
| --- | --- | --- | --- |
| 未传 `aria-label` 与 `aria-labelledby`（或为空白字符串） | `aria-hidden="true"` | 无 | 纯装饰性图标，对屏幕阅读器隐藏 |
| 传入非空 `aria-label` 或 `aria-labelledby` | 无 | `role="img"` | 独立语义图形，由屏幕阅读器朗读标签 |

### 关键边界场景
- **未知图标名**：传入目录中不存在的 `name`（如拼写错误）不会报错，而是渲染一个占据尺寸的空白 `<svg></svg>`。
- **目录文件缺失容错**：若 `resources/icons/catalog.php` 不存在，`Icons::catalog()` 安全回退为空数组 `[]`。
- **与按钮/控件内部图标尺寸的层叠关系**：在 `icon.css` 中 `[data-slot='icon']` 权重为 `(0,1,0)`，而 `[data-slot='icon'][data-size='sm']` 权重为 `(0,2,0)`；在 `button.css` 中 `[data-slot='button'] svg` 权重为 `(0,1,1)`。因此默认 `size="md"`（无 `[data-size='md']` 专项规则）在按钮内会被父按钮的 `svg` 规则覆盖，但显式传 `size="lg"` 时 `[data-slot='icon'][data-size='lg']` 权重更高而保持 `lg`。

---

## 6. 样式与主题契约

- 样式定义在 [icon.css](../../assets/css/components/icon.css) 的 `@layer components` 中（与 `spinner`、`button-spinner` 共享 `data-size` 尺寸规则）。
- 关键 `data-slot` 与属性钩子：`data-slot="icon"`、`data-size="xs|sm|md|lg|xl|2xl"`。
- 关键 **Theme Token**：
  - 尺寸刻度：`--spacing (size-3)`、`--spacing (size-3.5)`、`--spacing (size-4)`（默认）、`--spacing (size-5)`、`--spacing (size-6)`、`--spacing (size-8)`。
- 颜色与暗黑模式：固定 `stroke="currentColor"`，自动跟随所处上下文的文字颜色切换暗黑模式。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **零客户端图标包体积**：服务端静态目录按需内联 `<svg>`，静态进程内缓存 `Icons::$catalog`。
- [ ] **自动无障碍分流**：默认 `aria-hidden="true"`，传入 `aria-label` / `aria-labelledby` 自动切换 `role="img"`。
- [ ] **统一媒体尺寸刻度**：消费 `ComponentSize::MEDIA` 全部 6 档 Token，非法 `size` 抛异常。

### 需要重点确认的潜在疑问 / 边界行为
1. **`@blaze(fold: true, unsafe: ['ariaLabel', 'ariaLabelledby'])` 存在参数名不匹配隐患**：
   - **当前实现**：[icon.blade.php](../../resources/views/components/icon.blade.php#L1) 标记了 `unsafe: ['ariaLabel', 'ariaLabelledby']`，但组件 `@props` 中并无这两个 Prop，实际读取的是 `$attributes->get('aria-label')` 与 `$attributes->get('aria-labelledby')`。当传入动态 `:aria-label="$label"` 时，Blaze 若仅按 prop 名跳过折叠，可能错误地在编译期将图标静态折叠为 `aria-hidden="true"`。
   - **待确认**：应尽快将 `unsafe` 修正为 `['attributes']`（与 `button.blade.php` 对齐）。
2. **传入不存在的图标名时静默渲染空白 `<svg>`**：
   - **当前实现**：`<x-ui::icon name="non-existent" />` 不报错也不输出日志，开发期拼写错误只能靠肉眼观察空白占位发现。
   - **待确认**：是否保持生产静默兜底，还是在非生产环境（或严格模式）抛 `InvalidArgumentException` / 记录警告？
3. **`icon.css` 中未单独声明 `[data-slot='icon'][data-size='md']` 规则的权重差异**：
   - **当前实现**：`md` 依赖基础规则 `[data-slot='icon']`（权重 `(0,1,0)`），而其他 5 档使用 `[data-slot='icon'][data-size='...']`（权重 `(0,2,0)`）。这导致在 `<x-ui::button size="xs">` 内，`<x-ui::icon name="x" size="md" />` 会被按钮缩成 `xs`，而 `<x-ui::icon name="x" size="sm" />` 反而保持 `sm`。
   - **待确认**：该行为是否是有意设计（默认 `md` 随父控件自适应，显式指定非 `md` 尺寸则锁定），还是需要统一行为？
