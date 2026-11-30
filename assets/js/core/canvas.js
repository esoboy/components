const MIME_EXTENSIONS = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/avif': 'avif',
}

export function extensionForMime(type) {
    return MIME_EXTENSIONS[String(type || '').toLowerCase()] ?? 'png'
}

export function normalizeExportOptions(typeOrOptions, quality, defaults = {}) {
    const base = {
        type: String(defaults.type ?? 'image/png'),
        quality: clampQuality(defaults.quality ?? 0.92),
    }

    if (typeof typeOrOptions === 'string' && typeOrOptions !== '') {
        return {
            ...defaults,
            ...base,
            type: typeOrOptions,
            quality: quality !== undefined ? clampQuality(quality) : base.quality,
        }
    }

    if (typeOrOptions && typeof typeOrOptions === 'object') {
        const merged = { ...defaults, ...base, ...typeOrOptions }
        merged.type = String(merged.type || base.type)
        merged.quality = clampQuality(merged.quality)
        return merged
    }

    return { ...defaults, ...base }
}

export function clampQuality(value) {
    const num = Number(value)
    if (!Number.isFinite(num)) return 0.92
    return Math.min(1, Math.max(0, num))
}

export function canvasToDataURL(canvas, type = 'image/png', quality = 0.92) {
    if (!canvas) return null
    return canvas.toDataURL(type, clampQuality(quality))
}

export function canvasToBlob(canvas, type = 'image/png', quality = 0.92) {
    if (!canvas) return Promise.resolve(null)
    return new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob ?? null), type, clampQuality(quality))
    })
}

export async function canvasToFile(canvas, filename, type = 'image/png', quality = 0.92) {
    const blob = await canvasToBlob(canvas, type, quality)
    if (!blob) return null
    const resolvedType = blob.type || type
    const resolvedName =
        typeof filename === 'string' && filename.trim() !== ''
            ? filename.trim()
            : `image.${extensionForMime(resolvedType)}`
    return new File([blob], resolvedName, {
        type: resolvedType,
        lastModified: Date.now(),
    })
}

export function normalizeFileCall(
    filenameOrOptions,
    typeOrOptions,
    quality,
    defaults = {},
    defaultBaseName = 'image',
) {
    let filename = null
    let options

    if (filenameOrOptions && typeof filenameOrOptions === 'object') {
        filename = filenameOrOptions.filename ?? null
        options = normalizeExportOptions(filenameOrOptions, undefined, defaults)
    } else {
        if (typeof filenameOrOptions === 'string' && filenameOrOptions.trim() !== '') {
            filename = filenameOrOptions.trim()
        }
        options = normalizeExportOptions(typeOrOptions, quality, defaults)
    }

    if (!filename) {
        filename = `${defaultBaseName}.${extensionForMime(options.type)}`
    }

    return { filename, options }
}

export function createCanvasExportMethods(defaultBaseName = 'image') {
    return {
        toDataURL(typeOrOptions, quality) {
            const opts = normalizeExportOptions(typeOrOptions, quality, {
                type: this.outputType,
                quality: this.quality,
            })
            const canvas = this.toCanvas(opts)
            return canvasToDataURL(canvas, opts.type, opts.quality)
        },

        toBlob(typeOrOptions, quality) {
            const opts = normalizeExportOptions(typeOrOptions, quality, {
                type: this.outputType,
                quality: this.quality,
            })
            const canvas = this.toCanvas(opts)
            return canvasToBlob(canvas, opts.type, opts.quality)
        },

        toFile(filenameOrOptions, typeOrOptions, quality) {
            const { filename, options } = normalizeFileCall(
                filenameOrOptions,
                typeOrOptions,
                quality,
                {
                    type: this.outputType,
                    quality: this.quality,
                },
                defaultBaseName,
            )
            const canvas = this.toCanvas(options)
            return canvasToFile(canvas, filename, options.type, options.quality)
        },
    }
}

export function observeElementResize(el, callback) {
    if (!el || typeof ResizeObserver === 'undefined') return () => {}
    let disconnected = false
    const observer = new ResizeObserver(() => {
        if (!disconnected) callback()
    })
    observer.observe(el)
    return () => {
        disconnected = true
        observer.disconnect()
    }
}

export function exposeElementApi(el, target, methodNames) {
    if (!el || !target) return () => {}
    const bound = new Map()
    for (const name of methodNames) {
        if (typeof target[name] !== 'function') continue
        const wrapper = (...args) => target[name](...args)
        el[name] = wrapper
        bound.set(name, wrapper)
    }
    return () => {
        for (const [name, wrapper] of bound.entries()) {
            if (el[name] === wrapper) {
                delete el[name]
            }
        }
        bound.clear()
    }
}
