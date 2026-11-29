import { build } from 'esbuild'
import {
    copyFileSync,
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { buildIcons } from './icons.js'

mkdirSync('dist', { recursive: true })

// 1. Assemble single pre-Tailwind CSS source file (dist/ui.css)
function buildCss() {
    const parts = [
        readFileSync('resources/css/theme.css', 'utf8').trim(),
        readFileSync('resources/css/base.css', 'utf8').trim(),
    ]

    const componentsDir = 'resources/css/components'
    if (existsSync(componentsDir)) {
        const files = readdirSync(componentsDir)
            .filter((file) => file.endsWith('.css'))
            .sort()

        for (const file of files) {
            const content = readFileSync(join(componentsDir, file), 'utf8').trim()
            if (content) {
                parts.push(`/* Component: ${file} */\n${content}`)
            }
        }
    }

    const combined = parts.join('\n\n') + '\n'
    writeFileSync('dist/ui.css', combined, 'utf8')
    console.log(
        JSON.stringify({
            artifact: 'dist/ui.css',
            bytes: Buffer.byteLength(combined),
        }),
    )
}

// 2. Bundle zero-dependency ESM Alpine plugin (dist/ui.js)
async function buildJs() {
    const result = await build({
        entryPoints: ['resources/js/index.js'],
        bundle: true,
        minify: true,
        format: 'esm',
        target: 'es2022',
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
}

// 3. Sync prebuilt standalone editor artifacts into dist/ (kept strictly separate from ui.css / ui.js)
function syncEditorArtifacts() {
    for (const file of ['editor.css', 'editor.js']) {
        const source = `editor/dist/${file}`
        const target = `dist/${file}`
        if (existsSync(source)) {
            copyFileSync(source, target)
        }
        if (!existsSync(target)) {
            throw new Error(
                `Missing ${target}. Run "npm --prefix editor run build" to generate standalone editor artifacts.`,
            )
        }
        const contents = readFileSync(target)
        console.log(
            JSON.stringify({
                artifact: target,
                bytes: contents.length,
            }),
        )
    }
}

buildCss()
await buildJs()
buildIcons()
syncEditorArtifacts()
