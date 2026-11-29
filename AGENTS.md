# Esoboy UI 2.0.0 协作与领域约定

审查、设计或修改本仓库任何代码前，请务必先阅读以下核心文档并严格遵循其中记录的词汇与边界：

1. **领域术语表**：[GLOSSARY.md](GLOSSARY.md) — 统一全库概念命名与禁用词。
2. **项目开发与组件规范**：[docs/CONVENTIONS.md](docs/CONVENTIONS.md) — 目录组织、语言环境与编辑器边界、尺寸刻度、正交属性、Blade / CSS / Alpine 红线与验收标准。
3. **架构决策记录（ADR）**：
   - [0001 Blade 优先渲染、原生 Livewire 4 通信与零依赖 Alpine 边界](docs/adr/0001-blade-livewire-alpine-boundaries.md)
   - [0002 基于 `@layer components`、`data-slot` 与 Tailwind v4 `@theme` 的无类名样式架构](docs/adr/0002-css-layers-data-slots-and-theme.md)
   - [0003 组合式插槽优先与结构化数据组件的明确边界](docs/adr/0003-composable-slots-vs-structured-data.md)
   - [0004 独立 `editor/` 子目录、外部编辑器边界与显式 Tiptap 组合](docs/adr/0004-independent-editor-and-explicit-tiptap.md)
