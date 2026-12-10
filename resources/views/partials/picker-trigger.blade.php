@php
    $slotName = $triggerSlot ?? 'picker-trigger';
    $popupType = $haspopup ?? 'listbox';
    $toggleCall = $toggleExpr ?? 'toggle()';
    $valueSlotName = $valueSlot ?? 'picker-value';
    $useActionsWrapper = \Esoboy\Ui\Support\UiAttributes::resolveBool($actionsWrapper ?? false);
    $showSwatch = \Esoboy\Ui\Support\UiAttributes::resolveBool($swatch ?? false);
    $showIconPreview = \Esoboy\Ui\Support\UiAttributes::resolveBool($iconPreview ?? false);
    $trailSize = $trailingIconSize ?? 'xs';
    $disabledFlag = \Esoboy\Ui\Support\UiAttributes::resolveBool($isDisabled ?? false);
    $requiredFlag = \Esoboy\Ui\Support\UiAttributes::resolveBool($isRequired ?? false);
    $invalidFlag = \Esoboy\Ui\Support\UiAttributes::resolveBool($isInvalid ?? false);
    $hasCustomTrigger = isset($trigger) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($trigger);

    $customTriggerAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'aria-describedby' => ! empty($describedBy) ? (string) $describedBy : null,
        'data-aria-describedby-proxy' => ! empty($describedBy) ? (string) $describedBy : null,
        'id' => ! empty($fieldId) ? (string) $fieldId : null,
        'data-disabled' => $disabledFlag,
        'aria-disabled' => $disabledFlag ? 'true' : null,
        'aria-required' => $requiredFlag ? 'true' : null,
        'aria-invalid' => $invalidFlag ? 'true' : null,
    ]);
    $defaultTriggerDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['data-disabled' => $disabledFlag]);
    $triggerButtonAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => ! empty($fieldId) ? (string) $fieldId : null,
        'disabled' => $disabledFlag,
        'data-disabled' => $disabledFlag,
        'aria-disabled' => $disabledFlag ? 'true' : null,
        'aria-required' => $requiredFlag ? 'true' : null,
        'aria-invalid' => $invalidFlag ? 'true' : null,
        'aria-describedby' => ! empty($describedBy) ? (string) $describedBy : null,
        'aria-label' => ! empty($ariaLabel) ? (string) $ariaLabel : null,
        'aria-labelledby' => ! empty($ariaLabelledBy) ? (string) $ariaLabelledBy : null,
    ]);
    $iconPreviewAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'data-icon-value' => ! empty($hasInitialIcon) ? (string) $initialValue : null,
        'x-cloak' => empty($hasInitialIcon) ? '' : null,
    ]);
    $clearDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $disabledFlag]);
@endphp
<?php if ($hasCustomTrigger): ?>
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

        <?php if ($useActionsWrapper): ?><span data-slot="select-actions"><?php endif; ?>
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
        <?php if ($useActionsWrapper): ?></span><?php endif; ?>
    </div>
<?php endif; ?>
