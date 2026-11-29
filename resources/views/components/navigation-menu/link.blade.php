@blaze(fold: true)
@props([
    'href' => null,
    'active' => false,
])
<a {{ $attributes->merge(['data-slot' => 'navigation-menu-link', 'href' => $href, 'data-active' => $active ? true : null, 'aria-current' => $active ? 'page' : null]) }}>{{ $slot }}</a>
