@php
    $weekdays = __('ui::ui.weekdays_short');
    if (! is_array($weekdays)) {
        $weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    }
    if (($weekStartsOn ?? 0) === 1) {
        $weekdays = [...array_slice($weekdays, 1), $weekdays[0]];
    }
    $months = __('ui::ui.months');
    if (! is_array($months)) {
        $months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    }
    $currentYear = (int) date('Y');
    $years = range($currentYear - 80, $currentYear + 40);
    $calendarDisabled = (bool) ($isDisabled ?? false);
@endphp
<div data-slot="calendar">
    <div data-slot="calendar-header">
        <x-ui::button variant="ghost" size="icon-xs" :disabled="$calendarDisabled" x-on:click="prevMonth()" :aria-label="__('ui::ui.previous_month')"><x-ui::icon name="chevron-left" size="sm" /></x-ui::button>
        <div data-slot="calendar-caption">
            <select data-slot="calendar-select" x-model.number="viewYear" x-on:change.stop @if ($calendarDisabled) disabled @endif aria-label="{{ __('ui::ui.select_year') }}">
                @foreach ($years as $year)
                    <option value="{{ $year }}">{{ $year }}</option>
                @endforeach
            </select>
            <select data-slot="calendar-select" x-model.number="viewMonth" x-on:change.stop @if ($calendarDisabled) disabled @endif aria-label="{{ __('ui::ui.select_month') }}">
                @foreach ($months as $idx => $monthLabel)
                    <option value="{{ $idx }}">{{ $monthLabel }}</option>
                @endforeach
            </select>
        </div>
        <x-ui::button variant="ghost" size="icon-xs" :disabled="$calendarDisabled" x-on:click="nextMonth()" :aria-label="__('ui::ui.next_month')"><x-ui::icon name="chevron-right" size="sm" /></x-ui::button>
    </div>

    <div role="grid">
        <div data-slot="calendar-weekdays" role="row">
            @foreach ($weekdays as $wd)
                <div data-slot="calendar-weekday" role="columnheader">{{ $wd }}</div>
            @endforeach
        </div>

        <div data-slot="calendar-grid" role="rowgroup">
            <template x-for="cell in days" :key="cell.iso">
                <button
                    type="button"
                    role="gridcell"
                    data-slot="calendar-day"
                    x-bind:data-outside="cell.outside ? '' : null"
                    x-bind:data-today="cell.today ? '' : null"
                    x-bind:data-selected="isSelected(cell.iso) ? '' : null"
                    x-bind:data-in-range="isInRange(cell.iso) ? '' : null"
                    x-bind:aria-selected="String(isSelected(cell.iso))"
                    x-bind:disabled="cell.disabled || {{ $calendarDisabled ? 'true' : 'false' }}"
                    x-on:click="selectDate(cell.iso)"
                    x-text="cell.day"
                ></button>
            </template>
        </div>
    </div>

    @if (isset($footer) && ! $footer->isEmpty())
        {{ $footer }}
    @endif
</div>
