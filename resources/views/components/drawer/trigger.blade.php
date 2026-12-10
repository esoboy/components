@blaze(fold: true, unsafe: ['attributes'])
<div {{ \Esoboy\Ui\Support\UiAttributes::composeClick($attributes, 'show($el, $event)')->merge(['data-slot' => 'drawer-trigger']) }}>{{ $slot }}</div>
