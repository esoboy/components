@blaze(fold: true, unsafe: ['attributes'])
<div {{ \Esoboy\Ui\Support\UiAttributes::composeClick($attributes, 'show($el, $event)')->merge(['data-slot' => 'dialog-trigger']) }}>{{ $slot }}</div>
