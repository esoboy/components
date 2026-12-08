@blaze(fold: true, unsafe: ['slot'])
@props([
    'orientation' => 'horizontal',
    'decorative' => true,
])
@php
    $orientation = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $hasContent = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
@endphp
<div
    {{ $attributes->merge([
        'data-slot' => 'separator',
        'data-orientation' => $orientation,
        'data-labeled' => $hasContent ? true : null,
        'role' => $decorative ? 'none' : 'separator',
        'aria-orientation' => ! $decorative && $orientation === 'vertical' ? 'vertical' : null,
    ]) }}
><?php if ($hasContent): ?><span data-slot="separator-content">{{ $slot }}</span><?php endif; ?></div>
