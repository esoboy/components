@blaze(fold: true)
<div
    x-bind:data-scrolled-start="scrolledStart ? '' : null"
    x-bind:data-scrolled-end="scrolledEnd ? '' : null"
    {{ $attributes->merge(['data-slot' => 'data-table-container']) }}
>
    <div x-ref="scroll" data-slot="data-table-scroll" x-on:scroll.passive="onScroll()">
        <table data-slot="table">
            {{ $slot }}
        </table>
    </div>
</div>
