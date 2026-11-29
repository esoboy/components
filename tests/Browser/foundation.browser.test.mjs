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

test('utilities override @layer components without tailwind-merge and @layer theme switches dark mode', async () => {
    const session = await harness.open({
        extraCss: `
            @layer components {
                [data-slot="demo-box"] {
                    background-color: var(--color-primary);
                    border-radius: var(--radius-control);
                    height: var(--height-control-md);
                }
            }
        `,
        candidates: ['bg-emerald-600', 'rounded-full', 'h-12'],
        body: `
            <div id="default-box" data-slot="demo-box"></div>
            <div id="override-box" data-slot="demo-box" class="bg-emerald-600 rounded-full h-12"></div>
        `,
    })

    try {
        const metrics = await session.page.evaluate(() => {
            const def = getComputedStyle(document.getElementById('default-box'))
            const ovr = getComputedStyle(document.getElementById('override-box'))
            const lightBg = getComputedStyle(document.documentElement)
                .getPropertyValue('--color-background')
                .trim()
            document.documentElement.classList.add('dark')
            const darkBg = getComputedStyle(document.documentElement)
                .getPropertyValue('--color-background')
                .trim()
            return {
                defHeight: def.height,
                ovrHeight: ovr.height,
                ovrRadius: ovr.borderRadius,
                defBg: def.backgroundColor,
                ovrBg: ovr.backgroundColor,
                lightBg,
                darkBg,
            }
        })

        assert.equal(metrics.defHeight, '32px')
        assert.equal(metrics.ovrHeight, '48px')
        assert.notEqual(metrics.defBg, metrics.ovrBg)
        assert.notEqual(metrics.lightBg, metrics.darkBg)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('uiDialog manages native <dialog> showModal, Escape close, focus restore, and dismissible=false', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiDialog({ dismissible: true })">
                <button id="open-btn" type="button" x-on:click="show($el)">Open</button>
                <dialog id="dlg" x-ref="panel" data-slot="dialog-content"
                    x-on:click="onBackdropClick($event)"
                    x-on:cancel="onCancel($event)"
                    x-on:close="onNativeClose()">
                    <button id="inner-btn" type="button" x-on:click="hide()">Done</button>
                </dialog>
            </div>
            <div x-data="uiDialog({ dismissible: false })">
                <button id="open-alert" type="button" x-on:click="show($el)">Open Alert</button>
                <dialog id="alert-dlg" x-ref="panel" data-slot="alert-dialog-content"
                    x-on:click="onBackdropClick($event)"
                    x-on:cancel="onCancel($event)"
                    x-on:close="onNativeClose()">
                    <button id="alert-close" type="button" x-on:click="hide()">Confirm</button>
                </dialog>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.click('#open-btn')
        assert.equal(await page.evaluate(() => document.getElementById('dlg').open), true)
        assert.equal(
            await page.evaluate(() => document.getElementById('dlg').hasAttribute('data-open')),
            true,
        )

        await page.keyboard.press('Escape')
        await page.waitForFunction(() => !document.getElementById('dlg').open)
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'open-btn')

        await page.click('#open-alert')
        assert.equal(await page.evaluate(() => document.getElementById('alert-dlg').open), true)
        await page.keyboard.press('Escape')
        assert.equal(await page.evaluate(() => document.getElementById('alert-dlg').open), true)
        await page.click('#alert-close')
        await page.waitForFunction(() => !document.getElementById('alert-dlg').open)

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('uiPopover anchors accurately with Livewire 4 built-in x-anchor and native Popover API', async () => {
    const session = await harness.open({
        body: `
            <div style="height: 400px"></div>
            <div x-data="uiPopover()" style="padding-left: 120px;">
                <button id="pop-trigger" x-ref="trigger" type="button" x-on:click="toggle()">Trigger</button>
                <div id="pop-panel" x-ref="panel" popover="auto" data-slot="popover-content"
                    x-anchor.bottom-start.offset.8.fixed="$refs.trigger"
                    x-on:toggle="onToggle($event)"
                    style="width: 160px; height: 60px; background: white;">
                    Popover Body
                </div>
            </div>
            <div style="height: 1000px"></div>
        `,
    })

    try {
        const { page } = session
        await page.evaluate(() => window.scrollTo(0, 250))
        await page.click('#pop-trigger')
        await page.waitForFunction(() =>
            document.getElementById('pop-panel').matches(':popover-open'),
        )
        await page.evaluate(() =>
            Promise.allSettled(
                document
                    .getElementById('pop-panel')
                    .getAnimations()
                    .map((a) => a.finished),
            ),
        )

        const pos = await page.evaluate(() => {
            const trigger = document.getElementById('pop-trigger').getBoundingClientRect()
            const panel = document.getElementById('pop-panel').getBoundingClientRect()
            return { trigger, panel }
        })

        assert.ok(
            Math.abs(pos.panel.left - pos.trigger.left) <= 2,
            `Expected panel.left (${pos.panel.left}) near trigger.left (${pos.trigger.left})`,
        )
        assert.ok(
            pos.panel.top >= pos.trigger.bottom && pos.panel.top <= pos.trigger.bottom + 14,
            `Expected panel.top (${pos.panel.top}) just below trigger.bottom (${pos.trigger.bottom})`,
        )

        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('pop-panel').matches(':popover-open'),
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('uiButtonLoading respects prevented submits and activates loading on valid submit', async () => {
    const session = await harness.open({
        body: `
            <form id="cancelled-form">
                <button id="cancelled-btn" type="submit"
                    x-data="uiButtonLoading"
                    x-bind:data-loading="loading ? '' : null"
                    x-bind:disabled="loading">
                    Cancelled
                </button>
            </form>
            <iframe name="sink" style="display:none"></iframe>
            <form id="valid-form" action="about:blank" target="sink">
                <button id="valid-btn" type="submit"
                    x-data="uiButtonLoading"
                    x-bind:data-loading="loading ? '' : null"
                    x-bind:disabled="loading">
                    Save
                </button>
            </form>
        `,
    })

    try {
        const { page } = session
        await page.evaluate(() => {
            document.getElementById('cancelled-form').addEventListener('submit', (e) => {
                e.preventDefault()
            })
        })
        await page.click('#cancelled-btn')
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('cancelled-btn').hasAttribute('data-loading'),
            ),
            false,
        )

        await page.click('#valid-btn')
        await page.waitForFunction(() =>
            document.getElementById('valid-btn').hasAttribute('data-loading'),
        )
        assert.equal(await page.evaluate(() => document.getElementById('valid-btn').disabled), true)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
