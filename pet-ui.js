'use strict';
/* The shelter: an egg to keep warm, friends to walk with. Rules live in pet-system.js. */
window.createDreamPetUI = ({ api, state, own, take }) => {
    const U = window.DREAM_BENCH, P = DREAM_PETS, $ = id => document.getElementById(id), esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    let picked = '', note = '', happy = '', naming = false, choice = '';
    function art(id, frame, size = 150) { const a = DREAM_PET_ART[id], b = a.frames[frame]; return `<svg class="pet-art item-art" width="${size}" height="${size}" viewBox="${b.join(' ')}" role="img" aria-label="${P.species[id].name}"><image href="${a.file}" width="${a.size[0]}" height="${a.size[1]}"/></svg>`; }
    const changed = message => { note = message; api.save(); api.refresh(); }, eul = w => (w.charCodeAt(w.length - 1) - 44032) % 28 > 0;
    const none = '쿠키가 없어요. 마들렌의 찬장에서 살 수 있어요.', base = extra => ({ h: state().active, bg: 'shelter', ...extra });
    function open(id) {
        if (api.mode !== 'play' && !(api.mode === 'modal' && ['pets', 'petChoice', 'petHatch', 'characterDetail', 'npc'].includes(api.modalKind))) return;
        const s = state(), pets = s.pets, event = P.available(s), egg = pets.egg, cookies = own('cookie');
        if (!['pets', 'petChoice', 'petHatch'].includes(api.modalKind)) { note = ''; naming = false; }
        if (id && id !== picked) { picked = id; note = ''; naming = false; }
        if (!pets.owned.length && !egg && event) return choose();
        const p = picked === 'egg' && egg ? null : pets.owned.find(p => p.species === picked) || P.active(s) || (egg ? null : pets.owned[0]);
        picked = p ? p.species : egg ? 'egg' : '';
        const kind = p?.species || egg?.species, info = kind && P.species[kind], warm = egg?.warmth || 0, grown = p && P.grown(p), full = p && p.xp >= 60 && p.affinity >= 100, away = p && pets.active === p.species;
        const list = [...pets.owned.map(x => ({ id: x.species, icon: art(x.species, P.grown(x) ? 3 : 1, 96), sel: x === p, mark: pets.active === x.species ? 'check' : '', tag: 'Lv. ' + P.level(x), label: esc(x.name) })), ...(egg ? [{ id: 'egg', icon: art(egg.species, 0, 96), sel: !p, tag: warm + ' / 8', news: warm >= 8, label: warm >= 8 ? '돌보는 알, 깨어날 때가 됐어요' : '돌보는 알' }] : []), ...(event ? [{ id: 'new', icon: U.mark('plus'), label: '새 알 고르기' }] : [])];
        const detail = !kind ? '<h1>꿈의 알을 기다려요</h1><p class="read sh">항구에서 루멘 반장을 만나면 첫 알을 골라요.</p>'
            : p ? `<p class="kind">${info.nature}</p>${U.named(esc(p.name), 'Lv. ' + P.level(p))}<p class="read sh">${note ? esc(note) : `${info.help}<br>다음 도움까지 정화 ${5 - p.assist}번`}</p>${U.row('자란 정도', p.xp + ' / 60')}${U.row('친한 정도', p.affinity + ' / 100')}
                ${!away ? U.gold('petFollow', '함께 걷기') : full ? U.now('배불러요') : cookies ? U.gold('petFeed', `쿠키 주기 · ${cookies}개`) : U.why(none)}<div class="row0">${away ? U.pill('id="petFollow"', '쉼터에서 쉬기') : full || !cookies ? '' : U.pill('id="petFeed"', `쿠키 주기 · ${cookies}개`)}${U.pill('id="petRename"', '이름 바꾸기')}</div><p class="sm sh">${grown ? '새로운 곳을 같이 걸으면 더 친해져요.' : `자란 정도가 ${24 - p.xp} 더 차면 모습이 달라져요.`}</p>`
            : `<p class="kind">돌보는 알 · ${info.place}</p><h1>${info.egg}</h1>${U.row('온기', warm + ' / 8')}<p class="read sh">${note ? esc(note) : warm >= 8 ? '안에서 작은 소리가 들려요.' : '함께 걸으면 따뜻해져요.'}</p>
                ${warm >= 8 ? U.gold('petHatch', '깨어나기') : `<ul class="ways sh"><li>새로운 곳에 가기 <b>+3</b></li><li>처음 만난 어둑이 정화 <b>+1</b></li><li>쿠키 나누기 <b>+2</b></li></ul>${U.why(cookies ? '' : none)}${U.gold('petWarm', `쿠키 나누기 · ${cookies}개`, !cookies)}`}`;
        U.show(api, 'pets', '펫', {
            detail, redraw: () => open(), back: () => naming && !(naming = false) && (open(), true), focus: naming ? '#petName' : undefined,
            hold: !kind ? '' : p ? `<button type="button" id="petGreet" aria-label="${esc(p.name)}에게 인사하기">${art(kind, grown ? 3 : 1, 366)}<canvas id="petShelterPreview" width="1160" height="840" aria-hidden="true"></canvas></button>` : `<div class="egg${warm >= 8 ? ' soon' : ''}">${art(kind, 0, 366)}</div>`,
            html: U.cells('pet-pick', '내 친구와 알', list, '', 3), scene: base(p ? { n: 4, lit: P.level(p) - 1 } : { n: 8, lit: warm }),
            over: naming ? `<form class="ask" id="petNameForm"><h2>뭐라고 부를까요?</h2><input id="petName" maxlength="12" value="${esc(p.name)}" autocomplete="off" aria-label="부를 이름"><div class="row0"><button type="submit" class="gold press">이 이름으로</button>${U.pill('id="petNameNo"', '그만두기')}</div></form>` : '',
            on: { 'pet-pick': k => k === 'new' ? choose() : open(k) },
            click: {
                petHatch: () => hatch(egg.species), petRename() { naming = true; open(); }, petNameNo() { naming = false; open(); },
                petWarm() { if (P.feed(s, 'egg', take)) { changed('쿠키 향을 맡고 알이 따뜻해졌어요.'); api.sound('heal'); U.burst(); } open(); document.querySelector('.egg')?.classList.add('shiver'); },
                petFollow() { P.select(s, away ? null : p.species); changed(away ? '친구가 둥지에서 편히 쉬어요.' : `${p.name}${eul(p.name) ? '과' : '와'} 함께 떠나요.`); api.sound('equip'); open(); },
                petFeed() { if (P.feed(s, p.species, take)) { happy = p.species; api.petReaction?.(); const big = !grown && P.grown(p); changed(big ? `${p.name}${eul(p.name) ? '이' : '가'} 훌쩍 자랐어요!` : '쿠키를 맛있게 먹었어요.'); api.sound('heal'); if (big) U.burst(); } open(); }
            }
        });
        if (p) { DREAM_PET_SHELTER.preview(p, happy === p.species); happy = ''; }
        if (naming) $('petName').select();
        if (naming) $('petNameForm').onsubmit = e => { e.preventDefault(); if (P.rename(s, p.species, $('petName').value)) { naming = false; changed('새 이름을 기억했어요.'); open(); } else $('petName').focus(); };
    }
    function choose() {
        const s = state(), event = P.available(s); if (!event) return open();
        const ids = Object.keys(P.species).filter(id => !s.pets.owned.some(p => p.species === id)); if (!ids.includes(choice)) choice = ids[0];
        const info = P.species[choice];
        U.show(api, 'petChoice', '꿈의 알 고르기', {
            redraw: choose, hold: `<div class="egg">${art(choice, 0, 366)}</div>`, scene: base({ n: 8, lit: 0 }), back: () => s.pets.owned.length > 0 && (open(), true),
            html: U.cells('pet-egg', '꿈의 알', ids.map(id => ({ id, icon: art(id, 0, 96), sel: id === choice, label: P.species[id].egg })), '', 3) + '<p class="itfoot sh">루멘이 맡긴 알이에요.<br>고른 알은 태어날 때까지 돌봐요.</p>',
            detail: `<p class="kind">${info.place}의 친구</p><h1>${info.egg}</h1><p class="read sh">${info.nature}</p><p class="read sh"><b>${info.help}</b></p>${U.gold('petAccept', '이 알과 함께하기')}`,
            on: { 'pet-egg': id => { choice = id; api.sound('tap'); choose(); } },
            click: { petAccept() { if (P.choose(s, choice, event)) { picked = 'egg'; changed(`${P.species[choice].egg}을 품에 안았어요.`); api.sound('equip'); } open(); } }
        });
    }
    function hatch(id) {
        if (!P.hatch(state(), id)) return open();
        note = ''; api.save(); api.refresh(); api.sound('memory');
        const show = () => U.show(api, 'petHatch', '처음 만난 작은 친구', { redraw: show, back: () => (open(id), true), hold: art(id, 1, 366), scene: base({ n: 8, lit: 8 }), focus: '#petHello', detail: `<p class="kind">안녕, 작은 친구!</p><h1>${P.species[id].name}${eul(P.species[id].name) ? '이' : '가'} 태어났어요</h1><p class="read sh">당신의 발소리를 기억하고 따라와요.<br>새로운 곳을 둘러보고, 간식도 나눠 주세요.</p>${U.gold('petHello', '우리 함께 가자!')}`, click: { petHello: () => open(id) } });
        show(); U.burst();
    }
    return { open, art };
};
