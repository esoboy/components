@blaze
@props([
    'position' => 'bottom-right',
    'duration' => 5000,
    'max' => 5,
    'visible' => 3,
    'expand' => false,
    'gap' => 10,
    'closeButton' => true,
    'variant' => 'default',
    'name' => null,
])
@php
    $position = \Esoboy\Ui\Support\UiAttributes::enum(
        $position,
        ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'],
        'bottom-right',
    );
    $variant = \Esoboy\Ui\Support\ComponentVariant::resolve($variant, 'default', ['default', 'soft', 'outline']);
    $resolvedName = is_string($name) && $name !== '' ? $name : null;
    $initialCommands = \Esoboy\Ui\Support\Toast::pull();
    $configData = [
        'position' => $position,
        'duration' => (int) $duration,
        'max' => max(1, (int) $max),
        'visible' => max(1, (int) $visible),
        'expand' => \Esoboy\Ui\Support\UiAttributes::resolveBool($expand),
        'gap' => max(0, (int) $gap),
        'closeButton' => \Esoboy\Ui\Support\UiAttributes::resolveBool($closeButton),
        'variant' => $variant,
        'name' => $resolvedName,
    ];
    if ($initialCommands !== []) {
        $configData['initialCommands'] = $initialCommands;
    }
    $config = \Illuminate\Support\Js::from($configData);
    $ignoreAttr = \Esoboy\Ui\Support\UiAttributes::hasSlotContent($slot) ? 'wire:ignore.self' : 'wire:ignore';
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'toaster',
        extra: [
            $ignoreAttr => true,
            'x-data' => 'uiToaster('.$config.')',
            'x-on:ui-toast.window' => 'onToast($event.detail)',
            'x-on:ui-toast-dismiss.window' => 'onDismiss($event.detail)',
            'x-on:ui-toast-clear.window' => 'onClear($event.detail)',
            'x-on:pointerenter' => 'onToasterEnter($event)',
            'x-on:pointerleave' => 'onToasterLeave($event)',
            'x-on:focusin' => 'onToasterFocusIn()',
            'x-on:focusout' => 'onToasterFocusOut($event)',
            'x-on:keydown.escape' => 'onToasterEscape($event)',
            'x-bind:data-expanded' => "isExpanded() ? '' : null",
            'x-bind:data-has-items' => "items.length > 0 ? '' : null",
            'x-bind:style' => 'toasterStyle()',
            'role' => 'region',
            'aria-label' => __('ui::ui.notifications'),
            'data-position' => $position,
            'data-name' => $resolvedName,
        ],
    );
@endphp
<div {{ $attributes->merge($meta) }}>
    {{ $slot }}
    <template x-for="item in items" :key="item.id">
        <div
            data-slot="toast"
            data-stacked
            x-init="registerToast(item.id, $el)"
            x-bind:data-variant="item.variant"
            x-bind:data-status="item.status || null"
            x-bind:data-mounted="item.mounted ? '' : null"
            x-bind:data-front="isFront(item) ? '' : null"
            x-bind:data-behind="isBehind(item) ? '' : null"
            x-bind:data-hidden="isHidden(item) ? '' : null"
            x-bind:data-closed="item.closing ? '' : null"
            x-bind:data-loading="item.loading ? '' : null"
            x-bind:data-dismissible="item.dismissible ? '' : null"
            x-bind:data-swiping="item.swiping ? '' : null"
            x-bind:data-swipe-out="item.swipeOut || null"
            x-bind:role="item.status === 'danger' || item.status === 'warning' ? 'alert' : 'status'"
            x-bind:aria-live="item.status === 'danger' || item.status === 'warning' ? 'assertive' : 'polite'"
            aria-atomic="true"
            x-bind:aria-hidden="isHidden(item) ? 'true' : null"
            x-bind:inert="isHidden(item)"
            x-bind:style="toastStyle(item)"
            x-on:pointerdown="onToastPointerDown(item, $event)"
            x-on:pointermove="onToastPointerMove(item, $event)"
            x-on:pointerup="onToastPointerUp(item, $event)"
            x-on:pointercancel="onToastPointerCancel(item, $event)"
        >
            <span data-slot="toast-icon" x-show="hasIcon(item)" aria-hidden="true">
                <x-ui::spinner size="md" decorative x-show="item.loading" />
                <x-ui::icon name="info" size="md" x-show="!item.loading && item.status === 'info'" />
                <x-ui::icon name="circle-check" size="md" x-show="!item.loading && item.status === 'success'" />
                <x-ui::icon name="triangle-alert" size="md" x-show="!item.loading && item.status === 'warning'" />
                <x-ui::icon name="circle-x" size="md" x-show="!item.loading && item.status === 'danger'" />
            </span>
            <div data-slot="toast-content">
                <div data-slot="toast-title" x-show="item.title" x-text="item.title"></div>
                <p data-slot="toast-description" x-show="item.description" x-text="item.description"></p>
            </div>
            <div data-slot="toast-action" x-show="item.actionLabel">
                <x-ui::button variant="outline" size="xs" x-on:click="runAction(item, $event)" x-text="item.actionLabel"></x-ui::button>
            </div>
            <x-ui::button variant="ghost" size="icon-xs" data-dismiss x-show="item.dismissible" x-on:click="dismiss(item.id)" :aria-label="__('ui::ui.close')">
                <x-ui::icon name="x" size="xs" />
            </x-ui::button>
        </div>
    </template>
</div>
