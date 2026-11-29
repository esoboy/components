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
    'getCropData',
    'loadImage',
    'clear',
    'zoomIn',
    'zoomOut',
    'zoomTo',
    'rotateLeft',
    'rotateRight',
    'rotateTo',
    'flipHorizontal',
    'flipVertical',
    'setAspectRatio',
    'reset',
]

function clamp(value, min, max) {
    if (max < min) return min
    return Math.min(max, Math.max(min, value))
}

function parseAspectRatio(value) {
    if (typeof value === 'number') {
        return Number.isFinite(value) && value > 0 ? value : 0
    }
    if (typeof value === 'string') {
        const trimmed = value.trim()
        if (!trimmed) return 0
        const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*[/:]\s*(\d+(?:\.\d+)?)$/)
        if (match) {
            const num = Number(match[1])
            const den = Number(match[2])
            if (Number.isFinite(num) && Number.isFinite(den) && num > 0 && den > 0) {
                return num / den
            }
        }
        const parsed = Number(trimmed)
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
    }
    return 0
}

function normalizePositiveInt(value) {
    const num = Number(value)
    return Number.isFinite(num) && num > 0 ? Math.round(num) : null
}

function isOrthogonalAngle(deg) {
    const norm = ((deg % 360) + 360) % 360
    return Math.abs(norm % 90) < 1e-6 || Math.abs((norm % 90) - 90) < 1e-6
}

function isSwappedAngle(deg) {
    const norm = ((deg % 180) + 180) % 180
    return Math.abs(norm - 90) < 1e-6
}

function shouldSetCrossOrigin(url) {
    return typeof url === 'string' && !/^(data:|blob:)/i.test(url.trim())
}

export function uiCropper(config = {}) {
    return {
        src: String(config.src ?? ''),
        aspectRatio: parseAspectRatio(config.aspectRatio ?? 0),
        shape: config.shape === 'circle' ? 'circle' : 'rect',
        outputType: String(config.outputType ?? 'image/png'),
        quality: clampQuality(config.quality ?? 0.92),
        outputWidth: normalizePositiveInt(config.outputWidth),
        outputHeight: normalizePositiveInt(config.outputHeight),
        maxOutputWidth: normalizePositiveInt(config.maxOutputWidth),
        maxOutputHeight: normalizePositiveInt(config.maxOutputHeight),
        backgroundColor:
            typeof config.backgroundColor === 'string' && config.backgroundColor.trim() !== ''
                ? config.backgroundColor.trim()
                : null,
        minCropSize: Math.max(16, Number(config.minCropSize ?? 32) || 32),
        maxScale: Math.max(1, Number(config.maxScale ?? 8) || 8),
        constrain: config.constrain !== undefined ? Boolean(config.constrain) : true,
        showGrid: config.showGrid !== undefined ? Boolean(config.showGrid) : true,
        disabled: Boolean(config.disabled),

        loaded: false,
        loading: false,
        error: false,
        interacting: false,
        scale: 1,
        rotation: 0,
        flipX: 1,
        flipY: 1,
        offsetX: 0,
        offsetY: 0,
        crop: { x: 0, y: 0, width: 0, height: 0 },

        _img: null,
        _naturalW: 0,
        _naturalH: 0,
        _stageW: 0,
        _stageH: 0,
        _dpr: 1,
        _baseScale: 1,
        _objectUrl: null,
        _loadToken: 0,
        _interaction: null,
        _pointers: null,
        _pinch: null,
        _resizeObserver: null,
        _unbindApi: null,

        init() {
            this._pointers = new Map()
            this._unbindApi = exposeElementApi(this.$el, this, PUBLIC_API_METHODS)

            this.$nextTick(() => {
                this._syncStageSize(false)
                const stage = this.$refs.stage
                if (stage && typeof ResizeObserver !== 'undefined') {
                    this._resizeObserver = new ResizeObserver(() => {
                        this._syncStageSize(true)
                    })
                    this._resizeObserver.observe(stage)
                }
                if (this.src) {
                    this.loadImage(this.src)
                }
            })

            this.$watch('src', (next) => {
                if (next) {
                    this.loadImage(next)
                } else {
                    this.clear()
                }
            })
        },

        destroy() {
            this._loadToken += 1
            this._resizeObserver?.disconnect()
            this._resizeObserver = null
            this._revokeObjectUrl()
            this._pointers?.clear()
            this._unbindApi?.()
            this._unbindApi = null
        },

        get empty() {
            return !this.loaded
        },

        get effectiveAspectRatio() {
            if (this.shape === 'circle') {
                return this.aspectRatio > 0 ? this.aspectRatio : 1
            }
            return this.aspectRatio > 0 ? this.aspectRatio : 0
        },

        get cropBoxStyle() {
            if (!this.loaded || this.crop.width <= 0 || this.crop.height <= 0) {
                return 'display: none;'
            }
            return `left: ${this.crop.x}px; top: ${this.crop.y}px; width: ${this.crop.width}px; height: ${this.crop.height}px;`
        },

        isEmpty() {
            return !this.loaded || !this._img
        },

        _isDisabled() {
            return this.disabled || this.$el?.hasAttribute('data-disabled')
        },

        _revokeObjectUrl() {
            if (this._objectUrl) {
                try {
                    URL.revokeObjectURL(this._objectUrl)
                } catch {
                    // ignore revoke failures
                }
                this._objectUrl = null
            }
        },

        openFilePicker() {
            if (this._isDisabled()) return
            this.$refs.fileInput?.click()
        },

        onFileChange(event) {
            const input = event.target
            const file = input?.files?.[0]
            if (!file) return
            this.loadImage(file)
            if (input) input.value = ''
        },

        loadImage(source) {
            if (!source) {
                this.clear()
                return Promise.resolve(false)
            }

            let url = ''
            let createdObjectUrl = null

            if (typeof Blob !== 'undefined' && source instanceof Blob) {
                createdObjectUrl = URL.createObjectURL(source)
                url = createdObjectUrl
            } else if (typeof source === 'string' && source.trim() !== '') {
                url = source.trim()
            } else {
                return Promise.resolve(false)
            }

            this._revokeObjectUrl()
            if (createdObjectUrl) {
                this._objectUrl = createdObjectUrl
            }

            const token = ++this._loadToken
            this.loading = true
            this.error = false

            return new Promise((resolve) => {
                const img = new Image()
                if (shouldSetCrossOrigin(url)) {
                    img.crossOrigin = 'anonymous'
                }

                img.onload = () => {
                    if (token !== this._loadToken) {
                        resolve(false)
                        return
                    }
                    const natW = img.naturalWidth || img.width
                    const natH = img.naturalHeight || img.height
                    if (!natW || !natH) {
                        this.loading = false
                        this.loaded = false
                        this.error = true
                        this._img = null
                        resolve(false)
                        return
                    }
                    this._img = img
                    this._naturalW = natW
                    this._naturalH = natH
                    this.loading = false
                    this.loaded = true
                    this.error = false
                    this._syncStageSize(false)
                    this.reset()
                    resolve(true)
                }

                img.onerror = () => {
                    if (token !== this._loadToken) {
                        resolve(false)
                        return
                    }
                    this.loading = false
                    this.loaded = false
                    this.error = true
                    this._img = null
                    this._naturalW = 0
                    this._naturalH = 0
                    this.draw()
                    resolve(false)
                }

                img.src = url
            })
        },

        clear() {
            this._loadToken += 1
            this._revokeObjectUrl()
            this._img = null
            this._naturalW = 0
            this._naturalH = 0
            this.loaded = false
            this.loading = false
            this.error = false
            this.scale = 1
            this.rotation = 0
            this.flipX = 1
            this.flipY = 1
            this.offsetX = 0
            this.offsetY = 0
            this.crop = { x: 0, y: 0, width: 0, height: 0 }
            this.draw()
        },

        _rotatedNaturalSize() {
            const rad = (this.rotation * Math.PI) / 180
            const cos = Math.abs(Math.cos(rad))
            const sin = Math.abs(Math.sin(rad))
            return {
                width: this._naturalW * cos + this._naturalH * sin,
                height: this._naturalW * sin + this._naturalH * cos,
            }
        },

        _computeBaseScale(stageW = this._stageW, stageH = this._stageH) {
            if (!this._naturalW || !this._naturalH || stageW <= 0 || stageH <= 0) return 1
            const pad = Math.min(16, Math.floor(Math.min(stageW, stageH) * 0.08))
            const availW = Math.max(1, stageW - pad * 2)
            const availH = Math.max(1, stageH - pad * 2)
            const { width: rotW, height: rotH } = this._rotatedNaturalSize()
            if (rotW <= 0 || rotH <= 0) return 1
            return Math.min(availW / rotW, availH / rotH)
        },

        _effectiveScale() {
            return this._baseScale * this.scale
        },

        _minScale() {
            return this.constrain ? 1 : 0.25
        },

        _syncStageSize(preserveState = true) {
            const stage = this.$refs.stage
            const canvas = this.$refs.canvas
            if (!stage || !canvas) return

            const rect = stage.getBoundingClientRect()
            if (rect.width <= 0 || rect.height <= 0) return

            const dpr = Math.max(1, window.devicePixelRatio || 1)
            const nextW = rect.width
            const nextH = rect.height

            const changed =
                Math.abs(nextW - this._stageW) > 0.5 ||
                Math.abs(nextH - this._stageH) > 0.5 ||
                dpr !== this._dpr

            if (!changed && canvas.width > 0 && canvas.height > 0) return

            const prevW = this._stageW
            const prevH = this._stageH
            const prevBase = this._baseScale

            this._stageW = nextW
            this._stageH = nextH
            this._dpr = dpr

            canvas.width = Math.max(1, Math.round(nextW * dpr))
            canvas.height = Math.max(1, Math.round(nextH * dpr))

            if (this.loaded && this._img) {
                const nextBase = this._computeBaseScale(nextW, nextH)
                this._baseScale = nextBase

                if (
                    preserveState &&
                    prevW > 0 &&
                    prevH > 0 &&
                    prevBase > 0 &&
                    this.crop.width > 0
                ) {
                    const ratio = nextBase / prevBase
                    this.offsetX *= ratio
                    this.offsetY *= ratio

                    const oldCx = this.crop.x + this.crop.width / 2
                    const oldCy = this.crop.y + this.crop.height / 2
                    const newW = this.crop.width * ratio
                    const newH = this.crop.height * ratio
                    const newCx = nextW / 2 + (oldCx - prevW / 2) * ratio
                    const newCy = nextH / 2 + (oldCy - prevH / 2) * ratio

                    this.crop = {
                        x: newCx - newW / 2,
                        y: newCy - newH / 2,
                        width: newW,
                        height: newH,
                    }
                    this._clampState('offset')
                } else {
                    this._initCropBox()
                }
            }

            this.draw()
        },

        _imageAxisBounds() {
            const eff = this._effectiveScale()
            const cx = this._stageW / 2 + this.offsetX
            const cy = this._stageH / 2 + this.offsetY
            const swapped = isSwappedAngle(this.rotation)
            const imgW = (swapped ? this._naturalH : this._naturalW) * eff
            const imgH = (swapped ? this._naturalW : this._naturalH) * eff
            return {
                left: cx - imgW / 2,
                top: cy - imgH / 2,
                right: cx + imgW / 2,
                bottom: cy + imgH / 2,
                width: imgW,
                height: imgH,
            }
        },

        _getStageAndImageBounds() {
            const stageBounds = {
                left: 0,
                top: 0,
                right: this._stageW,
                bottom: this._stageH,
            }
            if (!this.constrain || !this._img || !isOrthogonalAngle(this.rotation)) {
                return stageBounds
            }
            const img = this._imageAxisBounds()
            return {
                left: Math.max(stageBounds.left, img.left),
                top: Math.max(stageBounds.top, img.top),
                right: Math.min(stageBounds.right, img.right),
                bottom: Math.min(stageBounds.bottom, img.bottom),
            }
        },

        _fitSizeInRotatedImage(w, h) {
            if (!this.constrain || !this._img) {
                return { width: w, height: h }
            }
            const eff = this._effectiveScale()
            const rad = (this.rotation * Math.PI) / 180
            const c = Math.abs(Math.cos(rad))
            const s = Math.abs(Math.sin(rad))
            const halfW = (this._naturalW * eff) / 2
            const halfH = (this._naturalH * eff) / 2

            const hw = w / 2
            const hh = h / 2
            const reqW = hw * c + hh * s
            const reqH = hw * s + hh * c

            let scaleDown = 1
            if (reqW > halfW && reqW > 0) scaleDown = Math.min(scaleDown, halfW / reqW)
            if (reqH > halfH && reqH > 0) scaleDown = Math.min(scaleDown, halfH / reqH)

            if (scaleDown < 1) {
                return {
                    width: Math.max(1, w * scaleDown),
                    height: Math.max(1, h * scaleDown),
                }
            }
            return { width: w, height: h }
        },

        _initCropBox() {
            if (!this._img || this._stageW <= 0 || this._stageH <= 0) return

            this._baseScale = this._computeBaseScale()
            const eff = this._effectiveScale()
            const rad = (this.rotation * Math.PI) / 180
            const c = Math.abs(Math.cos(rad))
            const s = Math.abs(Math.sin(rad))
            const fullW = this._naturalW * eff
            const fullH = this._naturalH * eff

            const ratio = this.effectiveAspectRatio
            let boxW
            let boxH

            if (ratio > 0) {
                // Largest box with aspect ratio `ratio` that fits inside both stage and rotated image
                const maxWStage = Math.min(this._stageW, this._stageH * ratio)
                const denomW = c + s / ratio
                const denomH = s + c / ratio
                const maxWImg = Math.min(fullW / denomW, fullH / denomH)
                const maxW = this.constrain ? Math.min(maxWStage, maxWImg) : maxWStage
                boxW = maxW * 0.85
                boxH = boxW / ratio
            } else {
                const { width: rotW, height: rotH } = this._rotatedNaturalSize()
                let availW = Math.min(this._stageW, rotW * eff)
                let availH = Math.min(this._stageH, rotH * eff)
                const fitted = this._fitSizeInRotatedImage(availW, availH)
                boxW = fitted.width * 0.85
                boxH = fitted.height * 0.85
            }

            const minW = Math.min(this.minCropSize, this._stageW)
            const minH = Math.min(this.minCropSize, this._stageH)
            if (ratio > 0) {
                const minRatioW = Math.max(minW, minH * ratio)
                if (boxW < minRatioW) {
                    const fitted = this._fitSizeInRotatedImage(minRatioW, minRatioW / ratio)
                    boxW = fitted.width
                    boxH = fitted.height
                }
            } else {
                boxW = Math.max(Math.min(minW, fullW), boxW)
                boxH = Math.max(Math.min(minH, fullH), boxH)
            }

            this.crop = {
                x: (this._stageW - boxW) / 2,
                y: (this._stageH - boxH) / 2,
                width: boxW,
                height: boxH,
            }
            this._clampState('offset')
        },

        _clampState(priority = 'offset') {
            if (!this._img || this._stageW <= 0 || this._stageH <= 0) return

            const ratio = this.effectiveAspectRatio
            let { x, y, width, height } = this.crop
            const boxCx = x + width / 2
            const boxCy = y + height / 2

            // 1. Keep crop size within stage
            if (width > this._stageW || height > this._stageH) {
                if (ratio > 0) {
                    const maxW = Math.min(this._stageW, this._stageH * ratio)
                    width = maxW
                    height = maxW / ratio
                } else {
                    width = Math.min(width, this._stageW)
                    height = Math.min(height, this._stageH)
                }
            }

            // 2. When constrained, keep crop size feasible inside the (possibly rotated) image
            if (this.constrain) {
                const fitted = this._fitSizeInRotatedImage(width, height)
                width = fitted.width
                height = fitted.height
            }

            // Recenter around previous box center and keep inside stage
            x = clamp(boxCx - width / 2, 0, Math.max(0, this._stageW - width))
            y = clamp(boxCy - height / 2, 0, Math.max(0, this._stageH - height))

            if (!this.constrain) {
                this.crop = { x, y, width, height }
                return
            }

            // 3. Enforce all 4 crop corners lie inside the rotated image
            const eff = this._effectiveScale()
            const rad = (this.rotation * Math.PI) / 180
            const cos = Math.cos(rad)
            const sin = Math.sin(rad)
            const absCos = Math.abs(cos)
            const absSin = Math.abs(sin)
            const halfW = (this._naturalW * eff) / 2
            const halfH = (this._naturalH * eff) / 2
            const hw = width / 2
            const hh = height / 2

            const maxRx = Math.max(0, halfW - (hw * absCos + hh * absSin))
            const maxRy = Math.max(0, halfH - (hw * absSin + hh * absCos))

            const cx = this._stageW / 2 + this.offsetX
            const cy = this._stageH / 2 + this.offsetY
            const bcx = x + hw
            const bcy = y + hh

            // Vector from image center to box center, rotated into unrotated image local frame (-rad)
            const dx = bcx - cx
            const dy = bcy - cy
            const rx = dx * cos + dy * sin
            const ry = -dx * sin + dy * cos

            const clampedRx = clamp(rx, -maxRx, maxRx)
            const clampedRy = clamp(ry, -maxRy, maxRy)

            // Rotate clamped delta back into stage frame (+rad)
            const clampedDx = clampedRx * cos - clampedRy * sin
            const clampedDy = clampedRx * sin + clampedRy * cos

            if (priority === 'crop') {
                const nextBcx = clamp(cx + clampedDx, hw, Math.max(hw, this._stageW - hw))
                const nextBcy = clamp(cy + clampedDy, hh, Math.max(hh, this._stageH - hh))
                x = nextBcx - hw
                y = nextBcy - hh
            } else {
                const nextCx = bcx - clampedDx
                const nextCy = bcy - clampedDy
                this.offsetX = nextCx - this._stageW / 2
                this.offsetY = nextCy - this._stageH / 2
            }

            this.crop = { x, y, width, height }
        },

        draw() {
            const canvas = this.$refs.canvas
            if (!canvas) return
            const ctx = canvas.getContext('2d')
            if (!ctx) return

            ctx.save()
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            ctx.restore()

            if (!this._img || !this.loaded || this._stageW <= 0 || this._stageH <= 0) return

            const dpr = this._dpr
            const eff = this._effectiveScale()
            const cx = this._stageW / 2 + this.offsetX
            const cy = this._stageH / 2 + this.offsetY
            const rad = (this.rotation * Math.PI) / 180

            ctx.save()
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

            // Draw transformed source image
            ctx.save()
            ctx.imageSmoothingEnabled = true
            ctx.imageSmoothingQuality = 'high'
            ctx.translate(cx, cy)
            ctx.rotate(rad)
            ctx.scale(eff * this.flipX, eff * this.flipY)
            ctx.drawImage(
                this._img,
                -this._naturalW / 2,
                -this._naturalH / 2,
                this._naturalW,
                this._naturalH,
            )
            ctx.restore()

            // Draw dimmed mask strictly outside the crop region
            if (this.crop.width > 0 && this.crop.height > 0) {
                ctx.save()
                ctx.fillStyle = 'rgba(0, 0, 0, 0.52)'
                ctx.beginPath()
                ctx.rect(0, 0, this._stageW, this._stageH)
                if (this.shape === 'circle') {
                    ctx.ellipse(
                        this.crop.x + this.crop.width / 2,
                        this.crop.y + this.crop.height / 2,
                        this.crop.width / 2,
                        this.crop.height / 2,
                        0,
                        0,
                        Math.PI * 2,
                    )
                } else {
                    ctx.rect(this.crop.x, this.crop.y, this.crop.width, this.crop.height)
                }
                ctx.fill('evenodd')
                ctx.restore()
            }

            ctx.restore()
        },

        _stagePoint(event) {
            const stage = this.$refs.stage
            if (!stage) return { x: 0, y: 0 }
            const rect = stage.getBoundingClientRect()
            return {
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
            }
        },

        onStagePointerDown(event) {
            if (!this.loaded || this._isDisabled()) return
            if (event.pointerType === 'mouse' && event.button !== 0) return

            const stage = this.$refs.stage
            if (!stage) return

            this._syncStageSize(true)
            const pt = this._stagePoint(event)
            this._pointers.set(event.pointerId, pt)

            try {
                stage.setPointerCapture?.(event.pointerId)
            } catch {
                // ignore synthetic pointer capture errors
            }

            // Two-finger pinch zoom
            if (this._pointers.size === 2) {
                const [p1, p2] = [...this._pointers.values()]
                const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y)
                if (dist > 4) {
                    this._interaction = null
                    this._pinch = {
                        dist,
                        scale: this.scale,
                        midX: (p1.x + p2.x) / 2,
                        midY: (p1.y + p2.y) / 2,
                    }
                    this.interacting = true
                }
                return
            }

            if (this._pointers.size > 2) return

            event.preventDefault()

            const target = event.target instanceof Element ? event.target : null
            const handleEl = target?.closest('[data-handle]')
            const boxEl = target?.closest('[data-slot="cropper-box"]')

            let mode = 'pan'
            let dir = null
            if (handleEl) {
                mode = 'resize'
                dir = handleEl.getAttribute('data-handle')
            } else if (boxEl) {
                mode = 'move'
            }

            this.interacting = true
            this._interaction = {
                mode,
                dir,
                pointerId: event.pointerId,
                startX: pt.x,
                startY: pt.y,
                startOffsetX: this.offsetX,
                startOffsetY: this.offsetY,
                startCrop: { ...this.crop },
            }
        },

        onStagePointerMove(event) {
            if (!this.loaded || this._isDisabled()) return

            const pt = this._stagePoint(event)
            if (this._pointers.has(event.pointerId)) {
                this._pointers.set(event.pointerId, pt)
            }

            // Pinch-to-zoom
            if (this._pinch && this._pointers.size === 2) {
                const [p1, p2] = [...this._pointers.values()]
                const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y)
                if (dist > 4 && this._pinch.dist > 4) {
                    const nextScale = this._pinch.scale * (dist / this._pinch.dist)
                    const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }
                    this.zoomTo(nextScale, mid)
                }
                return
            }

            const act = this._interaction
            if (!act || act.pointerId !== event.pointerId) return

            const dx = pt.x - act.startX
            const dy = pt.y - act.startY

            if (act.mode === 'pan') {
                this.offsetX = act.startOffsetX + dx
                this.offsetY = act.startOffsetY + dy
                this._clampState('offset')
                this.draw()
                return
            }

            if (act.mode === 'move') {
                const bounds = this._getStageAndImageBounds()
                const maxX = Math.max(bounds.left, bounds.right - act.startCrop.width)
                const maxY = Math.max(bounds.top, bounds.bottom - act.startCrop.height)
                this.crop = {
                    x: clamp(act.startCrop.x + dx, bounds.left, maxX),
                    y: clamp(act.startCrop.y + dy, bounds.top, maxY),
                    width: act.startCrop.width,
                    height: act.startCrop.height,
                }
                if (this.constrain && !isOrthogonalAngle(this.rotation)) {
                    this._clampState('crop')
                }
                this.draw()
                return
            }

            if (act.mode === 'resize' && act.dir) {
                this._resizeCrop(act.startCrop, act.dir, dx, dy)
                this.draw()
            }
        },

        onStagePointerUp(event) {
            this._pointers.delete(event.pointerId)
            try {
                this.$refs.stage?.releasePointerCapture?.(event.pointerId)
            } catch {
                // ignore synthetic pointer capture errors
            }

            if (this._pointers.size < 2) {
                this._pinch = null
            }
            if (this._interaction?.pointerId === event.pointerId) {
                this._interaction = null
            }
            if (!this._interaction && !this._pinch) {
                this.interacting = false
            }
        },

        _resizeCrop(start, dir, dx, dy) {
            const bounds = this._getStageAndImageBounds()
            const boundsW = Math.max(1, bounds.right - bounds.left)
            const boundsH = Math.max(1, bounds.bottom - bounds.top)
            const minSize = Math.min(this.minCropSize, boundsW, boundsH)
            const ratio = this.effectiveAspectRatio

            if (ratio <= 0) {
                let left = start.x
                let right = start.x + start.width
                let top = start.y
                let bottom = start.y + start.height

                if (dir.includes('w')) {
                    left = clamp(start.x + dx, bounds.left, right - minSize)
                }
                if (dir.includes('e')) {
                    right = clamp(start.x + start.width + dx, left + minSize, bounds.right)
                }
                if (dir.includes('n')) {
                    top = clamp(start.y + dy, bounds.top, bottom - minSize)
                }
                if (dir.includes('s')) {
                    bottom = clamp(start.y + start.height + dy, top + minSize, bounds.bottom)
                }

                this.crop = {
                    x: left,
                    y: top,
                    width: Math.max(1, right - left),
                    height: Math.max(1, bottom - top),
                }
                if (this.constrain && !isOrthogonalAngle(this.rotation)) {
                    this._clampState('crop')
                }
                return
            }

            // Locked aspect ratio resizing
            const minW = Math.min(Math.max(minSize, minSize * ratio), boundsW, boundsH * ratio)
            let x = start.x
            let y = start.y
            let width = start.width
            let height = start.height

            const isCorner = dir.length === 2
            if (isCorner) {
                const sx = dir.includes('e') ? 1 : -1
                const sy = dir.includes('s') ? 1 : -1
                const anchorX = sx > 0 ? start.x : start.x + start.width
                const anchorY = sy > 0 ? start.y : start.y + start.height

                const maxWx = sx > 0 ? bounds.right - anchorX : anchorX - bounds.left
                const maxHy = sy > 0 ? bounds.bottom - anchorY : anchorY - bounds.top
                const maxW = Math.max(minW, Math.min(maxWx, maxHy * ratio))

                const rawW = start.width + sx * dx
                const rawH = start.height + sy * dy
                const desiredW = Math.abs(dx) >= Math.abs(dy) * ratio ? rawW : rawH * ratio

                width = clamp(desiredW, minW, maxW)
                height = width / ratio
                x = sx > 0 ? anchorX : anchorX - width
                y = sy > 0 ? anchorY : anchorY - height
            } else if (dir === 'e' || dir === 'w') {
                const sx = dir === 'e' ? 1 : -1
                const anchorX = sx > 0 ? start.x : start.x + start.width
                const centerY = start.y + start.height / 2

                const maxWx = sx > 0 ? bounds.right - anchorX : anchorX - bounds.left
                const maxHy = 2 * Math.min(centerY - bounds.top, bounds.bottom - centerY)
                const maxW = Math.max(minW, Math.min(maxWx, maxHy * ratio))

                width = clamp(start.width + sx * dx, minW, maxW)
                height = width / ratio
                x = sx > 0 ? anchorX : anchorX - width
                y = centerY - height / 2
            } else if (dir === 'n' || dir === 's') {
                const sy = dir === 's' ? 1 : -1
                const anchorY = sy > 0 ? start.y : start.y + start.height
                const centerX = start.x + start.width / 2

                const maxHy = sy > 0 ? bounds.bottom - anchorY : anchorY - bounds.top
                const maxWx = 2 * Math.min(centerX - bounds.left, bounds.right - centerX)
                const maxW = Math.max(minW, Math.min(maxWx, maxHy * ratio))

                const desiredW = (start.height + sy * dy) * ratio
                width = clamp(desiredW, minW, maxW)
                height = width / ratio
                x = centerX - width / 2
                y = sy > 0 ? anchorY : anchorY - height
            }

            this.crop = { x, y, width, height }
            if (this.constrain && !isOrthogonalAngle(this.rotation)) {
                this._clampState('crop')
            }
        },

        onWheel(event) {
            if (!this.loaded || this._isDisabled()) return
            const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1
            const focal = this._stagePoint(event)
            this.zoomTo(this.scale * factor, focal)
        },

        onKeydown(event) {
            if (!this.loaded || this._isDisabled()) return
            const step = event.shiftKey ? 10 : 1
            if (
                event.key === 'ArrowLeft' ||
                event.key === 'ArrowRight' ||
                event.key === 'ArrowUp' ||
                event.key === 'ArrowDown'
            ) {
                event.preventDefault()
                const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
                const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
                const bounds = this._getStageAndImageBounds()
                this.crop = {
                    x: clamp(
                        this.crop.x + dx,
                        bounds.left,
                        Math.max(bounds.left, bounds.right - this.crop.width),
                    ),
                    y: clamp(
                        this.crop.y + dy,
                        bounds.top,
                        Math.max(bounds.top, bounds.bottom - this.crop.height),
                    ),
                    width: this.crop.width,
                    height: this.crop.height,
                }
                if (this.constrain && !isOrthogonalAngle(this.rotation)) {
                    this._clampState('crop')
                }
                this.draw()
            } else if (event.key === '+' || event.key === '=') {
                event.preventDefault()
                this.zoomIn()
            } else if (event.key === '-' || event.key === '_') {
                event.preventDefault()
                this.zoomOut()
            } else if (event.key === 'r' || event.key === 'R') {
                event.preventDefault()
                if (event.shiftKey) this.rotateLeft()
                else this.rotateRight()
            } else if (event.key === '0') {
                event.preventDefault()
                this.reset()
            }
        },

        zoomTo(nextScale, focalPoint = null) {
            if (!this.loaded || !this._img) return
            const target = clamp(Number(nextScale), this._minScale(), this.maxScale)
            if (!Number.isFinite(target) || Math.abs(target - this.scale) < 1e-4) return

            const focal = focalPoint ?? {
                x: this.crop.x + this.crop.width / 2,
                y: this.crop.y + this.crop.height / 2,
            }

            const ratio = target / this.scale
            const cx = this._stageW / 2 + this.offsetX
            const cy = this._stageH / 2 + this.offsetY
            const nextCx = focal.x - (focal.x - cx) * ratio
            const nextCy = focal.y - (focal.y - cy) * ratio

            this.scale = Math.round(target * 1000) / 1000
            this.offsetX = nextCx - this._stageW / 2
            this.offsetY = nextCy - this._stageH / 2

            this._clampState('offset')
            this.draw()
        },

        zoomIn(step = 0.2) {
            const delta = Math.max(0.05, Number(step) || 0.2)
            this.zoomTo(this.scale * (1 + delta))
        },

        zoomOut(step = 0.2) {
            const delta = Math.max(0.05, Number(step) || 0.2)
            this.zoomTo(this.scale / (1 + delta))
        },

        rotateTo(degrees) {
            if (!this.loaded || !this._img) return
            const normalized = (((Number(degrees) || 0) % 360) + 360) % 360
            this.rotation = normalized
            this._baseScale = this._computeBaseScale()
            this._clampState('offset')
            this.draw()
        },

        rotateRight(degrees = 90) {
            this.rotateTo(this.rotation + (Number(degrees) || 90))
        },

        rotateLeft(degrees = 90) {
            this.rotateTo(this.rotation - (Number(degrees) || 90))
        },

        flipHorizontal() {
            if (!this.loaded || !this._img) return
            this.flipX = this.flipX === 1 ? -1 : 1
            this.draw()
        },

        flipVertical() {
            if (!this.loaded || !this._img) return
            this.flipY = this.flipY === 1 ? -1 : 1
            this.draw()
        },

        setAspectRatio(ratio) {
            this.aspectRatio = parseAspectRatio(ratio)
            if (this.loaded && this._img) {
                this._initCropBox()
                this.draw()
            }
        },

        reset() {
            this.scale = 1
            this.rotation = 0
            this.flipX = 1
            this.flipY = 1
            this.offsetX = 0
            this.offsetY = 0
            if (this.loaded && this._img) {
                this._initCropBox()
            } else {
                this.crop = { x: 0, y: 0, width: 0, height: 0 }
            }
            this.draw()
        },

        getCropData() {
            if (this.isEmpty() || this.crop.width <= 0 || this.crop.height <= 0) return null
            const eff = this._effectiveScale()
            if (eff <= 0) return null
            const { width: rotW, height: rotH } = this._rotatedNaturalSize()
            const cx = this._stageW / 2 + this.offsetX
            const cy = this._stageH / 2 + this.offsetY
            const imgLeft = cx - (rotW * eff) / 2
            const imgTop = cy - (rotH * eff) / 2
            return {
                x: Math.round((this.crop.x - imgLeft) / eff),
                y: Math.round((this.crop.y - imgTop) / eff),
                width: Math.max(1, Math.round(this.crop.width / eff)),
                height: Math.max(1, Math.round(this.crop.height / eff)),
                naturalWidth: this._naturalW,
                naturalHeight: this._naturalH,
                scale: this.scale,
                rotation: this.rotation,
                flipX: this.flipX,
                flipY: this.flipY,
            }
        },

        toCanvas(options = {}) {
            if (this.isEmpty() || this.crop.width <= 0 || this.crop.height <= 0) return null
            const eff = this._effectiveScale()
            if (eff <= 0) return null

            const mimeType = String(options.type || this.outputType || 'image/png')
            const isJpeg = mimeType === 'image/jpeg'
            const bgColor =
                options.backgroundColor !== undefined
                    ? options.backgroundColor
                    : (this.backgroundColor ?? (isJpeg ? '#ffffff' : null))
            const exportShape =
                options.shape === 'circle' || options.shape === 'rect' ? options.shape : this.shape

            const nativeW = Math.max(1, Math.round(this.crop.width / eff))
            const nativeH = Math.max(1, Math.round(this.crop.height / eff))

            const reqW = normalizePositiveInt(options.width ?? this.outputWidth)
            const reqH = normalizePositiveInt(options.height ?? this.outputHeight)
            const maxW = normalizePositiveInt(options.maxWidth ?? this.maxOutputWidth)
            const maxH = normalizePositiveInt(options.maxHeight ?? this.maxOutputHeight)

            let outW = nativeW
            let outH = nativeH

            if (reqW && reqH) {
                outW = reqW
                outH = reqH
            } else if (reqW) {
                outW = reqW
                outH = Math.max(1, Math.round(reqW * (this.crop.height / this.crop.width)))
            } else if (reqH) {
                outH = reqH
                outW = Math.max(1, Math.round(reqH * (this.crop.width / this.crop.height)))
            } else if (maxW || maxH) {
                const capScale = Math.min(maxW ? maxW / outW : 1, maxH ? maxH / outH : 1, 1)
                outW = Math.max(1, Math.round(outW * capScale))
                outH = Math.max(1, Math.round(outH * capScale))
            }

            const exportCanvas = document.createElement('canvas')
            exportCanvas.width = outW
            exportCanvas.height = outH
            const ctx = exportCanvas.getContext('2d')
            if (!ctx) return null

            ctx.save()
            if (bgColor) {
                ctx.fillStyle = bgColor
                ctx.fillRect(0, 0, outW, outH)
            }

            if (exportShape === 'circle') {
                ctx.beginPath()
                ctx.ellipse(outW / 2, outH / 2, outW / 2, outH / 2, 0, 0, Math.PI * 2)
                ctx.closePath()
                ctx.clip()
            }

            const ratioX = outW / this.crop.width
            const ratioY = outH / this.crop.height
            const cx = this._stageW / 2 + this.offsetX
            const cy = this._stageH / 2 + this.offsetY

            ctx.imageSmoothingEnabled = true
            ctx.imageSmoothingQuality = 'high'
            ctx.scale(ratioX, ratioY)
            ctx.translate(cx - this.crop.x, cy - this.crop.y)
            ctx.rotate((this.rotation * Math.PI) / 180)
            ctx.scale(eff * this.flipX, eff * this.flipY)
            ctx.drawImage(
                this._img,
                -this._naturalW / 2,
                -this._naturalH / 2,
                this._naturalW,
                this._naturalH,
            )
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
                'cropped',
            )
            const canvas = this.toCanvas(options)
            return canvasToFile(canvas, filename, options.type, options.quality)
        },
    }
}
