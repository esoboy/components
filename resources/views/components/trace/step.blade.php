@blaze
@props([
    'title' => '',
    'description' => null,
    'icon' => null,
    'status' => null,
    'state' => null,
    'duration' => null,
    'open' => false,
])
@php
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $stateValue = in_array($state, ['pending', 'running', 'completed', 'error'], true) ? $state : null;
    if ($stateValue === 'error' && $statusValue === null) {
        $statusValue = 'danger';
    }
    $resolvedIcon = is_string($icon) && $icon !== '' ? $icon : match ($statusValue) {
        'success' => 'circle-check',
        'danger' => 'circle-x',
        'warning' => 'triangle-alert',
        'info' => 'info',
        default => 'circle-dot',
    };
    $metaText = $description ?? $duration;
    $hasBody = ! $slot->isEmpty();
    $config = \Illuminate\Support\Js::from(['open' => (bool) $open]);
    $meta = array_filter([
        'data-slot' => 'trace-step',
        'data-status' => $statusValue,
        'data-state' => $stateValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<div @if ($hasBody) x-data="uiDisclosure({{ $config }})" @endif {{ $attributes->merge($meta) }}>
    @if ($hasBody)
        <div
            role="button"
            tabindex="0"
            data-slot="trace-collapsible-trigger"
            x-on:click="toggle()"
            x-on:keydown.enter.prevent="if ($event.target === $el) toggle()"
            x-on:keydown.space.prevent="if ($event.target === $el) toggle()"
            x-bind:aria-expanded="String(open)"
        >
            <x-ui::trace.line :status="$statusValue" :state="$stateValue">
                <x-ui::trace.icon>
                    @if ($stateValue === 'running' && ! $icon)
                        <x-ui::spinner size="sm" />
                    @else
                        <x-ui::icon :name="$resolvedIcon" size="md" />
                    @endif
                </x-ui::trace.icon>
                <x-ui::trace.title>{{ $title }}</x-ui::trace.title>
                @if ($metaText !== null && $metaText !== '')
                    <x-ui::trace.description>{{ $metaText }}</x-ui::trace.description>
                @endif
            </x-ui::trace.line>
            <span data-slot="trace-chevron" aria-hidden="true"><x-ui::icon name="chevron-right" size="md" /></span>
        </div>
        <div data-slot="trace-collapsible-content" x-show="open" x-collapse x-cloak>
            <div data-slot="trace-collapsible-inner">
                {{ $slot }}
            </div>
        </div>
    @else
        <x-ui::trace.line :status="$statusValue" :state="$stateValue">
            <x-ui::trace.icon>
                @if ($stateValue === 'running' && ! $icon)
                    <x-ui::spinner size="sm" />
                @else
                    <x-ui::icon :name="$resolvedIcon" size="md" />
                @endif
            </x-ui::trace.icon>
            <x-ui::trace.title>{{ $title }}</x-ui::trace.title>
            @if ($metaText !== null && $metaText !== '')
                <x-ui::trace.description>{{ $metaText }}</x-ui::trace.description>
            @endif
        </x-ui::trace.line>
    @endif
</div>
