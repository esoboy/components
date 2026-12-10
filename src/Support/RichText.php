<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Support\HtmlString;
use League\CommonMark\Environment\Environment;
use League\CommonMark\Extension\Autolink\AutolinkExtension;
use League\CommonMark\Extension\CommonMark\CommonMarkCoreExtension;
use League\CommonMark\Extension\Strikethrough\StrikethroughExtension;
use League\CommonMark\Extension\Table\TableExtension;
use League\CommonMark\Extension\TaskList\TaskListExtension;
use League\CommonMark\MarkdownConverter;
use Stringable;

final class RichText
{
    /** @var list<string> */
    public const array INPUT_TYPES = ['html', 'markdown'];

    /** @var list<string> */
    public const array OUTPUT_TYPES = ['html', 'markdown'];

    private static ?MarkdownConverter $safeMarkdownConverter = null;

    private static ?MarkdownConverter $rawHtmlMarkdownConverter = null;

    /**
     * @return 'html'|'markdown'
     */
    public static function resolveFormat(mixed $format, string $attribute = 'input-type'): string
    {
        return ContentFormat::resolve($format, $attribute)->value;
    }

    /**
     * @return 'html'|'markdown'
     */
    public static function resolveInputType(mixed $inputType): string
    {
        return ContentFormat::resolve($inputType, 'input-type')->value;
    }

    /**
     * @return 'html'|'markdown'
     */
    public static function resolveOutputType(mixed $outputType): string
    {
        return ContentFormat::resolve($outputType, 'output-type')->value;
    }

    /**
     * Convert Markdown safely by default (`html_input => 'strip'`, `allow_unsafe_links => false`),
     * or allow trusted embedded HTML when `$allowHtml` is explicitly opted into.
     * Explicit `html` input-type passes HTML through untouched (host-owned sanitization).
     */
    public static function toHtml(
        string|Stringable|Htmlable|null $content,
        string $inputType,
        bool $allowHtml = false,
    ): string {
        $resolved = ContentFormat::resolve($inputType, 'input-type');

        if ($content === null) {
            return '';
        }

        $raw = $content instanceof Htmlable ? $content->toHtml() : (string) $content;

        if (trim($raw) === '') {
            return '';
        }

        if ($resolved === ContentFormat::Html) {
            return $raw;
        }

        return trim((string) self::markdownConverter($allowHtml)->convert($raw));
    }

    /**
     * Render Markdown or HTML content into an HtmlString for Blade output.
     */
    public static function render(
        string|Stringable|Htmlable|null $content,
        string $inputType,
        bool $allowHtml = false,
    ): HtmlString {
        return new HtmlString(self::toHtml($content, $inputType, $allowHtml));
    }

    /**
     * Render an explicit Markdown default slot after stripping Livewire morph markers,
     * reversing Blade HTML entity encoding, and normalizing template indentation.
     * Safe by default (`$allowHtml = false`) so interpolated `{{ $userContent }}` cannot execute XSS.
     */
    public static function renderSlot(mixed $slot, bool $allowHtml = false): HtmlString
    {
        if ($slot === null) {
            return new HtmlString('');
        }

        $raw = $slot instanceof Htmlable
            ? $slot->toHtml()
            : ($slot instanceof Stringable || is_scalar($slot) ? (string) $slot : '');

        $decoded = html_entity_decode(
            UiAttributes::stripMorphMarkers($raw),
            ENT_QUOTES | ENT_HTML5,
            'UTF-8',
        );

        return self::render(self::dedent($decoded), ContentFormat::Markdown->value, $allowHtml);
    }

    private static function markdownConverter(bool $allowHtml): MarkdownConverter
    {
        if ($allowHtml) {
            if (self::$rawHtmlMarkdownConverter instanceof MarkdownConverter) {
                return self::$rawHtmlMarkdownConverter;
            }

            return self::$rawHtmlMarkdownConverter = self::createMarkdownConverter('allow');
        }

        if (self::$safeMarkdownConverter instanceof MarkdownConverter) {
            return self::$safeMarkdownConverter;
        }

        return self::$safeMarkdownConverter = self::createMarkdownConverter('strip');
    }

    private static function createMarkdownConverter(string $htmlInput): MarkdownConverter
    {
        $environment = new Environment([
            'html_input' => $htmlInput,
            'allow_unsafe_links' => false,
        ]);
        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new AutolinkExtension);
        $environment->addExtension(new StrikethroughExtension);
        $environment->addExtension(new TableExtension);
        $environment->addExtension(new TaskListExtension);

        return new MarkdownConverter($environment);
    }

    private static function dedent(string $text): string
    {
        $normalized = preg_replace('/\r\n?/', "\n", $text) ?? $text;
        $lines = explode("\n", $normalized);

        while ($lines !== [] && trim($lines[0]) === '') {
            array_shift($lines);
        }

        while ($lines !== [] && trim($lines[array_key_last($lines)]) === '') {
            array_pop($lines);
        }

        if ($lines === []) {
            return '';
        }

        $firstIndent = strspn($lines[0], " \t");
        if (count($lines) === 1) {
            return substr($lines[0], $firstIndent);
        }

        $restMinIndent = null;
        for ($i = 1, $count = count($lines); $i < $count; $i++) {
            if (trim($lines[$i]) === '') {
                continue;
            }
            $indent = strspn($lines[$i], " \t");
            $restMinIndent = $restMinIndent === null ? $indent : min($restMinIndent, $indent);
        }

        if ($restMinIndent === null) {
            return substr($lines[0], $firstIndent);
        }

        if ($firstIndent === 0) {
            if ($restMinIndent < 4) {
                return implode("\n", $lines);
            }

            for ($i = 1, $count = count($lines); $i < $count; $i++) {
                if (trim($lines[$i]) !== '') {
                    $lines[$i] = substr($lines[$i], min($restMinIndent, strspn($lines[$i], " \t")));
                }
            }

            return implode("\n", $lines);
        }

        if ($restMinIndent >= $firstIndent) {
            return implode("\n", array_map(
                static fn (string $line): string => trim($line) === ''
                    ? ''
                    : substr($line, min($firstIndent, strspn($line, " \t"))),
                $lines,
            ));
        }

        $lines[0] = substr($lines[0], $firstIndent);

        return implode("\n", $lines);
    }
}
