# Attachment（附件卡片）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::attachment>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件展示组件（非 **Livewire Form Control**） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | 无（纯服务端渲染） |
| 关键源码 | [attachment.blade.php](../../resources/views/components/attachment.blade.php) · [attachment.css](../../assets/css/components/attachment.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供标准化的单条文件附件展示行，包含左侧缩略图/按 MIME 自动匹配的图标、中间文件名（单行省略）与文件大小/类型元信息、以及右侧可选下载链接按钮与宿主自定义操作区。
- 支持通过正交 **Status** 属性表达附件状态（如上传失败 `danger`、校验通过 `success`、待审 `warning` 等），并作为 `<x-ui::file-upload>` 展示已上传历史附件的标准搭配组件。

### 明确不负责（与宿主应用的边界）
- 不负责文件选择、上传进度或服务端删除动作：删除、预览、重命名等动作按钮由 **Host Application** 通过默认插槽传入。
- 不内置弹窗预览或文件流下载接口：`href` 仅渲染原生下载图标链接按钮。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::attachment>` | 静态/展示型单条附件行（图标/缩略图 + 名称 + 元信息 + 操作按钮） |
| `<x-ui::file-upload>` | 交互式文件选择、拖拽投放与 Livewire 上传队列控件（其内部待上传列表复用 `attachment*` 样式槽） |

---

## 2. 组合结构与插槽

### 内部结构与插槽体系
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `attachment` | 水平弹性行容器，可选挂载 `data-status` |
| 缩略图/图标槽 | `<div>` | `attachment-thumb` | `2.5rem × 2.5rem` 方形视觉区，有 `thumbnail` 时渲染 `<img>`，否则渲染匹配图标 |
| 主体信息区 | `<div>` | `attachment-body` / `attachment-name` / `attachment-meta` | 文件名（单行省略）与 `fileSize · type` 元信息行 |
| 右侧操作区（条件） | `<div>` | `attachment-actions` | 仅当传入 `href` 或默认插槽非空时渲染；先输出可选下载按钮，再输出默认插槽 `{{ $slot }}` |

### 典型用法示例
```blade
<x-ui::attachment
    name="2026-Q1-财务报告.pdf"
    :file-size="2457600"
    type="application/pdf"
    href="/files/report.pdf"
>
    <x-ui::button variant="ghost" size="icon-xs" wire:click="remove(12)" aria-label="删除">
        <x-ui::icon name="trash" size="xs" />
    </x-ui::button>
</x-ui::attachment>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `name` | `string` | `''` | 原样输出至名称与缩略图 `alt` | 文件显示名称 |
| `fileSize` | `int\|float\|string\|null` | `null` | 数值型按 1024 进制格式化为 `B` / `KB`（1 位小数）/ `MB`（1 位小数）；非空字符串直接原样显示 | 文件大小 |
| `type` | `?string` | `null` | 用于元信息拼接及默认图标推断 | 文件 MIME 类型或简短类型标签 |
| `thumbnail` | `?string` | `null` | 非 `null` 时优先渲染 `<img>` 替代图标 | 图片缩略图 URL |
| `href` | `?string` | `null` | 非 `null` 时在操作区渲染内置下载图标按钮 | 下载链接地址 |
| `status` | `?string` | `null` | 经 `UiAttributes::slot()` -> `ComponentStatus::resolve()` 校验；非法值抛 `InvalidArgumentException` | 语义状态色板 |
| `icon` | `?string` | `null` | 未传时按 `type` 自动推断：`image/*` -> `image`、`video/*` -> `film`、`audio/*` -> `file-music`、含 `pdf` -> `file-text`、其余 -> `paperclip` | 显式覆写左侧图标名 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：支持 `ComponentStatus::ALL` — `classic` | `info` | `success` | `warning` | `danger`（默认 `null`）。
- **`size`（尺寸刻度）**：**不支持**。

### 属性透传规则
- 透传全部宿主属性（`class`、`id`、`wire:*`、`data-*`、`aria-*` 等），合并 `data-slot="attachment"` 及可选 `data-status`。

---

## 4. 数据流、状态机与核心交互

- 纯服务端渲染组件，无客户端状态、无 Alpine 模块、无自定义事件。
- 若传入 `href`，内置下载按钮通过 `<x-ui::button variant="ghost" size="icon-xs" :href="$href">` 渲染为原生 `<a>` 链接。

---

## 5. 无障碍与边界条件

- 缩略图 `<img>` 自动将 `alt` 设为 `{{ $name }}`。
- 内置下载图标按钮自动附带本地化 `aria-label="{{ __('ui::ui.download') }}"`。
- 超长文件名通过 `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` 截断，不会挤压右侧操作区或导致布局撑爆。
- **与 `file-upload` 的样式共享**：`file-upload.blade.php` 内部客户端待上传列表直接复用 `attachment` / `attachment-thumb` / `attachment-body` / `attachment-name` / `attachment-meta` / `attachment-actions` 结构槽，保证已上传与待上传列表视觉完全一致。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Theme Token**：
  - 表面与边框：`--background-color-surface`、`--border-color-default`、`--background-color-muted`、`--radius-xl`、`--radius-lg`
  - 文本：`--text-color-default`、`--text-color-muted`、`--text-sm`、`--text-xs`
  - 语义状态映射：`--status-border`（外框）、`--status-soft` 与 `--status-color`（缩略图底色与图标色）、`--status-text`（`status="danger"` 时的元信息文字色）

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **MIME 自动图标**：支持常见图片、视频、音频、PDF 与通用附件图标自动匹配，并支持 `icon` 手动覆写与 `thumbnail` 预览图。
- [ ] **正交状态色板**：支持全部 5 种 `ComponentStatus`，非法值抛异常。
- [ ] **与 `file-upload` 视觉统一**：共享同一套 `attachment*` Slot 样式，放在 `file-upload` 默认插槽内无缝衔接。

### 需要重点确认的潜在疑问 / 边界行为
1. **数值 `fileSize` 格式化与 `file-upload` 存在细微差异**：
   - **当前实现**：`attachment.blade.php` 的数值格式化仅支持 `B` / `KB` / `MB`（无 `GB` 档位，≥ 1 GB 会显示如 `1,024.0 MB`），且保留 `.0` 小数位；而 `file-upload.blade.php` 支持 `GB` 且剥离尾随 `.0`。
   - **待确认**：是否需要统一两者的字节格式化规则（抽取公共辅助方法）？
2. **内置下载链接未附带 `download` 属性**：
   - **当前实现**：传入 `href` 时生成的 `<x-ui::button :href="$href">` 未添加 `download` 属性；若目标地址为同源图片或 PDF 且服务端未返回 `Content-Disposition: attachment`，点击会在当前页直接打开而非触发下载。
   - **待确认**：是否应在内置下载按钮上增加 `download` 属性，或新增可选 `download` prop 控制？
3. **仅 `status="danger"` 染色 `attachment-meta` 文案**：
   - **当前实现**：CSS 仅针对 `[data-slot='attachment'][data-status='danger'] [data-slot='attachment-meta']` 设置 `--status-text`，其余状态仅改变外框与缩略图底色。
   - **待确认**：这种仅突出危险/错误提示文本的克制设计是否符合预期？
