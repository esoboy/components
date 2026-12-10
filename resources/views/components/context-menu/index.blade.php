@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'context-menu', 'x-data' => 'uiMenu()']) }}>{{ $slot }}</div>
