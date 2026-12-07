import {
    Node,
    ResizableNodeView,
    getRenderedAttributes,
    type Attribute,
    type Editor,
    type NodeViewRendererProps,
} from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import type { Transaction } from '@tiptap/pm/state'
import { NodeSelection } from '@tiptap/pm/state'
import Image from '@tiptap/extension-image'
import Audio from '@tiptap/extension-audio'
import type { TranslateFn } from './i18n'
import {
    MEDIA_DISPLAY_SIZES,
    hasDurationKind,
    isVisualKind,
    mimeToMediaKind,
    nameFromURL,
    normalizeFileRecords,
    type MediaDisplaySize,
    type MediaKind,
    type MediaSource,
    type NormalizedMediaNode,
} from './schema'

function createAttribute(name: string, htmlName: string, numeric = false): Partial<Attribute> {
    return {
        default: null,
        parseHTML: (element: HTMLElement) => {
            const value = element.getAttribute(htmlName)
            if (!numeric || value === null) return value
            const parsed = Number(value)
            const minimum = ['width', 'height', 'fileWidth', 'fileHeight'].includes(name) ? 1 : 0
            return value.trim() &&
                Number.isFinite(parsed) &&
                parsed >= minimum &&
                (name === 'seconds' || Number.isInteger(parsed))
                ? parsed
                : null
        },
        renderHTML: (attrs: Record<string, unknown>) =>
            attrs[name] == null ? {} : { [htmlName]: attrs[name] },
    }
}

function buildMediaAttributes(kind: MediaKind): Record<string, Partial<Attribute>> {
    const attrs: Record<string, Partial<Attribute>> = {
        fileId: createAttribute('fileId', 'data-file-id'),
        name: createAttribute('name', 'data-name'),
        title: createAttribute('title', 'title'),
        alt: createAttribute('alt', kind === 'image' ? 'alt' : 'aria-label'),
        size: createAttribute('size', 'data-size', true),
        ext: createAttribute('ext', 'data-ext'),
    }

    if (isVisualKind(kind)) {
        attrs.width = createAttribute('width', 'width', true)
        attrs.height = createAttribute('height', 'height', true)
        attrs.fileWidth = createAttribute('fileWidth', 'data-file-width', true)
        attrs.fileHeight = createAttribute('fileHeight', 'data-file-height', true)
        attrs.align = createAttribute('align', 'data-align')
        attrs.displaySize = {
            ...createAttribute('displaySize', 'data-display-size'),
            parseHTML: (element: HTMLElement) => {
                const size = element.getAttribute('data-display-size') as MediaDisplaySize | null
                return size && MEDIA_DISPLAY_SIZES.includes(size) ? size : null
            },
        }
    }

    if (hasDurationKind(kind)) {
        attrs.seconds = createAttribute('seconds', 'data-seconds', true)
    }

    return attrs
}

function presetDimensions(
    size: MediaDisplaySize,
    { fileWidth = null, fileHeight = null }: { fileWidth?: number | null; fileHeight?: number | null },
) {
    return {
        displaySize: size,
        width: size === 'original' ? fileWidth : null,
        height: size === 'original' ? fileHeight : null,
    }
}

export function mediaPresentation(
    fileAttrs: Record<string, unknown>,
    options: { alt?: string | null; align?: string | null; displaySize?: string | null },
): Record<string, unknown> {
    const displaySize = options.displaySize as MediaDisplaySize | null
    return {
        ...fileAttrs,
        ...(options.alt != null ? { alt: options.alt } : {}),
        ...(options.align != null ? { align: options.align } : {}),
        ...(displaySize && MEDIA_DISPLAY_SIZES.includes(displaySize)
            ? presetDimensions(displaySize, {
                  fileWidth: (fileAttrs.fileWidth as number | null) ?? null,
                  fileHeight: (fileAttrs.fileHeight as number | null) ?? null,
              })
            : {}),
    }
}

function setVisualDimensions(
    editor: Editor,
    pos: number | undefined,
    dimensions: Record<string, unknown>,
): void {
    if (!editor.isEditable || pos == null) return
    const node = editor.state.doc.nodeAt(pos)
    if (!isVisualKind(node?.type.name)) return
    const tr = closeHistory(editor.state.tr)
    tr.setNodeMarkup(pos, null, { ...node!.attrs, ...dimensions })
    editor.view.dispatch(tr.setSelection(NodeSelection.create(tr.doc, pos)))
}

export function applyMediaSize(editor: Editor, size: MediaDisplaySize): void {
    const selection = editor.state.selection
    if (selection instanceof NodeSelection && isVisualKind(selection.node.type.name)) {
        if (selection.node.attrs.displaySize !== size) {
            setVisualDimensions(editor, selection.from, presetDimensions(size, selection.node.attrs))
        }
    }
    editor.commands.focus()
}

function createVisualNodeView({ node, editor, getPos, HTMLAttributes }: NodeViewRendererProps) {
    const element = document.createElement(node.type.name === 'image' ? 'img' : 'video')
    element.draggable = false
    if (element instanceof HTMLVideoElement) {
        element.controls = true
        element.preload = 'metadata'
        element.addEventListener('focus', () => {
            const pos = typeof getPos === 'function' ? getPos() : undefined
            if (editor.isEditable && pos != null) {
                editor.commands.setNodeSelection(pos)
            }
        })
    }

    let previous: Record<string, unknown> = {}

    const sync = (attrs: Record<string, unknown>) => {
        for (const key of Object.keys(previous)) {
            if (!(key in attrs) || attrs[key] == null) element.removeAttribute(key)
        }
        for (const [key, value] of Object.entries(attrs)) {
            if (previous[key] !== value && value != null) {
                element.setAttribute(key, String(value))
            }
        }
        if (element instanceof HTMLVideoElement) {
            element.loop = 'loop' in attrs && attrs.loop != null
            element.muted = 'muted' in attrs && attrs.muted != null
        }
        const size = attrs['data-display-size'] as string | undefined
        const relative = Boolean(size && size !== 'original')
        if (relative && size) {
            view.wrapper.dataset.displaySize = size
        } else {
            delete view.wrapper.dataset.displaySize
        }
        view.wrapper.style.width = ''
        view.dom.dataset.align = String(attrs['data-align'] || 'left')
        element.style.width = relative ? '100%' : attrs.width ? `${attrs.width}px` : ''
        element.style.height = ''
        element.style.aspectRatio =
            attrs.width && attrs.height ? `${attrs.width} / ${attrs.height}` : ''
        previous = attrs
    }

    const view = new ResizableNodeView({
        element,
        editor,
        node,
        getPos: () => (typeof getPos === 'function' ? (getPos() ?? 0) : 0),
        options: {
            directions: ['left', 'right'],
            min: { width: 32, height: 18 },
            preserveAspectRatio: true,
        },
        onResize(width, height) {
            view.wrapper.style.width = `${width}px`
            element.style.height = ''
            element.style.aspectRatio = `${width} / ${height}`
        },
        onCommit(width, height) {
            if (!view.wrapper.style.width) return
            const pos = typeof getPos === 'function' ? getPos() : undefined
            setVisualDimensions(editor, pos, {
                displaySize: null,
                width: Math.round(width),
                height: Math.round(height),
            })
        },
        onUpdate(current) {
            sync(getRenderedAttributes(current, editor.extensionManager.attributes))
            return true
        },
    })

    sync(HTMLAttributes)
    return view
}

export const MediaImage = Image.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            ...buildMediaAttributes('image'),
        }
    },
    addNodeView() {
        return createVisualNodeView
    },
})

export const MediaAudio = Audio.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            ...buildMediaAttributes('audio'),
        }
    },
    parseHTML() {
        return [{ tag: 'audio[src]' }]
    },
    renderHTML({ HTMLAttributes }) {
        const merged = {
            controls: this.options.controls,
            autoplay: this.options.autoplay,
            loop: this.options.loop,
            muted: this.options.muted,
            preload: this.options.preload,
            controlslist: this.options.controlslist,
            crossorigin: this.options.crossorigin,
            disableremoteplayback: this.options.disableRemotePlayback,
            ...this.options.HTMLAttributes,
            ...HTMLAttributes,
        }
        return [
            'audio',
            Object.fromEntries(
                Object.entries(merged).filter(
                    ([, value]) => value !== null && value !== undefined && value !== false,
                ),
            ),
        ]
    },
})

export const Video = Node.create({
    name: 'video',
    group: 'block',
    atom: true,
    draggable: true,

    addAttributes() {
        return {
            src: { default: null },
            loop: {
                default: false,
                parseHTML: (element: HTMLElement) => element.hasAttribute('loop'),
                renderHTML: (attrs: Record<string, unknown>) => (attrs.loop ? { loop: '' } : {}),
            },
            muted: {
                default: false,
                parseHTML: (element: HTMLElement) => element.hasAttribute('muted'),
                renderHTML: (attrs: Record<string, unknown>) => (attrs.muted ? { muted: '' } : {}),
            },
            ...buildMediaAttributes('video'),
        }
    },

    parseHTML() {
        return [{ tag: 'video[src]' }]
    },

    renderHTML({ HTMLAttributes }) {
        return ['video', { ...HTMLAttributes, controls: '', preload: 'metadata' }]
    },

    addNodeView() {
        return createVisualNodeView
    },
})

export interface FileAttachmentOptions {
    fileLabel: () => string
}

export const FileAttachment = Node.create<FileAttachmentOptions>({
    name: 'file',
    group: 'block',
    atom: true,
    draggable: true,

    addOptions() {
        return {
            fileLabel: () => 'File',
        }
    },

    addAttributes() {
        const attrs = buildMediaAttributes('file')
        return {
            src: createAttribute('src', 'href'),
            ...attrs,
            name: {
                ...attrs.name,
                parseHTML: (element: HTMLElement) =>
                    element.getAttribute('data-name') ||
                    element.getAttribute('download') ||
                    (element.firstElementChild ?? element).textContent?.trim() ||
                    nameFromURL((element as HTMLAnchorElement).href || ''),
            },
        }
    },

    parseHTML() {
        return [{ tag: 'a[data-type="file"][href]', priority: 1100 }]
    },

    renderHTML({ node, HTMLAttributes }) {
        const { name, title, src, size, ext } = node.attrs as {
            name?: string | null
            title?: string | null
            src?: string | null
            size?: number | null
            ext?: string | null
        }
        const info: string[] = []
        if (title && name && title !== name) info.push(name)
        if (ext) info.push(ext.toUpperCase())
        if (size != null) {
            const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
            const unit = Math.min(
                units.length - 1,
                Math.floor(Math.log(Math.max(1, size)) / Math.log(1024)),
            )
            info.push(`${Number((size / 1024 ** unit).toFixed(1))} ${units[unit]}`)
        }
        return [
            'a',
            {
                ...HTMLAttributes,
                'data-type': 'file',
                download: name || '',
            },
            ['span', title || name || src || this.options.fileLabel()],
            ...(info.length ? [['span', info.join(' · ')]] : []),
        ]
    },
})

export function insertMediaNodes(
    editor: Editor,
    range: { from: number; to: number },
    nodes: NormalizedMediaNode[],
): boolean {
    return editor
        .chain()
        .focus()
        .command(({ tr }) => {
            closeHistory(tr)
            return true
        })
        .insertContentAt(range, nodes)
        .run()
}

export interface PasteCommitHandler {
    id: number
    apply(editor: Editor, range: { from: number; to: number }, nodes: NormalizedMediaNode[]): void
}

export interface MediaRequestOptions {
    source: MediaSource
    files?: File[]
    urls?: string[]
    items?: Array<File | string>
    position?: number
    replace?: boolean
    paste?: PasteCommitHandler
}

export interface MediaEventDetail {
    requestId: string
    source: MediaSource
    kind: MediaKind
    multiple: boolean
    replace: boolean
    files: File[]
    urls: string[]
    items: Array<File | string>
    handled: boolean
    resolve: (results: unknown) => void
    reject: (error?: unknown) => void
    respondWith: (promise: Promise<unknown>) => void
}

interface PendingRequestEntry {
    resolve: (results: unknown) => void
    reject: (error?: unknown) => void
    cancel: () => void
}

export interface EditorMediaHost extends HTMLElement {
    editor: Editor | null
    getMessage: TranslateFn
    mediaSession: AbortController
    pendingRequests: Map<string, PendingRequestEntry>
}

let requestCounter = 0

function nextRequestId(): string {
    requestCounter += 1
    return `esoboy-media-${Date.now()}-${requestCounter}`
}

/**
 * Dispatches either `editor-upload` (for paste/drop) or `editor-media-select`
 * (for media library picker) and tracks cursor/node position via ProseMirror
 * transaction mapping until resolved with a 2D array of file records.
 */
export function requestMedia(
    host: EditorMediaHost,
    kind: MediaKind,
    options: MediaRequestOptions,
): Promise<void> {
    const editor = host.editor
    const t = host.getMessage
    if (!editor?.isEditable) return Promise.resolve()

    const {
        source,
        files = [],
        urls = [],
        items = files,
        position,
        replace = false,
        paste,
    } = options
    const { selection } = editor.state
    let from = position ?? selection.from
    let to = position ?? selection.to
    const target = replace && selection instanceof NodeSelection ? selection.node : null
    if (replace && target?.type.name !== kind) return Promise.resolve()
    if (!replace && !paste && position == null && selection instanceof NodeSelection) {
        from = to
    }

    const requestId = nextRequestId()
    const signal = host.mediaSession.signal
    const eventName = source === 'picker' ? 'editor-media-select' : 'editor-upload'

    return new Promise<void>((resolvePromise, rejectPromise) => {
        let active = true

        const cleanup = () => {
            active = false
            host.pendingRequests.delete(requestId)
            editor.off('transaction', onTransaction)
            signal.removeEventListener('abort', cancel)
        }

        const cancel = () => {
            if (!active) return
            cleanup()
            resolvePromise()
        }

        const onTransaction = ({
            transaction,
            appendedTransactions,
        }: {
            transaction: Transaction
            appendedTransactions: Transaction[]
        }) => {
            for (const tr of [transaction, ...appendedTransactions]) {
                if (!tr.docChanged) continue
                const previousPaste = tr.getMeta('editor-media-paste') as number | undefined
                const afterEarlierPaste = Boolean(
                    paste && previousPaste != null && previousPaste < paste.id,
                )
                const before = Boolean(paste && from === to && !afterEarlierPaste)
                const start = tr.mapping.mapResult(from, before ? -1 : 1)
                if (paste && previousPaste == null && start.deletedAcross) {
                    cancel()
                    return
                }
                if (target && (start.deleted || tr.doc.nodeAt(start.pos)?.type !== target.type)) {
                    cancel()
                    return
                }
                const end = tr.mapping.mapResult(to, -1)
                if (paste && from !== to && start.deleted && end.deleted) {
                    from = to = afterEarlierPaste ? end.pos : start.pos
                    continue
                }
                to = from === to ? start.pos : Math.max(start.pos, end.pos)
                from = start.pos
            }
        }

        const fail = (error?: unknown) => {
            if (!active) return
            cleanup()
            if (paste && host.isConnected && editor.isEditable) {
                try {
                    paste.apply(editor, { from, to }, [])
                } catch (parseError) {
                    rejectPromise(parseError)
                    return
                }
            }
            rejectPromise(
                error instanceof Error ? error : new Error(String(error || t('mediaFailed'))),
            )
        }

        const accept = (results: unknown) => {
            if (!active) return
            try {
                const nodes = normalizeFileRecords(results, kind, source, t)
                if (!host.isConnected || !editor.isEditable || (!nodes.length && !paste)) {
                    cancel()
                    return
                }
                if (paste && nodes.length) {
                    if (nodes.length !== items.length) {
                        throw new Error(t('pasteOrder'))
                    }
                    const invalidImageOrder = nodes.some((node, index) => {
                        const original = items[index]
                        const expectedImage =
                            typeof original === 'string' ||
                            mimeToMediaKind(original.type, original.name) === 'image'
                        return expectedImage && node.type !== 'image'
                    })
                    if (invalidImageOrder) {
                        throw new Error(t('pasteImageType'))
                    }
                }
                if (target) {
                    const current = editor.state.doc.nodeAt(from)
                    if (current) {
                        nodes[0].attrs = mediaPresentation(nodes[0].attrs, {
                            alt: (current.attrs.alt as string | null) ?? null,
                            align: (current.attrs.align as string | null) ?? null,
                            displaySize: (current.attrs.displaySize as string | null) ?? null,
                        })
                    }
                }
                cleanup()
                if (paste) {
                    paste.apply(editor, { from, to }, nodes)
                } else if (!insertMediaNodes(editor, { from, to }, nodes)) {
                    throw new Error(t('cannotInsertFile'))
                }
                resolvePromise()
            } catch (error) {
                if (active) fail(error)
                else rejectPromise(error)
            }
        }

        host.pendingRequests.set(requestId, {
            resolve: accept,
            reject: fail,
            cancel,
        })

        editor.on('transaction', onTransaction)
        signal.addEventListener('abort', cancel, { once: true })

        let handledBySync = false
        const detail: MediaEventDetail = {
            requestId,
            source,
            kind,
            multiple: !replace,
            replace,
            files,
            urls,
            items,
            handled: false,
            resolve(results: unknown) {
                handledBySync = true
                accept(results)
            },
            reject(error?: unknown) {
                handledBySync = true
                fail(error)
            },
            respondWith(promise: Promise<unknown>) {
                handledBySync = true
                detail.handled = true
                Promise.resolve(promise).then(accept, fail)
            },
        }

        const event = new CustomEvent<MediaEventDetail>(eventName, {
            bubbles: true,
            composed: true,
            cancelable: true,
            detail,
        })

        const notPrevented = host.dispatchEvent(event)
        if (notPrevented && !detail.handled && !handledBySync) {
            fail(
                new Error(
                    t(source === 'picker' ? 'missingMediaHandler' : 'missingUploadHandler'),
                ),
            )
        }
    })
}
