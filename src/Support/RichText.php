<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Illuminate\Contracts\Support\Htmlable;
use Illuminate\Support\HtmlString;
use InvalidArgumentException;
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

    private static ?MarkdownConverter $markdownConverter = null;

    /**
     * @return 'html'|'markdown'
     */
    public static function resolveFormat(mixed $format, string $attribute = 'input-type'): string
    {
        if ($format === null || $format === '') {
            throw new InvalidArgumentException(sprintf(
                'Missing required %s. Expected one of: %s.',
                $attribute,
                implode(', ', self::INPUT_TYPES),
            ));
        }

        if (! is_string($format) || ! in_array($format, self::INPUT_TYPES, true)) {
            $formatted = is_scalar($format) ? (string) $format : get_debug_type($format);

            throw new InvalidArgumentException(sprintf(
                'Invalid %s [%s]. Expected one of: %s.',
                $attribute,
                $formatted,
                implode(', ', self::INPUT_TYPES),
            ));
        }

        return $format === 'html' ? 'html' : 'markdown';
    }

    /**
     * @return 'html'|'markdown'
     */
    public static function resolveInputType(mixed $inputType): string
    {
        return self::resolveFormat($inputType, 'input-type');
    }

    /**
     * @return 'html'|'markdown'
     */
    public static function resolveOutputType(mixed $outputType): string
    {
        return self::resolveFormat($outputType, 'output-type');
    }

    /**
     * Convert Markdown or pass through HTML content without performing HTML sanitization.
     * Host applications remain responsible for sanitizing untrusted content.
     */
    public static function toHtml(string|Stringable|Htmlable|null $content, string $inputType): string
    {
        $resolved = self::resolveInputType($inputType);

        if ($content === null) {
            return '';
        }

        $raw = $content instanceof Htmlable ? $content->toHtml() : (string) $content;

        if (trim($raw) === '') {
            return '';
        }

        if ($resolved === 'html') {
            return $raw;
        }

        return trim((string) self::markdownConverter()->convert($raw));
    }

    /**
     * Render Markdown or HTML content into an HtmlString for Blade output.
     */
    public static function render(string|Stringable|Htmlable|null $content, string $inputType): HtmlString
    {
        return new HtmlString(self::toHtml($content, $inputType));
    }

    /**
     * Render an explicit Markdown default slot after stripping Livewire morph markers,
     * reversing Blade HTML entity encoding, and normalizing template indentation.
     */
    public static function renderSlot(mixed $slot): HtmlString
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

        return self::render(self::dedent($decoded), 'markdown');
    }

    private static function markdownConverter(): MarkdownConverter
    {
        if (self::$markdownConverter instanceof MarkdownConverter) {
            return self::$markdownConverter;
        }

        $environment = new Environment([
            'html_input' => 'allow',
            'allow_unsafe_links' => true,
        ]);
        $environment->addExtension(new CommonMarkCoreExtension);
        $environment->addExtension(new AutolinkExtension);
        $environment->addExtension(new StrikethroughExtension);
        $environment->addExtension(new TableExtension);
        $environment->addExtension(new TaskListExtension);

        return self::$markdownConverter = new MarkdownConverter($environment);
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
