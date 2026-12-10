@blaze
@props([
    'options' => [],
    'optionValue' => 'value',
    'optionLabel' => 'label',
    'optionDisabled' => 'disabled',
    'value' => [],
    'searchable' => false,
    'sourceTitle' => null,
    'targetTitle' => null,
    'size' => 'md',
])
@php
    $mapped = \Esoboy\Ui\Support\DataMapper::options($options, $optionValue, $optionLabel, $optionDisabled);
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'transfer', size: $size, extra: ['role' => 'group']);
    $itemsPayload = array_map(static fn (array $item): array => [
        'value' => (string) $item['value'],
        'label' => $item['label'],
        'disabled' => $item['disabled'],
    ], $mapped);
    $config = \Illuminate\Support\Js::from([
        'value' => is_array($value) ? array_values($value) : [],
        'disabled' => $split->disabled,
        'required' => $split->required,
    ]);
    $optionsJson = json_encode($itemsPayload, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $rootAttrs = $split->rootBag($attributes, extra: [
        'id' => $split->id,
        'aria-describedby' => $split->describedBy,
        'aria-label' => $split->ariaLabel,
        'aria-labelledby' => $split->ariaLabelledBy,
        'aria-invalid' => $split->invalid ? 'true' : null,
    ]);
    $isSearchable = \Esoboy\Ui\Support\UiAttributes::resolveBool($searchable);
@endphp
<div
    x-data="uiTransfer({{ $config }})"
    x-modelable="value"
    {{ $rootAttrs }}
>
    <script type="application/json" x-ref="optionsData">{!! $optionsJson !!}</script>
    @include('ui::partials.transfer-pane', [
        'pane' => 'source',
        'title' => $sourceTitle ?? __('ui::ui.available'),
        'mapped' => $mapped,
        'searchable' => $isSearchable,
        'isDisabled' => $split->disabled,
        'emptyLabel' => __('ui::ui.empty.options'),
    ])

    <div data-slot="transfer-actions">
        <x-ui::button
            variant="outline"
            size="icon-sm"
            x-on:click="moveToTarget()"
            x-bind:disabled="_isDisabled() || sourceChecked.length === 0"
            :aria-label="__('ui::ui.move_right')"
            data-transfer-right
        >
            <x-ui::icon name="chevron-right" size="sm" />
        </x-ui::button>
        <x-ui::button
            variant="outline"
            size="icon-sm"
            x-on:click="moveToSource()"
            x-bind:disabled="_isDisabled() || targetChecked.length === 0"
            :aria-label="__('ui::ui.move_left')"
            data-transfer-left
        >
            <x-ui::icon name="chevron-left" size="sm" />
        </x-ui::button>
    </div>

    @include('ui::partials.transfer-pane', [
        'pane' => 'target',
        'title' => $targetTitle ?? __('ui::ui.selected'),
        'mapped' => $mapped,
        'searchable' => $isSearchable,
        'isDisabled' => $split->disabled,
        'emptyLabel' => __('ui::ui.empty.selection'),
    ])
</div>
