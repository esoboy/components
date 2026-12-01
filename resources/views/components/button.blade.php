@blaze
@props([
    'variant' => 'default',
    'size' => 'md',
    'status' => null,
    'type' => 'button',
    'href' => null,
    'disabled' => false,
    'loading' => false,
])
@php
    $isLink = $href !== null;
    $isDisabled = (bool) $disabled;
    $isLoading = (bool) $loading;
    $hasWireAction = \Esoboy\Ui\Support\FormControl::hasWireAction($attributes);
    $loadingTarget = $isLoading && $hasWireAction ? \Esoboy\Ui\Support\FormControl::loadingTarget($attributes) : null;
    $useFormLoading = $isLoading && ! $isLink && ! $hasWireAction && $type === 'submit';
    $isStaticLoading = $isLoading && ! $isLink && ! $hasWireAction && ! $useFormLoading;

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'button',
        variant: $variant,
        size: $size,
        status: $status,
        disabled: $isDisabled || $isStaticLoading,
        defaultVariant: 'default',
        allowedVariants: \Esoboy\Ui\Support\ComponentVariant::ALL,
        defaultSize: 'md',
        allowedSizes: \Esoboy\Ui\Support\ComponentSize::BUTTON,
    );

    if ($isLink) {
        $linkAttrs = [
            ...$meta,
            'href' => $isDisabled ? null : $href,
            'role' => $isDisabled ? 'link' : null,
            'aria-disabled' => $isDisabled ? 'true' : null,
            'tabindex' => $isDisabled ? '-1' : null,
        ];
    } else {
        $buttonAttrs = [
            ...$meta,
            'type' => $type,
            'disabled' => $isDisabled || $isStaticLoading,
        ];

        if ($isLoading && $hasWireAction) {
            $buttonAttrs['wire:loading.attr'] = 'disabled';
            if ($loadingTarget !== null && ! $attributes->has('wire:target')) {
                $buttonAttrs['wire:target'] = $loadingTarget;
            }
        } elseif ($useFormLoading) {
            $buttonAttrs['x-data'] = 'uiButtonLoading';
            $buttonAttrs['x-bind:data-loading'] = "loading ? '' : null";
            $buttonAttrs['x-bind:aria-busy'] = "loading ? 'true' : null";
            $buttonAttrs['x-bind:disabled'] = 'loading || '.($isDisabled ? 'true' : 'false');
        } elseif ($isStaticLoading) {
            $buttonAttrs['data-loading'] = true;
            $buttonAttrs['aria-busy'] = 'true';
        }
    }
@endphp
@if ($isLink)
<a {{ $attributes->except(['type'])->merge($linkAttrs) }}>{{ $slot }}</a>
@else
<button {{ $attributes->merge($buttonAttrs) }}>@if ($isLoading && $hasWireAction && $loadingTarget !== null)<x-ui::spinner data-slot="button-spinner" size="sm" wire:loading wire:target="{{ $loadingTarget }}" />@elseif ($isLoading && $hasWireAction)<x-ui::spinner data-slot="button-spinner" size="sm" wire:loading />@elseif ($useFormLoading)<x-ui::spinner data-slot="button-spinner" size="sm" x-show="loading" x-cloak />@elseif ($isLoading)<x-ui::spinner data-slot="button-spinner" size="sm" />@endif{{ $slot }}</button>
@endif
