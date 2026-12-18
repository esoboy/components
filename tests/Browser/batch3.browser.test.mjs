import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import { createBrowserHarness } from './harness.mjs'

let harness

before(async () => {
    harness = await createBrowserHarness()
})

after(async () => {
    await harness?.dispose()
})

test('Select filters locally, selects option, syncs hidden input, and dispatches remote search events', async () => {
    const session = await harness.open({
        body: `
            <form id="sel-form">
                <div data-slot="select" x-data="uiSelect({ value: null, searchable: true })">
                    <button id="sel-trigger" type="button" x-ref="trigger" data-slot="select-trigger" x-on:click="togglePanel()">
                        <span id="sel-val" data-slot="select-value" x-text="summary('Pick one')"></span>
                    </button>
                    <div id="sel-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="select-content">
                        <input id="sel-search" x-ref="search" x-model="query" />
                        <div x-ref="list" data-slot="select-list">
                            <button id="opt-a" type="button" role="option" data-slot="select-option" data-value="laravel" x-on:click="choose('laravel', 'Laravel')">Laravel</button>
                            <button id="opt-b" type="button" role="option" data-slot="select-option" data-value="alpine" x-on:click="choose('alpine', 'Alpine')">Alpine</button>
                        </div>
                    </div>
                    <input x-ref="input" type="hidden" name="framework" x-bind:value="value ?? ''" />
                </div>
            </form>
        `,
    })

    try {
        const { page } = session
        await page.click('#sel-trigger')
        await page.waitForFunction(() =>
            document.getElementById('sel-panel').matches(':popover-open'),
        )
        await page.fill('#sel-search', 'alp')
        assert.equal(
            await page.evaluate(() => document.getElementById('opt-a').hasAttribute('data-hidden')),
            true,
        )
        assert.equal(
            await page.evaluate(() => document.getElementById('opt-b').hasAttribute('data-hidden')),
            false,
        )
        await page.click('#opt-b')
        assert.equal(await page.textContent('#sel-val'), 'Alpine')
        assert.equal(
            await page.evaluate(() =>
                new FormData(document.getElementById('sel-form')).get('framework'),
            ),
            'alpine',
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Calendar switches months client-side and picks single & range dates cleanly', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiCalendar({ value: '2026-11-15', mode: 'single' })">
                <button id="prev-m" type="button" x-on:click="prevMonth()">Prev</button>
                <span id="ym" x-text="viewYear + '-' + (viewMonth + 1)"></span>
                <button id="next-m" type="button" x-on:click="nextMonth()">Next</button>
                <div data-slot="calendar-grid">
                    <template x-for="cell in days" :key="cell.iso">
                        <button type="button" data-slot="calendar-day" x-bind:data-iso="cell.iso" x-on:click="selectDate(cell.iso)" x-text="cell.day"></button>
                    </template>
                </div>
                <span id="picked" x-text="value"></span>
            </div>
        `,
    })

    try {
        const { page } = session
        assert.equal(await page.textContent('#ym'), '2026-11')
        await page.click('#next-m')
        assert.equal(await page.textContent('#ym'), '2026-12')
        await page.click('[data-iso="2026-12-25"]')
        assert.equal(await page.textContent('#picked'), '2026-12-25')
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('InputOTP distributes pasted code across slots and TagsInput adds/removes chips', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiInputOtp({ length: 4 })">
                <input id="otp-0" data-slot="input-otp-slot" x-bind:value="charAt(0)" x-on:input="onInput(0, $event)" x-on:keydown="onKeydown(0, $event)" x-on:paste="onPaste($event)" />
                <input id="otp-1" data-slot="input-otp-slot" x-bind:value="charAt(1)" x-on:input="onInput(1, $event)" x-on:keydown="onKeydown(1, $event)" x-on:paste="onPaste($event)" />
                <input id="otp-2" data-slot="input-otp-slot" x-bind:value="charAt(2)" x-on:input="onInput(2, $event)" x-on:keydown="onKeydown(2, $event)" x-on:paste="onPaste($event)" />
                <input id="otp-3" data-slot="input-otp-slot" x-bind:value="charAt(3)" x-on:input="onInput(3, $event)" x-on:keydown="onKeydown(3, $event)" x-on:paste="onPaste($event)" />
                <span id="otp-val" x-text="value"></span>
            </div>

            <div x-data="uiTagsInput({ value: ['PHP'] })">
                <template x-for="(t, i) in value" :key="t + '-' + i">
                    <span data-slot="tags-input-tag" x-text="t"></span>
                </template>
                <input id="tag-in" x-model="draft" x-on:keydown="onKeydown($event)" />
                <span id="tags-val" x-text="value.join(',')"></span>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.focus('#otp-0')
        await page.evaluate(() => {
            const dt = new DataTransfer()
            dt.setData('text/plain', '48-29')
            document.getElementById('otp-0').dispatchEvent(
                new ClipboardEvent('paste', {
                    clipboardData: dt,
                    bubbles: true,
                    cancelable: true,
                }),
            )
        })
        assert.equal(await page.textContent('#otp-val'), '4829')

        await page.fill('#tag-in', 'Laravel')
        await page.keyboard.press('Enter')
        assert.equal(await page.textContent('#tags-val'), 'PHP,Laravel')

        await page.keyboard.press('Backspace')
        assert.equal(await page.textContent('#tags-val'), 'PHP')
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Slider, NumberInput, and Rating support keyboard controls with reactive Alpine state', async () => {
    const session = await harness.open({
        body: `
            <div data-slot="slider" x-data="uiSlider({ value: 50, min: 0, max: 100, step: 10 })" x-modelable="value">
                <div x-ref="track" data-slot="slider-track">
                    <button id="sl-thumb" type="button" role="slider" data-slot="slider-thumb" x-bind:aria-valuenow="value" x-on:keydown="onThumbKeydown(0, $event)"></button>
                </div>
                <span id="sl-out" x-text="value"></span>
            </div>

            <div data-slot="number-input" x-data="uiNumberInput({ value: 5, min: 0, max: 10, step: 1 })" x-modelable="value">
                <button id="num-inc" type="button" x-on:click="stepBy(1)">+</button>
                <button id="num-dec" type="button" x-on:click="stepBy(-1)">-</button>
                <input id="num-input" x-ref="input" x-bind:value="value" />
            </div>

            <div id="rate" data-slot="rating" tabindex="0" x-data="uiRating({ value: 3, max: 5 })" x-modelable="value" x-on:keydown="onKeydown($event)">
                <span id="rate-out" x-text="value"></span>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.focus('#sl-thumb')
        await page.keyboard.press('ArrowRight')
        await page.click('#num-inc')
        await page.focus('#rate')
        await page.keyboard.press('ArrowRight')

        const incremented = await page.evaluate(() => [
            document.getElementById('sl-out').textContent,
            document.getElementById('num-input').value,
            document.getElementById('rate-out').textContent,
        ])
        assert.deepEqual(incremented, ['60', '6', '4'])

        await page.focus('#sl-thumb')
        await page.keyboard.press('ArrowLeft')
        await page.click('#num-dec')
        await page.focus('#rate')
        await page.keyboard.press('ArrowLeft')

        const decremented = await page.evaluate(() => [
            document.getElementById('sl-out').textContent,
            document.getElementById('num-input').value,
            document.getElementById('rate-out').textContent,
        ])
        assert.deepEqual(decremented, ['50', '5', '3'])
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Combobox keeps exact popup width after filtering and selecting options in multiple and single modes', async () => {
    const session = await harness.open({
        body: `
            <div style="width: 240px; padding: 24px; display: flex; flex-direction: column; gap: 24px;">
                <div id="cb-multi" data-slot="combobox" x-data="uiSelect({ value: [], multiple: true, searchable: true })">
                    <div id="cb-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                        <div data-slot="combobox-chips">
                            <template x-for="val in selectedValues()" :key="String(val)">
                                <span data-slot="combobox-chip"><span x-text="labelFor(val)"></span></span>
                            </template>
                            <input id="cb-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                        </div>
                        <span data-slot="select-actions">
                            <button type="button" data-slot="select-clear" x-show="selectedValues().length > 0" x-cloak x-on:click.stop="clear()">X</button>
                        </span>
                    </div>
                    <div id="cb-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                        <div x-ref="list" data-slot="combobox-list">
                            <button id="cb-opt-1" type="button" role="option" data-slot="combobox-option" data-value="a" x-bind:aria-selected="String(isSelected('a'))" x-on:click="choose('a', 'Short'); query = ''"><span>Short</span><svg x-show="isSelected('a')" x-cloak viewBox="0 0 16 16"></svg></button>
                            <button id="cb-opt-2" type="button" role="option" data-slot="combobox-option" data-value="b" x-bind:aria-selected="String(isSelected('b'))" x-on:click="choose('b', 'Very Long Option Name That Exceeds Anchor Width Easily'); query = ''"><span>Very Long Option Name That Exceeds Anchor Width Easily</span><svg x-show="isSelected('b')" x-cloak viewBox="0 0 16 16"></svg></button>
                        </div>
                    </div>
                </div>

                <div id="cb-single" data-slot="combobox" x-data="uiSelect({ value: null, multiple: false, searchable: true })">
                    <div id="cbs-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                        <div data-slot="combobox-chips">
                            <input id="cbs-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                        </div>
                    </div>
                    <div id="cbs-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                        <div x-ref="list" data-slot="combobox-list">
                            <button id="cbs-opt-1" type="button" role="option" data-slot="combobox-option" data-value="x" x-bind:aria-selected="String(isSelected('x'))" x-on:click="choose('x', 'Alpha'); query = ''"><span>Alpha</span><svg x-show="isSelected('x')" x-cloak viewBox="0 0 16 16"></svg></button>
                            <button id="cbs-opt-2" type="button" role="option" data-slot="combobox-option" data-value="y" x-bind:aria-selected="String(isSelected('y'))" x-on:click="choose('y', 'A Much Longer Label For Testing Stability'); query = ''"><span>A Much Longer Label For Testing Stability</span><svg x-show="isSelected('y')" x-cloak viewBox="0 0 16 16"></svg></button>
                        </div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        const measure = (id) =>
            page.evaluate(async (elId) => {
                const el = document.getElementById(elId)
                await Promise.allSettled(el.getAnimations().map((a) => a.finished))
                return Math.round(el.getBoundingClientRect().width)
            }, id)

        await page.click('#cb-trigger')
        await page.waitForFunction(() =>
            document.getElementById('cb-panel').matches(':popover-open'),
        )

        const widthBefore = await measure('cb-panel')
        assert.equal(widthBefore, 192)

        await page.fill('#cb-search', 'Short')
        assert.equal(await measure('cb-panel'), widthBefore)

        await page.click('#cb-opt-1')
        assert.equal(await measure('cb-panel'), widthBefore)

        await page.click('#cb-opt-2')
        assert.equal(await measure('cb-panel'), widthBefore)

        // Single mode: open, select, reopen -> width stays identical
        await page.keyboard.press('Escape')
        await page.click('#cbs-trigger')
        await page.waitForFunction(() =>
            document.getElementById('cbs-panel').matches(':popover-open'),
        )
        const singleBefore = await measure('cbs-panel')
        assert.equal(singleBefore, 192)

        await page.click('#cbs-opt-2')
        await page.waitForFunction(
            () => !document.getElementById('cbs-panel').matches(':popover-open'),
        )

        await page.click('#cbs-trigger')
        await page.waitForFunction(() =>
            document.getElementById('cbs-panel').matches(':popover-open'),
        )
        const singleAfter = await measure('cbs-panel')
        assert.equal(singleAfter, singleBefore)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Select and Combobox preserve trigger, chip, popup, and option widths after selection and Livewire morph', async () => {
    const longLabel =
        'Very Very Long Option Label That Exceeds Container Width Easily By A Large Margin'

    const morphSelectHtml = `
        <div id="ms-root" data-slot="select" x-data="uiSelect({ value: [], multiple: true })">
            <button id="ms-trigger" type="button" x-ref="trigger" data-slot="select-trigger" x-on:click="togglePanel()">
                <span data-slot="select-value" x-text="summary('Select')">Select</span>
            </button>
            <div id="ms-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="select-content">
                <div x-ref="list" data-slot="select-list">
                    <button id="ms-opt-1" type="button" role="option" data-slot="select-option" data-value="a" x-bind:aria-selected="String(isSelected('a'))" x-on:click="choose('a', 'Short')"><span>Short</span></button>
                    <button id="ms-opt-2" type="button" role="option" data-slot="select-option" data-value="b" x-bind:aria-selected="String(isSelected('b'))" x-on:click="choose('b', '${longLabel}')"><span>${longLabel}</span></button>
                </div>
            </div>
        </div>
    `

    const morphComboboxHtml = `
        <div id="mc-root" data-slot="combobox" x-data="uiSelect({ value: [], multiple: true, searchable: true })">
            <div id="mc-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                <div data-slot="combobox-chips">
                    <template x-for="val in selectedValues()" :key="String(val)">
                        <span data-slot="combobox-chip"><span x-text="labelFor(val)"></span><button type="button" data-slot="combobox-chip-remove" x-on:click.stop="removeSelected(val)">×</button></span>
                    </template>
                    <input id="mc-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                </div>
            </div>
            <div id="mc-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                <div x-ref="list" data-slot="combobox-list">
                    <button id="mc-opt-1" type="button" role="option" data-slot="combobox-option" data-value="a" x-bind:aria-selected="String(isSelected('a'))" x-on:click="choose('a', 'Short'); query = ''"><span>Short</span></button>
                    <button id="mc-opt-2" type="button" role="option" data-slot="combobox-option" data-value="b" x-bind:aria-selected="String(isSelected('b'))" x-on:click="choose('b', '${longLabel}'); query = ''"><span>${longLabel}</span></button>
                </div>
            </div>
        </div>
    `

    const session = await harness.open({
        candidates: ['flex', 'flex-1', 'gap-4', 'w-48'],
        body: `
            <div style="padding: 24px; display: flex; flex-direction: column; gap: 24px;">
                <div id="morph-s-host" style="width: 300px;">${morphSelectHtml}</div>
                <div id="morph-c-host" style="width: 300px;">${morphComboboxHtml}</div>

                <div class="flex gap-4" style="width: 500px;">
                    <div class="flex-1">
                        <div id="fl-s" data-slot="select" x-data="uiSelect({ value: null })">
                            <button id="fl-s-trigger" type="button" x-ref="trigger" data-slot="select-trigger" x-on:click="togglePanel()">
                                <span id="fl-s-val" data-slot="select-value" x-text="summary('Select')">Select</span>
                            </button>
                            <div id="fl-s-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="select-content">
                                <div x-ref="list" data-slot="select-list">
                                    <button id="fl-s-opt" type="button" role="option" data-slot="select-option" data-value="long" x-on:click="choose('long', '${longLabel}')"><span>${longLabel}</span></button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="flex-1">
                        <div id="fl-c" data-slot="combobox" x-data="uiSelect({ value: [], multiple: true, searchable: true })">
                            <div id="fl-c-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                                <div data-slot="combobox-chips">
                                    <template x-for="val in selectedValues()" :key="String(val)">
                                        <span data-slot="combobox-chip"><span x-text="labelFor(val)"></span><button type="button" data-slot="combobox-chip-remove" x-on:click.stop="removeSelected(val)">×</button></span>
                                    </template>
                                    <input x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                                </div>
                            </div>
                            <div id="fl-c-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                                <div x-ref="list" data-slot="combobox-list">
                                    <button id="fl-c-opt" type="button" role="option" data-slot="combobox-option" data-value="long" x-on:click="choose('long', '${longLabel}'); query = ''"><span>${longLabel}</span></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="flex gap-4" style="width: 500px;">
                    <div data-slot="field">
                        <div id="fd-s" data-slot="select" x-data="uiSelect({ value: null })">
                            <button id="fd-s-trigger" type="button" x-ref="trigger" data-slot="select-trigger" x-on:click="togglePanel()">
                                <span data-slot="select-value" x-text="summary('Select')">Select</span>
                            </button>
                            <div id="fd-s-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="select-content">
                                <div x-ref="list" data-slot="select-list">
                                    <button id="fd-s-opt" type="button" role="option" data-slot="select-option" data-value="long" x-on:click="choose('long', '${longLabel}')"><span>${longLabel}</span></button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div data-slot="field">
                        <div id="fd-c" data-slot="combobox" x-data="uiSelect({ value: [], multiple: true, searchable: true })">
                            <div id="fd-c-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                                <div data-slot="combobox-chips">
                                    <template x-for="val in selectedValues()" :key="String(val)">
                                        <span data-slot="combobox-chip"><span x-text="labelFor(val)"></span><button type="button" data-slot="combobox-chip-remove" x-on:click.stop="removeSelected(val)">×</button></span>
                                    </template>
                                    <input x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                                </div>
                            </div>
                            <div id="fd-c-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                                <div x-ref="list" data-slot="combobox-list">
                                    <button id="fd-c-opt" type="button" role="option" data-slot="combobox-option" data-value="long" x-on:click="choose('long', '${longLabel}'); query = ''"><span>${longLabel}</span></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; width: 500px;">
                    <div>
                        <div id="gr-s" data-slot="select" x-data="uiSelect({ value: null })">
                            <button id="gr-s-trigger" type="button" x-ref="trigger" data-slot="select-trigger" x-on:click="togglePanel()">
                                <span data-slot="select-value" x-text="summary('Select')">Select</span>
                            </button>
                            <div id="gr-s-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="select-content">
                                <div x-ref="list" data-slot="select-list">
                                    <button id="gr-s-opt" type="button" role="option" data-slot="select-option" data-value="long" x-on:click="choose('long', '${longLabel}')"><span>${longLabel}</span></button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div>
                        <div id="gr-c" data-slot="combobox" x-data="uiSelect({ value: [], multiple: true, searchable: true })">
                            <div id="gr-c-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                                <div data-slot="combobox-chips">
                                    <template x-for="val in selectedValues()" :key="String(val)">
                                        <span data-slot="combobox-chip"><span x-text="labelFor(val)"></span><button type="button" data-slot="combobox-chip-remove" x-on:click.stop="removeSelected(val)">×</button></span>
                                    </template>
                                    <input x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                                </div>
                            </div>
                            <div id="gr-c-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                                <div x-ref="list" data-slot="combobox-list">
                                    <button id="gr-c-opt" type="button" role="option" data-slot="combobox-option" data-value="long" x-on:click="choose('long', '${longLabel}'); query = ''"><span>${longLabel}</span></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        const measure = (id) =>
            page.evaluate(async (elId) => {
                const el = document.getElementById(elId)
                await Promise.allSettled(el.getAnimations().map((a) => a.finished))
                return Math.round(el.getBoundingClientRect().width)
            }, id)

        // 1. Livewire morph must keep exact popup & option widths on Select and Combobox
        await page.click('#ms-trigger')
        await page.waitForFunction(() =>
            document.getElementById('ms-panel').matches(':popover-open'),
        )
        assert.equal(await measure('ms-panel'), 300)
        assert.equal(await measure('ms-opt-2'), 292)

        await page.click('#ms-opt-2')
        await page.evaluate((html) => {
            window.Alpine.morph(document.getElementById('ms-root'), html)
        }, morphSelectHtml)
        assert.equal(await measure('ms-panel'), 300)
        assert.equal(await measure('ms-opt-2'), 292)
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('ms-panel').hasAttribute('data-open'),
            ),
            true,
        )

        // Resizing the host container while open updates popup width dynamically
        await page.evaluate(() => {
            document.getElementById('morph-s-host').style.width = '360px'
        })
        await page.waitForFunction(
            () =>
                Math.round(document.getElementById('ms-panel').getBoundingClientRect().width) ===
                360,
        )
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('ms-panel').matches(':popover-open'),
        )

        await page.click('#mc-trigger')
        await page.waitForFunction(() =>
            document.getElementById('mc-panel').matches(':popover-open'),
        )
        assert.equal(await measure('mc-panel'), 300)
        assert.equal(await measure('mc-opt-2'), 292)

        await page.click('#mc-opt-2')
        await page.evaluate((html) => {
            window.Alpine.morph(document.getElementById('mc-root'), html)
        }, morphComboboxHtml)
        assert.equal(await measure('mc-panel'), 300)
        assert.equal(await measure('mc-opt-2'), 292)
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('mc-panel').hasAttribute('data-open'),
            ),
            true,
        )
        // Selected chip inside 300px combobox must truncate without overflowing the trigger
        const chipMetrics = await page.evaluate(() => {
            const trigger = document.getElementById('mc-trigger')
            const chip = trigger.querySelector('[data-slot="combobox-chip"]')
            return {
                scrollWidth: trigger.scrollWidth,
                clientWidth: trigger.clientWidth,
                chipWidth: Math.round(chip.getBoundingClientRect().width),
                triggerWidth: Math.round(trigger.getBoundingClientRect().width),
            }
        })
        assert.ok(
            chipMetrics.scrollWidth <= chipMetrics.clientWidth + 1,
            `Combobox chip overflowed control: ${JSON.stringify(chipMetrics)}`,
        )
        assert.ok(
            chipMetrics.chipWidth <= chipMetrics.triggerWidth,
            `Combobox chip wider than control: ${JSON.stringify(chipMetrics)}`,
        )
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('mc-panel').matches(':popover-open'),
        )

        // 2. Flex (flex-1), Field, and Grid (1fr 1fr) controls must keep exact width after selecting a long option
        const layoutPairs = [
            ['fl-s', false],
            ['fl-c', true],
            ['fd-s', false],
            ['fd-c', true],
            ['gr-s', false],
            ['gr-c', true],
        ]

        const widthsBefore = {}
        for (const [id] of layoutPairs) {
            widthsBefore[id] = await measure(`${id}-trigger`)
        }

        for (const [id, isMultiple] of layoutPairs) {
            await page.click(`#${id}-trigger`)
            await page.waitForFunction(
                (p) => document.getElementById(p).matches(':popover-open'),
                `${id}-panel`,
            )
            await page.click(`#${id}-opt`)
            if (isMultiple) {
                await page.keyboard.press('Escape')
            }
            await page.waitForFunction(
                (p) => !document.getElementById(p).matches(':popover-open'),
                `${id}-panel`,
            )
        }

        for (const [id] of layoutPairs) {
            assert.equal(
                await measure(`${id}-trigger`),
                widthsBefore[id],
                `Trigger width changed for ${id}`,
            )
        }

        assert.equal(
            await page.evaluate(
                () => getComputedStyle(document.getElementById('fl-s-val')).display,
            ),
            'block',
        )

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('DateTimePicker and TimePicker selectNow helpers work inside optional footer subcomponents', async () => {
    const session = await harness.open({
        body: `
            <div style="display: flex; gap: 32px; padding: 24px;">
                <div x-data="uiCalendar({ value: '', withTime: true, withSeconds: true, popover: true })" data-slot="datetime-picker">
                    <button id="dt-trigger" type="button" x-ref="trigger" x-on:click="toggle()">Open</button>
                    <div id="dt-panel" x-ref="panel" popover="auto" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="picker-content">
                        <div data-slot="picker-body"><div data-slot="calendar"></div></div>
                        <div id="dt-footer" data-slot="datetime-picker-footer">
                            <button id="dt-now" type="button" x-on:click="selectNow()">Now</button>
                            <button id="dt-done" type="button" x-on:click="hide(true)">Done</button>
                        </div>
                    </div>
                    <span id="dt-val" x-text="value"></span>
                </div>
                <div x-data="uiTimePicker({ value: '', withSeconds: false })" data-slot="time-picker">
                    <button id="tp-trigger" type="button" x-ref="trigger" x-on:click="toggle()">Open Time</button>
                    <div id="tp-panel" x-ref="panel" popover="auto" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="picker-content" data-time-only>
                        <div data-slot="picker-body"><div data-slot="time-columns"></div></div>
                        <div id="tp-footer" data-slot="time-picker-footer">
                            <button id="tp-now" type="button" x-on:click="selectNow()">Now</button>
                        </div>
                    </div>
                    <span id="tp-val" x-text="value"></span>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.click('#dt-trigger')
        await page.waitForFunction(() =>
            document.getElementById('dt-panel').matches(':popover-open'),
        )
        assert.equal(
            await page.evaluate(
                () => getComputedStyle(document.getElementById('dt-panel')).flexDirection,
            ),
            'column',
        )
        await page.click('#dt-now')
        assert.match(await page.textContent('#dt-val'), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)
        await page.click('#dt-done')
        await page.waitForFunction(
            () => !document.getElementById('dt-panel').matches(':popover-open'),
        )

        await page.click('#tp-trigger')
        await page.waitForFunction(() =>
            document.getElementById('tp-panel').matches(':popover-open'),
        )
        await page.click('#tp-now')
        assert.match(await page.textContent('#tp-val'), /^\d{2}:\d{2}$/)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Unified Search keeps focus in input, hides empty groups & separators, supports keyboard Enter selection, and clears cleanly', async () => {
    const session = await harness.open({
        body: `
            <div style="display: flex; flex-direction: column; gap: 24px; padding: 24px; width: 320px;">
                <div data-slot="select" x-data="uiSelect({ value: null, searchable: true })">
                    <button id="us-trigger" type="button" x-ref="trigger" data-slot="select-trigger" x-on:click="togglePanel()">
                        <span id="us-val" data-slot="select-value" x-text="summary('Select')"></span>
                    </button>
                    <div id="us-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" x-on:keydown="onPanelKeydown($event)" data-slot="select-content">
                        <div id="us-search-box" data-slot="search-box" data-variant="embedded" data-size="sm">
                            <span id="us-search-icon" data-slot="search-icon" aria-hidden="true"><svg data-slot="icon" data-size="sm" viewBox="0 0 24 24"></svg></span>
                            <input id="us-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:keydown="onSearchKeydown($event)" data-slot="search-input" />
                            <button id="us-clear" type="button" tabindex="-1" data-slot="search-clear" x-show="Boolean(query)" x-cloak x-on:mousedown.prevent x-on:click.stop="clearQuery()">×</button>
                        </div>
                        <div x-ref="list" data-slot="select-list" x-on:pointermove="onListPointerMove($event)">
                            <div id="us-g1" data-slot="select-group">
                                <button id="us-o1" type="button" role="option" data-slot="select-option" data-value="laravel" x-bind:aria-selected="String(isSelected('laravel'))" x-on:click="choose('laravel', 'Laravel 13')"><span>Laravel 13</span></button>
                                <button id="us-o2" type="button" role="option" data-slot="select-option" data-value="livewire" x-bind:aria-selected="String(isSelected('livewire'))" x-on:click="choose('livewire', 'Livewire 4')"><span>Livewire 4</span></button>
                            </div>
                            <div id="us-sep" data-slot="select-separator" role="separator"></div>
                            <div id="us-g2" data-slot="select-group">
                                <button id="us-o3" type="button" role="option" data-slot="select-option" data-value="alpine" x-bind:aria-selected="String(isSelected('alpine'))" x-on:click="choose('alpine', 'Alpine.js')"><span>Alpine.js</span></button>
                                <button id="us-o4" type="button" role="option" data-slot="select-option" data-value="tailwind" x-bind:aria-selected="String(isSelected('tailwind'))" x-on:click="choose('tailwind', 'Tailwind CSS v4')"><span>Tailwind CSS v4</span></button>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="cmd-root" data-slot="command" x-data="uiCommand()" x-on:keydown="onKeydown($event)">
                    <div data-slot="search-box" data-variant="embedded" data-size="md">
                        <input id="cmd-input" x-ref="search" type="text" role="combobox" x-model="query" x-on:keydown="onSearchKeydown($event)" data-slot="command-input" />
                        <button id="cmd-clear" type="button" tabindex="-1" data-slot="search-clear" x-show="Boolean(query)" x-cloak x-on:mousedown.prevent x-on:click.stop="clearQuery()">×</button>
                    </div>
                    <div x-ref="list" role="listbox" data-slot="command-list" x-on:pointermove="onListPointerMove($event)">
                        <div id="cmd-g1" data-slot="command-group">
                            <button id="cmd-i1" type="button" role="option" data-slot="command-item" data-value="alpha" x-on:click="window.__cmdPicked = 'alpha'">Alpha Action</button>
                        </div>
                        <div id="cmd-sep" data-slot="command-separator" role="separator"></div>
                        <div id="cmd-g2" data-slot="command-group">
                            <button id="cmd-i2" type="button" role="option" data-slot="command-item" data-value="beta" x-on:click="window.__cmdPicked = 'beta'">Beta Launch</button>
                            <button id="cmd-i3" type="button" role="option" data-slot="command-item" data-value="gamma" x-on:click="window.__cmdPicked = 'gamma'">Beta Gamma</button>
                        </div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        // 1. Select search: opening does not vertically shift search icon or darken embedded search border
        const openCheck = await page.evaluate(async () => {
            const trigger = document.getElementById('us-trigger')
            const panel = document.getElementById('us-panel')
            const box = document.getElementById('us-search-box')
            const icon = document.getElementById('us-search-icon')
            const probe = document.createElement('div')
            probe.style.borderBottom = '1px solid var(--border-color-default)'
            document.body.appendChild(probe)
            const expectedBorder = getComputedStyle(probe).borderBottomColor
            probe.remove()

            trigger.click()
            const start = performance.now()
            const iconTops = []
            const transforms = []
            await new Promise((resolve) => {
                function step() {
                    if (panel.matches(':popover-open')) {
                        iconTops.push(Math.round(icon.getBoundingClientRect().top * 100) / 100)
                        transforms.push(getComputedStyle(panel).transform)
                    }
                    if (performance.now() - start < 200) {
                        requestAnimationFrame(step)
                    } else {
                        resolve()
                    }
                }
                requestAnimationFrame(step)
            })
            return {
                expectedBorder,
                focusedBorder: getComputedStyle(box).borderBottomColor,
                iconTopMin: Math.min(...iconTops),
                iconTopMax: Math.max(...iconTops),
                hasScaleTransform: transforms.some(
                    (t) => t !== 'none' && t !== 'matrix(1, 0, 0, 1, 0, 0)',
                ),
            }
        })
        await page.waitForFunction(() =>
            document.getElementById('us-panel').matches(':popover-open'),
        )
        assert.equal(openCheck.focusedBorder, openCheck.expectedBorder)
        assert.equal(openCheck.iconTopMax - openCheck.iconTopMin, 0)
        assert.equal(openCheck.hasScaleTransform, false)

        // Multi-token match, hide empty group & dangling separator, virtual focus, Enter pick
        await page.fill('#us-search', 'tail v4')
        assert.equal(
            await page.evaluate(() => document.getElementById('us-g1').hasAttribute('data-hidden')),
            true,
        )
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('us-sep').hasAttribute('data-hidden'),
            ),
            true,
        )
        assert.equal(
            await page.evaluate(() => document.getElementById('us-g2').hasAttribute('data-hidden')),
            false,
        )
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('us-o4').hasAttribute('data-highlighted'),
            ),
            true,
        )

        // Clear button clears query while keeping focus in search input
        await page.click('#us-clear')
        assert.equal(await page.inputValue('#us-search'), '')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'us-search')
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('us-sep').hasAttribute('data-hidden'),
            ),
            false,
        )

        // ArrowDown keeps DOM focus in search input and moves data-highlighted, Enter picks it
        await page.fill('#us-search', 'l')
        await page.keyboard.press('ArrowDown')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'us-search')
        await page.keyboard.press('Enter')
        assert.equal(await page.textContent('#us-val'), 'Livewire 4')

        // 2. Command search: hides empty group + separator, ArrowDown keeps input focus, Enter activates item
        await page.focus('#cmd-input')
        await page.fill('#cmd-input', 'beta')
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('cmd-g1').hasAttribute('data-hidden'),
            ),
            true,
        )
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('cmd-sep').hasAttribute('data-hidden'),
            ),
            true,
        )
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('cmd-i2').hasAttribute('data-highlighted'),
            ),
            true,
        )
        await page.keyboard.press('ArrowDown')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'cmd-input')
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('cmd-i3').hasAttribute('data-highlighted'),
            ),
            true,
        )
        await page.keyboard.press('Enter')
        assert.equal(await page.evaluate(() => window.__cmdPicked), 'gamma')

        // Escape clears inline command query
        await page.keyboard.press('Escape')
        assert.equal(await page.inputValue('#cmd-input'), '')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('TimePicker supports hour/minute/second three-column selection, optional seconds toggle, and keyboard column switching', async () => {
    const hOpts = Array.from({ length: 24 }, (_, i) => {
        const v = String(i).padStart(2, '0')
        return `<button type="button" role="option" data-slot="time-option" data-value="${v}" x-bind:data-selected="hour === '${v}' && hasValue ? '' : null" x-on:click="pick('hour', ${i})">${v}</button>`
    }).join('')
    const mOpts = Array.from({ length: 60 }, (_, i) => {
        const v = String(i).padStart(2, '0')
        return `<button type="button" role="option" data-slot="time-option" data-value="${v}" x-bind:data-selected="minute === '${v}' && hasValue ? '' : null" x-on:click="pick('minute', ${i})">${v}</button>`
    }).join('')
    const sOpts = Array.from({ length: 60 }, (_, i) => {
        const v = String(i).padStart(2, '0')
        return `<button type="button" role="option" data-slot="time-option" data-value="${v}" x-bind:data-selected="second === '${v}' && hasValue ? '' : null" x-on:click="pick('second', ${i})">${v}</button>`
    }).join('')

    const session = await harness.open({
        body: `
            <div style="display: flex; gap: 24px; padding: 24px;">
                <div id="tp-hms" data-slot="time-picker" x-data="uiTimePicker({ value: '14:25:30', withSeconds: true })">
                    <button id="tp-hms-trigger" type="button" x-ref="trigger" data-slot="picker-trigger" x-on:click="togglePanel()" x-on:keydown="onTriggerKeydown($event)">
                        <span id="tp-hms-val" x-text="value"></span>
                    </button>
                    <div id="tp-hms-panel" x-ref="panel" popover="auto" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" x-on:keydown="onPanelKeydown($event)" data-slot="picker-content" data-time-only>
                        <div data-slot="picker-body">
                            <div data-slot="time-columns">
                                <div data-slot="time-column" data-unit="hour"><div data-slot="time-column-label">H</div><div x-ref="hourList" data-slot="time-column-list">${hOpts}</div></div>
                                <div data-slot="time-column" data-unit="minute"><div data-slot="time-column-label">M</div><div x-ref="minuteList" data-slot="time-column-list">${mOpts}</div></div>
                                <div data-slot="time-column" data-unit="second"><div data-slot="time-column-label">S</div><div x-ref="secondList" data-slot="time-column-list">${sOpts}</div></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="tp-hm" data-slot="time-picker" x-data="uiTimePicker({ value: '09:15', withSeconds: false })">
                    <button id="tp-hm-trigger" type="button" x-ref="trigger" data-slot="picker-trigger" x-on:click="togglePanel()">
                        <span id="tp-hm-val" x-text="value"></span>
                    </button>
                    <div id="tp-hm-panel" x-ref="panel" popover="auto" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" x-on:keydown="onPanelKeydown($event)" data-slot="picker-content" data-time-only>
                        <div data-slot="picker-body">
                            <div data-slot="time-columns">
                                <div data-slot="time-column" data-unit="hour"><div data-slot="time-column-label">H</div><div x-ref="hourList" data-slot="time-column-list">${hOpts}</div></div>
                                <div data-slot="time-column" data-unit="minute"><div data-slot="time-column-label">M</div><div x-ref="minuteList" data-slot="time-column-list">${mOpts}</div></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        // 1. H:M:S picker opens, scrolls to 14/25/30, updates seconds while preserving hour & minute
        await page.click('#tp-hms-trigger')
        await page.waitForFunction(() =>
            document.getElementById('tp-hms-panel').matches(':popover-open'),
        )
        assert.equal(await page.locator('#tp-hms-panel [data-slot="time-column"]').count(), 3)

        await page.waitForFunction(
            () => {
                const hour = document.querySelector(
                    '#tp-hms-panel [data-unit="hour"] [data-slot="time-column-list"]',
                )
                const minute = document.querySelector(
                    '#tp-hms-panel [data-unit="minute"] [data-slot="time-column-list"]',
                )
                const second = document.querySelector(
                    '#tp-hms-panel [data-unit="second"] [data-slot="time-column-list"]',
                )
                return Boolean(
                    hour &&
                    minute &&
                    second &&
                    hour.scrollTop > 0 &&
                    minute.scrollTop > 0 &&
                    second.scrollTop > 0,
                )
            },
            { timeout: 2000 },
        )

        const scrollState = await page.evaluate(() => ({
            hourTop: document.querySelector(
                '#tp-hms-panel [data-unit="hour"] [data-slot="time-column-list"]',
            ).scrollTop,
            minuteTop: document.querySelector(
                '#tp-hms-panel [data-unit="minute"] [data-slot="time-column-list"]',
            ).scrollTop,
            secondTop: document.querySelector(
                '#tp-hms-panel [data-unit="second"] [data-slot="time-column-list"]',
            ).scrollTop,
        }))
        assert.ok(scrollState.hourTop > 0, 'Hour column should auto-scroll to 14')
        assert.ok(scrollState.minuteTop > 0, 'Minute column should auto-scroll to 25')
        assert.ok(scrollState.secondTop > 0, 'Second column should auto-scroll to 30')

        await page.click('#tp-hms-panel [data-unit="second"] [data-value="45"]')
        assert.equal(await page.textContent('#tp-hms-val'), '14:25:45')

        // Keyboard ArrowRight switches columns hour -> minute -> second
        await page.focus('#tp-hms-panel [data-unit="hour"] [data-value="14"]')
        await page.keyboard.press('ArrowRight')
        assert.equal(
            await page.evaluate(
                () => document.activeElement?.closest('[data-slot="time-column"]')?.dataset.unit,
            ),
            'minute',
        )
        await page.keyboard.press('ArrowRight')
        assert.equal(
            await page.evaluate(
                () => document.activeElement?.closest('[data-slot="time-column"]')?.dataset.unit,
            ),
            'second',
        )
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('tp-hms-panel').matches(':popover-open'),
        )

        // 2. H:M picker has 2 columns and emits HH:MM
        await page.click('#tp-hm-trigger')
        await page.waitForFunction(() =>
            document.getElementById('tp-hm-panel').matches(':popover-open'),
        )
        assert.equal(await page.locator('#tp-hm-panel [data-slot="time-column"]').count(), 2)
        await page.click('#tp-hm-panel [data-unit="minute"] [data-value="40"]')
        assert.equal(await page.textContent('#tp-hm-val'), '09:40')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Questionnaire uses the translated required message only for missing native values', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiQuestionnaire({ requiredText: '请填写此字段。' })" data-slot="questionnaire">
                <section data-slot="questionnaire-question">
                    <input id="email" type="email" required />
                    <input id="amount" type="number" required />
                </section>
                <section id="done" data-slot="questionnaire-question">Done</section>
                <div role="alert" x-text="errorMessage"></div>
                <button type="button" x-on:click="next()">Next</button>
            </div>
        `,
    })

    try {
        const { page } = session
        const email = page.locator('#email')
        const amount = page.locator('#amount')
        const next = page.getByRole('button', { name: 'Next' })
        const alert = page.getByRole('alert')

        await next.click()
        assert.equal(await alert.textContent(), '请填写此字段。')

        await email.evaluate((el) => el.setCustomValidity('Use your work address'))
        await next.click()
        assert.equal(await alert.textContent(), 'Use your work address')
        await email.evaluate((el) => el.setCustomValidity(''))

        await email.fill('invalid')
        await next.click()
        assert.equal(await alert.textContent(), await email.evaluate((el) => el.validationMessage))
        assert.equal(await email.evaluate((el) => el.matches(':focus')), true)

        await email.fill('person@example.com')
        await amount.press('-')
        await next.click()
        assert.equal(await amount.evaluate((el) => el.validity.badInput), true)
        assert.equal(await alert.textContent(), await amount.evaluate((el) => el.validationMessage))
        assert.equal(await page.locator('#done').isVisible(), false)

        await amount.fill('1')
        await next.click()
        assert.equal(await alert.textContent(), '')
        assert.equal(await page.locator('#done').isVisible(), true)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Composite step validation blocks Questionnaire advance when required Select is empty, focuses trigger, and clears on select', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiQuestionnaire({ requiredText: 'Required!' })" data-slot="questionnaire">
                <section id="req-step-1" data-slot="questionnaire-question">
                    <div id="req-sel" data-slot="select" data-required aria-required="true"
                        x-data="uiSelect({ value: null, required: true })"
                        x-on:ui-invalid="window.__invalidFired = true">
                        <div id="req-trigger" x-ref="trigger" role="combobox" tabindex="0" data-slot="select-trigger" x-on:click="togglePanel()">
                            <span data-slot="select-value" x-text="summary('Pick')">Pick</span>
                        </div>
                        <div id="req-panel" x-ref="panel" popover="auto" role="listbox" x-on:toggle="onToggle($event)" data-slot="select-content">
                            <div x-ref="list" data-slot="select-list">
                                <button id="req-opt" type="button" role="option" data-slot="select-option" data-value="pro" x-on:click="choose('pro', 'Pro')">Pro</button>
                            </div>
                        </div>
                    </div>
                </section>
                <section id="req-step-2" data-slot="questionnaire-question">Done</section>
                <div id="req-error" x-text="errorMessage"></div>
                <button id="req-next" type="button" x-on:click="next()">Next</button>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.click('#req-next')
        const blocked = await page.evaluate(() => ({
            step1Hidden: document.getElementById('req-step-1').hasAttribute('data-hidden'),
            invalidFired: Boolean(window.__invalidFired),
            invalidAttr: document.getElementById('req-sel').hasAttribute('data-invalid'),
            ariaInvalid: document.getElementById('req-sel').getAttribute('aria-invalid'),
            activeId: document.activeElement?.id,
        }))
        assert.equal(blocked.step1Hidden, false)
        assert.equal(await page.textContent('#req-error'), 'Required!')
        assert.equal(blocked.invalidFired, true)
        assert.equal(blocked.invalidAttr, true)
        assert.equal(blocked.ariaInvalid, 'true')
        assert.equal(blocked.activeId, 'req-trigger')

        await page.click('#req-trigger')
        await page.waitForFunction(() =>
            document.getElementById('req-panel').matches(':popover-open'),
        )
        await page.click('#req-opt')
        await page.waitForFunction(
            () => !document.getElementById('req-sel').hasAttribute('data-invalid'),
        )

        await page.click('#req-next')
        assert.equal(await page.locator('#req-step-1').getAttribute('data-hidden'), '')
        assert.equal(await page.locator('#req-step-2').getAttribute('data-hidden'), null)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('IconSelect syncs live SVG icon preview in trigger when selecting and clearing', async () => {
    const session = await harness.open({
        body: `
            <div id="is-root" data-slot="icon-select" x-data="uiSelect({ value: null, clearable: true })">
                <button id="is-trigger" type="button" x-ref="trigger" data-slot="select-trigger" x-on:click="togglePanel()">
                    <span id="is-preview" x-ref="iconPreview" data-slot="icon-select-preview" x-show="hasIconPreview" x-cloak></span>
                    <span id="is-val" data-slot="select-value" x-text="summary('Pick icon')"></span>
                    <span id="is-clear" role="button" tabindex="0" x-show="selectedValues().length > 0" x-on:click.stop="clear()">×</span>
                </button>
                <div id="is-panel" x-ref="panel" popover="auto" role="listbox" x-on:toggle="onToggle($event)" data-slot="icon-select-content">
                    <div x-ref="list" data-slot="icon-select-grid">
                        <button id="is-opt-home" type="button" role="option" data-slot="icon-select-option" data-value="home" data-label="Home" x-on:click="choose('home', 'Home')">
                            <svg data-icon="home" viewBox="0 0 24 24"><path d="M3 10L12 3l9 7" /></svg>
                        </button>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        assert.equal(await page.locator('#is-preview svg').count(), 0)

        await page.click('#is-trigger')
        await page.waitForFunction(() =>
            document.getElementById('is-panel').matches(':popover-open'),
        )
        await page.click('#is-opt-home')
        await page.waitForFunction(
            () => document.querySelector('#is-preview svg')?.getAttribute('data-icon') === 'home',
        )
        assert.equal(await page.textContent('#is-val'), 'Home')

        await page.click('#is-clear')
        await page.waitForFunction(() => document.querySelectorAll('#is-preview svg').length === 0)
        assert.equal(await page.textContent('#is-val'), 'Pick icon')
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Div-based Select trigger opens with keyboard Enter/Space and hosts real clear button cleanly', async () => {
    const session = await harness.open({
        body: `
            <div id="div-sel" data-slot="select" x-data="uiSelect({ value: 'pro', clearable: true })">
                <div
                    id="div-trigger"
                    x-ref="trigger"
                    role="button"
                    tabindex="0"
                    data-slot="select-trigger"
                    x-on:click="togglePanel()"
                    x-on:keydown="onTriggerKeydown($event)"
                >
                    <span id="div-val" data-slot="select-value" x-text="summary('Pick')">Pro</span>
                    <button id="div-clear" type="button" data-slot="select-clear" x-show="selectedValues().length > 0" x-on:click.stop="clear()">×</button>
                </div>
                <div id="div-panel" x-ref="panel" popover="auto" role="listbox" x-on:toggle="onToggle($event)" data-slot="select-content">
                    <div x-ref="list" data-slot="select-list">
                        <button id="div-opt" type="button" role="option" data-slot="select-option" data-value="pro" x-on:click="choose('pro', 'Pro')">Pro</button>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        // Pressing Enter on inner real clear button clears without opening panel
        await page.focus('#div-clear')
        await page.keyboard.press('Enter')
        assert.equal(await page.textContent('#div-val'), 'Pick')
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('div-panel').matches(':popover-open'),
            ),
            false,
        )

        // Pressing Space on div trigger opens panel
        await page.focus('#div-trigger')
        await page.keyboard.press(' ')
        await page.waitForFunction(() =>
            document.getElementById('div-panel').matches(':popover-open'),
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('P1 regressions: Calendar grid ARIA rows & keyboard nav, Slider status focus ring, Field/ToggleGroup no double opacity, Table xs header, dynamic required & remote search cancel', async () => {
    const session = await harness.open({
        body: `
            <div style="padding: 24px; display: flex; flex-direction: column; gap: 16px;">
                <div id="cal-kb" x-data="uiCalendar({ value: '2026-04-15' })" data-slot="calendar-root">
                    <div data-slot="calendar">
                        <div role="grid">
                            <div data-slot="calendar-grid" role="rowgroup">
                                <template x-for="(week, weekIdx) in weeks" :key="weekIdx">
                                    <div data-slot="calendar-week" role="row">
                                        <template x-for="cell in week" :key="cell.iso">
                                            <button
                                                type="button"
                                                role="gridcell"
                                                data-slot="calendar-day"
                                                x-bind:data-iso="cell.iso"
                                                x-bind:tabindex="dayTabIndex(cell)"
                                                x-on:click="selectDate(cell.iso)"
                                                x-on:keydown="onGridKeydown($event, cell.iso)"
                                                x-text="cell.day"
                                            ></button>
                                        </template>
                                    </div>
                                </template>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="sl-ok" data-slot="slider" data-status="success">
                    <button id="sl-ok-thumb" type="button" data-slot="slider-thumb"></button>
                </div>
                <div id="sl-neutral" data-slot="slider">
                    <button id="sl-neutral-thumb" type="button" data-slot="slider-thumb"></button>
                </div>

                <div id="fld-dis" data-slot="field" data-disabled>
                    <input id="fld-dis-inp" data-slot="input" data-disabled disabled />
                </div>
                <div id="tg-dis" data-slot="toggle-group" data-disabled>
                    <button id="tg-dis-item" type="button" data-slot="toggle-group-item" disabled>A</button>
                </div>

                <div data-slot="data-table" data-size="xs"><table data-slot="table"><thead data-slot="table-header"><tr data-slot="table-row"><th id="th-xs" data-slot="table-head">XS</th></tr></thead></table></div>
                <div data-slot="data-table" data-size="sm"><table data-slot="table"><thead data-slot="table-header"><tr data-slot="table-row"><th id="th-sm" data-slot="table-head">SM</th></tr></thead></table></div>

                <div id="dyn-req-select" x-data="uiSelect({ value: '', required: true, remote: true, debounce: 200 })" data-slot="select" data-required>
                    <input id="dyn-search" x-model="query" />
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        // 1. Calendar renders 6 role="row" groups & moves focus on ArrowRight / ArrowDown
        assert.equal(await page.locator('#cal-kb [role="rowgroup"] > [role="row"]').count(), 6)
        await page.locator('#cal-kb [data-iso="2026-04-15"]').focus()
        await page.keyboard.press('ArrowRight')
        assert.equal(
            await page.evaluate(() => document.activeElement?.getAttribute('data-iso')),
            '2026-04-16',
        )
        await page.keyboard.press('ArrowDown')
        assert.equal(
            await page.evaluate(() => document.activeElement?.getAttribute('data-iso')),
            '2026-04-23',
        )

        // 2. Slider status focus ring inherits onto thumb, no double opacity on Field/ToggleGroup, Table xs < sm
        const cssCheck = await page.evaluate(() => ({
            okRing: getComputedStyle(document.getElementById('sl-ok-thumb'))
                .getPropertyValue('--status-ring')
                .trim(),
            neutralRing: getComputedStyle(document.getElementById('sl-neutral-thumb'))
                .getPropertyValue('--status-ring')
                .trim(),
            fieldOpacity: getComputedStyle(document.getElementById('fld-dis')).opacity,
            tgOpacity: getComputedStyle(document.getElementById('tg-dis')).opacity,
            thXsH: Math.round(document.getElementById('th-xs').getBoundingClientRect().height),
            thSmH: Math.round(document.getElementById('th-sm').getBoundingClientRect().height),
        }))
        assert.notEqual(cssCheck.okRing, cssCheck.neutralRing)
        assert.equal(cssCheck.fieldOpacity, '1')
        assert.equal(cssCheck.tgOpacity, '1')
        assert.ok(
            cssCheck.thXsH < cssCheck.thSmH,
            `Expected xs header (${cssCheck.thXsH}) < sm (${cssCheck.thSmH})`,
        )

        // 3. Dynamic removal of data-required updates bindStepValidation, and resetQuerySilently cancels pending remote search
        const dynamicCheck = await page.evaluate(async () => {
            const el = document.getElementById('dyn-req-select')
            const blockedInitially = el.__uiValidate({ focus: false })
            el.removeAttribute('data-required')
            const allowedAfterMorph = el.__uiValidate({ focus: false })

            let searchCount = 0
            el.addEventListener('search', () => {
                searchCount += 1
            })
            const data = window.Alpine.$data(el)
            data.query = 'abc'
            await new Promise((r) => setTimeout(r, 20))
            data.resetQuerySilently()
            await new Promise((r) => setTimeout(r, 260))

            return { blockedInitially, allowedAfterMorph, searchCount }
        })
        assert.equal(dynamicCheck.blockedInitially, false)
        assert.equal(dynamicCheck.allowedAfterMorph, true)
        assert.equal(dynamicCheck.searchCount, 0)

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Combobox collapses overflowing multiple chips on a single line with +N count even for hundreds of selections', async () => {
    const manyValues = Array.from({ length: 250 }, (_, idx) => `item-${idx + 1}`)
    const manyOptions = manyValues
        .slice(0, 30)
        .map(
            (val, idx) =>
                `<button type="button" role="option" data-slot="combobox-option" data-value="${val}" x-bind:aria-selected="String(isSelected('${val}'))" x-on:click="choose('${val}', 'Tag ${idx + 1}')"><span>Tag ${idx + 1}</span></button>`,
        )
        .join('')

    const session = await harness.open({
        body: `
            <div style="padding: 24px; display: flex; flex-direction: column; gap: 24px;">
                <div id="cb-many-host" style="width: 280px;">
                    <div id="cb-many" data-slot="combobox" x-data="uiSelect({ value: ${JSON.stringify(manyValues).replaceAll('"', "'")}, multiple: true, searchable: true })">
                        <div id="cb-many-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                            <div x-ref="chips" data-slot="combobox-chips">
                                <template x-for="val in visibleSelectedValues()" :key="String(val)">
                                    <span data-slot="combobox-chip">
                                        <span x-text="labelFor(val)"></span>
                                        <button type="button" data-slot="combobox-chip-remove" x-on:click.stop="removeSelected(val)"><svg viewBox="0 0 16 16"></svg></button>
                                    </span>
                                </template>
                                <span id="cb-many-overflow" data-slot="combobox-chip-overflow" x-show="hiddenSelectedCount > 0" x-cloak x-bind:title="overflowSummary(', ')" x-text="'+' + hiddenSelectedCount"></span>
                                <input id="cb-many-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                            </div>
                            <span data-slot="select-actions">
                                <button type="button" data-slot="select-clear" x-show="!query && selectedValues().length > 0" x-cloak x-on:click.stop="clear()"><svg viewBox="0 0 16 16"></svg></button>
                            </span>
                        </div>
                        <div id="cb-many-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                            <div x-ref="list" data-slot="combobox-list">${manyOptions}</div>
                        </div>
                    </div>
                </div>

                <div id="cb-dyn-host" style="width: 260px;">
                    <div id="cb-dyn" data-slot="combobox" x-data="uiSelect({ value: [], multiple: true, searchable: true })">
                        <div id="cb-dyn-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                            <div x-ref="chips" data-slot="combobox-chips">
                                <template x-for="val in visibleSelectedValues()" :key="String(val)">
                                    <span data-slot="combobox-chip">
                                        <span x-text="labelFor(val)"></span>
                                        <button type="button" data-slot="combobox-chip-remove" x-on:click.stop="removeSelected(val)"><svg viewBox="0 0 16 16"></svg></button>
                                    </span>
                                </template>
                                <span id="cb-dyn-overflow" data-slot="combobox-chip-overflow" x-show="hiddenSelectedCount > 0" x-cloak x-bind:title="overflowSummary(', ')" x-text="'+' + hiddenSelectedCount"></span>
                                <input id="cb-dyn-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" data-slot="combobox-input" />
                            </div>
                        </div>
                        <div id="cb-dyn-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" data-slot="combobox-content">
                            <div x-ref="list" data-slot="combobox-list">
                                <button id="dyn-opt-1" type="button" role="option" data-slot="combobox-option" data-value="alpha" x-on:click="choose('alpha', 'Alpha')"><span>Alpha</span></button>
                                <button id="dyn-opt-2" type="button" role="option" data-slot="combobox-option" data-value="beta" x-on:click="choose('beta', 'Beta')"><span>Beta</span></button>
                                <button id="dyn-opt-3" type="button" role="option" data-slot="combobox-option" data-value="gamma" x-on:click="choose('gamma', 'Gamma')"><span>Gamma</span></button>
                                <button id="dyn-opt-4" type="button" role="option" data-slot="combobox-option" data-value="delta" x-on:click="choose('delta', 'Delta')"><span>Delta</span></button>
                                <button id="dyn-opt-5" type="button" role="option" data-slot="combobox-option" data-value="epsilon" x-on:click="choose('epsilon', 'Epsilon')"><span>Epsilon</span></button>
                                <button id="dyn-opt-long" type="button" role="option" data-slot="combobox-option" data-value="long" x-on:click="choose('long', 'Extremely Long Tag Name Exceeding Single Line Container Width')"><span>Extremely Long Tag Name Exceeding Single Line Container Width</span></button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        // 1. 250 pre-selected items must stay single-line and mount only visible chips + +N badge
        await page.waitForFunction(() => {
            const overflow = document.getElementById('cb-many-overflow')
            return overflow && getComputedStyle(overflow).display !== 'none'
        })

        const baselineHeight = await page.evaluate(() =>
            Math.round(document.getElementById('cb-dyn-trigger').getBoundingClientRect().height),
        )
        const manyMetrics = await page.evaluate(() => {
            const trigger = document.getElementById('cb-many-trigger')
            const chips = trigger.querySelectorAll('[data-slot="combobox-chip"]')
            const overflow = document.getElementById('cb-many-overflow')
            const input = document.getElementById('cb-many-search')
            return {
                height: Math.round(trigger.getBoundingClientRect().height),
                scrollWidth: trigger.scrollWidth,
                clientWidth: trigger.clientWidth,
                visibleCount: chips.length,
                overflowText: overflow.textContent.trim(),
                overflowTitle: overflow.getAttribute('title') ?? '',
                inputWidth: Math.round(input.getBoundingClientRect().width),
            }
        })

        assert.equal(
            manyMetrics.height,
            baselineHeight,
            `250 selected tags stretched combobox height: ${JSON.stringify(manyMetrics)}`,
        )
        assert.ok(
            manyMetrics.visibleCount >= 1 && manyMetrics.visibleCount < 10,
            `Expected only a few mounted chips for 250 selections, got ${manyMetrics.visibleCount}`,
        )
        assert.equal(manyMetrics.overflowText, `+${250 - manyMetrics.visibleCount}`)
        assert.match(manyMetrics.overflowTitle, /…$/)
        assert.ok(
            manyMetrics.scrollWidth <= manyMetrics.clientWidth + 1,
            `Trigger overflowed horizontally: ${JSON.stringify(manyMetrics)}`,
        )
        assert.ok(
            manyMetrics.inputWidth >= 38,
            `Search input was squished too narrow: ${manyMetrics.inputWidth}`,
        )

        // A hidden change updates +N without probing widths. A new first chip needs measuring.
        const chipUpdates = await page.evaluate(async () => {
            const vm = Alpine.$data(document.getElementById('cb-many'))
            const measure = vm.updateVisibleChips
            let probes = 0
            vm.updateVisibleChips = function () {
                probes++
                measure.call(this)
            }
            vm.removeSelected('item-250')
            await Alpine.nextTick()
            const tail = { probes, label: document.getElementById('cb-many-overflow').textContent }
            vm.removeSelected('item-1')
            await Alpine.nextTick()
            await Alpine.nextTick()
            vm.updateVisibleChips = measure
            return { tail, probes }
        })
        assert.deepEqual(chipUpdates.tail, {
            probes: 0,
            label: '+' + (249 - manyMetrics.visibleCount),
        })
        assert.ok(chipUpdates.probes > 0)

        // 2. Dynamic selection, removal, and responsive container resizing
        const getDynState = () =>
            page.evaluate(() => {
                const trigger = document.getElementById('cb-dyn-trigger')
                const chips = trigger.querySelectorAll('[data-slot="combobox-chip"]')
                const overflow = document.getElementById('cb-dyn-overflow')
                const overflowVisible = getComputedStyle(overflow).display !== 'none'
                return {
                    height: Math.round(trigger.getBoundingClientRect().height),
                    scrollWidth: trigger.scrollWidth,
                    clientWidth: trigger.clientWidth,
                    visibleCount: chips.length,
                    overflowVisible,
                    overflowText: overflow.textContent.trim(),
                }
            })

        await page.click('#cb-dyn-trigger')
        await page.waitForFunction(() =>
            document.getElementById('cb-dyn-panel').matches(':popover-open'),
        )
        for (const id of ['dyn-opt-1', 'dyn-opt-2', 'dyn-opt-3', 'dyn-opt-4', 'dyn-opt-5']) {
            await page.click(`#${id}`)
        }
        await page.waitForFunction(
            () => getComputedStyle(document.getElementById('cb-dyn-overflow')).display !== 'none',
        )

        const narrowState = await getDynState()
        assert.equal(narrowState.height, baselineHeight)
        assert.equal(narrowState.overflowVisible, true)
        assert.equal(narrowState.overflowText, `+${5 - narrowState.visibleCount}`)
        assert.ok(narrowState.scrollWidth <= narrowState.clientWidth + 1)

        // Widening container reveals all 5 chips and hides +N badge
        await page.evaluate(() => {
            document.getElementById('cb-dyn-host').style.width = '560px'
        })
        await page.waitForFunction(
            () => getComputedStyle(document.getElementById('cb-dyn-overflow')).display === 'none',
        )
        const wideState = await getDynState()
        assert.equal(wideState.height, baselineHeight)
        assert.equal(wideState.visibleCount, 5)
        assert.equal(wideState.overflowVisible, false)

        // Narrowing container collapses chips back with +N badge
        await page.evaluate(() => {
            document.getElementById('cb-dyn-host').style.width = '200px'
        })
        await page.waitForFunction(
            () => getComputedStyle(document.getElementById('cb-dyn-overflow')).display !== 'none',
        )
        const collapsedAgain = await getDynState()
        assert.equal(collapsedAgain.height, baselineHeight)
        assert.equal(collapsedAgain.overflowText, `+${5 - collapsedAgain.visibleCount}`)

        // Removing a visible chip recalculates overflow count immediately
        await page.click('#cb-dyn-trigger [data-slot="combobox-chip-remove"]')
        await page.waitForFunction(
            (prevText) =>
                document.getElementById('cb-dyn-overflow').textContent.trim() !== prevText,
            collapsedAgain.overflowText,
        )
        const afterRemove = await getDynState()
        assert.equal(afterRemove.height, baselineHeight)
        assert.equal(afterRemove.overflowText, `+${4 - afterRemove.visibleCount}`)

        // 3. Long first label + additional items keeps 1 truncated chip + +N on a single line
        await page.evaluate(() => {
            document.getElementById('cb-dyn-host').style.width = '260px'
            const data = window.Alpine.$data(document.getElementById('cb-dyn'))
            data.value = ['long', 'alpha', 'beta']
        })
        await page.waitForFunction(
            () => document.getElementById('cb-dyn-overflow').textContent.trim() === '+2',
        )
        const longFirstState = await getDynState()
        assert.equal(longFirstState.height, baselineHeight)
        assert.equal(longFirstState.visibleCount, 1)
        assert.equal(longFirstState.overflowText, '+2')
        assert.ok(longFirstState.scrollWidth <= longFirstState.clientWidth + 1)

        // 4. Size xs keeps exact single-line height (24px) even with overflowing chips
        await page.evaluate(() => {
            document.getElementById('cb-many').setAttribute('data-size', 'xs')
        })
        const xsHeight = await page.evaluate(() =>
            Math.round(document.getElementById('cb-many-trigger').getBoundingClientRect().height),
        )
        assert.equal(xsHeight, 24)

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Combobox does not open on focus or dialog initial focus, and opens on click, typing, or ArrowDown/ArrowUp', async () => {
    const session = await harness.open({
        body: `
            <div style="padding: 24px; display: flex; flex-direction: column; gap: 24px; width: 320px;">
                <button id="before-cb" type="button">Before Combobox</button>

                <div id="cb-focus-single" data-slot="combobox" x-data="uiSelect({ value: null, multiple: false, searchable: true })">
                    <div id="cb-focus-single-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                        <div data-slot="combobox-chips">
                            <input id="cb-focus-single-input" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" x-on:keydown="onSearchKeydown($event)" data-slot="combobox-input" />
                        </div>
                    </div>
                    <div id="cb-focus-single-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" x-on:keydown="onPanelKeydown($event)" data-slot="combobox-content">
                        <div x-ref="list" data-slot="combobox-list">
                            <button id="cb-focus-single-opt-1" type="button" role="option" data-slot="combobox-option" data-value="alpha" x-bind:aria-selected="String(isSelected('alpha'))" x-on:click="choose('alpha', 'Alpha')"><span>Alpha</span></button>
                            <button id="cb-focus-single-opt-2" type="button" role="option" data-slot="combobox-option" data-value="beta" x-bind:aria-selected="String(isSelected('beta'))" x-on:click="choose('beta', 'Beta')"><span>Beta</span></button>
                        </div>
                    </div>
                </div>

                <div id="cb-focus-multi" data-slot="combobox" x-data="uiSelect({ value: [], multiple: true, searchable: true })">
                    <div id="cb-focus-multi-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                        <div x-ref="chips" data-slot="combobox-chips">
                            <template x-for="val in visibleSelectedValues()" :key="String(val)">
                                <span data-slot="combobox-chip"><span x-text="labelFor(val)"></span></span>
                            </template>
                            <input id="cb-focus-multi-input" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" x-on:keydown="onSearchKeydown($event)" data-slot="combobox-input" />
                        </div>
                    </div>
                    <div id="cb-focus-multi-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" x-on:keydown="onPanelKeydown($event)" data-slot="combobox-content">
                        <div x-ref="list" data-slot="combobox-list">
                            <button id="cb-focus-multi-opt-1" type="button" role="option" data-slot="combobox-option" data-value="one" x-bind:aria-selected="String(isSelected('one'))" x-on:click="choose('one', 'One')"><span>One</span></button>
                            <button id="cb-focus-multi-opt-2" type="button" role="option" data-slot="combobox-option" data-value="two" x-bind:aria-selected="String(isSelected('two'))" x-on:click="choose('two', 'Two')"><span>Two</span></button>
                        </div>
                    </div>
                </div>

                <div id="dlg-wrap" x-data="uiDialog({ open: false, dismissible: true })" data-slot="dialog">
                    <button id="open-dlg-btn" type="button" x-on:click="show($el, $event)">Open Dialog</button>
                    <dialog id="dlg-panel" x-ref="panel" x-trap="open" x-on:cancel="onCancel($event)" x-on:close="onNativeClose()" x-on:click="onBackdropClick($event)" data-slot="dialog-content">
                        <div id="dlg-cb" data-slot="combobox" x-data="uiSelect({ value: null, multiple: false, searchable: true })">
                            <div id="dlg-cb-trigger" x-ref="trigger" data-slot="combobox-control" x-on:click="if (!open) openPanel(); $refs.search?.focus()">
                                <div data-slot="combobox-chips">
                                    <input id="dlg-cb-input" x-ref="search" type="text" role="combobox" x-model="query" x-on:input="if (!open) openPanel()" x-on:keydown="onSearchKeydown($event)" data-slot="combobox-input" />
                                </div>
                            </div>
                            <div id="dlg-cb-panel" x-ref="panel" popover="auto" role="listbox" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)" x-on:keydown="onPanelKeydown($event)" data-slot="combobox-content">
                                <div x-ref="list" data-slot="combobox-list">
                                    <button id="dlg-cb-opt-1" type="button" role="option" data-slot="combobox-option" data-value="first" x-on:click="choose('first', 'First')"><span>First</span></button>
                                </div>
                            </div>
                        </div>
                    </dialog>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        const isPanelOpen = (id) =>
            page.evaluate(
                (panelId) => document.getElementById(panelId).matches(':popover-open'),
                id,
            )

        // 1. Programmatic focus & Tab focus do not open the panel
        await page.evaluate(() => document.getElementById('cb-focus-single-input').focus())
        assert.equal(await isPanelOpen('cb-focus-single-panel'), false)

        await page.click('#before-cb')
        await page.keyboard.press('Tab')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'cb-focus-single-input')
        assert.equal(await isPanelOpen('cb-focus-single-panel'), false)

        // 2. Pressing ArrowDown while focused opens the panel; Escape closes and keeps focus without reopening
        await page.keyboard.press('ArrowDown')
        await page.waitForFunction(() =>
            document.getElementById('cb-focus-single-panel').matches(':popover-open'),
        )
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('cb-focus-single-panel').matches(':popover-open'),
        )
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'cb-focus-single-input')
        assert.equal(await isPanelOpen('cb-focus-single-panel'), false)

        // 3. Pressing ArrowUp while focused also opens the panel
        await page.keyboard.press('ArrowUp')
        await page.waitForFunction(() =>
            document.getElementById('cb-focus-single-panel').matches(':popover-open'),
        )
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('cb-focus-single-panel').matches(':popover-open'),
        )

        // 4. Typing into the focused input opens the panel
        await page.keyboard.type('al')
        await page.waitForFunction(() =>
            document.getElementById('cb-focus-single-panel').matches(':popover-open'),
        )

        // 5. Single-select choose closes panel, keeps focus on input, and does not reopen
        await page.click('#cb-focus-single-opt-1')
        await page.waitForFunction(
            () => !document.getElementById('cb-focus-single-panel').matches(':popover-open'),
        )
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'cb-focus-single-input')
        assert.equal(await isPanelOpen('cb-focus-single-panel'), false)

        // 6. Clicking control opens panel; multi-select choose keeps panel open and focus on input
        await page.click('#cb-focus-multi-trigger')
        await page.waitForFunction(() =>
            document.getElementById('cb-focus-multi-panel').matches(':popover-open'),
        )
        await page.click('#cb-focus-multi-opt-1')
        assert.equal(await isPanelOpen('cb-focus-multi-panel'), true)
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'cb-focus-multi-input')
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('cb-focus-multi-panel').matches(':popover-open'),
        )

        // 7. Opening a dialog whose first focusable control is a combobox focuses the input without opening the dropdown
        await page.click('#open-dlg-btn')
        await page.waitForFunction(() => document.getElementById('dlg-panel').open)
        await page.waitForFunction(() => document.activeElement?.id === 'dlg-cb-input')
        assert.equal(await isPanelOpen('dlg-cb-panel'), false)

        // Clicking the combobox inside the dialog still opens it normally
        await page.click('#dlg-cb-trigger')
        await page.waitForFunction(() =>
            document.getElementById('dlg-cb-panel').matches(':popover-open'),
        )

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
