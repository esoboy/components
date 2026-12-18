<?php

declare(strict_types=1);

use Esoboy\Ui\Support\ComponentSize;
use Esoboy\Ui\Support\ComponentStatus;
use Esoboy\Ui\Support\ComponentVariant;
use Esoboy\Ui\Support\DataMapper;
use Esoboy\Ui\Support\FieldContext;
use Esoboy\Ui\Support\FieldError;
use Esoboy\Ui\Support\FormControl;
use Esoboy\Ui\Support\Icons;
use Esoboy\Ui\Support\Toast;
use Esoboy\Ui\Support\ToastMessage;
use Esoboy\Ui\Support\UiAttributes;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\View;
use Illuminate\Support\MessageBag;
use Illuminate\Support\ViewErrorBag;
use Illuminate\View\ComponentAttributeBag;
use Livewire\Component;
use Livewire\Livewire;

enum SampleBackedStatus: string
{
    case Active = 'active';
    case Archived = 'archived';

    public function label(): string
    {
        return match ($this) {
            self::Active => 'Active User',
            self::Archived => 'Archived User',
        };
    }
}

enum SampleUnitRole
{
    case Admin;
    case Member;
}

it('validates layered size scales, orthogonal variants, and statuses', function (): void {
    expect(ComponentSize::resolve(null))->toBe('md')
        ->and(ComponentSize::resolve('xs'))->toBe('xs')
        ->and(ComponentSize::resolve('icon-sm', allowed: ComponentSize::BUTTON))->toBe('icon-sm')
        ->and(ComponentSize::resolve('2xl', allowed: ComponentSize::MEDIA))->toBe('2xl')
        ->and(ComponentSize::resolve('full', allowed: ComponentSize::CONTAINER))->toBe('full')
        ->and(ComponentSize::resolve('4xl', allowed: ComponentSize::TYPOGRAPHY))->toBe('4xl')
        ->and(ComponentVariant::resolve(null))->toBe('default')
        ->and(ComponentVariant::resolve('outline'))->toBe('outline')
        ->and(ComponentVariant::resolve('line', 'default', ['default', 'line']))->toBe('line')
        ->and(ComponentVariant::resolve('floating', 'sidebar', ['sidebar', 'floating', 'inset']))->toBe('floating')
        ->and(ComponentStatus::resolve(null))->toBeNull()
        ->and(ComponentStatus::resolve('danger'))->toBe('danger');

    expect(fn () => ComponentVariant::resolve('destructive'))->toThrow(InvalidArgumentException::class);
    expect(fn () => ComponentVariant::resolve('danger', 'default', ['default', 'danger']))->toThrow(InvalidArgumentException::class);
    expect(fn () => ComponentVariant::resolve('error', 'default', ['default', 'error']))->toThrow(InvalidArgumentException::class);
    expect(fn () => ComponentStatus::resolve('error'))->toThrow(InvalidArgumentException::class);
    expect(fn () => ComponentSize::resolve('icon', allowed: ComponentSize::CONTROL))->toThrow(InvalidArgumentException::class);
    expect(fn () => ComponentSize::resolve('default', allowed: ComponentSize::CONTROL))->toThrow(InvalidArgumentException::class);
});

it('builds canonical slot and control data-* attributes without emitting class', function (): void {
    $errors = new ViewErrorBag;
    $errors->put('default', new MessageBag([
        'email' => ['The email is invalid.'],
    ]));
    View::share('errors', $errors);

    $button = UiAttributes::slot(
        slot: 'button',
        variant: 'outline',
        size: 'sm',
        status: 'danger',
        allowedSizes: ComponentSize::BUTTON,
    );

    expect(UiAttributes::anchor('bottom', 'start', 8))->toBe([
        'data-side' => 'bottom',
        'data-align' => 'start',
        'data-offset' => '8',
    ])->and(UiAttributes::anchor('top', 'invalid', -4, '$refs.textarea'))->toBe([
        'data-side' => 'top',
        'data-align' => 'center',
        'data-offset' => '0',
        'data-anchor' => 'textarea',
    ]);

    expect($button)->toBe([
        'data-slot' => 'button',
        'data-variant' => 'outline',
        'data-size' => 'sm',
        'data-status' => 'danger',
    ])->and($button)->not->toHaveKey('class');

    $input = UiAttributes::control(
        attributes: new ComponentAttributeBag(['name' => 'email']),
        slot: 'input',
        size: 'lg',
    );

    expect($input)->toBe([
        'data-slot' => 'input',
        'data-size' => 'lg',
        'data-invalid' => true,
        'aria-invalid' => 'true',
    ]);

    $inherited = UiAttributes::control(
        attributes: new ComponentAttributeBag,
        slot: 'input',
        field: new FieldContext(
            id: 'field-email',
            name: 'email',
            errorKey: 'email',
            errorBag: 'default',
            invalid: false,
            disabled: false,
            required: true,
            descriptionId: 'field-email-desc',
            errorId: null,
        ),
    );

    expect($inherited)->toBe([
        'data-slot' => 'input',
        'data-size' => 'md',
        'data-invalid' => true,
        'aria-invalid' => 'true',
        'id' => 'field-email',
        'name' => 'email',
        'aria-describedby' => 'field-email-desc',
        'required' => true,
    ]);
});

it('detects Laravel validation errors automatically across name, wire:model, error-key, and named bags', function (): void {
    $errors = new ViewErrorBag;
    $errors->put('default', new MessageBag([
        'email' => ['The email is invalid.'],
        'form.profile.name' => ['Name is required.'],
        'tags' => ['Pick at least one tag.'],
    ]));
    $errors->put('billing', new MessageBag([
        'card' => ['Card declined.'],
    ]));

    View::share('errors', $errors);

    expect(FieldError::isInvalid(new ComponentAttributeBag(['name' => 'email'])))->toBeTrue()
        ->and(FieldError::isInvalid(new ComponentAttributeBag(['wire:model.live' => 'form.profile.name'])))->toBeTrue()
        ->and(FieldError::isInvalid(new ComponentAttributeBag(['name' => 'tags[]'])))->toBeTrue()
        ->and(FieldError::isInvalid(new ComponentAttributeBag(['name' => 'email']), invalid: false))->toBeFalse()
        ->and(FieldError::isInvalid(new ComponentAttributeBag(['name' => 'clean']), invalid: true))->toBeTrue()
        ->and(FieldError::isInvalid(new ComponentAttributeBag(['name' => 'card']), errorBag: 'billing'))->toBeTrue()
        ->and(FieldError::firstMessage('form.profile.name'))->toBe('Name is required.')
        ->and(FieldError::firstMessage('card', 'billing'))->toBe('Card declined.');
});

it('extracts wire:model metadata and infers button loading targets', function (): void {
    $bag = new ComponentAttributeBag([
        'wire:model.live.debounce.300ms' => 'form.query',
        'wire:click' => 'save(123)',
    ]);

    expect(FormControl::hasWireModel($bag))->toBeTrue()
        ->and(FormControl::modelDirective($bag))->toBe('wire:model.live.debounce.300ms')
        ->and(FormControl::modelPath($bag))->toBe('form.query')
        ->and(FormControl::wireModelBag($bag)->getAttributes())->toBe(['wire:model.live.debounce.300ms' => 'form.query'])
        ->and(FormControl::loadingTarget($bag))->toBe('save')
        ->and(FormControl::loadingTarget(new ComponentAttributeBag(['wire:click' => '$toggle("open")'])))->toBeNull();
});

it('maps arrays, objects, enums, and recursive trees with unified field keys', function (): void {
    $items = [
        (object) ['id' => 1, 'title' => 'Alpha', 'locked' => false],
        (object) ['id' => 2, 'title' => 'Beta', 'locked' => true],
    ];

    $mapped = DataMapper::options($items, valueKey: 'id', labelKey: 'title', disabledKey: 'locked');

    expect($mapped)->toHaveCount(2)
        ->and($mapped[0])->toMatchArray(['value' => 1, 'label' => 'Alpha', 'disabled' => false])
        ->and($mapped[1])->toMatchArray(['value' => 2, 'label' => 'Beta', 'disabled' => true]);

    $enums = DataMapper::options(SampleBackedStatus::cases());
    expect($enums[0])->toMatchArray(['value' => 'active', 'label' => 'Active User']);

    $units = DataMapper::options(SampleUnitRole::cases());
    expect($units[0])->toMatchArray(['value' => 'Admin', 'label' => 'Admin']);

    $tree = DataMapper::tree([
        [
            'code' => 'zj',
            'name' => 'Zhejiang',
            'items' => [
                ['code' => 'hz', 'name' => 'Hangzhou'],
            ],
        ],
    ], valueKey: 'code', labelKey: 'name', childrenKey: 'items');

    expect($tree[0]['value'])->toBe('zj')
        ->and($tree[0]['children'][0]['value'])->toBe('hz')
        ->and($tree[0]['children'][0]['label'])->toBe('Hangzhou');
});

it('loads official Lucide icons and supports ranked search for IconSelect', function (): void {
    expect(Icons::exists('check'))->toBeTrue()
        ->and(Icons::svg('check'))->toContain('<path')
        ->and(count(Icons::names()))->toBeGreaterThan(1000);

    $results = Icons::search('check', limit: 10);
    expect($results)->toHaveCount(10)
        ->and($results[0])->toBe('check');
});

it('loads every bundled UI translation with matching keys and placeholders', function (): void {
    $lang = dirname(__DIR__, 2).'/lang';
    $en = Arr::dot(require $lang.'/en/ui.php');
    $placeholders = static function (string $line): array {
        preg_match_all('/:[a-z_]+/i', $line, $matches);
        sort($matches[0]);

        return $matches[0];
    };

    $locales = [
        'en' => 'Close',
        'zh_CN' => '关闭',
        'zh_TW' => '關閉',
        'fr' => 'Fermer',
        'de' => 'Schließen',
        'it' => 'Chiudi',
        'ko' => '닫기',
        'ja' => '閉じる',
        'es' => 'Cerrar',
        'vi' => 'Đóng',
        'ms' => 'Tutup',
        'hi' => 'बंद करें',
        'ar' => 'إغلاق',
        'bn' => 'বন্ধ করুন',
        'id' => 'Tutup',
        'ru' => 'Закрыть',
    ];

    foreach ($locales as $locale => $close) {
        app()->setLocale($locale);
        $catalog = Arr::dot(require $lang.'/'.$locale.'/ui.php');
        expect(array_keys($catalog))->toBe(array_keys($en), $locale)
            ->and(__('ui::ui.close'))->toBe($close)
            ->and(Blade::render('<x-ui::spinner />'))->toContain('aria-label="'.$catalog['loading'].'"');

        foreach ($catalog as $key => $line) {
            if ($key !== 'table_per_page_unit') {
                expect(trim($line))->not->toBe('', "$locale.$key");
            }

            // Each plural form needs its own count, but the number of forms varies by locale.
            $expected = $key === 'table_total' ? [':count'] : $placeholders($en[$key]);
            foreach (explode('|', $line) as $form) {
                expect($placeholders($form))->toBe($expected, "$locale.$key");
            }
        }
    }
});

it('renders localized record counts and ranges when the host changes locale', function (): void {
    $total = '<x-ui::data-table.count :total="$count" />';
    app()->setLocale('ru');
    foreach ([0 => '0 записей', 1 => '1 запись', 2 => '2 записи', 11 => '11 записей', 21 => '21 запись'] as $count => $text) {
        expect(Blade::render($total, ['count' => $count]))->toContain($text);
    }

    app()->setLocale('ar');
    expect(Blade::render($total, ['count' => 3]))->toContain('عدد السجلات: 3');

    app()->setLocale('ja');
    expect(Blade::render('<x-ui::data-table.count :from="11" :to="20" :total="50" />'))
        ->toContain('全 50 件中 11～20 件を表示');
});

it('keeps the translation catalog in sync with Blade and PHP references', function (): void {
    $root = dirname(__DIR__, 2);
    $catalog = Arr::dot(require $root.'/lang/en/ui.php');
    // Calendar lists are fetched as a whole, never by numeric index.
    $keys = preg_replace('/\.\d+$/', '', array_keys($catalog));
    $references = [];
    foreach (['resources/views', 'src'] as $directory) {
        foreach (File::allFiles($root.'/'.$directory) as $file) {
            preg_match_all('/ui::ui\.([a-z0-9_.]+)/i', $file->getContents(), $matches);
            array_push($references, ...$matches[1]);
        }
    }

    expect(array_diff($keys, $references))->toBeEmpty()
        ->and(array_diff($references, $keys))->toBeEmpty();
});

it('leaves unnamed FieldContext IDs null and strips dangling aria-describedby tokens', function (): void {
    $unnamed = FieldContext::resolve(required: true);
    expect($unnamed)->not->toBeNull()
        ->and($unnamed->id)->toBeNull()
        ->and($unnamed->descriptionId)->toBeNull()
        ->and($unnamed->errorId)->toBeNull()
        ->and($unnamed->describedBy())->toBeNull();

    $named = FieldContext::resolve(name: 'email', invalid: true);
    expect($named)->not->toBeNull()
        ->and($named->id)->toBe('ui-field-email')
        ->and($named->describedBy())->toBe('ui-field-email-description ui-field-email-error');

    $html = '<input aria-describedby="custom-hint ui-field-email-description ui-field-email-error" /><div id="ui-field-email-error">Bad</div>';
    $cleaned = (string) FieldContext::finalizeSlot($html, $named);
    expect($cleaned)->toContain('aria-describedby="custom-hint ui-field-email-error"')
        ->not->toContain('ui-field-email-description');
});

it('flashes, consumes once, and dispatches PHP-side Toast commands for HTTP and Livewire', function (): void {
    request()->setLaravelSession(app('session.store'));

    $id = Toast::success('Saved', 'All done', id: 'toast-1');
    Toast::loading('Working', id: 'job-1');
    Toast::dismiss('job-1');
    Toast::clear('alerts');

    expect($id)->toBe('toast-1');

    $commands = Toast::pull();
    expect($commands)->toHaveCount(4)
        ->and($commands[0])->toMatchArray([
            'event' => Toast::EVENT_SHOW,
            'detail' => ['id' => 'toast-1', 'title' => 'Saved', 'description' => 'All done', 'status' => 'success'],
        ])
        ->and($commands[1]['detail'])->toMatchArray(['id' => 'job-1', 'loading' => true])
        ->and($commands[2])->toBe(['event' => Toast::EVENT_DISMISS, 'detail' => ['id' => 'job-1']])
        ->and($commands[3])->toBe(['event' => Toast::EVENT_CLEAR, 'detail' => ['toaster' => 'alerts']])
        ->and(Toast::pull())->toBe([]);

    $component = new class extends Component
    {
        public function notify(): void
        {
            Toast::to($this)->success('Updated', id: 'lw-1');
            Toast::make('Undoable')
                ->status('warning')
                ->action('Undo', event: 'undo-action', detail: ['id' => 9])
                ->dispatch($this);
            Toast::to($this)->dismiss('lw-1');
            Toast::to($this)->clear();
        }

        public function render(): string
        {
            return '<div></div>';
        }
    };

    Livewire::test($component::class)
        ->call('notify')
        ->assertDispatched(Toast::EVENT_SHOW, id: 'lw-1', title: 'Updated', status: 'success')
        ->assertDispatched(Toast::EVENT_SHOW, title: 'Undoable', status: 'warning')
        ->assertDispatched(Toast::EVENT_DISMISS, id: 'lw-1')
        ->assertDispatched(Toast::EVENT_CLEAR);
});

it('renders the Laravel Boost core guideline cleanly via Blade', function (): void {
    $path = dirname(__DIR__, 2).'/resources/boost/guidelines/core.blade.php';
    expect(is_file($path))->toBeTrue();

    $rendered = Blade::render(file_get_contents($path) ?: '');

    expect($rendered)
        ->toContain('esoboy/ui')
        ->toContain('<x-ui::name>')
        ->toContain('esoboy-ui-development');
});

it('scopes FieldContext strictly to x-ui::field without leaking from other components and preserves own-name errors', function (): void {
    $dialogHtml = Blade::render('<x-ui::dialog id="edit-modal"><x-ui::input /></x-ui::dialog>');
    expect($dialogHtml)
        ->toContain('id="edit-modal"')
        ->not->toMatch('/<input[^>]*id="edit-modal"/')
        ->not->toContain('aria-describedby=');

    $errors = new ViewErrorBag;
    $errors->put('default', new MessageBag([
        'email' => ['The email field is invalid.'],
    ]));
    View::share('errors', $errors);

    $fieldHtml = Blade::render(<<<'BLADE'
        <x-ui::field name="email" required>
            <x-ui::field.label>Email</x-ui::field.label>
            <x-ui::input name="email" />
            <x-ui::field.error />
        </x-ui::field>
    BLADE);

    expect($fieldHtml)
        ->toContain('for="ui-field-email"')
        ->toContain('id="ui-field-email"')
        ->toContain('aria-invalid="true"')
        ->toContain('aria-describedby="ui-field-email-error"')
        ->toContain('The email field is invalid.')
        ->and(FieldContext::current())->toBeNull();

    $nestedHtml = Blade::render(<<<'BLADE'
        <x-ui::field name="outer">
            <x-ui::field name="inner">
                <x-ui::input />
            </x-ui::field>
            <x-ui::input />
        </x-ui::field>
    BLADE);

    expect($nestedHtml)
        ->toContain('id="ui-field-inner"')
        ->toContain('id="ui-field-outer"')
        ->and(FieldContext::current())->toBeNull();
});

it('keeps color-picker field IDs unique and supports dynamic props on delegator components, tabs/steps sizes, popover.close, and trace completed state', function (): void {
    $colorHtml = Blade::render('<x-ui::field name="brand"><x-ui::color-picker /></x-ui::field>');
    expect(substr_count($colorHtml, 'id="ui-field-brand"'))->toBe(1);

    $delegatedHtml = Blade::render(<<<'BLADE'
        <x-ui::menubar.checkbox-item :checked="$checked">Bold</x-ui::menubar.checkbox-item>
        <x-ui::context-menu.item :href="$href">Action</x-ui::context-menu.item>
        <x-ui::context-menu.item :href="$linkHref">Link</x-ui::context-menu.item>
    BLADE, ['checked' => false, 'href' => null, 'linkHref' => '/go']);

    expect($delegatedHtml)
        ->toContain('aria-checked="false"')
        ->toContain('<button data-slot="menu-item"')
        ->toContain('href="/go"');

    $sizedHtml = Blade::render(<<<'BLADE'
        <x-ui::tabs value="a" size="sm"><x-ui::tabs.list><x-ui::tabs.trigger value="a">A</x-ui::tabs.trigger></x-ui::tabs.list></x-ui::tabs>
        <x-ui::steps size="lg"><x-ui::steps.item :step="1"><x-ui::steps.title>One</x-ui::steps.title></x-ui::steps.item></x-ui::steps>
        <x-ui::popover.close><x-ui::button>Close</x-ui::button></x-ui::popover.close>
        <x-ui::trace.step title="Done" state="completed" />
    BLADE);

    expect($sizedHtml)
        ->toMatch('/data-slot="tabs"[^>]*data-size="sm"|data-size="sm"[^>]*data-slot="tabs"/')
        ->toMatch('/data-slot="steps"[^>]*data-size="lg"|data-size="lg"[^>]*data-slot="steps"/')
        ->toMatch('/<div[^>]*data-slot="popover-close"/')
        ->toContain('data-state="completed"');
});

it('handles wire:click modifiers, ignores passive wire:* directives on button loading, preserves dynamic Blaze slots/attrs, and isolates internal change events', function (): void {
    $clickPrevent = new ComponentAttributeBag(['wire:click.prevent' => 'saveOrder(42)']);
    expect(FormControl::hasWireAction($clickPrevent))->toBeTrue()
        ->and(FormControl::loadingTarget($clickPrevent))->toBe('saveOrder');

    $passiveWire = new ComponentAttributeBag(['wire:key' => 'btn-1', 'wire:navigate' => true]);
    expect(FormControl::hasWireAction($passiveWire))->toBeFalse();

    $btnClickPrevent = Blade::render('<x-ui::button wire:click.prevent="saveOrder(42)" loading>Save</x-ui::button>');
    expect($btnClickPrevent)
        ->toContain('wire:loading.attr="disabled"')
        ->toContain('wire:target="saveOrder"');

    $btnSubmitKeyed = Blade::render('<x-ui::button type="submit" wire:key="submit-1" loading>Submit</x-ui::button>');
    expect($btnSubmitKeyed)
        ->toContain('wire:loading.attr="disabled"')
        ->not->toContain('uiButtonLoading');

    $dynamicBlaze = Blade::render(<<<'BLADE'
        <x-ui::separator>{{ $empty }}</x-ui::separator>
        <x-ui::breadcrumb.separator>{{ $empty }}</x-ui::breadcrumb.separator>
        <x-ui::icon name="check" :aria-label="$nullLabel" />
        <x-ui::image src="/a.png" :style="$nullStyle" />
    BLADE, ['empty' => '', 'nullLabel' => null, 'nullStyle' => null]);

    expect($dynamicBlaze)
        ->not->toContain('data-labeled')
        ->toContain('data-slot="icon"')
        ->toContain('aria-hidden="true"')
        ->not->toContain('role="img"')
        ->not->toContain('style=""');

    $isolatedHtml = Blade::render(<<<'BLADE'
        <x-ui::tree :options="[['value' => 'a', 'label' => 'A']]" checkable />
        <x-ui::data-table>
            <x-ui::data-table.toolbar>
                <x-ui::data-table.column-toggle />
            </x-ui::data-table.toolbar>
            <x-ui::data-table.table>
                <x-ui::data-table.columns>
                    <x-ui::data-table.column-select />
                    <x-ui::data-table.column name="name" hideable>Name</x-ui::data-table.column>
                </x-ui::data-table.columns>
                <x-ui::data-table.rows>
                    <x-ui::data-table.row :key="1">
                        <x-ui::data-table.cell-select :value="1" />
                        <x-ui::data-table.cell name="name">Alpha</x-ui::data-table.cell>
                    </x-ui::data-table.row>
                </x-ui::data-table.rows>
            </x-ui::data-table.table>
        </x-ui::data-table>
        <x-ui::mentions><x-ui::mentions.item value="alice">Alice</x-ui::mentions.item></x-ui::mentions>
        <x-ui::cropper />
    BLADE);

    expect($isolatedHtml)
        ->toContain('x-on:change.stop')
        ->toContain('x-on:change.stop="toggleColumn(')
        ->toContain('x-on:change.stop="togglePageSelection()"')
        ->toContain('x-on:change.stop="toggleRow(')
        ->toContain('x-on:change.stop="onNativeChange()"')
        ->toContain('x-on:change.stop="onFileChange($event)"');
});

it('handles P1 FieldContext, boolean parsing, key normalization, ToastMessage variant, RadioGroup aware props, and ARIA fixes', function (): void {
    expect(FieldError::normalizeKey('items[][name]'))->toBe('items.name')
        ->and(FieldError::normalizeKey('items[0][tags][]'))->toBe('items.0.tags');

    $bagOnly = FieldContext::resolve(errorBag: 'profile');
    expect($bagOnly)->not->toBeNull()
        ->and($bagOnly?->errorBag)->toBe('profile');

    $zh1 = FieldContext::resolve(name: '邮箱');
    $zh2 = FieldContext::resolve(name: '地址');
    expect($zh1?->id)->not->toBe('ui-field--')
        ->and($zh2?->id)->not->toBe('ui-field--')
        ->and($zh1?->id)->not->toBe($zh2?->id);

    $errors = new ViewErrorBag;
    $errors->put('default', new MessageBag(['email' => ['Invalid email']]));
    View::share('errors', $errors);

    $overriddenValid = Blade::render(<<<'BLADE'
        <x-ui::field name="email" :invalid="false">
            <x-ui::input />
        </x-ui::field>
    BLADE);
    expect($overriddenValid)
        ->not->toContain('data-invalid')
        ->not->toContain('aria-invalid="true"');

    $boolAttrs = Blade::render(<<<'BLADE'
        <x-ui::toggle required="false" disabled="0">T</x-ui::toggle>
        <x-ui::rating required="false" />
        <x-ui::field.label required="false" disabled="0">Lbl</x-ui::field.label>
    BLADE);
    expect($boolAttrs)
        ->not->toContain('data-required')
        ->not->toContain('data-disabled');

    expect(ToastMessage::fromOptions('Title', variant: '')->toArray())
        ->not->toHaveKey('variant');
    expect(ToastMessage::fromOptions('Title', status: 'success', variant: 'soft')->toArray())
        ->toMatchArray(['status' => 'success', 'variant' => 'soft']);

    $radioHtml = Blade::render(<<<'BLADE'
        <x-ui::radio-group name="plan" required>
            <x-ui::radio-group.item value="pro" />
        </x-ui::radio-group>
    BLADE);
    expect($radioHtml)
        ->toContain('name="plan"')
        ->toContain('required');

    $ariaHtml = Blade::render(<<<'BLADE'
        <x-ui::calendar />
        <x-ui::transfer :options="[['value' => 'a', 'label' => 'A']]" />
        <x-ui::media-preview src="/a.png" />
        <x-ui::rating required />
        <x-ui::message.action href="/docs" active>Docs</x-ui::message.action>
        <x-ui::scroll-area>Content</x-ui::scroll-area>
    BLADE);
    expect($ariaHtml)
        ->toContain('data-slot="calendar-week" role="row"')
        ->toContain('data-slot="transfer-list" role="group"')
        ->not->toContain('role="listbox"')
        ->toContain('aria-modal="true"')
        ->toContain('x-trap="open"')
        ->toContain('aria-label="Rating"')
        ->not->toMatch('/role="slider"[^>]*aria-required/')
        ->not->toMatch('/<a[^>]*aria-pressed/')
        ->not->toContain('x-resize=');

    $p2Html = Blade::render(<<<'BLADE'
        <x-ui::steps size="xs"><x-ui::steps.item :step="1"><x-ui::steps.title>One</x-ui::steps.title></x-ui::steps.item></x-ui::steps>
        <x-ui::trace.step title="Done" state="completed" />
        <x-ui::cascader :options="[['value' => 'a', 'label' => 'A']]" searchable empty-text="Custom Empty" />
        <x-ui::toaster />
    BLADE);
    expect($p2Html)
        ->toContain('data-size="xs"')
        ->toContain(Icons::svg('circle-check'))
        ->toContain('Custom Empty')
        ->toContain('x-bind:data-closed=')
        ->not->toContain('data-closing');
});
