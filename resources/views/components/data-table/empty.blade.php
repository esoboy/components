@blaze
@props([
    'colspan' => 999,
])
<tr data-slot="data-table-empty-row">
    <td colspan="{{ max(1, (int) $colspan) }}" {{ $attributes->merge(['data-slot' => 'data-table-empty']) }}>
        @if ($slot->isNotEmpty())
            {{ $slot }}
        @else
            {{ __('ui::ui.empty.table') }}
        @endif
    </td>
</tr>
