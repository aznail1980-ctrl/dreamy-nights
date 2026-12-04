const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),c={};c.window=c;vm.createContext(c);
const list=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...list,'world2-content','world2-routes','world2-system'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
const R=c.DREAM_W2_ROUTES,C=c.DREAM_CONTENT;
for(let round=0;round<2;round++)for(const [map,butter,jars,expected] of [[0,[],[0,0,0],null],[13,[],[0,0,0],[230,91]],[14,[],[0,0,0],[650,-249]],[16,[],[0,0,0],null],[16,[0,1],[0,0,0],null],[16,[0,1,2],[0,0,0],[1850,211]],[17,[],[2,0,0],null],[17,[],[2,2,0],[1700,431]],[17,[],[2,2,2],[2700,211]],[19,[],[0,0,0],null]]){
 const state={map,flags:{},killed:[],w2:{butter,jars}},before=JSON.stringify(state);const p=R.retryPoint(state);assert.equal(JSON.stringify(state),before);if(expected){assert.deepEqual([p.x,p.y],expected);R.sync(state);assert(C.maps[map].platforms.some(f=>p.y===f.y&&p.x>f.x+12&&p.x<f.x+f.w-12));}else assert.equal(p,null);
}
let landed,saves=0;c.GROUND=651;c.show=()=>{};c.maxHP=()=>8;c.enterMap=(map,right,x,y)=>landed={map,x,y};c.setMode=()=>{};c.save=()=>saves++;c.say=()=>{};
const game=fs.readFileSync(process.env.GAME_SOURCE||path.join(root,'game.js'),'utf8');vm.runInContext(game.slice(game.indexOf('    function retry()'),game.indexOf('    function heal()')),c);
c.state={map:14,flags:{},w2:{cracks:2},hp:0,killed:['example'],light:77};c.retry();assert.deepEqual(landed,{map:14,x:650,y:-249});assert.equal(c.state.w2.cracks,2);assert.equal(c.state.light,77);assert.equal(c.state.hp,8);assert.equal(saves,1);
console.log('PASS earned retry milestones, supported landings, Act1/boss defaults, real retry flow and retained progress');
