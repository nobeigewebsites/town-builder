/* =========================================
   EVERHAVEN
   NATURAL WORLD RENDERER V4
   ========================================= */

(() => {

'use strict';

const R = TownRenderer.prototype;
const cache = new WeakMap();
const renderers = new Set();

let textureVersion = 0;

const textures = {};

const textureFiles = {
    grass: 'grassTile',
    soil: 'soilTile',
    sand: 'sandTile'
};

for (const [type, name] of Object.entries(textureFiles)) {

    const image = new Image();

    image.onload = () => {

        textures[type] = extractTexture(image);

        textureVersion++;

        for (const renderer of renderers) {
            renderer.invalidate();
        }

    };

    image.onerror = () => {
        console.warn('Terrain texture unavailable:', name);
    };

    image.src = './v2/terrain/' + name + '.webp';

}

function extractTexture(image) {

    const canvas = document.createElement('canvas');

    canvas.width = 64;
    canvas.height = 64;

    const ctx = canvas.getContext('2d');

    const size = Math.min(
        image.naturalWidth,
        image.naturalHeight
    ) * .22;

    ctx.drawImage(
        image,
        (image.naturalWidth - size) / 2,
        (image.naturalHeight - size) / 2,
        size, size,
        0, 0, 64, 64
    );

    return ctx.getImageData(0,0,64,64).data;

}

const COLORS = {
    grass: [146,183,103],
    soil: [165,127,91],
    sand: [229,210,167],
    paving: [205,199,185],
    gravel: [185,179,163]
};

const clamp = n => Math.max(0,Math.min(1,n));
const mix = (a,b,t) => a+(b-a)*t;

function smooth(n) {

    n = clamp(n);

    return n*n*(3-2*n);

}

function hash(x,y) {

    let n = Math.imul(x+173,374761393) ^
            Math.imul(y+491,668265263);

    n = Math.imul(n^(n>>>13),1274126177);

    return ((n^(n>>>16))>>>0)/4294967295;

}

function noise(x,y) {

    const i = Math.floor(x);
    const j = Math.floor(y);

    const u = smooth(x-i);
    const v = smooth(y-j);

    return mix(
        mix(hash(i,j),hash(i+1,j),u),
        mix(hash(i,j+1),hash(i+1,j+1),u),
        v
    );

}

function makeWaterMask(t) {

    const scale = 8;
    const width = t.width * scale;
    const height = t.height * scale;

    let data = new Float32Array(width*height);

    for (let y=0;y<height;y++) {

        for (let x=0;x<width;x++) {

            data[y*width+x] =
                t.getTerrain(
                    Math.floor(x/scale),
                    Math.floor(y/scale)
                ) === 'water' ? 1 : 0;

        }

    }

    for (let pass=0;pass<3;pass++) {

        const h = new Float32Array(data.length);
        const v = new Float32Array(data.length);

        for (let y=0;y<height;y++) {

            for (let x=0;x<width;x++) {

                let total=0;

                for (let k=-2;k<=2;k++) {

                    const nx=Math.max(
                        0,Math.min(width-1,x+k)
                    );

                    total+=data[y*width+nx];

                }

                h[y*width+x]=total/5;

            }

        }

        for (let y=0;y<height;y++) {

            for (let x=0;x<width;x++) {

                let total=0;

                for (let k=-2;k<=2;k++) {

                    const ny=Math.max(
                        0,Math.min(height-1,y+k)
                    );

                    total+=h[ny*width+x];

                }

                v[y*width+x]=total/5;

            }

        }

        data=v;

    }

    return function(x,y) {

        x=Math.max(
            0,Math.min(width-1,x*scale-.5)
        );

        y=Math.max(
            0,Math.min(height-1,y*scale-.5)
        );

        const ix=Math.floor(x);
        const iy=Math.floor(y);

        const nx=Math.min(width-1,ix+1);
        const ny=Math.min(height-1,iy+1);

        return mix(
            mix(
                data[iy*width+ix],
                data[iy*width+nx],
                x-ix
            ),
            mix(
                data[ny*width+ix],
                data[ny*width+nx],
                x-ix
            ),
            y-iy
        );

    };

}

function generate(t,signature) {

    const resolution=Math.max(
        8,
        Math.min(
            24,
            Math.floor(
                1536/Math.max(t.width,t.height)
            )
        )
    );

    const canvas=document.createElement('canvas');

    canvas.width=t.width*resolution;
    canvas.height=t.height*resolution;

    const ctx=canvas.getContext('2d');

    const image=ctx.createImageData(
        canvas.width,canvas.height
    );

    const pixels=image.data;
    const water=makeWaterMask(t);

    for(let py=0;py<canvas.height;py++) {

        for(let px=0;px<canvas.width;px++) {

            const x=(px+.5)/resolution;
            const y=(py+.5)/resolution;

            const surface=t.getTerrain(
                Math.floor(x),
                Math.floor(y)
            );

            const base=COLORS[surface]||COLORS.grass;

            const broad=noise(x*.13,y*.13)-.5;
            const medium=noise(x*1.7,y*1.7)-.5;
            const fine=noise(x*8,y*8)-.5;

            const shade=
                broad*23+
                medium*9+
                fine*7;

            let r=base[0]+shade;
            let g=base[1]+shade;
            let b=base[2]+shade*.65;

            const texture=textures[surface];

            if(texture) {

                const tx=px%64;
                const ty=py%64;

                const ti=(ty*64+tx)*4;

                if(texture[ti+3]>220) {

                    r=mix(r,texture[ti],.24);
                    g=mix(g,texture[ti+1],.24);
                    b=mix(b,texture[ti+2],.24);

                }

            }

            const wet=water(x,y);

            const bank=
                smooth(wet/.28) *
                (1-smooth((wet-.28)/.24));

            r=mix(r,219,bank*.65);
            g=mix(g,205,bank*.65);
            b=mix(b,158,bank*.65);

            const amount=smooth((wet-.36)/.25);

            if(amount>0) {

                const shallow=
                    1-smooth((wet-.48)/.52);

                const ripple=noise(
                    x*4+y*1.2,y*9
                )-.5;

                const reflection=noise(
                    x*.9,y*.9
                )-.5;

                const wr=
                    mix(46,119,shallow)+reflection*9;

                const wg=
                    mix(143,202,shallow)+ripple*9;

                const wb=
                    mix(183,207,shallow)+ripple*9;

                r=mix(r,wr,amount);
                g=mix(g,wg,amount);
                b=mix(b,wb,amount);

            }

            const k=(py*canvas.width+px)*4;

            pixels[k]=r;
            pixels[k+1]=g;
            pixels[k+2]=b;
            pixels[k+3]=255;

        }

    }

    ctx.putImageData(image,0,0);

    const entry={
        canvas,
        resolution,
        signature
    };

    cache.set(t,entry);

    return entry;

}

/* Decorative grass surrounding the town */

const surround=document.createElement('canvas');

surround.width=128;
surround.height=128;

const sc=surround.getContext('2d');

const si=sc.createImageData(128,128);

for(let y=0;y<128;y++) {

    for(let x=0;x<128;x++) {

        const n=
            Math.sin(x*Math.PI/64)*3+
            Math.cos(y*Math.PI/64)*3+
            (hash(x,y)-.5)*5;

        const i=(y*128+x)*4;

        si.data[i]=146+n;
        si.data[i+1]=183+n;
        si.data[i+2]=103+n;
        si.data[i+3]=255;

    }

}

sc.putImageData(si,0,0);

R.drawTerrain=function() {

    renderers.add(this);

    const t=this.world.town;
    const ctx=this.ctx;

    const signature=
        t.width+'x'+t.height+':'+
        textureVersion+':'+
        t.terrain.join(',');

    let entry=cache.get(t);

    if(!entry||entry.signature!==signature) {

        entry=generate(t,signature);

    }

    const origin=this.project(0,0);
    const right=this.project(1,0);
    const down=this.project(0,1);

    const corners=[
        this.inverse(0,0),
        this.inverse(this.width,0),
        this.inverse(0,this.height),
        this.inverse(this.width,this.height)
    ];

    const minX=Math.min(
        ...corners.map(p=>p.x)
    )-3;

    const minY=Math.min(
        ...corners.map(p=>p.y)
    )-3;

    const maxX=Math.max(
        ...corners.map(p=>p.x)
    )+3;

    const maxY=Math.max(
        ...corners.map(p=>p.y)
    )+3;

    ctx.save();

    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';

    ctx.transform(
        (right.x-origin.x)/entry.resolution,
        (right.y-origin.y)/entry.resolution,
        (down.x-origin.x)/entry.resolution,
        (down.y-origin.y)/entry.resolution,
        origin.x,
        origin.y
    );

    const pattern=ctx.createPattern(
        surround,'repeat'
    );

    ctx.fillStyle=pattern||'#92B767';

    ctx.fillRect(
        minX*entry.resolution,
        minY*entry.resolution,
        (maxX-minX)*entry.resolution,
        (maxY-minY)*entry.resolution
    );

    ctx.drawImage(entry.canvas,0,0);

    ctx.restore();

    /* Subtle boundary showing buildable land. */

    this.polygon(
        this.footprint(
            0,0,t.width,t.height
        ),
        null,
        'rgba(255,248,230,.30)',
        1
    );

};

/* Start closer to the town */

const oldSetWorld=R.setWorld;

R.setWorld=function(world) {

    oldSetWorld.call(this,world);

    if(!this.width||!this.height)return;

    const t=world.town;

    const buildings=[
        ...t.buildings.values()
    ];

    let x=t.width/2;
    let y=t.height/2;

    if(buildings.length) {

        x=buildings.reduce(
            (sum,b)=>sum+b.x+b.width/2,0
        )/buildings.length;

        y=buildings.reduce(
            (sum,b)=>sum+b.y+b.height/2,0
        )/buildings.length;

    }

    this.zoom=Math.max(
        this.zoom,
        this.width<650?.85:1.1
    );

    this.ox=this.width/2-
        (x-y)*26*this.zoom;

    this.oy=this.height*.48-
        (x+y)*13*this.zoom;

    this.invalidate();

};

console.info(
    'Everhaven — Natural world renderer V4'
);

})();
