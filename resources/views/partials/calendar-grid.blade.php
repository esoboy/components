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
    $calendarDisabled = \Esoboy\Ui\Support\UiAttributes::resolveBool($isDisabled ?? false);
    $yearOptionsHtml = new \Illuminate\Support\HtmlString(implode('', array_map(
        static fn (int $year): string => '<option value="'.$year.'">'.$year.'</option>',
        $years,
    )));
    $monthOptionsHtml = new \Illuminate\Support\HtmlString(implode('', array_map(
        static fn (int|string $idx, mixed $monthLabel): string => '<option value="'.e((string) $idx).'">'.e((string) $monthLabel).'</option>',
        array_keys($months),
        $months,
    )));
    $weekdaysHtml = new \Illuminate\Support\HtmlString(implode('', array_map(
        static fn (mixed $wd): string => '<div data-slot="calendar-weekday" role="columnheader">'.e((string) $wd).'</div>',
        $weekdays,
    )));
    $selectDisabledAttrs = \Esoboy\Ui\Support\UiAttributes::bag(['disabled' => $calendarDisabled]);
    $gridAttrs = \Esoboy\Ui\Support\UiAttributes::bag([
        'role' => 'grid',
        'id' => ! empty($gridId) ? (string) $gridId : null,
        'aria-describedby' => ! empty($gridDescribedBy) ? (string) $gridDescribedBy : null,
        'aria-label' => ! empty($gridAriaLabel) ? (string) $gridAriaLabel : null,
        'aria-labelledby' => ! empty($gridAriaLabelledBy) ? (string) $gridAriaLabelledBy : null,
        'aria-invalid' => ! empty($gridInvalid) ? 'true' : null,
        'aria-required' => ! empty($gridRequired) ? 'true' : null,
        'aria-disabled' => $calendarDisabled ? 'true' : null,
    ]);
@endphp
<div data-slot="calendar">
    <div data-slot="calendar-header">
        <x-ui::button variant="ghost" size="icon-xs" :disabled="$calendarDisabled" x-on:click="prevMonth()" :aria-label="__('ui::ui.previous_month')"><x-ui::icon name="chevron-left" size="sm" /></x-ui::button>
        <div data-slot="calendar-caption">
            <select data-slot="calendar-select" x-model.number="viewYear" x-on:change.stop {{ $selectDisabledAttrs }} aria-label="{{ __('ui::ui.select_year') }}">{{ $yearOptionsHtml }}</select>
            <select data-slot="calendar-select" x-model.number="viewMonth" x-on:change.stop {{ $selectDisabledAttrs }} aria-label="{{ __('ui::ui.select_month') }}">{{ $monthOptionsHtml }}</select>
        </div>
        <x-ui::button variant="ghost" size="icon-xs" :disabled="$calendarDisabled" x-on:click="nextMonth()" :aria-label="__('ui::ui.next_month')"><x-ui::icon name="chevron-right" size="sm" /></x-ui::button>
    </div>

    <div {{ $gridAttrs }}>
        <div data-slot="calendar-weekdays" role="row">{{ $weekdaysHtml }}</div>

        <div data-slot="calendar-grid" role="rowgroup">
            <template x-for="(week, weekIdx) in weeks" :key="weekIdx">
                <div data-slot="calendar-week" role="row">
                    <template x-for="cell in week" :key="cell.iso">
                        <button
                            type="button"
                            role="gridcell"
                            data-slot="calendar-day"
                            x-bind:data-iso="cell.iso"
                            x-bind:tabindex="dayTabIndex(cell)"
                            x-bind:data-outside="cell.outside ? '' : null"
                            x-bind:data-today="cell.today ? '' : null"
                            x-bind:data-selected="isSelected(cell.iso) ? '' : null"
                            x-bind:data-in-range="isInRange(cell.iso) ? '' : null"
                            x-bind:aria-selected="String(isSelected(cell.iso))"
                            x-bind:disabled="cell.disabled || _isDisabled()"
                            x-on:click="selectDate(cell.iso)"
                            x-on:keydown="onGridKeydown($event, cell.iso)"
                            x-text="cell.day"
                        ></button>
                    </template>
                </div>
            </template>
        </div>
    </div>

    {{ $footer ?? '' }}
</div>
