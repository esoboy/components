@blaze
@props([
    'open' => false,
])
@assets
    <script type="module" src="{{ \Esoboy\Ui\Support\UiAssets::url('chunks/tour.js') }}" data-navigate-once></script>
@endassets
@php
    $config = \Illuminate\Support\Js::from(['open' => \Esoboy\Ui\Support\UiAttributes::resolveBool($open)]);
    $hasTrigger = isset($trigger) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($trigger);
@endphp
<div
    x-data="uiTour({{ $config }})"
    x-modelable="open"
    x-id="['ui-tour-title', 'ui-tour-desc']"
    {{ $attributes->merge(['data-slot' => 'tour']) }}
>
    <?php if ($hasTrigger): ?>
        <div data-slot="tour-trigger" x-on:click="start(0)">{{ $trigger }}</div>
    <?php endif; ?>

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
        x-trap="open"
        role="dialog"
        aria-modal="true"
        x-bind:aria-labelledby="$id('ui-tour-title')"
        x-bind:aria-describedby="$id('ui-tour-desc')"
        data-slot="tour-card"
        x-show="open"
        x-bind:data-open="open ? '' : null"
        x-bind:data-no-target="!hasTarget ? '' : null"
        x-cloak
        x-bind:style="cardStyle"
    >
        <div data-slot="tour-title" x-bind:id="$id('ui-tour-title')" x-text="current?.title ?? ''"></div>
        <div data-slot="tour-description" x-bind:id="$id('ui-tour-desc')" x-text="current?.description ?? ''"></div>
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
