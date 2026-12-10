import ICONS from 'virtual:editor-icons'

export type IconName =
    | 'undo'
    | 'redo'
    | 'bold'
    | 'italic'
    | 'underline'
    | 'strike'
    | 'code'
    | 'subscript'
    | 'superscript'
    | 'textColor'
    | 'backgroundColor'
    | 'highlight'
    | 'eraser'
    | 'alignLeft'
    | 'alignCenter'
    | 'alignRight'
    | 'alignJustify'
    | 'bulletList'
    | 'orderedList'
    | 'taskList'
    | 'quote'
    | 'ellipsis'
    | 'codeBlock'
    | 'horizontalRule'
    | 'chevronDown'
    | 'chevronUp'
    | 'chevronRight'
    | 'link'
    | 'unlink'
    | 'externalLink'
    | 'copy'
    | 'upload'
    | 'table'
    | 'image'
    | 'audio'
    | 'video'
    | 'file'
    | 'embed'
    | 'search'
    | 'outline'
    | 'source'
    | 'maximize'
    | 'minimize'
    | 'arrowLeft'
    | 'arrowUp'
    | 'arrowDown'
    | 'close'
    | 'check'
    | 'library'
    | 'remote'
    | 'edit'
    | 'replace'
    | 'scaling'
    | 'trash'
    | 'rows'
    | 'columns'
    | 'mergeCells'
    | 'splitCell'
    | 'drag'

const SVG_OPEN =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'

const templateCache = new Map<IconName, SVGSVGElement>()

export function createIcon(name: IconName, size = 16): SVGSVGElement {
    let base = templateCache.get(name)
    if (!base) {
        const wrapper = document.createElement('template')
        wrapper.innerHTML = `${SVG_OPEN}${ICONS[name] ?? ''}</svg>`
        base = wrapper.content.firstElementChild as SVGSVGElement
        templateCache.set(name, base)
    }
    const clone = base.cloneNode(true) as SVGSVGElement
    clone.setAttribute('width', String(size))
    clone.setAttribute('height', String(size))
    return clone
}
