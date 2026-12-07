// Real content/gear stats and boss state machine; scripted contact, not human clear times.
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),c={};c.window=c;vm.createContext(c);
const names=JSON.parse(fs.readFileSync(path.join(__dirname,'chapter-one-regression.cjs'),'utf8').match(/for\(const n of (\[[^\n]+?\])/)[1].replaceAll("'",'"'));
for(const n of [...names,'world2-content','world2-routes','world2-system','boss-combat'])vm.runInContext(fs.readFileSync(path.join(root,n+'.js'),'utf8'),c);
const rows=[];
for(const variant of [null,'underbakedGhost'])for(const id of ['baton','tideBaton','auroraBaton'])for(const level of [0,3,5])for(const cautious of [false,true]){
 const attack=c.DREAM_GEAR.stats({itemId:id,level}).attack||0,e=c.DREAM_BOSS.initialize({type:variant?'w2_underbakedGhost':'boss',variant,x:900,y:651,floorY:651,face:1}),a={width:3600,player:{x:1100,y:500},say(){},sound(){},ring(){},damage(){},waves:[]};
 let t=0,next=0,combo=0,releases=0,prior=e.phase;
 while(e.hp>0&&t<180){c.DREAM_BOSS.update(e,1/60,a);if(e.phase==='release'&&prior!=='release')releases++;prior=e.phase;
  if(t>=next&&(!cautious||!['warn','release'].includes(e.phase))){combo=combo%3+1;e.hp-=attack+(combo===3?4:2);next=t+(combo===3?.43:.33);}t+=1/60;
 }
 assert(e.hp<=0,'all reference weapons can clear');assert(releases>=1,'boss can act even against upgraded gear');rows.push({boss:variant||'act1',weapon:id,upgrade:level,mode:cautious?'avoid-warning':'constant-contact',seconds:+t.toFixed(1),releases});
}
for(const row of rows.filter(r=>r.upgrade===5)){const base=rows.find(r=>r.boss===row.boss&&r.weapon===row.weapon&&r.mode===row.mode&&r.upgrade===0);assert(row.seconds<base.seconds,'upgrading improves clear time');}
fs.mkdirSync(path.join(root,'test-results'),{recursive:true});fs.writeFileSync(path.join(root,'test-results/gear-boss-balance.json'),JSON.stringify({limits:'Normal three-hit combo; no skills, consumables, growth points, movement time or player mistakes. Not a human playtest.',rows},null,2));console.log('PASS 36 real-gear/boss/behavior combinations; upgrades help, all clear, all bosses act');console.table(rows.filter(r=>r.boss==='underbakedGhost'&&r.mode==='avoid-warning'));
