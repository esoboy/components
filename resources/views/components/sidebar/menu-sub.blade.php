@blaze(fold: true)
<ul {{ $attributes->merge(['data-slot' => 'sidebar-menu-sub']) }}>{{ $slot }}</ul>
