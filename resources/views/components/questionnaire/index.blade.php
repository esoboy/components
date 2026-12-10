@blaze
@props([
    'start' => 0,
    'showProgress' => true,
])
@php
    $isShowProgress = \Esoboy\Ui\Support\UiAttributes::resolveBool($showProgress);
    $hasCustomSubmit = isset($submit) && \Esoboy\Ui\Support\UiAttributes::hasSlotContent($submit);
    $config = \Illuminate\Support\Js::from([
        'start' => (int) $start,
        'requiredText' => __('ui::ui.required_value'),
    ]);
@endphp
<div x-data="uiQuestionnaire({{ $config }})" {{ $attributes->merge(['data-slot' => 'questionnaire']) }}>
    <?php if ($isShowProgress): ?>
        <div data-slot="questionnaire-header">
            <div data-slot="questionnaire-meta">
                <span>{{ __('ui::ui.questionnaire_progress') }}</span>
                <span x-text="total ? `${index + 1} / ${total}` : ''"></span>
            </div>
            <div data-slot="progress" data-size="sm" role="progressbar" aria-valuemin="0" aria-valuemax="100" x-bind:aria-valuenow="progressPercent">
                <div data-slot="progress-track">
                    <div data-slot="progress-indicator" x-bind:style="`transform: translateX(-${100 - progressPercent}%)`"></div>
                </div>
            </div>
        </div>
    <?php endif; ?>

    {{ $slot }}

    <div data-slot="questionnaire-error" role="alert" x-show="Boolean(errorMessage)" x-cloak x-text="errorMessage"></div>

    <div data-slot="questionnaire-footer">
        <x-ui::button variant="outline" size="sm" x-on:click="prev()" x-bind:disabled="isFirst">
            {{ __('ui::ui.previous') }}
        </x-ui::button>
        <div>
            <x-ui::button size="sm" x-show="!isLast" x-on:click="next()">
                {{ __('ui::ui.next') }}
            </x-ui::button>
            <div x-show="isLast" x-cloak>
                <?php if ($hasCustomSubmit): ?>
                    {{ $submit }}
                <?php else: ?>
                    <x-ui::button type="submit" size="sm">{{ __('ui::ui.submit') }}</x-ui::button>
                <?php endif; ?>
            </div>
        </div>
    </div>
</div>
