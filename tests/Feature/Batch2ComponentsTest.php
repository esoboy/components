<?php

declare(strict_types=1);

use Esoboy\Ui\Support\Toast;
use Illuminate\Support\Facades\Blade;
use Illuminate\View\ViewException;
use Livewire\Component;
use Livewire\Livewire;

it('renders Group 2A modal dialogs, alert dialogs, sheets, and drawers with wire:ignore.self and zero default class', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::dialog>
            <x-ui::dialog.trigger><x-ui::button>Open</x-ui::button></x-ui::dialog.trigger>
            <x-ui::dialog.content size="lg">
                <x-ui::dialog.header>
                    <x-ui::dialog.title>Title</x-ui::dialog.title>
                    <x-ui::dialog.description>Desc</x-ui::dialog.description>
                </x-ui::dialog.header>
                <x-ui::dialog.body>Dialog body</x-ui::dialog.body>
                <x-ui::dialog.footer><x-ui::dialog.close><x-ui::button>Close</x-ui::button></x-ui::dialog.close></x-ui::dialog.footer>
            </x-ui::dialog.content>
        </x-ui::dialog>

        <x-ui::alert-dialog>
            <x-ui::alert-dialog.trigger><x-ui::button status="danger">Delete</x-ui::button></x-ui::alert-dialog.trigger>
            <x-ui::alert-dialog.content status="danger">
                <x-ui::alert-dialog.header>
                    <x-ui::alert-dialog.media status="danger"><x-ui::icon name="trash-2" /></x-ui::alert-dialog.media>
                    <x-ui::alert-dialog.title>Sure?</x-ui::alert-dialog.title>
                    <x-ui::alert-dialog.description>Cannot undo.</x-ui::alert-dialog.description>
                </x-ui::alert-dialog.header>
                <x-ui::alert-dialog.footer>
                    <x-ui::alert-dialog.cancel><x-ui::button variant="outline">Cancel</x-ui::button></x-ui::alert-dialog.cancel>
                    <x-ui::alert-dialog.action><x-ui::button status="danger">Confirm</x-ui::button></x-ui::alert-dialog.action>
                </x-ui::alert-dialog.footer>
            </x-ui::alert-dialog.content>
        </x-ui::alert-dialog>

        <x-ui::sheet>
            <x-ui::sheet.trigger><x-ui::button>Sheet</x-ui::button></x-ui::sheet.trigger>
            <x-ui::sheet.content side="left" size="xl">
                <x-ui::sheet.header><x-ui::sheet.title>Nav</x-ui::sheet.title></x-ui::sheet.header>
                <x-ui::sheet.body>Sheet body</x-ui::sheet.body>
                <x-ui::sheet.footer><x-ui::sheet.close><x-ui::button>Done</x-ui::button></x-ui::sheet.close></x-ui::sheet.footer>
            </x-ui::sheet.content>
        </x-ui::sheet>

        <x-ui::drawer>
            <x-ui::drawer.trigger><x-ui::button>Drawer</x-ui::button></x-ui::drawer.trigger>
            <x-ui::drawer.content side="bottom" size="md" show-close-button>
                <x-ui::drawer.header><x-ui::drawer.title>Filters</x-ui::drawer.title></x-ui::drawer.header>
                <x-ui::drawer.body>Drawer body</x-ui::drawer.body>
                <x-ui::drawer.footer><x-ui::drawer.close><x-ui::button>Done</x-ui::button></x-ui::drawer.close></x-ui::drawer.footer>
            </x-ui::drawer.content>
        </x-ui::drawer>
    BLADE);

    expect($html)
        ->toContain('wire:ignore.self')
        ->toContain('data-slot="dialog-content"')
        ->toContain('data-slot="dialog-body"')
        ->toContain('<div data-slot="dialog-close"')
        ->toContain('data-size="lg"')
        ->toContain('role="alertdialog"')
        ->toContain('<div data-slot="alert-dialog-action"')
        ->toContain('<div data-slot="alert-dialog-cancel"')
        ->toContain('data-align="default"')
        ->toContain('dismissible: false')
        ->toContain('data-slot="sheet-content"')
        ->toContain('data-slot="sheet-body"')
        ->toContain('<div data-slot="sheet-close"')
        ->toContain('data-side="left"')
        ->toContain('data-size="xl"')
        ->toContain('data-slot="drawer-content"')
        ->toContain('data-side="bottom"')
        ->toContain('data-size="md"')
        ->toContain('data-slot="drawer-handle"')
        ->toContain('data-slot="drawer-body"')
        ->toContain('<div data-slot="drawer-close"')
        ->not->toContain('class=');

    $topDrawer = Blade::render(<<<'BLADE'
        <x-ui::drawer>
            <x-ui::drawer.content side="top"><p>Top body</p></x-ui::drawer.content>
        </x-ui::drawer>
    BLADE);
    expect(strpos($topDrawer, 'Top body'))->toBeLessThan(strpos($topDrawer, 'data-slot="drawer-handle"'));

    $rightDrawer = Blade::render(<<<'BLADE'
        <x-ui::drawer>
            <x-ui::drawer.content side="right"><p>Right body</p></x-ui::drawer.content>
        </x-ui::drawer>
    BLADE);
    expect($rightDrawer)
        ->toContain('data-side="right"')
        ->toContain('data-slot="drawer-handle"');

    $centered = Blade::render(<<<'BLADE'
        <x-ui::alert-dialog align="center">
            <x-ui::alert-dialog.content>
                <x-ui::alert-dialog.header><x-ui::alert-dialog.title>Centered</x-ui::alert-dialog.title></x-ui::alert-dialog.header>
            </x-ui::alert-dialog.content>
        </x-ui::alert-dialog>
        <x-ui::alert-dialog>
            <x-ui::alert-dialog.content align="center">
                <x-ui::alert-dialog.header><x-ui::alert-dialog.title>Direct Center</x-ui::alert-dialog.title></x-ui::alert-dialog.header>
            </x-ui::alert-dialog.content>
        </x-ui::alert-dialog>
    BLADE);

    expect(substr_count($centered, 'data-align="center"'))->toBe(2)
        ->and($centered)->not->toContain('class=');
});

it('renders Group 2B popovers, tooltips, hover-cards, and menus with native Popover API and Top-Layer anchor attributes', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::popover>
            <x-ui::popover.trigger><x-ui::button>Pop</x-ui::button></x-ui::popover.trigger>
            <x-ui::popover.content side="bottom" align="start">
                <x-ui::popover.header><x-ui::popover.title>Info</x-ui::popover.title><x-ui::popover.description>Body</x-ui::popover.description></x-ui::popover.header>
            </x-ui::popover.content>
        </x-ui::popover>

        <x-ui::tooltip>
            <x-ui::tooltip.trigger><x-ui::button>Tip</x-ui::button></x-ui::tooltip.trigger>
            <x-ui::tooltip.content side="top">Helpful</x-ui::tooltip.content>
        </x-ui::tooltip>

        <x-ui::hover-card>
            <x-ui::hover-card.trigger><x-ui::button variant="link">@ui</x-ui::button></x-ui::hover-card.trigger>
            <x-ui::hover-card.content>Preview</x-ui::hover-card.content>
        </x-ui::hover-card>

        <x-ui::dropdown-menu>
            <x-ui::dropdown-menu.trigger><x-ui::button>Menu</x-ui::button></x-ui::dropdown-menu.trigger>
            <x-ui::dropdown-menu.content>
                <x-ui::dropdown-menu.label>Actions</x-ui::dropdown-menu.label>
                <x-ui::dropdown-menu.item href="/edit" wire:navigate>Edit <x-ui::dropdown-menu.shortcut>⌘E</x-ui::dropdown-menu.shortcut></x-ui::dropdown-menu.item>
                <x-ui::dropdown-menu.checkbox-item checked>Show Grid</x-ui::dropdown-menu.checkbox-item>
                <x-ui::dropdown-menu.radio-group><x-ui::dropdown-menu.radio-item checked>Top</x-ui::dropdown-menu.radio-item></x-ui::dropdown-menu.radio-group>
                <x-ui::dropdown-menu.sub>
                    <x-ui::dropdown-menu.sub-trigger>More</x-ui::dropdown-menu.sub-trigger>
                    <x-ui::dropdown-menu.sub-content><x-ui::dropdown-menu.item>Export</x-ui::dropdown-menu.item></x-ui::dropdown-menu.sub-content>
                </x-ui::dropdown-menu.sub>
                <x-ui::dropdown-menu.separator />
                <x-ui::dropdown-menu.item status="danger">Delete</x-ui::dropdown-menu.item>
            </x-ui::dropdown-menu.content>
        </x-ui::dropdown-menu>

        <x-ui::context-menu>
            <x-ui::context-menu.trigger>Right click</x-ui::context-menu.trigger>
            <x-ui::context-menu.content><x-ui::context-menu.item>Copy</x-ui::context-menu.item></x-ui::context-menu.content>
        </x-ui::context-menu>

        <x-ui::menubar>
            <x-ui::menubar.menu>
                <x-ui::menubar.trigger>File</x-ui::menubar.trigger>
                <x-ui::menubar.content>
                    <x-ui::menubar.group>
                        <x-ui::menubar.label inset>Actions</x-ui::menubar.label>
                        <x-ui::menubar.item inset>New <x-ui::menubar.shortcut>⌘N</x-ui::menubar.shortcut></x-ui::menubar.item>
                        <x-ui::menubar.sub>
                            <x-ui::menubar.sub-trigger inset>Share</x-ui::menubar.sub-trigger>
                            <x-ui::menubar.sub-content><x-ui::menubar.item>Email</x-ui::menubar.item></x-ui::menubar.sub-content>
                        </x-ui::menubar.sub>
                    </x-ui::menubar.group>
                    <x-ui::menubar.separator />
                    <x-ui::menubar.checkbox-item checked>Auto Save</x-ui::menubar.checkbox-item>
                    <x-ui::menubar.radio-group><x-ui::menubar.radio-item checked>Default</x-ui::menubar.radio-item></x-ui::menubar.radio-group>
                </x-ui::menubar.content>
            </x-ui::menubar.menu>
        </x-ui::menubar>

        <x-ui::navigation-menu>
            <x-ui::navigation-menu.list>
                <x-ui::navigation-menu.item>
                    <x-ui::navigation-menu.trigger>Docs</x-ui::navigation-menu.trigger>
                    <x-ui::navigation-menu.content>Guide</x-ui::navigation-menu.content>
                </x-ui::navigation-menu.item>
                <x-ui::navigation-menu.item><x-ui::navigation-menu.link href="/docs" active wire:navigate>API</x-ui::navigation-menu.link></x-ui::navigation-menu.item>
            </x-ui::navigation-menu.list>
        </x-ui::navigation-menu>
    BLADE);

    expect($html)
        ->toContain('data-side="bottom"')
        ->toContain('data-align="start"')
        ->toContain('data-offset="8"')
        ->toContain('data-side="top"')
        ->toContain('data-align="center"')
        ->toContain('data-offset="6"')
        ->not->toContain('x-anchor')
        ->toContain('popover="auto"')
        ->toContain('popover="manual"')
        ->toContain('role="tooltip"')
        ->toContain('role="menuitemcheckbox"')
        ->toContain('role="menuitemradio"')
        ->toContain('data-slot="context-menu-content"')
        ->toContain('role="menubar"')
        ->toContain('data-slot="navigation-menu-content"')
        ->toContain('wire:navigate')
        ->not->toContain('class=');
});

it('renders Group 2C disclosure, tabs, toggles, radio-group, toast, toaster, and scroll-area', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::collapsible open>
            <x-ui::collapsible.trigger><x-ui::button>More</x-ui::button></x-ui::collapsible.trigger>
            <x-ui::collapsible.content>Details</x-ui::collapsible.content>
        </x-ui::collapsible>

        <x-ui::accordion value="a">
            <x-ui::accordion.item value="a">
                <x-ui::accordion.trigger>Q1</x-ui::accordion.trigger>
                <x-ui::accordion.content>A1</x-ui::accordion.content>
            </x-ui::accordion.item>
        </x-ui::accordion>

        <x-ui::tabs value="one">
            <x-ui::tabs.list variant="line">
                <x-ui::tabs.trigger value="one">One</x-ui::tabs.trigger>
                <x-ui::tabs.trigger value="two">Two</x-ui::tabs.trigger>
            </x-ui::tabs.list>
            <x-ui::tabs.content value="one">Panel 1</x-ui::tabs.content>
            <x-ui::tabs.content value="two">Panel 2</x-ui::tabs.content>
        </x-ui::tabs>

        <x-ui::toggle name="pin" pressed>Pin</x-ui::toggle>

        <x-ui::toggle-group name="styles" multiple :value="['bold']">
            <x-ui::toggle-group.item value="bold">B</x-ui::toggle-group.item>
            <x-ui::toggle-group.item value="italic">I</x-ui::toggle-group.item>
        </x-ui::toggle-group>

        <x-ui::radio-group name="tier" status="info">
            <x-ui::radio-group.item value="free" checked />
            <x-ui::radio-group.item value="pro" />
        </x-ui::radio-group>

        <x-ui::toaster position="top-right" :visible="3" :max="5" variant="soft" name="alerts" />
        <x-ui::toast variant="soft" status="info">
            <x-ui::toast.icon><x-ui::icon name="info" /></x-ui::toast.icon>
            <x-ui::toast.content><x-ui::toast.title>Heads up</x-ui::toast.title></x-ui::toast.content>
        </x-ui::toast>
        <x-ui::toast variant="outline" status="success">
            <x-ui::toast.icon><x-ui::icon name="circle-check" /></x-ui::toast.icon>
            <x-ui::toast.content>
                <x-ui::toast.title>Saved</x-ui::toast.title>
                <x-ui::toast.description>All changes synced.</x-ui::toast.description>
            </x-ui::toast.content>
            <x-ui::toast.action><x-ui::button size="xs" variant="outline">View</x-ui::button></x-ui::toast.action>
            <x-ui::toast.close><x-ui::button size="icon-xs" variant="ghost">X</x-ui::button></x-ui::toast.close>
        </x-ui::toast>
        <x-ui::toast status="danger">
            <x-ui::toast.content><x-ui::toast.title>Failed</x-ui::toast.title></x-ui::toast.content>
        </x-ui::toast>

        <x-ui::scroll-area orientation="vertical">Scrollable</x-ui::scroll-area>
    BLADE);

    expect($html)
        ->toContain('x-collapse')
        ->toContain('data-slot="accordion-trigger"')
        ->toContain('data-slot="tabs-list"')
        ->toContain('data-variant="line"')
        ->toContain('data-slot="toggle"')
        ->toContain('x-modelable="pressed"')
        ->toContain('data-slot="toggle-group"')
        ->toContain('x-modelable="value"')
        ->not->toContain('type="hidden"')
        ->toContain('role="radiogroup"')
        ->toContain('type="radio"')
        ->toContain('data-slot="toaster"')
        ->toContain('data-name="alerts"')
        ->toContain('data-slot="toast-icon"')
        ->toContain('data-slot="toast-title"')
        ->toContain('data-slot="toast-action"')
        ->toContain('<div data-slot="toast-close"')
        ->toContain('data-variant="soft"')
        ->toContain('data-variant="outline"')
        ->toContain('data-variant="default"')
        ->toContain('role="alert"')
        ->toContain('data-slot="scroll-area-viewport"')
        ->not->toContain('class=');
});

it('binds Batch 2 controls natively with Livewire 4 wire:model', function (): void {
    $component = new class extends Component
    {
        public bool $modalOpen = false;

        public string $activeTab = 'one';

        public string $plan = 'free';

        public function render(): string
        {
            return <<<'BLADE'
            <div>
                <x-ui::dialog wire:model="modalOpen">
                    <x-ui::dialog.content><x-ui::dialog.title>Live</x-ui::dialog.title></x-ui::dialog.content>
                </x-ui::dialog>
                <x-ui::tabs wire:model="activeTab">
                    <x-ui::tabs.list><x-ui::tabs.trigger value="one">One</x-ui::tabs.trigger></x-ui::tabs.list>
                    <x-ui::tabs.content value="one">Body</x-ui::tabs.content>
                </x-ui::tabs>
                <x-ui::radio-group name="plan">
                    <x-ui::radio-group.item wire:model="plan" value="free" />
                    <x-ui::radio-group.item wire:model="plan" value="pro" />
                </x-ui::radio-group>
            </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->set('modalOpen', true)
        ->set('activeTab', 'two')
        ->set('plan', 'pro')
        ->assertSet('modalOpen', true)
        ->assertSet('activeTab', 'two')
        ->assertSet('plan', 'pro');
});

it('validates component-specific semantic variants and rejects invalid or status-color variants', function (): void {
    $expectedMessage = 'Invalid component variant [secondary]. Expected one of: default, soft, outline.';

    expect(fn () => Blade::render('<x-ui::alert variant="secondary">Body</x-ui::alert>'))
        ->toThrow(ViewException::class, $expectedMessage);
    expect(fn () => Blade::render('<x-ui::toast variant="secondary">Body</x-ui::toast>'))
        ->toThrow(ViewException::class, $expectedMessage);
    expect(fn () => Blade::render('<x-ui::toaster variant="secondary" />'))
        ->toThrow(ViewException::class, $expectedMessage);
    expect(fn () => Blade::render('<x-ui::tabs.list variant="pill" />'))
        ->toThrow(ViewException::class, 'Invalid component variant [pill]. Expected one of: default, line.');
    expect(fn () => Blade::render('<x-ui::empty.media variant="image" />'))
        ->toThrow(ViewException::class, 'Invalid component variant [image]. Expected one of: default, icon.');
    expect(fn () => Blade::render('<x-ui::item.media variant="badge" />'))
        ->toThrow(ViewException::class, 'Invalid component variant [badge]. Expected one of: default, icon, image.');
    expect(fn () => Blade::render('<x-ui::field.legend variant="heading">Legend</x-ui::field.legend>'))
        ->toThrow(ViewException::class, 'Invalid component variant [heading]. Expected one of: default, label.');
});

it('inherits Field context into RadioGroup, Toggle, and ToggleGroup for Livewire 4 forms', function (): void {
    $html = Blade::render(<<<'BLADE'
        <x-ui::field name="plan" required disabled>
            <x-ui::field.label>Plan</x-ui::field.label>
            <x-ui::radio-group>
                <x-ui::radio-group.item value="free" />
                <x-ui::radio-group.item value="pro" checked />
            </x-ui::radio-group>
        </x-ui::field>
    BLADE);

    expect($html)
        ->toContain('name="plan"')
        ->toContain('disabled')
        ->toContain('required')
        ->toContain('value="pro" checked')
        ->not->toContain('value="free" checked')
        ->not->toContain('class=');

    $component = new class extends Component
    {
        public bool $pinned = false;

        public string $align = '';

        public function save(): void
        {
            $this->validate([
                'pinned' => 'accepted',
                'align' => 'required',
            ]);
        }

        public function render(): string
        {
            return <<<'BLADE'
                <div>
                    <x-ui::field name="pinned" required>
                        <x-ui::field.label>Pinned</x-ui::field.label>
                        <x-ui::toggle wire:model="pinned">Pin</x-ui::toggle>
                        <x-ui::field.error />
                    </x-ui::field>
                    <x-ui::field name="align" required>
                        <x-ui::field.label>Align</x-ui::field.label>
                        <x-ui::toggle-group wire:model="align" variant="outline">
                            <x-ui::toggle-group.item value="left">Left</x-ui::toggle-group.item>
                            <x-ui::toggle-group.item value="right">Right</x-ui::toggle-group.item>
                        </x-ui::toggle-group>
                        <x-ui::field.error />
                    </x-ui::field>
                </div>
            BLADE;
        }
    };

    Livewire::test($component::class)
        ->call('save')
        ->assertHasErrors(['pinned', 'align'])
        ->assertSeeHtml('data-slot="toggle"')
        ->assertSeeHtml('data-slot="toggle-group"')
        ->assertSeeHtml('data-invalid')
        ->assertSeeHtml('aria-invalid="true"')
        ->assertDontSeeHtml('type="hidden"');
});

it('embeds flashed PHP Toast commands into Toaster initialCommands once', function (): void {
    request()->setLaravelSession(app('session.store'));
    Toast::success('Profile saved', id: 'saved-1');
    Toast::dismiss('old-1');

    $first = Blade::render('<x-ui::toaster />');
    $second = Blade::render('<x-ui::toaster />');

    expect($first)
        ->toContain('initialCommands')
        ->toContain('Profile saved')
        ->toContain('ui-toast-dismiss')
        ->not->toContain('class=');

    expect($second)->not->toContain('initialCommands');
});
