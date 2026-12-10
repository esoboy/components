@blaze
@props([
    'key' => null,
    'disabled' => false,
    'href' => null,
])
@php
    $rowKey = $key !== null && (string) $key !== '' ? (string) $key : null;
    $rowKeyJs = $rowKey !== null ? \Illuminate\Support\Js::from($rowKey) : null;
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $resolvedHref = is_string($href) && trim($href) !== '' ? trim($href) : null;
    $navigateBag = $attributes->whereStartsWith('wire:navigate');
    $shouldNavigate = $navigateBag->isNotEmpty();
    $navKeys = array_keys($navigateBag->getAttributes());

    $hrefJs = $resolvedHref !== null ? \Illuminate\Support\Js::from($resolvedHref) : null;
    $navJs = $shouldNavigate ? 'true' : 'false';

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-row',
        disabled: $isDisabled,
        extra: [
            'data-row-key' => $rowKey,
            'data-clickable' => $resolvedHref !== null && ! $isDisabled ? true : null,
            'tabindex' => $resolvedHref !== null && ! $isDisabled ? '0' : null,
            'x-bind:data-selected' => $rowKeyJs !== null ? "isRowSelected({$rowKeyJs}) ? '' : null" : null,
            'x-on:click' => $hrefJs !== null && ! $isDisabled ? "onRowClick(\$event, {$hrefJs}, {$navJs})" : null,
            'x-on:keydown.enter' => $hrefJs !== null && ! $isDisabled ? "onRowClick(\$event, {$hrefJs}, {$navJs})" : null,
        ],
    );
@endphp
<tr {{ $attributes->except($navKeys)->merge($meta) }}>{{ $slot }}</tr>
