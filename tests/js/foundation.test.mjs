import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { compile } from '@tailwindcss/node'
import { assembleProductionPackage } from '../../scripts/release.js'

const root = resolve(import.meta.dirname, '../..')

test('resources/css and dist/ui.css have zero class selectors, zero @apply, zero hardcoded colors outside theme.css, and keep theme vars inside @layer theme', () => {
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
    ]) {
        assert.equal(
            css.includes(legacy),
            false,
            `dist/ui.css must not define deprecated legacy token ${legacy}`,
        )
    }
    assert.match(css, /@theme default\b/)
    assert.match(css, /@layer theme\b/)
    assert.match(css, /@variant dark\b/)
    assert.match(css, /@layer components\b/)

    const cssDir = resolve(root, 'resources/css')
    const walkCss = (dir) => {
        const files = []
        for (const entry of readdirSync(dir)) {
            const full = join(dir, entry)
            if (statSync(full).isDirectory()) files.push(...walkCss(full))
            else if (entry.endsWith('.css')) files.push(full)
        }
        return files
    }

    const allowedStatuses = new Set(['neutral', 'info', 'success', 'warning', 'danger'])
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
})

test('dist/ui.css compiles cleanly with Tailwind CSS v4 across .dark and [data-theme="dark"] strategies', async () => {
    const hostCss = `
        @import "tailwindcss";
        @custom-variant dark (&:where(.dark, .dark *));
        @import "./dist/ui.css";

        @theme {
            --color-primary: oklch(0.55 0.22 262);
        }
    `

    const compiler = await compile(hostCss, {
        base: root,
        onDependency() {},
    })

    const output = compiler.build([
        'bg-primary',
        'bg-primary-hover',
        'text-primary-foreground',
        'bg-surface',
        'bg-surface-subtle',
        'bg-fill',
        'text-foreground-secondary',
        'border-border',
        'border-border-strong',
        'bg-info-subtle',
        'text-success-text',
        'border-warning-border',
        'bg-danger-hover',
        'rounded-control',
        'rounded-full',
        'shadow-popover',
    ])

    assert.match(output, /--color-primary:\s*oklch\(0\.55 0\.22 262\)/)
    assert.match(output, /\.bg-primary\b/)
    assert.match(output, /\.bg-surface\b/)
    assert.match(output, /\.bg-surface-subtle\b/)
    assert.match(output, /\.bg-fill\b/)
    assert.match(output, /\.border-border-strong\b/)
    assert.match(output, /\.bg-info-subtle\b/)
    assert.match(output, /\.text-success-text\b/)
    assert.match(output, /\.border-warning-border\b/)
    assert.match(output, /\.bg-danger-hover\b/)
    assert.match(output, /\.rounded-control\b/)
    assert.match(output, /\.shadow-popover\b/)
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
    const fakeAlpine = {
        data(name, factory) {
            registered.push([name, factory])
        },
    }

    mod.ui(fakeAlpine)
    mod.ui(fakeAlpine)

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
        'uiTour',
        'uiQuestionnaire',
        'uiCropper',
        'uiSignature',
        'uiEditor',
        'uiFileUpload',
        'uiAvatarImage',
        'uiButtonLoading',
        'uiSelection',
    ])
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
    assert.equal(rootPkg.exports['.'], './dist/ui.js')
    assert.equal(rootPkg.exports['./css'], './dist/ui.css')
    assert.equal(rootPkg.exports['./editor'], './dist/editor.js')
    assert.equal(rootPkg.exports['./editor/css'], './dist/editor.css')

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

    // Editor locales must live inside editor/src/locales/ and stay completely out of component library lang/.
    const editorEn = JSON.parse(readFileSync(resolve(root, 'editor/src/locales/en.json'), 'utf8'))
    const editorZh = JSON.parse(
        readFileSync(resolve(root, 'editor/src/locales/zh-CN.json'), 'utf8'),
    )
    assert.deepEqual(Object.keys(editorZh), Object.keys(editorEn))
    assert.equal(existsSync(resolve(root, 'lang/en/editor.json')), false)
    assert.equal(existsSync(resolve(root, 'lang/cn/editor.json')), false)
    assert.equal(existsSync(resolve(root, 'lang/en/editor.php')), false)
    assert.equal(existsSync(resolve(root, 'lang/cn/editor.php')), false)
})

test('all component Blade templates have zero default class attributes, zero .ui-* names, and zero internal @livewire', () => {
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

    const templates = walk(viewsDir)
    assert.ok(templates.length > 0, 'Expected component Blade templates to exist')

    const overlayCloseWrappers = new Set([
        'dialog/close.blade.php',
        'drawer/close.blade.php',
        'sheet/close.blade.php',
        'alert-dialog/action.blade.php',
        'alert-dialog/cancel.blade.php',
        'toast/close.blade.php',
    ])

    for (const file of templates) {
        const rel = file.slice(viewsDir.length + 1).replaceAll('\\', '/')
        const content = readFileSync(file, 'utf8')
        assert.equal(/\bclass\s*=/.test(content), false, `${file} must not hardcode class="..."`)
        assert.equal(/->class\(/.test(content), false, `${file} must not call ->class(...)`)
        assert.equal(/\.ui-[a-z0-9-]+/i.test(content), false, `${file} must not reference .ui-*`)
        assert.equal(/@livewire\b/i.test(content), false, `${file} must not nest @livewire`)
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
        if (overlayCloseWrappers.has(rel)) {
            assert.equal(
                /<span\b/.test(content),
                false,
                `${file} must use <div> instead of <span> for overlay close/action wrapper`,
            )
        }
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
        assert.deepEqual(distEntries, ['editor.css', 'editor.js', 'ui.css', 'ui.js'])

        const prodManifest = JSON.parse(readFileSync(join(outDir, 'composer.json'), 'utf8'))
        assert.equal(prodManifest.name, 'esoboy/ui')
        assert.equal(prodManifest['require-dev'], undefined)
        assert.equal(prodManifest['autoload-dev'], undefined)
        assert.equal(prodManifest.scripts, undefined)
        assert.equal(existsSync(join(outDir, 'resources/icons/catalog.php')), true)
        assert.equal(
            existsSync(join(outDir, 'resources/boost/skills/esoboy-ui-development/SKILL.md')),
            true,
        )
    } finally {
        rmSync(tempBase, { recursive: true, force: true })
    }
})
