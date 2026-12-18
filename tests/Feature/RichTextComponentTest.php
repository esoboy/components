<?php

declare(strict_types=1);

use Esoboy\Ui\Support\RichText;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\HtmlString;
use Livewire\Component;
use Livewire\Livewire;

it('reuses published Markdown with the same output and filtering as a fresh render', function (): void {
    $source = "## Post\n\n[Read](/article)\n\n<script>alert(1)</script>\n\n[Unsafe](javascript:alert(1))";
    $prepared = RichText::toHtml($source, 'markdown', false);
    $live = Blade::render('<x-ui::rich-text input-type="markdown" :value="$source" />', compact('source'));
    $published = Blade::render('<x-ui::rich-text input-type="html" :value="$html" />', [
        'html' => new HtmlString($prepared),
    ]);

    expect($published)->toBe($live)
        ->toContain('href="/article"')
        ->not->toContain('<script>', 'javascript:');
});

it('strictly validates explicit html and markdown formats and rejects missing, auto, or invalid values', function (): void {
    expect(RichText::resolveInputType('html'))->toBe('html')
        ->and(RichText::resolveInputType('markdown'))->toBe('markdown')
        ->and(RichText::resolveOutputType('html'))->toBe('html')
        ->and(RichText::resolveOutputType('markdown'))->toBe('markdown');

    expect(fn () => RichText::resolveInputType(null))
        ->toThrow(InvalidArgumentException::class, 'Missing required input-type. Expected one of: html, markdown.')
        ->and(fn () => RichText::resolveInputType(''))
        ->toThrow(InvalidArgumentException::class, 'Missing required input-type. Expected one of: html, markdown.')
        ->and(fn () => RichText::resolveInputType('auto'))
        ->toThrow(InvalidArgumentException::class, 'Invalid input-type [auto]. Expected one of: html, markdown.')
        ->and(fn () => RichText::resolveInputType('unknown'))
        ->toThrow(InvalidArgumentException::class, 'Invalid input-type [unknown]. Expected one of: html, markdown.')
        ->and(fn () => RichText::resolveInputType(123))
        ->toThrow(InvalidArgumentException::class, 'Invalid input-type [123]. Expected one of: html, markdown.')
        ->and(fn () => RichText::resolveOutputType(null))
        ->toThrow(InvalidArgumentException::class, 'Missing required output-type. Expected one of: html, markdown.')
        ->and(fn () => RichText::resolveOutputType('auto'))
        ->toThrow(InvalidArgumentException::class, 'Invalid output-type [auto]. Expected one of: html, markdown.')
        ->and(fn () => RichText::toHtml('', 'auto'))
        ->toThrow(InvalidArgumentException::class, 'Invalid input-type [auto]. Expected one of: html, markdown.')
        ->and(fn () => RichText::render(null, 'auto'))
        ->toThrow(InvalidArgumentException::class, 'Invalid input-type [auto]. Expected one of: html, markdown.');
});

it('rejects x-ui::rich-text without explicit html or markdown input-type for both value and default slot usage', function (): void {
    $assertInvalidInputType = static function (callable $render, string $expectedMessage): void {
        try {
            $render();
            test()->fail('Expected InvalidArgumentException to be thrown.');
        } catch (Throwable $e) {
            $root = $e instanceof InvalidArgumentException ? $e : $e->getPrevious();
            expect($root)->toBeInstanceOf(InvalidArgumentException::class)
                ->and($root->getMessage())->toContain($expectedMessage);
        }
    };

    $assertInvalidInputType(
        fn () => Blade::render('<x-ui::rich-text :value="$content" />', ['content' => '<p>Hi</p>']),
        'Missing required input-type. Expected one of: html, markdown.',
    );

    $assertInvalidInputType(
        fn () => Blade::render('<x-ui::rich-text><p>Slot without input-type</p></x-ui::rich-text>'),
        'Missing required input-type. Expected one of: html, markdown.',
    );

    $assertInvalidInputType(
        fn () => Blade::render('<x-ui::rich-text input-type="auto" :value="$content" />', ['content' => '# Title']),
        'Invalid input-type [auto]. Expected one of: html, markdown.',
    );

    $assertInvalidInputType(
        fn () => Blade::render('<x-ui::rich-text input-type="plain"><p>Hi</p></x-ui::rich-text>'),
        'Invalid input-type [plain]. Expected one of: html, markdown.',
    );
});

it('strips raw HTML and unsafe links in Markdown by default and supports explicit allow-html opt-in', function (): void {
    $untrusted = "# Hello\n\n<script>alert(1)</script>\n\n[Click](javascript:alert(1))\n\nSafe **bold**.";

    $safeRendered = Blade::render(
        '<x-ui::rich-text :value="$content" input-type="markdown" />',
        ['content' => $untrusted],
    );

    expect($safeRendered)
        ->toContain('<h1>Hello</h1>')
        ->toContain('<strong>bold</strong>')
        ->not->toContain('<script>')
        ->not->toContain('javascript:');

    $slotSafe = Blade::render(<<<'BLADE'
        <x-ui::rich-text input-type="markdown">{{ $userBio }}</x-ui::rich-text>
    BLADE, ['userBio' => '<img src=x onerror=alert(1)> [bad](javascript:alert(1)) **ok**']);

    expect($slotSafe)
        ->toContain('<strong>ok</strong>')
        ->not->toContain('<img')
        ->not->toContain('onerror')
        ->not->toContain('javascript:');

    $markdown = <<<'MD'
# Release Notes

Paragraph with **bold**, *italic*, ~~deprecated~~, `inline()`, and https://example.com.

- [x] Done task
- [ ] Pending task

| Name | Align | Value |
| :--- | :---: | ---: |
| Alpha | Center | 42 |

<div><video src="https://example.com/demo.mp4" controls data-display-size="md"></video></div>

<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" width="640" height="360"></iframe>

<details open><summary>More</summary><div><p>Extra</p></div></details>
MD;

    $mdHtml = Blade::render(
        '<x-ui::rich-text :value="$content" input-type="markdown" allow-html />',
        ['content' => $markdown],
    );

    expect($mdHtml)
        ->toContain('data-slot="rich-text"')
        ->toContain('data-size="md"')
        ->toContain('<h1>Release Notes</h1>')
        ->toContain('<strong>bold</strong>')
        ->toContain('<em>italic</em>')
        ->toContain('<del>deprecated</del>')
        ->toContain('<code>inline()</code>')
        ->toContain('<a href="https://example.com">https://example.com</a>')
        ->toContain('type="checkbox"')
        ->toContain('checked=""')
        ->toContain('<th align="center">Align</th>')
        ->toContain('<td align="right">42</td>')
        ->toContain('<video src="https://example.com/demo.mp4" controls data-display-size="md"></video>')
        ->toContain('<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" width="640" height="360"></iframe>')
        ->toContain('<details open><summary>More</summary><div><p>Extra</p></div></details>')
        ->not->toContain('&lt;iframe')
        ->not->toMatch('/\bclass\s*=/');

    $hybridStartingWithHtml = "<div><audio src=\"https://example.com/clip.mp3\" controls></audio></div>\n\n## After Audio\n\n**Bold**";

    $explicitMdHtml = Blade::render(
        '<x-ui::rich-text :value="$content" input-type="markdown" allow-html size="lg" />',
        ['content' => $hybridStartingWithHtml],
    );

    expect($explicitMdHtml)
        ->toContain('data-size="lg"')
        ->toContain('<audio src="https://example.com/clip.mp3" controls></audio>')
        ->toContain('<h2>After Audio</h2>')
        ->toContain('<strong>Bold</strong>');
});

it('passes through HTML values without conversion or sanitization when input-type is html', function (): void {
    $richHtml = '<h2 data-id="intro">Welcome</h2><p style="text-align: center">Hello *world*</p>';

    $rendered = Blade::render(
        '<x-ui::rich-text :value="$content" input-type="html" />',
        ['content' => $richHtml],
    );
    expect($rendered)
        ->toContain($richHtml)
        ->not->toContain('<em>world</em>');

    $plainAsHtml = Blade::render(
        '<x-ui::rich-text :value="$content" input-type="html" />',
        ['content' => '# Keep literal *markdown*'],
    );
    expect($plainAsHtml)
        ->toContain('# Keep literal *markdown*')
        ->not->toContain('<h1>')
        ->not->toContain('<em>');

    $htmlableRendered = Blade::render(
        '<x-ui::rich-text :value="$content" input-type="html" />',
        ['content' => new HtmlString('<p>From HtmlString</p>')],
    );
    expect($htmlableRendered)->toContain('<p>From HtmlString</p>');
});

it('preserves default slot passthrough when value is omitted and input-type is html', function (): void {
    $passthrough = Blade::render(<<<'BLADE'
        <x-ui::rich-text input-type="html" size="sm">
            # Raw text stays untouched in default slot
            <p>Rich slot content</p>
        </x-ui::rich-text>
    BLADE);

    expect($passthrough)
        ->toContain('data-slot="rich-text"')
        ->toContain('data-size="sm"')
        ->toContain('# Raw text stays untouched in default slot')
        ->toContain('<p>Rich slot content</p>')
        ->not->toContain('<h1>');

    $explicitHtmlSlot = Blade::render(<<<'BLADE'
        <x-ui::rich-text input-type="html">
            **Not converted**
        </x-ui::rich-text>
    BLADE);

    expect($explicitHtmlSlot)
        ->toContain('**Not converted**')
        ->not->toContain('<strong>');

    $nullValueFallback = Blade::render(<<<'BLADE'
        <x-ui::rich-text :value="$body" input-type="html">
            <p>Empty fallback</p>
        </x-ui::rich-text>
    BLADE, ['body' => null]);

    expect($nullValueFallback)->toContain('<p>Empty fallback</p>');

    $emptyValue = Blade::render(<<<'BLADE'
        <x-ui::rich-text :value="$body" input-type="html">
            <p>Should not show</p>
        </x-ui::rich-text>
    BLADE, ['body' => '']);

    expect($emptyValue)->not->toContain('Should not show');
});

it('parses Markdown default slot when input-type is markdown without double-escaping or indentation breaks', function (): void {
    $inlineIndented = Blade::render(<<<'BLADE'
        <div>
            <x-ui::rich-text input-type="markdown">
                ## Inline Heading

                - Parent
                  - Child
            </x-ui::rich-text>
        </div>
    BLADE);

    expect($inlineIndented)
        ->toContain('<h2>Inline Heading</h2>')
        ->toContain('<ul>')
        ->toContain('<li>Parent')
        ->toContain('<li>Child</li>')
        ->not->toContain('<pre><code>');

    $markdown = "> Quote with `a < b & c > d`\n\n- Parent\n  - Child";
    $interpolatedSlot = Blade::render(<<<'BLADE'
        <div>
            <x-ui::rich-text input-type="markdown">
                {{ $markdown }}
            </x-ui::rich-text>
        </div>
    BLADE, ['markdown' => $markdown]);

    expect($interpolatedSlot)
        ->toContain('<blockquote>')
        ->toContain('<code>a &lt; b &amp; c &gt; d</code>')
        ->not->toContain('&amp;lt;')
        ->not->toContain('&amp;amp;')
        ->toContain('<li>Parent')
        ->toContain('<li>Child</li>');
});

it('updates reactively inside a Livewire 4 component when switching between explicit Markdown and HTML input types', function (): void {
    $component = new class extends Component
    {
        public string $body = "## Initial Markdown\n\n**Bold**";

        public string $inputType = 'markdown';

        public function switchToHtml(): void
        {
            $this->inputType = 'html';
            $this->body = '<h3>Updated HTML</h3><p>Rich text body</p>';
        }

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::rich-text :value="$body" :input-type="$inputType" allow-html />
                </div>
            BLADE;
        }
    };

    Livewire::test($component)
        ->assertSeeHtml('<h2>Initial Markdown</h2>')
        ->assertSeeHtml('<strong>Bold</strong>')
        ->call('switchToHtml')
        ->assertSeeHtml('<h3>Updated HTML</h3>')
        ->assertSeeHtml('<p>Rich text body</p>')
        ->set('inputType', 'markdown')
        ->set('body', "<div><video src=\"https://example.com/v.mp4\" controls></video></div>\n\n- [x] Shipped")
        ->assertSeeHtml('<video src="https://example.com/v.mp4" controls></video>')
        ->assertSeeHtml('type="checkbox"');
});
