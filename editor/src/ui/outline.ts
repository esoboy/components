import type { Editor } from '@tiptap/core'
import type { Node as PMNode } from '@tiptap/pm/model'
import { createIcon } from '../icons'
import type { TranslateFn } from '../i18n'
import { el } from './dom'

export interface OutlineItem {
    level: number
    textContent: string
    pos: number
    isActive: boolean
}

export class OutlineController {
    private items: OutlineItem[] = []
    private lastDoc: PMNode | null = null
    private lastActivePos = -1

    constructor(
        private readonly outlineEl: HTMLElement,
        private readonly getMessage: () => TranslateFn,
    ) {}

    reset(): void {
        this.lastDoc = null
        this.lastActivePos = -1
    }

    refresh(editor: Editor | null, visible: boolean, force = false): void {
        this.outlineEl.hidden = !visible
        if (!visible || !editor) return

        const doc = editor.state.doc
        const selectionFrom = editor.state.selection.from
        const docChanged = doc !== this.lastDoc

        if (docChanged) {
            const nextItems: OutlineItem[] = []
            doc.descendants((node, pos) => {
                if (node.type.name === 'heading') {
                    nextItems.push({
                        level: Number(node.attrs.level ?? 1),
                        textContent: node.textContent.trim(),
                        pos,
                        isActive: false,
                    })
                    return false
                }
                return undefined
            })
            this.items = nextItems
        }

        let activePos = -1
        for (const item of this.items) {
            if (item.pos <= selectionFrom) {
                activePos = item.pos
            } else {
                break
            }
        }
        if (activePos === -1 && this.items.length > 0) {
            activePos = this.items[0].pos
        }

        if (!force && !docChanged && activePos === this.lastActivePos) {
            return
        }

        this.lastDoc = doc
        this.lastActivePos = activePos
        for (const item of this.items) {
            item.isActive = item.pos === activePos
        }

        this.render(editor)
    }

    private render(editor: Editor): void {
        const t = this.getMessage()
        this.outlineEl.setAttribute('aria-label', t('documentOutline'))
        const heading = el('strong', {}, createIcon('outline', 15), t('documentOutline'))
        if (!this.items.length) {
            this.outlineEl.replaceChildren(heading, el('p', {}, t('emptyOutline')))
            return
        }

        const buttons = this.items.map((item) => {
            const btn = el(
                'button',
                { type: 'button', 'data-active': String(item.isActive) },
                item.textContent || t('untitled'),
            )
            btn.style.paddingInlineStart = `${Math.min(item.level, 6) * 8}px`
            btn.addEventListener('click', () => {
                const targetPos = Math.min(item.pos + 1, editor.state.doc.content.size)
                editor.commands.setTextSelection(targetPos)
                const dom = editor.view.nodeDOM(item.pos)
                if (dom instanceof HTMLElement) {
                    dom.scrollIntoView({ block: 'nearest' })
                }
                if (editor.isEditable) {
                    editor.commands.focus()
                }
            })
            return btn
        })

        this.outlineEl.replaceChildren(heading, ...buttons)
    }
}
