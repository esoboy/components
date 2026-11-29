import type { Editor } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import { DOMParser, DOMSerializer, Fragment, Slice } from '@tiptap/pm/model'
import { NodeSelection, Selection } from '@tiptap/pm/state'
import type { EditorView } from '@tiptap/pm/view'
import { sanitizeHTML } from './content'
import { mediaPresentation, type MediaRequestOptions, type PasteCommitHandler } from './media'
import {
    mediaBatchKind,
    mimeToMediaKind,
    nameFromURL,
    parseURL,
    type MediaKind,
    type NormalizedMediaNode,
} from './schema'

let pasteSequence = 0

function extractClipboardFiles(data: DataTransfer): File[] {
    const files = Array.from(data.files ?? [])
    if (files.length) return files
    return Array.from(data.items ?? [])
        .filter((item) => item.kind === 'file')
        .map((item) => item.getAsFile())
        .filter((file): file is File => Boolean(file))
}

function matchImageFiles(
    images: HTMLImageElement[],
    files: File[],
    base: string,
): Map<HTMLImageElement, File> {
    const remaining = files.filter((file) => mimeToMediaKind(file.type, file.name) === 'image')
    const matches = new Map<HTMLImageElement, File>()
    if (!remaining.length) return matches

    const embedded: HTMLImageElement[] = []
    const external: HTMLImageElement[] = []

    for (const image of images) {
        const src = image.getAttribute('src')?.trim()
        if (!src || /^(?:data|blob|cid|file):/i.test(src)) {
            embedded.push(image)
            continue
        }
        const url = parseURL(src, base)
        const name = url ? nameFromURL(url.href) : ''
        const index = remaining.findIndex((file) => file.name === name)
        if (index === -1) external.push(image)
        else matches.set(image, remaining.splice(index, 1)[0])
    }

    const unmatched =
        remaining.length < embedded.length + external.length
            ? [...embedded, ...external]
            : images.filter((image) => !matches.has(image))

    remaining.forEach((file, index) => {
        if (unmatched[index]) matches.set(unmatched[index], file)
    })

    return matches
}

function resolveEmbeddedOrRemoteImage(
    image: HTMLImageElement,
    base: string,
    index: number,
    uploadRemoteImages: boolean,
): File | string | null {
    const src = image.getAttribute('src')?.trim()
    if (!src) return null

    if (/^data:image\//i.test(src)) {
        const comma = src.indexOf(',')
        const header = src.slice(5, comma)
        if (comma !== -1 && /;base64$/i.test(header)) {
            const type = header.split(';')[0].toLowerCase()
            const ext = type
                .slice(6)
                .split('+')[0]
                .replace(/^jpeg$/, 'jpg')
            try {
                const binary = atob(src.slice(comma + 1))
                const bytes = new Uint8Array(binary.length)
                for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
                return new File([bytes], `pasted-image-${index + 1}.${ext}`, { type })
            } catch {
                return src
            }
        }
        return src
    }

    const url = parseURL(src, base)
    if (!url) return null

    if (url.protocol === 'blob:') {
        return url.href
    }

    // Confirmed policy: external http(s) images are NOT auto-uploaded by default.
    if (uploadRemoteImages && (url.protocol === 'http:' || url.protocol === 'https:')) {
        return url.href
    }

    return null
}

function buildPasteSlice(
    view: EditorView,
    template: HTMLTemplateElement | null,
    slots: HTMLImageElement[],
    nodes: NormalizedMediaNode[],
    from: number,
): Slice {
    const { schema } = view.state
    if (!template) {
        return new Slice(
            Fragment.fromArray(nodes.map((node) => schema.nodeFromJSON(node))),
            0,
            0,
        )
    }

    const domSerializer = DOMSerializer.fromSchema(schema)
    const doc = template.content.ownerDocument

    for (const [index, element] of slots.entries()) {
        const node = nodes[index]
        if (node) {
            const attrs = mediaPresentation(node.attrs, {
                alt: element.getAttribute('alt'),
                align: element.getAttribute('data-align'),
                displaySize: element.getAttribute('data-display-size'),
            })
            element.replaceWith(domSerializer.serializeNode(schema.node('image', attrs), { document: doc }))
        } else {
            element.remove()
        }
    }

    for (const node of nodes.slice(slots.length)) {
        template.content.append(domSerializer.serializeNode(schema.nodeFromJSON(node), { document: doc }))
    }

    template.innerHTML = sanitizeHTML(template.innerHTML)
    if (
        !nodes.length &&
        !template.content.textContent?.trim() &&
        !template.content.querySelector(
            'img[src], table, hr, iframe, audio, video, a[data-type="file"]',
        )
    ) {
        return Slice.empty
    }

    return DOMParser.fromSchema(schema).parseSlice(template.content, {
        context: view.state.doc.resolve(from),
        preserveWhitespace: true,
    })
}

export interface MediaPasteConfig {
    uploadPasted: boolean
    uploadRemoteImages: boolean
}

export function handleMediaPaste(
    view: EditorView,
    event: ClipboardEvent,
    config: MediaPasteConfig,
    triggerUpload: (kind: MediaKind, options: MediaRequestOptions) => void,
): boolean {
    const data = event.clipboardData
    if (!view.editable || !data || !config.uploadPasted) return false

    const clipboardFiles = extractClipboardFiles(data)
    const html = data.getData('text/html')

    const hasInlineImg = /<img[\s/>]/i.test(html)
    if (!clipboardFiles.length && !hasInlineImg) return false

    let template: HTMLTemplateElement | null = null
    const slots: HTMLImageElement[] = []
    const items: Array<File | string> = []

    if (html) {
        template = document.createElement('template')
        template.innerHTML = html

        const baseHref = template.content.querySelector('base[href]')?.getAttribute('href') || ''
        const base = parseURL(baseHref, document.baseURI)?.href ?? document.baseURI
        const images = Array.from(template.content.querySelectorAll('img'))
        const matchedFiles = matchImageFiles(images, clipboardFiles, base)

        for (const image of images) {
            const matched = matchedFiles.get(image)
            const candidate =
                matched ??
                resolveEmbeddedOrRemoteImage(image, base, slots.length, config.uploadRemoteImages)

            if (candidate) {
                slots.push(image)
                items.push(candidate)
            }
            // Note: external http(s) images with uploadRemoteImages=false stay untouched in template.
        }
    }

    const used = new Set<File | string>(items)
    items.push(...clipboardFiles.filter((file) => !used.has(file)))

    // Nothing requires uploading (e.g., pure external http(s) images when uploadRemoteImages is false).
    if (!items.length) return false

    const { doc, selection } = view.state
    const original = selection.empty ? null : doc.slice(selection.from, selection.to)
    pasteSequence += 1
    const id = pasteSequence

    const paste: PasteCommitHandler = {
        id,
        apply(editor: Editor, range: { from: number; to: number }, nodes: NormalizedMediaNode[]) {
            let { from, to } = range
            if (original && !original.eq(editor.state.doc.slice(from, to))) {
                to = from
            }
            const slice = buildPasteSlice(editor.view, template, slots, nodes, from)
            if (!slice.size) return

            const tr = closeHistory(editor.state.tr)
            const atCaret = from === tr.selection.from && to === tr.selection.to
            if (atCaret) tr.replaceSelection(slice)
            else tr.replaceRange(from, to, slice)

            editor.view.dispatch(
                tr
                    .setMeta('editor-media-paste', id)
                    .setMeta('paste', true)
                    .setMeta('uiEvent', 'paste'),
            )

            const nextState = editor.state
            if (atCaret && nextState.selection instanceof NodeSelection) {
                const next = Selection.findFrom(nextState.selection.$to, 1, true)
                if (next) editor.view.dispatch(nextState.tr.setSelection(next))
            }
        },
    }

    event.preventDefault()

    const files = items.filter((item): item is File => typeof item !== 'string')
    const urls = items.filter((item): item is string => typeof item === 'string')

    triggerUpload(mediaBatchKind(items), {
        source: 'paste',
        files,
        urls,
        items,
        paste,
    })

    return true
}
