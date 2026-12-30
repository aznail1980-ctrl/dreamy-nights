'use strict';
/* Village life after the ovens: how the plaza changes, three keepsakes off the road, and the one window of Bongsun's basket
   (thanks · baking · patrol · evening stories). No main-story gates. Patrol rules: world2-free-roam.js · stories: world2-afterglow.js. */
(()=>{
 const C=DREAM_CONTENT;
 const notes=[
  {id:'terrace',map:11,x:1600,y:431,name:'창가에 남긴 자리',where:'광장 위쪽 창가',text:'봉순당 창가에는 늘 빈 의자가 하나 있었대요. 손님이 없어도, 봉순은 그 자리만 닦아 두었어요.'},
  {id:'recipe',map:15,x:1730,y:211,name:'실패해도 나눠 먹기',where:'숙성실 위층',text:'연습 쪽지 한 귀퉁이에 적혀 있어요. 조금 타면 작은 조각으로 나누자. 둘이 먹으면 금방 없어지니까.'},
  {id:'windmill',map:16,x:2830,y:211,name:'풍차 아래 도시락',where:'풍차길 위쪽 곁길',text:'풍차 소리가 세 번 들리면 점심시간. 먼저 온 사람이 도시락을 펴고, 늦은 친구 몫은 가장 따뜻한 쪽에 두었대요.'}
 ];
 const found=n=>'w2_keepsake_'+n.id,claimed=n=>'w2_thanks_'+n.id;
 C.worldFlags.push(...notes.flatMap(n=>[found(n),claimed(n)])); // without this line a saved record loses them
 const phases=[
  {name:'식어 있는 광장',line:'아직 화덕이 차갑다. 왼쪽 오븐 골목부터 살펴봐. 돌아오면 빵은 챙겨 줄 테니.'},
  {name:'골목에서 돌아온 온기',line:'골목에 불이 돌아왔구나. 아침 장사를 다시 해도 되겠어. 고생했다. 빵 먹고 가.'},
  {name:'다시 펼친 두 사람의 레시피',line:'그 레시피를 아직 갖고 있었구나. 오른쪽 풍차길에 가거든 버터 향도 한번 맡아 봐.'},
  {name:'첫 빵을 기다리는 광장',line:'예열은 끝났다. 이제 둘이 구울 차례야. 무리하지 말고, 준비되면 중앙 화덕으로 와.'},
  {name:'함께 굽는 밤',line:'좀 타면 어떠냐. 이렇게 나눠 먹으면 되지. 다음에도 네 자리는 남겨 두마.'}
 ];
 const phase=s=>s.flags.w2_completed?4:s.flags.w2_preheat?3:s.flags.w2_halfRecipe?2:s.flags.w2_coldOvenAlley?1:0;
 const pending=s=>notes.filter(n=>s.flags[found(n)]&&!s.flags[claimed(n)]);
 window.DREAM_W2_VILLAGE={notes,phase,phases,pending};

 /* ── the basket ── */
 function basket(api){
  const W=window.DREAM_WINDOWS,U=window.DREAM_BENCH,{at}=window.DREAM_WINDOW_UI,{F,SX}=W.size(),owner=api.state,f=owner.flags;
  const P=f.w2_completed&&window.DREAM_W2_PATROL,A=P&&window.DREAM_W2_AFTERGLOW;
  const gift=pending(owner)[0],all=notes.every(n=>f[claimed(n)]),count=notes.filter(n=>f[found(n)]).length,flour=api.own('w2Flour'),full=api.own('cookie')>=999,tally='발견 '+count+' / 3 · 받을 답례 '+pending(owner).length+'개';
  const message=gift?'「'+gift.name+'」'+((gift.name.charCodeAt(gift.name.length-1)-44032)%28?'을':'를')+' 찾아 주었구나. 필요한 걸 하나 골라.':all?'세 기록과 답례를 모두 챙겼어요. 봉순당에 따뜻한 이야기가 하나 더 늘었네요.':'곁길에 남은 세 가지 생활 기록을 찾아보세요. 찾지 않아도 본 이야기는 끝까지 진행할 수 있어요.';
  const card=(map,name,status,done,cls)=>`<article class="card3 ${cls}${done?' is-done':''}" role="listitem"><img src="${DREAM_ART_V49.files[C.maps[map].backdrop]}" alt=""><div><b>${name}</b><small>${done?U.mark('check'):''}${status}</small></div></article>`;
  const board=P?`<section class="patrol-picture-board" aria-label="이번 선택 순찰의 세 지역"><h2>오늘의 온기 지도</h2><p>다시 찾아온 걱정을 돌보고, 돌아와 함께 구워요. 시간 제한은 없어요.</p><div class="cards3" role="list">${P.maps(owner).map((m,i)=>{const done=owner.w2.patrol.visited.includes(m);return card(m,C.maps[m].name,done?'정화했어요':(i+1)+' · 1마리 정화',done,'patrol-picture-card');}).join('')}</div></section>`
   :`<section class="patrol-picture-board" aria-label="곁길에 남은 세 가지 생활 기록"><h2>곁길의 생활 기록</h2><p>${all?'선택 탐험 완료 · 이제 열린 길을 자유롭게 즐기세요.':'광장 위쪽 창가, 숙성실 위층, 풍차길 위쪽 곁길을 둘러보세요.'}</p><div class="cards3" role="list">${notes.map(n=>card(n.map,f[found(n)]?n.name:'아직 못 찾은 기록',f[claimed(n)]?'답례를 받았어요':f[found(n)]?'발견 · 받을 답례 있음':n.where,f[claimed(n)],'note-card')).join('')}</div></section>`;
  const next=A?A.next(owner):-1;
  const stories=A?`<section class="village-afterglow"><h2>돌아온 뒤의 이야기</h2><p>${next>=0?'바구니 곁에 친구들이 기다리고 있어요. 원할 때 이야기를 들어보세요.':A.read(owner).length===3?'세 이야기가 광장 위층 식탁에 남았어요. 순찰과 재료 수집은 계속할 수 있어요.':'순찰 보상을 받으면 마을의 다음 이야기가 열려요. 세 번의 귀환에 각각 한 편씩 준비되어 있어요.'}</p><div class="row0">${A.chapters.map((c,i)=>owner.w2.patrol.round<i+1?'':U.pill('data-story="'+i+'"',(A.read(owner).includes(i)?'다시 듣기 · ':'이야기 듣기 · ')+c.title)).join('')}</div></section>`:'';
  const act=(id,name,line,off,main)=>`<button type="button" class="opt press${main&&!off?' main':''}" data-basket="${id}"${off?' disabled':''}><span><b>${name}</b>${line?`<small>${line}</small>`:''}</span></button>`;
  const ready=P&&P.ready(owner);
  const right=(gift?act('cookie','회복 간식 2개','포근한 버터 쿠키 · 하나당 마음 3 회복')+act('light','꿈빛 20개','장비 강화 등에 쓰는 꿈빛'):'')
   +(P?`<p class="kind">선택 순찰과 강화 재료</p>${act('claim','순찰 보상 · 강화 잔해물 8개','',!ready,true)}<p class="sm">${P.label(owner)} · 시간 제한 없이 원하는 때 진행해요. 보스는 포함하지 않아요.</p>${act('exchange','밀가루 8개 → 강화 잔해물 4개 (보유 '+flour+'개)','',flour<8)}<p class="sm">보상은 순찰당 한 번. 수령하면 다른 세 지역의 순찰이 열려요. 남는 장비를 분해해도 강화 잔해물을 얻어요.</p>`:'')
   +(f.w2_coldOvenAlley?`<p class="kind">쿠키 굽기</p>${act('bake','쿠키 1개 굽기 · 밀가루 4개 (보유 '+flour+'개)','',flour<4||full)}<p class="sm">봉순이 버터를 보태요. 쿠키는 가방에서${F?' 먹고':' 먹거나 Q로'} 마음 3을 회복해요.</p>`:'');
  W.show(api,'villageThanks','봉순당의 답례와 간식',`<div class="ptitle l"><h1>봉순당의 답례와 간식</h1>${F?'':'<p>'+tally+'</p>'}</div>${U.purse(owner.light,owner.rpg.fragments)}
   <div class="village-thanks l" tabindex="-1"${at({left:F?SX:78,width:F?'calc(100% - '+(SX*2+296)+'px)':790})}>${F?'<p class="sm">'+tally+'</p>':''}<p class="say jua">${message}</p>${board}${stories}</div>${right?`<div class="opts r" role="group" aria-label="바구니에서 할 수 있는 일">${right}</div>`:''}`,{scene:{h:owner.active},redraw:()=>basket(api)});
  // Each press works once, and only for the record it was drawn for.
  let used=false;
  const close=text=>{api.save();api.refresh();api.closeModal();api.toast(text,4);};
  const thank=(name,give)=>()=>{if(!gift||f[claimed(gift)]||!f[found(gift)])return false;f[claimed(gift)]=true;give();close(name+'를 받았어요. 다음 순찰도 든든하게!');return true;};
  const round=P&&owner.w2.patrol.round,dust=()=>close('강화 잔해물을 받았어요. 가방 → 장비 선택 → 강화에서 사용해요.');
  const doing={cookie:thank('회복 간식 2개',()=>api.add('cookie',2)),light:thank('꿈빛 20개',()=>{owner.light+=20;}),
   bake(){if(!f.w2_coldOvenAlley||api.own('cookie')>=999||!api.take?.('w2Flour',4))return false;api.add('cookie',1);close('밀가루로 포근한 버터 쿠키 1개를 구웠어요. 가방'+(F?'에서':' 또는 Q로')+' 먹어요.');return true;},
   claim(){if(!P?.claim(owner,round))return false;dust();return true;},exchange(){if(!P?.exchange(owner))return false;dust();return true;}};
  const box=document.getElementById('modalContent');
  box.querySelectorAll('[data-basket]').forEach(b=>b.onclick=()=>{if(!used&&api.state===owner)used=doing[b.dataset.basket]();});
  box.querySelectorAll('[data-story]').forEach(b=>b.onclick=()=>{if(used||api.state!==owner)return;used=true;const i=+b.dataset.story;api.closeModal();api.dialogue('w2-afterglow-'+i,()=>{if(api.state===owner&&A.complete(owner,i)){api.save();api.refresh();api.toast('광장 위층 식탁에 오늘의 기억이 남았어요.',4);}});});
 }

 const original=createDreamWorld2;
 window.createDreamWorld2=function(api){
  const system=original(api),s=()=>api.state,nearest=system.nearest,interact=system.interact;let reading=false;
  system.objects.push(...notes.map(n=>({...n,kind:'keepsake',label:n.name+' · 선택 탐험'})),{id:'villageThanks',map:11,x:2890,y:651,kind:'thanks',label:'봉순당 바구니 · 답례와 간식'},
   {id:'villageCroi',map:11,x:850,y:651,kind:'resident',gate:'w2_coldOvenAlley',label:'돌아온 크루아와 이야기'},{id:'villageShushu',map:11,x:2680,y:651,kind:'resident',gate:'w2_sugarSnowSlope',label:'돌아온 슈슈와 이야기'});
  system.nearest=function(){const n=nearest(),o=n?.object;return o?.kind==='resident'&&!s().flags[o.gate]||o?.kind==='keepsake'&&s().flags[found(o)]?null:n;};
  system.interact=function(o,resonance=false){
   if(o?.kind==='keepsake'){
    if(reading||s().flags[found(o)])return true;const owner=s(),key='w2-keepsake-'+o.id;reading=true;
    C.dialogue[key]=[['narrator',o.text],['narrator','광장의 답례 바구니에서 간식이나 꿈빛을 고를 수 있어요. 이 기록은 필수 의뢰가 아니에요.']];if(!C.remoteScenes.includes(key))C.remoteScenes.push(key);
    api.dialogue(key,()=>{reading=false;if(s()!==owner||owner.flags[found(o)])return;owner.flags[found(o)]=true;api.save();api.refresh();});return true;
   }
   if(o?.kind==='resident'){if(!s().flags[o.gate])return false;api.toast(o.id==='villageCroi'?(phase(s())>=3?'크루아: 이제 불이 무섭기만 하진 않아요. 제가 화덕을 지킬게요!':'크루아: 골목 불씨는 제가 보고 있어요. 광장에서 편히 쉬세요!'):(phase(s())>=4?'슈슈: 조금 탄 빵도 맛있어! 내일도 같이 먹자!':'슈슈: 돌아왔구나! 봉순당 창가 위에도 누가 쪽지를 두었어.'),5);return true;}
   if(o?.kind==='thanks'){basket(api);return true;}
   if(o?.id==='bongsun'&&!['coldPlaza','porridgeEntry','twoApplications'].includes(DREAM_WORLD2.quest(s())?.id)){
    s().hp=api.maxHP();api.save();api.refresh();api.toast('봉순: '+phases[phase(s())].line+' · 마음 회복',5);return true;
   }
   return interact(o,resonance);
  };
  return system;
 };

 /* ── the plaza ── */
 const R=DreamRenderer.prototype,draw=R.drawDecorations;
 R.drawDecorations=function(map){
  draw.call(this,map);const s=this.r.state;if(s.map<10)return;
  for(const n of notes)if(n.map===s.map&&!s.flags[found(n)]){this.w2Prop('recipe',0,n.x,n.y,70);this.thing(n.name+' · 선택',n.x,n.y-88);}
  if(s.map!==11)return;
  const stage=phase(s),gifts=pending(s).length;this.w2Prop('cellar',5,2890,651,115);this.thing('답례 바구니 · '+(gifts?'받을 선물 '+gifts:'답례 · 간식 굽기'),2890,505);
  if(stage>=1){this.w2Prop('oven',1,1810,651,130);this.glow(1810,580,38,'#efb866');}
  if(stage>=2){this.w2Prop('cellar',4,2360,431,120);this.item('w2Recipe',2360,320,62);}
  if(stage>=3)this.w2Prop('oven',2,2000,651,65);
  if(stage>=4){this.item('w2Brioche',2360,345,72);this.item('w2Madeleine',2440,350,48);}
  this.plate(phases[stage].name,1660,262); // above the window seat's own sign
 };
})();
