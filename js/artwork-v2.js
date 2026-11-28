/* ==========================================
   EVERHAVEN
   PHASE 15.2 — ARTWORK ENGINE V3
   ========================================== */

(() => {

'use strict';

const BASE = './v2/';
const R = TownRenderer.prototype;

const previous = window.TownArtwork;

const oldBuilding = R.drawBuilding;
const oldPreview = R.drawPreview;
const oldSetWorld = R.setWorld;
const oldWildlife = R.drawWildlife;

const library = Object.create(null);
const files = Object.create(null);

const cache = new Map();
const renderers = new Set();
const missing = new Set();

/* ==========================================
   01 — VERIFIED ARTWORK LIBRARY
   ========================================== */

function register(folder, names) {

    library[folder] = Object.create(null);

    for (const name of names.trim().split(/\s+/)) {

        library[folder][name] =
            folder + '/' + name + '.webp';

    }

}

register('housing', `
    econCottage econFamilyHome
    econApartments econManor
    alpineChalet brickTerrace
    brickTownhouse mediterraneanVilla
    modernApartment tudorHouse
`);

register('commercial', `
    econGrocer econClothingShop
    econFurnitureShop econBookshop
    econElectronicsShop econCafe
    econRestaurant econHotel
    econMarket industryBakery
    bistro boutiqueHotel petrolStation
    pharmacy villagePub
`);

register('civic', `
    councilOffice econClinic econFire
    econPolice econSchool simLibrary simMuseum
`);

register('healthcare', `
    econHospital
`);

register('education', `
    econSchool simLibrary simUniversity
`);

register('recreation', `
    simPark simPlayground
`);

register('utilities', `
    solarPower waterTower sewageTreatment
    landfill recyclingCentre powerSubstation
    thermalPowerPlant
`);

register('farming', `
    farmBarn farmLargeBarn farmSilo
    farmWarehouse greenhouse
    horseStable livestockEnclosure
`);

register('industry', `
    brewery brickFactory chemicalPlant
    chemicalWorks dairyFactory
    manufacturingPlant metalWorks
    mineEntrance sawmill textileMill
    yarnFactory
`);

register('landscaping', `
    boatJetty bridgePond flowerRockery
    floweringHedgePink floweringHedgeYellow
    gazebo gazeboPond hangingFlowerLamp
    ironGate land_bench land_cherry
    land_fountain land_hedge land_lamp
    land_maple land_oak land_pine
    land_rockery land_shrub land_stoneWall
    land_tulip land_wildflowers
    land_willow land_woodFence
    leafyPlant lilyPond waterfallPond
    whiteFence
`);

register('crops', `
    wheat corn lavender strawberry
    appleTree blossomTree grapeVines
    oliveTree orangeTree sunflowers
    tomatoes youngCrops youngVegetables
`);

register('transport', `
    bicycleShelter busStop busTerminal
    centralTrainStation grandRailStation
    railPlatform tramStop undergroundEntrance
`);

register('railways', `
    levelCrossing railBridge railEngineShed
    railSemaphore railSignalBox
    railStraightDetail railTunnel
    railTunnelPortal railViaduct railWaterTank
    trackCrossing trackCurve trackStraight
`);

register('aviation', `
    aircraftHangar aircraftStand airportTerminal
    helipad regionalAirport runway
    runwayFull taxiwayJunction
`);

register('canals', `
    canalBridge canalCrossing canalCurve
    canalFootbridge canalJunction canalLock
    canalLockLarge canalStraight
`);

register('waterfront', `
    canalFreightWarehouse ferryTerminal
    fishingHarbour waterfrontRestaurant
`);

register('roads', `
    parkingArea roadCrossNew roadCrossroads
    roadCurveNew roadRoundaboutNew
    roadStraight roadStraightNew
    roadTNew roundabout
`);

register('paths', `
    boardwalk brickPathNew cobblePathNew
    cobblestonePath creamPaving cycleLane
    cyclePathNew gravelPathNew pavingPathNew
    roughPathNew stonePathNew
`);

register('terrain', `
    cliffTile flowerTile grassTile
    ploughedTile rockTile sandTile
    seaRockSmall seaRockTile shoreRockAlt
    shoreRockLarge shoreRockTile shoreSandTile
    snowTile soilTile
`);

register('terrain-prototypes', `
    cobblestone grass pavingCream pavingStone
    roadCrossroads roadCurve roadStraightA
    roadStraightB roadTJunction shoreRockA
    shoreRockB shoreSand soil water
`);

register('sports', `
    aquaticCentre athleticsStadium
    equestrianArena footballStadium
    golfGreen skatePark sportsCourts tennisClub
`);

register('funfair', `
    carousel chairSwing dodgems
    fairgroundStall ferrisWheel helterSkelter
    pirateShip rollerCoaster teacupRide
`);

register('tourism', `
    cableCarStation campsite holidayCabins
    holidayResort observationTower spa
    thermalSpa visitorCentre visitorLodge
`);

register('culture', `
    botanicalGarden cultureArtGallery
    cultureNaturalHistoryMuseum
    culturePerformingArts cultureScienceMuseum
    observatory
`);

register('heritage', `
    castle heritageClockTower
    heritageGatehouse heritageGrandCastle
    heritageStoneCircle windmill
`);

register('zoo', `
    safariLodge zooAquariumGrand zooEntrance
    zooPenguinHabitat zooRainforest zooSavanna
`);

register('military', `
    militaryAirbase
`);

register('prisons', `
    regionalPrison securePrison
`);

register('animals', `
    badger chicken cow deer fox goat
    hedgehog highlandCow horse pig rabbit sheep
`);

register('people', `
    constructionWorker doctor elderlyResident
    farmWorker farmer firefighter nurse
    officeWorker parentWithPram policeOfficer
    schoolboy schoolgirl seatedResident tourist
`);

register('vehicles', `
    airportTug ambulance baggageCart
    blueCar blueTractor bus cateringTruck
    cityBus coach deliveryVan doubleDeckerBus
    ecoTruck excavator fireEngine fishingBoat
    forklift fuelTanker passengerTrain policeCar
    recyclingTruck redCar redTractor sailboat
    wasteTruck yellowDeliveryVan yellowTaxi
`);

register('goods', `
    bottles bread bricks cheese crate
    fabric flour flowers glass grapes jam
    logs milk oliveOil paper produce
    steel stone timber wheat wool
`);

register('icons', `
    achievement build bulldoze close fullscreen
    help housing industry landscape people
    power recycling save settings shop
    statistics transport trophy water
`);

/* ==========================================
   02 — BUILDING MAPPINGS
   ========================================== */

function map(id, folder, name = id) {

    const path = library[folder]?.[name];

    if (path) files[id] = path;

}

const buildingFolders = [

    'housing',
    'commercial',
    'civic',
    'healthcare',
    'education',
    'recreation',
    'utilities',
    'farming',
    'industry',
    'landscaping',
    'transport',
    'railways',
    'aviation',
    'canals',
    'waterfront',
    'sports',
    'funfair',
    'tourism',
    'culture',
    'heritage',
    'zoo',
    'military',
    'prisons'

];

for (const folder of buildingFolders) {

    for (const name of Object.keys(library[folder])) {

        map(name, folder);

    }

}

/* Existing engine aliases */

map('econCouncil','civic','councilOffice');

map('econClinic','civic');
map('econPolice','civic');
map('econFire','civic');

map('econSchool','education');
map('simLibrary','education');
map('simUniversity','education');
map('simMuseum','civic');

map('simHospital','healthcare','econHospital');

map('econSolar','utilities','solarPower');
map('econWater','utilities','waterTower');
map('econSewage','utilities','sewageTreatment');
map('econLandfill','utilities','landfill');

map('grainSilo','farming','farmSilo');
map('animalPen','farming','livestockEnclosure');

map('industryDairy','industry','dairyFactory');
map('industrySawmill','industry','sawmill');
map('industryMill','industry','manufacturingPlant');
map('industryBakery','commercial');

/* Landscaping aliases */

map('land_flowerBed','landscaping','land_tulip');
map('land_formalBed','landscaping','flowerRockery');
map('land_rose','landscaping','floweringHedgePink');

map('land_oliveTree','crops','oliveTree');
map('land_lavenderBed','crops','lavender');
map('land_sunflowerBed','crops','sunflowers');

map('land_pergola','landscaping','gazebo');
map('land_planter','landscaping','leafyPlant');
map('land_farmGate','landscaping','ironGate');

/* Temporary visual substitutes */

map('land_birch','landscaping','land_maple');
map('land_bamboo','landscaping','leafyPlant');
map('land_climber','landscaping','leafyPlant');
map('land_birdbath','landscaping','land_fountain');
map('land_trellis','landscaping','floweringHedgePink');

/* ==========================================
   03 — CROP ARTWORK
   ========================================== */

const crops = {

    wheat:'wheat',
    corn:'corn',
    lavender:'lavender',
    strawberry:'strawberry',
    sunflower:'sunflowers',
    apple:'appleTree',
    olive:'oliveTree',
    grape:'grapeVines',
    tomato:'tomatoes',
    orange:'orangeTree'

};

/* ==========================================
   04 — TRANSPARENT SPRITE TRIMMING
   ========================================== */

function trim(image) {

    const canvas = document.createElement('canvas');

    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;

    const ctx = canvas.getContext('2d', {

        willReadFrequently:true

    });

    ctx.drawImage(image,0,0);

    const data = ctx.getImageData(

        0,0,canvas.width,canvas.height

    ).data;

    let left = canvas.width;
    let top = canvas.height;
    let right = -1;
    let bottom = -1;

    for (let y=0;y<canvas.height;y++) {

        for (let x=0;x<canvas.width;x++) {

            const i = (y*canvas.width+x)*4;

            if (data[i+3]<24) continue;

            left = Math.min(left,x);
            top = Math.min(top,y);

            right = Math.max(right,x);
            bottom = Math.max(bottom,y);

        }

    }

    if (right<left) {

        return {

            x:0,y:0,
            w:canvas.width,
            h:canvas.height

        };

    }

    return {

        x:left,
        y:top,
        w:right-left+1,
        h:bottom-top+1

    };

}

/* ==========================================
   05 — LAZY LOADING
   ========================================== */

function redraw() {

    for (const renderer of renderers) {

        renderer.invalidate();

    }

}

function load(path) {

    if (!path) return null;

    if (cache.has(path)) {

        return cache.get(path);

    }

    const image = new Image();

    const entry = {

        image,
        status:'loading',
        bounds:null,
        listeners:[]

    };

    cache.set(path,entry);

    function finish(status) {

        entry.status = status;

        for (const fn of entry.listeners.splice(0)) {

            try {

                fn();

            } catch (error) {

                console.warn(error);

            }

        }

        redraw();

    }

    image.onload = () => {

        try {

            entry.bounds = trim(image);

            finish('ready');

        } catch (error) {

            console.warn(error);

            finish('failed');

        }

    };

    image.onerror = () => {

        console.warn('Missing Everhaven sprite:',path);

        finish('failed');

    };

    image.src = BASE+path;

    return entry;

}

function ready(path) {

    const entry = load(path);

    return entry?.status==='ready'

        ? entry

        : null;

}

/* ==========================================
   06 — SPRITE POSITION AND SCALE
   ========================================== */

function drawSprite(renderer,entry,b,opacity=1) {

    const ctx = renderer.ctx;

    const z = renderer.zoom;

    const w = Math.max(1,b.width||1);
    const h = Math.max(1,b.height||1);

    const centre = renderer.project(

        b.x+w/2,
        b.y+h/2

    );

    const foot = renderer.project(

        b.x+w,
        b.y+h

    );

    const bounds = entry.bounds;

    let width = (w+h)*26*z*.98;

    let heightLimit = Infinity;

    if (b.type?.startsWith('land_')) {

        const item = TownLandscapeItems[

            b.type.slice(5)

        ];

        if (item) {

            const tree = item.category==='Trees';

            width = (tree?48:44)*z;

            heightLimit = (tree?75:50)*z;

        }

    }

    const scale = Math.min(

        width/bounds.w,
        heightLimit/bounds.h

    );

    const dw = bounds.w*scale;
    const dh = bounds.h*scale;

    ctx.save();

    ctx.globalAlpha = opacity;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(

        entry.image,

        bounds.x,
        bounds.y,
        bounds.w,
        bounds.h,

        centre.x-dw/2,
        foot.y-dh,

        dw,dh

    );

    ctx.restore();

}

function highlight(renderer,b) {

    if (renderer.selected!==b.id) return;

    renderer.polygon(

        renderer.footprint(

            b.x,b.y,b.width,b.height

        ),

        'rgba(233,166,183,.15)',

        '#F7D5C5',

        2

    );

}

/* ==========================================
   07 — MISSING ARTWORK INDICATOR
   ========================================== */

function unavailable(renderer,b,loading=false) {

    const base = renderer.footprint(

        b.x,b.y,b.width,b.height

    );

    renderer.polygon(

        base,

        loading

            ? 'rgba(255,248,243,.35)'

            : 'rgba(233,166,183,.25)',

        loading?'#FFF8F3':'#C9788C',

        1

    );

    if (!loading && !missing.has(b.type)) {

        missing.add(b.type);

        console.warn(

            'Artwork mapping required:',b.type

        );

    }

}

/* ==========================================
   08 — WORLD CONNECTION
   ========================================== */

R.setWorld = function(world) {

    renderers.add(this);

    return oldSetWorld.call(this,world);

};

/* ==========================================
   09 — BUILDING RENDERER
   ========================================== */

R.drawBuilding = function(b) {

    const centre = this.project(

        b.x+b.width/2,
        b.y+b.height/2

    );

    const margin = Math.max(

        220,

        (b.width+b.height)*52*this.zoom

    );

    if (!this.visible(centre,margin)) return;

    let path = files[b.type];

    /* Connected fences retain their geometry */

    if (b.type.startsWith('land_')) {

        const item = TownLandscapeItems[

            b.type.slice(5)

        ];

        if (item?.fence) {

            return oldBuilding.call(this,b);

        }

    }

    /* Farm growth */

    const farm = this.world?.farm;

    const field = farm?.fields?.get(b.id);

    if (field && b.type!=='greenhouse') {

        if (!field.crop) {

            this.polygon(

                this.footprint(

                    b.x,b.y,b.width,b.height

                ),

                '#AE8B60',

                '#92734E',

                .6

            );

            highlight(this,b);

            return;

        }

        const mature =

            farm.stage(b.id)==='Ready to harvest';

        const cropName = mature

            ? crops[field.crop]||'youngVegetables'

            : 'youngCrops';

        path = library.crops[cropName];

    }

    const entry = ready(path);

    if (!entry) {

        unavailable(

            this,b,

            cache.get(path)?.status==='loading'

        );

        highlight(this,b);

        return;

    }

    drawSprite(this,entry,b);

    highlight(this,b);

    /* Livestock inside farm enclosures */

    const pen = farm?.pens?.get(b.id);

    if (pen?.animal) {

        const animal = ready(

            library.animals[pen.animal]

        );

        if (animal) {

            const count = Math.min(

                pen.count,b.width*b.height

            );

            for (let i=0;i<count;i++) {

                drawAnimal(

                    this,animal,

                    b.x+i%b.width+.5,

                    b.y+Math.floor(i/b.width)+.5

                );

            }

        }

    }

};

/* ==========================================
   10 — ANIMALS AND WILDLIFE
   ========================================== */

function drawAnimal(renderer,entry,x,y) {

    const p = renderer.project(x,y);

    const bounds = entry.bounds;

    const width = 22*renderer.zoom;

    const height = width*bounds.h/bounds.w;

    renderer.ctx.drawImage(

        entry.image,

        bounds.x,bounds.y,

        bounds.w,bounds.h,

        p.x-width/2,

        p.y-height,

        width,height

    );

}

R.drawWildlife = function() {

    const landscaping = this.world.landscaping;

    if (this.habitatOutlines) {

        this.ctx.save();

        this.ctx.setLineDash([5,4]);

        for (const h of landscaping.habitats.values()) {

            this.polygon(

                this.footprint(

                    h.x,h.y,h.width,h.height

                ),

                'rgba(247,213,197,.12)',

                '#FFF8F3',

                1.5

            );

        }

        this.ctx.restore();

    }

    const aliases = {

        blackHorse:'horse',
        greyHorse:'horse',
        foal:'horse'

    };

    for (const animal of landscaping.animals.values()) {

        const name = aliases[animal.type]||animal.type;

        const entry = ready(library.animals[name]);

        if (!entry) continue;

        drawAnimal(

            this,entry,

            animal.x+.5,

            animal.y+.5

        );

    }

};

/* ==========================================
   11 — CONSTRUCTION PREVIEWS
   ========================================== */

R.drawPreview = function() {

    const pending = this.world?.construction?.pending;

    if (!this.preview?.cells) return;

    for (const cell of this.preview.cells) {

        const p = typeof cell==='number'

            ? {

                x:cell%this.world.town.width,

                y:Math.floor(

                    cell/this.world.town.width

                )

            }

            : cell;

        this.polygon(

            this.footprint(p.x,p.y),

            this.preview.ok

                ? 'rgba(145,180,151,.38)'

                : 'rgba(222,100,120,.38)',

            this.preview.ok

                ? '#DDF3CF'

                : '#E97891',

            2

        );

    }

    if (!pending||pending.action==='remove') return;

    const footprint = this.world.construction.footprint();

    if (

        !footprint||

        footprint.x==null||

        footprint.y==null

    ) return;

    const entry = ready(files[pending.type]);

    if (!entry) return;

    drawSprite(

        this,entry,

        {

            ...footprint,

            type:pending.type

        },

        this.preview.ok?.8:.35

    );

};

/* ==========================================
   12 — CATALOGUE THUMBNAILS
   ========================================== */

function thumbnail(type) {

    const box = document.createElement('div');

    box.style.cssText =

        'width:100%;'+

        'min-height:100px;'+

        'display:grid;'+

        'place-items:center;';

    const canvas = document.createElement('canvas');

    canvas.width = 300;
    canvas.height = 200;

    canvas.style.cssText =

        'width:100%;'+

        'height:100px;'+

        'object-fit:contain;';

    const ctx = canvas.getContext('2d');

    box.appendChild(canvas);

    let path = files[type];

    if (type==='farmField'||type==='largeField') {

        path = library.crops.youngCrops;

    }

    const entry = load(path);

    function paint() {

        ctx.clearRect(0,0,300,200);

        if (entry?.status!=='ready') {

            ctx.fillStyle = '#987783';

            ctx.font = '16px sans-serif';

            ctx.textAlign = 'center';

            ctx.fillText(

                entry?.status==='loading'

                    ? 'Loading artwork'

                    : 'Artwork pending',

                150,100

            );

            return;

        }

        const b = entry.bounds;

        const scale = Math.min(

            285/b.w,

            190/b.h

        );

        const w = b.w*scale;
        const h = b.h*scale;

        ctx.imageSmoothingEnabled = true;

        ctx.imageSmoothingQuality = 'high';

        ctx.drawImage(

            entry.image,

            b.x,b.y,b.w,b.h,

            (300-w)/2,

            (200-h)/2,

            w,h

        );

    }

    paint();

    if (entry?.status==='loading') {

        entry.listeners.push(paint);

    }

    return box;

}

/* ==========================================
   13 — ARTWORK AUDIT
   ========================================== */

function audit() {

    const categories = {};

    for (const [folder,entries] of Object.entries(library)) {

        categories[folder] = Object.keys(entries).length;

    }

    return {

        version:'3.0.0',

        registeredFiles:Object.values(categories)

            .reduce((a,b)=>a+b,0),

        mappedBuildings:Object.keys(files).length,

        categories,

        loaded:[...cache.values()]

            .filter(e=>e.status==='ready').length,

        failed:[...cache.entries()]

            .filter(([p,e])=>e.status==='failed')

            .map(([p])=>p),

        missing:[...missing]

    };

}

/* ==========================================
   14 — PUBLIC INTERFACE
   ========================================== */

window.TownArtwork = Object.freeze({

    ...previous,

    version:'3.0.0',

    library,

    individualFiles:files,

    thumbnail,

    getImage(folder,name) {

        return ready(

            library[folder]?.[name]

        )?.image||null;

    },

    getSprite(folder,name) {

        return ready(

            library[folder]?.[name]

        );

    },

    resolve(folder,name) {

        const path = library[folder]?.[name];

        return path?BASE+path:null;

    },

    audit

});

console.info(

    'Everhaven — Artwork Engine V3 ready',

    audit()

);

})();
