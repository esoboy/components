@php
    $slotName = $triggerSlot ?? 'picker-trigger';
    $popupType = $haspopup ?? 'listbox';
    $toggleCall = $toggleExpr ?? 'toggle()';
    $valueSlotName = $valueSlot ?? 'picker-value';
    $useActionsWrapper = (bool) ($actionsWrapper ?? false);
    $showSwatch = (bool) ($swatch ?? false);
    $showIconPreview = (bool) ($iconPreview ?? false);
    $trailSize = $trailingIconSize ?? 'xs';
@endphp
@if (isset($trigger))
    <div
        x-ref="trigger"
        data-slot="{{ $slotName }}"
        data-custom-trigger
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($isDisabled) data-disabled aria-disabled="true" @endif
        @if ($isRequired) aria-required="true" @endif
        @if ($isInvalid) aria-invalid="true" @endif
        @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
        aria-haspopup="{{ $popupType }}"
        x-bind:aria-expanded="String(open)"
        x-on:click="if (!$el.hasAttribute('data-disabled')) {{ $toggleCall }}"
        x-on:keydown="onTriggerKeydown($event)"
    >{{ $trigger }}</div>
@else
    <div
        x-ref="trigger"
        role="button"
        tabindex="{{ $isDisabled ? '-1' : '0' }}"
        @if ($fieldId) id="{{ $fieldId }}" @endif
        @if ($isDisabled) data-disabled aria-disabled="true" @endif
        @if ($isRequired) aria-required="true" @endif
        @if ($isInvalid) aria-invalid="true" @endif
        @if ($describedBy) aria-describedby="{{ $describedBy }}" @endif
        aria-haspopup="{{ $popupType }}"
        x-bind:aria-expanded="String(open)"
        x-on:click="if (!$el.hasAttribute('data-disabled')) {{ $toggleCall }}"
        x-on:keydown="onTriggerKeydown($event)"
        data-slot="{{ $slotName }}"
    >
        @if ($showSwatch)
            <span data-slot="color-picker-swatch" x-bind:style="{ backgroundColor: value || 'transparent' }"></span>
        @elseif ($showIconPreview)
            <span
                x-ref="iconPreview"
                data-slot="icon-select-preview"
                @if (! empty($hasInitialIcon)) data-icon-value="{{ $initialValue }}" @endif
                x-show="hasIconPreview"
                @if (empty($hasInitialIcon)) x-cloak @endif
            >@if (! empty($hasInitialIcon))<x-ui::icon :name="$initialValue" size="sm" />@endif</span>
        @elseif (! empty($leadingIcon))
            <x-ui::icon :name="$leadingIcon" size="sm" />
        @endif

        <span
            data-slot="{{ $valueSlotName }}"
            x-bind:data-placeholder="{{ $placeholderExpr }} ? '' : null"
            x-text="{{ $valueTextExpr }}"
        >{{ $initialText }}</span>

        @if ($useActionsWrapper)
            <span data-slot="select-actions">
                @if (! empty($clearable))
                    <button
                        type="button"
                        data-slot="select-clear"
                        @if ($isDisabled) disabled @endif
                        x-show="{{ $clearShowExpr }}"
                        x-cloak
                        x-on:click.stop="clear()"
                        aria-label="{{ __('ui::ui.clear') }}"
                    ><x-ui::icon name="x" size="xs" /></button>
                @endif
                @if (! empty($trailingIcon))
                    <x-ui::icon :name="$trailingIcon" :size="$trailSize" />
                @endif
            </span>
        @else
            @if (! empty($clearable))
                <button
                    type="button"
                    data-slot="select-clear"
                    @if ($isDisabled) disabled @endif
                    x-show="{{ $clearShowExpr }}"
                    x-cloak
                    x-on:click.stop="clear()"
                    aria-label="{{ __('ui::ui.clear') }}"
                ><x-ui::icon name="x" size="xs" /></button>
            @endif
            @if (! empty($trailingIcon))
                <x-ui::icon :name="$trailingIcon" :size="$trailSize" />
            @endif
        @endif
    </div>
@endif
