# Languages

Choose which languages authors can pick for a snippet. The editor offers **110 languages**. The plugin bundles **297 Prism language components**, including dependencies and extensions. A bundled component does not automatically get a menu item.

## Which languages are offered

1. Open **Settings → Plugins → Code Highlighter** and expand **Available Languages**.
2. Select the languages your authors need. Use the option to select all languages to offer all 110. Keep the default language selected and save.
3. In **Settings → Fields**, open the Code Highlighter field. Choose its **Default Language**. To limit this field to a smaller set, expand **Available Languages (Optional)** and choose a subset.
4. Enable **Show Language Dropdown** and save. The switcher appears on entries when at least two choices are available.

For example, a documentation site might offer PHP, Twig and CSS across the site but only Twig and CSS on a template field. Choose Twig as that field’s default so PHP is not added back.

The nine initial choices are `markup`, `css`, `clike`, `javascript`, `php`, `bash`, `twig`, `yaml` and `json`. If a setting is locked, check [configuration](../get-started/configuration.md) for an `availableLanguages` override.

## How languages load

There's no autoloader pulling from a CDN — every language is a bundled component, loaded **on demand**:

- A small set of base languages (`clike`, `markup`, `javascript`, `json`) is always present.
- When a block uses another language, that language's Prism component is loaded, along with any languages it **depends on** (resolved automatically — e.g. PHP loads `markup-templating`, which depends on `markup`, TypeScript pulls in `javascript`).

So a page only loads the language code it actually needs, and it all comes from the plugin's local assets.

## Changing the language on an entry

Changing the language updates the highlighting without rewriting the snippet. You can save while the colours are loading. Reopen the entry to check the saved choice.

## Next steps

- [The Code field](code-field.md)
- [Displaying code in templates](../template-guides/displaying-code.md) — highlight a string with a Prism language key
