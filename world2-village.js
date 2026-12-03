'use strict';
/* Optional village life: no new main-story gates; discoveries reward once, baking consumes materials. */
(()=>{
 const C=DREAM_CONTENT;
 const notes=[
  {id:'terrace',map:11,x:1600,y:431,name:'창가에 남긴 자리',text:'봉순당 창가에는 늘 빈 의자가 하나 있었대요. 손님이 없어도, 봉순은 그 자리만 닦아 두었어요.'},
  {id:'recipe',map:15,x:1730,y:211,name:'실패해도 나눠 먹기',text:'연습 쪽지 한 귀퉁이에 적혀 있어요. 조금 타면 작은 조각으로 나누자. 둘이 먹으면 금방 없어지니까.'},
  {id:'windmill',map:16,x:2830,y:211,name:'풍차 아래 도시락',text:'풍차 소리가 세 번 들리면 점심시간. 먼저 온 사람이 도시락을 펴고, 늦은 친구 몫은 가장 따뜻한 쪽에 두었대요.'}
 ];
 const found=n=>'w2_keepsake_'+n.id,claimed=n=>'w2_thanks_'+n.id;
 C.worldFlags.push(...notes.flatMap(n=>[found(n),claimed(n)]));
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
 const original=createDreamWorld2;
 window.createDreamWorld2=function(api){
  const system=original(api),s=()=>api.state;let reading=false;
  system.objects.push(...notes.map(n=>({...n,kind:'keepsake',label:n.name+' · 선택 탐험'})),{id:'villageThanks',map:11,x:2890,y:651,kind:'thanks',label:'봉순당 바구니 · 답례와 간식'});
  system.objects.push({id:'villageCroi',map:11,x:850,y:651,kind:'resident',gate:'w2_coldOvenAlley',label:'돌아온 크루아와 이야기'},{id:'villageShushu',map:11,x:2680,y:651,kind:'resident',gate:'w2_sugarSnowSlope',label:'돌아온 슈슈와 이야기'});
  const nearest=system.nearest,interact=system.interact;
  system.nearest=function(){const n=nearest();if(n?.object.kind==='resident'&&!s().flags[n.object.gate])return null;return n?.object.kind==='keepsake'&&s().flags[found(n.object)]?null:n;};
  function rewardMenu(){
   const owner=s(),available=pending(owner),n=available[0],allDone=notes.every(n=>owner.flags[claimed(n)]);
   const message=n?'「'+n.name+'」을 찾아 주었구나. 필요한 걸 하나 골라.':allDone?'세 기록과 답례를 모두 챙겼어요. 봉순당에 따뜻한 이야기가 하나 더 늘었네요.':'곁길에 남은 세 가지 생활 기록을 찾아보세요. 찾지 않아도 본 이야기는 끝까지 진행할 수 있어요.';
   api.openModal('villageThanks','봉순당의 답례와 간식',`<div class="village-thanks"><p>${message}</p><small>발견 ${notes.filter(n=>owner.flags[found(n)]).length} / 3 · 받을 답례 ${available.length}개</small>${n?'<div class="village-reward-options"></div>':''}</div>`,'몽글 오븐 마을 · 선택 탐험');
   // Use the existing item renderer rather than inventing a new item or icon.
   const root=document.querySelector('.village-thanks');
   if(n){const choices=root.querySelector('.village-reward-options');choices.replaceChildren();
    for(const [id,title,detail]of [['cookie','회복 간식 2개','포근한 버터 쿠키 · 하나당 마음 3 회복'],['light','꿈빛 20개','장비 강화 등에 쓰는 꿈빛']]){
     const b=document.createElement('button');b.className='primary';const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=title;small.textContent=detail;b.append(strong,small);choices.append(b);
     b.onclick=()=>{if(s()!==owner||owner.flags[claimed(n)]||!owner.flags[found(n)])return;owner.flags[claimed(n)]=true;if(id==='cookie')api.add('cookie',2);else owner.light+=20;api.save();api.refresh();api.closeModal();api.toast(title+'를 받았어요. 다음 순찰도 든든하게!',3);};
    }
   }else{const p=document.createElement('p');p.textContent=allDone?'선택 탐험 완료 · 이제 열린 길을 자유롭게 즐기세요.':'광장 위쪽 창가, 숙성실 위층, 풍차길 위쪽 곁길을 둘러보세요.';root.append(p);}
   if(owner.flags.w2_coldOvenAlley){
    const bake=document.createElement('button');bake.className='secondary village-bake';
    const flour=api.own('w2Flour');bake.textContent='쿠키 1개 굽기 · 밀가루 4개 (보유 '+flour+'개)';
    bake.disabled=flour<4||api.own('cookie')>=999;root.append(bake);
    const hint=document.createElement('small');hint.textContent='봉순이 버터를 보태요. 쿠키는 가방에서 먹거나 Q로 마음 3을 회복해요.';root.append(hint);
    let baked=false;bake.onclick=()=>{
     if(baked||s()!==owner||!owner.flags.w2_coldOvenAlley||api.own('cookie')>=999||!api.take?.('w2Flour',4))return;
     baked=true;bake.disabled=true;api.add('cookie',1);api.save();api.refresh();api.closeModal();api.toast('밀가루로 포근한 버터 쿠키 1개를 구웠어요. 가방 또는 Q로 먹어요.',4);
    };
   }
  }
  system.interact=function(o,resonance=false){
   if(o?.kind==='keepsake'){
    if(reading||s().flags[found(o)])return true;const owner=s(),key='w2-keepsake-'+o.id;reading=true;C.dialogue[key]=[['narrator',o.text],['narrator','광장의 답례 바구니에서 간식이나 꿈빛을 고를 수 있어요. 이 기록은 필수 의뢰가 아니에요.']];if(!C.remoteScenes.includes(key))C.remoteScenes.push(key);
    api.dialogue(key,()=>{reading=false;if(s()!==owner||owner.flags[found(o)])return;owner.flags[found(o)]=true;api.save();api.refresh();});return true;
   }
   if(o?.kind==='resident'){if(!s().flags[o.gate])return false;api.toast(o.id==='villageCroi'?(phase(s())>=3?'크루아: 이제 불이 무섭기만 하진 않아요. 제가 화덕을 지킬게요!':'크루아: 골목 불씨는 제가 보고 있어요. 광장에서 편히 쉬세요!'):(phase(s())>=4?'슈슈: 조금 탄 빵도 맛있어! 내일도 같이 먹자!':'슈슈: 돌아왔구나! 봉순당 창가 위에도 누가 쪽지를 두었어.'),5);return true;}
   if(o?.kind==='thanks'){rewardMenu();return true;}
   if(o?.id==='bongsun'&&!['coldPlaza','porridgeEntry','twoApplications'].includes(DREAM_WORLD2.quest(s())?.id)){
    const result=interact(o,resonance);api.toast('봉순: '+phases[phase(s())].line+' · 마음 회복',5);return result;
   }
   return interact(o,resonance);
  };
  return system;
 };
 const R=DreamRenderer.prototype,draw=R.drawDecorations;
 R.drawDecorations=function(map){
  draw.call(this,map);const s=this.r.state;if(s.map<10)return;
  for(const n of notes)if(n.map===s.map&&!s.flags[found(n)]){this.w2Prop('recipe',0,n.x,n.y,70);this.text(n.name+' · 선택',n.x,n.y-88,13,'#fff0c4','center',650);}
  if(s.map!==11)return;
  const stage=phase(s);this.w2Prop('cellar',5,2890,651,115);this.text('답례 바구니 · '+(pending(s).length?'받을 선물 '+pending(s).length:'답례 · 간식 굽기'),2890,505,14,'#fff0c4','center',650);
  this.text(phases[stage].name,1660,335,19,'#fff1c6','center',700);
  if(stage>=1){this.w2Prop('oven',1,1810,651,130);this.glow(1810,580,38,'#efb866');}
  if(stage>=2){this.w2Prop('cellar',4,2360,431,120);this.item('w2Recipe',2360,320,62);}
  if(stage>=3)this.w2Prop('oven',2,2000,651,65);
  if(stage>=4){this.item('w2Brioche',2360,345,72);this.item('w2Madeleine',2440,350,48);}
 };
})();
