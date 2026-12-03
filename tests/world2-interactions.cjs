'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),c={};c.window=c;vm.createContext(c);
const list=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...list,'world2-content','world2-routes','world2-system'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
let state={map:10,flags:{ovenRouteReady:true},light:0,xp:0,killed:[],hp:1},mode='play',pending=null,buttons=[],body='',saves=0;
const bag={},notices=[],seen=[];const player={x:360,y:651};c.DREAM_WORLD2.initialize(state);
c.document={querySelectorAll(){return buttons;}};
const api={get state(){return state},get mode(){return mode},player,maxHP:()=>6,
 dialogue(key,done){assert.equal(mode,'play');mode='dialogue';pending=done;seen.push(key);},
 add(id,n){bag[id]=(bag[id]||0)+n;},own:id=>bag[id]||0,save(){saves++;},refresh(){if(!state.growth)c.DREAM_PROGRESS.initialize(state);c.DREAM_PROGRESS.sync(state);},toast(t){notices.push(t);},
 openModal(kind,title,html){mode='modal';body=html;buttons=[0,1].map(i=>({dataset:{w2Choice:String(i)}}));},closeModal(){mode='play';}};
let world=c.createDreamWorld2(api);
function use(id,resonance=false){const o=world.objects.find(o=>o.id===id);assert(o,id);state.map=o.map;Object.assign(player,{x:o.x,y:o.y});c.DREAM_W2_ROUTES.sync(state);world.interact(o,resonance);}
function done(id){assert.equal(seen.at(-1),'w2-'+id);assert(pending);const cb=pending;pending=null;mode='play';cb();const light=state.light;cb();assert.equal(state.light,light,'no duplicate completion reward');assert(state.flags['w2_'+id]);}
function kill(map,variant){state.map=map;c.DREAM_W2_ROUTES.sync(state);state.killed.push(...c.DREAM_CONTENT.maps[map].enemies.filter(e=>!variant||e.variant===variant).map(e=>e.id));}
function reload(){const raw=JSON.parse(JSON.stringify(state));state=raw;c.DREAM_WORLD2.initialize(state,raw);mode='play';pending=null;world=c.createDreamWorld2(api);}
use('anchor');assert.equal(pending,null);use('anchor',true);done('mongleDepart');
use('basket');done('madeleineStow');kill(10,'flourPuff');world.tick(.1);done('proofingYard');
use('bongsun');done('coldPlaza');use('oven0',true);assert.equal(state.w2.ovens,0,'no fire without ember');
use('ember');use('oven1',true);assert.equal(state.w2.ovens,0,'order enforced');for(let i=0;i<4;i++)use('oven'+i,true);done('coldOvenAlley');
use('snow');assert.equal(pending,null);world.strike('charged');use('snow');done('sugarSnowSlope');
use('baguette');assert.equal(pending,null);for(const seal of c.DREAM_W2_ROUTES.seals){Object.assign(player,{x:seal.x,y:seal.y,grounded:true});world.strike('plunge');}use('baguette');done('chocoCave');
use('scale');assert.equal(mode,'play');assert.equal(pending,null,'cannot finish before finding memories');
for(const i of [2,0,1]){use('recipeClue'+i);assert.equal(mode,'dialogue');assert(!state.w2.recipeClues.includes(i));const cb=pending;pending=null;mode='play';cb();const count=state.w2.scales;cb();assert.equal(state.w2.scales,count,'memory reward is idempotent');reload();assert(state.w2.recipeClues.includes(i),'found memory persists');}
use('scale');
assert(pending);reload();use('scale');assert.notEqual(mode,'modal','completed scale must resume dialogue after reload');done('halfRecipe');assert.equal(bag.w2Recipe,1);
use('roller');assert.equal(pending,null);for(let i=0;i<5;i++){use('butter'+i);use('butter'+i);}assert.equal(bag.w2Butter,5,'no duplicate material');kill(16,'whipAvalanche');use('roller');assert.equal(pending,null,'button does not push roller');
Object.assign(player,{x:3500-175,y:431,grounded:true,vx:0});world.tick(1);assert.equal(state.w2.rollerProgress,0,'standing still does not push');player.vx=150;mode='dialogue';world.tick(1);assert.equal(state.w2.rollerProgress,0);mode='play';world.tick(1);assert.equal(state.w2.rollerProgress,150);reload();assert.equal(state.w2.rollerProgress,150);state.map=16;
for(let i=0;i<30&&!state.w2.roller;i++){const o=world.objects.find(o=>o.id==='roller');Object.assign(player,{x:o.x-175,y:431,grounded:true,vx:150});world.tick(.2);}assert(state.w2.roller);assert.equal(pending,null,'finish requires investigating completed roller');use('roller');done('pretzelMill');
use('grey');assert.equal(pending,null);for(let i=0;i<3;i++){use('jar'+i);assert.equal(mode,'play');assert.equal(state.w2.jars[i],0);use('jar'+i,true);assert.equal(state.w2.jars[i],1);use('jar'+i,true);assert.equal(state.w2.jars[i],1,'early press must not finish or reset');mode='dialogue';world.tick(3);assert.equal(state.w2.jarHeat[i],0,'dialogue pauses warming');mode='play';world.tick(1);reload();assert.equal(state.w2.jarHeat[i],1,'warming saved');state.map=17;world.tick(2);use('jar'+i,true);assert.equal(state.w2.jars[i],2);}reload();use('grey');done('yeastCellar');
use('tables',true);assert.equal(pending,null,'fight gate');kill(18);use('tables');assert.equal(pending,null,'resonance gate');use('backstage');assert.equal(pending,null,'closed door cannot finish');use('tables',true);assert.equal(pending,null,'resonance must animate before story');mode='dialogue';world.tick(3);assert.equal(state.w2.pomiCharge,0);mode='play';world.tick(1);assert.equal(state.w2.pomiCharge,1);player.x+=300;world.tick(3);assert.equal(state.w2.pomiCharge,1,'walking away pauses charge');reload();use('tables',true);world.tick(1);assert(state.w2.pomi);assert.equal(pending,null,'open door still needs investigation');reload();use('backstage');done('emptyFinal');
use('bongsun');done('porridgeEntry');const butter=bag.w2Butter;bag.w2Butter=0;use('workshop');assert.equal(pending,null,'ingredient gate');bag.w2Butter=butter;use('workshop');done('preheat');
use('ovenClose',true);assert.equal(pending,null,'boss gate');kill(19,'underbakedGhost');use('ovenClose');assert.equal(pending,null);use('ovenClose',true);done('underbakedGhost');
use('bongsun');done('twoApplications');assert(state.flags.w2_completed);assert.equal(state.light,15*35);assert.equal(state.xp,15*12);assert.equal(bag.w2Applications,1);assert.equal(bag.w2Madeleine,3);reload();use('bongsun');assert.equal(state.hp,6);assert.equal(pending,null);assert.equal(bag.w2Applications,1);
console.log('PASS 15 quest interactions, memory exploration and repeat recovery, action/material/boss gates, reload after last clue, single rewards and ending reload. Saves:',saves);
// Guidance follows unfinished objectives, not the generic map center.
function atQuest(id){const index=c.DREAM_WORLD2_CONTENT.quests.findIndex(q=>q.id===id);state={map:c.DREAM_WORLD2_CONTENT.quests[index].map,flags:{},killed:[],light:0,xp:0};c.DREAM_WORLD2_CONTENT.quests.slice(0,index).forEach(q=>state.flags[q.flag]=true);c.DREAM_WORLD2.initialize(state);}
atQuest('pretzelMill');assert.equal(c.DREAM_WORLD2.target(state).x,650);state.w2.butter=[0,1,2,3,4];assert.equal(c.DREAM_WORLD2.target(state).kind,'enemy');kill(16,'whipAvalanche');assert.equal(c.DREAM_WORLD2.target(state).x,3500);
atQuest('yeastCellar');assert.equal(c.DREAM_WORLD2.target(state).x,750);state.w2.jars=[2,0,2];assert.equal(c.DREAM_WORLD2.target(state).x,1800);state.w2.jars=[2,2,2];assert.equal(c.DREAM_WORLD2.target(state).x,3350);
atQuest('underbakedGhost');assert.equal(c.DREAM_WORLD2.target(state).kind,'enemy');kill(19,'underbakedGhost');assert.equal(c.DREAM_WORLD2.target(state).kind,'story');assert.equal(c.DREAM_WORLD2.target(state).x,1800);
console.log('PASS objective guidance follows remaining materials, jars, boss and final resonance.');

// Old saves used an ordered counter; preserve each already resolved clue.
const migrated={};c.DREAM_WORLD2.initialize(migrated,{w2:{scales:2}});assert.equal(JSON.stringify(migrated.w2.recipeClues),'[0,1]');
c.DREAM_WORLD2.initialize(migrated,{w2:{recipeClues:[2,2,-1,9,0]}});assert.equal(JSON.stringify(migrated.w2.recipeClues),'[2,0]');assert.equal(migrated.w2.scales,2);
console.log('PASS old clue-counter migration and invalid/duplicate clue filtering');

// Rest is safe-location recovery, never an inventory reward.
state.hp=1;const beforeBag=JSON.stringify(bag),threat=c.DREAM_CONTENT.maps[17].enemies[0],originalX=threat.x;threat.x=300;use('cellarRest');assert.equal(state.hp,1,'nearby living enemy blocks rest');threat.x=originalX;use('cellarRest');assert.equal(state.hp,6);use('cellarRest');assert.equal(JSON.stringify(bag),beforeBag,'rest grants no repeatable items');console.log('PASS safe rest heals and never grants supplies; nearby threat blocks it');

atQuest('coldOvenAlley');use('snow');world.strike('charged');assert(!state.w2.snow,'early story cannot clear snow');atQuest('sugarSnowSlope');use('snow');world.strike('normal');assert(!state.w2.snow);player.y+=200;world.strike('charged');assert(!state.w2.snow,'wrong floor cannot clear snow');player.y-=200;world.strike('charged');assert(state.w2.snow);const snowSaves=saves;world.strike('charged');assert.equal(saves,snowSaves,'repeated strikes do not repeat reward or save');assert.equal(c.DREAM_WORLD2.target(state).y,431);console.log('PASS snow story gate, attack type, floor distance, repeat safety and target elevation');
