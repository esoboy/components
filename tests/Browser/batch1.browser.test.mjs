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

test('Button sizes, orthogonal variant+status, and host utility class overrides render accurately', async () => {
    const session = await harness.open({
        candidates: ['rounded-full', 'bg-emerald-600', 'h-12'],
        body: `
            <div style="display:flex; gap: 12px; padding: 24px;">
                <button id="btn-xs" data-slot="button" data-variant="default" data-size="xs">XS</button>
                <button id="btn-md" data-slot="button" data-variant="default" data-size="md">MD</button>
                <button id="btn-lg" data-slot="button" data-variant="outline" data-size="lg" data-status="danger">Danger</button>
                <button id="btn-icon" data-slot="button" data-variant="ghost" data-size="icon">X</button>
                <button id="btn-override" data-slot="button" data-variant="default" data-size="md" class="rounded-full bg-emerald-600 h-12">Custom</button>
            </div>
        `,
    })

    try {
        const result = await session.page.evaluate(() => {
            const h = (id) => Math.round(document.getElementById(id).getBoundingClientRect().height)
            const w = (id) => Math.round(document.getElementById(id).getBoundingClientRect().width)
            const ovr = getComputedStyle(document.getElementById('btn-override'))
            const def = getComputedStyle(document.getElementById('btn-md'))
            return {
                xs: h('btn-xs'),
                md: h('btn-md'),
                lg: h('btn-lg'),
                iconW: w('btn-icon'),
                iconH: h('btn-icon'),
                ovrH: h('btn-override'),
                ovrBg: ovr.backgroundColor,
                defBg: def.backgroundColor,
            }
        })

        assert.equal(result.xs, 24)
        assert.equal(result.md, 32)
        assert.equal(result.lg, 36)
        assert.equal(result.iconW, 32)
        assert.equal(result.iconH, 32)
        assert.equal(result.ovrH, 48)
        assert.notEqual(result.ovrBg, result.defBg)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Atomic form controls (input, checkbox, switch, input-group) support native states and invalid rings', async () => {
    const session = await harness.open({
        body: `
            <div style="display:flex; flex-direction:column; gap:12px; padding:24px; max-width:320px;">
                <input id="inp" data-slot="input" data-size="md" data-invalid aria-invalid="true" />
                <input id="chk" type="checkbox" data-slot="checkbox" data-size="md" />
                <input id="sw" type="checkbox" role="switch" data-slot="switch" data-size="md" data-status="success" />
                <div id="grp" data-slot="input-group" data-size="md">
                    <div data-slot="input-group-addon" data-align="inline-start">@</div>
                    <input id="grp-inp" data-slot="input-group-control" />
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.click('#chk')
        await page.click('#sw')
        await page.focus('#grp-inp')

        const state = await page.evaluate(() => ({
            chkChecked: document.getElementById('chk').checked,
            swChecked: document.getElementById('sw').checked,
            swBg: getComputedStyle(document.getElementById('sw')).backgroundColor,
            grpShadow: getComputedStyle(document.getElementById('grp')).boxShadow,
            inpBorder: getComputedStyle(document.getElementById('inp')).borderColor,
        }))

        assert.equal(state.chkChecked, true)
        assert.equal(state.swChecked, true)
        assert.notEqual(state.grpShadow, 'none')
        assert.ok(state.inpBorder.length > 0)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Avatar hides fallback when image loads and hides broken image when load fails', async () => {
    const validImg =
        'data:image/svg+xml;utf8,' +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="16" fill="#2563eb"/></svg>',
        )
    const session = await harness.open({
        body: `
            <div style="display:flex; gap:16px; padding:24px;">
                <span id="av-ok" data-slot="avatar" data-size="lg">
                    <img id="av-ok-img" x-data="uiAvatarImage()" x-on:load="onLoad()" x-on:error="onError()" data-slot="avatar-image" src="${validImg}" alt="OK" />
                    <span id="av-ok-fb" data-slot="avatar-fallback">OK</span>
                </span>
                <span id="av-fail" data-slot="avatar" data-size="lg">
                    <img id="av-fail-img" x-data="uiAvatarImage()" x-on:load="onLoad()" x-on:error="onError()" data-slot="avatar-image" src="data:image/png;base64,invalid" alt="Fail" />
                    <span id="av-fail-fb" data-slot="avatar-fallback">FB</span>
                </span>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.waitForFunction(() =>
            document.getElementById('av-ok-img').hasAttribute('data-loaded'),
        )
        await page.waitForFunction(() =>
            document.getElementById('av-fail-img').hasAttribute('data-failed'),
        )

        const metrics = await page.evaluate(() => ({
            okImgDisplay: getComputedStyle(document.getElementById('av-ok-img')).display,
            okImgOpacity: getComputedStyle(document.getElementById('av-ok-img')).opacity,
            okFbDisplay: getComputedStyle(document.getElementById('av-ok-fb')).display,
            failImgDisplay: getComputedStyle(document.getElementById('av-fail-img')).display,
            failFbDisplay: getComputedStyle(document.getElementById('av-fail-fb')).display,
        }))

        assert.notEqual(metrics.okImgDisplay, 'none')
        assert.equal(metrics.okImgOpacity, '1')
        assert.equal(metrics.okFbDisplay, 'none')
        assert.equal(metrics.failImgDisplay, 'none')
        assert.equal(metrics.failFbDisplay, 'flex')
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Button uiButtonLoading syncs with Livewire wire:submit form data-loading attribute', async () => {
    const session = await harness.open({
        body: `
            <form id="lw-form" wire:submit="save">
                <button
                    id="lw-btn"
                    type="submit"
                    data-slot="button"
                    data-variant="default"
                    data-size="md"
                    x-data="uiButtonLoading"
                    x-bind:disabled="loading"
                    x-bind:data-loading="loading ? '' : null"
                    x-bind:aria-busy="loading ? 'true' : null"
                >Save</button>
            </form>
        `,
    })

    try {
        const { page } = session
        assert.equal(await page.locator('#lw-btn').isDisabled(), false)

        await page.evaluate(() => {
            document.getElementById('lw-form').setAttribute('data-loading', 'true')
        })
        await page.waitForFunction(() => document.getElementById('lw-btn').disabled === true)
        assert.equal(await page.locator('#lw-btn').getAttribute('data-loading'), '')
        assert.equal(await page.locator('#lw-btn').getAttribute('aria-busy'), 'true')

        await page.evaluate(() => {
            document.getElementById('lw-form').removeAttribute('data-loading')
        })
        await page.waitForFunction(() => document.getElementById('lw-btn').disabled === false)
        assert.equal(await page.locator('#lw-btn').getAttribute('data-loading'), null)
        assert.equal(await page.locator('#lw-btn').getAttribute('aria-busy'), null)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
