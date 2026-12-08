# Questionnaire（分步问卷）

| 项目 | 说明 |
| --- | --- |
| 标签 | `<x-ui::questionnaire>`（子组件：`<x-ui::questionnaire.question>`） |
| 分类 | 表单字段与基础输入 |
| 组件形态 | **Composable Component**（分步表单流程容器，非单个 **Livewire Form Control**） |
| `@blaze` 策略 | 根组件：`@blaze`；`.question`：`@blaze(fold: true)` |
| Alpine 模块 | `uiQuestionnaire`（[questionnaire.js](../../assets/js/components/questionnaire.js)），协同 [core/form.js](../../assets/js/core/form.js) |
| 关键源码 | [questionnaire/index.blade.php](../../resources/views/components/questionnaire/index.blade.php) · [questionnaire/question.blade.php](../../resources/views/components/questionnaire/question.blade.php) · [questionnaire.css](../../assets/css/components/questionnaire.css) · [questionnaire.js](../../assets/js/components/questionnaire.js) · [core/form.js](../../assets/js/core/form.js) |
| 相关规范 | [ADR-0001](../adr/0001-four-layer-architecture.md) · [ADR-0002](../adr/0002-livewire-only-form-and-data-flow.md) · [ADR-0006](../adr/0006-composable-slots-first.md) |

---

## 1. 领域定位与边界

### 核心职责
- 提供卡片式分步问卷/多步问答表单容器，将若干 `<x-ui::questionnaire.question>` 按单步分页展示，内置顶部进度条、页码计数、底部“上一步 / 下一步 / 提交”导航栏与行内错误提示条。
- 统筹客户端单步校验协议：在用户点击“下一步”或向前跳步（`goTo`）时，自动依次校验当前及中间步骤内的原生表单控件（`checkValidity()`）与 **Component Library** 复合表单控件（通过 `core/form.js` 注册的 `__uiValidate`）。

### 明确不负责（与宿主应用的边界）
- 不渲染 `<form>` 标签也不执行数据提交：表单标签（`<form wire:submit="save">`）、答案状态存储与最终服务端校验完全由 **Host Application** 持有（遵循 ADR-0001 / ADR-0002）。
- 不接受题目配置数组（`:questions`）：每道题的结构、内部表单控件（`input` / `radio-group` / `select` / `rating` / `slider` / `tags-input` 等）及提交按钮均由宿主通过插槽组合（遵循 ADR-0006）。
- 不内置条件分支跳题引擎：若需要跳步，由宿主调用 Alpine 暴露的 `goTo(idx)` 或在服务端控制渲染。

### 与相邻组件区分
| 组件 | 边界说明 |
| --- | --- |
| `<x-ui::questionnaire>` | 内置单步显隐切换、进度条、上/下一步按钮与分步校验的完整问卷面板 |
| `<x-ui::steps>` | 仅用于展示多步骤进度节点与状态的导航指示器，不托管表单内容区与校验逻辑 |
| `<x-ui::tabs>` | 平行内容页签切换，无线性先后顺序与步骤校验阻断 |

---

## 2. 组合结构与插槽

### 子组件与插槽体系
| 组件 / 插槽 | 渲染元素 | `data-slot` | 职责 |
| --- | --- | --- | --- |
| `<x-ui::questionnaire>` | `<div>` | `questionnaire` | 根卡片容器，挂载 `x-data="uiQuestionnaire(...)"` |
| 顶部进度区（条件渲染） | `<div>` | `questionnaire-header` / `questionnaire-meta` / `progress` / `progress-track` / `progress-indicator` | `showProgress="true"` 时展示进度文案（`ui::ui.questionnaire_progress`）、`index + 1 / total` 计数与进度条 |
| 默认插槽 `{{ $slot }}` | — | — | 承载若干 `<x-ui::questionnaire.question>` 题目分节 |
| `<x-ui::questionnaire.question>` | `<section>` | `questionnaire-question` / `questionnaire-title` / `questionnaire-description` | 单步题目容器，非当前步由 JS 附加 `data-hidden` 隐藏 |
| 错误提示区（内部） | `<div role="alert">` | `questionnaire-error` | 当前步校验失败时展示错误文案（`x-show="Boolean(errorMessage)"`） |
| 底部操作栏（内部） | `<div>` | `questionnaire-footer` | 左侧“上一步”按钮，右侧“下一步”按钮或末步提交区 |
| `x-slot:submit`（可选） | — | — | 覆写最后一步的提交按钮区域；未传时默认渲染 `<x-ui::button type="submit" size="sm">{{ __('ui::ui.submit') }}</x-ui::button>` |

### 典型组合结构
```blade
<form wire:submit="submitSurvey">
    <x-ui::questionnaire>
        <x-ui::questionnaire.question title="基础信息" description="请填写您的联系邮箱">
            <x-ui::field name="email" required>
                <x-ui::field.label>邮箱</x-ui::field.label>
                <x-ui::input type="email" wire:model="email" />
            </x-ui::field>
        </x-ui::questionnaire.question>

        <x-ui::questionnaire.question title="满意度评价">
            <x-ui::field name="score" required>
                <x-ui::field.label>总体评分</x-ui::field.label>
                <x-ui::rating wire:model="score" />
            </x-ui::field>
        </x-ui::questionnaire.question>

        <x-slot:submit>
            <x-ui::button type="submit" size="sm" loading>完成提交</x-ui::button>
        </x-slot:submit>
    </x-ui::questionnaire>
</form>
```

---

## 3. Props 与正交契约

### `<x-ui::questionnaire>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `start` | `int` | `0` | 强转 `(int) $start`；JS 初始化若 `< 0` 或 `>= total` 则回退为 `0` | 初始激活步骤的 0 基索引 |
| `showProgress` | `bool` | `true` | 真值判断是否渲染头部进度区 | 是否显示顶部步骤计数与进度条 |

### `<x-ui::questionnaire.question>` Props 清单

| Prop | 类型 | 默认值 | 校验 / 非法值行为 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `?string` | `null` | 非 `null` 时渲染 `<h3 data-slot="questionnaire-title">` | 题目标题 |
| `description` | `?string` | `null` | 非 `null` 时渲染 `<p data-slot="questionnaire-description">` | 题目补充说明 |

### 正交属性契约
- **`variant`（形态变体）**：**不支持**。
- **`status`（语义状态）**：**不支持**。
- **`size`（尺寸刻度）**：**不支持**（内部导航按钮固定为 `size="sm"`，进度条固定 `data-size="sm"`）。

### `$attributes` 拆分与透传规则
- `<x-ui::questionnaire>` 将全部宿主属性直接透传至根节点 `<div data-slot="questionnaire">`（如 `class`、`x-on:step-change`、`id`、`wire:key`）。
- `<x-ui::questionnaire.question>` 将全部宿主属性直接透传至 `<section data-slot="questionnaire-question">`。

---

## 4. 数据流、状态机与核心交互

### 初始化与步骤同步
- 在 `init()` 的 `$nextTick` 中扫描容器内所有 `[data-slot="questionnaire-question"]`，计算 `total = steps.length`，若初始 `index` 越界则回退 `0`，然后执行 `_syncSteps()`：仅当前 `index` 移除 `data-hidden`，其余步骤统一挂上 `data-hidden`（`display: none`）。
- 计算属性：
  - `progressPercent`：`total <= 0 ? 0 : Math.round(((index + 1) / total) * 100)`
  - `isFirst`：`index <= 0`
  - `isLast`：`total <= 1 || index >= total - 1`

### 双通道分步校验机制（`questionnaire.js` + `core/form.js`）
当执行 `next()` 或向前 `goTo(target)` 时，调用 `_validateStep(stepIndex)` 扫描目标步骤内所有匹配 `[data-required], input, textarea, select` 的元素：
1. **复合控件通道（`el.__uiValidate`）**：
   - 凡调用过 `bindStepValidation` / `attachStepValidation`（[core/form.js](../../assets/js/core/form.js)）的复合表单控件（如 `select`、`combobox`、`slider`、`rating`、`tags-input`、`color-picker` 等），会在其根节点挂载 `element.__uiValidate`。
   - 校验时若 `isRequired() && !isDisabled(element) && isEmpty()`，自动写入 `data-client-invalid`、`data-invalid`、`aria-invalid="true"`，派发冒泡事件 `ui-invalid`（`detail: { message }`），并在处于当前步时将焦点移至 `focusTarget`（缺省查找内部首个可聚焦控件）。当控件值变化变为非空时，`attachStepValidation` 的 `$watch` 自动清除上述客户端无效标记。
   - 若 `__uiValidate()` 返回 `false`，问卷记录 `errorMessage = this.requiredText || ''` 并阻断翻页。
2. **原生控件通道（`el.checkValidity()`）**：
   - 对未挂载 `__uiValidate` 的原生 `input`、`textarea`、`select`（非禁用且非 `type="hidden"`），调用原生 `el.checkValidity()`。
   - 校验失败时，若位于当前步则调用 `el.focus?.()`，设置 `errorMessage = this.requiredText || el.validationMessage || ''` 并阻断翻页。

### 步骤导航与跳步规则
- **`prev()`**：`isFirst` 时忽略；否则清空 `errorMessage`、`index -= 1`、同步显隐并派发 `step-change`（向后回退不触发校验）。
- **`next()`**：`isLast` 时忽略；先执行 `_validateCurrent()`，通过后 `index += 1`、同步显隐并派发 `step-change`。
- **`goTo(idx)`**：将目标钳制至 `[0, total - 1]`；若向前跳转（`target > index`），依次校验 `[index, target - 1]` 区间内的每一步，一旦某中间步失败则立即停靠并聚焦到该失败步骤，并派发 `step-change`；全部通过或向后跳转时清空 `errorMessage`、切换至目标步骤并派发 `step-change`。

### 对外事件清单
| 事件名 | `event.detail` | 触发时机 |
| --- | --- | --- |
| `step-change` | `{ index, total }` | `next()`、`prev()` 或 `goTo()` 导致当前步骤索引实际变化时 |
| `ui-invalid` | `{ message }` | 复合控件通过 `core/form.js` 分步校验失败时从控件冒泡而出 |

---

## 5. 无障碍与边界条件

### 键盘交互表
| 焦点所在区域 | 按键 | 行为 |
| --- | --- | --- |
| 底部按钮（上一步 / 下一步 / 提交） | `Enter` / `Space` | 触发原生按钮动作（翻页或提交表单） |
| 题目内表单控件 | 各控件原生按键 | 遵循各子控件自身键盘契约 |

### ARIA 与焦点管理
- 顶部进度条声明 `role="progressbar"`、`aria-valuemin="0"`、`aria-valuemax="100"` 与动态 `x-bind:aria-valuenow="progressPercent"`。
- 校验失败提示区声明 `role="alert"`，出现错误文案时由屏幕阅读器即时播报；同时自动将焦点移动至当前步首个未通过校验的控件。
- 第一步时“上一步”按钮通过 `x-bind:disabled="isFirst"` 禁用。

### 关键边界场景
- **仅有 1 道题（`total === 1`）**：`isFirst` 与 `isLast` 同时为 `true`，“上一步”置灰禁用，右侧直接显示提交按钮。
- **空问卷（`total === 0`）**：`progressPercent` 为 `0`，页码文本为空字符串，不抛异常。
- **销毁安全**：`destroy()` 置 `destroyed = true`，防止组件在 `$nextTick` 执行前被卸载时操作已脱离文档的节点。

---

## 6. 样式与主题契约

- 根容器 `[data-slot='questionnaire']`：卡片式表面（`padding: 1rem; border-radius: var(--radius-xl); background-color: var(--background-color-surface); box-shadow: var(--ring-color-default); overflow: clip;`）。
- 顶部进度区直接复用 `<x-ui::progress>` 的槽位样式钩子（`data-slot="progress"` / `progress-track` / `progress-indicator`），页码计数启用 `font-variant-numeric: tabular-nums` 防止翻页时数字宽度抖动。
- 非当前步通过 `[data-slot='questionnaire-question'][data-hidden] { display: none; }` 隐藏。
- 底部操作栏 `[data-slot='questionnaire-footer']`：采用负外边距贴合卡片底边，背景 `--background-color-surface-sunken` 与顶部 1px 分隔线 `--border-color-default`，继承底部圆角。
- 错误提示 `[data-slot='questionnaire-error']`：字号 `--text-xs`，颜色 `--text-color-danger`。

---

## 7. 需求核对清单与待确认点

### 已按规范对齐的核心设计（请核对）
- [ ] **与表单提交解耦**：不内置 `<form>`，由宿主外包 `<form wire:submit="...">` 并通过 `x-slot:submit` 定制提交动作。
- [ ] **双通道单步校验**：同时支持原生 HTML5 约束校验（`checkValidity`）与复合控件的 `__uiValidate` 协议（`core/form.js`）。
- [ ] **向前跳步完整性**：`goTo()` 向前跳步时会逐一校验中间步骤，防止跳过未填写的必填题。
- [ ] **零业务状态**：仅管理客户端步骤索引与错误提示，全部问卷答案由宿主 Livewire 组件持有。

### 需要您重点确认的潜在疑问 / 边界行为
1. **最后一步点击“提交”时不会触发 `_validateCurrent()`**：
   - **当前实现**：`next()` 会先执行 `_validateCurrent()`；但最后一步渲染的是 `<x-ui::button type="submit">`（或宿主 `x-slot:submit`），点击后直接触发表单提交，**不会调用复合控件的 `__uiValidate`**。因此最后一步的复合控件（如 `<x-ui::select required>`、`<x-ui::rating required>`）在客户端不会被拦截，只能依赖服务端校验；此外，若前面步骤存在原生 `required` 输入框且处于 `data-hidden`（`display: none`），提交时浏览器原生校验可能因隐藏元素不可聚焦而表现不一致。
   - **待确认**：是否应在问卷容器或提交按钮上增加末步校验拦截，还是明确约定“最终提交由 Livewire 服务端校验兜底（搭配 `<form novalidate wire:submit>`）”？
2. **原生非必填约束校验（如 `type="email"`、`minlength`、`pattern`）错误文案被统一覆盖为“必填”提示**：
   - **当前实现**：`_validateStep()` 中写的是 `this.errorMessage = this.requiredText || el.validationMessage || ''`。由于 `requiredText` 始终是来自 `__('ui::ui.required_value')` 的非空字符串，原生控件因邮箱格式错误或长度不足校验失败时，仍会显示“必填项”文案而不会回退到 `el.validationMessage`。
   - **待确认**：原生控件校验失败时是否应优先展示 `el.validationMessage || this.requiredText`？
3. **动态增删题目（条件题）不会自动重新同步 `total` 与 `data-hidden`**：
   - **当前实现**：`total` 与 `_syncSteps()` 仅在 `init()` 的 `$nextTick` 执行一次。如果宿主在 Livewire 重渲染时通过 `@if` 动态插入或移除 `<x-ui::questionnaire.question>`，`total` 不会更新，且新插入的题目可能没有 `data-hidden` 而与当前题同时显示。
   - **待确认**：是否需要支持条件动态题目（通过 `MutationObserver` 或公开 `refresh()` 方法），还是明确限定为静态题目列表？
4. **顶部内联进度条未适配 RTL 镜像**：
   - **当前实现**：`questionnaire/index.blade.php` 内联渲染的进度指示器写死了 `transform: translateX(-${100 - progressPercent}%)`（未复用 `<x-ui::progress>` 的 RTL 样式逻辑）。
   - **待确认**：是否需要对齐 RTL 方向的进度条位移？
