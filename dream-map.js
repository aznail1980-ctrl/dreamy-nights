'use strict';
/* One map with three pages: around me (L) · the island (M) · the sea of dreams (V). Gates and travel stay in world-system.js; here they are only shown. */
window.createDreamMap = function (api) {
    const { icon, at } = window.DREAM_WINDOW_UI, W = window.DREAM_WINDOWS, B = W.brush, C = window.DREAM_CONTENT, $ = id => document.getElementById(id), D = Math.PI / 180, TAU = Math.PI * 2;
    const SHORT = ['첫잠 해변', '살랑바람 길', '잠의 항구', '창고 골목', '창고 깊은 곳', '조수 동굴', '바람 정원', '별 관측소', '순찰 기록실', '등대 아래 물길'];
    // Where each place sits on its painting, in hundredths.
    const PLACE = [[22, 70], [22, 45], [48, 42], [75, 42], [85, 64], [15, 19], [39, 18], [68, 11], [86, 24], [57, 70], [20, 77], [49, 54], [16, 45], [84, 31], [82, 74], [43, 18], [70, 12], [51, 84], [82, 47], [39, 33]];
    const LAND = [[21, 64], [20, 24], [48, 19], [53, 45], [82, 17], [82, 49], [67, 81]];
    const THING = { herb: '별잎', chest: '보물상자', treasure: '기억 상자', beacon: '길등', altar: '항구 꿈종', tideBell: '조수종', windVane: '풍향계', starChart: '별지도', archiveBook: '순찰 기록', waterWheel: '꿈빛 수차' };
    const FLOOR = [.63, .46, .17], CELL = [.74, .45, .17], TAB = { KeyL: 'near', KeyM: 'isle', KeyV: 'sea' };
    const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pop = x => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };
    const chance = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
    const s = () => api.state, second = () => s().map >= 10, world = i => i < 10 ? 0 : 1, name = i => i < 10 ? SHORT[i] : C.maps[i].name, seen = i => s().visited.includes(i), sailed = () => !!s().flags.ovenRouteReady || second();
    const known = i => i < (window.DREAM_WORLD2 ? 2 : 1) || i === 1; // lands beyond the second night stay unnamed
    let page = 'isle', pick = 0, land = 0, spot = 0, spots = [], roads = [], goal = null, trip = null, t0 = null, dx = 0, dy = 0, boxes = null, night = null, terrain = null, blur = null, medal = null, sparks = [];
    const cam = { x: .55, y: .35, z: 1.14, nx: .5, nz: 1, wx: .21, wy: .64 };

    /* ── what the map knows ── */
    function read() {
        const w = world(s().map); goal = api.target(); roads = [];
        for (let a = w * 10; a < w * 10 + 10; a++) for (const e of C.exits[a] || []) { const one = !C.exits[e.to].some(r => r.to === a); if (world(e.to) === w && (a < e.to || one)) roads.push({ a, b: e.to, one, open: api.gateOpen(e.gate), hint: e.hint }); }
    }
    const goalMap = () => goal && world(goal.map) === world(s().map) ? goal.map : -1;
    const touching = i => roads.filter(r => r.a === i || r.b === i), other = (r, i) => r.a === i ? r.b : r.a;
    function way(from, to) { // the open road between two places
        const list = [[from]], done = new Set([from]);
        while (list.length) { const p = list.shift(), n = p[p.length - 1]; if (n === to) return p; for (const r of touching(n)) if (r.open && !done.has(other(r, n))) { done.add(other(r, n)); list.push([...p, other(r, n)]); } }
        return [from, to];
    }
    // What the one button under a place says: [words, can it be pressed, why].
    function offer(i) {
        const here = i === s().map, near = touching(i).find(r => r.open && !(r.one && r.a === i) && seen(other(r, i))), shut = touching(i).find(r => !r.open && r.hint);
        if (here) return ['지금 여기예요', false, ''];
        if (second()) return i === goalMap() ? ['길 따라가기', true, '지도를 닫으면 별이 길을 알려 줘요.'] : seen(i) || near ? ['걸어서 가요', false, '이어진 문을 지나 걸어서 만나요.'] : ['아직 갈 수 없어요', false, shut?.hint || '이어진 곳부터 찾아가요.'];
        if (seen(i)) return !s().flags.metLumen ? ['아직 갈 수 없어요', false, '먼저 항구의 루멘에게 꺼져가는 등대 이야기를 들어요.'] : i === 4 && !api.gateOpen('bossReady') ? ['아직 갈 수 없어요', false, '반장의 열쇠와 물길 복구가 필요해요.'] : ['이곳으로 돌아가기', true, ''];
        if (i === goalMap()) return ['길 따라가기', true, '지도를 닫으면 별이 길을 알려 줘요.'];
        return near ? ['걸어서 찾아가기', false, `${name(other(near, i))}에서 이어지는 길을 걸어가면 만나요.`] : ['아직 갈 수 없어요', false, shut?.hint || '이어진 곳부터 찾아가요.'];
    }
    const tier = y => Math.max(0, Math.min(2, Math.round((651 - y) / 310)));
    // The lay of the second night, each with its picture and how it is used.
    const LAY = { 0: '부푸는 반죽', 1: '설탕눈 길', 2: '제분 풍차', 5: '오븐 랙 사다리', 6: '기억 저울' }, lay = i => `<svg class="lay" viewBox="${i % 4 * 384} ${Math.floor(i / 4) * 512} 384 512" aria-hidden="true"><image href="assets/world2/atlas-icons-w2.webp" width="1536" height="1024"/></svg>`;
    function ground2(m) {
        const R = window.DREAM_W2_ROUTES, v = s(), i = v.map; if (!R || i < 10 || i > 19) return [];
        const scale = i === 15 && window.DREAM_W2_OBJECTS.find(o => o.id === 'scale');
        return [...(i === 10 ? R.pads.map((p, k) => R.risen(v, k) ? [0, p.x, p.y - 125, '반죽이 부풀었어요. 위에서 점프하면 더 높이 올라가요.'] : [0, p.x, p.y, '주변 밀가루뭉치를 정화하면 반죽 발판이 부풀어요.']) : []),
            ...(i === 13 ? [[1, 2200, 431, v.w2.snow || v.flags.w2_sugarSnowSlope ? '설탕눈을 치워 위쪽 길이 열렸어요.' : '설탕눈 길을 따라 내려가 단서를 찾아요.']] : []),
            ...(i === 16 ? [[2, R.mill.x, R.mill.y, '풍차 끝 발판에 올라 기다린 뒤 오른쪽 위 길로 점프해요.']] : []),
            ...(scale ? [[6, scale.x, scale.y, v.w2.scales >= 3 ? '세 기억을 모았어요. 저울 앞에서 상호작용해 연결해요.' : '세 갈래 길에서 기억을 찾은 뒤 중앙 저울로 돌아와요.']] : []),
            ...m.ladders.map(l => [5, l.x, (l.top + l.bottom) / 2, '위·아래 방향으로 올라가거나 내려갈 수 있어요.'])];
    }
    function around() {
        const m = C.maps[s().map], p = api.player, cells = s().remaster.explored[m.id] || [], levels = [651, ...new Set(m.platforms.map(v => v.y))].sort((a, b) => b - a);
        const floor = y => m.dungeon ? levels.findIndex(v => Math.abs(v - y) < 8) + 1 + '단' : tier(y) + 1 + '층', cell = o => tier(o.y) * 10 + Math.max(0, Math.min(9, Math.floor(o.x / m.width * 10))), met = o => cells.includes(cell(o)) || Math.hypot(o.x - p.x, o.y - p.y) < 250;
        spots = [{ kind: 'me', label: '내 위치', x: p.x, y: p.groundY ?? p.y, line: '에 서 있어요' }];
        let to = goal; if (to && to.map !== s().map) { const ex = api.route(to.map); to = ex ? { x: ex.x, y: ex.y ?? 651, label: name(to.map) + ' 가는 길' } : null; }
        if (to) spots.push({ kind: 'goal', label: to.label, x: to.x, y: to.y ?? 651, line: '에 있어요' });
        for (const [id, n] of Object.entries(C.npcs)) if (n.map === s().map && met(n)) spots.push({ kind: 'npc', id, label: n.name, x: n.x, y: n.y, line: '에 있어요' });
        for (const o of C.objects) if (o.map === s().map && met(o)) spots.push({ kind: 'thing', label: THING[o.kind] || '꿈의 흔적', x: o.x, y: o.y, line: '에서 찾았어요' });
        for (const o of m.devices) if (met(o)) spots.push({ kind: 'thing', label: o.label || '꿈의 흔적', x: o.x, y: o.y, say: o.kind === 'switch' ? s().remaster.devices.includes(o.id) ? '다리가 펼쳐져 있어요' : '돌리면 다리가 펼쳐져요' : '', line: '에 있어요' });
        for (const [pic, x, y, say] of ground2(m)) if (met({ x, y })) spots.push({ kind: 'thing', pic, label: LAY[pic], x, y, say });
        spots.forEach(o => { o.floor = floor(o.y); });
        return cells;
    }

    /* ── words ── */
    const head = '<canvas width="168" height="168" data-me></canvas>';
    const pin = (attrs, look, on, label, body, words) => `<button type="button" class="pin ${look}${on ? ' sel' : ''}" ${attrs} aria-pressed="${on}" aria-label="${label}">${body}<b>${words}</b></button>`;
    function isle() {
        const base = world(s().map) * 10, target = goalMap(), m = C.maps[pick], [words, can, why] = offer(pick), active = api.activeQuest(), count = s().visited.filter(i => world(i) === world(s().map)).length;
        const jobs = C.quests.filter((q, i) => q.map === pick && i <= active).map(q => q.name);
        const pins = Array.from({ length: 10 }, (_, k) => { const i = base + k, me = i === s().map, go = i === target, old = seen(i); return pin(`data-place="${i}"`, me ? 'me' : go ? 'goal' : old ? '' : 'dark', i === pick, `${C.maps[i].name} · ${me ? '지금 여기' : go ? '지금 할 일' : old ? '다녀온 곳' : '아직 어두운 곳'}`, me ? head : `<span class="d">${icon(go ? 'star' : old ? 'home' : 'lock')}</span>`, name(i)); }).join('');
        return `${pins}<section class="card in r" aria-live="polite"><div class="bgp"></div><div class="pic" style="background-image:url('${window.DREAM_ART_V49.files[m.backdrop]}');background-position:${{ town: 70, observatory: 45, beach: 60 }[m.id] || 50}% 40%"></div><div class="txt"><p class="kind">${m.region || '두 번째 밤'}</p><h2>${name(pick)}</h2><p>${m.description}</p><div class="lore">${jobs.length ? `<div><span>이곳의 일</span><i>${jobs.join('<br>')}</i></div>` : ''}${why && B.L.H < 380 ? '' : `<div><span>이어진 길</span><i>${touching(pick).map(r => `<span class="nb">${name(other(r, pick))}${!r.open ? ' (닫힘)' : r.one ? r.a === pick ? ' (돌아가는 길)' : ' (돌아오는 길)' : ''}</span>`).join(' · ')}</i></div>`}${pick === 11 ? '<div><span>왼쪽 문</span><i>오븐 골목 → 설탕눈 → 동굴 → 숙성실</i></div><div><span>오른쪽 문</span><i>풍차길 → 저장고 → 결선장</i></div>' : ''}</div></div><div class="foot">${why ? `<p class="why">${why}</p>` : ''}<button type="button" class="gold press" id="mapGo"${can ? '' : ' disabled'}>${words}</button></div></section>
            <p class="found in"${at({ i: 1 })}><span>${count >= 10 ? `${base ? '두 번째' : '첫 번째'} 밤을 모두 밝혔어요` : `${base ? '두 번째' : '첫 번째'} 밤 · 밝힌 곳`}</span><b class="num">${count} / 10</b></p>
            ${goal ? `<button type="button" class="goalbox press in l"${at({ i: 2 })} data-place="${target < 0 ? s().map : target}">${icon('star')}<span><small>지금 할 일</small><b>${$('questCard').dataset.title || goal.label}</b></span><p>${api.instruction().replace(/^[←→↑↓] /, '')}</p></button>` : ''}`;
    }
    function near(cells) {
        const m = C.maps[s().map], strata = m.sections.map((t, i) => `<p class="strata" data-floor="${i}"><span>${t}</span></p>`).join('');
        return `${strata}${spots.map((o, i) => pin(`data-spot="${i}"`, o.kind === 'me' ? 'me' : o.kind === 'goal' ? 'goal' : o.kind === 'npc' ? '' : 'dark thing', i === spot, `${o.label} · ${o.floor}`, o.kind === 'me' ? head : `<span class="d">${o.pic == null ? icon({ goal: 'star', npc: 'heart' }[o.kind] || 'foot') : lay(o.pic)}</span>`, o.kind === 'me' ? '나' : o.label)).join('')}
            <p class="found in"${at({ i: 1 })}><span>${m.name} · 밟아 본 곳</span><b class="num">${cells.length} / 30</b></p>
            <div class="tray near in"${at({ i: 2 })}>${spots.map((o, i) => `<button type="button" class="c press${i === spot ? ' on' : ''}" data-spot="${i}" aria-pressed="${i === spot}"><span>${o.kind === 'me' ? '<canvas class="round" width="128" height="128" data-me></canvas>' : o.kind === 'npc' ? `<canvas class="npc" width="152" height="152" data-npc="${o.id}"></canvas>` : `<span class="mark ${o.kind}">${o.pic == null ? icon(o.kind === 'goal' ? 'star' : 'foot') : lay(o.pic)}</span>`}<span><b>${o.label}</b><small>${o.floor}${o.say ? ' · ' + o.say : o.line}</small></span></span></button>`).join('')}</div>`;
    }
    function sea() {
        const f = s().flags, here = second() ? 1 : 0, w = C.worlds[land], fog = !known(land), [x, y] = LAND[land];
        const state = land === 0 ? f.completed ? '다시 밝힌 등대' : '우리의 첫 순찰' : land === 1 ? f.w2_completed ? '함께 다시 구운 밤' : f.ovenRouteReady ? '항로 개방' : '첫 밤 이후 · 출항 준비' : '아직 열리지 않은 항로';
        const row = (k, v) => `<div><span>${k}</span><i>${v}</i></div>`;
        return `${C.worlds.map((v, i) => pin(`data-land="${i}"`, i === here ? 'me' : known(i) ? '' : 'dark', i === land, known(i) ? v[0] + (i === here ? ' · 지금 여기' : '') : '아직 안개', i === here ? head : `<span class="d">${icon(known(i) ? 'book' : 'lock')}</span>`, known(i) ? v[0] : '아직 안개')).join('')}
            <section class="card sea in r" aria-live="polite"><div class="bgp"></div><div class="pic${fog ? ' fog' : ''}" style="background-image:url('${art().sea}');background-size:330%;background-position:${fog ? x : x - 6}% ${y}%"></div><div class="txt"><p class="kind">${B.L.F ? '' : '꿈의 기록 '}제${land + 1}권 · ${state}</p><h2>${fog ? '아직 안개' : w[0]}</h2><p>${fog ? '안개 너머에 섬 하나가 보여요. 아직은 이름도, 그곳의 이야기도 알 수 없어요.' : w[4]}</p>${fog ? '<p class="gold1">앞선 밤을 지키면 이름이 드러나요.</p>' : `<div class="lore">${row('남은 마음', w[1])}${row('주인공', w[2])}${row('걱정의 모습', w[3])}${row('닿는 빛', w[5])}</div>${land === 1 && !second() ? `<p class="gold1">${f.ovenRouteReady ? '잠의 항구 왼쪽 문에서 떠날 수 있어요.' : '첫 밤을 마치면 항구 왼쪽 문에서 떠나요.'}</p>` : land === 0 && second() ? '<p class="gold1">몽글 선착장 왼쪽 문으로 돌아갈 수 있어요.</p>' : ''}`}</div></section>
            <p class="found in"${at({ i: 1 })}><span>일곱 꿈의 땅 · 이름을 아는 곳</span><b class="num">2 / 7</b></p>`;
    }
    const art = () => ({ isle: second() ? 'assets/world2/atlas-island-w2.webp' : 'assets/atlas-island-v48.webp', sea: sailed() ? 'assets/world2/atlas-world-w2.webp' : 'assets/atlas-world-v48.webp' });
    const tabs = () => `<div class="tabs in" role="group" aria-label="지도 종류">${[['near', '내 주변', 'foot', 'L'], ['isle', '꿈섬', 'map', 'M'], ['sea', '잠의 바다', 'sea', 'V']].map(([k, t, i, key]) => `<button type="button" class="press" data-page="${k}"${k === page ? ' aria-current="page"' : ''}><span>${icon(i)}${t} <kbd>${key}</kbd></span></button>`).join('')}</div>`;

    /* ── open ── */
    function open(next = 'isle') {
        const inside = api.mode === 'modal' && api.modalKind === 'map';
        if (api.mode !== 'play' && !inside) return;
        page = next; trip = null; dx = dy = 0; land = second() ? 1 : 0; spot = 0; pick = s().map; read(); if (goalMap() >= 0) pick = goalMap();
        if (!inside) { cam.x = .55; cam.y = .35; cam.z = 1.14; cam.nz = 1; }
        draw(true);
    }
    function draw(fresh = false) {
        W.size(); boxes = null;
        const cells = page === 'near' && !trip ? around() : null;
        if (fresh) { t0 = null; if (page === 'near') { terrain = null; cam.nz = 1.02; cam.nx = spots[0].x / C.maps[s().map].width; } }
        if (page === 'near' && !terrain) { terrain = document.createElement('canvas'); terrain.width = 1536; terrain.height = 540; api.renderer.drawExplorationMap(terrain, s(), api.player, false); terrain.cells = cells; blur = B.sheet(48, 17); blur.getContext('2d').drawImage(terrain, 0, 0, 48, 17); }
        const html = trip ? `<div class="arrive" id="mapArrive" style="opacity:0"><p>${C.maps[trip.to].region || ''}</p><h2>${name(trip.to)}</h2></div>` : tabs() + { near: () => near(cells), isle, sea }[page]();
        W.show(api, 'map', '지도', html, { scene: { h: s().active }, redraw: () => draw(), key: keys, fresh });
        if (!fresh || trip) $('modalContent').querySelectorAll('.in').forEach(e => { if (!e.matches('.card') || trip) e.classList.remove('in'); });
        document.querySelectorAll('#modalContent [data-me]').forEach(e => window.DREAM_CAST.face(e, s().active));
        document.querySelectorAll('#modalContent [data-npc]').forEach(e => api.renderer.drawNeighbor(e, e.dataset.npc, s()));
        const go = $('mapGo'); if (go) go.onclick = travel;
    }
    $('modalContent').addEventListener('click', e => {
        const b = e.target.closest('button'), d = b?.dataset; if (!b || b.disabled || api.modalKind !== 'map') return;
        if (d.page) { page = d.page; draw(true); } else if (d.place) { pick = +d.place; dx = dy = 0; draw(); } else if (d.spot) { spot = +d.spot; draw(); } else if (d.land) { land = +d.land; draw(); }
    });
    function keys(e) {
        if (trip) { if (['Escape', 'Enter', 'Space'].includes(e.code) && trip.t > 1.5) finish(); return true; }
        if (TAB[e.code]) { if (TAB[e.code] === page) api.closeModal(); else { page = TAB[e.code]; draw(true); } return true; }
        const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (!v) return false;
        e.preventDefault();
        if (page === 'near') { spot = clamp(spot + (v[0] || -v[1]), 0, spots.length - 1); draw(); return true; }
        const list = page === 'isle' ? PLACE.map((p, i) => [i, ...p]).filter(p => world(p[0]) === world(s().map)) : LAND.map((p, i) => [i, ...p]), from = list.find(p => p[0] === (page === 'isle' ? pick : land));
        const best = list.filter(p => (p[1] - from[1]) * v[0] + (p[2] - from[2]) * v[1] > 1).map(p => { const a = (p[1] - from[1]) * v[0] + (p[2] - from[2]) * v[1], b = Math.abs((p[1] - from[1]) * v[1]) + Math.abs((p[2] - from[2]) * v[0]); return [a + b * 2, p[0]]; }).sort((a, b) => a[0] - b[0])[0];
        if (best) { if (page === 'isle') pick = best[1]; else land = best[1]; dx = dy = 0; draw(); }
        return true;
    }
    // Drag the island to look around.
    let hand = null;
    $('modal').addEventListener('pointerdown', e => { if (api.modalKind === 'map' && page === 'isle' && !trip && !e.target.closest('button,.card,.tray')) hand = [e.clientX, e.clientY]; });
    addEventListener('pointermove', e => { if (!hand) return; const k = $('modal').getBoundingClientRect().width / B.L.W; dx = clamp(dx - (e.clientX - hand[0]) / k / 1600, -.9, .9); dy = clamp(dy - (e.clientY - hand[1]) / k / 1070, -.9, .9); hand = [e.clientX, e.clientY]; });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { hand = null; });

    /* ── travel ── */
    function travel() {
        const to = pick;
        if (!offer(to)[1]) return;
        if (!seen(to) || second()) { api.closeModal(); return; } // the star over the road shows the way
        if (s().story || B.still) { api.closeModal(); api.enterMap(to); return; }
        page = 'isle'; trip = { t: 0, from: s().map, to, path: way(s().map, to) }; sparks = []; draw();
    }
    function finish() { trip = null; api.closeModal(); }

    /* ── picture ── */
    function view(im, z, fx, fy, ax, ay, over = 0) { const { W: w0, H: h0 } = B.L, k = Math.max(w0 / im.width, h0 / im.height) * z, w = im.width * k, h = im.height * k; return { w, h, x: clamp(ax * w0 - fx * w, w0 - w - over, 0), y: clamp(ay * h0 - fy * h, h0 - h, 0) }; }
    const veil = (y0, a, b) => { B.c.fillStyle = B.line(0, 0, 0, B.L.H, [[0, `rgba(7,13,38,${a})`], [.2, 'rgba(7,13,38,0)'], [.76, 'rgba(7,13,38,0)'], [1, `rgba(7,13,38,${b})`]]); B.c.fillRect(0, 0, B.L.W, B.L.H); };
    function dark(color, y, h, holes) { // a third of the size: only soft edges live here
        const { c, L } = B, w = Math.ceil(L.W / 3), tall = Math.ceil(L.H / 3);
        if (!night || night.width !== w || night.height !== tall) night = B.sheet(w, tall);
        const n = night.getContext('2d'); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, w, tall); n.fillStyle = color; n.fillRect(0, y / 3, w, h / 3); n.globalCompositeOperation = 'destination-out';
        for (const [x, y0, rx, ry] of holes) { if (rx < 3) continue; n.save(); n.translate(x / 3, y0 / 3); n.scale(rx / ry, 1); const r = ry / 3, g = n.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#000'); g.addColorStop(.58, 'rgba(0,0,0,.94)'); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.fillRect(-r, -r, r * 2, r * 2); n.restore(); }
        c.drawImage(night, 0, 0, L.W, L.H);
    }
    function clouds(x0, y0, i, n, r, rx, ry, u, a) { const { c, T } = B; for (let j = 0; j < n; j++) { const v = j / n * TAU + i, q = (r + chance(i, j) * r * .57) * u, x = x0 + Math.cos(v + T * .05) * rx * u + Math.sin(T * .25 + j) * 8, y = y0 + Math.sin(v + T * .05) * ry * u + 16 * u; c.fillStyle = B.round(x, y, q, [[0, `rgba(160,178,226,${a})`], [.6, `rgba(132,152,210,${a * .47})`], [1, 'rgba(120,140,200,0)']]); c.fillRect(x - q, y - q, q * 2, q * 2); } }
    // Names sit on their places, and step aside for the card, the menu and the edges of the screen.
    function pins(selector, where) {
        const { W: w0, H, F } = B.L, edge = page === 'near' ? 1e9 : w0 - (F ? 304 : 476), root = $('modalContent');
        boxes ||= [...root.querySelectorAll('.tabs,.found,.goalbox,.tray')].map(e => [e.offsetLeft - 6, e.offsetTop - 4, e.offsetLeft + e.offsetWidth + 8, e.offsetTop + e.offsetHeight + 4]).concat([[w0 - (F ? 76 : 130), 0, w0, F ? 60 : 84]]);
        root.querySelectorAll(selector).forEach(e => {
            const [x, y, a = 1] = where(e), slant = (1 - y / H) * (F ? 82 : 151); e.style.left = x + 'px'; e.style.top = y + 'px';
            let o = a * (1 - B.seg(x, edge - (F ? 44 : 78) + slant, edge - (F ? 28 : 50) + slant)); const b = e.querySelector('b');
            if (b) { if (!e.half) { e.half = b.offsetWidth / 2 + 3; e.low = b.offsetTop + b.offsetHeight - e.offsetHeight / 2 + 2; e.high = e.offsetHeight / 2; } 
                const bad = (half, low) => x - half < 2 || x + half > w0 - 2 || y - e.high < 2 || y + low > H - 2 || boxes.some(r => x + half > r[0] && x - half < r[2] && y + low > r[1] && y - e.high < r[3]);
                const crowded = bad(e.half, e.low), me = e.classList.contains('me'); // my own face stays without its name
                if (me) b.style.opacity = crowded ? 0 : 1;
                if (crowded && !(me && !bad(e.high - 6, e.high - 6))) o = 0;
            }
            if (o < .6 && a === 1) o = 0; e.style.opacity = o; e.style.pointerEvents = o < .3 ? 'none' : ''; e.tabIndex = o < .3 ? -1 : 0;
        });
    }
    function pictureIsle(dt) {
        const { c, L, T } = B, { W: w0, H, F } = L, t = B.still ? 9 : T - t0, me = s().map, target = goalMap(), base = world(me) * 10, im = B.art(second() ? 'isle2' : 'isle1');
        if (trip) { trip.t += dt; if (trip.t > 1.05 && !trip.gone) { trip.gone = true; api.enterMap(trip.to); if (s().map !== trip.to) { finish(); return; } } if (trip.t > 3.5) { finish(); return; } }
        const a = PLACE[trip ? trip.to : pick], mine = PLACE[trip ? trip.from : me], mid = !trip && pick === target && target !== me, to = mid ? [(a[0] + mine[0]) / 2, (a[1] + mine[1]) / 2 + (F ? 3 + (393 - H) * .13 : 4)] : a, ease = (k, v, sp) => { cam[k] = B.still ? v : cam[k] + (v - cam[k]) * (1 - Math.exp(-dt * sp)); };
        ease('x', clamp(to[0] / 100 + dx, .05, .95), trip ? 6 : 4); ease('y', clamp(to[1] / 100 + dy, .05, .95), trip ? 6 : 4); ease('z', trip?.t > .95 ? 3.4 : F ? 1.38 : 1.14, trip ? 5 : 4);
        const m = view(im, cam.z * (F && H < 380 && !trip ? .88 : 1) * (1 + .1 * (1 - B.out(Math.min(1, t / 1.1)))), cam.x, cam.y, F ? .36 : .38, .5, trip ? 0 : F ? 218 : 286), X = i => m.x + PLACE[i][0] / 100 * m.w, Y = i => m.y + PLACE[i][1] / 100 * m.h, u = m.w / 1500, all = Array.from({ length: 10 }, (_, k) => base + k);
        c.drawImage(im, m.x, m.y, m.w, m.h);
        // Night. Only the places already walked are lit, one after another as the beam passes over them.
        const lamp = second() ? [49, 54] : [43.5, 43], lx = m.x + lamp[0] / 100 * m.w, ly = m.y + lamp[1] / 100 * m.h, turn = -150 * D + B.out(Math.min(1, t / 1.5)) * 300 * D, lit = all.filter(seen);
        dark(`rgba(9,16,58,${lit.length >= 10 ? .35 : .8})`, 0, H, lit.map(i => { const g = (Math.atan2(Y(i) - ly, X(i) - lx) + Math.PI) / TAU, on = i === (second() ? 11 : 2) ? B.out(Math.min(1, t / .5)) : B.out(B.seg(t, .25 + g, .8 + g)), r = (i === (second() ? 11 : 2) ? 235 : 185) * u * on * (i === pick ? 1.12 : 1); return [X(i), Y(i), r, r]; }));
        all.forEach(i => { if (!seen(i)) clouds(X(i), Y(i), i, 7, 70, 72, 40, u, .3); });
        // Roads of dream thread. The one to follow now carries three stars.
        const curve = (r, f) => { const ax = X(r.a), ay = Y(r.a), bx = X(r.b), by = Y(r.b), mx = (ax + bx) / 2 + 16 * u, my = (ay + by) / 2 - 26 * u; return f == null ? [ax, ay, mx, my, bx, by] : [(1 - f) ** 2 * ax + 2 * f * (1 - f) * mx + f * f * bx, (1 - f) ** 2 * ay + 2 * f * (1 - f) * my + f * f * by]; };
        const follow = trip ? trip.path : target >= 0 && target !== me ? way(me, target) : [], step = r => { const i = follow.findIndex((v, k) => k && ((r.a === follow[k - 1] && r.b === v) || (r.b === follow[k - 1] && r.a === v))); return i < 0 ? 0 : r.a === follow[i - 1] ? 1 : -1; }, fat = Math.max(.6, u);
        c.save(); c.lineCap = 'round';
        for (const r of roads) {
            const v = curve(r), show = B.seg(t, .5, 1.3), now = step(r); c.beginPath(); c.moveTo(v[0], v[1]); c.quadraticCurveTo(v[2], v[3], v[4], v[5]);
            if (r.open) { c.globalAlpha = show * (now ? .5 : .24); c.strokeStyle = '#ffb64a'; c.lineWidth = (now ? 15 : 10) * fat; c.stroke(); c.globalAlpha = show * (now ? 1 : .85); c.strokeStyle = now ? '#fff6d6' : '#ffe3a0'; c.lineWidth = (now ? 5 : 3) * fat; c.stroke(); }
            else { c.globalAlpha = show * .6; c.strokeStyle = '#cfdcff'; c.lineWidth = 2.5 * fat; c.setLineDash([3, 11]); c.stroke(); c.setLineDash([]); }
            if (now && !trip && t > 1) for (let i = 0; i < 3; i++) { const f = (T * .42 + i / 3) % 1, p = curve(r, now > 0 ? f : 1 - f); c.globalAlpha = Math.sin(Math.PI * f); B.glow(p[0], p[1], 24 * fat, '#ffd35e', .8 * Math.sin(Math.PI * f)); B.star(p[0], p[1], 8 * Math.max(.7, u), T * 2, '#fffbe2'); }
        }
        c.restore();
        if (!second()) { // the lighthouse
            c.save(); c.globalCompositeOperation = 'lighter';
            for (const half of [0, Math.PI]) { const g = (t < 1.5 ? turn : 150 * D + (t - 1.5) * .16) + half, l = 900 * u, al = t < 1.5 ? .42 : .13; c.save(); c.translate(lx, ly); c.rotate(g); c.fillStyle = B.line(0, 0, l, 0, [[0, `rgba(255,240,180,${al})`], [1, 'rgba(255,230,150,0)']]); c.beginPath(); c.moveTo(0, -4); c.lineTo(l, -l * .1); c.lineTo(l, l * .1); c.lineTo(0, 4); c.fill(); c.restore(); }
            c.restore();
        }
        B.glow(lx, ly, 60 * u, '#fff0b0', .55);
        if (!trip && target >= 0) { const x = X(target), y = Y(target); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45 + .2 * Math.sin(T * 3); c.fillStyle = B.line(0, y - 190 * u, 0, y, [[0, 'rgba(255,220,120,0)'], [1, 'rgba(255,220,120,.75)']]); c.beginPath(); c.moveTo(x - 34 * u, y - 190 * u); c.lineTo(x + 34 * u, y - 190 * u); c.lineTo(x + 13 * u, y); c.lineTo(x - 13 * u, y); c.fill(); c.restore(); B.glow(x, y, 95 * u, '#ffd35e', .35 + .15 * Math.sin(T * 3)); }
        veil(0, .72, .66); B.dust(18);
        if (!trip) { pins('.pin', e => { const i = +e.dataset.place, on = i === me ? 1 : B.out(B.seg(t, .35 + (i - base) * .05, .75 + (i - base) * .05)); return [X(i), Y(i) - (1 - on) * 14 + (i === me ? Math.sin(T * 2.4) * 3 : 0), on]; }); return; }
        const f = B.inOut(B.seg(trip.t, .05, .95)) * (trip.path.length - 1), i = Math.min(trip.path.length - 2, Math.floor(f)), r = roads.find(v => (v.a === trip.path[i] && v.b === trip.path[i + 1]) || (v.b === trip.path[i] && v.a === trip.path[i + 1])) || { a: trip.path[i], b: trip.path[i + 1] }, p = curve(r, r.a === trip.path[i] ? f - i : 1 - (f - i)), R = F ? 24 : 44;
        for (const q of sparks) { q.t += dt; q.vy += 200 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } sparks = sparks.filter(q => q.t < .7);
        if (trip.t < 1.5) {
            if (!medal || medal.who !== s().active) { medal = B.sheet(168, 168); medal.who = s().active; window.DREAM_CAST.face(medal, medal.who); }
            if (dt && Math.floor(trip.t * 40) % 2 === 0) sparks.push({ x: p[0], y: p[1], vx: -40 + Math.random() * 80, vy: -30, t: 0 });
            B.glow(p[0], p[1], R * 2.6, '#ffd35e', .8); c.save(); c.translate(p[0], p[1] - Math.abs(Math.sin(f * 9)) * 10); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fillStyle = '#ffd35e'; c.fill(); c.beginPath(); c.arc(0, 0, R - 4, 0, TAU); c.clip(); c.drawImage(medal, -R, -R, R * 2, R * 2); c.restore();
        }
        for (const q of sparks) { c.globalAlpha = 1 - B.seg(q.t, .42, .7); B.star(q.x, q.y, F ? 5 : 7, q.t * 5, '#ffe08a'); } c.globalAlpha = 1;
        const o = B.seg(trip.t, 1.05, 1.5);
        if (o > 0) { // a star opens onto the place itself
            const key = C.maps[trip.to].backdrop, next = api.renderer.images[key]; c.save(); c.beginPath(); c.translate(w0 * .38, H * .5);
            for (let k = 0; k < 10; k++) { const g = k * Math.PI / 5 - Math.PI / 2 + o * .5, q = (k % 2 ? .52 : 1) * Math.hypot(w0, H) * .62 * B.inOut(o) * (1 + o * 1.2); c.lineTo(Math.cos(g) * q, Math.sin(g) * q); }
            c.closePath(); c.shadowColor = '#ffe3a0'; c.shadowBlur = 40; c.fillStyle = '#ffe9b0'; c.fill(); c.shadowBlur = 0; c.clip(); c.translate(-w0 * .38, -H * .5);
            if (next?.width) { const v = view(next, 1.06 + .05 * B.seg(trip.t, 1.2, 3.5), .5, .5, .5, .5); c.drawImage(next, v.x, v.y, v.w, v.h); } B.fill('rgba(12,18,52,.28)'); c.restore();
        }
        const word = $('mapArrive'); if (word) { word.style.opacity = B.seg(trip.t, 1.45, 1.7); word.style.scale = 1.3 - .3 * pop(B.seg(trip.t, 1.45, 1.8)); }
    }
    function pictureNear(dt) {
        const { c, L, T } = B, { W: w0, H, F } = L, m = C.maps[s().map]; if (!terrain) return;
        const o = spots[spot] || spots[0], ease = (k, v) => { cam[k] = B.still ? v : cam[k] + (v - cam[k]) * (1 - Math.exp(-dt * 5)); }; ease('nx', o.x / m.width); ease('nz', spot ? 1.7 : 1);
        const k = Math.max(w0 / 1536, F ? .62 : .98) * cam.nz, w = 1536 * k, h = 540 * k, x = clamp(w0 * .5 - cam.nx * w, w0 - w, 0), cy = H * (F ? .47 : .49), fy = clamp((o.y + 200) / 1050, .2, .85), y = h > H ? clamp(cy - fy * h, H - h, 0) : cy - h / 2;
        c.imageSmoothingQuality = 'high'; c.drawImage(blur, -w0 * .05, -H * .05, w0 * 1.1, H * 1.1); B.fill('rgba(9,16,52,.78)'); c.drawImage(terrain, x, y, w, h);
        dark('rgba(11,19,64,.82)', y, h, (terrain.cells || []).map(q => [x + (q % 10 + .5) / 10 * w, y + CELL[q / 10 | 0] * h, w * .092, h * .235]));
        c.fillStyle = '#ffc75e'; c.fillRect(0, y - 3, w0, 3); c.fillRect(0, y + h, w0, 3);
        const pos = n => [x + n.x / m.width * w, y + clamp((n.y + 200) / 1050, .06, .97) * h], me = pos(spots[0]), to = spots.find(n => n.kind === 'goal');
        if (to) { const g = pos(to); c.save(); c.strokeStyle = '#fff6d6'; c.lineWidth = 4; c.shadowColor = '#ffb64a'; c.shadowBlur = 16; c.setLineDash([2, 14]); c.lineCap = 'round'; c.lineDashOffset = -T * 26; c.beginPath(); c.moveTo(me[0], me[1] + 8); c.lineTo(g[0], g[1] + 8); c.stroke(); c.restore(); B.glow(g[0], g[1], F ? 50 : 90, '#ffd35e', .5 + .2 * Math.sin(T * 3)); }
        veil(0, .8, .75); B.dust(14);
        pins('.pin', e => { const n = spots[+e.dataset.spot]; if (!n) return [0, 0, 0]; const p = pos(n); return [p[0], p[1] - (F ? 26 : 44) - (n.kind === 'me' ? Math.abs(Math.sin(T * 2.4)) * 4 : 0)]; });
        pins('.strata', e => { const i = +e.dataset.floor; if (m.dungeon) return [L.SX + 4 + i * w0 * .3, Math.max(F ? 104 : 150, y + 26), spot ? 0 : 1]; const v = y + FLOOR[i] * h; return [L.SX + (F ? 4 : 8), v, spot || v < (F ? 104 : 150) ? 0 : 1]; });
    }
    function pictureSea(dt) {
        const { c, L, T } = B, { W: w0, H, F } = L, im = B.art(sailed() ? 'sea2' : 'sea1'), ease = (k, v) => { cam[k] = B.still ? v : cam[k] + (v - cam[k]) * (1 - Math.exp(-dt * 5)); };
        ease('wx', LAND[land][0] / 100); ease('wy', LAND[land][1] / 100);
        const m = view(im, F ? 1.35 : 1.2, cam.wx, cam.wy, F ? .36 : .38, .5, F ? 218 : 286), X = v => m.x + v / 100 * m.w, Y = v => m.y + v / 100 * m.h, u = m.w / 1700;
        c.drawImage(im, m.x, m.y, m.w, m.h); B.fill('rgba(10,16,62,.5)');
        B.glow(X(21), Y(64), m.w * .12, '#ffb64a', .42); B.glow(X(20), Y(24), m.w * .08, '#ffd9a0', sailed() ? .5 : .3);
        c.save(); c.strokeStyle = '#ffe3a0'; c.globalAlpha = sailed() ? 1 : .6; c.lineWidth = sailed() ? 5 : 4; c.lineCap = 'round'; c.setLineDash([2, 13]); c.lineDashOffset = -T * 20; c.shadowColor = '#ffb64a'; c.shadowBlur = 14; c.beginPath(); c.moveTo(X(21), Y(64)); c.quadraticCurveTo(X(10), Y(44), X(20), Y(24)); c.stroke(); c.restore();
        LAND.forEach(([x, y], i) => { if (!known(i)) clouds(X(x), Y(y), i, 9, 120, 95, 58, u, .42); });
        veil(0, .75, .6); B.dust(26);
        pins('.pin', e => { const p = LAND[+e.dataset.land]; return [X(p[0]), Y(p[1])]; });
    }
    W.add('map', { isle1: 'atlas-island-v48.webp', isle2: 'world2/atlas-island-w2.webp', sea1: 'atlas-world-v48.webp', sea2: 'world2/atlas-world-w2.webp' },
        () => page === 'sea' ? [sailed() ? 'sea2' : 'sea1'] : page === 'isle' ? [second() ? 'isle2' : 'isle1'] : [], dt => { t0 ??= B.T; ({ near: pictureNear, isle: pictureIsle, sea: pictureSea })[page](dt); });
    return { open };
};
