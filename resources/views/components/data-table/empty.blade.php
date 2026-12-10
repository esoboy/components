@blaze
@props([
    'colspan' => 999,
])
@php
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
    $rowAttrs = $attributes->only(['wire:key'])->merge(['data-slot' => 'data-table-empty-row']);
@endphp
<tr {{ $rowAttrs }}>
    <td colspan="{{ max(1, (int) $colspan) }}" {{ $attributes->except(['wire:key'])->merge(['data-slot' => 'data-table-empty']) }}>{{ $hasSlot ? $slot : __('ui::ui.empty.table') }}</td>
</tr>
