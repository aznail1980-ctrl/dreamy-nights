'use strict';
/* 새 배경·바닥·빛. 표(scene-art.js)가 있는 지역에서만 쓰인다: r.scene 이 있으면 remaster-renderer.js 의
   draw·terrain 이 아래 네 함수를 부른다 — sceneBack(하늘~중간 물건) · sceneGround(발판·바닥·사다리)
   · sceneWater(앞 물결) · sceneFront(빛가루·앞쪽 흐린 물건·지역 색). 자리 값은 모두 지도에서 읽는다.
   한 번 그려 두고 다시 쓰는 그림은 once(이름) · bake(원본 그림) 두 곳에만 있다. */
(() => {
    const R = window.DreamRenderer.prototype, G = 651, TAU = Math.PI * 2;
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
    const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    let place, made = {}, baked = new Map(); // baked = pictures made from another picture, by that picture
    const make = (w, h, draw) => { const k = document.createElement('canvas'); k.width = Math.max(1, Math.ceil(w)); k.height = Math.max(1, Math.ceil(h)); draw(k.getContext('2d'), k); return k; };
    const once = (id, w, h, draw) => made[id] || (made[id] = make(w, h, draw));
    const fade = (g, x0, y0, x1, y1, ...stops) => { const d = g.createLinearGradient(x0, y0, x1, y1); for (const [at, color] of stops) d.addColorStop(at, color); return d; };

    // What was baked for one region is thrown away in the next: every pose is lit in that region's own colours.
    window.dreamScene = (id, images) => {
        if (place !== id) {
            for (const all of [made, ...baked.values()]) for (const k of Object.values(all)) k.width = 0;
            place = id; made = {}; baked = new Map();
        }
        return images['scene/beam'] && window.DREAM_SCENES[id] || null;
    };
    // Safari has no blur on a canvas: there a picture is softened by drawing it small and stretching it back.
    let blurs;
    const canBlur = () => blurs ??= (() => { let at; make(9, 9, g => { g.filter = 'blur(2px)'; g.fillRect(4, 4, 1, 1); at = g.getImageData(2, 4, 1, 1).data[3]; }); return at > 0; })();
    function soft(g, px, draw) {
        if (canBlur()) { g.filter = `blur(${px}px)`; draw(g); g.filter = 'none'; return; }
        const k = Math.max(1, px), { width: w, height: h } = g.canvas;
        g.drawImage(make(w / k, h / k, q => { q.scale(1 / k, 1 / k); draw(q); }), 0, 0, w, h);
    }

    // One piece by its name in the table. tint = 'multiply|dye|strength', baked once.
    const tinted = (im, tint, b = [0, 0, im.width, im.height]) => tint ? bake(im, b, tint, () => dyed(im, tint, b)) : im;
    function dyed(im, tint, b = [0, 0, im.width, im.height]) {
        return make(b[2], b[3], (g, k) => {
            const [mul, dye, strength] = tint.split('|'), plain = () => g.drawImage(im, ...b, 0, 0, b[2], b[3]);
            plain();
            if (dye) { g.globalCompositeOperation = 'color'; g.globalAlpha = +strength; g.fillStyle = dye; g.fillRect(0, 0, k.width, k.height); g.globalAlpha = 1; }
            g.globalCompositeOperation = 'multiply'; g.fillStyle = mul; g.fillRect(0, 0, k.width, k.height); g.globalCompositeOperation = 'destination-in'; plain();
        });
    }
    const piece = (R, name, tint) => { // 'k-<kit><n>' is one of the second night's own objects, cut from its sheet
        const [, kit, n] = /^k-([a-z]+)(\d)$/.exec(name) || [], sheet = kit && window.DREAM_W2_ROUTE_ART[kit]; if (sheet) return tinted(R.images[sheet.key], tint || '#fff', sheet.frames[n]);
        return tinted(R.images['scene/' + (window.DREAM_SCENE_PIECES[name] || name)], tint);
    };
    const bake = (im, b, id, draw) => { let all = baked.get(im); if (!all) baked.set(im, all = {}); return all[id + b] || (all[id + b] = draw()); };

    // ---- small pieces, baked once
    const blob = color => once('g' + color, 128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, color); d.addColorStop(.3, color + '88'); d.addColorStop(1, color + '00'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); });
    const spark = () => once('spark', 64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,246,1)'); d.addColorStop(.18, 'rgba(255,247,214,.8)'); d.addColorStop(1, 'rgba(255,236,180,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
    const shadow = () => once('shadow', 128, 64, g => { g.scale(1, .5); const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(38,26,62,.9)'); d.addColorStop(.45, 'rgba(38,26,62,.55)'); d.addColorStop(1, 'rgba(38,26,62,0)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); });
    const shade = () => once('shade', 256, 96, g => {
        g.fillStyle = fade(g, 0, 0, 0, 96, [0, 'rgba(48,38,92,.62)'], [1, 'rgba(48,38,92,0)']); g.fillRect(0, 0, 256, 96);
        g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade(g, 0, 0, 256, 0, [0, 'rgba(0,0,0,0)'], [.12, '#000'], [.88, '#000'], [1, 'rgba(0,0,0,0)']); g.fillRect(0, 0, 256, 96);
    });
    function light(c, x, y, r, color, a, ry = r) { if (a < .01) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.drawImage(blob(color), x - r, y - ry, r * 2, ry * 2); c.restore(); }
    function foot(c, x, y, w, a = .6) { if (a < .02) return; c.save(); c.globalAlpha = a; c.drawImage(shadow(), x - w / 2, y - w * .11, w, w * .22); c.restore(); }
    // A run of one picture. Every joint lands on a whole screen dot, or a seam shows.
    function strip(c, im, x0, x1, y, s, off = 0, sy = s, sh = im.height) {
        const w = im.width * s, T = c.getTransform(), dot = v => (Math.round(v * T.a + T.e) - T.e) / T.a;
        for (let x = Math.floor((x0 - off) / w) * w + off; x < x1; x += w) {
            const a = Math.max(x, x0), b = Math.min(x + w, x1), A = dot(a), B = dot(b);
            if (B > A) c.drawImage(im, (a - x) / s, 0, Math.min(im.width - (a - x) / s, (b - a) / s), sh, A, y, B - A, sh * sy);
        }
    }

    // ---- 1. sky, sun, painted land, glints, air. What does not move is baked into the painting once.
    const air = (g, S, w) => { const y = S.feet, a = v => `rgba(${S.haze},${v})`; g.fillStyle = fade(g, 0, y - 300, 0, y + 20, [0, a(0)], [.7, a(S.fog)], [1, a(S.fog * 1.4)]); g.fillRect(0, y - 300, w, 600); };
    const fan = () => once('fan', 700, 360, g => { // from a low sun, upwards
        soft(g, 9, g => { for (let i = 0; i < 9; i++) { const a = -Math.PI + .25 + i * .33 + rnd(i, 9) * .12, d = .035 + .05 * rnd(i, 4); g.fillStyle = `rgba(255,228,168,${.30 + .25 * rnd(i, 3)})`; g.beginPath(); g.moveTo(350, 350); g.lineTo(350 + Math.cos(a - d) * 420, 350 + Math.sin(a - d) * 420); g.lineTo(350 + Math.cos(a + d) * 420, 350 + Math.sin(a + d) * 420); g.fill(); }
        });
        g.globalCompositeOperation = 'destination-in';
        const d = g.createRadialGradient(350, 350, 20, 350, 350, 345); d.addColorStop(0, '#000'); d.addColorStop(.5, 'rgba(0,0,0,.5)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 700, 360);
    });
    const shaft = color => once('shaft' + color, 500, 420, g => { // through leaves or a window, downwards
        soft(g, 10, g => { g.fillStyle = color; for (let i = 0; i < 8; i++) { const a = Math.PI / 2 - .62 + i * .17 + rnd(i, 9) * .08, d = .018 + .035 * rnd(i, 4); g.globalAlpha = .25 + .35 * rnd(i, 3); g.beginPath(); g.moveTo(250 + Math.cos(a) * 20, 0); g.lineTo(250 + Math.cos(a - d) * 470, Math.sin(a - d) * 470); g.lineTo(250 + Math.cos(a + d) * 470, Math.sin(a + d) * 470); g.fill(); }
        });
        g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade(g, 0, 0, 0, 420, [0, 'rgba(0,0,0,.2)'], [.25, '#000'], [1, 'rgba(0,0,0,0)']); g.fillRect(0, 0, 500, 420);
    });
    const SIZE = { rock: 190, bush: 170, crates: 120, books: 120, planter: 130, pot: 104, starplant: 120, boat: 300, bollard: 104, 'k-crystal': 150 };
    R.sceneBack = function (r) {
        const c = this.ctx, S = r.scene, v = r.view, { W, H, zoom } = v, map = this.C.maps[r.state.map], t = r.settings.reducedMotion ? 0 : r.clock, id = S.bg || S.land, lite = r.lite;
        const F = window.DREAM_CAMERA.foot, camX = v.left + v.w / 2, camY = v.top + v.h * F; // the feet's height
        const land = S.bg ? this.images[S.bg] : piece(this, S.land), sky = S.sky && piece(this, S.sky), [sunX, sunY, glowR, glowC, glowA] = S.sun;
        const k = S.height / 724 * H / 810, zb = 1 + (zoom - 1) * .35, q = k * zb, line = H * F + (G - camY) * (S.bg ? .42 : .3), w = land.width * q, seen = W / window.DREAM_CAMERA.walk;
        const progress = clamp((camX - seen / 2) / Math.max(1, map.width - seen)), X = -progress * (w - W), y0 = S.bg ? Math.min(0, line - S.feet * q) : line - S.feet * q;
        const drift = sky && !lite ? (progress - .5) * 46 + Math.sin(t * .05) * 14 : 0, sx = X + drift + sunX * q, sy = y0 + sunY * q;
        this.sun = sx;
        c.fillStyle = '#1b2038'; if (S.bg) c.fillRect(0, 0, W, H);
        if (sky && !lite) {
            c.drawImage(once('sky' + id, sky.width, sky.height, g => { g.drawImage(sky, 0, 0); light(g, sunX, sunY + 10, glowR, glowC, glowA); }), X + drift - 30, y0 - 14, w + 60, sky.height * q + 18);
            c.save(); c.globalCompositeOperation = 'lighter'; c.translate(sx, sy);
            for (let i = 0; i < 2; i++) { c.save(); c.rotate(Math.sin(t * .06 + i * 2) * .10); c.globalAlpha = S.rays * (.13 + .06 * Math.sin(t * .33 + i * 2.5)); c.drawImage(fan(), -900, -900, 1800, 925); c.restore(); }
            c.restore();
        }
        c.drawImage(once('land' + id + !!lite, land.width, land.height, (g, e) => {
            if (sky && lite) { g.fillStyle = `rgb(${S.haze})`; g.fillRect(0, 0, e.width, e.height); g.drawImage(sky, 0, -10); light(g, sunX, sunY, glowR, glowC, glowA); }
            g.drawImage(S.bgTint ? dyed(land, S.bgTint) : land, 0, 0); g.globalCompositeOperation = 'source-atop';
            if (S.fire) { const [x, y, fw, fh] = S.fire; light(g, x + fw / 2, y + fh * .6, fw * 1.7, '#FF6A20', .62); light(g, x + fw / 2, y + fh * .9, fw * 2.8, '#FF6A20', .4, fw * .5); g.drawImage(piece(this, 'firebox', '#FFDDB0'), x, y, fw, fh); }
            if (S.veil) { g.fillStyle = `rgba(${S.veil})`; g.fillRect(0, 0, e.width, e.height); }
            if (S.bg && !S.fire) light(g, sunX, sunY, glowR, glowC, glowA * .9); air(g, S, e.width);
            if (!lite) return;
            for (const [x, y, size] of S.lights || []) light(g, x, y, size * 1.9, '#FFB65C', .34 * (S.glowK || 1));
            g.fillStyle = S.grade ? `rgba(${S.grade[1]},${S.vig * .4})` : fade(g, 0, 0, 0, e.height, [0, 'rgba(80,70,160,.16)'], [.5, 'rgba(80,60,130,.05)'], [1, 'rgba(52,34,92,.2)']); g.fillRect(0, 0, e.width, e.height);
        }), X, y0, w, land.height * q);
        if (S.bg && S.rays && !lite) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = S.rays * (.36 + .12 * Math.sin(t * .35)); c.drawImage(shaft(glowC), sx - 480 + Math.sin(t * .09) * 30, sy - 20, 960, 760); c.restore(); }
        if (!lite) (S.lights || []).forEach(([x, y, size], i) => { const at = X + x * q; if (at > -160 && at < W + 160) light(c, at, y0 + y * q, size * 1.9 * q, '#FFB65C', (S.glowK || 1) * (.34 + .05 * Math.sin(t * (3 + i % 3) + i * 2) + .03 * Math.sin(t * 11 + i))); });
        if (S.glint) { // glints gather under a low sun, smaller far away
            c.save(); c.globalCompositeOperation = 'lighter';
            for (let i = 0; i < (lite ? 22 : S.bg ? 44 : 64); i++) {
                const u = rnd(i, 1), far = rnd(i, 2), b = Math.max(0, Math.sin(t * (1.6 + rnd(i, 5) * 2.2) + i * 2.4)); if (b < .35) continue;
                const gx = !S.bg && rnd(i, 3) < .6 ? sunX + (u - .5) * (50 + far * 130) : lerp(S.glint[0], S.glint[1], u), gy = lerp(S.glint[2], S.glint[3], far), s = (2 + far * 5) * (.6 + b * .7) * q;
                c.globalAlpha = (b - .35) * 1.35; c.drawImage(spark(), X + gx * q - s * 2.4, y0 + gy * q - s * .6, s * 4.8, s * 1.2);
            }
            c.restore();
        }
        // ---- 2. things between the painting and the ground we stand on: slower than the ground
        const zm = 1 + (zoom - 1) * .7, sink = line + (G - camY) * .36 * zoom, hard = S.ground.kind !== 'soft';
        const list = typeof S.mid[0] !== 'string' ? S.mid.map(([name, at, width, flip]) => [name, at * .75, width, flip, at])
            : Array.from({ length: Math.ceil(map.width * .6 / 660) + 6 }, (_, n) => { const i = n - 2, name = S.mid[(i + 2 * S.mid.length) % S.mid.length]; return [name, i * 660 + rnd(i, 31) * 300, SIZE[name] * (.85 + rnd(i, 32) * .4), i & 1, i]; });
        for (const [name, at, width, flip, seed] of list) {
            const x = W / 2 + (at - camX * .55) * zm; if (x < -400 || x > W + 400) continue;
            const src = piece(this, name, S.midTint), boat = name === 'boat', pic = once('mid' + name + id, src.width, src.height, (g, e) => {
                g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(${S.haze},${S.bg ? .22 : .3})`; g.fillRect(0, 0, e.width, e.height);
                if (!S.bg) { g.fillStyle = fade(g, 0, e.height * .4, 0, e.height, [0, 'rgba(60,72,130,0)'], [1, 'rgba(60,72,130,.5)']); g.fillRect(0, 0, e.width, e.height); }
            }), pw = width * zm, ph = pw * pic.height / pic.width;
            const y = sink + (!S.bg ? boat ? 20 : 46 : hard ? boat ? 4 : -15 * zoom : boat ? 26 : name === 'rock' ? 22 : 2) + (boat ? Math.sin(t * .9 + seed) * 4 : 0);
            if (S.bg && !boat && name !== 'rock') foot(c, x, y, pw * 1.2, .5);
            c.save(); c.translate(x, y); if (boat) c.rotate(Math.sin(t * .7 + seed) * .018); c.scale(flip ? -1 : 1, 1); c.drawImage(pic, -pw / 2, -ph, pw, ph);
            if (name === 'crates' && flip) c.drawImage(pic, pw * .42, -ph * .72, pw * .72, ph * .72);
            c.restore();
        }
    };

    // ---- 3. what we stand on. y is always the height the feet touch.
    const beachTop = im => once('top' + im.src, im.width * .82 * 8, 184, (g, k) => {
        const w = im.width * 1.64, L = k.width, wave = (x, o) => Math.sin(x / L * TAU * 5 + o) * 7 + Math.sin(x / L * TAU * 13 + o * 2) * 4 + Math.sin(x / L * TAU * 23 + o) * 1.2 + (rnd(Math.floor(((x + L) % L) / 24), o) - .5) * 2.4 * (x > 40 && x < L - 40);
        const area = (up, down) => { g.beginPath(); for (let x = -16; x <= L + 16; x += 8) g.lineTo(x, up(x)); for (let x = L + 16; x >= -16; x -= 8) g.lineTo(x, down(x)); g.closePath(); };
        const top = x => 24 + wave(x, 1), low = x => 150 + wave(x, 4) * 1.1;
        g.save(); area(top, x => low(x) + 16); g.clip(); for (let x = 0; x < L; x += w) g.drawImage(im, 0, 0, im.width, 87, x, 8, w, 146);
        g.fillStyle = fade(g, 0, 14, 0, 166, [0, 'rgba(255,244,212,.75)'], [.2, 'rgba(255,240,205,.12)'], [.62, 'rgba(150,88,92,0)'], [1, 'rgba(122,70,92,.50)']); g.fillRect(0, 0, L, 184); g.restore();
        g.save(); area(low, x => low(x) + 16); g.clip(); g.fillStyle = 'rgba(112,66,78,.62)'; g.fillRect(0, 0, L, 184); g.restore();
        for (let i = 0; i < 260; i++) { const x = rnd(i, 21) * L, s = 2 + rnd(i, 22) * 7; g.fillStyle = i % 3 ? 'rgba(236,200,158,.9)' : 'rgba(150,98,92,.75)'; g.beginPath(); g.ellipse(x, low(x) + rnd(i, 23) * 17, s, s * .55, 0, 0, TAU); g.fill(); }
        g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade(g, 0, 0, 0, 184, [.09, 'rgba(0,0,0,0)'], [.19, '#000']); g.fillRect(0, 0, L, 184);
    });
    // Earth with a ragged lower edge, for every region that is neither the beach nor paved.
    const softTop = (T, im) => once('soft' + T.top, Math.round(im.width * 146 / im.height * Math.max(2, Math.round(3200 * im.height / 146 / im.width))), 184, (g, k) => {
        const w = im.width * 146 / im.height, L = k.width, wave = (x, o) => Math.sin(x / L * TAU * 5 + o) * 7 + Math.sin(x / L * TAU * 13 + o * 2) * 4 + Math.sin(x / L * TAU * 23 + o) * 1.2, low = x => 150 + wave(x, 4) * 1.1;
        const area = (up, down) => { g.beginPath(); for (let x = -16; x <= L + 16; x += 8) g.lineTo(x, up(x)); for (let x = L + 16; x >= -16; x -= 8) g.lineTo(x, down(x)); g.closePath(); };
        g.save(); area(x => 24 + wave(x, 1), x => low(x) + 16); g.clip(); for (let x = 0; x < L - 2; x += w) g.drawImage(im, x, 8, w + 1, 146);
        g.fillStyle = fade(g, 0, 14, 0, 166, [0, 'rgba(255,250,225,.30)'], [.2, 'rgba(255,250,225,.05)'], [.62, 'rgba(40,24,50,0)'], [1, 'rgba(40,24,50,.42)']); g.fillRect(0, 0, L, 184); g.restore();
        g.save(); area(low, x => low(x) + 16); g.clip(); g.fillStyle = T.under; g.globalAlpha = .86; g.fillRect(0, 0, L, 184); g.restore();
        g.globalAlpha = .85; for (let i = 0; i < 220; i++) { const x = rnd(i, 21) * L, s = 2 + rnd(i, 22) * 6; g.fillStyle = T.crumb[i % 3 ? 0 : 1]; g.beginPath(); g.ellipse(x, low(x) + rnd(i, 23) * 16, s, s * .55, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
        g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade(g, 0, 0, 0, 184, [.09, 'rgba(0,0,0,0)'], [.19, '#000']); g.fillRect(0, 0, L, 184);
    });
    // The grass pieces were cut out square; let their sides go soft.
    const tuft = im => bake(im, 0, 'tuft', () => make(im.width, im.height, (g, k) => { g.drawImage(im, 0, 0); g.globalCompositeOperation = 'destination-in'; g.fillStyle = fade(g, 0, 0, k.width, 0, [0, 'rgba(0,0,0,0)'], [.14, '#000'], [.86, '#000'], [1, 'rgba(0,0,0,0)']); g.fillRect(0, 0, k.width, k.height); }));
    const put = (c, m, x, base, w) => c.drawImage(m, x, base - m.height * w / m.width, w, m.height * w / m.width);
    function grassBehind(c, S, im, a, b) { for (let i = Math.floor(a / 130); i <= b / 130; i++) { const n = rnd(i, 8), m = tuft(im(i & 3 ? 'bush2' : 'bush1', S.plat.tint)); if (n < .46) put(c, m, i * 130 + rnd(i, 7) * 90, G - 14, m.width * (.42 + n * .5)); } }
    function grassBefore(c, S, im, a, b) { const m = tuft(im('bush3', S.plat.tint)); for (let i = Math.floor(a / 220); i <= b / 220; i++) { const x = i * 220 + rnd(i, 3) * 150, w = 52 + rnd(i, 4) * 32; if (rnd(i, 6) < .55) { foot(c, x + w / 2, G + 44, w * 1.1, .4); put(c, m, x, G + 48, w); } } }
    function wallBelow(c, S, im, a, b, y, end, dark) { // the front face, down to the bottom of the screen
        const wall = im(S.ground.face, S.ground.faceTint), rock = S.ground.face === 'rockwall', s = rock ? .56 : .72, step = rock ? 112 : wall.height * s - 1;
        for (let i = Math.max(0, Math.ceil((end - y) / step) - 1); i >= 0; i--) strip(c, wall, a, b, y + i * step, s, [13, 331, 97][i % 3]);
        c.fillStyle = fade(c, 0, y, 0, y + 112, [0, 'rgba(24,14,40,.72)'], [.2, 'rgba(24,14,40,.14)'], [1, `rgba(18,18,46,${dark})`]); c.fillRect(a, y, b - a, Math.max(260, end - y));
    }
    const grounds = {
        shore(c, S, im, a, b) {
            const y = G; grassBehind(c, S, im, a, b); strip(c, im(S.ground.face), a, b, y + 42, .56, 13);
            c.fillStyle = fade(c, 0, y + 44, 0, y + 150, [0, 'rgba(48,28,58,.72)'], [.2, 'rgba(48,30,62,.16)'], [1, 'rgba(30,38,86,.72)']); c.fillRect(a, y + 44, b - a, 130);
            strip(c, beachTop(im(S.ground.top)), a, b, y - 28, .5); grassBefore(c, S, im, a, b);
        },
        quay(c, S, im, a, b) {
            const y = G, wall = im(S.ground.face), s = 253 / wall.width;
            for (let x = Math.floor(a / 250) * 250; x < b; x += 250) c.drawImage(wall, 0, 0, wall.width, 82, x, y - 13 - 82 * s, 253, 82 * s);
            strip(c, im(S.ground.top), a, b, y - 19, .8, 0, .78);
            c.fillStyle = fade(c, 0, y - 19, 0, y + 46, [0, 'rgba(255,236,206,.34)'], [.3, 'rgba(255,236,206,0)'], [1, 'rgba(92,60,104,.40)']); c.fillRect(a, y - 19, b - a, 66);
            c.fillStyle = '#2c2650'; c.fillRect(a, y + 60, b - a, 160);
            for (let x = Math.floor(a / 250) * 250; x < b; x += 250) c.drawImage(wall, 0, 60, wall.width, 269, x, y + 43, 253, 269 * s);
            c.fillStyle = fade(c, 0, y + 44, 0, y + 190, [0, 'rgba(50,32,70,.55)'], [.08, 'rgba(50,32,70,.10)'], [1, 'rgba(30,36,84,.72)']); c.fillRect(a, y + 44, b - a, 170);
        },
        soft(c, S, im, a, b, end) { grassBehind(c, S, im, a, b); wallBelow(c, S, im, a, b, G + 42, end, .74); strip(c, softTop(S.ground, im(S.ground.top, S.ground.tint)), a, b, G - 28, .5); grassBefore(c, S, im, a, b); },
        hard(c, S, im, a, b, end) {
            const T = S.ground, top = im(T.top, T.tint), s = .76, h = top.height * s, y = G - 18;
            wallBelow(c, S, im, a, b, G + h - 22, end, .8); strip(c, top, a, b, y, s);
            c.fillStyle = fade(c, 0, y, 0, y + h, [0, 'rgba(255,236,200,.20)'], [.3, 'rgba(255,236,200,0)'], [1, 'rgba(20,12,40,.34)']); c.fillRect(a, y, b - a, h);
            if (T.calm) { c.fillStyle = `rgba(30,20,54,${T.calm})`; c.fillRect(a, y, b - a, h); }
            if (T.beam) { strip(c, im('beam', T.beam), a, b, G + h - 20, .8); c.fillStyle = 'rgba(255,226,170,.35)'; c.fillRect(a, G + h - 20, b - a, 1.6); c.fillStyle = 'rgba(16,8,24,.55)'; c.fillRect(a, G + h + 2.4, b - a, 5); }
        },
        layers(c, S, im, a, b, end, r) { // the second night: earth taken from that region's own painting
            const T = S.ground, y = G + T.lip, high = Math.max(400, end - y); c.fillStyle = `rgb(${T.deep})`; c.fillRect(a, y, b - a, high);
            for (const [name, dy, s, tint] of T.layers) strip(c, im(name, tint), a, b, G + dy, s);
            c.fillStyle = fade(c, 0, y, 0, y + 112, [0, `rgba(${T.deep},${T.d0 ?? .1})`], [.5, `rgba(${T.deep},.46)`], [1, `rgba(${T.deep},.96)`]); c.fillRect(a, y, b - a, high);
            const top = T.layers[0][1] + 8; if (T.calm) { c.fillStyle = `rgba(${T.deep},${T.calm})`; c.fillRect(a, G + top, b - a, T.lip - top); }
            for (const [x, w, color, k] of T.pool || []) light(c, x, G + 4, w, color, k * flicker(r, x), 30);
        }
    };
    function span(c, S, im, a, b, p, kind) { // whole pieces only, so no arch is cut at the end
        const art = im(kind, S.plat.tint), n = Math.max(1, Math.round(p.w / (kind === 'pier' ? 244 : 250))), w = p.w / n, over = kind === 'pier' ? 3 : 1, h = (w + over * 2) * art.height / art.width;
        for (let i = 0; i < n; i++) {
            const x = p.x + i * w; if (x + w < a || x > b) continue;
            if (kind === 'arcade') { c.fillStyle = fade(c, 0, p.y + 26, 0, p.y + 132, [0, `rgba(${S.plat.void},.72)`], [1, `rgba(${S.plat.void},0)`]); c.fillRect(x + 10, p.y + 26, w - 18, 106); }
            c.drawImage(art, x - over, p.y - (kind === 'slab' ? 4 : h * .24), w + over * 2, h);
        }
        if (kind !== 'pier') { c.fillStyle = 'rgba(255,240,208,.6)'; c.fillRect(p.x, p.y - 1, p.w, 1.8); }
    }
    function board(c, S, im, a, b, p, kind) { // one long run with a finished edge: planks on braces, or stone with vines
        const plank = kind === 'plank', tint = S.plat.tint, art = im(plank ? 'plank' : 'waterway-top', tint), s = plank ? .74 : .6, h = art.height * s, y = p.y - (plank ? 6 : 9), round = plank ? 5 : 9;
        if (plank) {
            const brace = im('brace', tint), bh = 62 * brace.height / brace.width, n = Math.max(2, Math.round(p.w / 330));
            for (let i = 0; i <= n; i++) { const x = p.x + 16 + (p.w - 32) * i / n; if (x < a - 80 || x > b + 80) continue; if (i < n) c.drawImage(brace, x - 10, y + h - 6, 62, bh); if (i > 0) { c.save(); c.translate(x + 10, y + h - 6); c.scale(-1, 1); c.drawImage(brace, 0, 0, 62, bh); c.restore(); } }
        } else for (let i = 0; i < p.w / 310; i++) {
            const x = p.x + 60 + i * 310 + rnd(i, p.y) * 120, art = im(i % 2 ? 'vine2' : 'vine1', tint), w = 40 + rnd(i, 5) * 16; if (x > p.x + p.w - 50 || x < a - 80 || x > b + 80) continue;
            vine(c, art, x, y + h * .3, w, i % 3 === 1);
        }
        c.save(); c.beginPath(); c.roundRect(p.x, y, p.w, h, round); c.clip(); strip(c, art, Math.max(a, p.x), Math.min(b, p.x + p.w), y, s, p.x);
        c.fillStyle = fade(c, 0, y, 0, y + h, [0, 'rgba(255,240,206,.22)'], [.3, 'rgba(255,240,206,0)'], [1, 'rgba(16,10,34,.46)']); c.fillRect(p.x, y, p.w, h);
        for (const [x, d] of [[p.x, 1], [p.x + p.w, -1]]) { c.fillStyle = fade(c, x, 0, x + d * 26, 0, [0, 'rgba(16,10,34,.55)'], [1, 'rgba(16,10,34,0)']); c.fillRect(d > 0 ? x : x - 26, y, 26, h); }
        c.restore(); c.strokeStyle = 'rgba(26,16,30,.9)'; c.lineWidth = 2.4; c.beginPath(); c.roundRect(p.x, y, p.w, h, round); c.stroke();
    }
    function ledge(c, S, im, a, b, p) {
        const s = .56, y = p.y - 68 * s, end = im('ledgeL', S.plat.tint), w = end.width * s, h = end.height * s;
        strip(c, im('ledge', S.plat.tint), Math.max(a, p.x + 34), Math.min(b, p.x + p.w - 34), y, s, p.x);
        c.drawImage(end, p.x - 14, y, w, h); c.save(); c.translate(p.x + p.w + 14, y); c.scale(-1, 1); c.drawImage(end, 0, 0, w, h); c.restore();
    }
    // ---- the second night's shelves: one picture for each length, cut to a shape, lit along the edge you stand on, rimmed in dark
    const Q = 1.7, INK = '#2B1722';
    const rimmed = (pic, width, color) => make(pic.width, pic.height, g => {
        const dark = make(pic.width, pic.height, n => { n.drawImage(pic, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = color; n.fillRect(0, 0, pic.width, pic.height); });
        for (let i = 0; i < 10; i++) g.drawImage(dark, Math.cos(i * TAU / 10) * width * Q, Math.sin(i * TAU / 10) * width * Q); g.drawImage(pic, 0, 0);
    });
    const slice = (S, T, im, w, kind) => made['cut' + kind + w] ||= (() => {
        const art = im(T.piece, T.tint), h = T.h, s = T.s, seed = w % 97, deep = S.ground.deep, P = 10;
        const shape = g => {
            g.beginPath(); if (T.shape === 'stone') return g.roundRect(0, 0, w, h, T.r || 7);
            g.moveTo(10, 0); g.lineTo(w - 10, 0); g.quadraticCurveTo(w + 2, 2, w, h * .34); const n = Math.max(5, Math.round(w / 46));
            for (let i = 1; i <= n; i++) { const u = 1 - i / n, e = Math.min(1, Math.min(u, 1 - u) * w / 90), y = h * (.5 + .42 * Math.sqrt(e)) + (rnd(i, seed) - .5) * h * .2 * e, x = u * w; g.quadraticCurveTo(x + w / n * .5, y + h * (T.shape === 'drip' && rnd(i, seed + 3) > .55 ? .22 : .05), x, Math.min(h * 1.12, y)); }
            g.quadraticCurveTo(-2, 2, 10, 0); g.closePath();
        };
        return rimmed(make((w + P * 2) * Q, (h * 1.35 + P * 2) * Q, g => {
            g.setTransform(Q, 0, 0, Q, P * Q, P * Q); g.save(); shape(g); g.clip();
            const step = art.width * s; for (let x = -rnd(seed, 2) * step; x < w; x += step) g.drawImage(art, x, -T.top, step + .6, art.height * s);
            g.fillStyle = fade(g, 0, 0, 0, h, [0, 'rgba(255,248,222,.12)'], [.35, 'rgba(255,248,222,0)'], [1, `rgba(${deep},${T.dim ?? .6})`]); g.fillRect(-9, 0, w + 18, h * 1.3);
            for (const [x, d] of [[0, 1], [w, -1]]) { g.fillStyle = fade(g, x, 0, x + d * 24, 0, [0, `rgba(${deep},.5)`], [1, `rgba(${deep},0)`]); g.fillRect(d > 0 ? x : x - 24, 3, 24, h * 1.3); }
            g.restore();
            if (T.snow) {
                const n = Math.round(w / 34); g.beginPath(); g.moveTo(4, -5); g.quadraticCurveTo(w / 2, -9, w - 4, -5); g.quadraticCurveTo(w + 7, 2, w + 3, 13);
                for (let i = n - 1; i > 0; i--) { const x = w * i / n; g.quadraticCurveTo(x + w / n * .35, 13 + rnd(i, seed) * 13 + (rnd(i, seed + 5) > .8 ? 12 : 0), x, 9 + rnd(i, seed + 9) * 4); }
                g.quadraticCurveTo(-7, 2, 4, -5); g.fillStyle = fade(g, 0, -8, 0, 24, [0, '#FFFFFF'], [.45, '#FBF4FF'], [1, '#C9B6EA']); g.fill();
            }
            g.fillStyle = T.edge || 'rgba(255,246,214,.85)'; g.beginPath(); g.roundRect(8, 0, w - 16, T.ew || 2.4, 1.2); g.fill();
        }), T.lw || 1.8, INK);
    })();
    function thing(c, im, name, x, y, w, width) { // one whole object with a dark rim, hung from the height the feet touch
        const art = im(name), h = w * art.height / art.width, pic = made['thing' + name + w] ||= rimmed(make((w + 10) * Q, (h + 10) * Q, g => g.drawImage(art, 5 * Q, 5 * Q, w * Q, h * Q)), width, INK);
        c.drawImage(pic, x - w / 2 - 5, y - 5, pic.width / Q, pic.height / Q);
    }
    // The windmill's own shelves are short, so the long loaf gives its two ends and they meet in the middle of the twist.
    const loaf = (im, w) => made['loaf' + w] ||= (() => {
        const art = im('w-bread'), k = w / 602, h = 102 * k, one = make((w + 10) * Q, (h + 10) * Q, g => {
            g.setTransform(Q, 0, 0, Q, 5 * Q, 5 * Q); g.drawImage(art, 410, 0, 334, 102, 268 * k, 0, 334 * k, h);
            const left = make(284 * k * Q, h * Q, q => { q.drawImage(art, 0, 0, 284, 102, 0, 0, 284 * k * Q, h * Q); q.globalCompositeOperation = 'destination-in'; q.fillStyle = fade(q, 262 * k * Q, 0, 284 * k * Q, 0, [0, '#000'], [1, 'rgba(0,0,0,0)']); q.fillRect(0, 0, 284 * k * Q, h * Q); });
            g.drawImage(left, 0, 0, 284 * k, h);
        }); return rimmed(one, 2.4, INK);
    })();
    const crest = (c, x, y, w, h, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); };
    function cut(c, S, im, a, b, p, kind, r) {
        const mid = p.x + p.w / 2, t = r.settings.reducedMotion ? 0 : r.clock, bun = kind === 'mixed' && p.w <= 400 && p.x < 3900; // the short shelves along the pretzel road
        if (p.mill !== undefined) { const pic = loaf(im, p.w + 14); c.drawImage(pic, p.x - 12, p.y - 10, pic.width / Q, pic.height / Q); return crest(c, p.x + 6, p.y - 4, p.w - 12, 3.4, 'rgba(255,248,220,.95)'); }
        if (p.dough !== undefined) return thing(c, im, 'k-proofing1', mid, p.y - 9, p.w, 2);
        if (p.seal !== undefined) { thing(c, im, 'k-choco1', mid, p.y - 7, p.w + 14, 2); return light(c, mid, p.y + 40, 120, '#FFB24A', .34 + .12 * Math.sin(t * 3), 46); }
        if (p.rolled) { c.save(); c.beginPath(); c.rect(p.x - 4, p.y - 8, p.w + 8, 90); c.clip(); for (let x = p.x; x < p.x + p.w; x += 226) thing(c, im, 'k-roller2', x + 113, p.y - 3, 232, 2.2); return c.restore(); }
        if (bun) { thing(c, im, 'w-bread', mid, p.y - 5, p.w + 10, 2.4); return crest(c, p.x + 6, p.y - 4, p.w - 12, 3.4, 'rgba(255,248,220,.95)'); }
        const warm = p.warm && S.plat.warm, T = warm ? { ...S.plat, ...warm } : S.plat, seen = x => x > a - 80 && x < b + 80;
        if (T.brace) {
            const brace = im('brace', T.brace), h = 58 * brace.height / brace.width, n = Math.max(2, Math.round(p.w / 300));
            for (let i = 0; i <= n; i++) { const x = p.x + 16 + (p.w - 32) * i / n; if (!seen(x)) continue; if (i < n) c.drawImage(brace, x - 10, p.y + T.h - 5, 58, h); if (i) { c.save(); c.translate(x + 10, p.y + T.h - 5); c.scale(-1, 1); c.drawImage(brace, 0, 0, 58, h); c.restore(); } }
        }
        if (T.vine) for (let i = 0; i < p.w / 230; i++) { const x = p.x + 50 + i * 230 + rnd(i, p.y) * 90; if (x < p.x + p.w - 40 && seen(x)) vine(c, im(i % 2 ? 'vine2' : 'vine1', T.vine), x, p.y + T.h * .55, 34 + rnd(i, 5) * 14, i % 3 === 1); }
        if (T.hang) for (let x = p.x + T.hang / 2; x < p.x + p.w - 30; x += T.hang) if (seen(x)) {
            const lamp = im('k-oven2'), f = flicker(r, x); c.fillStyle = INK; c.fillRect(x - 1, p.y + T.h - 3, 2, 14); c.drawImage(lamp, x - 15, p.y + T.h + 7, 30, 30 * lamp.height / lamp.width);
            light(c, x, p.y + T.h + 48, 110, '#FFA748', .42 * f); light(c, x, p.y + T.h + 48, 30, '#FFE9B0', .6 * f);
        }
        const pic = slice(S, T, im, p.w, warm ? 'warm' : ''); c.drawImage(pic, p.x - 10, p.y - 10, pic.width / Q, pic.height / Q);
        if (warm) light(c, mid, p.y + 2, p.w * .55, '#FFB24A', .42 + .08 * Math.sin(t * 2.4), 16);
    }
    function vine(c, art, x, y, w, flip) { c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); c.drawImage(art, -w / 2, 0, w, w * art.height / art.width); c.restore(); }
    // The windmill and the great pretzel cannot be stood on: they are set back in the haze, and what can be stood on stays sharp.
    function mill(R, c, r) {
        const M = window.DREAM_W2_ROUTES.mill, art = R.images.w2WindmillPretzel, veiled = (w, h, sx, sy, sw, sh, color, blur) => make(w, h, g => { const draw = q => q.drawImage(art, sx, sy, sw, sh, 0, 0, w, h); if (blur) soft(g, blur, draw); else draw(g); g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(0, 0, w, h); });
        const wheel = made.wheel ||= rimmed(veiled(640, 640, 0, 106, 768, 768, 'rgba(222,236,232,.28)'), 1.5, '#7A5638'), pretzel = made.pretzel ||= veiled(768, 400, 768, 300, 768, 400, 'rgba(226,238,228,.39)', 1.1);
        c.save(); c.globalAlpha = .9; c.drawImage(pretzel, 2100, 190, 1080, 562); c.globalAlpha = 1;
        c.lineCap = 'round'; c.beginPath(); c.moveTo(M.x - 65, G); c.lineTo(M.x, M.y); c.lineTo(M.x + 65, G); for (const [w, color] of [[24, '#A98F70'], [13, '#CDB694']]) { c.lineWidth = w; c.strokeStyle = color; c.stroke(); }
        c.translate(M.x, M.y); c.rotate(r.state.time * TAU / M.period); c.drawImage(wheel, -215, -215, 430, 430); c.restore();
    }
    const shelves = { cut, mixed: cut, ledge, slab: span, arcade: span, pier: span, plank: board, blocks: board };
    // Planks and rope, one picture for each length.
    const ladder = (im, h, wood = '') => once('ladder' + Math.round(h) + wood, 168, h * 2, (g, k) => {
        const beam = im('beam'), rope = im('rope'); g.scale(2, 2);
        const plank = (x, y, w, hh) => {
            g.save(); g.fillStyle = '#2f1d1a'; g.beginPath(); g.roundRect(x - 1.4, y - 1.4, w + 2.8, hh + 2.8, 4); g.fill(); g.beginPath(); g.roundRect(x, y, w, hh, 3); g.clip();
            if (hh > w) { g.translate(x + w, y); g.rotate(Math.PI / 2); for (let i = 0; i < hh; i += beam.width * .62) g.drawImage(beam, i, 0, beam.width * .62 + .5, w); } else g.drawImage(beam, (x * 7 + y * 13) % 90, 0, 120, beam.height, x, y, w, hh);
            g.restore();
            g.fillStyle = hh > w ? fade(g, x, 0, x + w, 0, [0, 'rgba(255,228,170,.45)'], [.4, 'rgba(255,228,170,0)'], [1, 'rgba(38,20,40,.5)']) : fade(g, 0, y, 0, y + hh, [0, 'rgba(255,228,170,.45)'], [.4, 'rgba(255,228,170,0)'], [1, 'rgba(38,20,40,.5)']);
            g.beginPath(); g.roundRect(x, y, w, hh, 3); g.fill();
        };
        for (let y = 26; y < h - 8; y += 25) plank(13, y + (rnd(y) - .5) * 3, 58, 9); plank(8, 4, 12, h - 6); plank(64, 4, 12, h - 6);
        for (let y = 22; y < h - 20; y += 100) for (const x of [14, 70]) g.drawImage(rope, 4, 26, 54, 30, x - 10, y, 20, 13);
        for (const x of [14, 70]) g.drawImage(rope, x - 13, 0, 26, 28);
        if (wood) { const dye = make(k.width, k.height, n => { n.drawImage(k, 0, 0); n.globalCompositeOperation = 'source-in'; n.fillStyle = wood; n.fillRect(0, 0, k.width, k.height); }); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(dye, 0, 0); }
    });
    R.sceneGround = function (map) {
        const c = this.ctx, r = this.r, S = r.scene, im = (n, tint) => piece(this, n, tint), a = r.view.left - 20, b = r.view.right + 20;
        const deep = S.ground.kind === 'layers', [under, side, drop, fall] = deep ? [S.plat.under ?? .5, 30, 20, 170] : [.55, 60, 24, 210];
        if (map.routeType === 'rollerBridge') mill(this, c, r);
        for (const p of map.platforms) {
            if (p.x > b + 60 || p.x + p.w < a - 60 || p.y > r.view.bottom + 60 || p.y < r.view.top - 220) continue;
            c.save(); c.globalAlpha = under; c.drawImage(shade(), p.x - side, p.y + drop, p.w + side * 2, fall); c.restore(); // sets the shelf apart from the painting
            if (p.bridge) { this.drawSurface(p, map); continue; }
            const kind = S.plat.kind === 'harbor' ? p.harbor : S.plat.kind; shelves[kind](c, S, im, a, b, p, kind, r);
        }
        grounds[S.ground.kind](c, S, im, a, b, r.view.bottom + 20, r);
        const grass = tuft(im('bush2', S.plat.tint));
        for (const l of map.ladders) {
            if (l.x < a - 60 || l.x > b + 60) continue;
            const h = l.bottom - l.top + 30; c.drawImage(ladder(im, h, S.wood), l.x - 42, l.top - 26, 84, h); foot(c, l.x, l.bottom + 2, 110, .55);
            if (S.ground.kind !== 'hard' && !deep) { put(c, grass, l.x - 54, l.bottom + 4, 46); put(c, grass, l.x + 12, l.bottom + 4, 38); }
            if (Math.abs(r.player.x - l.x) < 130 && r.player.y > l.top - 5 && r.player.y < l.bottom + 5) this.callout('↑ ↓', l.x, l.top - 34, 13, '#f6efd1');
        }
        // Everything placed on the ground sits in its own shadow; lamps also light the stones under them.
        for (const d of [...map.decorations || [], ...map.buildings || []]) {
            if (S.hide?.includes(d.kind) || d.x < a - 200 || d.x > b + 200) continue;
            foot(c, d.x, d.y + 3, d.width * (d.kind === 'streetlamp' ? 1.35 : 1.15), .6);
            if (d.kind === 'streetlamp') light(c, d.x + d.width * .23, d.y + 8, 150, '#FFC56B', .42 * flicker(r, d.x), 26);
        }
        for (const e of this.C.exits[r.state.map]) foot(c, e.x, (e.y ?? G) + 4, 210, .7);
    };
    const flicker = (r, x) => r.settings.reducedMotion ? .92 : .92 + .08 * Math.sin(r.clock * 5.1 + x) + .04 * Math.sin(r.clock * 13 + x);
    // The light itself is drawn over the lamp and the bakery's windows.
    R.sceneLights = function (map) {
        const c = this.ctx, r = this.r;
        for (const d of map.decorations || []) if (d.kind === 'streetlamp' && Math.abs(d.x - r.view.left - r.view.w / 2) < r.view.w) {
            const x = d.x + d.width * .27, y = d.y - d.width * 502 / 240 + d.width * .72, f = flicker(r, d.x);
            light(c, x, y, 46, '#FFF0B8', .75 * f); light(c, x, y, 150, '#FFB85C', .36 * f);
        }
        for (const d of map.buildings || []) if (d.kind === 'bakery') for (const [dx, dy, size] of [[-62, -70, 60], [8, -66, 54], [92, -60, 44]]) light(c, d.x + dx * d.width / 330, d.y + dy * d.width / 330, size, '#FFC46A', .4);
    };
    R.sceneWater = function (r) {
        const S = r.scene; if (!S.water) return;
        const c = this.ctx, t = r.settings.reducedMotion ? 0 : r.clock, a = r.view.left - 20, b = r.view.right + 20, im = piece(this, S.water, S.waterTint), y = G + (S.waterY || (S.ground.kind === 'hard' ? 92 : 104)) + Math.sin(t * .8) * 3.5, o = t * (S.drift || 14);
        if (y - 20 > r.view.bottom) return;
        c.save(); c.globalAlpha = .5; strip(c, im, a, b, y - 9 + Math.sin(t * .8 + 1.4) * 3, 1.02, -o * .6, 1); c.globalAlpha = 1; strip(c, im, a, b, y, .96, o, 1.05);
        c.fillStyle = fade(c, 0, y + 8, 0, y + 90, [0, 'rgba(34,60,112,0)'], [.6, 'rgba(34,54,108,.72)'], [1, 'rgba(30,44,96,.95)']); c.fillRect(a, y + 8, b - a, Math.max(140, r.view.bottom - y + 30)); c.restore();
    };

    // ---- 4. in front of everything
    const frontPiece = (S, src, name, blur) => once('f' + name + blur + (S.bg || S.land), src.width * .8 + 40, src.height * .8 + 40, (g, k) => {
        soft(g, blur, q => q.drawImage(src, 20, 20, src.width * .8, src.height * .8)); g.globalCompositeOperation = 'source-atop';
        const [top, low] = S.grade ? [S.grade[1], S.grade[1]] : ['74,46,92', '30,22,58']; g.fillStyle = fade(g, 0, 0, 0, k.height, [0, `rgba(${top},.42)`], [1, `rgba(${low},.62)`]); g.fillRect(0, 0, k.width, k.height);
    });
    const petal = () => once('petal', 24, 16, g => { g.fillStyle = fade(g, 0, 0, 24, 16, [0, '#FFFFFF'], [1, '#F3C9C0']); g.beginPath(); g.moveTo(1, 8); g.quadraticCurveTo(10, -3, 23, 7); g.quadraticCurveTo(12, 18, 1, 8); g.fill(); });
    R.sceneFront = function (r) {
        const c = this.ctx, S = r.scene, v = r.view, { W, H, zoom } = v, t = r.settings.reducedMotion ? 0 : r.clock, camX = v.left + v.w / 2, camY = v.top + v.h * window.DREAM_CAMERA.foot;
        if (S.moteKind === 'petal') for (let i = 0; i < (r.lite ? 9 : 22); i++) {
            const f = .8 + rnd(i, 1) * .9, span = W + 360, x = ((rnd(i, 2) * span - t * (26 + rnd(i, 3) * 30) - camX * f * zoom) % span + span) % span - 160, y = (rnd(i, 4) * (H + 90) + t * (20 + rnd(i, 5) * 24)) % (H + 110) - 50 + Math.sin(t * 1.1 + i) * 18;
            c.save(); c.translate(x, y); c.rotate(t * (.6 + rnd(i, 6)) + i); c.scale(f * .62 * (.5 + .5 * Math.abs(Math.sin(t * 1.3 + i))), f * .62); c.globalAlpha = .85; c.drawImage(petal(), -12, -8); c.restore();
        }
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < (r.lite ? 16 : 46); i++) { // drifting lights, each at its own depth
            const f = .7 + rnd(i, 1) * .9, span = W + 260, x = ((rnd(i, 2) * span + t * (8 + rnd(i, 3) * 14) - camX * f * zoom) % span + span) % span - 130, y = H - ((rnd(i, 4) * (H + 90) + t * (10 + rnd(i, 5) * 16)) % (H + 90)) + 20 + Math.sin(t * .8 + i) * 14, s = (1.6 + rnd(i, 6) ** 4 * 5) * f * 1.7;
            c.globalAlpha = (.35 + .65 * Math.max(0, Math.sin(t * (.7 + rnd(i, 7)) + i))) * .62; c.drawImage(blob(i % 4 ? S.mote : '#CDB8FF'), x - s, y - s, s * 2, s * 2);
        }
        c.restore();
        const hero = W / 2 + (r.player.x - camX) * zoom;
        // Nothing in front of a great worry's warning on the floor, nor of the resonance burst.
        const list = !canBlur() || r.enemies.some(e => e.type === 'boss' && !e.dead) || r.impacts?.some(v => v.look === 'burst') ? [] : typeof S.front[0] !== 'string' ? S.front : Array.from({ length: Math.ceil(this.C.maps[r.state.map].width / 640) + 1 }, (_, i) => [S.front[i % S.front.length], 420 + i * 640 + rnd(i, 41) * 240, 270 + rnd(i, 42) * 80, i & 1]);
        // It steps aside for the hero and for every gloom on the screen, thins out in a fight and stays faint by the buttons at the right.
        const foes = r.enemies.filter(e => !e.dead && Math.abs(e.x - camX) < v.w / 2 + 80), clear = [hero, ...foes.map(e => W / 2 + (e.x - camX) * zoom)];
        const fight = foes.some(e => Math.abs(e.x - r.player.x) < 420 && Math.abs(e.y - r.player.y) < 160) ? 1 : 0, dt = clamp(r.clock - (this.dimAt ?? 0), 0, .1);
        this.dimAt = r.clock; this.dim = (this.dim || 0) + (fight - (this.dim || 0)) * Math.min(1, dt * 5);
        for (const [name, at, width, flip] of list) {
            const pic = frontPiece(S, piece(this, name), name, r.lite ? 3 : 5), w = width * (.8 + zoom * .25) * 1.1, h = w * pic.height / pic.width, x = W / 2 + (at - camX) * 1.55 * zoom * .8; if (x < -w || x > W + w) continue;
            const near = Math.max(.8 * this.dim, .8 * clamp((x + w / 2 - W + 420) / 120), ...clear.map(at => clamp(1 - (Math.abs(x - at) - w * .5 - 70) / 170))); if (near > .98) continue;
            c.save(); c.globalAlpha = 1 - near; c.translate(x, H + 38 + near * 150 + (G - camY) * .34); c.scale(flip ? -1 : 1, 1); c.rotate(Math.sin(t * .9 + at) * (name === 'reed' ? .022 : .006)); c.drawImage(pic, -w / 2, -h * (name === 'reed' ? .72 : .86), w, h); c.restore();
        }
        if (!r.lite) c.drawImage(once('grade' + (S.bg || ''), 360, 203, (g, k) => {
            const [top, low, edge] = S.grade ? [`${S.grade[0]},.10`, `${S.grade[1]},${S.vig * .35}`, `${S.grade[1]},${S.vig}`] : ['116,120,206,.05', '52,34,92,.11', '38,24,70,.27'];
            g.fillStyle = fade(g, 0, 0, 0, k.height, [0, `rgba(${top})`], [.45, 'rgba(255,190,150,0)'], [1, `rgba(${low})`]); g.fillRect(0, 0, k.width, k.height);
            const d = g.createRadialGradient(k.width / 2, k.height * .5, k.height * .52, k.width / 2, k.height * .5, k.height * 1.08); d.addColorStop(0, 'rgba(38,24,70,0)'); d.addColorStop(1, `rgba(${edge})`); g.fillStyle = d; g.fillRect(0, 0, k.width, k.height);
        }), 0, 0, W, H);
    };

    /* ---- 5. light on the people. Their own drawing code is untouched: while one of them is drawn, a picture taller than
       a palm is swapped for the same picture with warm light on the sun's side, and its outline is laid on the ground. */
    function lit(im, b, side, S, size) {
        const { rim, shade: dusk } = S;
        return bake(im, b, side + rim + dusk, () => {
            const k = Math.min(1, size / b[3]), w = b[2] * k, h = b[3] * k, u = h / 330, plain = g => g.drawImage(im, ...b, 0, 0, w, h);
            return make(w, h, (g, e) => {
                plain(g); g.globalCompositeOperation = 'source-atop';
                g.fillStyle = fade(g, 0, 0, 0, h, [0, 'rgba(255,226,170,.10)'], [.45, 'rgba(255,226,170,0)'], [.72, 'rgba(74,62,130,.05)'], [1, 'rgba(74,62,130,.20)']); g.fillRect(0, 0, w, h);
                g.fillStyle = fade(g, side > 0 ? 0 : w, 0, side > 0 ? w : 0, 0, [0, 'rgba(66,58,128,.13)'], [.55, 'rgba(66,58,128,0)']); g.fillRect(0, 0, w, h);
                if (dusk) { g.fillStyle = `rgba(52,56,128,${dusk})`; g.fillRect(0, 0, w, h); }
                const edge = (dx, dy, color, a, blur) => {
                    const n = make(w, h, q => { plain(q); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out'; q.drawImage(im, ...b, dx, dy, w, h); });
                    g.globalAlpha = a; soft(g, blur, q => q.drawImage(n, 0, 0)); g.globalAlpha = 1;
                };
                edge(-side * 9 * u, 7 * u, rim, .5, 4 * u); edge(-side * 4.5 * u, 3.5 * u, '#FFF6DC', .95, .6);
            });
        });
    }
    const outline = (im, b) => bake(im, b, 'o', () => { const w = 90 * b[2] / b[3]; return make(w, 90, g => { soft(g, 2, q => q.drawImage(im, ...b, 0, 0, w, 90)); g.globalCompositeOperation = 'source-in'; g.fillStyle = fade(g, 0, 90, 0, 0, [0, 'rgba(40,28,66,.95)'], [1, 'rgba(40,28,66,.05)']); g.fillRect(0, 0, w, 90); }); });
    // Scenery that came with the old picture takes the colour of the night around it. Lamps stay lit.
    const { drawDecorations, groundArt } = R;
    // The second night's objects: their own shadow, the region's colour, and light where something burns inside.
    const w2Prop = R.w2Prop, burning = { oven1: ['#FF9A3C', .42, .62, .5], cellar1: ['#FFB84E', .45, .8, .36], cellar4: ['#FFB84E', .45, .8, .36], oven2: ['#FFB84E', .45, .8, .36], clues5: ['#FFF0A0', .6, 1, .4] };
    R.w2Prop = function (kind, frame, x, y, width, top) {
        const c = this.ctx, r = this.r, S = r?.scene; if (!S || top) return w2Prop.call(this, kind, frame, x, y, width, top);
        const b = window.DREAM_W2_ROUTE_ART[kind].frames[frame], h = width * b[3] / b[2], fire = burning[kind + frame];
        if (width > 40) foot(c, x, y + 4, width * 1.1, .6); c.drawImage(piece(this, 'k-' + kind + frame, S.decoTint), x - width / 2, y - h + (width > 40 ? 5 : 0), width, h);
        if (fire) light(c, x, y - h * fire[1], width * fire[2], fire[0], fire[3] * flicker(r, x)); if (kind + frame === 'oven1') light(c, x, y + 6, width * 1.1, '#FFA048', .4, 24);
    };
    R.drawDecorations = function (map) {
        const c = this.ctx, S = this.r?.scene, real = c.drawImage; if (!S) return drawDecorations.call(this, map);
        if (map.world === 2) { // its words float over pale skies and snow: rimmed, or they cannot be read
            this.text = (words, x, y, size, color) => this.callout(words, x, y, size, color);
            try { return drawDecorations.call(this, map); } finally { delete this.text; }
        }
        if (S.hide) map = { ...map, decorations: (map.decorations || []).filter(d => !S.hide.includes(d.kind)) };
        if (S.decoTint) c.drawImage = (im, ...n) => n.length === 8 ? real.call(c, tinted(im, S.decoTint, n.slice(0, 4)), ...n.slice(4)) : real.call(c, im, ...n);
        try { return drawDecorations.call(this, map); } finally { delete c.drawImage; }
    };
    R.groundArt = function (kind, ...at) {
        const c = this.ctx, swap = kind === 'streetlamp' && Object.hasOwn(c, 'drawImage') && c.drawImage; if (swap) delete c.drawImage;
        try { return groundArt.call(this, kind, ...at); } finally { if (swap) c.drawImage = swap; }
    };
    const sides = {};
    function inLight(self, id, x, y, floor, width, draw) {
        const r = self.r, S = r?.scene, c = self.ctx;
        self.inkFor = self.castFor = null;
        if (!S) return draw();
        const away = self.sun - (x - r.view.left) * r.view.zoom, side = sides[id] = Math.abs(away) > 90 ? Math.sign(away) : sides[id] || 1, air = clamp((floor - y) / 260), home = c.getTransform(), real = CanvasRenderingContext2D.prototype.drawImage;
        foot(c, x, floor + 3, width * (1 - air * .4), .8 * (1 - air * .6));
        let cast = !r.lite && air < .9 && !(id === 'hero' && r.player.climbing);
        c.drawImage = function (im, ...n) {
            const m = c.getTransform();
            if (n.length !== 8 || n[7] * Math.hypot(m.c, m.d) / Math.hypot(home.a, home.b) < 60) return real.call(c, im, ...n);
            const b = n.slice(0, 4), at = n.slice(4);
            if (cast) { // once for each person: the first tall picture is the body
                cast = false; c.save(); c.setTransform(home); c.translate(x, floor + 2); c.transform(1, 0, -side * .55, -.34, 0, 0);
                const local = home.translate(x, y).inverse().multiply(m); c.transform(local.a, local.b, local.c, local.d, local.e, local.f);
                c.globalAlpha = .30 * (1 - air) * c.globalAlpha; c.filter = 'none'; real.call(c, outline(im, b), ...at); c.restore();
            }
            real.call(c, lit(im, b, side * (m.a < 0 ? -1 : 1), S, 340), ...at);
        };
        // dream-body.js paints the hero on a sheet of its own first: the same light there, the same shadow from there.
        self.inkFor = (g, k, face) => { g.drawImage = (im, ...n) => {
            const m = g.getTransform();
            if (n.length !== 8 || n[7] * Math.hypot(m.c, m.d) / k < 60) return real.call(g, im, ...n);
            real.call(g, lit(im, n.slice(0, 4), side * (m.a < 0 ? -1 : 1) * face, S, 340), ...n.slice(4));
        }; };
        self.castFor = (im, b, at, flip, m) => {
            if (!cast) return; cast = false; c.save(); c.setTransform(home); c.translate(x, floor + 2); c.transform(1, 0, -side * .55, -.34, 0, 0);
            const local = home.translate(x, y).inverse().multiply(m); c.transform(local.a, local.b, local.c, local.d, local.e, local.f); c.scale(flip, 1);
            c.globalAlpha = .30 * (1 - air) * c.globalAlpha; c.filter = 'none'; real.call(c, outline(im, b), ...at); c.restore();
        };
        try { return draw(); } finally { delete c.drawImage; }
    }
    R.inLight = function (...a) { return inLight(this, ...a); };
    const { actor, enemy, drawNPC, drawGrowthPet } = R;
    R.actor = function (who, x, y, face, active) { return inLight(this, 'hero', x, y, this.r?.player?.groundY ?? y, 96, () => actor.call(this, who, x, y, face, active)); };
    R.enemy = function (e) {
        if (e.dead && !(e.fade > 0)) return enemy.call(this, e);
        const at = e.purification?.x ?? e.x, tall = window.DREAM_MOTION_ART.creatures[e.variant || e.type]?.height || 100;
        return inLight(this, e.id || e, at, e.y, e.floorY ?? G, Math.max(96, tall * 1.25), () => enemy.call(this, e));
    };
    R.drawNPC = function (id) { const n = this.C.npcs[id]; return inLight(this, id, n.x, n.y, n.y, 96, () => drawNPC.call(this, id)); };
    if (drawGrowthPet) R.drawGrowthPet = function (r) { return r.pet && window.DREAM_PETS.active(r.state) ? inLight(this, 'pet', r.pet.x, r.pet.y, r.pet.groundY ?? r.pet.y, 52, () => drawGrowthPet.call(this, r)) : drawGrowthPet.call(this, r); };
})();
