import undo2 from 'lucide-static/icons/undo-2.svg'
import redo2 from 'lucide-static/icons/redo-2.svg'
import bold from 'lucide-static/icons/bold.svg'
import italic from 'lucide-static/icons/italic.svg'
import underline from 'lucide-static/icons/underline.svg'
import strikethrough from 'lucide-static/icons/strikethrough.svg'
import code from 'lucide-static/icons/code.svg'
import subscript from 'lucide-static/icons/subscript.svg'
import superscript from 'lucide-static/icons/superscript.svg'
import baseline from 'lucide-static/icons/baseline.svg'
import paintBucket from 'lucide-static/icons/paint-bucket.svg'
import highlighter from 'lucide-static/icons/highlighter.svg'
import eraser from 'lucide-static/icons/eraser.svg'
import alignLeft from 'lucide-static/icons/text-align-start.svg'
import alignCenter from 'lucide-static/icons/text-align-center.svg'
import alignRight from 'lucide-static/icons/text-align-end.svg'
import alignJustify from 'lucide-static/icons/text-align-justify.svg'
import list from 'lucide-static/icons/list.svg'
import listOrdered from 'lucide-static/icons/list-ordered.svg'
import listTodo from 'lucide-static/icons/list-todo.svg'
import quote from 'lucide-static/icons/quote.svg'
import ellipsis from 'lucide-static/icons/ellipsis.svg'
import squareCode from 'lucide-static/icons/square-code.svg'
import minus from 'lucide-static/icons/minus.svg'
import chevronDown from 'lucide-static/icons/chevron-down.svg'
import chevronUp from 'lucide-static/icons/chevron-up.svg'
import chevronRight from 'lucide-static/icons/chevron-right.svg'
import link from 'lucide-static/icons/link.svg'
import unlink from 'lucide-static/icons/unlink.svg'
import externalLink from 'lucide-static/icons/external-link.svg'
import copy from 'lucide-static/icons/copy.svg'
import upload from 'lucide-static/icons/upload.svg'
import table from 'lucide-static/icons/table.svg'
import image from 'lucide-static/icons/image.svg'
import audio from 'lucide-static/icons/audio-lines.svg'
import video from 'lucide-static/icons/clapperboard.svg'
import file from 'lucide-static/icons/paperclip.svg'
import embed from 'lucide-static/icons/app-window.svg'
import search from 'lucide-static/icons/search.svg'
import listTree from 'lucide-static/icons/list-tree.svg'
import codeXml from 'lucide-static/icons/code-xml.svg'
import maximize from 'lucide-static/icons/maximize-2.svg'
import minimize from 'lucide-static/icons/minimize-2.svg'
import arrowLeft from 'lucide-static/icons/arrow-left.svg'
import arrowUp from 'lucide-static/icons/arrow-up.svg'
import arrowDown from 'lucide-static/icons/arrow-down.svg'
import x from 'lucide-static/icons/x.svg'
import check from 'lucide-static/icons/check.svg'
import folderOpen from 'lucide-static/icons/folder-open.svg'
import globe from 'lucide-static/icons/globe.svg'
import pencilLine from 'lucide-static/icons/pencil-line.svg'
import replace from 'lucide-static/icons/replace.svg'
import scaling from 'lucide-static/icons/scaling.svg'
import trash from 'lucide-static/icons/trash-2.svg'
import rows3 from 'lucide-static/icons/rows-3.svg'
import columns3 from 'lucide-static/icons/columns-3.svg'
import tableCellsMerge from 'lucide-static/icons/table-cells-merge.svg'
import tableCellsSplit from 'lucide-static/icons/table-cells-split.svg'
import gripVertical from 'lucide-static/icons/grip-vertical.svg'

const ICONS = {
    undo: undo2,
    redo: redo2,
    bold,
    italic,
    underline,
    strike: strikethrough,
    code,
    subscript,
    superscript,
    textColor: baseline,
    backgroundColor: paintBucket,
    highlight: highlighter,
    eraser,
    alignLeft,
    alignCenter,
    alignRight,
    alignJustify,
    bulletList: list,
    orderedList: listOrdered,
    taskList: listTodo,
    quote,
    ellipsis,
    codeBlock: squareCode,
    horizontalRule: minus,
    chevronDown,
    chevronUp,
    chevronRight,
    link,
    unlink,
    externalLink,
    copy,
    upload,
    table,
    image,
    audio,
    video,
    file,
    embed,
    search,
    outline: listTree,
    source: codeXml,
    maximize,
    minimize,
    arrowLeft,
    arrowUp,
    arrowDown,
    close: x,
    check,
    library: folderOpen,
    remote: globe,
    edit: pencilLine,
    replace,
    scaling,
    trash,
    rows: rows3,
    columns: columns3,
    mergeCells: tableCellsMerge,
    splitCell: tableCellsSplit,
    drag: gripVertical,
} as const

export type IconName = keyof typeof ICONS

const templateCache = new Map<IconName, SVGSVGElement>()

export function createIcon(name: IconName, size = 16): SVGSVGElement {
    let base = templateCache.get(name)
    if (!base) {
        const wrapper = document.createElement('template')
        wrapper.innerHTML = ICONS[name].trim()
        base = wrapper.content.firstElementChild as SVGSVGElement
        base.removeAttribute('class')
        base.setAttribute('aria-hidden', 'true')
        base.setAttribute('stroke-width', '1.8')
        templateCache.set(name, base)
    }
    const clone = base.cloneNode(true) as SVGSVGElement
    clone.setAttribute('width', String(size))
    clone.setAttribute('height', String(size))
    return clone
}
