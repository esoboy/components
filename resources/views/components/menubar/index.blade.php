@blaze(fold: true)
<div
    role="menubar"
    x-data="uiMenubar()"
    x-on:keydown="onBarKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'menubar']) }}
>{{ $slot }}</div>
