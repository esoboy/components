@blaze(fold: true, unsafe: ['attributes'])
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
    $isDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($disabled);
    $isLoading = \Esoboy\Ui\Support\UiAttributes::resolveBool($loading);
    $hasWireAction = \Esoboy\Ui\Support\FormControl::hasWireAction($attributes);
    $loadingTarget = $isLoading && $hasWireAction ? \Esoboy\Ui\Support\FormControl::loadingTarget($attributes) : null;
    $useWireLoading = $isLoading && ! $isLink && ($hasWireAction || $type === 'submit');
    $isStaticLoading = $isLoading && ! $isLink && ! $useWireLoading;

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

        if ($useWireLoading) {
            $buttonAttrs['wire:loading.attr'] = 'disabled';
            if ($loadingTarget !== null && ! $attributes->has('wire:target')) {
                $buttonAttrs['wire:target'] = $loadingTarget;
            }
        } elseif ($isStaticLoading) {
            $buttonAttrs['data-loading'] = true;
            $buttonAttrs['aria-busy'] = 'true';
        }
    }
    $tag = $isLink ? 'a' : 'button';
    $resolvedAttributes = $isLink
        ? $attributes->except(['type'])->merge($linkAttrs)
        : $attributes->merge($buttonAttrs);
@endphp
<{{ $tag }} {{ $resolvedAttributes }}><?php if ($useWireLoading && $loadingTarget !== null): ?><x-ui::spinner data-slot="button-spinner" size="sm" decorative wire:loading wire:target="{{ $loadingTarget }}" /><?php elseif ($useWireLoading): ?><x-ui::spinner data-slot="button-spinner" size="sm" decorative wire:loading /><?php elseif ($isStaticLoading): ?><x-ui::spinner data-slot="button-spinner" size="sm" decorative /><?php endif; ?>{{ $slot }}</{{ $tag }}>
