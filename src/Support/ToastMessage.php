<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Support\Str;
use InvalidArgumentException;
use Livewire\Component;

final class ToastMessage
{
    /** @var list<string> */
    private const array POSITIONS = [
        'top-left',
        'top-center',
        'top-right',
        'bottom-left',
        'bottom-center',
        'bottom-right',
    ];

    private string $id;

    private string $title;

    private string $description = '';

    private ?string $status = null;

    private ?string $variant = null;

    private ?int $duration = null;

    private bool $loading = false;

    private ?bool $dismissible = null;

    private ?bool $icon = null;

    private ?string $position = null;

    private ?string $toaster = null;

    /** @var array<string, mixed>|null */
    private ?array $action = null;

    public function __construct(string $title, string $description = '', ?string $id = null)
    {
        $this->id = ($id !== null && $id !== '') ? $id : 'ui-toast-'.Str::lower((string) Str::ulid());
        $this->title = $title;
        $this->description = $description;
    }

    public static function fromOptions(
        string $title,
        string $description = '',
        ?string $status = null,
        ?string $id = null,
        ?int $duration = null,
        ?string $variant = null,
        ?string $toaster = null,
        ?string $position = null,
        bool $loading = false,
    ): self {
        $toast = new self($title, $description, $id);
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
        if ($loading) {
            $toast->loading();
        }

        return $toast;
    }

    public function id(string $id): self
    {
        if ($id !== '') {
            $this->id = $id;
        }

        return $this;
    }

    public function description(string $description): self
    {
        $this->description = $description;

        return $this;
    }

    public function status(?string $status): self
    {
        $this->status = ComponentStatus::resolve($status);

        return $this;
    }

    public function variant(?string $variant): self
    {
        $this->variant = ($variant !== null && $variant !== '')
            ? ComponentVariant::resolve($variant, 'default', ['default', 'soft', 'outline'])
            : null;

        return $this;
    }

    public function duration(int $milliseconds): self
    {
        $this->duration = max(0, $milliseconds);

        return $this;
    }

    public function loading(bool $loading = true): self
    {
        $this->loading = $loading;

        return $this;
    }

    public function dismissible(bool $dismissible = true): self
    {
        $this->dismissible = $dismissible;

        return $this;
    }

    public function icon(bool $show = true): self
    {
        $this->icon = $show;

        return $this;
    }

    public function position(string $position): self
    {
        if (! in_array($position, self::POSITIONS, true)) {
            throw new InvalidArgumentException(sprintf(
                'Invalid toast position [%s]. Expected one of: %s.',
                $position,
                implode(', ', self::POSITIONS),
            ));
        }

        $this->position = $position;

        return $this;
    }

    public function toaster(string $name): self
    {
        $this->toaster = $name !== '' ? $name : null;

        return $this;
    }

    /**
     * @param  array<string, mixed>|null  $detail
     */
    public function action(
        string $label,
        ?string $event = null,
        ?array $detail = null,
        ?string $href = null,
        bool $dismiss = true,
    ): self {
        $action = ['label' => $label, 'dismiss' => $dismiss];
        if ($event !== null && $event !== '') {
            $action['event'] = $event;
        }
        if ($detail !== null) {
            $action['detail'] = $detail;
        }
        if ($href !== null && $href !== '') {
            $action['href'] = $href;
        }

        $this->action = $action;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        $payload = [
            'id' => $this->id,
            'title' => $this->title,
        ];

        if ($this->description !== '') {
            $payload['description'] = $this->description;
        }
        if ($this->status !== null) {
            $payload['status'] = $this->status;
        }
        if ($this->variant !== null) {
            $payload['variant'] = $this->variant;
        }
        if ($this->duration !== null) {
            $payload['duration'] = $this->duration;
        }
        if ($this->loading) {
            $payload['loading'] = true;
        }
        if ($this->dismissible !== null) {
            $payload['dismissible'] = $this->dismissible;
        }
        if ($this->icon !== null) {
            $payload['icon'] = $this->icon;
        }
        if ($this->position !== null) {
            $payload['position'] = $this->position;
        }
        if ($this->toaster !== null) {
            $payload['toaster'] = $this->toaster;
        }
        if ($this->action !== null) {
            $payload['action'] = $this->action;
        }

        return $payload;
    }

    /**
     * Dispatch this toast immediately from a Livewire 4 component and return its ID.
     */
    public function dispatch(Component $component): string
    {
        $component->dispatch(Toast::EVENT_SHOW, ...$this->toArray());

        return $this->id;
    }

    /**
     * Flash this toast into the Laravel session for the next render and return its ID.
     */
    public function flash(): string
    {
        Toast::queue(Toast::EVENT_SHOW, $this->toArray());

        return $this->id;
    }
}
