import arabic from './locales/ar.json'
import bengali from './locales/bn.json'
import german from './locales/de.json'
import english from './locales/en.json'
import spanish from './locales/es.json'
import french from './locales/fr.json'
import hindi from './locales/hi.json'
import indonesian from './locales/id.json'
import italian from './locales/it.json'
import japanese from './locales/ja.json'
import korean from './locales/ko.json'
import malay from './locales/ms.json'
import russian from './locales/ru.json'
import vietnamese from './locales/vi.json'
import chinese from './locales/zh-CN.json'
import traditionalChinese from './locales/zh-TW.json'

export type MessageKey = keyof typeof english
export type LocaleMessages = Partial<Record<MessageKey, string>> & Record<string, string>
export type Replacements = Record<string, string | number>
export type TranslateFn = (key: string, values?: Replacements) => string

const DEFAULT_EN: Record<string, string> = english
const DEFAULT_ZH: Record<string, string> = chinese

const localeRegistry = new Map<string, Record<string, string>>([
    ['ar', arabic],
    ['bn', bengali],
    ['de', german],
    ['en', DEFAULT_EN],
    ['es', spanish],
    ['fr', french],
    ['hi', hindi],
    ['id', indonesian],
    ['it', italian],
    ['ja', japanese],
    ['ko', korean],
    ['ms', malay],
    ['ru', russian],
    ['vi', vietnamese],
    ['zh', DEFAULT_ZH],
    ['zh-cn', DEFAULT_ZH],
    ['zh-hans', DEFAULT_ZH],
    ['zh-tw', traditionalChinese],
    ['zh-hant', traditionalChinese],
    ['cn', DEFAULT_ZH],
])

function normalizeLocaleTag(locale: string): string {
    return locale.trim().toLowerCase().replace(/_/g, '-')
}

/**
 * Register or extend an editor-internal locale dictionary (e.g. `ja`, `fr`, `zh-TW`).
 */
export function registerLocale(locale: string, messages: LocaleMessages): void {
    const tag = normalizeLocaleTag(locale)
    if (!tag) return
    localeRegistry.set(tag, { ...resolveCatalog(tag), ...messages })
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
    // Preserve the script when a regional tag such as zh-Hant-TW has no exact match.
    let tag = normalizeLocaleTag(locale)
    while (tag) {
        const catalog = localeRegistry.get(tag)
        if (catalog) return catalog
        const separator = tag.lastIndexOf('-')
        if (separator === -1) break
        tag = tag.slice(0, separator)
    }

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
