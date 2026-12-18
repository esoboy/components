# FileUpload（文件上传）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::file-upload>` |
| 分类 | 富媒体、文件与专业输入 |
| 组件形态 | 单文件控件 + **Livewire Form Control**（原生 `<input type="file">` 桥接 `WithFileUploads`） |
| `@blaze` 策略 | `@blaze` |
| Alpine 模块 | `uiFileUpload`（[file-upload.js](../../assets/js/components/file-upload.js)），依赖 [dom.js](../../assets/js/core/dom.js) · [form.js](../../assets/js/core/form.js) |
| 关键源码 | [file-upload.blade.php](../../resources/views/components/file-upload.blade.php) · [file-upload.js](../../assets/js/components/file-upload.js) · [file-upload.css](../../assets/css/components/file-upload.css) · [UiAttributes.php](../../src/Support/UiAttributes.php) · [FormControl.php](../../src/Support/FormControl.php) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0003](../adr/0003-modern-browser-baseline.md) · [ADR-0004](../adr/0004-tailwind-v4-theme-and-slot-styling.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供面向 Livewire 4 `WithFileUploads` 的现代文件选择与拖拽上传控件，支持单文件与多文件追加、客户端 MIME/扩展名过滤、单文件大小与总数量前置校验、本地图片缩略图预览（`URL.createObjectURL`）以及实时上传进度条反馈。
- 自动融入 **Field Context** 与 Laravel `$errors` 校验体系，并支持与 `<x-ui::questionnaire>` 分步校验联动。

### 明确不负责（与宿主应用的边界）
- 不负责服务端存储、病毒扫描、分片续传或持久化附件列表管理：已持久化到服务端的历史附件由 **Host Application** 在默认插槽中自行渲染（推荐搭配 `<x-ui::attachment>`）。
- 不负责图片裁剪、旋转或缩放处理：需要裁剪后再上传的场景应与 `<x-ui::cropper>` 组合使用。
- 不伪造传统无 JS 表单提交流程：所有 `wire:model*` 指令直接透传至内部隐藏的原生 `<input type="file">` 交由 Livewire 4 托管（遵循 ADR-0002）。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::file-upload>` | 交互式文件选择、拖拽投放、客户端前置校验与 Livewire 上传进度展示 |
| `<x-ui::attachment>` | 纯展示型单条附件行（图标/缩略图、文件名、元信息与操作槽），常放在 `file-upload` 默认插槽展示已存附件 |
| `<x-ui::cropper>` | 面向单张图片的 Canvas 裁剪/旋转/缩放工具，导出后由宿主手动调用 `$wire.$upload()` |

---

## 2. 组合结构与插槽

### 内部结构与插槽体系
| 部位 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| 根节点 | `<div>` | `file-upload` | 挂载 `x-data="uiFileUpload(...)"` 与实时状态属性（`data-dragging`、`data-uploading`、`data-has-files`） |
| 隐藏文件域 | `<input type="file" tabindex="-1">` | `sr-only` | 承接 `id`、`multiple`、`accept`、`disabled`、`wire:model*` 及 Livewire 上传生命周期事件 |
| `x-slot:trigger`（可选） | `<div>`（**Trigger Container**） | `file-upload-dropzone` + `data-custom-trigger` | 宿主自定义触发/拖拽区域，点击即打开系统文件选择器，支持拖放 |
| 默认拖拽区（无 `trigger` 槽） | `<div role="button">` | `file-upload-dropzone` / `file-upload-icon` / `file-upload-copy` / `file-upload-label` / `file-upload-hint` | 标准虚线投放区，含上传图标、主文案、自动/自定义提示与装饰性选择按钮标签 |
| 上传进度区 | `<div>`（`x-show="uploading"`） | `file-upload-progress` / `file-upload-progress-meta` + 复用 `progress` 槽 | 展示 Livewire 上传百分比与 `role="progressbar"` 进度条 |
| 客户端校验错误区 | `<div role="alert">` | `file-upload-error` | 展示类型不匹配、超大小、超数量或 Livewire 上传失败的即时错误文案 |
| 默认插槽 `{{ $slot }}`（可选） | `<div>` | `file-upload-existing` | 仅在默认插槽非空时渲染，用于承载宿主渲染的已上传历史 `<x-ui::attachment>` 列表 |
| 待上传文件列表 | `<div>`（`x-show="files.length > 0"`） | `file-upload-list` / `file-upload-file-icon` / `file-upload-footer` + 复用 `attachment*` 槽 | 展示本次选中的文件列表（图片缩略图或类型图标、大小与 MIME 元信息、逐项移除按钮及多文件时的清空全部按钮） |

### 典型组合结构
```blade
<x-ui::field name="attachments" required>
    <x-ui::field.label>附件</x-ui::field.label>
    <x-ui::file-upload
        wire:model="attachments"
        multiple
        accept="image/*,.pdf"
        max-size="5MB"
        :max-files="5"
    >
        @foreach ($existingFiles as $file)
            <x-ui::attachment :name="$file->name" :size="$file->size_label" :href="$file->url">
                <x-slot:actions>
                    <x-ui::button variant="ghost" size="icon-xs" wire:click="deleteExisting({{ $file->id }})" aria-label="删除">
                        <x-ui::icon name="x" size="xs" />
                    </x-ui::button>
                </x-slot:actions>
            </x-ui::attachment>
        @endforeach
    </x-ui::file-upload>
    <x-ui::field.error />
</x-ui::field>
```

---

## 3. Props 与正交契约

### Props 清单

| Prop | 类型 | 默认值 | 校验 / 归一化行为 | 说明 |
| --- | --- | --- | --- | --- |
| `size` | `string` | `'md'` | 经 `ComponentSize::resolve()` 校验；非法值抛 `InvalidArgumentException` | 控制拖拽区内边距与间距密度 |
| `multiple` | `bool` | `false` | 强转 `(bool)` | 是否允许多文件选择与追加上传 |
| `accept` | `?string` | `null` | 去首尾空白，空串归一化为 `null` | 允许的文件类型（逗号分隔的 MIME、通配符如 `image/*` 或扩展名如 `.pdf`） |
| `maxSize` | `int\|float\|string\|null` | `null` | 支持字节数字或带单位字符串（`B`/`K`/`KB`/`M`/`MB`/`G`/`GB`，不区分大小写，1024 进制）；非正数或非法格式静默归一化为 `null` | 单文件最大体积上限 |
| `maxFiles` | `int\|string\|null` | `null` | 仅正整数生效，其余归一化为 `null` | 多选模式下允许的最大文件总数 |
| `preview` | `bool` | `true` | 强转 `(bool)` | 是否为图片文件生成本地 `ObjectURL` 缩略图预览 |
| `clearable` | `bool` | `true` | 强转 `(bool)` | 多文件列表（`files.length > 1`）底部是否显示“清空全部”按钮 |
| `label` | `?string` | `null` | 为 `null` 时回退翻译 `__('ui::ui.upload_dropzone')` | 默认拖拽区主标题文案 |
| `hint` | `?string` | `null` | 默认以 `·` 连接已设置的 `accept`、`≤ maxSize` 和多选模式下的 `≤ maxFiles` | 无限制时省略提示行。传入文本可替换自动提示，传 `""` 可隐藏提示行 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**（校验错误态由 `data-invalid` / `aria-invalid` 驱动）。
- **`size`（尺寸刻度）**：支持 `ComponentSize::CONTROL` — `xs` | `sm` | `md` | `lg`（默认 `md`）。

### 属性拆分与透传规则
- 通过 `UiAttributes::splitControl` 与 `FormControl::wireModelBag` 执行双目标拆分：
  - **内部 `<input type="file">`** 接收全部 `wire:model*` 指令以及 `id`、`multiple`、`accept`、`disabled`。
  - **根节点 `<div>`** 接收除 `wire:model*` 与 `COMPOSITE_ROOT_EXCEPT` 之外的全部宿主属性（如 `class`、`style`、`x-on:*`），并合并 `data-slot="file-upload"`、`data-size`、`data-disabled`、`data-invalid`、`data-required`。
  - **默认拖拽区** 接收 `aria-labelledby` / `aria-label`、`aria-disabled`、`aria-required`、`aria-invalid`、`aria-describedby`。

---

## 4. 数据流、状态机与核心交互

### Livewire 4 `WithFileUploads` 协同机制
- 内部 `<input type="file">` 直接绑定宿主的 `wire:model*`，并监听 Livewire 4 在 `<input>` 上派发的 5 个原生上传生命周期事件：
  - `livewire-upload-start` -> `uploading = true`，`progress = 0`，清空 `errorMessage`
  - `livewire-upload-progress` -> 读取 `$event.detail.progress` 钳制到 `0..100`
  - `livewire-upload-finish` -> `uploading = false`，`progress = 100`
  - `livewire-upload-error` -> `uploading = false`，展示 `ui::ui.upload_error_failed`
  - `livewire-upload-cancel` -> `uploading = false`，`progress = 0`
- **通过 `DataTransfer` 同步原生 `input.files`**：拖拽投放、多文件追加、单条移除（`remove(idx)`）或清空（`clear()`）时，Alpine 使用现代浏览器原生 `DataTransfer` API 重建 `input.files`，并通过 `_syncingInput` 标志位避免重入循环，再按需派发原生 `change` 事件以驱动 Livewire 同步上传。

### 客户端校验与状态流转
1. **文件进入（`onInputChange` / `onDrop`）**：
   - 逐个执行 `matchesAccept`（支持 `*/*`、`.ext`、`type/*` 与精确 MIME）及 `file.size <= maxSize` 校验；不通过的文件记录首条拒绝文案。
   - 若本批次无任何通过文件且由 `<input>` 触发，调用 `event.stopImmediatePropagation()` 阻断 Livewire 发起无效上传，并回写原有合法文件列表至 `input.files`。
   - **单选模式**：新文件替换旧文件，立即 `URL.revokeObjectURL()` 释放旧预览链接。
   - **多选模式**：在现有 `files` 后追加，达到 `maxFiles` 上限时截断并记录超限提示。
2. **拖拽态保护**：使用 `dragDepth` 计数器解决子元素 `dragenter`/`dragleave` 抖动，并在拖拽开始时于 `window` 绑定一次性的 `dragend` / `drop` 兜底重置（离开或释放后立即解绑）。
3. **问卷分步校验联动**：通过 `bindStepValidation` 注册校验器；判定非空（`_hasAnyFile()`）时同时认可当前待传 `files` 与 `file-upload-existing` 插槽内已渲染的 `[data-slot="attachment"]`。
4. **生命周期清理（`destroy()`）**：解绑 `window` 拖拽重置监听、遍历调用 `URL.revokeObjectURL()` 释放所有预览内存、销毁分步校验器。

### 状态属性（State Attribute）
- `data-dragging`：拖拽悬停在投放区时挂载。
- `data-uploading`：Livewire 文件上传进行中时挂载。
- `data-has-files`：当前待上传队列 `files.length > 0` 时挂载。
- `data-disabled` / `data-invalid` / `data-required`：由 **Field Context** 或宿主属性注入。

### 对外事件清单
- 组件本身不派发额外自定义事件；依赖内部原生 `<input type="file">` 的 `change` 事件（冒泡）与 Livewire 原生 `livewire-upload-*` 事件。

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 默认拖拽区（`role="button"`） | `Enter` / `Space` | 阻止默认行为并触发 `openPicker()` 打开系统文件选择框 |
| 待上传列表单条移除按钮 / 清空按钮 | `Enter` / `Space` | 触发对应 `remove(idx)` 或 `clear()` |

### ARIA 与焦点契约
- 默认拖拽区声明 `role="button"`、`tabindex="0"`（禁用态为 `"-1"`），完整关联 `aria-labelledby`/`aria-label`、`aria-describedby`、`aria-required`、`aria-invalid` 与 `aria-disabled`。
- 隐藏 `<input type="file">` 带有 `tabindex="-1"` 与 `id="{{ $fieldId }}"`，点击 `<x-ui::field.label>` 可直接触发文件选择。
- 进度条声明 `role="progressbar"`、`aria-valuemin="0"`、`aria-valuemax="100"` 与动态 `aria-valuenow`。
- 客户端错误提示容器声明 `role="alert"`，校验失败时立即向屏幕阅读器播报。Blade 从当前语言文件读取 `upload_error_type`、`upload_error_size`、`upload_error_max_files` 与 `upload_error_failed`。Alpine 在校验时填入文件名 `:name` 和上限 `:max`。覆写翻译时应保留相应占位符。

### 禁用态与边界场景
- 禁用态下隐藏 `<input>` 置 `disabled`，拖拽区挂 `data-disabled` 且 CSS 禁止指针交互，JS 层 `openPicker`/`onDrag*`/`onDrop`/`remove`/`clear` 全部短路返回。
- 单条上传项根据 MIME / 扩展名自动识别 `image` / `video` / `audio` / `pdf` / `file` 五类图标；图片在 `preview="true"` 时优先展示缩略图。
- 单条文件大小格式化采用 1024 二进制进制（`B` / `KB` / `MB` / `GB`，保留至多 1 位小数）。

---

## 6. 样式与主题契约

- 全部样式位于 `@layer components`，零类名选择器。
- 关键 **Slot**：`file-upload`、`file-upload-dropzone`、`file-upload-icon`、`file-upload-copy`、`file-upload-label`、`file-upload-hint`、`file-upload-progress`、`file-upload-progress-meta`、`file-upload-error`、`file-upload-existing`、`file-upload-list`、`file-upload-file-icon`、`file-upload-footer`，同时复用 `attachment*` 与 `progress*` 的通用样式契约。
- 关键 **Theme Token**：
  - 表面与边框：`--background-color-surface`、`--background-color-muted-subtle`、`--background-color-muted`、`--border-color-strong`、`--border-color-emphasis`、`--radius-xl`、`--radius-lg`
  - 拖拽高亮：`--color-primary`、`--background-color-primary-soft`、`--background-color-primary-soft-hover`、`--text-color-primary`
  - 校验与焦点：`--color-focus`、`--ring-color-focus`、`--color-danger`、`--text-color-danger`、`--ring-color-invalid`
  - 排版与动效：`--text-sm`、`--text-xs`、`--transition-duration-fast`、`--ease-ui`

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **Livewire 原生桥接**：`wire:model*` 直接落在 `<input type="file">`，进度条与错误态原生响应 `livewire-upload-*` 事件。
- [ ] **客户端前置防线**：支持 `accept`、`maxSize`（含 `MB`/`KB` 单位解析）与 `maxFiles`，全量拦截时阻断 Livewire 发起无效上传。
- [ ] **历史附件组合**：通过默认插槽（`file-upload-existing`）承载宿主已存 `<x-ui::attachment>`，并与分步必填校验打通。
- [ ] **内存安全**：预览 `ObjectURL` 在替换、移除、清空与组件销毁时均执行 `URL.revokeObjectURL()`。

### 需要重点确认的潜在疑问 / 边界行为
1. **`remove()` / `clear()` 对 Livewire 服务端临时文件的同步边界**：
   - **当前实现**：调用 `remove(idx)` 或 `clear()` 会通过 `DataTransfer` 重建 `input.files` 并派发原生 `change` 事件。在多文件场景下，移除某一条会触发 Livewire 重新上传剩余全部文件；而清空为空列表时，Livewire 对空 `input.files` 的 `change` 通常不会自动清空服务端已赋值的 `TemporaryUploadedFile` 属性。
   - **待确认**：是否需要暴露对外事件（如 `file-removed` / `files-cleared`）以便宿主在 Livewire 中同步调用 `removeUpload()` 或 `$set` 清空属性？
2. **自定义 `x-slot:trigger` 缺少无障碍与键盘属性**：
   - **当前实现**：传入命名插槽 `trigger` 时，外层 `file-upload-dropzone` 仅挂载 `data-custom-trigger`、点击和拖拽事件，未输出 `aria-invalid`、`aria-describedby`、`aria-required` 或键盘 `Enter`/`Space` 处理；且点击内部任意元素都会冒泡触发 `openPicker()`。
   - **待确认**：自定义 `trigger` 插槽是否预期宿主内部总是放置 `<x-ui::button>`（自带键盘激活），还是需要同步透传表单 ARIA 状态？
3. **同批次多文件校验失败时仅展示首条错误**：
   - **当前实现**：`addFiles()` 收集所有拒绝原因到 `rejected` 数组，但仅将 `rejected[0]` 写入 `errorMessage`。
   - **待确认**：单条摘要提示是否足够，还是需要展示完整被拒列表或计数提示？
4. **单文件时隐藏底部“清空全部”按钮**：
   - **当前实现**：`file-upload-footer` 的显示条件为 `x-show="files.length > 1"`，只有选中 ≥ 2 个文件时才显示“清空全部”，单个文件依赖行尾 `×` 按钮移除。
   - **待确认**：是否符合预期的 `clearable` 行为？
