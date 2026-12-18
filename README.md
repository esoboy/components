# Esoboy UI

Composable, zero-class Blade UI components for **Laravel 13**, **Livewire 4**, **Alpine.js**, and **Tailwind CSS v4**.

## Features

- **Blade-first & `@blaze` ready** — Structural DOM rendered in Blade with zero internal Livewire components and zero global config files.
- **Zero-class CSS architecture** — All component styles live in `@layer components` with zero class selectors, zero hardcoded colors outside `theme.css`, and `[data-slot]` / `data-*` state attributes, so host Tailwind utilities override cleanly without `tailwind-merge`.
- **Tailwind CSS v4 `@theme default` tokens** — Pure semantic color, adaptive shadow, and motion tokens using Tailwind v4's scoped color namespaces (`--background-color-*`, `--text-color-*`, `--border-color-*`, `--ring-color-*`, `--color-*`) and native `light-dark()`, while reusing Tailwind's native `--spacing`, `--text-*`, `--radius-*`, and `--container-*` scales directly (with pure `@variant dark` + `scheme-dark` subtree support).
- **Zero-dependency Alpine plugin (`dist/ui.js`)** — Native `<dialog>`, Popover API, native CSS Anchor Positioning (zero JS scroll/resize listeners), Livewire 4 `x-collapse`, on-demand `@assets` lazy chunks (`cropper`, `signature`, `tour`, `editor`), and lightweight step validation for `<x-ui::questionnaire>`.
- **Livewire 4 first-class form controls** — Direct `wire:model*` (including `.live.blur`) / `x-modelable` binding across all controls (including `RadioGroup`, `Toggle`, `ToggleGroup`, `FileUpload`, and `Editor`) with unified `change` events, container-scoped Octane-safe `<x-ui::field>` `FieldContext` inheritance, and automatic Laravel `$errors` invalid state.
- **First-class Laravel integrations** — Direct `paginate()` / `simplePaginate()` / `cursorPaginate()` support in `Pagination` and `DataTable`, Livewire `WithFileUploads` `FileUpload`, Blade-rendered `MediaPreview`, PHP-side `Toast` (Livewire & Session flash), optional `endroid/qr-code` SVG `QrCode`, and on-demand standalone Tiptap `Editor` (`@assets` `data-navigate-once`).
- **Laravel Boost ready** — Ships with `resources/boost/guidelines/core.blade.php` and `resources/boost/skills/esoboy-ui-development/` for AI-assisted development.

## Requirements

- PHP `^8.4`
- Laravel `^13.0`
- Livewire `^4.4`
- Tailwind CSS `^4.0`

## Installation

```bash
composer require esoboy/ui
```

### 1. Import Styles (`resources/css/app.css`)

```css
@import 'tailwindcss';
@import '../../vendor/esoboy/ui/dist/ui.css';

@custom-variant dark (&:where(.dark, .dark *));
```

Customize theme tokens directly in your host `@theme`. All 6 palettes (`primary`, `classic`, `info`, `success`, `warning`, `danger`) use a 4+4 A+B hybrid model powered by native CSS `light-dark()` and `oklab` alpha compositing: overriding the base seed (with a single color or `light-dark(light, dark)`) and optionally `--color-on-*` automatically derives `-hover`, `-active`, `--background-color-*-soft`, `--background-color-*-soft-hover`, `--border-color-*-soft`, and WCAG AA calibrated `--text-color-*` across both light and dark modes (including `scheme-dark` subtrees):

```css
@theme {
    --color-primary: light-dark(oklch(0.55 0.22 262), oklch(0.68 0.18 262));
    --color-on-primary: #ffffff;
    /* Optional: override a single derived role or canvas color */
    /* --background-color-canvas: light-dark(#f7f8fa, #17171a); */
    /* --text-color-primary: light-dark(#854d0e, #fde047); */
}
```

Component sizes map directly to standard Tailwind CSS v4 native scales (no custom size/radius/z-index tokens to memorize):
- **Controls (`xs` / `sm` / `md` / `lg`)**: `h-6` / `h-7` / `h-8` / `h-9`, `px-2` / `px-2.5` / `px-3` / `px-3.5`, `text-xs` (`xs`/`sm`) / `text-sm` (`md`/`lg`), `rounded-md` (`xs`/`sm`) / `rounded-lg` (`md`/`lg`), icons `size-3` / `size-3.5` / `size-4` / `size-4`.
- **Surfaces & Dialogs**: cards/dialogs use `rounded-xl`; dialog sizes `xs..2xl` map to `max-w-xs` / `max-w-sm` / `max-w-md` / `max-w-xl` / `max-w-3xl` / `max-w-5xl`.

### 2. Register Alpine Plugin (`resources/js/app.js`)

```js
import '../../vendor/esoboy/ui/dist/ui.js'
```

`dist/ui.js` automatically registers all `Alpine.data` modules idempotently on `alpine:init` (or on an existing `window.Alpine`).

### 3. Optional: Publish On-Demand Assets, Translations, or Install QR Code Support

Heavy standalone components (`<x-ui::editor>`, `<x-ui::cropper>`, `<x-ui::signature>`, and `<x-ui::tour>`) load their prebuilt assets on demand via Livewire `@assets` (`data-navigate-once`) from the built-in content-hashed immutable package route. Publish the assets to serve them directly from `public/vendor/esoboy/ui/`, or publish the [translations](#localization) to customize the component labels.

```bash
php artisan vendor:publish --tag=ui-assets
php artisan vendor:publish --tag=ui-lang
```

If you have published translations, review your overrides in `lang/vendor/ui/<locale>/ui.php` when upgrading. Keep one `:count` placeholder in `selected_count` to position the selection badge. This replaces `table_selected_prefix` and `table_selected_suffix`. Custom Alpine selection bars can read `selected.length` in place of `selectedCountText`. Use the `hint` prop for custom upload instructions and `rotate_right` for the media preview button. The library no longer reads `upload_hint` or `rotate`.

To use `<x-ui::qr-code>`, install the suggested QR code generator:

```bash
composer require endroid/qr-code
```

## Localization

Blade components use the current Laravel locale. Set it in the host application, for example with `app()->setLocale('zh_TW')`. All 16 locales work without publishing translation files.

| Language | Laravel locale | Language | Laravel locale |
| --- | --- | --- | --- |
| Arabic | `ar` | Indonesian | `id` |
| Bengali | `bn` | Italian | `it` |
| Chinese (Simplified) | `zh_CN` | Japanese | `ja` |
| Chinese (Traditional, Taiwan) | `zh_TW` | Korean | `ko` |
| English | `en` | Malay (Malaysia) | `ms` |
| French | `fr` | Russian | `ru` |
| German | `de` | Spanish | `es` |
| Hindi | `hi` | Vietnamese | `vi` |

The editor bundles its own dictionaries for the same languages. It reads its own `lang` attribute or inherits the nearest ancestor’s language. To keep it in sync with Laravel, set `<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">` in the host layout. For Arabic, use `<html lang="ar" dir="rtl">` to set the page direction.

## Quick Start

### Forms & Validation

```blade
<x-ui::field name="role" required>
    <x-ui::field.label>Role</x-ui::field.label>
    <x-ui::select wire:model="role" clearable>
        <x-ui::select.option value="admin">Administrator</x-ui::select.option>
        <x-ui::select.option value="editor">Editor</x-ui::select.option>
    </x-ui::select>
    <x-ui::field.description>Controls dashboard permissions.</x-ui::field.description>
    <x-ui::field.error />
</x-ui::field>
```

### PHP-Side Toast Notifications

Place `<x-ui::toaster />` once in your layout:

```blade
<x-ui::toaster position="bottom-right" />
```

Trigger, update, or dismiss toasts from Livewire 4 components or HTTP controllers:

```php
use Esoboy\Ui\Support\Toast;

// Inside a Livewire 4 component
$id = Toast::to($this)->loading('Exporting report...', id: 'export');
Toast::to($this)->success('Report ready', id: $id);
Toast::to($this)->dismiss($id);

// Inside a controller before redirect
Toast::success('Settings saved');
return redirect()->route('settings');
```

### DataTable & Laravel Pagination

Pair `<x-ui::data-table>` with Livewire's native `WithPagination` and the optional `Esoboy\Ui\Concerns\WithDataTable` trait (`sortableColumns()` is fail-closed by default; override `syncUrlState(): bool` to opt into URL query-string sync for `sortBy`, `sortDirection`, and `perPage`):

```blade
<x-ui::data-table wire:model="selected" persist="users-table">
    <x-ui::data-table.filters
        collapsible
        default-collapsed
        clearable
        :active-count="$this->activeFilterCount"
        :collapsed-active-count="$this->collapsedFilterCount"
    >
        <x-slot:primary>
            <x-ui::input wire:model.live.debounce.300ms="search" size="sm" placeholder="Search users..." clearable />
        </x-slot:primary>
        <x-slot:toolbar>
            <x-ui::data-table.column-toggle />
        </x-slot:toolbar>
        <x-slot:collapsed>
            <x-ui::select wire:model.live="status" size="sm" placeholder="Status" clearable>
                <x-ui::select.option value="active">Active</x-ui::select.option>
                <x-ui::select.option value="inactive">Inactive</x-ui::select.option>
            </x-ui::select>
        </x-slot:collapsed>
    </x-ui::data-table.filters>

    <x-ui::data-table.table>
        <x-ui::data-table.columns>
            <x-ui::data-table.column-select pin="start" />
            <x-ui::data-table.column name="name" sortable :sorted="$sortBy === 'name'" :direction="$sortDirection" wire:click="sort('name')">Name</x-ui::data-table.column>
            <x-ui::data-table.column name="status" hideable>Status</x-ui::data-table.column>
        </x-ui::data-table.columns>

        <x-ui::data-table.rows>
            @forelse ($this->users as $user)
                <x-ui::data-table.row :key="$user->id" wire:key="user-{{ $user->id }}">
                    <x-ui::data-table.cell-select :value="$user->id" pin="start" />
                    <x-ui::data-table.cell name="name">{{ $user->name }}</x-ui::data-table.cell>
                    <x-ui::data-table.cell name="status">
                        <x-ui::badge :status="$user->active ? 'success' : 'classic'">
                            {{ $user->active ? 'Active' : 'Inactive' }}
                        </x-ui::badge>
                    </x-ui::data-table.cell>
                </x-ui::data-table.row>
            @empty
                <x-ui::data-table.empty>No users found.</x-ui::data-table.empty>
            @endforelse
        </x-ui::data-table.rows>
    </x-ui::data-table.table>

    <x-ui::data-table.selection-bar select-all-action="selectAllMatching" :total="$this->users->total()">
        <x-ui::button size="xs" status="danger" wire:click="deleteSelected">Delete Selected</x-ui::button>
    </x-ui::data-table.selection-bar>

    <x-ui::data-table.footer :paginator="$this->users" livewire>
        <x-ui::data-table.count />
        <x-ui::data-table.page-rows wire:model.live="perPage" :options="$this->perPageOptions()" />
        <x-ui::data-table.pagination jumpable />
    </x-ui::data-table.footer>
</x-ui::data-table>

<x-ui::pagination :paginator="$posts" livewire />
```

### File Upload

```blade
<x-ui::field name="attachments" required>
    <x-ui::field.label>Attachments</x-ui::field.label>
    <x-ui::file-upload wire:model="attachments" multiple accept="image/*,.pdf" max-size="5MB" :max-files="5" />
    <x-ui::field.error />
</x-ui::field>
```

## Design Contract

- **Orthogonal `variant`, `status`, and `state`**: `variant` is semantically named per component function with consistent naming across peer components (surface controls share `default`/`secondary`/`outline`/`ghost`/`link`, tabs use `default`/`line`, sidebar uses `sidebar`/`floating`/`inset`, etc.) and never encodes status colors; `status` (`classic`, `info`, `success`, `warning`, `danger`) controls semantic color (`Toggle`, `ToggleGroup`, and `Item` do not accept `status`); workflow progression (`Steps.Item`, `Trace`) uses `state` (`data-state`).
- **Unified `size` scale**: Always uses ordered tokens (`xs`, `sm`, `md`, `lg`, etc. — default `md`, with `AlertDialog` and `Sheet` defaulting to `sm`; `ButtonGroup` and `Drawer` do not take `size`; never `default`/`base`/`normal`). File sizes on `<x-ui::attachment>` use `file-size`.
- **Div-based triggers & close wrappers**: All component triggers and overlay close/action wrappers (including `popover.close`) render a `<div>` layout container so the host application controls the inner interactive elements freely without nested `<button>` conflicts.
- **Strict RichText & Editor content formats (safe-by-default Markdown)**: `<x-ui::rich-text>` requires an explicit `input-type="html|markdown"` (for both `:value` and default slot usage), and `<x-ui::editor>` requires explicit `input-type="html|markdown"` and `output-type="html|markdown"` (no `auto` sniffing; missing or invalid values throw). `<x-ui::rich-text input-type="markdown">` strips raw HTML and blocks unsafe links by default (`html_input => 'strip'`, `allow_unsafe_links => false`); pass `allow-html` explicitly when rendering trusted hybrid Markdown (such as `<x-ui::editor>` output). `<x-ui::editor>` blocks dangerous `javascript:` / `vbscript:` / `data:text/html` URLs while preserving relative paths and safe media URLs. `<x-ui::rich-text input-type="html">` outputs host-provided HTML directly, leaving HTML sanitization to the host application.

## License

Released under the [MIT License](LICENSE).
