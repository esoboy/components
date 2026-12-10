@blaze(fold: true, unsafe: ['attributes'])
@props([
    'href' => null,
    'status' => null,
    'disabled' => false,
    'inset' => false,
    'keepOpen' => false,
])
@php
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $isInset = \Esoboy\Ui\Support\UiAttributes::resolveBool($inset);
    $isKeepOpen = \Esoboy\Ui\Support\UiAttributes::resolveBool($keepOpen);
    $tag = $href !== null ? 'a' : 'button';
    $selectCall = 'selectItem('.($isKeepOpen ? 'true' : 'false').', $event)';
    $hasCallerClick = (is_string($attributes->get('x-on:click')) && trim($attributes->get('x-on:click')) !== '')
        || (is_string($attributes->get('@click')) && trim($attributes->get('@click')) !== '');
    $composed = \Esoboy\Ui\Support\UiAttributes::composeClick($attributes, $selectCall, guardDisabled: $hasCallerClick);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'menu-item',
        status: $status,
        disabled: $isDisabled,
        extra: [
            'role' => 'menuitem',
            'tabindex' => '-1',
            'data-inset' => $isInset ? true : null,
            'href' => $tag === 'a' && ! $isDisabled ? $href : null,
            'type' => $tag === 'button' ? 'button' : null,
            'disabled' => $tag === 'button' && $isDisabled ? true : null,
            'aria-disabled' => $isDisabled ? 'true' : null,
        ],
    );
@endphp
<{{ $tag }} {{ $composed->merge($meta) }}>{{ $slot }}</{{ $tag }}>
