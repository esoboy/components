@blaze(fold: true)
@props([
    'href' => null,
    'label' => null,
    'active' => false,
    'disabled' => false,
    'status' => null,
    'type' => 'button',
])
@php
    $isLink = is_string($href) && $href !== '';
    $isDisabled = (bool) $disabled;
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'message-action',
        status: $status,
        disabled: $isDisabled,
        extra: [
            'data-active' => $active ? '' : null,
            'aria-pressed' => ! $isLink && $active ? 'true' : null,
            'aria-label' => $label,
            'title' => $label,
        ],
    );

    if ($isLink) {
        if ($isDisabled) {
            $meta['aria-disabled'] = 'true';
            $meta['tabindex'] = '-1';
        } else {
            $meta['href'] = $href;
        }
    } else {
        $meta['type'] = $type;
        if ($isDisabled) {
            $meta['disabled'] = true;
        }
    }
@endphp
@if ($isLink)
    <a {{ $attributes->merge($meta) }}>{{ $slot }}</a>
@else
    <button {{ $attributes->merge($meta) }}>{{ $slot }}</button>
@endif
