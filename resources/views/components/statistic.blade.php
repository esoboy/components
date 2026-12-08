@blaze(fold: true)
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
    $dir = in_array($trendDirection, ['up', 'down', 'neutral'], true) ? $trendDirection : null;
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'statistic',
        size: $size,
        status: $status,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::TYPOGRAPHY,
    );
    $trendAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'data-slot' => 'statistic-trend',
        'data-direction' => $dir,
    ]);
@endphp
<div {{ $attributes->merge($meta) }}>
    <?php if ($label !== null): ?>
        <div data-slot="statistic-label">{{ $label }}</div>
    <?php endif; ?>
    <div data-slot="statistic-value">
        <?php if ($prefix !== null): ?>
            <span data-slot="statistic-affix">{{ $prefix }}</span>
        <?php endif; ?>
        <span>{{ $value !== null ? $value : $slot }}</span>
        <?php if ($suffix !== null): ?>
            <span data-slot="statistic-affix">{{ $suffix }}</span>
        <?php endif; ?>
    </div>
    <?php if ($trend !== null || $description !== null): ?>
        <div data-slot="statistic-footer">
            <?php if ($trend !== null): ?>
                <span {{ $trendAttrs }}>
                    <?php if ($dir === 'up'): ?>
                        <x-ui::icon name="trending-up" size="xs" />
                    <?php elseif ($dir === 'down'): ?>
                        <x-ui::icon name="trending-down" size="xs" />
                    <?php endif; ?>
                    <span>{{ $trend }}</span>
                </span>
            <?php endif; ?>
            <?php if ($description !== null): ?>
                <span>{{ $description }}</span>
            <?php endif; ?>
        </div>
    <?php endif; ?>
</div>
