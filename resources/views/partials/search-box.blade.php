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
@endphp
<div data-slot="search-box" data-variant="{{ $boxVariant }}" data-size="{{ $boxSize }}">
    <span data-slot="search-icon" aria-hidden="true">
        <x-ui::icon name="search" size="sm" />
    </span>
    <input
        @if (is_string($refName) && $refName !== '') x-ref="{{ $refName }}" @endif
        type="text"
        role="{{ $inputRole }}"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="search"
        x-model="{{ $modelExpr }}"
        x-on:change.stop
        @if (is_string($keydownExpr) && $keydownExpr !== '') x-on:keydown="{{ $keydownExpr }}" @endif
        placeholder="{{ $placeholderText }}"
        @if (! empty($ariaControls)) x-bind:aria-controls="{{ $ariaControls }}" @endif
        @if (is_string($labelText) && $labelText !== '') aria-label="{{ $labelText }}" @endif
        @if ($extraAttrs instanceof \Illuminate\View\ComponentAttributeBag)
            {{ $extraAttrs->merge(['data-slot' => $inputSlotName]) }}
        @else
            data-slot="{{ $inputSlotName }}"
        @endif
    />
    <button
        type="button"
        tabindex="-1"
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
