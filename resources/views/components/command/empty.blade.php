@blaze
<div x-show="visibleCount === 0" x-cloak {{ $attributes->merge(['data-slot' => 'command-empty']) }}>{{ $slot->isNotEmpty() ? $slot : __('ui::ui.empty.matches') }}</div>
