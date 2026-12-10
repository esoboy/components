export class StickyToolbarController {
    private cleanup: (() => void) | null = null
    private rafId = 0
    private target: HTMLElement | Window | null = null
    private blocked = false

    constructor(
        private readonly root: HTMLElement,
        private readonly toolbarSlot: HTMLElement,
        private readonly footerEl: HTMLElement,
        private readonly isScrollConstrained: () => boolean,
    ) {}

    sync(): void {
        if (
            typeof window === 'undefined' ||
            typeof getComputedStyle !== 'function' ||
            !this.root.isConnected ||
            this.isScrollConstrained()
        ) {
            this.stop()
            return
        }

        const { blocked, scrollTarget } = this.findStickyBlocker()
        this.blocked = blocked

        if (this.cleanup && this.target === scrollTarget) {
            this.scheduleUpdate()
            return
        }

        this.stop()
        this.blocked = blocked
        this.target = scrollTarget
        if (blocked) {
            this.root.setAttribute('data-toolbar-fallback', 'true')
        }

        const onScrollOrResize = () => this.scheduleUpdate()
        scrollTarget.addEventListener('scroll', onScrollOrResize, { passive: true })
        if (scrollTarget !== window) {
            window.addEventListener('scroll', onScrollOrResize, { passive: true })
        }
        window.addEventListener('resize', onScrollOrResize, { passive: true })

        this.cleanup = () => {
            scrollTarget.removeEventListener('scroll', onScrollOrResize)
            if (scrollTarget !== window) {
                window.removeEventListener('scroll', onScrollOrResize)
            }
            window.removeEventListener('resize', onScrollOrResize)
        }
        this.updateOffset()
    }

    stop(): void {
        this.cleanup?.()
        this.cleanup = null
        this.target = null
        this.blocked = false
        if (this.rafId) {
            cancelAnimationFrame(this.rafId)
            this.rafId = 0
        }
        this.root.removeAttribute('data-toolbar-fallback')
        this.root.style.removeProperty('--editor-sticky-top')
        this.toolbarSlot.style.transform = ''
    }

    private scheduleUpdate(): void {
        if (this.rafId) return
        this.rafId = requestAnimationFrame(() => {
            this.rafId = 0
            this.updateOffset()
        })
    }

    private findPositionedObstruction(
        startEl: HTMLElement,
        shellRect: DOMRect,
        containerTop: number,
        maxScanY: number,
    ): number {
        let cur: HTMLElement | null = startEl
        while (
            cur &&
            cur !== document.body &&
            cur !== document.documentElement &&
            !cur.contains(this.root)
        ) {
            const style = getComputedStyle(cur)
            if (style.position === 'fixed' || style.position === 'sticky') {
                const rect = cur.getBoundingClientRect()
                const overlapW =
                    Math.min(rect.right, shellRect.right) - Math.max(rect.left, shellRect.left)
                if (
                    overlapW >= Math.min(shellRect.width * 0.35, 160) &&
                    rect.height > 0 &&
                    rect.height < window.innerHeight * 0.45 &&
                    rect.bottom > containerTop &&
                    rect.bottom <= maxScanY
                ) {
                    return rect.bottom
                }
            }
            cur = cur.parentElement
        }
        return 0
    }

    private detectTopObstructionOffset(containerTop: number): number {
        if (
            typeof document === 'undefined' ||
            typeof document.elementsFromPoint !== 'function' ||
            typeof window === 'undefined'
        ) {
            return 0
        }
        const shellRect = this.root.getBoundingClientRect()
        if (
            shellRect.width <= 0 ||
            shellRect.bottom <= containerTop ||
            shellRect.top >= window.innerHeight
        ) {
            return 0
        }

        const minX = Math.max(1, shellRect.left + 8)
        const maxX = Math.min(window.innerWidth - 1, shellRect.right - 8)
        if (maxX <= minX) return 0
        const sampleXs = [
            minX + (maxX - minX) * 0.25,
            minX + (maxX - minX) * 0.5,
            minX + (maxX - minX) * 0.75,
        ]

        const maxScanY = Math.min(window.innerHeight * 0.45, containerTop + 260)
        let offsetBottom = containerTop

        for (let layer = 0; layer < 4; layer += 1) {
            const probeY = offsetBottom + 4
            if (probeY >= maxScanY) break
            let nextBottom = offsetBottom
            for (const x of sampleXs) {
                const stack = document.elementsFromPoint(x, probeY)
                for (const el of stack) {
                    if (
                        !(el instanceof HTMLElement) ||
                        el === document.documentElement ||
                        el === document.body ||
                        this.root.contains(el) ||
                        el.contains(this.root)
                    ) {
                        continue
                    }
                    const bottom = this.findPositionedObstruction(el, shellRect, containerTop, maxScanY)
                    if (bottom > nextBottom) nextBottom = bottom
                }
            }
            if (nextBottom <= offsetBottom + 1) break
            offsetBottom = nextBottom
        }

        return Math.max(0, Math.round(offsetBottom - containerTop))
    }

    private findStickyBlocker(): { blocked: boolean; scrollTarget: HTMLElement | Window } {
        let blocked = false
        let scrollTarget: HTMLElement | Window = window
        let node: HTMLElement | null = this.root.parentElement

        while (node && node !== document.body && node !== document.documentElement) {
            const style = getComputedStyle(node)
            const ox = style.overflowX
            const oy = style.overflowY
            const createsScrollBox =
                ox === 'hidden' ||
                ox === 'auto' ||
                ox === 'scroll' ||
                oy === 'hidden' ||
                oy === 'auto' ||
                oy === 'scroll'

            if (createsScrollBox) {
                const canScrollY =
                    (oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1
                if (canScrollY) {
                    scrollTarget = node
                    break
                }
                blocked = true
            }
            node = node.parentElement
        }

        if (!blocked && document.body && document.documentElement) {
            const docStyle = getComputedStyle(document.documentElement)
            const bodyStyle = getComputedStyle(document.body)
            if (
                (docStyle.overflowX !== 'visible' || docStyle.overflowY !== 'visible') &&
                (bodyStyle.overflowX === 'hidden' || bodyStyle.overflowY === 'hidden')
            ) {
                blocked = true
            }
        }

        return { blocked, scrollTarget }
    }

    private updateOffset(): void {
        if (!this.root.isConnected || this.isScrollConstrained() || !this.target) {
            this.root.style.removeProperty('--editor-sticky-top')
            this.toolbarSlot.style.transform = ''
            return
        }

        const containerTop =
            this.target instanceof Window
                ? 0
                : Math.max(0, this.target.getBoundingClientRect().top)
        const shellStyle = getComputedStyle(this.root)
        const explicitTopRaw = shellStyle.getPropertyValue('--editor-toolbar-top').trim()

        let explicitTopPx: number | null = null
        if (explicitTopRaw) {
            const parsed = Number.parseFloat(explicitTopRaw)
            if (Number.isFinite(parsed)) {
                if (explicitTopRaw.endsWith('rem')) {
                    const rootFs =
                        Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
                    explicitTopPx = parsed * rootFs
                } else {
                    explicitTopPx = parsed
                }
            }
        }

        const detectedTop =
            explicitTopPx === null ? this.detectTopObstructionOffset(containerTop) : 0
        const toolbarTopOffset = explicitTopPx ?? detectedTop

        let fallbackTransform = ''
        if (this.blocked) {
            const borderTop = Number.parseFloat(shellStyle.borderTopWidth) || 0
            const borderBottom = Number.parseFloat(shellStyle.borderBottomWidth) || 0
            const shellRect = this.root.getBoundingClientRect()
            const toolbarHeight = this.toolbarSlot.offsetHeight
            const footerHeight = this.footerEl.offsetHeight
            const desired = containerTop + toolbarTopOffset - (shellRect.top + borderTop)
            const maxOffset = Math.max(
                0,
                shellRect.height - borderTop - borderBottom - toolbarHeight - footerHeight,
            )
            const clamped = Math.min(Math.max(0, desired), maxOffset)
            fallbackTransform = clamped > 0.5 ? `translate3d(0, ${clamped}px, 0)` : ''
        }

        if (detectedTop > 0) {
            this.root.style.setProperty('--editor-sticky-top', `${detectedTop}px`)
        } else {
            this.root.style.removeProperty('--editor-sticky-top')
        }

        if (!this.blocked) {
            this.root.removeAttribute('data-toolbar-fallback')
            this.toolbarSlot.style.transform = ''
            return
        }

        this.toolbarSlot.style.transform = fallbackTransform
    }
}
