@blaze(fold: true)
@props([
    'title' => null,
    'description' => null,
])
<section {{ $attributes->merge(['data-slot' => 'questionnaire-question']) }}>
    @if ($title !== null)
        <h3 data-slot="questionnaire-title">{{ $title }}</h3>
    @endif
    @if ($description !== null)
        <p data-slot="questionnaire-description">{{ $description }}</p>
    @endif
    {{ $slot }}
</section>
