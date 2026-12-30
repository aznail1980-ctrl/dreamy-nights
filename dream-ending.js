'use strict';
/* The end of the first night: the lighthouse comes on, everyone runs in, and what this night did is counted. A touch or a key goes straight to the last picture. */
window.createDreamEnding = function (api) {
    const W = window.DREAM_WINDOWS, B = W.brush, U = window.DREAM_BENCH, { pill } = window.DREAM_WINDOW_UI, C = window.DREAM_CONTENT, FORMS = window.DREAM_PURIFICATION.forms, box = () => document.getElementById('modalContent');
    const clamp = v => Math.max(0, Math.min(1, v)), pop = x => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; }, chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    // who runs in: sheet · waving frame · height · where the feet are in the two rows
    const CREW = [['lumenL', 5, 1.02, .94, .902], ['madeleineL', 5, .94, .914, .898], ['ariL', 5, 1, .934, .902], ['popoL', 5, 1, .99, .963], ['postL', 4, .72, .92, .863]];
    const FRIENDS = [['undertowWhelk', 2, .475, .01], ['bellSentry', 0, .40, .035], ['thornMask', 1, .965, .055]];
    let ahead = 0;
    function open() {
        const s = api.state, F = W.size().F, home = C.maps.slice(0, 10).flatMap(m => m.enemies).filter(e => !e.wild), kind = ['herbsDelivered', 'replyDelivered', 'beaconsRewarded'], last = C.quests.length - 1, trail = C.items.starTrail;
        const word = text => [...text].map(x => `<i data-c>${x === ' ' ? '&nbsp;' : x}</i>`).join('');
        const page = (e, r, small, name, text, day) => `<article data-e="${e}" data-r="${r}"><small>${small}</small><h3>${name}</h3><p>${text}</p><em>${day}</em></article>`;
        const gift = (e, icon, name, text) => `<div data-e="${e}" data-sl>${icon}<p><b>${name}</b><small>${text}</small></p></div>`;
        const count = (n, all, name) => `<div><b class="num" data-n="${n}">0${all == null ? '' : `<i> / ${all}</i>`}</b>${name}</div>`;
        ahead = 0;
        W.show(api, 'ending', '첫 번째 밤의 끝', `<div class="hurry"></div><div class="fin1"><p class="eb sh" data-e=".95">첫 번째 밤의 끝</p><h1 aria-label="오늘의 꿈을 지켰어요.">${word('오늘의 꿈을')}<br>${word('지켰어요.')}</h1><p class="lead sh" data-e="2.35">먼지를 털어낸 자리에는, 처음의 마음이 남아 있었어요.</p></div>
            <div class="pages">${page(4, -2.5, '루멘의 오래된 순찰 일지', '순찰 완료!', '오늘도 등대를 못 찾았다.<br>등대지기가 등대를 잃어버리다니.', '처음 순찰을 나간 밤')}${page(4.35, 1.8, '아리와 포포의 새 순찰 일지', '순찰 완료—!', '길을 조금 헤맸지만,<br>우리가 지켜낸 꿈은 반짝였다.', '모두 함께 돌아온 밤')}</div>
            <div class="gifts">${trail ? gift(3.55, api.icon(trail.icon, 64), trail.name, F ? '새 장식' : '발밑에 빛이 남아요 · 꾸미기에서') : ''}${s.claimed.includes(last) ? '' : gift(3.75, api.icon('journal', 64), '마지막 꿈도장', '수첩에서 찍으면 꿈빛 +' + C.quests[last].reward)}</div>
            <div class="score"><div class="band" data-e="2.6"></div><div class="nums" id="endingStats" data-e="2.7">${count(home.filter(e => s.killed.includes(e.id)).length, home.length, '정화')}${count(s.memories.length, C.memories.length, '반짝 기억')}${count(kind.filter(f => s.flags[f]).length, 3, '전한 마음')}${count(s.rpg.stats.bestCombo, null, '최고 연타')}</div><div class="go" data-e="4.8">${pill('id="endingTitle"', '타이틀로')}<button type="button" class="gold press" id="exploreButton">${C.chapterBridge?.next(s) ? '항구로 · 다음 밤 준비' : '항구에서 더 탐험하기'}</button></div></div>`, { scene: { h: s.active }, focus: '#exploreButton', redraw: () => { const was = B.t + ahead; open(); ahead = was; } });
        box().querySelector('.hurry').onclick = hurry;
        document.getElementById('exploreButton').onclick = api.explore; document.getElementById('endingTitle').onclick = api.toTitle;
    }
    const hurry = () => { if (B.t + ahead < 5.2) { ahead = 9; return true; } return false; };
    function cell(name, n, x, foot, h, flip) {
        const c = B.c, im = B.art(name), w = im.width / 3, r = im.height / 2, k = h / r;
        c.save(); c.translate(x, foot); c.scale(flip ? -k : k, k); c.drawImage(im, n % 3 * w + 2, Math.floor(n / 3) * r + 2, w - 4, r - 4, -w / 2 + 2, -r + 2, w - 4, r - 4); c.restore();
    }
    const shade = (x, y, w, h) => { const c = B.c; c.fillStyle = 'rgba(20,12,30,.34)'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); };
    const pals = 'purifiedCoastCuteV441';
    W.add('ending', { sea: 'entry-dream-sea.webp', lumenL: 'lumenLifeV44.webp', madeleineL: 'madeleineLifeV44.webp', postL: 'postLifeV44.webp', ariL: 'ariLobbyV443.webp', popoL: 'popoLobbyV418.webp', pals: pals + '.webp' }, () => ['sea', 'pals', ...CREW.map(p => p[0])], () => {
        const c = B.c, { W: w, H, F } = B.L, { T, seg, out, still } = B, t = B.t + ahead, im = B.art('sea'), z = 1.12 - .1 * out(Math.min(1, t / 3.2)), k = Math.max(w / im.width, H / im.height) * z, mw = im.width * k, mh = im.height * k, mx = Math.min(0, Math.max(w - mw, .5 * w - .52 * mw)), my = Math.min(0, Math.max(H - mh, .5 * H - .5 * mh)), X = x => mx + x * mw, Y = y => my + y * mh, lx = X(.526), ly = Y(.232), on = seg(t, .45, .7);
        c.drawImage(im, mx, my, mw, mh); B.fill(`rgba(4,8,32,${.86 * (1 - out(seg(t, .45, 1.5))) + .06})`);
        if (on) { // the lighthouse comes on
            const R = Math.hypot(w, H), power = 1 - seg(t, .7, 2.6) * .62;
            c.save(); c.globalCompositeOperation = 'lighter'; c.translate(lx, ly);
            for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + (still ? 0 : T * .09), v = .085 + .04 * chance(i); c.fillStyle = B.round(0, 0, R * .95 * out(on), [[0, `rgba(255,232,150,${.27 * power})`], [.4, `rgba(255,200,90,${.13 * power})`], [1, 'rgba(255,190,80,0)']]); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - v) * R, Math.sin(a - v) * R); c.lineTo(Math.cos(a + v) * R, Math.sin(a + v) * R); c.fill(); }
            c.restore(); B.glow(lx, ly, (F ? 120 : 240) * (1 + .9 * Math.exp(-(t - .5) * 3.5) * on), '#fff0b0', .72 * on);
        }
        if (t > 1) for (let i = 0; i < (F ? 34 : 64); i++) { // small lights going home
            const a = t - 1 - chance(i, 1) * 2.1; if (a < 0) continue;
            const life = 7 + chance(i, 2) * 4, f = a % life / life, x = X(.02 + chance(i, 3) * .62) + Math.sin(T * .7 + i) * 16, y = Y(.86) - f * H * .95, v = (F ? .55 : 1) * (.7 + chance(i, 4) * .9), al = Math.sin(Math.PI * Math.min(1, f * 1.05));
            if (al <= 0) continue;
            B.glow(x, y, 26 * v, '#ffb64a', .75 * al); c.globalAlpha = al; c.fillStyle = '#fff3c4'; c.beginPath(); c.roundRect(x - 4 * v, y - 6 * v, 8 * v, 11 * v, 3 * v); c.fill(); c.globalAlpha = 1;
        }
        const foot = Y(.86) - (F ? H * .12 : H * .04), tall = F ? H * .5 : H * .38;
        CREW.forEach(([name, n, size, low, high], i) => {
            const a = seg(t, 1.35 + i * .13, 1.95 + i * .13); if (!a) return;
            const x = X((F ? .585 : .565) + i * (F ? .088 : .083)) + (1 - out(a)) * 260, hop = still ? 0 : Math.sin(Math.PI * a) * H * .16 + (t > 2.4 ? Math.max(0, Math.sin(T * 3.4 + i * 1.1)) * H * .018 : 0), pose = still || t < 2.2 + i * .1 || Math.floor(T * 2.2 + i * .7) % 5 < 3 ? n : n - 1, h = tall * 1.12 * size;
            shade(x, foot - 1, tall * .2, tall * .045); c.globalAlpha = Math.min(1, a * 3); cell(name, pose, x, foot + (1 - (pose > 2 ? high : low)) * h - hop, h, i > 3); c.globalAlpha = 1;
        });
        if (!F) FRIENDS.forEach(([id, n, px, py], i) => { const a = seg(t, 2.2 + i * .12, 2.6 + i * .12); if (!a) return; const b = FORMS[id].frames[n], h = H * .115 * pop(a), v = h / b[3], x = X(px), y = foot + py * H; shade(x, y - 2, 44, 9); c.drawImage(B.art('pals'), ...b, x - b[2] * v / 2, y - h - (still ? 0 : Math.abs(Math.sin(T * 3 + i)) * 10), b[2] * v, h); });
        c.fillStyle = B.line(0, 0, w * .62, 0, [[0, `rgba(7,12,44,${.55 * seg(t, .8, 1.4)})`], [1, 'rgba(7,12,44,0)']]); c.fillRect(0, 0, w * .62, H);
        const st = t - 2.05;
        if (st > 0) { // the last stamp of the night
            const u = F ? .5 : 1, x = w * (F ? .43 : .4), y = F ? 104 : 270, a = seg(st, 0, .16);
            if (st > .16 && st < .75) { const v = seg(st, .16, .7); c.save(); c.globalAlpha = 1 - v; c.strokeStyle = '#ffe3a0'; c.lineWidth = 10 * (1 - v) * u; c.beginPath(); c.arc(x, y, (80 + 170 * out(v)) * u, 0, 7); c.stroke(); c.restore(); }
            U.seal(x, y, (2.4 - 1.4 * B.inOut(a)) * u * 1.1, a, F ? '순찰 완료' : '첫 밤의 지킴이');
        }
        const all = q => box().querySelectorAll(q);
        all('[data-c]').forEach((e, i) => { const a = seg(t, 1 + i * .055, 1.32 + i * .055); e.style.opacity = Math.min(1, a * 3); e.style.transform = a < 1 ? `translateY(${(1 - pop(a)) * -70}px) scale(${1.5 - .5 * pop(a)})` : 'none'; });
        all('[data-e]').forEach(e => { const from = +e.dataset.e, a = seg(t, from, from + .4), r = e.dataset.r; e.style.opacity = Math.min(1, a * 2); e.style.visibility = a ? 'visible' : 'hidden'; e.style.translate = e.dataset.sl != null ? `${(1 - out(a)) * 220}px 0` : `0 ${(1 - pop(a)) * (r ? 90 : 18)}px`; if (r) e.style.rotate = `${r * (1 + (1 - a) * 3)}deg`; });
        all('[data-n]').forEach((e, i) => { e.firstChild.nodeValue = Math.round(e.dataset.n * out(seg(t, 2.75 + i * .16, 3.45 + i * .16))).toLocaleString('ko-KR'); });
        if (t > 5.2) box().querySelector('.hurry')?.remove();
    });
    return { open, hurry };
};
