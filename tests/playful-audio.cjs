const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),ctx={document:{hidden:false,addEventListener(){}},console};ctx.window=ctx;vm.createContext(ctx);
for(const file of ['audio-manifest.js','dream-sounds.js','audio-engine.js','combat-feedback.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx);
const E=ctx.DREAM_AUDIO_ASSETS.effects,S=ctx.DREAM_SOUNDS;
for(const [id,a] of Object.entries(E)){const d=fs.readFileSync(path.join(root,a.file));assert.equal(d.toString('ascii',0,4),'RIFF',id);}
for(const id in S.gain)assert(S.gain[id]>.05&&S.gain[id]<1.4,id);
let hero='ari',time=1,clock=()=>({hero,clock:time,playerX:0,theme:'beach',mode:'play'});const engine=new ctx.DreamAudioEngine({settings:{sound:true},getScene:clock});const part=()=>({connect(){},start(){},stop(){},playbackRate:{},pan:{},gain:{setTargetAtTime(){},cancelScheduledValues(){}}});engine.ctx={get currentTime(){return time},createBufferSource:part,createGain:part,createStereoPanner:part};engine.musicBus=part();engine.buffers.get=()=>({});
// The real play() decides what sounds; a name is taken only when it does.
let heard=[];const take=engine.take;engine.take=name=>{const id=take.call(engine,name);assert(E[id],name);heard.push(name);engine.clips.clear();return id;};
// every name the game can ask for has a sound, for both keepers
for(hero of ['ari','popo'])for(const kind in S.events){time+=2;heard=[];engine.sfx(kind);assert.deepEqual(heard,[S.events[kind][0].replace('{h}',hero)],kind);}
for(hero of ['ari','popo']){
 const f=action=>ctx.DREAM_COMBAT.fromWeapon({hero,grade:'unique',level:5,action}),blow=(action,...a)=>{time+=2;heard=[];engine.impact('sand',0,f(action),...a);return heard;};
 assert.deepEqual(blow('light'),['hit-1-'+hero]);assert.deepEqual(blow('light-2'),['hit-2-'+hero]);assert.deepEqual(blow('finisher'),['hit-3-'+hero]);
 for(const n of [1,2]){time+=2;heard=[];engine.impact('sand',0,ctx.DREAM_COMBAT.fromWeapon({hero,grade:'low',level:0,action:'charged',charge:n}));assert.deepEqual(heard,['hit-charged-'+n+'-'+hero]);}
 // met in the air: a light one; on the floor: only the floor's thump
 assert.deepEqual(blow('plunge'),['hit-2-'+hero]);assert.deepEqual(blow('plunge',true),[]);heard=[];engine.combatLanding(f('plunge'),true);assert.deepEqual(heard,['hit-plunge-'+hero]);
 for(const k of ['attack','control','guard']){time+=2;heard=[];engine.skillCast(f('skill-'+k));assert.deepEqual(heard,['skill-'+k+'-'+hero]);engine.impact('sand',0,f('skill-'+k));assert.equal(heard.length,1,'a skill sounds once');}
 heard=[];for(const w of [0,1,2,3])engine.burst(w,hero);assert.deepEqual(heard,['burst-in-'+hero,'burst-1-'+hero,'burst-2-'+hero,'burst-3-'+hero]);
 time+=9;heard=[];engine.purify();engine.purify();engine.purify(true);engine.purify(true,true);assert.deepEqual(heard,['purify-'+hero,'purify-bye','purify-short','boss-purify','boss-purify-calm']);
}
// a crowd gives one sound; blows in a row climb and stop climbing
time+=5;heard=[];const one=ctx.DREAM_COMBAT.fromWeapon({hero:'ari',grade:'low',level:0,action:'light'});engine.impact('sand',0,one);engine.impact('sand',0,one);assert.equal(heard.length,1);
for(let i=0;i<20;i++){time+=.4;engine.impact('sand',0,one);}assert.equal(engine.streak,S.streak.max);time+=2;engine.impact('sand',0,one);assert.equal(engine.streak,0);
console.log('PASS',Object.keys(E).length,'clips on disk;',Object.keys(S.events).length,'named sounds × 2 keepers; one sound per blow, skill and crowd; streak');
