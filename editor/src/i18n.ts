import english from './locales/en.json'
import chinese from './locales/zh-CN.json'

export type MessageKey = keyof typeof english
export type LocaleMessages = Partial<Record<MessageKey, string>> & Record<string, string>
export type Replacements = Record<string, string | number>
export type TranslateFn = (key: string, values?: Replacements) => string

const DEFAULT_EN: Record<string, string> = english
const DEFAULT_ZH: Record<string, string> = chinese

const localeRegistry = new Map<string, Record<string, string>>([
    ['en', DEFAULT_EN],
    ['zh', DEFAULT_ZH],
    ['zh-cn', DEFAULT_ZH],
    ['zh-hans', DEFAULT_ZH],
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
    const existing = localeRegistry.get(tag) ?? {}
    localeRegistry.set(tag, { ...existing, ...messages })
}

export function getRegisteredLocales(): string[] {
    return [...localeRegistry.keys()]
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
