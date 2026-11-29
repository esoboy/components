@blaze(fold: true)
<div
    x-ref="viewport"
    x-on:scroll.passive="onScroll()"
    {{ $attributes->merge(['data-slot' => 'carousel-content']) }}
>
    {{ $slot }}
</div>
