@blaze
<div x-show="visibleCount === 0" x-cloak {{ $attributes->merge(['data-slot' => 'command-empty']) }}>{{ \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot) ? $slot : __('ui::ui.empty.matches') }}</div>
