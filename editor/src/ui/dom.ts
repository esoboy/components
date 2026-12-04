import { autoUpdate, computePosition, flip, hide, offset, shift } from '@floating-ui/dom'
import { createIcon, type IconName } from '../icons'
import type { TranslateFn } from '../i18n'

const IS_MAC =
    typeof navigator !== 'undefined' &&
    /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)

export function formatShortcut(shortcut: string): string {
    if (IS_MAC) {
        return shortcut
            .split('+')
            .map((part) => {
                if (part === 'Mod') return '⌘'
                if (part === 'Shift') return '⇧'
                if (part === 'Alt') return '⌥'
                return part
            })
            .join('')
    }
    return shortcut.replace(/\bMod\b/g, 'Ctrl')
}

function toAriaKeyShortcuts(shortcut: string): string {
    return shortcut.replace(/\bMod\b/g, IS_MAC ? 'Meta' : 'Control')
}

export function el<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    attrs?: Record<string, string | boolean | number | null | undefined>,
    ...children: Array<Node | string | null | undefined | false>
): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag)
    if (attrs) {
        for (const [key, value] of Object.entries(attrs)) {
            if (value === undefined || value === null || value === false) continue
            if (value === true) node.setAttribute(key, '')
            else node.setAttribute(key, String(value))
        }
    }
    for (const child of children) {
        if (child === null || child === undefined || child === false) continue
        node.append(typeof child === 'string' ? document.createTextNode(child) : child)
    }
    return node
}

export interface ToolButtonOptions {
    icon?: IconName
    label: string
    shortcut?: string
    text?: string
    chevron?: boolean
    className?: string
    command?: string
    onClick: (event: MouseEvent, button: HTMLButtonElement) => void
}

export function createToolButton(options: ToolButtonOptions): HTMLButtonElement {
    const title = options.shortcut
        ? `${options.label} (${formatShortcut(options.shortcut)})`
        : options.label
    const button = el('button', {
        type: 'button',
        class: `editor-btn ${options.className ?? ''}`.trim(),
        'aria-label': options.label,
        'aria-keyshortcuts': options.shortcut ? toAriaKeyShortcuts(options.shortcut) : undefined,
        title,
        'data-command': options.command,
    })

    if (options.icon) button.append(createIcon(options.icon, 16))
    if (options.text) button.append(el('span', { class: 'editor-btn-text' }, options.text))
    if (options.chevron) button.append(createIcon('chevronDown', 11))

    button.addEventListener('mousedown', (event) => event.preventDefault())
    button.addEventListener('click', (event) => options.onClick(event, button))
    return button
}

export function createToolbarGroup(label: string, className = ''): HTMLDivElement {
    return el('div', {
        role: 'group',
        'aria-label': label,
        class: `editor-toolbar-group ${className}`.trim(),
    })
}

export function createSeparator(): HTMLDivElement {
    return el('div', {
        class: 'editor-separator',
        'data-orientation': 'vertical',
        role: 'none',
    })
}

export function createField(label: string, control: HTMLElement): HTMLLabelElement {
    return el('label', { class: 'editor-field' }, el('span', {}, label), control)
}

export function wireRovingToolbar(toolbar: HTMLElement): () => void {
    const getControls = (): HTMLElement[] =>
        Array.from(
            toolbar.querySelectorAll<HTMLElement>(
                'button:not(:disabled), select:not(:disabled), input[type="color"]:not(:disabled), a[href]',
            ),
        ).filter(
            (item) =>
                !item.closest('[hidden]') &&
                !item.closest('[role="dialog"]') &&
                item.closest('[role="toolbar"]') === toolbar,
        )

    let current: HTMLElement | undefined

    const sync = () => {
        const items = getControls()
        if (!current || !items.includes(current)) current = items[0]
        for (const item of items) {
            item.tabIndex = item === current ? 0 : -1
        }
    }

    const onFocusIn = (event: FocusEvent) => {
        const target = event.target as HTMLElement | null
        if (target && getControls().includes(target)) {
            current = target
            sync()
        }
    }

    const onKeyDown = (event: KeyboardEvent) => {
        const items = getControls()
        const target = event.target as HTMLElement | null
        const index = target ? items.indexOf(target) : -1
        if (
            index < 0 ||
            (target instanceof HTMLSelectElement && (event.key === 'Home' || event.key === 'End'))
        ) {
            return
        }
        const map: Record<string, number> = {
            ArrowLeft: index - 1,
            ArrowRight: index + 1,
            Home: 0,
            End: items.length - 1,
        }
        const nextIndex = map[event.key]
        if (nextIndex === undefined) return
        event.preventDefault()
        items[(nextIndex + items.length) % items.length]?.focus()
    }

    sync()
    const observer = new MutationObserver(sync)
    observer.observe(toolbar, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['disabled'],
    })
    toolbar.addEventListener('focusin', onFocusIn)
    toolbar.addEventListener('keydown', onKeyDown)

    return () => {
        observer.disconnect()
        toolbar.removeEventListener('focusin', onFocusIn)
        toolbar.removeEventListener('keydown', onKeyDown)
    }
}

export class PopoverManager {
    private container: HTMLElement
    private activeTrigger: HTMLButtonElement | null = null
    private panel: HTMLDivElement | null = null
    private stopAutoUpdate: (() => void) | null = null
    private onOutsidePointer: ((event: Event) => void) | null = null
    private onKeyDown: ((event: KeyboardEvent) => void) | null = null
    private onCloseCallback: (() => void) | null = null

    constructor(container: HTMLElement) {
        this.container = container
    }

    isOpenFor(trigger: HTMLButtonElement): boolean {
        return this.activeTrigger === trigger && this.panel !== null
    }

    isAnchoredIn(ancestor: Node): boolean {
        return Boolean(this.panel && this.activeTrigger && ancestor.contains(this.activeTrigger))
    }

    contains(node: Node | null): boolean {
        return Boolean(node && this.panel && this.panel.contains(node))
    }

    toggle(
        trigger: HTMLButtonElement,
        label: string,
        className: string,
        render: (
            close: (restoreFocus?: boolean) => void,
            onCleanup: (fn: () => void) => void,
        ) => HTMLElement | DocumentFragment,
    ): void {
        if (this.isOpenFor(trigger)) {
            this.close(false)
            return
        }
        this.open(trigger, label, className, render)
    }

    open(
        trigger: HTMLButtonElement,
        label: string,
        className: string,
        render: (
            close: (restoreFocus?: boolean) => void,
            onCleanup: (fn: () => void) => void,
        ) => HTMLElement | DocumentFragment,
    ): void {
        this.close(false)

        const panel = el('div', {
            class: `editor-popover ${className}`.trim(),
            role: 'dialog',
            'aria-label': label,
            popover: 'manual',
        }) as HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void }
        const cleanups: Array<() => void> = []
        panel.append(
            render(
                (restore = false) => this.close(restore),
                (fn) => cleanups.push(fn),
            ),
        )
        this.onCloseCallback = () => {
            for (const fn of cleanups) fn()
        }
        const mountTarget = trigger.closest<HTMLElement>('.editor-mount') ?? this.container
        mountTarget.append(panel)
        if (typeof panel.showPopover === 'function') {
            try {
                panel.showPopover()
            } catch {
                // Fallback to fixed z-index positioning when Top Layer popover is unavailable.
            }
        }

        trigger.setAttribute('aria-expanded', 'true')
        this.activeTrigger = trigger
        this.panel = panel

        let positioned = false
        this.stopAutoUpdate = autoUpdate(trigger, panel, async () => {
            if (!this.panel || this.panel !== panel) return
            const { x, y, middlewareData } = await computePosition(trigger, panel, {
                placement: 'bottom-start',
                strategy: 'fixed',
                middleware: [
                    offset(6),
                    flip(),
                    shift({ padding: 8 }),
                    hide({ strategy: 'referenceHidden' }),
                ],
            })
            if (this.panel !== panel) return
            if (middlewareData.hide?.referenceHidden) {
                panel.style.visibility = 'hidden'
                return
            }
            panel.style.left = `${x}px`
            panel.style.top = `${y}px`
            panel.style.visibility = 'visible'
            if (!positioned) {
                positioned = true
                const target = panel.querySelector<HTMLElement>('[data-autofocus]')
                target?.focus({ preventScroll: true })
            }
        })

        this.onOutsidePointer = (event: Event) => {
            const path = event.composedPath()
            if (!path.includes(panel) && !path.includes(trigger)) {
                this.close(false)
            }
        }
        this.onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                this.close(true)
            }
        }
        document.addEventListener('pointerdown', this.onOutsidePointer, true)
        document.addEventListener('keydown', this.onKeyDown, true)
    }

    close(restoreFocus = false): void {
        const trigger = this.activeTrigger
        const onClose = this.onCloseCallback
        this.onCloseCallback = null
        onClose?.()
        this.stopAutoUpdate?.()
        this.stopAutoUpdate = null
        if (this.onOutsidePointer) {
            document.removeEventListener('pointerdown', this.onOutsidePointer, true)
            this.onOutsidePointer = null
        }
        if (this.onKeyDown) {
            document.removeEventListener('keydown', this.onKeyDown, true)
            this.onKeyDown = null
        }
        const closingPanel = this.panel as (HTMLDivElement & { hidePopover?: () => void }) | null
        if (closingPanel && typeof closingPanel.hidePopover === 'function') {
            try {
                if (closingPanel.matches(':popover-open')) closingPanel.hidePopover()
            } catch {
                // ignore
            }
        }
        this.panel?.remove()
        this.panel = null
        if (trigger) {
            trigger.setAttribute('aria-expanded', 'false')
            this.activeTrigger = null
            if (restoreFocus && trigger.isConnected) trigger.focus()
        }
    }

    destroy(): void {
        this.close(false)
    }
}

export interface ModalDialogOptions {
    container: HTMLElement
    title: string
    icon?: IconName
    t: TranslateFn
    render: (close: () => void) => HTMLElement | DocumentFragment
    onClose?: () => void
}

export function openModalDialog(options: ModalDialogOptions): () => void {
    const dialog = el('dialog', {
        class: 'editor-dialog',
        'aria-label': options.title,
    })

    let closed = false
    const close = () => {
        if (closed) return
        closed = true
        if (dialog.open) dialog.close()
        dialog.remove()
        options.onClose?.()
    }

    const header = el(
        'header',
        { class: 'editor-dialog-header' },
        options.icon ? createIcon(options.icon, 19) : null,
        el('strong', {}, options.title),
        createToolButton({
            icon: 'close',
            label: options.t('close'),
            onClick: close,
        }),
    )

    dialog.append(header, options.render(close))

    dialog.addEventListener('cancel', (event) => {
        event.preventDefault()
        close()
    })

    dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return
        const rect = dialog.getBoundingClientRect()
        if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
        ) {
            close()
        }
    })

    options.container.append(dialog)
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
    return close
}
