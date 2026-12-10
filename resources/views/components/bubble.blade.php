@blaze
@props([
    'placement' => 'start',
    'variant' => 'default',
    'status' => null,
    'loading' => false,
])
@php
    $place = $placement === 'end' ? 'end' : 'start';
    $isLoading = \Esoboy\Ui\Support\UiAttributes::resolveBool($loading);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'bubble',
        variant: $variant,
        status: $status,
        defaultVariant: 'default',
        allowedVariants: ['default', 'secondary', 'outline', 'ghost'],
        extra: ['data-placement' => $place],
    );
@endphp
<div {{ $attributes->merge($meta) }}>
    <?php if (isset($avatar) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($avatar)): ?>
        <div data-slot="bubble-avatar">{{ $avatar }}</div>
    <?php endif; ?>
    <div data-slot="bubble-body">
        <?php if (isset($header) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($header)): ?>
            <div data-slot="bubble-header">{{ $header }}</div>
        <?php endif; ?>
        <div data-slot="bubble-content">
            <?php if ($isLoading): ?>
                <span data-slot="bubble-typing" role="status" aria-label="{{ __('ui::ui.loading') }}">
                    <span></span><span></span><span></span>
                </span>
            <?php else: ?>
                {{ $slot }}
            <?php endif; ?>
        </div>
        <?php if (isset($footer) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($footer)): ?>
            <div data-slot="bubble-footer">{{ $footer }}</div>
        <?php endif; ?>
    </div>
</div>
