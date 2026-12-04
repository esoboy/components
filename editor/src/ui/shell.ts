import { posToDOMRect, type Editor } from '@tiptap/core'
import { computePosition, flip, offset, shift, type VirtualElement } from '@floating-ui/dom'
import { closeHistory } from '@tiptap/pm/history'
import type { Node as PMNode } from '@tiptap/pm/model'
import { NodeSelection, TextSelection } from '@tiptap/pm/state'
import { CellSelection, isInTable, selectedRect, selectionCell } from '@tiptap/pm/tables'
import { applySourceText, getSourceText, type OutputFormat } from '../content'
import { createIcon } from '../icons'
import type { TranslateFn } from '../i18n'
import { startEmbedTransaction } from '../iframe'
import { isVisualKind, parseURL, type MediaKind } from '../schema'
import { MEDIA_ICONS, openEmbedDialog, openMediaDialog } from './dialogs'
import {
    PopoverManager,
    createSeparator,
    createToolButton,
    createToolbarGroup,
    el,
    wireRovingToolbar,
} from './dom'
import {
    renderClearStylesPopover,
    renderColorPopover,
    renderFindPanelPopover,
    renderLinkPopover,
    renderMediaSizePopover,
    renderMoreBlocksPopover,
    renderTableAxisPopover,
    renderTablePickerPopover,
} from './popovers'

const TYPEFACES = [
    'Arial',
    'Georgia',
    'Times New Roman',
    'Courier New',
    'Microsoft YaHei',
    'SimSun',
    'sans-serif',
    'serif',
    'monospace',
]
const FONT_SIZES = [12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72].map((n) => `${n}px`)
const LINE_HEIGHTS = ['1', '1.25', '1.5', '1.75', '2', '2.5', '3']
const ZOOM_LEVELS = ['75', '90', '100', '125', '150']

function combineDOMRects(rect1: DOMRect, rect2: DOMRect): DOMRect {
    const top = Math.min(rect1.top, rect2.top)
    const bottom = Math.max(rect1.bottom, rect2.bottom)
    const left = Math.min(rect1.left, rect2.left)
    const width = Math.max(rect1.right, rect2.right) - left
    const height = bottom - top
    return new DOMRect(left, top, width, height)
}

interface OutlineItem {
    level: number
    textContent: string
    pos: number
    isActive: boolean
}

let fullscreenOverflowLockCount = 0
let fullscreenOverflowSaved: string | null = null

function acquireFullscreenScrollLock(): boolean {
    if (typeof document === 'undefined' || !document.documentElement) return false
    if (fullscreenOverflowLockCount === 0) {
        if (document.documentElement.style.overflow === 'hidden') {
            return false
        }
        fullscreenOverflowSaved = document.documentElement.style.overflow
        document.documentElement.style.overflow = 'hidden'
    }
    fullscreenOverflowLockCount += 1
    return true
}

function releaseFullscreenScrollLock(): void {
    if (fullscreenOverflowLockCount <= 0) return
    fullscreenOverflowLockCount -= 1
    if (
        fullscreenOverflowLockCount === 0 &&
        typeof document !== 'undefined' &&
        document.documentElement
    ) {
        if (document.documentElement.style.overflow === 'hidden') {
            document.documentElement.style.overflow = fullscreenOverflowSaved ?? ''
        }
        fullscreenOverflowSaved = null
    }
}

function setAttrIfChanged(el: Element, name: string, value: string): void {
    if (el.getAttribute(name) !== value) {
        el.setAttribute(name, value)
    }
}

export interface ShellCallbacks {
    getOutputType: () => OutputFormat
    isBasicPreset: () => boolean
    isDisabled: () => boolean
    getMaxLength: () => number | null
    getMessage: TranslateFn
    serialize: (type: OutputFormat) => string
    onSelectFromLibrary: (kind: MediaKind, replace: boolean) => void
    onResetMedia: () => void
    onPendingChange?: (pending: number, kind: 'upload' | 'media') => void
}

export class EditorUIShell {
    readonly root: HTMLDivElement
    readonly canvas: HTMLDivElement
    readonly contentMount: HTMLDivElement
    readonly bubbleElement: HTMLDivElement

    private editor: Editor | null = null
    private callbacks: ShellCallbacks
    private popovers: PopoverManager
    private cleanupToolbar: (() => void) | null = null
    private cleanupBubbleToolbar: (() => void) | null = null
    private closeActiveDialog: (() => void) | null = null

    private toolbarSlot: HTMLDivElement
    private toolbarMount: HTMLDivElement
    private uploadBannerEl: HTMLDivElement
    private uploadBannerTextEl: HTMLSpanElement
    private errorEl: HTMLDivElement
    private errorTextEl: HTMLSpanElement
    private errorDismissBtn: HTMLButtonElement
    private workspaceEl: HTMLDivElement
    private dropOverlayEl: HTMLDivElement
    private dropOverlayTextEl: HTMLSpanElement
    private outlineEl: HTMLElement
    private sourceTextarea: HTMLTextAreaElement
    private footerEl: HTMLElement
    private footerStatusEl: HTMLSpanElement
    private footerProgressWrap: HTMLDivElement
    private footerProgressBar: HTMLDivElement
    private zoomSelect: HTMLSelectElement
    private row2El: HTMLDivElement | null = null

    private outlineItems: OutlineItem[] = []
    private showOutline = false
    private sourceMode = false
    private fullscreen = false
    private constrained = true
    private explicitMaxHeight = false
    private toolbarCollapsed = false
    private toolbarCollapseOverride = false
    private lastEditableState: boolean | null = null
    private lastDisabledState: boolean | null = null
    private zoom = '100'
    private pendingCount = 0
    private pendingKind: 'upload' | 'media' = 'media'
    private clearState = { clearBlockFormat: false }
    private sourceSyncTimer = 0
    private sourceDirty = false
    private dragDepth = 0
    private hasFullscreenScrollLock = false
    private lastFooterDoc: PMNode | null = null
    private cachedCharCount = 0
    private lastOutlineDoc: PMNode | null = null
    private lastOutlineActivePos = -1
    private rootResizeObserver: ResizeObserver | null = null
    private toolbarStickyCleanup: (() => void) | null = null
    private toolbarStickyRafId = 0
    private toolbarStickyTarget: HTMLElement | Window | null = null
    private toolbarStickyBlocked = false
    private onDocKeyDownBound: (event: KeyboardEvent) => void

    // Cached toolbar controls for fast incremental updates
    private toolbarRefs: {
        undo?: HTMLButtonElement
        redo?: HTMLButtonElement
        heading?: HTMLSelectElement
        fontFamily?: HTMLSelectElement
        fontSize?: HTMLSelectElement
        lineHeight?: HTMLSelectElement
        marks: Map<string, HTMLButtonElement>
        textColor?: HTMLButtonElement
        backgroundColor?: HTMLButtonElement
        highlight?: HTMLButtonElement
        clearStyles?: HTMLButtonElement
        toggleToolbar?: HTMLButtonElement
        aligns: Map<string, HTMLButtonElement>
        lists: Map<string, HTMLButtonElement>
        blockquote?: HTMLButtonElement
        moreBlocks?: HTMLButtonElement
        link?: HTMLButtonElement
        table?: HTMLButtonElement
        mediaButtons: Map<MediaKind, HTMLButtonElement>
        embed?: HTMLButtonElement
        find?: HTMLButtonElement
        outline?: HTMLButtonElement
        source?: HTMLButtonElement
        fullscreen?: HTMLButtonElement
    } = {
        marks: new Map(),
        aligns: new Map(),
        lists: new Map(),
        mediaButtons: new Map(),
    }

    private lastBubbleContextKey = ''
    private lastFullscreenIcon: boolean | null = null
    private bubbleCleanup: (() => void) | null = null
    private bubbleRafId = 0
    private bubblePositionVersion = 0

    constructor(callbacks: ShellCallbacks) {
        this.callbacks = callbacks
        this.root = el('div', { class: 'editor-shell', 'x-ignore': true })
        this.popovers = new PopoverManager(this.root)

        this.toolbarMount = el('div', { class: 'editor-toolbar-mount' })
        this.uploadBannerTextEl = el('span', {})
        this.uploadBannerEl = el(
            'div',
            { class: 'editor-upload-banner', role: 'status', 'aria-live': 'polite', hidden: true },
            el('span', { class: 'editor-spinner', 'aria-hidden': 'true' }),
            this.uploadBannerTextEl,
        )
        this.errorTextEl = el('span', { class: 'editor-error-text' })
        this.errorDismissBtn = createToolButton({
            icon: 'close',
            label: callbacks.getMessage('close'),
            className: 'editor-error-dismiss',
            onClick: () => this.setError(''),
        })
        this.errorEl = el(
            'div',
            { class: 'editor-error-banner', role: 'alert', hidden: true },
            this.errorTextEl,
            this.errorDismissBtn,
        )
        this.toolbarSlot = el(
            'div',
            { class: 'editor-toolbar-slot' },
            this.toolbarMount,
            this.uploadBannerEl,
            this.errorEl,
        )

        this.outlineEl = el('nav', { class: 'editor-outline', hidden: true })
        this.contentMount = el('div', { class: 'editor-mount' })
        this.canvas = el('div', { class: 'editor-canvas' }, this.contentMount)
        this.sourceTextarea = el('textarea', {
            class: 'editor-source-input',
            spellcheck: 'false',
            autocapitalize: 'off',
            autocorrect: 'off',
            hidden: true,
        })
        this.sourceTextarea.addEventListener('input', () => this.onSourceInput())
        this.sourceTextarea.addEventListener('blur', () => this.flushSourceInput())

        this.dropOverlayTextEl = el('span', {}, callbacks.getMessage('dropFilesToUpload'))
        this.dropOverlayEl = el(
            'div',
            { class: 'editor-drop-overlay', 'aria-hidden': 'true' },
            el('div', { class: 'editor-drop-card' }, createIcon('upload', 20), this.dropOverlayTextEl),
        )

        this.workspaceEl = el(
            'div',
            { class: 'editor-workspace' },
            this.outlineEl,
            this.canvas,
            this.sourceTextarea,
            this.dropOverlayEl,
        )
        this.wireFileDropFeedback()

        this.bubbleElement = el('div', { class: 'editor-context-bar' })

        this.footerStatusEl = el('span', { role: 'status', 'aria-live': 'off' })
        this.footerProgressBar = el('div', { class: 'editor-limit-fill' })
        this.footerProgressWrap = el(
            'div',
            {
                class: 'editor-limit-meter',
                role: 'progressbar',
                'aria-valuemin': '0',
                'aria-valuemax': '100',
                'aria-valuenow': '0',
                hidden: true,
            },
            this.footerProgressBar,
        )
        const footerLeft = el(
            'div',
            { class: 'editor-footer-meta' },
            this.footerStatusEl,
            this.footerProgressWrap,
        )
        this.zoomSelect = el('select', { class: 'editor-zoom-select' })
        for (const value of ZOOM_LEVELS) {
            const option = el('option', { value }, `${value}%`)
            if (value === this.zoom) option.selected = true
            this.zoomSelect.append(option)
        }
        this.zoomSelect.addEventListener('change', () => {
            this.zoom = this.zoomSelect.value
            this.syncZoom()
        })

        this.footerEl = el('footer', { class: 'editor-footer' }, footerLeft, this.zoomSelect)

        this.root.append(this.toolbarSlot, this.workspaceEl, this.footerEl)

        // Isolate internal form/input events from surrounding application forms.
        this.root.addEventListener('submit', (event) => event.stopPropagation())
        for (const type of ['input', 'change']) {
            this.root.addEventListener(type, (event) => event.stopPropagation())
        }
        this.onDocKeyDownBound = (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || !this.fullscreen || this.closeActiveDialog) return
            const externalDialogOpen = Array.from(document.querySelectorAll('dialog[open]')).some(
                (dialog) => !this.root.contains(dialog) && !dialog.contains(this.root),
            )
            if (externalDialogOpen) return
            const target = event.target instanceof Node ? event.target : null
            if (
                target &&
                !this.root.contains(target) &&
                target !== document.body &&
                target !== document.documentElement
            ) {
                return
            }
            event.preventDefault()
            event.stopPropagation()
            this.setFullscreen(false)
        }

        if (typeof ResizeObserver !== 'undefined') {
            this.rootResizeObserver = new ResizeObserver((entries) => {
                this.syncExternalHeightConstraint()
                this.syncToolbarStickyFallback()
                if (this.toolbarCollapseOverride) return
                const width = entries[0]?.contentRect.width ?? 0
                if (!width) return
                const shouldCollapse = width <= 600
                if (shouldCollapse !== this.toolbarCollapsed) {
                    this.setToolbarCollapsed(shouldCollapse, false)
                }
            })
            this.rootResizeObserver.observe(this.root)
        }
    }

    private hasDraggedFiles(dataTransfer: DataTransfer | null): boolean {
        if (!dataTransfer) return false
        return Array.from(dataTransfer.types ?? []).includes('Files')
    }

    private setDragOver(active: boolean): void {
        if (active) this.root.setAttribute('data-drag-over', 'true')
        else this.root.removeAttribute('data-drag-over')
    }

    private wireFileDropFeedback(): void {
        this.workspaceEl.addEventListener('dragenter', (event) => {
            if (!this.editor?.isEditable || this.sourceMode || !this.hasDraggedFiles(event.dataTransfer)) {
                return
            }
            this.dragDepth += 1
            this.setDragOver(true)
        })
        this.workspaceEl.addEventListener('dragover', (event) => {
            if (!this.editor?.isEditable || this.sourceMode || !this.hasDraggedFiles(event.dataTransfer)) {
                return
            }
            event.preventDefault()
            if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
            this.setDragOver(true)
        })
        this.workspaceEl.addEventListener('dragleave', () => {
            if (this.dragDepth <= 0) return
            this.dragDepth -= 1
            if (this.dragDepth === 0) this.setDragOver(false)
        })
        for (const type of ['drop', 'dragend'] as const) {
            this.workspaceEl.addEventListener(type, () => {
                this.dragDepth = 0
                this.setDragOver(false)
            })
        }
    }

    attachEditor(editor: Editor): void {
        this.editor = editor
        this.syncExternalHeightConstraint()
        if (!this.toolbarCollapseOverride) {
            const width = this.root.getBoundingClientRect().width
            if (width > 0 && width <= 600) {
                this.toolbarCollapsed = true
            }
        }
        this.rebuildChrome()
        this.syncState()
        this.syncToolbarStickyFallback()
    }

    setError(message: string): void {
        this.errorTextEl.textContent = message
        this.errorEl.hidden = !message
    }

    setPending(delta: number, kind: 'upload' | 'media' = 'media'): void {
        const next = Math.max(0, this.pendingCount + delta)
        if (delta > 0) this.pendingKind = kind
        if (next !== this.pendingCount) {
            this.pendingCount = next
            this.callbacks.onPendingChange?.(this.pendingCount, this.pendingKind)
        }
        this.syncPendingBanner()
        this.syncFooter()
    }

    private syncPendingBanner(): void {
        const active = this.pendingCount > 0
        this.uploadBannerEl.hidden = !active
        if (active) {
            const t = this.callbacks.getMessage
            this.uploadBannerTextEl.textContent = t(
                this.pendingKind === 'upload' ? 'uploadingFiles' : 'processingMedia',
            )
        }
    }

    setToolbarCollapsed(next: boolean, fromUser = true): void {
        if (fromUser) this.toolbarCollapseOverride = true
        this.toolbarCollapsed = next
        this.root.setAttribute('data-toolbar-collapsed', String(next))
        if (this.row2El) {
            this.row2El.hidden = next
        }
        if (next && this.row2El && this.popovers.isAnchoredIn(this.row2El)) {
            this.popovers.close(false)
        }
        this.syncToolbarCollapseButton()
    }

    private syncToolbarCollapseButton(): void {
        const btn = this.toolbarRefs.toggleToolbar
        if (!btn) return
        const t = this.callbacks.getMessage
        const label = t(this.toolbarCollapsed ? 'expandToolbar' : 'collapseToolbar')
        btn.setAttribute('aria-label', label)
        btn.title = label
        btn.setAttribute('aria-expanded', String(!this.toolbarCollapsed))
        btn.replaceChildren(createIcon(this.toolbarCollapsed ? 'chevronDown' : 'chevronUp', 15))
    }

    private refreshOutline(force = false): void {
        const visible = !this.sourceMode && !this.callbacks.isBasicPreset() && this.showOutline
        this.outlineEl.hidden = !visible
        if (!visible || !this.editor) return

        const doc = this.editor.state.doc
        const selectionFrom = this.editor.state.selection.from
        const docChanged = doc !== this.lastOutlineDoc

        if (docChanged) {
            const items: OutlineItem[] = []
            doc.descendants((node, pos) => {
                if (node.type.name === 'heading') {
                    items.push({
                        level: Number(node.attrs.level ?? 1),
                        textContent: node.textContent.trim(),
                        pos,
                        isActive: false,
                    })
                    return false
                }
                return undefined
            })
            this.outlineItems = items
        }

        let activePos = -1
        for (const item of this.outlineItems) {
            if (item.pos <= selectionFrom) {
                activePos = item.pos
            } else {
                break
            }
        }
        if (activePos === -1 && this.outlineItems.length > 0) {
            activePos = this.outlineItems[0].pos
        }

        if (!force && !docChanged && activePos === this.lastOutlineActivePos) {
            return
        }

        this.lastOutlineDoc = doc
        this.lastOutlineActivePos = activePos
        for (const item of this.outlineItems) {
            item.isActive = item.pos === activePos
        }

        this.renderOutlineItems()
    }

    onDocumentReplaced(): void {
        this.popovers.close(false)
        this.closeDialog()
        this.setError('')
        if (this.sourceMode && this.editor) {
            this.sourceTextarea.value = getSourceText(
                this.editor,
                this.callbacks.getOutputType(),
                this.callbacks.serialize,
            )
        }
        this.syncState()
    }

    onLanguageOrPresetChanged(): void {
        this.popovers.close(false)
        this.closeDialog()
        this.rebuildChrome()
        this.syncState()
    }

    focus(options?: FocusOptions): void {
        if (this.sourceMode) {
            this.sourceTextarea.focus(options)
        } else {
            this.editor?.commands.focus()
        }
    }

    shouldShowBubble = ({
        editor,
        state,
        view,
    }: {
        editor: Editor
        state: Editor['state']
        view: Editor['view']
    }): boolean => {
        if (this.sourceMode || !editor.isEditable) return false
        const rootNode = view.root
        const active =
            rootNode instanceof Document || rootNode instanceof ShadowRoot
                ? rootNode.activeElement
                : null
        const videoFocused = active?.localName === 'video' && view.dom.contains(active)
        const inBubble = Boolean(
            active &&
                (this.bubbleElement.contains(active) ||
                    (this.popovers.isAnchoredIn(this.bubbleElement) &&
                        this.popovers.contains(active))),
        )

        if (!view.hasFocus() && !videoFocused && !inBubble) return false

        const basic = this.callbacks.isBasicPreset()
        const isMediaOrEmbed =
            !basic &&
            state.selection instanceof NodeSelection &&
            (state.selection.node.type.name === 'iframe' ||
                state.selection.node.type.name in MEDIA_ICONS)
        const isTextSel =
            state.selection instanceof TextSelection &&
            !state.selection.empty &&
            !editor.isActive('codeBlock')
        const isCollapsedLink =
            state.selection instanceof TextSelection &&
            state.selection.empty &&
            editor.isActive('link') &&
            !editor.isActive('codeBlock')
        const isTableSel =
            !basic && !isMediaOrEmbed && !isTextSel && !isCollapsedLink && isInTable(state)

        const show = isMediaOrEmbed || isTextSel || isCollapsedLink || isTableSel
        if (show) {
            this.syncBubbleMenu(true)
        }
        return show
    }

    getBubbleReference = (): VirtualElement | null => {
        if (!this.editor) return null
        const { state, view } = this.editor
        const { selection } = state

        if (selection instanceof NodeSelection) {
            const dom = view.nodeDOM(selection.from) as HTMLElement | null
            return dom?.querySelector<HTMLElement>('[data-resize-wrapper]') ?? dom
        }

        if (selection instanceof TextSelection && !selection.empty && !this.editor.isActive('codeBlock')) {
            return {
                contextElement: view.dom,
                getBoundingClientRect: () => posToDOMRect(view, selection.from, selection.to),
                getClientRects: () => [posToDOMRect(view, selection.from, selection.to)],
            }
        }

        if (
            selection instanceof TextSelection &&
            selection.empty &&
            this.editor.isActive('link') &&
            !this.editor.isActive('codeBlock')
        ) {
            const { node } = view.domAtPos(selection.from)
            const anchorEl =
                node instanceof Element
                    ? node.closest<HTMLAnchorElement>('a[href]')
                    : node.parentElement?.closest<HTMLAnchorElement>('a[href]')
            if (anchorEl && view.dom.contains(anchorEl)) {
                return anchorEl
            }
            return {
                contextElement: view.dom,
                getBoundingClientRect: () => posToDOMRect(view, selection.from, selection.to),
                getClientRects: () => [posToDOMRect(view, selection.from, selection.to)],
            }
        }

        if (selection instanceof CellSelection) {
            const fromPos = selection.$anchorCell ? selection.$anchorCell.pos : selection.$headCell.pos
            const toPos = selection.$headCell ? selection.$headCell.pos : selection.$anchorCell.pos
            const fromDOM = view.nodeDOM(fromPos) as HTMLElement | null
            const toDOM = view.nodeDOM(toPos) as HTMLElement | null
            if (!fromDOM || !toDOM) return null
            const getRect = () =>
                fromDOM === toDOM
                    ? fromDOM.getBoundingClientRect()
                    : combineDOMRects(fromDOM.getBoundingClientRect(), toDOM.getBoundingClientRect())
            return {
                contextElement: view.dom,
                getBoundingClientRect: getRect,
                getClientRects: () => [getRect()],
            }
        }

        if (isInTable(state)) {
            const cell = selectionCell(state)
            const cellDom = view.nodeDOM(cell.pos) as HTMLElement | null
            return cellDom?.closest<HTMLElement>('table') ?? cellDom
        }

        return null
    }

    setLayoutConstraints({
        maxHeightMode,
        maxHeight,
        minHeight,
    }: {
        maxHeightMode: 'default' | 'explicit' | 'none'
        maxHeight: string | null
        minHeight: string | null
    }): void {
        this.constrained = maxHeightMode !== 'none'
        this.explicitMaxHeight = maxHeightMode === 'explicit' && Boolean(maxHeight)
        if (maxHeightMode === 'none') {
            this.root.style.removeProperty('--editor-max-height')
            this.root.removeAttribute('data-constrained')
            this.root.removeAttribute('data-explicit-max-height')
        } else {
            this.root.setAttribute('data-constrained', 'true')
            if (this.explicitMaxHeight && maxHeight) {
                this.root.style.setProperty('--editor-max-height', maxHeight)
                this.root.setAttribute('data-explicit-max-height', 'true')
            } else {
                this.root.style.removeProperty('--editor-max-height')
                this.root.removeAttribute('data-explicit-max-height')
            }
        }
        if (minHeight) {
            this.root.style.setProperty('--editor-min-height', minHeight)
        } else {
            this.root.style.removeProperty('--editor-min-height')
        }
        this.syncExternalHeightConstraint()
        this.syncToolbarStickyFallback()
    }

    private syncExternalHeightConstraint(): void {
        if (typeof getComputedStyle !== 'function' || !this.root.isConnected) return
        const host = this.root.parentElement
        const hostWrapper = host?.closest<HTMLElement>('[data-slot="editor-host"]') ?? null
        const editorWrapper = host?.closest<HTMLElement>('[data-slot="editor"]') ?? null
        const hasMaxHeight = [host, hostWrapper, editorWrapper].some((node) => {
            if (!node) return false
            const maxHeight = getComputedStyle(node).maxHeight
            return Boolean(maxHeight && maxHeight !== 'none')
        })

        let hasTallerExternalHeight = false
        if (!hasMaxHeight && !this.explicitMaxHeight && this.constrained && host && typeof window !== 'undefined') {
            const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
            const defaultCap = Math.min(window.innerHeight * 0.7, 42 * rootFontSize)
            const alreadyExternal = this.root.getAttribute('data-external-constrained') === 'true'
            if (
                host.clientHeight > this.root.offsetHeight + 2 ||
                (alreadyExternal && host.clientHeight > defaultCap + 2)
            ) {
                hasTallerExternalHeight = true
            }
        }

        if (hasMaxHeight || hasTallerExternalHeight) {
            this.root.setAttribute('data-external-constrained', 'true')
        } else {
            this.root.removeAttribute('data-external-constrained')
        }
    }

    private findPositionedObstruction(
        startEl: HTMLElement,
        shellRect: DOMRect,
        containerTop: number,
        maxScanY: number,
    ): number {
        let cur: HTMLElement | null = startEl
        while (
            cur &&
            cur !== document.body &&
            cur !== document.documentElement &&
            !cur.contains(this.root)
        ) {
            const style = getComputedStyle(cur)
            if (style.position === 'fixed' || style.position === 'sticky') {
                const rect = cur.getBoundingClientRect()
                const overlapW =
                    Math.min(rect.right, shellRect.right) - Math.max(rect.left, shellRect.left)
                if (
                    overlapW >= Math.min(shellRect.width * 0.35, 160) &&
                    rect.height > 0 &&
                    rect.height < window.innerHeight * 0.45 &&
                    rect.bottom > containerTop &&
                    rect.bottom <= maxScanY
                ) {
                    return rect.bottom
                }
            }
            cur = cur.parentElement
        }
        return 0
    }

    private detectTopObstructionOffset(containerTop: number): number {
        if (
            typeof document === 'undefined' ||
            typeof document.elementsFromPoint !== 'function' ||
            typeof window === 'undefined'
        ) {
            return 0
        }
        const shellRect = this.root.getBoundingClientRect()
        if (shellRect.width <= 0 || shellRect.bottom <= containerTop || shellRect.top >= window.innerHeight) {
            return 0
        }

        const minX = Math.max(1, shellRect.left + 8)
        const maxX = Math.min(window.innerWidth - 1, shellRect.right - 8)
        if (maxX <= minX) return 0
        const sampleXs = [
            minX + (maxX - minX) * 0.25,
            minX + (maxX - minX) * 0.5,
            minX + (maxX - minX) * 0.75,
        ]

        const maxScanY = Math.min(window.innerHeight * 0.45, containerTop + 260)
        let offsetBottom = containerTop

        for (let layer = 0; layer < 4; layer += 1) {
            const probeY = offsetBottom + 4
            if (probeY >= maxScanY) break
            let nextBottom = offsetBottom
            for (const x of sampleXs) {
                const stack = document.elementsFromPoint(x, probeY)
                for (const el of stack) {
                    if (
                        !(el instanceof HTMLElement) ||
                        el === document.documentElement ||
                        el === document.body ||
                        this.root.contains(el) ||
                        el.contains(this.root)
                    ) {
                        continue
                    }
                    const bottom = this.findPositionedObstruction(el, shellRect, containerTop, maxScanY)
                    if (bottom > nextBottom) {
                        nextBottom = bottom
                    }
                }
            }
            if (nextBottom <= offsetBottom + 1) break
            offsetBottom = nextBottom
        }

        return Math.max(0, Math.round(offsetBottom - containerTop))
    }

    private findToolbarStickyBlocker(): { blocked: boolean; scrollTarget: HTMLElement | Window } {
        let blocked = false
        let scrollTarget: HTMLElement | Window = window
        let node: HTMLElement | null = this.root.parentElement

        while (node && node !== document.body && node !== document.documentElement) {
            const style = getComputedStyle(node)
            const ox = style.overflowX
            const oy = style.overflowY
            const createsScrollBox =
                ox === 'hidden' ||
                ox === 'auto' ||
                ox === 'scroll' ||
                oy === 'hidden' ||
                oy === 'auto' ||
                oy === 'scroll'

            if (createsScrollBox) {
                const canScrollY =
                    (oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1
                if (canScrollY) {
                    scrollTarget = node
                    break
                }
                blocked = true
            }
            node = node.parentElement
        }

        if (!blocked && document.body && document.documentElement) {
            const docStyle = getComputedStyle(document.documentElement)
            const bodyStyle = getComputedStyle(document.body)
            if (
                (docStyle.overflowX !== 'visible' || docStyle.overflowY !== 'visible') &&
                (bodyStyle.overflowX === 'hidden' || bodyStyle.overflowY === 'hidden')
            ) {
                blocked = true
            }
        }

        return { blocked, scrollTarget }
    }

    private syncToolbarStickyFallback(): void {
        if (
            typeof window === 'undefined' ||
            typeof getComputedStyle !== 'function' ||
            !this.root.isConnected ||
            this.isScrollConstrained()
        ) {
            this.stopToolbarStickyFallback()
            return
        }

        const { blocked, scrollTarget } = this.findToolbarStickyBlocker()
        this.toolbarStickyBlocked = blocked

        if (this.toolbarStickyCleanup && this.toolbarStickyTarget === scrollTarget) {
            this.scheduleToolbarStickyUpdate()
            return
        }

        this.stopToolbarStickyFallback()
        this.toolbarStickyBlocked = blocked
        this.toolbarStickyTarget = scrollTarget
        if (blocked) {
            this.root.setAttribute('data-toolbar-fallback', 'true')
        }

        const onScrollOrResize = () => this.scheduleToolbarStickyUpdate()
        scrollTarget.addEventListener('scroll', onScrollOrResize, { passive: true })
        if (scrollTarget !== window) {
            window.addEventListener('scroll', onScrollOrResize, { passive: true })
        }
        window.addEventListener('resize', onScrollOrResize, { passive: true })

        this.toolbarStickyCleanup = () => {
            scrollTarget.removeEventListener('scroll', onScrollOrResize)
            if (scrollTarget !== window) {
                window.removeEventListener('scroll', onScrollOrResize)
            }
            window.removeEventListener('resize', onScrollOrResize)
        }
        this.updateToolbarStickyOffset()
    }

    private scheduleToolbarStickyUpdate(): void {
        if (this.toolbarStickyRafId) return
        this.toolbarStickyRafId = requestAnimationFrame(() => {
            this.toolbarStickyRafId = 0
            this.updateToolbarStickyOffset()
        })
    }

    private updateToolbarStickyOffset(): void {
        if (!this.root.isConnected || this.isScrollConstrained() || !this.toolbarStickyTarget) {
            this.root.style.removeProperty('--_ed-sticky-top')
            this.toolbarSlot.style.transform = ''
            return
        }

        // Batch all DOM reads before any style writes to avoid forced synchronous reflow.
        const containerTop =
            this.toolbarStickyTarget instanceof Window
                ? 0
                : Math.max(0, this.toolbarStickyTarget.getBoundingClientRect().top)
        const shellStyle = getComputedStyle(this.root)
        const explicitTopRaw = shellStyle.getPropertyValue('--editor-toolbar-top').trim()

        let explicitTopPx: number | null = null
        if (explicitTopRaw) {
            const parsed = Number.parseFloat(explicitTopRaw)
            if (Number.isFinite(parsed)) {
                if (explicitTopRaw.endsWith('rem')) {
                    const rootFs =
                        Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
                    explicitTopPx = parsed * rootFs
                } else {
                    explicitTopPx = parsed
                }
            }
        }

        const detectedTop =
            explicitTopPx === null ? this.detectTopObstructionOffset(containerTop) : 0
        const toolbarTopOffset = explicitTopPx ?? detectedTop

        let fallbackTransform = ''
        if (this.toolbarStickyBlocked) {
            const borderTop = Number.parseFloat(shellStyle.borderTopWidth) || 0
            const borderBottom = Number.parseFloat(shellStyle.borderBottomWidth) || 0
            const shellRect = this.root.getBoundingClientRect()
            const toolbarHeight = this.toolbarSlot.offsetHeight
            const footerHeight = this.footerEl.offsetHeight
            const desired = containerTop + toolbarTopOffset - (shellRect.top + borderTop)
            const maxOffset = Math.max(
                0,
                shellRect.height - borderTop - borderBottom - toolbarHeight - footerHeight,
            )
            const clamped = Math.min(Math.max(0, desired), maxOffset)
            fallbackTransform = clamped > 0.5 ? `translate3d(0, ${clamped}px, 0)` : ''
        }

        // Commit style writes in one pass.
        if (detectedTop > 0) {
            this.root.style.setProperty('--_ed-sticky-top', `${detectedTop}px`)
        } else {
            this.root.style.removeProperty('--_ed-sticky-top')
        }

        if (!this.toolbarStickyBlocked) {
            this.root.removeAttribute('data-toolbar-fallback')
            this.toolbarSlot.style.transform = ''
            return
        }

        this.toolbarSlot.style.transform = fallbackTransform
    }

    private stopToolbarStickyFallback(): void {
        this.toolbarStickyCleanup?.()
        this.toolbarStickyCleanup = null
        this.toolbarStickyTarget = null
        this.toolbarStickyBlocked = false
        if (this.toolbarStickyRafId) {
            cancelAnimationFrame(this.toolbarStickyRafId)
            this.toolbarStickyRafId = 0
        }
        this.root.removeAttribute('data-toolbar-fallback')
        this.root.style.removeProperty('--_ed-sticky-top')
        this.toolbarSlot.style.transform = ''
    }

    isScrollConstrained(): boolean {
        return (
            this.fullscreen ||
            this.constrained ||
            this.root.getAttribute('data-external-constrained') === 'true' ||
            this.canvas.scrollHeight > this.canvas.clientHeight + 1
        )
    }

    isFullscreen(): boolean {
        return this.fullscreen
    }

    openLinkShortcut(): boolean {
        if (!this.editor || !this.editor.isEditable || this.sourceMode) return false
        const bubbleLink = this.bubbleElement.isConnected
            ? this.bubbleElement.querySelector<HTMLButtonElement>('[data-command="selectionLink"]')
            : null
        let trigger = bubbleLink ?? this.toolbarRefs.link
        if (!trigger) return false
        if (trigger === this.toolbarRefs.link && this.toolbarCollapsed) {
            this.setToolbarCollapsed(false, false)
        }
        const t = this.callbacks.getMessage
        this.popovers.open(trigger, t('link'), 'editor-link-popover', (close) =>
            renderLinkPopover(this.editor!, t, close),
        )
        return true
    }

    openFindShortcut(): boolean {
        if (
            !this.editor ||
            this.sourceMode ||
            this.callbacks.isBasicPreset() ||
            this.callbacks.isDisabled()
        ) {
            return false
        }
        const trigger = this.toolbarRefs.find
        if (!trigger) return false
        if (this.toolbarCollapsed) {
            this.setToolbarCollapsed(false, false)
        }
        const t = this.callbacks.getMessage
        this.popovers.open(
            trigger,
            t('findAndReplace'),
            'editor-find-popover',
            (close, onCleanup) => renderFindPanelPopover(this.editor!, t, close, onCleanup),
        )
        return true
    }

    onBubbleShow = (): void => {
        if (!this.editor || this.editor.isDestroyed) return
        // Keep hidden until computePosition resolves to prevent a 1-frame flash at stale coordinates.
        this.bubbleElement.style.visibility = 'hidden'
        this.stopBubbleTracking()

        const onWindowResize = () => this.scheduleBubbleReposition()
        window.addEventListener('resize', onWindowResize, { passive: true })

        let resizeObserver: ResizeObserver | null = null
        if (typeof ResizeObserver !== 'undefined') {
            let first = true
            resizeObserver = new ResizeObserver(() => {
                if (first) {
                    first = false
                    return
                }
                this.scheduleBubbleReposition()
            })
            resizeObserver.observe(this.bubbleElement)
        }

        this.bubbleCleanup = () => {
            window.removeEventListener('resize', onWindowResize)
            resizeObserver?.disconnect()
        }
    }

    onBubbleHide = (): void => {
        this.stopBubbleTracking()
        this.bubblePositionVersion += 1
        if (this.popovers.isAnchoredIn(this.bubbleElement)) {
            this.popovers.close(false)
        }
    }

    private stopBubbleTracking(): void {
        this.bubbleCleanup?.()
        this.bubbleCleanup = null
        if (this.bubbleRafId) {
            cancelAnimationFrame(this.bubbleRafId)
            this.bubbleRafId = 0
        }
    }

    private scheduleBubbleReposition(): void {
        if (this.bubbleRafId || !this.bubbleElement.isConnected) return
        this.bubbleRafId = requestAnimationFrame(() => {
            this.bubbleRafId = 0
            this.repositionBubble()
        })
    }

    private repositionBubble(): void {
        if (!this.editor || this.editor.isDestroyed || !this.bubbleElement.isConnected) return
        const reference = this.getBubbleReference()
        if (!reference) return

        const version = ++this.bubblePositionVersion
        computePosition(reference, this.bubbleElement, {
            placement: 'top',
            strategy: 'absolute',
            middleware: [
                offset(8),
                flip({ boundary: this.canvas, padding: 8 }),
                shift({ boundary: this.canvas, padding: 8 }),
            ],
        }).then(({ x, y, strategy }) => {
            if (
                version !== this.bubblePositionVersion ||
                !this.editor ||
                this.editor.isDestroyed ||
                !this.bubbleElement.isConnected
            ) {
                return
            }
            this.bubbleElement.style.width = 'max-content'
            this.bubbleElement.style.position = strategy
            this.bubbleElement.style.left = `${x}px`
            this.bubbleElement.style.top = `${y}px`
            this.bubbleElement.style.visibility = 'visible'
        })
    }

    private closeDialog(): void {
        this.closeActiveDialog?.()
        this.closeActiveDialog = null
    }

    private setFullscreen(next: boolean): void {
        if (next && this.callbacks.isDisabled()) return
        if (this.fullscreen === next) return
        this.popovers.close(false)
        this.fullscreen = next

        const rootEl = this.root as HTMLDivElement & {
            showPopover?: () => void
            hidePopover?: () => void
        }

        if (next) {
            this.root.setAttribute('data-fullscreen', 'true')
            if (!this.hasFullscreenScrollLock) {
                acquireFullscreenScrollLock()
                this.hasFullscreenScrollLock = true
            }
            if (typeof rootEl.showPopover === 'function') {
                this.root.setAttribute('popover', 'manual')
                try {
                    rootEl.showPopover()
                } catch {
                    // Fallback to fixed positioning if popover promotion is unavailable.
                }
            }
            document.addEventListener('keydown', this.onDocKeyDownBound)
            if (typeof document !== 'undefined' && !this.root.contains(document.activeElement)) {
                if (this.editor?.isEditable || this.sourceMode) {
                    this.focus()
                }
                if (!this.root.contains(document.activeElement)) {
                    this.toolbarRefs.fullscreen?.focus()
                }
            }
        } else {
            document.removeEventListener('keydown', this.onDocKeyDownBound)
            if (typeof rootEl.hidePopover === 'function' && this.root.hasAttribute('popover')) {
                try {
                    rootEl.hidePopover()
                } catch {
                    // Already closed.
                }
                this.root.removeAttribute('popover')
            }
            this.root.setAttribute('data-fullscreen', 'false')
            if (this.hasFullscreenScrollLock) {
                releaseFullscreenScrollLock()
                this.hasFullscreenScrollLock = false
            }
        }

        this.syncToolbarValues()
        this.syncToolbarStickyFallback()
        if (this.bubbleElement.isConnected) {
            this.scheduleBubbleReposition()
        }
    }

    private toggleSourceMode(): void {
        if (!this.editor) return
        if (!this.sourceMode && this.callbacks.isDisabled()) return
        if (this.sourceMode) {
            this.flushSourceInput()
        }
        this.callbacks.onResetMedia()
        this.popovers.close(false)
        this.closeDialog()
        this.setError('')
        this.editor.view.dispatch(closeHistory(this.editor.state.tr))

        this.sourceMode = !this.sourceMode
        if (this.sourceMode) {
            this.sourceDirty = false
            const outputType = this.callbacks.getOutputType()
            this.sourceTextarea.value = getSourceText(
                this.editor,
                outputType,
                this.callbacks.serialize,
            )
            this.sourceTextarea.setAttribute(
                'aria-label',
                this.callbacks.getMessage(outputType === 'markdown' ? 'markdownSource' : 'htmlSource'),
            )
            this.canvas.hidden = true
            this.outlineEl.hidden = true
            this.sourceTextarea.hidden = false
            this.rebuildToolbar()
            this.syncState()
            this.sourceTextarea.focus()
        } else {
            this.sourceTextarea.hidden = true
            this.canvas.hidden = false
            this.rebuildToolbar()
            this.renderOutline()
            this.syncState()
            requestAnimationFrame(() => {
                if (this.editor && !this.editor.isDestroyed) {
                    this.editor.commands.focus()
                }
            })
        }
    }

    private onSourceInput(): void {
        if (!this.editor || !this.editor.isEditable) return
        this.sourceDirty = true
        if (this.sourceSyncTimer) {
            window.clearTimeout(this.sourceSyncTimer)
        }
        this.sourceSyncTimer = window.setTimeout(() => {
            this.sourceSyncTimer = 0
            this.flushSourceInput()
        }, 120)
    }

    flushSourceInput(): void {
        if (this.sourceSyncTimer) {
            window.clearTimeout(this.sourceSyncTimer)
            this.sourceSyncTimer = 0
        }
        if (!this.sourceDirty || !this.sourceMode || !this.editor || !this.editor.isEditable) return
        this.sourceDirty = false
        const t = this.callbacks.getMessage
        const outputType = this.callbacks.getOutputType()
        try {
            applySourceText(this.editor, this.sourceTextarea.value, outputType, t)
            this.setError('')
        } catch (reason) {
            this.setError(reason instanceof Error ? reason.message : String(reason))
        }
    }

    private syncZoom(): void {
        const scale = String(Number(this.zoom) / 100)
        this.canvas.style.setProperty('--editor-zoom', scale)
        this.sourceTextarea.style.setProperty('--editor-zoom', scale)
    }

    private rebuildChrome(): void {
        const t = this.callbacks.getMessage
        this.canvas.style.setProperty('--file-label', JSON.stringify(t('file')))
        this.zoomSelect.setAttribute('aria-label', t('zoom'))
        this.dropOverlayTextEl.textContent = t('dropFilesToUpload')
        this.errorDismissBtn.setAttribute('aria-label', t('close'))
        this.errorDismissBtn.title = t('close')
        this.syncZoom()
        this.syncPendingBanner()
        this.lastFullscreenIcon = null
        this.rebuildToolbar()
        this.renderOutline()
        this.lastBubbleContextKey = ''
        if (this.bubbleElement.isConnected) {
            this.syncBubbleMenu(true)
            this.scheduleBubbleReposition()
        }
        this.syncFooter()
    }

    private rebuildToolbar(): void {
        this.cleanupToolbar?.()
        this.cleanupToolbar = null
        this.row2El = null
        this.toolbarRefs = {
            marks: new Map(),
            aligns: new Map(),
            lists: new Map(),
            mediaButtons: new Map(),
        }

        const t = this.callbacks.getMessage
        const editor = this.editor
        if (!editor) return

        if (this.sourceMode) {
            const outputType = this.callbacks.getOutputType()
            const label = t(outputType === 'markdown' ? 'markdownSource' : 'htmlSource')
            const backBtn = createToolButton({
                icon: 'arrowLeft',
                label: t('back'),
                text: t('back'),
                command: 'exitSource',
                onClick: () => this.toggleSourceMode(),
            })
            const toolbar = el(
                'div',
                {
                    role: 'toolbar',
                    class: 'editor-toolbar editor-source-toolbar',
                    'aria-label': t('sourceTools'),
                },
                el(
                    'div',
                    { class: 'editor-toolbar-row' },
                    el('span', { class: 'editor-source-mode-label' }, createIcon('source', 16), label),
                    backBtn,
                ),
            )
            this.toolbarMount.replaceChildren(toolbar)
            this.cleanupToolbar = wireRovingToolbar(toolbar)
            return
        }

        const basic = this.callbacks.isBasicPreset()
        const disabled = this.callbacks.isDisabled()
        this.lastEditableState = editor.isEditable
        this.lastDisabledState = disabled

        // Calm, compact single-row Reader Toolbar when readonly/disabled
        if (!editor.isEditable) {
            const readerToolbar = el('div', {
                role: 'toolbar',
                class: 'editor-toolbar editor-readonly-toolbar',
                'aria-label': t('documentTools'),
            })
            const row = el('div', { class: 'editor-toolbar-row editor-toolbar-row-readonly' })
            const docToolsGroup = createToolbarGroup(t('documentTools'), 'editor-document-tools')

            if (!basic) {
                this.toolbarRefs.find = createToolButton({
                    icon: 'search',
                    label: t('findAndReplace'),
                    shortcut: 'Mod+Shift+F',
                    command: 'find',
                    onClick: (_e, btn) => {
                        if (this.callbacks.isDisabled()) return
                        this.popovers.toggle(
                            btn,
                            t('findAndReplace'),
                            'editor-find-popover',
                            (close, onCleanup) => renderFindPanelPopover(editor, t, close, onCleanup),
                        )
                    },
                })
                this.toolbarRefs.find.disabled = disabled
                this.toolbarRefs.find.setAttribute('aria-haspopup', 'dialog')
                this.toolbarRefs.find.setAttribute('aria-expanded', 'false')

                this.toolbarRefs.outline = createToolButton({
                    icon: 'outline',
                    label: t('outline'),
                    command: 'outline',
                    onClick: () => {
                        if (this.callbacks.isDisabled()) return
                        this.showOutline = !this.showOutline
                        this.renderOutline()
                        this.syncToolbarValues()
                    },
                })
                this.toolbarRefs.outline.disabled = disabled
                docToolsGroup.append(this.toolbarRefs.find, this.toolbarRefs.outline)
            }

            const sourceLabel = t(
                this.callbacks.getOutputType() === 'markdown' ? 'markdownSource' : 'htmlSource',
            )
            this.toolbarRefs.source = createToolButton({
                icon: 'source',
                label: sourceLabel,
                command: 'source',
                onClick: () => this.toggleSourceMode(),
            })
            this.toolbarRefs.source.disabled = disabled
            this.toolbarRefs.fullscreen = createToolButton({
                icon: this.fullscreen ? 'minimize' : 'maximize',
                label: t(this.fullscreen ? 'exitFullscreen' : 'fullscreen'),
                command: 'fullscreen',
                onClick: () => this.setFullscreen(!this.fullscreen),
            })
            this.toolbarRefs.fullscreen.disabled = disabled
            docToolsGroup.append(this.toolbarRefs.source, this.toolbarRefs.fullscreen)

            if (!disabled) {
                row.append(el('span', { class: 'editor-readonly-badge' }, t('readOnly')))
            }
            row.append(docToolsGroup)
            readerToolbar.append(row)
            this.root.setAttribute('data-toolbar-collapsed', 'false')
            this.toolbarMount.replaceChildren(readerToolbar)
            this.cleanupToolbar = wireRovingToolbar(readerToolbar)
            return
        }

        const toolbar = el('div', {
            role: 'toolbar',
            class: 'editor-toolbar',
            'aria-label': t('textFormatting'),
        })

        // Row 1 (Core writing strip — stays compact on desktop & reachable on mobile):
        // History | Paragraph Style | Core Marks | Color & Clear | Link & Image | Collapse toggle
        const row1 = el('div', { class: 'editor-toolbar-row editor-toolbar-row-primary' })

        const historyGroup = createToolbarGroup(t('history'))
        this.toolbarRefs.undo = createToolButton({
            icon: 'undo',
            label: t('undo'),
            shortcut: 'Mod+Z',
            command: 'undo',
            onClick: () => editor.chain().focus().undo().run(),
        })
        this.toolbarRefs.redo = createToolButton({
            icon: 'redo',
            label: t('redo'),
            shortcut: 'Mod+Shift+Z',
            command: 'redo',
            onClick: () => editor.chain().focus().redo().run(),
        })
        historyGroup.append(this.toolbarRefs.undo, this.toolbarRefs.redo)

        const headingGroup = createToolbarGroup(t('paragraphStyle'))
        const headingSelect = el(
            'select',
            {
                class: 'editor-select editor-select-heading',
                'aria-label': t('paragraphStyle'),
                title: t('paragraphStyle'),
            },
            el('option', { value: '', hidden: true }, t('paragraphStyle')),
            el('option', { value: 'paragraph' }, t('paragraph')),
            ...[1, 2, 3, 4, 5, 6].map((level) =>
                el('option', { value: String(level) }, t('headingLevel', { level })),
            ),
        )
        headingSelect.addEventListener('change', () => {
            if (headingSelect.value === 'paragraph') {
                editor.chain().focus().setParagraph().run()
            } else if (headingSelect.value) {
                editor
                    .chain()
                    .focus()
                    .setHeading({ level: Number(headingSelect.value) as 1 | 2 | 3 | 4 | 5 | 6 })
                    .run()
            }
        })
        this.toolbarRefs.heading = headingSelect
        headingGroup.append(headingSelect)

        const inlineGroup = createToolbarGroup(t('inlineFormatting'))
        const coreMarkSpecs: Array<
            ['bold' | 'italic' | 'underline' | 'strike' | 'code', string, () => void]
        > = [
            ['bold', 'Mod+B', () => editor.chain().focus().toggleBold().run()],
            ['italic', 'Mod+I', () => editor.chain().focus().toggleItalic().run()],
            ['underline', 'Mod+U', () => editor.chain().focus().toggleUnderline().run()],
            ['strike', 'Mod+Shift+S', () => editor.chain().focus().toggleStrike().run()],
            ['code', 'Mod+E', () => editor.chain().focus().toggleCode().run()],
        ]
        for (const [name, shortcut, action] of coreMarkSpecs) {
            const btn = createToolButton({
                icon: name,
                label: t(name),
                shortcut,
                command: name,
                onClick: action,
            })
            this.toolbarRefs.marks.set(name, btn)
            inlineGroup.append(btn)
        }

        const colorGroup = createToolbarGroup(t('colorAndFormatting'))
        if (!basic) {
            this.toolbarRefs.textColor = createToolButton({
                icon: 'textColor',
                label: t('textColor'),
                className: 'editor-color-btn',
                command: 'textColor',
                onClick: (_e, btn) => {
                    const current = String(editor.getAttributes('textStyle').color ?? '')
                    this.popovers.toggle(btn, t('textColor'), 'editor-color-popover', (close) =>
                        renderColorPopover(editor, 'textColor', current, t, close),
                    )
                },
            })
            this.toolbarRefs.textColor.setAttribute('aria-haspopup', 'dialog')
            this.toolbarRefs.textColor.setAttribute('aria-expanded', 'false')

            this.toolbarRefs.highlight = createToolButton({
                icon: 'highlight',
                label: t('highlight'),
                shortcut: 'Mod+Shift+H',
                className: 'editor-color-btn',
                command: 'highlight',
                onClick: (_e, btn) => {
                    const current = String(editor.getAttributes('highlight').color ?? '')
                    this.popovers.toggle(btn, t('highlight'), 'editor-color-popover', (close) =>
                        renderColorPopover(editor, 'highlight', current, t, close),
                    )
                },
            })
            this.toolbarRefs.highlight.setAttribute('aria-haspopup', 'dialog')
            this.toolbarRefs.highlight.setAttribute('aria-expanded', 'false')

            colorGroup.append(this.toolbarRefs.textColor, this.toolbarRefs.highlight)
        }

        // Confirmed feature: Clear Styles button opens popover with checkbox "同时清除格式"
        this.toolbarRefs.clearStyles = createToolButton({
            icon: 'eraser',
            label: t('clearStyles'),
            chevron: true,
            command: 'clearStyles',
            onClick: (_e, btn) => {
                this.popovers.toggle(btn, t('clearStyles'), 'editor-clear-popover', (close) =>
                    renderClearStylesPopover(editor, t, this.clearState, close),
                )
            },
        })
        this.toolbarRefs.clearStyles.setAttribute('aria-haspopup', 'dialog')
        this.toolbarRefs.clearStyles.setAttribute('aria-expanded', 'false')
        colorGroup.append(this.toolbarRefs.clearStyles)

        const listsGroup = createToolbarGroup(t('listsAndBlocks'))
        const listSpecs: Array<['bulletList' | 'orderedList' | 'taskList', string, () => void]> = [
            ['bulletList', 'Mod+Shift+8', () => editor.chain().focus().toggleBulletList().run()],
            ['orderedList', 'Mod+Shift+7', () => editor.chain().focus().toggleOrderedList().run()],
        ]
        if (!basic) {
            listSpecs.push([
                'taskList',
                'Mod+Shift+9',
                () => editor.chain().focus().toggleTaskList().run(),
            ])
        }
        for (const [name, shortcut, action] of listSpecs) {
            const btn = createToolButton({
                icon: name,
                label: t(name),
                shortcut,
                command: name,
                onClick: action,
            })
            this.toolbarRefs.lists.set(name, btn)
            listsGroup.append(btn)
        }

        this.toolbarRefs.blockquote = createToolButton({
            icon: 'quote',
            label: t('quote'),
            shortcut: 'Mod+Shift+B',
            command: 'blockquote',
            onClick: () => editor.chain().focus().toggleBlockquote().run(),
        })
        listsGroup.append(this.toolbarRefs.blockquote)

        const quickInsertGroup = createToolbarGroup(t('insertContent'))
        this.toolbarRefs.link = createToolButton({
            icon: 'link',
            label: t('link'),
            shortcut: 'Mod+K',
            command: 'link',
            onClick: (_e, btn) => {
                this.popovers.toggle(btn, t('link'), 'editor-link-popover', (close) =>
                    renderLinkPopover(editor, t, close),
                )
            },
        })
        this.toolbarRefs.link.setAttribute('aria-haspopup', 'dialog')
        this.toolbarRefs.link.setAttribute('aria-expanded', 'false')

        const imageBtn = createToolButton({
            icon: MEDIA_ICONS.image,
            label: t('image'),
            command: 'media-image',
            onClick: () => this.openMediaModal('image', 'insert'),
        })
        imageBtn.setAttribute('aria-haspopup', 'dialog')
        this.toolbarRefs.mediaButtons.set('image', imageBtn)
        quickInsertGroup.append(this.toolbarRefs.link, imageBtn)

        row1.append(historyGroup, headingGroup, inlineGroup, colorGroup, listsGroup, quickInsertGroup)

        const docToolsGroup = createToolbarGroup(t('documentTools'), 'editor-document-tools')
        if (!basic) {
            this.toolbarRefs.find = createToolButton({
                icon: 'search',
                label: t('findAndReplace'),
                shortcut: 'Mod+Shift+F',
                command: 'find',
                onClick: (_e, btn) => {
                    this.popovers.toggle(
                        btn,
                        t('findAndReplace'),
                        'editor-find-popover',
                        (close, onCleanup) => renderFindPanelPopover(editor, t, close, onCleanup),
                    )
                },
            })
            this.toolbarRefs.find.setAttribute('aria-haspopup', 'dialog')
            this.toolbarRefs.find.setAttribute('aria-expanded', 'false')

            this.toolbarRefs.outline = createToolButton({
                icon: 'outline',
                label: t('outline'),
                command: 'outline',
                onClick: () => {
                    this.showOutline = !this.showOutline
                    this.renderOutline()
                    this.syncToolbarValues()
                },
            })
            docToolsGroup.append(this.toolbarRefs.find, this.toolbarRefs.outline)
        }

        const sourceLabel = t(
            this.callbacks.getOutputType() === 'markdown' ? 'markdownSource' : 'htmlSource',
        )
        this.toolbarRefs.source = createToolButton({
            icon: 'source',
            label: sourceLabel,
            command: 'source',
            onClick: () => this.toggleSourceMode(),
        })

        this.toolbarRefs.fullscreen = createToolButton({
            icon: this.fullscreen ? 'minimize' : 'maximize',
            label: t(this.fullscreen ? 'exitFullscreen' : 'fullscreen'),
            command: 'fullscreen',
            onClick: () => this.setFullscreen(!this.fullscreen),
        })
        docToolsGroup.append(this.toolbarRefs.source, this.toolbarRefs.fullscreen)

        if (basic) {
            row1.append(docToolsGroup)
            toolbar.append(row1)
            this.root.setAttribute('data-toolbar-collapsed', 'false')
            this.toolbarMount.replaceChildren(toolbar)
            this.cleanupToolbar = wireRovingToolbar(toolbar)
            return
        }

        const collapseToggleGroup = createToolbarGroup(
            t(this.toolbarCollapsed ? 'expandToolbar' : 'collapseToolbar'),
            'editor-toolbar-collapse-group',
        )
        this.toolbarRefs.toggleToolbar = createToolButton({
            icon: this.toolbarCollapsed ? 'chevronDown' : 'chevronUp',
            label: t(this.toolbarCollapsed ? 'expandToolbar' : 'collapseToolbar'),
            className: 'editor-toolbar-collapse-btn',
            command: 'toggleToolbar',
            onClick: () => this.setToolbarCollapsed(!this.toolbarCollapsed, true),
        })
        this.toolbarRefs.toggleToolbar.setAttribute('aria-expanded', String(!this.toolbarCollapsed))
        collapseToggleGroup.append(this.toolbarRefs.toggleToolbar)

        row1.append(collapseToggleGroup)
        toolbar.append(row1)

        // Row 2 (Extended studio strip — collapsible):
        // Typography details | Alignment | More blocks, Table & Rich Media | Document Tools
        const row2 = el('div', {
            class: 'editor-toolbar-row editor-toolbar-row-secondary',
            hidden: this.toolbarCollapsed,
        })
        this.row2El = row2

        const extendedTypoGroup = createToolbarGroup(t('typography'))
        const makeStyleSelect = (
            className: string,
            label: string,
            values: string[],
            translateOption: boolean,
            onSelect: (val: string) => void,
        ) => {
            const select = el(
                'select',
                {
                    class: `editor-select ${className}`,
                    'aria-label': label,
                    title: label,
                },
                el('option', { value: '' }, label),
                ...values.map((val) => el('option', { value: val }, translateOption ? t(val) : val)),
            )
            select.addEventListener('change', () => onSelect(select.value))
            return select
        }

        this.toolbarRefs.fontFamily = makeStyleSelect(
            'editor-select-font',
            t('fontFamily'),
            TYPEFACES,
            true,
            (val) => {
                const chain = editor.chain().focus()
                if (val) chain.setFontFamily(val).run()
                else chain.unsetFontFamily().run()
            },
        )
        this.toolbarRefs.fontSize = makeStyleSelect(
            'editor-select-size',
            t('fontSize'),
            FONT_SIZES,
            false,
            (val) => {
                const chain = editor.chain().focus()
                if (val) chain.setFontSize(val).run()
                else chain.unsetFontSize().run()
            },
        )
        this.toolbarRefs.lineHeight = makeStyleSelect(
            'editor-select-leading',
            t('lineHeight'),
            LINE_HEIGHTS,
            false,
            (val) => {
                const chain = editor.chain().focus()
                if (val) chain.setLineHeight(val).run()
                else chain.unsetLineHeight().run()
            },
        )

        this.toolbarRefs.backgroundColor = createToolButton({
            icon: 'backgroundColor',
            label: t('backgroundColor'),
            className: 'editor-color-btn',
            command: 'backgroundColor',
            onClick: (_e, btn) => {
                const current = String(editor.getAttributes('textStyle').backgroundColor ?? '')
                this.popovers.toggle(btn, t('backgroundColor'), 'editor-color-popover', (close) =>
                    renderColorPopover(editor, 'backgroundColor', current, t, close),
                )
            },
        })
        this.toolbarRefs.backgroundColor.setAttribute('aria-haspopup', 'dialog')
        this.toolbarRefs.backgroundColor.setAttribute('aria-expanded', 'false')

        const subBtn = createToolButton({
            icon: 'subscript',
            label: t('subscript'),
            shortcut: 'Mod+,',
            command: 'subscript',
            onClick: () => editor.chain().focus().toggleSubscript().run(),
        })
        const supBtn = createToolButton({
            icon: 'superscript',
            label: t('superscript'),
            shortcut: 'Mod+.',
            command: 'superscript',
            onClick: () => editor.chain().focus().toggleSuperscript().run(),
        })
        this.toolbarRefs.marks.set('subscript', subBtn)
        this.toolbarRefs.marks.set('superscript', supBtn)

        extendedTypoGroup.append(
            this.toolbarRefs.fontFamily,
            this.toolbarRefs.fontSize,
            this.toolbarRefs.lineHeight,
            this.toolbarRefs.backgroundColor,
            subBtn,
            supBtn,
        )
        row2.append(extendedTypoGroup)

        const alignGroup = createToolbarGroup(t('paragraphAlignment'))
        const alignSpecs: Array<
            [
                'left' | 'center' | 'right' | 'justify',
                'alignLeft' | 'alignCenter' | 'alignRight' | 'alignJustify',
                string,
            ]
        > = [
            ['left', 'alignLeft', 'Mod+Shift+L'],
            ['center', 'alignCenter', 'Mod+Shift+E'],
            ['right', 'alignRight', 'Mod+Shift+R'],
            ['justify', 'alignJustify', 'Mod+Shift+J'],
        ]
        for (const [align, icon, shortcut] of alignSpecs) {
            const btn = createToolButton({
                icon,
                label: t(align),
                shortcut,
                command: `align-${align}`,
                onClick: () => editor.chain().focus().setTextAlign(align).run(),
            })
            this.toolbarRefs.aligns.set(align, btn)
            alignGroup.append(btn)
        }
        row2.append(alignGroup)

        const insertGroup = createToolbarGroup(t('insertContent'))
        this.toolbarRefs.moreBlocks = createToolButton({
            icon: 'ellipsis',
            label: t('moreBlocks'),
            command: 'moreBlocks',
            onClick: (_e, btn) => {
                this.popovers.toggle(btn, t('moreBlocks'), 'editor-action-popover', (close) =>
                    renderMoreBlocksPopover(editor, t, close),
                )
            },
        })
        this.toolbarRefs.moreBlocks.setAttribute('aria-haspopup', 'dialog')
        this.toolbarRefs.moreBlocks.setAttribute('aria-expanded', 'false')
        insertGroup.append(this.toolbarRefs.moreBlocks)

        this.toolbarRefs.table = createToolButton({
            icon: 'table',
            label: t('table'),
            chevron: true,
            command: 'table',
            onClick: (_e, btn) => {
                this.popovers.toggle(btn, t('table'), 'editor-table-popover', (close) =>
                    renderTablePickerPopover(editor, t, close),
                )
            },
        })
        this.toolbarRefs.table.setAttribute('aria-haspopup', 'dialog')
        this.toolbarRefs.table.setAttribute('aria-expanded', 'false')
        insertGroup.append(this.toolbarRefs.table)

        const extraMediaKinds: MediaKind[] = ['video', 'audio', 'file']
        for (const kind of extraMediaKinds) {
            const btn = createToolButton({
                icon: MEDIA_ICONS[kind],
                label: t(kind),
                command: `media-${kind}`,
                onClick: () => this.openMediaModal(kind, 'insert'),
            })
            btn.setAttribute('aria-haspopup', 'dialog')
            this.toolbarRefs.mediaButtons.set(kind, btn)
            insertGroup.append(btn)
        }

        this.toolbarRefs.embed = createToolButton({
            icon: 'embed',
            label: t('embed'),
            command: 'embed',
            onClick: () => this.openEmbedModal(false),
        })
        this.toolbarRefs.embed.setAttribute('aria-haspopup', 'dialog')
        insertGroup.append(this.toolbarRefs.embed)
        row2.append(insertGroup)

        row2.append(docToolsGroup)

        toolbar.append(row2)
        this.root.setAttribute('data-toolbar-collapsed', String(this.toolbarCollapsed))
        this.toolbarMount.replaceChildren(toolbar)
        this.syncToolbarCollapseButton()
        this.cleanupToolbar = wireRovingToolbar(toolbar)
    }

    private openMediaModal(kind: MediaKind, mode: 'insert' | 'replace' | 'settings'): void {
        if (!this.editor) return
        this.popovers.close(false)
        this.closeDialog()
        this.setError('')
        this.closeActiveDialog = openMediaDialog({
            container: this.root,
            editor: this.editor,
            kind,
            mode,
            t: this.callbacks.getMessage,
            onChooseLibrary: (selectedKind, replace) => {
                this.callbacks.onSelectFromLibrary(selectedKind, replace)
            },
            onClose: () => {
                this.closeActiveDialog = null
                this.editor?.commands.focus()
            },
        })
    }

    private openEmbedModal(edit: boolean): void {
        if (!this.editor) return
        this.popovers.close(false)
        this.closeDialog()
        this.setError('')
        this.closeActiveDialog = openEmbedDialog({
            container: this.root,
            editor: this.editor,
            edit,
            t: this.callbacks.getMessage,
            onClose: () => {
                this.closeActiveDialog = null
                this.editor?.commands.focus()
            },
        })
    }

    private renderOutline(): void {
        this.refreshOutline(true)
    }

    private renderOutlineItems(): void {
        const t = this.callbacks.getMessage
        this.outlineEl.setAttribute('aria-label', t('documentOutline'))
        const heading = el('strong', {}, createIcon('outline', 15), t('documentOutline'))
        if (!this.outlineItems.length) {
            this.outlineEl.replaceChildren(heading, el('p', {}, t('emptyOutline')))
            return
        }

        const buttons = this.outlineItems.map((item) => {
            const btn = el(
                'button',
                { type: 'button', 'data-active': String(item.isActive) },
                item.textContent || t('untitled'),
            )
            btn.style.paddingInlineStart = `${Math.min(item.level, 6) * 8}px`
            btn.addEventListener('click', () => {
                if (!this.editor) return
                const targetPos = Math.min(item.pos + 1, this.editor.state.doc.content.size)
                this.editor.commands.setTextSelection(targetPos)
                const dom = this.editor.view.nodeDOM(item.pos)
                if (dom instanceof HTMLElement) {
                    dom.scrollIntoView({ block: 'nearest' })
                }
                if (this.editor.isEditable) {
                    this.editor.commands.focus()
                }
            })
            return btn
        })

        this.outlineEl.replaceChildren(heading, ...buttons)
    }

    syncState(): void {
        const disabled = this.callbacks.isDisabled()
        if (disabled) {
            if (this.fullscreen) {
                this.setFullscreen(false)
            }
            this.popovers.close(false)
        }
        if (
            this.editor &&
            !this.sourceMode &&
            (this.lastEditableState !== this.editor.isEditable ||
                this.lastDisabledState !== disabled)
        ) {
            this.rebuildToolbar()
        }
        this.syncToolbarValues()
        this.syncBubbleMenu()
        this.syncFooter()
        if (this.showOutline) {
            this.refreshOutline()
        }
        this.sourceTextarea.readOnly = !this.editor?.isEditable
        this.sourceTextarea.disabled = disabled
        this.zoomSelect.disabled = disabled
    }

    private syncToolbarValues(): void {
        const editor = this.editor
        if (!editor || this.sourceMode) return

        const editable = editor.isEditable
        const disabled = this.callbacks.isDisabled()
        const refs = this.toolbarRefs
        const t = this.callbacks.getMessage

        if (refs.undo) refs.undo.disabled = !editable || !editor.can().undo()
        if (refs.redo) refs.redo.disabled = !editable || !editor.can().redo()

        if (refs.heading) {
            refs.heading.disabled = !editable
            const level = editor.getAttributes('heading').level as number | undefined
            const activeHeading = level && editor.isActive('heading', { level })
            const headingVal = activeHeading
                ? String(level)
                : editor.isActive('paragraph')
                  ? 'paragraph'
                  : ''
            if (refs.heading.value !== headingVal) refs.heading.value = headingVal
            setAttrIfChanged(refs.heading, 'data-active-state', activeHeading ? 'on' : 'off')
        }

        const textStyle = editor.getAttributes('textStyle') as Record<string, string | null>
        const activeStyle = (attr: string) => {
            const val = textStyle[attr]
            return val && editor.isActive('textStyle', { [attr]: val }) ? val : ''
        }

        const syncStyleSelect = (select: HTMLSelectElement | undefined, val: string) => {
            if (!select) return
            select.disabled = !editable
            setAttrIfChanged(select, 'data-active-state', val ? 'on' : 'off')
            if (val && !Array.from(select.options).some((opt) => opt.value === val)) {
                select.append(el('option', { value: val }, val))
            }
            if (select.value !== val) select.value = val
        }
        syncStyleSelect(refs.fontFamily, activeStyle('fontFamily'))
        syncStyleSelect(refs.fontSize, activeStyle('fontSize'))
        syncStyleSelect(refs.lineHeight, activeStyle('lineHeight'))

        for (const [name, btn] of refs.marks) {
            const active = editor.isActive(name)
            btn.disabled = !editable
            setAttrIfChanged(btn, 'aria-pressed', String(active))
            setAttrIfChanged(btn, 'data-active-state', active ? 'on' : 'off')
        }

        if (refs.textColor) {
            const color = activeStyle('color')
            refs.textColor.disabled = !editable
            setAttrIfChanged(refs.textColor, 'data-active-state', color ? 'on' : 'off')
            refs.textColor.style.setProperty('--swatch', color || 'currentColor')
        }
        if (refs.backgroundColor) {
            const bg = activeStyle('backgroundColor')
            refs.backgroundColor.disabled = !editable
            setAttrIfChanged(refs.backgroundColor, 'data-active-state', bg ? 'on' : 'off')
            refs.backgroundColor.style.setProperty('--swatch', bg || 'transparent')
        }
        if (refs.highlight) {
            const active = editor.isActive('highlight')
            const hl = String(editor.getAttributes('highlight').color ?? '')
            refs.highlight.disabled = !editable
            setAttrIfChanged(refs.highlight, 'aria-pressed', String(active))
            setAttrIfChanged(refs.highlight, 'data-active-state', active ? 'on' : 'off')
            refs.highlight.style.setProperty('--swatch', active ? hl || '#fef08a' : 'transparent')
        }
        if (refs.clearStyles) {
            refs.clearStyles.disabled = !editable
        }

        for (const [align, btn] of refs.aligns) {
            const active = editor.isActive({ textAlign: align })
            btn.disabled = !editable
            setAttrIfChanged(btn, 'aria-pressed', String(active))
            setAttrIfChanged(btn, 'data-active-state', active ? 'on' : 'off')
        }

        for (const [listName, btn] of refs.lists) {
            const active = editor.isActive(listName)
            btn.disabled = !editable
            setAttrIfChanged(btn, 'aria-pressed', String(active))
            setAttrIfChanged(btn, 'data-active-state', active ? 'on' : 'off')
        }

        if (refs.blockquote) {
            const active = editor.isActive('blockquote')
            refs.blockquote.disabled = !editable
            setAttrIfChanged(refs.blockquote, 'aria-pressed', String(active))
            setAttrIfChanged(refs.blockquote, 'data-active-state', active ? 'on' : 'off')
        }

        if (refs.moreBlocks) {
            const listStyle = editor.getAttributes('orderedList').listStyle
            const active =
                editor.isActive('codeBlock') ||
                editor.isActive('details') ||
                Boolean(listStyle && editor.isActive('orderedList', { listStyle }))
            refs.moreBlocks.disabled = !editable
            setAttrIfChanged(refs.moreBlocks, 'data-active-state', active ? 'on' : 'off')
        }

        if (refs.link) {
            const active = editor.isActive('link')
            refs.link.disabled = !editable
            setAttrIfChanged(refs.link, 'aria-pressed', String(active))
            setAttrIfChanged(refs.link, 'data-active-state', active ? 'on' : 'off')
        }

        if (refs.table) {
            const active = editor.isActive('table')
            refs.table.disabled = !editable
            setAttrIfChanged(refs.table, 'aria-pressed', String(active))
            setAttrIfChanged(refs.table, 'data-active-state', active ? 'on' : 'off')
        }

        const selectedNodeName =
            editor.state.selection instanceof NodeSelection
                ? editor.state.selection.node.type.name
                : null

        for (const [kind, btn] of refs.mediaButtons) {
            btn.disabled = !editable
            setAttrIfChanged(btn, 'data-active-state', selectedNodeName === kind ? 'on' : 'off')
        }

        if (refs.embed) {
            refs.embed.disabled = !editable
            setAttrIfChanged(refs.embed, 'data-active-state', selectedNodeName === 'iframe' ? 'on' : 'off')
        }

        if (refs.find) {
            refs.find.disabled = disabled
            const active = Boolean(editor.storage.findAndReplace.searchTerm)
            setAttrIfChanged(refs.find, 'data-active-state', active ? 'on' : 'off')
        }

        if (refs.outline) {
            refs.outline.disabled = disabled
            setAttrIfChanged(refs.outline, 'aria-pressed', String(this.showOutline))
            setAttrIfChanged(refs.outline, 'data-active-state', this.showOutline ? 'on' : 'off')
        }

        if (refs.source) {
            refs.source.disabled = disabled
            const sourceLabel = t(
                this.callbacks.getOutputType() === 'markdown' ? 'markdownSource' : 'htmlSource',
            )
            setAttrIfChanged(refs.source, 'aria-label', sourceLabel)
            if (refs.source.title !== sourceLabel) refs.source.title = sourceLabel
        }

        if (refs.fullscreen) {
            refs.fullscreen.disabled = disabled
            const fsLabel = t(this.fullscreen ? 'exitFullscreen' : 'fullscreen')
            setAttrIfChanged(refs.fullscreen, 'aria-label', fsLabel)
            if (refs.fullscreen.title !== fsLabel) refs.fullscreen.title = fsLabel
            setAttrIfChanged(refs.fullscreen, 'aria-pressed', String(this.fullscreen))
            setAttrIfChanged(refs.fullscreen, 'data-active-state', this.fullscreen ? 'on' : 'off')
            if (this.lastFullscreenIcon !== this.fullscreen) {
                this.lastFullscreenIcon = this.fullscreen
                refs.fullscreen.replaceChildren(
                    createIcon(this.fullscreen ? 'minimize' : 'maximize', 16),
                )
            }
        }
    }

    private syncBubbleMenu(force = false): void {
        const editor = this.editor
        if (!editor || this.sourceMode || !editor.isEditable) return
        if (!force && !this.bubbleElement.isConnected) return

        const t = this.callbacks.getMessage
        const basic = this.callbacks.isBasicPreset()
        const selection = editor.state.selection
        const selectedNode = selection instanceof NodeSelection ? selection.node : null
        const nodeName = selectedNode?.type.name ?? ''

        const isMedia = !basic && nodeName in MEDIA_ICONS
        const isEmbed = !basic && nodeName === 'iframe'
        const isTextSelection =
            selection instanceof TextSelection && !selection.empty && !editor.isActive('codeBlock')
        const isCollapsedLink =
            selection instanceof TextSelection &&
            selection.empty &&
            editor.isActive('link') &&
            !editor.isActive('codeBlock')
        const isTable =
            !basic &&
            !isMedia &&
            !isEmbed &&
            !isTextSelection &&
            !isCollapsedLink &&
            isInTable(editor.state)
        const activeLinkHref = isCollapsedLink
            ? String((editor.getAttributes('link') as { href?: string }).href ?? '')
            : ''

        let tableState: {
            canMerge: boolean
            canSplit: boolean
            headerCell: boolean
            canDelete: boolean
        } | null = null
        if (isTable) {
            const rect = selectedRect(editor.state)
            const headerCell =
                selection instanceof CellSelection
                    ? rect.map
                          .cellsInRect(rect)
                          .every((pos) => rect.table.nodeAt(pos)?.type.name === 'tableHeader')
                    : editor.isActive('tableHeader')
            tableState = {
                canMerge: editor.can().mergeCells(),
                canSplit: editor.can().splitCell(),
                headerCell,
                canDelete: editor.can().deleteTable(),
            }
        }

        const contextKey = isMedia
            ? `media:${nodeName}:${JSON.stringify(selectedNode?.attrs ?? {})}`
            : isEmbed
              ? 'embed'
              : isCollapsedLink
                ? `link:${activeLinkHref}`
                : isTable && tableState
                  ? `table:${tableState.canMerge}:${tableState.canSplit}:${tableState.headerCell}:${tableState.canDelete}`
                  : `text:${editor.isActive('bold')}:${editor.isActive('italic')}:${editor.isActive('underline')}:${editor.isActive('strike')}:${editor.isActive('code')}:${editor.isActive('highlight')}:${editor.isActive('link')}`

        if (contextKey === this.lastBubbleContextKey) return
        this.lastBubbleContextKey = contextKey

        this.cleanupBubbleToolbar?.()
        this.cleanupBubbleToolbar = null

        const bar = el('div', {
            role: 'toolbar',
            class: 'editor-floating-toolbar',
            'aria-label': isMedia
                ? t('mediaActions')
                : isEmbed
                  ? t('embedActions')
                  : isCollapsedLink
                    ? t('linkActions')
                    : isTable
                      ? t('tableActions')
                      : t('selectionFormatting'),
        })

        if (isMedia && selectedNode) {
            const kind = nodeName as MediaKind
            const attrs = selectedNode.attrs as Record<string, unknown>

            if (isVisualKind(kind)) {
                const sizeBtn = createToolButton({
                    icon: 'scaling',
                    label: t('mediaSize'),
                    onClick: (_e, btn) => {
                        this.popovers.toggle(btn, t('mediaSize'), 'editor-action-popover', (close) =>
                            renderMediaSizePopover(editor, attrs, t, close),
                        )
                    },
                })
                sizeBtn.setAttribute('aria-haspopup', 'dialog')
                sizeBtn.setAttribute('aria-expanded', 'false')

                const alignGroup = createToolbarGroup(t('mediaAlignment'))
                const alignments: Array<['left' | 'center' | 'right', 'alignLeft' | 'alignCenter' | 'alignRight']> = [
                    ['left', 'alignLeft'],
                    ['center', 'alignCenter'],
                    ['right', 'alignRight'],
                ]
                for (const [align, icon] of alignments) {
                    const active = (attrs.align || 'left') === align
                    const btn = createToolButton({
                        icon,
                        label: t(align),
                        onClick: () => editor.chain().focus().updateAttributes(kind, { align }).run(),
                    })
                    btn.setAttribute('aria-pressed', String(active))
                    btn.setAttribute('data-active-state', active ? 'on' : 'off')
                    alignGroup.append(btn)
                }

                bar.append(sizeBtn, createSeparator(), alignGroup, createSeparator())
            }

            const actionGroup = createToolbarGroup(t('mediaActions'))
            actionGroup.append(
                createToolButton({
                    icon: 'edit',
                    label: t('mediaSettings'),
                    command: 'mediaSettings',
                    onClick: () => this.openMediaModal(kind, 'settings'),
                }),
                createToolButton({
                    icon: 'replace',
                    label: t('replaceFile'),
                    command: 'replaceMedia',
                    onClick: () => this.openMediaModal(kind, 'replace'),
                }),
                createToolButton({
                    icon: 'trash',
                    label: t('deleteMedia'),
                    command: 'deleteMedia',
                    onClick: () => editor.chain().focus().deleteSelection().run(),
                }),
            )
            bar.append(actionGroup)
        } else if (isEmbed) {
            const group = createToolbarGroup(t('embedActions'))
            group.append(
                createToolButton({
                    icon: 'edit',
                    label: t('editEmbed'),
                    command: 'editEmbed',
                    onClick: () => this.openEmbedModal(true),
                }),
                createToolButton({
                    icon: 'trash',
                    label: t('deleteEmbed'),
                    command: 'deleteEmbed',
                    onClick: () => startEmbedTransaction(editor).deleteSelection().run(),
                }),
            )
            bar.append(group)
        } else if (isCollapsedLink) {
            const parsedHref = parseURL(activeLinkHref, document.baseURI)
            const safeHref =
                parsedHref && ['http:', 'https:', 'mailto:', 'tel:'].includes(parsedHref.protocol)
                    ? parsedHref.href
                    : ''

            if (safeHref) {
                const previewLink = el(
                    'a',
                    {
                        class: 'editor-link-preview',
                        href: safeHref,
                        target: '_blank',
                        rel: 'noopener noreferrer',
                        title: `${t('openLink')}: ${activeLinkHref}`,
                    },
                    createIcon('externalLink', 14),
                    el('span', {}, activeLinkHref),
                )
                bar.append(previewLink, createSeparator())
            }

            const linkGroup = createToolbarGroup(t('linkActions'))
            const copyBtn = createToolButton({
                icon: 'copy',
                label: t('copyLink'),
                command: 'copyLink',
                onClick: () => {
                    if (!activeLinkHref) return
                    navigator.clipboard?.writeText(activeLinkHref).catch(() => {})
                    copyBtn.replaceChildren(createIcon('check', 16))
                    copyBtn.setAttribute('data-active-state', 'on')
                    copyBtn.title = t('copied')
                    window.setTimeout(() => {
                        if (!copyBtn.isConnected) return
                        copyBtn.replaceChildren(createIcon('copy', 16))
                        copyBtn.setAttribute('data-active-state', 'off')
                        copyBtn.title = t('copyLink')
                    }, 1200)
                },
            })
            const editBtn = createToolButton({
                icon: 'edit',
                label: t('editLink'),
                shortcut: 'Mod+K',
                command: 'selectionLink',
                onClick: (_e, btn) => {
                    this.popovers.toggle(btn, t('editLink'), 'editor-link-popover', (close) =>
                        renderLinkPopover(editor, t, close),
                    )
                },
            })
            editBtn.setAttribute('aria-haspopup', 'dialog')
            editBtn.setAttribute('aria-expanded', 'false')

            const unlinkBtn = createToolButton({
                icon: 'unlink',
                label: t('removeLink'),
                command: 'unlink',
                onClick: () => {
                    editor
                        .chain()
                        .focus()
                        .extendMarkRange('link')
                        .unsetLink()
                        .setMeta('preventAutolink', true)
                        .run()
                },
            })

            linkGroup.append(copyBtn, editBtn, unlinkBtn)
            bar.append(linkGroup)
        } else if (isTable && tableState) {
            const axisGroup = createToolbarGroup(t('tableActions'))
            const rowBtn = createToolButton({
                icon: 'rows',
                label: t('rowActions'),
                text: t('row'),
                chevron: true,
                onClick: (_e, btn) => {
                    this.popovers.toggle(btn, t('rowActions'), 'editor-action-popover', (close) =>
                        renderTableAxisPopover(editor, 'row', t, close),
                    )
                },
            })
            rowBtn.setAttribute('aria-haspopup', 'dialog')
            rowBtn.setAttribute('aria-expanded', 'false')

            const colBtn = createToolButton({
                icon: 'columns',
                label: t('columnActions'),
                text: t('column'),
                chevron: true,
                onClick: (_e, btn) => {
                    this.popovers.toggle(btn, t('columnActions'), 'editor-action-popover', (close) =>
                        renderTableAxisPopover(editor, 'column', t, close),
                    )
                },
            })
            colBtn.setAttribute('aria-haspopup', 'dialog')
            colBtn.setAttribute('aria-expanded', 'false')
            axisGroup.append(rowBtn, colBtn)

            const cellGroup = createToolbarGroup(t('tableActions'))
            const { headerCell } = tableState

            const tableCmds: Array<
                ['mergeCells' | 'splitCell' | 'table' | 'trash', string, 'mergeCells' | 'splitCell' | 'toggleHeaderCell' | 'deleteTable']
            > = [
                ['mergeCells', t('mergeCells'), 'mergeCells'],
                ['splitCell', t('splitCell'), 'splitCell'],
                ['table', t('toggleHeaderCell'), 'toggleHeaderCell'],
                ['trash', t('deleteTable'), 'deleteTable'],
            ]
            for (const [icon, label, cmd] of tableCmds) {
                const btn = createToolButton({
                    icon,
                    label,
                    onClick: () => editor.chain().focus()[cmd]().run(),
                })
                btn.disabled = !editor.can()[cmd]()
                if (cmd === 'toggleHeaderCell') {
                    btn.setAttribute('aria-pressed', String(headerCell))
                    btn.setAttribute('data-active-state', headerCell ? 'on' : 'off')
                }
                cellGroup.append(btn)
            }
            bar.append(axisGroup, createSeparator(), cellGroup)
        } else {
            const textGroup = createToolbarGroup(t('selectionFormatting'))
            const marks: Array<
                ['bold' | 'italic' | 'underline' | 'strike' | 'code' | 'highlight', string, () => void]
            > = [
                ['bold', 'Mod+B', () => editor.chain().focus().toggleBold().run()],
                ['italic', 'Mod+I', () => editor.chain().focus().toggleItalic().run()],
                ['underline', 'Mod+U', () => editor.chain().focus().toggleUnderline().run()],
                ['strike', 'Mod+Shift+S', () => editor.chain().focus().toggleStrike().run()],
                ['code', 'Mod+E', () => editor.chain().focus().toggleCode().run()],
                ['highlight', 'Mod+Shift+H', () => editor.chain().focus().toggleHighlight().run()],
            ]
            for (const [name, shortcut, action] of marks) {
                const active = editor.isActive(name)
                const btn = createToolButton({
                    icon: name,
                    label: t(name),
                    shortcut,
                    onClick: action,
                })
                btn.setAttribute('aria-pressed', String(active))
                btn.setAttribute('data-active-state', active ? 'on' : 'off')
                textGroup.append(btn)
            }
            const linkBtn = createToolButton({
                icon: 'link',
                label: t('selectionLink'),
                shortcut: 'Mod+K',
                command: 'selectionLink',
                onClick: (_e, btn) => {
                    this.popovers.toggle(btn, t('selectionLink'), 'editor-link-popover', (close) =>
                        renderLinkPopover(editor, t, close),
                    )
                },
            })
            const linkActive = editor.isActive('link')
            linkBtn.setAttribute('aria-haspopup', 'dialog')
            linkBtn.setAttribute('aria-expanded', 'false')
            linkBtn.setAttribute('aria-pressed', String(linkActive))
            linkBtn.setAttribute('data-active-state', linkActive ? 'on' : 'off')
            textGroup.append(linkBtn)
            bar.append(textGroup)
        }

        this.bubbleElement.replaceChildren(bar)
        this.cleanupBubbleToolbar = wireRovingToolbar(bar)
        if (this.bubbleElement.isConnected) {
            this.scheduleBubbleReposition()
        }
    }

    private syncFooter(): void {
        const t = this.callbacks.getMessage
        if (this.pendingCount > 0) {
            this.footerStatusEl.textContent = t(
                this.pendingKind === 'upload' ? 'uploadingFiles' : 'processingMedia',
            )
            this.footerStatusEl.removeAttribute('data-limit-state')
            this.footerProgressWrap.hidden = true
            return
        }
        if (!this.editor) {
            this.footerStatusEl.textContent = t('loading')
            this.footerStatusEl.removeAttribute('data-limit-state')
            this.footerProgressWrap.hidden = true
            return
        }
        const doc = this.editor.state.doc
        if (doc !== this.lastFooterDoc) {
            this.lastFooterDoc = doc
            this.cachedCharCount = this.editor.storage.characterCount.characters()
        }
        const chars = this.cachedCharCount
        const maxLength = this.callbacks.getMaxLength()
        const countLabel = maxLength
            ? t('characterLimitProgress', { count: chars, max: maxLength })
            : t(chars === 1 ? 'oneCharacter' : 'characters', { count: chars })
        const parts = [
            countLabel,
            t(this.callbacks.getOutputType() === 'markdown' ? 'modeMarkdown' : 'modeHtml'),
        ]
        if (!this.editor.isEditable && !this.callbacks.isDisabled()) {
            parts.push(t('readOnly'))
        }
        const nextStatus = parts.join(' · ')
        if (this.footerStatusEl.textContent !== nextStatus) {
            this.footerStatusEl.textContent = nextStatus
        }

        if (maxLength) {
            const ratio = chars / maxLength
            const pct = Math.min(100, Math.round(ratio * 100))
            const state = ratio > 1 ? 'exceeded' : ratio >= 0.85 ? 'warning' : 'normal'
            setAttrIfChanged(this.footerStatusEl, 'data-limit-state', state)
            this.footerProgressWrap.hidden = false
            setAttrIfChanged(this.footerProgressWrap, 'data-limit-state', state)
            setAttrIfChanged(this.footerProgressWrap, 'aria-valuenow', String(chars))
            setAttrIfChanged(this.footerProgressWrap, 'aria-valuemax', String(maxLength))
            setAttrIfChanged(this.footerProgressWrap, 'aria-label', countLabel)
            const nextWidth = `${pct}%`
            if (this.footerProgressBar.style.width !== nextWidth) {
                this.footerProgressBar.style.width = nextWidth
            }
        } else {
            this.footerStatusEl.removeAttribute('data-limit-state')
            this.footerProgressWrap.hidden = true
        }
    }

    destroy(): void {
        if (this.fullscreen) {
            this.setFullscreen(false)
        }
        document.removeEventListener('keydown', this.onDocKeyDownBound)
        this.stopToolbarStickyFallback()
        this.rootResizeObserver?.disconnect()
        this.rootResizeObserver = null
        if (this.sourceSyncTimer) {
            window.clearTimeout(this.sourceSyncTimer)
            this.sourceSyncTimer = 0
        }
        this.onBubbleHide()
        this.bubbleElement.remove()
        this.popovers.destroy()
        this.closeDialog()
        this.cleanupToolbar?.()
        this.cleanupBubbleToolbar?.()
    }
}
