@blaze(fold: true)
@props([
    'open' => true,
    'collapsible' => 'offcanvas',
    'shortcut' => true,
])
@php
    $config = \Illuminate\Support\Js::from([
        'defaultOpen' => \Esoboy\Ui\Support\UiAttributes::resolveBool($open),
        'collapsible' => $collapsible,
        'shortcut' => \Esoboy\Ui\Support\UiAttributes::resolveBool($shortcut),
    ]);
@endphp
<div x-data="uiSidebar({{ $config }})" {{ $attributes->merge(['data-slot' => 'sidebar-provider']) }}>
    {{ $slot }}
</div>
