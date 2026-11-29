<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Livewire\Component;

final readonly class ToastDispatcher
{
    public function __construct(private Component $component) {}

    public function show(
        string $title,
        string $description = '',
        ?string $status = null,
        ?string $id = null,
        ?int $duration = null,
        ?string $variant = null,
        ?string $toaster = null,
        ?string $position = null,
    ): string {
        $toast = Toast::make($title, $description, $id);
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

        return $toast->dispatch($this->component);
    }

    public function info(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return $this->show($title, $description, 'info', $id, $duration, toaster: $toaster);
    }

    public function success(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return $this->show($title, $description, 'success', $id, $duration, toaster: $toaster);
    }

    public function warning(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return $this->show($title, $description, 'warning', $id, $duration, toaster: $toaster);
    }

    public function danger(string $title, string $description = '', ?string $id = null, ?int $duration = null, ?string $toaster = null): string
    {
        return $this->show($title, $description, 'danger', $id, $duration, toaster: $toaster);
    }

    public function loading(string $title, string $description = '', ?string $id = null, ?string $toaster = null): string
    {
        $toast = Toast::make($title, $description, $id)->loading();
        if ($toaster !== null) {
            $toast->toaster($toaster);
        }

        return $toast->dispatch($this->component);
    }

    public function dismiss(string $id): void
    {
        if ($id === '') {
            return;
        }

        $this->component->dispatch(Toast::EVENT_DISMISS, id: $id);
    }

    public function clear(?string $toaster = null): void
    {
        if ($toaster !== null && $toaster !== '') {
            $this->component->dispatch(Toast::EVENT_CLEAR, toaster: $toaster);

            return;
        }

        $this->component->dispatch(Toast::EVENT_CLEAR);
    }
}
