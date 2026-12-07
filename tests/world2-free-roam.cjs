const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),root=path.resolve(__dirname,'..'),c={};c.window=c;vm.createContext(c);
const names=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...names,'world2-content','world2-system','world2-free-roam'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
const P=c.DREAM_W2_PATROL,W=c.DREAM_WORLD2,s={map:12,flags:{},rpg:{fragments:0,inventory:{w2Flour:16}}};W.initialize(s);const normal=map=>c.DREAM_CONTENT.maps[map].enemies.find(e=>e.repeatAfter);
assert(!P.record(s,normal(12)));assert(!P.exchange(s));s.flags.w2_completed=true;
for(const map of [12,14,16]){s.map=map;assert(P.record(s,normal(map)));assert(!P.record(s,normal(map)));}
assert(P.ready(s));assert.equal(W.target(s).map,11);const raw=JSON.parse(JSON.stringify(s));W.initialize(s,raw);assert(P.ready(s));
assert(P.claim(s,0));assert.equal(s.rpg.fragments,8);assert(!P.claim(s,0));assert.deepEqual(Array.from(P.maps(s)),[13,17,18]);
s.map=13;assert(!P.record(s,{variant:'underbakedGhost'}));for(const map of [13,17,18]){s.map=map;P.record(s,normal(map));}assert(P.claim(s,1));assert.equal(s.rpg.fragments,16);
assert(P.exchange(s));assert.equal(s.rpg.inventory.w2Flour,8);assert(P.exchange(s));assert(!P.exchange(s));assert.equal(s.rpg.fragments,24);
s.rpg.fragments=100000000;s.rpg.inventory.w2Flour=8;assert(!P.exchange(s));assert.equal(s.rpg.inventory.w2Flour,8);
W.initialize(s,{w2:{patrol:{round:1,visited:[12,13,13,99]}}});assert.deepEqual(Array.from(s.w2.patrol.visited),[13]);
// Normal loot still includes gear and ingredients; postgame never reduces XP.
let gear=0,flour=0;let seed=21;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<1000;i++){const e=normal(16);for(const [id]of c.DREAM_CONTENT.rollDrops(e,16,rng)){if(c.DREAM_CONTENT.items[id].type==='equipment')gear++;if(id==='w2Flour')flour++;}assert(c.DREAM_CONTENT.creatures[e.type].exp>0);}
assert(gear>100&&flour>500);console.log('PASS alternate routes, unique region stamps, save restore, claim replay guard, material exchange limits, boss exclusion; 1000 kills:',{gear,flour});

const routeState={map:14,flags:{w2_completed:true},rpg:{fragments:0,inventory:{}}};W.initialize(routeState);for(const key of c.DREAM_CONTENT.worldFlags)routeState.flags[key]=true;assert.equal(P.nextMap(routeState),14);routeState.w2.patrol.visited=[14];assert.equal(P.nextMap(routeState),12);console.log('PASS current-region priority and shorter unlocked route');

for(const [map,round] of [[13,1],[14,0],[18,1]]){routeState.map=map;routeState.w2.patrol={round,visited:[]};assert.equal(W.target(routeState).y,normal(map).y,'patrol marker uses real platform height');assert.match(P.label(routeState),/1마리/);}console.log('PASS elevated patrol targets and exact completion wording');
