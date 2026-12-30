'use strict';
/* The friend in the shelter breathes, blinks and is glad to be greeted. */
window.DREAM_PET_SHELTER=(()=>{
 const cache=new Map();let stopCurrent=()=>{};
 function preview(p,happy=false){
  stopCurrent();const canvas=document.getElementById('petShelterPreview'),button=document.getElementById('petGreet'),a=window.DREAM_PET_MOTION_ART?.[p.species];if(!canvas||!a)return;
  let cancelled=false,raf=0,last=0,elapsed=0,happyUntil=happy?1.2:0,drawn=-1;
  const ctx=canvas.getContext('2d');let image=cache.get(a.file);if(!image){image=new Image();image.src=a.file;cache.set(a.file,image);}
  const draw=frame=>{const f=a.frames[frame],scale=(DREAM_PETS.grown(p)?660:520)/a.heights[DREAM_PETS.grown(p)?1:0];ctx.clearRect(0,0,1160,840);ctx.drawImage(image,...f.box,580-f.pivot[0]*scale,790-f.pivot[1]*scale,f.box[2]*scale,f.box[3]*scale);button.classList.add('motion-ready');canvas.dataset.frame=String(frame);};
  function tick(now){if(cancelled||!canvas.isConnected)return;const dt=last?Math.min(.1,(now-last)/1000):0;last=now;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.getElementById('stage').classList.contains('reduced-motion');if(!document.hidden&&!reduced)elapsed+=dt;const grown=DREAM_PETS.grown(p),frame=(grown?8:0)+(elapsed<happyUntil?7:!reduced&&elapsed%a.blink>a.blink-.14?5:4);if(image.complete&&image.naturalWidth&&frame!==drawn){draw(frame);drawn=frame;}raf=requestAnimationFrame(tick);}
  button.onclick=()=>{happyUntil=elapsed+1.2;drawn=-1;};
  stopCurrent=()=>{cancelled=true;cancelAnimationFrame(raf);};raf=requestAnimationFrame(tick);
 }
 return{preview};
})();
