<?php

declare(strict_types=1);

use Esoboy\Ui\Concerns\WithDataTable;
use Esoboy\Ui\Support\DataMapper;
use Esoboy\Ui\Support\UiAttributes;
use Illuminate\Support\Facades\Blade;
use Illuminate\View\ComponentAttributeBag;
use Livewire\Component;
use Livewire\Livewire;

it('renders spinner with inline SVG path without loading the icon catalog', function (): void {
    $html = Blade::render('<x-ui::spinner size="sm" />');

    expect($html)
        ->toContain('data-slot="spinner"')
        ->toContain('M21 12a9 9 0 1 1-6.219-8.56')
        ->not->toContain('data-slot="icon"');
});

it('merges caller aria-describedby, normalizes boolean control attributes, and forwards aria-label on composite controls', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Email" description="Primary contact">
            <x-ui::input name="email" aria-describedby="custom-hint" :disabled="false" :required="false" />
        </x-ui::field>

        <x-ui::select aria-label="Rows per page">
            <x-ui::select.option value="10">10</x-ui::select.option>
        </x-ui::select>
    BLADE);

    expect($html)
        ->toMatch('/aria-describedby="[^"]*custom-hint[^"]*"/')
        ->not->toContain('disabled="false"')
        ->not->toContain('required="false"')
        ->toContain('data-slot="picker-trigger-button"')
        ->toContain('aria-label="Rows per page"');

    $split = UiAttributes::splitControl(new ComponentAttributeBag([
        'aria-label' => 'Status filter',
        'aria-labelledby' => 'status-heading',
        'class' => 'w-48',
    ]), 'select');

    expect($split['ariaLabel'])->toBe('Status filter')
        ->and($split['ariaLabelledBy'])->toBe('status-heading')
        ->and($split['root'])->not->toHaveKey('aria-label')
        ->and($split['control']['aria-label'] ?? null)->toBe('Status filter');
});

it('accepts a null error-bag on Field without throwing a TypeError', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Username" :error-bag="null">
            <x-ui::input name="username" />
        </x-ui::field>
    BLADE);

    expect($html)->toContain('data-slot="field"');
});

it('preserves caller-supplied perPage in WithDataTable and avoids Livewire updated* hook collisions', function (): void {
    $component = new class extends Component
    {
        use WithDataTable;

        public bool $hostUpdatedPerPageCalled = false;

        public function mount(int $perPage = 25): void
        {
            $this->perPage = $perPage;
        }

        public function updatedPerPage(): void
        {
            $this->hostUpdatedPerPageCalled = true;
        }

        public function render(): string
        {
            return '<div>{{ $perPage }}|{{ $hostUpdatedPerPageCalled ? "yes" : "no" }}</div>';
        }
    };

    Livewire::test($component::class, ['perPage' => 50])
        ->assertSet('perPage', 50)
        ->set('perPage', 25)
        ->assertSet('perPage', 25)
        ->assertSet('hostUpdatedPerPageCalled', true);
});

it('disambiguates cross-branch identical child values in DataMapper::flattenTreeByPath and Cascader', function (): void {
    $options = [
        [
            'value' => '2025',
            'label' => '2025',
            'children' => [
                ['value' => 'Q1', 'label' => '2025 Q1'],
            ],
        ],
        [
            'value' => '2026',
            'label' => '2026',
            'children' => [
                ['value' => 'Q1', 'label' => '2026 Q1'],
            ],
        ],
    ];

    $flat = DataMapper::flattenTreeByPath(DataMapper::tree($options));

    expect($flat)
        ->toHaveKey("2025\u{001F}Q1")
        ->toHaveKey("2026\u{001F}Q1")
        ->and($flat["2025\u{001F}Q1"]['label'])->toBe('2025 Q1')
        ->and($flat["2026\u{001F}Q1"]['label'])->toBe('2026 Q1');

    $html = Blade::render('<x-ui::cascader :options="$options" />', compact('options'));

    expect($html)
        ->toContain('x-ref="optionsData"')
        ->toContain('2025 Q1')
        ->toContain('2026 Q1');
});

it('detects data URI media types, supports object items, and sets lazy/preload attributes in MediaPreview', function (): void {
    $items = [
        (object) ['src' => 'data:video/mp4;base64,AAAA', 'alt' => 'Inline clip'],
        (object) ['src' => 'data:audio/mpeg;base64,BBBB', 'alt' => 'Inline audio'],
        (object) ['src' => 'https://example.com/photo.jpg', 'alt' => 'Photo'],
    ];

    $html = Blade::render('<x-ui::media-preview :items="$items" />', compact('items'));

    expect($html)
        ->toContain('<video')
        ->toContain('<audio')
        ->toContain('preload="none"')
        ->toContain('loading="lazy"')
        ->toContain('decoding="async"');
});

it('composes caller x-on:click handlers on menu items and overlay triggers/closes', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::dropdown-menu>
            <x-ui::dropdown-menu.trigger><x-ui::button>Menu</x-ui::button></x-ui::dropdown-menu.trigger>
            <x-ui::dropdown-menu.content>
                <x-ui::dropdown-menu.item x-on:click="doSomething()">Action</x-ui::dropdown-menu.item>
            </x-ui::dropdown-menu.content>
        </x-ui::dropdown-menu>

        <x-ui::dialog>
            <x-ui::dialog.trigger x-on:click="trackOpen()"><x-ui::button>Open</x-ui::button></x-ui::dialog.trigger>
            <x-ui::dialog.content>
                <x-ui::dialog.close x-on:click="trackClose()"><x-ui::button>Done</x-ui::button></x-ui::dialog.close>
            </x-ui::dialog.content>
        </x-ui::dialog>

        <x-ui::alert-dialog>
            <x-ui::alert-dialog.content>
                <x-ui::alert-dialog.action x-on:click="confirmDelete()">Delete</x-ui::alert-dialog.action>
            </x-ui::alert-dialog.content>
        </x-ui::alert-dialog>
    BLADE);

    expect($html)
        ->toContain('doSomething(); selectItem(false, $event)')
        ->toContain('trackOpen(); show($el, $event)')
        ->toContain('trackClose(); hide()')
        ->toContain('confirmDelete(); hide()');
});

it('keeps wrapper directives on root for password-input and native-select and lets explicit disabled=false override Field disabled', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Secret" disabled>
            <x-ui::password-input name="secret" :disabled="false" wire:key="pw-1" x-show="showPw" />
        </x-ui::field>

        <x-ui::native-select name="country" wire:key="ns-1" x-show="showCountry">
            <option value="us">US</option>
        </x-ui::native-select>
    BLADE);

    expect($html)
        ->toMatch('/<div[^>]*data-slot="password-input"[^>]*wire:key="pw-1"[^>]*x-show="showPw"/')
        ->not->toMatch('/<div[^>]*data-slot="password-input"[^>]*data-disabled/')
        ->toMatch('/<input[^>]*data-slot="input"[^>]*name="secret"(?![^>]*\bdisabled\b)/')
        ->toMatch('/<div[^>]*data-slot="native-select-wrapper"[^>]*wire:key="ns-1"[^>]*x-show="showCountry"/');
});

it('places wire:ignore directly on canvas in signature and cropper', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::signature />
        <x-ui::cropper />
    BLADE);

    expect($html)
        ->toMatch('/<canvas[^>]*wire:ignore[^>]*data-slot="signature-canvas"/')
        ->toMatch('/<canvas[^>]*wire:ignore[^>]*data-slot="cropper-canvas"/')
        ->not->toMatch('/<div[^>]*data-slot="signature"[^>]*wire:ignore/')
        ->not->toMatch('/<div[^>]*data-slot="cropper"[^>]*wire:ignore/');
});

it('propagates Field required to radio-group and isolates toggle-group item disabled state', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field label="Plan" required>
            <x-ui::radio-group name="plan">
                <x-ui::radio-group.item value="pro" label="Pro" />
            </x-ui::radio-group>
        </x-ui::field>

        <x-ui::toggle-group>
            <x-ui::toggle-group.item value="a" disabled>A</x-ui::toggle-group.item>
            <x-ui::toggle-group.item value="b">B</x-ui::toggle-group.item>
        </x-ui::toggle-group>
    BLADE);

    expect($html)
        ->toMatch('/<div[^>]*data-slot="radio-group"[^>]*aria-required="true"/')
        ->toMatch('/<button[^>]*data-value="b"(?![^>]*\bdisabled\b)[^>]*>/');
});

it('emits valid ARIA links for accordion/tabs, sibling clear buttons for pickers, and mirrors all editor config attributes', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::accordion>
            <x-ui::accordion.item value="faq-1">
                <x-ui::accordion.trigger>Question</x-ui::accordion.trigger>
                <x-ui::accordion.content>Answer</x-ui::accordion.content>
            </x-ui::accordion.item>
        </x-ui::accordion>

        <x-ui::tabs value="标签 页">
            <x-ui::tabs.list>
                <x-ui::tabs.trigger value="标签 页">Tab 1</x-ui::tabs.trigger>
            </x-ui::tabs.list>
            <x-ui::tabs.content value="标签 页">Body</x-ui::tabs.content>
        </x-ui::tabs>

        <x-ui::select clearable>
            <x-ui::select.option value="a">A</x-ui::select.option>
        </x-ui::select>

        <x-ui::editor
            :upload-pasted="false"
            :upload-remote-images="false"
            lang="zh-CN"
            aria-label="Article body"
            aria-labelledby="body-heading"
            aria-errormessage="body-error"
        />
    BLADE);

    expect($html)
        ->toContain('x-bind:aria-controls="$id(\'ui-accordion\') + \'-content\'"')
        ->toContain('x-bind:aria-labelledby="$id(\'ui-accordion\') + \'-trigger\'"')
        ->not->toContain('ui-tab-标签 页')
        ->toContain('data-slot="picker-trigger-button"')
        ->toContain('data-slot="select-clear"')
        ->toContain('data-upload-pasted="false"')
        ->toContain('data-upload-remote-images="false"')
        ->toContain('data-lang="zh-CN"')
        ->toContain('data-aria-label="Article body"')
        ->toContain('data-aria-labelledby="body-heading"')
        ->toContain('data-aria-errormessage="body-error"');
});
