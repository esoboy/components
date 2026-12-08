@blaze
@props([
    'paginator' => null,
    'size' => 'md',
    'livewire' => false,
    'navigate' => false,
    'pageName' => null,
    'onEachSide' => null,
    'summary' => true,
    'jumpable' => false,
])
@php
    $resolvedSize = \Esoboy\Ui\Support\ComponentSize::resolve($size, 'md', \Esoboy\Ui\Support\ComponentSize::CONTROL);
    $isLengthAware = $paginator instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator;
    $isSimplePaginator = $paginator instanceof \Illuminate\Contracts\Pagination\Paginator && ! $isLengthAware;
    $isCursorPaginator = $paginator instanceof \Illuminate\Contracts\Pagination\CursorPaginator;
    $isAnyPaginator = $isLengthAware || $isSimplePaginator || $isCursorPaginator;

    $shouldNavigate = (bool) $navigate || $attributes->has('wire:navigate');

    if (is_string($pageName) && $pageName !== '') {
        $resolvedPageName = $pageName;
    } elseif ($paginator instanceof \Illuminate\Pagination\AbstractPaginator) {
        $resolvedPageName = $paginator->getPageName();
    } elseif ($paginator instanceof \Illuminate\Pagination\AbstractCursorPaginator) {
        $resolvedPageName = $paginator->getCursorName();
    } else {
        $resolvedPageName = $isCursorPaginator ? 'cursor' : 'page';
    }

    $pageNameSafe = addslashes($resolvedPageName);
    $elements = [];
    $current = 1;
    $last = 1;

    if ($isLengthAware) {
        if ($onEachSide !== null && method_exists($paginator, 'onEachSide')) {
            $paginator->onEachSide(max(0, (int) $onEachSide));
        }
        $current = $paginator->currentPage();
        $last = $paginator->lastPage();
        $window = \Illuminate\Pagination\UrlWindow::make($paginator);
        $elements = array_filter([
            $window['first'],
            is_array($window['slider']) ? '...' : null,
            $window['slider'],
            is_array($window['last']) ? '...' : null,
            $window['last'],
        ]);
    }

    $hasPages = $isAnyPaginator ? $paginator->hasPages() : true;
    $summaryText = ($summary && $isLengthAware)
        ? ($paginator->firstItem() !== null
            ? __('ui::ui.pagination_showing', ['from' => $paginator->firstItem(), 'to' => $paginator->lastItem(), 'total' => $paginator->total()])
            : trans_choice('ui::ui.table_total', $paginator->total(), ['count' => $paginator->total()]))
        : null;
@endphp
<?php if (! $isAnyPaginator): ?>
<nav {{ $attributes->except(['wire:navigate'])->merge([
    'data-slot' => 'pagination',
    'data-size' => $resolvedSize,
    'role' => 'navigation',
    'aria-label' => __('ui::ui.pagination'),
]) }}>{{ $slot }}</nav>
<?php elseif ($hasPages): ?>
<nav {{ $attributes->except(['wire:navigate'])->merge([
    'data-slot' => 'pagination',
    'data-size' => $resolvedSize,
    'data-jumpable' => ($jumpable && $isLengthAware) ? true : null,
    'data-has-summary' => ($summary && $isLengthAware) ? true : null,
    'role' => 'navigation',
    'aria-label' => __('ui::ui.pagination'),
]) }}>
    <?php if ($summaryText !== null): ?>
        <p data-slot="pagination-summary">{{ $summaryText }}</p>
    <?php endif; ?>

    <x-ui::pagination.content>
        <x-ui::pagination.item>
            <?php if ($isCursorPaginator): ?>
                <?php
                    $prevCursor = $paginator->previousCursor()?->encode();
                ?>
                <?php if ($livewire): ?>
                    <x-ui::pagination.previous
                        :disabled="$paginator->onFirstPage() || $prevCursor === null"
                        wire:click="setPage('{{ addslashes((string) $prevCursor) }}', '{{ $pageNameSafe }}')"
                    />
                <?php else: ?>
                    <x-ui::pagination.previous
                        :href="$paginator->previousPageUrl()"
                        :disabled="$paginator->onFirstPage()"
                        rel="prev"
                        :navigate="$shouldNavigate"
                    />
                <?php endif; ?>
            <?php elseif ($livewire): ?>
                <x-ui::pagination.previous
                    :disabled="$paginator->onFirstPage()"
                    wire:click="previousPage('{{ $pageNameSafe }}')"
                />
            <?php else: ?>
                <x-ui::pagination.previous
                    :href="$paginator->previousPageUrl()"
                    :disabled="$paginator->onFirstPage()"
                    rel="prev"
                    :navigate="$shouldNavigate"
                />
            <?php endif; ?>
        </x-ui::pagination.item>

        <?php if ($isLengthAware): ?>
            <?php foreach ($elements as $elementIndex => $element): ?>
                <?php if (is_string($element)): ?>
                    <x-ui::pagination.item wire:key="paginator-{{ $resolvedPageName }}-ellipsis-{{ $elementIndex }}">
                        <x-ui::pagination.ellipsis />
                    </x-ui::pagination.item>
                <?php elseif (is_array($element)): ?>
                    <?php foreach ($element as $page => $url): ?>
                        <x-ui::pagination.item wire:key="paginator-{{ $resolvedPageName }}-page-{{ $page }}">
                            <?php if ($livewire): ?>
                                <x-ui::pagination.link
                                    :active="(int) $page === $current"
                                    wire:click="gotoPage({{ (int) $page }}, '{{ $pageNameSafe }}')"
                                >{{ $page }}</x-ui::pagination.link>
                            <?php else: ?>
                                <x-ui::pagination.link
                                    :href="(string) $url"
                                    :active="(int) $page === $current"
                                    :navigate="$shouldNavigate"
                                >{{ $page }}</x-ui::pagination.link>
                            <?php endif; ?>
                        </x-ui::pagination.item>
                    <?php endforeach; ?>
                <?php endif; ?>
            <?php endforeach; ?>
        <?php endif; ?>

        <x-ui::pagination.item>
            <?php if ($isCursorPaginator): ?>
                <?php
                    $nextCursor = $paginator->nextCursor()?->encode();
                ?>
                <?php if ($livewire): ?>
                    <x-ui::pagination.next
                        :disabled="! $paginator->hasMorePages() || $nextCursor === null"
                        wire:click="setPage('{{ addslashes((string) $nextCursor) }}', '{{ $pageNameSafe }}')"
                    />
                <?php else: ?>
                    <x-ui::pagination.next
                        :href="$paginator->nextPageUrl()"
                        :disabled="! $paginator->hasMorePages()"
                        rel="next"
                        :navigate="$shouldNavigate"
                    />
                <?php endif; ?>
            <?php elseif ($livewire): ?>
                <x-ui::pagination.next
                    :disabled="! $paginator->hasMorePages()"
                    wire:click="nextPage('{{ $pageNameSafe }}')"
                />
            <?php else: ?>
                <x-ui::pagination.next
                    :href="$paginator->nextPageUrl()"
                    :disabled="! $paginator->hasMorePages()"
                    rel="next"
                    :navigate="$shouldNavigate"
                />
            <?php endif; ?>
        </x-ui::pagination.item>
    </x-ui::pagination.content>

    <?php if ($jumpable && $isLengthAware && $last > 0): ?>
        <x-ui::pagination.jump
            :current="$current"
            :last="$last"
            :size="$resolvedSize"
            :page-name="$resolvedPageName"
        />
    <?php endif; ?>
</nav>
<?php endif; ?>
