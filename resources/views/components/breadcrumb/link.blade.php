@blaze(fold: true)
@props([
    'href' => null,
])
<a {{ $attributes->merge(['data-slot' => 'breadcrumb-link', 'href' => $href]) }}>{{ $slot }}</a>
