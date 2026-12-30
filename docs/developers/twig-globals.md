# Twig Globals

Use `codeHelper.fullName` for a heading that follows the plugin name configured by the site administrator. To change a code block’s theme, use [`craft.codeHighlighter`](template-variables.md) instead.

## `codeHelper`

*Provided by `lindemannrock/craft-plugin-base`*

| Property | Description |
|----------|-------------|
| `codeHelper.displayName` | Display name (singular, without "Manager") |
| `codeHelper.pluralDisplayName` | Plural display name (without "Manager") |
| `codeHelper.fullName` | Full plugin name (as configured) |
| `codeHelper.lowerDisplayName` | Lowercase display name (singular) |
| `codeHelper.pluralLowerDisplayName` | Lowercase plural display name |

### Examples

```twig
{{ codeHelper.displayName }}
{{ codeHelper.pluralDisplayName }}
{{ codeHelper.fullName }}
{{ codeHelper.lowerDisplayName }}
{{ codeHelper.pluralLowerDisplayName }}
```

---

