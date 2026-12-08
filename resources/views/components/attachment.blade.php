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
    $resolvedIcon = $icon ?? match (true) {
        is_string($type) && str_starts_with($type, 'image/') => 'image',
        is_string($type) && str_starts_with($type, 'video/') => 'film',
        is_string($type) && str_starts_with($type, 'audio/') => 'file-music',
        is_string($type) && str_contains($type, 'pdf') => 'file-text',
        default => 'paperclip',
    };
    $formattedSize = null;
    if (is_numeric($fileSize)) {
        $bytes = (float) $fileSize;
        $formattedSize = match (true) {
            $bytes >= 1_048_576 => number_format($bytes / 1_048_576, 1).' MB',
            $bytes >= 1_024 => number_format($bytes / 1_024, 1).' KB',
            default => ((int) $bytes).' B',
        };
    } elseif (is_string($fileSize) && $fileSize !== '') {
        $formattedSize = $fileSize;
    }
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(slot: 'attachment', status: $status);
@endphp
<div {{ $attributes->merge($meta) }}>
    <div data-slot="attachment-thumb">
        <?php if ($thumbnail !== null): ?>
            <img src="{{ $thumbnail }}" alt="{{ $name }}" />
        <?php else: ?>
            <x-ui::icon :name="$resolvedIcon" size="sm" />
        <?php endif; ?>
    </div>
    <div data-slot="attachment-body">
        <div data-slot="attachment-name">{{ $name }}</div>
        <?php if ($formattedSize !== null || $type !== null): ?>
            <div data-slot="attachment-meta">{{ implode(' · ', array_filter([$formattedSize, $type])) }}</div>
        <?php endif; ?>
    </div>
    <?php if ($href !== null || \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot)): ?>
        <div data-slot="attachment-actions">
            <?php if ($href !== null): ?>
                <x-ui::button variant="ghost" size="icon-xs" :href="$href" :aria-label="__('ui::ui.download')">
                    <x-ui::icon name="download" size="xs" />
                </x-ui::button>
            <?php endif; ?>
            {{ $slot }}
        </div>
    <?php endif; ?>
</div>
