@blaze(fold: true)
@props([
    'value' => '',
    'keywords' => null,
    'href' => null,
    'disabled' => false,
])
@php
    $tag = $href !== null ? 'a' : 'button';
    $itemAttrs = [
        'data-slot' => 'command-item',
        'data-disabled' => $disabled ? true : null,
        'data-keywords' => $keywords !== null ? (string) $keywords : null,
    ];
    if ($tag === 'button') {
        $itemAttrs['type'] = 'button';
        if ($disabled) {
            $itemAttrs['disabled'] = true;
        }
    } elseif ($disabled) {
        $itemAttrs['aria-disabled'] = 'true';
        $itemAttrs['tabindex'] = '-1';
    } else {
        $itemAttrs['href'] = (string) $href;
    }
@endphp
<{{ $tag }}
    role="option"
    data-value="{{ (string) $value }}"
    {{ $attributes->merge($itemAttrs) }}
>{{ $slot }}</{{ $tag }}>
