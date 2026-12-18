import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { compile } from '@tailwindcss/node'
import { uiCalendar } from '../../assets/js/components/calendar.js'
import { uiTree } from '../../assets/js/components/tree.js'
import { bindCssAnchor } from '../../assets/js/core/overlay.js'
import { assembleProductionPackage } from '../../scripts/release.js'

const root = resolve(import.meta.dirname, '../..')
const uiLocales = readdirSync(resolve(root, 'lang'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)

test('assets/css and dist/ui.css have zero class selectors, zero @apply, zero hardcoded colors outside theme.css, and keep theme vars inside @layer theme', () => {
    const raw = readFileSync(resolve(root, 'dist/ui.css'), 'utf8')
    const css = raw.replace(/\/\*[\s\S]*?\*\//g, '')
    assert.equal(/@apply\b/.test(css), false, 'dist/ui.css must not contain @apply')
    assert.equal(/\.ui-[a-z0-9-]+/i.test(css), false, 'dist/ui.css must not contain .ui-* classes')
    assert.equal(/\.dark\b/.test(css), false, 'dist/ui.css must not assume .dark class selector')
    assert.equal(
        /\.tableWrapper\b/.test(css),
        false,
        'dist/ui.css must not use .tableWrapper class',
    )
    for (const legacy of [
        '--color-muted:',
        '--color-secondary:',
        '--color-secondary-foreground:',
        '--color-accent:',
        '--color-accent-foreground:',
        '--color-input:',
        '--color-surface-foreground:',
        '--color-popover-foreground:',
        '--color-sidebar:',
        '--shadow-card:',
        '--color-background:',
        '--color-surface:',
        '--color-surface-subtle:',
        '--color-control:',
        '--color-control-hover:',
        '--color-popover:',
        '--color-foreground:',
        '--color-foreground-secondary:',
        '--color-muted-foreground:',
        '--color-disabled-foreground:',
        '--color-fill:',
        '--color-fill-subtle:',
        '--color-fill-hover:',
        '--color-fill-strong:',
        '--color-border:',
        '--color-border-subtle:',
        '--color-border-strong:',
        '--color-border-emphasis:',
        '--color-ring:',
        '--height-control-',
        '--size-icon-',
        '--size-avatar-',
        '--width-dialog-',
        '--text-control',
        '--text-title',
        '--radius-control',
        '--radius-panel:',
        '--radius-dialog:',
        '--radius-full:',
        '--shadow-panel:',
        '--shadow-popover:',
        '--duration-fast:',
        '--duration-normal:',
        '--duration-slow:',
        '--z-sticky:',
        '--z-sidebar:',
        '--z-toast:',
        '--z-tour:',
        '--ui-default-',
        '--ui-focus-ring',
        '--ui-invalid-ring',
        '--ui-surface-ring',
        '--ui-status-',
        '--_ui-',
        '--sidebar-width:',
        '--sidebar-bg:',
    ]) {
        assert.equal(
            css.includes(legacy),
            false,
            `dist/ui.css must not define or reference retired legacy token ${legacy}`,
        )
    }
    assert.match(css, /@theme default\b/)
    assert.match(css, /@layer theme\b/)
    assert.match(css, /@variant dark\b/)
    assert.match(css, /@layer components\b/)
    assert.equal(
        (css.match(/@layer components\b/g) || []).length,
        1,
        'dist/ui.css must merge all component styles into a single @layer components block',
    )
    assert.match(css, /light-dark\(/)

    const cssDir = resolve(root, 'assets/css')
    const walkCss = (dir) => {
        const files = []
        for (const entry of readdirSync(dir)) {
            const full = join(dir, entry)
            if (statSync(full).isDirectory()) files.push(...walkCss(full))
            else if (entry.endsWith('.css')) files.push(full)
        }
        return files
    }

    const allowedStatuses = new Set(['classic', 'info', 'success', 'warning', 'danger'])
    for (const file of walkCss(cssDir)) {
        const cleaned = readFileSync(file, 'utf8')
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/url\([^)]*\)/g, 'url()')
        // Verify zero class selectors in any selector prelude
        for (const match of cleaned.matchAll(/([^{};]+)\{/g)) {
            const prelude = match[1].trim()
            if (prelude.startsWith('@')) continue
            const withoutStrings = prelude.replace(/'[^']*'|"[^"]*"/g, '')
            assert.equal(
                /\.[a-zA-Z_-][a-zA-Z0-9_-]*/.test(withoutStrings),
                false,
                `${file} must not contain class selector: ${prelude}`,
            )
        }

        // Verify all [data-status='...'] use canonical 5 statuses
        for (const m of cleaned.matchAll(/data-status=['"]([^'"]+)['"]/g)) {
            assert.equal(
                allowedStatuses.has(m[1]),
                true,
                `${file} uses non-canonical data-status="${m[1]}"`,
            )
        }

        // Verify @variant dark is never nested inside a pseudo-element selector (invalid CSS after compilation)
        assert.equal(
            /::[a-z-]+[^{]*\{[^{}]*@variant\s+dark\b/.test(cleaned),
            false,
            `${file} must not nest @variant dark inside a pseudo-element selector`,
        )

        // Verify zero hardcoded colors outside theme.css
        if (!file.endsWith('theme.css')) {
            const withoutWhiteSpace = cleaned.replace(/white-space\s*:/g, 'ws:')
            assert.equal(
                /\brgba?\(|\bhsla?\(|#[0-9a-fA-F]{3,8}\b|(?<![a-zA-Z0-9_-])(white|black)(?![a-zA-Z0-9_-])/.test(
                    withoutWhiteSpace,
                ),
                false,
                `${file} must not hardcode colors outside theme.css`,
            )
        }
    }

    // Verify all 6 semantic palettes expose the canonical 5 public tokens in theme.css
    // (hover/active/soft-hover/ring status channels are derived dynamically on [data-status] in base.css)
    const themeCss = readFileSync(resolve(root, 'assets/css/theme.css'), 'utf8')
    const palettes = ['primary', 'classic', 'info', 'success', 'warning', 'danger']
    for (const palette of palettes) {
        for (const token of [
            `--color-${palette}:`,
            `--color-on-${palette}:`,
            `--background-color-${palette}-soft:`,
            `--border-color-${palette}-soft:`,
            `--text-color-${palette}:`,
        ]) {
            assert.equal(
                themeCss.includes(token),
                true,
                `assets/css/theme.css must define canonical palette token ${token}`,
            )
        }
    }

    // Verify prefers-reduced-motion keeps :root, :host specificity (not :where(:root, :host))
    const reducedMotionMatch = themeCss.match(
        /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\s*\}\n\}/,
    )
    assert.ok(reducedMotionMatch, 'assets/css/theme.css must define prefers-reduced-motion rule')
    assert.equal(
        reducedMotionMatch[1].includes(':where(:root, :host)'),
        false,
        'prefers-reduced-motion must use :root, :host rather than :where(:root, :host) so zero-specificity does not lose to @theme',
    )

    // Verify button-spinner inherits currentColor rather than --status-*
    const spinnerCss = readFileSync(resolve(root, 'assets/css/components/spinner.css'), 'utf8')
    const buttonSpinnerBlock = spinnerCss.match(/\[data-slot='button-spinner'\][^{]*\{[^}]*\}/)
    assert.ok(buttonSpinnerBlock, 'spinner.css must style button-spinner')
    assert.equal(
        buttonSpinnerBlock[0].includes('--status-'),
        false,
        'button-spinner must not consume --status-* (would break solid status button contrast)',
    )

    // Verify every root slot consuming --status-* is covered by base.css's :not([data-status]) isolation reset
    const baseCss = readFileSync(resolve(root, 'assets/css/base.css'), 'utf8')
    const resetMatch = baseCss.match(/:where\(([\s\S]*?)\):not\(\[data-status\]\)/)
    assert.ok(resetMatch, 'base.css must declare :not([data-status]) status isolation reset')
    const isolatedSlots = new Set(
        Array.from(resetMatch[1].matchAll(/\[data-slot='([^']+)'\]/g), (m) => m[1]),
    )
    const componentsDir = resolve(root, 'assets/css/components')
    for (const entry of readdirSync(componentsDir)) {
        if (!entry.endsWith('.css')) continue
        const content = readFileSync(join(componentsDir, entry), 'utf8').replace(
            /\/\*[\s\S]*?\*\//g,
            '',
        )
        // Track selector stack across nested CSS blocks so nested --status-* rules are validated too
        const stack = []
        let buf = ''
        for (let i = 0; i < content.length; i++) {
            const ch = content[i]
            if (ch === '{') {
                stack.push({ selector: buf.trim(), hasStatus: false })
                buf = ''
            } else if (ch === '}') {
                const frame = stack.pop()
                if (frame && (frame.hasStatus || buf.includes('--status-'))) {
                    const effective =
                        [...stack, frame].find((ancestor) =>
                            ancestor.selector.includes("[data-slot='"),
                        )?.selector ?? frame.selector
                    for (const sel of effective.split(',')) {
                        const firstSlot = sel.match(/\[data-slot='([^']+)'\]/)
                        if (!firstSlot) continue
                        const slotName = firstSlot[1]
                        const covered =
                            isolatedSlots.has(slotName) ||
                            Array.from(isolatedSlots).some((rootSlot) =>
                                slotName.startsWith(`${rootSlot}-`),
                            )
                        assert.equal(
                            covered,
                            true,
                            `${entry} slot [${slotName}] consumes --status-* without :not([data-status]) isolation in base.css`,
                        )
                    }
                }
                buf = ''
            } else {
                buf += ch
                if (stack.length > 0 && buf.includes('--status-')) {
                    stack[stack.length - 1].hasStatus = true
                }
            }
        }
    }
})

test('dist/ui.css compiles cleanly with Tailwind CSS v4 across .dark and [data-theme="dark"] strategies', async () => {
    const hostCss = `
        @import "tailwindcss";
        @custom-variant dark (&:where(.dark, .dark *));
        @import "./dist/ui.css";

        @theme {
            --color-primary: oklch(0.55 0.22 262);
            --color-on-primary: #ffffff;
            --text-color-primary: oklch(0.45 0.22 262);
        }
    `

    const compiler = await compile(hostCss, {
        base: root,
        onDependency() {},
    })

    const output = compiler.build([
        'bg-canvas',
        'bg-surface',
        'bg-surface-sunken',
        'bg-floating',
        'bg-field',
        'bg-muted',
        'bg-muted-hover',
        'bg-tooltip',
        'text-tooltip',
        'text-default',
        'text-secondary',
        'text-muted',
        'text-disabled',
        'border',
        'border-subtle',
        'border-default',
        'border-strong',
        'border-emphasis',
        'ring-default',
        'ring-focus',
        'ring-invalid',
        'border-focus',
        'bg-primary',
        'bg-primary-hover',
        'bg-primary-soft',
        'bg-primary-soft-hover',
        'border-primary-soft',
        'text-primary',
        'text-on-primary',
        'bg-info-soft',
        'text-success',
        'border-warning-soft',
        'bg-danger',
        'shadow-surface',
        'shadow-floating',
        'duration-fast',
        'ease-ui',
        'scheme-dark',
    ])

    assert.match(output, /--color-primary:\s*oklch\(0\.55 0\.22 262\)/)
    assert.match(output, /--color-on-primary:\s*#ffffff/)
    assert.match(output, /--text-color-primary:\s*oklch\(0\.45 0\.22 262\)/)
    assert.match(output, /--color-primary-hover:\s*light-dark\(/)
    assert.match(output, /--background-color-primary-soft:\s*light-dark\(/)
    assert.match(output, /--border-color-primary-soft:\s*light-dark\(/)
    assert.match(output, /\.bg-canvas\b/)
    assert.match(output, /\.bg-surface\b/)
    assert.match(output, /\.bg-surface-sunken\b/)
    assert.match(output, /\.bg-floating\b/)
    assert.match(output, /\.bg-field\b/)
    assert.match(output, /\.bg-muted\b/)
    assert.match(output, /\.bg-tooltip\b/)
    assert.match(output, /\.text-tooltip\b/)
    assert.match(output, /\.text-default\b/)
    assert.match(output, /\.text-secondary\b/)
    assert.match(output, /\.text-muted\b/)
    assert.match(output, /\.text-disabled\b/)
    assert.match(output, /\.border-subtle\b/)
    assert.match(output, /\.border-default\b/)
    assert.match(output, /\.border-strong\b/)
    assert.match(output, /\.border-emphasis\b/)
    assert.match(output, /\.ring-default\b/)
    assert.match(output, /\.ring-focus\b/)
    assert.match(output, /\.ring-invalid\b/)
    assert.match(output, /\.bg-primary\b/)
    assert.match(output, /\.bg-primary-soft\b/)
    assert.match(output, /\.border-primary-soft\b/)
    assert.match(output, /\.text-primary\b/)
    assert.match(output, /\.text-on-primary\b/)
    assert.match(output, /\.bg-info-soft\b/)
    assert.match(output, /\.text-success\b/)
    assert.match(output, /\.border-warning-soft\b/)
    assert.match(output, /\.bg-danger\b/)
    assert.match(output, /\.shadow-surface\b/)
    assert.match(output, /\.shadow-floating\b/)
    assert.match(output, /\.duration-fast\b/)
    assert.match(output, /\.ease-ui\b/)
    assert.match(output, /\.dark\b/)

    const attrDarkCompiler = await compile(
        `
        @import "tailwindcss";
        @custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
        @import "./dist/ui.css";
        `,
        { base: root, onDependency() {} },
    )
    const attrDarkOutput = attrDarkCompiler.build(['bg-primary'])
    assert.match(attrDarkOutput, /\[data-theme="dark"\]/)
    assert.equal(/\.dark\b/.test(attrDarkOutput), false)
})

test('dist/ui.js registers Alpine plugin idempotently with zero external dependencies', async () => {
    const mod = await import(new URL('../../dist/ui.js', import.meta.url))
    assert.equal(typeof mod.ui, 'function')
    assert.equal(typeof mod.default, 'function')

    const registered = []
    const directives = []
    const fakeAlpine = {
        data(name, factory) {
            registered.push([name, factory])
        },
        directive(name, handler) {
            directives.push([name, handler])
        },
    }

    mod.ui(fakeAlpine)
    mod.ui(fakeAlpine)

    assert.deepEqual(
        directives.map(([name]) => name),
        [],
    )

    const names = registered.map(([name]) => name)
    assert.deepEqual(names, [
        'uiDialog',
        'uiDrawer',
        'uiPopover',
        'uiMenu',
        'uiMenubar',
        'uiDisclosure',
        'uiAccordion',
        'uiTabs',
        'uiToggle',
        'uiToggleGroup',
        'uiToaster',
        'uiScrollArea',
        'uiSelect',
        'uiCommand',
        'uiCalendar',
        'uiTimePicker',
        'uiSlider',
        'uiNumberInput',
        'uiInputOtp',
        'uiTagsInput',
        'uiColorPicker',
        'uiRating',
        'uiPassword',
        'uiRadioGroup',
        'uiSidebar',
        'uiResizable',
        'uiCarousel',
        'uiMentions',
        'uiTree',
        'uiCascader',
        'uiTransfer',
        'uiDataTable',
        'uiCodeBlock',
        'uiMediaPreview',
        'uiMessageScroller',
        'uiQuestionnaire',
        'uiFileUpload',
        'uiAvatarImage',
        'uiPaginationJump',
        'uiTour',
    ])

    // Lazy canvas chunks register through window.__esoboyUi both before and after ui(Alpine)
    for (const chunk of ['cropper', 'signature']) {
        const chunkPath = resolve(root, `dist/chunks/${chunk}.js`)
        assert.equal(existsSync(chunkPath), true, `dist/chunks/${chunk}.js must exist`)
    }
    assert.equal(existsSync(resolve(root, 'dist/chunks/tour.js')), false)
    const prevWindow = globalThis.window
    try {
        const lazyRegistered = []
        const mockAlpine = {
            data(name, factory) {
                lazyRegistered.push([name, factory])
            },
        }
        globalThis.window = { Alpine: mockAlpine }
        const lazyMod = await import(new URL('../../assets/js/core/lazy.js', import.meta.url))
        const dummyFactory = () => ({})
        lazyMod.registerLazyComponent('uiMockLazyA', dummyFactory)
        assert.deepEqual(
            lazyRegistered.map(([n]) => n),
            ['uiMockLazyA'],
        )

        // Pre-Alpine queueing flushed when ui(Alpine) initializes
        const queuedRegistered = []
        const laterAlpine = {
            data(name, factory) {
                queuedRegistered.push([name, factory])
            },
        }
        globalThis.window = {}
        lazyMod.registerLazyComponent('uiMockLazyB', dummyFactory)
        lazyMod.flushLazyComponents(laterAlpine)
        assert.deepEqual(
            queuedRegistered.map(([n]) => n),
            ['uiMockLazyB'],
        )
    } finally {
        if (prevWindow === undefined) delete globalThis.window
        else globalThis.window = prevWindow
    }

    // Enforce bundle size budgets
    assert.ok(
        statSync(resolve(root, 'dist/ui.css')).size < 220 * 1024,
        'dist/ui.css must remain under 220 KB',
    )
    assert.ok(
        statSync(resolve(root, 'dist/ui.js')).size < 140 * 1024,
        'dist/ui.js must remain under 140 KB',
    )
    assert.ok(
        statSync(resolve(root, 'dist/editor.css')).size < 30 * 1024,
        'dist/editor.css must remain under 30 KB',
    )

    // Composite controls must unify on the `change` event (zero `ui-change`)
    const jsDir = resolve(root, 'assets/js')
    const walkJs = (dir) => {
        const files = []
        for (const entry of readdirSync(dir)) {
            const full = join(dir, entry)
            if (statSync(full).isDirectory()) files.push(...walkJs(full))
            else if (entry.endsWith('.js')) files.push(full)
        }
        return files
    }
    for (const file of walkJs(jsDir)) {
        const content = readFileSync(file, 'utf8')
        assert.equal(
            content.includes('ui-change'),
            false,
            `${file} must dispatch unified "change" instead of "ui-change"`,
        )
    }
    const uiJsBuilt = readFileSync(resolve(root, 'dist/ui.js'), 'utf8')
    assert.equal(
        uiJsBuilt.includes('ui-change'),
        false,
        'dist/ui.js must not contain legacy "ui-change" events',
    )
})

test('root package.json and independent editor/package.json respect architecture boundaries', () => {
    const rootPkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
    const editorPkg = JSON.parse(readFileSync(resolve(root, 'editor/package.json'), 'utf8'))

    const rootDeps = Object.keys({ ...rootPkg.dependencies, ...rootPkg.devDependencies })
    const editorDeps = Object.keys({ ...editorPkg.dependencies, ...editorPkg.devDependencies })

    assert.equal(
        rootDeps.some(
            (dep) => dep.startsWith('@tiptap/') || dep === 'react' || dep === 'embla-carousel',
        ),
        false,
        'Root package.json must not depend on Tiptap, React, or embla-carousel',
    )
    assert.equal(
        editorDeps.includes('@tiptap/starter-kit'),
        false,
        'editor/package.json must not depend on @tiptap/starter-kit',
    )
    assert.equal(
        editorDeps.some((dep) => dep === 'react' || dep === 'react-dom' || dep === '@tiptap/react'),
        false,
        'editor/package.json must stay zero-React',
    )
    assert.equal(
        editorDeps.includes('@tiptap/extension-emoji'),
        false,
        'editor/package.json must not include @tiptap/extension-emoji',
    )
    assert.equal(editorDeps.includes('@tiptap/core'), true)
    assert.equal(editorDeps.includes('@tiptap/markdown'), true)
    assert.equal(
        rootPkg.exports,
        undefined,
        'Private root package.json must not declare unused exports',
    )

    // Prebuilt standalone editor artifacts must be bundled in dist/ while keeping ui.css & ui.js isolated.
    assert.equal(existsSync(resolve(root, 'dist/editor.js')), true, 'dist/editor.js must exist')
    assert.equal(existsSync(resolve(root, 'dist/editor.css')), true, 'dist/editor.css must exist')
    const uiCss = readFileSync(resolve(root, 'dist/ui.css'), 'utf8')
    const uiJs = readFileSync(resolve(root, 'dist/ui.js'), 'utf8')
    assert.equal(uiCss.includes('esoboy-editor'), false, 'dist/ui.css must not bundle editor.css')
    assert.equal(uiJs.includes('esoboy-editor'), false, 'dist/ui.js must not bundle editor.js')
    const editorJs = readFileSync(resolve(root, 'dist/editor.js'), 'utf8')
    assert.equal(
        editorJs.includes('y-prosemirror'),
        false,
        'dist/editor.js must not bundle unused Yjs collaboration runtime',
    )
    assert.equal(
        editorJs.includes('RE2SyntaxException'),
        false,
        'dist/editor.js must not bundle unused re2js regex runtime',
    )

    assert.equal(
        existsSync(resolve(root, 'lang/cn')),
        false,
        'non-standard lang/cn directory must not exist',
    )

    // Verify dist/manifest.json & single-file standalone editor bundle (no ESM split waterfall)
    const manifest = JSON.parse(readFileSync(resolve(root, 'dist/manifest.json'), 'utf8'))
    assert.equal(manifest.version, 1)
    assert.equal('ui.css' in manifest.assets, false)
    assert.equal('ui.js' in manifest.assets, false)
    assert.equal('chunks/tour.js' in manifest.assets, false)
    for (const file of ['editor.js', 'editor.css', 'chunks/cropper.js', 'chunks/signature.js']) {
        assert.match(
            manifest.assets[file]?.hash ?? '',
            /^[0-9a-f]{32}$/,
            `dist/manifest.json must record sha256 hash prefix for ${file}`,
        )
    }
    assert.equal(
        existsSync(resolve(root, 'dist/editor')),
        false,
        'dist/editor split chunk directory must not exist when editor is bundled as a single ESM file',
    )
})

test('all component Blade templates have zero default class attributes, zero .ui-* names, and zero internal @livewire', () => {
    const viewsDir = resolve(root, 'resources/views/components')
    const partialsDir = resolve(root, 'resources/views/partials')
    const walk = (dir) => {
        const files = []
        for (const entry of readdirSync(dir)) {
            const full = join(dir, entry)
            if (statSync(full).isDirectory()) files.push(...walk(full))
            else if (entry.endsWith('.blade.php')) files.push(full)
        }
        return files
    }

    const templates = walk(viewsDir)
    const partials = existsSync(partialsDir) ? walk(partialsDir) : []
    assert.ok(templates.length > 0, 'Expected component Blade templates to exist')

    const namesRaw = readFileSync(resolve(root, 'resources/icons/names.php'), 'utf8')
    const catalogIcons = new Set(Array.from(namesRaw.matchAll(/'([a-z0-9-]+)'/g), (m) => m[1]))
    assert.ok(catalogIcons.size > 1000, 'Expected sharded Lucide icon catalog to contain icons')
    assert.equal(existsSync(resolve(root, 'resources/icons/core.php')), true)
    assert.equal(existsSync(resolve(root, 'resources/icons/chunks')), true)
    assert.equal(existsSync(resolve(root, 'resources/icons/catalog.php')), false)

    const overlayCloseWrappers = new Set([
        'dialog/close.blade.php',
        'drawer/close.blade.php',
        'sheet/close.blade.php',
        'popover/close.blade.php',
        'alert-dialog/action.blade.php',
        'alert-dialog/cancel.blade.php',
        'toast/close.blade.php',
    ])

    for (const file of [...templates, ...partials]) {
        const isComponent = file.startsWith(viewsDir)
        const rel = isComponent ? file.slice(viewsDir.length + 1).replaceAll('\\', '/') : ''
        const content = readFileSync(file, 'utf8')
        assert.equal(/\bclass\s*=/.test(content), false, `${file} must not hardcode class="..."`)
        assert.equal(/->class\(/.test(content), false, `${file} must not call ->class(...)`)
        assert.equal(/\.ui-[a-z0-9-]+/i.test(content), false, `${file} must not reference .ui-*`)
        assert.equal(/@livewire\b/i.test(content), false, `${file} must not nest @livewire`)
        assert.equal(
            content.includes('ui-change'),
            false,
            `${file} must not reference legacy ui-change event`,
        )
        assert.equal(
            /<button\b[^>]*data-slot="[^"]*trigger"/.test(content),
            false,
            `${file} must use <div> instead of <button> for trigger layout`,
        )
        if (rel !== 'pagination/jump.blade.php') {
            assert.equal(
                /<input\b[^>]*type="hidden"/.test(content),
                false,
                `${file} must not render hidden inputs for native HTML form submission`,
            )
        }
        assert.equal(
            /<button\b[^>]*data-slot="select-clear"[^>]*tabindex="-1"/.test(content) ||
                /<button\b[^>]*tabindex="-1"[^>]*data-slot="select-clear"/.test(content),
            false,
            `${file} must keep select-clear keyboard focusable`,
        )
        if (content.includes('data-slot="progress"')) {
            assert.equal(
                content.includes('data-slot="progress-track"'),
                true,
                `${file} must wrap progress-indicator inside progress-track`,
            )
        }
        if (isComponent && overlayCloseWrappers.has(rel)) {
            assert.equal(
                /<span\b/.test(content),
                false,
                `${file} must use <div> instead of <span> for overlay close/action wrapper`,
            )
        }
        // Every static <x-ui::icon name="..."> must exist in the Lucide icon catalog
        for (const match of content.matchAll(/<x-ui::icon\b[^>]*\bname=["']([a-z0-9-]+)["']/g)) {
            assert.equal(
                catalogIcons.has(match[1]),
                true,
                `${file} references unknown Lucide icon "${match[1]}"`,
            )
        }
        // Delegator templates without @props must not enable @blaze(fold: true)
        if (
            isComponent &&
            content.includes('@blaze(fold: true)') &&
            !content.includes('@props') &&
            /<x-ui::[a-z0-9.-]+[^>]*\{\{\s*\$attributes/.test(content)
        ) {
            assert.fail(
                `${file} delegates $attributes to another <x-ui::*> without @props and must use @blaze instead of @blaze(fold: true)`,
            )
        }
    }
})

test('editor dictionaries cover the UI locales and preserve all message placeholders', () => {
    const load = (tag) =>
        JSON.parse(readFileSync(resolve(root, 'editor/src/locales', `${tag}.json`), 'utf8'))
    const english = load('en')
    const placeholders = (text) => (text.match(/:\w+/g) ?? []).sort()

    for (const locale of uiLocales) {
        const messages = load(locale.replace('_', '-'))
        assert.deepEqual(Object.keys(messages), Object.keys(english), locale)
        for (const [key, text] of Object.entries(messages)) {
            assert.ok(text.trim(), `${locale}.${key}`)
            assert.deepEqual(placeholders(text), placeholders(english[key]), `${locale}.${key}`)
        }
        assert.equal(existsSync(resolve(root, 'lang', locale, 'editor.json')), false)
        assert.equal(existsSync(resolve(root, 'lang', locale, 'editor.php')), false)
    }
})

test('production package assembler bundles only Laravel runtime assets and excludes dev files', () => {
    const tempBase = mkdtempSync(join(tmpdir(), 'esoboy-ui-pkg-'))
    const outDir = join(tempBase, 'package')
    try {
        assembleProductionPackage({ rootDir: root, outputDir: outDir })

        const topEntries = readdirSync(outDir).sort()
        assert.deepEqual(topEntries, [
            'LICENSE',
            'README.md',
            'composer.json',
            'dist',
            'lang',
            'resources',
            'routes',
            'src',
        ])

        const resourceEntries = readdirSync(join(outDir, 'resources')).sort()
        assert.deepEqual(resourceEntries, ['boost', 'icons', 'views'])

        const distEntries = readdirSync(join(outDir, 'dist')).sort()
        assert.deepEqual(distEntries, [
            'chunks',
            'editor.css',
            'editor.js',
            'manifest.json',
            'ui.css',
            'ui.js',
        ])

        const prodManifest = JSON.parse(readFileSync(join(outDir, 'composer.json'), 'utf8'))
        assert.equal(prodManifest.name, 'esoboy/ui')
        assert.equal(prodManifest['require-dev'], undefined)
        assert.equal(prodManifest['autoload-dev'], undefined)
        assert.equal(prodManifest.scripts, undefined)
        assert.equal(prodManifest.require['endroid/qr-code'], undefined)
        assert.equal(typeof prodManifest.suggest?.['endroid/qr-code'], 'string')
        assert.equal(existsSync(join(outDir, 'assets')), false)
        assert.ok(uiLocales.includes('en') && uiLocales.includes('zh_CN'))
        for (const locale of uiLocales) {
            assert.equal(existsSync(join(outDir, 'lang', locale, 'ui.php')), true, locale)
        }
        assert.equal(existsSync(join(outDir, 'lang/cn')), false)
        assert.equal(existsSync(join(outDir, 'resources/icons/names.php')), true)
        assert.equal(existsSync(join(outDir, 'resources/icons/core.php')), true)
        assert.equal(existsSync(join(outDir, 'resources/icons/chunks')), true)
        assert.equal(existsSync(join(outDir, 'resources/icons/catalog.php')), false)
        assert.equal(existsSync(join(outDir, 'resources/boost/guidelines/core.blade.php')), true)
        assert.equal(
            existsSync(join(outDir, 'resources/boost/skills/esoboy-ui-development/SKILL.md')),
            true,
        )
        assert.equal(
            existsSync(
                join(
                    outDir,
                    'resources/boost/skills/esoboy-ui-development/references/components.md',
                ),
            ),
            true,
        )
    } finally {
        rmSync(tempBase, { recursive: true, force: true })
    }

    // Verify all icon names in Boost component reference exist in sharded Lucide catalog
    const namesRaw = readFileSync(resolve(root, 'resources/icons/names.php'), 'utf8')
    const catalogIcons = new Set(Array.from(namesRaw.matchAll(/'([a-z0-9-]+)'/g), (m) => m[1]))
    const boostRef = readFileSync(
        resolve(root, 'resources/boost/skills/esoboy-ui-development/references/components.md'),
        'utf8',
    )
    for (const m of boostRef.matchAll(
        /<x-ui::(?:icon|icon-select\.option)\b[^>]*\bname=["']([a-z0-9-]+)["']/g,
    )) {
        assert.equal(
            catalogIcons.has(m[1]),
            true,
            `Boost reference uses unknown Lucide icon "${m[1]}"`,
        )
    }
})

test('pure-container trigger and close wrappers stay unstyled and never target nested components', () => {
    const cssDir = resolve(root, 'assets/css')
    const cssFiles = [
        resolve(cssDir, 'base.css'),
        ...readdirSync(resolve(cssDir, 'components'))
            .filter((name) => name.endsWith('.css'))
            .map((name) => resolve(cssDir, 'components', name)),
    ]

    const unstyledWrapperSlots = [
        'dialog-trigger',
        'alert-dialog-trigger',
        'dialog-close',
        'alert-dialog-action',
        'alert-dialog-cancel',
        'drawer-trigger',
        'drawer-close',
        'sheet-trigger',
        'sheet-close',
        'popover-trigger',
        'popover-close',
        'tooltip-trigger',
        'hover-card-trigger',
        'dropdown-menu-trigger',
        'context-menu-trigger',
        'collapsible-trigger',
        'tour-trigger',
        'sidebar-trigger',
    ]

    for (const file of cssFiles) {
        const css = readFileSync(file, 'utf8')
        for (const slot of unstyledWrapperSlots) {
            assert.equal(
                css.includes(`[data-slot='${slot}']`),
                false,
                `${file} must not style pure-container wrapper [data-slot='${slot}']`,
            )
        }
    }

    const dialogCss = readFileSync(resolve(cssDir, 'components/dialog.css'), 'utf8')
    assert.equal(
        /\[data-slot='alert-dialog-footer'\][\s\S]*?\[data-slot='button'\]/.test(dialogCss),
        false,
        'dialog.css must not target nested [data-slot="button"] inside alert-dialog-footer wrappers',
    )

    const baseCss = readFileSync(resolve(cssDir, 'base.css'), 'utf8')
    assert.equal(
        /\)\[data-custom-trigger\]\s*\{[^}]*display\s*:/.test(baseCss),
        false,
        'base.css must not force layout display styles on [data-custom-trigger] containers',
    )

    const selectCss = readFileSync(resolve(cssDir, 'components/select.css'), 'utf8')
    assert.equal(
        /\[data-slot='(?:select|icon-select)-trigger'\]\s+svg/.test(selectCss),
        false,
        'select.css must exclude [data-custom-trigger] when styling trigger SVGs',
    )

    const fieldCss = readFileSync(resolve(cssDir, 'components/field.css'), 'utf8')
    const fieldGroupBlock = fieldCss.match(/\[data-slot='field-group'\][^{]*\{[^}]*\}/)
    assert.ok(fieldGroupBlock, 'field.css must style field-group')
    assert.equal(
        /container-type\s*:/.test(fieldGroupBlock[0]),
        false,
        'field-group must not declare unused container-type (creates a containing block for fixed ancestors)',
    )
})

test('popover Blade templates use native CSS Anchor Positioning with zero x-anchor or JS anchor runtime', () => {
    const viewsDir = resolve(root, 'resources/views/components')
    const walk = (dir) => {
        const files = []
        for (const entry of readdirSync(dir)) {
            const full = join(dir, entry)
            if (statSync(full).isDirectory()) files.push(...walk(full))
            else if (entry.endsWith('.blade.php')) files.push(full)
        }
        return files
    }
    for (const file of walk(viewsDir)) {
        const content = readFileSync(file, 'utf8')
        assert.equal(
            content.includes('x-anchor') || content.includes('x-ui-anchor'),
            false,
            `${file} must use native CSS Anchor Positioning via data-side/data-align/data-offset instead of x-anchor`,
        )
    }

    assert.equal(
        existsSync(resolve(root, 'assets/js/core/anchor.js')),
        false,
        'legacy assets/js/core/anchor.js must be removed in favor of native CSS Anchor Positioning',
    )

    const baseCss = readFileSync(resolve(root, 'assets/css/base.css'), 'utf8')
    assert.match(baseCss, /--anchor-width:\s*anchor-size\(width\)/)
    assert.match(baseCss, /position-try-fallbacks:\s*flip-block,\s*flip-inline/)
    assert.match(baseCss, /position-area:\s*self-block-end/)

    const anchorEl = { isConnected: true, style: { anchorName: '' } }
    const panelProps = new Map()
    const panelEl = {
        isConnected: true,
        dataset: { offset: '8' },
        style: {
            positionAnchor: '',
            getPropertyValue: (k) => panelProps.get(k) ?? '',
            setProperty: (k, v) => panelProps.set(k, v),
        },
    }
    bindCssAnchor(anchorEl, panelEl)
    assert.match(anchorEl.style.anchorName, /^--ui-anchor-\d+$/)
    assert.equal(panelEl.style.positionAnchor, anchorEl.style.anchorName)
    assert.equal(panelProps.get('--ui-anchor-offset'), '8px')

    for (const rel of [
        'tooltip/index.blade.php',
        'hover-card/index.blade.php',
        'media-preview/index.blade.php',
        'media-preview/content.blade.php',
    ]) {
        const tpl = readFileSync(resolve(viewsDir, rel), 'utf8')
        assert.equal(
            /x-on:keydown[^=]*\.window/.test(tpl),
            false,
            `${rel} must not statically register per-instance window keydown listeners`,
        )
    }
})

test('uiCalendar caches days/weeks/activeDayIso and lazily mounts popover grids; uiTree computes O(N) selection and filter sets accurately', () => {
    const picker = uiCalendar({ value: '2026-05-15', popover: true })
    picker.$root = { matches: () => false }
    assert.equal(picker.panelMounted, false)
    assert.deepEqual(picker.weeks, [])
    picker.panelMounted = true
    const firstDays = picker.days
    const secondDays = picker.days
    assert.equal(firstDays, secondDays, 'uiCalendar.days must reuse cached array for same month')
    assert.equal(picker.weeks.length, 6)
    assert.equal(picker.activeDayIso, '2026-05-15')
    assert.equal(picker.dayTabIndex({ iso: '2026-05-15', disabled: false }), 0)
    assert.equal(picker.dayTabIndex({ iso: '2026-05-16', disabled: false }), -1)

    const tree = uiTree({
        checkable: true,
        multiple: true,
        cascade: true,
        value: ['leaf-1'],
        nodes: {
            root: {
                value: 'root',
                label: 'Engineering',
                parent: null,
                children: ['sub', 'leaf-3'],
            },
            sub: {
                value: 'sub',
                label: 'Frontend',
                parent: 'root',
                children: ['leaf-1', 'leaf-2'],
            },
            'leaf-1': { value: 'leaf-1', label: 'Alpine', parent: 'sub', children: [] },
            'leaf-2': { value: 'leaf-2', label: 'Tailwind', parent: 'sub', children: [] },
            'leaf-3': {
                value: 'leaf-3',
                label: 'Laravel',
                parent: 'root',
                children: [],
                disabled: true,
            },
        },
    })

    assert.equal(tree.isSelected('leaf-1'), true)
    assert.equal(tree.isSelected('leaf-2'), false)
    assert.equal(tree.isIndeterminate('sub'), true)
    assert.equal(tree.isIndeterminate('root'), true)
    assert.equal(tree.isIndeterminate('leaf-1'), false)

    tree.query = 'tail'
    assert.equal(tree.matchesFilter('leaf-2'), true)
    assert.equal(tree.matchesFilter('sub'), true)
    assert.equal(tree.matchesFilter('root'), true)
    assert.equal(tree.matchesFilter('leaf-1'), false)
    assert.equal(tree.visibleNodeCount, 3)

    const treeNodeTpl = readFileSync(
        resolve(root, 'resources/views/partials/tree-node.blade.php'),
        'utf8',
    )
    assert.equal(
        treeNodeTpl.includes(
            `'x-effect' => $hasChildren ? "\\$el.indeterminate = isIndeterminate({$nodeIdJs})" : null`,
        ),
        true,
        'tree-node partial must only attach indeterminate x-effect to non-leaf nodes',
    )
})
