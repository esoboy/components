@blaze(fold: true)
<li {{ $attributes->merge(['data-slot' => 'sidebar-menu-item']) }}>{{ $slot }}</li>
