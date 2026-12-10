import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

function phpString(value) {
    return "'" + value.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'"
}

function svgElement([tag, attributes]) {
    const parts = Object.entries(attributes).map(([name, value]) => {
        const escaped = String(value)
            .replaceAll('&', '&amp;')
            .replaceAll('"', '&quot;')
            .replaceAll('<', '&lt;')
        return `${name}="${escaped}"`
    })
    return `<${[tag, ...parts].join(' ')}/>`
}

function collectCoreIconNames(dir, acc = new Set()) {
    if (!existsSync(dir)) return acc
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) {
            collectCoreIconNames(full, acc)
        } else if (entry.endsWith('.blade.php')) {
            const content = readFileSync(full, 'utf8')
            for (const match of content.matchAll(
                /<x-ui::icon\b[^>]*\bname=["']([a-z0-9-]+)["']/g,
            )) {
                acc.add(match[1])
            }
        }
    }
    return acc
}

function writePhpArray(filePath, entries) {
    const rows = entries.map(([name, svg]) => `    ${phpString(name)} => ${phpString(svg)},`)
    writeFileSync(
        filePath,
        ['<?php', '', 'declare(strict_types=1);', '', 'return [', ...rows, '];', ''].join('\n'),
    )
}

export function buildIcons() {
    const nodes = JSON.parse(readFileSync('node_modules/lucide-static/icon-nodes.json', 'utf8'))
    const names = Object.keys(nodes).sort()
    const svgMap = new Map(names.map((name) => [name, nodes[name].map(svgElement).join('')]))

    const iconsDir = 'resources/icons'
    const chunksDir = join(iconsDir, 'chunks')
    mkdirSync(chunksDir, { recursive: true })

    // 1. Lightweight names-only index for Icons::names() / Icons::exists() / Icons::search()
    writeFileSync(
        join(iconsDir, 'names.php'),
        [
            '<?php',
            '',
            'declare(strict_types=1);',
            '',
            'return [',
            ...names.map((name) => `    ${phpString(name)},`),
            '];',
            '',
        ].join('\n'),
    )

    // 2. Tiny core icon bundle for icons used internally by Esoboy UI templates
    const coreNames = [...collectCoreIconNames('resources/views')]
        .filter((name) => svgMap.has(name))
        .sort()
    writePhpArray(
        join(iconsDir, 'core.php'),
        coreNames.map((name) => [name, svgMap.get(name)]),
    )

    // 3. Per-letter shards so runtime lookups only load ~15KB instead of 396KB
    for (const old of readdirSync(chunksDir)) {
        if (old.endsWith('.php')) rmSync(join(chunksDir, old))
    }
    const shards = new Map()
    for (const name of names) {
        const ch = name[0].toLowerCase()
        const key = /^[a-z0-9]$/.test(ch) ? ch : '_'
        if (!shards.has(key)) shards.set(key, [])
        shards.get(key).push([name, svgMap.get(name)])
    }
    for (const [key, entries] of shards) {
        writePhpArray(join(chunksDir, `${key}.php`), entries)
    }

    // Remove legacy monolithic catalog.php if present
    const legacyCatalog = join(iconsDir, 'catalog.php')
    if (existsSync(legacyCatalog)) {
        rmSync(legacyCatalog)
    }

    console.log(
        `Built ${names.length} Lucide icons -> resources/icons/{names.php, core.php (${coreNames.length} icons), chunks/*.php (${shards.size} shards)}`,
    )
}

const isEntrypoint =
    process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isEntrypoint) {
    buildIcons()
}
