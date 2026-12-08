@blaze
@props([
    'src' => null,
    'alt' => '',
    'type' => null,
])
<div
    x-data="uiMediaPreview()"
    {{ $attributes->merge(['data-slot' => 'media-preview']) }}
>
    {{ $slot }}
    <?php if ($src !== null && (string) $src !== ''): ?>
        <x-ui::media-preview.content>
            <x-ui::media-preview.item :src="$src" :alt="$alt" :type="$type" />
        </x-ui::media-preview.content>
    <?php endif; ?>
</div>
