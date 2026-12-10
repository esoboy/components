import { build, transform } from 'esbuild'
import { execFileSync } from 'node:child_process'
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { buildIcons } from './icons.js'

mkdirSync('dist', { recursive: true })

function unwrapComponentsLayer(css, label = '') {
    const stripped = css.replace(/^(?:\s|\/\*[\s\S]*?\*\/)+/, '').trim()
    const match = /^@layer\s+components\s*\{/.exec(stripped)
    if (!match) {
        return stripped
    }

    let depth = 0
    let closeIndex = -1
    for (let i = match[0].length - 1; i < stripped.length; i++) {
        if (stripped[i] === '{') depth += 1
        else if (stripped[i] === '}') {
            depth -= 1
            if (depth === 0) {
                closeIndex = i
                break
            }
        }
    }

    if (closeIndex !== stripped.length - 1) {
        throw new Error(
            `Expected single top-level @layer components block in ${label || 'CSS file'}`,
        )
    }

    return stripped.slice(match[0].length, closeIndex).trim()
}

// 1. Assemble & compact single pre-Tailwind CSS source file (dist/ui.css)
async function buildCss() {
    const themeCss = readFileSync('assets/css/theme.css', 'utf8').trim()
    const componentParts = [
        unwrapComponentsLayer(readFileSync('assets/css/base.css', 'utf8'), 'assets/css/base.css'),
    ]

    const componentsDir = 'assets/css/components'
    if (existsSync(componentsDir)) {
        const files = readdirSync(componentsDir)
            .filter((file) => file.endsWith('.css'))
            .sort()

        for (const file of files) {
            const path = join(componentsDir, file)
            const content = unwrapComponentsLayer(readFileSync(path, 'utf8'), path)
            if (content) {
                componentParts.push(content)
            }
        }
    }

    const rawCombined = `${themeCss}\n\n@layer components {\n${componentParts.join('\n')}\n}\n`
    const compacted = await transform(rawCombined, {
        loader: 'css',
        minify: true,
        charset: 'utf8',
        legalComments: 'none',
    })
    const combined = compacted.code.trimEnd() + '\n'
    const layerCount = (combined.match(/@layer components\b/g) || []).length
    if (layerCount !== 1) {
        throw new Error(
            `Expected exactly 1 @layer components block in dist/ui.css, found ${layerCount}`,
        )
    }
    writeFileSync('dist/ui.css', combined, 'utf8')
    console.log(
        JSON.stringify({
            artifact: 'dist/ui.css',
            bytes: Buffer.byteLength(combined),
        }),
    )
}

// 2. Bundle zero-dependency ESM Alpine plugin (dist/ui.js) + Strategy A lazy chunks (dist/chunks/*.js)
async function buildJs() {
    const result = await build({
        entryPoints: ['assets/js/index.js'],
        bundle: true,
        minify: true,
        format: 'esm',
        target: 'es2022',
        charset: 'utf8',
        write: false,
        splitting: false,
        metafile: true,
        outfile: 'dist/ui.js',
        legalComments: 'none',
    })

    const output = result.outputFiles[0]
    if (!output) {
        throw new Error('Failed to build dist/ui.js')
    }

    const externalImports = Object.values(result.metafile.outputs).flatMap((out) => out.imports)
    if (externalImports.length > 0) {
        throw new Error(
            `External runtime imports are forbidden in dist/ui.js: ${externalImports.map((i) => i.path).join(', ')}`,
        )
    }

    writeFileSync('dist/ui.js', output.contents)
    console.log(
        JSON.stringify({
            artifact: 'dist/ui.js',
            bytes: output.contents.length,
        }),
    )

    // Build Strategy A lazy chunks (loaded on-demand via @assets & UiAssets)
    rmSync('dist/chunks', { recursive: true, force: true })
    mkdirSync('dist/chunks', { recursive: true })

    for (const chunkName of ['cropper', 'signature', 'tour']) {
        const chunkRes = await build({
            entryPoints: [`assets/js/chunks/${chunkName}.js`],
            bundle: true,
            minify: true,
            format: 'esm',
            target: 'es2022',
            charset: 'utf8',
            write: false,
            splitting: false,
            metafile: true,
            outfile: `dist/chunks/${chunkName}.js`,
            legalComments: 'none',
        })
        const chunkOut = chunkRes.outputFiles[0]
        if (!chunkOut) {
            throw new Error(`Failed to build dist/chunks/${chunkName}.js`)
        }
        const chunkExternal = Object.values(chunkRes.metafile.outputs).flatMap((o) => o.imports)
        if (chunkExternal.length > 0) {
            throw new Error(
                `External runtime imports are forbidden in dist/chunks/${chunkName}.js: ${chunkExternal.map((i) => i.path).join(', ')}`,
            )
        }
        const outPath = `dist/chunks/${chunkName}.js`
        writeFileSync(outPath, chunkOut.contents)
        console.log(
            JSON.stringify({
                artifact: outPath,
                bytes: chunkOut.contents.length,
            }),
        )
    }
}

// 3. Sync prebuilt standalone editor artifacts (including ESM dynamic chunks) into dist/
function syncEditorArtifacts() {
    const editorDist = 'editor/dist'
    if (existsSync(editorDist)) {
        rmSync('dist/editor', { recursive: true, force: true })
        for (const file of ['editor.css', 'editor.js']) {
            const source = join(editorDist, file)
            if (existsSync(source)) {
                copyFileSync(source, join('dist', file))
            }
        }
        const chunksDir = join(editorDist, 'editor')
        if (existsSync(chunksDir)) {
            mkdirSync('dist/editor', { recursive: true })
            for (const entry of readdirSync(chunksDir).sort()) {
                if (!entry.endsWith('.js')) continue
                copyFileSync(join(chunksDir, entry), join('dist/editor', entry))
            }
        }
    }

    for (const file of ['editor.css', 'editor.js']) {
        const target = `dist/${file}`
        if (!existsSync(target)) {
            throw new Error(
                `Missing ${target}. Run "npm --prefix editor run build" to generate standalone editor artifacts.`,
            )
        }
        console.log(
            JSON.stringify({
                artifact: target,
                bytes: statSync(target).size,
            }),
        )
    }
}

function collectLazyAssets() {
    const files = []
    for (const top of ['editor.css', 'editor.js']) {
        if (existsSync(`dist/${top}`)) files.push(top)
    }
    for (const dir of ['editor', 'chunks']) {
        const fullDir = join('dist', dir)
        if (!existsSync(fullDir)) continue
        for (const entry of readdirSync(fullDir).sort()) {
            if (entry.endsWith('.js') || entry.endsWith('.css')) {
                files.push(`${dir}/${entry}`)
            }
        }
    }
    return files
}

function computeXxh128Hashes(files) {
    if (!files.length) return {}
    try {
        const phpSource = `<?php
$files = ${JSON.stringify(files)};
$out = [];
foreach ($files as $f) {
    $p = 'dist/' . $f;
    if (is_file($p)) {
        $out[$f] = hash_file('xxh128', $p);
    }
}
echo json_encode($out);
`
        const raw = execFileSync('php', [], {
            input: phpSource,
            encoding: 'utf8',
            shell: process.platform === 'win32',
            stdio: ['pipe', 'pipe', 'ignore'],
        })
        const parsed = JSON.parse(raw)
        return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
        return {}
    }
}

// 4. Write dist/manifest.json for UiAssets (never includes ui.css / ui.js)
function buildManifest() {
    const files = collectLazyAssets()
    const hashes = computeXxh128Hashes(files)
    const assets = {}

    for (const file of files) {
        const mime = file.endsWith('.css')
            ? 'text/css; charset=utf-8'
            : 'text/javascript; charset=utf-8'
        assets[file] = {
            hash: typeof hashes[file] === 'string' ? hashes[file] : '',
            mime,
            bytes: statSync(join('dist', file)).size,
        }
    }

    const json = JSON.stringify({ version: 1, assets }, null, 2) + '\n'
    mkdirSync(dirname('dist/manifest.json'), { recursive: true })
    writeFileSync('dist/manifest.json', json, 'utf8')
    console.log(
        JSON.stringify({
            artifact: 'dist/manifest.json',
            entries: files.length,
        }),
    )
}

await buildCss()
await buildJs()
buildIcons()
syncEditorArtifacts()
buildManifest()
