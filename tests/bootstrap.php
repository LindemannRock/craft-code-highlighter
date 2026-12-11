<?php

/** @copyright Copyright (c) 2026 LindemannRock */

declare(strict_types=1);

use craft\models\Site;
use lindemannrock\codehighlighter\CodeHighlighter;

require $_SERVER['CRAFT_VENDOR_PATH'] . '/craftcms/cms/bootstrap/console.php';
Craft::setAlias('@lindemannrock/codehighlighter', dirname(__DIR__) . '/src');
Craft::setAlias('@web', 'https://example.test');
Craft::$app->getSites()->setCurrentSite(new Site([
    'id' => 1,
    'handle' => 'default',
    'baseUrl' => 'https://example.test/',
]));
new CodeHighlighter('code-highlighter', Craft::$app, CodeHighlighter::config());
