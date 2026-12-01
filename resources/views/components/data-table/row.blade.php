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
    $shouldNavigate = $attributes->has('wire:navigate');

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-row',
        disabled: $isDisabled,
        extra: [
            'data-row-key' => $rowKey,
            'data-clickable' => $resolvedHref !== null && ! $isDisabled ? true : null,
            'tabindex' => $resolvedHref !== null && ! $isDisabled ? '0' : null,
        ],
    );
@endphp
<tr
    @if ($rowKeyJs !== null)
        x-bind:data-selected="isRowSelected({{ $rowKeyJs }}) ? '' : null"
    @endif
    @if ($resolvedHref !== null && ! $isDisabled)
        x-on:click="onRowClick($event, {{ \Illuminate\Support\Js::from($resolvedHref) }}, {{ $shouldNavigate ? 'true' : 'false' }})"
        x-on:keydown.enter="onRowClick($event, {{ \Illuminate\Support\Js::from($resolvedHref) }}, {{ $shouldNavigate ? 'true' : 'false' }})"
    @endif
    {{ $attributes->except(['wire:navigate'])->merge($meta) }}
>{{ $slot }}</tr>
