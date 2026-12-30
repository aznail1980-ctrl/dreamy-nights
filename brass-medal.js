'use strict';
/* The medals of the star chart (moon · sea · wind) and of the bell that lights the lighthouse (moon · star · home): brass, cut by hand,
   blue enamel in the cuts. DREAM_MEDAL(name, lit) → a picture's address.
   Drawn once from code, no picture files. The light comes from the upper left, as on the brass pipes of the waterway. */
window.DREAM_MEDAL = (() => {
    const N = 336, C = N / 2, TAU = Math.PI * 2, kept = {};
    const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    const make = draw => { const k = document.createElement('canvas'); k.width = k.height = N; draw(k.getContext('2d')); return k; };
    const line = (g, stops, a = [40, 20], b = [290, 316]) => { const d = g.createLinearGradient(...a, ...b); stops.forEach(([at, color]) => d.addColorStop(at, color)); return d; };
    const disc = (g, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(C, C, r, 0, TAU); g.fill(); };
    const star = (g, x, y, r, rot = 0) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .46 : r, a = rot - Math.PI / 2 + i * Math.PI / 5; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
    // One cut of the graver: thin, full, thin again.
    const cut = (g, pts, w, head = .5) => {
        const P = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b, c, d] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]]; for (let k = 0; k < 12; k++) { const t = k / 12, f = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3); P.push([f(0), f(1)]); } } P.push(pts[pts.length - 1]);
        const L = [], R = []; P.forEach((p, i) => { const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], n = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, u = i / (P.length - 1), z = w * .5 * Math.sin(Math.PI * u ** (Math.log(.5) / Math.log(head))) ** .62 * (.94 + .12 * rnd(i, w)); L.push([p[0] - (q[1] - o[1]) / n * z, p[1] + (q[0] - o[0]) / n * z]); R.unshift([p[0] + (q[1] - o[1]) / n * z, p[1] - (q[0] - o[0]) / n * z]); });
        g.beginPath(); [...L, ...R].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill();
    };
    const SIGN = {
        moon(g) { // a sleeping crescent and its stars
            g.beginPath(); g.arc(160, 170, 76, .30, TAU - 1.02); g.bezierCurveTo(152, 118, 134, 146, 140, 178); g.bezierCurveTo(146, 212, 188, 226, 232.6, 192.5); g.closePath(); g.fill();
            star(g, 206, 146, 21, .15); star(g, 238, 112, 11, -.2); star(g, 188, 190, 9, .4); star(g, 246, 156, 7);
        },
        star(g) { // a star big enough to warm the hands on, and its sparks
            star(g, 168, 170, 92); for (const [x, y, r, a] of [[104, 108, 12, .2], [232, 108, 12, -.2], [168, 252, 12, 0], [92, 216, 8, -.3], [244, 216, 8, .3]]) star(g, x, y, r, a);
        },
        home(g) { // the house beside the lighthouse, its lamp burning
            const shape = (...p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fill(); };
            shape([70, 176], [84, 158], [134, 108], [150, 122], [150, 104], [166, 104], [166, 137], [188, 160], [200, 176]); shape([88, 182], [184, 182], [184, 246], [88, 246]);
            shape([208, 162], [248, 162], [256, 246], [200, 246]); shape([213, 156], [213, 134], [243, 134], [243, 156]); shape([206, 128], [228, 96], [250, 128]);
            cut(g, [[252, 138], [262, 132], [270, 122]], 9, .3); cut(g, [[205, 138], [195, 130], [189, 118]], 9, .3); cut(g, [[74, 262], [120, 256], [176, 264], [226, 256], [262, 258]], 10);
        },
        sea(g) { // one great wave curling over two long swells
            g.beginPath(); g.moveTo(78, 206); g.bezierCurveTo(104, 200, 116, 170, 130, 146); g.bezierCurveTo(150, 108, 198, 92, 230, 120); g.bezierCurveTo(256, 144, 246, 180, 216, 180); g.bezierCurveTo(196, 180, 186, 162, 197, 149); g.bezierCurveTo(206, 139, 221, 145, 220, 156);
            g.bezierCurveTo(226, 138, 206, 126, 190, 134); g.bezierCurveTo(166, 146, 168, 184, 200, 200); g.bezierCurveTo(222, 211, 244, 208, 258, 200); g.bezierCurveTo(250, 220, 218, 230, 180, 222); g.bezierCurveTo(140, 214, 104, 218, 78, 206); g.closePath(); g.fill();
            cut(g, [[92, 238], [124, 228], [160, 242], [200, 250], [242, 232]], 13); cut(g, [[122, 260], [152, 254], [182, 266], [216, 260]], 10);
            for (const [x, y, r] of [[214, 98, 6], [236, 100, 4.5], [250, 118, 5], [196, 88, 4]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
        },
        wind(g) { // three gusts that curl at the end, carrying leaves
            const curl = (x, y, r, dir, from, turns) => Array.from({ length: 11 }, (_, i) => { const u = i / 10, a = from + dir * u * turns * TAU, q = r * (1 - .74 * u); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; });
            cut(g, [[78, 152], [112, 140], [150, 148], [186, 146], ...curl(200, 116, 30, -1, Math.PI / 2, .98)], 17, .42);
            cut(g, [[70, 186], [108, 174], [152, 184], [196, 182], [226, 180], ...curl(234, 206, 27, 1, -Math.PI / 2, .98).slice(1)], 18, .45);
            cut(g, [[92, 218], [122, 208], [150, 216], ...curl(168, 240, 23, 1, -Math.PI / 2, .95)], 14, .42);
            for (const [x, y, a, s] of [[122, 110, -.5, 1], [250, 152, .3, .8], [212, 256, -.2, .85]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(-17, 4); g.bezierCurveTo(-8, -14, 10, -13, 18, -5); g.bezierCurveTo(11, 9, -6, 13, -17, 4); g.fill(); g.restore(); }
        } };
    // What a graver leaves inside the shapes: kept as brass, not cut.
    const VEIN = {
        moon(g) { cut(g, [[122, 118], [103, 146], [101, 182], [116, 214], [146, 234]], 5.6, .4); cut(g, [[140, 124], [124, 142], [117, 164]], 4.6); for (const [x, y, a, b] of [[126, 190, 8, 6.4], [148, 214, 5.4, 4.4], [172, 226, 6.4, 4.6]]) { g.beginPath(); g.ellipse(x, y, a, b, .5, 0, TAU); g.fill(); } },
        star(g) { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU; cut(g, [[168 + Math.cos(a) * 9, 170 + Math.sin(a) * 9], [168 + Math.cos(a) * 40, 170 + Math.sin(a) * 40], [168 + Math.cos(a) * 74, 170 + Math.sin(a) * 74]], 6, .3); } },
        home(g) { // a door left open, a round window, the lamp behind its glass
            g.beginPath(); g.moveTo(122, 246); g.lineTo(122, 218); g.arc(136, 218, 14, Math.PI, 0); g.lineTo(150, 246); g.closePath(); g.fill(); for (const [x, y, r] of [[136, 158, 10], [228, 145, 6.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
            cut(g, [[206, 190], [228, 194], [250, 190]], 8); cut(g, [[203, 220], [228, 224], [253, 220]], 8);
        },
        sea(g) { cut(g, [[126, 192], [146, 156], [176, 122], [212, 114]], 5.4); cut(g, [[144, 200], [156, 168], [176, 136], [204, 124]], 4.4); },
        wind(g) { for (const [x, y, a, s] of [[122, 110, -.5, 1], [250, 152, .3, .8], [212, 256, -.2, .85]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); cut(g, [[-12, 2], [0, -2], [12, -3]], 3); g.restore(); } } };

    function draw(kind, lit) {
        const sign = make(g => { g.fillStyle = '#000'; SIGN[kind](g); g.globalCompositeOperation = 'destination-out'; VEIN[kind](g); });
        const part = (paint, ...steps) => make(g => { g.drawImage(sign, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = paint; g.fillRect(0, 0, N, N); for (const s of steps) s(g); });
        const B = lit ? { hi: '#FFF6CF', a: '#F6C75E', b: '#CE8A2C', c: '#84480F', ink: '#3E2208' } : { hi: '#F6DDA0', a: '#D2A24E', b: '#9C6C2C', c: '#5E3C18', ink: '#22140C' };
        return make(g => {
            disc(g, 166, B.ink);
            // the outer band, round in section, with the marks of an old sky dial
            disc(g, 161, line(g, [[0, B.hi], [.24, B.a], [.52, B.b], [.78, B.c], [1, B.a]]));
            for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, big = i % 6 === 0, r0 = big ? 139 : 145; for (const [o, col, w] of [[.9, B.hi, 1.6], [0, B.ink, big ? 3 : 1.8]]) { g.strokeStyle = col; g.lineWidth = w; g.globalAlpha = o ? .6 : .85; g.beginPath(); g.moveTo(C + Math.cos(a) * r0 + o, C + Math.sin(a) * r0 + o); g.lineTo(C + Math.cos(a) * 154 + o, C + Math.sin(a) * 154 + o); g.stroke(); } } g.globalAlpha = 1;
            // the step down, and the second band
            disc(g, 135, B.ink); disc(g, 132, line(g, [[0, B.c], [.3, B.b], [.7, B.a], [1, B.hi]])); disc(g, 125, line(g, [[0, B.hi], [.35, B.a], [1, B.b]])); disc(g, 120, B.ink);
            // the face: beaten, a little hollow, so it is dark under the upper edge
            g.save(); g.beginPath(); g.arc(C, C, 117.5, 0, TAU); g.clip(); { const d = g.createRadialGradient(196, 206, 10, C, C, 122); d.addColorStop(0, B.a); d.addColorStop(.62, B.b); d.addColorStop(1, B.c); g.fillStyle = d; g.fillRect(0, 0, N, N); }
            for (let i = 0; i < 260; i++) { const r = Math.sqrt(rnd(i, 1)) * 116, a = rnd(i, 2) * TAU, x = C + Math.cos(a) * r, y = C + Math.sin(a) * r, s = 4 + 7 * rnd(i, 3); g.globalAlpha = .06 + .09 * rnd(i, 4); g.fillStyle = B.hi; g.beginPath(); g.ellipse(x + 1.6, y + 1.8, s, s * .8, rnd(i, 5) * 3, 0, TAU); g.fill(); g.fillStyle = B.c; g.beginPath(); g.ellipse(x, y, s * .92, s * .72, rnd(i, 5) * 3, 0, TAU); g.fill(); }
            g.globalAlpha = .7; { const d = g.createRadialGradient(C + 9, C + 11, 96, C + 9, C + 11, 128); d.addColorStop(0, 'rgba(34,18,8,0)'); d.addColorStop(1, 'rgba(34,18,8,.95)'); g.fillStyle = d; g.fillRect(0, 0, N, N); } g.globalAlpha = 1;
            if (lit) { g.save(); g.globalCompositeOperation = 'lighter'; g.shadowColor = '#FFB03A'; g.shadowBlur = 20; for (let i = 0; i < 2; i++) g.drawImage(part('#5A2E06'), 0, 0); g.restore(); }
            // the sign: a bright lip below, a dark lip above, enamel lying in the cut
            g.globalAlpha = .95; g.drawImage(part(B.hi), 2.6, 3.2); g.globalAlpha = lit ? 1 : .75; g.drawImage(part(lit ? '#6E3A0A' : B.c), -2, -2.4); if (lit) g.drawImage(part('#6E3A0A'), 1.6, -1.6); g.globalAlpha = 1;
            g.drawImage(part(lit ? line(g, [[0, '#FFF1BE'], [.45, '#FFFFF8'], [1, '#FFEFB4']]) : line(g, [[0, '#14285C'], [.55, '#2F5CB0'], [1, '#5E93DC']]),
                q => { q.globalCompositeOperation = 'source-atop'; q.shadowColor = lit ? '#E08A22' : '#060C26'; q.shadowBlur = lit ? 6 : 9; q.shadowOffsetX = lit ? 2 : 5; q.shadowOffsetY = lit ? 2.6 : 6; const out = make(h => { h.fillStyle = '#000'; h.fillRect(0, 0, N, N); h.globalCompositeOperation = 'destination-out'; h.drawImage(sign, 0, 0); }); q.drawImage(out, 0, 0); q.drawImage(out, 0, 0); }), 0, 0);
            g.restore();
            for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, x = C + Math.cos(a) * 147, y = C + Math.sin(a) * 147; g.fillStyle = B.ink; g.beginPath(); g.arc(x, y, 8.6, 0, TAU); g.fill(); const d = g.createRadialGradient(x - 2.5, y - 3, .5, x, y, 7); d.addColorStop(0, '#FFF9DF'); d.addColorStop(.4, B.a); d.addColorStop(1, B.c); g.fillStyle = d; g.beginPath(); g.arc(x, y, 6.6, 0, TAU); g.fill(); }
            // the light sliding over the polished band
            g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [r, a0, a1, w, al] of [[156, 3.5, 4.5, 3.4, .75], [129, 3.65, 4.3, 2.6, .55], [156, .45, .95, 2.6, .4]]) { g.strokeStyle = `rgba(255,246,214,${al})`; g.lineWidth = w; g.beginPath(); g.arc(C, C, r, a0, a1); g.stroke(); }
        });
    }
    return (kind, lit) => kept[kind + !!lit] ||= draw(kind, !!lit).toDataURL('image/png');
})();
