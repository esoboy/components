@blaze(fold: true, memo: true, unsafe: ['slot'])
@props([
    'orientation' => 'horizontal',
    'decorative' => true,
])
@php
    $orientation = $orientation === 'vertical' ? 'vertical' : 'horizontal';
    $isDecorative = \Esoboy\Ui\Support\UiAttributes::resolveBool($decorative);
    $hasContent = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
@endphp
<div
    {{ $attributes->merge([
        'data-slot' => 'separator',
        'data-orientation' => $orientation,
        'data-labeled' => $hasContent ? true : null,
        'role' => $isDecorative ? 'none' : 'separator',
        'aria-orientation' => ! $isDecorative && $orientation === 'vertical' ? 'vertical' : null,
    ]) }}
><?php if ($hasContent): ?><span data-slot="separator-content">{{ $slot }}</span><?php endif; ?></div>
