@blaze(fold: true)
<tbody x-ref="tbody" {{ $attributes->merge(['data-slot' => 'table-body']) }}>{{ $slot }}</tbody>
