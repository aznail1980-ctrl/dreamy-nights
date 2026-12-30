'use strict';
/* The full-screen windows: choose a keeper · character · skills (here), rest (dream-pause.js), map (dream-map.js). One canvas behind, one layer of words and buttons in front.
   Each window's own words live in world-system.js, equipment-ui.js and progression-ui.js; no save data is touched here. */
window.DREAM_WINDOWS = (() => {
    const $ = id => document.getElementById(id), D = Math.PI / 180, TAU = Math.PI * 2;
    const FILES = { room: 'skill-training-room.webp', town: 'backdrop-town-v49.webp', obs: 'backdrop-observatory-v49.webp', beach: 'backdrop-beach-v49.webp',
        ariF: 'ariPortraitV443.webp', popoF: 'popoFrontV41.webp', ariI: 'ariIdleV443.webp', popoI: 'heroPopoSpriteV416.webp', ariA: 'ariAttackV443.webp', popoA: 'popoAttackV416.webp',
        ariC: 'ariChargeV443.webp', popoC: 'popoChargeV44V416.webp', ariM: 'ariMotionV443.webp', popoM: 'popoMotionV422.webp', ariW: 'ariWeaponsV416.webp', popoW: 'popoWeaponsV416.webp', mob: 'patrolMischiefV435.webp' };
    // Which art each window needs. h = the active keeper.
    const NEEDS = { character: () => ['obs', 'town', 'ariA', 'popoA', 'ariW', 'popoW'], characterDetail: h => ['room', h + 'F', h + 'I', h + 'A', h + 'W', h + 'M'], growth: h => ['beach', 'mob', h + 'I', h + 'A', h + 'W', h + 'C'] };
    const BOX = { ariF: [73, 154, 881, 1281], popoF: [168, 37, 940, 1234], ariI: [276, 184, 548, 1217], popoI: [286, 74, 629, 1405] };
    // The leaping pose: size of the picture · foot · height of the body · weapon [hand x, y, grip x, y, turn, size] · tip of the weapon · how far the cape and hair wave
    const LEAP = {
        ari: { w: 800, h: 918, cx: 430, foot: 903, hh: 781, arm: [752, 226, 350, 330, 42, .94], tip: [897, 65], k: .86, cut: 560, wave: (u, low) => low ? (u < 260 ? ((260 - u) / 260) ** 1.3 : 0) : ((400 - u) / 400) ** 1.4 },
        popo: { w: 1000, h: 997, cx: 480, foot: 980, hh: 915, arm: [893, 668, 330, 345, 30, 1.2], tip: [1010, 455], k: .9, cut: 540, wave: (u, low) => low ? 0 : ((400 - u) / 400) ** 1.35 }
    };
    const COLORS = { attack: '#ffcf6b', guard: '#7fe3d2', control: '#c9a6ff' };
    // The seven places on the lighthouse lens, in degrees.
    const RING = [['weapon', -156], ['charm', -180], ['keepsake', 156], ['head', -32], ['neck', -9], ['back', 14], ['aura', 37]];
    // Where each worn thing sits on the big front picture (share of its width and height).
    const WORN = { charm: [.5, .52], keepsake: [.42, .63], head: [.5, .12], neck: [.5, .46], back: [.88, .7], aura: [.6, .95] };
    const IMG = {}, CUT = {};
    let images = {}, cv = null, c = null, L = { W: 1440, H: 900, k: 1, F: false, SX: 64 }, S = { h: 'ari' }, kind = '', key = null, back = null, redraw = null;
    let T = 0, t0 = 0, cast = 0, side = 0, dirty = true, ready = false, skip = 0, still = false, scale = 1;

    /* ── art ── */
    function art(name) {
        if (!IMG[name]) {
            const loaded = Object.values(images).find(im => im?.src?.endsWith('/' + FILES[name]));
            if (loaded) return IMG[name] = loaded;
            const im = IMG[name] = new Image(); im.onload = () => { dirty = true; }; im.src = 'assets/' + FILES[name];
        }
        return IMG[name];
    }
    const loaded = names => names.map(art).every(im => im.complete);
    function sheet(w, h) { const e = document.createElement('canvas'); e.width = Math.ceil(w); e.height = Math.ceil(h); return e; }
    // Pictures with a warm rim, baked once. On a phone they are baked smaller.
    function cut(name) {
        const leap = LEAP[name], b = leap ? [0, 0, leap.w, leap.h] : BOX[name], q = L.F ? .6 : 1, id = name + q;
        if (CUT[id]) return CUT[id];
        const im = art(leap ? name + 'A' : name), pad = 60, make = rim => {
            const e = sheet((b[2] + pad * 2) * q, (b[3] + pad * 2) * q), x = e.getContext('2d');
            x.scale(q, q); if (rim) { x.shadowColor = '#ffe0a0'; x.shadowBlur = 28 * q; }
            x.drawImage(im, ...b, pad, pad, b[2], b[3]); return e;
        };
        return CUT[id] = { rim: make(true), plain: leap && make(false), w: b[2], h: b[3], pad, q };
    }

    /* ── size ── */
    function layout() {
        const st = $('stage').style, W0 = parseFloat(st.width) || 1440, H0 = parseFloat(st.height) || 810, touch = parseFloat(st.getPropertyValue('--touch-size')) || 44;
        const F = matchMedia('(pointer:coarse)').matches, px = 44 / touch; // px = one stage unit in screen pixels
        const s = F ? Math.max(1, Math.min(H0 * px / 393, W0 * px / 740)) : 1, k = F ? s / px : 1, W = W0 / k, H = H0 / k;
        const safe = Math.max(parseFloat(st.getPropertyValue('--safe-left')) || 0, parseFloat(st.getPropertyValue('--safe-right')) || 0) / k;
        scale = px * k;
        return { W, H, k, F, SX: F ? Math.max(W / H > 2.08 ? 56 : 22, safe + 8) : 64 };
    }
    const ringR = () => Math.min(316, L.H * .347, L.F ? L.W * .185 : 316);
    const ringX = () => L.F ? L.W * .41 : L.W / 2 + 44, ringY = () => L.H * (L.F ? .485 : .47);
    function ring() {
        const R = ringR(), size = L.F ? Math.min(R * .38, Math.max(46, L.H * .125)) : Math.min(112, L.H * .125);
        return RING.map(([slot, a], i) => ({ slot, left: i < 3, size, x: ringX() + Math.cos(a * D) * R * 1.12, y: ringY() + Math.sin(a * D) * R * .98 }));
    }

    /* ── brushes ── */
    const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), out = x => 1 - (1 - x) ** 3, inOut = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    const stops = (g, st) => { st.forEach(s => g.addColorStop(s[0], s[1])); return g; };
    const line = (x, y, x2, y2, st) => stops(c.createLinearGradient(x, y, x2, y2), st), round = (x, y, r, st) => stops(c.createRadialGradient(x, y, 0, x, y, r), st);
    function cover(im, x, y, w, h, ax, ay, z) { const s = Math.max(w / im.width, h / im.height) * z, a = im.width * s, b = im.height * s; c.drawImage(im, x + (w - a) * ax, y + (h - b) * ay, a, b); }
    function glow(x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = round(x, y, r, [[0, col], [.35, col + '88'], [1, col + '00']]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); }
    function star(x, y, r, turn, col, k = .46) { c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * k : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); c.restore(); }
    function shadow(x, y, w, h, a = .42) { c.save(); c.globalAlpha = a; c.fillStyle = '#050a18'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill(); c.restore(); }
    function dust(n) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffe7ac';
        const frac = v => v - Math.floor(v);
        for (let i = 0; i < n; i++) {
            const a = frac(Math.sin(i * 91.7) * 43758.5), b = frac(Math.sin(i * 47.3) * 9631.7), y = L.H - (T * (14 + a * 30) + b * L.H * 1.2) % (L.H * 1.2);
            c.globalAlpha = (.25 + .55 * Math.abs(Math.sin(T * 1.3 + i))) * Math.max(0, Math.min(1, (L.H - y) / 120));
            c.beginPath(); c.arc(a * L.W + Math.sin(T * .6 + i) * 22, y, 1 + b * 2, 0, TAU); c.fill();
        }
        c.restore();
    }
    // x, y = between the feet. H = height of the body.
    function stand(name, x, y, H, flip) {
        const u = cut(name), s = H / u.h, breath = 1 + Math.sin(T * 2.1) * .0065;
        c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.scale(s / breath, s * breath);
        c.drawImage(u.rim, -u.w / 2 - u.pad, -u.h - u.pad, u.w + u.pad * 2, u.h + u.pad * 2); c.restore();
    }
    function leap(h, x, y, H, flip, turn = 0) {
        const p = LEAP[h], s = H * p.k / p.hh, a = p.arm, u = cut(h), pad = u.pad, q = u.q;
        c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); c.rotate(turn * D); c.translate(-p.cx, -p.foot);
        c.save(); c.translate(a[0], a[1]); c.rotate((a[4] + Math.sin(T * 1.7) * 1.6) * D); c.scale(a[5], a[5]); c.drawImage(art(h + 'W'), 0, 0, 512, 512, -a[2], -a[3], 512, 512); c.restore();
        c.drawImage(u.rim, -pad, -pad, p.w + pad * 2, p.h + pad * 2);
        for (const low of [false, true]) { // the cape and hair in thin strips
            const top = low ? p.cut : 0, tall = low ? p.h - p.cut : p.cut;
            for (let v = 0; v < 400; v += 10) {
                const w = p.wave(v, low); if (!w) continue;
                c.drawImage(u.plain, (v + pad) * q, (top + pad) * q, 11 * q, tall * q, v, top + w * (Math.sin(T * 5.2 + v * .0125 + low) * 15 + Math.sin(T * 8.6 + v * .021) * 5), 11, tall);
            }
        }
        c.restore();
    }
    // One picture out of a motion sheet: C = gathering light, M = running.
    function cell(h, set, n, x, y, H, flip) {
        const C = set === 'C', cw = C ? 512 : 384, cols = C ? 3 : 4, s = H / (C ? 372 : 405), ari = h === 'ari';
        const foot = (C ? [460, 461, 460, 422, 422, 435] : [474, 477, 481, 436, 453, 378, 455, 446])[n] + (ari ? 0 : C ? (n < 3 ? 24 : 8) : 18), trim = !C && !ari ? [36, 34, 12, 36][n] || 1 : 1;
        c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
        c.drawImage(art(h + set), n % cols * cw + trim, Math.floor(n / cols) * 512 + 1, cw - trim - 1, 510, -cw / 2 + trim, -foot, cw - trim - 1, 510); c.restore();
    }
    function mob(x, y, H, hurt, turn) {
        const n = hurt ? 4 : Math.floor(T * 2) % 2, cw = 354.8, s = H / 177, l = n === 4 ? 16 : 2;
        c.save(); c.translate(x, y); c.scale(-s, s * (1 + Math.sin(T * 3) * .012)); c.rotate(turn * D); c.drawImage(art('mob'), n * cw + l, 60, cw - l - 2, 236, -cw / 2 + l, -236, cw - l - 2, 236); c.restore();
    }
    function number(x, y, t, text, big) {
        if (t < 0 || t > .9) return;
        const u = (t < .12 ? 1.5 - .5 * (t / .12) : 1) * (L.F ? .55 : 1);
        c.save(); c.translate(x, Math.max(L.F ? 146 : 150, y) - out(seg(t, 0, .9)) * (L.F ? 22 : 56)); c.scale(u, u); c.globalAlpha = 1 - seg(t, .6, .9);
        c.font = `400 ${big ? 62 : 46}px DreamJua`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = '#4a1f10'; c.strokeText(text, 0, 0); c.fillStyle = big ? '#ffe04a' : '#fff6e0'; c.fillText(text, 0, 0); c.restore();
    }
    function room(z, dy) { const im = art('room'), s = Math.max(L.W / 1536, L.H / 1024) * z, w = 1536 * s; c.drawImage(im, (L.W - w) / 2, L.H - 1024 * s + dy, w, 1024 * s); }
    function fill(style) { c.fillStyle = style; c.fillRect(0, 0, L.W, L.H); }

    /* ── the three pictures ── */
    const SCENES = {
        character() {
            const { W, H, F } = L, e = inOut(side), B = W * (.655 - .31 * e), lean = H * .13, intro = still ? 1 : out(seg(T - t0, 0, .5));
            for (const [h, right, on, back, warm, ax] of [['ari', 0, 1 - e, 'obs', '#ffc45a', .16], ['popo', 1, e, 'town', '#ff9f86', .62]]) {
                c.save(); c.beginPath();
                if (right) { c.moveTo(B + lean, -5); c.lineTo(W + 5, -5); c.lineTo(W + 5, H + 5); c.lineTo(B - lean, H + 5); } else { c.moveTo(-5, -5); c.lineTo(B + lean, -5); c.lineTo(B - lean, H + 5); c.lineTo(-5, H + 5); }
                c.clip();
                cover(art(back), right ? B - 140 : 0, 0, right ? W - B + 140 : B + 140, H, ax, 1, 1.06 + on * .06);
                fill(line(0, 0, 0, H, right ? [[0, 'rgba(120,40,70,.28)'], [1, 'rgba(50,16,60,.6)']] : [[0, 'rgba(14,26,92,.30)'], [1, 'rgba(8,14,58,.66)']]));
                const x = right ? W - (W - B) * (.46 + .08 * on) : B * (.47 + .05 * on), y = H * (1.015 + .02 * (1 - on)), tall = H * (.88 + .12 * on);
                glow(x, H * .42, H * .58, warm, .3 + .42 * on); rays(x, H * .42, right ? '#ffe0c8' : '#ffe9b0', .13 + .42 * on);
                const t = T - cast, hop = on > .98 && !still ? Math.sin(Math.PI * seg(t, 0, .36)) * 28 : 0, ft = still ? -1 : t - .16;
                if (on > .9 && ft >= 0 && ft < .7) { // the first skill, out of the tip of the weapon
                    const p = LEAP[h], q = tall * p.k / p.hh, dx = (p.tip[0] - p.cx) * q, dy = (p.tip[1] - p.foot) * q;
                    for (const layer of ['back', 'front']) { c.save(); c.translate(...(right ? [x + dx - 60, y - 70] : [x - 40, y + dy + 170])); c.scale(H / 112 * .6, H / 112 * .6); window.DREAM_FX.draw(c, { kind: 'skill-attack', hero: h, stage: 3, t: ft, seed: 3, dir: right ? 1 : -1, range: 150, size: 80, layer, density: 1 }); c.restore(); }
                }
                leap(h, x + (1 - intro) * (right ? 520 : -520) + (right ? hop : -hop), y - hop * .4, tall, !right, -3);
                if (on < 1) fill(`rgba(6,10,34,${.6 * (1 - on)})`);
                c.restore();
            }
            c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffdf93';
            for (const [w, a] of [[30, .18], [14, .4], [5, 1]]) { c.lineWidth = w * (F ? .5 : 1); c.globalAlpha = a; c.beginPath(); c.moveTo(B + lean, -9); c.lineTo(B - lean, H + 9); c.stroke(); }
            const u = T * .55 % 1; glow(B + lean - 2 * lean * u, H * u, H * .078, '#fff3cf', .9); c.restore();
            const low = F ? H * .55 : 330; c.fillStyle = line(0, H - low, 0, H, [[0, 'rgba(5,8,26,0)'], [.62, 'rgba(5,8,26,.72)'], [1, 'rgba(5,8,26,.93)']]); c.fillRect(0, H - low, W, low);
            dust(F ? 16 : 38);
        },
        characterDetail() {
            const { W, H, F } = L, cx = ringX(), cy = ringY(), R = ringR(), foot = cy + R * 1.063, tall = R * 1.96;
            room(1.34, 150 * H / 900); fill(round(cx, cy, W * .62, [[0, 'rgba(6,14,34,.1)'], [.5, 'rgba(6,14,34,.5)'], [1, 'rgba(6,14,34,.86)']])); glow(cx, cy, H * .48, '#ffd98a', .34);
            c.save(); c.translate(cx, cy); c.scale(1.12 * R / 316, .98 * R / 316); // the brass lens
            for (const [r, w, col] of [[316, 9, '#7a5a28'], [316, 5, '#e9c67e'], [288, 1.6, '#e9c67e99'], [344, 1.6, '#e9c67e66']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
            c.rotate(T * .05); for (let i = 0; i < 72; i++) { c.rotate(5 * D); c.fillStyle = i % 6 ? '#e9c67e66' : '#ffe3a0'; c.fillRect(296, -1, i % 6 ? 8 : 16, i % 6 ? 1.5 : 3); }
            c.restore();
            shadow(cx, foot, tall * .24, tall * .033, .45);
            if (S.pose === 'run') cell(S.h, 'M', Math.floor(T * 9) % 4, cx, foot, tall * .92, S.flip);
            else if (S.pose === 'hit') leap(S.h, cx, foot, tall * .96, S.flip);
            else if (S.pose === 'side') stand(S.h + 'I', cx, foot, tall, !S.flip);
            else stand(S.h + 'F', cx, foot, tall, S.flip);
            const at = S.slot && ring().find(r => r.slot === S.slot);
            if (at) { // from the medal to the place it is worn
                const b = S.slot === 'weapon' ? (S.h === 'ari' ? [.905, .53] : [.8, .34]) : WORN[S.slot], u = BOX[S.h + 'F'], w = tall * u[2] / u[3], x = cx - w / 2 + w * b[0], y = foot - tall + tall * b[1];
                c.save(); c.strokeStyle = c.fillStyle = '#fff3cf'; c.lineWidth = 2.5; c.shadowColor = '#ffcf6a'; c.shadowBlur = 14;
                if (S.slot !== 'weapon') { c.beginPath(); c.moveTo(at.x + (at.x < cx ? 1 : -1) * (at.size / 2 + 2), at.y); c.lineTo(x, y); c.stroke(); }
                c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); c.beginPath(); c.arc(x, y, 14 + Math.sin(T * 4) * 3, 0, TAU); c.stroke(); c.restore();
            }
            if (!F) { c.fillStyle = line(0, 0, W * .36, 0, [[0, 'rgba(8,13,40,.62)'], [1, 'rgba(8,13,40,0)']]); c.fillRect(0, H * .5, W * .36, H * .5); }
            dust(F ? 10 : 26);
        },
        growth() {
            const { W, H, F } = L, hammer = S.h === 'popo' && S.b === 'attack';
            cover(art('beach'), 0, 0, W, H, .4, 1, 1.1); fill(line(0, 0, 0, H, [[0, 'rgba(20,14,60,.52)'], [.5, 'rgba(20,14,60,.10)'], [1, 'rgba(10,10,40,.82)']]));
            c.save(); c.fillStyle = COLORS[S.b]; // two slanted bands in the colour of the path
            for (const [a, b, w, d] of [[.3, .02, .28, .18], [.16, .32, .025, .18]]) { c.globalAlpha = a; c.beginPath(); c.moveTo(W * b, 0); c.lineTo(W * (b + w), 0); c.lineTo(W * (b + w - d), H); c.lineTo(W * (b - d), H); c.fill(); }
            c.restore();
            demo(W * (hammer ? .54 : F ? .5 : .47), W * (F ? .77 : .8), F ? H - 104 : H - 232, H * (F ? .4 : .44), hammer ? .56 : .86);
            dust(24);
        }
    };
    function rays(x, y, col, a) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(L.H / 900, L.H / 900); c.fillStyle = line(260, 0, 1200, 0, [[0, col + '00'], [.4, col], [1, col + '00']]);
        for (let i = 0; i < 34; i++) {
            const s = Math.sin(i * 91.7) * 43758.5, r = s - Math.floor(s), l = (T * .5 + r) % 1;
            c.save(); c.rotate(i / 34 * TAU + r * .2); c.globalAlpha = a * (1 - l) * (.3 + r * .7); c.beginPath(); c.moveTo(300 + l * 160, -1); c.lineTo(1300, -8 - r * 22); c.lineTo(1300, 8 + r * 22); c.lineTo(300 + l * 160, 1); c.fill(); c.restore();
        }
        c.restore();
    }
    // The chosen skill, played on one worry every 2.7 seconds. S.hits = [seconds, power, last one] from DREAM_PROGRESS.
    function demo(hx, ex, floor, tall, size) {
        let t = S.play && !still ? (T - cast) % 2.7 : .34; if (t < 0) t = 9;
        const { h, b, n } = S, ari = h === 'ari', fx = n === 2 ? { attack: 'finisher', guard: 'skill-guard', control: 'light-1' }[b] : 'skill-' + b;
        const k = tall / 112, life = window.DREAM_FX.LIFE[fx] || .7, ft = t - .12, on = ft >= 0 && ft < life, home = 1 - inOut(seg(t, 1.9, 2.4));
        let lift = 0, x = ex;
        if (b === 'control' && n !== 2 && ft > 0) { if (ari) x = ex - (ex - hx - 86 * k) * out(seg(ft, .02, .28)) * home; else lift = 44 * k * Math.sin(Math.PI * seg(ft, .05, .85)); }
        if (b === 'guard' && ft > 0) x = ex + 40 * k * out(seg(ft, 0, .25)) * home;
        const at = fx === 'skill-guard' || fx === 'skill-attack' && !ari ? [hx, floor] : fx === 'skill-attack' ? [hx + 8 * k, floor - 34 * k] : [x, floor - lift - 42 * k];
        const effect = layer => { if (!on) return; c.save(); c.translate(...at); c.scale(k * size, k * size); window.DREAM_FX.draw(c, { kind: fx, hero: h, stage: n, t: ft, seed: 3, dir: 1, worry: 'night', range: Math.max(150, ((ex - hx) / k + 20) / size), size: 80, layer, density: 1 }); c.restore(); };
        if (on) fill(`rgba(8,12,38,${.34 * Math.sin(Math.PI * Math.min(1, ft / life))})`);
        effect('back');
        shadow(hx, floor + 2, tall * .34, tall * .058, .4); shadow(x, floor + 2, tall * .42 * (1 - lift / (260 * k)), tall * .07, .4);
        mob(x, floor - lift, 70 * k, ft > 0 && ft < .9, -lift * .05);
        if (ft > -.12 && ft < .62) { if (b === 'attack') leap(h, hx + tall * .1, floor, tall); else cell(h, 'C', ft < 0 ? 1 : b === 'guard' ? 2 : 3, hx, floor, tall, ft < 0 || b === 'guard'); }
        else stand(h + 'I', hx, floor, tall, true);
        effect('front');
        (S.hits || []).forEach(([sec, power, last], i, all) => number(x + (i - all.length / 2 + .5) * 62, floor - lift - 104 * k - i * 20, ft - sec, String(power), last));
    }

    // Windows of other files bring their own picture. brush = the tools above, for them.
    const OWN = new Set(), brush = { get c() { return c; }, get L() { return L; }, get T() { return T; }, get t() { return still ? 9 : T - t0; }, get S() { return S; }, get still() { return still; }, get light() { return light; }, art, sheet, seg, out, inOut, line, round, glow, star, dust, stand, fill, BOX };
    function add(name, files, needs, draw) { Object.assign(FILES, files); NEEDS[name] = needs; SCENES[name] = draw; OWN.add(name); }

    /* ── called by the game ── */
    function mount(next) { // next = 'character' | 'characterDetail' | 'growth' | … | ''
        const modal = $('modal');
        if (!cv) { cv = document.createElement('canvas'); cv.id = 'dreamWindowArt'; cv.setAttribute('aria-hidden', 'true'); modal.prepend(cv); c = cv.getContext('2d'); }
        if (next !== kind) { ready = false; t0 = T; }
        kind = next; dirty = true; L = layout();
        if (!next) key = back = redraw = null;
        modal.style.setProperty('--k', L.k); modal.style.setProperty('--sx', L.SX * L.k + 'px'); modal.classList.toggle('ph', L.F);
        if (next) paint(0);
    }
    function paint(dt) {
        const w = Math.round(L.W * scale * dpr()), h = Math.round(L.H * scale * dpr());
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        c.setTransform(w / L.W, 0, 0, h / L.H, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
        const go = loaded(NEEDS[kind](S.h));
        if (!go) { fill('#0b1730'); return; }
        if (!ready) { ready = true; cast += T - t0; t0 = T; }
        SCENES[kind](dt);
        const u = T - t0; if (u < .28 && !still && !OWN.has(kind)) fill(`rgba(6,12,30,${1 - u / .28})`); // one breath between two windows
        dirty = false;
    }
    let light = false; const dpr = () => light ? Math.min(1.5, devicePixelRatio || 1) : Math.min(2, devicePixelRatio || 1);
    function update(dt, now) {
        if (now.mode !== 'modal' && now.mode !== 'ending' || !kind || document.hidden) return;
        still = now.still; light = now.lite;
        const was = L, next = layout();
        if (Math.abs(was.W - next.W) + Math.abs(was.H - next.H) + Math.abs(was.k - next.k) + Math.abs(was.SX - next.SX) > .01) { if (redraw) redraw(); else mount(kind); }
        const to = S.h === 'popo' ? 1 : 0; side = still || Math.abs(side - to) < .012 ? to : side + (to - side) * (1 - Math.exp(-dt * 6));
        if (still) { T = 1.2; if (dirty || !ready) paint(0); return; }
        T += dt; skip += dt;
        if (light && skip < 1 / 31) return; // 30 pictures a second is enough on a phone
        paint(skip); skip = 0;
    }
    // Words and buttons. show() is the one way a full window is opened or drawn again.
    function show(api, next, title, html, o) {
        const shut = $('modal').matches('.hidden,.closing'), fresh = next !== kind || shut || o.fresh, was = document.activeElement, box = $('modalContent');
        const mark = !fresh && box.contains(was) ? was.id ? '#' + was.id : [...was.attributes].filter(a => /^data-/.test(a.name)).map(a => `[${a.name}="${a.value}"]`)[0] : '', roll = box.querySelector('.tray')?.scrollLeft || 0, down = ['.its', '.opts'].map(q => box.querySelector(q)?.scrollTop || 0);
        if (shut) kind = '';
        if (next !== kind) side = o.scene.h === 'popo' ? 1 : 0;
        S = o.scene; key = o.key || null; back = o.back || null; redraw = o.redraw;
        api.openModal(next, title, `<div class="dw${fresh ? ' in' : ''}${L.F ? ' ph' : ''}${L.F && L.W < 720 ? ' slim' : ''}" style="width:${L.W}px;height:${L.H}px;--sx:${L.SX}px">${html}</div>`);
        if (box.querySelector('.tray')) box.querySelector('.tray').scrollLeft = roll;
        if (!fresh) ['.its', '.opts'].forEach((q, i) => { const e = box.querySelector(q); if (e) e.scrollTop = down[i]; });
        const to = box.querySelector(o.focus || mark || 'x-none'); (to?.disabled ? null : to)?.focus({ preventScroll: true });
    }
    return {
        mount, update, show, ring, add, brush,
        // The numbers a window needs before it writes its words.
        size: () => L = layout(),
        play: (wait = 0) => { cast = T + wait; dirty = true; },
        key: e => !!key?.(e),
        back: () => !!back?.(), // a page inside a window closes first
        covers: () => !!kind && kind !== 'pause' && !$('modal').classList.contains('closing'), // rest is drawn over the world itself
        init(list) { images = list; for (const k of Object.keys(IMG)) delete IMG[k]; },
        warm: next => { loaded(NEEDS[next](S.h)); },
        inspect: () => ({ kind, ready, ...S, layout: L })
    };
})();
/* Small pieces the three windows share. */
window.DREAM_WINDOW_UI = (() => {
    const G = { moon: '<path d="M19 14.500A8 8 0 1 1 10 4.500a6.300 6.300 0 0 0 9 10z"/>', wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>', arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>', check: '<path d="m5 12.500 4.500 4.500L19 7"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', star: '<path d="m12 3 2.6 6 6.4.6-4.9 4.2 1.5 6.3-5.6-3.4-5.6 3.4 1.5-6.3L3 9.600 9.400 9z"/>', plus: '<path d="M12 6v12M6 12h12"/>', turn: '<path d="M4 9h13l-3.500-3.500M20 15H7l3.500 3.500"/>', book: '<path d="M12 6c-2-1.800-5-2-8-1.500V19c3-.500 6-.300 8 1.500 2-1.800 5-2 8-1.500V4.500C17 4 14 4.200 12 6zM12 6v14.500"/>', play: '<path d="M7 4.500v15l12-7.500z"/>', sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>', keys: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M8 14.500h8"/>', film: '<rect x="4" y="5" width="16" height="14" rx="1.500"/><path d="M8 5v14M16 5v14M4 9.500h4M4 14.500h4M16 9.500h4M16 14.500h4"/>', home: '<path d="M4 11.500 12 5l8 6.500M6.500 10v9.500h11V10"/>', door: '<path d="M6 20.500v-17h9v17zM15 6h3.500v14.500M12 12h.01M3.500 20.500h17"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="1.500"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
        foot: '<path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0C18.500 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.200"/>', map: '<path d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20zM9 4v13.500M15 6.500V20"/>', sea: '<path d="M3 8c3-2.500 6-2.500 9 0s6 2.500 9 0M3 13c3-2.500 6-2.500 9 0s6 2.500 9 0M3 18c3-2.500 6-2.500 9 0s6 2.500 9 0"/>', heart: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>' };
    const icon = k => `<svg class="g" viewBox="0 0 24 24" aria-hidden="true">${G[k]}</svg>`;
    // at({left: 10, i: 2}) → style="left:10px;--i:2". i = turn in the entrance.
    const at = o => ` style="${Object.entries(o).map(([k, v]) => k === 'i' ? '--i:' + v : k + ':' + (typeof v === 'number' ? v + 'px' : v)).join(';')}"`;
    const pill = (attrs, text, o = {}) => `<button type="button" class="pill press" ${attrs}${o.on != null ? ` aria-pressed="${!!o.on}"` : ''}${o.off ? ' disabled' : ''}${o.label ? ` aria-label="${o.label}"` : ''}><span>${text}</span></button>`;
    return { icon, at, pill };
})();
