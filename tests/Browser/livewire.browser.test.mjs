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

test('Real Laravel 13 + Livewire 4 E2E: wire:model.live, wire:model.live.blur, Morph disabled unlock, dynamic @assets chunk, and wire:navigate scroll-lock release', async () => {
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

        // 4. Dynamic @assets lazy chunk loading for <x-ui::tour> (chunks/tour.js served by UiAssets)
        assert.equal(
            await page.evaluate(() => Boolean(window.__esoboyUi?.pending?.has('uiTour'))),
            false,
        )
        const tourChunkPromise = page.waitForResponse(
            (res) => res.url().includes('/chunks/tour.js') && res.status() === 200,
        )
        await page.locator('#lw-reveal-tour').click()
        await tourChunkPromise
        await page.waitForFunction(
            () =>
                Boolean(window.__esoboyUi?.pending?.has('uiTour')) &&
                document
                    .querySelector('#lw-tour [data-slot="tour-title"]')
                    ?.textContent?.includes('Welcome Step'),
        )

        // Close tour before opening dialog
        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.querySelector('#lw-tour [data-slot="tour-card"]')?.offsetParent,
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

        assert.deepEqual(errors, [])
        await context.close()
    } finally {
        await browser.close()
        serverProc.kill()
        rmSync(tempDir, { recursive: true, force: true })
    }
})
