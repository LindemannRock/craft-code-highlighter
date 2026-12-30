<?php

/** @copyright Copyright (c) 2026 LindemannRock */

declare(strict_types=1);

namespace lindemannrock\codehighlighter\tests;

use Craft;
use craft\elements\Entry;
use craft\web\View;
use lindemannrock\codehighlighter\CodeHighlighter;
use lindemannrock\codehighlighter\fields\CodeHighlighterField;
use lindemannrock\codehighlighter\models\CodeValue;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** @since 5.9.0 */
final class CodeFieldValueTest extends TestCase
{
    public static function templateModes(): array
    {
        return [
            'site' => [View::TEMPLATE_MODE_SITE],
            'control panel' => [View::TEMPLATE_MODE_CP],
        ];
    }

    #[DataProvider('templateModes')]
    public function testPrintingAFieldEscapesOnlyItsSource(string $mode): void
    {
        $field = new CodeHighlighterField([
            'language' => 'html',
            'wordWrap' => true,
            'lineNumbers' => true,
            'matchBraces' => false,
            'showCopyButton' => false,
        ]);
        $value = $field->normalizeValue('<b>猫 & dog</b>');
        $variables = ['entry' => ['myCodeField' => $value]];
        $view = Craft::$app->getView();
        $escaped = '&lt;b&gt;猫 &amp; dog&lt;/b&gt;';
        $classes = 'language-html line-numbers wrap-lines';
        $this->assertSame(
            "<div class=\"code-highlighter-wrapper no-copy\" ><pre class=\"$classes\"><code class=\"$classes\">$escaped</code></pre></div>",
            $view->renderString('{{ entry.myCodeField }}', $variables, $mode, escapeHtml: true)
        );
        $this->assertSame(
            "$escaped|$escaped|html|html",
            $view->renderString('{{ entry.myCodeField.getRaw() }}|{{ entry.myCodeField.code }}|{{ entry.myCodeField.language }}|{{ entry.myCodeField.getLanguage() }}', $variables, $mode, escapeHtml: true)
        );
        $classes = 'language-xml wrap-lines match-braces';
        $this->assertSame(
            "<div class=\"code-highlighter-wrapper\" ><pre class=\"$classes\"><code class=\"$classes\">$escaped</code></pre></div>",
            $view->renderString("{{ entry.myCodeField.render({language: 'xml', lineNumbers: false, matchBraces: true, showCopy: true}) }}", $variables, $mode, escapeHtml: true)
        );
    }

    #[DataProvider('templateModes')]
    public function testOnlyBlankSourceRendersWithoutMarkup(string $mode): void
    {
        $field = new CodeHighlighterField(['language' => 'json', 'defaultValue' => '42']);
        $entry = new Entry();
        $view = Craft::$app->getView();
        foreach (['', " \t\n", '1', '0'] as $source) {
            $submitted = $field->normalizeValueFromRequest(['code' => $source, 'language' => 'json'], $entry);
            $stored = $field->serializeValueForDb($submitted, $entry);
            $values = [$submitted, $field->normalizeValue($stored), $field->normalizeValue($source)];
            foreach ($values as $value) {
                $output = $view->renderString('{{ value }}|{{ value.render() }}|{{ value.getRaw() }}', ['value' => $value], $mode, escapeHtml: true);
                if ($source === '') {
                    $this->assertSame('||', $output);
                    continue;
                }
                [$direct, $explicit, $raw] = explode('|', $output);
                $this->assertSame($source, $raw);
                $this->assertStringContainsString(">$source</code>", $direct);
                $this->assertSame($direct, $explicit);
            }
        }
    }

    #[DataProvider('templateModes')]
    public function testRenderInheritsWrapUnlessExplicitlyOverridden(string $mode): void
    {
        $view = Craft::$app->getView();
        foreach ([false, true] as $wrap) {
            $field = new CodeHighlighterField([
                'language' => 'html',
                'wordWrap' => $wrap,
                'lineNumbers' => false,
                'showCopyButton' => true,
                'matchBraces' => true,
            ]);
            $variables = ['value' => $field->normalizeValue('<b>&</b>'), 'opposite' => !$wrap];
            $direct = $view->renderString('{{ value }}', $variables, $mode, escapeHtml: true);
            $this->assertSame($wrap, str_contains($direct, 'wrap-lines'));
            $this->assertStringContainsString('language-html', $direct);
            $this->assertStringContainsString('match-braces', $direct);
            $this->assertStringNotContainsString('line-numbers', $direct);
            $this->assertStringNotContainsString('no-copy', $direct);
            $this->assertStringContainsString('&lt;b&gt;&amp;&lt;/b&gt;', $direct);
            $this->assertSame($direct, $view->renderString('{{ value.render() }}', $variables, $mode, escapeHtml: true));
            $this->assertSame(
                str_replace('code-highlighter-wrapper', 'code-highlighter-wrapper no-copy', $direct),
                $view->renderString('{{ value.render({showCopy: false}) }}', $variables, $mode, escapeHtml: true)
            );
            $override = $view->renderString('{{ value.render({wordWrap: opposite}) }}', $variables, $mode, escapeHtml: true);
            $this->assertSame(!$wrap, str_contains($override, 'wrap-lines'));
            $this->assertSame(str_replace(' wrap-lines', '', $direct), str_replace(' wrap-lines', '', $override));
        }
    }

    public function testFontFamilyIsResolvedForEachBlockIndependently(): void
    {
        $settings = CodeHighlighter::$plugin->getSettings();
        $original = $settings->fontFamily;
        $value = (new CodeHighlighterField(['language' => 'php', 'wordWrap' => true]))->normalizeValue('0');
        try {
            $this->assertSame('', $original);
            $this->assertStringNotContainsString('style=', (string)$value);
            $settings->fontFamily = " \t ";
            $this->assertStringNotContainsString('style=', (string)$value);

            $settings->fontFamily = '"JetBrains Mono", monospace';
            $html = Craft::$app->getView()->renderString(
                <<<'TWIG'
                {{ value }}
                {{ value.render() }}
                {{ '0'|highlight('php') }}
                {{ '0'|prism('php', {fontFamily: null}) }}
                {{ value.render({fontFamily: 'Consolas', fontSize: 16}) }}
                {{ value.render({fontFamily: ''}) }}
                {{ value.render({fontFamily: '   '}) }}
                {{ value }}
                TWIG,
                ['value' => $value],
                View::TEMPLATE_MODE_SITE,
                escapeHtml: true
            );
            $blocks = explode("\n", $html);
            $this->assertCount(8, $blocks);
            foreach ([0, 1, 2, 3, 7] as $index) {
                $this->assertStringContainsString('style="--code-highlighter-font-family: &quot;JetBrains Mono&quot;, monospace"', $blocks[$index]);
            }
            $this->assertStringContainsString('style="--code-highlighter-font-size: 16px; --code-highlighter-font-family: Consolas"', $blocks[4]);
            foreach ([5, 6] as $index) {
                $this->assertStringNotContainsString('style=', $blocks[$index]);
            }
            foreach ($blocks as $block) {
                $this->assertStringContainsString('>0</code>', $block);
            }
            $this->assertStringContainsString('wrap-lines', $blocks[4]);
        } finally {
            $settings->fontFamily = $original;
        }
    }

    public function testConfiguredAndExplicitFontFamiliesStayInsideOneEscapedDeclaration(): void
    {
        $settings = CodeHighlighter::$plugin->getSettings();
        $original = $settings->fontFamily;
        $value = new CodeValue('<b>', 'php');
        $unsafe = "'A&B', \"Mono\";{}\\url(x)<tag>";
        try {
            $explicit = (string)$value->render(['fontFamily' => $unsafe]);
            $settings->fontFamily = $unsafe;
            $this->assertStringContainsString('style="--code-highlighter-font-family: &#039;A&amp;B&#039;, &quot;Mono&quot;urlx&lt;tag&gt;"', $explicit);
            $this->assertStringContainsString('>&lt;b&gt;</code>', $explicit);
            $this->assertSame($explicit, (string)$value);
            $this->assertStringNotContainsString('style=', (string)$value->render(['fontFamily' => ' ;{}() ']));
        } finally {
            $settings->fontFamily = $original;
        }
    }

    public static function fieldInputs(): array
    {
        return [
            'legacy zero' => ['0', '0', 'php', 1],
            'stored zero' => ['{"code":"0","language":"json"}', '0', 'json', 1],
            'submitted zero' => [['code' => '0', 'language' => 'json'], '0', 'json', 1],
            'legacy string' => ['猫<&>', '猫<&>', 'php', 4],
            'JSON source without envelope' => ['{"x":1}', '{"x":1}', 'php', 7],
            'stored JSON' => ['{"code":"猫<&>","language":"twig"}', '猫<&>', 'twig', 4],
            'submitted array' => [['code' => '猫<&>', 'language' => 'css'], '猫<&>', 'css', 4],
            'empty submission' => [[], '', 'php', 0],
        ];
    }

    #[DataProvider('fieldInputs')]
    public function testFieldValuesKeepTheirSourceAndLanguage(string|array $input, string $code, string $language, int $length): void
    {
        $field = new CodeHighlighterField(['language' => 'php']);
        $value = $field->normalizeValue($input);
        $this->assertInstanceOf(CodeValue::class, $value);
        $this->assertSame($value, $field->normalizeValue($value));
        $this->assertSame($code, $value->getRaw());
        $this->assertSame($language, $value->language);
        $this->assertCount($length, $value);
        $this->assertSame(json_encode($code), json_encode($value));
        $this->assertSame(json_encode(['code' => $code, 'language' => $language]), $field->serializeValue($value));
        $this->assertSame($code, $field->getSearchKeywords($value, new Entry()));
    }

    public function testCountAndJsonKeepTheOriginalSourceWhenCodeIsEdited(): void
    {
        $value = new CodeValue('猫π', 'php');
        $value->code = 'updated';
        $this->assertSame('updated', $value->getRaw());
        $this->assertCount(2, $value);
        $this->assertSame(json_encode('猫π'), json_encode($value));
    }

    public static function requiredInputs(): array
    {
        return [
            'missing' => [null, true],
            'legacy blank' => ['', true],
            'legacy zero' => ['0', false],
            'legacy source' => ['echo 1;', false],
            'cleared' => [['code' => '', 'language' => 'json'], true],
            'stored blank' => ['{"code":"","language":"css"}', true],
            'zero' => [['code' => '0', 'language' => 'json'], false],
            'whitespace' => [['code' => " \t\n"], false],
            'trailing lines' => [['code' => "\n猫 & <b>\n\n"], false],
        ];
    }

    #[DataProvider('requiredInputs')]
    public function testEmptinessFollowsSourceAcrossStorage(mixed $input, bool $empty): void
    {
        $field = new CodeHighlighterField(['language' => 'javascript']);
        $entry = new Entry();
        $value = $field->normalizeValueFromRequest($input, $entry);
        $this->assertSame($empty, $field->isValueEmpty($value, $entry));

        $stored = $field->serializeValueForDb($value, $entry);
        $fresh = $field->normalizeValue($stored, $entry);
        $this->assertSame($empty, $field->isValueEmpty($fresh, $entry));
        $this->assertSame($value?->getRaw(), $fresh?->getRaw());
        $this->assertSame($value?->getLanguage(), $fresh?->getLanguage());
        $this->assertSame($value?->getRaw() ?? '', $field->getSearchKeywords($fresh, $entry));
    }

    public function testEmptyInputAndEmptyCodeRenderAsBlank(): void
    {
        $field = new CodeHighlighterField(['language' => 'php']);
        $this->assertNull($field->normalizeValue(null));
        $this->assertNull($field->normalizeValue(''));
        $this->assertNull($field->serializeValue(null));
        $empty = $field->normalizeValue(['code' => '']);
        $this->assertSame('', (string)$empty);
        $this->assertSame('', (string)$empty->render());
    }
}
