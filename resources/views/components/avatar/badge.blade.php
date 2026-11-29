@blaze(fold: true)
@props([
    'status' => null,
])
<span {{ $attributes->merge(\Esoboy\Ui\Support\UiAttributes::slot('avatar-badge', status: $status)) }}>{{ $slot }}</span>
