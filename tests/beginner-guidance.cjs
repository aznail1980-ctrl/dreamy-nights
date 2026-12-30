const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),root=path.resolve(__dirname,'..');
const node={classList:{toggle(){}},setAttribute(){},closest(){return this;}};const c={document:{getElementById(){return node}},localStorage:{getItem(){return null}}};c.window=c;vm.createContext(c);
const list=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...list,'world2-content','world2-routes','world2-system','journey-system'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
const api={state:{map:4,flags:{},killed:['boss1']},player:{x:1800,y:651},route(){return {to:3,x:100,y:651}}};const journey=c.createDreamJourney(api);
assert.match(journey.instruction({map:2,x:100,y:651,label:'루멘 만나기',kind:'npc'}),/멈춤 창에서 항구로/);
api.state.killed=[];assert(!journey.instruction({map:2,x:100,y:651,label:'루멘 만나기'}).includes('멈춤 창'),'do not recommend skipping first harbor arrival');
api.state={map:18,flags:{},killed:[]};for(const q of c.DREAM_WORLD2_CONTENT.quests){if(q.id==='porridgeEntry')break;api.state.flags[q.flag]=true;}
assert.match(journey.instruction({map:11,x:1320,y:651,label:'봉순 만나기'}),/멈춤 창에서 광장으로/);
// The windmill road is told one step at a time: words and the spot under the star come from the same answer.
const R=c.DREAM_W2_ROUTES,s={map:16,flags:{},killed:[],w2:{butter:[]}},at=(x,y,t)=>R.instruction(s,{x,y,grounded:true},{map:16,...t},t.label);
R.sync(s);let step=at(650,651,{x:1100,y:431,label:'버터'});assert.match(step.text,/빵 발판으로 · 버터/);assert(step.at.y<651);
step=at(1460,651,{x:1850,y:211,label:'버터'});assert(step&&step.at.y<=651,'the first step toward the upper road');
step=at(2900,651,{x:3500,y:431,label:'밀대'});assert.match(step.text,/밀대/);
const sugar={map:13,flags:{},killed:[],w2:{snow:false}};for(const q of c.DREAM_WORLD2_CONTENT.quests){if(q.id==='sugarSnowSlope')break;sugar.flags[q.flag]=true;}assert.match(c.DREAM_WORLD2.target(sugar).label,/꾹 눌렀다 놓기/);
console.log('PASS first-arrival gates, completed expedition return hints, three windmill approaches, explicit charge instruction');
