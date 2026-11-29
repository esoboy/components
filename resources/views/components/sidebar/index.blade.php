@blaze
@props([
    'side' => 'left',
    'variant' => 'sidebar',
    'collapsible' => 'offcanvas',
])
@php
    $resolvedSide = $side === 'right' ? 'right' : 'left';
    $resolvedVariant = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'sidebar', ['sidebar', 'floating', 'inset']);
    $resolvedCollapsible = in_array($collapsible, ['offcanvas', 'icon', 'none'], true) ? $collapsible : 'offcanvas';
@endphp
<div
    data-slot="sidebar-backdrop"
    x-show="mobileOpen"
    x-bind:data-mobile-open="mobileOpen ? '' : null"
    x-cloak
    x-on:click="closeMobile()"
    aria-hidden="true"
></div>
<aside
    x-bind:data-open="open ? '' : null"
    x-bind:data-closed="!open ? '' : null"
    x-bind:data-collapsible="!open ? collapsible : null"
    x-bind:data-mobile-open="mobileOpen ? '' : null"
    {{ $attributes->merge(['data-slot' => 'sidebar', 'data-side' => $resolvedSide, 'data-variant' => $resolvedVariant, 'data-collapsible-mode' => $resolvedCollapsible]) }}
>
    {{ $slot }}
</aside>
