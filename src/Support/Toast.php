<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Livewire\Component;

final class Toast
{
    public const string SESSION_KEY = '_esoboy_ui_toasts';

    public const string EVENT_SHOW = 'ui-toast';

    public const string EVENT_DISMISS = 'ui-toast-dismiss';

    public const string EVENT_CLEAR = 'ui-toast-clear';

    /**
     * Create a fluent toast builder for either Livewire `->dispatch($this)` or HTTP `->flash()`.
     */
    public static function make(string $title, string $description = '', ?string $id = null): ToastMessage
    {
        return new ToastMessage($title, $description, $id);
    }

    /**
     * Target a Livewire 4 component for immediate toast triggering, updating, and dismissal.
     */
    public static function to(Component $component): ToastDispatcher
    {
        return new ToastDispatcher($component);
    }

    /**
     * Flash a toast into the Laravel session for the next page render.
     */
    public static function show(
        string $title,
        string $description = '',
        ?string $status = null,
        ?string $id = null,
        ?int $duration = null,
        ?string $variant = null,
        ?string $toaster = null,
        ?string $position = null,
    ): string {
        $toast = self::make($title, $description, $id);
        if ($status !== null) {
            $toast->status($status);
        }
        if ($duration !== null) {
            $toast->duration($duration);
        }
        if ($variant !== null) {
            $toast->variant($variant);
        }
        if ($toaster !== null) {
            $toast->toaster($toaster);
        }
        if ($position !== null) {
            $toast->position($position);
        }

        return $toast->flash();
    }

    public static function info(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return self::show($title, $description, 'info', $id, $duration, toaster: $toaster);
    }

    public static function success(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return self::show($title, $description, 'success', $id, $duration, toaster: $toaster);
    }

    public static function warning(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return self::show($title, $description, 'warning', $id, $duration, toaster: $toaster);
    }

    public static function danger(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return self::show($title, $description, 'danger', $id, $duration, toaster: $toaster);
    }

    public static function loading(string $title, string $description = '', ?string $id = null, ?string $toaster = null): string
    {
        $toast = self::make($title, $description, $id)->loading();
        if ($toaster !== null) {
            $toast->toaster($toaster);
        }

        return $toast->flash();
    }

    /**
     * Queue dismissal of a toast by ID via the Laravel session.
     */
    public static function dismiss(string $id): void
    {
        if ($id === '') {
            return;
        }

        self::queue(self::EVENT_DISMISS, ['id' => $id]);
    }

    /**
     * Queue clearing all toasts (or those inside a named toaster) via the Laravel session.
     */
    public static function clear(?string $toaster = null): void
    {
        $detail = [];
        if ($toaster !== null && $toaster !== '') {
            $detail['toaster'] = $toaster;
        }

        self::queue(self::EVENT_CLEAR, $detail);
    }

    /**
     * Pull and consume all queued session toast commands once per render.
     *
     * @return list<array{event: string, detail: array<string, mixed>}>
     */
    public static function pull(): array
    {
        if (! app()->bound('session')) {
            return [];
        }

        $store = session();
        $raw = $store->pull(self::SESSION_KEY, []);
        if (! is_array($raw)) {
            return [];
        }

        $commands = [];
        foreach ($raw as $entry) {
            if (! is_array($entry) || ! is_string($entry['event'] ?? null)) {
                continue;
            }
            $detail = is_array($entry['detail'] ?? null) ? $entry['detail'] : [];
            $commands[] = [
                'event' => $entry['event'],
                'detail' => $detail,
            ];
        }

        return $commands;
    }

    /**
     * @internal Queue a raw toast command in the Laravel flash session.
     *
     * @param  array<string, mixed>  $detail
     */
    public static function queue(string $event, array $detail): void
    {
        if (! app()->bound('session')) {
            return;
        }

        $store = session();
        $existing = $store->get(self::SESSION_KEY, []);
        $queue = is_array($existing) ? array_values($existing) : [];
        $queue[] = [
            'event' => $event,
            'detail' => $detail,
        ];
        $store->flash(self::SESSION_KEY, $queue);
    }
}
