
/* TOWN BUILDER V1.0
   POPULATION, EMPLOYMENT & COMMUNITY SIMULATION */

(() => {
'use strict';

const ECON = TownEconomyBuildings;

const BUILDINGS = Object.freeze({
    simPark:{
        name:'Village park',icon:'🌳',
        width:2,height:2,cost:180,
        kind:'leisure',jobs:1,
        leisure:12,attraction:4,upkeep:2
    },
    simPlayground:{
        name:'Playground',icon:'🛝',
        width:2,height:2,cost:250,
        kind:'leisure',jobs:1,
        leisure:15,attraction:2,upkeep:3
    },
    simMuseum:{
        name:'Heritage museum',icon:'🏛️',
        width:3,height:2,cost:850,
        kind:'tourism',jobs:4,
        education:8,leisure:15,
        attraction:12,upkeep:8
    },
    simLibrary:{
        name:'Public library',icon:'📚',
        width:2,height:2,cost:550,
        kind:'education',jobs:3,
        education:20,leisure:8,upkeep:5
    },
    simHospital:{
        name:'General hospital',icon:'🏥',
        width:4,height:3,cost:2500,
        kind:'healthcare',jobs:15,
        healthcare:100,upkeep:40
    },
    simUniversity:{
        name:'University',icon:'🎓',
        width:4,height:3,cost:3000,
        kind:'education',jobs:12,
        education:100,attraction:5,upkeep:35
    }
});

const SERVICES = {
    econSchool:{education:40},
    econClinic:{healthcare:35},
    econPolice:{police:50},
    econFire:{fire:50},
    econCafe:{leisure:8},
    econRestaurant:{leisure:15},
    econMarket:{shopping:25,leisure:10},
    econGrocer:{shopping:20},
    econClothingShop:{shopping:12},
    econFurnitureShop:{shopping:10},
    econBookshop:{shopping:10},
    econElectronicsShop:{shopping:10}
};

const REGIONAL = {
    education:6,healthcare:8,
    police:10,fire:10,
    shopping:4,leisure:6
};

const DIRS = [[1,0],[-1,0],[0,1],[0,-1]];
const clamp = n => Math.max(0,Math.min(100,n));

class TownSimulation {

    constructor(town,economy,transport,utilities){

        if([economy,transport,utilities]
            .some(m=>m.town!==town))
            throw Error('Simulation world mismatch');

        this.town=town;
        this.economy=economy;
        this.transport=transport;
        this.utilities=utilities;

        this.knownHomes=new Set();
        this.history=[];
        this.last=null;
        this.tourismRevenue=0;
        this.peoplePerHousehold=3;
        this.workersPerHousehold=2;

        for(const [id,d] of Object.entries(BUILDINGS)){
            if(!town.catalogue.has(id))
                town.register(id,d);
        }

        this.registerUtilityProfiles();
        this.sync();
    }

    registerUtilityProfiles(){

        for(const [id,d] of Object.entries(ECON)){
            if(d.kind!=='housing')continue;

            const demand=d.households*2;

            this.utilities.register(id,{
                power:{demand},
                water:{demand},
                sewage:{demand}
            });
        }

        this.utilities.register('econSolar',{
            power:{supply:50}
        });

        this.utilities.register('econWater',{
            water:{supply:60}
        });

        this.utilities.register('econSewage',{
            sewage:{supply:60}
        });
    }

    sync(){

        this.economy.sync();

        for(const b of this.town.buildings.values()){
            if(ECON[b.type]?.kind!=='housing')continue;

            if(!this.knownHomes.has(b.id)){
                this.economy.setOccupancy(b.id,0);
                this.knownHomes.add(b.id);
            }
        }

        for(const id of this.knownHomes){
            if(!this.town.buildings.has(id))
                this.knownHomes.delete(id);
        }
    }

    jobsFor(b){

        if(BUILDINGS[b.type])
            return BUILDINGS[b.type].jobs||0;

        const d=ECON[b.type];

        if(d?.kind==='retail')return 3;
        if(d?.kind==='business')
            return b.type==='econHotel'?8:4;
        if(d?.kind==='utility')return 2;
        if(d?.kind==='public')return 4;

        if(TownIndustryBuildings[b.type])return 6;

        const f=TownFarmBuildings[b.type];

        if(f?.kind==='field')return 2;
        if(f?.kind==='pen')return 2;
        if(f?.kind==='storage')return 1;

        return 0;
    }

    roadComponents(){

        const t=this.town;
        const roads=this.transport.layers.surface;
        const groups=new Map();

        const isRoad=k=>
            TownTransportTypes[roads.get(k)]?.family==='road';

        let id=0;

        for(const k of roads.keys()){

            if(!isRoad(k)||groups.has(k))continue;

            const queue=[k];
            groups.set(k,id);

            for(let i=0;i<queue.length;i++){

                const key=queue[i];
                const x=key%t.width;
                const y=Math.floor(key/t.width);

                for(const [dx,dy] of DIRS){

                    const a=x+dx,b=y+dy;

                    if(!t.inside(a,b))continue;

                    const next=t.key(a,b);

                    if(isRoad(next)&&!groups.has(next)){
                        groups.set(next,id);
                        queue.push(next);
                    }
                }
            }

            id++;
        }

        return groups;
    }

    roadAccess(b,groups){

        const t=this.town;
        const result=new Set();

        for(const key of b.cells){

            const x=key%t.width;
            const y=Math.floor(key/t.width);

            for(const [dx,dy] of DIRS){

                if(!t.inside(x+dx,y+dy))continue;

                const id=groups.get(t.key(x+dx,y+dy));

                if(id!==undefined)result.add(id);
            }
        }

        return result;
    }

    distance(a,b){

        const dx=Math.max(
            0,
            a.x-b.x-b.width+1,
            b.x-a.x-a.width+1
        );

        const dy=Math.max(
            0,
            a.y-b.y-b.height+1,
            b.y-a.y-a.height+1
        );

        return dx+dy;
    }

    commute(a,b,access){

        if(this.distance(a,b)<=5)return 'walking';

        for(const id of access.get(a.id)||[]){
            if(access.get(b.id)?.has(id))
                return 'road';
        }

        return null;
    }

    serviceReport(households){

        const capacity={...REGIONAL};

        for(const b of this.town.buildings.values()){

            const d=SERVICES[b.type]||BUILDINGS[b.type];

            if(!d)continue;

            for(const k of Object.keys(capacity))
                capacity[k]+=d[k]||0;
        }

        return Object.fromEntries(
            Object.entries(capacity).map(([key,n])=>[
                key,{
                    capacity:n,
                    demand:households,
                    coverage:households
                        ?Math.min(1,n/households):1
                }
            ])
        );
    }

    report(){

        this.sync();

        const buildings=[...this.town.buildings.values()]
            .sort((a,b)=>a.id-b.id);

        const homes=buildings.filter(
            b=>ECON[b.type]?.kind==='housing'
        );

        const households=this.economy.households();

        const population=households*this.peoplePerHousehold;
        const workforce=households*this.workersPerHousehold;

        const housingCapacity=homes.reduce(
            (n,b)=>n+ECON[b.type].households,0
        );

        const groups=this.roadComponents();

        const access=new Map(buildings.map(
            b=>[b.id,this.roadAccess(b,groups)]
        ));

        const workplaces=buildings.map(b=>({
            building:b,
            capacity:this.jobsFor(b),
            filled:0
        })).filter(j=>j.capacity>0);

        const jobs=workplaces.reduce(
            (n,j)=>n+j.capacity,0
        );

        const services=this.serviceReport(households);

        const quality=Object.values(services).reduce(
            (n,s)=>n+s.coverage,0
        )/Object.keys(services).length;

        const networks=['power','water','sewage']
            .map(k=>this.utilities.report(k));

        const housing=new Map();
        const commutes=[];

        let employed=0,walking=0,roadTravel=0;
        let happinessTotal=0,utilityTotal=0;

        // Allocate reachable jobs without double counting.

        for(const home of homes){

            const p=this.economy.properties.get(home.id);
            const workers=p.occupied*this.workersPerHousehold;

            let remaining=workers;

            const candidates=workplaces.map(j=>({
                job:j,
                mode:this.commute(home,j.building,access),
                distance:this.distance(home,j.building)
            })).filter(c=>c.mode)
              .sort((a,b)=>a.distance-b.distance);

            for(const c of candidates){

                const n=Math.min(
                    remaining,
                    c.job.capacity-c.job.filled
                );

                if(!n)continue;

                c.job.filled+=n;
                remaining-=n;
                employed+=n;

                if(c.mode==='walking')walking+=n;
                else roadTravel+=n;

                commutes.push({
                    home:home.id,
                    workplace:c.job.building.id,
                    mode:c.mode,
                    workers:n
                });
            }

            housing.set(home.id,{
                id:home.id,
                occupied:p.occupied,
                capacity:ECON[home.type].households,
                workers,
                employed:workers-remaining,
                candidates
            });
        }

        // Calculate local living conditions.

        for(const h of housing.values()){

            const utilityQuality=networks.reduce((n,r)=>{

                const u=r.buildings.get(h.id);

                return n+(u?.demand?u.served/u.demand:0);

            },0)/networks.length;

            h.accessibleVacancies=h.candidates.reduce(
                (n,c)=>n+c.job.capacity-c.job.filled,0
            );

            const employment=h.workers
                ?h.employed/h.workers
                :Math.min(1,h.accessibleVacancies/2);

            h.utilities=Math.round(utilityQuality*100);

            h.happiness=Math.round(clamp(
                35+
                employment*25+
                quality*20+
                utilityQuality*20-
                this.economy.householdTax*.7-
                this.economy.businessTax*.15
            ));

            happinessTotal+=h.happiness*h.occupied;
            utilityTotal+=h.utilities*h.occupied;

            delete h.candidates;
        }

        let attraction=0,beds=0,additionalUpkeep=0;

        for(const b of buildings){

            const d=BUILDINGS[b.type];

            attraction+=d?.attraction||0;
            additionalUpkeep+=d?.upkeep||0;

            if(b.type==='econHotel')beds+=12;
        }

        const visitors=Math.min(
            attraction,households*2+beds
        );

        return {
            day:this.economy.farm.day,
            households,population,housingCapacity,
            vacantHousing:housingCapacity-households,
            workforce,employed,
            unemployed:workforce-employed,
            jobs,vacancies:jobs-employed,
            happiness:households
                ?Math.round(happinessTotal/households):0,
            utilityCoverage:households
                ?Math.round(utilityTotal/households):0,
            services,housing,workplaces,commutes,
            walking,roadTravel,visitors,
            tourismIncome:visitors*4,
            accommodation:beds,additionalUpkeep
        };
    }

    migrate(report=this.report()){

        let arrivals=0,departures=0;

        for(const h of report.housing.values()){

            if(h.happiness<40&&h.occupied>0){

                this.economy.setOccupancy(
                    h.id,h.occupied-1
                );

                departures++;

            }else if(
                h.happiness>=65&&
                h.occupied<h.capacity&&
                h.accessibleVacancies>=
                    this.workersPerHousehold
            ){

                this.economy.setOccupancy(
                    h.id,h.occupied+1
                );

                arrivals++;

                // Refresh jobs before admitting another household.
                const updated=this.report();

                for(const row of report.housing.values()){
                    const next=updated.housing.get(row.id);
                    if(next)
                        row.accessibleVacancies=
                            next.accessibleVacancies;
                }
            }
        }

        return {arrivals,departures};
    }

    advance(days=1,{migration=true}={}){

        if(!Number.isSafeInteger(days)||days<1||days>365)
            return {ok:false,reason:'Invalid days'};

        for(let i=0;i<days;i++){

            const movement=migration
                ?this.migrate()
                :{arrivals:0,departures:0};

            const result=this.economy.advance(1);

            if(!result.ok)return result;

            const r=this.report();
            const finance=this.economy.last;

            this.town.cash+=r.tourismIncome;
            this.tourismRevenue+=r.tourismIncome;

            this.economy.arrears+=r.additionalUpkeep;

            const paid=this.economy.payBills();

            finance.tourism=r.tourismIncome;
            finance.income+=r.tourismIncome;
            finance.maintenance+=r.additionalUpkeep;
            finance.paid+=paid;
            finance.arrears=this.economy.arrears;

            finance.operatingNet=
                finance.income-finance.maintenance;

            finance.closingCash=this.town.cash;
            finance.cashChange=
                finance.closingCash-finance.openingCash;

            this.last={...r,...movement};

            this.history.unshift({
                day:r.day,
                population:r.population,
                happiness:r.happiness,
                employed:r.employed,
                visitors:r.visitors,
                ...movement
            });

            if(this.history.length>30)this.history.pop();

            if(movement.arrivals)
                this.economy.farm.note(
                    movement.arrivals+' households arrived.'
                );

            if(movement.departures)
                this.economy.farm.note(
                    movement.departures+' households left.'
                );
        }

        return {
            ok:true,
            day:this.economy.farm.day,
            report:this.last
        };
    }
}

window.TownSimulation=TownSimulation;
window.TownSimulationBuildings=BUILDINGS;

})();
