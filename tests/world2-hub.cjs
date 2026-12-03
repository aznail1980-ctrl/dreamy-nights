const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),c={};c.window=c;vm.createContext(c);
const list=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...list,'world2-content','world2-routes','world2-system'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);

const C=c.DREAM_CONTENT;
assert.equal(C.exits[11].length,4);
assert.deepEqual(Array.from(C.exits[11],e=>e.to).sort((a,b)=>a-b),[10,12,16,19]);
assert.equal(C.exits[12].find(e=>e.to===13).gate,'w2_coldOvenAlley');
assert.equal(C.exits[13].find(e=>e.to===12).arrivalY,651);
for(const map of [15,18])assert(C.exits[map].some(e=>e.to===11),'return shortcut');
function pathTo(from,to,flags){const seen=new Set([from]),queue=[from];while(queue.length){const m=queue.shift();if(m===to)return true;for(const e of C.exits[m])if((!e.gate||flags[e.gate])&&!seen.has(e.to)){seen.add(e.to);queue.push(e.to);}}return false;}
const flags={ovenRouteReady:true};let previous=10;
for(const q of c.DREAM_WORLD2_CONTENT.quests){assert(pathTo(previous,q.map,flags),'next story reachable: '+q.id);flags[q.flag]=true;previous=q.map;}
for(let from=10;from<20;from++)for(let to=10;to<20;to++)assert(pathTo(from,to,flags),'post-ending free exploration');
for(let map=10;map<20;map++)for(const e of C.exits[map])assert(e.x>=0&&e.x<=C.maps[map].width,'portal within map');
assert(C.maps[11].ladders.every(l=>C.maps[11].platforms.some(p=>p.y===l.top&&l.x>=p.x&&l.x<=p.x+p.w)));
console.log('PASS four hub exits, story gate order, return shortcuts, all regions revisitable, low terrace anchors');
