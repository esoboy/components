import {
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

const PRODUCTION_PATHS = ['README.md', 'LICENSE', 'src', 'routes', 'lang', 'resources', 'dist']

const REQUIRED_PRODUCTION_FILES = [
    'dist/ui.css',
    'dist/ui.js',
    'dist/editor.css',
    'dist/editor.js',
    'dist/manifest.json',
    'resources/icons/core.php',
    'resources/icons/names.php',
    'resources/boost/guidelines/core.blade.php',
    'resources/boost/skills/esoboy-ui-development/SKILL.md',
    'resources/boost/skills/esoboy-ui-development/references/components.md',
]

const PRODUCTION_MANIFEST_KEYS = [
    'name',
    'description',
    'keywords',
    'type',
    'license',
    'require',
    'suggest',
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

    const resolveSourcePath = (rel) => join(root, rel)

    for (const rel of [...PRODUCTION_PATHS, ...REQUIRED_PRODUCTION_FILES]) {
        const abs = resolveSourcePath(rel)
        if (!existsSync(abs)) {
            throw new Error(
                `Missing required production package asset "${rel}". Run "npm run build:editor && npm run build" first.`,
            )
        }
    }

    for (const rel of ['dist/editor.js', 'dist/editor.css']) {
        const editorBuild = join(root, 'editor', rel)
        const rootAsset = join(root, rel)
        if (existsSync(editorBuild) && !readFileSync(editorBuild).equals(readFileSync(rootAsset))) {
            throw new Error(
                `Stale root asset "${rel}" does not match "editor/${rel}". Run "npm run build" before packaging.`,
            )
        }
    }

    const parentDir = dirname(destination)
    mkdirSync(parentDir, { recursive: true })
    const stage = mkdtempSync(join(parentDir, '.package-stage-'))
    const previous = `${stage}-previous`

    try {
        for (const rel of PRODUCTION_PATHS) {
            const source = resolveSourcePath(rel)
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
