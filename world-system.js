'use strict';
window.createDreamWorld = function (api) {
    const C = window.DREAM_CONTENT, $ = id => document.getElementById(id), s = () => api.state;
    const lookSlots = { head: '머리', neck: '목', back: '등', aura: '발자국' };
    let selectedLook = 'softScarf', lookFilter = 'all';
    function initialize(state) {
        for (const f of C.worldFlags)
            state.flags[f] = false;
        state.version = 3;
        state.world = { look: { head: null, neck: 'softScarf', back: null, aura: null }, tideStep: 0, vanes: [0, 0, 0], treasure: [], harvestAt: {} };
        state.rpg.inventory.softScarf = 1;
        return state;
    }
    function migrate(state, raw) {
        const w = state.world, r = raw.world;
        if (raw.version < 3) {
            const oldMap = raw.version === 1 ? [0, 1, 2, 8, 12, 14] : [0, 1, 2, 3, 8, 9, 10, 12, 13, 14];
            state.claimed = (raw.claimed || []).map(i => oldMap[i]).filter(Number.isInteger);
            if (state.flags.completed)
                C.worldFlags.forEach(f => state.flags[f] = true);
            else if (state.flags.readyForBoss) {
                ['tideAttuned', 'windAttuned', 'starChartRead', 'archiveRead'].forEach(f => state.flags[f] = true);
            }
        }
        if (r && typeof r === 'object') {
            for (const k of Object.keys(lookSlots)) {
                const id = r.look?.[k];
                w.look[k] = C.items[id]?.cosmeticSlot === k && state.rpg.inventory[id] > 0 ? id : null;
            }
            w.tideStep = Math.min(3, Math.max(0, Number(r.tideStep) || 0));
            if (Array.isArray(r.vanes) && r.vanes.length === 3)
                w.vanes = r.vanes.map(v => Number.isInteger(v) && v >= 0 && v < 4 ? v : 0);
            if (Array.isArray(r.treasure))
                w.treasure = [...new Set(r.treasure.filter(id => C.objects.some(o => o.kind === 'treasure' && o.id === id)))];
            for (const [id, t] of Object.entries(r.harvestAt || {}))
                if (C.objects.some(o => o.kind === 'herb' && o.id === id) && Number.isFinite(t))
                    w.harvestAt[id] = Math.max(0, t);
            C.worldFlags.forEach(f => state.flags[f] = raw.flags?.[f] === true);
        }
        state.rpg.inventory.softScarf = 1;
        return state;
    }
    // Choose a keeper: the picture itself is the choice. The bright side is chosen, the dark side is the other one.
    function selectHero(confirm) {
        const DW = window.DREAM_WINDOWS, { at, pill, icon } = window.DREAM_WINDOW_UI, P = window.DREAM_HERO_PROFILES;
        let choice = 'ari', story = false, said = '';
        function choose(id) {
            if (choice === id) { DW.play(); return; }
            choice = id; story = false;
            said = `${P[id].name} 선택. ${P[id].quote}`;
            DW.play(.42); render(true, `[data-hero="${id}"]`);
            $('stage').dispatchEvent(new CustomEvent('dream-hero-choice', { bubbles: true, detail: { id } }));
        }
        function render(fresh, focus) {
            const { W, H, F, SX } = DW.size(), p = P[choice], ari = choice === 'ari', other = ari ? 'popo' : 'ari';
            const edge = W * .655, here = ari ? 'left' : 'right', top = F ? 70 : 90, off = F ? 34 : 70; // edge = how far the bright side reaches
            const sides = ['ari', 'popo'].map(id => `<button type="button" class="side" data-hero="${id}" aria-pressed="${id === choice}" aria-label="${P[id].name} ${id === choice ? '대표 기술 보기' : '고르기'}"${at({ [id === 'ari' ? 'left' : 'right']: 0, top, width: (id === choice ? edge : W - edge) - off, height: H - top })}>${id === other ? `<span class="pill" style="${ari ? 'right' : 'left'}:${SX}px;bottom:${F ? 18 : 58}px"><span>${P[id].name} 고르기</span></span>` : ''}</button>`).join('');
            const words = `<div${at({ i: 1, bottom: F ? 20 : 44, 'text-align': here, width: F ? 230 : 360, [here]: F ? SX : 76 })}><h1 class="jua big">${p.name}</h1><p class="sh gold1">${p.title}</p><p class="sh jua quote">“${p.quote}”</p></div>`;
            const tools = `<div class="row0"${at({ i: 3, bottom: F ? 80 : 146, [here]: edge - (F ? 258 : 470) })}>${pill('id="heroCast"', (F ? '' : icon('star') + '대표 기술 · ') + window.DREAM_PROGRESS.names[choice].attack)}${pill('id="heroStory"', icon('book') + '이야기')}</div>`;
            const go = `<button type="button" id="confirmHero" class="gold press"${at({ i: 4, bottom: F ? 18 : 38, [here]: edge - (F ? 262 : 498) })}>${p.name}와 모험 시작</button>`;
            DW.show(api, 'character', '꿈 지킴이 선택', sides + words + tools + go + (story ? window.renderDreamHeroProfile(choice, pill) : '') + `<span class="sr" id="heroChoiceAnnouncement" role="status">${said}</span>`, {
                fresh, focus: story ? '.story' : focus, redraw: () => render(), scene: { h: choice },
                key(e) {
                    if (e.code === 'Escape' && story) { story = false; render(false, '#heroStory'); return true; }
                    if (!story && ['ArrowLeft', 'ArrowRight'].includes(e.code)) { e.preventDefault(); choose(e.code === 'ArrowLeft' ? 'ari' : 'popo'); return true; }
                }
            });
            document.querySelectorAll('[data-hero]').forEach(b => b.onclick = () => choose(b.dataset.hero));
            $('heroCast').onclick = () => DW.play();
            $('heroStory').onclick = () => { story = true; render(); };
            if ($('heroStoryClose')) $('heroStoryClose').onclick = () => { story = false; render(false, '#heroStory'); };
            $('confirmHero').onclick = () => { api.closeModal(); confirm(choice); };
        }
        DW.play(.6); render(true, '#confirmHero');
    }
    // The keeper stands in the ring with everything on. Only what is owned is on the shelf, and what can be made right now.
    function wardrobe(id = selectedLook, filter = lookFilter) {
        if (api.mode !== 'play' && !(api.mode === 'modal' && ['wardrobe', 'bag', 'npc', 'characterDetail'].includes(api.modalKind))) return;
        const U = window.DREAM_BENCH, look = s().world.look, enough = k => !api.own(k) && Object.entries(C.costumeRecipes[k] || { x: 1 }).every(([m, n]) => api.own(m) >= n);
        if (api.modalKind !== 'wardrobe') filter = 'all';
        lookFilter = filter;
        const on = k => look[C.items[k].cosmeticSlot] === k, ids = Object.keys(C.items).filter(k => C.items[k].type === 'costume' && (filter === 'all' || C.items[k].cosmeticSlot === filter) && (api.own(k) > 0 || enough(k))).sort((a, b) => enough(a) - enough(b));
        if (!ids.includes(id)) id = ids.find(on) || ids[0] || null;
        selectedLook = id;
        const item = C.items[id], worn = item && on(id), make = item && !api.own(id), redraw = () => wardrobe(id, filter);
        const detail = !item ? '<h1>아직 비어 있어요</h1><p class="read sh">모험에서 얻은 꾸미기가 여기에 걸려요.</p>'
            : `${U.kind(item.grade, lookSlots[item.cosmeticSlot])}<h1>${item.name}</h1><p class="read sh">${item.lore}</p>${make ? Object.entries(C.costumeRecipes[id]).map(([k, n]) => U.cost(api.icon(C.items[k].icon, 46), C.items[k].name, api.own(k), n)).join('') + U.gold('makeLook', '만들기') : (worn ? U.now('입고 있어요') + `<div class="row0">${U.pill('id="wearLook"', '벗기')}</div>` : U.gold('wearLook', '입기'))}<p class="sm sh">꾸미기는 모습만 바꿔요. 장비의 힘은 그대로예요.</p>`;
        U.show(api, 'wardrobe', '꾸미기', {
            hold: '<canvas id="lookPreview" width="900" height="975" role="img" aria-label="지금 입은 모습"></canvas>', detail, redraw, scene: { h: s().active },
            html: U.filters('look-filter', [['all', '전체'], ...Object.entries(lookSlots)], filter) + U.cells('look', '꾸미기', ids.map(k => ({ id: k, icon: api.icon(C.items[k].icon, 96), sel: k === id, grade: C.items[k].grade, mark: api.own(k) ? on(k) ? 'check' : '' : 'plus', dim: !api.own(k), label: `${C.items[k].name}, ${C.grades[C.items[k].grade].name}${on(k) ? ', 입은 중' : api.own(k) ? '' : ', 만들 수 있어요'}` })), '이 자리에는 아직 없어요.', 12),
            on: { look: k => wardrobe(k, filter), 'look-filter': f => wardrobe(null, f) },
            click: {
                wearLook() { look[item.cosmeticSlot] = worn ? null : id; api.sound('equip'); api.save(); if (!worn) U.burst(); redraw(); },
                makeLook() {
                    if (U.busy() || !enough(id)) return;
                    Object.entries(C.costumeRecipes[id]).forEach(([k, n]) => api.take(k, n)); api.add(id, 1, false); api.save();
                    U.make(api, { say: '완성!', done() { api.sound('clear'); redraw(); } });
                }
            }
        });
        api.preview($('lookPreview'));
    }
    function gateOpen(gate) {
        if (!gate)
            return true;
        if (gate === 'bossReady')
            return s().flags.completed || ['readyForBoss','bridgeOpened','archiveRead','starChartRead'].every(f=>s().flags[f]);
        return !!s().flags[gate];
    }
    function exits(map = s().map) {
        return C.exits[map];
    }
    function travel(ex) {
        if (!gateOpen(ex.gate)) {
            api.toast(ex.hint || '이야기의 다음 단서를 먼저 찾아주세요.', 4);
            return;
        }
        api.enterMap(ex.to, false, ex.arrivalX, ex.arrivalY ?? 651);
        if (s().map === ex.to) api.fx(api.player.x, api.player.y, 'portal');
    }
    function nearestExit() {
        return exits().filter(e => Math.abs(e.x - api.player.x) < 90 && Math.abs(api.player.y - (e.y ?? 651)) < 65).sort((a, b) => Math.abs(a.x - api.player.x) - Math.abs(b.x - api.player.x))[0] || null;
    }
    function route(dest) {
        const visited = new Set([s().map]), queue = [{ map: s().map, first: null }];
        while (queue.length) {
            const n = queue.shift();
            if (n.map === dest)
                return n.first;
            for (const ex of exits(n.map)) {
                if (visited.has(ex.to) || !gateOpen(ex.gate))
                    continue;
                visited.add(ex.to);
                queue.push({ map: ex.to, first: n.first || ex });
            }
        }
        return null;
    }
    const specialKinds = ['tideBell', 'windVane', 'starChart', 'archiveBook', 'waterWheel', 'treasure'];
    function isSpecial(obj) {
        return specialKinds.includes(obj.kind);
    }
    function label(obj) {
        return { tideBell: ['낮은 조수종', '가운데 조수종', '높은 조수종'][obj.index] + ' 울리기', windVane: '풍향계 돌리기 · ' + ['북', '동', '남', '서'][s().world.vanes[obj.index] || 0], starChart: '오래된 별지도 읽기', archiveBook: '마지막 순찰 기록 읽기', waterWheel: '꿈빛 수차 복구하기', treasure: '기억이 담긴 상자 열기' }[obj.kind];
    }
    function cleared() {
        return !api.enemies.some(e => !e.dead && !e.wild);
    }
    function finish(flag, memory, item, dialogue, rung) {
        if (s().flags[flag])
            return;
        s().flags[flag] = true;
        if (item)
            api.add(item);
        api.memory(memory);
        if (!rung) api.sound('clear');
        api.save();
        api.dialogue(dialogue);
        api.refresh();
    }
    function interact(obj) {
        const w = s().world;
        if (obj.kind === 'treasure') {
            if (w.treasure.includes(obj.id)) {
                api.toast('이 상자의 기억은 이미 가방에 담았어요.');
                return;
            }
            w.treasure.push(obj.id);
            api.add('thread', 2);
            api.add(obj.id === 'tideTreasure' ? 'seaGlass' : 'dreamDust', 4);
            s().light += 20;
            api.sound('chest');
            api.save();
            return;
        }
        if (obj.kind === 'tideBell') {
            if (s().flags.tideAttuned) {
                api.sound('note');
                api.toast('바다의 신호가 별지도에 남아 있어요.');
                return;
            }
            if (!cleared()) {
                api.toast('먼저 동굴의 어둑이들을 정화하면 종소리가 잘 들릴 거예요.');
                return;
            }
            const order = [0, 2, 1];
            if (obj.index === order[w.tideStep]) {
                w.tideStep++;
                api.sound('note');
                api.toast('조수종 ' + w.tideStep + '/3 · 낮은 종 → 높은 종 → 가운데 종');
            }
            else {
                w.tideStep = obj.index === 0 ? 1 : 0;
                api.sound('close');
                api.toast('파도에 적힌 순서: 낮음 → 높음 → 가운데. 다시 들어봐요.', 4);
            }
            api.save();
            if (w.tideStep === 3) {
                api.add('seaGlass', 3, false);
                finish('tideAttuned', 'tideMemory', 'tideScarf', 'tideSolved');
            }
            return;
        }
        if (obj.kind === 'windVane') {
            if (s().flags.windAttuned) {
                api.toast('바람의 신호를 되찾았어요. 관측소 언덕길이 열려 있어요.');
                return;
            }
            w.vanes[obj.index] = (w.vanes[obj.index] + 1) % 4;
            api.sound('equip');
            api.toast(['서쪽', '가운데', '동쪽'][obj.index] + ' 풍향계 · ' + ['북', '동', '남', '서'][w.vanes[obj.index]] + ' / 비문의 방향: 동 → 서 → 북', 4);
            api.save();
            if (w.vanes.every((v, i) => v === [1, 3, 0][i]) && cleared())
                finish('windAttuned', 'windMemory', null, 'windSolved');
            else if (w.vanes.every((v, i) => v === [1, 3, 0][i]))
                api.toast('방향은 맞아요. 정원의 어둑이를 정화하면 바람이 이어져요.');
            return;
        }
        if (obj.kind === 'starChart') {
            if (s().flags.starChartRead) {
                api.toast('옛 지도에는 창고 골목과 기록실이 이어져 있어요.');
                return;
            }
            if(!s().flags.cookedFirst){api.toast('첫 순찰 도시락을 마들렌과 준비한 뒤 별지도를 읽어요.',4);return;}
            if (!s().flags.tideAttuned || !s().flags.windAttuned) {
                api.toast('바다와 바람의 두 신호가 필요해요. 두 갈래 조사부터 마쳐요.', 4);
                return;
            }
            window.DREAM_SMALL.stars(api, '함께 그리는 별지도', ['', '달이', ' ', '바다를', ' 비추고, ', '바람이', ' 돌아오는 길을 잇는다.'], [['moon', '달'], ['sea', '파도'], ['wind', '바람']], () => finish('starChartRead', 'chartMemory', null, 'chartSolved'));
            return;
        }
        if (obj.kind === 'archiveBook') {
            if (s().flags.archiveRead) {
                api.toast('편지 조각을 뒤뚱에게 맡기면 그날의 말을 온전히 읽을 수 있어요.');
                return;
            }
            if (!cleared()) {
                api.toast('기록을 감싸고 있는 어둑이들을 먼저 정화해주세요.');
                return;
            }
            s().flags.archiveRead = true;
            api.add('starCrown');
            api.save();
            api.dialogue('archiveRead');
            return;
        }
        if (obj.kind === 'waterWheel') {
            if (s().flags.bridgeOpened) {
                api.toast('수차가 꿈빛을 등대로 보내고 있어요. 항구 승강기를 이용할 수 있어요.');
                return;
            }
            if (!s().flags.readyForBoss) {
                api.toast('반장에게 임명장을 보여드리면 수차와 창고의 열쇠를 받을 수 있어요.', 4);
                return;
            }
            if (!cleared()) {
                api.toast('물길의 어둑이를 정화해서 수차 주변을 정리해주세요.');
                return;
            }
            window.DREAM_SMALL.pipes(api, () => finish('bridgeOpened', 'waterMemory', null, 'bridgeSolved', true)); // the wheel has already rung
        }
    }
    function update() {
        const state = s();
        if (!state?.world)
            return;
        const grants = [['replyDelivered', 'mailBag'], ['beaconsRewarded', 'lampPack'], ['completed', 'starTrail']];
        for (const [flag, id] of grants)
            if (state.flags[flag] && !api.own(id)) {
                api.add(id);
                api.save();
            }
        if (api.mode !== 'play')
            return;
        if (state.map === 6 && !state.flags.windAttuned && state.world.vanes.every((v, i) => v === [1, 3, 0][i]) && cleared())
            finish('windAttuned', 'windMemory', null, 'windSolved');
        const r = state.rpg, w = state.world;
        for (const id of r.gathered) {
            if (w.harvestAt[id] === undefined)
                w.harvestAt[id] = state.time;
        }
        r.gathered = r.gathered.filter(id => {
            if (state.time - w.harvestAt[id] < 90)
                return true;
            delete w.harvestAt[id];
            return false;
        });
    }
    return { initialize, migrate, selectHero, wardrobe, gateOpen, exits, travel, nearestExit, route, isSpecial, label, interact, update };
};
