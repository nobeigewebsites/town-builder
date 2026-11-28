/* =========================================
   EVERHAVEN
   MODERN INTERFACE V3
   ========================================= */

(() => {

'use strict';

const $=id=>document.getElementById(id);

const game=$('game');
const plan=$('plan');
const side=$('side');
const content=$('panelContent');

const toolbar=document.querySelector('.toolbar');

if(!game||!plan||!side||!content||!toolbar) {

    console.error('Everhaven UI: missing elements');

    return;

}

/* BRANDING */

document.title='Everhaven';

const heading=document.querySelector('#menu h1');

if(heading)heading.textContent='Everhaven';

const hero=document.querySelector('#menu .hero');

if(hero) {

    const paragraphs=hero.querySelectorAll('p');

    if(paragraphs[0]) {

        paragraphs[0].textContent=
            'Your world. Your vision. Your rules.';

    }

    if(paragraphs[1]) {

        paragraphs[1].textContent=
            'Build · Create · Thrive';

    }

}

const heroIcon=document.querySelector('.hero-icon');

if(heroIcon) {

    const image=document.createElement('img');

    image.src='./v2/housing/econManor.webp';

    image.alt='Everhaven manor';

    image.style.cssText=
        'width:220px;'+
        'height:180px;'+
        'object-fit:contain;';

    heroIcon.replaceChildren(image);

}

/* MODERN VECTOR ICONS */

const icons={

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

const names={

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

const buttons=[
    ...toolbar.querySelectorAll('[data-panel]')
];

for(const button of buttons) {

    const id=button.dataset.panel;

    if(!icons[id])continue;

    const icon=document.createElement('span');

    icon.className='nav-icon';

    icon.innerHTML=
        '<svg viewBox="0 0 24 24" '+
        'aria-hidden="true">'+
        icons[id]+
        '</svg>';

    const label=document.createElement('span');

    label.textContent=names[id];

    button.replaceChildren(icon,label);

    button.title=names[id];

    button.setAttribute(
        'aria-label',names[id]
    );

    button.addEventListener('click',()=>{

        for(const other of buttons) {

            other.classList.toggle(
                'active',other===button
            );

        }

    });

}

/* CONSTRUCTION CATEGORY TABS */

function upgradeCatalogue() {

    if($('panelTitle').textContent!=='Construction') {

        return;

    }

    const select=content.querySelector('select');

    if(!select||select.dataset.upgraded)return;

    select.dataset.upgraded='true';

    const tabs=document.createElement('div');

    tabs.className='build-tabs';

    for(const option of select.options) {

        const button=document.createElement('button');

        button.type='button';

        button.textContent=option.textContent;

        button.classList.toggle(
            'selected',
            option.value===select.value
        );

        button.onclick=()=>{

            select.value=option.value;

            for(const tab of tabs.children) {

                tab.classList.toggle(
                    'selected',tab===button
                );

            }

            select.dispatchEvent(
                new Event('change',{
                    bubbles:true
                })
            );

        };

        tabs.appendChild(button);

    }

    const previous=select.previousElementSibling;

    if(previous?.tagName==='LABEL') {

        previous.hidden=true;

    }

    select.hidden=true;

    select.before(tabs);

}

/* PLACEMENT MODE */

function updatePlacement() {

    const placing=
        !plan.classList.contains('hidden')&&
        !game.classList.contains('hidden');

    if(game.classList.contains('placing')!==placing) {

        game.classList.toggle(
            'placing',placing
        );

    }

}

new MutationObserver(
    updatePlacement
).observe(plan,{

    attributes:true,
    attributeFilter:['class']

});

new MutationObserver(
    updatePlacement
).observe(game,{

    attributes:true,
    attributeFilter:['class']

});

new MutationObserver(
    upgradeCatalogue
).observe(content,{

    childList:true,
    subtree:true

});

new MutationObserver(()=>{

    if(side.classList.contains('hidden')) {

        for(const button of buttons) {

            button.classList.remove('active');

        }

    }

}).observe(side,{

    attributes:true,
    attributeFilter:['class']

});

/* KEYBOARD SHORTCUTS */

document.addEventListener('keydown',event=>{

    if(game.classList.contains('hidden'))return;

    if(
        ['INPUT','SELECT','TEXTAREA','BUTTON']
        .includes(event.target?.tagName)
    )return;

    const placing=
        !plan.classList.contains('hidden');

    if(event.key==='Escape') {

        if(placing) {

            $('cancel').click();

        }else if(!side.classList.contains('hidden')) {

            $('closePanel').click();

        }

    }

    if(event.key.toLowerCase()==='r') {

        if(placing&&!$('rotate').disabled) {

            $('rotate').click();

        }

    }

    if(event.key==='Enter') {

        if(placing&&!$('confirm').disabled) {

            $('confirm').click();

        }

    }

});

upgradeCatalogue();

updatePlacement();

console.info('Everhaven — Interface V3 ready');

})();
