
/* TOWN BUILDER V1.0
   UNIFIED GAMEPLAY CONTROLLER */

(() => {
'use strict';

const $=id=>document.getElementById(id);
const P=(x,y)=>({x,y});
const money=n=>(n<0?'−':'')+
 '£'+Math.abs(n).toLocaleString('en-GB');

const PRODUCTS=TownIndustryProducts;
const RESEARCH=TownResearchProjects;
const ACHIEVEMENTS=TownAchievements;
const OBJECTIVES=TownObjectives;
const CONTRACTS=TownTradeContracts;

const BUILDINGS={
 ...TownEconomyBuildings,
 ...TownSimulationBuildings,
 ...TownFarmBuildings,
 ...TownIndustryBuildings
};

let store,w=null,townId=null;
let panel='',selected=null,habitatId=null;
let tool=null,a=null,b=null,xFirst=true;
let category='Housing';
let report=null;
let speed=0,dirty=false;
let autosave=true,animalsMoving=true;
let lastTick=Date.now();

const renderer=new TownRenderer($('map'),mapClick);

// ==========================================
// INTERFACE HELPERS
// ==========================================

function hide(id,value){
 $(id).classList.toggle('hidden',value);
}

function el(tag,text='',className=''){
 const node=document.createElement(tag);
 node.textContent=text;
 if(className)node.className=className;
 return node;
}

function add(parent,tag,text='',className=''){
 const node=el(tag,text,className);
 parent.appendChild(node);
 return node;
}

function notice(text,ok=true){
 const node=w?$('notice'):$('menuNotice');
 node.textContent=text;
 node.className=ok?'good':'bad';
}

function guard(fn){
 try{
  return fn();
 }catch(error){
  notice(error.message,false);
  console.error(error);
 }
}

function button(parent,text,fn,disabled=false,style=''){
 const node=add(parent,'button',text,style);
 node.disabled=disabled;
 node.onclick=()=>guard(fn);
 return node;
}

function section(parent,title){
 const box=add(parent,'div','','box');
 if(title)add(box,'h3',title);
 return box;
}

function select(parent,label,choices,value){
 add(parent,'label',label);
 const input=add(parent,'select');
 for(const [id,name] of choices){
  const option=add(input,'option',name);
  option.value=id;
 }
 if(value!==undefined)input.value=value;
 return input;
}

function number(parent,label,value=1,min=1,max=10000){
 add(parent,'label',label);
 const input=add(parent,'input');
 input.type='number';
 input.value=value;
 input.min=min;
 input.max=max;
 input.step=1;
 return input;
}

function checkbox(parent,label,value){
 const box=add(parent,'label');
 const input=add(box,'input');
 input.type='checkbox';
 input.checked=!!value;
 box.append(document.createTextNode(' '+label));
 return input;
}

function progress(parent,percent){
 const track=add(parent,'div','','bar');
 const fill=add(track,'div','','fill');
 fill.style.width=
  Math.max(0,Math.min(100,percent))+'%';
}

function result(r){
 if(r===false||r?.ok===false)
  throw Error(r?.reason||'Action unavailable');
 return r;
}

function mutate(fn,text='Updated.'){
 const r=result(fn());
 dirty=true;
 notice(text);
 refresh();
 return r;
}

function sync(){
 w.farm.sync();
 w.industry.sync();
 w.economy.sync();
 w.simulation.sync();
 w.progression.checkAchievements();
}

// ==========================================
// TOWN CREATION & SAVE MANAGEMENT
// ==========================================

function save(force=false){

 if(!w||!townId||(!dirty&&!force))return;

 store.save(townId,w);
 dirty=false;
}

function upgradeLegacy(world){

 // Preserve existing residential occupancy.
 const occupancy=new Map(
  [...world.economy.properties].map(
   ([id,p])=>[id,p.occupied]
  )
 );

 world.simulation=new TownSimulation(
  world.town,
  world.economy,
  world.transport,
  world.utilities
 );

 for(const [id,count] of occupancy){

  const b=world.town.buildings.get(id);

  if(TownEconomyBuildings[b?.type]?.kind==='housing')
   world.economy.setOccupancy(id,count);

 }

 world.progression.simulation=world.simulation;

 return world;
}

function connectBeauty(world){

 // Connect the landscaping beauty calculation
 // to residential happiness in the unified game.

 const simulation=world.simulation;
 const original=simulation.report.bind(simulation);

 simulation.report=function(){

  const r=original();
  let total=0;

  for(const h of r.housing.values()){

   const b=world.town.buildings.get(h.id);

   h.beauty=world.landscaping.beautyAt(b.x,b.y);

   h.happiness=Math.min(
    100,h.happiness+h.beauty
   );

   total+=h.happiness*h.occupied;

  }

  r.happiness=r.households
   ?Math.round(total/r.households):0;

  return r;
 };
}

function activate(id){

 save();

 let world=store.load(id);

 if(!world.simulation){

  if(!confirm(
   'This town predates the population module. '+
   'Create an upgraded copy and preserve the original?'
  ))return;

  const name=store.get(id).name.slice(0,49);

  world=upgradeLegacy(world);

  id=store.create(name+' (upgraded)',world);

 }

 w=world;
 townId=id;

 connectBeauty(w);

 selected=null;
 habitatId=null;
 panel='';
 speed=0;
 dirty=false;

 clearTool();

 hide('menu',true);
 hide('game',false);

 renderer.setWorld(w);

 refresh();

 notice('Town loaded. Simulation paused.');

 requestAnimationFrame(()=>{
  renderer.resize();
  renderer.fit();
 });
}

function newTown(){

 const size=Number($('mapSize').value);

 const name=$('townName').value.trim();

 if(!name)throw Error('Enter a town name');

 const world=TownSave.createWorld({
  width:size,height:size,cash:100000
 });

 const seed=Math.floor(Math.random()*1000000);

 result(world.terrain.generate(
  $('landscape').value,seed
 ));

 const id=store.create(name,world);

 activate(id);
}

function downloadBackup(id){

 if(id===townId)save(true);

 const record=store.get(id);

 const blob=new Blob(
  [store.exportTown(id)],
  {type:'application/json'}
 );

 const url=URL.createObjectURL(blob);

 const link=document.createElement('a');
 link.href=url;
 link.download=record.name.replace(
  /[^a-z0-9_-]/gi,'_'
 )+'.town.json';

 document.body.appendChild(link);
 link.click();
 link.remove();

 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function renderMenu(){

 const parent=$('savedTowns');

 parent.replaceChildren();

 const towns=store.list();

 if(!towns.length)
  add(parent,'p','No saved towns yet.','muted');

 for(const t of towns){

  const card=add(parent,'div','','town-card');

  add(card,'strong','🏡 '+t.name);

  add(card,'p',
   'Day '+t.day+' · '+money(t.cash)+
   ' · '+t.population+' residents'
  );

  add(card,'p',
   'Saved '+new Date(t.updated).toLocaleString(),
   'muted'
  );

  const row=add(card,'div','','row');

  button(row,'Play',()=>activate(t.id),false,'confirm');

  button(row,'Rename',()=>{

   const name=prompt('Town name',t.name);

   if(name===null)return;

   store.rename(t.id,name);
   renderMenu();

  });

  button(row,'Duplicate',()=>{

   store.duplicate(t.id);
   renderMenu();

  });

  button(row,'Backup',()=>downloadBackup(t.id));

  button(row,'Delete',()=>{

   if(!confirm('Permanently delete '+t.name+'?'))
    return;

   store.remove(t.id);
   renderMenu();

  },false,'danger');
 }
}

function returnToMenu(){

 save();

 speed=0;
 clearTool();

 w=null;
 townId=null;
 renderer.world=null;

 hide('game',true);
 hide('menu',false);

 renderMenu();

 notice('Your town has been saved.');
}

$('createTown').onclick=()=>guard(newTown);

$('mainMenu').onclick=()=>guard(returnToMenu);

$('saveNow').onclick=()=>guard(()=>{
 save(true);
 notice('Town saved.');
});

$('importTown').onclick=()=>$('backupFile').click();

$('backupFile').onchange=async()=>{

 const file=$('backupFile').files[0];
 if(!file)return;

 try{

  if(file.size>2000000)
   throw Error('Backup exceeds 2 MB');

  store.importTown(await file.text());

  renderMenu();
  notice('Backup imported as a separate town.');

 }catch(error){

  notice(error.message,false);

 }finally{

  $('backupFile').value='';

 }
};

// ==========================================
// TOOL & MAP MANAGEMENT
// ==========================================

function clearTool(){

 tool=null;
 a=null;
 b=null;
 xFirst=true;

 if(w)w.construction.cancel();

 renderer.preview=null;
}

function startTool(kind,type,extra={}){

 clearTool();

 tool={kind,type,...extra};

 selected=null;

 if(kind==='construction')
  result(w.construction.select(type));

 notice(
  ['transport','utilities','landscape','habitat']
   .includes(kind)
   ?'Select a starting tile, then an endpoint.'
   :'Select a location on the map.'
 );

 refresh();
}

function openPanel(name){

 clearTool();

 panel=name;
 selected=null;
 habitatId=null;

 refresh();
}

document.querySelectorAll('[data-panel]').forEach(node=>{

 node.onclick=()=>guard(
  ()=>openPanel(node.dataset.panel)
 );

});

$('closePanel').onclick=()=>guard(()=>{

 clearTool();

 panel='';
 selected=null;

 refresh();
});

function mapClick(p){

 guard(()=>{

  if(tool){

   if(tool.kind==='construction'){

    w.construction.target(p.x,p.y);

   }else if(tool.kind==='terrain'){

    a=p;
    b=p;

   }else{

    if(!a||b){
     a=p;
     b=null;
    }else b=p;

   }

   refreshPlan();
   return;

  }

  const building=w.construction.buildingAt(p.x,p.y);
  const habitat=w.landscaping.habitatAt(p.x,p.y);

  if(habitat&&(!building||
      building.type.startsWith('land_'))){

   habitatId=habitat.id;
   selected=null;
   panel='habitatDetails';

  }else if(building){

   selected=building.id;
   habitatId=null;
   panel='inspect';

  }else{

   selected=null;
   habitatId=null;
   panel='';

   notice(
    w.town.getTerrain(p.x,p.y)+
    ' · Tile '+p.x+', '+p.y
   );

  }

  refresh();

 });
}

function blockedTerrain(x,y){

 const k=w.town.key(x,y);

 return w.town.occupied.has(k)||
  w.transport.layers.surface.has(k)||
  w.landscaping.habitatAt(x,y)||
  Object.values(w.utilities.lines).some(
   set=>set.has(k)
  );
}

function protectedFence(building){

 const item=w.landscaping.itemAt(
  building.x,building.y
 );

 if(!item?.type.fence)return false;

 return [...w.landscaping.habitats.values()]
  .some(h=>
   h.kind==='paddock'&&
   w.landscaping.ring(h).some(
    p=>p.x===building.x&&p.y===building.y
   )
  );
}

function constructionPreview(){

 const pending=w.construction.pending;

 const p=w.construction.preview();

 if(!pending)return p;

 const f=w.construction.footprint();

 let cells=p.cells;

 if(!cells&&f&&f.x!==null&&f.y!==null){

  cells=[];

  for(let y=f.y;y<f.y+f.height;y++)
   for(let x=f.x;x<f.x+f.width;x++)
    cells.push({x,y});

 }

 if(!p.ok)return {...p,cells};

 if(pending.action==='remove'){

  const building=w.town.buildings.get(pending.id);

  if(protectedFence(building))
   return {
    ok:false,cells,
    reason:'Remove the paddock habitat first'
   };

  const check=w.farm.canRemove(pending.id);

  if(!check.ok)return {...check,cells};

  const occupancy=
   w.economy.properties.get(pending.id)?.occupied||0;

  return {
   ...p,cells,
   note:occupancy
    ?occupancy+' households will leave.'
    :'Confirm demolition. No refund.'
  };

 }

 for(const k of p.cells){

  const x=k%w.town.width;
  const y=Math.floor(k/w.town.width);

  if(w.transport.layers.surface.has(k))
   return {
    ok:false,cells,
    reason:'Transport occupies this location'
   };

  if(w.landscaping.habitatAt(x,y))
   return {
    ok:false,cells,
    reason:'Animal habitat occupies this location'
   };

 }

 return {...p,cells};
}

function terrainCells(){

 if(!a)return [];

 const radius=Math.floor((tool.size||1)/2);

 const cells=[];

 for(let dy=-radius;dy<=radius;dy++){

  for(let dx=-radius;dx<=radius;dx++){

   if(dx*dx+dy*dy>(radius+.4)**2)continue;

   const x=a.x+dx,y=a.y+dy;

   if(w.town.inside(x,y))cells.push({x,y});

  }

 }

 return cells;
}

function preview(){

 if(!tool)return null;

 if(tool.kind==='construction')
  return constructionPreview();

 if(!a)return {
  ok:false,
  reason:'Select a tile'
 };

 const end=b||a;

 if(tool.kind==='terrain'){

  const cells=terrainCells();

  const blocked=cells.some(
   p=>blockedTerrain(p.x,p.y)
  );

  return {
   ok:!blocked,cells,cost:0,
   reason:blocked?'Occupied land or infrastructure':null
  };

 }

 if(tool.kind==='transport'){

  if(tool.erase){

   const cells=w.transport.path(a,end,xFirst);

   return {
    ok:cells.some(p=>
     w.transport.get(p.x,p.y,tool.type)
    ),
    cells,cost:0,
    reason:'No transport in the selected route'
   };

  }

  const p=w.transport.preview(
   tool.type,a,end,xFirst
  );

  const d=TownTransportTypes[tool.type];

  if(p.ok&&d.layer==='surface'&&
   p.cells.some(c=>
    w.landscaping.habitatAt(c.x,c.y)
   ))
   return {
    ...p,ok:false,
    reason:'Route crosses an animal habitat'
   };

  return p;

 }

 if(tool.kind==='utilities')
  return w.utilities.preview(
   tool.type,a,end,xFirst,!!tool.erase
  );

 if(tool.kind==='landscape')
  return w.landscaping.preview(
   tool.type,a,end,xFirst
  );

 if(tool.kind==='habitat')
  return w.landscaping.habitatPreview(
   tool.type,a,end
  );

 return {
  ok:false,
  reason:'Unknown tool'
 };
}

function refreshPlan(){

 const p=preview();

 hide('plan',!tool);

 if(tool){

  $('planText').textContent=p?.ok

   ?(p.note||'Ready · '+money(p.cost||0))

   :(p?.reason||'Select a location');

  $('planText').className=p?.ok?'good':'bad';

  $('confirm').disabled=!p?.ok;

  $('rotate').disabled=
   tool.kind!=='construction'||
   w.construction.pending?.action==='remove';

  $('bend').disabled=
   !['transport','utilities','landscape']
    .includes(tool.kind);

 }

 renderer.preview=p;

 renderer.invalidate();
}

function confirmPlan(){

 const p=result(preview());

 if(!p||!p.ok)return;

 const end=b||a;
 let r;

 if(tool.kind==='construction'){

  const pending=w.construction.pending;
  const id=pending.id;

  if(pending.action==='remove'){

   const building=w.town.buildings.get(id);

   if(building.type.startsWith('land_')){

    r=w.landscaping.remove(
     building.x,building.y
    );

   }else r=w.construction.confirm();

   result(r);

   w.progression.automation.delete(id);
   selected=null;

  }else{

   r=result(w.construction.confirm());

   selected=r.building.id;

  }

  clearTool();

  panel=selected?'inspect':'build';

 }else if(tool.kind==='terrain'){

  w.terrain.paint(a.x,a.y,tool.type,tool.size);

 }else if(tool.kind==='transport'){

  if(tool.erase)
   w.transport.erase(a,end,tool.type,xFirst);

  else result(
   w.transport.build(tool.type,a,end,xFirst)
  );

 }else if(tool.kind==='utilities'){

  result(w.utilities.commit(
   tool.type,a,end,xFirst,!!tool.erase
  ));

 }else if(tool.kind==='landscape'){

  result(w.landscaping.build(
   tool.type,a,end,xFirst
  ));

 }else if(tool.kind==='habitat'){

  r=result(w.landscaping.createHabitat(
   tool.type,a,end
  ));

  habitatId=r.habitat.id;

  clearTool();

  panel='habitatDetails';

 }

 a=null;
 b=null;

 dirty=true;

 notice('Changes confirmed.');

 refresh();
}

$('confirm').onclick=()=>guard(confirmPlan);

$('cancel').onclick=()=>guard(()=>{
 clearTool();
 refresh();
});

$('rotate').onclick=()=>guard(()=>{
 w.construction.rotate();
 refreshPlan();
});

$('bend').onclick=()=>guard(()=>{
 xFirst=!xFirst;
 refreshPlan();
});

// ==========================================
// CONSTRUCTION CATALOGUE
// ==========================================

function groupOf(id){

 const d=TownDescribeBuilding(id);

 if(d.kind==='housing')return 'Housing';
 if(d.kind==='retail')return 'Shops';
 if(d.kind==='business')return 'Commercial';
 if(d.kind==='utility')return 'Utilities';
 if(d.kind==='public')return 'Public services';
 if(d.kind==='factory')return 'Industry';

 if(['field','pen','storage'].includes(d.kind))
  return 'Agriculture';

 if(d.kind==='education')return 'Education';
 if(d.kind==='healthcare')return 'Healthcare';

 return 'Leisure & tourism';
}

function buildPanel(parent){

 const groups=[
  'Housing','Shops','Commercial',
  'Agriculture','Industry','Utilities',
  'Public services','Education',
  'Healthcare','Leisure & tourism'
 ];

 const choice=select(
  parent,'Category',
  groups.map(g=>[g,g]),category
 );

 choice.onchange=()=>{

  category=choice.value;

  clearTool();
  refresh();

 };

 const grid=add(parent,'div','','catalogue');

 for(const [id,d] of Object.entries(BUILDINGS)){

  if(groupOf(id)!==category)continue;

  const node=button(
   grid,'',
   ()=>startTool('construction',id),
   false,
   tool?.type===id?'selected':''
  );

    if(window.TownArtwork){

   node.appendChild(
    TownArtwork.thumbnail(id)
   );

  }else{

   add(node,'span',d.icon||
    (groupOf(id)==='Agriculture'?'🌾':'🏭'),
    'symbol'
   );

  }

  add(node,'strong',d.name);

  add(node,'span',
   money(d.cost)+' · '+d.width+'×'+d.height,
   'muted'
  );

 }

 add(parent,'p',
  'Select a building, choose a plot, rotate if needed, then confirm.',
  'muted'
 );
}

// ==========================================
// TERRAIN, TRANSPORT & UTILITY PANELS
// ==========================================

function terrainPanel(parent){

 const type=select(parent,'Surface',[
  ['grass','Grass'],
  ['soil','Soil'],
  ['sand','Sand'],
  ['gravel','Gravel'],
  ['paving','Paving'],
  ['water','Water']
 ],tool?.type||'grass');

 const size=select(parent,'Brush size',[
  ['1','Single tile'],
  ['3','Small brush'],
  ['5','Medium brush'],
  ['9','Large brush']
 ],tool?.size||1);

 button(parent,'Select brush',()=>
  startTool('terrain',type.value,{
   size:Number(size.value)
  })
 );

 button(parent,'Undo last terrain edit',()=>{

  const entry=w.terrain.history.at(-1);

  if(!entry)throw Error('No terrain edits to undo');

  for(const k of entry.keys()){

   if(blockedTerrain(
    k%w.town.width,
    Math.floor(k/w.town.width)
   ))throw Error(
    'Land has been developed since that edit'
   );

  }

  mutate(()=>w.terrain.undo(),'Terrain edit undone.');

 });

 add(parent,'p',
  'Terrain editing is free in this build. Existing buildings, habitats and infrastructure are protected.',
  'muted'
 );
}

function transportPanel(parent){

 const choices=Object.entries(TownTransportTypes)
  .map(([id,d])=>[
   id,d.category+' — '+d.name+
   ' ('+money(d.cost)+'/tile)'
  ]);

 const type=select(
  parent,'Transport type',choices,
  tool&&!tool.erase?tool.type:'road'
 );

 button(parent,'Build route',()=>{

  renderer.overlay=
   TownTransportTypes[type.value].layer==='underground'
    ?'subway':null;

  startTool('transport',type.value);

 });

 button(parent,'Remove surface route',()=>
  startTool('transport','surface',{erase:true})
 );

 button(parent,'Remove underground route',()=>
  startTool('transport','underground',{erase:true})
 );

 button(parent,'View underground',()=>{

  renderer.overlay='subway';
  renderer.invalidate();

 });

 button(parent,'View surface',()=>{

  renderer.overlay=null;
  renderer.invalidate();

 });

 add(parent,'p',
  'Tap one tile or choose two endpoints. Change the bend before confirming.',
  'muted'
 );
}

function utilityPanel(parent){

 const choices=Object.entries(TownUtilityTypes)
  .map(([id,d])=>[
   id,d.name+' — '+money(d.cost)+'/tile'
  ]);

 const type=select(parent,'Utility network',choices,
  tool?.type||'power');

 button(parent,'Install utility line',()=>{

  renderer.overlay=type.value;
  startTool('utilities',type.value);

 });

 button(parent,'Remove utility line',()=>{

  renderer.overlay=type.value;

  startTool('utilities',type.value,{erase:true});

 });

 button(parent,'Show network',()=>{

  renderer.overlay=type.value;
  renderer.invalidate();

 });

 button(parent,'Hide overlay',()=>{

  renderer.overlay=null;
  renderer.invalidate();

 });

 for(const [id,d] of Object.entries(TownUtilityTypes)){

  const r=w.utilities.report(id);

  const box=section(parent,d.name);

  add(box,'p',
   'Supply '+r.supply+
   ' · Demand '+r.demand+
   ' · Served '+r.served+
   ' · Unmet '+r.unmet
  );

  progress(box,r.demand?r.served/r.demand*100:100);

 }

 add(parent,'p',
  'Build generating stations and water facilities through Build → Utilities.',
  'muted'
 );
}

// ==========================================
// LANDSCAPING & DECORATIVE WILDLIFE
// ==========================================

function landscapePanel(parent){

 const categories=[
  'Trees','Plants','Gardens',
  'Decorations','Fences'
 ];

 const current=TownLandscapeItems[tool?.type];

 const group=select(
  parent,'Category',
  categories.map(c=>[c,c]),
  current?.category||'Trees'
 );

 const grid=add(parent,'div','','catalogue');

 function items(){

  grid.replaceChildren();

  for(const [id,d] of Object.entries(TownLandscapeItems)){

   if(d.category!==group.value)continue;

   button(
    grid,
    (d.icon||'▥')+' '+d.name+' '+money(d.cost),
    ()=>startTool('landscape',id),
    false,tool?.type===id?'selected':''
   );

  }

 }

 group.onchange=items;
 items();

 add(parent,'p',
  'Select one tile or two endpoints. Fences connect automatically; plants can fill rectangular areas.',
  'muted'
 );
}

function habitatsPanel(parent){

 const type=select(parent,'Habitat type',[
  ['paddock','Horse paddock'],
  ['meadow','Wildlife meadow'],
  ['garden','Garden wildlife'],
  ['pond','Pond wildlife']
 ]);

 button(parent,'Create habitat',()=>
  startTool('habitat',type.value)
 );

 add(parent,'p',
  'Paddocks need a complete fence ring with a farm gate. Ponds require water.',
  'muted'
 );

 for(const h of w.landscaping.habitats.values()){

  button(parent,h.kind+' #'+h.id,()=>{

   clearTool();
   habitatId=h.id;
   panel='habitatDetails';
   refresh();

  });

 }
}

function habitatDetails(parent){

 const h=w.landscaping.habitats.get(habitatId);

 if(!h)return add(parent,'p','Select a habitat.');

 const animals=[...w.landscaping.animals.values()]
  .filter(a=>a.habitat===h.id);

 const capacity=Math.max(
  1,Math.floor(
   h.width*h.height/(h.kind==='paddock'?4:2)
  )
 );

 add(parent,'h3',h.kind+' #'+h.id);

 add(parent,'p',
  h.width+'×'+h.height+' tiles · '+
  animals.length+'/'+capacity+' animals'
 );

 const choices=Object.entries(TownDecorativeAnimals)
  .filter(([id,d])=>d.habitat===h.kind)
  .map(([id,d])=>[
   id,d.icon+' '+d.name+' — '+money(d.cost)
  ]);

 const type=select(parent,'Animal',choices);
 const quantity=number(parent,'Quantity',1,1,100);

 button(parent,'Add animals',()=>
  mutate(()=>w.landscaping.addAnimals(
   h.id,type.value,Number(quantity.value)
  ),'Animals added.')
 );

 for(const a of animals)
  add(parent,'p',
   TownDecorativeAnimals[a.type].name+
   ' — '+a.status
  );

 button(parent,'Remove all animals',()=>{

  if(confirm('Remove all animals from this habitat?'))
   mutate(()=>w.landscaping.clearAnimals(h.id));

 },!animals.length);

 button(parent,'Remove habitat',()=>{

  if(!confirm('Remove this habitat?'))return;

  mutate(()=>{

   const r=result(w.landscaping.removeHabitat(h.id));

   habitatId=null;
   panel='habitats';

   return r;

  });

 },!!animals.length,'danger');

 add(parent,'p',
  'Decorative animals do not need food or generate running costs.',
  'muted'
 );
}

// ==========================================
// CONTEXTUAL BUILDING MANAGEMENT
// ==========================================

function inspectPanel(parent){

 const building=w.town.buildings.get(selected);

 if(!building){
  add(parent,'p','Select a building.');
  return;
 }

 const id=building.id;
 const d=TownDescribeBuilding(building.type);

 add(parent,'h3',(d.icon||'')+' '+d.name);

 add(parent,'p',
  building.width+'×'+building.height+' tiles · '+
  money(building.cost)
 );

 const home=report.housing.get(id);
 const field=w.farm.fields.get(id);
 const pen=w.farm.pens.get(id);
 const factory=w.industry.factories.get(id);
 const property=w.economy.properties.get(id);

 if(home){

  add(parent,'p',
   home.occupied+'/'+home.capacity+
   ' households · '+home.occupied*
   w.simulation.peoplePerHousehold+' residents'
  );

  add(parent,'p','Happiness: '+home.happiness+'%');
  progress(parent,home.happiness);

  add(parent,'p',
   'Utilities: '+home.utilities+'% · '+
   'Employed: '+home.employed+'/'+home.workers
  );

  add(parent,'p',
   'Landscaping happiness bonus: +'+(home.beauty||0)
  );

  add(parent,'p',
   'Daily residential income: '+
   money(property.incomeToday)
  );
 }

 if(field){

  const box=section(parent,'Crop management');

  add(box,'p',
   field.crop
    ?TownFarmCrops[field.crop].name+
     ' — '+w.farm.stage(id)
    :'Empty field'
  );

  const crop=select(
   box,'Choose crop',
   Object.entries(TownFarmCrops).map(([key,c])=>[
    key,c.icon+' '+c.name+' · '+c.days+' days'
   ]),
   field.crop||'wheat'
  );

  button(box,'Plant',()=>mutate(
   ()=>w.farm.plant(id,crop.value),'Crop planted.'
  ),!!field.crop,'confirm');

  button(box,'Harvest',()=>mutate(
   ()=>w.progression.harvest(id),'Crop harvested.'
  ),w.farm.stage(id)!=='Ready to harvest');

  const auto=w.progression.automation.get(id);

  const harvest=checkbox(
   box,'Automatic harvesting',auto?.harvest
  );

  harvest.disabled=
   !w.progression.researched.has('harvesting');

  const replant=checkbox(
   box,'Automatic replanting',auto?.replant
  );

  replant.disabled=
   !w.progression.researched.has('replanting');

  button(box,'Apply automation',()=>mutate(
   ()=>w.progression.setAutomation(
    id,harvest.checked,replant.checked
   )
  ));

 }

 if(pen){

  const box=section(parent,'Livestock');

  add(box,'p',
   (pen.animal?TownFarmAnimals[pen.animal].name:'Empty')+
   ' · '+pen.count+'/'+d.capacity
  );

  add(box,'p',pen.status);

  const animal=select(box,'Animal',
   Object.entries(TownFarmAnimals).map(([key,a])=>[
    key,a.icon+' '+a.name+' — '+money(a.cost)
   ]),pen.animal||'chicken');

  const count=number(box,'Quantity',1,1,d.capacity);

  button(box,'Buy livestock',()=>mutate(
   ()=>w.farm.buyAnimals(
    id,animal.value,Number(count.value)
   )
  ));

  button(box,'Sell livestock',()=>mutate(
   ()=>w.farm.sellAnimals(id,Number(count.value))
  ),!pen.count);

  add(box,'p','Feed in storage: '+w.farm.amount('feed'));

  button(box,'Buy 10 feed',()=>mutate(
   ()=>w.farm.buyFeed(10)
  ));

  button(box,'Make 10 feed from wheat',()=>mutate(
   ()=>w.farm.makeFeed(10)
  ));

 }

 if(factory){

  const box=section(parent,'Factory production');

  add(box,'p',factory.status);

  const recipes=w.industry.recipesFor(id);

  const recipe=select(
   box,'Production recipe',
   recipes.map(r=>[r.id,r.name]),
   factory.recipe||recipes[0]?.id
  );

  const info=add(box,'p','','muted');

  function recipeInfo(){

   const r=TownIndustryRecipes[recipe.value];
   if(!r)return;

   const list=items=>Object.entries(items)
    .map(([k,n])=>n+' '+PRODUCTS[k].name)
    .join(', ');

   info.textContent=
    list(r.inputs)+' → '+list(r.outputs)+
    ' · '+r.days+' days · '+money(r.cost)+
    ' per batch';

  }

  recipe.onchange=recipeInfo;
  recipeInfo();

  button(box,'Start / resume',()=>{

   if(factory.progress&&factory.recipe!==recipe.value&&
     !confirm('Change recipe and reset batch progress?'))
    return;

   mutate(()=>w.industry.configure(id,recipe.value));

  },false,'confirm');

  button(box,'Pause',()=>mutate(
   ()=>w.industry.setRunning(id,false)
  ),!factory.enabled);

  add(box,'p',
   factory.completed+' completed batches'
  );

  if(factory.recipe)
   progress(box,factory.progress/
    TownIndustryRecipes[factory.recipe].days*100);

 }

 if(d.kind==='retail'&&property){

  const box=section(parent,'Shop management');

  const product=select(box,'Product to sell',
   d.products.map(k=>[
    k,PRODUCTS[k].name+
     ' — '+w.industry.amount(k)+' in storage'
   ]),property.stockProduct);

  button(box,'Set product',()=>mutate(
   ()=>w.economy.setStock(id,product.value)
  ));

  add(box,'p',
   property.soldToday+' units sold last day · '+
   money(property.incomeToday)
  );

 }

 if(d.kind==='storage')
  add(parent,'p',
   'Storage capacity: '+d.capacity+' units'
  );

 if(d.upkeep!==undefined)
  add(parent,'p',
   'Daily upkeep: '+money(d.upkeep)
  );

 const job=report.workplaces.find(
  j=>j.building.id===id
 );

 if(job)add(parent,'p',
  'Employment: '+job.filled+'/'+job.capacity
 );

 const actions=section(parent,'Construction');

 if(!building.type.startsWith('land_')){

  button(actions,'Move / rotate',()=>{

   clearTool();

   w.construction.beginMove(id);

   tool={
    kind:'construction',
    type:building.type
   };

   refresh();

  });

 }

 button(actions,'Demolish',()=>{

  clearTool();

  w.construction.beginRemove(id);

  tool={
   kind:'construction',
   type:building.type
  };

  refresh();

 },false,'danger');

 add(actions,'p',
  'All relocation and demolition require confirmation.',
  'muted'
 );
}

// ==========================================
// POPULATION & FINANCIAL MANAGEMENT
// ==========================================

function populationPanel(parent){

 for(const [name,value] of [
  ['Residents',report.population],
  ['Occupied households',report.households+
   '/'+report.housingCapacity],
  ['Employed',report.employed+'/'+report.workforce],
  ['Unemployed',report.unemployed],
  ['Vacancies',report.vacancies],
  ['Walking commuters',report.walking],
  ['Road commuters',report.roadTravel],
  ['Daily visitors',report.visitors]
 ])add(parent,'p',name+': '+value);

 add(parent,'h3','Community services');

 for(const [name,s] of Object.entries(report.services)){

  add(parent,'p',name+' — '+
   Math.round(s.coverage*100)+'%');

  progress(parent,s.coverage*100);

 }

 add(parent,'p',
  'Residential utilities: '+report.utilityCoverage+'%'
 );

 add(parent,'p',
  'Last arrivals: '+(w.simulation.last?.arrivals||0)+
  ' · Departures: '+(w.simulation.last?.departures||0)
 );
}

function financePanel(parent){

 const house=number(parent,'Household tax (%)',
  w.economy.householdTax,0,30);

 const business=number(parent,'Business tax (%)',
  w.economy.businessTax,0,30);

 button(parent,'Apply taxes',()=>mutate(
  ()=>w.economy.setTaxes(
   Number(house.value),Number(business.value)
  ),'Tax rates updated.'
 ));

 add(parent,'h3','Last daily statement');

 const r=w.economy.last;

 if(r){

  for(const [name,value] of [
   ['Rent',r.rent],
   ['Household tax',r.householdTax],
   ['Business tax',r.businessTax],
   ['Retail sales',r.retail],
   ['Tourism',r.tourism||0],
   ['Maintenance',-r.maintenance],
   ['Farm & industry',r.productionNet||0],
   ['Progression costs',r.progressionNet||0],
   ['Net cash change',r.cashChange]
  ])add(parent,'p',name+': '+money(value));

 }else add(parent,'p','Advance a day for your first statement.');

 add(parent,'p',
  'Outstanding bills: '+money(w.economy.arrears)
 );

 button(parent,'Pay outstanding bills',()=>mutate(
  ()=>w.economy.payBills()
 ),!w.economy.arrears);

 add(parent,'h3','Recent activity');

 for(const text of w.farm.messages.slice(0,8))
  add(parent,'p',text,'muted');
}

// ==========================================
// INVENTORY & TRADE
// ==========================================

function inventoryPanel(parent){

 add(parent,'p',
  w.farm.used()+'/'+w.farm.capacity()+' storage units'
 );

 progress(parent,w.farm.used()/w.farm.capacity()*100);

 for(const [id,n] of w.farm.stock){

  const d=PRODUCTS[id];

  const box=section(parent,d.icon+' '+d.name);

  add(box,'p',
   n+' units · '+money(d.price)+' export price'
  );

  const quantity=number(box,'Quantity',1,1,n);

  button(box,'Export quantity',()=>mutate(
   ()=>w.progression.exportGoods(
    id,Number(quantity.value)
   ),'Goods exported.'
  ));

  button(box,'Export all',()=>mutate(
   ()=>w.progression.exportGoods(id,n),
   'Goods exported.'
  ));

 }

 if(!w.farm.stock.size)
  add(parent,'p','Storage is empty.');
}

function tradePanel(parent){

 const product=select(
  parent,'Import product',
  Object.entries(PRODUCTS)
   .sort((a,b)=>a[1].name.localeCompare(b[1].name))
   .map(([id,d])=>[
    id,d.name+' — '+money(w.progression.importPrice(id))
   ])
 );

 const quantity=number(parent,'Quantity',10);

 const info=add(parent,'p','','muted');

 function price(){

  info.textContent='Total: '+money(
   w.progression.importPrice(product.value)*
   Number(quantity.value)
  );

 }

 product.onchange=price;
 quantity.oninput=price;
 price();

 button(parent,'Import goods',()=>mutate(
  ()=>w.progression.importGoods(
   product.value,Number(quantity.value)
  ),'Goods imported.'
 ),false,'confirm');

 add(parent,'h3','Optional trade contracts');

 for(const [id,d] of Object.entries(CONTRACTS)){

  const c=w.economy.contracts.get(id);
  const box=section(parent,d.name);

  add(box,'p',
   d.quantity+' '+PRODUCTS[d.product].name+
   ' · Reward '+money(d.reward)+
   ' · '+d.days+' days'
  );

  add(box,'p',
   c.status+(c.deadline?' · Due day '+c.deadline:'')
  );

  if(c.status==='available')
   button(box,'Accept',()=>mutate(
    ()=>w.economy.acceptContract(id)
   ));

  if(c.status==='active'){

   button(box,'Deliver',()=>mutate(
    ()=>w.economy.deliverContract(id)
   ),w.industry.amount(d.product)<d.quantity);

   button(box,'Cancel',()=>mutate(
    ()=>w.economy.cancelContract(id)
   ));

  }

 }
}

// ==========================================
// RESEARCH & ACHIEVEMENTS
// ==========================================

function researchPanel(parent){

 for(const [id,d] of Object.entries(RESEARCH)){

  const status=w.progression.researchStatus(id);

  const box=section(parent,d.name);

  add(box,'p',d.benefit,'muted');

  add(box,'p',
   money(d.cost)+' · '+d.days+' days · '+status
  );

  if(status==='complete')continue;

  if(status==='researching'||status==='paused'){

   const active=w.progression.active;

   progress(box,(
    d.days-active.remaining
   )/d.days*100);

   button(box,active.paused?'Resume':'Pause',
    ()=>mutate(
     ()=>w.progression.pauseResearch(!active.paused)
    )
   );

   button(box,'Cancel research',()=>{

    if(confirm('Cancel research and refund unused days?'))
     mutate(()=>w.progression.cancelResearch());

   });

  }else{

   button(box,'Start research',()=>mutate(
    ()=>w.progression.startResearch(id)
   ),status!=='available'||!!w.progression.active);

  }

 }
}

function achievementPanel(parent){

 const metrics=w.progression.metrics();

 for(const [id,d] of Object.entries(ACHIEVEMENTS)){

  const complete=w.progression.achievements.has(id);

  const box=section(
   parent,(complete?'🏆 ':'🔒 ')+d.name
  );

  add(box,'p',
   d.metric+' · '+Math.min(
    metrics[d.metric],d.target
   )+'/'+d.target
  );

  progress(box,complete?100:
   metrics[d.metric]/d.target*100);

 }

 add(parent,'h3','Optional objectives');

 for(const [id,d] of Object.entries(OBJECTIVES)){

  const o=w.progression.objectives.get(id);

  const box=section(parent,d.name);

  add(box,'p',
   d.metric+' · Target '+d.target+
   ' · Reward '+money(d.reward)
  );

  if(o.status==='available'){

   button(box,'Accept',()=>mutate(
    ()=>w.progression.acceptObjective(id)
   ));

  }else if(o.status==='active'){

   const n=w.progression.objectiveProgress(id);

   add(box,'p',n+'/'+d.target);

   progress(box,n/d.target*100);

   button(box,'Claim reward',()=>mutate(
    ()=>w.progression.claimObjective(id)
   ),n<d.target);

   button(box,'Cancel',()=>mutate(
    ()=>w.progression.cancelObjective(id)
   ));

  }else add(box,'p','✓ Reward collected','good');

 }
}

// ==========================================
// SETTINGS
// ==========================================

function settingsPanel(parent){

 const name=add(parent,'input');

 name.value=store.get(townId).name;
 name.maxLength=60;

 button(parent,'Rename town',()=>{

  store.rename(townId,name.value);
  refresh();
  notice('Town renamed.');

 });

 button(parent,'Save now',()=>{

  save(true);
  notice('Town saved.');

 });

 button(parent,'Export backup',()=>
  downloadBackup(townId)
 );

 button(parent,'Autosave: '+(autosave?'On':'Off'),()=>{

  autosave=!autosave;
  refresh();

 });

 button(parent,'Wildlife movement: '+(
  animalsMoving?'On':'Off'
 ),()=>{

  animalsMoving=!animalsMoving;
  refresh();

 });

 button(parent,'Reset camera',()=>renderer.fit());

 add(parent,'h3','About Town Builder');

 add(parent,'p',
  'Free to play. No advertising, premium currency or compulsory purchases.'
 );

 add(parent,'p',
  'This is the unified development build. Artwork and animations will be refined separately.',
  'muted'
 );

 add(parent,'p',
  'Saves are stored locally. Export backups before clearing browser site data.',
  'muted'
 );

 add(parent,'p',
  'Drag to pan. Tap to select. Use the zoom controls or mouse wheel. Time automatically pauses while a management panel or construction plan is open.',
  'muted'
 );
}

// ==========================================
// PANEL ROUTING
// ==========================================

const PANELS={
 build:['Construction',buildPanel],
 terrain:['Terrain editor',terrainPanel],
 transport:['Transport',transportPanel],
 utilities:['Utilities',utilityPanel],
 landscape:['Landscaping',landscapePanel],
 habitats:['Decorative wildlife',habitatsPanel],
 habitatDetails:['Habitat management',habitatDetails],
 inspect:['Building management',inspectPanel],
 population:['Population',populationPanel],
 finance:['Finances',financePanel],
 inventory:['Inventory',inventoryPanel],
 trade:['Trade',tradePanel],
 research:['Research centre',researchPanel],
 achievements:['Achievements',achievementPanel],
 settings:['Settings & help',settingsPanel]
};

function renderPanel(){

 const def=PANELS[panel];

 hide('side',!def);

 $('gameLayout').classList.toggle('closed',!def);

 if(!def)return;

 $('panelTitle').textContent=def[0];

 const parent=$('panelContent');

 parent.replaceChildren();

 def[1](parent);
}

// ==========================================
// SINGLE SIMULATION CLOCK
// ==========================================

function advance(days=1){

 result(w.progression.advance(days));

 dirty=true;

 refresh();

 notice(days+' simulation day(s) completed.');
}

$('pause').onclick=()=>{
 speed=0;
 refreshStats();
};

$('play').onclick=()=>{
 speed=1;
 lastTick=Date.now();
 refreshStats();
};

$('fast').onclick=()=>{
 speed=3;
 lastTick=Date.now();
 refreshStats();
};

$('nextDay').onclick=()=>guard(()=>advance(1));

$('zoomIn').onclick=()=>renderer.zoomAt(1.25);
$('zoomOut').onclick=()=>renderer.zoomAt(.8);
$('fitMap').onclick=()=>renderer.fit();

setInterval(()=>{

 if(!w||!speed||tool||panel||document.hidden)
  return;

 const interval=speed===1?8000:2500;

 if(Date.now()-lastTick<interval)return;

 lastTick=Date.now();

 guard(()=>{

  try{advance(1)}
  catch(error){
   speed=0;
   refreshStats();
   throw error;
  }

 });

},500);

// Decorative movement uses a separate visual clock.
// This never advances the town day or charges money.

setInterval(()=>{

 if(!w||!animalsMoving||document.hidden)return;

 if(!w.landscaping.animals.size)return;

 w.landscaping.step();

 dirty=true;

 renderer.invalidate();

},1100);

setInterval(()=>{

 if(w&&autosave&&dirty)
  guard(()=>save());

},15000);

window.addEventListener('pagehide',()=>{

 if(w&&autosave){

  try{save()}
  catch(error){console.error(error)}

 }

});

document.addEventListener('visibilitychange',()=>{

 if(document.hidden&&w&&autosave)
  guard(()=>save());

});

// ==========================================
// REFRESH GAME
// ==========================================

function refreshStats(){

 if(!w||!report)return;

 $('gameName').textContent=store.get(townId).name;

 const parent=$('stats');

 parent.replaceChildren();

 const values=[
  ['Day',w.farm.day],
  ['Town funds',money(w.town.cash)],
  ['Residents',report.population],
  ['Happiness',report.happiness+'%'],
  ['Employment',report.workforce?
   Math.round(report.employed/report.workforce*100)+'%':'—'],
  ['Storage',w.farm.used()+'/'+w.farm.capacity()],
  ['Time',!speed?'Paused':
   panel||tool?'Editing pause':
   speed===1?'Normal':'Fast']
 ];

 for(const [name,value] of values){

  const box=add(parent,'div',name,'stat');

  add(box,'strong',String(value));

 }

 $('pause').classList.toggle('selected',speed===0);
 $('play').classList.toggle('selected',speed===1);
 $('fast').classList.toggle('selected',speed===3);
}

function refresh(){

 if(!w)return;

 sync();

 report=w.simulation.report();

 refreshStats();

 renderPanel();

 renderer.selected=selected;

 renderer.habitatOutlines=
  ['habitats','habitatDetails'].includes(panel);

 refreshPlan();

 renderer.invalidate();
}

// ==========================================
// INITIALISE MAIN MENU
// ==========================================

guard(()=>{

 store=new TownSaveStore();

 renderMenu();

 notice('Choose a saved town or create a new one.');

});

})();
