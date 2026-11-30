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

test('base->derived palettes auto-derive across light/dark modes while honoring selective host overrides', async () => {
    const session = await harness.open({
        extraCss: `
            @theme {
                --color-primary: #2563eb;
                --color-primary-foreground: #ffffff;
                --color-primary-text: #10b981;
            }
        `,
        candidates: [
            'bg-primary',
            'bg-primary-hover',
            'bg-primary-active',
            'bg-primary-subtle',
            'bg-primary-subtle-hover',
            'border-primary-border',
            'text-primary-text',
            'text-primary-foreground',
            'bg-info',
            'bg-info-hover',
            'bg-info-active',
        ],
        body: `
            <div id="p-base" class="bg-primary text-primary-foreground"></div>
            <div id="p-hover" class="bg-primary-hover"></div>
            <div id="p-active" class="bg-primary-active"></div>
            <div id="p-subtle" class="bg-primary-subtle border border-primary-border text-primary-text"></div>
            <div id="p-subtle-hover" class="bg-primary-subtle-hover"></div>
            <div id="i-base" class="bg-info"></div>
            <div id="i-hover" class="bg-info-hover"></div>
            <div id="i-active" class="bg-info-active"></div>
        `,
    })

    try {
        const snapshot = await session.page.evaluate(() => {
            const toRgba = (color) => {
                const canvas = document.createElement('canvas')
                canvas.width = 1
                canvas.height = 1
                const ctx = canvas.getContext('2d')
                ctx.fillStyle = color
                ctx.fillRect(0, 0, 1, 1)
                return Array.from(ctx.getImageData(0, 0, 1, 1).data)
            }
            const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b
            const read = () => {
                const base = toRgba(
                    getComputedStyle(document.getElementById('p-base')).backgroundColor,
                )
                const fg = toRgba(getComputedStyle(document.getElementById('p-base')).color)
                const hover = toRgba(
                    getComputedStyle(document.getElementById('p-hover')).backgroundColor,
                )
                const active = toRgba(
                    getComputedStyle(document.getElementById('p-active')).backgroundColor,
                )
                const subtle = toRgba(
                    getComputedStyle(document.getElementById('p-subtle')).backgroundColor,
                )
                const subtleHover = toRgba(
                    getComputedStyle(document.getElementById('p-subtle-hover')).backgroundColor,
                )
                const border = toRgba(
                    getComputedStyle(document.getElementById('p-subtle')).borderTopColor,
                )
                const text = toRgba(getComputedStyle(document.getElementById('p-subtle')).color)
                const infoBase = toRgba(
                    getComputedStyle(document.getElementById('i-base')).backgroundColor,
                )
                const infoHover = toRgba(
                    getComputedStyle(document.getElementById('i-hover')).backgroundColor,
                )
                const infoActive = toRgba(
                    getComputedStyle(document.getElementById('i-active')).backgroundColor,
                )
                return {
                    base,
                    fg,
                    hover,
                    active,
                    subtle,
                    subtleHover,
                    border,
                    text,
                    lumBase: lum(base),
                    lumHover: lum(hover),
                    lumActive: lum(active),
                    lumSubtle: lum(subtle),
                    lumInfoBase: lum(infoBase),
                    lumInfoHover: lum(infoHover),
                    lumInfoActive: lum(infoActive),
                }
            }
            const light = read()
            document.documentElement.classList.add('dark')
            const dark = read()
            return { light, dark }
        })

        // Custom primary base & foreground persist across both light & dark modes (never clobbered)
        assert.deepEqual(snapshot.light.base.slice(0, 3), [37, 99, 235])
        assert.deepEqual(snapshot.dark.base.slice(0, 3), [37, 99, 235])
        assert.deepEqual(snapshot.light.fg.slice(0, 3), [255, 255, 255])
        assert.deepEqual(snapshot.dark.fg.slice(0, 3), [255, 255, 255])

        // Selective override on --color-primary-text (#10b981) wins while other roles auto-derive
        assert.deepEqual(snapshot.light.text.slice(0, 3), [16, 185, 129])
        assert.deepEqual(snapshot.dark.text.slice(0, 3), [16, 185, 129])

        // Auto-derived subtle & border stay blue-dominant, opaque, and adapt light vs dark
        for (const mode of ['light', 'dark']) {
            const s = snapshot[mode]
            assert.equal(s.subtle[3], 255, `${mode} subtle must be opaque`)
            assert.ok(s.subtle[2] > s.subtle[0], `${mode} subtle must inherit blue hue`)
            assert.ok(s.border[2] > s.border[0], `${mode} border must inherit blue hue`)
            assert.notDeepEqual(s.subtle, s.subtleHover, `${mode} subtle-hover must differ`)
            assert.ok(s.lumHover > s.lumBase, `${mode} primary hover must brighten toward white fg`)
            assert.ok(s.lumActive < s.lumBase, `${mode} primary active must deepen toward black`)
            assert.ok(
                s.lumInfoHover > s.lumInfoBase,
                `${mode} info hover must be brighter than base`,
            )
            assert.ok(
                s.lumInfoActive < s.lumInfoBase,
                `${mode} info active must be darker than base`,
            )
        }
        assert.ok(
            snapshot.light.lumSubtle > snapshot.dark.lumSubtle + 100,
            'primary subtle must automatically switch from bright tint in light mode to dark tint in dark mode',
        )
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
