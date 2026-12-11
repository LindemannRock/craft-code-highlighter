import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chmodSync, copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const hook = fileURLToPath(new URL('../.githooks/pre-commit', import.meta.url));
const handle = 'code-highlighter';
const workspaceCi = `exec cd plugins/${handle} && composer ci`;
const standalone = ['check-platform-reqs --no-interaction', 'check-quality-platform', 'ci'];

function checkHook({workspace, missingDdev = false, fail = '', status, expected}) {
    const root = realpathSync(mkdtempSync(path.join(tmpdir(), handle + '-hook-')));
    const cleanup = () => rmSync(root, {recursive: true, force: true});
    const signals = new Map([['SIGHUP', 129], ['SIGINT', 130], ['SIGTERM', 143]].map(
        ([signal, code]) => [signal, () => process.exit(code)],
    ));
    process.once('exit', cleanup);
    for (const [signal, stop] of signals) process.once(signal, stop);
    try {
        const pkg = path.join(root, workspace ? 'plugins' : 'clones', handle);
        const bin = path.join(root, 'bin');
        const hooks = path.join(pkg, '.githooks');
        const log = path.join(root, 'calls');
        mkdirSync(hooks, {recursive: true});
        mkdirSync(bin);
        copyFileSync(hook, path.join(hooks, 'pre-commit'));
        writeFileSync(path.join(pkg, 'sentinel.php'), '<?php // original bytes\n');
        if (workspace) {
            mkdirSync(path.join(root, '.ddev'));
            writeFileSync(path.join(root, '.ddev/config.yaml'), 'php_version: "8.3"\n');
        }
        writeFileSync(log, '');
        symlinkSync('/usr/bin/dirname', path.join(bin, 'dirname'));
        for (const cmd of ['ddev', 'composer', 'php']) {
            if (cmd === 'ddev' && missingDdev) continue;
            const stub = path.join(bin, cmd);
            writeFileSync(stub, '#!/bin/sh\nprintf "%s|%s|%s\\n" "$PWD" "${0##*/}" "$*" >> "$LOG"\nif [ "$*" = "$FAIL" ]; then exit 37; fi\n');
            chmodSync(stub, 0o755);
        }
        const result = spawnSync('/bin/bash', [path.join(hooks, 'pre-commit')], {
            cwd: root, env: {PATH: bin, LOG: log, FAIL: fail}, encoding: 'utf8',
        });
        assert.equal(result.status, status, result.stderr);
        const calls = readFileSync(log, 'utf8').trimEnd();
        assert.deepEqual(calls ? calls.split('\n') : [],
            expected.map(args => workspace ? `${root}|ddev|${args}` : `${pkg}|composer|${args}`));
        assert.deepEqual(readdirSync(pkg).sort(), ['.githooks', 'sentinel.php']);
        assert.deepEqual(readdirSync(hooks), ['pre-commit']);
        assert.deepEqual(readFileSync(path.join(hooks, 'pre-commit')), readFileSync(hook));
        assert.equal(readFileSync(path.join(pkg, 'sentinel.php'), 'utf8'), '<?php // original bytes\n');
    } finally {
        cleanup();
        process.removeListener('exit', cleanup);
        for (const [signal, stop] of signals) process.removeListener(signal, stop);
    }
}

test('workspace runs only composer ci through DDEV', () =>
    checkHook({workspace: true, status: 0, expected: [workspaceCi]}));
test('workspace returns the DDEV failure', () =>
    checkHook({workspace: true, fail: workspaceCi, status: 37, expected: [workspaceCi]}));
test('workspace requires DDEV when host tools are available', () =>
    checkHook({workspace: true, missingDdev: true, status: 127, expected: []}));
test('standalone checks platform and quality-tool compatibility before CI', () =>
    checkHook({workspace: false, status: 0, expected: standalone}));
for (const [index, step] of standalone.entries()) {
    test(`standalone stops and returns the failure from ${step}`, () =>
        checkHook({workspace: false, fail: step, status: 37, expected: standalone.slice(0, index + 1)}));
}
