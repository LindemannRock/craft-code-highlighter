// @copyright Copyright (c) 2026 LindemannRock
// Invoked by test-editor-browser inside its disposable project only.
const {chromium} = require(process.env.PLAYWRIGHT_PATH);
const assert = require('node:assert/strict');
const read = () =>
    JSON.parse(require('child_process').execFileSync('php', ['fixture.php', 'read'], {encoding: 'utf8'}));
(async () => {
    const browser = await chromium.launch({executablePath: '/usr/bin/chromium', args: ['--disable-dev-shm-usage']});
    try {
        const page = await browser.newPage();
        page.setDefaultTimeout(9000);
        const base = process.env.CRAFT_BASE_URL;
        const url = base + '/admin/entries/samples/' + require('fs').readFileSync('entry', 'utf8') + '-example';
        await page.route('**/*', (route) =>
            route
                .request()
                .url()
                .startsWith(base + '/')
                ? route.continue()
                : route.abort(),
        );
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        await checkFrontend(page, base);
        await page.goto(base + '/admin/login');
        await page.locator('input[type=text]:visible').fill('editor');
        await page.locator('input[type=password]:visible').fill(process.env.CRAFT_DB_PASSWORD);
        await page.locator('input[type=password]:visible').press('Enter');
        await page.waitForURL((u) => !u.pathname.endsWith('/login'));
        await page.goto(url);
        const code = page.locator('.code-highlighter-field code').first();
        const sel = page.locator('.code-lang-switcher');
        const state = () =>
            page.locator('.code-highlighter-field').evaluateAll((fs) =>
                fs.map((f) => {
                    const t = f.querySelector('textarea'),
                        l = f.querySelector('.code-lang-value'),
                        d = new FormData(t.form);
                    return [d.get(t.name), d.get(l.name), f.querySelector('code').className];
                }),
            );
        await code.waitFor();

        const first = 'let answer = 42;',
            second = '\n猫 & <b>\n\n';
        const press = (k) => page.keyboard.press(k);
        const verify = async (source, language = 'javascript', index = 0) => {
            const row = (await state())[index];
            assert.deepEqual(row.slice(0, 2), [source, language]);
            assert.equal(await page.locator('.code-highlighter-field code').nth(index).textContent(), source);
        };
        const saved = async (source, language, other = second, otherLang = 'javascript', seed = '0') => {
            const [fields, db] = read();
            for (const [h, expected, lang] of [
                ['snippet', source, language],
                ['extra', other, otherLang],
                ['seeded', '0', 'json'],
                ['zeroSeed', seed, 'javascript'],
            ]) {
                const [raw, l, search, direct, explicit] = fields[h];
                // An untouched default can be displayed without a stored value.
                if (h === 'zeroSeed' && expected === null) {
                    assert.deepEqual(fields[h], [null, null, '', '', '']);
                    continue;
                }
                // Craft omits empty values on new site records, including drafts.
                if (raw === null) {
                    assert.equal(h, 'extra');
                    assert.equal(expected, '');
                    assert.deepEqual(fields[h], [null, null, '', '', '']);
                    assert.equal(Object.keys(db).length, 3);
                    otherLang = 'javascript';
                    continue;
                }
                assert.equal((raw ?? '').replaceAll('\r\n', '\n'), expected);
                assert.equal(search, raw);
                assert.equal(l, lang);
                assert.ok(
                    Object.values(db).some((v) => {
                        const o = JSON.parse(v);
                        return o.code === raw && o.language === l;
                    }),
                );
                for (const html of [direct, explicit]) {
                    if (!expected) assert.equal(html, '');
                    else {
                        assert.ok(html.includes('language-' + lang));
                        assert.equal(html.includes('wrap-lines'), h === 'seeded');
                        assert.ok(
                            html.includes(
                                '>' +
                                    raw.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') +
                                    '</code>',
                            ),
                        );
                    }
                }
            }
            await verify(source, language);
            await verify(other, otherLang, 1);
            await verify('0', 'json', 2);
            await verify(seed ?? '0', 'javascript', 3);
            console.log('zero default field stored', seed, 'reopened', JSON.stringify(source), language, otherLang);
        };
        const save = async () => {
            const navigated = page.waitForEvent('framenavigated', frame => frame === page.mainFrame());
            const submitted = page.waitForResponse(
                (r) => r.request().method() === 'POST' && r.request().isNavigationRequest(),
                {timeout: 10000},
            );
            await press('Control+s');
            const response = await submitted;
            await navigated;

            console.log('save', response.status());
            await page.waitForLoadState('domcontentloaded');
            await page.waitForFunction(
                () => document.querySelector('.code-highlighter-field code') && window.initCodeHighlighterField,
            );
            await code.waitFor();
        };
        await verify(first);
        await verify(second, 'javascript', 1);
        const editors = page.locator('.code-highlighter-field code');
        const defaults = (await state()).slice(2).map(([source]) => source);
        const [initial] = read();
        assert.equal(initial.seeded[0], '0');
        assert.equal(initial.zeroSeed[0], null);
        assert.deepEqual(defaults, ['0', '0']);
        await verify('0', 'json', 2);
        await verify('0', 'javascript', 3);
        assert.ok(await code.locator('.token').count());
        await code.focus();
        await press('Control+Home');
        await press('Shift+End');
        assert.equal(await page.evaluate(() => getSelection().toString()), first);
        await verify(first);
        await save();
        await saved(first, 'javascript', second, 'javascript', null);

        // Submit actual changes so Craft includes the field in the save.
        for (const source of ['7', '0']) {
            await editors.nth(3).focus();
            await press('Control+a');
            await page.keyboard.type(source);
            await verify(source, 'javascript', 3);
            await save();
            await saved(first, 'javascript', second, 'javascript', source);
        }
        let release;
        const held = new Promise((r) => (release = r));
        let requests = [];
        await page.route('**/prism-*.min.js*', async (r) => {
            const file = new URL(r.request().url()).pathname.split('/').pop();
            requests.push(file);
            if (file === 'prism-css.min.js') await held;
            if (file === 'prism-scss.min.js' && requests.filter((x) => x === file).length === 1) await r.abort();
            else await r.continue();
        });
        await sel.first().selectOption('css');
        await verify(first, 'css');
        await sel.last().selectOption('scss');
        await sel.first().selectOption('json');
        await verify(first, 'json');
        await verify(second, 'scss', 1);
        assert.deepEqual(requests, ['prism-css.min.js']);
        release();
        await page.waitForFunction(
            () => window.codeHighlighterPrismLoader.loaded.css && !window.codeHighlighterPrismLoader.loading.scss,
        );
        await sel.last().selectOption('javascript');
        await sel.last().selectOption('scss');
        await page.waitForSelector('code.language-scss');
        assert.deepEqual(requests, ['prism-css.min.js', 'prism-scss.min.js', 'prism-scss.min.js']);
        await verify(first, 'json');
        assert.ok((await code.getAttribute('class')).includes('language-json'));
        await save();
        await saved(first, 'json', second, 'scss');
        const extra = editors.nth(1);
        await extra.focus();
        await press('Control+a');
        await press('Backspace');
        await verify('', 'scss', 1);
        await code.focus();
        await press('Control+a');
        await press('Backspace');
        await verify('', 'json');
        await save();
        await page.getByText('Snippet cannot be blank.', {exact: true}).first().waitFor();
        assert.equal(read()[0].snippet[0], first);
        await code.focus();
        await page.keyboard.type('0');
        await verify('0', 'json');
        await save();
        await saved('0', 'json', '', 'scss');
        await code.focus();
        await press('Control+a');
        await page.keyboard.type('abc');
        await verify('abc', 'json');
        await press('Enter');
        await press('Tab');
        await page.keyboard.type('x');
        await verify('abc\n\tx', 'json');
        const paste = '\n猫 & <b>\n  Ω  editorprobe\n\n';
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
        await page.evaluate((text) => navigator.clipboard.writeText(text), paste);
        const autosave = page.waitForResponse(
            (r) =>
                r.request().method() === 'POST' &&
                (r.url().includes('save-draft') || r.request().postData()?.includes('save-draft')),
            {timeout: 8000},
        );
        await press('Control+v');
        const full = 'abc\n\tx' + paste;
        await verify(full, 'json');
        await press('Control+z');
        await verify('abc\n\tx', 'json');
        await press('Control+Shift+z');
        await verify(full, 'json');
        assert.equal((await autosave).status(), 200);
        await press('Control+Home');
        await press('Shift+ArrowRight');
        assert.equal(await page.evaluate(() => getSelection().toString()), 'a');
        await verify(full, 'json');
        await save();
        await saved(full, 'json', '', 'scss');

        assert.equal(read()[2], true);
        await code.focus();
        await press('Control+End');
        await page.keyboard.type('z');
        await verify(full + 'z', 'json');
        await press('Enter');
        await page.keyboard.insertText('a\u00a0b');
        await verify(full + 'z\na\u00a0b', 'json');

        await page.keyboard.type('c');
        const spaced = full + 'z\na\u00a0bc';
        await verify(spaced, 'json');
        let unblock;
        const pending = new Promise((resolve) => (unblock = resolve));
        await page.route(
            '**/prism-markup-templating.min.js*',
            async (route) => {
                await pending;
                await route.continue();
            },
            {times: 1},
        );
        const requested = page.waitForRequest('**/prism-markup-templating.min.js*');
        await sel.first().selectOption('php');
        await requested;
        await verify(spaced, 'php');
        page.on('request', (r) => {
            if (r.isNavigationRequest() && r.method() === 'POST') unblock();
        });
        await save();
        await saved(spaced, 'php', '', 'javascript');

        assert.deepEqual(errors, []);
    } finally {
        await browser.close();
    }
})();

// Render the fixture before CP edits. Only the disposable Craft site owns these templates.
async function checkFrontend(page, base) {
    for (const [theme, file] of [
        ['default', 'prism-default.min.css'],
        ['dracula', 'prism-dracula.css'],
    ]) {
        require('fs').writeFileSync(
            `templates/${theme}.twig`,
            `
            {% do craft.codeHighlighter.setTheme('${theme}') %}
            {% set sample = craft.entries.section('samples').one() %}
            <!doctype html><html><head>{{ head() }}</head><body>{{ beginBody() }}
            {% autoescape 'html' %}
                <section id="direct">{{ sample.snippet }}</section>
                <section id="explicit">{{ sample.extra.render() }}</section>
                <section id="override">{{ '0'|prism('php', {fontFamily: 'Consolas', fontSize: 16}) }}</section>
                <section id="stylesheet">{{ sample.seeded.render({fontFamily: ''}) }}</section>
                <section id="zero">{{ sample.seeded }}{{ sample.seeded.render() }}</section>
                <section id="css">{{ 'a { color: #ff0000; }'|highlight('css', {
                    showCopy: true, matchBraces: true, inlineColor: true
                }) }}</section>
            {% endautoescape %}
            {{ endBody() }}</body></html>
        `,
        );
        const response = await page.goto(base + '/' + theme);
        assert.equal(response.status(), 200);
        await page.waitForSelector('#direct .token.keyword');
        assert.equal(await page.locator('#direct .line-numbers-rows > span').count(), 1);
        assert.equal(await page.locator('#explicit code').textContent(), '\n猫 & <b>\n\n');
        assert.equal(await page.locator('#explicit b').count(), 0);
        assert.deepEqual(await page.locator('#zero pre.wrap-lines code').allTextContents(), ['0', '0']);
        const scripts = await page.evaluate(() =>
            Array.from(document.scripts, (s) => new URL(s.src || location.href).pathname),
        );
        const index = (name) => {
            const found = scripts.findIndex((src) => src.endsWith('/' + name));
            assert.ok(found >= 0, name);
            return found;
        };
        assert.ok(index('prism-core.min.js') < index('prism-toolbar.min.js'));
        assert.ok(index('prism-toolbar.min.js') < index('copy-button.js'));
        assert.ok(index('prism-css.min.js') < index('prism-css-extras.min.js'));
        assert.ok(index('prism-css-extras.min.js') < index('prism-inline-color.min.js'));
        assert.ok(
            await page.evaluate(
                (file) =>
                    Array.from(document.styleSheets).some(
                        (sheet) => sheet.href?.split('?')[0].endsWith('/themes/' + file) && sheet.cssRules.length,
                    ),
                file,
            ),
        );
        assert.equal(
            await page.locator('#css .inline-color').evaluate((el) => el.style.backgroundColor),
            'rgb(255, 0, 0)',
        );
        await page.locator('#css .brace-open').click();
        assert.equal(await page.locator('#css .brace-selected').count(), 2);
        // Keep the machine clipboard private.
        await page.evaluate(() =>
            Object.defineProperty(navigator, 'clipboard', {
                value: {
                    writeText: async (text) => {
                        window.copied = text;
                    },
                },
            }),
        );
        await page.locator('#css .toolbar .code-copy-button').click();
        assert.equal(await page.evaluate(() => window.copied), 'a { color: #ff0000; }');
        await checkTypography(page);
        console.log('Frontend highlighting, Twig, plugins and theme passed', file);
    }
}

async function checkTypography(page) {
    const fonts = (section) =>
        page.locator(`#${section} pre, #${section} code`).evaluateAll((nodes) =>
            nodes.map((node) => {
                const style = getComputedStyle(node);
                return [style.fontFamily, style.fontSize];
            }),
        );
    const stylesheet = {content: '.code-highlighter-wrapper { --code-highlighter-font-family: serif; }'};
    const fallback = ['serif', '14px'];
    const bundled = ['monospace', '14px'];
    assert.deepEqual(await fonts('direct'), [bundled, bundled]);
    await page.addStyleTag(stylesheet);
    assert.deepEqual(await fonts('direct'), [fallback, fallback]);

    const fs = require('fs');
    const config = 'config/code-highlighter.php';
    assert.match(process.cwd(), /^\/tmp\/chcp\.[a-zA-Z0-9]{8}$/);
    fs.writeFileSync(config, `<?php return ['*' => ['fontFamily' => '"JetBrains Mono", monospace']];`, {flag: 'wx'});
    try {
        await page.reload();
        await page.waitForSelector('#direct .token.keyword');
        await page.addStyleTag(stylesheet);
        const configured = ['"JetBrains Mono", monospace', '14px'];
        for (const section of ['direct', 'explicit', 'css']) {
            assert.deepEqual(await fonts(section), [configured, configured]);
        }
        const override = ['Consolas', '16px'];
        assert.deepEqual(await fonts('override'), [override, override]);
        assert.deepEqual(await fonts('stylesheet'), [fallback, fallback]);
    } finally {
        fs.unlinkSync(config);
    }
}
