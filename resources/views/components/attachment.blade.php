@blaze
@props([
    'name' => '',
    'fileSize' => null,
    'type' => null,
    'thumbnail' => null,
    'href' => null,
    'status' => null,
    'icon' => null,
])
@php
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $resolvedIcon = $icon ?? match (true) {
        is_string($type) && str_starts_with($type, 'image/') => 'image',
        is_string($type) && str_starts_with($type, 'video/') => 'film',
        is_string($type) && str_starts_with($type, 'audio/') => 'music',
        is_string($type) && str_contains($type, 'pdf') => 'file-text',
        default => 'paperclip',
    };
    $formattedSize = null;
    if (is_numeric($fileSize)) {
        $bytes = (float) $fileSize;
        $formattedSize = match (true) {
            $bytes >= 1_048_576 => number_format($bytes / 1_048_576, 1) . ' MB',
            $bytes >= 1_024 => number_format($bytes / 1_024, 1) . ' KB',
            default => ((int) $bytes) . ' B',
        };
    } elseif (is_string($fileSize) && $fileSize !== '') {
        $formattedSize = $fileSize;
    }
    $meta = array_filter([
        'data-slot' => 'attachment',
        'data-status' => $statusValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<div {{ $attributes->merge($meta) }}>
    <div data-slot="attachment-thumb">
        @if ($thumbnail !== null)
            <img src="{{ $thumbnail }}" alt="{{ $name }}" />
        @else
            <x-ui::icon :name="$resolvedIcon" size="sm" />
        @endif
    </div>
    <div data-slot="attachment-body">
        <div data-slot="attachment-name">{{ $name }}</div>
        @if ($formattedSize !== null || $type !== null)
            <div data-slot="attachment-meta">{{ implode(' · ', array_filter([$formattedSize, $type])) }}</div>
        @endif
    </div>
    @if ($href !== null || ! $slot->isEmpty())
        <div data-slot="attachment-actions">
            @if ($href !== null)
                <x-ui::button variant="ghost" size="icon-xs" :href="$href" :aria-label="__('ui::ui.download')">
                    <x-ui::icon name="download" size="xs" />
                </x-ui::button>
            @endif
            {{ $slot }}
        </div>
    @endif
</div>
