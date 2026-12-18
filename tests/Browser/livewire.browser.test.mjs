import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { compile } from '@tailwindcss/node'
import { chromium } from 'playwright'

const root = resolve(import.meta.dirname, '../..')

function resolvePhpBinary() {
    return execFileSync('php', [], {
        input: '<?php echo PHP_BINARY;',
        encoding: 'utf8',
        shell: process.platform === 'win32',
    }).trim()
}

function getFreePort() {
    return new Promise((resolvePort, reject) => {
        const srv = createServer()
        srv.listen(0, '127.0.0.1', () => {
            const addr = srv.address()
            srv.close(() => resolvePort(addr.port))
        })
        srv.on('error', reject)
    })
}

async function waitForHealth(url, timeoutMs = 10000) {
    const start = Date.now()
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(url)
            if (res.ok) return
        } catch {}
        await new Promise((r) => setTimeout(r, 100))
    }
    throw new Error(`Timed out waiting for Livewire E2E server at ${url}`)
}

test('Real Laravel 13 + Livewire 4 E2E: wire:model.live, wire:model.live.blur, Morph disabled unlock, dynamic @assets chunk, and wire:navigate scroll-lock release', async (t) => {
    const tempDir = mkdtempSync(join(tmpdir(), 'esoboy-ui-lw-e2e-'))
    const cssFile = join(tempDir, 'ui.css')
    const viewsDir = join(tempDir, 'views')
    const sessionsDir = join(tempDir, 'sessions')

    const compiler = await compile(
        `@import "tailwindcss";\n@custom-variant dark (&:where(.dark, .dark *));\n${readFileSync(resolve(root, 'dist/ui.css'), 'utf8')}`,
        { base: root, onDependency() {} },
    )
    writeFileSync(cssFile, compiler.build([]), 'utf8')

    const port = await getFreePort()
    const baseUrl = `http://127.0.0.1:${port}`
    const phpBinary = resolvePhpBinary()
    const router = resolve(root, 'tests/Browser/fixtures/livewire-server.php')

    const serverProc = spawn(phpBinary, ['-S', `127.0.0.1:${port}`, router], {
        cwd: root,
        env: {
            ...process.env,
            ESOBOY_E2E_CSS: cssFile,
            ESOBOY_E2E_VIEWS: viewsDir,
            ESOBOY_E2E_SESSIONS: sessionsDir,
        },
        stdio: 'ignore',
    })

    const browser = await chromium.launch()

    try {
        await waitForHealth(`${baseUrl}/_e2e/health`)

        const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
        page.on('console', (msg) => {
            if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
        })

        await page.goto(`${baseUrl}/playground`, { waitUntil: 'networkidle' })
        await page.waitForFunction(() => Boolean(window.Livewire && window.Alpine))

        // 1. wire:model.live on Select & RadioGroup
        assert.equal(await page.locator('#lw-role-out').textContent(), 'viewer')
        await page.locator('#wrap-select [data-slot="select-trigger"]').click()
        await page.locator('#wrap-select [data-slot="select-option"][data-value="admin"]').click()
        await page.waitForFunction(
            () => document.getElementById('lw-role-out')?.textContent?.trim() === 'admin',
        )

        assert.equal(await page.locator('#lw-plan-out').textContent(), 'free')
        await page.locator('#lw-plan-pro').click()
        await page.waitForFunction(
            () => document.getElementById('lw-plan-out')?.textContent?.trim() === 'pro',
        )

        // 2. wire:model.live.blur on composite Slider (does not commit until composite root blurs)
        assert.equal(await page.locator('#lw-volume-out').textContent(), '30')
        const thumb = page.locator('#wrap-slider [data-slot="slider-thumb"]').first()
        await thumb.focus()
        await page.keyboard.press('ArrowRight')
        await page.keyboard.press('ArrowRight')
        assert.equal(await thumb.getAttribute('aria-valuenow'), '50')
        await page.waitForTimeout(250)
        assert.equal(await page.locator('#lw-volume-out').textContent(), '30')

        await page.locator('#blur-target').focus()
        await page.waitForFunction(
            () => document.getElementById('lw-volume-out')?.textContent?.trim() === '50',
        )

        // 3. Livewire Morph disabled: true -> false unlocks interactive Select
        await page.locator('#wrap-locked [data-slot="select-trigger"]').click({ force: true })
        await page.waitForTimeout(100)
        assert.equal(
            await page.evaluate(() =>
                document
                    .querySelector('#wrap-locked [data-slot="select-content"]')
                    .matches(':popover-open'),
            ),
            false,
        )

        await page.locator('#lw-unlock-btn').click()
        await page.waitForFunction(
            () =>
                !document
                    .querySelector('#wrap-locked [data-slot="select"]')
                    ?.hasAttribute('data-disabled'),
        )
        await page.locator('#wrap-locked [data-slot="select-trigger"]').click()
        await page.waitForFunction(() =>
            document
                .querySelector('#wrap-locked [data-slot="select-content"]')
                .matches(':popover-open'),
        )
        await page.locator('#wrap-locked [data-slot="select-option"][data-value="jp"]').click()
        await page.waitForFunction(
            () => document.getElementById('lw-country-out')?.textContent?.trim() === 'jp',
        )

        // 4. Dynamic @assets lazy chunk loading for <x-ui::signature> (chunks/signature.js served by UiAssets)
        assert.equal(
            await page.evaluate(() => Boolean(window.__esoboyUi?.pending?.has('uiSignature'))),
            false,
        )
        const sigChunkPromise = page.waitForResponse(
            (res) => res.url().includes('/chunks/signature.js') && res.status() === 200,
        )
        await page.locator('#lw-reveal-signature').click()
        await sigChunkPromise
        await page.waitForFunction(
            () =>
                Boolean(window.__esoboyUi?.pending?.has('uiSignature')) &&
                Boolean(document.querySelector('#lw-signature [data-slot="signature-canvas"]')),
        )

        // 5. wire:navigate round-trip releases native CSS modal scroll lock cleanly
        await page.locator('#lw-open-dialog').click()
        await page.waitForFunction(() =>
            Boolean(document.getElementById('lw-dialog-content')?.open),
        )
        assert.equal(
            await page.evaluate(() => getComputedStyle(document.documentElement).overflow),
            'hidden',
        )

        await page.locator('#lw-nav-two').click()
        await page.waitForSelector('#page-two-title')
        assert.notEqual(
            await page.evaluate(() => getComputedStyle(document.documentElement).overflow),
            'hidden',
        )

        await page.locator('#lw-nav-back').click()
        await page.waitForSelector('#lw-role-out')

        await page.goto(baseUrl + '/selection', { waitUntil: 'networkidle' })
        await t.test(
            'selection survives same-length updates, option Morph and pagination',
            async () => {
                const tree = page.locator('[data-slot=tree]')
                const parent = tree.locator('div[data-node-id="0"] input')
                const header = page.locator('th[data-column-select] input')
                const source = page.locator('[data-pane=source]')
                const target = page.locator('[data-pane=target]')
                assert.equal(await parent.evaluate((el) => el.indeterminate), true)
                assert.equal(await tree.locator('div[data-node-id="1"] input').isChecked(), true)
                assert.equal(await header.evaluate((el) => el.indeterminate), true)

                await page.locator('#replace').click()
                await page.locator('[data-selectable-key="9"] input:checked').waitFor()
                assert.equal(await page.locator('#picked').textContent(), '2')
                for (const slot of ['tree', 'tree-select']) {
                    const root = page.locator('[data-slot=' + slot + ']')
                    assert.equal(
                        await root.locator('div[data-node-id="1"] input').isChecked(),
                        false,
                    )
                    assert.equal(
                        await root.locator('li[data-node-id="2"]').getAttribute('aria-selected'),
                        'true',
                    )
                }
                for (const slot of ['select-option', 'combobox-option']) {
                    const options = page.locator('[data-slot=' + slot + ']')
                    assert.deepEqual(
                        await options.evaluateAll((els) =>
                            els
                                .filter((el) => el.ariaSelected === 'true')
                                .map((el) => el.dataset.value),
                        ),
                        ['2'],
                    )
                }
                assert.equal(await target.locator('[data-value="2"]').isVisible(), true)
                await source.locator('[x-ref=sourceSearch]').fill('NEW')
                assert.equal(
                    await source.locator('[data-slot=transfer-count]').textContent(),
                    '0/2',
                )
                await source.locator('[data-slot=transfer-header] input').click()
                assert.equal(await source.locator('[data-value="1"] input').isChecked(), true)
                assert.equal(await source.locator('[data-value="3"] input').isChecked(), false)
                await page.locator('[data-transfer-right]').click()
                await page.locator('#save').click()
                await page.waitForFunction(
                    () => document.querySelector('#picked').textContent === '2,1',
                )
                await parent.click()
                assert.equal(await tree.locator('div[data-node-id="3"] input').isChecked(), false)
                assert.equal(await tree.locator('div[data-node-id="4"] input').isChecked(), true)
                assert.equal(await parent.evaluate((el) => el.indeterminate), false)
                await header.click()
                await page.waitForFunction(
                    () => document.querySelector('#rows').textContent === '1,9,10',
                )
                assert.equal(await page.locator('#picked').textContent(), '2,1,0,4')
                assert.equal(await header.isChecked(), true)
            },
        )
        await t.test(
            'calendar reuses the grid and preserves date, bounds, range and focus',
            async () => {
                const days = page.locator('[role=gridcell]')
                const before = await days.elementHandles()
                assert.equal(before.length, 42)
                await page.locator('[data-iso="2024-01-31"]').focus()
                for (const [key, iso] of [
                    ['ArrowLeft', '2024-01-31'],
                    ['PageDown', '2024-02-29'],
                    ['ArrowRight', '2024-03-01'],
                    ['PageUp', '2024-02-01'],
                    ['ArrowLeft', '2024-01-31'],
                    ['ArrowRight', '2024-02-01'],
                    ['PageDown', '2024-03-01'],
                    ['ArrowRight', '2024-03-01'],
                    ['ArrowLeft', '2024-02-29'],
                ]) {
                    await page.keyboard.press(key)
                    await page.locator('[data-iso="' + iso + '"]:focus').waitFor()
                    assert.equal(await page.locator('[role=gridcell][tabindex="0"]').count(), 1)
                }
                assert.equal(
                    await page.evaluate((els) => els.every((el) => el.isConnected), before),
                    true,
                )
                await page.keyboard.press('Enter')
                await page.locator('[data-iso="2024-02-01"][data-in-range]').waitFor()
                await page.locator('#leave').click()
                await page.waitForSelector('#page-two-title')
                await page.goBack()
                await page.locator('[data-slot=tree] div[data-node-id="1"] input:checked').waitFor()
            },
        )

        assert.deepEqual(errors, [])
        await context.close()
    } finally {
        await browser.close()
        serverProc.kill()
        rmSync(tempDir, { recursive: true, force: true })
    }
})
