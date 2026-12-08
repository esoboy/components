@php
    $columns = [
        ['unit' => 'hour', 'max' => 24, 'step' => $hStep ?? 1, 'ref' => 'hourList', 'label' => __('ui::ui.hour')],
        ['unit' => 'minute', 'max' => 60, 'step' => $mStep ?? 1, 'ref' => 'minuteList', 'label' => __('ui::ui.minute')],
    ];
    if (! empty($enableSeconds)) {
        $columns[] = ['unit' => 'second', 'max' => 60, 'step' => $sStep ?? 1, 'ref' => 'secondList', 'label' => __('ui::ui.second')];
    }
    $method = $pickMethod ?? 'pick';
    $checkHasValue = (bool) ($requireHasValue ?? false);
@endphp
<template x-if="panelMounted">
<div data-slot="time-columns">
    <?php foreach ($columns as $col): ?>
        <div data-slot="time-column" data-unit="{{ $col['unit'] }}">
            <div data-slot="time-column-label">{{ $col['label'] }}</div>
            <div
                x-ref="{{ $col['ref'] }}"
                data-slot="time-column-list"
                role="listbox"
                aria-label="{{ $col['label'] }}"
                x-on:click="const btn = $event.target.closest('[data-slot=&quot;time-option&quot;]'); if (btn) {{ $method }}('{{ $col['unit'] }}', Number(btn.dataset.value))"
            >
                <?php for ($v = 0; $v < $col['max']; $v += $col['step']): ?>
                    @php
                        $padded = str_pad((string) $v, 2, '0', STR_PAD_LEFT);
                        $selectedExpr = $checkHasValue
                            ? "{$col['unit']} === '{$padded}' && hasValue"
                            : "{$col['unit']} === '{$padded}'";
                    @endphp
                    <button
                        type="button"
                        role="option"
                        data-slot="time-option"
                        data-value="{{ $padded }}"
                        x-bind:aria-selected="String({{ $selectedExpr }})"
                        x-bind:data-selected="{{ $selectedExpr }} ? '' : null"
                    >{{ $padded }}</button>
                <?php endfor; ?>
            </div>
        </div>
    <?php endforeach; ?>
</div>
</template>
