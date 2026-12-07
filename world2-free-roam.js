'use strict';
/* Optional post-story patrol. First-clear flags and boss records never change. */
(()=>{
 const C=DREAM_CONTENT, routes=[[12,14,16],[13,17,18]],reward=8;
 const normalize=raw=>({round:Number.isFinite(raw?.round)?Math.max(0,Math.min(1000000,Math.floor(raw.round))):0,visited:Array.isArray(raw?.visited)?[...new Set(raw.visited.filter(m=>routes.flat().includes(m)))]:[]});
 const data=s=>s.w2.patrol||(s.w2.patrol=normalize());
 const maps=s=>routes[data(s).round%routes.length];
 // Prefer the current region, then the fewest unlocked exits; avoid fixed-order backtracking.
 const nextMap=s=>{const pending=maps(s).filter(m=>!data(s).visited.includes(m)),distance=new Map([[s.map,0]]),queue=[s.map];for(let i=0;i<queue.length;i++){const m=queue[i];for(const e of C.exits[m]||[]){if(e.gate&&!s.flags[e.gate]||distance.has(e.to))continue;distance.set(e.to,distance.get(m)+1);queue.push(e.to);}}return pending.sort((a,b)=>(distance.get(a)??Infinity)-(distance.get(b)??Infinity))[0];};
 const ready=s=>!!s.flags.w2_completed&&maps(s).every(m=>data(s).visited.includes(m));
 const record=(s,e)=>{if(!s.flags.w2_completed||!e.repeatAfter||!maps(s).includes(s.map)||data(s).visited.includes(s.map))return false;data(s).visited.push(s.map);return true;};
 const claim=(s,round)=>{if(!ready(s)||data(s).round!==round||s.rpg.fragments>100000000-reward)return false;s.rpg.fragments+=reward;data(s).round++;data(s).visited=[];return true;};
 const exchange=s=>{if(!s.flags.w2_completed||!(s.rpg.inventory.w2Flour>=8)||s.rpg.fragments>99999996)return false;s.rpg.inventory.w2Flour-=8;s.rpg.fragments+=4;return true;};
 const label=s=>ready(s)?'일시정지 → 광장으로 · 순찰 보상 8개 받기':'다음: '+C.maps[nextMap(s)].name+' · 일반 몬스터 1마리 정화';
 window.DREAM_W2_PATROL={normalize,maps,nextMap,ready,record,claim,exchange,label,reward};
 const init=DREAM_WORLD2.initialize;
 DREAM_WORLD2.initialize=function(s,raw){init(s,raw);s.w2.patrol=normalize(raw?.w2?.patrol);s.w2.patrol.visited=s.w2.patrol.visited.filter(m=>maps(s).includes(m));return s;};
 const target=DREAM_WORLD2.target;
 DREAM_WORLD2.target=function(s){if(!s.flags.w2_completed||s.map<10)return target.call(this,s);const map=ready(s)?11:nextMap(s),enemy=C.maps[map].enemies.find(e=>e.repeatAfter);return {map,x:map===11?2890:enemy?.x??850,y:map===11?651:enemy?.y??651,kind:'story',label:label(s)};};
 const original=createDreamWorld2;
 window.createDreamWorld2=function(api){
  const system=original(api),hud=system.hud,interact=system.interact;
  system.hud=function(){hud();const s=api.state;if(s.map<10||!s.flags.w2_completed)return;document.getElementById('questTitle').textContent='선택 순찰 · 몽글 마을의 온기';document.getElementById('questDetail').textContent=label(s);document.getElementById('questCount').textContent=data(s).visited.length+' / 3 지역 · 자유 탐험';};
  system.interact=function(o,resonance=false){const result=interact(o,resonance),owner=api.state;if(o?.kind!=='thanks'||!owner.flags.w2_completed)return result;
   const root=document.querySelector('.village-thanks');if(!root)return result;
   const title=document.createElement('h3');title.textContent='선택 순찰과 강화 재료';root.append(title);
   const text=document.createElement('p');text.textContent=label(owner)+' · 시간 제한 없이 원하는 때 진행해요. 보스는 포함하지 않아요.';root.append(text);
   for(const [name,disabled,action]of [
    ['순찰 보상 · 강화 잔해물 8개',!ready(owner),(()=>{const round=data(owner).round;return ()=>claim(owner,round);})()],
    ['밀가루 8개 → 강화 잔해물 4개 (보유 '+api.own('w2Flour')+'개)',api.own('w2Flour')<8,()=>exchange(owner)]]){
     const b=document.createElement('button');b.className='secondary village-bake';b.textContent=name;b.disabled=disabled;let used=false;
     b.onclick=()=>{if(used||api.state!==owner||!action())return;used=true;b.disabled=true;api.save();api.refresh();api.closeModal();api.toast('강화 잔해물을 받았어요. 가방 → 장비 선택 → 강화에서 사용해요.',5);};root.append(b);
   }
   const hint=document.createElement('small');hint.textContent='보상은 순찰당 한 번. 수령하면 다른 세 지역의 순찰이 열려요. 남는 장비를 분해해도 강화 잔해물을 얻어요.';root.append(hint);return result;
  };return system;
 };
})();
