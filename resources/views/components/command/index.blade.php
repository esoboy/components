@blaze(fold: true)
@props([
    'remote' => false,
    'debounce' => 200,
])
<div
    x-data="uiCommand({ remote: {{ $remote ? 'true' : 'false' }}, debounce: {{ (int) $debounce }} })"
    x-on:keydown="onKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'command']) }}
>{{ $slot }}</div>
