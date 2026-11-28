
/* TOWN BUILDER V1.0
   NATURAL LANDSCAPE — VERSION 3 */

(() => {
'use strict';

const cache = new WeakMap();

const COLORS = {
 grass: [112,145,78],
 soil: [143,112,77],
 sand: [211,194,151],
 paving: [166,168,157],
 gravel: [151,147,135]
};

const clamp = n => Math.max(0,Math.min(1,n));
const mix = (a,b,t) => a+(b-a)*t;

function smooth(n){
 n=clamp(n);
 return n*n*(3-2*n);
}

function hash(x,y){
 let n=Math.imul(x+173,374761393)^
       Math.imul(y+491,668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}

function noise(x,y){
 const i=Math.floor(x);
 const j=Math.floor(y);
 const u=smooth(x-i);
 const v=smooth(y-j);

 return mix(
  mix(hash(i,j),hash(i+1,j),u),
  mix(hash(i,j+1),hash(i+1,j+1),u),
  v
 );
}

// ==========================================
// SMOOTH WATER BOUNDARIES
// ==========================================

function waterMask(t){

 const scale=8;
 const width=t.width*scale;
 const height=t.height*scale;

 let data=new Float32Array(width*height);

 for(let y=0;y<height;y++){
  for(let x=0;x<width;x++){

   data[y*width+x]=t.getTerrain(
    Math.floor(x/scale),
    Math.floor(y/scale)
   )==='water'?1:0;

  }
 }

 // Round off sharp corners without changing
 // the underlying gameplay terrain.

 for(let pass=0;pass<2;pass++){

  const horizontal=new Float32Array(data.length);
  const vertical=new Float32Array(data.length);

  for(let y=0;y<height;y++){
   for(let x=0;x<width;x++){

    let total=0;

    for(let k=-2;k<=2;k++){

     const nx=Math.max(
      0,Math.min(width-1,x+k)
     );

     total+=data[y*width+nx];

    }

    horizontal[y*width+x]=total/5;

   }
  }

  for(let y=0;y<height;y++){
   for(let x=0;x<width;x++){

    let total=0;

    for(let k=-2;k<=2;k++){

     const ny=Math.max(
      0,Math.min(height-1,y+k)
     );

     total+=horizontal[ny*width+x];

    }

    vertical[y*width+x]=total/5;

   }
  }

  data=vertical;

 }

 function sample(x,y){

  x=Math.max(0,Math.min(width-1,x*scale-.5));
  y=Math.max(0,Math.min(height-1,y*scale-.5));

  const ix=Math.floor(x);
  const iy=Math.floor(y);

  const nx=Math.min(width-1,ix+1);
  const ny=Math.min(height-1,iy+1);

  return mix(
   mix(data[iy*width+ix],
       data[iy*width+nx],x-ix),
   mix(data[ny*width+ix],
       data[ny*width+nx],x-ix),
   y-iy
  );

 }

 return sample;

}

// ==========================================
// GENERATE DETAILED LANDSCAPE
// ==========================================

function generate(t,signature){

 const resolution=Math.max(
  4,Math.min(
   24,Math.floor(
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
 const water=waterMask(t);

 for(let py=0;py<canvas.height;py++){

  for(let px=0;px<canvas.width;px++){

   const x=(px+.5)/resolution;
   const y=(py+.5)/resolution;

   const surface=t.getTerrain(
    Math.floor(x),Math.floor(y)
   );

   const base=COLORS[surface]||COLORS.grass;

   const broad=noise(x*.18,y*.18)-.5;
   const medium=noise(x*2.4,y*2.4)-.5;
   const detail=noise(x*9,y*9)-.5;
   const grain=hash(px,py)-.5;

   const shade=
    broad*18+
    medium*13+
    detail*19+
    grain*18;

   let r=base[0]+shade;
   let g=base[1]+shade;
   let b=base[2]+shade*.7;

   // Fine natural grass colour variation.

   if(surface==='grass'){

    const vegetation=noise(x*5,y*5);

    r+=(vegetation-.5)*12;
    g+=(vegetation-.5)*10;
    b+=(vegetation-.5)*5;

    if(hash(px+729,py+317)>.975){

     r+=18;
     g+=14;
     b+=5;

    }

   }

   const wet=water(x,y);

   // Thin natural riverbank transition.

   const bank=
    smooth(wet/.35)*
    (1-smooth((wet-.35)/.2));

   r=mix(r,156,bank*.55);
   g=mix(g,151,bank*.55);
   b=mix(b,106,bank*.55);

   // Continuous water surface with depth.

   const amount=smooth((wet-.42)/.16);

   if(amount>0){

    const shallow=
     1-smooth((wet-.5)/.48);

    const reflection=noise(
     x*1.3,y*1.3
    )-.5;

    const ripple=noise(
     x*7+y*1.8,y*12
    )-.5;

    const wr=mix(45,105,shallow)+
     reflection*10+ripple*4;

    const wg=mix(103,151,shallow)+
     reflection*13+ripple*6;

    const wb=mix(119,145,shallow)+
     reflection*12+ripple*7;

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
  canvas,resolution,signature
 };

 cache.set(t,entry);

 return entry;

}

// ==========================================
// RENDER NATURAL ISOMETRIC TERRAIN
// ==========================================

TownRenderer.prototype.drawTerrain=function(){

 const t=this.world.town;
 const ctx=this.ctx;

 const signature=
  t.width+'x'+t.height+':'+
  t.terrain.join(',');

 let entry=cache.get(t);

 if(!entry||entry.signature!==signature){

  entry=generate(t,signature);

 }

 const origin=this.project(0,0);
 const right=this.project(1,0);
 const down=this.project(0,1);

 ctx.save();

 ctx.fillStyle='#566b52';

 ctx.fillRect(
  0,0,this.width,this.height
 );

 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';

 ctx.transform(
  (right.x-origin.x)/entry.resolution,
  (right.y-origin.y)/entry.resolution,
  (down.x-origin.x)/entry.resolution,
  (down.y-origin.y)/entry.resolution,
  origin.x,origin.y
 );

 ctx.drawImage(entry.canvas,0,0);

 ctx.restore();

};

console.info(
 'Town Builder — Natural terrain V3 enabled'
);

})();
