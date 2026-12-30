/**
 * Code Highlighter Field
 *
 * Provides syntax-highlighted code editing in Craft CP.
 * Uses bililiteRange v4.01 for contenteditable handling (MIT License).
 * https://github.com/dwachss/bililiteRange
 *
 * @copyright Copyright (c) 2026 LindemannRock
 */

;(function() {
    'use strict';

    // Prism can also highlight automatically after field initialization. Keep the
    // final line selectable on every pass without putting padding in the buffer.
    if (typeof Prism !== 'undefined') {
        Prism.hooks.add('complete', function(env) {
            if (!env.element.matches('.code-highlighter-field code[contenteditable]')) {
                return;
            }

            // Prism encodes nonbreaking spaces as spaces. Restore the original
            // text inside the tokens before the next edit reads the buffer.
            if (env.code.includes('\u00a0')) {
                var walker = document.createTreeWalker(env.element, NodeFilter.SHOW_TEXT);
                var offset = 0;
                while (walker.nextNode()) {
                    var node = walker.currentNode;
                    node.data = env.code.slice(offset, offset + node.length);
                    offset += node.length;
                }
            }

            if (env.code.endsWith('\n')) {
                env.element.appendChild(document.createElement('br'));
            }
        });
    }

    /**
     * Initialize a Code Highlighter field.
     *
     * @param {HTMLElement} fieldEl - The .code-highlighter-field container
     */
    window.initCodeHighlighterField = function(fieldEl) {
        var codeEl = fieldEl.querySelector('code');
        var textarea = fieldEl.querySelector('textarea');

        if (!codeEl || !textarea) {
            console.warn('Code Highlighter: Missing code or textarea element');
            return;
        }

        // Initialize bililiteRange on the contenteditable element
        var rng = bililiteRange(codeEl);

        // Enable autoindent (from lines extension)
        rng.data.autoindent = true;

        // Enable undo/redo — pass false to skip built-in key handler
        // (it only checks ctrlKey, not metaKey, so Cmd+Z fails on macOS)
        rng.initUndo(false);

        // Highlight a snapshot without disturbing the range used by undo or paste.
        function highlight() {
            var selection = rng.clone().bounds('selection');
            if (typeof Prism !== 'undefined') {
                Prism.highlightElement(codeEl);
            }
            selection.select();
        }

        highlight();
        codeEl.addEventListener('code-language-change', highlight);

        // Native edits and bililiteRange paste, indentation and history all emit input.
        rng.listen('input', function() {
            var content = rng.all();
            highlight();
            if (textarea.value === content) {
                return;
            }

            textarea.value = content;
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.dispatchEvent(new Event('change', { bubbles: true }));
        });

        // Handle keyboard shortcuts
        codeEl.addEventListener('keydown', function(e) {
            // Tab — insert tab character
            if (e.keyCode === 9 && !e.ctrlKey && !e.metaKey) {
                e.preventDefault();
                rng.bounds('selection').sendkeys('{tab}').select();
                return;
            }

            // Cmd/Ctrl + [ — unindent
            if (e.keyCode === 219 && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                rng.bounds('selection').unindent();
                return;
            }

            // Cmd/Ctrl + ] — indent
            if (e.keyCode === 221 && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                rng.bounds('selection').indent('\t');
                return;
            }

            // Cmd/Ctrl + Z — undo
            if (e.keyCode === 90 && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
                e.preventDefault();
                rng.undo();
                return;
            }

            // Cmd/Ctrl + Y — redo
            if (e.keyCode === 89 && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                rng.redo();
                return;
            }

            // Cmd/Ctrl + Shift + Z — redo (macOS convention)
            if (e.keyCode === 90 && (e.ctrlKey || e.metaKey) && e.shiftKey) {
                e.preventDefault();
                rng.redo();
                return;
            }
        });
    };

})();
