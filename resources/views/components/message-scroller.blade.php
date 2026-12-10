@blaze
@props([
    'autoScroll' => true,
    'threshold' => 48,
    'label' => null,
])
@php
    $config = \Illuminate\Support\Js::from([
        'autoScroll' => \Esoboy\Ui\Support\UiAttributes::resolveBool($autoScroll),
        'threshold' => (int) $threshold,
    ]);
    $scrollLabel = $label ?? __('ui::ui.scroll_to_bottom');
    $newMessagesLabel = $label ?? __('ui::ui.new_messages');
    $scrollLabelJs = \Illuminate\Support\Js::from($scrollLabel);
    $newMessagesJs = \Illuminate\Support\Js::from($newMessagesLabel);
    $hasCustomJump = isset($jump) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($jump);
@endphp
<div x-data="uiMessageScroller({{ $config }})" {{ $attributes->merge(['data-slot' => 'message-scroller']) }}>
    <div
        x-ref="viewport"
        x-on:scroll.passive="onScroll()"
        x-on:wheel.passive="onUserInterrupt()"
        x-on:touchstart.passive="onUserInterrupt()"
        role="log"
        aria-live="polite"
        data-slot="message-scroller-viewport"
    >
        {{ $slot }}
    </div>
    <div
        data-slot="message-scroller-jump"
        x-bind:data-visible="atBottom ? 'false' : 'true'"
        x-bind:aria-hidden="String(atBottom)"
        data-visible="false"
        aria-hidden="true"
    >
        <?php if ($hasCustomJump): ?>
            {{ $jump }}
        <?php else: ?>
            <button
                type="button"
                data-slot="message-scroller-jump-button"
                x-bind:data-unread="hasNew ? '' : null"
                x-bind:tabindex="atBottom ? -1 : 0"
                tabindex="-1"
                x-on:click="scrollToBottom('smooth')"
                x-bind:aria-label="hasNew ? {{ $newMessagesJs }} : {{ $scrollLabelJs }}"
                aria-label="{{ $scrollLabel }}"
                title="{{ $scrollLabel }}"
            >
                <span data-slot="message-scroller-jump-dot" x-show="hasNew" x-cloak aria-hidden="true"></span>
                <span data-slot="message-scroller-jump-label" x-show="hasNew" x-cloak>{{ $newMessagesLabel }}</span>
                <x-ui::icon name="arrow-down" size="sm" />
            </button>
        <?php endif; ?>
    </div>
</div>
