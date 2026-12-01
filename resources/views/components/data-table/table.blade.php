@blaze
@aware([
    'size' => 'md',
    'striped' => false,
])
@php
    $sizeValue = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $isStriped = \Esoboy\Ui\Support\UiAttributes::resolveBool($striped);
@endphp
<div
    x-bind:data-scrolled-start="scrolledStart ? '' : null"
    x-bind:data-scrolled-end="scrolledEnd ? '' : null"
    {{ $attributes->merge(['data-slot' => 'data-table-container']) }}
>
    <div x-ref="scroll" data-slot="data-table-scroll" x-on:scroll.passive="onScroll()">
        <table data-slot="table" data-size="{{ $sizeValue }}" @if ($isStriped) data-striped @endif>
            {{ $slot }}
        </table>
    </div>
</div>
