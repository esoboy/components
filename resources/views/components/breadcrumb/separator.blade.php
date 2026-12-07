@blaze(fold: true, unsafe: ['slot'])
@php
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
@endphp
<li {{ $attributes->merge(['data-slot' => 'breadcrumb-separator', 'role' => 'presentation', 'aria-hidden' => 'true']) }}>@if ($hasSlot){{ $slot }}@else<x-ui::icon name="chevron-right" size="xs" />@endif</li>
