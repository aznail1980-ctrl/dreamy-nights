'use strict';
/* Every window of things is one picture: a ring of light with the thing in it, cells on the left, words and one button on the right.
   Used by the bag (rpg-system.js), gear-ui.js, region-ui.js, pet-ui.js, the dressing room (world-system.js), the shop and the kitchen. Nothing here touches the save. */
window.DREAM_BENCH = (() => {
    const W = window.DREAM_WINDOWS, B = W.brush, { icon: mark, at, pill } = window.DREAM_WINDOW_UI, D = Math.PI / 180, TAU = Math.PI * 2;
    const BLOWS = [.24, .54, .86], BIRTH = 1.12; // seconds of the three hammer blows, and of the light after them
    const box = () => document.getElementById('modalContent');
    let parts = [], shake = 0, boom = 9, job = null;

    // The middle of the ring and its size.
    const spot = (S = B.S) => { const { W: w, H, F } = B.L; return { x: w * (F ? .475 : .515), y: H * ((F ? .53 : .515) - (S?.up || 0)), R: F ? Math.min(96, H * .25) : Math.min(226, H * .279) }; };
    const count = n => n > 99 ? '99+' : n;
    function burst(n, speed, x = spot().x, y = spot().y) {
        const k = B.L.F ? .5 : 1;
        for (let i = 0; i < n * (B.L.F ? .5 : 1); i++) { const a = Math.random() * TAU, v = speed * k * (.35 + Math.random() * .65); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * k, r: (3 + Math.random() * 6) * k, t: 0, life: .5 + Math.random() * .6, turn: Math.random() * 9, col: ['#ffd35e', '#fff6e0', '#ff9a4a'][i % 3] }); }
    }
    // Something is made: the blows (when there are any), then the light. done() draws the window again with what is new.
    function make(api, { blows = false, star = false, say, done }) {
        if (B.still) { done(); cheer(say); return; }
        job = { t: 0, blows, say, done, api, at: blows ? BIRTH : .16 };
        box().firstElementChild.inert = true;
        if (blows) box().querySelector('.hold').insertAdjacentHTML('beforeend', star ? `<i class="fallstar">${mark('star')}</i>` : `<i class="ham">${window.DREAM_EQUIPMENT.icon('weapon-0', 'popo', 270)}</i>`);
        box().querySelector('.hold').classList.add(blows ? 'struck' : 'made');
    }
    function cheer(text) { box().querySelector('.cheer')?.remove(); const { x, y, R } = spot(); box().firstElementChild.insertAdjacentHTML('beforeend', `<p class="cheer jua" role="status"${at({ left: x, top: y - R - (B.L.F ? 14 : 34) })}>${text}</p>`); }
    function fall(dt) { for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * (B.L.F ? .5 : 1) * dt; } parts = parts.filter(p => p.t < p.life); }
    function spangles() { const c = B.c; for (const p of parts) { c.globalAlpha = 1 - p.t / p.life; B.star(p.x, p.y, p.r, p.turn + p.t * 6, p.col); } c.globalAlpha = 1; }
    // The dream stamp: a moon and a star over what was done. k = 1 is 164 wide.
    function seal(x, y, k, a, text) {
        const c = B.c, red = '#a9492f';
        c.save(); c.translate(x, y); c.rotate(-.18); c.scale(k, k); c.globalAlpha = Math.min(1, a * 2);
        c.fillStyle = '#fff3cff5'; c.beginPath(); c.arc(0, 0, 82, 0, TAU); c.fill(); c.strokeStyle = '#b9563c'; for (const [r, w] of [[76, 6], [66, 2]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
        c.fillStyle = red; c.textAlign = 'center'; c.font = `400 ${text.length > 6 ? 21 : 32}px DreamJua`; c.fillText(text, 0, 28); B.star(16, -26, 17, 0, red); c.fillStyle = red; c.beginPath(); c.arc(-18, -26, 19, .6, 5.1); c.arc(-9, -30, 15, 4.9, .8, true); c.fill(); c.restore();
    }
    function run(dt) {
        boom += dt; shake = Math.max(0, shake - dt);
        fall(dt);
        if (!job) return;
        const was = job.t, j = job; j.t += dt;
        if (j.blows) for (const s of BLOWS) if (was < s && j.t >= s) { const { x, y, R } = spot(); burst(22, 430, x + R * .1, y - R * .16); shake = .14; j.api.sound('forge'); }
        if (j.t >= j.at) { job = null; boom = 0; shake = .16; burst(j.blows ? 90 : 50, 640); j.done(); cheer(j.say); box().querySelector('.gold:not(:disabled)')?.focus({ preventScroll: true }); }
    }

    /* ── picture. scene = { h, bg, n, lit, who, needle } : n places on the ring, lit = how many (or which) are on ── */
    const FILES = { shelter: 'pet-dream-shelter.webp', lumenL: 'lumenLifeV44.webp', madeleineL: 'madeleineLifeV44.webp', postL: 'postLifeV44.webp', plaza: 'world2/backdrop-plaza-w2.webp' };
    const needs = () => [B.S.bg || 'room', ...(B.S.who ? [B.S.who + 'L'] : [])];
    // One of the harbour's people, standing. H = height of the whole cell; now and then a wave.
    function person(who, x, y, H, flip) {
        const c = B.c, n = B.still || Math.floor(B.T * 1.4) % 5 < 3 ? 4 : 5, im = B.art(who + 'L');
        c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.shadowColor = '#ffe0a0'; c.shadowBlur = 20;
        c.drawImage(im, n % 3 * 512 + 2, 514, 508, 508, -H / 2, -H * .955, H, H * (1 + Math.sin(B.T * 2) * .004)); c.restore();
    }
    function ground(im, z, ax, ay) { const { W: w, H } = B.L, s = Math.max(w / im.width, H / im.height) * z, a = im.width * s, b = im.height * s; B.c.drawImage(im, (w - a) * ax, (H - b) * ay, a, b); }
    function ring(x, y, R, n, lit, F) {
        const c = B.c, T = B.T;
        c.save(); c.translate(x, y); c.lineCap = 'butt';
        if (!n) { // the brass lens
            c.fillStyle = 'rgba(11,23,48,.5)'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
            for (const [r, w, col] of [[1, F ? 5 : 9, '#7a5a28'], [1, F ? 3 : 5, '#e9c67e'], [.91, 1.5, '#e9c67e99']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, R * r, 0, TAU); c.stroke(); }
            c.rotate(T * .06); for (let i = 0; i < 48; i++) { c.rotate(TAU / 48); c.fillStyle = i % 6 ? '#e2bf7888' : '#ffe3a0'; c.fillRect(-1, -R * .985, i % 6 ? 1.5 : 3, i % 6 ? R * .035 : R * .07); }
            c.restore(); return;
        }
        const part = 360 / n, gap = n > 1 ? 8 : 0, on = i => Array.isArray(lit) ? lit[i] : i < lit, last = Array.isArray(lit) ? -1 : lit - 1;
        for (let i = 0; i < n; i++) {
            const a = (-90 + (i - .5) * part + gap / 2) * D, b = a + (part - gap) * D, g = on(i), m = (a + b) / 2, fresh = i === last && boom < .5 ? 2.2 - 1.2 * B.out(boom / .5) : 1;
            c.strokeStyle = '#0b1730'; c.lineWidth = F ? 11 : 24; c.beginPath(); c.arc(0, 0, R, a, b); c.stroke();
            c.strokeStyle = g ? '#ffc75e' : '#3b5688'; c.lineWidth = F ? 6 : 14; c.shadowColor = '#ffb64a'; c.shadowBlur = g ? 18 : 0; c.beginPath(); c.arc(0, 0, R, a + .02, b - .02); c.stroke(); c.shadowBlur = 0;
            B.star(Math.cos(m) * R, Math.sin(m) * R, (F ? 11 : 23) * fresh, 0, g ? '#fffbe2' : '#8fa6cf');
        }
        c.restore();
    }
    // The kitchen: a bright stretch at the top, and a star that swings over it.
    function needle(x, y, R, v, F) {
        const c = B.c, turn = p => (-90 + (p - .5) / .45 * 150) * D, r = R * .8;
        c.save(); c.translate(x, y); c.lineWidth = F ? 9 : 20; c.strokeStyle = '#0b1730d0'; c.beginPath(); c.arc(0, 0, r, turn(.05), turn(.95)); c.stroke();
        c.lineWidth = F ? 6 : 13; c.strokeStyle = '#ffe27a'; c.shadowColor = '#ffb64a'; c.shadowBlur = 16; c.beginPath(); c.arc(0, 0, r, turn(.31), turn(.69)); c.stroke(); c.restore();
        const a = turn(v), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; B.glow(px, py, F ? 22 : 46, '#fff3c4', .9); B.star(px, py, F ? 13 : 27, B.T * 2, '#7a3d12'); B.star(px, py, F ? 10 : 21, B.T * 2, '#fffbe2');
    }
    function draw(dt) {
        run(dt);
        const c = B.c, { W: w, H, F } = B.L, S = B.S, T = B.T, { x, y, R } = spot(), sh = shake > 0 && !B.still ? shake / .16 * (F ? 4 : 9) : 0;
        c.save(); c.translate(Math.sin(T * 95) * sh, Math.cos(T * 83) * sh);
        ground(B.art(S.bg || 'room'), S.bg ? 1.06 : 1.22, .5, S.bg ? .8 : .62);
        B.fill(B.round(x, y, w * .6, [[0, 'rgba(8,14,38,.18)'], [.42, `rgba(8,14,38,${S.who ? .5 : .62})`], [1, `rgba(8,14,38,${S.who ? .78 : .9})`]]));
        const light = boom < 3 ? Math.exp(-boom * 1.7) : 0;
        if (light > .02) {
            c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y);
            for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + T * .5, L = R * 3.4; c.fillStyle = B.round(0, 0, L, [[0, `rgba(255,225,130,${.5 * light})`], [1, 'rgba(255,200,90,0)']]); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - .08) * L, Math.sin(a - .08) * L); c.lineTo(Math.cos(a + .08) * L, Math.sin(a + .08) * L); c.fill(); }
            c.restore();
        }
        if (S.who) { const tall = H * (!F ? .84 : S.up ? .9 : .76), px = F ? B.L.SX + 84 : w * .165; c.fillStyle = 'rgba(8,10,28,.4)'; c.beginPath(); c.ellipse(px, H * .955, tall * .22, tall * .03, 0, 0, TAU); c.fill(); person(S.who, px, H * .96, tall); }
        B.glow(x, y, R * 1.7, '#ffb64a', .34 + light * .6);
        ring(x, y, R, S.n || 0, S.lit || 0, F);
        if (S.grade) { // the same knots, on the ring under the thing
            const { knots: n, color } = window.DREAM_CONTENT.grades[S.grade], r = F ? 9 : 17;
            for (let i = 0; i < n; i++) { const a = (90 - (i - (n - 1) / 2) * (F ? 15 : 12)) * D, px = x + Math.cos(a) * R, py = y + Math.sin(a) * R; c.beginPath(); c.moveTo(px, py - r); c.lineTo(px + r, py); c.lineTo(px, py + r); c.lineTo(px - r, py); c.closePath(); c.lineWidth = F ? 5 : 8; c.strokeStyle = '#0b1730'; c.stroke(); c.fillStyle = color; c.fill(); }
        }
        if (S.needle) needle(x, y, R, S.needle(), F);
        c.restore();
        spangles(); B.dust(16);
    }
    for (const kind of ['bag', 'gearWorkshop', 'regionWorkshop', 'cook', 'shop', 'wardrobe', 'pets', 'petChoice', 'petHatch', 'dropGuide']) W.add(kind, FILES, needs, draw);
    // Bongsun's basket (world2-village.js): only the plaza at night behind the pictures and the choices.
    W.add('villageThanks', {}, needs, () => {
        const { W: w, H, F } = B.L; ground(B.art('plaza'), 1.08, .5, .7);
        B.fill(B.line(0, 0, w, 0, [[0, 'rgba(9,16,48,.88)'], [.6, 'rgba(9,16,48,.8)'], [1, 'rgba(9,16,48,.93)']])); B.glow(w * .62, H * .96, H * .5, '#ffb64a', .2); B.dust(16);
    });
    // Talking to someone: they stand in the harbour, what they can do for you is on the right.
    W.add('npc', {}, needs, () => {
        const c = B.c, { W: w, H, F, SX } = B.L, x = F ? SX + 118 : w * .25, tall = H * (F ? 1.04 : 1), come = 1 - B.out(B.seg(B.t, 0, .4));
        ground(B.art('town'), 1.25, .3, .9);
        B.fill(B.line(0, 0, w, 0, [[0, 'rgba(14,20,60,.18)'], [.42, 'rgba(9,16,48,.55)'], [.62, 'rgba(9,16,48,.9)'], [1, 'rgba(9,16,48,.95)']])); B.fill(B.line(0, H * .55, 0, H, [[0, 'rgba(8,14,42,0)'], [1, 'rgba(8,14,42,.92)']]));
        B.glow(x, H * .5, H * .5, '#ffb64a', .36); c.globalAlpha = 1 - come; person(B.S.who, x - come * 120, H * (F ? 1.02 : .98), tall); c.globalAlpha = 1; B.dust(16);
    });

    /* ── words ── */
    // Knots on a dream thread: more of them for a better thing. s = size of one; bare = without the thread.
    const knots = (grade, s, bare) => {
        const { knots: n, color, name } = window.DREAM_CONTENT.grades[grade], w = bare ? n * s * 1.55 : s * 7.2, h = s * 1.7, r = s * .68;
        return `<svg class="kn" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${bare ? '' : `<path d="M0 ${h / 2}H${w}" stroke="#8fa6cf" stroke-width="1.6"/>`}${Array.from({ length: n }, (_, i) => `<path d="M${w / 2 + (i - (n - 1) / 2) * s * 1.55} ${h / 2 - r}l${r} ${r}-${r} ${r}-${r}-${r}z" fill="${color}" stroke="#0b1730" stroke-width="1.2"/>`).join('')}</svg>`;
    };
    const cells = (name, label, list, empty = '', least = 6) => `<div class="its l" role="group" aria-label="${label}">${list.map(x => `<button type="button" class="it press${x.sel ? ' sel' : ''}${x.dim ? ' dim' : ''}${x.grade ? ' knot' : ''}${x.grade === 'unique' ? ' uni' : ''}" data-${name}="${x.id}" aria-pressed="${!!x.sel}" aria-label="${x.label}"><span>${x.icon}${x.tag ? `<em class="num">${x.tag}</em>` : ''}${x.mark ? `<i class="mk">${mark(x.mark)}</i>` : ''}${x.news ? '<i class="dot">1</i>' : ''}${x.grade ? `<i class="band">${knots(x.grade, B.L.F ? 7.5 : 11)}</i>` : ''}</span></button>`).join('')}${'<div class="it none" aria-hidden="true"></div>'.repeat(Math.max(least, Math.ceil(list.length / 3) * 3) - list.length)}</div>${list.length || !empty ? '' : `<p class="itfoot say sh">${empty}</p>`}`;
    const row = (name, now, next, bad) => `<div class="stt${bad ? ' bad' : ''}"><span>${name}</span><b class="num">${now}</b>${next == null || next === now ? '' : `${mark('arrow')}<b class="num n">${next}</b>`}</div>`;
    const cost = (icon, name, have, need, from = '') => `<div class="cost${have < need ? ' bad' : ''}">${icon}<span>${name}${from ? `<small>${from}</small>` : ''}</span><b class="num">${count(have)}${need == null ? '' : ' / ' + need}</b></div>`;
    const why = text => text ? `<p class="why">${text}</p>` : '';
    const gold = (id, text, off) => `<button type="button" class="gold press" id="${id}"${off ? ' disabled' : ''}>${text}</button>`;
    const now = text => `<p class="isnow">${mark('check')}${text}</p>`;
    // A name and its number stay on one line.
    const named = (name, tag) => { const words = name.split(' '), last = words.pop(); return `<h1${last.length > 7 ? ' class="longname"' : ''}>${words.map(w => w + ' ').join('')}<span class="nb">${last}${tag ? ` <small class="num">${tag}</small>` : ''}</span></h1>`; };
    const kind = (grade, slot) => `<p class="kind">${knots(grade, B.L.F ? 8 : 11)}${window.DREAM_CONTENT.grades[grade].name}${slot ? ' · ' + slot : ''}</p>`;
    const filters = (name, list, now) => `<div class="fil l" role="group">${list.map(([id, text]) => `<button type="button" class="press" data-${name}="${id}" aria-pressed="${id === now}">${text}</button>`).join('')}</div>`;
    const SUBS = [['bag', '물건'], ['up', '강화'], ['off', '분해'], ['make', '제작'], ['cook', '요리']], go = {}; // go = who opens each one; set by rpg-system.js
    const subs = now => `<div class="sub l" role="group" aria-label="가방 속">${SUBS.map(([id, text]) => pill(`data-sub="${id}"`, text, { on: id === now })).join('')}</div>`;
    const purse = (light, dust) => `<p class="purse"><span>${mark('star')}<i class="sr">꿈빛</i><b class="num">${light}</b></span>${dust == null ? '' : `<span><img src="assets/item-dust.webp" alt="꿈빛 잔해물"><b class="num">${dust}</b></span>`}</p>`;
    // o = { hold, detail, html, sub, scene, on: { 'data name': (value, button) }, click: { id: fn }, redraw, key, back, focus }
    function show(api, kind, title, o) {
        W.size();
        const { x, y, R } = spot(o.scene), size = R * 1.62;
        if (kind !== api.modalKind) { job = null; parts = []; boom = 9; }
        W.show(api, kind, title, `${o.sub ? subs(o.sub) : ''}${o.html || ''}<div class="hold"${at({ left: x, top: y, width: size, height: size })}>${o.hold || ''}</div><section class="det r" aria-live="polite">${o.detail}</section>${o.over || ''}`, o);
        const all = { sub: k => go[k]?.(), ...o.on };
        for (const name in all) box().querySelectorAll(`[data-${name}]`).forEach(b => b.onclick = () => all[name](b.getAttribute('data-' + name), b));
        for (const id in o.click) { const b = document.getElementById(id); if (b) b.onclick = o.click[id]; }
    }
    // Asked once more before something is gone for good.
    const ask = (title, html, buttons) => `<div class="ask" role="alertdialog" aria-label="${title}"><h2>${title}</h2>${html}<div class="row0">${buttons}</div></div>`;
    // One plate over the night: whose work this is. title = before the game has begun.
    W.add('rights', { sea: 'entry-dream-sea.webp' }, () => B.S.title ? ['sea'] : [], () => {
        const { W: w, H } = B.L, im = B.S.title ? B.art('sea') : document.getElementById('world'), z = Math.max(w / im.width, H / im.height);
        B.c.drawImage(im, (w - im.width * z) / 2, (H - im.height * z) / 2, im.width * z, im.height * z); B.fill('rgba(8,14,46,.45)'); B.dust(16);
    });
    function small(api, kind, title, html, o) { W.size(); W.show(api, kind, title, `<div class="ask" data-ask="${kind}"><h2>${title}</h2>${html}</div>`, { scene: { h: 'ari', title: o?.title }, focus: o?.focus, redraw: () => { const L = W.size(), e = box().firstElementChild; e.style.width = L.W + 'px'; e.style.height = L.H + 'px'; W.mount(kind); } }); }
    return { seal, spray: (x, y, n, v) => burst(n, v, x, y), sparks: dt => { fall(dt); spangles(); }, show, small, make, cells, row, cost, why, gold, now, knots, kind, named, filters, purse, ask, subs, pill, mark, count, person, ring, ground, burst: () => { if (B.still) return; boom = 0; burst(70, 600); }, busy: () => !!job, phone: () => W.size().F, go };
})();
