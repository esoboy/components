import type { Editor } from '@tiptap/core'
import { NodeSelection } from '@tiptap/pm/state'
import { createIcon, type IconName } from '../icons'
import type { TranslateFn } from '../i18n'
import { startEmbedTransaction } from '../iframe'
import { insertMediaNodes } from '../media'
import {
    frameAttributes,
    isVisualKind,
    nameFromURL,
    normalizeExt,
    normalizeMediaURL,
    readFrame,
    type MediaKind,
} from '../schema'
import { createField, el, openModalDialog } from './dom'

export const MEDIA_ICONS: Record<MediaKind, IconName> = {
    image: 'image',
    video: 'video',
    audio: 'audio',
    file: 'file',
}

export interface MediaDialogOptions {
    container: HTMLElement
    editor: Editor
    kind: MediaKind
    mode: 'insert' | 'replace' | 'settings'
    t: TranslateFn
    onChooseLibrary: (kind: MediaKind, replace: boolean) => void
    onClose: () => void
}

export function openMediaDialog(options: MediaDialogOptions): () => void {
    const { container, editor, kind, mode, t, onChooseLibrary, onClose } = options
    const isSettings = mode === 'settings'
    const isReplace = mode === 'replace'
    const current = mode === 'insert' ? {} : editor.getAttributes(kind)
    const kindLabel = t(kind)
    const title = t(
        isSettings ? 'settingsForMedia' : isReplace ? 'replaceMedia' : 'insertMedia',
        { kind: kindLabel },
    )

    return openModalDialog({
        container,
        title,
        icon: MEDIA_ICONS[kind],
        t,
        onClose,
        render(close) {
            const body = el('div', { class: 'editor-dialog-body' })

            const renderSourceChooser = () => {
                const libraryBtn = el(
                    'button',
                    { type: 'button', class: 'editor-media-choice', 'data-autofocus': true },
                    createIcon('library', 19),
                    el('span', {}, t('chooseFromLibrary')),
                    createIcon('chevronRight', 15),
                )
                libraryBtn.addEventListener('click', () => {
                    close()
                    onChooseLibrary(kind, isReplace)
                })

                const remoteBtn = el(
                    'button',
                    { type: 'button', class: 'editor-media-choice' },
                    createIcon('remote', 19),
                    el('span', {}, t('remoteFile')),
                    createIcon('chevronRight', 15),
                )
                remoteBtn.addEventListener('click', () => {
                    renderForm()
                })

                body.replaceChildren(el('div', { class: 'editor-media-sources' }, libraryBtn, remoteBtn))
                libraryBtn.focus({ preventScroll: true })
            }

            const renderForm = () => {
                const form = el('form', { class: 'editor-form' })
                const errorEl = el('p', { class: 'editor-error', role: 'alert', hidden: true })

                if (!isSettings) {
                    const backBtn = el(
                        'button',
                        { type: 'button', class: 'editor-source-back' },
                        createIcon('arrowLeft', 14),
                        t('chooseSource'),
                    )
                    backBtn.addEventListener('click', () => renderSourceChooser())
                    form.append(backBtn)

                    const urlInput = el('input', {
                        name: 'url',
                        type: 'url',
                        placeholder: t('urlPlaceholder'),
                        required: true,
                        'data-autofocus': true,
                    })
                    form.append(createField(t('fileUrl'), urlInput))
                }

                const titleInput = el('input', {
                    name: 'title',
                    value: String(current.title ?? ''),
                    ...(isSettings ? { 'data-autofocus': true } : {}),
                })
                const altInput = el('input', {
                    name: 'alt',
                    value: String(current.alt ?? ''),
                })
                form.append(createField(t('title'), titleInput), createField(t('altText'), altInput))

                if (isSettings && isVisualKind(kind)) {
                    const widthInput = el('input', {
                        name: 'width',
                        type: 'number',
                        min: '1',
                        value: current.width != null ? String(current.width) : '',
                    })
                    const heightInput = el('input', {
                        name: 'height',
                        type: 'number',
                        min: '1',
                        value: current.height != null ? String(current.height) : '',
                    })
                    form.append(
                        el(
                            'div',
                            { class: 'editor-columns' },
                            createField(t('widthPx'), widthInput),
                            createField(t('heightPx'), heightInput),
                        ),
                    )
                }

                if (isSettings && (kind === 'audio' || kind === 'video')) {
                    const loopInput = el('input', {
                        type: 'checkbox',
                        name: 'loop',
                        checked: Boolean(current.loop),
                    })
                    const mutedInput = el('input', {
                        type: 'checkbox',
                        name: 'muted',
                        checked: Boolean(current.muted),
                    })
                    form.append(
                        el(
                            'div',
                            { class: 'editor-options' },
                            el('label', {}, loopInput, ` ${t('loop')}`),
                            el('label', {}, mutedInput, ` ${t('muted')}`),
                        ),
                    )
                }

                const cancelBtn = el('button', { type: 'button' }, t('cancel'))
                cancelBtn.addEventListener('click', close)

                const submitBtn = el(
                    'button',
                    { type: 'submit', class: 'editor-btn-primary' },
                    isSettings
                        ? t('saveSettings')
                        : isReplace
                          ? t('replaceFile')
                          : t('insertMedia', { kind: kindLabel }),
                )

                form.append(errorEl, el('div', { class: 'editor-actions' }, cancelBtn, submitBtn))

                form.addEventListener('submit', (event) => {
                    event.preventDefault()
                    if (!editor.isEditable) {
                        close()
                        return
                    }
                    const data = new FormData(form)
                    const altVal = String(data.get('alt') ?? '')
                    const titleVal = String(data.get('title') ?? '')

                    try {
                        if (isSettings) {
                            const attrs: Record<string, unknown> = { alt: altVal, title: titleVal }
                            if (isVisualKind(kind)) {
                                const width = Number(data.get('width')) || null
                                const height = Number(data.get('height')) || null
                                attrs.width = width
                                attrs.height = height
                                if (width !== current.width || height !== current.height) {
                                    attrs.displaySize = null
                                }
                            }
                            if (kind === 'audio' || kind === 'video') {
                                attrs.loop = data.has('loop')
                                attrs.muted = data.has('muted')
                            }
                            editor.chain().focus().updateAttributes(kind, attrs).run()
                        } else {
                            const src = normalizeMediaURL(data.get('url'), t)
                            const name = nameFromURL(src) || kindLabel
                            const ext = normalizeExt('', name)
                            const attrs: Record<string, unknown> = {
                                src,
                                name,
                                ext,
                                alt: altVal,
                                title: titleVal,
                            }
                            if (isReplace && isVisualKind(kind)) {
                                attrs.align = current.align ?? null
                                attrs.displaySize = current.displaySize ?? null
                            }
                            const selection = editor.state.selection
                            if (
                                isReplace &&
                                (!(selection instanceof NodeSelection) ||
                                    selection.node.type.name !== kind)
                            ) {
                                close()
                                return
                            }
                            const from =
                                !isReplace && selection instanceof NodeSelection
                                    ? selection.to
                                    : selection.from
                            if (
                                !insertMediaNodes(editor, { from, to: selection.to }, [
                                    { type: kind, attrs },
                                ])
                            ) {
                                throw new Error(t('cannotInsertFile'))
                            }
                        }
                        close()
                    } catch (err) {
                        errorEl.textContent = err instanceof Error ? err.message : String(err)
                        errorEl.hidden = false
                    }
                })

                body.replaceChildren(form)
                form.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true })
            }

            if (isSettings) renderForm()
            else renderSourceChooser()

            return body
        },
    })
}

export interface EmbedDialogOptions {
    container: HTMLElement
    editor: Editor
    edit: boolean
    t: TranslateFn
    onClose: () => void
}

export function openEmbedDialog(options: EmbedDialogOptions): () => void {
    const { container, editor, edit, t, onClose } = options
    const current = edit ? editor.getAttributes('iframe') : {}

    return openModalDialog({
        container,
        title: edit ? t('editEmbed') : t('embed'),
        icon: 'embed',
        t,
        onClose,
        render(close) {
            const form = el('form', { class: 'editor-form' })
            const sourceTextarea = el('textarea', {
                name: 'source',
                rows: '3',
                required: true,
                spellcheck: 'false',
                placeholder: t('embedPlaceholder'),
                'data-autofocus': true,
            })
            sourceTextarea.value = String(current.src ?? '')

            const titleInput = el('input', {
                name: 'title',
                value: String(current.title ?? ''),
            })
            const widthInput = el('input', {
                name: 'width',
                type: 'number',
                min: '160',
                max: '3840',
                value: current.width != null ? String(current.width) : '640',
            })
            const heightInput = el('input', {
                name: 'height',
                type: 'number',
                min: '90',
                max: '2160',
                value: current.height != null ? String(current.height) : '360',
            })

            const ratioPresets = el('div', { class: 'editor-ratio-presets', role: 'group', 'aria-label': t('aspectRatio') })
            const presets: Array<[string, number, number]> = [
                ['16:9', 640, 360],
                ['4:3', 640, 480],
                ['1:1', 480, 480],
            ]
            for (const [label, w, h] of presets) {
                const presetBtn = el('button', { type: 'button', class: 'editor-ratio-btn' }, label)
                presetBtn.addEventListener('click', () => {
                    widthInput.value = String(w)
                    heightInput.value = String(h)
                })
                ratioPresets.append(presetBtn)
            }

            const errorEl = el('p', { class: 'editor-error', role: 'alert', hidden: true })

            const cancelBtn = el('button', { type: 'button' }, t('cancel'))
            cancelBtn.addEventListener('click', close)

            const submitBtn = el(
                'button',
                { type: 'submit', class: 'editor-btn-primary' },
                edit ? t('save') : t('insert'),
            )

            form.append(
                createField(t('embedSource'), sourceTextarea),
                createField(t('title'), titleInput),
                el(
                    'div',
                    { class: 'editor-columns' },
                    createField(t('widthPx'), widthInput),
                    createField(t('heightPx'), heightInput),
                ),
                ratioPresets,
                errorEl,
                el('div', { class: 'editor-actions' }, cancelBtn, submitBtn),
            )

            form.addEventListener('submit', (event) => {
                event.preventDefault()
                if (!editor.isEditable) {
                    close()
                    return
                }
                const data = new FormData(form)
                const raw = String(data.get('source') ?? '').trim()
                const inputWidth = Number(data.get('width')) || undefined
                const inputHeight = Number(data.get('height')) || undefined
                let attrs = null

                if (raw.startsWith('<')) {
                    const tpl = document.createElement('template')
                    tpl.innerHTML = raw
                    const frame = tpl.content.querySelector('iframe')
                    if (frame) {
                        const fromTag = readFrame(frame)
                        attrs = fromTag
                            ? frameAttributes({
                                  ...fromTag,
                                  width:
                                      inputWidth && inputWidth !== 640
                                          ? inputWidth
                                          : fromTag.width,
                                  height:
                                      inputHeight && inputHeight !== 360
                                          ? inputHeight
                                          : fromTag.height,
                              })
                            : null
                    }
                } else {
                    attrs = frameAttributes({
                        ...current,
                        src: raw,
                        width: inputWidth ?? current.width,
                        height: inputHeight ?? current.height,
                    })
                }

                if (!attrs) {
                    errorEl.textContent = t('invalidEmbed')
                    errorEl.hidden = false
                    return
                }

                const title = String(data.get('title') ?? '').trim() || attrs.title || null
                const values = {
                    src: attrs.src,
                    title,
                    width: attrs.width,
                    height: attrs.height,
                }
                const { selection } = editor.state
                if (
                    edit &&
                    (!(selection instanceof NodeSelection) || selection.node.type.name !== 'iframe')
                ) {
                    close()
                    return
                }

                const chain = startEmbedTransaction(editor)
                if (edit) {
                    chain.updateAttributes('iframe', values)
                } else {
                    const from = selection instanceof NodeSelection ? selection.to : selection.from
                    chain.insertContentAt(
                        { from, to: selection.to },
                        { type: 'iframe', attrs: values },
                    )
                }

                if (chain.run()) {
                    close()
                } else {
                    errorEl.textContent = t('cannotInsertEmbed')
                    errorEl.hidden = false
                }
            })

            return form
        },
    })
}
