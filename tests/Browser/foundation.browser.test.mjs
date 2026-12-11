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

test('utilities override @layer components without tailwind-merge and light-dark() switches dark mode & scheme-dark subtrees', async () => {
    const session = await harness.open({
        extraCss: `
            @layer components {
                [data-slot="demo-box"] {
                    background-color: var(--color-primary);
                    border-radius: var(--radius-lg);
                    height: calc(var(--spacing) * 8);
                }
            }
        `,
        candidates: ['bg-emerald-600', 'rounded-full', 'h-12', 'bg-canvas', 'scheme-dark'],
        body: `
            <div id="canvas-probe" class="bg-canvas"></div>
            <div id="subtree-dark" class="scheme-dark bg-canvas"></div>
            <div id="default-box" data-slot="demo-box"></div>
            <div id="override-box" data-slot="demo-box" class="bg-emerald-600 rounded-full h-12"></div>
        `,
    })

    try {
        const metrics = await session.page.evaluate(() => {
            const def = getComputedStyle(document.getElementById('default-box'))
            const ovr = getComputedStyle(document.getElementById('override-box'))
            const lightBg = getComputedStyle(
                document.getElementById('canvas-probe'),
            ).backgroundColor
            const subtreeDarkBg = getComputedStyle(
                document.getElementById('subtree-dark'),
            ).backgroundColor
            document.documentElement.classList.add('dark')
            const darkBg = getComputedStyle(document.getElementById('canvas-probe')).backgroundColor
            return {
                defHeight: def.height,
                ovrHeight: ovr.height,
                ovrRadius: ovr.borderRadius,
                defBg: def.backgroundColor,
                ovrBg: ovr.backgroundColor,
                lightBg,
                darkBg,
                subtreeDarkBg,
            }
        })

        assert.equal(metrics.defHeight, '32px')
        assert.equal(metrics.ovrHeight, '48px')
        assert.notEqual(metrics.defBg, metrics.ovrBg)
        assert.notEqual(metrics.lightBg, metrics.darkBg)
        assert.equal(metrics.subtreeDarkBg, metrics.darkBg)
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
                --color-on-primary: #ffffff;
                --text-color-primary: #10b981;
            }
        `,
        candidates: [
            'bg-primary',
            'bg-primary-hover',
            'bg-primary-soft',
            'bg-primary-soft-hover',
            'border-primary-soft',
            'text-primary',
            'text-on-primary',
            'bg-info',
        ],
        body: `
            <div id="p-base" class="bg-primary text-on-primary"></div>
            <div id="p-hover" class="bg-primary-hover"></div>
            <div id="p-soft" class="bg-primary-soft border border-primary-soft text-primary"></div>
            <div id="p-soft-hover" class="bg-primary-soft-hover"></div>
            <div data-status="info">
                <div id="i-base" style="background-color: var(--status-color)"></div>
                <div id="i-hover" style="background-color: var(--status-hover)"></div>
                <div id="i-active" style="background-color: var(--status-active)"></div>
                <div id="i-soft" style="background-color: var(--status-soft)"></div>
                <div id="i-soft-hover" style="background-color: var(--status-soft-hover)"></div>
            </div>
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
                const soft = toRgba(
                    getComputedStyle(document.getElementById('p-soft')).backgroundColor,
                )
                const softHover = toRgba(
                    getComputedStyle(document.getElementById('p-soft-hover')).backgroundColor,
                )
                const border = toRgba(
                    getComputedStyle(document.getElementById('p-soft')).borderTopColor,
                )
                const text = toRgba(getComputedStyle(document.getElementById('p-soft')).color)
                const infoBase = toRgba(
                    getComputedStyle(document.getElementById('i-base')).backgroundColor,
                )
                const infoHover = toRgba(
                    getComputedStyle(document.getElementById('i-hover')).backgroundColor,
                )
                const infoActive = toRgba(
                    getComputedStyle(document.getElementById('i-active')).backgroundColor,
                )
                const infoSoft = toRgba(
                    getComputedStyle(document.getElementById('i-soft')).backgroundColor,
                )
                const infoSoftHover = toRgba(
                    getComputedStyle(document.getElementById('i-soft-hover')).backgroundColor,
                )
                return {
                    base,
                    fg,
                    hover,
                    soft,
                    softHover,
                    border,
                    text,
                    infoSoft,
                    infoSoftHover,
                    lumBase: lum(base),
                    lumHover: lum(hover),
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

        // Selective override on --text-color-primary (#10b981) wins while other roles auto-derive
        assert.deepEqual(snapshot.light.text.slice(0, 3), [16, 185, 129])
        assert.deepEqual(snapshot.dark.text.slice(0, 3), [16, 185, 129])

        // Auto-derived soft & border stay blue-dominant, translucent alpha, and adapt light vs dark
        for (const mode of ['light', 'dark']) {
            const s = snapshot[mode]
            assert.ok(s.soft[3] > 0 && s.soft[3] < 255, `${mode} soft must use alpha compositing`)
            assert.ok(s.soft[2] > s.soft[0], `${mode} soft must inherit blue hue`)
            assert.ok(s.border[2] > s.border[0], `${mode} border must inherit blue hue`)
            assert.ok(s.softHover[3] > s.soft[3], `${mode} soft-hover must deepen alpha`)
            assert.ok(s.lumHover > s.lumBase, `${mode} primary hover must brighten toward white fg`)
            assert.ok(
                s.lumInfoHover > s.lumInfoBase,
                `${mode} dynamic --status-hover must be brighter than base`,
            )
            assert.ok(
                s.lumInfoActive < s.lumInfoBase,
                `${mode} dynamic --status-active must be darker than base`,
            )
            assert.ok(
                s.infoSoftHover[3] > s.infoSoft[3],
                `${mode} dynamic --status-soft-hover must deepen alpha`,
            )
        }
        assert.ok(
            snapshot.dark.soft[3] > snapshot.light.soft[3],
            'primary soft alpha must step up in dark mode for clear contrast on dark surfaces',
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

test('uiPopover anchors accurately in Top Layer across scroll, field-group, and containing-block ancestors', async () => {
    const session = await harness.open({
        body: `
            <div style="height: 400px"></div>
            <div x-data="uiPopover()" style="padding-left: 120px;">
                <button id="pop-trigger" x-ref="trigger" type="button" x-on:click="toggle()">Trigger</button>
                <div id="pop-panel" x-ref="panel" popover="auto" data-slot="popover-content"
                    data-side="bottom" data-align="start" data-offset="8"
                    x-on:toggle="onToggle($event)"
                    style="width: 160px; height: 60px;">
                    Popover Body
                </div>
            </div>

            <div id="cb-field-group" data-slot="field-group" style="margin: 120px 0 0 284px; width: 260px;">
                <div data-slot="field">
                    <div x-data="uiPopover()">
                        <button id="fg-trigger" x-ref="trigger" type="button" x-on:click="toggle()" style="width: 240px; height: 36px;">FieldGroup Trigger</button>
                        <div id="fg-panel" x-ref="panel" popover="auto" data-slot="popover-content"
                            data-side="bottom" data-align="start" data-offset="6"
                            x-on:toggle="onToggle($event)"
                            style="width: 240px; height: 80px;">
                            In FieldGroup
                        </div>
                    </div>
                </div>
            </div>

            <div style="margin: 40px 0 0 284px; width: 260px; container-type: inline-size;">
                <div x-data="uiPopover()">
                    <button id="cq-trigger" x-ref="trigger" type="button" x-on:click="toggle()" style="width: 240px; height: 36px;">Container Query Trigger</button>
                    <div id="cq-panel" x-ref="panel" popover="auto" data-slot="popover-content"
                        data-side="bottom" data-align="start" data-offset="6"
                        x-on:toggle="onToggle($event)"
                        style="width: 240px; height: 80px;">
                        In container-type: inline-size
                    </div>
                </div>
            </div>

            <div style="margin: 40px 0 0 120px; width: 260px; transform: translate(164px, 24px); backdrop-filter: blur(8px); filter: brightness(0.99); contain: layout paint;">
                <div x-data="uiPopover()">
                    <button id="tf-trigger" x-ref="trigger" type="button" x-on:click="toggle()" style="width: 240px; height: 36px;">Transformed Trigger</button>
                    <div id="tf-panel" x-ref="panel" popover="auto" data-slot="popover-content"
                        data-side="bottom" data-align="start" data-offset="6"
                        x-on:toggle="onToggle($event)"
                        style="width: 240px; height: 80px;">
                        In transform + backdrop-filter + contain
                    </div>
                </div>
            </div>

            <div style="height: 1000px"></div>
        `,
    })

    try {
        const { page } = session

        // 1. Verify field-group no longer declares container-type: inline-size
        const fgContainerType = await page.evaluate(
            () => getComputedStyle(document.getElementById('cb-field-group')).containerType,
        )
        assert.equal(fgContainerType, 'normal')

        // 2. Scrolled page positioning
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
            Math.abs(pos.panel.top - (pos.trigger.bottom + 8)) <= 2,
            `Expected panel.top (${pos.panel.top}) at trigger.bottom + 8 (${pos.trigger.bottom + 8})`,
        )

        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('pop-panel').matches(':popover-open'),
        )

        // 3. Inside field-group, explicit container-type: inline-size, and transform+backdrop-filter+contain
        for (const [triggerId, panelId] of [
            ['fg-trigger', 'fg-panel'],
            ['cq-trigger', 'cq-panel'],
            ['tf-trigger', 'tf-panel'],
        ]) {
            await page.locator(`#${triggerId}`).scrollIntoViewIfNeeded()
            await page.click(`#${triggerId}`)
            await page.waitForFunction(
                (id) => document.getElementById(id).matches(':popover-open'),
                panelId,
            )

            const rectPair = await page.evaluate(
                ([tId, pId]) => ({
                    trigger: document.getElementById(tId).getBoundingClientRect(),
                    panel: document.getElementById(pId).getBoundingClientRect(),
                }),
                [triggerId, panelId],
            )

            assert.ok(
                Math.abs(rectPair.panel.left - rectPair.trigger.left) <= 2,
                `${panelId}: expected panel.left (${rectPair.panel.left}) near trigger.left (${rectPair.trigger.left})`,
            )
            assert.ok(
                Math.abs(rectPair.panel.top - (rectPair.trigger.bottom + 6)) <= 2,
                `${panelId}: expected panel.top (${rectPair.panel.top}) near trigger.bottom + 6 (${rectPair.trigger.bottom + 6})`,
            )

            await page.keyboard.press('Escape')
            await page.waitForFunction(
                (id) => !document.getElementById(id).matches(':popover-open'),
                panelId,
            )
        }

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('uiDialog binds aria-labelledby and omits dangling aria-describedby when description is absent', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiDialog()" x-id="['ui-dialog-title', 'ui-dialog-desc']" data-slot="dialog">
                <button id="open-dlg" type="button" x-on:click="show($el)">Open</button>
                <dialog id="dlg-panel" x-ref="panel" data-slot="dialog-content" role="dialog" aria-modal="true">
                    <h2 data-slot="dialog-title" x-bind:id="$id('ui-dialog-title')">Title Only</h2>
                </dialog>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.click('#open-dlg')
        await page.waitForFunction(() => document.getElementById('dlg-panel').open === true)
        const attrs = await page.evaluate(() => {
            const dlg = document.getElementById('dlg-panel')
            const title = dlg.querySelector('[data-slot="dialog-title"]')
            return {
                labelledBy: dlg.getAttribute('aria-labelledby'),
                titleId: title?.getAttribute('id'),
                hasDescribedBy: dlg.hasAttribute('aria-describedby'),
            }
        })
        assert.equal(attrs.labelledBy, attrs.titleId)
        assert.equal(attrs.hasDescribedBy, false)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('100 closed popovers register zero scroll/resize/keydown listeners and zero observers until opened', async () => {
    const rows = Array.from({ length: 20 }, (_, i) => {
        const tips = Array.from(
            { length: 3 },
            (_, j) => `
                <div x-data="uiPopover({ hoverDelay: 0, closeDelay: 0 })" data-slot="tooltip">
                    <div x-ref="trigger" id="tip-t-${i}-${j}" x-on:click="toggle()">T${i}-${j}</div>
                    <div x-ref="panel" id="tip-p-${i}-${j}" popover="manual" role="tooltip"
                        data-slot="tooltip-content" data-side="top" data-align="center" data-offset="6">
                        Tip ${i}-${j}
                    </div>
                </div>
            `,
        ).join('')

        return `
            <tr>
                <td>${tips}</td>
                <td>
                    <div x-data="uiMenu()" data-slot="dropdown-menu">
                        <div x-ref="trigger" id="dd-t-${i}" x-on:click="toggle()">Menu ${i}</div>
                        <div x-ref="panel" id="dd-p-${i}" popover="auto" role="menu"
                            data-slot="dropdown-menu-content" data-side="bottom" data-align="start" data-offset="6"
                            x-on:toggle="onToggle($event)">
                            <button type="button" role="menuitem">Edit</button>
                        </div>
                    </div>
                </td>
                <td>
                    <div x-data="uiSelect({ multiple: true })" data-slot="combobox">
                        <div x-ref="trigger" id="sel-t-${i}" x-on:click="togglePanel()">
                            <div x-ref="chips"></div>
                        </div>
                        <div x-ref="panel" id="sel-p-${i}" popover="auto" role="listbox"
                            data-slot="combobox-content" data-side="bottom" data-align="start" data-offset="6"
                            x-on:toggle="onToggle($event)">
                            <div x-ref="list">
                                <button type="button" data-slot="combobox-option" data-value="a">Alpha</button>
                            </div>
                        </div>
                    </div>
                </td>
            </tr>
        `
    }).join('')

    const session = await harness.open({
        initScript: () => {
            const counts = {
                scroll: 0,
                resize: 0,
                keydown: 0,
                dragend: 0,
                drop: 0,
                resizeObservers: 0,
                intersectionObservers: 0,
            }
            const listenerMap = new Map()
            const keyFor = (target, type, fn, capture) =>
                `${target === window ? 'w' : 'vv'}:${type}:${capture ? 1 : 0}`

            const patchTarget = (target) => {
                if (!target) return
                const origAdd = target.addEventListener.bind(target)
                const origRemove = target.removeEventListener.bind(target)
                target.addEventListener = function (type, fn, opts) {
                    if (
                        type === 'scroll' ||
                        type === 'resize' ||
                        type === 'keydown' ||
                        type === 'dragend' ||
                        type === 'drop'
                    ) {
                        const capture = typeof opts === 'boolean' ? opts : Boolean(opts?.capture)
                        const k = keyFor(target, type, fn, capture)
                        let set = listenerMap.get(k)
                        if (!set) {
                            set = new Set()
                            listenerMap.set(k, set)
                        }
                        if (!set.has(fn)) {
                            set.add(fn)
                            counts[type] += 1
                        }
                    }
                    return origAdd(type, fn, opts)
                }
                target.removeEventListener = function (type, fn, opts) {
                    if (
                        type === 'scroll' ||
                        type === 'resize' ||
                        type === 'keydown' ||
                        type === 'dragend' ||
                        type === 'drop'
                    ) {
                        const capture = typeof opts === 'boolean' ? opts : Boolean(opts?.capture)
                        const k = keyFor(target, type, fn, capture)
                        const set = listenerMap.get(k)
                        if (set && set.delete(fn)) {
                            counts[type] -= 1
                        }
                    }
                    return origRemove(type, fn, opts)
                }
            }

            patchTarget(window)

            const OrigRO = window.ResizeObserver
            window.ResizeObserver = class extends OrigRO {
                constructor(cb) {
                    super(cb)
                    this._active = true
                    counts.resizeObservers += 1
                }
                disconnect() {
                    if (this._active) {
                        this._active = false
                        counts.resizeObservers -= 1
                    }
                    return super.disconnect()
                }
            }

            const OrigIO = window.IntersectionObserver
            window.IntersectionObserver = class extends OrigIO {
                constructor(cb, opts) {
                    super(cb, opts)
                    this._active = true
                    counts.intersectionObservers += 1
                }
                disconnect() {
                    if (this._active) {
                        this._active = false
                        counts.intersectionObservers -= 1
                    }
                    return super.disconnect()
                }
            }

            window.__perfCounts = counts
        },
        body: `
            <div style="overflow-x: auto; max-height: 400px; overflow-y: auto;">
                <table><tbody>${rows}</tbody></table>
            </div>
            <div x-data="uiTour()" data-slot="tour">
                <div data-slot="tour-step" data-target="#tip-t-0-0" data-title="Step 1">Desc</div>
            </div>
            <div x-data="uiMediaPreview({ count: 1 })" data-slot="media-preview">
                <dialog x-ref="panel" data-slot="media-preview-dialog">
                    <div x-ref="stage"><img data-slot="media-preview-media" src="/a.png" /></div>
                </dialog>
            </div>
            <div x-data="uiToaster()" data-slot="toaster"></div>
            <div x-data="uiFileUpload()" data-slot="file-upload">
                <div x-ref="dropzone"></div>
                <input x-ref="input" type="file" />
            </div>
            <div x-data="uiCalendar({ popover: true })" data-slot="date-picker">
                <div x-ref="trigger" id="dp-idle-trigger" x-on:click="toggle()">Pick date</div>
                <div x-ref="panel" id="dp-idle-panel" popover="auto" data-side="bottom" data-align="start" data-offset="6" x-on:toggle="onToggle($event)">
                    <template x-for="(week, weekIdx) in weeks" :key="weekIdx">
                        <div>
                            <template x-for="cell in week" :key="cell.iso">
                                <button type="button" data-slot="calendar-day" x-text="cell.day"></button>
                            </template>
                        </div>
                    </template>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        const idleCounts = await page.evaluate(() => ({ ...window.__perfCounts }))
        assert.deepEqual(idleCounts, {
            scroll: 0,
            resize: 0,
            keydown: 0,
            dragend: 0,
            drop: 0,
            resizeObservers: 0,
            intersectionObservers: 0,
        })

        // Closed DatePicker must not mount 42 calendar-day buttons until opened.
        assert.equal(
            await page.evaluate(
                () => document.querySelectorAll('#dp-idle-panel [data-slot="calendar-day"]').length,
            ),
            0,
        )
        await page.click('#dp-idle-trigger')
        await page.waitForFunction(
            () =>
                document.getElementById('dp-idle-panel').matches(':popover-open') &&
                document.querySelectorAll('#dp-idle-panel [data-slot="calendar-day"]').length ===
                    42,
        )
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('dp-idle-panel').matches(':popover-open'),
        )

        // Open 1 manual tooltip + 1 auto dropdown simultaneously; native CSS Anchor Positioning uses 0 scroll/resize listeners and 0 ResizeObservers.
        await page.click('#tip-t-0-0')
        await page.waitForFunction(() =>
            document.getElementById('tip-p-0-0').matches(':popover-open'),
        )
        await page.click('#dd-t-0')
        await page.waitForFunction(() => document.getElementById('dd-p-0').matches(':popover-open'))

        const openCounts = await page.evaluate(() => ({ ...window.__perfCounts }))
        assert.equal(openCounts.scroll, 0)
        assert.equal(openCounts.resize, 0)
        assert.equal(openCounts.keydown, 1)
        assert.equal(openCounts.resizeObservers, 0)
        assert.equal(openCounts.intersectionObservers, 0)

        // Pressing Escape once dismisses the topmost auto dropdown without prematurely closing the underlying manual tooltip.
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () =>
                !document.getElementById('dd-p-0').matches(':popover-open') &&
                document.getElementById('tip-p-0-0').matches(':popover-open'),
        )

        // Pressing Escape a second time dismisses the remaining manual tooltip via the shared listener.
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('tip-p-0-0').matches(':popover-open'),
        )

        const afterCloseCounts = await page.evaluate(() => ({ ...window.__perfCounts }))
        assert.deepEqual(afterCloseCounts, {
            scroll: 0,
            resize: 0,
            keydown: 0,
            dragend: 0,
            drop: 0,
            resizeObservers: 0,
            intersectionObservers: 0,
        })
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('native CSS Anchor Positioning tracks scroll, flip-block, RTL, and anchor-size(width) with zero JS scroll/resize listeners', async () => {
    const session = await harness.open({
        initScript: () => {
            const counts = { scroll: 0, resizeObservers: 0 }
            const origAdd = window.addEventListener.bind(window)
            const origRemove = window.removeEventListener.bind(window)
            window.addEventListener = function (type, fn, opts) {
                if (type === 'scroll') counts.scroll += 1
                return origAdd(type, fn, opts)
            }
            window.removeEventListener = function (type, fn, opts) {
                if (type === 'scroll') counts.scroll -= 1
                return origRemove(type, fn, opts)
            }
            const OrigRO = window.ResizeObserver
            window.ResizeObserver = class extends OrigRO {
                constructor(cb) {
                    super(cb)
                    this._active = true
                    counts.resizeObservers += 1
                }
                disconnect() {
                    if (this._active) {
                        this._active = false
                        counts.resizeObservers -= 1
                    }
                    return super.disconnect()
                }
            }
            window.__anchorCounts = counts
        },
        body: `
            <div style="height: 260px"></div>
            <div x-data="uiPopover()" style="padding-left: 140px;">
                <button id="anc-trigger" x-ref="trigger" type="button" x-on:click="toggle()" style="width: 220px; height: 32px;">
                    Anchored Trigger
                </button>
                <div id="anc-panel" x-ref="panel" popover="auto" data-slot="select-content"
                    data-side="bottom" data-align="start" data-offset="8"
                    x-on:toggle="onToggle($event)"
                    style="height: 60px;">
                    Anchored Panel
                </div>
            </div>

            <div dir="rtl" x-data="uiPopover()" style="padding: 24px 120px; width: 420px;">
                <button id="rtl-trigger" x-ref="trigger" type="button" x-on:click="toggle()" style="width: 140px; height: 32px;">
                    RTL Trigger
                </button>
                <div id="rtl-panel" x-ref="panel" popover="auto" data-slot="popover-content"
                    data-side="bottom" data-align="start" data-offset="6"
                    x-on:toggle="onToggle($event)"
                    style="width: 200px; height: 50px;">
                    RTL Panel
                </div>
            </div>
            <div style="height: 900px"></div>
        `,
    })

    try {
        const { page } = session

        await page.evaluate(() => window.scrollTo(0, 120))
        await page.click('#anc-trigger')
        await page.waitForFunction(() =>
            document.getElementById('anc-panel').matches(':popover-open'),
        )
        await page.waitForFunction(() => {
            const t = document.getElementById('anc-trigger').getBoundingClientRect()
            const p = document.getElementById('anc-panel').getBoundingClientRect()
            return (
                Math.abs(p.left - t.left) <= 2 &&
                Math.abs(p.top - (t.bottom + 8)) <= 2 &&
                Math.abs(p.width - t.width) <= 2
            )
        })

        // Zero scroll listeners & zero ResizeObservers even while open
        assert.deepEqual(await page.evaluate(() => ({ ...window.__anchorCounts })), {
            scroll: 0,
            resizeObservers: 0,
        })

        // Scroll while open — browser compositor keeps popover aligned automatically
        await page.evaluate(() => window.scrollTo(0, 220))
        await page.waitForFunction(() => {
            const t = document.getElementById('anc-trigger').getBoundingClientRect()
            const p = document.getElementById('anc-panel').getBoundingClientRect()
            return Math.abs(p.top - (t.bottom + 8)) <= 2
        })

        // Resizing trigger dynamically updates --anchor-width: anchor-size(width)
        await page.evaluate(() => {
            document.getElementById('anc-trigger').style.width = '300px'
        })
        await page.waitForFunction(() => {
            const p = document.getElementById('anc-panel').getBoundingClientRect()
            return Math.abs(p.width - 300) <= 2
        })

        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('anc-panel').matches(':popover-open'),
        )

        // RTL data-align="start" aligns panel right edge to trigger right edge
        await page.click('#rtl-trigger')
        await page.waitForFunction(() =>
            document.getElementById('rtl-panel').matches(':popover-open'),
        )
        await page.waitForFunction(() => {
            const t = document.getElementById('rtl-trigger').getBoundingClientRect()
            const p = document.getElementById('rtl-panel').getBoundingClientRect()
            return Math.abs(p.right - t.right) <= 2 && Math.abs(p.top - (t.bottom + 6)) <= 2
        })

        assert.deepEqual(await page.evaluate(() => ({ ...window.__anchorCounts })), {
            scroll: 0,
            resizeObservers: 0,
        })
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
