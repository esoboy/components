<?php

declare(strict_types=1);

use Esoboy\Ui\Support\Icons;
use Illuminate\Support\Facades\Blade;
use Livewire\Component;
use Livewire\Livewire;

it('renders composable select, combobox, command, and icon-select without default class', function (): void {
    $icons = Icons::search('check', 6);

    $html = Blade::render(<<<'BLADE'
        <x-ui::select name="role" searchable clearable>
            <x-ui::select.group>
                <x-ui::select.label>Roles</x-ui::select.label>
                <x-ui::select.option value="admin">Admin</x-ui::select.option>
                <x-ui::select.option value="editor">Editor</x-ui::select.option>
            </x-ui::select.group>
        </x-ui::select>

        <x-ui::combobox name="skills" multiple remote clearable>
            <x-ui::combobox.option value="blade">Blade</x-ui::combobox.option>
            <x-ui::combobox.option value="livewire">Livewire</x-ui::combobox.option>
        </x-ui::combobox>

        <x-ui::command>
            <x-ui::command.input />
            <x-ui::command.list>
                <x-ui::command.group heading="Nav">
                    <x-ui::command.item value="home" href="/" wire:navigate>Home <x-ui::command.shortcut>⌘H</x-ui::command.shortcut></x-ui::command.item>
                </x-ui::command.group>
                <x-ui::command.empty />
            </x-ui::command.list>
        </x-ui::command>

        <x-ui::icon-select name="icon" value="check">
            @foreach ($icons as $icon)
                <x-ui::icon-select.option :name="$icon" />
            @endforeach
        </x-ui::icon-select>
    BLADE, ['icons' => $icons]);

    expect($html)
        ->toContain('data-slot="select"')
        ->toContain('data-slot="search-box"')
        ->toContain('data-slot="search-clear"')
        ->toContain('data-slot="select-option"')
        ->toContain('data-slot="combobox"')
        ->not->toContain('onSearchFocus')
        ->not->toContain('x-on:focus=')
        ->toContain('x-ref="chips"')
        ->toContain('data-slot="combobox-chip-overflow"')
        ->toContain('visibleSelectedValues()')
        ->toContain('hiddenSelectedCount')
        ->toContain('data-slot="search-icon"')
        ->toContain('data-slot="select-clear"')
        ->not->toMatch('/<button[^>]*data-slot="select-clear"[^>]*tabindex="-1"/')
        ->not->toContain('type="hidden"')
        ->toContain('data-slot="command-item"')
        ->toContain('wire:navigate')
        ->toContain('data-slot="icon-select"')
        ->toContain('data-slot="icon-select-option"')
        ->not->toContain('class=');
});

it('renders calendar, date-picker, datetime-picker, and time-picker with Livewire x-modelable bindings and zh_CN/en localization', function (): void {
    app()->setLocale('zh_CN');

    $html = Blade::render(<<<'BLADE'
        <x-ui::calendar mode="range" wire:model="day" />
        <x-ui::date-picker wire:model="startDate" clearable />
        <x-ui::datetime-picker wire:model="meeting" with-seconds clearable />
        <x-ui::time-picker wire:model="alarm" :minute-step="15" clearable />
    BLADE);

    expect($html)
        ->toContain('data-slot="calendar"')
        ->toContain('x-modelable="value"')
        ->toContain('data-slot="date-picker"')
        ->toContain('请选择日期')
        ->toContain('data-slot="datetime-picker"')
        ->toContain('请选择日期和时间')
        ->toContain('data-slot="time-picker"')
        ->toContain('请选择时间')
        ->not->toContain('type="hidden"')
        ->not->toContain('data-slot="calendar-footer"')
        ->not->toContain('data-slot="date-picker-footer"')
        ->not->toContain('data-slot="datetime-picker-footer"')
        ->not->toContain('data-slot="time-picker-footer"')
        ->not->toContain('class=');

    $withFooters = Blade::render(<<<'BLADE'
        <x-ui::calendar name="c1">
            <x-ui::calendar.footer>
                <x-ui::button variant="ghost" size="xs" x-on:click="selectToday()">今天</x-ui::button>
            </x-ui::calendar.footer>
        </x-ui::calendar>
        <x-ui::date-picker name="d1">
            <x-ui::date-picker.footer>
                <x-ui::button variant="ghost" size="xs" x-on:click="selectToday()">今天</x-ui::button>
                <x-ui::button variant="ghost" size="xs" x-on:click="clear()">清除</x-ui::button>
            </x-ui::date-picker.footer>
        </x-ui::date-picker>
        <x-ui::datetime-picker name="dt1">
            <x-ui::datetime-picker.footer>
                <x-ui::button variant="ghost" size="xs" x-on:click="selectNow()">此刻</x-ui::button>
            </x-ui::datetime-picker.footer>
        </x-ui::datetime-picker>
        <x-ui::time-picker name="t1">
            <x-ui::time-picker.footer>
                <x-ui::button variant="ghost" size="xs" x-on:click="selectNow()">此刻</x-ui::button>
            </x-ui::time-picker.footer>
        </x-ui::time-picker>
    BLADE);

    expect($withFooters)
        ->toContain('data-slot="calendar-footer"')
        ->toContain('data-slot="date-picker-footer"')
        ->toContain('data-slot="datetime-picker-footer"')
        ->toContain('data-slot="time-picker-footer"')
        ->toContain('data-slot="picker-body"')
        ->not->toContain('class=');

    $hmOnly = Blade::render('<x-ui::time-picker name="hm" :with-seconds="false" :minute-step="15" />');
    $hmsIndependent = Blade::render('<x-ui::time-picker name="hms" with-seconds :minute-step="15" :second-step="10" />');

    expect($hmOnly)
        ->toContain('data-slot="time-header"')
        ->toContain('data-unit="hour"')
        ->toContain('data-unit="minute"')
        ->not->toContain('data-unit="second"')
        ->not->toContain('class=');

    expect($hmsIndependent)
        ->toContain('data-unit="hour"')
        ->toContain('data-unit="minute"')
        ->toContain('data-unit="second"')
        ->toContain('data-value="10"')
        ->toContain('data-value="20"')
        ->not->toContain('class=');
});

it('uses translated calendar lists and rotates the weekday headers after fallback', function (): void {
    app()->setLocale('zh_CN');
    $template = '<x-ui::calendar :week-starts-on="1" />';
    expect(Blade::render($template))
        ->toContain('role="columnheader">一</div>', '<option value="0">1月</option>');

    foreach (['zh_CN', 'en'] as $locale) {
        app()->setLocale($locale);
        app('translator')->addLines(['ui.weekdays_short' => 'invalid', 'ui.months' => ['invalid']], $locale, 'ui');
        $html = Blade::render($template);
        preg_match_all('/role="columnheader">([^<]+)/', $html, $headers);
        expect($headers[1])->toBe(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'])
            ->and($html)->toContain('<option value="0">Jan</option>', '<option value="11">Dec</option>');
    }
});

it('renders slider, number-input, password-input, input-otp, tags-input, color-picker, and rating', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::slider name="volume" :value="40" status="info" />
        <x-ui::slider name="budget" :value="[10, 90]" range />
        <x-ui::number-input name="qty" :min="1" :max="10" :value="3" />
        <x-ui::password-input name="secret" />
        <x-ui::input-otp name="code" :length="6" :separator-after="3" />
        <x-ui::tags-input name="tags" :value="['Laravel']" />
        <x-ui::color-picker name="accent" value="#2563eb" clearable />
        <x-ui::rating name="stars" :value="4" :max="5" clearable />
    BLADE);

    expect($html)
        ->toContain('data-slot="slider"')
        ->toContain('data-slot="number-input"')
        ->toContain('data-slot="password-input"')
        ->toContain('data-slot="input-otp-separator"')
        ->toContain('data-slot="tags-input"')
        ->toContain('data-slot="color-picker"')
        ->toContain('data-slot="rating"')
        ->toContain('x-modelable="value"')
        ->not->toContain('type="hidden"')
        ->not->toContain('class=');
});

it('binds Batch 3 controls natively with Livewire 4 wire:model and Field validation errors', function (): void {
    $component = new class extends Component
    {
        public ?string $role = null;

        public string $date = '2026-11-27';

        public int $qty = 2;

        public string $otp = '';

        public function submit(): void
        {
            $this->validate([
                'role' => ['required'],
                'otp' => ['required', 'size:6'],
            ]);
        }

        public function render(): string
        {
            return <<<'BLADE'
            <div>
                <x-ui::field name="role" required>
                    <x-ui::select wire:model="role">
                        <x-ui::select.option value="admin">Admin</x-ui::select.option>
                    </x-ui::select>
                    <x-ui::field.error />
                </x-ui::field>
                <x-ui::date-picker wire:model="date" />
                <x-ui::number-input wire:model="qty" />
                <x-ui::field name="otp">
                    <x-ui::input-otp wire:model="otp" />
                    <x-ui::field.error />
                </x-ui::field>
            </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->call('submit')
        ->assertHasErrors(['role', 'otp'])
        ->assertSeeHtml('data-invalid')
        ->assertSeeHtml('aria-invalid="true"')
        ->set('role', 'admin')
        ->set('otp', '123456')
        ->call('submit')
        ->assertHasNoErrors();
});

it('renders required step-validation metadata without hidden inputs and supports custom select triggers', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::select wire:model="role" required>
            <x-ui::select.option value="admin">Admin</x-ui::select.option>
        </x-ui::select>
        <x-ui::combobox wire:model="skills" multiple required>
            <x-ui::combobox.option value="blade">Blade</x-ui::combobox.option>
            <x-ui::combobox.option value="livewire">Livewire</x-ui::combobox.option>
        </x-ui::combobox>
        <x-ui::date-picker wire:model="start" required />
        <x-ui::time-picker wire:model="at" required />
        <x-ui::datetime-picker wire:model="publishedAt" required />
        <x-ui::tags-input wire:model="tags" required />
        <x-ui::input-otp wire:model="otp" required />
        <x-ui::color-picker wire:model="accent" required />
        <x-ui::rating wire:model="stars" required />
    BLADE);

    expect($html)
        ->toContain('data-required')
        ->toContain('aria-required="true"')
        ->not->toContain('type="hidden"')
        ->not->toMatch('/<button[^>]*data-slot="[^"]*trigger"/');

    $customTrigger = Blade::render(<<<'BLADE'
        <x-ui::field name="role">
            <x-ui::field.label>Role</x-ui::field.label>
            <x-ui::select clearable>
                <x-slot:trigger>
                    <x-ui::button variant="outline">Choose Role</x-ui::button>
                </x-slot:trigger>
                <x-ui::select.option value="admin">Admin</x-ui::select.option>
            </x-ui::select>
            <x-ui::field.description>Select user role</x-ui::field.description>
        </x-ui::field>
    BLADE);

    expect($customTrigger)
        ->toContain('data-slot="select-trigger"')
        ->toContain('data-custom-trigger')
        ->toContain('Choose Role')
        ->toContain('aria-describedby="ui-field-role-description"')
        ->not->toContain('class=');
});
