import { Node, type NodeViewRendererProps } from '@tiptap/core'
import { closeHistory } from '@tiptap/pm/history'
import type { Node as PMNode } from '@tiptap/pm/model'
import { createIcon } from './icons'
import type { TranslateFn } from './i18n'
import { EDITOR_SCHEMA, frameAttributes, readFrame } from './schema'

export interface IframeOptions {
    t: TranslateFn
}

function buildFrameView({ node, editor, getPos }: NodeViewRendererProps, t: TranslateFn) {
    const dom = document.createElement('div')
    dom.className = 'embed-node'
    dom.contentEditable = 'false'

    const caption = document.createElement('button')
    caption.type = 'button'
    caption.className = 'embed-caption'
    caption.addEventListener('mousedown', (event) => event.preventDefault())
    caption.addEventListener('click', () => {
        const pos = typeof getPos === 'function' ? getPos() : undefined
        if (pos != null) {
            editor.chain().focus().setNodeSelection(pos).run()
        }
    })

    const iframe = document.createElement('iframe')
    let currentSrc = ''

    const sync = (currentNode: PMNode) => {
        const attrs = frameAttributes(currentNode.attrs)
        if (!attrs) {
            dom.replaceChildren()
            return
        }
        const title = attrs.title ?? t('embeddedContent')
        caption.setAttribute('aria-label', t('selectEmbed', { title }))
        caption.replaceChildren(createIcon('embed', 15), document.createTextNode(title))

        if (currentSrc !== attrs.src) {
            iframe.src = attrs.src
            currentSrc = attrs.src
        }
        iframe.title = title
        iframe.width = String(attrs.width)
        iframe.height = String(attrs.height)
        iframe.style.aspectRatio = `${attrs.width} / ${attrs.height}`
        iframe.setAttribute('sandbox', attrs.sandbox)
        iframe.setAttribute('allow', attrs.allow)
        iframe.setAttribute('loading', attrs.loading)
        iframe.setAttribute('allowfullscreen', '')
        iframe.setAttribute('referrerpolicy', attrs.referrerpolicy)

        if (!dom.contains(caption)) {
            dom.replaceChildren(caption, iframe)
        }
    }

    sync(node)

    return {
        dom,
        update(updatedNode: PMNode) {
            if (updatedNode.type !== node.type) return false
            sync(updatedNode)
            return true
        },
        stopEvent(event: Event) {
            return event.target === caption || caption.contains(event.target as globalThis.Node)
        },
    }
}

export const Iframe = Node.create<IframeOptions>({
    name: 'iframe',
    group: 'block',
    atom: true,
    draggable: true,

    addOptions() {
        return {
            t: (key: string) => key,
        }
    },

    addAttributes() {
        const { width, height } = EDITOR_SCHEMA.iframe
        return {
            src: { default: null },
            title: { default: null },
            width: { default: width },
            height: { default: height },
        }
    },

    parseHTML() {
        return [
            {
                tag: 'iframe[src]',
                getAttrs: (element) =>
                    element instanceof Element ? (readFrame(element) ?? false) : false,
            },
        ]
    },

    renderHTML({ node }) {
        const attrs = frameAttributes(node.attrs)
        return attrs ? ['iframe', attrs] : ['div']
    },

    addNodeView() {
        const t = this.options.t
        return (props) => buildFrameView(props, t)
    },
})

export function startEmbedTransaction(editor: import('@tiptap/core').Editor) {
    return editor
        .chain()
        .focus()
        .command(({ tr }) => {
            closeHistory(tr)
            return true
        })
}
