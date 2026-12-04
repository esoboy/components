import type { Editor } from '@tiptap/core'
import {
    CellSelection,
    columnIsHeader,
    moveTableColumn,
    moveTableRow,
    rowIsHeader,
    selectedRect,
    selectionCell,
} from '@tiptap/pm/tables'
import { clearFormatting } from '../formatting'
import { createIcon } from '../icons'
import type { TranslateFn } from '../i18n'
import { applyMediaSize } from '../media'
import { MEDIA_DISPLAY_SIZES, validateUserURL, type MediaDisplaySize } from '../schema'
import { createField, createToolButton, el } from './dom'

const TEXT_COLOR_SWATCHES = [
    '#18181b',
    '#52525b',
    '#dc2626',
    '#ea580c',
    '#ca8a04',
    '#16a34a',
    '#0284c7',
    '#2563eb',
    '#7c3aed',
    '#db2777',
]

const BG_COLOR_SWATCHES = [
    '#fef08a',
    '#fed7aa',
    '#fecaca',
    '#bbf7d0',
    '#bae6fd',
    '#c7d2fe',
    '#e9d5ff',
    '#fbcfe8',
    '#e4e4e7',
    '#f4f4f5',
]

const SIZE_HINTS: Partial<Record<MediaDisplaySize, string>> = {
    sm: '25%',
    md: '50%',
    lg: '75%',
    full: '100%',
}

const ORDERED_LIST_STYLES = [
    'decimal',
    'decimal-leading-zero',
    'lower-alpha',
    'upper-alpha',
    'lower-roman',
    'upper-roman',
] as const

/**
 * Clear Styles popover with user-confirmed checkbox:
 * - Unchecked (default): clears visual styles & inline formatting only.
 * - Checked ("同时清除格式"): clears ALL styles and block-level formatting back to plain paragraphs.
 */
export function renderClearStylesPopover(
    editor: Editor,
    t: TranslateFn,
    state: { clearBlockFormat: boolean },
    close: (restoreFocus?: boolean) => void,
): HTMLElement {
    const panel = el('div', { class: 'editor-clear-panel' })

    const checkbox = el('input', {
        type: 'checkbox',
        name: 'clearBlockFormat',
        'data-clear-format-checkbox': true,
    })
    checkbox.checked = state.clearBlockFormat
    checkbox.addEventListener('change', () => {
        state.clearBlockFormat = checkbox.checked
    })

    const label = el(
        'label',
        { class: 'editor-clear-option' },
        checkbox,
        el('span', {}, t('clearStylesAndFormat')),
    )

    const hint = el('p', { class: 'editor-clear-hint' }, t('clearStylesHint'))

    const confirmBtn = el(
        'button',
        {
            type: 'button',
            class: 'editor-btn-primary',
            'data-clear-confirm': true,
            'data-autofocus': true,
        },
        createIcon('eraser', 15),
        t('clear'),
    )
    confirmBtn.addEventListener('click', () => {
        clearFormatting(editor, { clearBlockFormat: checkbox.checked })
        close(false)
    })

    const cancelBtn = el('button', { type: 'button' }, t('cancel'))
    cancelBtn.addEventListener('click', () => close(true))

    panel.append(
        el('div', { class: 'editor-panel-heading' }, el('strong', {}, t('clearStyles'))),
        label,
        hint,
        el('div', { class: 'editor-actions' }, cancelBtn, confirmBtn),
    )

    return panel
}

export function renderColorPopover(
    editor: Editor,
    mode: 'textColor' | 'backgroundColor' | 'highlight',
    currentColor: string,
    t: TranslateFn,
    close: (restoreFocus?: boolean) => void,
): HTMLElement {
    const swatches = mode === 'textColor' ? TEXT_COLOR_SWATCHES : BG_COLOR_SWATCHES
    const panel = el('div', { class: 'editor-color-panel' })

    const applyColor = (color: string) => {
        const chain = editor.chain().focus()
        if (mode === 'textColor') chain.setColor(color).run()
        else if (mode === 'backgroundColor') chain.setBackgroundColor(color).run()
        else chain.setHighlight({ color }).run()
        close(false)
    }

    const unsetColor = () => {
        const chain = editor.chain().focus()
        if (mode === 'textColor') chain.unsetColor().run()
        else if (mode === 'backgroundColor') chain.unsetBackgroundColor().run()
        else chain.unsetHighlight().run()
        close(false)
    }

    const grid = el('div', { class: 'editor-swatch-grid' })
    for (const color of swatches) {
        const btn = el('button', {
            type: 'button',
            class: 'editor-swatch',
            'aria-label': color,
            title: color,
            'aria-pressed': currentColor.toLowerCase() === color.toLowerCase() ? 'true' : 'false',
        })
        btn.style.setProperty('--swatch', color)
        btn.addEventListener('click', () => applyColor(color))
        grid.append(btn)
    }

    const customInput = el('input', {
        type: 'color',
        class: 'editor-custom-color-input',
        'aria-label': t('customColor'),
        value: /^#[0-9a-f]{6}$/i.test(currentColor)
            ? currentColor
            : mode === 'textColor'
              ? '#18181b'
              : '#fef08a',
    })
    customInput.addEventListener('change', () => applyColor(customInput.value))

    const customLabel = el(
        'label',
        { class: 'editor-custom-color-btn' },
        customInput,
        el('span', {}, t('customColor')),
    )

    const resetBtn = el(
        'button',
        { type: 'button', class: 'editor-color-reset', 'data-autofocus': true },
        mode === 'highlight' ? t('removeHighlight') : t('defaultColor'),
    )
    resetBtn.addEventListener('click', unsetColor)

    panel.append(
        grid,
        el('div', { class: 'editor-color-footer' }, customLabel, resetBtn),
    )

    return panel
}

export function renderMoreBlocksPopover(
    editor: Editor,
    t: TranslateFn,
    close: (restoreFocus?: boolean) => void,
): HTMLElement {
    const menu = el('div', { class: 'editor-action-menu' })
    const inDetails = editor.isActive('details')
    const inCodeBlock = editor.isActive('codeBlock')

    const items: Array<
        ['codeBlock' | 'horizontalRule' | 'chevronDown', string, boolean, () => void, string?]
    > = [
        [
            'codeBlock',
            t('codeBlock'),
            inCodeBlock,
            () => editor.chain().focus().toggleCodeBlock().run(),
            'Mod+Alt+C',
        ],
        [
            'horizontalRule',
            t('horizontalRule'),
            editor.isActive('horizontalRule'),
            () => editor.chain().focus().setHorizontalRule().run(),
        ],
        [
            'chevronDown',
            t('details'),
            inDetails,
            () => (inDetails ? editor.chain().focus().unsetDetails().run() : editor.chain().focus().setDetails().run()),
        ],
    ]

    for (const [icon, label, active, action, shortcut] of items) {
        const btn = createToolButton({
            icon,
            label,
            shortcut,
            text: label,
            onClick: () => {
                close(false)
                action()
            },
        })
        btn.setAttribute('aria-pressed', String(active))
        btn.setAttribute('data-active-state', active ? 'on' : 'off')
        menu.append(btn)
    }

    if (editor.isActive('orderedList')) {
        const listStyle = String(editor.getAttributes('orderedList').listStyle ?? 'decimal')
        const select = el('select', { 'aria-label': t('numberingStyle') })
        for (const style of ORDERED_LIST_STYLES) {
            const option = el('option', { value: style }, t(style))
            option.selected = style === listStyle
            select.append(option)
        }
        select.addEventListener('change', () => {
            editor.commands.updateAttributes('orderedList', { listStyle: select.value })
        })
        menu.append(createField(t('numberingStyle'), select))
    }

    if (inCodeBlock) {
        const lang = String(editor.getAttributes('codeBlock').language ?? '')
        const input = el('input', {
            type: 'text',
            value: lang,
            placeholder: 'php / ts / html',
        })
        input.addEventListener('input', () => {
            editor.commands.updateAttributes('codeBlock', { language: input.value.trim() || null })
        })
        menu.append(createField(t('codeLanguage'), input))
    }

    return menu
}

export function renderLinkPopover(
    editor: Editor,
    t: TranslateFn,
    close: (restoreFocus?: boolean) => void,
): HTMLElement {
    const selected = editor.getAttributes('link') as { href?: string; target?: string | null }
    const { selection, doc } = editor.state
    const hasExistingLink = Boolean(selected.href)
    const initialText = (() => {
        if (!selection.empty) {
            return doc.textBetween(selection.from, selection.to, ' ')
        }
        if (hasExistingLink) {
            const markType = editor.schema.marks.link
            const $pos = selection.$from
            let start = selection.from
            let end = selection.to
            if (markType) {
                const parentStart = $pos.start()
                const parentEnd = $pos.end()
                while (start > parentStart && doc.rangeHasMark(start - 1, start, markType)) {
                    start -= 1
                }
                while (end < parentEnd && doc.rangeHasMark(end, end + 1, markType)) {
                    end += 1
                }
            }
            return doc.textBetween(start, end, ' ')
        }
        return ''
    })()

    const form = el('form', { class: 'editor-form' })

    const hrefInput = el('input', {
        name: 'href',
        type: 'text',
        inputmode: 'url',
        value: selected.href ?? '',
        placeholder: t('urlPlaceholder'),
        required: true,
        'data-autofocus': true,
    })

    const textInput = el('input', {
        name: 'text',
        type: 'text',
        value: initialText,
        placeholder: t('linkText'),
    })

    const targetSelect = el(
        'select',
        { name: 'target' },
        el('option', { value: '' }, t('sameWindow')),
        el('option', { value: '_blank' }, t('newWindow')),
    )
    targetSelect.value = selected.target ?? ''

    const errorEl = el('p', { class: 'editor-error', role: 'alert', hidden: true })
    const actions = el('div', { class: 'editor-actions' })

    if (hasExistingLink) {
        const removeBtn = el(
            'button',
            { type: 'button' },
            createIcon('unlink', 15),
            t('removeLink'),
        )
        removeBtn.addEventListener('click', () => {
            editor
                .chain()
                .focus()
                .extendMarkRange('link')
                .unsetLink()
                .setMeta('preventAutolink', true)
                .run()
            close(false)
        })
        actions.append(removeBtn)
    }

    const applyBtn = el('button', { type: 'submit', class: 'editor-btn-primary' }, t('apply'))
    actions.append(applyBtn)

    form.append(
        createField(t('linkUrl'), hrefInput),
        createField(t('linkText'), textInput),
        createField(t('linkTarget'), targetSelect),
        errorEl,
        actions,
    )

    form.addEventListener('submit', (event) => {
        event.preventDefault()
        const validated = validateUserURL(hrefInput.value, ['http:', 'https:', 'mailto:', 'tel:'], {
            autoHttps: true,
        })
        if (!validated) {
            errorEl.textContent = t('invalidLink')
            errorEl.hidden = false
            return
        }
        const href = validated.href
        const label = textInput.value.trim()
        const attrs = { href, target: targetSelect.value || null }
        const textChanged = label !== '' && label !== initialText

        if ((editor.state.selection.empty && !hasExistingLink) || textChanged) {
            const chain = editor.chain().focus()
            if (hasExistingLink) chain.extendMarkRange('link')
            chain
                .insertContent({
                    type: 'text',
                    text: label || href,
                    marks: [{ type: 'link', attrs }],
                })
                .run()
        } else {
            editor.chain().focus().extendMarkRange('link').setLink(attrs).run()
        }
        close(false)
    })

    return form
}

export function renderTablePickerPopover(
    editor: Editor,
    t: TranslateFn,
    close: (restoreFocus?: boolean) => void,
): HTMLElement {
    const wrapper = el('div', { class: 'editor-table-picker-body' })
    let rows = 3
    let cols = 3

    const output = el('output', {}, t('tableDimensions', { rows, cols }))
    const heading = el('div', { class: 'editor-panel-heading' }, el('strong', {}, t('insertTable')), output)
    const grid = el('div', {
        class: 'editor-table-grid',
        role: 'group',
        'aria-label': t('chooseTableSize'),
    })

    const cells: HTMLButtonElement[] = []
    const updateGrid = (nextRows: number, nextCols: number) => {
        rows = nextRows
        cols = nextCols
        output.textContent = t('tableDimensions', { rows, cols })
        cells.forEach((cell, index) => {
            const r = Math.floor(index / 8) + 1
            const c = (index % 8) + 1
            cell.tabIndex = r === rows && c === cols ? 0 : -1
            cell.setAttribute('data-filled', String(r <= rows && c <= cols))
        })
    }

    const insert = (r: number, c: number) => {
        close(false)
        editor.chain().focus().insertTable({ rows: r, cols: c, withHeaderRow: true }).run()
    }

    for (let index = 0; index < 48; index += 1) {
        const r = Math.floor(index / 8) + 1
        const c = (index % 8) + 1
        const btn = el('button', {
            type: 'button',
            'aria-label': t('tableCellPosition', { rows: r, cols: c }),
            'data-filled': String(r <= rows && c <= cols),
            ...(r === rows && c === cols ? { 'data-autofocus': true } : {}),
        })
        btn.tabIndex = r === rows && c === cols ? 0 : -1
        btn.addEventListener('mouseenter', () => updateGrid(r, c))
        btn.addEventListener('focus', () => updateGrid(r, c))
        btn.addEventListener('click', () => insert(r, c))
        btn.addEventListener('keydown', (event) => {
            const offsets: Record<string, [number, number]> = {
                ArrowLeft: [0, -1],
                ArrowRight: [0, 1],
                ArrowUp: [-1, 0],
                ArrowDown: [1, 0],
            }
            const delta = offsets[event.key]
            if (!delta) return
            event.preventDefault()
            const nextR = Math.max(1, Math.min(6, r + delta[0]))
            const nextC = Math.max(1, Math.min(8, c + delta[1]))
            cells[(nextR - 1) * 8 + nextC - 1]?.focus()
        })
        cells.push(btn)
        grid.append(btn)
    }

    const rowsInput = el('input', { name: 'rows', type: 'number', min: '1', max: '100', value: '3', required: true })
    const colsInput = el('input', { name: 'cols', type: 'number', min: '1', max: '30', value: '3', required: true })
    const customForm = el(
        'form',
        { class: 'editor-form' },
        el('div', { class: 'editor-columns' }, createField(t('rows'), rowsInput), createField(t('columns'), colsInput)),
        el('button', { type: 'submit', class: 'editor-btn-primary' }, t('insertTable')),
    )
    customForm.addEventListener('submit', (event) => {
        event.preventDefault()
        insert(Math.max(1, Number(rowsInput.value) || 3), Math.max(1, Number(colsInput.value) || 3))
    })

    const details = el('details', { class: 'editor-custom-size' }, el('summary', {}, t('customTableSize')), customForm)
    wrapper.append(heading, grid, details)
    return wrapper
}

export function renderFindPanelPopover(
    editor: Editor,
    t: TranslateFn,
    close: (restoreFocus?: boolean) => void,
    onCleanup?: (fn: () => void) => void,
): HTMLElement {
    const editable = editor.isEditable
    const section = el('section', {
        role: 'search',
        class: 'editor-find-panel',
        'aria-label': t('findAndReplace'),
    })

    const searchInput = el('input', {
        name: 'search',
        type: 'text',
        value: editor.storage.findAndReplace.searchTerm,
        'data-autofocus': true,
    })
    const counter = el('output', { 'aria-live': 'polite' })
    const prevBtn = createToolButton({
        icon: 'arrowUp',
        label: t('previousMatch'),
        onClick: () => {
            editor.commands.goToPreviousResult()
            syncState()
        },
    })
    const nextBtn = createToolButton({
        icon: 'arrowDown',
        label: t('nextMatch'),
        onClick: () => {
            editor.commands.goToNextResult()
            syncState()
        },
    })

    const clearBtn = el('button', { type: 'button' }, t('clearSearch'))
    const replaceBtn = el('button', { type: 'button' }, t('replace'))
    const replaceAllBtn = el('button', { type: 'button' }, t('replaceAll'))

    const syncState = () => {
        const storage = editor.storage.findAndReplace
        const total = storage.results.length
        const current = total && storage.currentIndex != null ? storage.currentIndex + 1 : 0
        counter.textContent = `${current} / ${total}`
        prevBtn.disabled = total === 0
        nextBtn.disabled = total === 0
        clearBtn.disabled = !searchInput.value
        replaceBtn.disabled = total === 0
        replaceAllBtn.disabled = total === 0
    }

    const pendingTimers = new Set<ReturnType<typeof setTimeout>>()
    let cleanedUp = false
    const scheduleSync = () => {
        const timer = setTimeout(() => {
            pendingTimers.delete(timer)
            if (!cleanedUp) syncState()
        }, 100)
        pendingTimers.add(timer)
    }

    searchInput.addEventListener('input', () => {
        editor.commands.setSearchTerm(searchInput.value)
        scheduleSync()
        syncState()
    })
    searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault()
            if (event.shiftKey) editor.commands.goToPreviousResult()
            else editor.commands.goToNextResult()
            syncState()
        }
    })

    const onTx = () => syncState()
    editor.on('transaction', onTx)
    onCleanup?.(() => {
        cleanedUp = true
        for (const timer of pendingTimers) clearTimeout(timer)
        pendingTimers.clear()
        editor.off('transaction', onTx)
    })

    const closeBtn = createToolButton({
        icon: 'close',
        label: t('close'),
        onClick: () => {
            close(true)
        },
    })

    section.append(
        el('div', { class: 'editor-panel-heading' }, el('strong', {}, t('findAndReplace')), closeBtn),
        el(
            'div',
            { class: 'editor-find-fields' },
            createField(t('find'), searchInput),
            el('div', { class: 'editor-find-nav' }, counter, prevBtn, nextBtn),
        ),
    )

    if (editable) {
        const replaceInput = el('input', {
            name: 'replace',
            type: 'text',
            value: editor.storage.findAndReplace.replaceTerm,
        })
        replaceInput.addEventListener('input', () => {
            editor.commands.setReplaceTerm(replaceInput.value)
        })
        section.append(createField(t('replaceWith'), replaceInput))
    }

    const optionsDiv = el('div', { class: 'editor-options' })
    const flags: Array<['caseSensitive' | 'wholeWord', string, 'setCaseSensitive' | 'setWholeWord']> = [
        ['caseSensitive', t('caseSensitive'), 'setCaseSensitive'],
        ['wholeWord', t('wholeWord'), 'setWholeWord'],
    ]
    for (const [key, label, command] of flags) {
        const input = el('input', { name: key, type: 'checkbox' })
        input.checked = Boolean(editor.storage.findAndReplace[key])
        input.addEventListener('change', () => {
            editor.commands[command](input.checked)
            scheduleSync()
        })
        optionsDiv.append(el('label', {}, input, ` ${label}`))
    }
    section.append(optionsDiv)

    clearBtn.addEventListener('click', () => {
        searchInput.value = ''
        editor.commands.clearSearch()
        syncState()
        searchInput.focus()
    })

    const actions = el('div', { class: 'editor-actions editor-find-actions' }, clearBtn)
    if (editable) {
        replaceBtn.addEventListener('click', () => {
            editor.commands.replace()
            syncState()
            searchInput.focus()
        })
        replaceAllBtn.addEventListener('click', () => {
            editor.commands.replaceAll()
            syncState()
            searchInput.focus()
        })
        actions.append(replaceBtn, replaceAllBtn)
    }
    section.append(actions)

    syncState()
    return section
}

export function renderMediaSizePopover(
    editor: Editor,
    attrs: Record<string, unknown>,
    t: TranslateFn,
    close: (restoreFocus?: boolean) => void,
): HTMLElement {
    const menu = el('div', { class: 'editor-action-menu editor-media-size-menu' })
    const { displaySize, width, height, fileWidth, fileHeight } = attrs
    const natural =
        (width == null && height == null) || (width === fileWidth && height === fileHeight)
    const active = (displaySize as MediaDisplaySize | null) ?? (natural ? 'original' : null)

    for (const size of MEDIA_DISPLAY_SIZES) {
        const isCurrent = active === size
        const btn = el(
            'button',
            {
                type: 'button',
                'aria-label': t(size),
                'aria-pressed': String(isCurrent),
                ...(isCurrent ? { 'data-autofocus': true } : {}),
            },
            el('span', {}, t(size)),
            el('span', { class: 'editor-size-hint' }, SIZE_HINTS[size] ?? ''),
            isCurrent ? createIcon('check', 14) : el('span', {}),
        )
        btn.addEventListener('click', () => {
            close(false)
            applyMediaSize(editor, size)
        })
        menu.append(btn)
    }

    return menu
}

export function renderTableAxisPopover(
    editor: Editor,
    axis: 'row' | 'column',
    t: TranslateFn,
    close: (restoreFocus?: boolean) => void,
): HTMLElement {
    const menu = el('div', { class: 'editor-action-menu' })
    const isRow = axis === 'row'
    const { state } = editor
    const rect = selectedRect(state)
    const selected =
        state.selection instanceof CellSelection &&
        (isRow ? state.selection.isRowSelection() : state.selection.isColSelection())
    const header = isRow
        ? rowIsHeader(rect.map, rect.table, 0)
        : columnIsHeader(rect.map, rect.table, 0)
    const headerCommand = isRow ? 'toggleHeaderRow' : 'toggleHeaderColumn'

    const run = (fn: () => void) => {
        close(false)
        fn()
        editor.commands.focus()
    }

    const selectBtn = el(
        'button',
        { type: 'button', 'data-active-state': selected ? 'on' : 'off' },
        t(isRow ? 'selectRow' : 'selectColumn'),
    )
    selectBtn.addEventListener('click', () =>
        run(() => {
            const cell = selectionCell(editor.state)
            const sel = isRow ? CellSelection.rowSelection(cell) : CellSelection.colSelection(cell)
            editor.view.dispatch(editor.state.tr.setSelection(sel))
        }),
    )
    menu.append(selectBtn)

    const commands = isRow
        ? (['addRowBefore', 'addRowAfter', 'toggleHeaderRow', 'deleteRow'] as const)
        : (['addColumnBefore', 'addColumnAfter', 'toggleHeaderColumn', 'deleteColumn'] as const)

    for (const command of commands) {
        const canRun = editor.can()[command]()
        const btn = el(
            'button',
            {
                type: 'button',
                disabled: !canRun,
                ...(command === headerCommand ? { 'aria-pressed': String(header) } : {}),
            },
            t(command),
        )
        btn.addEventListener('click', () => run(() => editor.commands[command]()))
        menu.append(btn)
    }

    const index = isRow ? rect.top : rect.left
    const count = isRow ? rect.map.height : rect.map.width
    const moveFn = isRow ? moveTableRow : moveTableColumn
    const moveLabels = isRow
        ? (['moveRowUp', 'moveRowDown'] as const)
        : (['moveColumnLeft', 'moveColumnRight'] as const)

    ;([-1, 1] as const).forEach((step, idx) => {
        const btn = el(
            'button',
            { type: 'button', disabled: index + step < 0 || index + step >= count },
            t(moveLabels[idx]),
        )
        btn.addEventListener('click', () =>
            run(() => {
                moveFn({ from: index, to: index + step })(editor.state, editor.view.dispatch)
            }),
        )
        menu.append(btn)
    })

    return menu
}
