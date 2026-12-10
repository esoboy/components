@blaze
@props([
    'value' => '',
    'inputType' => null,
    'outputType' => null,
    'toolbarPreset' => 'full',
    'uploadPasted' => true,
    'uploadRemoteImages' => false,
    'uploadEvent' => null,
    'mediaSelectEvent' => null,
    'resolvedEvent' => 'editor-media-resolved',
    'rejectedEvent' => 'editor-media-rejected',
    'readonly' => false,
    'placeholder' => null,
    'maxHeight' => null,
    'minHeight' => null,
    'toolbarCollapsed' => null,
    'maxlength' => null,
])
@assets
    <link rel="stylesheet" href="{{ \Esoboy\Ui\Support\UiAssets::url('editor.css') }}" data-navigate-once />
    <script type="module" src="{{ \Esoboy\Ui\Support\UiAssets::url('editor.js') }}" data-navigate-once></script>
@endassets
@php
    $editor = \Esoboy\Ui\Support\EditorConfig::fromProps(
        attributes: $attributes,
        value: $value,
        inputType: $inputType,
        outputType: $outputType,
        toolbarPreset: $toolbarPreset,
        uploadPasted: $uploadPasted,
        uploadRemoteImages: $uploadRemoteImages,
        uploadEvent: $uploadEvent,
        mediaSelectEvent: $mediaSelectEvent,
        resolvedEvent: $resolvedEvent,
        rejectedEvent: $rejectedEvent,
        readonly: $readonly,
        placeholder: $placeholder,
        maxHeight: $maxHeight,
        minHeight: $minHeight,
        toolbarCollapsed: $toolbarCollapsed,
        maxlength: $maxlength,
    );
@endphp
<div
    x-data="uiEditor({{ $editor->alpineConfig }})"
    x-modelable="value"
    {{ $editor->rootAttributes }}
>
    <?php if (isset($toolbar) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($toolbar)): ?>
        <div data-slot="editor-external-toolbar">{{ $toolbar }}</div>
    <?php endif; ?>

    <div data-slot="editor-host" wire:ignore>
        <esoboy-editor
            x-ref="editor"
            x-on:change.stop
            {{ $editor->elementAttributes }}
        ></esoboy-editor>
    </div>

    {{ $slot }}
</div>
