<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

/**
 * Request-scoped FieldContext stack & unique field ID registry.
 * Bound as a scoped container instance in UiServiceProvider for Laravel Octane
 * and Livewire `flush-state` safety (zero global static mutable state).
 */
final class FieldContextStack
{
    /** @var list<array{id: int, context: ?FieldContext}> */
    private array $stack = [];

    private int $nextScopeId = 1;

    /** @var array<string, int> */
    private array $idCounts = [];

    public function push(?FieldContext $context): int
    {
        $scopeId = $this->nextScopeId++;
        $this->stack[] = ['id' => $scopeId, 'context' => $context];

        return $scopeId;
    }

    public function pop(?int $scopeId = null): void
    {
        if ($scopeId === null) {
            array_pop($this->stack);

            return;
        }

        for ($i = count($this->stack) - 1; $i >= 0; $i--) {
            if ($this->stack[$i]['id'] === $scopeId) {
                array_splice($this->stack, $i, 1);

                return;
            }
        }
    }

    public function current(): ?FieldContext
    {
        if ($this->stack === []) {
            return null;
        }

        return $this->stack[count($this->stack) - 1]['context'];
    }

    /**
     * Disambiguate auto-generated field IDs within the current render pass so multiple
     * `<x-ui::field name="email">` elements on one page never emit duplicate DOM IDs.
     */
    public function allocateId(string $baseId): string
    {
        $count = ($this->idCounts[$baseId] ?? 0) + 1;
        $this->idCounts[$baseId] = $count;

        return $count === 1 ? $baseId : $baseId.'-'.$count;
    }

    public function resetIds(): void
    {
        $this->idCounts = [];
    }

    public function flush(): void
    {
        $this->stack = [];
        $this->nextScopeId = 1;
        $this->idCounts = [];
    }
}
