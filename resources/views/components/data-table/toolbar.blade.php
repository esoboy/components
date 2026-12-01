@blaze
<div {{ $attributes->merge(['data-slot' => 'data-table-toolbar']) }}>
    @isset($start)
        <div data-slot="data-table-toolbar-start">{{ $start }}</div>
    @endisset
    {{ $slot }}
    @isset($end)
        <div data-slot="data-table-toolbar-end">{{ $end }}</div>
    @endisset
</div>
