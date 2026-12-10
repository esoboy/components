@blaze(fold: true, unsafe: ['attributes'])
@props([
    'side' => 'left',
    'variant' => 'sidebar',
    'collapsible' => null,
])
@php
    $resolvedSide = \Esoboy\Ui\Support\UiAttributes::enum($side, ['left', 'right'], 'left');
    $resolvedVariant = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'sidebar', ['sidebar', 'floating', 'inset']);
    $resolvedCollapsible = is_string($collapsible) && in_array($collapsible, ['offcanvas', 'icon', 'none'], true)
        ? $collapsible
        : null;
    $collapsibleExpr = $resolvedCollapsible !== null
        ? \Illuminate\Support\Js::from($resolvedCollapsible)
        : 'collapsible';
    $wireKey = $attributes->get('wire:key');
    $backdropAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'wire:key' => is_string($wireKey) && $wireKey !== '' ? $wireKey.'-backdrop' : null,
    ]);
@endphp
<div
    data-slot="sidebar-backdrop"
    {{ $backdropAttrs }}
    x-show="sidebarMobileOpen"
    x-bind:data-mobile-open="sidebarMobileOpen ? '' : null"
    x-cloak
    x-on:click="closeSidebarMobile()"
    aria-hidden="true"
></div>
<aside
    x-trap="sidebarMobileOpen"
    x-bind:data-open="sidebarOpen ? '' : null"
    x-bind:data-closed="!sidebarOpen ? '' : null"
    x-bind:data-collapsible="!sidebarOpen ? {{ $collapsibleExpr }} : null"
    x-bind:data-mobile-open="sidebarMobileOpen ? '' : null"
    {{ $attributes->merge(['data-slot' => 'sidebar', 'data-side' => $resolvedSide, 'data-variant' => $resolvedVariant]) }}
>
    {{ $slot }}
</aside>
