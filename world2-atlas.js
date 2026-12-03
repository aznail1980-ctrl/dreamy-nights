'use strict';
(()=>{
 window.DreamAtlas={...window.DreamAtlas};
 const original=DreamAtlas.mini;
 function localTarget(s,target){if(!target||target.map===s.map)return target;const seen=new Set([s.map]),queue=[{map:s.map,first:null}];while(queue.length){const n=queue.shift();if(n.map===target.map)return n.first?{...n.first,map:s.map,label:'다음 지역 출구'}:null;for(const e of DREAM_CONTENT.exits[n.map]||[]){if(seen.has(e.to)||(e.gate&&!s.flags[e.gate]))continue;seen.add(e.to);queue.push({map:e.to,first:n.first||e});}}return null;}
 function terrain(s,target){target=localTarget(s,target);const m=DREAM_CONTENT.maps[s.map],x=v=>v/m.width*1000,y=v=>(v+300)/1000*600;return '<svg viewBox="0 0 1000 660" role="img" aria-label="현재 지역의 실제 발판과 사다리"><rect width="1000" height="660" fill="#634831"/>'+m.platforms.map(p=>`<path d="M${x(p.x)} ${y(p.y)}h${x(p.w)}" stroke="${p.seal!==undefined?'#ffc667':p.dough!==undefined?'#fff3bf':'#e6c698'}" stroke-width="14"/>`).join('')+m.ladders.map(l=>`<path d="M${x(l.x)} ${y(l.top)}V${y(l.bottom)}" stroke="#fff4d6" stroke-width="4" stroke-dasharray="5 7"/>`).join('')+`<circle cx="${x(s.x)}" cy="${y(s.y??651)-15}" r="14" fill="#fff5a5"/>`+(target?`<text x="${x(target.x)}" y="${y(target.y)-20}" fill="#ffe391" font-size="36">★</text>`:'')+'</svg>';}
 DreamAtlas.mini=(s,t)=>s.map>=10?terrain(s,t):original(s,t);
 const detail=DreamAtlas.worldDetail;
 DreamAtlas.worldDetail=(i,s)=>i===1?'<span>'+(s.flags.ovenRouteReady?'항로 개방':'첫 번째 밤 이후 출항 준비')+'</span><h3>몽글 오븐 마을</h3><p>봉순과 마들렌의 잊힌 약속을 따라 다시 굽는 용기를 찾아요.</p><small>'+(s.flags.ovenRouteReady?'잠의 항구 왼쪽 몽글 항로 포털에서 출항할 수 있어요.':'포근등대의 이야기를 마친 뒤 마들렌, 뒤뚱, 루멘과 출항을 준비하세요.')+'</small>':detail(i,s);
 const sea=DreamAtlas.world;
 DreamAtlas.world=s=>{
  const opened=!!s.flags.ovenRouteReady||s.map>=10,here=s.map>=10,done=!!s.flags.w2_completed;
  const route=`<svg class="atlas-routes w2-sea-route" viewBox="0 0 1000 666.7" role="img" aria-label="포근등대에서 몽글 오븐 마을까지 · ${opened?'열린 항로':'출항 준비가 필요한 항로'}"><path d="M210 426 Q340 300 200 160" style="filter:drop-shadow(0 1px 2px #382a1c)" fill="none" stroke="${opened?'#fff0a0':'#e1d6c1'}" stroke-width="7" stroke-dasharray="${opened?'14 8':'4 14'}"/><circle cx="${here?200:210}" cy="${here?160:426}" r="13" fill="#fff7c6" stroke="#876033" stroke-width="4"/></svg>`;
  let html=sea(s);
  if(opened)html=html.replace('src="assets/atlas-world-v48.png"','src="assets/world2/atlas-world-w2.png"');
  html=html.replace(/(<div class="painted-atlas sea-atlas">)/,'$1'+route).replace('첫 번째 섬 탐험 지도','현재 지역 탐험 지도');
  const start=html.indexOf('<div class="atlas-objective">'),end=html.indexOf('<div class="atlas-tabs">',start);
  if(start>=0&&end>start)html=html.slice(0,start)+`<div class="atlas-objective"><span>우리의 발자국</span><b>포근등대 · ${s.visited.filter(i=>i<10).length} / 10곳</b><b>몽글 오븐 마을 · ${s.visited.filter(i=>i>=10&&i<20).length} / 10곳</b><small>${done?'두 번째 밤 완료 · 열린 길을 자유롭게 탐험해요.':here?'두 번째 밤 탐험 중 · 현재 지역 지도에서 다음 목표를 확인해요.':opened?'항로 개방 · 잠의 항구 왼쪽 포털에서 출항해요.':'출항 준비 · 첫 번째 밤을 마친 뒤 마들렌, 뒤뚱, 루멘을 만나요.'}</small></div>`+html.slice(end);
  return html;
 };
 const worldInfo=DreamAtlas.worldDetail;
 DreamAtlas.worldDetail=(i,s)=>i===0?'<span>'+(s.map<10?'현재 위치':'방문한 첫 번째 땅')+'</span><h3>포근등대와 잠의 항구</h3><p>등대의 빛을 되찾으며 첫 순찰의 기억을 모은 곳이에요.</p><small>몽글 선착장 왼쪽 포털에서 돌아갈 수 있어요.</small>':i===1&&s.map>=10?'<span>'+(s.flags.w2_completed?'두 번째 밤 완료':'현재 탐험 중')+'</span><h3>몽글 오븐 마을</h3><p>봉순과 마들렌의 잊힌 약속을 따라 다시 굽는 용기를 찾아요.</p><small>현재 지역 탐험 지도를 열어 다음 목적지를 확인하세요.</small>':worldInfo(i,s);
 const positions=[[20,77],[49,54],[16,45],[84,31],[82,74],[43,18],[70,12],[51,84],[82,47],[39,33]];
 const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const base=DreamAtlas.island;
 DreamAtlas.island=function(args){
  const {state:s,gateOpen}=args;if(s.map<10)return base(args);
  const selected=args.selected>=10&&args.selected<20?args.selected:s.map,m=DREAM_CONTENT.maps[selected],goal=DREAM_WORLD2.target(s),known=s.visited.includes(selected);
  const links=[];
  for(let a=10;a<20;a++)for(const e of DREAM_CONTENT.exits[a]){
   if(e.to<10||e.to<=a)continue;
   const [x,y]=positions[a-10],[u,v]=positions[e.to-10];
   links.push(`<path d="M${x*10} ${y*6.667} L${u*10} ${v*6.667}" class="${gateOpen(e.gate)?'open':'closed'}"/>`);
  }
  const pins=DREAM_CONTENT.maps.slice(10).map((m,i)=>{const id=i+10,current=id===s.map,visited=s.visited.includes(id),target=id===goal?.map;return `<button class="map-pin ${current?'current':''} ${visited?'visited':''} ${id===selected?'selected':''} ${target?'objective':''}" data-place="${id}" style="left:${positions[i][0]}%;top:${positions[i][1]}%" aria-label="${esc(m.name)} · ${current?'현재 위치':visited?'방문한 곳':'아직 방문하지 않은 곳'}${target?' · 다음 목표':''}" aria-pressed="${id===selected}"><span class="pin-disc">${target?'★':id-9}</span><b>${esc(m.name)}</b></button>`;}).join('');
  return `<div class="atlas-layout w2-region-layout"><div class="w2-region-scroll" tabindex="0" aria-label="몽글 오븐 마을 지도 · 옆으로 밀어 다른 지역 보기"><div class="painted-atlas w2-region-atlas"><img class="atlas-painting" src="assets/world2/atlas-island-w2.png" alt="반죽 언덕에 둘러싸인 몽글 오븐 마을. 중앙 광장, 북쪽 풍차와 지하 저장고·초코 동굴." draggable="false"><svg class="atlas-routes" viewBox="0 0 1000 666.7" aria-hidden="true">${links.join('')}</svg>${pins}</div></div><aside class="atlas-sidebar"><span class="atlas-kicker">두 번째 밤 · 발견 ${s.visited.filter(i=>i>=10&&i<20).length} / 10</span><label for="atlasSelect">지역 살펴보기</label><select id="atlasSelect">${DREAM_CONTENT.maps.slice(10).map((m,i)=>`<option value="${i+10}" ${i+10===selected?'selected':''}>${i+1}. ${esc(m.name)}${i+10===s.map?' · 현재':s.visited.includes(i+10)?' · 방문':''}</option>`).join('')}</select><div class="atlas-place-detail"><span>${selected===s.map?'현재 위치':known?'방문한 곳':'앞으로 탐험할 곳'}</span><h3>${esc(m.name)}</h3><p>${esc(m.description)}</p></div><button id="atlasTravel" disabled>이동은 연결된 포털로</button><p class="atlas-legend">★ 다음 목표 · 금색 현재 위치<br>실선 열린 길 · 점선 단서가 필요한 길<br>광장 왼쪽: 오븐 골목 → 설탕눈 → 동굴 → 숙성실<br>광장 오른쪽: 풍차길 → 저장고 → 결선장<br>숙성실·결선장의 귀환길은 광장으로만 이어져요.<br>선착장에서 잠의 항구로 돌아갈 수 있어요.</p><div class="atlas-tabs"><button id="islandSea" class="secondary">세계 지도</button><button id="islandLocal" class="secondary">내 주변 보기</button></div></aside></div>`;
 };
})();

// Illustrated local landmarks use the same world coordinates as traversal.
(()=>{
 const file='assets/world2/atlas-icons-w2.png';
 const labels=['부푸는 반죽','설탕눈 길','제분 풍차','빵판 컨베이어','식힘망','오븐 랙 사다리','기억 저울'];
 function icon(i){return `<svg viewBox="${(i%4)*384} ${Math.floor(i/4)*512} 384 512" aria-hidden="true"><image href="${file}" width="1536" height="1024"/></svg>`;}
 function landmarks(s){
  if(s.map<10||s.map>=20)return [];
  const m=DREAM_CONTENT.maps[s.map],R=DREAM_W2_ROUTES,list=[];
  const add=(kind,x,y,help)=>list.push({kind,x,y,label:labels[kind],help});
  if(s.map===10)R.pads.forEach((p,i)=>add(0,p.x,R.risen(s,i)?p.y-125:p.y,R.risen(s,i)?'반죽이 부풀었어요. 위에서 점프하면 더 높이 올라가요.':'주변 밀가루뭉치를 정화하면 반죽 발판이 부풀어요.'));
  if(s.map===13)add(1,2200,431,s.w2.snow||s.flags.w2_sugarSnowSlope?'설탕눈을 치워 위쪽 길이 열렸어요.':'설탕눈 길을 따라 내려가 단서를 찾아요.');
  if(s.map===16)add(2,R.mill.x,R.mill.y,'풍차 끝 발판에 올라 기다린 뒤 오른쪽 위 길로 점프해요.');
  if(s.map===15){const o=DREAM_W2_OBJECTS.find(o=>o.id==='scale');if(o)add(6,o.x,o.y,s.w2.scales>=3?'세 기억을 모았어요. 저울 앞에서 상호작용해 연결해요.':'세 갈래 길에서 기억을 찾은 뒤 중앙 저울로 돌아와요.');}
  m.ladders.forEach(l=>add(5,l.x,(l.top+l.bottom)/2,'위·아래 방향으로 올라가거나 내려갈 수 있어요.'));
  const cells=s.remaster.explored[m.id]||[];
  return list.filter(o=>{const tier=Math.max(0,Math.min(2,Math.round((651-o.y)/310))),cell=tier*10+Math.max(0,Math.min(9,Math.floor(o.x/m.width*10)));return cells.includes(cell)||Math.hypot(o.x-s.x,o.y-(s.y??651))<250;});
 }
 window.DREAM_W2_MAP_ICONS={file,labels,landmarks,icon};
 const open=DreamNeighborhood.open;
 DreamNeighborhood.open=function(api,target,instruction){
  open.call(this,api,target,instruction);
  const s=api.state;if(s.map<10||s.map>=20)return;
  const points=landmarks({...s,x:api.player.x,y:api.player.y}),m=DREAM_CONTENT.maps[s.map],sheet=document.getElementById('neighborhoodSheet'),legend=document.querySelector('.neighborhood-legend');
  const help=document.getElementById('nearbyDetail');
  function explain(o){help.replaceChildren();const h=document.createElement('h3'),p=document.createElement('p');h.textContent=o.label;p.textContent=o.help;help.append(h,p);}
  points.forEach(o=>{const b=document.createElement('button');b.className='w2-landmark';b.style.left=o.x/m.width*100+'%';b.style.top=(o.y+200)/1050*100+'%';b.setAttribute('aria-label',o.label+' · 사용 방법 보기');b.innerHTML=icon(o.kind);b.onclick=()=>explain(o);sheet.append(b);});
  legend.replaceChildren();const hint=document.createElement('span');hint.textContent='발견한 지형 그림을 누르면 이용 방법이 나와요.';legend.append(hint);
  const row=document.createElement('div');row.className='w2-map-key';
  [...new Set(points.map(o=>o.kind))].forEach(kind=>{const b=document.createElement('button');b.innerHTML=icon(kind);const text=document.createElement('span');text.textContent=labels[kind];b.append(text);b.onclick=()=>explain(points.find(o=>o.kind===kind));row.append(b);});legend.append(row);
  if(!points.length)hint.textContent='조금 더 탐험하면 발견한 지형이 여기에 표시돼요.';
 };
})();
