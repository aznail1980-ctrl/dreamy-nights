'use strict';
/* Five short scenes that are not menus: waking up after a fall, a new dream, the first choice of sound, the star chart and the waterway.
   No box around them — a picture (canvas, dream-windows.js) and a few words. Places are written for 1440 x 810, and 852 x 393 on a phone; spot() fits them to the screen. */
window.DREAM_SMALL = (() => {
    const W = window.DREAM_WINDOWS, U = window.DREAM_BENCH, B = W.brush, { icon: mark, at, pill } = window.DREAM_WINDOW_UI, D = Math.PI / 180;
    const FILES = { shelter: 'pet-dream-shelter.webp', quilt: 'wake-quilt.webp', ariShut: 'wake-ari-shut.webp', ariOpen: 'wake-ari-open.webp', popoShut: 'wake-popo-shut.webp', popoOpen: 'wake-popo-open.webp', sea: 'entry-dream-sea.webp', water: 'backdrop-waterway-v49.webp', kit: 'harborKitV49.webp', quest: 'questPropsV44.webp' };
    const fit = () => { const { W: w, H, F } = B.L; return Math.min(w / (F ? 852 : 1440), H / (F ? 393 : 810)); };
    const spot = ([x, y]) => { const { W: w, H, F } = B.L, k = fit(); return [w / 2 + (x - (F ? 426 : 720)) * k, H / 2 + (y - (F ? 196.5 : 405)) * k]; };
    const pic = (name, x, y, w) => { const im = B.art(name); B.c.drawImage(im, x, y, w, w * im.height / im.width); };
    const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)], on = (id, f) => { const e = $(id); if (e) e.onclick = f; };
    // What comes a moment later. Touching anything calls it off; so does leaving the window.
    let waits = [];
    const later = (api, sec, f) => { const kind = api.modalKind; waits.push(setTimeout(() => api.modalKind === kind && f(), sec * 1000)); }, calm = () => { waits.forEach(clearTimeout); waits = []; };

    /* ── awake: the basket, a band of morning, and the eyes open ── */
    W.add('fail', FILES, () => ['shelter', 'quilt', B.S.h + 'Shut', B.S.h + 'Open'], () => {
        const c = B.c, { W: w, H, F } = B.L, t = B.t, z = F ? .83 : 1.06, cx = F ? (w - 416) * .51 : w * .31, y = H - (F ? 71 : 118), ox = cx - 765 * z, oy = y - 792 * z;
        const ari = B.S.h === 'ari', s = (ari ? (F ? 251 : 430) / 332 : (F ? 295 : 505) / 398), pop = B.seg(t, .62, 1.1), breath = B.still ? 0 : .5 - .5 * Math.cos(Math.max(0, t - 1.2) / 3.4 * Math.PI * 2);
        B.fill('#0b1730'); pic('shelter', ox, oy, 1536 * z);
        if (!F) { c.fillStyle = B.line(0, 0, 0, 300, [[0, '#0b1730'], [.42, '#0b1730'], [1, 'rgba(11,23,48,0)']]); c.fillRect(0, 0, w, 300); } // no window over a bed
        c.save(); c.translate(cx, y + (F ? 16 : 26)); c.scale(1 + .004 * breath, (1 + .012 * breath) * (t < .62 ? 1 : 1 - .045 * (1 - pop) * Math.cos(pop * 9)));
        pic(B.S.h + (t < .62 ? 'Shut' : 'Open'), -(ari ? 166 : 199) * s, -(ari ? 368 : 357) * s, (ari ? 332 : 398) * s); c.restore();
        pic('quilt', ox + 350 * z, oy + 560 * z, 830 * z);
        B.fill(B.line(0, 0, w, 0, F ? [[.38, 'rgba(11,23,48,0)'], [.58, 'rgba(11,23,48,.91)'], [1, 'rgba(11,23,48,.96)']] : [[.42, 'rgba(11,23,48,0)'], [.6, 'rgba(11,23,48,.85)'], [.8, '#0b1730']]));
        c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .06 + .8 * (1 - B.out(B.seg(t, .28, 1))); B.fill('#0a1236'); c.restore();
        const b = B.seg(t, .12, 1.12);
        if (b > 0 && b < 1) { const r = w * .35; c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = .9 * Math.min(1, b / .3) * Math.min(1, (1 - b) / .5); c.translate(w * (-.3 + 1.6 * B.inOut(b)), H / 2); c.rotate(18 * D); c.fillStyle = B.line(-r, 0, r, 0, [[0, 'rgba(255,233,160,0)'], [.45, 'rgba(255,233,160,.66)'], [.5, 'rgba(255,246,216,.8)'], [.55, 'rgba(255,233,160,.66)'], [1, 'rgba(255,233,160,0)']]); c.fillRect(-r, -H, r * 2, H * 2); c.restore(); }
    });
    // o = { hero, stage (of a great worry, or 0), memories, freed, light, where (it goes on), retry, leave }
    function fail(api, o) {
        const { W: w, H, F } = W.size(), x = F ? w - 416 : w * .564, top = (H - (F ? 393 : 810)) / 2, f = window.DREAM_PURIFICATION.forms.shoreSnail.frames[1];
        const kept = [['<img src="assets/item-letter.webp" alt="">', o.memories, '반짝 기억'], [`<svg viewBox="${f.join(' ')}" aria-hidden="true"><image href="assets/coastalCrittersV422.webp" width="1393" height="1129"/></svg>`, o.freed, '정화한 마음'], [mark('star'), o.light, '꿈빛']];
        W.show(api, 'fail', '꿈에서 깼어요!', `<h1 class="woke"${at({ left: x, top: top + (F ? 56 : 206), i: 0 })}>꿈에서 깼어요!</h1>
            ${o.stage ? `<p class="stage3"${at({ left: x, top: top + (F ? 98 : 288), i: 1 })}>${[1, 2, 3].map(i => `<i class="${i <= o.stage ? 'on' : ''}">${mark('star')}</i>`).join('')}${['첫', '두', '세'][o.stage - 1]} 번째 단계까지 갔어요.</p>` : ''}
            <p class="still"${at({ left: x, top: top + (F ? 126 : 336), i: 2 })}>찾아낸 기억과 정화한 마음은 그대로 남아 있어요.</p>
            <div class="kept"${at({ left: x + (F ? 5 : 8), top: top + (F ? 156 : 386), i: 3 })}>${kept.map(([pic, n, name]) => `<div>${pic}<span><b class="num">${n}</b><small>${name}</small></span></div>`).join('')}</div>
            <p class="again jua"${at({ left: x, top: top + (F ? 212 : 480), i: 4 })}>다시 잠들까요?${o.where ? `<small>다시 시작할 곳 · ${o.where}</small>` : ''}</p>
            <div class="row0"${at({ left: x - (F ? 2 : 4), top: top + (F ? 246 : 536), i: 0 })}>${U.gold('retry', '다시 꿈꾸기')}${pill('id="failTitle"', '타이틀로')}</div>`, { scene: { h: o.hero }, focus: '#retry', redraw: () => fail(api, o) });
        on('retry', o.retry); on('failTitle', o.leave);
    }

    /* ── over the night sea ── */
    for (const kind of ['new', 'soundChoice']) W.add(kind, {}, () => ['sea'], () => {
        const { W: w, H } = B.L, im = B.art('sea'), z = Math.max(w / im.width, H / im.height) * 1.03; B.c.drawImage(im, (w - im.width * z) / 2, (H - im.height * z) / 2, im.width * z, im.height * z); B.fill('rgba(10,18,58,.8)'); B.dust(16);
    });
    const busts = () => all('[data-bust]').forEach(e => window.DREAM_CAST.bust(e, ...e.dataset.bust.split(' ')));
    // The record that would be gone is shown as a card; it pales while the hand is on 'a new patrol'.
    function fresh(api, o) {
        const { W: w, H, F } = W.size(), b = F ? [630, 300] : [930, 470];
        W.show(api, 'new', '새로운 꿈을 시작할까요?', `<div class="plate2"${at({ left: (w - b[0]) / 2, top: (H - b[1]) / 2, i: 0 })}><i class="jr"></i><h2>새로운 꿈을 시작할까요?</h2>
            <div class="rec"><div><canvas data-bust="${o.hero} smile"></canvas><span><b>${o.name}</b><small>${o.line}</small></span></div></div>
            <p>현재 순찰의 진행 기록이 새 기록으로 바뀝니다.<br>이어서 진행하려면 돌아가기를 눌러주세요.</p><div class="row0">${U.gold('cancelNew', '돌아가기')}${pill('id="confirmNew"', '새 순찰 시작')}</div></div>`, { scene: { h: o.hero }, focus: '#cancelNew', redraw: () => fresh(api, o) });
        busts(); on('cancelNew', o.back); on('confirmNew', o.go);
    }
    // The keeper of now smiles with sound; the other one sleeps without.
    function sound(api, o) {
        const { W: w, H, F } = W.size(), a = o.hero, b = a === 'ari' ? 'popo' : 'ari', top = (H - (F ? 393 : 810)) / 2, side = F ? w * .14 : w * .208;
        const one = (id, on, who, emo, sign, name, line) => `<button type="button" class="press${on ? ' on' : ''}" id="${id}"><canvas data-bust="${who} ${emo}"></canvas><i>${mark(sign)}</i><span><b>${name}</b><small>${line}</small></span></button>`;
        W.show(api, 'soundChoice', '소리와 함께 꿈길을 걸을까요?', `<h2 class="ask2 jua"${at({ left: 0, width: w, top: top + (F ? 30 : 136), i: 0 })}>소리와 함께 꿈길을 걸을까요?</h2><p class="sh mid"${at({ left: 0, width: w, top: top + (F ? 68 : 200), i: 1 })}>원하는 소리 설정을 한 번 골라주세요. 다음에 접속해도 이 선택을 기억해요.</p>
            <div class="pick2"${at({ left: (w - (F ? 636 : 960)) / 2, top: top + (F ? 108 : 262), i: 2 })}>${one('chooseSoundOn', true, a, 'joy', 'sound', '소리 켜고 시작', '음악과 목소리와 함께')}${one('chooseSoundOff', false, b, 'rest', 'mute', '소리 없이 시작', '설정에서 켤 수 있어요')}</div>
            <p class="sh hushed"${at({ left: side, width: w - side * 2, top: top + (F ? 300 : 574), i: 3 })}>휴대폰의 무음 상태를 따르는 기능은 브라우저마다 달라요. 조용히 플레이하려면 ‘소리 없이 시작’을 선택해주세요.</p>`, { scene: { h: a }, focus: '#chooseSoundOn', redraw: () => sound(api, o) });
        busts(); on('chooseSoundOn', () => o.choose(true)); on('chooseSoundOff', () => o.choose(false));
    }

    // The words of a riddle at the foot of the picture.
    const foot = (big, small, buttons = '') => `<div class="strip"></div><p class="clue jua sh">${big}</p><p class="tell sh" role="status">${small}</p>${buttons ? `<div class="row0 ways2">${buttons}</div>` : ''}`;
    const back = (name, x, y, w, crop) => { const im = B.art(name), { W: W0, H, F } = B.L, k = Math.max(W0 / (F ? 852 : 1440), H / (F ? 393 : 810)); B.c.drawImage(im, crop, 0, im.width - crop, im.height, W0 / 2 + (x - (F ? 426 : 720)) * k, H / 2 + (y - (F ? 196.5 : 405)) * k, (im.width - crop) * w * k, im.height * w * k); };

    /* ── three medals joined in the order of the line: the star chart, and the bell that lights the lighthouse ── */
    // back = [x, y, size, crop] on a screen and on a phone; road = the medals and where the light ends
    const PLACE = {
        starChart: { back: [[-42, -6, 1.13, 860], [-80, -58, .72, 860]], road: [[[1052, 290], [740, 446], [400, 300], [60, 520]], [[626, 150], [450, 236], [262, 150], [40, 250]]] },
        ritual: { back: [[0, -6, 1.13, 880], [0, -30, .72, 950]], road: [[[270, 300], [590, 446], [900, 300], [1183, 113]], [[170, 158], [360, 236], [550, 150], [703, 46]]] }
    };
    const STARS = kind => PLACE[kind].road[+B.L.F].map(spot);
    for (const kind in PLACE) W.add(kind, { obs: 'backdrop-observatory-v49.webp', town: 'backdrop-town-v49.webp' }, () => [kind === 'ritual' ? 'town' : 'obs'], dt => {
        const c = B.c, { W: w, H, F } = B.L, S = B.S;
        back(kind === 'ritual' ? 'town' : 'obs', ...PLACE[kind].back[+F]);
        B.fill(B.line(0, 0, 0, H, [[0, 'rgba(10,18,56,.72)'], [.45, 'rgba(10,18,56,.5)'], [1, 'rgba(10,18,56,.91)']]));
        S.drawn = B.still ? S.step : Math.min(S.step, S.drawn + dt * 4);
        const N = STARS(kind), far = S.step === 3 ? S.drawn : Math.max(0, S.drawn - 1); // parts of the road that are drawn
        if (far > 0) {
            c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...N[0]);
            for (let i = 0; i < far; i++) { const a = N[i], b = N[i + 1], q = Math.min(1, far - i); c.lineTo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q); }
            c.strokeStyle = '#ffb64a73'; c.lineWidth = F ? 9 : 16; c.stroke(); c.strokeStyle = '#fff3c4'; c.lineWidth = F ? 3.5 : 6; c.stroke(); c.restore();
            if (kind === 'ritual' && far > 2) B.glow(...N[3], (F ? 110 : 210) * (far - 2), '#ffe3a0', .9);
        }
        B.dust(16);
    });
    // clue = the line cut at the words that name the medals: [before, word, before, word, before, word, rest]
    // o = { kind, say: [the first line, after one, after two, after three, after a wrong one] }
    function stars(api, title, clue, labels, done, o = {}) {
        const kind = o.kind || 'starChart';
        const S = { h: 'ari', step: 0, drawn: 0 }; let miss = 0, wrong = -1;
        const draw = first => {
            const { F } = W.size(), size = F ? 76 : 150, N = STARS(kind), end = S.step === 3;
            const say = o.say ? o.say[miss ? 4 : S.step] : end ? '두 신호가 하나로 이어졌어요!' : miss > 1 ? `천천히 떠올려요. ${labels[S.step][1]}의 차례예요.` : miss ? '밑줄 그은 낱말이 다음 신호예요.' : S.step ? `별 ${S.step}개가 이어졌어요. 문장을 이어서 읽어요.` : '기억에 적힌 순서대로 신호를 이어주세요.';
            W.show(api, kind, title, `<h2 class="place sh">${title}</h2>${labels.map(([k, name], i) => `<button type="button" class="node press${i < S.step ? ' lit' : ''}${miss > (o.say ? 0 : 1) && i === S.step ? ' wink' : ''}${i === wrong ? ' no' : ''}" data-puzzle="${i}" aria-label="${name}${i < S.step ? ', 이어짐' : ''}"${at({ left: N[i][0], top: N[i][1], width: size, height: size })}><img src="${window.DREAM_MEDAL(k, i < S.step)}" alt=""></button><span class="lab"${at({ left: N[i][0], top: N[i][1] + size / 2 + (F ? 8 : 14) })}>${name}</span>`).join('')}
                ${foot(clue.map((s, i) => miss && !end && i === S.step * 2 + 1 ? `<mark>${s}</mark>` : s).join(''), say)}`, { scene: S, redraw: () => draw(), back: () => S.step === 3, focus: first ? '[data-puzzle="0"]' : undefined });
            all('[data-puzzle]').forEach(b => b.onclick = () => {
                const i = Number(b.dataset.puzzle); if (S.step === 3 || i < S.step) return;
                if (i === S.step) { S.step++; miss = 0; wrong = -1; api.sound('note'); } else { miss++; wrong = i; }
                draw();
                if (S.step === 3) { $('modalClose')?.classList.add('hidden'); later(api, .9, () => { $('modalClose')?.classList.remove('hidden'); api.closeModal(); done(); }); }
            });
        };
        calm(); draw(true);
    }

    /* ── the waterway: the pipes themselves say which way is whole ── */
    const NAMES = ['첫', '가운데', '마지막'], WAY = ['북', '동', '남', '서'], ROUTE = [1, 2, 1], CELL = .3;
    const map = () => {
        const { F } = B.L, k = fit(), G = F ? { S: [148, 112], v: [[258, 112], [436, 112], [436, 236]], wh: [660, 236], up: [258, 54], n: [[436, 44], [508, 44]], e: [[566, 112], [566, 166]], s: [[258, 236], [326, 236]], w3: [372, 236], s3: [436, 300], r: 56, p: 15, wr: 128 }
            : { S: [232, 300], v: [[420, 300], [738, 300], [738, 520]], wh: [1120, 520], up: [420, 170], n: [[738, 170], [880, 170]], e: [[964, 300], [964, 396]], s: [[420, 520], [544, 520]], w3: [628, 520], s3: [738, 640], r: 100, p: 26, wr: 240 };
        const to = p => spot(p), [a, b, c] = G.v.map(to), S = to(G.S), wh = to(G.wh), wr = G.wr * k, end = [wh[0] - wr * .2, wh[1]], n = G.n.map(to), e = G.e.map(to), s = G.s.map(to), up = to(G.up), w3 = to(G.w3), s3 = to(G.s3);
        // out[valve][direction] = [the pipe there, where it is torn]. No pipe: the water turns back.
        return { S, v: [a, b, c], wh, wr, r: G.r * Math.max(k, .8), p: G.p * k, up, s3, good: [[S, a, b], [b, c], [c, end]], bad: [[a, up], [a, ...s], [b, ...n], [b, ...e], [c, w3], [c, s3]], torn: [[s[1], 1, 0], [w3, -1, 0], [n[1], 1, 0], [e[1], 0, 1]], end,
            out: [{ 0: [[a, up]], 1: [[a, b]], 2: [[a, ...s], s[1]] }, { 0: [[b, ...n], n[1]], 1: [[b, ...e], e[1]], 2: [[b, c]] }, { 1: [[c, end]], 2: [[c, s3]], 3: [[c, w3], w3] }] };
    };
    const long = p => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
    W.add('pipes', {}, () => ['water', 'kit', 'quest'], dt => {
        const c = B.c, { W: w, H, F } = B.L, S = B.S, G = map(), P = G.p;
        S.t = B.still ? 99 : S.t + dt;
        back('water', F ? -60 : -30, F ? -60 : -10, F ? .7585 : 1.161, 560);
        B.fill(B.line(0, 0, 0, H, [[0, 'rgba(8,18,46,.8)'], [.4, 'rgba(8,18,46,.6)'], [1, 'rgba(8,18,46,.85)']]));
        const k = window.DREAM_ART_V49.sheets.harborKitV49.frames[0]; c.drawImage(B.art('kit'), ...k, G.S[0] - G.wr * .72, G.S[1] - G.wr * .62, G.wr * .9, G.wr * .9 * k[3] / k[2]);
        const line = (pts, size, col) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = size; c.strokeStyle = col; c.stroke(); };
        c.save(); c.lineJoin = 'round'; c.lineCap = 'butt';
        for (const [size, col] of [[2, '#2a1608'], [1.62, '#a8712c'], [1.1, '#d9a94f'], [.72, '#123a52']]) for (const p of [...G.bad, ...G.good]) line(p, P * size, col);
        const [a, b, v3] = G.v, half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], plate = (x, y, wide, tall, col) => { c.fillStyle = col; c.strokeStyle = '#2a1608'; c.lineWidth = 2; c.fillRect(x - wide / 2, y - tall / 2, wide, tall); c.strokeRect(x - wide / 2, y - tall / 2, wide, tall); };
        for (const [p, flat] of [[half(G.S, a), 1], [half(a, b), 1], [half(b, v3), 0], [half(v3, G.end), 1], [half(a, [a[0], v3[1]]), 0], [half(b, [G.bad[3][1][0], b[1]]), 1]]) plate(...p, flat ? P * .5 : P * 2.24, flat ? P * 2.24 : P * .5, '#e9c67e');
        // the dream light in the pipes
        c.save(); c.lineCap = 'round';
        if (S.flow) { c.shadowColor = '#7ff0ff'; c.shadowBlur = F ? 5 : 9; S.flow.path.forEach((p, i) => { const q = B.seg(S.t, i * CELL, (i + 1) * CELL), n = long(p); if (q) { c.setLineDash([n * q, 1e4]); line(p, P * .62, '#7ff0ff'); } }); }
        if (S.glint) { // one point of light runs the whole road, once
            const p = [G.S, ...G.v, G.end], n = long(p), q = B.seg(S.t, 0, 1.4);
            if (B.still) line(p, P * .5, '#fff6d6aa'); else if (q < 1) { const from = -.16 + 1.16 * q; c.setLineDash([Math.max(0, Math.min(.16, .16 + from)) * n, 1e4]); c.lineDashOffset = -Math.max(0, from) * n; c.shadowColor = '#fff3c4'; c.shadowBlur = 12; line(p, P * .62, '#fff6d6'); }
        }
        c.restore();
        for (const [[x, y], dx, dy] of G.torn) { // a ragged edge, not only another colour
            const r = P * .86, pts = [...Array(7)].map((_, i) => { const u = (i / 6 - .5) * 2 * r, j = (i % 2 ? 1 : -.6) * P * .34; return [x + dx * j - dy * u, y + dy * j + dx * u]; });
            c.lineJoin = 'miter'; line(pts, P * .3, '#2a1608'); line(pts, P * .1, '#ffe3a0');
        }
        for (const [x, y] of [G.up, G.s3]) plate(x, y, P * 2.5, P * .75, '#b98438');
        const drip = S.flow?.leak && S.t - S.flow.path.length * CELL;
        if (drip > 0) for (let i = 0; i < 3; i++) { const u = B.still ? .5 : (drip - i * .14) / .7; if (u < 0 || u >= 3) continue; c.globalAlpha = Math.min(1, u % 1 / .15) * (1 - u % 1); c.fillStyle = '#9ff4ff'; c.beginPath(); c.arc(S.flow.leak[0] + (i - 1) * P * .6, S.flow.leak[1] + P * .6 + u % 1 * P * 2.3, P * .22, 0, 7); c.fill(); }
        c.restore();
        // the wheel, and the column of light once it turns
        const lit = S.done ? B.still ? 1 : B.out(B.seg(S.t - 4 * CELL, 0, .4)) : 0, [x, y] = G.wh, f = window.DREAM_ART_V44.sheets.questPropsV44.frames[5], size = G.wr * (1 + .06 * lit * Math.max(0, 1 - B.seg(S.t - 4 * CELL, .1, .5)));
        if (lit) { B.glow(x, y, G.wr * 1.1, '#7ff0ff', .6 * lit); const wide = F ? 28 : 52; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = lit; c.fillStyle = B.line(x - wide, 0, x + wide, 0, [[0, 'rgba(255,238,168,0)'], [.35, 'rgba(255,238,168,.55)'], [.5, 'rgba(255,246,200,.95)'], [.65, 'rgba(255,238,168,.55)'], [1, 'rgba(255,238,168,0)']]); c.fillRect(x - wide, y * (1 - lit), wide * 2, y * lit); c.restore(); }
        c.drawImage(B.art('quest'), ...f, x - size * .45, y - size * .55, size, size);
        B.dust(12);
    });
    let tries = 0; // wrong tries stay counted at this wheel while the game is on; nothing is saved and nothing is lost
    function pipes(api, done) {
        const dir = [0, 0, 0], turns = [0, 0, 0], S = { h: 'ari', t: 0 }; let hint = '밸브를 한 번 누르면 시계 방향으로 돌아가요.';
        const stop = () => { calm(); api.quiet?.('water', .05); S.flow = S.glint = null; };
        const draw = first => {
            const { F } = W.size(), G = map();
            W.show(api, 'pipes', '다시 이어지는 꿈빛 물길', `<h2 class="place sh">다시 이어지는 꿈빛 물길</h2>${G.v.map((p, i) => `<button type="button" class="valve press${S.flow?.bad === i ? ' leak' : ''}${S.done ? ' lit' : ''}" data-valve="${i}" aria-label="${NAMES[i]} 밸브, 지금 ${WAY[dir[i]]}쪽"${at({ left: p[0], top: p[1], width: G.r, height: G.r, '--turn': turns[i] + ' ' })}><svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="33"/><path d="M0 -44 20 -15H9V25H-9V-15H-20Z"/></svg></button>`).join('')}
                ${S.lit ? foot('수차가 돌아요. 꿈빛이 등대까지 닿았어요!', '') : foot('끊기지 않은 관을 따라 꿈빛을 수차까지 보내 주세요.', hint, (tries > 2 && dir.some((d, i) => d !== ROUTE[i]) ? pill('id="pipeHelp"', '한 칸 도움받기') : '') + U.gold('openWater', '물길 열어보기', S.done))}`, { scene: S, redraw: () => draw(), back: () => S.done, focus: first ? '[data-valve="0"]' : undefined });
            all('[data-valve]').forEach(b => b.onclick = () => {
                const i = Number(b.dataset.valve); if (S.done) return;
                dir[i] = (dir[i] + 1) % 4; api.sound('tap');
                if (S.flow || S.glint) { stop(); draw(); b = all('[data-valve]')[i]; b.offsetWidth; } // the picture first, then the turn
                b.style.setProperty('--turn', ++turns[i]); b.setAttribute('aria-label', `${NAMES[i]} 밸브, 지금 ${WAY[dir[i]]}쪽`);
                $('pipeHelp')?.classList.toggle('hidden', dir.every((d, j) => d === ROUTE[j])); // nothing left to help with
            });
            on('pipeHelp', () => {
                const i = dir.findIndex((d, i) => d !== ROUTE[i]); if (i < 0) return;
                stop(); draw(); const b = all('[data-valve]')[i]; b.offsetWidth; b.style.setProperty('--turn', turns[i] += (ROUTE[i] - dir[i] + 4) % 4); dir[i] = ROUTE[i]; api.sound('tap');
                hint = `${NAMES[i]} 밸브를 맞춰 두었어요. ${dir.every((d, j) => d === ROUTE[j]) ? '이제 물길을 열어 보세요.' : '다음 밸브도 살펴봐요.'}`; later(api, .26, draw);
            });
            on('openWater', open);
        };
        function open() {
            if (S.done) return;
            stop(); const G = map(), bad = dir.findIndex((d, i) => d !== ROUTE[i]), path = [[G.S, G.v[0]]];
            for (let i = 0; i < (bad < 0 ? 3 : bad); i++) path.push(G.out[i][ROUTE[i]][0]);
            const [last, leak] = bad < 0 ? [] : G.out[bad][dir[bad]] || []; if (last) path.push(last);
            S.flow = { path, leak, bad }; S.t = 0;
            if (bad < 0) {
                S.done = true; $('modalClose')?.classList.add('hidden'); draw();
                later(api, 4 * CELL + .05, () => { S.lit = true; draw(); api.sound('waterThrough'); later(api, .9, () => { tries = 0; $('modalClose')?.classList.remove('hidden'); api.closeModal(); done(); }); });
                return;
            }
            tries++; const who = NAMES[bad] + ' 밸브에서 꿈빛이 ';
            hint = who + (leak ? '샜어요. 그쪽 관은 끊겨 있어요.' : last ? '멈췄어요. 그쪽 관은 막혀 있어요.' : '되돌아왔어요.');
            draw(); later(api, path.length * CELL, () => api.sound(leak ? 'waterLeak' : 'waterStop'));
            if (tries > 1) later(api, 2.3, () => { S.flow = null; S.glint = true; S.t = 0; hint = '반짝이는 관을 따라가 보세요.'; draw(); });
        }
        calm(); draw(true);
    }
    return { fail, fresh, sound, stars, pipes };
})();
