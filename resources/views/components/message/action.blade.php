@blaze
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
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $meta = array_filter([
        'data-slot' => 'message-action',
        'data-status' => $statusValue,
        'data-active' => $active ? '' : null,
        'data-disabled' => $isDisabled ? '' : null,
        'aria-pressed' => $active ? 'true' : null,
        'aria-label' => $label,
        'title' => $label,
    ], static fn (mixed $v): bool => $v !== null);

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
