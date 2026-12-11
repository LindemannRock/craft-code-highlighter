<?php
/**
 * PHPStan compatibility check for repeatable attributes.
 *
 * @copyright Copyright (c) 2026 LindemannRock
 */

declare(strict_types=1);

use PHPUnit\Framework\Attributes\CoversClass;

#[CoversClass(stdClass::class)]
#[CoversClass(RuntimeException::class)]
final class QualityPlatformProbe
{
}
