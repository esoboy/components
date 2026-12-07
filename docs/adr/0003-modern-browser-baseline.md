# 现代浏览器基线与原生 Web 平台优先

本组件库确立与 Tailwind CSS v4 对齐的 **Modern Browser Baseline**，不做任何老旧浏览器兼容，也不引入 Polyfill 或降级回退代码。凡是现代浏览器已原生提供的平台能力——包括 `<dialog>` Top Layer、Popover API、`@layer`、CSS Nesting、`:has()`、`color-mix()`、`@starting-style`、`transition-behavior: allow-discrete` 与 CSS `scroll-snap`——一律优先使用原生方案替代 JavaScript 模拟。

## Considered Options

- **兼容旧版浏览器并提供 JS 降级**：需要维护额外的定位、遮罩、动画状态机与 CSS 降级代码，抵消了 Tailwind CSS v4 与现代浏览器带来的简洁性红利。

## Consequences

- 弹层、模态框、过渡动效与父子状态联动大幅减少 Alpine.js 状态代码，交互更接近浏览器原生体验。
- 未来审查与贡献代码时，若发现为兼容旧版浏览器而引入的冗余 hack 或 Polyfill，应直接拒绝。
