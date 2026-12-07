@blaze
@props([
    'colspan' => 999,
])
@php
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
@endphp
<tr data-slot="data-table-empty-row">
    <td colspan="{{ max(1, (int) $colspan) }}" {{ $attributes->merge(['data-slot' => 'data-table-empty']) }}>{{ $hasSlot ? $slot : __('ui::ui.empty.table') }}</td>
</tr>
