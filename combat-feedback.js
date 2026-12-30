'use strict';
window.DREAM_COMBAT = (() => {
    const ranks={low:0,common:1,rare:2,unique:3};
    const colors={low:'#cfdae0',common:'#9aefdc',rare:'#d6b1ff',unique:'#ffdb84'};
    // v4.52: each attack kind gets its own effect sheet, sound and weight (hitstop).
    // look = the dream-fx.js drawing (fx = the older sheet), tier = how heavy the hit feels.
    // This table owns every combat number:
    // dmg [base, ×weapon attack] · hitstop s · how hard the screen moves = DREAM_BODY.KICK · push px (boss: bossPush) · how long a drawing stays = DREAM_FX.LIFE
    // stun s · hurt s the hurt pose shows · step px the hero leans in · poise share that shakes a boss · gauge resonance %
    const weights={
        light:{dmg:[2,1],hitstop:.05,push:10,bossPush:0,stun:.16,hurt:.16,step:8,poise:.3,gauge:4},
        light2:{dmg:[2,1],hitstop:.06,push:13,bossPush:0,stun:.16,hurt:.16,step:8,poise:.3,gauge:4},
        finisher:{dmg:[4,1],hitstop:.12,push:62,bossPush:8,stun:.3,hurt:.3,step:25,poise:.3,gauge:6},
        charged1:{dmg:[9,2],hitstop:.13,push:70,bossPush:20,stun:.6,hurt:.3,step:25,poise:1,gauge:10},
        charged2:{dmg:[18,3],hitstop:.20,push:110,bossPush:20,stun:.9,hurt:.3,step:43,poise:1,gauge:10},
        plunge:{dmg:[5,1],hitstop:.13,push:8,bossPush:8,stun:.3,hurt:.3,poise:1,gauge:10},
        skill:{hitstop:.1,push:50,bossPush:8,stun:.3,hurt:.3,poise:1,gauge:10},
        skill3:{hitstop:.1,push:50,bossPush:8,stun:.3,hurt:.3,poise:1,gauge:10},
        burst:{hitstop:.2,push:90,bossPush:20,stun:.9,hurt:.3,poise:1,gauge:0,draw:false},
        stagger:{hitstop:.12}, // a boss shaken open
        // One piece of a many-hit skill: no big drawing.
        tick:{hitstop:.03,push:4,bossPush:0,stun:.16,hurt:.16,poise:1,gauge:0,small:true,draw:false}
    };
    const charge={one:.25,two:.85,reach:[195,255]};   // seconds held after the first swing has finished
    const high={height:280,dmg:[8,2]};                 // a plunge from this far up
    const plunge={low:110,high:150,bounce:360};        // ground wave half width px · how fast a struck foe pops up
    const counter={sec:1,times:2,reach:45};            // the swing after a last-moment dash
    const link=1.5;                                    // charge or plunge into a bound or lifted foe
    const boss={open:1.5,poise:60,chargeStun:.24};     // damage into an opening · how much shaking breaks a warning
    const power=(tier,attack=0)=>{const [base,scale]=(weights[tier]||tier).dmg;return base+scale*attack;};
    // The same drawing with a different heft (skill pieces, counter blows).
    const withWeight=(feedback,tier,extra)=>({...feedback,tier,weight:{...weights[tier],...extra}});
    function stageOf(state,branch){
        const nodes=state.growth?.nodes||[];
        return nodes.includes(branch+'3')?3:nodes.includes(branch+'2')?2:1;
    }
    function profile(state,action='light',opts={}) {
        const gear=window.DREAM_GEAR?.equipped(state.rpg,'weapon');
        const item=DREAM_CONTENT.items[gear?.itemId||state.rpg.equipment?.weapon||'baton'];
        const branch=String(action).startsWith('skill-')?action.slice(6):'';
        const stage=opts.stage||(branch&&branch!=='base'?stageOf(state,branch):1);
        return fromWeapon({hero:state.active,grade:item?.grade,level:gear?.level,action,stage,charge:opts.charge});
    }
    function fromWeapon({hero='ari',grade='common',level=0,action='light',stage=1,charge=1}={}) {
        grade=Object.hasOwn(ranks,grade)?grade:'common';
        level=Math.max(0,Math.min(5,Math.floor(Number(level)||0)));
        stage=Math.max(1,Math.min(3,Math.floor(Number(stage)||1)));
        charge=Number(charge)===2?2:1;
        const base=action==='light-2'?'light':action==='skill'?'skill-base':action;
        const kind=base==='plunge'?'plunge':base==='charged'?'charged':'basic';
        let fx,tier;
        if(base==='charged'){fx='charged-'+charge;tier='charged'+charge;}
        else if(base==='finisher'){fx='finisher';tier='finisher';}
        else if(base==='plunge'){fx='plunge';tier='plunge';}
        else if(base==='burst'){fx='burst';tier='burst';}
        else if(base.startsWith('skill-')){
            const branch=base.slice(6);
            // The pre-branch wave reads as a first-stage attack star.
            fx='skill-'+(['attack','guard','control'].includes(branch)?branch:'attack')+'-'+(branch==='base'?1:stage);
            tier=stage===3?'skill3':'skill';
        }
        else {fx=action==='light-2'?'light-2':'light-1';tier=action==='light-2'?'light2':'light';}
        return {hero:hero==='popo'?'popo':'ari',look:fx.startsWith('skill-')?fx.slice(0,-2):fx,kind,action,grade,rank:ranks[grade],level,stage,charge,fx,tier,weight:weights[tier],
            color:colors[grade],size:1+ranks[grade]*.045+level*.018,
            rays:6+ranks[grade]*2+Math.floor(level/2)*2,rings:(kind==='basic'?0:1)+(ranks[grade]===3?1:0)+(level>=4?1:0),
            trail:2+ranks[grade]*.4+level*.22};
    }
    return {profile,fromWeapon,stageOf,weights,charge,high,plunge,counter,link,boss,power,withWeight};
})();
