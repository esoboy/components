# Esoboy UI 组件领域文档索引

本目录为 **Component Library** 全部 **92 个顶层组件**（54 个组合式目录组件 + 38 个单文件组件）提供独立的领域规格与需求核对文档。

所有文档严格遵循 [GLOSSARY.md](../../GLOSSARY.md)、[CODING_STANDARDS.md](../../CODING_STANDARDS.md) 与 [docs/adr/](../adr/) 定义的领域术语与架构边界，并基于源码（Blade、PHP 支撑类、Alpine 交互模块与 Tailwind CSS v4 样式源）逐一核验，在每份文档第 7 节列出「需求核对清单与待确认点」。

## 进度总览

- **已完成**：**92 / 92**（全量完成，等待需求核对与拍板）

---

## 1. 基础动作与排版（12）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [button](./button.md) | `<x-ui::button>` | 单文件 | 已完成（待核对） |
| [button-group](./button-group.md) | `<x-ui::button-group>` | 组合式（`index` · `separator` · `text`） | 已完成（待核对） |
| [toggle](./toggle.md) | `<x-ui::toggle>` | 单文件 | 已完成（待核对） |
| [toggle-group](./toggle-group.md) | `<x-ui::toggle-group>` | 组合式（`index` · `item`） | 已完成（待核对） |
| [badge](./badge.md) | `<x-ui::badge>` | 单文件 | 已完成（待核对） |
| [heading](./heading.md) | `<x-ui::heading>` | 单文件 | 已完成（待核对） |
| [text](./text.md) | `<x-ui::text>` | 单文件 | 已完成（待核对） |
| [label](./label.md) | `<x-ui::label>` | 单文件 | 已完成（待核对） |
| [kbd](./kbd.md) | `<x-ui::kbd>` | 组合式（`index` · `group`） | 已完成（待核对） |
| [icon](./icon.md) | `<x-ui::icon>` | 单文件 | 已完成（待核对） |
| [separator](./separator.md) | `<x-ui::separator>` | 单文件 | 已完成（待核对） |
| [marker](./marker.md) | `<x-ui::marker>` | 单文件 | 已完成（待核对） |

## 2. 布局与容器（10）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [card](./card.md) | `<x-ui::card>` | 组合式（`index` · `header` · `title` · `description` · `action` · `content` · `footer`） | 已完成（待核对） |
| [item](./item.md) | `<x-ui::item>` | 组合式（`index` · `group` · `header` · `footer` · `media` · `content` · `title` · `description` · `actions` · `separator`） | 已完成（待核对） |
| [accordion](./accordion.md) | `<x-ui::accordion>` | 组合式（`index` · `item` · `trigger` · `content`） | 已完成（待核对） |
| [collapsible](./collapsible.md) | `<x-ui::collapsible>` | 组合式（`index` · `trigger` · `content`） | 已完成（待核对） |
| [tabs](./tabs.md) | `<x-ui::tabs>` | 组合式（`index` · `list` · `trigger` · `content`） | 已完成（待核对） |
| [resizable](./resizable.md) | `<x-ui::resizable.*>` | 组合式（`group` · `panel` · `handle`） | 已完成（待核对） |
| [scroll-area](./scroll-area.md) | `<x-ui::scroll-area>` | 组合式（`index`） | 已完成（待核对） |
| [sidebar](./sidebar.md) | `<x-ui::sidebar>` | 组合式（19 个子模板） | 已完成（待核对） |
| [carousel](./carousel.md) | `<x-ui::carousel>` | 组合式（`index` · `content` · `item` · `previous` · `next` · `dots`） | 已完成（待核对） |
| [description-list](./description-list.md) | `<x-ui::description-list>` | 组合式（`index` · `item` · `term` · `detail`） | 已完成（待核对） |

## 3. 表单字段与基础输入（15）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [field](./field.md) | `<x-ui::field>` | 组合式（`index` · `set` · `legend` · `group` · `label` · `content` · `description` · `error` · `separator`） | 已完成（待核对） |
| [input](./input.md) | `<x-ui::input>` | 单文件 | 已完成（待核对） |
| [input-group](./input-group.md) | `<x-ui::input-group>` | 组合式（`index` · `input` · `textarea` · `addon` · `button` · `text`） | 已完成（待核对） |
| [textarea](./textarea.md) | `<x-ui::textarea>` | 单文件 | 已完成（待核对） |
| [number-input](./number-input.md) | `<x-ui::number-input>` | 单文件 | 已完成（待核对） |
| [password-input](./password-input.md) | `<x-ui::password-input>` | 单文件 | 已完成（待核对） |
| [input-otp](./input-otp.md) | `<x-ui::input-otp>` | 组合式（`index`） | 已完成（待核对） |
| [checkbox](./checkbox.md) | `<x-ui::checkbox>` | 单文件 | 已完成（待核对） |
| [radio-group](./radio-group.md) | `<x-ui::radio-group>` | 组合式（`index` · `item`） | 已完成（待核对） |
| [switch](./switch.md) | `<x-ui::switch>` | 单文件 | 已完成（待核对） |
| [slider](./slider.md) | `<x-ui::slider>` | 单文件 | 已完成（待核对） |
| [rating](./rating.md) | `<x-ui::rating>` | 单文件 | 已完成（待核对） |
| [tags-input](./tags-input.md) | `<x-ui::tags-input>` | 单文件 | 已完成（待核对） |
| [native-select](./native-select.md) | `<x-ui::native-select>` | 组合式（`index` · `optgroup` · `option`） | 已完成（待核对） |
| [questionnaire](./questionnaire.md) | `<x-ui::questionnaire>` | 组合式（`index` · `question`） | 已完成（待核对） |

## 4. 选择器与日期时间（11）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [select](./select.md) | `<x-ui::select>` | 组合式（`index` · `group` · `label` · `option` · `separator`） | 已完成（待核对） |
| [combobox](./combobox.md) | `<x-ui::combobox>` | 组合式（`index` · `group` · `label` · `option` · `separator`） | 已完成（待核对） |
| [icon-select](./icon-select.md) | `<x-ui::icon-select>` | 组合式（`index` · `option`） | 已完成（待核对） |
| [color-picker](./color-picker.md) | `<x-ui::color-picker>` | 单文件 | 已完成（待核对） |
| [calendar](./calendar.md) | `<x-ui::calendar>` | 组合式（`index` · `footer`） | 已完成（待核对） |
| [date-picker](./date-picker.md) | `<x-ui::date-picker>` | 组合式（`index` · `footer`） | 已完成（待核对） |
| [time-picker](./time-picker.md) | `<x-ui::time-picker>` | 组合式（`index` · `footer`） | 已完成（待核对） |
| [datetime-picker](./datetime-picker.md) | `<x-ui::datetime-picker>` | 组合式（`index` · `footer`） | 已完成（待核对） |
| [cascader](./cascader.md) | `<x-ui::cascader>` | 单文件（结构化数据例外） | 已完成（待核对） |
| [tree-select](./tree-select.md) | `<x-ui::tree-select>` | 单文件（结构化数据例外） | 已完成（待核对） |
| [transfer](./transfer.md) | `<x-ui::transfer>` | 单文件（结构化数据例外） | 已完成（待核对） |

## 5. 富媒体、文件与专业输入（10）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [file-upload](./file-upload.md) | `<x-ui::file-upload>` | 单文件 | 已完成（待核对） |
| [cropper](./cropper.md) | `<x-ui::cropper>` | 单文件 | 已完成（待核对） |
| [signature](./signature.md) | `<x-ui::signature>` | 单文件 | 已完成（待核对） |
| [editor](./editor.md) | `<x-ui::editor>` | 单文件（按需 `@assets`） | 已完成（待核对） |
| [rich-text](./rich-text.md) | `<x-ui::rich-text>` | 单文件 | 已完成（待核对） |
| [mentions](./mentions.md) | `<x-ui::mentions>` | 组合式（`index` · `item`） | 已完成（待核对） |
| [image](./image.md) | `<x-ui::image>` | 单文件 | 已完成（待核对） |
| [media-preview](./media-preview.md) | `<x-ui::media-preview>` | 组合式（`index` · `trigger` · `content` · `item`） | 已完成（待核对） |
| [attachment](./attachment.md) | `<x-ui::attachment>` | 单文件 | 已完成（待核对） |
| [qr-code](./qr-code.md) | `<x-ui::qr-code>` | 单文件 | 已完成（待核对） |

## 6. 数据展示与流程追踪（10）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [table](./table.md) | `<x-ui::table>` | 组合式（`index` · `caption` · `header` · `body` · `footer` · `row` · `head` · `cell`） | 已完成（待核对） |
| [data-table](./data-table.md) | `<x-ui::data-table>` | 组合式（19 个子模板 + `WithDataTable`） | 已完成（待核对） |
| [tree](./tree.md) | `<x-ui::tree>` | 单文件（结构化数据例外） | 已完成（待核对） |
| [avatar](./avatar.md) | `<x-ui::avatar>` | 组合式（`index` · `image` · `fallback` · `badge` · `group` · `group-count`） | 已完成（待核对） |
| [statistic](./statistic.md) | `<x-ui::statistic>` | 单文件 | 已完成（待核对） |
| [code-block](./code-block.md) | `<x-ui::code-block>` | 单文件 | 已完成（待核对） |
| [steps](./steps.md) | `<x-ui::steps>` | 组合式（`index` · `item` · `title` · `description`） | 已完成（待核对） |
| [timeline](./timeline.md) | `<x-ui::timeline>` | 组合式（`index` · `item` · `indicator` · `content` · `time` · `title` · `description`） | 已完成（待核对） |
| [trace](./trace.md) | `<x-ui::trace>` | 组合式（`index` · `step` · `line` · `icon` · `title` · `description` · `collapsible` · `collapsible-trigger` · `collapsible-content`） | 已完成（待核对） |
| [pagination](./pagination.md) | `<x-ui::pagination>` | 组合式（`index` · `content` · `item` · `link` · `previous` · `next` · `ellipsis` · `jump`） | 已完成（待核对） |

## 7. 反馈与状态指示（8）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [alert](./alert.md) | `<x-ui::alert>` | 组合式（`index` · `title` · `description` · `action`） | 已完成（待核对） |
| [progress](./progress.md) | `<x-ui::progress>` | 组合式（`index` · `label` · `value`） | 已完成（待核对） |
| [spinner](./spinner.md) | `<x-ui::spinner>` | 单文件 | 已完成（待核对） |
| [skeleton](./skeleton.md) | `<x-ui::skeleton>` | 单文件 | 已完成（待核对） |
| [empty](./empty.md) | `<x-ui::empty>` | 组合式（`index` · `header` · `media` · `title` · `description` · `content`） | 已完成（待核对） |
| [toast](./toast.md) | `<x-ui::toast>` | 组合式（`index` · `icon` · `content` · `title` · `description` · `action` · `close`） | 已完成（待核对） |
| [toaster](./toaster.md) | `<x-ui::toaster>` | 单文件（配 PHP `Toast` / `ToastDispatcher`） | 已完成（待核对） |
| [tour](./tour.md) | `<x-ui::tour>` | 组合式（`index` · `step`） | 已完成（待核对） |

## 8. 浮层、弹层与导航菜单（13）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [dialog](./dialog.md) | `<x-ui::dialog>` | 组合式（`index` · `trigger` · `content` · `header` · `title` · `description` · `body` · `footer` · `close`） | 已完成（待核对） |
| [alert-dialog](./alert-dialog.md) | `<x-ui::alert-dialog>` | 组合式（`index` · `trigger` · `content` · `header` · `media` · `title` · `description` · `footer` · `action` · `cancel`） | 已完成（待核对） |
| [drawer](./drawer.md) | `<x-ui::drawer>` | 组合式（`index` · `trigger` · `content` · `header` · `title` · `description` · `body` · `footer` · `close`） | 已完成（待核对） |
| [sheet](./sheet.md) | `<x-ui::sheet>` | 组合式（`index` · `trigger` · `content` · `header` · `title` · `description` · `body` · `footer` · `close`） | 已完成（待核对） |
| [popover](./popover.md) | `<x-ui::popover>` | 组合式（`index` · `trigger` · `content` · `header` · `title` · `description` · `close`） | 已完成（待核对） |
| [tooltip](./tooltip.md) | `<x-ui::tooltip>` | 组合式（`index` · `trigger` · `content`） | 已完成（待核对） |
| [hover-card](./hover-card.md) | `<x-ui::hover-card>` | 组合式（`index` · `trigger` · `content`） | 已完成（待核对） |
| [dropdown-menu](./dropdown-menu.md) | `<x-ui::dropdown-menu>` | 组合式（14 个子模板） | 已完成（待核对） |
| [context-menu](./context-menu.md) | `<x-ui::context-menu>` | 组合式（11 个子模板） | 已完成（待核对） |
| [menubar](./menubar.md) | `<x-ui::menubar>` | 组合式（15 个子模板） | 已完成（待核对） |
| [command](./command.md) | `<x-ui::command>` | 组合式（`index` · `input` · `list` · `empty` · `group` · `item` · `separator` · `shortcut`） | 已完成（待核对） |
| [breadcrumb](./breadcrumb.md) | `<x-ui::breadcrumb>` | 组合式（`index` · `list` · `item` · `link` · `page` · `separator` · `ellipsis`） | 已完成（待核对） |
| [navigation-menu](./navigation-menu.md) | `<x-ui::navigation-menu>` | 组合式（`index` · `list` · `item` · `trigger` · `content` · `link`） | 已完成（待核对） |

## 9. AI / 会话消息（3）

| 组件 | 标签 | 形态 | 文档状态 |
| --- | --- | --- | --- |
| [bubble](./bubble.md) | `<x-ui::bubble>` | 单文件 | 已完成（待核对） |
| [message](./message.md) | `<x-ui::message>` | 组合式（`index` · `actions` · `action`） | 已完成（待核对） |
| [message-scroller](./message-scroller.md) | `<x-ui::message-scroller>` | 单文件 | 已完成（待核对） |

---

## 全库跨组件共性待确认汇总

在逐一核验全部 92 个组件源码时，以下跨组件共性问题/设计决策出现频率较高，建议在逐项评审单组件文档时一并拍板：

1. **Prop / 样式脱节与隐藏缺陷**：
   - `input-otp`：`input-otp.css` 已实现 `xs|sm|lg` 尺寸样式，但 `index.blade.php` 未声明 `size` Prop。
   - `field`：`Field.php` 允许 `orientation="responsive"`，但 `field.css` 缺少对应响应规则。
   - `input-group.textarea`：覆写了 `data-slot="input-group-control"` 导致 `textarea` 的 `autogrow` 样式静默失效。
   - `icon`：`@blaze(fold: true, unsafe: ['ariaLabel', 'ariaLabelledby'])` 引用的变量名在模板中不存在（应为 `attributes`）。
   - `drawer`：`drawer.js` 实现了左右拖拽关闭，但模板仅在 `top`/`bottom` 渲染手柄；`sheet` 上下方向默认被 `data-size="sm"` 固定 `22rem` 高度。
   - `progress`：RTL 下确定态内联 `translateX` 未乘以 `--progress-dir`。
2. **自定义 `x-slot:trigger` 与 `picker-trigger` 无障碍透传**：
   - 共用 `partials/picker-trigger.blade.php` 的 8 个选择器（`select`、`icon-select`、`color-picker`、`date-picker`、`time-picker`、`datetime-picker`、`cascader`、`tree-select`）在自定义 `trigger` 槽分支均未代理 `aria-invalid` / `aria-required` / `aria-label` / `aria-labelledby`，且 `fieldId` 落在外层 `<div>`。
3. **Top Layer 与浮层竞态**：
   - `toaster` 使用 `position: fixed; z-index` 而非 `popover="manual"`，在原生 `<dialog>` `showModal()` 打开时会被遮罩层覆盖。
   - `popover`、`dropdown-menu`、`navigation-menu` 存在 `popover="auto"` light-dismiss（`pointerdown`）与触发器 `click` `toggle()` 的先关后开竞态风险。
4. **Livewire Morph 与动态状态同步**：
   - `pagination.jump` 的 `last` 仅在初始化读取，Morph 复用时不会随总页数变化更新；`steps.item` 将 `wire:key` 透传到内层触发器而非 `<li>`；`resizable.panel` / `tour` / `message-scroller-jump` 存在局部 Morph 覆写风险。
5. **布尔 Prop 归一化与非法枚举策略不统一**：
   - 部分组件使用 `UiAttributes::resolveBool()`，另一部分直接使用 `(bool)`（导致字面量 `prop="false"` 被判真）；枚举参数部分抛 `InvalidArgumentException`，部分静默回退默认值。
6. **分步校验（`Questionnaire`）与无障碍补齐空间**：
   - `signature` / `cropper` / `calendar` 的 `focusTarget` 指向不可聚焦或不存在元素；`questionnaire` 末步提交不触发客户端 `_validateCurrent()`；`command` / `cascader` / `tree-select` / `mentions` 的 `role="combobox"` 存在 `aria-controls` / `aria-expanded` 缺口。
