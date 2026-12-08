@php
    $slotName = $triggerSlot ?? 'picker-trigger';
    $popupType = $haspopup ?? 'listbox';
    $toggleCall = $toggleExpr ?? 'toggle()';
    $valueSlotName = $valueSlot ?? 'picker-value';
    $useActionsWrapper = (bool) ($actionsWrapper ?? false);
    $showSwatch = (bool) ($swatch ?? false);
    $showIconPreview = (bool) ($iconPreview ?? false);
    $trailSize = $trailingIconSize ?? 'xs';
    $customTriggerAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'aria-describedby' => $describedBy ?: null,
        'data-aria-describedby-proxy' => $describedBy ?: null,
        'id' => $fieldId ?: null,
        'data-disabled' => (bool) $isDisabled,
    ]);
    $defaultTriggerDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['data-disabled' => (bool) $isDisabled]);
    $triggerButtonAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => $fieldId ?: null,
        'disabled' => (bool) $isDisabled,
        'data-disabled' => (bool) $isDisabled,
        'aria-disabled' => $isDisabled ? 'true' : null,
        'aria-required' => $isRequired ? 'true' : null,
        'aria-invalid' => $isInvalid ? 'true' : null,
        'aria-describedby' => $describedBy ?: null,
        'aria-label' => ! empty($ariaLabel) ? (string) $ariaLabel : null,
        'aria-labelledby' => ! empty($ariaLabelledBy) ? (string) $ariaLabelledBy : null,
    ]);
    $iconPreviewAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'data-icon-value' => ! empty($hasInitialIcon) ? (string) $initialValue : null,
        'x-cloak' => empty($hasInitialIcon) ? '' : null,
    ]);
    $clearDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => (bool) $isDisabled]);
@endphp
<?php if (isset($trigger)): ?>
    <div
        x-ref="trigger"
        data-slot="{{ $slotName }}"
        data-custom-trigger
        data-aria-expanded-proxy
        data-aria-haspopup-proxy="{{ $popupType }}"
        {{ $customTriggerAttrs }}
        x-on:click="if (!$el.hasAttribute('data-disabled')) {{ $toggleCall }}"
        x-on:keydown="onTriggerKeydown($event)"
    >{{ $trigger }}</div>
<?php else: ?>
    <div
        x-ref="trigger"
        {{ $defaultTriggerDisabledAttrs }}
        x-on:click="if (!$el.hasAttribute('data-disabled')) {{ $toggleCall }}"
        data-slot="{{ $slotName }}"
    >
        <button
            type="button"
            data-slot="picker-trigger-button"
            {{ $triggerButtonAttrs }}
            aria-haspopup="{{ $popupType }}"
            x-bind:aria-expanded="String(open)"
            x-on:keydown="onTriggerKeydown($event)"
        >
            <?php if ($showSwatch): ?>
                <span data-slot="color-picker-swatch" x-bind:style="{ backgroundColor: value || 'transparent' }"></span>
            <?php elseif ($showIconPreview): ?>
                <span
                    x-ref="iconPreview"
                    data-slot="icon-select-preview"
                    {{ $iconPreviewAttrs }}
                    x-show="hasIconPreview"
                ><?php if (! empty($hasInitialIcon)): ?><x-ui::icon :name="$initialValue" size="sm" /><?php endif; ?></span>
            <?php elseif (! empty($leadingIcon)): ?>
                <x-ui::icon :name="$leadingIcon" size="sm" />
            <?php endif; ?>

            <span
                data-slot="{{ $valueSlotName }}"
                x-bind:data-placeholder="{{ $placeholderExpr }} ? '' : null"
                x-text="{{ $valueTextExpr }}"
            >{{ $initialText }}</span>
        </button>

        <?php if ($useActionsWrapper): ?>
            <span data-slot="select-actions">
                <?php if (! empty($clearable)): ?>
                    <button
                        type="button"
                        data-slot="select-clear"
                        {{ $clearDisabledAttrs }}
                        x-show="{{ $clearShowExpr }}"
                        x-cloak
                        x-on:click.stop="clear()"
                        aria-label="{{ __('ui::ui.clear') }}"
                    ><x-ui::icon name="x" size="xs" /></button>
                <?php endif; ?>
                <?php if (! empty($trailingIcon)): ?>
                    <x-ui::icon :name="$trailingIcon" :size="$trailSize" />
                <?php endif; ?>
            </span>
        <?php else: ?>
            <?php if (! empty($clearable)): ?>
                <button
                    type="button"
                    data-slot="select-clear"
                    {{ $clearDisabledAttrs }}
                    x-show="{{ $clearShowExpr }}"
                    x-cloak
                    x-on:click.stop="clear()"
                    aria-label="{{ __('ui::ui.clear') }}"
                ><x-ui::icon name="x" size="xs" /></button>
            <?php endif; ?>
            <?php if (! empty($trailingIcon)): ?>
                <x-ui::icon :name="$trailingIcon" :size="$trailSize" />
            <?php endif; ?>
        <?php endif; ?>
    </div>
<?php endif; ?>
