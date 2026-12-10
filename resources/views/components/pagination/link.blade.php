@blaze(fold: true)
@props([
    'href' => null,
    'active' => false,
    'disabled' => false,
    'navigate' => false,
    'size' => null,
])
@php
    $isActive = \Esoboy\Ui\Support\UiAttributes::resolveBool($active);
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $tag = $href !== null ? 'a' : 'button';
    $attrs = [
        'data-slot' => 'pagination-link',
        'data-active' => $isActive ? true : null,
        'data-disabled' => $isDisabled ? true : null,
        'data-size' => $size !== null ? \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::BUTTON) : null,
        'aria-current' => $isActive ? 'page' : null,
    ];
    if ($tag === 'a') {
        $attrs['href'] = $isDisabled ? null : $href;
        $attrs['aria-disabled'] = $isDisabled ? 'true' : null;
        $attrs['tabindex'] = $isDisabled ? '-1' : null;
        if (\Esoboy\Ui\Support\UiAttributes::resolveBool($navigate) && ! $isDisabled) {
            $attrs['wire:navigate'] = true;
        }
    } else {
        $attrs['type'] = 'button';
        $attrs['disabled'] = $isDisabled;
    }
@endphp
<{{ $tag }} {{ $attributes->merge($attrs) }}>{{ $slot }}</{{ $tag }}>
