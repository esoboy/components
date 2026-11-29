@blaze(fold: true)
<nav {{ $attributes->merge(['data-slot' => 'navigation-menu']) }}>{{ $slot }}</nav>
