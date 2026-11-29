@blaze
@props([
    'placement' => 'start',
    'variant' => 'default',
    'status' => null,
    'loading' => false,
])
@php
    $place = $placement === 'end' ? 'end' : 'start';
    $variantValue = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'secondary', 'outline', 'ghost']);
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $meta = array_filter([
        'data-slot' => 'bubble',
        'data-placement' => $place,
        'data-variant' => $variantValue,
        'data-status' => $statusValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<div {{ $attributes->merge($meta) }}>
    @isset($avatar)
        <div data-slot="bubble-avatar">{{ $avatar }}</div>
    @endisset
    <div data-slot="bubble-body">
        @isset($header)
            <div data-slot="bubble-header">{{ $header }}</div>
        @endisset
        <div data-slot="bubble-content">
            @if ($loading)
                <span data-slot="bubble-typing" role="status" aria-label="{{ __('ui::ui.loading') }}">
                    <span></span><span></span><span></span>
                </span>
            @else
                {{ $slot }}
            @endif
        </div>
        @isset($footer)
            <div data-slot="bubble-footer">{{ $footer }}</div>
        @endisset
    </div>
</div>
