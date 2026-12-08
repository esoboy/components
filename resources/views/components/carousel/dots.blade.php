@blaze
@props([
    'count' => 0,
])
<div {{ $attributes->merge([
    'data-slot' => 'carousel-dots',
    'role' => 'tablist',
    'aria-label' => __('ui::ui.carousel'),
]) }}>
    <?php for ($i = 0; $i < (int) $count; $i++): ?>
        <button
            type="button"
            role="tab"
            data-slot="carousel-dot"
            x-bind:data-active="index === {{ $i }} ? '' : null"
            x-bind:aria-selected="String(index === {{ $i }})"
            aria-label="{{ __('ui::ui.slide_number', ['number' => $i + 1]) }}"
            x-on:click="goTo({{ $i }})"
        ></button>
    <?php endfor; ?>
    {{ $slot }}
</div>
