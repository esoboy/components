@blaze
@props([
    'role' => 'assistant',
    'author' => null,
    'timestamp' => null,
    'variant' => 'default',
    'status' => null,
    'loading' => false,
])
@php
    $roleVal = \Esoboy\Ui\Support\UiAttributes::enum($role, ['user', 'assistant', 'system'], 'assistant');
    $placement = $roleVal === 'user' ? 'end' : 'start';
    $statusValue = \Esoboy\Ui\Support\ComponentStatus::resolve($status);
    $meta = array_filter([
        'data-slot' => 'message',
        'data-role' => $roleVal,
        'data-status' => $statusValue,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<article {{ $attributes->merge($meta) }}>
    <x-ui::bubble :placement="$placement" :variant="$variant" :status="$statusValue" :loading="$loading">
        <?php if (isset($avatar) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($avatar)): ?>
            <x-slot:avatar>{{ $avatar }}</x-slot:avatar>
        <?php endif; ?>
        <?php if ($author !== null || $timestamp !== null): ?>
            <x-slot:header>
                <div data-slot="message-meta">
                    <?php if ($author !== null): ?>
                        <span data-slot="message-author">{{ $author }}</span>
                    <?php endif; ?>
                    <?php if ($timestamp !== null): ?>
                        <time>{{ $timestamp }}</time>
                    <?php endif; ?>
                </div>
            </x-slot:header>
        <?php endif; ?>
        {{ $slot }}
        <?php if (isset($actions) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($actions)): ?>
            <x-slot:footer>
                <x-ui::message.actions>{{ $actions }}</x-ui::message.actions>
            </x-slot:footer>
        <?php endif; ?>
    </x-ui::bubble>
</article>
