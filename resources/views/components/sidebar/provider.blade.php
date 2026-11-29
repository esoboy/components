@blaze
@props([
    'open' => true,
    'collapsible' => 'offcanvas',
    'shortcut' => true,
])
@php
    $config = \Illuminate\Support\Js::from([
        'defaultOpen' => (bool) $open,
        'collapsible' => $collapsible,
        'shortcut' => (bool) $shortcut,
    ]);
@endphp
<div x-data="uiSidebar({{ $config }})" {{ $attributes->merge(['data-slot' => 'sidebar-provider']) }}>
    {{ $slot }}
</div>
