@blaze
@props([
    'size' => 'md',
    'value' => null,
    'resize' => 'vertical',
    'autogrow' => false,
])
@php
    $resize = in_array($resize, ['none', 'vertical', 'horizontal', 'both'], true) ? $resize : 'vertical';
    $meta = \Esoboy\Ui\Support\UiAttributes::control(
        attributes: $attributes,
        slot: 'textarea',
        size: $size,
        extra: [
            'data-resize' => $resize,
            'data-autogrow' => $autogrow ? true : null,
        ],
    );
    $slotContent = \Esoboy\Ui\Support\UiAttributes::stripMorphMarkers((string) $slot);
    if (trim($slotContent) !== '') {
        $textareaContent = new \Illuminate\Support\HtmlString($slotContent);
    } elseif (! \Esoboy\Ui\Support\FormControl::hasWireModel($attributes) && $value !== null) {
        $textareaContent = (string) $value;
    } else {
        $textareaContent = '';
    }
@endphp
<textarea {{ $attributes->except(\Esoboy\Ui\Support\UiAttributes::INTERNAL_CONTROL_ATTRS)->merge($meta) }}>{{ $textareaContent }}</textarea>
