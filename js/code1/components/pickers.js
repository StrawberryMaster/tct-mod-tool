const longDescriptionFieldMethods = {
    isLongDescriptionWrapped(value) {
        return TCTCode1Data.isLongDescriptionWrapped(value);
    },
    longDescriptionText(value) {
        const unwrapped = TCTCode1Data.unwrapLongDescription(value);
        return unwrapped == null ? '' : unwrapped;
    },
    setLongDescriptionWrapped(fields, key, wrapped) {
        fields[key] = TCTCode1Data.setLongDescriptionWrapped(fields[key], wrapped);
    },
    onLongDescriptionInput(fields, key, event) {
        fields[key] = TCTCode1Data.updateLongDescriptionText(fields[key], event.target.value);
    },
    onLongDescriptionValue(fields, key, value) {
        fields[key] = TCTCode1Data.updateLongDescriptionText(fields[key], value);
    }
};

registerCode1Component('code1-toolbar', {
    data() {
        return {
            currentTheme: (window.getCurrentTheme && window.getCurrentTheme()) || 'light',
            localAutosaveEnabled: window.code1_autosaveEnabled,
            clipboardText: 'Copy to Clipboard',
            selectedTemplatePk: '',
            showImportModal: false,
            importText: '',
            showPresetsModal: false,
            code1Presets: [],
            newPresetName: '',
            newPresetDescription: '',
            showAddPreset: false,
            editingPreset: null,
            editPresetName: '',
            editPresetDescription: ''
        };
    },
    created() {
        this.syncThemeState();
        try {
            const savedPk = localStorage.getItem('code1_selectedTemplatePk');
            if (savedPk) this.selectedTemplatePk = savedPk;
        } catch (e) {}
        this.ensurePresetsLoaded();
    },
    template: `
    <div>
        <div class="space-y-3">
            <div>
                <label class="block text-sm font-medium mb-1" style="color: var(--app-text)">Template ({{$TCT.templates.length}}):</label>
                <select :value="selectedTemplatePk" @change="loadTemplate" class="w-full p-2 border rounded-sm text-sm" style="background: var(--muted-surface); border-color: var(--border-color);">
                    <option value="">-- Select scenario --</option>
                    <option v-for="t in $TCT.templates" :key="t.pk" :value="t.pk">{{t.fields.display_year || t.fields.year}}</option>
                </select>
                <p class="text-xs italic mt-1" style="color: var(--utility-text-gray)">Choosing a template overwrites current work.</p>
            </div>
            <input ref="code1ImportFile" type="file" accept=".txt,.js,.json,.html,text/plain,application/javascript" class="hidden" @change="fileUploaded($event)">
            <div class="grid grid-cols-2 gap-2">
                <button class="theme-control w-full px-3 py-2 rounded-sm text-sm transition-colors" @click="openImport">Import Code 1</button>
                <button class="theme-control w-full px-3 py-2 rounded-sm text-sm transition-colors" @click="exportCode">Export Code 1</button>
                <button class="theme-control col-span-2 w-full px-3 py-2 rounded-sm text-sm transition-colors" @click="copyCode">{{ clipboardText }}</button>
            </div>
            <button class="theme-control theme-control--primary w-full px-3 py-2 rounded-sm text-sm transition-colors" @click="togglePresetsModal()">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 inline mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
                </svg>
                Code 1 presets ({{ code1Presets.length }})
            </button>
            <div class="grid grid-cols-2 gap-2">
                <button class="theme-control w-full px-3 py-2 rounded-sm text-sm transition-colors" @click="toggleAutosave()">{{localAutosaveEnabled ? "Disable autosave" : "Enable autosave"}}</button>
                <button class="theme-control w-full px-3 py-2 rounded-sm text-sm transition-colors text-left" @click="toggleThemeMode()">
                    <span class="block text-[11px] uppercase tracking-wide opacity-80">Theme</span>
                    <span class="block font-medium leading-tight">{{ getThemeDisplayName(currentTheme) }}</span>
                </button>
            </div>
            <a href="./index.html" class="theme-control theme-control--primary inline-flex w-full justify-center px-3 py-2 rounded-sm text-sm transition-colors">Code 2 tool here</a>
        </div>
        <div v-if="showPresetsModal" class="fixed inset-0 z-50">
            <div class="absolute inset-0 bg-black/50" @click="closePresets()" aria-hidden="true"></div>
            <div class="absolute inset-0 flex items-center justify-center p-4">
                <div class="theme-panel rounded-lg shadow-xl max-w-2xl w-full max-h-96 flex flex-col" role="dialog" aria-modal="true" aria-label="Code 1 presets">
                    <div class="theme-panel-header p-4 border-b flex justify-between items-center rounded-t-lg">
                        <h2 class="text-lg font-semibold">Code 1 presets</h2>
                        <button class="text-white/90 hover:text-white text-xl leading-none" @click="closePresets()" aria-label="Close">✕</button>
                    </div>
                    <div class="p-4 flex-1 overflow-y-auto">
                        <div class="mb-6">
                            <div class="flex justify-between items-center mb-2">
                                <h3 class="font-medium">Save current Code 1</h3>
                                <button @click="showAddPreset = !showAddPreset"
                                        class="theme-control theme-control--accent px-3 py-1 rounded hover:bg-gray-600">
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 inline mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                                    </svg>
                                    Save current
                                </button>
                            </div>
                            <div v-if="showAddPreset" class="mb-4 p-3 rounded border" style="background: var(--muted-surface);">
                                <div class="space-y-2">
                                    <input v-model="newPresetName"
                                           placeholder="Enter preset name..."
                                           class="w-full px-3 py-2 border rounded"
                                           @keyup.enter="saveCurrentAsPreset"
                                           maxlength="50">
                                    <textarea v-model="newPresetDescription"
                                              placeholder="Enter optional description..."
                                              class="w-full px-3 py-2 border rounded"
                                              rows="2"
                                              maxlength="200"></textarea>
                                    <div class="flex gap-2">
                                        <button @click="saveCurrentAsPreset"
                                                class="theme-control theme-control--primary px-3 py-1 rounded hover:bg-gray-600">
                                            Save preset
                                        </button>
                                        <button @click="cancelAddPreset"
                                                class="theme-control px-3 py-1 rounded hover:bg-gray-600">
                                            Cancel
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div>
                            <h3 class="font-medium mb-2">Saved presets ({{ code1Presets.length }})</h3>
                            <div v-if="code1Presets.length === 0" class="text-gray-500 italic text-center py-4">
                                No Code 1 presets saved yet. Create or import a Code 1, then save it as a preset.
                            </div>
                            <div v-else class="space-y-2">
                                <div v-for="preset in code1Presets" :key="preset.id"
                                     class="border rounded p-3 hover:bg-gray-50">
                                    <div v-if="editingPreset !== preset.id">
                                        <div class="flex justify-between items-start">
                                            <div class="flex-1">
                                                <h4 class="font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                                                    @click="loadPreset(preset)">
                                                    {{ preset.name }}
                                                </h4>
                                                <p v-if="preset.description" class="text-sm text-gray-600 mt-1">
                                                    {{ preset.description }}
                                                </p>
                                                <p class="text-xs text-gray-500 mt-1">
                                                    Created: {{ formatDate(preset.created) }}
                                                </p>
                                            </div>
                                            <div class="flex gap-1 ml-2">
                                                <button @click="startEditPreset(preset)"
                                                        class="text-gray-400 hover:text-blue-600 text-sm"
                                                        title="Edit preset">
                                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                </button>
                                                <button @click="deletePreset(preset.id)"
                                                        class="text-gray-400 hover:text-red-600 text-sm"
                                                        title="Delete preset">
                                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <div v-else class="space-y-2">
                                        <input v-model="editPresetName"
                                               class="w-full px-2 py-1 border rounded"
                                               @keyup.enter="savePresetEdit"
                                               @keyup.escape="cancelEditPreset"
                                               maxlength="50">
                                        <textarea v-model="editPresetDescription"
                                                  class="w-full px-2 py-1 border rounded"
                                                  rows="2"
                                                  @keyup.escape="cancelEditPreset"
                                                  maxlength="200"></textarea>
                                        <div class="flex gap-2">
                                            <button @click="savePresetEdit"
                                                    class="theme-control theme-control--primary px-2 py-1 text-sm rounded hover:bg-gray-600">
                                                Save
                                            </button>
                                            <button @click="cancelEditPreset"
                                                    class="theme-control px-2 py-1 text-sm rounded hover:bg-gray-600">
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        <div v-if="showImportModal" class="fixed inset-0 z-50">
            <div class="absolute inset-0 bg-black/50" @click="showImportModal=false"></div>
            <div class="absolute inset-0 flex items-center justify-center p-4">
                <div class="theme-panel p-6 rounded-lg shadow-xl w-full max-w-2xl flex flex-col" style="background: var(--utility-bg-white)">
                    <h2 class="text-xl font-bold mb-4" style="color: var(--app-text)">Import Code 1</h2>
                    <div class="flex justify-between items-center mb-3">
                        <p class="text-sm" style="color: var(--utility-text-gray)">Paste code below, or pick a file to import directly.</p>
                        <button @click="openImportFilePicker" class="theme-control px-3 py-1 rounded text-sm">Choose file</button>
                    </div>
                    <textarea v-model="importText" class="w-full h-64 p-2 border rounded mb-4 font-mono text-sm" style="background: var(--utility-input-bg); color: var(--utility-input-text); border-color: var(--utility-input-border);" placeholder="Paste your Code 1 here..."></textarea>
                    <div class="flex justify-end gap-2">
                        <button @click="showImportModal = false" class="theme-control px-4 py-2 rounded">Cancel</button>
                        <button @click="doImport" class="theme-control theme-control--primary px-4 py-2 rounded">Import</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    `,
    methods: {
        syncThemeState(){ this.currentTheme = (window.getCurrentTheme && window.getCurrentTheme()) || 'light'; },
        getThemeDisplayName(theme){
            const names = {'light':'Light','sepia':'Sepia','dark':'Dark','mallard':'Mallard','xp-olive':'Olive','xp-silver':'Silver','xp-zune':'Zune','xp-royale-dark':'Royale Dark'};
            return names[theme] || 'Light';
        },
        toggleThemeMode(){ if(window.toggleTheme) window.toggleTheme(); this.syncThemeState(); },
        toggleAutosave(){
            const newState = !window.code1_autosaveEnabled;
            const newStateStr = newState ? "true" : "false";
            if (window.TCTDB) {
                TCTDB.set('settings', 'code1_autosaveEnabled', newStateStr).catch(err=>{ console.warn("Failed to save code1_autosaveEnabled", err); localStorage.setItem("code1_autosaveEnabled", newStateStr); });
            } else { localStorage.setItem("code1_autosaveEnabled", newStateStr); }
            if (newState) {
                if (typeof window.code1StartAutosave === 'function') window.code1StartAutosave();
                if (typeof window.requestCode1AutosaveDebounced === 'function') window.requestCode1AutosaveDebounced(0);
            } else {
                try { if (window.code1StopAutosave) window.code1StopAutosave(); } catch(e){ console.warn(e); }
            }
            window.code1_autosaveEnabled = newState;
            this.localAutosaveEnabled = newState;
        },
        async copyCode(){
            const code = this.$TCT.exportCode1();
            try { await navigator.clipboard.writeText(code); this.clipboardText="Copied!"; setTimeout(()=> this.clipboardText="Copy to Clipboard",2000); } catch(err){ console.error("Failed to copy:",err); alert("Failed to copy, check console"); }
        },
        async loadTemplate(e){
            const pk = e.target.value;
            if (!pk) return;
            if (confirm("This will overwrite your current work. Continue?")) {
                const success = await this.$TCT.applyTemplate(pk);
                if (success) {
                    this.selectedTemplatePk = String(pk);
                    try { localStorage.setItem('code1_selectedTemplatePk', this.selectedTemplatePk); } catch (err) {}
                    this.$globalData.dataVersion++;
                    this.$globalData.selectedCandidate=0;
                    this.$globalData.selectedElection=0;
                } else {
                    e.target.value = this.selectedTemplatePk;
                }
            } else {
                e.target.value = this.selectedTemplatePk;
            }
        },
        clearSelectedTemplate(){
            this.selectedTemplatePk = '';
            try { localStorage.removeItem('code1_selectedTemplatePk'); } catch (err) {}
        },
        async ensurePresetsLoaded(){
            if (!window.TCTDB) return;
            try {
                const all = await TCTDB.getAll('code1_presets');
                this.code1Presets = (Array.isArray(all) ? all : []).slice().sort((a, b) => {
                    return String(b.created || '').localeCompare(String(a.created || ''));
                });
            } catch (err) {
                console.warn('Failed to load Code 1 presets:', err);
                this.code1Presets = [];
            }
        },
        async togglePresetsModal(){
            this.showPresetsModal = !this.showPresetsModal;
            if (this.showPresetsModal) {
                await this.ensurePresetsLoaded();
            } else {
                this.cancelAddPreset();
                this.cancelEditPreset();
            }
        },
        closePresets(){
            this.showPresetsModal = false;
            this.cancelAddPreset();
            this.cancelEditPreset();
        },
        async saveCurrentAsPreset(){
            if (!this.newPresetName.trim()) {
                alert('Please enter a preset name');
                return;
            }
            const modData = this.$TCT.exportCode1();
            if (!modData) {
                alert('No Code 1 data to save.');
                return;
            }
            const newPreset = {
                id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
                name: this.newPresetName.trim(),
                description: this.newPresetDescription.trim(),
                modData: modData,
                created: new Date().toISOString()
            };
            try {
                if (!window.TCTDB) throw new Error('Storage is unavailable');
                await TCTDB.set('code1_presets', undefined, newPreset);
                this.code1Presets.unshift(newPreset);
                this.cancelAddPreset();
                alert(`Code 1 preset "${newPreset.name}" saved successfully!`);
            } catch (err) {
                console.error('Failed to save Code 1 preset:', err);
                alert('Failed to save Code 1 preset. Storage may be full or unavailable.');
            }
        },
        loadPreset(preset){
            if (!preset || typeof preset.modData !== 'string' || !preset.modData.trim()) {
                alert('Invalid preset data');
                return;
            }
            if (!confirm(`Load Code 1 preset "${preset.name}"? This will replace your current Code 1.`)) return;
            try {
                if (!this.$TCT.loadCode1(preset.modData)) {
                    alert('Failed to load preset. Check the console for details.');
                    return;
                }
                this.clearSelectedTemplate();
                this.$globalData.selectedCandidate = 0;
                this.$globalData.selectedElection = 0;
                this.$globalData.dataVersion++;
                this.closePresets();
                alert(`Code 1 preset "${preset.name}" loaded successfully!`);
            } catch (err) {
                console.error('Error loading Code 1 preset:', err);
                alert('Failed to load preset: ' + (err && err.message ? err.message : err));
            }
        },
        async deletePreset(presetId){
            const preset = this.code1Presets.find(p => p.id === presetId);
            if (!preset) return;
            if (!confirm(`Are you sure you want to delete the Code 1 preset "${preset.name}"?`)) return;
            try {
                if (!window.TCTDB) throw new Error('Storage is unavailable');
                await TCTDB.delete('code1_presets', presetId);
                this.code1Presets = this.code1Presets.filter(p => p.id !== presetId);
            } catch (err) {
                console.error('Failed to delete Code 1 preset:', err);
                alert('Failed to delete preset. Check the console for details.');
            }
        },
        startEditPreset(preset){
            this.editingPreset = preset.id;
            this.editPresetName = preset.name;
            this.editPresetDescription = preset.description || '';
        },
        async savePresetEdit(){
            if (!this.editPresetName.trim()) {
                alert('Please enter a preset name');
                return;
            }
            const preset = this.code1Presets.find(p => p.id === this.editingPreset);
            if (preset) {
                const updated = {
                    ...preset,
                    name: this.editPresetName.trim(),
                    description: this.editPresetDescription.trim()
                };
                try {
                    if (!window.TCTDB) throw new Error('Storage is unavailable');
                    await TCTDB.set('code1_presets', undefined, updated);
                    const idx = this.code1Presets.findIndex(p => p.id === preset.id);
                    if (idx !== -1) this.code1Presets.splice(idx, 1, updated);
                } catch (err) {
                    console.error('Failed to update Code 1 preset:', err);
                    alert('Failed to update preset. Check the console for details.');
                    return;
                }
            }
            this.cancelEditPreset();
        },
        cancelEditPreset(){
            this.editingPreset = null;
            this.editPresetName = '';
            this.editPresetDescription = '';
        },
        cancelAddPreset(){
            this.showAddPreset = false;
            this.newPresetName = '';
            this.newPresetDescription = '';
        },
        formatDate(isoString){
            try { return new Date(isoString).toLocaleDateString(); } catch (err) { return 'Unknown'; }
        },
        exportCode(){
            const code = this.$TCT.exportCode1();
            const blob = new Blob([code], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href=url; a.download='code1.txt'; a.click(); URL.revokeObjectURL(url);
        },
        openImport(){ this.showImportModal=true; this.importText=''; },
        openImportFilePicker(){
            const input = this.$refs.code1ImportFile;
            if (input){ input.value=''; input.click(); }
        },
        fileUploaded(evt){
            const file = evt?.target?.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (loadEvt)=>{
                const text = loadEvt?.target?.result;
                if (typeof text !== 'string'){ alert('Error reading uploaded file!'); return; }
                this.importText = text;
                if (this.$TCT.loadCode1(text)){ this.showImportModal=false; this.clearSelectedTemplate(); this.$globalData.dataVersion++; alert('Import successful!'); } else { alert('Import failed. Check the console for details.'); }
            };
            reader.onerror = ()=> alert('Error reading uploaded file!');
            reader.readAsText(file,'UTF-8');
        },
        doImport(){
            if (this.$TCT.loadCode1(this.importText)){ this.showImportModal=false; this.clearSelectedTemplate(); this.$globalData.dataVersion++; alert("Import successful!"); } else { alert("Import failed. Check the console for details."); }
        }
    }
});

registerCode1Component('code1-mode-picker', {
    template: `
    <div class="theme-panel shadow-lg rounded-lg mx-4 mb-4 border">
        <div class="theme-panel-header p-3 rounded-t-lg"><h3 class="font-semibold text-sm">Sections</h3></div>
        <div class="p-3 flex flex-col gap-2">
            <button v-for="m in modes" :key="m.id" @click="setMode(m.id)"
                :class="['w-full px-3 py-2 rounded-sm text-sm font-medium transition text-left', $globalData.mode === m.id ? 'theme-control--primary' : 'theme-control']"
            >{{ m.label }}</button>
        </div>
    </div>
    `,
    data(){ return { modes: [ { id: 'ELECTION', label: 'Election' }, { id: 'CANDIDATE', label: 'Candidates' }, { id: 'RUNNING_MATE', label: 'Running mates' }, { id: 'THEME', label: 'Theme' }, { id: 'MOD_BOX', label: 'Mod box' }, { id: 'SETTINGS', label: 'Global params' } ] }; },
    methods: { setMode(mode){ this.$globalData.mode = mode; } }
});
registerCode1Component('mode-picker', { template: `<code1-mode-picker></code1-mode-picker>` });

registerCode1Component('election-editor', {
    template: `
    <div class="space-y-4">
        <h3 class="text-lg font-bold border-b pb-1">Election details</h3>
        <div v-for="(election, index) in $TCT.elections" :key="index" class="space-y-4">
            <div>
                <label class="block text-sm font-medium text-gray-700">Display year</label>
                <input v-model="election.fields.display_year" type="text" class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
            </div>
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700">Year</label>
                    <input v-model.number="election.fields.year" type="number" class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700">PK (ID)</label>
                    <input :value="election.pk" @change="changeElectionPk(election, $event)" type="number" class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                </div>
            </div>
            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700">Electoral votes to win</label>
                    <input v-model.number="election.fields.winning_electoral_vote_number" type="number" class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Image URL</label>
                <input v-model="election.fields.image_url" type="text" class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Advisor images URL</label>
                <input v-model="election.fields.advisor_url" type="text" class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
                <p class="mt-1 text-xs text-gray-500">URL for the advisor images shown during the campaign.</p>
            </div>
            <div>
                <div class="flex items-center justify-between gap-2">
                    <label class="block text-sm font-medium text-gray-700">Summary (HTML)</label>
                    <label class="inline-flex items-center gap-1 text-xs text-gray-600 cursor-pointer select-none" title="Put the summary in a fixed-height scrollable box for long descriptions">
                        <input type="checkbox"
                               class="h-4 w-4 text-blue-600 border-gray-300 rounded"
                               :checked="isLongDescriptionWrapped(election.fields.summary)"
                               @change="setLongDescriptionWrapped(election.fields, 'summary', $event.target.checked)">
                        <span>Scroll box</span>
                    </label>
                </div>
                <code1-rich-text-editor
                    :model-value="longDescriptionText(election.fields.summary)"
                    @update:model-value="onLongDescriptionValue(election.fields, 'summary', $event)"
                    :rows="5"></code1-rich-text-editor>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Site description <span class="font-normal text-gray-500">(for Campaign Trail Showcase)</span></label>
                <code1-rich-text-editor v-model="election.fields.site_description" :rows="3"></code1-rich-text-editor>
                <div class="mt-2 rounded border border-dashed border-gray-300 bg-gray-50 p-3 text-sm text-gray-500">
                    <template v-if="!election.fields.site_description || !election.fields.site_description.trim()">
                        Leave this section blank to use the <span class="font-medium">Summary</span> section above on the Campaign Trail Showcase modboxes. In most cases, this can be left blank.
                    </template>
                    <template v-else>
                        This section will be shown on the Campaign Trail Showcase modboxes <span class="font-medium">instead of</span> the summary text. Clear this field to fall back to the summary.
                    </template>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <input id="has_visits" type="checkbox" :checked="election.fields.has_visits === 1" @change="setHasVisits(election, $event)" class="h-4 w-4 text-blue-600 border-gray-300 rounded">
                <label for="has_visits" class="text-sm font-medium text-gray-700">Enable state visits</label>
            </div>
            <div class="flex items-center gap-2">
                <input id="recommended_reading_enabled" type="checkbox" v-model="election.fields.recommended_reading_enabled" class="h-4 w-4 text-blue-600 border-gray-300 rounded">
                <label for="recommended_reading_enabled" class="text-sm font-medium text-gray-700">Enable Recommended Reading section</label>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Recommended reading (HTML)</label>
                <code1-rich-text-editor v-model="election.fields.recommended_reading" :disabled="!election.fields.recommended_reading_enabled" :rows="5"></code1-rich-text-editor>
                <div v-if="!election.fields.recommended_reading_enabled" class="mt-2 rounded border border-dashed border-gray-300 bg-gray-50 p-3 text-sm text-gray-500">
                    Recommended Reading is disabled. Enable it to display this tab's contents after finishing a playthrough.
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Credits</label>
                <input v-model="$TCT.credits" type="text" class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500">
            </div>
        </div>
    </div>
    `,
    methods: {
        ...longDescriptionFieldMethods,
        setHasVisits(election, event) {
            election.fields.has_visits = event.target.checked ? 1 : 0;
        },
        changeElectionPk(election, event) {
            const newPk = Number(event.target.value);
            const oldPk = election.pk;
            if (!isNaN(newPk) && newPk !== oldPk) {
                this.$TCT.changePk('election', oldPk, newPk);
            } else if (isNaN(newPk)) {
                event.target.value = oldPk;
            }
        }
    }
});

registerCode1Component('candidate-editor', {
    template: `
    <div class="space-y-4">
        <div class="flex justify-between items-center border-b pb-1">
            <h3 class="text-lg font-bold">Candidates</h3>
            <button @click="addCandidate" class="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700">+ Add candidate</button>
        </div>

        <div v-if="visibleCandidates.length === 0" class="text-sm text-gray-500 italic py-4">
            No candidates defined. Running mates are shown in the Running mates tab.
        </div>

        <div class="flex flex-wrap gap-2 mb-4">
            <button v-for="(cand, index) in visibleCandidates" :key="cand.pk"
                @click="selectedIdx = index"
                :class="['px-2 py-1 rounded text-xs', selectedIdx === index ? 'bg-blue-600 text-white' : 'bg-gray-200']"
            >
                {{ cand.fields.last_name || 'New Candidate' }} ({{ cand.pk }})
            </button>
        </div>

        <div v-if="currentCand" class="space-y-4 p-4 border rounded bg-gray-50 relative">
            <div class="flex gap-2 items-center mb-2">
                <label class="text-sm font-medium text-gray-700">PK:</label>
                <input :value="currentCand.pk" @change="changeCandidatePk($event)" type="number" class="w-24 rounded border-gray-300 text-sm">
                <button @click="deleteCandidate" class="ml-auto inline-flex items-center justify-center text-red-600 hover:text-red-800" title="Delete candidate">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
                    </svg>
                </button>
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700">First name</label>
                    <input v-model="currentCand.fields.first_name" type="text" class="mt-1 block w-full rounded border-gray-300">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700">Last name</label>
                    <input v-model="currentCand.fields.last_name" type="text" class="mt-1 block w-full rounded border-gray-300">
                </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700">Party</label>
                    <input v-model="currentCand.fields.party" type="text" class="mt-1 block w-full rounded border-gray-300">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700">Home state</label>
                    <input v-model="currentCand.fields.state" type="text" class="mt-1 block w-full rounded border-gray-300">
                </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700">Color hex</label>
                    <div class="flex gap-2 items-center">
                        <input v-model="currentCand.fields.color_hex" type="text" class="mt-1 block w-full rounded border-gray-300 font-mono">
                        <input v-model="currentCand.fields.color_hex" type="color" class="mt-1 h-8 w-8 border rounded">
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700">Secondary color hex</label>
                    <div class="flex gap-2 items-center">
                        <input v-model="currentCand.fields.secondary_color_hex" type="text" class="mt-1 block w-full rounded border-gray-300 font-mono">
                        <input v-model="currentCand.fields.secondary_color_hex" type="color" class="mt-1 h-8 w-8 border rounded">
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div>
                    <div class="flex items-center gap-1">
                        <label class="block text-sm font-medium text-gray-700">Priority</label>
                        <span class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gray-300 text-gray-700 text-[10px] font-bold cursor-help select-none" title="Sets the display order on the overall results screen (tracking polls, election night, and final results). Lower numbers come first: a candidate with priority 3 will always appear below a candidate with priority 1, even if they have more EVs or popular votes." aria-label="What is priority?">?</span>
                    </div>
                    <input v-model.number="currentCand.fields.priority" type="number" step="1" class="mt-1 block w-full rounded border-gray-300">
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700">Is playable?</label>
                    <select v-model.number="currentCand.fields.is_active" class="mt-1 block w-full rounded border-gray-300">
                        <option :value="1">Yes</option>
                        <option :value="0">No</option>
                    </select>
                </div>
            </div>

            <div>
                <label class="block text-sm font-medium text-gray-700">Image URL</label>
                <input v-model="currentCand.fields.image_url" type="text" class="mt-1 block w-full rounded border-gray-300">
            </div>

            <div>
                <div class="flex items-center justify-between gap-2">
                    <label class="block text-sm font-medium text-gray-700">Description (HTML)</label>
                    <label class="inline-flex items-center gap-1 text-xs text-gray-600 cursor-pointer select-none" title="Put the description in a fixed-height scrollable box for long descriptions">
                        <input type="checkbox"
                               class="h-4 w-4 text-blue-600 border-gray-300 rounded"
                               :checked="isLongDescriptionWrapped(currentCand.fields.description)"
                               @change="setLongDescriptionWrapped(currentCand.fields, 'description', $event.target.checked)">
                        <span>Scroll box</span>
                    </label>
                </div>
                <code1-rich-text-editor
                    :model-value="longDescriptionText(currentCand.fields.description)"
                    @update:model-value="onLongDescriptionValue(currentCand.fields, 'description', $event)"
                    :rows="4"></code1-rich-text-editor>
            </div>

            <div>
                <div class="flex items-center justify-between gap-2">
                    <label class="block text-sm font-medium text-gray-700">Running mate description (HTML; if applicable)</label>
                    <label class="inline-flex items-center gap-1 text-xs text-gray-600 cursor-pointer select-none" title="Put the running mate description in a fixed-height scrollable box for long descriptions">
                        <input type="checkbox"
                               class="h-4 w-4 text-blue-600 border-gray-300 rounded"
                               :checked="isLongDescriptionWrapped(currentCand.fields.description_as_running_mate)"
                               @change="setLongDescriptionWrapped(currentCand.fields, 'description_as_running_mate', $event.target.checked)">
                        <span>Scroll box</span>
                    </label>
                </div>
                <code1-rich-text-editor
                    :model-value="longDescriptionText(currentCand.fields.description_as_running_mate)"
                    @update:model-value="onLongDescriptionValue(currentCand.fields, 'description_as_running_mate', $event)"
                    :rows="4"></code1-rich-text-editor>
            </div>

             <div>
                <label class="block text-sm font-medium text-gray-700">Victory message</label>
                <code1-rich-text-editor v-model="currentCand.fields.electoral_victory_message" :rows="2"></code1-rich-text-editor>
            </div>

            <div>
                <label class="block text-sm font-medium text-gray-700">Loss message</label>
                <code1-rich-text-editor v-model="currentCand.fields.electoral_loss_message" :rows="2"></code1-rich-text-editor>
            </div>
        </div>
    </div>
    `,
    data() {
        return {
            selectedIdx: 0
        };
    },
    computed: {
        visibleCandidates() {
            return this.$TCT.candidates.filter(c => !c.fields.running_mate);
        },
        currentCand() {
            return this.visibleCandidates[this.selectedIdx];
        }
    },
    methods: {
        ...longDescriptionFieldMethods,
        addCandidate() {
            const maxPk = Math.max(...this.$TCT.candidates.map(c => c.pk), 0);
            this.$TCT.candidates.push({
                "model": "campaign_trail.candidate",
                "pk": maxPk + 1,
                "fields": {
                    "first_name": "New",
                    "last_name": "Candidate",
                    "election": this.$TCT.elections[0].pk,
                    "party": "Party",
                    "state": "State",
                    "priority": 1,
                    "description": "Candidate description here.",
                    "color_hex": "#CCCCCC",
                    "secondary_color_hex": null,
                    "is_active": 1,
                    "image_url": "",
                    "electoral_victory_message": "Winner!",
                    "electoral_loss_message": "Loser!",
                    "no_electoral_majority_message": "Majority?",
                    "description_as_running_mate": null,
                    "candidate_score": 1,
                    "running_mate": false
                }
            });
            this.selectedIdx = this.visibleCandidates.length - 1;
        },
        deleteCandidate() {
            const cand = this.currentCand;
            if (!cand || this.visibleCandidates.length <= 1) return;
            if (confirm(`Are you sure you want to delete ${cand.fields.first_name} ${cand.fields.last_name}?`)) {
                const fullIdx = this.$TCT.candidates.indexOf(cand);
                if (fullIdx !== -1) this.$TCT.candidates.splice(fullIdx, 1);
                // remove running mate links pointing at nonexistent candidates
                for (let i = this.$TCT.running_mates.length - 1; i >= 0; i--) {
                    const rm = this.$TCT.running_mates[i];
                    if (rm.fields.candidate === cand.pk || rm.fields.running_mate === cand.pk) {
                        this.$TCT.running_mates.splice(i, 1);
                    }
                }
                this.$TCT.sanitizeRunningMates();
                this.selectedIdx = Math.max(0, this.selectedIdx - 1);
            }
        },
        changeCandidatePk(event) {
            const cand = this.currentCand;
            if (!cand) return;
            const newPk = Number(event.target.value);
            const oldPk = cand.pk;
            if (!isNaN(newPk) && newPk !== oldPk) {
                this.$TCT.changePk('candidate', oldPk, newPk);
            } else if (isNaN(newPk)) {
                event.target.value = oldPk;
            }
        }
    }
});

registerCode1Component('running-mate-editor', {
    template: `
    <div class="space-y-4">
        <div class="flex justify-between items-center border-b pb-1">
            <h3 class="text-lg font-bold">Running mates</h3>
            <button @click="addRunningMate" class="px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700">+ Add running mate</button>
        </div>

        <div class="flex flex-wrap gap-2 mb-4">
            <button v-for="(rm, index) in $TCT.running_mates" :key="rm.pk"
                @click="selectedIdx = index"
                :class="['px-2 py-1 rounded text-xs', selectedIdx === index ? 'bg-blue-600 text-white' : 'bg-gray-200']"
            >
                {{ runningMateName(rm) }} ({{ rm.pk }})
            </button>
        </div>

        <div v-if="currentRm" class="space-y-4 p-4 border rounded bg-gray-50 relative">
            <div class="flex gap-2 items-center mb-2">
                <label class="text-sm font-medium text-gray-700">PK:</label>
                <input :value="currentRm.pk" @change="changeRunningMatePk($event)" type="number" class="w-24 rounded border-gray-300 text-sm">
                <button @click="deleteRunningMate" class="ml-auto inline-flex items-center justify-center text-red-600 hover:text-red-800" title="Delete running mate link">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" />
                    </svg>
                </button>
            </div>

            <div>
                <label class="block text-sm font-medium text-gray-700">Running mate for?</label>
                <select v-model.number="currentRm.fields.candidate" class="mt-1 block w-full rounded border-gray-300 sm:text-sm">
                    <option v-for="c in actualCandidates" :key="c.pk" :value="c.pk">{{c.fields.first_name}} {{c.fields.last_name}} ({{c.pk}})</option>
                </select>
            </div>

            <div v-if="rmCandidate" class="border-t pt-4 mt-4 space-y-4">
                <h4 class="text-md font-semibold text-gray-800">Running mate details</h4>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">First name</label>
                        <input v-model="rmCandidate.fields.first_name" type="text" class="mt-1 block w-full rounded border-gray-300">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700">Last name</label>
                        <input v-model="rmCandidate.fields.last_name" type="text" class="mt-1 block w-full rounded border-gray-300">
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">Party</label>
                        <input v-model="rmCandidate.fields.party" type="text" class="mt-1 block w-full rounded border-gray-300">
                    </div>
                    <div>
                        <label class="block text-sm font-medium text-gray-700">Home state</label>
                        <input v-model="rmCandidate.fields.state" type="text" class="mt-1 block w-full rounded border-gray-300">
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">Color hex</label>
                        <div class="flex gap-2 items-center">
                            <input v-model="rmCandidate.fields.color_hex" type="text" class="mt-1 block w-full rounded border-gray-300 font-mono">
                            <input v-model="rmCandidate.fields.color_hex" type="color" class="mt-1 h-8 w-8 border rounded">
                        </div>
                    </div>
                    <div>
                        <div class="flex items-center gap-1">
                            <label class="block text-sm font-medium text-gray-700">Priority</label>
                            <span class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-gray-300 text-gray-700 text-[10px] font-bold cursor-help select-none" title="Sets the display order on the overall results screen (tracking polls, election night, and final results). Lower numbers come first: a candidate with priority 3 will always appear below a candidate with priority 1, even if they have more EVs or popular votes." aria-label="What is priority?">?</span>
                        </div>
                        <input v-model.number="rmCandidate.fields.priority" type="number" step="1" class="mt-1 block w-full rounded border-gray-300">
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-medium text-gray-700">Image URL</label>
                    <input v-model="rmCandidate.fields.image_url" type="text" class="mt-1 block w-full rounded border-gray-300">
                </div>
                <div>
                    <div class="flex items-center justify-between gap-2">
                        <label class="block text-sm font-medium text-gray-700">Running mate description (HTML)</label>
                        <label class="inline-flex items-center gap-1 text-xs text-gray-600 cursor-pointer select-none" title="Put the running mate description in a fixed-height scrollable box for long descriptions">
                            <input type="checkbox"
                                   class="h-4 w-4 text-blue-600 border-gray-300 rounded"
                                   :checked="isLongDescriptionWrapped(rmCandidate.fields.description_as_running_mate)"
                                   @change="setLongDescriptionWrapped(rmCandidate.fields, 'description_as_running_mate', $event.target.checked)">
                            <span>Scroll box</span>
                        </label>
                    </div>
                    <code1-rich-text-editor
                        :model-value="longDescriptionText(rmCandidate.fields.description_as_running_mate)"
                        @update:model-value="onLongDescriptionValue(rmCandidate.fields, 'description_as_running_mate', $event)"
                        :rows="3"></code1-rich-text-editor>
                </div>
            </div>

            <div class="mt-2 text-xs text-gray-500 italic">
                Note: Ensure the running mate candidate is marked as 'Not Active' in the Candidates tab to appear correctly in game.
            </div>
        </div>

        <div v-if="$TCT.running_mates.length === 0" class="text-sm text-gray-500 italic py-4">
            No running mate links defined. Add one to link a candidate with their running mate.
        </div>
    </div>
    `,
    data() {
        return {
            selectedIdx: 0
        };
    },
    computed: {
        candidates() { return this.$TCT.candidates; },
        actualCandidates() { return this.$TCT.candidates.filter(c => !c.fields.running_mate); },
        currentRm() {
            return this.$TCT.running_mates[this.selectedIdx];
        },
        rmCandidate() {
            if (!this.currentRm) return null;
            return this.$TCT.candidates.find(c => c.pk === this.currentRm.fields.running_mate);
        }
    },
    methods: {
        ...longDescriptionFieldMethods,
        runningMateName(rm) {
            const cand = this.$TCT.candidates.find(c => c.pk === rm.fields.running_mate);
            return cand ? (cand.fields.last_name || 'Unknown') : 'Unknown';
        },
        addRunningMate() {
            const actualCands = this.actualCandidates;
            const maxPk = Math.max(...this.$TCT.running_mates.map(rm => rm.pk), 0);
            const maxCandidatePk = Math.max(...this.$TCT.candidates.map(c => c.pk), 0);
            const runningMatePk = maxCandidatePk + 1;
            const runningMate = {
                "model": "campaign_trail.candidate",
                "pk": runningMatePk,
                "fields": {
                    "first_name": "New",
                    "last_name": "Running Mate",
                    "election": this.$TCT.elections[0]?.pk,
                    "party": "Party",
                    "state": "State",
                    "priority": 1,
                    "description": "Running mate description here.",
                    "color_hex": "#CCCCCC",
                    "secondary_color_hex": null,
                    "is_active": 0,
                    "image_url": "",
                    "electoral_victory_message": "Winner!",
                    "electoral_loss_message": "Loser!",
                    "no_electoral_majority_message": "Majority?",
                    "description_as_running_mate": null,
                    "candidate_score": 1,
                    "running_mate": true
                }
            };
            this.$TCT.candidates.push(runningMate);
            this.$TCT.running_mates.push({
                "model": "campaign_trail.running_mate",
                "pk": maxPk + 1,
                "fields": {
                    "candidate": actualCands[0]?.pk,
                    "running_mate": runningMatePk
                }
            });
            this.selectedIdx = this.$TCT.running_mates.length - 1;
        },
        deleteRunningMate() {
            if (this.$TCT.running_mates.length === 0) return;
            if (confirm("Delete this running mate link?")) {
                const rm = this.$TCT.running_mates[this.selectedIdx];
                this.$TCT.running_mates.splice(this.selectedIdx, 1);
                this.selectedIdx = Math.max(0, this.selectedIdx - 1);
                // unmark the candidate as a running mate if nothing links to it anymore
                if (rm) {
                    const stillLinked = this.$TCT.running_mates.some(r => r.fields.running_mate === rm.fields.running_mate);
                    const cand = this.$TCT.candidates.find(c => c.pk === rm.fields.running_mate);
                    if (cand && !stillLinked) cand.fields.running_mate = false;
                }
            }
        },
        changeRunningMatePk(event) {
            const rm = this.currentRm;
            if (!rm) return;
            const newPk = Number(event.target.value);
            const oldPk = rm.pk;
            if (!isNaN(newPk) && newPk !== oldPk) {
                this.$TCT.changePk('running_mate', oldPk, newPk);
            } else if (isNaN(newPk)) {
                event.target.value = oldPk;
            }
        }
    }
});

registerCode1Component('theme-editor', {
    template: `
    <div class="space-y-4">
        <h3 class="text-lg font-bold border-b pb-1">Mod theme</h3>

        <div>
            <label class="block text-sm font-medium text-gray-700">Game title</label>
            <input v-model="jetData.gameTitle" type="text" class="mt-1 block w-full rounded border-gray-300">
        </div>

        <div>
            <label class="block text-sm font-medium text-gray-700">Custom quote <span class="font-normal text-gray-500">(optional, appears below title)</span></label>
            <input v-model="jetData.customQuote" type="text" class="mt-1 block w-full rounded border-gray-300">
        </div>

        <div>
            <label class="block text-sm font-medium text-gray-700">Banner image URL</label>
            <input type="text" v-model="jetData.bannerImageUrl" placeholder="https://..." class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200">
        </div>
        <div>
            <label class="block text-sm font-medium text-gray-700">Background image URL</label>
            <input type="text" v-model="jetData.backgroundImageUrl" placeholder="https://..." class="mt-1 block w-full rounded border-gray-300 shadow-sm focus:border-blue-500 focus:ring focus:ring-blue-200">
        </div>

        <div class="grid grid-cols-2 gap-4">
            <div>
                <label class="block text-sm font-medium text-gray-700">Header color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.headerColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.headerColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Header text color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.headerTextColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.headerTextColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Container color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.containerColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.containerColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Window color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.windowColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.windowColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
             <div>
                <label class="block text-sm font-medium text-gray-700">Inner window color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.innerWindowColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.innerWindowColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Inner window text color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.innerWindowTextColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.innerWindowTextColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Ending text color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.endingTextColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.endingTextColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Description window color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.descriptionWindowColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.descriptionWindowColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Start button color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.startButtonColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.startButtonColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Description window text color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.descriptionWindowTextColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.descriptionWindowTextColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Quote text color</label>
                <div class="flex gap-2">
                    <input v-model="jetData.quoteTextColor" type="color" class="h-8 w-8 border rounded">
                    <input v-model="jetData.quoteTextColor" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
        </div>
    </div>
    `,
    computed: {
        jetData() { return this.$TCT.jet_data; }
    }
});

registerCode1Component('mod-box-editor', {
    template: `
    <div class="space-y-4">
        <h3 class="text-lg font-bold border-b pb-1">Mod box theme</h3>
        <p class="text-sm text-gray-500 italic">Customize how your mod card appears in the community mod selection screen.</p>

        <div>
            <label class="block text-sm font-medium text-gray-700 mb-2">Generate from current mod</label>
            <div class="flex flex-wrap gap-1 mb-3">
                <button @click="applyGeneratedTheme('mod')" class="px-2 py-1 text-xs rounded border hover:bg-gray-100 transition">Use mod colors</button>
                <button @click="applyGeneratedTheme('similar')" class="px-2 py-1 text-xs rounded border hover:bg-gray-100 transition">Similar colors</button>
                <button @click="applyGeneratedTheme('matching')" class="px-2 py-1 text-xs rounded border hover:bg-gray-100 transition">Matching colors</button>
                <button @click="applyGeneratedTheme('random')" class="px-2 py-1 text-xs rounded border hover:bg-gray-100 transition">Random colors</button>
            </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
            <div>
                <label class="block text-sm font-medium text-gray-700">Header color</label>
                <div class="flex gap-2">
                    <input v-model="mbTheme.header_color" type="color" class="h-8 w-8 border rounded">
                    <input v-model="mbTheme.header_color" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Header text color</label>
                <div class="flex gap-2">
                    <input v-model="mbTheme.header_text_color" type="color" class="h-8 w-8 border rounded">
                    <input v-model="mbTheme.header_text_color" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Header image URL</label>
                <input v-model="mbTheme.header_image_url" type="url" class="mt-1 block w-full rounded border-gray-300 text-sm" placeholder="Optional">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Header text shadow</label>
                <input v-model="mbTheme.header_text_shadow" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm" placeholder="Optional CSS text-shadow">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Header font</label>
                <input v-model="mbTheme.header_font" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm" placeholder="Optional CSS font-family">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Header margin</label>
                <input v-model="mbTheme.header_margin" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm" placeholder="Optional CSS margin">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Main (card background)</label>
                <div class="flex gap-2">
                    <input v-model="mbTheme.main_color" type="color" class="h-8 w-8 border rounded">
                    <input v-model="mbTheme.main_color" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Secondary (UI elements)</label>
                <div class="flex gap-2">
                    <input v-model="mbTheme.secondary_color" type="color" class="h-8 w-8 border rounded">
                    <input v-model="mbTheme.secondary_color" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Secondary hover color</label>
                <input v-model="mbTheme.secondary_hover_color" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm font-mono" placeholder="Optional color">
            </div>
            <div class="col-span-2">
                <label class="block text-sm font-medium text-gray-700">Description background color</label>
                <div class="flex gap-2">
                    <input v-model="mbTheme.description_background_color" type="color" class="h-8 w-8 border rounded">
                    <input v-model="mbTheme.description_background_color" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Description text color</label>
                <div class="flex gap-2">
                    <input v-model="mbTheme.description_text_color" type="color" class="h-8 w-8 border rounded">
                    <input v-model="mbTheme.description_text_color" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">UI text color</label>
                <div class="flex gap-2">
                    <input v-model="mbTheme.ui_text_color" type="color" class="h-8 w-8 border rounded">
                    <input v-model="mbTheme.ui_text_color" type="text" class="flex-1 rounded border-gray-300 text-sm font-mono">
                </div>
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Scrollbar color</label>
                <input v-model="mbTheme.scrollbar_color" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm font-mono" placeholder="Optional color">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Scrollbar width</label>
                <input v-model="mbTheme.scrollbar_width" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm" placeholder="Optional CSS width">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Image border</label>
                <input v-model="mbTheme.image_border" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm" placeholder="Optional CSS border">
            </div>
            <div>
                <label class="block text-sm font-medium text-gray-700">Election image display</label>
                <input v-model="mbTheme.election_image_display" type="text" class="mt-1 block w-full rounded border-gray-300 text-sm" placeholder="Optional CSS display value">
            </div>
        </div>

        <div class="mt-4 rounded border border-dashed border-gray-300 bg-gray-50 p-3 text-sm text-gray-500">
            <strong>Preview:</strong>
            <div class="mt-2 flex justify-center">
                    <div :style="{ height: '400px', width: '217px', backgroundColor: mbTheme.main_color, backgroundAttachment: 'local', borderRadius: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'black', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }">
                    <div :style="{ alignItems: 'center', justifyContent: 'center', textAlign: 'center', borderRadius: '10px 10px 0 0', paddingTop: '10px', marginBottom: mbTheme.header_margin, height: '15%', display: 'flex', fontSize: '18px', fontFamily: mbTheme.header_font || 'Arial, Helvetica, sans-serif', fontWeight: 'bolder', width: '100%', position: 'relative', backgroundImage: mbTheme.header_image_url ? 'url(' + mbTheme.header_image_url + ')' : 'none', backgroundColor: mbTheme.header_color, backgroundSize: 'cover', backgroundPosition: 'center' }">
                        <p :style="{ padding: '10px', margin: 0, color: mbTheme.header_text_color, textShadow: mbTheme.header_text_shadow || 'none' }">{{ $TCT.elections[0]?.fields?.display_year || $TCT.elections[0]?.fields?.year || 'Mod Title' }}</p>
                    </div>
                    <div :style="{ flex: '1 1 0%', minHeight: 0, overflowY: 'scroll', scrollbarWidth: mbTheme.scrollbar_width || 'auto', scrollbarColor: mbTheme.scrollbar_color || 'auto', width: '100%', textAlign: 'center' }">
                        <img class="mod-image" alt="Mod" :src="$TCT.elections[0]?.fields?.image_url || 'https://placekitten.com/g/180/100'" :style="{ width: '80%', margin: '0 auto', border: mbTheme.image_border || '4px solid white', display: mbTheme.election_image_display, height: 'auto' }">
                        <div :style="{ flex: '1 1 0%', height: 'auto', overflowY: 'clip', textAlign: 'center', fontSize: '12px', width: '89%', margin: '5px auto', borderRadius: '5px', padding: '5px', background: mbTheme.description_background_color, color: mbTheme.description_text_color }">
                            {{ $TCT.elections[0]?.fields?.site_description || ($TCT.elections[0]?.fields?.summary || '').replace(/<[^>]*>/g, '').trim() || 'A Campaign Trail mod.' }}
                        </div>
                    </div>
                    <div :style="{ display: 'inline-flex', justifyContent: 'center', flexWrap: 'wrap', width: '100%', margin: '10px', height: '12%' }">
                        <button :style="{ flexGrow: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', textDecoration: 'none', outline: 'none', color: mbTheme.ui_text_color, backgroundColor: mbTheme.secondary_color, border: 'none', borderRadius: '10px', margin: '5px' }">
                            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"><path d="M8 5v14l11-7z"></path></svg>
                        </button>
                        <button :style="{ flexGrow: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', textDecoration: 'none', outline: 'none', color: mbTheme.ui_text_color, backgroundColor: mbTheme.secondary_hover_color || mbTheme.secondary_color, border: 'none', borderRadius: '10px', margin: '5px' }">
                            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"></path></svg>
                        </button>
                    </div>
                    <div :style="{ backgroundColor: mbTheme.secondary_color, width: '100%', borderRadius: '0 0 10px 10px', color: mbTheme.ui_text_color, paddingTop: '10px', paddingBottom: '5px', textAlign: 'center' }">
                        <div :style="{ fontWeight: 'bold', fontSize: '16px' }">
                            425 FAVORITES
                        </div>
                        <div :style="{ fontWeight: 'bold', fontSize: '16px' }">
                            32851 PLAYS
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    `,
    computed: {
        mbTheme() {
            if (!this.$TCT.jet_data.modBoxTheme) {
                this.$TCT.jet_data.modBoxTheme = {
                    header_color: "#0f172a",
                    header_text_color: "#ffffff",
                    header_image_url: "",
                    header_text_shadow: "",
                    header_font: "",
                    header_margin: "",
                    description_background_color: "#ffffff",
                    description_text_color: "#111827",
                    main_color: "#bfe6ff",
                    secondary_color: "#2563eb",
                    secondary_hover_color: "",
                    scrollbar_color: "",
                    scrollbar_width: "",
                    image_border: "",
                    election_image_display: "",
                    ui_text_color: "#ffffff",
                };
            }
            return this.$TCT.jet_data.modBoxTheme;
        },
    },
    methods: {
        applyGeneratedTheme(kind) {
            const jetData = this.$TCT.jet_data;
            const modColors = {
                header: jetData.headerColor,
                headerText: jetData.headerTextColor,
                main: jetData.containerColor,
                secondary: jetData.windowColor,
                description: jetData.descriptionWindowColor,
                descriptionText: jetData.descriptionWindowTextColor
            };

            let theme;
            if (kind === 'mod') {
                theme = modBoxThemeFromColors(modColors);
            } else if (kind === 'similar') {
                theme = modBoxThemeFromColors({
                    ...modColors,
                    header: modBoxJitter(modColors.header, 24),
                    main: modBoxJitter(modColors.main, 24),
                    secondary: modBoxJitter(modColors.secondary, 24),
                    description: modBoxJitter(modColors.description, 18)
                });
            } else if (kind === 'matching') {
                const header = modBoxHex(jetData.headerColor, '#700016');
                const secondary = modBoxMix(header, '#ffffff', 0.28 + Math.random() * 0.18);
                theme = modBoxThemeFromColors({
                    ...modColors,
                    header: modBoxMix(header, '#111827', 0.2),
                    main: modBoxMix(header, '#ffffff', 0.82),
                    secondary,
                    description: modBoxMix(secondary, '#ffffff', 0.82)
                });
            } else {
                const randomBase = modBoxHexFromRgb([
                    45 + Math.random() * 180,
                    45 + Math.random() * 180,
                    45 + Math.random() * 180
                ]);
                theme = modBoxThemeFromColors({
                    header: modBoxMix(randomBase, '#111827', 0.72),
                    main: modBoxMix(randomBase, '#ffffff', 0.78),
                    secondary: randomBase,
                    description: modBoxMix(randomBase, '#ffffff', 0.9)
                });
            }

            Object.assign(this.mbTheme, theme);
        }
    }
});

registerCode1Component('settings-editor', {
    template: `
    <div class="space-y-4">
        <h3 class="text-lg font-bold border-b pb-1">Global parameters</h3>
        <p class="text-sm text-gray-500 italic">These settings change how the game calculates results. The defaults work well for most mods, so change them only when you have a specific effect in mind.</p>
        <div v-for="gp in $TCT.global_parameters" :key="gp.pk" class="grid grid-cols-2 gap-x-4 gap-y-3">
            <div>
                <label class="block text-xs font-medium text-gray-600">Vote variable</label>
                <input v-model.number="gp.fields.vote_variable" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">A small boost used in each issue comparison. Raising it makes issue disagreements matter a little less.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Max swing</label>
                <input v-model.number="gp.fields.max_swing" type="number" step="0.01" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">An older TCT setting that limits how far polling can swing. Most mods can leave this alone.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Start point</label>
                <input v-model.number="gp.fields.start_point" type="number" step="0.01" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">An older TCT starting value for polling. Most mods can leave this alone.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Question count</label>
                <input v-model.number="gp.fields.question_count" type="number" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">How many questions the player answers before election night begins.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Candidate issue weight</label>
                <input v-model.number="gp.fields.candidate_issue_weight" type="number" step="0.1" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">How much the presidential candidate's views count when the ticket's overall views are combined.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Running mate issue weight</label>
                <input v-model.number="gp.fields.running_mate_issue_weight" type="number" step="0.1" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">How much the running mate's views count. Compare this with the candidate weight to set the ticket's balance.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Global variance</label>
                <input v-model.number="gp.fields.global_variance" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">How much random movement can affect polling across the whole country. Higher values mean more surprises.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">State variance</label>
                <input v-model.number="gp.fields.state_variance" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">How much random movement can affect individual states. Higher values make state results less predictable.</p>
            </div>
            <div class="col-span-2 border-t pt-3">
                <h4 class="text-sm font-semibold text-gray-700">Issue stance thresholds</h4>
                <p class="mt-1 text-xs text-gray-500">These cutoffs turn issue scores from -1 to 1 into the seven stance labels shown in the game. Keep them in ascending order.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Stance 1 upper bound</label>
                <input v-model.number="gp.fields.issue_stance_1_max" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">Scores at or below this cutoff are shown as stance 1.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Stance 2 upper bound</label>
                <input v-model.number="gp.fields.issue_stance_2_max" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">Scores up to this cutoff are shown as stance 2.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Stance 3 upper bound</label>
                <input v-model.number="gp.fields.issue_stance_3_max" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">Scores up to this cutoff are shown as stance 3.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Stance 4 upper bound</label>
                <input v-model.number="gp.fields.issue_stance_4_max" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">Scores up to this cutoff are shown as stance 4, the middle or neutral stance.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Stance 5 upper bound</label>
                <input v-model.number="gp.fields.issue_stance_5_max" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">Scores up to this cutoff are shown as stance 5.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Stance 6 upper bound</label>
                <input v-model.number="gp.fields.issue_stance_6_max" type="number" step="0.001" class="mt-1 block w-full rounded border-gray-300 text-sm">
                <p class="mt-1 text-xs text-gray-500">Scores up to this cutoff are shown as stance 6. Higher scores are shown as stance 7.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">Default map color</label>
                <input v-model="gp.fields.default_map_color_hex" type="text" class="mt-1 block w-full rounded border-gray-300 font-mono text-xs">
                <p class="mt-1 text-xs text-gray-500">The color used for states that have not been called yet or have no clear result.</p>
            </div>
            <div>
                <label class="block text-xs font-medium text-gray-600">No state map color</label>
                <input v-model="gp.fields.no_state_map_color_hex" type="text" class="mt-1 block w-full rounded border-gray-300 font-mono text-xs">
                <p class="mt-1 text-xs text-gray-500">The color used for map areas that do not have voting data.</p>
            </div>
        </div>
    </div>
    `
});

function modBoxHex(value, fallback) {
    const raw = String(value || '').trim().replace('#', '');
    if (/^[0-9a-f]{3}$/i.test(raw)) {
        return '#' + raw.split('').map(char => char + char).join('').toLowerCase();
    }
    if (/^[0-9a-f]{6}$/i.test(raw)) return '#' + raw.toLowerCase();
    return fallback;
}

function modBoxRgb(hex) {
    const normalized = modBoxHex(hex, '#000000').slice(1);
    return [0, 2, 4].map(index => parseInt(normalized.slice(index, index + 2), 16));
}

function modBoxHexFromRgb(rgb) {
    return '#' + rgb.map(value => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0')).join('');
}

function modBoxMix(first, second, amount) {
    const a = modBoxRgb(first);
    const b = modBoxRgb(second);
    return modBoxHexFromRgb(a.map((value, index) => value + (b[index] - value) * amount));
}

function modBoxJitter(hex, amount) {
    return modBoxHexFromRgb(modBoxRgb(hex).map(channel => channel + (Math.random() * 2 - 1) * amount));
}

function modBoxLuminance(hex) {
    return modBoxRgb(hex).reduce((sum, channel, index) => {
        const normalized = channel / 255;
        const linear = normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
        return sum + linear * [0.2126, 0.7152, 0.0722][index];
    }, 0);
}

function modBoxContrast(first, second) {
    const light = Math.max(modBoxLuminance(first), modBoxLuminance(second));
    const dark = Math.min(modBoxLuminance(first), modBoxLuminance(second));
    return (light + 0.05) / (dark + 0.05);
}

function modBoxReadableText(background) {
    const normalized = modBoxHex(background, '#ffffff');
    return modBoxContrast(normalized, '#ffffff') >= modBoxContrast(normalized, '#111827') ? '#ffffff' : '#111827';
}

function modBoxThemeFromColors(colors) {
    const header = modBoxHex(colors.header, '#0f172a');
    const main = modBoxHex(colors.main, '#bfe6ff');
    const secondary = modBoxHex(colors.secondary, '#2563eb');
    const description = modBoxHex(colors.description, '#ffffff');
    const headerText = colors.headerText && modBoxContrast(header, colors.headerText) >= 3
        ? modBoxHex(colors.headerText, modBoxReadableText(header))
        : modBoxReadableText(header);
    const descriptionText = colors.descriptionText && modBoxContrast(description, colors.descriptionText) >= 3
        ? modBoxHex(colors.descriptionText, modBoxReadableText(description))
        : modBoxReadableText(description);
    return {
        header_color: header,
        header_text_color: headerText,
        header_image_url: '',
        header_text_shadow: modBoxReadableText(header) === '#ffffff' ? '1px 1px 2px rgba(0, 0, 0, 0.7)' : '',
        header_font: '',
        header_margin: '',
        description_background_color: description,
        description_text_color: descriptionText,
        main_color: main,
        secondary_color: secondary,
        secondary_hover_color: modBoxMix(secondary, modBoxReadableText(secondary), 0.15),
        scrollbar_color: `${secondary} ${main}`,
        scrollbar_width: 'auto',
        image_border: `4px solid ${modBoxReadableText(main)}`,
        election_image_display: '',
        ui_text_color: modBoxReadableText(secondary)
    };
}
