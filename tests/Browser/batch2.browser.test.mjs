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

test('Tabs switches panels via click and arrow keyboard navigation', async () => {
    const session = await harness.open({
        body: `
            <div data-slot="tabs" data-orientation="horizontal" x-data="uiTabs({ value: 'one', orientation: 'horizontal' })">
                <div role="tablist" data-slot="tabs-list" x-on:keydown="onListKeydown($event)">
                    <button id="t1" type="button" role="tab" data-slot="tabs-trigger" data-value="one"
                        x-on:click="select('one')" x-bind:aria-selected="String(isActive('one'))" x-bind:data-active="isActive('one') ? '' : null">One</button>
                    <button id="t2" type="button" role="tab" data-slot="tabs-trigger" data-value="two"
                        x-on:click="select('two')" x-bind:aria-selected="String(isActive('two'))" x-bind:data-active="isActive('two') ? '' : null">Two</button>
                </div>
                <div id="p1" role="tabpanel" data-slot="tabs-content" x-show="isActive('one')">Panel 1</div>
                <div id="p2" role="tabpanel" data-slot="tabs-content" x-show="isActive('two')">Panel 2</div>
            </div>
        `,
    })

    try {
        const { page } = session
        assert.equal(await page.isVisible('#p1'), true)
        assert.equal(await page.isVisible('#p2'), false)

        await page.focus('#t1')
        await page.keyboard.press('ArrowRight')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 't2')
        await page.locator('#p2').waitFor({ state: 'visible' })
        assert.equal(await page.isVisible('#p2'), true)
        assert.equal(await page.isVisible('#p1'), false)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Accordion expands with x-collapse and toggles single item cleanly', async () => {
    const session = await harness.open({
        body: `
            <div data-slot="accordion" x-data="uiAccordion({ value: 'a', multiple: false, collapsible: true })">
                <div data-slot="accordion-item">
                    <div id="acc-a" role="button" tabindex="0" data-slot="accordion-trigger" x-on:click="toggle('a')" x-on:keydown="onTriggerKeydown($event, 'a')" x-bind:aria-expanded="String(isOpen('a'))">A</div>
                    <div id="body-a" data-slot="accordion-content" x-show="isOpen('a')" x-collapse>Content A</div>
                </div>
                <div data-slot="accordion-item">
                    <div id="acc-b" role="button" tabindex="0" data-slot="accordion-trigger" x-on:click="toggle('b')" x-on:keydown="onTriggerKeydown($event, 'b')" x-bind:aria-expanded="String(isOpen('b'))">B</div>
                    <div id="body-b" data-slot="accordion-content" x-show="isOpen('b')" x-collapse>Content B</div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        assert.equal(await page.getAttribute('#acc-a', 'aria-expanded'), 'true')
        assert.equal(await page.getAttribute('#acc-b', 'aria-expanded'), 'false')

        await page.focus('#acc-b')
        await page.keyboard.press('Enter')
        assert.equal(await page.getAttribute('#acc-a', 'aria-expanded'), 'false')
        assert.equal(await page.getAttribute('#acc-b', 'aria-expanded'), 'true')

        await page.keyboard.press(' ')
        assert.equal(await page.getAttribute('#acc-b', 'aria-expanded'), 'false')
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('DropdownMenu opens with keyboard focus navigation and restores focus on Escape', async () => {
    const session = await harness.open({
        body: `
            <div data-slot="dropdown-menu" x-data="uiMenu()">
                <span x-ref="trigger" x-on:click="open ? hide() : openMenu('first')">
                    <button id="menu-btn" type="button">Menu</button>
                </span>
                <div id="menu-panel" x-ref="panel" popover="auto" role="menu" tabindex="-1"
                    data-slot="dropdown-menu-content"
                    data-side="bottom" data-align="start" data-offset="6"
                    x-on:toggle="onToggle($event)"
                    x-on:keydown="onMenuKeydown($event)">
                    <button id="mi-1" type="button" role="menuitem" tabindex="-1" data-slot="menu-item" x-on:click="selectItem()">Edit</button>
                    <button id="mi-2" type="button" role="menuitem" tabindex="-1" data-slot="menu-item" x-on:click="selectItem()">Duplicate</button>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.click('#menu-btn')
        await page.waitForFunction(() =>
            document.getElementById('menu-panel').matches(':popover-open'),
        )
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'mi-1')

        await page.keyboard.press('ArrowDown')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'mi-2')

        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('menu-panel').matches(':popover-open'),
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('ToggleGroup tracks multiple pressed values reactively and validates required state for questionnaire steps', async () => {
    const session = await harness.open({
        body: `
            <div id="tg-root" data-slot="toggle-group" data-required
                x-data="uiToggleGroup({ value: ['bold'], multiple: true, required: true })"
                x-modelable="value">
                <button id="tg-b" type="button" data-slot="toggle-group-item" x-on:click="toggle('bold')" x-bind:aria-pressed="String(isPressed('bold'))">B</button>
                <button id="tg-i" type="button" data-slot="toggle-group-item" x-on:click="toggle('italic')" x-bind:aria-pressed="String(isPressed('italic'))">I</button>
                <span id="tg-out" x-text="selectedValues().join(',')"></span>
            </div>
        `,
    })

    try {
        const { page } = session
        assert.equal(await page.locator('#tg-out').textContent(), 'bold')
        assert.equal(await page.locator('#tg-b').getAttribute('aria-pressed'), 'true')

        await page.click('#tg-i')
        assert.equal(await page.locator('#tg-out').textContent(), 'bold,italic')
        assert.equal(await page.locator('#tg-i').getAttribute('aria-pressed'), 'true')

        await page.click('#tg-b')
        await page.click('#tg-i')
        assert.equal(await page.locator('#tg-out').textContent(), '')

        const validWhenEmpty = await page.evaluate(() =>
            document.getElementById('tg-root').__uiValidate(),
        )
        assert.equal(validWhenEmpty, false)
        assert.equal(await page.locator('#tg-root').getAttribute('data-invalid'), '')

        await page.click('#tg-b')
        assert.equal(await page.locator('#tg-root').getAttribute('data-invalid'), null)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Toaster renders dynamic notifications from ui-toast events and dismisses cleanly', async () => {
    const session = await harness.open({
        body: `
            <div data-slot="toaster" data-position="bottom-right"
                x-data="uiToaster({ duration: 0, max: 3 })"
                x-on:ui-toast.window="add($event.detail)">
                <template x-for="item in items" :key="item.id">
                    <div data-slot="toast" x-bind:data-status="item.status">
                        <div data-slot="toast-title" x-text="item.title"></div>
                        <button type="button" data-dismiss x-on:click="dismiss(item.id)">X</button>
                    </div>
                </template>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.evaluate(() => {
            window.dispatchEvent(
                new CustomEvent('ui-toast', {
                    detail: { title: 'Saved!', status: 'success' },
                }),
            )
        })
        await page.waitForSelector('[data-slot="toast"]')
        assert.equal(await page.textContent('[data-slot="toast-title"]'), 'Saved!')

        await page.click('[data-slot="toast"] [data-dismiss]')
        await page.waitForFunction(
            () => document.querySelectorAll('[data-slot="toast"]').length === 0,
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

function stackedToasterMarkup({
    id = 'toaster-main',
    position = 'bottom-right',
    duration = 0,
    max = 5,
    visible = 3,
    name = null,
} = {}) {
    const config = JSON.stringify({ position, duration, max, visible, name })
    const nameAttr = name ? `data-name="${name}"` : ''
    return `
        <div id="${id}" data-slot="toaster" data-position="${position}" ${nameAttr}
            x-data='uiToaster(${config})'
            x-on:ui-toast.window="onToast($event.detail)"
            x-on:ui-toast-dismiss.window="onDismiss($event.detail)"
            x-on:ui-toast-clear.window="onClear($event.detail)"
            x-on:pointerenter="onToasterEnter($event)"
            x-on:pointerleave="onToasterLeave($event)"
            x-on:focusin="onToasterFocusIn()"
            x-on:focusout="onToasterFocusOut($event)"
            x-on:keydown.escape="onToasterEscape($event)"
            x-bind:data-expanded="isExpanded() ? '' : null"
            x-bind:data-has-items="items.length > 0 ? '' : null"
            x-bind:style="toasterStyle()">
            <template x-for="item in items" :key="item.id">
                <div data-slot="toast" data-stacked
                    x-init="registerToast(item.id, $el)"
                    x-bind:data-variant="item.variant"
                    x-bind:data-status="item.status || null"
                    x-bind:data-mounted="item.mounted ? '' : null"
                    x-bind:data-front="isFront(item) ? '' : null"
                    x-bind:data-behind="isBehind(item) ? '' : null"
                    x-bind:data-hidden="isHidden(item) ? '' : null"
                    x-bind:data-closed="item.closing ? '' : null"
                    x-bind:data-loading="item.loading ? '' : null"
                    x-bind:data-dismissible="item.dismissible ? '' : null"
                    x-bind:data-swiping="item.swiping ? '' : null"
                    x-bind:data-swipe-out="item.swipeOut || null"
                    x-bind:inert="isHidden(item)"
                    x-bind:style="toastStyle(item)"
                    x-on:pointerdown="onToastPointerDown(item, $event)"
                    x-on:pointermove="onToastPointerMove(item, $event)"
                    x-on:pointerup="onToastPointerUp(item, $event)"
                    x-on:pointercancel="onToastPointerCancel(item, $event)">
                    <span data-slot="toast-icon" x-show="hasIcon(item)" aria-hidden="true">!</span>
                    <div data-slot="toast-content">
                        <div data-slot="toast-title" x-show="item.title" x-text="item.title"></div>
                        <p data-slot="toast-description" x-show="item.description" x-text="item.description"></p>
                    </div>
                    <div data-slot="toast-action" x-show="item.actionLabel">
                        <button type="button" data-slot="button" data-variant="outline" data-size="xs"
                            x-on:click="runAction(item, $event)" x-text="item.actionLabel"></button>
                    </div>
                    <button type="button" data-slot="button" data-variant="ghost" data-size="icon-xs"
                        data-dismiss x-show="item.dismissible" x-on:click="dismiss(item.id)">X</button>
                </div>
            </template>
        </div>
    `
}

test('Toaster stacks multiple toasts with depth, expands on hover, executes actions, and collapses cleanly', async () => {
    const session = await harness.open({
        body: stackedToasterMarkup({ position: 'bottom-right', duration: 0, max: 5, visible: 3 }),
    })

    try {
        const { page } = session
        await page.evaluate(() => {
            window.__actionDetails = []
            window.addEventListener('undo-archive', (e) => window.__actionDetails.push(e.detail))
            const list = [
                {
                    id: 't1',
                    title: 'First',
                    description: 'Oldest hidden behind 3 visible cards',
                    status: 'info',
                },
                {
                    id: 't2',
                    title: 'Second',
                    description:
                        'Multi-line description to verify natural height measurement when expanding.',
                    status: 'warning',
                },
                {
                    id: 't3',
                    title: 'Third',
                    description: 'Includes interactive action button',
                    action: { label: 'Undo', event: 'undo-archive', detail: { itemId: 42 } },
                },
                { id: 't4', title: 'Fourth', description: 'Newest front toast', status: 'success' },
            ]
            for (const detail of list) {
                window.dispatchEvent(new CustomEvent('ui-toast', { detail }))
            }
        })

        await page.waitForFunction(
            () => document.querySelectorAll('[data-slot="toast"][data-mounted]').length === 4,
        )
        await page.waitForTimeout(360)

        const collapsed = await page.evaluate(() => {
            const toasts = Array.from(
                document.querySelectorAll('#toaster-main [data-slot="toast"]'),
            )
            return toasts.map((el) => {
                const r = el.getBoundingClientRect()
                return {
                    title: el.querySelector('[data-slot="toast-title"]').textContent,
                    front: el.hasAttribute('data-front'),
                    behind: el.hasAttribute('data-behind'),
                    hidden: el.hasAttribute('data-hidden'),
                    inert: el.hasAttribute('inert'),
                    top: Math.round(r.top),
                    width: Math.round(r.width),
                    opacity: Number(getComputedStyle(el).opacity),
                }
            })
        })

        assert.equal(collapsed[0].title, 'Fourth')
        assert.equal(collapsed[0].front, true)
        assert.equal(collapsed[1].behind, true)
        assert.equal(collapsed[2].behind, true)
        assert.equal(collapsed[3].hidden, true)
        assert.equal(collapsed[3].inert, true)
        assert.equal(collapsed[3].opacity, 0)
        assert.ok(
            collapsed[1].width < collapsed[0].width,
            'Second card should scale down behind front',
        )
        assert.ok(
            collapsed[2].width < collapsed[1].width,
            'Third card should scale down behind second',
        )
        assert.ok(collapsed[0].top - collapsed[1].top >= 10, 'Second card should peek above front')

        // Hover to expand
        await page.hover('#toaster-main [data-front]')
        await page.waitForTimeout(360)

        const expanded = await page.evaluate(() => {
            const toaster = document.getElementById('toaster-main')
            const toasts = Array.from(toaster.querySelectorAll('[data-slot="toast"]'))
            return {
                expanded: toaster.hasAttribute('data-expanded'),
                cards: toasts.map((el) => {
                    const r = el.getBoundingClientRect()
                    return {
                        title: el.querySelector('[data-slot="toast-title"]').textContent,
                        top: Math.round(r.top),
                        bottom: Math.round(r.bottom),
                        width: Math.round(r.width),
                        overflow: el.scrollHeight > el.clientHeight + 1,
                        opacity: Number(getComputedStyle(el).opacity),
                    }
                }),
            }
        })

        assert.equal(expanded.expanded, true)
        assert.equal(expanded.cards.length, 4)
        for (const card of expanded.cards) {
            assert.equal(card.opacity, 1)
            assert.equal(card.overflow, false, `Card "${card.title}" should not clip content`)
            assert.equal(card.width, expanded.cards[0].width)
        }
        assert.ok(
            expanded.cards[0].top - expanded.cards[1].bottom >= 8,
            'Expanded cards should keep vertical gap',
        )

        // Click Undo action on Third toast
        await page.getByRole('button', { name: 'Undo' }).click()
        await page.waitForFunction(
            () => document.querySelectorAll('#toaster-main [data-slot="toast"]').length === 3,
        )
        const actionDetails = await page.evaluate(() => window.__actionDetails)
        assert.equal(actionDetails.length, 1)
        assert.equal(actionDetails[0].itemId, 42)

        // Move pointer away -> collapses back
        await page.mouse.move(10, 10)
        await page.waitForFunction(
            () => !document.getElementById('toaster-main').hasAttribute('data-expanded'),
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Toaster updates toasts in-place, pauses/resumes timers on hover, supports swipe & Escape, and routes across multiple toasters', async () => {
    const session = await harness.open({
        body:
            stackedToasterMarkup({
                id: 'toaster-primary',
                position: 'bottom-right',
                duration: 0,
                max: 5,
                visible: 3,
            }) +
            stackedToasterMarkup({
                id: 'toaster-alerts',
                position: 'top-center',
                duration: 0,
                max: 3,
                visible: 3,
                name: 'alerts',
            }),
    })

    try {
        const { page } = session

        // 1. Multi-toaster routing without duplication
        await page.evaluate(() => {
            window.dispatchEvent(
                new CustomEvent('ui-toast', {
                    detail: { id: 'job', title: 'Uploading…', loading: true },
                }),
            )
            window.dispatchEvent(
                new CustomEvent('ui-toast', {
                    detail: {
                        id: 'alert-1',
                        toaster: 'alerts',
                        title: 'System maintenance',
                        status: 'warning',
                    },
                }),
            )
            window.dispatchEvent(
                new CustomEvent('ui-toast', {
                    detail: {
                        id: 'alert-2',
                        position: 'top-center',
                        title: 'Second top notice',
                        status: 'info',
                    },
                }),
            )
        })

        await page.waitForFunction(
            () =>
                document.querySelectorAll('#toaster-primary [data-slot="toast"]').length === 1 &&
                document.querySelectorAll('#toaster-alerts [data-slot="toast"]').length === 2,
        )

        // Verify top-center stacks newest at top, older peeking downward
        await page.waitForTimeout(340)
        const topOrder = await page.evaluate(() => {
            const cards = Array.from(
                document.querySelectorAll('#toaster-alerts [data-slot="toast"]'),
            )
            return cards.map((el) => ({
                title: el.querySelector('[data-slot="toast-title"]').textContent,
                bottom: Math.round(el.getBoundingClientRect().bottom),
            }))
        })
        assert.equal(topOrder[0].title, 'Second top notice')
        assert.ok(
            topOrder[1].bottom > topOrder[0].bottom,
            'Top toaster behind card should peek downward',
        )

        // 2. In-place update (loading -> success) & ui-toast-dismiss
        await page.evaluate(() => {
            window.dispatchEvent(
                new CustomEvent('ui-toast', {
                    detail: {
                        id: 'job',
                        title: 'Upload complete',
                        status: 'success',
                        loading: false,
                        duration: 0,
                    },
                }),
            )
        })
        await page.waitForFunction(
            () =>
                document.querySelector('#toaster-primary [data-slot="toast-title"]')
                    ?.textContent === 'Upload complete' &&
                !document
                    .querySelector('#toaster-primary [data-slot="toast"]')
                    ?.hasAttribute('data-loading'),
        )
        assert.equal(await page.locator('#toaster-primary [data-slot="toast"]').count(), 1)

        // 3. Swipe right to dismiss on bottom-right toaster
        const box = await page.locator('#toaster-primary [data-slot="toast"]').boundingBox()
        await page.mouse.move(box.x + 40, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.move(box.x + 180, box.y + box.height / 2, { steps: 6 })
        await page.mouse.up()
        await page.waitForFunction(
            () => document.querySelectorAll('#toaster-primary [data-slot="toast"]').length === 0,
        )

        // 4. Timer pause on hover & resume on leave
        await page.evaluate(() => {
            window.dispatchEvent(
                new CustomEvent('ui-toast', {
                    detail: { id: 'timed', title: 'Auto dismiss', duration: 1200 },
                }),
            )
        })
        await page.waitForSelector('#toaster-primary [data-slot="toast"][data-mounted]')
        await page.evaluate(() => {
            const el = document.querySelector('#toaster-primary [data-slot="toast"]')
            return Promise.allSettled((el?.getAnimations() ?? []).map((a) => a.finished))
        })
        await page.hover('#toaster-primary [data-slot="toast"]')
        await page.waitForTimeout(1350)
        assert.equal(
            await page.locator('#toaster-primary [data-slot="toast"]').count(),
            1,
            'Toast must stay visible while hovered',
        )
        await page.mouse.move(10, 10)
        await page.waitForFunction(
            () => document.querySelectorAll('#toaster-primary [data-slot="toast"]').length === 0,
        )

        // 5. Escape dismiss & ui-toast-clear
        await page.focus('#toaster-alerts [data-front] [data-dismiss]')
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => document.querySelectorAll('#toaster-alerts [data-slot="toast"]').length === 1,
        )
        await page.evaluate(() => {
            window.dispatchEvent(
                new CustomEvent('ui-toast-clear', { detail: { toaster: 'alerts' } }),
            )
        })
        await page.waitForFunction(
            () => document.querySelectorAll('#toaster-alerts [data-slot="toast"]').length === 0,
        )

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Alert and Toast preserve semantic status hues across default, soft, and outline variants in light and dark mode', async () => {
    const statuses = ['info', 'success', 'warning', 'danger']
    const variants = ['default', 'soft', 'outline']
    const markup =
        variants
            .flatMap((variant) =>
                statuses.map(
                    (status) => `
                        <div id="alert-${variant}-${status}" data-slot="alert" data-variant="${variant}" data-status="${status}">
                            <svg data-slot="icon" viewBox="0 0 16 16"></svg>
                            <div data-slot="alert-title">${status}</div>
                            <div data-slot="alert-description">${variant}</div>
                        </div>
                        <div id="toast-${variant}-${status}" data-slot="toast" data-variant="${variant}" data-status="${status}">
                            <span data-slot="toast-icon"><svg viewBox="0 0 16 16"></svg></span>
                            <div data-slot="toast-content">
                                <div data-slot="toast-title">${status}</div>
                                <p data-slot="toast-description">${variant}</p>
                            </div>
                        </div>
                    `,
                ),
            )
            .join('') +
        `
            <div id="alert-default-none" data-slot="alert" data-variant="default">
                <div data-slot="alert-title">Plain</div>
                <div data-slot="alert-description">Plain</div>
            </div>
            <div id="alert-soft-none" data-slot="alert" data-variant="soft">
                <div data-slot="alert-title">Plain</div>
                <div data-slot="alert-description">Plain</div>
            </div>
            <div id="alert-outline-none" data-slot="alert" data-variant="outline">
                <div data-slot="alert-title">Plain</div>
                <div data-slot="alert-description">Plain</div>
            </div>
            <div id="toast-default-none" data-slot="toast" data-variant="default">
                <div data-slot="toast-content">
                    <div data-slot="toast-title">Plain</div>
                    <p data-slot="toast-description">Plain</p>
                </div>
            </div>
            <div id="toast-stacked-outline-info" data-slot="toast" data-stacked data-variant="outline" data-status="info">
                <span data-slot="toast-icon"><svg viewBox="0 0 16 16"></svg></span>
                <div data-slot="toast-content">
                    <div data-slot="toast-title">Stacked Outline</div>
                    <p data-slot="toast-description">Opaque floating surface</p>
                </div>
            </div>
        `

    const expectedHueRanges = {
        info: [195, 235],
        success: [120, 160],
        warning: [20, 55],
        danger: [340, 20],
    }

    const inHueRange = (hue, [min, max]) =>
        min <= max ? hue >= min && hue <= max : hue >= min || hue <= max

    for (const mode of ['light', 'dark']) {
        const session = await harness.open({
            body: markup,
            htmlClass: mode === 'dark' ? 'dark' : '',
        })

        try {
            const { page } = session
            const { results, baseline } = await page.evaluate(() => {
                const toRgba = (color) => {
                    const canvas = document.createElement('canvas')
                    canvas.width = 1
                    canvas.height = 1
                    const ctx = canvas.getContext('2d')
                    ctx.fillStyle = color
                    ctx.fillRect(0, 0, 1, 1)
                    return Array.from(ctx.getImageData(0, 0, 1, 1).data)
                }

                const hueOf = ([r, g, b]) => {
                    const rn = r / 255
                    const gn = g / 255
                    const bn = b / 255
                    const max = Math.max(rn, gn, bn)
                    const min = Math.min(rn, gn, bn)
                    const d = max - min
                    if (d === 0) return -1
                    let h =
                        max === rn
                            ? ((gn - bn) / d) % 6
                            : max === gn
                              ? (bn - rn) / d + 2
                              : (rn - gn) / d + 4
                    h = Math.round(h * 60)
                    return h < 0 ? h + 360 : h
                }

                const readBase = (id, slot) => {
                    const el = document.getElementById(id)
                    const cs = getComputedStyle(el)
                    const titleEl = el.querySelector(`[data-slot="${slot}-title"]`)
                    const descEl = el.querySelector(`[data-slot="${slot}-description"]`)
                    return {
                        bgRgba: toRgba(cs.backgroundColor),
                        borderRgba: toRgba(cs.borderTopColor),
                        titleRgba: toRgba(getComputedStyle(titleEl).color),
                        descRgba: toRgba(getComputedStyle(descEl).color),
                    }
                }

                const baseline = {
                    alert: readBase('alert-default-none', 'alert'),
                    toast: readBase('toast-default-none', 'toast'),
                }

                const resolveColor = (el, cssValue) => {
                    const probe = document.createElement('span')
                    probe.style.color = cssValue
                    el.appendChild(probe)
                    const resolved = getComputedStyle(probe).color
                    probe.remove()
                    return toRgba(resolved)
                }

                const results = Array.from(
                    document.querySelectorAll('[data-slot="alert"], [data-slot="toast"]'),
                ).map((el) => {
                    const cs = getComputedStyle(el)
                    const slot = el.dataset.slot
                    const iconEl = el.querySelector('svg')
                    const titleEl = el.querySelector(`[data-slot="${slot}-title"]`)
                    const descEl = el.querySelector(`[data-slot="${slot}-description"]`)
                    const solidRgba = el.dataset.status
                        ? resolveColor(el, 'var(--status-color)')
                        : null
                    const bgRgba = toRgba(cs.backgroundColor)
                    const borderRgba = toRgba(cs.borderTopColor)
                    const iconRgba = iconEl ? toRgba(getComputedStyle(iconEl).color) : null
                    const titleRgba = titleEl ? toRgba(getComputedStyle(titleEl).color) : null
                    const descRgba = descEl ? toRgba(getComputedStyle(descEl).color) : null

                    return {
                        id: el.id,
                        slot,
                        variant: el.dataset.variant,
                        status: el.dataset.status || null,
                        stacked: el.hasAttribute('data-stacked'),
                        solidRgba,
                        bgRgba,
                        bgImage: cs.backgroundImage,
                        borderRgba,
                        iconRgba,
                        titleRgba,
                        descRgba,
                        bgHue: hueOf(bgRgba),
                        borderHue: hueOf(borderRgba),
                        iconHue: iconRgba ? hueOf(iconRgba) : -1,
                        titleHue: titleRgba ? hueOf(titleRgba) : -1,
                        descHue: descRgba ? hueOf(descRgba) : -1,
                    }
                })

                return { results, baseline }
            })

            for (const item of results) {
                const neutral = baseline[item.slot]
                if (!item.status) {
                    if (item.variant === 'outline') {
                        assert.equal(
                            item.bgRgba[3],
                            0,
                            `${mode} ${item.id} hollow outline must have transparent background`,
                        )
                    } else {
                        assert.ok(
                            item.bgRgba[3] > 0,
                            `${mode} ${item.id} ${item.variant} must have background color`,
                        )
                    }
                    continue
                }

                const range = expectedHueRanges[item.status]

                assert.deepEqual(
                    item.iconRgba,
                    item.solidRgba,
                    `${mode} ${item.id} icon must use status color`,
                )

                if (item.variant === 'default') {
                    assert.deepEqual(
                        item.bgRgba,
                        neutral.bgRgba,
                        `${mode} ${item.id} default variant must keep neutral background`,
                    )
                    assert.equal(
                        item.bgImage,
                        'none',
                        `${mode} ${item.id} default variant must not apply tinted gradient`,
                    )
                    assert.deepEqual(
                        item.borderRgba,
                        neutral.borderRgba,
                        `${mode} ${item.id} default variant must keep neutral border`,
                    )
                    assert.deepEqual(
                        item.titleRgba,
                        neutral.titleRgba,
                        `${mode} ${item.id} default variant must keep neutral title color`,
                    )
                    assert.deepEqual(
                        item.descRgba,
                        neutral.descRgba,
                        `${mode} ${item.id} default variant must keep neutral description color`,
                    )
                    continue
                }

                assert.ok(
                    inHueRange(item.titleHue, range),
                    `${mode} ${item.id} title hue ${item.titleHue} drifted outside ${range}`,
                )
                assert.ok(
                    inHueRange(item.descHue, range),
                    `${mode} ${item.id} description hue ${item.descHue} drifted outside ${range}`,
                )
                assert.ok(
                    inHueRange(item.borderHue, range),
                    `${mode} ${item.id} border hue ${item.borderHue} drifted outside ${range}`,
                )

                if (item.variant === 'outline') {
                    if (item.stacked) {
                        assert.deepEqual(
                            item.bgRgba,
                            baseline.toast.bgRgba,
                            `${mode} ${item.id} stacked outline toast must use opaque floating surface`,
                        )
                    } else {
                        assert.equal(
                            item.bgRgba[3],
                            0,
                            `${mode} ${item.id} static outline must have transparent background`,
                        )
                    }
                    assert.deepEqual(
                        item.borderRgba,
                        item.solidRgba,
                        `${mode} ${item.id} outline border must be the full status color`,
                    )
                } else {
                    assert.ok(
                        item.bgRgba[3] > 0,
                        `${mode} ${item.id} soft background must not be transparent`,
                    )
                    if (item.slot === 'toast') {
                        assert.deepEqual(
                            item.bgRgba,
                            baseline.toast.bgRgba,
                            `${mode} ${item.id} soft toast must retain opaque floating base surface`,
                        )
                        assert.notEqual(
                            item.bgImage,
                            'none',
                            `${mode} ${item.id} soft toast must overlay status-soft gradient`,
                        )
                    } else {
                        assert.notDeepEqual(
                            item.bgRgba,
                            neutral.bgRgba,
                            `${mode} ${item.id} soft alert background must be tinted with status color`,
                        )
                        assert.ok(
                            inHueRange(item.bgHue, range),
                            `${mode} ${item.id} soft alert background hue ${item.bgHue} drifted outside ${range}`,
                        )
                    }
                    assert.ok(
                        item.borderRgba[3] > 0,
                        `${mode} ${item.id} soft border must be visible`,
                    )
                    assert.notDeepEqual(
                        item.borderRgba,
                        item.solidRgba,
                        `${mode} ${item.id} soft border must be lighter than outline solid status border`,
                    )
                }
            }

            assert.deepEqual(session.errors, [])
        } finally {
            await session.close()
        }
    }
})

test('AlertDialog supports default left-aligned and optional centered alignment independently of size', async () => {
    const session = await harness.open({
        body: `
            <dialog id="ad-default" open data-slot="alert-dialog-content" data-size="sm" data-align="default">
                <div id="ad-default-header" data-slot="alert-dialog-header">
                    <div data-slot="alert-dialog-media">!</div>
                    <h2 data-slot="alert-dialog-title">Default Title</h2>
                    <p data-slot="alert-dialog-description">Left aligned description.</p>
                </div>
                <div id="ad-default-footer" data-slot="alert-dialog-footer">
                    <button type="button" data-slot="button" data-variant="outline">Cancel</button>
                    <button type="button" data-slot="button" data-variant="default">Confirm</button>
                </div>
            </dialog>
            <dialog id="ad-center" open data-slot="alert-dialog-content" data-size="sm" data-align="center">
                <div id="ad-center-header" data-slot="alert-dialog-header">
                    <div data-slot="alert-dialog-media">!</div>
                    <h2 data-slot="alert-dialog-title">Center Title</h2>
                    <p data-slot="alert-dialog-description">Centered description.</p>
                </div>
                <div id="ad-center-footer" data-slot="alert-dialog-footer">
                    <button type="button" data-slot="button" data-variant="outline">Cancel</button>
                    <button type="button" data-slot="button" data-variant="default">Confirm</button>
                </div>
            </dialog>
        `,
    })

    try {
        const result = await session.page.evaluate(() => ({
            defHeaderAlign: getComputedStyle(document.getElementById('ad-default-header'))
                .textAlign,
            defFooterDisplay: getComputedStyle(document.getElementById('ad-default-footer'))
                .display,
            centerHeaderAlign: getComputedStyle(document.getElementById('ad-center-header'))
                .textAlign,
            centerFooterDisplay: getComputedStyle(document.getElementById('ad-center-footer'))
                .display,
        }))

        assert.equal(result.defHeaderAlign, 'start')
        assert.equal(result.defFooterDisplay, 'flex')
        assert.equal(result.centerHeaderAlign, 'center')
        assert.equal(result.centerFooterDisplay, 'grid')
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Menubar matches shadcn layout dimensions and switches menus on hover & arrow keys', async () => {
    const session = await harness.open({
        body: `
            <div style="padding:24px;">
                <div id="mb" role="menubar" data-slot="menubar" x-data="uiMenubar()" x-on:keydown="onBarKeydown($event)">
                    <div data-slot="menubar-menu" x-data="uiMenu()">
                        <button id="mb-file" type="button" x-ref="trigger" role="menuitem" aria-haspopup="menu"
                            x-bind:aria-expanded="String(open)"
                            x-on:click="open ? hide() : openMenu('first')"
                            x-on:pointerenter="if ($event.pointerType !== 'touch' && !open && $el.closest('[data-slot=menubar]')?.querySelector('[data-slot=menubar-content]:popover-open')) openMenu('first')"
                            x-on:keydown="onTriggerKeydown($event)"
                            data-slot="menubar-trigger">File</button>
                        <div id="mb-file-panel" x-ref="panel" popover="auto" role="menu" tabindex="-1"
                            data-side="bottom" data-align="start" data-offset="8"
                            x-on:toggle="onToggle($event)"
                            x-on:keydown="onMenuKeydown($event)"
                            data-slot="menubar-content">
                            <button id="mb-new" type="button" role="menuitem" tabindex="-1" data-slot="menu-item" x-on:click="selectItem()">New</button>
                        </div>
                    </div>
                    <div data-slot="menubar-menu" x-data="uiMenu()">
                        <button id="mb-edit" type="button" x-ref="trigger" role="menuitem" aria-haspopup="menu"
                            x-bind:aria-expanded="String(open)"
                            x-on:click="open ? hide() : openMenu('first')"
                            x-on:pointerenter="if ($event.pointerType !== 'touch' && !open && $el.closest('[data-slot=menubar]')?.querySelector('[data-slot=menubar-content]:popover-open')) openMenu('first')"
                            x-on:keydown="onTriggerKeydown($event)"
                            data-slot="menubar-trigger">Edit</button>
                        <div id="mb-edit-panel" x-ref="panel" popover="auto" role="menu" tabindex="-1"
                            data-side="bottom" data-align="start" data-offset="8"
                            x-on:toggle="onToggle($event)"
                            x-on:keydown="onMenuKeydown($event)"
                            data-slot="menubar-content">
                            <button id="mb-undo" type="button" role="menuitem" tabindex="-1" data-slot="menu-item" x-on:click="selectItem()">Undo</button>
                        </div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.click('#mb-file')
        await page.waitForFunction(() =>
            document.getElementById('mb-file-panel').matches(':popover-open'),
        )
        await page.evaluate(() =>
            Promise.allSettled(
                document
                    .getElementById('mb-file-panel')
                    .getAnimations()
                    .map((a) => a.finished),
            ),
        )

        const metrics = await page.evaluate(() => ({
            barHeight: Math.round(document.getElementById('mb').getBoundingClientRect().height),
            triggerHeight: Math.round(
                document.getElementById('mb-file').getBoundingClientRect().height,
            ),
            panelWidth: Math.round(
                document.getElementById('mb-file-panel').getBoundingClientRect().width,
            ),
        }))
        assert.equal(metrics.barHeight, 36)
        assert.ok(metrics.triggerHeight >= 26 && metrics.triggerHeight <= 28)
        assert.ok(
            metrics.panelWidth >= 192,
            `Expected menubar-content >= 192px, got ${metrics.panelWidth}`,
        )

        // Hover over Edit while File is open -> switches smoothly to Edit
        await page.hover('#mb-edit')
        await page.waitForFunction(() =>
            document.getElementById('mb-edit-panel').matches(':popover-open'),
        )
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('mb-file-panel').matches(':popover-open'),
            ),
            false,
        )

        // ArrowLeft switches back to File menu
        await page.keyboard.press('ArrowLeft')
        await page.waitForFunction(() =>
            document.getElementById('mb-file-panel').matches(':popover-open'),
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Toaster replays PHP-flashed initialCommands on mount including show and dismiss', async () => {
    const initialCommands = [
        { event: 'ui-toast', detail: { id: 'old-job', title: 'Stale job', status: 'info' } },
        {
            event: 'ui-toast',
            detail: { id: 'saved-ok', title: 'Saved from PHP', status: 'success' },
        },
        { event: 'ui-toast-dismiss', detail: { id: 'old-job' } },
    ]
    const config = JSON.stringify({ position: 'bottom-right', duration: 0, initialCommands })
    const session = await harness.open({
        body: `
            <div id="php-toaster" data-slot="toaster" data-position="bottom-right"
                x-data='uiToaster(${config})'
                x-on:ui-toast.window="onToast($event.detail)"
                x-on:ui-toast-dismiss.window="onDismiss($event.detail)"
                x-on:ui-toast-clear.window="onClear($event.detail)">
                <template x-for="item in items" :key="item.id">
                    <div data-slot="toast" x-bind:data-id="item.id" x-bind:data-status="item.status">
                        <div data-slot="toast-title" x-text="item.title"></div>
                    </div>
                </template>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.waitForFunction(
            () =>
                document.querySelectorAll('#php-toaster [data-slot="toast"]').length === 1 &&
                document.querySelector('#php-toaster [data-slot="toast-title"]')?.textContent ===
                    'Saved from PHP',
        )
        assert.equal(
            await page.locator('#php-toaster [data-slot="toast"]').first().getAttribute('data-id'),
            'saved-ok',
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Div trigger wrappers support ArrowDown/ArrowUp open, Escape focus restoration, and skip closed submenu items', async () => {
    const session = await harness.open({
        body: `
            <div style="padding: 24px; display: flex; gap: 24px;">
                <div x-data="uiMenu()" data-slot="dropdown-menu">
                    <div
                        x-ref="trigger"
                        data-slot="dropdown-menu-trigger"
                        x-on:click="open ? hide() : openMenu('first')"
                        x-on:keydown="onTriggerKeydown($event)"
                    >
                        <button id="menu-trigger-btn" type="button" data-slot="button" data-variant="outline" data-size="md">Actions</button>
                    </div>
                    <div
                        id="menu-panel"
                        x-ref="panel"
                        popover="auto"
                        role="menu"
                        x-on:toggle="onToggle($event)"
                        x-on:keydown="onMenuKeydown($event)"
                        data-slot="dropdown-menu-content"
                    >
                        <button id="mi-first" type="button" role="menuitem" data-slot="menu-item">First</button>
                        <div x-data="uiMenu()" data-slot="dropdown-menu-sub">
                            <button id="mi-sub" type="button" role="menuitem" x-ref="trigger" data-slot="menu-sub-trigger">More</button>
                            <div id="sub-panel" x-ref="panel" popover="manual" role="menu" data-slot="dropdown-menu-sub-content">
                                <button id="mi-hidden-sub" type="button" role="menuitem" data-slot="menu-item">Hidden Sub</button>
                            </div>
                        </div>
                        <button id="mi-last" type="button" role="menuitem" data-slot="menu-item">Last</button>
                    </div>
                </div>

                <div x-data="uiSelect({ value: '' })" data-slot="select">
                    <div
                        x-ref="trigger"
                        data-slot="select-trigger"
                        data-custom-trigger
                        x-on:click="togglePanel()"
                        x-on:keydown="onTriggerKeydown($event)"
                    >
                        <button id="custom-select-btn" type="button" data-slot="button" data-variant="outline" data-size="md">Pick</button>
                    </div>
                    <div id="custom-select-panel" x-ref="panel" popover="auto" role="listbox" x-on:toggle="onToggle($event)" x-on:keydown="onListKeydown($event)" data-slot="select-content">
                        <div id="cs-opt-1" role="option" tabindex="-1" data-slot="select-option" data-value="a" data-label="Alpha" x-on:click="select('a', 'Alpha')">Alpha</div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        await page.locator('#menu-trigger-btn').focus()
        await page.keyboard.press('ArrowDown')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'mi-first')

        await page.keyboard.press('ArrowDown')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'mi-sub')
        await page.keyboard.press('ArrowDown')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'mi-last')

        await page.keyboard.press('Escape')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'menu-trigger-btn')

        await page.locator('#custom-select-btn').focus()
        await page.keyboard.press('ArrowDown')
        await page.waitForFunction(() =>
            document.getElementById('custom-select-panel').matches(':popover-open'),
        )
        await page.keyboard.press('Escape')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'custom-select-btn')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Pure-container trigger/close wrappers apply no default display and support multiple child controls', async () => {
    const session = await harness.open({
        body: `
            <div style="padding: 24px;">
                <div data-slot="dropdown-menu">
                    <div id="dd-trigger" data-slot="dropdown-menu-trigger">
                        <button type="button" data-slot="button">Menu</button>
                    </div>
                </div>

                <div x-data="uiDialog({ open: false, dismissible: true })" data-slot="dialog">
                    <div id="dlg-trigger" data-slot="dialog-trigger" x-on:click="show($el, $event)">
                        <button id="dlg-btn-1" type="button" data-slot="button">First</button>
                        <button id="dlg-btn-2" type="button" data-slot="button">Second</button>
                    </div>
                    <dialog id="dlg-panel" x-ref="panel" x-on:close="onNativeClose()" data-slot="dialog-content">
                        <div data-slot="dialog-footer">
                            <div id="dlg-close" data-slot="dialog-close" x-on:click="hide()">
                                <button id="dlg-close-1" type="button" data-slot="button" data-variant="outline">Close A</button>
                                <button id="dlg-close-2" type="button" data-slot="button" data-variant="ghost">Close B</button>
                            </div>
                        </div>
                    </dialog>
                </div>

                <dialog id="ad-multi" open data-slot="alert-dialog-content" data-size="sm" data-align="center">
                    <div data-slot="alert-dialog-footer">
                        <div id="ad-cancel-wrap" data-slot="alert-dialog-cancel">
                            <button id="ad-cancel-a" type="button" data-slot="button" data-variant="outline">A</button>
                            <button id="ad-cancel-b" type="button" data-slot="button" data-variant="ghost">B</button>
                        </div>
                    </div>
                </dialog>
            </div>
        `,
    })

    try {
        const { page } = session

        const layout = await page.evaluate(() => {
            const wrapRect = document.getElementById('ad-cancel-wrap').getBoundingClientRect()
            const btnARect = document.getElementById('ad-cancel-a').getBoundingClientRect()
            return {
                ddDisplay: getComputedStyle(document.getElementById('dd-trigger')).display,
                dlgTriggerDisplay: getComputedStyle(document.getElementById('dlg-trigger')).display,
                dlgCloseDisplay: getComputedStyle(document.getElementById('dlg-close')).display,
                wrapWidth: wrapRect.width,
                btnAWidth: btnARect.width,
            }
        })

        assert.equal(layout.ddDisplay, 'block')
        assert.equal(layout.dlgTriggerDisplay, 'block')
        assert.equal(layout.dlgCloseDisplay, 'block')
        assert.ok(
            layout.btnAWidth < layout.wrapWidth,
            `Inner button (${layout.btnAWidth}) must not be forced to wrapper width (${layout.wrapWidth})`,
        )

        // Clicking the 2nd button inside a multi-button dialog trigger restores focus to the 2nd button
        await page.locator('#dlg-btn-2').click()
        await page.waitForFunction(() => document.getElementById('dlg-panel').open)
        await page.locator('#dlg-close-2').click()
        await page.waitForFunction(() => !document.getElementById('dlg-panel').open)
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'dlg-btn-2')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Dialog, Sheet, Drawer body slots and Accordion/Collapsible preserve focus-ring clearance without clipping', async () => {
    const session = await harness.open({
        body: `
            <dialog id="sheet-panel" open data-slot="sheet-content" data-side="right" data-size="md">
                <div id="sheet-header" data-slot="sheet-header">
                    <h2 data-slot="sheet-title">Edit Item</h2>
                </div>
                <div id="sheet-body" data-slot="sheet-body">
                    <input id="sheet-input" data-slot="input" type="text" value="Hello" />
                    <div style="height: 1200px"></div>
                </div>
                <div id="sheet-footer" data-slot="sheet-footer">
                    <button type="button" data-slot="button">Save</button>
                </div>
            </dialog>

            <dialog id="dialog-panel" open data-slot="dialog-content" data-size="md">
                <div id="dialog-header" data-slot="dialog-header">
                    <h2 data-slot="dialog-title">Dialog Form</h2>
                </div>
                <div id="dialog-body" data-slot="dialog-body">
                    <input id="dialog-input" data-slot="input" type="text" value="World" />
                </div>
                <div id="dialog-footer" data-slot="dialog-footer">
                    <button type="button" data-slot="button">Save</button>
                </div>
            </dialog>

            <dialog id="drawer-panel" open data-slot="drawer-content" data-side="bottom">
                <div id="drawer-header" data-slot="drawer-header">
                    <h2 data-slot="drawer-title">Drawer Form</h2>
                </div>
                <div id="drawer-body" data-slot="drawer-body">
                    <input id="drawer-input" data-slot="input" type="text" value="Drawer" />
                </div>
                <div id="drawer-footer" data-slot="drawer-footer">
                    <button type="button" data-slot="button">Save</button>
                </div>
            </dialog>

            <div style="padding: 16px; width: 320px;">
                <div data-slot="accordion">
                    <div data-slot="accordion-item">
                        <div id="acc-content" data-slot="accordion-content">
                            <div data-slot="accordion-body">
                                <input id="acc-input" data-slot="input" type="text" value="Acc" />
                            </div>
                        </div>
                    </div>
                </div>
                <div data-slot="collapsible">
                    <div id="col-content" data-slot="collapsible-content">
                        <input id="col-input" data-slot="input" type="text" value="Col" />
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        const metrics = await page.evaluate(() => {
            const measure = (containerId, inputId, headerId = null) => {
                const container = document.getElementById(containerId)
                const input = document.getElementById(inputId)
                const cRect = container.getBoundingClientRect()
                const iRect = input.getBoundingClientRect()
                const hRect = headerId
                    ? document.getElementById(headerId).getBoundingClientRect()
                    : null
                return {
                    leftGap: iRect.left - cRect.left,
                    rightGap: cRect.right - iRect.right,
                    topGap: iRect.top - cRect.top,
                    headerLeftDelta: hRect ? Math.abs(iRect.left - hRect.left) : 0,
                    scrollHeight: container.scrollHeight,
                    clientHeight: container.clientHeight,
                }
            }

            return {
                sheet: measure('sheet-body', 'sheet-input', 'sheet-header'),
                dialog: measure('dialog-body', 'dialog-input', 'dialog-header'),
                drawer: measure('drawer-body', 'drawer-input', 'drawer-header'),
                accordion: measure('acc-content', 'acc-input'),
                collapsible: measure('col-content', 'col-input'),
                sheetHeaderShrink: getComputedStyle(document.getElementById('sheet-header'))
                    .flexShrink,
                sheetFooterShrink: getComputedStyle(document.getElementById('sheet-footer'))
                    .flexShrink,
            }
        })

        // Sheet body scrolls internally while preserving >= 12px horizontal & >= 4px top clearance for 3px focus ring
        assert.ok(metrics.sheet.leftGap >= 12, `sheet leftGap=${metrics.sheet.leftGap}`)
        assert.ok(metrics.sheet.rightGap >= 12, `sheet rightGap=${metrics.sheet.rightGap}`)
        assert.ok(metrics.sheet.topGap >= 4, `sheet topGap=${metrics.sheet.topGap}`)
        assert.ok(
            metrics.sheet.headerLeftDelta < 1,
            `sheet headerLeftDelta=${metrics.sheet.headerLeftDelta}`,
        )
        assert.ok(
            metrics.sheet.scrollHeight > metrics.sheet.clientHeight,
            'sheet-body should scroll internally',
        )
        assert.equal(metrics.sheetHeaderShrink, '0')
        assert.equal(metrics.sheetFooterShrink, '0')

        // Dialog & Drawer body align with header and preserve horizontal & vertical clearance
        assert.ok(metrics.dialog.leftGap >= 12, `dialog leftGap=${metrics.dialog.leftGap}`)
        assert.ok(metrics.dialog.rightGap >= 12, `dialog rightGap=${metrics.dialog.rightGap}`)
        assert.ok(metrics.dialog.topGap >= 4, `dialog topGap=${metrics.dialog.topGap}`)
        assert.ok(
            metrics.dialog.headerLeftDelta < 1,
            `dialog headerLeftDelta=${metrics.dialog.headerLeftDelta}`,
        )

        assert.ok(metrics.drawer.leftGap >= 12, `drawer leftGap=${metrics.drawer.leftGap}`)
        assert.ok(metrics.drawer.rightGap >= 12, `drawer rightGap=${metrics.drawer.rightGap}`)
        assert.ok(metrics.drawer.topGap >= 4, `drawer topGap=${metrics.drawer.topGap}`)
        assert.ok(
            metrics.drawer.headerLeftDelta < 1,
            `drawer headerLeftDelta=${metrics.drawer.headerLeftDelta}`,
        )

        // Accordion & Collapsible reserve >= 4px horizontal clearance for 3px focus ring
        assert.ok(metrics.accordion.leftGap >= 4, `accordion leftGap=${metrics.accordion.leftGap}`)
        assert.ok(
            metrics.accordion.rightGap >= 4,
            `accordion rightGap=${metrics.accordion.rightGap}`,
        )
        assert.ok(
            metrics.collapsible.leftGap >= 4,
            `collapsible leftGap=${metrics.collapsible.leftGap}`,
        )
        assert.ok(
            metrics.collapsible.rightGap >= 4,
            `collapsible rightGap=${metrics.collapsible.rightGap}`,
        )

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
