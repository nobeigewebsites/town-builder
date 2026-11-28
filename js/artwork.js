
/* TOWN BUILDER V1.0
   HIGH RESOLUTION ARTWORK ENGINE
   PHASE 14A */

(() => {
'use strict';

// ==========================================
// 01 — BUILDING ARTWORK MAPPINGS
// Atlas name and zero-based cell index.
// ==========================================

const MAPPING={

 // Housing
 econCottage:['town-buildings',0],
 econFamilyHome:['housing',1],
 econApartments:['town-buildings',7],
 econManor:['housing',3],

 // Shops and commercial buildings
 econGrocer:['town-buildings',11],
 econClothingShop:['shops',7],
 econFurnitureShop:['shops-missing-01',7],
 econBookshop:['shops',3],
 econElectronicsShop:['shops',8],
 econCafe:['town-buildings',10],
 econRestaurant:['shops',10],
 econHotel:['shops-missing-01',2],

 // Public services
 econCouncil:['civic',1],
 econSchool:['civic',0],
 econClinic:['civic',4],
 econPolice:['civic',6],
 econFire:['civic',8],

 // Education and healthcare
 simMuseum:['civic',10],
 simLibrary:['civic',11],
 simHospital:['civic',3],
 simUniversity:['civic',14],

 // Utilities
 econSolar:['industry',9],
 econWater:['industry',11],
 econSewage:['industry',12],
 econLandfill:['industry',14],

 // Agriculture and storage
 greenhouse:['agriculture',9],
 farmBarn:['agriculture',10],
 farmWarehouse:['industry',7],

 // Manufacturing
 industryMill:['industry',2],
 industryBakery:['town-buildings',8],
 industryDairy:['industry',3],
 industrySawmill:['industry',1],

 // Trees
 land_oak:['nature',0],
 land_pine:['nature',1],
 land_cherry:['nature',2],
 land_maple:['nature',3],
 land_palm:['nature',4],
 land_willow:['nature',5],
 land_birch:['nature',6],

 // Gardens
 land_rose:['nature',8],
 land_flowerBed:['nature',8],
 land_wildflowers:['nature',15],
 land_fountain:['nature',10],

 // Decorations
 land_bench:['decoration',6],
 land_lamp:['decoration',7],
 land_pergola:['decoration',9]

};

// ==========================================
// 02 — AGRICULTURAL ARTWORK
// ==========================================

const CROPS={
 wheat:['agriculture',0],
 corn:['agriculture',1],
 lavender:['agriculture',2],
 sunflower:['agriculture',3],
 pumpkin:['agriculture',4],
 strawberry:['agriculture',5],
 olive:['agriculture',6],
 grape:['agriculture',7],
 apple:['agriculture',8]
};

// ==========================================
// 03 — TEXTURED TERRAIN
// ==========================================

const GROUND={
 grass:[0,0,0,1],
 sand:[3,3,3,3],
 water:[4,4,5,5],
 soil:[12,12,12,12],
 paving:[13,13,13,13]
};

const COLORS={
 grass:'#91b775',
 sand:'#dac89d',
 water:'#72afc3',
 soil:'#a88860',
 paving:'#b4b5ac',
 gravel:'#aaa99b'
};

// ==========================================
// 04 — ARTWORK CACHE
// ==========================================

const sheets=new Map();
const textures=new Map();
const renderers=new Set();

function redraw(){

 for(const renderer of renderers)
  renderer.invalidate();

}

function loadSheet(name){

 if(sheets.has(name))
  return sheets.get(name);

 const entry={
  status:'loading',
  image:null,
  cells:[],
  callbacks:[]
 };

 sheets.set(name,entry);

 const image=new Image();

 image.onload=()=>{

  try{

   const width=image.naturalWidth;
   const height=image.naturalHeight;

   if(
    width<4||height<4||
    width%4!==0||height%4!==0
   )throw Error('Invalid atlas dimensions');

   // Preserve original artwork resolution.

   const canvas=document.createElement('canvas');

   canvas.width=width;
   canvas.height=height;

   const ctx=canvas.getContext('2d',{
    willReadFrequently:true
   });

   ctx.drawImage(image,0,0);

   const rgba=ctx.getImageData(
    0,0,width,height
   ).data;

   const cw=width/4;
   const ch=height/4;

   // Find visible artwork boundaries
   // inside each of the sixteen cells.

   for(let i=0;i<16;i++){

    const ox=i%4*cw;
    const oy=Math.floor(i/4)*ch;

    let left=cw,top=ch;
    let right=-1,bottom=-1;

    for(let y=0;y<ch;y++){

     for(let x=0;x<cw;x++){

      const offset=(
       (oy+y)*width+ox+x
      )*4+3;

      if(rgba[offset]<=32)continue;

      left=Math.min(left,x);
      right=Math.max(right,x);
      top=Math.min(top,y);
      bottom=Math.max(bottom,y);

     }

    }

    entry.cells[i]=right<left?null:{
     image,
     x:ox+left,
     y:oy+top,
     w:right-left+1,
     h:bottom-top+1
    };

   }

   entry.image=image;
   entry.status='ready';

   console.info(
    'Artwork loaded:',name,
    width+'×'+height
   );

  }catch(error){

   entry.status='failed';

   console.warn(
    'Artwork unavailable:',name,error
   );

  }

  textures.clear();

  for(const callback of entry.callbacks)
   callback();

  entry.callbacks=[];

  redraw();

 };

 image.onerror=()=>{

  entry.status='failed';

  for(const callback of entry.callbacks)
   callback();

  entry.callbacks=[];

  console.warn('Could not load artwork:',name);

  redraw();

 };

 image.src=TownAssets.url(name);

 return entry;

}

function getArt(mapping){

 if(!mapping)return null;

 const [name,index]=mapping;

 const pack=loadSheet(name);

 return pack.status==='ready'
  ?pack.cells[index]||null
  :null;

}

// ==========================================
// 05 — TERRAIN TEXTURE GENERATION
// ==========================================

function texture(surface,variant){

 const key=surface+':'+variant;

 if(textures.has(key))
  return textures.get(key);

 const list=GROUND[surface];

 const art=list
  ?getArt(['terrain',list[variant]])
  :null;

 if(list&&!art)return null;

 // Cache a diamond-shaped ground tile.
 // Only sample the upper surface of the atlas.

 const canvas=document.createElement('canvas');

 canvas.width=208;
 canvas.height=104;

 const ctx=canvas.getContext('2d');

 ctx.beginPath();
 ctx.moveTo(104,0);
 ctx.lineTo(208,52);
 ctx.lineTo(104,104);
 ctx.lineTo(0,52);
 ctx.closePath();
 ctx.clip();

 ctx.fillStyle=COLORS[surface]||COLORS.grass;
 ctx.fillRect(0,0,208,104);

 if(art){

  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';

  ctx.globalAlpha=.92;

  ctx.drawImage(
   art.image,
   art.x+art.w*.31,
   art.y+art.h*.28,
   art.w*.38,
   art.h*.23,
   0,0,208,104
  );

  ctx.globalAlpha=1;

 }

 // Small tonal differences between tiles.

 ctx.fillStyle=variant===0
  ?'rgba(0,0,0,.035)'
  :variant===3
   ?'rgba(255,255,230,.035)'
   :'rgba(0,0,0,0)';

 ctx.fillRect(0,0,208,104);

 textures.set(key,canvas);

 return canvas;

}

// ==========================================
// 06 — BUILDING SPRITE DRAWING
// ==========================================

function sprite(renderer,art,b,opacity=1){

 const ctx=renderer.ctx;

 const centre=renderer.project(
  b.x+b.width/2,
  b.y+b.height/2
 );

 const bottom=renderer.project(
  b.x+b.width,
  b.y+b.height
 );

 const zoom=renderer.zoom;

 // Scale according to occupied land.
 // Never stretch the original aspect ratio.

 let width=(b.width+b.height)*26*zoom*.97;

 const d=TownDescribeBuilding(b.type);

 if(d.kind==='landscape'){

  if(d.category==='Trees')
   width=43*zoom;

  else if(d.category==='Decorations')
   width=36*zoom;

  else
   width=45*zoom;

 }

 const height=width*art.h/art.w;

 ctx.save();

 ctx.globalAlpha=opacity;

 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';

 ctx.drawImage(
  art.image,
  art.x,art.y,art.w,art.h,
  centre.x-width/2,
  bottom.y-height,
  width,height
 );

 ctx.restore();

}

// ==========================================
// 07 — EARLY CROP GROWTH
// ==========================================

function drawYoungCrop(renderer,b,field){

 const ctx=renderer.ctx;

 const farm=renderer.world.farm;

 const days=farm.growingDays(b.id);

 const growth=Math.min(
  1,field.age/Math.max(1,days)
 );

 const size=renderer.zoom;

 renderer.polygon(
  renderer.footprint(
   b.x,b.y,b.width,b.height
  ),
  '#a18553','#8b7048',.7
 );

 ctx.save();

 ctx.lineCap='round';

 for(let y=b.y;y<b.y+b.height;y++){

  for(let x=b.x;x<b.x+b.width;x++){

   // Soil furrows.

   for(let i=1;i<=3;i++){

    const a=renderer.project(
     x+.15,y+i*.22
    );

    const z=renderer.project(
     x+.85,y+i*.22
    );

    ctx.strokeStyle='#806740';
    ctx.lineWidth=Math.max(.5,2*size);

    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(z.x,z.y);
    ctx.stroke();

   }

   // Tiny plants grow as simulation days pass.

   for(let row=1;row<=3;row++){

    for(let col=1;col<=3;col++){

     const p=renderer.project(
      x+col*.22,y+row*.22
     );

     const h=(2+growth*8)*size;

     ctx.strokeStyle=growth>.65
      ?'#5e8d36':'#719c45';

     ctx.lineWidth=Math.max(.7,1.4*size);

     ctx.beginPath();
     ctx.moveTo(p.x,p.y);
     ctx.lineTo(p.x,p.y-h);
     ctx.stroke();

     ctx.fillStyle='#7ca54c';

     ctx.beginPath();

     ctx.ellipse(
      p.x-size,
      p.y-h,
      Math.max(.7,2*size),
      Math.max(.6,1.2*size),
      -.6,0,Math.PI*2
     );

     ctx.fill();

    }

   }

  }

 }

 ctx.restore();

}

// ==========================================
// 08 — UPGRADE EXISTING RENDERER
// ==========================================

const Renderer=TownRenderer.prototype;

const originalTerrain=Renderer.drawTerrain;
const originalBuilding=Renderer.drawBuilding;
const originalPreview=Renderer.drawPreview;
const originalSetWorld=Renderer.setWorld;

// Register the active renderer for artwork redraws.

Renderer.setWorld=function(world){

 renderers.add(this);

 originalSetWorld.call(this,world);

};

// Textured map surfaces.

Renderer.drawTerrain=function(){

 const t=this.world.town;

 const ctx=this.ctx;

 const z=this.zoom;

 const terrainSheet=loadSheet('terrain');

 if(terrainSheet.status!=='ready'){

  originalTerrain.call(this);

  return;

 }

 for(let y=0;y<t.height;y++){

  for(let x=0;x<t.width;x++){

   const p=this.project(x,y);

   if(!this.visible(p,52*z))continue;

   const variant=(
    Math.imul(x+1,73856093)^
    Math.imul(y+1,19349663)
   )>>>0;

   const surface=t.getTerrain(x,y);

   const tile=texture(surface,variant%4);

   if(tile){

    ctx.imageSmoothingEnabled=true;

    ctx.drawImage(
     tile,
     p.x-26*z,
     p.y,
     52*z+.25,
     26*z+.25
    );

   }else{

    this.polygon(
     this.footprint(x,y),
     COLORS[surface]||COLORS.grass
    );

   }

  }

 }

};

// Actual illustrated buildings and landscaping.

Renderer.drawBuilding=function(b){

 const d=TownDescribeBuilding(b.type);

 const centre=this.project(
  b.x+b.width/2,
  b.y+b.height/2
 );

 if(!this.visible(centre,200))return;

 let mapping=MAPPING[b.type];

 const field=this.world.farm.fields.get(b.id);

 if(field&&b.type!=='greenhouse'){

  if(field.crop){

   if(
    this.world.farm.stage(b.id)
      !=='Ready to harvest'
   ){

    drawYoungCrop(this,b,field);

    highlight(this,b);

    return;

   }

   mapping=CROPS[field.crop];

  }

 }

 const art=getArt(mapping);

 // Unknown or unavailable artwork uses the
 // original renderer rather than disappearing.

 if(!art){

  originalBuilding.call(this,b);

  return;

 }

 sprite(this,art,b);

 highlight(this,b);

};

function highlight(renderer,b){

 if(renderer.selected!==b.id)return;

 renderer.polygon(
  renderer.footprint(
   b.x,b.y,b.width,b.height
  ),
  null,'#fff3ac',2
 );

}

// ==========================================
// 09 — ILLUSTRATED CONSTRUCTION PREVIEWS
// ==========================================

Renderer.drawPreview=function(){

 originalPreview.call(this);

 const pending=this.world.construction.pending;

 if(
  !pending||
  pending.action==='remove'||
  pending.x===null||
  pending.y===null
 )return;

 const f=this.world.construction.footprint();

 const art=getArt(MAPPING[pending.type]);

 if(!f||!art)return;

 sprite(this,art,{
  type:pending.type,
  x:f.x,
  y:f.y,
  width:f.width,
  height:f.height,
  rotation:f.rotation
 },this.preview?.ok?.7:.3);

};

// ==========================================
// 10 — CONSTRUCTION MENU THUMBNAILS
// ==========================================

function thumbnail(type){

 const d=TownDescribeBuilding(type);

 const canvas=document.createElement('canvas');

 canvas.width=240;
 canvas.height=160;

 canvas.style.width='100%';
 canvas.style.height='64px';
 canvas.style.objectFit='contain';

 const ctx=canvas.getContext('2d');

 function paint(){

  ctx.clearRect(0,0,240,160);

  const art=getArt(MAPPING[type]);

  if(!art){

   ctx.font='56px Arial';
   ctx.textAlign='center';
   ctx.textBaseline='middle';

   ctx.fillText(
    d.icon||'🏚️',120,80
   );

   return;

  }

  const scale=Math.min(
   218/art.w,
   150/art.h
  );

  const width=art.w*scale;
  const height=art.h*scale;

  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';

  ctx.drawImage(
   art.image,
   art.x,art.y,art.w,art.h,
   (240-width)/2,
   (160-height)/2,
   width,height
  );

 }

 paint();

 const mapping=MAPPING[type];

 if(mapping){

  const sheet=loadSheet(mapping[0]);

  if(sheet.status==='loading')
   sheet.callbacks.push(paint);

 }

 return canvas;

}

// ==========================================
// 11 — PUBLIC ARTWORK INTERFACE
// ==========================================

window.TownArtwork=Object.freeze({

 version:'1.0.0',

 mapping:MAPPING,

 getArt,

 thumbnail,

 loaded(){

  return [...sheets.values()].filter(
   p=>p.status==='ready'
  ).length;

 }

});

console.info(
 'Town Builder HD artwork layer ready:',
 Object.keys(MAPPING).length,
 'building and landscaping mappings'
);

})();
