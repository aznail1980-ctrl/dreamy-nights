// The one sound setting on a phone, from the first question to the next visit. (Menu taps are in mobile-double-tap, the engine in sound-policy.)
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const url=process.env.GAME_URL||'http://127.0.0.1:8769/';
(async()=>{const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,args:['--mute-audio']}),errors=[];try{
 const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true});p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.__plays=[];window.__media=new Set();window.__contexts=0;
  const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){__plays.push(this.muted);__media.add(this);return play.call(this);};
  const Native=window.AudioContext;window.AudioContext=class extends Native{constructor(...a){super(...a);__contexts++;}};});
 const mode=m=>p.waitForFunction(m=>window.DreamGame?.inspect().mode===m,m,{timeout:60000}),sound=()=>p.evaluate(()=>DreamGame.inspect().audioMix.sound),saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dreamy-nights-settings-v1')).sound);
 await p.goto(url);await p.locator('#chooseSoundOff').tap({timeout:60000});await mode('title');assert.equal(await p.evaluate(()=>__contexts),0,'silence needs no audio engine');
 // The story and the game share one switch.
 await p.click('#startButton');await mode('opening');const muted=()=>p.evaluate(()=>[...__media].every(e=>e.muted||e.paused));assert(await muted());assert((await p.evaluate(()=>__plays)).every(Boolean));
 await p.click('.dream-opening .snd');assert.equal(await p.evaluate(()=>[...__media].some(e=>e.muted&&!e.paused)),false);assert.equal(await saved(),true);await p.click('.dream-opening .snd');assert(await muted());assert.equal(await saved(),false);
 await p.click('.dream-opening .pics');for(let i=0;i<3;i++)await p.click('.dream-opening .next');await p.click('#confirmHero');await mode('dialogue');await p.click('#dialogueSkip');await mode('play');assert.equal(await sound(),false);
 // Playing never turns the sound on; the setting does.
 await p.keyboard.press('a');await p.locator('[data-action="jump"]').tap();assert.equal(await sound(),false);
 await p.keyboard.press('Escape');await p.click('[data-rest="set"]');await p.locator('#soundSetting').evaluate(e=>e.click());assert.equal(await sound(),true);assert.equal(await saved(),true);
 // A resting game does not draw the world again and again.
 const draws=await p.evaluate(()=>new Promise(done=>{const draw=DreamRenderer.prototype.draw;let n=0;DreamRenderer.prototype.draw=function(r){n++;return draw.call(this,r);};setTimeout(()=>{DreamRenderer.prototype.draw=draw;done(n);},700);}));assert(draws<=1,'the paused world was drawn '+draws+' times');
 // Leaving the page and coming back keeps the choice.
 await p.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await sound(),true);
 await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await sound(),true);
 await p.reload();await mode('title');await p.click('#continueButton');await p.waitForFunction(()=>DreamGame.inspect().mode!=='title');assert.equal(await sound(),true,'the choice survives a reload');assert.equal(await saved(),true);
 assert.deepEqual(errors,[]);console.log('PASS one sound switch for the story and the game; play never turns it on; resting draws nothing; the choice stays');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
