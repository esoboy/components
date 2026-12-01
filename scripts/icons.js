import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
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

export function buildIcons() {
    const nodes = JSON.parse(readFileSync('node_modules/lucide-static/icon-nodes.json', 'utf8'))
    const names = Object.keys(nodes).sort()
    const rows = names.map((name) => {
        const svg = nodes[name].map(svgElement).join('')
        return `    ${phpString(name)} => ${phpString(svg)},`
    })

    mkdirSync('resources/icons', { recursive: true })
    writeFileSync(
        'resources/icons/catalog.php',
        ['<?php', '', 'declare(strict_types=1);', '', 'return [', ...rows, '];', ''].join('\n'),
    )
    console.log(`Built ${names.length} Lucide icons -> resources/icons/catalog.php`)
}

const isEntrypoint =
    process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))

if (isEntrypoint) {
    buildIcons()
}
