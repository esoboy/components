@php
    $isTarget = $pane === 'target';
    $queryModel = $isTarget ? 'targetQuery' : 'sourceQuery';
    $checkedProp = $isTarget ? 'targetChecked' : 'sourceChecked';
    $searchRef = $isTarget ? 'targetSearch' : 'sourceSearch';
    $membershipExpr = $isTarget ? 'isInTarget' : '!isInTarget';
    $countExpr = "`\${{$checkedProp}.length}/\${paneCount('{$pane}')}`";
    $paneDisabled = ! empty($isDisabled);
    $headerCheckboxAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $paneDisabled]);
    $itemDisabledLabelAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['data-disabled' => true]);
    $itemDisabledInputAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => true]);
@endphp
<div data-slot="transfer-pane" data-pane="{{ $pane }}">
    <div data-slot="transfer-header">
        <label data-slot="transfer-header-label">
            <input type="checkbox" data-slot="checkbox" data-size="sm" x-bind:checked="isAllChecked('{{ $pane }}')" x-on:change.stop="toggleAll('{{ $pane }}')" {{ $headerCheckboxAttrs }} />
            <span>{{ $title }}</span>
        </label>
        <span data-slot="transfer-count" x-text="{{ $countExpr }}"></span>
    </div>
    <?php if (! empty($searchable)): ?>
        @include('ui::partials.search-box', [
            'variant' => 'embedded',
            'size' => 'sm',
            'model' => $queryModel,
            'ref' => $searchRef,
            'clear' => "clearQuery('{$pane}')",
            'keydown' => "onSearchKeydown('{$pane}', \$event)",
        ])
    <?php endif; ?>
    <div data-slot="transfer-list" role="group" aria-label="{{ $title }}">
        <?php foreach ($mapped as $item): ?>
            @php
                $valJs = \Illuminate\Support\Js::from((string) $item['value']);
                $labelJs = \Illuminate\Support\Js::from($item['label']);
            @endphp
            <label
                wire:key="transfer-{{ $pane }}-{{ $item['value'] }}"
                data-slot="transfer-item"
                data-value="{{ $item['value'] }}"
                x-show="{{ $membershipExpr }}({{ $valJs }}) && matchesQuery('{{ $pane }}', {{ $labelJs }})"
                {{ $item['disabled'] ? $itemDisabledLabelAttrs : '' }}
            >
                <input
                    type="checkbox"
                    data-slot="checkbox"
                    data-size="sm"
                    x-bind:checked="isChecked('{{ $pane }}', {{ $valJs }})"
                    x-on:change.stop="toggleCheck('{{ $pane }}', {{ $valJs }}, {{ $item['disabled'] ? 'true' : 'false' }})"
                    {{ ($item['disabled'] || $paneDisabled) ? $itemDisabledInputAttrs : '' }}
                />
                <span>{{ $item['label'] }}</span>
            </label>
        <?php endforeach; ?>
        <div data-slot="transfer-empty" x-show="paneCount('{{ $pane }}') === 0" x-cloak x-text="hasQuery('{{ $pane }}') ? {{ \Illuminate\Support\Js::from(__('ui::ui.empty.matches')) }} : {{ \Illuminate\Support\Js::from($emptyLabel) }}">{{ $emptyLabel }}</div>
    </div>
</div>
