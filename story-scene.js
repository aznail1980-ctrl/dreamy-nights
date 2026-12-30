"use strict";
// The pictures behind the story: one row per spoken line. null keeps the place the keeper is standing in.
// dark: the small light alone (light = its size) · sea: the sea of sleep (cam = [x, y, zoom] on the painting) · water: a reflection · clock: a stopped hand
(() => {
    const LAMP = [876, 217], WIDE = [835, 440, 1], sea = (night, lamp, cam = WIDE, more) => ({ view: 'sea', night, lamp, cam, ...more });
    const rows = {
        'opening-ari': [{ view: 'dark', light: 9 }, { view: 'dark', light: 15, face: 'surprise' }, { view: 'dark', light: 15, face: 'uneasy', stars: 1 }, { view: 'dark', light: 15, face: 'smile', stars: 1, near: 1 }, sea(.42, .7, WIDE, { open: 1 })],
        'opening-popo': [{ view: 'dark', light: 9, blink: 1 }, { view: 'dark', light: 15, face: 'surprise', blink: 1 }, { view: 'dark', light: 15, face: 'pout', stars: 1, blink: 1 }, { view: 'dark', light: 15, face: 'joy', stars: 1, near: 1, blink: 1 }, sea(.42, .7, WIDE, { open: 1, blink: 1 })],
        intro: [sea(.7, .16, [860, 400, 1.12]), null, null, null],
        'departure-ari': [{ view: 'keep' }],
        'departure-popo': [{ view: 'keep' }],
        relight: [null, null, null, null, null, sea(.3, 1.5, [1330, 330, 1.75], { room: 1 }), sea(.3, 1.5, [1330, 330, 1.75], { room: 1 }), sea(.22, 1.5, WIDE, { from: [300, 640, 2.3] }), sea(.22, 1.5), sea(.35, 1.5, [900, 330, 1.5]), { view: 'dark', light: 13, stars: 1 }, { view: 'dark', light: 15, face: 'surprise', stars: 1 }, null],
        'w2-twoApplications': [null, null, null, null, null, null, null, sea(.4, 1, [880, 300, 1.7], { blink: 1 }), sea(.4, 1, [260, 640, 2.2]), null, { view: 'water' }, null, { view: 'dark', light: 21, stars: 1 }, { view: 'dark', light: 24, face: 'touched', stars: 1 }, { view: 'clock' }]
    };
    const cue = emotion => [{ emotion }];
    DreamExpressions.scenes['w2-twoApplications'] = { ...DreamExpressions.scenes['w2-twoApplications'], 5: cue('surprise'), 6: cue('smile'), 7: cue('surprise'), 8: cue('smile'), 11: cue('touched') };
    Object.assign(DreamExpressions.scenes.relight, { 6: cue('surprise'), 8: cue('focus'), 12: cue('uneasy') });
    DreamExpressions.scenes['departure-ari'] = { 0: cue('uneasy') };
    DreamExpressions.scenes['departure-popo'] = { 0: cue('focus') };

    const ease = x => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3, lerp = (a, b, t) => a + (b - a) * t;
    const before = window.createDreamConversation;
    window.createDreamConversation = function (options) {
        const talk = before(options), root = document.getElementById('dialogue'), { settings, images, where } = options;
        const canvas = document.createElement('canvas'), c = canvas.getContext('2d'), bust = document.createElement('canvas'), lamp = document.createElement('canvas');
        canvas.className = 'story-scene'; canvas.setAttribute('aria-hidden', 'true'); root.prepend(canvas);
        bust.width = 440; bust.height = 480;
        let row = null, last = null, time = 0, clock = 0, hero = 'ari', W = 0, H = 0, painting = null, shown = false, first = false;
        const still = () => settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;

        function glow(x, y, r, color, a) {
            if (r <= 0 || a <= 0) return;
            const g = c.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00');
            c.save(); c.globalAlpha *= Math.min(1, a); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
        }
        function smallLight(x, y, size, a = 1) {
            const beat = 1 + .1 * Math.sin(clock * 3.1) + .05 * Math.sin(clock * 11);
            glow(x, y, size * 18 * beat, '#ffcf7a', .36 * a); glow(x, y, size * 6 * beat, '#fff0bd', .85 * a);
            c.save(); c.globalAlpha *= a; c.fillStyle = '#fffbe9'; c.translate(x, y); c.beginPath();
            for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4 - Math.PI / 2, r = size * (i % 2 ? .6 : 1.6) * beat; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); }
            c.fill(); c.restore();
        }
        function dark(o, t) {
            const u = H / 810, x = W * .5, y = H * .37, near = o.near ? 1 + .12 * ease(t / 2.4) : 1;
            c.fillStyle = '#04071a'; c.fillRect(0, 0, W, H);
            if (o.stars) for (let i = 0; i < 70; i++) {
                const q = Math.sin(i * 91.7) * 1e4, r = Math.sin(i * 37.3) * 1e4, a = ease((t - i * .02) / .4) * (.45 + .4 * Math.sin(clock * 1.4 + i));
                c.globalAlpha = Math.max(0, a); c.fillStyle = i % 5 ? '#cfdcff' : '#ffe8b3';
                c.beginPath(); c.arc((q - Math.floor(q)) * W, (r - Math.floor(r)) * H * .8, (1 + i % 3 * .7) * u, 0, 7); c.fill();
            }
            c.globalAlpha = 1;
            const flick = o.blink ? .35 + .65 * Math.max(0, Math.sin(clock * 2.6)) : 1;
            const lit = o.face && figure(o.face, near);
            if (lit) {
                const lx = W * .61, ly = H * .4 + Math.sin(clock * 1.6) * 6 * u, w = lit.width * lit.size, h = lit.height * lit.size;
                c.globalAlpha = ease(t / .9) * (o.blink ? .72 + .28 * flick : 1);
                c.drawImage(lit, lit.x - w * lit.cx, lit.y - h * lit.foot * (1 + Math.sin(clock * 2) * .002), w, h * (1 + Math.sin(clock * 2) * .002)); c.globalAlpha = 1;
                smallLight(lx, ly, o.light * u * near, flick);
            } else smallLight(x, y, o.light * u * Math.min(1, .3 + t), flick * ease(t / 1.2));
        }
        // The keeper in the dark: only what the small light reaches can be seen. Baked again only while the picture comes closer.
        function figure(face, near) {
            const F = DREAM_WINDOWS.size().F, q = F ? .5 : 1, im = DREAM_CAST.person(hero, face, q), b = DREAM_CAST.BODY[hero], id = [hero, face, near.toFixed(3), W, H].join(); if (!im) return null;
            if (lamp.id === id) return lamp;
            const ari = hero === 'ari', size = H * (F ? 1.4 : 1.62) * near / b.h, x = W * (F ? .36 : .37), y = H * (F ? (ari ? 1.36 : 1.42) : ari ? 1.62 : 1.7) * near - (ari ? 0 : 20 * H / 810);
            if (lamp.width !== im.width || lamp.height !== im.height) { lamp.width = im.width; lamp.height = im.height; }
            const l = lamp.getContext('2d'); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'copy'; l.drawImage(im, 0, 0); l.globalCompositeOperation = 'source-atop'; l.scale(q, q);
            const gx = b.cx + (W * .61 - x) / size, gy = b.foot + (H * .4 - y) / size, g = l.createRadialGradient(gx, gy, 20, gx, gy, H * .86 / size * near);
            g.addColorStop(0, 'rgba(255,214,130,.34)'); g.addColorStop(.32, 'rgba(60,44,90,.14)'); g.addColorStop(.72, 'rgba(8,10,36,.72)'); g.addColorStop(1, 'rgba(4,7,26,.95)');
            l.fillStyle = g; l.fillRect(0, 0, im.width / q, im.height / q);
            return Object.assign(lamp, { id, x, y, size: size / q, cx: b.cx * q / im.width, foot: b.foot * q / im.height });
        }
        function soften(b) { const g = b.createLinearGradient(0, 300, 0, 440); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); b.globalCompositeOperation = 'destination-in'; b.fillStyle = g; b.fillRect(0, 0, 440, 480); }
        function kitchen() {
            const im = images.w2Kitchen; c.fillStyle = '#392a21'; c.fillRect(0, 0, W, H);
            if (im?.naturalWidth) { const s = Math.max(W / im.naturalWidth, H / im.naturalHeight); c.drawImage(im, (W - im.naturalWidth * s) / 2, 0, im.naturalWidth * s, im.naturalHeight * s); }
        }
        function seaView(o, t) {
            painting ||= Object.assign(new Image(), { onload: () => { if (shown) paint(); }, src: 'assets/entry-dream-sea.webp' });
            c.fillStyle = '#071233'; c.fillRect(0, 0, W, H);
            if (!painting.naturalWidth) return;
            const k = ease(t / 3.2), from = o.from || (o.open ? [LAMP[0], LAMP[1] + 40, 1.7] : [o.cam[0], o.cam[1], o.cam[2] * 1.05]);
            const cam = o.cam.map((v, i) => lerp(from[i], v, k)), s = Math.max(W / 1671, H / 941) * cam[2];
            const x = Math.min(0, Math.max(W - 1671 * s, W / 2 - cam[0] * s)), y = Math.min(0, Math.max(H - 941 * s, H * .42 - cam[1] * s)), lx = x + LAMP[0] * s, ly = y + LAMP[1] * s;
            c.save();
            if (o.open) { c.fillStyle = '#04071a'; c.fillRect(0, 0, W, H); c.beginPath(); c.arc(lx, ly, 20 + ease((t - .25) / 1.1) * Math.hypot(W, H), 0, 7); c.clip(); }
            c.drawImage(painting, x, y, 1671 * s, 941 * s);
            const dim = o.lamp < .3 ? ease((t - .5) / 1) : 1;
            c.fillStyle = `rgba(6,10,44,${o.night * dim})`; c.fillRect(0, 0, W, H);
            const beat = o.blink ? (Math.sin(clock * 2.6) > -.35 ? 1 : .12) : o.lamp < .3 ? .7 + .3 * Math.sin(clock * 9) * Math.sin(clock * 2.3) : 1, lamp = lerp(1, o.lamp, dim) * beat;
            if (o.lamp > .5) {
                c.save(); c.translate(lx, ly); c.rotate(Math.sin(clock * .35) * .5 - .1); c.globalCompositeOperation = 'lighter';
                for (const dir of [1, -1]) { const g = c.createLinearGradient(0, 0, dir * W * .8, 0); g.addColorStop(0, `rgba(255,232,170,${Math.min(.55, .32 * lamp)})`); g.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = g; for (const wide of [95, 62, 30]) { c.globalAlpha = .5; c.beginPath(); c.moveTo(0, -4 * s); c.lineTo(dir * W * .8, -wide * s); c.lineTo(dir * W * .8, wide * s); c.lineTo(0, 4 * s); c.fill(); } }
                c.restore();
            }
            glow(lx, ly, 150 * s, '#ffd98a', .75 * lamp); glow(lx, ly, 34 * s, '#fff6d8', .95 * lamp);
            if (o.room) room(t);
            c.restore();
        }
        // A waking room seen for a moment in the cloud: an old diary and one new line.
        function room(t) {
            const u = H / 810, a = ease((t - .4) / 1.1), x = W * .5, y = H * .33;
            c.save(); c.globalAlpha = a; glow(x, y, 520 * u, '#ffe9c0', .8);
            for (const [dx, dy, r] of [[-250, 40, 120], [-150, -70, 150], [0, -90, 170], [160, -70, 150], [255, 35, 125], [120, 90, 150], [-110, 95, 150], [0, 20, 220]]) { const px = x + (dx + Math.sin(clock * .5 + dx) * 6) * u, py = y + dy * u, g = c.createRadialGradient(px, py, r * u * .35, px, py, r * u); g.addColorStop(0, '#fff6e2'); g.addColorStop(1, '#fff1d600'); c.fillStyle = g; c.fillRect(px - r * u, py - r * u, r * 2 * u, r * 2 * u); } c.translate(x, y); c.scale(u, u); c.rotate(-.05);
            c.shadowColor = '#5a3c2a88'; c.shadowBlur = 24; c.shadowOffsetY = 10; c.fillStyle = '#8c5a3e'; c.beginPath(); c.roundRect(-196, -112, 392, 232, 12); c.fill(); c.shadowColor = 'transparent';
            for (const side of [-1, 1]) {
                const g = c.createLinearGradient(0, 0, side * 186, 0); g.addColorStop(0, '#dcc7a0'); g.addColorStop(.14, '#fbf1d8'); g.addColorStop(1, '#fff9e8');
                c.fillStyle = g; c.beginPath(); c.roundRect(side < 0 ? -186 : 0, -104, 186, 214, 7); c.fill();
                c.strokeStyle = '#c9b48d66'; c.lineWidth = 1.5; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(side < 0 ? -170 : 18, -72 + i * 26); c.lineTo(side < 0 ? -18 : 170, -72 + i * 26); c.stroke(); }
            }
            c.lineCap = 'round'; c.lineWidth = 2.6; c.strokeStyle = '#8f7f72aa';
            const words = (x0, y0, x1, part) => { c.beginPath(); for (let q = x0, on = false; q <= x0 + (x1 - x0) * part; q += 3) { const gap = Math.sin(q * .13) > .86; if (gap) { on = false; continue; } const yy = y0 + Math.sin(q * .9) * 3.2 + Math.sin(q * .37) * 2.4; on ? c.lineTo(q, yy) : c.moveTo(q, yy); on = true; } c.stroke(); };
            for (let i = 0; i < 5; i++) words(-166, -78 + i * 26, -30 - i * 17 % 50, 1);
            const part = ease((t - 1.3) / 2.6); c.strokeStyle = '#3e4c86'; c.lineWidth = 3.2; if (part) words(24, -78, 158, part);
            const px = 24 + 134 * part; c.translate(px, -80); c.rotate(.62); c.fillStyle = '#f0b64e'; c.fillRect(-5, -92, 10, 76); c.fillStyle = '#f6dfb8'; c.beginPath(); c.moveTo(-5, -16); c.lineTo(5, -16); c.lineTo(0, 0); c.fill(); c.fillStyle = '#e58f86'; c.fillRect(-5, -102, 10, 11);
            c.restore();
        }
        function water(t) {
            const u = H / 810, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1638'); g.addColorStop(1, '#0c3350'); c.fillStyle = g; c.fillRect(0, 0, W, H);
            const h = 600 * u, w = h * 440 / 480, x = W / 2 - w / 2, y = H * .04;
            if (DreamExpressions.draw(bust, hero, 'uneasy', images)) {
                const b = bust.getContext('2d'); b.save(); soften(b); b.restore();
                c.save(); c.globalAlpha = .85 * ease(t / 1.6);
                for (let i = 0; i < 96; i++) c.drawImage(bust, 0, i * 5, 440, 5, x + Math.sin(i * .33 + clock * 1.6) * (2 + i * .07) * u, y + i * h / 96, w, h / 96 + 1);
                c.restore();
            }
            c.fillStyle = '#0b254466'; c.fillRect(0, 0, W, H); c.strokeStyle = '#bfe6ee'; c.lineWidth = 1.6 * u;
            for (let i = 0; i < 3; i++) { const q = ((clock * .16 + i / 3) % 1); c.globalAlpha = .34 * (1 - q); c.beginPath(); c.ellipse(W / 2, H * .4, 90 * u + q * W * .42, 22 * u + q * H * .2, 0, 0, 7); c.stroke(); }
            c.globalAlpha = 1;
        }
        function stopped(t) {
            const u = H / 810, tick = t < .55 ? 0 : t < 1.1 ? 1 : 2, moved = t - (tick === 1 ? .55 : 1.1), swing = tick ? Math.exp(-moved * 14) * Math.sin(moved * 70) * .05 : 0;
            c.fillStyle = '#03040c'; c.fillRect(0, 0, W, H); c.save(); c.translate(W / 2, H * .37); c.scale(u, u); glow(0, 0, 270, '#5872b8', .28);
            c.strokeStyle = '#8791b8'; for (let i = 0; i < 12; i++) { c.lineWidth = i % 3 ? 3 : 6; c.save(); c.rotate(i * Math.PI / 6); c.beginPath(); c.moveTo(0, -178); c.lineTo(0, i % 3 ? -166 : -156); c.stroke(); c.restore(); }
            c.rotate(-.42 + tick * .105 + swing); c.fillStyle = '#e9d8ab'; c.beginPath(); c.moveTo(-6, 26); c.lineTo(-3, -140); c.lineTo(0, -154); c.lineTo(3, -140); c.lineTo(6, 26); c.fill(); c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.restore();
        }
        // The light settles into the star on the keeper's bag.
        function keep(t) {
            const at = where?.(); if (!at) return;
            const q = ease(t / 1.1), x = lerp(W * .5, at.x * W, q), y = lerp(H * .3, at.y * H, q) - Math.sin(q * Math.PI) * H * .06, u = H / 810;
            smallLight(x, y, lerp(13, 5, q) * u, t < 1.1 ? 1 : Math.max(0, 1 - (t - 1.5) / .5));
            if (t > 1.1) { const z = (t - 1.1) / .6; glow(x, y, 130 * u, '#ffe39a', 1 - z); c.save(); c.globalAlpha = Math.max(0, 1 - z); c.strokeStyle = '#fff4c8'; c.lineWidth = 3 * u; c.beginPath(); c.arc(x, y, (12 + 60 * ease(z)) * u, 0, 7); c.stroke(); c.restore(); }
        }
        const views = { dark, sea: seaView, water: (o, t) => water(t), clock: (o, t) => stopped(t), kitchen, keep: (o, t) => keep(t) };
        function paint() {
            const w = root.offsetWidth, h = root.offsetHeight, q = Math.min(1, 1600 / w);
            if (w !== W || h !== H) { W = w; H = h; canvas.width = Math.round(w * q); canvas.height = Math.round(h * q); }
            c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); c.clearRect(0, 0, W, H);
            const k = still() ? 1 : Math.min(1, time / .55);
            if (last && k < 1) { c.globalAlpha = row ? 1 : 1 - k; views[last.view](last, 99); c.globalAlpha = 1; }
            if (row) {
                if (!last || k === 1 || row.open) views[row.view](row, still() ? 99 : time);
                else { // Fade the new picture over the old one.
                    fade ||= document.createElement('canvas'); if (fade.width !== canvas.width || fade.height !== canvas.height) { fade.width = canvas.width; fade.height = canvas.height; }
                    const f = fade.getContext('2d'); f.globalCompositeOperation = 'copy'; f.drawImage(canvas, 0, 0);
                    c.clearRect(0, 0, W, H); views[row.view](row, time); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - k; c.drawImage(fade, 0, 0); c.restore();
                }
            }
        }
        let fade = null;
        return {
            ...talk,
            render(data) {
                const next = rows[data.key]?.[data.at ?? data.index] || (data.replay && !['w2-twoApplications'].includes(data.key) ? sea(.25, 1) : data.replay && data.index !== 4 ? { view: 'kitchen' } : null);
                last = data.index ? row : null; row = next; first = data.key.startsWith('opening'); hero = data.active; time = 0;
                if (row?.view === 'sea' && last?.view === 'sea' && String(row.cam) === String(last.cam) && !row.open && !row.from) time = last.at || 0;
                canvas.hidden = !row && !last; shown = !canvas.hidden;
                root.classList.toggle('story-picture', !!row && row.view !== 'keep');
                talk.render({ ...data, picture: !!row && row.view !== 'keep' });
                if (shown) paint();
            },
            update(dt) { talk.update(dt); if (!shown) return; clock += still() ? 0 : dt; time += dt; if (row) row.at = time; if (still() && time > .1) return; paint(); },
            // True while the picture hides the whole world behind it.
            covers: () => shown && !!row && row.view !== 'keep',
            // Music steps back while the light is alone, and stops for the question nobody can answer.
            hush: () => row?.view === 'water' || row?.view === 'clock' ? 0 : row?.view === 'dark' && !first ? .3 : 1,
            // The very first story: only the sea until it comes into sight.
            score: () => first && row ? row.view === 'dark' ? 'alone' : 'sea' : '',
            waves: () => row?.view === 'sea' ? window.DREAM_SOUNDS.waves.sea : first && row ? window.DREAM_SOUNDS.waves.dark : 0
        };
    };
})();
