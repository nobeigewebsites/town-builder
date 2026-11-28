
/* TOWN BUILDER V1.0
   CONTINUOUS NATURAL TERRAIN
   PHASE 14B */

(() => {
'use strict';

const cache=new WeakMap();

const colors={
 grass:[125,157,85],
 soil:[151,117,78],
 sand:[211,193,148],
 paving:[170,171,160],
 gravel:[157,151,138],
 water:[63,124,145]
};

const mix=(a,b,t)=>a+(b-a)*t;

const clamp=n=>Math.max(0,Math.min(1,n));

const smooth=n=>{
 n=clamp(n);
 return n*n*(3-2*n);
};

// ==========================================
// NATURAL PROCEDURAL TEXTURES
// ==========================================

function hash(x,y){

 let n=
  Math.imul(x+173,374761393)^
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
// GENERATE CONTINUOUS LANDSCAPE
// ==========================================

function makeGround(t,signature){

 const resolution=Math.max(
  4,Math.min(
   16,
   Math.floor(
    2048/Math.max(t.width,t.height)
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

 const wet=(x,y)=>
  t.inside(x,y)&&
  t.getTerrain(x,y)==='water';

 for(let ty=0;ty<t.height;ty++){

  for(let tx=0;tx<t.width;tx++){

   const surface=t.getTerrain(tx,ty);

   const water=surface==='water';

   const base=colors[surface]||colors.grass;

   const edges=[
    wet(tx-1,ty)!==water,
    wet(tx+1,ty)!==water,
    wet(tx,ty-1)!==water,
    wet(tx,ty+1)!==water
   ];

   for(let py=0;py<resolution;py++){

    for(let px=0;px<resolution;px++){

     const u=(px+.5)/resolution;
     const v=(py+.5)/resolution;

     const x=tx+u;
     const y=ty+v;

     // Broad landscape colour variation.

     const broad=noise(
      x*.17,y*.17
     )-.5;

     // Smaller natural texture variation.

     const fine=noise(
      x*1.35,y*1.35
     )-.5;

     const grain=hash(
      tx*resolution+px,
      ty*resolution+py
     )-.5;

     // Distance from the shoreline.

     let distance=1;

     if(edges[0])
      distance=Math.min(distance,u);

     if(edges[1])
      distance=Math.min(distance,1-u);

     if(edges[2])
      distance=Math.min(distance,v);

     if(edges[3])
      distance=Math.min(distance,1-v);

     let r=base[0];
     let g=base[1];
     let b=base[2];

     // =================================
     // NATURAL WATER & SHALLOW EDGES
     // =================================

     if(water){

      const shallow=
       1-smooth(distance/.42);

      const wave=Math.sin(
       x*4+y*2+
       noise(x*.5,y*.5)*4
      );

      r=mix(r,126,shallow)+
       broad*17+wave*2;

      g=mix(g,171,shallow)+
       broad*20+wave*3;

      b=mix(b,163,shallow)+
       broad*15+wave*3;

     }else{

      // ===============================
      // NATURAL GRASS AND LAND SURFACES
      // ===============================

      const shade=
       broad*44+
       fine*18+
       grain*12;

      r+=shade;
      g+=shade;
      b+=shade*.75;

      // Subtle riverbank colour.

      if(
       surface==='grass'||
       surface==='soil'
      ){

       const bank=
        (1-smooth(distance/.16))*.55;

       r=mix(r,165,bank);
       g=mix(g,151,bank);
       b=mix(b,107,bank);

      }

     }

     const k=(
      (ty*resolution+py)*canvas.width+
      tx*resolution+px
     )*4;

     pixels[k]=r;
     pixels[k+1]=g;
     pixels[k+2]=b;
     pixels[k+3]=255;

    }

   }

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

// ==========================================
// ISOMETRIC LANDSCAPE RENDERING
// ==========================================

TownRenderer.prototype.drawTerrain=function(){

 const t=this.world.town;
 const ctx=this.ctx;

 const signature=
  t.width+'x'+t.height+':'+
  t.terrain.join(',');

 let entry=cache.get(t);

 // Only regenerate when terrain changes.

 if(!entry||entry.signature!==signature){

  entry=makeGround(t,signature);

 }

 const {canvas,resolution}=entry;

 const origin=this.project(0,0);
 const right=this.project(1,0);
 const down=this.project(0,1);

 ctx.save();

 // Softer background surrounding the map.

 ctx.fillStyle='#61765a';

 ctx.fillRect(
  0,0,this.width,this.height
 );

 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';

 // Project the continuous texture
 // into the existing isometric world.

 ctx.transform(
  (right.x-origin.x)/resolution,
  (right.y-origin.y)/resolution,
  (down.x-origin.x)/resolution,
  (down.y-origin.y)/resolution,
  origin.x,
  origin.y
 );

 ctx.drawImage(canvas,0,0);

 ctx.restore();

};

console.info(
 'Natural continuous terrain enabled'
);

})();
