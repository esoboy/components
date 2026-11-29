@blaze
@props([
    'open' => false,
])
@php
    $config = \Illuminate\Support\Js::from(['open' => (bool) $open]);
@endphp
<div x-data="uiTour({{ $config }})" {{ $attributes->merge(['data-slot' => 'tour']) }}>
    @isset($trigger)
        <div data-slot="tour-trigger" x-on:click="start(0)">{{ $trigger }}</div>
    @endisset

    <div data-slot="tour-steps">{{ $slot }}</div>

    <div
        data-slot="tour-backdrop"
        x-show="open"
        x-bind:data-no-target="!hasTarget ? '' : null"
        x-cloak
        x-on:click="skip()"
    ></div>
    <div
        data-slot="tour-spotlight"
        x-show="open && hasTarget"
        x-cloak
        x-bind:style="spotlightStyle"
    ></div>
    <div
        x-ref="card"
        role="dialog"
        aria-modal="true"
        data-slot="tour-card"
        x-show="open"
        x-bind:data-open="open ? '' : null"
        x-bind:data-no-target="!hasTarget ? '' : null"
        x-cloak
        x-bind:style="cardStyle"
    >
        <div data-slot="tour-title" x-text="current?.title ?? ''"></div>
        <div data-slot="tour-description" x-text="current?.description ?? ''"></div>
        <div data-slot="tour-footer">
            <span data-slot="tour-progress" x-text="steps.length ? `${index + 1} / ${steps.length}` : ''"></span>
            <div data-slot="tour-actions">
                <x-ui::button variant="ghost" size="xs" x-on:click="skip()">{{ __('ui::ui.skip') }}</x-ui::button>
                <x-ui::button variant="outline" size="xs" x-show="!isFirst" x-on:click="prev()">{{ __('ui::ui.previous') }}</x-ui::button>
                <x-ui::button size="xs" x-show="!isLast" x-on:click="next()">{{ __('ui::ui.next') }}</x-ui::button>
                <x-ui::button size="xs" x-show="isLast" x-on:click="finish()">{{ __('ui::ui.finish') }}</x-ui::button>
            </div>
        </div>
    </div>
</div>
