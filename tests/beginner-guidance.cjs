const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),root=path.resolve(__dirname,'..');
const node={classList:{toggle(){}},setAttribute(){},closest(){return this;}};const c={document:{getElementById(){return node}},localStorage:{getItem(){return null}}};c.window=c;vm.createContext(c);
const list=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...list,'world2-content','world2-routes','world2-system','journey-system'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
const api={state:{map:4,flags:{},killed:['boss1']},player:{x:1800,y:651},route(){return {to:3,x:100,y:651}}};const journey=c.createDreamJourney(api);
assert.match(journey.instruction({map:2,x:100,y:651,label:'루멘 만나기',kind:'npc'}),/항구로 돌아가기/);
api.state.killed=[];assert(!journey.instruction({map:2,x:100,y:651,label:'루멘 만나기'}).includes('일시정지'),'do not recommend skipping first harbor arrival');
api.state={map:18,flags:{},killed:[]};for(const q of c.DREAM_WORLD2_CONTENT.quests){if(q.id==='porridgeEntry')break;api.state.flags[q.flag]=true;}
assert.match(journey.instruction({map:11,x:1320,y:651,label:'봉순 만나기'}),/몽글 광장으로 돌아가기/);
const R=c.DREAM_W2_ROUTES,p={x:650,y:651},s={map:16};assert.match(R.instruction(s,p,{map:16,x:1100,y:431,label:'버터'}),/낮은 빵 발판/);assert.match(R.instruction(s,{x:1460,y:651},{map:16,x:1850,y:211,label:'버터'}),/풍차 끝 발판/);
assert.match(R.instruction(s,{x:2900,y:651},{map:16,x:3500,y:431,label:'밀대'}),/밀대/);
const sugar={map:13,flags:{},killed:[],w2:{snow:false}};for(const q of c.DREAM_WORLD2_CONTENT.quests){if(q.id==='sugarSnowSlope')break;sugar.flags[q.flag]=true;}assert.match(c.DREAM_WORLD2.target(sugar).label,/길게 눌렀다 놓아/);
console.log('PASS first-arrival gates, completed expedition return hints, three windmill approaches, explicit charge instruction');
