import {
    canvasToBlob,
    canvasToDataURL,
    canvasToFile,
    clampQuality,
    exposeElementApi,
    normalizeExportOptions,
    normalizeFileCall,
} from '../core/canvas.js'

const PUBLIC_API_METHODS = [
    'isEmpty',
    'toCanvas',
    'toDataURL',
    'toBlob',
    'toFile',
    'undo',
    'redo',
    'clear',
    'setStrokeColor',
    'setLineWidth',
]

function midpoint(a, b) {
    return {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        width: (a.width + b.width) / 2,
    }
}

function appendLineDots(ctx, a, b) {
    const dist = Math.hypot(b.x - a.x, b.y - a.y)
    const steps = Math.max(1, Math.ceil(dist * 2))
    for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const x = a.x + (b.x - a.x) * t
        const y = a.y + (b.y - a.y) * t
        const r = Math.max(0.25, (a.width + (b.width - a.width) * t) / 2)
        ctx.moveTo(x + r, y)
        ctx.arc(x, y, r, 0, Math.PI * 2)
    }
}

function appendQuadDots(ctx, a, ctrl, b) {
    const chord = Math.hypot(b.x - a.x, b.y - a.y)
    const controlNet =
        Math.hypot(ctrl.x - a.x, ctrl.y - a.y) + Math.hypot(b.x - ctrl.x, b.y - ctrl.y)
    const approxLen = (chord + controlNet) / 2
    const steps = Math.max(1, Math.ceil(approxLen * 2))
    for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const u = 1 - t
        const x = u * u * a.x + 2 * u * t * ctrl.x + t * t * b.x
        const y = u * u * a.y + 2 * u * t * ctrl.y + t * t * b.y
        const r = Math.max(0.25, (a.width + (b.width - a.width) * t) / 2)
        ctx.moveTo(x + r, y)
        ctx.arc(x, y, r, 0, Math.PI * 2)
    }
}

function drawDot(ctx, pt, color) {
    const r = Math.max(0.25, pt.width / 2)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2)
    ctx.fill()
}

function drawUniformSegment(ctx, a, ctrl, b, width, color) {
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    if (ctrl) {
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, b.x, b.y)
    } else {
        ctx.lineTo(b.x, b.y)
    }
    ctx.stroke()
    ctx.restore()
}

function drawStroke(ctx, stroke, fallbackColor, overrideColor = null) {
    const pts = stroke.points
    if (!pts.length) return

    const color = overrideColor ?? stroke.color ?? fallbackColor
    if (pts.length === 1) {
        drawDot(ctx, pts[0], color)
        return
    }

    if (stroke.uniform) {
        ctx.save()
        ctx.strokeStyle = color
        ctx.lineWidth = pts[0].width
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(pts[0].x, pts[0].y)
        if (pts.length === 2) {
            ctx.lineTo(pts[1].x, pts[1].y)
        } else {
            const firstMid = midpoint(pts[0], pts[1])
            ctx.lineTo(firstMid.x, firstMid.y)
            for (let i = 1; i < pts.length - 1; i++) {
                const nextMid = midpoint(pts[i], pts[i + 1])
                ctx.quadraticCurveTo(pts[i].x, pts[i].y, nextMid.x, nextMid.y)
            }
            ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
        }
        ctx.stroke()
        ctx.restore()
        return
    }

    ctx.fillStyle = color
    ctx.beginPath()
    if (pts.length === 2) {
        appendLineDots(ctx, pts[0], pts[1])
    } else {
        let prevMid = midpoint(pts[0], pts[1])
        appendLineDots(ctx, pts[0], prevMid)
        for (let i = 1; i < pts.length - 1; i++) {
            const nextMid = midpoint(pts[i], pts[i + 1])
            appendQuadDots(ctx, prevMid, pts[i], nextMid)
            prevMid = nextMid
        }
        appendLineDots(ctx, prevMid, pts[pts.length - 1])
    }
    ctx.fill()
}

function computeStrokeBounds(strokes) {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    for (const stroke of strokes) {
        for (const pt of stroke.points) {
            const r = Math.max(0.5, pt.width / 2)
            if (pt.x - r < minX) minX = pt.x - r
            if (pt.y - r < minY) minY = pt.y - r
            if (pt.x + r > maxX) maxX = pt.x + r
            if (pt.y + r > maxY) maxY = pt.y + r
        }
    }

    if (!Number.isFinite(minX)) return null
    return {
        minX,
        minY,
        maxX,
        maxY,
        width: Math.max(1, maxX - minX),
        height: Math.max(1, maxY - minY),
    }
}

function isLightColor(color) {
    if (typeof document === 'undefined' || !color) return false
    const probe = document.createElement('canvas')
    probe.width = 1
    probe.height = 1
    const ctx = probe.getContext('2d')
    if (!ctx) return false
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    if (a === 0) return false
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.72
}

export function uiSignature(config = {}) {
    const baseLineWidth = Math.max(0.5, Number(config.lineWidth ?? 2.5) || 2.5)
    const resolvedMinWidth =
        config.minWidth !== null && config.minWidth !== undefined && config.minWidth !== ''
            ? Math.max(0.25, Number(config.minWidth))
            : Math.max(0.5, Math.round(baseLineWidth * 0.45 * 100) / 100)
    const resolvedMaxWidth =
        config.maxWidth !== null && config.maxWidth !== undefined && config.maxWidth !== ''
            ? Math.max(resolvedMinWidth, Number(config.maxWidth))
            : Math.max(resolvedMinWidth, Math.round(baseLineWidth * 1.35 * 100) / 100)

    return {
        strokeColor:
            typeof config.strokeColor === 'string' && config.strokeColor.trim() !== ''
                ? config.strokeColor.trim()
                : null,
        backgroundColor:
            typeof config.backgroundColor === 'string' && config.backgroundColor.trim() !== ''
                ? config.backgroundColor.trim()
                : null,
        lineWidth: baseLineWidth,
        minWidth: resolvedMinWidth,
        maxWidth: resolvedMaxWidth,
        velocityFilterWeight: Math.min(1, Math.max(0, Number(config.velocityFilterWeight ?? 0.7))),
        minDistance: Math.max(0.5, Number(config.minDistance ?? 2)),
        outputType: String(config.outputType ?? 'image/png'),
        quality: clampQuality(config.quality ?? 0.92),
        trim: Boolean(config.trim ?? false),
        trimPadding: Math.max(0, Number(config.trimPadding ?? 16)),
        disabled: Boolean(config.disabled),
        strokes: [],
        redoStack: [],
        _drawing: false,
        _activePointerId: null,
        _currentStroke: null,
        _lastRawPoint: null,
        _lastVelocity: 0,
        _lastWidth: baseLineWidth,
        _width: 0,
        _height: 0,
        _dpr: 1,
        _resizeObserver: null,
        _unbindApi: null,

        init() {
            this._unbindApi = exposeElementApi(this.$el, this, PUBLIC_API_METHODS)

            this.$nextTick(() => {
                this._syncCanvasSize()
                const canvas = this.$refs.canvas
                if (canvas && typeof ResizeObserver !== 'undefined') {
                    this._resizeObserver = new ResizeObserver(() => {
                        this._syncCanvasSize()
                    })
                    this._resizeObserver.observe(canvas)
                }
            })
        },

        destroy() {
            this._resizeObserver?.disconnect()
            this._resizeObserver = null
            this._unbindApi?.()
            this._unbindApi = null
        },

        get empty() {
            return this.strokes.length === 0
        },

        get canUndo() {
            return this.strokes.length > 0
        },

        get canRedo() {
            return this.redoStack.length > 0
        },

        isEmpty() {
            return this.strokes.length === 0
        },

        setStrokeColor(color) {
            this.strokeColor =
                typeof color === 'string' && color.trim() !== '' ? color.trim() : null
        },

        setLineWidth(width, minWidth = null, maxWidth = null) {
            const next = Math.max(0.5, Number(width) || 2.5)
            this.lineWidth = next
            this.minWidth =
                minWidth !== null && minWidth !== undefined
                    ? Math.max(0.25, Number(minWidth))
                    : Math.max(0.5, Math.round(next * 0.45 * 100) / 100)
            this.maxWidth =
                maxWidth !== null && maxWidth !== undefined
                    ? Math.max(this.minWidth, Number(maxWidth))
                    : Math.max(this.minWidth, Math.round(next * 1.35 * 100) / 100)
        },

        _isDisabled() {
            return this.disabled || this.$el?.hasAttribute('data-disabled')
        },

        _resolvedInkColor() {
            if (this.strokeColor) return this.strokeColor
            const canvas = this.$refs.canvas
            if (canvas && typeof window !== 'undefined') {
                const computed = window.getComputedStyle(canvas).color
                if (computed) return computed
            }
            return '#0f172a'
        },

        _syncCanvasSize() {
            const canvas = this.$refs.canvas
            if (!canvas) return
            const rect = canvas.getBoundingClientRect()
            if (rect.width <= 0 || rect.height <= 0) return

            const dpr = Math.max(1, window.devicePixelRatio || 1)
            const nextW = rect.width
            const nextH = rect.height

            const sizeChanged =
                Math.abs(nextW - this._width) > 0.5 ||
                Math.abs(nextH - this._height) > 0.5 ||
                dpr !== this._dpr

            if (!sizeChanged && canvas.width > 0 && canvas.height > 0) return

            if (
                this._width > 0 &&
                this._height > 0 &&
                (this.strokes.length > 0 || this.redoStack.length > 0)
            ) {
                const scale = Math.min(nextW / this._width, nextH / this._height)
                const dx = (nextW - this._width * scale) / 2
                const dy = (nextH - this._height * scale) / 2
                const rescaleList = (list) => {
                    for (const stroke of list) {
                        for (const pt of stroke.points) {
                            pt.x = pt.x * scale + dx
                            pt.y = pt.y * scale + dy
                            pt.width = Math.max(0.25, pt.width * scale)
                        }
                    }
                }
                rescaleList(this.strokes)
                rescaleList(this.redoStack)
            }

            this._width = nextW
            this._height = nextH
            this._dpr = dpr

            canvas.width = Math.max(1, Math.round(nextW * dpr))
            canvas.height = Math.max(1, Math.round(nextH * dpr))

            const ctx = canvas.getContext('2d')
            if (ctx) {
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            }
            this._redraw()
        },

        _toCanvasPoint(event) {
            const canvas = this.$refs.canvas
            if (!canvas) return null
            const rect = canvas.getBoundingClientRect()
            if (rect.width <= 0 || rect.height <= 0) return null
            const width = this._width || rect.width
            const height = this._height || rect.height
            return {
                x: ((event.clientX - rect.left) / rect.width) * width,
                y: ((event.clientY - rect.top) / rect.height) * height,
                time:
                    typeof event.timeStamp === 'number' && event.timeStamp > 0
                        ? event.timeStamp
                        : Date.now(),
                pressure: typeof event.pressure === 'number' ? event.pressure : 0.5,
                pointerType: event.pointerType || 'mouse',
            }
        },

        _computeWidth(rawPoint, prevPoint) {
            if (Math.abs(this.maxWidth - this.minWidth) < 0.01) {
                return this.minWidth
            }

            const range = this.maxWidth - this.minWidth

            // Real stylus pressure when available
            if (
                rawPoint.pointerType === 'pen' &&
                rawPoint.pressure > 0 &&
                rawPoint.pressure !== 0.5
            ) {
                const target =
                    this.minWidth + range * Math.pow(Math.min(1, rawPoint.pressure), 0.85)
                const blended = this._lastWidth * 0.35 + target * 0.65
                this._lastWidth = Math.min(this.maxWidth, Math.max(this.minWidth, blended))
                return this._lastWidth
            }

            if (!prevPoint) {
                const startWidth = Math.min(
                    this.maxWidth,
                    Math.max(this.minWidth, (this.minWidth + this.maxWidth) / 2),
                )
                this._lastVelocity = 0
                this._lastWidth = startWidth
                return startWidth
            }

            const dt = Math.max(1, rawPoint.time - prevPoint.time)
            const dist = Math.hypot(rawPoint.x - prevPoint.x, rawPoint.y - prevPoint.y)
            const rawVelocity = Math.min(10, dist / dt)
            const velocity =
                this.velocityFilterWeight * rawVelocity +
                (1 - this.velocityFilterWeight) * this._lastVelocity
            this._lastVelocity = velocity

            // Higher speed -> thinner line, slower speed -> fuller line
            const target = Math.max(
                this.minWidth,
                Math.min(this.maxWidth, this.maxWidth / (velocity * 0.9 + 1)),
            )
            const maxStep = Math.max(0.15, range * 0.28)
            const delta = Math.max(-maxStep, Math.min(maxStep, target - this._lastWidth))
            this._lastWidth = Math.min(
                this.maxWidth,
                Math.max(this.minWidth, this._lastWidth + delta),
            )
            return this._lastWidth
        },

        _clearSurface(ctx, width, height, backgroundColor) {
            ctx.save()
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
            ctx.restore()

            if (backgroundColor) {
                ctx.save()
                ctx.fillStyle = backgroundColor
                ctx.fillRect(0, 0, width, height)
                ctx.restore()
            }
        },

        _redraw() {
            const canvas = this.$refs.canvas
            const ctx = canvas?.getContext('2d')
            if (!canvas || !ctx || this._width <= 0 || this._height <= 0) return

            ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0)
            this._clearSurface(ctx, this._width, this._height, this.backgroundColor)

            const fallbackColor = this._resolvedInkColor()
            for (const stroke of this.strokes) {
                drawStroke(ctx, stroke, fallbackColor)
            }
        },

        _drawLatestSegment(stroke) {
            const canvas = this.$refs.canvas
            const ctx = canvas?.getContext('2d')
            if (!ctx) return

            const pts = stroke.points
            const n = pts.length
            const color = stroke.color ?? this._resolvedInkColor()

            if (n === 1) {
                drawDot(ctx, pts[0], color)
                return
            }

            if (n === 2) {
                const m1 = midpoint(pts[0], pts[1])
                if (stroke.uniform) {
                    drawUniformSegment(ctx, pts[0], null, m1, pts[0].width, color)
                } else {
                    ctx.fillStyle = color
                    ctx.beginPath()
                    appendLineDots(ctx, pts[0], m1)
                    ctx.fill()
                }
                return
            }

            const prevMid = midpoint(pts[n - 3], pts[n - 2])
            const ctrl = pts[n - 2]
            const nextMid = midpoint(pts[n - 2], pts[n - 1])

            if (stroke.uniform) {
                drawUniformSegment(ctx, prevMid, ctrl, nextMid, pts[0].width, color)
            } else {
                ctx.fillStyle = color
                ctx.beginPath()
                appendQuadDots(ctx, prevMid, ctrl, nextMid)
                ctx.fill()
            }
        },

        _finishStrokeTail(stroke) {
            const canvas = this.$refs.canvas
            const ctx = canvas?.getContext('2d')
            if (!ctx) return

            const pts = stroke.points
            const n = pts.length
            if (n < 2) return

            const color = stroke.color ?? this._resolvedInkColor()
            const lastMid = midpoint(pts[n - 2], pts[n - 1])
            const lastPt = pts[n - 1]

            if (stroke.uniform) {
                drawUniformSegment(ctx, lastMid, null, lastPt, pts[0].width, color)
            } else {
                ctx.fillStyle = color
                ctx.beginPath()
                appendLineDots(ctx, lastMid, lastPt)
                ctx.fill()
            }
        },

        startDraw(event) {
            if (this._isDisabled()) return
            if (event.isPrimary === false) return
            if (event.pointerType === 'mouse' && event.button !== 0) return

            const canvas = this.$refs.canvas
            if (!canvas) return
            this._syncCanvasSize()

            const raw = this._toCanvasPoint(event)
            if (!raw) return

            event.preventDefault()
            this._drawing = true
            this._activePointerId = event.pointerId ?? null
            this._lastRawPoint = raw
            this.redoStack = []

            const width = this._computeWidth(raw, null)
            const uniform = Math.abs(this.maxWidth - this.minWidth) < 0.01
            const stroke = {
                color: this.strokeColor,
                uniform,
                points: [{ x: raw.x, y: raw.y, width }],
            }
            this._currentStroke = stroke
            this.strokes.push(stroke)

            try {
                if (event.pointerId !== undefined) {
                    canvas.setPointerCapture?.(event.pointerId)
                }
            } catch {
                // ignore synthetic pointer capture errors
            }

            this._drawLatestSegment(stroke)
        },

        onDraw(event) {
            if (!this._drawing || !this._currentStroke) return
            if (
                this._activePointerId !== null &&
                event.pointerId !== undefined &&
                event.pointerId !== this._activePointerId
            ) {
                return
            }

            const coalesced =
                typeof event.getCoalescedEvents === 'function' ? event.getCoalescedEvents() : []
            const samples = coalesced.length > 0 ? coalesced : [event]

            for (const sample of samples) {
                const raw = this._toCanvasPoint(sample)
                if (!raw) continue

                const prev = this._lastRawPoint
                if (prev && Math.hypot(raw.x - prev.x, raw.y - prev.y) < this.minDistance) {
                    continue
                }

                const width = this._computeWidth(raw, prev)
                this._lastRawPoint = raw
                this._currentStroke.points.push({ x: raw.x, y: raw.y, width })
                this._drawLatestSegment(this._currentStroke)
            }
        },

        endDraw(event) {
            if (!this._drawing) return
            if (
                this._activePointerId !== null &&
                event?.pointerId !== undefined &&
                event.pointerId !== this._activePointerId
            ) {
                return
            }

            const stroke = this._currentStroke
            if (stroke && event) {
                const raw = this._toCanvasPoint(event)
                const prev = this._lastRawPoint
                if (raw && prev && Math.hypot(raw.x - prev.x, raw.y - prev.y) > 0.5) {
                    const width = this._computeWidth(raw, prev)
                    stroke.points.push({ x: raw.x, y: raw.y, width })
                    this._drawLatestSegment(stroke)
                }
                this._finishStrokeTail(stroke)
            }

            this._drawing = false
            this._currentStroke = null
            this._lastRawPoint = null

            try {
                if (event?.pointerId !== undefined) {
                    this.$refs.canvas?.releasePointerCapture?.(event.pointerId)
                }
            } catch {
                // ignore synthetic pointer capture errors
            }
            this._activePointerId = null
        },

        onKeydown(event) {
            if (this._isDisabled()) return
            const mod = event.ctrlKey || event.metaKey
            if (!mod) return
            const key = event.key.toLowerCase()
            if (key === 'z' && !event.shiftKey) {
                event.preventDefault()
                this.undo()
            } else if ((key === 'z' && event.shiftKey) || key === 'y') {
                event.preventDefault()
                this.redo()
            }
        },

        undo() {
            if (!this.strokes.length) return
            const popped = this.strokes.pop()
            if (popped) this.redoStack.push(popped)
            this._redraw()
        },

        redo() {
            if (!this.redoStack.length) return
            const restored = this.redoStack.pop()
            if (restored) this.strokes.push(restored)
            this._redraw()
        },

        clear() {
            this.strokes = []
            this.redoStack = []
            this._drawing = false
            this._currentStroke = null
            this._lastRawPoint = null
            this._activePointerId = null
            this._redraw()
        },

        toCanvas(options = {}) {
            if (this.isEmpty()) return null
            this._syncCanvasSize()
            if (this._width <= 0 || this._height <= 0) return null

            const mimeType = String(options.type || this.outputType || 'image/png')
            const isJpeg = mimeType === 'image/jpeg'
            const bgColor =
                options.backgroundColor !== undefined
                    ? options.backgroundColor
                    : (this.backgroundColor ?? (isJpeg ? '#ffffff' : null))

            const trim = options.trim !== undefined ? Boolean(options.trim) : this.trim
            const padding =
                options.padding !== undefined
                    ? Math.max(0, Number(options.padding))
                    : this.trimPadding
            const pixelRatio = Math.max(
                1,
                Number(options.pixelRatio ?? this._dpr ?? (window.devicePixelRatio || 1)),
            )

            let srcX = 0
            let srcY = 0
            let srcW = this._width
            let srcH = this._height

            if (trim) {
                const bounds = computeStrokeBounds(this.strokes)
                if (!bounds) return null
                const clampedMinX = Math.max(0, Math.min(this._width, bounds.minX))
                const clampedMinY = Math.max(0, Math.min(this._height, bounds.minY))
                const clampedMaxX = Math.max(0, Math.min(this._width, bounds.maxX))
                const clampedMaxY = Math.max(0, Math.min(this._height, bounds.maxY))
                const visibleW = clampedMaxX - clampedMinX
                const visibleH = clampedMaxY - clampedMinY
                if (visibleW > 0 && visibleH > 0) {
                    srcX = clampedMinX - padding
                    srcY = clampedMinY - padding
                    srcW = visibleW + padding * 2
                    srcH = visibleH + padding * 2
                } else {
                    srcX = bounds.minX - padding
                    srcY = bounds.minY - padding
                    srcW = bounds.width + padding * 2
                    srcH = bounds.height + padding * 2
                }
            }

            let outW = Math.max(1, Math.round(srcW * pixelRatio))
            let outH = Math.max(1, Math.round(srcH * pixelRatio))
            let scaleX = outW / srcW
            let scaleY = outH / srcH

            const reqW = Number(options.width)
            const reqH = Number(options.height)
            if (Number.isFinite(reqW) && reqW > 0 && Number.isFinite(reqH) && reqH > 0) {
                outW = Math.round(reqW)
                outH = Math.round(reqH)
                const fit = Math.min(outW / srcW, outH / srcH)
                scaleX = fit
                scaleY = fit
            } else if (Number.isFinite(reqW) && reqW > 0) {
                outW = Math.round(reqW)
                outH = Math.max(1, Math.round((reqW / srcW) * srcH))
                scaleX = outW / srcW
                scaleY = outH / srcH
            } else if (Number.isFinite(reqH) && reqH > 0) {
                outH = Math.round(reqH)
                outW = Math.max(1, Math.round((reqH / srcH) * srcW))
                scaleX = outW / srcW
                scaleY = outH / srcH
            }

            const exportCanvas = document.createElement('canvas')
            exportCanvas.width = outW
            exportCanvas.height = outH
            const ctx = exportCanvas.getContext('2d')
            if (!ctx) return null

            if (bgColor) {
                ctx.fillStyle = bgColor
                ctx.fillRect(0, 0, outW, outH)
            }

            const offsetX = (outW - srcW * scaleX) / 2
            const offsetY = (outH - srcH * scaleY) / 2
            ctx.save()
            ctx.translate(offsetX, offsetY)
            ctx.scale(scaleX, scaleY)
            ctx.translate(-srcX, -srcY)

            let fallbackColor = this._resolvedInkColor()
            if (
                !options.strokeColor &&
                !this.strokeColor &&
                bgColor &&
                isLightColor(bgColor) &&
                isLightColor(fallbackColor)
            ) {
                fallbackColor = '#0f172a'
            }

            const overrideColor =
                typeof options.strokeColor === 'string' && options.strokeColor.trim() !== ''
                    ? options.strokeColor.trim()
                    : null

            for (const stroke of this.strokes) {
                drawStroke(ctx, stroke, fallbackColor, overrideColor)
            }
            ctx.restore()

            return exportCanvas
        },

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
                'signature',
            )
            const canvas = this.toCanvas(options)
            return canvasToFile(canvas, filename, options.type, options.quality)
        },
    }
}
