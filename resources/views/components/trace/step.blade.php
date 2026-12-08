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
    $resolvedIcon = is_string($icon) && $icon !== '' ? $icon : match ($stateValue) {
        'completed' => 'circle-check',
        'error' => 'circle-x',
        'pending' => 'circle-dot',
        default => match ($statusValue) {
            'success' => 'circle-check',
            'danger' => 'circle-x',
            'warning' => 'triangle-alert',
            'info' => 'info',
            default => 'circle-dot',
        },
    };
    $metaText = $description ?? $duration;
    $hasBody = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'trace-step',
        status: $statusValue,
        extra: ['data-state' => $stateValue],
    );
@endphp
<?php if ($hasBody): ?>
    <x-ui::collapsible :open="$open" {{ $attributes->merge($meta) }}>
        <x-ui::trace.collapsible-trigger>
            <x-ui::trace.line :status="$statusValue" :state="$stateValue">
                <x-ui::trace.icon>
                    <?php if ($stateValue === 'running' && ! $icon): ?>
                        <x-ui::spinner size="sm" decorative />
                    <?php else: ?>
                        <x-ui::icon :name="$resolvedIcon" size="md" />
                    <?php endif; ?>
                </x-ui::trace.icon>
                <x-ui::trace.title>{{ $title }}</x-ui::trace.title>
                <?php if ($metaText !== null && $metaText !== ''): ?>
                    <x-ui::trace.description>{{ $metaText }}</x-ui::trace.description>
                <?php endif; ?>
            </x-ui::trace.line>
        </x-ui::trace.collapsible-trigger>
        <x-ui::trace.collapsible-content>{{ $slot }}</x-ui::trace.collapsible-content>
    </x-ui::collapsible>
<?php else: ?>
    <div {{ $attributes->merge($meta) }}>
        <x-ui::trace.line :status="$statusValue" :state="$stateValue">
            <x-ui::trace.icon>
                <?php if ($stateValue === 'running' && ! $icon): ?>
                    <x-ui::spinner size="sm" decorative />
                <?php else: ?>
                    <x-ui::icon :name="$resolvedIcon" size="md" />
                <?php endif; ?>
            </x-ui::trace.icon>
            <x-ui::trace.title>{{ $title }}</x-ui::trace.title>
            <?php if ($metaText !== null && $metaText !== ''): ?>
                <x-ui::trace.description>{{ $metaText }}</x-ui::trace.description>
            <?php endif; ?>
        </x-ui::trace.line>
    </div>
<?php endif; ?>
