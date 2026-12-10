@blaze
@props([
    'value' => null,
    'inputType' => null,
    'allowHtml' => false,
    'size' => 'md',
])
@php
    $resolvedInputType = \Esoboy\Ui\Support\RichText::resolveInputType($inputType);
    $allowRawHtml = \Esoboy\Ui\Support\UiAttributes::resolveBool($allowHtml);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'rich-text',
        size: $size,
        defaultSize: 'md',
        allowedSizes: ['sm', 'md', 'lg'],
    );
@endphp
<div {{ $attributes->merge($meta) }}>
    <?php if ($value !== null): ?>
        {{ \Esoboy\Ui\Support\RichText::render($value, $resolvedInputType, $allowRawHtml) }}
    <?php elseif ($resolvedInputType === 'markdown'): ?>
        {{ \Esoboy\Ui\Support\RichText::renderSlot($slot, $allowRawHtml) }}
    <?php else: ?>
        {{ $slot }}
    <?php endif; ?>
</div>
