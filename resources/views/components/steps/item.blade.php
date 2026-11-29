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
    $isInteractive = $href !== null || $attributes->hasAny(['wire:click', 'x-on:click', '@click']);
@endphp
<li
    data-slot="steps-item"
    data-state="{{ $resolvedState }}"
    @if ($resolvedState === 'current') aria-current="step" @endif
>
    @if ($href !== null)
        <a href="{{ $href }}" data-slot="steps-trigger" {{ $attributes }}>
            <span data-slot="steps-indicator" aria-label="{{ $stateLabel }}">
                @if ($icon)
                    <x-ui::icon :name="$icon" size="xs" />
                @elseif ($resolvedState === 'complete')
                    <x-ui::icon name="check" size="xs" />
                @elseif ($resolvedState === 'error')
                    <x-ui::icon name="x" size="xs" />
                @else
                    {{ $stepNum }}
                @endif
            </span>
            <span data-slot="steps-body">{{ $slot }}</span>
        </a>
    @elseif ($isInteractive)
        <div
            role="button"
            tabindex="0"
            data-slot="steps-trigger"
            x-on:keydown.enter.prevent="if ($event.target === $el) $el.click()"
            x-on:keydown.space.prevent="if ($event.target === $el) $el.click()"
            {{ $attributes }}
        >
            <span data-slot="steps-indicator" aria-label="{{ $stateLabel }}">
                @if ($icon)
                    <x-ui::icon :name="$icon" size="xs" />
                @elseif ($resolvedState === 'complete')
                    <x-ui::icon name="check" size="xs" />
                @elseif ($resolvedState === 'error')
                    <x-ui::icon name="x" size="xs" />
                @else
                    {{ $stepNum }}
                @endif
            </span>
            <span data-slot="steps-body">{{ $slot }}</span>
        </div>
    @else
        <div data-slot="steps-trigger" {{ $attributes }}>
            <span data-slot="steps-indicator" aria-label="{{ $stateLabel }}">
                @if ($icon)
                    <x-ui::icon :name="$icon" size="xs" />
                @elseif ($resolvedState === 'complete')
                    <x-ui::icon name="check" size="xs" />
                @elseif ($resolvedState === 'error')
                    <x-ui::icon name="x" size="xs" />
                @else
                    {{ $stepNum }}
                @endif
            </span>
            <span data-slot="steps-body">{{ $slot }}</span>
        </div>
    @endif
</li>
