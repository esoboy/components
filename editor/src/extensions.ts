import { Extension, type AnyExtension } from '@tiptap/core'
import Document from '@tiptap/extension-document'
import Paragraph from '@tiptap/extension-paragraph'
import Text from '@tiptap/extension-text'
import HardBreak from '@tiptap/extension-hard-break'
import Heading from '@tiptap/extension-heading'
import Bold from '@tiptap/extension-bold'
import Italic from '@tiptap/extension-italic'
import Underline from '@tiptap/extension-underline'
import Strike from '@tiptap/extension-strike'
import Code from '@tiptap/extension-code'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import Link from '@tiptap/extension-link'
import Highlight from '@tiptap/extension-highlight'
import {
    TextStyle,
    Color,
    BackgroundColor,
    FontFamily,
    FontSize,
    LineHeight,
} from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import Blockquote from '@tiptap/extension-blockquote'
import CodeBlock from '@tiptap/extension-code-block'
import HorizontalRule from '@tiptap/extension-horizontal-rule'
import {
    BulletList,
    OrderedList,
    ListItem,
    TaskList,
    TaskItem,
    ListKeymap,
} from '@tiptap/extension-list'
import { TableRow, TableCell, TableHeader } from '@tiptap/extension-table'
import { Details, DetailsSummary, DetailsContent } from '@tiptap/extension-details'
import BubbleMenu, { type BubbleMenuOptions } from '@tiptap/extension-bubble-menu'
import DragHandle from '@tiptap/extension-drag-handle'
import FileHandler from '@tiptap/extension-file-handler'
import FindAndReplace from '@tiptap/extension-find-and-replace'
import TableOfContents, { type TableOfContentData } from '@tiptap/extension-table-of-contents'
import Typography from '@tiptap/extension-typography'
import UniqueID from '@tiptap/extension-unique-id'
import {
    CharacterCount,
    Dropcursor,
    Focus,
    Gapcursor,
    Placeholder,
    Selection,
    TrailingNode,
    UndoRedo,
} from '@tiptap/extensions'
import { Markdown } from '@tiptap/markdown'
import { ContentTable } from './formatting'
import { createIcon } from './icons'
import type { TranslateFn } from './i18n'
import { Iframe } from './iframe'
import { FileAttachment, MediaAudio, MediaImage, Video } from './media'

const OrderedListStyleAttribute = Extension.create({
    name: 'orderedListStyle',
    addGlobalAttributes() {
        return [
            {
                types: ['orderedList'],
                attributes: {
                    listStyle: {
                        default: null,
                        parseHTML: (element: HTMLElement) => element.style.listStyleType || null,
                        renderHTML: (attrs: Record<string, unknown>) =>
                            attrs.listStyle
                                ? { style: `list-style-type: ${String(attrs.listStyle)}` }
                                : {},
                    },
                },
            },
        ]
    },
})

export interface BuildExtensionsConfig {
    root: HTMLElement
    canvas: HTMLElement
    contentMount: HTMLElement
    bubbleElement: HTMLElement
    shouldShowBubble: BubbleMenuOptions['shouldShow']
    getBubbleReference: BubbleMenuOptions['getReferencedVirtualElement']
    onBubbleShow?: () => void
    onBubbleHide?: () => void
    isScrollConstrained: () => boolean
    onOutline: (items: TableOfContentData) => void
    onDropFiles: (files: File[], position: number) => void
    getPlaceholder: () => string
    t: TranslateFn
}

/**
 * 100% explicit @tiptap/core extension assembly (zero @tiptap/starter-kit, zero Emoji).
 */
export function buildExtensions(config: BuildExtensionsConfig): AnyExtension[] {
    const {
        canvas,
        contentMount,
        bubbleElement,
        shouldShowBubble,
        getBubbleReference,
        onBubbleShow,
        onBubbleHide,
        isScrollConstrained,
        onOutline,
        onDropFiles,
        getPlaceholder,
        t,
    } = config

    return [
        // Core document structure
        Document,
        Paragraph,
        Text,
        HardBreak,
        Heading.configure({ levels: [1, 2, 3, 4, 5, 6] }),

        // Inline marks & rich typography
        Bold,
        Italic,
        Underline,
        Strike,
        Code,
        Subscript,
        Superscript,
        Link.configure({
            openOnClick: false,
            autolink: true,
            HTMLAttributes: {
                rel: 'noopener noreferrer',
                target: null,
            },
        }),
        Highlight.configure({ multicolor: true }),
        TextStyle,
        Color,
        BackgroundColor,
        FontFamily,
        FontSize,
        LineHeight,
        TextAlign.configure({ types: ['heading', 'paragraph'] }),

        // Block containers & lists
        Blockquote,
        CodeBlock.configure({
            enableTabIndentation: true,
        }),
        HorizontalRule,
        BulletList,
        OrderedList,
        OrderedListStyleAttribute,
        ListItem,
        TaskList,
        TaskItem.configure({
            nested: true,
            a11y: {
                checkboxLabel: (node) =>
                    node.textContent
                        ? t('taskCheckbox', { text: node.textContent })
                        : t('emptyTaskCheckbox'),
            },
        }),
        ListKeymap,

        // Tables & collapsible details
        ContentTable,
        TableRow,
        TableCell,
        TableHeader,
        Details.configure({
            persist: true,
            renderToggleButton: ({ element, isOpen }) => {
                element.setAttribute('aria-label', t(isOpen ? 'collapseDetails' : 'expandDetails'))
            },
        }),
        DetailsSummary,
        DetailsContent,

        // Media & safe embeds
        MediaImage,
        MediaAudio,
        Video,
        FileAttachment.configure({
            fileLabel: () => t('file'),
        }),
        Iframe.configure({ t }),

        // Editing primitives & helpers
        UndoRedo,
        Dropcursor,
        Gapcursor,
        TrailingNode.configure({
            notAfter: ['paragraph', 'heading', 'bulletList', 'orderedList', 'taskList', 'blockquote'],
        }),
        CharacterCount,
        Placeholder.configure({
            placeholder: () => getPlaceholder(),
        }),
        Focus.configure({
            className: 'has-focus',
            mode: 'deepest',
        }),
        Selection,
        Typography,
        FindAndReplace.configure({
            injectCSS: false,
            searchDebounceMs: 80,
        }),
        UniqueID.configure({
            types: ['heading'],
        }),
        TableOfContents.configure({
            onUpdate: onOutline,
            scrollParent: () => (isScrollConstrained() ? canvas : window),
        }),
        FileHandler.configure({
            onDrop: (_editor, files, position) => {
                if (files.length) onDropFiles(files, position)
            },
        }),
        DragHandle.configure({
            render: () => {
                const button = document.createElement('button')
                button.type = 'button'
                button.className = 'drag-handle'
                button.style.visibility = 'hidden'
                button.setAttribute('aria-label', t('dragBlock'))
                button.append(createIcon('drag', 14))
                return button
            },
        }),
        BubbleMenu.configure({
            pluginKey: 'editorContextTools',
            element: bubbleElement,
            appendTo: () => contentMount,
            updateDelay: 0,
            shouldShow: shouldShowBubble,
            getReferencedVirtualElement: getBubbleReference,
            options: {
                placement: 'top',
                strategy: 'absolute',
                offset: 8,
                flip: { boundary: canvas, padding: 8 },
                shift: { boundary: canvas, padding: 8 },
                scrollTarget: contentMount,
                onShow: onBubbleShow,
                onHide: onBubbleHide,
                onDestroy: onBubbleHide,
            },
        }),
        Markdown.configure({
            markedOptions: { gfm: true },
        }),
    ]
}
