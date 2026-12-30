'use strict';
/* The first story, drawn in the game: out of the light → the lighthouse goes dim → down on the night beach. 8 seconds.
   The narrator's first line lies over it, spoken and written; the picture keeps to the words, and the clock follows the voice.
   Takes the place of opening-player.js: same name, same calls. Only pictures the game already has.
   Everything moves on the one timetable TL, in seconds. The frame is 900 high (520 on a phone), the same as title-scene.js. */
window.createDreamOpening = function ({ mount, settings, setSound, hero, music, cue = () => {}, onOpen, onClose, hasSavedGame = () => false }) {
    const KEY = 'dreamy-nights-opening-complete-v3', TAU = Math.PI * 2, D = Math.PI / 180;
    // Spoken: "잠든 … 잠의 바다." .25–3.25 · "오늘은 처음으로," 4.25–5.30 · "포근등대의 불빛이 약해졌습니다." 5.65–7.90
    const TL = { fly: [.10, 1.05], line1: [.25, 4.00], dim: 4.50, dark: 5.17, drop: { popo: 5.30, ari: 5.44 }, line2: [4.20, 7.95], tilt: [5.86, 6.38], popo: 6.70, ari: 6.88, stand: 7.18, turn: 7.38, spark: 7.62, out: [7.90, 8.00], end: 8.00 };
    const VOICE = 'intro-0-narrator'; let LINES = ['', ''];
    const PAGES = [ // without movement: three pictures, turned by hand
        { t: 1.9, wide: true, title: '잠든 마음에도, 돌아갈 빛이 있어요', line: 0 },
        { t: 5.29, title: '작은 꿈 지킴이의 첫 순찰', line: 1 },
        { t: 7.88, title: '이제, 당신의 이야기가 시작돼요', text: '항구에서 만나는 이웃의 이야기를 듣고 작은 걱정들을 정화해 주세요. 함께할 꿈 지킴이를 고르고, 첫 번째 밤으로 떠나요.' }];
    const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, seg = (t, a) => clamp((t - a[0]) / (a[1] - a[0])), lerp = (a, b, k) => a + (b - a) * k;
    const out = x => 1 - (1 - x) ** 3, io = x => x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2, rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    const make = (w, h, draw) => { const k = document.createElement('canvas'); k.width = Math.ceil(w); k.height = Math.ceil(h); draw(k.getContext('2d'), k); return k; };

    // The small sounds: they leave the light, the lamp fails, they land, the star wakes. Names and loudness are in dream-sounds.js.
    const CUES = [[TL.fly[0], 'openFlyPopo'], [TL.fly[0] + .12, 'openFlyAri'], [TL.dark - .12, 'openDark'], [TL.popo, 'openLandPopo'], [TL.ari, 'openLandAri'], [TL.spark, 'openStar']];

    let then = null, seen = false, active = false, required = false, held = false, blocked = false, page = -1, T = 0, last = 0, before = null, fired = {}, bits = [], shake = 0;
    try { seen = localStorage.getItem(KEY) === 'complete'; } catch {}
    const still = () => settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;

    const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
    const root = document.createElement('section');
    root.className = 'dream-opening hidden';
    for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-label', '첫 번째 밤의 시작 · 인트로']]) root.setAttribute(k, v);
    root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="op"><div class="shade"></div><p class="cap" aria-live="polite"></p>
        <div class="page" hidden><h2></h2><p></p></div>
        <div class="ctl"><button type="button" class="ic snd">${icon('<path d="M4 9v6h4l5 4V5L8 9Z"/><path class="on" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="no" d="m17 9 5 6m0-6-5 6"/>')}</button><button type="button" class="ic hold">${icon('<path class="on" d="M9 6v12M15 6v12"/><path class="no" d="m9 6 9 6-9 6Z"/>')}</button><button type="button" class="pics" aria-label="그림으로 이야기 보기">${icon('<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="m4 17 5-5 4 4 3-3 4 4"/>')}<span>그림으로 이야기 보기</span></button><button type="button" class="skip"><span>건너뛰기</span>${icon('<path d="m6 6 7 6-7 6M13 6l7 6-7 6"/>')}</button></div>
        <button type="button" class="next" hidden><span></span></button></div>`;
    mount.append(root);
    const q = s => root.querySelector(s), canvas = q('canvas'), c = canvas.getContext('2d'), cap = q('.cap'), skip = q('.skip'), snd = q('.snd'), hold = q('.hold'), pics = q('.pics'), next = q('.next'), sheet = q('.page');

    /* ── pictures, and what is made from them once ── */
    const FILES = { sea: 'entry-dream-sea.webp', sky: 'scene/beach-sky.webp', land: 'scene/beach-land.webp', ariM: 'ariMotionV443.webp', popoM: 'popoMotionV422.webp', ari: 'ariIdleV443.webp', popo: 'heroPopoSpriteV416.webp', ariW: 'ariWeaponsV416.webp', popoW: 'popoWeaponsV416.webp' };
    const I = {}, N = {}; let loading = null, ready = false;
    const dyed = (im, mul, dye, k, s = 1) => make(im.width * s, im.height * s, (g, e) => {
        const plain = () => g.drawImage(im, 0, 0, e.width, e.height), over = (mode, color, a) => { g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, 0, e.width, e.height); g.globalAlpha = 1; };
        plain(); over('color', dye, k); over('multiply', mul, 1); g.globalCompositeOperation = 'destination-in'; plain(); g.globalCompositeOperation = 'source-over';
    });
    // The lighthouse and its island, cut from the sea picture (points in that picture) to stand far off the beach.
    const ISLE = '878,130 884,156 905,175 918,198 916,232 928,250 926,278 916,290 924,370 938,410 970,412 1000,440 1005,470 1022,490 1018,540 1012,612 940,622 810,622 680,612 630,596 612,560 650,516 640,486 650,450 685,434 720,450 742,454 765,440 740,410 750,382 795,370 830,390 840,320 844,285 830,270 830,240 848,230 842,196 860,170 872,156'.split(' ').map(p => p.split(',').map(Number));
    function load() {
        return loading ||= Promise.all(Object.entries(FILES).map(([k, f]) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(I[k] = im); im.onerror = no; im.src = 'assets/' + f; }))).then(() => {
            N.sea = dyed(I.sea, '#46579f', '#1a2c6e', .62, .8);
            { // the beam in the painting goes out with the lamp
                const g = N.sea.getContext('2d'); g.scale(.8, .8);
                for (const mode of ['color', 'source-over']) for (const [x, y, rx, ry, a] of [[1000, 262, 200, 74, .96], [1170, 290, 240, 80, .88], [876, 214, 74, 60, .62]]) { g.globalCompositeOperation = mode; g.save(); g.translate(x, y); g.rotate(x > 900 ? .12 : 0); g.scale(rx, ry); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(17,27,92,${a})`); d.addColorStop(.6, `rgba(17,27,92,${a * .7})`); d.addColorStop(1, 'rgba(17,27,92,0)'); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); }
                g.globalCompositeOperation = 'source-over';
            }
            N.sky = dyed(I.sky, '#4a55a0', '#2a3488', .5, .6);
            N.land = dyed(I.land, '#5d6ab2', '#26398a', .34, .9);
            N.isle = make(420, 500, g => { g.translate(-606, -126); g.beginPath(); ISLE.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.clip(); g.drawImage(N.sea, 0, 0, 1671, 941); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(46,62,130,.38)'; g.fillRect(600, 120, 440, 520); });
            N.bank = make(1600, 640, (g, e) => { // the evening clouds of the beach, gathered into one bank and turned to night: the camera drops through it
                const puff = (sx, sy, sw, sh, x, y, w, flip) => { const h = w * sh / sw, one = make(w, h, q => { if (flip) { q.translate(w, 0); q.scale(-1, 1); } q.drawImage(I.sky, sx, sy, sw, sh, 0, 0, w, h); q.globalCompositeOperation = 'destination-in'; q.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2); const d = q.createRadialGradient(0, 0, .45, 0, 0, 1); d.addColorStop(0, '#000'); d.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = d; q.fillRect(-1, -1, 2, 2); }); g.drawImage(one, x, y); };
                { const d = g.createLinearGradient(0, 70, 0, 570); for (const [at, a] of [[0, 0], [.34, 1], [.68, 1], [1, 0]]) d.addColorStop(at, `rgba(168,147,184,${a})`); g.fillStyle = d; g.fillRect(0, 70, 1600, 500); }
                for (const p of [[1180, 20, 560, 270, -120, 40, 760], [90, 0, 480, 300, 480, 10, 700, 1], [1180, 20, 560, 270, 960, 60, 780, 1], [90, 0, 480, 300, -200, 250, 640], [1180, 20, 560, 270, 300, 290, 720], [90, 0, 480, 300, 860, 240, 640], [820, 180, 230, 110, 1250, 330, 420]]) puff(...p);
                const twin = make(1600, 640, q => q.drawImage(e, 0, 0)); g.globalCompositeOperation = 'multiply'; for (let i = 0; i < 3; i++) g.drawImage(twin, 0, 0); // deeper folds
                for (const [mode, color, a] of [['color', '#4a58ac', .72], ['multiply', '#7f8cd0', 1]]) { g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, 0, 1600, 640); } g.globalAlpha = 1;
                g.globalCompositeOperation = 'destination-in'; const d = g.createLinearGradient(0, 0, 0, 640); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(.22, '#000'); d.addColorStop(.76, '#000'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 1600, 640);
            });
            N.edge = make(256, 144, g => { const d = g.createRadialGradient(118, 84, 40, 118, 84, 168); d.addColorStop(0, 'rgba(6,10,40,0)'); d.addColorStop(1, 'rgba(6,10,40,.72)'); g.fillStyle = d; g.fillRect(0, 0, 256, 144); });
            for (const k of ['ari', 'popo']) for (const s of [k, k + 'M']) N[s] = dyed(I[s], '#a9b4ec', '#2c3f92', .2, .5);
            ready = true;
        });
    }

    /* ── small lights ── */
    const halos = {}, halo = rgb => halos[rgb] ||= make(128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, `rgba(${rgb},1)`); d.addColorStop(.32, `rgba(${rgb},.4)`); d.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = d; g.fillRect(0, 0, 128, 128); });
    const glow = (x, y, r, rgb, a, ry = r) => { if (a < .01) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a); c.drawImage(halo(rgb), x - r, y - ry, r * 2, ry * 2); c.restore(); };
    const ember = (x, y, r, a) => { c.save(); c.globalAlpha = Math.min(1, a); for (const [z, rgb] of [[1, '255,140,66'], [.42, '255,214,140']]) c.drawImage(halo(rgb), x - r * z, y - r * z, r * z * 2, r * z * 2); c.restore(); };
    const star = (x, y, r, rot, rgb, a) => { if (a < .02 || r < .3) return; c.fillStyle = `rgba(${rgb},${Math.min(1, a).toFixed(3)})`; c.beginPath(); for (let k = 0; k < 8; k++) { const z = k % 2 ? r * .3 : r, u = rot + k * Math.PI / 4; c[k ? 'lineTo' : 'moveTo'](x + Math.cos(u) * z, y + Math.sin(u) * z); } c.closePath(); c.fill(); };
    const GOLD = '255,226,140', MINT = '150,244,222', WHITE = '255,250,226';
    function ray(x, y, ang, len, w, a) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.rotate(ang); for (let i = 0; i < 9; i++) { const ww = w * (1 - i * .105), d = c.createLinearGradient(0, 0, len, 0); d.addColorStop(0, `rgba(255,226,140,${a})`); d.addColorStop(.4, `rgba(255,206,120,${a * .4})`); d.addColorStop(1, 'rgba(255,226,150,0)'); c.fillStyle = d; c.beginPath(); c.moveTo(0, -4); c.lineTo(len, -ww); c.lineTo(len, ww); c.lineTo(0, 4); c.fill(); } c.restore(); }

    /* ── the frame and the camera over a picture ── */
    let W = 1600, H = 900, M = false, m = 1, S = 1;
    function fit() {
        const st = mount, sw = st.offsetWidth, sh = st.offsetHeight, L = window.DREAM_WINDOWS?.size?.(); if (!sw || !sh) return;
        M = L ? L.F : st.dataset.layout !== 'desktop' && sh < 620; H = M ? 520 : 900; m = M ? .578 : 1; W = H * sw / sh; if (W < H * 1.25) { W = H * 1.25; }
        root.classList.toggle('ph', M);
        const shown = canvas.getBoundingClientRect().width || sw, dpr = Math.min(M ? 1.5 : 2, devicePixelRatio || 1), w = Math.round(Math.min(2200, shown * dpr));
        const h = Math.round(w * sh / sw); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        S = canvas.width / W;
    }
    // [x, y] of the picture at the middle of the frame, z times the size that just covers it
    function view(im, x, y, z, w0 = im.width, h0 = im.height) {
        const k = Math.max(W / w0, H / h0) * z, ox = Math.min(0, Math.max(W - w0 * k, W / 2 - x * k)), oy = Math.min(0, Math.max(H - h0 * k, H / 2 - y * k));
        return { k, ox, oy, at: (px, py) => [ox + px * k, oy + py * k], draw: (pic, dy = 0) => c.drawImage(pic, ox, oy + dy, w0 * k, h0 * k) };
    }

    // How bright the lamp is: two failing blinks, then an ember that breathes.
    const BLINK = [[0, 1], [.13, .34], [.27, .92], [.45, .22], [.57, .6], [.87, .1]];
    const lamp = t => { const d = t - TL.dim; if (d < 0) return 1; for (let i = 1; i < BLINK.length; i++) if (d < BLINK[i][0]) return lerp(BLINK[i - 1][1], BLINK[i][1], (d - BLINK[i - 1][0]) / (BLINK[i][0] - BLINK[i - 1][0])); return .1 + .035 * Math.sin((d - .87) * 2.6); };

    /* ── one: over the sea ── */
    const cam = t => { // close on the lamp → back and along the light → slowly home to the lamp that is failing
        const a = out(clamp(t / 1.5)), b = clamp((t - .8) / 4), e = io(clamp((t - TL.dark + .3) / 1));
        const x = lerp(lerp(lerp(884, 1010, a), 1075, b), 985, e), y = lerp(lerp(lerp(226, 322, a), 330, b), 330, e), z = lerp(lerp(2.9, 1.78, a) - .16 * b, 1.36, e); return [x, y, z];
    };
    const spot = k => k === 'popo' ? { x: W * (M ? .70 : .685), y: H * .585, s: (M ? .355 : .60), r: 5, from: TL.fly[0] } : { x: W * (M ? .44 : .45), y: H * (M ? .42 : .37), s: (M ? .26 : .44), r: -3, from: TL.fly[0] + .12 };
    function place(k, t, L) { // where a keeper is while flying
        const p = spot(k), u = clamp((t - p.from) / .92), e = out(u), bx = L[0] + (p.x - L[0]) * .3, by = k === 'ari' ? L[1] - 150 * m : L[1] + 190 * m, q = 1 - e;
        const o = { x: q * q * L[0] + 2 * q * e * bx + e * e * p.x, y: q * q * L[1] + 2 * q * e * by + e * e * p.y, s: p.s * (.05 + .95 * e ** 1.4), r: p.r + (k === 'ari' ? -46 : 40) * (1 - e), a: clamp((u - .05) / .17), u };
        const w = clamp((t - p.from - .8) / 1.2); o.x += w * (t - p.from) * 9 * m; o.y += Math.sin(t * 2.2 + (k === 'ari' ? 1.9 : 0)) * 11 * m * w; o.r += Math.sin(t * 1.7 + (k === 'ari' ? 0 : 2)) * 1.4 * w;
        return o;
    }
    function flyer(k, o, t) { if (!o.a || !hero()) return; c.save(); c.translate(o.x, 0); c.scale(-1, 1); c.translate(-o.x, 0); hero().draw(c, k, o.x, o.y, o.s, -o.r, t * 1.5, o.a); c.restore(); }
    function sea(t, dy, C = cam(t)) {
        const v = view(I.sea, ...C), L = v.at(876, 217); L[1] += dy; const b = lamp(t);
        v.draw(I.sea, dy);
        const wave = clamp((t - TL.dark) / .95), reach = Math.hypot(W, H) * 1.15;
        if (t > TL.dim && wave < 1) { c.globalAlpha = (1 - b) * .5; v.draw(N.sea, dy); c.globalAlpha = 1; }
        if (wave >= 1) v.draw(N.sea, dy);
        else if (wave > 0) for (let i = 0; i < 6; i++) { const r = reach * out(wave) * (1 - i * .075); c.save(); c.beginPath(); c.arc(L[0], L[1], r, 0, TAU); c.clip(); c.globalAlpha = .38; v.draw(N.sea, dy); c.restore(); }
        // stars, and the sea still shining a little
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 46; i++) { const [x, y] = v.at(rnd(i, 1) * 1671, rnd(i, 2) * 190); if (x < 0 || x > W || Math.hypot(x - L[0], y - L[1]) < 90 * m) continue; star(x, y + dy, (1.6 + 3.6 * rnd(i, 3) ** 3) * (M ? .8 : 1.15), 0, WHITE, .35 + .5 * Math.sin(t * (1 + rnd(i, 4) * 2) + i) ** 2); }
        for (let i = 0; i < 40; i++) { const [x, y] = v.at(520 + rnd(i, 5) * 560, 610 + rnd(i, 6) * 190), a = Math.max(0, Math.sin(t * (1.5 + rnd(i, 7) * 2) + i * 2)) ** 2 * (.12 + .5 * b); c.fillStyle = `rgba(255,232,170,${a.toFixed(3)})`; c.beginPath(); c.ellipse(x, y + dy, (8 + 22 * rnd(i, 8)) * m, 1.7, 0, 0, TAU); c.fill(); }
        c.restore();
        const turn = .16 + Math.sin(t * .8 - .7) * .10; ray(L[0], L[1], turn, 1700 * m * 1.2, 250 * m, .15 * Math.max(0, b - .15)); ray(L[0], L[1], turn + Math.PI + .3, 900 * m, 130 * m, .06 * Math.max(0, b - .15));
        glow(L[0], L[1], (150 + 260 * (1 - out(clamp(t / 1.1)))) * m * v.k, '255,232,160', b * .95); glow(L[0], L[1], 40 * m * v.k, '255,255,240', b); if (b < .5) ember(L[0], L[1], 62 * m * v.k, .7 * (1 - b));
        return L;
    }
    function dreams(t) { // "the dreams of the sleeping rise to the islands": small lights leave the sea and climb
        const v = view(I.sea, ...cam(t)), on = clamp((t - .5) / .6) * lamp(t); if (on < .02 || t > TL.dark + .3) return;
        for (let i = 0; i < 34; i++) {
            const u = ((t - .3) * (.17 + .08 * rnd(i, 102)) + rnd(i, 101)) % 1, e = u * u * (3 - 2 * u), to = [[1350, 205], [1090, 340], [760, 300], [1270, 310], [560, 210]][i % 5], [x, y] = v.at(lerp((i % 5 === 2 || i % 5 === 4 ? 420 + 300 * rnd(i, 103) : 760 + 560 * rnd(i, 103)), to[0] + 70 * (rnd(i, 104) - .5), e) + Math.sin(u * 9 + i) * 16, lerp(690, to[1], u)), a = on * Math.sin(Math.PI * Math.min(1, u * 1.04)) ** .7, z = (11 + 12 * rnd(i, 105)) * m * (1.15 - .5 * u);
            glow(x, y, z * 4.2, i % 4 ? '255,214,130' : '255,176,206', a * .75); star(x, y, z * 1.25, .2 * Math.sin(t * 2 + i), i % 4 ? '255,246,214' : '255,226,236', a);
        }
    }
    function flight(t, L) {
        // the light they ride on: dust and long thin threads running backwards
        const on = clamp((t - .35) / .5) * (1 - clamp((t - TL.dark) / .4));
        if (on > 0) { c.save(); c.globalCompositeOperation = 'lighter';
            for (let i = 0; i < (M ? 9 : 14); i++) { const v = .7 + rnd(i, 11) * 1.5, u = (rnd(i, 12) + t * v * .62) % 1, x = W * 1.15 - u * W * 1.45, y = H * (.06 + .74 * rnd(i, 13)) + (u - .5) * 60 * m, len = (90 + 210 * rnd(i, 14)) * v * m, a = on * (.08 + .16 * rnd(i, 15)) * Math.sin(u * Math.PI), d = c.createLinearGradient(x, 0, x + len, 0); d.addColorStop(0, `rgba(255,244,206,${a})`); d.addColorStop(1, 'rgba(255,244,206,0)'); c.fillStyle = d; c.beginPath(); c.moveTo(x, y - 2.6 * m); c.quadraticCurveTo(x + len * .4, y - 1.2, x + len, y - len * .05); c.quadraticCurveTo(x + len * .4, y + 1.2, x, y + 2.6 * m); c.fill(); }
            c.restore(); }
        for (const k of ['ari', 'popo']) { // the road of stars each leaves behind
            const o = place(k, t, L), rgb = k === 'ari' ? GOLD : MINT; if (!o.a) continue; const gone = 1 - clamp((t - TL.drop[k]) / .4);
            c.save();
            for (let i = 0; i < 34; i++) { const age = i * .034 + rnd(i, 20) * .02, was = t - age; if (was < spot(k).from) break; const p = place(k, was, L), f = 1 - i / 34, j = k === 'ari' ? 3 : 7, slide = age * 330 * m * clamp((t - 1) / .4); star(p.x - 60 * p.s - slide + (rnd(i, j) - .5) * 60 * m, p.y + 40 * p.s + (rnd(i, j + 1) - .5) * 110 * m * (.4 + p.s), (4 + 13 * rnd(i, j + 2)) * f * m + 1, i + t * 2, rgb, f * .85 * gone); }
            c.restore(); glow(o.x, o.y, 430 * o.s, k === 'ari' ? '255,196,110' : '120,224,206', .34 * gone); if (o.u < .5) glow(o.x, o.y, 150 * m, '255,240,196', .9 * (1 - o.u * 2));
        }
        for (const k of ['ari', 'popo']) if (t < TL.drop[k]) flyer(k, place(k, t, L), t);
    }

    /* ── two: falling, then the beach ── */
    const BODY = { // boxes and feet in the pictures; u = a size where both are 132 tall
        ari: { sheet: 'ariM', u: .2946, frames: [[458, 547, 278, 343], [832, 551, 284, 415], [1211, 578, 297, 379], 0, [66, 536, 318, 436]], pivots: [[655, 970], [1030, 970], [1400, 970], 0, [262, 970]], hand: [[716, 732], [1098, 751], [1493, 803], 0, [358, 702]], stand: { pivot: [500, 1411], u: 132 / 1245, hand: [494, 946] }, w: { im: 'ariW', px: 350, py: 330, s: .145, r: [52, 34, 60, -46, 40] } },
        popo: { sheet: 'popoM', u: .2785, frames: [[437, 506, 309, 353], [799, 512, 323, 463], [1162, 575, 334, 413], 0, [40, 506, 350, 484]], pivots: [[624, 987], [985, 987], [1370, 987], 0, [262, 987]], hand: [[727, 711], [1105, 765], [1476, 838], 0, [358, 720]], stand: { pivot: [505, 1472], u: 132 / 1345, hand: [598, 944] }, w: { im: 'popoW', px: 330, py: 345, s: .17, r: [48, 30, 66, 148, 40] } } };
    function body(k, pose, x, y, u, { dir = 1, sx = 1, sy = 1, rot = 0, a = 1, lit = 0 } = {}) { // pose 0 tucked · 1 legs down · 2 landed · 3 standing · 4 leaping
        const B = BODY[k], up = pose === 3, z = up ? B.stand.u : B.u, P = up ? B.stand.pivot : B.pivots[pose], hand = up ? B.stand.hand : B.hand[pose], flip = up ? -dir : dir, w = B.w;
        c.save(); c.globalAlpha = a; c.translate(x, y - 66 * u); c.rotate(rot); c.translate(0, 66 * u); c.scale(u * sx * flip, u * sy);
        c.save(); c.translate((hand[0] - P[0]) * z, (hand[1] - P[1]) * z); c.rotate(w.r[pose] * D); c.scale(w.s, w.s); c.drawImage(I[w.im], 0, 0, 512, 512, -w.px, -w.py, 512, 512); c.restore();
        c.scale(z, z); c.translate(-P[0], -P[1]);
        for (const [im, al] of [[N[up ? k : B.sheet], 1], [I[up ? k : B.sheet], lit]]) { if (al < .02) continue; const h = im.width / (up ? 1024 : 1536), f = up ? [0, 0, 1024, 1536] : B.frames[pose]; c.globalAlpha = a * al; c.drawImage(im, f[0] * h, f[1] * h, f[2] * h, f[3] * h, ...f); }
        c.restore();
    }
    const SAND = 624, FEET = { popo: 985, ari: 850 };
    function beach(t, dy) {
        const near = io(clamp((t - 6.2) / 1.8)), w0 = 2171, h0 = 724, k = H / 724 * (M ? 1.28 : 1.30) * (1 + .07 * near), ox = Math.min(0, Math.max(W - w0 * k, W * (M ? .30 : .285) - (742 + 14 * near) * k)), oy = H * (M ? .80 : .82) - SAND * k + dy, at = (x, y) => [ox + x * k, oy + y * k];
        const hy = at(0, 366)[1]; c.fillStyle = '#0d1742'; c.fillRect(0, 0, W, H);
        { const s = k * 1.06; c.drawImage(N.sky, ox - 40 + t * 3, hy - 392 * s + 26, 2171 * s, 392 * s); const g = c.createLinearGradient(0, hy - 392 * s + 25, 0, hy - 200 * s); g.addColorStop(0, '#0d1742'); g.addColorStop(1, 'rgba(13,23,66,0)'); c.fillStyle = g; c.fillRect(0, 0, W, Math.max(0, hy - 200 * s)); }
        c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 70; i++) { const x = rnd(i, 41) * W, y = hy - (40 + rnd(i, 42) * 620) * m; star(x, y, (1.4 + 4 * rnd(i, 43) ** 3) * (M ? .8 : 1.1), 0, WHITE, (.25 + .6 * Math.sin(t * (1 + rnd(i, 44) * 2) + i) ** 2) * clamp((hy - y) / 120)); } c.restore();
        // the lighthouse far off, holding one ember
        const z = M ? .33 : .37, [ix, iy] = at(742, 385), b = lamp(t), lx = ix + (876 - 832) * z * k, ly = iy + (217 - 612) * z * k;
        c.save(); c.beginPath(); c.rect(0, -H, W, hy + H + 14 * k); c.clip(); c.drawImage(N.isle, ix - 226 * z * k, iy - 486 * z * k, 420 * z * k, 500 * z * k); c.restore();
        const breath = .75 + .25 * Math.sin((t - 5) * 2.6); glow(lx, ly, 130 * m, '255,176,96', .4 * breath); ember(lx, ly, 30 * m, .95 * breath);
        c.drawImage(N.land, ox, oy, w0 * k, h0 * k);
        c.save(); c.globalCompositeOperation = 'lighter'; // the ember on the water, and the foam breathing
        for (let i = 0; i < 26; i++) { const far = rnd(i, 51), [x, y] = at(742 + 12 + (rnd(i, 52) - .5) * (16 + 70 * far), 376 + far * 120), a = Math.max(0, Math.sin(t * (1.4 + rnd(i, 53) * 2) + i * 2)) * .42; c.fillStyle = `rgba(255,196,120,${a.toFixed(3)})`; c.beginPath(); c.ellipse(x, y, (5 + 16 * far) * m, 1.6 * (.7 + far), 0, 0, TAU); c.fill(); }
        c.restore();
        const g = c.createLinearGradient(0, hy, 0, H); g.addColorStop(0, 'rgba(10,18,58,0)'); g.addColorStop(1, 'rgba(8,13,44,.5)'); c.fillStyle = g; c.fillRect(0, hy, W, H - hy);
        c.drawImage(N.edge, 0, 0, W, H);
        return { at, k };
    }
    const U = () => (M ? 1.24 : 2.12);
    // The light under them is gone. A breath of hanging in the air, legs loose; then over and down, cape and hair above.
    // Ari dives and rights herself; Popo goes head over heels. x, y = the feet, but they turn about the waist.
    function drift(who, t, gx, gy) {
        const ari = who === 'ari', from = TL.drop[who], p = place(who, from, [0, 0]), f = clamp((t - from) / .17), v = clamp((t - from - .15) / (TL[who] - from - .15)), u0 = p.s * 6.4, u = lerp(u0, U(), io(clamp(v * 1.5)));
        const up = 40 * m * Math.sin(f * Math.PI / 2), y1 = H * (ari ? .50 : M ? .58 : .66), y2 = H * (ari ? .28 : .53), end = gy - 66 * U(), cy = v < .3 ? lerp(p.y - up, y1, (v / .3) ** 1.8) : v < .68 ? lerp(y1, y2, io((v - .3) / .38)) : lerp(y2, end, ((v - .68) / .32) ** 1.7);
        const keys = ari ? [[0, -.16], [.30, 1.25], [.66, 1.05], [.93, 0]] : [[0, -.20], [.30, 1.5], [.62, 4.2], [.92, TAU]]; let rot = keys[keys.length - 1][1];
        for (let i = 1; i < keys.length; i++) if (v < keys[i][0]) { const q = (v - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]); rot = lerp(keys[i - 1][1], keys[i][1], i === 1 ? q * q * (3 - 2 * q) : ari ? io(q) : q); break; }
        const pose = v < .1 ? 1 : ari ? v < .72 ? 4 : 1 : v < .78 ? 0 : 1, pull = v < .1 ? .05 * Math.sin(f * Math.PI) : .07 * Math.sin(Math.min(1, v * 1.2) * Math.PI);
        return { x: lerp(p.x + p.s * 40 * m, gx + (ari ? -70 : 60) * m * Math.sin(v * Math.PI), io(v)), y: cy + 66 * u, u, rot: v ? rot : lerp(p.r * D * .4, -.18, f), pose, sx: 1 - pull, sy: 1 + pull };
    }
    function falling(t, B) {
        for (const who of ['ari', 'popo']) {
            const hit = TL[who], rgb = who === 'ari' ? GOLD : MINT, gx = B ? B.at(FEET[who], SAND)[0] : W * (who === 'ari' ? .62 : .50), gy = H * (M ? .80 : .82) + (who === 'popo' ? 16 * m : 0), u = U();
            if (t < TL.drop[who]) continue;
            const d = t - hit, P = d < 0 ? drift(who, t, gx, gy) : { x: gx, y: gy, u }, { x, y } = P, lit = d < 0 ? lerp(1, .5, clamp((t - TL.drop[who]) / .4)) : Math.max(lerp(.95, .38, clamp(d / .9)), .8 * out(clamp((t - TL.spark) / .2)));
            if (d < .4) { c.save(); // the last light they carry
                for (let i = 1; i < 44; i++) { const s = t - i * .014; if (s < TL.drop[who] + .1) break; if (s > hit) continue; const p = drift(who, s, gx, gy), f = 1 - i / 44, up = (t - s) * 900 * m * (1 - seg(t, [hit - .3, hit])); star(p.x + (rnd(i, 61) - .5) * 60 * m, p.y - 66 * p.u + (rnd(i, 62) - .5) * 60 * m - up, (6 + 15 * rnd(i, 63)) * m * f + 1.5, i, rgb, f * .8 * (1 - clamp(d / .4))); }
                c.restore(); }
            glow(x, y - 62 * P.u, 210 * m * (d > 0 ? 1.5 - .3 * clamp(d) : 1), who === 'ari' ? '255,206,120' : '130,236,214', d < 0 ? .42 : lerp(.62, .26, clamp(d / 1.1)));
            if (d >= 0) { c.save(); c.globalAlpha = .5; c.fillStyle = '#070d30'; c.beginPath(); c.ellipse(x, y + 3 * m, 46 * u, 8 * u, 0, 0, TAU); c.fill(); c.restore(); glow(x, y, 330 * m, who === 'ari' ? '255,206,120' : '130,236,214', lerp(.55, .24, clamp(d / 1.1)), 60 * m); }
            if (d < 0) body(who, P.pose, x, y, P.u, { ...P, lit });
            else if (t < TL.stand + (who === 'ari' ? .1 : 0)) { const k = clamp(d / .1), r = clamp((d - .1) / .22), q = d < .1 ? 1 - .2 * k : .8 + .24 * out(r) - .04 * clamp((d - .32) / .1); body(who, 2, x, y, u, { sx: 2 - q, sy: q, lit }); }
            else { const s0 = TL.stand + (who === 'ari' ? .1 : 0), e = t - s0, turn = TL.turn + (who === 'ari' ? .10 : 0), f = clamp((t - turn) / .16), pop = e < .22 ? 1 + .05 * Math.sin(e / .22 * Math.PI) : 1 + .006 * Math.sin(t * 2.6 + (who === 'ari' ? 1 : 0));
                body(who, 3, x, y, u, { dir: f < .5 ? 1 : -1, sx: (.55 + .45 * Math.abs(1 - f * 2)) / pop, sy: pop, lit }); }
        }
    }
    // The far light is failing, so the small one wakes: Ari's star. First its glow, behind the two; then the glint, over them.
    function spark(t, B, over) {
        const d = t - TL.spark; if (d < 0) return;
        const u = U(), x = B.at(FEET.ari, SAND)[0] - 33 * u, y = H * (M ? .80 : .82) - 62 * u, on = out(clamp(d / .16)), pop = 1 + 1.4 * (1 - out(clamp(d / .4)));
        c.save();
        if (!over) { c.globalAlpha = .62 * on; const r = 230 * m * (.7 + .3 * on); c.drawImage(halo('255,186,84'), x - r, y - r, r * 2, r * 2); c.restore(); return glow(x, y + 62 * u, 420 * m, '255,190,100', .34 * on, 70 * m); }
        star(x, y, 25 * m * pop * on, 0, '255,253,236', 1); star(x, y, 12 * m * pop * on, Math.PI / 4, '255,240,190', .9);
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rnd(i, 91), v = out(clamp(d / .7)) * (54 + 80 * rnd(i, 92)) * m; star(x + Math.cos(a) * v, y + Math.sin(a) * v - d * 18 * m, (6 + 7 * rnd(i, 93)) * m * (1 - clamp(d / .8)), a, GOLD, 1); }
        c.restore();
    }
    function land(who, B) {
        const [x] = B.at(FEET[who], SAND), y = H * (M ? .80 : .82) + (who === 'popo' ? 16 * m : 0), big = who === 'popo'; shake = big ? 1 : .55;
        for (let i = 0; i < (big ? 18 : 12); i++) { const d = i % 2 ? 1 : -1, v = 90 + 330 * rnd(i, 81); bits.push({ x: x + d * 20 * m, y: y - 6 * m, vx: d * v * m, vy: -(20 + 60 * rnd(i, 82)) * m, l: 1, d: .55 + .45 * rnd(i, 83), r: (30 + 34 * rnd(i, 84)) * (big ? 1 : .8) * m, puff: 1 }); }
        for (let i = 0; i < (big ? 34 : 22); i++) { const a = -Math.PI * (.08 + .84 * rnd(i, big ? 71 : 72)), v = (170 + 430 * rnd(i, 73)) * m; bits.push({ x: x + Math.cos(a) * 30 * m, y, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v * .8, l: 1, d: .5 + .5 * rnd(i, 74), r: (2 + 6 * rnd(i, 75)) * m, sand: i % 3 > 0, rgb: i % 3 ? '214,196,190' : big ? MINT : GOLD }); }
    }

    function clouds(t) { // the bank lies over the place where the two pictures meet, and goes by faster than they do
        const s = seg(t, [TL.tilt[0] - .06, TL.tilt[1] + .10]); if (s <= 0 || s >= 1) return;
        const at = lerp(1.62, -.62, s) * H, a = Math.min(1, s * 5, (1 - s) * 4);
        c.save(); c.globalAlpha = a; c.drawImage(N.bank, -W * .06, at - H * .62, W * 1.12, H * 1.24);
        c.globalAlpha = a * .7; c.scale(-1, 1); c.drawImage(N.bank, -W * 1.2, at - H * .02 + (.5 - s) * H * .7, W * 1.4, H * .62); c.restore();
        c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const x = rnd(i, 111) * W, l = (160 + 260 * rnd(i, 112)) * m, y = H * 1.4 - ((s * (2 + rnd(i, 113)) + rnd(i, 114)) % 1.6) * H * 1.2, g = c.createLinearGradient(0, y, 0, y + l); g.addColorStop(0, `rgba(190,206,255,${.22 * a})`); g.addColorStop(1, 'rgba(190,206,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y + l / 2, 2.2 * m, l / 2, 0, 0, TAU); c.fill(); } c.restore();
    }

    /* ── one frame ── */
    function draw(t, wide) {
        fit(); c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#04071a'; c.fillRect(0, 0, W, H);
        const tilt = io(seg(t, TL.tilt)), k = shake ** 2 * 11 * m; let B = null;
        c.save(); if (k > .1) c.translate(Math.sin(t * 95) * k * .5, Math.cos(t * 80) * k);
        if (tilt < 1) { const L = sea(t, -tilt * H, wide && cam(9) || undefined); dreams(wide ? 2.6 : t); if (t < TL.tilt[1] && !wide) flight(t, L); }
        if (tilt > 0) { if (tilt < 1) { c.save(); c.beginPath(); c.rect(-20, H * (1 - tilt), W + 40, H + 20); c.clip(); B = beach(t, (1 - tilt) * H); c.restore(); } else B = beach(t, 0); }
        clouds(t);
        if (B) spark(t, B); falling(t, tilt > .98 ? B : null); if (B) spark(t, B, true);
        for (const b of bits) if (b.puff) { c.save(); c.globalAlpha = .62 * Math.min(1, b.l * 1.5); const r = b.r * (1.7 - b.l * .9); c.drawImage(halo('196,184,214'), b.x - r, b.y - r * .72, r * 2, r * 1.44); c.restore(); }
            else if (b.sand) { c.fillStyle = `rgba(${b.rgb},${clamp(b.l * 1.4) * .8})`; c.beginPath(); c.ellipse(b.x, b.y, b.r, b.r * .7, 0, 0, TAU); c.fill(); } else star(b.x, b.y, b.r * 1.7, b.l * 5, b.rgb, clamp(b.l * 1.6));
        c.restore();
        const gone = seg(t, TL.out); if (gone) { c.fillStyle = `rgba(4,7,26,${gone})`; c.fillRect(0, 0, W, H); }
        const n = t >= TL.line2[0] ? 1 : 0, a = Math.min(clamp((t - [TL.line1, TL.line2][n][0]) / .3), clamp(([TL.line1, TL.line2][n][1] - t) / .25));
        if (page < 0) { if (cap.textContent !== LINES[n] && a > 0) cap.textContent = LINES[n]; cap.style.opacity = a; }
    }
    function step(dt) {
        T += dt; shake = Math.max(0, shake - dt / .3);
        for (const who of ['popo', 'ari']) if (T >= TL[who] && !fired[who]) { fired[who] = 1; fit(); land(who, beach(T, 0)); }
        if (!held) for (const [t, name] of CUES) if (T >= t && !fired[name]) { fired[name] = 1; cue(name); }
        for (const b of bits) { b.vx *= .05 ** dt; b.vy += (b.puff ? 30 : 900) * m * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt / b.d; } bits = bits.filter(b => b.l > 0);
    }
    function frame(now) {
        if (!active) return; requestAnimationFrame(frame);
        const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now;
        if (!ready || page >= 0) return;
        if (held || blocked || document.hidden) { for (const a of [sound, voice]) if (a && !a.paused) a.pause(); return; }
        for (const [a, until] of [[sound, 5], [voice, 7.8]]) if (a?.paused && !a.ended && T < until && (a !== voice || speaks())) a.play().catch(() => {});
        const off = voice && !voice.paused && !voice.ended && voice.currentTime > 0 ? voice.currentTime - T : 0; // the clock leans toward the voice, never jumps
        step(Math.abs(off) < 1.5 ? clamp(dt + Math.max(-dt * .5, Math.min(.03, off * .15))) : dt); draw(T); if (T >= TL.end) close(true);
    }

    /* ── sound, buttons, pages ── */
    let sound = null, voice = null;
    const line = () => window.DREAM_VOICE_OVERRIDES?.[VOICE], speaks = () => settings.voice !== false;
    function hush(a) { if (!a || a.paused) return; const v = a.volume, t0 = performance.now(), down = () => { if (active) return; const k = 1 - (performance.now() - t0) / 150; if (k <= 0) { a.pause(); return; } a.volume = v * k; setTimeout(down, 16); }; down(); }
    function syncSound() {
        if (sound) { sound.muted = !settings.sound; sound.volume = Math.min(1, Math.max(0, settings.volume * 2 * (settings.musicVolume ?? .55) * (voice && speaks() ? window.DREAM_SOUNDS?.musicDuck ?? .4 : 1))); }
        if (voice) { voice.muted = !settings.sound; voice.volume = Math.min(1, settings.volume * (window.DREAM_SOUNDS?.voice ?? 1.8) * (settings.voiceVolume ?? 1) * (line().gain || 1)); }
        snd.setAttribute('aria-pressed', String(!!settings.sound)); snd.setAttribute('aria-label', settings.sound ? '소리 끄기' : '소리 켜기');
    }
    const tell = () => { hold.setAttribute('aria-pressed', String(!held)); hold.setAttribute('aria-label', held ? '계속 보기' : '잠시 멈추기'); };
    function turn(n) {
        page = n; const p = PAGES[n]; root.classList.add('is-page'); sound?.pause(); voice?.pause(); if (voice && speaks() && p.line >= 0) { if (!p.line) voice.currentTime = 0; else if (Math.abs(voice.currentTime - 4) > .3) voice.currentTime = 4.2; voice.play().catch(() => {}); } cap.textContent = ''; sheet.hidden = next.hidden = false; pics.hidden = hold.hidden = true;
        sheet.querySelector('h2').textContent = p.title; sheet.querySelector('p').textContent = p.text || LINES[p.line]; next.firstChild.textContent = n < 2 ? '다음 이야기' : '첫 순찰 준비하기';
        bits = []; shake = 0; if (ready) draw(p.t, p.wide); next.focus({ preventScroll: true });
    }
    function open(after) { // after = where to go when this is the once-only showing before a new patrol
        if (active) return false;
        then = typeof after === 'function' ? after : null; active = true; required = !canStart(); LINES = (window.DREAM_VOICE_SCRIPTS?.[VOICE] || '\n').split('\n'); held = false; T = 0; page = -1; fired = {}; bits = []; shake = 0; before = document.activeElement;
        root.classList.remove('hidden', 'is-page'); sheet.hidden = next.hidden = true; pics.hidden = hold.hidden = false; cap.textContent = ''; tell();
        window.DREAM_SOUND_POLICY?.respectDeviceMute(); prime(true); syncSound(); onOpen();
        // If a picture is missing the story is not held up: the patrol goes on.
        load().then(() => { if (!active) return; last = performance.now(); if (still()) turn(0); else if (page >= 0) turn(page); }, () => close(true));
        last = performance.now(); requestAnimationFrame(frame); skip.focus({ preventScroll: true });
        return true;
    }
    // Called inside the press itself, so the music may play once the light has cleared.
    function prime(now) {
        load().catch(() => {});
        if (music && !sound) { sound = new Audio(music); sound.preload = 'auto'; }
        if (line() && !voice) { voice = new Audio(line().file); voice.preload = 'auto'; voice.ontimeupdate = () => { if (page === 0 ? voice.currentTime > 3.9 : page === 1 && voice.currentTime < 3.6) voice.pause(); }; /* a server that cannot seek stays silent rather than saying the wrong line */ }
        for (const a of [sound, voice]) {
            if (!a) continue; if (now === true) { a.currentTime = 0; continue; }
            a.muted = true; a.play().then(() => { if (!active) a.pause(); }, () => {});
        }
    }
    function close(mark = false) {
        if (!active) return false;
        active = false; hush(sound); hush(voice); if (mark) { seen = true; try { localStorage.setItem(KEY, 'complete'); } catch {} }
        root.classList.add('hidden'); for (const k in N) { N[k].width = 0; delete N[k]; } for (const k in I) delete I[k]; ready = false; loading = null; // the big pictures are let go
        onClose(mark && required, then);
        if (before?.isConnected && !before.closest('.hidden') && !required) before.focus({ preventScroll: true });
    }
    function canStart() { return seen || hasSavedGame(); }
    skip.onclick = () => close(true);
    hold.onclick = () => { held = !held; tell(); };
    pics.onclick = () => turn(0);
    next.onclick = () => page < 2 ? turn(page + 1) : close(true);
    snd.onclick = () => { setSound ? setSound(!settings.sound) : settings.sound = !settings.sound; window.DREAM_SOUND_POLICY?.respectDeviceMute(); syncSound(); };
    addEventListener('resize', () => { if (active && page >= 0 && ready) requestAnimationFrame(() => draw(PAGES[page].t, PAGES[page].wide)); });
    root.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.code === 'Escape') { e.preventDefault(); close(true); }
        if (e.code === 'Tab') { const all = [...root.querySelectorAll('button')].filter(b => !b.hidden), a = all[0], z = all[all.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    // For tests and for the sample page: show one moment.
    function seek(t) { held = true; T = 0; fired = {}; bits = []; shake = 0; while (T < t - 1e-6) step(Math.min(1 / 60, t - T)); draw(T); tell(); for (const a of [sound, voice]) if (a) { a.pause(); a.currentTime = T; } }
    return { canStart, syncSound, setOrientationBlocked(v) { blocked = v; }, open, prime, close, seek, load, inspect: () => ({ active, seen, required, storyIndex: page, time: T, held, ready }) };
};
