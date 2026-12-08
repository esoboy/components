@blaze
@props([
    'step' => 1,
    'state' => null,
    'icon' => null,
    'href' => null,
])
@aware([
    'current' => 1,
])
@php
    $stepNum = (int) $step;
    $currentNum = (int) $current;
    $resolvedState = $state;
    if (! in_array($resolvedState, ['complete', 'current', 'error', 'upcoming'], true)) {
        $resolvedState = match (true) {
            $stepNum < $currentNum => 'complete',
            $stepNum === $currentNum => 'current',
            default => 'upcoming',
        };
    }
    $stateLabel = match ($resolvedState) {
        'complete' => __('ui::ui.step_complete'),
        'current' => __('ui::ui.step_current'),
        'error' => __('ui::ui.step_error'),
        default => __('ui::ui.step_upcoming'),
    };
    $hasClick = $attributes->whereStartsWith('wire:click')->isNotEmpty()
        || $attributes->whereStartsWith('x-on:click')->isNotEmpty()
        || $attributes->whereStartsWith('@click')->isNotEmpty();
    $tag = $href !== null ? 'a' : 'div';
    $triggerExtra = ['data-slot' => 'steps-trigger'];
    if ($href !== null) {
        $triggerExtra['href'] = $href;
    } elseif ($hasClick) {
        $triggerExtra['role'] = 'button';
        $triggerExtra['tabindex'] = '0';
        $triggerExtra['x-on:keydown.enter.prevent'] = 'if ($event.target === $el) $el.click()';
        $triggerExtra['x-on:keydown.space.prevent'] = 'if ($event.target === $el) $el.click()';
    }
    $itemAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'data-slot' => 'steps-item',
        'data-state' => $resolvedState,
        'aria-current' => $resolvedState === 'current' ? 'step' : null,
    ]);
@endphp
<li {{ $itemAttrs }}>
    <{{ $tag }} {{ $attributes->merge($triggerExtra) }}>
        <span data-slot="steps-indicator" aria-label="{{ $stateLabel }}">
            <?php if ($icon): ?>
                <x-ui::icon :name="$icon" size="xs" />
            <?php elseif ($resolvedState === 'complete'): ?>
                <x-ui::icon name="check" size="xs" />
            <?php elseif ($resolvedState === 'error'): ?>
                <x-ui::icon name="x" size="xs" />
            <?php else: ?>
                {{ $stepNum }}
            <?php endif; ?>
        </span>
        <span data-slot="steps-body">{{ $slot }}</span>
    </{{ $tag }}>
</li>
