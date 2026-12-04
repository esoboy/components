@blaze(fold: true)
@php
    $userClick = $attributes->get('x-on:click');
    $clickExpr = is_string($userClick) && trim($userClick) !== '' ? trim($userClick).'; hide()' : 'hide()';
@endphp
<div {{ $attributes->except(['x-on:click'])->merge(['data-slot' => 'alert-dialog-cancel', 'x-on:click' => $clickExpr]) }}>{{ $slot }}</div>
