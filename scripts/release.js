import {
    copyFileSync,
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    renameSync,
    rmSync,
    writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PRODUCTION_PATHS = [
    'README.md',
    'LICENSE',
    'src',
    'routes',
    'lang',
    'resources',
    'dist/ui.css',
    'dist/ui.js',
    'dist/editor.css',
    'dist/editor.js',
]

const REQUIRED_PRODUCTION_FILES = [
    'resources/icons/catalog.php',
    'resources/boost/guidelines/core.blade.php',
    'resources/boost/skills/esoboy-ui-development/SKILL.md',
]

const PRODUCTION_MANIFEST_KEYS = [
    'name',
    'description',
    'keywords',
    'type',
    'license',
    'require',
    'autoload',
    'extra',
    'minimum-stability',
    'prefer-stable',
]

export function buildProductionManifest(developmentManifest) {
    const manifest = {}
    for (const key of PRODUCTION_MANIFEST_KEYS) {
        if (developmentManifest[key] !== undefined) {
            manifest[key] = developmentManifest[key]
        }
    }
    return manifest
}

/**
 * Assemble a clean, self-contained Laravel Composer production package in `build/package/`.
 * Only Laravel runtime PHP/Blade/lang/routes/icons/Boost skills and prebuilt `dist/` assets
 * are included — zero dev sources, tests, editor workspace, or build tooling enter the package.
 */
export function assembleProductionPackage({
    rootDir = process.cwd(),
    outputDir = join(rootDir, 'build', 'package'),
} = {}) {
    const root = resolve(rootDir)
    const destination = resolve(outputDir)

    // Sync freshly built standalone Editor bundles from editor/dist/ into dist/ when present.
    mkdirSync(join(root, 'dist'), { recursive: true })
    for (const file of ['editor.js', 'editor.css']) {
        const editorBuild = join(root, 'editor', 'dist', file)
        if (existsSync(editorBuild)) {
            copyFileSync(editorBuild, join(root, 'dist', file))
        }
    }

    for (const rel of [...PRODUCTION_PATHS, ...REQUIRED_PRODUCTION_FILES]) {
        const abs = join(root, rel)
        if (!existsSync(abs)) {
            throw new Error(
                `Missing required production package asset "${rel}". Run "npm run build:editor && npm run build" first.`,
            )
        }
    }

    const parentDir = dirname(destination)
    mkdirSync(parentDir, { recursive: true })
    const stage = mkdtempSync(join(parentDir, '.package-stage-'))
    const previous = `${stage}-previous`

    try {
        for (const rel of PRODUCTION_PATHS) {
            const source = join(root, rel)
            const target = join(stage, rel)
            mkdirSync(dirname(target), { recursive: true })
            cpSync(source, target, { recursive: true })
        }

        const devManifest = JSON.parse(readFileSync(join(root, 'composer.json'), 'utf8'))
        const prodManifest = buildProductionManifest(devManifest)
        writeFileSync(
            join(stage, 'composer.json'),
            JSON.stringify(prodManifest, null, 4) + '\n',
            'utf8',
        )

        if (existsSync(destination)) {
            renameSync(destination, previous)
        }
        try {
            renameSync(stage, destination)
        } catch (error) {
            if (existsSync(previous)) {
                renameSync(previous, destination)
            }
            throw error
        }
        rmSync(previous, { recursive: true, force: true })
    } finally {
        rmSync(stage, { recursive: true, force: true })
    }

    return destination
}

const isEntrypoint =
    process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isEntrypoint) {
    const out = assembleProductionPackage()
    console.log(`Assembled clean Laravel production package -> ${out}`)
}
