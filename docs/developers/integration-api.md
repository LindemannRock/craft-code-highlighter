# Integration API

Use `CodeHighlighterTrait` to render snippets from a Craft module or plugin. Your project must include the Composer package `lindemannrock/craft-code-highlighter` so PHP can load the trait. If the package is missing, PHP cannot load a class that uses it.

With the plugin enabled, `highlightCode()` inherits the [configured font family](../get-started/configuration.md#code-typography). Pass `'fontFamily' => 'Consolas, monospace'` for one block or `'fontFamily' => ''` to let CSS choose.

When the package is present but the plugin is disabled or uninstalled in Craft, `highlightCode()` returns escaped `<pre><code>` markup without a wrapper or font styles.

> Available since 5.4.0.

## Using the trait

Add the trait to any service or component:

```php
use lindemannrock\codehighlighter\traits\CodeHighlighterTrait;

class MyService extends \craft\base\Component
{
    use CodeHighlighterTrait;

    public function renderCode(string $code): string
    {
        return $this->highlightCode($code, 'php', [
            'lineNumbers' => true,
            'showCopy' => true,
        ]);
    }
}
```

## Methods

All methods are `protected` (for use inside the consuming class) and safe to call with the Craft plugin enabled or disabled.

| Method | Returns | Notes |
|--------|---------|-------|
| `isCodeHighlighterAvailable(): bool` | `bool` | Whether the plugin is installed and enabled. |
| `highlightCode(string $code, string $language = 'php', array $options = []): string` | HTML | Highlighted HTML when available; otherwise an escaped `<pre><code class="language-…">` fallback. Options: `lineNumbers`, `wordWrap`, `matchBraces`, `showCopy`, `inlineColor`, `fontSize`, `fontFamily`. |
| `applyCodeTheme(string $theme): void` | — | Set the page theme (no-op when unavailable). |
| `currentCodeTheme(): string` | theme key | The active theme, or `'default'` when unavailable. |
| `getAvailableThemes(): array` | `key => label` | The 25 themes (empty array when unavailable). |
| `getAllLanguages(): array` | `key => label` | All 110 editor language choices (empty when unavailable). |
| `getFilteredLanguages(): array` | `key => label` | Languages filtered by the plugin's settings (empty when unavailable). |

The plugin instance is resolved lazily and cached, so repeated calls are cheap.

## Graceful fallback

Call the same method in either case. For example, inside a service method:

```php
$html = $this->highlightCode($snippet, 'twig');
```

The fallback escapes both the language key and the snippet. It does not register Prism assets.

## Next steps

- [Displaying code in templates](../template-guides/displaying-code.md) — the Twig equivalents
- [The Code field](../feature-tour/code-field.md)
