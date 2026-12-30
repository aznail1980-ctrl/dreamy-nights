'use strict';
(() => {
    const icons={
        star:'<path d="m12 2 3.1 6.4 7.1 1-5.1 5 .9 7-6-3.3L5.9 21l.9-7-5.1-5 7.1-1Z"/>',
        play:'<path d="m9 5 10 7-10 7Z"/>',
        continue:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
        replay:'<path d="M5 8a8 8 0 1 1-1 7M5 3v6h6"/>',
        help:'<path d="M9 8a3 3 0 0 1 6 0c0 3-3 2-3 5m0 4h.01"/><circle cx="12" cy="12" r="10"/>',
        sound:'<path d="m3 10 4 0 5-4v12l-5-4H3Zm13-2a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
        mute:'<path d="m3 10 4 0 5-4v12l-5-4H3Zm13-1 6 6m0-6-6 6"/>',
        pause:'<path d="M8 5v14M16 5v14"/>',
        skip:'<path d="m5 5 9 7-9 7Zm13 0v14"/>',
        motion:'<path d="m12 2 2.7 6.8L22 12l-7.3 3.2L12 22l-2.7-6.8L2 12l7.3-3.2Z"/>'
    };
    const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const svg=(id,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[id]||icons.star}</svg>`;
    function button(node,label,icon='star',caption=''){
        if(!node)return;
        node.classList.add('dream-game-button');
        node.innerHTML=`<span class="game-button-icon" aria-hidden="true">${svg(icon)}</span><span class="game-button-copy">${caption?`<small>${esc(caption)}</small>`:''}<b>${esc(label)}</b></span><span class="game-button-arrow" aria-hidden="true">${svg('continue')}</span>`;
    }
    function sample(time,id,reaction=-100,reduced=false){
        if(reduced)return {frame:0,lean:0,breath:1,offset:0};
        const t=time+(id==='popo'?2.65:0),phase=t%17,manual=time-reaction;
        const greeting=manual>=0&&manual<1.65?manual:phase>=9.4&&phase<11.05?phase-9.4:-1;
        let frame=0;
        if(greeting>=0)frame=greeting<.18?3:greeting<.56?4:greeting<.72?3:greeting<1.18?4:greeting<1.42?3:0;
        else{const b=t%5.7;frame=b>3.2&&b<3.29?1:b>=3.29&&b<3.39?2:b>=3.39&&b<3.47?1:0;}
        return {frame,lean:Math.sin(t*1.13)*.009+(greeting>=0?Math.sin(greeting*Math.PI/1.65)*.018:0),breath:1+Math.sin(t*1.65)*.005,offset:Math.sin(t*1.3)*1.2};
    }
    function sampleChoice(time,id,reaction,reduced=false){
        const pose=sample(time,id,reaction,reduced),t=time-reaction;
        if(reduced||t<0||t>1.65)return pose;
        const beat=Math.sin(Math.PI*t/1.65);
        pose.lean+=(id==='popo'?-1:1)*beat*.055;
        // A brief spring and landing for Popo; Ari keeps her feet planted and bows.
        pose.offset=id==='popo'?-Math.max(0,Math.sin(Math.PI*Math.min(1,t/.65)))*9:0;
        pose.breath=1+(id==='popo'?-.018:.012)*beat;
        return pose;
    }
    function draw(canvas,image,id,pose,parallax=0){
        const a=DREAM_LOBBY_ART[id],b=a.frames[pose.frame],pivot=a.pivots[pose.frame],ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
        ctx.clearRect(0,0,w,h);
        // Planted feet are the pivot: no floating cutout or weapon clipping at frame changes.
        const sc=Math.min((w-50)/Math.max(...a.frames.map(x=>x[2])),(h-50)/(a.referenceHeight||Math.max(...a.frames.map(x=>x[3]))));
        ctx.save();ctx.translate(w*.46+parallax,h-24);ctx.rotate(pose.lean);ctx.scale(1,pose.breath);
        ctx.drawImage(image,...b,(b[0]-pivot[0])*sc,(b[1]-pivot[1])*sc+pose.offset,b[2]*sc,b[3]*sc);ctx.restore();
    }
    window.DREAM_LOBBY_UI={button,svg};
    window.DREAM_LOBBY_MOTION={sample,sampleChoice,draw};
})();
