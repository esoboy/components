<?php

declare(strict_types=1);

namespace Esoboy\Ui\Support;

use Endroid\QrCode\Encoding\Encoding;
use Endroid\QrCode\ErrorCorrectionLevel;
use Endroid\QrCode\QrCode as EndroidQrCode;
use Endroid\QrCode\RoundBlockSizeMode;
use Endroid\QrCode\Writer\BinaryWriter;
use RuntimeException;

final class QrCode
{
    /**
     * Render a crisp inline SVG path string and viewBox dimension for the given text using endroid/qr-code.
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
     * Encode UTF-8 string into a square boolean QR module matrix using optional `endroid/qr-code`.
     *
     * @return list<list<bool>>
     */
    public static function encode(string $text, string $level = 'M'): array
    {
        self::ensureDependencyInstalled();

        $qrCode = new EndroidQrCode(
            data: $text,
            encoding: new Encoding('UTF-8'),
            errorCorrectionLevel: self::resolveErrorCorrectionLevel($level),
            size: 1,
            margin: 0,
            roundBlockSizeMode: RoundBlockSizeMode::Enlarge,
        );

        $matrix = (new BinaryWriter)->write($qrCode)->getMatrix();
        $size = $matrix->getBlockCount();

        $rows = [];
        for ($y = 0; $y < $size; $y++) {
            $row = [];
            for ($x = 0; $x < $size; $x++) {
                $row[] = $matrix->getBlockValue($y, $x) === 1;
            }
            $rows[] = $row;
        }

        return $rows;
    }

    public static function ensureDependencyInstalled(): void
    {
        if (! class_exists(EndroidQrCode::class) || ! class_exists(BinaryWriter::class)) {
            throw new RuntimeException(
                'The <x-ui::qr-code> component requires [endroid/qr-code]. Install it via: composer require endroid/qr-code',
            );
        }
    }

    private static function resolveErrorCorrectionLevel(string $level): ErrorCorrectionLevel
    {
        return match (strtoupper($level)) {
            'L', 'LOW' => ErrorCorrectionLevel::Low,
            'Q', 'QUARTILE' => ErrorCorrectionLevel::Quartile,
            'H', 'HIGH' => ErrorCorrectionLevel::High,
            default => ErrorCorrectionLevel::Medium,
        };
    }
}
