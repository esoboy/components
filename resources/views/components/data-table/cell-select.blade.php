@blaze
@props([
    'value',
    'disabled' => false,
    'pin' => null,
    'label' => null,
])
@php
    $rowVal = (string) $value;
    $rowValJs = \Illuminate\Support\Js::from($rowVal);
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $resolvedPin = in_array($pin, ['start', 'end'], true) ? $pin : null;

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-cell',
        disabled: $isDisabled,
        extra: [
            'data-column-select' => true,
            'data-selectable-key' => ! $isDisabled ? $rowVal : null,
            'data-pin' => $resolvedPin,
        ],
    );
@endphp
<td
    @if (! $isDisabled)
        x-on:click="if ($event.target.tagName !== 'INPUT') toggleRow({{ $rowValJs }}, $event.shiftKey)"
    @endif
    {{ $attributes->merge($meta) }}
>
    <input
        type="checkbox"
        data-slot="checkbox"
        data-size="sm"
        @if ($isDisabled) disabled @endif
        x-bind:checked="isRowSelected({{ $rowValJs }})"
        x-on:click="captureShift($event)"
        x-on:change.stop="toggleRow({{ $rowValJs }}, consumeShift())"
        aria-label="{{ $label ?? __('ui::ui.table_select_row', ['id' => $rowVal]) }}"
    />
</td>
