@blaze(fold: true)
<li {{ $attributes->merge(['data-slot' => 'navigation-menu-item', 'x-data' => 'uiPopover({ hoverDelay: 120, closeDelay: 150 })']) }}>{{ $slot }}</li>
