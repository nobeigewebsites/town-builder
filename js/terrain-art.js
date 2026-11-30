/* ==========================================
   EVERHAVEN
   NATURAL WORLD RENDERER V6
   Textured world at every zoom level
   ========================================== */

(() => {

'use strict';

if(typeof TownRenderer === 'undefined') {
    console.error('Everhaven: renderer missing');
    return;
}

const R = TownRenderer.prototype;

const ROOT = './v2/terrain/';
const CHUNK = 16;
const DETAIL = 48;
const OVERVIEW = 8;
const MAX_CHUNKS = 48;

const worlds = new WeakMap();
const renderers = new Set();
const textures = {};

let version = 0;

/* ==========================================
   TEXTURE REGISTRY
   ========================================== */

const FILES = {

    grassLush: 'grass/grassLush.webp',
    grassMeadow: 'grass/grassMeadow.webp',
    grassDry: 'grass/grassDry.webp',
    grassWildflower: 'grass/grassWildflower.webp',
    grassWoodland: 'grass/grassWoodland.webp',
    grassShort: 'grass/grassShort.webp',

    waterDeep: 'water/waterDeep.webp',
    waterStandard: 'water/waterStandard.webp',
    waterShallow: 'water/waterShallow.webp',
    waterPond: 'water/waterPond.webp',

    beachSand: 'shorelines/beachSand.webp',
    riverbankGrass: 'shorelines/riverbankGrass.webp',
    riverbankSand: 'shorelines/riverbankSand.webp',
    lakeshoreRocky: 'shorelines/lakeshoreRocky.webp',

    farmlandPloughed: 'ground/farmlandPloughed.webp',
    soilFertile: 'ground/soilFertile.webp',
    mudDamp: 'ground/mudDamp.webp',
    gravelPath: 'ground/gravelPath.webp',
    sandBeach: 'ground/sandBeach.webp',
    sandInland: 'ground/sandInland.webp',
    stoneCobbles: 'ground/stoneCobbles.webp',
    pavingFlagstone: 'ground/pavingFlagstone.webp'

};

const COLORS = {

    grassLush: '#83a94e',
    grassMeadow: '#96b45e',
    grassDry: '#b5b16e',
    grassWildflower: '#90ad55',
    grassWoodland: '#697f43',
    grassShort: '#88b052',

    waterDeep: '#287fa3',
    waterStandard: '#399eaf',
    waterShallow: '#80cfc2',
    waterPond: '#438f86',

    beachSand: '#e6ce99',
    riverbankGrass: '#91ae64',
    riverbankSand: '#d9c493',
    lakeshoreRocky: '#a5a18e',

    farmlandPloughed: '#92623c',
    soilFertile: '#98734b',
    mudDamp: '#82694b',
    gravelPath: '#bdb29b',
    sandBeach: '#e8d2a0',
    sandInland: '#dcc18c',
    stoneCobbles: '#b2a99b',
    pavingFlagstone: '#c4b9a5'

};

/* ==========================================
   LOAD AND PREPARE ARTWORK
   ========================================== */

function canvasOf(w,h) {

    const canvas = document.createElement('canvas');

    canvas.width = w;
    canvas.height = h;

    return canvas;

}

function prepare(image) {

    const size = 256;

    const canvas = canvasOf(size,size);
    const ctx = canvas.getContext('2d');

    ctx.drawImage(image,0,0,size,size);

    const imageData = ctx.getImageData(
        0,0,size,size
    );

    const data = imageData.data;

    const feather = 16;

    function blend(a,b,f) {

        for(let c=0;c<4;c++) {

            const av = data[a+c];
            const bv = data[b+c];

            data[a+c] = av+(bv-av)*f;
            data[b+c] = bv+(av-bv)*f;

        }

    }

    for(let y=0;y<size;y++) {

        for(let x=0;x<feather;x++) {

            blend(

                (y*size+x)*4,

                (y*size+size-1-x)*4,

                .5*(1-x/feather)

            );

        }

    }

    for(let x=0;x<size;x++) {

        for(let y=0;y<feather;y++) {

            blend(

                (y*size+x)*4,

                ((size-1-y)*size+x)*4,

                .5*(1-y/feather)

            );

        }

    }

    ctx.putImageData(imageData,0,0);

    return canvas;

}

const loaded = [];
const missing = [];

Promise.all(

    Object.entries(FILES).map(([name,path]) =>

        new Promise(resolve => {

            const image = new Image();

            image.onload = () => {

                try {

                    textures[name] = prepare(image);
                    loaded.push(name);

                } catch(error) {

                    missing.push(name);
                    console.error(name,error);

                }

                resolve();

            };

            image.onerror = () => {

                missing.push(name);

                console.warn(
                    'Missing texture:',
                    ROOT+path
                );

                resolve();

            };

            image.src = ROOT+path;

        })

    )

).then(() => {

    version++;

    console.info(

        'Everhaven textures loaded:',

        loaded.length+'/'+Object.keys(FILES).length

    );

    for(const renderer of renderers) {
        renderer.invalidate();
    }

});

/* ==========================================
   ARTWORK DIAGNOSTICS
   ========================================== */

window.EverhavenTerrain = {

    status() {

        return {

            loaded: [...loaded],
            missing: [...missing],
            expected: Object.keys(FILES).length

        };

    }

};

/* ==========================================
   WORLD HELPERS
   ========================================== */

function clamp(n,min,max) {

    return Math.max(min,Math.min(max,n));

}

function hash(x,y) {

    let n =

        Math.imul(x+173,374761393) ^

        Math.imul(y+491,668265263);

    n = Math.imul(
        n^(n>>>13),
        1274126177
    );

    return ((n^(n>>>16))>>>0)/4294967295;

}

function smooth(n) {

    n = clamp(n,0,1);

    return n*n*(3-2*n);

}

function noise(x,y) {

    const ix = Math.floor(x);
    const iy = Math.floor(y);

    const fx = smooth(x-ix);
    const fy = smooth(y-iy);

    const a = hash(ix,iy);
    const b = hash(ix+1,iy);
    const c = hash(ix,iy+1);
    const d = hash(ix+1,iy+1);

    const top = a+(b-a)*fx;
    const bottom = c+(d-c)*fx;

    return top+(bottom-top)*fy;

}

function surface(t,x,y) {

    return t.getTerrain(

        clamp(Math.floor(x),0,t.width-1),

        clamp(Math.floor(y),0,t.height-1)

    );

}

function water(t,x,y) {

    return surface(t,x,y)==='water';

}

/* ==========================================
   SELECT TERRAIN MATERIAL
   ========================================== */

function material(t,x,y) {

    switch(surface(t,x,y)) {

        case 'water':

            for(let dy=-1;dy<=1;dy++) {

                for(let dx=-1;dx<=1;dx++) {

                    if(!water(t,x+dx,y+dy)) {
                        return 'waterShallow';
                    }

                }

            }

            for(let dy=-2;dy<=2;dy++) {

                for(let dx=-2;dx<=2;dx++) {

                    if(!water(t,x+dx,y+dy)) {
                        return 'waterStandard';
                    }

                }

            }

            return 'waterDeep';

        case 'soil':
            return 'soilFertile';

        case 'sand':
            return 'sandBeach';

        case 'gravel':
            return 'gravelPath';

        case 'paving':
            return 'pavingFlagstone';

        default:
            return 'grassLush';

    }

}

/* ==========================================
   REPEATING TEXTURES
   ========================================== */

function fillTexture(

    ctx,name,

    x,y,w,h,

    resolution,

    originX=0,
    originY=0,

    alpha=1

) {

    ctx.save();

    ctx.globalAlpha = alpha;

    const texture = textures[name];

    if(texture) {

        const pattern = ctx.createPattern(
            texture,'repeat'
        );

        if(pattern) {

            const scale =
                resolution*5/256;

            const matrix = new DOMMatrix();

            matrix.translateSelf(
                -originX*resolution,
                -originY*resolution
            );

            matrix.scaleSelf(scale,scale);

            pattern.setTransform(matrix);

            ctx.fillStyle = pattern;

        } else {

            ctx.fillStyle = COLORS[name];

        }

    } else {

        ctx.fillStyle =
            COLORS[name] || COLORS.grassLush;

    }

    ctx.fillRect(x,y,w,h);

    ctx.restore();

}

/* ==========================================
   NATURAL GRASS VARIATION
   ========================================== */

function grassDetails(

    ctx,x,y,wx,wy,resolution,ox,oy

) {

    const meadow = noise(
        wx*.085,wy*.085
    );

    const flowers = noise(
        wx*.14+91,wy*.14+47
    );

    if(meadow>.45) {

        fillTexture(

            ctx,'grassMeadow',

            x,y,resolution,resolution,

            resolution,ox,oy,

            smooth((meadow-.45)/.45)*.65

        );

    }

    if(flowers>.72) {

        fillTexture(

            ctx,'grassWildflower',

            x,y,resolution,resolution,

            resolution,ox,oy,

            smooth((flowers-.72)/.28)*.5

        );

    }

}

/* ==========================================
   SOFT WATER EDGES
   ========================================== */

function shoreline(

    ctx,t,wx,wy,x,y,resolution

) {

    if(!water(t,wx,wy)) return;

    const s = resolution;

    const depth = s*.6;

    const edges = [

        [-1,0,x,y,x+depth,y],

        [1,0,x+s,y,x+s-depth,y],

        [0,-1,x,y,x,y+depth],

        [0,1,x,y+s,x,y+s-depth]

    ];

    for(const [dx,dy,x1,y1,x2,y2] of edges) {

        if(water(t,wx+dx,wy+dy)) {
            continue;
        }

        const gradient = ctx.createLinearGradient(
            x1,y1,x2,y2
        );

        gradient.addColorStop(
            0,'rgba(225,216,174,.85)'
        );

        gradient.addColorStop(
            .2,'rgba(166,220,194,.65)'
        );

        gradient.addColorStop(
            1,'rgba(118,210,205,0)'
        );

        ctx.fillStyle = gradient;

        ctx.fillRect(x,y,s,s);

    }

}

/* ==========================================
   GENERATE TEXTURED TERRAIN REGION
   ========================================== */

function buildRegion(

    t,startX,startY,width,height,resolution

) {

    const canvas = canvasOf(

        width*resolution,

        height*resolution

    );

    const ctx = canvas.getContext('2d');

    ctx.imageSmoothingEnabled = true;

    for(let ty=0;ty<height;ty++) {

        let tx = 0;

        while(tx<width) {

            const name = material(

                t,startX+tx,startY+ty

            );

            let run = 1;

            while(tx+run<width &&

                material(

                    t,startX+tx+run,startY+ty

                )===name

            ) {

                run++;

            }

            fillTexture(

                ctx,name,

                tx*resolution,

                ty*resolution,

                run*resolution,

                resolution,

                resolution,startX,startY

            );

            tx += run;

        }

    }

    for(let ty=0;ty<height;ty++) {

        for(let tx=0;tx<width;tx++) {

            const wx = startX+tx;
            const wy = startY+ty;

            const x = tx*resolution;
            const y = ty*resolution;

            if(surface(t,wx,wy)==='grass') {

                grassDetails(

                    ctx,x,y,wx,wy,

                    resolution,startX,startY

                );

            }

            shoreline(

                ctx,t,wx,wy,

                x,y,resolution

            );

        }

    }

    return canvas;

}

/* ==========================================
   WORLD CACHE
   ========================================== */

function signature(t) {

    return t.terrain.join(',');

}

function getCache(t) {

    let entry = worlds.get(t);

    const current = signature(t);

    if(!entry ||

       entry.version!==version ||

       entry.signature!==current

    ) {

        entry = {

            version,

            signature:current,

            overview:null,

            chunks:new Map(),

            outside:outsideMaterial(t)

        };

        worlds.set(t,entry);

    }

    return entry;

}

/* ==========================================
   WORLD SURROUNDINGS
   ========================================== */

function outsideMaterial(t) {

    let wet = 0;
    let total = 0;

    for(let x=0;x<t.width;x++) {

        if(water(t,x,0)) wet++;

        if(water(t,x,t.height-1)) wet++;

        total+=2;

    }

    for(let y=0;y<t.height;y++) {

        if(water(t,0,y)) wet++;

        if(water(t,t.width-1,y)) wet++;

        total+=2;

    }

    return wet/total>.55

        ? 'waterDeep'

        : 'grassLush';

}

/* ==========================================
   TEXTURED OVERVIEW
   ========================================== */

function getOverview(t,entry) {

    if(!entry.overview) {

        entry.overview = buildRegion(

            t,0,0,

            t.width,t.height,

            OVERVIEW

        );

    }

    return entry.overview;

}

/* ==========================================
   DETAILED CHUNKS
   ========================================== */

function getChunk(t,entry,cx,cy) {

    const key = cx+':'+cy;

    let canvas = entry.chunks.get(key);

    if(!canvas) {

        const x = cx*CHUNK;
        const y = cy*CHUNK;

        canvas = buildRegion(

            t,x,y,

            Math.min(CHUNK,t.width-x),

            Math.min(CHUNK,t.height-y),

            DETAIL

        );

    }

    entry.chunks.delete(key);

    entry.chunks.set(key,canvas);

    while(entry.chunks.size>MAX_CHUNKS) {

        entry.chunks.delete(

            entry.chunks.keys().next().value

        );

    }

    return canvas;

}

/* ==========================================
   MAIN RENDERER
   ========================================== */

R.drawTerrain = function() {

    if(!this.world || !this.world.town) {
        return;
    }

    renderers.add(this);

    const t = this.world.town;
    const ctx = this.ctx;

    const entry = getCache(t);

    const origin = this.project(0,0);
    const right = this.project(1,0);
    const down = this.project(0,1);

    const corners = [

        this.inverse(0,0),

        this.inverse(this.width,0),

        this.inverse(0,this.height),

        this.inverse(this.width,this.height)

    ];

    const minX = Math.floor(

        Math.min(...corners.map(p=>p.x))

    )-4;

    const minY = Math.floor(

        Math.min(...corners.map(p=>p.y))

    )-4;

    const maxX = Math.ceil(

        Math.max(...corners.map(p=>p.x))

    )+4;

    const maxY = Math.ceil(

        Math.max(...corners.map(p=>p.y))

    )+4;

    ctx.save();

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.transform(

        (right.x-origin.x)/DETAIL,

        (right.y-origin.y)/DETAIL,

        (down.x-origin.x)/DETAIL,

        (down.y-origin.y)/DETAIL,

        origin.x,

        origin.y

    );

    /* Extend the landscape beyond the map */

    fillTexture(

        ctx,entry.outside,

        minX*DETAIL,

        minY*DETAIL,

        (maxX-minX)*DETAIL,

        (maxY-minY)*DETAIL,

        DETAIL

    );

    const firstCX = Math.max(

        0,Math.floor(minX/CHUNK)

    );

    const firstCY = Math.max(

        0,Math.floor(minY/CHUNK)

    );

    const lastCX = Math.min(

        Math.ceil(t.width/CHUNK)-1,

        Math.floor(maxX/CHUNK)

    );

    const lastCY = Math.min(

        Math.ceil(t.height/CHUNK)-1,

        Math.floor(maxY/CHUNK)

    );

    const visible =

        Math.max(0,lastCX-firstCX+1) *

        Math.max(0,lastCY-firstCY+1);

    /* Textured distant view */

    if(this.zoom<.55 || visible>16) {

        const overview = getOverview(t,entry);

        ctx.drawImage(

            overview,

            0,0,

            t.width*DETAIL,

            t.height*DETAIL

        );

    } else {

        /* Detailed construction view */

        for(let cy=firstCY;cy<=lastCY;cy++) {

            for(let cx=firstCX;cx<=lastCX;cx++) {

                const chunk = getChunk(

                    t,entry,cx,cy

                );

                ctx.drawImage(

                    chunk,

                    cx*CHUNK*DETAIL,

                    cy*CHUNK*DETAIL

                );

            }

        }

    }

    ctx.restore();

};

/* ==========================================
   READY
   ========================================== */

console.info(

    'Everhaven — Natural World Renderer V6'

);

})();
