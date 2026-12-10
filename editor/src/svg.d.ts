declare module '*.svg' {
    const content: string
    export default content
}

declare module 'virtual:editor-icons' {
    const icons: Record<string, string>
    export default icons
}

declare module 'virtual:editor-alpine-bridge' {}
