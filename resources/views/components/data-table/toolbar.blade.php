@blaze(fold: true, unsafe: ['start', 'end'])
<div {{ $attributes->merge(['data-slot' => 'data-table-toolbar']) }}>
    <?php if (isset($start) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($start)): ?>
        <div data-slot="data-table-toolbar-start">{{ $start }}</div>
    <?php endif; ?>
    {{ $slot }}
    <?php if (isset($end) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($end)): ?>
        <div data-slot="data-table-toolbar-end">{{ $end }}</div>
    <?php endif; ?>
</div>
