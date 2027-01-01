(function () {
    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    registerCode1Component('code1-rich-text-editor', {
        props: {
            modelValue: {
                default: ''
            },
            rows: {
                type: Number,
                default: 4
            },
            disabled: {
                type: Boolean,
                default: false
            },
            placeholder: {
                type: String,
                default: ''
            }
        },
        emits: ['update:modelValue'],
        data() {
            return {
                mode: 'html',
                lastEmitted: null,
                savedRange: null
            };
        },
        computed: {
            normalizedValue() {
                const value = this.modelValue;
                return value == null ? '' : String(value);
            },
            editorMinHeight() {
                const rows = Math.max(1, Number(this.rows) || 4);
                return (rows * 20 + 18) + 'px';
            }
        },
        watch: {
            modelValue() {
                if (this.mode !== 'rich') return;
                if (this.normalizedValue === this.lastEmitted) return;
                this.setEditorHtml(this.normalizedValue);
            }
        },
        methods: {
            emitValue(value) {
                const next = value == null ? '' : String(value);
                this.lastEmitted = next;
                if (next !== this.normalizedValue) {
                    this.$emit('update:modelValue', next);
                }
            },
            onRawInput(event) {
                this.emitValue(event.target.value);
            },
            readEditorHtml() {
                const editor = this.$refs.editor;
                if (!editor) return '';
                let html = editor.innerHTML || '';
                if (html === '<br>' || html === '<div><br></div>') html = '';
                return html;
            },
            syncFromEditor() {
                if (this.mode !== 'rich' || !this.$refs.editor) return;
                this.emitValue(this.readEditorHtml());
            },
            setEditorHtml(value) {
                const editor = this.$refs.editor;
                if (!editor) return;
                editor.innerHTML = value == null ? '' : String(value);
            },
            setMode(nextMode) {
                if (nextMode === this.mode) return;
                if (this.mode === 'rich' && nextMode === 'html') {
                    this.syncFromEditor();
                }
                this.mode = nextMode;
                if (nextMode === 'rich') {
                    this.$nextTick(() => {
                        this.setEditorHtml(this.normalizedValue);
                        this.lastEmitted = this.normalizedValue;
                        if (!this.disabled && this.$refs.editor) {
                            this.$refs.editor.focus();
                        }
                    });
                }
            },
            saveSelection() {
                const editor = this.$refs.editor;
                const selection = window.getSelection();
                if (!editor || !selection || selection.rangeCount === 0) return;
                const range = selection.getRangeAt(0);
                if (editor.contains(range.commonAncestorContainer)) {
                    this.savedRange = range.cloneRange();
                }
            },
            restoreSelection() {
                const editor = this.$refs.editor;
                if (!editor) return;
                editor.focus();
                if (!this.savedRange) return;
                const selection = window.getSelection();
                if (!selection) return;
                selection.removeAllRanges();
                selection.addRange(this.savedRange);
            },
            execCommand(command, value) {
                if (this.disabled || this.mode !== 'rich' || !this.$refs.editor) return;
                this.restoreSelection();
                try {
                    document.execCommand('styleWithCSS', false, false);
                } catch (err) {}
                document.execCommand(command, false, value == null ? null : value);
                this.syncFromEditor();
                this.saveSelection();
            },
            makeLink() {
                if (this.disabled || this.mode !== 'rich' || !this.$refs.editor) return;
                this.restoreSelection();
                const selection = window.getSelection();
                if (!selection || selection.rangeCount === 0 || !this.$refs.editor.contains(selection.anchorNode)) {
                    alert('Click inside the text field first, then choose the text you want to link.');
                    return;
                }
                const url = window.prompt('Link URL:', 'https://');
                if (!url) return;
                if (selection.isCollapsed) {
                    const label = window.prompt('Link text:', url);
                    if (!label) return;
                    this.restoreSelection();
                    document.execCommand('insertHTML', false, '<a href="' + escapeHtml(url) + '">' + escapeHtml(label) + '</a>');
                } else {
                    this.restoreSelection();
                    document.execCommand('createLink', false, url);
                }
                this.syncFromEditor();
                this.saveSelection();
            },
            clearFormatting() {
                this.execCommand('removeFormat');
            }
        },
        template: `
        <div class="code1-rte" :class="{ 'is-disabled': disabled }">
            <div class="code1-rte-bar">
                <div v-if="mode === 'rich'" class="code1-rte-toolbar" role="toolbar" aria-label="Text formatting">
                    <button type="button" class="code1-rte-btn" title="Bold (Ctrl+B)" aria-label="Bold"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="execCommand('bold')"><strong>B</strong></button>
                    <button type="button" class="code1-rte-btn" title="Italic (Ctrl+I)" aria-label="Italic"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="execCommand('italic')"><em>I</em></button>
                    <button type="button" class="code1-rte-btn" title="Underline (Ctrl+U)" aria-label="Underline"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="execCommand('underline')"><u>U</u></button>
                    <button type="button" class="code1-rte-btn" title="Strikethrough" aria-label="Strikethrough"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="execCommand('strikeThrough')"><s>S</s></button>
                    <button type="button" class="code1-rte-btn" title="Bulleted list" aria-label="Bulleted list"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="execCommand('insertUnorderedList')">•</button>
                    <button type="button" class="code1-rte-btn" title="Numbered list" aria-label="Numbered list"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="execCommand('insertOrderedList')">1.</button>
                    <button type="button" class="code1-rte-btn" title="Insert link" aria-label="Insert link"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="makeLink">Link</button>
                    <button type="button" class="code1-rte-btn" title="Clear formatting" aria-label="Clear formatting"
                            :disabled="disabled" @mousedown.prevent="saveSelection" @click="clearFormatting">Clear</button>
                </div>
                <div v-else class="code1-rte-hint">HTML source</div>
                <div class="code1-rte-modes" role="group" aria-label="Editor mode">
                    <button type="button" class="code1-rte-mode-btn" :class="{ 'is-active': mode === 'html' }"
                            :aria-pressed="mode === 'html'" @click="setMode('html')">HTML</button>
                    <button type="button" class="code1-rte-mode-btn" :class="{ 'is-active': mode === 'rich' }"
                            :aria-pressed="mode === 'rich'" @click="setMode('rich')">Rich text</button>
                </div>
            </div>
            <textarea v-if="mode === 'html'"
                      :value="normalizedValue"
                      :disabled="disabled"
                      :rows="rows"
                      :placeholder="placeholder"
                      class="block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                      @input="onRawInput"></textarea>
            <div v-else
                 ref="editor"
                 class="code1-rte-editor"
                 role="textbox"
                 aria-multiline="true"
                 :contenteditable="disabled ? 'false' : 'true'"
                 :data-placeholder="placeholder"
                 :style="{ minHeight: editorMinHeight }"
                 @input="syncFromEditor"
                 @blur="syncFromEditor"></div>
        </div>
        `
    });
})();
