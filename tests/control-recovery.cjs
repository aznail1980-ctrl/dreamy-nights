const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{chromium}=require('/Users/kakao/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({headless:true,args:['--mute-audio'],executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});try{const p=await b.newPage({hasTouch:true});await p.setContent('<div id="moveStick" style="width:100px;height:100px"><i id="stickKnob"></i></div><button data-action="attack">Attack</button><button data-action="jump">Jump</button>');await p.addScriptTag({content:fs.readFileSync(process.env.CONTROLS_SOURCE||path.resolve(__dirname,'../touch-controls.js'),'utf8')});const result=await p.evaluate(()=>{const actions=[],releases=[],keys=new Set(),stick=document.getElementById('moveStick'),attack=document.querySelector('[data-action=attack]');const c=createDreamControls({keys,keyMap:{ArrowRight:'right'},playing:()=>true,activate(){},action:a=>actions.push(a),releaseAttack:cancel=>releases.push(cancel),releaseJump(){}});window.testControls=c;const ptr=(el,type,id,primary=false,x=95)=>el.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:primary,button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:50,bubbles:true}));const touches=(type,targets)=>{const e=new Event(type,{bubbles:true});Object.defineProperty(e,'touches',{value:targets.map(target=>({target}))});window.dispatchEvent(e);};const check=(ok,msg)=>{if(!ok)throw Error(msg)};
for(let round=0;round<2;round++){
 c.clear();ptr(stick,'pointerdown',10,true);check(c.axisX()>.5,'initial direction');ptr(stick,'pointerdown',11,true,0);check(c.axisX()<-.5,'new primary touch must replace orphaned stick');ptr(window,'pointerup',10);check(c.axisX()<-.5,'late old release must not cancel new touch');
 touches('touchend',[]);check(c.inspect().pointers===0&&c.axisX()===0,'all fingers lifted without pointerup');
 ptr(stick,'pointerdown',20,true);ptr(attack,'pointerdown',21);touches('touchend',[attack]);check(c.axisX()===0&&c.held('attack'),'release stick only while attack held');touches('touchend',[]);check(!c.held('attack')&&releases.at(-1)===false,'normal attack release');
 ptr(stick,'pointerdown',30,true);ptr(attack,'pointerdown',31);ptr(stick,'pointerdown',32,false,0);check(c.axisX()>.5,'second finger cannot steal live stick');touches('touchmove',[stick,attack]);check(c.inspect().pointers===2,'live touches preserved');
 c.keyDown('ArrowRight');ptr(stick,'pointerdown',40,true,0);check(c.inspect().pointers===1&&c.axisX()<-.5,'new primary discards stale touch session');check(keys.has('right'),'keyboard preserved');check(releases.at(-1)===true,'orphaned attack cancelled');c.keyUp('ArrowRight');c.clear();
}
return{rounds:2,actions:actions.length,releases:releases.length};});assert.equal(result.rounds,2);
const client=await p.context().newCDPSession(p),stickBox=await p.locator('#moveStick').boundingBox(),attackBox=await p.locator('[data-action=attack]').boundingBox();
const stickTouch={x:stickBox.x+90,y:stickBox.y+50,id:1},attackTouch={x:attackBox.x+attackBox.width/2,y:attackBox.y+attackBox.height/2,id:2};
for(let i=0;i<2;i++){
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stickTouch]});
 await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stickTouch,attackTouch]});
 assert.equal(await p.evaluate(()=>testControls.inspect().pointers),2);
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[stickTouch]});
 assert.equal(await p.evaluate(()=>testControls.axisX()),0);assert(await p.evaluate(()=>testControls.held('attack')));
 await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.equal(await p.evaluate(()=>testControls.inspect().pointers),0);
}
console.log('PASS missing releases, stale primary recovery, multi-touch ownership, keyboard preservation, no phantom charge',result);}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
