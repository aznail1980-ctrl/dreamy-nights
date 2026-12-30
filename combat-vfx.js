'use strict';
/* v4.52 hand-built impact sheets (tools/build-combat-vfx.py → assets/vfx-v452).
   Each attack kind and skill stage has its own drawing; the older vector impact
   stays as the fallback until a sheet has loaded, and still draws the swing trail.
   Since 4.53 the drawings come from dream-fx.js; set DREAM_VFX_OLD=true before this file loads to get the sheets back. */
(() => {
 const R=DreamRenderer.prototype, vector=R.drawHitEffects;
 const VERSION='4.52.0', DIR='assets/vfx-v452/';
 // frames, frame w×h, anchor (fraction of the frame that lands on the hit point), on-screen scale, mirrored by facing
 const sheet=(frames,w,h,ax,ay,scale,mirror=true)=>({frames,w,h,ax,ay,scale,mirror});
 const SHEETS={
  'light-1':sheet(6,320,320,.72,.5,.55),'light-2':sheet(6,320,320,.72,.5,.55),
  finisher:sheet(7,384,384,.7,.5,.6),
  'charged-1':sheet(8,448,448,.64,.5,.64),'charged-2':sheet(10,512,512,.64,.5,.74),
  plunge:sheet(8,448,320,.5,.8,.6,false),
  burst:sheet(10,640,640,.5,.5,1,false)
 };
 for(const st of [1,2,3]){
  SHEETS['skill-attack-'+st]=sheet(8,448,384,.68,.5,.56+st*.04);
  SHEETS['skill-guard-'+st]=sheet(8,384,384,.5,.52,.62,false);
  SHEETS['skill-control-'+st]=sheet(8,384,384,.5,.52,.48+st*.03,false);
 }
 const images=new Map();
 function image(key){
  let im=images.get(key);
  if(!im){im=new Image();im.decoding='async';im.src=DIR+key+'.webp?v='+VERSION;images.set(key,im);}
  return im.complete&&im.naturalWidth?im:null;
 }
 let warmed='';
 function warm(hero){ // fetch the active hero's sheets once, before the first hit needs them
  if(warmed===hero)return;warmed=hero;
  for(const id of Object.keys(SHEETS))image(hero+'-'+id);
 }
 const drawSheets=function(r){
  const c=this.ctx,hero=r.state?.active==='popo'?'popo':'ari',fallback=[];
  warm(hero);
  for(const v of r.impacts||[]){
   const f=v.feedback, spec=f?.fx&&SHEETS[f.fx], im=spec&&image((f.hero||hero)+'-'+f.fx);
   if(!im){fallback.push(v);continue;}
   const age=Math.min(.999,Math.max(0,1-v.life/v.max)), i=Math.floor(age*spec.frames);
   const w=spec.w*spec.scale, h=spec.h*spec.scale, flip=spec.mirror&&(v.dir||1)<0?-1:1;
   const y=f.fx==='plunge'?(v.floorY??v.y):v.y;
   c.save();c.translate(v.x,y);c.scale(flip,1);
   if(r.settings?.reducedMotion)c.globalAlpha=.85;
   c.drawImage(im,i*spec.w,0,spec.w,spec.h,-w*spec.ax,-h*spec.ay,w,h);
   // Weapon grade keeps its small colored stars on top of the hero's impact.
   if(f.rank>=2&&f.fx!=='burst'&&!f.fx.startsWith('skill-guard'))for(let k=0;k<Math.min(5,2+Math.floor(f.level/2));k++){const a=k*2.4;this.star(Math.cos(a)*w*.32,Math.sin(a)*h*.22,3+f.rank,f.color,age);}
   c.restore();
  }
  vector.call(this,{...r,impacts:fallback});
 };
 const F=window.DREAM_FX, coarse=matchMedia('(pointer:coarse)').matches;
 const WORRY=['sea','leaf','sea','night','night','sea','leaf','night','night','sea']; // by map; from 10 on it is the oven town
 // Where each drawing is fullest, moved next to the blow: [ari, popo] ms after it is called. The end stays where it was.
 const FULL={finisher:[50,50],'charged-1':[50,50],'charged-2':[50,50],plunge:[50,50],'skill-control':[100,50],'skill-guard':[100,100],burst:[640,640]};
 const early=(kind,hero,t)=>{
  // the hammer has to come down first: nothing for .14 s, then catch up with the second blow at .40
  if(kind==='skill-attack'&&hero==='popo')return t<.14?-1:t<.17?(t-.14)*5:t<.4?.15+(t-.17)/.23*.25:t;
  const f=FULL[kind];if(!f)return t;const [,peak,end]=F.TIME[kind],p=f[hero==='popo'?1:0],ms=t*1000;return(ms<p?ms/p*peak:peak+(ms-p)/(end-p)*(end-peak))/1000;};
 // Everything on screen this frame, each with the one clock that draws it.
 function scene(r){
  const list=[],p=r.player,hero=r.state.active==='popo'?'popo':'ari',worry=r.state.map>9?'oven':WORRY[r.state.map]||'night';
  const heightOf=e=>window.DREAM_MOTION_ART.creatures[e.variant||e.type]?.height||90;
  for(const v of r.impacts||[]){
   const f=v.feedback,o={kind:v.look||f?.look,hero:f?.hero||hero,stage:v.stage||f?.stage||1,t:v.max-v.life,max:v.max,x:v.x,y:v.y,seed:v.seed,dir:v.dir,range:v.range,size:v.size,zoom:v.zoom,dim:v.dim,count:v.count,grade:f&&!v.look?f:null};
   if(v.target){ // wraps a foe: moves with it, and waits while the foe is still held
    const e=v.target,floor=e.floorY??651;o.x=e.x;o.y=floor-42;
    if(o.hero==='popo')o.lift=Math.max(0,floor-e.y);else if(o.t>.62)o.t=e.boundT>0?.62:Math.max(.72,.95-v.life);
   }
   o.t=early(o.kind,o.hero,o.t);if(o.t>=0)list.push(o);
  }
  for(const e of r.enemies)if(e.dead&&e.purification&&e.fade>0){
   const big=e.type==='boss'||DREAM_BOSS.is(e),h=heightOf(e);
   list.push({kind:big?'boss-purify':'purify',hero,stage:1,t:e.purification.elapsed,x:e.purification.x,y:e.purification.y-h*.5,seed:e.home%7,dir:1,size:h,to:[p.x-e.purification.x,p.y-82-e.purification.y+h*.5],first:e.purification.first});
  }
  if(p.skillShield&&p.skillShieldT>0&&!list.some(o=>o.kind==='skill-guard'))list.push({kind:'skill-guard',hold:true,hero,stage:p.skillShield>1?3:1,t:r.clock,x:p.x,y:p.y,seed:1,dir:1});
  const density=F.plan(list.map(o=>o.kind),coarse?80:160,coarse||r.lite?.5:1);
  list.forEach((o,i)=>{o.density=o.dim?0:density[i];o.lite=coarse||r.lite;o.worry=worry;o.beam=r.scene?.beam;o.reduced=!!r.settings?.reducedMotion;});
  return list;
 }
 function paint(c,list,layer){
  for(const o of list){
   c.save();c.translate(o.x,o.y);if(o.zoom)c.scale(o.zoom,o.zoom);if(o.dim)c.globalAlpha=.45;
   F.draw(c,{...o,layer});
   // Weapon grade shows only as a few more stars, in the hero's own colors.
   if(layer==='front'&&o.grade?.rank>=2&&!o.dim){const k=Math.min(1,o.t/o.max);for(let i=0;i<Math.min(5,2+Math.floor(o.grade.level/2));i++){const a=i*2.4,d=46+30*k;F.star(c,Math.cos(a)*d,Math.sin(a)*d*.7,(4+o.grade.rank)*Math.sin(Math.PI*k),o.hero,k,4,.28);}}
   c.restore();
  }
 }
 // Called twice a frame: 'back' before foes and heroes, then drawHitEffects after them.
 R.drawEffectsBehind=function(r){
  if(window.DREAM_VFX_OLD)return;
  const c=this.ctx,list=this.effects=scene(r);F.warm(c);
  const veil=Math.max(0,...list.map(o=>o.kind==='night'?.35*(1-o.t/o.max):F.veil(o.kind,o.t,o)));
  if(veil>.01){c.save();c.setTransform(1,0,0,1,0,0);F.night(c,veil,c.canvas.width,c.canvas.height);c.restore();}
  paint(c,list,'back');
 };
 R.drawHitEffects=function(r){if(window.DREAM_VFX_OLD)return drawSheets.call(this,r);paint(this.ctx,this.effects||[],'front');};
 window.DREAM_VFX=Object.freeze({sheets:SHEETS,ready:key=>!!image(key),warm});
})();
