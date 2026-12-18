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

test('ButtonGroup joins small controls with one border and keeps focus and presses in place', async () => {
    const session = await harness.open({
        body: `
            <div data-slot="button-group" data-orientation="horizontal" role="group" aria-label="Pages">
                <button data-slot="button" data-variant="outline" data-size="sm">Prev</button>
                <div data-slot="button-group-text">2 / 8</div>
                <button data-slot="button" data-variant="outline" data-size="sm">Next</button>
            </div>
        `,
    })

    try {
        const { page } = session
        const group = page.getByRole('group', { name: 'Pages' })
        const next = group.getByRole('button', { name: 'Next' })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const layout = await group.evaluate((el) => {
            const [first, text, last] = Array.from(el.children, (child) => getComputedStyle(child))
            const [a, b, c] = Array.from(el.children, (child) => child.getBoundingClientRect())
            return {
                gaps: [b.left - a.right, c.left - b.right],
                borders: [first, text, last].map((s) => [s.borderLeftWidth, s.borderRightWidth]),
                radii: [first, text, last].map((s) => [
                    s.borderTopLeftRadius,
                    s.borderTopRightRadius,
                ]),
                sizes: [first.fontSize, text.fontSize, last.fontSize],
            }
        })
        assert.deepEqual(layout.gaps, [0, 0])
        assert.deepEqual(layout.borders, [
            ['1px', '1px'],
            ['0px', '1px'],
            ['0px', '1px'],
        ])
        assert.deepEqual(layout.radii, [
            ['8px', '0px'],
            ['0px', '0px'],
            ['0px', '8px'],
        ])
        assert.deepEqual(layout.sizes, ['12px', '12px', '12px'])

        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        assert.ok(
            await next.evaluate(
                (el) => el.matches(':focus-visible') && getComputedStyle(el).zIndex === '1',
            ),
        )
        await next.hover()
        await page.mouse.down()
        assert.equal(await next.evaluate((el) => getComputedStyle(el).transform), 'none')
        await page.mouse.up()
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('ButtonGroup separates nested controls, mirrors RTL joins and stretches a single divider on either axis', async () => {
    const session = await harness.open({
        htmlClass: 'dark',
        body: `
            <div id="toolbar" data-slot="button-group" data-orientation="horizontal">
                <button data-slot="button" data-size="icon" data-variant="outline">+</button>
                <div id="split" data-slot="button-group" data-orientation="horizontal" dir="rtl">
                    <button data-slot="button" data-size="md" data-variant="outline">Copy</button>
                    <div data-slot="separator" data-group-separator data-orientation="vertical"></div>
                    <button data-slot="button" data-size="md" data-variant="outline">Paste</button>
                </div>
            </div>
            <div id="zoom" data-slot="button-group" data-orientation="vertical">
                <button data-slot="button" data-size="icon-xs" data-variant="secondary">+</button>
                <div data-slot="separator" data-group-separator data-orientation="vertical"></div>
                <button data-slot="button" data-size="icon-xs" data-variant="secondary">−</button>
            </div>
        `,
    })

    try {
        const metrics = await session.page.evaluate(() => {
            const [single, split] = document.querySelector('#toolbar').children
            const [start, divider, end] = split.children
            const [top, line, bottom] = document.querySelector('#zoom').children
            const rect = (el) => el.getBoundingClientRect()
            const css = (el) => getComputedStyle(el)
            return {
                gap: rect(split).left - rect(single).right,
                standalone: css(single).borderTopRightRadius,
                horizontal: [rect(divider).width, rect(divider).height],
                rtl: [
                    css(start).borderLeftWidth,
                    css(end).borderRightWidth,
                    css(end).borderTopLeftRadius,
                ],
                vertical: [rect(line).width, rect(line).height],
                inner: [css(top).borderBottomLeftRadius, css(bottom).borderTopRightRadius],
                fill: css(bottom).backgroundClip,
            }
        })
        assert.equal(metrics.gap, 8)
        assert.equal(metrics.standalone, '8px')
        assert.deepEqual(metrics.horizontal, [1, 32])
        assert.deepEqual(metrics.rtl, ['0px', '0px', '8px'])
        assert.deepEqual(metrics.vertical, [24, 1])
        assert.deepEqual(metrics.inner, ['0px', '0px'])
        assert.equal(metrics.fill, 'border-box')
        const zoom = session.page.locator('#zoom')
        const widths = await zoom.evaluate((el) => {
            const text = document.createElement('div')
            text.dataset.slot = 'button-group-text'
            text.textContent = '100%'
            el.children[1].replaceWith(text)
            return Array.from(el.children, (child) => child.offsetWidth)
        })
        assert.ok(widths[1] > 24 && widths.every((width) => width === widths[1]))
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('ButtonGroup lets inputs shrink without clipping focus or overriding validation colors', async () => {
    const session = await harness.open({
        body: `
            <div style="width: 190px;">
                <div data-slot="button-group" data-orientation="horizontal">
                    <div data-slot="button-group-text">https://</div>
                    <div data-slot="input-group" data-size="md">
                        <input data-slot="input-group-control" aria-label="Domain" />
                    </div>
                    <button data-slot="button" data-variant="outline" data-size="md">Go</button>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const input = page.getByRole('textbox', { name: 'Domain' })
        const field = page.locator('[data-slot="input-group"]')
        const border = () => field.evaluate((el) => getComputedStyle(el).borderColor)
        const idle = await border()
        await page.keyboard.press('Tab')
        assert.notEqual(await border(), idle)
        assert.equal(await field.evaluate((el) => getComputedStyle(el).zIndex), '1')
        await input.evaluate((el) => el.setAttribute('aria-invalid', 'true'))
        await page.keyboard.press('Tab')
        assert.notEqual(await border(), idle)
        assert.ok(
            await field.evaluate((el) => el.clientWidth > 0 && el.parentElement.scrollWidth <= 190),
        )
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

test('InputGroup addons, static prefix/suffix text, and inline buttons preserve balanced insets and icon sizes', async () => {
    const session = await harness.open({
        body: `
            <div style="display:flex; flex-direction:column; gap:12px; padding:24px; max-width:360px;">
                <div id="grp-addon" data-slot="input-group" data-size="md" role="group">
                    <div id="addon-start" data-slot="input-group-addon" data-align="inline-start">
                        <span data-slot="input-group-text">https://</span>
                    </div>
                    <input id="addon-input" data-slot="input-group-control" data-size="md" placeholder="esoboy" />
                    <div id="addon-end" data-slot="input-group-addon" data-align="inline-end">
                        <span data-slot="input-group-text">.dev</span>
                    </div>
                </div>
                <div id="grp-direct" data-slot="input-group" data-size="md" role="group">
                    <span id="direct-start" data-slot="input-group-text">https://</span>
                    <input id="direct-input" data-slot="input-group-control" data-size="md" placeholder="esoboy" />
                    <span id="direct-end" data-slot="input-group-text">.dev</span>
                </div>
                <div id="grp-btn" data-slot="input-group" data-size="sm" role="group">
                    <div data-slot="input-group-addon" data-align="inline-start">
                        <svg id="icon-xs" data-slot="icon" data-size="xs" viewBox="0 0 24 24"></svg>
                    </div>
                    <input data-slot="input-group-control" data-size="md" placeholder="Search" />
                    <div id="addon-btn-end" data-slot="input-group-addon" data-align="inline-end">
                        <button id="grp-action-btn" data-slot="button" data-variant="ghost" data-size="xs" type="button">Go</button>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const metrics = await session.page.evaluate(() => {
            const rect = (id) => document.getElementById(id).getBoundingClientRect()
            const style = (id) => getComputedStyle(document.getElementById(id))

            return {
                addonStartPad: parseFloat(style('addon-start').paddingInlineStart),
                addonEndPad: parseFloat(style('addon-end').paddingInlineEnd),
                addonInputPadStart: parseFloat(style('addon-input').paddingInlineStart),
                addonInputPadEnd: parseFloat(style('addon-input').paddingInlineEnd),
                directStartPad: parseFloat(style('direct-start').paddingInlineStart),
                directEndPad: parseFloat(style('direct-end').paddingInlineEnd),
                directInputPadStart: parseFloat(style('direct-input').paddingInlineStart),
                directInputPadEnd: parseFloat(style('direct-input').paddingInlineEnd),
                iconXsWidth: Math.round(rect('icon-xs').width),
                btnInsetRight: Math.round(rect('grp-btn').right - rect('grp-action-btn').right),
            }
        })

        assert.equal(metrics.addonStartPad, 10)
        assert.equal(metrics.addonEndPad, 10)
        assert.equal(metrics.addonInputPadStart, 6)
        assert.equal(metrics.addonInputPadEnd, 6)
        assert.equal(metrics.directStartPad, 10)
        assert.equal(metrics.directEndPad, 10)
        assert.equal(metrics.directInputPadStart, 6)
        assert.equal(metrics.directInputPadEnd, 6)
        assert.equal(metrics.iconXsWidth, 12)
        assert.ok(metrics.btnInsetRight >= 2 && metrics.btnInsetRight <= 6)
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

test('Pagination uiPaginationJump validates page range and dispatches jump without form submission', async () => {
    const session = await harness.open({
        body: `
            <div id="jump-box" data-slot="pagination-jump" x-data="uiPaginationJump({ pageName: 'p', last: 5 })">
                <input id="jump-input" type="number" x-model="page" x-on:keydown.enter.prevent="submit()" />
                <button id="jump-btn" type="button" x-on:click="submit()">Go</button>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.evaluate(() => {
            window.__jumps = []
            document.getElementById('jump-box').addEventListener('ui-page-jump', (e) => {
                window.__jumps.push(e.detail)
            })
        })

        await page.fill('#jump-input', '9')
        await page.click('#jump-btn')
        assert.deepEqual(await page.evaluate(() => window.__jumps), [])

        await page.fill('#jump-input', '3')
        await page.click('#jump-btn')
        assert.deepEqual(await page.evaluate(() => window.__jumps), [{ page: 3, pageName: 'p' }])
        assert.equal(await page.inputValue('#jump-input'), '')
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('CSS cascade preserves spinner sizes, rating xl/2xl sizes, and outline button focus/invalid border colors', async () => {
    const session = await harness.open({
        body: `
            <div style="display:flex; gap:12px; align-items:center; padding:24px;">
                <svg id="sp-xs" data-slot="spinner" data-size="xs" viewBox="0 0 24 24"></svg>
                <svg id="sp-md" data-slot="spinner" data-size="md" viewBox="0 0 24 24"></svg>
                <svg id="sp-2xl" data-slot="spinner" data-size="2xl" viewBox="0 0 24 24"></svg>
                <div data-slot="rating" data-size="xl">
                    <button type="button" data-slot="rating-star"><svg id="rat-xl" data-slot="icon" data-size="xl" viewBox="0 0 24 24"></svg></button>
                </div>
                <div data-slot="rating" data-size="2xl">
                    <button type="button" data-slot="rating-star"><svg id="rat-2xl" data-slot="icon" data-size="2xl" viewBox="0 0 24 24"></svg></button>
                </div>
                <button id="btn-outline" type="button" data-slot="button" data-variant="outline" data-size="md">Normal</button>
                <button id="btn-outline-invalid" type="button" data-slot="button" data-variant="outline" data-size="md" data-invalid aria-invalid="true">Invalid</button>
            </div>
        `,
    })

    try {
        const { page } = session
        const idleBorder = await page.evaluate(
            () => getComputedStyle(document.getElementById('btn-outline')).borderColor,
        )
        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')

        const metrics = await page.evaluate(() => {
            const cssW = (id) =>
                Math.round(parseFloat(getComputedStyle(document.getElementById(id)).width))
            const w = (id) => Math.round(document.getElementById(id).getBoundingClientRect().width)
            const border = (id) => getComputedStyle(document.getElementById(id)).borderColor
            return {
                spXs: cssW('sp-xs'),
                spMd: cssW('sp-md'),
                sp2xl: cssW('sp-2xl'),
                ratXl: w('rat-xl'),
                rat2xl: w('rat-2xl'),
                focusedId: document.activeElement?.id ?? '',
                focusBorder: border('btn-outline'),
                invalidBorder: border('btn-outline-invalid'),
            }
        })

        assert.equal(metrics.spXs, 12)
        assert.equal(metrics.spMd, 16)
        assert.equal(metrics.sp2xl, 32)
        assert.equal(metrics.ratXl, 24)
        assert.equal(metrics.rat2xl, 32)
        assert.equal(metrics.focusedId, 'btn-outline')
        assert.notEqual(
            metrics.focusBorder,
            idleBorder,
            'Outline button :focus-visible must override neutral outline border color',
        )
        assert.notEqual(
            metrics.invalidBorder,
            idleBorder,
            'Outline button with data-invalid must override neutral outline border color',
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Table renders shadcn-aligned layout, borders, footer, hover, and selected row states', async () => {
    const session = await harness.open({
        body: `
            <div style="padding:24px; max-width:480px;">
                <div id="tbl-wrap" data-slot="table-container">
                    <table id="tbl" data-slot="table">
                        <caption id="tbl-cap" data-slot="table-caption">Recent invoices</caption>
                        <thead id="tbl-head" data-slot="table-header">
                            <tr id="tbl-head-row" data-slot="table-row">
                                <th id="tbl-th-chk" data-slot="table-head"><input type="checkbox" data-slot="checkbox" aria-label="All" /></th>
                                <th id="tbl-th" data-slot="table-head">Invoice</th>
                                <th data-slot="table-head">Amount</th>
                            </tr>
                        </thead>
                        <tbody id="tbl-body" data-slot="table-body">
                            <tr id="tbl-row-1" data-slot="table-row">
                                <td id="tbl-td-chk" data-slot="table-cell"><input type="checkbox" data-slot="checkbox" aria-label="Row 1" /></td>
                                <td id="tbl-td" data-slot="table-cell">INV001</td>
                                <td data-slot="table-cell">$250.00</td>
                            </tr>
                            <tr id="tbl-row-selected" data-slot="table-row" data-state="selected">
                                <td data-slot="table-cell"><input type="checkbox" data-slot="checkbox" checked aria-label="Row 2" /></td>
                                <td data-slot="table-cell">INV002</td>
                                <td data-slot="table-cell">$150.00</td>
                            </tr>
                        </tbody>
                        <tfoot id="tbl-foot" data-slot="table-footer">
                            <tr id="tbl-foot-row" data-slot="table-row">
                                <td colspan="2" data-slot="table-cell">Total</td>
                                <td data-slot="table-cell">$400.00</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        const metrics = await page.evaluate(() => {
            const cs = (id) => getComputedStyle(document.getElementById(id))
            return {
                wrapOverflowX: cs('tbl-wrap').overflowX,
                captionSide: cs('tbl').captionSide,
                thHeight: Math.round(
                    document.getElementById('tbl-th').getBoundingClientRect().height,
                ),
                thPadInline: cs('tbl-th').paddingInlineStart,
                thChkPadEnd: cs('tbl-th-chk').paddingInlineEnd,
                tdPad: cs('tbl-td').paddingTop,
                tdChkPadEnd: cs('tbl-td-chk').paddingInlineEnd,
                headRowBorder: cs('tbl-head-row').borderBottomWidth,
                row1Border: cs('tbl-row-1').borderBottomWidth,
                row1Bg: cs('tbl-row-1').backgroundColor,
                lastBodyRowBorder: cs('tbl-row-selected').borderBottomWidth,
                selectedBg: cs('tbl-row-selected').backgroundColor,
                footBorderTop: cs('tbl-foot').borderTopWidth,
                footBg: cs('tbl-foot').backgroundColor,
                footRowBorderBottom: cs('tbl-foot-row').borderBottomWidth,
                capMarginTop: cs('tbl-cap').marginTop,
            }
        })

        assert.equal(metrics.wrapOverflowX, 'auto')
        assert.equal(metrics.captionSide, 'bottom')
        assert.equal(metrics.thHeight, 40)
        assert.equal(metrics.thPadInline, '8px')
        assert.equal(metrics.thChkPadEnd, '0px')
        assert.equal(metrics.tdPad, '8px')
        assert.equal(metrics.tdChkPadEnd, '0px')
        assert.equal(metrics.headRowBorder, '1px')
        assert.equal(metrics.row1Border, '1px')
        assert.equal(metrics.lastBodyRowBorder, '0px')
        assert.notEqual(metrics.selectedBg, metrics.row1Bg)
        assert.equal(metrics.footBorderTop, '1px')
        assert.notEqual(metrics.footBg, metrics.row1Bg)
        assert.equal(metrics.footRowBorderBottom, '0px')
        assert.equal(metrics.capMarginTop, '16px')

        await page.locator('#tbl-td').hover()
        await page.waitForFunction(
            (expectedBg) =>
                getComputedStyle(document.getElementById('tbl-row-1')).backgroundColor ===
                expectedBg,
            metrics.footBg,
        )
        const hoveredBg = await page.evaluate(
            () => getComputedStyle(document.getElementById('tbl-row-1')).backgroundColor,
        )
        assert.notEqual(hoveredBg, metrics.row1Bg)
        assert.equal(hoveredBg, metrics.footBg)

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
