import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import { createBrowserHarness } from './harness.mjs'

let harness

before(async () => {
    harness = await createBrowserHarness()
})

after(async () => {
    await harness.dispose()
})

test('Editor: zero-React Tiptap core renders cleanly, supports HTML & Markdown I/O, Strategy A lossless hybrid Markdown, and output-matched source view', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto;">
                <esoboy-editor
                    id="md-editor"
                    input-type="markdown"
                    output-type="markdown"
                    initial-value="# 标题一&#10;&#10;普通段落包含 **加粗** 和 \`代码\`。"
                ></esoboy-editor>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('esoboy-editor .editor-document')

        // Verify initial Markdown parsed into rich DOM and serialized back cleanly as Markdown
        const initial = await page.evaluate(() => {
            const ed = document.getElementById('md-editor')
            return {
                html: ed.getHTML(),
                md: ed.getMarkdown(),
                value: ed.value,
                sourceBtnLabel: ed
                    .querySelector('[data-command="source"]')
                    ?.getAttribute('aria-label'),
            }
        })

        assert.match(initial.html, /<h1[^>]*>标题一<\/h1>/)
        assert.match(initial.html, /<strong>加粗<\/strong>/)
        assert.match(initial.md, /^# 标题一/m)
        assert.match(initial.md, /\*\*加粗\*\*/)
        assert.equal(initial.value, initial.md)
        assert.equal(initial.sourceBtnLabel, 'Markdown 源码')

        // Insert a rich-only Video attachment via 2D array API and verify Strategy A hybrid Markdown
        const hybrid = await page.evaluate(() => {
            const ed = document.getElementById('md-editor')
            ed.insertMedia([
                {
                    id: 901,
                    name: 'demo.mp4',
                    url: `${location.origin}/demo.mp4`,
                    title: '演示视频',
                    size: 1048576,
                    ext: 'mp4',
                },
            ])
            return {
                md: ed.getMarkdown(),
                html: ed.getHTML(),
            }
        })

        assert.match(hybrid.md, /^# 标题一/m)
        assert.match(hybrid.md, /<video[^>]*data-file-id="901"/)
        assert.match(hybrid.html, /data-file-id="901"/)

        // Toggle Source View (matches output-type="markdown") and edit Markdown source
        await page.click('#md-editor [data-command="source"]')
        const sourceBox = page.locator('#md-editor .editor-source-input')
        await sourceBox.waitFor({ state: 'visible' })
        assert.equal(await sourceBox.getAttribute('aria-label'), 'Markdown 源码')

        await sourceBox.fill('## 修改后的二级标题\n\n- 列表项一\n- 列表项二')
        await page.click('#md-editor [data-command="exitSource"]')

        const afterSource = await page.evaluate(() => {
            const ed = document.getElementById('md-editor')
            return { html: ed.getHTML(), md: ed.getMarkdown() }
        })
        assert.match(afterSource.html, /<h2[^>]*>修改后的二级标题<\/h2>/)
        assert.match(afterSource.html, /<ul>/)
        assert.match(afterSource.md, /^## 修改后的二级标题/m)

        // Switching output-type to html switches source view label to HTML 源码
        await page.evaluate(() => {
            document.getElementById('md-editor').setAttribute('output-type', 'html')
        })
        const htmlSourceLabel = await page
            .locator('#md-editor [data-command="source"]')
            .getAttribute('aria-label')
        assert.equal(htmlSourceLabel, 'HTML 源码')

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Clear Styles popover clears styles only when unchecked, and clears ALL styles + block formatting when checked', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto;">
                <esoboy-editor
                    id="clear-editor"
                    input-type="html"
                    output-type="html"
                    initial-value="<h2 style=&quot;text-align: center&quot;><span style=&quot;color: #dc2626&quot;><strong>重要标题</strong></span></h2>"
                ></esoboy-editor>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#clear-editor .editor-document h2')

        // Focus inside heading
        await page.click('#clear-editor .editor-document h2')

        // 1. Open clear styles popover with checkbox UNCHECKED -> clears inline styles & alignment, keeps <h2>
        await page.click('#clear-editor [data-command="clearStyles"]')
        const checkbox = page.locator('#clear-editor [data-clear-format-checkbox]')
        await checkbox.waitFor({ state: 'visible' })
        assert.equal(await checkbox.isChecked(), false)
        await page.click('#clear-editor [data-clear-confirm]')

        const stylesOnlyHtml = await page.evaluate(() =>
            document.getElementById('clear-editor').getHTML(),
        )
        assert.match(
            stylesOnlyHtml,
            /<h2[^>]*>重要标题<\/h2>/,
            'Heading structure must be preserved when unchecked',
        )
        assert.equal(
            /<strong>|color:|text-align/.test(stylesOnlyHtml),
            false,
            'Inline styles & alignment must be cleared',
        )

        // 2. Re-apply heading + bold + color + blockquote, select all, then CHECK "同时清除格式"
        await page.evaluate(() => {
            const ed = document.getElementById('clear-editor')
            ed.value =
                '<h2 style="text-align: right"><span style="color: #2563eb"><em><strong>完整重置</strong></em></span></h2><blockquote><p><strong>引用内容</strong></p></blockquote>'
            ed.editor.commands.selectAll()
        })
        await page.click('#clear-editor [data-command="clearStyles"]')
        await page.locator('#clear-editor [data-clear-format-checkbox]').check()
        await page.click('#clear-editor [data-clear-confirm]')

        const fullClearHtml = await page.evaluate(() =>
            document.getElementById('clear-editor').getHTML(),
        )
        assert.equal(
            fullClearHtml,
            '<p>完整重置</p><p>引用内容</p>',
            'Checking clearBlockFormat must clear ALL styles and block formats',
        )

        // 3. Clearing styles removes ALL style attributes across inline text styles, lists, and resized tables
        await page.evaluate(() => {
            const ed = document.getElementById('clear-editor')
            ed.value =
                '<p style="text-align: center"><span style="color: #dc2626; font-size: 20px; background-color: #fef08a">样式段落</span></p><ol style="list-style-type: upper-roman"><li><p>条目一</p></li></ol><table style="min-width: 480px"><colgroup><col style="width: 240px"><col style="width: 240px"></colgroup><tbody><tr><td colwidth="240"><p>A</p></td><td colwidth="240"><p>B</p></td></tr></tbody></table>'
            ed.editor.commands.selectAll()
            ed.clearStyles(false)
        })
        const cleanedHtml = await page.evaluate(() =>
            document.getElementById('clear-editor').getHTML(),
        )
        assert.equal(
            /\bstyle\s*=/.test(cleanedHtml),
            false,
            `Clear styles must strip ALL style attributes, got: ${cleanedHtml}`,
        )
        assert.equal(
            /\bcolwidth\s*=/.test(cleanedHtml),
            false,
            `Clear styles must strip table colwidth attributes, got: ${cleanedHtml}`,
        )
        assert.match(cleanedHtml, /<ol><li><p>条目一<\/p><\/li><\/ol>/)
        assert.match(cleanedHtml, /<table>/)

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Media button opens choice modal first, triggers editor-media-select, and resolves 2D array {id, name, url, title, size, ext}', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto;">
                <div
                    id="editor-wrapper"
                    data-slot="editor"
                    x-data="uiEditor({
                        value: '<p>Start</p>',
                        editorId: 'media-ed',
                        mediaSelectEvent: 'host:open-media',
                        resolvedEvent: 'host:media-resolved',
                        hasMediaListener: false
                    })"
                    x-modelable="value"
                >
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="media-ed"
                            x-ref="editor"
                            input-type="html"
                            output-type="html"
                            initial-value="<p>Start</p>"
                        ></esoboy-editor>
                    </div>
                    <input id="hidden-val" x-ref="input" type="hidden" name="content" x-bind:value="value" />
                </div>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#media-ed .editor-document')

        // Register host window listener for forwarded media-select event
        await page.evaluate(() => {
            window.__mediaEvents = []
            window.addEventListener('host:open-media', (event) => {
                window.__mediaEvents.push({
                    requestId: event.detail.requestId,
                    editorId: event.detail.editorId,
                    kind: event.detail.kind,
                    source: event.detail.source,
                })
                // Resolve asynchronously via window resolvedEvent using 2D array structure
                setTimeout(() => {
                    window.dispatchEvent(
                        new CustomEvent('host:media-resolved', {
                            detail: {
                                requestId: event.detail.requestId,
                                files: [
                                    {
                                        id: 501,
                                        name: 'hero.png',
                                        url: `${location.origin}/hero.png`,
                                        title: '首图',
                                        size: 51200,
                                        ext: 'PNG',
                                    },
                                ],
                            },
                        }),
                    )
                }, 20)
            })
        })

        // Clicking image button must open choice dialog FIRST (not fire media event yet)
        await page.click('#media-ed [data-command="media-image"]')
        const dialog = page.locator('#media-ed dialog[open]')
        await dialog.waitFor({ state: 'visible' })
        assert.equal(await page.evaluate(() => window.__mediaEvents.length), 0)

        // Click "从媒体库选择" inside dialog
        await page.click('#media-ed dialog .editor-media-choice:first-child')

        // Wait for async 2D array resolution to insert <img> with data-file-id="501"
        await page.waitForSelector('#media-ed .editor-document img[data-file-id="501"]')

        const result = await page.evaluate(() => ({
            events: window.__mediaEvents,
            html: document.getElementById('media-ed').getHTML(),
            hiddenValue: document.getElementById('hidden-val').value,
        }))

        assert.equal(result.events.length, 1)
        assert.equal(result.events[0].editorId, 'media-ed')
        assert.equal(result.events[0].kind, 'image')
        assert.equal(result.events[0].source, 'picker')
        assert.match(result.html, /data-file-id="501"/)
        assert.match(result.html, /data-ext="png"/)
        assert.match(result.html, /\/hero\.png"/)
        assert.equal(result.hiddenValue, result.html)

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Pasting local/base64 image triggers editor-upload & propagates via wrapper; pasting external http(s) image does NOT trigger upload by default', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto;">
                <div
                    id="upload-wrapper"
                    data-slot="editor"
                    x-data="uiEditor({
                        value: '',
                        editorId: 'upload-ed',
                        uploadEvent: 'host:editor-upload',
                        hasUploadListener: true
                    })"
                    x-modelable="value"
                >
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="upload-ed"
                            x-ref="editor"
                            input-type="html"
                            output-type="html"
                            upload-pasted="true"
                            upload-remote-images="false"
                        ></esoboy-editor>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#upload-ed .editor-document')

        await page.evaluate(() => {
            window.__uploads = []
            window.addEventListener('host:editor-upload', (event) => {
                window.__uploads.push({
                    editorId: event.detail.editorId,
                    source: event.detail.source,
                    fileCount: event.detail.files.length,
                    firstFileName: event.detail.files[0]?.name ?? null,
                })
                event.detail.resolve([
                    {
                        id: 'u-77',
                        name: 'pasted-screenshot.png',
                        url: `${location.origin}/u-77.png`,
                        title: '截图',
                        size: 12800,
                        ext: 'png',
                    },
                ])
            })
        })

        // 1. Paste external http(s) image HTML -> must NOT trigger upload by default
        await page.evaluate(() => {
            const doc = document.querySelector('#upload-ed .editor-document')
            doc.focus()
            const dt = new DataTransfer()
            dt.setData(
                'text/html',
                `<p>External: <img src="${location.origin}/external.png" alt="ext" /></p>`,
            )
            doc.dispatchEvent(
                new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
            )
        })

        await page.waitForTimeout(80)
        assert.equal(
            await page.evaluate(() => window.__uploads.length),
            0,
            'External http(s) image must not trigger upload',
        )

        // 2. Paste base64 image HTML -> MUST trigger upload and propagate to host:editor-upload
        await page.evaluate(() => {
            const doc = document.querySelector('#upload-ed .editor-document')
            doc.focus()
            const dt = new DataTransfer()
            const tinyPng =
                'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
            dt.setData('text/html', `<p>Before</p><img src="${tinyPng}" alt="shot" /><p>After</p>`)
            doc.dispatchEvent(
                new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
            )
        })

        await page.waitForSelector('#upload-ed .editor-document img[data-file-id="u-77"]')

        const uploadCheck = await page.evaluate(() => ({
            uploads: window.__uploads,
            html: document.getElementById('upload-ed').getHTML(),
        }))

        assert.equal(uploadCheck.uploads.length, 1)
        assert.equal(uploadCheck.uploads[0].editorId, 'upload-ed')
        assert.equal(uploadCheck.uploads[0].source, 'paste')
        assert.equal(uploadCheck.uploads[0].fileCount, 1)
        assert.match(uploadCheck.html, /data-file-id="u-77"/)
        assert.match(uploadCheck.html, /\/u-77\.png"/)
        assert.match(uploadCheck.html, /Before/)
        assert.match(uploadCheck.html, /After/)

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Enforces 2D array 6-field schema (id, name, url, title, size, ext), supports file attachment nodes, form reset, and dark mode with zero console errors', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'en',
        htmlClass: 'dark',
        body: `
            <form id="editor-form" style="max-width: 900px; margin: 24px auto;">
                <div
                    data-slot="editor"
                    x-data="uiEditor({ value: '<p>Initial</p>', editorId: 'form-ed' })"
                    x-modelable="value"
                >
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="form-ed"
                            x-ref="editor"
                            input-type="html"
                            output-type="html"
                            initial-value="<p>Initial</p>"
                            required
                        ></esoboy-editor>
                    </div>
                </div>
            </form>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#form-ed .editor-document')

        // 1. Missing required 6-field key (e.g. missing id) must reject cleanly
        const validationResult = await page.evaluate(() => {
            const ed = document.getElementById('form-ed')
            const wrap = document.querySelector('#editor-form [data-slot="editor"]')
            let invalidErr = ''
            try {
                ed.insertMedia([
                    {
                        name: 'broken.pdf',
                        url: `${location.origin}/broken.pdf`,
                        title: 'Broken',
                        size: 100,
                        ext: 'pdf',
                    },
                ])
            } catch (e) {
                invalidErr = e.message
            }

            // Valid 2D array with id, name, url, title, size, ext inserts attachment block cleanly
            ed.insertMedia([
                {
                    id: 'doc-42',
                    name: 'spec.pdf',
                    url: `${location.origin}/spec.pdf`,
                    title: 'Architecture Spec',
                    size: 204800,
                    ext: 'pdf',
                },
            ])
            return {
                invalidErr,
                html: ed.getHTML(),
                modelVal: window.Alpine.$data(wrap).value,
            }
        })

        assert.match(validationResult.invalidErr, /id, name, url, title, size, ext/)
        assert.match(validationResult.html, /data-type="file"/)
        assert.match(validationResult.html, /data-file-id="doc-42"/)
        assert.match(validationResult.html, /Architecture Spec/)
        assert.equal(validationResult.modelVal, validationResult.html)

        // 2. Reactive Livewire/Alpine model reset syncs initial content back into <esoboy-editor>
        await page.evaluate(() => {
            const wrap = document.querySelector('#editor-form [data-slot="editor"]')
            window.Alpine.$data(wrap).value = '<p>Initial</p>'
        })
        await page.waitForTimeout(40)
        const afterReset = await page.evaluate(() => ({
            html: document.getElementById('form-ed').getHTML(),
            modelVal: window.Alpine.$data(
                document.querySelector('#editor-form [data-slot="editor"]'),
            ).value,
        }))
        assert.equal(afterReset.html, '<p>Initial</p>')
        assert.equal(afterReset.modelVal, '<p>Initial</p>')

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Multiple editor wrappers on the same page work independently while loading dist/editor.css and dist/editor.js only once', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto; display: grid; gap: 16px;">
                <div data-slot="editor" x-data="uiEditor({ value: '<p>Editor One</p>', editorId: 'ed-1' })" x-modelable="value">
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor id="ed-1" x-ref="editor" input-type="html" output-type="html" initial-value="<p>Editor One</p>"></esoboy-editor>
                    </div>
                    <input id="hidden-1" x-ref="input" type="hidden" name="first" x-bind:value="value" />
                </div>
                <div data-slot="editor" x-data="uiEditor({ value: '<p>Editor Two</p>', editorId: 'ed-2' })" x-modelable="value">
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor id="ed-2" x-ref="editor" input-type="html" output-type="html" initial-value="<p>Editor Two</p>"></esoboy-editor>
                    </div>
                    <input id="hidden-2" x-ref="input" type="hidden" name="second" x-bind:value="value" />
                </div>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#ed-1 .editor-document')
        await page.waitForSelector('#ed-2 .editor-document')

        await page.click('#ed-1 .editor-document')
        await page.keyboard.press('End')
        await page.keyboard.type(' Updated')

        const snapshot = await page.evaluate(() => {
            const cssLinks = document.querySelectorAll('link[href$="/editor.css"]').length
            const jsScripts = document.querySelectorAll('script[src$="/editor.js"]').length
            const ed1 = document.getElementById('ed-1')
            const ed2 = document.getElementById('ed-2')
            return {
                cssLinks,
                jsScripts,
                html1: ed1.getHTML(),
                html2: ed2.getHTML(),
                hidden1: document.getElementById('hidden-1').value,
                hidden2: document.getElementById('hidden-2').value,
            }
        })

        assert.equal(snapshot.cssLinks, 1)
        assert.equal(snapshot.jsScripts, 1)
        assert.match(snapshot.html1, /Editor One Updated/)
        assert.equal(snapshot.html2, '<p>Editor Two</p>')
        assert.equal(snapshot.hidden1, snapshot.html1)
        assert.equal(snapshot.hidden2, '<p>Editor Two</p>')
        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Default capped internal scroll, max-height="none" sticky auto-avoiding fixed top headers (including Card & overflow:hidden), mouse wheel scrolling, external CSS height/max-height, and bubble popover anchoring', async () => {
    const fillerParagraphs = Array.from(
        { length: 24 },
        (_, idx) => `<p>Paragraph line ${idx + 1} with enough content to scroll cleanly.</p>`,
    ).join('')
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <header id="fixed-navbar" style="position: fixed; top: 0; left: 0; right: 0; height: 64px; z-index: 40; background: #111827; color: #fff;">Fixed Top Navbar</header>
            <div style="height: 240px">Top Spacer</div>
            <div style="max-width: 800px; margin: 24px auto;">
                <esoboy-editor
                    id="default-capped-ed"
                    input-type="html"
                    output-type="html"
                    initial-value="${fillerParagraphs}"
                ></esoboy-editor>
            </div>
            <div style="max-width: 800px; margin: 40px auto;">
                <esoboy-editor
                    id="bubble-ed"
                    max-height="none"
                    input-type="html"
                    output-type="html"
                    initial-value="<p>First line paragraph</p><p>Second paragraph</p><p>Prefix text to move selection into middle — select me please — suffix text</p><table><tr><th>Header A</th><th>Header B</th></tr><tr><td>Cell alpha beta</td><td>Cell 2</td></tr></table><img src='/hero.png' width='200' height='120' />${fillerParagraphs}"
                ></esoboy-editor>
            </div>
            <div style="max-width: 800px; margin: 40px auto;">
                <div data-slot="card">
                    <div data-slot="card-content">
                        <div data-slot="editor">
                            <div data-slot="editor-host" wire:ignore>
                                <esoboy-editor
                                    id="card-ed"
                                    max-height="none"
                                    input-type="html"
                                    output-type="html"
                                    initial-value="${fillerParagraphs}"
                                ></esoboy-editor>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div style="max-width: 800px; margin: 40px auto; overflow: hidden;">
                <div data-slot="editor">
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="hidden-parent-ed"
                            max-height="none"
                            input-type="html"
                            output-type="html"
                            initial-value="${fillerParagraphs}"
                        ></esoboy-editor>
                    </div>
                </div>
            </div>
            <div style="max-width: 800px; margin: 40px auto;">
                <esoboy-editor
                    id="capped-ed"
                    max-height="360px"
                    input-type="html"
                    output-type="html"
                    initial-value="${fillerParagraphs}"
                ></esoboy-editor>
            </div>
            <div style="max-width: 800px; margin: 40px auto;">
                <div data-slot="editor" style="height: 384px;">
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="css-height-ed"
                            input-type="html"
                            output-type="html"
                            initial-value="${fillerParagraphs}"
                        ></esoboy-editor>
                    </div>
                </div>
            </div>
            <div style="max-width: 800px; margin: 40px auto;">
                <div data-slot="editor" style="height: 760px;">
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="css-tall-ed"
                            input-type="html"
                            output-type="html"
                            initial-value="${fillerParagraphs}"
                        ></esoboy-editor>
                    </div>
                </div>
            </div>
            <div style="max-width: 800px; margin: 40px auto;">
                <div data-slot="editor" style="max-height: 360px;">
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="css-max-height-ed"
                            input-type="html"
                            output-type="html"
                            initial-value="${fillerParagraphs}"
                        ></esoboy-editor>
                    </div>
                </div>
            </div>
            <div style="max-width: 800px; margin: 40px auto;">
                <div data-slot="editor" style="height: 384px;">
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="css-short-ed"
                            input-type="html"
                            output-type="html"
                            initial-value="<p>Short content</p>"
                        ></esoboy-editor>
                    </div>
                </div>
            </div>
            <div style="height: 1200px">Bottom Spacer</div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#default-capped-ed .editor-document')
        await page.waitForSelector('#bubble-ed .editor-document')
        await page.waitForSelector('#card-ed .editor-document')
        await page.waitForSelector('#hidden-parent-ed .editor-document')
        await page.waitForSelector('#capped-ed .editor-document')
        await page.waitForSelector('#css-height-ed .editor-document')
        await page.waitForSelector('#css-tall-ed .editor-document')
        await page.waitForSelector('#css-max-height-ed .editor-document')
        await page.waitForSelector('#css-short-ed .editor-document')

        // 0. Default editor (omitted max-height) caps height automatically, pins toolbar & footer inside editor, and scrolls canvas internally!
        const defaultCapped = await page.evaluate(() => {
            const shell = document.querySelector('#default-capped-ed .editor-shell')
            const toolbar = document.querySelector('#default-capped-ed .editor-toolbar-slot')
            const footer = document.querySelector('#default-capped-ed .editor-footer')
            const canvas = document.querySelector('#default-capped-ed .editor-canvas')
            const beforeTop = toolbar.getBoundingClientRect().top
            const beforeBottom = footer.getBoundingClientRect().bottom
            canvas.scrollTop = 180
            const afterTop = toolbar.getBoundingClientRect().top
            const afterBottom = footer.getBoundingClientRect().bottom
            canvas.scrollTop = 0
            return {
                constrained: shell.getAttribute('data-constrained'),
                shellHeight: shell.getBoundingClientRect().height,
                maxExpected: Math.min(window.innerHeight * 0.7, 42 * 16) + 2,
                canvasScrollHeight: canvas.scrollHeight,
                canvasClientHeight: canvas.clientHeight,
                toolbarDelta: Math.abs(afterTop - beforeTop),
                footerDelta: Math.abs(afterBottom - beforeBottom),
                overscroll: getComputedStyle(canvas).overscrollBehaviorY,
            }
        })
        assert.equal(defaultCapped.constrained, 'true')
        assert.ok(
            defaultCapped.shellHeight <= defaultCapped.maxExpected,
            `Default editor shell height (${defaultCapped.shellHeight}) must stay <= ${defaultCapped.maxExpected}`,
        )
        assert.ok(
            defaultCapped.canvasScrollHeight > defaultCapped.canvasClientHeight,
            'Default editor must scroll internally when content exceeds default cap',
        )
        assert.ok(defaultCapped.toolbarDelta <= 1)
        assert.ok(defaultCapped.footerDelta <= 1)
        assert.equal(
            defaultCapped.overscroll,
            'auto',
            'Default editor canvas must keep overscroll-behavior: auto so wheel scroll chains to page at boundaries',
        )

        // 1. Initial load: floating toolbar must NOT appear in DOM flow when nothing is selected.
        const initialCount = await page.locator('#bubble-ed .editor-context-bar').count()
        assert.equal(initialCount, 0, 'Floating toolbar must stay detached on initial load')

        // 2a. Unbounded editor (max-height="none") allows real mouse wheel scrolling over the document to scroll the page!
        await page.evaluate(() => {
            const shell = document.querySelector('#bubble-ed .editor-shell')
            window.scrollTo(0, shell.getBoundingClientRect().top + window.scrollY - 120)
        })
        await page.waitForTimeout(60)
        const docBox = await page.locator('#bubble-ed .editor-document').boundingBox()
        assert.ok(docBox, 'Expected editor document bounding box')
        await page.mouse.move(docBox.x + docBox.width / 2, Math.min(docBox.y + 120, 600))
        const scrollBeforeWheel = await page.evaluate(() => window.scrollY)
        await page.mouse.wheel(0, 400)
        await page.waitForTimeout(120)
        const scrollAfterWheel = await page.evaluate(() => window.scrollY)
        assert.ok(
            scrollAfterWheel - scrollBeforeWheel >= 200,
            `Mouse wheel over unbounded editor must scroll the page (${scrollBeforeWheel} -> ${scrollAfterWheel})`,
        )

        // 2b. Unbounded sticky toolbar automatically avoids the 64px fixed top navbar (sticks at top ≈ 64px, NOT 0px)!
        const stickyTop = await page.evaluate(() => {
            const shell = document.querySelector('#bubble-ed .editor-shell')
            const top = shell.getBoundingClientRect().top + window.scrollY
            window.scrollTo(0, top + 200)
            return new Promise((resolve) =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                        resolve(
                            document
                                .querySelector('#bubble-ed .editor-toolbar-slot')
                                .getBoundingClientRect().top,
                        )
                    }),
                ),
            )
        })
        assert.ok(
            Math.abs(stickyTop - 64) <= 2,
            `Unbounded sticky toolbar must auto-avoid 64px fixed navbar (expected ~64px), got ${stickyTop}`,
        )

        // 2c. Unbounded sticky toolbar also avoids 64px fixed navbar inside <x-ui::card> (overflow: clip) AND inside host overflow:hidden!
        const cardSticky = await page.evaluate(() => {
            const shell = document.querySelector('#card-ed .editor-shell')
            const top = shell.getBoundingClientRect().top + window.scrollY
            window.scrollTo(0, top + 240)
            return new Promise((resolve) =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                        const rect = document
                            .querySelector('#card-ed .editor-toolbar-slot')
                            .getBoundingClientRect()
                        resolve({ top: rect.top })
                    }),
                ),
            )
        })
        assert.ok(
            Math.abs(cardSticky.top - 64) <= 2,
            `Sticky toolbar inside Card must auto-avoid 64px fixed navbar, got ${cardSticky.top}`,
        )

        const hiddenParentSticky = await page.evaluate(() => {
            const shell = document.querySelector('#hidden-parent-ed .editor-shell')
            const top = shell.getBoundingClientRect().top + window.scrollY
            window.scrollTo(0, top + 240)
            return new Promise((resolve) =>
                requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                        const toolbarRect = document
                            .querySelector('#hidden-parent-ed .editor-toolbar-slot')
                            .getBoundingClientRect()
                        const shellRect = shell.getBoundingClientRect()
                        resolve({
                            toolbarTop: toolbarRect.top,
                            toolbarBottom: toolbarRect.bottom,
                            shellBottom: shellRect.bottom,
                        })
                    }),
                ),
            )
        })
        assert.ok(
            Math.abs(hiddenParentSticky.toolbarTop - 64) <= 2,
            `Toolbar inside overflow:hidden ancestor must auto-avoid 64px fixed navbar via fallback, got ${hiddenParentSticky.toolbarTop}`,
        )
        assert.ok(
            hiddenParentSticky.toolbarBottom <= hiddenParentSticky.shellBottom,
            'Fallback toolbar must remain strictly within editor shell bounds',
        )

        // 3. Scroll back so middle paragraph is well below toolbar, select text -> appears above selection inside .editor-mount.
        await page.evaluate(() => {
            const shell = document.querySelector('#bubble-ed .editor-shell')
            window.scrollTo(0, shell.getBoundingClientRect().top + window.scrollY - 80)
        })
        await page.waitForTimeout(80)
        await page.evaluate(() => {
            const ed = document.getElementById('bubble-ed')
            const thirdP = ed.querySelectorAll('.editor-document p')[2]
            const pos = ed.editor.view.posAtDOM(thirdP.firstChild, 0)
            const text = thirdP.textContent
            const startOffset = text.indexOf('select me')
            ed.editor
                .chain()
                .focus()
                .setTextSelection({ from: pos + startOffset, to: pos + startOffset + 9 })
                .run()
        })
        await page.waitForTimeout(120)

        const firstSelection = await page.evaluate(() => {
            const bar = document.querySelector('#bubble-ed .editor-context-bar')
            const thirdP = document.querySelectorAll('#bubble-ed .editor-document p')[2]
            const text = thirdP.textContent
            const startOffset = text.indexOf('select me')
            const range = document.createRange()
            range.setStart(thirdP.firstChild, startOffset)
            range.setEnd(thirdP.firstChild, startOffset + 9)
            const selRect = range.getBoundingClientRect()
            const barRect = bar.getBoundingClientRect()
            const toolbarZ = Number(
                getComputedStyle(document.querySelector('#bubble-ed .editor-toolbar-slot')).zIndex,
            )
            const barZ = Number(getComputedStyle(bar).zIndex)
            return {
                visibility: getComputedStyle(bar).visibility,
                position: getComputedStyle(bar).position,
                parentClass: bar.parentElement?.className,
                styleTop: bar.style.top,
                styleLeft: bar.style.left,
                toolbarZ,
                barZ,
                selCenterX: selRect.left + selRect.width / 2,
                selTop: selRect.top,
                barCenterX: barRect.left + barRect.width / 2,
                barBottom: barRect.bottom,
                barTop: barRect.top,
                barLabel: bar.querySelector('[role="toolbar"]')?.getAttribute('aria-label'),
            }
        })

        assert.equal(firstSelection.visibility, 'visible')
        assert.equal(firstSelection.position, 'absolute')
        assert.equal(firstSelection.parentClass, 'editor-mount')
        assert.ok(
            firstSelection.barZ < firstSelection.toolbarZ,
            `Floating bar z-index (${firstSelection.barZ}) must stay beneath sticky toolbar (${firstSelection.toolbarZ})`,
        )
        assert.equal(firstSelection.barLabel, '选区格式')
        assert.ok(
            Math.abs(firstSelection.barCenterX - firstSelection.selCenterX) <= 4,
            `Expected bubble centered over selection (${firstSelection.barCenterX} vs ${firstSelection.selCenterX})`,
        )
        assert.ok(
            Math.abs(firstSelection.selTop - firstSelection.barBottom - 8) <= 4,
            `Expected bubble ~8px above selection (gap=${firstSelection.selTop - firstSelection.barBottom})`,
        )

        // 4. Scrolling page must keep floating toolbar FIXED at the summoned document position (no jumping/flipping on scroll).
        await page.evaluate(() => window.scrollBy(0, 100))
        await page.waitForTimeout(100)
        const afterPageScroll = await page.evaluate(() => {
            const bar = document.querySelector('#bubble-ed .editor-context-bar')
            return {
                styleTop: bar.style.top,
                styleLeft: bar.style.left,
                barTop: bar.getBoundingClientRect().top,
            }
        })
        assert.equal(afterPageScroll.styleTop, firstSelection.styleTop)
        assert.equal(afterPageScroll.styleLeft, firstSelection.styleLeft)
        assert.ok(
            Math.abs(firstSelection.barTop - afterPageScroll.barTop - 100) <= 2,
            'Floating toolbar must scroll natively with the summoned document position',
        )

        // 5. Open Link popover from the floating toolbar -> bubble and popover must both stay visible & anchored.
        await page.evaluate(() => window.scrollBy(0, -100))
        await page.waitForTimeout(60)
        await page.click('#bubble-ed .editor-context-bar [data-command="selectionLink"]')
        await page.waitForSelector('#bubble-ed .editor-link-popover')
        await page.waitForTimeout(80)
        const linkState = await page.evaluate(() => {
            const bar = document.querySelector('#bubble-ed .editor-context-bar')
            const pop = document.querySelector('#bubble-ed .editor-link-popover')
            const popRect = pop.getBoundingClientRect()
            return {
                barVisible: Boolean(bar && getComputedStyle(bar).visibility === 'visible'),
                popVisible: Boolean(pop && getComputedStyle(pop).visibility === 'visible'),
                popTop: popRect.top,
                popLeft: popRect.left,
            }
        })
        assert.equal(linkState.barVisible, true)
        assert.equal(linkState.popVisible, true)
        assert.ok(linkState.popTop > 20 && linkState.popLeft > 20)
        await page.keyboard.press('Escape')

        // 6. Switch context to table cell -> Table actions anchored to <table> top edge so lower rows are not obscured; text selection inside cell -> Text formatting.
        await page.click('#bubble-ed .editor-document td')
        await page.waitForTimeout(140)
        const tableCheck = await page.evaluate(() => {
            const bar = document.querySelector('#bubble-ed .editor-context-bar')
            const table = document.querySelector('#bubble-ed .editor-document table')
            const tableRect = table.getBoundingClientRect()
            const barRect = bar.getBoundingClientRect()
            return {
                barLabel: bar.querySelector('[role="toolbar"]')?.getAttribute('aria-label'),
                tableCenterX: tableRect.left + tableRect.width / 2,
                tableTop: tableRect.top,
                barCenterX: barRect.left + barRect.width / 2,
                barBottom: barRect.bottom,
            }
        })
        assert.equal(tableCheck.barLabel, '表格操作')
        assert.ok(
            Math.abs(tableCheck.barCenterX - tableCheck.tableCenterX) <= 4,
            `Table bubble must center over table (${tableCheck.barCenterX} vs ${tableCheck.tableCenterX})`,
        )
        assert.ok(Math.abs(tableCheck.tableTop - tableCheck.barBottom - 8) <= 4)

        await page.evaluate(() => {
            const ed = document.getElementById('bubble-ed')
            const td = document.querySelector('#bubble-ed .editor-document td')
            const pos = ed.editor.view.posAtDOM(td.firstChild, 0)
            ed.editor
                .chain()
                .focus()
                .setTextSelection({ from: pos, to: pos + 4 })
                .run()
        })
        await page.waitForTimeout(120)
        const tableTextLabel = await page
            .locator('#bubble-ed .editor-context-bar [role="toolbar"]')
            .getAttribute('aria-label')
        assert.equal(tableTextLabel, '选区格式')

        // 7. Click image -> Media actions stay clamped cleanly inside canvas on left-aligned image, and center accurately once aligned center.
        await page.click('#bubble-ed .editor-document img')
        await page.waitForTimeout(140)
        const mediaLeftCheck = await page.evaluate(() => {
            const bar = document.querySelector('#bubble-ed .editor-context-bar')
            const canvas = document.querySelector('#bubble-ed .editor-canvas')
            const canvasRect = canvas.getBoundingClientRect()
            const barRect = bar.getBoundingClientRect()
            return {
                barLabel: bar.querySelector('[role="toolbar"]')?.getAttribute('aria-label'),
                barLeft: barRect.left,
                canvasLeft: canvasRect.left,
            }
        })
        assert.equal(mediaLeftCheck.barLabel, '媒体操作')
        assert.ok(
            mediaLeftCheck.barLeft >= mediaLeftCheck.canvasLeft + 7,
            `Media bubble must stay inside canvas left padding (${mediaLeftCheck.barLeft} vs ${mediaLeftCheck.canvasLeft + 8})`,
        )

        await page.click('#bubble-ed .editor-context-bar [aria-label="居中"]')
        await page.waitForTimeout(140)
        const mediaCenterCheck = await page.evaluate(() => {
            const bar = document.querySelector('#bubble-ed .editor-context-bar')
            const wrap = document.querySelector('#bubble-ed .editor-document [data-resize-wrapper]')
            const wrapRect = wrap.getBoundingClientRect()
            const barRect = bar.getBoundingClientRect()
            return {
                wrapCenterX: wrapRect.left + wrapRect.width / 2,
                barCenterX: barRect.left + barRect.width / 2,
            }
        })
        assert.ok(
            Math.abs(mediaCenterCheck.barCenterX - mediaCenterCheck.wrapCenterX) <= 4,
            `Centered media bubble must center with its own width (${mediaCenterCheck.barCenterX} vs ${mediaCenterCheck.wrapCenterX})`,
        )

        // 8. max-height constrained editor does NOT grow past 360px, scrolls internally with pinned toolbar/footer, and locks summoned bubble in canvas.
        const cappedInfo = await page.evaluate(() => {
            const shell = document.querySelector('#capped-ed .editor-shell')
            const toolbar = document.querySelector('#capped-ed .editor-toolbar-slot')
            const footer = document.querySelector('#capped-ed .editor-footer')
            const canvas = document.querySelector('#capped-ed .editor-canvas')
            const beforeToolbarTop = toolbar.getBoundingClientRect().top
            const beforeFooterBottom = footer.getBoundingClientRect().bottom
            canvas.scrollTop = 160
            const afterToolbarTop = toolbar.getBoundingClientRect().top
            const afterFooterBottom = footer.getBoundingClientRect().bottom
            canvas.scrollTop = 0
            return {
                constrained: shell.getAttribute('data-constrained'),
                shellHeight: shell.getBoundingClientRect().height,
                canvasScrollHeight: canvas.scrollHeight,
                canvasClientHeight: canvas.clientHeight,
                toolbarDelta: Math.abs(afterToolbarTop - beforeToolbarTop),
                footerDelta: Math.abs(afterFooterBottom - beforeFooterBottom),
            }
        })
        assert.equal(cappedInfo.constrained, 'true')
        assert.ok(
            cappedInfo.shellHeight <= 361,
            `Constrained editor shell height must stay <= 360px, got ${cappedInfo.shellHeight}`,
        )
        assert.ok(
            cappedInfo.canvasScrollHeight > cappedInfo.canvasClientHeight,
            'Constrained editor canvas must scroll internally for long content',
        )
        assert.ok(
            cappedInfo.toolbarDelta <= 1,
            `Toolbar must stay fixed when canvas scrolls internally (delta=${cappedInfo.toolbarDelta})`,
        )
        assert.ok(
            cappedInfo.footerDelta <= 1,
            `Footer must stay fixed when canvas scrolls internally (delta=${cappedInfo.footerDelta})`,
        )

        // 9. External CSS height / max-height constraints on [data-slot="editor"] pin toolbar/footer and scroll canvas internally.
        const cssConstrainedInfo = await page.evaluate(() => {
            const measure = (id) => {
                const shell = document.querySelector(`#${id} .editor-shell`)
                const toolbar = document.querySelector(`#${id} .editor-toolbar-slot`)
                const footer = document.querySelector(`#${id} .editor-footer`)
                const canvas = document.querySelector(`#${id} .editor-canvas`)
                const beforeTop = toolbar.getBoundingClientRect().top
                const beforeBottom = footer.getBoundingClientRect().bottom
                canvas.scrollTop = 160
                const afterTop = toolbar.getBoundingClientRect().top
                const afterBottom = footer.getBoundingClientRect().bottom
                const scrolled = canvas.scrollTop
                canvas.scrollTop = 0
                return {
                    shellHeight: shell.getBoundingClientRect().height,
                    canvasScrollHeight: canvas.scrollHeight,
                    canvasClientHeight: canvas.clientHeight,
                    scrolled,
                    toolbarDelta: Math.abs(afterTop - beforeTop),
                    footerDelta: Math.abs(afterBottom - beforeBottom),
                }
            }
            return {
                fixedHeight: measure('css-height-ed'),
                tallFixedHeight: measure('css-tall-ed'),
                maxHeight: measure('css-max-height-ed'),
                shortFixedHeight: measure('css-short-ed'),
            }
        })
        assert.ok(
            Math.abs(cssConstrainedInfo.fixedHeight.shellHeight - 384) <= 1,
            `External height editor must fill 384px, got ${cssConstrainedInfo.fixedHeight.shellHeight}`,
        )
        assert.ok(
            Math.abs(cssConstrainedInfo.tallFixedHeight.shellHeight - 760) <= 2,
            `External tall height editor (760px) must not be truncated by default max-height cap, got ${cssConstrainedInfo.tallFixedHeight.shellHeight}`,
        )
        assert.ok(
            cssConstrainedInfo.tallFixedHeight.canvasScrollHeight >
                cssConstrainedInfo.tallFixedHeight.canvasClientHeight,
            'External tall height editor canvas must scroll internally',
        )
        assert.ok(
            cssConstrainedInfo.fixedHeight.canvasScrollHeight >
                cssConstrainedInfo.fixedHeight.canvasClientHeight,
            'External height editor canvas must scroll internally',
        )
        assert.ok(cssConstrainedInfo.fixedHeight.scrolled >= 100)
        assert.ok(cssConstrainedInfo.fixedHeight.toolbarDelta <= 1)
        assert.ok(cssConstrainedInfo.fixedHeight.footerDelta <= 1)

        assert.ok(
            cssConstrainedInfo.maxHeight.shellHeight <= 361,
            `External max-height editor must stay <= 360px, got ${cssConstrainedInfo.maxHeight.shellHeight}`,
        )
        assert.ok(
            cssConstrainedInfo.maxHeight.canvasScrollHeight >
                cssConstrainedInfo.maxHeight.canvasClientHeight,
            'External max-height editor canvas must scroll internally',
        )
        assert.ok(cssConstrainedInfo.maxHeight.scrolled >= 100)
        assert.ok(cssConstrainedInfo.maxHeight.toolbarDelta <= 1)
        assert.ok(cssConstrainedInfo.maxHeight.footerDelta <= 1)

        assert.ok(
            Math.abs(cssConstrainedInfo.shortFixedHeight.shellHeight - 384) <= 1,
            `Short content editor with h-96 must stay 384px, got ${cssConstrainedInfo.shortFixedHeight.shellHeight}`,
        )
        assert.ok(
            cssConstrainedInfo.shortFixedHeight.canvasScrollHeight <=
                cssConstrainedInfo.shortFixedHeight.canvasClientHeight + 1,
            `Short content in 384px editor should not trigger a phantom vertical scrollbar (${cssConstrainedInfo.shortFixedHeight.canvasScrollHeight} vs ${cssConstrainedInfo.shortFixedHeight.canvasClientHeight})`,
        )

        // Summon floating toolbar on a lower paragraph inside max-height editor, then scroll canvas -> style.top stays locked!
        await page.evaluate(() => {
            const ed = document.getElementById('capped-ed')
            const canvas = ed.querySelector('.editor-canvas')
            canvas.scrollTop = 180
            const p = ed.querySelectorAll('.editor-document p')[8]
            const pos = ed.editor.view.posAtDOM(p.firstChild, 0)
            ed.editor
                .chain()
                .focus()
                .setTextSelection({ from: pos, to: pos + 9 })
                .run()
        })
        await page.waitForTimeout(120)
        const cappedBeforeScroll = await page.evaluate(() => {
            const bar = document.querySelector('#capped-ed .editor-context-bar')
            return {
                styleTop: bar.style.top,
                rectTop: bar.getBoundingClientRect().top,
            }
        })
        await page.evaluate(() => {
            document.querySelector('#capped-ed .editor-canvas').scrollTop += 60
        })
        await page.waitForTimeout(80)
        const cappedAfterScroll = await page.evaluate(() => {
            const bar = document.querySelector('#capped-ed .editor-context-bar')
            return {
                styleTop: bar.style.top,
                rectTop: bar.getBoundingClientRect().top,
            }
        })
        assert.equal(cappedAfterScroll.styleTop, cappedBeforeScroll.styleTop)
        assert.ok(Math.abs(cappedBeforeScroll.rectTop - cappedAfterScroll.rectTop - 60) <= 2)

        // Fullscreen expands beyond max-height constraint cleanly
        await page.click('#capped-ed [data-command="fullscreen"]')
        await page.waitForTimeout(80)
        const fsHeight = await page.evaluate(
            () => document.querySelector('#capped-ed .editor-shell').getBoundingClientRect().height,
        )
        assert.ok(fsHeight >= 780, `Fullscreen should expand past max-height, got ${fsHeight}`)

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Shows character count only (no word count), supports keyboard shortcuts & code Tab indent, and embeds YouTube/Bilibili/iQiyi/Tencent Video iframes', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto;">
                <esoboy-editor
                    id="eff-ed"
                    input-type="html"
                    output-type="html"
                    initial-value="<p>你好世界</p><pre><code>const x = 1</code></pre>"
                ></esoboy-editor>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#eff-ed .editor-document')

        // 1. Footer shows character count only (no "词" / "word") + shortcut hint in toolbar title
        const uiCheck = await page.evaluate(() => ({
            footer: document.querySelector('#eff-ed .editor-footer [role="status"]')?.textContent,
            boldTitle: document
                .querySelector('#eff-ed [data-command="bold"]')
                ?.getAttribute('title'),
            boldAria: document
                .querySelector('#eff-ed [data-command="bold"]')
                ?.getAttribute('aria-label'),
            linkTitle: document
                .querySelector('#eff-ed [data-command="link"]')
                ?.getAttribute('title'),
        }))
        assert.match(uiCheck.footer, /15 字符/)
        assert.equal(uiCheck.footer.includes('词'), false, 'Footer must not display word count')
        assert.equal(uiCheck.boldAria, '加粗')
        assert.match(uiCheck.boldTitle, /加粗 \((?:Ctrl\+B|⌘B)\)/)
        assert.match(uiCheck.linkTitle, /链接 \((?:Ctrl\+K|⌘K)\)/)

        // 2. Ctrl/Meta+K opens Link popover; Escape closes; Ctrl/Meta+Shift+F opens Find popover
        await page.click('#eff-ed .editor-document p')
        await page.keyboard.press('ControlOrMeta+k')
        await page.waitForSelector('#eff-ed .editor-link-popover')
        await page.keyboard.press('Escape')

        await page.click('#eff-ed .editor-document p')
        await page.keyboard.press('ControlOrMeta+Shift+f')
        await page.waitForSelector('#eff-ed .editor-find-popover')
        await page.keyboard.press('Escape')

        // 3. Tab inside CodeBlock inserts indentation instead of blurring out
        await page.click('#eff-ed .editor-document pre code')
        await page.evaluate(() => {
            const ed = document.getElementById('eff-ed')
            const codeEl = ed.querySelector('.editor-document pre code')
            const pos = ed.editor.view.posAtDOM(codeEl.firstChild, 0)
            ed.editor.commands.setTextSelection(pos)
        })
        await page.keyboard.press('Tab')
        const codeText = await page.evaluate(
            () => document.querySelector('#eff-ed .editor-document pre code')?.textContent,
        )
        assert.match(codeText, /^\s+const x = 1/)

        // 4. Iframe embeds support YouTube, Bilibili, iQiyi, and Tencent Video (both embed & watch URLs)
        await page.route(
            /^https:\/\/(www\.youtube\.com|player\.bilibili\.com|open\.iqiyi\.com|v\.qq\.com)\//,
            (route) =>
                route.fulfill({
                    status: 200,
                    contentType: 'text/html',
                    body: '<!doctype html><html><body>embed ok</body></html>',
                }),
        )
        const embedUrls = [
            'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            'https://www.bilibili.com/video/BV1xx411c7mD',
            'https://open.iqiyi.com/developer/player_js/coopPlayerIndex.html?vid=abc123&tvId=456',
            'https://v.qq.com/x/page/z0041abc123.html',
        ]
        for (const url of embedUrls) {
            await page.click('#eff-ed [data-command="embed"]')
            await page.waitForSelector('#eff-ed dialog[open] textarea[name="source"]')
            await page.fill('#eff-ed dialog[open] textarea[name="source"]', url)
            await page.click('#eff-ed dialog[open] button[type="submit"]')
            await page.waitForSelector('#eff-ed dialog[open]', { state: 'detached' })
        }

        const frames = await page.evaluate(() =>
            Array.from(document.querySelectorAll('#eff-ed .embed-node iframe')).map((el) => ({
                src: el.getAttribute('src'),
                sandbox: el.getAttribute('sandbox'),
                referrerpolicy: el.getAttribute('referrerpolicy'),
            })),
        )
        assert.equal(frames.length, 4)
        assert.equal(frames[0].src, 'https://www.youtube.com/embed/dQw4w9WgXcQ')
        assert.equal(
            frames[1].src,
            'https://player.bilibili.com/player.html?bvid=BV1xx411c7mD&high_quality=1',
        )
        assert.equal(
            frames[2].src,
            'https://open.iqiyi.com/developer/player_js/coopPlayerIndex.html?vid=abc123&tvId=456',
        )
        assert.equal(frames[3].src, 'https://v.qq.com/txp/iframe/player.html?vid=z0041abc123')
        for (const frame of frames) {
            assert.equal(frame.sandbox, null, `Iframe ${frame.src} must not inject sandbox`)
            assert.equal(
                frame.referrerpolicy,
                null,
                `Iframe ${frame.src} must not inject referrerpolicy`,
            )
        }

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Manages multi-language internally (inherits <html lang>, supports per-instance lang override, dynamic updates, placeholder attribute, and custom registerLocale)', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto; display: grid; gap: 16px;">
                <esoboy-editor id="i18n-auto" input-type="html" output-type="html" placeholder="写点什么…"></esoboy-editor>
                <esoboy-editor id="i18n-en" input-type="html" output-type="html" lang="en"></esoboy-editor>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#i18n-auto .editor-document')
        await page.waitForSelector('#i18n-en .editor-document')

        const initial = await page.evaluate(() => ({
            autoBold: document
                .querySelector('#i18n-auto [data-command="bold"]')
                ?.getAttribute('aria-label'),
            autoAria: document
                .querySelector('#i18n-auto .editor-document')
                ?.getAttribute('aria-label'),
            autoPlaceholder: document
                .querySelector('#i18n-auto .editor-document .is-editor-empty')
                ?.getAttribute('data-placeholder'),
            enBold: document
                .querySelector('#i18n-en [data-command="bold"]')
                ?.getAttribute('aria-label'),
            enAria: document.querySelector('#i18n-en .editor-document')?.getAttribute('aria-label'),
        }))

        assert.equal(initial.autoBold, '加粗')
        assert.equal(initial.autoAria, '编辑内容')
        assert.equal(initial.autoPlaceholder, '写点什么…')
        assert.equal(initial.enBold, 'Bold')
        assert.equal(initial.enAria, 'Edit content')

        // Dynamically changing <html lang> updates the auto-detected editor without touching explicit lang="en" editor
        await page.evaluate(() => {
            document.documentElement.setAttribute('lang', 'en')
        })
        await page.waitForTimeout(80)
        const afterHtmlSwitch = await page.evaluate(() => ({
            autoBold: document
                .querySelector('#i18n-auto [data-command="bold"]')
                ?.getAttribute('aria-label'),
            autoAria: document
                .querySelector('#i18n-auto .editor-document')
                ?.getAttribute('aria-label'),
        }))
        assert.equal(afterHtmlSwitch.autoBold, 'Bold')
        assert.equal(afterHtmlSwitch.autoAria, 'Edit content')

        const expectedLabels = {
            zh_TW: '粗體',
            'zh-Hant-TW': '粗體',
            'fr-FR': 'Gras',
            de: 'Fett',
            it: 'Grassetto',
            ko: '굵게',
            ja: '太字',
            es: 'Negrita',
            vi: 'In đậm',
            'ms-MY': 'Tebal',
            hi: 'बोल्ड',
            ar: 'غامق',
            bn: 'গাঢ়',
            id: 'Tebal',
            ru: 'Полужирный',
        }
        const labels = await page.evaluate((locales) => {
            const el = document.getElementById('i18n-en')
            return Object.fromEntries(
                locales.map((lang) => {
                    el.setAttribute('lang', lang)
                    const bold = el.querySelector('[data-command="bold"]')
                    return [lang, bold.getAttribute('aria-label')]
                }),
            )
        }, Object.keys(expectedLabels))
        assert.deepEqual(labels, expectedLabels)

        // A partial override must retain the rest of the built-in Japanese dictionary.
        const customLocale = await page.evaluate(() => {
            const Ctor = customElements.get('esoboy-editor')
            Ctor.registerLocale('ja-JP', { editContent: 'コンテンツを編集' })
            const el = document.getElementById('i18n-en')
            el.setAttribute('lang', 'ja-JP')
            return {
                bold: el.querySelector('[data-command="bold"]')?.getAttribute('aria-label'),
                aria: el.querySelector('.editor-document')?.getAttribute('aria-label'),
            }
        })
        assert.equal(customLocale.bold, '太字')
        assert.equal(customLocale.aria, 'コンテンツを編集')

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Supports collapsible mobile toolbar, file drag-drop highlight & sticky upload/error banners, rich link bubble UX, and true browser-viewport Top Layer fullscreen', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto; display: grid; gap: 24px;">
                <esoboy-editor id="ux-ed" input-type="html" output-type="html" initial-value="<p>Hello world</p>"></esoboy-editor>
                <div style="width: 390px;">
                    <esoboy-editor id="mobile-ed" input-type="html" output-type="html" initial-value="<p>Mobile</p>"></esoboy-editor>
                </div>
                <div
                    id="trapped-parent"
                    style="position: relative; z-index: 1; width: 420px; height: 260px; overflow: hidden; transform: translate(60px, 40px); border: 1px solid #ccc;"
                >
                    <esoboy-editor id="fs-ed" input-type="html" output-type="html" max-height="240px" initial-value="<p>Nested in transformed container</p>"></esoboy-editor>
                </div>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#ux-ed .editor-document')
        await page.waitForSelector('#mobile-ed .editor-document')
        await page.waitForSelector('#fs-ed .editor-document')

        // 1. Desktop toolbar collapses & expands via toggle button; narrow 390px mobile container auto-collapses Row 2.
        const initialCollapse = await page.evaluate(() => ({
            desktopCollapsed: document
                .querySelector('#ux-ed .editor-shell')
                ?.getAttribute('data-toolbar-collapsed'),
            desktopRow2Hidden: document.querySelector('#ux-ed .editor-toolbar-row-secondary')
                ?.hidden,
            mobileCollapsed: document
                .querySelector('#mobile-ed .editor-shell')
                ?.getAttribute('data-toolbar-collapsed'),
            mobileRow2Hidden: document.querySelector('#mobile-ed .editor-toolbar-row-secondary')
                ?.hidden,
        }))
        assert.equal(initialCollapse.desktopCollapsed, 'false')
        assert.equal(initialCollapse.desktopRow2Hidden, false)
        assert.equal(initialCollapse.mobileCollapsed, 'true')
        assert.equal(initialCollapse.mobileRow2Hidden, true)

        await page.click('#ux-ed [data-command="toggleToolbar"]')
        assert.equal(
            await page.evaluate(
                () => document.querySelector('#ux-ed .editor-toolbar-row-secondary')?.hidden,
            ),
            true,
        )
        await page.click('#ux-ed [data-command="toggleToolbar"]')
        assert.equal(
            await page.evaluate(
                () => document.querySelector('#ux-ed .editor-toolbar-row-secondary')?.hidden,
            ),
            false,
        )

        // 2. File drag-over activates dropzone highlight; upload banner stays visible during async upload; error banner can be dismissed.
        const dragCheck = await page.evaluate(() => {
            const ws = document.querySelector('#ux-ed .editor-workspace')
            const shell = document.querySelector('#ux-ed .editor-shell')
            const dt = new DataTransfer()
            dt.items.add(new File(['x'], 'demo.png', { type: 'image/png' }))
            ws.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true }))
            const duringDrag = shell.getAttribute('data-drag-over')
            ws.dispatchEvent(new DragEvent('dragleave', { bubbles: true }))
            const afterDrag = shell.getAttribute('data-drag-over')
            return { duringDrag, afterDrag }
        })
        assert.equal(dragCheck.duringDrag, 'true')
        assert.equal(dragCheck.afterDrag, null)

        await page.evaluate(() => {
            const ed = document.getElementById('ux-ed')
            ed.addEventListener(
                'editor-upload',
                (event) => {
                    event.preventDefault()
                    window.__rejectUpload = () => event.detail.reject(new Error('上传失败测试'))
                },
                { once: true },
            )
            const doc = ed.querySelector('.editor-document')
            doc.focus()
            const dt = new DataTransfer()
            const tinyPng =
                'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
            dt.setData('text/html', `<img src="${tinyPng}" />`)
            doc.dispatchEvent(
                new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
            )
        })
        await page.waitForSelector('#ux-ed .editor-upload-banner:not([hidden])')
        const uploadBannerText = await page.locator('#ux-ed .editor-upload-banner').textContent()
        assert.match(uploadBannerText, /正在上传文件/)

        await page.evaluate(() => window.__rejectUpload())
        await page.waitForSelector('#ux-ed .editor-error-banner:not([hidden])')
        assert.match(
            await page.locator('#ux-ed .editor-error-banner').textContent(),
            /上传失败测试/,
        )
        await page.click('#ux-ed .editor-error-dismiss')
        assert.equal(
            await page.evaluate(
                () => document.querySelector('#ux-ed .editor-error-banner')?.hidden,
            ),
            true,
        )

        // 3. Link UX: insert link with custom display text, click inside link -> Link preview bubble, 1-click unlink works.
        await page.click('#ux-ed .editor-document p')
        await page.keyboard.press('End')
        await page.keyboard.type(' ')
        await page.keyboard.press('ControlOrMeta+k')
        await page.waitForSelector('#ux-ed .editor-link-popover')
        await page.fill(
            '#ux-ed .editor-link-popover input[name="href"]',
            'https://example.com/docs',
        )
        await page.fill('#ux-ed .editor-link-popover input[name="text"]', '官方文档')
        await page.click('#ux-ed .editor-link-popover button[type="submit"]')
        await page.waitForSelector('#ux-ed .editor-document a[href="https://example.com/docs"]')

        // Click inside the link (collapsed caret) -> must show Link preview & action floating bar
        await page.click('#ux-ed .editor-document a[href="https://example.com/docs"]')
        await page.waitForTimeout(120)
        const linkBubble = await page.evaluate(() => {
            const bar = document.querySelector('#ux-ed .editor-context-bar')
            const preview = bar?.querySelector('a.editor-link-preview')
            return {
                label: bar?.querySelector('[role="toolbar"]')?.getAttribute('aria-label'),
                previewHref: preview?.getAttribute('href'),
                previewText: preview?.textContent?.trim(),
                hasCopy: Boolean(bar?.querySelector('[data-command="copyLink"]')),
                hasEdit: Boolean(bar?.querySelector('[data-command="selectionLink"]')),
                hasUnlink: Boolean(bar?.querySelector('[data-command="unlink"]')),
            }
        })
        assert.equal(linkBubble.label, '链接操作')
        assert.equal(linkBubble.previewHref, 'https://example.com/docs')
        assert.equal(linkBubble.previewText, 'https://example.com/docs')
        assert.equal(linkBubble.hasCopy, true)
        assert.equal(linkBubble.hasEdit, true)
        assert.equal(linkBubble.hasUnlink, true)

        // 1-click unlink removes <a> while preserving the display text "官方文档"
        await page.click('#ux-ed .editor-context-bar [data-command="unlink"]')
        const afterUnlinkHtml = await page.evaluate(() =>
            document.getElementById('ux-ed').getHTML(),
        )
        assert.equal(afterUnlinkHtml.includes('<a '), false)
        assert.match(afterUnlinkHtml, /官方文档/)

        // 4. Browser-viewport Top Layer fullscreen escapes transformed + overflow:hidden ancestor completely!
        await page.click('#fs-ed [data-command="toggleToolbar"]')
        await page.click('#fs-ed [data-command="fullscreen"]')
        await page.waitForTimeout(80)
        const fsRect = await page.evaluate(() => {
            const shell = document.querySelector('#fs-ed .editor-shell')
            const rect = shell.getBoundingClientRect()
            return {
                popoverOpen: shell.matches(':popover-open'),
                rootOverflow: document.documentElement.style.overflow,
                top: rect.top,
                left: rect.left,
                width: rect.width,
                height: rect.height,
                viewportWidth: window.innerWidth,
                viewportHeight: window.innerHeight,
            }
        })
        assert.equal(
            fsRect.popoverOpen,
            true,
            'Fullscreen must promote shell into browser Top Layer',
        )
        assert.equal(fsRect.rootOverflow, 'hidden')
        assert.equal(fsRect.top, 0)
        assert.equal(fsRect.left, 0)
        assert.equal(fsRect.width, fsRect.viewportWidth)
        assert.equal(fsRect.height, fsRect.viewportHeight)

        // Press Escape to exit fullscreen and restore document overflow
        await page.keyboard.press('Escape')
        await page.waitForTimeout(80)
        const afterFsExit = await page.evaluate(() => {
            const shell = document.querySelector('#fs-ed .editor-shell')
            return {
                popoverOpen: shell.matches(':popover-open'),
                fullscreenAttr: shell.getAttribute('data-fullscreen'),
                rootOverflow: document.documentElement.style.overflow,
            }
        })
        assert.equal(afterFsExit.popoverOpen, false)
        assert.equal(afterFsExit.fullscreenAttr, 'false')
        assert.equal(afterFsExit.rootOverflow, '')

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Fullscreen Escape respects external dialogs, Livewire dynamic attrs sync past wire:ignore, rich-text CSS parity, non-blocking maxlength progress, uploading state, video loop/muted, embed sizing, readonly reader bar, and plain-text Find & Replace', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'zh-CN',
        body: `
            <div style="max-width: 900px; margin: 24px auto; display: grid; gap: 24px;">
                <div
                    id="sync-wrapper"
                    data-slot="editor"
                    data-input-type="html"
                    data-output-type="html"
                    data-toolbar-preset="full"
                    data-maxlength="10"
                    x-data="uiEditor({ value: '<p>Alpha Alpha</p>', editorId: 'sync-ed' })"
                    x-modelable="value"
                >
                    <div data-slot="editor-host" wire:ignore>
                        <esoboy-editor
                            id="sync-ed"
                            x-ref="editor"
                            input-type="html"
                            output-type="html"
                            maxlength="10"
                            initial-value="<p>Alpha Alpha</p>"
                        ></esoboy-editor>
                    </div>
                </div>

                <esoboy-editor id="ro-ed" input-type="html" output-type="html" readonly initial-value="<p>只读正文</p>"></esoboy-editor>

                <div style="width: 320px;">
                    <div id="rt-preview" data-slot="rich-text">
                        <h5>五级标题</h5>
                        <h6>六级标题</h6>
                        <p><mark>高亮内容</mark></p>
                        <ul data-type="taskList">
                            <li data-type="taskItem" data-checked="true">
                                <label><input type="checkbox" checked="checked" /><span></span></label>
                                <div><p>已完成事项</p></div>
                            </li>
                            <li data-type="taskItem" data-checked="false">
                                <label><input type="checkbox" /><span></span></label>
                                <div><p>待办事项</p></div>
                            </li>
                        </ul>
                        <details open>
                            <summary>展开详情</summary>
                            <p>详情正文</p>
                        </details>
                        <iframe id="rt-iframe-43" src="about:blank" width="640" height="480" title="4:3"></iframe>
                        <iframe id="rt-iframe-default" src="about:blank" title="16:9"></iframe>
                    </div>
                </div>

                <dialog id="external-host-dialog">
                    <p>External Media Library Dialog</p>
                </dialog>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#sync-ed .editor-document')
        await page.waitForSelector('#ro-ed .editor-document')

        // 1. Readonly mode renders compact Reader Toolbar with badge and zero disabled edit buttons.
        const roCheck = await page.evaluate(() => {
            const ed = document.getElementById('ro-ed')
            return {
                hasReaderBar: Boolean(ed.querySelector('.editor-readonly-toolbar')),
                badgeText: ed.querySelector('.editor-readonly-badge')?.textContent?.trim(),
                disabledButtons: ed.querySelectorAll('.editor-toolbar button:disabled').length,
                hasSource: Boolean(ed.querySelector('[data-command="source"]')),
                hasFullscreen: Boolean(ed.querySelector('[data-command="fullscreen"]')),
            }
        })
        assert.equal(roCheck.hasReaderBar, true)
        assert.equal(roCheck.badgeText, '只读')
        assert.equal(roCheck.disabledButtons, 0)
        assert.equal(roCheck.hasSource, true)
        assert.equal(roCheck.hasFullscreen, true)

        // 2. Non-blocking maxlength progress: initial "Alpha Alpha" is 11 chars > 10 -> exceeded, typing still allowed!
        const initialLimit = await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            const status = ed.querySelector('.editor-footer [role="status"]')
            const meter = ed.querySelector('.editor-limit-meter')
            return {
                text: status?.textContent,
                statusState: status?.getAttribute('data-limit-state'),
                meterState: meter?.getAttribute('data-limit-state'),
                meterHidden: meter?.hidden,
                fillWidth: ed.querySelector('.editor-limit-fill')?.style.width,
            }
        })
        assert.match(initialLimit.text, /11 \/ 10 字符/)
        assert.equal(initialLimit.statusState, 'exceeded')
        assert.equal(initialLimit.meterState, 'exceeded')
        assert.equal(initialLimit.meterHidden, false)
        assert.equal(initialLimit.fillWidth, '100%')

        // Typing past maxlength must NOT be blocked
        await page.click('#sync-ed .editor-document p')
        await page.keyboard.press('End')
        await page.keyboard.type('!')
        assert.match(
            await page.evaluate(() => document.getElementById('sync-ed').getHTML()),
            /Alpha Alpha!/,
        )

        // Dynamic outer attribute mutation syncs past wire:ignore (Livewire 4 morph parity)
        await page.evaluate(() => {
            const wrap = document.getElementById('sync-wrapper')
            wrap.setAttribute('data-maxlength', '14')
            wrap.setAttribute('data-max-height', '300px')
            wrap.setAttribute('data-output-type', 'markdown')
            wrap.setAttribute('data-placeholder', '动态占位提示')
        })
        await page.waitForTimeout(80)
        const syncedState = await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            const status = ed.querySelector('.editor-footer [role="status"]')
            return {
                maxlength: ed.getAttribute('maxlength'),
                maxHeight: ed.getAttribute('max-height'),
                outputType: ed.getAttribute('output-type'),
                placeholder: ed.getAttribute('placeholder'),
                constrained: ed.querySelector('.editor-shell')?.getAttribute('data-constrained'),
                statusText: status?.textContent,
                limitState: status?.getAttribute('data-limit-state'),
            }
        })
        assert.equal(syncedState.maxlength, '14')
        assert.equal(syncedState.maxHeight, '300px')
        assert.equal(syncedState.outputType, 'markdown')
        assert.equal(syncedState.placeholder, '动态占位提示')
        assert.equal(syncedState.constrained, 'true')
        // 12 / 14 = 85.7% -> warning state
        assert.match(syncedState.statusText, /12 \/ 14 字符/)
        assert.match(syncedState.statusText, /Markdown/)
        assert.equal(syncedState.limitState, 'warning')

        // Switch back to html & verify >1 MB content is accepted without RangeError, plus max-height="none" vs default cap
        await page.evaluate(() => {
            const wrap = document.getElementById('sync-wrapper')
            wrap.setAttribute('data-output-type', 'html')
            wrap.setAttribute('data-max-height', 'none')
        })
        await page.waitForTimeout(60)
        const largeOk = await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            const bigText = 'a'.repeat(1_060_000)
            ed.value = `<p>${bigText}</p>`
            const len = ed.getHTML().length
            ed.value = '<p>Alpha Beta Alpha</p>'
            return {
                len,
                constrainedWhenNone: ed
                    .querySelector('.editor-shell')
                    ?.getAttribute('data-constrained'),
            }
        })
        assert.ok(largeOk.len > 1_050_000, 'Editor must accept >1 MB content without byte cap')
        assert.equal(largeOk.constrainedWhenNone, null)

        await page.evaluate(() => {
            document.getElementById('sync-wrapper').removeAttribute('data-max-height')
        })
        await page.waitForTimeout(60)
        assert.equal(
            await page.evaluate(() =>
                document.querySelector('#sync-ed .editor-shell')?.getAttribute('data-constrained'),
            ),
            'true',
            'Removing data-max-height returns to default capped mode',
        )

        // 3. Find & Replace has basic text matching (caseSensitive & wholeWord) and NO regex option.
        await page.click('#sync-ed [data-command="find"]')
        await page.waitForSelector('#sync-ed .editor-find-popover')
        const findUi = await page.evaluate(() => {
            const pop = document.querySelector('#sync-ed .editor-find-popover')
            return {
                hasCase: Boolean(pop.querySelector('input[name="caseSensitive"]')),
                hasWholeWord: Boolean(pop.querySelector('input[name="wholeWord"]')),
                hasRegex: Boolean(pop.querySelector('input[name="useRegex"]')),
            }
        })
        assert.equal(findUi.hasCase, true)
        assert.equal(findUi.hasWholeWord, true)
        assert.equal(findUi.hasRegex, false)

        await page.fill('#sync-ed .editor-find-popover input[name="search"]', 'Alpha')
        await page.fill('#sync-ed .editor-find-popover input[name="replace"]', 'Gamma')
        await page.waitForTimeout(140)
        await page.click('#sync-ed .editor-find-popover .editor-find-actions button:last-child')
        await page.waitForTimeout(60)
        assert.equal(
            await page.evaluate(() => document.getElementById('sync-ed').getHTML()),
            '<p>Gamma Beta Gamma</p>',
        )
        await page.keyboard.press('Escape')

        // 4. Fullscreen Escape must NOT close fullscreen while an external <dialog open> is open!
        await page.click('#sync-ed [data-command="fullscreen"]')
        await page.waitForTimeout(60)
        await page.evaluate(() => document.getElementById('external-host-dialog').showModal())
        await page.keyboard.press('Escape')
        await page.waitForTimeout(60)
        const afterFirstEsc = await page.evaluate(() => ({
            externalOpen: document.getElementById('external-host-dialog').open,
            fullscreen: document
                .querySelector('#sync-ed .editor-shell')
                ?.getAttribute('data-fullscreen'),
        }))
        assert.equal(afterFirstEsc.externalOpen, false, 'External dialog handles first Escape')
        assert.equal(
            afterFirstEsc.fullscreen,
            'true',
            'Fullscreen editor must stay open when external dialog was open',
        )
        // Second Escape (now no external dialog is open) exits fullscreen cleanly
        await page.keyboard.press('Escape')
        await page.waitForTimeout(60)
        assert.equal(
            await page.evaluate(() =>
                document.querySelector('#sync-ed .editor-shell')?.getAttribute('data-fullscreen'),
            ),
            'false',
        )

        // 5. External upload state observability on both <esoboy-editor> and outer [data-slot="editor"]
        await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            window.__uploadStates = []
            ed.addEventListener('editor-upload-state', (event) => {
                window.__uploadStates.push({ ...event.detail })
            })
            ed.addEventListener(
                'editor-upload',
                (event) => {
                    event.preventDefault()
                    window.__resolveSyncUpload = () =>
                        event.detail.resolve([
                            {
                                id: 801,
                                name: 'shot.png',
                                url: `${location.origin}/shot.png`,
                                title: 'shot',
                                size: 1024,
                                ext: 'png',
                            },
                        ])
                },
                { once: true },
            )
            const doc = ed.querySelector('.editor-document')
            doc.focus()
            const dt = new DataTransfer()
            const tinyPng =
                'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
            dt.setData('text/html', `<img src="${tinyPng}" />`)
            doc.dispatchEvent(
                new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }),
            )
        })
        await page.waitForSelector('#sync-ed[data-uploading="true"]')
        const duringUpload = await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            const wrap = document.getElementById('sync-wrapper')
            return {
                edProp: ed.uploading,
                edPending: ed.pendingUploads,
                edAttr: ed.getAttribute('data-uploading'),
                wrapAttr: wrap.getAttribute('data-uploading'),
            }
        })
        assert.equal(duringUpload.edProp, true)
        assert.equal(duringUpload.edPending, 1)
        assert.equal(duringUpload.edAttr, 'true')
        assert.equal(duringUpload.wrapAttr, '')

        await page.evaluate(() => window.__resolveSyncUpload())
        await page.waitForSelector('#sync-ed img[data-file-id="801"]')
        const afterUpload = await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            const wrap = document.getElementById('sync-wrapper')
            return {
                edProp: ed.uploading,
                edPending: ed.pendingUploads,
                edAttr: ed.getAttribute('data-uploading'),
                wrapAttr: wrap.getAttribute('data-uploading'),
                events: window.__uploadStates,
            }
        })
        assert.equal(afterUpload.edProp, false)
        assert.equal(afterUpload.edPending, 0)
        assert.equal(afterUpload.edAttr, null)
        assert.equal(afterUpload.wrapAttr, null)
        assert.equal(afterUpload.events.length, 2)
        assert.equal(afterUpload.events[0].uploading, true)
        assert.equal(afterUpload.events[1].uploading, false)

        // 6. Video loop & muted settings + Embed width/height & 4:3 preset
        await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            ed.insertMedia([
                {
                    id: 902,
                    name: 'clip.mp4',
                    url: `${location.origin}/clip.mp4`,
                    title: 'Clip',
                    size: 4096,
                    ext: 'mp4',
                },
            ])
        })
        await page.waitForSelector('#sync-ed .editor-document video[data-file-id="902"]')
        await page.evaluate(() => {
            const ed = document.getElementById('sync-ed')
            let videoPos = -1
            ed.editor.state.doc.descendants((node, pos) => {
                if (node.type.name === 'video' && videoPos === -1) videoPos = pos
            })
            ed.editor.chain().focus().setNodeSelection(videoPos).run()
        })
        await page.waitForSelector('#sync-ed .editor-context-bar [data-command="mediaSettings"]')
        await page.click('#sync-ed .editor-context-bar [data-command="mediaSettings"]')
        await page.waitForSelector('#sync-ed dialog[open] input[name="loop"]')
        await page.check('#sync-ed dialog[open] input[name="loop"]')
        await page.check('#sync-ed dialog[open] input[name="muted"]')
        await page.click('#sync-ed dialog[open] button[type="submit"]')
        await page.waitForSelector('#sync-ed dialog[open]', { state: 'detached' })

        const videoHtml = await page.evaluate(() => document.getElementById('sync-ed').getHTML())
        assert.match(videoHtml, /<video[^>]*loop/)
        assert.match(videoHtml, /<video[^>]*muted/)

        await page.route(/^https:\/\/www\.youtube\.com\//, (route) =>
            route.fulfill({
                status: 200,
                contentType: 'text/html',
                body: '<!doctype html><html><body>ok</body></html>',
            }),
        )
        await page.click('#sync-ed [data-command="embed"]')
        await page.waitForSelector('#sync-ed dialog[open] textarea[name="source"]')
        await page.fill(
            '#sync-ed dialog[open] textarea[name="source"]',
            'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        )
        await page.click('#sync-ed dialog[open] .editor-ratio-btn:nth-child(2)')
        const ratioInputs = await page.evaluate(() => ({
            w: document.querySelector('#sync-ed dialog[open] input[name="width"]')?.value,
            h: document.querySelector('#sync-ed dialog[open] input[name="height"]')?.value,
        }))
        assert.equal(ratioInputs.w, '640')
        assert.equal(ratioInputs.h, '480')
        await page.click('#sync-ed dialog[open] button[type="submit"]')
        await page.waitForSelector('#sync-ed .embed-node iframe[width="640"][height="480"]')

        // 7. <x-ui::rich-text> CSS parity: taskList flex layout + checked strikethrough + responsive iframe ratios
        const rtCheck = await page.evaluate(() => {
            const checkedLi = document.querySelector(
                '#rt-preview ul[data-type="taskList"] li[data-checked="true"]',
            )
            const checkboxRect = checkedLi
                .querySelector('input[type="checkbox"]')
                .getBoundingClientRect()
            const textRect = checkedLi.querySelector('div p').getBoundingClientRect()
            const iframe43 = document.getElementById('rt-iframe-43').getBoundingClientRect()
            const iframe169 = document.getElementById('rt-iframe-default').getBoundingClientRect()
            return {
                liDisplay: getComputedStyle(checkedLi).display,
                textDeco: getComputedStyle(checkedLi.querySelector('div')).textDecorationLine,
                sameLineDelta: Math.abs(checkboxRect.top - textRect.top),
                ratio43: iframe43.width / iframe43.height,
                ratio169: iframe169.width / iframe169.height,
            }
        })
        assert.equal(rtCheck.liDisplay, 'flex')
        assert.match(rtCheck.textDeco, /line-through/)
        assert.ok(
            rtCheck.sameLineDelta < 12,
            `TaskList checkbox and text must stay on same horizontal line (delta=${rtCheck.sameLineDelta})`,
        )
        assert.ok(
            Math.abs(rtCheck.ratio43 - 4 / 3) < 0.08,
            `4:3 iframe in rich-text must preserve 4:3 ratio when scaled, got ${rtCheck.ratio43}`,
        )
        assert.ok(
            Math.abs(rtCheck.ratio169 - 16 / 9) < 0.08,
            `Default iframe in rich-text must render at 16:9 ratio, got ${rtCheck.ratio169}`,
        )

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: integrates required step validation via bindStepValidation() without native required popup', async () => {
    const session = await harness.open({
        loadEditor: true,
        body: `
            <div x-data="uiQuestionnaire({ requiredText: 'Required!' })" data-slot="questionnaire" style="max-width: 720px; margin: 24px auto;">
                <section id="ed-step-1" data-slot="questionnaire-question">
                    <div
                        id="ed-req-wrap"
                        data-slot="editor"
                        data-required
                        x-data="uiEditor({ value: '', required: true, editorId: 'ed-req' })"
                        x-modelable="value"
                        x-on:ui-invalid="window.__edInvalid = true"
                    >
                        <div data-slot="editor-host" wire:ignore>
                            <esoboy-editor
                                id="ed-req"
                                x-ref="editor"
                                input-type="html"
                                output-type="html"
                                aria-required="true"
                            ></esoboy-editor>
                        </div>
                    </div>
                </section>
                <section id="ed-step-2" data-slot="questionnaire-question">Published</section>
                <button id="ed-req-next" type="button" x-on:click="next()">Next</button>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#ed-req .editor-document')

        // 1. Empty editor blocks questionnaire step advance via bindStepValidation(), marks invalid, syncs aria-invalid onto host, and focuses editor
        await page.click('#ed-req-next')
        await page.waitForFunction(
            () => document.getElementById('ed-req').getAttribute('aria-invalid') === 'true',
        )
        const blocked = await page.evaluate(() => ({
            step1Hidden: document.getElementById('ed-step-1').hasAttribute('data-hidden'),
            invalidEvent: Boolean(window.__edInvalid),
            wrapInvalid: document.getElementById('ed-req-wrap').hasAttribute('data-invalid'),
            wrapAriaInvalid: document.getElementById('ed-req-wrap').getAttribute('aria-invalid'),
            editorAriaInvalid: document.getElementById('ed-req').getAttribute('aria-invalid'),
        }))
        assert.equal(blocked.step1Hidden, false)
        assert.equal(blocked.invalidEvent, true)
        assert.equal(blocked.wrapInvalid, true)
        assert.equal(blocked.wrapAriaInvalid, 'true')
        assert.equal(blocked.editorAriaInvalid, 'true')

        // 2. Typing content clears invalid state and allows advancing
        await page.click('#ed-req .ProseMirror')
        await page.keyboard.type('Hello Esoboy UI 2.0')
        await page.waitForFunction(
            () => !document.getElementById('ed-req-wrap').hasAttribute('data-invalid'),
        )
        await page.waitForFunction(
            () => document.getElementById('ed-req').getAttribute('aria-invalid') === null,
        )

        await page.click('#ed-req-next')
        assert.equal(await page.locator('#ed-step-1').getAttribute('data-hidden'), '')
        assert.equal(await page.locator('#ed-step-2').getAttribute('data-hidden'), null)
        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor preserves aria-describedby across mount and Livewire error morph, propagates aria-required to textbox, and dispatches unified change event', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'en',
        body: `
            <div style="max-width: 800px; margin: 24px auto;">
                <div id="ed-field" data-slot="field">
                    <div
                        id="ed-a11y-wrap"
                        data-slot="editor"
                        data-required
                        x-data="uiEditor({ value: '<p>Init</p>', editorId: 'ui-field-bio', required: true })"
                        x-modelable="value"
                    >
                        <div data-slot="editor-host" wire:ignore>
                            <esoboy-editor
                                id="ui-field-bio"
                                x-ref="editor"
                                x-on:change.stop
                                input-type="html"
                                output-type="html"
                                initial-value="<p>Init</p>"
                                aria-describedby="ui-field-bio-description"
                                aria-required="true"
                            ></esoboy-editor>
                        </div>
                    </div>
                    <p id="ui-field-bio-description" data-slot="field-description">Bio hint</p>
                </div>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#ui-field-bio .ProseMirror')

        const initial = await page.evaluate(() => ({
            editorDescribedBy: document
                .getElementById('ui-field-bio')
                .getAttribute('aria-describedby'),
            textboxDescribedBy: document
                .querySelector('#ui-field-bio .ProseMirror')
                .getAttribute('aria-describedby'),
            textboxRequired: document
                .querySelector('#ui-field-bio .ProseMirror')
                .getAttribute('aria-required'),
        }))
        assert.equal(initial.editorDescribedBy, 'ui-field-bio-description')
        assert.equal(initial.textboxDescribedBy, 'ui-field-bio-description')
        assert.equal(initial.textboxRequired, 'true')

        // Simulate Livewire morph adding field error and toggling data-invalid on wrapper
        await page.evaluate(() => {
            const err = document.createElement('p')
            err.id = 'ui-field-bio-error'
            err.setAttribute('data-slot', 'field-error')
            err.textContent = 'Required'
            document.getElementById('ed-field').appendChild(err)
            document.getElementById('ed-a11y-wrap').setAttribute('data-invalid', '')
        })
        await page.waitForFunction(() =>
            document
                .getElementById('ui-field-bio')
                .getAttribute('aria-describedby')
                ?.includes('ui-field-bio-error'),
        )

        // Typing dispatches unified `change` event with `{ value }` detail on wrapper
        await page.evaluate(() => {
            window.__edChanges = []
            document.getElementById('ed-a11y-wrap').addEventListener('change', (e) => {
                window.__edChanges.push(e.detail)
            })
        })
        await page.click('#ui-field-bio .ProseMirror')
        await page.keyboard.type(' updated')
        await page.waitForFunction(() => window.__edChanges.length > 0)
        const lastDetail = await page.evaluate(() => window.__edChanges.at(-1))
        assert.equal(typeof lastDetail, 'object')
        assert.match(lastDetail.value, /updated/)

        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})

test('Editor: Strictly enforces explicit html|markdown input-type and output-type on mount, dynamic mutation, and setContent', async () => {
    const session = await harness.open({
        loadEditor: true,
        lang: 'en',
        body: `
            <div id="strict-root" style="max-width: 900px; margin: 24px auto;">
                <esoboy-editor
                    id="cross-ed"
                    input-type="markdown"
                    output-type="html"
                    initial-value="# Hello&#10;&#10;**Bold** text"
                ></esoboy-editor>
            </div>
        `,
    })

    try {
        const { page, errors } = session
        await page.waitForSelector('#cross-ed .editor-document')

        const result = await page.evaluate(async () => {
            const root = document.getElementById('strict-root')
            const cross = document.getElementById('cross-ed')
            const crossInitial = {
                value: cross.value,
                html: cross.getHTML(),
                md: cross.getMarkdown(),
            }

            const reactionErrors = []
            const onError = (event) => {
                event.preventDefault()
                reactionErrors.push(event.error?.message ?? event.message)
            }
            window.addEventListener('error', onError)

            const mountAndRemove = (attrs) => {
                const before = reactionErrors.length
                const el = document.createElement('esoboy-editor')
                for (const [k, v] of Object.entries(attrs)) {
                    el.setAttribute(k, v)
                }
                root.appendChild(el)
                const mountedEditor = Boolean(el.editor)
                el.remove()
                return {
                    mountedEditor,
                    error: reactionErrors[before] ?? null,
                }
            }

            const missingBoth = mountAndRemove({})
            const missingOutput = mountAndRemove({ 'input-type': 'html' })
            const autoInput = mountAndRemove({ 'input-type': 'auto', 'output-type': 'html' })
            const autoOutput = mountAndRemove({ 'input-type': 'html', 'output-type': 'auto' })

            // Dynamic attribute mutations on a live editor must also reject auto/missing values
            const beforeDynInput = reactionErrors.length
            cross.setAttribute('input-type', 'auto')
            const dynAutoInputError = reactionErrors[beforeDynInput] ?? null
            cross.setAttribute('input-type', 'markdown')

            const beforeDynOutput = reactionErrors.length
            cross.removeAttribute('output-type')
            const dynMissingOutputError = reactionErrors[beforeDynOutput] ?? null
            cross.setAttribute('output-type', 'html')

            // Direct API call with 'auto' must throw synchronously
            let setContentError = null
            try {
                cross.setContent('<p>Test</p>', 'auto')
            } catch (err) {
                setContentError = err instanceof Error ? err.message : String(err)
            }

            // Allow disconnectedCallback microtasks from removed invalid elements to flush cleanly
            await new Promise((r) => setTimeout(r, 20))
            const totalReactionErrors = reactionErrors.length
            window.removeEventListener('error', onError)

            return {
                crossInitial,
                missingBoth,
                missingOutput,
                autoInput,
                autoOutput,
                dynAutoInputError,
                dynMissingOutputError,
                setContentError,
                totalReactionErrors,
            }
        })

        assert.match(result.crossInitial.html, /<h1[^>]*>Hello<\/h1>/)
        assert.match(result.crossInitial.html, /<strong>Bold<\/strong>/)
        assert.equal(result.crossInitial.value, result.crossInitial.html)
        assert.match(result.crossInitial.md, /^# Hello/m)

        assert.equal(result.missingBoth.mountedEditor, false)
        assert.match(
            result.missingBoth.error,
            /Missing required input-type\. Expected one of: html, markdown\./,
        )
        assert.equal(result.missingOutput.mountedEditor, false)
        assert.match(
            result.missingOutput.error,
            /Missing required output-type\. Expected one of: html, markdown\./,
        )
        assert.equal(result.autoInput.mountedEditor, false)
        assert.match(
            result.autoInput.error,
            /Invalid input-type \[auto\]\. Expected one of: html, markdown\./,
        )
        assert.equal(result.autoOutput.mountedEditor, false)
        assert.match(
            result.autoOutput.error,
            /Invalid output-type \[auto\]\. Expected one of: html, markdown\./,
        )
        assert.match(
            result.dynAutoInputError,
            /Invalid input-type \[auto\]\. Expected one of: html, markdown\./,
        )
        assert.match(
            result.dynMissingOutputError,
            /Missing required output-type\. Expected one of: html, markdown\./,
        )
        assert.match(
            result.setContentError,
            /Invalid input-type \[auto\]\. Expected one of: html, markdown\./,
        )
        // Exactly 6 expected reaction errors — zero extra errors during disconnectedCallback teardown
        assert.equal(result.totalReactionErrors, 6)
        assert.deepEqual(errors, [])
    } finally {
        await session.close()
    }
})
