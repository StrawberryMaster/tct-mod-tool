registerCode1Component('shadow-wrapper', {
    template: `
    <div ref="shadowHost">
        <Teleport v-if="teleportTarget" :to="teleportTarget">
            <slot></slot>
        </Teleport>
    </div>
    `,
    data() {
        return { teleportTarget: null };
    },
    mounted() {
        const shadow = this.$refs.shadowHost.attachShadow({ mode: 'open' });

        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'js/code1/preview.css';
        shadow.appendChild(link);

        const content = document.createElement('div');
        content.id = 'shadow-root-inner';
        shadow.appendChild(content);

        this.teleportTarget = content;
    }
});

registerCode1Component('code1-editor', {
    template: `
    <div v-if="layoutMode === 'classic'" class="code1-classic-layout">
        <aside class="code1-classic-sidebar">
            <code1-toolbar></code1-toolbar>
            <code1-mode-picker></code1-mode-picker>
        </aside>
        <main class="code1-classic-main">
            <div class="flex flex-wrap justify-end items-center gap-2 mb-4">
                <button @click="setLayoutMode('preview')" class="theme-control px-3 py-2 rounded text-sm font-medium">Preview-first layout</button>
                <button @click="toggleWide" class="theme-control px-3 py-2 rounded text-sm font-medium">
                    {{ wideMode ? 'Split view' : 'Wide preview' }}
                </button>
            </div>
            <div :class="wideMode ? 'flex flex-col gap-6' : 'grid grid-cols-1 xl:grid-cols-2 gap-6'">
                <div class="space-y-6">
                    <div class="theme-panel p-4 rounded-lg shadow border">
                        <h2 class="text-xl font-semibold mb-3" style="color: var(--app-text)">Settings</h2>
                        <div class="space-y-4">
                            <div v-if="$globalData.mode === 'ELECTION'">
                                <election-editor></election-editor>
                            </div>
                            <div v-if="$globalData.mode === 'CANDIDATE'">
                                <candidate-editor></candidate-editor>
                            </div>
                            <div v-if="$globalData.mode === 'RUNNING_MATE'">
                                <running-mate-editor></running-mate-editor>
                            </div>
                            <div v-if="$globalData.mode === 'THEME'">
                                <theme-editor></theme-editor>
                            </div>
                            <div v-if="$globalData.mode === 'MOD_BOX'">
                                <mod-box-editor></mod-box-editor>
                            </div>
                            <div v-if="$globalData.mode === 'SETTINGS'">
                                <settings-editor></settings-editor>
                            </div>
                        </div>
                    </div>
                </div>
                <div :class="wideMode ? '' : 'sticky top-4'">
                    <div class="theme-panel p-4 rounded-lg shadow border">
                        <h2 class="text-xl font-semibold mb-3" style="color: var(--app-text)">Live preview</h2>
                        <div class="preview-container overflow-x-auto">
                            <shadow-wrapper ref="shadow">
                                <tct-preview></tct-preview>
                            </shadow-wrapper>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    </div>
    <div v-else class="code1-workspace">
        <div class="code1-preview-stage" ref="stage">
            <div class="code1-preview-frame" :style="previewFrameStyle">
                <div class="code1-preview-canvas" :style="previewCanvasStyle">
                    <shadow-wrapper ref="shadow">
                        <tct-preview></tct-preview>
                    </shadow-wrapper>
                </div>
            </div>
        </div>

        <button v-if="!controlsOpen" @click="controlsOpen = true" class="code1-panel-toggle theme-control theme-control--primary" aria-label="Open settings panel">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            <span>Settings</span>
        </button>

        <aside class="code1-controls-panel" :class="{ 'is-open': controlsOpen }" :aria-hidden="controlsOpen ? 'false' : 'true'" aria-label="Editor settings">
            <div class="theme-panel-header code1-panel-header">
                <h2>Settings</h2>
                <button @click="controlsOpen = false" class="theme-control code1-panel-hide">Hide</button>
            </div>
            <div class="code1-panel-tabs" role="tablist" aria-label="Settings sections">
                <button v-for="tab in tabs" :key="tab.id"
                    @click="selectTab(tab)"
                    :class="['code1-panel-tab', { 'is-active': activeTab === tab.id }]"
                    role="tab"
                    :aria-selected="activeTab === tab.id ? 'true' : 'false'"
                >{{ tab.label }}</button>
            </div>
            <div class="code1-controls-content">
                <div v-if="activeTab === 'TOOLS'" class="theme-panel p-4 rounded-lg shadow border">
                    <div class="mb-4 pb-4 border-b">
                        <p class="text-xs tracking-wide mb-2" style="color: var(--utility-text-gray)">Editor layout</p>
                        <div class="grid grid-cols-2 gap-2">
                            <button @click="setLayoutMode('preview')" :class="['w-full px-3 py-2 rounded-sm text-sm font-medium transition', layoutMode === 'preview' ? 'theme-control--primary' : 'theme-control']">Preview-first</button>
                            <button @click="setLayoutMode('classic')" :class="['w-full px-3 py-2 rounded-sm text-sm font-medium transition', layoutMode === 'classic' ? 'theme-control--primary' : 'theme-control']">Classic sidebar</button>
                        </div>
                        <p class="text-xs italic mt-1" style="color: var(--utility-text-gray)">Classic adds the sidebar and stacked editor, which works better on mobile.</p>
                    </div>
                    <code1-toolbar></code1-toolbar>
                </div>
                <div v-if="activeTab === 'ELECTION'" class="theme-panel p-4 rounded-lg shadow border">
                    <election-editor></election-editor>
                </div>
                <div v-if="activeTab === 'CANDIDATE'" class="theme-panel p-4 rounded-lg shadow border">
                    <candidate-editor></candidate-editor>
                </div>
                <div v-if="activeTab === 'RUNNING_MATE'" class="theme-panel p-4 rounded-lg shadow border">
                    <running-mate-editor></running-mate-editor>
                </div>
                <div v-if="activeTab === 'THEME'" class="theme-panel p-4 rounded-lg shadow border">
                    <theme-editor></theme-editor>
                </div>
                <div v-if="activeTab === 'MOD_BOX'" class="theme-panel p-4 rounded-lg shadow border">
                    <mod-box-editor></mod-box-editor>
                </div>
                <div v-if="activeTab === 'SETTINGS'" class="theme-panel p-4 rounded-lg shadow border">
                    <settings-editor></settings-editor>
                </div>
            </div>
        </aside>
    </div>
    `,
    data() {
        let savedLayout = 'preview';
        try {
            if (localStorage.getItem('code1_layoutMode') === 'classic') savedLayout = 'classic';
        } catch (e) {}
        return {
            layoutMode: savedLayout,
            wideMode: false,
            controlsOpen: false,
            activeTab: 'TOOLS',
            tabs: [
                { id: 'TOOLS', label: 'Tools' },
                { id: 'ELECTION', label: 'Election' },
                { id: 'CANDIDATE', label: 'Candidates' },
                { id: 'RUNNING_MATE', label: 'Running mates' },
                { id: 'THEME', label: 'Theme' },
                { id: 'MOD_BOX', label: 'Modbox' },
                { id: 'SETTINGS', label: 'Global params' }
            ],
            stageWidth: 0,
            previewNaturalHeight: 800
        };
    },
    watch: {
        layoutMode(mode) {
            this.applyLayoutClass();
            try { localStorage.setItem('code1_layoutMode', mode); } catch (e) {}
            this.$nextTick(() => {
                if (mode === 'preview') {
                    this.setupPreviewObservers();
                } else {
                    this.teardownPreviewObservers();
                }
            });
        },
        '$globalData.mode'(mode) {
            if (this.tabs.some(t => t.id === mode)) this.activeTab = mode;
        }
    },
    computed: {
        previewScale() {
            if (!this.stageWidth) return 1;
            return Math.min(1, Math.max(0.2, this.stageWidth / 1024));
        },
        previewCanvasWidth() {
            if (!this.stageWidth || this.previewScale === 1) return Math.max(1024, this.stageWidth || 0);
            return this.stageWidth / this.previewScale;
        },
        previewFrameStyle() {
            const scale = this.previewScale;
            const width = this.previewCanvasWidth * scale;
            return {
                width: `${width}px`,
                height: `${this.previewNaturalHeight * scale}px`
            };
        },
        previewCanvasStyle() {
            const scale = this.previewScale;
            return {
                width: `${this.previewCanvasWidth}px`,
                transform: scale === 1 ? 'none' : `scale(${scale})`
            };
        }
    },
    mounted() {
        this.applyLayoutClass();
        if (this.layoutMode === 'preview') {
            this.$nextTick(() => this.setupPreviewObservers());
        }
        window.addEventListener('resize', this.handleWindowResize);
    },
    beforeUnmount() {
        window.removeEventListener('resize', this.handleWindowResize);
        document.body.classList.remove('code1-classic-layout-active');
        this.teardownPreviewObservers();
    },
    methods: {
        applyLayoutClass() {
            document.body.classList.toggle('code1-classic-layout-active', this.layoutMode === 'classic');
        },
        setLayoutMode(mode) {
            if (this.layoutMode === mode) return;
            this.layoutMode = mode;
        },
        toggleWide() {
            this.wideMode = !this.wideMode;
        },
        selectTab(tab) {
            this.activeTab = tab.id;
            if (tab.id !== 'TOOLS') this.$globalData.mode = tab.id;
        },
        teardownPreviewObservers() {
            if (this._previewRetry) {
                clearTimeout(this._previewRetry);
                this._previewRetry = null;
            }
            if (this._stageObserver) {
                this._stageObserver.disconnect();
                this._stageObserver = null;
            }
            if (this._previewObserver) {
                this._previewObserver.disconnect();
                this._previewObserver = null;
            }
            this._previewBase = null;
        },
        handleWindowResize() {
            this.measureStage();
        },
        measureStage() {
            const stage = this.$refs.stage;
            if (!stage) return;
            const rect = stage.getBoundingClientRect();
            const width = stage.clientWidth || rect.width;
            if (Math.abs(width - this.stageWidth) > 0.5) this.stageWidth = width;
        },
        measurePreviewHeight() {
            const base = this._previewBase;
            if (!base) return;
            const height = base.offsetHeight;
            if (height > 0 && Math.abs(height - this.previewNaturalHeight) > 0.5) {
                this.previewNaturalHeight = height;
            }
        },
        setupPreviewObservers() {
            if (this._previewRetry) {
                clearTimeout(this._previewRetry);
                this._previewRetry = null;
            }
            if (this._stageObserver) {
                this._stageObserver.disconnect();
                this._stageObserver = null;
            }

            const stage = this.$refs.stage;
            if (stage) {
                this.measureStage();
                if (window.ResizeObserver) {
                    this._stageObserver = new ResizeObserver(() => this.measureStage());
                    this._stageObserver.observe(stage);
                }
            }

            const shadow = this.$refs.shadow;
            const host = shadow && shadow.$refs && shadow.$refs.shadowHost;
            const shadowRoot = host && host.shadowRoot;
            const base = shadowRoot && shadowRoot.querySelector('.base');
            if (!base) {
                this._previewRetry = setTimeout(() => this.setupPreviewObservers(), 100);
                return;
            }

            this._previewBase = base;
            this.measurePreviewHeight();
            if (window.ResizeObserver) {
                if (this._previewObserver) this._previewObserver.disconnect();
                this._previewObserver = new ResizeObserver(() => this.measurePreviewHeight());
                this._previewObserver.observe(base);
            }
        }
    }
});

registerCode1Component('tct-preview', {
    template: `
    <div class="base" :style="baseStyle">
        <div class="container" :style="containerStyle">
            <center>
                <img :src="jetData.bannerImageUrl" id="header">
            </center>
            <div class="menu_bar_login"></div>
            <div class="content_box">
                <div class="content_single">
                    <div id="game_window" :style="windowStyle">
                        <div class="game_header" :style="headerStyle">
                            <h2 :style="{ color: jetData.headerTextColor || '#ffffff' }">{{jetData.gameTitle}}</h2>
                            <font v-if="jetData.customQuote" id='wittyquote' size='4' :style="{ color: jetData.quoteTextColor || '#ffffff' }"><em>{{jetData.customQuote}}</em></font>
                        </div>

                        <!-- Start Mode -->
                        <template v-if="previewMode === 'START'">
                            <div class="below_header" id="below_header">
                                <div class="inner_window_front" id="inner_window_1" :style="descriptionWindowStyle">
                                    <h3>Do you have what it takes to win a Presidential Election?</h3>
                                    <ul>
                                        <li>Select a year and a candidate to find out.</li>
                                        <li>You will answer questions about your platform and positions, and also about your campaign strategy.</li>
                                        <li>The answers will affect your popularity for better or worse, both nationally and in individual states.</li>
                                        <li>Walk the fine line between appealing to your base and winning a majority of the votes.</li>
                                        <li>Additionally, the game has been modified to support unofficial, community-made custom scenarios. (or, mods.)</li>
                                        <li>To load a mod, scroll down below to view the mod selection, select a mod, click submit, and then press "Click Here to Begin!".</li>
                                        <li>Alternatively, click the 'Custom Mod Loader' button to load a mod by copying and pasting the codes, or even save them!</li>
                                    </ul>
                                    <span class="campaign_trail_start_emphasis" :style="startButtonStyle">
                                        <button id="game_start">
                                            <strong>Click here to begin!</strong>
                                        </button>
                                    </span>
                                    <span style="font-weight: bolder;position:absolute;right:10px;top:10px;"></span>
                                </div>
                                <p>
                                    <button @click="setPreviewMode('ELECTION')" id="election_id_button" class="pure-button">Continue</button>
                                </p>
                            </div>
                        </template>

                        <!-- Election Mode -->
                        <div v-else-if="previewMode === 'ELECTION'" class="inner_window_w_desc" :style="innerWindowStyle">
                            <div class="flex gap-2 mb-4 border-b border-gray-300">
                                <button @click="setPreviewSubMode('SCENARIO')" :class="['px-3 py-1 text-sm font-semibold rounded-t', previewSubMode === 'SCENARIO' ? 'bg-white border border-b-0 border-gray-300 text-gray-900' : 'bg-gray-100 text-gray-600']">Scenario</button>
                                <button @click="setPreviewSubMode('RECOMMENDED_READING')" :class="['px-3 py-1 text-sm font-semibold rounded-t', previewSubMode === 'RECOMMENDED_READING' ? 'bg-white border border-b-0 border-gray-300 text-gray-900' : 'bg-gray-100 text-gray-600']">Recommended Reading</button>
                            </div>

                            <div v-if="previewSubMode === 'SCENARIO'">
                            <div id="election_year_form">
                                <form name="election_year">
                                    <p> </p>
                                    <h3>Please select the election you will run in:</h3>
                                    <select name="election_id" id="election_id">
                                        <option :value="currentElection.pk">{{currentElection.fields.display_year || currentElection.fields.year}}</option>
                                    </select>
                                    <p></p>
                                </form>
                                <div class="election_description_window" id="election_description_window" :style="descriptionWindowStyle">
                                    <div id="election_image" class="election_image">
                                        <img :src="currentElection.fields.image_url" width="300" height="160">
                                    </div>
                                    <div v-html="currentElection.fields.summary" id="election_summary"></div>
                                </div>
                            </div>
                            <p>
                                <button @click="setPreviewMode('START')" id="election_id_button" class="pure-button">Back</button>
                                <button @click="setPreviewMode('CANDIDATE')" id="election_id_button" class="pure-button">Continue</button>
                            </p>
                            <p id="credits">This scenario was made by {{credits}}.</p>
                            </div>

                            <div v-else class="rounded border p-4 bg-white" :class="recommendedReadingEnabled ? 'border-gray-300' : 'border-gray-200 bg-gray-100 text-gray-500'">
                                <h3 class="text-lg font-semibold mb-3">Recommended Reading</h3>
                                <div v-if="recommendedReadingEnabled" v-html="recommendedReadingPreviewHtml"></div>
                                <div v-else>
                                    <p><em>Recommended reading is disabled.</em></p>
                                </div>
                            </div>
                        </div>

                        <!-- Candidate Mode -->
                        <div v-else-if="previewMode === 'CANDIDATE'" class="inner_window_w_desc" :style="innerWindowStyle">
                            <div id="candidate_form">
                                <form name="candidate">
                                    <p> </p>
                                    <h3>Please select your candidate:</h3>
                                    <select @change="onCandidateSelected" name="candidate_id" id="candidate_id">
                                        <option v-for="(cand, idx) in activeCandidates" :key="cand.pk" :value="idx">
                                            {{cand.fields.first_name}} {{cand.fields.last_name}}
                                        </option>
                                    </select>
                                    <p></p>
                                </form>
                            </div>
                            <div v-if="selectedPreviewCandidate" class="person_description_window" id="candidate_description_window" :style="descriptionWindowStyle">
                                <div class="person_image" id="candidate_image">
                                    <img :src="selectedPreviewCandidate.fields.image_url" width="210" height="250">
                                </div>
                                <div class="person_summary" id="candidate_summary">
                                    <ul>
                                        <li>Name: {{selectedPreviewCandidate.fields.first_name}} {{selectedPreviewCandidate.fields.last_name}}</li>
                                        <li>Party: {{selectedPreviewCandidate.fields.party}}</li>
                                        <li>Home State: {{selectedPreviewCandidate.fields.state}}</li>
                                    </ul>
                                    <div v-html="selectedPreviewCandidate.fields.description"></div>
                                </div>
                            </div>
                            <p>
                                <button @click="setPreviewMode('ELECTION')" class="pure-button" id="candidate_id_back">Back</button>
                                <button @click="setPreviewMode('RUNNING_MATE')" class="pure-button" id="candidate_id_button">Continue</button>
                            </p>
                        </div>

                        <!-- Running Mate Mode -->
                        <div v-else-if="previewMode === 'RUNNING_MATE'" class="inner_window_w_desc" :style="innerWindowStyle">
                            <div id="running_mate_form">
                                <form name="running mate">
                                    <p></p>
                                    <h3>Please select your running mate:</h3>
                                    <select @change="onRunningMateSelected" name="running_mate_id" id="running_mate_id">
                                        <option v-for="(mate, idx) in availableRunningMates" :key="mate.pk" :value="idx">
                                            {{mate.fields.first_name}} {{mate.fields.last_name}}
                                        </option>
                                    </select>
                                    <p></p>
                                </form>
                            </div>
                            <div v-if="selectedPreviewRunningMate" class="person_description_window" id="running_mate_description_window" :style="descriptionWindowStyle">
                                <div class="person_image" id="running_mate_image">
                                    <img :src="selectedPreviewRunningMate.fields.image_url" width="210" height="250">
                                </div>
                                <div class="person_summary" id="running_mate_summary">
                                    <ul>
                                        <li>Name: {{selectedPreviewRunningMate.fields.first_name}} {{selectedPreviewRunningMate.fields.last_name}}</li>
                                        <li>Party: {{selectedPreviewRunningMate.fields.party}}</li>
                                        <li>Home State: {{selectedPreviewRunningMate.fields.state}}</li>
                                    </ul>
                                    <div v-html="selectedPreviewRunningMate.fields.description_as_running_mate || selectedPreviewRunningMate.fields.description"></div>
                                </div>
                            </div>
                            <p>
                                <button @click="setPreviewMode('CANDIDATE')" class="pure-button" id="running_mate_id_back">Back</button>
                                <button @click="setPreviewMode('GAME_MODE')" class="pure-button" id="candidate_id_button">Continue</button>
                            </p>
                        </div>

                        <!-- Game Mode -->
                        <div v-else-if="previewMode === 'GAME_MODE'" class="inner_window_w_desc" :style="innerWindowStyle">
                            <div id="game_options">
                                <form name="game_type_selection">
                                <p></p>
                                <h3>Select your game mode.</h3>
                                    <select name="game_type_id" id="game_type_id" @change="onGameModeSelected">
                                        <option value="1">Default (Winner-Take-All)</option>
                                        <option value="2">Proportional</option>
                                    </select>
                                <p></p>
                                </form>
                            </div>
                            <div class="description_window_small" id="opponent_selection_description_window" :style="descriptionWindowStyle">
                                <template v-if="selectedGameMode === '1'">
                                    <p><strong>Use the default method of allocating electoral votes for each state.</strong></p>
                                    <p>In the vast majority of cases, states use a winner-take-all method. For instance, if Candidate A defeats Candidate B in a state, worth 20 electoral votes, Candidate A will usually win all 20 votes.</p>
                                    <p>This method tends to concentrate the election into a handful of swing states. It also makes it difficult for third-party candidates to win electoral votes. On the other hand, it is easier for a single candidate to gain an overall majority of the electoral votes.</p>
                                </template>
                                <template v-else-if="selectedGameMode === '2'">
                                    <p><strong>Allocate each state's electoral votes proportionally.</strong></p>
                                    <p>Under this method, all candidates split the electoral votes in a state, in proportion to their popular vote %.</p>
                                    <p>There is still an advantage to winning a state -- the winner of the state will always receive a plurality of electoral votes. For instance, in a state with 4 electoral votes, if Candidate A wins 51% of the vote, they will be awarded 3 electoral votes.</p>
                                    <p>Compared to a winner-take-all method, this method aligns the electoral vote more closely with the popular vote. It also makes it easier to third party candidates to increase their electoral vote totals. In some scenarios, this effect is highly significant on the final outcome. Some examples are 1860, 1948, 1968, and 2000. </p>
                                </template>
                            </div>
                            <div id="difficulty_level">
                                <form name="difficulty_level_selection">
                                <p></p>
                                <h3>Please choose your difficulty level:</h3>
                                <select name="difficulty_level_id" id="difficulty_level_id">
                                    <option value="1">Cakewalk</option>
                                    <option value="2">Very Easy</option>
                                    <option value="3">Easy</option>
                                    <option value="4" selected="">Normal</option>
                                    <option value="5">Hard</option>
                                    <option value="6">Impossible</option>
                                    <option value="7">Unthinkable</option>
                                    <option value="8">Blowout</option>
                                    <option value="9">Disaster</option>
                                </select>
                                <p></p>
                                </form>
                            </div>
                            <p>
                                <button @click="setPreviewMode('RUNNING_MATE')" class="pure-button" id="running_mate_id_back">Back</button>
                            </p>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    </div>
    `,
    data() {
        return {
            previewMode: 'START',
            previewSubMode: 'SCENARIO',
            selectedCandIdx: 0,
            selectedMateIdx: 0,
            selectedGameMode: '1'
        };
    },
    computed: {
        jetData() { return this.$TCT.jet_data; },
        currentElection() { return this.$TCT.elections[0]; },
        credits() { return this.$TCT.credits; },
        recommendedReadingEnabled() {
            return this.currentElection?.fields?.recommended_reading_enabled !== false;
        },
        recommendedReadingPreviewHtml() {
            return this.currentElection?.fields?.recommended_reading || '<p><em>No recommended reading content.</em></p>';
        },
        activeCandidates() {
            return this.$TCT.candidates.filter(c => c.fields.is_active === 1 && !c.fields.running_mate);
        },
        selectedPreviewCandidate() {
            return this.activeCandidates[this.selectedCandIdx];
        },
        availableRunningMates() {
            if (!this.selectedPreviewCandidate) return [];
            const rmpks = this.$TCT.running_mates
                .filter(rm => rm.fields.candidate === this.selectedPreviewCandidate.pk)
                .map(rm => rm.fields.running_mate);
            return this.$TCT.candidates.filter(c => rmpks.includes(c.pk));
        },
        selectedPreviewRunningMate() {
            return this.availableRunningMates[this.selectedMateIdx];
        },
        baseStyle() {
            return {
                backgroundImage: this.jetData.backgroundImageUrl ? `url('${this.jetData.backgroundImageUrl}')` : 'none',
                backgroundColor: this.jetData.containerColor || '#eee',
                minHeight: '600px',
                backgroundSize: 'cover',
                backgroundAttachment: 'fixed',
                backgroundPosition: 'center',
                padding: '2em 0',
                zoom: '1.0'
            };
        },
        containerStyle() {
            return {
                backgroundColor: this.jetData.containerColor || '#FFF',
                border: '.3em solid #C9C9C9'
            };
        },
        windowStyle() {
            return {
                backgroundColor: this.jetData.windowColor || '#FFF',
                borderColor: '#C9C9C9'
            };
        },
        headerStyle() {
            return {
                backgroundColor: this.jetData.headerColor || '#000',
                borderColor: '#C9C9C9'
            };
        },
        innerWindowStyle() {
            return {
                backgroundColor: this.jetData.innerWindowColor || '#FFF',
                color: this.jetData.innerWindowTextColor || '#000000',
                borderColor: '#C9C9C9'
            };
        },
        descriptionWindowStyle() {
            return {
                backgroundColor: this.jetData.descriptionWindowColor || '#f8f8f8',
                color: this.jetData.descriptionWindowTextColor || '#000000'
            };
        },
        startButtonStyle() {
            return { backgroundColor: this.jetData.startButtonColor || '#e8e8e8' };
        }
    },
    methods: {
        setPreviewMode(mode) {
            this.previewMode = mode;
            if (mode === 'ELECTION') {
                this.previewSubMode = 'SCENARIO';
            }
            if (mode === 'RUNNING_MATE') {
                this.selectedMateIdx = 0;
            }
        },
        setPreviewSubMode(mode) {
            this.previewSubMode = mode;
        },
        onCandidateSelected(e) {
            this.selectedCandIdx = parseInt(e.target.value);
        },
        onRunningMateSelected(e) {
            this.selectedMateIdx = parseInt(e.target.value);
        },
        onGameModeSelected(e) {
            this.selectedGameMode = e.target.value;
        }
    }
});
