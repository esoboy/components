@blaze(fold: true)
@props([
    'href' => null,
    'status' => null,
    'disabled' => false,
    'inset' => false,
    'keepOpen' => false,
])
@php
    $tag = $href !== null ? 'a' : 'button';
    $userClick = $attributes->get('x-on:click');
    $selectCall = 'selectItem('.($keepOpen ? 'true' : 'false').', $event)';
    $clickExpr = is_string($userClick) && trim($userClick) !== ''
        ? 'if (!$el.hasAttribute(\'data-disabled\')) { '.trim($userClick).'; '.$selectCall.'; }'
        : $selectCall;
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'menu-item',
        status: $status,
        disabled: (bool) $disabled,
        extra: [
            'role' => 'menuitem',
            'tabindex' => '-1',
            'data-inset' => $inset ? true : null,
            'href' => $tag === 'a' && ! $disabled ? $href : null,
            'type' => $tag === 'button' ? 'button' : null,
            'disabled' => $tag === 'button' && $disabled ? true : null,
            'aria-disabled' => $disabled ? 'true' : null,
            'x-on:click' => $clickExpr,
        ],
    );
@endphp
<{{ $tag }} {{ $attributes->except(['x-on:click'])->merge($meta) }}>{{ $slot }}</{{ $tag }}>
