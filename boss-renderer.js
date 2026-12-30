'use strict';
// Where a blow will land. Orange inside, dark rim, cream dashes: on any floor two of the three can be read.
(()=>{const R=DreamRenderer.prototype,old=R.enemy;
R.warnZone=function(x,y,rx,ry=rx*.2){
 const c=this.ctx,t=this.r.settings.reducedMotion?0:this.r.clock,p=.5+.5*Math.sin(t*9);
 c.save();c.translate(x,y);c.scale(1,ry/rx);const g=c.createRadialGradient(0,0,rx*.1,0,0,rx);g.addColorStop(0,`rgba(255,96,64,${.35+.2*p})`);g.addColorStop(.8,`rgba(255,96,64,${.62+.2*p})`);g.addColorStop(1,'rgba(255,120,70,.9)');
 c.fillStyle=g;c.beginPath();c.arc(0,0,rx,0,Math.PI*2);c.fill();c.restore();
 c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.lineWidth=8;c.strokeStyle='#2A1026';c.stroke();c.lineWidth=3.5;c.strokeStyle='#FFF1C2';c.setLineDash([14,9]);c.lineDashOffset=-t*40;c.stroke();c.restore();
};
// What a small worry is about to do: the same three layers as warnZone, but one line. The orange fills from the foe; full = the blow.
// A body rush ends where it can still touch (speed x time + 74); what is thrown ends in an arrowhead.
R.foeTell=function(e,floor,face,height){
 const r=this.r;if(r.mode==='dialogue')return; // nobody strikes while people talk
 const c=this.ctx,h=r.hud||{},F=!!h.F,k=(h.u||1)/(r.view?.zoom||1),still=r.settings.reducedMotion,d=this.C.regionCreatures?.[e.variant];
 e.tellFrom=Math.max(e.tellFrom||0,e.windup);let p=1-e.windup/e.tellFrom;if(still)p=Math.ceil(p*4)/4; // calm pictures fill in four steps
 const far=window.dreamThrowReach(e,d),reach=far||(d?d.speed*(d.duration||.65)+74:250);
 const L=(F?7:11)*k,a=e.x+face*35,b=e.x+face*(reach-(far?L*1.6:0)),y=floor+3*k,near=(r.enemies||[]).filter(o=>!o.dead&&o.windup>0&&Math.abs(o.x-r.player.x)<Math.abs(e.x-r.player.x)).length;
 const line=(to,w,color,dash)=>{c.beginPath();c.moveTo(a,y);c.lineTo(to,y);c.lineWidth=w;c.strokeStyle=color;c.setLineDash(dash||[]);c.stroke();};
 const head=(w,color,fill)=>{c.setLineDash([]);c.beginPath();c.moveTo(b+face*L*2,y);c.lineTo(b,y-L*1.15);c.lineTo(b,y+L*1.15);c.closePath();if(w){c.lineWidth=w;c.strokeStyle=color;c.stroke();}c.fillStyle=fill;c.fill();};
 c.save();if(near>1)c.globalAlpha=.45;c.lineCap='round';c.lineJoin='round'; // of three or more, the nearest two are plain to see
 line(b,L,'#2A1026');if(far)head(L*.5,'#2A1026','#2A1026');
 line(a+(b-a)*Math.max(.02,p),L*.58,'#FF6040');
 c.lineCap='butt';line(b,L*.27,'#FFF1C2',[L*1.2,L*.8]);if(far)head(0,'',p>.9?'#FF6040':'#FFF1C2');
 // the mark: an orange disc, neither the shape nor the colour of the golden star
 const quiet=(r.clock||0)-(e.hitAt??-9)<.9,s=(F?11:18)*k,pop=still?1:1+.5*Math.max(0,1-(e.tellFrom-e.windup)/.14);
 c.translate(e.x-(quiet?face*(F?26:44)*k:0),e.y-height-(F?16:26)*k);c.scale(pop,pop);c.setLineDash([]);
 const disc=()=>{c.beginPath();c.arc(0,-s*.55,s,0,Math.PI*2);c.closePath();};
 disc();c.lineWidth=s*.62;c.strokeStyle='#FFF1C2';c.stroke();c.lineWidth=s*.36;c.strokeStyle='#2A1026';c.stroke();c.fillStyle='#FF6040';c.fill();c.fillStyle='#FFF6E0';
 if(e.variant==='tideBell'){c.font=`700 ${s*1.5}px sans-serif`;c.textAlign='center';c.fillText('♪',0,-s*.02);}
 else{c.beginPath();c.moveTo(-s*.24,-s*1.2);c.lineTo(s*.24,-s*1.2);c.lineTo(s*.13,-s*.38);c.lineTo(-s*.13,-s*.38);c.closePath();c.fill();c.beginPath();c.arc(0,-s*.06,s*.19,0,Math.PI*2);c.fill();}
 c.restore();
};
R.enemy=function(e){old.call(this,e);if(!DREAM_BOSS.is(e)||e.dead)return;
 const floor=e.floorY??651;
 if(e.phase==='warn'&&e.zone){
  if(e.zone.kind==='sneeze'){ // as far as the wave in boss-combat.js can touch: from 58 to 901 on that side
   for(const face of e.variant==='underbakedGhost'?[1,-1]:[e.zone.face]){this.warnZone(e.x+face*480,floor+4,421,20);this.callout('↑ 점프',e.x+face*270,floor-150,20);}}
  else{this.warnZone(e.zone.x,floor+6,130);this.callout(e.zone.kind==='leap'?'착지 위치 · 옆으로!':'↔ 비켜서기',e.zone.x,floor-150,20);}
 }
};})();
