<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

final class CalendarLabels
{
    /** @return list<string> */
    public static function weekdays(int $weekStartsOn): array
    {
        $days = self::labels(__('ui::ui.weekdays_short'), 'weekdays_short', 7);

        return $weekStartsOn === 1 ? [...array_slice($days, 1), $days[0]] : $days;
    }

    /** @return list<string> */
    public static function months(): array
    {
        return self::labels(__('ui::ui.months'), 'months', 12);
    }

    /** @return list<string> */
    private static function labels(mixed $labels, string $key, int $length): array
    {
        if (is_array($labels) && array_is_list($labels) && count($labels) === $length
            && array_all($labels, static fn (mixed $label): bool => is_string($label))) {
            return $labels;
        }

        // A malformed published override can affect the English locale too.
        $defaults = require dirname(__DIR__, 2).'/lang/en/ui.php';

        return $defaults[$key];
    }
}
