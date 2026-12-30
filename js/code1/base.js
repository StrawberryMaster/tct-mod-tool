"use strict";

const LONG_DESCRIPTION_WRAP_OPEN = "<div style='overflow: auto; height: 205px; margin-top: -1em'>";
const LONG_DESCRIPTION_WRAP_CLOSE = "</div>";

function getLongDescriptionInner(value) {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    const openMatch = trimmed.match(/^<div\b[^>]*>/i);
    if (!openMatch) return null;
    const styleMatch = openMatch[0].match(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (!styleMatch) return null;
    const style = (styleMatch[1] ?? styleMatch[2] ?? '').replace(/\s+/g, '').toLowerCase();
    if (!style.includes('overflow:auto') || !style.includes('height:205px') || !style.includes('margin-top:-1em')) return null;
    if (!/<\/div>$/i.test(trimmed)) return null;
    return trimmed.slice(openMatch[0].length, trimmed.length - LONG_DESCRIPTION_WRAP_CLOSE.length);
}

class TCTCode1Data {
    constructor() {
        this.elections = [];
        this.candidates = [];
        this.running_mates = [];
        this.global_parameters = [];
        this.temp_election_list = [];
        this.credits = "Not Dan Bryan";
        this.jet_data = {
            headerColor: "#700016",
            headerTextColor: "#ffffff",
            windowColor: "#bfe6ff",
            containerColor: "#ffffff",
            innerWindowColor: "#e8fbff",
            innerWindowTextColor: "#000000",
            descriptionWindowColor: "#f8f8f8",
            descriptionWindowTextColor: "#000000",
            startButtonColor: "#ffa0a0",
            bannerImageUrl: "https://www.newcampaigntrail.com/static/images/banner_classic.png",
            backgroundImageUrl: "https://www.jetsimon.com/public/static/images/background.jpg",
            gameTitle: "THE CAMPAIGN TRAIL",
            customQuote: "",
            quoteTextColor: "#ffffff",
            endingTextColor: "#000000",
            modBoxTheme: {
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
            }
        };

        this.loadDefaultData();
        this.templates = [];
    }

    static isLongDescriptionWrapped(value) {
        return getLongDescriptionInner(value) !== null;
    }

    static unwrapLongDescription(value) {
        const inner = getLongDescriptionInner(value);
        return inner === null ? value : inner;
    }

    static wrapLongDescription(value) {
        if (TCTCode1Data.isLongDescriptionWrapped(value)) return value;
        return LONG_DESCRIPTION_WRAP_OPEN + (value == null ? '' : value) + LONG_DESCRIPTION_WRAP_CLOSE;
    }

    static setLongDescriptionWrapped(value, wrapped) {
        return wrapped ? TCTCode1Data.wrapLongDescription(value) : TCTCode1Data.unwrapLongDescription(value);
    }

    static updateLongDescriptionText(value, newText) {
        if (TCTCode1Data.isLongDescriptionWrapped(value)) {
            return LONG_DESCRIPTION_WRAP_OPEN + (newText == null ? '' : newText) + LONG_DESCRIPTION_WRAP_CLOSE;
        }
        return newText;
    }

    async fetchTemplates() {
        console.log("Fetching templates...");
        try {
            const resp = await fetch('js/code1/data/election.json');
            if (!resp.ok) {
                console.error("Fetch failed with status:", resp.status);
                return;
            }
            const data = await resp.json();
            console.log("Templates fetched successfully, count:", data.length);

            // reversing raw data first
            data.sort((a, b) => (b.fields.year || 0) - (a.fields.year || 0));

            // clear and push to trigger reactivity properly
            this.templates.length = 0;
            this.templates.push(...data);
            console.log("Templates array populated. Current length:", this.templates.length);
        } catch (e) {
            console.error("Error in fetchTemplates:", e);
        }
    }

    async applyTemplate(electionPk) {
        try {
            const [candResp, rmResp] = await Promise.all([
                fetch('js/code1/data/candidate.json'),
                fetch('js/code1/data/running_mate.json')
            ]);
            const allCandidates = await candResp.json();
            const allRunningMates = await rmResp.json();

            const election = this.templates.find(e => e.pk == electionPk);
            if (!election) return false;

            this.elections = [JSON.parse(JSON.stringify(election))];
            if (!this.elections[0].fields.display_year) {
                this.elections[0].fields.display_year = String(this.elections[0].fields.year);
            }
            if (this.elections[0].fields.recommended_reading_enabled == null) {
                this.elections[0].fields.recommended_reading_enabled = true;
            }
            if (this.elections[0].fields.has_visits == null) {
                this.elections[0].fields.has_visits = 0;
            }
            // update temp_election_list too
            this.temp_election_list = [{
                "id": election.pk,
                "year": election.fields.year,
                "is_premium": 0,
                "display_year": election.fields.display_year || String(election.fields.year)
            }];

            this.candidates = allCandidates.filter(c => c.fields.election == electionPk);

            const candPks = new Set(this.candidates.map(c => Number(c.pk)));
            this.running_mates = allRunningMates.filter(rm =>
                rm && rm.fields &&
                candPks.has(Number(rm.fields.candidate)) &&
                candPks.has(Number(rm.fields.running_mate))
            );

            // mark candidates as running mates if they appear in the running_mate table
            const rmPksSet = new Set(this.running_mates.map(rm => Number(rm.fields.running_mate)));
            this.candidates.forEach(c => {
                c.fields.running_mate = rmPksSet.has(Number(c.pk));
            });

            this.credits = "Dan Bryan";

            // reset theme to defaults for templates
            this.jet_data = {
                headerColor: "#700016",
                headerTextColor: "#ffffff",
                windowColor: "#bfe6ff",
                containerColor: "#ffffff",
                innerWindowColor: "#e8fbff",
                innerWindowTextColor: "#000000",
                descriptionWindowColor: "#f8f8f8",
                descriptionWindowTextColor: "#000000",
                startButtonColor: "#e8e8e8",
                bannerImageUrl: "https://www.newcampaigntrail.com/static/images/banner_classic.png",
                backgroundImageUrl: "https://www.jetsimon.com/public/static/images/background.jpg",
                gameTitle: "THE CAMPAIGN TRAIL",
                customQuote: "",
                quoteTextColor: "#ffffff",
                endingTextColor: "#000000",
                modBoxTheme: {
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
                }
            };

            return true;
        } catch (e) {
            console.error("Error applying template:", e);
            return false;
        }
    }

    getValidRunningMates() {
        const pks = new Set((this.candidates || []).map(c => Number(c.pk)));
        return (this.running_mates || []).filter(rm =>
            rm && rm.fields &&
            pks.has(Number(rm.fields.candidate)) &&
            pks.has(Number(rm.fields.running_mate))
        );
    }

    sanitizeRunningMates() {
        const kept = this.getValidRunningMates();
        const dropped = this.running_mates.length - kept.length;
        if (dropped > 0) {
            this.running_mates.splice(0, this.running_mates.length, ...kept);
        }
        return dropped;
    }

    loadDefaultData() {
        this.elections = [
            {
                "model": "campaign_trail.election",
                "pk": 20,
                "fields": {
                    "year": 2016,
                    "display_year": "2016",
                    "summary": "Put election description here. You can use html tags here too.",
                    "site_description": "",
                    "image_url": "https://www.jetsimon.com/public/exampleelection.png",
                    "winning_electoral_vote_number": 270,
                    "advisor_url": "123",
                    "recommended_reading": "<ul>\n<li><a href=https://www.chicagotribune.com/opinion/editorials/ct-edit-chicago-tribune-biden-endorsement-20200925-lnyxsb5qvrftnjjmj3rnzj33jy-story.html>Our Case For Joe Biden</a></li>\n</ul>",
                    "recommended_reading_enabled": true,
                    "has_visits": 1,
                    "no_electoral_majority_image": "../static/images/2012-no-majority.jpg"
                }
            }
        ];

        this.candidates = [
            {
                "model": "campaign_trail.candidate",
                "pk": 1001,
                "fields": {
                    "first_name": "Mr",
                    "last_name": "President",
                    "election": 20,
                    "party": "Turbo Team",
                    "state": "Idaho",
                    "priority": 1,
                    "description": "<p>Put description here</p>",
                    "color_hex": "#0000FF",
                    "secondary_color_hex": null,
                    "is_active": 1,
                    "image_url": "https://www.jetsimon.com/public/candidateexample.png",
                    "electoral_victory_message": "This guy wins!",
                    "electoral_loss_message": "This guy loses!",
                    "no_electoral_majority_message": "We all win?",
                    "description_as_running_mate": null,
                    "candidate_score": 1,
                    "running_mate": false
                }
            },
            {
                "model": "campaign_trail.candidate",
                "pk": 1002,
                "fields": {
                    "first_name": "Running",
                    "last_name": "Mate",
                    "election": 20,
                    "party": "Turbo Team",
                    "state": "Idaho",
                    "priority": 1,
                    "description": "<p>Put description here</p>",
                    "color_hex": "#0000FF",
                    "secondary_color_hex": null,
                    "is_active": 0,
                    "image_url": "https://www.jetsimon.com/public/candidateexample.png",
                    "electoral_victory_message": "This guy wins!",
                    "electoral_loss_message": "This guy loses!",
                    "no_electoral_majority_message": "We all win?",
                    "description_as_running_mate": "Description as running mate...",
                    "candidate_score": 1,
                    "running_mate": true
                }
            }
        ];

        this.running_mates = [
            {
                "model": "campaign_trail.running_mate",
                "pk": 500,
                "fields": {
                    "candidate": 1001,
                    "running_mate": 1002
                }
            }
        ];

        this.global_parameters = [
            {
                "model": "campaign_trail.global_parameter",
                "pk": 1,
                "fields": {
                    "vote_variable": 1.125,
                    "max_swing": 0.12,
                    "start_point": 0.94,
                    "candidate_issue_weight": 10,
                    "running_mate_issue_weight": 3,
                    "issue_stance_1_max": -0.71,
                    "issue_stance_2_max": -0.3,
                    "issue_stance_3_max": -0.125,
                    "issue_stance_4_max": 0.125,
                    "issue_stance_5_max": 0.3,
                    "issue_stance_6_max": 0.71,
                    "global_variance": 0.01,
                    "state_variance": 0.005,
                    "question_count": 25,
                    "default_map_color_hex": "#C9C9C9",
                    "no_state_map_color_hex": "#999999"
                }
            }
        ];

        this.temp_election_list = [
            {
                "id": 20,
                "year": 2016,
                "is_premium": 0,
                "display_year": "2016"
            }
        ];
    }

    changePk(type, oldPk, newPk) {
        oldPk = Number(oldPk);
        newPk = Number(newPk);
        if (oldPk === newPk || isNaN(oldPk) || isNaN(newPk)) return false;

        if (type === 'candidate') {
            const candidate = this.candidates.find(c => c.pk === oldPk);
            if (!candidate) return false;

            if (this.candidates.some(c => c.pk === newPk)) {
                alert(`PK ${newPk} is already in use by another candidate.`);
                return false;
            }

            candidate.pk = newPk;

            this.running_mates.forEach(rm => {
                if (rm.fields.candidate === oldPk) rm.fields.candidate = newPk;
                if (rm.fields.running_mate === oldPk) rm.fields.running_mate = newPk;
            });

            return true;
        }

        if (type === 'running_mate') {
            const rm = this.running_mates.find(r => r.pk === oldPk);
            if (!rm) return false;

            if (this.running_mates.some(r => r.pk === newPk)) {
                alert(`PK ${newPk} is already in use by another running mate link.`);
                return false;
            }

            rm.pk = newPk;
            return true;
        }

        if (type === 'election') {
            const election = this.elections.find(e => e.pk === oldPk);
            if (!election) return false;

            election.pk = newPk;

            this.candidates.forEach(c => {
                if (c.fields.election === oldPk) c.fields.election = newPk;
            });

            this.temp_election_list.forEach(t => {
                if (t.id === oldPk) t.id = newPk;
            });

            return true;
        }

        return false;
    }

    exportCode1() {
        let code = "";

        const electionPk = this.elections[0]?.pk || 20;

        // export elections
        code += "campaignTrail_temp.election_json = " + JSON.stringify(this.elections, (key, value) => {
            if (key === "site_description" && typeof value === "string" && !value.trim()) return undefined;
            return value;
        }, 4) + ";\n\n";

        // export temp election list
        code += "campaignTrail_temp.temp_election_list = " + JSON.stringify(this.temp_election_list, null, 4) + ";\n\n";

        if (this.elections[0]?.fields?.recommended_reading_enabled) {
            code += "RecReading = true;\n\n";
        }

        // export credits
        code += "campaignTrail_temp.credits = " + JSON.stringify(this.credits) + ";\n\n";

        // export global parameters
        code += "campaignTrail_temp.global_parameter_json = " + JSON.stringify(this.global_parameters, null, 4) + ";\n\n";

        // export candidates
        code += "campaignTrail_temp.candidate_json = " + JSON.stringify(this.candidates, null, 4) + ";\n\n";

        // export running mates
        code += "campaignTrail_temp.running_mate_json = " + JSON.stringify(this.getValidRunningMates(), null, 4) + ";\n\n";

        // export opponents
        const activeCandidates = this.candidates.filter(c => !c.fields.running_mate).map(c => c.pk);
        code += "campaignTrail_temp.opponents_default_json = " + JSON.stringify([{ "election": electionPk, "candidates": activeCandidates }], null, 4) + ";\n\n";
        code += "campaignTrail_temp.opponents_weighted_json = " + JSON.stringify([{ "election": electionPk, "candidates": activeCandidates }], null, 4) + ";\n\n";

        // export modBoxTheme
        if (this.jet_data.modBoxTheme) {
            const modBoxTheme = Object.fromEntries(
                Object.entries(this.jet_data.modBoxTheme).filter(([key, value]) => {
                    if (key === "site_title" || key === "site_image_url") return false;
                    return typeof value !== "string" || value.trim() !== "";
                })
            );
            if (Object.keys(modBoxTheme).length > 0) {
                code += "campaignTrail_temp.modBoxTheme = " + JSON.stringify(modBoxTheme, null, 4) + ";\n\n";
            }
        }

        // export jet_data (for theming)
        code += "jet_data = " + JSON.stringify(this.jet_data, null, 4) + ";\n\n";

        // export theme injection code
        code += "//#startcode\n";
        code += this.generateThemeCode();
        code += "\n//#endcode\n";

        return code;
    }

    generateThemeCode() {
        const jd = this.jet_data;
        let quoteHtml = jd.customQuote ? `<font id="wittyquote" size="4"><em>${jd.customQuote}</em></font>` : "";
        const headerMarkup = jd.gameTitle !== "THE CAMPAIGN TRAIL" || jd.customQuote
            ? `\n              <h2>${jd.gameTitle}</h2>${quoteHtml}\n            `
            : null;

        return `
function applyTheme(theme) {
    const gameHeader = document.querySelector(".game_header");
    if (gameHeader && theme.coloring_title) {
        gameHeader.style.backgroundColor = theme.coloring_title;
    }

    const gameWindow = document.getElementById("game_window");
    if (gameWindow && theme.coloring_window) {
        gameWindow.style.backgroundColor = theme.coloring_window;
    }

    const container = document.querySelector(".container");
    if (container && theme.coloring_container) {
        container.style.backgroundColor = theme.coloring_container;
    }

    const headerImg = document.getElementById("header");
    if (headerImg && theme.header_image) {
        headerImg.src = theme.header_image;
    }

    if (theme.body_background) {
        document.body.style.backgroundImage = \`url("\${theme.body_background}")\`;
        document.body.style.backgroundSize = "cover";
        document.body.style.backgroundAttachment = "fixed";
    }

    const style = document.createElement("style");
    style.textContent = \`
      #results_container { color: ${jd.endingTextColor}; }
      #wittyquote { color: ${jd.quoteTextColor}; }
      .game_header h2 { color: ${jd.headerTextColor}; }
      .inner_window_w_desc { background-color: ${jd.innerWindowColor} !important; color: ${jd.innerWindowTextColor}; }
      .inner_window_front, .person_description_window, .election_description_window, .description_window_small { background-color: ${jd.descriptionWindowColor} !important; color: ${jd.descriptionWindowTextColor}; }
      .campaign_trail_start_emphasis { background-color: ${jd.startButtonColor} !important; }
    \`;
    document.head.appendChild(style);
}

${headerMarkup !== null ? `corrr = ${JSON.stringify(headerMarkup)};` : ""}

const theme = nct_stuff.themes[nct_stuff.selectedTheme];

// define / override theme values
theme.coloring_title     = "${jd.headerColor}";
theme.coloring_window    = "${jd.windowColor}";
theme.coloring_container = "${jd.containerColor}";
theme.header_image = "${jd.bannerImageUrl}";
theme.body_background = "${jd.backgroundImageUrl}";

applyTheme(theme);
        `.trim();
    }

    loadCode1(fileContent) {
        // initialize empty schema variables
        const campaignTrail_temp = {
            election_json: null,
            candidate_json: null,
            running_mate_json: null,
            global_parameter_json: null,
            temp_election_list: null,
            credits: null,
            modBoxTheme: null
        };

        const mockTheme = {};
        const nct_stuff = {
            themes: {
                classic: mockTheme
            },
            selectedTheme: "classic"
        };

        let RecReading = true;
        let corrr = "";

        const elementStyles = {};
        const elementAttributes = {};
        const elementDatasets = {};
        const elementClassLists = {};
        const elementParents = {};
        const elementSheets = {};
        const elementOptions = {};
        let capturedStyleText = "";

        // helper mock element generator
        const createMockElement = (id) => {
            if (!elementStyles[id]) elementStyles[id] = {};
            if (!elementAttributes[id]) elementAttributes[id] = {};
            const styleTarget = elementStyles[id];
            if (typeof styleTarget.setProperty !== 'function') {
                Object.defineProperties(styleTarget, {
                    setProperty: {
                        value(name, value) { this[name] = value; },
                        enumerable: false
                    },
                    removeProperty: {
                        value(name) { delete this[name]; },
                        enumerable: false
                    },
                    getPropertyValue: {
                        value(name) { return this[name] == null ? '' : this[name]; },
                        enumerable: false
                    }
                });
            }
            return {
                style: new Proxy(styleTarget, {
                    set(target, prop, value) {
                        target[prop] = value;
                        return true;
                    }
                }),
                get textContent() { return capturedStyleText; },
                set textContent(val) { capturedStyleText = val; },
                get innerHTML() { return elementAttributes[id].innerHTML || ""; },
                set innerHTML(val) { elementAttributes[id].innerHTML = val; },
                get outerHTML() { return elementAttributes[id].outerHTML || ""; },
                set outerHTML(val) { elementAttributes[id].outerHTML = val; },
                get src() { return elementAttributes[id].src || ""; },
                set src(val) { elementAttributes[id].src = val; },
                get background() { return elementAttributes[id].background || ""; },
                set background(val) { elementAttributes[id].background = val; },
                get dataset() {
                    if (!elementDatasets[id]) elementDatasets[id] = {};
                    return elementDatasets[id];
                },
                get sheet() {
                    if (!elementSheets[id]) {
                        elementSheets[id] = {
                            cssRules: [],
                            insertRule(rule, index) {
                                const at = typeof index === 'number' && index >= 0
                                    ? Math.min(index, this.cssRules.length)
                                    : this.cssRules.length;
                                this.cssRules.splice(at, 0, { cssText: rule });
                                return at;
                            },
                            deleteRule(index) { this.cssRules.splice(index, 1); },
                            replaceSync() { this.cssRules.length = 0; }
                        };
                    }
                    return elementSheets[id];
                },
                get options() {
                    if (!elementOptions[id]) {
                        const opts = [];
                        opts.add = function(option, before) {
                            if (typeof before === 'number') opts.splice(before, 0, option);
                            else opts.push(option);
                        };
                        opts.remove = function(index) {
                            if (typeof index === 'number') opts.splice(index, 1);
                        };
                        elementOptions[id] = opts;
                    }
                    return elementOptions[id];
                },
                get classList() {
                    if (!elementClassLists[id]) {
                        elementClassLists[id] = {
                            add() {},
                            remove() {},
                            toggle() { return false; },
                            contains() { return false; },
                            replace() {}
                        };
                    }
                    return elementClassLists[id];
                },
                get parentNode() {
                    if (!elementParents[id]) elementParents[id] = createMockElement('parent-of-' + id);
                    return elementParents[id];
                },
                get parentElement() { return this.parentNode; },
                get firstChild() { return null; },
                get lastChild() { return null; },
                get firstElementChild() { return null; },
                get lastElementChild() { return null; },
                get nextSibling() { return null; },
                get previousSibling() { return null; },
                get nextElementSibling() { return null; },
                get previousElementSibling() { return null; },
                get children() { return []; },
                get childNodes() { return []; },
                get ownerDocument() { return mockDocument; },
                getAttribute(attr) { return elementAttributes[id][attr] ?? null; },
                setAttribute(attr, val) { elementAttributes[id][attr] = val; },
                removeAttribute(attr) { delete elementAttributes[id][attr]; },
                hasAttribute(attr) { return Object.prototype.hasOwnProperty.call(elementAttributes[id], attr); },
                appendChild(child) { return child || createMockElement('child'); },
                insertBefore(newNode, refNode) { return newNode || refNode || createMockElement('child'); },
                replaceChild(newNode, oldNode) { return oldNode || newNode; },
                removeChild(child) { return child || createMockElement('child'); },
                prepend(...nodes) { return nodes[0]; },
                append(...nodes) { return nodes[0]; },
                before() {},
                after() {},
                remove() {},
                cloneNode() { return createMockElement(id); },
                addEventListener() {},
                removeEventListener() {},
                dispatchEvent() { return true; },
                click() {},
                focus() {},
                blur() {},
                scrollIntoView() {},
                querySelector() { return createMockElement('generic-child'); },
                querySelectorAll() { return [createMockElement('generic-child')]; },
                getElementsByClassName(cls) { return [createMockElement(cls)]; },
                getElementsByTagName(tag) { return [createMockElement(tag)]; },
                closest() { return null; },
                matches() { return false; },
                getBoundingClientRect() {
                    return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON() { return this; } };
                }
            };
        };

        const mockDocument = {
            querySelector(sel) { return createMockElement(sel); },
            querySelectorAll(sel) { return [createMockElement(sel)]; },
            getElementById(id) { return createMockElement(id); },
            getElementsByClassName(cls) { return [createMockElement(cls)]; },
            getElementsByTagName(tag) { return [createMockElement(tag)]; },
            getElementsByName(name) { return [createMockElement(name)]; },
            createElement(tag) { return createMockElement(tag); },
            createTextNode() { return createMockElement('text'); },
            createDocumentFragment() { return createMockElement('fragment'); },
            createEvent() { return { initEvent() {}, initCustomEvent() {} }; },
            head: createMockElement('head'),
            body: createMockElement('body'),
            documentElement: createMockElement('html'),
            cookie: "",
            readyState: "complete",
            title: "",
            addEventListener() {},
            removeEventListener() {},
            dispatchEvent() { return true; }
        };

        let mockTimerId = 1;
        const mockWindow = {
            setInterval() { return mockTimerId++; },
            setTimeout() { return mockTimerId++; },
            clearInterval() {},
            clearTimeout() {},
            requestAnimationFrame() { return mockTimerId++; },
            cancelAnimationFrame() {},
            addEventListener() {},
            removeEventListener() {},
            getComputedStyle(el) { return el && el.style ? el.style : {}; },
            document: mockDocument,
            location: { href: "", hostname: "", pathname: "", search: "", hash: "" },
            navigator: { userAgent: "" },
            innerWidth: 1280,
            innerHeight: 800
        };

        const mockJQuery = function(sel) {
            const el = createMockElement(typeof sel === 'string' ? sel : 'jquery-target');
            const result = [el];
            const chain = () => result;

            [
                'css', 'append', 'prepend', 'appendTo', 'prependTo', 'after', 'before',
                'insertBefore', 'insertAfter', 'remove', 'empty', 'addClass', 'removeClass',
                'toggleClass', 'on', 'off', 'one', 'click', 'dblclick', 'change', 'keyup',
                'keydown', 'keypress', 'submit', 'focus', 'blur', 'hover', 'show', 'hide',
                'toggle', 'fadeIn', 'fadeOut', 'fadeToggle', 'fadeTo', 'slideDown', 'slideUp',
                'slideToggle', 'animate', 'stop', 'delay', 'find', 'children', 'parent',
                'parents', 'closest', 'eq', 'first', 'last', 'filter', 'not', 'slice',
                'wrap', 'unwrap', 'trigger', 'scrollTop', 'scrollLeft', 'offset', 'position',
                'ready', 'load', 'resize', 'scroll', 'mousemove', 'mouseout', 'mouseover',
                'mousedown', 'mouseup'
            ].forEach(method => { result[method] = chain; });

            result.html = function(value) {
                if (arguments.length === 0) return el.innerHTML;
                el.innerHTML = value;
                return result;
            };
            result.text = function(value) {
                if (arguments.length === 0) return el.innerHTML.replace(/<[^>]*>/g, '');
                el.textContent = value;
                return result;
            };
            result.val = function(value) {
                if (arguments.length === 0) return el.value == null ? '' : el.value;
                el.value = value;
                return result;
            };
            result.attr = function(name, value) {
                if (arguments.length === 1) return el.getAttribute(name);
                el.setAttribute(name, value);
                return result;
            };
            result.removeAttr = function(name) {
                el.removeAttribute(name);
                return result;
            };
            result.prop = function(name, value) {
                if (arguments.length === 1) return el[name] ?? el.getAttribute(name);
                el[name] = value;
                return result;
            };
            result.hasClass = () => false;
            result.is = () => false;
            result.width = function(value) { return arguments.length === 0 ? 0 : result; };
            result.height = function(value) { return arguments.length === 0 ? 0 : result; };
            result.data = function(key, value) {
                const ds = el.dataset;
                if (arguments.length === 0) return ds;
                if (arguments.length === 1) return ds[key];
                ds[key] = value;
                return result;
            };
            result.get = function(index) { return result[Number(index) || 0] || el; };
            result.toArray = () => result.slice();
            result.clone = () => mockJQuery(sel);
            result.each = function(fn) {
                if (typeof fn === 'function') {
                    try { fn.call(el, 0, el); } catch (err) { console.warn("jQuery each mock skipped error:", err); }
                }
                return result;
            };
            return result;
        };
        mockJQuery.fn = {};
        mockJQuery.each = function(obj, fn) {
            if (obj && typeof fn === 'function') {
                try {
                    if (Array.isArray(obj)) obj.forEach((v, i) => fn(i, v));
                    else Object.keys(obj).forEach(k => fn(k, obj[k]));
                } catch (err) { console.warn("jQuery each mock skipped error:", err); }
            }
            return obj;
        };
        mockJQuery.extend = function(target, ...sources) {
            return Object.assign(target || {}, ...sources);
        };
        mockJQuery.ajax = function() {
            const jqXHR = { done() { return jqXHR; }, fail() { return jqXHR; }, always() { return jqXHR; }, then() { return jqXHR; } };
            return jqXHR;
        };

        const mockMutationObserver = class {
            constructor(callback) { this.callback = callback; }
            observe() {}
            disconnect() {}
            takeRecords() { return []; }
        };

        const extractColorsFromCSS = (css) => {
            const extracted = {};
            let match;

            match = css.match(/#results_container\s*\{\s*color:\s*([^;!]+)/);
            if (match) extracted.endingTextColor = match[1].trim();

            match = css.match(/#wittyquote\s*\{\s*color:\s*([^;!]+)/);
            if (match) extracted.quoteTextColor = match[1].trim();

            match = css.match(/\.game_header\s+h2\s*\{\s*color:\s*([^;!]+)/);
            if (match) extracted.headerTextColor = match[1].trim();

            match = css.match(/\.inner_window_w_desc\s*\{\s*background-color:\s*([^;!]+)/);
            if (match) extracted.innerWindowColor = match[1].trim();

            match = css.match(/\.inner_window_w_desc\s*\{[^}]*?[^\w-]color:\s*([^;!]+)/);
            if (match) extracted.innerWindowTextColor = match[1].trim();

            match = css.match(/\.inner_window_front[^{]*\{\s*background-color:\s*([^;!]+)/);
            if (match) extracted.descriptionWindowColor = match[1].trim();

            match = css.match(/\.inner_window_front[^{]*\{[^}]*?[^\w-]color:\s*([^;!]+)/);
            if (match) extracted.descriptionWindowTextColor = match[1].trim();

            match = css.match(/\.campaign_trail_start_emphasis\s*\{\s*background-color:\s*([^;!]+)/);
            if (match) extracted.startButtonColor = match[1].trim();

            return extracted;
        };

        try {
            const runSandbox = new Function(
                'campaignTrail_temp', 'nct_stuff', 'document', 'window', '$', 'jQuery', 'MutationObserver',
                `
                let e = campaignTrail_temp;
                let RecReading = true;
                let corrr = "";
                let selectedTheme = nct_stuff.themes[nct_stuff.selectedTheme];

                try {
                    ${fileContent}
                } catch(err) {
                    console.warn("Caught runtime exception during sandbox parse, continuing...", err);
                }

                return { campaignTrail_temp, nct_stuff, RecReading, corrr };
                `
            );

            const result = runSandbox(
                campaignTrail_temp, nct_stuff, mockDocument, mockWindow, mockJQuery, mockJQuery, mockMutationObserver
            );

            const ct = result.campaignTrail_temp;

            // harvest the standard data sets
            if (ct.election_json) this.elections = ct.election_json;
            if (ct.candidate_json) this.candidates = ct.candidate_json;
            if (ct.running_mate_json) this.running_mates = ct.running_mate_json;
            if (ct.global_parameter_json) this.global_parameters = ct.global_parameter_json;
            if (ct.temp_election_list) this.temp_election_list = ct.temp_election_list;
            if (ct.credits) this.credits = ct.credits;

            if (this.elections?.[0]?.fields) {
                this.elections[0].fields.recommended_reading_enabled = result.RecReading !== false;
                if (this.elections[0].fields.has_visits == null) {
                    this.elections[0].fields.has_visits = 0;
                }
                if (result.RecReading && typeof result.RecReading === 'string') {
                    this.elections[0].fields.recommended_reading = result.RecReading;
                }
            }

            // extract theming from modBoxTheme if present
            if (ct.modBoxTheme) {
                const mb = ct.modBoxTheme;
                this.jet_data.modBoxTheme = { ...this.jet_data.modBoxTheme, ...mb };
                if (mb.header_color) this.jet_data.headerColor = mb.header_color;
                if (mb.header_text_color) this.jet_data.headerTextColor = mb.header_text_color;
                if (mb.header_image_url) this.jet_data.bannerImageUrl = mb.header_image_url;
                if (mb.description_background_color) {
                    this.jet_data.descriptionWindowColor = mb.description_background_color;
                    this.jet_data.innerWindowColor = mb.description_background_color;
                }
                if (mb.description_text_color) {
                    this.jet_data.descriptionWindowTextColor = mb.description_text_color;
                    this.jet_data.innerWindowTextColor = mb.description_text_color;
                }
                if (mb.main_color) this.jet_data.containerColor = mb.main_color;
                if (mb.secondary_color) this.jet_data.windowColor = mb.secondary_color;
            }

            // extract theming from nct_stuff overrides
            const finalTheme = result.nct_stuff.themes[result.nct_stuff.selectedTheme] || {};
            if (finalTheme.coloring_title) this.jet_data.headerColor = finalTheme.coloring_title;
            if (finalTheme.coloring_window) this.jet_data.windowColor = finalTheme.coloring_window;
            if (finalTheme.coloring_container) this.jet_data.containerColor = finalTheme.coloring_container;
            if (finalTheme.header_image) this.jet_data.bannerImageUrl = finalTheme.header_image;
            if (finalTheme.body_background) this.jet_data.backgroundImageUrl = finalTheme.body_background;

            // extract theming from captured DOM/jQuery manipulations
            if (elementStyles['.container']?.backgroundColor) {
                this.jet_data.containerColor = elementStyles['.container'].backgroundColor;
            }
            if (elementStyles['#game_window']?.backgroundColor) {
                this.jet_data.windowColor = elementStyles['#game_window'].backgroundColor;
            }
            if (elementStyles['#game_window']?.backgroundImage) {
                const bgStr = elementStyles['#game_window'].backgroundImage;
                const match = bgStr.match(/url\(['"]?([^'")]+)['"]?\)/);
                if (match) this.jet_data.backgroundImageUrl = match[1];
            }
            if (elementAttributes['header']?.src) {
                this.jet_data.bannerImageUrl = elementAttributes['header'].src;
            }
            if (elementAttributes['body']?.background) {
                this.jet_data.backgroundImageUrl = elementAttributes['body'].background;
            }

            // extract from CSS block
            if (capturedStyleText) {
                const extracted = extractColorsFromCSS(capturedStyleText);
                Object.assign(this.jet_data, extracted);
            }

            // extract quote and game title from corrr if it was generated
            if (result.corrr) {
                const titleMatch = result.corrr.match(/<h2>(.*?)<\/h2>/i);
                if (titleMatch) {
                    this.jet_data.gameTitle = titleMatch[1];
                }
                const quoteMatch = result.corrr.match(/<font id=['"]wittyquote['"][^>]*><em>(.*?)<\/em><\/font>/i);
                if (quoteMatch) {
                    this.jet_data.customQuote = quoteMatch[1];
                }
            }

        } catch (sandboxError) {
            console.error("Sandbox evaluation failed, falling back to regex scanning...", sandboxError);
        }

        // fallback regex parsing layer
        const source = typeof fileContent === 'string' ? fileContent.replace(/\r\n/g, '\n') : '';
        const extractString = (regex, fallback) => {
            const match = source.match(regex);
            return match ? match[1] : fallback;
        };

        // if sandbox fails to retrieve core arrays, scan them statically
        if (this.elections.length === 0 || !this.elections[0]) {
            const parseLiteral = (identifier) => {
                const assignmentRe = new RegExp(`(?:campaignTrail_temp|e)\\.${identifier}\\s*=`, 'g');
                let match;
                while ((match = assignmentRe.exec(source)) !== null) {
                    const literalStart = match.index + match[0].length;
                    let i = literalStart;
                    while (i < source.length && /\s/.test(source[i])) i++;
                    const startChar = source[i];
                    if (startChar === '{' || startChar === '[') {
                        let depth = 0;
                        let end = -1;
                        for (let j = i; j < source.length; j++) {
                            if (source[j] === startChar) depth++;
                            else if (source[j] === (startChar === '{' ? '}' : ']')) {
                                depth--;
                                if (depth === 0) {
                                    end = j + 1;
                                    break;
                                }
                            }
                        }
                        if (end !== -1) {
                            try {
                                return new Function(`return (${source.slice(i, end)});`)();
                            } catch {}
                        }
                    }
                }
                return null;
            };

            const electionJson = parseLiteral('election_json');
            const candidateJson = parseLiteral('candidate_json');
            const runningMateJson = parseLiteral('running_mate_json');
            const globalParameterJson = parseLiteral('global_parameter_json');
            const tempElectionList = parseLiteral('temp_election_list');
            const credits = extractString(/(?:campaignTrail_temp|e)\.credits\s*=\s*["']([^"']+)["']/, null);

            if (electionJson) this.elections = electionJson;
            if (candidateJson) this.candidates = candidateJson;
            if (runningMateJson) this.running_mates = runningMateJson;
            if (globalParameterJson) this.global_parameters = globalParameterJson;
            if (tempElectionList) this.temp_election_list = tempElectionList;
            if (credits) this.credits = credits;
        }

        // parse raw jet_data object literal from file content if present
        const jetDataMatch = source.match(/jet_data\s*=\s*(\{[\s\S]*?\})(?:;|\n)/);
        if (jetDataMatch) {
            try {
                const parsedJetData = new Function(`return (${jetDataMatch[1]});`)();
                if (parsedJetData && typeof parsedJetData === 'object') {
                    for (const key in parsedJetData) {
                        if (parsedJetData[key] !== undefined && parsedJetData[key] !== null) {
                            this.jet_data[key] = parsedJetData[key];
                        }
                    }
                }
            } catch (e) {
                console.warn("Failed to parse jet_data object literal via regex:", e);
            }
        }

        // parse modBoxTheme from fallback regex
        const modBoxThemeMatch = source.match(/campaignTrail_temp\.modBoxTheme\s*=\s*(\{[\s\S]*?\})(?:;|\n)/);
        if (modBoxThemeMatch) {
            try {
                const parsed = new Function(`return (${modBoxThemeMatch[1]});`)();
                if (parsed && typeof parsed === 'object') {
                    this.jet_data.modBoxTheme = { ...this.jet_data.modBoxTheme, ...parsed };
                }
            } catch (e) {
                console.warn("Failed to parse modBoxTheme object literal via regex:", e);
            }
        }

        // fallback regex extractions
        this.jet_data.headerColor = extractString(/coloring_title\s*=\s*["']([^"']+)["']/, this.jet_data.headerColor);
        this.jet_data.windowColor = extractString(/coloring_window\s*=\s*["']([^"']+)["']/, this.jet_data.windowColor);
        this.jet_data.containerColor = extractString(/\.container.*backgroundColor\s*=\s*["']([^"']+)["']/, this.jet_data.containerColor);
        this.jet_data.bannerImageUrl = extractString(/document\.getElementById\("header"\)\.src\s*=\s*["']([^"']+)["']/, this.jet_data.bannerImageUrl);
        this.jet_data.backgroundImageUrl = extractString(/document\.body\.background\s*=\s*["']([^"']+)["']/, this.jet_data.backgroundImageUrl);

        const bgImgMatch = source.match(/#game_window.*backgroundImage\s*=\s*["']url\(([^)]+)\)["']/);
        if (bgImgMatch) {
            this.jet_data.backgroundImageUrl = bgImgMatch[1];
        }

        const quoteMatch = source.match(/id=['"]wittyquote['"].*?><em>(.*?)<\/em>/i);
        if (quoteMatch) {
            this.jet_data.customQuote = quoteMatch[1];
        }

        // extract color modifications from CSS strings literal if present in raw file
        const extractedFallbackColors = extractColorsFromCSS(source);
        for (const key in extractedFallbackColors) {
            if (!extractedFallbackColors[key].includes('${')) {
                this.jet_data[key] = extractedFallbackColors[key];
            }
        }

        const droppedLinks = this.sanitizeRunningMates();
        if (droppedLinks > 0) {
            console.warn(`Removed ${droppedLinks} running mate link(s) that pointed at candidates missing from candidate_json.`);
        }

        return this.elections.length > 0;
    }

}

window.TCTCode1Data = TCTCode1Data;

// global reference for component registration
window.TCT1ComponentQueue = [];
window.registerCode1Component = function (name, definition) {
    if (window.TCTApp) {
        window.TCTApp.component(name, definition);
    } else {
        window.TCT1ComponentQueue.push({ name, definition });
    }
};
