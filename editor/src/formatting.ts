import type { Editor } from '@tiptap/core'
import { Table } from '@tiptap/extension-table'
import { closeHistory } from '@tiptap/pm/history'
import { CellSelection } from '@tiptap/pm/tables'

/**
 * Extended Table that tracks whether column/table inline sizing was explicitly used,
 * keeping Markdown-originated or unresized tables clean without bloated inline styles.
 */
export const ContentTable = Table.extend({
    addAttributes() {
        return {
            ...this.parent?.(),
            inlineSizing: {
                default: false,
                rendered: false,
                parseHTML: (element: HTMLElement) =>
                    element.hasAttribute('style') ||
                    Boolean(element.querySelector(':scope > colgroup > col[style]')),
            },
        }
    },
    renderHTML(props) {
        if (props.node.attrs.inlineSizing) {
            return this.parent!(props)
        }
        const cols: unknown[] = []
        props.node.firstChild?.forEach((cell) => {
            const colspan = Number(cell.attrs.colspan ?? 1)
            const colwidth = cell.attrs.colwidth as number[] | null
            for (let i = 0; i < colspan; i++) {
                cols.push(['col', colwidth?.[i] ? { width: colwidth[i] } : {}])
            }
        })
        return ['table', props.HTMLAttributes, ['colgroup', ...cols], ['tbody', 0]]
    },
}).configure({
    resizable: true,
    allowTableNodeSelection: true,
})

const STYLE_MARKS = [
    'textStyle',
    'highlight',
    'bold',
    'italic',
    'underline',
    'strike',
    'code',
    'subscript',
    'superscript',
]

export interface ClearFormattingOptions {
    /**
     * false (default): clears visual styles (inline marks except link, alignment,
     * list style, table inline sizing) while preserving block structure (headings, lists, quotes).
     * true: clears EVERYTHING — all inline marks (including links) AND all block-level
     * formatting (resets headings, quotes, code blocks, lists, details back to plain paragraphs).
     */
    clearBlockFormat?: boolean
}

export function clearFormatting(
    editor: Editor,
    { clearBlockFormat = false }: ClearFormattingOptions = {},
): boolean {
    const chain = editor
        .chain()
        .focus()
        .command(({ tr, state }) => {
            const { selection } = tr
            const { $from } = selection
            const fullTable =
                selection instanceof CellSelection &&
                selection.isRowSelection() &&
                selection.isColSelection()
                    ? selection.$anchorCell.node(-1)
                    : null

            const ranges =
                selection.empty && $from.parent.isTextblock
                    ? [{ from: $from.start(), to: $from.end() }]
                    : selection.ranges.map((range) => ({
                          from: range.$from.pos,
                          to: range.$to.pos,
                      }))

            closeHistory(tr)

            for (const { from, to } of ranges) {
                if (clearBlockFormat) {
                    tr.removeMark(from, to)
                } else {
                    for (const markName of STYLE_MARKS) {
                        const markType = state.schema.marks[markName]
                        if (markType) tr.removeMark(from, to, markType)
                    }
                }

                tr.doc.nodesBetween(from, to, (node, pos) => {
                    const attrs = node.attrs
                    const covered = from <= pos + 1 && to >= pos + node.nodeSize - 1

                    if ('style' in attrs && attrs.style != null) {
                        tr.setNodeAttribute(pos, 'style', null)
                    }
                    if (attrs.textAlign != null) {
                        tr.setNodeAttribute(pos, 'textAlign', null)
                    }
                    if (attrs.listStyle != null) {
                        tr.setNodeAttribute(pos, 'listStyle', null)
                    }
                    if (node.type.name === 'orderedList' && attrs.type != null) {
                        tr.setNodeAttribute(pos, 'type', null)
                    }
                    if (['tableCell', 'tableHeader'].includes(node.type.name)) {
                        if (attrs.align) {
                            tr.setNodeAttribute(pos, 'align', null)
                        }
                        if (attrs.colwidth != null) {
                            tr.setNodeAttribute(pos, 'colwidth', null)
                        }
                    }
                    if (node.type.name === 'table') {
                        if (attrs.inlineSizing) {
                            tr.setNodeAttribute(pos, 'inlineSizing', false)
                        }
                        if (covered || node === fullTable) {
                            node.descendants((cell, relPos) => {
                                if (
                                    ['tableCell', 'tableHeader'].includes(cell.type.name) &&
                                    cell.attrs.colwidth != null
                                ) {
                                    tr.setNodeAttribute(pos + 1 + relPos, 'colwidth', null)
                                }
                            })
                        }
                    }
                })
            }

            if (selection.empty) {
                tr.setStoredMarks([])
            }

            return true
        })

    if (clearBlockFormat) {
        if (editor.isActive('details')) {
            chain.unsetDetails()
        }
        chain.unsetAllMarks().clearNodes()
    }

    return chain.run()
}
