/* ==========================================
   EVERHAVEN
   PHASE 15.3 — INTERFACE ENGINE V4
   ========================================== */

(() => {

'use strict';

const $ = id => document.getElementById(id);

const game = $('game');
const side = $('side');
const plan = $('plan');
const content = $('panelContent');
const toolbar = document.querySelector('.toolbar');

if (!game || !side || !plan || !content || !toolbar) {

    console.error('Everhaven UI: missing elements');
    return;

}

/* ==========================================
   01 — BRANDING
   ========================================== */

document.title = 'Everhaven';

const heading = document.querySelector('#menu h1');

if (heading) heading.textContent = 'Everhaven';

const hero = document.querySelector('#menu .hero');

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

const heroIcon = document.querySelector('.hero-icon');

if (heroIcon) {

    const image = document.createElement('img');

    image.src = './v2/housing/econManor.webp';

    image.alt = 'Everhaven manor';

    image.style.cssText =
        'width:220px;height:180px;object-fit:contain;';

    heroIcon.replaceChildren(image);

}

/* ==========================================
   02 — NAVIGATION ICONS
   ========================================== */

const icons = {

    build:
        '<path d="M3 10L12 3l9 7v11H3z"/>'+
        '<path d="M9 21v-8h6v8"/>',

    terrain:
        '<path d="M2 20L9 7l5 8 3-5 5 10z"/>'+
        '<circle cx="18" cy="5" r="2"/>',

    transport:
        '<rect x="5" y="3" width="14" height="15" rx="4"/>'+
        '<path d="M5 11h14M8 21l2-3m6 3-2-3"/>'+
        '<circle cx="9" cy="14" r=".8"/>'+
        '<circle cx="15" cy="14" r=".8"/>',

    utilities:
        '<path d="M13 2L4 14h7l-1 8 10-13h-8z"/>',

    landscape:
        '<path d="M12 22v-7M12 3L5 12h4l-5 6h16l-5-6h4z"/>',

    habitats:
        '<ellipse cx="12" cy="16" rx="5" ry="4"/>'+
        '<ellipse cx="5" cy="9" rx="2" ry="3"/>'+
        '<ellipse cx="10" cy="5" rx="2" ry="3"/>'+
        '<ellipse cx="15" cy="5" rx="2" ry="3"/>'+
        '<ellipse cx="20" cy="9" rx="2" ry="3"/>',

    population:
        '<circle cx="9" cy="7" r="3"/>'+
        '<path d="M2 21v-4a7 7 0 0114 0v4"/>'+
        '<path d="M17 4a3 3 0 010 6m1 3a5 5 0 014 5v3"/>',

    finance:
        '<circle cx="12" cy="12" r="9"/>'+
        '<path d="M15 7h-3a3 3 0 00-3 3v7m-2-5h7m-7 5h9"/>',

    inventory:
        '<path d="M3 7l9-4 9 4v12l-9 3-9-3z"/>'+
        '<path d="M3 7l9 4 9-4M12 11v11M7 5l10 4"/>',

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
        '<path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>'

};

const names = {

    build:'Build',
    terrain:'Terrain',
    transport:'Transport',
    utilities:'Utilities',
    landscape:'Landscape',
    habitats:'Wildlife',
    population:'Residents',
    finance:'Finances',
    inventory:'Storage',
    trade:'Trade',
    research:'Research',
    achievements:'Rewards',
    settings:'Settings'

};

const buttons = [

    ...toolbar.querySelectorAll('[data-panel]')

];

for (const button of buttons) {

    const id = button.dataset.panel;

    if (!icons[id]) continue;

    const icon = document.createElement('span');

    icon.className = 'nav-icon';

    icon.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">'+
        icons[id]+
        '</svg>';

    const label = document.createElement('span');

    label.textContent = names[id];

    button.replaceChildren(icon,label);

    button.title = names[id];

    button.setAttribute('aria-label',names[id]);

    button.addEventListener('click',() => {

        for (const other of buttons) {

            other.classList.toggle(
                'active',
                other === button
            );

        }

    });

}

/* ==========================================
   03 — SWIPE AND MOUSE DRAG ENGINE
   ========================================== */

const dragEnabled = new WeakSet();

function enableDrag(element) {

    if (dragEnabled.has(element)) return;

    dragEnabled.add(element);

    let active = false;
    let moved = false;
    let startX = 0;
    let startScroll = 0;
    let suppressClick = false;
    let pointerId = null;

    element.addEventListener('pointerdown',event => {

        if (event.pointerType !== 'mouse') return;

        if (event.button !== 0) return;

        active = true;
        moved = false;
        suppressClick = false;

        pointerId = event.pointerId;

        startX = event.clientX;
        startScroll = element.scrollLeft;

    });

    element.addEventListener('pointermove',event => {

        if (!active) return;

        if (event.pointerId !== pointerId) return;

        const distance = event.clientX - startX;

        if (Math.abs(distance) > 7 && !moved) {

            moved = true;

            element.classList.add('eh-dragging');

            element.setPointerCapture(pointerId);

        }

        if (!moved) return;

        element.scrollLeft = startScroll - distance;

        event.preventDefault();

    });

    function finish(event) {

        if (!active) return;

        if (event.pointerId !== pointerId) return;

        active = false;

        suppressClick = moved;

        element.classList.remove('eh-dragging');

        if (element.hasPointerCapture(pointerId)) {

            element.releasePointerCapture(pointerId);

        }

        pointerId = null;

    }

    element.addEventListener('pointerup',finish);

    element.addEventListener('pointercancel',finish);

    element.addEventListener('pointerleave',event => {

        if (!moved) finish(event);

    });

    element.addEventListener('click',event => {

        if (!suppressClick) return;

        event.preventDefault();

        event.stopImmediatePropagation();

        suppressClick = false;

    },true);

    element.addEventListener('dragstart',event => {

        event.preventDefault();

    });

    element.addEventListener('wheel',event => {

        if (

            element.scrollWidth <= element.clientWidth

        ) return;

        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {

            return;

        }

        const delta = event.deltaY;

        const maximum =
            element.scrollWidth - element.clientWidth;

        if (

            (delta < 0 && element.scrollLeft <= 0) ||

            (delta > 0 && element.scrollLeft >= maximum-1)

        ) return;

        element.scrollLeft += delta;

        event.preventDefault();

    },{passive:false});

}

/* ==========================================
   04 — CATALOGUE MEMORY
   ========================================== */

const categoryPositions = new Map();

let categoryStripPosition = 0;

let searchText = '';

let lastPanel = '';

function makeButton(text,className) {

    const button = document.createElement('button');

    button.type = 'button';

    button.textContent = text;

    button.className = className || '';

    return button;

}

/* ==========================================
   05 — CONSTRUCTION CATALOGUE
   ========================================== */

function upgradeCatalogue() {

    const title = $('panelTitle')?.textContent || '';

    const isCatalogue = title === 'Construction';

    side.classList.toggle(

        'everhaven-catalogue',

        isCatalogue

    );

    if (!isCatalogue) {

        if (lastPanel === 'Construction') {

            searchText = '';

        }

        lastPanel = title;

        return;

    }

    lastPanel = title;

    const select = content.querySelector('select');

    const catalogue = content.querySelector('.catalogue');

    if (!select || !catalogue) return;

    if (select.dataset.ehUpgraded === 'true') return;

    select.dataset.ehUpgraded = 'true';

    const category = select.value;

    const cards = [

        ...catalogue.querySelectorAll(':scope > button')

    ];

    /* Search header */

    const header = document.createElement('div');

    header.className = 'eh-catalogue-header';

    const searchBox = document.createElement('div');

    searchBox.className = 'eh-catalogue-search';

    searchBox.innerHTML =

        '<svg viewBox="0 0 24 24" aria-hidden="true">'+

        '<circle cx="10" cy="10" r="6"/>'+

        '<path d="M15 15l6 6"/>'+

        '</svg>';

    const search = document.createElement('input');

    search.type = 'search';

    search.placeholder = 'Search this category...';

    search.value = searchText;

    search.setAttribute(

        'aria-label',

        'Search buildings in this category'

    );

    searchBox.appendChild(search);

    const count = document.createElement('span');

    count.className = 'eh-catalogue-count';

    header.append(searchBox,count);

    /* Swipeable category strip */

    const categories = document.createElement('div');

    categories.className = 'eh-category-strip';

    categories.setAttribute(

        'aria-label',

        'Building categories'

    );

    for (const option of select.options) {

        const button = makeButton(option.textContent);

        button.classList.toggle(

            'selected',

            option.value === category

        );

        button.setAttribute(

            'aria-pressed',

            String(option.value === category)

        );

        button.addEventListener('click',() => {

            if (select.value === option.value) return;

            categoryPositions.set(

                category,

                catalogue.scrollLeft

            );

            categoryStripPosition = categories.scrollLeft;

            searchText = '';

            select.value = option.value;

            select.dispatchEvent(

                new Event('change',{bubbles:true})

            );

        });

        categories.appendChild(button);

    }

    const previous = select.previousElementSibling;

    if (previous?.tagName === 'LABEL') {

        previous.hidden = true;

    }

    select.hidden = true;

    select.before(header,categories);

    /* Carousel wrapper */

    const wrapper = document.createElement('div');

    wrapper.className = 'eh-carousel-wrap';

    catalogue.before(wrapper);

    wrapper.appendChild(catalogue);

    catalogue.setAttribute(

        'aria-label',

        'Available buildings'

    );

    /* Empty search result */

    const empty = document.createElement('div');

    empty.className = 'eh-empty';

    empty.textContent = 'No matching buildings in this category.';

    empty.hidden = true;

    wrapper.appendChild(empty);

    /* Carousel navigation */

    const footer = document.createElement('div');

    footer.className = 'eh-carousel-footer';

    const left = makeButton('‹','eh-scroll-button');

    const right = makeButton('›','eh-scroll-button');

    left.setAttribute('aria-label','Previous buildings');

    right.setAttribute('aria-label','Next buildings');

    const hint = document.createElement('span');

    hint.textContent = 'Swipe or drag to explore · Tap to build';

    left.onclick = () => {

        catalogue.scrollBy({

            left:-Math.max(160,catalogue.clientWidth*.7),

            behavior:'smooth'

        });

    };

    right.onclick = () => {

        catalogue.scrollBy({

            left:Math.max(160,catalogue.clientWidth*.7),

            behavior:'smooth'

        });

    };

    footer.append(left,hint,right);

    wrapper.after(footer);

    /* Remove redundant instructions */

    for (const paragraph of content.querySelectorAll('p')) {

        if (

            paragraph.textContent.startsWith(

                'Select a building, choose a plot'

            )

        ) {

            paragraph.hidden = true;

        }

    }

    /* Search current category */

    function filterCards() {

        const query = search.value.trim().toLowerCase();

        searchText = search.value;

        let visible = 0;

        for (const card of cards) {

            const matches =

                card.textContent.toLowerCase().includes(query);

            card.hidden = !matches;

            if (matches) visible++;

        }

        count.textContent =

            visible + (visible === 1 ? ' building' : ' buildings');

        empty.hidden = visible !== 0;

        catalogue.hidden = visible === 0;

        updateArrows();

    }

    function updateArrows() {

        left.disabled = catalogue.scrollLeft <= 2;

        right.disabled =

            catalogue.scrollLeft + catalogue.clientWidth >=

            catalogue.scrollWidth - 2;

    }

    search.addEventListener('input',() => {

        catalogue.scrollLeft = 0;

        filterCards();

    });

    catalogue.addEventListener('scroll',() => {

        categoryPositions.set(

            category,

            catalogue.scrollLeft

        );

        updateArrows();

    },{passive:true});

    categories.addEventListener('scroll',() => {

        categoryStripPosition = categories.scrollLeft;

    },{passive:true});

    enableDrag(categories);

    enableDrag(catalogue);

    for (const card of cards) {

        card.addEventListener('click',() => {

            categoryPositions.set(

                category,

                catalogue.scrollLeft

            );

        });

    }

    filterCards();

    requestAnimationFrame(() => {

        catalogue.scrollLeft =

            categoryPositions.get(category) || 0;

        categories.scrollLeft = categoryStripPosition;

        const selected =

            categories.querySelector('.selected');

        if (selected) {

            const outer = categories.getBoundingClientRect();

            const inner = selected.getBoundingClientRect();

            if (inner.left < outer.left) {

                categories.scrollLeft -=

                    outer.left - inner.left;

            } else if (inner.right > outer.right) {

                categories.scrollLeft +=

                    inner.right - outer.right;

            }

        }

        updateArrows();

    });

}

/* ==========================================
   06 — PLACEMENT CONTROLS
   ========================================== */

plan.classList.add('eh-placement');

const placementLabels = {

    confirm:'✓ Place',

    rotate:'↻ Rotate',

    cancel:'✕ Cancel',

    bend:'↳ Change bend'

};

function updatePlacement() {

    const placing =

        !plan.classList.contains('hidden') &&

        !game.classList.contains('hidden');

    game.classList.toggle('placing',placing);

    for (const [id,label] of Object.entries(placementLabels)) {

        const button = $(id);

        if (!button) continue;

        let text = label;

        if (id === 'confirm') {

            const message = $('planText')?.textContent || '';

            if (/demolition|remove|demolish/i.test(message)) {

                text = 'Confirm removal';

            }

        }

        if (button.textContent !== text) {

            button.textContent = text;

        }

    }

    if ($('rotate')) {

        $('rotate').hidden = $('rotate').disabled;

    }

    if ($('bend')) {

        $('bend').hidden = $('bend').disabled;

    }

}

/* ==========================================
   07 — INTERFACE OBSERVERS
   ========================================== */

new MutationObserver(upgradeCatalogue).observe(content,{

    childList:true,

    subtree:true

});

new MutationObserver(updatePlacement).observe(plan,{

    attributes:true,

    attributeFilter:['class','disabled'],

    childList:true,

    characterData:true,

    subtree:true

});

new MutationObserver(updatePlacement).observe(game,{

    attributes:true,

    attributeFilter:['class']

});

new MutationObserver(() => {

    if (side.classList.contains('hidden')) {

        for (const button of buttons) {

            button.classList.remove('active');

        }

    } else {

        upgradeCatalogue();

    }

}).observe(side,{

    attributes:true,

    attributeFilter:['class']

});

/* ==========================================
   08 — KEYBOARD SHORTCUTS
   ========================================== */

document.addEventListener('keydown',event => {

    if (game.classList.contains('hidden')) return;

    if (

        ['INPUT','SELECT','TEXTAREA','BUTTON']

        .includes(event.target?.tagName)

    ) return;

    const placing =

        !plan.classList.contains('hidden');

    if (event.key === 'Escape') {

        if (placing) {

            $('cancel')?.click();

        } else if (!side.classList.contains('hidden')) {

            $('closePanel')?.click();

        }

    }

    if (event.key.toLowerCase() === 'r') {

        if (placing && !$('rotate')?.disabled) {

            $('rotate')?.click();

        }

    }

    if (event.key === 'Enter') {

        if (placing && !$('confirm')?.disabled) {

            $('confirm')?.click();

        }

    }

});

/* ==========================================
   09 — INITIALISE
   ========================================== */

upgradeCatalogue();

updatePlacement();

console.info(

    'Everhaven — Interface V4: swipeable catalogue ready'

);

})();
