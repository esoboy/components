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
        return ToastMessage::fromOptions(
            title: $title,
            description: $description,
            status: $status,
            id: $id,
            duration: $duration,
            variant: $variant,
            toaster: $toaster,
            position: $position,
        )->dispatch($this->component);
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
        return ToastMessage::fromOptions(
            title: $title,
            description: $description,
            id: $id,
            toaster: $toaster,
            loading: true,
        )->dispatch($this->component);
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
