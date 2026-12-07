@blaze
<dialog
    x-ref="panel"
    x-trap="open"
    wire:ignore.self
    aria-modal="true"
    aria-label="{{ __('ui::ui.preview') }}"
    x-on:click="onBackdropClick($event)"
    x-on:cancel="onCancel($event)"
    x-on:close="onNativeClose()"
    {{ $attributes->merge(['data-slot' => 'media-preview-dialog']) }}
>
    <div data-slot="media-preview-toolbar">
        <span data-slot="media-preview-counter" x-text="count ? `${index + 1} / ${count}` : ''"></span>
        <div data-slot="media-preview-controls">
            <button type="button" data-slot="media-preview-btn" x-bind:hidden="!isImage" x-on:click="zoomOut()" aria-label="{{ __('ui::ui.zoom_out') }}">
                <x-ui::icon name="zoom-out" size="sm" />
            </button>
            <button type="button" data-slot="media-preview-btn" x-bind:hidden="!isImage" x-on:click="zoomIn()" aria-label="{{ __('ui::ui.zoom_in') }}">
                <x-ui::icon name="zoom-in" size="sm" />
            </button>
            <button type="button" data-slot="media-preview-btn" x-bind:hidden="!isImage" x-on:click="rotateRight()" aria-label="{{ __('ui::ui.rotate') }}">
                <x-ui::icon name="rotate-cw" size="sm" />
            </button>
            <button type="button" data-slot="media-preview-btn" x-bind:hidden="count <= 1" x-on:click="prev()" aria-label="{{ __('ui::ui.previous') }}">
                <x-ui::icon name="chevron-left" size="sm" />
            </button>
            <button type="button" data-slot="media-preview-btn" x-bind:hidden="count <= 1" x-on:click="next()" aria-label="{{ __('ui::ui.next') }}">
                <x-ui::icon name="chevron-right" size="sm" />
            </button>
            <button type="button" data-slot="media-preview-btn" x-on:click="close()" aria-label="{{ __('ui::ui.close') }}">
                <x-ui::icon name="x" size="sm" />
            </button>
        </div>
    </div>
    <div x-ref="stage" data-slot="media-preview-stage">{{ $slot }}</div>
</dialog>
