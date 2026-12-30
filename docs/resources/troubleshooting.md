# Troubleshooting

Common issues and how to resolve them. If something here doesn't cover your case, [open an issue](https://github.com/LindemannRock/craft-code-highlighter/issues).

## My snippet is missing or has the wrong language after saving

1. If the editor still shows the complete snippet, copy it somewhere safe before reloading. Otherwise, check an earlier entry revision or backup.
2. Update Code Highlighter and reload any open entry tabs. Older editors could submit only the selected text, or save an earlier language if its highlighting finished loading last.
3. Restore the complete snippet, choose its language, then save and reopen the entry to check both. Updating cannot recover text already lost.

The [Code field](../feature-tour/code-field.md) saves the entire snippet, including trailing line breaks. You can save as soon as you choose a language, even while the colours are still loading.

## Craft says a required Code field cannot be blank

Enter the snippet before publishing. Choosing a language alone leaves the field empty. A value of `0` counts as content. If the snippet is optional, a site administrator can clear **Required** for that field in the entry type’s field layout.

## A snippet containing only `0` disappears or shows the default code

1. Check the saved source with `{{ entry.myCodeField.getRaw() }}` before saving the entry again. Replace `myCodeField` with your field handle.
2. If the source is still `0`, update Code Highlighter and reopen the entry. If you already saved the default over it, restore the snippet from a revision or enter `0` again.

Older versions treated `0` as blank when displaying the field. The editor now keeps a saved `0` and accepts `0` as the **Default Value** for an empty field.

## Long lines stop wrapping when I use `.render()`

1. Check that **Word Wrap** is on in the [Code field settings](../feature-tour/code-field.md).
2. Look for `wordWrap: false` in your [render options](../template-guides/displaying-code.md). Remove it to inherit the field setting.

If changing only the copy button still disables wrapping, update Code Highlighter. Older versions dropped the field’s wrap setting during explicit rendering. With the update, `{{ entry.myCodeField.render({showCopy: false}) }}` hides the button and keeps the field’s wrapping.

## Why are some labels still in English after I select Bokmål?

Check that your account **Language** is Norwegian Bokmål. Changing the formatting locale alone leaves the interface language unchanged. If you use custom translations, check the [Bokmål override path](translations.md) for this plugin. Shared controls use `translations/nb/lindemannrock-base.php`.

## Code shows but isn't highlighted (or has no colours)

**Quick checks:**

1. Are you printing the field directly (`{{ entry.myCodeField }}`) rather than `.getRaw()`?
2. Is the language correct for the content?
3. View source — does the `<pre>` have a `language-…` class and is a theme stylesheet loaded?

**Fix:** Print the field value (or use `|highlight('lang')`) so the plugin renders highlighted HTML and loads the theme. `.getRaw()` and `.code` return plain, un-highlighted text by design.

## PHPStan reports that CodeValue extends a final Twig class

Update Code Highlighter to a version that registers its field value with Twig’s HTML escaper. Existing templates can keep printing `{{ entry.myCodeField }}` directly.

## A language isn't in the field's dropdown

1. In **Settings → Plugins → Code Highlighter**, expand **Available Languages**. Select the missing language or select all 110 choices. If the list is locked, check `availableLanguages` in your project config.
2. Open the field in **Settings → Fields**. Check whether **Available Languages (Optional)** limits the list.
3. If the entire switcher is missing, enable **Show Language Dropdown** and make sure the field offers at least two languages.

The [language guide](../feature-tour/languages.md) explains why some bundled Prism components have no menu entry.

## The wrong theme is showing

**Quick checks:**

1. Check **Theme** in plugin settings (or `defaultTheme` in config).
2. Is a template calling `craft.codeHighlighter.setTheme(...)` for that page?

**Fix:** The theme is plugin-wide; per-page overrides come from `setTheme()`. Remember a config value locks the setting and overrides the Control Panel. See [Themes](../feature-tour/themes.md).

## The copy button isn't appearing

**Quick checks:**

1. Is **Enable Copy Button** on (plugin setting), or set on the field?
2. View source — is the toolbar/copy script loaded?

**Fix:** Enable the copy button globally or per field. Check whether the template passes `showCopy: false`, which hides it for that block. See [Highlighting features](../feature-tour/highlighting-features.md).

## Inline colour swatches don't show

**Fix:** Inline color only applies to **CSS** code, and the **Enable Inline Color** setting must be on. It activates when a block's language is CSS.

## Changing Font Family has no effect on my site

1. Check `fontFamily` in `config/code-highlighter.php`. A value there overrides the Control Panel, even when it’s blank.
2. Inspect the block’s [wrapper](../developers/front-end-css.md#wrapper-variables) for an inline `--code-highlighter-font-family`. A [template override](../template-guides/displaying-code.md#re-render-with-overrides) can replace the configured stack or leave it to CSS.
3. If the computed family on `<code>` is correct but the typeface looks different, check that the font is installed or loaded by your site. Code Highlighter only sets the font stack. The browser uses the next available font.

## My copy-button CSS overrides don't apply

**Quick checks:**

1. Are you using only the allowlisted `--copy-btn-*` / `--toolbar-*` variables?
2. Is the theme set to `css-variables`?

**Fix:** Only allowlisted variables are honored (see [Front-end output](../developers/front-end-css.md)). Note the plugin does not inject these root variables when the theme is `css-variables` — define them yourself in that case.

## Highlighting works in the Control Panel but not on the front end

**Quick checks:**

1. Is the field actually printed in the front-end template?
2. Any Content-Security-Policy blocking the plugin's bundled CSS/JS?

**Fix:** Ensure the template prints the field (which registers the front-end assets). Check the asset URLs in your browser’s Network panel. If Craft publishes assets to a separate host, check that your policy permits scripts and styles from that host.
