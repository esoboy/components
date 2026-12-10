import english from './locales/en.json'

export type MessageKey = keyof typeof english
export type LocaleMessages = Partial<Record<MessageKey, string>> & Record<string, string>
export type Replacements = Record<string, string | number>
export type TranslateFn = (key: string, values?: Replacements) => string

const DEFAULT_EN: Record<string, string> = english
const ZH_TAGS = new Set(['zh', 'zh-cn', 'zh-hans', 'cn'])

const localeRegistry = new Map<string, Record<string, string>>([['en', DEFAULT_EN]])
let zhLoadPromise: Promise<void> | null = null
let zhLoaded = false

function normalizeLocaleTag(locale: string): string {
    return locale.trim().toLowerCase().replace(/_/g, '-')
}

function isChineseTag(tag: string): boolean {
    if (!tag) return false
    if (ZH_TAGS.has(tag)) return true
    return tag.split('-', 1)[0] === 'zh'
}

export function isLocaleLoaded(locale: string): boolean {
    const tag = normalizeLocaleTag(locale)
    if (!tag) return true
    if (localeRegistry.has(tag)) return true
    if (isChineseTag(tag)) return zhLoaded
    return true
}

export function ensureLocale(locale: string): Promise<void> {
    const tag = normalizeLocaleTag(locale)
    if (!isChineseTag(tag) || zhLoaded) return Promise.resolve()
    if (!zhLoadPromise) {
        zhLoadPromise = import('./locales/zh-CN.json').then((mod) => {
            const messages = (mod.default ?? mod) as Record<string, string>
            for (const key of ZH_TAGS) {
                if (!localeRegistry.has(key)) {
                    localeRegistry.set(key, messages)
                }
            }
            zhLoaded = true
        })
    }
    return zhLoadPromise
}

/**
 * Register or extend an editor-internal locale dictionary (e.g. `ja`, `fr`, `zh-TW`).
 */
export function registerLocale(locale: string, messages: LocaleMessages): void {
    const tag = normalizeLocaleTag(locale)
    if (!tag) return
    const existing = localeRegistry.get(tag) ?? {}
    localeRegistry.set(tag, { ...existing, ...messages })
}

export function getRegisteredLocales(): string[] {
    return [...new Set([...localeRegistry.keys(), ...ZH_TAGS])]
}

/**
 * Resolves the effective language for an editor element autonomously:
 * 1. Explicit `lang` attribute on `<esoboy-editor lang="...">`
 * 2. Nearest ancestor `[lang]` in the DOM (including `<html lang="...">`)
 * 3. Browser language (`navigator.languages` / `navigator.language`)
 * 4. Fallback `'en'`
 */
export function resolveEditorLocale(element?: Element | null): string {
    const fromDom = element?.closest('[lang]')?.getAttribute('lang')?.trim()
    if (fromDom) return fromDom

    if (typeof document !== 'undefined') {
        const docLang = document.documentElement?.getAttribute('lang')?.trim()
        if (docLang) return docLang
    }

    if (typeof navigator !== 'undefined') {
        const browserLang = navigator.languages?.[0] ?? navigator.language
        if (browserLang?.trim()) return browserLang.trim()
    }

    return 'en'
}

function resolveCatalog(locale: string): Record<string, string> {
    const tag = normalizeLocaleTag(locale)
    if (!tag) return DEFAULT_EN

    const exact = localeRegistry.get(tag)
    if (exact) return exact

    const primary = tag.split('-', 1)[0]
    const byPrimary = localeRegistry.get(primary)
    if (byPrimary) return byPrimary

    return DEFAULT_EN
}

export function createTranslator(locale: string, overrides?: Record<string, string>): TranslateFn {
    const catalog = resolveCatalog(locale)
    const messages: Record<string, string> = overrides ? { ...catalog, ...overrides } : catalog

    return (key: string, values?: Replacements): string => {
        const template = messages[key] ?? DEFAULT_EN[key] ?? key
        if (!values) return template
        return template.replace(/:(\w+)/g, (token, name: string) =>
            Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : token,
        )
    }
}
