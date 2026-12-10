@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'dropdown-menu-sub', 'x-data' => 'uiMenu()']) }}>{{ $slot }}</div>
