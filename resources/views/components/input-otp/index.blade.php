@blaze
@props([
    'length' => 6,
    'separatorAfter' => null,
    'pattern' => 'numeric',
    'value' => '',
    'label' => null,
])
@php
    $length = max(1, min(12, (int) $length));
    $splitAt = $separatorAfter !== null ? max(1, min($length - 1, (int) $separatorAfter)) : null;
    $groups = $splitAt !== null ? [[0, $splitAt], [$splitAt, $length]] : [[0, $length]];
    $split = \Esoboy\Ui\Support\UiAttributes::splitControl(attributes: $attributes, slot: 'input-otp');
    $fieldId = $split['id'];
    $describedBy = $split['describedBy'];
    $isDisabled = $split['disabled'];
    $isInvalid = $split['invalid'];
    $isRequired = $split['required'];
    $config = \Illuminate\Support\Js::from([
        'value' => (string) ($value ?? ''),
        'length' => $length,
        'pattern' => $pattern,
        'disabled' => $isDisabled,
        'required' => $isRequired,
    ]);
    $codeLabel = $label ?? __('ui::ui.code');
    $rootAttrs = [
        ...$split['root'],
        'role' => 'group',
    ];
    if ($split['ariaLabelledBy'] !== null) {
        $rootAttrs['aria-labelledby'] = $split['ariaLabelledBy'];
    } else {
        $rootAttrs['aria-label'] = $split['ariaLabel'] ?? $codeLabel;
    }
    $sharedSlotAttrs = [
        'disabled' => $isDisabled,
        'aria-required' => $isRequired ? 'true' : null,
        'aria-invalid' => $isInvalid ? 'true' : null,
        'aria-describedby' => $describedBy ?: null,
    ];
    $firstSlotAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'id' => $fieldId ?: null,
        ...$sharedSlotAttrs,
    ]);
    $otherSlotAttrs = \Esoboy\Ui\Support\UiAttributes::bag($sharedSlotAttrs);
@endphp
<div
    x-data="uiInputOtp({{ $config }})"
    x-modelable="value"
    {{ $attributes->except($split['rootExcept'])->merge($rootAttrs) }}
>
    <?php foreach ($groups as $groupIndex => [$start, $end]): ?>
        <?php if ($groupIndex > 0): ?>
            <span data-slot="input-otp-separator" aria-hidden="true"><x-ui::icon name="minus" size="sm" /></span>
        <?php endif; ?>
        <div data-slot="input-otp-group">
            <?php for ($i = $start; $i < $end; $i++): ?>
                <input
                    type="text"
                    inputmode="{{ $pattern === 'numeric' ? 'numeric' : 'text' }}"
                    autocomplete="{{ $i === 0 ? 'one-time-code' : 'off' }}"
                    maxlength="1"
                    {{ $i === 0 ? $firstSlotAttrs : $otherSlotAttrs }}
                    aria-label="{{ __('ui::ui.code_position', ['label' => $codeLabel, 'current' => $i + 1, 'total' => $length]) }}"
                    x-bind:value="charAt({{ $i }})"
                    x-on:input="onInput({{ $i }}, $event)"
                    x-on:change.stop
                    x-on:keydown="onKeydown({{ $i }}, $event)"
                    x-on:paste="onPaste($event)"
                    data-slot="input-otp-slot"
                />
            <?php endfor; ?>
        </div>
    <?php endforeach; ?>
</div>
