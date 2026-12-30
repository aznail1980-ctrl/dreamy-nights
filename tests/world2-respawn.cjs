'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),root=path.resolve(__dirname,'..'),c={};c.window=c;vm.createContext(c);
const names=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...names,'world2-content','boss-combat'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
const game=fs.readFileSync(path.join(root,'game.js'),'utf8');
function extract(name){const start=game.indexOf('    function '+name+'('),end=game.indexOf('\n    function ',start+5);return game.slice(start,end);}
vm.runInContext('var C=DREAM_CONTENT,GROUND=651,state={flags:{},killed:[]},player={x:0},camera=0,cameraY=0,zoom=1,push=null,W=1440,H=810;window.dreamView=()=>({left:player.x-720,right:player.x+720,top:0,bottom:810});function currentMap(){return C.maps[state.map]}\n'+extract('canRespawnEnemy')+extract('makeEnemies')+extract('updateEnemy'),c);
let normals=0,bosses=0;
for(let map=10;map<20;map++){
 const defs=c.DREAM_CONTENT.maps[map].enemies;c.state.map=map;c.state.flags={};c.state.killed=defs.map(e=>e.id);
 assert(c.makeEnemies().every(e=>e.dead),'story kills persist before completion');
 for(const e of defs)if(e.repeatAfter)c.state.flags[e.repeatAfter]=true;
 const before=JSON.stringify(c.state.killed),live=c.makeEnemies();
 for(const e of live){
  if(!e.repeatAfter){bosses++;assert(e.dead);c.updateEnemy(e,60);assert(e.dead,'boss stays cleared');continue;}
  normals++;assert(!e.dead,'completed map repopulates');e.dead=true;e.hp=0;e.purification={};c.player.x=e.home;c.updateEnemy(e,30);assert(e.dead,'no spawn beside player');c.player.x=e.home+1000;c.updateEnemy(e,.1);assert(!e.dead);assert.equal(e.hp,e.max);assert.equal(e.x,e.home);assert(!e.purification);
  e.dead=true;e.respawn=28;c.updateEnemy(e,27);assert(e.dead);c.updateEnemy(e,1);assert(!e.dead,'repeat cycle');
 }
 assert.equal(JSON.stringify(c.state.killed),before,'story records unchanged');
 c.state.flags={w2_completed:true};assert(c.makeEnemies().every(e=>e.dead===!e.repeatAfter),'completed save migration');
}
assert(normals>20);assert.equal(bosses,2);assert(c.canRespawnEnemy({wild:true,type:'sand'}));assert(!c.canRespawnEnemy({wild:true,type:'boss'}));
console.log(`PASS ${normals} regular enemies, ${bosses} permanent bosses, mission gating, 28s timer, proximity safety, repeat cycles and saved progress`);
