import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

mkdirSync('dist', { recursive: true })

/**
 * Strip optional runtime dependencies that this editor intentionally does not use:
 * 1. `@tiptap/y-tiptap` & `@tiptap/extension-collaboration` (~110 KB Yjs/lib0 pulled
 *    in by `@tiptap/extension-drag-handle` solely for optional multiplayer checks).
 * 2. `re2js` (~147 KB pulled in by `@tiptap/extension-find-and-replace` solely for
 *    regex search mode; basic text / case / whole-word matching uses native RegExp).
 */
const stripUnusedOptionalDepsPlugin = {
    name: 'strip-unused-optional-deps',
    setup(buildApi) {
        buildApi.onResolve({ filter: /^(?:@tiptap\/y-tiptap|@tiptap\/extension-collaboration|re2js)$/ }, (args) => ({
            path: args.path,
            namespace: 'esoboy-noop-optional',
        }))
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
                    contents: `export const RE2JS = { CASE_INSENSITIVE: 1, compile: () => null };`,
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
    entryPoints: ['src/editor.ts'],
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2022',
    write: false,
    splitting: false,
    metafile: true,
    loader: { '.svg': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [stripUnusedOptionalDepsPlugin],
    outfile: 'dist/editor.js',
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
]) {
    if (bundledInputs.some((path) => path.includes(forbidden))) {
        throw new Error(`Forbidden dependency bundled into editor: ${forbidden}`)
    }
}

for (const file of result.outputFiles) {
    const name = basename(file.path)
    writeFileSync(`dist/${name}`, file.contents)
    console.log(
        JSON.stringify({
            artifact: `editor/dist/${name}`,
            bytes: file.contents.length,
        }),
    )
}
