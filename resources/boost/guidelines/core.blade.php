@verbatim
## Esoboy UI (`esoboy/ui`)

This project uses `esoboy/ui`, a composable, zero-class Blade UI component library for Laravel 13, Livewire 4, Alpine.js, and Tailwind CSS v4 (no `config/ui.php`, no internal Livewire components).

### Usage & Conventions
- Render components with `<x-ui::name>` and sub-parts with `<x-ui::name.part>`.
- Keep `variant`, `status`, and `size` orthogonal: `variant` never carries status colors (`destructive`/`danger`/`error` are forbidden); use `status` (`classic`, `info`, `success`, `warning`, `danger`) for semantic color (`toggle`, `toggle-group`, and `item` do not accept `status`) and `size` (`xs`, `sm`, `md`, `lg`, etc. — default `md`, with `alert-dialog.content`/`sheet.content` defaulting to `sm`; never `default`/`base`/`normal`).
- Override styling directly with Tailwind utility classes on component tags (no `tailwind-merge` needed); package styles and core Alpine plugin are consumed from `vendor/esoboy/ui/dist/ui.css` and `vendor/esoboy/ui/dist/ui.js` (heavy components `editor`, `cropper`, `signature`, and `tour` lazy-load via `@assets` + `UiAssets`).
- Use native Livewire 4 `wire:model*` (including `.live.blur`) bindings inside `<x-ui::field>` for form controls and validation (all composite controls dispatch a unified `change` event); `<x-ui::rich-text input-type="markdown">` strips raw HTML by default (opt into trusted hybrid HTML with `allow-html`); `<x-ui::qr-code>` requires optional `endroid/qr-code`. Activate the `esoboy-ui-development` skill when building or modifying `<x-ui::*>` views, forms, DataTables, Toasts, overlays, or `<x-ui::editor>`.
@endverbatim
