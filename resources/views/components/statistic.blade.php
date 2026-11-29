@blaze
@props([
    'label' => null,
    'value' => null,
    'prefix' => null,
    'suffix' => null,
    'trend' => null,
    'trendDirection' => null,
    'description' => null,
    'size' => 'md',
    'status' => null,
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::TYPOGRAPHY);
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $dir = in_array($trendDirection, ['up', 'down', 'neutral'], true) ? $trendDirection : null;
    $meta = array_filter([
        'data-slot' => 'statistic',
        'data-size' => $sizeValue,
        'data-status' => $statusValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<div {{ $attributes->merge($meta) }}>
    @if ($label !== null)
        <div data-slot="statistic-label">{{ $label }}</div>
    @endif
    <div data-slot="statistic-value">
        @if ($prefix !== null)
            <span data-slot="statistic-affix">{{ $prefix }}</span>
        @endif
        <span>{{ $value !== null ? $value : $slot }}</span>
        @if ($suffix !== null)
            <span data-slot="statistic-affix">{{ $suffix }}</span>
        @endif
    </div>
    @if ($trend !== null || $description !== null)
        <div data-slot="statistic-footer">
            @if ($trend !== null)
                <span data-slot="statistic-trend" @if ($dir) data-direction="{{ $dir }}" @endif>
                    @if ($dir === 'up')
                        <x-ui::icon name="trending-up" size="xs" />
                    @elseif ($dir === 'down')
                        <x-ui::icon name="trending-down" size="xs" />
                    @endif
                    <span>{{ $trend }}</span>
                </span>
            @endif
            @if ($description !== null)
                <span>{{ $description }}</span>
            @endif
        </div>
    @endif
</div>
