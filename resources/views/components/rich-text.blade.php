@blaze
@props([
    'value' => null,
    'inputType' => null,
    'size' => 'md',
])
@php
    $resolvedInputType = \Esoboy\Ui\Support\RichText::resolveInputType($inputType);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'rich-text',
        size: $size,
        defaultSize: 'md',
        allowedSizes: ['sm', 'md', 'lg'],
    );
@endphp
<div {{ $attributes->merge($meta) }}>
    <?php if ($value !== null): ?>
        {{ \Esoboy\Ui\Support\RichText::render($value, $resolvedInputType) }}
    <?php elseif ($resolvedInputType === 'markdown'): ?>
        {{ \Esoboy\Ui\Support\RichText::renderSlot($slot) }}
    <?php else: ?>
        {{ $slot }}
    <?php endif; ?>
</div>
