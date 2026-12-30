const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),root=path.resolve(__dirname,'..'),game=fs.readFileSync(path.join(root,'game.js'),'utf8');
const extract=name=>{const a=game.indexOf('    function '+name+'(');return game.slice(a,game.indexOf('\n    function ',a+5));};
const c={};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,'boss-combat.js'),'utf8'),c);vm.runInContext(fs.readFileSync(path.join(root,'combat-feedback.js'),'utf8'),c);
vm.runInContext(`var isBossFoe=e=>true,clock=0,view=()=>({left:-1e5,right:1e5,top:-1e5,bottom:1e5}),fx=()=>{},mark=()=>{},DREAM_BODY={kick(){},struck(){}},DREAM_MOTION_ART={creatures:{}},state={flags:{bossIntroduced:true},active:'ari'},player={x:1100,y:651,facing:1},GROUND=651,C={creatures:{boss:{size:200},w2_underbakedGhost:{size:240}}},rpg={hit(){}},settings={reducedMotion:true},audio={sfx(){},impact(){}},hitstop=0,shake=0,impacts=[],waves=[];function currentMap(){return {width:3600}}function floatText(){}function spark(){}function ring(){}function say(){}function damage(){}function defeat(e){e.dead=true}var DREAM_MOTION={falling(){return false}};var DREAM_COMBAT=window.DREAM_COMBAT;`+extract('hit')+extract('updateEnemy'),c);
const W=c.DREAM_COMBAT.weights;
for(const variant of [undefined,'underbakedGhost']){
 const e=c.DREAM_BOSS.initialize({type:variant?'w2_underbakedGhost':'boss',variant,x:900,y:651,floorY:651,face:1,elapsed:0,hurt:0,stun:0});e.phase='warn';e.phaseT=1.15;e.windup=1.15;e.zone={kind:'stomp',face:1,x:1100,from:900};
 c.hit(e,30,'charged',{weight:W.charged});assert.equal(e.phase,'warn');assert(e.zone);assert(e.windup>0);
 for(let i=0;i<72;i++){e.stun=.24;c.updateEnemy(e,1/60);}assert.equal(e.phase,'release','continuous hit-stun cannot freeze boss warning');c.hit(e,30,'charged',{weight:W.charged});assert.equal(e.phase,'release');
 for(let i=0;i<40;i++)c.updateEnemy(e,1/60);assert(['recover','transition'].includes(e.phase));assert(e.phaseT>=1.5);console.log('PASS protected warning/release and recovery under continuous pressure',variant||'boss');
}
// Optimistic always-in-range simulation; measures logic, not real human clear time.
for(const power of [3,8,18]){
 const e=c.DREAM_BOSS.initialize({type:'w2_underbakedGhost',variant:'underbakedGhost',x:900,y:651,floorY:651,face:1,elapsed:0,hurt:0,stun:0});let time=0,next=0,releases=0,prior=e.phase;
 while(!e.dead&&time<120){if(time>=next){c.hit(e,power,'light',{weight:W.light});next+=.38;}if(!e.dead)c.updateEnemy(e,1/60);if(e.phase==='release'&&prior!=='release')releases++;prior=e.phase;time+=1/60;}
 assert(e.dead);assert(releases>=1,'boss attacks at least once in tested damage bands');console.log(JSON.stringify({power,alwaysInRangeSeconds:+time.toFixed(2),bossReleases:releases}));
}
