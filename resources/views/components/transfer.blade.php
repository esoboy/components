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
@aware([
    'id' => null,
    'name' => null,
    'errorKey' => null,
    'errorBag' => 'default',
    'invalid' => null,
    'disabled' => false,
    'required' => false,
])
@php
    $mapped = \Esoboy\Ui\Support\DataMapper::options($options, $optionValue, $optionLabel, $optionDisabled);
    $field = \Esoboy\Ui\Support\FieldContext::resolve(id: $id, name: $name, errorKey: $errorKey, errorBag: $errorBag, invalid: $invalid !== null ? (bool) $invalid : null, disabled: (bool) $disabled, required: (bool) $required);
    $meta = \Esoboy\Ui\Support\UiAttributes::control(attributes: $attributes, slot: 'transfer', size: $size, field: $field);
    $isDisabled = ! empty($meta['data-disabled']);
    $isRequired = ! empty($meta['required']) || (bool) $attributes->get('required', false);
    $config = \Illuminate\Support\Js::from([
        'items' => array_map(static fn (array $item): array => [
            'value' => (string) $item['value'],
            'label' => $item['label'],
            'disabled' => $item['disabled'],
        ], $mapped),
        'value' => is_array($value) ? array_values($value) : [],
        'required' => $isRequired,
    ]);
    unset($meta['name'], $meta['required'], $meta['disabled']);
    if ($isRequired) {
        $meta['data-required'] = true;
    }
@endphp
<div
    x-data="uiTransfer({{ $config }})"
    x-modelable="value"
    {{ $attributes->except([...(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS), 'name', 'required', 'disabled'])->merge($meta) }}
>
    <div data-slot="transfer-pane" data-pane="source">
        <div data-slot="transfer-header">
            <label data-slot="transfer-header-label">
                <input type="checkbox" data-slot="checkbox" data-size="sm" x-bind:checked="isAllChecked('source')" x-on:change="toggleAll('source')" @if ($isDisabled) disabled @endif />
                <span>{{ $sourceTitle ?? __('ui::ui.available') }}</span>
            </label>
            <span data-slot="transfer-count" x-text="`${sourceChecked.length}/${paneCount('source')}`"></span>
        </div>
        @if ($searchable)
            @include('ui::partials.search-box', [
                'variant' => 'embedded',
                'size' => 'sm',
                'model' => 'sourceQuery',
                'ref' => 'sourceSearch',
                'clear' => "clearQuery('source')",
                'keydown' => "onSearchKeydown('source', \$event)",
            ])
        @endif
        <div data-slot="transfer-list" role="listbox" aria-multiselectable="true">
            @foreach ($mapped as $item)
                @php
                    $valJs = \Illuminate\Support\Js::from((string) $item['value']);
                    $labelJs = \Illuminate\Support\Js::from($item['label']);
                @endphp
                <label
                    data-slot="transfer-item"
                    data-value="{{ $item['value'] }}"
                    x-show="!isInTarget({{ $valJs }}) && matchesQuery('source', {{ $labelJs }})"
                    @if ($item['disabled']) data-disabled @endif
                >
                    <input
                        type="checkbox"
                        data-slot="checkbox"
                        data-size="sm"
                        x-bind:checked="isChecked('source', {{ $valJs }})"
                        x-on:change="toggleCheck('source', {{ $valJs }}, {{ $item['disabled'] ? 'true' : 'false' }})"
                        @if ($item['disabled'] || $isDisabled) disabled @endif
                    />
                    <span>{{ $item['label'] }}</span>
                </label>
            @endforeach
            <div data-slot="transfer-empty" x-show="paneCount('source') === 0" x-cloak x-text="hasQuery('source') ? {{ \Illuminate\Support\Js::from(__('ui::ui.empty.matches')) }} : {{ \Illuminate\Support\Js::from(__('ui::ui.empty.options')) }}">{{ __('ui::ui.empty.options') }}</div>
        </div>
    </div>

    <div data-slot="transfer-actions">
        <x-ui::button
            variant="outline"
            size="icon-sm"
            x-on:click="moveToTarget()"
            x-bind:disabled="sourceChecked.length === 0"
            :aria-label="__('ui::ui.move_right')"
            data-transfer-right
        >
            <x-ui::icon name="chevron-right" size="sm" />
        </x-ui::button>
        <x-ui::button
            variant="outline"
            size="icon-sm"
            x-on:click="moveToSource()"
            x-bind:disabled="targetChecked.length === 0"
            :aria-label="__('ui::ui.move_left')"
            data-transfer-left
        >
            <x-ui::icon name="chevron-left" size="sm" />
        </x-ui::button>
    </div>

    <div data-slot="transfer-pane" data-pane="target">
        <div data-slot="transfer-header">
            <label data-slot="transfer-header-label">
                <input type="checkbox" data-slot="checkbox" data-size="sm" x-bind:checked="isAllChecked('target')" x-on:change="toggleAll('target')" @if ($isDisabled) disabled @endif />
                <span>{{ $targetTitle ?? __('ui::ui.selected') }}</span>
            </label>
            <span data-slot="transfer-count" x-text="`${targetChecked.length}/${paneCount('target')}`"></span>
        </div>
        @if ($searchable)
            @include('ui::partials.search-box', [
                'variant' => 'embedded',
                'size' => 'sm',
                'model' => 'targetQuery',
                'ref' => 'targetSearch',
                'clear' => "clearQuery('target')",
                'keydown' => "onSearchKeydown('target', \$event)",
            ])
        @endif
        <div data-slot="transfer-list" role="listbox" aria-multiselectable="true">
            @foreach ($mapped as $item)
                @php
                    $valJs = \Illuminate\Support\Js::from((string) $item['value']);
                    $labelJs = \Illuminate\Support\Js::from($item['label']);
                @endphp
                <label
                    data-slot="transfer-item"
                    data-value="{{ $item['value'] }}"
                    x-show="isInTarget({{ $valJs }}) && matchesQuery('target', {{ $labelJs }})"
                    @if ($item['disabled']) data-disabled @endif
                >
                    <input
                        type="checkbox"
                        data-slot="checkbox"
                        data-size="sm"
                        x-bind:checked="isChecked('target', {{ $valJs }})"
                        x-on:change="toggleCheck('target', {{ $valJs }}, {{ $item['disabled'] ? 'true' : 'false' }})"
                        @if ($item['disabled'] || $isDisabled) disabled @endif
                    />
                    <span>{{ $item['label'] }}</span>
                </label>
            @endforeach
            <div data-slot="transfer-empty" x-show="paneCount('target') === 0" x-cloak x-text="hasQuery('target') ? {{ \Illuminate\Support\Js::from(__('ui::ui.empty.matches')) }} : {{ \Illuminate\Support\Js::from(__('ui::ui.empty.selection')) }}">{{ __('ui::ui.empty.selection') }}</div>
        </div>
    </div>
</div>
