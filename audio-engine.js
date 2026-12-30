'use strict';
// Streams only the current or changing score; short effects are decoded once and kept.
// Numbers, names and timings live in dream-sounds.js. The game says what happened; this file only plays it.
window.DreamAudioEngine=class DreamAudioEngine{
    constructor({settings,getScene}){
        this.settings=settings;this.getScene=getScene;this.ctx=null;this.master=null;
        this.events=[];this.musicChanges=[];this.buffers=new Map();this.pending=new Set();
        this.decks=[];this.clips=new Set();this.cooldowns=new Map();this.variants=new Map();this.ducked=false;
        this.lastPlay=new Map();this.rest=new Map();this.streak=0;this.share=1;this.hidden=document.hidden;this.nextRetry=0;
        document.addEventListener('visibilitychange',()=>{this.hidden=document.hidden;if(this.hidden)this.silence();});
    }
    unlock(){
        window.DREAM_SOUND_POLICY?.respectDeviceMute();
        if(!this.settings.sound)return;
        try{
            if(!this.ctx){
                const ctx=this.ctx=new(window.AudioContext||window.webkitAudioContext)();
                this.master=ctx.createGain();this.sfxBus=ctx.createGain();this.musicBus=ctx.createGain();
                const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-8;limiter.ratio.value=4;limiter.attack.value=.004;limiter.release.value=.12;
                // Two big sounds at full volume are rounded off instead of cut flat; below that nothing changes.
                const half=ctx.createGain(),round=ctx.createWaveShaper(),k=new Float32Array(4097);half.gain.value=.5;
                for(let i=0;i<4097;i++){const x=(i/4096*2-1)*2,a=Math.abs(x);k[i]=Math.sign(x)*(a<.7?a:.7+.28*Math.tanh((a-.7)/.28));}
                round.curve=k;
                this.sfxBus.connect(this.master);this.musicBus.connect(this.master);this.master.connect(limiter);limiter.connect(half);half.connect(round);round.connect(ctx.destination);
                for(const [id,a] of Object.entries(DREAM_AUDIO_ASSETS.effects))if(!a.late)this.load(id);
            }
            this.ctx.resume().catch(()=>{});this.volume();this.nextRetry=0;
        }catch{this.settings.sound=false;}
    }
    volume(){
        const s=this.settings,t=this.ctx?.currentTime||0;
        if(this.master)this.master.gain.setTargetAtTime(s.sound&&!this.hidden?s.volume:0,t,.025);
        if(this.sfxBus)this.sfxBus.gain.setTargetAtTime((s.effectsVolume??.85)*(this.ducked?DREAM_SOUNDS.sfxDuck:1),t,.027);
        if(!s.sound)this.silence();
    }
    // A line is being spoken: music and effects step back.
    duck(on){this.ducked=on;this.volume();}
    // music: only the score and the sea stop; what is sounding already may finish.
    silence(music=false){
        for(const d of this.decks){d.audio.pause();if(d.gain)d.gain.gain.value=0;else d.audio.volume=0;}
        if(!music){for(const c of this.clips){try{c.node.stop?c.node.stop():c.node.pause();}catch{}}this.clips.clear();}
        try{this.sea?.node.stop();}catch{}this.sea=null;
    }
    async load(id){
        if(!this.ctx||this.buffers.has(id)||this.pending.has(id)||location.protocol==='file:')return;
        const asset=DREAM_AUDIO_ASSETS.effects[id];if(!asset||this.ctx.currentTime<(this.rest.get(id)||0))return;
        this.pending.add(id);
        try{const r=await fetch(asset.file);if(!r.ok)throw Error(r.status);const b=await this.ctx.decodeAudioData(await r.arrayBuffer());this.buffers.set(id,b);}catch{this.rest.set(id,this.ctx.currentTime+10);}finally{this.pending.delete(id);}
    }
    // The heavy ones: one at a time, in the first pause after a blow, or as soon as a boss's room is entered.
    loadLate(scene,now){
        if(this.allLate||this.pending.size||!(['before','rise','fight'].includes(scene.score)||Math.max(this.lastHit||0,this.lastCast||0)>0&&now-Math.max(this.lastHit||0,this.lastCast||0)>1.2))return;
        const id=Object.keys(DREAM_AUDIO_ASSETS.effects).find(id=>DREAM_AUDIO_ASSETS.effects[id].late&&!this.buffers.has(id)&&!this.tried?.has(id));
        if(id){(this.tried||=new Set()).add(id);this.load(id);}else this.allLate=true;
    }
    record(event){this.events.push({...event,time:this.getScene().clock});this.events=this.events.slice(-32);}
    // A name with several takes plays them in turn.
    take(name){
        const all=DREAM_AUDIO_ASSETS.effects;if(all[name]||!all[name+'-0'])return name;
        let count=1;while(all[name+'-'+count])count++;
        const n=this.variants.get(name)||0;this.variants.set(name,n+1);return name+'-'+n%count;
    }
    // one: name shared by sounds that end each other. The same name sounds once for a whole crowd; true = it did sound.
    play(name,{gain=1,rate=1,pan=0,delay=0,one=''}={}){
        const now=this.ctx?.currentTime||0;
        if(!this.ctx||!this.settings.sound||this.hidden||now-(this.lastPlay.get(name)??-9)<.12)return;
        const id=this.take(name),S=window.DREAM_SOUNDS;if(!DREAM_AUDIO_ASSETS.effects[id])return;
        if(one)this.fade(one,.03);
        if(this.clips.size>=20)return;
        this.lastPlay.set(name,now);
        gain*=S.gain[id]??1;
        const buffer=this.buffers.get(id),clip={one,base:gain,id},done=()=>this.clips.delete(clip);
        if(buffer){
            const source=clip.node=this.ctx.createBufferSource(),g=clip.gain=this.ctx.createGain(),p=this.ctx.createStereoPanner();
            source.buffer=buffer;source.playbackRate.value=rate;g.gain.value=gain;p.pan.value=Math.max(-.8,Math.min(.8,pan));
            source.connect(g);g.connect(p);p.connect(this.sfxBus);source.onended=()=>{done();source.disconnect();g.disconnect();p.disconnect();};this.clips.add(clip);source.start(this.ctx.currentTime+delay);
        }else{
            this.load(id);const a=clip.node=new Audio(DREAM_AUDIO_ASSETS.effects[id].file);a.playbackRate=rate;a.volume=Math.min(1,gain*this.settings.volume*(this.settings.effectsVolume??.85));
            a.onended=a.onerror=done;this.clips.add(clip);const start=()=>this.clips.has(clip)&&a.play().catch(done);delay?setTimeout(start,delay*1000):start();
        }
        const d=S.dip[name.replace(/-(ari|popo)$/,'')];if(d)this.dip(...d);
        this.record({sample:id});return true;
    }
    // Everything called `one` sinks to `keep` of itself; to nothing means it ends there.
    fade(one,sec,keep=0){
        const t=this.ctx?.currentTime||0;
        for(const c of this.clips)if(c.one===one){
            if(!c.gain){if(!keep){c.node.pause();this.clips.delete(c);}continue;}
            c.gain.gain.setTargetAtTime(c.base*keep,t,sec/3);if(!keep){c.one='';c.node.stop(t+sec*2);}
        }
    }
    // Music makes room for a blow: down in .012 s, holds, comes back softly. A deeper one already under way wins.
    dip(keep,hold,back,delay=0){
        const t=this.ctx.currentTime+delay,g=this.musicBus.gain,now=this.dipped;
        if(now&&t<now.until&&now.keep<keep)return;
        this.dipped={keep,until:t+hold};
        g.cancelScheduledValues(t);g.setTargetAtTime(keep,t,.004);g.setTargetAtTime(1,t+hold,back/3);
    }
    enemy(subject,kind='attack',delay=0){
        const species=subject?.variant||subject?.type||'sand',key=species+kind,now=this.ctx?.currentTime||0;
        if(now<(this.cooldowns.get(key)||0))return;
        this.cooldowns.set(key,now+(kind==='attack'?.85:.45));
        const def=window.DREAM_CONTENT?.regionCreatures?.[species];
        this.play('cry-'+(def?.voice||species),{gain:kind==='attack'?.38:.17,rate:(kind==='attack'?1:1.07)*(def?.voiceRate||1),pan:((subject?.x||0)-this.getScene().playerX)/800,delay});
    }
    combatSwing({kind,hero,fx}){
        this.record({combatSwing:fx||kind,hero});
        this.play('swing-'+(kind!=='basic'?'heavy-':fx==='finisher'?'3-':'')+hero);
    }
    // The big thump belongs to the floor, where the big drawing opens. Somebody met on the way down gets a lighter one (impact).
    combatLanding({hero},met){met?this.blow('hit-plunge-'+hero):this.play('hit-plunge-'+hero);}
    impact(type,x,profile,landed=false){
        const {fx,hero}=profile;this.record({combatHit:fx,hero,type});
        if(fx==='burst'||fx.startsWith('skill-')||fx==='plunge'&&landed)return; // the skill itself already sounds, piece by piece
        this.blow('hit-'+({'light-1':'1','light-2':'2',finisher:'3',plunge:'2'}[fx]||fx)+'-'+hero,(x-this.getScene().playerX)/800);
    }
    blow(name,pan=0){
        const now=this.ctx?.currentTime||0,K=DREAM_SOUNDS.streak,n=now-(this.lastHit??-9)<K.sec?Math.min(K.max,this.streak+1):0;
        if(this.play(name,{pan,rate:1+K.rate*n,gain:10**(K.gain*n)})){this.streak=n;this.lastHit=now;}
    }
    skillCast(profile){
        this.record({event:'skill',fx:profile.fx});this.lastCast=this.ctx?.currentTime;
        this.play(profile.fx.replace(/-\d$/,'')+'-'+profile.hero);
    }
    // A held worry is let go: the thread snaps, or the hammer's catch comes down.
    release(profile){profile.hero==='ari'?this.play('hit-2-ari',{gain:.8}):this.play('hit-plunge-popo',{gain:.55});}
    // F: 0 = the breath in, 1·2·3 = its waves.
    burst(wave,hero){
        this.record({event:'burst',wave});
        this.play((wave?'burst-'+wave:'burst-in')+'-'+hero,{one:wave===3?'':'wave',delay:wave?0:.05});
    }
    breath(){const B=DREAM_SOUNDS.breath;this.fade('wave',B.sec,B.keep);}
    purify(boss,calm){
        this.record({event:'purify'});
        const now=this.ctx?.currentTime||0,K=DREAM_SOUNDS.purify,hero=this.getScene().hero==='popo'?'popo':'ari';
        if(boss){this.play(calm?'boss-purify-calm':'boss-purify');return;}
        if(now-(this.lastPurify??-9)<K.gap){this.play('purify-short',{delay:K.shortDelay});return;}
        this.lastPurify=now;this.play('purify-'+hero);this.play('purify-bye',{delay:K.bye,one:'bye'});
    }
    sfx(kind,subject,more){
        this.record({event:kind});if(!this.ctx||!this.settings.sound)return;
        const now=this.ctx.currentTime,scene=this.getScene(),hero=scene.hero==='popo'?'popo':'ari',entry=DREAM_SOUNDS.events[kind];
        if(kind==='step'){
            if(now<(this.cooldowns.get(kind)||0))return;this.cooldowns.set(kind,now+.18);
            this.play('step-'+(['town','alley','boss','archive'].includes(scene.theme)?'wood':['trail','garden'].includes(scene.theme)?'grass':'concrete'),{gain:.12});return;
        }
        if(!entry||now<(this.cooldowns.get(kind)||0))return;
        const [name,o={}]=entry;this.cooldowns.set(kind,now+(o.gap||.035));
        if(kind==='levelUp'&&scene.mode==='dialogue')return;
        this.play(name.replace('{h}',hero),{...o,...more});
        if(subject)this.enemy(subject,'attack',kind==='bossRise'?.66:0);
    }
    dispose(deck){deck.audio.pause();deck.audio.removeAttribute('src');deck.audio.load();deck.source?.disconnect();deck.gain?.disconnect();this.decks=this.decks.filter(d=>d!==deck);}
    // again: the same score comes round, entering past its quiet opening while the old one is still sounding.
    switchTrack(theme,again=false,night2=false){
        const track=DREAM_AUDIO_ASSETS.tracks[theme];if(!track)return;
        // A rapid map change cannot leave more than two tracks playing/loading.
        while(this.decks.length>=2)this.dispose(this.decks[0]);
        // Keep the old score audible until the replacement actually starts.
        const audio=new Audio(track.file),deck={audio,theme,track,night2,level:0,target:1,fade:again?DREAM_SOUNDS.turnSec:1.6,playing:false,failed:false},from=again||night2?track.in:track.first;
        audio.preload='auto';audio.volume=0;
        if(night2){audio.preservesPitch=audio.webkitPreservesPitch=false;audio.defaultPlaybackRate=audio.playbackRate=DREAM_SOUNDS.night2;}
        if(from)audio.addEventListener('loadedmetadata',()=>{audio.currentTime=from;},{once:true});
        if(location.protocol!=='file:'){
            deck.source=this.ctx.createMediaElementSource(audio);deck.gain=this.ctx.createGain();deck.gain.gain.value=0;deck.source.connect(deck.gain);deck.gain.connect(this.musicBus);audio.volume=1;
        }
        audio.onplaying=()=>{deck.started=true;if(deck===this.decks.at(-1))this.decks.forEach(d=>{if(d!==deck){d.target=0;d.fade=deck.fade;}});};
        audio.onerror=()=>{deck.failed=true;this.record({musicError:theme});};
        this.decks.push(deck);this.scoreTheme=theme;this.scoreNight=night2;this.musicChanges.push(theme);this.musicChanges=this.musicChanges.slice(-15);
    }
    // The slow swell and ebb of the music with what is happening. Real seconds: a slowed world does not slow it.
    follow(name,dt){
        const steps=DREAM_SOUNDS.score[name]||DREAM_SOUNDS.score.none;
        if(this.scoreName!==name){this.scoreName=name;this.step={i:0,t:0,from:this.share};}
        const s=this.step,[to,sec]=steps[s.i];s.t+=dt;this.share=s.from+(to-s.from)*Math.min(1,s.t/sec);
        if(s.t>=sec&&s.i<steps.length-1)this.step={i:s.i+1,t:0,from:to};
    }
    shore(want){
        const id='amb-waves',buffer=this.buffers.get(id);
        if(want&&!buffer){this.load(id);return;}
        if(want&&!this.sea){const node=this.ctx.createBufferSource(),g=this.ctx.createGain();node.buffer=buffer;node.loop=true;g.gain.value=0;node.connect(g);g.connect(this.sfxBus);node.start();this.sea={node,g,want:0};}
        if(!this.sea||this.sea.want===want)return;
        const t=this.ctx.currentTime;this.sea.want=want;this.sea.g.gain.setTargetAtTime(want,t,.5);
        if(!want){this.sea.node.stop(t+3);this.sea=null;}
    }
    update(){
        if(!this.ctx)return;
        const s=this.settings,scene=this.getScene(),now=this.ctx.currentTime,dt=Math.min(.25,Math.max(0,now-(this.last??now))),story=scene.mode==='opening',blocked=this.hidden||!s.sound||story||scene.mode==='loading';
        this.last=now;
        if(blocked){this.silence(story&&!this.hidden&&s.sound);return;} // the first story brings its own music
        this.loadLate(scene,now);this.follow(scene.score||'none',dt);this.shore(scene.waves||0);
        if(scene.mode!=='modal')this.tune='';// the listening room
        const theme=this.tune||(['title','character'].includes(scene.mode)?'town':scene.musicTheme||scene.theme),night2=!this.tune&&!!scene.night2&&scene.mode!=='title',top=this.decks.at(-1);
        if(now>=this.nextRetry){
            if(theme!==this.scoreTheme||night2!==!!this.scoreNight||!this.decks.some(d=>d.theme===theme&&!d.failed))this.switchTrack(theme,false,night2);
            else if(top.started&&top.audio.currentTime>=top.track.out||top.audio.ended)this.switchTrack(theme,true,night2);
        }
        const quiet=this.tune?1:(scene.hush??1)*(this.ducked?DREAM_SOUNDS.musicDuck:['modal','pause'].includes(scene.mode)?.55:1);
        this.musicLevel=(this.musicLevel??quiet)+(quiet-(this.musicLevel??quiet))*Math.min(1,dt*(this.ducked?12:3));
        for(const d of [...this.decks]){
            if(d.failed){this.dispose(d);this.nextRetry=now+10;continue;}
            if(d.target===0)d.level=Math.max(0,d.level-dt/d.fade);else if(d.started)d.level=Math.min(1,d.level+dt/d.fade);
            const gain=Math.sin(d.level*Math.PI/2)*(s.musicVolume??.55)*this.musicLevel*(this.tune?1:this.share)*d.track.gain;
            if(d.gain)d.gain.gain.setTargetAtTime(gain,now,.035);else d.audio.volume=Math.max(0,Math.min(1,gain*s.volume));
            if(d.target===0&&d.level===0){this.dispose(d);continue;}
            if(d.audio.paused&&!d.audio.ended&&!d.playing&&now>=this.nextRetry){d.playing=true;d.audio.play().catch(()=>{this.nextRetry=this.ctx.currentTime+2;}).finally(()=>d.playing=false);}
        }
    }
    inspect(){return {sound:!!this.settings.sound,policy:window.DREAM_SOUND_POLICY?.inspect(),theme:this.scoreTheme,tracks:this.decks.map(d=>({theme:d.theme,file:d.track.file,playing:!d.audio.paused,level:d.level,time:d.audio.currentTime,failed:d.failed})),buffers:this.buffers.size,clips:this.clips.size,ducked:!!this.ducked,musicLevel:this.musicLevel,share:this.share,score:this.scoreName};}
};
