@blaze(fold: true, unsafe: ['slot'])
@php
    $hasSlot = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
@endphp
<div {{ $attributes->merge(['data-slot' => 'timeline-indicator']) }}>{{ $hasSlot ? $slot : new \Illuminate\Support\HtmlString('<span data-slot="timeline-dot"></span>') }}</div>
