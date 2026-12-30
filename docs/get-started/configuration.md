# Configuration

Code Highlighter's settings set the plugin-wide defaults — the theme, which languages appear in field dropdowns, and the editor/highlighting defaults new fields inherit. Set them in the Control Panel under **Settings → Plugins → Code Highlighter**, or lock them per environment in a config file.

## Set defaults in a config file

If your project already has `config/code-highlighter.php`, edit it in place. Otherwise, run this from your project root:

```bash
cp vendor/lindemannrock/craft-code-highlighter/src/config.php config/code-highlighter.php
```

Keep only the keys you want to manage in code. The sample includes defaults, and each configured key overrides the corresponding Control Panel setting. Remove a key to let administrators edit that setting again.

## General

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `pluginName` | `string` | `'Code Highlighter'` | Name shown in the Control Panel. |
| `defaultTheme` | `string` | `'tomorrow'` | The Prism theme applied to highlighted code. One of the 25 [theme keys](../feature-tour/themes.md). |
| `defaultLanguage` | `string` | `'php'` | Default language for new Code fields. |
| `availableLanguages` | `array` | `['markup','css','clike','javascript','php','bash','twig','yaml','json']` | Which languages appear in the field's language dropdown. An empty array allows all 110 [editor languages](../feature-tour/languages.md). Include the default language when supplying a list. |

## Code typography

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `defaultFontSize` | `int` | `14` | Control Panel editor font size in pixels (8–24). |
| `fontFamily` | `string` | `''` | Default font stack for front-end code blocks, for example `"JetBrains Mono", monospace`. Leave **Font Family (Optional)** blank to use your [stylesheet](../developers/front-end-css.md#wrapper-variables). |

## Highlighting features

These toggle Prism plugins on the rendered output. Fields can override line numbers, copying and brace matching. Inline colour is site-wide.

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `enableLineNumbers` | `bool` | `true` | Show line numbers. |
| `enableCopyButton` | `bool` | `true` | Show a copy-to-clipboard button. |
| `enableMatchBraces` | `bool` | `false` | Highlight matching braces/brackets. |
| `enableInlineColor` | `bool` | `false` | Show inline colour swatches next to CSS colour values. |

## Copy button styling (config only)

`copyButtonStyles` lets you restyle the copy button via an allowlisted set of CSS variables. It's **config-file only** — there's no Control-Panel field for it.

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `copyButtonStyles` | `array` | `[]` | Map of allowlisted CSS variables → values (see below). |

```php
'copyButtonStyles' => [
    '--copy-btn-bg' => '#1f2937',
    '--copy-btn-color' => '#ffffff',
    '--copy-btn-hover-bg' => '#374151',
    '--copy-btn-border-radius' => '6px',
],
```

Only allowlisted keys are applied (the `--copy-btn-*` family plus `--toolbar-top` / `--toolbar-right` / `--toolbar-opacity`), and values are sanitized. See [Front-end output](../developers/front-end-css.md) for the full list and the wrapper variables.

## Example: full config file

`config/code-highlighter.php` is multi-environment aware, like Craft's `general.php`:

```php
<?php

return [
    '*' => [
        'defaultTheme' => 'tomorrow',
        'defaultLanguage' => 'php',
        'availableLanguages' => ['markup', 'css', 'javascript', 'php', 'bash', 'json', 'twig', 'yaml'],
        'defaultFontSize' => 14,
        'enableLineNumbers' => true,
        'enableCopyButton' => true,
    ],

    'production' => [
        'defaultTheme' => 'one-dark',
    ],
];
```

## Environment variables

String values can be driven by an environment variable with Craft's `App::env()`:

```php
use craft\helpers\App;

return [
    '*' => [
        'defaultTheme' => App::env('CODE_THEME') ?: 'tomorrow',
    ],
];
```

> The theme can also be overridden per page from a template — see [Themes](../feature-tour/themes.md#choosing-a-theme).
