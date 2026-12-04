@blaze
@props([
    'items' => [],
    'src' => null,
    'alt' => '',
    'type' => null,
])
@php
    $detectMediaType = static function (string $url, mixed $explicit = null): string {
        if (is_string($explicit) && $explicit !== '') {
            $normalized = strtolower(trim($explicit));
            if ($normalized === 'video' || str_starts_with($normalized, 'video/')) {
                return 'video';
            }
            if ($normalized === 'audio' || str_starts_with($normalized, 'audio/')) {
                return 'audio';
            }
            if ($normalized === 'image' || str_starts_with($normalized, 'image/')) {
                return 'image';
            }
        }

        if (preg_match('/^data:(video|audio|image)\//i', trim($url), $matches) === 1) {
            return strtolower($matches[1]);
        }

        $path = parse_url($url, PHP_URL_PATH);
        $ext = is_string($path) ? strtolower(pathinfo($path, PATHINFO_EXTENSION)) : '';

        return match (true) {
            in_array($ext, ['mp4', 'webm', 'mov', 'ogv', 'm4v'], true) => 'video',
            in_array($ext, ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'], true) => 'audio',
            default => 'image',
        };
    };

    $resolvedItems = [];
    if ($src !== null && (string) $src !== '') {
        $srcStr = (string) $src;
        $resolvedItems[] = [
            'src' => $srcStr,
            'alt' => (string) $alt,
            'type' => $detectMediaType($srcStr, $type),
        ];
    }
    foreach ($items as $item) {
        if (is_string($item) && $item !== '') {
            $resolvedItems[] = [
                'src' => $item,
                'alt' => '',
                'type' => $detectMediaType($item),
            ];
        } elseif (is_array($item) || is_object($item)) {
            $rawSrc = data_get($item, 'src');
            if ((is_string($rawSrc) || is_int($rawSrc)) && (string) $rawSrc !== '') {
                $itemSrc = (string) $rawSrc;
                $rawAlt = data_get($item, 'alt', '');
                $resolvedItems[] = [
                    'src' => $itemSrc,
                    'alt' => is_scalar($rawAlt) ? (string) $rawAlt : '',
                    'type' => $detectMediaType($itemSrc, data_get($item, 'type')),
                ];
            }
        }
    }
    $itemCount = count($resolvedItems);
    $config = \Illuminate\Support\Js::from(['count' => $itemCount]);
@endphp
<div
    x-data="uiMediaPreview({{ $config }})"
    {{ $attributes->merge(['data-slot' => 'media-preview']) }}
>
    {{ $slot }}

    <dialog
        x-ref="panel"
        x-trap="open"
        wire:ignore.self
        aria-modal="true"
        aria-label="{{ __('ui::ui.preview') }}"
        data-slot="media-preview-dialog"
        x-on:click="onBackdropClick($event)"
        x-on:cancel="onCancel($event)"
        x-on:close="onNativeClose()"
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
                @if ($itemCount > 1)
                    <button type="button" data-slot="media-preview-btn" x-on:click="prev()" aria-label="{{ __('ui::ui.previous') }}">
                        <x-ui::icon name="chevron-left" size="sm" />
                    </button>
                    <button type="button" data-slot="media-preview-btn" x-on:click="next()" aria-label="{{ __('ui::ui.next') }}">
                        <x-ui::icon name="chevron-right" size="sm" />
                    </button>
                @endif
                <button type="button" data-slot="media-preview-btn" x-on:click="close()" aria-label="{{ __('ui::ui.close') }}">
                    <x-ui::icon name="x" size="sm" />
                </button>
            </div>
        </div>
        <div x-ref="stage" data-slot="media-preview-stage">
            @foreach ($resolvedItems as $i => $item)
                @if ($item['type'] === 'video')
                    <video
                        wire:key="media-preview-{{ $i }}-video"
                        data-slot="media-preview-media"
                        data-media-type="video"
                        data-media-index="{{ $i }}"
                        src="{{ $item['src'] }}"
                        preload="none"
                        controls
                        @if ($i !== 0) hidden @endif
                        x-bind:hidden="index !== {{ $i }}"
                    ></video>
                @elseif ($item['type'] === 'audio')
                    <audio
                        wire:key="media-preview-{{ $i }}-audio"
                        data-slot="media-preview-media"
                        data-media-type="audio"
                        data-media-index="{{ $i }}"
                        src="{{ $item['src'] }}"
                        preload="none"
                        controls
                        @if ($i !== 0) hidden @endif
                        x-bind:hidden="index !== {{ $i }}"
                    ></audio>
                @else
                    <img
                        wire:key="media-preview-{{ $i }}-image"
                        data-slot="media-preview-media"
                        data-media-type="image"
                        data-media-index="{{ $i }}"
                        src="{{ $item['src'] }}"
                        alt="{{ $item['alt'] }}"
                        loading="lazy"
                        decoding="async"
                        @if ($i !== 0) hidden @endif
                        x-bind:hidden="index !== {{ $i }}"
                        x-bind:style="index === {{ $i }} ? transformStyle : { transform: '' }"
                    />
                @endif
            @endforeach
        </div>
    </dialog>
</div>
