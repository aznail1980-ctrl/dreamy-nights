"use strict";
// The one title screen: the lighthouse wakes, the name lands, both keepers leap in, the button lights.
// Everything moves on the single timetable TL, in seconds. Drawn at 900 high (520 on a phone) and scaled to the stage.
window.createDreamTitle = function ({ root, stage, settings }) {
const $ = id => document.getElementById(id);
const TL={ignite:.40,sweep:[.52,1.18],slam:[1.02,1.30],popo:[1.42,1.86],ari:[1.54,1.98],go:[2.16,2.50],ui:[2.45,2.85],end:3.0,leave:{dash:[.10,.42],iris:[.40,.92]}};
const frame=$('titleFrame'),world=$('titleWorld'),bk=$('titleBack'),fr=$('titleFront'),g=bk.getContext('2d'),f=fr.getContext('2d');
const light=document.createElement('div');light.id='titleLight';frame.append(light);
let saved=false,ready=false,paused=false,left=null,sized='';
try{paused=localStorage.getItem('dreamy-nights-lobby-motion-v1')==='off';}catch{}
const query=matchMedia('(prefers-reduced-motion: reduce)');
function still(){return paused||settings.reducedMotion||query.matches;}

let W=1600,H=900,S=1,M=false,lamp={x:760,y:200},DPR=1,bgS=1;
function layout(){
  const sw=stage.offsetWidth,sh=stage.offsetHeight,shown=stage.getBoundingClientRect().width/sw||1,size=[sw,sh,shown,devicePixelRatio].join();
  if(size===sized)return false;
  sized=size;
  M=stage.dataset.layout!=='desktop';H=M?520:900;S=sh/H;W=sw/S;
  if(!M&&W<1240){W=1240;S=sw/W;H=sh/S;}
  frame.style.cssText=`width:${W}px;height:${H}px;transform:scale(${S})`;
  frame.classList.toggle('m',M);
  DPR=Math.min(M?1.5:2,(devicePixelRatio||1)*S*shown);
  for(const c of [bk,fr]){c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);}
  lamp.x=M?W*.515:Math.max(752,W*.525);
  bgS=Math.max((lamp.x+34)/876,(W-lamp.x+34)/795,(H+34)/941);
  const y=M?-16:-Math.min(24,(941*bgS-H)/2),b=$('titleSea').style;
  b.width=1671*bgS+'px';b.height=941*bgS+'px';b.left=lamp.x-876*bgS+'px';b.top=y+'px';
  lamp.y=y+217*bgS;
  build();
  return true;
}
const IMG={},names={ari:'ariAttackV443.webp',popo:'popoAttackV416.webp',wa:'ariWeaponsV416.webp',wp:'popoWeaponsV416.webp',pal:'purifiedCoastCuteV441.webp'};
/* ── 셈 ── */
var seed=7;function R(a,b){seed=(seed*16807)%2147483647;return a+(seed/2147483647)*(b-a);}
function cl(x){return x<0?0:x>1?1:x;}
function P(t,a){return cl((t-a[0])/(a[1]-a[0]));}
function outCubic(x){return 1-Math.pow(1-x,3);}
function inOut(x){return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}
function outBack(x,s){s=s||1.9;return 1+(s+1)*Math.pow(x-1,3)+s*Math.pow(x-1,2);}
var D=Math.PI/180;

var HERO={
 /* w,h = 쓰는 그림 범위 · pad = 여백 · cx,cy = 축 · 무기 = 그림 속 손 자리(원본 px) */
 ari:{w:800,h:918,cx:430,cy:560,weapon:{im:'wa',hx:752,hy:226,px:350,py:330,rot:42,sc:.94},tip:[897,65],
   cut:425,cut2:735,wave:function(x,band){return band===0?(x<400?Math.pow((400-x)/400,1.4):0):band===1?(x<260?Math.pow((260-x)/260,1.3)*1.1:0):0;}},
 popo:{w:1000,h:997,cx:480,cy:560,weapon:{im:'wp',hx:893,hy:668,px:330,py:345,rot:30,sc:1.2},tip:[1010,455],
   cut:540,cut2:9999,wave:function(x,band){return band===0?(x<400?Math.pow((400-x)/400,1.35)*1.15:0):0;}}
};
var PAD=60,RS=.8; /* 미리 그리는 배율 */
function prep(k){
  var h=HERO[k],im=IMG[k],w=(h.w+PAD*2)*RS,hh=(h.h+PAD*2)*RS;
  function cv(ww,H2){var c=document.createElement('canvas');c.width=Math.ceil(ww);c.height=Math.ceil(H2);return c;}
  var body=cv(w,hh),x=body.getContext('2d');x.scale(RS,RS);x.shadowColor='#ffd98a';x.shadowBlur=26*RS;x.drawImage(im,0,0,h.w,h.h,PAD,PAD,h.w,h.h);
  h.glow=body;body=cv(w,hh);x=body.getContext('2d');x.scale(RS,RS);x.drawImage(im,0,0,h.w,h.h,PAD,PAD,h.w,h.h);h.body=body;
  var wp=cv(620*RS*1.3,620*RS*1.3),z=wp.getContext('2d');z.scale(RS*1.3,RS*1.3);z.shadowColor='#ffe39a';z.shadowBlur=26*RS;z.drawImage(IMG[h.weapon.im],0,0,512,512,54,54,512,512);h.wp=wp;
  var sil=cv(w,hh),y=sil.getContext('2d');y.scale(RS,RS);y.drawImage(im,0,0,h.w,h.h,PAD,PAD,h.w,h.h);y.globalCompositeOperation='source-in';y.fillStyle=k==='ari'?'#ffcf6a':'#8ff0dc';y.fillRect(0,0,2000,2000);h.sil=sil;
}
/* 왼쪽을 보고 뛰어드는 자세(좌우 뒤집기). tm = 펄럭임 시각 */
function drawHero(c,k,x,y,s,rot,tm,alpha,mode){
  var h=HERO[k];c.save();c.globalAlpha=alpha;c.translate(x,y);c.rotate(rot*D);c.scale(-s,s);c.translate(-h.cx,-h.cy);
  if(mode==='sil'){c.drawImage(h.sil,-PAD,-PAD,h.w+PAD*2,h.h+PAD*2);c.restore();return;}
  var q=h.weapon;c.save();c.translate(q.hx,q.hy);c.rotate((q.rot+Math.sin(tm*1.7)*1.6)*D);c.scale(q.sc,q.sc);c.drawImage(h.wp,-q.px-54,-q.py-54,620,620);c.restore();
  c.drawImage(h.glow,-PAD,-PAD,h.w+PAD*2,h.h+PAD*2);
  /* 망토와 머리카락: 세로 띠로 나눠 바람에 흔든다. 얼굴·몸·다리는 그대로 */
  var bands=h.cut2<9999?[[-PAD,h.cut],[h.cut,h.cut2],[h.cut2,h.h+PAD]]:[[-PAD,h.cut],[h.cut,h.h+PAD]],st=8,lim=400;
  for(var b=0;b<bands.length;b++){var y0=bands[b][0],y1=bands[b][1];
    for(var u=-PAD;u<lim;u+=st){var a=h.wave(Math.max(0,u),b),dy=a?a*(Math.sin(tm*5.2+u*.0125+b)*15+Math.sin(tm*8.6+u*.021)*5):0;
      c.drawImage(h.body,(u+PAD)*RS,(y0+PAD)*RS,(st+1)*RS,(y1-y0)*RS,u,y0+dy,st+1,y1-y0);}
    c.drawImage(h.body,(lim+PAD)*RS,(y0+PAD)*RS,(h.w+PAD-lim)*RS,(y1-y0)*RS,lim,y0,h.w+PAD-lim,y1-y0);}
  c.restore();
}
function spot(k){ /* 서는 자리(무대 좌표) */
  if(M){var z=Math.min(1,W/1100);return k==='ari'?{x:W-184*z,y:226,s:.36*z,r:2}:{x:W-306*z,y:392,s:.41*z,r:-5};}
  var sp=Math.min(60,(W-1440)*.35);
  return k==='ari'?{x:W-240-sp*.4,y:350,s:.60,r:-4}:{x:W-396-sp,y:678,s:.63,r:-6};
}
function tipAt(k,p){var h=HERO[k],dx=-(h.tip[0]-h.cx)*p.s,dy=(h.tip[1]-h.cy)*p.s,a=p.r*D;return{x:p.x+dx*Math.cos(a)-dy*Math.sin(a),y:p.y+dx*Math.sin(a)+dy*Math.cos(a)};}

/* ── 알갱이 ── */
var stars=[],glints=[],motes=[],sparks=[],rings=[],vfx=[],boke=[],shoot=null,nextShoot=5.2;
function build(){
  seed=7;stars=[];glints=[];motes=[];boke=[];var i,n=M?70:130;
  for(i=0;i<n;i++)stars.push({x:R(0,W),y:R(0,H*.40),r:R(.7,2),p:R(0,6.3),s:R(.7,2.4),big:R(0,1)<.13});
  for(i=0;i<(M?34:70);i++)glints.push({x:R(0,W*.62),y:R(H*.545,H*.80),w:R(10,34),p:R(0,6.3),s:R(1.2,3)});
  for(i=0;i<(M?26:52);i++)motes.push(mote(true));
  for(i=0;i<(M?5:9);i++)boke.push({x:R(W*.42,W),y:R(H*.55,H),r:R(18,58),p:R(0,6.3),a:R(.10,.26)});
}
function mote(any){return{x:R(0,W),y:any?R(H*.2,H):H+20,r:R(1.4,3.8),v:R(16,46),p:R(0,6.3),mint:R(0,1)<.35,l:0};}
function burst(x,y,n,pow,col,list){for(var i=0;i<n;i++){var a=R(0,6.283),v=R(pow*.25,pow);sparks.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,d:R(.45,1),r:R(4,12),rot:R(0,3),c:col||(R(0,1)<.7?'255,232,150':'170,245,228')});}}
function star4(c,x,y,r,rot){c.beginPath();for(var k=0;k<8;k++){var q=k%2?r*.3:r,a=rot+k*Math.PI/4;c[k?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q);}c.closePath();c.fill();}
var halos={}; // one soft round light per color, stretched to size
function halo(rgb){if(!halos[rgb]){var k=halos[rgb]=document.createElement('canvas');k.width=k.height=256;var h=k.getContext('2d'),q=h.createRadialGradient(128,128,0,128,128,128);q.addColorStop(0,'rgba('+rgb+',1)');q.addColorStop(.35,'rgba('+rgb+',.38)');q.addColorStop(1,'rgba('+rgb+',0)');h.fillStyle=q;h.fillRect(0,0,256,256);}return halos[rgb];}
function glow(c,x,y,r,rgb,a){if(a<=0)return;var was=c.globalAlpha;c.globalAlpha=was*Math.min(1,a);c.drawImage(halo(rgb),x-r,y-r,r*2,r*2);c.globalAlpha=was;}

/* ── 등대 빛줄기: 돌아가는 등을 옆에서 본 모습 — 이쪽을 볼 때 짧고 넓고 밝다 ── */
function beam(th,k){
  var dx=Math.cos(th),dz=Math.sin(th),ang=Math.atan2(dz*.42+.03,dx),len=(M?.75:1)*(1350-Math.abs(dz)*560),w=(M?.6:1)*(120+cl(dz)*250),a=k*(.10+.16*cl(dz+.35));
  g.save();g.translate(lamp.x,lamp.y);g.rotate(ang);
  for(var i=0;i<9;i++){var ww=w*(1-i*.105),q=g.createLinearGradient(0,0,len,0);q.addColorStop(0,'rgba(255,246,206,'+Math.min(.9,a*.84)+')');q.addColorStop(.35,'rgba(255,232,160,'+a*.35+')');q.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=q;g.beginPath();g.moveTo(0,-3);g.lineTo(len,-ww);g.lineTo(len,ww);g.lineTo(0,3);g.fill();}
  g.restore();
}

/* ── 이야기 한 조각: 어둑이 → 빛이 닿으면 → 꿈빛 친구 ── */
var PALS=[{x:function(){return M?W*.43:Math.min(640,W*.43);},y:function(){return M?300:496;},s:.40,row:3,at:.80,ph:0},
          {x:function(){return M?W*.405:W*.435;},y:function(){return M?96:92;},s:.25,row:3,at:.62,ph:2.2}];
function pal(p,t){
  var x=p.x(),y=p.y()+Math.sin(t*2.1+p.ph)*9,s=p.s*(M?.72:1),im=IMG.pal,cw=467,ch=280,d=t-p.at,fr2=(t*1.3+p.ph)%4<.18?1:0;
  if(d<0){ /* 정화되기 전: 검은 그림자 + 걱정스러운 두 눈 */
    var a=cl(t/.25);g.save();g.globalAlpha=a;g.translate(x,y);g.scale(s,s);g.drawImage(PALS.sil,-cw/2,-ch/2);g.fillStyle='#ffe48a';g.beginPath();g.ellipse(112,-6,13,17,.15,0,7);g.ellipse(150,-3,9,15,.1,0,7);g.fill();g.restore();return;}
  if(d<.7)fr2=2;var k=d<.45?.4+.6*outBack(cl(d/.45),2.6):1;
  g.save();g.translate(x,y-(d<.7?Math.sin(d/.7*Math.PI)*26:0));g.scale(s*k,s*k*(1+Math.sin(t*7+p.ph)*.025));glow(g,0,0,200,'255,236,170',.42);g.drawImage(im,fr2*cw,p.row*ch+3,cw-2,ch-5,-cw/2,-ch/2,cw-2,ch-5);g.restore();
}

/* ── 한 장면 그리기 ── */
var T=0,DT=0,fired={},leaveT=-1,px=0,py=0,tx=0,ty=0,hop={ari:9,popo:9};
function once(k,at,fn){if(!fired[k]&&T>=at){fired[k]=1;fn();}}
function heroPos(k,seg){
  var p=spot(k),u=P(T,seg),o={x:p.x,y:p.y,s:p.s,r:p.r,a:u>0?1:0,u:u};
  if(u<1){var e=outBack(u,1.15),e2=outCubic(u),cx=lamp.x+(p.x-lamp.x)*.35,cy=k==='ari'?lamp.y-150:lamp.y+20;
    /* 등대 불에서 활처럼 휘어 날아온다 */
    o.x=(1-e)*(1-e)*lamp.x+2*(1-e)*e*cx+e*e*p.x;o.y=(1-e)*(1-e)*lamp.y+2*(1-e)*e*cy+e*e*p.y;o.s=p.s*(.06+.94*e2);o.r=p.r+(1-e2)*(k==='ari'?70:-60);}
  var idle=cl((T-seg[1])/.6);o.y+=Math.sin(T*1.55+(k==='ari'?1.9:0))*(k==='ari'?9:5)*idle*(M?.5:1);o.r+=Math.sin(T*1.1+(k==='ari'?0:2))*.8*idle;
  var h=hop[k];if(h<.5){var v=h/.5;o.y-=Math.sin(v*Math.PI)*46*(M?.5:1);o.x-=Math.sin(v*Math.PI)*34*(M?.5:1);o.r-=Math.sin(v*Math.PI)*9;}
  if(leaveT>=0){var w=P(leaveT,TL.leave.dash),pull=w<.25?-w*.35:Math.pow((w-.25)/.75,2.2);o.x+=(lamp.x-o.x)*pull;o.y+=(lamp.y-o.y)*pull;o.s*=1-.93*cl(pull);if(w>=1)o.a=0;}
  o.x+=px*(k==='ari'?-20:-34);o.y+=py*(k==='ari'?-9:-15);return o;
}
function trail(k,seg,rgb){ /* 등대에서 이어지는 별빛 길 */
  var u=P(T,seg);if(u<=0)return;var p=spot(k),cx=lamp.x+(p.x-lamp.x)*.35,cy=k==='ari'?lamp.y-150:lamp.y+20,n=M?16:30,fade=.42+.58*(1-cl((T-seg[1])/.9));
  for(var i=0;i<n;i++){var e=((i/n+T*.05)%1)*outCubic(u)*.86;var x=(1-e)*(1-e)*lamp.x+2*(1-e)*e*cx+e*e*p.x,y=(1-e)*(1-e)*lamp.y+2*(1-e)*e*cy+e*e*p.y;var a=fade*(.25+.75*Math.abs(Math.sin(T*2.4+i*1.7)));
    g.fillStyle='rgba('+rgb+','+a.toFixed(3)+')';star4(g,x+Math.sin(i*5.1)*10,y+Math.cos(i*3.7)*12,(2+(i%4)*1.9)*(M?.7:1),i);}
}
function draw(){
  g.setTransform(DPR,0,0,DPR,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);
  f.setTransform(DPR,0,0,DPR,0,0);f.globalAlpha=1;f.globalCompositeOperation='source-over';f.clearRect(0,0,W,H);
  var i,s,lit=T>=TL.ignite,sw=inOut(P(T,TL.sweep)),L=lit?cl((T-TL.ignite)/.12):0;
  /* 글자 자리를 받치는 밤 그늘 */
  var q=g.createLinearGradient(0,0,W*.56,0);q.addColorStop(0,'rgba(3,16,40,.72)');q.addColorStop(.6,'rgba(3,16,40,.42)');q.addColorStop(1,'rgba(3,16,40,0)');g.fillStyle=q;g.fillRect(0,0,W*.56,H);
  q=g.createLinearGradient(0,H,0,H*.62);q.addColorStop(0,'rgba(3,14,34,.72)');q.addColorStop(1,'rgba(3,14,34,0)');g.fillStyle=q;g.fillRect(0,H*.62,W,H*.38);
  /* 어둠: 빛줄기가 지나간 만큼 걷힌다 */
  if(sw<1){
    var a0=205-245*sw,far=2600;g.fillStyle='#020817';
    if(sw<=0){g.globalAlpha=.86;g.fillRect(0,0,W,H);}
    else for(i=0;i<9;i++){g.globalAlpha=.20*(1-Math.pow(cl((sw-.45)/.5),1.5));var e1=(a0-14+i*3.4)*D,e0=-165*D;if(e1<=e0)continue;g.beginPath();g.moveTo(lamp.x,lamp.y);g.arc(lamp.x,lamp.y,far,e0,e1);g.closePath();g.fill();}
    g.globalAlpha=1;
    if(L<1){glowDark(1-L);}
  }
  g.globalCompositeOperation='lighter';
  for(i=0;i<stars.length;i++){s=stars[i];var a=(.3+.7*(.5+.5*Math.sin(T*s.s+s.p)))*(lit?.95:.5);if(Math.hypot(s.x-lamp.x,s.y-lamp.y)<80)continue;g.fillStyle='rgba(255,248,222,'+a.toFixed(3)+')';if(s.big)star4(g,s.x+px*-3,s.y,s.r*3.4,0);else{g.beginPath();g.arc(s.x+px*-3,s.y,s.r,0,6.3);g.fill();}}
  if(lit){
    /* 등대 뒤 햇살 결 */
    var rk=cl((T-TL.slam[1]+.1)/.5);if(rk>0){g.save();g.translate(lamp.x,lamp.y);g.rotate(T*.035);var rr=(M?520:980),rg=g.createRadialGradient(0,0,30,0,0,rr);var boost=1+1.8*(1-cl((T-TL.slam[1])/1.1));rg.addColorStop(0,'rgba(255,226,150,'+.17*boost*rk+')');rg.addColorStop(.5,'rgba(255,214,140,'+.065*boost*rk+')');rg.addColorStop(1,'rgba(255,214,140,0)');g.fillStyle=rg;for(i=0;i<16;i++){g.beginPath();g.moveTo(0,0);g.arc(0,0,rr,i*Math.PI/8,i*Math.PI/8+.17);g.closePath();g.fill();}g.restore();}
    for(i=0;i<glints.length;i++){s=glints[i];var ga=Math.max(0,Math.sin(T*s.s+s.p));ga*=ga;g.fillStyle='rgba(255,236,180,'+(ga*.6*cl((T-.8)/.6)).toFixed(3)+')';g.beginPath();g.ellipse(s.x+px*-9,s.y,s.w*(.4+ga*.6),1.7,0,0,6.3);g.fill();}
    if(T<TL.sweep[1]+.05){ /* 어둠을 걷는 첫 빛 */
      var an=(205-245*sw)*D,k2=1.15*(1-cl((T-TL.sweep[1]+.1)/.15));g.save();g.translate(lamp.x,lamp.y);g.rotate(an);
      for(i=0;i<16;i++){var w2=380*(1-i*.06),lg=g.createLinearGradient(0,0,1500,0);lg.addColorStop(0,'rgba(255,250,220,'+.105*k2+')');lg.addColorStop(.45,'rgba(255,236,170,'+.042*k2+')');lg.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=lg;g.beginPath();g.moveTo(0,-4);g.lineTo(1500,-w2);g.lineTo(1500,w2);g.lineTo(0,4);g.fill();}g.restore();}
    var bk2=cl((T-TL.sweep[1])/.5);if(bk2>0){var th=(T-TL.sweep[1])*2*Math.PI/9+.4*Math.PI*-1;beam(th,bk2);beam(th+Math.PI,bk2);}
    var br=1+.12*Math.sin(T*1.9);glow(g,lamp.x,lamp.y,(M?88:150)*br*(1+1.6*Math.pow(1-cl((T-TL.ignite)/.35),2)),'255,232,160',.95*L);
    glow(g,lamp.x,lamp.y,(M?26:42),'255,255,240',1*L);
  }
  for(i=0;i<motes.length;i++){s=motes[i];var al=cl(s.l*2)*cl((s.y-H*.1)/(H*.25))*(lit?.9:.35)*(.55+.45*Math.sin(T*2+s.p));if(al>.02)glow(g,s.x+Math.sin(T*.9+s.p)*16+px*-14,s.y,s.r*4.2,s.mint?'160,244,226':'255,230,150',al);}
  if(shoot){var x=shoot.x+shoot.l*320,y=shoot.y+shoot.l*130;q=g.createLinearGradient(x,y,x-150,y-61);q.addColorStop(0,'rgba(255,252,232,'+(1-shoot.l)+')');q.addColorStop(1,'rgba(255,252,232,0)');g.strokeStyle=q;g.lineWidth=2.6;g.beginPath();g.moveTo(x,y);g.lineTo(x-150,y-61);g.stroke();}
  trail('ari',TL.ari,'255,222,130');trail('popo',TL.popo,'150,244,222');
  g.globalCompositeOperation='source-over';
  for(i=0;i<vfx.length;i++)if(vfx[i].back)drawV(g,vfx[i]);
  PALS.forEach(function(p){pal(p,T);});
  /* 주인공: 아리(뒤 · 위) → 포포(앞 · 아래) */
  [['ari',TL.ari],['popo',TL.popo]].forEach(function(z){var k=z[0],o=heroPos(k,z[1]);if(!o.a)return;
    if(o.u<1&&o.u>0||leaveT>=TL.leave.dash[0]&&leaveT<TL.leave.dash[1]){var keep=T,kl=leaveT;for(var j=3;j>0;j--){if(leaveT>=0)leaveT=Math.max(0,kl-j*.028);else T=Math.max(z[1][0]+.001,keep-j*.034);var b=heroPos(k,z[1]);T=keep;leaveT=kl;drawHero(g,k,b.x,b.y,b.s,b.r,T,.30-.07*j,'sil');}}
    g.save();g.globalCompositeOperation='lighter';glow(g,o.x,o.y,420*o.s,k==='ari'?'255,196,110':'120,224,206',.30);g.restore();
    drawHero(g,k,o.x,o.y,o.s,o.r,T,1);
    if(o.u>=1&&leaveT<0){var t=tipAt(k,o),tw=Math.pow(Math.max(0,Math.sin(T*1.8+(k==='ari'?0:2.1))),3);g.save();g.globalCompositeOperation='lighter';glow(g,t.x,t.y,(40+70*tw)*(M?.6:1),'255,236,170',.35+.5*tw);g.fillStyle='rgba(255,255,236,'+tw+')';star4(g,t.x,t.y,(16+34*tw)*(M?.6:1),0);g.restore();}
  });
  /* 앞: 밤안개 · 흐린 빛 방울 · 별 조각 */
  g.globalCompositeOperation='lighter';if(lit)for(i=0;i<boke.length;i++){s=boke[i];var bx=((s.x+T*7+Math.sin(T*.5+s.p)*20)%(W*.62))+W*.40;glow(g,bx+px*-52,s.y+Math.sin(T*.6+s.p)*16+py*-20,s.r*(M?.6:1),'255,224,150',s.a);}
  g.globalCompositeOperation='source-over';
  for(i=0;i<vfx.length;i++)if(!vfx[i].back)drawV(f,vfx[i]);
  for(i=0;i<rings.length;i++){s=rings[i];var c=s.back?g:f;c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,240,190,'+(1-s.l)*.9+')';c.lineWidth=(1-s.l)*s.w+1;c.beginPath();c.ellipse(s.x,s.y,s.r*outCubic(s.l),s.r*outCubic(s.l)*(s.k||1),0,0,6.3);c.stroke();c.restore();}
  f.globalCompositeOperation='source-over';for(i=0;i<sparks.length;i++){s=sparks[i];f.fillStyle='rgba('+s.c+','+cl(s.l*1.6).toFixed(3)+')';star4(f,s.x,s.y,s.r*(.35+s.l*.75)*(M?.7:1),s.rot);}
  dom();
}
function glowDark(k){var q=g.createRadialGradient(lamp.x,lamp.y,10,lamp.x,lamp.y,M?260:470);q.addColorStop(0,'rgba(2,8,23,'+.93*k+')');q.addColorStop(.5,'rgba(2,8,23,'+.75*k+')');q.addColorStop(1,'rgba(2,8,23,0)');g.fillStyle=q;g.fillRect(0,0,W,H);}
function drawV(c,v){c.save();c.translate(v.x,v.y);c.scale(v.z,v.z);DREAM_FX.draw(c,{kind:v.kind,hero:v.hero,stage:1,t:v.from+v.t,seed:3,dir:v.dir,worry:'night',lite:M,density:M?.5:1,layer:v.back?'back':undefined});c.restore();}

/* ── 글자·단추(같은 시각표) ── */
var LOGO=$('logo'),GO=$('goWrap'),f1=root.querySelectorAll('.f1'),f2=root.querySelectorAll('.f2'),sheenAt=-9;
function dom(){
  var u=P(T,TL.slam),a=T-TL.slam[1],s,r=0;
  if(u<1){s=3.1-2.1*u*u*u;r=-10*(1-u*u);}else{s=a<.09?1-.10*Math.sin(a/.09*Math.PI/2):a<.24?.90+.145*Math.sin((a-.09)/.15*Math.PI/2):a<.40?1.045-.045*cl((a-.24)/.16):1;}
  LOGO.style.opacity=cl(u*2.4);LOGO.style.transform='translate('+(px*-7+(1-u*u)*160*(M?.6:1))+'px,'+(py*-4+(1-u*u)*60*(M?.6:1))+'px) rotate('+r+'deg) scale('+s+')';
  LOGO.style.filter=a>=0&&a<.5?'brightness('+(1+1.3*Math.pow(1-a/.5,2))+')':'none';
  var sh=(T-sheenAt)/.85;$('sheen').setAttribute('gradientTransform','translate('+(sh>=0&&sh<=1&&!still()?inOut(sh)*980:-400)+' 0)');
  var v=P(T,TL.go),gs=v<=0?1.6:1+.6*(1-outBack(v,2.2));GO.style.opacity=cl(v*3);GO.style.transform='scale('+gs+')';GO.style.pointerEvents=T>=TL.go[1]?'auto':'none';
  var on=cl((T-TL.go[1])/.3),pu=.5-.5*Math.cos((T-TL.go[1])*2*Math.PI/2.4);$('halo').style.opacity=on*(.30+.55*pu);$('halo').style.transform='scale('+(.94+.10*pu)+')';
  var gl=((T-TL.go[1])%3.6)/.9;root.querySelector('.go .glint').style.transform='translateX('+(on&&gl<1&&!still()?-140+gl*680:-140)+'%) rotate(18deg)';
  f1.forEach(function(e){var k=outCubic(cl((T-1.55)/.4));e.style.opacity=k;e.style.transform='translateY('+(1-k)*14+'px)';});
  var k=P(T,TL.ui);f2.forEach(function(e){e.style.opacity=k;});$('titleSkip').style.opacity=still()||T>=TL.go[0]?0:cl((T-.3)/.3)*.85;$('titleSkip').style.display=T>=TL.end?'none':'';
  /* 화면 흔들림: 이름이 박히는 순간 0.26초만 */
  var sx=0,sy=0;if(a>=0&&a<.26){var z=(1-a/.26)*(M?5:9);sx=Math.sin(a*95)*z;sy=Math.cos(a*80)*z;}
  world.style.transform='translate('+(sx+px*-4)+'px,'+(sy+py*-2)+'px)';
  $('titleUI').style.transform=sx||sy?'translate('+sx*.5+'px,'+sy*.5+'px)':'none';
  /* 화면 전체 빛: 이름이 박힐 때 한 번 번쩍 · 시작을 누르면 등대에서 원으로 퍼짐 */
  var li=light.style;if(leaveT<0){var fl=a>=0&&a<.22?(1-a/.22)*.35:0;li.background=fl?'radial-gradient(circle at '+lamp.x+'px '+(lamp.y+140)+'px,rgba(255,248,214,'+fl+'),rgba(255,226,150,'+fl*.5+') 60%,transparent)':'none';li.clipPath='none';li.webkitMaskImage=li.maskImage='none';li.opacity=1;}
  else{var ir=inOut(P(leaveT,TL.leave.iris));var R=ir*Math.hypot(W,H)*1.18,at=lamp.x+'px '+lamp.y+'px',sp=(leaveT*46).toFixed(1);
    /* 빛살이 도는 등대 빛: 가운데는 밝고, 가장자리는 금색 테 두 겹을 두르고 부드럽게 녹는다 */
    li.background='radial-gradient(circle at '+at+',#fffdf0 0,#fffbe6 '+R*.26+'px,rgba(255,244,200,.55) '+R*.55+'px,rgba(255,214,120,.25) '+R*.8+'px,rgba(255,250,225,.95) '+R*.9+'px,#ffc861 '+R*.93+'px,rgba(255,170,80,.0) '+R+'px),repeating-conic-gradient(from '+sp+'deg at '+at+',#ffe49a 0 9deg,#fff6d2 11deg 19deg,#ffd57c 21deg 24deg)';
    li.clipPath='none';li.webkitMaskImage=li.maskImage='radial-gradient(circle at '+at+',#000 '+R*.94+'px,transparent '+R+'px)';li.opacity=1;
    GO.style.transform='scale('+(1-.06*cl(leaveT/.1))+')';}
}

/* ── 시간 흐름 ── */
function step(dt){
  T+=dt;DT=dt;if(leaveT>=0)leaveT+=dt;hop.ari+=dt;hop.popo+=dt;var i,s,m=M?.6:1;
  once('ig',TL.ignite,function(){rings.push({x:lamp.x,y:lamp.y,r:300*m,w:9,l:0,back:1});burst(lamp.x,lamp.y,26,430*m);});
  PALS.forEach(function(p,j){once('pal'+j,p.at,function(){burst(p.x(),p.y(),16,300*m);rings.push({x:p.x(),y:p.y(),r:110*m,w:6,l:0});});});
  once('slam',TL.slam[1],function(){var x=M?272:414,y=M?176:300;vfx.push({kind:'burst',hero:'ari',x:x,y:y+150*m,z:1.15*m,from:.3,t:0,dir:1,back:1});rings.push({x:x,y:y,r:820*m,w:26,l:0,k:.5,back:1});for(var j=0;j<(M?34:64);j++){var a=R(0,6.283),v=R(260,1050)*m;sparks.push({x:x+Math.cos(a)*300*m,y:y+Math.sin(a)*90*m,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.72-120,l:1,d:R(.5,1.1),r:R(5,16),rot:R(0,3),c:R(0,1)<.7?'255,232,150':'170,245,228'});}sheenAt=T+.18;});
  [['popo',TL.popo],['ari',TL.ari]].forEach(function(z){once(z[0],z[1][1]-.05,function(){strike(z[0]);});});
  once('go',TL.go[0]+.16,function(){var x=M?241:318,y=M?(saved?371:341):604;rings.push({x:x,y:y,r:360*m,w:14,l:0,k:.42});for(var j=0;j<30;j++){var a=R(0,6.283),v=R(120,560)*m;sparks.push({x:x+Math.cos(a)*220*m,y:y+Math.sin(a)*46*m,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7,l:1,d:R(.4,.8),r:R(4,11),rot:R(0,3),c:'255,236,160'});}});
  if(T>TL.end&&T-sheenAt>6.5)sheenAt=T;
  if(!shoot&&T>nextShoot){shoot={x:R(W*.1,W*.6),y:R(20,H*.14),l:0};nextShoot=T+R(5,8);}if(shoot){shoot.l+=dt/.8;if(shoot.l>=1)shoot=null;}
  for(i=0;i<motes.length;i++){s=motes[i];s.y-=s.v*dt;s.l+=dt;if(s.y<H*.08)motes[i]=mote(false);}
  for(i=sparks.length-1;i>=0;i--){s=sparks[i];var dr=Math.pow(.06,dt);s.vx*=dr;s.vy=s.vy*dr+260*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=dt*3;s.l-=dt/s.d;if(s.l<=0)sparks.splice(i,1);}
  for(i=rings.length-1;i>=0;i--){rings[i].l+=dt/.6;if(rings[i].l>=1)rings.splice(i,1);}
  for(i=vfx.length-1;i>=0;i--){vfx[i].t+=dt;if(vfx[i].from+vfx[i].t>=DREAM_FX.LIFE[vfx[i].kind])vfx.splice(i,1);}
  px+=(tx-px)*Math.min(1,dt*4.5);py+=(ty-py)*Math.min(1,dt*4.5);
}
function strike(k){var p=tipAt(k,spot(k)),m=M?.6:1;vfx.push({kind:'finisher',hero:k,x:p.x,y:p.y,z:1.9*m,from:0,t:0,dir:-1});burst(p.x,p.y,18,520*m,k==='ari'?'255,222,120':'150,244,222');}

function until(t){while(T<t)step(1/60);}
function settle(){until(TL.end);sparks=[];rings=[];vfx=[];}
function present(){frame.classList.toggle('lit',T>=TL.go[1]);draw();}

// Any press during the entrance finishes it. A press on a button that is already lit still counts.
let eat=false;
const playing=()=>ready&&stage.dataset.mode==='title'&&T<TL.end&&!left;
root.addEventListener('pointerdown',e=>{if(!playing())return;const on=e.target.closest?.('#title button');settle();present();if(on)return;e.preventDefault();e.stopPropagation();eat=true;setTimeout(()=>eat=false,350);},true);
root.addEventListener('click',e=>{if(eat&&e.isTrusted){eat=false;e.stopPropagation();e.preventDefault();}},true);
addEventListener('keydown',e=>{
  if(stage.dataset.mode!=='title'||e.target!==document.body&&!root.contains(e.target))return;
  if(playing()){if(e.key==='Tab')return;settle();present();e.preventDefault();e.stopImmediatePropagation();}
  else if(e.key==='Enter'&&!e.repeat&&ready&&!left&&!e.target.closest?.('button')){e.preventDefault();$('goWrap').querySelector('button').click();}
},true);
root.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||still())return;const b=root.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5)*2;ty=((e.clientY-b.top)/b.height-.5)*2;});
// Touch a keeper and they swing once.
root.addEventListener('click',e=>{
  if(left||still()||T<TL.end||e.target.closest('button'))return;
  const b=root.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*W,y=(e.clientY-b.top)/b.height*H;
  let best=null,bd=260*(M?.55:1);
  for(const k of ['popo','ari']){const p=spot(k),d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=k;}}
  if(best&&hop[best]>.6){hop[best]=0;setTimeout(()=>strike(best),170);}
});
const motion=$('lobbyMotion');
function label(){
  const off=still();
  motion.setAttribute('aria-pressed',String(!off));
  motion.querySelector('span').textContent=off?'움직임 끔':'움직임 켬';
  motion.disabled=settings.reducedMotion||query.matches;
  motion.title=motion.disabled?'기기 또는 게임의 편안한 연출 설정이 켜져 있어요.':'첫 화면의 움직임 켜기/끄기';
  stage.classList.toggle('lobby-still',off);
}
motion.onclick=()=>{paused=!paused;try{localStorage.setItem('dreamy-nights-lobby-motion-v1',paused?'off':'on');}catch{}if(ready){settle();present();}label();};

function loadPicture(k){return new Promise(done=>{const im=new Image();im.onload=()=>done(true);im.onerror=()=>done(false);im.src='assets/'+names[k];IMG[k]=im;});}
const load=Promise.all([...Object.keys(names).map(loadPicture),document.fonts?.load('40px DreamJua')]).then(ok=>{
  if(ok.slice(0,5).includes(false)){root.classList.add('no-picture');}
  else{
    prep('ari');prep('popo');
    const c=document.createElement('canvas');c.width=467;c.height=280;const x=c.getContext('2d');
    x.drawImage(IMG.pal,0,843,465,275,0,0,465,275);x.globalCompositeOperation='source-in';x.fillStyle='#0b1030';x.fillRect(0,0,467,280);PALS.sil=c;
    ready=true;
  }
});
let drawn=null;
return {
  load,
  get hero(){return ready?{draw:drawHero}:null;}, // the first story flies with the same two pictures
  // The entrance plays once, when the game opens; coming back finds the finished picture.
  show(save,info){
    saved=!!save;
    const go=saved?$('continueButton'):$('startButton'),other=saved?$('startButton'):$('continueButton');
    go.className='go';go.querySelector('span').textContent=saved?'모험 계속':'첫 순찰 떠나기';
    other.className='again f2'+(saved?'':' hidden');other.querySelector('span').textContent='새 순찰 시작';
    $('goWrap').append(go);$('titleUI').append(other);
    frame.classList.toggle('has',saved);
    if(saved){$('titleFace').dataset.hero=info.hero;$('titleSaveName').textContent=info.name;$('saveSummary').innerHTML=info.line;}
    leaveT=-1;left=null;light.style.cssText='';label();sized='';drawn=null;
  },
  update(dt){
    if(!ready)return;
    const fresh=layout(),off=still();
    if(off&&!left){if(T<TL.end)settle();if(!fresh&&drawn==='still')return;present();drawn='still';return;}
    drawn=null;
    step(Math.min(.05,dt));present();
    if(left&&leaveT>=TL.leave.iris[1]){
      const done=left;left=null;
      // The light stays a moment over whatever comes next.
      const veil=light.cloneNode();veil.style.cssText+=`;width:${W}px;height:${H}px;transform-origin:0 0;transform:scale(${S})`;stage.append(veil);
      veil.animate([{opacity:1},{opacity:0}],{duration:530,delay:100,fill:'both'}).onfinish=()=>veil.remove();
      done();leaveT=-1;light.style.cssText='';
    }
  },
  leave(done){
    if(left)return;
    if(!ready||still()){done();return;}
    settle();left=done;leaveT=0;const m=M?.6:1;burst(M?241:318,M?341:604,44,760*m);
  },
  inspect:()=>({ready,time:T,still:still(),leaving:!!left})
};
};
