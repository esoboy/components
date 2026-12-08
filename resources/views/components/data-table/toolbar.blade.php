@blaze
<div {{ $attributes->merge(['data-slot' => 'data-table-toolbar']) }}>
    <?php if (isset($start)): ?>
        <div data-slot="data-table-toolbar-start">{{ $start }}</div>
    <?php endif; ?>
    {{ $slot }}
    <?php if (isset($end)): ?>
        <div data-slot="data-table-toolbar-end">{{ $end }}</div>
    <?php endif; ?>
</div>
