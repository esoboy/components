<?php

declare(strict_types=1);

use Esoboy\Ui\Support\QrCode;
use Illuminate\Support\Facades\Blade;
use Livewire\Component;
use Livewire\Livewire;

it('keeps fixed QR output identical to a dynamic value and updates dynamic links', function (): void {
    $fixed = Blade::render('<x-ui::qr-code value="https://example.test/catalog" />');
    $dynamic = '<x-ui::qr-code :value="$url" />';

    expect(Blade::render($dynamic, ['url' => 'https://example.test/catalog']))->toBe($fixed)
        ->and(Blade::render($dynamic, ['url' => 'https://example.test/other']))->not->toBe($fixed);
});

it('encodes valid ISO QR code SVG data across ECC levels', function (): void {
    $svg = QrCode::svgData('https://esoboy.dev', 'M', 2);

    expect($svg['size'])->toBeGreaterThanOrEqual(25)
        ->and($svg['path'])->toContain('M2 2h7v1h-7z');

    foreach (['L', 'M', 'Q', 'H', 'low', 'medium', 'quartile', 'high'] as $level) {
        $matrix = QrCode::encode(str_repeat('Laravel13+', 9), $level);
        expect(count($matrix))->toBeGreaterThanOrEqual(29)
            ->and(count($matrix[0]))->toBe(count($matrix));
    }

    $v7 = QrCode::encode(str_repeat('Laravel13+', 9), 'H');
    expect(count($v7))->toBeGreaterThanOrEqual(45);

    $utf8 = QrCode::svgData('你好世界', 'Q', 0);
    expect($utf8['size'])->toBe(count(QrCode::encode('你好世界', 'Q')))
        ->and($utf8['path'])->toContain('M0 0h7v1h-7z');

    $empty = QrCode::svgData('', 'M', 100);
    expect($empty['size'])->toBe(count(QrCode::encode('', 'M')) + 16);
});

it('does not double-escape HTML entities when rendering CodeBlock default slot', function (): void {
    $snippet = '<?php echo "a<b & c>d";';
    $html = Blade::render('<x-ui::code-block language="php">{{ $snippet }}</x-ui::code-block>', ['snippet' => $snippet]);

    expect($html)
        ->toContain('&lt;?php echo &quot;a&lt;b &amp; c&gt;d&quot;;')
        ->not->toContain('&amp;lt;')
        ->not->toContain('&amp;amp;')
        ->not->toMatch('/\bclass\s*=/');
});

it('renders all 15 Batch 5A components without default class attributes', function (): void {
    $mediaItems = [
        ['src' => 'https://example.com/1.png', 'alt' => 'One'],
        ['src' => 'https://example.com/clip.mp4'],
        ['src' => 'https://example.com/sound.mp3', 'type' => 'audio/mpeg'],
    ];

    $html = Blade::render(<<<'BLADE'
        <x-ui::statistic label="Revenue" value="12,480" prefix="$" suffix="USD" trend="+14.2%" trend-direction="up" size="2xl" status="success" description="vs last month" />

        <x-ui::code-block title="artisan" language="bash" code="php artisan test" line-numbers />
        <x-ui::code-block code="echo hello" />

        <x-ui::rich-text input-type="html" size="sm">
            <h2>Changelog</h2>
            <p>Blade-first components.</p>
        </x-ui::rich-text>

        <x-ui::qr-code value="https://esoboy.dev" level="Q" size="lg" caption="Scan me" />

        <x-ui::media-preview>
            <x-ui::media-preview.trigger :index="0">
                <x-ui::button>Open Gallery</x-ui::button>
            </x-ui::media-preview.trigger>
            <x-ui::media-preview.content>
                @foreach ($mediaItems as $mediaItem)
                    <x-ui::media-preview.item :src="$mediaItem['src']" :alt="$mediaItem['alt'] ?? ''" />
                @endforeach
            </x-ui::media-preview.content>
        </x-ui::media-preview>

        <x-ui::attachment name="report.pdf" :file-size="204800" type="application/pdf" href="/download/report.pdf" status="info" />
        <x-ui::attachment name="deck.pptx" file-size="3.2 MB" />

        <x-ui::message-scroller>
            <x-ui::message role="user" author="Alice" timestamp="10:01">
                <x-slot:avatar><x-ui::avatar size="sm"><x-ui::avatar.fallback>AL</x-ui::avatar.fallback></x-ui::avatar></x-slot:avatar>
                Hello! <x-ui::marker status="info" href="#ref" wire:navigate>[1]</x-ui::marker>
                <x-slot:actions>
                    <x-ui::message.action label="Copy"><x-ui::icon name="copy" size="xs" /></x-ui::message.action>
                    <x-ui::message.action href="#share" wire:navigate>Share</x-ui::message.action>
                </x-slot:actions>
            </x-ui::message>
            <x-ui::message role="assistant" author="Bot" :loading="true" />
        </x-ui::message-scroller>

        <x-ui::trace>
            <x-ui::trace.step title="Query Database" status="success" duration="12ms" open>
                SELECT * FROM users LIMIT 10
            </x-ui::trace.step>
            <x-ui::trace.collapsible>
                <x-ui::trace.collapsible-trigger>
                    <x-ui::trace.line state="running">
                        <x-ui::trace.icon><x-ui::icon name="search" /></x-ui::trace.icon>
                        <x-ui::trace.title>Searching docs</x-ui::trace.title>
                        <x-ui::trace.description>3 results</x-ui::trace.description>
                    </x-ui::trace.line>
                </x-ui::trace.collapsible-trigger>
                <x-ui::trace.collapsible-content>Details</x-ui::trace.collapsible-content>
            </x-ui::trace.collapsible>
        </x-ui::trace>

        <x-ui::tour>
            <x-slot:trigger><x-ui::button>Start Tour</x-ui::button></x-slot:trigger>
            <x-ui::tour.step target="#step-1" title="Welcome" description="First step" />
            <x-ui::tour.step target="#step-2" title="Done" description="Second step" />
        </x-ui::tour>

        <x-ui::questionnaire>
            <x-ui::questionnaire.question title="Step 1">
                <x-ui::input name="q1" required />
            </x-ui::questionnaire.question>
            <x-ui::questionnaire.question title="Step 2">
                <x-ui::textarea name="q2" />
            </x-ui::questionnaire.question>
        </x-ui::questionnaire>

        <x-ui::cropper aspect-ratio="16/9" shape="rect" />
        <x-ui::signature trim />
    BLADE, compact('mediaItems'));

    expect($html)
        ->toContain('data-slot="statistic"')
        ->toContain('data-slot="code-block"')
        ->toContain('data-slot="code-block-header"')
        ->toContain('data-slot="code-block-language"')
        ->toContain('data-slot="code-block-line"')
        ->toContain('data-slot="code-block-floating-actions"')
        ->toContain('data-slot="rich-text"')
        ->toContain('data-slot="qr-code-svg"')
        ->toContain('data-slot="media-preview-dialog"')
        ->toContain('x-ref="panel"')
        ->toContain('x-ref="stage"')
        ->toContain('data-media-type="image"')
        ->toContain('<video')
        ->toContain('data-media-type="video"')
        ->toContain('<audio')
        ->toContain('data-media-type="audio"')
        ->not->toContain('items:')
        ->toContain('wire:ignore.self')
        ->toContain('data-slot="attachment"')
        ->toContain('200.0 KB')
        ->toContain('3.2 MB')
        ->toContain('data-slot="message-scroller"')
        ->toContain('data-slot="message-scroller-jump-button"')
        ->toContain('data-slot="bubble-avatar"')
        ->toContain('data-slot="bubble-footer"')
        ->toContain('data-slot="message-actions"')
        ->toContain('data-slot="message-action"')
        ->toContain('data-slot="bubble-typing"')
        ->toContain('data-slot="marker"')
        ->toContain('wire:navigate')
        ->toContain('data-slot="trace-step"')
        ->toContain('data-slot="trace-collapsible"')
        ->toContain('data-slot="trace-collapsible-trigger"')
        ->toContain('data-slot="trace-line"')
        ->toContain('data-state="running"')
        ->toContain('data-slot="tour-card"')
        ->toContain('x-bind:data-no-target')
        ->toContain('data-slot="questionnaire"')
        ->toContain('data-slot="progress-track"')
        ->toContain('data-slot="cropper"')
        ->toContain('data-slot="cropper-box"')
        ->toContain('data-slot="signature"')
        ->toContain('data-slot="signature-pad"')
        ->not->toMatch('/\bclass\s*=/');
});

it('describes local image selection, empty crops and clockwise rotation in both locales', function (): void {
    foreach ([
        'en' => ['No image selected', 'Select image', 'Rotate right'],
        'zh_CN' => ['暂无图片', '选择图片', '向右旋转'],
    ] as $locale => [$empty, $select, $rotate]) {
        app()->setLocale($locale);
        expect(Blade::render('<x-ui::cropper />'))->toContain($empty, $select)
            ->and(Blade::render('<x-ui::cropper :allow-upload="false" />'))
            ->toContain($empty)->not->toContain($select)
            ->and(Blade::render('<x-ui::media-preview.content />'))
            ->toContain('x-on:click.stop="rotateRight()" aria-label="'.$rotate.'"');
    }
});

it('renders Cropper and Signature as pull-based canvas tools without realtime value feedback while honoring Field validation errors', function (): void {
    $component = new class extends Component
    {
        public string $avatar = '';

        public string $signature = '';

        public function save(): void
        {
            $this->validate([
                'avatar' => 'required',
                'signature' => 'required',
            ]);
        }

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::field name="avatar">
                        <x-ui::cropper aspect-ratio="1:1" shape="circle" :output-width="256" />
                        <x-ui::field.error />
                    </x-ui::field>
                    <x-ui::field name="signature">
                        <x-ui::signature :trim="true" />
                        <x-ui::field.error />
                    </x-ui::field>
                </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->call('save')
        ->assertHasErrors(['avatar', 'signature'])
        ->assertSeeHtml('data-slot="cropper"')
        ->assertSeeHtml('data-shape="circle"')
        ->assertSeeHtml('data-slot="cropper-box"')
        ->assertSeeHtml('data-slot="signature"')
        ->assertSeeHtml('data-invalid')
        ->assertSeeHtml('data-slot="field-error"')
        ->assertDontSeeHtml('x-modelable')
        ->assertDontSeeHtml('type="hidden"');
});
