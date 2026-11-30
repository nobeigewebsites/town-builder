/* ==========================================
   EVERHAVEN
   NATURAL WORLD RENDERER V5
   Textured terrain and natural shorelines
   ========================================== */

(() => {

'use strict';

if (typeof TownRenderer === 'undefined') {
    console.error('Everhaven: Renderer missing');
    return;
}

const R = TownRenderer.prototype;

const CHUNK = 16;
const RESOLUTION = 48;
const MAX_CACHE = 96;

const cache = new WeakMap();
const renderers = new Set();

const textures = {};

let textureVersion = 0;

/* ==========================================
   ARTWORK REGISTRY
   ========================================== */

const ROOT = './v2/terrain/';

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

    grassLush: '#83AC46',
    grassMeadow: '#91B451',
    grassDry: '#B4B36A',
    grassWildflower: '#8DB04F',
    grassWoodland: '#6F7841',
    grassShort: '#8AB54D',

    waterDeep: '#267FA9',
    waterStandard: '#39A5BB',
    waterShallow: '#86D3C7',
    waterPond: '#428F87',

    beachSand: '#E6CE94',
    riverbankGrass: '#91B45D',
    riverbankSand: '#D8C38E',
    lakeshoreRocky: '#A5A18C',

    farmlandPloughed: '#93613B',
    soilFertile: '#98734B',
    mudDamp: '#82694B',
    gravelPath: '#BDB29B',
    sandBeach: '#E8D2A0',
    sandInland: '#DCC18C',
    stoneCobbles: '#B2A99B',
    pavingFlagstone: '#C4B9A5'

};

/* ==========================================
   LOAD TEXTURES
   ========================================== */

for (const [name, path] of Object.entries(FILES)) {

    const image = new Image();

    image.onload = () => {

        textures[name] = prepareTexture(image);

        textureVersion++;

        for (const renderer of renderers) {
            renderer.invalidate();
        }

    };

    image.onerror = () => {

        console.warn(
            'Everhaven: Missing terrain artwork',
            path
        );

    };

    image.src = ROOT + path;

}

/* Feather opposite edges to reduce seams */

function prepareTexture(image) {

    const size = 256;

    const canvas = document.createElement('canvas');

    canvas.width = size;
    canvas.height = size;

    const ctx = canvas.getContext('2d');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
        image,
        0, 0,
        size, size
    );

    const data = ctx.getImageData(
        0, 0, size, size
    );

    const p = data.data;

    const feather = 12;

    for (let y = 0; y < size; y++) {

        for (let x = 0; x < feather; x++) {

            const a = (y * size + x) * 4;

            const b = (
                y * size + size - 1 - x
            ) * 4;

            const amount =
                .5 * (1 - x / feather);

            for (let c = 0; c < 3; c++) {

                const av = p[a+c];
                const bv = p[b+c];

                p[a+c] =
                    av + (bv-av)*amount;

                p[b+c] =
                    bv + (av-bv)*amount;

            }

        }

    }

    for (let x = 0; x < size; x++) {

        for (let y = 0; y < feather; y++) {

            const a = (y * size + x) * 4;

            const b = (
                (size-1-y)*size+x
            ) * 4;

            const amount =
                .5 * (1-y/feather);

            for (let c = 0; c < 3; c++) {

                const av = p[a+c];
                const bv = p[b+c];

                p[a+c] =
                    av+(bv-av)*amount;

                p[b+c] =
                    bv+(av-bv)*amount;

            }

        }

    }

    ctx.putImageData(data,0,0);

    return canvas;

}

/* ==========================================
   WORLD HELPERS
   ========================================== */

function clamp(n,min,max) {

    return Math.max(
        min,Math.min(max,n)
    );

}

function hash(x,y) {

    let n =
        Math.imul(x+173,374761393) ^
        Math.imul(y+491,668265263);

    n = Math.imul(
        n^(n>>>13),
        1274126177
    );

    return (
        (n^(n>>>16))>>>0
    ) / 4294967295;

}

function surfaceAt(t,x,y) {

    x = clamp(
        Math.floor(x),
        0,t.width-1
    );

    y = clamp(
        Math.floor(y),
        0,t.height-1
    );

    return t.getTerrain(x,y);

}

function isWater(t,x,y) {

    return surfaceAt(t,x,y)==='water';

}

function waterDistance(t,x,y) {

    let nearest = 4;

    for(let dy=-3;dy<=3;dy++) {

        for(let dx=-3;dx<=3;dx++) {

            if(!isWater(t,x+dx,y+dy)) {

                nearest = Math.min(
                    nearest,
                    Math.hypot(dx,dy)
                );

            }

        }

    }

    return nearest;

}

/* ==========================================
   TEXTURE SELECTION
   ========================================== */

function chooseTexture(t,x,y) {

    const surface = surfaceAt(t,x,y);

    const region = hash(
        Math.floor(x/9),
        Math.floor(y/9)
    );

    switch(surface) {

        case 'water': {

            const distance =
                waterDistance(t,x,y);

            if(distance<=1) {
                return 'waterShallow';
            }

            if(distance>=3) {
                return 'waterDeep';
            }

            return 'waterStandard';

        }

        case 'soil':
            return 'soilFertile';

        case 'sand':
            return 'sandBeach';

        case 'gravel':
            return 'gravelPath';

        case 'paving':
            return 'pavingFlagstone';

        case 'grass':
        default:

            if(region>.92) {
                return 'grassWildflower';
            }

            if(region>.72) {
                return 'grassMeadow';
            }

            if(region<.12) {
                return 'grassShort';
            }

            return 'grassLush';

    }

}

/* ==========================================
   DRAW REPEATING TEXTURES
   ========================================== */

function paintTexture(
    ctx,name,x,y,w,h,worldX,worldY
) {

    const texture = textures[name];

    ctx.save();

    if(!texture) {

        ctx.fillStyle =
            COLORS[name] || '#83AC46';

        ctx.fillRect(x,y,w,h);

        ctx.restore();

        return;

    }

    const pattern =
        ctx.createPattern(texture,'repeat');

    if(pattern) {

        const scale =
            (RESOLUTION*4)/256;

        const matrix = new DOMMatrix();

        matrix.translateSelf(
            -worldX*RESOLUTION,
            -worldY*RESOLUTION
        );

        matrix.scaleSelf(scale,scale);

        pattern.setTransform(matrix);

        ctx.fillStyle = pattern;

    } else {

        ctx.fillStyle =
            COLORS[name] || '#83AC46';

    }

    ctx.fillRect(x,y,w,h);

    ctx.restore();

}

/* ==========================================
   NATURAL TRANSITIONS
   ========================================== */

function blendEdge(
    ctx,name,x,y,direction,worldX,worldY
) {

    const size = RESOLUTION;

    const width = size*.30;

    const strip = document.createElement('canvas');

    strip.width = size;
    strip.height = size;

    const sc = strip.getContext('2d');

    paintTexture(
        sc,name,
        0,0,size,size,
        worldX,worldY
    );

    let gradient;

    switch(direction) {

        case 'left':

            gradient =
                sc.createLinearGradient(
                    0,0,width,0
                );

            break;

        case 'right':

            gradient =
                sc.createLinearGradient(
                    size,0,size-width,0
                );

            break;

        case 'top':

            gradient =
                sc.createLinearGradient(
                    0,0,0,width
                );

            break;

        default:

            gradient =
                sc.createLinearGradient(
                    0,size,0,size-width
                );

    }

    gradient.addColorStop(
        0,'rgba(0,0,0,.55)'
    );

    gradient.addColorStop(
        1,'rgba(0,0,0,0)'
    );

    sc.globalCompositeOperation =
        'destination-in';

    sc.fillStyle = gradient;

    sc.fillRect(0,0,size,size);

    ctx.drawImage(strip,x,y);

}

/* ==========================================
   SHORELINES
   ========================================== */

function drawShoreline(ctx,t,wx,wy,x,y) {

    if(!isWater(t,wx,wy)) return;

    const size = RESOLUTION;

    const bankWidth = size*.22;

    const edges = [

        [-1,0,'left'],
        [1,0,'right'],
        [0,-1,'top'],
        [0,1,'bottom']

    ];

    for(const [dx,dy,edge] of edges) {

        if(isWater(t,wx+dx,wy+dy)) {
            continue;
        }

        let gradient;

        switch(edge) {

            case 'left':

                gradient =
                    ctx.createLinearGradient(
                        x,y,x+bankWidth,y
                    );

                break;

            case 'right':

                gradient =
                    ctx.createLinearGradient(
                        x+size,y,
                        x+size-bankWidth,y
                    );

                break;

            case 'top':

                gradient =
                    ctx.createLinearGradient(
                        x,y,x,y+bankWidth
                    );

                break;

            default:

                gradient =
                    ctx.createLinearGradient(
                        x,y+size,
                        x,y+size-bankWidth
                    );

        }

        gradient.addColorStop(
            0,'rgba(222,204,150,.95)'
        );

        gradient.addColorStop(
            .30,'rgba(185,219,177,.75)'
        );

        gradient.addColorStop(
            1,'rgba(130,215,210,0)'
        );

        ctx.fillStyle = gradient;

        ctx.fillRect(x,y,size,size);

    }

}

/* ==========================================
   CHUNK CACHE
   ========================================== */

function getWorldCache(t) {

    let entry = cache.get(t);

    if(!entry ||
       entry.version!==textureVersion) {

        entry = {

            version:textureVersion,
            chunks:new Map()

        };

        cache.set(t,entry);

    }

    return entry.chunks;

}

function chunkSignature(t,cx,cy) {

    const values = [];

    const startX = cx*CHUNK;
    const startY = cy*CHUNK;

    for(let y=-3;y<CHUNK+3;y++) {

        for(let x=-3;x<CHUNK+3;x++) {

            values.push(
                surfaceAt(
                    t,
                    startX+x,
                    startY+y
                )
            );

        }

    }

    return values.join(',');

}

function buildChunk(t,cx,cy,signature) {

    const startX = cx*CHUNK;
    const startY = cy*CHUNK;

    const width = Math.min(
        CHUNK,t.width-startX
    );

    const height = Math.min(
        CHUNK,t.height-startY
    );

    const canvas =
        document.createElement('canvas');

    canvas.width = width*RESOLUTION;
    canvas.height = height*RESOLUTION;

    const ctx = canvas.getContext('2d');

    ctx.imageSmoothingEnabled = true;

    for(let ty=0;ty<height;ty++) {

        for(let tx=0;tx<width;tx++) {

            const wx = startX+tx;
            const wy = startY+ty;

            const x = tx*RESOLUTION;
            const y = ty*RESOLUTION;

            const name =
                chooseTexture(t,wx,wy);

            paintTexture(

                ctx,name,

                x,y,

                RESOLUTION,
                RESOLUTION,

                startX,startY

            );

            const surface =
                surfaceAt(t,wx,wy);

            if(surface!=='water') {

                const neighbours = [

                    [-1,0,'left'],
                    [1,0,'right'],
                    [0,-1,'top'],
                    [0,1,'bottom']

                ];

                for(const [dx,dy,edge]
                    of neighbours) {

                    const next =
                        chooseTexture(
                            t,wx+dx,wy+dy
                        );

                    if(next===name) continue;

                    if(isWater(
                        t,wx+dx,wy+dy
                    )) continue;

                    blendEdge(

                        ctx,next,x,y,edge,
                        wx,wy

                    );

                }

            }

            drawShoreline(
                ctx,t,wx,wy,x,y
            );

        }

    }

    return {
        canvas,
        signature
    };

}

function getChunk(t,cx,cy) {

    const chunks = getWorldCache(t);

    const key = cx+':'+cy;

    const signature =
        chunkSignature(t,cx,cy);

    let entry = chunks.get(key);

    if(!entry ||
       entry.signature!==signature) {

        entry = buildChunk(
            t,cx,cy,signature
        );

    }

    chunks.delete(key);

    chunks.set(key,entry);

    while(chunks.size>MAX_CACHE) {

        const oldest =
            chunks.keys().next().value;

        chunks.delete(oldest);

    }

    return entry;

}

/* ==========================================
   DISTANT WORLD VIEW
   ========================================== */

function drawOverview(ctx,t) {

    const canvas =
        document.createElement('canvas');

    canvas.width = t.width;
    canvas.height = t.height;

    const oc = canvas.getContext('2d');

    for(let y=0;y<t.height;y++) {

        for(let x=0;x<t.width;x++) {

            const surface =
                surfaceAt(t,x,y);

            let name = 'grassLush';

            switch(surface) {

                case 'water':
                    name='waterStandard';
                    break;

                case 'soil':
                    name='soilFertile';
                    break;

                case 'sand':
                    name='sandBeach';
                    break;

                case 'gravel':
                    name='gravelPath';
                    break;

                case 'paving':
                    name='pavingFlagstone';
                    break;

            }

            oc.fillStyle = COLORS[name];

            oc.fillRect(x,y,1,1);

        }

    }

    ctx.drawImage(

        canvas,0,0,

        t.width*RESOLUTION,
        t.height*RESOLUTION

    );

}

/* ==========================================
   MAIN TERRAIN RENDERER
   ========================================== */

R.drawTerrain = function() {

    if(!this.world ||
       !this.world.town) return;

    renderers.add(this);

    const t = this.world.town;
    const ctx = this.ctx;

    const origin = this.project(0,0);
    const right = this.project(1,0);
    const down = this.project(0,1);

    const corners = [

        this.inverse(0,0),

        this.inverse(this.width,0),

        this.inverse(0,this.height),

        this.inverse(
            this.width,this.height
        )

    ];

    const minX = Math.floor(
        Math.min(
            ...corners.map(p=>p.x)
        )
    )-3;

    const minY = Math.floor(
        Math.min(
            ...corners.map(p=>p.y)
        )
    )-3;

    const maxX = Math.ceil(
        Math.max(
            ...corners.map(p=>p.x)
        )
    )+3;

    const maxY = Math.ceil(
        Math.max(
            ...corners.map(p=>p.y)
        )
    )+3;

    ctx.save();

    ctx.imageSmoothingEnabled = true;

    ctx.imageSmoothingQuality = 'high';

    ctx.transform(

        (right.x-origin.x)/RESOLUTION,

        (right.y-origin.y)/RESOLUTION,

        (down.x-origin.x)/RESOLUTION,

        (down.y-origin.y)/RESOLUTION,

        origin.x,
        origin.y

    );

    /* Surrounding countryside */

    ctx.fillStyle = '#83AC46';

    ctx.fillRect(

        minX*RESOLUTION,
        minY*RESOLUTION,

        (maxX-minX)*RESOLUTION,
        (maxY-minY)*RESOLUTION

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

    const visibleChunks =

        Math.max(0,lastCX-firstCX+1) *

        Math.max(0,lastCY-firstCY+1);

    /* Lightweight rendering when zoomed out */

    if(this.zoom<.25 ||
       visibleChunks>36) {

        drawOverview(ctx,t);

    } else {

        for(let cy=firstCY;cy<=lastCY;cy++) {

            for(let cx=firstCX;cx<=lastCX;cx++) {

                const entry =
                    getChunk(t,cx,cy);

                ctx.drawImage(

                    entry.canvas,

                    cx*CHUNK*RESOLUTION,

                    cy*CHUNK*RESOLUTION

                );

            }

        }

    }

    ctx.restore();

    /* Buildable world boundary */

    this.polygon(

        this.footprint(
            0,0,t.width,t.height
        ),

        null,

        'rgba(255,248,230,.12)',

        1

    );

};

/* ==========================================
   READY
   ========================================== */

console.info(

    'Everhaven — Natural World Renderer V5 ready'

);

})();
