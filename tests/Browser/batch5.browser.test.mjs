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

test('MediaPreview opens Blade-rendered img/video/audio in native dialog, zooms/rotates images, hides zoom for video, and closes on Escape', async () => {
    const svgA = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="blue"/></svg>',
    )}`
    const svgB = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="green"/></svg>',
    )}`

    const session = await harness.open({
        body: `
            <div x-data='uiMediaPreview({ count: 3 })' data-slot="media-preview">
                <button id="mp-open" type="button" x-on:click="openAt(0, $el, $event)">Open</button>
                <dialog id="mp-dialog" x-ref="panel" data-slot="media-preview-dialog"
                    x-on:click.stop="onBackdropClick($event)"
                    x-on:cancel="onCancel($event)"
                    x-on:close="onNativeClose()">
                    <div data-slot="media-preview-toolbar">
                        <span id="mp-counter" data-slot="media-preview-counter" x-text="count ? \`\${index + 1} / \${count}\` : ''"></span>
                        <div data-slot="media-preview-controls">
                            <button id="mp-zoom" type="button" data-slot="media-preview-btn" x-bind:hidden="!isImage" x-on:click.stop="zoomIn()">Zoom</button>
                            <button id="mp-rotate" type="button" data-slot="media-preview-btn" x-bind:hidden="!isImage" x-on:click.stop="rotateRight()">Rotate</button>
                            <button id="mp-next" type="button" data-slot="media-preview-btn" x-bind:hidden="count <= 1" x-on:click.stop="next()">Next</button>
                            <button id="mp-close" type="button" data-slot="media-preview-btn" x-on:click.stop="close()">Close</button>
                        </div>
                    </div>
                    <div x-ref="stage" data-slot="media-preview-stage">
                        <img id="mp-img-0" data-slot="media-preview-media" data-media-type="image" src="${svgA}" alt="First" x-bind:hidden="index !== 0" x-bind:style="index === 0 ? transformStyle : { transform: '' }" />
                        <img id="mp-img-1" data-slot="media-preview-media" data-media-type="image" src="${svgB}" alt="Second" hidden x-bind:hidden="index !== 1" x-bind:style="index === 1 ? transformStyle : { transform: '' }" />
                        <video id="mp-vid" data-slot="media-preview-media" data-media-type="video" src="/demo.mp4" controls hidden x-bind:hidden="index !== 2"></video>
                    </div>
                </dialog>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.locator('#mp-open').click()
        assert.equal(await page.locator('#mp-dialog').evaluate((el) => el.open), true)
        assert.equal(await page.locator('#mp-counter').textContent(), '1 / 3')
        assert.equal(
            await page.locator('#mp-counter').evaluate((el) => getComputedStyle(el).color),
            'rgb(255, 255, 255)',
        )
        assert.equal(await page.locator('#mp-zoom').isVisible(), true)
        assert.equal(await page.locator('#mp-img-0').isVisible(), true)
        assert.equal(await page.locator('#mp-img-1').isVisible(), false)

        await page.locator('#mp-zoom').click()
        await page.locator('#mp-rotate').click()
        assert.match(
            await page.locator('#mp-img-0').getAttribute('style'),
            /scale\(1\.25\).*rotate\(90deg\)/,
        )

        await page.locator('#mp-next').click()
        assert.equal(await page.locator('#mp-counter').textContent(), '2 / 3')
        assert.equal(await page.locator('#mp-img-0').isVisible(), false)
        assert.equal(await page.locator('#mp-img-1').isVisible(), true)
        assert.equal(await page.locator('#mp-zoom').isVisible(), true)

        await page.locator('#mp-next').click()
        assert.equal(await page.locator('#mp-counter').textContent(), '3 / 3')
        assert.equal(await page.locator('#mp-zoom').isVisible(), false)
        assert.equal(await page.locator('#mp-vid').isVisible(), true)

        await page.locator('#mp-close').click()
        await page.waitForFunction(() => !document.getElementById('mp-dialog').open)
        const closedState = await page.evaluate(() => {
            const dlg = document.getElementById('mp-dialog')
            const root = dlg.closest('[data-slot="media-preview"]')
            return {
                alpineOpen: window.Alpine.$data(root).open,
                hasDataOpen: dlg.hasAttribute('data-open'),
                hasDataClosed: dlg.hasAttribute('data-closed'),
                overflow: document.documentElement.style.overflow,
            }
        })
        assert.deepEqual(closedState, {
            alpineOpen: false,
            hasDataOpen: false,
            hasDataClosed: false,
            overflow: '',
        })

        await page.locator('#mp-open').click()
        assert.equal(await page.locator('#mp-dialog').evaluate((el) => el.open), true)
        await page.keyboard.press('Escape')
        await page.waitForFunction(() => !document.getElementById('mp-dialog').open)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Tour walks through target and targetless steps with data-no-target and Questionnaire validates required step before advancing', async () => {
    const session = await harness.open({
        body: `
            <button id="t-target-1" type="button">Target 1</button>
            <button id="t-target-2" type="button">Target 2</button>

            <div x-data="uiTour()" data-slot="tour">
                <button id="t-start" type="button" x-on:click="start(0)">Start</button>
                <div data-slot="tour-steps">
                    <div data-slot="tour-step" data-target="#t-target-1" data-title="Step One" data-description="Desc 1"></div>
                    <div data-slot="tour-step" data-target="" data-title="Step Two" data-description="Desc 2"></div>
                </div>
                <div id="t-backdrop" data-slot="tour-backdrop" x-show="open" x-bind:data-no-target="!hasTarget ? '' : null"></div>
                <div id="t-spotlight" data-slot="tour-spotlight" x-show="open && hasTarget" x-bind:style="spotlightStyle"></div>
                <div id="t-card" x-ref="card" data-slot="tour-card" x-show="open" x-bind:data-open="open ? '' : null" x-bind:data-no-target="!hasTarget ? '' : null" x-bind:style="cardStyle">
                    <div id="t-title" x-text="current?.title ?? ''"></div>
                    <button id="t-next" type="button" x-on:click="next()">Next</button>
                </div>
            </div>

            <div x-data="uiQuestionnaire({ requiredText: 'Required!' })" data-slot="questionnaire" style="margin-top: 24px;">
                <section id="q-step-1" data-slot="questionnaire-question">
                    <input id="q-input-1" required />
                </section>
                <section id="q-step-2" data-slot="questionnaire-question">
                    <input id="q-input-2" />
                </section>
                <div id="q-err" x-text="errorMessage"></div>
                <button id="q-next" type="button" x-on:click="next()">Next</button>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.locator('#t-start').click()
        assert.equal(await page.locator('#t-title').textContent(), 'Step One')
        assert.equal(await page.locator('#t-backdrop').getAttribute('data-no-target'), null)
        assert.equal(await page.locator('#t-card').getAttribute('data-open'), '')

        await page.locator('#t-next').click()
        assert.equal(await page.locator('#t-title').textContent(), 'Step Two')
        assert.equal(await page.locator('#t-backdrop').getAttribute('data-no-target'), '')
        assert.equal(await page.locator('#t-card').getAttribute('data-no-target'), '')

        await page.locator('#t-next').click()
        await page.locator('#t-card').waitFor({ state: 'hidden' })
        assert.equal(await page.locator('#t-card').isVisible(), false)

        await page.locator('#q-next').click()
        assert.equal(await page.locator('#q-err').textContent(), 'Required!')
        assert.equal(await page.locator('#q-step-1').getAttribute('data-hidden'), null)

        await page.locator('#q-input-1').fill('Answered')
        await page.locator('#q-next').click()
        assert.equal(await page.locator('#q-step-1').getAttribute('data-hidden'), '')
        assert.equal(await page.locator('#q-step-2').getAttribute('data-hidden'), null)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Signature renders smooth curves and single dots, preserves strokes across undo/redo/resize, and exports on demand without realtime feedback', async () => {
    const session = await harness.open({
        body: `
            <div id="sig-root" x-data="uiSignature({ strokeColor: '#0f172a', lineWidth: 3 })" data-slot="signature" style="width: 360px;">
                <div id="sig-pad" data-slot="signature-pad" tabindex="0" x-on:keydown="onKeydown($event)">
                    <canvas id="sig-canvas" x-ref="canvas" data-slot="signature-canvas"
                        x-on:pointerdown="startDraw($event)"
                        x-on:pointermove="onDraw($event)"
                        x-on:pointerup="endDraw($event)"
                        x-on:pointercancel="endDraw($event)"
                    ></canvas>
                    <div id="sig-placeholder" data-slot="signature-placeholder" x-show="empty">Sign</div>
                </div>
                <div data-slot="signature-toolbar">
                    <button id="sig-undo" type="button" x-on:click="undo()" x-bind:disabled="!canUndo">Undo</button>
                    <button id="sig-redo" type="button" x-on:click="redo()" x-bind:disabled="!canRedo">Redo</button>
                    <button id="sig-clear" type="button" x-on:click="clear()" x-bind:disabled="empty">Clear</button>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        // 1. Empty state returns null on all pull-based export APIs and fires no realtime change event
        const initial = await page.evaluate(async () => {
            const el = document.getElementById('sig-root')
            window.__sigChangeCount = 0
            el.addEventListener('change', () => {
                window.__sigChangeCount += 1
            })
            return {
                isEmpty: el.isEmpty(),
                canvas: el.toCanvas(),
                dataUrl: el.toDataURL(),
                blob: await el.toBlob(),
                file: await el.toFile('sig.png'),
            }
        })
        assert.equal(initial.isEmpty, true)
        assert.equal(initial.canvas, null)
        assert.equal(initial.dataUrl, null)
        assert.equal(initial.blob, null)
        assert.equal(initial.file, null)

        const box = await page.locator('#sig-canvas').boundingBox()
        assert.ok(box)

        // 2. Right-click must not start drawing
        await page.mouse.click(box.x + 40, box.y + 40, { button: 'right' })
        assert.equal(await page.evaluate(() => document.getElementById('sig-root').isEmpty()), true)

        // 3. Draw a single-point dot (stroke 1) and a multi-point curved stroke (stroke 2)
        await page.mouse.click(box.x + 40, box.y + 40)
        await page.mouse.move(box.x + 70, box.y + 110)
        await page.mouse.down()
        await page.mouse.move(box.x + 120, box.y + 50, { steps: 6 })
        await page.mouse.move(box.x + 190, box.y + 120, { steps: 6 })
        await page.mouse.move(box.x + 260, box.y + 60, { steps: 6 })
        await page.mouse.up()

        // Confirm zero realtime change events dispatched during drawing
        assert.equal(await page.evaluate(() => window.__sigChangeCount), 0)

        // 4. Verify pull-based export methods: toDataURL, toBlob, toFile, trimmed canvas, JPEG white background
        const exported = await page.evaluate(async () => {
            const el = document.getElementById('sig-root')
            const fullCanvas = el.toCanvas({ pixelRatio: 1 })
            const trimmedCanvas = el.toCanvas({ trim: true, padding: 8, pixelRatio: 1 })
            const dataUrl = el.toDataURL()
            const blob = await el.toBlob('image/png')
            const file = await el.toFile('contract-sign.png')
            const jpegCanvas = el.toCanvas({ type: 'image/jpeg', pixelRatio: 1 })
            const jpegCorner = jpegCanvas.getContext('2d').getImageData(0, 0, 1, 1).data
            return {
                isEmpty: el.isEmpty(),
                fullW: fullCanvas.width,
                fullH: fullCanvas.height,
                trimW: trimmedCanvas.width,
                trimH: trimmedCanvas.height,
                dataUrl,
                blobSize: blob?.size ?? 0,
                blobType: blob?.type ?? '',
                fileName: file?.name ?? '',
                fileSize: file?.size ?? 0,
                jpegCorner: Array.from(jpegCorner),
            }
        })
        assert.equal(exported.isEmpty, false)
        assert.match(exported.dataUrl, /^data:image\/png;base64,/)
        assert.ok(exported.blobSize > 100)
        assert.equal(exported.blobType, 'image/png')
        assert.equal(exported.fileName, 'contract-sign.png')
        assert.ok(exported.fileSize > 100)
        assert.ok(exported.trimW < exported.fullW, 'Trimmed export must be narrower than full pad')
        assert.ok(exported.trimH < exported.fullH, 'Trimmed export must be shorter than full pad')
        assert.deepEqual(exported.jpegCorner, [255, 255, 255, 255])

        // 5. Undo stroke 2 -> single-point dot (stroke 1) MUST survive redraw!
        await page.locator('#sig-undo').click()
        const afterUndo = await page.evaluate(() => {
            const el = document.getElementById('sig-root')
            const c = el.toCanvas({ pixelRatio: 1 })
            const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
            let opaquePixels = 0
            for (let i = 3; i < data.length; i += 4) {
                if (data[i] > 100) opaquePixels += 1
            }
            return { isEmpty: el.isEmpty(), opaquePixels }
        })
        assert.equal(afterUndo.isEmpty, false)
        assert.ok(
            afterUndo.opaquePixels > 0,
            'Single-point dot must remain visible after undo redraw',
        )

        // 6. Redo restores stroke 2
        await page.locator('#sig-redo').click()
        const afterRedoPixels = await page.evaluate(() => {
            const el = document.getElementById('sig-root')
            const c = el.toCanvas({ pixelRatio: 1 })
            const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
            let opaquePixels = 0
            for (let i = 3; i < data.length; i += 4) {
                if (data[i] > 100) opaquePixels += 1
            }
            return opaquePixels
        })
        assert.ok(afterRedoPixels > afterUndo.opaquePixels)

        // 7. Resize container -> strokes stay visible and non-empty
        await page.evaluate(() => {
            document.getElementById('sig-root').style.width = '500px'
        })
        await page.waitForTimeout(80)
        const afterResize = await page.evaluate(() => {
            const el = document.getElementById('sig-root')
            const c = el.toCanvas({ pixelRatio: 1 })
            const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
            let opaquePixels = 0
            for (let i = 3; i < data.length; i += 4) {
                if (data[i] > 100) opaquePixels += 1
            }
            return { width: c.width, opaquePixels }
        })
        assert.ok(afterResize.width >= 490)
        assert.ok(afterResize.opaquePixels > 0)

        // 8. Clear empties canvas and returns null from export
        await page.locator('#sig-clear').click()
        assert.equal(
            await page.evaluate(() => document.getElementById('sig-root').toDataURL()),
            null,
        )

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Cropper accurately crops selected region, locks aspect ratio, handles rotate/flip/circle mask, and exports full-res images on demand', async () => {
    // 400x400 4-quadrant color SVG: TL=red, TR=green, BL=blue, BR=yellow
    const quadrantSvg =
        'data:image/svg+xml;utf8,' +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">' +
                '<rect x="0" y="0" width="200" height="200" fill="#ff0000"/>' +
                '<rect x="200" y="0" width="200" height="200" fill="#00ff00"/>' +
                '<rect x="0" y="200" width="200" height="200" fill="#0000ff"/>' +
                '<rect x="200" y="200" width="200" height="200" fill="#ffff00"/>' +
                '</svg>',
        )

    const session = await harness.open({
        body: `
            <div id="crop-root" x-data='uiCropper({ src: "${quadrantSvg}", aspectRatio: 1 })' data-slot="cropper" data-shape="rect" style="width: 320px;">
                <div id="crop-stage" x-ref="stage" data-slot="cropper-stage" style="height: 320px;"
                    x-on:pointerdown="onStagePointerDown($event)"
                    x-on:pointermove="onStagePointerMove($event)"
                    x-on:pointerup="onStagePointerUp($event)"
                    x-on:pointercancel="onStagePointerUp($event)"
                    x-on:wheel.prevent="onWheel($event)"
                >
                    <canvas x-ref="canvas" data-slot="cropper-canvas"></canvas>
                    <div id="crop-box" data-slot="cropper-box" x-show="loaded" x-bind:style="cropBoxStyle" tabindex="0" x-on:keydown="onKeydown($event)">
                        <span id="handle-nw" data-slot="cropper-handle" data-handle="nw"></span>
                        <span id="handle-se" data-slot="cropper-handle" data-handle="se"></span>
                    </div>
                </div>
                <div data-slot="cropper-toolbar">
                    <button id="crop-zoom-in" type="button" x-on:click="zoomIn()">+</button>
                    <button id="crop-rotate-r" type="button" x-on:click="rotateRight()">RotR</button>
                    <button id="crop-flip-x" type="button" x-on:click="flipHorizontal()">FlipX</button>
                    <button id="crop-reset" type="button" x-on:click="reset()">Reset</button>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        await page.waitForFunction(() => !document.getElementById('crop-root')?.isEmpty())

        // 1. Shrink crop box via SE handle so it fits inside one quadrant while preserving 1:1 aspect ratio
        const seBox = await page.locator('#handle-se').boundingBox()
        assert.ok(seBox)
        await page.mouse.move(seBox.x + seBox.width / 2, seBox.y + seBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(seBox.x - 140, seBox.y - 140, { steps: 6 })
        await page.mouse.up()

        // Drag crop box firmly into the top-left corner (RED quadrant)
        const cropBox = await page.locator('#crop-box').boundingBox()
        assert.ok(cropBox)
        assert.ok(
            Math.abs(cropBox.width - cropBox.height) <= 1.5,
            `Locked 1:1 aspect ratio must hold (got ${cropBox.width}x${cropBox.height})`,
        )
        await page.mouse.move(cropBox.x + cropBox.width / 2, cropBox.y + cropBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(cropBox.x - 100, cropBox.y - 100, { steps: 6 })
        await page.mouse.up()

        // 2. Verify top-left crop actually exports PURE RED pixels at native resolution (> stage CSS px)
        const redCrop = await page.evaluate(async () => {
            const el = document.getElementById('crop-root')
            const c = el.toCanvas()
            const ctx = c.getContext('2d')
            const center = ctx.getImageData(
                Math.floor(c.width / 2),
                Math.floor(c.height / 2),
                1,
                1,
            ).data
            const resized = el.toCanvas({ width: 128, height: 128 })
            const circle = el.toCanvas({
                width: 100,
                height: 100,
                shape: 'circle',
                type: 'image/png',
            })
            const circleCorner = circle.getContext('2d').getImageData(0, 0, 1, 1).data
            const circleCenter = circle.getContext('2d').getImageData(50, 50, 1, 1).data
            const dataUrl = el.toDataURL('image/png')
            const blob = await el.toBlob('image/webp', 0.9)
            const file = await el.toFile('avatar.png')
            const meta = el.getCropData()
            return {
                width: c.width,
                height: c.height,
                center: Array.from(center),
                resizedW: resized.width,
                resizedH: resized.height,
                circleCorner: Array.from(circleCorner),
                circleCenter: Array.from(circleCenter),
                dataUrl,
                blobSize: blob?.size ?? 0,
                fileName: file?.name ?? '',
                fileSize: file?.size ?? 0,
                meta,
            }
        })

        // Pure red: R > 240, G < 15, B < 15
        assert.ok(
            redCrop.center[0] > 240 && redCrop.center[1] < 15 && redCrop.center[2] < 15,
            `Expected RED crop, got ${redCrop.center}`,
        )
        assert.ok(Math.abs(redCrop.width - redCrop.height) <= 2)
        assert.equal(redCrop.resizedW, 128)
        assert.equal(redCrop.resizedH, 128)
        assert.equal(redCrop.circleCorner[3], 0, 'Circle PNG corner must be transparent')
        assert.ok(redCrop.circleCenter[0] > 240 && redCrop.circleCenter[3] === 255)
        assert.match(redCrop.dataUrl, /^data:image\/png;base64,/)
        assert.ok(redCrop.blobSize > 50)
        assert.equal(redCrop.fileName, 'avatar.png')
        assert.ok(redCrop.fileSize > 50)
        assert.equal(redCrop.meta.naturalWidth, 400)
        assert.equal(redCrop.meta.naturalHeight, 400)

        // 3. Flip horizontally -> top-left quadrant is now GREEN (#00ff00)!
        await page.locator('#crop-flip-x').click()
        const greenCrop = await page.evaluate(() => {
            const c = document.getElementById('crop-root').toCanvas({ width: 64, height: 64 })
            return Array.from(c.getContext('2d').getImageData(32, 32, 1, 1).data)
        })
        assert.ok(
            greenCrop[0] < 15 && greenCrop[1] > 240 && greenCrop[2] < 15,
            `Expected GREEN after flipHorizontal, got ${greenCrop}`,
        )

        // 4. Flip back, rotate 90° CW -> top-left quadrant is now BLUE (#0000ff) (BL rotated 90° CW -> TL)!
        await page.locator('#crop-flip-x').click()
        await page.locator('#crop-rotate-r').click()
        const blueCrop = await page.evaluate(() => {
            const c = document.getElementById('crop-root').toCanvas({ width: 64, height: 64 })
            return Array.from(c.getContext('2d').getImageData(32, 32, 1, 1).data)
        })
        assert.ok(
            blueCrop[0] < 15 && blueCrop[1] < 15 && blueCrop[2] > 240,
            `Expected BLUE after rotateRight, got ${blueCrop}`,
        )

        // 5. Clear returns empty state and null exports
        const cleared = await page.evaluate(() => {
            const el = document.getElementById('crop-root')
            el.clear()
            return { isEmpty: el.isEmpty(), dataUrl: el.toDataURL() }
        })
        assert.equal(cleared.isEmpty, true)
        assert.equal(cleared.dataUrl, null)

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('MessageScroller centers jump control, highlights unread messages, and scrolls smoothly to bottom', async () => {
    const items = Array.from(
        { length: 20 },
        (_, i) => `<div style="padding:12px;">Message ${i + 1}</div>`,
    ).join('')
    const session = await harness.open({
        body: `
            <div id="ms" data-slot="message-scroller" x-data="uiMessageScroller({ autoScroll: true, threshold: 48 })" style="width: 420px; height: 260px; border: 1px solid #ccc;">
                <div id="ms-view" x-ref="viewport" x-on:scroll.passive="onScroll()" x-on:wheel.passive="onUserInterrupt()" data-slot="message-scroller-viewport">
                    ${items}
                </div>
                <div id="ms-jump" data-slot="message-scroller-jump" x-bind:data-visible="atBottom ? 'false' : 'true'">
                    <button id="ms-btn" type="button" data-slot="message-scroller-jump-button" x-bind:data-unread="hasNew ? '' : null" x-on:click="scrollToBottom('smooth')">
                        <span data-slot="message-scroller-jump-dot" x-show="hasNew" x-cloak></span>
                        <span id="ms-lbl" data-slot="message-scroller-jump-label" x-show="hasNew" x-cloak>New messages</span>
                        <span>↓</span>
                    </button>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.waitForFunction(
            () => document.getElementById('ms-jump').getAttribute('data-visible') === 'false',
        )

        // Scroll up -> centered jump button becomes visible
        await page.evaluate(() => {
            const v = document.getElementById('ms-view')
            v.scrollTop = 0
            v.dispatchEvent(new Event('scroll'))
        })
        await page.waitForFunction(
            () => document.getElementById('ms-jump').getAttribute('data-visible') === 'true',
        )

        const geometry = await page.evaluate(() => {
            const root = document.getElementById('ms').getBoundingClientRect()
            const btn = document.getElementById('ms-btn').getBoundingClientRect()
            return {
                rootCenter: root.left + root.width / 2,
                btnCenter: btn.left + btn.width / 2,
            }
        })
        assert.ok(
            Math.abs(geometry.rootCenter - geometry.btnCenter) <= 2,
            `Expected centered button (rootCenter=${geometry.rootCenter}, btnCenter=${geometry.btnCenter})`,
        )

        // Append new message while scrolled up -> unread pill activates
        await page.evaluate(() => {
            const el = document.createElement('div')
            el.style.padding = '12px'
            el.textContent = 'Incoming message'
            document.getElementById('ms-view').appendChild(el)
        })
        await page.waitForFunction(() =>
            document.getElementById('ms-btn').hasAttribute('data-unread'),
        )

        // Click jump button -> smoothly scrolls to bottom and hides without flicker
        await page.click('#ms-btn')
        await page.waitForFunction(() => {
            const v = document.getElementById('ms-view')
            return v.scrollHeight - v.scrollTop - v.clientHeight <= 48
        })
        assert.equal(await page.getAttribute('#ms-jump', 'data-visible'), 'false')
        assert.equal(
            await page.evaluate(() =>
                document.getElementById('ms-btn').hasAttribute('data-unread'),
            ),
            false,
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('CodeBlock separates header chrome from code canvas in light and dark modes, and Trace matches shadcn layout', async () => {
    for (const mode of ['light', 'dark']) {
        const session = await harness.open({
            htmlClass: mode === 'dark' ? 'dark' : '',
            body: `
                <div style="width: 480px; padding: 24px; display: flex; flex-direction: column; gap: 20px;">
                    <div id="cb" x-data="uiCodeBlock()" data-slot="code-block">
                        <div id="cb-header" data-slot="code-block-header">
                            <div data-slot="code-block-heading">
                                <span data-slot="code-block-title">routes/web.php</span>
                                <span data-slot="code-block-language">php</span>
                            </div>
                            <div data-slot="code-block-actions">
                                <button id="cb-copy" type="button" data-slot="code-block-copy" x-on:click="copy()" x-bind:data-copied="copied ? '' : null">Copy</button>
                            </div>
                        </div>
                        <div id="cb-body" data-slot="code-block-body">
                            <pre data-slot="code-block-pre"><code x-ref="code">Route::get('/', fn () => 'ok');</code></pre>
                        </div>
                    </div>

                    <div data-slot="trace">
                        <div data-slot="trace-collapsible" x-data="uiDisclosure({ open: false })">
                            <button id="tr-trigger" type="button" data-slot="trace-collapsible-trigger" x-on:click="toggle()" x-bind:aria-expanded="String(open)">
                                <span data-slot="trace-line" data-state="running">
                                    <span data-slot="trace-icon"><svg viewBox="0 0 16 16"></svg></span>
                                    <span data-slot="trace-title">Searching docs</span>
                                    <span data-slot="trace-description">12ms</span>
                                </span>
                                <span id="tr-chev" data-slot="trace-chevron"><svg viewBox="0 0 16 16"></svg></span>
                            </button>
                            <div id="tr-content" data-slot="trace-collapsible-content" x-show="open" x-collapse x-cloak>
                                <div id="tr-inner" data-slot="trace-collapsible-inner">Found 3 files</div>
                            </div>
                        </div>
                    </div>
                </div>
            `,
        })

        try {
            const { page } = session
            const styles = await page.evaluate(() => {
                const header = getComputedStyle(document.getElementById('cb-header'))
                const body = getComputedStyle(document.getElementById('cb-body'))
                const cbWidth = document.getElementById('cb').getBoundingClientRect().width
                const trWidth = document.getElementById('tr-trigger').getBoundingClientRect().width
                return {
                    headerBg: header.backgroundColor,
                    headerBorder: header.borderBottomWidth,
                    bodyBg: body.backgroundColor,
                    cbWidth,
                    trWidth,
                }
            })

            assert.notEqual(
                styles.headerBg,
                styles.bodyBg,
                `${mode} CodeBlock header bg (${styles.headerBg}) must differ from body bg (${styles.bodyBg})`,
            )
            assert.equal(styles.headerBorder, '1px')
            assert.ok(
                styles.trWidth < styles.cbWidth,
                'Trace trigger must be w-fit rather than full width',
            )

            await page.click('#tr-trigger')
            assert.equal(await page.getAttribute('#tr-trigger', 'aria-expanded'), 'true')
            await page.waitForTimeout(220)
            const chevTransform = await page.evaluate(
                () => getComputedStyle(document.getElementById('tr-chev')).transform,
            )
            assert.notEqual(chevTransform, 'none')

            assert.deepEqual(session.errors, [])
        } finally {
            await session.close()
        }
    }
})

test('Message actions subcomponent aligns flush with the message bubble edge for both assistant and user roles with avatars', async () => {
    const session = await harness.open({
        body: `
            <div style="width: 520px; padding: 24px; display: flex; flex-direction: column; gap: 20px;">
                <article id="msg-assistant" data-slot="message" data-role="assistant">
                    <div data-slot="bubble" data-placement="start" data-variant="default">
                        <div id="a-avatar" data-slot="bubble-avatar">
                            <span data-slot="avatar" data-size="sm"><span data-slot="avatar-fallback">AI</span></span>
                        </div>
                        <div data-slot="bubble-body">
                            <div data-slot="bubble-header"><div data-slot="message-meta"><span data-slot="message-author">Copilot</span><time>14:10</time></div></div>
                            <div id="a-content" data-slot="bubble-content">Top-layer popovers align cleanly with fixed positioning.</div>
                            <div data-slot="bubble-footer">
                                <div id="a-actions" data-slot="message-actions" role="toolbar">
                                    <button type="button" data-slot="message-action">Copy</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </article>

                <article id="msg-user" data-slot="message" data-role="user">
                    <div data-slot="bubble" data-placement="end" data-variant="default">
                        <div id="u-avatar" data-slot="bubble-avatar">
                            <span data-slot="avatar" data-size="sm"><span data-slot="avatar-fallback">DV</span></span>
                        </div>
                        <div data-slot="bubble-body">
                            <div data-slot="bubble-header"><div data-slot="message-meta"><span data-slot="message-author">Developer</span><time>14:10</time></div></div>
                            <div id="u-content" data-slot="bubble-content">Why use x-anchor.*.fixed?</div>
                            <div data-slot="bubble-footer">
                                <div id="u-actions" data-slot="message-actions" role="toolbar">
                                    <button type="button" data-slot="message-action">Copy</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </article>
            </div>
        `,
    })

    try {
        const { page } = session
        const rects = await page.evaluate(() => ({
            aAvatar: document.getElementById('a-avatar').getBoundingClientRect(),
            aContent: document.getElementById('a-content').getBoundingClientRect(),
            aActions: document.getElementById('a-actions').getBoundingClientRect(),
            uAvatar: document.getElementById('u-avatar').getBoundingClientRect(),
            uContent: document.getElementById('u-content').getBoundingClientRect(),
            uActions: document.getElementById('u-actions').getBoundingClientRect(),
        }))

        assert.ok(
            Math.abs(rects.aContent.left - rects.aActions.left) <= 1,
            `Assistant actions left (${rects.aActions.left}) must align with bubble left (${rects.aContent.left})`,
        )
        assert.ok(
            rects.aActions.left > rects.aAvatar.right,
            'Assistant actions must not sit under the avatar',
        )
        assert.ok(
            Math.abs(rects.uContent.right - rects.uActions.right) <= 1,
            `User actions right (${rects.uActions.right}) must align with bubble right (${rects.uContent.right})`,
        )
        assert.ok(
            rects.uActions.right < rects.uAvatar.left,
            'User actions must not sit under the avatar',
        )

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('MediaPreview and Tour do not hijack browser modifier shortcuts or text input arrow keys', async () => {
    const session = await harness.open({
        body: `
            <div style="padding: 24px;">
                <div id="mp-mod" x-data="uiMediaPreview({ count: 1 })" data-slot="media-preview">
                    <dialog x-ref="panel" data-slot="media-preview-dialog">
                        <div x-ref="stage" data-slot="media-preview-stage">
                            <img data-slot="media-preview-media" data-media-type="image" data-media-index="0" src="/sample.png" alt="Sample" />
                        </div>
                    </dialog>
                </div>

                <input id="tour-input" type="text" value="abc" />
                <div id="tour-mod" x-data="uiTour({ open: true })" data-slot="tour">
                    <div data-slot="tour-steps">
                        <div data-slot="tour-step" data-title="S1"></div>
                        <div data-slot="tour-step" data-title="S2"></div>
                    </div>
                    <div x-ref="card" data-slot="tour-card" x-show="open"></div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        const result = await page.evaluate(() => {
            const mp = window.Alpine.$data(document.getElementById('mp-mod'))
            mp.openAt(0)
            const evCtrlR = new KeyboardEvent('keydown', {
                key: 'r',
                ctrlKey: true,
                cancelable: true,
            })
            window.dispatchEvent(evCtrlR)
            const rotAfterCtrlR = mp.rotation
            mp.close()

            const input = document.getElementById('tour-input')
            input.focus()
            const evArrow = new KeyboardEvent('keydown', {
                key: 'ArrowRight',
                bubbles: true,
                cancelable: true,
            })
            input.dispatchEvent(evArrow)
            const tourIndex = window.Alpine.$data(document.getElementById('tour-mod')).index

            return {
                ctrlRPrevented: evCtrlR.defaultPrevented,
                rotAfterCtrlR,
                arrowPrevented: evArrow.defaultPrevented,
                tourIndex,
            }
        })

        assert.equal(result.ctrlRPrevented, false)
        assert.equal(result.rotAfterCtrlR, 0)
        assert.equal(result.arrowPrevented, false)
        assert.equal(result.tourIndex, 0)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
