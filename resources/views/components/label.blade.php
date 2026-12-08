@blaze(fold: true)
@props([
    'required' => false,
    'disabled' => false,
])
<label {{ $attributes->merge(\Esoboy\Ui\Support\UiAttributes::slot('label', disabled: (bool) $disabled)) }}>
    {{ $slot }}<?php if ($required): ?><span data-slot="label-required" aria-hidden="true">*</span><?php endif; ?>
</label>
