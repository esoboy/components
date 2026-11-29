@blaze(fold: true)
<div {{ $attributes->merge(['data-slot' => 'timeline-indicator']) }}>
    @if ($slot->isEmpty())
        <span data-slot="timeline-dot"></span>
    @else
        {{ $slot }}
    @endif
</div>
