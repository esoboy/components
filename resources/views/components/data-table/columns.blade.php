@blaze(fold: true)
<thead x-ref="thead" {{ $attributes->merge(['data-slot' => 'table-header']) }}>
    <tr data-slot="table-row">{{ $slot }}</tr>
</thead>
