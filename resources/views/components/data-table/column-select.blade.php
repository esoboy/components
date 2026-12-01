@blaze
@props([
    'pin' => null,
    'label' => null,
])
@php
    $resolvedPin = in_array($pin, ['start', 'end'], true) ? $pin : null;
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'table-head',
        extra: [
            'data-column-select' => true,
            'data-pin' => $resolvedPin,
        ],
    );
@endphp
<th
    x-on:click="if ($event.target.tagName !== 'INPUT') togglePageSelection()"
    {{ $attributes->merge($meta) }}
>
    <input
        type="checkbox"
        data-slot="checkbox"
        data-size="sm"
        x-bind:checked="allPageSelected"
        x-bind:disabled="pageRowKeys.length === 0"
        x-effect="$el.indeterminate = somePageSelected"
        x-on:change.stop="togglePageSelection()"
        aria-label="{{ $label ?? __('ui::ui.table_select_page') }}"
    />
</th>
