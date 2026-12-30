'use strict';
/* Words and numbers that belong to one foe or to the hero. Drawn last and in screen size, so the camera never swells them.
   Over the head: damage, '정화 완료!', '지금이야!'. Under the feet: name and health. The middle of the screen stays empty.
   r.hud = { u: canvas units in one HUD unit, F: phone, top: what a phone cuts off above } comes from game.js fit(). */
(() => {
    const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), out = x => 1 - (1 - x) ** 3, over = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
    const height = e => window.DREAM_MOTION_ART.creatures[e.variant || e.type]?.height || 90;
    const SANS = '"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    /* What a freed friend gives (rpg-system.js moveGifts): the friend first, a thread of dream, then the thing.
       look 0 small · 2 a pale ring and its knots · 3 a brass frame, a beam of the lighthouse, its name and who gave it. */
    window.DreamRenderer.prototype.gift = function (c, r, l, at, seg) {
        const { F, top } = r.hud, still = r.settings.reducedMotion, u = F ? .5 : 1, W = r.view.W / r.hud.u, H = r.view.H / r.hud.u, t = l.age, great = l.look === 3, size = [60, 60, 104, 150][l.look] * u;
        const back = x => 1 + 2.9 * (x - 1) ** 3 + 1.9 * (x - 1) ** 2, up = still ? 1 : out(seg(t, 0, .42)), b = l.fly === null ? 0 : still ? 0 : out(l.fly), [fx, fy] = at(l.x, l.y), edge = (r.hud.sx || 0) + size * .5 + 20 * u;
        const x0 = Math.max(edge, Math.min(W - edge, fx)), y0 = Math.max(top + (F ? (l.low ??= r.said ? 158 : 96) : 190), fy - 40 * u - [112, 112, 170, 236][l.look] * u * up), [hx, hy] = at(r.player.x, r.player.y - 65), x = x0 + (hx - x0) * b, y = y0 + (hy - y0) * b - Math.sin(b * Math.PI) * 50 * u;
        const circle = (rad, width, color, fill) => { c.beginPath(); c.arc(x0, y0, Math.max(0, rad), 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (width > 0) { c.lineWidth = width; c.strokeStyle = color; c.stroke(); } };
        const shown = l.fly === null ? 1 : 1 - seg(l.fly, 0, .7), ring = (from, far, a, b, width, color) => { if (!still && t < b) circle((from + far * out(seg(t, a, b))) * u, width * u * (1 - seg(t, a, b)), color); };
        c.save();
        if (great) {
            const lit = out(seg(t, 0, .3)) * shown, dim = c.createRadialGradient(x0, y0, 120 * u, x0, y0, 520 * u), beam = c.createLinearGradient(0, top - 20, 0, y0 + 80 * u);
            dim.addColorStop(0, '#0a123800'); dim.addColorStop(1, '#0a1238'); c.globalAlpha = .2 * lit; c.fillStyle = dim; c.fillRect(0, 0, W, H);
// straight down, soft at both sides, and gone before the brass
            beam.addColorStop(0, '#ffe9a006'); beam.addColorStop(.55, '#fff3c433'); beam.addColorStop(1, '#fff3c400'); c.globalAlpha = lit; c.fillStyle = beam;
            for (let k = 0; k < 6; k++) { const e = k * 4.8 * u; c.beginPath(); c.moveTo(x0 - 30 * u - e, top - 20); c.lineTo(x0 + 30 * u + e, top - 20); c.lineTo(x0 + 74 * u + e, y0); c.lineTo(x0 + 40 * u + e, y0 + 80 * u); c.lineTo(x0 - 40 * u - e, y0 + 80 * u); c.lineTo(x0 - 74 * u - e, y0); c.fill(); }
            circle(104 * u * (still ? 1 : back(seg(t, 0, .36))), 6 * u, '#e9c67e', '#0b173099'); ring(104, 130, .3, .8, 9, '#ffe3a0');
        }
        c.globalAlpha = 1;
        if (l.look === 2) ring(60, 90, .15, .6, 7, '#e9d8ff');
        if (l.fly === null) { c.globalAlpha = .9; c.strokeStyle = '#fff3c4'; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(fx, fy - 60 * u); c.quadraticCurveTo(fx + 34 * u, (fy + y0) / 2, x0, y0 + size * .4); c.stroke(); }
        c.globalAlpha = still ? shown : 1;
        const s = size * (still ? 1 : back(seg(t, 0, .32))) * (1 - .72 * b);
        this.glow(x, y, s * .8, '#ffe3a0'); this.item(l.icon, x, y, Math.max(1, s));
        if (l.look && l.fly === null) {
            const g = this.C.grades[l.grade], q = (great ? 20 : 15) * u;
            for (let i = 0; i < g.knots; i++) { const kx = x0 + (i - (g.knots - 1) / 2) * q * 1.55, ky = y0 + (great ? 124 : 74) * u, d = q * .68; c.globalAlpha = 1; c.beginPath(); c.moveTo(kx, ky - d); c.lineTo(kx + d, ky); c.lineTo(kx, ky + d); c.lineTo(kx - d, ky); c.closePath(); c.lineWidth = q * .24; c.strokeStyle = '#0b1730'; c.stroke(); c.fillStyle = still || t > .24 + i * .08 ? g.color : '#33466e'; c.fill(); }
        }
        if (great && l.fly === null && t > .3) {
            const wide = Math.max(l.name.length * 38, (l.from.length + 6) * 21) * u, star = r.way ? at(r.way.x, 0)[0] : -999, free = s => { const a = x0 + (s > 0 ? 126 * u : -126 * u - wide); return a > (r.hud.sx || 0) + 10 && a + wide < W - (r.hud.sx || 0) - 10 && (star < a - 24 || star > a + wide + 24) ? 1 : 0; };
            const right = free(1) || !free(-1) && x0 < W / 2, side = right ? 1 : -1, last = l.from.charCodeAt(l.from.length - 1) - 44032;
            c.globalAlpha = seg(t, .3, .42); c.textAlign = right ? 'left' : 'right'; c.lineJoin = 'round'; c.strokeStyle = '#1a0f2c';
            for (const [words, dy, px, w, color] of [[l.name, 0, F ? 21 : 40, F ? 5 : 8, '#fff6e0'], [l.from && `${l.from}${last >= 0 && last % 28 ? '이' : '가'} 건넸어요`, F ? 19 : 36, F ? 13 : 22, F ? 4 : 6, '#ffe3a0']]) { c.font = `400 ${px}px DreamJua,sans-serif`; c.lineWidth = w; c.strokeText(words, x0 + side * 126 * u, y0 + dy); c.fillStyle = color; c.fillText(words, x0 + side * 126 * u, y0 + dy); }
        }
        c.restore();
    };
    // Over everything; but behind the foes while one of them is about to strike, so that its warning is never covered.
    window.DreamRenderer.prototype.gifts = function (r, behind) {
        if (!r.rpgInfo?.loot.length || behind !== r.enemies.some(e => !e.dead && (e.windup > 0 || e.phase === 'warn'))) return;
        const c = this.ctx, k = c.canvas.width / r.view.W * r.hud.u;
        c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.shadowBlur = 0;
        for (const l of r.rpgInfo.loot) this.gift(c, r, l, (x, y) => { const p = r.view.toScreen(x, y); return [p.x / r.hud.u, p.y / r.hud.u]; }, seg);
        c.restore();
    };
    window.DreamRenderer.prototype.marks = function (r) {
        const c = this.ctx, { u, F, top } = r.hud, sharp = c.canvas.width / r.view.W, H = r.view.H / u, still = r.settings.reducedMotion, half = F ? .5 : 1;
        const at = (x, y) => { const p = r.view.toScreen(x, y); return [p.x / u, p.y / u]; };
        function txt(s, x, y, size, o = {}) {
            c.save(); c.translate(x, y); if (o.r) c.rotate(o.r * Math.PI / 180); if (o.k && !still) c.scale(o.k, o.k); c.globalAlpha = o.a ?? 1;
            c.font = o.f || `400 ${size}px DreamJua,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = o.w || size * .2; c.strokeStyle = o.s || '#1a1030';
            c.strokeText(s, 0, 0); c.fillStyle = o.c || '#fff6e0'; c.fillText(s, 0, 0); c.restore();
        }
        c.save(); c.setTransform(sharp * u, 0, 0, sharp * u, 0, 0); c.globalAlpha = 1; c.shadowBlur = 0;
        const near = r.enemies.filter(e => !e.dead && e.x > r.view.left - 60 && e.x < r.view.right + 60).sort((a, b) => Math.abs(a.x - r.player.x) - Math.abs(b.x - r.player.x)), names = [];
        let now = null; // '지금이야!' is written last, over every number
        for (const e of near) {
            if (window.DREAM_BOSS.is(e)) {
                const open = ['recover', 'transition'].includes(e.phase);
                if (!open) { e.openAt = null; continue; }
                e.openAt ??= r.clock;
                const t = r.clock - e.openAt, [x, y] = at(e.x, (e.floorY ?? 651) - height(e) - 12);
                now = () => txt('지금이야!', x, Math.max(top + (F ? r.said ? 136 : 86 : 150), y - (F ? 4 : 12)), F ? 28 : 58, { k: t < .16 ? 1.5 - .5 * (t / .16) : 1 + Math.sin(r.clock * 8) * .02, r: -3, a: seg(t, 0, .08) * seg(e.phaseT, 0, .4), c: '#ffd98a', s: '#4a1f10', w: F ? 7 : 13 });
                continue;
            }
            const [x, foot] = at(e.x, (e.floorY ?? 651) + (F ? 30 : 32)), name = (this.C.regionCreatures?.[e.variant] || this.C.creatures[e.type]).name, wide = name.length * (F ? 12 : 16);
            // Two foes on one spot: the name of the nearer one is enough.
            if (!names.some(n => Math.abs(n[1] - foot) < 20 && Math.abs(n[0] - x) < (n[2] + wide) * .42)) { names.push([x, foot, wide]); txt(name, x, foot + (F ? 2 : 4), 0, { f: `700 ${F ? 12 : 16}px ${SANS}`, w: F ? 4 : 5 }); }
            const t = r.clock - (e.hitAt ?? -9);
            if (t >= 3) continue;
            const w = F ? 46 : 84, h = F ? 5 : 8, k = e.hp / e.max, y = foot + (F ? 8 : 13), left = x - w / 2 + y * .21, was = k + (Math.max(k, (e.hpWas ?? e.hp) / e.max) - k) * (1 - seg(t, .1, .5));
            c.save(); c.globalAlpha = 1 - seg(t, 2.6, 3); c.transform(1, 0, -.21, 1, 0, 0);
            c.fillStyle = '#1a1030'; c.fillRect(left - 2, y - 2, w + 4, h + 4); c.fillStyle = '#f6dcff'; c.fillRect(left, y, w * was, h); c.fillStyle = '#b985ff'; c.fillRect(left, y, w * k, h); c.restore();
        }
        this.gifts(r, false);
        const inked = color => { c.closePath(); c.lineWidth = F ? 4 : 6; c.lineJoin = 'round'; c.strokeStyle = '#1a1030'; c.stroke(); c.fillStyle = color; c.fill(); };
        const tri = (x, y, dx, dy, s, color = '#ffd35e') => { c.beginPath(); for (const [a, b] of [[1, 0], [-.5, -1], [-.5, 1]]) c.lineTo(x + (dx * a - dy * b) * s, y + (dy * a + dx * b) * s); inked(color); };
        const star = (x, y, s) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 5 - .5) * Math.PI, q = i % 2 ? s * .5 : s; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } inked('#ffd35e'); };
        // The next place to go (journey-system.js step): a star over it, or an arrow with a star at the edge it lies beyond.
        const way = r.way;
        if (way && !(way.kind === 'enemy' && near.some(e => e.windup > 0 && Math.abs(e.x - way.x) < 60)) && Math.abs(way.x - r.player.x) + Math.abs(way.y - r.player.y) > 110) {
            const prop = r.state.map >= 10 && way.kind === 'story' && window.DREAM_W2_PROP_VIEW(r.state, window.DREAM_W2_OBJECTS || []).find(q => Math.abs(q.x - way.x) < 4 && Math.abs(q.y - way.y) < 4), b = prop && window.DREAM_W2_ROUTE_ART[prop.kind].frames[prop.frame];
            // above the name that stands over a door or a thing, never on it
            const lift = b ? prop.width * b[3] / b[2] + 62 : r.state.map === 12 && way.kind === 'story' ? 236 : { npc: 236, exit: 340, step: 96 }[way.kind] || 150;
            const [x, foot] = at(way.x, way.y - lift), W = r.view.W / u, sx = r.hud.sx || 0, bob = still ? 0 : Math.sin(r.clock * 5) * (F ? 2.5 : 4);
            if (x > sx && x < W - sx) {
                const y = Math.max(top + (F ? way.up > 0 ? 172 : 150 : 236), F && r.got && Math.abs(x - r.hud.sx - 370) < 150 ? r.got + (way.up > 0 ? 46 : 24) : 0, foot) + bob;
                star(x, y, F ? 12 : 20); if (way.up) tri(x, y - way.up * (F ? 21 : 36), 0, -way.up, F ? 7 : 12);
            } else {
                const side = x < W / 2 ? -1 : 1, edge = side < 0 ? sx + (F ? 20 : 34) : W - sx - (F ? 20 : 34), y = F ? top + (H - top) * .45 : H * .5;
                tri(edge + side * bob, y, side, 0, F ? 12 : 20); star(edge - side * (F ? 25 : 42), y, F ? 10 : 17);
            }
        }
        // The great worry is out of the picture: its name waits at that edge, and beats while it gathers itself.
        const far = r.rival;
        if (far && (far.x < r.view.left - 40 || far.x > r.view.right + 40)) {
            const side = far.x < r.view.left ? -1 : 1, edge = side < 0 ? (r.hud.sx || 0) + (F ? 20 : 34) : r.view.W / u - (r.hud.sx || 0) - (F ? 20 : 34), y = H * .5, warn = far.phase === 'warn', k = warn && !still ? 1 + .14 * Math.sin(r.clock * 14) : 1, s = (F ? 12 : 20) * k;
            tri(edge, y, side, 0, s, warn ? '#ff8a6a' : '#ffd98a');
            const name = (this.C.regionCreatures?.[far.variant] || this.C.creatures[far.type]).name;
            txt(name, edge - side * (F ? 14 : 26) - side * name.length * (F ? 6 : 9), y, 0, { f: `700 ${F ? 12 : 17}px ${SANS}`, w: F ? 4 : 5 });
        }
        for (const m of r.texts) {
            const t = m.max - m.life, e = m.foe;
            if (m.stay) { // '정화 완료!' stands above what the freed friend says
                const [x, y] = at(m.x, m.y), s = t - m.stay;
                if (s > 0) txt(m.text, x, y - (F ? 4 : 8) - (F ? 7 : 16) * out(seg(s, 0, .4)), F ? 22 : 42, { k: .6 + .4 * over(seg(s, 0, .24)), a: 1 - seg(s, 1.05, 1.35), c: '#fff0b0', s: '#5b2c12' });
            } else if (e) {
                const boss = window.DREAM_BOSS.is(e);
                if (e.dead && !boss && t > .12) continue;
                // A great worry keeps the middle for '지금이야!' and for its thanks: numbers stand on the hero's side, or on the other when the screen ends there.
                let side = r.player.x < e.x ? -1 : 1, x = at(e.x, 0)[0];
                const out0 = F ? 108 : 215, edge = r.view.W / u;
                if (boss && (x + side * out0 < 40 || x + side * out0 > edge - 40)) side = -side;
                x += boss ? side * (out0 + (m.dx + 20) * half) : m.dx * half;
                const [, head] = boss ? at(0, (e.floorY ?? 651) - 176) : at(0, e.y - height(e)), y = head - (boss ? 0 : F ? 6 : 14) - m.up * half - out(seg(t, 0, .9)) * (F ? 24 : 52);
                txt(m.text, x, Math.max(top + (F ? r.said && boss ? 142 : 26 : 50), y), (m.word ? 34 : m.big ? 62 : 44) * half * (F ? 1.04 : 1), { k: t < .1 ? 1.6 - .6 * (t / .1) : 1, a: 1 - seg(t, .62, .95), c: m.color || (m.big ? '#ffe04a' : '#fff6e0'), s: '#4a1f10', w: (m.big ? 12 : 10) * half });
            } else {
                const [x, y] = at(m.x, m.y);
                txt(m.text, x, Math.min(H - 20, Math.max(top + (F ? 30 : 50), y)), (m.size || 22) * (F ? .62 : 1.1), { a: Math.min(1, m.life / .3), c: m.color, k: t < .12 ? 1.3 - .3 * (t / .12) : 1 });
            }
        }
        now?.();
        const W = r.view.W / u;
        if (r.hurtT < .4) { // only the edge of the screen goes red
            const g = c.createRadialGradient(W / 2, H / 2, H * .42, W / 2, H / 2, H * .98);
            g.addColorStop(0, 'rgba(255,84,64,0)'); g.addColorStop(1, `rgba(255,84,64,${.42 * (1 - r.hurtT / .4)})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
        }
        if (r.intro) { // a great worry arrives: two slanted bands, a small line, then its name comes down
            const t = r.intro.t, a = still ? seg(t, 0, .15) * (1 - seg(t, 2.45, 2.6)) : out(seg(t, 0, .32)) * (1 - out(seg(t, 2.2, 2.6))), h = (H - top) * .17, k = F ? .44 : 1, x = F ? r.hud.sx + 14 : 92, y = H - (F ? 60 : H * .17), o = 1 - seg(t, 2.2, 2.5), n = seg(t, .9, 1.08);
            const shape = (...p) => { c.beginPath(); p.forEach(q => c.lineTo(...q)); c.fill(); };
            c.fillStyle = '#0b1730'; shape([0, top], [W, top], [W, top + h * a * .62], [0, top + h * a]); shape([0, H], [W, H], [W, H - h * a * 1.15], [0, H - h * a * .7]);
            c.fillStyle = '#ffb64a'; shape([0, H - h * a * .7], [W, H - h * a * 1.15], [W, H - h * a * 1.15 + 5], [0, H - h * a * .7 + 5]);
            const left = (s, x, y, size, o) => { c.save(); c.translate(x, y); c.rotate(-Math.PI / 60); if (o.k && !still) c.scale(o.k, o.k); c.globalAlpha = o.a; c.font = o.f || `400 ${size}px DreamJua,sans-serif`; c.textAlign = 'left'; c.lineJoin = 'round'; c.lineWidth = o.w; c.strokeStyle = o.s || '#1a1030'; c.strokeText(s, 0, 0); c.fillStyle = o.c || '#fff6e0'; c.fillText(s, 0, 0); c.restore(); };
            if (t > .5) left(r.intro.small, x + 6 * k, y - (F ? 72 : 172) - (1 - out(seg(t, .5, .8))) * 14, 0, { f: `700 ${F ? 15 : 28}px ${SANS}`, a: seg(t, .5, .7) * o, c: '#ffe3a0', w: F ? 4 : 7 });
            if (n > 0) left(r.intro.name, x, y, Math.min(168, (W - x * 2) / r.intro.name.length / k) * k, { k: 2.1 - 1.1 * out(n), a: n * o, w: 24 * k, s: '#1a0f2c' });
        }
        c.restore();
    };
})();
