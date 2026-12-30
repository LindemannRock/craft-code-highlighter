/** @copyright Copyright (c) 2026 LindemannRock */
import {readFileSync} from 'node:fs';

// Keep the delivery contract independent of export-ignore and source deletions.
// Reject every extra entry, including new development paths and empty directories.
const assets = 'src/web/assets';
const prism = `${assets}/prism`;
const required = new Set([
    '.gitattributes', '.gitignore', 'CHANGELOG.md', 'LICENSE.md', 'README.md', 'SECURITY.md', 'composer.json',
    'src/CodeHighlighter.php', 'src/config.php', 'src/icon.svg', 'src/icon-mask.svg',
    'src/fields/CodeHighlighterField.php', 'src/models/CodeValue.php', 'src/models/Settings.php',
    'src/services/AssetService.php', 'src/services/PrismService.php', 'src/traits/CodeHighlighterTrait.php',
    'src/twigextensions/CodeHighlighterTwigExtension.php', 'src/variables/CodeHighlighterVariable.php',
    'src/templates/settings.twig', 'src/templates/fields/_input.twig', 'src/templates/fields/_settings.twig',
    `${assets}/field/FieldAsset.php`, `${assets}/field/LanguageAsset.php`,
    `${assets}/frontend/FrontendAsset.php`, `${assets}/frontend/FrontendLanguageAsset.php`,
    `${assets}/field/dist/css/field.css`, `${assets}/field/dist/js/field.js`,
    `${assets}/frontend/dist/css/frontend.css`, `${assets}/frontend/dist/js/copy-button.js`,
    `${prism}/PrismAsset.php`, `${prism}/js/components.json`,
    `${prism}/css/prism-inline-color.min.css`, `${prism}/css/prism-line-numbers.css`,
    `${prism}/css/prism-match-braces.min.css`, `${prism}/css/prism-toolbar.css`,
]);

for (const locale of 'ar da de en es fr it ja nb nl no pt sv'.split(' ')) {
    required.add(`src/translations/${locale}/code-highlighter.php`);
}
for (const lib of ['bililiteRange', 'bililiteRange.lines', 'bililiteRange.undo', 'history']) {
    required.add(`${assets}/field/dist/js/lib/${lib}.js`);
}
for (const plugin of ['core', 'autoloader', 'inline-color', 'line-numbers', 'match-braces', 'toolbar']) {
    required.add(`${prism}/js/prism-${plugin}.min.js`);
}
const {languages} = JSON.parse(readFileSync(`${prism}/js/components.json`, 'utf8'));
for (const id of ['core', 'inline-color', ...Object.keys(languages)]) {
    if (id !== 'meta') required.add(`${prism}/js/components/prism-${id}.min.js`);
}
for (const theme of [
    'default.min', 'dark.min', 'funky.min', 'okaidia.min', 'twilight.min', 'coy.min', 'solarizedlight.min', 'tomorrow.min',
    'atom-dark', 'dracula', 'material-dark', 'material-light', 'material-oceanic', 'nord', 'one-dark', 'one-light',
    'synthwave84', 'vsc-dark-plus', 'vs', 'night-owl', 'gruvbox-dark', 'gruvbox-light', 'coldark-cold', 'coldark-dark',
    'css-variables',
]) {
    required.add(`${prism}/css/themes/prism-${theme}.css`);
}

const expected = new Set(required);
for (const file of required) {
    for (const match of file.matchAll(/\//g)) expected.add(file.slice(0, match.index + 1));
}
for (const entry of readFileSync(0, 'utf8').trimEnd().split('\n')) {
    if (!expected.delete(entry)) {
        console.error('Unexpected customer archive entry:', entry);
        process.exitCode = 1;
    }
}
for (const missing of expected) {
    console.error('Missing customer archive entry:', missing);
    process.exitCode = 1;
}
if (!process.exitCode) console.log(`Customer archive verified: ${required.size} files, no unexpected entries.`);
