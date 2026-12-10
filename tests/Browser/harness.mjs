import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { compile } from '@tailwindcss/node'
import { chromium } from 'playwright'

const root = resolve(import.meta.dirname, '../..')
const FIXTURE_PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
)

export async function createBrowserHarness() {
    const livewireJs = readFileSync(
        resolve(root, 'vendor/livewire/livewire/dist/livewire.esm.js'),
        'utf8',
    )
    const uiJs = readFileSync(resolve(root, 'dist/ui.js'), 'utf8')
    const editorJsPath = resolve(root, 'dist/editor.js')
    const editorCssPath = resolve(root, 'dist/editor.css')

    let currentHtml = ''
    let currentCss = ''

    const server = createServer((req, res) => {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1')
        if (url.pathname === '/livewire.esm.js') {
            res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' })
            res.end(livewireJs)
            return
        }
        if (url.pathname === '/ui.js') {
            res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' })
            res.end(uiJs)
            return
        }
        if (url.pathname === '/editor.js' && existsSync(editorJsPath)) {
            res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' })
            res.end(readFileSync(editorJsPath, 'utf8'))
            return
        }
        if (url.pathname === '/editor.css' && existsSync(editorCssPath)) {
            res.writeHead(200, { 'content-type': 'text/css; charset=utf-8' })
            res.end(readFileSync(editorCssPath, 'utf8'))
            return
        }
        if (
            (url.pathname.startsWith('/editor/') || url.pathname.startsWith('/chunks/')) &&
            url.pathname.endsWith('.js') &&
            !url.pathname.includes('..')
        ) {
            const chunkPath = resolve(root, 'dist', url.pathname.slice(1))
            if (existsSync(chunkPath)) {
                res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' })
                res.end(readFileSync(chunkPath, 'utf8'))
                return
            }
        }
        if (url.pathname.endsWith('.png')) {
            res.writeHead(200, { 'content-type': 'image/png' })
            res.end(FIXTURE_PNG)
            return
        }
        if (url.pathname.endsWith('.mp4')) {
            res.writeHead(200, { 'content-type': 'video/mp4' })
            res.end()
            return
        }
        if (url.pathname === '/styles.css') {
            res.writeHead(200, { 'content-type': 'text/css; charset=utf-8' })
            res.end(currentCss)
            return
        }
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
        res.end(currentHtml)
    })

    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    const { port } = server.address()
    const baseUrl = `http://127.0.0.1:${port}`
    const browser = await chromium.launch()

    return {
        async open({
            body,
            extraCss = '',
            candidates = [],
            htmlClass = '',
            lang = 'en',
            loadEditor = false,
            initScript = null,
        }) {
            const hostCss = `
                @import "tailwindcss";
                @custom-variant dark (&:where(.dark, .dark *));
                @import "./dist/ui.css";
                ${extraCss}
            `
            const compiler = await compile(hostCss, {
                base: root,
                onDependency() {},
            })
            currentCss = compiler.build(candidates)
            const editorTags = loadEditor
                ? `
    <link rel="stylesheet" href="/editor.css" />
    <script type="module" src="/editor.js"></script>`
                : ''
            const lazyChunkTags = [
                ['uiCropper', '/chunks/cropper.js'],
                ['uiSignature', '/chunks/signature.js'],
                ['uiTour', '/chunks/tour.js'],
            ]
                .filter(([name]) => body.includes(name))
                .map(([, src]) => `\n    <script type="module" src="${src}"></script>`)
                .join('')
            currentHtml = `<!doctype html>
<html lang="${lang}" class="${htmlClass}">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="stylesheet" href="/styles.css" />${editorTags}${lazyChunkTags}
    <script type="module" src="/ui.js"></script>
    <script type="module">
        import '/livewire.esm.js'
        document.addEventListener(
            'livewire:initialized',
            () => {
                window.__uiReady = true
            },
            { once: true },
        )
    </script>
</head>
<body>
    ${body}
</body>
</html>`

            const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
            const page = await context.newPage()
            if (initScript) {
                await page.addInitScript(initScript)
            }
            const errors = []
            page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
            page.on('console', (msg) => {
                if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
            })

            await page.goto(baseUrl, { waitUntil: 'networkidle' })
            await page.waitForFunction(() => window.__uiReady === true)

            return {
                page,
                errors,
                async close() {
                    await context.close()
                },
            }
        },
        async dispose() {
            await browser.close()
            await new Promise((resolveClose) => server.close(resolveClose))
        },
    }
}
