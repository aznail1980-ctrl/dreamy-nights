'use strict';
(() => {
    const R=DreamRenderer.prototype, actor=R.actor, draw=R.draw;
    R.actor=function(who,x,y,face=1,active=false){
        const r=this.r,p=r.player,v=p.skillVisual;
        if(!active||!v||p.hitT>0||p.dodgeT>0||p.climbing)return actor.call(this,who,x,y,face,active);
        this.r={...r,player:{...p,chargeHeld:v.id==='guard',chargeT:.6,chargeLevel:1,attackLength:.7,attackT:v.life+.1}};
        try{return actor.call(this,who,x,y,face,active);}finally{this.r=r;}
    };
    R.draw=function(r){
        draw.call(this,r);
        if(!['play','modal','dialogue'].includes(r.mode))return;
        const c=this.ctx; // shields and skill drawings live in combat-vfx.js
        c.save();r.view.pushed(c);r.view.world(c);
        for(const e of r.enemies)if(!e.dead&&e.growthSlow>0){c.strokeStyle='#ddc5ffb0';c.lineWidth=2;c.beginPath();c.ellipse(e.x,e.y-12,35,9,-.12,0,Math.PI*2);c.stroke();this.star(e.x-30,e.y-24,4,'#e4d0ff');}
        c.restore();
    };
})();
