@blaze(fold: true)
@props([
    'title' => null,
    'description' => null,
])
<section x-bind:data-hidden="isStepHidden($el) ? '' : null" {{ $attributes->merge(['data-slot' => 'questionnaire-question']) }}>
    <?php if ($title !== null): ?>
        <h3 data-slot="questionnaire-title">{{ $title }}</h3>
    <?php endif; ?>
    <?php if ($description !== null): ?>
        <p data-slot="questionnaire-description">{{ $description }}</p>
    <?php endif; ?>
    {{ $slot }}
</section>
