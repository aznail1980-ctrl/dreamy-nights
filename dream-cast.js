'use strict';
/* The two keepers as pictures: a round face for medals and the big figure of a talk, both with the same ten feelings. */
window.DREAM_CAST = (() => {
    const EMO = { ari: { smile: 0, joy: 1, surprise: 2, focus: 3, laugh: 4, pout: 5, touched: 6, silly: 7, rest: 8, wink: 9, uneasy: 0 }, popo: { joy: 0, focus: 1, surprise: 2, pout: 3, laugh: 4, uneasy: 5, touched: 6, rest: 7, wink: 8, smile: 0 } };
    // One face on the sheet: x, y, w, h and the middle of its eyes.
    const FACE = { ari: [[69, 10, 348, 396, 243, 285], [452, 10, 348, 396, 626, 285], [830, 10, 345, 396, 1002.5, 285], [1202, 10, 346, 396, 1375, 285], [1567, 10, 348, 396, 1741, 285], [66, 407, 341, 373, 236.5, 662], [454, 410, 344, 370, 626, 662], [831, 409, 342, 371, 1002, 662], [1196, 410, 332, 370, 1362, 662], [1581, 410, 340, 370, 1751, 662]], popo: [] };
    for (let i = 0; i < 9; i++) { const x = [11, 428, 845][i % 3], y = [23, 439, 855][i / 3 | 0]; FACE.popo.push([x, y, 396, 367, x + 198.3, y + 213]); }
    // The big picture takes its head from the sheet of faces: lowest and rightmost edge of the head, size, where it sits, and the middle, feet and height of the body.
    const BODY = { ari: { im: 'ariF', cut: 712, right: 995, k: 1.62, x: 472, y: 583, cx: 478, foot: 1435, h: 1281 }, popo: { im: 'popoF', cut: 486, right: 858, k: 1.5, x: 560, y: 348, cx: 560, foot: 1271, h: 1234 } };
    const FILES = { ariE: 'expressions/ariExpressionsV410.webp', popoE: 'expressions/popoExpressionsV410.webp', ariF: 'ariPortraitV443.webp', popoF: 'popoFrontV41.webp' }, IMG = {}, made = {};
    const art = name => { if (!IMG[name]) { IMG[name] = new Image(); IMG[name].src = 'assets/' + FILES[name]; } return IMG[name]; };
    const cell = (who, emo) => FACE[who][EMO[who][emo] ?? 0];
    function face(canvas, who, emo = 'smile') {
        const id = who + emo, im = art(who + 'E'); if (canvas.face === id) return;
        if (!im.complete) { canvas.face = ''; im.addEventListener('load', () => { if (!canvas.face) face(canvas, who, emo); }, { once: true }); return; }
        canvas.face = id;
        const f = cell(who, emo), x = canvas.getContext('2d'), W = canvas.width, g = x.createRadialGradient(W * .4, W * .3, 0, W / 2, W / 2, W * .6), ari = who === 'ari', s = W / (ari ? 330 : 372);
        g.addColorStop(0, ari ? '#4e7bb0' : '#3f8f96'); g.addColorStop(1, '#12284e'); x.fillStyle = g; x.fillRect(0, 0, W, W);
        x.drawImage(im, f[0], f[1], f[2], f[3], W / 2 - (f[4] - f[0]) * s, W / 2 - (f[5] - f[1] - (ari ? 62 : 22)) * s, f[2] * s, f[3] * s);
    }
    // Head and shoulders as they are on the sheet, without a round frame.
    function bust(canvas, who, emo) {
        const im = art(who + 'E'), f = cell(who, emo); canvas.width = f[2]; canvas.height = f[3];
        if (im.complete) canvas.getContext('2d').drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); else im.addEventListener('load', () => bust(canvas, who, emo), { once: true });
    }
    // The same picture in the shade: the one who listens.
    function dim(id, im, box) {
        const [x, y, w, h] = box || [0, 0, im.naturalWidth || im.width, im.naturalHeight || im.height], m = document.createElement('canvas'), c = m.getContext('2d');
        if (made[id = 'dim ' + id]) return made[id];
        m.width = w; m.height = h; c.drawImage(im, x, y, w, h, 0, 0, w, h);
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(12,18,56,.52)'; c.fillRect(0, 0, w, h);
        return keep(id, m);
    }
    function keep(id, m) { const old = Object.keys(made); if (old.length > 8) delete made[old[0]]; return made[id] = m; }
    // Half size on a phone. Only the last few pictures are kept. Behind the other keeper the hammer is put away.
    function person(who, emo, q = 1, behind = false, shade = false) {
        if (shade) { const im = person(who, emo, q, behind); return im && dim(who + emo + q + behind, im); }
        const id = who + emo + q + behind, b = BODY[who], im = art(b.im), e = art(who + 'E'); if (made[id]) return made[id];
        if (!im.complete || !e.complete) return null;
        const f = cell(who, emo), m = document.createElement('canvas'), x = m.getContext('2d'); m.width = Math.ceil(im.width * q); m.height = Math.ceil(im.height * q); x.scale(q, q);
        x.drawImage(e, f[0], f[1], f[2], f[3], b.x - (f[4] - f[0]) * b.k, b.y - (f[5] - f[1]) * b.k, f[2] * b.k, f[3] * b.k);
        x.drawImage(im, 0, b.cut, im.width, im.height - b.cut, 0, b.cut, im.width, im.height - b.cut);
        if (b.right < im.width) x.drawImage(im, b.right, 0, im.width - b.right, b.cut, b.right, 0, im.width - b.right, b.cut);
        if (behind) x.clearRect(870, 0, 400, 880);
        return keep(id, m);
    }
    return { face, bust, person, dim, BODY, warm: who => [who + 'E', BODY[who].im].map(art) };
})();
