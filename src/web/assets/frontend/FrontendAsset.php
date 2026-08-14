<?php

/**
 * Code Highlighter plugin for Craft CMS 5.x
 *
 * @link      https://lindemannrock.com
 * @copyright Copyright (c) 2026 LindemannRock
 */

namespace lindemannrock\codehighlighter\web\assets\frontend;

use craft\web\AssetBundle;
use lindemannrock\codehighlighter\web\assets\prism\PrismAsset;

/**
 * Frontend Asset Bundle
 *
 * Asset bundle for Prism.js on the frontend.
 *
 * @author    LindemannRock
 * @package   CodeHighlighter
 * @since     5.0.0
 */
class FrontendAsset extends AssetBundle
{
    public function init(): void
    {
        $this->sourcePath = '@lindemannrock/codehighlighter/web/assets/frontend';

        $this->depends = [
            PrismAsset::class,
        ];

        $this->css = [
            'dist/css/frontend.css',
        ];

        parent::init();
    }
}
