
/* Town Builder — individual V2 artwork */

(() => {
'use strict';

const base='./v2/';
const previous=window.TownArtwork;
const R=TownRenderer.prototype;

const oldBuilding=R.drawBuilding;
const oldPreview=R.drawPreview;
const oldSetWorld=R.setWorld;

const files={};

function register(folder,ids){
 for(const id of ids.split(' ')){
  files[id]=folder+'/'+id+'.webp';
 }
}

// ==========================================
// ARTWORK REGISTRY
// ==========================================

register(
 'housing',
 'econCottage econFamilyHome econApartments econManor'
);

register(
 'drafts/commercial',
 'econCafe econGrocer industryBakery'
);

register(
 'drafts/civic',
 'econClinic econFire econPolice econSchool simLibrary simMuseum'
);

register(
 'drafts/farming',
 'farmBarn greenhouse'
);

register(
 'landscaping',
 'land_oak land_pine land_cherry land_maple land_willow land_shrub land_tulip land_rockery land_wildflowers land_bench land_lamp land_fountain'
);

const crops=new Set([
 'wheat','corn','lavender','strawberry'
]);

const cache=new Map();
const renderers=new Set();

// ==========================================
// LOAD INDIVIDUAL HIGH RESOLUTION IMAGES
// ==========================================

function load(path){

 if(cache.has(path))
  return cache.get(path);

 const image=new Image();

 const entry={
  image,
  status:'loading',
  listeners:[]
 };

 cache.set(path,entry);

 function finish(status){

  entry.status=status;

  for(const fn of entry.listeners.splice(0))
   fn();

  for(const r of renderers)
   r.invalidate();

 }

 image.onload=()=>finish('ready');

 image.onerror=()=>{
  console.warn('V2 artwork missing:',path);
  finish('failed');
 };

 image.src=base+path;

 return entry;
}

function ready(path){

 if(!path)return null;

 const e=load(path);

 return e.status==='ready'
  ?e.image:null;
}

// ==========================================
// ARTWORK SCALE AND POSITIONING
// ==========================================

function draw(r,image,b,opacity=1){

 const ctx=r.ctx;
 const z=r.zoom;

 const centre=r.project(
  b.x+b.width/2,
  b.y+b.height/2
 );

 const foot=r.project(
  b.x+b.width,
  b.y+b.height
 );

 let width=(b.width+b.height)*26*z*.98;

 let heightLimit=Infinity;

 if(b.type.startsWith('land_')){

  const d=TownLandscapeItems[
   b.type.slice(5)
  ];

  width=(d.category==='Trees'?45:40)*z;

  heightLimit=(
   d.category==='Trees'?56:
   d.id==='lamp'?42:35
  )*z;

 }

 const scale=Math.min(
  width/image.naturalWidth,
  heightLimit/image.naturalHeight
 );

 const dw=image.naturalWidth*scale;
 const dh=image.naturalHeight*scale;

 ctx.save();

 ctx.globalAlpha=opacity;

 ctx.imageSmoothingEnabled=true;
 ctx.imageSmoothingQuality='high';

 ctx.drawImage(
  image,
  centre.x-dw/2,
  foot.y-dh,
  dw,dh
 );

 ctx.restore();

}

// ==========================================
// CONNECT TO EXISTING WORLD
// ==========================================

R.setWorld=function(world){

 renderers.add(this);

 oldSetWorld.call(this,world);

};

// ==========================================
// BUILDINGS AND LANDSCAPING
// ==========================================

R.drawBuilding=function(b){

 const p=this.project(
  b.x+b.width/2,
  b.y+b.height/2
 );

 if(!this.visible(p,220))return;

 let path=files[b.type];

 const field=this.world.farm.fields.get(b.id);

 if(
  field&&
  b.type!=='greenhouse'&&
  crops.has(field.crop)&&
  this.world.farm.stage(b.id)==='Ready to harvest'
 ){

  path='drafts/crops/'+field.crop+'.webp';

 }

 const image=ready(path);

 // Preserve old artwork if a new image
 // is unavailable or still loading.

 if(!image)
  return oldBuilding.call(this,b);

 draw(this,image,b);

 if(this.selected===b.id){

  this.polygon(
   this.footprint(
    b.x,b.y,b.width,b.height
   ),
   null,
   '#fff3ac',
   2
  );

 }

};

// ==========================================
// CONSTRUCTION PREVIEWS
// ==========================================

R.drawPreview=function(){

 const p=this.world.construction.pending;

 const f=p&&
  p.action!=='remove'&&
  this.world.construction.footprint();

 const image=f&&
  f.x!==null&&
  f.y!==null&&
  ready(files[p.type]);

 if(!image||!this.preview?.cells)
  return oldPreview.call(this);

 for(const cell of this.preview.cells){

  const c=typeof cell==='number'
   ?{
    x:cell%this.world.town.width,
    y:Math.floor(
     cell/this.world.town.width
    )
   }
   :cell;

  this.polygon(
   this.footprint(c.x,c.y),
   this.preview.ok
    ?'rgba(216,255,156,.42)'
    :'rgba(255,91,80,.45)',
   this.preview.ok
    ?'#e4ffb1'
    :'#ff7b70',
   2
  );

 }

 draw(
  this,
  image,
  {...f,type:p.type},
  this.preview.ok?.75:.35
 );

};

// ==========================================
// CONSTRUCTION MENU PICTURES
// ==========================================

function thumbnail(type){

 const path=files[type];

 if(!path)
  return previous.thumbnail(type);

 const entry=load(path);

 const box=document.createElement('div');

 box.style.width='100%';

 function paint(){

  if(entry.status!=='ready')return;

  const img=document.createElement('img');

  img.src=entry.image.src;

  img.alt=TownDescribeBuilding(type).name;

  img.style.cssText=
   'width:100%;height:78px;'+
   'object-fit:contain;display:block';

  box.replaceChildren(img);

 }

 box.appendChild(
  previous.thumbnail(type)
 );

 if(entry.status==='ready')
  paint();

 else if(entry.status==='loading')
  entry.listeners.push(paint);

 return box;

}

// ==========================================
// PUBLIC ARTWORK INTERFACE
// ==========================================

window.TownArtwork=Object.freeze({

 ...previous,

 version:'2.0.0',

 individualFiles:Object.freeze(files),

 thumbnail

});

console.info(
 'V2 artwork ready:',
 Object.keys(files).length,
 'individual building and landscape mappings'
);

})();
