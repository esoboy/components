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
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'transfer', size: $size, extra: ['role' => 'group']);
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
    unset($meta['name'], $meta['disabled'], $meta['required']);
    $itemsPayload = array_map(static fn (array $item): array => [
        'value' => (string) $item['value'],
        'label' => $item['label'],
        'disabled' => $item['disabled'],
    ], $mapped);
    $config = \Illuminate\Support\Js::from([
        'value' => is_array($value) ? array_values($value) : [],
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    $optionsJson = json_encode($itemsPayload, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    $rootAttrs = $attributes->except([... \Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS, 'name'])->merge($meta);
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
        'isDisabled' => $isDisabled,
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
        'isDisabled' => $isDisabled,
        'emptyLabel' => __('ui::ui.empty.selection'),
    ])
</div>
