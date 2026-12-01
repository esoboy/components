@blaze(fold: true)
@props([
    'name' => null,
    'align' => null,
    'pin' => null,
    'numeric' => false,
    'truncate' => false,
])
@php
    $colKey = is_string($name) && trim($name) !== '' ? trim($name) : null;
    $resolvedAlign = is_string($align) && in_array($align, ['left', 'center', 'right'], true) ? $align : null;
    $resolvedPin = is_string($pin) && in_array($pin, ['start', 'end'], true) ? $pin : null;
    $isNumeric = \Esoboy\Ui\Support\UiAttributes::resolveBool($numeric);
    $isTruncate = \Esoboy\Ui\Support\UiAttributes::resolveBool($truncate);

    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'data-table-cell',
        extra: [
            'data-column' => $colKey,
            'data-align' => $resolvedAlign,
            'data-pin' => $resolvedPin,
            'data-numeric' => $isNumeric ? true : null,
            'data-truncate' => $isTruncate ? true : null,
        ],
    );
@endphp
<td {{ $attributes->merge($meta) }}>{{ $slot }}</td>
