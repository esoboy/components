@blaze(fold: true)
@props([
    'rows' => 5,
    'columns' => 4,
    'selectable' => false,
])
@php
    $rowCount = max(1, (int) $rows);
    $colCount = max(1, (int) $columns);
    $hasSelect = \Esoboy\Ui\Support\UiAttributes::resolveBool($selectable);
@endphp
<?php for ($r = 0; $r < $rowCount; $r++): ?>
    <tr {{ $attributes->merge(['data-slot' => 'data-table-row', 'data-skeleton' => true]) }} aria-hidden="true">
        <?php if ($hasSelect): ?>
            <td data-slot="data-table-cell" data-column-select>
                <x-ui::skeleton data-table-skeleton="box" />
            </td>
        <?php endif; ?>
        <?php for ($c = 0; $c < $colCount; $c++): ?>
            <td data-slot="data-table-cell">
                <x-ui::skeleton data-table-skeleton="line" />
            </td>
        <?php endfor; ?>
    </tr>
<?php endfor; ?>
