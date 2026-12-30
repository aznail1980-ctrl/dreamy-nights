'use strict';
window.createDreamEquipmentUI = ({C,api,state,stats,icon}) => {
    const $=id=>document.getElementById(id);
    const slots={weapon:'정화 도구',charm:'가슴 장식',keepsake:'기억 부적',head:'머리',neck:'목',back:'등',aura:'발자국'};
    const rows=[['heart','마음','최대 마음 +1',4],['power','정화 힘','일반 공격 +12.5%'],['focus','기술 위력','기술 보너스 +5%']];
    let open='',pose='front',flip=false;
    // One window: the big picture in the middle, seven medals around it, abilities on one side.
    function details(){
        if(api.mode!=='play'&&!(api.mode==='modal'&&['characterDetail','bag','wardrobe','gearWorkshop','pets','growth'].includes(api.modalKind)))return;
        if(api.modalKind!=='characterDetail'){open='';pose='front';flip=false;}
        const DW=window.DREAM_WINDOWS,{at,pill,icon:mark}=window.DREAM_WINDOW_UI,G=DREAM_GEAR,P=DREAM_PROGRESS,{W,F,SX}=DW.size();
        const s=state(),r=s.rpg,look=s.world.look,isGear=k=>['weapon','charm','keepsake'].includes(k),max=api.maxHP(),force=Number((2+stats().attack).toFixed(2));
        const worn=k=>{const g=isGear(k)&&G.equipped(r,k),it=C.items[g?g.itemId:look[k]];return it&&{name:g?G.name(g):it.name,icon:it.icon};};
        const head=`<div${at({left:SX,top:F?60:104,i:0})}><h1 class="jua nm">${s.active==='ari'?'아리':'포포'} <small>Lv. ${api.level()}</small></h1><p class="life sh">${mark('heart')}마음 <b class="num">${Number(s.hp.toFixed(1))} / ${max}</b>${F?'':`<span class="lifebar"><i style="width:${Math.min(100,s.hp/max*100)}%"></i></span>`}</p>${F?'':`<p class="life sh">${mark('star')}정화 힘 <b class="num">${force}</b></p>`}</div>`;
        const medals=DW.ring().map(m=>{
            const it=worn(m.slot),gap=m.size/2+(F?8:20),wide=F?(m.left?m.x-gap-SX:W-SX-168-m.x-gap):190;
            return `<button type="button" class="medal gear press${it?'':' none'}${open===m.slot?' on':''}" data-keeper-slot="${m.slot}" aria-label="${slots[m.slot]}: ${it?.name||'비어 있음'} 바꾸기" aria-expanded="${open===m.slot}"${at({left:m.x,top:m.y,width:m.size,height:m.size,animation:'none'})}>${it?icon(it.icon,Math.round(m.size)):mark('plus')}</button><p class="gl sh ${m.left?'l':'r'}"${at({left:m.left?m.x-gap-wide:m.x+gap,top:m.y,width:wide,animation:'none'})}><i>${slots[m.slot]}</i><b>${it?.name||'비어 있음'}</b></p>`;
        }).join('');
        const info=P.attributeInfo(s),a=info.values;
        const abil=`<section class="abil" aria-label="레벨 능력치 배분"${at(F?{right:SX,top:78,width:158,i:3}:{left:SX,bottom:22,width:300,i:3})}><h2>능력 키우기 <b class="num" id="attributePoints">남은 점수 ${info.available}</b></h2>${rows.map(([k,label,effect,top])=>{
            const n=a[k],full=top&&n>=top;
            return `<div class="ab"><p><b>${label} <em class="num">+${n}</em></b>${top?`<span class="pips" role="img" aria-label="${top}까지 가운데 ${n}">${Array.from({length:top},(_,j)=>`<i${j<n?' class="f"':''}></i>`).join('')}</span>`:''}${F?(k==='power'?`<small class="num">지금 ${force}</small>`:''):`<small>${full?'끝까지 키웠어요':'1점에 '+effect}</small>`}</p><button type="button" class="plus press" data-attribute="${k}" aria-label="${label} 1점 키우기"${info.available&&!full?'':' disabled'}>${full?'끝':'+'}</button></div>`;
        }).join('')}<button type="button" class="link" id="attributeReset"${Object.values(a).some(Boolean)?'':' disabled'}>무료로 다시 배분</button></section>`;
        let foot='';
        if(!open)foot=`<div class="row0"${at(F?{left:SX,bottom:14,i:4}:{right:SX,bottom:54,i:4})}>${[['front','앞'],['side','옆'],['run','달리기'],['hit','정화']].map(([id,label])=>pill(`data-pose="${id}"`,label,{on:pose===id})).join('')}${pill('id="keeperTurn"',mark('turn'),{label:'방향 바꾸기'})}</div>`;
        else{ // what can go in this place, right here. The small picture wears it; the big painting always has its first clothes.
            const now=isGear(open)?G.equipped(r,open)?.uid:look[open];
            const list=isGear(open)?r.gear.filter(g=>C.items[g.itemId].slot===open).sort((x,y)=>(y.uid===now)-(x.uid===now)||y.level-x.level).map(g=>({id:g.uid,name:G.name(g),icon:C.items[g.itemId].icon,line:summary(g)}))
                :Object.keys(C.items).filter(k=>C.items[k].type==='costume'&&C.items[k].cosmeticSlot===open&&r.inventory[k]>0).map(k=>({id:k,name:C.items[k].name,icon:C.items[k].icon,line:C.items[k].effect.split(' · ')[0]}));
            foot=`<div class="tray" role="group" aria-label="${slots[open]} 고르기"${at(F?{left:SX-8,right:SX+272,bottom:4,i:0}:{left:380,right:270,bottom:12,i:0})}>${list.map(o=>`<button type="button" class="c press${o.id===now?' on':''}" data-wear="${o.id}" aria-pressed="${o.id===now}"><span>${icon(o.icon,84)}<span><b>${o.name}</b><small>${o.id===now?(isGear(open)?'쓰는 중':'눌러서 벗기'):o.line}</small></span></span></button>`).join('')||`<p>${open==='aura'?'아직 가진 발자국이 없어요. 첫 번째 밤을 마치면 받아요.':'아직 가진 것이 없어요.'}</p>`}</div><figure class="worn"${at({right:F?SX+172:SX,bottom:F?10:34,i:0})}><canvas id="keeperPreview" width="360" height="390" role="img" aria-label="지금 입은 모습"></canvas><figcaption>지금 모습</figcaption></figure>`;
        }
        DW.show(api,'characterDetail','캐릭터',head+medals+abil+foot,{redraw:details,scene:{h:s.active,slot:open,pose,flip},key(e){
            if(e.code==='Escape'&&open){const was=open;open='';details();document.querySelector(`[data-keeper-slot="${was}"]`)?.focus({preventScroll:true});return true;}
        }});
        const saved=()=>{s.hp=Math.min(s.hp,api.maxHP());api.save();api.refresh();details();};
        if($('keeperPreview'))api.preview($('keeperPreview'));
        document.querySelectorAll('[data-keeper-slot]').forEach(b=>b.onclick=()=>{open=open===b.dataset.keeperSlot?'':b.dataset.keeperSlot;pose='front';details();});
        document.querySelectorAll('[data-wear]').forEach(b=>b.onclick=()=>{
            const id=b.dataset.wear;
            if(isGear(open)){if(!G.equip(r,id))return;}else look[open]=look[open]===id?null:id;
            api.sound('equip');saved();
        });
        document.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{pose=b.dataset.pose;details();});
        if($('keeperTurn'))$('keeperTurn').onclick=()=>{flip=!flip;details();};
        document.querySelectorAll('[data-attribute]').forEach(b=>b.onclick=()=>{if(P.allocateAttribute(s,b.dataset.attribute))saved();});
        $('attributeReset').onclick=()=>{P.resetAttributes(s);saved();};
    }
    function summary(g){
        const names={hp:'최대 마음',attack:'정화 위력',skill:'꿈빛 파동',speed:'이동 속도',resonance:'공명 획득',dodge:'대시 대기 감소'};
        return Object.entries(DREAM_GEAR.stats(g)).filter(([,v])=>v).map(([k,v])=>`${names[k]} +${['speed','resonance'].includes(k)?Math.round(v*1000)/10+'%':k==='dodge'?v+'초':v}`).join(' · ')||'기본 순찰 장비';
    }
    return {details,summary};
};
