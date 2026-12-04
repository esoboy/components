@blaze(fold: true)
@php
    $userClick = $attributes->get('x-on:click');
    $clickExpr = is_string($userClick) && trim($userClick) !== '' ? trim($userClick).'; show($el, $event)' : 'show($el, $event)';
@endphp
<div {{ $attributes->except(['x-on:click'])->merge(['data-slot' => 'alert-dialog-trigger', 'x-on:click' => $clickExpr]) }}>{{ $slot }}</div>
