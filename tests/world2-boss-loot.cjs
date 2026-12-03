const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),root=path.resolve(__dirname,'..'),c={};c.window=c;vm.createContext(c);
const list=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...list,'world2-content','boss-combat'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
const C=c.DREAM_CONTENT,final=C.maps[19].enemies.find(e=>e.variant==='underbakedGhost'),first=C.maps.flatMap(m=>m.enemies).find(e=>e.type==='boss');
for(const boss of [first,final]){assert(C.dropProfile(boss).boss);assert.equal(C.dropProfile(boss).gearChance,1);for(let seed=1;seed<=200;seed++){let x=seed;const rng=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);const drops=C.rollDrops(boss,19,rng);const gear=drops.filter(([id])=>C.items[id].type==='equipment');assert.equal(gear.length,1);assert(['rare','unique'].includes(C.items[gear[0][0]].grade));}}
assert(!C.dropProfile(C.maps[10].enemies[0]).boss);assert(C.dropProfile(C.maps[10].enemies[0]).gearChance<1);
console.log('PASS both final bosses guarantee rare/unique gear across 400 seeded rolls; normal enemies unchanged');
