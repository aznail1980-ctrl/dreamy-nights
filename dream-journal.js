'use strict';
/* The notebook, four pages of one picture: errands · memories · friends once worries · favours. The one shown stands in a brass ring; the rest wait as tiles below.
   A stamp is pressed here too. What an errand gives is written to the save before anything moves. */
window.createDreamJournal = function (api) {
    const W = window.DREAM_WINDOWS, B = W.brush, U = window.DREAM_BENCH, { icon, pill } = window.DREAM_WINDOW_UI, C = window.DREAM_CONTENT, $ = id => document.getElementById(id), box = () => $('modalContent');
    const W2 = window.DREAM_WORLD2_CONTENT?.quests || [], LAND = window.DREAM_ART_V49.files, REGION = window.DREAM_REGION_ART, FORMS = window.DREAM_PURIFICATION.forms;
    const s = () => api.state, clamp = v => Math.max(0, Math.min(1, v)), pop = x => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };

    /* ── pictures: { name, box } is one cut of a sheet, { who } is one of the harbour's people ── */
    const FILES = {}, file = key => (LAND[key] || `assets/${key}.webp`).replace('assets/', '');
    const cut = (key, b, path) => { FILES['j-' + key] = path || file(key); return { name: 'j-' + key, box: b }; };
    const item = id => cut('item-' + id, null, `item-${id}.webp`), prop = i => cut('questPropsV44', window.DREAM_ART_V44.sheets.questPropsV44.frames[i], 'questPropsV44.webp'), thing = i => cut('regionItemsV415', REGION.regionItems.frames[i]);
    const face = who => cut(who + 'Life', [612, 520, 312, 312], who + 'LifeV44.webp'), guest = who => { const p = window.DREAM_W2_NPCS?.[who]; return p && cut(p.key, p.frames[0]); };
    const pomi = () => { const p = window.DREAM_W2_ROUTE_ART?.pomi; return p ? cut(p.key, p.frames[0], p.file.replace('assets/', '')) : face('lumen'); };
    const calm = id => cut(FORMS[id].key, FORMS[id].frames[id === 'boss' ? 4 : 0]);
    function worried(id) { const w2 = window.DREAM_WORLD2_ART?.pairs[id]?.hostile, a = w2 || window.DREAM_DUNGEON_ART[id] || FORMS[id]; return cut(a.key, a.frames[id === 'boss' ? 3 : 0]); }
    const land = i => 'j-' + C.maps[i].backdrop;
    C.maps.forEach(m => { FILES['j-' + m.backdrop] = file(m.backdrop); });
    const ERRAND = [q => foe(q, 'sand'), q => foe(q, 'crab'), () => ({ who: 'lumen' }), () => ({ who: 'madeleine' }), () => prop(1), () => prop(3), () => prop(4), () => item('journal'), q => foe(q, 'box'), () => ({ who: 'post' }), () => ({ who: 'lumen' }), () => prop(5), q => foe(q, 'boss'), () => ({ who: 'lumen' }), () => prop(2)];
    const foe = (i, id) => api.questComplete(i) ? calm(id) : worried(id);
    const w2foe = (q, id) => s().flags[q.flag] ? calm(id) : worried(id);
    const ERRAND2 = [() => cut('regionPropsV415', REGION.regionProps.frames[0]), () => ({ who: 'madeleine' }), q => w2foe(q, 'flourPuff'), () => guest('bongsun'), q => w2foe(q, 'ovenDoor'), () => guest('shushu'), () => guest('baguette'), () => item('journal'), q => w2foe(q, 'whipAvalanche'), q => w2foe(q, 'jarHop'), pomi, () => guest('bongsun'), q => w2foe(q, 'ovenDoor'), q => w2foe(q, 'underbakedGhost'), () => ({ who: 'madeleine' })];
    const MEMORY = { pillow: [0, () => calm('sand')], shell: [0, () => thing(9)], kite: [1, () => calm('windMoth')], pomi: [2, pomi], letter: [3, () => item('letter')], journal: [4, () => item('journal')], tideMemory: [5, () => prop(1)], windMemory: [6, () => prop(3)], chartMemory: [7, () => prop(4)], waterMemory: [9, () => prop(5)] };
    // Everyone who was once a worry, in the order the night meets them.
    const FRIENDS = [], met = {};
    C.maps.forEach((m, i) => m.enemies.forEach(e => { const id = e.variant || e.type; if (!met[id]) FRIENDS.push(met[id] = { id, maps: [], foes: [], night: i < 10 ? 0 : 1, base: e.type }); if (!met[id].maps.includes(i)) met[id].maps.push(i); if (!e.wild) met[id].foes.push(e.id); }));
    [1, 2, 3, 4, 5].forEach(prop); Object.values(MEMORY).forEach(m => m[1]()); FRIENDS.forEach(f => { calm(f.id); worried(f.id); }); ['lumen', 'madeleine', 'post'].forEach(face); ['bongsun', 'shushu', 'baguette'].forEach(guest); cut('regionPropsV415', REGION.regionProps.frames[0]);

    /* ── state of the open book ── */
    let page = 'missions', night = 0, act = 1, pick = 0, old = false, note = '', stamp = null, born = 0, shown = '', last = null, waiting = [], lights = [];
    const claimed = i => s().claimed.includes(i), can = i => api.questComplete(i) && !claimed(i), nowQuest = () => api.activeQuest(), now2 = () => W2.findIndex(q => !s().flags[q.flag]);
    const nextQuest = () => { const i = C.quests.findIndex((q, i) => can(i)); return i >= 0 ? i : nowQuest() >= 0 ? nowQuest() : C.quests.length - 1; };
    const bridge = () => C.chapterBridge?.journal(s()) || null; // what is packed before the second night
    const seenFriend = f => f.foes.some(id => s().killed.includes(id));

    /* ── one page's words: { land, art, way, name, text, nums, act, tiles } ── */
    const num = (n, all, label) => `<div><b class="num">${n}${all == null ? '' : `<i> / ${all}</i>`}</b>${label}</div>`;
    const line = text => text ? `<p class="now sh">${text}</p>` : '';
    function missions() {
        const second = night === 1, open = second ? Math.max(0, now2()) : nowQuest(), last = second ? W2[now2() < 0 ? W2.length - 1 : now2()].act : C.quests[open < 0 ? C.quests.length - 1 : open].act;
        const extra = !second && bridge(), all = second ? W2 : C.quests, swap = s().map >= 10 || s().visited.some(i => i >= 10) ? pill('data-night', second ? '첫 번째 밤 의뢰' : '두 번째 밤 의뢰') : '';
        const done = i => second ? !!s().flags[W2[i].flag] : claimed(i);
        const acts = [1, 2, 3, 4].map(n => { const ids = all.map((q, i) => i).filter(i => all[i].act === n); return pill(`data-act="${n}"${n > last ? ' aria-disabled="true"' : ''}`, `${n}막${B.L.F && extra ? '' : ` <small class="num">${ids.filter(done).length} / ${ids.length}</small>`}`, { on: n === act }); }).join('') + (extra ? pill('data-act="5"', '다음 밤', { on: act === 5 }) : '');
        if (act === 5 && extra) {
            const steps = C.chapterBridge.steps, now = steps.findIndex(x => !s().flags[x.flag]), i = pick = Math.min(pick, steps.length - 1), it = steps[i], ok = s().flags[it.flag];
            return { land: 2, art: { who: it.npc }, seal: ok, way: '첫 번째 밤 이후', name: extra.title, text: it.label, more: line(extra.text) + line(extra.foot), nums: num(steps.filter(x => s().flags[x.flag]).length, steps.length, '마친 준비'), act: i === now ? U.gold('noteMap', '지도에서 길 보기') : U.why(ok ? '준비를 마쳤어요.' : '앞의 준비를 먼저 마쳐요.'), acts,
                tiles: steps.map((x, j) => ({ id: j, name: C.npcs[x.npc].name, small: s().flags[x.flag] ? '마쳤어요' : j === now ? '지금 할 일' : '다음 할 일', back: 2, seal: s().flags[x.flag] })) };
        }
        const i = pick, q = all[i], ok = second ? done(i) : api.questComplete(i), now = i === (second ? now2() : open);
        const button = note ? U.why(note) : !second && can(i) ? `<button type="button" class="gold press" data-claim="${i}">꿈도장 찍기</button>` : now ? U.gold('noteMap', '지도에서 길 보기') : U.why(done(i) ? second ? '함께 마친 이야기예요.' : '꿈도장을 찍은 의뢰예요.' : '앞의 의뢰를 마치면 시작돼요.');
        return { land: q.map, art: (second ? ERRAND2 : ERRAND)[i](second ? q : i), seal: done(i), way: second ? `두 번째 밤 · ${q.act}막` : C.acts[q.act], name: q.name, text: q.description, more: second && now && s().map >= 10 ? line('지금 할 일 · ' + api.instruction().replace(/^[^가-힣0-9A-Za-z]+/, '')) : '',
            nums: second ? num(W2.filter(q => s().flags[q.flag]).length, W2.length, '마친 이야기') : num(Math.min(q.goal, api.questCount(i)), q.goal, ok ? '다 했어요' : now ? '지금 하는 일' : '할 일') + num('+' + q.reward, null, claimed(i) ? '받은 꿈빛' : '받을 꿈빛') + (q.item ? `<div class="gift1">${api.icon(C.items[q.item].icon, 54)}${claimed(i) ? '받은' : '함께 받을'} 장비</div>` : ''),
            act: button + swap, acts,
            tiles: all.map((q, j) => [q, j]).filter(([q]) => q.act === act).map(([q, j]) => { const mine = j === (second ? now2() : open), ok = second ? done(j) : can(j); return { id: j, name: q.name, small: done(j) ? second ? '마쳤어요' : '꿈도장' : ok ? '도장 찍을 수 있어요' : mine ? '지금 하는 일' : '다음 할 일', back: q.map, seal: done(j), can: !second && ok }; }) };
    }
    function memories() {
        const own = m => s().memories.includes(m.id), m = C.memories[pick], [map, art] = MEMORY[m.id], have = own(m);
        return { land: map, art: have ? art() : null, way: '반짝 기억', name: have ? m.name : '아직 못 찾은 기억', text: have ? m.description : `${C.maps[map].name}에서 기다리고 있어요.<br>밤길을 걷다 보면 반짝여요.`, nums: num(C.memories.filter(own).length, C.memories.length, '찾은 기억'),
            tiles: C.memories.map((x, i) => ({ id: i, name: own(x) ? x.name : '못 찾은 기억', small: own(x) ? '' : C.maps[MEMORY[x.id][0]].name, art: MEMORY[x.id][1](), lock: !own(x) })) };
    }
    const friends = () => FRIENDS.filter(f => !f.night || s().visited.some(i => i >= 10));
    function creatures() {
        const list = friends(), f = list[pick], have = seenFriend(f), r = C.regionCreatures[f.id], c = C.creatures[f.base], name = x => C.regionCreatures[x.id]?.name || C.creatures[x.base].name, stuff = r && C.items[r.material];
        const worry = r ? r.worry : c.worry, story = r ? r.worry ? '걱정을 걷어 내고 본래 모습을 되찾았어요.' : r.lore : c.memory;
        return { land: f.maps[0], art: !have ? null : old ? worried(f.id) : calm(f.id), form: have, way: '어둑이 도감', name: name(f), text: have ? (worry ? `“${worry}”<br>` : '') + story : '처음 정화하면 걱정의 정체를 알 수 있어요.', more: have && r?.hint && !r.worry ? line(r.hint) : '',
            nums: num(list.filter(seenFriend).length, list.length, '만난 친구') + `<div class="fact"><b>${f.maps.map(i => C.maps[i].name).join('<br>')}</b>사는 곳</div>` + (stuff ? `<div class="gift1">${api.icon(stuff.icon, 54)}${stuff.name}</div>` : ''),
            act: have ? pill('data-form', old ? '정화된 모습 보기' : '정화 전 모습 보기') : U.why('밤길을 걷다 보면 만나요.'),
            tiles: list.map((x, i) => ({ id: i, name: name(x), small: seenFriend(x) ? '' : '아직', art: calm(x.id), lock: !seenFriend(x) })) };
    }
    function people() {
        const list = api.sides(), q = list[pick], who = C.npcs[q.npc].name;
        return { land: 2, art: { who: q.npc }, seal: q.done, way: who + '의 부탁', name: q.name, text: q.known ? q.goal : '마을에서 이야기를 나누면 부탁이 생겨요.', more: line((q.done ? '받은 것 — ' : '받을 것 — ') + q.reward), nums: num(q.done ? q.all : q.n, q.all, q.count),
            act: U.why(q.done ? '마음을 전했어요.' : q.known ? q.n >= q.all ? '다 모았어요. 찾아가서 전해요.' : '모이면 다시 찾아가요.' : '아직 만나지 않은 부탁이에요.') + (s().flags.completed ? pill('id="friendship"', '포포의 짧은 우정 이야기') : ''),
            tiles: list.map((x, i) => ({ id: i, name: x.name, small: x.done ? '전한 마음' : x.known ? '듣고 있는 부탁' : '아직', art: face(x.npc), back: 2, seal: x.done, lock: !x.known && !x.done })) };
    }

    /* ── the window ── */
    function open(next = page, chosen) {
        W.size(); note = chosen === undefined && next === page ? note : '';
        if (api.modalKind !== 'journal' || $('modal').classList.contains('hidden')) { stamp = null; last = null; lights = []; note = ''; next === 'missions' && (night = s().map >= 10 ? 1 : 0); chosen = chosen ?? -1; }
        if (next !== page) chosen = chosen ?? -1;
        page = next;
        if (chosen === -1) { old = false; pick = page === 'missions' ? night ? now2() < 0 ? W2.length - 1 : now2() : nextQuest() : page === 'memories' ? Math.max(0, C.memories.findIndex(m => s().memories.includes(m.id))) : page === 'creatures' ? Math.max(0, friends().findIndex(seenFriend)) : Math.max(0, api.sides().findIndex(q => q.known && !q.done)); if (page === 'missions') act = (night ? W2 : C.quests)[pick].act; }
        else if (chosen !== undefined) { if (chosen !== pick) old = false; pick = chosen; }
        const p = ({ missions, memories, creatures, people })[page](), wait = C.quests.filter((q, i) => can(i)).length, long = p.name.length > 15 ? ' l3' : p.name.length > 11 ? ' l2' : '', many = p.tiles.length > 4;
        const tabs = [['missions', '의뢰', 'star', wait], ['memories', '반짝 기억', 'heart'], ['creatures', '어둑이 도감', 'book'], ['people', '마을의 부탁', 'home']];
        const html = `<div class="tabs" role="group" aria-label="수첩">${tabs.map(([k, t, i, n]) => `<button type="button" class="press" data-tab="${k}"${k === page ? ' aria-current="page"' : ''}><span>${icon(i)}${t}${n ? `<b class="cnt num" aria-label="찍을 도장 ${n}">${n}</b>` : ''}</span></button>`).join('')}</div>${U.purse(stamp ? stamp.from : s().light)}
            <section class="q l" aria-live="polite"><p class="way sh">${p.way}</p><h1 class="${long}">${p.name}</h1><p class="read desc sh">${p.text}</p>${p.more || ''}<div class="nums">${p.nums}</div></section>
            <div class="qact l">${p.act || ''}</div>${p.form ? `<button type="button" class="look" data-form aria-label="${old ? '정화된 모습 보기' : '정화 전 모습 보기'}"></button>` : ''}
            <div class="tiles${many ? ' many' : ' n' + p.tiles.length}" role="group">${p.tiles.map(t => `<button type="button" class="tile${t.id === pick ? ' sel' : ''}${t.lock ? ' lock' : ''}${t.can ? ' can' : ''}" data-q="${t.id}" aria-pressed="${t.id === pick}" aria-label="${t.name}${t.small ? ' · ' + t.small : ''}">${t.back != null ? `<i style="background-image:url('${LAND[C.maps[t.back].backdrop]}')"></i>` : ''}${t.art ? '<canvas></canvas>' : ''}${t.seal ? `<span class="stp">${B.L.F ? icon('star') : page === 'missions' && !night && act < 5 ? '순찰<br>완료' : icon('check')}</span>` : ''}<span class="t"><span>${t.name}</span>${t.small ? `<small>${t.small}</small>` : ''}</span></button>`).join('')}</div>${p.acts ? `<div class="acts l" role="group" aria-label="막">${p.acts}</div>` : ''}`;
        const sign = page + night + pick + old; if (sign !== shown) { shown = sign; born = B.T; }
        W.show(api, 'journal', '지킴이 수첩', html, { scene: { h: s().active, bg: land(p.land), art: p.art, seal: p.seal }, redraw: () => open(), key });
        waiting = p.tiles.filter(t => t.art).map(t => [box().querySelector(`[data-q="${t.id}"] canvas`), t.art]);
        box().querySelector('.tile.sel')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); $('modal').scrollLeft = $('modal').scrollTop = 0;
        const on = (sel, run) => box().querySelectorAll(sel).forEach(b => b.onclick = () => run(b));
        on('[data-tab]', b => { stamp = null; open(b.dataset.tab, b.dataset.tab === page ? pick : -1); });
        on('[data-q]', b => { stamp = null; open(page, Number(b.dataset.q)); });
        on('[data-act]', b => { stamp = null; const n = Number(b.dataset.act); if (b.getAttribute('aria-disabled')) { note = '앞선 이야기에서 단서를 찾으면 열려요.'; return open(); } act = n; if (n === 5) return open(page, Math.max(0, C.chapterBridge.steps.findIndex(x => !s().flags[x.flag]))); const all = night ? W2 : C.quests, ids = all.map((q, i) => i).filter(i => all[i].act === n), at = night ? now2() : nextQuest(); open(page, ids.includes(at) ? at : ids[0]); });
        on('[data-night]', () => { night = 1 - night; stamp = null; open(page, -1); });
        on('[data-form]', () => { old = !old; open(); });
        on('[data-claim]', b => claim(Number(b.dataset.claim)));
        on('#noteMap', () => api.openMap());
        on('#friendship', () => { api.closeModal(); api.dialogue('friendship'); });
    }
    function key(e) {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.code)) return false;
        const list = [...box().querySelectorAll('[data-q]')], i = list.findIndex(b => b.classList.contains('sel')), to = list[Math.max(0, Math.min(list.length - 1, i + (e.code === 'ArrowRight' ? 1 : -1)))];
        e.preventDefault(); if (to && to !== list[i]) { const id = to.dataset.q; to.click(); box().querySelector(`[data-q="${id}"]`)?.focus({ preventScroll: true }); }
        return true;
    }
    function claim(i) {
        if (!can(i) || stamp) return;
        const from = s().light, gift = C.quests[i].item;
        s().claimed.push(i); s().light += C.quests[i].reward;
        api.add('cookie', 1, false); if (gift) api.add(gift, 1, false);
        api.save(); api.refresh();
        if (gift) api.toast(C.items[gift].name + '(공격 +1)도 받았어요 — 가방에서 껴 보세요', 5); // the stamp and the lights tell the rest
        if (B.still) { api.sound('questStamp'); open(); return; }
        stamp = { t: 0, i, from, to: s().light };
        box().querySelector('.qact').style.visibility = 'hidden';
    }

    /* ── picture ── */
    const at = () => { const { W: w, H, F } = B.L; return { x: w * (F ? .775 : .735), y: H * (F ? .375 : .4), R: F ? Math.min(92, H * .235) : Math.min(212, H * .262) }; };
    function put(c, spec, x, foot, w, h) { const im = B.art(spec.name), b = spec.box || [0, 0, im.width, im.height], k = Math.min(w / b[2], h / b[3]); c.drawImage(im, ...b, x - b[2] * k / 2, foot - b[3] * k, b[2] * k, b[3] * k); }
    const whole = im => im.complete && im.naturalWidth;
    W.add('journal', FILES, () => last ? [] : [B.S.bg], dt => {
        const c = B.c, { W: w, H, F } = B.L, S = B.S, T = B.T, t = B.still ? 9 : T - born, { x, y, R } = at(), im = B.art(S.bg);
        if (whole(im)) last = im;
        waiting = waiting.filter(([e, spec]) => { // the small pictures on the tiles
            if (!e || !whole(B.art(spec.name))) return !!e;
            e.width = e.height = 176; put(e.getContext('2d'), spec, 88, 170, 166, 160); return false;
        });
        if (stamp) {
            const was = stamp.t, v = stamp; v.t += dt;
            if (was < .34 && v.t >= .34) { api.sound('questStamp'); U.spray(x + R * .5, y + R * .5, 60, 560); lights = [...Array(9)].map((_, i) => -i * .05); }
            const e = box().querySelector('.purse b'); if (e) e.textContent = Math.round(v.from + (v.to - v.from) * B.out(B.seg(v.t, 1.05, 1.75)));
            if (v.t > 1.95) { stamp = null; const to = nextQuest(); act = C.quests[to].act; open(page, to); return; }
        }
        const v = stamp?.t ?? -1, sh = v > .3 && v < .55 ? (1 - B.seg(v, .3, .55)) * (F ? 6 : 12) : 0;
        c.save(); c.translate(Math.sin(T * 90) * sh, Math.cos(T * 70) * sh);
        U.ground(last, 1.12 + .03 * Math.sin(T * .2), .5 + .06 * Math.sin(T * .15), .6);
        B.fill('rgba(12,20,64,.34)'); B.fill(B.line(0, 0, w * .72, w * .12, [[0, 'rgba(9,16,48,.94)'], [.55, 'rgba(9,16,48,.72)'], [1, 'rgba(9,16,48,0)']]));
        B.glow(x, y, R * 1.9, '#ffb64a', .34); U.ring(x, y, R * (1 + .01 * Math.sin(T * 1.6)), 0, 0, F);
        const p = pop(B.seg(t, .04, .42)), bob = Math.sin(T * 2) * R * .015;
        c.save(); c.shadowColor = '#ffe0a0'; c.shadowBlur = 24;
        if (S.art?.who) U.person(S.art.who, x, y + R * .84, R * 2.05 * p);
        else if (S.art && whole(B.art(S.art.name))) put(c, S.art, x, y + R * .74 + bob, R * 1.62 * p, R * 1.42 * p);
        else if (!S.art) { B.star(x, y, R * .42 * p, 0, '#3b5688'); c.shadowBlur = 0; c.fillStyle = '#dbe6f4'; c.font = `400 ${R * .46}px DreamJua`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x, y + R * .03); c.textBaseline = 'alphabetic'; }
        c.restore();
        B.fill(B.line(0, H * .6, 0, H, [[0, 'rgba(8,14,42,0)'], [1, 'rgba(8,14,42,.88)']]));
        if (S.seal || stamp) {
            const a = stamp ? B.seg(v, .1, .34) : 1, k = (3.2 - 2.2 * B.inOut(a)) * (F ? .56 : 1.2), sx = x + R * .56, sy = y + R * .56;
            if (v > .34 && v < .95) { const q = B.seg(v, .34, .9); c.globalAlpha = 1 - q; c.strokeStyle = '#ffe3a0'; c.lineWidth = 12 * (1 - q); c.beginPath(); c.arc(sx, sy, R * (.4 + 1.2 * B.out(q)), 0, 7); c.stroke(); c.globalAlpha = 1; }
            if (a > 0) U.seal(sx, sy, k, a, page === 'missions' && !night && act < 5 ? '순찰 완료' : page === 'people' ? '전한 마음' : '마쳤어요');
        }
        c.restore();
        lights = lights.map(q => q + dt).filter(q => q < .8);
        for (const q of lights) { const a = B.seg(q, .05, .8); if (a <= 0) continue; const e = B.inOut(a), x0 = x + R * .5, y0 = y + R * .5, lx = x0 + (w - (F ? B.L.SX + 130 : 190) - x0) * e, ly = y0 + ((F ? 30 : 48) - y0) * e - Math.sin(Math.PI * a) * 90; B.glow(lx, ly, F ? 16 : 30, '#ffd35e', .9); B.star(lx, ly, F ? 6 : 11, T * 5, '#fffbe2'); }
        U.sparks(dt); B.dust(16);
    });
    return { open };
};
