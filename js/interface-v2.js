/* ==========================================
   EVERHAVEN
   INTERFACE ENGINE V5
   TOUCHSCREEN FIRST
   PHASE 16.1
   ========================================== */

(() => {

'use strict';

const $ = id => document.getElementById(id);

const game = $('game');
const side = $('side');
const plan = $('plan');
const content = $('panelContent');
const toolbar = document.querySelector('.toolbar');

if(!game || !side || !plan || !content || !toolbar) {
    console.error('Everhaven UI: missing elements');
    return;
}

const ROOT = './v2/';

const originalButtons = new Map();

for(const button of toolbar.querySelectorAll('[data-panel]')) {

    originalButtons.set(
        button.dataset.panel,
        button
    );

}

/* ==========================================
   BRANDING
   ========================================== */

document.title = 'Everhaven';

const heading = document.querySelector('#menu h1');

if(heading) heading.textContent = 'Everhaven';

const hero = document.querySelector('#menu .hero');

if(hero) {

    const paragraphs = hero.querySelectorAll('p');

    if(paragraphs[0]) {

        paragraphs[0].textContent =
            'Your world. Your vision. Your rules.';

    }

    if(paragraphs[1]) {

        paragraphs[1].textContent =
            'Build · Create · Thrive';

    }

}

const heroIcon = document.querySelector('.hero-icon');

if(heroIcon) {

    const image = document.createElement('img');

    image.src = ROOT+'housing/econManor.webp';

    image.alt = 'Everhaven';

    image.style.cssText =
        'width:220px;height:180px;object-fit:contain';

    heroIcon.replaceChildren(image);

}

/* ==========================================
   ICON LIBRARY
   ========================================== */

const ICONS = {

    build:
        '<path d="M3 10L12 3l9 7v11H3z"/>'+
        '<path d="M9 21v-8h6v8"/>',

    transport:
        '<path d="M7 22L10 2M17 22L14 2"/>'+
        '<path d="M12 4v3m0 4v3m0 4v3"/>',

    terrain:
        '<path d="M2 20L9 7l5 8 3-5 5 10z"/>'+
        '<circle cx="18" cy="5" r="2"/>',

    landscape:
        '<path d="M12 22v-7M12 3L5 12h4l-5 6h16l-5-6h4z"/>',

    town:
        '<path d="M2 8l10-5 10 5zM4 21h16M6 9v10M12 9v10M18 9v10"/>',

    more:
        '<path d="M4 6h16M4 12h16M4 18h16"/>',

    utilities:
        '<path d="M13 2L4 14h7l-1 8 10-13h-8z"/>',

    population:
        '<circle cx="9" cy="7" r="3"/>'+
        '<path d="M2 21v-4a7 7 0 0114 0v4"/>'+
        '<path d="M17 4a3 3 0 010 6m1 3a5 5 0 014 5v3"/>',

    finance:
        '<circle cx="12" cy="12" r="9"/>'+
        '<path d="M15 7h-3a3 3 0 00-3 3v7m-2-5h7m-7 5h9"/>',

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

    close:
        '<path d="M6 6l12 12M18 6L6 18"/>',

    back:
        '<path d="M15 5l-7 7 7 7"/>',

    check:
        '<path d="M4 12l5 5L20 6"/>',

    rotate:
        '<path d="M3 11a9 9 0 119 10M3 4v7h7"/>'

};

function icon(name) {

    const span = document.createElement('span');

    span.className = 'eh16-icon';

    span.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">'+
        (ICONS[name] || ICONS.more)+
        '</svg>';

    return span;

}

function button(label,className='') {

    const element = document.createElement('button');

    element.type = 'button';
    element.className = className;
    element.textContent = label;

    return element;

}

function element(tag,className='',text='') {

    const node = document.createElement(tag);

    node.className = className;

    if(text) node.textContent = text;

    return node;

}

/* ==========================================
   SIX MAIN NAVIGATION SECTIONS
   ========================================== */

const NAV = [

    ['build','Build'],
    ['transport','Transport'],
    ['terrain','Terrain'],
    ['landscape','Nature'],
    ['town','Town'],
    ['more','More']

];

const navButtons = new Map();

let currentGroup = '';

const groups = {

    town: [

        ['population','Residents'],
       
        ['finance','Finances'],
        ['inventory','Storage & production'],
        ['trade','Trade']

    ],

    more: [

        ['research','Research'],
        ['achievements','Achievements'],
        ['settings','Settings & help'],
        ['save','Save town'],
        ['menu','My towns']

    ]

};

/* Preserve original event handlers */

const originalNav = element(
    'div','eh16-original-nav'
);

originalNav.hidden = true;

for(const old of originalButtons.values()) {

    originalNav.appendChild(old);

}

toolbar.appendChild(originalNav);

const groupMenu = element(
    'div','eh16-group-menu'
);

groupMenu.hidden = true;

toolbar.before(groupMenu);

function hideGroup() {

    groupMenu.hidden = true;

    currentGroup = '';

}

function activateNav(id) {

       if (
        id === 'utilities' &&
        document.querySelector(
            '[data-eh-section="utilities"]'
        )
    ) {
        return;
    }

    for(const [key,node] of navButtons) {

        node.classList.toggle(
            'active',key===id
        );

        node.setAttribute(
            'aria-pressed',
            String(key===id)
        );

    }

}

function openOriginal(id) {

    hideGroup();

    const old = originalButtons.get(id);

    if(old) old.click();

}

function showGroup(id) {

    if(currentGroup===id && !groupMenu.hidden) {

        hideGroup();

        return;

    }

    currentGroup = id;

    groupMenu.replaceChildren();

    const head = element(
        'div','eh16-group-heading'
    );

    head.appendChild(

        element(
            'strong','',
            id==='town'
                ?'Town management'
                :'More options'
        )

    );

    const close = button('✕','eh16-small-button');

    close.onclick = hideGroup;

    head.appendChild(close);

    groupMenu.appendChild(head);

    const grid = element(
        'div','eh16-group-grid'
    );

    for(const [key,label] of groups[id]) {

        const card = button(
            '','eh16-group-card'
        );

        card.append(

            icon(key),

            element('span','',label)

        );

        card.onclick = () => {

            hideGroup();

            if(key==='save') {

                $('saveNow')?.click();

            } else if(key==='menu') {

                $('mainMenu')?.click();

            } else {

                openOriginal(key);

            }

        };

        grid.appendChild(card);

    }

    groupMenu.appendChild(grid);

    groupMenu.hidden = false;

    activateNav(id);

}

for(const [id,label] of NAV) {

    const node = button(
        '','eh16-nav-button'
    );

    node.append(

        icon(id),

        element('span','',label)

    );

    node.setAttribute('aria-label',label);

    node.onclick = () => {

        if(id==='town' || id==='more') {

            showGroup(id);

        } else {

            openOriginal(id);

            activateNav(id);

        }

    };

    navButtons.set(id,node);

    toolbar.appendChild(node);

}

/* ==========================================
   SWIPE ENGINE
   ========================================== */

const dragEnabled = new WeakSet();

function enableSwipe(node) {

    if(dragEnabled.has(node)) return;

    dragEnabled.add(node);

    let pointer = null;
    let startX = 0;
    let scroll = 0;
    let moved = false;
    let suppress = false;

    node.addEventListener('pointerdown',event=>{

        if(event.pointerType!=='mouse') return;

        if(event.button!==0) return;

        pointer = event.pointerId;

        startX = event.clientX;

        scroll = node.scrollLeft;

        moved = false;
        suppress = false;

    });

    node.addEventListener('pointermove',event=>{

        if(pointer!==event.pointerId) return;

        const distance = event.clientX-startX;

        if(Math.abs(distance)>7 && !moved) {

            moved = true;

            node.setPointerCapture(pointer);

        }

        if(!moved) return;

        node.scrollLeft = scroll-distance;

        event.preventDefault();

    });

    function finish(event) {

        if(pointer!==event.pointerId) return;

        suppress = moved;

        if(node.hasPointerCapture(pointer)) {

            node.releasePointerCapture(pointer);

        }

        pointer = null;

    }

    node.addEventListener('pointerup',finish);

    node.addEventListener('pointercancel',finish);

    node.addEventListener('pointerleave',event=>{

        if(!moved) finish(event);

    });

    node.addEventListener('click',event=>{

        if(!suppress) return;

        suppress = false;

        event.preventDefault();

        event.stopImmediatePropagation();

    },true);

    node.addEventListener('dragstart',event=>{

        event.preventDefault();

    });

    node.addEventListener('wheel',event=>{

        if(node.scrollWidth<=node.clientWidth) return;

        if(Math.abs(event.deltaX)>Math.abs(event.deltaY)) {
            return;
        }

        const max = node.scrollWidth-node.clientWidth;

        if(event.deltaY<0 && node.scrollLeft<=0) return;

        if(event.deltaY>0 && node.scrollLeft>=max-1) return;

        node.scrollLeft += event.deltaY;

        event.preventDefault();

    },{passive:false});

}

/* ==========================================
   ARTWORK HELPERS
   ========================================== */

function artwork(paths,fallback='◇') {

    const wrap = element(
        'div','eh16-card-art'
    );

    const candidates = Array.isArray(paths)
        ?paths
        :[paths];

    const valid = candidates.filter(Boolean);

    if(!valid.length) {

        wrap.textContent = fallback;

        return wrap;

    }

    const image = document.createElement('img');

    image.alt = '';
    image.draggable = false;
    image.loading = 'lazy';

    let index = 0;

    image.onerror = () => {

        index++;

        if(index<valid.length) {

            image.src = ROOT+valid[index];

        } else {

            wrap.replaceChildren();

            wrap.textContent = fallback;

        }

    };

    image.src = ROOT+valid[index];

    wrap.appendChild(image);

    return wrap;

}

function visualCard({

    name,
    price='',
    paths=[],
    fallback='◇',
    selected=false,
    action

}) {

    const card = button(
        '','eh16-visual-card'
    );

    card.append(

        artwork(paths,fallback),

        element(
            'span','eh16-card-name',name
        )

    );

    if(price) {

        card.appendChild(

            element(
                'span','eh16-card-price',price
            )

        );

    }

    card.classList.toggle(
        'selected',selected
    );

    card.onclick = action;

    return card;

}

/* ==========================================
   CATALOGUE COMPONENTS
   ========================================== */

function hideSelect(select) {

    if(!select) return;

    const label = select.previousElementSibling;

    if(label?.tagName==='LABEL') {

        label.hidden = true;

    }

    select.hidden = true;

}

function strip() {

    const node = element(
        'div','eh16-category-strip'
    );

    enableSwipe(node);

    return node;

}

function carousel() {

    const node = element(
        'div','eh16-carousel'
    );

    enableSwipe(node);

    return node;

}

function categoryButton(name,selected,action) {

    const node = button(
        name,'eh16-category-button'
    );

    node.classList.toggle(
        'selected',selected
    );

    node.onclick = action;

    return node;

}

function markSelected(container,node) {

    for(const child of container.children) {

        child.classList.toggle(
            'selected',child===node
        );

    }

}

function findButton(label) {

    return [...content.querySelectorAll('button')]
        .find(node=>node.textContent.trim()===label);

}

function selectValue(select,value) {

    select.value = value;

    select.dispatchEvent(

        new Event('change',{bubbles:true})

    );

}

/* ==========================================
   BUILDING & LANDSCAPING CATALOGUES
   ========================================== */

const categoryMemory = new Map();

function upgradeExistingCatalogue(title) {

    const select = content.querySelector('select');

    const catalogue = content.querySelector('.catalogue');

    if(!select || !catalogue) return;

    if(select.dataset.eh16) return;

    select.dataset.eh16 = 'true';

    const categories = strip();

    const search = document.createElement('input');

    search.type = 'search';

    search.className = 'eh16-search';

    search.placeholder =
        title==='Construction'
            ?'Search buildings...'
            :'Search landscaping...';

    const current = select.value;

    function decorateCards() {

        catalogue.classList.add(
            'eh16-carousel'
        );

        for(const card of catalogue.querySelectorAll(':scope > button')) {

            card.classList.add(
                'eh16-existing-card'
            );

            if(title==='Landscaping' &&
               !card.querySelector('img,canvas,.eh16-card-art')) {

                const name = card.textContent;

                const match = Object.entries(

                    window.TownLandscapeItems || {}

                ).find(([id,d])=>

                    name.includes(d.name)

                );

                if(match) {

                    const [id,d] = match;

                    const art = artwork([

                        'nature/'+id+'.webp',

                        'decorations/'+id+'.webp',

                        'fences/'+id+'.webp'

                    ],d.icon||'🌿');

                    card.prepend(art);

                }

            }

        }

        applySearch();

    }

    function applySearch() {

        const query = search.value
            .trim().toLowerCase();

        for(const card of catalogue.querySelectorAll(':scope > button')) {

            card.hidden =

                !card.textContent
                    .toLowerCase()
                    .includes(query);

        }

    }

    for(const option of select.options) {

        const node = categoryButton(

            option.textContent,

            option.value===current,

            ()=>{

                categoryMemory.set(
                    title,categories.scrollLeft
                );

                search.value = '';

                selectValue(
                    select,option.value
                );

                markSelected(
                    categories,node
                );

                decorateCards();

            }

        );

        categories.appendChild(node);

    }

    hideSelect(select);

    select.before(categories,search);

    search.addEventListener(
        'input',applySearch
    );

    enableSwipe(catalogue);

    decorateCards();

    requestAnimationFrame(()=>{

        categories.scrollLeft =

            categoryMemory.get(title)||0;

    });

    if(title==='Landscaping') {

        const wildlife = button(

            'Wildlife & habitats',

            'eh16-action-button'

        );

        wildlife.onclick = ()=>{

            openOriginal('habitats');

        };

        search.after(wildlife);

    }

}

/* ==========================================
   TRANSPORT ARTWORK
   ========================================== */

const TRANSPORT_ART = {

    lane: [

        'roads/roadStraightNew.webp',
        'roads/roadStraight.webp'

    ],

    road: [

        'roads/roadStraightNew.webp',
        'roads/roadStraight.webp'

    ],

    mainroad: [

        'roads/roadCrossNew.webp',
        'roads/roadCrossroads.webp'

    ],

    roadbridge: [

        'roads/roadBridge.webp'

    ],

    rail: [

        'railways/trackStraight.webp'

    ],

    railbridge: [

        'railways/railBridge.webp'

    ],

    platform: [

        'railways/platform.webp'

    ],

    tram: [

        'railways/tramTrack.webp',
        'railways/trackStraight.webp'

    ],

    subway: [

        'railways/trackStraight.webp'

    ],

    runway: [

        'aviation/runwayFull.webp',
        'aviation/runway.webp'

    ],

    taxiway: [

        'aviation/taxiwayJunction.webp'

    ],

    path: [

        'paths/brickPathNew.webp',
        'paths/gravelPathNew.webp'

    ],

    pavement: [

        'paths/pavingPathNew.webp',
        'paths/creamPaving.webp'

    ],

    cycle: [

        'paths/cyclePathNew.webp',
        'paths/cycleLane.webp'

    ]

};

let transportCategory = 'Roads';

function upgradeTransport() {

    const select = content.querySelector('select');

    const build = findButton('Build route');

    if(!select || !build || select.dataset.eh16) return;

    select.dataset.eh16 = 'true';

    const types = window.TownTransportTypes || {};

    const entries = Object.entries(types);

    if(!entries.length) return;

    const categories = strip();

    const cards = carousel();

    const groups = [...new Set(

        entries.map(([id,d])=>d.category)

    )];

    if(!groups.includes(transportCategory)) {

        transportCategory = groups[0];

    }

    function drawCards() {

        cards.replaceChildren();

        for(const [id,d] of entries) {

            if(d.category!==transportCategory) {
                continue;
            }

            const card = visualCard({

                name:d.name,

                price:'£'+d.cost+' / tile',

                paths:TRANSPORT_ART[id]||[],

                fallback:d.family==='rail'
                    ?'🚆'
                    :'🛣️',

                selected:select.value===id,

                action:()=>{

                    selectValue(select,id);

                    build.click();

                }

            });

            cards.appendChild(card);

        }

    }

    for(const group of groups) {

        const node = categoryButton(

            group,

            group===transportCategory,

            ()=>{

                transportCategory = group;

                markSelected(categories,node);

                drawCards();

            }

        );

        categories.appendChild(node);

    }

    hideSelect(select);

    build.hidden = true;

    select.before(categories,cards);

    drawCards();

}

/* ==========================================
   TERRAIN VISUAL CATALOGUE
   ========================================== */

const TERRAIN_ART = {

    grass:'terrain/grass/grassLush.webp',

    soil:'terrain/ground/soilFertile.webp',

    sand:'terrain/ground/sandBeach.webp',

    gravel:'terrain/ground/gravelPath.webp',

    paving:'terrain/ground/pavingFlagstone.webp',

    water:'terrain/water/waterStandard.webp'

};

const TERRAIN_GROUPS = {

    Grass:['grass'],

    Ground:['soil','sand','gravel','paving'],

    Water:['water']

};

let terrainCategory = 'Grass';

function upgradeTerrain() {

    const selects = content.querySelectorAll('select');

    const surface = selects[0];
    const size = selects[1];

    const apply = findButton('Select brush');

    if(!surface || !size || !apply) return;

    if(surface.dataset.eh16) return;

    surface.dataset.eh16 = 'true';

    const categories = strip();

    const cards = carousel();

    const brushRow = element(
        'div','eh16-brush-row'
    );

    brushRow.appendChild(

        element('strong','','Brush size')

    );

    for(const option of size.options) {

        const node = button(

            option.value+'×'+option.value,

            'eh16-brush-button'

        );

        node.classList.toggle(

            'selected',

            size.value===option.value

        );

        node.onclick = ()=>{

            selectValue(size,option.value);

            for(const other of brushRow.querySelectorAll('button')) {

                other.classList.toggle(
                    'selected',other===node
                );

            }

        };

        brushRow.appendChild(node);

    }

    function drawCards() {

        cards.replaceChildren();

        for(const id of TERRAIN_GROUPS[terrainCategory]) {

            const option = [...surface.options]
                .find(o=>o.value===id);

            if(!option) continue;

            cards.appendChild(

                visualCard({

                    name:option.textContent,

                    price:'Free',

                    paths:TERRAIN_ART[id],

                    selected:surface.value===id,

                    action:()=>{

                        selectValue(surface,id);

                        apply.click();

                    }

                })

            );

        }

    }

    for(const name of Object.keys(TERRAIN_GROUPS)) {

        const node = categoryButton(

            name,

            name===terrainCategory,

            ()=>{

                terrainCategory = name;

                markSelected(categories,node);

                drawCards();

            }

        );

        categories.appendChild(node);

    }

    hideSelect(surface);
    hideSelect(size);

    apply.hidden = true;

    surface.before(
        categories,cards,brushRow
    );

    drawCards();

}

/* ==========================================
   UTILITY NETWORK CARDS
   ========================================== */

function upgradeUtilities() {

    const select = content.querySelector('select');

    const install = findButton(
        'Install utility line'
    );

    if(!select || !install || select.dataset.eh16) {
        return;
    }

    select.dataset.eh16 = 'true';

    const cards = carousel();

    for(const option of select.options) {

        const node = visualCard({

            name:option.textContent,

            fallback:

                /water/i.test(option.value)
                    ?'💧'
                    :/power/i.test(option.value)
                        ?'⚡'
                        :'🔌',

            selected:select.value===option.value,

            action:()=>{

                selectValue(select,option.value);

                markSelected(cards,node);

            }

        });

        cards.appendChild(node);

    }

    hideSelect(select);

    select.before(cards);

}

/* ==========================================
   PANEL ROUTING
   ========================================== */

const PANEL_NAV = {

    'Construction':'build',

    'Transport':'transport',

    'Terrain editor':'terrain',

    'Landscaping':'landscape',

    'Decorative wildlife':'landscape',

    'Habitat management':'landscape',

    'Utilities':'utilities',

    'Population':'town',

    'Finances':'town',

    'Inventory':'town',

    'Trade':'town',

    'Research centre':'more',

    'Achievements':'more',

    'Settings & help':'more'

};

const CATALOGUE_PANELS = [

    'Construction',

    'Transport',

    'Terrain editor',

    'Landscaping',

    'Utilities'

];

function upgradePanel() {

    const title = $('panelTitle')?.textContent||'';

    const visible = !side.classList.contains('hidden');

    const isCatalogue = CATALOGUE_PANELS.includes(title);

    side.classList.toggle(
        'eh16-catalogue-panel',
        isCatalogue
    );

    side.classList.toggle(
        'everhaven-catalogue',
        isCatalogue
    );

    if(!visible) {

        if(!currentGroup) activateNav('');

        return;

    }

    if(PANEL_NAV[title]) {

        activateNav(PANEL_NAV[title]);

    }

    switch(title) {

        case 'Construction':

        case 'Landscaping':

            upgradeExistingCatalogue(title);

            break;

        case 'Transport':

            upgradeTransport();

            break;

        case 'Terrain editor':

            upgradeTerrain();

            break;

        case 'Utilities':

            upgradeUtilities();

            break;

    }

}

/* ==========================================
   CONSTRUCTION PLACEMENT
   ========================================== */

plan.classList.add('eh-placement');

let wasPlacing = false;

function updatePlacement() {

    const placing =

        !plan.classList.contains('hidden') &&

        !game.classList.contains('hidden');

    if(game.classList.contains('placing')!==placing) {

        game.classList.toggle(
            'placing',placing
        );

    }

    const labels = {

        confirm:'✓ Place',

        rotate:'↻ Rotate',

        cancel:'✕ Cancel',

        bend:'↳ Bend'

    };

    for(const [id,label] of Object.entries(labels)) {

        const node = $(id);

        if(!node) continue;

        if(node.textContent!==label) {

            node.textContent = label;

        }

    }

    if($('rotate')) {

        $('rotate').hidden = $('rotate').disabled;

    }

    if($('bend')) {

        $('bend').hidden = $('bend').disabled;

    }

    if(placing && !wasPlacing) {

        hideGroup();

        side.classList.add(
            'eh16-placement-collapse'
        );

    }

    if(!placing) {

        side.classList.remove(
            'eh16-placement-collapse'
        );

    }

    wasPlacing = placing;

}

/* ==========================================
   OBSERVERS
   ========================================== */

let scheduled = false;

function scheduleUpgrade() {

    if(scheduled) return;

    scheduled = true;

    requestAnimationFrame(()=>{

        scheduled = false;

        upgradePanel();

        updatePlacement();

    });

}

new MutationObserver(scheduleUpgrade).observe(

    content,

    {
        childList:true,
        subtree:true
    }

);

new MutationObserver(scheduleUpgrade).observe(

    $('panelTitle'),

    {
        childList:true,
        subtree:true,
        characterData:true
    }

);

new MutationObserver(scheduleUpgrade).observe(

    side,

    {
        attributes:true,
        attributeFilter:['class']
    }

);

new MutationObserver(scheduleUpgrade).observe(

    plan,

    {
        attributes:true,
        attributeFilter:['class','disabled'],
        childList:true,
        subtree:true
    }

);

new MutationObserver(scheduleUpgrade).observe(

    game,

    {
        attributes:true,
        attributeFilter:['class']
    }

);

/* ==========================================
   KEYBOARD SUPPORT
   ========================================== */

document.addEventListener('keydown',event=>{

    if(game.classList.contains('hidden')) return;

    if(['INPUT','SELECT','TEXTAREA','BUTTON']
        .includes(event.target?.tagName)) return;

    const placing = !plan.classList.contains('hidden');

    if(event.key==='Escape') {

        if(!groupMenu.hidden) {

            hideGroup();

        } else if(placing) {

            $('cancel')?.click();

        } else {

            $('closePanel')?.click();

        }

    }

    if(event.key.toLowerCase()==='r') {

        if(placing && !$('rotate')?.disabled) {

            $('rotate')?.click();

        }

    }

    if(event.key==='Enter') {

        if(placing && !$('confirm')?.disabled) {

            $('confirm')?.click();

        }

    }

});

/* ==========================================
   INITIALISE
   ========================================== */

game.classList.add('eh16');

scheduleUpgrade();

console.info(

    'Everhaven — Interface V5: touchscreen navigation ready'

);

})();
