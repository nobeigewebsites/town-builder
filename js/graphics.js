
/* TOWN BUILDER V1.0
   ISOMETRIC RENDERER & CAMERA */

(() => {
'use strict';

const TW=52, TH=26;

const SURFACES={
 grass:['#9fbd7e','#99b879'],
 soil:['#ad8c62','#a58359'],
 sand:['#ddcea4','#d7c79a'],
 water:['#78b8ce','#80bed3'],
 paving:['#b7b8b0','#b0b2aa'],
 gravel:['#aaa99b','#a4a396']
};

const DIRS=[
 [0,-1,1],[1,0,2],[0,1,4],[-1,0,8]
];

const COLORS={
 housing:'#eadcc0',
 retail:'#a8cbd0',
 business:'#c8b5d5',
 utility:'#d9ca8a',
 public:'#c3cbd1',
 education:'#c9b99a',
 healthcare:'#d8e3dd',
 tourism:'#d0b9d9',
 storage:'#ba9c76',
 factory:'#aab3b0',
 leisure:'#a5c78b'
};

function describe(type){

 const item=type.startsWith('land_')
  ?TownLandscapeItems[type.slice(5)]:null;

 if(item)return {...item,kind:'landscape'};

 if(TownIndustryBuildings[type])
  return {
   ...TownIndustryBuildings[type],
   kind:'factory'
  };

 return TownEconomyBuildings[type]||
        TownSimulationBuildings[type]||
        TownFarmBuildings[type]||
        {name:type,icon:'🏚️',kind:'storage'};
}

class TownRenderer {

 constructor(canvas,onTile){

  this.canvas=canvas;
  this.ctx=canvas.getContext('2d');
  this.onTile=onTile;

  this.world=null;
  this.width=0;
  this.height=0;
  this.zoom=1;
  this.ox=0;
  this.oy=0;

  this.preview=null;
  this.selected=null;
  this.overlay=null;
  this.habitatOutlines=false;

  this.pointer=null;
  this.frame=null;

  canvas.addEventListener(
   'pointerdown',e=>this.down(e)
  );

  canvas.addEventListener(
   'pointermove',e=>this.move(e)
  );

  canvas.addEventListener(
   'pointerup',e=>this.up(e)
  );

  canvas.addEventListener('pointercancel',()=>{
   this.pointer=null;
  });

  canvas.addEventListener('wheel',e=>{

   e.preventDefault();

   const p=this.local(e);

   this.zoomAt(
    e.deltaY<0?1.12:1/1.12,p.x,p.y
   );

  },{passive:false});

  this.observer=new ResizeObserver(()=>{
   this.resize();
  });

  this.observer.observe(canvas);

 }

 setWorld(world){

  this.world=world;
  this.preview=null;
  this.selected=null;
  this.overlay=null;

  this.resize();
  this.fit();

 }

 resize(){

  const r=this.canvas.getBoundingClientRect();

  if(!r.width||!r.height)return;

  const oldW=this.width;
  const oldH=this.height;

  this.width=r.width;
  this.height=r.height;

  const dpr=Math.min(
   2,window.devicePixelRatio||1
  );

  this.canvas.width=Math.round(r.width*dpr);
  this.canvas.height=Math.round(r.height*dpr);

  this.ctx.setTransform(
   this.canvas.width/r.width,0,0,
   this.canvas.height/r.height,0,0
  );

  if(oldW&&oldH){

   this.ox+=(this.width-oldW)/2;
   this.oy+=(this.height-oldH)/2;

  }

  this.invalidate();

 }

 fit(){

  if(!this.world||!this.width)return;

  const t=this.world.town;

  this.zoom=Math.max(.1,Math.min(
   1.4,
   (this.width-35)/((t.width+t.height)*TW/2),
   (this.height-75)/((t.width+t.height)*TH/2)
  ));

  this.ox=this.width/2-
   (t.width-t.height)*TW*this.zoom/4;

  this.oy=(this.height-
   (t.width+t.height)*TH*this.zoom/2)/2+22;

  this.invalidate();

 }

 local(e){

  const r=this.canvas.getBoundingClientRect();

  return {
   x:e.clientX-r.left,
   y:e.clientY-r.top
  };

 }

 project(x,y){

  return {
   x:this.ox+(x-y)*TW*this.zoom/2,
   y:this.oy+(x+y)*TH*this.zoom/2
  };

 }

 inverse(x,y){

  const a=(x-this.ox)/(TW*this.zoom/2);
  const b=(y-this.oy)/(TH*this.zoom/2);

  return {
   x:Math.floor((a+b)/2),
   y:Math.floor((b-a)/2)
  };

 }

 zoomAt(factor,x=this.width/2,y=this.height/2){

  const before=this.zoom;

  this.zoom=Math.max(
   .1,Math.min(3.5,before*factor)
  );

  const scale=this.zoom/before;

  this.ox=x-(x-this.ox)*scale;
  this.oy=y-(y-this.oy)*scale;

  this.invalidate();

 }

 down(e){

  if(this.pointer)return;

  const p=this.local(e);

  this.pointer={
   id:e.pointerId,
   start:p,last:p,dragged:false
  };

  this.canvas.setPointerCapture(e.pointerId);

 }

 move(e){

  const d=this.pointer;

  if(!d||d.id!==e.pointerId)return;

  const p=this.local(e);

  if(Math.hypot(
   p.x-d.start.x,p.y-d.start.y
  )>6)d.dragged=true;

  if(d.dragged){

   this.ox+=p.x-d.last.x;
   this.oy+=p.y-d.last.y;

   this.invalidate();

  }

  d.last=p;

 }

 up(e){

  const d=this.pointer;

  if(!d||d.id!==e.pointerId)return;

  this.pointer=null;

  if(d.dragged||!this.world)return;

  const p=this.local(e);
  const tile=this.inverse(p.x,p.y);

  if(this.world.town.inside(tile.x,tile.y))
   this.onTile(tile);

 }

 invalidate(){

  if(this.frame!==null)return;

  this.frame=requestAnimationFrame(()=>{

   this.frame=null;
   this.draw();

  });

 }

 polygon(points,fill,stroke=null,width=1){

  const c=this.ctx;

  c.beginPath();
  c.moveTo(points[0].x,points[0].y);

  for(const p of points.slice(1))
   c.lineTo(p.x,p.y);

  c.closePath();

  if(fill){
   c.fillStyle=fill;
   c.fill();
  }

  if(stroke){
   c.strokeStyle=stroke;
   c.lineWidth=width;
   c.stroke();
  }

 }

 footprint(x,y,w=1,h=1){

  return [
   this.project(x,y),
   this.project(x+w,y),
   this.project(x+w,y+h),
   this.project(x,y+h)
  ];

 }

 visible(p,margin=100){

  return p.x>=-margin&&
   p.x<=this.width+margin&&
   p.y>=-margin&&
   p.y<=this.height+margin;

 }

 icon(text,x,y,size=23,lift=0){

  const p=this.project(x,y);
  const c=this.ctx;

  c.font=Math.max(7,size*this.zoom)+'px Arial';
  c.textAlign='center';
  c.textBaseline='middle';

  c.fillText(text,p.x,p.y-lift*this.zoom);

 }

 drawTerrain(){

  const t=this.world.town;

  for(let y=0;y<t.height;y++){

   for(let x=0;x<t.width;x++){

    const p=this.project(x,y);

    if(!this.visible(p,TW*this.zoom))continue;

    const colors=SURFACES[t.getTerrain(x,y)]||
     SURFACES.grass;

    this.polygon(
     this.footprint(x,y),
     colors[(x+y)%2],
     'rgba(56,84,39,.14)',
     .5
    );

   }

  }

 }

 drawTransport(){

  const w=this.world;
  const layer=this.overlay==='subway'
   ?'underground':'surface';

  for(const [key,id] of w.transport.layers[layer]){

   const x=key%w.town.width;
   const y=Math.floor(key/w.town.width);
   const d=TownTransportTypes[id];

   const p=this.project(x+.5,y+.5);

   if(!this.visible(p))continue;

   const mask=w.transport.mask(x,y,layer);

   const c=this.ctx;

   c.lineCap='round';
   c.strokeStyle=d.color;
   c.lineWidth=TW*this.zoom*d.width*.48;

   c.fillStyle=d.color;

   c.beginPath();
   c.arc(
    p.x,p.y,
    Math.max(1,c.lineWidth/2),0,Math.PI*2
   );
   c.fill();

   for(const [dx,dy,bit] of DIRS){

    if(!(mask&bit))continue;

    const next=this.project(
     x+.5+dx*.51,y+.5+dy*.51
    );

    c.beginPath();
    c.moveTo(p.x,p.y);
    c.lineTo(next.x,next.y);
    c.stroke();

   }

   if(d.family==='rail'||d.family==='road'){

    c.fillStyle='#e1d8b5';

    c.beginPath();
    c.arc(
     p.x,p.y,
     Math.max(.7,this.zoom*1.3),0,Math.PI*2
    );
    c.fill();

   }

  }

 }

 drawUtilities(){

  const w=this.world;
  const lines=w.utilities.lines[this.overlay];

  if(!lines)return;

  const c=this.ctx;
  const d=TownUtilityTypes[this.overlay];

  c.strokeStyle=d.color;
  c.fillStyle=d.color;
  c.lineWidth=Math.max(2,this.zoom*3);

  for(const k of lines){

   const x=k%w.town.width;
   const y=Math.floor(k/w.town.width);

   const p=this.project(x+.5,y+.5);

   if(!this.visible(p))continue;

   c.beginPath();
   c.arc(p.x,p.y,2,0,Math.PI*2);
   c.fill();

   for(const [dx,dy] of DIRS){

    if(!w.town.inside(x+dx,y+dy))continue;

    if(!lines.has(w.town.key(x+dx,y+dy)))
     continue;

    const next=this.project(
     x+.5+dx*.5,y+.5+dy*.5
    );

    c.beginPath();
    c.moveTo(p.x,p.y);
    c.lineTo(next.x,next.y);
    c.stroke();

   }

  }

 }

 drawBuilding(b){

  const d=describe(b.type);
  const w=this.world;

  const p=this.project(
   b.x+b.width/2,b.y+b.height/2
  );

  if(!this.visible(p,160))return;

  const base=this.footprint(
   b.x,b.y,b.width,b.height
  );

  if(d.kind==='landscape'){

   if(d.fence){

    const mask=w.landscaping.fenceMask(b.x,b.y)||10;

    const c=this.ctx;

    c.strokeStyle=d.color;
    c.lineWidth=Math.max(
     1,this.zoom*(d.id==='hedge'?8:4)
    );

    c.lineCap='round';

    for(const [dx,dy,bit] of DIRS){

     if(!(mask&bit))continue;

     const n=this.project(
      b.x+.5+dx*.51,b.y+.5+dy*.51
     );

     c.beginPath();
     c.moveTo(p.x,p.y);
     c.lineTo(n.x,n.y);
     c.stroke();

    }

    if(d.id==='farmGate')
     this.icon('🚪',b.x+.5,b.y+.5,15);

   }else{

    this.icon(
     d.icon,b.x+.5,b.y+.5,
     d.category==='Trees'?35:24,
     d.category==='Trees'?11:3
    );

   }

  }else if(d.kind==='field'){

   const f=w.farm.fields.get(b.id);

   this.polygon(base,'#a58455','#7f663e');

   for(let y=b.y;y<b.y+b.height;y++){

    for(let x=b.x;x<b.x+b.width;x++){

     const crop=f?.crop
      ?TownFarmCrops[f.crop].icon:'';

     if(crop)this.icon(
      w.farm.stage(b.id)==='Planted'?'🌱':crop,
      x+.5,y+.5,18
     );

    }

   }

  }else if(d.kind==='pen'){

   this.polygon(base,'#a6c38a','#8b6542',2);

   const pen=w.farm.pens.get(b.id);

   if(pen?.animal){

    for(let i=0;i<Math.min(
     pen.count,b.width*b.height
    );i++){

     this.icon(
      TownFarmAnimals[pen.animal].icon,
      b.x+i%b.width+.5,
      b.y+Math.floor(i/b.width)+.5,
      18
     );

    }

   }

  }else{

   // Temporary 3D-style building block.
   // Phase 14 replaces this with sprite artwork.

   const height=Math.max(
    12,d.kind==='housing'?25:20
   )*this.zoom;

   const top=base.map(p=>({
    x:p.x,y:p.y-height
   }));

   this.polygon(
    [top[1],top[2],base[2],base[1]],
    '#9d9f8b','#727b67'
   );

   this.polygon(
    [top[2],top[3],base[3],base[2]],
    '#b3b49e','#727b67'
   );

   this.polygon(
    top,COLORS[d.kind]||'#d5d1b5',
    '#7d876f'
   );

   this.icon(
    d.icon||'🏚️',
    b.x+b.width/2,b.y+b.height/2,
    25,height/this.zoom
   );

  }

  if(this.selected===b.id){

   this.polygon(
    base,'rgba(255,245,171,.17)',
    '#fff2a2',2
   );

  }

 }

 drawWildlife(){

  const l=this.world.landscaping;

  if(this.habitatOutlines){

   for(const h of l.habitats.values()){

    this.ctx.setLineDash([5,4]);

    this.polygon(
     this.footprint(h.x,h.y,h.width,h.height),
     'rgba(228,255,165,.10)',
     '#e5f4b7',1.5
    );

    this.ctx.setLineDash([]);

   }

  }

  for(const a of l.animals.values()){

   const d=TownDecorativeAnimals[a.type];

   this.icon(
    d.icon,a.x+.5,a.y+.5,
    a.type==='foal'?17:
    ['bird','butterfly','rabbit'].includes(a.type)
     ?15:24,
    d.habitat==='garden'?12:3
   );

  }

 }

 drawPreview(){

  const p=this.preview;

  if(!p?.cells)return;

  for(const cell of p.cells){

   const c=typeof cell==='number'
    ?{
      x:cell%this.world.town.width,
      y:Math.floor(cell/this.world.town.width)
     }
    :cell;

   this.polygon(
    this.footprint(c.x,c.y),
    p.ok?'rgba(216,255,156,.42)':
         'rgba(255,91,80,.45)',
    p.ok?'#e4ffb1':'#ff7b70',
    2
   );

  }

 }

 draw(){

  if(!this.world||!this.width)return;

  const c=this.ctx;

  c.clearRect(0,0,this.width,this.height);

  c.fillStyle='#789763';
  c.fillRect(0,0,this.width,this.height);

  this.drawTerrain();
  this.drawTransport();

  const buildings=[...this.world.town.buildings.values()]
   .sort((a,b)=>
    a.x+a.y+a.width+a.height-
    (b.x+b.y+b.width+b.height)
   );

  for(const b of buildings)
   this.drawBuilding(b);

  this.drawWildlife();
  this.drawUtilities();
  this.drawPreview();

 }

}

window.TownRenderer=TownRenderer;
window.TownDescribeBuilding=describe;

})();
