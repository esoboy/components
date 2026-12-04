@blaze(fold: true)
@php
    $userClick = $attributes->get('x-on:click');
    $clickExpr = is_string($userClick) && trim($userClick) !== '' ? trim($userClick).'; hide(true)' : 'hide(true)';
@endphp
<div {{ $attributes->except(['x-on:click'])->merge(['data-slot' => 'popover-close', 'x-on:click' => $clickExpr]) }}>{{ $slot }}</div>
