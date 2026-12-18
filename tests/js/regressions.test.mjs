import assert from 'node:assert/strict'
import test from 'node:test'
import { resolve } from 'node:path'
import { build as esbuild } from 'esbuild'
import { uiCalendar } from '../../assets/js/components/calendar.js'
import { uiCascader } from '../../assets/js/components/cascader.js'
import { uiFileUpload } from '../../assets/js/components/file-upload.js'
import { uiResizable } from '../../assets/js/components/resizable.js'
import { uiSelect } from '../../assets/js/components/select.js'
import { uiSlider } from '../../assets/js/components/slider.js'
import { uiTree } from '../../assets/js/components/tree.js'

const root = resolve(import.meta.dirname, '../..')

test('uiResizable dispatches bubbling ui-resize and non-bubbling resize for compatibility', () => {
    const dispatched = []
    const panels = [
        { dataset: { slot: 'resizable-panel' }, style: {} },
        { dataset: { slot: 'resizable-panel' }, style: {} },
    ]
    const resizable = uiResizable({ direction: 'horizontal' })
    resizable._root = { children: [] }
    resizable._panels = () => panels
    resizable.sizes = [40, 60]
    resizable.$dispatch = (name, detail) => {
        dispatched.push({ type: name, bubbles: true, detail })
    }
    resizable.$el = {
        dispatchEvent(ev) {
            dispatched.push({ type: ev.type, bubbles: ev.bubbles, detail: ev.detail })
            return true
        },
    }

    resizable._resizePair(panels, 0, 1, 10)

    assert.equal(dispatched.length, 2)
    assert.deepEqual(dispatched[0], {
        type: 'ui-resize',
        bubbles: true,
        detail: { sizes: [50, 50] },
    })
    assert.deepEqual(dispatched[1], {
        type: 'resize',
        bubbles: false,
        detail: { sizes: [50, 50] },
    })
})

test('closed inline uiSelect combobox ignores Escape and Enter without clicking hidden options', () => {
    const select = uiSelect({ searchable: true })
    let clicked = false
    select.open = false
    select.$refs = {
        panel: {
            querySelector: () => ({
                click() {
                    clicked = true
                },
            }),
        },
    }

    let preventedEscape = false
    select.onSearchKeydown({
        key: 'Escape',
        isComposing: false,
        preventDefault() {
            preventedEscape = true
        },
        stopPropagation() {},
    })
    assert.equal(preventedEscape, false)

    let preventedEnter = false
    select.onSearchKeydown({
        key: 'Enter',
        isComposing: false,
        preventDefault() {
            preventedEnter = true
        },
    })
    assert.equal(preventedEnter, false)
    assert.equal(clicked, false)
})

test('uiSelect combobox removes focus-open hooks, opens on ArrowDown/ArrowUp, and handles single vs multi choose focus', () => {
    const single = uiSelect({ searchable: true, multiple: false })
    assert.equal('onSearchFocus' in single, false)
    assert.equal('_suppressFocusOpen' in single, false)

    let openedCount = 0
    single.openPanel = () => {
        openedCount += 1
        single.open = true
    }

    for (const key of ['ArrowDown', 'ArrowUp']) {
        single.open = false
        let prevented = false
        let stopped = false
        single.onSearchKeydown({
            key,
            isComposing: false,
            preventDefault() {
                prevented = true
            },
            stopPropagation() {
                stopped = true
            },
        })
        assert.equal(prevented, true)
        assert.equal(stopped, true)
        assert.equal(single.open, true)
    }
    assert.equal(openedCount, 2)

    let searchFocused = 0
    const searchEl = {
        focus() {
            searchFocused += 1
        },
    }
    single.$root = {
        matches: () => false,
        hasAttribute: () => false,
        dispatchEvent() {},
    }
    single.$refs = {
        trigger: { contains: (el) => el === searchEl },
        search: searchEl,
        panel: null,
    }
    single.$dispatch = () => {}
    single.open = true
    single.choose('alpha', 'Alpha')
    assert.equal(single.open, false)
    assert.equal(searchFocused, 1)

    let multiSearchFocused = 0
    const multiSearchEl = {
        focus() {
            multiSearchFocused += 1
        },
    }
    const multi = uiSelect({ value: [], searchable: true, multiple: true })
    multi.$root = {
        matches: () => false,
        hasAttribute: () => false,
        dispatchEvent() {},
    }
    multi.$refs = {
        trigger: { contains: (el) => el === multiSearchEl },
        search: multiSearchEl,
        panel: null,
    }
    multi.$dispatch = () => {}
    multi.open = true
    multi.choose('alpha', 'Alpha')
    assert.equal(multi.open, true)
    assert.equal(multiSearchFocused, 1)
})

test('uiCalendar clamps PageUp/PageDown month and year jumps to the last valid day of target month', () => {
    const cal = uiCalendar({ value: '2025-01-31' })
    cal.$root = { matches: () => false, querySelector: () => null }
    cal.$nextTick = () => {}

    const makeKey = (key, shiftKey = false) => ({
        key,
        shiftKey,
        preventDefault() {},
    })

    cal.onGridKeydown(makeKey('PageDown'), '2025-01-31')
    assert.equal(cal.focusedIso, '2025-02-28')

    cal.onGridKeydown(makeKey('PageDown'), '2024-01-31')
    assert.equal(cal.focusedIso, '2024-02-29')

    cal.onGridKeydown(makeKey('PageDown', true), '2024-02-29')
    assert.equal(cal.focusedIso, '2025-02-28')

    cal.onGridKeydown(makeKey('PageUp'), '2025-03-31')
    assert.equal(cal.focusedIso, '2025-02-28')
})

test('uiCascader disambiguates cross-branch identical child values via path keys', () => {
    const SEP = '\u001F'
    const cascader = uiCascader({
        value: ['2026', 'Q1'],
        searchable: true,
        nodes: {
            2025: { value: '2025', label: '2025', parent: null, children: ['Q1'], path: ['2025'] },
            [`2025${SEP}Q1`]: {
                value: 'Q1',
                label: '2025 Q1',
                parent: '2025',
                children: [],
                path: ['2025', 'Q1'],
                labels: ['2025', '2025 Q1'],
            },
            2026: { value: '2026', label: '2026', parent: null, children: ['Q1'], path: ['2026'] },
            [`2026${SEP}Q1`]: {
                value: 'Q1',
                label: '2026 Q1',
                parent: '2026',
                children: [],
                path: ['2026', 'Q1'],
                labels: ['2026', '2026 Q1'],
            },
        },
    })

    assert.equal(cascader.displayLabel, '2026 / 2026 Q1')
    cascader.activePath = ['2025']
    assert.equal(cascader.isGroupVisible(1, '2025'), true)
    assert.equal(cascader.isGroupVisible(1, '2026'), false)

    cascader.query = '2026 Q1'
    assert.equal(cascader.searchResults.length, 1)
    assert.deepEqual(cascader.searchResults[0].path, ['2026', 'Q1'])
})

test('uiTree refreshes dynamic optionsData and manages roving itemTabIndex', () => {
    const tree = uiTree({
        nodes: {
            a: { value: 'a', label: 'Alpha', parent: null, children: [] },
        },
    })
    tree.$root = { matches: () => false }
    tree.$refs = {
        optionsData: {
            textContent: JSON.stringify({
                b: { value: 'b', label: 'Beta', parent: null, children: [] },
            }),
        },
    }
    tree._syncOptionsFromDom()

    assert.equal(tree.nodes.b.label, 'Beta')
    assert.equal(tree.matchesFilter('b'), true)
    assert.equal(tree.itemTabIndex('b'), 0)
    tree.onItemFocus('b')
    assert.equal(tree.focusedId, 'b')
    assert.equal(tree.itemTabIndex('b'), 0)
    assert.equal(tree.itemTabIndex('a'), -1)
})

test('uiSlider skips duplicate change dispatches when snapped value is unchanged', () => {
    const dispatched = []
    const slider = uiSlider({ value: 50, min: 0, max: 100, step: 10 })
    slider.$root = { matches: () => false }
    slider.$dispatch = (name, detail) => dispatched.push({ name, detail })
    slider.$refs = {
        track: {
            getBoundingClientRect: () => ({ left: 0, width: 100 }),
        },
    }

    slider.setThumb(0, slider.valueFromPointer({ clientX: 51 }))
    assert.equal(dispatched.length, 0)

    slider.setThumb(0, slider.valueFromPointer({ clientX: 72 }))
    assert.equal(dispatched.length, 1)
    assert.deepEqual(dispatched[0], { name: 'change', detail: { value: 70 } })
})

test('uiFileUpload returns false and stops immediate propagation when all files in multiple mode are rejected', () => {
    const upload = uiFileUpload({ multiple: true, maxSize: 10 })
    upload.$refs = { input: { value: '' } }
    upload.$dispatch = () => {}

    const rejected = upload.addFiles([
        { name: 'too-big.png', size: 1024, type: 'image/png', lastModified: 1 },
    ])
    assert.equal(rejected, false)
    assert.equal(upload.errorMessage, '')

    let stopped = false
    upload.onInputChange({
        target: {
            files: [{ name: 'too-big.png', size: 1024, type: 'image/png', lastModified: 1 }],
            value: 'fake',
        },
        stopImmediatePropagation() {
            stopped = true
        },
    })
    assert.equal(stopped, true)
})

test('uiFileUpload interpolates the supplied file limits and preserves literal file names', () => {
    const upload = uiFileUpload({
        multiple: true,
        accept: '.txt',
        maxSize: 1024,
        maxFiles: 1,
        messages: {
            type: '不支持：:name',
            size: ':name 超过 :max',
            maxFiles: 'File limit: :max',
            failed: '上传失败，请重试',
        },
    })
    upload.$refs = {}

    upload.addFiles([{ name: '$&.png', size: 12 }])
    assert.equal(upload.errorMessage, '不支持：$&.png')
    upload.addFiles([{ name: '$&.txt', size: 1025 }])
    assert.equal(upload.errorMessage, '$&.txt 超过 1 KB')
    upload.addFiles([
        { name: 'a.txt', size: 10 },
        { name: 'b.txt', size: 20 },
    ])
    assert.equal(upload.errorMessage, 'File limit: 1')
    assert.equal(upload.files.length, 1)
    upload.onUploadError()
    assert.equal(upload.errorMessage, '上传失败，请重试')
})

test('editor schema blocks dangerous XSS protocols while preserving relative/media URLs and strictly enforces html|markdown', async () => {
    const bundle = await esbuild({
        stdin: {
            contents: `
                export { frameAttributes, isSafeLinkURL, normalizeMediaURL } from './src/schema.ts'
                export { resolveContentFormat } from './src/content.ts'
            `,
            resolveDir: resolve(root, 'editor'),
            loader: 'ts',
        },
        bundle: true,
        write: false,
        format: 'esm',
        platform: 'neutral',
        mainFields: ['module', 'main'],
    })

    const code = bundle.outputFiles[0].text
    const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)

    const t = (key) => key
    assert.equal(mod.normalizeMediaURL('/assets/logo.png', t), '/assets/logo.png')
    assert.equal(mod.normalizeMediaURL('data:image/png;base64,abc', t), 'data:image/png;base64,abc')
    assert.throws(() => mod.normalizeMediaURL('   ', t), /missingFileUrl/)
    assert.throws(() => mod.normalizeMediaURL('javascript:alert(1)', t))
    assert.throws(() => mod.normalizeMediaURL('vbscript:msgbox(1)', t))
    assert.throws(() => mod.normalizeMediaURL('data:text/html,<script>alert(1)</script>', t))

    assert.equal(mod.isSafeLinkURL('/docs/getting-started'), true)
    assert.equal(mod.isSafeLinkURL('https://example.com'), true)
    assert.equal(mod.isSafeLinkURL('mailto:hi@example.com'), true)
    assert.equal(mod.isSafeLinkURL('javascript:alert(1)'), false)
    assert.equal(mod.isSafeLinkURL('data:text/html,<svg onload=alert(1)>'), false)

    const relativeFrame = mod.frameAttributes({ src: '/embed/demo' })
    assert.equal(relativeFrame?.src, '/embed/demo')
    assert.equal('sandbox' in relativeFrame, false)
    assert.equal('referrerpolicy' in relativeFrame, false)

    const ytFrame = mod.frameAttributes({ src: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })
    assert.equal(ytFrame?.src, 'https://www.youtube.com/embed/dQw4w9WgXcQ')
    assert.equal('sandbox' in ytFrame, false)
    assert.equal(mod.frameAttributes({ src: 'javascript:alert(1)' }), null)
    assert.equal(mod.frameAttributes({ src: 'data:text/html,<script>alert(1)</script>' }), null)

    assert.equal(mod.resolveContentFormat('html', 'input-type'), 'html')
    assert.equal(mod.resolveContentFormat('markdown', 'input-type'), 'markdown')
    assert.equal(mod.resolveContentFormat('html', 'output-type'), 'html')
    assert.equal(mod.resolveContentFormat('markdown', 'output-type'), 'markdown')
    assert.throws(
        () => mod.resolveContentFormat(null, 'input-type'),
        /Missing required input-type\. Expected one of: html, markdown\./,
    )
    assert.throws(
        () => mod.resolveContentFormat('', 'output-type'),
        /Missing required output-type\. Expected one of: html, markdown\./,
    )
    assert.throws(
        () => mod.resolveContentFormat('auto', 'input-type'),
        /Invalid input-type \[auto\]\. Expected one of: html, markdown\./,
    )
    assert.throws(
        () => mod.resolveContentFormat('auto', 'output-type'),
        /Invalid output-type \[auto\]\. Expected one of: html, markdown\./,
    )
})
