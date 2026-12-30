'use strict';
window.DreamRenderer = class DreamRenderer {
    constructor(canvas, images, content) {
        this.ctx = canvas.getContext('2d');
        this.images = images;
        this.C = content;
        this.W = 1440;
        this.H = 810;
        this.G = 651;
        this.stars = Array.from({ length: 60 }, (_, i) => ({ x: (i * 317 + 79) % 1440, y: 65 + (i * 137) % 425, r: .7 + (i % 4) * .6, phase: i * .77 }));
    }
    round(x, y, w, h, r, fill, stroke) {
        const c = this.ctx;
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        if (fill) {
            c.fillStyle = fill;
            c.fill();
        }
        if (stroke) {
            c.strokeStyle = stroke;
            c.stroke();
        }
    }
    ellipse(x, y, rx, ry, fill) {
        const c = this.ctx;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        c.fillStyle = fill;
        c.fill();
    }
    // Names, signs and numbers keep their size however close the camera is; x, y stays where it is.
    steady(x, y, draw) {
        const c = this.ctx, zoom = this.r?.view?.zoom || 1;
        if (zoom === 1 || this.held) return draw();
        c.save();
        c.translate(x, y); c.scale(1 / zoom, 1 / zoom); c.translate(-x, -y);
        this.held = true;
        try { draw(); } finally { this.held = false; c.restore(); }
    }
    text(t, x, y, size = 16, color = '#685574', align = 'center', weight = 500) {
        const c = this.ctx;
        this.steady(x, y, () => {
            c.font = `${weight} ${size}px "Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
            c.textAlign = align;
            c.fillStyle = color;
            c.fillText(t, x, y);
        });
    }
    // text() with a dark rim: readable on any background.
    callout(t, x, y, size, color = '#fff1be', weight = 700) {
        const c = this.ctx;
        this.steady(x, y, () => {
            c.font = `${weight} ${size}px "Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
            c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = Math.max(4, size * .22); c.strokeStyle = '#143448';
            c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y);
        });
    }
    // A name or a sign in the world: a navy band that leans like the rest of the game, a gold line under it. y = its lower edge.
    // Not drawn in a scene, while people talk, or where it would lie under the patrol line. o = { sub, dim: a shut door, keep: stay inside the picture, light: spoken }
    plate(words, x, y, o = {}) {
        const c = this.ctx, r = this.r, { u = 1, F = false, top = 0 } = r?.hud || {}, view = r?.view, z = view?.zoom || 1, SANS = '"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
        if (r?.mode === 'dialogue' || r?.mode === 'scene') return;
        const big = `700 ${(F ? 13 : 16) * u}px ${SANS}`, small = `500 ${(F ? 12 : 13) * u}px ${SANS}`, h = (F ? o.sub ? 38 : 22 : o.sub ? 50 : 30) * u;
        c.save(); c.font = big; let w = c.measureText(words).width; if (o.sub) { c.font = small; w = Math.max(w, c.measureText(o.sub).width); }
        w += (F ? 24 : 34) * u;
        if (o.keep) { const half = (w / 2 + 12 * u) / z; x = Math.max(view.left + half, Math.min(view.right - half, x)); }
        const p = view?.toScreen(x, y);
        if (r?.card && p.x - w / 2 < r.card.right * u && p.y - h < (r.card.bottom + top) * u) { c.restore(); return; }
        this.steady(x, y, () => {
            c.save(); c.translate(x, y - h / 2); c.transform(1, 0, -.21, 1, 0, 0);
            c.fillStyle = o.light ? '#fff3d6' : 'rgba(16,29,60,.92)'; c.fillRect(-w / 2, -h / 2, w, h);
            if (!o.light) { c.fillStyle = o.dim ? '#8fa6cf' : '#ffc75e'; c.fillRect(-w / 2, h / 2 - 2 * u, w, 2 * u); } c.restore();
            c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = big; c.fillStyle = o.light ? '#14233f' : o.dim ? '#c9d5e8' : '#fff3d6'; c.fillText(words, x, y - (o.sub ? h * .69 : h * .52));
            if (o.sub) { c.font = small; c.fillStyle = '#dbe6f4'; c.fillText(o.sub, x, y - h * .29); }
        });
        c.restore(); return h;
    }
    star(x, y, r, color = '#ffefb3', rotation = 0) {
        const c = this.ctx;
        c.save();
        c.translate(x, y);
        c.rotate(rotation);
        c.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * .28 : r;
            i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        c.closePath();
        c.fillStyle = color;
        c.fill();
        c.restore();
    }
    glow(x, y, r, color = '#ffe5aa') {
        const c = this.ctx, g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, color + '68');
        g.addColorStop(1, color + '00');
        c.fillStyle = g;
        c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    image(key, x, y, w, h) {
        this.ctx.drawImage(this.images[key], x, y, w, h);
    }
    lighthouse(x, y, scale = 1) {
        const c = this.ctx;
        c.save();
        c.translate(x, y);
        c.scale(scale, scale);
        this.glow(0, -237, 110);
        c.fillStyle = '#f4ddc8';
        c.strokeStyle = '#a688a4';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-34, 0);
        c.lineTo(-25, -220);
        c.lineTo(25, -220);
        c.lineTo(34, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = '#d894a4';
        for (let i = 0; i < 3; i++) {
            c.beginPath();
            c.moveTo(-29 + i * 2, -50 - i * 60);
            c.lineTo(28 - i * 2, -76 - i * 60);
            c.lineTo(27 - i * 2, -94 - i * 60);
            c.lineTo(-27 + i * 2, -68 - i * 60);
            c.fill();
        }
        this.round(-36, -266, 72, 53, 6, '#655a83', '#a891ac');
        this.round(-26, -256, 52, 33, 4, '#ffe9b0');
        c.strokeStyle = '#a28c93';
        c.beginPath();
        c.moveTo(0, -256);
        c.lineTo(0, -223);
        c.stroke();
        c.fillStyle = '#887391';
        c.beginPath();
        c.moveTo(-45, -266);
        c.lineTo(0, -297);
        c.lineTo(45, -266);
        c.closePath();
        c.fill();
        this.round(-15, -42, 30, 42, [15, 15, 0, 0], '#887092');
        this.round(-9, -147, 18, 25, [9, 9, 2, 2], '#fcdfac');
        c.strokeStyle = '#eedaad88';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-27, -240);
        c.lineTo(-260, -285);
        c.moveTo(27, -240);
        c.lineTo(290, -275);
        c.stroke();
        c.restore();
    }
    sky(camera, t, title = false) {
        const c = this.ctx;
        this.image('sky', -camera * .017, -38, 1510, 641);
        this.image('sea', -camera * .04, 390, 1680, 355);
        for (const s of this.stars) {
            const alpha = .24 + .5 * (.5 + .5 * Math.sin(t * .8 + s.phase));
            c.globalAlpha = alpha;
            this.star((s.x - camera * .04 + 1440) % 1440, s.y, s.r + 1, '#fff7d9');
        }
        c.globalAlpha = 1;
        const bx = -((camera * .21) % 2100);
        this.image('harbor', bx, 370, 2200, 445);
        if (bx + 2200 < 1440)
            this.image('harbor', bx + 2199, 370, 2200, 445);
        this.lighthouse(1270 - camera * .12, 483, .75);
        const fog = c.createLinearGradient(0, 560, 0, 681);
        fog.addColorStop(0, '#f6d2c700');
        fog.addColorStop(1, '#f2d2bd');
        c.fillStyle = fog;
        c.fillRect(0, 560, 1440, 121);
        if (title) {
            const haze = c.createLinearGradient(0, 0, 0, 810);
            haze.addColorStop(0, '#6f628522');
            haze.addColorStop(1, '#eec7b422');
            c.fillStyle = haze;
            c.fillRect(0, 0, 1440, 810);
        }
    }
    lantern(x, y, scale = 1) {
        const c = this.ctx;
        c.save();
        c.translate(x, y);
        c.scale(scale, scale);
        c.strokeStyle = '#77667f';
        c.lineWidth = 6;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -187);
        c.quadraticCurveTo(0, -212, 28, -210);
        c.lineTo(40, -210);
        c.stroke();
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(32, -210);
        c.lineTo(32, -195);
        c.stroke();
        this.glow(32, -175, 75);
        this.round(19, -196, 27, 42, 7, '#ffeab5', '#ad8e92');
        c.strokeStyle = '#9e8494';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(14, -196);
        c.lineTo(50, -196);
        c.moveTo(17, -153);
        c.lineTo(47, -153);
        c.stroke();
        c.restore();
    }
    sign(x, y, title, subtitle) {
        const c = this.ctx;
        this.round(x - 4, y - 4, 8, 66, 3, '#a2808c');
        this.round(x - 105, y - 58, 210, 61, 9, '#f6e5cdeb', '#be9dad');
        this.text(title, x, y - 32, 20, '#705977', 'center', 650);
        this.text(subtitle, x, y - 11, 11, '#a28495');
    }
    hut(x) {
        const c = this.ctx;
        this.round(x - 136, 386, 272, 255, 5, '#d7b6b9', '#aa8da4');
        c.fillStyle = '#907791';
        c.beginPath();
        c.moveTo(x - 161, 393);
        c.lineTo(x, 294);
        c.lineTo(x + 160, 393);
        c.closePath();
        c.fill();
        c.strokeStyle = '#c499a8';
        c.lineWidth = 7;
        c.stroke();
        this.round(x - 105, 428, 66, 77, 20, '#f9ddb0', '#a48598');
        this.round(x + 39, 428, 66, 77, 20, '#f9ddb0', '#a48598');
        this.round(x - 31, 480, 62, 160, [31, 31, 0, 0], '#8e7899');
        this.round(x - 63, 393, 126, 30, 9, '#f4dfbf');
        this.text('꿈빛 원정대', x, 414, 15, '#856781', 'center', 600);
        this.glow(x - 70, 465, 80);
        this.glow(x + 70, 465, 80);
        c.strokeStyle = '#a18398';
        c.lineWidth = 3;
        for (const d of [-72, 72]) {
            c.beginPath();
            c.moveTo(x + d, 429);
            c.lineTo(x + d, 502);
            c.moveTo(x + d - 30, 463);
            c.lineTo(x + d + 30, 463);
            c.stroke();
        }
    }
    actor(who, x, y, face = 1, active = false) {
        const c = this.ctx, r = this.r, p = r.player, moving = active ? Math.abs(p.vx) > 10 : Math.abs(p.x - r.companion.x) > 70, time = active ? p.walkTime : r.clock * 11, air = active ? !p.grounded : Math.abs(r.companion.y - this.G) > 10;
        const size = active ? 192 : 156;
        const bob = r.settings.reducedMotion ? 0 : moving && !air ? Math.abs(Math.sin(time)) * 5 : Math.sin(r.clock * 2.6) * 1.8;
        const alpha = active && p.invincible > 0 && Math.floor(r.clock * 12) % 2 === 0 ? .53 : active ? 1 : .9;
        this.ellipse(x, this.G + 5, active ? 37 : 29, 8, active ? '#60446b34' : '#60446b22');
        c.save();
        c.globalAlpha = alpha;
        c.translate(x, y - bob);
        if (active && p.dodgeT > 0) {
            c.rotate(-face * .18);
            this.glow(0, -80, 74, '#e1cdff');
        }
        if (active && p.attackT > 0) {
            c.scale(face, 1);
            const im = this.images[who === 'ari' ? 'ariAttack' : 'popoAttack'], hh = size * .93, ww = hh * im.width / im.height;
            c.drawImage(im, -88, -hh, ww, hh);
        }
        else if (who === 'ari') {
            let sc = size / 657, sy = air ? 1.04 : active && p.landSquash > 0 ? .93 : 1;
            c.scale(face === 1 ? -sc : sc, sc * sy);
            c.translate(-270, -722);
            for (const [key, pivot, phase] of [['ariLegBack', 190, 0], ['ariLegFront', 300, Math.PI]]) {
                c.save();
                c.translate(pivot, 595);
                if (moving && !air && !r.settings.reducedMotion)
                    c.rotate(Math.sin(time + phase) * .34);
                else if (air)
                    c.rotate(phase === 0 ? -.15 : .23);
                c.drawImage(this.images[key], -pivot, -595);
                c.restore();
            }
            c.drawImage(this.images.ariBody, 0, 0);
        }
        else {
            const im = this.images.popoSide, hh = size, ww = hh * im.width / im.height;
            c.scale(face === 1 ? -1 : 1, 1);
            if (moving && !r.settings.reducedMotion)
                c.rotate(Math.sin(time) * .035);
            c.drawImage(im, -ww * .5, -hh, ww, hh);
        }
        c.restore();
        if (active) {
            this.ellipse(x, y + 9, 22, 3, '#fff4c55c');
            this.text(who === 'ari' ? '아리' : '포포', x, y - size - 20, 13, '#584262');
        }
    }
    enemy(e) {
        const c = this.ctx, r = this.r, def = this.C.creatures[e.type];
        if (e.dead && e.fade <= 0)
            return;
        let size = def.size, t = r.clock, bob = r.settings.reducedMotion ? 0 : Math.sin(e.elapsed * 3.4) * 3;
        const im = this.images[e.type], w = size * im.width / im.height;
        this.ellipse(e.x, this.G + 5, w * .37, 8, e.type === 'boss' ? '#4b345c40' : '#6c456739');
        c.save();
        c.translate(e.x, e.y - bob);
        if (e.dead) {
            const k = e.fade / .55;
            c.globalAlpha = k;
            c.scale(Math.max(.05, k), Math.max(.05, k));
        }
        else if (e.windup > 0 || (e.type === 'boss' && e.phase === 'warn'))
            c.scale(1 + Math.sin(t * 22) * .035, 1.025);
        else if (e.hurt > 0) {
            const k = e.hurt / .28;
            c.rotate((e.knockV > 0 ? 1 : -1) * .13 * k);
            c.scale(1 + .2 * k, 1 - .16 * k);
        }
        else
            c.scale(1, 1 + Math.sin(t * 3 + e.home) * .018);
        c.drawImage(im, -w / 2, -size, w, size);
        if (e.hurt > .08) {
            this.hitMasks = this.hitMasks || {};
            if (!this.hitMasks[e.type]) {
                const mask = document.createElement('canvas');
                mask.width = im.width;
                mask.height = im.height;
                const mx = mask.getContext('2d');
                mx.drawImage(im, 0, 0);
                mx.globalCompositeOperation = 'source-in';
                mx.fillStyle = '#fff8e6';
                mx.fillRect(0, 0, mask.width, mask.height);
                this.hitMasks[e.type] = mask;
            }
            c.globalAlpha = Math.min(.86, e.hurt * 3.8);
            c.drawImage(this.hitMasks[e.type], -w / 2, -size, w, size);
        }
        c.restore();
        if (e.dead)
            return;
        c.save();
        c.setLineDash([5, 6]);
        c.lineDashOffset = t * 10;
        c.strokeStyle = e.windup > 0 ? '#b4718b' : '#94739490';
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(e.x, this.G + 4, w * .38 + 7, 12, 0, 0, Math.PI * 2);
        c.stroke();
        c.restore();
        if (e.type !== 'boss') {
            this.round(e.x - 63, e.y - size - 43, 126, 26, 13, '#f8edd5d9');
            this.text(`Lv. ${e.level||1} · ${def.name}`, e.x, e.y - size - 24, 12, '#80617f');
            this.round(e.x - 30, e.y - size - 9, 60, 4, 2, '#8067884d');
            if (e.hp < e.max)
                this.round(e.x - 30, e.y - size - 9, 60 * (1 - e.hp / e.max), 4, 2, '#fff0ac');
            if (e.windup > 0) {
                this.text('!', e.x, e.y - size - 54, 25, '#ae6583', 'center', 800);
                c.save();
                c.globalAlpha = .2 + Math.sin(t * 17) * .08;
                this.ellipse(e.x, this.G, 106, 18, '#b47c9b');
                c.restore();
            }
        }
        if (e.type === 'boss' && e.phase === 'warn' && e.zone) {
            c.save();
            const pul = .22 + Math.sin(t * 17) * .09;
            c.fillStyle = `rgba(245,184,208,${pul})`;
            if (e.zone.kind === 'sneeze') {
                const x1 = e.x + e.zone.face * 60, x2 = e.x + e.zone.face * 760;
                c.beginPath();
                c.moveTo(x1, this.G - 10);
                c.lineTo(x2, this.G - 90);
                c.lineTo(x2, this.G + 10);
                c.closePath();
                c.fill();
                c.strokeStyle = '#f6c8dbaa';
                c.setLineDash([9, 7]);
                c.beginPath();
                c.moveTo(x1, this.G + 2);
                c.lineTo(x2, this.G + 2);
                c.stroke();
                this.text('↑ 점프!', (x1 + x2) * .5, this.G - 25, 17, '#fbe8df');
            }
            else {
                this.ellipse(e.zone.x, this.G, 156, 21, `rgba(248,187,211,${pul + .1})`);
                this.text('↔ 비켜서기', e.zone.x, this.G - 34, 17, '#fbe8df');
            }
            c.restore();
        }
    }
};
