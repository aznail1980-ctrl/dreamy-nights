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
 // Told from the basket window (world2-village.js).
 chapters.forEach((chapter,i)=>{const key='w2-afterglow-'+i;C.dialogue[key]=chapter.lines;if(!C.remoteScenes.includes(key))C.remoteScenes.push(key);});
 const R=DreamRenderer.prototype,draw=R.drawDecorations;
 R.drawDecorations=function(map){draw.call(this,map);const s=this.r.state;if(s.map!==11||!s.flags.w2_completed||!read(s).length)return;this.w2Prop('cellar',4,1180,431,170);read(s).forEach(i=>this.item(chapters[i].item,1128+i*52,328,40));this.thing('함께 굽는 식탁 · '+read(s).length+'/3',1180,275);};
})();
