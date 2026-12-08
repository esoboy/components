@blaze
@props([
    'withHandle' => false,
])
@aware([
    'direction' => 'horizontal',
])
<div
    role="separator"
    tabindex="0"
    aria-orientation="{{ $direction === 'vertical' ? 'horizontal' : 'vertical' }}"
    x-on:pointerdown="startDrag($event)"
    x-on:pointermove="onDrag($event)"
    x-on:pointerup="endDrag($event)"
    x-on:pointercancel="endDrag($event)"
    x-on:keydown="onHandleKeydown($event)"
    {{ $attributes->merge(['data-slot' => 'resizable-handle']) }}
>
    <?php if ($withHandle): ?>
        <div data-slot="resizable-grip">
            <x-ui::icon :name="$direction === 'vertical' ? 'grip-horizontal' : 'grip-vertical'" size="xs" />
        </div>
    <?php endif; ?>
</div>
