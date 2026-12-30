# Shared features

Code Highlighter uses [LindemannRock Plugin Base](../get-started/requirements.md) for plugin names and configuration. Composer installs it with Code Highlighter.

## Use the configured name

If an administrator renames the plugin, a hard-coded heading will still show the old name. Use the [Twig global](twig-globals.md) that Base registers during plugin startup:

```twig
<h2>{{ codeHelper.fullName }}</h2>
```

In PHP, the settings model exposes `getFullName()`, `getDisplayName()` and `getPluralDisplayName()` through `SettingsDisplayNameTrait`.

## Find out why a setting is locked

Open **Settings → Plugins → Code Highlighter**. A warning beside a disabled setting identifies the key that overrides it. Edit that key in `config/code-highlighter.php` or remove it to restore Control Panel editing.

In a PHP integration, call `$settings->isOverriddenByConfig('defaultTheme')` on the plugin’s settings model to check the same condition. See [Configuration](../get-started/configuration.md) for the available keys.
