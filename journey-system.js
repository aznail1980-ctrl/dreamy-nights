'use strict';
window.createDreamJourney=function(api){
 const C=window.DREAM_CONTENT,$=id=>document.getElementById(id),s=()=>api.state;
 const names={herb:'별잎',chest:'보물상자',treasure:'기억 상자',beacon:'길등',altar:'꿈종',tideBell:'조수종',windVane:'풍향계',starChart:'별지도',archiveBook:'순찰 기록',waterWheel:'수차'};
 function enemyTarget(ids,mapOnly){
  const options=[];C.maps.forEach((m,map)=>m.enemies.forEach(e=>{if(!e.wild&&(ids?ids.includes(e.id):map===mapOnly)&&!s().killed.includes(e.id)){
   const live=map===s().map?api.enemies.find(v=>v.id===e.id&&!v.dead):e;if(live)options.push({map,x:live.x,y:live.floorY??e.y??651,label:(C.regionCreatures?.[e.variant]?.name||(e.variant==='tideBell'?'조수종 소라게':C.creatures[e.type].name))+' · 정화하기',kind:'enemy'});
  }}));return options.sort((a,b)=>(a.map===s().map?0:1)-(b.map===s().map?0:1)||Math.abs(a.x-api.player.x)-Math.abs(b.x-api.player.x))[0];
 }
 function target(){
  const w2=window.DREAM_WORLD2?.target(s());if(w2)return w2;
  if(s().map>=10&&window.DREAM_WORLD2)return null;
  const local=C.dungeonObjective?.(s(),api.player,api.enemies);if(local)return local;
  const q=C.quests[api.activeQuest()];if(!q)return C.chapterBridge?.target(s())||null;
  if(q.ids)return enemyTarget(q.ids);
  if(q.npc){const n=C.npcs[q.npc];return{map:q.map,x:n.x,y:n.y,label:{cookedFirst:'마들렌과 도시락 만들기',letterRead:'편지 조각 맡기기 · 뒤뚱에게',readyForBoss:'임명장 보여주기 · 루멘에게',journalReturned:'순찰 일지 돌려주기 · 루멘에게'}[q.flag]||n.name+' 만나기',kind:'npc'};}
  if(['archiveRead','bridgeOpened'].includes(q.flag)){const foe=enemyTarget(null,q.map);if(foe)return foe;}
  let id={starChartRead:'starChart',archiveRead:'archiveBook',bridgeOpened:'waterWheel',completed:'dreamBell'}[q.flag];
  if(q.flag==='tideAttuned')id='tideBell'+[0,2,1][Math.min(2,s().world.tideStep||0)];
  if(q.flag==='windAttuned')id='windVane'+Math.max(0,s().world.vanes.findIndex((v,i)=>v!==[1,3,0][i]));
  const o=C.objects.find(o=>o.id===id);if(o){let label={starChart:'두 신호 겹치기 · 별지도에서',archiveBook:'마지막 순찰 기록 읽기',waterWheel:'수차 복구하기',dreamBell:'꿈종에 기억 모으기'}[id]||names[o.kind];
   if(o.kind==='tideBell')label=['낮은 종','가운데 종','높은 종'][o.index]+' 울리기';
   if(o.kind==='windVane')label=(o.index+1)+'번째 풍향계 · '+['동','서','북'][o.index]+'쪽으로';
   return{map:o.map,x:o.x,y:o.y,label,kind:'object',id:o.id};
  }
  return{map:q.map,x:q.targetX||0,y:q.targetY??651,label:q.name,kind:'story'};
 }
 // The very next place to go, in words. at = that same place, for the star and the arrow on the picture.
 // One line for how (14 letters), one for what (16): 'how · what'. A label is 'what · more'; more is dropped where it would not fit.
 const place=i=>C.maps[i].name.split(' · ')[0],what=label=>label.length>16?label.split(' · ')[0]:label;
 let at=null;
 function step(){instruction();return at;}
 function instruction(t=target()){
  at=null;
  if(!t)return'자유 탐험 · 남은 기억과 부탁 찾기';
  const q=api.player,p={...q,y:q.grounded||q.climbing||q.lift?q.y:q.groundY??q.y}; // in the air, the floor below counts
  if(t.map!==s().map){const ex=api.route(t.map);
   // After an expedition the pause window leads home: nobody has to walk every room back. A way out that leads straight there is still shown.
   if(ex?.to!==t.map&&(t.map===2&&s().map<10&&(s().flags.completed||s().killed.includes('boss1'))||t.map===11&&s().map>=10&&(window.DREAM_WORLD2?.quest(s())?.map===11||window.DREAM_W2_PATROL?.ready(s()))))return'멈춤 창에서 '+(t.map===2?'항구로':'광장으로')+' · '+what(t.label);
   if(!ex)return place(t.map)+' · 수첩에서 단서 보기';t={map:s().map,x:ex.x,y:ex.y??651,label:place(ex.to)+' · 출구로',kind:'exit'};}
  at={x:t.x,y:t.y,kind:t.kind,up:0};
  const routeHint=window.DREAM_W2_ROUTES?.instruction?.(s(),p,t,what(t.label));if(routeHint){at=routeHint.at;return routeHint.text;}
  const route=C.nextRouteLadder?.(C.maps[s().map],p,t);
  if(route)at={x:route.ladder.x,y:p.y,kind:'ladder',up:route.up?1:-1};
  if(route)return(route.ladder.x<p.x?'← ':'→ ')+'사다리로 '+(route.up?'위층':'아래층')+' · '+what(t.label);
  if(Math.abs(p.y-t.y)>85){const up=t.y<p.y,floors=[{x:0,y:651,w:C.maps[s().map].width},...C.maps[s().map].platforms],ls=C.maps[s().map].ladders.filter(l=>(up?l.top<p.y-70:l.bottom>p.y+70)&&floors.some(f=>Math.abs(f.y-p.y)<70&&l.x>=f.x-5&&l.x<=f.x+f.w+5&&f.y>=l.top-5&&f.y<=l.bottom+5)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)),l=ls[0];if(l)at={x:l.x,y:p.y,kind:'ladder',up:up?1:-1};else if(p.climbing)at=null;return(l?(l.x<p.x?'← ':'→ '):'')+'사다리로 '+(up?'위층':'아래층')+' · '+what(t.label);}
  const free=s().map===0&&!s().flags.firstMemory&&t.kind==='enemy'?' · 다른 적은 선택':'';
  return(Math.abs(t.x-p.x)<(t.kind==='enemy'?165:100)?t.kind==='enemy'?t.label.endsWith(' · 정화하기')?'정화 · '+t.label.slice(0,-7):t.label:'상호작용 · '+what(t.label):(t.x<p.x?'← ':'→ ')+t.label)+free;
 }
  // The next step in words, and the patrol's own count unless this place has a search of its own.
  function update(now){const t=target(),line=instruction(t);if($('nextAction').textContent!==line){const [how,...rest]=line.split(' · ');const more=rest.join(' · ');$('nextAction').className='go'+(how.length>14?' far':more.length>16?' cut':'');$('nextAction').innerHTML='<b>'+how+'</b>'+(more?'<i> · </i><span>'+more+'</span>':'');}
  return t?.dungeon?{title:t.dungeon,n:t.progress,goal:t.total}:now;
 }
 return{target,instruction,step,update};
};
