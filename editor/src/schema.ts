import type { TranslateFn } from './i18n'

export type MediaKind = 'image' | 'video' | 'audio' | 'file'
export type MediaDisplaySize = 'sm' | 'md' | 'lg' | 'original' | 'full'
export type MediaSource = 'picker' | 'paste' | 'drop'

export interface EditorFileRecord {
    id: string | number
    name: string
    url: string
    title: string
    size: number | null
    ext: string
    alt?: string | null
    width?: number | null
    height?: number | null
    seconds?: number | null
}

export const MEDIA_DISPLAY_SIZES: readonly MediaDisplaySize[] = ['sm', 'md', 'lg', 'original', 'full']

const IMAGE_EXTS = new Set([
    'jpg',
    'jpeg',
    'png',
    'gif',
    'webp',
    'svg',
    'avif',
    'bmp',
    'ico',
    'jfif',
    'apng',
])
const VIDEO_EXTS = new Set(['mp4', 'webm', 'ogv', 'mov', 'm4v', 'mkv', 'avi'])
const AUDIO_EXTS = new Set(['mp3', 'wav', 'ogg', 'oga', 'flac', 'aac', 'm4a', 'opus', 'wma'])

export const EDITOR_SCHEMA = {
    mediaDisplaySizes: MEDIA_DISPLAY_SIZES,
    iframe: {
        width: 640,
        height: 360,
        attributes: {
            loading: 'lazy',
            allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
            allowfullscreen: '',
        },
    },
    markdownNodes: new Set([
        'doc',
        'text',
        'paragraph',
        'heading',
        'blockquote',
        'codeBlock',
        'hardBreak',
        'horizontalRule',
        'bulletList',
        'orderedList',
        'listItem',
        'taskList',
        'taskItem',
        'table',
        'tableRow',
        'tableCell',
        'tableHeader',
        'image',
    ]),
} as const

export function isVisualKind(kind: string | null | undefined): kind is 'image' | 'video' {
    return kind === 'image' || kind === 'video'
}

export function hasDurationKind(kind: string | null | undefined): kind is 'audio' | 'video' {
    return kind === 'audio' || kind === 'video'
}

export function normalizeExt(ext: string | null | undefined, fallbackName = ''): string {
    const cleaned = (ext ?? '').trim().replace(/^\.+/, '').toLowerCase()
    if (cleaned) return cleaned
    const base = fallbackName.split(/[?#]/, 1)[0]
    const dot = base.lastIndexOf('.')
    return dot > 0 ? base.slice(dot + 1).toLowerCase() : ''
}

export function extToMediaKind(ext: string | null | undefined, fallbackName = ''): MediaKind {
    const normalized = normalizeExt(ext, fallbackName)
    if (IMAGE_EXTS.has(normalized)) return 'image'
    if (VIDEO_EXTS.has(normalized)) return 'video'
    if (AUDIO_EXTS.has(normalized)) return 'audio'
    return 'file'
}

export function mimeToMediaKind(mime: string | null | undefined, fallbackName = ''): MediaKind {
    const prefix = (mime ?? '').toLowerCase().split('/', 1)[0]
    if (prefix === 'image' || prefix === 'video' || prefix === 'audio') return prefix
    return extToMediaKind('', fallbackName)
}

export function mediaBatchKind(items: ReadonlyArray<File | string>): MediaKind {
    const kinds = new Set<MediaKind>(
        items.map((item) => (typeof item === 'string' ? 'image' : mimeToMediaKind(item.type, item.name))),
    )
    return kinds.size === 1 ? [...kinds][0] : 'file'
}

export function parseURL(value: string, base?: string): URL | null {
    try {
        return new URL(value, base)
    } catch {
        return null
    }
}

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/g
const SCHEME_PREFIX_RE = /^([a-zA-Z][a-zA-Z0-9+.-]*):/
const SAFE_LINK_SCHEMES = new Set(['http', 'https', 'mailto', 'tel'])
const SAFE_MEDIA_SCHEMES = new Set(['http', 'https', 'blob'])
const SAFE_MEDIA_DATA_RE = /^data:(?:image|audio|video)\/[a-z0-9.+-]+(?:;[a-z0-9=+-]+)*(?:;base64)?,/i
const SAFE_FRAME_SCHEMES = new Set(['http', 'https'])

function cleanUrlCandidate(value: string): string {
    return value.replace(CONTROL_CHAR_RE, '').trim()
}

export function isSafeLinkURL(value: unknown): boolean {
    if (typeof value !== 'string') return false
    const candidate = cleanUrlCandidate(value)
    if (!candidate) return false
    if (
        candidate.startsWith('/') ||
        candidate.startsWith('./') ||
        candidate.startsWith('../') ||
        candidate.startsWith('#') ||
        candidate.startsWith('?')
    ) {
        return true
    }
    const schemeMatch = SCHEME_PREFIX_RE.exec(candidate)
    if (!schemeMatch) {
        return !candidate.includes(':')
    }
    return SAFE_LINK_SCHEMES.has(schemeMatch[1].toLowerCase())
}

export function isSafeMediaURL(value: unknown): boolean {
    if (typeof value !== 'string') return false
    const candidate = cleanUrlCandidate(value)
    if (!candidate) return false
    if (candidate.startsWith('/') || candidate.startsWith('./') || candidate.startsWith('../')) {
        return true
    }
    const schemeMatch = SCHEME_PREFIX_RE.exec(candidate)
    if (!schemeMatch) return !candidate.includes(':')
    const scheme = schemeMatch[1].toLowerCase()
    if (SAFE_MEDIA_SCHEMES.has(scheme)) return true
    if (scheme === 'data') return SAFE_MEDIA_DATA_RE.test(candidate)
    return false
}

export function isSafeFrameURL(value: unknown): boolean {
    if (typeof value !== 'string') return false
    const candidate = cleanUrlCandidate(value)
    if (!candidate) return false
    if (candidate.toLowerCase() === 'about:blank') return true
    if (candidate.startsWith('//')) {
        return parseURL(`https:${candidate}`) !== null
    }
    if (candidate.startsWith('/') || candidate.startsWith('./') || candidate.startsWith('../')) {
        return true
    }
    const schemeMatch = SCHEME_PREFIX_RE.exec(candidate)
    if (!schemeMatch) return false
    return SAFE_FRAME_SCHEMES.has(schemeMatch[1].toLowerCase())
}

export function normalizeMediaURL(value: unknown, t: TranslateFn): string {
    if (typeof value !== 'string' || !value.trim()) {
        throw new Error(t('missingFileUrl'))
    }
    const trimmed = value.trim()
    if (!isSafeMediaURL(trimmed)) {
        throw new Error(t('invalidLink'))
    }
    return trimmed
}

export function nameFromURL(rawUrl: string): string {
    const url = parseURL(rawUrl, document.baseURI)
    const name = url?.pathname.split('/').pop() || ''
    try {
        return decodeURIComponent(name)
    } catch {
        return name
    }
}

export interface NormalizedFrameAttributes {
    src: string
    title?: string
    width: number
    height: number
    loading: string
    allow: string
    allowfullscreen: string
}

function normalizeEmbedURL(url: URL): string {
    const host = url.hostname.toLowerCase()

    // YouTube watch / short / shorts URLs -> official embed player
    if (host === 'youtu.be') {
        const id = url.pathname.replace(/^\/+/, '').split('/', 1)[0]
        if (id && /^[\w-]{6,}$/.test(id)) {
            return `https://www.youtube.com/embed/${encodeURIComponent(id)}`
        }
    }
    if (host === 'www.youtube.com' || host === 'youtube.com' || host === 'm.youtube.com') {
        if (url.pathname === '/watch') {
            const id = url.searchParams.get('v')?.trim()
            if (id && /^[\w-]{6,}$/.test(id)) {
                return `https://www.youtube.com/embed/${encodeURIComponent(id)}`
            }
        }
        const shortsMatch = url.pathname.match(/^\/shorts\/([\w-]{6,})/)
        if (shortsMatch) {
            return `https://www.youtube.com/embed/${encodeURIComponent(shortsMatch[1])}`
        }
    }

    // Bilibili video page URL -> official player.bilibili.com embed
    if (host === 'www.bilibili.com' || host === 'bilibili.com' || host === 'm.bilibili.com') {
        const bvMatch = url.pathname.match(/\/video\/(BV[0-9A-Za-z]+)/i)
        if (bvMatch) {
            const page = url.searchParams.get('p')
            const params = new URLSearchParams({ bvid: bvMatch[1], high_quality: '1' })
            if (page && /^\d+$/.test(page)) params.set('page', page)
            return `https://player.bilibili.com/player.html?${params.toString()}`
        }
        const avMatch = url.pathname.match(/\/video\/av(\d+)/i)
        if (avMatch) {
            const params = new URLSearchParams({ aid: avMatch[1], high_quality: '1' })
            return `https://player.bilibili.com/player.html?${params.toString()}`
        }
    }

    // Tencent Video watch URL -> official txp iframe player
    if (host === 'v.qq.com' || host === 'm.v.qq.com') {
        const qqMatch =
            url.pathname.match(/^\/x\/page\/([0-9A-Za-z]+)\.html/i) ??
            url.pathname.match(/^\/x\/cover\/[^/]+\/([0-9A-Za-z]+)\.html/i)
        if (qqMatch) {
            return `https://v.qq.com/txp/iframe/player.html?vid=${encodeURIComponent(qqMatch[1])}`
        }
    }

    return url.href
}

export function frameAttributes(input: {
    src?: unknown
    title?: unknown
    width?: unknown
    height?: unknown
}): NormalizedFrameAttributes | null {
    const policy = EDITOR_SCHEMA.iframe
    const rawAddress = typeof input.src === 'string' ? input.src.trim() : ''
    if (!rawAddress || !isSafeFrameURL(rawAddress)) return null

    const parsed = parseURL(rawAddress.replace(/^\/\//, 'https://'))
    const address = parsed ? normalizeEmbedURL(parsed) : rawAddress

    const dimension = (value: unknown, fallback: number): number => {
        const text = String(value ?? '')
        return /^[1-9]\d{0,4}$/.test(text) ? Number(text) : fallback
    }
    const title = typeof input.title === 'string' ? input.title.trim() : ''

    return {
        src: address,
        ...(title ? { title } : {}),
        width: dimension(input.width, policy.width),
        height: dimension(input.height, policy.height),
        ...policy.attributes,
    }
}

export function readFrame(element: Element): NormalizedFrameAttributes | null {
    return frameAttributes({
        src: element.getAttribute('src'),
        title: element.getAttribute('title'),
        width: element.getAttribute('width'),
        height: element.getAttribute('height'),
    })
}

export interface NormalizedMediaNode {
    type: MediaKind
    attrs: Record<string, unknown>
}

function parseOptionalNumeric(
    record: Record<string, unknown>,
    key: string,
    t: TranslateFn,
): number | null {
    const raw = record[key]
    if (raw === undefined || raw === null || raw === '') return null
    const num = typeof raw === 'number' ? raw : Number(raw)
    const positiveOnly = key === 'width' || key === 'height'
    if (
        !Number.isFinite(num) ||
        num < 0 ||
        (positiveOnly && num === 0) ||
        (key !== 'seconds' && !Number.isInteger(num))
    ) {
        throw new Error(t('invalidFileField', { field: key }))
    }
    return num
}

/**
 * Validates and normalizes the unified 2D array file payload returned by
 * host media-library and upload events:
 * Array<{ id, name, url, title, size, ext }>
 */
export function normalizeFileRecords(
    results: unknown,
    requestedKind: MediaKind,
    source: MediaSource,
    t: TranslateFn,
): NormalizedMediaNode[] {
    if (!Array.isArray(results)) {
        throw new Error(t('invalidFileList'))
    }

    return results.map((entry) => {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
            throw new Error(t('invalidFileData'))
        }
        const record = entry as Record<string, unknown>

        const hasValidId =
            'id' in record && (typeof record.id === 'string' || typeof record.id === 'number')
        const hasValidName = typeof record.name === 'string' && record.name.trim().length > 0
        const hasValidUrl = typeof record.url === 'string' && record.url.trim().length > 0
        const hasValidTitle =
            'title' in record && (record.title === null || typeof record.title === 'string')
        const hasValidSize =
            'size' in record &&
            (record.size === null ||
                typeof record.size === 'number' ||
                (typeof record.size === 'string' && record.size.trim() !== ''))
        const hasValidExt = 'ext' in record && typeof record.ext === 'string'

        if (
            !hasValidId ||
            !hasValidName ||
            !hasValidUrl ||
            !hasValidTitle ||
            !hasValidSize ||
            !hasValidExt
        ) {
            throw new Error(t('invalidFileData'))
        }

        const name = (record.name as string).trim()
        const src = normalizeMediaURL(record.url, t)
        const title = (record.title as string | null) ?? ''
        const ext = normalizeExt(record.ext as string, name || nameFromURL(src))
        const size = parseOptionalNumeric(record, 'size', t)
        const inferredKind = extToMediaKind(ext, name)

        const nodeType: MediaKind = source === 'picker' ? requestedKind : inferredKind
        if (source === 'picker' && nodeType !== 'file' && ext && inferredKind !== nodeType) {
            throw new Error(t('wrongFileType', { kind: t(nodeType) }))
        }

        const attrs: Record<string, unknown> = {
            fileId: String(record.id),
            name,
            src,
            title,
            size,
            ext,
        }

        if (typeof record.alt === 'string') {
            attrs.alt = record.alt
        }

        if (isVisualKind(nodeType)) {
            const width = parseOptionalNumeric(record, 'width', t)
            const height = parseOptionalNumeric(record, 'height', t)
            attrs.width = width
            attrs.height = height
            attrs.fileWidth = width
            attrs.fileHeight = height
        }

        if (hasDurationKind(nodeType)) {
            attrs.seconds = parseOptionalNumeric(record, 'seconds', t)
        }

        return { type: nodeType, attrs }
    })
}
