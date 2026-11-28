/* ==========================================
   BUTTERCUP VALLEY
   PHASE 14.4 — ARTWORK REGISTRY V2.1
   ========================================== */

(() => {

'use strict';

const BASE = './v2/';
const previous = window.TownArtwork;
const R = TownRenderer.prototype;

const oldBuilding = R.drawBuilding;
const oldPreview = R.drawPreview;
const oldSetWorld = R.setWorld;

const files = Object.create(null);
const library = Object.create(null);
const cache = new Map();
const renderers = new Set();

// ==========================================
// 01 — PERMANENT ARTWORK LIBRARY
// ==========================================

function register(folder, names) {

    library[folder] = Object.create(null);

    for (const name of names.trim().split(/\s+/)) {

        const path = folder + '/' + name + '.webp';

        library[folder][name] = path;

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

// ==========================================
// 02 — BUILDING ID MAPPINGS
// ==========================================

function map(id, folder, name = id) {

    const path = library[folder]?.[name];

    if (!path) {

        console.warn(
            'Invalid artwork mapping:',
            id, folder, name
        );

        return;

    }

    files[id] = path;

}

function mapCategory(folder) {

    for (const name of Object.keys(library[folder])) {

        map(name, folder);

    }

}

// Existing and future building artwork.

[
    'housing',
    'commercial',
    'civic',
    'education',
    'healthcare',
    'recreation',
    'utilities',
    'farming',
    'industry',
    'landscaping',
    'transport',
    'aviation',
    'waterfront',
    'sports',
    'funfair',
    'tourism',
    'culture',
    'heritage',
    'zoo',
    'military',
    'prisons'

].forEach(mapCategory);

// Existing engine IDs with different filenames.

map('econCouncil', 'civic', 'councilOffice');

map('econClinic', 'civic');
map('econPolice', 'civic');
map('econFire', 'civic');

map('econSchool', 'education');
map('simLibrary', 'education');
map('simUniversity', 'education');

map('simMuseum', 'civic');
map('simHospital', 'healthcare', 'econHospital');

map('econSolar', 'utilities', 'solarPower');
map('econWater', 'utilities', 'waterTower');
map('econSewage', 'utilities', 'sewageTreatment');
map('econLandfill', 'utilities', 'landfill');

map('industryDairy', 'industry', 'dairyFactory');
map('industrySawmill', 'industry', 'sawmill');

map('industryBakery', 'commercial');

map('land_flowerBed', 'landscaping', 'land_tulip');

// ==========================================
// 03 — CROP ARTWORK
// ==========================================

const crops = {

    wheat: 'wheat',
    corn: 'corn',
    lavender: 'lavender',
    strawberry: 'strawberry',
    sunflower: 'sunflowers',
    apple: 'appleTree',
    olive: 'oliveTree',
    grape: 'grapeVines',
    tomato: 'tomatoes',
    orange: 'orangeTree'

};

// ==========================================
// 04 — LAZY ARTWORK LOADER
// ==========================================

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
        status: 'loading',
        listeners: []

    };

    cache.set(path, entry);

    function finish(status) {

        entry.status = status;

        for (const callback of entry.listeners.splice(0)) {

            try {

                callback();

            } catch (error) {

                console.warn(error);

            }

        }

        redraw();

    }

    image.onload = () => finish('ready');

    image.onerror = () => {

        console.warn('V2 artwork unavailable:', path);

        finish('failed');

    };

    image.src = BASE + path;

    return entry;

}

function ready(path) {

    const entry = load(path);

    return entry?.status === 'ready'
        ? entry.image
        : null;

}

function getImage(folder, name) {

    return ready(library[folder]?.[name]);

}

// ==========================================
// 05 — ARTWORK POSITION AND SCALE
// ==========================================

function drawSprite(renderer, image, building, opacity = 1) {

    const ctx = renderer.ctx;
    const zoom = renderer.zoom;

    const w = Math.max(1, building.width || 1);
    const h = Math.max(1, building.height || 1);

    const centre = renderer.project(

        building.x + w / 2,
        building.y + h / 2

    );

    const foot = renderer.project(

        building.x + w,
        building.y + h

    );

    let targetWidth = (w + h) * 26 * zoom * 0.98;

    let heightLimit = Infinity;

    if (building.type.startsWith('land_')) {

        const item = TownLandscapeItems[
            building.type.slice(5)
        ];

        if (item) {

            const tree = item.category === 'Trees';

            targetWidth = (tree ? 45 : 40) * zoom;

            heightLimit = (

                tree ? 56 :
                item.id === 'lamp' ? 42 : 35

            ) * zoom;

        }

    }

    const scale = Math.min(

        targetWidth / image.naturalWidth,
        heightLimit / image.naturalHeight

    );

    const dw = image.naturalWidth * scale;
    const dh = image.naturalHeight * scale;

    ctx.save();

    ctx.globalAlpha = opacity;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(

        image,
        centre.x - dw / 2,
        foot.y - dh,
        dw,
        dh

    );

    ctx.restore();

}

// ==========================================
// 06 — WORLD CONNECTION
// ==========================================

R.setWorld = function (world) {

    renderers.add(this);

    return oldSetWorld.call(this, world);

};

// ==========================================
// 07 — BUILDING RENDERER
// ==========================================

R.drawBuilding = function (building) {

    const centre = this.project(

        building.x + building.width / 2,
        building.y + building.height / 2

    );

    const margin = Math.max(

        220,
        (building.width + building.height)
        * 52 * this.zoom

    );

    if (!this.visible(centre, margin)) return;

    let path = files[building.type];

    // Keep connected fences using their
    // existing network renderer.

    if (building.type.startsWith('land_')) {

        const item = TownLandscapeItems[
            building.type.slice(5)
        ];

        if (item?.fence) {

            return oldBuilding.call(this, building);

        }

    }

    const farm = this.world?.farm;

    const field = farm?.fields?.get(building.id);

    if (field && building.type !== 'greenhouse') {

        if (farm.stage(building.id) !== 'Ready to harvest') {

            return oldBuilding.call(this, building);

        }

        path = library.crops[crops[field.crop]];

    }

    const image = ready(path);

    if (!image) {

        return oldBuilding.call(this, building);

    }

    drawSprite(this, image, building);

    if (this.selected === building.id) {

        this.polygon(

            this.footprint(

                building.x,
                building.y,
                building.width,
                building.height

            ),

            null,
            '#fff3ac',
            2

        );

    }

};

// ==========================================
// 08 — CONSTRUCTION PREVIEWS
// ==========================================

R.drawPreview = function () {

    const pending = this.world?.construction?.pending;

    if (!pending || pending.action === 'remove') {

        return oldPreview.call(this);

    }

    const footprint = this.world.construction.footprint();

    if (

        !footprint ||
        footprint.x == null ||
        footprint.y == null ||
        !this.preview?.cells

    ) {

        return oldPreview.call(this);

    }

    const image = ready(files[pending.type]);

    if (!image) {

        return oldPreview.call(this);

    }

    for (const cell of this.preview.cells) {

        const point = typeof cell === 'number'

            ? {

                x: cell % this.world.town.width,

                y: Math.floor(
                    cell / this.world.town.width
                )

            }

            : cell;

        this.polygon(

            this.footprint(point.x, point.y),

            this.preview.ok
                ? 'rgba(216,255,156,.42)'
                : 'rgba(255,91,80,.45)',

            this.preview.ok
                ? '#e4ffb1'
                : '#ff7b70',

            2

        );

    }

    drawSprite(

        this,
        image,

        {

            ...footprint,
            type: pending.type

        },

        this.preview.ok ? 0.75 : 0.35

    );

};

// ==========================================
// 09 — CONSTRUCTION THUMBNAILS
// ==========================================

function thumbnail(type) {

    const path = files[type];

    if (!path) {

        return previous.thumbnail(type);

    }

    const box = document.createElement('div');

    box.style.width = '100%';

    const entry = load(path);

    function paint() {

        if (entry.status !== 'ready') return;

        const image = document.createElement('img');

        image.src = entry.image.src;

        image.alt = TownDescribeBuilding(type).name;

        image.style.cssText =

            'width:100%;' +
            'height:78px;' +
            'object-fit:contain;' +
            'display:block;';

        box.replaceChildren(image);

    }

    if (entry.status === 'ready') {

        paint();

    } else {

        box.appendChild(previous.thumbnail(type));

        if (entry.status === 'loading') {

            entry.listeners.push(paint);

        }

    }

    return box;

}

// ==========================================
// 10 — ARTWORK DIAGNOSTICS
// ==========================================

function audit() {

    const categories = {};

    for (const [folder, entries] of Object.entries(library)) {

        categories[folder] = Object.keys(entries).length;

    }

    const entries = [...cache.entries()];

    return {

        version: '2.1.0',

        registeredFiles: Object.values(categories)
            .reduce((a, b) => a + b, 0),

        mappedBuildings: Object.keys(files).length,

        categories,

        loaded: entries.filter(
            ([path, e]) => e.status === 'ready'
        ).length,

        loading: entries.filter(
            ([path, e]) => e.status === 'loading'
        ).length,

        failed: entries.filter(
            ([path, e]) => e.status === 'failed'
        ).map(([path]) => path)

    };

}

// ==========================================
// 11 — PUBLIC ARTWORK INTERFACE
// ==========================================

for (const folder of Object.keys(library)) {

    Object.freeze(library[folder]);

}

window.TownArtwork = Object.freeze({

    ...previous,

    version: '2.1.0',

    library: Object.freeze(library),

    individualFiles: Object.freeze(files),

    thumbnail,

    getImage,

    resolve(folder, name) {

        const path = library[folder]?.[name];

        return path ? BASE + path : null;

    },

    audit

});

console.info(

    'Buttercup Valley — V2.1 artwork registry ready',

    audit()

);

})();
