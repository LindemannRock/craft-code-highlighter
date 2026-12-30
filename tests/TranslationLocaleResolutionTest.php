<?php
/**
 * Code Highlighter plugin for Craft CMS 5.x
 *
 * @copyright Copyright (c) 2026 LindemannRock
 */

declare(strict_types=1);

namespace lindemannrock\codehighlighter\tests;

use Craft;
use PHPUnit\Framework\TestCase;

/**
 * @since 5.8.2
 */
final class TranslationLocaleResolutionTest extends TestCase
{
    public function testBokmalResolvesWithoutChangingNynorsk(): void
    {
        $root = dirname(__DIR__) . '/src/translations';
        $messages = require $root . '/no/code-highlighter.php';
        self::assertSame($messages, require $root . '/nb/code-highlighter.php');
        $key = 'Off';
        self::assertNotSame($key, $messages[$key]);

        foreach (['nb', 'nb-NO', 'no', 'no-NO'] as $language) {
            self::assertSame($messages[$key], Craft::t('code-highlighter', $key, [], $language), $language);
        }
        foreach (['nn', 'nn-NO'] as $language) {
            self::assertSame($key, Craft::t('code-highlighter', $key, [], $language), $language);
        }
    }
}
