@php
    $boxVariant = $variant ?? 'embedded';
    $boxSize = $size ?? 'md';
    $modelExpr = $model ?? 'query';
    $refName = array_key_exists('ref', get_defined_vars()) ? $ref : 'search';
    $placeholderText = $placeholder ?? __('ui::ui.search');
    $clearExpr = $clear ?? 'clearQuery()';
    $keydownExpr = array_key_exists('keydown', get_defined_vars()) ? $keydown : 'onSearchKeydown($event)';
    $inputRole = $role ?? 'searchbox';
    $inputSlotName = $inputSlot ?? 'search-input';
    $extraAttrs = $extraInputAttrs ?? null;
    $labelText = $ariaLabel ?? null;
    $inputAttrBase = $extraAttrs instanceof \Illuminate\View\ComponentAttributeBag
        ? $extraAttrs
        : new \Illuminate\View\ComponentAttributeBag();
    $inputAttrs = $inputAttrBase->merge([
        'data-slot' => $inputSlotName,
        'x-ref' => is_string($refName) && $refName !== '' ? $refName : null,
        'x-on:keydown' => is_string($keydownExpr) && $keydownExpr !== '' ? $keydownExpr : null,
        'x-bind:aria-controls' => ! empty($ariaControls) ? (string) $ariaControls : null,
        'aria-label' => is_string($labelText) && $labelText !== '' ? $labelText : null,
    ]);
@endphp
<div data-slot="search-box" data-variant="{{ $boxVariant }}" data-size="{{ $boxSize }}">
    <span data-slot="search-icon" aria-hidden="true">
        <x-ui::icon name="search" size="sm" />
    </span>
    <input
        type="text"
        role="{{ $inputRole }}"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="search"
        x-model="{{ $modelExpr }}"
        x-on:change.stop
        placeholder="{{ $placeholderText }}"
        {{ $inputAttrs }}
    />
    <button
        type="button"
        data-slot="search-clear"
        x-show="Boolean({{ $modelExpr }})"
        x-cloak
        x-on:mousedown.prevent
        x-on:click.stop="{{ $clearExpr }}"
        aria-label="{{ __('ui::ui.clear') }}"
    >
        <x-ui::icon name="x" size="xs" />
    </button>
</div>
