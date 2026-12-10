@blaze(fold: true, memo: true)
<div {{ $attributes->merge(['data-slot' => 'skeleton', 'aria-hidden' => 'true']) }}>{{ $slot }}</div>
