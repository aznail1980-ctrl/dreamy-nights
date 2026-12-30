'use strict';
/* Rest: the menu of a paused night, with sound and picture settings, the controls and the stories already lived.
   The title opens the same window without the way back to the harbour. */
window.createDreamPause = function (api) {
    const { icon, at, pill } = window.DREAM_WINDOW_UI, W = window.DREAM_WINDOWS, B = W.brush, $ = id => document.getElementById(id), C = window.DREAM_CONTENT;
    const FACE = { ariF: 35.5, popoF: 78 }; // the body stands this far left of the middle of its picture
    // Both keepers have their own stars: hers is a star, his is a hammer.
    const SIGN = { ari: [[0, -150], [34, -60], [130, -52], [54, 8], [84, 104], [0, 48], [-84, 104], [-54, 8], [-130, -52], [-34, -60], [0, -150]], popo: [[-150, -90], [150, -90], [150, 20], [24, 20], [24, 170], [-24, 170], [-24, 20], [-150, 20], [-150, -90]] };
    const chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    let page = 'rest', plate = 600;

    /* ── words ── */
    const toggle = (id, name, line) => `<label class="set"><p>${name}<small>${line}</small></p><input class="sw" type="checkbox" role="switch" id="${id}" aria-label="${name}"></label>`;
    const slide = (id, name) => `<label class="set"><p>${name}</p><input type="range" id="${id}" min="0" max="100" aria-label="${name}"><output class="num"></output></label>`;
    const tab = 'target="_blank" rel="noopener"';
    const settings = () => `<h2>소리와 화면</h2><div class="two"><div><h3>소리</h3>${toggle('soundSetting', '게임 소리', '다음에 들어와도 그대로예요')}${slide('volumeSetting', '전체 음량')}${slide('musicVolumeSetting', '배경음악')}${slide('effectsVolumeSetting', '효과음')}${slide('voiceVolumeSetting', '인물 대사')}</div>
        <div><h3>화면</h3>${toggle('motionSetting', '편안한 연출', '흔들림과 반짝임을 줄여요')}${toggle('textSetting', '큰 글씨', '대사와 수첩 글씨를 키워요')}${api.wide ? `<div class="set"><p>그림 품질<small>끊기면 가볍게로 바꿔 보세요</small></p></div><div class="row0 quality" id="qualitySetting" role="group" aria-label="그림 품질">${[['auto', '알아서'], ['high', '높게'], ['lite', '가볍게']].map(([k, t]) => pill(`data-quality="${k}"`, t, { on: api.settings.quality === k })).join('')}</div>` : ''}
        <h3>더 보기</h3><div class="row0 more"><button type="button" class="pill press" data-room><span>${icon('sound')}소리 감상실</span></button><a class="pill press" href="audio-room.html" ${tab}><span>음악 출처</span></a><a class="pill press" href="copyright.html" ${tab}><span>만든 사람</span></a></div></div></div>`;
    const keys = list => `<div class="keys">${list.map(([k, t]) => `<div><span>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span>${t}</div>`).join('')}</div>`;
    const more = touch => [['정화', (touch ? '정화 단추는' : 'A는') + ' 누르는 순간 나가요. 계속 누르고 있으면 힘이 모이고, 놓으면 강한 공격이 나가요. 고리가 다 차면 가장 세요. 모으는 동안 점프나 대시를 하면 취소돼요.'],
        ['대시', '1.05초마다 쓸 수 있고, ‘답장을 싣는 바람’ 부적을 끼면 더 짧아져요.'],
        ['점프', '짧게 누르면 낮게, 길게 누르면 높이. 공중에서 한 번 더 뛸 수 있고, 내려찍는 중에도 대시로 빠져나올 수 있어요.'],
        ['큰 걱정', '바닥의 짙은 표시에서는 옆으로 비키고, ‘↑ 점프’가 보이면 뛰어요. ‘지금이야!’가 뜨면 공격이 더 세게 들어가요.'],
        ['공명', `정화할수록 얼굴 둘레의 고리가 차요. 가득 차면 ${touch ? '공명 단추로' : 'F로'} 기억의 힘을 펼쳐요.`],
        ['가방', `${touch ? '가방에서' : 'I 나 W 로 가방을 열어'} 장비를 끼고 도시락을 먹어요. 왼쪽 위 얼굴을 누르면 장비와 기술을 볼 수 있어요. 반짝이는 발판 위에는 기억 조각이 숨어 있어요.`],
        ['저장', '진행은 이 브라우저에 자동으로 저장돼요.']].map(([t, x]) => `<p class="read"><b>${t}</b> ${x}</p>`).join('');
    const tips = touch => `<h3>알아 두면 좋은 것</h3><p class="read">맞기 바로 전에 대시하면 세상이 느려지고, 그다음 공격은 두 배로 세요.<br>공중에서 ${touch ? '정화를' : 'A를'} 누르면 아래로 내려찍어요.<br>바닥에 짙은 표시가 뜨면 옆으로 비켜요.</p>${more(touch)}`;
    const help = touch => `<h2>조작 방법</h2>${touch
        ? `<div class="two"><div><h3>왼손</h3>${keys([['스틱', '걷기 · 사다리']])}<h3>다가가면</h3>${keys([['말풍선', '이야기 · 문'], ['간식', '마음 채우기']])}</div><div><h3>오른손</h3>${keys([['정화', '짧게 · 꾹 모으기'], ['기술', '고른 기술'], ['대시', '맞기 직전 = 회피'], ['점프', '두 번 = 높이'], ['공명', '빛이 가득 차면']])}</div></div>`
        : `<div class="two"><div><h3>움직이기</h3>${keys([['← →', '걷기 · 두 번 누르면 대시'], ['Space', '점프 · 공중에서 한 번 더'], ['↑ ↓', '사다리'], ['D', '대시 · 맞기 직전이면 회피'], ['E', '이야기 · 문']])}<h3>창 열기</h3>${keys([['I W', '가방'], ['C', '캐릭터'], ['U', '기술'], ['P', '펫'], ['N', '수첩'], ['M L V', '지도 · 내 주변 · 잠의 바다']])}</div><div><h3>정화하기</h3>${keys([['A', '정화 · 꾹 누르면 모으기'], ['S', '고른 기술'], ['F', '공명 · 빛이 가득 차면'], ['Q', '간식으로 마음 채우기']])}</div></div>`}<div class="tips">${tips(touch)}</div>`;
    const stories = () => `<h2>이야기 다시 보기</h2><div class="films">${api.stories().map(f => `<button type="button" class="film" ${f.open ? `data-story="${f.key}"` : 'disabled'}><i style="background-image:url('${f.art}')"></i><span>${f.open ? `<b>${f.name}</b><small>${f.line}</small>` : `${icon('lock')}<b>아직 잠든 이야기</b><small>밤을 지키면 열려요</small>`}</span></button>`).join('')}</div>`;

    // The ten songs of the dream sea; one stays on until this window closes.
    const songs = C.maps.slice(0, 10), song = t => window.DREAM_AUDIO_ASSETS.tracks[t];
    const room = () => `<h2>소리 감상실</h2><p class="hint" role="status">${heard(api.audio.tune)}</p><div class="songs">${songs.map(m => `<button type="button" class="film song" data-song="${m.theme}" aria-pressed="${api.audio.tune === m.theme}" aria-label="${m.name}의 음악"><i style="background-image:url('${window.DREAM_ART_V49.files[m.backdrop] || `assets/${m.backdrop}.webp`}')"></i><u aria-hidden="true"><s></s><s></s><s></s><s></s></u><span><b>${m.name}</b></span></button>`).join('')}</div>`;
    const heard = t => !api.settings.sound ? '소리가 꺼져 있어요. 그림을 누르면 소리를 켜고 들려드려요.' : t ? `${song(t).title} · Scott Buckley` : '그림을 누르면 그곳의 음악이 흘러요. 다시 누르면 멈춰요.';
    function open(next = 'rest') {
        page = next;
        const L = W.size(), s = api.state, home = api.title, touch = L.F, title = home ? '떠나기 전에' : '잠깐, 별을 바라볼까요?';
        const item = (key, art, name, line = '', off) => `<button type="button"${key === 'town' ? ' id="backTown"' : ''} class="press${key === page || key === 'set' && page === 'room' ? ' on' : ''}" data-rest="${key}"${off ? ' disabled' : ''}><span>${icon(art)}${name}${line ? `<small>${line}</small>` : ''}</span></button>`;
        const plaza = s.map >= 10 && (s.visited.includes(11) || s.flags.w2_proofingYard), gift = plaza && window.DREAM_W2_PATROL?.ready(s), night = s.map >= 10, seen = s.visited.filter(i => i >= 10 === night).length;
        const count = [[s.claimed.length, C.quests.length, '찍은 꿈도장'], [s.memories.length, C.memories.length, '반짝 기억'], [seen, 10, '밝힌 곳']];
        const html = `<div class="ptitle l"><h1>${title}</h1><p>${home ? '소리와 화면, 조작 방법을 볼 수 있어요.' : '순찰은 여기서 잠시 쉬고 있어요. 방금 저장했어요.'}</p></div>
            <nav class="menu l"${at({ i: 1 })} aria-label="쉬어 가기"><button type="button" id="resume" class="go press"><span>${icon('play')}${home ? '돌아가기' : '순찰 계속하기'}${touch ? '' : '<small>Esc</small>'}</span></button>${item('set', 'sound', '소리와 화면', api.settings.sound ? '소리 켜짐' : '소리 꺼짐')}${item('help', 'keys', '조작 방법')}${item('story', 'film', '이야기 다시 보기')}${home ? '' : item('town', 'home', plaza ? gift ? '광장으로 · 순찰 보상 받기' : '몽글 광장으로 돌아가기' : '항구로 돌아가기', plaza || s.flags.metLumen ? '' : touch ? '아직' : '루멘을 만나면 열려요', !plaza && !s.flags.metLumen) + item('title', 'door', '저장하고 타이틀로')}</nav>
            ${page !== 'rest' ? `<section class="pane now" tabindex="0" aria-label="${{ set: '소리와 화면', help: '조작 방법', story: '이야기 다시 보기', room: '소리 감상실' }[page]}">${{ set: settings, room, help: () => help(touch), story: stories }[page]()}</section>`
                : home ? '' : `<div class="nums"${at(touch ? { right: L.SX + 10, bottom: 14, i: 4 } : { left: 84, bottom: 42, i: 4 })}>${count.map(([n, all, name]) => `<div><b class="num">${n}<i> / ${all}</i></b>${name}</div>`).join('')}</div>`}`;
        W.show(api, 'pause', title, html, { scene: { h: s.active }, redraw: () => open(page), key, back });
        const box = $('modalContent');
        $('resume').onclick = () => api.closeModal();
        box.querySelectorAll('[data-rest]').forEach(b => b.onclick = () => {
            const k = b.dataset.rest;
            if (k === 'title') api.toTitle();
            else if (k === 'town') { api.closeModal(); if (plaza) api.enterMap(11, false, gift ? 2890 : 1190); else api.enterMap(2); }
            else open(k);
        });
        box.querySelectorAll('[data-story]').forEach(b => b.onclick = () => api.replay(b.dataset.story));
        if (page === 'set') bind(box);
        box.querySelector('[data-room]')?.addEventListener('click', () => open('room'));
        const tiles = [...box.querySelectorAll('[data-song]')];
        tiles.forEach(b => b.onclick = () => {
            if (!api.settings.sound) { api.setSound(true); box.querySelector('[data-rest="set"] small').textContent = '소리 켜짐'; }
            const t = api.audio.tune = api.audio.tune === b.dataset.song ? '' : b.dataset.song;
            tiles.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.song === t)));
            box.querySelector('.hint').textContent = heard(t);
        });
    }
    // Esc and the close button leave the page on the right first.
    function back() {
        if (page === 'rest' || api.title) return false;
        const from = page; open(from === 'room' ? 'set' : 'rest');
        $('modalContent').querySelector(from === 'room' ? '[data-room]' : `[data-rest="${from}"]`).focus({ preventScroll: true });
        return true;
    }
    function bind(box) {
        const set = api.settings, paint = r => { r.style.setProperty('--v', r.value + '%'); r.nextElementSibling.textContent = r.value; };
        for (const [id, name] of [['volumeSetting', 'volume'], ['musicVolumeSetting', 'musicVolume'], ['effectsVolumeSetting', 'effectsVolume'], ['voiceVolumeSetting', 'voiceVolume']]) {
            const r = $(id); r.value = Math.round(set[name] * 100); paint(r);
            r.oninput = () => { set[name] = r.value / 100; paint(r); api.save(); };
        }
        $('soundSetting').checked = set.sound;
        $('soundSetting').onchange = e => { api.setSound(e.target.checked); box.querySelector('[data-rest="set"] small').textContent = set.sound ? '소리 켜짐' : '소리 꺼짐'; };
        for (const [id, name] of [['motionSetting', 'reducedMotion'], ['textSetting', 'largeText']]) { $(id).checked = set[name]; $(id).onchange = e => { set[name] = e.target.checked; api.save(); }; }
        box.querySelectorAll('[data-quality]').forEach(b => b.onclick = () => { api.quality(b.dataset.quality); box.querySelectorAll('[data-quality]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    }
    function key(e) {
        if (!['ArrowUp', 'ArrowDown'].includes(e.code) || document.activeElement?.closest('.pane')) return false;
        const list = [...$('modalContent').querySelectorAll('.menu button:not(:disabled)')], i = list.indexOf(document.activeElement);
        list[(i + (e.code === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus(); e.preventDefault();
        return true;
    }

    /* ── picture: the world where it stopped, turned to night ── */
    W.add('pause', { sea: 'entry-dream-sea.webp' }, h => api.title ? ['sea', h + 'F'] : [h + 'F'], dt => {
        const c = B.c, { W: w, H, F, SX } = B.L, { seg, out, line, T, t } = B, h = B.S.h, wide = page !== 'rest', a = out(seg(t, 0, .45));
        const im = api.title ? B.art('sea') : $('world'), z = Math.max(w / im.width, H / im.height) * (1.02 + .05 * out(seg(t, 0, .7))), iw = im.width * z, ih = im.height * z;
        c.drawImage(im, Math.max(w - iw, Math.min(0, .5 * w - .45 * iw)), Math.max(H - ih, Math.min(0, F && !api.title ? H - ih : .5 * H - .6 * ih)), iw, ih);
        c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = a; B.fill(line(0, 0, 0, H, [[0, '#1c2a6e'], [.6, '#4a4f9a'], [1, '#3a3a78']])); c.restore();
        B.fill(line(0, 0, 0, H * .75, [[0, `rgba(8,14,46,${.9 * a})`], [1, 'rgba(8,14,46,0)']]));
        c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#eaf0ff'; // stars come on one by one
        for (let i = 0; i < (F ? 70 : 130); i++) { const s = .1 + chance(i, 3) * .8; c.globalAlpha = seg(t, s, s + .3) * (.35 + .6 * Math.abs(Math.sin(T * (.7 + chance(i, 4)) + i))); c.beginPath(); c.arc(chance(i, 1) * w, chance(i, 2) ** 1.6 * H * .62, (.7 + chance(i, 5) * 1.6) * (F ? .7 : 1), 0, 7); c.fill(); }
        c.restore();
        const kx = w * (F ? .72 : .755), popo = h === 'popo';
        if (!wide) sign(SIGN[h], kx - (F ? 150 : popo ? 305 : 290), F ? 96 : popo ? 190 : 250, F ? H / 810 * .651 : popo ? .72 : 1);
        const sh = T % 6.5 / .8;
        if (sh < 1 && t > 1.6 && !B.still) { const x = w * .95 - sh * w * .34, y = H * .05 + sh * H * .2; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = line(x, y, x + 150, y - 60, [[0, 'rgba(255,250,220,1)'], [1, 'rgba(255,240,200,0)']]); c.lineWidth = 4; c.globalAlpha = Math.sin(Math.PI * sh); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 150, y - 60); c.stroke(); c.restore(); }
        // the slanted plate under the menu
        const want = F ? SX + (wide ? 256 : 290) : wide ? 540 : 600;
        plate = B.still || t < .4 ? want : plate + (want - plate) * (1 - Math.exp(-dt * 12));
        const pw = plate * out(seg(t, 0, .38)), sl = H * .2126, shape = d => { c.beginPath(); c.moveTo(-20, 0); c.lineTo(pw + sl * .5 + d, 0); c.lineTo(pw - sl * .5 + d, H); c.lineTo(-20, H); c.fill(); };
        c.save(); c.shadowColor = '#ffb64a'; c.shadowBlur = 26; c.fillStyle = '#ffc75e'; shape(6); c.shadowBlur = 0; c.fillStyle = line(0, 0, pw, H, [[0, '#0b1730'], [1, '#17305f']]); shape(0); c.restore();
        if (wide) { c.fillStyle = line(pw, 0, w, 0, [[0, 'rgba(8,14,42,.72)'], [1, 'rgba(8,14,42,.6)']]); c.beginPath(); c.moveTo(pw + sl * .5 + 6, 0); c.lineTo(w, 0); c.lineTo(w, H); c.lineTo(pw - sl * .5 + 6, H); c.fill(); }
        else {
            const tall = F ? H * 1.02 : H * .93, x = kx + (1 - out(seg(t, .08, .55))) * 260, body = h + 'F';
            c.save(); B.glow(x, H * .55, H * .55, '#5f86ff', .3 * out(seg(t, .08, .4))); c.globalAlpha = out(seg(t, .08, .4)); B.stand(body, x + FACE[body] * tall / B.BOX[body][3], H * (F ? 1.22 : 1.1), tall); c.restore();
            c.fillStyle = line(0, H * .66, 0, H, [[0, 'rgba(8,14,42,0)'], [1, 'rgba(8,14,42,.92)']]); c.fillRect(pw - sl * .35, H * .6, w, H * .4);
        }
        B.dust(20);
    });
    function sign(P, x, y, k) {
        const c = B.c, f = B.seg(B.t, .5, 1.7) * (P.length - 1);
        c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-.08); c.strokeStyle = '#ffe3a0'; c.lineWidth = 2.5; c.shadowColor = '#ffcf6a'; c.shadowBlur = 14; c.globalAlpha = .85; c.beginPath();
        P.forEach((p, i) => { if (i > f + 1) return; const z = i > f ? f - (i - 1) : 1, b = P[i - 1] || p; c[i ? 'lineTo' : 'moveTo'](b[0] + (p[0] - b[0]) * z, b[1] + (p[1] - b[1]) * z); });
        c.stroke(); P.forEach((p, i) => { if (i <= f) B.star(p[0], p[1], 8 + 3 * Math.sin(B.T * 3 + i), B.T * .4, '#fffbe2'); }); c.restore();
    }
    return { open };
};
