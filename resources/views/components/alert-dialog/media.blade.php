@blaze(fold: true)
@props([
    'status' => null,
])
<div {{ $attributes->merge(\Esoboy\Ui\Support\UiAttributes::slot('alert-dialog-media', status: $status)) }}>{{ $slot }}</div>
