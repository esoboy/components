# Esoboy UI

专为 Laravel 13 与 Livewire 4 打造的现代组件库的通用领域语言，定义组件库、宿主应用、四层技术分工与视觉契约的核心概念。

## 主体与边界

**Host Application（宿主应用）**:
安装并消费 **Component Library** 的 Laravel 13 应用，拥有路由、业务数据、Livewire 状态、主题覆写与最终的样式编译控制权。
_Avoid_: 上游项目、业务端、调用方

**Component Library（组件库）**:
面向 Livewire 4 的无业务状态 UI 资产集合，由 Blade 模板、Tailwind CSS v4 样式源与轻量 Alpine.js 交互模块构成，不包含业务数据访问或内部 Livewire 组件。
_Avoid_: UI 框架、业务组件包

**Modern Browser Baseline（现代浏览器基线）**:
与 Tailwind CSS v4 对齐的现代浏览器支持下限，允许 **Component Library** 直接依赖原生 Web 平台能力而不提供旧版浏览器降级或 Polyfill。
_Avoid_: 兼容模式、降级适配

## 组件形态与数据流

**Composable Component（组合式组件）**:
由父容器与若干子组件通过 Blade 插槽拼接而成的组件，结构与循环完全由 **Host Application** 在模板中声明。
_Avoid_: 配置数组组件、数据驱动快捷组件

**Livewire Form Control（Livewire 表单控件）**:
专为 Livewire 4 双向数据流设计的受控输入组件，直接响应原生 Livewire 数据绑定与校验状态，不承担传统无 JS HTTP 表单提交兼容。
_Avoid_: 双轨表单控件、隐藏域控件

**Field Context（字段上下文）**:
表单字段容器向其内部 **Livewire Form Control** 自动传递标识、校验态、无障碍描述与禁用/必填状态的渲染作用域。
_Avoid_: FormGroup、FormItem、InputWrapper

**Trigger Container（触发器容器）**:
承载交互组件触发或关闭动作的语义外层容器，由 **Host Application** 决定内部放置何种交互元素，避免嵌套 `<button>` 导致的非法 HTML 与焦点冲突。
_Avoid_: 触发按钮壳、内联触发包装器

**Slot（结构槽位）**:
标识组件内部稳定语义部位的公开数据属性钩子，用于在样式层承载默认外观并取代传统组件类名前缀。
_Avoid_: 组件类名、BEM 类名

**State Attribute（状态属性）**:
反映组件实时交互、开合、禁用或校验状态的语义数据属性，仅用于驱动视觉表现与辅助定位。
_Avoid_: 状态类名、`.is-open`、`.is-active`

## 视觉与正交契约

**Theme Token（主题令牌）**:
定义在 Tailwind CSS v4 主题层中的语义化设计变量，统一颜色、尺寸、圆角、阴影与动效，供 **Component Library** 与 **Host Application** 共享与覆写。
_Avoid_: 私有 CSS 变量、皮肤配置

**Variant（形态变体）**:
控制组件视觉形态或结构布局的正交属性，按功能语义命名，不携带语义颜色含义。
_Avoid_: `type`、`destructive`、`danger`、`success`

**Status（语义状态）**:
控制组件语义色板的正交属性，表达信息、成功、警告、危险或中性（如 `classic`）等色板语义，可与 **Variant** 自由组合。
_Avoid_: `color`、`intent`、`error`

**Size Scale（尺寸刻度）**:
全库共享的有序视觉尺寸阶梯，每个组件从中声明自身支持的档位子集，不用于表达非视觉度量。
_Avoid_: `default` 尺寸、`base` 尺寸、`normal` 尺寸
