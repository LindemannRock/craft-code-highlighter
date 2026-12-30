<?php
/**
 * Code Highlighter plugin for Craft CMS 5.x
 *
 * @link      https://lindemannrock.com
 * @copyright Copyright (c) 2025-2026 LindemannRock
 */

namespace lindemannrock\codehighlighter\models;

use craft\helpers\Template;
use lindemannrock\codehighlighter\CodeHighlighter;
use Twig\Markup;

/**
 * Code Value
 *
 * Stores code and language, auto-highlights when output
 *
 * @since 5.0.0
 */
class CodeValue implements \Countable, \JsonSerializable, \Stringable
{
    // Count and JSON serialization historically use the source supplied at construction.
    private readonly string $originalCode;
    public string $code;
    public string $language;
    public ?bool $lineNumbers;
    public bool $wordWrap;
    public ?bool $showCopy;
    public ?bool $matchBraces;

    public function __construct(
        string $code,
        string $language,
        ?bool $lineNumbers = null,
        bool $wordWrap = false,
        ?bool $showCopy = null,
        ?bool $matchBraces = null,
    ) {
        $this->originalCode = $code;
        $this->code = $code;
        $this->language = $language;
        $this->lineNumbers = $lineNumbers;
        $this->wordWrap = $wordWrap;
        $this->showCopy = $showCopy;
        $this->matchBraces = $matchBraces;
    }

    public function count(): int
    {
        return mb_strlen($this->originalCode, 'UTF-8');
    }

    public function jsonSerialize(): string
    {
        return $this->originalCode;
    }

    /**
     * Auto-highlight when output as string
     */
    public function __toString(): string
    {
        if ($this->code === '') {
            return '';
        }

        $options = [
            'wordWrap' => $this->wordWrap,
        ];

        // Only pass nullable options when explicitly set (null = use plugin default)
        if ($this->lineNumbers !== null) {
            $options['lineNumbers'] = $this->lineNumbers;
        }
        if ($this->showCopy !== null) {
            $options['showCopy'] = $this->showCopy;
        }
        if ($this->matchBraces !== null) {
            $options['matchBraces'] = $this->matchBraces;
        }

        return CodeHighlighter::$plugin->prism->highlight($this->code, $this->language, $options);
    }

    /**
     * Get raw code without highlighting
     */
    public function getRaw(): string
    {
        return $this->code;
    }

    /**
     * Get language
     */
    public function getLanguage(): string
    {
        return $this->language;
    }

    /**
     * Render with custom options (override field settings)
     *
     * @param array $options Options to override (lineNumbers, language, etc.)
     * @return Markup
     */
    public function render(array $options = []): Markup
    {
        if ($this->code === '') {
            return Template::raw('');
        }

        // Build base options from field settings (null = use plugin default)
        $baseOptions = [
            'wordWrap' => $this->wordWrap,
        ];

        if ($this->lineNumbers !== null) {
            $baseOptions['lineNumbers'] = $this->lineNumbers;
        }
        if ($this->showCopy !== null) {
            $baseOptions['showCopy'] = $this->showCopy;
        }
        if ($this->matchBraces !== null) {
            $baseOptions['matchBraces'] = $this->matchBraces;
        }

        // Merge with provided options (provided options take precedence)
        $mergedOptions = array_merge($baseOptions, $options);

        $html = CodeHighlighter::$plugin->prism->highlight(
            $this->code,
            $options['language'] ?? $this->language,
            $mergedOptions
        );

        return Template::raw($html);
    }
}
