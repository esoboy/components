import { flushLazyComponents } from './core/lazy.js'
import { uiDialog, uiPopover } from './core/overlay.js'
import { uiAvatarImage } from './components/avatar.js'
import { uiCalendar } from './components/calendar.js'
import { uiCarousel } from './components/carousel.js'
import { uiCascader } from './components/cascader.js'
import { uiCodeBlock } from './components/code-block.js'
import { uiCommand } from './components/command.js'
import { uiDataTable } from './components/data-table.js'
import { uiAccordion, uiDisclosure } from './components/disclosure.js'
import { uiDrawer } from './components/drawer.js'
import { uiFileUpload } from './components/file-upload.js'
import { uiInputOtp } from './components/input-otp.js'
import { uiColorPicker, uiPassword, uiRadioGroup, uiRating } from './components/inputs.js'
import { uiMediaPreview } from './components/media-preview.js'
import { uiMentions } from './components/mentions.js'
import { uiMenu, uiMenubar } from './components/menu.js'
import { uiMessageScroller } from './components/message-scroller.js'
import { uiNumberInput } from './components/number-input.js'
import { uiPaginationJump } from './components/pagination.js'
import { uiQuestionnaire } from './components/questionnaire.js'
import { uiResizable } from './components/resizable.js'
import { uiScrollArea } from './components/scroll-area.js'
import { uiSelect } from './components/select.js'
import { uiSidebar } from './components/sidebar.js'
import { uiSlider } from './components/slider.js'
import { uiTabs } from './components/tabs.js'
import { uiTagsInput } from './components/tags-input.js'
import { uiTimePicker } from './components/time-picker.js'
import { uiToaster } from './components/toast.js'
import { uiToggle, uiToggleGroup } from './components/toggle.js'
import { uiTour } from './components/tour.js'
import { uiTransfer } from './components/transfer.js'
import { uiTree } from './components/tree.js'

const registered = new WeakSet()

export function ui(Alpine) {
    if (!Alpine || registered.has(Alpine)) return
    registered.add(Alpine)

    if (typeof Alpine.interceptClone === 'function') {
        Alpine.interceptClone((from, to) => {
            if (!from || from.nodeType !== 1 || !to || to.nodeType !== 1) return

            const anchorName = from.style?.anchorName
            if (anchorName && anchorName !== 'none' && !to.style?.anchorName) {
                to.style.anchorName = anchorName
            }

            if (!from.hasAttribute('popover')) return

            const positionAnchor = from.style?.positionAnchor
            if (positionAnchor && positionAnchor !== 'auto' && !to.style?.positionAnchor) {
                to.style.positionAnchor = positionAnchor
            }

            const anchorOffset = from.style?.getPropertyValue('--ui-anchor-offset')
            if (anchorOffset && !to.style?.getPropertyValue('--ui-anchor-offset')) {
                to.style.setProperty('--ui-anchor-offset', anchorOffset)
            }

            if (from.matches?.(':popover-open')) {
                if (from.hasAttribute('data-open')) to.setAttribute('data-open', '')
                if (from.hasAttribute('data-closed')) to.setAttribute('data-closed', '')
            }
        })
    }

    Alpine.data('uiDialog', uiDialog)
    Alpine.data('uiDrawer', uiDrawer)
    Alpine.data('uiPopover', uiPopover)
    Alpine.data('uiMenu', uiMenu)
    Alpine.data('uiMenubar', uiMenubar)
    Alpine.data('uiDisclosure', uiDisclosure)
    Alpine.data('uiAccordion', uiAccordion)
    Alpine.data('uiTabs', uiTabs)
    Alpine.data('uiToggle', uiToggle)
    Alpine.data('uiToggleGroup', uiToggleGroup)
    Alpine.data('uiToaster', uiToaster)
    Alpine.data('uiScrollArea', uiScrollArea)
    Alpine.data('uiSelect', uiSelect)
    Alpine.data('uiCommand', uiCommand)
    Alpine.data('uiCalendar', uiCalendar)
    Alpine.data('uiTimePicker', uiTimePicker)
    Alpine.data('uiSlider', uiSlider)
    Alpine.data('uiNumberInput', uiNumberInput)
    Alpine.data('uiInputOtp', uiInputOtp)
    Alpine.data('uiTagsInput', uiTagsInput)
    Alpine.data('uiColorPicker', uiColorPicker)
    Alpine.data('uiRating', uiRating)
    Alpine.data('uiPassword', uiPassword)
    Alpine.data('uiRadioGroup', uiRadioGroup)
    Alpine.data('uiSidebar', uiSidebar)
    Alpine.data('uiResizable', uiResizable)
    Alpine.data('uiCarousel', uiCarousel)
    Alpine.data('uiMentions', uiMentions)
    Alpine.data('uiTree', uiTree)
    Alpine.data('uiCascader', uiCascader)
    Alpine.data('uiTransfer', uiTransfer)
    Alpine.data('uiDataTable', uiDataTable)
    Alpine.data('uiCodeBlock', uiCodeBlock)
    Alpine.data('uiMediaPreview', uiMediaPreview)
    Alpine.data('uiMessageScroller', uiMessageScroller)
    Alpine.data('uiQuestionnaire', uiQuestionnaire)
    Alpine.data('uiFileUpload', uiFileUpload)
    Alpine.data('uiAvatarImage', uiAvatarImage)
    Alpine.data('uiPaginationJump', uiPaginationJump)
    Alpine.data('uiTour', uiTour)

    flushLazyComponents(Alpine)
}

export default ui

if (typeof window !== 'undefined') {
    if (window.Alpine) {
        ui(window.Alpine)
    } else {
        document.addEventListener('alpine:init', () => ui(window.Alpine), { once: true })
    }
}
