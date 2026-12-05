'use strict';
window.paintDreamHarborLights=function(ctx,time,w,h){
  const scale=Math.max(w/1672,h/941),x=(w-1672*scale)*.66+1290*scale,y=(h-941*scale)*.5+170*scale;
  const angle=Math.PI+time*Math.PI*2/16,side=Math.cos(angle),depth=Math.sin(angle);
  const endX=x+side*w*.78,endY=y+depth*h*.13;
  const facing=Math.pow(Math.max(0,depth),8),strength=.28+.42*Math.abs(side)+.08*facing;
  ctx.save();ctx.globalCompositeOperation='screen';
  // Layered soft edges and distance falloff, never a travelling head or tail.
  for(let i=12;i>=1;i--){
   const spread=h*(.045+i*.007)*( .45+.55*Math.abs(side));
   const g=ctx.createLinearGradient(x,y,endX,endY);g.addColorStop(0,`rgba(255,237,185,${strength/10})`);g.addColorStop(.55,`rgba(255,229,166,${strength/15})`);g.addColorStop(1,'rgba(255,229,166,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,y-3*scale);ctx.lineTo(endX,endY-spread);ctx.lineTo(endX,endY+spread);ctx.lineTo(x,y+3*scale);ctx.closePath();ctx.fill();
  }
  const radius=(21+facing*23)*scale,glow=ctx.createRadialGradient(x,y,0,x,y,radius);
  glow.addColorStop(0,`rgba(255,250,215,${.35+facing*.3})`);glow.addColorStop(.3,'rgba(255,223,148,.16)');glow.addColorStop(1,'rgba(255,220,140,0)');ctx.fillStyle=glow;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  // Glow is anchored to painted lanterns, never detached moving particles.
  const lanterns=[[1568,139,34],[1475,739,40],[1345,548,20],[1008,634,20],[1525,464,16],[1131,455,13],[1261,419,13],[1393,375,12],[1459,350,11],[1119,512,12],[1101,551,10],[1240,511,10]];
  const ox=(w-1672*scale)*.66,oy=(h-941*scale)*.5;
  for(let i=0;i<lanterns.length;i++){const [lx,ly,lr]=lanterns[i],px=ox+lx*scale,py=oy+ly*scale,r=lr*scale,brightness=.28+.22*Math.sin(time*(1.45+i%3*.17)+i*2.1)+.05*Math.sin(time*4.1+i);const g=ctx.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(255,235,166,${brightness})`);g.addColorStop(.3,`rgba(255,188,70,${brightness*.4})`);g.addColorStop(1,'rgba(255,181,60,0)');ctx.fillStyle=g;ctx.fillRect(px-r,py-r,r*2,r*2);}
  // A luminous current stays on the painted spiral, with no detached heads.
  ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);ctx.beginPath();ctx.moveTo(942,68);ctx.bezierCurveTo(830,63,706,80,728,109);ctx.bezierCurveTo(745,128,869,140,986,146);ctx.bezierCurveTo(1070,150,1053,166,1010,174);ctx.bezierCurveTo(914,184,790,189,720,207);ctx.bezierCurveTo(659,225,724,254,835,273);ctx.quadraticCurveTo(895,283,940,290);ctx.strokeStyle='rgba(255,236,161,.72)';ctx.lineWidth=1.7;ctx.shadowColor='#ffe39a';ctx.shadowBlur=7;ctx.setLineDash([14,28,3,23]);ctx.lineDashOffset=-time*24;ctx.stroke();ctx.restore();
  // A wave of brightness follows stars already painted on the spiral path.
  const pathStars=[[887,67],[822,74],[758,84],[744,111],[860,130],[967,139],[1021,156],[1035,174],[980,181],[909,185],[833,194],[770,204],[711,220],[721,244],[791,265],[868,275],[915,287]];
  for(let i=0;i<pathStars.length;i++){const [sx,sy]=pathStars[i],px=ox+sx*scale,py=oy+sy*scale,pulse=Math.pow(.5+.5*Math.sin(time*1.1-i*.45),3),r=10*scale,g=ctx.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,`rgba(255,244,193,${pulse*.48})`);g.addColorStop(.24,`rgba(255,217,119,${pulse*.15})`);g.addColorStop(1,'rgba(255,220,140,0)');ctx.fillStyle=g;ctx.fillRect(px-r,py-r,r*2,r*2);}

  ctx.restore();
 }
;
window.createDreamHarborStage=function(root){
 const art=root.querySelector('img'),water=root.querySelector('[data-harbor-water]'),canvas=root.querySelector('[data-harbor-effects]'),ctx=canvas.getContext('2d');let lastTime=0,dead=false;
 const scene=window.createDreamHarborScene(water,art,()=>draw(lastTime));
 function draw(time){if(dead)return;lastTime=time;const w=Math.min(1440,Math.max(1,root.clientWidth)),h=Math.max(1,Math.round(w*root.clientHeight/Math.max(1,root.clientWidth)));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}scene.draw(time,w,h);ctx.clearRect(0,0,w,h);scene.drawBoats?.(ctx,time,w,h);window.paintDreamHarborLights(ctx,time,w,h);}
 return {draw,dispose(){dead=true;scene.dispose();water.classList.remove('ready');ctx.clearRect(0,0,canvas.width,canvas.height);}};
};
window.createDreamLoading=function({root,settings={}}){
 const q=id=>root.querySelector('#'+id),motion=q('loadingMotion'),canvas=q('loadingEffects'),ctx=canvas.getContext('2d'),query=matchMedia('(prefers-reduced-motion: reduce)');
 root.setAttribute('aria-busy','true');root.classList.remove('load-error');q('loadingRetry').hidden=true;motion.hidden=false;
 const art=root.querySelector('.load-keyart');
 let harbor=null;
 let stopped=false,failed=false,paused=false,raf=0,last=0,time=0;
 const reduced=()=>paused||settings.reducedMotion||query.matches;
 // One continuous beam stays attached to the lantern. Coordinates are measured
 // on the 1672 x 941 background plate; cover cropping is applied identically.

 function paint(){const w=canvas.width,h=canvas.height;harbor?.draw(time,w,h);ctx.clearRect(0,0,w,h);if(root.classList.contains('load-art-missing'))return;harbor?.drawBoats?.(ctx,time,w,h);window.paintDreamHarborLights(ctx,time,w,h);}
 function resize(){canvas.width=Math.min(1440,Math.max(1,root.clientWidth));canvas.height=Math.max(1,Math.round(canvas.width*root.clientHeight/Math.max(1,root.clientWidth)));paint();}
 function frame(now){raf=0;if(stopped||failed||document.hidden||reduced())return;if(!last||now-last>=32){if(last)time+=Math.min(.1,(now-last)/1000);last=now;paint();}raf=requestAnimationFrame(frame);}
 function refresh(){cancelAnimationFrame(raf);raf=0;last=0;const still=reduced()||failed||document.hidden||stopped;root.classList.toggle('load-still',still);motion.disabled=Boolean(settings.reducedMotion||query.matches);motion.textContent=motion.disabled?'편안한 연출':paused?'움직임 켜기':'움직임 멈추기';motion.setAttribute('aria-pressed',String(!reduced()));if(!still)raf=requestAnimationFrame(frame);}
 const observer=new ResizeObserver(resize);observer.observe(root);
 harbor=window.createDreamHarborScene?.(q('loadingWater'),art,()=>{if(!stopped&&!failed)paint();});art.addEventListener('error',()=>root.classList.add('load-art-missing'),{once:true});if(art.complete&&!art.naturalWidth)root.classList.add('load-art-missing');
 motion.onclick=()=>{paused=!paused;refresh();};q('loadingRetry').onclick=()=>location.reload();query.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);resize();refresh();
 function dispose(){cancelAnimationFrame(raf);harbor?.dispose();observer.disconnect();query.removeEventListener('change',refresh);document.removeEventListener('visibilitychange',refresh);root.setAttribute('aria-busy','false');root.classList.add('load-still');}
 return {
  progress(done,total){if(stopped||failed)return;const percent=Math.min(100,Math.max(0,Math.floor(done/Math.max(1,total)*100)));q('loadBar').style.width=percent+'%';q('loadingPercent').textContent=percent+'%';q('loadProgress').setAttribute('aria-valuenow',percent);q('loadProgress').setAttribute('aria-valuetext',`모험 준비 ${percent}%`);q('loadingText').textContent=percent<35?'잠든 항구에 꿈빛을 모으고 있어요.':percent<80?'등대의 빛을 따라 꿈길이 열리고 있어요.':'준비가 끝나가요. 곧 모험이 시작됩니다.';},
  fail(count){failed=true;dispose();root.classList.add('load-error');q('loadingText').textContent=`그림 ${count}개를 불러오지 못했어요. 연결을 확인하고 다시 시도해주세요.`;q('loadingRetry').hidden=false;q('loadingTip').textContent='다시 준비해도 저장한 모험은 그대로 남아 있어요.';motion.hidden=true;},
  finish(){stopped=true;dispose();}
 };
};
