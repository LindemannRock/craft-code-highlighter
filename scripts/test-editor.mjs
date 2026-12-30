// @copyright Copyright (c) 2026 LindemannRock
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {setImmediate as settle} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';

const source = (path) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const editor = source('web/assets/field/dist/js/field.js');
// Run the actual switcher with the data provided by two field instances.
const init = source('templates/fields/_input.twig')
    .split('{% js %}')[1]
    .split('{% endjs %}')[0]
    .replace(/{%.*?%}/g, '')
    .replaceAll('{{ namespacedId }}', 'snippet')
    .replace('{{ languageDependenciesJson|raw }}', '{"scss":["css"]}')
    .replace('{{ initialLanguagesJson|raw }}', '["javascript","json"]')
    .replace('{{ prismBaseUrlJson|raw }}', '"https://assets.example.test/prism"')
    .replace(/{{ effectiveLineNumbers .*?}}/, "''");

function field(window = {}, scripts = []) {
    const code = Object.assign(new EventTarget(), {textContent: 'let x = 1;', appendChild() {}});
    const textarea = Object.assign(new EventTarget(), {value: code.textContent});
    const language = Object.assign(new EventTarget(), {value: 'javascript'});
    const select = new EventTarget();
    const nodes = {code, textarea, pre: {}, '.code-lang-value': language, '.code-lang-switcher': select};
    const changes = [];
    for (const name of ['input', 'change']) {
        textarea.addEventListener(name, () => changes.push(name));
    }
    const document = {
        createElement: () => ({}),
        getElementById: () => ({querySelector: (key) => nodes[key]}),
        head: {appendChild: (script) => scripts.push(script)},
    };
    const range = {
        data: {},
        initUndo() {},
        clone() {
            return this;
        },
        bounds() {
            return this;
        },
        select() {},
        listen: code.addEventListener.bind(code),
        text: () => '', // collapsed selection
        all: () => code.textContent,
    };
    const context = {window, document, Event, bililiteRange: () => range};
    if (!window.initCodeHighlighterField) runInNewContext(editor, context);
    runInNewContext(init, {...context, initCodeHighlighterField: window.initCodeHighlighterField});
    return {
        code,
        textarea,
        language,
        changes,
        choose(value) {
            select.value = value;
            select.dispatchEvent(new Event('change'));
        },
    };
}

test('initialization and selection stay clean, edits submit the entire buffer once', () => {
    const {code, textarea, changes} = field();
    code.dispatchEvent(new Event('keyup'));
    assert.equal(textarea.value, 'let x = 1;');
    assert.deepEqual(changes, []);
    for (const text of ['\n猫 & <b> \t\n\n', '', '0']) {
        code.textContent = text;
        code.dispatchEvent(new Event('input'));
        code.dispatchEvent(new Event('input'));
        assert.equal(textarea.value, text);
        assert.deepEqual(changes.splice(0), ['input', 'change']);
    }
});

test('fields share ordered downloads but save and highlight their own latest choice', async () => {
    const window = {};
    const scripts = [];
    const a = field(window, scripts);
    const b = field(window, scripts);
    a.choose('css');
    assert.equal(a.language.value, 'css');
    b.choose('scss');
    a.choose('json');
    await settle();
    assert.deepEqual(
        scripts.map((s) => s.src),
        ['https://assets.example.test/prism/js/components/prism-css.min.js'],
    );
    scripts[0].onload();
    await settle();
    assert.equal(a.language.value, 'json');
    assert.equal(a.code.className, 'language-json');
    assert.equal(b.language.value, 'scss');
    assert.equal(scripts[1].src, 'https://assets.example.test/prism/js/components/prism-scss.min.js');
    scripts[1].onerror();
    await settle();
    b.choose('json');
    b.choose('scss');
    await settle();
    assert.equal(scripts[2].src, scripts[1].src);
    scripts[2].onload();
    await settle();
    assert.equal(b.code.className, 'language-scss');
    assert.equal(a.textarea.value, 'let x = 1;');
    assert.deepEqual(a.changes, []);
});
