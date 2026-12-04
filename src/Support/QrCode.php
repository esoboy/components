<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use BaconQrCode\Common\ErrorCorrectionLevel;
use BaconQrCode\Encoder\Encoder;

final class QrCode
{
    /**
     * Render a crisp inline SVG path string and viewBox dimension for the given text using BaconQrCode.
     *
     * @return array{size: int, path: string}
     */
    public static function svgData(string $text, string $level = 'M', int $margin = 2): array
    {
        $matrix = self::encode($text, $level);
        $dim = count($matrix);
        $pad = max(0, min(8, $margin));
        $viewSize = $dim + ($pad * 2);
        $commands = [];

        for ($r = 0; $r < $dim; $r++) {
            $c = 0;
            while ($c < $dim) {
                if (! $matrix[$r][$c]) {
                    $c++;

                    continue;
                }

                $start = $c;
                while ($c < $dim && $matrix[$r][$c]) {
                    $c++;
                }

                $run = $c - $start;
                $x = $start + $pad;
                $y = $r + $pad;
                $commands[] = "M{$x} {$y}h{$run}v1h-{$run}z";
            }
        }

        return [
            'size' => $viewSize,
            'path' => implode('', $commands),
        ];
    }

    /**
     * Encode UTF-8 string into a square boolean QR module matrix using BaconQrCode.
     *
     * @return list<list<bool>>
     */
    public static function encode(string $text, string $level = 'M'): array
    {
        $ecLevel = match (strtoupper($level)) {
            'L' => ErrorCorrectionLevel::L(),
            'Q' => ErrorCorrectionLevel::Q(),
            'H' => ErrorCorrectionLevel::H(),
            default => ErrorCorrectionLevel::M(),
        };

        $qrCode = Encoder::encode($text, $ecLevel, 'UTF-8');
        $matrix = $qrCode->getMatrix();
        $width = $matrix->getWidth();
        $height = $matrix->getHeight();

        $rows = [];
        for ($y = 0; $y < $height; $y++) {
            $row = [];
            for ($x = 0; $x < $width; $x++) {
                $row[] = $matrix->get($x, $y) === 1;
            }
            $rows[] = $row;
        }

        return $rows;
    }
}
