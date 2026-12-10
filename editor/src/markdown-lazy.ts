import type { Editor } from '@tiptap/core'
import { MarkdownManager } from '@tiptap/markdown'

export function createMarkdownManager(editor: Editor): MarkdownManager {
    return new MarkdownManager({
        markedOptions: { gfm: true },
        extensions: editor.extensionManager.baseExtensions,
    })
}
