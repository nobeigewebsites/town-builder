/* ==========================================
   EVERHAVEN
   PHASE 15.4 — WORLD ENGINE V2
   ========================================== */

(() => {

'use strict';

if (
    typeof TownTerrain === 'undefined' ||
    typeof TownRenderer === 'undefined'
) {
    console.error('Everhaven: World dependencies missing');
    return;
}

const T = TownTerrain.prototype;
const R = TownRenderer.prototype;

/* ==========================================
   01 — WORLD GENERATION UTILITIES
   ========================================== */

function clamp(n,min,max) {
    return Math.max(min,Math.min(max,n));
}

function smooth(n) {
    return n*n*(3-2*n);
}

function mix(a,b,n) {
    return a+(b-a)*n;
}

function hash(x,y,seed) {

    let n =
        Math.imul(x+173,374761393) ^
        Math.imul(y+491,668265263) ^
        Math.imul(seed+1,1274126177);

    n = Math.imul(n^(n>>>13),1274126177);

    return ((n^(n>>>16))>>>0)/4294967295;

}

function noise(x,y,seed) {

    const ix = Math.floor(x);
    const iy = Math.floor(y);

    const u = smooth(x-ix);
    const v = smooth(y-iy);

    return mix(

        mix(
            hash(ix,iy,seed),
            hash(ix+1,iy,seed),
            u
        ),

        mix(
            hash(ix,iy+1,seed),
            hash(ix+1,iy+1,seed),
            u
        ),

        v

    );

}

/* ==========================================
   02 — NATURAL WORLD GENERATION
   ========================================== */

T.generate = function(
    preset = 'countryside',
    seed = 42
) {

    const t = this.town;

    const presets = [
        'countryside',
        'coast',
        'island',
        'flat'
    ];

    if (
        !presets.includes(preset) ||
        !Number.isInteger(seed) ||
        t.buildings.size ||
        t.occupied.size
    ) {
        return false;
    }

    const w = t.width;
    const h = t.height;

    const phase =
        hash(1,1,seed)*Math.PI*2;

    const riverStart =
        Math.floor(w*.18);

    const lakeX = w*.19;
    const lakeY = h*.35;

    const lakeRX = w*.065;
    const lakeRY = h*.085;

    const riverRadius =
        clamp(Math.min(w,h)*.012,1,3.5);

    function riverY(x) {

        const u = (x-riverStart)/w;

        return h*(

            .35 +

            .12*(
                Math.sin(u*7+phase)-
                Math.sin(phase)
            ) +

            .045*(
                Math.sin(u*15+phase)-
                Math.sin(phase)
            )

        );

    }

    for(let y=0;y<h;y++) {

        for(let x=0;x<w;x++) {

            const nx = x/w;
            const ny = y/h;

            let surface = 'grass';

            const variation =

                noise(nx*8,ny*8,seed)-.5;

            /* Coastal worlds */

            if(preset === 'coast') {

                const edge = w*(

                    .78 +

                    .065*Math.sin(
                        ny*7+phase
                    ) +

                    .025*Math.sin(
                        ny*18+phase
                    )

                );

                const beach =
                    Math.max(2,w*.018);

                if(x >= edge) {

                    surface = 'water';

                } else if(x >= edge-beach) {

                    surface = 'sand';

                }

            }

            /* Island worlds */

            if(preset === 'island') {

                const distance = Math.hypot(

                    (nx-.5)/.43,

                    (ny-.5)/.42

                );

                const edge =

                    1 +

                    variation*.15 +

                    .045*Math.sin(
                        nx*17+phase
                    );

                if(distance >= edge) {

                    surface = 'water';

                } else if(
                    distance >= edge-.065
                ) {

                    surface = 'sand';

                }

            }

            /* Natural freshwater lake */

            if(
                preset === 'countryside' ||
                preset === 'coast'
            ) {

                const lakeDistance = Math.hypot(

                    (x-lakeX)/lakeRX,

                    (y-lakeY)/lakeRY

                );

                const lakeEdge =

                    1+variation*.2;

                if(lakeDistance <= lakeEdge) {

                    surface = 'water';

                }

            }

            /* Connected winding river */

            if(

                (
                    preset === 'countryside' ||
                    preset === 'coast'
                ) &&

                x >= riverStart

            ) {

                const centre = riverY(x);

                const width = riverRadius*(

                    1 +

                    .3*Math.sin(
                        nx*12+phase
                    )

                );

                if(
                    Math.abs(y-centre)<=width
                ) {

                    surface = 'water';

                }

            }

            t.setTerrain(x,y,surface);

        }

    }

    /* Ensure the river remains connected */

    if(
        preset === 'countryside' ||
        preset === 'coast'
    ) {

        let previous =
            Math.round(riverY(riverStart));

        for(let x=riverStart;x<w;x++) {

            const current =
                Math.round(riverY(x));

            for(

                let y=Math.min(previous,current);

                y<=Math.max(previous,current);

                y++

            ) {

                const radius =
                    Math.max(
                        1,
                        Math.floor(riverRadius)
                    );

                for(
                    let dy=-radius;
                    dy<=radius;
                    dy++
                ) {

                    t.setTerrain(
                        x,y+dy,'water'
                    );

                }

            }

            previous=current;

        }

    }

    this.history = [];
    this.stroke = null;

    return true;

};

/* ==========================================
   03 — LARGE WORLD CAMERA
   ========================================== */

function minimumZoom(renderer) {

    if(!renderer.world) return .025;

    const t = renderer.world.town;

    const horizontal =
        (renderer.width-30) /
        ((t.width+t.height)*26);

    const vertical =
        (renderer.height-40) /
        ((t.width+t.height)*13);

    return Math.max(

        .01,

        Math.min(
            .1,
            horizontal,
            vertical
        )

    );

}

R.fit = function() {

    if(!this.world || !this.width) return;

    const t = this.world.town;

    this.zoom = Math.max(

        .01,

        Math.min(

            1.4,

            (this.width-30) /
            ((t.width+t.height)*26),

            (this.height-40) /
            ((t.width+t.height)*13)

        )

    );

    this.ox =

        this.width/2 -

        (t.width-t.height)*
        13*this.zoom;

    this.oy =

        this.height/2 -

        (t.width+t.height)*
        6.5*this.zoom;

    this.invalidate();

};

/* ==========================================
   04 — EXTENDED ZOOM RANGE
   ========================================== */

R.zoomAt = function(

    factor,

    x=this.width/2,

    y=this.height/2

) {

    if(!Number.isFinite(factor)||factor<=0) {
        return;
    }

    const before = this.zoom;

    this.zoom = clamp(

        before*factor,

        minimumZoom(this),

        4.5

    );

    const scale = this.zoom/before;

    this.ox = x-(x-this.ox)*scale;
    this.oy = y-(y-this.oy)*scale;

    this.invalidate();

};

/* ==========================================
   05 — CAMERA POSITIONING
   ========================================== */

R.focusTile = function(
    x,
    y,
    zoom = 1.5
) {

    if(!this.world) return;

    const t = this.world.town;

    x = clamp(x,0,t.width-1);
    y = clamp(y,0,t.height-1);

    this.zoom = clamp(

        zoom,

        minimumZoom(this),

        4.5

    );

    this.ox =

        this.width/2 -

        (x-y)*26*this.zoom;

    this.oy =

        this.height*.48 -

        (x+y)*13*this.zoom;

    this.invalidate();

};

/* ==========================================
   06 — FIND A SUITABLE STARTING AREA
   ========================================== */

function startingArea(t) {

    const cx = Math.floor(t.width/2);
    const cy = Math.floor(t.height/2);

    let best = null;
    let bestScore = Infinity;

    for(let y=3;y<t.height-3;y+=2) {

        for(let x=3;x<t.width-3;x+=2) {

            let clear = true;

            for(let dy=-2;dy<=2;dy++) {

                for(let dx=-2;dx<=2;dx++) {

                    if(

                        t.getTerrain(
                            x+dx,y+dy
                        ) !== 'grass'

                    ) {

                        clear = false;

                    }

                }

            }

            if(!clear) continue;

            const score =

                Math.hypot(x-cx,y-cy);

            if(score<bestScore) {

                bestScore=score;

                best={x,y};

            }

        }

    }

    return best||{x:cx,y:cy};

}

/* ==========================================
   07 — START AT THE DEVELOPED TOWN
   ========================================== */

const previousSetWorld = R.setWorld;

R.setWorld = function(world) {

    previousSetWorld.call(this,world);

    if(!this.width||!this.height) return;

    const t = world.town;

    const buildings = [
        ...t.buildings.values()
    ];

    let x;
    let y;

    if(buildings.length) {

        x = buildings.reduce(

            (sum,b)=>
                sum+b.x+b.width/2,

            0

        )/buildings.length;

        y = buildings.reduce(

            (sum,b)=>
                sum+b.y+b.height/2,

            0

        )/buildings.length;

    } else {

        const start = startingArea(t);

        x=start.x;
        y=start.y;

    }

    this.focusTile(

        x,

        y,

        this.width<650?1.2:1.5

    );

};

/* ==========================================
   08 — WORLD SIZE INFORMATION
   ========================================== */

const sizeSelect =
    document.getElementById('mapSize');

if(sizeSelect) {

    const information =
        document.createElement('p');

    information.className =
        'eh-world-size-info';

    sizeSelect.after(information);

    function updateSize() {

        const size =
            Number(sizeSelect.value);

        const tiles = size*size;

        information.textContent =

            tiles.toLocaleString('en-GB')+

            ' terrain tiles'+

            (
                size>=256

                ? ' · Large world — experimental'

                : ' · Plenty of room to grow'
            );

    }

    sizeSelect.addEventListener(
        'change',
        updateSize
    );

    updateSize();

}

console.info(

    'Everhaven — World Engine V2 ready'

);

})();
