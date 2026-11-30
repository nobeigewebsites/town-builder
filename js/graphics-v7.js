/* ==================================================
   EVERHAVEN
   PHASE 17 — HIGH DEFINITION WORLD GRAPHICS
   VERSION 7.0

   Terrain, coastline, water, infrastructure,
   lighting, shadows and texture filtering.

   Existing saves and simulation remain unchanged.
   ================================================== */

(() => {

'use strict';

if (!window.TownRenderer) {

    console.error('Everhaven HD: renderer unavailable');
    return;

}

const R = TownRenderer.prototype;

const ROOT = './v2/terrain/';

const CHUNK = 16;

const MAX_CACHE = 24;

const textures = new Map();

const worlds = new WeakMap();

const renderers = new Set();

let revision = 0;

/* ==================================================
   01 — GRAPHICS CONFIGURATION
   ================================================== */

const settings = {

    quality: 'high',

    shadows: true,

    textureStrength: 0.22,

    smoothCoasts: true

};

const qualityLevels = {

    standard: {

        overview: 8,
        medium: 24,
        detail: 40

    },

    high: {

        overview: 12,
        medium: 40,
        detail: 64

    },

    ultra: {

        overview: 16,
        medium: 56,
        detail: 96

    }

};

const palette = {

    grass: '#a2c77d',

    meadow: '#b3cf8b',

    woodland: '#91b674',

    dryGrass: '#bac58a',

    soil: '#b49a75',

    sand: '#efdfb7',

    gravel: '#c6bda9',

    paving: '#d0c9b8',

    waterDeep: '#438eb4',

    waterMedium: '#58b1c8',

    waterShallow: '#92d7d0',

    foam: '#edf5e6'

};

/* ==================================================
   02 — ORIGINAL ARTWORK
   ================================================== */

const files = {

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

const missing = [];

function makeCanvas(w,h) {

    const canvas = document.createElement('canvas');

    canvas.width = w;
    canvas.height = h;

    return canvas;

}

function prepareTexture(image) {

    /*
       Preserve the original image dimensions.
       Do not reduce 512px artwork to 256px.
    */

    const w = image.naturalWidth;
    const h = image.naturalHeight;

    const canvas = makeCanvas(w,h);

    const ctx = canvas.getContext('2d');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(image,0,0);

    /*
       Feather opposite edges for repeating textures.
    */

    const pixels = ctx.getImageData(0,0,w,h);

    const data = pixels.data;

    const feather = Math.min(
        24,
        Math.floor(Math.min(w,h)/4)
    );

    function blend(a,b,f) {

        for(let c=0;c<4;c++) {

            const av = data[a+c];
            const bv = data[b+c];

            data[a+c] = av+(bv-av)*f;
            data[b+c] = bv+(av-bv)*f;

        }

    }

    for(let y=0;y<h;y++) {

        for(let x=0;x<feather;x++) {

            blend(
                (y*w+x)*4,
                (y*w+w-1-x)*4,
                .5*(1-x/feather)
            );

        }

    }

    for(let x=0;x<w;x++) {

        for(let y=0;y<feather;y++) {

            blend(
                (y*w+x)*4,
                ((h-1-y)*w+x)*4,
                .5*(1-y/feather)
            );

        }

    }

    ctx.putImageData(pixels,0,0);

    return canvas;

}

function refreshGraphics() {

    revision++;

    for(const renderer of renderers) {

        renderer.invalidate();

    }

}

Promise.all(

    Object.entries(files).map(([name,path]) =>

        new Promise(resolve => {

            const image = new Image();

            image.onload = () => {

                try {

                    textures.set(
                        name,
                        prepareTexture(image)
                    );

                } catch(error) {

                    missing.push(name);

                    console.warn(name,error);

                }

                resolve();

            };

            image.onerror = () => {

                missing.push(name);

                resolve();

            };

            image.src = ROOT+path;

        })

    )

).then(() => {

    refreshGraphics();

    console.info(
        'Everhaven HD textures:',
        textures.size+'/'+Object.keys(files).length
    );

});

/* ==================================================
   03 — NATURAL COLOUR VARIATION
   ================================================== */

function clamp(n,min,max) {

    return Math.max(min,Math.min(max,n));

}

function smooth(n) {

    n = clamp(n,0,1);

    return n*n*(3-2*n);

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

function mix(a,b,t) {

    t = clamp(t,0,1);

    return a.map(
        (v,i)=>Math.round(v+(b[i]-v)*t)
    );

}

function rgb(c) {

    return `rgb(${c[0]},${c[1]},${c[2]})`;

}

function grassColour(x,y) {

    const variation = noise(
        x*.045,
        y*.045
    );

    const detail = noise(
        x*.12+41,
        y*.12+19
    );

    let colour = mix(

        [145,183,112],

        [184,211,143],

        variation

    );

    colour = mix(

        colour,

        [192,207,145],

        detail*.16

    );

    return rgb(colour);

}

/* ==================================================
   04 — WORLD SURFACES
   ================================================== */

function outsideType(t) {

    let wet = 0;
    let count = 0;

    for(let x=0;x<t.width;x++) {

        if(t.getTerrain(x,0)==='water') wet++;

        if(t.getTerrain(x,t.height-1)==='water') wet++;

        count+=2;

    }

    for(let y=0;y<t.height;y++) {

        if(t.getTerrain(0,y)==='water') wet++;

        if(t.getTerrain(t.width-1,y)==='water') wet++;

        count+=2;

    }

    return wet/count>.55 ? 'water' : 'grass';

}

function surface(t,x,y,outside) {

    x = Math.floor(x);
    y = Math.floor(y);

    if(x<0 || y<0 ||
       x>=t.width || y>=t.height) {

        return outside;

    }

    return t.getTerrain(x,y);

}

/* ==================================================
   05 — WATER DEPTH
   ================================================== */

function makeDepthMap(t,outside) {

    const width = t.width;
    const height = t.height;

    const depth = new Float32Array(width*height);

    depth.fill(999);

    for(let y=0;y<height;y++) {

        for(let x=0;x<width;x++) {

            const i = y*width+x;

            if(surface(t,x,y,outside)!=='water') {

                depth[i] = 0;

            } else if(

                surface(t,x-1,y,outside)!=='water' ||

                surface(t,x+1,y,outside)!=='water' ||

                surface(t,x,y-1,outside)!=='water' ||

                surface(t,x,y+1,outside)!=='water'

            ) {

                depth[i] = 1;

            }

        }

    }

    for(let y=0;y<height;y++) {

        for(let x=0;x<width;x++) {

            const i = y*width+x;

            if(x>0) {

                depth[i] = Math.min(
                    depth[i],
                    depth[i-1]+1
                );

            }

            if(y>0) {

                depth[i] = Math.min(
                    depth[i],
                    depth[i-width]+1
                );

            }

        }

    }

    for(let y=height-1;y>=0;y--) {

        for(let x=width-1;x>=0;x--) {

            const i = y*width+x;

            if(x<width-1) {

                depth[i] = Math.min(
                    depth[i],
                    depth[i+1]+1
                );

            }

            if(y<height-1) {

                depth[i] = Math.min(
                    depth[i],
                    depth[i+width]+1
                );

            }

        }

    }

    return depth;

}

function waterColour(depth,x,y) {

    const variation = noise(
        x*.065,
        y*.065
    );

    const t = smooth(depth/9);

    let colour = mix(

        [145,218,205],

        [64,141,180],

        t

    );

    colour = mix(

        colour,

        [92,181,195],

        variation*.13

    );

    return rgb(colour);

}

/* ==================================================
   06 — TEXTURE FILTERING
   ================================================== */

function textureFill(

    ctx,name,x,y,w,h,

    resolution,

    originX=0,

    originY=0,

    alpha=.22,

    repeatTiles=6

) {

    const texture = textures.get(name);

    if(!texture || alpha<=0) return;

    const pattern = ctx.createPattern(
        texture,'repeat'
    );

    if(!pattern) return;

    const matrix = new DOMMatrix();

    matrix.translateSelf(

        -originX*resolution,

        -originY*resolution

    );

    matrix.scaleSelf(

        resolution*repeatTiles/texture.width,

        resolution*repeatTiles/texture.height

    );

    pattern.setTransform(matrix);

    ctx.save();

    ctx.globalAlpha = alpha;

    ctx.fillStyle = pattern;

    ctx.fillRect(x,y,w,h);

    ctx.restore();

}

/* ==================================================
   07 — MATERIAL APPEARANCE
   ================================================== */

function paintTile(

    ctx,t,entry,

    wx,wy,

    px,py,

    resolution,

    originX,originY

) {

    const type = surface(
        t,wx,wy,entry.outside
    );

    const s = resolution;

    let colour;
    let texture;
    let strength = settings.textureStrength;

    let repeat = 6;

    switch(type) {

        case 'water': {

            const depth =

                wx>=0 && wy>=0 &&
                wx<t.width && wy<t.height

                ? entry.depth[wy*t.width+wx]

                : 20;

            colour = waterColour(depth,wx,wy);

            texture = depth<3

                ? 'waterShallow'

                : depth<7

                    ? 'waterStandard'

                    : 'waterDeep';

            strength *= .48;

            repeat = 12;

            break;

        }

        case 'sand':

            colour = palette.sand;

            texture = 'sandBeach';

            strength *= .65;

            break;

        case 'soil':

            colour = palette.soil;

            texture = 'soilFertile';

            break;

        case 'gravel':

            colour = palette.gravel;

            texture = 'gravelPath';

            break;

        case 'paving':

            colour = palette.paving;

            texture = 'pavingFlagstone';

            break;

        default:

            colour = grassColour(wx,wy);

            texture = 'grassLush';

            strength *= .72;

            repeat = 7;

            break;

    }

    ctx.fillStyle = colour;

    ctx.fillRect(px,py,s,s);

    textureFill(

        ctx,texture,

        px,py,s,s,

        resolution,

        originX,originY,

        strength,repeat

    );

    if(type==='grass') {

        const meadow = noise(

            wx*.085+15,

            wy*.085+32

        );

        textureFill(

            ctx,'grassMeadow',

            px,py,s,s,

            resolution,

            originX,originY,

            smooth(meadow)*.10,

            9

        );

    }

}

/* ==================================================
   08 — SOFT MATERIAL TRANSITIONS
   ================================================== */

function paintTransitions(

    ctx,t,entry,

    wx,wy,

    px,py,s

) {

    if(!settings.smoothCoasts) return;

    const type = surface(

        t,wx,wy,entry.outside

    );

    const neighbours = [

        [-1,0,px,py,px+s*.72,py],

        [1,0,px+s,py,px+s*.28,py],

        [0,-1,px,py,px,py+s*.72],

        [0,1,px,py+s,px,py+s*.28]

    ];

    for(const [dx,dy,x1,y1,x2,y2] of neighbours) {

        const other = surface(

            t,wx+dx,wy+dy,entry.outside

        );

        if(type===other) continue;

        let stops = null;

        if(type==='water' && other!=='water') {

            stops = [

                'rgba(240,244,219,.80)',

                'rgba(169,225,209,.48)',

                'rgba(145,218,205,0)'

            ];

        }

        if(type==='sand' && other==='grass') {

            stops = [

                'rgba(166,196,123,.70)',

                'rgba(194,207,148,.30)',

                'rgba(239,223,183,0)'

            ];

        }

        if(type==='grass' && other==='sand') {

            stops = [

                'rgba(239,223,183,.35)',

                'rgba(220,216,163,.12)',

                'rgba(239,223,183,0)'

            ];

        }

        if(!stops) continue;

        const gradient = ctx.createLinearGradient(

            x1,y1,x2,y2

        );

        gradient.addColorStop(0,stops[0]);

        gradient.addColorStop(.35,stops[1]);

        gradient.addColorStop(1,stops[2]);

        ctx.fillStyle = gradient;

        ctx.fillRect(px,py,s,s);

    }

}

/* ==================================================
   09 — TERRAIN REGION CACHE
   ================================================== */

function buildRegion(

    t,entry,

    startX,startY,

    width,height,

    resolution

) {

    const canvas = makeCanvas(

        width*resolution,

        height*resolution

    );

    const ctx = canvas.getContext('2d');

    ctx.imageSmoothingEnabled = true;

    ctx.imageSmoothingQuality = 'high';

    for(let y=0;y<height;y++) {

        for(let x=0;x<width;x++) {

            paintTile(

                ctx,t,entry,

                startX+x,

                startY+y,

                x*resolution,

                y*resolution,

                resolution,

                startX,startY

            );

        }

    }

    for(let y=0;y<height;y++) {

        for(let x=0;x<width;x++) {

            paintTransitions(

                ctx,t,entry,

                startX+x,

                startY+y,

                x*resolution,

                y*resolution,

                resolution

            );

        }

    }

    return canvas;

}

function getWorldCache(t) {

    const signature = t.terrain.join(',');

    let entry = worlds.get(t);

    if(

        !entry ||

        entry.revision!==revision ||

        entry.signature!==signature

    ) {

        const outside = outsideType(t);

        entry = {

            revision,

            signature,

            outside,

            depth:makeDepthMap(t,outside),

            overview:null,

            chunks:new Map()

        };

        worlds.set(t,entry);

    }

    return entry;

}

function getOverview(t,entry,resolution) {

    /*
       Limit overview canvas size on large maps.
    */

    resolution = Math.min(

        resolution,

        Math.max(

            1,

            Math.floor(

                2048/Math.max(t.width,t.height)

            )

        )

    );

    if(

        !entry.overview ||

        entry.overview.resolution!==resolution

    ) {

        entry.overview = {

            resolution,

            canvas:buildRegion(

                t,entry,

                0,0,

                t.width,t.height,

                resolution

            )

        };

    }

    return entry.overview.canvas;

}

function getChunk(t,entry,cx,cy,resolution) {

    const key = `${cx}:${cy}:${resolution}`;

    let canvas = entry.chunks.get(key);

    if(!canvas) {

        const x = cx*CHUNK;

        const y = cy*CHUNK;

        canvas = buildRegion(

            t,entry,

            x,y,

            Math.min(CHUNK,t.width-x),

            Math.min(CHUNK,t.height-y),

            resolution

        );

    }

    entry.chunks.delete(key);

    entry.chunks.set(key,canvas);

    while(entry.chunks.size>MAX_CACHE) {

        entry.chunks.delete(

            entry.chunks.keys().next().value

        );

    }

    return canvas;

}

/* ==================================================
   10 — HIGH DEFINITION TERRAIN
   ================================================== */

R.drawTerrain = function() {

    if(!this.world?.town) return;

    renderers.add(this);

    const t = this.world.town;

    const ctx = this.ctx;

    const entry = getWorldCache(t);

    const quality = qualityLevels[settings.quality];

    const corners = [

        this.inverse(0,0),

        this.inverse(this.width,0),

        this.inverse(0,this.height),

        this.inverse(this.width,this.height)

    ];

    const minX = Math.min(

        ...corners.map(p=>p.x)

    )-3;

    const minY = Math.min(

        ...corners.map(p=>p.y)

    )-3;

    const maxX = Math.max(

        ...corners.map(p=>p.x)

    )+3;

    const maxY = Math.max(

        ...corners.map(p=>p.y)

    )+3;

    const origin = this.project(0,0);

    const right = this.project(1,0);

    const down = this.project(0,1);

    ctx.save();

    ctx.imageSmoothingEnabled = true;

    ctx.imageSmoothingQuality = 'high';

    /*
       Render in world coordinates.
       The underlying isometric geometry is unchanged.
    */

    ctx.transform(

        right.x-origin.x,

        right.y-origin.y,

        down.x-origin.x,

        down.y-origin.y,

        origin.x,

        origin.y

    );

    /* Continuous surroundings */

    ctx.fillStyle = entry.outside==='water'

        ? palette.waterDeep

        : palette.grass;

    ctx.fillRect(

        minX,minY,

        maxX-minX,

        maxY-minY

    );

    textureFill(

        ctx,

        entry.outside==='water'

            ? 'waterDeep'

            : 'grassLush',

        minX,minY,

        maxX-minX,

        maxY-minY,

        1,0,0,.08,12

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

        Math.max(0,lastCX-firstCX+1)*

        Math.max(0,lastCY-firstCY+1);

    if(this.zoom<.48 || visible>12) {

        const overview = getOverview(

            t,entry,quality.overview

        );

        ctx.drawImage(

            overview,

            0,0,t.width,t.height

        );

    } else {

        const resolution = this.zoom>1.25

            ? quality.detail

            : quality.medium;

        for(let cy=firstCY;cy<=lastCY;cy++) {

            for(let cx=firstCX;cx<=lastCX;cx++) {

                const chunk = getChunk(

                    t,entry,cx,cy,resolution

                );

                const x = cx*CHUNK;

                const y = cy*CHUNK;

                ctx.drawImage(

                    chunk,

                    x,y,

                    Math.min(CHUNK,t.width-x),

                    Math.min(CHUNK,t.height-y)

                );

            }

        }

    }

    ctx.restore();

};

/* ==================================================
   11 — INFRASTRUCTURE MATERIALS
   ================================================== */

function routeStyle(id,data) {

    const name = (

        id+' '+

        (data.name||'')+' '+

        (data.category||'')

    ).toLowerCase();

    if(data.family==='rail' ||

       /railway|rail track|tram|subway/.test(name)) {

        return {

            kind:'rail',

            width:.72,

            edge:'#b3aa97',

            surface:'#827e75'

        };

    }

    if(/canal|waterway/.test(name)) {

        return {

            kind:'water',

            width:.90,

            edge:'#c7c0a5',

            surface:'#78c5d0'

        };

    }

    if(/runway|taxiway/.test(name)) {

        return {

            kind:'runway',

            width:.98,

            edge:'#b8b8ac',

            surface:'#777d80'

        };

    }

    if(/cycle|bike/.test(name)) {

        return {

            kind:'path',

            width:.43,

            edge:'#d2c5ac',

            surface:'#a5b69c'

        };

    }

    if(/boardwalk/.test(name)) {

        return {

            kind:'path',

            width:.52,

            edge:'#a58b69',

            surface:'#c2a47d'

        };

    }

    if(/path|pavement|footway|walkway/.test(name)) {

        return {

            kind:'path',

            width:.48,

            edge:'#d2c5aa',

            surface:/brick/.test(name)

                ? '#c99880'

                : '#ded3bc'

        };

    }

    if(/dirt|country|gravel/.test(name)) {

        return {

            kind:'road',

            width:.72,

            edge:'#b9bf96',

            surface:'#c5b493',

            markings:false

        };

    }

    if(/cobble/.test(name)) {

        return {

            kind:'road',

            width:.78,

            edge:'#d5cbb7',

            surface:'#aaa89e',

            markings:false

        };

    }

    if(data.family==='road' || /road|street|avenue/.test(name)) {

        return {

            kind:'road',

            width:.84,

            edge:'#d9d4c5',

            surface:'#858c8c',

            markings:true

        };

    }

    return {

        kind:'other',

        width:clamp(data.width||.5,.25,.95),

        edge:'#c5c2ad',

        surface:data.color||'#aaa99e'

    };

}

/* ==================================================
   12 — CONNECTED ROUTE GEOMETRY
   ================================================== */

const directions = [

    [0,-1,1],

    [1,0,2],

    [0,1,4],

    [-1,0,8]

];

function routePath(ctx,route,width,colour) {

    ctx.lineCap = 'round';

    ctx.lineJoin = 'round';

    ctx.lineWidth = width;

    ctx.strokeStyle = colour;

    ctx.fillStyle = colour;

    ctx.beginPath();

    ctx.arc(

        route.x,

        route.y,

        width/2,

        0,Math.PI*2

    );

    ctx.fill();

    for(const [dx,dy,bit] of directions) {

        if(!(route.mask&bit)) continue;

        ctx.beginPath();

        ctx.moveTo(route.x,route.y);

        ctx.lineTo(

            route.x+dx*.51,

            route.y+dy*.51

        );

        ctx.stroke();

    }

}

/* ==================================================
   13 — MODERN ROAD AND RAIL RENDERING
   ================================================== */

R.drawTransport = function() {

    const w = this.world;

    if(!w?.transport) return;

    const layer = this.overlay==='subway'

        ? 'underground'

        : 'surface';

    const routes = [];

    for(const [key,id] of w.transport.layers[layer]) {

        const x = key%w.town.width;

        const y = Math.floor(key/w.town.width);

        const data = TownTransportTypes[id];

        if(!data) continue;

        const point = this.project(x+.5,y+.5);

        if(!this.visible(point,80)) continue;

        routes.push({

            x:x+.5,

            y:y+.5,

            mask:w.transport.mask(x,y,layer),

            style:routeStyle(id,data)

        });

    }

    if(!routes.length) return;

    const ctx = this.ctx;

    const origin = this.project(0,0);

    const right = this.project(1,0);

    const down = this.project(0,1);

    ctx.save();

    ctx.transform(

        right.x-origin.x,

        right.y-origin.y,

        down.x-origin.x,

        down.y-origin.y,

        origin.x,

        origin.y

    );

    /* Pass 1 — soft route edges */

    for(const route of routes) {

        routePath(

            ctx,route,

            route.style.width+.12,

            'rgba(82,103,69,.20)'

        );

    }

    /* Pass 2 — pavement and verges */

    for(const route of routes) {

        routePath(

            ctx,route,

            route.style.width,

            route.style.edge

        );

    }

    /* Pass 3 — main route surface */

    for(const route of routes) {

        routePath(

            ctx,route,

            route.style.width*.76,

            route.style.surface

        );

    }

    /* Pass 4 — road markings and railway details */

    if(this.zoom>.30) {

        for(const route of routes) {

            const style = route.style;

            if(style.markings || style.kind==='runway') {

                const connections = directions.filter(

                    d=>route.mask&d[2]

                );

                if(connections.length>2) continue;

                ctx.strokeStyle = '#f3edda';

                ctx.lineWidth = .027;

                ctx.lineCap = 'butt';

                ctx.setLineDash([.14,.14]);

                for(const [dx,dy] of connections) {

                    ctx.beginPath();

                    ctx.moveTo(route.x,route.y);

                    ctx.lineTo(

                        route.x+dx*.50,

                        route.y+dy*.50

                    );

                    ctx.stroke();

                }

                ctx.setLineDash([]);

            }

            if(style.kind==='rail') {

                for(const [dx,dy,bit] of directions) {

                    if(!(route.mask&bit)) continue;

                    const nx = -dy;

                    const ny = dx;

                    /* Wooden sleepers */

                    ctx.strokeStyle = '#a38b70';

                    ctx.lineWidth = .075;

                    for(let d=.08;d<.51;d+=.16) {

                        const x = route.x+dx*d;

                        const y = route.y+dy*d;

                        ctx.beginPath();

                        ctx.moveTo(

                            x+nx*.22,

                            y+ny*.22

                        );

                        ctx.lineTo(

                            x-nx*.22,

                            y-ny*.22

                        );

                        ctx.stroke();

                    }

                    /* Twin steel rails */

                    ctx.strokeStyle = '#d6d8d3';

                    ctx.lineWidth = .045;

                    for(const side of [-1,1]) {

                        ctx.beginPath();

                        ctx.moveTo(

                            route.x+nx*.15*side,

                            route.y+ny*.15*side

                        );

                        ctx.lineTo(

                            route.x+dx*.51+nx*.15*side,

                            route.y+dy*.51+ny*.15*side

                        );

                        ctx.stroke();

                    }

                }

            }

        }

    }

    ctx.restore();

};

/* ==================================================
   14 — BUILDING CONTACT SHADOWS
   ================================================== */

const previousBuilding = R.drawBuilding;

R.drawBuilding = function(b) {

    if(settings.shadows && this.zoom>.18) {

        const centre = this.project(

            b.x+b.width/2,

            b.y+b.height/2

        );

        if(this.visible(centre,220)) {

            const data =

                window.TownDescribeBuilding?.(b.type);

            const fence = data?.fence;

            const field = data?.kind==='field';

            if(!fence && !field) {

                const ctx = this.ctx;

                const rx = Math.max(

                    2,

                    (b.width+b.height)*12*this.zoom

                );

                const ry = Math.max(

                    1,

                    (b.width+b.height)*5*this.zoom

                );

                ctx.save();

                ctx.translate(

                    centre.x+3*this.zoom,

                    centre.y+3*this.zoom

                );

                ctx.scale(rx,ry);

                const shadow = ctx.createRadialGradient(

                    0,0,.05,

                    0,0,1

                );

                shadow.addColorStop(

                    0,'rgba(53,70,39,.26)'

                );

                shadow.addColorStop(

                    .65,'rgba(53,70,39,.12)'

                );

                shadow.addColorStop(

                    1,'rgba(53,70,39,0)'

                );

                ctx.fillStyle = shadow;

                ctx.beginPath();

                ctx.arc(0,0,1,0,Math.PI*2);

                ctx.fill();

                ctx.restore();

            }

        }

    }

    return previousBuilding.call(this,b);

};

/* ==================================================
   15 — CANVAS QUALITY
   ================================================== */

const previousDraw = R.draw;

R.draw = function(...args) {

    this.ctx.imageSmoothingEnabled = true;

    this.ctx.imageSmoothingQuality = 'high';

    return previousDraw.apply(this,args);

};

/* ==================================================
   16 — PUBLIC GRAPHICS SETTINGS
   ================================================== */

window.EverhavenGraphics = {

    version:'7.0.0',

    setQuality(quality) {

        if(!qualityLevels[quality]) {

            console.warn(

                'Choose standard, high or ultra'

            );

            return false;

        }

        settings.quality = quality;

        refreshGraphics();

        return true;

    },

    setTextureStrength(value) {

        settings.textureStrength = clamp(

            Number(value)||0,

            0,1

        );

        refreshGraphics();

    },

    setShadows(enabled) {

        settings.shadows = Boolean(enabled);

        refreshGraphics();

    },

    status() {

        return {

            version:'7.0.0',

            quality:settings.quality,

            shadows:settings.shadows,

            textureStrength:settings.textureStrength,

            texturesLoaded:textures.size,

            texturesExpected:Object.keys(files).length,

            missing:[...missing]

        };

    }

};

console.info(

    'Everhaven — HD World Graphics V7 ready'

);

})();
