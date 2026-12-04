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
    $isDisabled = $split['disabled'];
    $isRequired = $split['required'];
    $itemsPayload = array_map(static fn (array $item): array => [
        'value' => (string) $item['value'],
        'label' => $item['label'],
        'disabled' => $item['disabled'],
    ], $mapped);
    $config = \Illuminate\Support\Js::from([
        'items' => $itemsPayload,
        'value' => is_array($value) ? array_values($value) : [],
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    $rootAttrs = $split['root'];
    if ($split['id'] !== null) {
        $rootAttrs['id'] = $split['id'];
    }
    if ($split['describedBy'] !== null) {
        $rootAttrs['aria-describedby'] = $split['describedBy'];
    }
    if ($split['ariaLabel'] !== null) {
        $rootAttrs['aria-label'] = $split['ariaLabel'];
    }
    if ($split['ariaLabelledBy'] !== null) {
        $rootAttrs['aria-labelledby'] = $split['ariaLabelledBy'];
    }
    if ($split['invalid']) {
        $rootAttrs['aria-invalid'] = 'true';
    }
@endphp
<div
    x-data="uiTransfer({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($rootAttrs) }}
>
    <script type="application/json" x-ref="optionsData">{!! json_encode($itemsPayload, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) !!}</script>
    @include('ui::partials.transfer-pane', [
        'pane' => 'source',
        'title' => $sourceTitle ?? __('ui::ui.available'),
        'mapped' => $mapped,
        'searchable' => (bool) $searchable,
        'isDisabled' => $isDisabled,
        'emptyLabel' => __('ui::ui.empty.options'),
    ])

    <div data-slot="transfer-actions">
        <x-ui::button
            variant="outline"
            size="icon-sm"
            x-on:click="moveToTarget()"
            x-bind:disabled="{{ $isDisabled ? 'true' : 'sourceChecked.length === 0' }}"
            :aria-label="__('ui::ui.move_right')"
            data-transfer-right
        >
            <x-ui::icon name="chevron-right" size="sm" />
        </x-ui::button>
        <x-ui::button
            variant="outline"
            size="icon-sm"
            x-on:click="moveToSource()"
            x-bind:disabled="{{ $isDisabled ? 'true' : 'targetChecked.length === 0' }}"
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
        'searchable' => (bool) $searchable,
        'isDisabled' => $isDisabled,
        'emptyLabel' => __('ui::ui.empty.selection'),
    ])
</div>
