# Description List（描述列表）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::description-list>`（子组件：`.item` · `.term` · `.detail`） |
| 分类 | 布局与容器 |
| 组件形态 | **Composable Component**（纯静态语义展示容器，非 **Livewire Form Control**） |
| `@blaze` 策略 | 全部 4 个模板均为 `@blaze(fold: true)` |
| Alpine 模块 | 无（纯服务端渲染 + CSS Grid 布局） |
| 关键源码 | [description-list/index.blade.php](../../resources/views/components/description-list/index.blade.php) · [description-list/item.blade.php](../../resources/views/components/description-list/item.blade.php) · [description-list/term.blade.php](../../resources/views/components/description-list/term.blade.php) · [description-list/detail.blade.php](../../resources/views/components/description-list/detail.blade.php) · [description-list.css](../../assets/css/components/description-list.css) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 基于标准语义化 HTML `<dl>` / `<dt>` / `<dd>` 结构，以 1–4 列网格展示键值对详情信息（如订单详情、用户资料、资源元数据）。
- 提供紧凑/常规/宽松三档间距尺寸与可选顶部边框分隔样式（`bordered`）。

### 明确不负责（与宿主应用的边界）
- 不接受 `:items` 键值对数组：每组术语与详情内容（含徽章、链接、复制按钮等富组件）均由 **Host Application** 通过子组件插槽组合（遵循 ADR-0006）。
- 不内置“空值自动回退 `—`”或格式化逻辑：业务数据格式化由宿主完成。
- 不内置横向（术语与值同行左右排布）切换属性：默认纵向“上术语 + 下详情”堆叠，若需同行布局由宿主通过工具类覆写 `.item`。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::description-list>` | 面向单条记录多属性键值对展示的语义 `<dl>` 网格 |
| `<x-ui::table>` | 面向多条同构记录对比的二维行列数据表格 |
| `<x-ui::item>` | 面向媒体+标题+描述+操作区的横向列表条目 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::description-list>` | `<dl>` | `description-list` | 网格根容器，控制列数、间距尺寸与分隔边框 |
| `<x-ui::description-list.item>` | `<div>` | `description-list-item` | 单组键值对包裹容器（HTML5 允许 `<dl>` 内用 `<div>` 分组 `<dt>`/`<dd>`），纵向 Flex 且 `min-width: 0` |
| `<x-ui::description-list.term>` | `<dt>` | `description-list-term` | 键名/术语标签，中等字重、弱化前景色 |
| `<x-ui::description-list.detail>` | `<dd>` | `description-list-detail` | 键值详情内容，自动长词换行（`word-break: break-word`） |

### 典型组合结构
```blade
<x-ui::description-list :columns="2" size="md" bordered>
    <x-ui::description-list.item>
        <x-ui::description-list.term>订单编号</x-ui::description-list.term>
        <x-ui::description-list.detail>ORD-2026-0042</x-ui::description-list.detail>
    </x-ui::description-list.item>
    <x-ui::description-list.item class="col-span-2">
        <x-ui::description-list.term>备注</x-ui::description-list.term>
        <x-ui::description-list.detail>工作日 9:00–18:00 配送</x-ui::description-list.detail>
    </x-ui::description-list.item>
</x-ui::description-list>
```

---

## 3. Props 与正交契约

### `<x-ui::description-list>` Props 清单
| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `columns` | `int` | `1` | 强转整型并钳制至 `[1, 4]`（`max(1, min(4, (int) $columns))`） | 网格列数（1、2、3 或 4 列） |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve($size, 'md', ['sm', 'md', 'lg'])` 校验；非法值抛 `InvalidArgumentException` | 控制行列间距与小尺寸字号 |
| `bordered` | `bool` | `false` | 布尔判定输出 `data-bordered` | 是否在每个 `.item` 顶部显示分隔线并增加顶部内边距 |

`.item`、`.term`、`.detail` 无自定义 Props。

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：支持 `['sm', 'md', 'lg']`（默认 `md`）。

### 属性透传规则
- 全部 4 个模板直接通过 `$attributes->merge([...])` 透传宿主属性（如在 `.item` 上加 `col-span-2` 跨列展示长文本）。

---

## 4. 数据流、状态机与核心交互

- **零客户端状态**：纯服务端静态渲染组件，无 Alpine 模块，无对外事件。
- **Livewire 4 协同**：纯静态 DOM，全部模板使用 `@blaze(fold: true)` 编译期折叠优化，与 Livewire Morph 零冲突。

---

## 5. 无障碍与边界条件

### 语义与键盘
- 采用符合 HTML5 标准的 `<dl>` + `<div>` + `<dt>` + `<dd>` 结构，屏幕阅读器可准确播报“术语—值”对应关系。
- 自身为非交互展示结构，不参与键盘焦点流。

### 关键边界场景
- **长字符串/URL 防溢出**：`.item` 设置 `min-width: 0`，`.detail` 设置 `word-break: break-word` 且网格轨道使用 `minmax(0, 1fr)`，避免超长哈希值或 URL 撑破多列网格。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，基于 `[data-slot='description-list*']`、`[data-columns]`、`[data-size]`、`[data-bordered]`。
- 关键 **Theme Token**：
  - 文本与边框：`--text-color-default`（值）、`--text-color-muted`（术语）、`--border-color-default`（`bordered` 顶部分隔线）
  - 字号：`--text-sm`（`md`/`lg`）、`--text-xs`（`sm`）
- 尺寸间距映射：`sm`（`gap: 0.5rem 1rem`）、`md`（`gap: 0.75rem 1.5rem`）、`lg`（`gap: 1rem 2rem`）。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **HTML5 语义化 `<dl>` 分组**：支持 `<dl>` 内通过 `<div data-slot="description-list-item">` 组合 `<dt>` / `<dd>`，便于宿主在单组上应用 `col-span-*` 跨列。
- [ ] **严格尺寸校验与列数钳制**：`size` 限定 `sm|md|lg` 并走 `ComponentSize::resolve()`，`columns` 钳制至 `1–4` 列。
- [ ] **编译期折叠**：4 个模板全部启用 `@blaze(fold: true)`。

### 需要您重点确认的潜在疑问 / 边界行为
1. **多列模式（`columns="2|3|4"`）在窄屏移动端无内置响应式降级**：
   - **当前实现**：`description-list.css` 直接将 `data-columns='2|3|4'` 设为固定 `repeat(N, minmax(0, 1fr))`，在手机窄屏下不会自动折回单列，需宿主自行通过响应式 Tailwind 工具类（如 `grid-cols-1 md:grid-cols-3`）覆写。
   - **待确认**：保持固定列数由宿主按需用工具类控制响应式，还是希望多列模式内置容器查询（`@container`）自动降级？
2. **`bordered` 模式会对首行条目同样输出顶部边框**：
   - **当前实现**：`[data-slot='description-list'][data-bordered] [data-slot='description-list-item']` 对全部 `.item` 均施加 `border-block-start: 1px solid var(--border-color-default)` 与 `padding-block-start: 0.75rem`。
   - **待确认**：所有项均带顶线（形成统一分隔基准）是否符合设计预期？
3. **`size="lg"` 仅放大间距未放大字号**：
   - **当前实现**：`size="sm"` 同时缩小 `gap` 与 `font-size`（至 `--text-xs`），而 `size="lg"` 仅增大 `gap`（`1rem 2rem`），字号保持 `--text-sm`。
   - **待确认**：是否符合预期（保持正文可读字号、仅通过留白拉开呼吸感）？
