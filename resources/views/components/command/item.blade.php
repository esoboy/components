@blaze(fold: true)
@props([
    'value' => '',
    'keywords' => null,
    'href' => null,
    'disabled' => false,
])
@php
    $tag = $href !== null ? 'a' : 'button';
@endphp
<{{ $tag }}
    role="option"
    data-value="{{ (string) $value }}"
    @if ($keywords !== null) data-keywords="{{ $keywords }}" @endif
    @if ($tag === 'button') type="button" @if ($disabled) disabled @endif @else @unless ($disabled) href="{{ $href }}" @endunless @endif
    {{ $attributes->merge(['data-slot' => 'command-item', 'data-disabled' => $disabled ? true : null]) }}
>{{ $slot }}</{{ $tag }}>
