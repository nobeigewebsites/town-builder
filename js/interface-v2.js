/* ==========================================
   BUTTERCUP VALLEY
   MODERN INTERFACE V2
   ========================================== */

(() => {

'use strict';

const $ = id => document.getElementById(id);

const game = $('game');
const plan = $('plan');
const side = $('side');
const content = $('panelContent');
const toolbar = document.querySelector('.toolbar');

if (!game || !plan || !side || !toolbar || !content) {

    console.error('Modern interface: missing game elements');

    return;

}

// ==========================================
// 01 — GAME BRANDING
// ==========================================

document.title = 'Buttercup Valley';

const heading = document.querySelector('#menu h1');

if (heading) {

    heading.textContent = 'Buttercup Valley';

}

const subtitle = document.querySelector('#menu .hero .muted');

if (subtitle) {

    subtitle.textContent = 'Build your world, your way.';

}

const heroIcon = document.querySelector('.hero-icon');

if (heroIcon) {

    const image = document.createElement('img');

    image.src = './v2/housing/econManor.webp';

    image.alt = 'Buttercup Valley manor';

    image.style.cssText =

        'width:180px;' +
        'height:150px;' +
        'object-fit:contain;';

    heroIcon.replaceChildren(image);

}

// ==========================================
// 02 — MODERN NAVIGATION ICONS
// ==========================================

const navigation = {

    build: ['Build', 'build'],
    terrain: ['Terrain', 'landscape'],
    transport: ['Transport', 'transport'],
    utilities: ['Utilities', 'power'],
    landscape: ['Landscaping', 'landscape'],
    habitats: ['Wildlife', 'people'],
    population: ['Population', 'people'],
    finance: ['Finances', 'statistics'],
    inventory: ['Inventory', 'industry'],
    trade: ['Trade', 'shop'],
    research: ['Research', 'achievement'],
    achievements: ['Achievements', 'trophy'],
    settings: ['Settings', 'settings']

};

const buttons = [...toolbar.querySelectorAll('[data-panel]')];

for (const button of buttons) {

    const id = button.dataset.panel;

    const item = navigation[id];

    if (!item) continue;

    const [name, icon] = item;

    const image = document.createElement('img');

    image.src = './v2/icons/' + icon + '.webp';

    image.alt = '';

    image.draggable = false;

    const label = document.createElement('span');

    label.textContent = name;

    button.replaceChildren(image, label);

    button.title = name;

    button.setAttribute('aria-label', name);

    button.addEventListener('click', () => {

        for (const other of buttons) {

            other.classList.toggle(
                'active',
                other === button
            );

        }

    });

}

// ==========================================
// 03 — BUILDING CATEGORY TABS
// ==========================================

function upgradeCatalogue() {

    if ($('panelTitle').textContent !== 'Construction') {

        return;

    }

    const select = content.querySelector('select');

    if (!select || select.dataset.upgraded) {

        return;

    }

    select.dataset.upgraded = 'true';

    const tabs = document.createElement('div');

    tabs.className = 'build-tabs';

    for (const option of select.options) {

        const button = document.createElement('button');

        button.type = 'button';

        button.textContent = option.textContent;

        button.classList.toggle(

            'selected',
            option.value === select.value

        );

        button.onclick = () => {

            select.value = option.value;

            select.dispatchEvent(

                new Event('change', {
                    bubbles: true
                })

            );

        };

        tabs.appendChild(button);

    }

    const previous = select.previousElementSibling;

    if (previous?.tagName === 'LABEL') {

        previous.hidden = true;

    }

    select.hidden = true;

    select.before(tabs);

    const selected = tabs.querySelector('.selected');

    if (selected) {

        selected.scrollIntoView({

            block: 'nearest',
            inline: 'nearest'

        });

    }

}

// ==========================================
// 04 — CLEAR MAP WHILE BUILDING
// ==========================================

function updatePlacement() {

    const placing =

        !plan.classList.contains('hidden') &&

        !game.classList.contains('hidden');

    game.classList.toggle('placing', placing);

}

const planObserver = new MutationObserver(

    updatePlacement

);

planObserver.observe(plan, {

    attributes: true,
    attributeFilter: ['class']

});

const gameObserver = new MutationObserver(

    updatePlacement

);

gameObserver.observe(game, {

    attributes: true,
    attributeFilter: ['class']

});

// ==========================================
// 05 — WATCH CONSTRUCTION PANEL
// ==========================================

const panelObserver = new MutationObserver(() => {

    upgradeCatalogue();

});

panelObserver.observe(content, {

    childList: true

});

const sideObserver = new MutationObserver(() => {

    if (side.classList.contains('hidden')) {

        for (const button of buttons) {

            button.classList.remove('active');

        }

    }

});

sideObserver.observe(side, {

    attributes: true,
    attributeFilter: ['class']

});

// ==========================================
// 06 — KEYBOARD SHORTCUTS
// ==========================================

document.addEventListener('keydown', event => {

    if (game.classList.contains('hidden')) {

        return;

    }

    if (

        ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON']

        .includes(event.target?.tagName)

    ) {

        return;

    }

    if (event.key === 'Escape') {

        if (!plan.classList.contains('hidden')) {

            $('cancel').click();

        } else if (!side.classList.contains('hidden')) {

            $('closePanel').click();

        }

    }

    if (event.key.toLowerCase() === 'r') {

        if (

            !plan.classList.contains('hidden') &&
            !$('rotate').disabled

        ) {

            $('rotate').click();

        }

    }

    if (event.key === 'Enter') {

        if (

            !plan.classList.contains('hidden') &&
            !$('confirm').disabled

        ) {

            $('confirm').click();

        }

    }

});

// ==========================================
// 07 — INITIALISE
// ==========================================

upgradeCatalogue();

updatePlacement();

console.info(

    'Buttercup Valley modern interface V2 ready'

);

})();
