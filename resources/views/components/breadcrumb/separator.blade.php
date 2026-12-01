@blaze(fold: true, unsafe: ['slot'])
<li {{ $attributes->merge(['data-slot' => 'breadcrumb-separator', 'role' => 'presentation', 'aria-hidden' => 'true']) }}>@if ($slot->isNotEmpty()){{ $slot }}@else<x-ui::icon name="chevron-right" size="xs" />@endif</li>
