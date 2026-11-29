@blaze(fold: true)
<ul {{ $attributes->merge(['data-slot' => 'sidebar-menu']) }}>{{ $slot }}</ul>
