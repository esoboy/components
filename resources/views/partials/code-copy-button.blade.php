<button
    type="button"
    data-slot="code-block-copy"
    x-on:click="copy()"
    x-bind:data-copied="copied ? '' : null"
    x-bind:aria-label="copied ? {{ $copiedLabelJs }} : {{ $copyLabelJs }}"
    aria-label="{{ $copyLabel }}"
>
    <x-ui::icon name="copy" size="xs" x-show="!copied" />
    <x-ui::icon name="check" size="xs" x-show="copied" x-cloak />
    <span x-show="!copied">{{ $copyLabel }}</span>
    <span x-show="copied" x-cloak>{{ $copiedLabel }}</span>
</button>
