'use strict';
window.createDreamLoading=function({root,settings={}}){
 const q=id=>root.querySelector('#'+id),motion=q('loadingMotion'),canvas=q('loadingEffects'),ctx=canvas.getContext('2d'),query=matchMedia('(prefers-reduced-motion: reduce)');
 let stopped=false,failed=false,paused=false,raf=0,last=0,time=0;
 const reduced=()=>paused||settings.reducedMotion||query.matches;
 const particles=Array.from({length:44},(_,i)=>({x:.25+(i*0.61803398875%1)*.7,y:.06+(i*.381966%1)*.75,r:1+i%3,s:.3+i%5*.13}));
 function paint(){
  const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='screen';
  for(let k=0;k<4;k++){
   const t=(time*.11+k*.25)%1,x=w*(.78-.48*t),y=h*(.2-.13*Math.sin(t*Math.PI)+.25*t);
   const glow=ctx.createRadialGradient(x,y,0,x,y,22);glow.addColorStop(0,'#fff7d7');glow.addColorStop(.13,'#ffdf8e');glow.addColorStop(1,'#ffca6100');ctx.fillStyle=glow;ctx.fillRect(x-22,y-22,44,44);
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w*.045,y-h*.03,x+w*.075,y-h*.008);ctx.strokeStyle='#ffe4a766';ctx.lineWidth=1.3;ctx.stroke();
  }
  for(const p of particles){const x=p.x*w+Math.sin(time*p.s+p.y*30)*10,y=p.y*h-Math.sin(time*.3+p.x*8)*15,a=.18+.65*(.5+.5*Math.sin(time*p.s+p.x*40));ctx.fillStyle=`rgba(255,231,169,${a})`;ctx.beginPath();ctx.ellipse(x,y,p.r,p.r,0,0,Math.PI*2);ctx.fill();if(p.r===3){ctx.strokeStyle=`rgba(255,241,200,${a*.6})`;ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();}}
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
