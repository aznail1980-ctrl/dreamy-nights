'use strict';
/* Original post-story conversations. Existing world art is reused, never competitor imagery. */
(()=>{
 const C=DREAM_CONTENT,P=DREAM_W2_PATROL;
 const chapters=[
  {title:'다시 켜는 아침',item:'cookie',lines:[['croi','오늘은 제가 먼저 오븐을 켰어요. 무섭긴 했지만, 옆에서 기다려 주는 사람이 있었거든요.'],['bongsun','잘했어. 불이 무서우면 혼자 참지 말고 불러. 함께 지키면 되지.'],['madeleine','걱정이 다시 생겼다고 처음으로 돌아간 건 아니란다. 오늘도 따뜻하게 돌보면 돼.'],['narrator','광장 위층의 식탁에 크루아가 구운 쿠키가 놓였습니다.']]},
  {title:'빈자리 하나의 약속',item:'w2Madeleine',lines:[['shushu','오늘은 제일 큰 마들렌을 남겼어. 늦게 오는 친구 것도 있어야 하잖아!'],['madeleine','예전엔 제일 잘 만든 것만 보여 주고 싶었는데. 이제는 같이 먹을 사람이 먼저 생각나는구나.'],['bongsun','그럼 창가 자리 하나 더 닦아 놓자. 돌아오는 지킴이도 앉아야지.'],['narrator','식탁에 나눠 먹을 마들렌이 놓였습니다. 빈자리는 누군가를 기다리는 자리가 되었습니다.']]},
  {title:'내일도 함께 굽자',item:'w2Applications',lines:[['bongsun','또 순찰을 다녀왔구나. 오늘 빵은 우리가 챙겨 놓았다.'],['madeleine','대회 결과가 오기 전에도, 그 뒤에도 같이 굽기로 했어. 완벽한 날만 기다리지는 않으려고.'],['croi','다음엔 저도 한 쟁반 맡을게요. 조금 타면… 같이 먹는 거죠?'],['bongsun','그래. 내일도 문은 열어 둘 거야.'],['narrator','식탁 옆에 두 사람의 신청서가 놓였습니다. 모험이 끝난 뒤에도, 마을의 하루는 이어집니다.']]}
 ];
 const read=s=>s.w2.afterglow?.read||[];
 const next=s=>s.flags.w2_completed?chapters.findIndex((_,i)=>s.w2.patrol.round>=i+1&&!read(s).includes(i)):-1;
 const complete=(s,i)=>{if(!s.flags.w2_completed||!Number.isInteger(i)||i<0||i>=chapters.length||s.w2.patrol.round<i+1||read(s).includes(i))return false;s.w2.afterglow.read.push(i);return true;};
 window.DREAM_W2_AFTERGLOW={chapters,next,read,complete};
 const init=DREAM_WORLD2.initialize;
 DREAM_WORLD2.initialize=function(s,raw){init(s,raw);s.w2.afterglow={read:Array.isArray(raw?.w2?.afterglow?.read)?[...new Set(raw.w2.afterglow.read.filter(i=>Number.isInteger(i)&&i>=0&&i<chapters.length&&s.w2.patrol.round>=i+1))]:[]};return s;};
 const original=createDreamWorld2;
 window.createDreamWorld2=function(api){
  const system=original(api),interact=system.interact;
  chapters.forEach((chapter,i)=>{const key='w2-afterglow-'+i;C.dialogue[key]=chapter.lines;if(!C.remoteScenes.includes(key))C.remoteScenes.push(key);});
  system.interact=function(o,resonance=false){const result=interact(o,resonance),s=api.state;if(o?.kind!=='thanks'||!s.flags.w2_completed)return result;
   const root=document.querySelector('.village-thanks');if(!root)return result;
   root.classList.add('village-fieldbook');
   const board=document.createElement('section');board.className='patrol-picture-board';board.setAttribute('aria-label','이번 선택 순찰의 세 지역');
   const heading=document.createElement('h3');heading.textContent='오늘의 온기 지도';board.append(heading);
   const intro=document.createElement('p');intro.textContent='다시 찾아온 걱정을 돌보고, 돌아와 함께 구워요. 시간 제한은 없어요.';board.append(intro);
   const cards=document.createElement('div');cards.className='patrol-picture-cards';cards.setAttribute('role','list');board.append(cards);
   P.maps(s).forEach((map,i)=>{const done=s.w2.patrol.visited.includes(map),card=document.createElement('article');card.className='patrol-picture-card'+(done?' is-done':'');card.setAttribute('role','listitem');const img=document.createElement('img');img.src=DREAM_ART_V49.files[C.maps[map].backdrop];img.alt='';img.loading='lazy';const caption=document.createElement('div'),name=document.createElement('strong'),status=document.createElement('span');name.textContent=C.maps[map].name;status.textContent=done?'✓ 정화했어요':(i+1)+' · 한 무리 정화';caption.append(name,status);card.append(img,caption);cards.append(card);});
   root.prepend(board);
   const story=document.createElement('section');story.className='village-afterglow';const title=document.createElement('h3');title.textContent='돌아온 뒤의 이야기';story.append(title);
   const index=next(s),hint=document.createElement('p');hint.textContent=index>=0?'바구니 곁에 친구들이 기다리고 있어요. 원할 때 이야기를 들어보세요.':read(s).length===3?'세 이야기가 광장 위층 식탁에 남았어요. 순찰과 재료 수집은 계속할 수 있어요.':'순찰 보상을 받으면 마을의 다음 이야기가 열려요. 세 번의 귀환에 각각 한 편씩 준비되어 있어요.';story.append(hint);
   chapters.forEach((chapter,i)=>{if(s.w2.patrol.round<i+1)return;const b=document.createElement('button');b.className='secondary afterglow-story';b.textContent=(read(s).includes(i)?'다시 듣기 · ':'이야기 듣기 · ')+chapter.title;let opened=false;b.onclick=()=>{if(opened||api.state!==s)return;opened=true;api.closeModal();api.dialogue('w2-afterglow-'+i,()=>{if(api.state!==s)return;if(complete(s,i)){api.save();api.refresh();api.toast('광장 위층 식탁에 오늘의 기억이 남았어요.',4);}});};story.append(b);});root.append(story);return result;
  };return system;
 };
 const R=DreamRenderer.prototype,draw=R.drawDecorations;
 R.drawDecorations=function(map){draw.call(this,map);const s=this.r.state;if(s.map!==11||!s.flags.w2_completed||!read(s).length)return;this.w2Prop('cellar',4,1180,431,170);read(s).forEach(i=>this.item(chapters[i].item,1128+i*52,328,40));this.text('함께 굽는 식탁 · '+read(s).length+'/3',1180,275,14,'#fff0c5','center',650);};
})();
