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
    $isLivewire = \Esoboy\Ui\Support\UiAttributes::resolveBool($livewire);
    $isSummary = \Esoboy\Ui\Support\UiAttributes::resolveBool($summary);
    $isJumpable = \Esoboy\Ui\Support\UiAttributes::resolveBool($jumpable);
    $isLengthAware = $paginator instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator;
    $isSimplePaginator = $paginator instanceof \Illuminate\Contracts\Pagination\Paginator && ! $isLengthAware;
    $isCursorPaginator = $paginator instanceof \Illuminate\Contracts\Pagination\CursorPaginator;
    $isAnyPaginator = $isLengthAware || $isSimplePaginator || $isCursorPaginator;

    $navigateBag = $attributes->whereStartsWith('wire:navigate');
    $shouldNavigate = \Esoboy\Ui\Support\UiAttributes::resolveBool($navigate) || $navigateBag->isNotEmpty();
    $navKeys = array_keys($navigateBag->getAttributes());

    if (is_string($pageName) && $pageName !== '') {
        $resolvedPageName = $pageName;
    } elseif ($paginator instanceof \Illuminate\Pagination\AbstractPaginator) {
        $resolvedPageName = $paginator->getPageName();
    } elseif ($paginator instanceof \Illuminate\Pagination\AbstractCursorPaginator) {
        $resolvedPageName = $paginator->getCursorName();
    } else {
        $resolvedPageName = $isCursorPaginator ? 'cursor' : 'page';
    }

    $pageNameJs = \Illuminate\Support\Js::from($resolvedPageName);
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
    $summaryText = ($isSummary && $isLengthAware)
        ? \Esoboy\Ui\Support\PaginatorSummary::resolve($paginator)->text
        : null;
@endphp
<?php if (! $isAnyPaginator): ?>
<nav {{ $attributes->except($navKeys)->merge([
    'data-slot' => 'pagination',
    'data-size' => $resolvedSize,
    'role' => 'navigation',
    'aria-label' => __('ui::ui.pagination'),
]) }}>{{ $slot }}</nav>
<?php elseif ($hasPages): ?>
<nav {{ $attributes->except($navKeys)->merge([
    'data-slot' => 'pagination',
    'data-size' => $resolvedSize,
    'data-jumpable' => ($isJumpable && $isLengthAware) ? true : null,
    'data-has-summary' => ($isSummary && $isLengthAware) ? true : null,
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
                    $prevCursorJs = \Illuminate\Support\Js::from((string) $prevCursor);
                ?>
                <?php if ($isLivewire): ?>
                    <x-ui::pagination.previous
                        :disabled="$paginator->onFirstPage() || $prevCursor === null"
                        wire:click="setPage({{ $prevCursorJs }}, {{ $pageNameJs }})"
                    />
                <?php else: ?>
                    <x-ui::pagination.previous
                        :href="$paginator->previousPageUrl()"
                        :disabled="$paginator->onFirstPage()"
                        rel="prev"
                        :navigate="$shouldNavigate"
                    />
                <?php endif; ?>
            <?php elseif ($isLivewire): ?>
                <x-ui::pagination.previous
                    :disabled="$paginator->onFirstPage()"
                    wire:click="previousPage({{ $pageNameJs }})"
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
                            <?php if ($isLivewire): ?>
                                <x-ui::pagination.link
                                    :active="(int) $page === $current"
                                    wire:click="gotoPage({{ (int) $page }}, {{ $pageNameJs }})"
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
                    $nextCursorJs = \Illuminate\Support\Js::from((string) $nextCursor);
                ?>
                <?php if ($isLivewire): ?>
                    <x-ui::pagination.next
                        :disabled="! $paginator->hasMorePages() || $nextCursor === null"
                        wire:click="setPage({{ $nextCursorJs }}, {{ $pageNameJs }})"
                    />
                <?php else: ?>
                    <x-ui::pagination.next
                        :href="$paginator->nextPageUrl()"
                        :disabled="! $paginator->hasMorePages()"
                        rel="next"
                        :navigate="$shouldNavigate"
                    />
                <?php endif; ?>
            <?php elseif ($isLivewire): ?>
                <x-ui::pagination.next
                    :disabled="! $paginator->hasMorePages()"
                    wire:click="nextPage({{ $pageNameJs }})"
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

    <?php if ($isJumpable && $isLengthAware && $last > 0): ?>
        <x-ui::pagination.jump
            :current="$current"
            :last="$last"
            :size="$resolvedSize"
            :page-name="$resolvedPageName"
        />
    <?php endif; ?>
</nav>
<?php endif; ?>
