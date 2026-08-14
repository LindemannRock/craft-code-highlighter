<?php

/**
 * Code Highlighter plugin for Craft CMS 5.x
 *
 * @link      https://lindemannrock.com
 * @copyright Copyright (c) 2026 LindemannRock
 */

namespace lindemannrock\codehighlighter\web\assets\field;

use craft\web\AssetBundle;
use craft\web\assets\cp\CpAsset;
use lindemannrock\codehighlighter\web\assets\prism\PrismAsset;

/**
 * Field Asset Bundle
 *
 * Asset bundle for the Code Highlighter field in the Control Panel.
 *
 * @author    LindemannRock
 * @package   CodeHighlighter
 * @since     5.0.0
 */
class FieldAsset extends AssetBundle
{
    public function init(): void
    {
        $this->sourcePath = '@lindemannrock/codehighlighter/web/assets/field';

        $this->depends = [
            CpAsset::class,
            PrismAsset::class,
        ];

        $this->css = [
            'dist/css/field.css',
        ];

        $this->js = [
            // bililiteRange v4.01 (MIT License)
            'dist/js/lib/bililiteRange.js',
            'dist/js/lib/history.js',           // historystack — required by undo
            'dist/js/lib/bililiteRange.undo.js',
            'dist/js/lib/bililiteRange.lines.js',

            // Our field implementation
            'dist/js/field.js',
        ];

        parent::init();
    }
}
