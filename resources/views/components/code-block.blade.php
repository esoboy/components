@blaze
@props([
    'code' => null,
    'title' => null,
    'language' => null,
    'copyable' => true,
    'wrap' => false,
    'lineNumbers' => false,
])
@php
    if ($code !== null) {
        $rawCode = (string) $code;
    } else {
        $rawCode = trim(html_entity_decode((string) $slot, ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }
    $normalizedCode = preg_replace('/\r\n?/', "\n", $rawCode) ?? $rawCode;
    $hasTitle = is_string($title) && trim($title) !== '';
    $hasLanguage = is_string($language) && trim($language) !== '';
    $hasHeader = $hasTitle || $hasLanguage || isset($actions);
    $showNumbers = (bool) $lineNumbers;
    $numberedHtml = $showNumbers
        ? implode("\n", array_map(
            static fn (string $line): string => '<span data-slot="code-block-line">'.e($line).'</span>',
            explode("\n", $normalizedCode),
        ))
        : '';
    $copyLabel = __('ui::ui.copy');
    $copiedLabel = __('ui::ui.copied');
    $copyLabelJs = \Illuminate\Support\Js::from($copyLabel);
    $copiedLabelJs = \Illuminate\Support\Js::from($copiedLabel);
    $meta = array_filter([
        'data-slot' => 'code-block',
        'data-wrap' => $wrap ? '' : null,
        'data-numbered' => $showNumbers ? '' : null,
    ], static fn (mixed $v): bool => $v !== null);
@endphp
<div x-data="uiCodeBlock()" {{ $attributes->merge($meta) }}>
    @if ($hasHeader)
        <div data-slot="code-block-header">
            <div data-slot="code-block-heading">
                @if ($hasTitle)
                    <span data-slot="code-block-title">{{ $title }}</span>
                @endif
                @if ($hasLanguage)
                    <span data-slot="code-block-language">{{ $language }}</span>
                @endif
            </div>
            @if (isset($actions) || $copyable)
                <div data-slot="code-block-actions">
                    @isset($actions)
                        {{ $actions }}
                    @endisset
                    @if ($copyable)
                        <button
                            type="button"
                            data-slot="code-block-copy"
                            x-on:click="copy()"
                            x-bind:data-copied="copied ? '' : null"
                            x-bind:aria-label="copied ? {{ $copiedLabelJs }} : {{ $copyLabelJs }}"
                            aria-label="{{ $copyLabel }}"
                        >
                            <x-ui::icon name="copy" size="xs" x-show="!copied" />
                            <x-ui::icon name="check" size="xs" x-show="copied" x-cloak />
                            <span x-show="!copied">{{ $copyLabel }}</span>
                            <span x-show="copied" x-cloak>{{ $copiedLabel }}</span>
                        </button>
                    @endif
                </div>
            @endif
        </div>
    @endif
    <div data-slot="code-block-body">
        @if (! $hasHeader && $copyable)
            <div data-slot="code-block-floating-actions" x-bind:data-copied="copied ? '' : null">
                <button
                    type="button"
                    data-slot="code-block-copy"
                    x-on:click="copy()"
                    x-bind:data-copied="copied ? '' : null"
                    x-bind:aria-label="copied ? {{ $copiedLabelJs }} : {{ $copyLabelJs }}"
                    aria-label="{{ $copyLabel }}"
                >
                    <x-ui::icon name="copy" size="xs" x-show="!copied" />
                    <x-ui::icon name="check" size="xs" x-show="copied" x-cloak />
                    <span x-show="!copied">{{ $copyLabel }}</span>
                    <span x-show="copied" x-cloak>{{ $copiedLabel }}</span>
                </button>
            </div>
        @endif
        <pre data-slot="code-block-pre" tabindex="0" dir="ltr"><code x-ref="code" data-slot="code-block-code">@if ($showNumbers){!! $numberedHtml !!}@else{{ $normalizedCode }}@endif</code></pre>
    </div>
    @if ($copyable)
        <span data-slot="sr-only" aria-live="polite" x-text="copied ? {{ $copiedLabelJs }} : ''"></span>
    @endif
</div>
