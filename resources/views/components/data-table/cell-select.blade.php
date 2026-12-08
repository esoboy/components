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
            'x-on:click' => ! $isDisabled ? "if (\$event.target.tagName !== 'INPUT') toggleRow({$rowValJs}, \$event.shiftKey)" : null,
        ],
    );
    $checkboxAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $isDisabled]);
@endphp
<td {{ $attributes->merge($meta) }}>
    <input
        type="checkbox"
        data-slot="checkbox"
        data-size="sm"
        {{ $checkboxAttrs }}
        x-bind:checked="isRowSelected({{ $rowValJs }})"
        x-on:click="captureShift($event)"
        x-on:change.stop="toggleRow({{ $rowValJs }}, consumeShift())"
        aria-label="{{ $label ?? __('ui::ui.table_select_row', ['id' => $rowVal]) }}"
    />
</td>
