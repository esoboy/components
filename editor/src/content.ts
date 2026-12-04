import { createDocument, type Editor } from '@tiptap/core'
import { DOMSerializer, type Node as PMNode } from '@tiptap/pm/model'
import type { TranslateFn } from './i18n'
import { ALLOWED_HTML_TAGS, EDITOR_SCHEMA, parseURL, readFrame } from './schema'

export type InputFormat = 'auto' | 'html' | 'markdown'
export type OutputFormat = 'html' | 'markdown'

export function detectInputType(
    value: string,
    type: InputFormat = 'auto',
    outputHint?: OutputFormat,
): 'html' | 'markdown' {
    if (type !== 'auto') return type
    if (outputHint === 'markdown') return 'markdown'
    return /^\s*<(?:[a-z][a-z0-9-]*(?:\s[^>]*|\/?)>|!--)/i.test(value) ? 'html' : 'markdown'
}

export function sanitizeHTML(value: string): string {
    const doc = new DOMParser().parseFromString(value, 'text/html')

    for (const element of [...doc.body.querySelectorAll('*')]) {
        const tag = element.localName

        if (tag === 'iframe') {
            const attrs = readFrame(element)
            if (!attrs) {
                element.remove()
            } else {
                const frame = doc.createElement('iframe')
                for (const [key, val] of Object.entries(attrs)) {
                    frame.setAttribute(key, String(val))
                }
                element.replaceWith(frame)
            }
            continue
        }

        if (!ALLOWED_HTML_TAGS.has(tag)) {
            if (['script', 'style', 'object', 'embed', 'template'].includes(tag)) {
                element.remove()
            } else {
                element.replaceWith(...element.childNodes)
            }
            continue
        }

        const allowed = [...EDITOR_SCHEMA.globalAttributes, ...(EDITOR_SCHEMA.attributes[tag] ?? [])]
        for (const attribute of [...element.attributes]) {
            const { name, value: attrValue } = attribute
            if (!allowed.includes(name)) {
                element.removeAttribute(name)
                continue
            }
            if (name === 'style') {
                const declarations = attrValue
                    .split(';')
                    .map((part) => {
                        const index = part.indexOf(':')
                        if (index === -1) return ''
                        const key = part.slice(0, index).trim().toLowerCase()
                        const val = part.slice(index + 1).trim()
                        return EDITOR_SCHEMA.styles[key]?.test(val) ? `${key}: ${val}` : ''
                    })
                    .filter(Boolean)
                if (declarations.length) {
                    element.setAttribute(name, declarations.join('; '))
                } else {
                    element.removeAttribute(name)
                }
            }
            if (name === 'href' || name === 'src') {
                const url = parseURL(attrValue, location.href)
                const protocols =
                    name === 'href' ? ['http:', 'https:', 'mailto:', 'tel:'] : ['http:', 'https:']
                if (!url || !protocols.includes(url.protocol)) {
                    element.removeAttribute(name)
                }
            }
            if (name === 'class' && !/^language-[\w+-]+$/.test(attrValue)) {
                element.removeAttribute(name)
            }
        }

        if (tag === 'a') {
            element.setAttribute('rel', 'noopener noreferrer')
        }
        if (tag === 'input') {
            element.setAttribute('type', 'checkbox')
            element.setAttribute('disabled', '')
        }
    }

    return doc.body.innerHTML
}

function serializeNodeHTML(editor: Editor, node: PMNode): string {
    const inertDoc = document.implementation.createHTMLDocument()
    const container = inertDoc.createElement('div')
    container.append(
        DOMSerializer.fromSchema(editor.schema).serializeNode(node, { document: inertDoc }),
    )
    // GFM otherwise treats audio, video, and attachment anchors as inline HTML.
    return ['audio', 'video', 'file'].includes(node.type.name)
        ? `<div>${container.innerHTML}</div>`
        : container.innerHTML
}

export function parseContent(
    editor: Editor,
    value: string,
    type: InputFormat,
    t: TranslateFn,
    outputHint?: OutputFormat,
): PMNode {
    if (typeof value !== 'string') {
        throw new TypeError(t('contentTypeError'))
    }

    const resolvedType = detectInputType(value, type, outputHint)
    const html =
        resolvedType === 'html'
            ? value
            : (() => {
                  const manager = editor.storage.markdown.manager
                  const parsed = editor.schema.nodeFromJSON(manager.parse(value))
                  const inertDoc = document.implementation.createHTMLDocument()
                  const container = inertDoc.createElement('div')
                  container.append(
                      DOMSerializer.fromSchema(editor.schema).serializeFragment(parsed.content, {
                          document: inertDoc,
                      }),
                  )
                  return container.innerHTML
              })()

    return createDocument(sanitizeHTML(html), editor.schema)
}

export function setEditorContent(
    editor: Editor,
    value: string,
    type: InputFormat,
    t: TranslateFn,
    addToHistory: boolean,
    outputHint?: OutputFormat,
): void {
    editor
        .chain()
        .setContent(parseContent(editor, value, type, t, outputHint), { emitUpdate: false })
        .setMeta('addToHistory', addToHistory)
        .run()
}

export function formatHtmlSource(editor: Editor): string {
    const fragment = DOMSerializer.fromSchema(editor.schema).serializeFragment(
        editor.state.doc.content,
        { document: document.implementation.createHTMLDocument() },
    )
    return Array.from(fragment.children, (block) => block.outerHTML).join('\n')
}

export function getSourceText(
    editor: Editor,
    mode: OutputFormat,
    serialize: (type: OutputFormat) => string,
): string {
    return mode === 'markdown' ? serialize('markdown') : formatHtmlSource(editor)
}

export function applySourceText(
    editor: Editor,
    value: string,
    mode: OutputFormat,
    t: TranslateFn,
): void {
    const next = parseContent(editor, value, mode, t)
    const { state } = editor
    const before = state.doc.content
    const after = next.content
    const start = before.findDiffStart(after)
    if (start == null) return

    const diffEnd = before.findDiffEnd(after)
    if (!diffEnd) {
        editor.view.dispatch(state.tr.replaceWith(0, before.size, after))
        return
    }
    const { a, b } = diffEnd
    const overlap = Math.max(0, start - Math.min(a, b))
    const tr = state.tr.replace(start, a + overlap, next.slice(start, b + overlap))
    editor.view.dispatch(tr.doc.eq(next) ? tr : state.tr.replaceWith(0, before.size, after))
}

const RICH_ONLY_MARKS = new Set(['textStyle', 'underline', 'highlight', 'subscript', 'superscript'])

function hasRichOnlyFeatures(node: PMNode): boolean {
    if (!EDITOR_SCHEMA.markdownNodes.has(node.type.name)) return true

    if (node.marks.some((mark) => RICH_ONLY_MARKS.has(mark.type.name))) return true

    const attrs = node.attrs
    if (attrs.textAlign != null) return true
    if (node.type.name === 'orderedList' && attrs.listStyle != null) return true
    if (node.type.name === 'link' || node.marks.some((m) => m.type.name === 'link' && m.attrs.target)) {
        return true
    }
    if (node.type.name === 'image') {
        if (
            attrs.align ||
            attrs.displaySize ||
            attrs.width != null ||
            attrs.height != null ||
            attrs.fileId != null ||
            attrs.size != null
        ) {
            return true
        }
    }
    if (node.type.name === 'table' && attrs.inlineSizing) return true
    if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') {
        if ((attrs.colspan ?? 1) > 1 || (attrs.rowspan ?? 1) > 1 || attrs.colwidth) return true
    }

    let rich = false
    node.descendants((child) => {
        if (rich) return false
        if (!EDITOR_SCHEMA.markdownNodes.has(child.type.name)) {
            rich = true
            return false
        }
        if (child.marks.some((mark) => RICH_ONLY_MARKS.has(mark.type.name))) {
            rich = true
            return false
        }
        if (child.marks.some((mark) => mark.type.name === 'link' && mark.attrs.target)) {
            rich = true
            return false
        }
        const cAttrs = child.attrs
        if (cAttrs.textAlign != null) {
            rich = true
            return false
        }
        if (child.type.name === 'orderedList' && cAttrs.listStyle != null) {
            rich = true
            return false
        }
        if (
            child.type.name === 'image' &&
            (cAttrs.align ||
                cAttrs.displaySize ||
                cAttrs.width != null ||
                cAttrs.height != null ||
                cAttrs.fileId != null ||
                cAttrs.size != null)
        ) {
            rich = true
            return false
        }
        if (
            (child.type.name === 'tableCell' || child.type.name === 'tableHeader') &&
            ((cAttrs.colspan ?? 1) > 1 || (cAttrs.rowspan ?? 1) > 1 || cAttrs.colwidth)
        ) {
            rich = true
            return false
        }
        return true
    })

    return rich
}

/**
 * Strip ephemeral auto-generated UniqueID / TOC anchor attributes on headings
 * before checking Markdown round-trip fidelity so headings serialize cleanly as `# Heading`.
 */
function stripEphemeralAttrs(node: PMNode): PMNode {
    if (node.isText) return node

    const attrs =
        node.type.name === 'heading'
            ? { ...node.attrs, id: null, 'data-toc-id': null }
            : node.type.name === 'table'
              ? { ...node.attrs, inlineSizing: false }
              : node.attrs

    if (node.isLeaf) {
        return node.type.create(attrs, null, node.marks)
    }

    const children: PMNode[] = []
    node.forEach((child) => {
        children.push(stripEphemeralAttrs(child))
    })
    return node.type.create(attrs, children, node.marks)
}

const SIMPLE_MD_UNSAFE_RE = /[*_`~[\]#>+-|\\<]/

function serializeSimpleTextBlock(node: PMNode): string | null {
    if (node.type.name !== 'paragraph' && node.type.name !== 'heading') return null
    if (node.attrs.textAlign != null) return null
    if (node.childCount === 0) return node.type.name === 'paragraph' ? '' : null
    if (node.childCount !== 1 || !node.firstChild?.isText) return null
    if (node.firstChild.marks.length > 0) return null

    const text = node.firstChild.text ?? ''
    if (!text || text.trim() !== text || /[\r\n]/.test(text) || SIMPLE_MD_UNSAFE_RE.test(text)) {
        return null
    }

    if (node.type.name === 'heading') {
        const level = Math.max(1, Math.min(6, Number(node.attrs.level) || 1))
        return `${'#'.repeat(level)} ${text}`
    }
    return text
}

/**
 * Strategy A (Lossless Hybrid Markdown):
 * Standard GFM blocks serialize to clean Markdown when round-trip verified;
 * rich-text-only blocks (merged tables, video/audio/file attachments, iframe,
 * details, styled spans, aligned blocks, resized images) embed sanitized HTML.
 */
export function createSerializer(editor: Editor): (type: OutputFormat) => string {
    const blockCache = new WeakMap<PMNode, string>()
    let lastDoc: PMNode | null = null
    let lastType: OutputFormat | null = null
    let lastOutput = ''

    return (type: OutputFormat): string => {
        const doc = editor.state.doc
        if (doc === lastDoc && type === lastType) {
            return lastOutput
        }

        const emptyDoc = editor.schema.topNodeType.createAndFill()
        if (emptyDoc && doc.eq(emptyDoc)) {
            lastDoc = doc
            lastType = type
            lastOutput = ''
            return ''
        }

        if (type === 'html') {
            lastDoc = doc
            lastType = type
            lastOutput = editor.getHTML()
            return lastOutput
        }

        const blocks: string[] = []
        const manager = editor.storage.markdown.manager

        doc.forEach((node) => {
            if (!blockCache.has(node)) {
                let serialized = serializeSimpleTextBlock(node)
                if (serialized === null && !hasRichOnlyFeatures(node)) {
                    try {
                        const candidate = manager
                            .serialize({
                                type: 'doc',
                                content: [node.toJSON()],
                            })
                            .trim()
                        const parsed = editor.schema.nodeFromJSON(manager.parse(candidate))
                        if (
                            parsed.childCount === 1 &&
                            parsed.firstChild &&
                            stripEphemeralAttrs(parsed.firstChild).eq(stripEphemeralAttrs(node))
                        ) {
                            serialized = candidate
                        }
                    } catch {
                        // Fall back to lossless embedded HTML for non-round-trippable nodes.
                    }
                }
                blockCache.set(node, serialized ?? serializeNodeHTML(editor, node))
            }
            blocks.push(blockCache.get(node)!)
        })

        lastDoc = doc
        lastType = type
        lastOutput = blocks.join('\n\n')
        return lastOutput
    }
}
