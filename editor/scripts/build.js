import { build } from 'esbuild'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'

rmSync('dist/editor', { recursive: true, force: true })
mkdirSync('dist', { recursive: true })

/**
 * Icon manifest mapping editor icon keys to Lucide icon names.
 * Stripped at build time to compact inner SVG markup (eliminating 59 ISC license
 * comments and 59 repeated `<svg xmlns=...>` wrappers, saving ~17.5 KB).
 */
const EDITOR_ICON_FILES = {
    undo: 'undo-2',
    redo: 'redo-2',
    bold: 'bold',
    italic: 'italic',
    underline: 'underline',
    strike: 'strikethrough',
    code: 'code',
    subscript: 'subscript',
    superscript: 'superscript',
    textColor: 'baseline',
    backgroundColor: 'paint-bucket',
    highlight: 'highlighter',
    eraser: 'eraser',
    alignLeft: 'text-align-start',
    alignCenter: 'text-align-center',
    alignRight: 'text-align-end',
    alignJustify: 'text-align-justify',
    bulletList: 'list',
    orderedList: 'list-ordered',
    taskList: 'list-todo',
    quote: 'quote',
    ellipsis: 'ellipsis',
    codeBlock: 'square-code',
    horizontalRule: 'minus',
    chevronDown: 'chevron-down',
    chevronUp: 'chevron-up',
    chevronRight: 'chevron-right',
    link: 'link',
    unlink: 'unlink',
    externalLink: 'external-link',
    copy: 'copy',
    upload: 'upload',
    table: 'table',
    image: 'image',
    audio: 'audio-lines',
    video: 'clapperboard',
    file: 'paperclip',
    embed: 'app-window',
    search: 'search',
    outline: 'list-tree',
    source: 'code-xml',
    maximize: 'maximize-2',
    minimize: 'minimize-2',
    arrowLeft: 'arrow-left',
    arrowUp: 'arrow-up',
    arrowDown: 'arrow-down',
    close: 'x',
    check: 'check',
    library: 'folder-open',
    remote: 'globe',
    edit: 'pencil-line',
    replace: 'replace',
    scaling: 'scaling',
    trash: 'trash',
    rows: 'rows-3',
    columns: 'columns-3',
    mergeCells: 'table-cells-merge',
    splitCell: 'table-cells-split',
    drag: 'grip-vertical',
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

const compactIconsPlugin = {
    name: 'compact-editor-icons',
    setup(buildApi) {
        buildApi.onResolve({ filter: /^virtual:editor-icons$/ }, (args) => ({
            path: args.path,
            namespace: 'esoboy-editor-icons',
        }))
        buildApi.onLoad({ filter: /.*/, namespace: 'esoboy-editor-icons' }, () => {
            const rootNodes = resolve('../node_modules/lucide-static/icon-nodes.json')
            const localNodes = resolve('node_modules/lucide-static/icon-nodes.json')
            const nodesPath = existsSync(rootNodes) ? rootNodes : localNodes
            const nodes = JSON.parse(readFileSync(nodesPath, 'utf8'))
            const map = {}
            for (const [key, lucideName] of Object.entries(EDITOR_ICON_FILES)) {
                const elements = nodes[lucideName]
                if (!elements) {
                    throw new Error(`Unknown Lucide icon "${lucideName}" for editor key "${key}"`)
                }
                map[key] = elements.map(svgElement).join('')
            }
            return {
                contents: `export default ${JSON.stringify(map)};`,
                loader: 'js',
            }
        })
    },
}

const alpineBridgePlugin = {
    name: 'editor-alpine-bridge',
    setup(buildApi) {
        buildApi.onResolve({ filter: /^virtual:editor-alpine-bridge$/ }, () => ({
            path: resolve('../assets/js/chunks/editor.js'),
        }))
    },
}

/**
 * Strip optional or oversized runtime dependencies:
 * 1. `@tiptap/y-tiptap` & `@tiptap/extension-collaboration` (~110 KB Yjs/lib0 pulled
 *    in by `@tiptap/extension-drag-handle` solely for optional multiplayer checks).
 * 2. `re2js` (~147 KB pulled in by `@tiptap/extension-find-and-replace`; replaced with
 *    a safe native RegExp adapter so compile() never returns null).
 * 3. `linkifyjs` (~20.2 KB pulled in by `@tiptap/extension-link`; replaced with a compact
 *    standards-compliant URL/email autolink tokenizer).
 */
const stripUnusedOptionalDepsPlugin = {
    name: 'strip-unused-optional-deps',
    setup(buildApi) {
        buildApi.onResolve(
            { filter: /^(?:@tiptap\/y-tiptap|@tiptap\/extension-collaboration|re2js|linkifyjs)$/ },
            (args) => ({
                path: args.path,
                namespace: 'esoboy-noop-optional',
            }),
        )
        buildApi.onLoad({ filter: /.*/, namespace: 'esoboy-noop-optional' }, (args) => {
            if (args.path === '@tiptap/y-tiptap') {
                return {
                    contents: `
                        export const ySyncPluginKey = { getState: () => null };
                        export const absolutePositionToRelativePosition = () => null;
                        export const relativePositionToAbsolutePosition = () => 0;
                    `,
                    loader: 'js',
                }
            }
            if (args.path === 're2js') {
                return {
                    contents: `
                        export const RE2JS = {
                            CASE_INSENSITIVE: 1,
                            compile(pattern, flags = 0) {
                                const re = new RegExp(pattern, (flags & 1 ? 'gi' : 'g'));
                                return {
                                    matcher(input) {
                                        let m = null;
                                        re.lastIndex = 0;
                                        return {
                                            find() {
                                                m = re.exec(input);
                                                if (m && m[0] === '') re.lastIndex += 1;
                                                return m !== null;
                                            },
                                            start() { return m ? m.index : -1; },
                                            end() { return m ? m.index + m[0].length : -1; },
                                            group(i = 0) { return m ? (m[i] ?? '') : ''; },
                                        };
                                    },
                                };
                            },
                        };
                    `,
                    loader: 'js',
                }
            }
            if (args.path === 'linkifyjs') {
                return {
                    contents: `
                        const customProtocols = new Set();
                        const URL_RE = /(?:https?:\\/\\/|mailto:|www\\.)[^\\s<>()\\[\\]{}"']+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/gi;
                        const TRAILING_PUNCT_RE = /[.,;:!?]+$/;
                        const makeToken = (value, start, end, isLink, type = 'text') => ({
                            value,
                            isLink,
                            type,
                            start,
                            end,
                            toObject(defaultProtocol = 'http') {
                                let href = value;
                                if (isLink) {
                                    if (type === 'email' && !/^mailto:/i.test(value)) href = 'mailto:' + value;
                                    else if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) href = defaultProtocol + '://' + value;
                                }
                                return { type, value, isLink, href, start, end };
                            },
                        });
                        export function tokenize(str = '') {
                            const text = String(str ?? '');
                            const tokens = [];
                            let last = 0;
                            URL_RE.lastIndex = 0;
                            let match;
                            while ((match = URL_RE.exec(text)) !== null) {
                                let raw = match[0];
                                const start = match.index;
                                raw = raw.replace(TRAILING_PUNCT_RE, '');
                                if (!raw) continue;
                                if (start > last) {
                                    tokens.push(makeToken(text.slice(last, start), last, start, false, 'text'));
                                }
                                const isEmail = raw.includes('@') && !/^https?:\\/\\//i.test(raw);
                                tokens.push(makeToken(raw, start, start + raw.length, true, isEmail ? 'email' : 'url'));
                                last = start + raw.length;
                            }
                            if (last < text.length) {
                                tokens.push(makeToken(text.slice(last), last, text.length, false, 'text'));
                            }
                            return tokens;
                        }
                        export function find(str = '', typeOrOpts) {
                            const type = typeof typeOrOpts === 'string' ? typeOrOpts : null;
                            const defaultProtocol = typeof typeOrOpts === 'object' && typeOrOpts?.defaultProtocol ? typeOrOpts.defaultProtocol : 'http';
                            return tokenize(str)
                                .filter((t) => t.isLink && (!type || t.type === type))
                                .map((t) => t.toObject(defaultProtocol));
                        }
                        export function registerCustomProtocol(protocol) {
                            if (typeof protocol === 'string' && protocol) customProtocols.add(protocol.toLowerCase());
                        }
                        export function reset() { customProtocols.clear(); }
                    `,
                    loader: 'js',
                }
            }
            return {
                contents: `export const isChangeOrigin = () => false;`,
                loader: 'js',
            }
        })
    },
}

const result = await build({
    entryPoints: { editor: 'src/editor.ts' },
    bundle: true,
    minify: true,
    format: 'esm',
    splitting: false,
    target: 'es2022',
    charset: 'utf8',
    write: false,
    metafile: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [compactIconsPlugin, alpineBridgePlugin, stripUnusedOptionalDepsPlugin],
    outdir: 'dist',
    legalComments: 'none',
})

const bundledInputs = Object.keys(result.metafile.inputs)
for (const forbidden of [
    '@tiptap/starter-kit',
    'react-dom',
    '/react/',
    '@tiptap/react',
    '/yjs/',
    '/lib0/',
    'node_modules/@tiptap/y-tiptap',
    '/re2js/',
    '/linkifyjs/',
]) {
    if (bundledInputs.some((path) => path.includes(forbidden))) {
        throw new Error(`Forbidden dependency bundled into editor: ${forbidden}`)
    }
}

const distRoot = resolve('dist')
for (const file of result.outputFiles) {
    const rel = relative(distRoot, file.path).replaceAll('\\', '/')
    const outPath = resolve(distRoot, rel)
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, file.contents)
    console.log(
        JSON.stringify({
            artifact: `editor/dist/${rel}`,
            bytes: file.contents.length,
        }),
    )
}
