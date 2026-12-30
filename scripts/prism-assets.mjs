/** @copyright Copyright (c) 2026 LindemannRock */
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const write = process.argv[2] === '--write';
const assets = fileURLToPath(new URL('../src/web/assets/', import.meta.url));
const source = assets + 'node_modules/prismjs/';
const target = assets + 'prism/';
const json = (file) => JSON.parse(readFileSync(file, 'utf8'));
const declared = json(assets + 'package.json').dependencies.prismjs;
const lock = json(assets + 'package-lock.json').packages;
const range = lock[''].dependencies.prismjs;
const locked = lock['node_modules/prismjs'].version;
const installed = json(source + 'package.json').version;

// Raise the declared floor alongside each bundled Prism upgrade.
if (declared !== range || range !== '^' + locked || installed !== locked) {
    throw new Error(`Prism version mismatch: declared ${declared}, lock ${range} → ${locked}, installed ${installed}`);
}

const files = new Map([
    ['js/components.json', 'components.json'],
    ['js/prism-core.min.js', 'components/prism-core.min.js'],
    ['js/components/prism-inline-color.min.js', 'plugins/inline-color/prism-inline-color.min.js'],
]);
const {languages, themes} = json(source + 'components.json');
for (const id of ['core', ...Object.keys(languages)]) {
    if (id === 'meta') continue;
    const component = `components/prism-${id}.min.js`;
    files.set('js/' + component, component);
}
for (const plugin of ['line-numbers', 'toolbar', 'match-braces', 'inline-color', 'autoloader']) {
    const name = 'prism-' + plugin;
    files.set(`js/${name}.min.js`, `plugins/${plugin}/${name}.min.js`);
    if (plugin === 'autoloader') continue;
    const css = name + (['line-numbers', 'toolbar'].includes(plugin) ? '.css' : '.min.css');
    files.set('css/' + css, `plugins/${plugin}/${css}`);
}
for (const theme of Object.keys(themes)) {
    if (theme === 'meta') continue;
    const name = theme === 'prism' ? 'prism-default' : theme;
    files.set(`css/themes/${name}.min.css`, `themes/${theme}.min.css`);
}

// Community themes and the custom CSS variables theme are unminified.
// Never overwrite or prune independent files. Review obsolete copies manually.
for (const file of readdirSync(target, {recursive: true})) {
    if (file.startsWith('css/themes/') && file.endsWith('.css') && !file.endsWith('.min.css')) continue;
    if (/^(js|css)\/.*\.(js|css|json)$/.test(file) && !files.has(file)) {
        throw new Error('Unexpected Prism asset: ' + file);
    }
}
for (const [file, original] of files) {
    const bytes = readFileSync(source + original);
    if (existsSync(target + file) && bytes.equals(readFileSync(target + file))) continue;
    if (write) {
        mkdirSync(dirname(target + file), {recursive: true});
        writeFileSync(target + file, bytes);
    }
    if (!write || !bytes.equals(readFileSync(target + file))) {
        throw new Error('Missing or stale Prism asset: ' + file);
    }
}
console.log(`Prism ${locked}: verified ${files.size} bundled assets.`);
