/* ==================================================
   EVERHAVEN REBORN
   PHASE 18 — UNIFIED GAME PRESENTATION
   VERSION 1.0
   ================================================== */

(() => {

'use strict';

const $ = id => document.getElementById(id);

const game = $('game');
const menu = $('menu');
const toolbar = document.querySelector('.toolbar');
const side = $('side');
const content = $('panelContent');
const plan = $('plan');
const title = $('panelTitle');

if (!game || !menu || !toolbar ||
    !side || !content || !plan || !title) {

    console.error(
        'Everhaven Reborn: missing game elements'
    );

    return;

}

game.classList.add('eh-reborn');

/* ==================================================
   01 — COMPONENT HELPERS
   ================================================== */

function el(tag, cls = '', text = '') {

    const node = document.createElement(tag);

    node.className = cls;

    if (text) node.textContent = text;

    return node;

}

function btn(text, cls = '', action = null) {

    const node = el('button', cls, text);

    node.type = 'button';

    if (action) node.onclick = action;

    return node;

}

function money(n) {

    return '£' + Number(n || 0)
        .toLocaleString('en-GB');

}

/* ==================================================
   02 — GAME ICON LIBRARY
   ================================================== */

const ICONS = {

    build:
        '<path d="M3 11L12 3l9 8v10H3z"/>'+
        '<path d="M9 21v-7h6v7"/>'+
        '<path d="M17 7V4h3v6"/>',

    roads:
        '<path d="M5 22L9 2M19 22L15 2"/>'+
        '<path d="M12 3v4m0 3v4m0 3v4"/>',

    transport:
        '<rect x="4" y="3" width="16" height="16" rx="4"/>'+
        '<path d="M4 11h16M7 19v3m10-3v3"/>'+
        '<circle cx="8" cy="15" r="1"/>'+
        '<circle cx="16" cy="15" r="1"/>',

    terrain:
        '<path d="M2 21L9 7l5 8 3-5 5 11z"/>'+
        '<circle cx="18" cy="5" r="2"/>',

    landscape:
        '<path d="M12 22v-6M12 2L5 11h4l-6 7h18l-6-7h4z"/>',

    utilities:
        '<path d="M13 2L4 14h7l-1 8 10-13h-8z"/>',

    town:
        '<path d="M2 8l10-5 10 5zM4 21h16"/>'+
        '<path d="M6 9v10M12 9v10M18 9v10"/>',

    more:
        '<circle cx="5" cy="12" r="1.5"/>'+
        '<circle cx="12" cy="12" r="1.5"/>'+
        '<circle cx="19" cy="12" r="1.5"/>',

    population:
        '<circle cx="9" cy="7" r="3"/>'+
        '<path d="M2 21v-4a7 7 0 0114 0v4"/>'+
        '<path d="M17 4a3 3 0 010 6m1 3a5 5 0 014 5v3"/>',

    finance:
        '<circle cx="12" cy="12" r="9"/>'+
        '<path d="M15 7h-3a3 3 0 00-3 3v7m-2-5h7m-7 5h9"/>',

    happiness:
        '<circle cx="12" cy="12" r="9"/>'+
        '<path d="M8 14q4 5 8 0M8 9h.1M16 9h.1"/>',

    day:
        '<circle cx="12" cy="12" r="4"/>'+
        '<path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',

    inventory:
        '<path d="M3 7l9-4 9 4v12l-9 3-9-3z"/>'+
        '<path d="M3 7l9 4 9-4M12 11v11"/>',

    trade:
        '<path d="M3 7h17l-4-4m4 4-4 4"/>'+
        '<path d="M21 17H4l4-4m-4 4 4 4"/>',

    research:
        '<path d="M9 3h6m-5 0v7L4 20h16l-6-10V3M7 15h10"/>',

    achievements:
        '<path d="M7 3h10v7a5 5 0 01-10 0z"/>'+
        '<path d="M7 5H3v3a4 4 0 004 4m10-7h4v3a4 4 0 01-4 4M12 15v5m-5 1h10"/>',

    settings:
        '<circle cx="12" cy="12" r="4"/>'+
        '<path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>',

    habitats:
        '<ellipse cx="12" cy="16" rx="5" ry="4"/>'+
        '<ellipse cx="5" cy="9" rx="2" ry="3"/>'+
        '<ellipse cx="10" cy="5" rx="2" ry="3"/>'+
        '<ellipse cx="15" cy="5" rx="2" ry="3"/>'+
        '<ellipse cx="20" cy="9" rx="2" ry="3"/>',

    save:
        '<path d="M4 3h13l3 3v15H4zM8 3v7h8V3M8 21v-7h8v7"/>',

    water:
        '<path d="M12 2C8 8 5 11 5 15a7 7 0 0014 0c0-4-3-7-7-13z"/>',

    sewage:
        '<path d="M3 4h8v5h6v6h-6v5H3z"/>'+
        '<path d="M17 17q-3 4 0 5q3-1 0-5z"/>',

    telecom:
        '<path d="M12 8L6 22h12zM9 15h6"/>'+
        '<circle cx="12" cy="5" r="2"/>'+
        '<path d="M5 2q-5 5 0 10M19 2q5 5 0 10"/>',

    rail:
        '<path d="M7 2v20M17 2v20"/>'+
        '<path d="M4 4h16M4 9h16M4 14h16M4 19h16"/>',

    plane:
        '<path d="M12 2v20M3 15l9-7 9 7M8 20l4-3 4 3"/>',

    clock:
        '<circle cx="12" cy="12" r="9"/>'+
        '<path d="M12 6v6l4 2"/>',

    close:
        '<path d="M6 6l12 12M18 6L6 18"/>',

    menu:
        '<path d="M4 6h16M4 12h16M4 18h16"/>',

    fit:
        '<path d="M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5"/>'

};

function icon(name) {

    const node = el('span', 'eh-icon');

    node.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">'+
        (ICONS[name] || ICONS.more)+
        '</svg>';

    return node;

}

/* ==================================================
   03 — COLOUR IDENTITIES
   ================================================== */

const colours = {

    build: ['#b9788e','#f5dce5'],

    roads: ['#788d9a','#e0e9ed'],

    transport: ['#649ebc','#dceef7'],

    terrain: ['#9a9960','#efebd1'],

    landscape: ['#739d68','#e1eed8'],

    utilities: ['#c69a42','#fff0c8'],

    town: ['#987eaf','#ece2f4'],

    more: ['#b08098','#f1e2ea'],

    population: ['#719fb7','#e0edf5'],

    finance: ['#c69a42','#f9ebcc'],

    happiness: ['#cc849f','#f7e0e8'],

    day: ['#ceaa53','#fff0ce'],

    inventory: ['#b68e6d','#f3e6d7'],

    trade: ['#6e9c8b','#e0eee7'],

    research: ['#9483bd','#ece6f8'],

    achievements: ['#d0a344','#fff0c8'],

    settings: ['#8e94a7','#e8e9f0'],

    habitats: ['#83a46e','#e8efd9'],

    water: ['#68a9c9','#e0f2fa'],

    sewage: ['#81997d','#e5eee0'],

    telecom: ['#9c84b9','#eee4f6'],

    save: ['#8d9e79','#e8efdd']

};

function colour(node, id) {

    const c = colours[id] || colours.more;

    node.style.setProperty('--nav-color', c[0]);

    node.style.setProperty('--nav-bg', c[1]);

    return node;

}

function iconTile(id) {

    const node = el('span', 'eh-nav-art');

    colour(node, id);

    node.appendChild(icon(id));

    return node;

}

/* ==================================================
   04 — MAIN MENU BRANDING
   ================================================== */

document.title = 'Everhaven';

const hero = menu.querySelector('.hero');

if (hero) {

    const paragraphs = hero.querySelectorAll('p');

    if (paragraphs[0]) {

        paragraphs[0].textContent =
            'Your world. Your vision. Your rules.';

    }

    if (paragraphs[1]) {

        paragraphs[1].textContent =
            'Build · Create · Thrive';

    }

}

const heroArt = menu.querySelector('.hero-icon');

if (heroArt) {

    const image = new Image();

    image.src = './v2/housing/econManor.webp';

    image.alt = 'Everhaven';

    image.onerror = () => {

        heroArt.textContent = '🏡';

    };

    heroArt.replaceChildren(image);

}

/* ==================================================
   05 — PRESERVE GAME CONTROLS
   ================================================== */

const originals = new Map();

const originalNav = el('div', 'eh-original-nav');

for (const node of toolbar.querySelectorAll(
    '[data-panel]'
)) {

    originals.set(node.dataset.panel, node);

    originalNav.appendChild(node);

}

toolbar.replaceChildren(originalNav);

const navigation = new Map();

let activeSection = '';

let drawerMode = '';

let buildFilter = '';

let pendingBuild = null;

const drawer = el('section', 'eh-reborn-drawer');

drawer.hidden = true;

game.appendChild(drawer);

/* ==================================================
   06 — NAVIGATION STATE
   ================================================== */

function activate(id) {

    activeSection = id;

    for (const [key, node] of navigation) {

        node.classList.toggle(
            'active', key === id
        );

        node.setAttribute(
            'aria-pressed',
            String(key === id)
        );

    }

}

function hideDrawer() {

    drawer.hidden = true;

    drawerMode = '';

}

function closeOriginal() {

    if (!side.classList.contains('hidden')) {

        $('closePanel').click();

    }

}

function openOriginal(id) {

    hideDrawer();

    originals.get(id)?.click();

}

function closeAll() {

    hideDrawer();

    closeOriginal();

    if (!plan.classList.contains('hidden')) {

        $('cancel').click();

    }

    activate('');

}

function openDrawer(name, mode) {

    closeOriginal();

    drawer.replaceChildren();

    drawerMode = mode;

    const head = el('div', 'eh-drawer-heading');

    head.append(

        el('h2', '', name),

        btn('✕', 'eh-close', closeAll)

    );

    const body = el('div', 'eh-drawer-content');

    drawer.append(head, body);

    drawer.hidden = false;

    return body;

}

/* ==================================================
   07 — BUILDING REGISTRY
   ================================================== */

function buildings() {

    return {

        ...(window.TownEconomyBuildings || {}),

        ...(window.TownSimulationBuildings || {}),

        ...(window.TownFarmBuildings || {}),

        ...(window.TownIndustryBuildings || {})

    };

}

function groupOf(id) {

    const d = window.TownDescribeBuilding(id);

    const groups = {

        housing: 'Housing',

        retail: 'Shops',

        business: 'Commercial',

        utility: 'Utilities',

        public: 'Public services',

        factory: 'Industry',

        field: 'Agriculture',

        pen: 'Agriculture',

        storage: 'Agriculture',

        education: 'Education',

        healthcare: 'Healthcare'

    };

    return groups[d.kind] || 'Leisure & tourism';

}

function transportGroup(id, data) {

    const name = (
        id + ' ' + (data.name || '')
    ).toLowerCase();

    if (/airport|airfield|hangar|helipad/.test(name)) {

        return 'Aviation';

    }

    if (/harbour|harbor|marina|ferry|seaport|shipping port|fishing port|dock/.test(name)) {

        return 'Waterfront';

    }

    if (/subway|underground station|metro station/.test(name)) {

        return 'Underground';

    }

    if (/tram/.test(name)) return 'Trams';

    if (/railway|train station|rail station|rail depot|train depot/.test(name)) {

        return 'Rail';

    }

    if (/bus stop|bus station|bus depot|bus terminal/.test(name)) {

        return 'Bus';

    }

    if (/parking|car park|petrol station|charging station|taxi rank/.test(name)) {

        return 'Road services';

    }

    if (/freight|logistics|distribution cent/.test(name)) {

        return 'Logistics';

    }

    return null;

}

/* ==================================================
   08 — SCROLLABLE GAME COMPONENTS
   ================================================== */

const swipeEnabled = new WeakSet();

function swipe(node) {

    if (swipeEnabled.has(node)) return;

    swipeEnabled.add(node);

    let pointer = null;

    let start = 0;

    let initial = 0;

    let moved = false;

    let suppress = false;

    node.addEventListener('pointerdown', e => {

        if (e.pointerType !== 'mouse' ||
            e.button !== 0) return;

        pointer = e.pointerId;

        start = e.clientX;

        initial = node.scrollLeft;

        moved = false;

        suppress = false;

    });

    node.addEventListener('pointermove', e => {

        if (pointer !== e.pointerId) return;

        const distance = e.clientX - start;

        if (Math.abs(distance) > 7 && !moved) {

            moved = true;

            node.setPointerCapture(pointer);

        }

        if (moved) {

            node.scrollLeft = initial - distance;

            e.preventDefault();

        }

    });

    function finish(e) {

        if (pointer !== e.pointerId) return;

        suppress = moved;

        if (node.hasPointerCapture(pointer)) {

            node.releasePointerCapture(pointer);

        }

        pointer = null;

    }

    node.addEventListener('pointerup', finish);

    node.addEventListener('pointercancel', finish);

    node.addEventListener('pointerleave', e => {

        if (!moved) finish(e);

    });

    node.addEventListener('click', e => {

        if (!suppress) return;

        suppress = false;

        e.preventDefault();

        e.stopImmediatePropagation();

    }, true);

    node.addEventListener('wheel', e => {

        if (node.scrollWidth <= node.clientWidth) return;

        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

        const max = node.scrollWidth - node.clientWidth;

        if (e.deltaY < 0 && node.scrollLeft <= 0) return;

        if (e.deltaY > 0 && node.scrollLeft >= max - 1) return;

        node.scrollLeft += e.deltaY;

        e.preventDefault();

    }, { passive: false });

    node.addEventListener('dragstart', e => {

        e.preventDefault();

    });

}

function cardsRow() {

    const node = el('div', 'eh-cards');

    swipe(node);

    return node;

}

function categoryStrip(items, current, action) {

    const strip = el('div', 'eh-category-strip');

    for (const item of items) {

        const node = btn(item);

        node.classList.toggle(
            'selected', item === current
        );

        node.onclick = () => {

            for (const other of strip.children) {

                other.classList.toggle(
                    'selected', other === node
                );

            }

            action(item);

        };

        strip.appendChild(node);

    }

    swipe(strip);

    return strip;

}

function artwork(path, fallback, tint) {

    const art = el('div', 'eh-card-art');

    function useFallback() {

        art.replaceChildren(icon(fallback));

        const c = colours[tint] || colours.more;

        art.style.color = c[0];

        art.style.background = c[1];

    }

    if (!path) {

        useFallback();

        return art;

    }

    const image = new Image();

    image.src = path;

    image.alt = '';

    image.draggable = false;

    image.onerror = useFallback;

    art.appendChild(image);

    return art;

}

function card({
    name,
    price = '',
    path = '',
    building = '',
    symbol = 'build',
    tint = 'build',
    selected = false,
    action
}) {

    const node = btn('', 'eh-card', action);

    let art;

    if (building && window.TownArtwork?.thumbnail) {

        art = el('div', 'eh-card-art');

        art.appendChild(
            TownArtwork.thumbnail(building)
        );

    } else {

        art = artwork(path, symbol, tint);

    }

    node.append(

        art,

        el('strong', 'eh-card-name', name)

    );

    if (price) {

        node.appendChild(

            el('span', 'eh-card-price', price)

        );

    }

    node.classList.toggle('selected', selected);

    return node;

}

function hideSelect(select) {

    if (!select) return;

    const label = select.previousElementSibling;

    if (label?.tagName === 'LABEL') {

        label.hidden = true;

    }

    select.hidden = true;

}

function findButton(text) {

    return [...content.querySelectorAll('button')]
        .find(node => node.textContent.trim() === text);

}

function selectValue(select, value, notify = false) {

    select.value = value;

    if (notify) {

        select.dispatchEvent(

            new Event('change', { bubbles: true })

        );

    }

}

/* ==================================================
   09 — BUILDING PLACEMENT CONNECTION
   ================================================== */

function chooseBuilding(id, data) {

    pendingBuild = {

        id,

        name: data.name,

        group: groupOf(id),

        attempts: 0

    };

    openOriginal('build');

    requestAnimationFrame(completeBuilding);

}

function completeBuilding() {

    if (!pendingBuild) return;

    const target = pendingBuild;

    target.attempts++;

    if (target.attempts > 20) {

        pendingBuild = null;

        console.warn(
            'Everhaven: building selection failed',
            target.id
        );

        return;

    }

    const select = content.querySelector('select');

    if (!select) {

        requestAnimationFrame(completeBuilding);

        return;

    }

    if (select.value !== target.group) {

        selectValue(select, target.group, true);

        requestAnimationFrame(completeBuilding);

        return;

    }

    const buttons = [

        ...content.querySelectorAll('.catalogue > button')

    ];

    const match = buttons.find(node =>

        node.querySelector('strong')?.textContent.trim()
            === target.name

    );

    if (match) {

        pendingBuild = null;

        match.click();

        return;

    }

    requestAnimationFrame(completeBuilding);

}

/* ==================================================
   10 — BUILDING CATALOGUE
   ================================================== */

function upgradeBuild() {

    const select = content.querySelector('select');

    const grid = content.querySelector('.catalogue');

    if (!select || !grid || select.dataset.reborn) return;

    select.dataset.reborn = '1';

    const search = el('input', 'eh-search');

    search.type = 'search';

    search.placeholder = 'Find a building...';

    search.value = buildFilter;

    function filter() {

        const query = search.value.trim().toLowerCase();

        buildFilter = search.value;

        for (const node of grid.children) {

            node.hidden = !node.textContent
                .toLowerCase()
                .includes(query);

        }

    }

    const strip = categoryStrip(

        [...select.options].map(o => o.value),

        select.value,

        value => {

            buildFilter = '';

            selectValue(select, value, true);

        }

    );

    hideSelect(select);

    select.before(strip, search);

    search.oninput = filter;

    for (const node of grid.children) {

        const art = node.firstElementChild;

        if (art) art.classList.add('eh-card-art');

    }

    swipe(grid);

    filter();

}

/* ==================================================
   11 — ROADS AND INFRASTRUCTURE
   ================================================== */

const roadArt = {

    lane: 'roads/roadStraightNew.webp',

    road: 'roads/roadStraightNew.webp',

    mainroad: 'roads/roadCrossNew.webp',

    roadbridge: 'roads/roadBridge.webp',

    rail: 'railways/trackStraight.webp',

    railbridge: 'railways/railBridge.webp',

    platform: 'railways/platform.webp',

    tram: 'railways/tramTrack.webp',

    subway: 'railways/trackStraight.webp',

    runway: 'aviation/runwayFull.webp',

    taxiway: 'aviation/taxiwayJunction.webp',

    path: 'paths/brickPathNew.webp',

    pavement: 'paths/pavingPathNew.webp',

    cycle: 'paths/cyclePathNew.webp'

};

let roadCategory = 'Roads';

function upgradeRoads() {

    const select = content.querySelector('select');

    const build = findButton('Build route');

    if (!select || !build || select.dataset.reborn) return;

    select.dataset.reborn = '1';

    const entries = Object.entries(

        window.TownTransportTypes || {}

    );

    const groups = [

        ...new Set(entries.map(([id,d]) => d.category)),

        'Waterways'

    ];

    if (!groups.includes(roadCategory)) {

        roadCategory = groups[0];

    }

    const cards = cardsRow();

    function draw() {

        cards.replaceChildren();

        if (roadCategory === 'Waterways') {

            cards.appendChild(card({

                name: 'Create waterway',

                price: 'Terrain editing',

                path: './v2/terrain/water/waterStandard.webp',

                symbol: 'water',

                tint: 'water',

                action: () => openOriginal('terrain')

            }));

            return;

        }

        for (const [id, d] of entries) {

            if (d.category !== roadCategory) continue;

            cards.appendChild(card({

                name: d.name,

                price: money(d.cost) + ' / tile',

                path: roadArt[id]

                    ? './v2/' + roadArt[id]

                    : '',

                symbol: d.family === 'rail'

                    ? 'rail'

                    : 'roads',

                tint: 'roads',

                selected: select.value === id,

                action: () => {

                    selectValue(select, id);

                    build.click();

                }

            }));

        }

    }

    const strip = categoryStrip(

        groups,

        roadCategory,

        value => {

            roadCategory = value;

            draw();

        }

    );

    hideSelect(select);

    build.hidden = true;

    select.before(strip, cards);

    const actions = el('div', 'eh-action-row');

    for (const label of [

        'Remove surface route',

        'Remove underground route',

        'View underground',

        'View surface'

    ]) {

        const node = findButton(label);

        if (node) actions.appendChild(node);

    }

    cards.after(actions);

    draw();

}

/* ==================================================
   12 — TRANSPORT SERVICES
   ================================================== */

let transportCategory = 'All';

function showTransport() {

    const body = openDrawer(

        'Transport services',

        'transport'

    );

    activate('transport');

    body.appendChild(el(

        'p',

        'eh-panel-intro',

        'Connect your town by road, rail, air and sea.'

    ));

    const entries = Object.entries(buildings())

        .map(([id,data]) => ({

            id,

            data,

            group: transportGroup(id,data)

        }))

        .filter(item => item.group);

    const groups = [

        'All',

        'Bus',

        'Rail',

        'Trams',

        'Underground',

        'Aviation',

        'Waterfront',

        'Road services',

        'Logistics'

    ];

    const cards = cardsRow();

    function draw() {

        cards.replaceChildren();

        const visible = entries.filter(item =>

            transportCategory === 'All' ||

            item.group === transportCategory

        );

        if (!visible.length) {

            cards.appendChild(el(

                'p',

                'muted',

                'More transport facilities are coming in a future update.'

            ));

            return;

        }

        for (const item of visible) {

            cards.appendChild(card({

                name: item.data.name,

                price: money(item.data.cost),

                building: item.id,

                action: () => chooseBuilding(

                    item.id,

                    item.data

                )

            }));

        }

    }

    body.append(

        categoryStrip(

            groups,

            transportCategory,

            value => {

                transportCategory = value;

                draw();

            }

        ),

        cards

    );

    draw();

}

/* ==================================================
   13 — TERRAIN WORKSHOP
   ================================================== */

const terrainArt = {

    grass: 'grass/grassLush.webp',

    soil: 'ground/soilFertile.webp',

    sand: 'ground/sandBeach.webp',

    gravel: 'ground/gravelPath.webp',

    paving: 'ground/pavingFlagstone.webp',

    water: 'water/waterStandard.webp'

};

function upgradeTerrain() {

    const selects = content.querySelectorAll('select');

    const surface = selects[0];

    const size = selects[1];

    const apply = findButton('Select brush');

    if (!surface || !size || !apply ||
        surface.dataset.reborn) return;

    surface.dataset.reborn = '1';

    const cards = cardsRow();

    for (const option of surface.options) {

        cards.appendChild(card({

            name: option.textContent,

            price: 'Free',

            path: './v2/terrain/' + terrainArt[option.value],

            symbol: 'terrain',

            tint: 'terrain',

            selected: surface.value === option.value,

            action: () => {

                selectValue(surface, option.value);

                apply.click();

            }

        }));

    }

    const brushes = el('div', 'eh-brush-row');

    brushes.appendChild(el('strong', '', 'Brush size'));

    for (const option of size.options) {

        const node = btn(

            option.value + ' × ' + option.value

        );

        node.classList.toggle(

            'selected',

            size.value === option.value

        );

        node.onclick = () => {

            selectValue(size, option.value);

            for (const other of brushes.querySelectorAll('button')) {

                other.classList.toggle(

                    'selected',

                    other === node

                );

            }

        };

        brushes.appendChild(node);

    }

    hideSelect(surface);

    hideSelect(size);

    apply.hidden = true;

    surface.before(brushes, cards);

}

/* ==================================================
   14 — LANDSCAPE CATALOGUE
   ================================================== */

function upgradeLandscape() {

    const select = content.querySelector('select');

    const grid = content.querySelector('.catalogue');

    if (!select || !grid || select.dataset.reborn) return;

    select.dataset.reborn = '1';

    function decorate() {

        for (const node of grid.children) {

            if (node.dataset.decorated) continue;

            node.dataset.decorated = '1';

            const text = node.textContent;

            const match = Object.entries(

                window.TownLandscapeItems || {}

            ).find(([id,d]) => text.includes(d.name));

            if (!match) continue;

            const [id, data] = match;

            const art = el('div', 'eh-card-art');

            if (window.TownArtwork?.thumbnail) {

                art.appendChild(

                    TownArtwork.thumbnail('land_' + id)

                );

            } else {

                art.appendChild(icon('landscape'));

            }

            const name = el(

                'strong',

                'eh-card-name',

                data.name

            );

            const price = el(

                'span',

                'eh-card-price',

                money(data.cost)

            );

            node.replaceChildren(art, name, price);

        }

    }

    const strip = categoryStrip(

        [...select.options].map(o => o.value),

        select.value,

        value => {

            selectValue(select, value, true);

            decorate();

        }

    );

    hideSelect(select);

    select.before(strip);

    const wildlife = btn(

        'Wildlife & habitats',

        '',

        () => openOriginal('habitats')

    );

    grid.after(wildlife);

    swipe(grid);

    decorate();

}

/* ==================================================
   15 — UTILITIES WORKSHOP
   ================================================== */

let utilityTab = 'Networks';

function utilityIcon(id) {

    if (/water/i.test(id)) return 'water';

    if (/sewage/i.test(id)) return 'sewage';

    if (/telecom/i.test(id)) return 'telecom';

    return 'utilities';

}

function upgradeUtilities() {

    const select = content.querySelector('select');

    const install = findButton('Install utility line');

    if (!select || !install || select.dataset.reborn) return;

    select.dataset.reborn = '1';

    const remove = findButton('Remove utility line');

    const show = findButton('Show network');

    const hide = findButton('Hide overlay');

    const reports = el('div', 'eh-utility-reports');

    for (const box of [

        ...content.querySelectorAll(':scope > .box')

    ]) {

        reports.appendChild(box);

    }

    const networkBody = el('div');

    const facilityBody = el('div');

    const overviewBody = el('div');

    const cards = cardsRow();

    for (const option of select.options) {

        const id = option.value;

        const data = TownUtilityTypes[id];

        const symbol = utilityIcon(id);

        const node = card({

            name: data?.name || option.textContent,

            price: money(data?.cost) + ' / tile',

            symbol,

            tint: symbol,

            selected: select.value === id,

            action: () => {

                selectValue(select, id);

                for (const other of cards.children) {

                    other.classList.toggle(

                        'selected',

                        other === node

                    );

                }

            }

        });

        node.classList.add('eh-utility-card');

        cards.appendChild(node);

    }

    const actions = el('div', 'eh-action-row');

    install.textContent = 'Lay network';

    install.classList.add('eh-primary');

    actions.appendChild(install);

    if (remove) {

        remove.textContent = 'Remove';

        actions.appendChild(remove);

    }

    if (show) {

        show.textContent = 'Show network';

        actions.appendChild(show);

    }

    if (hide) {

        hide.textContent = 'Hide network';

        actions.appendChild(hide);

    }

    networkBody.append(cards, actions);

    const facilities = cardsRow();

    for (const [id,data] of Object.entries(buildings())) {

        if (groupOf(id) !== 'Utilities') continue;

        facilities.appendChild(card({

            name: data.name,

            price: money(data.cost),

            building: id,

            action: () => chooseBuilding(id,data)

        }));

    }

    facilityBody.appendChild(facilities);

    overviewBody.appendChild(reports);

    function changeTab(tab) {

        utilityTab = tab;

        networkBody.hidden = tab !== 'Networks';

        facilityBody.hidden = tab !== 'Facilities';

        overviewBody.hidden = tab !== 'Overview';

    }

    const strip = categoryStrip(

        ['Networks','Facilities','Overview'],

        utilityTab,

        changeTab

    );

    hideSelect(select);

    for (const p of content.querySelectorAll(':scope > p')) {

        p.hidden = true;

    }

    content.prepend(

        strip,

        networkBody,

        facilityBody,

        overviewBody

    );

    changeTab(utilityTab);

}

/* ==================================================
   16 — TOWN MANAGEMENT AND MORE
   ================================================== */

const townItems = [

    ['population','Residents'],

    ['finance','Finances'],

    ['inventory','Storage'],

    ['trade','Trade'],

    ['habitats','Wildlife']

];

const moreItems = [

    ['research','Research'],

    ['achievements','Achievements'],

    ['settings','Settings & help'],

    ['save','Save town'],

    ['menu','My towns']

];

function showGroup(id) {

    const body = openDrawer(

        id === 'town'

            ? 'Your town'

            : 'More to explore',

        id

    );

    activate(id);

    const grid = el('div', 'eh-group-grid');

    const entries = id === 'town'

        ? townItems

        : moreItems;

    for (const [key,label] of entries) {

        const node = btn('', 'eh-group-card');

        node.append(

            iconTile(key),

            el('span', '', label)

        );

        node.onclick = () => {

            hideDrawer();

            if (key === 'save') {

                $('saveNow').click();

                activate('');

            } else if (key === 'menu') {

                $('mainMenu').click();

            } else {

                openOriginal(key);

            }

        };

        grid.appendChild(node);

    }

    body.appendChild(grid);

}

/* ==================================================
   17 — EIGHT PRIMARY GAME SECTIONS
   ================================================== */

const NAV = [

    ['build','Build'],

    ['roads','Roads'],

    ['transport','Transport'],

    ['terrain','Terrain'],

    ['landscape','Landscape'],

    ['utilities','Utilities'],

    ['town','Town'],

    ['more','More']

];

for (const [id,label] of NAV) {

    const node = btn('', 'eh-nav');

    node.dataset.ehSection = id;

    node.setAttribute('aria-label', label);

    node.append(

        iconTile(id),

        el('span', '', label)

    );

    node.onclick = () => {

        const alreadyOpen =

            activeSection === id &&

            (!side.classList.contains('hidden') ||

             !drawer.hidden);

        if (alreadyOpen) {

            closeAll();

            return;

        }

        if (!plan.classList.contains('hidden')) {

            $('cancel').click();

        }

        activate(id);

        if (id === 'transport') {

            showTransport();

        } else if (id === 'town' || id === 'more') {

            showGroup(id);

        } else {

            openOriginal(

                id === 'roads'

                    ? 'transport'

                    : id

            );

        }

    };

    navigation.set(id,node);

    toolbar.appendChild(node);

}

/* ==================================================
   18 — FLOATING HUD
   ================================================== */

const topbar = game.querySelector('.topbar');

const identity = el('div', 'eh-town-identity');

const avatar = el('div', 'eh-town-avatar');

avatar.appendChild(icon('build'));

const nameWrap = el('div');

nameWrap.append(

    $('gameName'),

    el('span', 'eh-town-caption', 'Your town')

);

identity.append(avatar, nameWrap);

const time = el('div', 'eh-time-controls');

const timeLabels = {

    pause: 'Ⅱ',

    play: '▶',

    fast: '▶▶',

    nextDay: '+1d'

};

for (const [id,label] of Object.entries(timeLabels)) {

    const node = $(id);

    node.title = node.textContent.trim();

    node.setAttribute('aria-label',node.title);

    node.textContent = label;

    time.appendChild(node);

}

const quick = el('div', 'eh-quick-controls');

for (const [id,symbol,label] of [

    ['mainMenu','menu','My towns'],

    ['saveNow','save','Save town']

]) {

    const node = $(id);

    node.replaceChildren(icon(symbol));

    node.title = label;

    node.setAttribute('aria-label',label);

    quick.appendChild(node);

}

topbar.replaceChildren(

    identity,

    $('stats'),

    time,

    quick

);

const statConfig = {

    'Day': ['day','Day',null],

    'Town funds': ['finance','Funds','finance'],

    'Residents': ['population','Residents','population'],

    'Happiness': ['happiness','Happiness','population'],

    'Employment': ['population','Jobs','population'],

    'Storage': ['inventory','Storage','inventory'],

    'Time': ['clock','Time',null]

};

function upgradeStats() {

    for (const node of $('stats').children) {

        if (node.dataset.reborn) continue;

        const value = node.querySelector('strong');

        if (!value) continue;

        const label = [...node.childNodes]

            .filter(n => n.nodeType === 3)

            .map(n => n.textContent)

            .join('').trim();

        const config = statConfig[label];

        if (!config) continue;

        node.dataset.reborn = '1';

        const [symbol,display,target] = config;

        const colourSet = colours[symbol] || colours.more;

        const art = el('span', 'eh-stat-icon');

        art.style.setProperty(

            '--stat-color',colourSet[0]

        );

        art.style.setProperty(

            '--stat-bg',colourSet[1]

        );

        art.appendChild(icon(symbol));

        const text = el('div');

        text.append(

            el('span','eh-stat-label',display),

            value

        );

        node.replaceChildren(art,text);

        if (['Employment','Storage','Time'].includes(label)) {

            node.classList.add('eh-secondary-stat');

        }

        if (target) {

            node.setAttribute('role','button');

            node.tabIndex = 0;

            node.onclick = () => openOriginal(target);

            node.onkeydown = e => {

                if (e.key === 'Enter' || e.key === ' ') {

                    e.preventDefault();

                    node.click();

                }

            };

        }

    }

}

/* ==================================================
   19 — CAMERA CONTROLS
   ================================================== */

const camera = game.querySelector('.camera');

if (camera) {

    const fit = $('fitMap');

    fit.replaceChildren(icon('fit'));

    fit.title = 'Fit entire map';

    fit.setAttribute('aria-label','Fit entire map');

    camera.append(

        $('zoomIn'),

        $('zoomOut'),

        fit

    );

}

/* ==================================================
   20 — SINGLE PANEL ROUTER
   ================================================== */

const routes = {

    'Construction': 'build',

    'Transport': 'roads',

    'Terrain editor': 'terrain',

    'Landscaping': 'landscape',

    'Decorative wildlife': 'landscape',

    'Habitat management': 'landscape',

    'Utilities': 'utilities',

    'Population': 'town',

    'Finances': 'town',

    'Inventory': 'town',

    'Trade': 'town',

    'Research centre': 'more',

    'Achievements': 'more',

    'Settings & help': 'more'

};

function upgradePanel() {

    if (side.classList.contains('hidden')) return;

    const current = title.textContent;

    if (routes[current]) {

        activate(routes[current]);

    }

    switch (current) {

        case 'Construction':

            upgradeBuild();

            break;

        case 'Transport':

            upgradeRoads();

            break;

        case 'Terrain editor':

            upgradeTerrain();

            break;

        case 'Landscaping':

            upgradeLandscape();

            break;

        case 'Utilities':

            upgradeUtilities();

            break;

    }

}

/* ==================================================
   21 — CONSTRUCTION STATE
   ================================================== */

function updatePlacement() {

    const placing =

        !plan.classList.contains('hidden') &&

        !game.classList.contains('hidden');

    game.classList.toggle('eh-placing',placing);

    const labels = {

        confirm: '✓ Place',

        rotate: '↻ Rotate',

        cancel: '✕ Cancel',

        bend: '↳ Bend'

    };

    for (const [id,label] of Object.entries(labels)) {

        const node = $(id);

        if (node.textContent !== label) {

            node.textContent = label;

        }

    }

    $('rotate').hidden = $('rotate').disabled;

    $('bend').hidden = $('bend').disabled;

}

/* ==================================================
   22 — NOTIFICATION SYSTEM
   ================================================== */

let toastTimer = null;

let lastNotice = '';

function updateNotice() {

    const node = $('notice');

    if (node.textContent === lastNotice) return;

    lastNotice = node.textContent;

    node.classList.remove('eh-toast-hidden');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        node.classList.add('eh-toast-hidden');

    }, 4200);

}

/* ==================================================
   23 — TOUCHSCREEN PINCH ZOOM
   ================================================== */

const Renderer = window.TownRenderer;

if (Renderer && !Renderer.prototype.rebornTouch) {

    const proto = Renderer.prototype;

    const oldDown = proto.down;

    const oldMove = proto.move;

    const oldUp = proto.up;

    const states = new WeakMap();

    function state(renderer) {

        if (!states.has(renderer)) {

            states.set(renderer, {

                points: new Map(),

                pinching: false,

                previous: null

            });

            renderer.canvas.addEventListener(

                'pointercancel',

                () => {

                    states.delete(renderer);

                    renderer.pointer = null;

                }

            );

        }

        return states.get(renderer);

    }

    function measure(points) {

        const [a,b] = [...points.values()];

        if (!a || !b) return null;

        return {

            x: (a.x+b.x)/2,

            y: (a.y+b.y)/2,

            distance: Math.max(

                1,

                Math.hypot(a.x-b.x,a.y-b.y)

            )

        };

    }

    proto.down = function(e) {

        if (e.pointerType !== 'touch') {

            return oldDown.call(this,e);

        }

        const s = state(this);

        s.points.set(e.pointerId,this.local(e));

        if (s.points.size === 1 && !s.pinching) {

            return oldDown.call(this,e);

        }

        this.pointer = null;

        s.pinching = true;

        s.previous = measure(s.points);

        try {

            this.canvas.setPointerCapture(e.pointerId);

        } catch(error) {}

    };

    proto.move = function(e) {

        if (e.pointerType !== 'touch') {

            return oldMove.call(this,e);

        }

        const s = state(this);

        if (!s.points.has(e.pointerId)) return;

        s.points.set(e.pointerId,this.local(e));

        if (s.pinching) {

            const next = measure(s.points);

            const previous = s.previous;

            if (next && previous) {

                this.ox += next.x-previous.x;

                this.oy += next.y-previous.y;

                this.zoomAt(

                    next.distance/previous.distance,

                    next.x,

                    next.y

                );

                this.invalidate();

            }

            s.previous = next;

            return;

        }

        return oldMove.call(this,e);

    };

    proto.up = function(e) {

        if (e.pointerType !== 'touch') {

            return oldUp.call(this,e);

        }

        const s = state(this);

        s.points.delete(e.pointerId);

        if (s.pinching) {

            this.pointer = null;

            s.previous = measure(s.points);

            if (!s.points.size) {

                s.pinching = false;

            }

            return;

        }

        return oldUp.call(this,e);

    };

    proto.rebornTouch = true;

}

/* ==================================================
   24 — INTERFACE UPDATE LOOP

   Only one presentation controller owns navigation.
   ================================================== */

let scheduled = false;

function update() {

    scheduled = false;

    const playing = !game.classList.contains('hidden');

    document.body.classList.toggle(

        'eh-playing',playing

    );

    if (!playing) {

        hideDrawer();

        activate('');

        return;

    }

    updatePlacement();

    upgradeStats();

    updateNotice();

    if (drawer.hidden) {

        if (!side.classList.contains('hidden')) {

            upgradePanel();

        } else if (plan.classList.contains('hidden')) {

            activate('');

        }

    }

    game.classList.toggle(

        'eh-panel-open',

        !side.classList.contains('hidden') ||

        !drawer.hidden

    );

}

function schedule() {

    if (scheduled) return;

    scheduled = true;

    requestAnimationFrame(update);

}

const observer = new MutationObserver(schedule);

for (const node of [

    content,

    title,

    $('stats'),

    $('notice')

]) {

    observer.observe(node, {

        childList: true,

        subtree: true,

        characterData: true

    });

}

for (const node of [

    game,

    side,

    plan,

    $('rotate'),

    $('bend'),

    drawer

]) {

    observer.observe(node, {

        attributes: true,

        attributeFilter: [

            'class',

            'hidden',

            'disabled'

        ]

    });

}

/* ==================================================
   25 — KEYBOARD SHORTCUTS
   ================================================== */

document.addEventListener('keydown', e => {

    if (game.classList.contains('hidden')) return;

    if (['INPUT','SELECT','TEXTAREA','BUTTON']

        .includes(e.target?.tagName)) return;

    const placing = !plan.classList.contains('hidden');

    if (e.key === 'Escape') {

        closeAll();

    }

    if (e.key.toLowerCase() === 'r' &&

        placing && !$('rotate').disabled) {

        $('rotate').click();

    }

    if (e.key === 'Enter' &&

        placing && !$('confirm').disabled) {

        $('confirm').click();

    }

});

/* ==================================================
   26 — DIAGNOSTICS
   ================================================== */

window.EverhavenReborn = {

    version: '1.0.0',

    status() {

        return {

            version: '1.0.0',

            navigationSections: navigation.size,

            activeSection,

            originalControls: originals.size,

            placing: game.classList.contains('eh-placing'),

            graphics: window.EverhavenGraphics?.version,

            drawer: drawerMode || 'Closed'

        };

    }

};

schedule();

console.info(

    'Everhaven Reborn — Unified game interface ready'

);

})();
