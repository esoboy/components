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
        $rawCode = trim(html_entity_decode(
            \Esoboy\Ui\Support\UiAttributes::stripMorphMarkers((string) $slot),
            ENT_QUOTES | ENT_HTML5,
            'UTF-8',
        ));
    }
    $normalizedCode = preg_replace('/\r\n?/', "\n", $rawCode) ?? $rawCode;
    $hasTitle = is_string($title) && trim($title) !== '';
    $hasLanguage = is_string($language) && trim($language) !== '';
    $hasActions = isset($actions) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($actions);
    $hasHeader = $hasTitle || $hasLanguage || $hasActions;
    $showNumbers = (bool) $lineNumbers;
    $numberedHtml = $showNumbers
        ? implode("\n", array_map(
            static fn (string $line): string => '<span data-slot="code-block-line">'.e($line).'</span>',
            explode("\n", $normalizedCode),
        ))
        : '';
    $codeOutput = $showNumbers ? new \Illuminate\Support\HtmlString($numberedHtml) : $normalizedCode;
    $copyLabel = __('ui::ui.copy');
    $copiedLabel = __('ui::ui.copied');
    $copyLabelJs = \Illuminate\Support\Js::from($copyLabel);
    $copiedLabelJs = \Illuminate\Support\Js::from($copiedLabel);
    $meta = \Esoboy\Ui\Support\UiAttributes::slot(
        slot: 'code-block',
        extra: [
            'data-wrap' => $wrap ? '' : null,
            'data-numbered' => $showNumbers ? '' : null,
        ],
    );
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
            @if ($hasActions || $copyable)
                <div data-slot="code-block-actions">
                    {{ $actions ?? '' }}
                    @if ($copyable)
                        @include('ui::partials.code-copy-button', [
                            'copyLabel' => $copyLabel,
                            'copiedLabel' => $copiedLabel,
                            'copyLabelJs' => $copyLabelJs,
                            'copiedLabelJs' => $copiedLabelJs,
                        ])
                    @endif
                </div>
            @endif
        </div>
    @endif
    <div data-slot="code-block-body">
        @if (! $hasHeader && $copyable)
            <div data-slot="code-block-floating-actions" x-bind:data-copied="copied ? '' : null">
                @include('ui::partials.code-copy-button', [
                    'copyLabel' => $copyLabel,
                    'copiedLabel' => $copiedLabel,
                    'copyLabelJs' => $copyLabelJs,
                    'copiedLabelJs' => $copiedLabelJs,
                ])
            </div>
        @endif
        <pre data-slot="code-block-pre" tabindex="0" dir="ltr"><code x-ref="code" data-slot="code-block-code">{{ $codeOutput }}</code></pre>
    </div>
    @if ($copyable)
        <span data-slot="sr-only" aria-live="polite" x-text="copied ? {{ $copiedLabelJs }} : ''"></span>
    @endif
</div>
