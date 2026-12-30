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
 const label=s=>ready(s)?'멈춤 → 광장으로 · 순찰 보상 8개 받기':'다음: '+C.maps[nextMap(s)].name+' · 일반 몬스터 1마리 정화';
 window.DREAM_W2_PATROL={normalize,maps,nextMap,ready,record,claim,exchange,label,reward};
 const init=DREAM_WORLD2.initialize;
 DREAM_WORLD2.initialize=function(s,raw){init(s,raw);s.w2.patrol=normalize(raw?.w2?.patrol);s.w2.patrol.visited=s.w2.patrol.visited.filter(m=>maps(s).includes(m));return s;};
 const target=DREAM_WORLD2.target;
 DREAM_WORLD2.target=function(s){if(!s.flags.w2_completed||s.map<10)return target.call(this,s);const map=ready(s)?11:nextMap(s),enemy=C.maps[map].enemies.find(e=>e.repeatAfter);// Words for the way: 'what · more', short enough for the patrol line.
  return ready(s)?{map,x:2890,y:651,kind:'story',label:'순찰 보상 받기 · 답례 바구니에서'}:{map,x:enemy?.x??850,y:enemy?.y??651,kind:'enemy',label:'일반 몬스터 1마리 · 정화하기'};};
 const original=createDreamWorld2;
 window.createDreamWorld2=function(api){ // the window that pays the reward is the basket in world2-village.js
  const system=original(api),hud=system.hud;
  system.hud=function(){const s=api.state;return s.map<10||!s.flags.w2_completed?hud():{title:'선택 순찰 · 몽글 마을의 온기',note:'자유 탐험',n:data(s).visited.length,goal:3};};
  return system;
 };
})();
