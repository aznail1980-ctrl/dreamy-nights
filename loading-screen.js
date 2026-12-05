'use strict';
window.createDreamLoading=function({root,settings={}}){
 const q=id=>root.querySelector('#'+id),motion=q('loadingMotion'),canvas=q('loadingEffects'),ctx=canvas.getContext('2d'),query=matchMedia('(prefers-reduced-motion: reduce)');
 let stopped=false,failed=false,paused=false,raf=0,last=0,time=0;
 const reduced=()=>paused||settings.reducedMotion||query.matches;
 // One continuous beam stays attached to the lantern. Coordinates are measured
 // on the 1672 x 941 background plate; cover cropping is applied identically.
 const stars=Array.from({length:22},(_,i)=>({x:.2+(i*.618034%1)*.65,y:.04+(i*.381966%1)*.34,r:.5+i%2*.4}));
 function paint(){
  const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);
  if(root.classList.contains('load-art-missing'))return;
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
  for(const p of stars){ctx.fillStyle=`rgba(255,236,195,${.12+.18*(.5+.5*Math.sin(time*.6+p.x*40))})`;ctx.beginPath();ctx.arc(p.x*w,p.y*h,p.r,0,Math.PI*2);ctx.fill();}
  ctx.restore();
 }
 function resize(){canvas.width=Math.min(1440,Math.max(1,root.clientWidth));canvas.height=Math.max(1,Math.round(canvas.width*root.clientHeight/Math.max(1,root.clientWidth)));paint();}
 function frame(now){raf=0;if(stopped||failed||document.hidden||reduced())return;if(last)time+=Math.min(.08,(now-last)/1000);last=now;paint();raf=requestAnimationFrame(frame);}
 function refresh(){cancelAnimationFrame(raf);raf=0;last=0;const still=reduced()||failed||document.hidden||stopped;root.classList.toggle('load-still',still);motion.disabled=Boolean(settings.reducedMotion||query.matches);motion.textContent=motion.disabled?'편안한 연출':paused?'움직임 켜기':'움직임 멈추기';motion.setAttribute('aria-pressed',String(!reduced()));if(!still)raf=requestAnimationFrame(frame);}
 const observer=new ResizeObserver(resize);observer.observe(root);
 const art=root.querySelector('.load-keyart');art.addEventListener('error',()=>root.classList.add('load-art-missing'),{once:true});if(art.complete&&!art.naturalWidth)root.classList.add('load-art-missing');
 motion.onclick=()=>{paused=!paused;refresh();};q('loadingRetry').onclick=()=>location.reload();query.addEventListener('change',refresh);document.addEventListener('visibilitychange',refresh);resize();refresh();
 function dispose(){cancelAnimationFrame(raf);observer.disconnect();query.removeEventListener('change',refresh);document.removeEventListener('visibilitychange',refresh);root.setAttribute('aria-busy','false');root.classList.add('load-still');}
 return {
  progress(done,total){if(stopped||failed)return;const percent=Math.min(100,Math.max(0,Math.floor(done/Math.max(1,total)*100)));q('loadBar').style.width=percent+'%';q('loadingPercent').textContent=percent+'%';q('loadProgress').setAttribute('aria-valuenow',percent);q('loadProgress').setAttribute('aria-valuetext',`모험 준비 ${percent}%`);q('loadingText').textContent=percent<35?'잠든 항구에 꿈빛을 모으고 있어요.':percent<80?'등대의 빛을 따라 꿈길이 열리고 있어요.':'준비가 끝나가요. 곧 모험이 시작됩니다.';},
  fail(count){failed=true;dispose();root.classList.add('load-error');q('loadingText').textContent=`그림 ${count}개를 불러오지 못했어요. 연결을 확인하고 다시 시도해주세요.`;q('loadingRetry').hidden=false;q('loadingTip').textContent='다시 준비해도 저장한 모험은 그대로 남아 있어요.';motion.hidden=true;},
  finish(){stopped=true;dispose();}
 };
};
