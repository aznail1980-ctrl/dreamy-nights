'use strict';
(() => {
    const R = window.DreamRenderer.prototype, oldActor = R.actor, oldEnemy = R.enemy;
    const art = window.DREAM_MOTION_ART, motion = window.DREAM_MOTION;
    R.actor = function (who, x, y, face = 1, active = false) {
        const r = this.r, p = r.player, frame = active ? motion.heroFrame(p) : -1;
        if (frame < 0 || !art.hero[who]) return oldActor.call(this, who, x, y, face, active);
        const spec = art.hero[who], box = this.capeFrame?.('motion', frame, spec.frames[frame]) || spec.frames[frame], pivot = spec.pivots[frame], sc = spec.scale, c = this.ctx;
        const pose = { who, source: 'motion', kind: frame < 4 ? 'run' : 'jump', frame, pins: spec.pins[frame] };
        const floor = p.groundY ?? y;
        this.ellipse(x, floor + 3, Math.max(12, 24 - Math.max(0, floor - y) * .028), 4, '#48455630');
        c.save(); c.translate(x, y); c.scale(face, 1);
        const squash = p.grounded && !r.settings.reducedMotion ? Math.sin(Math.min(1, (p.landSquash || 0) / .18) * Math.PI) * .08 : 0;
        if (squash) c.scale(1 + squash, 1 - squash);
        if (p.invincible > 0 && !r.settings.reducedMotion && Math.floor(r.clock * 12) % 2 === 0) c.globalAlpha = .75;
        const body = () => c.drawImage(this.images[spec.key], ...box, (box[0] - pivot[0]) * sc, (box[1] - pivot[1]) * sc, box[2] * sc, box[3] * sc);
        this.costume(r.state.world.look, pose, 'back', body); body(); this.costume(r.state.world.look, pose, 'front', body);
        if (r.state.rpg.protection) {
            c.strokeStyle = '#fff0b1aa'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -64, 46, 77, 0, 0, Math.PI * 2); c.stroke();
        }
        c.restore();
    };
    R.enemy = function (e) {
        const id = e.variant || e.type;
        const leapArt=window.DREAM_BOSS_ART?.[id];
        const useLeap=!!leapArt&&!e.dead&&e.lastBossAttack==='leap'&&['warn','release','recover'].includes(e.phase);
        const spec = useLeap?leapArt:art.creatures[id];
        if (!spec) return oldEnemy.call(this, e);
        if (e.dead && e.fade <= 0) return;
        const c = this.ctx, r = this.r, floor = e.floorY ?? 651, reduced = r.settings.reducedMotion;
        const def = this.C.regionCreatures?.[id] || this.C.creatures[e.type];
        const rawFrame = useLeap?(e.phase==='warn'?0:e.phase==='release'?1:e.phaseT>1.65?2:3):motion.enemyFrame(e, reduced), height = spec.height;
        const frame = spec.actionFrames ? (e.windup>0?spec.actionFrames.warn:e.hurt>0?spec.actionFrames.hurt:e.action==='strike'?spec.actionFrames.attack:e.action==='recover'&&spec.actionFrames.recover!==undefined?spec.actionFrames.recover:typeof rawFrame==='number'?rawFrame:spec.actionFrames[rawFrame]) : rawFrame;
        let key = spec.key, box, pivot, sc = spec.scale;
        if (typeof frame === 'number') { box = spec.frames[frame]; pivot = spec.pivots[frame]; }
        else {
            const index = { warn: 1, attack: 2, hurt: 3 }[frame];
            if (id === 'tideBell') {
                key = 'tideBellCrabV414'; box = [(index % 2) * 627, Math.floor(index / 2) * 627, 627, 627];
                pivot = [box[0] + [285,285,285,300][index], box[1] + [583,588,555,556][index]]; sc = .215;
            } else {
                const old = window.DREAM_REGION_ART[id]; key = id + 'V415'; box = old.frames[index]; sc = def.size / old.frames[0][3];
                pivot = [box[0] + box[2] / 2, box[1] + box[3]];
            }
        }
        this.ellipse(e.x, floor + 3, Math.min(90, height * .32), e.type === 'boss' ? 9 : 5, '#45576430');
        const attacking = e.windup > 0 || e.action === 'strike';
        const face = e.type === 'boss' && e.phase !== 'rest' ? (e.zone?.face || e.face || 1) : attacking ? (e.attackFace || e.face || 1) : e.face || 1;
        c.save(); c.translate(e.x, e.y); c.scale(face, 1);
        if (!e.dead) window.DREAM_BODY.foe(c, e, face, r);
        if (e.dead) { const k = Math.max(0, e.fade / .55); c.globalAlpha = k; c.scale(.65 + .35 * k, .65 + .35 * k); }
        else if (e.hurt > 0) {
            c.filter = 'brightness(' + (1 + Math.min(.65, e.hurt * 2.3)) + ')';
        } else if (!reduced && !(e.motionSpeed > 2) && !attacking && (!e.phase || e.phase === 'rest')) {
            c.scale(1, 1 + Math.sin(e.elapsed * 2.4) * .008);
        }
        c.drawImage(this.images[key], ...box, (box[0] - pivot[0]) * sc, (box[1] - pivot[1]) * sc, box[2] * sc, box[3] * sc);
        c.restore();
        if (e.dead) return;
        if (!DREAM_BOSS.is(e)) {
            const quiet = r.clock - (e.hitAt ?? -9) < .9; // a number is over its head; name and health are in dream-marks.js
            if (e.windup > 0) this.foeTell(e, floor, face, height); // boss-renderer.js
            else {
                e.tellFrom = 0;
                if (e.action === 'recover' && !quiet) this.callout('정화할 틈!', e.x, e.y - height - 24, 13);
            }
        } // what a great worry is about to do is drawn in boss-renderer.js
    };
})();
