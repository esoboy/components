@blaze(fold: true, unsafe: ['attributes'])
<div {{ \Esoboy\Ui\Support\UiAttributes::composeClick($attributes, 'hide()')->merge(['data-slot' => 'drawer-close']) }}>{{ $slot }}</div>
