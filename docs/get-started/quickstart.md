# Quickstart

Get Code Highlighter running in a few minutes. By the end you'll have a Code field on an entry and syntax-highlighted output on the front end.

## Before you start

[Install Code Highlighter](installation.md). You’ll need access to field settings, an entry type you can edit and its Twig template.

## 1. Add a Code field

In the Control Panel, go to **Settings → Fields**, create a new field, and choose **Code Highlighter** as the type. Set the handle to `myCodeField`, choose PHP as the **Default Language** and save. Add the field to the entry type’s field layout.

## 2. Enter some code

Edit an entry, find your Code field, and paste in `<?php echo "Hello";` and save the entry. The editor highlights it live as you type, with line numbers and tab support.

## 3. Output it on the front end

In your entry template, print the field — it renders fully highlighted, no extra setup:

```twig
{{ entry.myCodeField }}
```

The plugin loads the right Prism theme, the language, and any enabled extras (line numbers, copy button) automatically.

## 4. Verify it works

Load the entry on your site. You should see the code with syntax colours, line numbers, and a copy-to-clipboard button — all served from the plugin's bundled assets (no CDN).

## What's next

- [The Code field](../feature-tour/code-field.md) — every field option and the editor
- [Themes](../feature-tour/themes.md) — pick from 25 themes or set one per page
- [Languages](../feature-tour/languages.md) — choose from 110 editor languages
- [Displaying code](../template-guides/displaying-code.md) — highlight any string, not just fields
