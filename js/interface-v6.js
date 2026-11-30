/* ==========================================
   EVERHAVEN
   PHASE 16.2 — GAMEPLAY INTERFACE V6
   DESKTOP + TOUCHSCREEN
   ========================================== */

(() => {

'use strict';

const $ = id => document.getElementById(id);

const game = $('game');
const toolbar = document.querySelector('.toolbar');
const side = $('side');
const content = $('panelContent');
const plan = $('plan');
const map = $('map');

if(!game || !toolbar || !side || !content || !map) {

    console.error('Everhaven V6: missing interface elements');
    return;

}

game.classList.add('eh17');

/* ==========================================
   01 — ICONS
   ========================================== */

const icons = {

    roads:
        '<path d="M7 22L10 2M17 22L14 2"/>'+
        '<path d="M12 4v3m0 4v3m0 4v3"/>',

    transport:
        '<rect x="4" y="3" width="16" height="16" rx="4"/>'+
        '<path d="M4 11h16M7 19v3m10-3v3"/>'+
        '<circle cx="8" cy="15" r="1"/>'+
        '<circle cx="16" cy="15" r="1"/>',

    utilities:
        '<path d="M13 2L4 14h7l-1 8 10-13h-8z"/>',

    water:
        '<path d="M12 2C8 8 5 11 5 15a7 7 0 0014 0c0-4-3-7-7-13z"/>',

    menu:
        '<path d="M4 6h16M4 12h16M4 18h16"/>',

    clock:
        '<circle cx="12" cy="12" r="9"/>'+
        '<path d="M12 6v6l4 2"/>',

    close:
        '<path d="M6 6l12 12M18 6L6 18"/>',

    back:
        '<path d="M15 5l-7 7 7 7"/>'

};

function makeIcon(name) {

    const node = document.createElement('span');

    node.className = 'eh16-icon';

    node.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">'+
        (icons[name] || icons.menu)+
        '</svg>';

    return node;

}

function makeButton(label,className='') {

    const node = document.createElement('button');

    node.type = 'button';
    node.className = className;
    node.textContent = label;

    return node;

}

function makeElement(tag,className='',text='') {

    const node = document.createElement(tag);

    node.className = className;

    if(text) node.textContent = text;

    return node;

}

/* ==========================================
   02 — EXISTING NAVIGATION CONNECTIONS
   ========================================== */

const oldButtons = new Map();

for(const node of toolbar.querySelectorAll(
    '.eh16-original-nav [data-panel]'
)) {

    oldButtons.set(node.dataset.panel,node);

}

const nav = new Map();

const existingNav = [

    ...toolbar.querySelectorAll('.eh16-nav-button')

];

const existingNames = [

    'build',
    'roads',
    'terrain',
    'landscape',
    'town',
    'more'

];

existingNav.forEach((node,index)=>{

    nav.set(existingNames[index],node);

});

if(!nav.has('roads')) {

    console.error('Everhaven V6 requires Interface V5');
    return;

}

function renameNav(node,label,iconName=null) {

    if(!node) return;

    if(iconName) {

        node.replaceChildren(

            makeIcon(iconName),

            makeElement('span','',label)

        );

    } else {

        const last = node.lastElementChild;

        if(last) last.textContent = label;

    }

    node.setAttribute('aria-label',label);

}

renameNav(nav.get('roads'),'Roads','roads');

renameNav(nav.get('landscape'),'Landscape');

function createNav(label,iconName) {

    const node = makeButton(
        '','eh16-nav-button'
    );

    renameNav(node,label,iconName);

    return node;

}

const transportNav = createNav(
    'Transport','transport'
);

const utilitiesNav = createNav(
    'Utilities','utilities'
);

nav.set('transport',transportNav);

nav.set('utilities',utilitiesNav);

const order = [

    'build',
    'roads',
    'transport',
    'terrain',
    'landscape',
    'utilities',
    'town',
    'more'

];

for(const id of order) {

    const node = nav.get(id);

    if(!node) continue;

    node.dataset.ehSection = id;

    toolbar.appendChild(node);

}

function activate(id) {

    for(const [key,node] of nav) {

        node.classList.toggle(
            'active',key===id
        );

        node.setAttribute(
            'aria-pressed',
            String(key===id)
        );

    }

}

/* ==========================================
   03 — PANEL MANAGEMENT
   ========================================== */

let mode = '';
let transportGroup = 'All';

const customPanel = makeElement(
    'section','eh17-custom-panel'
);

customPanel.hidden = true;

toolbar.before(customPanel);

function hideCustom() {

    customPanel.hidden = true;

}

function closeExisting() {

    if(!side.classList.contains('hidden')) {

        $('closePanel')?.click();

    }

}

function hideOldGroups() {

    const group = document.querySelector(
        '.eh16-group-menu'
    );

    if(group && !group.hidden) {

        const close = group.querySelector(
            '.eh16-small-button'
        );

        close?.click();

    }

}

function openOriginal(id) {

    hideCustom();

    hideOldGroups();

    oldButtons.get(id)?.click();

}

function panelHeader(title) {

    const row = makeElement(
        'div','eh17-panel-heading'
    );

    row.appendChild(

        makeElement('strong','',title)

    );

    const close = makeButton(
        '✕','eh17-close'
    );

    close.onclick = ()=>{

        hideCustom();

        activate('');

    };

    row.appendChild(close);

    return row;

}

/* ==========================================
   04 — TRANSPORT BUILDING CATALOGUE

   Uses the actual registered buildings.
   Does not invent unsupported building IDs.
   ========================================== */

function getBuildings() {

    return {

        ...(window.TownEconomyBuildings || {}),

        ...(window.TownSimulationBuildings || {}),

        ...(window.TownFarmBuildings || {}),

        ...(window.TownIndustryBuildings || {})

    };

}

function classifyTransport(id,data) {

    const name = String(data.name || id);

    const value = (id+' '+name).toLowerCase();

    if(/airport|airfield|hangar|helipad|air terminal/.test(value)) {

        return 'Aviation';

    }

    if(/harbour|harbor|marina|ferry|shipping port|fishing port|dock|seaport/.test(value)) {

        return 'Maritime';

    }

    if(/subway|underground station|metro station/.test(value)) {

        return 'Underground';

    }

    if(/tram/.test(value)) {

        return 'Trams';

    }

    if(/railway|train station|rail station|rail depot|train depot/.test(value)) {

        return 'Rail';

    }

    if(/bus stop|bus station|bus depot|bus terminal/.test(value)) {

        return 'Bus';

    }

    if(/freight|distribution cent|logistics/.test(value)) {

        return 'Logistics';

    }

    if(/parking|car park|petrol station|gas station|charging station|taxi rank/.test(value)) {

        return 'Road services';

    }

    return null;

}

function buildingGroup(id) {

    const describe = window.TownDescribeBuilding;

    if(typeof describe!=='function') {

        return 'Leisure & tourism';

    }

    const data = describe(id);

    const kind = data?.kind;

    const groups = {

        housing:'Housing',

        retail:'Shops',

        business:'Commercial',

        utility:'Utilities',

        public:'Public services',

        factory:'Industry',

        field:'Agriculture',

        pen:'Agriculture',

        storage:'Agriculture',

        education:'Education',

        healthcare:'Healthcare'

    };

    return groups[kind] || 'Leisure & tourism';

}

/* ==========================================
   05 — SWIPEABLE ROWS
   ========================================== */

function enableSwipe(node) {

    let pointer = null;

    let start = 0;

    let initial = 0;

    let moved = false;

    let suppress = false;

    node.addEventListener('pointerdown',e=>{

        if(e.pointerType!=='mouse' || e.button!==0) {
            return;
        }

        pointer = e.pointerId;

        start = e.clientX;

        initial = node.scrollLeft;

        moved = false;

        suppress = false;

    });

    node.addEventListener('pointermove',e=>{

        if(pointer!==e.pointerId) return;

        const distance = e.clientX-start;

        if(Math.abs(distance)>7 && !moved) {

            moved = true;

            node.setPointerCapture(pointer);

        }

        if(moved) {

            node.scrollLeft = initial-distance;

            e.preventDefault();

        }

    });

    function finish(e) {

        if(pointer!==e.pointerId) return;

        suppress = moved;

        if(node.hasPointerCapture(pointer)) {

            node.releasePointerCapture(pointer);

        }

        pointer = null;

    }

    node.addEventListener('pointerup',finish);

    node.addEventListener('pointercancel',finish);

    node.addEventListener('pointerleave',e=>{

        if(!moved) finish(e);

    });

    node.addEventListener('click',e=>{

        if(!suppress) return;

        suppress = false;

        e.preventDefault();

        e.stopImmediatePropagation();

    },true);

    node.addEventListener('dragstart',e=>{

        e.preventDefault();

    });

    node.addEventListener('wheel',e=>{

        if(node.scrollWidth<=node.clientWidth) return;

        if(Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;

        node.scrollLeft += e.deltaY;

        e.preventDefault();

    },{passive:false});

}

/* ==========================================
   06 — BUILDING SELECTION BRIDGE
   ========================================== */

let pendingSelection = null;

function chooseBuilding(id,data) {

    pendingSelection = {

        id,

        name:data.name || id,

        group:buildingGroup(id),

        attempts:0

    };

    hideCustom();

    openOriginal('build');

    requestAnimationFrame(
        completeBuildingSelection
    );

}

function completeBuildingSelection() {

    if(!pendingSelection) return;

    const target = pendingSelection;

    target.attempts++;

    if(target.attempts>20) {

        pendingSelection = null;

        console.warn(
            'Everhaven: building selection unavailable',
            target.id
        );

        return;

    }

    const select = content.querySelector('select');

    if(!select) {

        requestAnimationFrame(
            completeBuildingSelection
        );

        return;

    }

    if(select.value!==target.group) {

        select.value = target.group;

        select.dispatchEvent(

            new Event('change',{bubbles:true})

        );

        requestAnimationFrame(
            completeBuildingSelection
        );

        return;

    }

    const cards = [

        ...content.querySelectorAll(
            '.catalogue > button'
        )

    ];

    const match = cards.find(card=>{

        const name = card.querySelector('strong');

        return name?.textContent.trim()===target.name;

    });

    if(match) {

        pendingSelection = null;

        match.click();

        return;

    }

    requestAnimationFrame(
        completeBuildingSelection
    );

}

/* ==========================================
   07 — TRANSPORT SERVICES PANEL
   ========================================== */

function showTransport() {

    closeExisting();

    hideOldGroups();

    mode = 'transport';

    customPanel.replaceChildren();

    customPanel.appendChild(

        panelHeader('Transport services')

    );

    const entries = Object.entries(
        getBuildings()
    ).map(([id,data])=>({

        id,

        data,

        group:classifyTransport(id,data)

    })).filter(item=>item.group);

    const categories = [

        'All',

        'Bus',

        'Rail',

        'Trams',

        'Underground',

        'Aviation',

        'Maritime',

        'Road services',

        'Logistics'

    ];

    const strip = makeElement(
        'div','eh16-category-strip'
    );

    const cards = makeElement(
        'div','eh16-carousel'
    );

    enableSwipe(strip);

    enableSwipe(cards);

    function draw() {

        cards.replaceChildren();

        const available = entries.filter(item=>

            transportGroup==='All' ||

            item.group===transportGroup

        );

        if(!available.length) {

            cards.appendChild(

                makeElement(

                    'p',

                    'eh17-empty',

                    'No buildable facilities in this category yet.'

                )

            );

            return;

        }

        for(const item of available) {

            const card = makeButton(
                '','eh16-visual-card'
            );

            const art = makeElement(
                'div','eh17-building-art'
            );

            if(window.TownArtwork?.thumbnail) {

                art.appendChild(

                    TownArtwork.thumbnail(item.id)

                );

            } else {

                art.textContent = '🚏';

            }

            card.append(

                art,

                makeElement(

                    'strong',

                    'eh16-card-name',

                    item.data.name || item.id

                ),

                makeElement(

                    'span',

                    'eh16-card-price',

                    '£'+Number(

                        item.data.cost||0

                    ).toLocaleString('en-GB')

                )

            );

            card.onclick = ()=>{

                chooseBuilding(

                    item.id,

                    item.data

                );

            };

            cards.appendChild(card);

        }

    }

    for(const category of categories) {

        const node = makeButton(

            category,

            'eh16-category-button'

        );

        node.classList.toggle(

            'selected',

            category===transportGroup

        );

        node.onclick = ()=>{

            transportGroup = category;

            for(const other of strip.children) {

                other.classList.toggle(

                    'selected',

                    other===node

                );

            }

            draw();

        };

        strip.appendChild(node);

    }

    customPanel.append(strip,cards);

    const roads = makeButton(

        'Build roads, tracks and runways',

        'eh17-secondary'

    );

    roads.onclick = ()=>{

        mode = 'roads';

        openOriginal('transport');

        activate('roads');

    };

    customPanel.appendChild(roads);

    draw();

    customPanel.hidden = false;

    activate('transport');

}

/* ==========================================
   08 — ROADS AND WATERWAYS
   ========================================== */

function enhanceRoads() {

    if($('panelTitle').textContent!=='Transport' &&
       $('panelTitle').textContent!=='Roads & routes') {

        return;

    }

    $('panelTitle').textContent = 'Roads & routes';

    const strip = content.querySelector(
        '.eh16-category-strip'
    );

    if(!strip || strip.dataset.eh17) return;

    strip.dataset.eh17 = 'true';

    const water = makeButton(

        'Waterways',

        'eh16-category-button'

    );

    water.onclick = ()=>{

        mode = 'terrain';

        openOriginal('terrain');

        activate('terrain');

        requestAnimationFrame(()=>{

            const categories = content.querySelector(

                '.eh16-category-strip'

            );

            const option = [...(

                categories?.children || []

            )].find(node=>

                node.textContent.trim()==='Water'

            );

            option?.click();

        });

    };

    strip.appendChild(water);

}

/* ==========================================
   09 — NAVIGATION EVENTS
   ========================================== */

for(const [id,node] of nav) {

    node.addEventListener('click',()=>{

        mode = id;

        if(id!=='transport') {

            hideCustom();

        }

        if(id==='roads') {

            requestAnimationFrame(()=>{

                enhanceRoads();

                activate('roads');

            });

        }

        if(id==='transport') {

            showTransport();

        }

        if(id==='utilities') {

            openOriginal('utilities');

            activate('utilities');

        }

    });

}

function refreshNavigation() {

    if(game.classList.contains('hidden')) {

        hideCustom();

        return;

    }

    if(!customPanel.hidden) {

        activate('transport');

        return;

    }

    if(side.classList.contains('hidden')) return;

    const title = $('panelTitle').textContent;

    if(title==='Transport' || title==='Roads & routes') {

        enhanceRoads();

        activate('roads');

    }

    if(title==='Utilities') {

        activate('utilities');

    }

}

/* ==========================================
   10 — CAMERA BUTTONS
   ========================================== */

const camera = document.querySelector('.camera');

if(camera) {

    const zoomIn = $('zoomIn');

    const zoomOut = $('zoomOut');

    const fit = $('fitMap');

    if(zoomIn) camera.appendChild(zoomIn);

    if(zoomOut) camera.appendChild(zoomOut);

    if(fit) {

        fit.textContent = '⌗';

        fit.title = 'Fit entire map';

        fit.setAttribute(
            'aria-label',
            'Fit entire map'
        );

        camera.appendChild(fit);

    }

}

/* ==========================================
   11 — TWO FINGER PINCH ZOOM

   Mouse events retain their existing behaviour.
   ========================================== */

const Renderer = window.TownRenderer;

if(Renderer && !Renderer.prototype.eh17Touch) {

    const proto = Renderer.prototype;

    const originalDown = proto.down;

    const originalMove = proto.move;

    const originalUp = proto.up;

    const states = new WeakMap();

    function state(renderer) {

        if(!states.has(renderer)) {

            states.set(renderer,{

                points:new Map(),

                pinching:false,

                suppress:false,

                previous:null

            });

        }

        return states.get(renderer);

    }

    function position(renderer,event) {

        return renderer.local(event);

    }

    function measure(points) {

        const [a,b] = [...points.values()];

        if(!a || !b) return null;

        return {

            x:(a.x+b.x)/2,

            y:(a.y+b.y)/2,

            distance:Math.max(

                1,

                Math.hypot(a.x-b.x,a.y-b.y)

            )

        };

    }

    proto.down = function(event) {

        if(event.pointerType!=='touch') {

            return originalDown.call(this,event);

        }

        const s = state(this);

        s.points.set(

            event.pointerId,

            position(this,event)

        );

        if(s.points.size===1 && !s.suppress) {

            return originalDown.call(this,event);

        }

        this.pointer = null;

        s.pinching = true;

        s.suppress = true;

        s.previous = measure(s.points);

        try {

            this.canvas.setPointerCapture(

                event.pointerId

            );

        } catch(error) {}

    };

    proto.move = function(event) {

        if(event.pointerType!=='touch') {

            return originalMove.call(this,event);

        }

        const s = state(this);

        if(!s.points.has(event.pointerId)) return;

        s.points.set(

            event.pointerId,

            position(this,event)

        );

        if(s.pinching && s.points.size>=2) {

            const next = measure(s.points);

            const previous = s.previous;

            if(previous && next) {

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

        if(s.suppress) return;

        return originalMove.call(this,event);

    };

    proto.up = function(event) {

        if(event.pointerType!=='touch') {

            return originalUp.call(this,event);

        }

        const s = state(this);

        s.points.delete(event.pointerId);

        if(s.suppress) {

            this.pointer = null;

            s.pinching = s.points.size>=2;

            s.previous = measure(s.points);

            if(!s.points.size) {

                s.suppress = false;

                s.pinching = false;

                s.previous = null;

            }

            return;

        }

        return originalUp.call(this,event);

    };

    /*
       Reset touch state after an interrupted gesture.
    */

    const originalResize = proto.resize;

    proto.resize = function(...args) {

        if(!this.eh17CancelInstalled) {

            this.eh17CancelInstalled = true;

            this.canvas.addEventListener(

                'pointercancel',()=>{

                    states.delete(this);

                    this.pointer = null;

                }

            );

        }

        return originalResize.apply(this,args);

    };

    proto.eh17Touch = true;

}

/* ==========================================
   12 — COMPACT TIME CONTROLS
   ========================================== */

const topbar = document.querySelector('.topbar');

if(topbar) {

    const controls = makeElement(

        'div','eh17-time-controls'

    );

    const labels = {

        pause:'Ⅱ',

        play:'▶',

        fast:'▶▶',

        nextDay:'+1d'

    };

    for(const [id,label] of Object.entries(labels)) {

        const node = $(id);

        if(!node) continue;

        node.title = node.textContent.trim();

        node.setAttribute(

            'aria-label',

            node.title

        );

        node.textContent = label;

        controls.appendChild(node);

    }

    const row = topbar.querySelector('.row');

    row?.appendChild(controls);

    if($('mainMenu')) {

        $('mainMenu').textContent = '☰';

        $('mainMenu').title = 'My towns';

        $('mainMenu').setAttribute(

            'aria-label','My towns'

        );

    }

    if($('saveNow')) {

        $('saveNow').textContent = 'Save';

    }

}

/* ==========================================
   13 — OBSERVERS
   ========================================== */

let queued = false;

function schedule() {

    if(queued) return;

    queued = true;

    requestAnimationFrame(()=>{

        queued = false;

        refreshNavigation();

    });

}

new MutationObserver(schedule).observe(

    content,

    {

        childList:true,

        subtree:true

    }

);

new MutationObserver(schedule).observe(

    side,

    {

        attributes:true,

        attributeFilter:['class']

    }

);

new MutationObserver(schedule).observe(

    game,

    {

        attributes:true,

        attributeFilter:['class']

    }

);

document.addEventListener('keydown',event=>{

    if(event.key==='Escape' && !customPanel.hidden) {

        hideCustom();

        activate('');

    }

});

schedule();

console.info(

    'Everhaven — Interface V6: eight-section gameplay UI ready'

);

})();
